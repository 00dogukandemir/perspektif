# Tasarım elden geçirmeden önceki sürüm

Bu klasör, tasarım ve navigasyon değişikliğinden (Aralık 2026) önceki dosyaların
birebir kopyalarını tutar. Yeni tasarımı beğenmezseniz geri dönebilirsiniz.

Geri dönme:

```bash
cp arsiv/tasarim-oncesi/page.js app/page.js
cp arsiv/tasarim-oncesi/globals.css app/globals.css
cp arsiv/tasarim-oncesi/layout.js app/layout.js
cp arsiv/tasarim-oncesi/tailwind.config.js tailwind.config.js
cp arsiv/tasarim-oncesi/ProfilVeSerhModulu.js components/ProfilVeSerhModulu.js
cp arsiv/tasarim-oncesi/KisilerPaneli.js components/KisilerPaneli.js
npm run build
```

Yeni `app/haber/[id]` rotasını kullanmak istemezseniz klasörü silebilirsiniz.
Git geçmişi de tam yedektir: `05df225` commit'i bu değişikliklerden önceki haldir.
