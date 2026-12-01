<div align="center">

<img src="./docs/assets/banner.svg" alt="Gurindam — Bahasa Pemrograman Melayu Siak" width="100%" />

<br />

[![Lisensi MIT](https://img.shields.io/badge/Lisensi-MIT-9a5f11.svg)](./LICENSE)
[![Node.js >=22.5](https://img.shields.io/badge/Node.js-%3E%3D22.5-0e3a2d.svg)](https://nodejs.org/)
[![Spesifikasi EBNF](https://img.shields.io/badge/Tata%20Bahasa-ISO%20EBNF-10201b.svg)](./grammar/gurindam.ebnf)
[![Studio Peramban](https://img.shields.io/badge/Studio%20Kompilator-GitHub%20Pages-e0a63a.svg)](https://ilmialfa.github.io/gurindam/)

</div>

---

**Gurindam (`.grd`)** adalah bahasa pemrograman serbaguna dari Indonesia yang diciptakan oleh **M. Ilmi Alfaridzi** (*Putera Asli Siak, Riau, Indonesia*) dan dirancang di atas fonologi serta kosakata **Bahasa Melayu Dialek Siak (Riau)**. Terinspirasi oleh struktur sebab-akibat *Gurindam Dua Belas* (Raja Ali Haji), Gurindam menyatukan ekspresivitas bahasa Melayu Siak dengan perkakas bahasa modern: pemeriksa tipe bertahap, penanganan galat sebab-akibat eksplisit (`campak ... mengapo` / `kenapo`), pemrograman berorientasi objek (`ghupo`), peladen HTTP + SQLite bawaan, *Language Server* (LSP), dan kompilator ke JavaScript ES2024.

---

## Pencipta & Asal-Usul

- **Pencipta & Perancang Utama**: **M. Ilmi Alfaridzi** — Putera Asli Siak, Riau, Indonesia ([GitHub @Ilmialfa](https://github.com/Ilmialfa))
- **Situs Resmi Berbahasa Gurindam (`situs_resmi/`)**: Situs profil, dokumentasi multi-halaman, kamus Melayu Siak, dan buku dukungan SQLite ditulis langsung memakai bahasa Gurindam sendiri ([`situs_resmi/peladen.grd`](./situs_resmi/peladen.grd) & [`situs_resmi/bangun_statis.grd`](./situs_resmi/bangun_statis.grd))!
  ```bash
  # Jalankan situs resmi lengkap dengan peladen web + SQLite (http://127.0.0.1:3000)
  node bin/gurindam.js situs_resmi/peladen.grd
  ```
- **Siap GitHub Pages & Vercel App**: Konfigurasi [`vercel.json`](./vercel.json) tersedia untuk deployment satu klik ke Vercel (`buildCommand: npm run build`, `outputDirectory: docs`).

---

## Ringkasan Fitur Utama

- **Sintaks Melayu Siak Autentik**: Kata kunci `taghuk`, `tetap`, `buat`, `balek`, `ghupo`, `waghis`, `mula`, `dighi`, `induk`, `baghu`, `kalau`, `lain`, `pilih`, `jikok`, `bawaan`, `selamo`, `untok ... dalam`, `beghanti`, `lanjut`, `cubo`, `tangkap`, `sudahnyo`, `campak ... mengapo`, `kenapo`, `ambik ... daghi`, `bagikan`, `serentak`, `tunggu`, `jenis`.
- **Pengetikan Bertahap Opsional**: Menulis cepat tanpa anotasi, atau mengaktifkan pemeriksaan tipe untuk `Angko`, `Teks`, `Logika`, `Kosong`, `ApoAjo`, `Senaghai<T>`, `Kamus<K, V>`, `T?`, tipe gabungan `|`, `jenis`, serta pewarisan nominal `ghupo`.
- **Sebab-Akibat Eksplisit (`kenapo` & `mengapo`)**: Setiap `Masalah` dapat mengikat sebab secara eksplisit dan diperiksa lewat `kenapo masalah`.
- **Mesin Eksekusi Ganda & Interop**: Jalankan langsung melalui interpreter asinkron atau kompilasi menjadi JavaScript ES2024 (`.mjs`) dengan `gurindam rakit`, serta impor modul `node:*` dan paket `npm:*`.
- **Pustaka Baku Lengkap Tanpa Dependensi Eksternal**: Peladen web + klien `fetch` (`gurindam:web`), SQLite bawaan (`gurindam:basisdata`), berkas, kriptografi, waktu, JSON, matematika, sistem, dan kerangka uji.
- **Ekosistem Perkakas Lengkap**: REPL interaktif, Language Server (`gurindam lsp`), inspektor `token` dan `ast`, formatter `rapikan`, runner `uji`, scaffolder `mula`, ekstensi VS Code, serta Studio Kompilator di [ilmialfa.github.io/gurindam](https://ilmialfa.github.io/gurindam/).

---

## Contoh Kode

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

    tetap genap = (1..=5).petakan(x => x * 2)
    cakap("Deret genap:", genap)
} tangkap (masalah) {
    cakap(kenapo masalah)
}
```

### Peladen Web Full-Stack + SQLite Bawaan

```gurindam
ambik { buatPeladen, loloskanHtml } daghi "gurindam:web"
ambik { bukakBasisdata } daghi "gurindam:basisdata"
ambik { uuid } daghi "gurindam:kripto"

tetap db = bukakBasisdata("portal_siak.sqlite")
db.eksekusi("CREATE TABLE IF NOT EXISTS tamu (id TEXT PRIMARY KEY, namo TEXT, pesan TEXT)")

tetap peladen = buatPeladen()

peladen.ambik("/api/tamu", (p, balas) => {
    balas.json(db.ambikSemuo("SELECT id, namo, pesan FROM tamu"))
})

peladen.kighim("/api/tamu", serentak (p, balas) => {
    tetap isi = tunggu p.isiJson()
    tetap idBaghu = uuid()
    db.jalankan("INSERT INTO tamu VALUES (?, ?, ?)", [idBaghu, isi.namo, isi.pesan])
    balas.status(201).json({ id: idBaghu, status: "tersimpan" })
})

tetap info = tunggu peladen.hidupkan(3000)
cakap(`Portal aktif di ${info.alamat}`)
```

---

## Pemasangan & Mulai Cepat

Prasyarat: **Node.js >= 22.5.0** (disarankan Node 24+ untuk `node:sqlite` bawaan).

```bash
git clone https://github.com/Ilmialfa/gurindam.git
cd gurindam
npm install
npm run build
```

Jalankan `npm link` bila ingin memanggil `gurindam` secara global, atau gunakan `node bin/gurindam.js`.

---

## Referensi Perintah CLI & Language Server

| Perintah | Deskripsi | Contoh |
| :--- | :--- | :--- |
| `gurindam` / `repl` | Masuk ke REPL interaktif multi-baris | `node bin/gurindam.js` |
| `gurindam jalankan` | Menjalankan berkas `.grd` atau `utama` di `gurindam.json` | `node bin/gurindam.js jalankan examples/01_salam_siak.grd` |
| `gurindam perikso` | Pemeriksaan sintaks & tipe statis opsional | `node bin/gurindam.js perikso examples/*.grd` |
| `gurindam rakit` | Mengompilasi `.grd` menjadi modul ES2024 (`.mjs`) | `node bin/gurindam.js rakit examples/03_oghang_oop.grd -o oghang.mjs` |
| `gurindam rapikan` | Memformat kode sumber berdasarkan AST | `node bin/gurindam.js rapikan --tulis utama.grd` |
| `gurindam uji` | Menemukan dan menjalankan seluruh `*.uji.grd` | `node bin/gurindam.js uji` |
| `gurindam mula` | Membuat projek baru (`dasar` / `web` / `api`) | `node bin/gurindam.js mula projek-siak --templat web` |
| `gurindam token` | Menampilkan aliran token leksikal | `node bin/gurindam.js token examples/01_salam_siak.grd` |
| `gurindam ast` | Menampilkan pohon sintaks abstrak (JSON AST) | `node bin/gurindam.js ast examples/01_salam_siak.grd` |
| `gurindam lsp` | Menjalankan Language Server (JSON-RPC 2.0 stdio) | `node bin/gurindam.js lsp --stdio` |
| `gurindam kenapo` | Menampilkan katalog & penjelasan kode galat `GRD-E*` | `node bin/gurindam.js kenapo GRD-E101` |

---

## Pustaka Baku (`gurindam:*`)

| Modul | Lingkungan | Ringkasan API |
| :--- | :--- | :--- |
| `gurindam:web` | Node.js | `buatPeladen`, router `.ambik`/`.kighim`/`.ubah`/`.buang`, `.statis`, `loloskanHtml`, `ambikUrl`, `kighimJson` |
| `gurindam:basisdata` | Node.js | `bukakBasisdata`, `.eksekusi`, `.jalankan`, `.ambikSatu`, `.ambikSemuo`, `.tutup` |
| `gurindam:berkas` | Node.js | `bacoTeks`, `tulihTeks`, `tambahTeks`, `bacoJson`, `tulihJson`, `adoBerkas`, `buatFolder`, `daftaBerkas` |
| `gurindam:kripto` | Node.js | `sha256`, `hmacSha256`, `uuid`, `tokenAcak` |
| `gurindam:sistem` | Node.js | `argumen`, `lingkungan`, `semuoLingkungan`, `infoSistem`, `tanyo`, `jalankanPerintah`, `kelua` |
| `gurindam:matematika` | Portabel | `PI`, `E`, `akar`, `pangkat`, `bulat`, `lantai`, `langit`, `mutlak`, `sin`, `cos`, `tan`, `acakBulat`, `jepit` |
| `gurindam:json` | Portabel | `urai`, `jadikanTeks` |
| `gurindam:waktu` | Portabel | `sekarang`, `isoSekarang`, `formatTanggal`, `tungguSebenta`, `ukurMs` |
| `gurindam:uji` | Portabel | `kelompok`, `uji`, `samokan`, `takSamo`, `pastikanBetol`, `pastikanGagal` |

---

## Struktur Repositori

```text
src/
├── core/        # Inti bahasa portabel (Node.js & Peramban): Lexer, Parser, Checker, Formatter, Interpreter, Transpiler ES2024
├── node/        # Pustaka baku sistem & web: web, basisdata (SQLite), berkas, kripto, sistem, module-loader
├── cli/         # Antarmuka CLI, REPL, scaffolder projek, serta Language Server (lsp.ts)
└── browser/     # Mesin studio peramban (eksekusi, penyorot sintaks leksikal, inspektor AST)
grammar/         # Tata bahasa formal ISO-14977 (gurindam.ebnf)
benchmarks/      # Tolok ukur kinerja (tolok_ukur.grd)
docs/            # Dokumentasi formal, kamus Melayu Siak, & Situs Studio GitHub Pages (docs/index.html)
editors/         # Ekstensi VS Code / Cursor / Antigravity untuk berkas .grd
examples/        # 8 program contoh siap jalan (termasuk portal web SQLite & berkas uji)
scripts/         # Skrip build & templat GitHub Actions CI (scripts/workflows/ci.yml)
tests/           # Rangkaian pengujian otomatis (`npm test`)
```

---

## Dokumentasi & Tolok Ukur

- [Spesifikasi Bahasa Resmi](./docs/SPESIFIKASI.md) dan [Tata Bahasa EBNF Mandiri](./grammar/gurindam.ebnf)
- [Panduan Belajar Gurindam](./docs/PANDUAN_BELAJAR.md)
- [Referensi Pustaka Baku](./docs/PUSTAKA_BAKU.md)
- [Panduan Membuat Website & Integrasi Sistem Modern](./docs/MEMBUAT_WEBSITE.md)
- [Kamus Pemrograman Melayu Siak](./docs/KAMUS_MELAYU_SIAK.md)
- [Tolok Ukur Kinerja](./benchmarks/tolok_ukur.grd) (`node bin/gurindam.js benchmarks/tolok_ukur.grd`)
- [Ekstensi VS Code (`.grd`)](./editors/vscode-gurindam/README.md)

---

## Lisensi

Dirilis di bawah [Lisensi MIT](./LICENSE).
