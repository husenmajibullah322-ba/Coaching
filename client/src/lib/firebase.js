import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { apiRequest } from './api';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || '';

export function isWebPushConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.messagingSenderId &&
      firebaseConfig.appId &&
      VAPID_KEY
  );
}

export async function enableWebPush() {
  if (!isWebPushConfigured()) {
    throw new Error('Push notifications are currently unavailable. Please try again later.');
  }

  const supported = await isSupported().catch(() => false);
  if (!supported || typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
    throw new Error('This browser does not support push notifications.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notification permission was denied in your browser.');
  }

  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  const messaging = getMessaging(app);

  const token = await getToken(messaging, {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    throw new Error('Could not register push token for this device.');
  }

  await apiRequest('/notifications/device-token', {
    method: 'POST',
    body: { token },
  });

  try {
    localStorage.setItem('jnv-fcm-token', token);
  } catch {
    // ignore storage errors
  }

  return token;
}

export async function disableWebPush() {
  let token = '';
  try {
    token = localStorage.getItem('jnv-fcm-token') || '';
    localStorage.removeItem('jnv-fcm-token');
  } catch {
    // ignore
  }
  if (token) {
    await apiRequest('/notifications/device-token', {
      method: 'DELETE',
      body: { token },
    }).catch(() => {});
  }
}
