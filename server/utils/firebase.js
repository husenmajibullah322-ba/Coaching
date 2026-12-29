import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getMessaging as getAdminMessaging } from 'firebase-admin/messaging';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

let initialized = false;
let initFailed = false;

export function isFirebaseConfigured() {
  return Boolean(env.firebaseServiceAccountJson);
}

function getMessaging() {
  if (initFailed) return null;
  if (!isFirebaseConfigured()) return null;

  if (!initialized) {
    try {
      const creds = JSON.parse(env.firebaseServiceAccountJson);
      if (!getApps().length) {
        initializeApp({
          credential: cert(creds),
        });
      }
      initialized = true;
    } catch (err) {
      initFailed = true;
      console.error('[Firebase] Failed to initialize Admin SDK:', err?.message || err);
      return null;
    }
  }

  return getAdminMessaging();
}

// Sends FCM push notifications safely and prunes stale/unregistered tokens from MongoDB
export async function sendPushToUsers(userIds, { title, body, link = '/dashboard' }) {
  try {
    const messaging = getMessaging();
    if (!messaging || !userIds?.length) return { sent: 0 };

    const users = await User.find({ _id: { $in: userIds } })
      .select('_id fcmTokens')
      .lean();

    const tokenOwnerMap = [];
    for (const u of users) {
      for (const tok of u.fcmTokens || []) {
        if (tok) tokenOwnerMap.push({ userId: u._id, token: tok });
      }
    }

    if (!tokenOwnerMap.length) return { sent: 0 };

    const tokens = tokenOwnerMap.map((t) => t.token);
    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: {
        title: String(title || 'JNV MISSIONS'),
        body: String(body || ''),
      },
      data: {
        link: String(link || '/dashboard'),
      },
      webpush: {
        fcmOptions: {
          link: `${env.clientUrl.split(',')[0].trim()}${link}`,
        },
      },
    });

    // Clean up invalid / expired tokens automatically
    const badTokensByUser = new Map();
    response.responses.forEach((res, idx) => {
      if (!res.success) {
        const code = res.error?.code || '';
        if (
          code.includes('registration-token-not-registered') ||
          code.includes('invalid-registration-token')
        ) {
          const entry = tokenOwnerMap[idx];
          const key = String(entry.userId);
          if (!badTokensByUser.has(key)) badTokensByUser.set(key, []);
          badTokensByUser.get(key).push(entry.token);
        }
      }
    });

    for (const [uid, badTokens] of badTokensByUser.entries()) {
      await User.updateOne({ _id: uid }, { $pull: { fcmTokens: { $in: badTokens } } }).catch(() => {});
    }

    return { sent: response.successCount };
  } catch (err) {
    console.error('[FCM Push Error]', err?.message || err);
    return { sent: 0 };
  }
}
