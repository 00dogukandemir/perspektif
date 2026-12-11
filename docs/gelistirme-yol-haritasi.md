# PERSPEKTİF Geliştirme Yol Haritası

## Aşama 1 — Güvenilirlik (tamamlandı)
- Önem puanlama stratejik, kaynak ve doğrulama puanlarına ayrıldı.
- Kritiklik için en az iki güçlü ölçüt zorunlu hale getirildi.
- Haftalık istatistikler tüm haftalık kayıtlardan hesaplanıyor; yapay zekâya en önemli 60 haber gidiyor.
- Gizli profil tüm kişisel alanları gizliyor.
- API hız sınırı merkezi ve kalıcı hale getirildi.
- Öngörüler için kısmi ve belirsiz sonuçlar, geçerlilik tarihi eklendi.
- Kaynak bağımsızlığı kaynak grubu sayısına göre hesaplanıyor.

## Aşama 2 — Analitik derinlik (devam ediyor)
- Tamamlandı: haber detayında olay geçmişi zaman çizelgesi.
- Tamamlandı: haberler arası ilişki ve etki zinciri.
- Tamamlandı: aktör ilişki ağı.
- Tamamlandı: haber doğrulama kartı.
- Mevcut: çoklu perspektif sekmeleri.
- Tamamlandı: ülke profili sayfası ve haber detayından bağlantılar.
- Tamamlandı: ülke karşılaştırma sayfası.
- Tamamlandı: haber arşivi ve arama sayfası.

## Aşama 3 — Kişiselleştirme
- Tamamlandı: benim gündemim sayfası.
- Tamamlandı: gündem takvimi sayfası.
- Tamamlandı: takip akışı sayfası.
- Tamamlandı: kişisel notları dışa aktarma.
- Tamamlandı: gelişmiş araştırma dosyaları ve dosya sentezi.
- Tamamlandı: uzman takip bildirimleri.
- Tamamlandı: literatür karşılaştırma sayfası.
- Tamamlandı: kullanıcı katkılı kaynak önerisi.
- Tamamlandı: haber düzeltme önerisi.

## Aşama 4 — Akademik platform
- Akademik kavram öğrenme sistemi.
- Literatür karşılaştırma.
- Politika ve karar analizi.
- Uzmanların ortak araştırma dosyaları.

## Aşama 5 — Keşfedilebilirlik ve maliyet
- Tamamlandı: üst menüde tek "Analiz Araçları" açılır menüsü.
- Tamamlandı: ülke listesi sayfası (`/ulke`).
- Tamamlandı: haber detayında ülke, kavram ve benzer haber bağlantıları.
- Tamamlandı: kavram sözlüğünde `?kavram=` bağlantısı ve haber bağlantıları.
- Tamamlandı: politika analizi, literatür karşılaştırma ve dosya sentezi Supabase önbelleği.

## Kullanıcı adımları
- Supabase'de `supabase/analiz-onbellek.sql` dosyasını çalıştırın.
- Supabase'de `supabase/api-hiz-siniri.sql` dosyasını çalıştırın.
- Supabase'de `supabase/aktorler-migrasyon.sql` dosyasını çalıştırın.
- Gerekirse `veritabani-dump.json` ile `scripts/kategori-uyarla.mjs` çalıştırın.