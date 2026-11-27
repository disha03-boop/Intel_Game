const VERSION = 'lvl-v3';
const CORE = [
  '/',
  '/assets/icon.svg',
  '/assets/icons.svg',
  '/css/app.css',
  '/css/game.css',
  '/css/theme.css',
  '/i18n/en.json',
  '/i18n/hi.json',
  '/i18n/hinglish.json',
  '/i18n/kn.json',
  '/index.html',
  '/js/api.js',
  '/js/game.js',
  '/js/i18n.js',
  '/js/juice.js',
  '/js/main.js',
  '/js/recommend.js',
  '/js/scenes.js',
  '/js/scoring.js',
  '/js/screens/act.js',
  '/js/screens/attract.js',
  '/js/screens/compare.js',
  '/js/screens/finish.js',
  '/js/screens/gut.js',
  '/js/screens/handoff.js',
  '/js/screens/intent.js',
  '/js/screens/intro.js',
  '/js/screens/match.js',
  '/js/screens/passport.js',
  '/js/screens/results.js',
  '/js/screens/reveal.js',
  '/js/screens/sniper.js',
  '/js/screens/start.js',
  '/js/screens/swap.js',
  '/js/seed.js',
  '/js/sim.js',
  '/js/staff/live.js',
  '/js/staff/quickstart.js',
  '/js/staff/redeem.js',
  '/js/staff/staff.js',
  '/js/state.js',
  '/js/ui.js',
  '/manifest.webmanifest',
  '/staff.html',
];
const API_CACHE = ['/api/bundle', '/api/config', '/api/leaderboard'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) {
    if (!API_CACHE.includes(url.pathname)) return;
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(VERSION).then(c => c.put(url.pathname, copy));
      return r;
    }).catch(() => caches.match(url.pathname)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
