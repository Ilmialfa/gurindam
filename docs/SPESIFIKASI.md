# Spesifikasi Bahasa Pemrograman Gurindam (v1.0.0)

**Gurindam** (`.grd`) ialah bahasa pemrograman serbaguna berlogat **Bahasa Melayu Dialek Siak (Riau, Indonesia)** yang dirancang dengan sintaks bersih, pengetikan bertahap opsional, pemrograman berorientasi objek ringan (`ghupo`), penanganan galat sebab-akibat (`campak ... mengapo ...` & `kenapo`), dukungan asinkron (`serentak`/`tunggu`), pustaka baku web & SQLite, serta kompilasi ke JavaScript ES2024.

---

## 1. Falsafah & Fonologi Melayu Siak

Nama **Gurindam** diambil daripada karya agung kesusastraan Melayu Kepulauan Riau & Riau, *Gurindam Dua Belas* oleh Raja Ali Haji, yang berstruktur dua baris **sebab dan akibat** (*syarat dan jawab*).

Seluruh kata kunci bahasa mengikuti ciri fonologis khas Melayu Siak:
1. **Pergeseran vokal akhir `/a/` terbuka menjadi `[o]`**: `apo`, `kenapo`, `mengapo`, `biso`, `ado`, `ghupo`, `selamo`, `angko`, `namo`, `sudahnyo`, `biaso`, `besa`.
2. **Realisasi konsonan `/r/` geseran velar `[ɣ]` ditulis `gh`**: `oghang` (orang), `taghuk` (taruh), `daghi` (dari), `baghu` (baru), `waghis` (waris), `dighi` (diri), `beghanti` (berhenti), `senaghai` (senarai).
3. **Leksikon percakapan Siak/Riau**: `kalau` (jika), `jikok` (jika dalam cabang `pilih`), `cakap` (ucapkan/cetak), `tengok` (lihat), `ambik` (ambil), `balek` (kembali), `betol` (benar), `tak` (tidak).

---

## 2. Struktur Leksikal

### 2.1 Pengkodean & Komentar
- Berkas sumber `.grd` wajib berkode **UTF-8**.
- Komentar sebaris: `# ...` atau `// ...`.
- Komentar multi-baris: `/* ... */`.

### 2.2 Kata Kunci Cadangan (Reserved Keywords)

| Kategori | Kata Kunci |
| :--- | :--- |
| Deklarasi | `taghuk`, `tetap`, `buat`, `balek`, `serentak`, `tunggu`, `jenis` |
| OOP (`ghupo`) | `ghupo`, `waghis`, `mula`, `dighi`, `induk`, `baghu` |
| Kontrol Alur | `kalau`, `lain`, `pilih`, `jikok`, `bawaan`, `selamo`, `untok`, `dalam`, `beghanti`, `lanjut` |
| Nilai & Logika | `betol`, `salah`, `kosong`, `dan`, `atau`, `tak` |
| Sebab-Akibat | `cubo`, `tangkap`, `sudahnyo`, `campak`, `mengapo`, `kenapo` |
| Sistem Modul | `ambik`, `daghi`, `sebagai`, `bagikan` |

### 2.3 Literal
- **Angko**: Desimal (`42`, `3.14`), pemisah garis bawah (`1_000_000`), notasi ilmiah (`1e5`), heksadesimal (`0xFF`), biner (`0b1010`).
- **Teks**: Kutip ganda `"..."`, kutip tunggal `'...'`, dan templat multi-baris berinterpolasi `` `Halo ${namo}!` ``.
- **Logika**: `betol` (`true`), `salah` (`false`).
- **Kosong**: `kosong` (`null`).

---

## 3. Tata Bahasa Formal (EBNF)

