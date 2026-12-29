import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Lecture } from '../models/Lecture.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  escapeRegex,
  parsePagination,
  buildPaginationMeta,
  isValidObjectId,
} from '../utils/query.js';
import {
  createTeacherSchema,
  updateTeacherSchema,
  resetTeacherPasswordSchema,
  validateBody,
} from '../utils/validators.js';

const router = Router();

// Strictly ADMIN ONLY on every endpoint in this router
router.use(requireAuth, requireRole('admin'));

// GET /api/admin/teachers — server-side MongoDB search, filter & fixed pagination
router.get('/teachers', async (req, res, next) => {
  try {
    await connectDB();
    const { page, limit, skip } = parsePagination(req.query, 10, 25);
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'all';

    const filter = { role: 'teacher' };
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { subjectSpecialty: rx }];
    }

    const [teachers, totalItems] = await Promise.all([
      User.find(filter)
        .select('_id name email subjectSpecialty isActive createdAt lastLoginAt youtube.connected youtube.channelTitle')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    // Aggregate lecture counts strictly for ONLY this page's teacher IDs
    const pageTeacherIds = teachers.map((t) => t._id);
    const counts = pageTeacherIds.length
      ? await Lecture.aggregate([
          { $match: { createdBy: { $in: pageTeacherIds } } },
          { $group: { _id: '$createdBy', count: { $sum: 1 } } },
        ])
      : [];

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const items = teachers.map((t) => ({
      id: String(t._id),
      name: t.name,
      email: t.email,
      subjectSpecialty: t.subjectSpecialty || '',
      isActive: Boolean(t.isActive),
      lectureCount: countMap.get(String(t._id)) || 0,
      youtube: {
        connected: Boolean(t.youtube?.connected),
        channelTitle: t.youtube?.channelTitle || '',
      },
      lastLoginAt: t.lastLoginAt,
      createdAt: t.createdAt,
    }));

    return res.status(200).json({
      success: true,
      items,
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/teachers — Admin creates teacher account
router.post('/teachers', async (req, res, next) => {
  try {
    const parsed = validateBody(createTeacherSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    const { name, email, password, subjectSpecialty } = parsed.data;
    await connectDB();

    const exists = await User.findOne({ email }).select('_id').lean();
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
        fieldErrors: { email: 'Email is already registered.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const teacher = await User.create({
      name,
      email,
      passwordHash,
      role: 'teacher',
      subjectSpecialty,
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: 'Teacher account created successfully.',
      teacher: {
        id: String(teacher._id),
        name: teacher.name,
        email: teacher.email,
        subjectSpecialty: teacher.subjectSpecialty || '',
        isActive: teacher.isActive,
        lectureCount: 0,
        createdAt: teacher.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/teachers/:id
router.patch('/teachers/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    const parsed = validateBody(updateTeacherSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    await connectDB();
    const teacher = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'teacher' },
      { $set: parsed.data },
      { returnDocument: 'after' }
    ).select('_id name email subjectSpecialty isActive createdAt lastLoginAt');

    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Teacher updated successfully.',
      teacher: {
        id: String(teacher._id),
        name: teacher.name,
        email: teacher.email,
        subjectSpecialty: teacher.subjectSpecialty || '',
        isActive: Boolean(teacher.isActive),
        createdAt: teacher.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/teachers/:id/password
router.patch('/teachers/:id/password', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    const parsed = validateBody(resetTeacherPasswordSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    await connectDB();
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' }).select('_id');
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await User.updateOne({ _id: teacher._id }, { $set: { passwordHash } });

    return res.status(200).json({
      success: true,
      message: 'Teacher password updated successfully.',
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/admin/teachers/:id
router.delete('/teachers/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    await connectDB();
    const teacher = await User.findOneAndDelete({ _id: req.params.id, role: 'teacher' }).select('_id');
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Teacher account removed.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
