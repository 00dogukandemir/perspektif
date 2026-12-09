# PERSPEKTİF

Yapay zeka destekli, Türkçe günlük haber ve haftalık stratejik analiz bülteni.

- **Çatı:** Next.js 14 (App Router) + React 18 + Tailwind CSS
- **Veri:** Supabase (Postgres + Auth)
- **Analiz:** Google Gemini API
- **Bildirim:** Web Push (VAPID) + Vercel Cron

## Kurulum

```bash
npm install
cp .env.example .env.local   # değerleri doldurun
npm run dev                  # http://localhost:3000
```

Üretim derlemesi:

```bash
npm run build
npm start
```

## Ortam Değişkenleri

| Değişken | Zorunlu | Açıklama |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Evet | Supabase proje URL'i |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Evet | İstemci tarafı anon anahtarı |
| `SUPABASE_SERVICE_ROLE_KEY` | Evet (sunucu) | Cron/API rotalarındaki yazma işlemleri |
| `GEMINI_API_KEY` | Evet | Gemini API anahtarı |
| `GEMINI_MODEL` | Hayır | İlk denenecek model (varsayılan: erişilebilir modeller sorulur, yedek: `gemini-3.1-flash-lite-preview`) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Bildirim için | Web Push genel anahtarı |
| `VAPID_PRIVATE_KEY` | Bildirim için | Web Push özel anahtarı |
| `VAPID_SUBJECT` | Hayır | VAPID iletişim adresi (`mailto:...`) |
| `CRON_SECRET` | Önerilir | Cron uç noktalarının yetki anahtarı |

> `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` ve `VAPID_PRIVATE_KEY` yalnızca sunucuda kullanılır;
> istemci paketine girmez. Hiçbir anahtarı repoya commit etmeyin.

## API Rotaları

| Rota | Yetki | Açıklama |
| --- | --- | --- |
| `POST /api/bildirim` | İsteğe bağlı oturum | Push aboneliğini kaydeder; `user_id` oturumdan türetilir |
| `DELETE /api/bildirim` | — | Cihaz aboneliğini siler |
| `POST /api/abone` | İsteğe bağlı oturum | Eski istemciler için uyumluluk; aynı tabloya yazar |
| `GET/POST /api/sabah-brifingi` | — | Günlük sesli brifing metni |
| `POST /api/dosya-sentez` | — | Kişisel araştırma dosyası sentezi |
| `GET /api/cron/guncelle` | Cron veya oturum | RSS taraması + Gemini analizi |
| `GET /api/cron/sabah-bildirimi` | Cron veya oturum | Sabah 09:00 push bildirimi |
| `GET /api/cron/haftalik` | Cron veya oturum | Pazar dosyası (haftalık analiz) |

### Cron güvenliği

Vercel, `CRON_SECRET` tanımlıysa zamanlanmış istekleri
`Authorization: Bearer <CRON_SECRET>` başlığıyla gönderir. Aynı uç noktalar
giriş yapmış kullanıcıların erişim token'ıyla da çağrılabilir (arayüzdeki
"şimdi tara" düğmesi bu yolu kullanır).

Harici zamanlayıcılar (ör. cron-job.org) için iki biçim de kabul edilir:

```
Authorization: Bearer <CRON_SECRET>
X-Cron-Secret: <CRON_SECRET>
```

`Bearer ` öneki unutulursa düz değer de kabul edilir.

`CRON_SECRET` tanımlanmazsa cron uç noktaları yalnızca geçerli kullanıcı
oturumlarını kabul eder; zamanlanmış görevler 401 döner. **Canlı ortamda
`CRON_SECRET` tanımlayın.**

### Zamanlama (`vercel.json`)

| Rota | Cron | Türkiye saati |
| --- | --- | --- |
| `/api/cron/guncelle` | `0 5 * * *` | 08:00 |
| `/api/cron/sabah-bildirimi` | `0 6 * * *` | 09:00 |
| `/api/cron/haftalik` | `0 16 * * 0` | Pazar 19:00 |

## Veri Modeli

Kullanılan Supabase tabloları: `haberler`, `haftalik_analiz`, `profiller`,
`kullanici_kayitlari`, `haber_yorumlari`, `haber_begenileri`, `ongoru_oylari`,
`takip_iliskileri`, `bildirim_abonelikleri`.

Push abonelikleri **tek** tabloda (`bildirim_abonelikleri`) tutulur. Daha eski
sürümlerde kullanılan `aboneler` tablosu artık okunmuyor/yazılmıyor; içeriği
taşındıktan sonra silinebilir.

Tüm tablolarda RLS açık olmalı; `bildirim_abonelikleri` yalnızca service role
tarafından yazılır.

Takip, profil ve uzman şerhi okuma/yazma izinleri için hazır politikalar:
`supabase/kurulum.sql` dosyasını Supabase → SQL Editor içinde çalıştırın.

Yönetim paneli, uzman onayı ve site duyurusu için `supabase/yonetim.sql`
dosyasını çalıştırın. Bu dosya `profiller` tablosuna `onayli` ve `rol`
kolonlarını, `site_ayarlari` tablosunu ve ilk yöneticiyi atama örneğini ekler.

