import { SECURITY_CONFIG } from '../config/security.js';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';

// Fast in-memory state for local testing when mongo daemon is in docker
export const memoryUsers = new Map();

export class LockoutService {
  /**
   * Checks if user is currently locked out. Auto-unlocks if 1-hour window passed.
   */
  static async checkLockoutStatus(user) {
    if (!user) {
      return { isLocked: false, lockedUntil: null, remainingSeconds: 0 };
    }

    const now = Date.now();

    if (user.lockedUntil) {
      const lockTime = new Date(user.lockedUntil).getTime();
      if (now < lockTime) {
        const remainingSeconds = Math.ceil((lockTime - now) / 1000);
        return {
          isLocked: true,
          lockedUntil: user.lockedUntil,
          remainingSeconds
        };
      } else {
        // 1-Hour Lockout expired: reset counter
        if (isDbConnected()) {
          await User.findByIdAndUpdate(user._id || user.id, {
            failedAttempts: 0,
            lockedUntil: null,
            lastFailedAt: null
          });
        }
        user.failedAttempts = 0;
        user.lockedUntil = null;
        user.lastFailedAt = null;
      }
    }

    return { isLocked: false, lockedUntil: null, remainingSeconds: 0 };
  }

  /**
   * Records a failed attempt. If count >= 5, triggers 1-hour lockout.
   */
  static async recordFailedAttempt(user, ipAddress = '127.0.0.1') {
    const now = new Date();
    const newCount = (user.failedAttempts || 0) + 1;
    let lockedUntil = null;
    let isLocked = false;
    let remainingSeconds = 0;

    if (newCount >= SECURITY_CONFIG.MAX_FAILED_ATTEMPTS) {
      lockedUntil = new Date(now.getTime() + SECURITY_CONFIG.LOCKOUT_DURATION_MS);
      isLocked = true;
      remainingSeconds = Math.ceil(SECURITY_CONFIG.LOCKOUT_DURATION_MS / 1000);

      user.failedAttempts = newCount;
      user.lockedUntil = lockedUntil;
      user.lastFailedAt = now;

      if (isDbConnected()) {
        await User.findByIdAndUpdate(user._id || user.id, {
          failedAttempts: newCount,
          lockedUntil,
          lastFailedAt: now
        });
      }
    } else {
      user.failedAttempts = newCount;
      user.lastFailedAt = now;

      if (isDbConnected()) {
        await User.findByIdAndUpdate(user._id || user.id, {
          failedAttempts: newCount,
          lastFailedAt: now
        });
      }
    }

    return {
      isLocked,
      failedAttempts: newCount,
      attemptsRemaining: Math.max(0, SECURITY_CONFIG.MAX_FAILED_ATTEMPTS - newCount),
      lockedUntil,
      remainingSeconds
    };
  }

  /**
   * Resets failed login counter on successful authentication.
   */
  static async resetLockoutOnSuccess(user) {
    if (user.failedAttempts > 0 || user.lockedUntil) {
      user.failedAttempts = 0;
      user.lockedUntil = null;
      user.lastFailedAt = null;

      if (isDbConnected()) {
        await User.findByIdAndUpdate(user._id || user.id, {
          failedAttempts: 0,
          lockedUntil: null,
          lastFailedAt: null
        });
      }
    }
  }
}
