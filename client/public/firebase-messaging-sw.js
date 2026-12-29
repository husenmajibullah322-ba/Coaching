// Lightweight background push notification handler for JNV MISSIONS (FCM Web Push)
// Uses standard PushEvent so zero Firebase secrets ever live in public static files.
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { notification: { title: 'JNV MISSIONS', body: event.data.text() } };
  }

  const title = payload.notification?.title || payload.data?.title || 'JNV MISSIONS';
  const body = payload.notification?.body || payload.data?.body || '';
  const link = payload.data?.link || '/dashboard';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      data: { link },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.link || '/dashboard';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
