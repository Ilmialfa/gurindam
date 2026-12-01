export type DiagnosticSeverity = "galat" | "pelingat";

export interface Diagnostic {
  code: string;
  severity: DiagnosticSeverity;
  message: string;
  mengapo?: string;
  saran?: string;
  file?: string;
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
}

export interface ErrorCatalogEntry {
  code: string;
  judul: string;
  ringkas: string;
  sebab: string;
  contohSalah: string;
  contohBetol: string;
}

export const ERROR_CATALOG: Record<string, ErrorCatalogEntry> = {
  "GRD-E001": {
    code: "GRD-E001",
    judul: "Aksaro Tak Dikenali",
    ringkas: "Terdapat karakter atau simbol yang tidak termasuk dalam tata bahasa Gurindam.",
    sebab: "Biasonyo tajadi kerna salah ketik simbol asing atau tanda kutip yang tak ditutup.",
    contohSalah: "taghuk x = @10",
    contohBetol: "taghuk x = 10",
  },
  "GRD-E002": {
    code: "GRD-E002",
    judul: "Teks Tak Ditutup",
    ringkas: "Literal teks atau templat `` `...` `` dibuka tapi tak ditutup sampai akhir baris/berkas.",
    sebab: "Lupa meletakkan tanda kutip penutup \" atau ' atau `.",
    contohSalah: 'cakap("Halo Siak)',
    contohBetol: 'cakap("Halo Siak")',
  },
  "GRD-E003": {
    code: "GRD-E003",
    judul: "Susunan Sintaks Salah",
    ringkas: "Parser menjumpai token yang tak sesuai dengan aturan tata bahasa Gurindam.",
    sebab: "Biso jadi kurung `{ }`, `( )`, atau `[ ]` tak lengkap, atau urutan kata kunci tertukar.",
    contohSalah: "kalau x > 5 cakap(x)",
    contohBetol: "kalau x > 5 { cakap(x) }",
  },
  "GRD-E101": {
    code: "GRD-E101",
    judul: "Namo Tak Ditemui",
    ringkas: "Variabel, fungsi, atau ghupo dipakai sebelum dideklarasikan.",
    sebab: "Lupa mendeklarasikan dengan `taghuk` / `tetap` / `buat`, atau salah eja namo (misal Melayu baku `orang` alih-alih `oghang`).",
    contohSalah: "cakap(namoPelaja)",
    contohBetol: 'tetap namoPelaja = "Awang"\ncakap(namoPelaja)',
  },
  "GRD-E102": {
    code: "GRD-E102",
    judul: "Tak Biso Mengubah Tetapan",
    ringkas: "Mencoba mengisi ulang nilai pada simbol `tetap`.",
    sebab: "Deklarasi `tetap` bersifat malar (konstan) dan tak dapat diubah nilainyo.",
    contohSalah: "tetap PI = 3.14\nPI = 3.1415",
    contohBetol: "taghuk r = 7\nr = 14",
  },
  "GRD-E103": {
    code: "GRD-E103",
    judul: "Namo Sudah Ado",
    ringkas: "Variabel atau fungsi dengan namo yang samo dideklarasikan ulang di cakupan yang samo.",
    sebab: "Menggunakan `taghuk`/`tetap`/`buat`/`ghupo` duo kali untok namo yang samo di blok yang samo.",
    contohSalah: "taghuk x = 1\ntaghuk x = 2",
    contohBetol: "taghuk x = 1\nx = 2",
  },
  "GRD-E104": {
    code: "GRD-E104",
    judul: "Beghanti/Lanjut Di Luar Gelung",
    ringkas: "Kata kunci `beghanti` atau `lanjut` dipakai di luar perulangan `selamo` / `untok`.",
    sebab: "Perintah memutus atau melompati iterasi hanya sah di dalam tubuh gelung.",
    contohSalah: "buat uji() { beghanti }",
    contohBetol: "untok i dalam 1..=5 {\n    kalau i == 3 { beghanti }\n}",
  },
  "GRD-E105": {
    code: "GRD-E105",
    judul: "Balek Di Luar Fungsi",
    ringkas: "Pernyataan `balek` hanya boleh berada di dalam tubuh `buat` atau lambda.",
    sebab: "Menulis `balek` di tingkat teratas program tanpa fungsi pembungkus.",
    contohSalah: "balek 42",
    contohBetol: "buat jawab() -> Angko { balek 42 }",
  },
  "GRD-E201": {
    code: "GRD-E201",
    judul: "Tipe Nilai Tak Cocok",
    ringkas: "Nilai yang diberikan tak sepadan dengan anotasi tipe yang diharapkan.",
    sebab: "Misal memasukkan `Teks` ke variabel atau parameter bertipe `Angko`.",
    contohSalah: 'taghuk umugh: Angko = "duo puluh"',
    contohBetol: "taghuk umugh: Angko = 20",
  },
  "GRD-E202": {
    code: "GRD-E202",
    judul: "Tipe Balek Fungsi Tak Cocok",
    ringkas: "Nilai yang dikembalikan oleh `balek` tak cocok dengan tipe hasil fungsi `-> Tipe`.",
    sebab: "Fungsi berjanji mengembalikan suatu tipe, tapi `balek` mengembalikan tipe lain.",
    contohSalah: 'buat ukur() -> Angko { balek "panjang" }',
    contohBetol: "buat ukur() -> Angko { balek 10 }",
  },
  "GRD-E203": {
    code: "GRD-E203",
    judul: "Operasi Tipe Tak Sah",
    ringkas: "Operator dipakai pada tipe yang tak mendukung operasi tersebut.",
    sebab: "Misal mengalikan `Teks * Logika` atau membandingkan `Logika < Angko`.",
    contohSalah: 'taghuk x = "a" - 5',
    contohBetol: "taghuk x = 10 - 5",
  },
  "GRD-E204": {
    code: "GRD-E204",
    judul: "Jumlah Argumen Salah",
    ringkas: "Pemanggilan fungsi atau pembangun `baghu` menerima jumlah argumen yang tak sesuai.",
    sebab: "Terlalu sedikit atau terlalu banyak argumen dibanding parameter wajib.",
    contohSalah: "buat tambah(a: Angko, b: Angko) { balek a + b }\ntambah(1)",
    contohBetol: "tambah(1, 2)",
  },
  "GRD-E205": {
    code: "GRD-E205",
    judul: "Tipe Tak Dikenali",
    ringkas: "Anotasi tipe merujuk pada namo tipe atau `ghupo` yang belum dikenal.",
    sebab: "Salah tulis namo tipe bawaan (`Angko`, `Teks`, `Logika`, `Kosong`, `Senaghai`, `Kamus`) atau `jenis`/`ghupo`.",
    contohSalah: "taghuk x: String = \"halo\"",
    contohBetol: "taghuk x: Teks = \"halo\"",
  },
  "GRD-E301": {
    code: "GRD-E301",
    judul: "Masalah Runtime / Campak",
    ringkas: "Terjadi kesalahan saat program berjalan atau `campak` dilempar tanpa ditangkap.",
    sebab: "Pembagian nol, akses properti pada `kosong`, atau `campak ... mengapo ...` tak ditangani `cubo/tangkap`.",
    contohSalah: 'campak "Gagal bayar" mengapo "Saldo kurang"',
    contohBetol: 'cubo {\n    campak "Gagal bayar" mengapo "Saldo kurang"\n} tangkap (e) {\n    cakap(kenapo e)\n}',
  },
  "GRD-E401": {
    code: "GRD-E401",
    judul: "Modul Tak Ditemui",
    ringkas: "Berkas atau modul yang di-`ambik` tak ditemukan.",
    sebab: "Jalur berkas relatif salah atau namo modul `gurindam:*` tidak tepat.",
    contohSalah: 'ambik x daghi "gurindam:tidak_ado"',
    contohBetol: 'ambik { akar } daghi "gurindam:matematika"',
  },
};

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function suggestClosest(target: string, candidates: Iterable<string>): string | undefined {
  let best: string | undefined;
  let bestDist = 3; // <= 2
  for (const cand of candidates) {
    const d = levenshtein(target.toLowerCase(), cand.toLowerCase());
    if (d < bestDist && cand !== target) {
      bestDist = d;
      best = cand;
    }
  }
  return best;
}

export function formatDiagnostic(diag: Diagnostic, source?: string): string {
  const label = diag.severity === "galat" ? "GALAT" : "PELINGAT";
  const loc = `${diag.file ?? "<kode>"}:${diag.line}:${diag.column}`;
  const lines: string[] = [];
  lines.push(`[${diag.code}] ${label} di ${loc}: ${diag.message}`);

  if (source !== undefined && diag.line > 0) {
    const srcLines = source.split(/\r?\n/);
    const lineText = srcLines[diag.line - 1];
    if (lineText !== undefined) {
      const lineNum = String(diag.line);
      const pad = " ".repeat(lineNum.length);
      const caretOffset = Math.max(0, diag.column - 1);
      const spanLen = Math.max(1, (diag.endColumn ?? diag.column + 1) - diag.column);
      lines.push(`  ${pad} |`);
      lines.push(`  ${lineNum} | ${lineText}`);
      lines.push(`  ${pad} | ${" ".repeat(caretOffset)}${"^".repeat(spanLen)}`);
    }
  }

  if (diag.mengapo) {
    lines.push(`  Mengapo: ${diag.mengapo}`);
  }
  if (diag.saran) {
    lines.push(`  Saran  : ${diag.saran}`);
  }
  return lines.join("\n");
}
