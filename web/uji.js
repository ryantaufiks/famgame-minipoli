// Uji otomatis pengenal gestur dengan tangan buatan. Jalankan dari konsol: (await import("/uji.js")).default()
import { bacaTangan, Pengenal } from "./js/gestur.js";
// kerangka: pangkal jari di telapak; tiap jari lurus atau melipat. Satuan meter, y ke bawah.
function tangan({ jari = [1, 1, 1, 1], jempol = "samping", cubit = false, cx = .5, cy = .5, putar = 0 }) {
  const P = Array(21), pk = [[-.03, -.085], [-.008, -.09], [.014, -.085], [.034, -.075]];
  P[0] = [0, 0];
  pk.forEach(([x, y], f) => {
    const b = 5 + f * 4; P[b] = [x, y];
    if (jari[f]) { P[b + 1] = [x * 1.1, y - .04]; P[b + 2] = [x * 1.2, y - .065]; P[b + 3] = [x * 1.25, y - .085]; }
    else { P[b + 1] = [x, y - .03]; P[b + 2] = [x, y - .005]; P[b + 3] = [x, y + .025]; }
  });
  P[1] = [-.025, -.02]; P[2] = [-.045, -.045];
  if (jempol === "samping") { P[3] = [-.065, -.065]; P[4] = [-.085, -.08]; }
  if (jempol === "lipat") { P[3] = [-.03, -.06]; P[4] = [-.005, -.062]; }
  if (cubit) { P[6] = [-.045, -.115]; P[7] = [-.055, -.11]; P[8] = [-.062, -.1]; P[3] = [-.06, -.075]; P[4] = [-.064, -.092]; }
  // jempol ke atas: kepalan miring, buku jari ke samping, jempol tegak
  if (jempol === "atas") {
    const g = [[.06, -.035], [.062, -.012], [.06, .01], [.055, .03]];
    g.forEach(([x, y], f) => { const b = 5 + f * 4; P[b] = [x, y]; P[b + 1] = [x + .03, y]; P[b + 2] = [x + .008, y + .004]; P[b + 3] = [x - .018, y + .004]; });
    P[1] = [.02, -.025]; P[2] = [.04, -.055]; P[3] = [.045, -.085]; P[4] = [.047, -.115];
  }
  const c = Math.cos(putar), s = Math.sin(putar), D = P.map(([x, y]) => ({ x: x * c - y * s, y: x * s + y * c, z: 0 }));
  const L = D.map(p => ({ x: cx + p.x * 2.2 * .75, y: cy + p.y * 2.2, z: 0 }));
  return [D, L];
}
const baca = (o, sisi = "Right") => ({ ...bacaTangan(...tangan(o)), sisi });
const kepal = { jari: [0, 0, 0, 0], jempol: "lipat" };

export default function uji() {
  const hasil = [], cek = (n, ok, ket = "") => hasil.push(`${ok ? "LULUS" : "GAGAL"} ${n} ${ket}`);
  for (const r of [-.6, -.3, 0, .3, .6]) {
    cek(`buka ${r}`, baca({ putar: r }).bentuk === "buka");
    cek(`genggam ${r}`, baca({ ...kepal, putar: r }).bentuk === "genggam");
    cek(`menunjuk tidak mengklik ${r}`, baca({ jari: [1, 0, 0, 0], putar: r }).bentuk === "buka");
  }
  cek("genggam jempol ke atas tetap klik", baca({ jari: [0, 0, 0, 0], jempol: "atas" }).bentuk === "genggam");
  const main = urut => {                 // urut = [[durasi ms, daftar tangan atau fungsi(0..1)]]
    const log = [], a = {};
    for (const k of ["kursor", "tekan", "lepas", "zum", "geser", "hilang"]) a[k] = (...v) => log.push([k, ...v]);
    const p = new Pengenal(a); let t = 1000;
    for (const [d, h] of urut) for (let e = t + d; t < e; t += 33) p.proses((typeof h === "function" ? h(1 - (e - t) / d) : h).map(x => ({ ...x })), t);
    return log;
  };
  const n = (l, k) => l.filter(x => x[0] === k).length, B = baca({}), K = baca(kepal);
  let l = main([[600, f => [baca({ cx: .75 - .5 * f })]]]), k = l.filter(x => x[0] === "kursor");
  cek("tangan ke kiri kamera = kursor ke kanan", k[0][1] < .3 && k.at(-1)[1] > .7 && !n(l, "tekan"), `${k[0][1].toFixed(2)} -> ${k.at(-1)[1].toFixed(2)}`);
  l = main([[400, [B]], [400, [K]], [400, [B]]]); cek("genggam-buka = satu tekan dan satu lepas", n(l, "tekan") === 1 && l.filter(x => x[0] === "lepas" && !x[1]).length === 1);
  l = main([[300, [B]], [33, [K]], [300, [B]]]); cek("kedipan satu bingkai diabaikan", n(l, "tekan") === 0);
  l = main([[400, [B]], [400, [K]], [200, []], [300, [K]], [200, [B]]]); cek("hilang sekejap tidak memutus genggaman", n(l, "tekan") === 1 && !n(l, "hilang"));
  l = main([[300, [B]], [300, [K]], [600, []]]); cek("hilang lama membatalkan", l.some(x => x[0] === "lepas" && x[1]) && n(l, "hilang") > 0);
  l = main([[400, [B]], [400, f => [baca({ ...kepal, cy: .5 + .05 * Math.min(1, f * 5) })]]]);
  const awal = l.filter(x => x[0] === "kursor")[5], tk = l.find(x => x[0] === "tekan"); cek("klik tidak meleset saat mengepal", Math.hypot(tk[1] - awal[1], tk[2] - awal[2]) < .02, Math.hypot(tk[1] - awal[1], tk[2] - awal[2]).toFixed(3));
  const dua = j => [baca({ ...kepal, cx: .5 - j }, "Left"), baca({ ...kepal, cx: .5 + j }, "Right")];
  l = main([[600, f => dua(.12 + .2 * f)], [300, [K]], [200, [B]]]); let z = l.filter(x => x[0] === "zum").reduce((a, x) => a * x[1], 1);
  cek("dua genggaman menjauh = mendekat, tanpa klik susulan", z < .6 && !l.slice(l.findLastIndex(x => x[0] === "zum")).some(x => x[0] === "tekan"), z.toFixed(2));
  return hasil;
}
