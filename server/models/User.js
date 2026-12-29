import mongoose from 'mongoose';

export const ALLOWED_ROLES = ['student', 'teacher', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ALLOWED_ROLES,
      default: 'student',
      required: true,
      index: true,
    },
    subjectSpecialty: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    notificationPrefs: {
      newLectures: { type: Boolean, default: true },
      announcements: { type: Boolean, default: true },
      emailUpdates: { type: Boolean, default: false },
    },
    // FCM device tokens for Web & Android Play Store push notifications
    fcmTokens: {
      type: [String],
      default: [],
      select: false,
    },
    // Optional Teacher-level YouTube OAuth connection (never leaks encrypted token)
    youtube: {
      connected: { type: Boolean, default: false },
      channelId: { type: String, trim: true, default: '' },
      channelTitle: { type: String, trim: true, default: '' },
      channelThumbnail: { type: String, trim: true, default: '' },
      encryptedRefreshToken: { type: String, select: false, default: '' },
      connectedAt: { type: Date, default: null },
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    role: this.role,
    subjectSpecialty: this.subjectSpecialty || '',
    notificationPrefs: this.notificationPrefs || {
      newLectures: true,
      announcements: true,
      emailUpdates: false,
    },
    youtube: {
      connected: Boolean(this.youtube?.connected),
      channelId: this.youtube?.channelId || '',
      channelTitle: this.youtube?.channelTitle || '',
      channelThumbnail: this.youtube?.channelThumbnail || '',
      connectedAt: this.youtube?.connectedAt || null,
    },
    isActive: this.isActive,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
