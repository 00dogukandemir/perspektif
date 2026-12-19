import { createHash, randomBytes } from 'node:crypto';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.perspektif365.com').replace(/\/$/, '');
const FROM = 'Perspektif365 <iletisim@perspektif365.com>';

export async function dogrulamaEpostasiGonder(supabase, user) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return { ok: false, hata: 'E-posta gönderim servisi yapılandırılmamış.' };

  const email = String(user?.email || '').trim().toLowerCase();
  if (!email || !user?.id) return { ok: false, hata: 'Hesap e-posta bilgisi bulunamadı.' };

  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const { error: eskiTokenHatasi } = await supabase.from('email_dogrulama_tokens')
    .delete().eq('user_id', user.id).is('used_at', null);
  if (eskiTokenHatasi) return { ok: false, hata: 'Doğrulama bağlantısı hazırlanamadı.' };

  const { error: kayitHatasi } = await supabase.from('email_dogrulama_tokens').insert({
    user_id: user.id, email, token_hash: tokenHash, expires_at: expiresAt,
  });
  if (kayitHatasi) return { ok: false, hata: 'Doğrulama bağlantısı hazırlanamadı.' };

  const link = `${SITE_URL}/api/email/dogrula?token=${token}`;
  const html = `<div style="margin:0;padding:36px 16px;background:#f5f5f4;font-family:Arial,sans-serif;color:#172033">
    <div style="max-width:560px;margin:0 auto;padding:32px;background:#fff;border:1px solid #e7e5e4;border-radius:18px">
      <p style="margin:0 0 8px;color:#b7791f;font-size:12px;font-weight:700;letter-spacing:2px">PERSPEKTİF365</p>
      <h1 style="margin:0 0 14px;font-size:23px;line-height:1.35">E-posta adresinizi doğrulayın</h1>
      <p style="font-size:15px;line-height:1.7;color:#475569">Hesabınızı kullanmaya devam edebilirsiniz. Yalnızca yorum yazma özelliğini açmak için e-posta adresinizi doğrulamanız gerekiyor.</p>
      <p style="margin:26px 0"><a href="${link}" style="display:inline-block;padding:13px 20px;border-radius:10px;background:#eab308;color:#111827;text-decoration:none;font-weight:700">E-posta adresimi doğrula</a></p>
      <p style="font-size:12px;line-height:1.6;color:#64748b">Bu bağlantı 24 saat geçerlidir ve yalnızca bir kez kullanılabilir. Bu işlemi siz başlatmadıysanız e-postayı dikkate almayabilirsiniz.</p>
    </div></div>`;

  let response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [email], subject: 'PERSPEKTİF365 e-posta doğrulaması', html }),
    });
  } catch {
    return { ok: false, hata: 'E-posta servisine şu anda ulaşılamıyor.' };
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    console.error('Resend gönderim hatası:', response.status, body?.message || '');
    return { ok: false, hata: 'Doğrulama e-postası şu anda gönderilemedi.' };
  }
  return { ok: true };
}
