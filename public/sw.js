// Sürüm değişince activate adımı eski önbelleği siler.
// Sürümü her yayın öncesi artırın.
const CACHE_ADI = 'perspektif-v6';
const ONBELLEK = [
  '/',
  '/manifest.json',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches
      .open(CACHE_ADI)
      .then((cache) => Promise.all(ONBELLEK.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches
      .keys()
      .then((anahtarlar) =>
        Promise.all(anahtarlar.filter((k) => k !== CACHE_ADI).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  const istek = event.request;
  if (istek.method !== 'GET') return;

  const url = new URL(istek.url);
  const supabaseHaberler =
    url.hostname.includes('supabase') && url.pathname.includes('/rest/v1/haberler');
  if (url.origin !== self.location.origin && !supabaseHaberler) return;
  if (url.pathname.startsWith('/api/')) return;

  // Supabase haber sorguları: çevrimdışı okuma için önbellekten döner.
  if (supabaseHaberler) {
    event.respondWith(
      caches.match(istek).then((onbellek) => {
        const agIstegi = fetch(istek)
          .then((yanit) => {
            if (yanit && yanit.ok) {
              const kopya = yanit.clone();
              caches.open(CACHE_ADI).then((cache) => cache.put(istek, kopya));
            }
            return yanit;
          })
          .catch(() => onbellek || Response.error());
        return onbellek || agIstegi;
      })
    );
    return;
  }

  // Next.js statik varlıkları: önce ağ, olmazsa önbellek.
  // Önce önbellek kullanılırsa yeni yayındaki CSS/JS eski kalır.
  if (
    url.pathname.startsWith('/_next/static/') ||
        url.pathname === '/icon.svg' ||
      url.pathname.startsWith('/icon-') ||
      url.pathname === '/apple-touch-icon.png' ||
      url.pathname === '/manifest.json'
  ) {
    event.respondWith(
      fetch(istek)
        .then((yanit) => {
          if (yanit && yanit.ok) {
            const kopya = yanit.clone();
            caches.open(CACHE_ADI).then((cache) => cache.put(istek, kopya));
          }
          return yanit;
        })
        .catch(() => caches.match(istek).then((onbellek) => onbellek || Response.error()))
    );
    return;
  }

  // Sayfa istekleri: önce ağ, çevrimdışıysa önbellekten.
  if (istek.mode === 'navigate') {
    event.respondWith(
      fetch(istek)
        .then((yanit) => {
          const kopya = yanit.clone();
          caches.open(CACHE_ADI).then((cache) => cache.put(istek, kopya));
          return yanit;
        })
        .catch(() => caches.match(istek).then((onbellek) => onbellek || caches.match('/')))
    );
  }
});

self.addEventListener('push', function (event) {
  if (!event.data) return;
  const data = event.data.json();

  event.waitUntil(
    self.registration.showNotification(data.title || 'PERSPEKTİF', {
      body: data.body || 'Yeni bir kritik analiz yayınlandı.',
      // iOS ve Android bildirimleri PNG ister; SVG göstermez.
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: data.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const hedefUrl = event.notification.data && event.notification.data.url ? event.notification.data.url : '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((pencereler) => {
      const acik = pencereler.find((p) => p.url.includes(self.location.origin));
      if (acik) {
        acik.focus();
        if ('navigate' in acik) return acik.navigate(hedefUrl);
        return acik;
      }
      return clients.openWindow(hedefUrl);
    })
  );
});
