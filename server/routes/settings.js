import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import {
  updateProfileSchema,
  updateNotificationsSchema,
  changePasswordSchema,
  validateBody,
} from '../utils/validators.js';

const router = Router();

// GET /api/settings
router.get('/', requireAuth, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

// PATCH /api/settings/profile
router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const parsed = validateBody(updateProfileSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    await connectDB();
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    user.name = parsed.data.name;
    if (req.user.role !== 'student' && parsed.data.subjectSpecialty !== undefined) {
      user.subjectSpecialty = parsed.data.subjectSpecialty;
    }
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/settings/notifications
router.patch('/notifications', requireAuth, async (req, res, next) => {
  try {
    const parsed = validateBody(updateNotificationsSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
      });
    }

    await connectDB();
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { notificationPrefs: parsed.data } },
      { returnDocument: 'after' }
    );

    return res.status(200).json({
      success: true,
      message: 'Notification preferences saved.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/settings/password
router.patch('/password', requireAuth, async (req, res, next) => {
  try {
    const parsed = validateBody(changePasswordSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    await connectDB();
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    const match = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
        fieldErrors: { currentPassword: 'Incorrect current password.' },
      });
    }

    user.passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
