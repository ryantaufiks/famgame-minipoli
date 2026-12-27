"""Satu sumber data permainan. Semua harga, sewa, dan isi kartu adalah rancangan sendiri."""
import json

# ---- UBAH DI SINI: nama pemain dan hewan pilihannya (hewan ke-5 menjadi cadangan) ----
PEMAIN = [("Pemain 1", "Singa", "merah"), ("Pemain 2", "Harimau", "biru"),
          ("Pemain 3", "Rubah", "hijau"), ("Pemain 4", "Kelinci", "kuning")]
HEWAN = ["Singa", "Harimau", "Rubah", "Kelinci", "Panther"]

P = lambda n, c, h: ("negara", n, c, h)
SQUARES = [
    ("sudut", "START", None, 0), P("Indonesia", "cokelat", 600), ("dana", "Dana Umum", None, 0), P("Malaysia", "cokelat", 700),
    ("pajak", "Pajak Jalan", None, 1000), ("stasiun", "Bandara Changi", None, 2000), P("Singapura", "biru_muda", 1000),
    ("kesempatan", "Kesempatan", None, 0), P("Hong Kong", "biru_muda", 1100), P("Taiwan", "biru_muda", 1200),
    ("sudut", "PENJARA", None, 0), P("Filipina", "pink", 1400), ("usaha", "Perusahaan Listrik", None, 1500), P("Thailand", "pink", 1500),
    P("Vietnam", "pink", 1600), ("stasiun", "Terminal Bis Tokyo", None, 2000), P("Jepang", "oranye", 1800),
    ("dana", "Dana Umum", None, 0), P("Korea", "oranye", 1900), P("India", "oranye", 2000),
    ("sudut", "PARKIR BEBAS", None, 0), P("RRC", "merah", 2200), ("kesempatan", "Kesempatan", None, 0), P("Uni Soviet", "merah", 2300),
    P("Italia", "merah", 2400), ("stasiun", "Stasiun London", None, 2000), P("Inggris", "kuning", 2600), P("Prancis", "kuning", 2700),
    ("usaha", "Perusahaan Air", None, 1500), P("Belanda", "kuning", 2800),
    ("sudut", "MASUK PENJARA", None, 0), P("Kanada", "hijau", 3000), P("Amerika Serikat", "hijau", 3100), ("dana", "Dana Umum", None, 0),
    P("Brasil", "hijau", 3200), ("stasiun", "Pelabuhan Sydney", None, 2000), ("kesempatan", "Kesempatan", None, 0),
    P("Australia", "biru_tua", 3600), ("pajak", "Pajak Istimewa", None, 1500), P("Afrika", "biru_tua", 4000),
]
GAJI = 2000

# nominal: (warna kertas, terbilang)
UANG = {10: ("u10", "SEPULUH"), 20: ("u20", "DUA PULUH"), 50: ("u50", "LIMA PULUH"), 100: ("u100", "SERATUS"),
        200: ("u200", "DUA RATUS"), 500: ("u500", "LIMA RATUS"), 1000: ("u1000", "SERIBU"), 5000: ("u5000", "LIMA RIBU")}

