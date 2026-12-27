# Minipoli Internasional

Permainan papan keluarga 3D berbahasa Indonesia yang berjalan di browser. TV atau PC menjadi papan, dan HP tiap pemain menjadi pengendalinya, tanpa memasang aplikasi.

![Papan permainan Minipoli](docs/main.jpg)

## Fitur

- **Papan 3D low poly** dengan 40 petak dan landmark dari 22 negara dan wilayah, dibuat di Blender.
- **2–5 pemain** dengan bidak Singa, Harimau, Rubah, Kelinci, dan Panther.
- **HP sebagai pengendali:** pindai kode QR, lalu gerakkan kursor, kelola aset, dan ayunkan HP untuk melempar dadu.
- **Gestur tangan** lewat webcam sebagai pengganti mouse.
- **Aturan lengkap:** beli, sewa, lelang, tukar, gadai, bangunan, penjara, dan kebangkrutan.
- **Sesi keluarga** yang bisa dilanjutkan dalam 24 jam, dengan pilihan batas waktu permainan.

## Tampilan

| Layar pembuka | Pilih bidak | Pemenang |
|---|---|---|
| ![Layar pembuka](docs/pembuka.jpg) | ![Pilih bidak](docs/pilih.jpg) | ![Jendela pemenang](docs/juara.jpg) |

**Pengendali di HP**

<p>
  <img src="docs/hp-beli.jpg" width="220" alt="Keputusan membeli di HP">
  &nbsp;&nbsp;
  <img src="docs/hp-aset.jpg" width="220" alt="Daftar aset di HP">
</p>

## Menjalankan

Perlu Python 3 dan koneksi internet. Tidak ada paket tambahan yang harus dipasang.

```bash
python3 server.py
```

Buka `http://localhost:8123` di layar papan, lalu pindai kode QR dengan HP di Wi-Fi yang sama. Ayunan HP memerlukan HTTPS.

## Teknologi

Three.js, MediaPipe Hand Landmarker, WebSocket, Python, dan Blender.

---

Dibuat oleh **Arsya**
