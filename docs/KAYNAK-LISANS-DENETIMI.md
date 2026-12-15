# PERSPEKTİF365 — Haber Kaynakları Lisans ve Kullanım Denetimi

**Denetim tarihi:** 16 Aralık 2026  
**Kapsam:** `lib/rssKaynaklari.js` içindeki RSS uçları ve haber toplama/işleme yöntemi. Bu çalışma hukuki mütalaa veya lisans teyidi değil, yayın öncesi risk taramasıdır.

## Sonuç

RSS/API erişiminin teknik olarak mümkün olması; haber metnini, başlığını, fotoğrafını veya özetini başka bir internet sitesinde yayımlama hakkı vermez. PERSPEKTİF365 kaynak bağlantısı vermeli, uzun alıntı ve tam metin kopyalamamalı, fotoğrafları ayrıca lisanslamalıdır. Ticari kullanım ve yapay zekâ ile özetleme/işleme hakları ayrıca teyit edilmelidir.

## Yüksek risk — lisans teyidine kadar devre dışı

| Kaynak | Mevcut erişim | Resmî koşullardan çıkan sonuç | Yapılan işlem |
|---|---|---|---|
| Anadolu Ajansı (AA) | Doğrudan RSS ve Bing News üzerinden AA araması | AA, abonelik sözleşmesi olmadan haber, fotoğraf ve görüntülerinin internet sitelerinde kullanılmasına izin vermediğini; internet yayıncılarının abonelik sözleşmesi yapması gerektiğini belirtiyor. | Doğrudan AA RSS ve AA'ya özel Bing RSS araması etkin akıştan çıkarıldı. Yazılı lisans/abonelik olmadan yeniden etkinleştirilmemeli. |
| BBC | BBC Türkçe ve BBC World RSS | BBC'nin kullanım şartları, bireysel RSS kullanımı için atıf koşulları belirtirken işletmelerin RSS kullanımı için izin alması ve ücret gerekebileceğini söylüyor. | BBC RSS uçları izin/lisans doğrulanana kadar devre dışı bırakıldı. |

## Lisans teyidi gerekli — otomatik olarak serbest kabul edilmemeli

Etkin kaynaklar arasında Politico Europe, Euronews, France 24, Deutsche Welle, The Guardian, NPR, Al Jazeera, Middle East Eye, The Diplomat, SCMP, TASS, CNBC, MarketWatch/Dow Jones, T24, NTV, Hürriyet, Cumhuriyet, BirGün, Medyascope, TRT Haber, Dünya, TechCrunch, The Verge, MIT Technology Review, Carbon Brief, Mongabay, WHO, WTO, BleepingComputer, Foreign Policy, ECFR, War on the Rocks, Al-Monitor, The Moscow Times, UN News ve International Crisis Group RSS uçları bulunuyor.

Her kaynak için RSS'in ticari bir haber/analiz platformunda kullanılmasına, başlık ve özetlerin saklanması/değiştirilmesine, yapay zekâ ile yeniden yazılmasına, fotoğraf/video kullanımına, atıf biçimine, önbelleğe almaya ve kaldırma taleplerine ilişkin koşullar ayrı ayrı kontrol edilmelidir. RSS adresinin açık olması tek başına bu izinleri kanıtlamaz.

## Bing News RSS aramaları

Kodda `bing.com/news/search?...&format=RSS` biçiminde **18 aktif Bing News RSS arama akışı** bulunuyor (T24, NTV, Hürriyet, Medyascope, Cumhuriyet, BirGün, ANKA, Gazete Duvar, Sözcü, TRT Haber ve Dünya sorguları). Bunlar Azure üzerinden sunulan Bing Search API anahtarıyla yapılan klasik API çağrıları değildir; dolayısıyla Bing Search API teknik koşullarıyla bire bir aynı ürün sayılmamalıdır. Ancak Microsoft Hizmet Sözleşmesi'nin **Bing ve MSN Malzemeleri** bölümü, Bing ve MSN'de bulunan makale, metin, fotoğraf ve üçüncü taraf materyallerini ticari olmayan kişisel kullanımla sınırlar; indirme, kopyalama, yeniden dağıtma veya bu materyallerle kendi ürününü oluşturma gibi diğer kullanımlara yalnızca Microsoft/hak sahibi açıkça izin verirse veya telif hukuku izin verirse imkân tanır. Bu nedenle Bing News RSS sonuçlarını bir haber platformunda düzenli biçimde çekmek, saklamak ve AI ile işlemek ciddi bir lisans riski taşır. **Bu 18 akış, Microsoft ve ilgili hak sahiplerinden yazılı izin alınana kadar üretimden çıkarılmalıdır.**

## Teknik kullanım

- Uygulama kaynakları RSS üzerinden keşfediyor; kaynak URL'si ve kısa açıklama/özet alanları haber seçimi ve editoryal analiz sürecine giriyor.
- Bu tarama, kaynakların tam haber metnini veya görsellerini lisansladığımız anlamına gelmiyor.
- Kaynak adı ve orijinal bağlantının gösterilmesi doğru atıf pratiğidir; fakat tek başına lisans yerine geçmez.
- API anahtarı veya açık RSS uç noktası, üçüncü taraf telif haklarını ortadan kaldırmaz.
- Sözleşmeler ve ticari kullanım izinleri belgelenmeden platformun gelir elde etmeye başlamaması; mümkünse yayıncılarla lisans/izin görüşmesi yapılması gerekir.

## Resmî referanslar

- Anadolu Ajansı — Yasal Uyarı: https://www.aa.com.tr/tr/teyithatti/p/yasal-uyari
- BBC — Terms of Use, Metadata and RSS feeds (business use): https://downloads.bbc.co.uk/usingthebbc/bbc_terms_of_use_19September2022english.pdf
- Microsoft — Hizmet Sözleşmesi, Bing ve MSN Malzemeleri (özellikle § 13.f): https://www.microsoft.com/tr-TR/servicesagreement
- Microsoft — Bing Search APIs Legal Information (Azure Bing Search API kullanımı için ayrı koşullar): https://www.microsoft.com/en-us/bing/apis/legal
- Reuters Connect — Platform Terms and Conditions (Reuters şu an etkin RSS listesinde değildir): https://cdn1.agency.thomsonreuters.com/static/Reuters-Connect-Platform-Terms-and-Conditions.pdf

## Yayın öncesi yapılacaklar

1. AA ve BBC ile uygun internet yayıncılığı/kurumsal RSS lisansını yazılı olarak netleştir.
2. Etkin her yayıncı için izin/şartlar bağlantısını, denetim tarihini, izin kapsamını ve varsa sözleşme dosyasını kaynak envanterinde tut.
3. Bing News RSS kullanım kapsamını Microsoft'tan yazılı olarak teyit et; uygun değilse doğrudan yayıncıların izin verdiği RSS/API/ajans servislerine geç.
4. Kaynaklardan tam metin veya fotoğraf çekme/saklama özelliği eklenirse her biri için ayrı lisans kontrolü yap.
5. İzin belgesi bulunmayan kaynağı üretim akışına ekleme.
