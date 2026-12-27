// Layar permainan: pilih bidak, lalu memutar kejadian dari mesin aturan (aturan.js) di papan 3D.
import { Dunia, HEWAN, SEL, aset } from "./dunia.js";
import { Aturan, Galat, rp } from "./aturan.js";
import { WARNA, warnaPetak, Panel, pilihan, teksSisa, teksRincian, el, tombol, tombolYakin, MAKS_PEMAIN, beriIkon, IKON } from "./panel.js";
import { KameraTangan } from "./gestur.js";
import { Ketik } from "./ketik.js";
import { SambunganLayar, gambarQR, mintaKeluarga, idLayar } from "./sambungan.js";
import { pasangSuara } from "./suara.js";
import { Adegan } from "./adegan.js";

const $ = id => document.getElementById(id);
const acak = n => { const a = new Uint32Array(1), b = 2 ** 32 - 2 ** 32 % n; do crypto.getRandomValues(a); while (a[0] >= b); return a[0] % n; };
const jeda = d => dunia.tween(d, () => { });

const dunia = new Dunia($("kanvas"), $("balon"));
const suara = pasangSuara($("btn-suara"), dunia), tempo = matchMedia("(prefers-reduced-motion: reduce)").matches ? .5 : 1;
const adegan = new Adegan($("adegan"), $("ganti"), suara);
let sambungan = null;
let A = null, sibuk = false, tampak = [];   // A = mesin aturan; tampak = saldo & posisi yang sedang diperlihatkan
let data, fase = "muat", slot = 0, gesturAktif = false;
let pemain = [{ nama: "", hewan: null }, { nama: "", hewan: null }];
const nama = i => pemain[i].nama.trim() || `Pemain ${i + 1}`;

function gantiFase(f) {
  fase = f;
  adegan.tutupGiliran(); adegan.tutupTanya(); adegan.tutupJuara(); $("btn-akhiri").hidden = true;
  document.body.dataset.fase = f; dunia.keliling = f === "keluarga";
  $("muat").hidden = f !== "muat";
  $("keluarga").hidden = f !== "keluarga";
  $("siap").hidden = f !== "siap";
  $("main").hidden = f !== "main";
  $("btn-keluar").hidden = f !== "siap" && f !== "main";
  ketik.tutup(); bukaMenu(false);
  $("btn-kamera").hidden = $("btn-ulang").hidden = $("main").hidden;
}
// laci Menu selama bermain
function bukaMenu(ya) { $("menu").classList.toggle("buka", ya); $("btn-menu").ariaExpanded = ya; if (ya) bukaUndangan(false); }
$("btn-menu").onclick = () => bukaMenu(!$("menu").classList.contains("buka"));
$("menu").addEventListener("click", e => { if (e.target.closest("#btn-gestur, #btn-kamera, #btn-akhiri")) bukaMenu(false); });
addEventListener("pointerdown", e => { if (!e.target.closest?.("#menu, #btn-menu")) bukaMenu(false); });
addEventListener("keydown", e => { if (e.key === "Escape") bukaMenu(false); });
const ketik = new Ketik($("ketik"), k => { if (k?.id === "k-nama") ketik.buka($("k-pin")); });
let tKabar;
function kabar(s) { $("kabar").textContent = s; $("kabar").classList.add("tampil"); clearTimeout(tKabar); tKabar = setTimeout(() => $("kabar").classList.remove("tampil"), 3500); }

// ---------------------------------------------------------------- pilih bidak
// Keadaan disimpan di server (sesi keluarga, sampai 24 jam sejak terakhir dimainkan). Salinan di browser menutup celah saat sambungan sedang putus.
let keluarga = null, urut = 0;           // keluarga = { nama, kode, rahasia, habis }
const LOKAL = "minipoli-sesi";
const keadaan = () => ({ urut, batas, pemain: pemain.map(p => ({ nama: p.nama, hewan: p.hewan, hp: p.hp })), S: A && A.S.fase !== "tamat" ? A.S : null });
function simpan() {
  if (!keluarga) return;
  urut++;
  const k = keadaan();
  try { localStorage.setItem(LOKAL, JSON.stringify({ ...keluarga, keadaan: k })); } catch { }
  sambungan?.simpan(k);
}
const bacaLokal = () => { try { return JSON.parse(localStorage.getItem(LOKAL)); } catch { return null; } };
const lupakan = () => { try { localStorage.removeItem(LOKAL); } catch { } };
const pemainKosong = () => [{ nama: "", hewan: null }, { nama: "", hewan: null }];

