import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runSource, transpileSource } from "../src/node/host.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const runtimeIndexUrl = pathToFileURL(path.resolve(__dirname, "../src/index.js")).href;

test("Transpiler ES2024 menghasilkan keluaran yang samo persis dengan Interpreter", async () => {
  const src = `
ghupo Oghang {
    taghuk namo: Teks
    buat mula(namo: Teks) { dighi.namo = namo }
    buat sapa() -> Teks { balek \`Halo \${dighi.namo}\` }
}

ghupo Pelaja waghis Oghang {
    taghuk kelas: Teks
    buat mula(namo: Teks, kelas: Teks) {
        induk.mula(namo)
        dighi.kelas = kelas
    }
    buat sapa() -> Teks { balek \`\${induk.sapa()} (\${dighi.kelas})\` }
}

tetap p = baghu Pelaja("Awang", "12 IPA")
cakap(p.sapa())
cakap((1..=4).petakan(x => x * 3).gabung("-"))

cubo {
    campak "Uji sebab" mengapo "Alasan transpilasi"
} tangkap (e) {
    cakap(e.mengapo)
}
`;
  const interpRes = await runSource(src, { captureOutput: true });
  assert.equal(interpRes.ok, true);

  const built = transpileSource(src, "parity.grd", runtimeIndexUrl);
  assert.equal(built.diagnostics.length, 0);
  assert.ok(built.code);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "grd-transpile-"));
  const outPath = path.join(tmpDir, "parity.mjs");
  fs.writeFileSync(outPath, built.code, "utf8");
  try {
    const stdout = execFileSync(process.execPath, [outPath], { encoding: "utf8" })
      .trim()
      .split(/\r?\n/);
    assert.deepEqual(stdout, interpRes.output);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
