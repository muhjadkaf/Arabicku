// ============================================================================
// Rumah Lam - Stiker Arab
// Plugin Figma untuk membuat stiker permainan edukasi bahasa Arab dari
// keluaran alur_qac.py (out/final/Sxxx.json), plus penyuntingan teks Arab.
//
// Palet warna di bawah boleh diubah. Nama warna mengikuti JSON alur_qac.py:
//   font : hitam, hijau, merah, kuning
//   fill : kuning, hijau, merah, putih, coklat  (latar pill)
//   bg   : coklat, ungu, abu, putih             (latar kartu)
//   circle: kuning, hijau, merah                (garis lingkar kata)
// ============================================================================

const PALETTE = {
  font: {
    hitam: '#241C15',
    hijau: '#166534',
    merah: '#B91C1C',
    kuning: '#8A5A00'
  },
  fill: {
    kuning: '#F2C14E',
    hijau: '#79B473',
    merah: '#D1605E',
    putih: '#FFFFFF',
    coklat: '#C0885B'
  },
  bg: {
    coklat: '#E8CBAA',
    ungu: '#DCCEF5',
    abu: '#E5E7EB',
    putih: '#FFFFFF'
  },
  circle: {
    kuning: '#D9A21B',
    hijau: '#3F8F5E',
    merah: '#C0392B'
  },
  stroke: '#FFFFFF',
  ink: '#241C15',
  muted: '#6B5A4D',
  irab: '#4A3427',
  garis: '#D8C4AE',
  panel: '#F6F0E7'
};

// Urutan kandidat font. Yang pertama tersedia di Figma yang dipakai.
const FONT_ARAB = [
  'Amiri Quran',
  'Scheherazade New',
  'Noto Naskh Arabic',
  'Amiri',
  'Noto Sans Arabic',
  'Geeza Pro',
  'Arial'
];
const FONT_LATIN = ['Inter', 'Arial', 'Roboto'];

// ==== ARABIC CORE START ====
// Bagian murni (tanpa API Figma) agar bisa diuji dengan `node uji-arabic.js`.
const HARAKAT = '\u064B-\u065F\u0670\u06D6-\u06ED';
const TATWEEL = '\u0640';
const ZWJ = '\u200D';
const RE_MARKS_G = new RegExp('[' + HARAKAT + TATWEEL + ZWJ + ']', 'g');
const RE_MARKS = new RegExp('[' + HARAKAT + TATWEEL + ZWJ + ']');
const RE_AWAL_HARAKAT = new RegExp('^[' + HARAKAT + ']');

// Huruf yang tidak menyambung ke huruf sesudahnya (ke kiri).
const HURUF_PISAH = new Set([
  '\u0627', '\u0623', '\u0625', '\u0622', '\u0671',
  '\u062F', '\u0630', '\u0631', '\u0632', '\u0648',
  '\u0624', '\u0629', '\u0621', '\u0649'
]);
// Huruf yang tidak bisa menyambung dari kanan: hamzah lepas.
const HURUF_TAK_DISAMBUNG = new Set(['\u0621']);

function stripMarks(teks) {
  return String(teks == null ? '' : teks).replace(RE_MARKS_G, '');
}

function bisaNyambungKeKiri(teks) {
  const dasar = stripMarks(teks);
  return !!dasar && !HURUF_PISAH.has(dasar[dasar.length - 1]);
}

function bisaNyambungDariKanan(teks) {
  const dasar = stripMarks(teks);
  return !!dasar && !HURUF_TAK_DISAMBUNG.has(dasar[0]);
}

function perluSambung(ta, tb) {
  return bisaNyambungKeKiri(ta) && bisaNyambungDariKanan(tb);
}

/**
 * Port setia `sambung()` di alur_qac.py (Revisi 5). Aturan ini mengikuti
 * alur_qac.py sebagai sumber kebenaran: jangan mengubahnya tanpa menyamakan
 * Python. text null/undefined dibaca sebagai string kosong.
 */
function sambungTokens(tokens, aktif) {
  const daftar = tokens || [];
  const asli = daftar.map(function (t) {
    return String(t && t.text != null ? t.text : '').replace(/\u200D/g, '');
  });
  const n = asli.length;
  const awal = new Array(n).fill('');
  const akhir = new Array(n).fill('');
  for (let i = 0; i < n - 1; i++) {
    // Jar mandiri (من/على/إلى/...) sengaja tidak menyambung ke kata sesudahnya.
    if (daftar[i] && daftar[i]._tanpa_sambung) continue;
    const ta = asli[i];
    const tb = asli[i + 1];
    const bawa = RE_AWAL_HARAKAT.test(tb);
    if (bawa) awal[i + 1] = TATWEEL;
    if (perluSambung(ta, bawa ? TATWEEL + tb : tb)) {
      akhir[i] = ZWJ;
      if (!bawa) awal[i + 1] = ZWJ;
    }
  }
  return daftar.map(function (t, i) {
    const hasil = Object.assign({}, t, {
      text: aktif === false ? asli[i] : awal[i] + asli[i] + akhir[i]
    });
    delete hasil._tanpa_sambung;
    return hasil;
  });
}

