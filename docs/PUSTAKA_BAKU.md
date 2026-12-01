# Referensi Pustaka Baku Gurindam (`gurindam:*`)

## 1. Fungsi & Metode Bawaan Global

- `cakap(...arg)` — mencetak nilai ke keluaran standar.
- `tengok(nilai)` — mencetak representasi debug dan mengembalikan nilai tersebut.
- `kenapo(nilai)` — menghasilkan penjelasan sebab-akibat Melayu Siak.
- `pastikan(kondisi, mengapo?)` — melempar `Masalah` jika kondisi salah.
- `jenis_daghi(nilai)`, `ke_angko(v)`, `ke_teks(v)`, `ke_logika(v)`, `panjang(v)`, `rentang(awal, akhir, langkah?)`.

### Metode `Teks`
`.panjang`, `.besa()`, `.kecik()`, `.rapikan()`, `.belah(pemisah)`, `.ganti(lamo, baghu)`, `.potong(awal, akhir?)`, `.ado(sub)`, `.mulo_dengan(awalan)`, `.akhir_dengan(akhiran)`, `.ulang(n)`, `.indeks(sub)`.

### Metode `Senaghai`
`.panjang`, `.tambah(x)`, `.ambik_ujung()`, `.tambah_depan(x)`, `.ambik_depan()`, `.petakan(fn)`, `.saring(fn)`, `.lipat(fn, awal?)`, `.cari(fn)`, `.setiap(fn)`, `.ado_yang(fn)`, `.semuo(fn)`, `.ado(x)`, `.gabung(pemisah?)`, `.balikkan()`, `.urutkan(fn?)`, `.iris(awal, akhir?)`, `.ratakan()`.

### Metode `Kamus`
`.panjang`, `.kunci()`, `.isi()`, `.pasangan()`, `.ado(kunci)`, `.ambik(kunci, bawaan?)`, `.buang(kunci)`, `.gabung(kamusLain)`.

---

## 2. Modul Portabel (CLI & Peramban)

### `gurindam:matematika`
`PI`, `E`, `akar`, `pangkat`, `bulat`, `lantai`, `langit`, `mutlak`, `sin`, `cos`, `tan`, `log`, `maks`, `min`, `acak`, `acakBulat(min, maks)`, `jepit(nilai, min, maks)`.

### `gurindam:json`
- `urai(teksJson)` -> nilai Gurindam.
- `jadikanTeks(nilai, rapi?)` -> teks JSON.

### `gurindam:waktu`
`sekarang()`, `isoSekarang()`, `formatTanggal(ms?)`, `tungguSebenta(ms)` (asinkron), `ukurMs(fn)` (asinkron).

### `gurindam:uji`
`kelompok(judul, fn)`, `uji(judul, fn)`, `samokan(aktual, harapan, mengapo?)`, `takSamo(a, b)`, `pastikanBetol(x, mengapo?)`, `pastikanGagal(fn, mengapo?)`.

---

## 3. Modul Sistem & Web (CLI / Node.js)

### `gurindam:web`
- `buatPeladen()`: objek router dengan `.ambik(jalur, fn)`, `.kighim(jalur, fn)`, `.ubah(jalur, fn)`, `.buang(jalur, fn)`, `.semuo(jalur, fn)`, `.pakai(mw)`, `.statis(awalan, folder)`, dan `.hidupkan(port, panggilBalik?)`.
- `loloskanHtml(teks)`: pengaman XSS HTML.
- `ambikUrl(url, opsi?)` & `kighimJson(url, data, kepalo?)`: klien HTTP asinkron berbasis `fetch`.

### `gurindam:basisdata`
- `bukakBasisdata(jalur?)` -> basisdata SQLite (`":memory:"` bawaan):
  - `.eksekusi(sql)` — menjalankan DDL/skrip SQL.
  - `.jalankan(sql, params?)` -> `{ perubahan, idTerakhir }`.
  - `.ambikSatu(sql, params?)` -> `Kamus | kosong`.
  - `.ambikSemuo(sql, params?)` -> `Senaghai<Kamus>`.
  - `.tutup()`.

### `gurindam:berkas`
`bacoTeks`, `tulihTeks`, `tambahTeks`, `bacoJson`, `tulihJson`, `adoBerkas`, `buatFolder`, `daftaBerkas`, `buangBerkas`, `gabungJalur`.

### `gurindam:kripto`
`sha256(teks)`, `hmacSha256(kunci, teks)`, `uuid()`, `tokenAcak(panjangByte?)`.

### `gurindam:sistem`
`argumen`, `lingkungan(kunci, bawaan?)`, `semuoLingkungan()`, `infoSistem()`, `kelua(kode?)`, `tanyo(pesan)` (asinkron), `jalankanPerintah(cmd)`.
