# ProTalent — Entertainment Marketplace (PWA statis)

**Dikelola oleh PT. SKALA ESTAT.** Talent diinput admin, pembayaran hanya transfer bank ke rekening perusahaan, talent punya dashboard & kalender sendiri.

Versi **PWA HTML murni** dari ProTalent: tanpa Python/Flask, tanpa server backend. Semua logika (login, pesanan, harga & PPN, termin, kontrak, panel admin, dashboard talent, verifikasi transfer) berjalan di browser lewat `js/server.js`. Datanya tersimpan di IndexedDB perangkat masing-masing, termasuk foto dan video unggahan.

## Struktur

```
protalent-pwa/
├── index.html              # halaman utama
├── manifest.webmanifest    # Web App Manifest (install ke layar utama)
├── sw.js                   # Service Worker (cache untuk offline)
├── css/style.css           # desain (tema gelap/terang)
├── js/
│   ├── data.js             # konstanta, tarif, data demo
│   ├── server.js           # "backend" di browser (pengganti app.py)
│   ├── app.js              # tampilan aplikasi (SPA)
│   ├── i18n.js             # kamus Indonesia → English
│   ├── icons.js            # ikon Lucide (dibundel)
├── icons/                  # ikon PWA, favicon, apple-touch-icon
└── img/                    # logo & gambar placeholder
```

## Menjalankan di VS Code

1. Buka folder `protalent-pwa` di VS Code (**File → Open Folder…**).
2. Pasang ekstensi **Live Server** (akan disarankan otomatis).
3. Klik kanan `index.html` → **Open with Live Server**. Browser terbuka di `http://127.0.0.1:5500`.

Bisa juga lewat terminal, tanpa ekstensi:

```bash
python -m http.server 8000
```

lalu buka **http://localhost:8000**.

> Sebaiknya jangan dibuka dengan klik dua kali (`file://`), karena Service Worker (offline & install) hanya aktif lewat `http://localhost` atau `https://`.

## Online & install ke HP

Unggah seluruh isi folder ke hosting statis HTTPS mana pun (GitHub Pages, Netlify, Vercel, Firebase Hosting, cPanel). Buka di HP, lalu pilih **Install App / Tambahkan ke Layar Utama**.

## Akun demo (kata sandi `demo123`)

| Peran | Email |
|---|---|
| Customer | `customer@demo.id` |
| Talent | `dj@demo.id`, `trio@demo.id`, `band@demo.id`, `mc@demo.id` |
| Admin ProTalent | `admin@protalent.id` |

## Alur utama

1. **Admin** → Panel Admin → *Kelola Talent* → **Tambah Talent**: kategori, jenis talent (maks. 50 kata), **3 tarif per jam** (Reguler · Mini Event · Event), bio (±500 kata), pengalaman, pendidikan, keahlian, foto profil & sampul, serta email + kata sandi login talent. Setelah disimpan, unggah galeri foto & video.
2. **Admin** → *Rekening & WhatsApp*: isi nomor rekening BCA a.n. PT. SKALA ESTAT (tampil di halaman pembayaran) dan nomor WhatsApp admin (dipakai tombol WhatsApp hijau di seluruh aplikasi).
3. **Customer** memilih jenis acara → harga otomatis mengikuti tarifnya → transfer ke rekening PT → unggah bukti transfer.

   | Tarif | Jenis acara |
   |---|---|
   | Reguler | Café / Bar / Resto · Ulang Tahun · Lamaran / Engagement · Acara Keluarga / Syukuran |
   | Mini Event | Gathering · Corporate Event · Dinner / Gala Dinner · Launching / Seminar |
   | Event | Wedding · Festival · Konser · Pensi / Acara Kampus · Acara Adat |

   Daftar jenis acara dapat diubah di `js/data.js` (`RATE_TIERS`).
4. **Admin** → *Verifikasi Pembayaran*: cocokkan dengan mutasi rekening → Verifikasi (jadwal talent terkunci) atau Tolak dengan alasan.
5. **Talent** login → melihat pesanan terkonfirmasi dan mengatur kalender ketersediaan (blokir tanggal/jam).

Data demo bisa dipulihkan kapan saja dari **Akun → Data aplikasi → Reset data demo**.

## Catatan penting

- **Data per perangkat.** Karena tidak ada server, akun dan pesanan yang dibuat di satu browser tidak terlihat di browser atau HP lain. Talent yang ditambahkan admin di laptop admin tidak akan terlihat oleh customer di HP lain, dan pesanan customer tidak muncul di dashboard talent di perangkat lain. Untuk marketplace sungguhan dengan banyak pengguna, `js/server.js` perlu diganti dengan backend/database online (mis. Firebase, Supabase, atau Flask versi sebelumnya).
- **Pembayaran** hanya transfer bank ke rekening perusahaan, diverifikasi manual oleh admin. Tidak ada QRIS, e-wallet, atau pembayaran langsung ke talent.
- **Setelah mengubah file JS/CSS**, naikkan versi `CACHE` di `sw.js` (mis. `protalent-pwa-v4`) agar pengguna mendapat versi terbaru.
