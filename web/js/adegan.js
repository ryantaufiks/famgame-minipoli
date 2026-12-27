// Jendela besar di tengah layar: perkenalan pemain, pembagian modal, pergantian giliran, dan kemenangan.
import { aset } from "./dunia.js";
import { rp } from "./aturan.js";
import { WARNA, el, tombol } from "./panel.js";
const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
const LEMBAR = [5000, 1000, 500];
/** Modal dipecah menjadi lembar uang, misalnya 15.000 = 5.000 × 2, 1.000 × 4, 500 × 2. */
export function pecahan(n) {
  const L = [];
  LEMBAR.forEach((b, k) => { const sisa = k < LEMBAR.length - 1 ? b : 0; while (n >= b + sisa) { L.push(b); n -= b; } });   // sisakan untuk lembar yang lebih kecil
  if (n) L.push(n);
  return L;
}

/** Hujan manik-manik dan pita kertas di atas jendela kemenangan. */
class Manik {
  constructor(wadah) { this.w = wadah; this.jalan = 0; }
  mulai() {
    this.henti();
    if (tenang) return;
    const c = this.c = el("canvas", undefined, "manik"), x = c.getContext("2d"), W = c.width = innerWidth, H = c.height = innerHeight, S = Math.max(W, H) / 1100, R = Math.random;
    this.w.append(c);
    const warna = ["#c8282d", "#2461c9", "#1f9a50", "#f5c928", "#7a35b0", "#ee8322", "#7cc8ec", "#d9478f", "#fffdf7"], P = [];
    const tambah = (px, py, vx, vy) => P.push({ x: px, y: py, vx, vy, w: warna[R() * warna.length | 0], r: (4 + R() * 5) * S, bulat: R() < .6, a: R() * 6, va: (R() - .5) * 12, g: R() * 6 });
    const meriam = () => { for (let i = 0; i < 45; i++) for (const k of [0, 1]) { const a = .85 + R() * .55, v = (700 + R() * 750) * S; tambah(k ? W : 0, H, (k ? -1 : 1) * Math.cos(a) * v, -Math.sin(a) * v); } };
    const awal = performance.now(); let lalu = awal, letus = 0;
    const gambar = kini => {
      const d = Math.min(.05, (kini - lalu) / 1000), T = (kini - awal) / 1000; lalu = kini;
      if (letus < 4 && T > letus * 2.4) { letus++; meriam(); }
      if (T < 12 && P.length < 260 && R() < d * 45) tambah(R() * W, -20, (R() - .5) * 60 * S, 60 * S);
      x.clearRect(0, 0, W, H);
      for (let i = P.length; i--;) {
        const p = P[i];
        p.vy += 620 * S * d; p.vx *= 1 - 1.1 * d; if (p.vy > 190 * S) p.vy += (190 * S - p.vy) * Math.min(1, 5 * d);   // melayang turun
        p.x += (p.vx + Math.sin(T * 3 + p.g) * 35 * S) * d; p.y += p.vy * d; p.a += p.va * d;
        if (p.y > H + 30 * S) { P.splice(i, 1); continue; }
        x.fillStyle = p.w;
        if (p.bulat) { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); x.fillStyle = "#ffffff99"; x.beginPath(); x.arc(p.x - p.r * .3, p.y - p.r * .35, p.r * .28, 0, 7); x.fill(); }
        else { x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, Math.cos(p.a * 1.7)); x.fillRect(-p.r * 1.5, -p.r * .6, p.r * 3, p.r * 1.2); x.restore(); }
      }
      if (T < 12 || P.length) this.jalan = requestAnimationFrame(gambar); else this.henti();
    };
    this.jalan = requestAnimationFrame(gambar);
  }
  henti() { cancelAnimationFrame(this.jalan); this.c?.remove(); this.c = null; }
}

