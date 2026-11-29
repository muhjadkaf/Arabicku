#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Buat draf keputusan otomatis untuk surah dari berkas kerangka alur_qac.py.

Ini BUKAN i'rab ahli: hanya memetakan glos dari JSON yang sudah ada, menurunkan
irab dari tag QAC, dan mengisi amil/circle untuk pola yang jelas. Semua ketidakpastian
ditulis ke `catatan` supaya tampil sebagai "perlu ahli" di viewer.

Pemakaian:
  set TANZIL=...\\tanzil-quran-uthmani.txt   (opsional; memakai berkas lengkap)
  python auto_keputusan.py 14

Tanpa TANZIL, pancarian: %TEMP%\\tanzil-quran-uthmani.txt, lalu berkas lama
hanya untuk surah 14.
"""
import json
import os
import re
import sys
import unicodedata

ROOT = r"C:\Users\semua\Desktop\Lembaga-Lam"
PY = os.path.join(ROOT, "python-sajad")
HOME = os.environ.get("USERPROFILE") or os.environ.get("HOME") or ""
MARK = "\u064B-\u065F\u0670\u06D6-\u06ED"
RE_BERSIH = re.compile(f"[{MARK}\u0640\u200D]")
RE_TANDA = re.compile("^[\u0600-\u0605\u06D6-\u06DC\u06DE-\u06EA\u06E4\u06E7\u06E8\u06EA-\u06ED\u08D3-\u08FF\u06DD\u06E9\u0640]+$")


def bersih(s):
    return RE_BERSIH.sub("", unicodedata.normalize("NFC", str(s or "")))


def baca(path):
    with open(path, encoding="utf-8-sig") as fh:
        return json.load(fh)


def tulis(path, isi):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf8") as fh:
        json.dump(isi, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


def kumpulkan_glos():
    """Glos cadangan dari berkas lama; dipakai hanya bila API kata tak punya isian."""
    glos = {}
    berkas = [
        os.path.join(ROOT, "web-app", "assets", "S001.json"),
        os.path.join(HOME, "Downloads", "stiker-surah-al-baqarah-ayat-1-5.json"),
        os.path.join(PY, "out", "final", "S001.json"),
        os.path.join(PY, "out", "final", "S110.json"),
    ]
    for path in berkas:
        if not os.path.isfile(path):
            continue
        for kartu in baca(path).get("stickers", []):
            ind, eng = kartu.get("ind"), kartu.get("eng")
            if not isinstance(ind, str) or not isinstance(eng, str):
                continue
            kata = "".join(t.get("text", "") for t in (kartu.get("ar") or []) if isinstance(t, dict))
            for kunci in (bersih(kata), bersih(kartu.get("_fitur", {}).get("teks"))):
                if kunci:
                    glos.setdefault(kunci, (ind, eng))
    return glos


def kumpulkan_glos_kata():
    """Cache glos kata-per-kata Quran.com v4: kunci `surah|ayat|position`.

    Dibuat oleh ambil_terjemah_kata.py. Posisi API sejajar dengan nomor kata QAC;
    bila cache belum ada, fungsi mengembalikan dua kamus kosong dan generator
    jatuh ke glos lama (tentu dengan penanda 'perlu ahli').
    """
    hasil = []
    for bahasa in ("id", "en"):
        path = os.path.join(PY, "data", f"terjemah-kata-qurancom-{bahasa}.json")
        hasil.append(baca(path) if os.path.isfile(path) else {})
    return hasil


def glos_kartu(s, a, w, depan, belakang, kamus):
    """Gabung terjemah semua posisi yang tercakup satu kartu.

    `depan` = jumlah partikel yang digabung sebagai awalan; `belakang` = jumlah
    kata yang digabung sebagai akhiran. Terjemah yang persis berulang (umum pada
    glos EN Quran.com, mis. "O you who believe" untuk tiga posisi pertama)
    diruntuhkan jadi satu supaya tidak mengganda.
    """
    if not kamus:
        return ""
    bagian = []
    for p in range(w - depan, w + belakang + 1):
        teks = str(kamus.get(f"{s}|{a}|{p}", "") or "").strip()
        if teks and (not bagian or bagian[-1] != teks):
            bagian.append(teks)
    return " ".join(bagian)


def kumpulkan_koreksi():
    """Koreksi agen untuk terjemah kartu hasil gabungan (kata depan/negasi/dhamir).

    Berkas ini hasil audit multi-agen, bukan i'rab ahli; tetap mengikuti alur
    dan dicatat sebagai perlu-tinjau pada kartu bersangkutan.
    """
    path = os.path.join(PY, "data", "terjemah-kata-koreksi-agen.json")
    return baca(path) if os.path.isfile(path) else {}


def baca_tanzil(path):
    """Teks Tanzil lengkap: kunci (surah, ayat); baris `#` dilewati."""
    ayat = {}
    if not os.path.isfile(path):
        return ayat
    with open(path, encoding="utf-8-sig") as fh:
        for baris in fh:
            baris = baris.strip()
            if not baris or baris.startswith("#"):
                continue
            p = baris.split("|", 2)
            if len(p) == 3 and p[0].isdigit() and p[1].isdigit():
                # Tanda waqaf/sajdah/hizb bukan kata (samakan dengan alur_qac.py).
                ayat[(int(p[0]), int(p[1]))] = [x for x in p[2].split() if not RE_TANDA.match(x)]
    return ayat


def jalur_tanzil(s):
    """Berkas Tanzil penuh lebih diutamakan; fallback lama hanya untuk S014."""
    kandidat = [
        os.environ.get("TANZIL", ""),
        os.path.join(os.environ.get("TEMP", ""), "tanzil-quran-uthmani.txt"),
    ]
    if s == 14:
        kandidat.append(os.path.join(os.environ.get("TEMP", ""), "tanzil14-quran-uthmani.txt"))
    for path in kandidat:
        if path and os.path.isfile(path):
            return path
    return ""


def irab_dari(fitur):
    status, pos = fitur.get("status"), fitur.get("pos")
    tag = set(fitur.get("tag") or [])
    if pos == "V":
        return {
            "amr": "fi'il amr: perintah",
            "majzum": "majzum: fi'il mudhari'",
            "manshub": "manshub: fi'il mudhari'",
            "marfu": "marfu': fi'il mudhari'",
        }.get(status, "fi'il madhi")
    peran = ("dhamir" if "PRON" in tag else
             "isyarah" if "DEM" in tag else
             "maushul" if "REL" in tag else
             "nama diri" if "PN" in tag else "isim")
    if "INL" in tag:
        return "huruf muqaththa'ah: mabni"
    if pos == "P":
        return "huruf: mabni"
    if status == "marfu":
        return "marfu': " + peran
    if status == "manshub":
        return "manshub: " + peran
    if status == "majrur":
        return "majrur: " + peran
    return "mabni: " + peran


def utama(argv):
    if len(argv) != 2 or not argv[1].isdigit():
        sys.exit("Pemakaian: python auto_keputusan.py <nomor surah>")
    s = int(argv[1])
    kerangka = os.path.join(PY, "out", "kerangka", f"S{s:03d}.json")
    if not os.path.isfile(kerangka):
        sys.exit(f"Kerangka tidak ada: {kerangka}. Jalankan alur_qac.py kerangka --surah {s}")
    kartu = baca(kerangka)["stickers"]
    kata = [c for c in kartu if c.get("kata")]
    # Jumlah kata QAC per ayat diambil dari nomor kata terbesar, bukan jumlah
    # kartu: v2.4 menggabungkan beberapa kata jadi satu kartu.
    jml_qac = {}
    for c in kata:
        jml_qac[c["ayat"]] = max(jml_qac.get(c["ayat"], 0), c["kata"])
    glos = kumpulkan_glos()
    glos_id, glos_en = kumpulkan_glos_kata()
    koreksi = kumpulkan_koreksi()
    tanzil = baca_tanzil(jalur_tanzil(s))

    keputusan = {}
    for c in kata:
        keputusan[c["id"]] = {
            "id": c["id"], "ind": "", "eng": "", "amil": None,
            "irab": "", "circle": None, "circles": [], "catatan": "",
        }

    for i, c in enumerate(kata):
        cid = c["id"]
        f = c["_fitur"]
        kunci = bersih(f.get("teks"))
        lemma = bersih(f.get("lemma"))
        g = glos.get(kunci) or glos.get(lemma)
        catatan = []
        # Terjemah lama S001/S002 sudah ditanam di kerangka lewat --dasar dan
        # diprioritaskan. Yang kosong diisi dari glos kata-per-kata Quran.com
        # untuk seluruh posisi yang tercakup kartu ini.
        ind = c.get("ind") if isinstance(c.get("ind"), str) and c.get("ind").strip() else ""
        eng = c.get("eng") if isinstance(c.get("eng"), str) and c.get("eng").strip() else ""
        cakup_depan = len(f.get("prefiks_gabung") or [])
        cakup_belakang = len(f.get("gabung_belakang") or [])
        if not ind:
            ind = glos_kartu(s, c["ayat"], c["kata"], cakup_depan, cakup_belakang, glos_id)
        if not eng:
            eng = glos_kartu(s, c["ayat"], c["kata"], cakup_depan, cakup_belakang, glos_en)
        if g:
            if not ind:
                ind = g[0]
            if not eng:
                eng = g[1]
        if not ind:
            ind = lemma or kunci
            catatan.append("glos otomatis: cek terjemah (Indonesia)")
        if not eng:
            eng = lemma or kunci
            catatan.append("glos otomatis: cek terjemah (Inggris)")
        koreksi_id = koreksi.get(cid) or {}
        if str(koreksi_id.get("ind", "") or "").strip():
            ind = str(koreksi_id["ind"]).strip()
        if str(koreksi_id.get("eng", "") or "").strip():
            eng = str(koreksi_id["eng"]).strip()
        irab = irab_dari(f)
        amil = None
        circle = None
        status = f.get("status")
        segmen = f.get("segmen") or []
        pref = [x for x in segmen if "PREF" in x.get("tag", [])]
        gabung = (f.get("prefiks_gabung") or []) + (f.get("gabung_belakang") or [])
        token_awal = (c.get("ar") or [{}])[0]
        ada_pill_amil = any(t.get("type") == "pill" and t.get("fill") in ("kuning", "hijau", "merah")
                            for t in (c.get("ar") or []))
        awalan_amil = bool(pref or gabung) and ada_pill_amil

        antes = kata[i - 1] if i > 0 and kata[i - 1]["ayat"] == c["ayat"] else None
        if awalan_amil:
            amil = cid                       # awalan di kata ini sendiri
        elif antes:
            fa = antes["_fitur"]
            antes_token = antes.get("ar") or []
            antes_pill = bool(antes_token) and all(t.get("type") == "pill" for t in antes_token)
            antes_jar = antes_pill and any(t.get("fill") == "kuning" for t in antes_token)
            antes_verb = fa.get("pos") == "V"
            if antes_jar and status == "majrur":
                amil = antes["id"]
            elif antes_verb and status in ("manshub", "majzum"):
                amil = antes["id"]
                warna = "hijau" if status == "manshub" else "merah"
                daftar = keputusan[antes["id"]].setdefault("circles", [])
                if warna not in daftar:
                    daftar.append(warna)   # fi'il boleh hijau + merah sekaligus
            elif antes_verb and status == "marfu":
                amil = "maknawi:fa'il"
            elif pref and token_awal.get("fill") == "putih":
                amil = antes["id"]           # kata pengikut (waw/fa 'athaf)
                catatan.append("pengikut: cek amil yang diikuti")
        # Partikel yang digabung sebagai awalan tetap memberi pengaruh pada
        # kartu yang ditempelinya. Contoh: إِنْ + تَنصُرُوا۟ (majzum) membawa
        # merah, sedangkan fi'il itu sendiri memberi hijau kepada ٱللَّهَ.
        # Kedua warna harus muncul berdampingan pada satu kartu.
        awalan_gabung = (f.get("prefiks_gabung") or [])
        if awalan_gabung:
            warna_awalan = {
                "majrur": "kuning",   # jar mandiri yang tergabung
                "manshub": "hijau",   # إِنَّ/أَنَّ dll.
                "majzum": "merah",    # إِنْ/لَمْ/لَنْ/لَا dll.
            }.get(status)
            if warna_awalan:
                daftar = keputusan[cid].setdefault("circles", [])
                if warna_awalan not in daftar:
                    daftar.append(warna_awalan)
        if status == "mabni" and "INL" not in f.get("tag", []):
            catatan.append("i'rab mabni: cek mahall")
        for r in c.get("_ragu", []):
            catatan.append(str(r.get("alasan", "")))

        tz = tanzil.get((s, c["ayat"]))
        if tz is None or len(tz) != jml_qac.get(c["ayat"]):
            catatan.append("jumlah kata beda dengan Tanzil: cek teks")
        elif 1 <= c["kata"] <= len(tz):
            teks_qac = f.get("teks", "")
            if unicodedata.normalize("NFC", teks_qac.replace("\u0640", "")) != unicodedata.normalize("NFC", tz[c["kata"] - 1].replace("\u0640", "")):
                catatan.append("tanda/harakat beda dengan Tanzil: cek naskah")

        unik = list(dict.fromkeys(x for x in catatan if x))
        d = keputusan[cid]
        d.update({
            "ind": ind, "eng": eng, "amil": amil, "irab": irab,
            "catatan": "; ".join(unik), "needs_review": bool(unik),
        })

    # `circle` tetap diisi (kompatibel dengan berkas lama); `circles` membawa
    # semua pengaruh hijau/merah/kuning pada amil yang sama, diurutkan menurut
    # prioritas hijau > merah > kuning.
    prioritas = {w: i for i, w in enumerate(("hijau", "merah", "kuning"))}
    for d in keputusan.values():
        d["circles"] = sorted(set(d["circles"]), key=lambda w: prioritas.get(w, 99))
        d["circle"] = d["circles"][0] if d["circles"] else None
    out = os.path.join(PY, "out", "keputusan", f"S{s:03d}.json")
    tulis(out, [keputusan[c["id"]] for c in kata])
    review = sum(1 for d in keputusan.values() if d["needs_review"])
    print(f"S{s:03d}: {len(kata)} keputusan -> {os.path.relpath(out, PY)} ({review} perlu ahli)")
    return 0


if __name__ == "__main__":
    sys.exit(utama(sys.argv))
