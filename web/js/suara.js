// Suara gim. Semuanya disintesis dengan Web Audio: tidak ada berkas suara, musiknya komposisi sendiri.
const nada = n => 440 * 2 ** ((n - 69) / 12);            // nomor MIDI -> Hz
const PENTA = [0, 2, 4, 7, 9];
const tangga = (k, dasar = 72) => dasar + 12 * Math.floor(k / 5) + PENTA[((k % 5) + 5) % 5];

// ---- musik: lagu ceria 16 birama, tiap birama 8 ketuk paruh berayun (swing)
// Angka = semiton di atas C; null = diam
const _ = null, TEMPO = 126, KETUK = 60 / TEMPO, AYUN = .62;
const LAGU = [
  [7, _, 4, 7, _, 9, 7, _], [4, _, 0, 4, _, _, _, _], [5, _, 9, _, 12, 9, _, 5], [7, _, _, _, _, _, 2, 4],
  [7, _, 4, 7, _, 9, 7, _], [12, _, 9, _, 4, _, _, _], [5, _, 4, 2, _, 5, _, 9], [7, _, _, 11, _, _, _, _],
  [9, _, 9, _, 12, _, 9, _], [11, _, 11, _, 14, _, 11, _], [12, 11, 7, _, 4, _, _, _], [9, _, 4, _, 0, _, _, _],
  [5, _, 5, 7, _, 9, _, _], [7, _, 7, 9, _, 11, _, _], [12, _, 7, _, 4, _, 7, _], [0, _, _, _, 12, _, _, _]];
const AKOR = { C: [0, 7, [60, 64, 67, 72]], Am: [9, 4, [60, 64, 69, 72]], F: [5, 0, [60, 65, 69, 72]], G: [7, 2, [59, 62, 67, 71]], Dm: [2, 9, [62, 65, 69, 74]], Em: [4, 11, [59, 64, 67, 71]] };   // bas 1, bas 2, petikan
const IRINGAN = ["C", "Am", "F", "G", "C", "Am", "Dm", "G", "F", "G", "Em", "Am", "F", "G", "C", "C"];
const TINGGI = { Singa: 52, Harimau: 57, Panther: 62, Rubah: 67, Kelinci: 74 };   // hewan besar melompat dengan nada rendah