export class Adegan {
  constructor(wadah, giliran, suara) {
    Object.assign(this, { w: wadah, g: giliran, suara });
    this.manik = new Manik(wadah);
    new Image().src = aset("piala.webp");
    for (const n of LEMBAR) new Image().src = aset(`uang/${n}.webp`);
  }
  lewati() { this.stop?.(); }
  kartu(p, nama, i) {
    const k = el("li", undefined, "tokoh"), f = el("img"), u = el("b", "", "modal");
    k.style.setProperty("--w", WARNA[i][1]); k.style.setProperty("--t", WARNA[i][2]);
    f.src = aset(`hewan/${p.hewan}.png`); f.alt = p.hewan;
    k.append(f, el("strong", nama), u);
    return k;
  }
  /** Memperkenalkan semua pemain satu per satu, lalu membagikan modal lembar demi lembar. */
  async pembuka(pemain, nama, keluarga, modal, dapat) {
    let lewat = false;
    const henti = new Promise(ok => this.stop = () => { lewat = true; ok(); });
    const tunggu = d => lewat ? null : Promise.race([new Promise(ok => setTimeout(ok, d * 1000)), henti]);
    const judul = el("h2", "Perkenalan pemain"), ket = el("p", `Keluarga ${keluarga}`), bank = el("div", undefined, "bank"), baris = el("ol"), jendela = el("div", undefined, "jendela"), lompati = el("button", "Lewati", "tipis"), pita = el("div", undefined, "pita");
    pita.append(...Array.from({ length: 8 }, () => el("i")));
    for (const n of LEMBAR) { const f = el("img"); f.src = aset(`uang/${n}.webp`); f.alt = ""; bank.append(f); }
    lompati.type = "button"; lompati.dataset.ikon = "centang"; lompati.onclick = () => this.lewati();
    const tokoh = pemain.map((p, i) => this.kartu(p, nama(i), i));
    baris.append(...tokoh); jendela.append(judul, ket, bank, baris, lompati, pita);
    this.w.replaceChildren(jendela); this.w.hidden = false;
    try {
      await tunggu(.6);
      for (const [i, k] of tokoh.entries()) {
        if (lewat) break;
        k.classList.add("muncul", "sorotan"); this.suara.main("hewan", pemain[i].hewan);
        await tunggu(1.15); k.classList.remove("sorotan");
      }
      await tunggu(.5);
      if (lewat) return;
      judul.textContent = "Pembagian uang"; ket.textContent = `Modal ${rp(modal)} untuk setiap pemain`; this.w.classList.add("bagi");
      await tunggu(.9);
      const L = pecahan(modal), saldo = pemain.map(() => 0), terbang = [];
      for (const n of L) for (const [i, k] of tokoh.entries()) {
        if (lewat) return;
        terbang.push(this.lembar(n, bank, k, i).then(() => {
          if (lewat) return;
          saldo[i] += n; k.lastChild.textContent = rp(saldo[i]); dapat(i, saldo[i]);
          k.classList.remove("dapat"); void k.offsetWidth; k.classList.add("dapat");
          this.suara.main("koin", .07);
        }));
        await tunggu(Math.min(.13, 4.5 / (L.length * tokoh.length)));
      }
      await Promise.race([Promise.all(terbang), henti]);
      if (!lewat) this.suara.main("terima", true);
      await tunggu(1.6);
    } finally {
      this.stop = null; this.w.hidden = true; this.w.classList.remove("bagi"); this.w.replaceChildren();
    }
  }
  /** Satu lembar melayang dari bank ke kartu pemain, sambil melengkung dan berputar. */
  lembar(n, bank, k, i) {
    const f = el("img", undefined, "lembar"), a = bank.getBoundingClientRect(), z = k.getBoundingClientRect(), lebar = Math.min(150, Math.max(64, z.width * .55));
    f.src = aset(`uang/${LEMBAR.includes(n) ? n : 500}.webp`); f.alt = ""; f.style.width = lebar + "px";
    this.w.append(f);
    const x0 = a.left + a.width / 2 - lebar / 2, y0 = a.top + a.height / 2 - lebar / 4, x1 = z.left + z.width / 2 - lebar / 2, y1 = z.top + z.height * .5, putar = (Math.random() - .5) * 50;
    const t = (x, y, r, s) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
    const lengkung = Math.min(90, a.top * .8);
    return f.animate([
      { transform: t(x0, y0, 0, .8), opacity: 1 },
      { transform: t((x0 + x1) / 2, Math.min(y0, y1) - lengkung, putar, 1.1), opacity: 1, offset: .45 },
      { transform: t(x1, y1, putar * -.4, .5), opacity: .9 },
    ], { duration: tenang ? 1 : 750, easing: "ease-in-out", fill: "both" }).finished.catch(() => { }).then(() => f.remove());
  }
  /** Jendela kemenangan. h = { juara: [i], urut: [{ i, no, nilai, rinci, cap }], ket }, tombol = elemen tombol di bawahnya. */
  juara(pemain, nama, h, tombol) {
    const jendela = el("div", undefined, "jendela juara"), panggung = el("div", undefined, "podium"), piala = el("img", undefined, "piala"), urut = el("ol", undefined, "peringkat"), aksi = el("div", undefined, "aksi"), pita = el("div", undefined, "pita");
    pita.append(...Array.from({ length: 8 }, () => el("i")));
    piala.src = aset("piala.webp"); piala.alt = "Piala juara";
    const tokoh = h.juara.map(i => { const f = el("img", undefined, "pemenang"); f.src = aset(`hewan/${pemain[i].hewan}.png`); f.alt = pemain[i].hewan; f.style.setProperty("--w", WARNA[i][1]); return f; });
    panggung.append(piala, ...tokoh);
    urut.append(...h.urut.map(({ i, no, nilai, rinci, cap }, k) => {
      const b = el("li"), f = el("img"); b.style.setProperty("--w", WARNA[i][1]); b.style.animationDelay = `${.9 + k * .15}s`;
      f.src = aset(`hewan/${pemain[i].hewan}.png`); f.alt = "";
      const teks = el("div"), atas = el("div"); atas.append(el("strong", nama(i))); if (cap) atas.append(el("em", cap));
      teks.append(atas); if (rinci) teks.append(el("small", rinci));
      b.append(el("i", no ?? "–"), f, teks, el("b", nilai)); return b;
    }));
    aksi.append(...tombol);
    jendela.append(el("p", h.juara.length > 1 ? "Juara bersama!" : "Selamat!", "sorak"), panggung, el("h2", h.juara.map(nama).join(" & ")), el("p", h.ket), urut, aksi, pita);
    this.w.replaceChildren(jendela); this.w.hidden = false; this.manik.mulai();
  }
  tutupJuara() { this.manik.henti(); if (!this.stop) { this.w.hidden = true; this.w.replaceChildren(); } }
  /** Pertanyaan ya/tidak di tengah layar. Spasi atau aksi pemain lain berarti batal. */
  tanya(judul, ket, ya, f, tidak) {
    const jendela = el("div", undefined, "jendela tanya"), aksi = el("div", undefined, "aksi"), pita = el("div", undefined, "pita");
    pita.append(...Array.from({ length: 8 }, () => el("i")));
    aksi.append(tombol(ya, () => { this.tutupTanya(); f(); }, "utama"), tombol(tidak, () => this.tutupTanya(), "tipis"));
    jendela.append(el("h2", judul), ...ket.map(t => el("p", t)), aksi, pita);
    this.stop = () => this.tutupTanya(); this.bertanya = true;
    this.w.replaceChildren(jendela); this.w.hidden = false;
  }
  tutupTanya() { if (this.bertanya) { this.bertanya = false; this.stop = null; this.w.hidden = true; this.w.replaceChildren(); } }
  /** Jendela singkat saat giliran berpindah. Tidak menahan permainan: hilang sendiri atau begitu pemain beraksi. */
  giliran(p, nama, i, ket) {
    const kartu = el("div", undefined, "jendela"), f = el("img"), isi = el("div");
    kartu.style.setProperty("--w", WARNA[i][1]); kartu.style.setProperty("--t", WARNA[i][2]);
    f.src = aset(`hewan/${p.hewan}.png`); f.alt = p.hewan;
    isi.append(el("span", "Giliran"), el("strong", nama), el("p", ket)); kartu.append(f, isi);
    this.g.replaceChildren(kartu); this.g.hidden = false;
    clearTimeout(this.waktu); this.waktu = setTimeout(() => this.tutupGiliran(), 2600);
  }
  tutupGiliran() {
    clearTimeout(this.waktu);
    const k = this.g.firstChild;
    if (!k || k.classList.contains("pergi")) return;
    k.classList.add("pergi");
    this.waktu = setTimeout(() => { this.g.hidden = true; this.g.replaceChildren(); }, tenang ? 0 : 260);
  }
}
