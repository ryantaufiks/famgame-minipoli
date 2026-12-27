// Papan ketik di layar untuk gestur tangan. Isi kotak nama tetap <input> biasa, jadi keyboard asli juga tetap jalan.
import { el, tombol } from "./panel.js";
const HURUF = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"], ANGKA = ["123", "456", "789"];

export class Ketik {
  /** selesai(input) dipanggil saat tombol Selesai ditekan. */
  constructor(wadah, selesai) {
    this.w = wadah; this.selesai = selesai; this.id = null;
    wadah.onpointerdown = e => e.preventDefault();             // kotak isian tetap fokus
    addEventListener("input", e => { if (e.target.id === this.id) this.lihat(); });
    addEventListener("pointerdown", e => { if (this.id && !e.target.closest("#ketik, .isian, .slot")) this.tutup(); });
  }
  get kotak() { return this.id && document.getElementById(this.id); }   // dicari ulang: daftar pemain bisa digambar ulang saat mengetik
  buka(inp) {
    this.tutup();
    this.id = inp.id;
    const angka = inp.inputMode === "numeric", b = (t, f, k) => tombol(t, f, k), huruf = c => b(c, () => this.tambah(c));
    const hapus = b("Hapus", () => this.isi(this.kotak.value.slice(0, -1)), "lebar"), jadi = b("Selesai", () => { const k = this.kotak; this.tutup(); this.selesai(k); }, "lebar");
    const baris = (angka ? ANGKA : HURUF).map(r => [...r].map(huruf));
    if (angka) baris.push([hapus, huruf("0"), jadi]); else { baris[3].push(hapus); baris.push([b("Spasi", () => this.tambah(" "), "lebar"), jadi]); }
    this.w.className = angka ? "angka" : "";
    this.w.replaceChildren(el("output"), ...baris.map(r => { const d = el("div", undefined, "baris"); d.append(...r); return d; }));
    this.w.hidden = false; inp.focus({ preventScroll: true }); this.lihat();
  }
  tutup() { if (!this.id) return; this.kotak?.parentElement.classList.remove("diketik"); this.id = null; this.w.hidden = true; }
  tambah(c) { const v = this.kotak?.value ?? ""; this.isi(v + (v && !v.endsWith(" ") ? c.toLowerCase() : c === " " ? "" : c)); }   // huruf besar hanya di awal kata
  isi(v) {
    const k = this.kotak;
    if (!k) return this.tutup();
    k.value = v.slice(0, k.maxLength); k.dispatchEvent(new Event("input", { bubbles: true }));
  }
  lihat() {
    const k = this.kotak;
    if (!k) return this.tutup();
    k.parentElement.classList.add("diketik");
    this.w.firstChild.replaceChildren(el("small", k.labels[0]?.textContent ?? ""), k.value, el("i"));
  }
}
