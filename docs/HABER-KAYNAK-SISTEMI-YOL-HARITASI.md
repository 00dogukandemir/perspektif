# PERSPEKTİF365 Haber Kaynak Sistemi — Güvenli Geçiş Yol Haritası

Tarih: 16 Aralık 2026

## Değişmez kapsam
- Haber kartına tıklanınca açılan mevcut detay/analiz ekranı korunacak.
- Bu çalışma yalnızca kaynak keşfi, kaynak izinleri, toplama, normalizasyon, tekrar kontrolü, izleme ve veri saklama katmanını kapsar.
- Üretim ortamında ücretli API veya deneme aboneliği başlatılmayacak. API anahtarları Git deposuna yazılmayacak.
- Değişiklikler önce bu feature branch üzerinde geliştirilecek; kullanıcı kabul etmeden main'e aktarılmayacak ve Vercel production deployment yapılmayacak.

## Geri dönüş noktası
- Mevcut main: e9bdd31cfeee5d5ca65d3946a15622d8443cc157
- Koruma branch'i: backup/pre-source-hardening-2026-12-16
- Geliştirme branch'i: feature/source-ingestion-hardening
- Geri dönüş: main'e dokunmadan koruma branch'inden yeni bir dal açılabilir veya main bu commit'e geri alınabilir. Veritabanı değişikliği yapılmadı; bu nedenle mevcut haber kayıtları ve detay ekranı bu çalışma kapsamında değiştirilmedi.

## Mevcut kaynak taraması — ilk tespit
- Kaynak tanımları lib/rssKaynaklari.js içinde tutuluyor.
- Uluslararası kaynaklarda doğrudan yayıncı RSS'leri (DW, Politico, Euronews, France 24, Guardian, NPR, Al Jazeera, SCMP, TASS, CNBC, vb.) bulunuyor.
- Türkiye tarafında doğrudan RSS yanında Bing News RSS üzerinden yayıncı alan adına filtrelenmiş çok sayıda akış var.
- T24/NTV gibi bazı kaynakların doğrudan RSS erişim sorunu nedeniyle Bing akışına geçildiği kod yorumlarında belirtilmiş.
- Microsoft Hizmet Sözleşmesi'nin 30 Eylül 2026'da yürürlüğe giren sürümü Bing ve MSN materyallerini kişisel/ticari olmayan kullanımla sınırlar; ticari kullanım için Microsoft veya hak sahibinden açık izin gerekir. Bu nedenle tüm Bing News RSS akışları aktif taramadan çıkarıldı ve pasif envanterde saklandı.
- TRT Haber'in resmi RSS listesinde yayımlanan manşet, son dakika, gündem ve ekonomi akışları aday olarak envantere alındı; mevcut aktif manşet akışı da izin kapsamı açık olmadığından duraklatıldı. RSS listesinde yayınlanması ticari yeniden kullanım izni olarak değerlendirilmedi.
- AA Yeşilhat, Teyit Hattı ve Ayrımcılık Hattı RSS sayfaları aday olarak incelendi; AA'nın kendi yasal uyarısı abone olmayanların haber/veri kullanımını yasakladığı ve internet yayıncıları için abonelik sözleşmesi gerektiğini belirttiği için bu akışlar pasif tutuldu.
- Habertürk resmi RSS servisi sunuyor; kullanım koşulları bireysel amaç dışı kullanım, ticari kullanım, arşivleme ve otomatik toplu çekme bakımından kısıtlayıcı olduğundan yazılı izin olmadan kapalı.
- Sözcü RSS servis listesi mevcut; üyelik koşullarındaki otomatik araçlarla izleme/çoğaltma kısıtları nedeniyle yazılı izin olmadan kapalı.
- Hürriyet, NTV, CNN Türk, Milliyet, Webrazzi, ShiftDelete ve DonanımHaber feed'leri aday olarak envantere alındı; teknik erişim ve ticari kullanım izni doğrulanmadan aktif edilmeyecek.
- Bloomberg HT koşulları otomatik bot/crawler, veri madenciliği ve AI model eğitimi için açık yazılı izin arıyor; pasif tutuldu.
- Dışişleri Bakanlığı RSS'i birincil açıklama kaynağı adayı olarak eklendi; RSS varlığı tek başına yeniden kullanım lisansı sayılmadı.
- TRT Haber doğrudan RSS adreslerini kendi “Sitene Ekle” sayfasında yayımlıyor; bu da tek başına ticari yeniden yayınlama lisansı olarak yorumlanmıyor.
- AA ve BBC'nin bazı doğrudan akışları lisans belirsizliği nedeniyle zaten yorum satırına alınmış; benzer kontrol tüm kaynaklara uygulanmalı.
- Kaynak dosyası tek başına yeterli bir denetim kaydı değil: kaynak sahibi, ülke/dil, içerik türü, kullanım izni, atıf şartı, saklama süresi, son kontrol ve teknik sağlık bilgileri ayrı bir envanterde tutulmalı.

