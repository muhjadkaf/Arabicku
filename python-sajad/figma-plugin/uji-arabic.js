#!/usr/bin/env node
// Uji bagian murni `sambungTokens` / `normalisasiArab` di code.js.
// Jalankan: node uji-arabic.js
const fs = require('fs');
const path = require('path');

const sumber = fs.readFileSync(path.join(__dirname, 'code.js'), 'utf8');
const mulai = sumber.indexOf('// ==== ARABIC CORE START ====');
const selesai = sumber.indexOf('// ==== ARABIC CORE END ====');
if (mulai < 0 || selesai < 0 || selesai <= mulai) {
  console.error('Penanda ARABIC CORE tidak ditemukan/terurut salah di code.js.');
  process.exit(1);
}
const inti = sumber.slice(mulai, selesai);
let alat;
try {
  alat = new Function(inti + '\nreturn { sambungTokens, normalisasiArab, stripMarks, kunciBanding, perluSambung, angkaArab };')();
} catch (e) {
  console.error('Gagal memuat ARABIC CORE dari code.js: ' + e.message);
  process.exit(1);
}
const diperlukan = ['sambungTokens', 'normalisasiArab', 'stripMarks', 'kunciBanding', 'perluSambung', 'angkaArab'];
const hilang = diperlukan.filter(function (n) { return typeof alat[n] !== 'function'; });
if (hilang.length) {
  console.error('Fungsi belum tersedia di ARABIC CORE: ' + hilang.join(', '));
  process.exit(1);
}

let gagal = 0;
let total = 0;
function sama(nama, dapat, harus) {
  total++;
  const a = JSON.stringify(dapat);
  const b = JSON.stringify(harus);
  if (a === b) {
    console.log('OK    ' + nama);
  } else {
    gagal++;
    console.log('GAGAL ' + nama);
    console.log('  dapat : ' + a);
    console.log('  harus : ' + b);
  }
}

function teks(daftar) {
  return daftar.map(function (t) { return typeof t === 'string' ? { text: t } : t; });
}
function hasil(daftar) {
  return daftar.map(function (t) { return t.text; });
}

// 1. Contoh S110: waw terpisah, lam menyambung ke fa.
sama('batas waw|lam dan lam|fa',
  hasil(alat.sambungTokens(teks(['\u0648\u064E', '\u0671\u0644\u0652', '\u0641\u064E\u062A\u0652\u062D\u064F']))),
  ['\u0648\u064E', '\u0671\u0644\u0652\u200D', '\u200D\u0641\u064E\u062A\u0652\u062D\u064F']);

// 2. Token kedua diawali harakat: tatweel sebagai pembawa, tanpa ZWJ di awal.
sama('harakat di awal token memakai tatweel',
  hasil(alat.sambungTokens(teks(['\u0671\u0644', '\u0651\u064E\u0630\u0650\u064A\u0646\u064E']))),
  ['\u0671\u0644\u200D', '\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E']);

// 3. Waw tidak menyambung ke kiri.
sama('waw tidak menyambung',
  hasil(alat.sambungTokens(teks(['\u0648\u064E', '\u0671\u0644\u0652\u0641\u064E\u062A\u0652\u062D\u064F']))),
  ['\u0648\u064E', '\u0671\u0644\u0652\u0641\u064E\u062A\u0652\u062D\u064F']);

// 4. Hamzah lepas tidak menyambung dari kanan.
sama('hamzah tidak menyambung dari kanan',
  hasil(alat.sambungTokens(teks(['\u0628\u0650', '\u0621\u064E\u0627\u0645\u064E\u0646\u064F\u0648\u0627']))),
  ['\u0628\u0650', '\u0621\u064E\u0627\u0645\u064E\u0646\u064F\u0648\u0627']);

// 5. Paritas dengan alur_qac.py: token berharakat di awal mendapat tatweel;
//    bila diproses ulang, tatweel itu dianggap teks biasa sehingga ZWJ ditambah.
//    Ini perilaku source of truth Python, bukan idempotensi.
const sekali = alat.sambungTokens(teks(['\u0671\u0644', '\u0651\u064E\u0630\u0650\u064A\u0646\u064E']));
const dua = alat.sambungTokens(sekali);
sama('sambung pertama (paritas Python)', hasil(sekali),
  ['\u0671\u0644\u200D', '\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E']);
