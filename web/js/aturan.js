// Mesin aturan. Tidak tahu apa pun tentang layar: menerima aksi, mengubah keadaan S, mengembalikan daftar kejadian.
// S hanya berisi data biasa sehingga bisa disimpan dan dikirim ke HP.
export const MODAL = 15000, DENDA = 500, NAIK = 100, MAKS_TUKAR = 3, PARKIR = 20;
export class Galat extends Error { }
const tolak = s => { throw new Galat(s); };
export const rp = n => "$\u00a0" + String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, ".");
const bulat = (n, min, maks) => Number.isInteger(n) && n >= min && n <= maks;
const KELOLA = ["lempar", "beli", "selesai", "bayar"];     // tahap saat pelaku boleh mengurus aset

export class Aturan {
  /** acak(n) = bilangan bulat 0..n-1. Boleh null bila hanya untuk membaca keadaan (di HP). */
  constructor(D, acak, S) {
    this.D = D; this.acak = acak; this.S = S; this.ev = [];
    this.H = {}; for (const h of D.hak_milik) this.H[h.petak] = h;
  }
  /** menit = batas waktu; 0 = main sampai bangkrut. Jamnya dijalankan layar lewat S.sisa (milidetik). */
  static baru(D, acak, pemain, menit = 0) {
    const kocok = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = acak(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return new Aturan(D, acak, {
      v: 1, pemain: pemain.map(p => ({ nama: p.nama, hewan: p.hewan, hp: p.hp, petak: 0, uang: MODAL, penjara: 0, kartu: [], bangkrut: false })),
      giliran: 0, ronde: 1, fase: "lempar", kembar: 0, dadu: null, milik: {}, dek: { kesempatan: kocok(D.kesempatan.length), dana: kocok(D.dana_umum.length) },
      utang: [], sesudah: null, lelang: null, dagang: null, tukarKe: 0, menang: null, sisa: menit ? menit * 60000 : null, habis: false, seri: null,
    });
  }

  // ---------------------------------------------------------------- membaca keadaan
  nama(p) { return this.S.pemain[p].nama.trim() || `Pemain ${p + 1}`; }
  get tahap() { const S = this.S; return S.fase === "tamat" ? "tamat" : S.dagang ? "dagang" : S.utang.length ? "bayar" : S.lelang ? "lelang" : S.fase; }
  /** Satu-satunya pemain yang boleh bertindak sekarang. */
  get pelaku() { const S = this.S; return { tamat: null, dagang: S.dagang?.ke, bayar: S.utang[0]?.p, lelang: S.lelang?.antre[0] }[this.tahap] ?? (S.fase === "tamat" ? null : S.giliran); }
  get hidup() { return this.S.pemain.map((_, i) => i).filter(i => !this.S.pemain[i].bangkrut); }
  kelompok(i) { const h = this.H[i]; return this.D.hak_milik.filter(x => x.jenis === h.jenis && x.warna === h.warna).map(x => x.petak); }
  punya(p) { return Object.keys(this.S.milik).map(Number).filter(i => this.S.milik[i].p === p); }
  lengkap(i) { const m = this.S.milik[i]; return !!m && this.kelompok(i).every(j => this.S.milik[j]?.p === m.p); }
  adaBangunan(i) { return this.kelompok(i).some(j => this.S.milik[j]?.b > 0); }
  sewa(i, dadu = 7) {
    const h = this.H[i], m = this.S.milik[i];
    if (!m || m.g) return 0;
    const n = this.kelompok(i).filter(j => this.S.milik[j]?.p === m.p).length;
    if (h.jenis === "stasiun") return h.sewa[n - 1];
    if (h.jenis === "usaha") return h.pengali_dadu[n - 1] * dadu;
    return m.b ? h.sewa[m.b] : h.sewa[0] * (this.lengkap(i) ? 2 : 1);
  }
  /** Uang tunai terbanyak yang bisa dikumpulkan tanpa menukar aset. */
  daya(p) { return this.punya(p).reduce((n, i) => n + (this.S.milik[i].g ? 0 : this.H[i].hipotek) + this.S.milik[i].b * (this.H[i].biaya_bangun ?? 0) / 2, this.S.pemain[p].uang); }

  /** Nilai untuk menentukan pemain terkaya: uang + harga tanah (yang digadaikan dikurangi nilai gadainya) + biaya bangunan. */
  kekayaan(p) { const r = this.rincian(p); return r.uang + r.tanah + r.bangunan; }
  rincian(p) { return this.punya(p).reduce((r, i) => { const h = this.H[i], m = this.S.milik[i]; r.tanah += h.harga - (m.g ? h.hipotek : 0); r.bangunan += m.b * (h.biaya_bangun ?? 0); return r; }, { uang: this.S.pemain[p].uang, tanah: 0, bangunan: 0 }); }
  peringkat() { return this.S.pemain.map((_, i) => i).sort((a, b) => this.S.pemain[a].bangkrut - this.S.pemain[b].bangkrut || this.kekayaan(b) - this.kekayaan(a)); }
  /** Waktu habis: permainan berakhir setelah putaran ini selesai, supaya jumlah giliran adil. Dipanggil layar, bukan pemain. */
  habiskan() { if (this.S.fase !== "tamat") { this.S.sisa = 0; this.S.habis = true; } }

  /** Pemain sepakat berhenti sekarang: tawaran dan lelang batal, utang dilunasi (yang tidak sanggup bangkrut), lalu yang terkaya menang. Dipanggil layar. */
  akhiri() {
    const S = this.S; this.ev = [];
    if (S.fase === "tamat") return this.ev;
    Object.assign(S, { dagang: null, lelang: null, sesudah: null, diakhiri: true });
    while (S.utang.length) {
      const u = S.utang[0];
      if (this.daya(u.p) < u.jumlah) { this.sita(u.p, u.ke); continue; }
      S.utang.shift();                                          // asetnya cukup: uang boleh minus, kekayaannya tetap tepat
      this.uang(u.p, -u.jumlah, u.alasan); if (u.ke !== null) this.uang(u.ke, u.jumlah, u.alasan);
    }
    this.tetapkanJuara();
    return this.ev;
  }
  tetapkanJuara() {
    const S = this.S, [a, ...L] = this.peringkat(), seri = L.filter(p => !S.pemain[p].bangkrut && this.kekayaan(p) === this.kekayaan(a));
    Object.assign(S, { fase: "tamat", menang: a, seri: seri.length ? [a, ...seri] : null });
    this.ev.push({ t: "menang", p: a });
  }

  // tiap fungsi alasan* mengembalikan null bila boleh, atau kalimat penyebabnya
  alasanKelola(p, i, tahap = KELOLA) {
    if (this.pelaku !== p || !tahap.includes(this.tahap)) return "Tunggu giliranmu";
    return Number.isInteger(i) && this.S.milik[i]?.p === p ? null : "Bukan milikmu";
  }
  alasanBangun(p, i) {
    const a = this.alasanKelola(p, i, ["lempar", "selesai"]), h = this.H[i], m = this.S.milik[i];
    return a ?? (h.jenis !== "negara" ? "Tidak bisa dibangun" : !this.lengkap(i) ? "Kompleks belum lengkap"
      : this.kelompok(i).some(j => this.S.milik[j].g) ? "Masih ada yang digadaikan" : m.b >= 5 ? "Sudah ada hotel"
        : this.kelompok(i).some(j => this.S.milik[j].b < m.b) ? "Bangun merata dulu" : this.S.pemain[p].uang < h.biaya_bangun ? "Uang tidak cukup" : null);
  }
  alasanJual(p, i) {
    return this.alasanKelola(p, i) ?? (!this.S.milik[i].b ? "Tidak ada bangunan" : this.kelompok(i).some(j => this.S.milik[j]?.b > this.S.milik[i].b) ? "Jual merata dulu" : null);
  }
  alasanGadai(p, i) { return this.alasanKelola(p, i) ?? (this.S.milik[i].g ? "Sudah digadaikan" : this.adaBangunan(i) ? "Jual bangunannya dulu" : null); }
  alasanTebus(p, i) { return this.alasanKelola(p, i, ["lempar", "selesai"]) ?? (!this.S.milik[i].g ? "Tidak digadaikan" : this.S.pemain[p].uang < this.H[i].tebus ? "Uang tidak cukup" : null); }
  alasanTukar(p) { return this.pelaku !== p || !["lempar", "selesai", "bayar"].includes(this.tahap) ? "Bisa menukar saat giliranmu" : this.S.tukarKe >= MAKS_TUKAR ? `Sudah ${MAKS_TUKAR} tawaran di giliran ini` : null; }
  /** Petak yang boleh dipilih dari Parkir Bebas: semua kecuali Parkir Bebas sendiri dan Masuk Penjara. */
  bisaDituju(i) { return bulat(i, 0, 39) && i !== PARKIR && i !== 30; }
  bisaDitukar(i) { return !!this.S.milik[i] && !this.adaBangunan(i); }

  // ---------------------------------------------------------------- aksi
  /** Menjalankan aksi a oleh pemain p. Bila melanggar aturan, melempar Galat dan S tidak berubah. */
  lakukan(p, a) {
    if (this.pelaku === null) tolak("Permainan sudah selesai");
    if (p !== this.pelaku) tolak("Belum giliranmu");
    const f = Object.hasOwn(AKSI, a?.t) && AKSI[a.t];
    if (!f) tolak("Aksi tidak dikenal");
    if (f.tahap && !f.tahap.includes(this.tahap)) tolak("Belum bisa sekarang");
    const lama = JSON.stringify(this.S);
    this.ev = [];
    try { f.jalan(this, p, a); } catch (e) { this.S = JSON.parse(lama); throw e; }
    return this.ev;
  }

  uang(p, n, alasan) { if (n) { this.S.pemain[p].uang += n; this.ev.push({ t: "uang", p, n, alasan }); } }
  kabar(teks) { this.ev.push({ t: "kabar", teks }); }
  ubahPetak(i) { this.ev.push({ t: "petak", i, m: this.S.milik[i] ? { ...this.S.milik[i] } : null }); }

  maju(n) {
    const P = this.S.pemain[this.S.giliran]; let jalur = [];
    const kirim = () => { if (jalur.length) this.ev.push({ t: "jalan", p: this.S.giliran, jalur }); jalur = []; };
    while (n-- > 0) { P.petak = (P.petak + 1) % 40; jalur.push(P.petak); if (!P.petak) { kirim(); this.uang(this.S.giliran, this.D.gaji_start, "Gaji START"); } }
    kirim();
  }
  mendarat(kali = 1) {
    const S = this.S, p = S.giliran, i = S.pemain[p].petak, q = this.D.petak[i], m = S.milik[i];
    if (this.H[i]) {
      if (!m) { S.fase = "beli"; return; }
      if (m.p !== p && !m.g) this.tagih(p, m.p, this.sewa(i, S.dadu[0] + S.dadu[1]) * kali, `Sewa ${q.nama}`);
    } else if (q.jenis === "pajak") this.tagih(p, null, q.nilai, q.nama);
    else if (q.jenis === "kesempatan" || q.jenis === "dana") return this.ambilKartu(q.jenis);
    else if (i === 30) return this.kePenjara();
    else if (i === PARKIR) { S.fase = "parkir"; return; }          // bebas memilih petak tujuan
    S.sesudah = { t: "akhir" }; this.teruskan();
  }
  ambilKartu(dek) {
    const S = this.S, p = S.giliran, P = S.pemain[p], no = S.dek[dek].shift(), k = this.D[dek === "dana" ? "dana_umum" : "kesempatan"][no], v = k.nilai;
    if (k.aksi === "bebas_penjara") P.kartu.push(dek); else S.dek[dek].push(no);
    this.ev.push({ t: "kartu", p, dek, teks: k.teks });
    const lain = this.hidup.filter(x => x !== p);
    switch (k.aksi) {
      case "maju_ke": this.maju((v - P.petak + 40) % 40 || 40); return this.mendarat();
      case "terminal_terdekat": this.maju((5 - P.petak % 10 + 10) % 10 || 10); return this.mendarat(v);
      case "mundur": {
        const jalur = []; for (let n = 0; n < v; n++) jalur.push(P.petak = (P.petak + 39) % 40);
        this.ev.push({ t: "jalan", p, jalur }); return this.mendarat();
      }
      case "penjara": return this.kePenjara();
      case "terima": this.uang(p, v, "Kartu"); break;
      case "bayar": this.tagih(p, null, v, "Kartu"); break;
      case "bayar_tiap_pemain": for (const x of lain) this.tagih(p, x, v, "Kartu"); break;
      case "terima_tiap_pemain": for (const x of lain) this.tagih(x, p, v, "Kartu"); break;
      case "bayar_bangunan": this.tagih(p, null, this.punya(p).reduce((n, i) => { const b = S.milik[i].b; return n + (b === 5 ? v[1] : b * v[0]); }, 0), "Biaya bangunan"); break;
      case "bebas_penjara": break;
      default: throw new Error("Kartu tidak dikenal: " + k.aksi);
    }
    S.sesudah = { t: "akhir" }; this.teruskan();
  }
  kePenjara() {
    const S = this.S, P = S.pemain[S.giliran];
    P.petak = 10; P.penjara = 1; S.kembar = 0;
    this.ev.push({ t: "penjara", p: S.giliran });
    this.akhir();
  }
  tagih(p, ke, jumlah, alasan) { if (jumlah > 0) this.S.utang.push({ p, ke, jumlah, alasan }); }
  /** Lunasi utang selama uangnya cukup, lalu lanjutkan langkah yang tertunda. */
  teruskan() {
    const S = this.S;
    while (S.utang.length && S.pemain[S.utang[0].p].uang >= S.utang[0].jumlah) {
      const u = S.utang.shift();
      this.uang(u.p, -u.jumlah, u.alasan);
      if (u.ke !== null) this.uang(u.ke, u.jumlah, u.alasan);
    }
    if (S.utang.length) return this.kabar(`${this.nama(S.utang[0].p)} kekurangan uang untuk ${S.utang[0].alasan}`);
    const s = S.sesudah; S.sesudah = null;
    if (s?.t === "jalan") { this.maju(s.n); this.mendarat(); } else if (s) this.akhir();
  }
  akhir() {
    const S = this.S, P = S.pemain[S.giliran];
    if (P.bangkrut) return this.giliranBerikut();
    S.fase = S.kembar && !P.penjara ? "lempar" : "selesai";
  }
  giliranBerikut() {
    const S = this.S, lama = S.giliran;
    do S.giliran = (S.giliran + 1) % S.pemain.length; while (S.pemain[S.giliran].bangkrut);
    if (S.giliran <= lama) {
      if (S.habis) {
        return this.tetapkanJuara();
      }
      S.ronde++;
    }
    Object.assign(S, { fase: "lempar", kembar: 0, dadu: null, tukarKe: 0 });
    this.ev.push({ t: "giliran", p: S.giliran });
  }
  cekLelang() {
    const S = this.S, L = S.lelang;
    L.antre = L.antre.filter(q => q === L.penawar || S.pemain[q].uang >= L.tawaran + NAIK);
    if (L.antre.length > 1 || (L.antre.length && L.penawar === null)) return;
    S.lelang = null;
    const n = this.D.petak[L.petak].nama;
    if (L.penawar === null) this.kabar(`${n} tidak terjual`);
    else {
      this.uang(L.penawar, -L.tawaran, `Lelang ${n}`);
      S.milik[L.petak] = { p: L.penawar, b: 0, g: false }; this.ubahPetak(L.petak);
      this.kabar(`${n} milik ${this.nama(L.penawar)}`);
    }
    this.akhir();
  }
  periksaPaket(p, x) {
    const P = this.S.pemain[p];
    if (!x || !bulat(x.uang, 0, 1e9) || !bulat(x.kartu, 0, 2) || !Array.isArray(x.petak) || new Set(x.petak).size !== x.petak.length) tolak("Tawaran tidak sah");
    if (x.uang > P.uang) tolak(`Uang ${this.nama(p)} tidak cukup`);
    if (x.kartu > P.kartu.length) tolak("Kartu bebas penjara tidak ada");
    for (const i of x.petak) if (!Number.isInteger(i) || this.S.milik[i]?.p !== p || !this.bisaDitukar(i)) tolak("Ada aset yang tidak bisa ditukar");
    return { uang: x.uang, kartu: x.kartu, petak: [...x.petak] };
  }
  /** Semua milik p berpindah ke penagih (atau bank), dan p keluar dari permainan. */
  sita(p, ke) {
    const S = this.S, P = S.pemain[p];
    for (const i of this.punya(p)) {
      const m = S.milik[i];
      if (m.b) this.uang(p, m.b * this.H[i].biaya_bangun / 2, "Bangunan dijual");
      if (ke === null) delete S.milik[i]; else S.milik[i] = { p: ke, b: 0, g: m.g };
      this.ubahPetak(i);
    }
    if (P.uang) { const n = P.uang; this.uang(p, -n, "Bangkrut"); if (ke !== null) this.uang(ke, n, `Dari ${this.nama(p)}`); }
    if (ke === null) for (const d of P.kartu) this.kembalikanKartu(d); else S.pemain[ke].kartu.push(...P.kartu);
    Object.assign(P, { kartu: [], bangkrut: true, penjara: 0 });
    S.utang = S.utang.filter(u => u.p !== p && u.ke !== p);
    this.ev.push({ t: "bangkrut", p, ke });
  }
  bangkrut(p, ke) {
    const S = this.S;
    this.sita(p, ke);
    if (this.hidup.length === 1) {
      Object.assign(S, { fase: "tamat", menang: this.hidup[0], utang: [], sesudah: null });
      this.ev.push({ t: "menang", p: S.menang });
      return;
    }
    if (p === S.giliran) S.sesudah = { t: "akhir" };
    this.teruskan();
  }
  kembalikanKartu(dek) { this.S.dek[dek].push(this.D[dek === "dana" ? "dana_umum" : "kesempatan"].findIndex(k => k.aksi === "bebas_penjara")); }
}

const boleh = a => { if (a) tolak(a); };
const AKSI = {
  lempar: {
    tahap: ["lempar"], jalan(A, p) {
      const S = A.S, P = S.pemain[p], d = S.dadu = [1 + A.acak(6), 1 + A.acak(6)], n = d[0] + d[1], kembar = d[0] === d[1];
      A.ev.push({ t: "dadu", p, d });
      if (P.penjara) {
        S.kembar = 0;
        if (kembar) { P.penjara = 0; A.kabar("Kembar! Bebas dari penjara"); }
        else if (P.penjara >= 3) { P.penjara = 0; A.tagih(p, null, DENDA, "Denda penjara"); S.sesudah = { t: "jalan", n }; return A.teruskan(); }
        else { P.penjara++; A.kabar("Tidak kembar. Tetap di penjara"); S.fase = "selesai"; return; }
      } else if (!kembar) S.kembar = 0;
      else if (++S.kembar === 3) { A.kabar("Tiga kali kembar!"); return A.kePenjara(); }
      A.maju(n); A.mendarat();
    },
  },
  denda: {
    tahap: ["lempar"], jalan(A, p) {
      const P = A.S.pemain[p];
      if (!P.penjara) tolak("Kamu tidak di penjara"); if (P.uang < DENDA) tolak("Uang tidak cukup");
      A.uang(p, -DENDA, "Denda penjara"); P.penjara = 0; A.ev.push({ t: "bebas", p });
    },
  },
  bebas: {
    tahap: ["lempar"], jalan(A, p) {
      const P = A.S.pemain[p];
      if (!P.penjara) tolak("Kamu tidak di penjara"); if (!P.kartu.length) tolak("Tidak punya kartu bebas penjara");
      A.kembalikanKartu(P.kartu.shift()); P.penjara = 0; A.ev.push({ t: "bebas", p });
    },
  },
  beli: {
    tahap: ["beli"], jalan(A, p) {
      const i = A.S.pemain[p].petak, h = A.H[i];
      if (A.S.pemain[p].uang < h.harga) tolak("Uang tidak cukup");
      A.uang(p, -h.harga, `Beli ${h.nama}`); A.S.milik[i] = { p, b: 0, g: false }; A.ubahPetak(i); A.akhir();
    },
  },
  lewati: {
    tahap: ["beli"], jalan(A, p) {
      const S = A.S, n = S.pemain.length, antre = S.pemain.map((_, k) => (p + k) % n).filter(q => !S.pemain[q].bangkrut);
      S.lelang = { petak: S.pemain[p].petak, tawaran: 0, penawar: null, antre };
      A.kabar(`${A.H[S.lelang.petak].nama} dilelang`); A.cekLelang();
    },
  },
  tidak: { tahap: ["beli"], jalan(A, p) { A.kabar(`${A.nama(p)} tidak membeli ${A.H[A.S.pemain[p].petak].nama}`); A.akhir(); } },
  pergi: {
    tahap: ["parkir"], jalan(A, p, a) {
      if (!A.bisaDituju(a.i)) tolak("Petak itu tidak bisa dipilih");
      A.kabar(`${A.nama(p)} memilih ke ${A.D.petak[a.i].nama}`); A.maju((a.i - PARKIR + 40) % 40); A.mendarat();
    },
  },
  tetap: { tahap: ["parkir"], jalan(A) { A.akhir(); } },
  tawar: {
    tahap: ["lelang"], jalan(A, p, a) {
      const L = A.S.lelang;
      if (!bulat(a.n, L.tawaran + NAIK, 1e9)) tolak("Tawaran terlalu rendah"); if (a.n > A.S.pemain[p].uang) tolak("Uang tidak cukup");
      L.tawaran = a.n; L.penawar = p; L.antre.push(L.antre.shift()); A.cekLelang();
    },
  },
  mundur: { tahap: ["lelang"], jalan(A) { A.S.lelang.antre.shift(); A.cekLelang(); } },
  bayar: { tahap: ["bayar"], jalan(A, p) { if (A.S.pemain[p].uang < A.S.utang[0].jumlah) tolak("Uangmu belum cukup"); A.teruskan(); } },
  bangkrut: { tahap: ["bayar"], jalan(A, p) { A.bangkrut(p, A.S.utang[0].ke); } },
  selesai: { tahap: ["selesai"], jalan(A) { A.giliranBerikut(); } },
  bangun: { jalan(A, p, a) { boleh(A.alasanBangun(p, a.i)); const m = A.S.milik[a.i]; A.uang(p, -A.H[a.i].biaya_bangun, m.b === 4 ? "Bangun hotel" : "Bangun rumah"); m.b++; A.ubahPetak(a.i); } },
  jual: { jalan(A, p, a) { boleh(A.alasanJual(p, a.i)); A.S.milik[a.i].b--; A.uang(p, A.H[a.i].biaya_bangun / 2, "Jual bangunan"); A.ubahPetak(a.i); } },
  gadai: { jalan(A, p, a) { boleh(A.alasanGadai(p, a.i)); A.S.milik[a.i].g = true; A.uang(p, A.H[a.i].hipotek, "Gadai"); A.ubahPetak(a.i); } },
  tebus: { jalan(A, p, a) { boleh(A.alasanTebus(p, a.i)); A.S.milik[a.i].g = false; A.uang(p, -A.H[a.i].tebus, "Tebus gadai"); A.ubahPetak(a.i); } },
  tukar: {
    jalan(A, p, a) {
      boleh(A.alasanTukar(p));
      if (!bulat(a.ke, 0, A.S.pemain.length - 1) || a.ke === p || A.S.pemain[a.ke].bangkrut) tolak("Pilih pemain lain");
      const beri = A.periksaPaket(p, a.beri), minta = A.periksaPaket(a.ke, a.minta), isi = x => x.uang + x.kartu + x.petak.length;
      if (!isi(beri) && !isi(minta)) tolak("Tawaran masih kosong");
      if (beri.uang && minta.uang) tolak("Uang cukup dari satu pihak");
      A.S.dagang = { dari: p, ke: a.ke, beri, minta }; A.S.tukarKe++;
      A.kabar(`${A.nama(p)} mengajukan tukar kepada ${A.nama(a.ke)}`);
    },
  },
  tolak: { tahap: ["dagang"], jalan(A) { const d = A.S.dagang; A.S.dagang = null; A.kabar(`${A.nama(d.ke)} menolak tawaran`); } },
  terima: {
    tahap: ["dagang"], jalan(A) {
      const S = A.S, { dari, ke, beri, minta } = S.dagang;
      A.periksaPaket(dari, beri); A.periksaPaket(ke, minta);
      S.dagang = null;
      for (const [a, b, x] of [[dari, ke, beri], [ke, dari, minta]]) {
        if (x.uang) { A.uang(a, -x.uang, "Tukar"); A.uang(b, x.uang, "Tukar"); }
        S.pemain[b].kartu.push(...S.pemain[a].kartu.splice(0, x.kartu));
        for (const i of x.petak) { S.milik[i].p = b; A.ubahPetak(i); }
      }
      A.kabar(`${A.nama(ke)} menerima tawaran`);
    },
  },
};
