import fs from "node:fs";
import path from "node:path";

export type ScaffoldTemplate = "dasar" | "web" | "api";

export function scaffoldProject(targetDir: string, template: ScaffoldTemplate): void {
  const absDir = path.resolve(targetDir);
  const projectName = path.basename(absDir);
  fs.mkdirSync(absDir, { recursive: true });

  const gurindamJson = {
    namo: projectName,
    versi: "0.1.0",
    utama: "utama.grd",
    templat: template,
    keterangan: `Projek Gurindam (${template}) berbahaso Melayu Siak.`,
  };

  fs.writeFileSync(path.join(absDir, "gurindam.json"), JSON.stringify(gurindamJson, null, 2) + "\n", "utf8");

  let mainCode = "";
  if (template === "dasar") {
    mainCode = `# Projek Gurindam: ${projectName}
tetap namoPelaja: Teks = "Awang"
tetap daerah: Teks = "Siak Sri Indrapura"

buat sambut(oghang: Teks, asal: Teks) -> Teks {
    balek \`Assalamu'alaikum, \${oghang} daghi \${asal}!\`
}

cakap(sambut(namoPelaja, daerah))
`;
  } else if (template === "web") {
    mainCode = `# Peladen Web Gurindam: ${projectName}
ambik { buatPeladen, loloskanHtml } daghi "gurindam:web"
ambik { bukakBasisdata } daghi "gurindam:basisdata"

tetap db = bukakBasisdata(":memory:")
db.eksekusi("CREATE TABLE IF NOT EXISTS catatan (id INTEGER PRIMARY KEY AUTOINCREMENT, pengirim TEXT, isi TEXT)")
db.jalankan("INSERT INTO catatan (pengirim, isi) VALUES (?, ?)", ["Awang", "Selamat datang ke web Melayu Siak!"])

tetap peladen = buatPeladen()

peladen.ambik("/", (p, balas) => {
    tetap daftar = db.ambikSemuo("SELECT pengirim, isi FROM catatan ORDER BY id DESC")
    taghuk barisHtml = ""
    untok item dalam daftar {
        barisHtml += \`<li><b>\${loloskanHtml(item.pengirim)}</b>: \${loloskanHtml(item.isi)}</li>\`
    }
    balas.html(\`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${projectName}</title></head><body><h1>Portal ${projectName}</h1><ul>\${barisHtml}</ul></body></html>\`)
})

tetap info = tunggu peladen.hidupkan(3000)
cakap(\`Peladen hidup di \${info.alamat}\`)
`;
  } else {
    mainCode = `# API JSON Gurindam: ${projectName}
ambik { buatPeladen } daghi "gurindam:web"
ambik { uuid } daghi "gurindam:kripto"

tetap peladen = buatPeladen()

peladen.ambik("/kesihatan", (p, balas) => {
    balas.json({ status: "elok", idPermintaan: uuid() })
})

tetap info = tunggu peladen.hidupkan(3000)
cakap(\`API JSON hidup di \${info.alamat}\`)
`;
  }

  fs.writeFileSync(path.join(absDir, "utama.grd"), mainCode, "utf8");
  fs.writeFileSync(
    path.join(absDir, "README.md"),
    `# ${projectName}\n\nProjek berbahaso pemrograman **Gurindam** (Melayu Siak, Riau).\n\n## Cara Menjalankan\n\n\`\`\`bash\ngurindam jalankan utama.grd\ngurindam perikso utama.grd\n\`\`\`\n`,
    "utf8"
  );
}