```ebnf
Program         = { Statement } EOF ;

Statement       = ImportStmt
                | ExportStmt
                | TypeAliasStmt
                | VarDecl
                | FuncDecl
                | ClassDecl
                | IfStmt
                | SwitchStmt
                | WhileStmt
                | ForInStmt
                | ReturnStmt
                | BreakStmt
                | ContinueStmt
                | TryStmt
                | ThrowStmt
                | Block
                | ExprStmt ;

ImportStmt      = "ambik" ( Identifier | "{" ImportSpec { "," ImportSpec } "}" )
                  "daghi" STRING [ ";" ] ;
ImportSpec      = Identifier [ "sebagai" Identifier ] ;

ExportStmt      = "bagikan" ( VarDecl | FuncDecl | ClassDecl | TypeAliasStmt ) ;

TypeAliasStmt   = "jenis" Identifier "=" TypeNode [ ";" ] ;

VarDecl         = ( "taghuk" | "tetap" ) Identifier [ ":" TypeNode ] [ "=" Expr ] [ ";" ] ;

FuncDecl        = [ "serentak" ] "buat" ( Identifier | "mula" ) "(" [ ParamList ] ")"
                  [ "->" TypeNode ] Block ;
ParamList       = Param { "," Param } ;
Param           = Identifier [ ":" TypeNode ] [ "=" Expr ] ;

ClassDecl       = "ghupo" Identifier [ "waghis" Identifier ] "{" { ClassMember } "}" ;
ClassMember     = VarDecl | FuncDecl ;

Block           = "{" { Statement } "}" ;

IfStmt          = "kalau" Expr Block [ "lain" ( IfStmt | Block ) ] ;
SwitchStmt      = "pilih" Expr "{" { SwitchCase } [ "bawaan" Block ] "}" ;
SwitchCase      = "jikok" Expr { "," Expr } Block ;

WhileStmt       = "selamo" Expr Block ;
ForInStmt       = "untok" Identifier [ "," Identifier ] "dalam" Expr Block ;

ReturnStmt      = "balek" [ Expr ] [ ";" ] ;
BreakStmt       = "beghanti" [ ";" ] ;
ContinueStmt    = "lanjut" [ ";" ] ;

TryStmt         = "cubo" Block [ "tangkap" [ "(" Identifier ")" ] Block ] [ "sudahnyo" Block ] ;
ThrowStmt       = "campak" Expr [ "mengapo" Expr ] [ ";" ] ;

ExprStmt        = Expr [ ";" ] ;

(* --- Sistem Tipe --- *)
TypeNode        = UnionMember { "|" UnionMember } ;
UnionMember     = PrimaryType [ "?" ] ;
PrimaryType     = Identifier [ "<" TypeNode { "," TypeNode } ">" ]
                | "(" [ TypeNode { "," TypeNode } ] ")" "->" TypeNode
                | "{" [ ObjectField { "," ObjectField } ] "}" ;
ObjectField     = Identifier [ "?" ] ":" TypeNode ;

(* --- Ekspresi (Prioritas Terendah ke Tertinggi) --- *)
Expr            = Assignment ;
Assignment      = Pipe [ ( "=" | "+=" | "-=" | "*=" | "/=" | "%=" ) Assignment ] ;
Pipe            = Nullish { "|>" Nullish } ;
Nullish         = LogicalOr { "??" LogicalOr } ;
LogicalOr       = LogicalAnd { ( "atau" | "||" ) LogicalAnd } ;
LogicalAnd      = Equality { ( "dan" | "&&" ) Equality } ;
Equality        = Comparison { ( "==" | "!=" ) Comparison } ;
Comparison      = Range { ( "<" | "<=" | ">" | ">=" ) Range } ;
Range           = Additive [ ( ".." | "..=" ) Additive ] ;
Additive        = Multiplicative { ( "+" | "-" ) Multiplicative } ;
Multiplicative  = Power { ( "*" | "/" | "%" ) Power } ;
Power           = Unary [ "**" Power ] ;
Unary           = ( "-" | "tak" | "!" | "tunggu" | "kenapo" ) Unary | Postfix ;
Postfix         = Primary { "(" [ ArgList ] ")" | "[" Expr "]" | ( "." | "?." ) IdentOrMula } ;

Primary         = NUMBER | STRING | "betol" | "salah" | "kosong" | "dighi" | "induk"
                | TemplateLiteral
                | "baghu" Identifier "(" [ ArgList ] ")"
                | LambdaExpr
                | Identifier
                | "(" Expr ")"
                | "[" [ Expr { "," Expr } ] "]"
                | "{" [ MapEntry { "," MapEntry } ] "}" ;
```

### Aturan Penjagaan Baris Baru (Newline Guards)
1. Setelah `balek`, jika token berikutnya berada di baris berbeda (`next.line > balek.line`), `balek` dianggap mengembalikan `kosong` tanpa mengonsumsi baris berikutnya.
2. Kurung `(` atau `[` pada baris baru setelah ekspresi tidak dianggap pemanggilan fungsi atau pengindeksan dari baris sebelumnya; sedangkan `.`, `?.`, dan `|>` diizinkan melintasi baris baru untuk rantai metode multi-baris.

---

## 4. Sistem Tipe Bertahap (*Gradual Typing*)

