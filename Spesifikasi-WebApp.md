# Spesifikasi Web App — Penganalisis Stiker Rumah Lam

Draf v0.1 · 16 November 2026 · Aturan keras: **teks masuk WAJIB sudah berharakat** (keputusan pemilik, 16 Nov 2026). Tidak ada modul tashkeel.
Otoritas koreksi: **Tab 1 (1).md Revisi 4** · Cache keputusan: **Database Kartu Dasar.docx** · Backend awal: `alur_qac.py` (python sajad).

---

## 1. Posisi & tujuan

Satu web app, dua pemakai, satu otak:

| Pemakai | Kebutuhan | Yang dia dapat |
|---|---|---|
| **Pemilik** (pembuat binder & stiker) | Menyusun Al-Qur'an → stiker otomatis, simpan keputusan, ekspor cetak | Kartu final, Database Kartu Dasar bertambah, PNG/ZIP/PDF |
| **Pelajar** | Membaca teks Arab berharakat → lihat kodifikasi warna & bentuk → cetak/export stiker | Kartu berwarna + preview binder, unduh PNG |

**Bukan** tugas aplikasi ini: harakatkan teks gundul · i'rab teks non-Qur'an tanpa tanda "usulan" · jualan · akun · native app.

## 2. Aturan masuk teks (validasi)

- Mode **Al-Qur'an**: pemilih surah/ayat; teks dari Tanzil Uthmani — selalu berharakat, selalu terjamin. **Nol risiko.**
- Mode **Teks Tempel**: pengguna menempel teks Arab. Validasi:
  1. Berisi harakat (U+064B–U+0652, U+0670) pada ≥ 60% huruf → lolos.
  2. Di bawah itu → spanduk merah: *"Teks belum berharakat. Aplikasi ini hanya menerima teks berharakat — lengkapi dulu harakatnya."* Input dikunci.
- Teks harus NFC; tatweel hanya dari sistem; ZWJ hanya dari sistem (bukan dari keyboard pengguna — di-strip lalu dihitung ulang).

## 3. Arsitektur

```
Flutter Web (satu codebase)
 ├─ Mode Pemilik      → Penganalisis + Editor keputusan + Ekspor
 ├─ Mode Pelajar      → Baca & telusuri + ekspor PNG (tanpa mode edit)
 └─ Preview karta     → Canvas Flutter (teks, pill, lingkaran, ZWJ)

Backend Python (FastAPI, reuse alur_qac.py sebagai library)
 ├─ /tanzil/{surah}/{ayat}        → teks + id kata + posisi P
 ├─ /analyze  (teks|lokasi)       → kerangka kartu (token, bg, shape, circle, warna usulan)
 ├─ /decisions                    → baca/tulis Database Kartu Dasar (JSON/SQLite)
 ├─ /validate (JSON kartu)        → aturan §13 panduan (id, pill, tatweel, amil, irab)
 └─ /export   (batch)             → ZIP PNG per surah/juz/ayat

Data lokal server: Tanzil (Uthmani) + quran-morphology.txt (QAC, 6,3 MB) + Database Kartu Dasar
```

- Tidak ada database anak · tidak ada akun · Database Kartu Dasar = satu-satunya "memori" app.
- Rendering: satu sumber kebenaran = **widget Flutter** (preview = ekspor = WYSIWYG). PNG via `RepaintBoundary → toImage(pixelRatio 4x)` → 1000×1000. PDF cetak A4 (grid + tanda potong + register id) via paket `pdf` di sisi klien.

## 4. Mode & fitur v1

### 4.1 Mode Pemilik
1. **Penganalisis Al-Qur'an** — pilih surah → kartu muncul satu baris per ayat (RTL). Klik kartu → panel: tag QAC (pos, lemma, kasus), tebakan sistem, isian keputusan (`ind`, `eng`, `irab`, `amil`, `circle`, override `warna`). Tombol **Setujui → Database Kartu Dasar**. Kata yang sudah ada di Dasar dipakai otomatis.
2. **Batch** — pilih surah/juz → hasilkan JSON final → ekspor ZIP PNG / PDF A4.
3. **Pemeriksa** — jalankan aturan §13; galat merah, peringatan kuning.
4. **Ringkasan per surah** — progres (berapa kata sudah disetujui vs menunggu).

### 4.2 Mode Pelajar (v1)
1. Pilih surah/ayat **atau** tempel ayat berharakat → lihat kodifikasi (warna/bentuk/pill).
2. Ketuk kartu → lihat struktur token & warna (alam bawah sadar tetap tak dipaksa istilah).
3. Unduh PNG per kartu, atau PDF satu halaman "lembar stiker" (maks 24 kartu).
4. Badge **"usulan"** pada kartu non-Dasar; kartu dari Dasar/QAC tanpa badge ("terverifikasi").

### 4.3 Eksplisit TIDAK di v1
- i'rab teks **non-Qur'an** secara otomatis (v1.1: rule-draft + tanda usulan, tidak pernah hijau tanpa manusia).
- Tashkeel · akun · pembayaran · native APK · analytics pihak ketiga.

## 5. Porting renderer (Dart) — ceklis aturan Tab 1

