const CACHE_NAME = 'patungan-v2';
const ASSETS = ['./', './index.html', './tailwind.js', './manifest.json', './icon-512.png'];

// 1. Simpan aset awal & langsung aktifkan versi baru tanpa menunggu
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

// 2. Hapus cache versi lama (misalnya patungan-v1) & ambil alih halaman aktif
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 3. Network-First: Cek versi terbaru dari GitHub dulu; jika offline baru pakai cache
self.addEventListener('fetch', (e) => {
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
