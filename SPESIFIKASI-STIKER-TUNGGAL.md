# Spesifikasi Tunggal Stiker Rumah Lam — Sumber Kebenaran Visual

Versi 2.4 · 29 November 2026 · Status: **berlaku**

Dokumen ini menggantikan, untuk semua keputusan desain stiker/kartu:

- `RESEP_STIKER.md` (ringkasan, 29 Nov 2026)
- `Panduan Tetap dan Resep JSON Stiker Rumah Lam (Revisi 4)` (3 Nov 2026)
- `Spesifikasi-Stiker-v1.md` (dokumen turunan, referensi-only)

Keputusan yang mengikat tetap berasal dari pemilik metode (ditandai **[pemilik]** di Revisi 4).
Nilai yang masih berstatus usulan ditandai **[interim]** dan wajib dikonfirmasi sebelum produksi massal.
Perubahan hanya boleh lewat revisi dokumen ini, bukan suntingan diam-diam di file lain.

---

## 0. Cara pakai

1. Isi JSON memakai skema bagian 3. Jangan menambah kolom baru tanpa revisi dokumen ini.
2. Teks Arab tidak pernah ditulis dari ingatan. Al-Qur'an memakai **Tanzil Uthmani** (memakai `ٱ`, tanpa tatweel bawaan); huruf dan harakat tidak diubah.
3. Jumlah kata per ayat harus cocok dengan sumber. Bila tidak cocok: **berhenti, laporkan**.
4. Analisis i'rab/amil Al-Qur'an memakai Quranic Arabic Corpus + aturan di bawah. Ragu → isi `catatan`, jangan menebak diam-diam.
5. Implementasi viewer web di `viewer/` adalah **referensi rendering** untuk spesifikasi ini. Plugin Figma harus mengikuti bagian 12.

---

## 1. Prinsip: kompleksitas nahwu dikompresi jadi lima kanal

| Kanal | Pertanyaan murid | Aturan singkat |
|---|---|---|
| Bentuk kartu | "Apa wujudnya?" | Kotak / oval / daun / lingkaran |
| Warna latar | "Jenis katanya apa?" | Coklat / ungu / abu / putih |
| Warna font | "Aku dipengaruhi apa?" | Hitam / hijau / kuning / merah |
| Circle | "Aku memengaruhi apa?" | Kuning jar / hijau nashab / merah jazm |
| Pill | "Bagian mana yang menyambung?" | Awalan, dhamir, akhiran i'rab |

**Pemisahan tugas:** font = kata *menerima* pengaruh; circle = kata *memberi* pengaruh. Keduanya saling bebas (mis. `رَبِّ` berfont kuning sekaligus bercircle kuning).

Murid tidak perlu melihat istilah nahwu. Mode ** Murid** memakai kalimat "dipengaruhi / memengaruhi"; mode **Guru** menampilkan rafa'/nashab/jar/jazm dan peran i'rab.

---

## 2. Keputusan penyatuan (konflik selesai)

