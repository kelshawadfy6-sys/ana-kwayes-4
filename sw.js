/* Ana Kwayes (أنا كويس) — Web Push Service Worker */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {
    title: 'أنا كويس | Ana Kwayes',
    body: 'تم استلام تحديث جديد من أحد أفراد العائلة.',
    tag: 'ana-kwayes-update',
    urgent: false,
    url: './',
    mapsUrl: null,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        data = {
          title: parsed.title || data.title,
          body: parsed.body || data.body,
          tag: parsed.tag || (parsed.urgent ? 'ana-kwayes-urgent-help' : 'ana-kwayes-ok-checkin'),
          urgent: Boolean(parsed.urgent),
          url: parsed.url || './',
          mapsUrl: parsed.mapsUrl || null,
        };
      }
    } catch {
      try {
        const text = event.data.text();
        if (text) data.body = text;
      } catch {
        // Keep default fallback payload
      }
    }
  }

  const options = {
    body: data.body,
    tag: data.tag,
    silent: false,
    renotify: true,
    requireInteraction: true,
    vibrate: data.urgent ? [300, 150, 300, 150, 300] : [200, 100, 200],
    timestamp: Date.now(),
    dir: 'auto',
    data: {
      url: data.url,
      mapsUrl: data.mapsUrl,
      urgent: data.urgent,
    },
    actions: data.mapsUrl
      ? [
          { action: 'open_app', title: 'فتح التطبيق / Open' },
          { action: 'open_map', title: 'الموقع / Map' },
        ]
      : [{ action: 'open_app', title: 'فتح التطبيق / Open' }],
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const notifData = event.notification.data || {};
  const targetUrl =
    event.action === 'open_map' && notifData.mapsUrl
      ? notifData.mapsUrl
      : notifData.url || './';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      if (event.action === 'open_map' && notifData.mapsUrl) {
        return self.clients.openWindow(notifData.mapsUrl);
      }
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
