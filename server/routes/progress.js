import { Router } from 'express';
import { connectDB } from '../config/db.js';
import { Lecture } from '../models/Lecture.js';
import { Batch } from '../models/Batch.js';
import { Enrollment } from '../models/Enrollment.js';
import { Progress } from '../models/Progress.js';
import { User } from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isValidObjectId } from '../utils/query.js';
import { setProgressSchema, validateBody } from '../utils/validators.js';

const router = Router();

// GET /api/progress/dashboard — role-aware minimal MongoDB aggregations
router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    await connectDB();

    // TEACHER DASHBOARD: shows ALL batches they are Head or Co-Teacher of (clickable!)
    if (req.user.role === 'teacher') {
      const myBatchFilter = {
        $or: [{ createdBy: req.user._id }, { teachers: req.user._id }],
      };

      const myBatches = await Batch.find(myBatchFilter)
        .select('_id name isActive createdBy teachers')
        .sort({ createdAt: -1 })
        .lean();

      const myBatchIds = myBatches.map((b) => b._id);
      const batchHeadMap = new Map(
        myBatches.map((b) => [String(b._id), String(b.createdBy) === String(req.user._id)])
      );

      const [countsAgg, recentDocs, lecCountsByBatch, stuCountsByBatch, enrolledStudents] =
        await Promise.all([
          myBatchIds.length
            ? Lecture.aggregate([
                { $match: { batchId: { $in: myBatchIds } } },
                {
                  $group: {
                    _id: null,
                    total: { $sum: 1 },
                    published: { $sum: { $cond: ['$isPublished', 1, 0] } },
                    drafts: { $sum: { $cond: ['$isPublished', 0, 1] } },
                  },
                },
              ])
            : [],
          myBatchIds.length
            ? Lecture.find({ batchId: { $in: myBatchIds } })
                .select('_id batchId title subject thumbnailUrl duration type liveStatus isPublished createdBy createdAt')
                .populate('batchId', 'name')
                .sort({ liveStatus: -1, createdAt: -1 })
                .limit(5)
                .lean()
            : [],
          myBatchIds.length
            ? Lecture.aggregate([
                { $match: { batchId: { $in: myBatchIds } } },
                { $group: { _id: '$batchId', count: { $sum: 1 } } },
              ])
            : [],
          myBatchIds.length
            ? Enrollment.aggregate([
                { $match: { batchId: { $in: myBatchIds }, status: 'active' } },
                { $group: { _id: '$batchId', count: { $sum: 1 } } },
              ])
            : [],
          myBatchIds.length
            ? Enrollment.countDocuments({ batchId: { $in: myBatchIds }, status: 'active' })
            : 0,
        ]);

      const lecMap = new Map(lecCountsByBatch.map((c) => [String(c._id), c.count]));
      const stuMap = new Map(stuCountsByBatch.map((c) => [String(c._id), c.count]));
      const stats = countsAgg[0] || { total: 0, published: 0, drafts: 0 };

      return res.status(200).json({
        success: true,
        role: 'teacher',
        stats: {
          myBatches: myBatches.length,
          enrolledStudents,
          totalLectures: stats.total,
          publishedLectures: stats.published,
          draftLectures: stats.drafts,
        },
        myBatches: myBatches.slice(0, 6).map((b) => ({
          id: String(b._id),
          name: b.name,
          isActive: Boolean(b.isActive),
          isHeadTeacher: String(b.createdBy) === String(req.user._id),
          teacherCount: 1 + (b.teachers?.length || 0),
          lectureCount: lecMap.get(String(b._id)) || 0,
          studentCount: stuMap.get(String(b._id)) || 0,
        })),
        recentLectures: recentDocs.map((d) => {
          const bId = String(d.batchId?._id || d.batchId);
          return {
            id: String(d._id),
            batchName: d.batchId?.name || 'Batch',
            title: d.title,
            subject: d.subject,
            thumbnailUrl: d.thumbnailUrl,
            duration: d.duration || '',
            type: d.type || 'recorded',
            liveStatus: d.liveStatus || 'ended',
            isPublished: d.isPublished,
            canEdit: Boolean(batchHeadMap.get(bId)) || String(d.createdBy) === String(req.user._id),
            createdAt: d.createdAt,
          };
        }),
      });
    }

    // ADMIN DASHBOARD
    if (req.user.role === 'admin') {
      const [
        totalStudents,
        totalTeachers,
        totalBatches,
        lectureStatsAgg,
        recentLectures,
        recentTeachers,
      ] = await Promise.all([
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'teacher' }),
        Batch.countDocuments({}),
        Lecture.aggregate([
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              published: { $sum: { $cond: ['$isPublished', 1, 0] } },
              drafts: { $sum: { $cond: ['$isPublished', 0, 1] } },
            },
          },
        ]),
        Lecture.find({})
          .select('_id title subject thumbnailUrl duration type liveStatus isPublished createdAt')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
        User.find({ role: 'teacher' })
          .select('_id name email subjectSpecialty isActive createdAt')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
      ]);

      const lecStats = lectureStatsAgg[0] || { total: 0, published: 0, drafts: 0 };

      return res.status(200).json({
        success: true,
        role: 'admin',
        stats: {
          totalStudents,
          totalTeachers,
          totalBatches,
          publishedLectures: lecStats.published,
          draftLectures: lecStats.drafts,
          totalLectures: lecStats.total,
        },
        recentLectures: recentLectures.map((d) => ({
          id: String(d._id),
          title: d.title,
          subject: d.subject,
          thumbnailUrl: d.thumbnailUrl,
          duration: d.duration || '',
          type: d.type || 'recorded',
          liveStatus: d.liveStatus || 'ended',
          isPublished: d.isPublished,
          createdAt: d.createdAt,
        })),
        recentTeachers: recentTeachers.map((t) => ({
          id: String(t._id),
          name: t.name,
          email: t.email,
          subjectSpecialty: t.subjectSpecialty || '',
          isActive: t.isActive,
        })),
      });
    }

    // STUDENT DASHBOARD: strictly limited to enrolled active batches
    const enrollments = await Enrollment.find({
      userId: req.user._id,
      status: 'active',
    })
      .select('batchId')
      .lean();

    const enrolledBatchIds = enrollments.map((e) => e.batchId);
    if (enrolledBatchIds.length === 0) {
      return res.status(200).json({
        success: true,
        role: 'student',
        enrolledBatchCount: 0,
        stats: { total: 0, watched: 0, remaining: 0, percent: 0 },
        liveNow: [],
        latestLectures: [],
        remainingLectures: [],
        subjectProgress: [],
      });
    }

    const [dash] = await Lecture.aggregate([
      { $match: { isPublished: true, batchId: { $in: enrolledBatchIds } } },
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
      {
        $addFields: {
          completed: { $ifNull: [{ $arrayElemAt: ['$prog.completed', 0] }, false] },
        },
      },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                watched: { $sum: { $cond: ['$completed', 1, 0] } },
              },
            },
          ],
          liveNow: [
            { $match: { type: 'live', liveStatus: 'live' } },
            { $limit: 2 },
            { $project: { _id: 1, title: 1, subject: 1, thumbnailUrl: 1 } },
          ],
          latest: [
            { $sort: { createdAt: -1 } },
            { $limit: 4 },
            {
              $project: {
                _id: 1,
                title: 1,
                subject: 1,
                thumbnailUrl: 1,
                duration: 1,
                type: 1,
                liveStatus: 1,
                completed: 1,
              },
            },
          ],
          remaining: [
            { $match: { completed: false } },
            { $sort: { createdAt: 1 } },
            { $limit: 4 },
            {
              $project: {
                _id: 1,
                title: 1,
                subject: 1,
                thumbnailUrl: 1,
                duration: 1,
                type: 1,
                liveStatus: 1,
              },
            },
          ],
          subjects: [
            {
              $group: {
                _id: '$subject',
                total: { $sum: 1 },
                watched: { $sum: { $cond: ['$completed', 1, 0] } },
              },
            },
            { $sort: { total: -1, _id: 1 } },
          ],
        },
      },
    ]);

    const summary = dash?.summary?.[0] || { total: 0, watched: 0 };
    const remainingCount = Math.max(0, summary.total - summary.watched);
    const percent = summary.total > 0 ? Math.round((summary.watched / summary.total) * 100) : 0;

    return res.status(200).json({
      success: true,
      role: 'student',
      enrolledBatchCount: enrolledBatchIds.length,
      stats: {
        total: summary.total,
        watched: summary.watched,
        remaining: remainingCount,
        percent,
      },
      liveNow: (dash?.liveNow || []).map((l) => ({
        id: String(l._id),
        title: l.title,
        subject: l.subject,
        thumbnailUrl: l.thumbnailUrl,
      })),
      latestLectures: (dash?.latest || []).map((l) => ({
        id: String(l._id),
        title: l.title,
        subject: l.subject,
        thumbnailUrl: l.thumbnailUrl,
        duration: l.duration || '',
        type: l.type || 'recorded',
        liveStatus: l.liveStatus || 'ended',
        completed: Boolean(l.completed),
      })),
      remainingLectures: (dash?.remaining || []).map((l) => ({
        id: String(l._id),
        title: l.title,
        subject: l.subject,
        thumbnailUrl: l.thumbnailUrl,
        duration: l.duration || '',
        type: l.type || 'recorded',
        liveStatus: l.liveStatus || 'ended',
      })),
      subjectProgress: (dash?.subjects || []).map((s) => ({
        subject: s._id,
        total: s.total,
        watched: s.watched,
        percent: s.total > 0 ? Math.round((s.watched / s.total) * 100) : 0,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/progress/:lectureId — idempotent explicit set (used by YouTube auto-complete on ENDED / 90%)
router.put('/:lectureId', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.lectureId)) {
      return res.status(404).json({ success: false, message: 'Lecture not found.' });
    }
    const parsed = validateBody(setProgressSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    await connectDB();
    const lecture = await Lecture.findOne({ _id: req.params.lectureId, isPublished: true })
      .select('_id batchId')
      .lean();
    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found.' });
    }

    const enrolled = await Enrollment.findOne({
      userId: req.user._id,
      batchId: lecture.batchId,
      status: 'active',
    })
      .select('_id')
      .lean();
    if (!enrolled) {
      return res.status(403).json({ success: false, message: 'Not enrolled in this batch.' });
    }

    await Progress.findOneAndUpdate(
      { userId: req.user._id, lectureId: lecture._id },
      {
        $set: {
          completed: parsed.data.completed,
          completedAt: parsed.data.completed ? new Date() : null,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    return res.status(200).json({
      success: true,
      lectureId: String(lecture._id),
      completed: parsed.data.completed,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/progress/:lectureId/toggle — manual toggle for quick-check
router.post('/:lectureId/toggle', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.lectureId)) {
      return res.status(404).json({ success: false, message: 'Lecture not found.' });
    }

    await connectDB();
    const lecture = await Lecture.findOne({ _id: req.params.lectureId, isPublished: true })
      .select('_id batchId')
      .lean();
    if (!lecture) {
      return res.status(404).json({ success: false, message: 'Lecture not found.' });
    }

    const enrolled = await Enrollment.findOne({
      userId: req.user._id,
      batchId: lecture.batchId,
      status: 'active',
    })
      .select('_id')
      .lean();
    if (!enrolled) {
      return res.status(403).json({ success: false, message: 'Not enrolled in this batch.' });
    }

    const existing = await Progress.findOne({
      userId: req.user._id,
      lectureId: lecture._id,
    });

    const nextCompleted = !existing?.completed;
    await Progress.findOneAndUpdate(
      { userId: req.user._id, lectureId: lecture._id },
      {
        $set: {
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date() : null,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    return res.status(200).json({
      success: true,
      lectureId: String(lecture._id),
      completed: nextCompleted,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
