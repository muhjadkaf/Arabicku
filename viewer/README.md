# Viewer Peta Kata — Rumah Lam

Prototipe web untuk membaca kartu stiker Al-Qur'an sebagai **warna + bentuk + hubungan**, tanpa
harus menghafal istilah nahwu. Mengikuti `../SPESIFIKASI-STIKER-TUNGGAL.md` v2.4.

## Situs live — `https://lam.lokal.or.id`

Folder ini yang disajikan Cloudflare (`wrangler.jsonc` → `assets.directory = "viewer"`), jadi
perubahan di folder `situs/` **tidak otomatis tampil** di domain. Halaman baru sudah disalin ke
sini sebagai halaman tambahan; aplikasi lama Spec v2.4 tetap menjadi root:

| URL live | File lokal | Isi |
|---|---|---|
| `https://lam.lokal.or.id/` | `index.html` | Beranda terintegrasi: latihan berlevel, Peta Kata, referensi, Murid/Guru |
| `https://lam.lokal.or.id/latihan.html` | `latihan.html` | **Pintu Stiker** — permainan berlevel (warna, huruf, lingkaran, klasifikasi, kode nahwu, pasangan) |
| `https://lam.lokal.or.id/rumah.html` | `rumah.html` | Landing baru: tagline, empat pintu, paket A1–A8 uji coba, kisah |
| `https://lam.lokal.or.id/peta-baru.html` | `peta-baru.html` | Prototipe Peta Kata integrasi (simpul, kartu hidup, misi, kisah) |
| `https://lam.lokal.or.id/referensi.html` | `referensi.html` | Indeks referensi (seperti sebelumnya) |

Tagline di halaman baru: **"Arab itu bukan tembok pemisah. Ia rumah hidup."** Deploy dari akar
proyek dengan `npx wrangler deploy` (butuh login Cloudflare).

## Menjalankan

```powershell
python -m http.server 8123 --directory "C:\Users\semua\Desktop\Lembaga-Lam\viewer"
```

Buka `http://localhost:8123/index.html` untuk beranda, atau
`http://localhost:8123/latihan.html` untuk langsung masuk ke permainan. Bisa juga dibuka
langsung sebagai file, karena data disematkan di `data.js` (tidak memakai `fetch`).

## Versi offline (tanpa internet / tanpa server)

Jalankan `node viewer/build-offline.js`. Skrip ini menghasilkan folder `offline/` berisi dua
berkas HTML yang **berdiri sendiri** — CSS, JS, seluruh data, dan font Arab (base64) sudah
ditanam di dalamnya. Tidak ada permintaan ke luar; satu-satunya tautan adalah
`index.html ↔ referensi.html` di folder yang sama.

Cara pakai di laptop lain:

1. Copy `offline/` (atau unduh `rumah-lam-offline.zip` di akar proyek) ke laptop.
2. Double-click `index.html` untuk Peta Kata, `referensi.html` untuk Indeks Referensi.
3. Tidak perlu internet, tidak perlu Python, tidak perlu server.

Font memakai data URI, jadi aman dibuka lewat `file://` di Chrome (cara biasa memuat font
dari `file://` bisa diblokir CORS). Lisensi font disertakan sebagai `LISENSI-FONT.txt`.
Setiap kali dataset berubah, jalankan ulang `node viewer/build-offline.js` dan copy ulang
kedua HTML itu.

## Isi

