# Spesifikasi Fitur "Peta Kata" — Rumah Lam

Draf v0.1 · 29 November 2026 · Status: rancangan pengembangan
Tagline induk: **"Arab itu bukan tembok pemisah. Ia rumah hidup."**

Terinspirasi dari cara Muraija menyurfkan kolokasi, tetapi **bukan menyalin** laut, surfing, atau skema kamusnya. Di Rumah Lam, "menjelajah" berarti berpindah dari satu **simpul kata** ke simpul lain lewat **pengaruh, kepingan, wazan, misi, paket, dan adegan kisah**.

---

## 1. Posisi fitur: beda dari Muraija

| Muraija | Peta Kata Rumah Lam |
|---|---|
| Metafora laut tanpa pantai; pengguna "surfing" | Metafora **rumah hidup** yang isinya bertambah; pengguna "jelajah ruang" |
| Pertanyaan: *"kata ini berkolokasi dengan apa?"* | Pertanyaan: *"kata ini ditemani siapa, diubah siapa, disimpan di mana, dan dipakai di misi apa?"* |
| Makna lewat kolokasi (*meaning by collocation*) | Makna lewat **bentuk + warna + gerak + kisah** (*meaning by experience*) |
| Kamus > artikel > blog teknis | Peta kata > kartu > misi > paket > kisah — **satu website** |
| Demo terpisah di `muraija.org` | Demo memakai web app Rumah Lam yang sudah dispesifikasi di `Spesifikasi-WebApp.md` |

> Kalimat pembeda untuk halaman `/peta-kata`:
> **"Di sini kata tidak berdiri sendiri. Ia punya tetangga, warna, kepingan, rumah, dan cerita."**

---

## 2. Definisi: apa itu "simpul kata"

Satu **simpul** = satu entri yang bisa diklik di peta. Sumbernya tetap `Database Kartu Dasar` + JSON Jalur A/B—**bukan dibuat manual untuk website**.

Sebuah simpul menampilkan tujuh relasi:

```
                 ┌─ Varian stiker (bentuk, warna tulisan, latar, kepingan)
                 ├─ Lingkaran pengaruh (amil) → kata yang dipengaruhi
                 ├─ Kepingan menempel (awalan/akhiran/jamak)
                 ├─ Wazan (Jilid 3; hanya jika tersedia)
                 ├─ Pos & guru Rumah Lam (Al-Khaththath / Al-Qari’ / Al-Katib / An-Nathiq)
                 ├─ Misi + Jilid + Adegan kisah (Bab 3)
                 └─ Paket fisik yang memuatnya (stiker, binder, komik, poster, kuartet)
```

### Contoh simpul dari naskah asli
- **`رَجُلٌ`** (Bab 1 §1.7): relasinya adalah **lingkaran hijau** pemberi pengaruh; warna tulisan ikut hijau; misinya *"cari yang warnanya cocok"*; paketnya **Stiker Starter**; adegannya bisa di *Dapur*.
- **`بِسْمِ`** (S001: `S001A001W001P00001`): `بِ` pill kuning menyatu, `سْمِ` text kuning; `circle: kuning`; `amil` ke `ٱللَّهِ`; jalur **A → terverifikasi**; paketnya **kartu Al-Qur'an Juz 30**.

### Perilaku "Jelajah" (analog surfing, tapi versi Lam)
Klik salah satu relasi → peta bergeser ke simpul itu, breadcrumb bertambah:

`Rumah › Pintu Cara › Pos Al-Qari’ › رَجُلٌ › lingkaran hijau › دَارٌ`

Aturan: **peta menjaga, bukan memerintah** (§1.4 heutagogi). Murid boleh manggil jalur mana pun; website tidak memaksa urutan. Tombol "Kembali ke pintu" selalu tersedia.

---

## 3. Model data: tambahan kecil, bukan skema baru

Skema existing tetap dipakai (`skema: rumah-lam-alur-2` untuk kartu, `rumah-lam-referensi-standar-1` untuk aturan). Tambahkan satu objek `peta` di setiap sticker/entri:

