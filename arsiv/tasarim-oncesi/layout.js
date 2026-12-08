import './globals.css';

export const metadata = {
  title: 'PERSPEKTİF — Strateji ve Dış Politika Analizleri',
  description: 'Siyaset Bilimi ve Uluslararası İlişkiler odaklı günlük analiz bülteni.',
  applicationName: 'PERSPEKTİF',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    title: 'PERSPEKTİF',
    statusBarStyle: 'default',
  },
  formatDetection: {
    telephone: false,
  },
};

// maximumScale/userScalable kaldırıldı: sayfa yakınlaştırması engellenmemeli.
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F2942',
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr" className="overflow-x-hidden">
      <body className="overflow-x-hidden w-full max-w-[100vw] m-0 p-0 bg-[#F3F4F6] text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
