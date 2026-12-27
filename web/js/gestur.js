// Gestur tangan. Gambar webcam diproses di browser ini saja dan tidak dikirim ke mana pun.
const VERSI = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

// ---- setelan kepekaan ----
export const SETELAN = {
  genggamBingkai: 2,      // jumlah bingkai berturut-turut sebelum genggam/buka dianggap sah
  mundurMs: 130,          // titik klik diambil sesaat sebelum menggenggam, agar kursor tidak meleset
  hilangMs: 300,          // tangan boleh hilang sekejap
  tepi: .1, halus: .24,   // tepi kecil = kursor lebih lambat (tangan bergerak lebih jauh); halus kecil = lebih tenang
};

const jarak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));

/** Bentuk satu tangan. dunia = 21 titik dalam meter, layar = 21 titik ternormalisasi. */
export function bacaTangan(dunia, layar) {
  const w = dunia[0];
  const lurus = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([u, p]) => jarak(dunia[u], w) / jarak(dunia[p], w));
  const lipat = lurus.filter(r => r < 1.04).length;
  // telunjuk harus ikut terlipat, jadi menunjuk dengan satu jari tetap menggerakkan kursor
  const bentuk = lipat >= 3 && lurus[0] < 1.04 ? "genggam" : lipat <= 1 || lurus[0] > 1.15 ? "buka" : "ragu";
  // pusat telapak nyaris tidak bergeser saat tangan mengepal
  const t = [0, 5, 9, 13, 17].map(i => layar[i]);
  return { bentuk, x: t.reduce((n, p) => n + p.x, 0) / 5, y: t.reduce((n, p) => n + p.y, 0) / 5 };
}

/** Tangan sebagai mouse: buka = gerak, genggam = tekan, buka lagi = lepas. Dua genggaman = zoom. */
export class Pengenal {
  constructor(aksi) { this.aksi = aksi; this.reset(); }
  reset() { this.tangan = {}; this.kursor = null; this.jejak = []; this.geserX = this.geserY = 0; this.utama = null; this.menekan = false; this.jarak2 = 0; this.tunggu = false; this.akhir = -1e9; }
  proses(daftar, ms) {
    const A = this.aksi, S = SETELAN;
    if (!daftar.length) {
      if (ms - this.akhir < S.hilangMs && ms >= this.akhir) return null;
      if (this.menekan) A.lepas?.(true);
      this.reset(); A.hilang?.();
      return "Tunjukkan telapak tangan ke kamera";
    }
    this.akhir = ms;
    const baru = {};
    for (const t of daftar) {                                   // saring kedipan pengenal
      const d = this.tangan[t.sisi] ?? { genggam: false, n: 0 };
      const mau = t.bentuk === "ragu" ? d.genggam : t.bentuk === "genggam";
      d.n = mau === d.genggam ? 0 : d.n + 1;
      if (d.n >= S.genggamBingkai) { d.genggam = mau; d.n = 0; }
      baru[t.sisi] = d; t.genggam = d.genggam;
    }
    this.tangan = baru;
    if (daftar.length === 2 && daftar.every(t => t.genggam)) {
      if (this.menekan) { A.lepas?.(true); this.menekan = false; }
      const d = Math.hypot(daftar[0].x - daftar[1].x, daftar[0].y - daftar[1].y);
      if (this.jarak2) A.zum?.(Math.min(1.12, Math.max(.89, this.jarak2 / d)));
      this.jarak2 = d; this.tunggu = true;
      return "Zoom";
    }
    this.jarak2 = 0;
    const t = daftar.find(x => x.sisi === this.utama) ?? daftar[0];
    if (t.sisi !== this.utama) {
      if (this.menekan) { A.lepas?.(true); this.menekan = false; }
      this.utama = t.sisi; this.kursor = null; this.jejak = []; this.geserX = this.geserY = 0;
    }
    const p = v => (v - S.tepi) / (1 - 2 * S.tepi), jepit = v => Math.min(1, Math.max(0, v));
    const tx = p(1 - t.x), ty = p(t.y), k = this.kursor;
    const h = k ? Math.min(1, S.halus + Math.hypot(tx - k.x, ty - k.y) * 4) : 1;
    this.kursor = k ? { x: k.x + (tx - k.x) * h, y: k.y + (ty - k.y) * h } : { x: tx, y: ty };
    this.jejak.push({ ms, ...this.kursor });
    while (this.jejak.length > 2 && ms - this.jejak[1].ms > S.mundurMs) this.jejak.shift();

    const tekan = t.genggam && !this.tunggu;
    if (!daftar.some(x => x.genggam)) this.tunggu = false;      // setelah zoom, buka tangan dulu
    if (tekan && !this.menekan) { this.geserX = this.jejak[0].x - this.kursor.x; this.geserY = this.jejak[0].y - this.kursor.y; }
    else if (!tekan) { this.geserX *= .85; this.geserY *= .85; }
    const x = jepit(this.kursor.x + this.geserX), y = jepit(this.kursor.y + this.geserY);
    A.kursor?.(x, y, tekan);
    if (tekan) this.menekan ? A.geser?.(x, y) : A.tekan?.(x, y);
    else if (this.menekan) A.lepas?.(false);
    this.menekan = tekan;
    return tekan ? "Genggam: klik atau tahan" : "Buka: gerakkan kursor";
  }
}

