import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const tscBin = path.join(rootDir, "node_modules", "typescript", "bin", "tsc");
if (!fs.existsSync(tscBin)) {
  console.error("TypeScript tidak dijumpai di node_modules. Jalankan 'npm install' terlebih dahulu.");
  process.exit(1);
}

console.log("[1/3] Mengompilasi TypeScript (tsc)...");
execFileSync(process.execPath, [tscBin, "-p", path.join(rootDir, "tsconfig.json")], {
  cwd: rootDir,
  stdio: "inherit",
});

console.log("[2/3] Membundel mesin peramban (esbuild)...");
const esbuild = await import("esbuild");
const outDir = path.join(rootDir, "docs", "assets");
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(rootDir, "src", "browser", "playground-engine.ts")],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  sourcemap: false,
  outfile: path.join(outDir, "gurindam-browser.js"),
});

console.log("[3/3] Membangun situs profil & dokumentasi dengan Gurindam (situs_resmi/bangun_statis.grd)...");
execFileSync(
  process.execPath,
  [path.join(rootDir, "bin", "gurindam.js"), path.join(rootDir, "situs_resmi", "bangun_statis.grd")],
  { cwd: rootDir, stdio: "inherit" }
);

console.log("Selesai! Berkas dist/, docs/assets/gurindam-browser.js, dan situs resmi HTML siap digunakan.");