- `index.html` — **beranda terintegrasi**: kartu pintu + iframe untuk latihan, Peta Kata v2.4 (`peta-v24.html`), Peta Kata Baru, referensi, dan Ruang Guru. Kanvas ayat RTL lama tetap tersedia lewat tab **Peta Kata (v2.4)**.
- `latihan.html` + `latihan.css` + `latihan.js` — **Pintu Stiker**: permainan berlevel yang memakai data asli `data.js` (4364 stiker). Enam level:
  1. warna latar stiker (coklat = benda/nama, ungu = kata kerja sedang/perintah, abu = kata kerja lampau);
  2. warna tulisan (hitam, hijau, kuning, merah) memakai pemetaan mode Murid di `app.js`;
  3. lingkaran pengaruh (hijau, kuning, merah);
  4. klasifikasi kata benda vs kata kerja;
  5. kode i'rab → golongan (kata benda, kata kerja, nama diri, kata ganti);
  6. pasangan Arab–Indonesia.
  XP (+10 per jawaban benar), seri/streak, dan progres level disimpan di `localStorage` dengan kunci `rumah-lam-pintu-stiker-v1`. Tombol **Ulangi** menghapus progres.
- `rumah.html` — **halaman baru**: landing satu website (salinan `../situs/index.html`, tautan diarahkan ke `peta-baru.html`).
- `peta-baru.html` — **halaman baru**: prototipe Peta Kata interaktif (salinan `../situs/peta-kata.html`, canonical `/peta-baru.html`).
- `styles.css` — bentuk kartu, palet, pill, circle, cetak A4.
- `app.js` — rendering, interaksi klik, mode Murid/Guru, pemeriksa JSON, dan tautan langsung `?dataset=…&ayat=…&card=…`.
- `data.js` — hasil generate dari JSON sumber (**jangan disunting**).
- `build-data.js` — generator: `node viewer/build-data.js`.
- `referensi.html` + `referensi.js` + `referensi.css` — **indeks referensi** yang bisa dicari: kosakata, kalimat/ayat/paragraf, dan pola diskusi.
- `referensi-data.js` — salinan indeks untuk browser (**jangan disunting**; dihasilkan oleh `python-sajad/buat_indeks_referensi.py`).

Sumber yang digabung semuanya berasal dari `python-sajad/out/final/`: `S001` (Al-Fatihah)
dan `S002` (Al-Baqarah 1–5) di-regenerate dengan **terjemah lama dipertahankan**;
`S010` (Yunus), `S012` (Yusuf), `S014` (Ibrahim), dan `S047` (Muhammad) adalah draf lengkap
dari `alur_qac.py` + `auto_keputusan.py`. `F001` adalah khutbah Sayyidah Fatimah: teks Arab
sumber dipecah oleh `buat_ceramah.py`, terjemah per kata/paragraf dikerjakan tiga agen paralel.

Terjemah kata Al-Qur'an berasal dari cache Quran.com v4 (`ambil_terjemah_kata.py`); kartu hasil
gabungan menerjemahkan seluruh rentang posisinya, dan 59 koreksi audit multi-agen dipakai lewat
`data/terjemah-kata-koreksi-agen.json`. Tidak ada placeholder Arab atau catatan `glos otomatis`.

## Yang bisa dicoba

0. Klik **Main Latihan Stiker** di beranda (atau buka `latihan.html`). Jawab lima soal per level untuk naik pintu; level 6 memasangkan empat kata Arab dengan artinya. XP, seri, dan progres tersimpan di browser.
1. Pilih **Al-Fatihah**, **Al-Baqarah 1–5**, **Yunus**, **Yusuf**, **Ibrahim**, **Muhammad**, atau **Khutbah Sayyidah Fatimah**, lalu pilih ayat/paragraf. Klik kartu penanda paragraf untuk melihat terjemah paragrafnya.
2. Klik kartu: kartu sumber (`amil`) berlapis hijau, kata yang diubahnya berlapis kuning.
3. Ganti **Murid / Guru**. Mode Murid memakai "aku dipengaruhi / aku memengaruhi"; mode Guru
   memakai rafa', nashab, jar, jazm, dan peran i'rab.