/** Bersihkan teks yang ditempel pengguna: NFC, buang ZWJ/tatweel, rapikan spasi. */
function normalisasiArab(teks) {
  let x = String(teks == null ? '' : teks);
  try { x = x.normalize('NFC'); } catch (e) { /* abaikan */ }
  x = x.replace(/\u200D/g, '').replace(/\u0640/g, '');
  x = x.replace(/[\t\r\n]+/g, ' ').replace(/ {2,}/g, ' ').trim();
  return x;
}

function angkaArab(n) {
  return String(n).replace(/[0-9]/g, function (d) {
    return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[Number(d)];
  });
}

/** Kunci pembanding untuk cari & ganti: tanpa harakat, alif diseragamkan. */
function kunciBanding(teks) {
  return stripMarks(normalisasiArab(teks))
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .trim();
}
// ==== ARABIC CORE END ====

// ------------------------------------------------------------------ utilitas
function solid(hex) {
  let h = String(hex || '#000000').replace('#', '');
  if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
  return {
    type: 'SOLID',
    color: {
      r: parseInt(h.slice(0, 2), 16) / 255,
      g: parseInt(h.slice(2, 4), 16) / 255,
      b: parseInt(h.slice(4, 6), 16) / 255
    }
  };
}

function warnaFont(nama) {
  return PALETTE.font[nama] || PALETTE.font.hitam;
}
function warnaFill(nama) {
  return PALETTE.fill[nama] || PALETTE.fill.putih;
}
function warnaBg(nama) {
  return PALETTE.bg[nama] || PALETTE.bg.coklat;
}

function bersihkan(card) {
  const salinan = JSON.parse(JSON.stringify(card || {}));
  Object.keys(salinan).forEach(function (k) {
    if (k.charAt(0) === '_') delete salinan[k];
  });
  return salinan;
}

function pesanGalat(e) {
  return String((e && e.message) || e || 'galat tidak diketahui');
}

// Setiap balasan meng-echo id permintaan bila UI menyertakannya.
let idBalasan = null;
function kirim(pesan) {
  const keluar = Object.assign({}, pesan);
  if (idBalasan != null && keluar.id === undefined) keluar.id = idBalasan;
  figma.ui.postMessage(keluar);
}

function panelDariTipe(tipe) {
  if (tipe === 'impor') return 'impor';
  if (tipe === 'terapkan') return 'edit';
  if (tipe === 'buat-teks' || tipe === 'ganti-semua') return 'teks';
  if (tipe === 'ekspor' || tipe === 'pilih-semua') return 'ekspor';
  return null;
}

// ---------------------------------------------------------------------- font
const FONT = { arab: null, arabTebal: null, latin: null, latinTebal: null };
const fontDimuat = new Set();
let sudahSiap = false;
let infoFontTerakhir = null;

async function pastikanFont(fontName) {
  if (!fontName || fontName === figma.mixed) return;
  const kunci = fontName.family + '|' + fontName.style;
  if (fontDimuat.has(kunci)) return;
  await figma.loadFontAsync({ family: fontName.family, style: fontName.style });
  fontDimuat.add(kunci);
}

// Coba muat lebih dulu. Font tanpa glyph Arab tidak boleh dipakai sebagai pengganti.
async function cobaMuatFont(keluarga, daftarGaya) {
  for (let i = 0; i < daftarGaya.length; i++) {
    const calon = { family: keluarga, style: daftarGaya[i] };
    try {
      await figma.loadFontAsync(calon);
      fontDimuat.add(keluarga + '|' + daftarGaya[i]);
      return calon;
    } catch (e) { /* gaya berikutnya */ }
  }
  return null;
}

async function pilihFonts() {
  let daftar = [];
  try { daftar = await figma.listAvailableFontsAsync(); } catch (e) { daftar = []; }
  const peta = new Map();
  daftar.forEach(function (f) {
    const fam = f.fontName.family;
    if (!peta.has(fam)) peta.set(fam, []);
    peta.get(fam).push(f.fontName.style);
  });

  function gayaCoba(keluarga, utama) {
    const hasil = utama.slice();
    (peta.get(keluarga) || []).forEach(function (g) {
      if (hasil.indexOf(g) < 0) hasil.push(g);
    });
    return hasil;
  }

  let arab = null;
  for (let i = 0; i < FONT_ARAB.length; i++) {
    arab = await cobaMuatFont(FONT_ARAB[i], gayaCoba(FONT_ARAB[i], ['Regular', 'Book', 'Medium']));
    if (arab) break;
  }
  if (!arab) {
    throw new Error('Tidak ada font Arab yang bisa dimuat. Font yang dicoba: ' +
      FONT_ARAB.join(', ') + '. Pasang salah satu font tersebut di Figma.');
  }
  FONT.arab = arab;
  FONT.arabTebal = (await cobaMuatFont(arab.family,
    gayaCoba(arab.family, ['Bold', 'SemiBold', 'Semi Bold', 'Medium']))) || arab;

  let latin = null;
  for (let i = 0; i < FONT_LATIN.length; i++) {
    latin = await cobaMuatFont(FONT_LATIN[i], gayaCoba(FONT_LATIN[i], ['Regular', 'Medium']));
    if (latin) break;
  }
  if (!latin) {
    throw new Error('Tidak ada font Latin yang bisa dimuat. Font yang dicoba: ' + FONT_LATIN.join(', ') + '.');
  }
  FONT.latin = latin;
  FONT.latinTebal = (await cobaMuatFont(latin.family,
    gayaCoba(latin.family, ['Semi Bold', 'SemiBold', 'Bold', 'Medium']))) || latin;

  const pilihanArab = FONT_ARAB.indexOf(arab.family);
  return {
    arab: arab.family + ' ' + arab.style,
    arabTebal: FONT.arabTebal.family + ' ' + FONT.arabTebal.style,
    latin: latin.family + ' ' + latin.style,
    latinTebal: FONT.latinTebal.family + ' ' + FONT.latinTebal.style,
    peringatan: pilihanArab >= 2
      ? 'Font Arab memakai ' + arab.family + '. Pasang Amiri Quran atau Scheherazade New agar hasil terbaik.'
      : ''
  };
}