function keKeluarga(pesan = "") {
  sambungan?.tutup(); sambungan = null; keluarga = null; A = null; pemain = pemainKosong(); urut = 0; batas = 0; labelBatas();
  for (const k of hp.values()) { sembunyi(k); k.el?.remove(); }
  hp.clear();
  dunia.kosongkan(); tutupKelola(); bukaUndangan(false); $("btn-hp").hidden = true; $("kartu").hidden = true;
  gantiFase("keluarga"); dunia.pamer();
  $("k-ket").textContent = "Permainan disimpan sampai 24 jam sejak terakhir dimainkan."; $("k-galat").textContent = pesan; $("k-pin").value = ""; tersimpan(null);
}
/** Memakai sesi dari server: melanjutkan permainan bila ada, selain itu ke layar pilih bidak. */
function pakaiKeluarga(d, pindah = false) {
  keluarga = { nama: d.nama, kode: d.kode, rahasia: d.rahasia, habis: Date.now() + d.sisa };
  const l = bacaLokal(), k = l?.kode === d.kode && l.rahasia === d.rahasia && (l.keadaan?.urut ?? 0) > (d.keadaan?.urut ?? 0) ? l.keadaan : d.keadaan;
  urut = k?.urut ?? 0; batas = BATAS.includes(k?.batas) ? k.batas : 0; labelBatas();
  pemain = Array.isArray(k?.pemain) && k.pemain.length >= 2 && k.pemain.length <= MAKS_PEMAIN
    ? k.pemain.map(x => ({ nama: String(x.nama ?? "").slice(0, 14), hewan: HEWAN.includes(x.hewan) ? x.hewan : null, hp: typeof x.hp === "string" ? x.hp : undefined })) : pemainKosong();
  tulisUmur();
  $("undang-kode").textContent = d.nama;
  if (!lanjutkan(k?.S)) keSiap();
  simpan(); mulaiSambungan(pindah);
}
function tulisUmur() {
  const w = new Date(keluarga.habis), jam = `${String(w.getHours()).padStart(2, "0")}.${String(w.getMinutes()).padStart(2, "0")}`;
  $("siap-keluarga").textContent = `Keluarga ${keluarga.nama}, tersimpan sampai ${w.toDateString() === new Date().toDateString() ? "hari ini" : "besok"} pukul ${jam}, diperpanjang selama dimainkan`;
}
/** Jendela pembuka: l = sesi yang tersimpan di browser ini, atau null untuk formulir kosong. */
function tersimpan(l) {
  $("k-bentrok").hidden = true; $("k-ada").hidden = !l; $("k-isian").hidden = $("k-aksi").hidden = !!l;
  if (l) $("k-siapa").textContent = `Keluarga ${l.nama}`;
}
let menunggu = false;
const iniHP = () => matchMedia("(pointer: coarse) and (max-width: 700px), (pointer: coarse) and (max-height: 500px)").matches;
let mauPapan = new URLSearchParams(location.search).has("papan");      // sengaja membuka papan, atau papannya baru saja dipindahkan orang
const jadiPemain = kode => location.assign(`/hp#${kode}`);             // halaman HP: memilih nama pemain
/** Papan sudah terbuka di perangkat lain: pilih jadi pemain, atau pindahkan papannya ke sini. */
function tanyaBentrok(d, ulangi) {
  $("k-ada").hidden = $("k-isian").hidden = $("k-aksi").hidden = true; $("k-bentrok").hidden = false;
  $("k-b-teks").textContent = d.kode ? `Papan keluarga ${d.nama} sedang terbuka di layar lain.` : d.galat;
  const b = tombol(d.kode ? "Pindahkan papan ke sini" : "Jadikan HP ini papan", () => ulangi(true));
  if (d.kode) tombolYakin(b, () => ulangi(true), "Layar lain akan keluar. Yakin?");
  $("k-b-aksi").replaceChildren(...(d.kode ? [tombol("Pilih nama pemain", () => jadiPemain(d.kode), "utama")] : []), b, tombol("Kembali", () => tersimpan(bacaLokal())));
}
async function teruskan(pindah) {
  pindah = pindah === true;
  const l = bacaLokal();
  if (menunggu) return;
  if (!l?.kode) return tersimpan(null);
  menunggu = true; $("k-galat").textContent = "";
  try { pakaiKeluarga(await mintaKeluarga({ aksi: "lanjut", kode: l.kode, rahasia: l.rahasia, layar: idLayar, pindah }), pindah); }
  catch (e) { if (e.bentrok) return iniHP() && !mauPapan ? jadiPemain(e.bentrok.kode) : tanyaBentrok(e.bentrok, teruskan); if (e.status === undefined) throw e; if (e.status === 404) { lupakan(); tersimpan(null); } $("k-galat").textContent = e.message; }
  finally { menunggu = false; }
}
$("k-terus").onclick = teruskan;
$("k-lain").onclick = () => { tersimpan(null); $("k-nama").focus(); };
async function masukKeluarga(aksi, pindah = false) {
  if (menunggu) return;
  const nm = $("k-nama").value.trim(), pin = $("k-pin").value;
  if (!nm || !/^[0-9]{4}$/.test(pin)) { $("k-galat").textContent = !nm ? "Isi nama keluarga dulu." : "Kodenya harus 4 angka."; return; }
  menunggu = true; ketik.tutup(); $("k-galat").textContent = "";
  const ulangi = y => masukKeluarga(aksi, y), pemainSaja = aksi === "masuk" && !pindah && !mauPapan && iniHP();
  try {
    if (pemainSaja) return jadiPemain((await mintaKeluarga({ aksi: "cari", nama: nm, pin })).kode);      // HP tidak menjadi papan tanpa diminta
    pakaiKeluarga(await mintaKeluarga({ aksi, nama: nm, pin, layar: idLayar, pindah }), pindah);
  } catch (e) { if (e.bentrok) return mauPapan ? tanyaBentrok(e.bentrok, ulangi) : jadiPemain(e.bentrok.kode); if (pemainSaja && e.status === 409) return tanyaBentrok({ galat: e.message }, ulangi); if (e.status === undefined) throw e; $("k-galat").textContent = e.message; } finally { menunggu = false; }
}
$("k-buat").onclick = () => masukKeluarga("buat");
$("k-masuk").onclick = () => masukKeluarga("masuk");
$("k-pin").oninput = e => { const v = e.target.value.replace(/[^0-9]/g, ""); if (v !== e.target.value) e.target.value = v; };
$("f-keluarga").onsubmit = e => e.preventDefault();
$("f-keluarga").onkeydown = e => { if (e.key === "Enter" && e.target.id === "k-nama") $("k-pin").focus(); };
tombolYakin($("btn-keluar"), () => { if (sibuk) return kabar("Tunggu sebentar, bidak sedang bergerak"); lupakan(); keKeluarga(); }, "Keluar? Permainan tetap tersimpan");

