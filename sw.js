// Service worker：快取 app shell，第一次載入後即可離線使用。
// 所有路徑都是相對於 sw.js 的位置，所以部署在 GitHub Pages 的 /lunch-roulette/ 底下也能運作。
// 修改任何 app shell 檔案後，請把 VERSION 加一，舊快取會在 activate 時被清掉。

const VERSION = 'v1';
const CACHE_PREFIX = 'lunch-roulette-';
const CACHE_NAME = `${CACHE_PREFIX}${VERSION}`;

const APP_SHELL = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'js/logic.js',
  'js/i18n.js',
  'js/wheel.js',
  'js/confetti.js',
  'favicon.svg',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // cache: 'reload' 跳過 HTTP 快取，確保拿到這個版本的檔案
      .then((cache) => cache.addAll(APP_SHELL.map((p) => new Request(p, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// 網路太慢時，最多等這麼久就改用快取
const NETWORK_TIMEOUT_MS = 4000;

function fetchWithTimeout(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS);
    fetch(request).then(
      (res) => { clearTimeout(timer); resolve(res); },
      (err) => { clearTimeout(timer); reject(err); },
    );
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 網路優先：線上時永遠拿到最新版（HTML 與 JS 不會新舊混用），並順手更新快取；
  // 離線或逾時才用快取。忽略 query（例如 ?lang=en），頁面找不到時退回 app shell。
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const res = await fetchWithTimeout(request);
      if (res.ok && res.type === 'basic') {
        const key = new URL(url.pathname, url.origin).href; // 去掉 query 與 hash
        event.waitUntil(cache.put(key, res.clone()));
      }
      return res;
    } catch (err) {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const shell = (await cache.match('./')) || (await cache.match('index.html'));
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
