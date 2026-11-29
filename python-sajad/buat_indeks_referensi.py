# -*- coding: utf-8 -*-
"""Buat indeks referensi dari tujuh dataset final.

Keluaran:
  python-sajad/data/indeks-referensi-quran.json  -> referensi tersimpan (sumber kebenaran baru)
  viewer/referensi-data.js                       -> salinan untuk halaman referensi

Prinsip:
  * Teks Arab tidak disunting; semua contoh diambil apa adanya dari dataset.
  * Deskripsi pola memakai bukti (contoh id kartu), bukan dugaan.
  * I'rab yang ragu ditandai "untuk diskusi", bukan diputuskan di sini.
"""
import collections
import datetime
import json
import os
import sys

PY = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(PY)
sys.path.insert(0, PY)
import alur_qac as qac

FOLDER = os.path.join(PY, "out", "final")
REF_STANDAR = os.path.join(PY, "data", "referensi-standar.json")
KELUAR_JSON = os.path.join(PY, "data", "indeks-referensi-quran.json")
KELUAR_JS = os.path.join(ROOT, "viewer", "referensi-data.js")

SUMBER = [
    ("S001", "Al-Fatihah — diperbarui v2.4"),
    ("S002", "Al-Baqarah 1–5 — diperbarui v2.4"),
    ("S010", "Yunus — draf perlu ahli"),
    ("S012", "Yusuf — draf perlu ahli"),
    ("S014", "Ibrahim — draf perlu ahli"),
    ("S047", "Muhammad — draf perlu ahli"),
    ("F001", "Khutbah Sayyidah Fatimah — draf multi-agen"),
]

BATAS_CONTOH = 8
BATAS_CONTOH_POLA = 6

# Kata kunci latin supaya pola bisa dicari dengan mengetik "ali", "lam", "la".
KATA_KUNCI = {
    "على": "ali ala on jar",
    "علي": "ali ay ya jar",
    "إلى": "ila ala jar",
    "إلي": "ila ay ya jar",
    "ل": "lam jar",
    "لا": "la nafi nahi",
    "إلا": "illa istithna",
    "لآ": "la taukid",
    "إلآ": "illa istithna",
    "أن": "an nashab",
    "إن": "in nashab",
    "قد": "qad taukid",
    "لم": "lam jazm nahi",
    "من": "min jar",
    "في": "fi jar",
    "ال": "alif lam",
}


def baca(path):
    with open(path, encoding="utf8") as fh:
        return json.load(fh)


def tulis(path, isi, js=False):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf8") as fh:
        if js:
            fh.write("window.REFERENSI_DATA = ")
        json.dump(isi, fh, ensure_ascii=False, indent=1)
        if js:
            fh.write(";\n")
        else:
            fh.write("\n")


def dasar(teks):
    return qac.strip(teks or "")


def token_ringkas(t):
    """Bentuk token ringkas untuk dirender ulang di halaman referensi."""
    return {
        "t": t.get("text", ""),
        "y": t.get("type", "text"),
        "f": t.get("fill"),
        "w": t.get("color"),
        "b": t.get("border"),
    }


def contoh_kartu(c, key):
    return {
        "id": c["id"],
        "ds": key,
        "ayat": c.get("ayat"),
        "kata": c.get("kata"),
        "irab": c.get("irab") or "",
        "ind": c.get("ind") or "",
        "eng": c.get("eng") or "",
        "ar": [token_ringkas(t) for t in (c.get("ar") or [])],
    }


def harakat_lam(teks):
    if "لِ" in teks:
        return "kasrah"
    if "لَ" in teks or "لَا" in teks or "لآ" in teks:
        return "fathah"
    return "tanpa-harakat"


