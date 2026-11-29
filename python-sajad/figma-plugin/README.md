# Stiker Arab — plugin Figma Rumah Lam

Plugin Figma untuk mengubah keluaran `alur_qac.py` (`out/final/Sxxx.json`) menjadi
stiker permainan edukasi bahasa Arab, lalu menyunting teks Arabnya langsung di Figma.

## Fitur

- **Impor JSON final** (satu atau beberapa berkas sekaligus) menjadi grid kartu per surah.
- **Validasi skema**: berkas harus memuat `"skema": "rumah-lam-alur-2"`; berkas lain
  ditolak dan dilaporkan per nama berkas.
- **Token Arab dirender apa adanya**: `text` berwarna, `pill` dengan latar dan border,
  latar kartu (`bg`), bentuk (`kotak`, `oval`, `daun`, `lingkaran`), border putih,
  serta penanda `circle`.
- **Penyambung ZWJ otomatis** di batas token, mengikuti aturan `sambung()` di
  `alur_qac.py` sebagai sumber kebenaran. Tatweel hanya dipakai sebagai pembawa
  harakat; ZWJ dihitung ulang dari teks asli (lihat juga `uji-arabic.js`).
- **Pilihan tampilan**: kata saja, tambah terjemahan Indonesia/Inggris, dan/atau i'rab.
- **Edit stiker terpilih**: teks per token, jenis token (`text`/`pill`), warna huruf,
  warna pill, border, latar, bentuk, lingkaran, terjemahan, dan i'rab.
- **State edit dijaga**: perubahan belum diterapkan tidak ditimpa oleh notifikasi
  seleksi kartu yang sama; penanda “belum diterapkan” tampil di panel.
- **Font fallback**: Amiri Quran → Scheherazade New → Noto Naskh Arabic → Amiri →
  …; fon terpilih dan peringatan ditampilkan di header.
- **Normalisasi teks Arab**: NFC, membuang ZWJ/tatweel, merapikan spasi.
- **Buat kartu dari teks bebas**: satu baris = satu kartu, atau pecah kalimat per kata.
- **Cari & ganti per token** di semua stiker lintas halaman dokumen.
- **Pilih frame setelah impor**: kartu hasil impor langsung dipilih di kanvas, sehingga
  siap diedit atau diekspor tanpa mencari manual.
- **Ekspor PNG bertahap** untuk stiker terpilih; kemajuan per batch (16 berkas)
  dilaporkan, lalu berkas diunduh sebagai PNG atau satu ZIP.
- Tanpa akses jaringan.

## Pasang

1. Pasang font Arab agar hasil terbaik: **Amiri Quran** (utama), lalu
   **Scheherazade New**, **Noto Naskh Arabic**, atau **Amiri**. Plugin memilih font
   pertama yang tersedia (fallback berurutan) dan menampilkan nama fon plus peringatan
   di header bila yang terpakai bukan fon utama.
2. Buka Figma Desktop → **Plugins → Development → Import plugin from manifest…**
3. Pilih `figma-plugin/manifest.json`.
4. Jalankan **Plugins → Development → Rumah Lam - Stiker Arab**.

Tidak perlu `npm install` atau build. Semua berkas berupa JavaScript/HTML biasa.

## Alur pakai

### 1. Impor

- Buka tab **Impor**, klik area unggah, pilih satu/beberapa `out/final/Sxxx.json`.
  Bisa juga menempel isi JSON.
- Atur jumlah kolom, lebar kartu, terjemahan, i'rab, dan sambungan ZWJ.
- Klik **Buat stiker**. Setiap surah menjadi satu wadah berisi grid kartu.
- Berkas dengan `skema` selain `rumah-lam-alur-2` dilewati dan muncul di log impor.
- Setiap kartu adalah frame tersendiri bernama `id` kartu
  (mis. `S110A001W001P77330`), sehingga mudah dipilih dan diekspor.
- Setelah selesai, plugin otomatis memilih frame hasil impor di halaman saat ini
  (bila tidak ada, wadahnya yang dipilih).

Centang **Hapus wadah Rumah Lam sebelumnya** bila ingin mengulang impor tanpa
menumpuk hasil lama.

### 2. Edit

- Klik satu frame stiker di kanvas, lalu buka tab **Edit**.
- Ubah teks token, warna, jenis token, latar, bentuk, atau isi terjemahan/i'rab.
- **Normalisasi Arab** membersihkan ZWJ/tatweel dan spasi sebelum diterapkan.
- **Terapkan** membuat ulang frame di posisi yang sama. Penyambung ZWJ dihitung
  ulang otomatis dari teks token.
