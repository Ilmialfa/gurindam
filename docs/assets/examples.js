export const PLAYGROUND_EXAMPLES = [
  {
    id: "salam-siak",
    judul: "1. Salam Melayu Siak",
    kode: `# Program pertamo berbahaso Melayu Dialek Siak (Riau, Indonesia)
tetap namo: Teks = "Awang"
tetap kampung: Teks = "Siak Sri Indrapura"
taghuk umugh: Angko = 22

buat sapaOghang(oghang: Teks, asal: Teks) -> Teks {
    balek \`Assalamu'alaikum, \${oghang} daghi \${asal}!\`
}

cakap(sapaOghang(namo, kampung))
cakap(\`Umugh \${namo} kini \${umugh} tahun.\`)

kalau umugh >= 18 {
    cakap("Oghang ni sudah cukup umugh untok berkaryo.")
} lain {
    cakap("Masih belaja di bangku sekolah.")
}
`,
  },
  {
    id: "gurindam-12",
    judul: "2. Gurindam 12 & Pilih",
    kode: `# Terinspirasi Gurindam Dua Belas karya Raja Ali Haji
buat nasihatPasal(pasal: Angko) -> Teks {
    pilih pasal {
        jikok 1 { balek "Barang siapa tiada memegang agama, sekali-kali tiada boleh dibilangkan nama." }
        jikok 2 { balek "Barang siapa mengenal yang empat, maka ia itulah orang yang ma'rifat." }
        jikok 3 { balek "Apabila terpelihara mata, sedikitlah cita-cita." }
        jikok 5 { balek "Jika hendak mengenal orang berbangsa, lihat kepada budi dan bahasa." }
        bawaan { balek "Peliharalah lidah dan budi pekerti di tanah Melayu." }
    }
}

untok p dalam [1, 2, 3, 5, 12] {
    cakap(\`Pasal \${p}: \${nasihatPasal(p)}\`)
}
`,
  },
  {
    id: "oop-ghupo",
    judul: "3. OOP: Ghupo Oghang & Waghis",
    kode: `# Pemrograman Berorientasi Objek dengan ghupo, waghis, mula, dighi, induk, baghu
ghupo Oghang {
    taghuk namo: Teks
    taghuk daerah: Teks

    buat mula(namo: Teks, daerah: Teks) {
        dighi.namo = namo
        dighi.daerah = daerah
    }

    buat perkenalkan() -> Teks {
        balek \`Namo ambo \${dighi.namo}, asal daghi \${dighi.daerah}.\`
    }
}

ghupo Pelaja waghis Oghang {
    taghuk bidang: Teks

    buat mula(namo: Teks, daerah: Teks, bidang: Teks) {
        induk.mula(namo, daerah)
        dighi.bidang = bidang
    }

    buat perkenalkan() -> Teks {
        balek \`\${induk.perkenalkan()} Ambo menekuni bidang \${dighi.bidang}.\`
    }
}

tetap atan = baghu Pelaja("Atan", "Mempura, Siak", "Kompilator & Web")
cakap(atan.perkenalkan())
`,
  },
  {
    id: "kenapo-mengapo",
    judul: "4. Sebab-Akibat: Kenapo & Mengapo",
    kode: `# Penanganan galat sebab-akibat asli Gurindam: campak ... mengapo ... & kenapo
buat bagikanHasil(jumlah: Angko, oghang: Angko) -> Angko {
    kalau oghang <= 0 {
        campak "Tak biso membagi hasil panen" mengapo "Jumlah oghang penerima mesti lebih daghi nol"
    }
    balek jumlah / oghang
}

cubo {
    cakap("Berhasil bagi:", bagikanHasil(100, 4))
    cakap("Cubo bagi nol:")
    cakap(bagikanHasil(100, 0))
} tangkap (masalah) {
    cakap("Tertangkap masalah!")
    cakap(kenapo masalah)
} sudahnyo {
    cakap("Proses pembagian selesai diperikso.")
}
`,
  },
  {
    id: "pipa-fungsional",
    judul: "5. Pipa Fungsional (|>)",
    kode: `# Pengolahan Senaghai dengan pipa |> dan fungsi panah =>
buat kaliDuo(senaghai: Senaghai<Angko>) {
    balek senaghai.petakan(x => x * 2)
}

buat saringBesa(senaghai: Senaghai<Angko>, batas: Angko) {
    balek senaghai.saring(x => x > batas)
}

buat jumlahkan(senaghai: Senaghai<Angko>) -> Angko {
    balek senaghai.lipat((acc, x) => acc + x, 0)
}

tetap angko = 1..=10
tetap hasil = angko
    |> kaliDuo
    |> saringBesa(10)
    |> jumlahkan

cakap("Deret awal  :", angko)
cakap("Total akhir :", hasil)
`,
  },
  {
    id: "tipe-opsional",
    judul: "6. Pengetikan Bertahap & Jenis",
    kode: `# Tipe data opsional, jenis (alias), dan gabungan tipe (|)
jenis Identitas = { namo: Teks, umugh: Angko, gelar?: Teks }

buat sapaRasmi(namo: Teks, gelar: Teks?) -> Teks {
    tetap panggilan = gelar ?? "Saudaro"
    balek \`Selamat datang, \${panggilan} \${namo}!\`
}

cakap(sapaRasmi("Zulkifli", "Datuk"))
cakap(sapaRasmi("Mariam", kosong))

# Cubo ubah "10" jadi teks misal \`"sepuluh"\` lalu tekan "Perikso Tipe"!
tetap angkaTegas: Angko = 42
cakap("Nilai tegas:", angkaTegas)
`,
  },
  {
    id: "json-matematika",
    judul: "7. Modul JSON & Matematika",
    kode: `ambik { PI, akar, bulat, acakBulat } daghi "gurindam:matematika"
ambik { jadikanTeks, urai } daghi "gurindam:json"

buat luasBulatan(jari: Angko) -> Angko {
    balek bulat(PI * (jari ** 2) * 100) / 100
}

tetap data = {
    kota: "Siak Sri Indrapura",
    istana: "Asserayah Al-Hasyimiah",
    luasTaman: luasBulatan(14),
    akar144: akar(144),
    undi: acakBulat(1, 99)
}

tetap teksJson = jadikanTeks(data, betol)
cakap(teksJson)
tetap balik = urai(teksJson)
cakap("Istana:", balik.istana)
`,
  },
  {
    id: "komponen-html",
    judul: "8. Pembangun HTML Melayu",
    kode: `# Membuat potongan komponen HTML antarmuko web secara bersih
buat kadBerita(tajuk: Teks, ringkas: Teks, tag: Senaghai<Teks>) -> Teks {
    tetap lencana = tag.petakan(t => \`<span>#\${t}</span>\`).gabung(" ")
    balek \`<article class="kad">
  <h3>\${tajuk}</h3>
  <p>\${ringkas}</p>
  <div>\${lencana}</div>
</article>\`
}

tetap html = kadBerita(
    "Festival Sungai Siak",
    "Menyambut warisan budayo dan teknologi anak negeri Riau.",
    ["Siak", "Riau", "Gurindam"]
)
cakap(html)
`,
  },
  {
    id: "fibonacci",
    judul: "9. Rekursi & Algoritma",
    kode: `# Deret Fibonacci & pemeriksaan bilangan prima
buat fib(n: Angko) -> Angko {
    kalau n <= 1 { balek n }
    balek fib(n - 1) + fib(n - 2)
}

buat primaKo(n: Angko) -> Logika {
    kalau n < 2 { balek salah }
    taghuk i = 2
    selamo i * i <= n {
        kalau n % i == 0 { balek salah }
        i += 1
    }
    balek betol
}

tetap deret = (0..=10).petakan(i => fib(i))
tetap daftarPrima = (1..=30).saring(n => primaKo(n))

cakap("Fibonacci 0..10 :", deret)
cakap("Prima 1..30     :", daftarPrima)
`,
  },
  {
    id: "pengujian-mandiri",
    judul: "10. Pengujian Mandiri (gurindam:uji)",
    kode: `ambik { kelompok, uji, samokan, pastikanBetol, pastikanGagal } daghi "gurindam:uji"

kelompok("Aritmetika & Teks Melayu Siak", () => {
    uji("menghitung kuadrat dengan benar", () => {
        samokan(5 ** 2, 25)
    })

    uji("manipulasi teks logat Siak", () => {
        tetap kato = "oghang siak".besa()
        samokan(kato, "OGHANG SIAK")
        pastikanBetol(kato.ado("SIAK"))
    })

    uji("menangkap masalah dengan mengapo", () => {
        pastikanGagal(() => {
            campak "Akses ditolak" mengapo "Kunci salah"
        })
    })
})
`,
  },
];