export class Suara {
  constructor(ctx, volume = { musik: 1, efek: 1 }) {
    this.c = ctx; this.volume = volume;
    const c = ctx, G = v => { const g = c.createGain(); g.gain.value = v; return g; };
    this.derau = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const gema = c.createConvolver(), ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate);
    for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2; }
    gema.buffer = ir;
    const batas = c.createDynamicsCompressor();
    Object.assign(batas.threshold, { value: -10 }); batas.ratio.value = 8; batas.attack.value = .003; batas.release.value = .2;
    this.efek = G(volume.efek); this.musik = G(volume.musik); this.redam = G(1);
    const kirimE = G(.16), kirimM = G(.34), akhir = G(.85);
    this.efek.connect(batas); this.efek.connect(kirimE).connect(gema);
    this.musik.connect(this.redam); this.redam.connect(batas); this.redam.connect(kirimM).connect(gema);
    gema.connect(batas); batas.connect(akhir).connect(c.destination);
    this.ketuk = 0; this.lanjut = 0;
  }

  // ---------- bahan dasar ----------
  bunyi(f, t, lama, v, { tipe = "sine", ke = this.efek, f2, masuk = .003 } = {}) {
    const o = this.c.createOscillator(), g = this.c.createGain();
    o.type = tipe; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + lama);
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + masuk); g.gain.exponentialRampToValueAtTime(.0001, t + masuk + lama);
    o.connect(g).connect(ke); o.start(t); o.stop(t + masuk + lama + .02);
  }
  desis(t, lama, v, f, q = 1, tipe = "bandpass", f2) {
    const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.c.createGain();
    s.buffer = this.derau; b.type = tipe; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + lama);
    g.gain.value = 0; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + lama);
    s.connect(b).connect(g).connect(this.efek); s.start(t, Math.random() * .4); s.stop(t + lama + .02);
  }
  bilah(n, t, v, lama = .5, ke = this.efek) {               // silofon mainan
    const f = nada(n);
    this.bunyi(f, t, lama, v, { ke }); this.bunyi(f * 3.93, t, lama * .22, v * .35, { ke }); this.bunyi(f * 9.2, t, .03, v * .12, { ke });
  }
  petik(n, t, v, ke = this.efek) {                          // senar ukulele (Karplus-Strong), dihitung sekali per nada
    const c = this.c, simpan = this.senar ||= {};
    if (!simpan[n]) {
      const r = c.sampleRate, p = Math.round(r / nada(n)), b = simpan[n] = c.createBuffer(1, Math.round(r * .7), r), x = b.getChannelData(0);
      for (let i = 0; i < x.length; i++) x[i] = i < p ? Math.random() * 2 - 1 : .991 * .5 * (x[i - p] + x[i - p - 1 < 0 ? 0 : i - p - 1]);
      for (let i = 0; i < 400; i++) x[x.length - 1 - i] *= i / 400;
    }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = simpan[n]; g.gain.value = v; s.connect(g).connect(ke); s.start(t);
  }
  /** Siulan atau peluit geser: titik = [[detik, Hz], ...] dengan getar. */
  siul(t, titik, v, { ke = this.efek, getar = 14, tipe = "sine" } = {}) {
    const c = this.c, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), lama = titik.at(-1)[0];
    o.type = tipe; o.frequency.setValueAtTime(titik[0][1], t); for (const [d, f] of titik.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + d);
    l.frequency.value = 6.5; lg.gain.value = getar; l.connect(lg).connect(o.frequency);
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .025); g.gain.setValueAtTime(v, t + Math.max(.03, lama - .06)); g.gain.linearRampToValueAtTime(0, t + lama);
    o.connect(g).connect(ke); for (const x of [o, l]) { x.start(t); x.stop(t + lama + .02); }
  }
  /** Suara mulut: gigi gergaji lewat tapis yang membuka dan menutup. nada & mulut = [[detik, Hz], ...] */
  mulut(t, nadanya, bukaan, v, { geram = 0, q = 3 } = {}) {
    const c = this.c, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(), lama = nadanya.at(-1)[0];
    o.type = "sawtooth"; b.type = "bandpass"; b.Q.value = q;
    for (const [par, L] of [[o.frequency, nadanya], [b.frequency, bukaan]]) { par.setValueAtTime(L[0][1], t); for (const [d, f] of L.slice(1)) par.exponentialRampToValueAtTime(f, t + d); }
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .04); g.gain.setValueAtTime(v, t + lama * .6); g.gain.linearRampToValueAtTime(0, t + lama);
    if (geram) { const l = c.createOscillator(), a = c.createGain(); l.frequency.value = geram; a.gain.value = v * .5; l.connect(a).connect(g.gain); l.start(t + .04); l.stop(t + lama * .85); }
    o.connect(b).connect(g).connect(this.efek); o.start(t); o.stop(t + lama + .02);
  }
  koin(t, v = .16) { for (const f of [2093, 3322, 4699]) this.bunyi(f * (1 + Math.random() * .02), t, .18, v * (2093 / f)); }
  pop(t, v = .3, f = 420) { this.bunyi(f, t, .07, v, { f2: f * 2.6 }); }
  tepuk(t, v, ke = this.efek) { const k = this.efek; this.efek = ke; for (const d of [0, .012, .026]) this.desis(t + d, d ? .09 : .03, v, 1500, 1.1); this.efek = k; }
  hantam(t, v) { this.desis(t, .04, v * .8, 1500 + Math.random() * 900, 1.4); this.bunyi(300 + Math.random() * 120, t, .09, v * .6, { f2: 640 }); }   // dadu memantul "bop"

  // ---------- efek ----------
  /** nama = salah satu metode di bawah; tunda dalam detik. */
  main(nama, ...a) { if (this.volume.efek && this.c.state !== "suspended") this[nama](this.c.currentTime + .01, ...a); }
  kocok(t) { this.desis(t, .045, .6 + Math.random() * .4, 2600 + Math.random() * 1500, 1.2); this.bunyi(700 + Math.random() * 700, t, .04, .1, { tipe: "triangle" }); }
  dadu(t, skala = 1) {                                     // waktu pantulan mengikuti animasi Dunia.lemparDadu
    [[1.45, 1], [1.6, .9]].forEach(([d, v]) => [[.4, .55], [.7, .36], [.88, .2]].forEach(([p, k]) => this.hantam(t + d * p * skala, k * v)));
    this.siul(t, [[0, 700], [.4 * skala, 1500], [.56 * skala, 520]], .07, { getar: 6 });
  }
  langkah(t, k, hewan) { const f = nada(tangga(k % 5, TINGGI[hewan] ?? 64)); this.siul(t, [[0, f], [.05, f * 1.7], [.12, f * 1.1]], .22, { getar: 0, tipe: "triangle" }); this.desis(t, .03, .2, 900, 1); }   // "boing"
  /** Celoteh singkat tiap hewan. */
  hewan(t, h) {
    if (h === "Singa") this.mulut(t, [[0, 105], [.18, 175], [.6, 85]], [[0, 350], [.2, 950], [.6, 300]], .85, { geram: 27 });
    else if (h === "Harimau") this.mulut(t, [[0, 150], [.12, 235], [.45, 120]], [[0, 450], [.14, 1250], [.45, 420]], .75, { geram: 36 });
    else if (h === "Panther") this.mulut(t, [[0, 420], [.18, 690], [.55, 390]], [[0, 700], [.2, 2000], [.55, 650]], .5);
    else if (h === "Rubah") for (const d of [0, .15]) this.mulut(t + d, [[0, 520], [.04, 1050], [.11, 640]], [[0, 1200], [.05, 2400], [.11, 1300]], .6);
    else for (const [d, f] of [[0, 1500], [.11, 1750], [.22, 2000]]) this.siul(t + d, [[0, f], [.04, f * 1.45], [.08, f * 1.1]], .14, { getar: 0 });
  }
  giliran(t, h) { this.bilah(79, t, .13); this.bilah(84, t + .1, .14); this.hewan(t + .24, h); }
  terima(t, besar) {
    [0, 2, 3].forEach((k, i) => this.bilah(tangga(k), t + i * .065, .13)); this.koin(t + .2, .1);
    if (besar) { [5, 7, 8, 10].forEach((k, i) => this.bilah(tangga(k), t + .2 + i * .075, .15)); for (let i = 0; i < 5; i++) this.koin(t + .3 + i * .08, .09); this.siul(t + .15, [[0, 700], [.35, 1900]], .08, { getar: 10 }); }
  }
  bayar(t) { this.mulut(t, [[0, 330], [.17, 300]], [[0, 500], [.08, 1400], [.17, 500]], .42); this.mulut(t + .19, [[0, 262], [.3, 215]], [[0, 500], [.1, 1200], [.3, 350]], .45); }   // "wah-wah"
  kartu(t) { this.desis(t, .18, .22, 1400, .7, "bandpass", 5200); [0, 1, 2, 3, 4, 5].forEach((k, i) => this.petik(tangga(k, 67), t + .08 + i * .045, .2)); this.bilah(91, t + .42, .13); }
  beli(t) { this.pop(t, .4, 260); this.desis(t, .05, .3, 500, .9, "lowpass"); this.koin(t + .1, .12); this.bilah(79, t + .12, .15); this.bilah(83, t + .2, .15); this.bilah(86, t + .28, .16); }
  bangun(t) { for (let i = 0; i < 3; i++) { const f = 850 + i * 130, d = t + i * .15; this.siul(d, [[0, f], [.035, f * 1.7], [.09, f * .8]], .2, { getar: 0, tipe: "triangle" }); this.desis(d, .03, .2, 2400, 2); } this.pop(t + .46, .3); this.bilah(88, t + .5, .16); }   // palu mainan yang mencicit
  jual(t) { this.siul(t, [[0, 1500], [.32, 420]], .15, { getar: 12 }); this.pop(t + .34, .3); this.koin(t + .4, .12); }
  penjara(t) {                                             // peluit meluncur, lalu "dentang" jeruji
    this.siul(t, [[0, 700], [.18, 1700], [.95, 260]], .16, { getar: 16 }); this.desis(t + 1, .1, .3, 900, 1.2);
    for (const [r, v] of [[392, .13], [1046, .1], [1660, .06]]) this.bunyi(r, t + 1, .4, v, { tipe: "triangle" });
    this.mulut(t + 1.2, [[0, 220], [.35, 165]], [[0, 400], [.12, 1100], [.35, 300]], .5);
  }
  bebas(t) { this.siul(t, [[0, 420], [.4, 1900]], .13, { getar: 10 }); [5, 7, 8, 10].forEach((k, i) => this.bilah(tangga(k), t + .36 + i * .08, .14)); this.tepuk(t + .7, .3); }
  tawar(t) { this.pop(t, .28, 520); this.bilah(91, t + .05, .16, .3); }
  bangkrut(t) {                                            // trombon lesu: wah, wah, wah, waaaah
    [[0, 311], [.32, 294], [.64, 277]].forEach(([d, f]) => this.mulut(t + d, [[0, f], [.27, f * .97]], [[0, 400], [.1, 1300], [.27, 450]], .8));
    this.mulut(t + .96, [[0, 262], [.3, 255], [.6, 262], [1.2, 196]], [[0, 400], [.2, 1300], [.5, 600], [.8, 1200], [1.2, 300]], .85); this.pop(t + 2.2, .3, 200);
  }
  menang(t) {
    const K = .16, L = [[0, 7], [1, 7], [2, 7], [3, 12], [5, 7], [6, 12], [7, 14], [8, 16], [11, 14], [12, 16], [13, 19], [14, 24]];
    for (const [k, n] of L) { this.bilah(60 + n, t + k * K, .17, .5); this.petik(48 + n, t + k * K, .22); this.siul(t + k * K, [[0, nada(72 + n) * .94], [.03, nada(72 + n)], [.15, nada(72 + n)]], .05); }
    for (let i = 0; i < 10; i++) this.tepuk(t + i * K * 2, .22);
    this.siul(t + 14 * K, [[0, 500], [.6, 2200], [1, 900]], .09); for (let i = 0; i < 26; i++) this.koin(t + .4 + Math.random() * 3.6, .05);
    [60, 64, 67, 72, 76].forEach((n, i) => this.petik(n, t + 16.5 * K + i * .02, .28)); this.hewan(t + 3.2, "Kelinci");
  }

  // ---------- musik ----------
  /** Menjadwalkan musik sampai waktu yang diminta; dipanggil berulang. */
  jadwal(sampai) {
    if (this.lanjut < this.c.currentTime) this.lanjut = this.c.currentTime + .1;
    while (this.lanjut < sampai) {
      const t = this.lanjut, k = this.ketuk % 8, b = Math.floor(this.ketuk / 8) % 16, putaran = Math.floor(this.ketuk / 128), ke = this.musik, m = LAGU[b][k], [b1, b2, petikan] = AKOR[IRINGAN[b]], tengah = b >= 8;
      const siulan = putaran % 2 === (tengah ? 0 : 1);       // silofon dan siulan bergantian membawa melodi
      if (m !== null && !(putaran % 4 === 3 && !tengah)) {
        if (siulan) { const f = nada(84 + m), l = LAGU[b][k + 1] === _ ? KETUK * .85 : KETUK * .42; this.siul(t, [[0, f * .93], [.035, f], [l, f]], .05, { ke, getar: 9 }); }
        else this.bilah(72 + m, t, .11, .45, ke);
      }
      if (k === 0 || k === 4) this.bunyi(nada(36 + (k ? b2 : b1)), t, .26, .17, { tipe: "triangle", ke, masuk: .008 });   // bas "um"
      if (k === 2 || k === 6 || (k === 7 && b % 2)) petikan.forEach((n, i) => this.petik(n, t + i * .009, k === 7 ? .04 : .075, ke));   // ukulele "pa"
      const E = this.efek; this.efek = ke;                   // perkusi memakai jalur musik
      this.desis(t, .03, k % 2 ? .03 : .055, 6500, .8, "highpass");
      if (k === 2 || k === 6) tengah || putaran ? this.tepuk(t, .07, ke) : this.desis(t, .02, .1, 2300, 3);
      if (b % 4 === 3 && k >= 5) this.bunyi([880, 1100, 1400][k - 5], t, .05, .06, { ke });                                  // balok kayu di ujung kalimat
      this.efek = E;
      this.ketuk++; this.lanjut += KETUK * (k % 2 ? 1 - AYUN : AYUN);
    }
  }
  redupkan(lama) {                                          // musik mengalah saat ada momen penting
    const g = this.redam.gain, t = this.c.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(.3, t, .08); g.setTargetAtTime(1, t + lama, .6);
  }
}