```json
{
  "id": "S001A001W001P00001",
  "ar": [
    { "text": "بِ‍", "type": "pill", "fill": "kuning" },
    { "text": "‍سْمِ", "type": "text", "color": "kuning" }
  ],
  "ind": "Dengan nama",
  "eng": "In the name",
  "irab": "majrur: mudhaf, dijarkan oleh bi",
  "circle": "kuning",
  "amil": "S001A001W002P00002",
  "sumber": "A",
  "status": "terverifikasi",
  "peta": {
    "pintu": "Cara",
    "jilid": 1,
    "guru": "Al-Qari’",
    "pos": "Membaca harakat",
    "misi": "M-01.07",
    "adegan": "Rumah",
    "paket": ["Kartu Al-Qur'an Juz 30", "Binder Lemari"],
    "tetangga": [
      { "id": "S001A001W002P00002", "relasi": "diikarkan-oleh", "warna": "kuning" }
    ],
    "wazan": null
  }
}
```

### Aturan data
1. `sumber: A` → `status` hanya `terverifikasi`; `sumber: B` → default `usulan` atau `[RAGU]` sampai pemilik menyetujui.
2. `tetangga` **tidak boleh dikarang**: harus berupa id yang ada di berkas yang sama / Database Kartu Dasar / QAC (sama seperti validator `amil` di `Kodifikasi-Nahwu-Shorof.md`).
3. `adegan` merujuk ke id adegan Bab 3; bukan teks bebas.
4. `paket` merujuk ke katalog Jilid 4 (Pintu Jasad), bukan nama display sembarangan.
5. Teks Arab wajib berharakat untuk Jalur B; Jalur A memakai Tanzil Uthmani apa adanya.

---

## 4. Tampilan & interaksi

### Halaman `/peta-kata` — tiga panel
| Panel | Isi |
|---|---|
| **Kiri: Peta** | Graf SVG/HTML: simpul kata di tengah, lingkaran pengaruh, jembatan ke tetangga, label pintu/pos. Zoom + drag ringan. |
| **Tengah: Kartu hidup** | Renderer **yang sama** dengan widget Flutter di `Spesifikasi-WebApp.md` (preview = ekspor = WYSIWYG). Enam jenis kartu tersedia lewat toggle. |
| **Kanan: Relasi** | Tab: `Varian · Pengaruh · Kepingan · Wazan · Kisah · Paket · Catatan`. Badge `Terverifikasi` / `Usulan / [RAGU]` selalu terlihat. |

### Pencarian
- Input Arab **berharakat** (aturan keras tetap berlaku; teks gundul ditolak dengan pesan ramah).
- Input Latin mencari `ind` / `eng` (mis. "dengan nama" → `بِسْمِ`).
- Tidak ada pencarian "makna semantik" di v1. Itu baru dipertimbangkan di fase 3, dan tetap harus berbasis data Arab, bukan terjemahan mesin.

### CTA di setiap simpul
- **"Coba misi ini"** → buka naskah sesi (1.15: latar → suasana → satu misi → binder).
- **"Lihat di paket"** → lompat ke halaman paket yang memuat kartu itu.
- **"Simpan ke binder saya"** → masuk daftar cetak/PDF (memakai endpoint `/export` yang sudah ada).
- **"Bacakan pendamping"** → menampilkan 1–2 kalimat narasi Bab 3 + suara Syekh Lam: *"Coba cari yang warnanya cocok."*

### Wireframe ringkas
```
[ Cari: دَارٌ / rumah / house ]        [ Terverifikasi ] [ Jelajah › ]

   PETA                      KARTU HIDUP              RELASI
   ┌──────────┐              ┌────────────┐           Varian   ▾
   │  دَارٌ    │──hijau──▶   │  IND 25    │           Pengaruh ▾
   │  pulau   │              │  AR  50    │           Kepingan ▾
   └────┬─────┘              │  ENG 25    │           Kisah    ▾
        │ kuning             └────────────┘           Paket    ▾
   بِـ ◀─┘                    [Coba misi ini]         [Simpan]
   Rumah › Cara › Al-Qari’
```

---

## 5. Serempak dengan paket belajar

Website tidak berdiri sendiri: **setiap paket fisik punya halaman, dan setiap halaman paket menaut ke simpul peta**.

