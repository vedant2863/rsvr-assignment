import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  // Enforces Requirement 3 at the MongoDB schema level:
  // UNIQUE index on userId guarantees strictly ONE active session document per user!
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  deviceId: {
    type: String,
    required: true
  },
  deviceName: {
    type: String,
    default: 'Web Client'
  },
  tokenHash: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  ipAddress: {
    type: String,
    default: '127.0.0.1'
  },
  lastActivityAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

export const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);