function pilihDariHP(i, h) {
  if (fase !== "siap" || !HEWAN.includes(h)) return;
  const punya = pemain.findIndex(p => p.hewan === h);
  if (punya >= 0 && punya !== i) return kabar(`${h} sudah dipakai ${nama(punya)}`);
  pemain[i].hewan = punya === i ? null : h;
  if (pemain[i].hewan) suara.main("hewan", h);
  if (pemain[slot]?.hewan) slot = Math.max(0, pemain.findIndex(p => !p.hewan));
  gambarSiap();
}
function pilih(h) {
  if (fase !== "siap") return;
  const punya = pemain.findIndex(p => p.hewan === h);
  if (punya >= 0 && punya !== slot) { slot = punya; kabar(`${h} sudah dipakai ${nama(punya)}`); return gambarSiap(); }
  pemain[slot].hewan = punya === slot ? null : h;
  if (pemain[slot].hewan) suara.main("hewan", h);
  if (pemain[slot].hewan) { const k = pemain.findIndex(p => !p.hewan); if (k >= 0) slot = k; }
  gambarSiap();
}
function tandaiSiap() {
  for (const h of HEWAN) {
    const i = pemain.findIndex(p => p.hewan === h);
    dunia.tandai(h, i < 0 ? h : nama(i), i < 0 ? null : WARNA[i][1], false);
  }
  const kurang = pemain.filter(p => !p.hewan).length;
  $("mulai").disabled = kurang > 0;
  $("siap-petunjuk").textContent = kurang ? `Giliran ${nama(slot)} memilih hewan` : "Semua siap. Mulai main!";
  simpan(); siarkan();
}
function gambarSiap() {
  const fokus = document.activeElement?.closest("#pemain") && document.activeElement.id;
  $("hewan").replaceChildren(...HEWAN.map(h => {
    const b = el("button", h), i = pemain.findIndex(p => p.hewan === h);
    b.type = "button";
    if (i >= 0) { b.dataset.w = 1; b.style.setProperty("--w", WARNA[i][1]); b.style.setProperty("--t", WARNA[i][2]); }
    b.onclick = () => pilih(h);
    return b;
  }));
  $("pemain").replaceChildren(...pemain.map((p, i) => {
    const d = el("div", undefined, "slot" + (i === slot ? " aktif" : ""));
    d.style.setProperty("--w", WARNA[i][1]); d.style.setProperty("--t", WARNA[i][2]);
    const kepala = el("b"), lb = el("label", "Nama pemain"), inp = el("input");
    kepala.append(el("span", `Pemain ${i + 1}`), el("span", p.hewan ?? "Belum pilih"));
    Object.assign(inp, { value: p.nama, maxLength: 14, placeholder: `Pemain ${i + 1}`, id: `nama-${i}` });
    lb.htmlFor = inp.id;
    inp.oninput = () => { p.nama = inp.value; tandaiSiap(); };
    inp.onfocus = () => { if (slot !== i) { slot = i; [...$("pemain").children].forEach((c, k) => c.classList.toggle("aktif", k === i)); tandaiSiap(); } };
    d.onclick = e => { if (e.target !== inp) inp.focus(); };
    d.append(kepala, lb, inp);
    if (pemain.length > 2) {
      const x = el("button", "×", "hapus"); x.type = "button"; x.ariaLabel = `Hapus ${nama(i)}`;
      x.onclick = e => { e.stopPropagation(); pemain.splice(i, 1); slot = Math.max(0, pemain.findIndex(q => !q.hewan)); gambarSiap(); };
      d.append(x);
    }
    return d;
  }));
  $("tambah").hidden = pemain.length >= MAKS_PEMAIN;
  if (fokus) $(fokus)?.focus({ preventScroll: true });
  if (ketik.id) ketik.lihat();
  tandaiSiap();
}
$("pemain").onsubmit = e => e.preventDefault();
$("tambah").onclick = () => { pemain.push({ nama: "", hewan: null }); slot = pemain.findIndex(p => !p.hewan); gambarSiap(); };
const BATAS = [0, 15, 30, 45, 60];
let batas = 0;
const labelBatas = () => $("batas").textContent = batas ? `Waktu: ${batas} menit` : "Waktu: tanpa batas";
$("batas").onclick = () => { batas = BATAS[(BATAS.indexOf(batas) + 1) % BATAS.length]; labelBatas(); simpan(); };
labelBatas();
function keSiap() {
  A = null; dunia.kosongkan(); tutupKelola();
  pemain = pemain.map(p => ({ nama: p.nama, hewan: p.hewan, hp: p.hp }));
  $("kartu").hidden = true;
  slot = Math.max(0, pemain.findIndex(p => !p.hewan));
  gantiFase("siap"); bukaUndangan(true); dunia.siapkanPilih(); gambarSiap();
}
tombolYakin($("btn-ulang"), () => sibuk ? kabar("Tunggu sebentar, bidak sedang bergerak") : keSiap(), "Hapus permainan ini?");

// ---------------------------------------------------------------- permainan
const posisi = () => tampak.map((q, i) => [pemain[i].hewan, q.penjara ? SEL : q.petak]).filter((_, i) => !tampak[i].bangkrut);
const salinTampak = () => tampak = A.S.pemain.map(p => ({ uang: p.uang, petak: p.petak, penjara: !!p.penjara, bangkrut: p.bangkrut }));
const gambarPetak = (i, m) => dunia.petak(i, m && { warna: WARNA[m.p][1], b: m.b, g: m.g });

$("mulai").onclick = async () => {
  if (fase !== "siap" || pemain.some(p => !p.hewan)) return;
  document.activeElement?.blur();
  A = Aturan.baru(data, acak, pemain, batas); pemain = A.S.pemain; salinTampak(); simpan();
  const modal = pemain[0].uang;
  sibuk = true; tampak.forEach(q => q.uang = 0); gantiFase("main"); bukaUndangan(false); tampil("Perkenalan pemain"); suara.redupkan(2);
  await adegan.pembuka(pemain, nama, keluarga.nama, modal, (i, n) => { tampak[i].uang = n; daftarPemain(); });
  salinTampak(); tampil("Bersiap di START");
  await dunia.keStart(pemain.map(p => p.hewan));
  sibuk = false; mulaiGiliran();
};
function lanjutkan(S) {
  try {
    if (S?.v !== 1 || S.fase === "tamat" || !S.pemain.every(p => HEWAN.includes(p.hewan))) return false;
    A = new Aturan(data, acak, S); pilihan(A);
    pemain = S.pemain; salinTampak();
  } catch { A = null; return false; }
  dunia.kosongkan(); gantiFase("main"); dunia.pasang(posisi());
  for (const i in A.S.milik) gambarPetak(+i, A.S.milik[i]);
  dunia.lihatPapan(Math.floor(pemain[A.S.giliran].petak / 10));
  kartuSekarang(); perlihatkan(); bukaUndangan(false); kabar(`Permainan keluarga ${keluarga.nama} dilanjutkan`); umumkan();
  return true;
}
/** Menjalankan aksi pelaku, memutar kejadiannya, lalu memperlihatkan pilihan berikutnya. Mengembalikan pesan bila ditolak. */
async function aksi(a) {
  if (fase !== "main" || sibuk) return "Tunggu sebentar";
  adegan.tutupGiliran(); adegan.tutupTanya(); if (tabKelola === "tujuan") tutupKelola();
  let ev;                                                     // bila ditolak, mesin memulihkan S dari salinan
  try { ev = A.lakukan(A.pelaku, a); } catch (e) { pemain = A.S.pemain; if (!(e instanceof Galat)) throw e; kabar(e.message); perlihatkan(); return e.message; }
  simpan();
  sibuk = true;
  const cepat = ["bangun", "jual", "gadai", "tebus", "tawar", "mundur"].includes(a.t);
  try { if (a.t === "tawar" || a.t === "mundur") suara.main("tawar"); for (const e of ev) await mainkan(e, cepat, a.t); } finally { sibuk = false; }
  salinTampak();
  if (ev.some(e => e.t === "giliran")) mulaiGiliran(); else perlihatkan();
}
/** Menu "Akhiri permainan": kekayaan semua pemain dihitung sekarang juga, dan yang terkaya menang. */
$("btn-akhiri").onclick = () => sibuk ? kabar("Tunggu sebentar, bidak sedang bergerak")
  : adegan.tanya("Akhiri permainan?", ["Uang, tanah, dan bangunan semua pemain dihitung sekarang. Yang terkaya menang.", "Permainan ini tidak bisa dilanjutkan lagi setelahnya."], "Ya, hitung pemenang", akhiriSekarang, "Lanjut main");
