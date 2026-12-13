import { NextResponse } from 'next/server';

// Ana ekrana eklenen uygulama "perspektif365.com" adresinden açılırsa
// "/api/..." istekleri "www.perspektif365.com" adresine yönlenir. Tarayıcı
// bu yönlenmeyi siteler arası sayar ve yanıtta CORS izni olmadan isteği
// "Failed to fetch" ile durdurur. Aşağıdaki izinler iki adres arasındaki
// API çağrılarını çalışır hale getirir.
const IZINLI_KAYNAKLAR = [
  'https://perspektif365.com',
  'https://www.perspektif365.com',
];

const CORS_BASLIKLARI = {
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};

function corsEkle(yanit, origin, izinli) {
  yanit.headers.set('Vary', 'Origin');
  if (izinli) yanit.headers.set('Access-Control-Allow-Origin', origin);
  return yanit;
}

export function middleware(request) {
  const origin = (request.headers.get('origin') || '').trim();
  const izinli = IZINLI_KAYNAKLAR.includes(origin);

  if (request.method === 'OPTIONS') {
    const yanit = new NextResponse(null, { status: 204 });
    if (izinli) {
      Object.entries(CORS_BASLIKLARI).forEach(([ad, deger]) =>
        yanit.headers.set(ad, deger)
      );
    }
    return corsEkle(yanit, origin, izinli);
  }

  return corsEkle(NextResponse.next(), origin, izinli);
}

export const config = {
  matcher: '/api/:path*',
};
