// Pengendali di HP: alas kursor, pilih hewan, nama, dan tombol dadu. Semua keputusan aturan tetap di layar TV.
import { Soket, mintaKeluarga } from "./sambungan.js";
import { Ayunan } from "./ayun.js";
import { Aturan, rp } from "./aturan.js";
import { Panel, pilihan, teksSisa, teksRincian, tombol, tombolYakin, beriIkon, IKON } from "./panel.js";
const $ = id => document.getElementById(id);
const HEWAN = ["Singa", "Harimau", "Rubah", "Kelinci", "Panther"];
const aset = n => new URL(`../aset/${n}`, import.meta.url).href;
const lihat = s => document.body.dataset.lihat = s;

const idku = (() => {
  const baru = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");
  try { let i = localStorage.getItem("minipoli-hp"); if (!i) localStorage.setItem("minipoli-hp", i = baru()); return i; } catch { return baru(); }
})();
let kode = "", soket = null, k = null, giliranLalu = false, S = null, tab = "main";
const data = await fetch(aset("permainan.json")).then(r => r.json());
const kirim = o => soket?.kirim(o);
let tGalat;
const galat = s => { $("galat").textContent = s; $("galat").classList.add("tampil"); clearTimeout(tGalat); tGalat = setTimeout(() => $("galat").classList.remove("tampil"), 2500); };
const putus = s => { $("putus").hidden = !s; $("putus").textContent = s ?? ""; };

