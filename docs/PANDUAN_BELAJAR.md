# Panduan Belajar Gurindam (Melayu Siak)

Selamat datang ke **Gurindam**! Panduan ini membimbing Anda dari program pertama hingga membangun aplikasi lengkap berbahasa Melayu Siak.

## 1. Program Pertama & Variabel

Gunakan `taghuk` untuk nilai yang boleh berubah, dan `tetap` untuk nilai konstan:

```gurindam
tetap daerah = "Siak Sri Indrapura"
taghuk tahun = 2026

cakap(`Selamat datang ke ${daerah} tahun ${tahun}!`)
```

## 2. Percabangan (`kalau` / `lain` & `pilih`)

```gurindam
taghuk nilai = 85

kalau nilai >= 90 {
    cakap("Cemerlang")
} lain kalau nilai >= 75 {
    cakap("Elok")
} lain {
    cakap("Cubo lagi")
}

pilih nilai {
    jikok 100 { cakap("Sempurno!") }
    jikok 85, 90 { cakap("Bagus nian") }
    bawaan { cakap("Tetap semangat") }
}
```

## 3. Perulangan (`selamo` & `untok`)

```gurindam
# Rentang inklusif 1..=5 dan eksklusif 1..5
untok i dalam 1..=5 {
    kalau i == 3 { lanjut }
    cakap("Langkah ke-", i)
}

tetap buah = ["Durian", "Manggis", "Rambutan"]
untok b dalam buah {
    cakap("Buah Riau:", b)
}

tetap harga = { durian: 35000, manggis: 18000 }
untok namo, nilai dalam harga {
    cakap(`${namo} => Rp ${nilai}`)
}
```

## 4. Fungsi, Lambda & Pipa (`|>`)

```gurindam
buat kuadrat(x: Angko) -> Angko {
    balek x * x
}

tetap hasil = [1, 2, 3, 4]
    .petakan(n => kuadrat(n))
    .saring(n => n > 4)
    |> (sen => sen.lipat((a, b) => a + b, 0))

cakap("Total:", hasil)
```

## 5. OOP Ringan dengan `ghupo`

```gurindam
ghupo Perahu {
    taghuk namo: Teks
    buat mula(namo: Teks) { dighi.namo = namo }
    buat belayar() -> Teks { balek `${dighi.namo} belayar di Sungai Siak.` }
}

tetap lancang = baghu Perahu("Lancang Kuning")
cakap(lancang.belayar())
```

## 6. Menangani Masalah (`cubo` / `tangkap` / `kenapo`)

```gurindam
cubo {
    campak "Koneksi terputus" mengapo "Peladen sedang dipelihara"
} tangkap (e) {
    cakap(kenapo e)
}
```
