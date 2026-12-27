// Sambungan layar <-> server.py <-> HP. Dipakai layar (TV/PC) dan HP.
const alamatWS = q => `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?${new URLSearchParams(q)}`;

/** WebSocket yang menyambung ulang sendiri. query() dipanggil tiap kali menyambung. */
export class Soket {
  constructor(query, pesan, status = () => { }) {
    Object.assign(this, { query, pesan, status, gagal: 0, pernah: false, henti: false });
    setInterval(() => this.kirim({ t: "denyut" }), 12000);
    addEventListener("online", () => this.segera());
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.segera(); });
    this.sambung();
  }
  segera() { if (!this.henti && this.ws?.readyState > 1) { clearTimeout(this.nanti); this.sambung(); } }
  sambung() {
    const ws = this.ws = new WebSocket(alamatWS(this.query()));
    ws.onopen = () => { this.gagal = 0; this.pernah = true; };
    ws.onmessage = e => { if (this.ws === ws) this.pesan(JSON.parse(e.data)); };
    ws.onclose = () => {
      if (this.ws !== ws || this.henti) return;
      this.status(false);
      clearTimeout(this.nanti);
      this.nanti = setTimeout(() => this.sambung(), Math.min(5000, 500 * 2 ** this.gagal++));
    };
  }
  kirim(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  tutup() { this.henti = true; clearTimeout(this.nanti); this.ws?.close(); }
}

/** Identitas layar ini, supaya server bisa membedakan "papan dimuat ulang" dari "papan dibuka di perangkat lain". */
export const idLayar = (() => {
  const baru = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");
  try { let i = localStorage.getItem("minipoli-layar"); if (!i) localStorage.setItem("minipoli-layar", i = baru()); return i; } catch { return baru(); }
})();

export class SambunganLayar {
  /** Ruang (kode QR) melekat pada keluarga, jadi HP tersambung lagi sendiri saat layar dibuka ulang. */
  constructor({ kode, rahasia, pindah }, aksi) {
    this.soket = new Soket(() => ({ peran: "layar", kode, rahasia, layar: idLayar, ...(pindah ? { pindah: 1 } : {}) }), p => {
      if (p.t === "ruang") { pindah = false; this.kode = p.kode; aksi.ruang(p.kode, p.alamat); }
      else if (p.t === "diganti" || p.t === "ditolak") { this.tutup(); aksi[p.t](); } else if (p.t === "dari") { if (p.m && typeof p.m === "object") aksi.dari(p.id, p.m); }
      else if (p.t === "umur") aksi.umur(p.sisa);
      else aksi[p.t]?.(p.id);
    });
  }
  simpan(keadaan) { this.soket.kirim({ t: "simpan", keadaan }); }
  tutup() { this.soket.tutup(); }
  ke(id, m) { this.soket.kirim({ t: "ke", id, m }); }
}

/** Sesi keluarga di server. Melempar Error dengan pesan yang bisa dibaca pemain; e.status = 0 bila server tidak terjangkau. */
export async function mintaKeluarga(isi) {
  let r, d;
  try { r = await fetch("/api/keluarga", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi) }); d = await r.json(); }
  catch { throw Object.assign(new Error("Server gim tidak menjawab. Pastikan server.py menyala."), { status: 0 }); }
  if (!r.ok) throw Object.assign(new Error(d.galat), { status: r.status, bentrok: d.bentrok ? d : null });
  return d;
}

/** Kode QR sebagai SVG. Kalau pustakanya gagal dimuat, alamat dan kode tetap tertulis di bawahnya. */
export async function gambarQR(wadah, teks) {
  try {
    if (!window.qrcode) await new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"; s.onload = ok; s.onerror = no;
      document.head.append(s);
    });
    const q = window.qrcode(0, "M");
    q.addData(teks); q.make();
    wadah.innerHTML = q.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
  } catch { wadah.replaceChildren(); }
}
