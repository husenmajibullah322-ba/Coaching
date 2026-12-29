import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { getGlobalSettings } from '../models/AppSetting.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { encryptSecret, decryptSecret } from '../utils/crypto.js';
import { isValidObjectId } from '../utils/query.js';
import { validateBody } from '../utils/validators.js';
import {
  isGoogleOAuthConfigured,
  isEnvRtmpConfigured,
  signOAuthState,
  verifyOAuthState,
  buildYouTubeOAuthUrl,
  exchangeCodeForTokens,
  fetchMyYouTubeChannel,
  revokeGoogleToken,
} from '../utils/youtube.js';

const router = Router();

const updateYouTubeSettingsSchema = z
  .object({
    allowTeacherYouTubeOAuth: z.boolean().optional(),
    fallbackToInstituteChannel: z.boolean().optional(),
  })
  .strict();

function getClientRedirectBase() {
  return env.clientUrl.split(',')[0].trim().replace(/\/+$/, '');
}

function buildSafeChannel(ch) {
  return {
    connected: Boolean(ch?.connected),
    channelId: ch?.channelId || '',
    channelTitle: ch?.channelTitle || '',
    channelThumbnail: ch?.channelThumbnail || '',
    connectedAt: ch?.connectedAt || null,
  };
}

// GET /api/youtube/status — safe OAuth & channel summary (never leaks tokens)
router.get('/status', requireAuth, async (req, res, next) => {
  try {
    await connectDB();
    const settings = await getGlobalSettings();
    const user = await User.findById(req.user._id)
      .select('role youtube.connected youtube.channelId youtube.channelTitle youtube.channelThumbnail youtube.connectedAt')
      .lean();

    return res.status(200).json({
      success: true,
      oauthConfigured: isGoogleOAuthConfigured(),
      rtmpEnvConfigured: isEnvRtmpConfigured(),
      allowTeacherYouTubeOAuth: Boolean(settings.allowTeacherYouTubeOAuth),
      fallbackToInstituteChannel: Boolean(settings.fallbackToInstituteChannel),
      instituteChannel: buildSafeChannel(settings.instituteYouTube),
      myChannel: buildSafeChannel(user?.youtube),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/youtube/settings — Admin toggles for Teacher-level YouTube OAuth
router.patch('/settings', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = validateBody(updateYouTubeSettingsSchema, req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        success: false,
        message: parsed.error,
        fieldErrors: parsed.fieldErrors,
      });
    }

    await connectDB();
    const settings = await getGlobalSettings();
    if (typeof parsed.data.allowTeacherYouTubeOAuth === 'boolean') {
      settings.allowTeacherYouTubeOAuth = parsed.data.allowTeacherYouTubeOAuth;
    }
    if (typeof parsed.data.fallbackToInstituteChannel === 'boolean') {
      settings.fallbackToInstituteChannel = parsed.data.fallbackToInstituteChannel;
    }
    await settings.save();

    return res.status(200).json({
      success: true,
      message: 'YouTube settings updated.',
      allowTeacherYouTubeOAuth: Boolean(settings.allowTeacherYouTubeOAuth),
      fallbackToInstituteChannel: Boolean(settings.fallbackToInstituteChannel),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/youtube/oauth/start?mode=institute|teacher — returns Google OAuth URL
router.get('/oauth/start', requireAuth, async (req, res, next) => {
  try {
    if (!isGoogleOAuthConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'OAUTH_NOT_CONFIGURED',
        message: 'YouTube linking is currently unavailable. Please try again later.',
      });
    }

    const mode = String(req.query.mode || 'teacher').trim().toLowerCase();
    if (mode !== 'institute' && mode !== 'teacher') {
      return res.status(400).json({ success: false, message: 'Invalid connection mode.' });
    }

    await connectDB();

    if (mode === 'institute') {
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only Admin can connect the Institute YouTube channel.',
        });
      }
    } else {
      if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only teachers can connect a YouTube channel.',
        });
      }
      const settings = await getGlobalSettings();
      if (req.user.role === 'teacher' && !settings.allowTeacherYouTubeOAuth) {
        return res.status(403).json({
          success: false,
          message: 'Personal YouTube connections are currently disabled by Admin.',
        });
      }
    }

    const state = signOAuthState({ userId: req.user._id, mode });
    const url = buildYouTubeOAuthUrl(state);

    return res.status(200).json({ success: true, url });
  } catch (err) {
    return next(err);
  }
});

