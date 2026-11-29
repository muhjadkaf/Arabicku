# Spesifikasi Aplikasi — Metode Lisanun Arabiyun Mubin (Rumah Lam)

Draf v0.1 · 16 November 2026 · Dokumen kerja (hasil wawancara & brainstorming)
Status: **spesifikasi, belum dibangun** · Direferensikan oleh: `Rencana-Lembaga-Lam.md` · Menang atas: keputusan desain stiker tetap **Tab 1 (1).md Revisi 4**

---

## 1. Tujuan & posisi dokumen

Aplikasi ini adalah **pendamping** metode Lisanun Arabiyun Mubin — bukan penggantinya. Metode
bekerja lewat tubuh (tangan, mata, telinga, mulut) dan benda fisik (stiker, binder, kartu komik).
Aplikasi hanya memperkuat itu: memberi suara, memberi peta, dan mencatat jejak.

Dokumen ini bukan ijin membangun tanpa akhir. **"Semuanya sekaligus" di sini berarti PETA aplikasi,
bukan satu kiriman.** Setiap tonggak (v0 → v1 → v2) adalah kiriman nyata yang dipakai nyata,
baru maju ke tonggak berikutnya.

Keputusan yang mengikat (hasil wawancara 16 Nov 2026):
- Pengguna pertama: **murid gladi tertutup** — bukan publik, bukan orang tua dulu.
- Pembuat: **pemilik metode + no-code** — bukan freelancer, bukan developer.
- Platform: **web dulu (browser HP), APK belakangan** — install tidak dipaksakan.
- Modal: **< Rp500.000** — gratis/murah dulu.
- Tenggat: **tidak dikejar** — tonggak berfitur, bukan tanggal palsu.
- Sesi perdana tetap diurut: **gladi tertutup (rumah) → sesi publik di masjid/majelis**.
- Bila hasil uji coba biasa saja: **evaluasi jujur metode dulu**, sebelum fitur ditambah.

## 2. Prinsip produk

1. **Menguatkan fisik, bukan mengganti.** Tidak ada konten yang hanya ada di layar padahal
   seharusnya ditempel, dipegang, atau ditulis murid.
2. **Pintu dulu, fitur kemudian.** Setiap layar harus bisa ditunjuk sebagai "ini Pintu Cara /
   Ruh / Jiwa / Jasad".
3. **Satu ketukan = satu pengalaman.** Murid usia bahasa nol tidak membaca menu. Navigasi =
   gambar pintu, bukan daftar teks.
4. **Bekerja offline sebisa mungkin** di tampilan inti (kartu + audio tercache), karena gladi
   & majelis belum tentu WiFi stabil.
5. **Tidak ada akun, tidak ada password, tidak ada data anak.** Identitas = nama panggilan saja.
6. **Tidak ada istilah tata bahasa di layar murid.** Sama seperti stiker: warna, bentuk,
   cerita — bukan "rafa'/nashab".

## 3. Pengguna & konteks

| Pengguna | Kebutuhan | Layar utama |
|---|---|---|
| Murid (usia berapa pun, usia bahasa nol) | Mendengar, melihat, bermain, bangga | Beranda Rumah Lam → 4 pintu |
| Pendamping / Game Master | Buka suasana, jalankan misi, catat 3 metrik | Mode Pendamping (sederhana) |
| Orang tua (fase 2) | Melihat binder anak, terharu, bangga | Rekap binder (baca saja) |
| Guru ToT (fase 3) | Modul pelatihan, sertifikat | Belum di v0/v1 |

Perangkat: HP Android murah (kelas menengah bawah), layar kecil, speaker HP. Tidak butuh kamera,
GPS, atau notifikasi push di v1.

## 4. Peta fitur ("semuanya") — dipetakan, bukan dikerjakan semua

