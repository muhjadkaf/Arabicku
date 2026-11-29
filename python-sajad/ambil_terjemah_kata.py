#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Ambil glos kata-per-kata Quran.com v4 untuk surah tertentu.

Hasil disimpan sebagai cache lokal supaya regenerasi tidak bergantung jaringan:
  data/terjemah-kata-qurancom-id.json   kunci "surah|ayat|position" -> teks ID
  data/terjemah-kata-qurancom-en.json   kunci "surah|ayat|position" -> teks EN
  data/terjemah-kata-sumber.json        URL, tanggal, atribusi, lisensi

Catatan sumber:
  - Endpoint: https://api.quran.com/api/v4/verses/by_chapter/<surah>
    ?words=true&language=<id|en>&translations=33,131&per_page=50&page=<n>
  - Hanya token `char_type_name == "word"` yang dipakai; token `end` (mis. `(7)`)
    bukan kata dan dibuang.
  - `position` API sejajar dengan nomor kata QAC (`kata` pada kerangka).
  - Teks Arab API memakai codepoint presentasi Quran.com, JADI TIDAK dipakai
    untuk naskah; naskah tetap Tanzil Uthmani dari QAC.
  - Sebelum dipublikasikan ulang, periksa ketentuan lisensi Quran.com API.
"""
import argparse
import datetime
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

PY = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(PY, "data")
BASE = "https://api.quran.com/api/v4/verses/by_chapter"
UA = "Mozilla/5.0 (compatible; RumahLamSticker/2.4; +https://lam.lokal.or.id)"
PER_HALAMAN = 50


def baca(path):
    if not os.path.isfile(path):
        return {}
    with open(path, encoding="utf-8-sig") as fh:
        return json.load(fh)


def tulis(path, isi):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf8") as fh:
        json.dump(isi, fh, ensure_ascii=False, indent=1, sort_keys=True)
        fh.write("\n")


def ambil(surah, bahasa):
    hasil, halaman = {}, 1
    while True:
        qs = urllib.parse.urlencode({
            "words": "true", "language": bahasa, "translations": "33,131",
            "per_page": PER_HALAMAN, "page": halaman,
        })
        url = f"{BASE}/{surah}?{qs}"
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        for percobaan in range(4):
            try:
                with urllib.request.urlopen(req, timeout=90) as resp:
                    isi = json.load(resp)
                break
            except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
                if percobaan == 3:
                    sys.exit(f"Gagal mengambil {url}: {exc}")
                time.sleep(1 + percobaan)
        ayat = isi.get("verses") or []
        if not ayat:
            break
        for v in ayat:
            key = v.get("verse_key", "")
            if ":" not in key:
                continue
            _, no_ayat = key.split(":", 1)
            if not no_ayat.isdigit():
                continue
            for w in v.get("words") or []:
                if w.get("char_type_name") != "word":
                    continue
                pos = w.get("position")
                tr = (w.get("translation") or {}).get("text")
                if not isinstance(pos, int) or not isinstance(tr, str) or not tr.strip():
                    continue
                hasil[f"{surah}|{int(no_ayat)}|{pos}"] = tr.strip()
        if len(ayat) < PER_HALAMAN:
            break
        halaman += 1
    return hasil, halaman


def utama(argv):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--surah", nargs="+", default=["1", "2", "10", "12", "14", "47"])
    a = ap.parse_args(argv)
    surah = []
    for x in a.surah:
        if not str(x).isdigit() or not 1 <= int(x) <= 114:
            sys.exit(f"Nomor surah tidak sah: {x!r}")
        surah.append(int(x))
    sumber = baca(os.path.join(DATA, "terjemah-kata-sumber.json"))
    for bahasa in ("id", "en"):
        path = os.path.join(DATA, f"terjemah-kata-qurancom-{bahasa}.json")
        lama = baca(path)
        for s in surah:
            baru, halaman = ambil(s, bahasa)
            lama.update(baru)
            awal = sum(1 for k in baru if k.startswith(f"{s}|"))
            print(f"{bahasa} S{s:03d}: {awal} glos dari {halaman} halaman")
        tulis(path, lama)
        sumber[path] = {
            "bahasa": bahasa,
            "endpoint": BASE + "/<surah>",
            "parameter": "words=true&language=" + bahasa + "&translations=33,131&per_page=50&page=<n>",
            "surah": sorted(set(surah)),
            "entri": len(lama),
            "diambil": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
            "atribusi": "Quran.com API v4, glos kata-per-kata (word translations)",
            "lisensi": "Periksa ketentuan Quran.com sebelum redistribute; cache ini untuk pipeline internal.",
        }
    tulis(os.path.join(DATA, "terjemah-kata-sumber.json"), sumber)
    return 0


if __name__ == "__main__":
    sys.exit(utama(sys.argv[1:]))
