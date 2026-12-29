import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env, getJwtSecret } from '../config/env.js';
import { getGlobalSettings } from '../models/AppSetting.js';
import { User } from '../models/User.js';
import { decryptSecret } from './crypto.js';

const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function extractYouTubeVideoId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  if (YT_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && YT_ID_REGEX.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && YT_ID_REGEX.test(vParam)) return vParam;

      const segments = parsed.pathname.split('/').filter(Boolean);
      const markerIndex = segments.findIndex((seg) =>
        ['embed', 'shorts', 'live', 'v'].includes(seg)
      );
      if (markerIndex !== -1 && segments[markerIndex + 1]) {
        const id = segments[markerIndex + 1];
        return YT_ID_REGEX.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function buildYouTubeThumbnail(videoId) {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube',
  'https://www.googleapis.com/auth/youtube.force-ssl',
].join(' ');

export function isGoogleOAuthConfigured() {
  return Boolean(
    env.googleOAuthClientId &&
      env.googleOAuthClientSecret &&
      env.googleOAuthRedirectUri
  );
}

export function isEnvRtmpConfigured() {
  return Boolean(env.youtubeRtmpUrl && env.youtubeStreamKey);
}

export function signOAuthState({ userId, mode }) {
  return jwt.sign(
    {
      purpose: 'yt-oauth',
      sub: String(userId),
      mode,
      nonce: crypto.randomBytes(8).toString('hex'),
    },
    getJwtSecret(),
    { expiresIn: '10m' }
  );
}

export function verifyOAuthState(stateToken) {
  const payload = jwt.verify(String(stateToken || ''), getJwtSecret());
  if (payload?.purpose !== 'yt-oauth' || !payload?.sub || !payload?.mode) {
    throw new Error('Invalid OAuth state.');
  }
  return { userId: payload.sub, mode: payload.mode };
}

export function buildYouTubeOAuthUrl(state) {
  const params = new URLSearchParams({
    client_id: env.googleOAuthClientId,
    redirect_uri: env.googleOAuthRedirectUri,
    response_type: 'code',
    scope: YOUTUBE_SCOPES,
    access_type: 'offline',
    include_granted_scopes: 'true',
    prompt: 'consent',
    state,
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function exchangeCodeForTokens(code) {
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: String(code || ''),
      client_id: env.googleOAuthClientId,
      client_secret: env.googleOAuthClientSecret,
      redirect_uri: env.googleOAuthRedirectUri,
      grant_type: 'authorization_code',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error_description || data.error || 'Could not exchange Google authorization code.');
  }
  return data;
}

export async function refreshGoogleAccessToken(refreshToken) {
  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: String(refreshToken || ''),
      client_id: env.googleOAuthClientId,
      client_secret: env.googleOAuthClientSecret,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Could not refresh YouTube access token.');
  }
  return data.access_token;
}

export async function revokeGoogleToken(token) {
  if (!token) return;
  await fetch(`${GOOGLE_REVOKE_URL}?token=${encodeURIComponent(token)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  }).catch(() => {});
}

export async function fetchMyYouTubeChannel(accessToken) {
  const res = await fetch(`${YOUTUBE_API_BASE}/channels?part=snippet&mine=true`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Could not fetch YouTube channel profile.');
  }
  const channel = data.items?.[0];
  if (!channel) {
    throw new Error('No YouTube channel found for this Google account. Create one on YouTube first.');
  }
  return {
    channelId: channel.id || '',
    channelTitle: channel.snippet?.title || 'YouTube Channel',
    channelThumbnail:
      channel.snippet?.thumbnails?.default?.url ||
      channel.snippet?.thumbnails?.medium?.url ||
      '',
  };
}

// Fast check (no external Google request) so LiveKit UI knows if Stream to YouTube is ready
export async function getStreamTargetAvailability(teacherId) {
  const settings = await getGlobalSettings();
  const hasInstituteOAuth = Boolean(settings.instituteYouTube?.connected);
  let hasTeacherOAuth = false;

  if (settings.allowTeacherYouTubeOAuth && teacherId) {
    const teacher = await User.findById(teacherId).select('youtube.connected').lean();
    hasTeacherOAuth = Boolean(teacher?.youtube?.connected);
  }

  const canUseOAuth =
    isGoogleOAuthConfigured() &&
    (hasTeacherOAuth ||
      (hasInstituteOAuth &&
        (!settings.allowTeacherYouTubeOAuth || settings.fallbackToInstituteChannel)));

  if (canUseOAuth) {
    return {
      configured: true,
      mode: hasTeacherOAuth ? 'teacher' : 'institute',
    };
  }

  if (isEnvRtmpConfigured()) {
    return { configured: true, mode: 'env_rtmp' };
  }

  return { configured: false, mode: 'none' };
}

// Resolves which YouTube channel should be used for a teacher's live broadcast
export async function resolveYouTubeTargetForTeacher(teacherId) {
  const settings = await getGlobalSettings({ includeSecret: true });

  // 1. Teacher's own channel (only when Admin allows it AND teacher connected)
  if (isGoogleOAuthConfigured() && settings.allowTeacherYouTubeOAuth && teacherId) {
    const teacher = await User.findById(teacherId)
      .select('youtube.connected youtube.channelTitle +youtube.encryptedRefreshToken')
      .lean();
    if (teacher?.youtube?.connected && teacher.youtube?.encryptedRefreshToken) {
      const refreshToken = decryptSecret(teacher.youtube.encryptedRefreshToken);
      const accessToken = await refreshGoogleAccessToken(refreshToken);
      return {
        mode: 'teacher',
        accessToken,
        channelTitle: teacher.youtube.channelTitle || 'Teacher Channel',
        ownerUserId: teacher._id,
      };
    }
  }

  // 2. Institute channel (when allowed by fallback toggle or teacher OAuth is disabled)
  const allowInstitute =
    !settings.allowTeacherYouTubeOAuth || settings.fallbackToInstituteChannel;
  if (
    isGoogleOAuthConfigured() &&
    allowInstitute &&
    settings.instituteYouTube?.connected &&
    settings.instituteYouTube?.encryptedRefreshToken
  ) {
    const refreshToken = decryptSecret(settings.instituteYouTube.encryptedRefreshToken);
    const accessToken = await refreshGoogleAccessToken(refreshToken);
    return {
      mode: 'institute',
      accessToken,
      channelTitle: settings.instituteYouTube.channelTitle || 'Institute Channel',
      ownerUserId: null,
    };
  }

  // 3. Static .env RTMP fallback
  if (isEnvRtmpConfigured()) {
    return {
      mode: 'env_rtmp',
      rtmpUrl: env.youtubeRtmpUrl,
      streamKey: env.youtubeStreamKey,
      channelTitle: 'Configured Stream Key',
      ownerUserId: null,
    };
  }

  return null;
}

// Gets an access token for a lecture's recorded OAuth owner (used to stop/complete broadcast)
export async function getAccessTokenForLecture(lecture) {
  if (!isGoogleOAuthConfigured()) return null;

  if (lecture.youtubeChannelOwner === 'teacher' && lecture.youtubeOwnerUserId) {
    const teacher = await User.findById(lecture.youtubeOwnerUserId)
      .select('youtube.connected +youtube.encryptedRefreshToken')
      .lean();
    if (teacher?.youtube?.connected && teacher.youtube?.encryptedRefreshToken) {
      return refreshGoogleAccessToken(decryptSecret(teacher.youtube.encryptedRefreshToken));
    }
  }

  if (lecture.youtubeChannelOwner === 'institute') {
    const settings = await getGlobalSettings({ includeSecret: true });
    if (
      settings.instituteYouTube?.connected &&
      settings.instituteYouTube?.encryptedRefreshToken
    ) {
      return refreshGoogleAccessToken(
        decryptSecret(settings.instituteYouTube.encryptedRefreshToken)
      );
    }
  }

  return null;
}

export async function createUnlistedLiveBroadcast(accessToken, { title, description = '' }) {
  const scheduledStartTime = new Date(Date.now() + 10_000).toISOString();

  // 1. Create Unlisted broadcast
  const bRes = await fetch(
    `${YOUTUBE_API_BASE}/liveBroadcasts?part=snippet,status,contentDetails`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        snippet: {
          title: String(title || 'JNV MISSIONS Live Class').slice(0, 100),
          description: String(description || '').slice(0, 4000),
          scheduledStartTime,
        },
        status: {
          privacyStatus: 'unlisted',
          selfDeclaredMadeForKids: false,
        },
        contentDetails: {
          enableAutoStart: true,
          enableAutoStop: true,
          enableDvr: true,
          recordFromStart: true,
        },
      }),
    }
  );
  const broadcast = await bRes.json().catch(() => ({}));
  if (!bRes.ok || !broadcast.id) {
    throw new Error(broadcast?.error?.message || 'Could not create YouTube live broadcast.');
  }

  // 2. Create dedicated RTMP stream (allows multiple teachers streaming simultaneously!)
  const sRes = await fetch(`${YOUTUBE_API_BASE}/liveStreams?part=snippet,cdn,contentDetails`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      snippet: {
        title: `Live Stream - ${String(title || 'Class').slice(0, 70)}`,
      },
      cdn: {
        frameRate: 'variable',
        ingestionType: 'rtmp',
        resolution: 'variable',
      },
      contentDetails: {
        isReusable: false,
      },
    }),
  });
  const stream = await sRes.json().catch(() => ({}));
  if (!sRes.ok || !stream.id) {
    throw new Error(stream?.error?.message || 'Could not create YouTube RTMP stream.');
  }

  // 3. Bind stream to broadcast
  const bindUrl = `${YOUTUBE_API_BASE}/liveBroadcasts/bind?id=${encodeURIComponent(
    broadcast.id
  )}&part=id,contentDetails&streamId=${encodeURIComponent(stream.id)}`;
  const bindRes = await fetch(bindUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const bound = await bindRes.json().catch(() => ({}));
  if (!bindRes.ok) {
    throw new Error(bound?.error?.message || 'Could not bind YouTube live stream.');
  }

  const ingestion = stream.cdn?.ingestionInfo || {};
  const rtmpUrl = String(ingestion.ingestionAddress || '').replace(/\/+$/, '');
  const streamKey = String(ingestion.streamName || '');
  if (!rtmpUrl || !streamKey) {
    throw new Error('YouTube did not return RTMP ingestion credentials.');
  }

  return {
    broadcastId: broadcast.id,
    streamId: stream.id,
    videoId: broadcast.id,
    rtmpUrl,
    streamKey,
  };
}

export async function completeLiveBroadcast(accessToken, broadcastId) {
  if (!accessToken || !broadcastId) return;
  const url = `${YOUTUBE_API_BASE}/liveBroadcasts/transition?broadcastStatus=complete&id=${encodeURIComponent(
    broadcastId
  )}&part=id,status`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.warn('[YouTube Complete Broadcast]', err?.error?.message || res.status);
  }
}
