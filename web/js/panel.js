// Tampilan keputusan, aset, dan tukar. Dipakai bersama oleh layar TV dan HP.
import { rp, DENDA, NAIK } from "./aturan.js";

export const WARNA = [["Merah", "#c8282d", "#fff"], ["Biru", "#2461c9", "#fff"], ["Hijau", "#1f9a50", "#fff"], ["Kuning", "#f5c928", "#1a1a22"], ["Ungu", "#8a3fc0", "#fff"]];
export const MAKS_PEMAIN = WARNA.length;
export const KOMPLEKS = { cokelat: "#8b5130", biru_muda: "#7cc8ec", pink: "#d9478f", oranye: "#ee8322", merah: "#c8282d", kuning: "#f5c928", hijau: "#1f9a50", biru_tua: "#2a48c4" };
export const warnaPetak = h => KOMPLEKS[h.warna] ?? (h.jenis === "stasiun" ? "#8d93a3" : "#e6dfcf");
export const jam = ms => { const d = Math.ceil(ms / 1000); return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, "0")}`; };
export const teksSisa = S => S.sisa === null || S.sisa === undefined || S.fase === "tamat" ? "" : S.habis ? "Putaran terakhir" : `Sisa ${jam(S.sisa)}`;
export const el = (t, isi, k) => { const e = document.createElement(t); if (isi !== undefined) e.textContent = isi; if (k) e.className = k; return e; };
export const tombol = (teks, f, k, mati) => { const b = el("button", teks, k); b.type = "button"; b.onclick = f; b.disabled = !!mati; return b; };
export const beriIkon = (b, n) => { if (n) b.dataset.ikon = n; else delete b.dataset.ikon; return b; };
/** Ikon tombol keputusan menurut jenis aksinya; gambarnya ada di tombol.css. */
export const IKON = { lempar: "dadu", denda: "uang", bebas: "kunci", beli: "rumah", tidak: "silang", lewati: "palu", tetap: "centang", tawar: "palu", mundur: "silang", terima: "centang", tolak: "silang", bayar: "uang", bangkrut: "silang", selesai: "centang" };
/** Tombol yang baru bekerja setelah ditekan dua kali. */
export function tombolYakin(b, f, tanya = "Yakin? Tekan lagi") {
  const asli = b.textContent; let siap = 0;
  b.onclick = () => {
    if (siap) { clearTimeout(siap); siap = 0; b.textContent = asli; return f(); }
    b.textContent = tanya; siap = setTimeout(() => { siap = 0; b.textContent = asli; }, 3500);
  };
  return b;
}
/** "Uang $ 9.000, tanah $ 3.000, bangunan $ 500" */
export const teksRincian = r => [`Uang ${rp(r.uang)}`, ...(r.tanah ? [`tanah ${rp(r.tanah)}`] : []), ...(r.bangunan ? [`bangunan ${rp(r.bangunan)}`] : [])].join(", ");
const bangunan = m => m.g ? "Digadaikan" : m.b === 5 ? "Hotel" : m.b ? `${m.b} rumah` : "";
const paket = (A, x) => [...x.petak.map(i => A.H[i].nama), ...(x.uang ? [rp(x.uang)] : []), ...(x.kartu ? [`${x.kartu} kartu bebas penjara`] : [])].join(", ") || "tidak ada";

/** Keputusan yang harus diambil pelaku saat ini. Tombol pertama = pilihan utama. */
export function pilihan(A) {
  const S = A.S, t = A.tahap, p = A.pelaku;
  if (p === null) return { judul: S.seri ? `${S.seri.map(x => A.nama(x)).join(" dan ")} seri!` : `${A.nama(S.menang)} menang!`, ket: S.habis || S.diakhiri ? `${S.diakhiri ? "Permainan diakhiri" : "Waktu habis"}. Kekayaan ${rp(A.kekayaan(S.menang))}` : "", tombol: [] };
  const P = S.pemain[p], n = A.nama(p);
  if (t === "lempar") return {
    judul: P.penjara ? `${n} di penjara` : S.kembar ? `Kembar! ${n} lempar lagi` : `Giliran ${n}`,
    ket: P.penjara ? `Percobaan ${P.penjara} dari 3. Kembar berarti bebas.` : "",
    tombol: [{ teks: "Lempar dadu", a: { t: "lempar" } }, ...(P.penjara ? [{ teks: `Bayar denda ${rp(DENDA)}`, a: { t: "denda" }, mati: P.uang < DENDA }] : []), ...(P.penjara && P.kartu.length ? [{ teks: "Pakai kartu bebas", a: { t: "bebas" } }] : [])],
  };
  if (t === "beli") { const h = A.H[P.petak]; return { judul: `Beli ${h.nama}?`, ket: P.uang < h.harga ? `Uangmu kurang ${rp(h.harga - P.uang)}. Kamu bisa menggadaikan aset.` : `Sisa uang ${rp(P.uang - h.harga)}`, tombol: [{ teks: `Beli ${rp(h.harga)}`, a: { t: "beli" }, mati: P.uang < h.harga }, { teks: "Tidak beli", a: { t: "tidak" } }, { teks: "Lelang", a: { t: "lewati" } }] }; }
  if (t === "parkir") return { judul: `Parkir Bebas! ${n} bebas pilih tempat`, ket: `Lewat START tetap dapat gaji ${rp(A.D.gaji_start)}.`, tombol: [{ teks: "Tetap di sini", a: { t: "tetap" } }] };
  if (t === "lelang") {
    const L = S.lelang;
    return { judul: `Lelang ${A.H[L.petak].nama}: ${n} menawar`, ket: L.penawar === null ? "Belum ada tawaran" : `Tertinggi ${rp(L.tawaran)} oleh ${A.nama(L.penawar)}`,
      tombol: [...[NAIK, NAIK * 5, NAIK * 10].map(k => ({ teks: rp(L.tawaran + k), a: { t: "tawar", n: L.tawaran + k }, mati: P.uang < L.tawaran + k })), { teks: "Mundur", a: { t: "mundur" } }] };
  }
  if (t === "dagang") { const d = S.dagang; return { judul: `${A.nama(d.dari)} menawari ${n}`, ket: `${n} menerima: ${paket(A, d.beri)}. ${n} memberi: ${paket(A, d.minta)}.`, tombol: [{ teks: "Terima", a: { t: "terima" } }, { teks: "Tolak", a: { t: "tolak" } }] }; }
  if (t === "bayar") {
    const u = S.utang[0], kurang = u.jumlah - P.uang;
    return { judul: `${n} harus membayar ${rp(u.jumlah)}`, ket: `${u.alasan}${u.ke === null ? "" : `, kepada ${A.nama(u.ke)}`}. ` + (kurang <= 0 ? "Uangnya sudah cukup." : `Kurang ${rp(kurang)}. ` + (A.daya(p) >= u.jumlah ? "Jual bangunan atau gadaikan aset." : "Aset tidak cukup, kecuali ada yang mau menukar.")),
      tombol: [{ teks: `Bayar ${rp(u.jumlah)}`, a: { t: "bayar" }, mati: kurang > 0 }, { teks: "Bangkrut", a: { t: "bangkrut" }, yakin: true }] };
  }
  return { judul: `${n} di ${P.penjara ? "penjara" : A.D.petak[P.petak].nama}`, ket: "", tombol: [{ teks: "Selesai giliran", a: { t: "selesai" } }] };
}

/** Panel aset dan tukar milik pemain i. kirim(aksi) menjalankan aksi. */
export class Panel {
  constructor(wadah, kirim) { this.w = wadah; this.kirim = kirim; this.buka = null; this.baru(); }
  baru() { this.ke = null; this.beri = { uang: 0, kartu: 0, petak: [] }; this.minta = { uang: 0, kartu: 0, petak: [] }; }
  gambar(A, i, tab) {
    this.A = A; this.i = i; this.tab = tab;
    const g = this.w.scrollTop;
    this.w.replaceChildren(...(tab === "tujuan" ? this.tujuan() : tab === "tukar" ? this.tukar() : this.aset()));
    this.w.scrollTop = g;
  }
  ulang() { this.gambar(this.A, this.i, this.tab); }

  aset() {
    const { A, i } = this, P = A.S.pemain[i], L = A.punya(i).sort((a, b) => a - b), isi = [];
    const nilai = el("p", undefined, "ringkas");
    nilai.append(el("span", "Uang yang bisa dikumpulkan"), el("b", rp(A.daya(i))));
    isi.push(nilai);
    if (P.kartu.length) isi.push(el("p", `Kartu bebas penjara: ${P.kartu.length}`, "ringkas"));
    if (!L.length) isi.push(el("p", "Belum punya aset.", "kosong"));
    for (const j of L) {
      const h = A.H[j], m = A.S.milik[j], kotak = el("div", undefined, "aset" + (m.g ? " gadai" : "")), b = tombol(undefined, () => { this.buka = this.buka === j ? null : j; this.ulang(); }, "baris");
      kotak.style.setProperty("--k", warnaPetak(h));
      const ket = m.g ? "Digadaikan" : [bangunan(m), h.jenis === "usaha" ? `Sewa dadu × ${rp(A.sewa(j, 1))}` : `Sewa ${rp(A.sewa(j))}`].filter(Boolean).join(", ");
      const kiri = el("span"); kiri.append(el("b", h.nama), el("small", ket));
      b.append(kiri, el("small", h.jenis === "negara" && A.lengkap(j) ? "Lengkap" : `${A.kelompok(j).filter(x => A.S.milik[x]?.p === i).length}/${A.kelompok(j).length}`));
      b.ariaExpanded = this.buka === j;
      kotak.append(b);
      if (this.buka === j) {
        const aksi = el("div", undefined, "aksi-aset"), alasan = new Set();
        const tambah = (teks, t, a) => { aksi.append(tombol(teks, () => this.kirim({ t, i: j }), "", a)); if (a) alasan.add(a); };
        if (h.jenis === "negara" && A.lengkap(j) && m.b < 5) tambah(`${m.b === 4 ? "Bangun hotel" : "Bangun rumah"}, ${rp(h.biaya_bangun)}`, "bangun", A.alasanBangun(i, j));
        if (m.b) tambah(`${m.b === 5 ? "Jual hotel" : "Jual rumah"}, dapat ${rp(h.biaya_bangun / 2)}`, "jual", A.alasanJual(i, j));
        else if (!m.g) tambah(`Gadaikan, dapat ${rp(h.hipotek)}`, "gadai", A.alasanGadai(i, j));
        if (m.g) tambah(`Tebus, ${rp(h.tebus)}`, "tebus", A.alasanTebus(i, j));
        if (alasan.size) aksi.append(el("small", [...alasan].join(". ")));
        kotak.append(aksi);
      }
      isi.push(kotak);
    }
    return isi;
  }

  /** Memilih petak dari Parkir Bebas: tekan petaknya, lalu tekan tombol di atas. */
  tujuan() {
    const { A, i } = this, S = A.S, kunci = `${S.ronde}-${S.giliran}-${S.kembar}`, d = S.dadu ? S.dadu[0] + S.dadu[1] : 7;
    if (this.mauDi !== kunci) { this.mauDi = kunci; this.mau = null; }
    const ket = j => {
      const h = A.H[j], m = S.milik[j], q = A.D.petak[j];
      return !h ? (q.jenis === "pajak" ? `Bayar ${rp(q.nilai)}` : j === 0 ? `Gaji ${rp(A.D.gaji_start)}` : j === 10 ? "Hanya lewat" : "Ambil kartu")
        : !m ? `Harga ${rp(h.harga)}` : m.p === i ? "Milikmu" : m.g ? "Digadaikan, gratis" : `Sewa ${rp(A.sewa(j, d))} ke ${A.nama(m.p)}`;
    };
    const pergi = tombol(this.mau === null ? "Pilih petak di bawah" : `Pergi ke ${A.D.petak[this.mau].nama}`, () => this.kirim({ t: "pergi", i: this.mau }), "utama pergi", this.mau === null); beriIkon(pergi, "tujuan");
    const kotak = el("div", undefined, "tujuan");
    for (let k = 1; k < 40; k++) {                             // urut dari petak terdekat di depan
      const j = (20 + k) % 40;
      if (!A.bisaDituju(j)) continue;
      const b = tombol(undefined, () => { this.mau = j; this.ulang(); }, "petak-tuju");
      b.style.setProperty("--k", A.H[j] ? warnaPetak(A.H[j]) : "#d79f35");
      b.append(el("b", A.D.petak[j].nama), el("small", ket(j))); b.ariaPressed = this.mau === j; kotak.append(b);
    }
    return [pergi, kotak];
  }

  tukar() {
    const { A, i } = this, lain = A.hidup.filter(x => x !== i);
    if (!lain.includes(this.ke)) { this.baru(); this.ke = lain.length === 1 ? lain[0] : null; }
    const isi = [], pilih = el("div", undefined, "jajar");
    for (const x of lain) { const b = tombol(A.nama(x), () => { this.baru(); this.ke = x; this.ulang(); }, "orang"); b.style.setProperty("--k", WARNA[x][1]); b.ariaPressed = x === this.ke; pilih.append(b); }
    isi.push(el("h3", "Tukar dengan"), pilih);
    if (this.ke === null) return isi;
    isi.push(...this.sisi("Kamu memberi", i, this.beri, this.minta), ...this.sisi(`${A.nama(this.ke)} memberi`, this.ke, this.minta, this.beri));
    const kosong = ![this.beri, this.minta].some(x => x.uang || x.kartu || x.petak.length), a = A.alasanTukar(i);
    isi.push(tombol("Ajukan tawaran", () => { const o = { t: "tukar", ke: this.ke, beri: this.beri, minta: this.minta }; this.baru(); this.kirim(o); }, "utama", a || kosong));
    if (a) isi.push(el("p", a, "kosong"));
    return isi;
  }
  sisi(judul, p, x, lawan) {
    const { A } = this, P = A.S.pemain[p], daftar = el("div", undefined, "jajar");
    x.petak = x.petak.filter(j => A.S.milik[j]?.p === p && A.bisaDitukar(j)); x.uang = Math.min(x.uang, P.uang); x.kartu = Math.min(x.kartu, P.kartu.length);
    for (const j of A.punya(p).filter(j => A.bisaDitukar(j)).sort((a, b) => a - b)) {
      const b = tombol(A.H[j].nama + (A.S.milik[j].g ? " (gadai)" : ""), () => { x.petak = x.petak.includes(j) ? x.petak.filter(k => k !== j) : [...x.petak, j]; this.ulang(); }, "keping");
      b.style.setProperty("--k", warnaPetak(A.H[j])); b.ariaPressed = x.petak.includes(j); daftar.append(b);
    }
    if (P.kartu.length) { const b = tombol("Kartu bebas penjara", () => { x.kartu = x.kartu ? 0 : 1; this.ulang(); }, "keping"); b.ariaPressed = !!x.kartu; daftar.append(b); }
    const uang = el("div", undefined, "uang"), ubah = n => { x.uang = Math.min(P.uang, Math.max(0, x.uang + n)); if (x.uang) lawan.uang = 0; this.ulang(); };
    uang.append(tombol("−1.000", () => ubah(-1000), "", !x.uang), tombol("−100", () => ubah(-100), "", !x.uang), el("b", rp(x.uang)), tombol("+100", () => ubah(100), "", x.uang >= P.uang), tombol("+1.000", () => ubah(1000), "", x.uang >= P.uang));
    return [el("h3", judul), ...(daftar.childNodes.length ? [daftar] : []), uang];
  }
}