async function inisialisasi() {
  if (!sudahSiap) {
    infoFontTerakhir = await pilihFonts();
    sudahSiap = true;
  }
  return infoFontTerakhir;
}

async function teksBaru() {
  const t = figma.createText();
  const awal = t.fontName;
  if (awal && awal !== figma.mixed) {
    try { await pastikanFont(awal); } catch (e) { /* abaikan */ }
  }
  return t;
}

async function buatTeks(teks, opsi) {
  opsi = opsi || {};
  const t = await teksBaru();
  const font = opsi.font || FONT.latin;
  await pastikanFont(font);
  t.fontName = font;
  t.fontSize = opsi.ukuran || 14;
  t.fills = [solid(opsi.warna || PALETTE.ink)];
  t.lineHeight = { unit: 'PERCENT', value: opsi.lineHeight || 125 };
  t.textAlignHorizontal = opsi.align || 'CENTER';
  t.textAlignVertical = 'TOP';
  t.characters = String(teks == null ? '' : teks);
  t.textAutoResize = 'WIDTH_AND_HEIGHT';
  if (opsi.lebar) {
    t.textAutoResize = 'HEIGHT';
    t.resize(Math.max(1, Math.round(opsi.lebar)), t.height);
  }
  return t;
}

// ------------------------------------------------------------------- render
// Ruang lingkar = padding kiri+kanan 10+10 dan stroke OUTSIDE 3+3 = 26px.
const RUANG_LINGKAR = 26;
const UKURAN_MIN = 10;
const BATAS_PAS = 60;

/** Ruang horizontal yang dipakai padding pill dan stroke INSIDE-nya. */
function ruangPill(p) {
  if (!p || p.removed) return 0;
  const stroke = p.strokes && p.strokes.length && p.strokeAlign === 'INSIDE'
    ? (Number(p.strokeWeight) || 0) * 2 : 0;
  return (Number(p.paddingLeft) || 0) + (Number(p.paddingRight) || 0) + stroke;
}

async function buatBarisArab(card, opsi) {
  const sumber = (Array.isArray(card.ar) ? card.ar : []).filter(function (t) {
    return t && String(t.text == null ? '' : t.text).length;
  });
  if (!sumber.length) return null;

  const indeksAsli = (Array.isArray(card.ar) ? card.ar : [])
    .map(function (t, i) {
      return t && String(t.text == null ? '' : t.text).length ? i : -1;
    })
    .filter(function (i) { return i >= 0; });
  const tanpa = new Set((((card._fitur || {}).tanpa_sambung) || []).map(Number));
  const tokens = sambungTokens(sumber.map(function (t, i) {
    return {
      text: String(t.text == null ? '' : t.text),
      type: t.type === 'pill' ? 'pill' : 'text',
      color: t.color || 'hitam',
      fill: t.fill || 'putih',
      border: t.border || null,
      _tanpa_sambung: tanpa.has(indeksAsli[i])
    };
  }), opsi.sambung);

  const row = figma.createFrame();
  row.name = 'Arab';
  row.fills = [];
  row.clipsContent = false;
  row.layoutMode = 'HORIZONTAL';
  row.primaryAxisSizingMode = 'AUTO';
  row.counterAxisSizingMode = 'AUTO';
  row.primaryAxisAlignItems = 'CENTER';
  row.counterAxisAlignItems = 'CENTER';
  row.itemSpacing = 0;

  const pakaiLingkar = !!(card.circle && card.shape !== 'lingkaran' && card.jenis !== 'nomor-ayat');
  if (pakaiLingkar) {
    row.paddingTop = 6;
    row.paddingBottom = 6;
    row.paddingLeft = 10;
    row.paddingRight = 10;
    row.cornerRadius = 999;
    row.strokes = [solid(PALETTE.circle[card.circle] || PALETTE.circle.kuning)];
    row.strokeWeight = 3;
    row.strokeAlign = 'OUTSIDE';
  }

  const anak = [];
  const teksNodes = [];
  const pills = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.type === 'pill') {
      const pill = figma.createFrame();
      pill.name = 'pill';
      pill.fills = [solid(warnaFill(tok.fill))];
      pill.clipsContent = false;
      pill.layoutMode = 'HORIZONTAL';
      pill.primaryAxisSizingMode = 'AUTO';
      pill.counterAxisSizingMode = 'AUTO';
      pill.primaryAxisAlignItems = 'CENTER';
      pill.counterAxisAlignItems = 'CENTER';
      pill.itemSpacing = 0;
      pill.paddingTop = 5;
      pill.paddingBottom = 5;
      // Sisi yang bersambung tidak boleh menyisakan spasi (v2.4).
      const isiPill = String(tok.text || '');
      pill.paddingLeft = (isiPill.charAt(0) === ZWJ || isiPill.charAt(0) === TATWEEL) ? 0 : 1;
      pill.paddingRight = (isiPill.charAt(isiPill.length - 1) === ZWJ ||
                           isiPill.charAt(isiPill.length - 1) === TATWEEL) ? 0 : 1;
      pill.cornerRadius = 7;

      if (tok.fill !== 'putih' && (tok.border === 'putih' || tok.fill === 'coklat')) {
        pill.strokes = [solid(PALETTE.stroke)];
        pill.strokeWeight = 1.5;
        pill.strokeAlign = 'INSIDE';
      }

      const t = await buatTeks(tok.text, {
        warna: warnaFont(tok.color),
        ukuran: opsi.ukuranArab,
        font: FONT.arab,
        lineHeight: 115
      });
      pill.appendChild(t);
      anak.push(pill);
      pills.push(pill);
      teksNodes.push(t);
    } else {
      const t = await buatTeks(tok.text, {
        warna: warnaFont(tok.color),
        ukuran: opsi.ukuranArab,
        font: FONT.arab,
        lineHeight: 115
      });
      anak.push(t);
      teksNodes.push(t);
    }
  }

  // Susun terbalik (urutan RTL): token pertama (logis) tetap paling kanan.
  for (let i = anak.length - 1; i >= 0; i--) row.appendChild(anak[i]);
  return { row: row, teksNodes: teksNodes, pills: pills };
}

