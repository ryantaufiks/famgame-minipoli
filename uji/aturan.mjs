// Uji mesin aturan. Jalankan dari folder proyek:
//   /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m uji/aturan.mjs
import { Aturan, Galat, MODAL, DENDA } from "../web/js/aturan.js";
const D = JSON.parse(readFile("web/aset/permainan.json"));
let lulus = 0, gagal = 0;
const cek = (n, ok, k = "") => { ok ? lulus++ : (gagal++, print("GAGAL", n, k)); };
const eq = (n, a, b) => cek(n, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} != ${JSON.stringify(b)}`);
const acakBenih = s => n => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; };
const orang = n => ["Ayu", "Budi", "Citra", "Dewi", "Eka"].slice(0, n).map(nama => ({ nama, hewan: "Singa" }));
// permainan dengan dadu yang ditentukan
const main = (n, dadu = []) => { const q = dadu.flat().map(x => x - 1), r = acakBenih(1); let atur = false; const A = Aturan.baru(D, k => atur && q.length ? q.shift() : r(k), orang(n)); atur = true; A.q = q; return A; };
const salah = f => { try { f(); return false; } catch (e) { if (!(e instanceof Galat)) throw e; return true; } };
const beriKartu = (A, dek, aksi, nilai) => { const L = D[dek === "dana" ? "dana_umum" : "kesempatan"], no = L.findIndex(k => k.aksi === aksi && (nilai === undefined || k.nilai === nilai)); A.S.dek[dek] = [no, ...A.S.dek[dek].filter(x => x !== no)]; };
const punya = (A, p, ...i) => i.forEach(x => A.S.milik[x] = { p, b: 0, g: false });

{ const A = main(2, [[1, 2]]); A.lakukan(0, { t: "lempar" }); eq("mendarat di Malaysia", [A.S.pemain[0].petak, A.tahap], [3, "beli"]);
  cek("pemain lain ditolak", salah(() => A.lakukan(1, { t: "beli" }))); A.lakukan(0, { t: "beli" }); eq("beli", [A.S.pemain[0].uang, A.S.milik[3].p, A.tahap], [MODAL - 700, 0, "selesai"]); }
{ const A = main(2, [[1, 2]]); punya(A, 1, 3); A.lakukan(0, { t: "lempar" }); eq("sewa tanah", A.S.pemain.map(p => p.uang), [MODAL - 40, MODAL + 40]); }
{ const A = main(2, [[1, 2]]); punya(A, 1, 1, 3); A.lakukan(0, { t: "lempar" }); eq("kompleks lengkap sewa dua kali", A.S.pemain[1].uang, MODAL + 80); }
{ const A = main(2, [[1, 2]]); punya(A, 1, 1, 3); A.S.milik[3].g = true; A.lakukan(0, { t: "lempar" }); eq("digadaikan tanpa sewa", A.S.pemain[1].uang, MODAL); }
{ const A = main(2, [[1, 2]]); punya(A, 1, 1, 3); A.S.milik[3].b = 5; A.lakukan(0, { t: "lempar" }); eq("sewa hotel", A.S.pemain[1].uang, MODAL + 2960); }
{ const A = main(2, [[2, 3]]); punya(A, 1, 5, 15, 25); A.lakukan(0, { t: "lempar" }); eq("3 terminal", A.S.pemain[1].uang, MODAL + 1000); }
{ const A = main(2, [[4, 6]]); A.S.pemain[0].petak = 2; punya(A, 1, 12, 28); A.lakukan(0, { t: "lempar" }); eq("2 perusahaan x dadu", A.S.pemain[1].uang, MODAL + 1000); }
{ const A = main(2, [[1, 3]]); A.lakukan(0, { t: "lempar" }); eq("pajak jalan", A.S.pemain[0].uang, MODAL - 1000); }
{ const A = main(2, [[2, 4]]); A.S.pemain[0].petak = 37; punya(A, 0, 3); A.lakukan(0, { t: "lempar" }); eq("lewat START dapat gaji", [A.S.pemain[0].petak, A.S.pemain[0].uang], [3, MODAL + 2000]); }
{ const A = main(2, [[1, 2]]); A.S.pemain[0].petak = 37; A.lakukan(0, { t: "lempar" }); eq("tepat di START sekali gaji", [A.S.pemain[0].petak, A.S.pemain[0].uang], [0, MODAL + 2000]); }
{ const A = main(2, [[5, 5], [1, 2]]); A.lakukan(0, { t: "lempar" }); eq("kembar = lempar lagi", [A.S.giliran, A.tahap, A.S.pemain[0].petak], [0, "lempar", 10]); A.lakukan(0, { t: "lempar" }); eq("sesudahnya biasa", A.tahap, "beli"); }
{ const A = main(2, [[5, 5], [5, 5], [1, 1]]); A.lakukan(0, { t: "lempar" }); A.lakukan(0, { t: "lempar" }); A.lakukan(0, { t: "tetap" }); A.lakukan(0, { t: "lempar" }); eq("tiga kembar = penjara", [A.S.pemain[0].petak, A.S.pemain[0].penjara, A.tahap], [10, 1, "selesai"]); }
{ const A = main(2, [[1, 2]]); A.S.pemain[0].petak = 27; A.lakukan(0, { t: "lempar" }); eq("petak 30 = penjara, tanpa gaji", [A.S.pemain[0].petak, A.S.pemain[0].penjara, A.S.pemain[0].uang], [10, 1, MODAL]); }
{ const A = main(2, [[1, 2], [1, 2], [1, 3]]); Object.assign(A.S.pemain[0], { petak: 10, penjara: 1 });
  A.lakukan(0, { t: "lempar" }); eq("gagal 1", [A.S.pemain[0].penjara, A.tahap], [2, "selesai"]); A.S.fase = "lempar"; A.lakukan(0, { t: "lempar" }); A.S.fase = "lempar"; A.lakukan(0, { t: "lempar" });
  eq("gagal ke-3: denda lalu jalan", [A.S.pemain[0].penjara, A.S.pemain[0].uang, A.S.pemain[0].petak, A.tahap], [0, MODAL - DENDA, 14, "beli"]); }
{ const A = main(2, [[2, 2]]); Object.assign(A.S.pemain[0], { petak: 10, penjara: 2 }); A.lakukan(0, { t: "lempar" }); A.lakukan(0, { t: "beli" }); eq("kembar di penjara bebas tanpa bonus", [A.S.pemain[0].petak, A.tahap], [14, "selesai"]); }
{ const A = main(2, []); Object.assign(A.S.pemain[0], { petak: 10, penjara: 1 }); beriKartu(A, "dana", "bebas_penjara"); A.S.pemain[0].kartu.push("dana"); A.S.dek.dana.shift(); A.lakukan(0, { t: "bebas" }); eq("kartu bebas kembali ke tumpukan", [A.S.pemain[0].penjara, A.S.dek.dana.length, new Set(A.S.dek.dana).size], [0, 16, 16]); }
{ const A = main(2, [[3, 4]]); beriKartu(A, "kesempatan", "maju_ke", 6); A.lakukan(0, { t: "lempar" }); eq("kartu maju lewat START", [A.S.pemain[0].petak, A.S.pemain[0].uang, A.tahap], [6, MODAL + 2000, "beli"]); }
{ const A = main(2, [[3, 4]]); beriKartu(A, "kesempatan", "terminal_terdekat"); punya(A, 1, 15); A.lakukan(0, { t: "lempar" }); eq("terminal terdekat sewa ganda", [A.S.pemain[0].petak, A.S.pemain[1].uang], [15, MODAL + 500]); }
{ const A = main(2, [[3, 4]]); beriKartu(A, "kesempatan", "mundur"); A.lakukan(0, { t: "lempar" }); eq("mundur 3 = pajak", [A.S.pemain[0].petak, A.S.pemain[0].uang], [4, MODAL - 1000]); }
{ const A = main(4, [[1, 1]]); beriKartu(A, "dana", "terima_tiap_pemain", 500); A.S.pemain[2].uang = 100; A.lakukan(0, { t: "lempar" }); eq("pemain miskin berutang di luar gilirannya", [A.pelaku, A.tahap, A.S.pemain[0].uang], [2, "bayar", MODAL + 500]);
  A.lakukan(2, { t: "bangkrut" }); eq("sisa membayar, giliran tetap", [A.S.pemain[0].uang, A.S.pemain[3].uang, A.pelaku, A.tahap], [MODAL + 1100, MODAL - 500, 0, "lempar"]); }
{ const A = main(3, [[1, 2]]); A.lakukan(0, { t: "lempar" }); A.lakukan(0, { t: "lewati" }); eq("lelang mulai dari pelaku", [A.pelaku, A.tahap], [0, "lelang"]);
  A.lakukan(0, { t: "tawar", n: 100 }); cek("tawaran rendah ditolak", salah(() => A.lakukan(1, { t: "tawar", n: 150 }))); A.lakukan(1, { t: "tawar", n: 300 }); A.lakukan(2, { t: "mundur" }); A.lakukan(0, { t: "mundur" });
  eq("pemenang lelang", [A.S.milik[3].p, A.S.pemain[1].uang, A.pelaku, A.tahap], [1, MODAL - 300, 0, "selesai"]); }
{ const A = main(2, [[1, 2]]); A.lakukan(0, { t: "lempar" }); A.lakukan(0, { t: "lewati" }); A.lakukan(0, { t: "mundur" }); A.lakukan(1, { t: "mundur" }); eq("lelang tanpa peminat", [A.S.milik[3] ?? null, A.tahap], [null, "selesai"]); }
{ const A = main(2); punya(A, 0, 1); cek("belum lengkap", salah(() => A.lakukan(0, { t: "bangun", i: 1 }))); punya(A, 0, 3); A.lakukan(0, { t: "bangun", i: 1 }); cek("harus merata", salah(() => A.lakukan(0, { t: "bangun", i: 1 })));
  cek("tak bisa gadai kalau kompleks ada bangunan", salah(() => A.lakukan(0, { t: "gadai", i: 3 }))); A.lakukan(0, { t: "bangun", i: 3 }); eq("biaya bangun", A.S.pemain[0].uang, MODAL - 1000);
  A.lakukan(0, { t: "jual", i: 1 }); A.lakukan(0, { t: "jual", i: 3 }); eq("jual setengah harga", A.S.pemain[0].uang, MODAL - 500); A.lakukan(0, { t: "gadai", i: 3 }); A.lakukan(0, { t: "tebus", i: 3 }); eq("gadai-tebus", A.S.pemain[0].uang, MODAL - 540); }
{ const A = main(2); punya(A, 0, 1); punya(A, 1, 3); const x = { uang: 0, kartu: 0, petak: [] };
  A.lakukan(0, { t: "tukar", ke: 1, beri: { ...x, uang: 500 }, minta: { ...x, petak: [3] } }); eq("penerima memutuskan", [A.pelaku, A.tahap], [1, "dagang"]); A.lakukan(1, { t: "terima" }); eq("tukar", [A.S.milik[3].p, A.S.pemain.map(p => p.uang), A.pelaku], [0, [MODAL - 500, MODAL + 500], 0]);
  for (const b of [{ uang: -5 }, { uang: 1.5 }, { uang: "9" }, { petak: ["__proto__"] }, { petak: [3, 3] }, { petak: [39] }, { kartu: 1 }, { uang: 1e8 }]) cek("tawaran jahat " + JSON.stringify(b), salah(() => A.lakukan(0, { t: "tukar", ke: 1, beri: { ...x, ...b }, minta: x })));
  for (const a of [null, {}, { t: "constructor" }, { t: "bangun", i: "1" }, { t: "tukar" }, { t: "tukar", ke: 0 }]) cek("aksi jahat " + JSON.stringify(a), salah(() => A.lakukan(0, a))); }
{ const A = main(2, [[1, 3]]); punya(A, 0, 1, 3); A.S.milik[1].b = 1; A.S.pemain[0].uang = 300; A.lakukan(0, { t: "lempar" }); eq("utang pajak", [A.tahap, A.pelaku], ["bayar", 0]); cek("belum cukup", salah(() => A.lakukan(0, { t: "bayar" }))); cek("tak boleh membangun saat berutang", salah(() => A.lakukan(0, { t: "bangun", i: 3 })));
  A.lakukan(0, { t: "jual", i: 1 }); A.lakukan(0, { t: "gadai", i: 1 }); A.lakukan(0, { t: "gadai", i: 3 }); A.lakukan(0, { t: "bayar" }); eq("lunas", [A.S.pemain[0].uang, A.tahap], [200, "selesai"]); }
{ const A = main(3, [[1, 2]]); punya(A, 1, 1, 3); A.S.milik[3].b = 5; A.S.milik[1].b = 5; punya(A, 0, 6); A.S.milik[6].g = true; A.S.pemain[0].uang = 50; A.S.pemain[0].kartu = ["dana"]; A.lakukan(0, { t: "lempar" }); A.lakukan(0, { t: "bangkrut" });
  eq("bangkrut ke pemain", [A.S.pemain[1].uang, A.S.milik[6], A.S.pemain[1].kartu, A.S.giliran, A.tahap], [MODAL + 50, { p: 1, b: 0, g: true }, ["dana"], 1, "lempar"]); }
{ const A = main(2, [[1, 3]]); A.S.pemain[0].uang = 5; punya(A, 0, 6); A.lakukan(0, { t: "lempar" }); A.lakukan(0, { t: "bangkrut" }); eq("menang", [A.S.fase, A.S.menang, A.S.milik[6] ?? null, A.pelaku], ["tamat", 1, null, null]); }

{ const A = main(3, []); punya(A, 0, 1, 3); A.S.milik[1].b = 5; A.S.milik[3].b = 4; punya(A, 1, 39); A.S.milik[39].g = true; eq("kekayaan", [A.kekayaan(0), A.kekayaan(1), A.kekayaan(2)], [MODAL + 1300 + 4500, MODAL + 2000, MODAL]); }
{ const A = main(3, []); A.S.pemain[1].uang = 20000; A.S.giliran = 1; A.S.fase = "selesai"; A.habiskan(); A.lakukan(1, { t: "selesai" }); eq("putaran diselesaikan dulu", [A.S.giliran, A.tahap], [2, "lempar"]);
  A.S.fase = "selesai"; A.lakukan(2, { t: "selesai" }); eq("terkaya menang", [A.tahap, A.S.menang, A.S.seri, A.pelaku, A.peringkat()[0]], ["tamat", 1, null, null, 1]); }
{ const A = main(2, []); A.S.giliran = 1; A.S.fase = "selesai"; A.habiskan(); A.lakukan(1, { t: "selesai" }); eq("seri", A.S.seri, [0, 1]); }
{ const A = main(3, []); punya(A, 2, 1); A.S.lelang = { petak: 3, tawaran: 0, penawar: null, antre: [0, 1, 2] }; const ev = A.akhiri(); eq("akhiri saat lelang", [A.tahap, A.S.menang, A.S.lelang, ev.at(-1).t, A.akhiri().length], ["tamat", 2, null, "menang", 0]); }
{ const A = main(3, []); A.S.pemain[0].uang = 100; punya(A, 0, 39); A.S.utang = [{ p: 0, ke: 1, jumlah: 500, alasan: "Sewa" }]; A.S.sesudah = { t: "jalan", n: 5 }; A.akhiri(); eq("akhiri: utang mampu dibayar", [A.S.pemain[0].uang, A.kekayaan(0), A.S.pemain[0].bangkrut, A.S.menang], [-400, -400 + A.H[39].harga, false, 1]); }
{ const A = main(3, []); A.S.pemain[0].uang = 100; punya(A, 0, 1); A.S.utang = [{ p: 0, ke: 1, jumlah: 5000, alasan: "Sewa" }]; A.akhiri(); eq("akhiri: utang tak mampu = bangkrut", [A.S.pemain[0].bangkrut, A.S.milik[1].p, A.S.pemain[1].uang, A.S.menang, A.tahap, A.S.utang.length], [true, 1, MODAL + 100, 1, "tamat", 0]); }
{ const A = main(2, []); A.akhiri(); eq("akhiri: seri", A.S.seri, [0, 1]); cek("pemain tidak bisa mengakhiri", salah(() => main(2, []).lakukan(0, { t: "akhiri" }))); }
{ let ok = true; for (let g = 0; g < 400; g++) { const r = acakBenih(g + 7), A = Aturan.baru(D, r, orang(2 + g % 4)); for (let k = r(400); k-- && A.pelaku !== null;) { const p = A.pelaku, t = { lempar: "lempar", beli: "beli", parkir: "tetap", lelang: "mundur", dagang: "tolak", bayar: "bangkrut", selesai: "selesai" }[A.tahap]; try { A.lakukan(p, { t }); } catch (e) { if (!(e instanceof Galat)) throw e; if (t !== "beli") throw e; A.lakukan(p, { t: "lewati" }); } }
  const dulu = A.S.fase === "tamat"; if (r(3) === 0 && !dulu) A.S.pemain[A.S.giliran].uang = 0, A.S.utang.push({ p: A.S.giliran, ke: null, jumlah: 1 + r(6000), alasan: "Pajak" }); A.akhiri();
  const w = A.hidup.map(p => A.kekayaan(p)); ok &&= A.tahap === "tamat" && A.hidup.length > 0 && !A.S.utang.length && !A.S.pemain[A.S.menang].bangkrut && A.kekayaan(A.S.menang) === Math.max(...w) && Math.min(...w) >= 0; } cek("akhiri kapan saja: terkaya menang", ok); }
{ const A = main(2, []); cek("pemain tidak bisa menghabiskan waktu", salah(() => A.lakukan(0, { t: "habiskan" }))); }

{ const A = main(2, [[1, 2]]); A.lakukan(0, { t: "lempar" }); A.lakukan(0, { t: "tidak" }); eq("tidak beli", [A.S.milik[3] ?? null, A.S.pemain.map(p => p.uang), A.pelaku, A.tahap], [null, [MODAL, MODAL], 0, "selesai"]); }
{ const parkir = (d = [1, 2]) => { const A = main(2, [d]); A.S.pemain[0].petak = 20 - d[0] - d[1]; A.lakukan(0, { t: "lempar" }); return A; };
  let A = parkir(); eq("parkir bebas memilih", [A.S.pemain[0].petak, A.tahap, A.pelaku], [20, "parkir", 0]);
  for (const i of [20, 30, 40, -1, 1.5, "3", null, undefined]) cek("tujuan ditolak " + i, salah(() => A.lakukan(0, { t: "pergi", i })));
  A.lakukan(0, { t: "pergi", i: 39 }); eq("pergi ke Afrika", [A.S.pemain[0].petak, A.S.pemain[0].uang, A.tahap], [39, MODAL, "beli"]);
  A = parkir(); A.lakukan(0, { t: "pergi", i: 6 }); eq("lewat START dapat gaji", [A.S.pemain[0].petak, A.S.pemain[0].uang, A.tahap], [6, MODAL + 2000, "beli"]);
  A = parkir(); punya(A, 1, 21); A.lakukan(0, { t: "pergi", i: 21 }); cek("tetap bayar sewa", A.S.pemain[1].uang > MODAL && A.tahap === "selesai");
  A = parkir(); A.lakukan(0, { t: "tetap" }); eq("tetap di parkir", [A.S.pemain[0].petak, A.tahap], [20, "selesai"]);
  A = parkir([2, 2]); A.lakukan(0, { t: "pergi", i: 10 }); eq("kembar tetap lempar lagi, hanya lewat penjara", [A.S.pemain[0].penjara, A.tahap], [0, "lempar"]); }

// ---- ribuan permainan acak dengan pemeriksaan di setiap aksi
let waktu = 0, tamat = 0, giliranTotal = 0, aksiTotal = 0; const lama = [], terpakai = {}, menang = [0, 0, 0, 0, 0];
const JML = 1500;
for (let g = 0; g < JML; g++) {
  const r = acakBenih(g * 7919 + 5), A = Aturan.baru(D, r, orang(2 + g % 4)); let langkah = 0, giliran = 0; const batas = g % 2 ? 10 + r(200) : Infinity, jatah = [0, 0, 0, 0, 0];
  const pilih = L => L[r(L.length)];
  while (A.pelaku !== null && giliran < 1500) {
    if (++langkah > 60000) { cek("macet", false, g); break; }
    const S = A.S, p = A.pelaku, P = S.pemain[p], mine = A.punya(p), t = A.tahap; let a;
    if (P.bangkrut) { cek("pelaku bangkrut", false, g); break; }
    if (t === "lempar" || t === "selesai") {
      const b = mine.filter(i => !A.alasanBangun(p, i) && P.uang > A.H[i].biaya_bangun + 1200), u = mine.filter(i => !A.alasanTebus(p, i) && P.uang > 5000);
      if (b.length) a = { t: "bangun", i: pilih(b) }; else if (u.length) a = { t: "tebus", i: pilih(u) };
      else if (r(5) === 0 && !A.alasanTukar(p)) {
        const lawan = pilih(A.hidup.filter(x => x !== p)), mau = A.punya(lawan).filter(i => A.bisaDitukar(i) && mine.some(j => A.H[j].warna === A.H[i].warna)), kasih = mine.filter(i => A.bisaDitukar(i));
        if (mau.length) { const i = pilih(mau); a = { t: "tukar", ke: lawan, beri: { uang: Math.min(P.uang, A.H[i].harga * (1 + r(3))), kartu: 0, petak: kasih.length && r(2) ? [pilih(kasih)] : [] }, minta: { uang: 0, kartu: 0, petak: [i] } }; }
      }
      a ??= t === "selesai" ? { t: "selesai" } : P.penjara && P.kartu.length ? { t: "bebas" } : P.penjara && P.uang > 3000 && r(2) ? { t: "denda" } : { t: "lempar" };
    } else if (t === "beli") a = P.uang >= A.H[P.petak].harga && r(10) ? { t: "beli" } : { t: r(3) ? "lewati" : "tidak" };
    else if (t === "parkir") { const j = r(40); a = A.bisaDituju(j) ? { t: "pergi", i: j } : { t: "tetap" }; }
    else if (t === "lelang") { const n = S.lelang.tawaran + 100 * (1 + r(4)); a = n <= P.uang && n <= A.H[S.lelang.petak].harga * 1.2 ? { t: "tawar", n } : { t: "mundur" }; }
    else if (t === "dagang") a = { t: r(3) ? "terima" : "tolak" };
    else { const j = mine.filter(i => !A.alasanJual(p, i)), h = mine.filter(i => !A.alasanGadai(p, i));
      a = P.uang >= S.utang[0].jumlah ? { t: "bayar" } : h.length ? { t: "gadai", i: pilih(h) } : j.length ? { t: "jual", i: pilih(j) } : { t: "bangkrut" };
      if (a.t === "bangkrut") cek("daya = uang yang terkumpul", A.daya(p) === P.uang, g); }
    const sebelum = S.pemain.map(x => x.uang), ev = A.lakukan(p, a); terpakai[a.t] = (terpakai[a.t] ?? 0) + 1; aksiTotal++;
    if (a.t === "selesai") { giliran++; jatah[p]++; } if (giliran >= batas) A.habiskan();
    for (const e of ev) { if (e.t === "uang") sebelum[e.p] += e.n; if (e.t === "kartu") terpakai["kartu:" + e.teks] = 1; }
    const s = A.S; let ok = s.pemain.every((x, i) => Number.isInteger(x.uang) && x.uang >= 0 && x.uang === sebelum[i]);
    if (!ok) { cek("uang cocok dengan kejadian", false, g + JSON.stringify(a)); break; }
    for (const i in s.milik) { const m = s.milik[i], k = A.kelompok(+i).map(j => s.milik[j]);
      if (s.pemain[m.p].bangkrut || m.b < 0 || m.b > 5 || (m.b && (!A.lengkap(+i) || k.some(x => x.g || Math.abs(x.b - m.b) > 1)))) { ok = false; cek("petak sah", false, `${g} ${i} ${JSON.stringify(m)}`); } }
    const kartu = s.pemain.flatMap(x => x.kartu); if (s.dek.kesempatan.length + s.dek.dana.length + kartu.length !== 32) { ok = false; cek("jumlah kartu", false, g); }
    if (!ok) break;
    if (langkah % 50 === 0) A.S = JSON.parse(JSON.stringify(A.S));
  }
  if (A.S.habis && A.S.fase === "tamat" && A.hidup.length > 1) {
    waktu++; const w = A.hidup.map(p => A.kekayaan(p)); cek("pemenang memang terkaya", A.kekayaan(A.S.menang) === Math.max(...w) && !A.S.pemain[A.S.menang].bangkrut, g);
    if (A.hidup.length === A.S.pemain.length) cek("jumlah giliran sama", new Set(A.hidup.map(p => jatah[p])).size === 1, g + " " + jatah);
  }
  if (A.S.fase === "tamat") { tamat++; lama.push(A.S.ronde); menang[A.S.menang]++; } giliranTotal += giliran;
}
lama.sort((a, b) => a - b);
cek("semua 32 kartu pernah keluar", Object.keys(terpakai).filter(k => k.startsWith("kartu:")).length === new Set([...D.kesempatan, ...D.dana_umum].map(k => k.teks)).size);
for (const t of ["lempar", "denda", "bebas", "beli", "lewati", "tawar", "mundur", "bayar", "bangkrut", "selesai", "bangun", "jual", "gadai", "tebus", "tukar", "tolak", "terima", "tidak", "pergi", "tetap"]) cek("aksi terpakai " + t, terpakai[t] > 0);
print(`${lulus} lulus, ${gagal} gagal | ${JML} permainan, ${aksiTotal} aksi, tamat ${tamat} (${waktu} karena waktu) | ronde: median ${lama[lama.length >> 1]}, 90% ${lama[Math.floor(lama.length * .9)]} | menang per kursi ${menang}`);
