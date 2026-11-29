#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Buat data/dasar-lama.json dari terjemah S001/S002 yang sudah ada.

Kunci utama memakai konteks `surah|ayat|kata` supaya terjemah yang berbeda
pada kata yang sama tidak saling menimpa. Kunci teks QAC persis ditambahkan
hanya bila tidak bentrok, sebagai fallback untuk kata lain.

Jalankan dari folder python-sajad:
  python buat_dasar_lama.py
"""
import json
import os
import sys
import types

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alur_qac as a

ROOT = r"C:\Users\semua\Desktop\Lembaga-Lam"
HOME = os.environ.get("USERPROFILE") or os.environ.get("HOME") or ""
SUMBER = [
    (1, os.path.join(ROOT, "web-app", "assets", "S001.json")),
    (2, os.path.join(HOME, "Downloads", "stiker-surah-al-baqarah-ayat-1-5.json")),
]
KELUAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "dasar-lama.json")


def utama():
    kata = a.muat_data(types.SimpleNamespace(data=os.path.join(
        os.path.dirname(os.path.abspath(__file__)), "data")))
    dasar, teks_pertama = {}, {}
    for s, path in SUMBER:
        with open(path, encoding="utf-8-sig") as fh:
            kartu = json.load(fh).get("stickers", [])
        untuk_surah = 0
        for c in kartu:
            if not c.get("kata"):
                continue
            kunci = (s, c["ayat"], c["kata"])
            if kunci not in kata:
                continue
            teks = a.Kata(kunci, kata[kunci]).teks
            nilai = {"ind": c.get("ind", ""), "eng": c.get("eng", "")}
            dasar[f"{s}|{c['ayat']}|{c['kata']}"] = nilai
            if teks in teks_pertama and teks_pertama[teks] != nilai:
                continue  # bentrok: kunci konteks tetap dipakai
            teks_pertama[teks] = nilai
            dasar[teks] = nilai
            untuk_surah += 1
        print(f"S{s:03d}: {untuk_surah} kata dari {os.path.basename(path)}")
    os.makedirs(os.path.dirname(KELUAR), exist_ok=True)
    with open(KELUAR, "w", encoding="utf8") as fh:
        json.dump(dasar, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print(f"Ditulis: {KELUAR} ({len(dasar)} kunci)")
    return 0


if __name__ == "__main__":
    sys.exit(utama())
