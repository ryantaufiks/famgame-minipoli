// Scene 3D: memuat aset, cahaya, kamera, animasi, balon nama.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const HEWAN = ["Singa", "Harimau", "Rubah", "Kelinci", "Panther"];
const TINGGI = { Singa: .86, Harimau: .76, Rubah: .84, Kelinci: 1.02, Panther: .76 };
const ATAS = .06, MEJA = -.42;                 // tinggi permukaan petak & meja
const PANGGUNG = new THREE.Vector3(0, MEJA, 14.5);
export const SEL = 40;                          // "petak" di dalam sel penjara
const SKALA = 1.18, SKALA_SEL = .5, SKALA_PILIH = 1.6;
const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const aset = n => new URL(`../aset/${n}`, import.meta.url).href;   // ikut alamat berversi /v/...
const halus = t => t * t * (3 - 2 * t);

export class Dunia {
  constructor(kanvas, wadahBalon) {
    this.wadah = wadahBalon;
    this.tweens = new Set();
    this.bidak = {};
    this.otomatis = true;
    const r = this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: "high-performance" });
    this.dpr = Math.min(devicePixelRatio, 1.5);
    r.setPixelRatio(this.dpr);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = .78;
    r.shadowMap.autoUpdate = false;
    const s = this.s = new THREE.Scene();
    s.background = new THREE.Color(0x24130b);
    s.fog = new THREE.Fog(0x24130b, 34, 75);
    const pm = new THREE.PMREMGenerator(r);
    s.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    s.environmentIntensity = .55;
    const mhr = new THREE.DirectionalLight(0xffdcae, 3.4);
    mhr.position.set(-11, 15, 10);
    mhr.castShadow = true;
    mhr.shadow.mapSize.set(4096, 4096);
    Object.assign(mhr.shadow.camera, { left: -13, right: 13, top: 17, bottom: -13, near: 1, far: 50 });
    mhr.shadow.bias = -.0004;
    mhr.shadow.normalBias = .02;
    const isi = new THREE.DirectionalLight(0x9cc4ff, .7);
    isi.position.set(12, 8, 4);
    s.add(mhr, isi);
    this.cam = new THREE.PerspectiveCamera(35, 1, .1, 150);
    this.rig = { th: .35, ph: .85, r: 23, t: new THREE.Vector3(), mau: { th: .35, ph: .85, r: 23, t: new THREE.Vector3() } };
    this.jam = new THREE.Clock();
    addEventListener("resize", () => this.ukur());
    this.ukur();
  }

  ukur() {
    this.r.setSize(innerWidth, innerHeight, false);
    this.cam.aspect = innerWidth / innerHeight;
    this.lebar = Math.max(1, 1.55 / this.cam.aspect);    // layar sempit: kamera mundur
    this.cam.updateProjectionMatrix();
  }

  async muat(maju) {
    const L = new GLTFLoader();
    const [papan, bidak, dadu] = await Promise.all([
      L.loadAsync(aset("papan.glb"), e => maju(e.loaded / 2.5e6)), L.loadAsync(aset("bidak.glb")), L.loadAsync(aset("dadu.glb"))]);
    const bayang = o => o.traverse(m => { if (!m.isMesh) return;
      m.castShadow = m.receiveShadow = true;
      if (m.material.metalness > .5) { m.material.envMap = this.s.environment; m.material.envMapIntensity = 1.15; }
    });
    bayang(papan.scene); bayang(bidak.scene); bayang(dadu.scene);
    this.s.add(papan.scene);
    const cari = n => papan.scene.getObjectByName(n);
    this.bola = cari("Bola_Dunia"); this.kapal = cari("Kapal"); this.langit = cari("Pesawat_Awan");
    this.bolaQ = this.bola.quaternion.clone();
    this.air = [];
    cari("Laguna").traverse(m => { if (m.isMesh) { m.castShadow = false; this.air.push({ p: m.geometry.attributes.position, a: m.geometry.attributes.position.array.slice() }); } });
    this.meja();
    // bidak + panggung
    const alas = bidak.scene.getObjectByName("Alas");
    const kayu = new THREE.MeshStandardMaterial({ color: 0x4e2f1c, roughness: .5 }), emas = new THREE.MeshStandardMaterial({ color: 0xe2a93b, metalness: 1, roughness: .25 });
    this.panggung = new THREE.Group();
    this.s.add(this.panggung);
    HEWAN.forEach((h, i) => {
      const g = new THREE.Group(), badan = bidak.scene.getObjectByName("Bidak_" + h), a = alas.clone(true);
      const warna = new THREE.MeshStandardMaterial({ roughness: .45, flatShading: true });
      a.traverse(m => { if (m.isMesh && m.material.name === "MI_batu") m.material = warna; });
      g.add(badan, a);
      g.traverse(m => { m.userData.hewan = h; });
      const x = (i - 2) * 1.35, z = .12 * Math.abs(i - 2) ** 1.5;
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(.52, .57, .3, 32), kayu), cin = new THREE.Mesh(new THREE.CylinderGeometry(.565, .57, .04, 32), emas);
      pod.position.set(x, .15, -z); cin.position.set(x, .23, -z);
      pod.castShadow = pod.receiveShadow = true;
      this.panggung.add(pod, cin);
      const el = document.createElement("div");
      el.className = "balon";
      el.append(document.createElement("span"));
      this.wadah.append(el);
      this.s.add(g);
      this.bidak[h] = { g, badan, warna, el, tinggi: TINGGI[h], rumah: new THREE.Vector3(x, .3, -z).add(PANGGUNG) };
    });
    this.panggung.position.copy(PANGGUNG);
    this.dadu = [1, 2].map(k => { const d = dadu.scene.getObjectByName("Dadu_" + k); d.scale.setScalar(2); d.visible = false; this.s.add(d); return d; });
    this.r.setAnimationLoop(() => this.bingkai());
  }

  meja() {
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    const x = c.getContext("2d");
    x.fillStyle = "#54301a"; x.fillRect(0, 0, 1024, 1024);
    let acak = 7;
    const R = () => (acak = acak * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) {                     // serat kayu
      const y = R() * 1024, w = 100 + R() * 700, px = R() * 1024;
      x.fillStyle = R() < .55 ? `rgba(28,13,6,${.05 + R() * .16})` : `rgba(150,88,44,${.03 + R() * .1})`;
      for (const o of [0, -1024]) x.fillRect(px + o, y, w, 1 + R() * 3);
    }
    x.fillStyle = "rgba(15,6,2,.7)";
    for (let y = 0; y < 1024; y += 256) x.fillRect(0, y, 1024, 3);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16); t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: t, roughness: .6 }));
    m.rotation.x = -Math.PI / 2; m.position.y = MEJA; m.receiveShadow = true;
    this.s.add(m);
  }

  // ---------- kamera ----------
  arah(o, paksa) {
    if (!this.otomatis && !paksa) return;
    const m = this.rig.mau;
    if (o.th !== undefined) m.th = this.rig.th + Math.atan2(Math.sin(o.th - this.rig.th), Math.cos(o.th - this.rig.th));
    if (o.ph !== undefined) m.ph = o.ph;
    if (o.r !== undefined) m.r = o.r;
    if (o.t) m.t.copy(o.t);
    if (tenang) { Object.assign(this.rig, { th: m.th, ph: m.ph, r: m.r }); this.rig.t.copy(m.t); }
  }
  putar(dx, dy) { const m = this.rig.mau; m.th -= dx; m.ph = Math.min(1.42, Math.max(.12, m.ph - dy)); }
  zum(f) { const m = this.rig.mau; m.r = Math.min(36, Math.max(4.5, m.r * f)); }
  lihatPilih() { this.arah({ th: 0, ph: 1.27, r: 8.8, t: new THREE.Vector3(0, .1, PANGGUNG.z) }, true); }
  lihatPapan(sisi = 0) { const a = -sisi * Math.PI / 2; this.arah({ th: a + .2, ph: .78, r: 24, t: new THREE.Vector3(Math.sin(a) * 2.3, -.4, Math.cos(a) * 2.3) }); }
  /** Layar pembuka: kamera mengitari papan, hewan-hewan berdiri di beberapa petak. */
  pamer() {
    this.pasang(HEWAN.map((h, i) => [h, [3, 11, 19, 27, 35][i]]));
    this.arah({ th: .5, ph: .9, r: 21, t: new THREE.Vector3(0, -.2, 0) }, true);
  }
  lihatPetak(i) { const p = this.titik(i, 0, 1); this.arah({ th: -Math.floor(i / 10) * Math.PI / 2 + .2, ph: .98, r: 11, t: p.multiplyScalar(.86).setY(.4) }); }

  // ---------- petak & bidak ----------
  titik(i, urut = 0, n = 1) {
    const jajar = (lebar, maks) => n > 1 ? (urut - (n - 1) / 2) * Math.min(lebar, maks / (n - 1)) : 0;   // makin ramai makin rapat
    if (i === SEL) { return new THREE.Vector3(-5, .17, 5.5 + jajar(.28, .84)); }
    const s = Math.floor(i / 10), k = i % 10;
    let ox = 0, oy = -.25;
    if (k === 0) {
      if (i === 10) { ox = -.5 + (n > 1 ? (urut % 2) * .16 : 0); oy = -.5 + urut * Math.min(.3, .9 / Math.max(1, n - 1)); }
      else { ox = jajar(.4, 1.3); oy = i === 0 ? -.12 : i === 20 ? -.52 : -.32; }
    } else {
      const sempit = [2, 17, 33, 4, 38].includes(i);     // petak berisi peti, gerbang, atau cincin
      if (sempit) { oy = -.52; ox = jajar(.26, .78); }
      else if (n > 4) { ox = urut < 3 ? (urut - 1) * .3 : urut === 3 ? -.18 : .18; oy = urut < 3 ? -.48 : .02; }
      else if (n > 1) { ox = urut % 2 ? .23 : -.23; oy = n === 2 ? -.25 : urut < 2 ? -.48 : .02; }
    }
    const lx = (k ? 4.5 - (k - .5) : 5.3) + ox, ly = -5.3 + oy, a = -s * Math.PI / 2;
    return new THREE.Vector3(lx * Math.cos(a) - ly * Math.sin(a), ATAS, -(lx * Math.sin(a) + ly * Math.cos(a)));
  }

  siapkanPilih() {
    this.tata = {};                                      // batalkan sisa animasi merapikan bidak
    this.panggung.visible = true;
    this.dadu.forEach(d => d.visible = false);
    for (const h of HEWAN) { const b = this.bidak[h]; b.g.visible = true; b.g.position.copy(b.rumah); b.g.rotation.y = -(HEWAN.indexOf(h) - 2) * -.1; b.g.scale.setScalar(SKALA_PILIH); }
    this.lihatPilih();
  }
  tandai(h, teks, warna, giliran) {
    const b = this.bidak[h];
    b.warna.color.set(warna || "#a79f92");
    b.el.style.setProperty("--w", warna || "#8a857c");
    b.el.firstChild.textContent = teks;
    b.el.classList.toggle("giliran", !!giliran);
    b.lebar = 0;
  }
  async keStart(daftar) {
    for (const h of HEWAN) { const ada = daftar.includes(h); this.bidak[h].g.visible = ada; }
    this.otomatis ? this.lihatPapan(0) : 0;
    await Promise.all(daftar.map((h, i) => {
      const g = this.bidak[h].g, a = g.position.clone(), z = this.titik(0, i, daftar.length);
      return this.tween(1.1 + i * .15, t => {
        g.position.lerpVectors(a, z, halus(t)); g.position.y += Math.sin(Math.PI * t) * 2.4;
        g.scale.setScalar(SKALA_PILIH + (SKALA - SKALA_PILIH) * t);
      });
    }));
    this.panggung.visible = false;
  }
  hadap(g, sudut, t, awal) { g.rotation.y = awal + Math.atan2(Math.sin(sudut - awal), Math.cos(sudut - awal)) * t; }
  async lompat(h, i, lama = .27) {
    const g = this.bidak[h].g, a = g.position.clone(), z = this.titik(i), r0 = g.rotation.y, r1 = Math.atan2(z.x - a.x, z.z - a.z);
    await this.tween(lama, t => {
      g.position.lerpVectors(a, z, t); g.position.y += Math.sin(Math.PI * t) * .55;
      this.hadap(g, r1, Math.min(1, t * 2), r0);
      const p = 1 + Math.sin(Math.PI * t) * .1; g.scale.set(SKALA / Math.sqrt(p), SKALA * p, SKALA / Math.sqrt(p));
    });
    g.scale.setScalar(SKALA);
  }
  // rapikan semua bidak sesuai isi tiap petak; menghadap keluar papan
  rapikan(posisi) {
    const isi = {}, tata = this.tata;
    for (const [h, i] of posisi) (isi[i] ||= []).push(h);
    return Promise.all(Object.entries(isi).flatMap(([i, hs]) => hs.map((h, u) => {
      const g = this.bidak[h].g, a = g.position.clone(), z = this.titik(+i, u, hs.length), r0 = g.rotation.y, s0 = g.scale.x, s1 = +i === SEL ? SKALA_SEL : SKALA;
      return this.tween(.3, t => { if (tata !== this.tata) return; g.position.lerpVectors(a, z, halus(t)); g.scale.setScalar(s0 + (s1 - s0) * t); this.hadap(g, -Math.floor((+i === SEL ? 10 : i) / 10) * Math.PI / 2, halus(t), r0); });
    })));
  }

  // langsung menempatkan bidak, untuk melanjutkan permainan tersimpan
  pasang(posisi) {
    this.tata = {};
    this.panggung.visible = false; this.dadu.forEach(d => d.visible = false);
    for (const h of HEWAN) this.bidak[h].g.visible = false;
    for (const [h, i] of posisi) { const g = this.bidak[h].g; g.visible = true; g.scale.setScalar(SKALA); g.position.copy(this.titik(i)); }
    return this.rapikan(posisi);
  }
  async terbangKeSel(h) {
    const g = this.bidak[h].g, a = g.position.clone(), z = this.titik(SEL), s0 = g.scale.x;
    await this.tween(1.1, t => { g.position.lerpVectors(a, z, halus(t)); g.position.y += Math.sin(Math.PI * t) * 3; g.rotation.y += .12 * (1 - t); g.scale.setScalar(s0 + (SKALA_SEL - s0) * t); });
  }
  async tumbang(h) {
    const g = this.bidak[h].g, s0 = g.scale.x;
    await this.tween(.9, t => { g.rotation.z = halus(Math.min(1, t * 1.6)) * Math.PI / 2; g.scale.setScalar(s0 * (1 - Math.max(0, t - .6) / .4)); });
    g.visible = false; g.rotation.z = 0;
  }
  naik(h, teks, rugi) {                                  // "+$ 2.000" melayang di atas bidak
    const e = document.createElement("i");
    e.className = "naik" + (rugi ? " rugi" : ""); e.textContent = teks;
    this.bidak[h].el.append(e); setTimeout(() => e.remove(), 1900);
  }

  // ---------- kepemilikan & bangunan ----------
  /** o = null, atau { warna, b: 0..5, g: digadaikan } */
  petak(i, o) {
    const P = this.papanMilik ||= {}, lama = P[i];
    if (!this.bentuk) {
      const segi = (l, t, a, d) => { const s = new THREE.Shape(); s.moveTo(-l, 0); s.lineTo(l, 0); s.lineTo(l, t); s.lineTo(0, a); s.lineTo(-l, t); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
      const cat = (c, r = .5) => new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true });
      this.bentuk = { rumah: segi(.085, .13, .22, .22), hotel: segi(.13, .24, .36, .56).rotateY(Math.PI / 2), hijau: cat(0x1c9a4c), merah: cat(0xc8282d), pelat: new THREE.BoxGeometry(.94, .09, .08), tutup: new THREE.PlaneGeometry(.94, 1.54).rotateX(-Math.PI / 2), gelap: new THREE.MeshBasicMaterial({ color: 0x120c08, transparent: true, opacity: .55, depthWrite: false }) };
    }
    if (lama) { this.s.remove(lama.g); lama.cat.dispose(); delete P[i]; }
    if (!o) return;
    const B = this.bentuk, g = new THREE.Group(), lx = 4.5 - (i % 10 - .5), cat = new THREE.MeshStandardMaterial({ color: o.warna, roughness: .4 });
    g.rotation.y = -Math.floor(i / 10) * Math.PI / 2;
    const taruh = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(lx + x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    taruh(B.pelat, cat, 0, .035, 5.3 + .81);
    if (o.g) { const m = taruh(B.tutup, B.gelap, 0, ATAS + .045, 5.3); m.castShadow = false; }
    const baru = [];
    if (o.b === 5) baru.push(taruh(B.hotel, B.merah, 0, ATAS + .035, 5.3 - .59));
    else for (let k = 0; k < o.b; k++) baru.push(taruh(B.rumah, B.hijau, (k - (o.b - 1) / 2) * .225, ATAS + .035, 5.3 - .59));
    this.s.add(g); P[i] = { g, cat, b: o.b };
    if (o.b > (lama?.b ?? 0)) { const m = baru.at(-1); this.tween(.45, t => { const e = 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; m.scale.setScalar(Math.max(.01, e)); }); }
  }
  kosongkan() { for (const i in this.papanMilik ?? {}) this.petak(+i, null); if (this.koin) this.koin.visible = false; }
  juara(h) {                                             // kamera mengitari pemenang di bawah hujan koin
    const g = this.bidak[h].g, N = 140;
    this.koin ||= (() => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .11, .03, 14), new THREE.MeshStandardMaterial({ color: 0xe8b13c, metalness: 1, roughness: .3, envMap: this.s.environment }), N); m.frustumCulled = false; this.s.add(m); return m; })();
    this.koin.visible = true;
    const d = Array.from({ length: N }, () => ({ x: (Math.random() - .5) * 5, z: (Math.random() - .5) * 5, y: 3 + Math.random() * 9, p: Math.random() * 6 })), M = new THREE.Object3D(), th = this.rig.th, y0 = g.position.y;
    this.tween(tenang ? .2 : 7, t => {
      d.forEach((k, n) => { M.position.set(g.position.x + k.x, Math.max(.1, k.y - t * 7 * 2.1), g.position.z + k.z); const jatuh = M.position.y > .1; M.rotation.set(jatuh ? k.p + t * 40 : 0, k.p, 0); M.updateMatrix(); this.koin.setMatrixAt(n, M.matrix); });
      this.koin.instanceMatrix.needsUpdate = true;
      if (!tenang) { g.position.y = y0 + Math.abs(Math.sin(t * 34)) * .35 * (1 - t); this.arah({ th: th + t * 2.4, ph: 1.12, r: 7, t: g.position.clone().setY(.6) }, true); }
    });
  }

  // ---------- dadu ----------
  kocok(aktif) {
    this.mengocok = aktif;
    if (aktif) this.dadu.forEach(d => d.visible = true);
  }
  sisiKamera() {                                         // arah sisi meja terdekat dengan kamera
    const a = Math.round(this.rig.th / (Math.PI / 2)) * Math.PI / 2;
    return { n: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), x: new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)) };
  }
  async lemparDadu(nilai) {
    this.mengocok = false;
    const { n, x } = this.sisiKamera(), V = THREE.Vector3;
    const muka = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0] };
    await Promise.all(this.dadu.map((d, k) => {
      const tj = Math.random, s = k ? 1 : -1;
      const a = d.visible ? d.position.clone() : n.clone().multiplyScalar(12).addScaledVector(x, s * 1.6).setY(3);
      const z = n.clone().multiplyScalar(7.7 + tj() * .4).addScaledVector(x, s * (.75 + tj() * .35)).setY(MEJA + .42);
      const q = new THREE.Quaternion().setFromUnitVectors(new V(...muka[nilai[k]]), new V(0, 1, 0))
        .premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), tj() * 6.28));
      const sb = new V(tj() - .5, tj() - .5, tj() - .5).normalize(), putar = 14 + tj() * 6, spin = new THREE.Quaternion();
      d.visible = true;
      return this.tween(1.45 + k * .15, t => {
        const e = 1 - (1 - t) ** 2.2;
        d.position.lerpVectors(a, z, e);
        const pantul = t < .4 ? Math.max(0, 1 - (t / .4) ** 2) * (a.y - z.y) + Math.sin(Math.PI * t / .4) * 1.2
          : t < .7 ? Math.sin(Math.PI * (t - .4) / .3) * .85 : t < .88 ? Math.sin(Math.PI * (t - .7) / .18) * .28 : 0;
        d.position.y = z.y + pantul;
        d.quaternion.copy(q).premultiply(spin.setFromAxisAngle(sb, putar * (1 - Math.min(1, t / .88)) ** 1.6));
        // sudut dadu tidak boleh menembus meja saat berputar
        const sisa = Math.min(1, putar * (1 - Math.min(1, t / .88)) ** 1.6);
        d.position.y += .22 * sisa;
      });
    }));
  }

  // ---------- putaran utama ----------
  tween(dur, f) { return new Promise(ok => this.tweens.add({ t: 0, dur: tenang ? dur * .5 : dur, f, ok })); }

  bingkai() {
    const dt = Math.min(.05, this.jam.getDelta()), T = this.waktu = (this.waktu || 0) + dt;
    for (const w of [...this.tweens]) { w.t = Math.min(1, w.t + dt / w.dur); w.f(w.t); if (w.t >= 1) { this.tweens.delete(w); w.ok(); } }
    if (!tenang) {
      this.bola.quaternion.copy(this.bolaQ).multiply(this._q ||= new THREE.Quaternion());
      this._q.setFromAxisAngle(this._y ||= new THREE.Vector3(0, 1, 0), T * .06);
      this.langit.rotation.y = T * .03;
      this.kapal.position.y = Math.sin(T * 1.3) * .012;
      for (const { p, a } of this.air) {
        for (let i = 0; i < a.length; i += 3) p.array[i + 1] = a[i + 1] + Math.sin(T * 1.6 + a[i] * 2.4 + a[i + 2] * 1.8) * .012;
        p.needsUpdate = true;
      }
    }
    if (this.mengocok) {
      const { n, x } = this.sisiKamera();
      this.dadu.forEach((d, k) => {
        d.position.copy(n).multiplyScalar(7.6).addScaledVector(x, (k ? .62 : -.62) + Math.sin(T * 31 + k) * .1).setY(2 + Math.sin(T * 37 + k * 2) * .16);
        d.rotation.set(T * 13 + k, T * 9, T * 11);
      });
    }
    if (this.keliling && !tenang) this.rig.mau.th += dt * .07;
    const g = this.rig, m = g.mau, k = 1 - Math.exp(-dt * 4.2);
    g.th += (m.th - g.th) * k; g.ph += (m.ph - g.ph) * k; g.r += (m.r - g.r) * k; g.t.lerp(m.t, k);
    const R = g.r * this.lebar, sp = Math.sin(g.ph);
    this.cam.position.set(g.t.x + R * sp * Math.sin(g.th), g.t.y + R * Math.cos(g.ph), g.t.z + R * sp * Math.cos(g.th));
    this.cam.lookAt(g.t);
    // bayangan hanya dihitung sering saat ada yang bergerak
    this.hit = (this.hit || 0) + 1;
    if (this.hit % (this.tweens.size || this.mengocok ? (this.lama < 1 / 50 ? 1 : 2) : 10) === 0) this.r.shadowMap.needsUpdate = true;
    this.r.render(this.s, this.cam);
    this.balon();
    // turunkan resolusi bila perangkat kewalahan
    if (!document.hidden) {
      this.lama = (this.lama ?? 1 / 60) * .97 + dt * .03;
      if (T > (this.nilai ?? 4)) this.sesuaikan(T);
    }
  }
  /** Mencari resolusi yang lancar. Kalau menurunkannya tidak menolong (mis. browser membatasi 30 fps), kembalikan. */
  sesuaikan(T) {
    const pasang = d => { this.dpr = d; this.r.setPixelRatio(d); this.ukur(); };
    if (this.coba && this.lama > this.coba.lama * .92) { pasang(this.coba.dpr); this.nilai = Infinity; return; }
    this.coba = null; this.nilai = T + 3;
    if (this.lama > 1 / 45 && this.dpr > .75) { this.coba = { dpr: this.dpr, lama: this.lama }; pasang(Math.max(.75, this.dpr - .25)); }
  }
  balon() {
    const v = this._v ||= new THREE.Vector3(), daftar = [];
    for (const h in this.bidak) {
      const b = this.bidak[h], g = b.g;
      v.copy(g.position); v.y += b.tinggi * g.scale.y + .06; v.project(this.cam);
      const lihat = g.visible && v.z < 1;
      b.el.style.display = lihat ? "" : "none";
      if (lihat) daftar.push({ b, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, z: v.z });
    }
    // balon yang bertabrakan didorong ke atas; yang terdekat dengan kamera tetap di tempat
    daftar.sort((p, q) => p.z - q.z);
    daftar.forEach((d, i) => {
      const w = d.b.lebar ||= d.b.el.firstChild.offsetWidth;
      for (let ulang = 0; ulang < 4; ulang++) for (let j = 0; j < i; j++) {
        const o = daftar[j];
        if (Math.abs(o.x - d.x) < (w + o.b.lebar) / 2 + 4 && Math.abs(o.y - d.y) < 40) d.y = o.y - 41;
      }
      d.b.el.style.transform = `translate(${d.x}px, ${d.y}px)`;
      d.b.el.style.zIndex = 100 - i;
    });
  }
  tunjuk(x, y) {                                         // hewan di titik layar
    const rc = this._rc ||= new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.cam);
    return rc.intersectObjects(HEWAN.map(h => this.bidak[h].g).filter(g => g.visible), true)[0]?.object.userData.hewan;
  }
}
