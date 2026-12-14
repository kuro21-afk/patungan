const CACHE_NAME = 'patungan-v9.9';
const ASSETS = [
  './',
  './index.html',
  './tailwind.js',
  './lz-string.min.js',
  './manifest.json',
  './icon-512.png'
];

// 1. Simpan aset lokal inti (menunggu konfirmasi user lewat banner update)
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

// 2. Tangkap perintah dari tombol "Perbarui" di banner
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 3. Hapus cache versi lama & ambil alih halaman aktif
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 4. Stale-While-Revalidate: Buka instan dari Cache, sambil perbarui cache di latar belakang
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  e.respondWith(
    caches.match(e.request).then((cached) => {
      const networkFetch = fetch(e.request)
        .then((res) => {
          if (res && res.status === 200 && (res.type === 'basic' || res.type === 'cors')) {
            const resClone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
          }
          return res;
        })
        .catch(() => {
          if (e.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });

      // Jika sudah ada di cache, langsung tampilkan tanpa menunggu jaringan!
      return cached || networkFetch;
    })
  );
});
