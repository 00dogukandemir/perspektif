export default async function EmailDogrulaPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === 'string' ? params.token : '';
  const tokenGecerli = /^[a-f0-9]{64}$/i.test(token);

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-[#f7f7f5] text-slate-900">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="mb-3 text-xs font-bold tracking-[0.2em] text-amber-600">PERSPEKTİF365</p>
        <h1 className="mb-3 text-xl font-semibold">E-posta adresinizi doğrulayın</h1>
        <p className="mb-6 text-sm leading-relaxed text-slate-600">
          {tokenGecerli
            ? 'Yorum yazma özelliğini açmak için e-posta adresinizi doğrulamayı onaylayın.'
            : 'Doğrulama bağlantısı eksik veya geçersiz. Hesabınıza giriş yapıp yeni bir bağlantı isteyebilirsiniz.'}
        </p>
        {tokenGecerli ? (
          <form action="/api/email/dogrula" method="post">
            <input type="hidden" name="token" value={token} />
            <button type="submit" className="rounded-lg bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400">
              E-posta adresimi doğrula
            </button>
          </form>
        ) : (
          <a href="/" className="inline-flex rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400">
            PERSPEKTİF365’e dön
          </a>
        )}
      </section>
    </main>
  );
}
