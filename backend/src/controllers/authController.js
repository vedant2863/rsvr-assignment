import { AuthService } from '../services/authService.js';
import { BiometricService } from '../services/biometricService.js';
import { SessionService } from '../services/sessionService.js';

export class AuthController {
  static async signup(req, res) {
    try {
      const user = await AuthService.signup(req.body);
      return res.status(201).json({
        success: true,
        message: 'Account created successfully.',
        user
      });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        error: err.code || 'SIGNUP_FAILED',
        message: err.message
      });
    }
  }

  static async loginWithPasscode(req, res) {
    try {
      const ipAddress = req.ip || req.socket?.remoteAddress || '127.0.0.1';
      const result = await AuthService.loginWithPasscode({
        ...req.body,
        ipAddress
      });
      return res.status(200).json({
        success: true,
        ...result
      });
    } catch (err) {
      if (err.statusCode === 423 && err.remainingSeconds) {
        res.setHeader('Retry-After', String(err.remainingSeconds));
      }
      return res.status(err.statusCode || 400).json({
        success: false,
        error: err.code || 'LOGIN_FAILED',
        message: err.message,
        attemptsRemaining: err.attemptsRemaining,
        lockedUntil: err.lockedUntil,
        remainingSeconds: err.remainingSeconds
      });
    }
  }

  static async getBiometricRegisterChallenge(req, res) {
    try {
      const data = BiometricService.generateRegistrationChallenge(req.user._id || req.user.id);
      return res.json({ success: true, ...data });
    } catch (err) {
      return res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  }

  static async verifyAndRegisterBiometric(req, res) {
    try {
      const data = await BiometricService.verifyAndRegisterCredential({
        userId: req.user._id || req.user.id,
        ...req.body
      });
      return res.json({ success: true, ...data });
    } catch (err) {
      return res.status(err.statusCode || 400).json({ success: false, message: err.message });
    }
  }

  static async getBiometricLoginChallenge(req, res) {
    try {
      const data = await BiometricService.generateLoginChallenge(req.body.identifier);
      return res.json({ success: true, ...data });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
        remainingSeconds: err.remainingSeconds
      });
    }
  }

  static async verifyBiometricLogin(req, res) {
    try {
      const ipAddress = req.ip || '127.0.0.1';
      const result = await BiometricService.verifyBiometricLogin({
        ...req.body,
        ipAddress
      });
      return res.json({ success: true, ...result });
    } catch (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
        remainingSeconds: err.remainingSeconds
      });
    }
  }

  static async logout(req, res) {
    await SessionService.logout(req.user._id || req.user.id);
    return res.json({
      success: true,
      message: 'Logged out successfully.'
    });
  }
}
