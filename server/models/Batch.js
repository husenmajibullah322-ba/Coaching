import mongoose from 'mongoose';

const batchSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    price: {
      type: Number,
      min: 0,
      default: 0, // 0 = Free instant enrollment
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    // Head Teacher / Batch Creator (full batch & video control)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Invited Co-Teachers (can add/go live & edit/delete ONLY their own videos)
    teachers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

batchSchema.index({ isActive: 1, createdAt: -1 });
batchSchema.index({ createdBy: 1, createdAt: -1 });
batchSchema.index({ teachers: 1 });

export const Batch = mongoose.models.Batch || mongoose.model('Batch', batchSchema);