Tipe bawaan Gurindam:
- `Angko` — bilangan IEEE 754 (bulat & desimal).
- `Teks` — teks UTF-8.
- `Logika` (alias `BetolSalah`) — `betol` / `salah`.
- `Kosong` — `kosong`.
- `ApoAjo` — tipe dinamis apa saja (bawaan parameter tanpa anotasi).
- `Senaghai<T>` (alias `Dafta<T>`) — daftar berurutan.
- `Kamus<K, V>` — peta pasangan kunci-nilai (bawaan `Kamus<Teks, ApoAjo>`).
- `T?` — gula sintaks untuk `T | Kosong`.
- `(A, B) -> R` — tipe fungsi.
- `{ bidang: Tipe }` — tipe objek struktural.
- `<NamaGhupo>` — tipe kelas nominal yang menghormati pewarisan `waghis`.

Pemeriksa tipe (`TypeChecker`) memvalidasi:
- Pengubahan nilai `tetap` (`GRD-E102`),
- Simbol tak dikenal + saran jarak Levenshtein (`GRD-E101`),
- `beghanti`/`lanjut` di luar gelung (`GRD-E104`) dan `balek` di luar fungsi (`GRD-E105`),
- Kecocokan tipe variabel, parameter, nilai `balek`, operator, dan jumlah argumen (`GRD-E201`–`GRD-E205`).

---

## 5. Semantik OOP (`ghupo`)

- Kelas dideklarasikan dengan `ghupo Namo { ... }` dan mewarisi dengan `ghupo Anak waghis Induk { ... }`.
- Pembangun bernama `buat mula(...) { ... }` dan dipanggil saat `baghu Namo(...)`.
- `dighi` mengacu pada instansi saat ini; `induk.mula(...)` atau `induk.metode(...)` memanggil pembangun/metode kelas induk.

---

## 6. Semantik Sebab-Akibat (`campak ... mengapo ...` & `kenapo`)

- `campak "Pesan masalah" mengapo "Sebab rinci"` membentuk objek `Masalah` (`GurindamError`) dengan properti `.pesan`, `.mengapo`, `.baris`, `.kolom`, `.jenis`, serta metode `.jelaskan()`.
- Operator/fungsi `kenapo(masalah)` mengembalikan narasi lengkap sebab-akibat dalam Bahasa Melayu Siak.

---

## 7. Sistem Modul & Ekosistem

1. **Modul baku portabel** (berjalan di CLI & Peramban): `gurindam:matematika`, `gurindam:json`, `gurindam:waktu`, `gurindam:uji`.
2. **Modul baku Node.js**: `gurindam:web`, `gurindam:basisdata`, `gurindam:berkas`, `gurindam:kripto`, `gurindam:sistem`.
3. **Modul lokal**: `ambik { x } daghi "./pembantu.grd"`.
4. **Interop modern**: `ambik fs daghi "node:fs"` atau `ambik paket daghi "npm:namo-paket"`.

---

## 8. Katalog Kode Galat Resmi

| Kode | Nama | Makna |
| :--- | :--- | :--- |
| `GRD-E001` | Aksaro Tak Dikenali | Karakter atau token leksikal tak valid |
| `GRD-E002` | Teks Tak Ditutup | Literal teks, templat, atau komentar `/*` tak ditutup |
| `GRD-E003` | Susunan Sintaks Salah | Kesalahan tata bahasa pada parser |
| `GRD-E101` | Namo Tak Ditemui | Variabel/fungsi/ghupo belum dideklarasikan |
| `GRD-E102` | Tak Biso Mengubah Tetapan | Mengisi ulang simbol `tetap` |
| `GRD-E103` | Namo Sudah Ado | Deklarasi ganda di cakupan lokal yang samo |
| `GRD-E104` | Beghanti/Lanjut Di Luar Gelung | Dipakai di luar `selamo` atau `untok` |
| `GRD-E105` | Balek Di Luar Fungsi | Dipakai di luar `buat` atau lambda |
| `GRD-E201` | Tipe Nilai Tak Cocok | Nilai tak sepadan dengan anotasi tipe |
| `GRD-E202` | Tipe Balek Fungsi Tak Cocok | Nilai `balek` tak sesuai tipe hasil `->` |
| `GRD-E203` | Operasi Tipe Tak Sah | Operator diterapkan ke tipe yang tak cocok |
| `GRD-E204` | Jumlah Argumen Salah | Argumen pemanggilan tak cocok jumlah parameter |
| `GRD-E205` | Tipe Tak Dikenali | Anotasi tipe belum terdaftar |
| `GRD-E301` | Masalah Runtime / Campak | Kesalahan runtime atau `campak` tak tertangkap |
| `GRD-E401` | Modul Tak Ditemui | Berkas/modul `ambik` tak ditemukan |
