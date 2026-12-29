import { Router } from 'express';
import { z } from 'zod';
import { connectDB } from '../config/db.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { parsePagination, buildPaginationMeta, isValidObjectId } from '../utils/query.js';
import { validateBody } from '../utils/validators.js';

const router = Router();

const deviceTokenSchema = z
  .object({
    token: z.string().trim().min(20).max(500),
  })
  .strict();

// GET /api/notifications — server-paginated user-scoped notifications
router.get('/', requireAuth, async (req, res, next) => {
  try {
    await connectDB();
    const { page, limit, skip } = parsePagination(req.query, 8, 20);
    const filter = { userId: req.user._id };

    const [items, totalItems, unreadCount] = await Promise.all([
      Notification.find(filter)
        .select('_id title message type link read createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ userId: req.user._id, read: false }),
    ]);

    return res.status(200).json({
      success: true,
      unreadCount,
      items: items.map((n) => ({
        id: String(n._id),
        title: n.title,
        message: n.message,
        type: n.type,
        link: n.link || '',
        read: Boolean(n.read),
        createdAt: n.createdAt,
      })),
      pagination: buildPaginationMeta({ page, limit, totalItems }),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/notifications/device-token — save FCM device token for Web / Play Store push
router.post('/device-token', requireAuth, async (req, res, next) => {
  try {
    const parsed = validateBody(deviceTokenSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    await connectDB();
    await User.updateOne(
      { _id: req.user._id },
      { $addToSet: { fcmTokens: parsed.data.token } }
    );
    return res.status(200).json({ success: true, message: 'Push notifications enabled.' });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/notifications/device-token — remove FCM device token
router.delete('/device-token', requireAuth, async (req, res, next) => {
  try {
    const parsed = validateBody(deviceTokenSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    await connectDB();
    await User.updateOne(
      { _id: req.user._id },
      { $pull: { fcmTokens: parsed.data.token } }
    );
    return res.status(200).json({ success: true, message: 'Push notifications disabled.' });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/notifications/read-all
router.patch('/read-all', requireAuth, async (req, res, next) => {
  try {
    await connectDB();
    await Notification.updateMany(
      { userId: req.user._id, read: false },
      { $set: { read: true } }
    );
    return res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', requireAuth, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    await connectDB();
    await Notification.updateOne(
      { _id: req.params.id, userId: req.user._id },
      { $set: { read: true } }
    );
    return res.status(200).json({ success: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
