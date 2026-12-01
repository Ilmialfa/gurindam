import { formatDiagnostic } from "../core/diagnostics.js";
import { formatProgram } from "../core/formatter.js";
import { Lexer } from "../core/lexer.js";
import { Parser } from "../core/parser.js";
import { checkSource } from "../node/host.js";

interface RpcMessage {
  jsonrpc?: string;
  id?: number | string | null;
  method?: string;
  params?: Record<string, unknown>;
}

const HOVER_DOCS: Record<string, string> = {
  taghuk: "**`taghuk`** — Deklarasi variabel yang dapat diubah nilainyo (`let`).",
  tetap: "**`tetap`** — Deklarasi tetapan malar yang tak biso diubah selepas diinisialisasi (`const`).",
  buat: "**`buat`** — Mendeklarasikan fungsi atau metode di dalam `ghupo`.",
  balek: "**`balek`** — Mengembalikan nilai daghi suatu fungsi atau menghentikan eksekusi fungsi.",
  ghupo: "**`ghupo`** — Mendeklarasikan kelas / cetak biru objek (`class`).",
  waghis: "**`waghis`** — Pewarisan `ghupo` induk (`extends`).",
  mula: "**`mula`** — Metode pembangun (*constructor*) di dalam `ghupo`.",
  dighi: "**`dighi`** — Merujuk ke instansi objek saat ini (`this` / `self`).",
  induk: "**`induk`** — Merujuk ke kelas induk dalam pewarisan (`super`).",
  baghu: "**`baghu`** — Membuat instansi baru daghi suatu `ghupo` (`new`).",
  kalau: "**`kalau`** — Percabangan bersyarat (`if`).",
  lain: "**`lain`** — Cabang alternatif selepas `kalau` (`else`).",
  pilih: "**`pilih`** — Pencocokan nilai multi-cabang (`switch`).",
  jikok: "**`jikok`** — Cabang nilai di dalam blok `pilih` (`case`).",
  bawaan: "**`bawaan`** — Cabang bawaan di dalam `pilih` jika tak ado `jikok` yang cocok.",
  selamo: "**`selamo`** — Perulangan bersyarat (`while`).",
  untok: "**`untok`** — Perulangan iterasi koleksi atau rentang (`untok item dalam senaghai`).",
  dalam: "**`dalam`** — Menghubungkan variabel iterasi dengan koleksi pada `untok`.",
  beghanti: "**`beghanti`** — Menghentikan gelung `selamo` / `untok` lebih awal (`break`).",
  lanjut: "**`lanjut`** — Melompat ke iterasi gelung berikutnya (`continue`).",
  betol: "**`betol`** — Nilai logika benar (`true`).",
  salah: "**`salah`** — Nilai logika salah (`false`).",
  kosong: "**`kosong`** — Nilai hampa / tiada (`null`).",
  dan: "**`dan`** — Operator logika KONJUNGSI (`&&`).",
  atau: "**`atau`** — Operator logika DISJUNGSI (`||`).",
  tak: "**`tak`** — Operator negasi logika (`!`).",
  cubo: "**`cubo`** — Membuka blok penanganan masalah (`try`).",
  tangkap: "**`tangkap`** — Menangkap `Masalah` yang dilempar di blok `cubo` (`catch`).",
  sudahnyo: "**`sudahnyo`** — Blok yang selalu dijalankan selepas `cubo` / `tangkap` (`finally`).",
  campak: "**`campak`** — Melempar `Masalah` beserta sebab opsional dengan `mengapo` (`throw`).",
  mengapo: "**`mengapo`** — Menempelkan alasan sebab eksplisit pada `campak`.",
  kenapo: "**`kenapo`** — Operator/fungsi pemeriksa sebab-akibat `Masalah`.",
  ambik: "**`ambik`** — Mengimpor simbol daghi modul `gurindam:*`, berkas `.grd`, atau `node:*`.",
  daghi: "**`daghi`** — Menentukan sumber modul pada pernyataan `ambik`.",
  sebagai: "**`sebagai`** — Memberi alias namo lokal pada simbol yang di-`ambik`.",
  bagikan: "**`bagikan`** — Mengekspor deklarasi agar dapat di-`ambik` oleh modul lain.",
  serentak: "**`serentak`** — Menandai fungsi atau lambda asinkron (`async`).",
  tunggu: "**`tunggu`** — Menunggu hasil janji asinkron (`await`).",
  jenis: "**`jenis`** — Mendeklarasikan alias tipe data (`type`).",
  Angko: "**`Angko`** — Tipe bilangan bulat atau desimal (IEEE 754).",
  Teks: "**`Teks`** — Tipe untaian karakter UTF-8.",
  Logika: "**`Logika`** — Tipe kebenaran (`betol` / `salah`).",
  Kosong: "**`Kosong`** — Tipe nilai hampa (`kosong`).",
  ApoAjo: "**`ApoAjo`** — Tipe dinamis apa saja untuk pengetikan bertahap.",
  Senaghai: "**`Senaghai<T>`** — Daftar berurutan bertipe generik.",
  Kamus: "**`Kamus<K, V>`** — Peta pasangan kunci-nilai.",
  cakap: "**`cakap(...arg)`** — Mencetak nilai ke keluaran standar.",
  tengok: "**`tengok(nilai)`** — Mencetak representasi debug lalu mengembalikan `nilai`.",
  pastikan: "**`pastikan(kondisi, mengapo?)`** — Melempar `Masalah` jika `kondisi` tak terpenuhi.",
  jenis_daghi: "**`jenis_daghi(nilai)`** — Mengembalikan nama tipe runtime sebagai `Teks`.",
  ke_angko: "**`ke_angko(v)`** — Mengonversi nilai menjadi `Angko`.",
  ke_teks: "**`ke_teks(v)`** — Mengonversi nilai menjadi `Teks`.",
  ke_logika: "**`ke_logika(v)`** — Mengonversi nilai menjadi `Logika`.",
  panjang: "**`panjang(koleksi)`** — Mengembalikan panjang `Teks`, `Senaghai`, atau `Kamus`.",
  rentang: "**`rentang(awal, akhir, langkah?)`** — Membuat `Senaghai<Angko>`.",
};

