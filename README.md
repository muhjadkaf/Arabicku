# Arabicku / Rumah Lam

Repo ini berisi website dan materi **Rumah Lam** (Arabicku) — "Arab itu bukan tembok pemisah. Ia rumah hidup."

## Struktur utama

- `viewer/` — situs statis yang dipublish (GitHub Pages / Cloudflare assets).
  - `index.html` — **Beranda terintegrasi** (homepage).
  - `peta-v24.html` — Peta Kata v2.4 (viewer lama).
  - `peta-baru.html` — Peta Kata baru (simpul/kisah/paket).
  - `referensi.html` — Indeks Referensi + penggunaan dalam korpus.
  - `beranda.html` — salinan beranda.
  - `rumah.html` — landing narasi.
  - `mode.js` — status mode Murid/Guru.
  - `.nojekyll`, `CNAME` — konfigurasi GitHub Pages/custom domain.
- `situs/` — sumber landing/peta baru (salinan kerja).
- `python-sajad/` — pipeline data/referensi.
- `web-app/` — aset/data pendukung.
- Dokumen rancangan: `Rancangan-Narasi-Lembaga-Lam.md`, `Spesifikasi-Peta-Kata.md`, `Naskah-Bab3-Rumah-Lam.md`.

## Jalankan lokal

```powershell
python -m http.server 8123 --directory viewer
```

Buka `http://localhost:8123/`.

## Deploy GitHub Pages

1. Push repo ke GitHub (nama repo: `arabicku`).
2. Settings → Pages → **Build and deployment: GitHub Actions** (workflow `Deploy viewer to GitHub Pages` sudah ada).
3. Custom domain: `lam.lokal.or.id` (file `viewer/CNAME` sudah disiapkan).
4. Atur DNS domain ke GitHub Pages.

## Mode Guru (GitHub PR)

Di `index.html` / beranda, pilih mode **Guru**:
- Guru login dengan **GitHub Fine-grained PAT** (disimpan di localStorage browser).
- Edit kosakata / tambah referensi kalimat.
- Klik **Simpan ke GitHub (commit/PR)** — app membuat branch, commit `viewer/referensi-data.js`, dan membuka PR.

Token perlu izin: **Contents: Read/Write**, **Pull requests: Read/Write**, pada repo `arabicku`.

## Catatan

- Jangan jual sebelum uji coba.
- Badge data jujur: Jalur A `Terverifikasi`, Jalur B `Usulan/[RAGU]`.
- Jangan commit token/secret ke repo.