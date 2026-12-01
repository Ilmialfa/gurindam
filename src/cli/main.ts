import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ERROR_CATALOG, formatDiagnostic } from "../core/diagnostics.js";
import { formatProgram } from "../core/formatter.js";
import { Lexer } from "../core/lexer.js";
import { Parser } from "../core/parser.js";
import { checkSource, formatDiagnosticsText, runSource, transpileSource } from "../node/host.js";
import { startLspServer } from "./lsp.js";
import { startRepl } from "./repl.js";
import { scaffoldProject, ScaffoldTemplate } from "./scaffolder.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VERSION = "1.0.0";

function printHelp(): void {
  console.log(`Gurindam v${VERSION} — Bahasa Pemrograman Melayu Siak (Riau, Indonesia)

Pemakaian:
  gurindam                              Masuk ke REPL interaktif
  gurindam <berkas.grd> [-- arg...]     Jalankan berkas Gurindam
  gurindam jalankan [berkas.grd]        Jalankan berkas atau \`utama\` dari gurindam.json
  gurindam perikso <berkas.grd...>      Perikso sintaks dan tipe data
  gurindam rakit <berkas.grd> [-o out]  Kompilasi ke berkas ES2024 (.mjs)
  gurindam rapikan [--tulis] <berkas>   Rapikan susunan kode sumber
  gurindam uji [jalur]                  Jalankan seluruh berkas *.uji.grd
  gurindam mula <folder> [--templat T]  Buat projek baghu (dasar | web | api)
  gurindam token <berkas.grd>           Inspeksi aliran token leksikal
  gurindam ast <berkas.grd>             Inspeksi pohon sintaks abstrak (JSON AST)
  gurindam lsp [--stdio]                Jalankan Language Server (LSP) untuk editor
  gurindam kenapo <KODE>                Penjelasan galat (misal: GRD-E101)
  gurindam --versi                      Tampilkan versi
  gurindam --bantuan                    Tampilkan bantuan ini`);
}

function collectTestFiles(target: string): string[] {
  const abs = path.resolve(target);
  if (!fs.existsSync(abs)) return [];
  const stat = fs.statSync(abs);
  if (stat.isFile()) return [abs];
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith(".uji.grd")) found.push(full);
    }
  };
  walk(abs);
  return found.sort();
}

async function cmdRun(fileArg: string, scriptArgs: string[]): Promise<number> {
  const abs = path.resolve(fileArg);
  if (!fs.existsSync(abs)) {
    console.error(`Berkas '${fileArg}' tak ditemui.`);
    return 1;
  }
  const source = fs.readFileSync(abs, "utf8");
  const res = await runSource(source, { file: abs, scriptArgs });
  if (res.diagnostics.length > 0) {
    console.error(formatDiagnosticsText(res.diagnostics, source));
    return 1;
  }
  if (res.runtimeError) {
    console.error(res.runtimeError.formatKenapo());
    return 1;
  }
  return 0;
}

function cmdCheck(files: string[]): number {
  if (files.length === 0) {
    console.error("Sertakan minimal satu berkas `.grd` untok diperikso.");
    return 1;
  }
  let hasErr = false;
  for (const f of files) {
    const abs = path.resolve(f);
    if (!fs.existsSync(abs)) {
      console.error(`Berkas '${f}' tak ditemui.`);
      hasErr = true;
      continue;
    }
    const source = fs.readFileSync(abs, "utf8");
    const res = checkSource(source, abs);
    if (res.diagnostics.length > 0) {
      console.error(formatDiagnosticsText(res.diagnostics, source));
      hasErr = true;
    } else {
      console.log(`[ELOK] ${f}`);
    }
  }
  return hasErr ? 1 : 0;
}

function cmdBuild(args: string[]): number {
  const fileArg = args[0];
  if (!fileArg) {
    console.error("Sertakan berkas `.grd`: gurindam rakit <berkas.grd> [-o keluar.mjs]");
    return 1;
  }
  let outFile = fileArg.replace(/\.grd$/, "") + ".mjs";
  const outIdx = args.indexOf("-o");
  if (outIdx !== -1 && args[outIdx + 1]) {
    outFile = args[outIdx + 1];
  }
  const abs = path.resolve(fileArg);
  if (!fs.existsSync(abs)) {
    console.error(`Berkas '${fileArg}' tak ditemui.`);
    return 1;
  }
  const source = fs.readFileSync(abs, "utf8");
  const runtimeIndexPath = path.resolve(__dirname, "../index.js");
  const res = transpileSource(source, abs, pathToFileURL(runtimeIndexPath).href);
  if (res.diagnostics.length > 0 || !res.code) {
    console.error(formatDiagnosticsText(res.diagnostics, source));
    return 1;
  }
  const outAbs = path.resolve(outFile);
  fs.mkdirSync(path.dirname(outAbs), { recursive: true });
  fs.writeFileSync(outAbs, res.code, "utf8");
  console.log(`Berhasil merakit '${fileArg}' -> '${outFile}'`);
  return 0;
}

