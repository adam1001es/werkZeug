/* werkZeug Service Worker – macht die App offline nutzbar (Netz zuerst, sonst Cache) */
const CACHE = 'werkzeug-v10';
const FILES = [
  './', './index.html', './css/style.css', './js/app.js', './manifest.webmanifest',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './vendor/qrcode.js', './vendor/lame.min.js',
  './css/fonts.css', './js/stage.js', './vendor/gifenc.js', './fonts/anton.woff2', './fonts/bebas-neue.woff2', './fonts/caveat.woff2', './fonts/lobster.woff2', './fonts/montserrat.woff2', './fonts/oswald.woff2', './fonts/pacifico.woff2', './fonts/permanent-marker.woff2', './fonts/playfair-display.woff2', './js/tools/design.js', './js/tools/video.js', './js/tools/textvideo.js', './js/tools/gif.js', './js/tools/sticker.js', './js/tools/collage.js', './js/tools/formate.js',
  './djmix/', './djmix/index.html', './djmix/fonts/archivo-latin.woff2', './djmix/fonts/archivo-latin-ext.woff2',
  './js/tools/djmix.js',
  "./js/tools/backup.js",
  "./js/tools/bild.js",
  "./js/tools/content.js",
  "./js/tools/downloader.js",
  "./js/tools/klasse.js",
  "./js/tools/konverter.js",
  "./js/tools/links.js",
  "./js/tools/mixer.js",
  "./js/tools/noten.js",
  "./js/tools/notizen.js",
  "./js/tools/qr.js",
  "./js/tools/rechner.js",
  "./js/tools/recorder.js",
  "./js/tools/schreiber.js",
  "./js/tools/teleprompter.js",
  "./js/tools/text.js",
  "./js/tools/timer.js",
  "./js/tools/todo.js",
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
