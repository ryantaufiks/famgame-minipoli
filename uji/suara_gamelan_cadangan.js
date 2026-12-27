// Suara gim. Semuanya disintesis dengan Web Audio: tidak ada berkas suara, musiknya komposisi sendiri.
const nada = n => 440 * 2 ** ((n - 69) / 12);            // nomor MIDI -> Hz
const PENTA = [0, 2, 4, 7, 9];
const tangga = (k, dasar = 72) => dasar + 12 * Math.floor(k / 5) + PENTA[((k % 5) + 5) % 5];

// ---- musik: 16 birama, 8 ketuk paruh per birama. Angka = langkah tangga pentatonik, null = diam
const _ = null, TEMPO = 92, LANGKAH = 60 / TEMPO / 2;
const LAGU = [
  [0, _, 2, _, 3, _, 2, _], [4, _, 3, _, 2, _, _, _], [3, _, 4, _, 5, _, 4, _], [3, _, 2, _, 1, _, _, _],
  [0, _, 2, _, 3, _, 5, _], [6, _, 5, _, 4, _, _, _], [3, _, 2, _, 1, _, 2, _], [0, _, _, _, _, _, _, _],
  [5, _, _, 4, 3, _, _, _], [4, _, _, 3, 2, _, _, _], [3, _, _, 2, 1, _, 2, _], [3, _, _, _, _, _, _, _],
  [5, _, 7, _, 6, _, 5, _], [4, _, 5, _, 3, _, _, _], [2, _, 3, _, 1, _, 2, _], [0, _, _, _, _, _, _, _]];