function cmdFormat(args: string[]): number {
  const write = args.includes("--tulis") || args.includes("-w");
  const files = args.filter((a) => a !== "--tulis" && a !== "-w");
  if (files.length === 0) {
    console.error("Sertakan berkas `.grd` untok dirapikan.");
    return 1;
  }
  for (const f of files) {
    const abs = path.resolve(f);
    if (!fs.existsSync(abs)) {
      console.error(`Berkas '${f}' tak ditemui.`);
      return 1;
    }
    const source = fs.readFileSync(abs, "utf8");
    const lex = new Lexer(source, abs).tokenize();
    if (lex.diagnostics.length > 0) {
      console.error(lex.diagnostics.map((d) => formatDiagnostic(d, source)).join("\n\n"));
      return 1;
    }
    const parse = new Parser(lex.tokens, abs).parse();
    if (parse.diagnostics.length > 0) {
      console.error(parse.diagnostics.map((d) => formatDiagnostic(d, source)).join("\n\n"));
      return 1;
    }
    const formatted = formatProgram(parse.program);
    if (write) {
      fs.writeFileSync(abs, formatted, "utf8");
      console.log(`Dirapikan: ${f}`);
    } else {
      process.stdout.write(formatted);
    }
  }
  return 0;
}

async function cmdTest(targetArg?: string): Promise<number> {
  const files = collectTestFiles(targetArg ?? process.cwd());
  if (files.length === 0) {
    console.log("Tak ado berkas `*.uji.grd` ditemui.");
    return 0;
  }
  let passed = 0;
  let failed = 0;
  for (const f of files) {
    const rel = path.relative(process.cwd(), f);
    console.log(`\nMenjalankan ujian: ${rel}`);
    const source = fs.readFileSync(f, "utf8");
    const res = await runSource(source, { file: f, collectTests: true });
    if (res.diagnostics.length > 0) {
      console.error(formatDiagnosticsText(res.diagnostics, source));
      failed++;
      continue;
    }
    if (res.runtimeError) {
      console.error(res.runtimeError.formatKenapo());
      failed++;
      continue;
    }
    for (const tc of res.testResults) {
      if (tc.passed) {
        passed++;
        console.log(`  [LULUS] ${tc.suite} > ${tc.name} (${tc.durationMs.toFixed(1)} ms)`);
      } else {
        failed++;
        console.error(`  [GAGAL] ${tc.suite} > ${tc.name}`);
        if (tc.error) console.error(`          ${tc.error.replace(/\n/g, "\n          ")}`);
      }
    }
  }
  console.log(`\nRingkasan Ujian: ${passed} lulus, ${failed} gagal.`);
  return failed > 0 ? 1 : 0;
}

function cmdKenapo(codeArg?: string): number {
  if (!codeArg) {
    console.log("Kode galat yang tersedia:");
    for (const entry of Object.values(ERROR_CATALOG)) {
      console.log(`  ${entry.code}  ${entry.judul}`);
    }
    console.log("\nJalankan `gurindam kenapo <KODE>` untok penjelasan lengkap.");
    return 0;
  }
  const key = codeArg.toUpperCase();
  const entry = ERROR_CATALOG[key];
  if (!entry) {
    console.error(`Kode galat '${codeArg}' tak ditemui dalam katalog.`);
    return 1;
  }
  console.log(`[${entry.code}] ${entry.judul}\n`);
  console.log(`Ringkas : ${entry.ringkas}`);
  console.log(`Mengapo : ${entry.sebab}\n`);
  console.log("Contoh Salah:");
  console.log(entry.contohSalah.split("\n").map((l) => "  " + l).join("\n"));
  console.log("\nContoh Betol:");
  console.log(entry.contohBetol.split("\n").map((l) => "  " + l).join("\n"));
  return 0;
}

function cmdTokens(fileArg?: string): number {
  if (!fileArg) {
    console.error("Sertakan berkas `.grd`: gurindam token <berkas.grd>");
    return 1;
  }
  const abs = path.resolve(fileArg);
  if (!fs.existsSync(abs)) {
    console.error(`Berkas '${fileArg}' tak ditemui.`);
    return 1;
  }
  const source = fs.readFileSync(abs, "utf8");
  const lex = new Lexer(source, abs).tokenize();
  if (lex.diagnostics.length > 0) {
    console.error(lex.diagnostics.map((d) => formatDiagnostic(d, source)).join("\n\n"));
    return 1;
  }
  for (const t of lex.tokens) {
    if (t.type === "EOF") continue;
    const loc = `${t.line}:${t.column}`.padEnd(8);
    const kind = t.type.padEnd(18);
    console.log(`${loc} ${kind} ${JSON.stringify(t.lexeme)}`);
  }
  return 0;
}

