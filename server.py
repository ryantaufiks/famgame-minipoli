#!/usr/bin/env python3
"""Server Minipoli: menyajikan folder web/, meneruskan pesan antara layar (TV/PC) dan HP pemain,
serta menyimpan permainan tiap keluarga di sesi/keluarga.json sampai 24 jam sejak terakhir dimainkan.

Jalankan:  python3 server.py [port]
Hanya memakai pustaka bawaan Python. Bisa dibuka perangkat lain di Wi-Fi yang sama.
"""
import base64, gzip, hashlib, ipaddress, json, os, re, secrets, signal, socket, struct, sys, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

AKAR = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(AKAR, "web")
BERKAS = os.environ.get("MINIPOLI_SESI") or os.path.join(AKAR, "sesi", "keluarga.json")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"       # tanpa huruf yang mirip angka
MAKS_PESAN, MAKS_HP = 65536, 12
UMUR = float(os.environ.get("MINIPOLI_UMUR") or 24 * 3600)      # detik; dihitung sejak terakhir dimainkan
MAKS_KELUARGA, MAKS_SALAH, KUNCI_DETIK = 200, 5, 60

kunci = threading.RLock()
ruang = {}                                        # kode -> {"layar": Soket | None, "rahasia": str, "hp": {id: Soket}}