4. **Periksa JSON** menjalankan aturan struktural spec v2.4 (pill mudāra‘ah, partikel mandiri, `circles` ganda, dan `P` yang boleh melompat).
5. **Cetak kartu** memakai layout A4 grid tanpa kontrol.
6. Klik **Indeks referensi →** di toolbar (atau buka `referensi.html`). Di sana ada tiga tab:
   **Pola & Diskusi**, **Kosakata**, dan **Kalimat**. Cari `على`, `علي`, `ل`, atau `لا`; saring
   menurut dataset, pola, warna pill, dan status. Setiap contoh memuat id kartu dan tautan
   langsung ke Peta Kata pada ayat/paragraf yang bersangkutan.

## Indeks referensi

`python-sajad/buat_indeks_referensi.py` membaca ketujuh JSON di `python-sajad/out/final/` lalu
menulis `python-sajad/data/indeks-referensi-quran.json` (referensi tersimpan) dan
`viewer/referensi-data.js` (salinan untuk halaman). Isinya:

- **kosakata** — 1.307 entri: token dasar, semua bentuk harakat, jenis pill/text, fill, warna,
  border, dataset, i'rab, contoh kartu, dan seluruh id kartu. Entri yang berasal dari
  `referensi-standar.json` berstatus `disetujui`, selebihnya `draf`.
- **kalimat** — 328 ayat/paragraf: token dasar berurutan, teks hasil kodifikasi (tanpa ZWJ),
  susunan id kartu, dan terjemah (paragraf untuk `F001`, gabungan per kata untuk surah).
- **pola** — 5 pembahasan dengan varian, jumlah kejadian, dan contoh nyata:
  `عَلَىٰ/عَلَى` vs `عَلَيْـ` , `لِ` vs `لَ`, `لَ` putih bukan jar, `لَا` satu pill utuh, serta
  dhamir/mudāra‘ah. Semua contoh diambil dari dataset; yang ragu ditandai **untuk diskusi**.

Indeks ini **bukan pengganti** `referensi-standar.json`: yang kedua tetap sumber kebenaran untuk
generator, sedangkan indeks dipakai untuk mencari dan membandingkan contoh sebelum menambah
kosakata/kalimat baru.

## Aturan tatweel / penyambung (v2.4)

- U+0640 (tatweel) dan U+200D (ZWJ) **sama-sama sah di pill**. Pipeline memakai ZWJ; data lama
  memakai tatweel dan diterima.
- Di token `text`, U+0640 **hanya sah sebagai pembawa harakat di awal token** (`ـمَّا`, `ـَّذِينَ`).
- Penyambung diwajibkan **hanya bila huruf benar-benar tersambung**. Pada batas seperti
  `إِيَّا｜كَ`, `ٱهْدِ｜نَا`, `وَ｜لَا` pill tanpa penyambung adalah benar — ini bukan temuan.
- Pemeriksa lama memberi false positive untuk kasus di atas; sudah diperbaiki di `app.js`.
- **Huruf mudāra‘ah** (`أَـ`, `نَـ`, `يَـ`, `تَـ`) pada fi'il mudhari' wajib jadi pill coklat
  berborder putih; warna fontnya mengikuti i'rab fi'il.
- Amil/`مَا` REL yang menguasai kata sesudahnya **bersatu** dengan kartu kata itu. Contoh
  `ما في السماوات` → satu kartu coklat dengan pill `ما`, `في`, `ال` + text `سماوات`.
