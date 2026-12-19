import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { kisiselHaftalikAnalizUret, haftaninBaslangici } from '../../../../lib/haftalikKisisel';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const GONDEREN = 'Perspektif365 <iletisim@perspektif365.com>';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.perspektif365.com').replace(/\/$/, '');

function htmlGuvenli(deger) {
  return String(deger ?? '').replace(/[&<>"']/g, (karakter) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[karakter]);
}
function epostaHtml(rapor, hafta) {
  const temalar = (rapor.temalar || []).slice(0, 5).map((tema) =>
    '<div style="padding:14px 0;border-top:1px solid #e8e8e5"><div style="font-size:15px;font-weight:700;color:#172033">' +
    htmlGuvenli(tema.baslik) + (tema.risk ? ' <span style="font-size:11px;color:#9a6b12">· ' + htmlGuvenli(tema.risk) + ' risk</span>' : '') +
    '</div><p style="margin:7px 0 0;font-size:14px;line-height:1.7;color:#475569">' + htmlGuvenli(tema.detay) + '</p></div>'
  ).join('');
  const aktorler = (rapor.aktorler || []).slice(0, 5).map((aktor) =>
    '<li style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#475569"><strong style="color:#172033">' +
    htmlGuvenli(aktor.isim) + ':</strong> ' + htmlGuvenli(aktor.hamle) + '</li>'
  ).join('');
  const senaryolar = (rapor.senaryolar || []).slice(0, 3).map((senaryo) =>
    '<li style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#475569"><strong style="color:#172033">' +
    htmlGuvenli(senaryo.baslik) + '</strong> (' + htmlGuvenli(senaryo.olasilik) + '%): ' + htmlGuvenli(senaryo.sonuc) + '</li>'
  ).join('');
  return '<div style="margin:0;padding:28px 14px;background:#f4f4f1;font-family:Arial,sans-serif;color:#172033"><div style="max-width:640px;margin:0 auto;padding:30px;background:#fff;border:1px solid #e7e5e4;border-radius:18px">' +
    '<div style="font-size:11px;font-weight:700;letter-spacing:2px;color:#b7791f">PERSPEKTİF365 · KİŞİSEL HAFTALIK ANALİZ</div>' +
    '<div style="margin-top:9px;font-size:11px;color:#94a3b8">Hafta başlangıcı: ' + htmlGuvenli(hafta) + '</div>' +
    '<h1 style="margin:18px 0 12px;font-size:25px;line-height:1.3;color:#172033">' + htmlGuvenli(rapor.hafta_basligi) + '</h1>' +
    '<p style="font-size:15px;line-height:1.75;color:#475569">' + htmlGuvenli(rapor.ozet) + '</p>' +
    '<h2 style="margin:26px 0 4px;font-size:16px;color:#172033">Öne çıkan temalar</h2>' + temalar +
    (aktorler ? '<h2 style="margin:25px 0 10px;font-size:16px;color:#172033">Takip edilen aktörler</h2><ul style="padding-left:18px">' + aktorler + '</ul>' : '') +
    (senaryolar ? '<h2 style="margin:25px 0 10px;font-size:16px;color:#172033">Olası senaryolar</h2><ul style="padding-left:18px">' + senaryolar + '</ul>' : '') +
    (rapor.gelecek_hafta ? '<h2 style="margin:25px 0 8px;font-size:16px;color:#172033">Gelecek hafta ne izlenmeli?</h2><p style="font-size:14px;line-height:1.7;color:#475569">' + htmlGuvenli(rapor.gelecek_hafta) + '</p>' : '') +
    '<div style="margin-top:28px"><a href="' + SITE_URL + '/?sekme=haftalik" style="display:inline-block;padding:12px 18px;border-radius:9px;background:#eab308;color:#111827;text-decoration:none;font-size:13px;font-weight:700">Kişisel analizini görüntüle</a></div>' +
    '<p style="margin:25px 0 0;padding-top:15px;border-top:1px solid #e8e8e5;font-size:11px;line-height:1.6;color:#94a3b8">Bu e-postayı, PERSPEKTİF365 hesabınızda haftalık kişisel analiz e-postalarına izin verdiğiniz için alıyorsunuz. Tercihinizi Profilim → Bildirimler bölümünden değiştirebilirsiniz.</p>' +
    '</div></div>';
}
async function resendGonder(email, subject, html) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) throw new Error('RESEND_API_KEY yapılandırılmamış.');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'p365-weekly-' + email.toLowerCase() + '-' + haftaninBaslangici(),
    },
    body: JSON.stringify({ from: GONDEREN, to: [email], subject, html }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.message || 'Resend e-posta gönderimini reddetti.');
  return data?.id || null;
}

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  const supabase = getServiceSupabase();
  const { data: hedefler, error } = await supabase.rpc('haftalik_eposta_hedeflerini_getir');
  if (error) {
    console.error('Haftalık e-posta hedefleri okunamadı:', error.message);
    return NextResponse.json({ error: 'Haftalık e-posta hedefleri okunamadı.' }, { status: 500 });
  }
  const hafta = haftaninBaslangici();
  const sonuclar = await Promise.all((hedefler || []).map(async (hedef) => {
    try {
      const analiz = await kisiselHaftalikAnalizUret(supabase, hedef.user_id);
      if (!analiz.ok) return { user_id: hedef.user_id, durum: 'atlandi', hata: analiz.error };
      const { data: kilit, error: kilitHatasi } = await supabase.rpc('haftalik_eposta_gonderimini_kilitle', {
        p_user_id: hedef.user_id, p_hafta_anahtari: hafta, p_tercih_ozeti: analiz.tercihOzeti,
      });
      if (kilitHatasi) throw kilitHatasi;
      if (kilit !== true) return { user_id: hedef.user_id, durum: 'zaten_gonderildi_veya_islemde' };
      try {
        const resendId = await resendGonder(hedef.email,
          'Perspektif365 | ' + (analiz.haftalik.hafta_basligi || 'Kişisel haftalık analiziniz'),
          epostaHtml(analiz.haftalik, hafta));
        const { error: kayitHatasi } = await supabase.from('kullanici_haftalik_eposta_gonderimleri')
          .update({ durum: 'gonderildi', resend_id: resendId, hata: null, sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('user_id', hedef.user_id).eq('hafta_anahtari', hafta);
        if (kayitHatasi) throw kayitHatasi;
        return { user_id: hedef.user_id, durum: 'gonderildi' };
      } catch (mailHatasi) {
        await supabase.from('kullanici_haftalik_eposta_gonderimleri')
          .update({ durum: 'basarisiz', hata: String(mailHatasi?.message || mailHatasi).slice(0, 500), updated_at: new Date().toISOString() })
          .eq('user_id', hedef.user_id).eq('hafta_anahtari', hafta);
        throw mailHatasi;
      }
    } catch (hata) {
      console.error('Kişisel haftalık e-posta hatası:', hedef.user_id, hata?.message || hata);
      return { user_id: hedef.user_id, durum: 'hata', hata: String(hata?.message || hata).slice(0, 200) };
    }
  }));
  return NextResponse.json({
    ok: true, hafta, hedef: (hedefler || []).length,
    gonderildi: sonuclar.filter((x) => x.durum === 'gonderildi').length, sonuclar,
  });
}
