/**
 * BlurBubble Service Worker Share Target Handler.
 * Intercepts OS Share Sheet POST /share-target uploads strictly on-device,
 * stores shared image bytes inside CacheStorage ('blurbubble-share-intake-v1'),
 * and redirects into the Redaction Studio. Zero bytes ever leave the device.
 */

const SHARE_INTAKE_CACHE = 'blurbubble-share-intake-v1';

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(handleShareTarget(event.request));
  }
});

async function handleShareTarget(request) {
  try {
    const formData = await request.formData();
    const files = formData.getAll('images');
    const cache = await caches.open(SHARE_INTAKE_CACHE);

    // Purge any stale prior entries before adding the new share batch
    const existing = await cache.keys();
    await Promise.all(existing.map((req) => cache.delete(req)));

    let savedCount = 0;
    for (const file of files) {
      if (!file || typeof file === 'string' || !file.type || !file.type.startsWith('image/')) {
        continue;
      }
      const key = `/__share-intake__/${Date.now()}-${savedCount}`;
      const safeName = encodeURIComponent(file.name || `shared-${savedCount + 1}.png`).slice(0, 120);
      const response = new Response(file, {
        headers: {
          'Content-Type': file.type,
          'x-share-filename': decodeURIComponent(safeName),
        },
      });
      await cache.put(key, response);
      savedCount += 1;
      if (savedCount >= 50) break;
    }

    return Response.redirect(savedCount > 0 ? '/?tab=webcam&share-target=1' : '/?tab=webcam', 303);
  } catch {
    return Response.redirect('/?tab=webcam', 303);
  }
}