async function akhiriSekarang() {
  if (fase !== "main" || sibuk || A.pelaku === null) return;
  lepasKocok(); adegan.tutupGiliran(); tutupKelola(); $("btn-akhiri").hidden = true;
  const ev = A.akhiri(); simpan();
  sibuk = true;
  try { for (const e of ev) await mainkan(e, false, "bangkrut"); } finally { sibuk = false; }
  salinTampak(); perlihatkan();
}
async function mainkan(e, cepat, asal) {
  const h = e.p !== undefined && pemain[e.p]?.hewan, n = e.p !== undefined && A.nama(e.p);
  switch (e.t) {
    case "dadu":
      $("kartu").hidden = true; tutupKelola(); tampil("Dadu dilempar…");
      suara.main("dadu", tempo); await dunia.lemparDadu(e.d);
      tampil(`${e.d[0]} + ${e.d[1]} = ${e.d[0] + e.d[1]}${e.d[0] === e.d[1] ? ", kembar!" : ""}`);
      return jeda(.8);
    case "jalan": {
      $("kartu").hidden = true;
      const lama = Math.min(.27, 3.4 / e.jalur.length);
      tampak[e.p].penjara = false;
      for (let k = 0; k < e.jalur.length; k++) {
        const i = tampak[e.p].petak = e.jalur[k];
        if (!k || k % 2 || k === e.jalur.length - 1) dunia.lihatPetak(i);
        await dunia.lompat(h, i, lama); suara.main("langkah", k, h);
      }
      await dunia.rapikan(posisi());
      if (A.H[tampak[e.p].petak]) kartuPetak(tampak[e.p].petak);
      return;
    }
    case "uang":
      if (asal !== "bangun" && asal !== "jual") suara.main(e.n > 0 ? "terima" : "bayar", e.n >= 2000);
      tampak[e.p].uang += e.n; dunia.naik(h, `${e.n > 0 ? "+" : "−"}${rp(e.n)}`, e.n < 0);
      tampil(`${e.alasan}: ${n} ${e.n > 0 ? "menerima" : "membayar"} ${rp(e.n)}`);
      return jeda(cepat ? .15 : .75);
    case "kartu": suara.main("kartu"); kartuTumpukan(e.dek, e.teks); tampil(`${n} mengambil ${e.dek === "dana" ? "Dana Umum" : "Kesempatan"}`); return jeda(3);
    case "penjara":
      tampil(`${n} masuk penjara!`); tampak[e.p].petak = 10; dunia.lihatPetak(10);
      suara.redupkan(2); suara.main("penjara"); await dunia.terbangKeSel(h); tampak[e.p].penjara = true; await dunia.rapikan(posisi());
      return jeda(.6);
    case "bebas": suara.main("bebas"); tampil(`${n} bebas dari penjara`); tampak[e.p].penjara = false; await dunia.rapikan(posisi()); return jeda(.4);
    case "petak":
      if (asal === "bangun" || asal === "jual") suara.main(asal); else if (e.m && !["gadai", "tebus", "bangkrut"].includes(asal)) suara.main("beli");
      gambarPetak(e.i, e.m); return;
    case "kabar": tampil(e.teks); return jeda(cepat ? .6 : 1.1);
    case "bangkrut": suara.redupkan(2.5); suara.main("bangkrut"); tampil(`${n} bangkrut!`); dunia.lihatPetak(tampak[e.p].petak); await dunia.tumbang(h); tampak[e.p].bangkrut = true; return jeda(.8);
    case "menang": suara.redupkan(5); suara.main("menang"); $("kartu").hidden = true; tutupKelola(); dunia.juara(h); tampil(pilihan(A).judul); await jeda(2.2); jendelaJuara(); suara.main("hewan", h); suara.main("tepuk", .25); return;
  }
}
function tampil(status) {                                     // status + daftar pemain, tanpa pilihan
  $("status").textContent = status;
  $("petunjuk").textContent = ""; $("pilihan").replaceChildren();
  daftarPemain(); siarkan();
}
const wajah = {};
function muka(h) {                                             // elemen gambar dipakai ulang supaya tidak berkedip saat daftar digambar lagi
  if (!wajah[h]) { const g = el("img"); g.src = aset(`hewan/${h}.png`); g.alt = h; wajah[h] = el("div", undefined, "muka"); wajah[h].append(g); }
  return wajah[h];
}
function daftarPemain() {
  const aktif = sibuk ? A.S.giliran : A.pelaku ?? A.S.menang;
  $("daftar").replaceChildren(...pemain.map((p, i) => {
    const q = tampak[i], li = el("li", undefined, (i === aktif ? "giliran " : "") + (q.bangkrut ? "bangkrut" : "")), isi = el("div", undefined, "isi"), keping = el("div", undefined, "keping-aset");
    li.style.setProperty("--w", WARNA[i][1]);
    isi.append(el("strong", nama(i)), el("b", q.bangkrut ? "Bangkrut" : rp(q.uang)), keping);
    for (const j of A.punya(i).sort((a, b) => a - b)) { const k = el("i"), m = A.S.milik[j]; k.style.setProperty("--k", warnaPetak(A.H[j])); if (m.g) k.className = "gadai"; else if (m.b) k.textContent = m.b === 5 ? "H" : m.b; keping.append(k); }
    li.append(muka(p.hewan), isi);
    if (!q.bangkrut) dunia.tandai(p.hewan, nama(i), WARNA[i][1], i === aktif);
    return li;
  }));
  if (teksSisa(A.S)) { const li = el("li", teksSisa(A.S), "sisa"); li.id = "sisa"; $("daftar").append(li); }
}
function perlihatkan() {                                      // tunggu keputusan pelaku
  const o = pilihan(A), p = A.pelaku;
  daftarPemain(); $("btn-akhiri").hidden = p === null;
  $("status").textContent = o.judul;
  $("petunjuk").textContent = o.ket || (A.tahap === "lempar" ? (gesturAktif ? "Genggam tombol, lalu buka tangan" : "Tekan spasi atau tombol") : "");
  $("pilihan").replaceChildren(...o.tombol.map((t, k) => {
    const b = tombol(t.teks, () => aksi(t.a), k ? "" : "utama", t.mati); beriIkon(b, IKON[t.a.t]);
    if (t.a.t === "lempar") b.id = "tombol";
    return t.yakin ? tombolYakin(b, () => aksi(t.a)) : b;
  }));
  if (["lempar", "beli", "selesai", "bayar"].includes(A.tahap)) $("pilihan").append(beriIkon(tombol("Aset & tukar", () => $("kelola").hidden ? bukaKelola() : tutupKelola()), "aset"));
  if (A.tahap === "parkir") { $("pilihan").prepend(beriIkon(tombol("Pilih tujuan", bukaTujuan, "utama"), "tujuan")); $("pilihan").lastChild.className = ""; if ($("kelola").hidden) bukaTujuan(); }
  else if (tabKelola === "tujuan") tutupKelola();
  if (p === null) $("pilihan").append(beriIkon(tombol("Main lagi", keSiap, "utama"), "ulang"), beriIkon(tombol("Lihat hasil", jendelaJuara), "piala"));
  if (!$("kelola").hidden) p === null || panelUntuk !== p ? tutupKelola() : gambarKelola();
  siarkan();
}
function umumkan() {                                          // jendela "Giliran …"
  const i = A.S.giliran, p = pemain[i];
  adegan.giliran(p, nama(i), i, p.penjara ? `Di penjara, ${rp(p.uang)}` : rp(p.uang));
}
function mulaiGiliran() {
  suara.main("giliran", pemain[A.S.giliran].hewan);
  $("kartu").hidden = true; tutupKelola();
  dunia.dadu.forEach(d => d.visible = false);
  dunia.lihatPapan(Math.floor(pemain[A.S.giliran].petak / 10));
  perlihatkan(); umumkan();
}
// ---- jam untuk permainan berbatas waktu; berhenti selama halaman tersembunyi
let detik = performance.now(), simpanKe = 0;
setInterval(() => {
  const kini = performance.now(), lewat = Math.min(3000, kini - detik); detik = kini;
  if (fase !== "main" || document.hidden || !A?.S.sisa || A.S.habis || A.S.fase === "tamat") return;
  const dulu = A.S.sisa; A.S.sisa = Math.max(0, dulu - lewat);
  if (dulu > 60000 && A.S.sisa <= 60000) kabar("Sisa waktu 1 menit");
  if (!A.S.sisa) { A.habiskan(); kabar("Waktu habis! Selesaikan putaran ini"); siarkan(); }
  if (!A.S.sisa || ++simpanKe % 5 === 0) simpan();
  const e = $("sisa"); if (e) e.textContent = teksSisa(A.S);
}, 1000);
function jendelaJuara() {
  const S = A.S, juara = S.seri ?? [S.menang], sisa = A.peringkat(), hidup = A.hidup, min = Math.min(...hidup.map(i => A.kekayaan(i)));
  const cap = i => hidup.length === S.pemain.length && !juara.includes(i) && A.kekayaan(i) === min ? "Terendah" : "";
  adegan.juara(pemain, nama, {
    juara, ket: S.diakhiri ? "Pemain terkaya saat permainan diakhiri" : S.habis ? "Pemain terkaya saat waktu habis" : "Semua lawan sudah bangkrut",
    urut: sisa.map((i, k) => S.pemain[i].bangkrut ? { i, no: null, nilai: "Bangkrut" } : { i, no: juara.includes(i) ? 1 : 1 + sisa.findIndex(j => A.kekayaan(j) === A.kekayaan(i)), nilai: rp(A.kekayaan(i)), rinci: teksRincian(A.rincian(i)), cap: cap(i) }),
  }, [beriIkon(tombol("Main lagi", keSiap, "utama"), "ulang"), tombol("Lihat papan", () => adegan.tutupJuara(), "tipis")]);
}