function mulai(c) {
  kode = c; history.replaceState(null, "", "#" + c);
  soket?.tutup();
  lihat("tunggu"); $("t-tunggu").textContent = "Menyambungkan…";
  soket = new Soket(() => ({ peran: "hp", kode, id: idku }), terima, () => putus("Sambungan terputus. Mencoba lagi…"));
}
function terima(p) {
  if (p.t === "keadaan") { putus(); k = p; if (p.S) S = p.S; if (p.fase !== "main") { S = null; tab = "main"; } gambar(); }
  else if (p.t === "galat") { galat(p.teks); if (k?.aku) gambar(); }
  else if (p.t === "layar-putus") putus("Layar TV terputus. Menunggu…");
  else if (p.t === "tolak") {
    if (p.berhenti) { soket.tutup(); putus(); lihat("tunggu"); $("t-tunggu").textContent = p.alasan; }
    else if (k) putus("Menunggu layar TV…");             // permainan sedang berjalan, server mungkin baru menyala lagi
    else { soket.tutup(); lihat("kode"); putus(p.alasan); }
  }
}
function gambar() {
  if (!k.aku) {
    lihat("lowong");
    $("l-judul").textContent = k.lowong.length ? "Kamu siapa?" : k.bisaGabung ? "Kamu belum bergabung" : "Semua tempat sudah terisi";
    const kn = (teks, m) => tombol(teks, () => kirim(m));
    $("l-daftar").replaceChildren(...k.lowong.map(q => kn(q.hewan ? `${q.nama} (${q.hewan})` : q.nama, { t: "ambil", i: q.i })), ...(k.bisaGabung ? [kn("Pemain baru", { t: "gabung" })] : []));
    return;
  }
  lihat("kendali");
  document.body.dataset.fase = k.fase;
  const a = k.aku, gaya = document.documentElement.style;
  gaya.setProperty("--w", a.warna); gaya.setProperty("--t", a.teks);
  $("aku").textContent = a.nama.trim() || `Pemain ${a.nomor}`;
  $("foto").hidden = !a.hewan;
  if (a.hewan) $("foto").src = aset(`hewan/${a.hewan}.png`);
  $("atur").hidden = k.fase !== "siap";
  if (document.activeElement !== $("nama")) $("nama").value = a.nama;
  $("nama").placeholder = `Pemain ${a.nomor}`;
  for (const b of $("hewan").children) { b.ariaPressed = b.dataset.h === a.hewan; b.disabled = k.dipakai.includes(b.dataset.h); }
  const main = k.fase === "main" && S, A = main ? new Aturan(data, null, S) : null, i = a.nomor - 1, P = A?.S.pemain[i], o = A && !k.sibuk ? pilihan(A) : null;
  const giliranku = !!o && k.giliranku && k.jalan, kocok = giliranku && A.tahap === "lempar";
  document.body.dataset.kocok = kocok ? 1 : 0;
  $("saldo").textContent = P ? (P.bangkrut ? "Bangkrut" : rp(P.uang)) : "";
  $("sisa").textContent = main && A.pelaku !== null ? teksSisa(S) : "";
  $("status").textContent = k.fase === "siap" ? (a.hewan ? "Siap bermain" : "Pilih hewanmu") : giliranku ? "Giliranmu!" : k.status;
  // tab
  if (P?.bangkrut || (A && A.pelaku === null)) tab = "main";
  $("tab").hidden = !main || P.bangkrut || A.pelaku === null;
  for (const b of $("tab").children) b.ariaPressed = b.dataset.tab === tab;
  const tuju = giliranku && A.tahap === "parkir" && tab === "main";          // Parkir Bebas: daftar petak menggantikan alas kursor
  $("alas").hidden = tuju || (main && tab !== "main"); $("panel").hidden = !tuju && (!main || tab === "main");
  if (!$("panel").hidden) panel.gambar(A, i, tuju ? "tujuan" : tab);
  // hasil akhir
  const tamat = !!A && A.pelaku === null, juara = tamat ? A.S.seri ?? [A.S.menang] : [];
  if (tamat && $("hasil").hidden && juara.includes(i)) navigator.vibrate?.([120, 80, 120, 80, 300]);
  $("hasil").hidden = !tamat;
  if (tamat) {
    const no = 1 + A.peringkat().findIndex(j => A.kekayaan(j) === A.kekayaan(i));
    $("h-judul").textContent = juara.includes(i) ? (juara.length > 1 ? "Kamu juara bersama!" : "Kamu juara!") : `${juara.map(j => A.nama(j)).join(" dan ")} juara!`;
    $("h-ket").textContent = P.bangkrut ? "Kamu bangkrut. Coba lagi, ya!" : `${juara.includes(i) ? "" : `Kamu peringkat ${no}. `}Kekayaanmu ${rp(A.kekayaan(i))}. ${teksRincian(A.rincian(i))}.`;
  }
  // keputusan: tombol dadu besar terpisah, sisanya berjajar
  const lain = o && k.jalan ? o.tombol.filter(t => t.a.t !== "lempar") : [];
  $("putusan").hidden = !(o && k.jalan) || (!lain.length && !o.ket);
  if (!$("putusan").hidden) {
    $("p-judul").textContent = o.judul; $("p-ket").textContent = o.ket;
    $("p-tombol").replaceChildren(...lain.map((t, n) => { const f = () => kirim({ t: "aksi", a: t.a }), b = tombol(t.teks, f, !n && !kocok && !tuju ? "utama" : "", t.mati); beriIkon(b, IKON[t.a.t]); return t.yakin ? tombolYakin(b, f) : b; }));
  }
  const [teks, bisa] = k.fase === "siap" ? [!a.hewan ? "Pilih hewan dulu" : k.bisaMulai ? "Mulai main" : "Menunggu pemain lain", k.bisaMulai && a.hewan]
    : kocok ? [teksKocok(), true]
      : !o ? ["Tunggu sebentar…", false] : A.pelaku === null ? [o.judul, false] : [`Menunggu ${A.nama(A.pelaku)}`, false];
  if (!ayunan.kocok) $("aksi").textContent = teks;
  $("aksi").disabled = !bisa; beriIkon($("aksi"), kocok || (k.fase === "siap" && bisa) ? "dadu" : "");
  document.body.dataset.ayun = kocok ? 1 : 0;
  $("aksi").hidden = tamat || (!!o && k.jalan && !kocok);
  if (giliranku && !giliranLalu) navigator.vibrate?.(80);
  if (!k.sibuk) giliranLalu = giliranku;
}
// ---- ayunkan HP untuk melempar dadu. Sensor gerak hanya ada di https; iPhone perlu izin lewat ketukan.
const SENSOR = window.DeviceMotionEvent, perluIzin = typeof SENSOR?.requestPermission === "function";
let ayunNyala = false, izin = !perluIzin, adaSensor = false;
try { ayunNyala = localStorage.getItem("minipoli-ayun") !== "mati"; } catch { ayunNyala = true; }
const siapAyun = () => ayunNyala && izin && adaSensor;
function teksKocok() { return siapAyun() ? "Ayunkan HP untuk mengocok, atau tahan tombol ini" : "Tahan untuk mengocok, lepas untuk melempar"; }
const ayunan = new Ayunan({
  boleh: () => siapAyun() && !tahan && !document.hidden && $("putus").hidden && document.body.dataset.ayun === "1",
  mulai() { $("aksi").classList.add("ayun"); $("aksi").textContent = "Berhenti mengayun untuk melempar"; navigator.vibrate?.(30); kirim({ t: "kocok" }); },
  lepas() { $("aksi").classList.remove("ayun"); $("aksi").textContent = "Dadu dilempar…"; document.body.dataset.ayun = 0; navigator.vibrate?.(60); kirim({ t: "aksi", a: { t: "lempar" } }); },
  batal() { $("aksi").classList.remove("ayun"); kirim({ t: "batal" }); setTimeout(() => k?.aku && gambar()); },
});
function tombolAyun() {
  $("ayun").hidden = !SENSOR || !isSecureContext || !(perluIzin || adaSensor);
  const ya = siapAyun() || (ayunNyala && izin && perluIzin);
  $("ayun").ariaPressed = ya; $("ayun").textContent = ya ? "Ayunan HP: nyala" : "Ayunan HP: mati, ketuk untuk menyalakan";
}
const gerakan = e => { if (ayunan.sensor(e, e.timeStamp || performance.now()) && !(adaSensor && izin)) { adaSensor = izin = true; tombolAyun(); if (k?.aku) gambar(); } };
function pasangSensor() { removeEventListener("devicemotion", gerakan); addEventListener("devicemotion", gerakan); }
async function mintaIzin() {
  if (izin) return true;
  try { izin = await SENSOR.requestPermission() === "granted"; } catch { izin = false; }
  if (izin) pasangSensor();
  return izin;
}
$("ayun").onclick = async () => {
  if (ayunNyala && izin) { ayunNyala = false; ayunan.batal(); }
  else { ayunNyala = true; if (!await mintaIzin()) galat("Izin gerak ditolak. Tutup lalu buka lagi halaman ini untuk mencoba lagi"); }
  try { localStorage.setItem("minipoli-ayun", ayunNyala ? "nyala" : "mati"); } catch { }
  tombolAyun(); if (k?.aku) gambar();
};
if (SENSOR && isSecureContext) pasangSensor();                    // bila data datang, berarti izin sudah ada
try { if (perluIzin && localStorage.getItem("minipoli-ayun") === "nyala") document.addEventListener("click", async e => { if (e.target.id !== "ayun" && await mintaIzin()) tombolAyun(); }, { once: true }); } catch { }   // iPhone: izin berlaku per kunjungan
document.addEventListener("visibilitychange", () => { if (document.hidden) ayunan.batal(); });
tombolAyun();