- Editan yang belum diterapkan dipertahankan bila plugin mengirim ulang kartu yang
  sama (misalnya karena perubahan seleksi); panel menandai state “belum diterapkan”.

Urutan token mengikuti urutan logis: token pertama tampil paling kanan.

### 3. Teks

- Tempel teks Arab; satu baris menjadi satu kartu.
- **Pecah per kata** mengubah kalimat menjadi satu kata per baris.
- **Buat kartu dari teks** membuat wadah baru berisi kartu-kartu tersebut.
- **Cari & ganti per token** mencocokkan token tanpa harakat dan dengan alif
  diseragamkan (mis. cari `الفتح` akan menemukan `ٱلْفَتْحُ` dan `أفتح`), lalu
  mengganti teksnya di semua stiker lintas halaman.

### 4. Ekspor

- Pilih satu/beberapa frame stiker (bukan wadahnya). Tombol **Pilih semua stiker**
  membantu memilih semuanya, termasuk stiker di halaman lain dokumen.
- Tentukan skala 1×–4×, lalu **Ekspor pilihan**. Ekspor berjalan bertahap per
  16 berkas: panel menampilkan kemajuan `n/total` sebelum unduhan.
- Satu berkas diunduh sebagai PNG; lebih dari satu diunduh sebagai
  `rumah-lam-stiker.zip`.

Nama berkas mengikuti nama frame, mis. `S110A001W001P77330.png`.

## Format JSON yang didukung

Yang dipakai plugin adalah keluaran `final`:

```json
{
  "skema": "rumah-lam-alur-2",
  "stickers": [
    {
      "id": "S110A001W005P77334",
      "surah": 110,
      "ayat": 1,
      "kata": 5,
      "bg": "coklat",
      "shape": "daun",
      "border": "putih",
      "circle": "kuning",
      "ar": [
        { "text": "وَ", "type": "pill", "fill": "putih" },
        { "text": "ٱلْ‍", "type": "pill", "fill": "putih" },
        { "text": "‍فَتْحُ", "type": "text", "color": "hitam" }
      ],
      "ind": "dan kemenangan",
      "eng": "and the victory",
      "irab": "مَعْطُوفٌ عَلَى (نَصْرُ) مَرْفُوعٌ ...",
      "amil": "S110A001W003P77332"
    }
  ]
}
```

Kartu nomor ayat memakai `"jenis": "nomor-ayat"` dan dirender sebagai lingkaran.

Berkas `out/kerangka/` juga bisa diimpor, tetapi terjemahan/i'rab belum ada sehingga
kartu tampil sebagai kata saja.

## Palet warna

Palet ada di bagian atas `figma-plugin/code.js`:

```js
const PALETTE = {
  font: { hitam, hijau, merah, kuning },
  fill: { kuning, hijau, merah, putih, coklat },
  bg:   { coklat, ungu, abu, putih },
  circle: { kuning, hijau, merah }
};
```

Ubah nilai hex di sana, lalu jalankan ulang plugin. Nama-nama warna sengaja sama
dengan validasi `alur_qac.py`.

- `circle` dirender sebagai garis lingkar (oval) di sekeliling kata Arab pada kartu.
- `shape: "daun"` dibuat dari sudut kiri-atas dan kanan-bawah yang membulat penuh.
- `oval`/`lingkaran` memakai radius penuh.

## Catatan teknis

- **Satu token = satu node teks.** Ini disengaja agar warna dan pill bisa berbeda
  per token. Huruf di batas token tetap menyambung karena JSON sudah membawa ZWJ di
  akhir/awal token (dan tatweel sebagai pembawa harakat). Plugin menghitung ulang
  aturan itu setiap kali merender, jadi hasil edit selalu konsisten.
- Figma melakukan pembentukan huruf Arab per node teks. Karena itu ZWJ di batas node
  penting: ZWJ di akhir token membuat huruf terakhir berbentuk awal/tengah, dan ZWJ
  di awal token berikutnya membuat huruf pertama berbentuk akhir/tengah.
- Kata yang terlalu lebar untuk kartu akan mengecil otomatis sampai ukuran 10 px.
  Bila masih terlalu lebar, perbesar lebar kartu.
- Font harus terpasang di sistem. Plugin tidak mengunduh font; jika fon utama tidak
  ada, plugin memakai kandidat berikutnya dan memberi tahu di header.
