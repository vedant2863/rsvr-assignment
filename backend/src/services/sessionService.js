import { randomBytes, createHash } from 'node:crypto';
import { SECURITY_CONFIG } from '../config/security.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import { isDbConnected } from '../config/db.js';

export const memorySessions = new Map(); // Key: userId, Value: session

export class SessionService {
  static hashToken(rawToken) {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  /**
   * Strictly enforces SINGLE ACTIVE DEVICE limit.
   * Atomically invalidates any previous session for this userId.
   */
  static async issueActiveSession(userId, deviceId, deviceName, ipAddress = '127.0.0.1') {
    if (!deviceId) {
      throw new Error('Device identifier (deviceId) is required.');
    }

    const rawToken = randomBytes(SECURITY_CONFIG.SESSION_TOKEN_BYTES).toString('base64url');
    const tokenHash = this.hashToken(rawToken);

    let previousSessionTerminated = false;

    if (isDbConnected()) {
      // Find existing active session
      const existing = await Session.findOne({ userId });
      if (existing) {
        previousSessionTerminated = true;
      }

      // Upsert: enforces 1 active session per user!
      await Session.findOneAndUpdate(
        { userId },
        {
          deviceId,
          deviceName: deviceName || 'Web Client',
          tokenHash,
          ipAddress,
          lastActivityAt: new Date()
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } else {
      const existing = memorySessions.get(String(userId));
      if (existing) {
        previousSessionTerminated = true;
      }
      memorySessions.set(String(userId), {
        userId: String(userId),
        deviceId,
        deviceName: deviceName || 'Web Client',
        tokenHash,
        ipAddress,
        createdAt: new Date(),
        lastActivityAt: new Date()
      });
    }

    return {
      token: rawToken,
      activeDevice: {
        deviceId,
        deviceName
      },
      previousSessionTerminated
    };
  }

  /**
   * Validates if token is valid AND matches user's current active device.
   */
  static async validateSession(rawToken) {
    if (!rawToken) {
      return { valid: false, user: null, session: null, reason: 'NO_TOKEN_PROVIDED' };
    }

    const tokenHash = this.hashToken(rawToken);

    if (isDbConnected()) {
      const session = await Session.findOne({ tokenHash });
      if (!session) {
        return { valid: false, user: null, session: null, reason: 'SESSION_REVOKED_OR_EXPIRED' };
      }

      const user = await User.findById(session.userId);
      if (!user) {
        return { valid: false, user: null, session: null, reason: 'USER_NOT_FOUND' };
      }

      return { valid: true, user, session };
    } else {
      let foundSession = null;
      for (const sess of memorySessions.values()) {
        if (sess.tokenHash === tokenHash) {
          foundSession = sess;
          break;
        }
      }

      if (!foundSession) {
        return { valid: false, user: null, session: null, reason: 'SESSION_REVOKED_OR_EXPIRED' };
      }

      return {
        valid: true,
        user: { id: foundSession.userId, _id: foundSession.userId },
        session: foundSession
      };
    }
  }

  static async logout(userId) {
    if (isDbConnected()) {
      await Session.deleteOne({ userId });
    } else {
      memorySessions.delete(String(userId));
    }
    return true;
  }
}