/**
 * Pas baris ke lebarMaks. Ruang pill (padding + stroke) dan ruang lingkar
 * dikecilkan lebih dulu; huruf baru dikecilkan setelahnya, sampai 10px.
 */
function pasKanBaris(row, teksNodes, lebarMaks, ukuranAwal, pills) {
  let ukuran = Math.max(UKURAN_MIN, Number(ukuranAwal) || UKURAN_MIN);
  let putaran = 0;
  let peringatan = '';

  function aturUkuran(nilai) {
    for (let i = 0; i < teksNodes.length; i++) {
      if (!teksNodes[i].removed) teksNodes[i].fontSize = nilai;
    }
  }
  aturUkuran(ukuran);

  // Tahap 1: rapikan ruang pill dan padding lingkar sebelum mengecilkan font.
  while (row.width > lebarMaks && putaran < BATAS_PAS) {
    let berubah = false;
    (pills || []).forEach(function (p) {
      if (ruangPill(p) > 0 && (p.paddingLeft > 0 || p.paddingRight > 0)) {
        p.paddingLeft = 0;
        p.paddingRight = 0;
        berubah = true;
      }
    });
    if (row.strokes && row.strokes.length && (row.paddingLeft > 4 || row.paddingRight > 4)) {
      row.paddingLeft = 4;
      row.paddingRight = 4;
      berubah = true;
    }
    if (!berubah) break;
    putaran++;
  }

  // Tahap 2: kecilkan font satu per satu, dengan batas bawah 10px.
  while (row.width > lebarMaks && ukuran > UKURAN_MIN && putaran < BATAS_PAS) {
    ukuran -= 1;
    aturUkuran(ukuran);
    putaran++;
  }

  if (row.width > lebarMaks && ukuran <= UKURAN_MIN) {
    peringatan = 'Teks Arab masih meluber pada lebar ' + Math.round(lebarMaks) +
      'px walaupun ukuran huruf sudah mencapai batas 10px.';
  }
  return { ukuran: ukuran, peringatan: peringatan };
}

function terapkanBentuk(f, shape) {
  if (shape === 'daun') {
    const r = Math.min(f.width, f.height) / 2;
    f.topLeftRadius = r;
    f.bottomRightRadius = r;
    f.topRightRadius = 0;
    f.bottomLeftRadius = 0;
  } else if (shape === 'kotak') {
    f.topLeftRadius = 18;
    f.topRightRadius = 18;
    f.bottomLeftRadius = 18;
    f.bottomRightRadius = 18;
  } else {
    f.topLeftRadius = 999;
    f.topRightRadius = 999;
    f.bottomLeftRadius = 999;
    f.bottomRightRadius = 999;
  }
}