setInterval(() => {                                              // hitung mundur di antara kabar dari layar, yang membawa waktu sebenarnya
  if (!S?.sisa || S.habis || S.fase === "tamat" || $("sisa").textContent === "" || !$("putus").hidden) return;
  S.sisa = Math.max(1000, S.sisa - 1000); $("sisa").textContent = teksSisa(S);
}, 1000);
const panel = new Panel($("panel"), a => kirim({ t: "aksi", a }));
for (const b of $("tab").children) b.onclick = () => { tab = b.dataset.tab; gambar(); };

$("hewan").append(...HEWAN.map(h => {
  const b = document.createElement("button"), g = document.createElement("img");
  b.type = "button"; b.dataset.h = h; g.src = aset(`hewan/${h}.png`); g.alt = ""; b.append(g, h);
  b.onclick = () => { $("nama").blur(); kirim({ t: "pilih", h }); };
  return b;
}));
$("nama").oninput = e => { $("aku").textContent = e.target.value.trim() || $("nama").placeholder; kirim({ t: "nama", n: e.target.value }); };
$("nama").onkeydown = e => { if (e.key === "Enter") e.target.blur(); };

// ---- tombol utama: di giliran lempar, tahan = kocok dan lepas = lempar
const aksi = $("aksi");
let tahan = false;
aksi.onpointerdown = e => { if (document.body.dataset.kocok === "1" && !ayunan.kocok) { aksi.setPointerCapture(e.pointerId); tahan = true; aksi.classList.add("tahan"); navigator.vibrate?.(30); kirim({ t: "kocok" }); } };
const lepas = m => () => { if (!tahan) return; tahan = false; aksi.classList.remove("tahan"); navigator.vibrate?.(50); kirim(m); };
aksi.onpointerup = lepas({ t: "aksi", a: { t: "lempar" } }); aksi.onpointercancel = lepas({ t: "batal" });
aksi.onclick = e => {
  if (k?.fase === "siap") kirim({ t: "mulai" });
  else if (e.detail === 0 && document.body.dataset.kocok === "1") kirim({ t: "aksi", a: { t: "lempar" } });   // papan ketik / pembaca layar
};

