<div align="center">

# GURINDAM (`.grd`)

**Bahasa Pemrograman Modern Asli Indonesia Berlogat Melayu Siak (Riau)**

[![Lisensi MIT](https://img.shields.io/badge/Lisensi-MIT-amber.svg)](./LICENSE)
[![Node.js >=22.5](https://img.shields.io/badge/Node.js-%3E%3D22.5-emerald.svg)](https://nodejs.org/)
[![Arena Cubo](https://img.shields.io/badge/Arena%20Cubo-GitHub%20Pages-fbbf24.svg)](https://ilmialfa.github.io/gurindam/)

*Terinspirasi dari Gurindam Dua Belas (Raja Ali Haji) dan kekayaan dialek Melayu Siak, Riau.*

</div>

---

## Mengapo Gurindam?

**Gurindam** bukan sekadar alih kata kunci, melainkan bahasa pemrograman utuh yang memadukan keaslian **Bahasa Melayu Dialek Siak** (`oghang`, `kenapo`, `mengapo`, `kalau`, `taghuk`, `ghupo`, `daghi`, `baghu`, `cakap`) dengan rancangan bahasa modern:

- **Pengetikan Bertahap Opsional (*Gradual Typing*)**: Mulai menulis cepat tanpa anotasi, lalu tambahkan tipe tegas (`Angko`, `Teks`, `Logika`, `Senaghai<T>`, `Kamus<K, V>`, `T?`, `jenis`, tipe struktural & fungsi) kapan saja.
- **Penanganan Masalah Sebab-Akibat**: Terinspirasi pasangan baris Gurindam (*syarat & jawab*), gunakan `campak "Pesan" mengapo "Sebab"` dan periksa dengan `kenapo`.
- **OOP Ringan Melayu Siak**: Deklarasi kelas dengan `ghupo`, pewarisan `waghis`, pembangun `mula`, `dighi`, `induk`, dan `baghu`.
- **Asinkron & Pipa Fungsional**: `serentak` / `tunggu` untuk pemrograman asinkron dan `|>` untuk menyusun alur transformasi data yang bersih.
- **Full-Stack Web & SQLite Bawaan**: Buat peladen web HTTP, router dinamis, berkas statis, klien `fetch`, dan basisdata SQLite tanpa dependensi pihak ketiga.
- **Mesin Ganda + Interop Modern**: Jalankan langsung lewat interpreter atau kompilasi menjadi JavaScript **ES2024 (`.mjs`)** lewat `gurindam rakit`, serta impor modul `node:*` / `npm:*`.
- **Arena Cubo Interaktif di Peramban**: Jalankan kode Gurindam langsung di web tanpa instalasi di [`docs/index.html`](./docs/index.html) / [GitHub Pages](https://ilmialfa.github.io/gurindam/).

---

## Contoh Singkat

```gurindam
ghupo Oghang {
    taghuk namo: Teks
    taghuk asal: Teks

    buat mula(namo: Teks, asal: Teks) {
        dighi.namo = namo
        dighi.asal = asal
    }

    buat sapa() -> Teks {
        balek `Assalamu'alaikum, ambo ${dighi.namo} daghi ${dighi.asal}!`
    }
}

cubo {
    tetap awang = baghu Oghang("Awang", "Siak Sri Indrapura")
    cakap(awang.sapa())

    tetap angko = (1..=5).petakan(x => x * 2)
    cakap("Deret genap:", angko)
} tangkap (masalah) {
    cakap(kenapo masalah)
}
```

### Peladen Web + SQLite dalam Satu Berkas

```gurindam
ambik { buatPeladen, loloskanHtml } daghi "gurindam:web"
ambik { bukakBasisdata } daghi "gurindam:basisdata"

tetap db = bukakBasisdata(":memory:")
db.eksekusi("CREATE TABLE tamu (id INTEGER PRIMARY KEY, namo TEXT, pesan TEXT)")
db.jalankan("INSERT INTO tamu (namo, pesan) VALUES (?, ?)", ["Ilmi", "Salam daghi Riau!"])

tetap peladen = buatPeladen()
peladen.ambik("/api/tamu", (p, balas) => {
    balas.json(db.ambikSemuo("SELECT * FROM tamu"))
})

tetap info = tunggu peladen.hidupkan(3000)
cakap(`Portal aktif di ${info.alamat}`)
```

---

## Pemasangan & Penggunaan Cepat

Prasyarat: **Node.js >= 22.5.0** (disarankan Node 24+ untuk dukungan `node:sqlite` bawaan).

```bash
git clone https://github.com/Ilmialfa/gurindam.git
cd gurindam
npm install
npm run build
```

Jalankan perintah CLI lewat `node bin/gurindam.js` (atau pasang secara global dengan `npm link` agar perintah `gurindam` tersedia di mana saja):

```bash
# Masuk ke REPL interaktif
node bin/gurindam.js

# Jalankan berkas .grd
node bin/gurindam.js examples/01_salam_siak.grd

# Jalankan portal web + SQLite dalam mode swa-uji
node bin/gurindam.js examples/06_website_portal_siak.grd -- --uji-sekali

# Perikso sintaks dan tipe data
node bin/gurindam.js perikso examples/03_oghang_oop.grd

# Kompilasi .grd menjadi ES2024 JavaScript (.mjs)
node bin/gurindam.js rakit examples/03_oghang_oop.grd -o oghang.mjs
node oghang.mjs

# Rapikan kode sumber
node bin/gurindam.js rapikan examples/01_salam_siak.grd

# Jalankan seluruh swa-uji (*.uji.grd)
node bin/gurindam.js uji

# Buat projek baghu (templat: dasar | web | api)
node bin/gurindam.js mula projek-siak --templat web

# Penjelasan kode galat
node bin/gurindam.js kenapo GRD-E101
```

---

## Arsitektur Proyek

```text
src/
├── core/       # 100% portabel (berjalan di Node.js & Peramban Web)
│               # Lexer, Parser, TypeChecker, Formatter, Interpreter, Transpiler ES2024
├── node/       # Pustaka baku sistem: web, basisdata (SQLite), berkas, kripto, sistem
├── cli/        # Antarmuka baris perintah, REPL, scaffolder projek
└── browser/    # Bundel mesin peramban untuk website playground
editors/        # Ekstensi VS Code / Cursor / Antigravity (.grd)
examples/       # 8 program contoh siap jalan
docs/           # Spesifikasi formal EBNF, panduan, kamus, & Situs Playground GitHub Pages
scripts/        # Skrip build & templat GitHub Actions CI (`scripts/workflows/ci.yml`)
tests/          # Rangkaian pengujian otomatis (`npm test`)
```

---

## Dokumentasi Lengkap

- [Spesifikasi Bahasa & Tata Bahasa EBNF](./docs/SPESIFIKASI.md)
- [Panduan Belajar Gurindam](./docs/PANDUAN_BELAJAR.md)
- [Referensi Pustaka Baku (`gurindam:*`)](./docs/PUSTAKA_BAKU.md)
- [Membuat Website, SQLite & Integrasi Sistem Modern](./docs/MEMBUAT_WEBSITE.md)
- [Kamus Melayu Siak — Indonesia — Inggris](./docs/KAMUS_MELAYU_SIAK.md)
- [Ekstensi VS Code (`.grd`)](./editors/vscode-gurindam/README.md)

---

## Lisensi

Dirilis di bawah [Lisensi MIT](./LICENSE). Dibuat di Indonesia dengan semangat memajukan bahasa daerah Melayu Riau ke panggung rekayasa perangkat lunak modern.
