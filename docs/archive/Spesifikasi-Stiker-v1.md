# Spesifikasi Stiker — VERSI TURUNAN (referensi-only)
Versi 1.1 · 10 November 2026 · **Dokumen referensi utama: `C:\Users\semua\Downloads\Tab 1 (1).md` — "Panduan Tetap dan Resep JSON Stiker Rumah Lam (Revisi 4)"**

> **Dokumen ini bukan spesifikasi.** Semua keputusan desain mengacu ke `Tab 1 (1).md` (Revisi 4,
> disusun dari wawancara pemilik metode, 3 Nov 2026). Jika ada perbedaan, **Tab 1 (1).md yang menang**.
> File Tab 1 (1).md tidak diubah.

## Status draf v1.0

Draf v1.0 berisi tebakan-tebakan yang ternyata **bertentangan** dengan Revisi 4 dan sudah dihapus:

| Tebakan v1.0 | Ketetapan Revisi 4 (referensi) |
|---|---|
| Kuning→isim, hijau→mudhari', merah→madhi | Warna font = status i'rab: hitam marfu', hijau manshub, kuning majrur, merah majzum/amr (§4) |
| Circle = penanda warna pengaruh per keluarga | Circle = tanda **kata beramal**: kuning amal jar (kiri bawah), hijau nashab (kanan), merah jazm (kanan); hijau diprioritaskan bila banyak pengaruh (§8) |
| Fi'il amr → biru muda, huruf → putih | Fi'il amr → latar **ungu**; huruf mandiri → oval, latar mengikuti aturan §5 |
| Daun = isim jamak-able, Oval = isim tetap | Kotak = isim munsharif + semua fi'il; oval = isim mabni & huruf mandiri; daun = lafzhul jalalah & mamnu' min as-sarf; lingkaran = nomor ayat (§6) |
| Kepingan = lingkaran tepi hitam tipis | Kepingan = **pill coklat `#B57810` berborder putih 0.5 outside** + tatweel (§7, §12) |
| Produksi via cetak shop | Alur produksi: JSON → Figma (`code.ts`) → ekspor PNG `id.png` → stiker (§2, §10, §14) |
| 40 kata starter tanpa i'rab | Kartu diproduksi dari pipeline JSON + Database Kartu Dasar; i'rab wajib cocok Quranic Arabic Corpus |

## Yang masih terpakai dari v1.0

1. **Layout kartu**: terjemahan Indonesia di atas, Inggris di bawah kata Arab (§11 Tab 1 (1).md — konsisten dengan Bab 1 §1.7).
2. **Tier cetak Tier 1 (uji coba, hitam saja) vs Tier 2 (Starter Kit 4 varian)** — masih usulan produksi, belum final; ukuran mengikuti kartu tinggi 100 px Figma.
3. **Checklist "siap cetak"** dan catatan desain ilustrator (kontras tulisan merah di atas coklat `#B57810`) masih relevan.
4. **Daftar kata kerja/isim frekuensi tinggi** berguna sebagai bahan kamus starter, **setelah** lolos pipeline i'rab (jangan pakai langsung sebagai stiker).

## Cara memakai dokumen ini ke depan

- Semua pertanyaan teknis stiker → buka `Tab 1 (1).md` dulu.
- Keputusan bertanda [pemilik] di Tab 1 (1).md adalah mutlak; bagian [asumsi] menunggu konfirmasi pemilik (lihat §15 di sana).
- Perubahan pada Harakat, token, circle, warna, atau skema id **hanya boleh lewat revisi Tab 1 (1).md**, bukan file ini.
- Perubahan yang dibutuhkan di `code.ts` ada di §14 Tab 1 (1).md (posisi circle kuning awal/hijau-merah akhir, border pill coklat, bentuk lingkaran nomor ayat, satu baris per ayat, ukuran circle, border terjemah).

## Konteks untuk pendamping / AI mana pun

Tab 1 (1).md berlaku untuk **kamus kosakata** dan **teks Al-Qur'an** (Tanzil Uthmani, ٱ, tanpa tatweel bawaan; harakat tidak boleh diubah). Id kartu: `S{SSS}A{AAA}W{WWW}P{PPPPP}`; kartu nomor ayat `S{SSS}A{AAA}_NO`. Dua mode terjemah (utuh vs per token berborder putih untuk pill coklat). Pemeriksa JSON otomatis ada di §13.

---
*Riwayat: v1.0 (10 Nov 2026, draf asumsi — superseded) · v1.1 (10 Nov 2026, turunan referensi).*
