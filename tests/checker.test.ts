import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSource } from "../src/node/host.js";

test("TypeChecker menerima kode bertipe bertahap dan pewarisan ghupo", () => {
  const src = `
jenis Profil = { namo: Teks, gelar?: Teks }

ghupo Oghang {
    taghuk namo: Teks
    buat mula(namo: Teks) { dighi.namo = namo }
}

ghupo Pelaja waghis Oghang {
    buat mula(namo: Teks) { induk.mula(namo) }
}

buat sambut(o: Oghang, pesan: Teks?) -> Teks {
    balek \`\${o.namo}: \${pesan ?? "elok"}\`
}

tetap p: Oghang = baghu Pelaja("Awang")
cakap(sambut(p, kosong))
`;
  const res = checkSource(src);
  assert.equal(res.diagnostics.length, 0);
});

test("TypeChecker mendeteksi galat tipe, tetapan, dan beri saran namo mirip", () => {
  const src = `
tetap namoPelaja: Teks = "Atan"
namoPelaja = "Awang"
taghuk angko: Angko = "bukan angko"
cakap(namoPelaj)
beghanti
balek 10
`;
  const res = checkSource(src);
  const codes = res.diagnostics.map((d) => d.code);
  assert.ok(codes.includes("GRD-E102"), "Harus menangkap perubahan tetap");
  assert.ok(codes.includes("GRD-E201"), "Harus menangkap ketidakcocokan tipe");
  assert.ok(codes.includes("GRD-E101"), "Harus menangkap variabel tak ditemui");
  assert.ok(codes.includes("GRD-E104"), "Harus menangkap beghanti di luar gelung");
  assert.ok(codes.includes("GRD-E105"), "Harus menangkap balek di luar fungsi");

  const typoDiag = res.diagnostics.find((d) => d.code === "GRD-E101");
  assert.match(typoDiag?.saran ?? "", /namoPelaja/);
});

test("TypeChecker memeriksa jumlah argumen dan tipe balek fungsi", () => {
  const src = `
buat kali(a: Angko, b: Angko) -> Angko {
    balek "salah"
}
kali(5)
`;
  const res = checkSource(src);
  const codes = res.diagnostics.map((d) => d.code);
  assert.ok(codes.includes("GRD-E202"));
  assert.ok(codes.includes("GRD-E204"));
});
