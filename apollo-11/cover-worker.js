'use strict';

// GitHub Pages gives HTML a ten-minute freshness window. On repeat visits
// revalidate only this page and its carousel, leaving media and range requests alone.
const base = new URL(self.registration.scope);
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  if (request.mode !== 'navigate' && request.destination !== 'script') return;
  const url = new URL(request.url);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
  const file = url.pathname.slice(base.pathname.length);
  const home = request.mode === 'navigate' && (file === '' || file === 'index.html');
  const carousel = request.destination === 'script' && file === 'hero.js';
  if (!home && !carousel) return;

  // Reuse the response body on a 304, and the last available copy if offline.
  event.respondWith(fetch(request, {cache: 'no-cache'}).catch(() =>
    fetch(request, {cache: 'force-cache'})
  ));
});