- `P` boleh melompati nomor kata yang digabung; pemeriksa hanya menolak `P` ganda/mundur.
- **Huruf sambung** `ب`/`ك`/`ل` selalu menyambung. **Semua partikel mandiri** (seluruh `stems` bertag `P`: jar, `إِنَّ`, `أَنَّ`, `هَلْ`, `بَلْ`, `قَدْ`, `لَمْ`, `لَنْ`, `لَا`, `مَا`, `ثُمَّ`, `أَوْ`, ...) tidak memakai penyambung ke isim/kata sesudahnya; hanya dhamir di dalam kata partikel itu yang tetap bersambung (`إِنَّهُمْ`, `عَلَيْهِمْ`). Tanzil memakai `ي` pada `على`/`إليهم`; pengenalan menyamakan `ي`/`ى` tanpa mengubah teks.
- Arah gabung: jar majrur → pill awalan kata itu; jar tidak majrur → mundur ke kartu fi'il sebelumnya + `catatan`. Partikel bukan jar tetap maju ke kata yang dikuasainya (termasuk isim manshub sesudah `إِنَّ`), tetapi batasnya diputus dan dicatat di `_fitur.tanpa_sambung`.
- Circle ganda: `circles` unik diurutkan **hijau > merah > kuning**, `circle` = elemen pertama. Renderer menampilkan semua dot; hijau dan merah berdampingan di kanan-atas satu fi'il.
- Font Arab **Noto Naskh Arabic lokal** (`fonts/NotoNaskhArabic-Regular.woff2` + preload) dipakai supaya `۟` (U+06DF) tidak tampak sebagai kotak error.
- Baris Arab `gap: 0`; pill yang bersambung padding-sisinya 0, sehingga tidak ada spasi visual. Kartu mengikuti isi dengan minimum 70px (oval 84px).
- Dataset non-Qur'an (`F001`) memakai tokenizer generik yang **sama** dengan surah (`alur_qac.py`): `وَ/فَ/بِ/لِ/كِ/ٱلـ`, partikel lepas, dhamir muttashil, huruf mudāra‘ah, dan akhiran `ـينَ/ـونَ/ـانِ` tetap jadi pill. Dhamir/akhiran ditempatkan setelah batang; teks Arab sumber tidak diubah.
- `لَا` / `إِلَّا` adalah **satu pill putih utuh**, bukan `لـ` + `ا`; peran yang menyebut "jar" tidak boleh memecahnya. Merah hanya untuk jazm/amr.
- Kartu yang seluruh tokennya pill **dilarang berdiri sendiri**: partikel melebur ke kata yang dikuasainya. Beberapa partikel untuk satu kata digabung sekaligus dengan urutan sumber yang tidak tertukar (`أَنْ｜لَا｜إِلَهَ`), terjemahnya ikut tergabung, dan batasnya dicatat di `_fitur.tanpa_sambung`.
- `python-sajad/data/referensi-standar.json` menyimpan kosakata pill + enam paragraf `F001` yang sudah disetujui. Setiap `buat_ceramah.py gabung` membandingkan hasil ke referensi ini; kalimat baru wajib ditambahkan ke referensi sebelum dipakai.

## Ringkasan data (semua 0 galat)

| Surah | Cakupan | Kartu | Perlu ahli (`catatan`) | Peringatan `circle` |
| --- | --- | ---: | ---: | ---: |
| S001 Al-Fatihah | 7 ayat | 33 | 12 | 7 |
| S002 Al-Baqarah | ayat 1–5 | 35 | 21 | 2 |
| S010 Yunus | 109 ayat | 1482 | 805 | 121 |
| S012 Yusuf | 111 ayat | 1478 | 761 | 90 |
| S014 Ibrahim | 52 ayat | 710 | 353 | 68 |
| S047 Muhammad | 38 ayat | 471 | 248 | 45 |
| F001 Khutbah Fatimah | 6 paragraf | 155 | 149 | 0 |

- Teks Arab mengikuti Tanzil Uthmani edition `quran-uthmani`; i'rab yang ragu tidak dikarang.
- Terjemah lama S001/S002 dipertahankan lewat `data/dasar-lama.json`. Kata lama yang kini
  tergabung sebagai pill awalan tidak hilang: terjemahnya tetap tercatat di `catatan`.
- Peringatan `circle` sengaja dibiarkan kosong (amil jar/nashab pada kata berikutnya), bukan
  diperkirakan.
- Periksa tiap surah dengan `python alur_qac.py periksa --surah <n> --sebagian`.
