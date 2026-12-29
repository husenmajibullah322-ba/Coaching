import mongoose from 'mongoose';

const lectureDoubtSchema = new mongoose.Schema(
  {
    lectureId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lecture',
      required: true,
      index: true,
    },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    userRole: {
      type: String,
      enum: ['student', 'teacher', 'admin'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 500,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

lectureDoubtSchema.index({ lectureId: 1, createdAt: 1 });

export const LectureDoubt =
  mongoose.models.LectureDoubt || mongoose.model('LectureDoubt', lectureDoubtSchema);
