// Bump VERSION on every release so clients drop the old cache.
const VERSION = 'wacriguna-v1';

const CORE = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/main.js',
  './js/config.js',
  './js/i18n.js',
  './js/noise.js',
  './js/map.js',
  './js/game.js',
  './js/ai.js',
  './js/render.js',
  './js/input.js',
  './js/ui.js',
  './js/audio.js',
  './js/save.js',
  './assets/img/tiles.png',
  './assets/img/icons.png',
  './assets/img/logo.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/fonts/PixelifySans.ttf',
  './assets/audio/click.wav',
  './assets/audio/march.wav',
  './assets/audio/walk.wav',
];

// Large files are cached after install so the first load stays fast.
const LAZY = ['./assets/audio/menu.mp3', './assets/audio/war.mp3'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
    const cache = await caches.open(VERSION);
    for (const url of LAZY) {
      if (!(await cache.match(url))) cache.add(url).catch(() => {});
    }
  })());
});

async function rangeResponse(request, response) {
  const buf = await response.arrayBuffer();
  const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '');
  let start = 0, end = size - 1;
  if (m) {
    if (m[1] === '' && m[2] !== '') start = Math.max(0, size - Number(m[2]));
    else {
      start = Number(m[1] || 0);
      if (m[2] !== '') end = Math.min(size - 1, Number(m[2]));
    }
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const plain = new Request(url.href);
    let res = await cache.match(plain, { ignoreSearch: true });

    if (!res) {
      try {
        res = await fetch(plain);
        if (res.ok) await cache.put(plain, res.clone());
      } catch {
        if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
        return Response.error();
      }
    }

    if (req.headers.has('range') && res.status === 200) return rangeResponse(req, res);
    return res;
  })());
});
