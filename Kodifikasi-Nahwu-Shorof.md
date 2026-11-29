# Kodifikasi Nahwu & Shorof — Spesifikasi Mesin Kodifikasi Rumah Lam

Draf v0.1 · 16 November 2026 · Status: **spesifikasi (hasil wawancara)** · Referensi otoritas:
`Tab 1 (1).md` Revisi 4 (nahwu/stiker) · `alur_qac.py` (pipeline Qur'an) · `Database Kartu Dasar.docx` (cache keputusan)

Keputusan bertanda **[ketetapan]** = jawaban pemilik, tidak berubah tanpa revisi dokumen ini.
Keputusan bertanda **[draf]** = usulan kerja, menunggu konfirmasi pemilik.

---

## 1. Posisi & tujuan

Program ini adalah **mesin di balik produk Rumah Lam**: ia menerima teks Arab fusha **berharakat**
dan mengubah setiap kata menjadi kartu terkodikasi (wajah: warna font, bentuk, kepingan, circle, dan
cap wazan bersinar) — sekaligus melahirkan **lembar bedah nahwu** untuk guru/pendidik.

Dua jalur mesin:

```
Jalur A — Al-Qur'an (deterministik, terverifikasi)
  Tanzil Uthmani → QAC morphology → alur_qac.py kerangka → keputusan JSON (pemilik) → gabung → periksa
  i'rab = 100% dari QAC + aturan Revisi 4 · root = langsung dari data QAC · tanpa tebakan

Jalur B — fusha umum (musyawarah mesin + manusia)
  teks berharakat → LLM (via JSON, bukan API) mengusulkan i'rab+wazan → validator struktur memverifikasi
  → kartu dengan penanda [RAGU] jika tidak lolos / tidak yakin → pemilik memutuskan
```

## 2. Input & validasi

- **Wajib berharakat.** Teks gundul **ditolak** di pintu masuk (aturan yang sudah ditetapkan).
  Validasi: ≥ 60% huruf berharakat + NFC normalize. Jika tidak → pesan tolak + hentikan.
- **Jalur A** hanya menerima lokasi (`surah:ayat:kata`) atau stemma Tanzil — tidak ada mode tempel
  bebas (menjaga integritas naskah Qur'an).
- **Jalur B** menerima tempel teks berharakat; panjang 1–2 paragraf per sesi (batch kerja manusia).
- Harakat naskah **tidak pernah diubah**. Tatweel hanya dari sistem (pembawa harakat + pill), ZWJ
  hanya dari sistem.

## 3. Engine Nahwu (Jalur A terlebih dulu; Jalur B pakai mesin yang sama + LLM usul)

Keputusan i'rab dari **QAC lookup + aturan Revisi 4** [ketetapan]:

1. Kasus/mood dari tag QAC → warna font (marfu' hitam · manshub hijau `#03FF13` · majrur kuning
   `#FFE600` · majzum/amr merah `#FF0606`).
2. `bg` kartu dari jenis kata: coklat isim/zharf · ungu fi'il mudhari'/amr · abu fi'il madhi.
3. Kepingan (dhamir muttashil, akhiran jamak salim/mutsanna) → pill coklat `#B57810` border putih,
   font sesuai kedudukan.
4. Circle pengaruh (jar kuning kiri-bawah · nashab/jazm hijau/merah kanan-atas; prioritas hijau).
5. Kata pengikut → ikuti warna kata yang diikuti, tanpa circle.

**Validator struktur (Jalur B)** — cek yang bisa dijamin mesin (BUKAN juri benar/salah):
1. Setiap token punya huruf + harakat akhir (kecuali pengecualian Revisi 4).
2. Warna font token cocok dengan kata kunci `irab` (marfu'→hitam dst.).
3. pill coklat wajib border putih; pill putih wajib tanpa border.
4. Circle tidak muncul pada kartu pill-pengaruh-saja / amil rafa' saja / kata pengikut.
5. `amil` menunjuk id yang ada di berkas yang sama / `null` / `maknawi:...`.
6. Id pola `S…A…W…P…` berurutan tanpa lompatan (Jalur A).

## 4. Engine Shorof — Wazan (14 fi'il) [ketetapan: 14 pola standar, isim polos]

**Root wajib 3-huruf** [ketetapan]: Jalur A pakai `ROOT:` QAC langsung (tidak diutak-atik);
Jalur B mewajibkan LLM menyertakan root per kata → validator menolak/flag jika bukan 3 huruf
orang Arab (ع-ر-ب style). Tidak ada root → **[RAGU]**, tidak dipaksakan.

**14 pola fi'il** [ketetapan: daftar standar]:

| # | Pola | Fungsi umum | Akar contoh |
|---|---|---|---|
| 1 | فَعَلَ | dasar (fa'ala) | ك-ت-ب → كَتَبَ |
| 2 | فَعِلَ | dasar (fa'ila) | سَمِعَ |
| 3 | فَعُلَ | dasar (fa'ula) | كَرُمَ |
| 4 | فَعَّلَ | intensif/perolehan (fa''ala) | كَتَّبَ |
| 5 | أَفْعَلَ | kausatif (af'ala) | أَكْتَبَ |
| 6 | فَاعَلَ | saling (fa'ala III) | قَاتَلَ |
| 7 | اِنْفَعَلَ | pasif/pulsif (infa'ala) | اِنْكَسَرَ |
| 8 | اِفْتَعَلَ | tahapan (ifta'ala) | اِكْتَتَبَ |
| 9 | اِسْتَفْعَلَ | minta (istaf'ala) | اِسْتَكْتَبَ |
| 10 | تَفَعَّلَ | proses (tafa''ala) | تَكَتَّبَ |
| 11 | تَفَاعَلَ | saling/proses | تَقَاتَلَ |
| 12 | اِفْعَلَّ | alamiah (if'alla) | اِحْمَرَّ |
| 13 | اِفْعَالَّ | intensif (if'aalla) | اِسْوَادَّ |
| 14 | تَفَعَّلَ (idgham) / اِسْتَفْعَلَ khusus | [draf: perlu daftar final pemilik] | — |

**Isim — polos, tanpa cap wazan** [ketetapan].

**Cap wazan (bukan warna baru)** [ketetapan]: bentuk **ikon bersinar** [ketetapan] dengan
**warna glow per keluarga pola** [ketetapan] — *bukan* warna i'rab dan tidak menutupi teks.

Usulan keluarga & glow [draf — konfirmasi pemilik]:
| Keluarga | Pola anggota | Glow |
|---|---|---|
| Dasar | 1, 2, 3 | emas `#FFD34D` |
| Shaddah/penguatan | 4, 12, 13 | oranye `#FF9F43` |
| Hamzah/kausatif | 5 | hijau `#7BED9F` |
| Alif/saling & minta | 6, 7, 9, 10, 11 | biru `#74B9FF` |
| Tahapan (t) | 8, 10 | ungu muda `#E056FD` |

**Rendering cap**: lingkaran kecil (Ø±14px) di **pojok kanan atas** kartu (menghindari bentrok
dengan circle i'rab yang juga kanan-atas? → [draf: pindahkan cap ke **pojok kiri atas** atau
di bawah `CircleWrapper` agar tidak tabrakan]).

**Data**: wazan disimpan di JSON [ketetapan, revisi dari "tanpa data"] — di samping `circle`:

```json
"wazan": { "akar": "ك-ت-ب", "pola": "istaf'ala", "keluarga": "alif" }
```

## 5. Penanda [RAGU] & alur review

- `[RAGU]` = kartu tetap dibuat, tapi **kaki-kaki merah**: border `#FFD700` tipis + tanda tanya
  kecil di pojok kiri bawah. Target: pemilik memutuskan sebelum rilis produksi.
- Jalur A tidak menghasilkan [RAGU] kecuali data QAC/override memang ambigu (jarang).
- Jalur B: **default [RAGU]**, kecuali LLM sangat yakin (akar bersih + pola bersih + validator lolos)
  → boleh otomatis. Untuk produksi, tetap wajib review pemilik [ketetapan: pemilik = reviewer].
- Keraguan wajib **diberi alasan** (mis. "akar lemah", "wazan tidak match", "irab mahall").

## 6. Dua output

**Output A — Stiker/kartu** (PNG + PDF cetak A4, grid + tanda potong): persis spec export
`Export-.fig` (100-tinggi, hug lebar, IND 25/AR 50/ENG 25, cap wazan sesuai ikon, circle sesuai i'rab).

**Output B — Lembar bedah nahwu (guru/pendidik)** [ketetapan: nahwu saja]: satu kalimat/ayat per
baris, kolom: `kata | harakat | bentuk | warna(i'rab) | amil | peran | [wazan opsional toggle]`.
Wazan ditampilkan **hanya jika toggle aktif** [ketetapan].

## 7. Antrian kerja & definisi selesai

| Tahap | Deliverable | Selesai bila |
|---|---|---|
| V1 | Jalur A lengkap untuk S001, S110, S111 (+ wazan) | wazan tampil di stiker, lolos `periksa`, cetak uji |
| V2 | Bedah nahwu untuk S001 | PDF 1 halaman, bisa dipakai guru |
| V3 | Jalur B (fusha berharakat → JSON usul → validator → [RAGU]) | 20 kata diuji, semua [RAGU] tercatat |
| V4 | Bedah fusha umum | sama dengan V2 untuk input umum |
| V5 | Cap wazan final (desain ikon) | dikonfirmasi pemilik |

## 8. Risiko

| Risiko | Mitigasi |
|---|---|
| LLM mengarang wazan/root | Akar wajib 3 huruf dari QAC (A) / validasi root Jalur B; [RAGU] default untuk B |
| Qur'an vs fusha tercampur | Jalur A/B terpisah; warna kartu sama, tanda jalur ada di bedah saja |
| Wazan besar scope (isim) | Isim polos [ketetapan] — tidak ada cap untuk isim |
| Glow warna mirip warna i'rab | Keluarga glow dipilih hangat/berbeda; cap di posisi lain dari circle |
| Cap membingungkan pemula | Cap muncul hanya di tier Lengkap / Tanpa Harakat (bukan level terendah) |

## 9. Yang belum diputuskan (pemilik)

1. Daftar final 14 pola + contoh (baris 14 di tabel §4) — pilih standar atau tulis sendiri.
2. Posisi cap wazan di kartu (§4 [draf]).
3. Keluarga glow final (§4 [draf]).
4. Apakah Jalur B diproduksi sebelum V1/V2 jadi, atau menyusul.
5. Perlu tidaknya `Database Kartu Dasar` diperluas dengan kolom wazan.
