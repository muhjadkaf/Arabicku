# 0001 — Repo Satu untuk `lam.lokal.or.id`

- **Tanggal**: 2026-04-30
- **Status**: Diterima (F0/F1 dimulai)

## Konteks
Fitur dan perencanaan Rumah Lam tersebar di beberapa chat/folder (`viewer/`, `situs/`, `python-sajad/`, `web-app/`, dokumen Markdown root). Repo `Muhjadkaf/Arabicku` menjadi sumber tunggal.

## Keputusan
1. **Deploy final = GitHub Pages saja**. Workflow `.github/workflows/pages.yml` menerbitkan `viewer/`. `wrangler.jsonc` legacy Cloudflare dipertahankan sementara sampai DNS/custom domain dipindah; jangan jadikan sumber deploy baru.
2. **Kontak/CTA**: TikTok `@abudzarrmuhammad` (https://www.tiktok.com/@abudzarrmuhammad) dipakai sebagai kanal uji coba/daftar minat. E-mail tetap `[email pending]` sampai diputuskan; jangan mengarang alamat.
3. **Dataset utama Peta Kata v2.4 tetap 7**: S001, S002, S010, S012, S014, S047, F001. S110 ada di pipeline tapi belum dipromosikan sebagai dataset utama.
4. **Peta Kata Baru tetap prototipe 3 simpul** (`rajul`, `bismi`, `allah`) dengan label jujur (Terverifikasi/Usulan/contoh naskah). Penyambungan ke data QAC adalah pekerjaan berikutnya.
5. **F0+F1 dimulai**: konsolidasi struktur repo, docs, dan konten web; hapus duplikasi yang menyesatkan.

## Prinsip
- "Arab itu bukan tembok pemisah. Ia rumah hidup."
- Jangan jual sebelum uji coba.
- Data jujur: Jalur A `Terverifikasi`, Jalur B `Usulan/[RAGU]`.
- Warna = alat belajar, bukan fatwa.
- Token/secret tidak masuk repo.
