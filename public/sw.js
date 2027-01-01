// Service worker of the installed app: shows push notifications and opens the right page when one is tapped.
// It deliberately caches nothing, so a new release is never hidden behind an old copy.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data?.json() ?? {};
  } catch {
    data = {};
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'FOXPIPO', {
      body: data.body || '',
      tag: data.tag,
      icon: 'icon-192.png',
      badge: 'badge-96.png',
      dir: data.lang === 'en' ? 'ltr' : 'rtl',
      lang: data.lang || 'fa',
      data: { url: data.url || 'app' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // Only pages of this app are ever opened.
  let url = new URL(String(event.notification.data?.url || 'app'), self.registration.scope).href;
  if (!url.startsWith(self.registration.scope)) url = self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.registration.scope));
      if (!open) return self.clients.openWindow(url);
      return open.focus().then((w) => w.navigate(url));
    }),
  );
});
