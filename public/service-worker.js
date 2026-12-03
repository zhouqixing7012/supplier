const CACHE_NAME = 'supplier-pwa-shell-v4';
const STATIC_ASSET_PATTERN = /\.(?:css|js|png|svg|ico|webp|jpe?g|woff2?|ttf|otf)$/i;
const HASHED_ASSET_PATTERN = /^\/assets\/.+-[a-z0-9_-]{8}\.(?:css|js|png|svg|webp|jpe?g|woff2?)$/i;

const CORE_ICONS = [
  '/sohu-logo.png',
  '/supplier-icon.svg',
  '/mobile-assets/portal-city.webp',
  '/mobile-assets/workbench/search.svg',
  '/mobile-assets/workbench/search-clear.svg',
  '/mobile-assets/workbench/filter.svg',
  '/mobile-assets/workbench/filter-active.svg',
  '/mobile-assets/workbench/supplier-batch-select.svg',
  '/mobile-assets/workbench/supplier-batch-cancel.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(
      CORE_ICONS.map((url) =>
        fetch(url).then((response) => {
          if (response.ok && response.type === 'basic') {
            return cache.put(url, response);
          }
        })
      )
    );
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter((name) => name.startsWith('supplier-pwa-shell-') && name !== CACHE_NAME)
        .map((name) => caches.delete(name))
    );
    await self.clients.claim();
  })());
});

function cacheInBackground(event, cache, request, response) {
  if (response && response.ok && response.type === 'basic') {
    event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/service-worker.js')) return;

  const isNavigation = request.mode === 'navigate';
  const isStaticAsset = STATIC_ASSET_PATTERN.test(url.pathname);
  if (!isNavigation && !isStaticAsset) return;

  // 页面导航保持网络优先，不阻塞返回写缓存，断网时回退缓存。
  if (isNavigation) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        cacheInBackground(event, cache, request, response);
        return response;
      } catch {
        const cached = await cache.match(request);
        if (cached) return cached;
        return new Response('当前网络不可用，且此页面尚未缓存。请联网后重试。', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=UTF-8' },
        });
      }
    })());
    return;
  }

  // 带内容哈希的构建产物采用 Cache-First，命中即 0ms 返回。
  if (HASHED_ASSET_PATTERN.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        cacheInBackground(event, cache, request, response);
        return response;
      } catch {
        return new Response('', { status: 503 });
      }
    })());
    return;
  }

  // 图标与静态图片采用 Stale-While-Revalidate：命中缓存秒返回，后台异步刷新。
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    const networkFetch = fetch(request)
      .then((response) => {
        cacheInBackground(event, cache, request, response);
        return response;
      })
      .catch(() => null);

    if (cached) {
      event.waitUntil(networkFetch);
      return cached;
    }
    const response = await networkFetch;
    if (response) return response;
    return new Response('', { status: 503 });
  })());
});
