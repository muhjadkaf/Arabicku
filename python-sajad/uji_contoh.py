#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Uji: bagian deterministik kerangka harus menghasilkan JSON yang sama persis dengan
contoh pada panduan Revisi 4. Keputusan AI (ind, eng, amil, irab, circle) diambil dari
contoh itu sendiri, jadi yang diuji adalah id, bg, shape, token `ar`, warna, dan border.

Pemakaian: python3 uji_contoh.py PANDUAN.md   (setelah `kerangka --surah 1`)

Keluar dengan pesan jelas dan kode 1 bila panduan/contoh/kerangka tidak ada,
bukan "lolos 0/0".
"""
import json
import re
import subprocess
import sys
import os

if len(sys.argv) < 2:
    sys.exit("Pemakaian: python uji_contoh.py PANDUAN.md   (setelah `alur_qac.py kerangka --surah 1`)")

panduan = sys.argv[1]
if not os.path.isfile(panduan):
    sys.exit(f"Panduan tidak ditemukan: {panduan}")

contoh = []
try:
    with open(panduan, encoding="utf8") as fh:
        for no, baris in enumerate(fh, 1):
            m = re.search(r"`(\{\"id\":.*\})`", baris.strip())
            if m:
                try:
                    contoh.append(json.loads(m.group(1)))
                except json.JSONDecodeError as exc:
                    sys.exit(f"Contoh JSON rusak di {panduan}:{no}: {exc}")
except OSError as exc:
    sys.exit(f"Tidak bisa membaca panduan {panduan}: {exc}")

if not contoh:
    sys.exit(
        f"Tidak ada contoh JSON berbentuk `{{\"id\": ...}}` di {panduan}.\n"
        "Pastikan panduan memuat contoh JSON Revisi 4 pada baris tersendiri; uji dibatalkan (0 contoh)."
    )

kerangka_path = "out/kerangka/S001.json"
if not os.path.isfile(kerangka_path):
    sys.exit(f"Kerangka belum ada: {kerangka_path}. Jalankan dulu: alur_qac.py kerangka --surah 1")

kerangka = {c["id"]: c for c in json.load(open(kerangka_path, encoding="utf8"))["stickers"]}
keputusan = []
for c in contoh:
    if c.get("jenis") == "nomor-ayat":
        continue
    d = {"id": c["id"]}
    for k in ("ind", "eng", "amil", "irab", "circle"):
        if k in c:
            d[k] = c[k]
    keputusan.append(d)
os.makedirs("out/uji", exist_ok=True)
json.dump(keputusan, open("out/uji/keputusan.json", "w", encoding="utf8"), ensure_ascii=False)

subprocess.run([sys.executable, "-I", "alur_qac.py", "gabung", "--surah", "1", "--sebagian",
                "--keputusan", "out/uji/keputusan.json"], check=True, stdout=subprocess.DEVNULL)
final = {c["id"]: c for c in json.load(open("out/final/S001.json", encoding="utf8"))["stickers"]}

gagal = 0
for c in contoh:
    g = final.get(c["id"])
    if g == c:
        print(f"SAMA   {c['id']}")
        continue
    gagal += 1
    print(f"BEDA   {c['id']}")
    if g is None:
        print("   tidak ada di keluaran")
        continue
    for k in sorted(set(c) | set(g)):
        if c.get(k) != g.get(k):
            print(f"   {k}:\n     panduan : {json.dumps(c.get(k), ensure_ascii=False)}\n     keluaran: {json.dumps(g.get(k), ensure_ascii=False)}")
print(f"\n{len(contoh) - gagal}/{len(contoh)} contoh identik")
sys.exit(1 if gagal else 0)
