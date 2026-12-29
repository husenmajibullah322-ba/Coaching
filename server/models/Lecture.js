import mongoose from 'mongoose';

export const ALLOWED_SUBJECTS = [
  'Mathematics',
  'Mental Ability',
  'EVS',
  'GK',
  'Hindi',
  'English',
  'Sainik School',
  'Exam Guide',
];

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const lectureSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    subject: {
      type: String,
      enum: ALLOWED_SUBJECTS,
      required: true,
      index: true,
    },
    chapter: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    youtubeVideoId: {
      type: String,
      required: true,
      trim: true,
      match: /^[a-zA-Z0-9_-]{11}$/,
    },
    thumbnailUrl: {
      type: String,
      required: true,
      trim: true,
    },
    duration: {
      type: String,
      trim: true,
      maxlength: 16,
      default: '',
    },
    resources: {
      type: [resourceSchema],
      default: [],
    },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['recorded', 'live'],
      default: 'recorded',
      index: true,
    },
    liveStatus: {
      type: String,
      enum: ['live', 'ended'],
      default: 'ended',
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for fast server-side MongoDB filtering & pagination
lectureSchema.index({ batchId: 1, isPublished: 1, createdAt: -1 });
lectureSchema.index({ batchId: 1, isPublished: 1, subject: 1, createdAt: -1 });
lectureSchema.index({ createdBy: 1, createdAt: -1 });
lectureSchema.index({ createdBy: 1, isPublished: 1, createdAt: -1 });

export const Lecture = mongoose.models.Lecture || mongoose.model('Lecture', lectureSchema);
