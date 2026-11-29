#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bangun dataset kartu untuk Khutbah Sayyidah Fatimah dari teks Arab sumber.

Alur:
  python buat_ceramah.py siap
      -> data/ceramah-fatimah-tokens.json (paragraf + nomor kata, untuk agen)
  (agen menerjemahkan tiap kata dan tiap paragraf ke berkas
   data/ceramah-fatimah-agent-N.json)
  python buat_ceramah.py gabung
      -> out/final/F001.json (dataset viewer, kartu kata + marker paragraf)

Teks Arab tidak diubah; pemecahan hanya pada spasi dan tanda titik paragraf.
Terjemah adalah draf multi-agen dan wajib ditinjau ahli.
"""
import argparse
import json
import os
import re
import sys
import unicodedata

# Pakai pembangun token/pill yang SAMA dengan alur Al-Qur'an (v2.4), bukan
# salinan: ZWJ, pembawa harakat, dan warna pill mengikuti aturan umum.
import alur_qac as qac

PY = os.path.dirname(os.path.abspath(__file__))
SUMBER = os.path.join(PY, "data", "ceramah-fatimah.txt")
TOKENS = os.path.join(PY, "data", "ceramah-fatimah-tokens.json")
TUJUAN = os.path.join(PY, "out", "final", "F001.json")
RE_BERSIH = re.compile(r"^[\s.,،؛:؟!()\[\]()]+|[\s.,،؛:؟!()\[\]()]+$")
MARK = "\u064B-\u065F\u0670\u06D6-\u06ED"
RE_MARK_AWAL = re.compile(f"^[{MARK}]")


def baca(path):
    with open(path, encoding="utf-8-sig") as fh:
        return json.load(fh)


def tulis(path, isi):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf8") as fh:
        json.dump(isi, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


# Referensi standar: kosakata + kalimat yang sudah disetujui. Dipakai bukan
# sekadar dokumentasi, tetapi sebagai pembanding otomatis tiap regenerasi.
REF_PATH = os.path.join(PY, "data", "referensi-standar.json")
REF_STANDAR = baca(REF_PATH) if os.path.isfile(REF_PATH) else {}
_REF_PARTIKEL = REF_STANDAR.get("partikel") or {}
REF_JENIS = {k: str((v or {}).get("fill") or "")
             for k, v in (_REF_PARTIKEL.get("jenis") or {}).items()}
REF_TOKEN = _REF_PARTIKEL.get("khusus") or {}


def ref_fill(jenis, cadangan):
    return REF_JENIS.get(jenis, cadangan)


def ref_token_fill(kunci, cadangan):
    return str((REF_TOKEN.get(kunci) or {}).get("fill") or cadangan)


def kunci_kata(teks):
    return RE_BERSIH.sub("", unicodedata.normalize("NFC", teks or ""))


def paragraf_dari_teks(mentah):
    teks = unicodedata.normalize("NFC", mentah).strip()
    if not teks:
        return []
    # Titik diikuti spasi = batas paragraf; titik tetap melekat pada paragraf.
    bagian = re.split(r"(?<=\.)\s+", teks)
    return [b.strip() for b in bagian if b.strip()]


def siap():
    with open(SUMBER, encoding="utf-8-sig") as fh:
        mentah = fh.read()
    paras = paragraf_dari_teks(mentah)
    keluar, p = [], 0
    for nomor, teks in enumerate(paras, 1):
        kata = []
        for w, token in enumerate(teks.split(), 1):
            p += 1
            kata.append({
                "w": w, "p": p, "teks": token, "kunci": kunci_kata(token),
                "kunci_agen": f"{nomor}|{w}",
            })
        keluar.append({"nomor": nomor, "teks": teks, "kata": kata})
    tulis(TOKENS, {
        "sumber": "data/ceramah-fatimah.txt",
        "nama": "Khutbah Sayyidah Fatimah (Fathimiyah)",
        "catatan": "Teks Arab sumber dipertahankan persis; terjemah draf multi-agen, perlu ahli.",
        "paragraf": keluar,
        "jumlah_kata": p,
    })
    print(f"{len(keluar)} paragraf, {p} kata -> {os.path.relpath(TOKENS, PY)}")
    for x in keluar:
        print(f"  paragraf {x['nomor']}: {len(x['kata'])} kata")
    return 0


def arab_indic(n):
    return str(n).translate(str.maketrans("0123456789", "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669"))


def valid_teks(x):
    return isinstance(x, str) and bool(x.strip())


# -------------------------------------------------- aturan v2.4 (umum, bukan patch)
# Jenis kata dari anotasi agen -> bentuk/latar/warna font. Sama dengan kode yang
# dipakai alur_qac.py untuk Al-Qur'an; huruf mewarisi latar dari kata berikutnya.
JENIS_OVAL = {"dhamir", "isyarah", "mawshul"}
JENIS_BG = {"fi'il madhi": "abu", "fi'il mudhari": "ungu", "fi'il amr": "ungu"}
WARNA_HURUF = {
    "huruf jar": "kuning", "huruf nashab": "hijau", "huruf jazm": "merah",
    "huruf nafi": "merah",
}
PRIORITAS_CIRCLE = ("hijau", "merah", "kuning")
AWALAN_IRAB = ("marfu'", "manshub", "majrur", "majzum", "mabni", "fi'il madhi", "fi'il amr")
# Aturan umum v2.4: kata pengikut murni tidak boleh bercircle. Bila ia juga
# menguasai kata lain (menghasilkan circle), irab-nya wajib menyebut peran itu.
PENGIKUT = re.compile(r"ma'thuf|pengikut|na't|badal|taukid", re.I)
PENJUSTIFIKASI = re.compile(r"mudhaf|amil", re.I)


def bentuk_dari(jenis):
    if str(jenis).startswith("huruf") or jenis in JENIS_OVAL:
        return "oval"
    if jenis == "Allah":
        return "daun"
    return "kotak"


def latar_dari(jenis):
    return JENIS_BG.get(jenis, "coklat")


def warna_dari(jenis, irab):
    if jenis in WARNA_HURUF:
        return WARNA_HURUF[jenis]
    irab = str(irab or "")
    if "mudhari" in irab.lower():          # tidak dipakai agen, jaga-jaga
        irab = "marfu'"
    if "manshub" in irab:
        return "hijau"
    if "majrur" in irab:
        return "kuning"
    if "majzum" in irab or "amr" in irab:
        return "merah"
    return "hitam"


def circle_dari_irab(irab):
    irab = str(irab or "")
    if "majrur" in irab:
        return "kuning"
    if "manshub" in irab:
        return "hijau"
    if "majzum" in irab:
        return "merah"
    return None


def kumpulkan_semantik():
    """Anotasi nahwu multi-agen: kunci `paragraf|kata` -> jenis/irab/amil/peran."""
    hasil = {}
    folder = os.path.join(PY, "data")
    for fn in sorted(os.listdir(folder)):
        if not re.fullmatch(r"ceramah-fatimah-semantik-agent-\d+\.json", fn):
            continue
        hasil.update(baca(os.path.join(folder, fn)).get("semantik") or {})
    return hasil


# --------------------------------------------- token/pill v2.4 untuk non-Qur'an
# Teks khutbah tidak punya tag QAC, jadi pemecahan clitic memakai pola Arab umum
# + anotasi agen. Penyambung (ZWJ), pembawa harakat, dan enum warna tetap memakai
# fungsi alur_qac.py yang sama dengan enam surah.
ISI_PARTIKEL = {
    "huruf jar": ref_fill("huruf jar", "kuning"),
    "huruf nashab": ref_fill("huruf nashab", "hijau"),
    "huruf jazm": ref_fill("huruf jazm", "merah"),
    # `لا`/`إلاّ` adalah partikel mandiri non-amil: pill PUTIH, bukan merah.
    # Merah dipakai hanya untuk jazm/amr (lihat referensi standar).
    "huruf nafi": ref_fill("huruf nafi", "putih"),
    "huruf athaf": ref_fill("huruf athaf", "putih"),
    "huruf istifham": ref_fill("huruf istifham", "putih"),
    "huruf taukid": ref_fill("huruf taukid", "hijau"),
}
RE_TANDA_AKHIR = re.compile(r"([.,،؛:؟!]+)$")
RE_AWAL_WA = re.compile(rf"^(وَ)([{qac.MARK}]*)(.+)$", re.S)
RE_AWAL_FA = re.compile(rf"^(فَ)([{qac.MARK}]*)(.+)$", re.S)
RE_AWAL_JAR = re.compile(rf"^([بلك])([{qac.MARK}]*)(.+)$", re.S)
RE_AWAL_AL = re.compile(rf"^(ال)([{qac.MARK}]*)(.+)$", re.S)
SETELAH_FA = set("أينتبلكموجسشزصضطحهدذر")

_DHAMIR = (
    "هُۥ", "هُمْ", "كُمْ", "تُمْ", "تُمُ", "نَا", "وا۟", "هُم", "كُم",
    "هُ", "هِ", "ها", "كَ", "نا", "نى", "نِي", "تَ", "تْ", "نْ", "وا",
)
_PILIH_DHAMIR = "|".join(re.escape(x) for x in _DHAMIR)
RE_DHAMIR_PENUH = re.compile(rf"^({_PILIH_DHAMIR})([{qac.MARK}]*)$", re.S)
RE_DHAMIR_AKHIR = re.compile(rf"^(.+?)({_PILIH_DHAMIR})([{qac.MARK}]*)$", re.S)

# Kata partikel utuh (diurutkan dari yang paling panjang). Cocok untuk khutbah
# yang memakai partikel lepas seperti مِنْ/عَنِ/عَلَى/ثُمَّ/أَنْ/لَا.
PARTIKEL = (
    (re.compile(rf"^عَلَي[{qac.MARK}]*"), ref_token_fill("على", "kuning")),
    (re.compile(rf"^عَلَى?[{qac.MARK}]*|^على[{qac.MARK}]*"), ref_token_fill("على", "kuning")),
    (re.compile(rf"^إِلَى?[{qac.MARK}]*|^إلى[{qac.MARK}]*"), ref_token_fill("إلى", "kuning")),
    (re.compile(rf"^إِلّا[{qac.MARK}]*|^إلا[{qac.MARK}]*"), ref_token_fill("إلا", "putih")),
    (re.compile(rf"^مِن[{qac.MARK}]*"), ref_token_fill("من", "kuning")),
    (re.compile(rf"^عَن[{qac.MARK}]*"), ref_token_fill("عن", "kuning")),
    (re.compile(rf"^فِي?[{qac.MARK}]*|^في[{qac.MARK}]*"), ref_token_fill("في", "kuning")),
    (re.compile(rf"^أَنّ?[{qac.MARK}]*|^أنّ?[{qac.MARK}]*"), ref_token_fill("أن", "hijau")),
    (re.compile(rf"^إِنّ[{qac.MARK}]*"), ref_token_fill("إن", "hijau")),
    (re.compile(rf"^ثُمّ[{qac.MARK}]*"), ref_token_fill("ثم", "putih")),
    (re.compile(rf"^لا[{qac.MARK}]*"), ref_token_fill("لا", "putih")),
    (re.compile(rf"^قَد[{qac.MARK}]*|^لَم[{qac.MARK}]*|^لَن[{qac.MARK}]*"),
     ref_token_fill("قد", "merah")),
)


def ada_jar(sm, sisa=None):
    """Awalan jar hanya bila jenisnya jar/isim majrur, bukan partikel nafi.

    `لا النافية للجنس` sering berperan "nafi terhadap frase jar"; kata "jar"
    pada anotasi itu TIDAK boleh memecah `لا` menjadi `لـ` + `ا`.
    """
    jenis = str(sm.get("jenis") or "")
    if jenis.startswith("huruf jar"):
        return True
    if jenis.startswith(("huruf nafi", "huruf istithna", "huruf athaf",
                         "huruf nashab", "huruf jazm", "huruf istifham",
                         "huruf taukid")):
        return False
    if sisa and re.match(rf"^(?:إ?لّا|لا)[{qac.MARK}]*$", sisa):
        return False
    kalimat = f"{sm.get('peran') or ''} {sm.get('irab') or ''}".lower()
    return any(k in kalimat for k in ("jar", "jarr", "مجرور", "جارة", "majrur bi", "bi-lām", "bi-bā'"))


def warna_dhamir(sm, warna):
    peran = str(sm.get("peran") or "").lower()
    irab = str(sm.get("irab") or "").lower()
    jenis = str(sm.get("jenis") or "")
    if "mudhaf" in peran or "mudhaf" in irab or "majrur" in irab:
        return "kuning"
    if any(k in peran for k in ("maf'ul", "objek", "مفعول")):
        return "hijau"
    if jenis.startswith("fi'il"):
        return "hitam"
    return warna or "hitam"


def bangun_ar(teks, sm, warna):
    """Token Arab dengan pill mengikuti aturan v2.4 (sama seperti alur_qac)."""
    m = RE_TANDA_AKHIR.search(teks)
    tanda = m.group(1) if m else ""
    sisa = teks[:m.start()] if m else teks
    jenis = str(sm.get("jenis") or "isim")
    toks, belakang = [], []

    def tambah(text, tipe="text", fill=None, coklat=False, font=None, target=None):
        d = {"text": text, "type": tipe}
        if fill:
            d["fill"] = fill
        if coklat:
            d["border"] = "putih"
        if font:
            d["color"] = font
        (target if target is not None else toks).append(d)

    def dhamir(teks_sisa):
        if not teks_sisa:
            return ""
        if RE_DHAMIR_PENUH.match(teks_sisa):
            tambah(teks_sisa, "pill", "coklat", True, warna_dhamir(sm, warna), belakang)
            return ""
        m = RE_DHAMIR_AKHIR.match(teks_sisa)
        if m and len(qac.strip(m.group(1))) >= 2:
            tambah(m.group(2) + m.group(3), "pill", "coklat", True,
                   warna_dhamir(sm, warna), belakang)
            return m.group(1)
        return teks_sisa

    # 1. waw/fa' athaf melekat (bukan akar kata: fa' di fā'idah tidak dipecah).
    m = RE_AWAL_WA.match(sisa)
    if m:
        tambah(m.group(1) + m.group(2), "pill", "putih")
        sisa = m.group(3)
    else:
        m = RE_AWAL_FA.match(sisa)
        if m and qac.strip(m.group(3))[:1] in SETELAH_FA:
            tambah(m.group(1) + m.group(2), "pill", "putih")
            sisa = m.group(3)

    # 2. awalan jar melekat (بِ/لِ/كِ/مِ).
    if ada_jar(sm, sisa):
        m = RE_AWAL_JAR.match(sisa)
        if m:
            tambah(m.group(1) + m.group(2), "pill", "kuning")
            sisa = m.group(3)

    # 3. huruf berdiri sendiri / partikel.
    if jenis.startswith("huruf"):
        for rx, fill in PARTIKEL:
            m = rx.match(sisa)
            if m:
                tambah(m.group(0), "pill", fill)
                sisa = sisa[m.end():]
                break

    # 4. alif-lam ma'rifah.
    m = RE_AWAL_AL.match(sisa)
    if m:
        tambah(m.group(1) + m.group(2), "pill", "putih")
        sisa = m.group(3)

    # 5. huruf mudāra‘ah pada fi'il mudhari'.
    if jenis == "fi'il mudhari" or "mudhari" in str(sm.get("irab") or "").lower():
        pecah = qac.pecah_mudhoroah(sisa)
        if pecah:
            tambah(pecah[0], "pill", "coklat", True, warna)
            sisa = pecah[1]

    # 6. dhamir muttashil.
    sisa = dhamir(sisa)

    # 7. akhiran jamak salim / mutsanna.
    if sisa and not belakang and not jenis.startswith("fi'il"):
        for rx in (qac.RE_JAMAK, qac.RE_MUTSANNA):
            m = rx.match(sisa)
            if m and len(qac.strip(m.group(1))) >= 2:
                tambah(m.group(2), "pill", "coklat", True, warna, belakang)
                sisa = m.group(1)
                break

    # 8. sisa batang kata, lalu akhiran (dhamir/jamak) di belakangnya.
    if sisa:
        if jenis.startswith("huruf") and not toks:
            tambah(sisa, "pill", ISI_PARTIKEL.get(jenis, "putih"))
        else:
            tambah(sisa, "text", None, False, warna)
    toks.extend(belakang)
    if tanda:
        toks[-1]["text"] += tanda
    return qac.sambung(toks)


def _rangkai_peta(peta, cid):
    """Ikuti rantai penggabungan A→B→C sampai kartu tujuan akhir."""
    dilihat = set()
    while cid in peta and cid not in dilihat:
        dilihat.add(cid)
        cid = peta[cid]
    return cid


def gabung_partikel_mandiri(kartu, urut_paragraf, id_by_key):
    """Kartu yang seluruh tokennya pill wajib melebur ke kata yang dikuasainya.

    Ini aturan umum yang sama dengan surah (#16): amil mabni tidak punya kartu
    berdiri sendiri. Target dicari maju sampai kata berisi `text`; semua
    partikel sebelum target digabung SEKALIGUS dan tetap berurutan sesuai teks
    (`أنْ | لا | إِلَهَ` → satu kartu dengan urutan itu, bukan tertukar).
    """
    indeks = {c["id"]: c for c in kartu if "kata" in c}
    peta, terserap = {}, set()

    for urut in urut_paragraf:
        berikut, target = None, {}
        for cid in reversed(urut):
            if all(t.get("type") == "pill" for t in indeks[cid]["ar"]):
                target[cid] = berikut
            else:
                berikut = cid

        # Kelompokkan per target, tetapi pertahankan urutan sumber (kanan→kiri).
        kelompok = {}
        for cid in urut:
            if cid in target:
                kelompok.setdefault(target[cid], []).append(cid)

        for tujuan, daftar in kelompok.items():
            dst = indeks[tujuan]
            depan, tanpa_baru, prefiks = [], [], []
            ind_depan, eng_depan, catatan = [], [], []

            for cid in daftar:
                src = indeks[cid]
                awal = [dict(t) for t in src["ar"]]
                if awal and awal[-1]["text"].endswith(qac.ZWJ):
                    awal[-1]["text"] = awal[-1]["text"][:-1]

                tanpa_baru += [int(n) + len(depan)
                               for n in ((src.get("_fitur") or {}).get("tanpa_sambung") or [])]
                tanpa_baru.append(len(depan) + len(awal) - 1)
                depan.extend(awal)
                prefiks.append(src["kata"])
                if src.get("ind"):
                    ind_depan.append(src["ind"].strip())
                if src.get("eng"):
                    eng_depan.append(src["eng"].strip())
                teks = "".join(t["text"] for t in awal).replace(qac.ZWJ, "")
                catatan.append(f"{teks} (kata {src['kata']})")
                peta[cid] = tujuan
                terserap.add(cid)

            fitur = dst.setdefault("_fitur", {})
            lama = [int(n) + len(depan) for n in (fitur.get("tanpa_sambung") or [])]
            fitur["tanpa_sambung"] = sorted(set(lama + tanpa_baru))
            fitur["prefiks_gabung"] = sorted(set(
                list(fitur.get("prefiks_gabung") or []) + prefiks
            ))

            dst["ar"] = depan + dst["ar"]
            dst["ind"] = " ".join(ind_depan + [dst.get("ind", "")]).strip()
            dst["eng"] = " ".join(eng_depan + [dst.get("eng", "")]).strip()
            dst["catatan"] = (
                (dst.get("catatan") or "") + "; menggabungkan " + ", ".join(catatan)
            ).strip("; ")
            dst["needs_review"] = True

    # Rujukan amil yang menunjuk kartu yang melebur ikut dialihkan ke target.
    for c in kartu:
        if "kata" not in c:
            continue
        amil = c.get("amil")
        if isinstance(amil, str) and amil in peta:
            c["amil"] = _rangkai_peta(peta, amil)

    kartu[:] = [c for c in kartu if c["id"] not in terserap]
    return kartu


def dasar_token(teks):
    """Token tanpa harakat/ZWJ/tatweel untuk dibandingkan dengan referensi."""
    return qac.strip(teks)


def periksa_referensi(kartu):
    """Bandingkan hasil dengan kosakata + kalimat standar yang sudah disetujui."""
    if not REF_STANDAR:
        return ["referensi standar tidak ditemukan: " + REF_PATH]
    masalah = []
    contoh = {int(x["paragraf"]): x
              for x in (REF_STANDAR.get("kalimat") or [])
              if x.get("status") == "disetujui"}
    urut_kartu = sorted([c for c in kartu if "kata" in c],
                        key=lambda c: (c.get("ayat", 0), c.get("kata", 0)))

    for c in urut_kartu:
        ar = c.get("ar") or []
        if ar and all(t.get("type") == "pill" for t in ar):
            masalah.append(f"{c['id']}: kartu seluruh pill masih berdiri sendiri")
        dasar = [dasar_token(t.get("text", "")) for t in ar]
        for i, d in enumerate(dasar):
            spes = REF_TOKEN.get(d) or {}
            if not spes.get("type"):
                continue
            t = ar[i]
            if t.get("type") != spes["type"] or t.get("fill") != spes.get("fill"):
                masalah.append(f"{c['id']} token {i + 1}: {d!r} beda dari referensi")
            if spes.get("border") and t.get("border") != spes["border"]:
                masalah.append(f"{c['id']} token {i + 1}: {d!r} border beda dari referensi")
        for i in range(len(dasar) - 1):
            if dasar[i] == "ل" and dasar[i + 1] == "ا":
                masalah.append(f"{c['id']}: لا dipecah menjadi لـ + ا")

    for no, entri in sorted(contoh.items()):
        urut = [c for c in urut_kartu if c.get("ayat") == no]
        hasil = [dasar_token(t.get("text", "")) for c in urut for t in c.get("ar", [])]
        if hasil != list(entri.get("token") or []):
            masalah.append(f"paragraf {no}: token tidak cocok dengan referensi standar")
    return masalah


def gabung():
    if not os.path.isfile(TOKENS):
        sys.exit("Jalankan `python buat_ceramah.py siap` lebih dulu.")
    paket = baca(TOKENS)
    kata_agen, para_agen = {}, {}
    for fn in sorted(os.listdir(os.path.join(PY, "data"))):
        m = re.fullmatch(r"ceramah-fatimah-agent-\d+\.json", fn)
        if not m:
            continue
        d = baca(os.path.join(PY, "data", fn))
        # Gabungkan bertingkat: `update()` pada kamus atas akan menimpa seluruh
        # `kata` dari agen sebelumnya, bukan menggabung isinya.
        kata_agen.update(d.get("kata") or {})
        para_agen.update(d.get("paragraf") or {})

    semantik = kumpulkan_semantik()
    jenis_sah = set(JENIS_BG) | JENIS_OVAL | {
        "isim", "nama diri", "Allah", "huruf jar", "huruf nashab", "huruf jazm",
        "huruf nafi", "huruf athaf", "huruf istifham", "huruf taukid",
    }
    kartu, kurang = [], []
    id_by_key = {}
    nomor_global = 0
    for para in paket["paragraf"]:
        no = para["nomor"]
        kartu.append({
            "id": f"S000A{no:03d}_NO", "jenis": "nomor-ayat", "surah": 0, "ayat": no,
            "bg": "coklat", "shape": "lingkaran", "border": "putih",
            # Kartu penanda tetap 50×50 seperti nomor ayat: teks panjang dibuat
            # meluap, jadi label paragraf disimpan di `terjemah_paragraf` dan
            # tampil di panel detail saat kartu diklik.
            "ind": "", "eng": "",
            "ar": [{"text": arab_indic(no), "type": "text", "color": "hitam"}],
            "terjemah_paragraf": {
                "ind": str(para_agen.get(str(no), {}).get("ind", "") or ""),
                "eng": str(para_agen.get(str(no), {}).get("eng", "") or ""),
            },
        })
        for item in para["kata"]:
            nomor_global += 1
            cid = f"S000A{no:03d}W{item['w']:03d}P{nomor_global:05d}"
            id_by_key[item["kunci_agen"]] = cid
            d = kata_agen.get(item["kunci_agen"]) or {}
            ind, eng = str(d.get("ind", "") or "").strip(), str(d.get("eng", "") or "").strip()
            if not ind or not eng:
                kurang.append(item["kunci_agen"])
            sm = semantik.get(item["kunci_agen"]) or {}
            jenis = str(sm.get("jenis") or "isim").strip()
            if jenis not in jenis_sah:
                jenis = "isim"
            irab = str(sm.get("irab") or "mabni").strip()
            if not irab or not irab.startswith(AWALAN_IRAB):
                irab = "mabni"
            if "mudhari" in irab.lower():     # validator mewajibkan pill untuk itu
                irab = irab.lower().replace("mudhari", "fi'il").strip()
            warna = warna_dari(jenis, irab)
            catatan = ["draf analisis semantik multi-agen: cek ahli nahwu dan naskah khutbah"]
            ragu = str(sm.get("ragu") or "").strip()
            if ragu:
                catatan.append("ragu: " + ragu)
            ref = sm.get("amil")
            ar = bangun_ar(item["teks"], sm, warna)
            kartu.append({
                "id": cid, "surah": 0, "ayat": no, "kata": item["w"],
                "bg": latar_dari(jenis), "shape": bentuk_dari(jenis),
                "ar": ar,
                "ind": ind, "eng": eng,
                "amil": None, "circle": None, "circles": [],
                "irab": irab,
                "catatan": "; ".join(catatan), "needs_review": True,
                "_semantik": {
                    "jenis": jenis, "peran": str(sm.get("peran") or "").strip(),
                    "amil_ref": ref if isinstance(ref, str) else None,
                },
            })

    # Rujukan amil dan pewarisan latar huruf diselesaikan setelah semua id ada.
    indeks = {c["id"]: c for c in kartu if "kata" in c}
    for c in kartu:
        if "kata" not in c:
            continue
        ref = c["_semantik"].get("amil_ref")
        if isinstance(ref, str) and ref.strip():
            ref = ref.strip()
            if ref.startswith("maknawi:"):
                c["amil"] = ref
            elif ref in id_by_key:
                c["amil"] = id_by_key[ref]
            else:
                c["catatan"] += "; amil tidak ditemukan: " + ref
        c["needs_review"] = bool(c["catatan"])
    urut_semua = [[id_by_key[x["kunci_agen"]] for x in para["kata"]]
                  for para in paket["paragraf"]]
    for urut in urut_semua:
        for i, cid in enumerate(urut):
            c = indeks[cid]
            if c["_semantik"]["jenis"].startswith("huruf"):
                berikut = indeks[urut[i + 1]] if i + 1 < len(urut) else None
                c["bg"] = berikut["bg"] if berikut else "coklat"

    # Partikel mandiri tidak boleh menyisakan kartu seluruh pill.
    gabung_partikel_mandiri(kartu, urut_semua, id_by_key)

    # Circle mengikuti amil: manshub -> hijau, majzum -> merah, majrur -> kuning.
    # Satu amil boleh menguasai beberapa status, diurutkan hijau > merah > kuning.
    for c in kartu:
        if "kata" not in c:
            continue
        warna = set()
        for other in kartu:
            if "kata" not in other or other["amil"] != c["id"] or other["id"] == c["id"]:
                continue
            w = circle_dari_irab(other["irab"])
            if w:
                warna.add(w)
        c["circles"] = [w for w in PRIORITAS_CIRCLE if w in warna]
        c["circle"] = c["circles"][0] if c["circles"] else None
        if c["circles"] and PENGIKUT.search(c["irab"]) and not PENJUSTIFIKASI.search(c["irab"]):
            # Circle berarti kata ini menjadi amil bagi kata lain; ia bukan
            # "pengikut murni". Cantumkan peran yang memang ada pada anotasi.
            peran = str((c["_semantik"] or {}).get("peran") or "").lower()
            penanda = "mudhaf" if "mudhaf" in peran else "amil"
            c["irab"] = c["irab"].rstrip() + "; " + penanda

    selisih_ref = periksa_referensi(kartu)
    if selisih_ref:
        print(f"PERINGATAN referensi standar: {len(selisih_ref)} selisih")
        for m in selisih_ref[:12]:
            print("  ", m)
    else:
        print("Referensi standar: semua contoh cocok")

    hasil = {
        "skema": "rumah-lam-alur-2",
        "settings": {
            "version": "Revisi 4", "surah": 0, "nama_surah": "Khutbah Sayyidah Fatimah",
            "ayat_range": f"1-{len(paket['paragraf'])}", "unit": "paragraf",
            "sumber": "data/ceramah-fatimah.txt", "status": "draf perlu ahli",
        },
        "stickers": kartu,
    }
    tulis(TUJUAN, hasil)
    print(f"{len(kartu)} kartu -> {os.path.relpath(TUJUAN, PY)}")
    if kurang:
        print(f"PERINGATAN: {len(kurang)} kata tanpa terjemah agen: {kurang[:20]}")
    for para in paket["paragraf"]:
        t = para_agen.get(str(para["nomor"]), {})
        print(f"  paragraf {para['nomor']}: ID={bool(valid_teks(t.get('ind')))} EN={bool(valid_teks(t.get('eng')))}")
    return 0


def utama(argv):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("perintah", choices=("siap", "gabung"))
    a = ap.parse_args(argv)
    return siap() if a.perintah == "siap" else gabung()


if __name__ == "__main__":
    sys.exit(utama(sys.argv[1:]))
