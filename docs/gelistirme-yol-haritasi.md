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
- Sıradaki: ülke profilleri ve ülke karşılaştırması (ayrı plan ister).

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