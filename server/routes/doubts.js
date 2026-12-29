import { Router } from 'express';
import { connectDB } from '../config/db.js';
import { Lecture } from '../models/Lecture.js';
import { Batch } from '../models/Batch.js';
import { Enrollment } from '../models/Enrollment.js';
import { LectureDoubt } from '../models/LectureDoubt.js';
import { requireAuth } from '../middleware/auth.js';
import { isValidObjectId } from '../utils/query.js';
import { createDoubtSchema, validateBody } from '../utils/validators.js';

const router = Router();

function isBatchMember(batch, userId) {
  const uid = String(userId);
  if (String(batch.createdBy) === uid) return true;
  return (batch.teachers || []).some((id) => String(id) === uid);
}

async function ensureLectureAccess(user, lectureId) {
  if (!isValidObjectId(lectureId)) {
    return { ok: false, status: 404, message: 'Lecture not found.' };
  }
  const lecture = await Lecture.findById(lectureId)
    .select('_id batchId createdBy isPublished type liveStatus')
    .lean();
  if (!lecture) return { ok: false, status: 404, message: 'Lecture not found.' };

  const batch = await Batch.findById(lecture.batchId).select('_id createdBy teachers').lean();
  const isStaffMember =
    user.role === 'admin' || (user.role === 'teacher' && batch && isBatchMember(batch, user._id));

  if (user.role === 'teacher' && !isStaffMember) {
    return { ok: false, status: 403, message: 'You do not have access to this batch.' };
  }

  if (user.role === 'student') {
    if (!lecture.isPublished) return { ok: false, status: 404, message: 'Lecture not found.' };
    const enrolled = await Enrollment.findOne({
      userId: user._id,
      batchId: lecture.batchId,
      status: 'active',
    })
      .select('_id')
      .lean();
    if (!enrolled) {
      return { ok: false, status: 403, message: 'Please enroll in this batch to access doubts.' };
    }
  }

  return { ok: true, lecture, isStaffMember };
}

// GET /api/doubts/:lectureId?after=<iso> — incremental polling inside MongoDB
router.get('/:lectureId', requireAuth, async (req, res, next) => {
  try {
    await connectDB();
    const access = await ensureLectureAccess(req.user, req.params.lectureId);
    if (!access.ok) return res.status(access.status).json({ success: false, message: access.message });

    const filter = { lectureId: access.lecture._id };
    if (typeof req.query.after === 'string' && req.query.after.trim()) {
      const afterDate = new Date(req.query.after);
      if (!Number.isNaN(afterDate.getTime())) {
        filter.createdAt = { $gt: afterDate };
      }
    }

    const docs = await LectureDoubt.find(filter)
      .select('_id userId userName userRole message isPinned createdAt')
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      items: docs.map((d) => ({
        id: String(d._id),
        userId: String(d.userId),
        userName: d.userName,
        userRole: d.userRole,
        message: d.message,
        isPinned: Boolean(d.isPinned),
        createdAt: d.createdAt,
        canDelete: access.isStaffMember || String(d.userId) === String(req.user._id),
      })),
      liveStatus: access.lecture.liveStatus || 'ended',
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/doubts/:lectureId
router.post('/:lectureId', requireAuth, async (req, res, next) => {
  try {
    const parsed = validateBody(createDoubtSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ success: false, message: parsed.error, fieldErrors: parsed.fieldErrors });
    }

    await connectDB();
    const access = await ensureLectureAccess(req.user, req.params.lectureId);
    if (!access.ok) return res.status(access.status).json({ success: false, message: access.message });

    const doubt = await LectureDoubt.create({
      lectureId: access.lecture._id,
      batchId: access.lecture.batchId,
      userId: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      message: parsed.data.message,
      isPinned: false,
    });

    return res.status(201).json({
      success: true,
      item: {
        id: String(doubt._id),
        userId: String(doubt.userId),
        userName: doubt.userName,
        userRole: doubt.userRole,
        message: doubt.message,
        isPinned: false,
        createdAt: doubt.createdAt,
        canDelete: true,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/doubts/:id/pin — any teacher in that batch (Head or Co-Teacher) or Admin
router.patch('/:id/pin', requireAuth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }
    await connectDB();
    const doubt = await LectureDoubt.findById(req.params.id);
    if (!doubt) return res.status(404).json({ success: false, message: 'Message not found.' });

    const batch = await Batch.findById(doubt.batchId).select('createdBy teachers').lean();
    const isStaffMember =
      req.user.role === 'admin' || (req.user.role === 'teacher' && batch && isBatchMember(batch, req.user._id));
    if (!isStaffMember) {
      return res.status(403).json({ success: false, message: 'Only batch teachers or admin can pin doubts.' });
    }

    doubt.isPinned = !doubt.isPinned;
    await doubt.save();
    return res.status(200).json({ success: true, id: String(doubt._id), isPinned: doubt.isPinned });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/doubts/:id — message owner OR any teacher in that batch OR Admin
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }
    await connectDB();
    const doubt = await LectureDoubt.findById(req.params.id);
    if (!doubt) return res.status(404).json({ success: false, message: 'Message not found.' });

    const batch = await Batch.findById(doubt.batchId).select('createdBy teachers').lean();
    const isStaffMember =
      req.user.role === 'admin' || (req.user.role === 'teacher' && batch && isBatchMember(batch, req.user._id));
    const isMsgOwner = String(doubt.userId) === String(req.user._id);
    if (!isStaffMember && !isMsgOwner) {
      return res.status(403).json({ success: false, message: 'Permission denied.' });
    }

    await LectureDoubt.deleteOne({ _id: doubt._id });
    return res.status(200).json({ success: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