def tag_pola(t, nxt):
    """Tag pola untuk satu token; dipakai indeks kosakata, kalimat, dan contoh."""
    base = dasar(t.get("text", ""))
    fill = t.get("fill")
    teks = t.get("text", "")
    tag = []
    if base in ("على", "إلى"):
        tag += ["ali-ya", "ali:alif-maqsura"]
    if base in ("علي", "إلي"):
        tag += ["ali-ya", "ali:ya"]
    if base == "ل":
        if fill == "kuning":
            tag += ["lam-jar", "lam-jar:" + harakat_lam(teks)]
        elif harakat_lam(teks) == "fathah" and fill == "putih":
            tag += ["lam-putih"]
        else:
            tag += ["lam-lain"]
    if base in ("لا", "إلا", "لآ", "إلآ"):
        tag += ["la-satu-pill", "la:" + str(fill)]
    if fill == "coklat" and t.get("border") == "putih":
        if base in ("أ", "ن", "ي", "ت"):
            tag += ["dhamir-mudhoroah", "mudhoroah"]
        else:
            tag += ["dhamir-mudhoroah", "dhamir"]
    return tag


def utuh(tokens):
    """Teks tanpa ZWJ/tatweel: dipakai untuk pencarian dan rekonstruksi kalimat."""
    return "".join(t.get("text", "").replace(qac.ZWJ, "").replace(qac.TATWEEL, "")
                   for t in tokens)


def muat_dataset():
    hasil = []
    for key, label in SUMBER:
        d = baca(os.path.join(FOLDER, key + ".json"))
        hasil.append((key, label, d))
    return hasil


def muat_disetujui():
    ref = baca(REF_STANDAR)
    disetujui = set((ref.get("partikel") or {}).get("khusus") or {})
    for entri in ref.get("kalimat") or []:
        if entri.get("status") == "disetujui":
            disetujui.update(dasar(x) for x in entri.get("token") or [])
    return disetujui, ref


def bangun(dataset, disetujui):
    kosakata = {}
    kalimat = []
    contoh_pola = collections.defaultdict(list)
    hitung_pola = collections.Counter()

    for key, label, d in dataset:
        unit = "paragraf" if (d.get("settings") or {}).get("unit") == "paragraf" else "ayat"
        groups = collections.OrderedDict()
        for c in d.get("stickers", []):
            groups.setdefault(c.get("ayat"), []).append(c)

        for ayat, kartu in groups.items():
            kata = [c for c in kartu if "kata" in c]
            kata.sort(key=lambda c: c.get("kata", 0))
            if not kata:
                continue

            token_semua = []
            kartu_ids = []
            pola_kalimat = []
            terjemah = {"ind": "", "eng": ""}
            sumber_terjemah = "gabungan per kata"

            marker = [c for c in kartu if "kata" not in c]
            if marker and marker[0].get("terjemah_paragraf"):
                tp = marker[0]["terjemah_paragraf"]
                terjemah = {"ind": tp.get("ind", ""), "eng": tp.get("eng", "")}
                sumber_terjemah = "terjemah_paragraf"

            for c in kata:
                ar = c.get("ar") or []
                kartu_ids.append(c["id"])
                if sumber_terjemah == "gabungan per kata":
                    if c.get("ind"):
                        terjemah["ind"] = (terjemah["ind"] + " " + c["ind"]).strip()
                    if c.get("eng"):
                        terjemah["eng"] = (terjemah["eng"] + " " + c["eng"]).strip()

                for i, t in enumerate(ar):
                    base = dasar(t.get("text", ""))
                    if not base:
                        continue
                    nxt = dasar(ar[i + 1].get("text", "")) if i + 1 < len(ar) else ""
                    tag = tag_pola(t, nxt)
                    token_semua.append(base)
                    pola_kalimat.extend(tag)
                    ent = contoh_kartu(c, key)

                    e = kosakata.setdefault(base, {
                        "dasar": base,
                        "jenis": collections.Counter(),
                        "bentuk": collections.Counter(),
                        "fill": collections.Counter(),
                        "warna": collections.Counter(),
                        "border": collections.Counter(),
                        "dataset": collections.Counter(),
                        "irab": collections.Counter(),
                        "pola": collections.Counter(),
                        "jumlah": 0,
                        "contoh": [],
                        "semua_id": [],
                    })
                    e["jumlah"] += 1
                    e["jenis"][t.get("type", "text")] += 1
                    e["bentuk"][t.get("text", "")] += 1
                    e["fill"][str(t.get("fill"))] += 1
                    if t.get("color"):
                        e["warna"][str(t["color"])] += 1
                    if t.get("border"):
                        e["border"][str(t["border"])] += 1
                    e["dataset"][key] += 1
                    if c.get("irab"):
                        e["irab"][c["irab"]] += 1
                    e["pola"].update(tag)
                    e["semua_id"].append(c["id"])
                    if len(e["contoh"]) < BATAS_CONTOH:
                        e["contoh"].append(ent)

                    for g in tag:
                        hitung_pola[g] += 1
                        if len(contoh_pola[g]) < BATAS_CONTOH_POLA:
                            contoh_pola[g].append(ent)

            kalimat.append({
                "kunci": f"{key}A{int(ayat):03d}",
                "dataset": key,
                "label": label,
                "ayat": ayat,
                "unit": unit,
                "teks": " ".join(utuh(c.get("ar") or []) for c in kata),
                "token": token_semua,
                "kartu": kartu_ids,
                "terjemah": terjemah,
                "sumber_terjemah": sumber_terjemah,
                "pola": sorted(set(pola_kalimat)),
            })

    daftar_kosakata = []
    for base, e in kosakata.items():
        daftar_kosakata.append({
            "dasar": base,
            "kata_kunci": KATA_KUNCI.get(base, ""),
            "jenis": dict(e["jenis"]),
            "bentuk": [{"teks": t, "n": n} for t, n in e["bentuk"].most_common(12)],
            "fill": dict(e["fill"]),
            "warna": dict(e["warna"]),
            "border": dict(e["border"]),
            "dataset": dict(e["dataset"]),
            "irab": [{"teks": t, "n": n} for t, n in e["irab"].most_common(6)],
            "pola": sorted(e["pola"]),
            "jumlah": e["jumlah"],
            "status": "disetujui" if base in disetujui else "draf",
            "contoh": e["contoh"],
            "semua_id": e["semua_id"],
        })
    daftar_kosakata.sort(key=lambda x: (-x["jumlah"], x["dasar"]))

    for k in kalimat:
        k["pola"] = sorted(set(k["pola"]))
    return daftar_kosakata, kalimat, contoh_pola, hitung_pola


