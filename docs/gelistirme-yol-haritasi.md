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
- Sıradaki: haberler arası ilişki ve etki zinciri.
- Sıradaki: aktör ilişki ağı ve ülke profilleri.
- Sıradaki: çoklu perspektif karşılaştırması.
- Sıradaki: haber doğrulama ve kaynakça merkezi.

## Aşama 3 — Kişiselleştirme
- Kişisel gündem haritası.
- Gelişmiş araştırma dosyaları.
- Gündem takvimi ve hatırlatmalar.
- Uzman takip bildirimleri.

## Aşama 4 — Akademik platform
- Akademik kavram öğrenme sistemi.
- Literatür karşılaştırma.
- Politika ve karar analizi.
- Uzmanların ortak araştırma dosyaları.

## Kullanıcı adımları
- Supabase'de `supabase/api-hiz-siniri.sql` dosyasını çalıştırın.
- Supabase'de `supabase/aktorler-migrasyon.sql` dosyasını çalıştırın.
- Gerekirse `veritabani-dump.json` ile `scripts/kategori-uyarla.mjs` çalıştırın.