function utamaSekarang() { if (fase === "main" && !sibuk && ["lempar", "selesai"].includes(A.tahap)) aksi({ t: A.tahap }); }

// ---- panel aset & tukar di layar
let panelUntuk = null, tabKelola = "aset";
const panel = new Panel($("kelola-isi"), a => aksi(a));
function bukaKelola() { panelUntuk = A.pelaku; panel.buka = null; panel.baru(); tabKelola = "aset"; $("kelola").hidden = false; gambarKelola(); }
function bukaTujuan() { panelUntuk = A.pelaku; tabKelola = "tujuan"; $("kelola").hidden = false; gambarKelola(); }
function tutupKelola() { $("kelola").hidden = true; panelUntuk = null; tabKelola = "aset"; }
function gambarKelola() {
  $("tab-aset").parentElement.hidden = tabKelola === "tujuan";
  $("kelola-judul").textContent = tabKelola === "tujuan" ? `${nama(panelUntuk)} mau ke mana?` : `${nama(panelUntuk)}, ${rp(A.S.pemain[panelUntuk].uang)}`;
  $("tab-aset").ariaPressed = tabKelola === "aset"; $("tab-tukar").ariaPressed = tabKelola === "tukar";
  panel.gambar(A, panelUntuk, tabKelola);
}
$("kelola-tutup").onclick = tutupKelola;
for (const t of ["aset", "tukar"]) $("tab-" + t).onclick = () => { tabKelola = t; gambarKelola(); };

