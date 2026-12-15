import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata = {
  // Kanonik adres www'lu: www'suz adres 308 ile buraya yönleniyor.
  metadataBase: new URL('https://www.perspektif365.com'),
  title: {
    default: 'Perspektif365 — Strateji ve Dış Politika Analizleri',
    template: '%s | Perspektif365',
  },
  description: 'Siyaset Bilimi ve Uluslararası İlişkiler odaklı günlük analiz bülteni.',
  applicationName: 'Perspektif365',
  keywords: [
    'perspektif',
    'perspektif365',
    'strateji',
    'dış politika',
    'siyaset bilimi',
    'uluslararası ilişkiler',
    'analiz bülteni',
  ],
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    // iPhone ve iPad ana ekran simgesi yalnızca PNG kabul eder.
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/icon-192.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Perspektif365',
    statusBarStyle: 'default',
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: 'Perspektif365 — Strateji ve Dış Politika Analizleri',
    description: 'Siyaset Bilimi ve Uluslararası İlişkiler odaklı günlük analiz bülteni.',
    url: 'https://www.perspektif365.com',
    siteName: 'Perspektif365',
    locale: 'tr_TR',
    type: 'website',
    images: [
      {
        url: '/icon-512.png',
        width: 512,
        height: 512,
        alt: 'Perspektif365 — Strateji ve Dış Politika Analizleri',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Perspektif365 — Strateji ve Dış Politika Analizleri',
    description: 'Siyaset Bilimi ve Uluslararası İlişkiler odaklı günlük analiz bülteni.',
    images: ['/icon-512.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

// maximumScale/userScalable kaldırıldı: sayfa yakınlaştırması engellenmemeli.
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F2942',
};

export default function RootLayout({ children, modal }) {
  return (
    <html lang="tr" className="overflow-x-hidden">
      <body className="overflow-x-hidden w-full max-w-[100vw] m-0 p-0 antialiased selection:bg-slate-900 selection:text-white">
        {/* Kayıtlı temayı ilk boyamadan önce uygula: aydınlık tema yanıp sönmesin. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('perspektif_tema');document.documentElement.dataset.tema=(t==='light'?'aydinlik':'karanlik');}catch(e){document.documentElement.dataset.tema='karanlik';}",
          }}
        />
        {children}
        {modal}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