Profilde gerçek **avatar**, **kısa bio** ve **benzersiz @kullanıcıadı** için
`supabase/kimlik.sql` dosyasını çalıştırın. Dosya; `profiller` tablosuna
`avatar_url`, `bio`, `handle` kolonlarını, benzersizlik kısıtını, mevcut
profiller için kullanıcı adı türetmeyi ve `avatarlar` adlı herkese açık
Supabase Storage kovasını (kullanıcı başına yazma politikasıyla) ekler.
Takip "sayfa yenilenince kayboluyor" sorununun nedeni genellikle
`takip_iliskileri` tablosunda SELECT/INSERT/DELETE politikasının eksik
olmasıdır; uygulama bu durumda artık ekranda açık hata mesajı gösterir.

## Haber seçimi ve kritiklik

Tarama hattı `lib/haberSecimi.js` içindeki kuralları kullanır:

- Ham RSS havuzu modele gitmeden **olay bazında** tekilleştirilir; aynı olayı
  veren bağımsız kaynak sayısı (`kaynakSayisi`) hem prompt'a hem puanlamaya girer.
- Mükerrer kontrolü **veritabanındaki tüm haberlere** bakar: kayıtlar 500'lük
  sayfalar hâlinde sonuna kadar okunur (en çok 6000 kayıt), yalnızca son 300
  kayıtla sınırlı değildir.
- Karar kelime yüzdesine bırakılmaz, kanıt ister: aynı URL, neredeyse aynı
  başlık, aynı özel isim kümesi + ortak sayı, ya da aynı kilit aktörler.
  Ortak kelime oranı tek başına mükerrer saymaz; böylece alakasız haberler
  yanlışlıkla elenmez. Sayı çelişkisi (12 ölü / 30 ölü) olayı ayrı tutar.
- Önem puanı serbest bir "1-10 hissi" değildir: model beş ölçütü (küresel etki,
  kalıcı sonuç, aciliyet, Türkiye etkisi, haber değeri) 0-4/0-3 arasında puanlar,
  sistem ağırlıklı toplamı ve bağımsız kaynak kapsamı bonusunu hesaplar.
- **Kritik** = puan ≥ 8 **ve** en az iki bağımsız kaynak (ya da üç çekirdek ölçütü
  de en üst seviyede olan sistemik tek kaynak). Tarama başına en fazla 2 kritik
  bildirimi gönderilir.

Değişiklik öncesi rota `arsiv/guncelle-route-eski.js` dosyasında saklanır;
geri dönmek için `arsiv/README.md` içindeki tek komut yeterlidir.

## Kişiler & Uzmanlar

Sol menüdeki **Kişiler & Uzmanlar** sekmesi;

- isim / kurum / unvan / uzmanlık alanına göre kişi arama,
- son dönemde görüş yayınlayan **gündemdeki uzmanlar**,
- takipçi ve şerh sayısına göre **öne çıkan uzmanlar**,
- takip etmedikleriniz arasından **önerilen kişiler**

listelerini gösterir. Bir kişiye tıklandığında profili, yayınlanan uzman
şerhleri ve son değerlendirmeleri açılır.

Uzman şerhi artık iki koşula bağlıdır: akademik kimlik **ve** yönetici onayı
(`profiller.onayli = true`). Onaylı uzmanların adının yanında mavi tik görünür.
Akademik kimliği olmayan kullanıcılar uzman şerhi panelini hiç görmez; onay
bekleyen akademisyenler panelde durumu görür ve notlarını kişisel dosyalarında
saklar. Yayınlanmış bir şerh, sahibi tarafından haber ekranından veya profil
merkezinden yayından kaldırılabilir.

### Yönetim paneli

`/yonetim` adresi küçük bir yönetim paneli sunar:

- site duyurusu (ana sayfanın üstünde ince şerit),
- uzman onay kuyruğu (onayla / onayı kaldır),
- yönetici yetkisi verme ve alma,
- üye, onaylı uzman, şerh ve değerlendirme sayıları.

Panel yalnızca `profiller.rol = 'admin'` olan hesaplara açılır. Yazma işlemleri
`/api/yonetim` rotasında service role ile yapılır; tarayıcıdan doğrudan
yazılmaz.

Onay ve yayın kuralı yalnızca arayüzde değil, veritabanında da zorunludur
(`supabase/yonetim.sql`):

- `profiller` üzerindeki `before insert/update` tetikleyicisi, istemciden gelen
  `onayli` ve `rol` değişikliklerini yok sayar; yalnızca service role yazabilir.
- `kullanici_kayitlari` üzerindeki tetikleyici, `herkese_acik = true` yazımını
  onaylı akademik kimlik yoksa `42501` hatasıyla reddeder. Yazar adı ve unvanı
  profilden yazılır, böylece taklit engellenir.
- Onay kaldırıldığında kullanıcının yayındaki şerhleri otomatik kapanır.
- `site_ayarlari` tablosuna `anon` ve `authenticated` yazamaz.

#### Kendinizi admin yapma

1. Siteye `00dogukandemir@gmail.com` ile giriş yapın. `profiller` satırı
   girişten sonra oluşur.