// ---- kartu di kanan layar
function pasangKartu(judul, warna, ...isi) {
  const k = $("kartu"), jd = el("h2", judul), w = el("div");
  jd.style.setProperty("--w", warna); w.append(jd, ...isi);
  k.replaceChildren(w); k.hidden = true; void k.offsetWidth; k.hidden = false;
}
const kartuTumpukan = (dek, teks) => pasangKartu(dek === "dana" ? "Dana Umum" : "Kesempatan", dek === "dana" ? "#2461c9" : "#ee8322", el("p", teks));
function kartuPetak(i) {
  const h = A.H[i], m = A.S.milik[i], tb = el("table"), baris = (a, b, c) => { const r = el("tr", undefined, c); r.append(el("td", a), el("td", b)); tb.append(r); };
  const kini = !m || m.g ? -1 : h.jenis === "negara" ? m.b : A.kelompok(i).filter(j => A.S.milik[j]?.p === m.p).length - 1, k = n => n === kini ? "kini" : "";
  if (h.jenis === "negara") ["Sewa tanah", "1 rumah", "2 rumah", "3 rumah", "4 rumah", "Hotel"].forEach((s, n) => baris(s, rp(!n && m && A.lengkap(i) ? h.sewa[0] * 2 : h.sewa[n]), k(n)));
  else if (h.sewa) h.sewa.forEach((s, n) => baris(`${n + 1} terminal`, rp(s), k(n)));
  else h.pengali_dadu.forEach((s, n) => baris(`${n + 1} perusahaan`, `dadu × ${rp(s)}`, k(n)));
  baris("Harga beli", rp(h.harga), "batas");
  if (h.biaya_bangun) baris("Biaya rumah", rp(h.biaya_bangun));
  pasangKartu(h.nama, warnaPetak(h), tb, el("p", m ? `Milik ${nama(m.p)}${m.g ? ", digadaikan" : ""}` : "Belum ada pemilik", "catatan"));
}
function kartuSekarang() { const i = A.tahap === "lelang" ? A.S.lelang.petak : A.tahap === "beli" ? pemain[A.S.giliran].petak : null; if (i !== null) kartuPetak(i); }

// ---------------------------------------------------------------- mouse, sentuh, papan ketik
const jari = new Map();
let geserJauh = 0, cubitJarak = 0;
const kv = $("kanvas");
kv.onpointerdown = e => { kv.setPointerCapture(e.pointerId); jari.set(e.pointerId, e); if (jari.size === 1) geserJauh = 0; cubitJarak = 0; document.activeElement?.blur(); };
kv.onpointermove = e => {
  const a = jari.get(e.pointerId);
  if (!a) return;
  const dx = e.clientX - a.clientX, dy = e.clientY - a.clientY;
  jari.set(e.pointerId, e); geserJauh += Math.hypot(dx, dy);
  if (jari.size === 1) dunia.putar(dx * .006, dy * .005);
  else { const [p, q] = [...jari.values()], d = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); if (cubitJarak) dunia.zum(cubitJarak / d); cubitJarak = d; }
};
kv.onpointerup = kv.onpointercancel = e => { const satu = jari.size === 1; jari.delete(e.pointerId); if (satu && e.type === "pointerup" && geserJauh < 8) ketuk(e.clientX, e.clientY); };
kv.addEventListener("wheel", e => { e.preventDefault(); dunia.zum(Math.exp(Math.sign(e.deltaY) * Math.min(.18, Math.abs(e.deltaY) * .0016))); }, { passive: false });
function ketuk(x, y) { bukaMenu(false); if (fase === "siap") { const h = dunia.tunjuk(x, y); if (h) pilih(h); } }
addEventListener("keydown", e => {
  if (e.repeat || e.target.closest?.("input, button")) return;
  if (fase === "keluarga" && !$("k-ada").hidden && ["Space", "Enter"].includes(e.code)) { e.preventDefault(); return teruskan(); }
  if (!["Space", "Enter"].includes(e.code)) return;             // Enter = tombol OK di remote TV
  e.preventDefault(); if (adegan.stop) adegan.lewati(); else utamaSekarang();
});

$("btn-kamera").onclick = () => { dunia.otomatis = !dunia.otomatis; $("btn-kamera").ariaPressed = dunia.otomatis; if (dunia.otomatis && A) dunia.lihatPapan(Math.floor(pemain[A.S.giliran].petak / 10)); };

