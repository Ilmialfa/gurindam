import { PLAYGROUND_EXAMPLES } from "./examples.js";
import {
  inspeksiKompilator,
  jalankanDiPeramban,
  periksoKode,
  rakitKeJs,
  rapikanKode,
  sorotSintaks,
} from "./gurindam-browser.js";

const SHOWCASE_SNIPPETS = {
  oop: `ghupo Oghang {
    taghuk namo: Teks
    taghuk asal: Teks

    buat mula(namo: Teks, asal: Teks) {
        dighi.namo = namo
        dighi.asal = asal
    }

    buat sapa() -> Teks {
        balek \`Assalamu'alaikum, \${dighi.namo} daghi \${dighi.asal}!\`
    }
}

ghupo Pengembang waghis Oghang {
    taghuk fokus: Teks
    buat mula(namo: Teks, asal: Teks, fokus: Teks) {
        induk.mula(namo, asal)
        dighi.fokus = fokus
    }
    buat sapa() -> Teks {
        balek \`\${induk.sapa()} Fokus: \${dighi.fokus}.\`
    }
}

tetap ilmi = baghu Pengembang("Ilmi", "Siak, Riau", "Kompilator & Web")
cakap(ilmi.sapa())`,

  web: `ambik { buatPeladen, loloskanHtml } daghi "gurindam:web"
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
cakap(\`Peladen aktif di \${info.alamat}\`)`,

  sebab: `buat tarikDana(baki: Angko, jumlah: Angko) -> Angko {
    kalau jumlah <= 0 {
        campak "Jumlah tak sah" mengapo "Nilai penarikan mesti lebih daghi nol"
    }
    kalau jumlah > baki {
        campak "Baki tak cukup" mengapo \`Baki hanya \${baki}, diminta \${jumlah}\`
    }
    balek baki - jumlah
}

cubo {
    taghuk baki = tarikDana(500_000, 125_000)
    cakap("Baki tinggal:", baki)
    baki = tarikDana(baki, 900_000)
} tangkap (masalah) {
    cakap(kenapo masalah)
} sudahnyo {
    cakap("Pemeriksaan selesai.")
}`,

  pipa: `ambik { tungguSebenta } daghi "gurindam:waktu"

buat ganda(sen: Senaghai<Angko>) { balek sen.petakan(n => n * 2) }
buat saringBesa(sen: Senaghai<Angko>) { balek sen.saring(n => n >= 10) }
buat jumlah(sen: Senaghai<Angko>) -> Angko { balek sen.lipat((a, b) => a + b, 0) }

serentak buat hitung() {
    tunggu tungguSebenta(10)
    tetap hasil = (1..=8) |> ganda |> saringBesa |> jumlah
    cakap("Hasil pipa asinkron:", hasil)
}

tunggu hitung()`,
};

