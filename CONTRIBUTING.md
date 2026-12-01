# Berkontribusi ke Gurindam

Terima kasih atas minat Anda mengembangkan bahasa pemrograman **Gurindam** (Melayu Siak, Riau, Indonesia)!

## Alur Pengembangan Lokal

1. Pastikan **Node.js >= 22.5.0** (disarankan Node 24) terpasang.
2. Pasang dependensi pengembangan dan bangun projek:
   ```bash
   npm install
   npm run build
   ```
3. Jalankan seluruh pengujian otomatis:
   ```bash
   npm test
   node bin/gurindam.js uji
   ```

## Pedoman Perubahan

- Pertahankan keaslian fonologi dan kosakata **Melayu Siak** dalam setiap fitur bahasa dan pesan galat.
- Pastikan kode di `src/core/` tetap portabel (tanpa impor `node:*`) agar dapat berjalan di peramban web maupun Node.js.
- Sertakan pengujian untuk setiap fitur baru atau perbaikan bug.