const BAS = [0, 9, 5, 7, 0, 9, 7, 0, 5, 9, 2, 7, 5, 9, 7, 0];   // semiton dari C
const ISIAN = [0, 2, 1, 2, 3, 2, 1, 2];                         // pola jalin pelan di antara melodi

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
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + masuk); g.gain.exponentialRampToValueAtTime(.0001, t + masuk + lama);
    o.connect(g).connect(ke); o.start(t); o.stop(t + masuk + lama + .02);
  }
  desis(t, lama, v, f, q = 1, tipe = "bandpass", f2) {
    const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.c.createGain();
    s.buffer = this.derau; b.type = tipe; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + lama);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + lama);
    s.connect(b).connect(g).connect(this.efek); s.start(t, Math.random() * .4); s.stop(t + lama + .02);
  }
  bilah(n, t, v, lama = 1.1, ke = this.efek) {              // bilah logam dipukul: nada dasar + parsial tak selaras
    const f = nada(n);
    this.bunyi(f, t, lama, v, { ke }); this.bunyi(f * 2.76, t, lama * .35, v * .28, { ke }); this.bunyi(f * 5.4, t, lama * .12, v * .14, { ke });
  }
  koin(t, v = .16) { for (const f of [2093, 3322, 4699]) this.bunyi(f * (1 + Math.random() * .02), t, .22, v * (2093 / f)); }
  hantam(t, v) { this.desis(t, .05, v, 1500 + Math.random() * 900, 1.4); this.bunyi(230 + Math.random() * 60, t, .07, v * .7, { f2: 120 }); }   // dadu mengenai kayu

  // ---------- efek ----------
  /** nama = salah satu metode di bawah; tunda dalam detik. */
  main(nama, ...a) { if (this.volume.efek && this.c.state !== "suspended") this[nama](this.c.currentTime + .01, ...a); }
  kocok(t) { this.desis(t, .045, .7 + Math.random() * .4, 1800 + Math.random() * 1500, 1.4); this.bunyi(420 + Math.random() * 200, t, .04, .12, { tipe: "triangle" }); }
  dadu(t, skala = 1) {                                     // waktu pantulan mengikuti animasi Dunia.lemparDadu
    [[1.45, 1], [1.6, .9]].forEach(([d, v]) => [[.4, .55], [.7, .36], [.88, .2]].forEach(([p, k]) => this.hantam(t + d * p * skala, k * v)));
  }
  langkah(t, k) { this.bunyi(nada(tangga(k % 10, 67)), t, .14, .3, { tipe: "triangle" }); this.desis(t, .04, .35, 900, 1); }
  terima(t, besar) { const n = besar ? 6 : 3; for (let i = 0; i < n; i++) this.koin(t + i * .07, .11 + i * .012); if (besar) [0, 2, 4, 5].forEach((k, i) => this.bilah(tangga(k), t + i * .09, .16)); }
  bayar(t) { this.desis(t, .13, .45, 3000, .8, "bandpass", 1200); this.bunyi(392, t, .15, .26, { tipe: "triangle", f2: 330 }); this.bunyi(294, t + .12, .24, .26, { tipe: "triangle", f2: 262 }); }
  kartu(t) { this.desis(t, .2, .26, 1400, .7, "bandpass", 5200); this.bilah(84, t + .16, .13); this.bilah(88, t + .26, .13); }
  beli(t) { this.desis(t, .06, .4, 420, .9, "lowpass"); this.bunyi(130, t, .12, .4, { f2: 70 }); this.bilah(79, t + .12, .16); this.bilah(84, t + .2, .18); }
  bangun(t) { for (let i = 0; i < 3; i++) { this.desis(t + i * .13, .04, .3, 2600, 2.4); this.bunyi(520 + i * 70, t + i * .13, .06, .2, { tipe: "square", f2: 380 }); } this.bilah(84, t + .42, .15); }
  jual(t) { this.desis(t, .28, .24, 1100, .7, "bandpass", 300); this.koin(t + .2); }
  penjara(t) { for (const [d, v] of [[0, .3], [.95, .5]]) { this.desis(t + d, .16, v * .7, 700, 1.2); for (const f of [147, 311, 523, 788]) this.bunyi(f, t + d, .7, v * 60 / f, { tipe: "triangle" }); } }
  bebas(t) { [0, 2, 3, 5].forEach((k, i) => this.bilah(tangga(k), t + i * .1, .15)); }
  giliran(t) { this.bilah(76, t, .1, .9); this.bilah(81, t + .13, .12, 1.1); }
  tawar(t) { this.bunyi(1400, t, .08, .32, { tipe: "triangle", f2: 900 }); this.desis(t, .05, .6, 1800, 1.6); }
  bangkrut(t) { [67, 64, 60, 55].forEach((n, i) => this.bunyi(nada(n), t + i * .24, .36, .2, { tipe: "triangle", f2: nada(n - 1) })); this.bunyi(65, t + .95, 1, .4, { f2: 45 }); }
  menang(t) {
    [0, 2, 3, 5, 3, 5, 7, 10].forEach((k, i) => { this.bilah(tangga(k), t + i * .15, .2, 1.4); this.bilah(tangga(k, 60), t + i * .15, .13, 1); });
    for (const n of [60, 64, 67, 72]) this.bunyi(nada(n), t + 1.25, 2.4, .09, { tipe: "triangle", masuk: .06 });
    this.gong(t + 1.25, .32, this.efek); for (let i = 0; i < 26; i++) this.koin(t + .4 + Math.random() * 3.6, .05);
  }

  // ---------- musik ----------
  gong(t, v, ke) { for (const [r, a] of [[1, 1], [1.48, .35], [2.03, .3], [2.9, .12]]) this.bunyi(98 * r, t, 3.4 / r, v * a, { ke, masuk: .02 }); }
  /** Menjadwalkan musik sampai waktu yang diminta; dipanggil berulang. */
  jadwal(sampai) {
    if (this.lanjut < this.c.currentTime) this.lanjut = this.c.currentTime + .1;
    while (this.lanjut < sampai) {
      const t = this.lanjut, k = this.ketuk % 8, b = Math.floor(this.ketuk / 8) % 16, putaran = Math.floor(this.ketuk / 128), ke = this.musik, m = LAGU[b][k];
      if (m !== null) this.bilah(tangga(m, putaran % 3 === 2 ? 60 : 72), t, .085, 1.5, ke);
      if (k % 4 === 0) { this.bunyi(nada(36 + (BAS[b] + 12) % 12), t, 1.1, k ? .06 : .1, { tipe: "triangle", ke, masuk: .012 }); }
      if (b >= 4 || putaran) this.bilah(tangga(ISIAN[k] + (b % 4 === 3 ? 1 : 0), 60), t + (k % 2 ? .012 : 0), k % 2 ? .02 : .03, .5, ke);
      if (k === 0 && b % 2 === 0) { const a = 48 + BAS[b] % 12; for (const n of [a, a + 7, a + 12]) this.bunyi(nada(n), t, LANGKAH * 15, .02, { ke, masuk: .9 }); }
      if (k === 0 && b % 8 === 0) this.gong(t, .11, ke);
      this.ketuk++; this.lanjut += LANGKAH;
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
  try { mode = Object.hasOwn(MODE, localStorage.getItem("monopoli-suara") ?? "") ? localStorage.getItem("monopoli-suara") : mode; } catch { }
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
    try { localStorage.setItem("monopoli-suara", mode); } catch { }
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
