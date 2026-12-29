import { Router } from 'express';
import {
  AccessToken,
  EgressClient,
  StreamOutput,
  StreamProtocol,
} from 'livekit-server-sdk';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { Lecture } from '../models/Lecture.js';
import { Batch } from '../models/Batch.js';
import { Enrollment } from '../models/Enrollment.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { isValidObjectId } from '../utils/query.js';
import {
  isEnvRtmpConfigured,
  getStreamTargetAvailability,
  resolveYouTubeTargetForTeacher,
  createUnlistedLiveBroadcast,
  getAccessTokenForLecture,
  completeLiveBroadcast,
} from '../utils/youtube.js';

const router = Router();

function isLiveKitConfigured() {
  return Boolean(env.livekitUrl && env.livekitApiKey && env.livekitApiSecret);
}

function getLiveKitHttpHost() {
  // EgressClient expects https:// instead of wss://
  return env.livekitUrl.replace(/^wss:\/\//i, 'https://').replace(/^ws:\/\//i, 'http://');
}

function isBatchHead(batch, userId) {
  return String(batch.createdBy) === String(userId);
}

function isBatchMember(batch, userId) {
  const uid = String(userId);
  if (String(batch.createdBy) === uid) return true;
  return (batch.teachers || []).some((id) => String(id) === uid);
}

function canControlLecture(lecture, batch, user) {
  if (user.role === 'admin') return true;
  if (user.role !== 'teacher') return false;
  if (batch && isBatchHead(batch, user._id)) return true;
  return String(lecture.createdBy) === String(user._id);
}

// GET /api/livekit/status — boolean config status only (never leaks keys)
router.get('/status', requireAuth, async (req, res, next) => {
  try {
    await connectDB();
    const target = await getStreamTargetAvailability(
      req.user.role === 'teacher' ? req.user._id : null
    );
    return res.status(200).json({
      success: true,
      configured: isLiveKitConfigured(),
      rtmpConfigured: target.configured || isEnvRtmpConfigured(),
      youtubeMode: target.mode,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/livekit/token — mints a scoped LiveKit room token for an authorized batch lecture
router.post('/token', requireAuth, async (req, res, next) => {
  try {
    if (!isLiveKitConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'LIVEKIT_NOT_CONFIGURED',
        message: 'Live classroom is temporarily unavailable. Please try again shortly.',
      });
    }

    const lectureId = String(req.body?.lectureId || '').trim();
    if (!isValidObjectId(lectureId)) {
      return res.status(400).json({ success: false, message: 'Invalid lecture ID.' });
    }

    await connectDB();
    const lecture = await Lecture.findById(lectureId)
      .select('_id batchId createdBy provider liveStatus livekitRoomName isPublished title')
      .lean();

    if (!lecture || lecture.provider !== 'livekit') {
      return res.status(404).json({ success: false, message: 'Live classroom not found.' });
    }

    const batch = await Batch.findById(lecture.batchId).select('_id createdBy teachers').lean();
    if (!batch) {
      return res.status(404).json({ success: false, message: 'Batch not found.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isTeacherInBatch = req.user.role === 'teacher' && isBatchMember(batch, req.user._id);

    if (req.user.role === 'teacher' && !isTeacherInBatch) {
      return res.status(403).json({ success: false, message: 'You do not have access to this batch.' });
    }

    if (req.user.role === 'student') {
      if (!lecture.isPublished) {
        return res.status(404).json({ success: false, message: 'Live classroom not found.' });
      }
      const enrolled = await Enrollment.findOne({
        userId: req.user._id,
        batchId: lecture.batchId,
        status: 'active',
      })
        .select('_id')
        .lean();
      if (!enrolled) {
        return res.status(403).json({
          success: false,
          message: 'Please enroll in this batch to join the live class.',
        });
      }
    }

    const roomName = lecture.livekitRoomName || `jnv-lecture-${lecture._id}`;
    const isHost = isAdmin || isTeacherInBatch;

    const at = new AccessToken(env.livekitApiKey, env.livekitApiSecret, {
      identity: `${req.user.role}-${req.user._id}`,
      name: `${req.user.name}${isHost ? ' (Teacher)' : ''}`,
      ttl: '2h',
    });

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canSubscribe: true,
      canPublish: isHost, // Teachers publish camera/mic/screen; students watch cleanly
      canPublishData: true, // Built-in instant live chat & hand-raise data channel
      roomAdmin: isHost, // Teachers can mute/manage participants
    });

    const token = await at.toJwt();
    const streamTarget = isHost
      ? await getStreamTargetAvailability(req.user.role === 'teacher' ? req.user._id : null)
      : { configured: false, mode: 'none' };

    return res.status(200).json({
      success: true,
      serverUrl: env.livekitUrl,
      token,
      roomName,
      isHost,
      rtmpConfigured: streamTarget.configured,
      youtubeMode: streamTarget.mode,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/livekit/egress/start — background RTMP push from LiveKit room -> YouTube Live
router.post('/egress/start', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    if (!isLiveKitConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Live classroom is temporarily unavailable.',
      });
    }

    const lectureId = String(req.body?.lectureId || '').trim();
    if (!isValidObjectId(lectureId)) {
      return res.status(400).json({ success: false, message: 'Invalid lecture ID.' });
    }

    await connectDB();
    const lecture = await Lecture.findById(lectureId);
    if (!lecture || lecture.provider !== 'livekit') {
      return res.status(404).json({ success: false, message: 'Live classroom not found.' });
    }

    const batch = await Batch.findById(lecture.batchId).select('_id createdBy teachers').lean();
    if (!canControlLecture(lecture, batch, req.user)) {
      return res.status(403).json({ success: false, message: 'Permission denied.' });
    }

    if (lecture.egressId) {
      return res.status(200).json({
        success: true,
        egressId: lecture.egressId,
        youtubeVideoId: lecture.youtubeVideoId || '',
        message: 'YouTube stream is already running.',
      });
    }

    const target = await resolveYouTubeTargetForTeacher(
      req.user.role === 'teacher' ? req.user._id : lecture.createdBy
    );
    if (!target) {
      return res.status(503).json({
        success: false,
        message: 'No YouTube channel is connected yet. Connect one in Settings to stream live.',
      });
    }

    let rtmpUrl = '';
    let streamKey = '';
    if (target.mode === 'env_rtmp') {
      rtmpUrl = target.rtmpUrl;
      streamKey = target.streamKey;
    } else {
      const created = await createUnlistedLiveBroadcast(target.accessToken, {
        title: lecture.title,
        description: lecture.description || '',
      });
      rtmpUrl = created.rtmpUrl;
      streamKey = created.streamKey;
      lecture.youtubeBroadcastId = created.broadcastId;
      lecture.youtubeStreamId = created.streamId;
      lecture.youtubeVideoId = created.videoId;
      lecture.thumbnailUrl = `https://img.youtube.com/vi/${created.videoId}/hqdefault.jpg`;
      lecture.youtubeChannelOwner = target.mode;
      lecture.youtubeOwnerUserId = target.ownerUserId;
    }

    const roomName = lecture.livekitRoomName || `jnv-lecture-${lecture._id}`;
    const egressClient = new EgressClient(
      getLiveKitHttpHost(),
      env.livekitApiKey,
      env.livekitApiSecret
    );

    const streamOutput = new StreamOutput({
      protocol: StreamProtocol.RTMP,
      urls: [`${rtmpUrl}/${streamKey}`],
    });

    const info = await egressClient.startRoomCompositeEgress(roomName, streamOutput, {
      layout: 'speaker',
    });

    lecture.egressId = info.egressId || '';
    lecture.liveStatus = 'live';
    await lecture.save();

    return res.status(200).json({
      success: true,
      egressId: lecture.egressId,
      youtubeVideoId: lecture.youtubeVideoId || '',
      channelTitle: target.channelTitle || '',
      message:
        target.mode === 'env_rtmp'
          ? 'Streaming live to YouTube in background!'
          : `Streaming live to "${target.channelTitle}" (Unlisted)! Replay will auto-save.`,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/livekit/egress/stop — stop YouTube RTMP stream cleanly
router.post('/egress/stop', requireAuth, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const lectureId = String(req.body?.lectureId || '').trim();
    if (!isValidObjectId(lectureId)) {
      return res.status(400).json({ success: false, message: 'Invalid lecture ID.' });
    }

    await connectDB();
    const lecture = await Lecture.findById(lectureId);
    if (!lecture) return res.status(404).json({ success: false, message: 'Lecture not found.' });

    const batch = await Batch.findById(lecture.batchId).select('_id createdBy teachers').lean();
    if (!canControlLecture(lecture, batch, req.user)) {
      return res.status(403).json({ success: false, message: 'Permission denied.' });
    }

    if (lecture.egressId && isLiveKitConfigured()) {
      const egressClient = new EgressClient(
        getLiveKitHttpHost(),
        env.livekitApiKey,
        env.livekitApiSecret
      );
      await egressClient.stopEgress(lecture.egressId).catch((e) => {
        console.error('[Egress Stop]', e?.message || e);
      });
    }

    // Complete YouTube OAuth broadcast so replay saves automatically
    if (lecture.youtubeBroadcastId) {
      try {
        const accessToken = await getAccessTokenForLecture(lecture);
        if (accessToken) {
          await completeLiveBroadcast(accessToken, lecture.youtubeBroadcastId);
        }
      } catch (e) {
        console.warn('[YouTube End Broadcast]', e?.message || e);
      }
    }

    lecture.egressId = '';
    if (req.body?.endClass) {
      lecture.liveStatus = 'ended';
    }
    await lecture.save();

    return res.status(200).json({
      success: true,
      liveStatus: lecture.liveStatus,
      egressId: '',
      youtubeVideoId: lecture.youtubeVideoId || '',
      message: req.body?.endClass ? 'Live class ended.' : 'YouTube stream stopped.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
