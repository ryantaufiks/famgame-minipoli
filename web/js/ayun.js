// Mengenali HP yang diayunkan: beberapa hentakan kuat = kocok, berhenti mengayun = lempar.
export const SETELAN_AYUN = {
  kuat: 11,          // m/s² tanpa gravitasi; kecilkan bila ayunan pelan tidak terbaca
  reda: 6,           // hentakan baru dihitung setelah gerakan turun di bawah ini atau berbalik arah
  hentakan: 3, dalamMs: 1000,   // jumlah hentakan dalam rentang ini sebelum dianggap mengocok
  diamMs: 320,       // diam selama ini = dadu dilepas
};

export class Ayunan {
  /** aksi = { boleh(), mulai(), lepas(), batal() } */
  constructor(aksi) { this.a = aksi; this.g = null; this.reset(); }
  reset() { this.puncak = []; this.arah = null; this.tinggi = false; this.kocok = false; this.gerak = 0; }
  batal() { if (this.kocok) this.a.batal(); this.reset(); }
  /** Data sensor mentah. Sebagian HP hanya memberi percepatan yang masih bercampur gravitasi. */
  sensor(e, ms) {
    const b = e.acceleration, c = e.accelerationIncludingGravity;
    if (Number.isFinite(b?.x) && Number.isFinite(b.y) && Number.isFinite(b.z)) return this.proses([b.x, b.y, b.z], ms);
    if (!Number.isFinite(c?.x) || !Number.isFinite(c.y) || !Number.isFinite(c.z)) return false;
    const g = this.g ??= { x: c.x, y: c.y, z: c.z };
    for (const k of ["x", "y", "z"]) g[k] += (c[k] - g[k]) * .04;
    return this.proses([c.x - g.x, c.y - g.y, c.z - g.z], ms);
  }
  proses(v, ms) {
    const S = SETELAN_AYUN, n = Math.hypot(...v), w = this.arah, balik = !!w && v[0] * w[0] + v[1] * w[1] + v[2] * w[2] < 0;
    if (!this.a.boleh()) { this.batal(); return true; }
    if (n > S.reda) this.gerak = ms;
    if (n > S.kuat && (!this.tinggi || balik)) { this.tinggi = true; this.arah = v; this.puncak.push(ms); }
    else if (n < S.reda) this.tinggi = false;
    this.puncak = this.puncak.filter(t => ms - t < S.dalamMs);
    if (!this.kocok && this.puncak.length >= S.hentakan) { this.kocok = true; this.a.mulai(); }
    else if (this.kocok && ms - this.gerak > S.diamMs) { this.reset(); this.a.lepas(); }
    return true;
  }
}