sama('sambung ulang (paritas Python)', hasil(dua),
  ['\u0671\u0644\u200D', '\u200D\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E']);

// 6. Normalisasi membuang ZWJ/tatweel dan merapikan spasi.
sama('normalisasi',
  alat.normalisasiArab('  \u0648\u064E\u200D\u0640  \u0671\u0644\u0652\u0641\u064E\u062A\u0652\u062D\u064F  '),
  '\u0648\u064E \u0671\u0644\u0652\u0641\u064E\u062A\u0652\u062D\u064F');

// 7. stripMarks hanya menyisakan huruf dasar.
sama('stripMarks',
  alat.stripMarks('\u0671\u0644\u0652\u0641\u064E\u062A\u0652\u062D\u064F'),
  '\u0671\u0644\u0641\u062A\u062D');

// 8. Sambung dimatikan mengembalikan teks tanpa penyambung.
sama('sambung dimatikan',
  hasil(alat.sambungTokens(teks(['\u0671\u0644\u0652\u200D', '\u200D\u0641\u064E']), false)),
  ['\u0671\u0644\u0652', '\u0641\u064E']);

// 9. Kunci pembanding menyetarakan alif wasla/hamzah dan membuang harakat.
sama('kunci banding', alat.kunciBanding('\u0671\u0644\u0652\u0641\u064E\u062A\u0652\u062D\u064F'), '\u0627\u0644\u0641\u062A\u062D');
sama('kunci banding alif', alat.kunciBanding('\u0623\u064E\u0645\u064E\u0646\u064F'), '\u0627\u0645\u0646');

// 10. Arah sambungan: alif tidak menyambung ke kiri, tetapi bisa disambung dari kanan.
sama('perluSambung alif|ba false', alat.perluSambung('\u0627', '\u0628'), false);
sama('perluSambung ba|alif true', alat.perluSambung('\u0628', '\u0627'), true);

// 11. Angka Arab untuk penanda nomor ayat.
sama('angkaArab', alat.angkaArab(123), '\u0661\u0662\u0663');

// 12. Kunci banding: alif maqsura -> ya, alif madda -> alif.
sama('kunci banding alif maqsura', alat.kunciBanding('\u0649\u064E'), '\u064A');
sama('kunci banding alif madda', alat.kunciBanding('\u0622'), '\u0627');

// 13. Masukan null aman.
sama('stripMarks null', alat.stripMarks(null), '');
sama('sambungTokens text null', alat.sambungTokens([{ text: null }]), [{ text: '' }]);

// 14. Regresi paritas Python: tatweel yang sudah ada di awal token tidak dihapus;
//     batas yang menyambung tetap memakai ZWJ, jadi hasilnya \u200D + tatweel.
const tatweelSekali = alat.sambungTokens(teks(['\u0628\u0650', '\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E']));
sama('tatweel+harakat di awal token (paritas Python)', hasil(tatweelSekali),
  ['\u0628\u0650\u200D', '\u200D\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E']);
sama('tatweel+harakat stabil saat diproses ulang',
  hasil(alat.sambungTokens(tatweelSekali)),
  ['\u0628\u0650\u200D', '\u200D\u0640\u0651\u064E\u0630\u0650\u064A\u0646\u064E']);

// 15. Regresi: ZWJ di tengah token dibuang, lalu dihitung ulang di batas token.
sama('ZWJ internal dibuang',
  hasil(alat.sambungTokens(teks(['\u0644\u200D\u0645\u064E', '\u0628\u0650']))),
  ['\u0644\u0645\u064E\u200D', '\u200D\u0628\u0650']);

// 16. Normalisasi NFC: alif + madda menjadi آ sebelum tanda dibersihkan.
sama('normalisasi NFC', alat.normalisasiArab('\u0627\u0653 \u0648\u064E\u200D\u0640'), '\u0622 \u0648\u064E');
sama('normalisasi null', alat.normalisasiArab(null), '');

console.log('\n' + (total - gagal) + '/' + total + ' uji lulus.' + (gagal ? ' ' + gagal + ' gagal.' : ''));
process.exit(gagal ? 1 : 0);