const STDLIB_MODULES = [
  {
    id: "gurindam:web",
    judul: "Peladen HTTP, Router, Statis & Klien Fetch",
    env: "Node.js CLI",
    ringkas: "Membangun aplikasi web SSR HTML, REST API dengan parameter rute, middleware, berkas statis, serta panggilan API eksternal asinkron.",
    simbol: ["buatPeladen()", ".ambik()", ".kighim()", ".ubah()", ".buang()", ".pakai()", ".statis()", ".hidupkan()", "loloskanHtml()", "ambikUrl()", "kighimJson()"],
    contoh: `ambik { buatPeladen, loloskanHtml } daghi "gurindam:web"

tetap peladen = buatPeladen()
peladen.ambik("/salam/:namo", (p, balas) => {
    balas.html(\`<h1>Assalamu'alaikum, \${loloskanHtml(p.param.namo)}</h1>\`)
})
tetap info = tunggu peladen.hidupkan(3000)
cakap(info.alamat)`,
  },
  {
    id: "gurindam:basisdata",
    judul: "Basisdata SQLite Bawaan",
    env: "Node.js CLI",
    ringkas: "Membungkus mesin SQLite bawaan Node.js sehingga kueri DDL/DML mengembalikan Senaghai dan Kamus Gurindam secara langsung.",
    simbol: ["bukakBasisdata(jalur)", ".eksekusi(sql)", ".jalankan(sql, params)", ".ambikSatu(sql, params)", ".ambikSemuo(sql, params)", ".tutup()"],
    contoh: `ambik { bukakBasisdata } daghi "gurindam:basisdata"

tetap db = bukakBasisdata(":memory:")
db.eksekusi("CREATE TABLE kota (namo TEXT, negeri TEXT)")
db.jalankan("INSERT INTO kota VALUES (?, ?)", ["Siak", "Riau"])
cakap(db.ambikSemuo("SELECT * FROM kota"))`,
  },
  {
    id: "gurindam:matematika",
    judul: "Matematika & Acak",
    env: "Portabel (CLI + Peramban)",
    ringkas: "Konstanta matematis serta fungsi akar, trigonometri, pembulatan, batas jepit, dan bilangan acak.",
    simbol: ["PI", "E", "akar()", "pangkat()", "bulat()", "lantai()", "langit()", "mutlak()", "sin()", "cos()", "tan()", "log()", "maks()", "min()", "acak()", "acakBulat()", "jepit()"],
    contoh: `ambik { PI, bulat, akar, acakBulat } daghi "gurindam:matematika"

cakap("Luas:", bulat(PI * 7 * 7))
cakap("Akar 144:", akar(144))
cakap("Undian 1..10:", acakBulat(1, 10))`,
  },
  {
    id: "gurindam:berkas",
    judul: "Sistem Berkas & Direktori",
    env: "Node.js CLI",
    ringkas: "Membaca, menulis, menambah teks maupun JSON, memeriksa keberadaan berkas, serta mengelola folder.",
    simbol: ["bacoTeks()", "tulihTeks()", "tambahTeks()", "bacoJson()", "tulihJson()", "adoBerkas()", "buatFolder()", "daftaBerkas()", "buangBerkas()", "gabungJalur()"],
    contoh: `ambik { tulihJson, bacoJson } daghi "gurindam:berkas"

tulihJson("data/profil.json", { namo: "Awang", asal: "Siak" }, betol)
tetap isi = bacoJson("data/profil.json")
cakap(isi.namo)`,
  },
  {
    id: "gurindam:kripto",
    judul: "Kriptografi & Pengenal Unik",
    env: "Node.js CLI",
    ringkas: "Menghasilkan ringkasan SHA-256, tanda tangan HMAC-SHA256, UUID v4, dan token acak kriptografis.",
    simbol: ["sha256(teks)", "hmacSha256(kunci, teks)", "uuid()", "tokenAcak(byte?)"],
    contoh: `ambik { sha256, uuid, tokenAcak } daghi "gurindam:kripto"

cakap("UUID :", uuid())
cakap("Hash :", sha256("gurindam-siak"))
cakap("Token:", tokenAcak(16))`,
  },
  {
    id: "gurindam:waktu",
    judul: "Waktu, Jeda Asinkron & Tolok Ukur",
    env: "Portabel (CLI + Peramban)",
    ringkas: "Membaca stempel waktu milidetik, format ISO-8601, jeda asinkron dengan tungguSebenta, serta pengukur durasi presisi tinggi.",
    simbol: ["sekarang()", "isoSekarang()", "formatTanggal()", "tungguSebenta(ms)", "ukurMs(fn)"],
    contoh: `ambik { isoSekarang, tungguSebenta, ukurMs } daghi "gurindam:waktu"

tetap ms = tunggu ukurMs(serentak () => {
    tunggu tungguSebenta(25)
})
cakap(isoSekarang(), "selesai dalam", ms, "ms")`,
  },
  {
    id: "gurindam:json",
    judul: "Penguraian & Serialisasi JSON",
    env: "Portabel (CLI + Peramban)",
    ringkas: "Mengubah teks JSON menjadi nilai Kamus/Senaghai atau menserialisasi data Gurindam dengan opsi perapian.",
    simbol: ["urai(teks)", "jadikanTeks(nilai, rapi?)"],
    contoh: `ambik { jadikanTeks, urai } daghi "gurindam:json"

tetap teks = jadikanTeks({ daerah: "Siak", tahun: 2026 }, betol)
cakap(teks)
cakap(urai(teks).daerah)`,
  },
  {
    id: "gurindam:sistem",
    judul: "Argumen, Lingkungan & Interaksi Terminal",
    env: "Node.js CLI",
    ringkas: "Mengakses argumen CLI, variabel lingkungan, informasi perangkat keras/OS, input terminal interaktif, dan perintah shell.",
    simbol: ["argumen", "lingkungan()", "semuoLingkungan()", "infoSistem()", "tanyo()", "jalankanPerintah()", "kelua()"],
    contoh: `ambik { infoSistem, argumen } daghi "gurindam:sistem"

tetap info = infoSistem()
cakap("Platform:", info.sistemOperasi, "| Node:", info.nodeVersi)
cakap("Argumen :", argumen)`,
  },
  {
    id: "gurindam:uji",
    judul: "Kerangka Uji Mandiri",
    env: "Portabel (CLI + Peramban)",
    ringkas: "Menulis berkas *.uji.grd terstruktur dengan kelompok, uji, perbandingan dalam, dan pengujian kegagalan sebab-akibat.",
    simbol: ["kelompok(judul, fn)", "uji(judul, fn)", "samokan(a, b)", "takSamo(a, b)", "pastikanBetol(x)", "pastikanGagal(fn)"],
    contoh: `ambik { kelompok, uji, samokan, pastikanGagal } daghi "gurindam:uji"

kelompok("Dasar", () => {
    uji("penjumlahan", () => { samokan(2 + 3, 5) })
    uji("tangkap galat", () => {
        pastikanGagal(() => { campak "Gagal" mengapo "Uji" })
    })
})`,
  },
];