def pola_daftar(contoh, hitung):
    def ambil(tag, n=6):
        return contoh.get(tag, [])[:n]

    def jumlah(tag):
        return hitung.get(tag, 0)

    return [
        {
            "id": "ali-ya",
            "judul": "`عَلَى` berubah jadi `عَلَيْـ` — kapan alif jadi ya bertitik dua?",
            "kata_kunci": "ali ala ila ain ya on",
            "tanya": "Mana yang paling benar: `عَلَىٰ` atau `عَلَيْـ`? Jawabannya: dua-duanya benar, tapi tidak bisa ditukar.",
            "ringkas": "Alif maqsura `ى` dipakai sebelum isim eksplisit; bila yang mengikuti dhamir muttashil, ejaan Uthmani memakai `ي` berkasrah + ZWJ (`عَلَيْـ`, `إِلَيْـ`).",
            "penjelasan": [
                "Ini perubahan **ejaan (إملاء)**, bukan perubahan i'rab. Keduanya tetap huruf jar kuning.",
                "Teks Tanzil tidak diubah. Yang dicatat di sini hanyalah pola penyambungan token pada hasil kodifikasi.",
                "Pada contoh `عَلَيْـ｜هِمْ` dan `إِلَيْـ｜كَ`, ya bertitik dua menandakan alif maqsura bertemu dhamir. Pada `عَلَىٰ｜هُدًى` dan `إِلَىٰ｜رَجُلٍ`, alif maqsura tetap dipakai karena yang mengikuti isim.",
            ],
            "varian": [
                {
                    "nama": "Alif maqsura — sebelum isim eksplisit / mawshul",
                    "bentuk": ["عَلَىٰ", "عَلَى", "عَلَىٰٓ", "إِلَىٰ", "إِلَى", "إِلَىٰٓ"],
                    "dasar": ["على", "إلى"],
                    "jumlah": jumlah("ali:alif-maqsura"),
                    "kapan": "Maju ke isim yang disebut terus (termasuk `ٱللَّهِ`, `ٱلَّذِينَ`, `مَا`), bukan dhamir melekat.",
                    "contoh": ambil("ali:alif-maqsura"),
                },
                {
                    "nama": "Ya bertitik dua + kasrah — sebelum dhamir muttashil",
                    "bentuk": ["عَلَيْ‍", "إِلَيْ‍"],
                    "dasar": ["علي", "إلي"],
                    "jumlah": jumlah("ali:ya"),
                    "kapan": "Dhamir melekat langsung setelahnya: `ـهُمْ`, `ـكُمْ`, `ـهُ`, `ـنَا`, `ـهِنَّ`, `ـنَآ`. ZWJ dipakai pada batas sambung.",
                    "contoh": ambil("ali:ya"),
                },
            ],
            "kesimpulan": "Jangan menukar keduanya. Bila ada kalimat baru, cocokkan dulu apa yang mengikuti: dhamir → `عَلَيْـ/إِلَيْـ`; isim eksplisit → `عَلَى/إِلَى`.",
            "status": "pola diamati dari dataset; rincian i'rab tetap perlu ahli",
        },
        {
            "id": "lam-jar",
            "judul": "Huruf jar `لِ` berubah harakat jadi `لَ` — kapan?",
            "kata_kunci": "lam jar kasrah fathah dhamir",
            "tanya": "Mana yang paling benar: `لِ·` atau `لَ·`? Dua-duanya benar, tergantung yang mengikuti.",
            "ringkas": "`لِ` (kasrah) dipakai sebelum isim eksplisit. Sebelum dhamir muttashil, kasrah dibuka jadi fathah `لَ` untuk menghindari dua kasrah bertemu. Warna tetap kuning karena tetap huruf jar.",
            "penjelasan": [
                "Contoh `لِ·｜ٱللهِ` / `لِ·｜قَوْمٍ`: yang mengikuti isim, maka kasrah dipertahankan.",
                "Contoh `لَ·｜هُمْ` / `لَ·｜كُمْ` / `لَ·｜هُ`: yang mengikuti dhamir, maka harakat dibuka jadi fathah.",
                "Ini lam jar yang **sama**, bukan partikel lain. Jangan tertukar dengan `لَ` putih pada `لَقَدْ` (lihat pola `lam-putih`).",
            ],
            "varian": [
                {
                    "nama": "`لِ` kasrah — sebelum isim eksplisit",
                    "bentuk": ["لِ‍"],
                    "dasar": ["ل"],
                    "jumlah": jumlah("lam-jar:kasrah"),
                    "kapan": "Sebelum isim/mawshul yang disebut: `لِلَّهِ`, `لِقَوْمٍ`, `لِلَّذِينَ`.",
                    "contoh": ambil("lam-jar:kasrah"),
                },
                {
                    "nama": "`لَ` fathah — sebelum dhamir melekat",
                    "bentuk": ["لَ‍"],
                    "dasar": ["ل"],
                    "jumlah": jumlah("lam-jar:fathah"),
                    "kapan": "Sebelum `ـهُمْ`, `ـكُمْ`, `ـهُ`, `ـهِنَّ`, `ـنَآ`. Kasrah dibuka jadi fathah.",
                    "contoh": ambil("lam-jar:fathah"),
                },
            ],
            "kesimpulan": "Aturan praktisnya: isim → `لِ`; dhamir → `لَ`. Keduanya kuning. Kalau muncul `لَ` putih, itu bukan jar (lihat pola berikutnya).",
            "status": "pola diamati dari dataset; rincian i'rab tetap perlu ahli",
        },
        {
            "id": "lam-putih",
            "judul": "`لَ` putih bukan huruf jar",
            "kata_kunci": "lam putih taukid qasam la'in",
            "tanya": "Mengapa `لَقَدْ`, `لَسَٰحِرٌ`, `لَقُضِيَ` memakai `لَ` tapi tidak kuning?",
            "ringkas": "Lam pada contoh itu bukan huruf jar, melainkan lam taukid / jawab qasam / lam pada `إِن` bersyarat. Karena bukan amal jar, pill berwarna putih.",
            "penjelasan": [
                "Jangan disamakan dengan `لَ` kuning sebelum dhamir: sama-sama berbunyi `لَ`, tapi fungsinya beda.",
                "Ada juga lam dengan warna hijau/merah/coklat di dataset. Itu mengikuti i'rab kata yang dikuasainya dan **sengaja tidak diputuskan di sini** — masuk materi diskusi ahli.",
            ],
            "varian": [{
                "nama": "`لَ` putih — partikel bukan jar",
                "bentuk": ["لَ‍", "لَ"],
                "dasar": ["ل"],
                "jumlah": jumlah("lam-putih"),
                "kapan": "Sebelum fi'il/qasam seperti `لَقَدْ`, `لَقُضِيَ`, atau isim seperti `لَسَٰحِرٌ`. Bukan sebelum dhamir.",
                "contoh": ambil("lam-putih"),
            }],
            "kesimpulan": "Cek fungsi dulu, baru warnai. `لَ` + dhamir = kuning (jar); `لَ` + qasam/taukid = putih (bukan jar).",
            "status": "untuk diskusi — klasifikasi tiap lam perlu ditelaah ahli",
        },
        {
            "id": "la-satu-pill",
            "judul": "`لَا` / `إِلَّا` satu pill utuh, jangan `لـ` + `ا`",
            "kata_kunci": "la nafi nahi illa istithna putih merah hijau",
            "tanya": "Mana yang paling benar: memecah `لَا` jadi `لـ` + `ا`, atau membiarkan satu pill? Yang benar: satu pill utuh.",
            "ringkas": "Warna mengikuti fungsinya: nafi → putih, nahi (jazm) → merah, `لا النافية للجنس` dengan isim manshub → hijau. Yang dilarang adalah memecahnya menjadi dua pill.",
            "penjelasan": [
                "Di referensi F001 (`referensi-standar.json`) `لَا` dan `إِلَّا` ditetapkan **satu pill putih utuh**, walaupun anotasi peran menyebut kata 'jar'.",
                "Di dataset Al-Qur'an masih ada `لَا` merah untuk `لَا النَّاهِيَة` (`لَا يَفْعَلْ`) dan `لَا` hijau saat isimnya manshub. Ini perbedaan fungsi, bukan perbedaan ejaan.",
                "Batas antar partikel mandiri memakai `_fitur.tanpa_sambung`, bukan ZWJ penghubung. Contoh urutan benar: `أَنْ｜لَا｜إِلَهَ`.",
            ],
            "varian": [
                {
                    "nama": "`لَا` putih — nafi",
                    "dasar": ["لا", "لآ"],
                    "jumlah": jumlah("la:putih"),
                    "kapan": "Penafian biasa, termasuk `أَنْ لَا إِلَهَ` pada khutbah.",
                    "contoh": ambil("la:putih"),
                },
                {
                    "nama": "`لَا` merah — nahi / jazm",
                    "dasar": ["لا"],
                    "jumlah": jumlah("la:merah"),
                    "kapan": "Larangan sebelum fi'il mudhari' majzum: `لَا يَخْشَوْنَ`.",
                    "contoh": ambil("la:merah"),
                },
                {
                    "nama": "`لَا` hijau — isim manshub",
                    "dasar": ["لا", "إلآ"],
                    "jumlah": jumlah("la:hijau"),
                    "kapan": "`لَا النَّافِيَةُ لِلْجِنْس` atau `إِلَّا` sebelum fi'il manshub.",
                    "contoh": ambil("la:hijau"),
                },
            ],
            "kesimpulan": "Satu pill tetap; warnanya yang mengikuti amal. Untuk F001 pakai putih sesuai referensi standar.",
            "status": "putih = standar F001; variasi Al-Qur'an untuk diskusi",
        },
        {
            "id": "dhamir-mudhoroah",
            "judul": "Dhamir dan huruf mudāra‘ah tetap di belakang batang",
            "kata_kunci": "dhamir mudhoroah akhiran jamak mutsanna coklat",
            "tanya": "Di mana posisi dhamir dan huruf mudāra‘ah dalam satu kartu?",
            "ringkas": "Keduanya berupa pill coklat bertepi putih dan ditempatkan **sesudah** batang kata. Warna huruf mengikuti i'rab kata, bukan warna pill.",
            "penjelasan": [
                "Dhamir muttashil: `ـهُ`, `ـهُمْ`, `ـكُمْ`, `ـنَا`, `ـهَا` — melekat di akhir kata.",
                "Huruf mudāra‘ah: `أَـ`, `نَـ`, `يَـ`, `تَـ` — berada di awal fi'il tetapi tetap jadi pill tersendiri.",
                "Akhiran jamak/mutsanna `ـينَ`, `ـونَ`, `ـانِ` juga dipecah dan ditempatkan setelah batang.",
            ],
            "varian": [
                {
                    "nama": "Dhamir muttashil / akhiran",
                    "dasar": ["ـهُمْ", "ـكُمْ", "ـنَا", "ـينَ", "ـونَ", "ـانِ"],
                    "jumlah": jumlah("dhamir"),
                    "kapan": "Melekat setelah batang isim/fi'il; bukan partikel mandiri.",
                    "contoh": ambil("dhamir"),
                },
                {
                    "nama": "Huruf mudāra‘ah",
                    "dasar": ["أَ", "نَ", "يَ", "تَ"],
                    "jumlah": jumlah("mudhoroah"),
                    "kapan": "Awalan fi'il mudhari'; pill coklat bertepi putih, warna huruf mengikuti i'rab fi'il.",
                    "contoh": ambil("mudhoroah"),
                },
            ],
            "kesimpulan": "Urutan sumber tidak boleh dibalik: batang dulu, lalu dhamir/akhiran. Partikel mandiri boleh melebur ke kata setelahnya, tapi tetap tanpa ZWJ pada batasnya.",
            "status": "pola diamati dari dataset",
        },
    ]


