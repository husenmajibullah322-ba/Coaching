import { Router } from 'express';
import { connectDB } from '../config/db.js';
import { Lecture, ALLOWED_SUBJECTS } from '../models/Lecture.js';
import { Batch } from '../models/Batch.js';
import { Enrollment } from '../models/Enrollment.js';
import { Progress } from '../models/Progress.js';
import { Notification } from '../models/Notification.js';
import { LectureDoubt } from '../models/LectureDoubt.js';
import { User } from '../models/User.js';
import { sendPushToUsers } from '../utils/firebase.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  escapeRegex,
  parsePagination,
  buildPaginationMeta,
  isValidObjectId,
} from '../utils/query.js';
import {
  createLectureSchema,
  updateLectureSchema,
  validateBody,
} from '../utils/validators.js';
import {
  extractYouTubeVideoId,
  buildYouTubeThumbnail,
} from '../utils/youtube.js';

const router = Router();

function isBatchHead(batch, userId) {
  return String(batch.createdBy) === String(userId);
}

function isBatchMember(batch, userId) {
  const uid = String(userId);
  if (String(batch.createdBy) === uid) return true;
  return (batch.teachers || []).some((id) => String(id) === uid);
}

// Permission matrix: Admin | Head Teacher of batch | Own lecture creator
function canManageLecture(lecture, batch, user) {
  if (user.role === 'admin') return true;
  if (user.role !== 'teacher') return false;
  if (batch && isBatchHead(batch, user._id)) return true;
  return String(lecture.createdBy?._id || lecture.createdBy) === String(user._id);
}

async function notifyBatchStudents(lecture, titlePrefix = 'New') {
  try {
    const enrollments = await Enrollment.find({
      batchId: lecture.batchId,
      status: 'active',
    })
      .select('userId')
      .lean();

    if (!enrollments.length) return;
    const students = await User.find({
      _id: { $in: enrollments.map((e) => e.userId) },
      isActive: true,
      'notificationPrefs.newLectures': { $ne: false },
    })
      .select('_id')
      .lean();

    if (!students.length) return;
    const title = `${titlePrefix} ${lecture.subject} ${lecture.type === 'live' ? 'Live Class' : 'Lecture'}`;
    const link = `/lectures/${lecture._id}`;
    const docs = students.map((s) => ({
      userId: s._id,
      title,
      message: lecture.title,
      type: 'lecture',
      link,
      read: false,
    }));
    await Notification.insertMany(docs, { ordered: false });
    // Fire FCM push notifications (no-op if Firebase keys aren't set yet)
    sendPushToUsers(
      students.map((s) => s._id),
      { title, body: lecture.title, link }
    ).catch(() => {});
  } catch (err) {
    console.error('[Notify Error]', err?.message || err);
  }
}

