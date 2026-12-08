# Arşiv

## `guncelle-route-eski.js`

Haber seçimi / mükerrer filtresi / kritiklik puanı elden geçirilmeden **önceki**
`app/api/cron/guncelle/route.js` dosyasının birebir kopyası (commit `dc0288b`).

Geri dönmek isterseniz:

```bash
cp arsiv/guncelle-route-eski.js app/api/cron/guncelle/route.js
npm run build
```

Not: Yeni sürüm `lib/haberSecimi.js` modülünü kullanır. Eski dosya kendi
yardımcı fonksiyonlarını içinde taşıdığı için tek başına çalışır; `lib/haberSecimi.js`
kalabilir, kullanılmaz.
