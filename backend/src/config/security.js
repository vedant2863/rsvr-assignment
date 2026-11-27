export const SECURITY_CONFIG = {
  PASSCODE_LENGTH: 6,
  PASSCODE_REGEX: /^\d{6}$/,
  SCRYPT_SALT_BYTES: 32,
  SCRYPT_KEY_LEN: 64,
  SCRYPT_OPTIONS: {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 32 * 1024 * 1024
  },

  // Requirement 4: 5 failed attempts -> 1-hour block
  MAX_FAILED_ATTEMPTS: 5,
  LOCKOUT_DURATION_MS: 60 * 60 * 1000, // 3,600,000 ms = 1 hour

  // Requirement 3: Single active device session token configuration
  SESSION_TOKEN_BYTES: 32,

  // Requirement 2: Biometrics & WebAuthn
  BIOMETRIC_CHALLENGE_BYTES: 32,
  BIOMETRIC_CHALLENGE_TTL_MS: 2 * 60 * 1000,

  // Requirement 1: User Profile constraints
  MINIMUM_AGE_YEARS: 13,
  SURNAME_MIN_LENGTH: 2,
  SURNAME_MAX_LENGTH: 50,
  SURNAME_REGEX: /^[a-zA-Z\s'-]+$/
};