// ---- alas kursor
const alas = $("alas"), jari = new Map();
let jauh = 0, awal = 0, banyak = false, cubit = 0, tumpuk = null;
function kumpulkan(t, dx, dy, f = 1) {                          // paling banyak satu pesan per bingkai
  if (tumpuk && tumpuk.t !== t) alirkan();
  if (!tumpuk) { tumpuk = { t, dx: 0, dy: 0, f: 1 }; requestAnimationFrame(alirkan); }
  tumpuk.dx += dx; tumpuk.dy += dy; tumpuk.f *= f;
}
function alirkan() {
  if (!tumpuk) return;
  const { t, dx, dy, f } = tumpuk; tumpuk = null;
  kirim({ t, dx: +dx.toFixed(4), dy: +dy.toFixed(4) });
  if (f !== 1) kirim({ t: "zum", f: +f.toFixed(4) });
}
alas.onpointerdown = e => {
  alas.setPointerCapture(e.pointerId); $("nama").blur(); alas.classList.add("sentuh");
  if (!jari.size) { jauh = 0; awal = e.timeStamp; banyak = false; }
  jari.set(e.pointerId, { x: e.clientX, y: e.clientY, ms: e.timeStamp });
  if (jari.size > 1) banyak = true;
  cubit = 0;
};
alas.onpointermove = e => {
  const a = jari.get(e.pointerId);
  if (!a) return;
  const dx = e.clientX - a.x, dy = e.clientY - a.y, dt = Math.max(4, e.timeStamp - a.ms);
  jari.set(e.pointerId, { x: e.clientX, y: e.clientY, ms: e.timeStamp });
  jauh += Math.hypot(dx, dy);
  const L = alas.clientWidth;
  if (jari.size === 1 && !banyak) {
    const cepat = Math.min(1.9, .6 + Math.hypot(dx, dy) / dt * .9);   // pelan = teliti, cepat = jauh
    kumpulkan("gerak", dx / L * cepat, dy / L * cepat);
  } else if (jari.size === 2) {
    const [p, q] = [...jari.values()], d = Math.hypot(p.x - q.x, p.y - q.y);
    kumpulkan("putar", dx / L / 2, dy / L / 2, cubit && d ? cubit / d : 1);
    cubit = d;
  }
};
alas.onpointerup = alas.onpointercancel = e => {
  jari.delete(e.pointerId); cubit = 0;
  if (jari.size) return;
  alas.classList.remove("sentuh");
  if (e.type === "pointerup" && !banyak && jauh < 10 && e.timeStamp - awal < 350) { alirkan(); navigator.vibrate?.(15); kirim({ t: "ketuk" }); }
};
document.addEventListener("contextmenu", e => e.preventDefault());

try { $("i-nama").value = localStorage.getItem("minipoli-keluarga") ?? ""; } catch { }
$("f-kode").onsubmit = async e => {
  e.preventDefault();
  const nama = $("i-nama").value.trim(), pin = $("i-kode").value;
  if (!nama || !/^[0-9]{4}$/.test(pin)) return galat(!nama ? "Isi nama keluarga dulu" : "Kodenya harus 4 angka");
  try {
    const d = await mintaKeluarga({ aksi: "cari", nama, pin });
    try { localStorage.setItem("minipoli-keluarga", d.nama); } catch { }
    $("i-kode").value = ""; document.activeElement?.blur(); putus(); k = null; mulai(d.kode);
  } catch (x) { if (x.status === undefined) throw x; putus(x.message); }
};
for (const b of document.querySelectorAll(".ganti")) b.onclick = () => { soket?.tutup(); kode = ""; k = null; putus(); history.replaceState(null, "", location.pathname); lihat("kode"); };
const c = location.hash.slice(1).toUpperCase();
if (/^[A-Z0-9]{5}$/.test(c)) mulai(c); else lihat("kode");
addEventListener("hashchange", () => { const n = location.hash.slice(1).toUpperCase(); if (n !== kode && /^[A-Z0-9]{5}$/.test(n)) { k = null; mulai(n); } });