function cmdAst(fileArg?: string): number {
  if (!fileArg) {
    console.error("Sertakan berkas `.grd`: gurindam ast <berkas.grd>");
    return 1;
  }
  const abs = path.resolve(fileArg);
  if (!fs.existsSync(abs)) {
    console.error(`Berkas '${fileArg}' tak ditemui.`);
    return 1;
  }
  const source = fs.readFileSync(abs, "utf8");
  const lex = new Lexer(source, abs).tokenize();
  if (lex.diagnostics.length > 0) {
    console.error(lex.diagnostics.map((d) => formatDiagnostic(d, source)).join("\n\n"));
    return 1;
  }
  const parse = new Parser(lex.tokens, abs).parse();
  if (parse.diagnostics.length > 0) {
    console.error(parse.diagnostics.map((d) => formatDiagnostic(d, source)).join("\n\n"));
    return 1;
  }
  console.log(JSON.stringify(parse.program, null, 2));
  return 0;
}

function resolveManifestEntry(): string | undefined {
  const manifest = path.resolve("gurindam.json");
  if (!fs.existsSync(manifest)) return undefined;
  try {
    const parsed = JSON.parse(fs.readFileSync(manifest, "utf8")) as { utama?: string };
    return parsed.utama ?? "utama.grd";
  } catch {
    return undefined;
  }
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv[0] === "repl") {
    await startRepl(VERSION);
    return;
  }

  const cmd = argv[0];
  if (cmd === "lsp") {
    startLspServer();
    return;
  }
  if (cmd === "--versi" || cmd === "-v" || cmd === "versi") {
    console.log(`Gurindam v${VERSION} (Melayu Siak, Riau, Indonesia)`);
    return;
  }
  if (cmd === "--bantuan" || cmd === "-h" || cmd === "bantuan") {
    printHelp();
    return;
  }

  let code = 0;
  if (cmd === "jalankan") {
    let fileArg = argv[1];
    if (!fileArg || fileArg === "--") {
      fileArg = resolveManifestEntry() ?? "";
    }
    if (!fileArg) {
      console.error("Sertakan berkas `.grd` selepas `jalankan` atau buat `gurindam.json`.");
      process.exit(1);
    }
    const dashIdx = argv.indexOf("--");
    const scriptArgs = dashIdx !== -1 ? argv.slice(dashIdx + 1) : argv.slice(argv[1] === fileArg ? 2 : 1);
    code = await cmdRun(fileArg, scriptArgs);
  } else if (cmd === "perikso") {
    code = cmdCheck(argv.slice(1));
  } else if (cmd === "rakit") {
    code = cmdBuild(argv.slice(1));
  } else if (cmd === "rapikan") {
    code = cmdFormat(argv.slice(1));
  } else if (cmd === "uji") {
    code = await cmdTest(argv[1]);
  } else if (cmd === "token") {
    code = cmdTokens(argv[1]);
  } else if (cmd === "ast") {
    code = cmdAst(argv[1]);
  } else if (cmd === "mula") {
    const folder = argv[1];
    if (!folder) {
      console.error("Sertakan namo folder projek: gurindam mula <folder> [--templat dasar|web|api]");
      process.exit(1);
    }
    const tplIdx = argv.indexOf("--templat");
    const rawTpl = tplIdx !== -1 ? argv[tplIdx + 1] : "dasar";
    const template: ScaffoldTemplate = rawTpl === "web" || rawTpl === "api" ? rawTpl : "dasar";
    scaffoldProject(folder, template);
    console.log(`Projek Gurindam '${folder}' (templat: ${template}) siap!`);
    console.log(`Jalankan:\n  cd ${folder}\n  gurindam jalankan utama.grd`);
  } else if (cmd === "kenapo") {
    code = cmdKenapo(argv[1]);
  } else if (cmd.endsWith(".grd") || fs.existsSync(path.resolve(cmd))) {
    const dashIdx = argv.indexOf("--");
    const scriptArgs = dashIdx !== -1 ? argv.slice(dashIdx + 1) : argv.slice(1);
    code = await cmdRun(cmd, scriptArgs);
  } else {
    console.error(`Perintah '${cmd}' tak dikenali. Jalankan \`gurindam --bantuan\`.`);
    code = 1;
  }

  if (code !== 0) process.exit(code);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
