import assert from "node:assert/strict";
import { test } from "node:test";
import { runSource } from "../src/node/host.js";

test("Runtime menjalankan percabangan, pilih, gelung untok, dan pipa", async () => {
  const src = `
taghuk total = 0
untok i dalam 1..=5 {
    kalau i == 3 { lanjut }
    total += i
}
cakap("total:", total)

pilih total {
    jikok 10, 12 { cakap("cocok dua belas") }
    bawaan { cakap("lain") }
}

buat gandakan(sen) { balek sen.petakan(x => x * 2) }
buat jumlah(sen) { balek sen.lipat((a, b) => a + b, 0) }
tetap pipaHasil = [1, 2, 3] |> gandakan |> jumlah
cakap("pipa:", pipaHasil)
`;
  const res = await runSource(src, { captureOutput: true });
  assert.equal(res.ok, true);
  assert.deepEqual(res.output, ["total: 12", "cocok dua belas", "pipa: 12"]);
});

test("Runtime menjalankan OOP ghupo, waghis, induk, dighi, baghu", async () => {
  const src = `
ghupo Hewan {
    taghuk namo: Teks
    buat mula(namo: Teks) { dighi.namo = namo }
    buat bunyi() -> Teks { balek \`\${dighi.namo} bersuaro\` }
}

ghupo Enggang waghis Hewan {
    buat mula(namo: Teks) { induk.mula(namo) }
    buat bunyi() -> Teks { balek \`\${induk.bunyi()} merdu di rimbo Riau\` }
}

tetap burung = baghu Enggang("Enggang Gading")
cakap(burung.bunyi())
`;
  const res = await runSource(src, { captureOutput: true });
  assert.equal(res.ok, true);
  assert.deepEqual(res.output, ["Enggang Gading bersuaro merdu di rimbo Riau"]);
});

test("Runtime menjalankan sebab-akibat campak/mengapo/kenapo dan asinkron serentak/tunggu", async () => {
  const src = `
ambik { tungguSebenta } daghi "gurindam:waktu"

serentak buat proses() {
    tunggu tungguSebenta(5)
    campak "Gagal sambung" mengapo "Pintu peladen tertutup"
}

cubo {
    tunggu proses()
} tangkap (e) {
    cakap(e.pesan)
    cakap(e.mengapo)
    cakap(kenapo(e).ado("Pintu peladen tertutup"))
} sudahnyo {
    cakap("selesai")
}
`;
  const res = await runSource(src, { captureOutput: true });
  assert.equal(res.ok, true);
  assert.deepEqual(res.output, [
    "Gagal sambung",
    "Pintu peladen tertutup",
    "betol",
    "selesai",
  ]);
});