async function buatKartu(card, opsi) {
  opsi = opsi || {};
  const nomor = card.jenis === 'nomor-ayat';
  const shape = nomor ? 'lingkaran' : (card.shape || 'kotak');
  const lebarKartu = Math.max(70, Number(opsi.lebarKartu) || 200);
  const pad = Math.max(12, Math.round(lebarKartu * 0.06));
  const lebarIsi = lebarKartu - pad * 2;

  const f = figma.createFrame();
  f.name = card.id || 'Stiker';
  f.fills = [solid(warnaBg(card.bg))];
  f.clipsContent = false;
  f.layoutMode = 'VERTICAL';
  f.primaryAxisAlignItems = 'CENTER';
  f.counterAxisAlignItems = 'CENTER';
  f.itemSpacing = 8;
  f.paddingTop = pad;
  f.paddingBottom = pad;
  f.paddingLeft = pad;
  f.paddingRight = pad;

  if (card.border === 'putih') {
    f.strokes = [solid(PALETTE.stroke)];
    f.strokeWeight = 3;
    f.strokeAlign = 'INSIDE';
  }

  if (nomor) {
    const d = Math.max(48, Number(opsi.ukuranNomor) || 64);
    f.layoutSizingHorizontal = 'FIXED';
    f.layoutSizingVertical = 'FIXED';
    f.resize(d, d);
    f.paddingTop = 0;
    f.paddingBottom = 0;
    f.paddingLeft = 0;
    f.paddingRight = 0;
    f.itemSpacing = 0;
    const isi = (card.ar && card.ar[0] && card.ar[0].text) || angkaArab(card.ayat || 0);
    const warna = (card.ar && card.ar[0] && card.ar[0].color) || 'hitam';
    const t = await buatTeks(isi, {
      warna: warnaFont(warna),
      ukuran: Math.round(d * 0.42),
      font: FONT.arab,
      lineHeight: 120
    });
    f.appendChild(t);
  } else {
    // Lebar mengikuti isi; minimum 70px (oval 84px) supaya kartu pendek tidak pipih.
    f.layoutSizingHorizontal = 'HUG';
    f.layoutSizingVertical = 'HUG';
    f.minWidth = shape === 'oval' ? 84 : 70;
    f.minHeight = 100;

    const ukuranArab = Number(opsi.ukuranArab) || Math.max(24, Math.round(lebarKartu * 0.21));
    const hasil = await buatBarisArab(card, Object.assign({}, opsi, { ukuranArab: ukuranArab }));
    if (hasil) {
      const pakaiLingkar = !!(card.circle && card.shape !== 'lingkaran' && card.jenis !== 'nomor-ayat');
      const lebarMaks = Math.max(320, lebarIsi) - (pakaiLingkar ? RUANG_LINGKAR : 0);
      const pas = pasKanBaris(hasil.row, hasil.teksNodes, lebarMaks, ukuranArab, hasil.pills);
      if (pas.peringatan) f.setPluginData('rumahlam.peringatan', pas.peringatan);
      f.appendChild(hasil.row);
    }

    if (opsi.tampilTerjemahan) {
      if (card.ind) {
        const tInd = await buatTeks(card.ind, {
          warna: PALETTE.ink,
          ukuran: Math.max(11, Math.round(lebarKartu * 0.078)),
          font: FONT.latinTebal,
          align: 'CENTER',
          lineHeight: 125
        });
        f.appendChild(tInd);
      }
      if (card.eng) {
        const tEng = await buatTeks(card.eng, {
          warna: PALETTE.muted,
          ukuran: Math.max(10, Math.round(lebarKartu * 0.063)),
          font: FONT.latin,
          align: 'CENTER',
          lineHeight: 125
        });
        f.appendChild(tEng);
      }
    }

    if (opsi.tampilIrab && card.irab) {
      const garis = figma.createRectangle();
      garis.name = 'garis';
      garis.layoutSizingHorizontal = 'FILL';
      garis.resize(1, 1);
      garis.fills = [solid(PALETTE.garis)];
      f.appendChild(garis);
      const tIrab = await buatTeks(card.irab, {
        warna: PALETTE.irab,
        ukuran: Math.max(11, Math.round(lebarKartu * 0.07)),
        font: FONT.arab,
        align: 'RIGHT',
        lineHeight: 160
      });
      f.appendChild(tIrab);
    }
  }

  terapkanBentuk(f, shape);
  f.setPluginData('rumahlam.card', JSON.stringify(bersihkan(card)));
  f.setPluginData('rumahlam.opts', JSON.stringify(opsi));
  return f;
}

function buatGrid(kolom, lebarKartu, jarak) {
  const g = figma.createFrame();
  g.name = 'Grid';
  g.fills = [];
  g.clipsContent = false;
  g.layoutMode = 'HORIZONTAL';
  g.layoutWrap = 'WRAP';
  g.primaryAxisSizingMode = 'FIXED';
  g.counterAxisSizingMode = 'AUTO';
  g.primaryAxisAlignItems = 'MIN';
  g.counterAxisAlignItems = 'MIN';
  g.itemSpacing = jarak;
  g.counterAxisSpacing = jarak;
  g.paddingTop = 0;
  g.paddingBottom = 0;
  g.paddingLeft = 0;
  g.paddingRight = 0;
  g.resize(kolom * lebarKartu + Math.max(0, kolom - 1) * jarak, 10);
  return g;
}

async function buatWadah(judul) {
  const w = figma.createFrame();
  w.name = judul;
  w.fills = [solid(PALETTE.panel)];
  w.clipsContent = false;
  w.layoutMode = 'VERTICAL';
  w.primaryAxisSizingMode = 'AUTO';
  w.counterAxisSizingMode = 'AUTO';
  w.primaryAxisAlignItems = 'MIN';
  w.counterAxisAlignItems = 'MIN';
  w.itemSpacing = 16;
  w.paddingTop = 24;
  w.paddingBottom = 24;
  w.paddingLeft = 24;
  w.paddingRight = 24;
  w.cornerRadius = 24;
  w.setPluginData('rumahlam.container', '1');
  const t = await buatTeks(judul, {
    warna: PALETTE.ink,
    ukuran: 20,
    font: FONT.latinTebal,
    align: 'LEFT',
    lineHeight: 120
  });
  w.appendChild(t);
  return w;
}

