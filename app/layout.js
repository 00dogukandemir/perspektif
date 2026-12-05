import './globals.css';

export const metadata = {
  title: 'PERSPEKTİF — Günlük Strateji & Haber Bülteni',
  description: 'Net bilgi, derinlikli arka plan ve haftalık stratejik analiz.',
  manifest: '/manifest.json',
  themeColor: '#0F2942',
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className="bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#0F2942] selection:text-white">
        {children}
      </body>
    </html>
  );
}