# (teks, aksi, nilai)
KESEMPATAN = [
    ("Maju ke START. Terima $ 2.000.", "maju_ke", 0),
    ("Saatnya safari! Maju ke AFRIKA.", "maju_ke", 39),
    ("Musim sakura tiba. Maju ke JEPANG. Jika lewat START, terima $ 2.000.", "maju_ke", 16),
    ("Naik kereta ke STASIUN LONDON. Jika lewat START, terima $ 2.000.", "maju_ke", 25),
    ("Belanja akhir pekan. Maju ke SINGAPURA. Jika lewat START, terima $ 2.000.", "maju_ke", 6),
    ("Maju ke terminal terdekat. Jika sudah dimiliki, bayar sewa dua kali lipat.", "terminal_terdekat", 2),
    ("Ketinggalan pesawat. Mundur 3 petak.", "mundur", 3),
    ("Paspor kedaluwarsa. Langsung MASUK PENJARA, tanpa melewati START.", "penjara", 0),
    ("BEBAS DARI PENJARA. Simpan kartu ini sampai dipakai atau dijual.", "bebas_penjara", 0),
    ("Fotomu menang lomba dunia. Terima $ 1.000.", "terima", 1000),
    ("Video liburanmu viral. Terima $ 1.500.", "terima", 1500),
    ("Bank membagikan dividen. Terima $ 500.", "terima", 500),
    ("Kena tilang di luar negeri. Bayar $ 150.", "bayar", 150),
    ("Koper hilang di bandara. Bayar $ 300.", "bayar", 300),
    ("Giliranmu mentraktir. Bayar $ 250 kepada setiap pemain.", "bayar_tiap_pemain", 250),
    ("Renovasi bangunan. Bayar $ 250 per rumah dan $ 1.000 per hotel.", "bayar_bangunan", [250, 1000]),
]
DANA_UMUM = [
    ("Maju ke START. Terima $ 2.000.", "maju_ke", 0),
    ("Bank salah hitung dan kamu untung. Terima $ 2.000.", "terima", 2000),
    ("THR cair! Terima $ 1.000.", "terima", 1000),
    ("Kamu menerima warisan. Terima $ 1.000.", "terima", 1000),
    ("Panen raya berhasil. Terima $ 500.", "terima", 500),
    ("Kelebihan pajak dikembalikan. Terima $ 200.", "terima", 200),
    ("Juara dua lomba 17 Agustus. Terima $ 100.", "terima", 100),
    ("Kamu berulang tahun. Terima $ 100 dari setiap pemain.", "terima_tiap_pemain", 100),
    ("Menang arisan. Terima $ 500 dari setiap pemain.", "terima_tiap_pemain", 500),
    ("BEBAS DARI PENJARA. Simpan kartu ini sampai dipakai atau dijual.", "bebas_penjara", 0),
    ("Terlibat perkara. Langsung MASUK PENJARA, tanpa melewati START.", "penjara", 0),
    ("Biaya dokter. Bayar $ 500.", "bayar", 500),
    ("Biaya rumah sakit. Bayar $ 1.000.", "bayar", 1000),
    ("Uang sekolah anak. Bayar $ 750.", "bayar", 750),
    ("Sumbangan gotong royong. Bayar $ 200.", "bayar", 200),
    ("Iuran perbaikan jalan. Bayar $ 300 per rumah dan $ 900 per hotel.", "bayar_bangunan", [300, 900]),
]


def rp(n):
    return "$ " + f"{n:,}".replace(",", ".")


def deed(i):
    """Isi kartu hak milik petak i."""
    kind, name, col, h = SQUARES[i]
    d = {"petak": i, "jenis": kind, "nama": name, "warna": col, "harga": h, "hipotek": h // 2, "tebus": round(h * .55 / 10) * 10}
    if kind == "negara":
        t = (h - 600) / 3400
        mul = [(.05, .125), (.18, .5), (.5, 1.5), (1.5, 3.5), (2.7, 4.25), (4.2, 5)]
        d["sewa"] = [int(round(h * (a + (b - a) * t) / 10) * 10) for a, b in mul]
        d["biaya_bangun"] = (i // 10 + 1) * 500
    elif kind == "stasiun":
        d["sewa"] = [250, 500, 1000, 2000]
    else:
        d["pengali_dadu"] = [40, 100]
    return d


DEEDS = [deed(i) for i, s in enumerate(SQUARES) if s[0] in ("negara", "stasiun", "usaha")]


def export(path):
    out = {"gaji_start": GAJI, "hewan": HEWAN, "maks_pemain": 4, "pecahan_uang": list(UANG),
           "petak": [{"petak": i, "jenis": k, "nama": n, "warna": c, "nilai": h} for i, (k, n, c, h) in enumerate(SQUARES)],
           "hak_milik": DEEDS,
           "kesempatan": [{"teks": t, "aksi": a, "nilai": v} for t, a, v in KESEMPATAN],
           "dana_umum": [{"teks": t, "aksi": a, "nilai": v} for t, a, v in DANA_UMUM]}
    with open(path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