// ---------------------------------------------------------------- gestur
let sorot = null, tekan = null;
// tombol di bawah kursor; meleset sedikit masih dianggap kena
function sasaran(x, y, pilihan = "button:not(:disabled), .slot, .isian") {
  const kotak = $("ketik").getBoundingClientRect(), mengetik = kotak.width && x > kotak.left && x < kotak.right && y > kotak.top && y < kotak.bottom;
  const kena = document.elementFromPoint(x, y)?.closest(pilihan);
  if (kena) return kena;
  let dekat = null, min = 26;
  for (const b of document.querySelectorAll(mengetik ? "#ketik button" : "button:not(:disabled)")) {
    const r = b.getBoundingClientRect();
    if (!r.width) continue;
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d < min) { min = d; dekat = b; }
  }
  return dekat;
}
const aksiGestur = {
  kursor(x, y, genggam) {
    const px = x * innerWidth, py = y * innerHeight, k = $("kursor");
    k.hidden = false; k.classList.toggle("genggam", genggam); k.style.transform = `translate(${px}px, ${py}px)`;
    const s = tekan ? tekan.s : sasaran(px, py);
    if (s !== sorot) { sorot?.classList.remove("sorot"); s?.classList.add("sorot"); sorot = s; }
  },
  tekan(x, y) {
    const px = x * innerWidth, py = y * innerHeight, s = sasaran(px, py);
    tekan = { x, y, s };
    if (document.elementFromPoint(px, py)?.closest("#kelola-isi")) { tekan.gulir = true; tekan.jauh = 0; return; }   // di daftar aset: geser = gulir, klik saat dilepas
    if (s?.id === "tombol") { tekan.dadu = true; dunia.kocok(true); }   // dadu digenggam, dilempar saat tangan dibuka
    else if (s?.matches(".slot, .isian")) ketik.buka(s.querySelector("input"));   // tangan tidak bisa mengetik: munculkan papan ketik
    else if (s) s.click();
    else { ketik.tutup(); ketuk(px, py); }
  },
  geser(x, y) {
    if (!tekan) return;
    if (tekan.gulir) { const d = (y - tekan.y) * innerHeight; tekan.jauh += Math.abs(d); if (tekan.jauh > 24) $("kelola-isi").scrollTop -= d; }
    else if (!tekan.s) dunia.putar((x - tekan.x) * 4.5, (y - tekan.y) * 2.6);
    tekan.x = x; tekan.y = y;
  },
  lepas(batal) {
    const t = tekan; tekan = null;
    if (t?.gulir && !batal && t.jauh <= 24) t.s?.click();
    if (!t?.dadu) return;
    if (batal) { dunia.kocok(false); dunia.dadu.forEach(d => d.visible = false); } else aksi({ t: "lempar" });
  },
  zum: f => dunia.zum(f),
  hilang() { $("kursor").hidden = true; sorot?.classList.remove("sorot"); sorot = null; },
};
const tangan = new KameraTangan($("video"), $("rangka"), aksiGestur, s => { if ($("baca").textContent !== s) $("baca").textContent = s; });
function setGestur(ya) {
  gesturAktif = ya;
  $("btn-gestur").ariaPressed = ya; $("cermin").hidden = !ya;
  if (fase === "main" && !sibuk) perlihatkan();
}
$("btn-gestur").onclick = async () => {
  if (gesturAktif) { tangan.mati(); return setGestur(false); }
  setGestur(true);
  $("baca").textContent = "Izinkan akses kamera…";
  try { await tangan.nyala(); }
  catch (e) {
    console.error(e); tangan.mati(); setGestur(false);
    kabar(e.name === "NotAllowedError" ? "Kamera belum diizinkan. Buka izin kamera di browser, lalu coba lagi."
      : e.name === "NotFoundError" || e.message === "tanpa-kamera" ? "Kamera tidak ditemukan." : e.name === "NotReadableError" ? "Kamera sedang dipakai aplikasi lain."
        : "Pengenal tangan gagal dimuat. Periksa koneksi internet, lalu coba lagi.");
  }
};

// ---------------------------------------------------------------- HP pemain
const hp = new Map();                    // id -> { x, y, el, s, akhir, waktu }  (kursor tiap HP)
const milik = id => pemain.findIndex(p => p.hp === id);
const terhubung = i => i !== null && !!pemain[i]?.hp && hp.has(pemain[i].hp);
// giliran hanya boleh dijalankan HP pemiliknya. Pemain tanpa HP memakai mouse, remote, atau gestur di layar.
const bolehJalan = id => !!A && !sibuk && A.pelaku !== null && milik(id) === A.pelaku;
let kocokOleh = null;