### Modul A — Beranda: Rumah Lam
- Ilustrasi Rumah Lam (4 pintu). Ketuk pintu → masuk.
- Nama: "Rumah Lam" · sub-judul kecil: "Lisanun Arabiyun Mubin".
- Tidak ada teks panjang di beranda. Satu kalimat sambutan + audio pembuka (Bab 3 ringkas).

### Modul B — Pintu Cara (Jilid 1 · inti v1)
- **4 pos guru**: Al-Khaththath (menulis) · Al-Qari' (membaca) · Al-Katib (mencatat) ·
  An-Nathiq (berbicara). Ilustrasi + audio perkenalan masing-masing ±20 detik.
- **Perpustakaan kuartet**: 84 kartu (Level 1: 4 sosok · Level 2: 16 kompetensi ·
  Level 3: 64 langkah). Kartu bersuara: ketuk kartu → narator menyebut nama kompetensi/langkah.
- **M1 versi digital**: mencocokkan varian stiker (hitam/kuning/hijau/merah) ↔ lingkaran
  pengaruhnya. Hanya untuk pendamping yang sudah pegang stiker fisik — bukan pengganti sesi fisik.
- **Jalur bunyi huruf & harakat**: dengar huruf/harakat → tunjuk yang benar (drill telinga).

### Modul C — Binder digital (pengganti stempel digital, pendamping ritual fisik)
- Checklist kosakata & kalimat yang "sudah masuk binder anak" — ditandai pendamping,
  bukan diklik anak sendiri (agar jadi momen bangga bersama).
- Target: ±500 kosakata · ±100 kalimat (sesuai Bab 1).
- Tampilan "Rak binder": kotak-kotak terisi bertahap, mirip stiker tertempel.

### Modul D — Pintu Ruh & Pintu Jiwa (v2, teaser di v1)
- v1: hanya 1 layar "terkunci" bergambar pintu + kalimat "Pintu ini belum dibuka. Kunjungi
  Rumah Lam untuk membukanya." — umpan hari depan, membangun rasa menunggu.
- Isi penuh = Jilid 2 & 3, belum dibahas di spesifikasi ini.

### Modul E — Mode Pendamping (tersembunyi: tekan lama logo 5 detik)
- Naskah buka-sesi (Bab 3 ringkas) + audio.
- Lembar ukur 1 menit: ketepatan sendiri / mau kembali / jumlah stiker di binder / catatan.
- Simpan sebagai catatan teks lokal (atau Google Form terhubung — lebih mudah, gratis).

### Modul F — Untuk orang tua (fase 2)
- Rekap baca-saja binder + 1 video anak menempel stiker. Belum di v0/v1.

## 5. Tonggak pengerjaan

| Tonggak | Isi kiriman | Definition of Done | Alat (Rp0) | Biaya |
|---|---|---|---|---|
| **v0** | Halaman web: 40 kata Halaman A Figma + audio per kata + 4 pintu (gambar) + QR per kartu; narasi pembuka | QR di 10 kartu uji dipindai dari HP teman, bunyi keluar | Google Sites + YouTube (unlisted) + QR generator | Rp0 |
| **v1** | Web app inti: Beranda + 4 pintu (1 berfungsi penuh) + kuartet bersuara + binder tracker + mode pendamping | Murid gladi pakai sendiri 15 menit tanpa diajar; 3 metrik tercatat | Glide (free tier) atau FlutterFlow free + Canva | ≤ Rp500 rb (domain opsional Rp150–250 rb/tahun) |
| **v2** | APK Android + game M1 penuh + unlock Pintu Ruh (Jilid 2) | Dipakai ≥5 murid ≥2 sesi; retensi kembali | AppInventor / Flutter / jasa developer | Kas dari kas |

**Aturan tonggak:** v1 tidak mulai sebelum v0 dipakai di gladi dan 1 catatan metrik masuk.

## 6. Stack & biaya (< Rp500.000)

