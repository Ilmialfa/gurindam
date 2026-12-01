import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runSource } from "../src/node/host.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const cliBin = path.join(rootDir, "bin", "gurindam.js");

test("Integrasi gurindam:web dan gurindam:basisdata (SQLite) berjalan end-to-end", async () => {
  const src = `
ambik { buatPeladen, ambikUrl, kighimJson, loloskanHtml } daghi "gurindam:web"
ambik { bukakBasisdata } daghi "gurindam:basisdata"

tetap db = bukakBasisdata(":memory:")
db.eksekusi("CREATE TABLE oghang (id INTEGER PRIMARY KEY AUTOINCREMENT, namo TEXT)")
db.jalankan("INSERT INTO oghang (namo) VALUES (?)", ["Awang"])

tetap peladen = buatPeladen()
peladen.ambik("/oghang", (p, balas) => {
    balas.json(db.ambikSemuo("SELECT id, namo FROM oghang ORDER BY id"))
})
peladen.ambik("/oghang/:namo", (p, balas) => {
    balas.html(\`<h1>\${loloskanHtml(p.param.namo)}</h1>\`)
})
peladen.kighim("/oghang", serentak (p, balas) => {
    tetap isi = tunggu p.isiJson()
    tetap res = db.jalankan("INSERT INTO oghang (namo) VALUES (?)", [isi.namo])
    balas.status(201).json({ id: res.idTerakhir, namo: isi.namo })
})

tetap info = tunggu peladen.hidupkan(0)
tetap r1 = tunggu kighimJson(\`\${info.alamat}/oghang\`, { namo: "Mariam" })
cakap(r1.status, r1.json.namo)

tetap r2 = tunggu ambikUrl(\`\${info.alamat}/oghang\`)
cakap(r2.json.panjang)

tetap r3 = tunggu ambikUrl(\`\${info.alamat}/oghang/%3CAman%3E\`)
cakap(r3.teks)

tunggu info.tutup()
db.tutup()
`;
  const res = await runSource(src, { captureOutput: true });
  assert.equal(res.ok, true, res.runtimeError?.formatKenapo());
  assert.deepEqual(res.output, ["201 Mariam", "2", "<h1>&lt;Aman&gt;</h1>"]);
});

test("CLI perikso, kenapo, uji, dan mula bekerja dengan baik", () => {
  const kenapoOut = execFileSync(process.execPath, [cliBin, "kenapo", "GRD-E101"], { encoding: "utf8" });
  assert.match(kenapoOut, /GRD-E101/);
  assert.match(kenapoOut, /Namo Tak Ditemui/);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "grd-cli-"));
  const projDir = path.join(tmpDir, "projek-uji");
  try {
    execFileSync(process.execPath, [cliBin, "mula", projDir, "--templat", "dasar"], { encoding: "utf8" });
    assert.ok(fs.existsSync(path.join(projDir, "utama.grd")));
    const runOut = execFileSync(process.execPath, [cliBin, "jalankan", path.join(projDir, "utama.grd")], {
      encoding: "utf8",
    });
    assert.match(runOut, /Assalamu'alaikum/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("Situs resmi berbahasa Gurindam (situs_resmi/*.grd) lolos perikso, swa-uji, dan pembangun statis", () => {
  const modules = [
    path.join(rootDir, "situs_resmi", "data_dokumentasi.grd"),
    path.join(rootDir, "situs_resmi", "komponen_ui.grd"),
    path.join(rootDir, "situs_resmi", "bangun_statis.grd"),
    path.join(rootDir, "situs_resmi", "peladen.grd"),
  ];
  const checkOut = execFileSync(process.execPath, [cliBin, "perikso", ...modules], { encoding: "utf8" });
  assert.match(checkOut, /\[ELOK\]/);

  const selfTestOut = execFileSync(
    process.execPath,
    [cliBin, path.join(rootDir, "situs_resmi", "peladen.grd"), "--", "--uji-sekali"],
    { encoding: "utf8" }
  );
  assert.match(selfTestOut, /\[OK 200\] \/dokumentasi\.html/);
  assert.match(selfTestOut, /\[OK 200\] GET \/api\/status -> pencipta: M\. Ilmi Alfaridzi/);

  for (const page of ["index.html", "dokumentasi.html", "pustaka.html", "kamus.html", "spesifikasi.html", "studio.html"]) {
    const filePath = path.join(rootDir, "docs", page);
    assert.ok(fs.existsSync(filePath), `Halaman statis docs/${page} harus ado`);
    const html = fs.readFileSync(filePath, "utf8");
    assert.match(html, /M\. Ilmi Alfaridzi/);
  }
});

test("Seluruh contoh Playground Peramban berjalan tanpa galat", async () => {
  const browserBundle = await import(pathToFileURL(path.join(rootDir, "docs", "assets", "gurindam-browser.js")).href);
  const { PLAYGROUND_EXAMPLES } = await import(pathToFileURL(path.join(rootDir, "docs", "assets", "examples.js")).href);
  for (const ex of PLAYGROUND_EXAMPLES) {
    const res = await browserBundle.jalankanDiPeramban(ex.kode);
    assert.equal(res.ok, true, `Contoh '${ex.id}' gagal: ${res.runtimeError || res.formattedDiagnostics.join("\n")}`);
    for (const tc of res.testResults) {
      assert.equal(tc.passed, true, `Ujian '${tc.name}' gagal: ${tc.error}`);
    }
  }
});
