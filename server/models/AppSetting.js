import mongoose from 'mongoose';

const appSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
      immutable: true,
    },
    allowTeacherYouTubeOAuth: {
      type: Boolean,
      default: false,
    },
    fallbackToInstituteChannel: {
      type: Boolean,
      default: true,
    },
    instituteYouTube: {
      connected: { type: Boolean, default: false },
      channelId: { type: String, trim: true, default: '' },
      channelTitle: { type: String, trim: true, default: '' },
      channelThumbnail: { type: String, trim: true, default: '' },
      encryptedRefreshToken: { type: String, select: false, default: '' },
      connectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      connectedAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
  }
);

export const AppSetting =
  mongoose.models.AppSetting || mongoose.model('AppSetting', appSettingSchema);

export async function getGlobalSettings({ includeSecret = false } = {}) {
  const query = AppSetting.findOne({ key: 'global' });
  if (includeSecret) {
    query.select('+instituteYouTube.encryptedRefreshToken');
  }
  let doc = await query;
  if (!doc) {
    doc = await AppSetting.create({ key: 'global' });
  }
  return doc;
}
