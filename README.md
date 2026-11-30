# Arabicku — Rumah Lam

> "Arab itu bukan tembok pemisah. Ia rumah hidup."

Repo tunggal untuk website **`lam.lokal.or.id`** (Rumah Lam / Lembaga Lam): Peta Kata, latihan, referensi korpus, narasi, dan alat Guru.

## Status
- **Deploy target**: GitHub Pages (GitHub Actions, folder `viewer/`). Cloudflare `wrangler.jsonc` legacy sampai DNS dipindah.
- **Domain**: `lam.lokal.or.id` (`viewer/CNAME`).
- **Prinsip**: jangan jual sebelum uji coba; data jujur `Terverifikasi` / `Usulan/[RAGU]`; warna = alat belajar, bukan fatwa.

## Struktur repo

| Path | Peran |
|---|---|
| `viewer/` | **Situs web yang dipublish** (GitHub Pages). Beranda terintegrasi + semua fitur. |
| `python-sajad/` | Pipeline QAC/data, audit, tes, output `out/final/`, plugin Figma lokal. |
| `situs/` | Sumber konten landing/katalog lama (referensi merge); **bukan sumber deploy**. |
| `web-app/` | Prototipe Flutter Penganalisis Stiker (sebagian). |
| `figma-hosted-draft/` | Draf plugin Figma generatif (perlu sinkron palet v2.4). |
| `docs/` | Spec, narasi, rencana, keputusan, arsip. Lihat [`docs/README.md`](docs/README.md). |
| `.github/workflows/pages.yml` | Deploy `viewer/` ke GitHub Pages. |

## Fitur web (`viewer/`)
- **Beranda terintegrasi** (`index.html`): Peta Kata v2.4, Peta Kata Baru, Latihan, Indeks Referensi, Paket, Kisah, Kontak, Ruang Guru.
- **Peta Kata v2.4** (`peta-v24.html`): 7 dataset, mode Murid/Guru, ID/EN/ع, deep link, cetak, periksa JSON.
- **Latihan** (`latihan.html`): 6 level, XP/streak, localStorage.
- **Indeks Referensi** (`referensi.html`): kosakata/kalimat/pola, penggunaan korpus.
- **Peta Kata Baru** (`peta-baru.html`): prototipe 3 simpul, label jujur.
- **Ruang Guru**: edit kosakata + tambah kalimat, simpan PR via GitHub API (PAT di browser, bukan di repo).

## Jalankan lokal

```powershell
python -m http.server 8123 --directory viewer
# buka http://localhost:8123/
```

## Mode Guru (GitHub PR)
1. Buka beranda, pilih mode **Guru**.
2. Isi Owner/Repo/Branch/Path. Default: `Muhjadkaf/arabicku`, `main`, `viewer/referensi-data.js`.
3. Pakai Fine-grained PAT dengan izin **Contents: Read/Write** dan **Pull requests: Read/Write** untuk repo target.
4. Tes koneksi, edit, lalu Simpan ke GitHub (commit/PR).

## Keputusan F0
Lihat [`docs/decisions/0001-repo-satu.md`](docs/decisions/0001-repo-satu.md).
