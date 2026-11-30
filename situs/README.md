# situs/ — Referensi konten (bukan sumber deploy)

> **Status F1c:** Folder ini **bukan sumber deploy**. Situs live dilayani dari `viewer/` via GitHub Pages (`lam.lokal.or.id`). Konten terbaik dari sini sudah/akan digabung ke `viewer/`. Pertahankan folder ini sebagai referensi desain/konten sampai migrasi selesai.

Folder ini berisi draf website Rumah Lam. CSS dan JavaScript masing-masing ada di dalam filenya sendiri (inline di `index.html`, `peta-kata.html`, dan `katalog.html`); tidak ada CDN, tidak ada dependensi, tidak perlu internet.

## Cara membuka

1. Buka `situs/index.html` di browser (klik dua kali / `file://`). Halaman depan langsung tampil.
2. Klik **Jelajah Peta Kata** atau menu **Peta Kata** untuk membuka `situs/peta-kata.html` — **file ini harus berada di folder yang sama** dengan `index.html`.
3. Klik **Katalog** untuk membuka `situs/katalog.html` — daftar produk digital/fisik dan daftar minat via TikTok.
4. Alternatif via server lokal (dari folder `situs/`):

   ```powershell
   python -m http.server 8000
   ```

   lalu buka `http://localhost:8000/index.html` dan `http://localhost:8000/peta-kata.html`.

Catatan: tautan ke halaman yang belum dibuat sengaja tidak dipasang. Yang masih berupa placeholder ditandai jujur di dalam halaman, bukan diarahkan ke halaman kosong.

## Daftar file & status

| File | Status | Keterangan |
|---|---|---|
| `situs/index.html` | **Siap** (landing page + penjualan) | Hero, demo `رَجُلٌ` + lingkaran hijau, Peta Rumah Lam, paket A1–A7, bagian live TikTok, dua jalur A/B, kisah, catatan, demo, kontak. Self-contained; skip link, focus ring, aria-label. |
| `situs/peta-kata.html` | **Siap** (prototipe interaktif) | Peta SVG 3 simpul, kartu hidup 6 mode, 7 tab relasi, pencarian Arab/Latin, badge jujur (`Terverifikasi · Jalur A` vs `Contoh naskah §1.7`), modal misi 4 langkah, skip link & keyboard. Nav kini menuju Beranda, Katalog, Peta Rumah, Kisah, Catatan, Kontak, dan TikTok Live. |
| `situs/katalog.html` | **Siap** (daftar minat) | Katalog 8 produk/layanan: digital, fisik, dan live. Filter kategori, Peta Rumah Lam, alur 4 langkah, FAQ jujur, dan CTA DM TikTok. Belum ada checkout/pembayaran. |
| `situs/README.md` | **Siap** | Catatan pembukaan dan status halaman ini. |

Halaman lain dalam sitemap (`/ruang/*`, `/paket/*`, `/kisah/buka-sesi`, `/kisah/{adegan}`, `/untuk/*`, `/catatan`, `/demo`, `/kontak`) **belum dibuat sebagai file terpisah**. Isinya saat ini diwakili oleh bagian (`#misi`, `#pintu`, `#paket`, `#kisah`, `#catatan`, `#demo`, `#kontak`) di `index.html` dengan status yang disebutkan apa adanya — bukan halaman "Read More" kosong.

## Keputusan yang masih menunggu

- Domain sudah ditetapkan: **`https://lam.lokal.or.id`** — meta `og:url` dan canonical sudah dipasang. E-mail masih placeholder; TikTok sudah memakai `@abudzarrmuhammad`.
- E-mail: pakai `[email pending]`; usulan `mail@lam.lokal.or.id [usulan, belum diputuskan]` belum dipakai sebagai alamat kirim.
- TikTok: sudah diputuskan → [`@abudzarrmuhammad`](https://www.tiktok.com/@abudzarrmuhammad). Dipakai untuk live, DM, dan daftar minat.
- Isi Jilid 2–4 dan daftar 500 kosakata masih `[menunggu keputusan]`. Naskah Bab 3 sudah tersedia di `Naskah-Bab3-Rumah-Lam.md` (di luar folder `situs/`), siap dipakai panel "Kisah" di `peta-kata.html`.

## Jangan jual sebelum uji coba

Uji coba hari ini masih **1–5 murid, informal, belum terdokumentasi**. Karena itu semua paket (A1–A7) berstatus **sedang disiapkan / uji coba**, dan tombol yang dipakai adalah **Daftar minat via DM TikTok** — **bukan checkout, bukan toko, bukan pembayaran**. TikTok Shop baru dibuka setelah satu uji coba sukses dan produk terbukti dipakai anak nyata. Prinsip yang sama berlaku untuk warna: **warna = alat belajar, bukan fatwa**; `[RAGU]` ditampilkan apa adanya, dan manusia yang memutus.
