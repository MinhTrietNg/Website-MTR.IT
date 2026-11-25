/* Service worker của MTR.IT: cho phép dùng offline sau lần truy cập đầu.
 * - Asset có hash (assets/*): cache-first, bất biến theo tên file.
 * - Điều hướng / index.html: network-first, mất mạng thì dùng bản cache.
 * - File tĩnh khác cùng origin: stale-while-revalidate.
 * BUILD_ID và PRECACHE được bước build thay thế (xem vite.config.ts);
 * khi chạy dev hai giá trị này giữ mặc định và service worker không được đăng ký.
 */
const BUILD_ID = '__BUILD_ID__';
const PRECACHE = /* __PRECACHE__ */ [];

const PREFIX = 'mtr-it-';
const SHELL_CACHE = `${PREFIX}shell-${BUILD_ID}`;
const ASSET_CACHE = `${PREFIX}assets-${BUILD_ID}`;
const SHELL_FILES = ['./', './index.html', './manifest.webmanifest', './favicon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      await shell.addAll(SHELL_FILES);
      // Nạp trước toàn bộ asset để mọi trang đều mở được khi offline.
      const assets = await caches.open(ASSET_CACHE);
      await Promise.all(
        PRECACHE.map((url) => assets.add(url).catch(() => undefined)),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, ASSET_CACHE]);
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => n.startsWith(PREFIX) && !keep.has(n))
          .map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

function isHashedAsset(url) {
  return /\/assets\/[^/]+-[A-Za-z0-9_-]{6,}\.[a-z0-9]+$/.test(url.pathname);
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function networkFirstPage(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch(request, { cache: 'no-store' });
    if (res.ok) cache.put('./index.html', res.clone());
    return res;
  } catch {
    const hit =
      (await cache.match('./index.html')) || (await cache.match('./'));
    if (hit) return hit;
    return new Response('Đang offline và chưa có bản lưu của trang.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(event.request);
  const update = fetch(event.request)
    .then((res) => {
      if (res.ok) cache.put(event.request, res.clone());
      return res;
    })
    .catch(() => undefined);
  if (hit) {
    event.waitUntil(update);
    return hit;
  }
  return (await update) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    event.respondWith(networkFirstPage(request));
  } else if (isHashedAsset(url)) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(event));
  }
});

// Cho phép trang yêu cầu kích hoạt ngay bản mới.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
