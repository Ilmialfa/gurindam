# Membuat Website & Integrasi Sistem Modern dengan Gurindam

Gurindam menyertakan modul **`gurindam:web`**, **`gurindam:basisdata`** (SQLite), dan **`gurindam:kripto`** langsung di dalam runtime tanpa perlu memasang paket eksternal apa pun.

## 1. Peladen Web + SQLite Lengkap

```gurindam
ambik { buatPeladen, loloskanHtml } daghi "gurindam:web"
ambik { bukakBasisdata } daghi "gurindam:basisdata"
ambik { uuid } daghi "gurindam:kripto"

tetap db = bukakBasisdata("data_portal.sqlite")
db.eksekusi("CREATE TABLE IF NOT EXISTS berita (id TEXT PRIMARY KEY, tajuk TEXT, isi TEXT)")

tetap peladen = buatPeladen()

# Menyajikan berkas statis (CSS, JS, gambar) dari folder ./publik
peladen.statis("/aset", "./publik")

peladen.ambik("/", (permintaan, balas) => {
    tetap daftar = db.ambikSemuo("SELECT id, tajuk, isi FROM berita")
    taghuk kartu = ""
    untok b dalam daftar {
        kartu += `<article><h2>${loloskanHtml(b.tajuk)}</h2><p>${loloskanHtml(b.isi)}</p></article>`
    }
    balas.html(`<!DOCTYPE html><html><body><h1>Berita Riau</h1>${kartu}</body></html>`)
})

peladen.kighim("/api/berita", serentak (permintaan, balas) => {
    tetap badan = tunggu permintaan.isiJson()
    tetap idBaghu = uuid()
    db.jalankan("INSERT INTO berita (id, tajuk, isi) VALUES (?, ?, ?)", [idBaghu, badan.tajuk, badan.isi])
    balas.status(201).json({ id: idBaghu, status: "berhasil" })
})

tetap info = tunggu peladen.hidupkan(3000)
cakap(`Peladen berjalan di ${info.alamat}`)
```

## 2. Menghubungkan ke API Modern / Layanan AI Eksternal

Gunakan `ambikUrl` atau `kighimJson` untuk berkomunikasi dengan layanan REST, Webhook, atau API eksternal secara asinkron:

```gurindam
ambik { kighimJson } daghi "gurindam:web"
ambik { lingkungan } daghi "gurindam:sistem"

tetap kunciApi = lingkungan("API_KUNCI") ?? ""
tetap respons = tunggu kighimJson("https://api.contoh.id/v1/kirim", {
    pesan: "Halo daghi Gurindam!"
}, {
    authorization: `Bearer ${kunciApi}`
})

kalau respons.ok {
    cakap("Balasan API:", respons.json)
}
```

## 3. Interop Langsung dengan Modul `node:*` dan Paket `npm:*`

```gurindam
ambik jalur daghi "node:path"
cakap("Jalur gabungan:", jalur.join("web", "aset", "gaya.css"))
```