## Hedef mimari
1. **Kaynak envanteri:** Her kaynak için kimlik, yayıncı, ülke, dil, konu alanı, resmi feed/API URL'si, izin durumu, izin kanıtı/URL'si, izin kapsamı, atıf, görsel izni, saklama kuralı, aktif/pasif durumu.
2. **Adaptör katmanı:** RSS ve her haber API'si ayrı adaptör; ortak bir normalize edilmiş haber şeması döndürür. Bir sağlayıcının hatası diğerlerini durdurmaz.
3. **Güvenli HTTP/RSS:** HTTPS, zaman aşımı, yanıt boyutu sınırı, içerik türü kontrolü, XML entity/XXE koruması, yönlendirme ve hedef URL doğrulaması, host allowlist, eşzamanlılık ve hız sınırı.
4. **Normalize etme:** Başlık, kısa açıklama, yayıncı, orijinal URL, yayın tarihi, dil, ülke, varsa görsel bağlantısı ve sağlayıcı kimliği. Tam metin ve büyük görsel varsayılan olarak alınmaz.
5. **Tekilleştirme:** Kanonik URL, normalize başlık + yayıncı + zaman penceresi ve olay benzerliği katmanları. Mevcut haber detay kayıtlarının alanları değişmeden kalır.
6. **Editoryal kalite:** Uluslararası gündem ana omurga; Türkiye'nin dış politikası uluslararası akışın parçası, iç gündem ise ayrıca korunur. Yaklaşık 80/20 hedefi katı kota değil, izlenen editoryal denge olur.
7. **Gözlemleme:** Her kaynak için son başarılı tarama, gecikme, HTTP hata oranı, boş sonuç, tekrar oranı, kota tüketimi ve devre dışı kalma nedeni.
8. **Kademeli geçiş:** Önce gölge modda eski ve yeni tarama sonuçlarını karşılaştır; sonra düşük riskli kaynaklarla aşamalı geçiş; en son eski akışları kapat.