class Pembatas:
    """Membatasi percobaan yang gagal per kunci: setelah `maks` kali, terkunci `detik`, lalu dua kali lebih lama tiap kali terulang."""

    def __init__(self, maks, detik, paling=3600):
        self.maks, self.detik, self.paling, self.d = maks, detik, paling, {}

    def tunggu(self, k):
        with kunci:
            return max(0, self.d.get(k, (0, 0, 0))[1] - time.time())

    def gagal(self, k):
        with kunci:
            kini = time.time()
            if len(self.d) > 5000:
                self.d = {a: b for a, b in self.d.items() if b[2] > kini}
            n, sampai, lupa = self.d.get(k, (0, 0, 0))
            n = n + 1 if lupa > kini else 1
            if n % self.maks == 0:
                sampai = kini + min(self.paling, self.detik * 2 ** (n // self.maks - 1))
            self.d[k] = (n, sampai, max(sampai, kini) + self.paling)

    def lupa(self, k):
        with kunci:
            self.d.pop(k, None)


# kode 4 angka mudah ditebak mesin, jadi dibatasi per perangkat dan per keluarga (dari semua perangkat)
salah_ip, salah_keluarga = Pembatas(MAKS_SALAH, KUNCI_DETIK), Pembatas(30, 3600)
salah_ruang, buat_ip = Pembatas(60, 60), Pembatas(10, 3600)


class Keluarga:
    """Sesi keluarga: nama + kode 4 angka. Tiap keluarga punya ruang (kode QR) tetap selama sesinya hidup."""

    def __init__(self):
        self.semua, self.kotor = {}, False
        try:
            with open(BERKAS, encoding="utf-8") as f:
                self.semua = json.load(f)
        except FileNotFoundError:
            pass
        except (OSError, ValueError) as e:
            print("Sesi lama tidak terbaca:", e, flush=True)
        self.sapu()
        threading.Thread(target=self.jaga, daemon=True).start()

    @staticmethod
    def rapi(nama):
        kata = str(nama).split()
        if len(kata) > 1 and kata[0].casefold() == "keluarga":      # "Keluarga Taufik" = "Taufik"
            kata = kata[1:]
        return " ".join(kata)[:20]

    @staticmethod
    def sandi(pin, garam):
        return hashlib.pbkdf2_hmac("sha256", pin.encode(), bytes.fromhex(garam), 100000).hex()

    def sapu(self):
        """Hapus sesi yang 24 jam tidak dimainkan. Mengembalikan kode ruangnya."""
        with kunci:
            basi = [k for k, v in self.semua.items() if v["habis"] <= time.time()]
            kode = [self.semua.pop(k)["kode"] for k in basi]
            self.kotor = self.kotor or bool(basi)
        return kode

    def tulis(self):
        with kunci:
            if not self.kotor:
                return
            isi, self.kotor = json.dumps(self.semua, ensure_ascii=False), False
        try:
            os.makedirs(os.path.dirname(BERKAS), exist_ok=True)
            with open(os.open(BERKAS + ".baru", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as f:
                f.write(isi)
            os.replace(BERKAS + ".baru", BERKAS)
        except OSError as e:
            self.kotor = True
            print("Sesi gagal disimpan:", e, flush=True)

    def jaga(self):
        while True:
            time.sleep(1)
            for kode in self.sapu():
                with kunci:
                    layar = ruang.get(kode, {}).get("layar")
                if layar:
                    layar.kirim({"t": "habis"})
            self.tulis()

    def menurut_kode(self, kode):
        return next((v for v in self.semua.values() if v["kode"] == kode), None)

    @staticmethod
    def inti(k):
        """Isi permainan tanpa nomor urut dan jam: papan yang hanya dibiarkan terbuka tidak dianggap dimainkan."""
        k = k or {}
        return [k.get("pemain"), k.get("batas"), {a: b for a, b in (k.get("S") or {}).items() if a not in ("sisa", "habis")}]

    def simpan(self, kode, keadaan):
        """Menyimpan keadaan. Bila permainannya bergerak, umur sesi kembali penuh; mengembalikan sisa barunya (milidetik)."""
        with kunci:
            v = self.menurut_kode(kode)
            if not v or not isinstance(keadaan, dict):
                return None
            main = self.inti(keadaan) != self.inti(v["keadaan"])
            v["keadaan"], self.kotor = keadaan, True
            if main and time.time() + UMUR - v["habis"] > UMUR / 1440:      # cukup sekali semenit
                v["habis"] = time.time() + UMUR
                return int(UMUR * 1000)

    @staticmethod
    def paket(v):
        return {"nama": v["nama"], "kode": v["kode"], "rahasia": v["rahasia"], "sisa": max(0, int((v["habis"] - time.time()) * 1000)), "keadaan": v["keadaan"]}

    @staticmethod
    def bentrok(v, p):
        """Papan sedang terbuka di layar lain: jangan direbut diam-diam, tanyakan dulu."""
        r = ruang.get(v["kode"]) or {}
        saya = str(p.get("layar", ""))            # kosong = halaman versi lama; tidak pernah dianggap layar yang sama
        if r.get("layar") and (not saya or r.get("idlayar", "") != saya) and p.get("pindah") is not True:
            return 409, {"galat": "Papan keluarga %s sedang terbuka di layar lain.%s" % (v["nama"], "" if saya else " Muat ulang halaman ini, lalu masuk lagi untuk memilih nama pemain."), "bentrok": True, "nama": v["nama"], "kode": v["kode"]}

    def layani(self, p, ip):
        """Permintaan /api/keluarga. Mengembalikan (status, isi)."""
        self.sapu()
        aksi = p.get("aksi")
        if aksi == "lanjut":                      # layar dimuat ulang: cukup rahasia ruangnya
            with kunci:
                v = self.menurut_kode(str(p.get("kode")))
                if v and secrets.compare_digest(v["rahasia"].encode(), str(p.get("rahasia")).encode()):
                    return self.bentrok(v, p) or (200, self.paket(v))
            return 404, {"galat": "Sesi sudah berakhir."}
        nama, pin = self.rapi(p.get("nama", "")), str(p.get("pin", ""))
        if not nama or not (len(pin) == 4 and pin.isascii() and pin.isdigit()):
            return 400, {"galat": "Isi nama keluarga dan kode 4 angka."}
        k = nama.casefold()
        if aksi == "buat":
            if buat_ip.tunggu(ip):
                return 429, {"galat": "Terlalu banyak keluarga dibuat dari sini. Coba lagi nanti."}
            buat_ip.gagal(ip)
            garam = secrets.token_hex(16)
            sandi = self.sandi(pin, garam)
            with kunci:
                if k in self.semua:
                    return 409, {"galat": "Nama keluarga ini sudah ada. Tekan Lanjutkan, atau pakai nama lain."}
                if len(self.semua) >= MAKS_KELUARGA:
                    return 503, {"galat": "Terlalu banyak keluarga tersimpan."}
                while True:
                    kode = "".join(secrets.choice(HURUF) for _ in range(5))
                    if kode not in ruang and not self.menurut_kode(kode):
                        break
                v = self.semua[k] = {"nama": nama, "garam": garam, "sandi": sandi, "kode": kode, "rahasia": secrets.token_urlsafe(18), "habis": time.time() + UMUR, "keadaan": None}
                self.kotor = True
                return 200, self.paket(v)
        if aksi not in ("masuk", "cari"):
            return 400, {"galat": "Permintaan tidak dikenal."}
        with kunci:                               # dihitung gagal dulu, supaya tebakan serentak tidak lolos
            t = max(salah_ip.tunggu(ip), salah_keluarga.tunggu(k))
            if t:
                return 429, {"galat": "Terlalu banyak salah kode. Coba lagi %s lagi." % ("%d detik" % (t + 1) if t < 90 else "%d menit" % (t / 60 + 1))}
            salah_ip.gagal(ip)
            salah_keluarga.gagal(k)
            v = self.semua.get(k)
        if not secrets.compare_digest(self.sandi(pin, v["garam"] if v else "00" * 16), v["sandi"] if v else "-"):
            return 403, {"galat": "Nama keluarga atau kodenya tidak cocok."}
        with kunci:
            salah_ip.lupa(ip)
            salah_keluarga.lupa(k)
            if aksi == "masuk":
                return self.bentrok(v, p) or (200, self.paket(v))
            if not (ruang.get(v["kode"]) or {}).get("layar"):
                return 409, {"galat": "Papan keluarga %s belum dibuka. Buka Minipoli di TV dan masuk dengan nama keluarga yang sama." % v["nama"]}
            return 200, {"nama": v["nama"], "kode": v["kode"]}


def ip_lokal():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.0.2.1", 9)      )         # tidak mengirim apa pun; hanya memilih antarmuka jaringan
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


class Soket:
    """WebSocket minimal (RFC 6455): teks, ping/pong, tutup."""

    def __init__(self, sock, baca):
        self.s, self.r, self.k = sock, baca, threading.Lock()

    def _bingkai(self, op, isi):
        n = len(isi)
        kepala = bytes([0x80 | op]) + (bytes([n]) if n < 126 else b"\x7e" + struct.pack(">H", n) if n < 65536 else b"\x7f" + struct.pack(">Q", n))
        with self.k:
            self.s.sendall(kepala + isi)

    def kirim(self, obj):
        try:
            self._bingkai(1, json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode())
        except OSError:
            self.tutup()

    def tutup(self):
        try:
            self.s.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass

    def _pas(self, n):
        b = self.r.read(n)
        if b is None or len(b) < n:
            raise ConnectionError
        return b

    def pesan(self):
        """Menghasilkan objek JSON sampai sambungan putus. Diam 40 detik = putus (klien mengirim denyut)."""
        utuh = b""
        while True:
            a, b = self._pas(2)
            op, n = a & 15, b & 127
            if n == 126:
                n = struct.unpack(">H", self._pas(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._pas(8))[0]
            if not b & 128 or n + len(utuh) > MAKS_PESAN:
                return
            topeng, isi = self._pas(4), self._pas(n)
            isi = bytes(c ^ topeng[i & 3] for i, c in enumerate(isi))
            if op == 8:
                return
            if op == 9:
                self._bingkai(10, isi)
            elif op in (0, 1):
                utuh += isi
                if a & 128:
                    try:
                        obj = json.loads(utuh)
                    except ValueError:
                        return
                    utuh = b""
                    if isinstance(obj, dict):
                        yield obj


class Berkas:
    """Versi isi web/ dan salinan gzip di memori. Alamat /v/<versi>/... boleh disimpan browser dan Cloudflare selamanya."""

    def __init__(self):
        self.gz, self.cek, self.versi = {}, 0, ""

    def kini(self):
        with kunci:
            if time.time() - self.cek > 2:
                h = hashlib.sha256()
                for d, sub, isi in os.walk(WEB):
                    sub.sort()
                    for n in sorted(isi):
                        if not n.startswith("."):
                            st = os.stat(os.path.join(d, n))
                            h.update(("%s %d %d\n" % (os.path.join(d, n), st.st_mtime_ns, st.st_size)).encode())
                self.cek, self.versi = time.time(), h.hexdigest()[:12]
            return self.versi

    def baca(self, jalur):
        """(isi asli, isi gzip) dengan singgahan menurut waktu ubah."""
        st = os.stat(jalur)
        tanda = (st.st_mtime_ns, st.st_size)
        ada = self.gz.get(jalur)
        if not ada or ada[0] != tanda:
            with open(jalur, "rb") as f:
                isi = f.read()
            ada = self.gz[jalur] = (tanda, isi, None if jalur.endswith((".png", ".webp")) else gzip.compress(isi, 6))
        return ada[1], ada[2]


berkas = Berkas()


class Penangan(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 120                                 # lebih lama dari sambungan menganggur cloudflared (90 detik)
    disable_nagle_algorithm = True
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary", ".webp": "image/webp", ".json": "application/json"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=WEB, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Robots-Tag", "noindex")          # permainan keluarga tidak perlu muncul di mesin pencari
        self.send_header("Referrer-Policy", "same-origin")
        super().end_headers()

    @property
    def lewat_tunnel(self):
        return self.client_address[0] == "127.0.0.1" and "CF-Connecting-IP" in self.headers

    @property
    def ip(self):
        """Alamat pemain sebenarnya. Header Cloudflare hanya dipercaya dari cloudflared di komputer ini."""
        try:
            a = ipaddress.ip_address(self.headers["CF-Connecting-IP"] if self.lewat_tunnel else self.client_address[0])
        except ValueError:
            return self.client_address[0]
        return str(ipaddress.ip_network("%s/64" % a, False)) if a.version == 6 else str(a)

    def ke_https(self):
        """http:// lewat tunnel dialihkan: kamera dan kode keluarga perlu sambungan aman."""
        if not (self.lewat_tunnel and self.headers.get("X-Forwarded-Proto", "https") == "http"):
            return False
        self.send_response(301)
        self.send_header("Location", "https://%s%s" % (self.headers.get("Host", ""), self.path))
        self.send_header("Content-Length", "0")
        self.end_headers()
        return True

    do_HEAD = lambda self: self.do_GET()

    def sajikan(self, jalur):
        m = re.match(r"/v/([0-9a-f]{12})(/.+)", jalur)
        versi = berkas.kini()
        tetap = bool(m) and m.group(1) == versi
        nyata = self.translate_path(m.group(2) if m else "/index.html" if jalur == "/" else jalur)
        if not os.path.realpath(nyata).startswith(os.path.realpath(WEB) + os.sep) or not os.path.isfile(nyata):
            return self.send_error(404)
        isi, gz = berkas.baca(nyata)
        if nyata.endswith(".html"):
            isi = isi.replace(b"{{v}}", b"/v/" + versi.encode())
            gz, tetap = gzip.compress(isi, 6), False
        pakai = gz is not None and "gzip" in self.headers.get("Accept-Encoding", "")
        tanda = '"%s%s"' % (hashlib.sha256(isi).hexdigest()[:16], "-gz" if pakai else "")
        sama = tanda in self.headers.get("If-None-Match", "").replace("W/", "")
        self.send_response(304 if sama else 200)
        self.send_header("Content-Type", self.guess_type(nyata))
        self.send_header("ETag", tanda)
        self.send_header("Vary", "Accept-Encoding")
        self.send_header("Cache-Control", "public, max-age=31536000, immutable" if tetap else "private, no-cache")
        if not sama:
            b = gz if pakai else isi
            if pakai:
                self.send_header("Content-Encoding", "gzip")
            self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        if not sama and self.command != "HEAD":
            self.wfile.write(b)

    def do_GET(self):
        jalur = urlparse(self.path)
        if jalur.path == "/ws":
            return self.soket(parse_qs(jalur.query)) if self.command == "GET" else self.send_error(405)
        if self.ke_https():
            return
        if any(b.startswith(".") for b in jalur.path.split("/")):
            return self.send_error(404)
        if jalur.path in ("/hp", "/hp/"):
            return self.sajikan("/hp.html")
        self.sajikan(jalur.path)

    def do_POST(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = -1
        asal = urlparse(self.headers.get("Origin", "")).netloc
        if self.path != "/api/keluarga" or not 0 < n <= 4096 or asal != self.headers.get("Host"):
            self.close_connection = True
            return self.send_error(403)
        try:
            p = json.loads(self.rfile.read(n))
            status, isi = keluarga.layani(p, self.ip) if isinstance(p, dict) else (400, {"galat": "Permintaan tidak dikenal."})
        except ValueError:
            status, isi = 400, {"galat": "Permintaan tidak dikenal."}
        b = json.dumps(isi, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def soket(self, q):
        self.close_connection = True
        asal = urlparse(self.headers.get("Origin", "")).netloc
        kunci_ws = self.headers.get("Sec-WebSocket-Key")
        if not kunci_ws or asal != self.headers.get("Host"):        # tolak situs lain yang mencoba menyambung
            return self.send_error(403)
        terima = base64.b64encode(hashlib.sha1((kunci_ws + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
        self.wfile.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n" % terima).encode())
        self.wfile.flush()
        self.connection.settimeout(40)
        self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        s, satu = Soket(self.connection, self.rfile), lambda n: q.get(n, [""])[0]
        try:
            if satu("peran") == "layar":
                self.layar(s, satu("kode"), satu("rahasia"), satu("layar")[:64], satu("pindah") == "1")
            else:
                self.hp(s, satu("kode").upper(), satu("id"))
        except (OSError, ConnectionError, ValueError):
            pass

    def layar(self, s, kode, rahasia, idlayar, pindah):
        with kunci:
            r, v = ruang.get(kode), keluarga.menurut_kode(kode)
            punya = v or r                        # sesi yang baru habis boleh diteruskan sampai layarnya ditutup
            sah = secrets.compare_digest(punya["rahasia"].encode(), rahasia.encode()) if punya else \
                len(kode) == 5 and set(kode) <= set(HURUF) and 12 <= len(rahasia) <= 64
            if sah:
                r = ruang.setdefault(kode, {"layar": None, "rahasia": rahasia, "hp": {}})
                if r["layar"] and (not idlayar or r.get("idlayar", "") != idlayar) and not pindah:      # layar lama yang tersambung lagi tidak boleh merebut
                    sah = None
                else:
                    lama, r["layar"], r["idlayar"] = r["layar"], s, idlayar
                ada = list(r["hp"])
        if not sah:
            return s.kirim({"t": "diganti" if sah is None else "ditolak"})
        if lama:
            lama.kirim({"t": "diganti"})
            lama.tutup()
        s.kirim({"t": "ruang", "kode": kode, "alamat": "http://%s:%d" % (ip_lokal(), PORT)})
        for i in ada:
            s.kirim({"t": "masuk", "id": i})
        try:
            for p in s.pesan():
                if p.get("t") == "simpan":
                    if r["layar"] is s:
                        sisa = keluarga.simpan(kode, p.get("keadaan"))
                        if sisa:
                            s.kirim({"t": "umur", "sisa": sisa})
                elif p.get("t") == "ke":
                    with kunci:
                        tujuan = r["hp"].get(p.get("id"))
                    if tujuan:
                        tujuan.kirim(p.get("m"))
        finally:
            with kunci:
                milik = r["layar"] is s
                if milik:
                    r["layar"] = None
                sisa = list(r["hp"].values()) if milik else []
                if milik and not r["hp"]:
                    threading.Timer(600, self.bersih, (kode,)).start()
            for h in sisa:
                h.kirim({"t": "layar-putus"})

    @staticmethod
    def bersih(kode):
        with kunci:
            r = ruang.get(kode)
            if r and not r["layar"] and not r["hp"]:
                del ruang[kode]

    def hp(self, s, kode, i):
        if salah_ruang.tunggu(self.ip):
            return s.kirim({"t": "tolak", "alasan": "Terlalu banyak percobaan. Coba lagi beberapa menit lagi."})
        with kunci:
            r = ruang.get(kode)
            if not r and not keluarga.menurut_kode(kode):
                salah_ruang.gagal(self.ip)
            alasan = "Papan belum dibuka atau sesinya sudah berakhir. Masuk dengan nama keluarga." if not r else \
                "Terlalu banyak HP tersambung." if len(r["hp"]) >= MAKS_HP and i not in r["hp"] else \
                "Sambungan tidak sah." if not 8 <= len(i) <= 64 else None
            if not alasan:
                lama, r["hp"][i] = r["hp"].get(i), s
        if alasan:
            s.kirim({"t": "tolak", "alasan": alasan})
            return
        if lama:
            lama.kirim({"t": "tolak", "berhenti": True, "alasan": "Halaman ini dibuka di tab lain."})
            lama.tutup()

        def ke_layar(o):
            with kunci:
                l = r["layar"]
            if l:
                l.kirim(o)
            return l
        if not ke_layar({"t": "masuk", "id": i}):
            s.kirim({"t": "layar-putus"})
        try:
            for p in s.pesan():
                if p.get("t") != "denyut":
                    ke_layar({"t": "dari", "id": i, "m": p})
        finally:
            with kunci:
                milik = r["hp"].get(i) is s
                if milik:
                    del r["hp"][i]
            if milik:
                ke_layar({"t": "keluar", "id": i})


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 128

    def handle_error(self, request, client_address):
        if not isinstance(sys.exc_info()[1], (OSError, ConnectionError)):
            super().handle_error(request, client_address)


keluarga = Keluarga()

if __name__ == "__main__":
    srv = Server(("0.0.0.0", PORT), Penangan)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))      # Mac dimatikan: simpan sesi dulu
    print("Di komputer ini : http://localhost:%d" % PORT)
    print("Di TV / HP      : http://%s:%d  (Wi-Fi yang sama)" % (ip_lokal(), PORT), flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        keluarga.tulis()