| Kode | Paket (dari `Rencana-Lembaga-Lam.md`) | Halaman web | Hubungan dengan Peta Kata |
|---|---|---|---|
| A1 | Stiker kata + lingkaran pengaruh (30–50 kata) | `/paket/starter` | Simpul `رَجُلٌ` dll. jadi contoh; "Lihat varian" → peta |
| A2 | Binder Lemari prototipe | `/paket/binder` | Tombol "Simpan ke binder" mengisi PDF binder |
| A3 | Kartu komik latar (Rumah/Halaman/Dapur/Sumur) | `/paket/komik` | `adegan` di simpul membuka kartu komik yang sama |
| A4 | Narasi buka-sesi 1 halaman (Bab 3 ringkas) | `/kisah/buka-sesi` | Tombol "Bacakan pendamping" di peta |
| A5 | Stempel misi (opsional) | `/paket/stempel` | Penutup sesi; badge di binder digital |
| A6 | Kartu kuartet (84 kartu) | `/paket/kuartet` | Pohon 4 guru → 16 kompetensi → 64 langkah tampil sebagai peta bertingkat |
| A7 | Poster peta kepulauan + 4 pintu | `/paket/poster` | Versi cetak dari Peta Kata; QR ke `/peta-kata` |
| A8 | Lemari binder + varian stiker lengkap | `/paket/lengkap` | Jilid 4 jadi katalog teknis + katalog jualan |

> Aturan: **jangan jual sebelum uji coba** (dokumen rencana Jalur D). Halaman paket boleh tampil sebagai *"sedang disiapkan"* dengan tombol **"Daftar uji coba gratis"**, bukan checkout.

---

## 6. Serempak dengan kisah & narasi

Satu website, satu suara. Narasi Bab 3 dipecah jadi **adegan** yang dipakai ulang di tiga tempat:

1. **Peta Kata** — panel "Kisah": adegan yang memakai kata ini.
2. **Halaman sesi** — 4 langkah (1.15) dengan latar dari komik, dibuka oleh narasi.
3. **TikTok live / ToT** — pendamping membaca naskah yang sama persis.

### Persona & suara
- **Syekh Lam** = bapak bahasa penghuni Rumah Lam; muncul sebagai pemandu peta, bukan penemu. Kalimat khasnya: *"Coba cari yang warnanya cocok."*
- **Game Master** = pendamping manusia; tidak menjelaskan aturan duluan, menyiapkan medan.
- **Empat guru** = Al-Khaththath (tangan), Al-Qari’ (mata), Al-Katib (telinga), An-Nathiq (mulut).
- Tagline yang mengikat semua: **"Arab itu bukan tembok pemisah. Ia rumah hidup."**

### Contoh microcopy halaman peta
> Selamat datang di peta. Rumah ini hidup: setiap kata yang disetujui menambah ruang. Klik sebuah kata, lalu ikuti warnanya. Kalau bingung, Syekh Lam hanya berkata: *cari yang warnanya cocok.*

---

## 7. Sitemap satu website

```
/                      Hero: tagline baru + CTA "Lihat peta kata" / "Coba satu misi"
/peta-kata             Fitur inti (§4)
/ruang/cara            Pintu Cara → gimnasium bahasa, 4 guru, 16 kompetensi, 64 langkah
/ruang/ruh             Pintu Ruh (isi belum ditulis — jangan diisi perkiraan)
/ruang/jiwa            Pintu Jiwa (isi belum ditulis)
/ruang/jasad           Pintu Jasad = Harta Karun Khazanah; katalog alat peraga
/paket/*               A1–A8 (§5)
/kisah/buka-sesi       Narasi Bab 3 versi ringkas
/kisah/{adegan}        Rumah · Halaman · Dapur · Sumur
/untuk/anak            Skenario usia bahasa nol
/untuk/guru            ToT + Game Master
/untuk/sekolah         Lisensi + MoU
/untuk/quran           Jalur A: Tanzil + QAC
/catatan               Serial blog (masalah, warna, uji coba, [RAGU], dll.)
/demo                  Web app Penganalisis Stiker
/kontak                e-mail + formulir langganan
```

**Larangan:** setiap tautan di atas harus berisi. Ini pelajaran dari Muraija: tombol "Read More" kosong merusak kepercayaan.

---

## 8. Arsitektur: satu otak, tiga tampilan

```mermaid
flowchart LR
  D[Database Kartu Dasar + JSON Jalur A/B] --> R[Renderer widget Flutter: preview = ekspor]
  D --> P[/peta-kata: simpul, tetangga, badge/]
  D --> K[/paket/*: katalog Jilid 4/]
  N[Narasi Bab 3: adegan + Game Master] --> P
  N --> S[/kisah/* + naskah sesi/]
  P --> M[Misi satu sesi: latar → suasana → misi → binder]
  K --> C[Uji coba gratis → nanti TikTok Shop]
  R --> E[PNG / PDF / ZIP via endpoint /export]
```