// -------------------------------------------------------------------- impor
function bacaBerkasJson(files) {
  const kartu = [];
  const galat = [];
  let berkas = 0;
  let dilewati = 0;
  let tersembunyi = 0;
  function tambahGalat(teks) {
    if (galat.length < 12) galat.push(teks);
    else tersembunyi++;
  }
  (files || []).forEach(function (f) {
    const nama = (f && f.name) || 'berkas';
    let data;
    try {
      data = JSON.parse(f.text);
    } catch (e) {
      dilewati++;
      tambahGalat(nama + ': JSON tidak valid (' + pesanGalat(e) + ')');
      return;
    }
    // Berkas dari alur lain ditolak, bukan dihitung sebagai impor sukses.
    if (!data || data.skema !== 'rumah-lam-alur-2') {
      dilewati++;
      tambahGalat(nama + ': skema tidak dikenal (diharapkan "rumah-lam-alur-2")');
      return;
    }
    const daftar = Array.isArray(data.stickers) ? data.stickers : null;
    if (!daftar) {
      dilewati++;
      tambahGalat(nama + ': tidak memiliki "stickers"');
      return;
    }
    berkas++;
    daftar.forEach(function (c, i) {
      if (c && typeof c === 'object' && (Array.isArray(c.ar) || c.jenis === 'nomor-ayat')) {
        kartu.push(Object.assign({}, c, { _sumber: nama }));
      } else {
        dilewati++;
        tambahGalat(nama + ': entri kartu #' + (i + 1) + ' dilewati (bentuk tidak dikenal)');
      }
    });
  });
  if (tersembunyi) galat.push('+' + tersembunyi + ' galat lain tidak ditampilkan.');
  return { kartu: kartu, galat: galat, berkas: berkas, dilewati: dilewati };
}

// Halaman bisa malas dimuat (dynamic-page): muat dulu sebelum membaca children.
async function hapusWadahLama() {
  let dihapus = 0;
  const halaman = figma.root.children.slice();
  for (let i = 0; i < halaman.length; i++) {
    const page = halaman[i];
    try {
      await page.loadAsync();
    } catch (e) { continue; }
    const lama = page.children.filter(function (n) {
      return n.getPluginData && n.getPluginData('rumahlam.container') === '1';
    });
    lama.forEach(function (n) { n.remove(); dihapus++; });
  }
  return dihapus;
}

async function imporKartu(files, opsi) {
  await inisialisasi();
  const baca = bacaBerkasJson(files);
  if (!baca.kartu.length) {
    return { dibuat: 0, dilewati: baca.dilewati, galat: baca.galat, surah: 0, wadah: 0 };
  }
  if (opsi.hapus) await hapusWadahLama();

  const grup = new Map();
  baca.kartu.forEach(function (c) {
    const s = Number(c.surah) || 0;
    if (!grup.has(s)) grup.set(s, []);
    grup.get(s).push(c);
  });
  const urut = Array.from(grup.entries()).sort(function (a, b) { return a[0] - b[0]; });

  const total = baca.kartu.length;
  const galat = baca.galat.slice();
  let dilewati = baca.dilewati;
  let tersembunyi = 0;
  function tambahGalat(teks) {
    if (galat.length < 15) galat.push(teks);
    else tersembunyi++;
  }
  let dibuat = 0;
  const wadah = [];
  const kartuNodes = [];
  const gap = 16;
  const lebarKartu = Math.max(120, Number(opsi.lebarKartu) || 200);
  let y = Math.round(figma.viewport.center.y - 160);
  const x = Math.round(figma.viewport.center.x);

  for (let gi = 0; gi < urut.length; gi++) {
    const s = urut[gi][0];
    const daftar = urut[gi][1];
    const judul = 'Surah ' + String(s).padStart(3, '0') + ' \u00b7 ' + daftar.length + ' kartu';
    const w = await buatWadah(judul);
    const kolom = Math.max(1, Math.min(Number(opsi.kolom) || 4, daftar.length));
    const grid = buatGrid(kolom, lebarKartu, gap);

    for (let i = 0; i < daftar.length; i++) {
      const c = daftar[i];
      const asal = c._sumber || 'berkas';
      try {
        const node = await buatKartu(c, opsi);
        grid.appendChild(node);
        kartuNodes.push(node);
        dibuat++;
        const peringatan = node.getPluginData('rumahlam.peringatan');
        if (peringatan) tambahGalat(asal + ' / ' + (c.id || 'kartu') + ': ' + peringatan);
        if (dibuat % 5 === 0 || dibuat === total) {
          kirim({ type: 'kemajuan', dibuat: dibuat, total: total });
        }
      } catch (e) {
        dilewati++;
        tambahGalat(asal + ' / ' + (c.id || 'kartu') + ': ' + pesanGalat(e));
      }
    }

    w.appendChild(grid);
    if (w.parent !== figma.currentPage) figma.currentPage.appendChild(w);
    w.x = Math.round(x - w.width / 2);
    w.y = y;
    y += w.height + 80;
    wadah.push(w);
  }

  // Pilih frame stiker pertama agar tombol Ekspor langsung bisa dipakai.
  const fokus = kartuNodes.length ? kartuNodes[0] : (wadah.length ? wadah[0] : null);
  if (fokus && fokus.parent) {
    figma.currentPage.selection = [fokus];
    figma.viewport.scrollAndZoomIntoView([fokus]);
  }
  if (tersembunyi) galat.push('+' + tersembunyi + ' galat/peringatan lain tidak ditampilkan.');
  return {
    dibuat: dibuat,
    dilewati: dilewati,
    galat: galat,
    surah: urut.length,
    wadah: wadah.length
  };
}