// GET /api/lectures — MongoDB filtering, multi-teacher batch scoping & minimal projection
router.get('/', requireAuth, async (req, res, next) => {
  try {
    await connectDB();
    const { page, limit, skip } = parsePagination(req.query, 9, 24);
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
    const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'all';
    const batchIdParam = typeof req.query.batchId === 'string' ? req.query.batchId.trim() : '';

    const match = {};
    let teacherBatchHeadMap = new Map();

    if (req.user.role === 'student') {
      const enrollments = await Enrollment.find({ userId: req.user._id, status: 'active' })
        .select('batchId')
        .lean();
      const enrolledIds = enrollments.map((e) => e.batchId);
      if (enrolledIds.length === 0) {
        return res.status(200).json({
          success: true,
          enrolledBatchCount: 0,
          items: [],
          pagination: buildPaginationMeta({ page: 1, limit, totalItems: 0 }),
        });
      }

      if (batchIdParam && batchIdParam !== 'all' && isValidObjectId(batchIdParam)) {
        const hit = enrolledIds.find((id) => String(id) === batchIdParam);
        if (!hit) {
          return res.status(403).json({ success: false, message: 'You are not enrolled in this batch.' });
        }
        match.batchId = hit;
      } else {
        match.batchId = { $in: enrolledIds };
      }
      match.isPublished = true;
    } else if (req.user.role === 'teacher') {
      // Teacher sees lectures inside ANY batch where they are Head Teacher OR Co-Teacher
      const myBatches = await Batch.find({
        $or: [{ createdBy: req.user._id }, { teachers: req.user._id }],
      })
        .select('_id createdBy')
        .lean();

      teacherBatchHeadMap = new Map(
        myBatches.map((b) => [String(b._id), String(b.createdBy) === String(req.user._id)])
      );
      const myBatchIds = myBatches.map((b) => b._id);

      if (myBatchIds.length === 0) {
        if (batchIdParam && batchIdParam !== 'all' && isValidObjectId(batchIdParam)) {
          return res.status(403).json({ success: false, message: 'You do not have access to this batch.' });
        }
        return res.status(200).json({
          success: true,
          items: [],
          pagination: buildPaginationMeta({ page: 1, limit, totalItems: 0 }),
        });
      }

      if (batchIdParam && batchIdParam !== 'all' && isValidObjectId(batchIdParam)) {
        const hit = myBatchIds.find((id) => String(id) === batchIdParam);
        if (!hit) {
          return res.status(403).json({ success: false, message: 'You do not have access to this batch.' });
        }
        match.batchId = hit;
      } else {
        match.batchId = { $in: myBatchIds };
      }

      if (status === 'published') match.isPublished = true;
      if (status === 'draft') match.isPublished = false;
    } else if (req.user.role === 'admin') {
      if (batchIdParam && batchIdParam !== 'all' && isValidObjectId(batchIdParam)) {
        match.batchId = batchIdParam;
      }
      if (status === 'published') match.isPublished = true;
      if (status === 'draft') match.isPublished = false;
    }

    if (subject && subject !== 'All' && ALLOWED_SUBJECTS.includes(subject)) {
      match.subject = subject;
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      match.$or = [{ title: rx }, { chapter: rx }, { subject: rx }];
    }

    // Student query with $lookup progress inside MongoDB
    if (req.user.role === 'student') {
      const pipeline = [
        { $match: match },
        {
          $lookup: {
            from: 'progresses',
            let: { lecId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$lectureId', '$$lecId'] },
                      { $eq: ['$userId', req.user._id] },
                    ],
                  },
                },
              },
              { $project: { _id: 0, completed: 1 } },
            ],
            as: 'prog',
          },
        },
        { $addFields: { completed: { $ifNull: [{ $arrayElemAt: ['$prog.completed', 0] }, false] } } },
      ];

      if (status === 'watched') pipeline.push({ $match: { completed: true } });
      if (status === 'remaining') pipeline.push({ $match: { completed: false } });

      pipeline.push({
        $facet: {
          items: [
            { $sort: { liveStatus: -1, createdAt: -1 } },
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: 'batches',
                localField: 'batchId',
                foreignField: '_id',
                as: 'batch',
              },
            },
            {
              $project: {
                _id: 1,
                batchId: 1,
                batchName: { $ifNull: [{ $arrayElemAt: ['$batch.name', 0] }, 'Batch'] },
                title: 1,
                subject: 1,
                chapter: 1,
                thumbnailUrl: 1,
                duration: 1,
                provider: 1,
                type: 1,
                liveStatus: 1,
                isPublished: 1,
                completed: 1,
                createdAt: 1,
              },
            },
          ],
          meta: [{ $count: 'total' }],
        },
      });

      const [result] = await Lecture.aggregate(pipeline);
      const totalItems = result?.meta?.[0]?.total || 0;
      const items = (result?.items || []).map((doc) => ({
        id: String(doc._id),
        batchId: String(doc.batchId),
        batchName: doc.batchName,
        title: doc.title,
        subject: doc.subject,
        chapter: doc.chapter || '',
        thumbnailUrl: doc.thumbnailUrl,
        duration: doc.duration || '',
        provider: doc.provider || 'youtube',
        type: doc.type || 'recorded',
        liveStatus: doc.liveStatus || 'ended',
        isPublished: doc.isPublished,
        completed: Boolean(doc.completed),
        canEdit: false,
        createdAt: doc.createdAt,
      }));

      return res.status(200).json({
        success: true,
        enrolledBatchCount: 1,
        items,
        pagination: buildPaginationMeta({ page, limit, totalItems }),
      });
    }

    // Teacher & Admin query
    const [docs, totalItems] = await Promise.all([
      Lecture.find(match)
        .select('_id batchId title subject chapter thumbnailUrl duration provider type liveStatus isPublished createdBy createdAt')
        .populate('batchId', 'name')
        .populate('createdBy', 'name')
        .sort({ liveStatus: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Lecture.countDocuments(match),
    ]);

    const items = docs.map((doc) => {
      const bId = String(doc.batchId?._id || doc.batchId);
      const ownerId = String(doc.createdBy?._id || doc.createdBy);
      const canEdit =
        req.user.role === 'admin' ||
        Boolean(teacherBatchHeadMap.get(bId)) ||
        ownerId === String(req.user._id);

      return {
        id: String(doc._id),
        batchId: bId,
        batchName: doc.batchId?.name || 'Batch',
        title: doc.title,
        subject: doc.subject,
        chapter: doc.chapter || '',
        thumbnailUrl: doc.thumbnailUrl,
        duration: doc.duration || '',
        provider: doc.provider || 'youtube',
        type: doc.type || 'recorded',
        liveStatus: doc.liveStatus || 'ended',
        isPublished: doc.isPublished,
        createdBy: ownerId,
        teacherName: doc.createdBy?.name || 'Faculty',
        canEdit,
        createdAt: doc.createdAt,
      };
    });

    return res.status(200).json({
      success: true,
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/lectures/:id — full details + Up Next inside same batch
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Lecture not found.' });
    }

    await connectDB();
    const lecture = await Lecture.findById(req.params.id)
      .populate('createdBy', 'name role')
      .populate('batchId', 'name createdBy teachers')
      .lean();

    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found.' });
    }

    const batch = lecture.batchId;
    const batchId = batch?._id || batch;

    if (req.user.role === 'teacher' && (!batch || !isBatchMember(batch, req.user._id))) {
      return res.status(403).json({ success: false, message: 'You do not have access to this batch.' });
    }

    if (req.user.role === 'student') {
      if (!lecture.isPublished) {
        return res.status(404).json({ success: false, message: 'Lecture not found.' });
      }
      const enrolled = await Enrollment.findOne({
        userId: req.user._id,
        batchId,
        status: 'active',
      })
        .select('_id')
        .lean();
      if (!enrolled) {
        return res.status(403).json({
          success: false,
          message: 'Please enroll in this batch to watch this lecture.',
        });
      }
    }

    const canEdit = canManageLecture(lecture, batch, req.user);
    const isBatchStaff =
      req.user.role === 'admin' || (req.user.role === 'teacher' && batch && isBatchMember(batch, req.user._id));

    const upNextFilter = {
      _id: { $ne: lecture._id },
      batchId,
      ...(isBatchStaff ? {} : { isPublished: true }),
    };

    const [progress, upNextDocs] = await Promise.all([
      req.user.role === 'student'
        ? Progress.findOne({ userId: req.user._id, lectureId: lecture._id }).select('completed').lean()
        : null,
      Lecture.find(upNextFilter)
        .select('_id title subject thumbnailUrl duration type liveStatus')
        .sort({ liveStatus: -1, createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      lecture: {
        id: String(lecture._id),
        batchId: String(batchId),
        batchName: batch?.name || 'Batch',
        title: lecture.title,
        description: lecture.description || '',
        subject: lecture.subject,
        chapter: lecture.chapter || '',
        youtubeVideoId: lecture.youtubeVideoId,
        thumbnailUrl: lecture.thumbnailUrl,
        duration: lecture.duration || '',
        provider: lecture.provider || 'youtube',
        livekitRoomName: lecture.livekitRoomName || '',
        egressId: lecture.egressId || '',
        type: lecture.type || 'recorded',
        liveStatus: lecture.liveStatus || 'ended',
        resources: lecture.resources || [],
        isPublished: lecture.isPublished,
        createdAt: lecture.createdAt,
        teacherName: lecture.createdBy?.name || 'Faculty',
        canEdit,
        isBatchStaff,
        completed: Boolean(progress?.completed),
      },
      upNext: upNextDocs.map((item) => ({
        id: String(item._id),
        title: item.title,
        subject: item.subject,
        thumbnailUrl: item.thumbnailUrl,
        duration: item.duration || '',
        type: item.type || 'recorded',
        liveStatus: item.liveStatus || 'ended',
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/lectures — Head Teacher, Co-Teacher of that batch, or Admin
router.post('/', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const parsed = validateBody(createLectureSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    const { batchId, youtubeInput, provider, type, ...rest } = parsed.data;
    if (!isValidObjectId(batchId)) {
      return res.status(400).json({ success: false, message: 'Invalid batch selected.' });
    }

    const useLiveKit = provider === 'livekit';
    let videoId = '';
    let thumbnailUrl = '';

    if (useLiveKit) {
      if (youtubeInput && youtubeInput.trim()) {
        videoId = extractYouTubeVideoId(youtubeInput) || '';
        thumbnailUrl = videoId ? buildYouTubeThumbnail(videoId) : '';
      }
    } else {
      videoId = extractYouTubeVideoId(youtubeInput);
      if (!videoId) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid YouTube video URL or 11-character video ID.',
          fieldErrors: { youtubeInput: 'Invalid YouTube link or video ID.' },
        });
      }
      thumbnailUrl = buildYouTubeThumbnail(videoId);
    }

    await connectDB();
    const batch = await Batch.findById(batchId).select('_id createdBy teachers').lean();
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Selected batch not found.' });
    }
    if (req.user.role === 'teacher' && !isBatchMember(batch, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not a teacher in this batch.',
      });
    }

    const finalType = useLiveKit ? 'live' : type || 'recorded';
    const liveStatus = finalType === 'live' ? 'live' : 'ended';

    const lecture = await Lecture.create({
      ...rest,
      batchId: batch._id,
      provider: useLiveKit ? 'livekit' : 'youtube',
      type: finalType,
      liveStatus,
      youtubeVideoId: videoId,
      thumbnailUrl,
      createdBy: req.user._id,
    });

    if (useLiveKit) {
      lecture.livekitRoomName = `jnv-lecture-${lecture._id}`;
      await lecture.save();
    }

    if (lecture.isPublished) {
      notifyBatchStudents(lecture, finalType === 'live' ? 'LIVE NOW:' : 'New');
    }

    return res.status(201).json({
      success: true,
      message: finalType === 'live' ? 'Live class started!' : 'Lecture added successfully.',
      lecture: {
        id: String(lecture._id),
        batchId: String(lecture.batchId),
        provider: lecture.provider,
        liveStatus: lecture.liveStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/lectures/:id — strictly own lecture OR Head Teacher of batch OR Admin
router.patch('/:id', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Lecture not found.' });
    }

    const parsed = validateBody(updateLectureSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    await connectDB();
    const lecture = await Lecture.findById(req.params.id);
    if (!lecture) return res.status(404).json({ success: false, message: 'Lecture not found.' });

    const batch = await Batch.findById(lecture.batchId).select('_id createdBy teachers').lean();
    if (!canManageLecture(lecture, batch, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Locked — only the video owner, Head Teacher, or Admin can edit this lecture.',
      });
    }

    const wasLive = lecture.liveStatus === 'live';
    const wasPublished = lecture.isPublished;
    const { youtubeInput, batchId, ...updates } = parsed.data;

    if (batchId !== undefined) {
      if (!isValidObjectId(batchId)) {
        return res.status(400).json({ success: false, message: 'Invalid batch.' });
      }
      const targetBatch = await Batch.findById(batchId).select('_id createdBy teachers').lean();
      if (!targetBatch) return res.status(404).json({ success: false, message: 'Batch not found.' });
      if (req.user.role === 'teacher' && !isBatchMember(targetBatch, req.user._id)) {
        return res.status(403).json({ success: false, message: 'You are not a teacher in the target batch.' });
      }
      lecture.batchId = targetBatch._id;
    }

    if (youtubeInput !== undefined) {
      const trimmedYt = youtubeInput.trim();
      if (!trimmedYt) {
        if (lecture.provider !== 'livekit') {
          return res.status(400).json({ success: false, message: 'YouTube link or ID is required.' });
        }
      } else {
        const videoId = extractYouTubeVideoId(trimmedYt);
        if (!videoId) return res.status(400).json({ success: false, message: 'Invalid YouTube link or ID.' });
        lecture.youtubeVideoId = videoId;
        lecture.thumbnailUrl = buildYouTubeThumbnail(videoId);
      }
    }

    Object.assign(lecture, updates);
    await lecture.save();

    if (!wasLive && lecture.type === 'live' && lecture.liveStatus === 'live' && lecture.isPublished) {
      notifyBatchStudents(lecture, 'LIVE NOW:');
    } else if (!wasPublished && lecture.isPublished) {
      notifyBatchStudents(lecture, 'New');
    }

    return res.status(200).json({
      success: true,
      message: 'Lecture updated successfully.',
      lecture: { id: String(lecture._id), liveStatus: lecture.liveStatus },
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/lectures/:id — strictly own lecture OR Head Teacher of batch OR Admin
router.delete('/:id', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Lecture not found.' });
    }

    await connectDB();
    const lecture = await Lecture.findById(req.params.id).select('_id batchId createdBy');
    if (!lecture) return res.status(404).json({ success: false, message: 'Lecture not found.' });

    const batch = await Batch.findById(lecture.batchId).select('_id createdBy teachers').lean();
    if (!canManageLecture(lecture, batch, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Locked — only the video owner, Head Teacher, or Admin can delete this lecture.',
      });
    }

    await Promise.all([
      Lecture.deleteOne({ _id: lecture._id }),
      Progress.deleteMany({ lectureId: lecture._id }),
      LectureDoubt.deleteMany({ lectureId: lecture._id }),
    ]);

    return res.status(200).json({ success: true, message: 'Lecture deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