- I'rab memakai font Arab yang sama, rata kanan, dengan garis pemisah halus.
- `amil` tidak digambar; ia tetap tersimpan di data kartu untuk pengolahan lanjutan.
- **Lintas halaman**: hapus wadah lama, cari/ganti, dan “Pilih semua stiker” memuat
  setiap halaman (`loadAsync()`) sebelum membaca children; halaman malas dimuat aman.
- **State edit**: panel menyimpan salinan kartu dan token saat dipilih. Seleksi ulang
  kartu yang sama tidak menimpa editan yang belum diterapkan.

## Kontrak pesan (ringkas)

UI → plugin: `siap`, `ambil-pilihan`, `impor`, `terapkan`, `buat-teks`,
`ganti-semua`, `ekspor`, `tutup`.

Plugin → UI: `siap`, `kemajuan`, `hasil-impor`, `pilihan`, `diterapkan`,
`hasil-terapkan`, `hasil-ganti`, `hasil-teks`, `hasil-pilih`, `kemajuan-ekspor`,
`hasil-ekspor`, `hasil-ekspor-selesai`, `galat`.

- Helper `kirim()` di `ui.html` memberi `id` pada setiap permintaan (`ui-N`).
- Plugin menyimpan `msg.id` sebagai `idBalasan` dan menyertakannya pada balasan;
  UI mencocokkan balasan memakai `id` tersebut (dengan fallback ke tipe akhir).
- `uji-kontrak.js` memeriksa statis bahwa tipe di kedua arah saling cocok dan `id`
  di-echo. Tipe tambahan boleh asal dicerminkan di kedua sisi (mis. `pilih-semua`).

## Uji

Tanpa Figma, dari folder `python-sajad`:

```powershell
node figma-plugin/uji-arabic.js
node figma-plugin/uji-kontrak.js
$env:PYTHONIOENCODING='utf-8'; python -m unittest test_alur_qac.py
```

`uji-arabic.js` menguji ARABIC CORE yang dipotong memakai marker
`// ==== ARABIC CORE START ====` / `END` di `code.js`, termasuk paritas dengan
`sambung()` di `alur_qac.py`. `test_alur_qac.py` memakai `unittest` (stdlib) dan
`tempfile`; tidak menimpa `out/`. Untuk memeriksa contoh panduan:

```powershell
$env:PYTHONIOENCODING='utf-8'; python uji_contoh.py PANDUAN.md
```

Bila `PANDUAN.md` tidak ada atau tidak memuat contoh JSON, uji ini berhenti dengan
pesan jelas dan kode keluar 1 (bukan “lolos 0/0”).

## Regenerasi S001

Setelah data QAC/aturan di `alur_qac.py` berubah, hasil contoh perlu dibangun ulang
agar plugin dan uji memakai skema yang sama:

```powershell
$env:PYTHONIOENCODING='utf-8'
python alur_qac.py kerangka --surah 1
python alur_qac.py templat  --surah 1
python alur_qac.py gabung   --surah 1
python alur_qac.py periksa  --surah 1
python uji_contoh.py PANDUAN.md
```

Periksa bahwa `out/kerangka/S001.json` dan `out/final/S001.json` memuat
`"skema": "rumah-lam-alur-2"`. Setelah itu impor ulang `S001.json` di plugin
(centang **Hapus wadah Rumah Lam sebelumnya** bila tidak ingin menumpuk hasil lama).

## Berkas

| Berkas | Isi |
| --- | --- |
| `manifest.json` | Manifest plugin Figma |
| `code.js` | Logika utama, render, palet, aturan ZWJ, validasi skema, ekspor bertahap |
| `ui.html` | Panel plugin (impor, edit, teks, ekspor, state edit) |
| `uji-arabic.js` | Uji unit aturan Arab (paritas dengan `sambung()` Python) |
| `uji-kontrak.js` | Uji statis kontrak pesan UI ↔ plugin |
| `../test_alur_qac.py` | Uji unit alur_qac.py (stdlib unittest) |

## Batasan

- Plugin hanya bekerja di Figma Design (`editorType: ["figma"]`), bukan FigJam.
- Plugin tidak membaca folder secara langsung; berkas dipilih lewat panel.
- Belum ada penggabungan otomatis beberapa kartu menjadi satu kalimat.
- Impor ulang tanpa mencentang “Hapus wadah” akan membuat wadah baru di bawah hasil
  sebelumnya.
- Data QAC dan teks Al-Qur'an mengikuti lisensi sumbernya; plugin ini hanya alat
  tata letak.
