export default async function EmailDogrulandiPage({ searchParams }) {
  const params = await searchParams;
  const basarili = params?.durum === 'basarili';
  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-[#f7f7f5] text-slate-900">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="mb-3 text-xs font-bold tracking-[0.2em] text-amber-600">PERSPEKTİF365</p>
        <h1 className="mb-3 text-xl font-semibold">{basarili ? 'E-posta adresiniz doğrulandı' : 'Doğrulama bağlantısı geçersiz'}</h1>
        <p className="mb-6 text-sm leading-relaxed text-slate-600">
          {basarili
            ? 'Yorum yazma izniniz hesabınıza otomatik olarak tanımlandı. PERSPEKTİF365’i kullanmaya devam edebilirsiniz.'
            : 'Bağlantının süresi dolmuş veya daha önce kullanılmış olabilir. Hesabınıza giriş yapıp yeni bir bağlantı isteyebilirsiniz.'}
        </p>
        <a href="/" className="inline-flex rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400">PERSPEKTİF365’e dön</a>
      </section>
    </main>
  );
}