function dudukkan(id) {
  if (milik(id) >= 0 || fase !== "siap") return;
  let i = pemain.findIndex(p => !p.hp && !p.nama && !p.hewan);
  if (i < 0 && pemain.length < MAKS_PEMAIN) i = pemain.push({ nama: "", hewan: null }) - 1;
  if (i < 0) return;
  pemain[i].hp = id;
}
function lepasKocok() { if (kocokOleh) { kocokOleh = null; if (!sibuk) { dunia.kocok(false); dunia.dadu.forEach(d => d.visible = false); } } }
function sorotHP(k, s) {
  if (k.s === s) return;
  const lama = k.s; k.s = s;
  if (lama && lama !== sorot && ![...hp.values()].some(o => o.s === lama)) lama.classList.remove("sorot");
  s?.classList.add("sorot");
}
function gerakHP(id, dx, dy) {
  const k = hp.get(id), i = milik(id);
  if (!k || i < 0) return;
  if (!k.el) {
    k.el = $("kursor").cloneNode(true); k.el.removeAttribute("id"); k.el.className = "kursor"; k.el.querySelector("defs").remove();
    k.el.append(el("b")); document.body.append(k.el);
  }
  k.x = Math.min(1, Math.max(0, k.x + dx)); k.y = Math.min(1, Math.max(0, k.y + dy * innerWidth / innerHeight));
  k.el.hidden = false; k.el.style.setProperty("--w", WARNA[i][1]); k.el.lastChild.textContent = nama(i);
  k.el.style.transform = `translate(${k.x * innerWidth}px, ${k.y * innerHeight}px)`;
  sorotHP(k, sasaran(k.x * innerWidth, k.y * innerHeight, "button:not(:disabled)"));
  clearTimeout(k.waktu); k.waktu = setTimeout(() => sembunyi(k), 6000);
}
function sembunyi(k) { clearTimeout(k.waktu); sorotHP(k, null); if (k.el) k.el.hidden = true; }
function klikHP(id) {
  const k = hp.get(id), i = milik(id);
  if (!k || i < 0) return;
  if (!k.el || k.el.hidden) return gerakHP(id, 0, 0);          // ketukan pertama hanya memunculkan kursor
  k.el.classList.add("genggam"); setTimeout(() => k.el?.classList.remove("genggam"), 160);
  const px = k.x * innerWidth, py = k.y * innerHeight, s = sasaran(px, py, "button:not(:disabled)");
  if (!s) { bukaMenu(false); const h = fase === "siap" && dunia.tunjuk(px, py); if (h) pilihDariHP(i, h); }
  else if (s.parentElement === $("hewan")) pilihDariHP(i, s.textContent);
  else if (!s.closest("#kendali, #kelola") || A.pelaku === null || bolehJalan(id)) s.click();
  else kabar(`Sekarang giliran ${nama(A.pelaku)}`);
}
const angka = (v, b) => Number.isFinite(v) ? Math.min(b, Math.max(-b, v)) : 0;
function dariHP(id, m) {
  const i = milik(id);
  if (m.t === "gabung") { dudukkan(id); return fase === "siap" ? gambarSiap() : siarkan(); }
  if (m.t === "ambil") {                                        // mengambil alih pemain yang HP-nya tidak tersambung
    if (i < 0 && Number.isInteger(m.i) && pemain[m.i] && !terhubung(m.i)) { pemain[m.i].hp = id; simpan(); }
    return siarkan();
  }
  if (i < 0) return;
  if (m.t === "gerak") gerakHP(id, angka(m.dx, .5), angka(m.dy, .5));
  else if (m.t === "ketuk") klikHP(id);
  else if (m.t === "putar") dunia.putar(angka(m.dx, .5) * 4, angka(m.dy, .5) * 3);
  else if (m.t === "zum") dunia.zum(Math.min(1.2, Math.max(.8, Number(m.f) || 1)));
  else if (m.t === "pilih") pilihDariHP(i, m.h);
  else if (m.t === "nama" && fase === "siap") {
    pemain[i].nama = String(m.n ?? "").slice(0, 14);
    const inp = $(`nama-${i}`); if (inp) inp.value = pemain[i].nama;
    tandaiSiap();
  } else if (m.t === "mulai") $("mulai").click();
  else if (m.t === "kocok" && bolehJalan(id) && A.tahap === "lempar") { kocokOleh = id; dunia.kocok(true); }
  else if (m.t === "batal" && kocokOleh === id) lepasKocok();
  else if (m.t === "aksi" && m.a && typeof m.a === "object") {
    if (!bolehJalan(id)) return;
    if (m.a.t === "lempar") kocokOleh = null;
    aksi(m.a).then(g => { if (g) sambungan.ke(id, { t: "galat", teks: g }); });
  }
}
function siarkan() {
  if (!sambungan) return;
  for (const [id, k] of hp) {
    const i = milik(id), main = fase === "main";
    const o = { t: "keadaan", fase, status: main ? $("status").textContent : $("siap-petunjuk").textContent };
    if (i < 0) {
      o.lowong = pemain.map((p, n) => ({ i: n, nama: nama(n), hewan: p.hewan })).filter(q => !terhubung(q.i) && !pemain[q.i].bangkrut && (main || pemain[q.i].nama || q.hewan));
      o.bisaGabung = fase === "siap" && (pemain.length < MAKS_PEMAIN || pemain.some(p => !p.hp && !p.nama && !p.hewan));
    } else {
      o.aku = { nomor: i + 1, nama: pemain[i].nama, hewan: pemain[i].hewan, warna: WARNA[i][1], teks: WARNA[i][2] };
      o.dipakai = pemain.filter((p, n) => n !== i && p.hewan).map(p => p.hewan);
      o.bisaMulai = !$("mulai").disabled;
      if (main) {
        o.sibuk = sibuk; o.jalan = bolehJalan(id); o.giliranku = !sibuk && i === A.pelaku;
        if (!sibuk) o.S = { ...A.S, dek: null, pemain: A.S.pemain.map(p => ({ ...p, hp: undefined })) };   // id HP pemain lain tidak ikut dikirim
      }
    }
    const s = JSON.stringify(o);
    if (s !== k.akhir) { k.akhir = s; sambungan.ke(id, o); }
  }
}
function bukaUndangan(ya) { if (ya) bukaMenu(false); $("undang").hidden = !ya || !sambungan?.kode; $("btn-hp").ariaPressed = !$("undang").hidden; }
$("btn-hp").onclick = () => bukaUndangan($("undang").hidden);
function mulaiSambungan(pindah) {
  sambungan = new SambunganLayar({ ...keluarga, pindah }, {
    diganti() { mauPapan = true; lupakan(); keKeluarga("Papan ini dipindahkan ke layar lain."); },
    ditolak() { lupakan(); keKeluarga("Sesi keluarga ini sudah berakhir."); },
    habis() { lupakan(); kabar("Sesi berakhir karena 24 jam tidak dimainkan. Permainan ini boleh diselesaikan, tetapi tidak disimpan lagi"); },
    umur(sisa) { if (keluarga) { keluarga.habis = Date.now() + sisa; tulisUmur(); } },
    ruang(kode, alamat) {
      const lokal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);   // dari localhost, HP memakai alamat Wi-Fi Mac
      if (!lokal) alamat = location.origin;
      $("undang-cara").textContent = location.protocol === "https:" ? "Pindai dengan kamera HP. Boleh lewat Wi-Fi atau data seluler." : "Pindai dengan kamera HP. HP harus di Wi-Fi yang sama.";
      for (const k of hp.values()) { sembunyi(k); k.el?.remove(); }
      hp.clear();
      $("btn-hp").hidden = false;
      $("undang-alamat").textContent = `${alamat.replace(/^https?:\/\//, "")}/hp`; sambungan.simpan(keadaan());
      gambarQR($("qr"), `${alamat}/hp#${kode}`);
      if (fase === "siap") bukaUndangan(true);
    },
    masuk(id) {
      const k = hp.get(id);
      if (k) k.akhir = ""; else hp.set(id, { x: .5, y: .55, el: null, s: null, akhir: "" });
      const baru = milik(id) < 0, bernama = pemain.some((p, i) => (p.nama || p.hewan) && !terhubung(i));
      if (baru && !bernama) dudukkan(id);                       // bila ada nama yang belum dipegang HP, biar pemain memilih namanya sendiri
      if (milik(id) >= 0) kabar(`HP ${nama(milik(id))} ${baru ? "bergabung" : "tersambung lagi"}`);
      fase === "siap" ? gambarSiap() : siarkan();
    },
    keluar(id) {
      const k = hp.get(id), i = milik(id);
      if (k) { sembunyi(k); k.el?.remove(); hp.delete(id); }
      if (kocokOleh === id) lepasKocok();
      if (i >= 0) {
        if (fase === "siap" && !pemain[i].hewan && !pemain[i].nama) {   // belum mengisi apa pun: kosongkan tempatnya
          if (pemain.length > 2) { pemain.splice(i, 1); slot = Math.max(0, pemain.findIndex(p => !p.hewan)); } else delete pemain[i].hp;
          gambarSiap();
        } else kabar(`HP ${nama(i)} terputus`);
      }
      siarkan();
    },
    dari: dariHP,
  });
}

// ---------------------------------------------------------------- mulai
try {
  const [d] = await Promise.all([fetch(aset("permainan.json")).then(r => r.json()), dunia.muat(f => $("muat-bilah").style.width = Math.min(100, f * 100) + "%")]);
  data = d;
  const l = bacaLokal();
  keKeluarga(); if (l?.kode && l.nama) tersimpan(l);
} catch (e) {
  console.error(e);
  $("muat-teks").textContent = "Papan gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman.";
}
if (location.hostname === "localhost") window.__uji = { suara, hp, dunia, aksiGestur, tangan, ketik, lihat: () => ({ keluarga, fase, sibuk, A, pemain, tampak }), aksi, perlihatkan };
