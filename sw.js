const CACHE_NAME = 'patungan-v10.1';
const ASSETS = [
  './',
  './index.html',
  './tailwind.js',
  './lz-string.min.js',
  './manifest.json',
  './icon-512.png'
];

// 1. Simpan aset lokal inti & langsung aktifkan worker baru agar tidak tertahan di status waiting
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

// 2. Tetap dukung pesan SKIP_WAITING jika dipanggil dari tombol banner
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 3. Hapus cache lama & ambil alih kontrol halaman segera
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 4. Tangani request dengan fallback aman ke index.html untuk navigasi halaman
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  // Khusus saat membuka aplikasi/halaman (mode navigate), selalu utamakan cache index.html
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('./index.html', { ignoreSearch: true }).then((cachedHtml) => {
        const networkFetch = fetch(e.request)
          .then((res) => {
            if (res && res.status === 200) {
              const resClone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', resClone));
            }
            return res;
          })
          .catch(() => cachedHtml);

        return cachedHtml || networkFetch;
      })
    );
    return;
  }

  // Untuk aset statis (JS, manifest, icon): Cache-First dengan pembaruan di latar belakang
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      const networkFetch = fetch(e.request)
        .then((res) => {
          if (res && res.status === 200 && (res.type === 'basic' || res.type === 'cors')) {
            const resClone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