| # | Konflik lama | Keputusan tunggal |
|---|---|---|
| 1 | `ar` string (resep) vs array token (Revisi 4) | **Array token wajib.** Importer membungkus string lama jadi satu token `text`. |
| 2 | `needs_review` vs `catatan` | **`catatan` kanonik.** `needs_review` opsional, harus sama dengan `Boolean(catatan)`. |
| 3 | Fi'il madhi tak berubah = oval (resep) vs semua fi'il = kotak (Revisi 4) | **Kotak untuk semua fi'il** [pemilik]. Keraguan masuk `catatan`, bukan bentuk. |
| 4 | Posisi circle kuning: kiri vs kiri-bawah | **Kuning kiri-bawah**, hijau/merah kanan-atas [pemilik]. |
| 5 | `circle` objek / string / array | **`circle`: string** untuk satu pengaruh; **`circles`: array** bila lebih dari satu. `side` dan `text` adalah turunan renderer, bukan kolom penulis. |
| 6 | Satu amil dengan dua pengaruh | Pakai `circles`; nilai `circle` = prioritas **hijau > merah > kuning**. |
| 7 | "Lingkaran kecil" fisik vs "pill" Figma | Satu keluarga: **pill = berisi teks**, **circle = titik pengaruh tanpa teks**. |
| 8 | Hex abu-abu belum ada | **`#9E9E9E` [interim]** (sudah dipakai `code.js`). |
| 9 | Hex pill hijau/merah belum ada | **`#4FFF59` / `#FF5252` [interim]**. |
| 10 | Circle 10×10 terlalu kecil di kartu 100 | **12×12 px [interim]**, border putih 0.5. |
| 11 | Cap wazan (Jilid 3) | Di luar stiker inti. Bila aktif: **pojok kiri-atas**, jangan menimpa circle kanan-atas [interim]. |
| 12 | Huruf muqaththa'ah & tanda waqaf | Muqaththa'ah = **oval, coklat, font hitam**; tanda waqaf/sajdah/hizb **bukan kartu** dan tidak dihitung. |
| 13 | Akhiran `ـينَ` asli vs penanda i'rab | Dipecah hanya bila penanda i'rab jamak mudzakkar salim/mutsanna. `ٱلَّذِينَ` tidak dipecah; fi'il `يَعْلَمُونَ` → `catatan`. |
| 14 | Latar putih | Dipakai untuk kata tanpa pengaruh (tanya/jawaban) dan awalan non-amil; bukan latar kata biasa. |
| 15 | ID `P` 5 digit | **Dipertahankan**; `P` dihitung dari data sumber, bukan perkiraan. |
| 16 | Penyambung pill: U+0640 tatweel vs U+200D ZWJ | **Keduanya sah** di pill. Pipeline memakai **U+200D (ZWJ)** seperti `S001.json`; U+0640 diterima untuk data lama. Di token `text`, U+0640 **hanya sah sebagai pembawa harakat di awal token** (`ـَّذِينَ`, `ـمَّا`); tatweel hiasan/pengganti ZWJ dilarang. Penyambung diwajibkan **hanya bila huruf di batas token memang tersambung**; bila tidak (`إِيَّا｜كَ`, `ٱهْدِ｜نَا`, `وَ｜لَا`), pill tanpa penyambung adalah benar. |
| 17 | Latar pill/circle amil: sendiri vs dipakai dalam kalimat | **Sendiri** (bukan entri kalimat, mis. kamus atau akhir ayat) → dipisah, memakai **kotak latar sendiri**. **Dipakai dalam kalimat** (menguasai kata sesudahnya) → **bersatu** dengan kotak kata yang dikuasainya sebagai pill awalan; tidak ada latar kedua. Contoh `ما في السماوات` → **satu** kotak coklat untuk `السماوات` dengan tiga pill awalan `ما`, `في`, `ال`. |
| 18 | Huruf mudāra‘ah pada fi'il mudhari' | **Setiap** fi'il mudhari' memecah huruf pertamanya (`أ`, `ن`, `ي`, `ت`) beserta harakatnya menjadi **pill coklat berborder putih**; sisa fi'il tetap token `text`. Warna font pill mengikuti i'rab fi'il (marfu' hitam, manshub hijau, majzum merah). Penyambung ZWJ mengikuti aturan #16. |
| 19 | `مَا` / `وَمَا` bertag REL di awal frase | Bila membuka frase seperti `ما في ...`, ikut **digabung** sebagai pill awalan pada kartu kata yang dikuasai frase itu (bersama `في` dan `ال` pada contoh #17). Tidak mendapat kartu/latar sendiri. |
| 20 | Huruf **sambung** vs **partikel mandiri** | `ب`, `ك`, `ل` (juga awalan `و`, `ف`, `لِ`, `ٱلـ`) selalu **menyambung** ke kata sesudahnya sebagai pill awalan. Partikel mandiri dikenali generik dari QAC: **seluruh `stems`-nya bertag `P`** — `إِنَّ`, `أَنَّ`, `هَلْ`, `بَلْ`, `قَدْ`, `لَمْ`, `لَنْ`, `لَا`, `مَا`, `ثُمَّ`, `أَوْ`, `أَمْ`, `لَوْ`, dan jar mandiri (`مِنْ`, `عَلَىٰ/عَلَيْـ`, `إِلَىٰ/إِلَيْـ`, `فِي`, `عَنْ`, `مَعَ`, `حَتَّىٰ`). Partikel ini **tidak memakai penyambung ke isim/kata berikutnya**; yang boleh tersambung hanyalah **dhamir muttashil di dalam kata yang sama** (`إِنَّهُمْ`, `عَلَيْهِمْ`). Pengenalan menyamakan `ي`/`ى`; teks Tanzil tidak diubah. |
| 21 | Arah gabung partikel mandiri | **Jar mandiri:** kata sesudahnya majrur → pill awalan pada kartu itu (tanpa penyambung); tidak majrur (mis. marfu') → jar menguasai **fi'il sebelumnya** dan digabung **mundur** ke kartu fi'il itu, wajib `catatan`. **Partikel bukan jar** (`إِنَّ`, `هَلْ`, `قَدْ`, `لَمْ`, `لَا`, `مَا`, `ثُمَّ`, ...): tetap digabung sebagai pill awalan pada kata yang dikuasainya — termasuk isim manshub sesudah `إِنَّ` — tetapi batasnya ditandai `_fitur.tanpa_sambung`, sehingga tidak tersambung ke isim. |
| 22 | Sambungan visual & lebar kartu | Baris Arab memakai `gap: 0`; pill yang bersambung memakai padding `0` pada sisi penyambung supaya ZWJ/tatweel tampak menyambung tanpa spasi. Lebar kartu mengikuti isi dengan minimum **70px** (oval **84px**, lingkaran nomor **50px**). Aturan legenda wajib di-scope ke `.swatch` agar tidak menimpa kartu. |
| 23 | Font Arab lokal | Untuk menjamin glyph langka seperti `۟` (U+06DF) tidak jadi kotak error, browser **wajib memuat font lokal** `viewer/fonts/NotoNaskhArabic-Regular.woff2` lewat `@font-face` + `<link rel="preload">` (lisensi `OFL.txt` disertakan). Tidak bergantung pada font sistem/CDN. |

Contoh penerapan #20–#21: `فَأَوْحَىٰٓ إِلَيْهِمْ رَبُّهُمْ` → `إِلَيْهِمْ` masuk kartu abu `فَأَوْحَىٰٓ` (karena `رَبُّهُمْ` marfu', bukan majrur), sedangkan `مِّنْ أَرْضِنَآ` → `مِّنْ` jadi pill awalan `أَرْضِنَآ` yang majrur. `إِنَّ ٱلَّذِينَ` dan `هَلْ تَفْعَلُ` → `إِنَّ`/`هَلْ` ikut jadi pill awalan pada kartu isim/fi'ilnya, **tanpa ZWJ di batasnya**; dhamir seperti `إِنَّهُمْ` tetap bersambung di dalam kata yang sama. Semua batas partikel mandiri tanpa penyambung dicatat di `_fitur.tanpa_sambung`.

---

## 3. Skema data

```json
{
  "settings": {
    "version": "2.4",
    "surah": 1,
    "nama_surah": "Al-Fatihah",
    "rtl": true
  },
  "stickers": [
    {
      "id": "S001A001W001P00001",
      "jenis": "kata",
      "surah": 1, "ayat": 1, "kata": 1,
      "grup": "isim",
      "bg": "coklat",
      "shape": "kotak",
      "circle": "kuning",
      "circles": ["kuning"],
      "color": null,
      "align": null,
      "border": null,
      "ind": "Dengan nama",
      "eng": "In the name",
      "ar": [
        { "text": "بِـ", "type": "pill", "fill": "kuning" },
        { "text": "سْمِ", "type": "text", "color": "kuning" }
      ],
      "amil": "S001A001W001P00001",
      "irab": "majrur: mudhaf, dijarkan oleh bi",
      "catatan": ""
    }
  ]
}
```

| Kolom | Wajib | Isi |
|---|---|---|
| `id` | ya | `S{SSS}A{AAA}W{WWW}P{PPPPP}`; nomor ayat `S{SSS}A{AAA}_NO`; kamus: kode unik (`l001`). Hanya huruf latin, angka, `_`, `-`. |
| `jenis` | tidak | `kata` (awal) atau `nomor-ayat`. |
| `surah`, `ayat`, `kata` | Al-Qur'an | Angka lokasi (metadata, tidak tampil di kartu). |
| `grup` | tidak | Kategori bebas untuk guru (`isim`, `fi'il madhi`, ...). |
| `bg` | ya | `coklat` / `ungu` / `abu` / `putih` / hex. |
| `shape` | tidak | `kotak` (awal) / `oval` / `daun` / `lingkaran`. |
| `circle`, `circles` | tidak | `kuning` / `hijau` / `merah`. Lihat bagian 8. |
| `color` | tidak | Warna font default untuk seluruh token Arab kartu ini. |
| `align` | tidak | `left` / `right` / `center`; hanya kartu kamus satu kepingan. |
| `border` | tidak | `putih`; hanya kartu nomor ayat (dan token pill coklat, di token). |
| `ind`, `eng` | ya | Teks, atau daftar token sesuai mode terjemah (bagian 10). |
| `ar` | ya | Daftar token Arab, **urut baca — token pertama paling kanan**. |
| `amil` | Al-Qur'an | Id pemberi pengaruh; id kata sendiri bila amil berupa awalan di kata yang sama; `maknawi:ibtida'` / `maknawi:tajarrud`; kata pengikut → id kata yang diikuti; tanpa amil → `null`. |
| `irab` | Al-Qur'an | Status dan peran, mis. `majrur: mudhaf ilaih`. |
| `catatan` | tidak | Keraguan i'rab/amil/kategori. Kartu tetap dibuat. |

**Token `ar`:**

```json
{ "text": "ـنَا", "type": "pill", "fill": "coklat", "border": "putih", "color": "hijau" }
```

| `type` | Pakai |
|---|---|
| `text` | Stem/kata. Warna dari `color` (kartu `color` jadi default). Tanpa tatweel hiasan; tatweel pembawa harakat awal dibolehkan. |
| `pill` + `fill` kuning/hijau/merah | Huruf amil berdiri sendiri. Teks hitam. |
| `pill` + `fill` putih | Awalan non-amil (`وَـ`, `فَـ`, `ٱلـ`, `ٱلْـ`). Tanpa border, teks hitam. |
| `pill` + `fill` coklat + `border` putih | Dhamir muttashil, akhiran penanda i'rab, dan **huruf mudāra‘ah** pada fi'il mudhari'. Teks sesuai kedudukan. |

---

## 4. Palet

| Pakai | Nama | Hex |
|---|---|---|
| Font | hitam / hijau / merah / kuning | `#000000` / `#03FF13` / `#FF0606` / `#FFE600` |
| Latar | coklat / ungu / abu | `#B57810` / `#E1BEE7` / `#9E9E9E` [interim] |
| Latar | putih | `#FFFFFF` |
| Pill | kuning / hijau / merah / putih | `#FFF450` / `#4FFF59` [interim] / `#FF5252` [interim] / `#FFFFFF` |
| Pill | coklat | `#B57810` + `border putih 0.5 outside` |
| Circle | kuning / hijau / merah | memakai hex pill yang bersangkutan, 12×12 [interim] |

**Pill coklat wajib berborder putih**: latar kartu coklat sama persis dengan pill; tanpa border pill tidak terlihat. Ini kesalahan desain, bukan variasi gaya.

---

## 5. Bentuk kartu — periksa berurutan, pakai yang pertama cocok

1. Nomor ayat → `lingkaran`
2. Lafzhul jalalah atau mamnu' min as-sharf → `daun`
3. Dhamir munfashil, isyarah, maushul, isim syarat/istifham, huruf mandiri, huruf muqaththa'ah → `oval`
4. Isim munsharif (termasuk jamak mudzakkar salim & mutsanna) dan **semua fi'il** → `kotak`

Ukuran: tinggi kartu 100, lebar mengikuti isi (min 70); AR 50, IND 25, ENG 25. Oval radius 50, min 84, padding 10. Daun: atas lurus, dua sudut bawah radius 28. Lingkaran nomor ayat 50×50 + border putih. Baris AR `gap: 0` dan pill bersambung padding-sisi 0 (lihat #22).

---

## 6. Latar kartu (`bg`)

- **Coklat**: isim, zharf, kartu nomor ayat [pemilik].
- **Abu**: fi'il madhi.
- **Ungu**: fi'il mudhari' dan fi'il amr.
- **Putih**: kata tanpa pengaruh (tanya/jawaban), awalan non-amil.
- Kartu mengandung awalan/akhiran: latar mengikuti **stem**, bukan kepingannya.
- **Amil yang dipakai dalam kalimat tidak memiliki latar sendiri**: pill/circle-nya bersatu dengan kotak kata yang dikuasainya, sehingga satu frase hanya memakai satu latar (lihat §9).
- **Amil yang berdiri sendiri** (entri kamus, atau huruf di akhir ayat tanpa kata yang dikuasai) dipisah dan memakai **kotak latar sendiri**.
- Huruf mandiri: huruf amil mengikuti latar kata yang dipengaruhi; huruf non-amil mengikuti latar kata sesudahnya; huruf yang hanya menempel pada mudhari' → ungu. Huruf **mudāra‘ah** yang dipecah dari fi'il memakai pill coklat berborder putih di atas latar ungu fi'il itu (lihat §9).

---

## 7. Warna font = kedudukan i'rab

| Warna | Status |
|---|---|
| Hitam | Marfu'; mabni yang bukan mahall nashab/jar; fi'il madhi; mudhari' marfu'; kata tanpa pengaruh |
| Hijau | Manshub, termasuk mahall nashab (`إِيَّاكَ`, `ـنَا` sebagai objek); mudhari' manshub |
| Kuning | Majrur, termasuk mahall jar (`ٱلَّذِينَ` sebagai mudhaf ilaih, `ـهِمْ` setelah `عَلَىٰ`) |
| Merah | Mudhari' majzum; fi'il amr |

- Semua stem dan kepingan wajib memuat **harakat akhir** yang jelas sesuai naskah. Kecuali: kata maqshur (`هُدًى`, `دُنْيَا`) dan akhir berupa huruf mad.
- **Kata pengikut** (na't, badal, 'athaf, taukid): font mengikuti kata yang diikuti [pemilik]. Circle tidak diberikan **karena status pengikutnya**; bila kata itu sekaligus beramal sebagai mudhaf, circle tetap diberikan **karena amal mudhafnya** (mis. `رَبِّ` dalam 1:2).
- Isim mabni mandiri: font mengikuti mahall-nya.

---

## 8. Circle = pengaruh yang diberikan

- Warna: kuning = jar, hijau = nashab, merah = jazm. Bila lebih dari satu pengaruh (selain rafa'), pakai **`circles`** (unik, diurutkan hijau > merah > kuning) dan set `circle` = elemen pertama prioritas itu (mis. `كان`). Satu kartu **boleh memikul hijau sekaligus merah**: partikel mandiri yang digabung sebagai awalan menyumbang warnanya ke kartu yang ditempelinya (mis. `إِنْ` memberi merah pada `تَنصُرُوا۟`), sementara kata itu sendiri memberi hijau kepada maf'ulnya (`ٱللَّهَ`).
- Posisi: **kuning kiri-bawah** (menempel pada kata sesudahnya); **hijau & merah kanan-atas, berdampingan** bila keduanya ada (renderer menampilkan satu dot per warna, bukan mengganti/menimpa). Kuning tidak dihitung sebagai kata saat menentukan "kata berikutnya".
- Diberikan pada kata bertoken `text` yang benar-benar beramal: isim mudhaf, fi'il yang menashabkan/menjazmkan, isim fa'il, mashdar, `كان` dan saudaranya, dst. Kartu campuran (pill + stem beramal, mis. `بِسْمِ`) boleh bercircle **pada stem-nya**.
- Tidak diberikan pada: kartu yang seluruh amilnya sudah berupa pill pengaruh; amil yang hanya merafa'kan; kata pengikut.
- Amil mabni (tak berubah bentuk) memakai pill berisi huruf; amil yang berubah bentuk memakai circle kosong tanpa teks.

---

## 9. Token, pill, dan tatweel

**Pemecahan wajib:**

- Awalan (huruf jar, waw/fa 'athaf, alif-lam) → pill sendiri. Awalan jar (`بِـ`, `لِـ`, `كَـ`) → pill **kuning**; awalan non-amil → pill **putih**.
- Dhamir muttashil (`ـنَا`, `ـهِمْ`, `ـكَ`, `ـتَ`) → pill **coklat berborder putih**.
- Akhiran i'rab jamak mudzakkar salim / mutsanna (`ـينَ`, `ـونَ`, `ـانِ`) → pill **coklat berborder putih**.
- **Huruf mudāra‘ah** (`أَـ`, `نَـ`, `يَـ`, `تَـ` + harakatnya) pada setiap fi'il mudhari' → pill **coklat berborder putih**; sisa fi'il tetap token `text`. Warna font pill sama dengan warna i'rab fi'il. Contoh `يَسْتَحِبُّونَ` → pill coklat `يَـ` + text `سْتَحِبُّ` + pill coklat `ـونَ`.
- **Penyambung di pill** pada sisi yang *memang tersambung*: awalan = huruf lalu penyambung (`بِـ`, `ٱلْـ`); akhiran = penyambung lalu huruf (`ـنَا`, `ـينَ`). Penyambung boleh U+0640 (tatweel, data lama) atau U+200D (ZWJ, dipakai `S001.json`). ZWJ boleh muncul juga pada token `text` yang bersentuhan dengan pill. U+0640 di `text` hanya sebagai **pembawa harakat awal**; bila huruf tidak menyambung (alif, dāl, rā', wāw, hamzah lepas), pill **tidak memakai penyambung**.

**Penggabungan amil dalam kalimat (v2.4):**

- Huruf amil mabni yang menguasai kata sesudahnya **digabung** sebagai pill awalan pada kartu kata itu. Kata amil yang digabung **tidak mendapat kartu/latar sendiri**; nomor `kata`/`id` kartu memakai nomor kata QAC dari stem (nomor kata yang digabung dilompati).
- Contoh `ما في السماوات` → satu kartu `السماوات` (`bg: coklat`, `shape: kotak`) dengan `ar` berurutan kanan→kiri: pill `ما`, pill `في`, pill `ال`, text `سماوات`. Tiga awalan itu **berbagi satu latar coklat**.
- `مَا` / `وَمَا` yang bertag **REL** dan membuka frase `ما في ...` mengikuti aturan yang sama: digabung sebagai pill awalan (putih, bukan amil jar), sehingga contoh di atas benar-benar memuat tiga pill `ما`, `في`, `ال` dalam satu kartu.
- Huruf amil yang **tidak menguasai kata** (akhir ayat, entri kamus) dikecualikan: tetap menjadi kartu tersendiri dengan latar kotaknya sendiri. Huruf muqaththa'ah (INL) juga tetap berdiri sendiri.
- Terjemah kartu hasil penggabungan mencakup **keseluruhan frase**, bukan hanya stem; bila ragu, tulis di `catatan`.

**Kasus khusus:**

- `ٱلضَّآلِّينَ`, `ٱلْعَٰلَمِينَ`, `ٱلْمُتَّقِينَ` → 3 token: pill putih `ٱلـ` + stem + pill coklat `ـينَ`.
- `ٱلَّذِينَ` → **tidak dipecah** menjadi akhiran i'rab; kartu oval (lihat pola khusus panduan ringkas bila dipakai).
- `إِيَّاكَ` → stem `إِيَّا` hijau + pill coklat `ـكَ` kuning, kartu oval.
- Kata dengan `ين` asli (`حِين`, `ٱلدِّين`, `يَقِين`, `ٱلْقُرْءَان`) → tidak dipecah.

**`align`** hanya untuk kartu kamus satu kepingan: `right` untuk akhiran, `left` untuk awalan, `center` untuk waw 'athaf dan isim.

---

## 10. Terjemah

`ind` di atas, `eng` di bawah kata Arab. Ringkas, huruf awal kapital, kata yang sama diterjemahkan sama. Dua mode:

- **Utuh**: satu teks untuk seluruh kartu (kata very high-frequency).
- **Per token (leterlek)**: daftar dengan jumlah dan urutan sama dengan `ar` (kanan ke kiri). Token pill coklat ditulis `{"text":"...","border":"putih"}`.

Mode diambil dari Database Kartu Dasar. Kata yang belum ada di sana: pakai mode utuh + `catatan`.

---

## 11. ID, urutan, dan susunan

- `P` = urutan kata dari Al-Fatihah sampai akhir Al-Qur'an, **dihitung dari data sumber**. `id` tidak berubah walaupun kartu dipecah jadi kepingan, dan `id` menjadi nama file PNG.
- Basmalah Al-Fatihah adalah ayat 1. **Tidak ada** baris basmalah tambahan di awal surah.
- Kartu nomor ayat: `jenis: "nomor-ayat"`, angka Arab-Indic hitam, diletakkan di **awal baris (sisi kanan)**, tanpa `P`.
- Tanda waqaf, sajdah, hizb: bukan kartu, tidak dihitung.
- Array JSON: urut surah → ayat; kartu nomor ayat sebelum kata pertama ayatnya.
- Figma: satu Section per surah, satu baris per ayat RTL, tidak dipotong ke baris berikutnya.

---

## 12. Target rendering

**Viewer web (`viewer/`)** — referensi implementasi:

- Baris ayat RTL; kartu nomor ayat 50×50 di kanan.
- Kartu 100px: IND 25 / AR 50 / ENG 25; token Arab diratakan RTL (token pertama di kanan).
- Font Arab: **Noto Naskh Arabic lokal** (`fonts/NotoNaskhArabic-Regular.woff2`, `@font-face` + preload) agar `۟` (U+06DF) dan tanda Uthmani lainnya tidak tampak sebagai kotak error.
- Lebar kartu mengikuti isi (min 70 / oval 84); baris AR `gap: 0`, pill bersambung padding-sisi 0.
- Circle: kuning kiri-bawah, hijau/merah kanan-atas dan **boleh berdampingan**; pill coklat border putih 0.5.
- Klik kartu → panel detail: "aku dipengaruhi" (font), "aku memengaruhi" (circle/amil), dan kartu terkait disorot.
- Mode **Murid** menyembunyikan istilah nahwu; mode **Guru** menampilkannya.
- Cetak A4: grid kartu + tanda potong, kontrol disembunyikan.

**Plugin Figma** — enam pekerjaan yang belum ada di `code.js` saat ini:

1. Posisi circle: kuning di awal daftar tampilan, hijau/merah di akhir (RTL).
2. `border: "putih"` pada token pill (stroke 0.5, outside).
3. `shape: "lingkaran"` + `border` kartu nomor ayat.
4. Satu baris per ayat + satu Section per surah (bukan grid kolom tetap).
5. Ukuran circle final (interim 12×12).
6. `layoutAlign` baris AR diatur sebelum dimasukkan ke kartu; diuji di Figma.

**Sumber terjemah (v2.4):**

- Naskah Arab tetap Tanzil/QAC. Terjemah kata-per-kata diambil dari cache Quran.com v4 (`data/terjemah-kata-qurancom-id.json` dan `-en.json`) yang dibuat oleh `ambil_terjemah_kata.py`; token `char_type_name == "end"` dibuang.
- Posisi `words[].position` API sejajar dengan nomor kata QAC (`kata`). Kartu yang memuat `prefiks_gabung` atau `gabung_belakang` menerjemahkan **rentang posisi** `kata−jumlahPrefiks … kata+jumlahAkhiran`, dengan penghapus pengulangan beruntun (glos EN sering mengulang frase yang sama).
- S001/S002 memakai terjemah lama (`data/dasar-lama.json`) sebagai dasar; hanya yang kosong yang diisi dari cache. Glos lama dan lemma Arab hanya dipakai sebagai jalan terakhir dan wajib memuat catatan `glos otomatis`.
- `data/terjemah-kata-koreksi-agen.json` berisi koreksi hasil audit multi-agen untuk terjemah kartu gabungan (kata depan/negasi/dhamir yang hilang). Koreksi dipakai di `auto_keputusan.py` dan tetap berstatus perlu ahli.
- Dilarang ada `ind`/`eng` berupa placeholder Arab (`الر`, `ذا`, `آية`, `حكيم`, dll.) maupun catatan `glos otomatis` pada dataset produksi.

**Dataset non-Qur'an (`F001`):**

- Khutbah Sayyidah Fatimah disimpan apa adanya di `data/ceramah-fatimah.txt`, dipecah per paragraf dan kata oleh `buat_ceramah.py`.
- Kartu memakai prefiks `S000` (`surah: 0`), `ayat` = nomor paragraf, `kata` = nomor kata; marker paragraf memakai id `S000A<n>_NO` dan memuat `terjemah_paragraf` (ID/EN).
- Terjemah per kata dan per paragraf dihasilkan oleh tiga agen paralel (`data/ceramah-fatimah-agent-N.json`), dirangkai oleh `buat_ceramah.py gabung`, dan ditandai `needs_review: true`. Viewer menampilkan unit sebagai "Paragraf" lewat `settings.unit`.
- Karena teks khutbah tidak punya tag QAC, pemecahan token memakai aturan Arab umum + anotasi agen, tetapi **pembangun tokennya tetap fungsi yang sama dengan surah** (`alur_qac.sambung`, `t_pill`, `pecah_mudhoroah`, `RE_JAMAK`, `RE_MUTSANNA`). Clitic yang pada Al-Qur'an berupa pill wajib juga berupa pill di sini.
- `data/referensi-standar.json` menyimpan kosakata pill dan keenam paragraf yang sudah disetujui; generator membandingkan tiap hasil dengannya (lihat aturan 30).

---

## 13. Validasi (jalankan sebelum produksi)

1. `id` sesuai pola, unik; `surah`/`ayat`/`kata` cocok dengan id; `P` berurutan tanpa lompatan.
2. Jumlah kata per ayat pada **sumber QAC** cocok dengan Tanzil; jumlah kartu boleh lebih sedikit karena amil digabung.
3. Gabungan token `ar` tiap kartu (tanpa tatweel/ZWJ) mengikuti naskah; untuk kartu dengan awalan gabung, gabungannya mencakup frase lengkap.
4. Semua nilai `bg`, `shape`, `fill`, `color`, `circle` termasuk enum sah; `circles` unik dan hanya memakai enum yang sama.
5. Warna font token cocok dengan kata kunci `irab` (marfu' hitam, manshub hijau, majrur kuning, majzum/amr merah).
6. `circles` diurutkan hijau > merah > kuning dan `circle` sama dengan elemen pertama; renderer menggambar **semua** warna: kuning kiri-bawah, hijau/merah kanan-atas yang **boleh berdampingan**.
7. Tatweel hanya di pill atau sebagai pembawa harakat di awal token `text`; pill coklat berborder putih; pill putih tanpa border. Penyambung diwajibkan hanya pada batas token yang hurufnya tersambung.
8. Akhiran `ـينَ/ـونَ/ـانِ` sebagai penanda i'rab wajib jadi pill coklat berborder; kata dengan `ين` asli tidak dipecah.
9. Harakat akhir ada pada stem & kepingan, kecuali pengecualian bagian 7.
10. `amil` menunjuk id yang ada / `null` / `maknawi:...`; self-reference dibolehkan.
11. Kartu bercircle wajib memiliki justifikasi: dirujuk sebagai `amil` (boleh oleh dirinya sendiri) **atau** memuat `catatan` yang menjelaskan amil maknawi.
12. Kata **pengikut murni**: font sama dengan kata yang diikuti dan tidak memiliki `circle` (lihat aturan 26 untuk pengikut yang sekaligus amil).
13. Terjemah per token: jumlah dan urutan sama dengan `ar`.
14. `needs_review`, bila ada, sama dengan `Boolean(catatan)`.
15. Kartu nomor ayat muncul sebelum kata pertama ayatnya dan tidak memiliki `P`.
16. Amil mabni di tengah ayat tidak boleh menjadi kartu berdiri sendiri (semua token `pill`); wajib digabung sebagai awalan pada kartu kata yang dikuasainya.
17. `P` boleh melompati nomor kata yang digabung, tetapi tidak boleh ganda atau mundur.
18. Setiap fi'il mudhari' (marfu'/manshub/majzum) wajib memuat **pill coklat berborder putih** sebagai token pertama berisi huruf mudāra‘ah + harakatnya; warna font pill mengikuti i'rab fi'il, sisa fi'il tetap `text`.
19. `مَا` / `وَمَا` bertag REL yang membuka frase tidak boleh menjadi kartu berdiri sendiri di tengah ayat; wajib tergabung sebagai pill awalan pada kartu kata yang dikuasai frase itu.
20. Setiap kata yang **seluruh `stems`-nya bertag `P`** (partikel mandiri: jar, `إِنَّ`, `أَنَّ`, `هَلْ`, `بَلْ`, `قَدْ`, `لَمْ`, `لَنْ`, `لَا`, `مَا`, `ثُمَّ`, `أَوْ`, ...) tidak boleh memakai ZWJ/tatweel pada batas ke isim/kata setelahnya; huruf sambung `ب`/`ك`/`ل` justru wajib bersambung. Dhamir di dalam kata partikel itu tetap boleh tersambung. Pengenalan menyamakan `ي`/`ى` tanpa mengubah teks Tanzil.
21. Jar mandiri mengikuti status kata setelahnya: majrur → maju ke kartu kata itu; tidak majrur → mundur ke kartu fi'il sebelumnya dan wajib ada `catatan` review. Partikel bukan jar tetap maju ke kata yang dikuasainya (termasuk isim manshub sesudah `إِنَّ`), tetapi batasnya wajib tanpa penyambung. Semua batas yang sengaja diputus dicatat di `_fitur.tanpa_sambung`.
22. Renderer memakai `gap: 0` pada baris Arab, padding pill 0 di sisi yang bersambung, dan lebar kartu `HUG`/mengikuti isi dengan minimum 70px (oval 84px). Tidak ada token yang keluar dari batas bentuknya.
23. Font Arab lokal `NotoNaskhArabic-Regular.woff2` termuat (`@font-face` + preload) dan glyph U+06DF `۟` tampak, bukan kotak/error. Tidak ada permintaan font ke CDN saat halaman dibuka.
24. Setiap kartu kata punya `ind`/`eng` berupa teks Latin non-kosong; tidak ada placeholder Arab dan tidak ada catatan `glos otomatis`. Terjemah kartu gabungan mencakup rentang posisi yang diwakilinya, termasuk negasi/kata depan/dhamir dari `prefiks_gabung` dan `gabung_belakang`.
25. Dataset `F001` memakai `settings.unit = "paragraf"`, marker `S000A<n>_NO` sebelum kata paragraf itu, dan `terjemah_paragraf` lengkap ID/EN pada tiap marker.
26. Kata pengikut (`ma'thuf`/`na't`/`badal`/`taukid`) yang juga menguasai kata lain **bukan pengikut murni**: circle-nya sah, tetapi `irab` wajib memuat penanda `mudhaf`/`amil` yang memang ada pada anotasi. Aturan ini diterapkan generator secara umum, bukan dengan menambah circle pada contoh tertentu.
27. Dataset tanpa tag QAC (mis. `F001`) wajib memakai tokenizer generik yang sama dengan pipeline Al-Qur'an: awalan `وَ/فَ/بِ/لِ/كِ/ٱلـ`, partikel lepas, dhamir muttashil, huruf mudāra‘ah, dan akhiran `ـينَ/ـونَ/ـانِ` dipecah jadi pill memakai `alur_qac.py`. Dhamir/akhiran ditempatkan **sesudah batang** (bukan di depan), partikel lepas tidak memakai penyambung ke kata berikutnya, dan gabungan token tanpa ZWJ/tatweel harus sama persis dengan teks sumber. Aturan ini berlaku untuk semua kata, bukan patch per kartu.
28. `لَا` dan `إِلَّا` adalah **satu pill putih utuh** (non-amil). Kata "jar" pada anotasi peran (mis. `nafi terhadap frase jar`) tidak boleh memicu pemecahan `لَا` menjadi `لـ` + `ا`. Merah dikhususkan untuk jazm/amr; warnings nafi tidak berubah warna merah. Aturan ini mengikat seluruh dataset, termasuk analisis kalimat baru.
29. Partikel mandiri tidak boleh menyisakan kartu yang **seluruh tokennya pill**. Kartu tersebut wajib melebur ke kata berisi `text` pertama yang dikuasainya (aturan #16 diperlakukan identik untuk non-Qur'an). Bila beberapa partikel menguasai kata yang sama, semuanya digabung **sekaligus dengan urutan sumber yang tidak tertukar** (`أَنْ｜لَا｜إِلَهَ` tetap urut itu), terjemahnya ikut tergabung, dan batasnya dicatat di `_fitur.tanpa_sambung` + `prefiks_gabung`.
30. `data/referensi-standar.json` adalah **sumber kebenaran**: memuat kosakata pill standar, `aturan`, dan seluruh kalimat `F001` yang sudah disetujui. `buat_ceramah.py gabung` wajib membandingkan setiap hasil regenerasi dengan referensi ini; bila ada selisih, generator mencetak `PERINGATAN referensi standar`. Kalimat/partikel baru hanya boleh masuk dataset setelah ditambahkan ke referensi dengan status `disetujui`.
31. `data/indeks-referensi-quran.json` adalah **indeks pembanding** untuk seluruh dataset (kosakata, kalimat/ayat/paragraf, dan pola). `buat_indeks_referensi.py` wajib menjana indeks itu beserta salinan `viewer/referensi-data.js` dari hasil kodifikasi yang ada — tidak boleh mengarang contoh. Entri yang berasal dari `referensi-standar.json` berstatus `disetujui`; selebihnya `draf`. Pola yang masih diperdebatkan ditandai `untuk diskusi`, bukan diputuskan sepihak. Teks Tanzil tidak diubah oleh indeks.
32. Pola yang wajib terdokumentasi dengan contoh id kartu: `عَلَىٰ/عَلَى` sebelum isim eksplisit versus `عَلَيْـ`/`إِلَيْـ` sebelum dhamir muttashil; `لِ` kuning sebelum isim versus `لَ` kuning sebelum dhamir; `لَ` putih pada partikel bukan jar (`لَقَدْ`, `لَسَٰحِرٌ`); `لَا`/`إِلَّا` satu pill utuh; dhamir dan huruf mudāra‘ah setelah batang. Semua perubahan ejaan dicatat sebagai **pola ejaan Uthmani**, bukan perubahan i'rab.

---

## 14. Masih menunggu pemilik

| # | Item | Status |
|---|---|---|
| 1 | Hex final abu-abu, pill hijau, pill merah | [interim] dipakai dulu |
| 2 | Ukuran circle final (interim 12×12) | [interim] |
| 3 | Daftar final 14 pola wazan & posisi cap | di luar stiker inti |
| 4 | Konfirmasi muqaththa'ah/waqaf per kata | perlu ahli |
| 5 | Kata yang diragukan i'rabnya (Jilid 4 belum masuk) | `catatan` + review pemilik |
| 6 | Perilaku circle untuk fi'il dengan dua maf'ul | `circles` dipakai (hijau+merah berdampingan); contoh perlu terverifikasi ahli |

---

*Dokumen ini hidup. Revisi hanya lewat nomor versi baru. Viewer di `viewer/` mengikuti versi ini.*