const KEYWORD_CATALOG = [
  ["taghuk", "Deklarasi", "taruh", "let", "Variabel yang nilainyo boleh diubah"],
  ["tetap", "Deklarasi", "tetap", "const", "Tetapan malar yang tak boleh diisi ulang"],
  ["buat", "Deklarasi", "buat", "function", "Deklarasi fungsi, metode, atau fungsi anonim"],
  ["balek", "Kontrol", "kembali / balik", "return", "Mengembalikan nilai dari fungsi"],
  ["jenis", "Tipe", "jenis", "type", "Membuat alias tipe data terstruktur"],
  ["ghupo", "OOP", "rupa", "class", "Mendeklarasikan kelas / cetak biru objek"],
  ["waghis", "OOP", "waris", "extends", "Pewarisan antar ghupo"],
  ["mula", "OOP", "mula", "constructor", "Pembangun instansi di dalam ghupo"],
  ["dighi", "OOP", "diri", "this / self", "Merujuk ke instansi saat ini"],
  ["induk", "OOP", "induk", "super", "Merujuk ke ghupo induk"],
  ["baghu", "OOP", "baru", "new", "Membuat objek baru dari ghupo"],
  ["kalau", "Kontrol", "kalau / jika", "if", "Percabangan syarat"],
  ["lain", "Kontrol", "lain", "else", "Cabang alternatif bila syarat tak terpenuhi"],
  ["pilih", "Kontrol", "pilih", "switch", "Pencocokan nilai multi-cabang"],
  ["jikok", "Kontrol", "jika", "case", "Nilai cabang di dalam blok pilih"],
  ["bawaan", "Kontrol", "bawaan", "default", "Cabang baku dalam pilih"],
  ["selamo", "Gelung", "selama", "while", "Perulangan selama kondisi betol"],
  ["untok ... dalam", "Gelung", "untuk ... dalam", "for ... of", "Iterasi Senaghai, Kamus, Teks, atau rentang"],
  ["beghanti", "Gelung", "berhenti", "break", "Menghentikan perulangan lebih awal"],
  ["lanjut", "Gelung", "lanjut", "continue", "Melompat ke iterasi berikutnya"],
  ["betol / salah", "Nilai", "benar / salah", "true / false", "Literal Logika"],
  ["kosong", "Nilai", "kosong", "null", "Literal nilai hampa"],
  ["dan / atau / tak", "Logika", "dan / atau / tidak", "&& / || / !", "Operator logika berbahasa Melayu Siak"],
  ["cubo", "Masalah", "coba", "try", "Blok percobaan kode yang berpotensi gagal"],
  ["tangkap", "Masalah", "tangkap", "catch", "Menangkap objek Masalah"],
  ["sudahnyo", "Masalah", "akhirnya", "finally", "Blok penutup yang selalu dijalankan"],
  ["campak ... mengapo", "Masalah", "lempar ... mengapa", "throw + reason", "Melempar masalah dengan alasan sebab eksplisit"],
  ["kenapo", "Masalah", "kenapa", "inspect error", "Menjelaskan sebab-akibat Masalah dalam narasi Siak"],
  ["serentak", "Asinkron", "serentak", "async", "Menandai fungsi asinkron"],
  ["tunggu", "Asinkron", "tunggu", "await", "Menunggu penyelesaian janji asinkron"],
  ["ambik ... daghi", "Modul", "ambil ... dari", "import ... from", "Mengimpor modul gurindam:*, .grd, atau node:*"],
  ["sebagai", "Modul", "sebagai", "as", "Memberi alias lokal saat ambik"],
  ["bagikan", "Modul", "bagikan", "export", "Mengekspor simbol ke modul lain"],
  ["Angko / Teks / Logika", "Tipe", "Angka / Teks / Logika", "number / string / boolean", "Tipe data dasar bawaan"],
  ["Senaghai / Kamus", "Tipe", "Senarai / Kamus", "Array / Map", "Tipe koleksi berurutan dan pasangan kunci-nilai"],
  ["ApoAjo", "Tipe", "Apa saja", "any", "Tipe dinamis untuk pengetikan bertahap"],
];

