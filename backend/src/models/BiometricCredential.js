import mongoose from 'mongoose';

const biometricCredentialSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  credentialId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  publicKey: {
    type: String,
    required: true
  },
  signCount: {
    type: Number,
    default: 0
  },
  deviceName: {
    type: String,
    default: 'Face ID Authenticator'
  }
}, {
  timestamps: true
});

export const BiometricCredential = mongoose.models.BiometricCredential || mongoose.model('BiometricCredential', biometricCredentialSchema);
