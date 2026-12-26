/* CricSphere Background Push & Daily Engagement Service Worker Module
 * Imported safely into the VitePWA generated service worker.
 */

self.addEventListener('push', (event) => {
  let payload = {
    title: 'CricSphere Update',
    body: 'Check today\'s matches, player stats, and broadcast features.',
    tag: 'cricsphere-daily-digest',
    url: '/',
    targetView: 'workspace',
    playerId: null,
    matchId: null,
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...(parsed && typeof parsed === 'object' ? parsed : {}),
      };
    }
  } catch {
    try {
      const text = event.data ? event.data.text() : '';
      if (text) payload.body = text;
    } catch {
      // keep default payload
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png?v=2',
      badge: '/pwa-192x192.png?v=2',
      tag: payload.tag || 'cricsphere-daily-digest',
      renotify: false, // Never spam/stack duplicate notifications
      silent: false,
      data: {
        url: payload.url || '/',
        targetView: payload.targetView || 'workspace',
        playerId: payload.playerId || null,
        matchId: payload.matchId || null,
      },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const targetUrl = data.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.postMessage({
            type: 'CRICSPHERE_NOTIFICATION_NAVIGATE',
            targetView: data.targetView || 'workspace',
            playerId: data.playerId || null,
            matchId: data.matchId || null,
          });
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

// Chromium Android installed PWA fallback: gently pull 1 daily digest in background
self.addEventListener('periodicsync', (event) => {
  if (event.tag !== 'cricsphere-daily-digest') return;
  event.waitUntil(
    (async () => {
      try {
        const res = await fetch('/api/notifications/daily-digest', { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        const digest = json && json.digest;
        if (!digest || !digest.title || !digest.body) return;

        // Avoid showing during late-night hours (check local hour)
        const hr = new Date().getHours();
        if (hr < 9 || hr >= 21) return;

        const cache = await caches.open('cricsphere-digest-meta');
        const lastKeyResp = await cache.match('/__last_digest_date');
        const lastKey = lastKeyResp ? await lastKeyResp.text() : '';
        if (lastKey === digest.dateKey) return;

        await cache.put('/__last_digest_date', new Response(String(digest.dateKey)));
        await self.registration.showNotification(digest.title, {
          body: digest.body,
          icon: '/pwa-192x192.png?v=2',
          badge: '/pwa-192x192.png?v=2',
          tag: 'cricsphere-daily-digest',
          renotify: false,
          data: {
            url: digest.matchId
              ? `/?notifyView=live_match&matchId=${encodeURIComponent(digest.matchId)}`
              : digest.playerId
              ? `/?notifyView=my_cricket&playerId=${encodeURIComponent(digest.playerId)}`
              : `/?notifyView=${encodeURIComponent(digest.targetView || 'workspace')}`,
            targetView: digest.targetView || 'workspace',
            playerId: digest.playerId || null,
            matchId: digest.matchId || null,
          },
        });
      } catch {
        // Silent background fallback
      }
    })()
  );
});