const editorEl = document.getElementById("code-editor");
const highlightEl = document.getElementById("editor-highlight");
const gutterEl = document.getElementById("line-gutter");
const cursorPosEl = document.getElementById("cursor-pos");
const selectEl = document.getElementById("example-select");
const outputBody = document.getElementById("output-body");
const statusText = document.getElementById("status-text");
const statusDuration = document.getElementById("status-duration");
const jsCopyBar = document.getElementById("js-copy-bar");
const outTabBtns = document.querySelectorAll(".out-tab");

let activeTab = "keluaran";
let errorLines = new Set();
let lastJsCode = "";
let lastState = {
  keluaran: "",
  diagnostik: "Belum ado pemeriksaan.",
  inspeksi: "",
  js: "",
};

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(token) {
  try {
    const pad = token.length % 4 ? "=".repeat(4 - (token.length % 4)) : "";
    const bin = atob(token.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function renderEditorDecorations() {
  const code = editorEl.value;
  highlightEl.innerHTML = sorotSintaks(code) + (code.endsWith("\n") ? " " : "");

  const lineCount = Math.max(1, code.split("\n").length);
  let gutterHtml = "";
  for (let i = 1; i <= lineCount; i++) {
    gutterHtml += `<span class="ln${errorLines.has(i) ? " ln-err" : ""}">${i}</span>`;
  }
  gutterEl.innerHTML = gutterHtml;
  syncScroll();
}

function syncScroll() {
  highlightEl.scrollTop = editorEl.scrollTop;
  highlightEl.scrollLeft = editorEl.scrollLeft;
  gutterEl.scrollTop = editorEl.scrollTop;
}

function updateCursorPos() {
  const pos = editorEl.selectionStart || 0;
  const before = editorEl.value.slice(0, pos);
  const lines = before.split("\n");
  cursorPosEl.textContent = `Baris ${lines.length}, Kolom ${lines[lines.length - 1].length + 1}`;
}

function renderOutputTab() {
  outTabBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === activeTab));
  jsCopyBar.style.display = activeTab === "js" && lastJsCode ? "flex" : "none";
  outputBody.textContent = lastState[activeTab] || "";
}

function setStatus(ok, msg, durationMs) {
  statusText.textContent = msg;
  statusText.className = ok ? "st-ok" : "st-err";
  statusDuration.textContent = durationMs !== undefined ? `${durationMs.toFixed(1)} ms` : "";
}

function updateInspector() {
  const info = inspeksiKompilator(editorEl.value);
  lastState.inspeksi = `=== ALIRAN TOKEN (${info.tokenCount} token) ===\n${info.tokensPreview}\n\n=== POHON SINTAKS ABSTRAK (AST) ===\n${info.astJson}`;
}

async function runCode() {
  const code = editorEl.value;
  errorLines = new Set();
  const res = await jalankanDiPeramban(code);
  updateInspector();

  const jsRes = rakitKeJs(code);
  lastJsCode = jsRes.ok && jsRes.code ? jsRes.code : "";
  lastState.js = lastJsCode || jsRes.formattedDiagnostics.join("\n\n");

  if (res.diagnostics.length > 0) {
    for (const d of res.diagnostics) errorLines.add(d.line);
    renderEditorDecorations();
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    lastState.keluaran = lastState.diagnostik;
    activeTab = "diagnostik";
    setStatus(false, `Dijumpai ${res.diagnostics.length} galat sintaks/tipe.`, res.durationMs);
    renderOutputTab();
    return;
  }

  renderEditorDecorations();
  if (res.runtimeError) {
    lastState.keluaran = (res.output.length ? res.output.join("\n") + "\n\n" : "") + res.runtimeError;
    lastState.diagnostik = res.runtimeError;
    activeTab = "keluaran";
    setStatus(false, "Berhenti kerna masalah runtime.", res.durationMs);
    renderOutputTab();
    return;
  }

  const testLines = res.testResults.map(
    (t) => `${t.passed ? "[LULUS]" : "[GAGAL]"} ${t.suite} > ${t.name} (${t.durationMs.toFixed(1)} ms)${t.error ? "\n   " + t.error : ""}`
  );
  const allOut = [...res.output, ...testLines];
  lastState.keluaran = allOut.length > 0 ? allOut.join("\n") : "(Program selesai tanpo keluaran cakap)";
  lastState.diagnostik = "[ELOK] Sintaks dan seluruh anotasi tipe dinyatakan bersih.";
  const testFailed = res.testResults.some((t) => !t.passed);
  setStatus(!testFailed, testFailed ? "Sebagian ujian gagal." : "Berjalan elok.", res.durationMs);
  renderOutputTab();
}

function checkCode() {
  const t0 = performance.now();
  errorLines = new Set();
  const res = periksoKode(editorEl.value);
  updateInspector();
  if (res.ok) {
    lastState.diagnostik = "[ELOK] Sintaks dan seluruh anotasi tipe dinyatakan sah.";
    setStatus(true, "Pemeriksaan tipe elok.", performance.now() - t0);
  } else {
    for (const d of res.diagnostics) errorLines.add(d.line);
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    setStatus(false, `Dijumpai ${res.diagnostics.length} masalah.`, performance.now() - t0);
  }
  renderEditorDecorations();
  activeTab = "diagnostik";
  renderOutputTab();
}

function formatCode() {
  const res = rapikanKode(editorEl.value);
  if (res.ok && res.code) {
    editorEl.value = res.code;
    errorLines = new Set();
    renderEditorDecorations();
    updateInspector();
    setStatus(true, "Susunan kode sudah dirapikan.");
  } else {
    lastState.diagnostik = res.formattedDiagnostics.join("\n\n");
    activeTab = "diagnostik";
    renderOutputTab();
    setStatus(false, "Tak biso merapikan kerna ado galat sintaks.");
  }
}

// Studio initialization
for (const ex of PLAYGROUND_EXAMPLES) {
  const opt = document.createElement("option");
  opt.value = ex.id;
  opt.textContent = ex.judul;
  selectEl.appendChild(opt);
}

const hashMatch = /kode=([^&]+)/.exec(window.location.hash);
const sharedCode = hashMatch ? decodeBase64Url(hashMatch[1]) : null;
editorEl.value = sharedCode || PLAYGROUND_EXAMPLES[0].kode;
renderEditorDecorations();

selectEl.addEventListener("change", () => {
  const picked = PLAYGROUND_EXAMPLES.find((x) => x.id === selectEl.value);
  if (picked) {
    editorEl.value = picked.kode;
    activeTab = "keluaran";
    runCode();
  }
});

outTabBtns.forEach((b) =>
  b.addEventListener("click", () => {
    activeTab = b.dataset.tab;
    renderOutputTab();
  })
);

editorEl.addEventListener("input", () => {
  errorLines = new Set();
  renderEditorDecorations();
  updateCursorPos();
});
editorEl.addEventListener("scroll", syncScroll);
editorEl.addEventListener("click", updateCursorPos);
editorEl.addEventListener("keyup", updateCursorPos);
editorEl.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    runCode();
  } else if (e.key === "Tab") {
    e.preventDefault();
    const s = editorEl.selectionStart;
    const end = editorEl.selectionEnd;
    editorEl.value = editorEl.value.slice(0, s) + "    " + editorEl.value.slice(end);
    editorEl.selectionStart = editorEl.selectionEnd = s + 4;
    renderEditorDecorations();
  }
});

document.getElementById("btn-run").addEventListener("click", () => {
  activeTab = "keluaran";
  runCode();
});
document.getElementById("btn-check").addEventListener("click", checkCode);
document.getElementById("btn-format").addEventListener("click", formatCode);
document.getElementById("btn-share").addEventListener("click", async () => {
  const url = `${window.location.origin}${window.location.pathname}#kode=${encodeBase64Url(editorEl.value)}`;
  window.history.replaceState(null, "", `#kode=${encodeBase64Url(editorEl.value)}`);
  await navigator.clipboard.writeText(url);
  setStatus(true, "Tautan program disalin ke papan klip.");
});
document.getElementById("btn-download").addEventListener("click", () => {
  const blob = new Blob([editorEl.value], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "program_siak.grd";
  a.click();
  URL.revokeObjectURL(a.href);
});
document.getElementById("btn-copy-js").addEventListener("click", async (e) => {
  if (!lastJsCode) return;
  await navigator.clipboard.writeText(lastJsCode);
  e.target.textContent = "Tersalin";
  setTimeout(() => (e.target.textContent = "Salin JS"), 1500);
});

runCode();
