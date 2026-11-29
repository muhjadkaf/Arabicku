#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Alur data Rumah Lam: Quranic Arabic Corpus -> kerangka stiker -> isian AI -> JSON final.

Perintah (urutan kerja):
  fetch     unduh morfologi QAC (cermin GitHub), simpan checksum
  kerangka  bangun kerangka stiker per surah dari data QAC (tanpa AI)
  templat   buat berkas keputusan kosong untuk AI (ind, eng, amil, irab, circle)
  gabung    gabungkan kerangka + keputusan menjadi JSON final
  periksa   validasi JSON final terhadap aturan panduan
  banding   bandingkan teks QAC dengan berkas Tanzil milik Anda

Penyambung antar-token (Revisi 5):
  Setiap token menjadi node teks sendiri di Figma, sehingga huruf di batas token
  tidak tersambung otomatis. Alur ini menyisipkan ZWJ (U+200D) di batas token
  yang memang harus tersambung. ZWJ tidak menambah lebar (beda dengan tatweel).
  Tatweel hanya dipakai sebagai PEMBAWA harakat bila token diawali harakat.

Hanya memakai pustaka standar Python 3.9+.
"""
import argparse
import datetime
import hashlib
import json
import os
import re
import sys
import unicodedata
import urllib.request
from collections import OrderedDict, Counter

URL = "https://raw.githubusercontent.com/mustafa0x/quran-morphology/master/quran-morphology.txt"
FILE = "quran-morphology.txt"
KATA_TOTAL = 77429          # jumlah kata Al-Qur'an pada cermin ini
SKEMA = "rumah-lam-alur-2"

# ---------------------------------------------------------------- teks Arab
# harakat (U+064B-065F), dagger alef (U+0670), tanda kecil Qur'an (U+06D6-06ED)
MARK = "\u064B-\u065F\u0670\u06D6-\u06ED"
TATWEEL = "\u0640"
ZWJ = "\u200D"
RE_MARKS = re.compile(f"[{MARK}{TATWEEL}{ZWJ}]")
RE_AWAL_MARK = re.compile(f"^[{MARK}]")


def strip(s):
    """Buang harakat, tatweel, dan ZWJ -> hanya huruf dasar."""
    return RE_MARKS.sub("", s or "")


# Huruf yang TIDAK menyambung ke huruf setelahnya (ke kiri):
# ا أ إ آ ٱ د ذ ر ز و ؤ ة ء ى (alif maqsura, mis. على/إلى, ikut tidak menyambung)
HURUF_PISAH = set("\u0627\u0623\u0625\u0622\u0671\u062F\u0630\u0631\u0632\u0648\u0624\u0629\u0621\u0649")
# Huruf yang tidak bisa menyambung dari kanan (ke huruf sebelumnya): hanya hamzah lepas
HURUF_TAK_DISAMBUNG = set("\u0621")


def bisa_nyambung_ke_kiri(teks):
    """Huruf dasar terakhir `teks` bisa menyambung ke token berikutnya?"""
    dasar = strip(teks)
    return bool(dasar) and dasar[-1] not in HURUF_PISAH


def bisa_nyambung_dari_kanan(teks):
    """Huruf dasar pertama `teks` bisa menyambung dari token sebelumnya?"""
    dasar = strip(teks)
    return bool(dasar) and dasar[0] not in HURUF_TAK_DISAMBUNG


def perlu_sambung(ta, tb):
    """Apakah batas token ta|tb harus disambung (ZWJ)?"""
    return bisa_nyambung_ke_kiri(ta) and bisa_nyambung_dari_kanan(tb)


def sambung(tokens):
    """Sisipkan penyambung di batas antar-token dalam SATU kata.

    - ZWJ di akhir token kiri dan awal token kanan bila huruf-hurufnya memang menyambung.
    - Token yang diawali harakat (tanpa huruf) diberi tatweel sebagai pembawa tanda.
    Dihitung dari teks asli semua token dulu, lalu diterapkan, agar tidak saling menimpa.
    """
    n = len(tokens)
    asli = [t["text"].replace(ZWJ, "") for t in tokens]
    awal, akhir = [""] * n, [""] * n
    for i in range(n - 1):
        # Huruf mandiri seperti من/على/إلى tidak menyambung ke kata sesudahnya,
        # walaupun huruf akhirnya (ن) biasa menyambung di dalam satu kata.
        if tokens[i].get("_tanpa_sambung"):
            continue
        ta, tb = asli[i], asli[i + 1]
        bawa = bool(RE_AWAL_MARK.match(tb))
        if bawa:
            awal[i + 1] = TATWEEL
        if perlu_sambung(ta, tb if not bawa else TATWEEL + tb):
            akhir[i] = ZWJ
            if not bawa:
                awal[i + 1] = ZWJ
    for i, t in enumerate(tokens):
        t["text"] = awal[i] + asli[i] + akhir[i]
        t.pop("_tanpa_sambung", None)
    return tokens


def arab_indic(n):
    return str(n).translate(str.maketrans("0123456789", "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669"))


# ------------------------------------------------------------------- aturan
WARNA_KASUS = {"NOM": "hitam", "ACC": "hijau", "GEN": "kuning"}
STATUS_KASUS = {"NOM": "marfu", "ACC": "manshub", "GEN": "majrur"}

# Dhamir yang setelah fi'il berperan SUBJEK (posisi pertama). Selebihnya objek.
SUBJEK = {
    "PERF": {"ت", "تم", "تما", "تن", "تمو", "نا", "ن", "و", "وا", "ا"},
    "IMPF": {"ون", "ان", "ين", "و", "وا", "ا", "ن"},
    "IMPV": {"و", "وا", "ا", "ي", "ن"},
}
PERAN_WARNA = {
    "subjek": "hitam", "objek": "hijau", "mudhaf_ilaih": "kuning",
    "majrur": "kuning", "isim_inna": "hijau", "tidak_pasti": "hitam",
}

RE_JAMAK = re.compile(rf"^(.+)((?:\u064A|\u0648)[{MARK}]*\u0646[{MARK}]*)$")
RE_MUTSANNA = re.compile(rf"^(.+)((?:\u0627|\u064A)[{MARK}]*\u0646[{MARK}]*)$")
RE_LAM = re.compile(rf"^(\u0671\u0644|\u0644)([{MARK}]+.*)$")
RE_IYYA = re.compile(rf"^(\u0625[{MARK}]*\u064A[{MARK}]*(?:\u0627|\u0670))(.+)$")

# Huruf mudāra‘ah pada fi'il mudhari': أ / ن / ي / ت + harakatnya.
HURUF_MUDHOROAH = "\u0623\u0646\u064A\u062A"
RE_MUDHOROAH = re.compile(rf"^([{HURUF_MUDHOROAH}])([{MARK}]*)(.+)$", re.S)


def pecah_mudhoroah(teks):
    """Kembalikan (pill_huruf, sisa_fi'il) bila `teks` diawali huruf mudāra‘ah."""
    m = RE_MUDHOROAH.match(teks or "")
    if not m or not m.group(3):
        return None
    return m.group(1) + m.group(2), m.group(3)


def ialah_mudhori(st):
    """Fi'il mudhari' (bukan madhi/amr) menurut tag QAC."""
    return st.pos == "V" and "IMPF" in st.f and not (st.f & {"PERF", "IMPV"})


def ialah_ma_rel(o):
    """`مَا`/`وَمَا` sebagai isim maushul (tag REL) pada awal frase."""
    return o.batang.pos == "N" and "REL" in o.batang.f and strip(o.batang.teks) == "ما"


# Cadangan bawaan; ditimpa/ditambah oleh --override (lihat overrides.contoh.json)
OVERRIDE_BAWAAN = {
    "per_lemma": {"رَحْمٰن": {"shape": "daun"}},   # asumsi 5 panduan: mamnu' min as-sharf
    "per_id": {},
}


# --------------------------------------------------------------- baca data
class Seg:
    __slots__ = ("teks", "pos", "tag", "lem", "akar")

    def __init__(self, teks, pos, tag, lem, akar):
        self.teks, self.pos, self.tag, self.lem, self.akar = teks, pos, tag, lem, akar

    @property
    def f(self):
        return set(self.tag)


def parse(path):
    kata = OrderedDict()
    try:
        fh = open(path, encoding="utf-8-sig")
    except OSError as exc:
        sys.exit(f"Tidak bisa membaca {path}: {exc}")
    with fh:
        for no, baris in enumerate(fh, 1):
            line = baris.rstrip("\n")
            if not line or line.startswith("#"):
                continue
            p = line.split("\t")
            if len(p) != 4:
                sys.exit(f"{path}:{no}: baris rusak (harus 4 kolomtab): {line[:80]!r}")
            loc, teks, pos, feat = p
            # Teks cermin tidak ternormalisasi (syaddah sebelum fathah; آ = ا + madda).
            # NFC menghasilkan urutan kanonik yang sama dengan teks panduan.
            teks = unicodedata.normalize("NFC", teks)
            try:
                s, a, w, _ = map(int, loc.split(":"))
            except ValueError:
                sys.exit(f"{path}:{no}: lokasi tidak sah: {loc!r}")
            tag, lem, akar = [], None, None
            for x in feat.split("|"):
                if x.startswith("LEM:"):
                    lem = x[4:]
                elif x.startswith("ROOT:"):
                    akar = x[5:]
                elif x:
                    tag.append(x)
            kata.setdefault((s, a, w), []).append(Seg(teks, pos, tag, lem, akar))
    return kata


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for blok in iter(lambda: fh.read(1 << 20), b""):
            h.update(blok)
    return h.hexdigest()


def tulis_json(path, data):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


def baca_json(path):
    """Baca JSON (BOM UTF-8 dibolehkan); galat diberi pesan yang jelas."""
    try:
        with open(path, encoding="utf-8-sig") as fh:
            return json.load(fh)
    except (OSError, UnicodeDecodeError) as exc:
        sys.exit(f"Tidak bisa membaca {path}: {exc}")
    except json.JSONDecodeError as exc:
        sys.exit(f"JSON rusak di {path}: {exc}")


def baca_manifest(args):
    """Manifest opsional; None bila tidak ada atau tidak bisa dibaca."""
    path = os.path.join(args.data, "manifest.json")
    if not os.path.isfile(path):
        return None
    try:
        isi = baca_json(path)
    except SystemExit as exc:
        print("PERINGATAN:", exc)
        return None
    if not isinstance(isi, dict):
        print(f"PERINGATAN: {path} bukan objek JSON, diabaikan")
        return None
    return isi


def cek_sha(args, path, manifest=None):
    """Peringatkan bila sha256 berkas beda dengan manifest; bukan galat."""
    man = manifest if manifest is not None else baca_manifest(args)
    harapan = man.get("sha256") if isinstance(man, dict) else None
    if not harapan:
        return
    try:
        aktual = sha256(path)
    except OSError as exc:
        sys.exit(f"Tidak bisa menghitung sha256 {path}: {exc}")
    if aktual.lower() != str(harapan).strip().lower():
        print(f"PERINGATAN: sha256 {os.path.basename(path)} tidak cocok dengan manifest "
              f"({aktual[:16]}... vs {str(harapan)[:16]}...); data tetap dipakai")


# ------------------------------------------------------------------- token
def t_text(teks, warna):
    return {"text": teks, "type": "text", "color": warna}


def t_pill(teks, fill, warna=None, border=False):
    d = {"text": teks, "type": "pill", "fill": fill}
    if border:
        d["border"] = "putih"
    if warna:
        d["color"] = warna
    return d


def t_pill_coklat(teks, warna):
    return t_pill(teks, "coklat", warna, border=True)


def warna_batang(st):
    """Warna font berdasarkan kasus/mood. None bila tak ada tag kasus."""
    f = st.f
    if st.pos == "V":
        if "IMPV" in f or "MOOD:JUS" in f:
            return "merah"
        if "MOOD:SUBJ" in f:
            return "hijau"
        return "hitam"
    for k, w in WARNA_KASUS.items():
        if k in f:
            return w
    return None


def status_batang(st):
    f = st.f
    if st.pos == "V":
        if "IMPV" in f:
            return "amr"
        if "MOOD:JUS" in f:
            return "majzum"
        if "MOOD:SUBJ" in f:
            return "manshub"
        if "MOOD:IND" in f:
            return "marfu"
        return "madhi"
    for k, w in STATUS_KASUS.items():
        if k in f:
            return w
    return "mabni"


def isi_prefiks(p, batang):
    """Warna pill awalan. Mengembalikan (fill, alasan_ragu|None)."""
    f = p.f
    subj = batang.pos == "V" and "MOOD:SUBJ" in batang.f
    if "P" in f:
        return "kuning", None
    if "IMPV" in f:
        return "merah", None
    if "PRP" in f:
        return ("hijau", None) if subj else ("kuning", "lam tujuan tidak diikuti fi'il manshub")
    if "CAUS" in f:
        return ("hijau", None) if subj else ("putih", None)
    if "COM" in f:
        return "hijau", "waw ma'iyyah: periksa"
    return "putih", None


def isi_partikel(st, berikut):
    """Warna pill huruf berdiri sendiri. Mengembalikan (fill, alasan_ragu|None)."""
    f = st.f
    if "ACC" in f:
        return "hijau", None
    if any(x.startswith("FAM:") for x in f):
        # lam nafiyah lil-jins -> hijau; saudara kana -> perlu cek
        if "NEG" in f and any("كَان" in x for x in f):
            return "hijau", "ma/laysa hijaziyyah: periksa"
        return "hijau", None
    if "P" in f:
        return "kuning", None
    if berikut is not None and berikut.pos == "V":
        if "MOOD:SUBJ" in berikut.f:
            return "hijau", None
        if "MOOD:JUS" in berikut.f:
            return "merah", None
    return "putih", None


def peran_dhamir(batang, urut_dhamir, teks_sufiks):
    """Peran dhamir muttashil menurut kata yang ditempeli."""
    inti = strip(teks_sufiks)
    if batang.pos == "V":
        jenis = "PERF" if "PERF" in batang.f else "IMPV" if "IMPV" in batang.f else "IMPF"
        if urut_dhamir == 0 and inti in SUBJEK[jenis]:
            return "subjek", None
        return "objek", None
    if batang.pos == "P":
        if "ACC" in batang.f:
            return "isim_inna", None
        if "P" in batang.f:
            return "majrur", None
        return "tidak_pasti", "dhamir setelah huruf bukan jar/inna"
    if batang.f & {"ACT_PCPL", "VN", "PASS_PCPL"}:
        return "mudhaf_ilaih", "dhamir setelah isim fa'il/mashdar: mudhaf ilaih atau maf'ul?"
    return "mudhaf_ilaih", None


# ----------------------------------------------------------- bangun satu kata
class Kata:
    """Hasil analisis satu kata (dipakai dua tahap: bg butuh kata berikutnya)."""

    def __init__(self, kunci, segs):
        self.kunci = kunci
        self.segs = segs
        self.pre = [x for x in segs if "PREF" in x.tag]
        self.suf = [x for x in segs if "SUFF" in x.tag]
        self.stems = [x for x in segs if "PREF" not in x.tag and "SUFF" not in x.tag] or [segs[0]]
        self.batang = self.stems[-1]
        self.inl = "INL" in self.batang.f
        self.huruf = all(s.pos == "P" for s in self.stems) and not self.inl
        self.dem = "DEM" in self.batang.f
        self.iyya = (self.batang.pos == "N" and "PRON" in self.batang.f
                     and "SUFF" not in self.batang.f and strip(self.batang.lem) == "إيا")
        self.teks = "".join(x.teks for x in segs)

    def bg_sendiri(self):
        """bg tanpa konteks; None bila huruf berdiri sendiri."""
        if self.inl:
            return "coklat"
        if self.huruf:
            return None
        if self.batang.pos == "V":
            return "abu" if "PERF" in self.batang.f else "ungu"
        return "coklat"

    def grup(self):
        b = self.batang
        if self.inl or self.huruf:
            return "huruf"
        if b.pos == "V":
            return "fiil madhi" if "PERF" in b.f else "fiil amr" if "IMPV" in b.f else "fiil mudhari"
        return "isim"


def tentukan_shape(k, override):
    """Pohon keputusan bentuk kartu. Mengembalikan (shape, ragu|None)."""
    b = k.batang
    f = b.f
    ov = override["per_lemma"].get(b.lem or "", {})
    if "shape" in ov:
        return ov["shape"], None
    if b.pos == "N" and strip(b.lem) == "الله":
        return "daun", None
    if (b.pos == "N" and "GEN" in f and not (f & {"INDEF", "MP", "MD"})
            and b.teks.endswith("\u064E") and not k.suf):
        return "daun", None            # majrur dengan fathah = mamnu' min as-sharf
    if k.inl or k.huruf:
        return "oval", None
    if f & {"PRON", "DEM", "REL", "COND", "INTG"}:
        return "oval", None
    ragu = None
    if "PN" in f:
        ragu = "nama diri: periksa mamnu' min as-sharf (daun atau kotak)"
    return "kotak", ragu


def _bangun_kata_mentah(k, berikut_batang, sebagai_awalan=False):
    """Token `ar` TANPA penyambung (penyambung ditambahkan oleh sambung()).

    `sebagai_awalan=True` dipakai untuk `مَا`/`وَمَا` REL yang digabung ke kartu
    kata berikutnya: batangnya ditulis sebagai pill putih, bukan token text.
    """
    ragu = []
    b = k.batang
    tokens = []

    if len(k.stems) > 1:
        ragu.append(("aturan_baru", f"kata majemuk ({len(k.stems)} stem) tidak diatur panduan"))

    # ---- 1. AWALAN ----
    for p in k.pre:
        if not p.teks:          # segmen QAC kosong: bukan token
            continue
        if k.dem and "ATT" in p.f:
            break
        fill, why = isi_prefiks(p, b)
        if why:
            ragu.append(("perlu_ahli", f"awalan {p.teks}: {why}"))
        tokens.append(t_pill(p.teks, fill))

    # ---- 2. STEM ----
    warna = warna_batang(b)

    if k.dem:
        mulai = next((i for i, x in enumerate(k.segs) if "PREF" in x.tag and "ATT" in x.tag), len(k.pre))
        gabung = "".join(x.teks for x in k.segs[mulai:])
        if warna is None:
            warna = "hitam"
            ragu.append(("mahall", "isyarah tanpa tag kasus: warna bergantung mahall"))
        tokens.append(t_text(gabung, warna))
        return tokens, ragu

    if k.inl:
        tokens.append(t_text("".join(x.teks for x in k.stems), "hitam"))
    elif k.huruf:
        teks = "".join(x.teks for x in k.stems)
        fill, why = isi_partikel(k.stems[0], berikut_batang)
        if why:
            ragu.append(("perlu_ahli", why))
        tokens.append(t_pill(teks, fill))
    elif sebagai_awalan and ialah_ma_rel(k):
        # `مَا`/`وَمَا` REL yang digabung: awalan (وَمَا → pill putih) + batang pill putih.
        tokens.append(t_pill(b.teks, "putih"))
    else:
        if warna is None:
            warna = "hitam"
            if "PRON" not in b.f:
                ragu.append(("mahall", "tanpa tag kasus: warna bergantung mahall"))
        depan = k.stems[:-1]
        if depan and depan[0].pos == "P" and "P" in depan[0].f:
            tokens.append(t_pill(depan[0].teks, "kuning"))
            depan = depan[1:]
        teks = "".join(x.teks for x in depan) + b.teks
        if ialah_mudhori(b):
            pecah = pecah_mudhoroah(teks)
            if pecah:
                # v2.4: huruf mudāra‘ah jadi pill coklat berborder putih,
                # warna font mengikuti i'rab fi'il; sisa tetap token text.
                tokens.append(t_pill_coklat(pecah[0], warna))
                teks = pecah[1]
        _stem_tokens(k, b, teks, warna, tokens, ragu)

    # ---- 3. SUFIKS (dhamir muttashil) ----
    urut = 0
    for s in k.suf:
        if not s.teks:          # dhamir QAC bisa kosong pada naskah Uthmani
            continue
        if s.pos == "N" and "PRON" in s.f:
            peran, why = peran_dhamir(b, urut, s.teks)
            if why:
                ragu.append(("perlu_ahli", why))
            tokens.append(t_pill_coklat(s.teks, PERAN_WARNA[peran]))
            urut += 1
        else:
            tag = next((x for x in s.tag if x not in ("SUFF", "P")), "?")
            ragu.append(("aturan_baru", f"kepingan {tag} bukan dhamir: pecahan belum diatur"))
            tokens.append(t_pill_coklat(s.teks, "hitam"))

    return tokens, ragu


def bangun_kata(k, berikut_batang):
    """Bangun token `ar` (lengkap dengan penyambung ZWJ) dan kumpulan ragu satu kata."""
    tokens, ragu = _bangun_kata_mentah(k, berikut_batang)
    return sambung(tokens), ragu


def _stem_tokens(k, b, teks, warna, tokens, ragu):
    """Token stem: pola إِيَّاكَ, ٱلَّذِينَ, dan akhiran jamak salim/mutsanna."""
    if k.iyya:
        m = RE_IYYA.match(teks)
        if m:
            tokens.append(t_text(m.group(1), "hijau"))
            tokens.append(t_pill_coklat(m.group(2), "kuning"))
            return
        ragu.append(("perlu_ahli", "pola إِيَّا tidak cocok; tidak dipecah"))
    if "REL" in b.f and strip(b.lem) in ("الذي", "التي"):
        m = RE_LAM.match(teks)
        if m:
            tokens.append(t_pill(m.group(1), "putih"))
            tokens.append(t_pill_coklat(m.group(2), warna))   # diawali harakat: sambung() beri pembawa
            if m.group(1) == "\u0644":
                ragu.append(("aturan_baru", "ٱلَّذِي setelah awalan: lam sebagai pill putih"))
            return
    if b.pos == "N" and not (b.f & {"PRON", "DEM"}):
        rx = RE_JAMAK if "MP" in b.f else RE_MUTSANNA if "MD" in b.f else None
        m = rx.match(teks) if rx else None
        if m and len(strip(m.group(1))) >= 2:
            if strip(b.lem).endswith(("ين", "ون")):
                ragu.append(("perlu_ahli", "kemungkinan mulhaq bi jam' mudzakkar salim"))
            tokens.append(t_text(m.group(1), warna))
            tokens.append(t_pill_coklat(m.group(2), warna))
            return
    tokens.append(t_text(teks, warna))


# --------------------------------------------------------------- perintah
def jalur(args, *bagian):
    return os.path.join(args.keluar, *bagian)


def pilih_surah(arg):
    """'semua', nomor 1..114, dan rentang (mis. '1-3' atau '1,5-7')."""
    if isinstance(arg, str):
        arg = [arg]
    if not arg or any(str(x).strip().lower() == "semua" for x in arg):
        return list(range(1, 115))
    hasil = set()
    for x in arg:
        for bagian in str(x).split(","):
            bagian = bagian.strip()
            if not bagian:
                continue
            m = re.fullmatch(r"(\d+)\s*-\s*(\d+)", bagian)
            if m:
                a, b = int(m.group(1)), int(m.group(2))
                if a > b:
                    sys.exit(f"Rentang surah terbalik: {bagian!r} (harus a-b dengan a <= b)")
                if a < 1 or b > 114:
                    sys.exit(f"Rentang surah di luar jangkauan: {bagian!r} (harus 1..114)")
                hasil.update(range(a, b + 1))
                continue
            if not bagian.isdecimal():
                sys.exit(f"Nomor surah tidak dikenali: {bagian!r}. "
                         "Pakai 1..114, 'semua', atau rentang seperti '1-3'.")
            n = int(bagian)
            if not 1 <= n <= 114:
                sys.exit(f"Nomor surah di luar jangkauan: {n} (harus 1..114)")
            hasil.add(n)
    if not hasil:
        sys.exit("Tidak ada surah yang dipilih. Pakai 1..114, 'semua', atau rentang '1-3'.")
    return sorted(hasil)


def cmd_fetch(args):
    os.makedirs(args.data, exist_ok=True)
    tujuan = os.path.join(args.data, FILE)
    lama = baca_manifest(args)
    if os.path.isfile(tujuan):
        cek_sha(args, tujuan, lama)
    print(f"Mengunduh {URL}")
    sementara = tujuan + ".tmp"
    try:
        with urllib.request.urlopen(URL, timeout=120) as r, open(sementara, "wb") as fh:
            fh.write(r.read())
        kata = parse(sementara)       # unduhan kosong/rusak = galat, jangan timpa data lama
    except (OSError, UnicodeDecodeError) as exc:
        sys.exit(f"Unduhan gagal/rusak: {exc}")
    except SystemExit as exc:
        if os.path.exists(sementara):
            os.remove(sementara)
        sys.exit(f"Unduhan rusak, data lama dipertahankan: {exc}")
    os.replace(sementara, tujuan)
    info = {
        "url": URL, "berkas": FILE, "sha256": sha256(tujuan),
        "ukuran": os.path.getsize(tujuan), "kata": len(kata),
        "diunduh": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
        "catatan": "Cermin GitHub dari QAC v0.4 dengan perbaikan. Periksa lisensi sebelum disebarkan.",
    }
    tulis_json(os.path.join(args.data, "manifest.json"), info)
    ok = "OK" if len(kata) == KATA_TOTAL else f"TIDAK SESUAI (harusnya {KATA_TOTAL})"
    print(f"{len(kata)} kata, sha256 {info['sha256'][:16]}..., jumlah kata {ok}")
    return 0 if len(kata) == KATA_TOTAL else 1


def muat_data(args):
    path = os.path.join(args.data, FILE)
    if not os.path.isfile(path):
        sys.exit(f"{path} belum ada. Jalankan: alur_qac.py fetch")
    if os.path.getsize(path) == 0:
        sys.exit(f"{path} rusak: berkas kosong. Jalankan ulang: alur_qac.py fetch")
    cek_sha(args, path, baca_manifest(args))
    try:
        return parse(path)
    except (UnicodeDecodeError, OSError) as exc:
        sys.exit(f"{path} rusak: {exc}. Jalankan ulang: alur_qac.py fetch")


def muat_override(path):
    ov = json.loads(json.dumps(OVERRIDE_BAWAAN))
    if path:
        tambah = baca_json(path)
        ov["per_lemma"].update(tambah.get("per_lemma", {}))
        ov["per_id"].update(tambah.get("per_id", {}))
    return ov


def bangun_semua(kata, override, dasar):
    """Hasilkan {surah: [kartu...]} dari seluruh data (butuh konteks antar kata)."""
    kunci = list(kata)
    objek = [Kata(k, kata[k]) for k in kunci]
    # tahap 1: bg
    bg = [o.bg_sendiri() for o in objek]
    for i, o in enumerate(objek):
        if bg[i] is None:
            j = i + 1
            while j < len(objek) and objek[j].kunci[:2] == o.kunci[:2] and bg[j] is None:
                j += 1
            if j < len(objek) and objek[j].kunci[:2] == o.kunci[:2]:
                bg[i] = bg[j]
            else:
                bg[i] = "coklat"
                o.ragu_bg = True
    def berikut_di_ayat(i):
        return i + 1 < len(objek) and objek[i + 1].kunci[:2] == objek[i].kunci[:2]

    def majrur(obj):
        return obj is not None and ("GEN" in obj.batang.f
                                    or status_batang(obj.batang) == "majrur")

    # Huruf jar mandiri: berdiri sendiri, TIDAK menyambung ke kata setelahnya.
    # Berbeda dengan huruf sambung ب/ك/ل yang selalu jadi awalan tersambung.
    # `ي` dan `ى` diseragamkan karena Tanzil memakai `ي` pada على/إليهم.
    jar_bebas = ("\u0645\u0646", "\u0639\u0644\u0649", "\u0625\u0644\u0649",
                 "\u0641\u0649", "\u0639\u0646", "\u0645\u0639", "\u062D\u062A\u0649")

    def adalah_jar_bebas(obj):
        # `batang` adalah segmen terakhir (mis. هِمْ pada إِلَيْهِمْ), jadi pakai teks utuh.
        dasar = (strip(obj.teks) if obj else "").replace("\u064A", "\u0649")
        return any(dasar.startswith(x) for x in jar_bebas)

    def adalah_kata_bebas(obj):
        """Partikel mandiri: tidak boleh memakai penyambung ke kata setelahnya.

        Ciri QAC: seluruh `stems`-nya adalah P (إِنَّ, هَلْ, قَدْ, لَمْ, لَا, مَا,
        بَلْ, ثُمَّ, jar mandiri, ...) — beda dengan awalan ب/ك/ل/و/ف/لِ/ٱلـ yang
        merupakan segmen di dalam kata bermakna. Dhamir yang melekat pada partikel
        (إِنَّهُمْ) tetap tersambung di dalam kata itu sendiri.
        """
        if not obj or not obj.huruf:
            return False
        dasar = strip(obj.teks).replace("\u064A", "\u0649")
        return len(dasar) > 1 and dasar not in ("ال", "\u0671ل")

    def catatan_terjemah_lama(obj, s, a):
        """Terjemah kata yang tergabung tetap tercatat, walau tidak punya kartu."""
        d = (dasar.get(f"{s}|{a}|{obj.kunci[2]}") or dasar.get(obj.teks)) if dasar else None
        if not d:
            return ""
        ind, eng = d.get("ind", ""), d.get("eng", "")
        if not (ind or eng):
            return ""
        return (f"terjemah lama {obj.teks}: {ind} / {eng}; "
                "cek terjemah keseluruhan frase")

    def arah_gabung(obj, nxt, terakhir):
        """'maju' = awalan kartu berikutnya; 'mundur' = akhiran kartu fi'il sebelumnya."""
        if obj.inl:
            return None
        if obj.huruf:
            if nxt and majrur(nxt):
                return "maju"          # من/على/إلى/في + kata majrur
            if adalah_jar_bebas(obj) and terakhir and terakhir[1].batang.pos == "V":
                return "mundur"        # فأوحى إليهم ربهم -> إليهم milik فأوحى
            return "maju" if nxt else None
        if ialah_ma_rel(obj) and nxt:
            # `ما في ...`: gabung hanya bila kata setelahnya memuat huruf jar.
            if nxt.huruf and "P" in nxt.batang.f:
                return "maju"
            if any(p.pos == "P" and "P" in p.f for p in nxt.pre):
                return "maju"
        return None

    hasil = {}
    ayat_terakhir = None
    terakhir = None        # (kartu, objek) kartu kata terakhir dalam ayat berjalan
    menunggu = []          # (objek, mode) yang digabung sebagai awalan ke kartu berikutnya
    for i, o in enumerate(objek):
        s, a, w = o.kunci
        kartu_s = hasil.setdefault(s, [])
        if (s, a) != ayat_terakhir:
            kartu_s.append({
                "id": f"S{s:03d}A{a:03d}_NO", "jenis": "nomor-ayat", "surah": s, "ayat": a,
                "bg": "coklat", "shape": "lingkaran", "border": "putih", "ind": "", "eng": "",
                "ar": [t_text(arab_indic(a), "hitam")],
            })
            ayat_terakhir = (s, a)
            terakhir = None
            menunggu = []

        nxt = objek[i + 1] if berikut_di_ayat(i) else None
        # Huruf amil mabni, jar bebas, dan `مَا` REL yang menguasai kata dalam ayat
        # yang sama bersatu dengan kotak kata itu. Huruf muqaththa'ah (INL) tetap berdiri.
        arah = arah_gabung(o, nxt, terakhir)
        if arah == "maju":
            mode = "ma" if ialah_ma_rel(o) else "amil"
            menunggu.append((o, mode))
            continue
        if arah == "mundur":
            # Jar bebas menguasai fi'il sebelumnya (إليهم ربهم -> إليهم milik فأوحى).
            t, r = _bangun_kata_mentah(o, terakhir[1].batang)
            kartu, _ = terakhir
            gabung = list(kartu.get("ar", [])) + t
            fitur = kartu.setdefault("_fitur", {})
            fitur.setdefault("gabung_belakang", []).append(o.teks)
            tanpa = fitur.setdefault("tanpa_sambung", [])
            index = len(gabung) - len(t) - 1          # batas fi'il|jar (atau jar|jar)
            if index not in tanpa:
                tanpa.append(index)
            # `sambung()` membersihkan penanda sesaat. Terapkan ulang semua batas
            # jar mandiri yang sudah tercatat sebelum menyambung lagi.
            for idx in tanpa:
                if 0 <= idx < len(gabung):
                    gabung[idx]["_tanpa_sambung"] = True
            kartu["ar"] = sambung(gabung)
            kartu.setdefault("_ragu", []).append({
                "jenis": "perlu_ahli",
                "alasan": "frasa gabung " + o.teks + ": cek terjemah keseluruhan frase",
            })
            lama = catatan_terjemah_lama(o, s, a)
            if lama:
                kartu["_ragu"].append({"jenis": "perlu_ahli", "alasan": lama})
            continue

        berikut = nxt.batang if nxt else None
        mentah, ragu = [], []
        tanpa = []
        for awal, mode in menunggu:
            t, r = _bangun_kata_mentah(awal, o.batang, sebagai_awalan=(mode == "ma"))
            # Partikel mandiri (jar MAUPUN إِنَّ/هَلْ/قَدْ/لَمْ/لَا/مَا/...) tidak
            # menyambung ke isim setelahnya; awalan ب/ك/ل/و/ف/لِ/ٱلـ tetap menyambung.
            if adalah_kata_bebas(awal) and t:
                tanpa.append(len(mentah) + len(t) - 1)
                t[-1]["_tanpa_sambung"] = True
            mentah.extend(t)
            ragu.extend(r)
        t, r = _bangun_kata_mentah(o, berikut)
        mentah.extend(t)
        ragu.extend(r)
        tokens = sambung(mentah)
        if menunggu:
            ragu.append(("perlu_ahli",
                         "awalan gabung " + " ".join(x.teks for x, _ in menunggu)
                         + ": cek terjemah keseluruhan frase"))
            for awal, _ in menunggu:
                lama = catatan_terjemah_lama(awal, s, a)
                if lama:
                    ragu.append(("perlu_ahli", lama))
        if getattr(o, "ragu_bg", False):
            ragu.append(("perlu_ahli", "huruf di akhir ayat: latar tidak bisa diambil dari kata berikutnya"))
        shape, why = tentukan_shape(o, override)
        if why:
            ragu.append(("perlu_ahli", why))
        p = i + 1
        cid = f"S{s:03d}A{a:03d}W{w:03d}P{p:05d}"
        kartu = {"id": cid, "surah": s, "ayat": a, "kata": w, "bg": bg[i]}
        if shape != "kotak":
            kartu["shape"] = shape
        kartu["ar"] = tokens
        for kolom, nilai in override["per_id"].get(cid, {}).items():
            kartu[kolom] = nilai
        wajib = ["ind", "eng", "amil", "irab", "circle"]
        # Kunci konteks lebih spesifik daripada teks: kata yang sama boleh
        # punya terjemah berbeda pada ayat berbeda (mis. ٱلَّذِينَ di S001/S002).
        d = dasar.get(f"{s}|{a}|{w}") or dasar.get(o.teks)
        if d:
            kartu["ind"], kartu["eng"] = d["ind"], d["eng"]
            wajib = ["amil", "irab", "circle"]
        if any(r[0] == "mahall" for r in ragu):
            wajib.append("warna")
        kartu["_isi_ai"] = wajib
        kartu["_fitur"] = {
            "teks": o.teks, "grup": o.grup(), "pos": o.batang.pos, "lemma": o.batang.lem,
            "akar": o.batang.akar, "status": status_batang(o.batang),
            "tag": o.batang.tag,
            "segmen": [{"teks": x.teks, "pos": x.pos, "tag": x.tag} for x in o.segs],
            "prefiks_gabung": [x.teks for x, _ in menunggu],
            "tanpa_sambung": tanpa,
            "mudhoroah": ((pecah_mudhoroah(o.batang.teks) or (None, None))[0]
                          if ialah_mudhori(o.batang) else None),
        }
        if ragu:
            kartu["_ragu"] = [{"jenis": j, "alasan": r} for j, r in ragu]
        kartu_s.append(kartu)
        terakhir = (kartu, o)
        menunggu = []
    return hasil


def cmd_kerangka(args):
    kata = muat_data(args)
    dasar = baca_json(args.dasar) if args.dasar else {}
    hasil = bangun_semua(kata, muat_override(args.override), dasar)
    ringkas, gagal = Counter(), 0
    for s in pilih_surah(args.surah):
        if s not in hasil:
            print(f"S{s:03d}: GALAT: surah tidak ada di data QAC")
            gagal += 1
            continue
        kartu = hasil[s]
        tulis_json(jalur(args, "kerangka", f"S{s:03d}.json"), {"skema": SKEMA, "stickers": kartu})
        for c in kartu:
            for r in c.get("_ragu", []):
                ringkas[r["jenis"]] += 1
        print(f"S{s:03d}: {sum(1 for c in kartu if 'kata' in c)} kata -> kerangka/S{s:03d}.json")
    print("Penanda ragu:", dict(ringkas) or "tidak ada")
    return 1 if gagal else 0


def cmd_templat(args):
    for s in pilih_surah(args.surah):
        path = jalur(args, "kerangka", f"S{s:03d}.json")
        if not os.path.isfile(path):
            print(f"S{s:03d}: GALAT: kerangka tidak ada: {path}")
            return 1
        kerangka = baca_json(path)
        daftar = []
        for c in kerangka["stickers"]:
            if "_isi_ai" not in c:
                continue
            d = {"id": c["id"]}
            for kolom in c["_isi_ai"]:
                # "?" pada amil = belum diisi; isi dengan id, null (tanpa amil), atau "maknawi:..."
                d[kolom] = {"ind": "", "eng": "", "irab": "", "amil": "?"}.get(kolom)
            daftar.append(d)
        tulis_json(jalur(args, "keputusan", f"S{s:03d}.templat.json"), daftar)
        print(f"S{s:03d}: {len(daftar)} entri -> keputusan/S{s:03d}.templat.json")
    return 0


def valid_terjemah(v, n_ar):
    """Terjemah harus satu teks; daftar dirender plugin sebagai "a,b" -> ditolak."""
    return isinstance(v, str) and bool(v.strip())


def amil_sah(a, ids):
    return a is None or a in ids or str(a).startswith("maknawi:")


def terapkan_keputusan(c, d, ids):
    """Terapkan keputusan `d` ke salinan kartu `c`.

    Mengembalikan (kartu_baru, fatal, kurang):
      fatal  = isian rusak (warna/circle tidak sah, panjang beda, amil tak ada, daftar)
      kurang = kolom wajib yang masih kosong
    """
    c = dict(c)
    fatal, kurang = [], []
    wajib = c["_isi_ai"]
    cid = c["id"]
    circle = d.get("circle")
    if circle is not None and circle != "" and (not isinstance(circle, str) or circle not in CIRCLE):
        fatal.append(f"{cid}: `circle` tidak sah: {circle!r} (kuning/hijau/merah/null)")
    circles = d.get("circles")
    if circles is not None:
        if not isinstance(circles, list) or any(x not in CIRCLE for x in circles):
            fatal.append(f"{cid}: `circles` tidak sah: {circles!r} (daftar kuning/hijau/merah)")
        else:
            urutan = {w: i for i, w in enumerate(PRIORITAS_CIRCLE)}
            c["circles"] = sorted(set(circles), key=lambda w: urutan.get(w, 99))
            if c["circles"]:
                c["circle"] = c["circles"][0]   # selalu turunan prioritas, bukan isian bebas
    for kolom in ("ind", "eng", "irab", "circle", "catatan"):
        if d.get(kolom) not in (None, ""):
            c[kolom] = d[kolom]
    if "amil" in d and d["amil"] != "?":              # null sah = tanpa amil
        c["amil"] = d["amil"]
    if "warna" in d and d["warna"] not in (None, ""):
        v = d["warna"]
        if not isinstance(v, list):
            fatal.append(f"{cid}: `warna` harus berupa daftar warna font")
        elif len(v) != len(c["ar"]):
            fatal.append(f"{cid}: panjang `warna` != `ar`")
        else:
            # null pada `warna` = pakai warna dari kerangka (tidak diubah)
            buruk = [x for x in v if x is not None and
                     (not isinstance(x, str) or (x not in WARNA_FONT and x != ""))]
            if buruk:
                fatal.append(f"{cid}: `warna` memakai nama warna tidak dikenal: {buruk[:3]!r} "
                             "(hitam/hijau/merah/kuning)")
            else:
                c["ar"] = [dict(t, color=w) if w else t for t, w in zip(c["ar"], v)]
    for kolom in ("ind", "eng"):
        v = c.get(kolom)
        if isinstance(v, list):
            fatal.append(f"{cid}: `{kolom}` berupa daftar; tulis satu teks "
                         "(plugin merender daftar sebagai 'a,b')")
        elif kolom in wajib and not valid_terjemah(v, len(c["ar"])):
            kurang.append(f"{cid}: `{kolom}` kosong")
    if "amil" in wajib:
        if "amil" not in c:
            kurang.append(f"{cid}: `amil` belum diisi (pakai null bila tanpa amil)")
        elif not amil_sah(c["amil"], ids):
            fatal.append(f"{cid}: `amil` menunjuk id yang tidak ada: {c['amil']}")
    if "irab" in wajib and not c.get("irab"):
        kurang.append(f"{cid}: `irab` kosong")
    return c, fatal, kurang


def jadikan_draf(c):
    """Kartu belum lengkap: tetap ikut keluar (urutan & P utuh), diberi penanda `draf`."""
    c = dict(c)
    c["draf"] = True
    return c


def bersihkan(c):
    bersih = {k: v for k, v in c.items() if not k.startswith("_")}
    # Petunjuk penyambung dipertahankan untuk validator dan renderer.
    fitur = c.get("_fitur") or {}
    petunjuk = {k: fitur[k] for k in ("tanpa_sambung", "gabung_belakang", "prefiks_gabung") if k in fitur}
    if petunjuk:
        bersih["_fitur"] = petunjuk
    return bersih


def berkas_keputusan(args, s, banyak):
    """Satu berkas per surah; pola 'Snnn' / folder dipakai bila banyak surah."""
    if not args.keputusan:
        return jalur(args, "keputusan", f"S{s:03d}.json")
    p = args.keputusan
    if os.path.isdir(p) or p.endswith(("/", "\\")):
        return os.path.join(p, f"S{s:03d}.json")
    if any(x in p for x in ("Snnn", "{s:03d}", "{s}", "%03d")):
        return (p.replace("Snnn", f"S{s:03d}").replace("{s:03d}", f"{s:03d}")
                 .replace("{s}", str(s)).replace("%03d", f"{s:03d}"))
    if banyak > 1:
        sys.exit(f"--keputusan {p!r} adalah satu berkas untuk {banyak} surah; "
                 "pakai pola per surah (mis. out/keputusan/Snnn.json) atau folder keputusan")
    return p


def baca_keputusan(path):
    """Kembalikan (dict id->entri, pesan galat); id ganda ditolak."""
    isi = baca_json(path)
    if not isinstance(isi, list):
        return {}, "isi berkas keputusan harus berupa daftar entri"
    keluar = {}
    for d in isi:
        if not isinstance(d, dict):
            return {}, "ada entri keputusan yang bukan objek JSON"
        cid = d.get("id")
        if not isinstance(cid, str) or not cid:
            return {}, "ada entri keputusan tanpa `id`"
        if cid in keluar:
            return {}, f"id keputusan ganda: {cid}"
        keluar[cid] = d
    return keluar, None


def cmd_gabung(args):
    gagal = 0
    surah = pilih_surah(args.surah)
    berkas_keputusan_semua = [berkas_keputusan(args, s, len(surah)) for s in surah]
    for s, berkas in zip(surah, berkas_keputusan_semua):
        path_kerangka = jalur(args, "kerangka", f"S{s:03d}.json")
        if not os.path.isfile(path_kerangka):
            print(f"S{s:03d}: GALAT: kerangka tidak ada: {path_kerangka}")
            gagal += 1
            continue
        kerangka = baca_json(path_kerangka)
        if not os.path.isdir(os.path.dirname(os.path.abspath(berkas))):
            print(f"S{s:03d}: GALAT: folder keputusan tidak ada: {berkas}")
            gagal += 1
            continue
        if not os.path.isfile(berkas):
            print(f"S{s:03d}: berkas keputusan tidak ada: {berkas}")
            gagal += 1
            continue
        keputusan, kesalahan = baca_keputusan(berkas)
        if kesalahan:
            print(f"S{s:03d}: DITOLAK. {kesalahan}")
            gagal += 1
            continue
        ids = {c["id"] for c in kerangka["stickers"]}
        keluar, tanpa_keputusan, salah, draf = [], [], [], 0

        for c in kerangka["stickers"]:
            if "_isi_ai" not in c:
                keluar.append(c)
                continue
            d = keputusan.get(c["id"])
            if d is None:
                tanpa_keputusan.append(c["id"])
                if args.sebagian:
                    keluar.append(jadikan_draf(c))
                    draf += 1
                continue
            baru, fatal, kurang = terapkan_keputusan(c, d, ids)
            if fatal:
                salah.extend(fatal)
                if args.sebagian:           # jangan dibuang: pakai kerangka apa adanya
                    keluar.append(jadikan_draf(c))
                    draf += 1
                continue
            if kurang:
                if args.sebagian:           # isian sebagian dipertahankan, ditandai draf
                    baru = jadikan_draf(baru)
                    draf += 1
                else:
                    salah.extend(kurang)
                    continue
            keluar.append(baru)

        if (tanpa_keputusan or salah) and not args.sebagian:
            print(f"S{s:03d}: DITOLAK. {len(tanpa_keputusan)} kata tanpa keputusan, {len(salah)} salah isi.")
            for m in (salah[:15] + [f"{x}: tidak ada keputusan" for x in tanpa_keputusan[:15]]):
                print("  -", m)
            gagal += 1
            continue

        final = [bersihkan(c) for c in keluar]
        tulis_json(jalur(args, "final", f"S{s:03d}.json"), {"skema": SKEMA, "stickers": final})
        print(f"S{s:03d}: {len(final)} kartu -> final/S{s:03d}.json "
              f"({draf} draf, {len(salah)} salah isi dilewati)")
        if args.sebagian:
            for m in salah[:10]:
                print("  peringatan:", m)
    return 1 if gagal else 0


WARNA_FONT = {"hitam", "hijau", "merah", "kuning"}
FILL = {"kuning", "hijau", "merah", "putih", "coklat"}
BG = {"coklat", "ungu", "abu", "putih"}
SHAPE = {"kotak", "oval", "daun", "lingkaran"}
CIRCLE = {"kuning", "hijau", "merah"}
PRIORITAS_CIRCLE = ("hijau", "merah", "kuning")
KATA_IRAB = [("marfu", "hitam"), ("manshub", "hijau"), ("majrur", "kuning"), ("majzum", "merah")]
RE_ID = re.compile(r"^S\d{3}A\d{3}W\d{3}P\d{5}$")
RE_NO = re.compile(r"^S\d{3}A\d{3}_NO$")
RE_TATWEEL_HIASAN = re.compile(f"{TATWEEL}(?![{MARK}])")
RE_IRAB_JAR = re.compile(r"^(majrur|jar)\b")
RE_IRAB_NASHAB = re.compile(r"^(manshub|nashab)\b")
RE_IRAB_JAZM = re.compile(r"^majzum\b")
RE_PENGIKUT = re.compile(r"na't|badal|ma'thuf|mudhaf ilaih|mahall jar|pengikut")


def turunkan_circle(c, kartu=None):
    """Turunan konservatif aturan Kodifikasi §3.4 (jar=kuning, nashab=hijau,
    jazm=merah; prioritas hijau). Dipakai untuk PERINGATAN, bukan menimpa
    keputusan manusia: aturan tidak cukup untuk menentukan circle otomatis.
    """
    ar = c.get("ar") or []
    if ar and all(t.get("type") == "pill" for t in ar):
        return None, "kartu pill-pengaruh-saja"
    irab = str(c.get("irab") or "")
    if "mudhaf" not in irab and RE_PENGIKUT.search(irab):
        return None, "kata pengikut tanpa circle"
    pengaruh = []
    for x in kartu or []:
        if x.get("amil") != c.get("id") or x.get("id") == c.get("id"):
            continue
        if x.get("jenis") == "nomor-ayat":
            continue
        y = str(x.get("irab") or "")
        # na't/badal/ma'thuf adalah kata pengikut: bukan pengaruh amil (§3.5)
        if "mudhaf" not in y and RE_PENGIKUT.search(y):
            continue
        if RE_IRAB_JAR.match(y):
            pengaruh.append("kuning")
        elif RE_IRAB_NASHAB.match(y) or y.startswith("fi'il amr"):
            pengaruh.append("hijau")
        elif RE_IRAB_JAZM.match(y):
            pengaruh.append("merah")
    # Partikel mandiri yang digabung jadi awalan ikut memberi warna pada kartu
    # yang ditempelinya (mis. إِنْ → merah pada تَنصُرُوا۟).
    if (c.get("_fitur") or {}).get("prefiks_gabung"):
        y = str(c.get("irab") or "")
        if RE_IRAB_JAR.match(y):
            pengaruh.append("kuning")
        elif RE_IRAB_NASHAB.match(y):
            pengaruh.append("hijau")
        elif RE_IRAB_JAZM.match(y):
            pengaruh.append("merah")
    # Satu amil boleh menguasai beberapa kata dengan status berbeda, misalnya
    # hijau (nashab) sekaligus merah (jazm). Kembalikan semua yang terbukti,
    # bukan hanya satu warna prioritas.
    harapan = [x for x in ("hijau", "merah", "kuning") if x in pengaruh]
    alasan = []
    if "hijau" in pengaruh:
        alasan.append("nashab (awalan gabung atau kata berikutnya)")
    if "merah" in pengaruh:
        alasan.append("jazm (awalan gabung atau kata berikutnya)")
    if "kuning" in pengaruh:
        alasan.append("jar (awalan gabung atau kata berikutnya)")
    if harapan:
        return harapan, " + ".join(alasan)
    if irab.startswith("marfu'"):
        return None, "amil rafa' saja"
    return None, None


def periksa_token(t, e):
    tipe = t.get("type")
    teks = t.get("text", "")
    if not teks.strip(ZWJ + TATWEEL + " "):
        e(f"token kosong/hanya penyambung: {t}")
        return
    if tipe == "text":
        if t.get("color") not in WARNA_FONT:
            e(f"token text tanpa warna sah: {t}")
    elif tipe == "pill":
        if t.get("fill") not in FILL:
            e(f"pill fill tidak sah: {t}")
        if t.get("fill") == "coklat" and t.get("border") != "putih":
            e(f"pill coklat tanpa border putih: {teks}")
        if t.get("fill") == "putih" and t.get("border"):
            e(f"pill putih tidak boleh berborder: {teks}")
        if t.get("fill") == "coklat" and t.get("color") not in WARNA_FONT:
            e(f"pill coklat tanpa warna font: {teks}")
    else:
        e(f"type tidak dikenal: {t}")
        return
    # Tatweel hanya sah sebagai pembawa harakat (diikuti tanda). Selebihnya hiasan:
    # penyambung antar-token harus ZWJ.
    if RE_TATWEEL_HIASAN.search(teks):
        e(f"tatweel hiasan (pakai ZWJ untuk menyambung): {teks}")
    if teks.strip(ZWJ + TATWEEL) and RE_AWAL_MARK.match(teks.lstrip(ZWJ)):
        e(f"token diawali harakat tanpa pembawa tatweel: {teks}")
    if ZWJ + ZWJ in teks:
        e(f"ZWJ ganda: {teks}")


def periksa_sambungan(ar, w, tanpa=()):
    """Peringatan bila ZWJ di batas token tidak sesuai kaidah penyambungan."""
    tanpa = set(tanpa or [])
    for i, (a, b) in enumerate(zip(ar, ar[1:])):
        ta, tb = a.get("text", ""), b.get("text", "")
        if i in tanpa:
            if ta.endswith(ZWJ) or tb.startswith(ZWJ):
                w(f"batas {i} sengaja tanpa sambung, tapi ZWJ masih ada: {ta} | {tb}")
            continue
        bawa = bool(RE_AWAL_MARK.match(tb.replace(ZWJ, "")))
        perlu = perlu_sambung(ta, TATWEEL + tb if bawa else tb)
        ada_kiri = ta.endswith(ZWJ)
        ada_kanan = tb.startswith(ZWJ) or tb.startswith(TATWEEL)
        if perlu and not ada_kiri:
            w(f"sambungan hilang di akhir token: {ta} | {tb}")
        elif perlu and not ada_kanan:
            w(f"sambungan hilang di awal token: {ta} | {tb}")
        elif not perlu and (ada_kiri or tb.startswith(ZWJ)):
            w(f"ZWJ berlebih (huruf tidak menyambung): {ta} | {tb}")


def periksa_kartu(c, ids, err, war, sebagian=False, kartu=None):
    cid = c.get("id", "?")
    e = lambda m: err.append(f"{cid}: {m}")
    w = lambda m: war.append(f"{cid}: {m}")
    if not (RE_ID.match(cid) or RE_NO.match(cid)):
        e("id tidak sesuai pola")
    if c.get("bg") not in BG:
        e(f"bg tidak sah: {c.get('bg')!r}")
    if c.get("shape", "kotak") not in SHAPE:
        e(f"shape tidak sah: {c.get('shape')!r}")
    if "circle" in c and c["circle"] is not None and (
            not isinstance(c["circle"], str) or c["circle"] not in CIRCLE):
        e(f"circle tidak sah: {c['circle']!r} (kuning/hijau/merah/null)")
    if "circles" in c and (
            not isinstance(c["circles"], list) or
            any(x not in CIRCLE for x in c["circles"]) or
            len(c["circles"]) != len(set(c["circles"]))):
        e(f"circles tidak sah: {c['circles']!r} (daftar unik kuning/hijau/merah)")
    ar = c.get("ar") or []
    if not ar:
        e("ar kosong")
    for t in ar:
        periksa_token(t, e)
    periksa_sambungan(ar, w, (c.get("_fitur") or {}).get("tanpa_sambung") or [])

    draf = bool(c.get("draf"))
    if draf:
        # kartu draf: isian wajib boleh kosong, tetapi hanya di mode --sebagian
        (w if sebagian else e)("kartu masih draf (isian belum lengkap)")
    nomor = c.get("jenis") == "nomor-ayat"

    for kolom in ("ind", "eng"):
        v = c.get(kolom)
        if isinstance(v, list):
            e(f"{kolom} berupa daftar (plugin merender 'a,b'); tulis satu teks")
        elif not nomor and not draf and not v:
            e(f"{kolom} kosong")

    if nomor or draf or not RE_ID.match(cid):
        return
    a = c.get("amil", "__kosong__")
    if a == "__kosong__":
        e("amil tidak ada")
    elif a is not None and not (a in ids or str(a).startswith("maknawi:")):
        w(f"amil menunjuk id di luar berkas: {a}")
    irab = c.get("irab", "")
    if not irab:
        e("irab kosong")
    stem = next((t for t in ar if t["type"] == "text"), None)
    if irab and stem:
        for kata, warna in KATA_IRAB:
            if irab.startswith(kata):
                if stem["color"] != warna:
                    w(f"irab '{kata}' tetapi warna stem {stem['color']} (harusnya {warna})")
                break
        else:
            if irab.startswith("fi'il amr") and stem["color"] != "merah":
                w(f"fi'il amr tetapi warna stem {stem['color']}")
    ada = [x for x in (c.get("circles") or []) if x in CIRCLE]
    if c.get("circle") and c["circle"] not in ada:
        ada.insert(0, c["circle"])
    if ada and ar and all(t.get("type") == "pill" for t in ar):
        w("circle pada kartu yang seluruhnya pill")
    harapan, alasan = turunkan_circle(c, kartu)
    if harapan and not ada:
        w(f"circle {'+'.join(harapan)} belum ditentukan ({alasan}; Kodifikasi §3.4)")
    elif ada and alasan and not harapan:
        w(f"circle {'+'.join(ada)} pada {alasan} (Kodifikasi §3.4)")
    elif ada and harapan and set(ada) != set(harapan):
        w(f"circle {'+'.join(ada)} berbeda dari turunan aturan {'+'.join(harapan)} ({alasan})")


def cmd_periksa(args):
    kode = 0
    surah = pilih_surah(args.surah)
    folder = jalur(args, "final")
    if not os.path.isdir(folder):
        print(f"GALAT: folder {folder} tidak ada. Jalankan: alur_qac.py gabung --surah ...")
        return 1
    for s in surah:
        path = jalur(args, "final", f"S{s:03d}.json")
        if not os.path.isfile(path):
            print(f"S{s:03d}: GALAT: berkas final tidak ada: {path}")
            kode = 1
            continue
        try:
            isi = baca_json(path)
        except SystemExit as exc:
            print(f"S{s:03d}: GALAT: {exc}")
            kode = 1
            continue
        if not isinstance(isi, dict) or not isinstance(isi.get("stickers"), list):
            print(f"S{s:03d}: GALAT: struktur {path} salah (objek dengan `stickers`: daftar)")
            kode = 1
            continue
        data = isi["stickers"]
        if any(not isinstance(x, dict) for x in data):
            print(f"S{s:03d}: GALAT: ada kartu yang bukan objek JSON")
            kode = 1
            continue
        ids = {c.get("id") for c in data}
        err, war = [], []
        if len(ids) != len(data):
            err.append("id ganda")
        kata = [c for c in data if RE_ID.match(str(c.get("id", "")))]
        urut = [int(c["id"][-5:]) for c in kata]
        if not args.sebagian and any(b - a != 1 for a, b in zip(urut, urut[1:])):
            err.append("nilai P tidak berurutan tanpa lompatan (pakai --sebagian untuk berkas parsial)")
        for c in data:
            periksa_kartu(c, ids, err, war, sebagian=args.sebagian, kartu=data)
        # v2.4: amil di tengah ayat wajib bersatu dengan kotak kata yang dikuasainya
        for j, c in enumerate(data):
            ar = c.get("ar") or []
            nxt = data[j + 1] if j + 1 < len(data) else None
            if (not ar or all(t.get("type") == "pill" for t in ar)) and nxt:
                if (c.get("ayat") == nxt.get("ayat")
                        and RE_ID.match(str(c.get("id", "")))):
                    war.append(f"{c.get('id')}: amil berdiri sendiri di tengah ayat; "
                               "seharusnya digabung sebagai awalan (v2.4)")
            teks = strip("".join(t.get("text", "") for t in ar))
            if (teks in ("ما", "وما") and nxt and c.get("ayat") == nxt.get("ayat")):
                war.append(f"{c.get('id')}: `مَا` REL berdiri sendiri di tengah ayat; "
                           "seharusnya digabung sebagai awalan (v2.4)")
        # v2.4: huruf mudāra‘ah wajib jadi pill coklat berborder putih
        for c in data:
            irab = str(c.get("irab") or "")
            if not re.search(r"mudhari|mudhori", irab, re.I):
                continue
            ar = c.get("ar") or []
            j = next((k for k, t in enumerate(ar) if t.get("type") == "text"), None)
            if j is None:
                continue
            huruf = strip(ar[j].get("text"))[:1]
            if huruf not in HURUF_MUDHOROAH:
                continue
            seb = ar[j - 1] if j > 0 else None
            seb_dasar = strip(seb.get("text")) if seb else ""
            # Akar fi'il juga bisa diawali أ/ن/ي/ت (mis. يَأْتِي), jadi pill
            # mudāra‘ah dikenali dari bentuknya (satu huruf + harakat), bukan
            # dari kesamaan huruf dengan token text sesudahnya.
            if not (seb and seb.get("type") == "pill" and seb.get("fill") == "coklat"
                    and seb.get("border") == "putih" and len(seb_dasar) == 1
                    and seb_dasar in HURUF_MUDHOROAH):
                err.append(f"{c.get('id')}: huruf mudāra‘ah belum jadi pill coklat "
                           "berborder putih (v2.4)")
            elif seb.get("color") and ar[j].get("color") and seb["color"] != ar[j]["color"]:
                err.append(f"{c.get('id')}: warna pill mudāra‘ah beda dari i'rab fi'il (v2.4)")
        print(f"S{s:03d}: {len(data)} kartu, {len(err)} galat, {len(war)} peringatan")
        for m in err[:20]:
            print("  GALAT:", m)
        for m in war[:10]:
            print("  peringatan:", m)
        kode = kode or (1 if err else 0)
    return kode


def baca_tanzil(path):
    """Format baris `surah|ayat|teks`; baris `#` dilewati."""
    ayat = {}
    tanda = re.compile("^[\u0600-\u0605\u06D6-\u06DC\u06DE-\u06EA\u06E4\u06E7\u06E8\u06EA-\u06ED\u08D3-\u08FF\u06DD\u06E9\u0640]+$")
    with open(path, encoding="utf-8-sig") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            p = line.split("|", 2)
            if len(p) != 3:
                continue
            teks = unicodedata.normalize("NFC", p[2])
            kata = [x for x in teks.split() if not tanda.match(x)]
            ayat[(int(p[0]), int(p[1]))] = kata
    return ayat


def cmd_banding(args):
    kata = muat_data(args)
    tanzil = baca_tanzil(args.tanzil)
    per_ayat = {}
    for (s, a, w), segs in kata.items():
        per_ayat.setdefault((s, a), []).append("".join(x.teks for x in segs))
    sama = beda_harakat = beda_lain = jumlah_beda = 0
    contoh = []
    surah_ada = {s for s, _ in tanzil}          # bandingkan hanya surah yang ada di berkas Tanzil
    for kunci, qac in per_ayat.items():
        if kunci[0] not in surah_ada:
            continue
        tz = tanzil.get(kunci)
        if tz is None:
            contoh.append(f"{kunci}: tidak ada di berkas Tanzil")
            jumlah_beda += 1
            continue
        if len(tz) != len(qac):
            jumlah_beda += 1
            contoh.append(f"{kunci}: jumlah kata QAC {len(qac)} != Tanzil {len(tz)}")
            continue
        for i, (x, y) in enumerate(zip(qac, tz), 1):
            y2 = y.replace(TATWEEL, "").replace(ZWJ, "")
            if x == y2:
                sama += 1
            elif strip(x) == strip(y2):
                beda_harakat += 1
                if len(contoh) < args.maks:
                    contoh.append(f"{kunci[0]}:{kunci[1]}:{i} harakat/tanda beda: QAC {x} | Tanzil {y2}")
            else:
                beda_lain += 1
                if len(contoh) < args.maks:
                    contoh.append(f"{kunci[0]}:{kunci[1]}:{i} huruf beda: QAC {x} | Tanzil {y2}")
    print(f"sama persis (tatweel diabaikan): {sama}")
    print(f"beda harakat/tanda saja       : {beda_harakat}")
    print(f"beda huruf                    : {beda_lain}")
    print(f"ayat dengan jumlah kata beda  : {jumlah_beda}")
    for m in contoh[:args.maks]:
        print("  ", m)
    return 0 if (beda_harakat + beda_lain + jumlah_beda) == 0 else 1


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", default="data", help="folder data unduhan (bawaan: data)")
    ap.add_argument("--keluar", default="out", help="folder keluaran (bawaan: out)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("fetch").set_defaults(fn=cmd_fetch)
    for nama, fn in (("kerangka", cmd_kerangka), ("templat", cmd_templat), ("gabung", cmd_gabung), ("periksa", cmd_periksa)):
        p = sub.add_parser(nama)
        p.add_argument("--surah", nargs="*",
                       help="nomor surah 1..114, 'semua', atau rentang '1-3' / '1,5-7' (bawaan: semua)")
        p.set_defaults(fn=fn)
        if nama == "kerangka":
            p.add_argument("--override", help="JSON aturan manual (lihat overrides.contoh.json)")
            p.add_argument("--dasar", help="JSON Database Kartu Dasar: {teks kata: {ind, eng}}; "
                                           "boleh pakai kunci konteks 'surah|ayat|kata'")
        if nama == "gabung":
            p.add_argument("--keputusan",
                           help="berkas keputusan per surah (bawaan: out/keputusan/Snnn.json); "
                                "boleh memakai pola Snnn/{s}/%03d atau folder untuk banyak surah")
        if nama in ("gabung", "periksa"):
            p.add_argument("--sebagian", action="store_true",
                           help="izinkan kata tanpa keputusan (ditandai draf) / P tidak berurutan")
    p = sub.add_parser("banding")
    p.add_argument("--tanzil", required=True, help="berkas teks Tanzil format surah|ayat|teks")
    p.add_argument("--maks", type=int, default=20, help="jumlah contoh selisih yang ditampilkan")
    p.set_defaults(fn=cmd_banding)
    args = ap.parse_args()
    sys.exit(args.fn(args))


if __name__ == "__main__":
    main()