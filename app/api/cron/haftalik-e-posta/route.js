import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import nodemailer from 'nodemailer';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { geminiCagir, guvenliJsonParse } from '../../../../lib/gemini';
import { konuBul, altKonuBul } from '../../../../lib/konular';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function haftaAnahtari() {
  const d = new Date();
  const gun = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - gun + 1);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}
function norm(v) { return String(v || '').toLocaleLowerCase('tr-TR').trim(); }
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function liste(items, render) {
  return Array.isArray(items) && items.length
    ? items.map(render).join('')
    : '<p style="color:#94a3b8">Bu hafta için ek bir madde bulunmuyor.</p>';
}
function emailHtml(rapor, week) {
  const themes = liste(rapor.temalar, (x) => `<section style="margin:22px 0"><h3 style="margin:0 0 8px;color:#fbbf24">${esc(x.baslik)}</h3><p style="margin:0;line-height:1.7;color:#cbd5e1">${esc(x.detay)}</p><small style="color:#94a3b8">Risk: ${esc(x.risk || 'Belirtilmedi')}</small></section>`);
  const actors = liste(rapor.aktorler, (x) => `<li style="margin:10px 0;color:#cbd5e1"><b>${esc(x.isim)}:</b> ${esc(x.hamle)}</li>`);
  const scenarios = liste(rapor.senaryolar, (x) => `<li style="margin:10px 0;color:#cbd5e1"><b>${esc(x.baslik)}</b> — %${esc(x.olasilik)}<br/>${esc(x.sonuc)}</li>`);
  const url = 'https://www.perspektif365.com/?sekme=haftalik';
  return `<!doctype html><html lang="tr"><body style="margin:0;background:#0b0e14;font-family:Arial,sans-serif;color:#f8fafc;padding:28px 12px"><main style="max-width:680px;margin:auto;background:#111722;border:1px solid #273244;border-radius:18px;overflow:hidden"><header style="padding:26px 28px;border-bottom:1px solid #273244"><div style="font-size:12px;letter-spacing:3px;color:#fbbf24;font-weight:bold">PERSPEKTİF365 · KİŞİSEL HAFTALIK ANALİZ</div><div style="font-size:12px;color:#94a3b8;margin-top:8px">${esc(week)} haftası</div><h1 style="font-size:27px;line-height:1.2;margin:18px 0 8px">${esc(rapor.hafta_basligi)}</h1><p style="color:#cbd5e1;line-height:1.75;margin:0">${esc(rapor.ozet)}</p></header><article style="padding:8px 28px 28px"><h2 style="font-size:17px;margin:22px 0 8px">Haftanın stratejik temaları</h2>${themes}<h2 style="font-size:17px;margin:28px 0 8px">Öne çıkan aktörler</h2><ul style="padding-left:20px;line-height:1.65">${actors}</ul><h2 style="font-size:17px;margin:28px 0 8px">Olası senaryolar</h2><ul style="padding-left:20px;line-height:1.65">${scenarios}</ul><h2 style="font-size:17px;margin:28px 0 8px">Önümüzdeki hafta</h2><p style="color:#cbd5e1;line-height:1.75">${esc(rapor.gelecek_hafta)}</p><a href="${url}" style="display:inline-block;margin-top:22px;padding:13px 20px;background:#fbbf24;color:#111827;text-decoration:none;font-weight:bold;border-radius:9px">Analizin tamamını görüntüle</a></article><footer style="padding:18px 28px;border-top:1px solid #273244;color:#94a3b8;font-size:11px;line-height:1.6">Bu e-posta, PERSPEKTİF365 üzerinde takip ettiğiniz konulara göre hazırlanmıştır. E-posta tercihlerinizi Profil Ayarları bölümünden değiştirebilirsiniz.<br/>© PERSPEKTİF365</footer></main></body></html>`;
}

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) return NextResponse.json({ error: yetki.hata }, { status: yetki.status });

  const host = process.env.ZOHO_SMTP_HOST || 'smtp.zoho.eu';
  const port = Number(process.env.ZOHO_SMTP_PORT || 465);
  const user = (process.env.ZOHO_SMTP_USER || '').trim();
  const pass = process.env.ZOHO_SMTP_PASSWORD || '';
  if (!user || !pass) return NextResponse.json({ ok: false, error: 'Zoho SMTP bilgileri yapılandırılmamış.' }, { status: 503 });

  const supabase = getServiceSupabase();
  const week = haftaAnahtari();
  const baslangic = new Date(Date.now() - 7 * 86400000).toISOString();
  const { data: prefs, error: prefError } = await supabase
    .from('bildirim_tercihleri')
    .select('user_id, konular, aktorler, haftalik_eposta, haftalik_eposta_son_gonderim')
    .eq('haftalik_eposta', true)
    .or(`haftalik_eposta_son_gonderim.is.null,haftalik_eposta_son_gonderim.lt.${week}`)
    .limit(100);
  if (prefError) return NextResponse.json({ ok: false, error: prefError.message }, { status: 500 });

  const transporter = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
  const { data: haberler, error: haberError } = await supabase.from('haberler')
    .select('kategori, konu_ekseni, baslik, net_bilgi, arka_plan, kilit_aktorler, onem_puani, created_at')
    .gte('onem_puani', 7).gte('created_at', baslangic)
    .order('onem_puani', { ascending: false }).order('created_at', { ascending: false }).limit(100);
  if (haberError) return NextResponse.json({ ok: false, error: haberError.message }, { status: 500 });

  const results = { sent: 0, skippedUnverified: 0, failed: 0, noRelevantNews: 0 };
  for (const pref of prefs || []) {
    try {
      const { data: authResult, error: authError } = await supabase.auth.admin.getUserById(pref.user_id);
      const account = authResult?.user;
      if (authError || !account?.email || !(account.email_confirmed_at || account.confirmed_at)) {
        results.skippedUnverified++;
        continue;
      }
      const topics = Array.isArray(pref.konular) ? pref.konular.map(String) : [];
      const actors = Array.isArray(pref.aktorler) ? pref.aktorler.map(norm).filter(Boolean) : [];
      const preferenceHash = createHash('sha256').update(JSON.stringify({ konular: [...topics].sort(), aktorler: [...actors].sort() })).digest('hex');
      const { data: cached } = await supabase.from('kullanici_haftalik_analizleri')
        .select('rapor').eq('user_id', pref.user_id).eq('hafta_anahtari', week).eq('tercih_ozeti', preferenceHash).maybeSingle();

      let report = cached?.rapor;
      if (!report) {
        const pool = haberler || [];
        const matched = pool.filter((h) => {
          const topicId = konuBul(h)?.id;
          const subId = altKonuBul(h)?.id;
          const topicMatch = topics.length > 0 && (topics.includes(topicId) || (subId && topics.includes(subId)));
          const names = (h.kilit_aktorler || []).map((a) => norm(String(a).split('(')[0]));
          const actorMatch = actors.length > 0 && actors.some((a) => names.some((n) => n.includes(a) || a.includes(n)));
          return (topics.length === 0 && actors.length === 0) || topicMatch || actorMatch;
        });
        const selected = (matched.length ? matched : pool).slice(0, 40);
        if (!selected.length) { results.noRelevantNews++; continue; }
        const prompt = 'Sen PERSPEKTİF365 kıdemli strateji editörüsün. Bu kullanıcı için kişiselleştirilmiş haftalık analiz üret. Takip edilen konular: ' + (topics.join(', ') || 'Belirtilmedi') + '. Takip edilen aktörler: ' + (actors.join(', ') || 'Belirtilmedi') + '. Son 7 günde önem puanı en az 7 olan haberlerden nedensellik, aktör hamleleri ve Türkiye/küresel güç dengesi etkilerini sentezle. Haberlerde olmayan bilgi uydurma, belirsizliği belirt. JSON: {"hafta_basligi":"...","ozet":"3-4 cümle","temalar":[{"baslik":"...","detay":"...","risk":"Yüksek|Orta|Düşük"}],"aktorler":[{"isim":"...","hamle":"..."}],"senaryolar":[{"baslik":"...","olasilik":40,"sonuc":"..."}],"gelecek_hafta":"..."}\nHABERLER:\n' + selected.map((h,i) => '['+(i+1)+'] '+h.kategori+' | '+h.baslik+': '+(h.net_bilgi||'')+' '+(h.arka_plan||'')).join('\n');
        const generated = await geminiCagir({ apiKey: process.env.GEMINI_API_KEY, prompt, json: true, temperature: 0.3, maxOutputTokens: 2200, butceMs: 35000 });
        if (!generated.ok) throw new Error(generated.hata || 'Analiz üretilemedi');
        report = guvenliJsonParse(generated.metin);
        if (!report?.hafta_basligi || !report?.ozet) throw new Error('Analiz çıktısı geçersiz');
        const { error: saveError } = await supabase.from('kullanici_haftalik_analizleri').upsert({
          user_id: pref.user_id, hafta_anahtari: week, tercih_ozeti: preferenceHash, rapor: report, created_at: new Date().toISOString(),
        }, { onConflict: 'user_id,hafta_anahtari,tercih_ozeti' });
        if (saveError) throw new Error(saveError.message);
      }

      await transporter.sendMail({
        from: process.env.ZOHO_SMTP_FROM || 'PERSPEKTİF365 <iletisim@perspektif365.com>',
        to: account.email,
        subject: 'PERSPEKTİF365 | ' + report.hafta_basligi,
        html: emailHtml(report, week),
        text: report.hafta_basligi + '\n\n' + report.ozet + '\n\n' + (report.gelecek_hafta || '') + '\n\nhttps://www.perspektif365.com/?sekme=haftalik',
      });
      const { error: updateError } = await supabase.from('bildirim_tercihleri')
        .update({ haftalik_eposta_son_gonderim: week }).eq('user_id', pref.user_id);
      if (updateError) throw new Error(updateError.message);
      results.sent++;
    } catch (error) {
      results.failed++;
      console.error('Haftalık analiz e-postası gönderilemedi:', pref.user_id, error?.message || error);
    }
  }
  return NextResponse.json({ ok: true, week, ...results });
}