- [ ] Warna persis §3: bg `coklat #B57810` · `ungu #E1BEE7` · `abu #9E9E9E` · font hitam/`#03FF13`/`#FFE600`/`#FF0606` · pill coklat+border putih 0.5 outside · nomor ayat lingkaran 50×50 border putih.
- [ ] Token: `text` / `pill` (kuning/hijau/merah/putih/coklat+border) · tatweel hanya pembawa harakat · ZWJ di batas token yang menyambung (porting `sambung()` dari `alur_qac.py`).
- [ ] Circle: kuning kiri-bawah, hijau/merah kanan-atas (10×10 px [asumsi Tab 1]).
- [ ] Pola khusus: ٱلَّذِينَ (pill putih+coklat), إِيَّاكَ, akhiran ـينَ/ـونَ/ـانِ wajib pill coklat berborder putih.
- [ ] Tata letak: satu baris per ayat, Section per surah, nomor ayat sisi kanan.
- [ ] Standar Export-.fig (node 37:2 / S110A003W004P77345, dikonfirmasi 16 Nov 2026): kartu tinggi 100, **lebar hug konten**; baris IND 25 / AR 50 / ENG 25; terjemah **per token** — stem polos (Inter Regular, #000000), kepingan = kotak pill meniru fill (coklat `#B57810` berborder putih 1px); circle 10×10 di kanan atas MiddleContainer; latar ungu `#E1BEE7`. Varian acuan: Isim=coklat/daun kuning · Mudhari'/amr=ungu stem `#FF0606` + kepingan coklat border putih font `#03FF13` · Madhi=abu oval hitam.
- [ ] Ukuran ekspor: 1000×1000 (kartu kata), 1000×760 (oval), 50×50 skala nomor ayat → PNG.

## 6. Kontrak API (garis besar)

```
GET  /surah                              → daftar surah + ayat + jumlah kata
GET  /surah/{s}/ayat/{a}                 → token ayat + status Dasar/QAC
POST /analyze        {text|loc}          → kerangka kartu (belum disetujui)
POST /validate       {kartu}             → {galat[], peringatan[]}
POST /decisions/save {id, ind, eng, irab, amil, circle, warna?}
GET  /export/{surah}?fmt=zip|pdf&kartu=ids…  → berkas
```

## 7. Risiko & catatan hukum

| Hal | Catatan |
|---|---|
| Lisensi data | QAC & Tanzil: **verifikasi izin sebelum produk fisik dijual**. Riset/belajar aman; komersial perlu atribusi/izin — tanyakan pemilik korpus. |
| i'rab keliru | Tidak ada "benar 100%". Warna = alat belajar, bukan fatwa; mode Pelajar selalu menampilkan badge. |
| Skala full Qur'an | 114 surah ≈ 77.429 kata + 6.236 nomor ayat. Batch per surah/juz; jangan satu tombol "generate semua" — keputusan manusia tidak bisa di-skip. |
| Disk & kinerja | 6,3 MB QAC + PNG 1000×1000 × ~80k kartu ≈ puluhan GB hasil — ekspor per surah, bersihkan sementara. |
| Sinkron keputusan | Database Kartu Dasar harus di-commit ke git (privat) di setiap sesi kerja — itu bukti waktu & cadangan. |

## 8. MVP & urutan kerja

1. **M1 — Backend mini**: refactor `alur_qac.py` → modul impor + endpoint `/surah`, `/analyze`, `/validate`. Keputusan dibaca dari Database Kartu Dasar (konversi docx → JSON sekali pakai).
2. **M2 — Renderer Flutter**: kartu dari `out/final/S001.json` tampil persis spec (kotak/oval/daun/pill/circle/ZWJ).
3. **M3 — Mode Pelajar read-only**: pilih ayat → kartu berwarna → PNG 1 kartu + PDF 24 kartu.
4. **M4 — Mode Pemilik**: editor keputusan + setujui → Dasar + batch surah/juz (S001, S110, S111 sudah final — pakai sebagai data uji).
5. **M5 — Pemeriksa & progres surah**.

Selesai M4 = web app sudah bisa dipakai membuat binder Al-Qur'an versi awal (Juz 30 dulu, sesuai 3 surah final yang ada).

## 15. Sistem Jenis Kartu Stiker (dari `Export-.fig`, Page 2 · disalin 16 Nov 2026)

Kartu stiker punya **6 jenis** (varian tampilan) — disalin ke Figma file LAM sebagai component set
*Jenis Kartu Stiker* (halaman ke-5), contoh kata `وَٱسْتَغْفِرْهُ` (+ contoh `إِنَّهُ` untuk jenis kodefikasi):

| Jenis | Harakat | Terjemah | Bentuk (pill) | Warna | Circle | Kartu |
|---|---|---|---|---|---|---|
| **Lengkap** | ✓ | ✓ per token | ✓ pill coklat/putih | ✓ | ✓ kanan-atas | ungu (`#E1BEE7`), radius 0 |
| **Tanpa Harakat** | ✗ | ✓ | ✓ | ✓ | ✓ | ungu |
| **Tanpa Harakat Tanpa Arti** | ✗ | ✗ (frame disembunyikan) | ✓ | ✓ | ✓ | ungu |
| **Tanpa Harakat Tanpa Arti tanpa Bentuk Dalam** | ✗ | ✗ | ✗ (teks polos) | ✓ | ✓ | ungu |
| **Text Biasa** | ✗ | ✗ | ✗ | ✗ (semua `#000000`) | ✗ | putih |
| **Tanpa kodefikasi art** | ✓ | ✓ | ✓ (contoh `إِنَّهُ`: `إِنَّ` pill hijau + `هُ` coklat border putih) | ✓ | ✗ (amil = pill) | putih, radius 50 |

Struktur (sama untuk semua): kartu = auto layout VERTICAL (IND 25 / MiddleContainer 50 / ENG 25) ·
baris = HORIZONTAL · `CircleWrapper` VERTICAL · lebar hug · teks Arab Amiri Bold · teks Latin Inter.
Catatan: dua varian terakhir di file export itu identik persis di level node (duplikat), dan
kartu `Tanpa kodefikasi art` memakai kata lain (`إِنَّهُ`) karena amilnya sendiri berbentuk pill.
