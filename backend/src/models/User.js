import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  identifierType: {
    type: String,
    enum: ['EMAIL', 'PHONE'],
    required: true
  },
  identifier: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true
  },
  surname: {
    type: String,
    required: true,
    trim: true
  },
  dateOfBirth: {
    type: String, // YYYY-MM-DD
    required: true
  },
  passcodeHash: {
    type: String,
    required: true
  },
  passcodeSalt: {
    type: String,
    required: true
  },
  failedAttempts: {
    type: Number,
    default: 0
  },
  lockedUntil: {
    type: Date,
    default: null
  },
  lastFailedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

export const User = mongoose.models.User || mongoose.model('User', userSchema);
