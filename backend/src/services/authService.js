import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { SECURITY_CONFIG } from '../config/security.js';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';
import { LockoutService } from './lockoutService.js';
import { SessionService } from './sessionService.js';

const scryptAsync = promisify(scrypt);

// In-memory fallback index for stand-alone execution
export const localUserStore = new Map();

export class AuthService {
  static parseAndValidateIdentifier(rawIdentifier) {
    if (!rawIdentifier || typeof rawIdentifier !== 'string') {
      throw new Error('Email or phone number is required.');
    }

    const trimmed = rawIdentifier.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailRegex.test(trimmed)) {
      return { type: 'EMAIL', normalized: trimmed.toLowerCase() };
    }

    const phoneCleaned = trimmed.replace(/[\s\-()]/g, '');
    const phoneRegex = /^\+?[1-9]\d{7,14}$/;
    if (phoneRegex.test(phoneCleaned)) {
      return {
        type: 'PHONE',
        normalized: phoneCleaned.startsWith('+') ? phoneCleaned : `+${phoneCleaned}`
      };
    }

    throw new Error('Invalid identifier. Please provide a valid email address or phone number (with country code).');
  }

  static validateSurname(surname) {
    if (!surname || typeof surname !== 'string') {
      throw new Error('Surname is required.');
    }

    const clean = surname.trim();
    if (clean.length < SECURITY_CONFIG.SURNAME_MIN_LENGTH || clean.length > SECURITY_CONFIG.SURNAME_MAX_LENGTH) {
      throw new Error(`Surname must be between ${SECURITY_CONFIG.SURNAME_MIN_LENGTH} and ${SECURITY_CONFIG.SURNAME_MAX_LENGTH} characters.`);
    }

    if (!SECURITY_CONFIG.SURNAME_REGEX.test(clean)) {
      throw new Error('Surname may only contain letters, spaces, hyphens, and apostrophes.');
    }

    return clean;
  }

  static validateDateOfBirth(dobString) {
    if (!dobString || typeof dobString !== 'string') {
      throw new Error('Date of Birth (DOB) is required in YYYY-MM-DD format.');
    }

    const regex = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
    if (!regex.test(dobString)) {
      throw new Error('Invalid Date of Birth format. Please use YYYY-MM-DD.');
    }

    const [year, month, day] = dobString.split('-').map(Number);
    const dob = new Date(year, month - 1, day);

    if (dob.getFullYear() !== year || dob.getMonth() !== month - 1 || dob.getDate() !== day) {
      throw new Error('Invalid calendar date provided for Date of Birth.');
    }

    const now = new Date();
    if (dob > now) {
      throw new Error('Date of Birth cannot be in the future.');
    }

    let age = now.getFullYear() - dob.getFullYear();
    const m = now.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
      age--;
    }

    if (age < SECURITY_CONFIG.MINIMUM_AGE_YEARS) {
      throw new Error(`User must be at least ${SECURITY_CONFIG.MINIMUM_AGE_YEARS} years old to register.`);
    }

    return dobString;
  }

  static validatePasscode(passcode) {
    if (!passcode || typeof passcode !== 'string') {
      throw new Error('6-digit passcode is required.');
    }

    if (!SECURITY_CONFIG.PASSCODE_REGEX.test(passcode)) {
      throw new Error('Passcode must consist of exactly 6 numeric digits.');
    }

    const weakList = ['000000', '111111', '123456', '654321', '999999'];
    if (weakList.includes(passcode)) {
      throw new Error('Passcode is too simple. Avoid repetitive or sequential sequences like 123456 or 000000.');
    }

    return passcode;
  }

  static async hashPasscode(passcode) {
    const salt = randomBytes(SECURITY_CONFIG.SCRYPT_SALT_BYTES).toString('hex');
    const derivedKey = await scryptAsync(
      passcode,
      salt,
      SECURITY_CONFIG.SCRYPT_KEY_LEN,
      SECURITY_CONFIG.SCRYPT_OPTIONS
    );
    return { hash: derivedKey.toString('hex'), salt };
  }

  static async verifyPasscode(passcode, storedHashHex, storedSalt) {
    const derivedKey = await scryptAsync(
      passcode,
      storedSalt,
      SECURITY_CONFIG.SCRYPT_KEY_LEN,
      SECURITY_CONFIG.SCRYPT_OPTIONS
    );

    const storedBuffer = Buffer.from(storedHashHex, 'hex');
    const derivedBuffer = derivedKey;

    if (storedBuffer.length !== derivedBuffer.length) {
      return false;
    }

    return timingSafeEqual(storedBuffer, derivedBuffer);
  }

  static async signup({ identifier, surname, dateOfBirth, passcode }) {
    const { type: identifierType, normalized } = this.parseAndValidateIdentifier(identifier);
    const cleanSurname = this.validateSurname(surname);
    const cleanDob = this.validateDateOfBirth(dateOfBirth);
    const cleanPasscode = this.validatePasscode(passcode);

    let existingUser = null;
    if (isDbConnected()) {
      existingUser = await User.findOne({ identifier: normalized });
    } else {
      existingUser = localUserStore.get(normalized);
    }

    if (existingUser) {
      const err = new Error(`An account is already registered with this ${identifierType.toLowerCase()}.`);
      err.statusCode = 409;
      err.code = 'IDENTIFIER_CONFLICT';
      throw err;
    }

    const { hash: passcodeHash, salt: passcodeSalt } = await this.hashPasscode(cleanPasscode);

    let user;
    if (isDbConnected()) {
      user = await User.create({
        identifierType,
        identifier: normalized,
        surname: cleanSurname,
        dateOfBirth: cleanDob,
        passcodeHash,
        passcodeSalt
      });
    } else {
      user = {
        _id: String(Date.now() + Math.random()),
        id: String(Date.now() + Math.random()),
        identifierType,
        identifier: normalized,
        surname: cleanSurname,
        dateOfBirth: cleanDob,
        passcodeHash,
        passcodeSalt,
        failedAttempts: 0,
        lockedUntil: null
      };
      localUserStore.set(normalized, user);
    }

    return {
      userId: user._id || user.id,
      identifier: user.identifier,
      identifierType: user.identifierType,
      surname: user.surname,
      dateOfBirth: user.dateOfBirth
    };
  }

  static async loginWithPasscode({ identifier, passcode, deviceId, deviceName, ipAddress = '127.0.0.1' }) {
    if (!identifier || !passcode) {
      const error = new Error('Identifier and 6-digit passcode are required.');
      error.statusCode = 400;
      throw error;
    }

    if (!deviceId) {
      const error = new Error('Device identifier (deviceId) is required for single-device session enforcement.');
      error.statusCode = 400;
      throw error;
    }

    const { normalized } = this.parseAndValidateIdentifier(identifier);

    let user;
    if (isDbConnected()) {
      user = await User.findOne({ identifier: normalized });
    } else {
      user = localUserStore.get(normalized);
    }

    if (!user) {
      await scryptAsync('000000', 'deadbeefdeadbeef', 64, SECURITY_CONFIG.SCRYPT_OPTIONS);
      const error = new Error('Invalid credentials.');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    // Step 1: Check Lockout Status
    const lockout = await LockoutService.checkLockoutStatus(user);
    if (lockout.isLocked) {
      const error = new Error(
        `Account is locked due to ${SECURITY_CONFIG.MAX_FAILED_ATTEMPTS} consecutive failed attempts. Please try again in ${lockout.remainingSeconds} seconds.`
      );
      error.statusCode = 423;
      error.code = 'ACCOUNT_LOCKED';
      error.lockedUntil = lockout.lockedUntil;
      error.remainingSeconds = lockout.remainingSeconds;
      throw error;
    }

    // Step 2: Verify Passcode
    const isValid = await this.verifyPasscode(passcode, user.passcodeHash, user.passcodeSalt);

    if (!isValid) {
      const failureResult = await LockoutService.recordFailedAttempt(user, ipAddress);

      if (failureResult.isLocked) {
        const error = new Error(
          `Account has been blocked for 1 hour after ${SECURITY_CONFIG.MAX_FAILED_ATTEMPTS} incorrect attempts.`
        );
        error.statusCode = 423;
        error.code = 'ACCOUNT_LOCKED';
        error.lockedUntil = failureResult.lockedUntil;
        error.remainingSeconds = failureResult.remainingSeconds;
        throw error;
      }

      const error = new Error(
        `Incorrect 6-digit passcode. ${failureResult.attemptsRemaining} attempt(s) remaining before a 1-hour account block.`
      );
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      error.attemptsRemaining = failureResult.attemptsRemaining;
      throw error;
    }

    // Step 3: Success! Reset lockout
    await LockoutService.resetLockoutOnSuccess(user);

    // Step 4: Issue Single Active Device Session
    const sessionResult = await SessionService.issueActiveSession(
      user._id || user.id,
      deviceId,
      deviceName,
      ipAddress
    );

    return {
      message: 'Login successful.',
      token: sessionResult.token,
      user: {
        id: user._id || user.id,
        identifier: user.identifier,
        surname: user.surname,
        dateOfBirth: user.dateOfBirth
      },
      activeDevice: sessionResult.activeDevice,
      previousSessionTerminated: sessionResult.previousSessionTerminated
    };
  }
}
