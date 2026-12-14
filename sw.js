const CACHE_NAME = 'patungan-v10.2';
const ASSETS = [
  './index.html',
  './tailwind.js',
  './lz-string.min.js',
  './manifest.json',
  './icon-512.png'
];

// 1. Simpan aset satu per satu (jika 1 gagal, aset lain tetap tersimpan)
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        ASSETS.map(async (url) => {
          const res = await fetch(url, { cache: 'reload' });
          if (res.ok) {
            await cache.put(url, res);
          }
        })
      );
    })
  );
});

// 2. Tangkap perintah update manual jika ada
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// 3. Hapus cache lama & segera ambil alih halaman
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 4. Sajikan langsung dari Cache saat Offline tanpa menunggu jaringan
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  // Navigasi halaman utama (saat ikon PWA dibuka)
  if (e.request.mode === 'navigate') {
    e.respondWith(
      caches.match('./index.html', { ignoreSearch: true }).then((cachedHtml) => {
        if (cachedHtml) {
          // Perbarui cache di latar belakang tanpa menahan layar
          fetch('./index.html', { cache: 'no-cache' })
            .then((res) => {
              if (res && res.ok) {
                caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', res));
              }
            })
            .catch(() => {});
          return cachedHtml;
        }
        return fetch(e.request);
      })
    );
    return;
  }

  // Aset pendukung (JS, icon, manifest)
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
        }
        return res;
      });
    })
  );
});
