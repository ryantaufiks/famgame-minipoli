// Uji pendeteksi ayunan dengan gerak buatan. Jalankan dari folder proyek: jsc -m uji/ayun.mjs
import { Ayunan } from "../web/js/ayun.js";
let gagal = 0;
const cek = (n, ok, k = "") => { if (!ok) gagal++; print(ok ? "LULUS" : "GAGAL", n, k); };
let benih = 1; const derau = () => ((benih = benih * 16807 % 2147483647) / 2147483647 - .5);
/** bagian = [[detik, t => [x, y, z]]]; mode "g" = sensor hanya memberi data bercampur gravitasi */
function main(bagian, { hz = 60, mode = "a", boleh = () => true } = {}) {
  const log = [], ay = new Ayunan({ boleh: () => boleh(ms), mulai: () => log.push(["mulai", ms]), lepas: () => log.push(["lepas", ms]), batal: () => log.push(["batal", ms]) });
  let ms = 0, dasar = 0;
  for (const [d, f] of bagian) { for (; ms < dasar + d * 1000; ms += 1000 / hz) {
    const [x, y, z] = f((ms - dasar) / 1000).map(v => v + derau() * .6), g = { x: x + 1.5, y: y + 6.8, z: z + 6.9 };
    ay.sensor(mode === "a" ? { acceleration: { x, y, z }, accelerationIncludingGravity: g } : { acceleration: { x: null, y: null, z: null }, accelerationIncludingGravity: g }, ms);
  } dasar += d * 1000; }
  return log;
}
const diam = [1.5, () => [0, 0, 0]], kocok = (d, amp, f) => [d, t => [amp * Math.sin(6.283 * f * t), amp * .3 * Math.sin(6.283 * f * t + .5), 0]];
const nama = l => l.map(x => x[0]).join(",");
for (const mode of ["a", "g"]) for (const [n, amp, f, hz] of [["biasa", 20, 3.5, 60], ["anak kecil, pelan", 14, 2.5, 60], ["kencang", 40, 6, 60], ["sensor lambat 20 Hz", 20, 3, 20], ["sensor 100 Hz", 20, 3.5, 100]]) {
  const l = main([diam, kocok(1.5, amp, f), diam], { mode, hz });
  cek(`[${mode}] ayunan ${n}: satu kocok, satu lempar`, nama(l) === "mulai,lepas", l.map(x => `${x[0]} ${Math.round(x[1] - 1500)}ms`).join(" "));
}
for (const mode of ["a", "g"]) {
  cek(`[${mode}] diam`, !main([diam, diam], { mode }).length);
  cek(`[${mode}] berjalan`, !main([[5, t => [2 * Math.sin(12.5 * t), 4.5 * Math.sin(12.5 * t), 1]]], { mode }).length);
  cek(`[${mode}] diangkat dari meja`, !main([diam, [.5, t => [0, 7 * Math.sin(6.283 * t * 2), 5 * Math.sin(6.283 * t * 2)]], diam], { mode }).length);
  cek(`[${mode}] diletakkan keras`, !main([diam, [.08, () => [0, 5, 30]], diam], { mode }).length);
  cek(`[${mode}] diserahkan ke orang lain`, !main([diam, [1.2, t => [9 * Math.sin(5 * t), 4, 3 * Math.cos(5 * t)]], diam], { mode }).length);
}
cek("bukan giliranku: diabaikan", !main([diam, kocok(2, 25, 4), diam], { boleh: () => false }).length);
cek("giliran hilang di tengah kocokan: batal", nama(main([diam, kocok(2, 25, 4), diam], { boleh: ms => ms < 2600 })) === "mulai,batal");
cek("dua kali kocok = dua lemparan", nama(main([diam, kocok(1, 20, 3.5), diam, kocok(1, 20, 3.5), diam])) === "mulai,lepas,mulai,lepas");
print(gagal ? `${gagal} GAGAL` : "semua lulus");
