self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {
    title: 'AYBULLO',
    body: 'New Release from AYBULLO',
    url: '/',
  };

  try {
    const parsed = event.data.json();
    payload = {
      title: parsed.title || 'AYBULLO',
      body: parsed.body || 'New Release from AYBULLO',
      url: parsed.url || '/',
    };
  } catch {
    payload.body = event.data.text() || payload.body;
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'aybullo-new-release',
      renotify: true,
      data: {url: payload.url},
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({type: 'window', includeUncontrolled: true}).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    }),
  );
});