// GET /api/youtube/oauth/callback — Google redirects here after user grants access
router.get('/oauth/callback', async (req, res) => {
  const redirectBase = `${getClientRedirectBase()}/settings`;
  const fail = (reason) =>
    res.redirect(`${redirectBase}?youtube=error&reason=${encodeURIComponent(reason)}`);

  try {
    if (req.query.error) {
      console.warn('[YouTube OAuth Error]', String(req.query.error));
      return fail('Google sign-in was cancelled or denied.');
    }

    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    if (!code || !state) {
      return fail('Missing authorization response from Google.');
    }

    let verified;
    try {
      verified = verifyOAuthState(state);
    } catch {
      return fail('Login session expired. Please try connecting again.');
    }

    await connectDB();
    const user = await User.findById(verified.userId)
      .select('_id role +youtube.encryptedRefreshToken')
      .lean();
    if (!user) return fail('Account not found.');

    if (verified.mode === 'institute' && user.role !== 'admin') {
      return fail('Permission denied.');
    }
    if (verified.mode === 'teacher') {
      if (user.role !== 'teacher' && user.role !== 'admin') {
        return fail('Permission denied.');
      }
      const settings = await getGlobalSettings();
      if (user.role === 'teacher' && !settings.allowTeacherYouTubeOAuth) {
        return fail('Teacher YouTube connections are disabled by Admin.');
      }
    }

    const tokens = await exchangeCodeForTokens(code);
    const channel = await fetchMyYouTubeChannel(tokens.access_token);

    if (verified.mode === 'institute') {
      const settings = await getGlobalSettings({ includeSecret: true });
      const encryptedRefreshToken = tokens.refresh_token
        ? encryptSecret(tokens.refresh_token)
        : settings.instituteYouTube?.encryptedRefreshToken || '';

      if (!encryptedRefreshToken) {
        return fail('Google did not return offline access. Please reconnect and allow access.');
      }

      settings.instituteYouTube = {
        connected: true,
        channelId: channel.channelId,
        channelTitle: channel.channelTitle,
        channelThumbnail: channel.channelThumbnail,
        encryptedRefreshToken,
        connectedBy: user._id,
        connectedAt: new Date(),
      };
      await settings.save();
    } else {
      const encryptedRefreshToken = tokens.refresh_token
        ? encryptSecret(tokens.refresh_token)
        : user.youtube?.encryptedRefreshToken || '';

      if (!encryptedRefreshToken) {
        return fail('Google did not return offline access. Please reconnect and allow access.');
      }

      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            youtube: {
              connected: true,
              channelId: channel.channelId,
              channelTitle: channel.channelTitle,
              channelThumbnail: channel.channelThumbnail,
              encryptedRefreshToken,
              connectedAt: new Date(),
            },
          },
        }
      );
    }

    return res.redirect(
      `${redirectBase}?youtube=connected&mode=${encodeURIComponent(verified.mode)}`
    );
  } catch (err) {
    console.error('[YouTube OAuth Callback]', err?.message || err);
    return fail('Could not connect YouTube channel. Please try again.');
  }
});

// DELETE /api/youtube/disconnect?mode=institute|teacher
router.delete('/disconnect', requireAuth, async (req, res, next) => {
  try {
    const mode = String(req.query.mode || 'teacher').trim().toLowerCase();
    await connectDB();

    if (mode === 'institute') {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Admin access required.' });
      }
      const settings = await getGlobalSettings({ includeSecret: true });
      if (settings.instituteYouTube?.encryptedRefreshToken) {
        try {
          await revokeGoogleToken(decryptSecret(settings.instituteYouTube.encryptedRefreshToken));
        } catch {
          // ignore revoke errors
        }
      }
      settings.instituteYouTube = {
        connected: false,
        channelId: '',
        channelTitle: '',
        channelThumbnail: '',
        encryptedRefreshToken: '',
        connectedBy: null,
        connectedAt: null,
      };
      await settings.save();

      return res.status(200).json({
        success: true,
        message: 'Institute YouTube channel disconnected.',
      });
    }

    const user = await User.findById(req.user._id)
      .select('+youtube.encryptedRefreshToken')
      .lean();
    if (user?.youtube?.encryptedRefreshToken) {
      try {
        await revokeGoogleToken(decryptSecret(user.youtube.encryptedRefreshToken));
      } catch {
        // ignore revoke errors
      }
    }
    await User.updateOne(
      { _id: req.user._id },
      {
        $set: {
          youtube: {
            connected: false,
            channelId: '',
            channelTitle: '',
            channelThumbnail: '',
            encryptedRefreshToken: '',
            connectedAt: null,
          },
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Your YouTube channel has been disconnected.',
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/youtube/admin/teachers/:id — Admin disconnects a specific teacher's channel
router.delete('/admin/teachers/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }
    await connectDB();
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' })
      .select('+youtube.encryptedRefreshToken')
      .lean();
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }
    if (teacher.youtube?.encryptedRefreshToken) {
      try {
        await revokeGoogleToken(decryptSecret(teacher.youtube.encryptedRefreshToken));
      } catch {
        // ignore revoke errors
      }
    }
    await User.updateOne(
      { _id: teacher._id },
      {
        $set: {
          youtube: {
            connected: false,
            channelId: '',
            channelTitle: '',
            channelThumbnail: '',
            encryptedRefreshToken: '',
            connectedAt: null,
          },
        },
      }
    );
    return res.status(200).json({
      success: true,
      message: "Teacher's YouTube channel disconnected.",
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