def ringkasan(dataset, kosakata, kalimat, hitung):
    return {
        "dataset": [{"key": k, "label": lb, "kartu": len([c for c in d.get("stickers", []) if "kata" in c])}
                    for k, lb, d in dataset],
        "total_kartu_kata": sum(x["kartu"] for x in [{"kartu": len([c for c in d.get("stickers", []) if "kata" in c])} for _, _, d in dataset]),
        "total_kalimat": len(kalimat),
        "kosakata_unik": len(kosakata),
        "total_pill": sum(1 for _, _, d in dataset for c in d.get("stickers", [])
                          if "kata" in c for t in (c.get("ar") or []) if t.get("type") == "pill"),
        "pola": dict(hitung),
    }


def main():
    dataset = muat_dataset()
    disetujui, ref = muat_disetujui()
    kosakata, kalimat, contoh, hitung = bangun(dataset, disetujui)
    pola = pola_daftar(contoh, hitung)

    indeks = {
        "skema": "rumah-lam-indeks-referensi-1",
        "versi": "v2.5",
        "dibuat": datetime.datetime.now().isoformat(timespec="seconds"),
        "sumber": {
            "dataset": [k for k, _, _ in dataset],
            "referensi_standar": os.path.relpath(REF_STANDAR, ROOT).replace("\\", "/"),
            "spesifikasi": "SPESIFIKASI-STIKER-TUNGGAL.md v2.4",
        },
        "prinsip": [
            "Teks Arab Al-Qur'an tidak diubah dari Tanzil Uthmani; ini indeks dari hasil kodifikasi.",
            "Semua contoh diambil dari dataset yang sudah dibuat; tidak ada contoh yang dikarang.",
            "Yang ragu/i'rab ditandai 'untuk diskusi', bukan diputuskan sepihak.",
            "Kosakata berstatus 'disetujui' berasal dari referensi-standar.json; selebihnya 'draf'.",
        ],
        "ringkasan": ringkasan(dataset, kosakata, kalimat, hitung),
        "kosakata": kosakata,
        "kalimat": kalimat,
        "pola": pola,
    }

    tulis(KELUAR_JSON, indeks)
    tulis(KELUAR_JS, indeks, js=True)
    print("Ditulis:", KELUAR_JSON)
    print("Ditulis:", KELUAR_JS)
    print("kosakata:", len(kosakata), "kalimat:", len(kalimat), "pola:", len(pola))
    print("total token:", sum(x["jumlah"] for x in kosakata),
          "pill:", indeks["ringkasan"]["total_pill"])


if __name__ == "__main__":
    main()