const MODE = { semua: ["Suara: semua", 1, 1], efek: ["Suara: efek saja", 0, 1], mati: ["Suara: mati", 0, 0] };
/** Pengendali untuk layar: tombol, izin suara browser, dan jam musik. */
export function pasangSuara(tombol, dunia) {
  let mode = "semua", ctx, baruDibuka = 0;
  try { mode = Object.hasOwn(MODE, localStorage.getItem("minipoli-suara") ?? "") ? localStorage.getItem("minipoli-suara") : mode; } catch { }
  const Ctx = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctx) { tombol.hidden = true; return { main() { }, redupkan() { }, info: () => null }; }
  ctx = new Ctx();
  const s = new Suara(ctx, { musik: MODE[mode][1], efek: MODE[mode][2] });
  const label = () => { tombol.textContent = mode !== "mati" && ctx.state !== "running" ? "Nyalakan suara" : MODE[mode][0]; };
  const pakai = () => {
    s.volume = { musik: MODE[mode][1], efek: MODE[mode][2] };
    s.musik.gain.setTargetAtTime(s.volume.musik, ctx.currentTime, .15); s.efek.gain.setTargetAtTime(s.volume.efek, ctx.currentTime, .03);
    label();
  };
  // browser hanya mengizinkan suara setelah halaman ini disentuh, diklik, atau menerima tombol
  const buka = () => { if (ctx.state !== "running" && !document.hidden) { baruDibuka = performance.now(); ctx.resume(); } };
  for (const n of ["pointerup", "keydown", "click"]) addEventListener(n, buka, true);
  ctx.onstatechange = label;
  document.addEventListener("visibilitychange", () => document.hidden ? ctx.suspend() : ctx.resume());
  tombol.onclick = () => {
    if (mode !== "mati" && (ctx.state !== "running" || performance.now() - baruDibuka < 800)) return;   // klik ini baru menyalakan suara
    const k = Object.keys(MODE); mode = k[(k.indexOf(mode) + 1) % k.length];
    try { localStorage.setItem("minipoli-suara", mode); } catch { }
    pakai();
  };
  setInterval(() => {
    if (ctx.state !== "running") return;
    if (s.volume.musik) s.jadwal(ctx.currentTime + 1.3);
    if (dunia.mengocok) s.main("kocok");
  }, 75);
  label();
  return { main: (...a) => s.main(...a), redupkan: d => ctx.state === "running" && s.redupkan(d), info: () => ({ mode, keadaan: ctx.state, ketuk: s.ketuk }) };
}