export async function muatModel() {
  const { FilesetResolver, HandLandmarker } = await import(VERSI + "/vision_bundle.mjs");
  const berkas = await FilesetResolver.forVisionTasks(VERSI + "/wasm");
  const buat = d => HandLandmarker.createFromOptions(berkas, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numHands: 2, minHandDetectionConfidence: .6, minTrackingConfidence: .55 });
  try { return await buat("GPU"); } catch { return await buat("CPU"); }
}

export function ubahHasil(h) {
  return h.landmarks.map((l, i) => ({ ...bacaTangan(h.worldLandmarks[i], l), sisi: (h.handedness ?? h.handednesses)[i]?.[0]?.categoryName ?? String(i) }));
}

const TULANG = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];

export class KameraTangan {
  constructor(video, kanvas, aksi, baca) { this.video = video; this.kanvas = kanvas; this.p = new Pengenal(aksi); this.baca = baca; }
  async nyala() {
    this.aktif = true;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("tanpa-kamera");
    const alir = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
    if (!this.aktif) { alir.getTracks().forEach(t => t.stop()); return; }
    this.alir = alir;
    this.video.srcObject = alir;
    await this.video.play();
    this.baca("Memuat pengenal tangan…");
    this.model ||= await muatModel();
    if (this.aktif) this.putar();
  }
  putar() {
    if (!this.aktif) return;
    const v = this.video;
    if (v.readyState >= 2 && v.currentTime !== this.tadi) {
      this.tadi = v.currentTime;
      const ms = performance.now(), h = this.model.detectForVideo(v, ms);
      this.gambar(h.landmarks);
      const s = this.p.proses(ubahHasil(h), ms);
      if (s) this.baca(s);
    }
    requestAnimationFrame(() => this.putar());
  }
  gambar(tangan) {
    const c = this.kanvas, x = c.getContext("2d");
    if (c.width !== this.video.videoWidth) { c.width = this.video.videoWidth; c.height = this.video.videoHeight; }
    x.clearRect(0, 0, c.width, c.height);
    x.lineWidth = 7; x.strokeStyle = "#e2a93b"; x.lineJoin = x.lineCap = "round";
    for (const l of tangan) for (const g of TULANG) { x.beginPath(); g.forEach((i, n) => x[n ? "lineTo" : "moveTo"](l[i].x * c.width, l[i].y * c.height)); x.stroke(); }
  }
  mati() {
    this.aktif = false;
    this.alir?.getTracks().forEach(t => t.stop());
    this.alir = this.video.srcObject = null;
    this.p.proses([], Infinity);
  }
}