2. Supabase → SQL Editor içinde `supabase/yonetim.sql` dosyasını çalıştırın.
   Dosyanın 3. bölümü bu e-postayı doğrudan admin yapar.
3. Sondaki kontrol sorgusu `rol = admin` dönerse `/yonetim` adresi açılır.
   Başka bir hesapla giriş yaptıysanız e-posta adresini değiştirin.

SQL Editor bir kullanıcı oturumu taşımaz; orada `auth.role()` null döner.
`profil_yetki_kilidi` tetikleyicisi bu durumu serbest bırakır. Böylece ilk
yönetici ataması çalışır, tarayıcıdan yazma ise yine engellenir. Tetikleyici
daha önce kurulduysa dosyayı yeniden çalıştırın: `create or replace` eski
sürümü değiştirir.

### Haber paneli

- Başlığın yanındaki **Paylaş** düğmesi `/haber/<id>` adresini panoya kopyalar.
- Analiz metninin ilk harfi büyük başlar (drop cap).
- "Medyanın kör noktası" ve 30 günlük öngörü kartlarının arkasında yumuşak,
  bulanık renk lekeleri vardır (`.arka-blur`). Metin her zaman nettir.
- Üst çubuktaki "⋯" menüsünden tüm kavram sözlüğü açılır; terim aranabilir.
  Sözlük uluslararası ilişkiler, ekonomi, ticaret, enerji, güvenlik, hukuk,
  diplomasi, bölge, toplum, sağlık ve teknoloji başlıklarını kapsar.
- Haber panelinde **okunma sayısı** görünür. Sayaç `haber_okunma_arttir`
  fonksiyonuyla artar; her açılışta bir kez işlenir.
- Sesli okuma tarayıcının kendi Türkçe konuşma motorunu kullanır
  (`speechSynthesis`). Dış model indirilmez, internet ve yetki hatası çıkmaz.
  Tarayıcıda Türkçe ses paketi yoksa varsayılan ses devreye girer.
- Haberin altında üç açılır düğme vardır: **Araştırma Notu**, **Uzman Şerhi**
  (yalnızca akademisyenler) ve **Değerlendirmeler**.
- Kavram sözlüğü haber metninde tıklanabilir terimler üretir; sözlük
  `app/page.js` içindeki `KAVRAM_SOZLUGU` nesnesinden büyütülür.

## Proje Yapısı

```
app/
  layout.js                 # metadata, PWA manifest, viewport
  page.js                   # ana istemci bileşeni
  api/
    yonetim/                # yönetim paneli (onay, duyuru, rol)
    bildirim/               # push aboneliği
    abone/                  # geriye dönük uyumluluk
    sabah-brifingi/         # sesli brifing metni
    dosya-sentez/           # araştırma dosyası sentezi
    cron/guncelle/          # RSS + analiz
    cron/sabah-bildirimi/   # sabah push
    cron/haftalik/          # haftalık analiz
  haber/[id]/               # paylaşılabilir haber sayfası (sunucu tarafı)
  yonetim/                  # küçük yönetim paneli (yalnızca admin)
components/                 # profil ve şerh modülleri
lib/
  supabase.js               # istemci + service role istemcisi
  yetki.js                  # cron/oturum doğrulama
  gemini.js                 # ortak Gemini çağrısı + JSON ayrıştırma
  webpush.js                # VAPID ve bildirim gönderimi
  bildirimler.js            # abonelik kaydet/sil
  metin.js                  # PostgREST arama kaçışı
public/
  sw.js                     # service worker (push + önbellek)
  manifest.json             # PWA manifesti
arsiv/tasarim-oncesi/       # tasarım değişikliğinden önceki yedek
```

## Tasarım Kuralları

- Renkler tek yerden yönetilir: `app/globals.css` içindeki `--p-*` değişkenleri.
  Kök öğe `data-tema="aydinlik"` ya da `data-tema="karanlik"` alır.
- Yazı boyutları `tailwind.config.js` içindeki ölçekten gelir:
  `text-2xs` (10 px), `text-xs2` (11.5 px), `text-sm2` (13 px), `text-base2` (15 px).
- Sol menü yalnızca bülten bölümlerini taşır. Akışın üstündeki **Filtreler**
  düğmesi başta kapalıdır; açıldığında coğrafya, konu ve kritik eşik
  seçeneklerinin tümü görünür. Seçili filtreler kapalı halde de yazılır.
- **Pazar Dosyası** yeni düzende çalışır: haftanın sayıları (gelişme, kritik
  eşik, önceki haftaya göre değişim, öne çıkan aktör) veritabanından hesaplanır.
  Ardından konu dağılımı, risk etiketli üç ana eksen, aktör hamleleri, 30 günlük
  senaryolar ve gelecek hafta takvimi gösterilir. Bu alanlar
  `haftalik_analiz` tablosundaki `nabiz`, `aktorler`, `senaryolar` ve `takvim`
  kolonlarından gelir.
- Bir haber açıldığında adres çubuğu `/haber/<id>` olur. Bu adres paylaşılabilir
  ve ayrı bir sunucu sayfası olarak da açılır.