Prinsip: **tidak ada konten yang ditulis dua kali**. Narasi, warna, dan spesifikasi kartu tinggal satu sumber; website hanya menampilkannya.

---

## 9. Roadmap pengembangan serempak

| Fase | Website & Peta Kata | Paket belajar | Kisah & narasi | Indikator selesai |
|---|---|---|---|---|
| **F0 · Minggu 1** | Header + tagline baru; peta **statis** dari 40 kata starter + S001; badge terverifikasi | A1 cetak rumahan, A2 binder | A4 narasi 1 halaman | 1 simpul bisa diklik; 1 halaman paket berisi |
| **F1 · Minggu 2–3** | Pencarian Arab/Latin; panel kartu hidup; relasi pengaruh + kepingan; "Simpan ke binder" | A3 kartu komik 4 adegan | Microcopy Syekh Lam di peta; naskah buka-sesi | Live TikTok 1×: demo `رَجُلٌ` + hijau |
| **F2 · Bulan 2** | "Jelajah" + breadcrumb; 6 jenis kartu; CTA "Coba misi ini"; PDF 24 kartu | A5 stempel, A6 kuartet | 4 adegan (Rumah/Halaman/Dapur/Sumur) terhubung ke misi | **Uji coba perdana**: 3 metrik tercatat, ≥10 stiker di binder |
| **F3 · Bulan 3–6** | Jalur B fusha dengan `[RAGU]`; halaman `/catatan` serial; halaman guru & sekolah | A7 poster dengan QR ke peta | Serial "Kenapa orang Indonesia takut bahasa Arab" | 10 guru mitra ToT; MoU sekolah pertama |
| **F4 · 6–18 bulan** | Pencarian makna (hati-hati, berbasis data Arab); AR/ID/EN; SEO & aksesibilitas | A8 paket lengkap | Jilid 2 & 3 mulai terhubung ke peta | Peta menampilkan 4 pintu, bukan hanya Cara |

Catatan: F0–F2 **tanpa modal**, memakai apa yang sudah ada (TikTok, printer rumahan, JSON S001). F3 baru masuk produk fisik & ToT.

---

## 10. Prinsip kejujuran (sama seperti mesin Muraija)

- **Warna = alat belajar, bukan fatwa.**
- `[RAGU]` ditampilkan apa adanya; jangan disembunyikan supaya terlihat "rapi".
- Teks gundul ditolak; tidak ada modul tashkeel otomatis di v1.
- Jalur A dan B dibedakan badge—jangan dicampur.
- **Satu misi per sesi** berlaku juga untuk pengembangan website: jangan luncurkan peta, paket, kisah, dan toko sekaligus dalam satu sprint.

---

## 11. Definisi selesai Peta Kata v1

- [ ] Tagline **"Arab itu bukan tembok pemisah. Ia rumah hidup."** terpasang di hero, meta description, dan microcopy peta.
- [ ] 40 simpul starter + S001 tampil, semuanya bertanda `terverifikasi`.
- [ ] Klik `رَجُلٌ` menampilkan lingkaran hijau, varian hijau, misi, paket A1, adegan Dapur.
- [ ] Klik `بِسْمِ` menampilkan pill kuning, `amil` ke `ٱللَّهِ`, badge Jalur A.
- [ ] "Coba misi ini" membuka 4 langkah sesi (1.15) dengan narasi Syekh Lam.
- [ ] "Simpan ke binder" menghasilkan PDF/A4 lewat `/export`.
- [ ] Tidak ada halaman kosong; SEO 100 / Best Practices 100 / Accessibility ≥ 95.

---

## 12. Keputusan kecil yang masih menunggu Anda

1. Nama menu: **"Peta Kata"** atau **"Peta Rumah"**? (Saya usulkan Peta Kata untuk jelas di pencarian, "Peta Rumah" untuk narasi.)
2. Untuk simpul `رَجُلٌ`, adegan default: **Dapur** atau **Rumah**?
3. Apakah badge `[RAGU]` boleh terlihat publik sejak F3, atau hanya di mode pendamping?
4. QR di poster A7 mengarah ke `/peta-kata` atau ke simpul tertentu (mis. S001)?
