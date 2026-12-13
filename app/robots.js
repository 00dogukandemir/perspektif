// Kanonik adres www'lu; site haritası da oraya işaret eder.
const SITE = 'https://www.perspektif365.com';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Yönetim paneli ve API uçları arama sonuçlarına girmesin.
      // Haber, analiz, kavram, takvim ve ülke sayfaları açık kalır.
      disallow: ['/yonetim', '/api/'],
    },
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
