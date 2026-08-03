/**
 * KILL SWITCH — this file exists only to remove its predecessor.
 *
 * reevehunt.com previously served the D60 puzzle hunt, an installable PWA which registered a
 * service worker at this exact path with scope "/". A registered service worker survives the
 * site that installed it: it stays in the browser, keeps control of every navigation on the
 * origin, and keeps answering from its own caches.
 *
 * When the domain was repointed at this static record, that worker was still resident in every
 * browser that had ever opened the hunt. Its fetch handler tried to serve an app shell that no
 * longer exists, which produced `TypeError: Failed to fetch` and the symptom that gave it away:
 * the URL changed on navigation but the page did not.
 *
 * Deleting the old file was not enough — a 404 on the worker script does not reliably evict a
 * registration, and until it is evicted the stale worker keeps control. So this ships in its
 * place: it takes over, empties every cache, unregisters itself, and reloads whatever pages it
 * had captured. After that reload the origin has no service worker at all, which is correct —
 * this site is static and wants none.
 *
 * Do not delete this file. Removing it would restore the 404 and leave any browser that has not
 * yet updated stuck on the old worker indefinitely.
 */

self.addEventListener('install', () => {
  // Do not wait for the old worker to be released by its clients.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // 1. Drop every cache on this origin, including the hunt's precached app shell.
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));

      // 2. Take control of any page the previous worker was already driving, so step 4 can
      //    reach it. Without this, open tabs stay under the old registration until closed.
      await self.clients.claim();

      // 3. Remove this registration. From here the origin is service-worker-free.
      await self.registration.unregister();

      // 4. Reload captured pages so they re-fetch from the network. They are currently
      //    displaying whatever the dead worker last managed to serve.
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) {
        if ('navigate' in client) client.navigate(client.url);
      }
    })()
  );
});

/**
 * Until activation finishes, this worker may still be asked to handle requests. Answer every
 * one straight from the network — never from a cache, and never with a synthesised response.
 * Passing through is what makes the failure mode during changeover a normal page load rather
 * than the "URL changes, nothing happens" bug this file exists to end.
 */
self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});
