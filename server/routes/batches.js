import { Router } from 'express';
import { connectDB } from '../config/db.js';
import { Batch } from '../models/Batch.js';
import { User } from '../models/User.js';
import { Enrollment } from '../models/Enrollment.js';
import { Lecture } from '../models/Lecture.js';
import { Notification } from '../models/Notification.js';
import { sendPushToUsers } from '../utils/firebase.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  escapeRegex,
  parsePagination,
  buildPaginationMeta,
  isValidObjectId,
} from '../utils/query.js';
import {
  createBatchSchema,
  updateBatchSchema,
  addBatchTeacherSchema,
  validateBody,
} from '../utils/validators.js';

const router = Router();

function teacherMembershipQuery(userId) {
  return { $or: [{ createdBy: userId }, { teachers: userId }] };
}

function isHeadOrAdmin(batch, user) {
  return user.role === 'admin' || String(batch.createdBy) === String(user._id);
}

// GET /api/batches/options — batches user can filter by or add lectures into
router.get('/options', requireAuth, async (req, res, next) => {
  try {
    await connectDB();
    let docs = [];

    if (req.user.role === 'teacher') {
      docs = await Batch.find(teacherMembershipQuery(req.user._id))
        .select('_id name isActive createdBy')
        .sort({ createdAt: -1 })
        .lean();
    } else if (req.user.role === 'admin') {
      docs = await Batch.find({})
        .select('_id name isActive createdBy')
        .sort({ createdAt: -1 })
        .lean();
    } else {
      const enrollments = await Enrollment.find({ userId: req.user._id, status: 'active' })
        .select('batchId')
        .lean();
      const batchIds = enrollments.map((e) => e.batchId);
      docs = batchIds.length
        ? await Batch.find({ _id: { $in: batchIds }, isActive: true })
            .select('_id name isActive')
            .sort({ createdAt: -1 })
            .lean()
        : [];
    }

    return res.status(200).json({
      success: true,
      items: docs.map((b) => ({
        id: String(b._id),
        name: b.name,
        isActive: Boolean(b.isActive),
        isHeadTeacher:
          req.user.role === 'admin' ||
          (b.createdBy ? String(b.createdBy) === String(req.user._id) : false),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/batches — server-side MongoDB search, filter & pagination
router.get('/', requireAuth, async (req, res, next) => {
  try {
    await connectDB();
    const { page, limit, skip } = parsePagination(req.query, 9, 24);
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
    const tab = typeof req.query.tab === 'string' ? req.query.tab.trim().toLowerCase() : 'all';

    const match = {};
    if (req.user.role === 'teacher') {
      Object.assign(match, teacherMembershipQuery(req.user._id));
      if (tab === 'active') match.isActive = true;
      if (tab === 'inactive') match.isActive = false;
    } else if (req.user.role === 'admin') {
      if (tab === 'active') match.isActive = true;
      if (tab === 'inactive') match.isActive = false;
    } else {
      match.isActive = true;
    }

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      const searchCond = [{ name: rx }, { description: rx }];
      if (match.$or) {
        match.$and = [{ $or: match.$or }, { $or: searchCond }];
        delete match.$or;
      } else {
        match.$or = searchCond;
      }
    }

    // Student view with MongoDB Enrollment lookup
    if (req.user.role === 'student') {
      const pipeline = [
        { $match: match },
        {
          $lookup: {
            from: 'enrollments',
            let: { bId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$batchId', '$$bId'] },
                      { $eq: ['$userId', req.user._id] },
                      { $eq: ['$status', 'active'] },
                    ],
                  },
                },
              },
              { $project: { _id: 1 } },
            ],
            as: 'enr',
          },
        },
        { $addFields: { enrolled: { $gt: [{ $size: '$enr' }, 0] } } },
      ];

      if (tab === 'enrolled') pipeline.push({ $match: { enrolled: true } });
      if (tab === 'available') pipeline.push({ $match: { enrolled: false } });

      pipeline.push({
        $facet: {
          items: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: 'users',
                localField: 'createdBy',
                foreignField: '_id',
                as: 'teacher',
              },
            },
            {
              $project: {
                _id: 1,
                name: 1,
                description: 1,
                price: 1,
                isActive: 1,
                enrolled: 1,
                createdAt: 1,
                teacherCount: { $add: [1, { $size: { $ifNull: ['$teachers', []] } }] },
                teacherName: { $ifNull: [{ $arrayElemAt: ['$teacher.name', 0] }, 'Faculty'] },
              },
            },
          ],
          meta: [{ $count: 'total' }],
        },
      });

      const [result] = await Batch.aggregate(pipeline);
      const totalItems = result?.meta?.[0]?.total || 0;
      const pageDocs = result?.items || [];

      const pageBatchIds = pageDocs.map((d) => d._id);
      const lecCounts = pageBatchIds.length
        ? await Lecture.aggregate([
            { $match: { batchId: { $in: pageBatchIds }, isPublished: true } },
            { $group: { _id: '$batchId', count: { $sum: 1 } } },
          ])
        : [];
      const lecMap = new Map(lecCounts.map((c) => [String(c._id), c.count]));

      return res.status(200).json({
        success: true,
        items: pageDocs.map((b) => ({
          id: String(b._id),
          name: b.name,
          description: b.description || '',
          price: b.price || 0,
          isActive: Boolean(b.isActive),
          enrolled: Boolean(b.enrolled),
          teacherName: b.teacherName,
          teacherCount: b.teacherCount || 1,
          lectureCount: lecMap.get(String(b._id)) || 0,
          createdAt: b.createdAt,
        })),
        pagination: buildPaginationMeta({ page, limit, totalItems }),
      });
    }

    // Teacher & Admin paginated query
    const [docs, totalItems] = await Promise.all([
      Batch.find(match)
        .select('_id name description price isActive createdBy teachers createdAt')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Batch.countDocuments(match),
    ]);

    const pageBatchIds = docs.map((d) => d._id);
    const [lecCounts, stuCounts] = pageBatchIds.length
      ? await Promise.all([
          Lecture.aggregate([
            { $match: { batchId: { $in: pageBatchIds } } },
            { $group: { _id: '$batchId', count: { $sum: 1 } } },
          ]),
          Enrollment.aggregate([
            { $match: { batchId: { $in: pageBatchIds }, status: 'active' } },
            { $group: { _id: '$batchId', count: { $sum: 1 } } },
          ]),
        ])
      : [[], []];

    const lecMap = new Map(lecCounts.map((c) => [String(c._id), c.count]));
    const stuMap = new Map(stuCounts.map((c) => [String(c._id), c.count]));

    return res.status(200).json({
      success: true,
      items: docs.map((b) => {
        const headId = String(b.createdBy?._id || b.createdBy);
        const isHead = req.user.role === 'admin' || headId === String(req.user._id);
        return {
          id: String(b._id),
          name: b.name,
          description: b.description || '',
          price: b.price || 0,
          isActive: Boolean(b.isActive),
          teacherName: b.createdBy?.name || 'Faculty',
          teacherCount: 1 + (b.teachers?.length || 0),
          createdBy: headId,
          isHeadTeacher: isHead,
          lectureCount: lecMap.get(String(b._id)) || 0,
          studentCount: stuMap.get(String(b._id)) || 0,
          createdAt: b.createdAt,
        };
      }),
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/batches — Teacher creates batch as Head Teacher
router.post('/', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const parsed = validateBody(createBatchSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    await connectDB();
    const batch = await Batch.create({
      ...parsed.data,
      createdBy: req.user._id,
      teachers: [],
    });

    return res.status(201).json({
      success: true,
      message: 'Batch created successfully.',
      batch: {
        id: String(batch._id),
        name: batch.name,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/batches/:id/teachers — view Head Teacher + Co-Teachers
router.get('/:id/teachers', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }
    await connectDB();
    const batch = await Batch.findById(req.params.id)
      .populate('createdBy', 'name email subjectSpecialty')
      .populate('teachers', 'name email subjectSpecialty isActive')
      .lean();

    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }
    if (!isHeadOrAdmin({ createdBy: batch.createdBy?._id || batch.createdBy }, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Only the Head Teacher or Admin can manage batch teachers.',
      });
    }

    return res.status(200).json({
      success: true,
      headTeacher: batch.createdBy
        ? {
            id: String(batch.createdBy._id),
            name: batch.createdBy.name,
            email: batch.createdBy.email,
            subjectSpecialty: batch.createdBy.subjectSpecialty || '',
          }
        : null,
      coTeachers: (batch.teachers || []).map((t) => ({
        id: String(t._id),
        name: t.name,
        email: t.email,
        subjectSpecialty: t.subjectSpecialty || '',
        isActive: Boolean(t.isActive),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/batches/:id/teachers/search?q= — debounced MongoDB search for teachers to add
router.get('/:id/teachers/search', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }
    await connectDB();
    const batch = await Batch.findById(req.params.id).select('_id createdBy teachers').lean();
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }
    if (!isHeadOrAdmin(batch, req.user)) {
      return res.status(403).json({ success: false, message: 'Permission denied.' });
    }

    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const excludeIds = [batch.createdBy, ...(batch.teachers || [])];

    const filter = {
      role: 'teacher',
      isActive: true,
      _id: { $nin: excludeIds },
    };
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { subjectSpecialty: rx }];
    }

    const results = await User.find(filter)
      .select('_id name email subjectSpecialty')
      .sort({ name: 1 })
      .limit(8)
      .lean();

    return res.status(200).json({
      success: true,
      items: results.map((t) => ({
        id: String(t._id),
        name: t.name,
        email: t.email,
        subjectSpecialty: t.subjectSpecialty || '',
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/batches/:id/teachers — Head Teacher or Admin invites/adds Co-Teacher
router.post('/:id/teachers', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }
    const parsed = validateBody(addBatchTeacherSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    if (!isValidObjectId(parsed.data.teacherId)) {
      return res.status(400).json({ success: false, message: 'Invalid teacher ID.' });
    }

    await connectDB();
    const [batch, teacher] = await Promise.all([
      Batch.findById(req.params.id).select('_id name createdBy teachers'),
      User.findOne({ _id: parsed.data.teacherId, role: 'teacher', isActive: true })
        .select('_id name email subjectSpecialty')
        .lean(),
    ]);

    if (!batch) return res.status(404).json({ success: false, message: 'Batch not found.' });
    if (!isHeadOrAdmin(batch, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Only the Head Teacher or Admin can add co-teachers.',
      });
    }
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher account not found.' });
    }
    if (String(batch.createdBy) === String(teacher._id)) {
      return res.status(400).json({ success: false, message: 'This teacher is already the Head Teacher.' });
    }

    await Batch.updateOne({ _id: batch._id }, { $addToSet: { teachers: teacher._id } });

    // Send instant in-app + FCM push notification to the invited teacher
    const msg = `You were added as a co-teacher in "${batch.name}".`;
    const link = `/lectures?batchId=${batch._id}`;
    await Notification.create({
      userId: teacher._id,
      title: 'Added to Batch',
      message: msg,
      type: 'announcement',
      link,
      read: false,
    }).catch(() => {});
    sendPushToUsers([teacher._id], {
      title: 'Added to Batch',
      body: msg,
      link,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: `${teacher.name} added to ${batch.name}.`,
      teacher: {
        id: String(teacher._id),
        name: teacher.name,
        email: teacher.email,
        subjectSpecialty: teacher.subjectSpecialty || '',
        isActive: true,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/batches/:id/teachers/:teacherId — Head Teacher or Admin removes Co-Teacher
router.delete('/:id/teachers/:teacherId', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id) || !isValidObjectId(req.params.teacherId)) {
      return res.status(404).json({ success: false, message: 'Batch or teacher not found.' });
    }
    await connectDB();
    const batch = await Batch.findById(req.params.id).select('_id createdBy');
    if (!batch) return res.status(404).json({ success: false, message: 'Batch not found.' });
    if (!isHeadOrAdmin(batch, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Only the Head Teacher or Admin can remove co-teachers.',
      });
    }

    await Batch.updateOne({ _id: batch._id }, { $pull: { teachers: req.params.teacherId } });
    return res.status(200).json({ success: true, message: 'Co-teacher removed from batch.' });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/batches/:id — strictly Head Teacher or Admin
router.patch('/:id', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }
    const parsed = validateBody(updateBatchSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ success: false, message: parsed.error, fieldErrors: parsed.fieldErrors });
    }

    await connectDB();
    const batch = await Batch.findById(req.params.id);
    if (!batch) return res.status(404).json({ success: false, message: 'Batch not found.' });
    if (!isHeadOrAdmin(batch, req.user)) {
      return res.status(403).json({ success: false, message: 'Only the Head Teacher or Admin can edit this batch.' });
    }

    Object.assign(batch, parsed.data);
    await batch.save();
    return res.status(200).json({ success: true, message: 'Batch updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/batches/:id — strictly Head Teacher or Admin
router.delete('/:id', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }
    await connectDB();
    const batch = await Batch.findById(req.params.id).select('_id createdBy');
    if (!batch) return res.status(404).json({ success: false, message: 'Batch not found.' });
    if (!isHeadOrAdmin(batch, req.user)) {
      return res.status(403).json({ success: false, message: 'Only the Head Teacher or Admin can delete this batch.' });
    }

    await Promise.all([
      Lecture.deleteMany({ batchId: batch._id }),
      Enrollment.deleteMany({ batchId: batch._id }),
      Batch.deleteOne({ _id: batch._id }),
    ]);

    return res.status(200).json({ success: true, message: 'Batch deleted successfully.' });
  } catch (err) {
    return next(err);
  }
});

// POST /api/batches/:id/enroll — Student enrolls in active batch
router.post('/:id/enroll', requireAuth, requireRole('student'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }
    await connectDB();
    const batch = await Batch.findOne({ _id: req.params.id, isActive: true }).select('_id name').lean();
    if (!batch) return res.status(404).json({ success: false, message: 'Batch not found or inactive.' });

    await Enrollment.findOneAndUpdate(
      { userId: req.user._id, batchId: batch._id },
      { $set: { status: 'active', enrolledAt: new Date() } },
      { upsert: true, returnDocument: 'after' }
    );

    return res.status(200).json({ success: true, message: `Enrolled in ${batch.name}!` });
  } catch (err) {
    return next(err);
  }
});

export default router;