## Sağlayıcı değerlendirmesi — 16.12.2026
- **GDELT:** Ücretsiz küresel olay/haber keşfi için değerlendirilecek. Önce resmi kullanım şartları, sorgu sınırları, gecikme ve kalıcılık koşulları teyit edilmeli. İlk aşamada doğrudan yayınlama kaynağı değil, keşif/karşılaştırma katmanı olmalı.
- **NewsAPI.org:** Developer planı yalnız geliştirme/test içindir; staging/production kullanımı için uygun değil. Business planı sayfada 449 USD/ay olarak listeleniyor; içerik tam metni vermiyor. Şimdilik bütçe 0 olduğu için tercih edilmiyor.
- **GNews:** Ücretsiz plan ticari olmayan kullanım için; üretim/ticari kullanımda ücretli plan gerekli. Essential 49,99 EUR/ay. Ücretli API planı, yayıncıların makale ve görsellerini yeniden yayımlama hakkı vermez.
- **NewsAPI.ai / Event Registry:** Olay kümeleri, kaynak/ülke/dil filtreleri, varlık ve tekrar zenginleştirmesi açısından en güçlü aday. Ücretsiz 2.000 token tek seferlik; ücretli 5K planı 90 USD/ay. Başlık/kısa alıntı/orijinal bağlantı sunumuna ilişkin yardım merkezi açıklamaları olumlu; tam metin ve görsel yeniden yayımlama hakkı sağlamıyor. Üretim öncesi güncel ana sözleşme ve AI özetleme kapsamı yazılı teyit edilmeli.
- **Mediastack:** Ücretsiz plan ticari değil; Standard 24,99 USD/ay olarak listeleniyor. Şartları veri dağıtımını kısıtlıyor; ilk tercih değil.
- **Currents:** Fiyat sayfası ve şartları arasında saklama/yeniden kullanım bakımından dikkat gerektiren hükümler var. Kalıcı haber veritabanı için yazılı izin olmadan kullanılmamalı.
- **Önerilen ilk model:** 0 bütçeyle resmi yayıncı RSS'leri + resmi kurumsal kaynaklar; GDELT yalnız keşif ve kapsam kontrolü için. Bing News akışları ve izni belirsiz yayıncı feed'leri, kaynak bazında denetlenmeden yeni sistemde otomatik aktif sayılmayacak.

## Aşamalar ve kabul ölçütleri
### A. Güvence ve envanter
- [x] Mevcut main için geri dönüş branch'i oluşturuldu.
- [x] Ayrı geliştirme branch'i oluşturuldu.
- [ ] Tüm aktif feed'ler tek tek yayıncı/şartlar/izin kapsamı ile eşleştirilecek.
- [x] Microsoft şartları nedeniyle 18 Bing News RSS akışı aktif taramadan çıkarıldı; denetim envanterinde pasif tutuluyor.
- [x] TRT, AA tematik akışları, Habertürk, Hürriyet, NTV, Sözcü, CNN Türk, Milliyet, Bloomberg HT, Webrazzi, ShiftDelete, DonanımHaber ve Dışişleri Bakanlığı kaynakları hukuki/teknik durumlarıyla aday envanterine işlendi.
- [ ] Kaynak risk matrisi hazırlanacak.

### B. Güvenli toplama çekirdeği
- [ ] Ortak kaynak adaptörü ve normalize şema.
- [ ] Güvenli RSS/XML ayrıştırma ve SSRF/XXE/DoS önlemleri.
- [ ] Hata izolasyonu, timeout, retry/backoff, kota kontrolü.
- [ ] Kaynak bazlı sağlık ve lisans metaverisi.
- [ ] Birim testleri ve bozuk RSS örnekleri.

### C. Kalite ve karşılaştırma
- [ ] Tekilleştirme ve olay kümeleri.
- [ ] GDELT/diğer keşif kaynağıyla gölge karşılaştırma.
- [ ] Uluslararası/Türkiye kapsamı ve kaynak çeşitliliği ölçümü.
- [ ] Günlük tarama başarısı ve haber tazeliği raporu.

### D. Kabul ve yayın
- [ ] Mevcut detay sayfası için regresyon testi.
- [ ] Günlük brifing, haftalık analiz, kişisel akış ve arama regresyon testleri.
- [ ] Kullanıcı onayı olmadan main'e merge yok.
- [ ] Tek toplu production deployment; ara deployment yok.

## Açık kararlar
- Bu aşamada API harcaması: 0.
- Kullanılacak içerik: metadata (başlık, kısa açıklama, kaynak, tarih, orijinal link); tam metin/görsel yok.
- GDELT ve resmi RSS'ler teknik ve şartlar denetimi tamamlanınca değerlendirmeye alınacak.