| Kebutuhan | Alat | Harga |
|---|---|---|
| Halaman v0 | Google Sites | Rp0 |
| Hosting audio | YouTube unlisted / Google Drive | Rp0 |
| QR code | qr-code-generator / sejenisnya | Rp0 |
| Web app v1 | Glide free tier (cukup untuk ≤ 10 pengguna & data kecil) | Rp0 |
| Desain/ilustrasi | Canva (free) + aset Figma "LAM — Starter Uji Coba Perdana" | Rp0 |
| Domain (opsional) | mis. rumahlam.web.id / .my.id | Rp25 rb – Rp250 rb/tahun |
| Audio rekam | Suara pemilik via HP + aplikasi rekam bawaan; edit: CapCut/Audacity | Rp0 |
| Peluncuran APK (nanti) | Google Play Developer fee | $25 (≈ Rp400 rb) — **v2 saja** |

Total v0+v1: **Rp0 – Rp250.000**, jauh di bawah plafon.

## 7. Struktur konten yang harus disiapkan (checklist aset)

### Audio (rekam dengan HP, suara pelan & hangat, tanpa musik)
- [ ] 1 narasi pembuka Bab 3 ringkas (±90 detik) — teks dari Bab 3 Bab Ringkas (tulis dulu ±1 halaman)
- [ ] 4 perkenalan guru (Al-Khaththath, Al-Qari', Al-Katib, An-Nathiq), ±20 detik/guru
- [ ] 40 kata Halaman A Figma (id l001–l040) — 1 kata = 1 file, dinamai `l001_kata.m4a`
- [ ] 4 harakat dasar (fathah, kasrah, dhammah, sukun) + 4 huruf contoh
- [ ] 16 kompetensi (nama saja, ±5 detik/kompetensi)
- Semua audio Arab: **validasi pelafalan** oleh penutur Arab/ustadz sebelum rilis v1.

### Visual
- [ ] Ekspor PNG Halaman A–E dari Figma (sudah diset exportSettings)
- [ ] Ilustrasi Rumah Lam berpintu 4 (Canva free / gambar tangan difoto)
- [ ] 4 ikon guru (boleh placeholder dulu di v0; final di v1)
- [ ] Kartu komik Rumah Lam (sudah ada: Halaman E Figma)

### Salinan teks (ID + EN, sesuai Bab 1 — terjemah tidak diperkenalkan di Jilid 1, tapi tercetak)
- [ ] Semua string UI bahasa Indonesia; nol istilah tata bahasa di layar murid
- [ ] Nama file, nama folder, dan id kartu mengikuti id Figma/Tab 1 (`l001` dst.)

## 8. Alur layar (v1)

```
Beranda Rumah Lam
├── (tekan lama logo 5 dtk) Mode Pendamping
│     ├── Naskah buka-sesi + audio
│     └── Lembar ukur 1 menit → Google Form
├── Pintu Cara ✓
│     ├── Pos 1 Al-Khaththath → 4 kompetensi → 16 langkah (kartu bersuara)
│     ├── Pos 2 Al-Qari'      → 4 kompetensi → 16 langkah
│     ├── Pos 3 Al-Katib      → 4 kompetensi → 16 langkah
│     └── Pos 4 An-Nathiq     → 4 kompetensi → 16 langkah
├── Pintu Ruh   🔒 (teaser)
├── Pintu Jiwa  🔒 (teaser)
├── Pintu Jasad 🔒 (teaser → Jilid 4 = katalog; fase v2)
└── Binder Saya  → rak 500 kosakata / 100 kalimat (centang oleh pendamping)
```

Navigasi balik selalu ke Beranda. Tidak ada menu hamburger, tidak ada pengaturan, tidak ada iklan.

## 9. Data & privasi

- Tidak ada akun anak. Identitas binder: nama panggilan bebas (boleh nama hewan).
- Catatan metrik disimpan di Google Form milik pemilik (Google akun pendidik sendiri) —
  tidak ada server sendiri, tidak ada database anak.
- Foto/video uji coba: minta izin lisan/tulisan orang tua; disimpan lokal; tidak diunggah
  tanpa izin (aturan TikTok tetap berlaku: hanya konten yang diizinkan).
- Jika v2 butuh database: pakai Supabase/Firebase free tier; data minimal; kebijakan
  privasi 1 halaman ditulis sebelum publik.

## 10. Identitas visual (ringkas)

- Palet: latar krem/kertas · aksen coklat `#9E5A19`-keluarga (stiker kata benda) ·
  ungu `#AA78DC` (mudhari') · abu `#BEBEBE` (madhi) · kuning `#F2EA20` · hijau `#46C846` ·
  merah `#E23030` · pill coklat `#B57810` + border putih.
- Font: sans (DejaVu-like) untuk kejelasan di HP kecil; Arab: DejaVu Sans Bold atau setara
  (hindari naskh tipis di layar kecil).
- Nada: hangat, tenang, seperti rumah — bukan "aplikasi edukasi anak" yang berteriak.

## 11. Rencana pengerjaan (tanpa deadline — tonggak berfitur)

Minggu 1 · v0:
1. Tulis naskah buka-sesi ±1 halaman (Bab 3 ringkas) — prasyarat v0.
2. Rekam 4 guru + 40 kata + narasi.
3. Bangun Sites v0; tempel QR di 10 kartu cetak gladi; uji pindai.

Minggu 2 · Gladi (rumah):
4. Jalankan sesi gladi (±45–60 mnt): latar Rumah Lam → buka suasana + scan QR coba 1 kata →
   misi M1 ringan → binder + stempel.
5. Catat 3 metrik; catat bagian aplikasi yang mengganggu vs membantu.

Minggu 3–4 · v1 skeleton:
6. Kunci spesifikasi ini jadi v1.0 (satu revisi, tidak lebih).
7. Rakit Beranda + Pintu Cara + binder tracker di Glide; isi 16 kompetensi bersuara.

Setelah gladi + 1 sesi publik: putuskan v1 → v2 (APK, Pintu Ruh) atau evaluasi metode.

## 12. Yang TIDAK dikerjakan dulu (sengaja)

- Akun multi-user, login guru, dashboard lisensi (fase ToT).
- Sertifikat digital & pembayaran (fase TikTok Shop/lisensi).
- Konten Pintu Ruh/Jiwa penuh (Jilid 2 & 3 belum ditulis).
- Terjemahan Inggris UI; Arabic RTL penuh di semua layar (v1 cukup kata/audio).
- Dark mode, animasi, onboarding panjang.
- Analitik pihak ketiga (cukup Google Form + catatan manual).

## 13. Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Scope creep ("semuanya sekaligus") | Dokumen ini = peta; hanya v0→v1 yang aktif. Fitur baru = dokumen revisi terpisah, bukan selip ke v1 |
| Pelafalan Arab keliru | Rekam ulang setelah dicek penutur/ustadz; jangan rilis v1 sebelum dicek |
| Glide free tier penuh/limit | Data kecil (≤10 murid × ±150 kata) — aman; ekspor CSV berkala |
| Aplikasi menggantikan fisik | QR hanya di kartu; tidak ada "mode main tanpa kartu" di v1 |
| Proyek berhenti di tengah | Sama seperti murid: lingkup sesi kecil, rayakan gladi kecil-kecilan |
| Metode belum terbukti tapi app dipoles | Ingat: evaluasi jujur metode lebih dulu bila uji coba meleset |

## 14. Status & langkah berikutnya

- [x] Peta fitur & tonggak disepakati (16 Nov 2026)
- [ ] Naskah buka-sesi ±1 halaman (prasyarat v0)
- [ ] Daftar 40 kata final (dari Halaman A Figma / Tab 1)
- [ ] v0 dibangun & dipindai di 10 kartu gladi
- [ ] Spesifikasi ini dibekukan jadi v1.0 setelah gladi

*Dokumen ini hidup: revisi hanya lewat versi baru, tidak diubah diam-diam.*