// --------------------------------------------------------------------- edit
function nodeStiker() {
  const sel = figma.currentPage.selection;
  if (!sel || sel.length !== 1) return null;
  const n = sel[0];
  return n && n.getPluginData && n.getPluginData('rumahlam.card') ? n : null;
}

function kirimPilihan() {
  const n = nodeStiker();
  if (!n) {
    kirim({ type: 'pilihan', kosong: true });
    return;
  }
  try {
    kirim({
      type: 'pilihan',
      card: JSON.parse(n.getPluginData('rumahlam.card')),
      opsi: JSON.parse(n.getPluginData('rumahlam.opts') || '{}')
    });
  } catch (e) {
    kirim({ type: 'pilihan', kosong: true });
  }
}

function gantiNode(lama, baru) {
  const p = lama.parent;
  const idx = p && p.children ? p.children.indexOf(lama) : -1;
  if (p && idx >= 0 && typeof p.insertChild === 'function') {
    p.insertChild(idx, baru);
  } else if (p) {
    p.appendChild(baru);
  }
  const auto = p && p.type === 'FRAME' && p.layoutMode && p.layoutMode !== 'NONE';
  if (!auto) {
    baru.x = lama.x;
    baru.y = lama.y;
  }
  lama.remove();
}

async function terapkanEdit(card, opsiBaru) {
  await inisialisasi();
  const n = nodeStiker();
  if (!n) throw new Error('Pilih satu frame stiker dulu.');
  const opsi = Object.assign({}, JSON.parse(n.getPluginData('rumahlam.opts') || '{}'), opsiBaru || {});
  const cardBaru = bersihkan(card);
  if (!Array.isArray(cardBaru.ar) || !cardBaru.ar.length) {
    throw new Error('Kartu harus memiliki minimal satu token Arab.');
  }
  const baru = await buatKartu(cardBaru, opsi);
  gantiNode(n, baru);
  figma.currentPage.selection = [baru];
  const peringatan = baru.getPluginData('rumahlam.peringatan');
  kirim({ type: 'diterapkan' });
  return { id: cardBaru.id || '', peringatan: peringatan };
}

async function gantiSemuaToken(cari, ganti) {
  await inisialisasi();
  const cariBersih = kunciBanding(cari);
  // Pengganti kosong sengaja diizinkan: berguna untuk menghapus token tertentu.
  const gantiBersih = ganti == null ? '' : normalisasiArab(ganti);
  if (!cariBersih) throw new Error('Teks yang dicari kosong.');

  let token = 0;
  let kartu = 0;
  const galat = [];
  let tersembunyi = 0;
  function tambahGalat(teks) {
    if (galat.length < 10) galat.push(teks);
    else tersembunyi++;
  }
  const halaman = figma.root.children.slice();
  for (let h = 0; h < halaman.length; h++) {
    const page = halaman[h];
    try {
      await page.loadAsync();
    } catch (e) { continue; }
    const nodes = page.findAll(function (n) {
      return !!(n.getPluginData && n.getPluginData('rumahlam.card'));
    });
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.removed) continue;
      const namaNode = n.name || 'kartu';
      try {
        const card = JSON.parse(n.getPluginData('rumahlam.card'));
        let berubah = false;
        card.ar = (card.ar || []).map(function (t) {
          if (t && kunciBanding(t.text) === cariBersih) {
            berubah = true;
            token++;
            return Object.assign({}, t, { text: gantiBersih });
          }
          return t;
        });
        if (berubah) {
          const opsi = JSON.parse(n.getPluginData('rumahlam.opts') || '{}');
          const baru = await buatKartu(card, opsi);
          gantiNode(n, baru);
          kartu++;
          const peringatan = baru.getPluginData('rumahlam.peringatan');
          if (peringatan) tambahGalat(namaNode + ': ' + peringatan);
        }
      } catch (e) {
        tambahGalat(namaNode + ': ' + pesanGalat(e));
      }
    }
  }
  if (tersembunyi) galat.push('+' + tersembunyi + ' galat lain tidak ditampilkan.');
  return { token: token, kartu: kartu, galat: galat };
}

async function buatDariTeks(teks, opsi) {
  await inisialisasi();
  const baris = String(teks || '').split(/\r?\n/).map(function (s) {
    return normalisasiArab(s);
  }).filter(Boolean);
  if (!baris.length) throw new Error('Teks Arab masih kosong.');
  if (opsi.hapus) await hapusWadahLama();

  const kartu = baris.map(function (b, i) {
    return {
      id: 'TXT' + String(i + 1).padStart(3, '0'),
      surah: 0,
      bg: 'coklat',
      ar: [{ text: b, type: 'text', color: 'hitam' }],
      ind: '',
      eng: ''
    };
  });

  const w = await buatWadah('Teks baru \u00b7 ' + kartu.length + ' kartu');
  const lebarKartu = Math.max(120, Number(opsi.lebarKartu) || 200);
  const kolom = Math.max(1, Math.min(Number(opsi.kolom) || 4, kartu.length));
  const grid = buatGrid(kolom, lebarKartu, 16);
  const opsiKartu = Object.assign({}, opsi, { tampilTerjemahan: false, tampilIrab: false });

  for (let i = 0; i < kartu.length; i++) {
    const node = await buatKartu(kartu[i], opsiKartu);
    grid.appendChild(node);
  }
  w.appendChild(grid);
  figma.currentPage.appendChild(w);
  w.x = Math.round(figma.viewport.center.x - w.width / 2);
  w.y = Math.round(figma.viewport.center.y - w.height / 2);
  figma.currentPage.selection = [w];
  figma.viewport.scrollAndZoomIntoView([w]);
  return { kartu: kartu.length };
}

