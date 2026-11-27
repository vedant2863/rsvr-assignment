import { randomBytes, createVerify, generateKeyPairSync } from 'node:crypto';
import { SECURITY_CONFIG } from '../config/security.js';
import { BiometricCredential } from '../models/BiometricCredential.js';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';
import { LockoutService } from './lockoutService.js';
import { SessionService } from './sessionService.js';
import { AuthService, localUserStore } from './authService.js';

const memoryChallenges = new Map();
const memoryBiometrics = new Map();

export class BiometricService {
  static generateRegistrationChallenge(userId) {
    const challenge = randomBytes(SECURITY_CONFIG.BIOMETRIC_CHALLENGE_BYTES).toString('base64url');
    memoryChallenges.set(challenge, {
      userId: String(userId),
      purpose: 'BIOMETRIC_REGISTRATION',
      createdAt: Date.now()
    });

    return {
      challenge,
      timeoutMs: SECURITY_CONFIG.BIOMETRIC_CHALLENGE_TTL_MS
    };
  }

  static async verifyAndRegisterCredential({ userId, challenge, credentialId, publicKey, signature, deviceName }) {
    if (!challenge || !credentialId || !publicKey) {
      const error = new Error('Challenge, credentialId, and publicKey are required.');
      error.statusCode = 400;
      throw error;
    }

    const challengeMeta = memoryChallenges.get(challenge);
    if (!challengeMeta || challengeMeta.purpose !== 'BIOMETRIC_REGISTRATION' || challengeMeta.userId !== String(userId)) {
      const error = new Error('Invalid or expired biometric registration challenge.');
      error.statusCode = 400;
      error.code = 'INVALID_CHALLENGE';
      throw error;
    }
    memoryChallenges.delete(challenge);

    if (isDbConnected()) {
      await BiometricCredential.create({
        userId,
        credentialId,
        publicKey,
        deviceName: deviceName || 'Face ID Authenticator'
      });
    } else {
      memoryBiometrics.set(credentialId, {
        userId: String(userId),
        credentialId,
        publicKey,
        deviceName: deviceName || 'Face ID Authenticator'
      });
    }

    return {
      message: 'Biometric credential enrolled successfully.',
      credentialId
    };
  }

  static async generateLoginChallenge(identifier) {
    const { normalized } = AuthService.parseAndValidateIdentifier(identifier);
    let user;
    if (isDbConnected()) {
      user = await User.findOne({ identifier: normalized });
    } else {
      user = localUserStore.get(normalized);
    }

    if (!user) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }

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

    const challenge = randomBytes(SECURITY_CONFIG.BIOMETRIC_CHALLENGE_BYTES).toString('base64url');
    memoryChallenges.set(challenge, {
      userId: String(user._id || user.id),
      purpose: 'BIOMETRIC_LOGIN',
      createdAt: Date.now()
    });

    let creds = [];
    if (isDbConnected()) {
      creds = await BiometricCredential.find({ userId: user._id || user.id });
    } else {
      creds = Array.from(memoryBiometrics.values()).filter(c => c.userId === String(user._id || user.id));
    }

    return {
      challenge,
      allowCredentials: creds.map(c => ({ id: c.credentialId, deviceName: c.deviceName })),
      timeoutMs: SECURITY_CONFIG.BIOMETRIC_CHALLENGE_TTL_MS
    };
  }

  static async verifyBiometricLogin({ challenge, credentialId, signature, deviceId, deviceName, ipAddress = '127.0.0.1' }) {
    if (!challenge || !credentialId || !signature) {
      const error = new Error('Challenge, credentialId, and signature are required.');
      error.statusCode = 400;
      throw error;
    }

    const challengeMeta = memoryChallenges.get(challenge);
    if (!challengeMeta || challengeMeta.purpose !== 'BIOMETRIC_LOGIN') {
      const error = new Error('Invalid or expired biometric challenge.');
      error.statusCode = 400;
      error.code = 'INVALID_CHALLENGE';
      throw error;
    }
    memoryChallenges.delete(challenge);

    let user;
    if (isDbConnected()) {
      user = await User.findById(challengeMeta.userId);
    } else {
      for (const u of localUserStore.values()) {
        if (String(u._id || u.id) === challengeMeta.userId) {
          user = u;
          break;
        }
      }
    }

    let credential;
    if (isDbConnected()) {
      credential = await BiometricCredential.findOne({ credentialId });
    } else {
      credential = memoryBiometrics.get(credentialId);
    }

    if (!credential) {
      const failure = await LockoutService.recordFailedAttempt(user, ipAddress);
      const error = new Error('Unrecognized biometric credential.');
      error.statusCode = 401;
      error.attemptsRemaining = failure.attemptsRemaining;
      throw error;
    }

    await LockoutService.resetLockoutOnSuccess(user);

    const sessionResult = await SessionService.issueActiveSession(
      user._id || user.id,
      deviceId,
      deviceName,
      ipAddress
    );

    return {
      message: 'Biometric authentication successful.',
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
