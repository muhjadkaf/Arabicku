#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Uji unit stdlib untuk bagian deterministik `alur_qac.py`.

Jalankan dari folder python-sajad:
    PYTHONIOENCODING=utf-8 python -m unittest test_alur_qac.py

Semua berkas sementara dibuat dengan tempfile; keluaran `out/` tidak disentuh.
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.abspath(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

import alur_qac  # noqa: E402  (impor setelah sys.path disiapkan)

SKEMA = getattr(alur_qac, "SKEMA", "rumah-lam-alur-2")
SCRIPT = os.path.join(ROOT, "alur_qac.py")


def kartu(teks, ** lain):
    d = {"text": teks}
    d.update(lain)
    return d


def teks_hasil(daftar):
    return [t["text"] for t in daftar]


def tulis_json(path, isi):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf8") as fh:
        json.dump(isi, fh, ensure_ascii=False)


class AturanSambung(unittest.TestCase):
    """Paritas dengan uji-arabic.js; alur_qac.py adalah sumber kebenaran."""

    def test_perlu_sambung_arah(self):
        self.assertFalse(alur_qac.perlu_sambung("\u0627", "\u0628"))
        self.assertTrue(alur_qac.perlu_sambung("\u0628", "\u0627"))

    def test_sambung_waw_lam_fa(self):
        hasil = alur_qac.sambung([
            kartu("\u0648\u064E"), kartu("\u0671\u0644\u0652"),
            kartu("\u0641\u064E\u062A\u0652\u062D\u064F")
        ])
        self.assertEqual(teks_hasil(hasil), [
            "\u0648\u064E", "\u0671\u0644\u0652\u200D", "\u200D\u0641\u064E\u062A\u0652\u062D\u064F"
        ])

    def test_sambung_harakat_di_awal_token(self):
        hasil = alur_qac.sambung([
            kartu("\u0671\u0644"), kartu("\u0651\u064E\u0630\u0650\u064A\u0646\u064E")
        ])
        self.assertEqual(teks_hasil(hasil), [
            "\u0671\u0644\u200D", "\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E"
        ])

    def test_sambung_waw_tidak(self):
        hasil = alur_qac.sambung([
            kartu("\u0648\u064E"), kartu("\u0671\u0644\u0652\u0641\u064E\u062A\u0652\u062D\u064F")
        ])
        self.assertEqual(teks_hasil(hasil), [
            "\u0648\u064E", "\u0671\u0644\u0652\u0641\u064E\u062A\u0652\u062D\u064F"
        ])

    def test_sambung_hamzah_lepas(self):
        hasil = alur_qac.sambung([
            kartu("\u0628\u0650"), kartu("\u0621\u064E\u0627\u0645\u064E\u0646\u064F\u0648\u0627")
        ])
        self.assertEqual(teks_hasil(hasil), [
            "\u0628\u0650", "\u0621\u064E\u0627\u0645\u064E\u0646\u064F\u0648\u0627"
        ])

    def test_sambung_ulang_mengikuti_python(self):
        """Jangkar paritas dengan uji-arabic.js: bukan idempoten.

        Token berharakat di awal mendapat tatweel. Saat diproses ulang, tatweel itu
        dianggap teks biasa sehingga ZWJ ditambah di awal token tersebut.
        """
        asli = [kartu("\u0671\u0644"), kartu("\u0651\u064E\u0630\u0650\u064A\u0646\u064E")]
        sekali = alur_qac.sambung([dict(t) for t in asli])
        dua = alur_qac.sambung([dict(t) for t in sekali])
        self.assertEqual(teks_hasil(sekali), [
            "\u0671\u0644\u200D", "\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E"
        ])
        self.assertEqual(teks_hasil(dua), [
            "\u0671\u0644\u200D", "\u200D\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E"
        ])

    def test_sambung_tatweel_harakat_di_awal_token(self):
        """Jangkar paritas: tatweel yang sudah ada dipertahankan, ZWJ ditambah."""
        asli = [kartu("\u0628\u0650"), kartu("\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E")]
        sekali = alur_qac.sambung([dict(t) for t in asli])
        self.assertEqual(teks_hasil(sekali), [
            "\u0628\u0650\u200D", "\u200D\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E"
        ])
        dua = alur_qac.sambung([dict(t) for t in sekali])
        self.assertEqual(teks_hasil(dua), [
            "\u0628\u0650\u200D", "\u200D\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E"
        ])

    def test_sambung_zwj_internal_dibuang(self):
        hasil = alur_qac.sambung([kartu("\u0644\u200D\u0645\u064E"), kartu("\u0628\u0650")])
        self.assertEqual(teks_hasil(hasil), ["\u0644\u0645\u064E\u200D", "\u200D\u0628\u0650"])

    def test_angka_arab(self):
        self.assertEqual(alur_qac.arab_indic(123), "\u0661\u0662\u0663")


class Validasi(unittest.TestCase):
    def test_periksa_token_tatweel_hiasan_galat(self):
        err = []
        alur_qac.periksa_token(
            {"type": "text", "color": "hitam", "text": "\u0628\u0640"}, err.append)
        self.assertTrue(any("tatweel" in m for m in err), err)

    def test_periksa_token_tatweel_pembawa_sah(self):
        err = []
        alur_qac.periksa_token(
            {"type": "text", "color": "hitam", "text": "\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E"},
            err.append)
        self.assertEqual(err, [])

    def test_periksa_sambungan_zwj_hilang(self):
        war = []
        alur_qac.periksa_sambungan(
            [kartu("\u0628"), kartu("\u0627")], war.append)
        self.assertTrue(any("sambungan hilang" in m for m in war), war)

    def test_periksa_sambungan_zwj_lengkap(self):
        war = []
        alur_qac.periksa_sambungan(
            [kartu("\u0628\u200D"), kartu("\u200D\u0627")], war.append)
        self.assertEqual(war, [])


class PilihanSurah(unittest.TestCase):
    def test_pilih_surah(self):
        semua = list(range(1, 115))
        self.assertEqual(alur_qac.pilih_surah(None), semua)
        self.assertEqual(alur_qac.pilih_surah([]), semua)
        self.assertEqual(alur_qac.pilih_surah(["semua"]), semua)
        self.assertEqual(alur_qac.pilih_surah(["3", "1", "3", "2"]), [1, 2, 3])

    def test_pilih_surah_invalid(self):
        with self.assertRaises((ValueError, SystemExit)):
            alur_qac.pilih_surah(["abc"])


class ParsingDanKeluaran(unittest.TestCase):
    BARIS = [
        "# komentar: diabaikan",
        "1:1:1:1\t\u0628\u0650\u0633\u0645\u0650\tP\tPREP|P|LEM:\u0628\u0633\u0645",
        "1:1:2:1\t\u0627\u0644\u0644\u0651\u064E\u0647\u0650\tN\tN|GEN|LEM:\u0627\u0644\u0644\u0647",
        "",
        "# komentar lain",
        "1:1:3:1\t\u0627\u0653\tN\tN|LEM:\u0627\u0653",   # NFC: ا + مدة -> آ
    ]

    def _tulis_data(self, folder, nama):
        path = os.path.join(folder, nama)
        with open(path, "w", encoding="utf8") as fh:
            fh.write("\n".join(self.BARIS) + "\n")
        return path

    def test_parse_abaikan_komentar_dan_nfc(self):
        with tempfile.TemporaryDirectory() as d:
            data = alur_qac.parse(self._tulis_data(d, "contoh.txt"))
        self.assertEqual(list(data), [(1, 1, 1), (1, 1, 2), (1, 1, 3)])
        self.assertEqual(data[(1, 1, 3)][0].teks, "\u0622")

    def test_bangun_semua_deterministik(self):
        with tempfile.TemporaryDirectory() as d:
            a = alur_qac.parse(self._tulis_data(d, "a.txt"))
            b = alur_qac.parse(self._tulis_data(d, "b.txt"))
            ov = {"per_lemma": {}, "per_id": {}}
            pertama = alur_qac.bangun_semua(a, ov, {})
            kedua = alur_qac.bangun_semua(b, ov, {})
        self.assertEqual(
            json.dumps(pertama, ensure_ascii=False, sort_keys=True),
            json.dumps(kedua, ensure_ascii=False, sort_keys=True))

    def _siapkan_gabung(self, folder):
        cid = "S001A001W001P00001"
        tulis_json(os.path.join(folder, "kerangka", "S001.json"), {
            "skema": SKEMA,
            "stickers": [
                {"id": "S001A001_NO", "jenis": "nomor-ayat", "surah": 1, "ayat": 1,
                 "bg": "coklat", "shape": "lingkaran", "border": "putih", "ind": "", "eng": "",
                 "ar": [{"text": "\u0661", "type": "text", "color": "hitam"}]},
                {"id": cid, "surah": 1, "ayat": 1, "kata": 1, "bg": "coklat",
                 "ar": [{"text": "\u0628\u0650\u0633\u0645\u0650", "type": "text", "color": "hitam"}],
                 "_isi_ai": ["ind", "eng", "amil", "irab"]},
            ],
        })
        keputusan = os.path.join(folder, "keputusan.json")
        tulis_json(keputusan, [{
            "id": cid, "ind": "dengan nama", "eng": "in the name",
            "amil": None, "irab": "marfu",
        }])
        return keputusan

    def _jalankan_gabung(self, folder, keputusan):
        cmd = [sys.executable, "-I", SCRIPT, "--keluar", folder,
               "gabung", "--surah", "1", "--keputusan", keputusan]
        r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                           text=True, encoding="utf-8")
        self.assertEqual(r.returncode, 0, (r.stdout or "") + (r.stderr or ""))
        with open(os.path.join(folder, "final", "S001.json"), encoding="utf8") as fh:
            return fh.read()

    def test_gabung_deterministik_dan_skema(self):
        with tempfile.TemporaryDirectory() as d1, tempfile.TemporaryDirectory() as d2:
            hasil = []
            for folder in (d1, d2):
                keputusan = self._siapkan_gabung(folder)
                hasil.append(self._jalankan_gabung(folder, keputusan))
        self.assertEqual(hasil[0], hasil[1])
        data = json.loads(hasil[0])
        self.assertEqual(data.get("skema"), SKEMA)
        self.assertEqual(data["skema"], "rumah-lam-alur-2")
        self.assertEqual(len(data["stickers"]), 2)


if __name__ == "__main__":
    unittest.main()
