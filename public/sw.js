const CACHE_NAME = 'skrew-v27';
const ASSETS = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/cards.js',
  '/js/engine.js',
  '/js/audio.js',
  '/js/scene3d.js',
  '/js/peerjs.min.js',
  '/js/network.js',
  '/js/app.js',
  '/manifest.webmanifest',
  '/icon.svg',
  '/audio/cardPlace1.ogg',
  '/audio/cardPlace2.ogg',
  '/audio/cardPlace3.ogg',
  '/audio/cardSlide1.ogg',
  '/audio/cardSlide2.ogg',
  '/audio/cardSlide3.ogg',
  '/audio/confirm.wav',
  '/audio/error.wav',
  '/audio/danger_buzzer.ogg',
  '/audio/tick.wav',
  '/audio/glass.wav',
  '/audio/bong.wav',
  '/audio/drop.wav',
  '/audio/win.ogg',
  '/audio/drink_pour.ogg',
  '/audio/sip_drink.ogg',
  '/audio/room_soda.ogg',
  '/audio/espresso.ogg',
  '/audio/cafe_grinder.ogg',
  '/audio/domino_click_001.wav',
  '/audio/domino_click_003.wav',
  '/audio/domino_click_004.wav',
  '/audio/domino_switch_001.wav'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request).then((c) => c || caches.match('/index.html')))
  );
});
