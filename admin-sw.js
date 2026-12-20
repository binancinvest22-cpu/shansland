'use strict';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

function adminUrl(route) {
  const allowed =
    /^(admin|support|order\/[0-9a-f-]{36}|ticket\/[0-9a-f-]{36})$/i
      .test(route || '');

  return new URL(
    'admin.html#' + (allowed ? route : 'admin'),
    self.registration.scope
  ).href;
}

self.addEventListener('push', event => {
  let data = {};

  try {
    data = event.data?.json() || {};
  } catch {}

  const title = String(
    data.title || 'اعلان جدید شانس‌لند'
  ).slice(0, 120);

  event.waitUntil((async () => {
    await self.registration.showNotification(title, {
      body: String(
        data.body || 'برای بررسی، پنل مدیریت را باز کنید.'
      ).slice(0, 240),

      icon: new URL(
        'admin-icon-192.png',
        self.registration.scope
      ).href,

      badge: new URL(
        'admin-icon-192.png',
        self.registration.scope
      ).href,

      tag: String(data.tag || 'shansland-admin').slice(0, 100),
      lang: 'fa',
      dir: 'rtl',
      data: { url: adminUrl(data.route) },
      requireInteraction: false
    });

    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    for (const client of windows) {
      if (new URL(client.url).pathname.endsWith('/admin.html')) {
        client.postMessage({ type: 'SL_ADMIN_ACTIVITY' });
      }
    }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  event.waitUntil((async () => {
    let target = event.notification.data?.url;

    try {
      const url = new URL(target);

      if (
        url.origin !== self.location.origin ||
        !url.pathname.endsWith('/admin.html')
      ) {
        target = adminUrl('admin');
      }
    } catch {
      target = adminUrl('admin');
    }

    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    for (const client of windows) {
      if (new URL(client.url).pathname.endsWith('/admin.html')) {
        await client.navigate(target);
        await client.focus();
        return;
      }
    }

    await self.clients.openWindow(target);
  })());
});