const COMPLETION_ITEMS = [
  ...Object.keys(HOVER_DOCS).map((label) => ({
    label,
    kind: /^[A-Z]/.test(label) ? 7 : ["cakap", "tengok", "pastikan", "jenis_daghi", "ke_angko", "ke_teks", "ke_logika", "panjang", "rentang", "kenapo"].includes(label) ? 3 : 14,
    detail: "Gurindam (Melayu Siak)",
  })),
  ...[
    "gurindam:web",
    "gurindam:basisdata",
    "gurindam:berkas",
    "gurindam:kripto",
    "gurindam:matematika",
    "gurindam:waktu",
    "gurindam:json",
    "gurindam:sistem",
    "gurindam:uji",
  ].map((mod) => ({
    label: mod,
    kind: 9,
    detail: "Modul Baku Gurindam",
  })),
];

function sendMessage(payload: Record<string, unknown>): void {
  const json = JSON.stringify({ jsonrpc: "2.0", ...payload });
  const byteLen = Buffer.byteLength(json, "utf8");
  process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${json}`);
}

function getWordAt(text: string, lineZero: number, charZero: number): string {
  const lines = text.split(/\r?\n/);
  const line = lines[lineZero] ?? "";
  let start = charZero;
  let end = charZero;
  while (start > 0 && /[a-zA-Z0-9_]/.test(line[start - 1])) start--;
  while (end < line.length && /[a-zA-Z0-9_]/.test(line[end])) end++;
  return line.slice(start, end);
}

function publishDiagnostics(uri: string, text: string): void {
  const res = checkSource(text, uri);
  const diagnostics = res.diagnostics.map((d) => ({
    range: {
      start: { line: Math.max(0, d.line - 1), character: Math.max(0, d.column - 1) },
      end: {
        line: Math.max(0, (d.endLine ?? d.line) - 1),
        character: Math.max(0, (d.endColumn ?? d.column + 1) - 1),
      },
    },
    severity: d.severity === "galat" ? 1 : 2,
    code: d.code,
    source: "gurindam",
    message: d.saran ? `${d.message}\nSaran: ${d.saran}` : d.mengapo ? `${d.message}\nMengapo: ${d.mengapo}` : d.message,
  }));

  sendMessage({
    method: "textDocument/publishDiagnostics",
    params: { uri, diagnostics },
  });
}

export function startLspServer(): void {
  const documents = new Map<string, string>();
  let buffer = Buffer.alloc(0);

  const handleRpc = (msg: RpcMessage) => {
    const id = msg.id;
    const method = msg.method;
    const params = (msg.params ?? {}) as Record<string, unknown>;

    if (method === "initialize") {
      sendMessage({
        id,
        result: {
          capabilities: {
            textDocumentSync: 1,
            hoverProvider: true,
            documentFormattingProvider: true,
            completionProvider: { triggerCharacters: [".", ":"] },
          },
          serverInfo: { name: "gurindam-lsp", version: "1.0.0" },
        },
      });
      return;
    }

    if (method === "shutdown") {
      sendMessage({ id, result: null });
      return;
    }

    if (method === "exit") {
      process.exit(0);
    }

    if (method === "textDocument/didOpen") {
      const doc = params.textDocument as { uri: string; text: string } | undefined;
      if (doc) {
        documents.set(doc.uri, doc.text);
        publishDiagnostics(doc.uri, doc.text);
      }
      return;
    }

    if (method === "textDocument/didChange") {
      const doc = params.textDocument as { uri: string } | undefined;
      const changes = params.contentChanges as { text: string }[] | undefined;
      if (doc && changes && changes.length > 0) {
        const nextText = changes[changes.length - 1].text;
        documents.set(doc.uri, nextText);
        publishDiagnostics(doc.uri, nextText);
      }
      return;
    }

    if (method === "textDocument/didSave") {
      const doc = params.textDocument as { uri: string } | undefined;
      if (doc) {
        const text = documents.get(doc.uri);
        if (text !== undefined) publishDiagnostics(doc.uri, text);
      }
      return;
    }

    if (method === "textDocument/hover" && id !== undefined) {
      const doc = params.textDocument as { uri: string } | undefined;
      const pos = params.position as { line: number; character: number } | undefined;
      const text = doc ? documents.get(doc.uri) ?? "" : "";
      const word = pos ? getWordAt(text, pos.line, pos.character) : "";
      const info = HOVER_DOCS[word];
      sendMessage({
        id,
        result: info ? { contents: { kind: "markdown", value: info } } : null,
      });
      return;
    }

    if (method === "textDocument/completion" && id !== undefined) {
      sendMessage({ id, result: COMPLETION_ITEMS });
      return;
    }

    if (method === "textDocument/formatting" && id !== undefined) {
      const doc = params.textDocument as { uri: string } | undefined;
      const text = doc ? documents.get(doc.uri) : undefined;
      if (!text) {
        sendMessage({ id, result: [] });
        return;
      }
      const lex = new Lexer(text, doc?.uri).tokenize();
      if (lex.diagnostics.length > 0) {
        sendMessage({ id, result: [] });
        return;
      }
      const parse = new Parser(lex.tokens, doc?.uri).parse();
      if (parse.diagnostics.length > 0) {
        sendMessage({ id, result: [] });
        return;
      }
      const formatted = formatProgram(parse.program);
      const lines = text.split(/\r?\n/);
      sendMessage({
        id,
        result: [
          {
            range: {
              start: { line: 0, character: 0 },
              end: { line: lines.length, character: 0 },
            },
            newText: formatted,
          },
        ],
      });
      return;
    }

    if (id !== undefined) {
      sendMessage({ id, result: null });
    }
  };

  process.stdin.on("data", (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (true) {
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) break;
      const headerStr = buffer.subarray(0, headerEnd).toString("ascii");
      const match = /Content-Length:\s*(\d+)/i.exec(headerStr);
      if (!match) {
        buffer = buffer.subarray(headerEnd + 4);
        continue;
      }
      const len = Number(match[1]);
      const bodyStart = headerEnd + 4;
      if (buffer.length < bodyStart + len) break;
      const bodyStr = buffer.subarray(bodyStart, bodyStart + len).toString("utf8");
      buffer = buffer.subarray(bodyStart + len);
      try {
        const parsed = JSON.parse(bodyStr) as RpcMessage;
        handleRpc(parsed);
      } catch (err) {
        process.stderr.write(`LSP parse error: ${formatDiagnostic({ code: "GRD-E003", severity: "galat", message: String(err), line: 1, column: 1 })}\n`);
      }
    }
  });
}