async function pilihSemuaStiker() {
  let jumlah = 0;
  const halaman = figma.root.children.slice();
  for (let i = 0; i < halaman.length; i++) {
    const page = halaman[i];
    try {
      await page.loadAsync();
    } catch (e) { continue; }
    const nodes = page.findAll(function (n) {
      return !!(n.getPluginData && n.getPluginData('rumahlam.card'));
    });
    if (!nodes.length) continue;
    try { page.selection = nodes; } catch (e) { /* halaman bukan halaman aktif */ }
    jumlah += nodes.length;
  }
  return { jumlah: jumlah };
}

// ------------------------------------------------------------------- ekspor
function keBase64(bytes) {
  const T = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += T[b0 >> 2];
    out += T[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? T[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? T[b2 & 63] : '=';
  }
  return out;
}

function namaAman(nama) {
  return String(nama || 'stiker')
    .replace(/\.(png|svg|json)$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'stiker';
}

async function eksporPilihan(opsi) {
  await inisialisasi();
  const nodes = figma.currentPage.selection.filter(function (n) {
    return !!(n.getPluginData && n.getPluginData('rumahlam.card'));
  });
  if (!nodes.length) throw new Error('Pilih satu atau beberapa frame stiker dulu (bukan wadahnya).');

  const skala = Math.max(0.5, Math.min(4, Number(opsi.skala) || 2));
  const files = [];
  const dipakai = new Set();
  let gagal = 0;
  const BATAS_BATCH = 16;

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    try {
      const bytes = await n.exportAsync({
        format: 'PNG',
        constraint: { type: 'SCALE', value: skala }
      });
      const nama = namaAman(n.name) + '@' + skala + 'x';
      let calon = nama;
      let urut = 2;
      while (dipakai.has(calon.toLowerCase())) {
        calon = nama + '-' + urut;
        urut++;
      }
      dipakai.add(calon.toLowerCase());
      files.push({ name: calon, data: keBase64(bytes) });
    } catch (e) {
      // Satu kartu gagal tidak boleh menghentikan kartu/batch lain.
      gagal++;
    }
    if ((i + 1) % 5 === 0 || i + 1 === nodes.length) {
      kirim({ type: 'kemajuan-ekspor', dibuat: i + 1, total: nodes.length });
    }
  }

  for (let i = 0; i < files.length; i += BATAS_BATCH) {
    kirim({
      type: 'hasil-ekspor',
      files: files.slice(i, i + BATAS_BATCH),
      batch: Math.floor(i / BATAS_BATCH) + 1,
      total: nodes.length
    });
  }
  kirim({ type: 'hasil-ekspor-selesai', berhasil: files.length, gagal: gagal });
  return { berhasil: files.length, gagal: gagal };
}

// ------------------------------------------------------------------- pesan
figma.showUI(__html__, { width: 440, height: 720, themeColors: true });

figma.on('selectionchange', function () {
  kirimPilihan();
});

figma.ui.onmessage = async function (msg) {
  idBalasan = msg && msg.id != null ? msg.id : null;
  const panel = msg && msg.panel ? msg.panel : panelDariTipe(msg && msg.type);
  try {
    if (!msg || !msg.type) return;
    if (msg.type === 'siap') {
      const info = await inisialisasi();
      kirim({ type: 'siap', info: info, palette: PALETTE });
    } else if (msg.type === 'impor') {
      const hasil = await imporKartu(msg.files || [], msg.opsi || {});
      kirim({ type: 'hasil-impor', hasil: hasil });
    } else if (msg.type === 'ambil-pilihan') {
      kirimPilihan();
    } else if (msg.type === 'terapkan') {
      const hasil = await terapkanEdit(msg.card, msg.opsi || {});
      kirim({ type: 'hasil-terapkan', hasil: hasil });
    } else if (msg.type === 'ganti-semua') {
      const hasil = await gantiSemuaToken(msg.cari, msg.ganti);
      kirim({ type: 'hasil-ganti', hasil: hasil });
    } else if (msg.type === 'buat-teks') {
      const hasil = await buatDariTeks(msg.teks, msg.opsi || {});
      kirim({ type: 'hasil-teks', hasil: hasil });
    } else if (msg.type === 'pilih-semua') {
      const hasil = await pilihSemuaStiker();
      kirim({ type: 'hasil-pilih', hasil: hasil });
    } else if (msg.type === 'ekspor') {
      // eksporPilihan mengirim kemajuan, hasil-ekspor per batch, dan penutup.
      await eksporPilihan(msg.opsi || {});
    } else if (msg.type === 'tutup') {
      figma.closePlugin();
    } else {
      kirim({ type: 'galat', pesan: 'Jenis pesan tidak dikenal: ' + String(msg.type) });
    }
  } catch (e) {
    kirim({ type: 'galat', pesan: pesanGalat(e), panel: panel || undefined });
  } finally {
    idBalasan = null;
  }
};

inisialisasi()
  .then(function (info) {
    kirim({ type: 'siap', info: info, palette: PALETTE });
  })
  .catch(function (e) {
    kirim({ type: 'galat', pesan: 'Gagal memuat font: ' + pesanGalat(e), panel: 'impor' });
  });
