#!/usr/bin/env node
// Uji statis kontrak pesan antara ui.html dan code.js (tanpa menjalankan Figma).
// Jalankan: node uji-kontrak.js
const fs = require('fs');
const path = require('path');

const ui = fs.readFileSync(path.join(__dirname, 'ui.html'), 'utf8');
const code = fs.readFileSync(path.join(__dirname, 'code.js'), 'utf8');

const MASUK = ['siap', 'ambil-pilihan', 'impor', 'terapkan', 'buat-teks', 'ganti-semua', 'ekspor', 'tutup'];
const KELUAR = [
  'siap', 'kemajuan', 'hasil-impor', 'pilihan', 'diterapkan', 'hasil-terapkan',
  'hasil-ganti', 'hasil-teks', 'hasil-pilih', 'kemajuan-ekspor', 'hasil-ekspor',
  'hasil-ekspor-selesai', 'galat'
];

/** Kumpulkan group(1) dari regex global dalam sebuah berkas. */
function kumpulkan(re, teks) {
  const hasil = new Set();
  const rx = new RegExp(re.source, re.flags.indexOf('g') < 0 ? re.flags + 'g' : re.flags);
  let m;
  while ((m = rx.exec(teks)) !== null) hasil.add(m[1]);
  return hasil;
}
function daftar(s) { return Array.from(s).sort().join(', '); }

// Arah pesan: UI -> plugin lewat helper `kirim({ type: '...' }, opsi)` atau
// `pluginMessage: { type: '...' }`; plugin -> UI lewat `kirim({ type: '...' })`.
const reKirim = /\bkirim\(\s*\{[\s\S]{0,300}?\btype\s*:\s*'([a-z][a-z0-9-]*)'/g;
const rePluginMessage = /pluginMessage\s*:\s*\{[\s\S]{0,300}?\btype\s*:\s*'([a-z][a-z0-9-]*)'/g;
const reTerima = /\bmsg\.type\s*===\s*'([a-z][a-z0-9-]*)'/g;
const uiKirim = new Set([].concat(
  Array.from(kumpulkan(rePluginMessage, ui)),
  Array.from(kumpulkan(reKirim, ui))
));
const pluginTerima = kumpulkan(reTerima, code);
const pluginKirim = kumpulkan(reKirim, code);
const uiTerima = kumpulkan(reTerima, ui);

let gagal = 0;
let total = 0;
function cek(nama, syarat, detail) {
  total++;
  if (syarat) {
    console.log('OK    ' + nama);
  } else {
    gagal++;
    console.log('GAGAL ' + nama);
    if (detail) console.log('  ' + detail);
  }
}
function subset(nama, harus, dapat, label) {
  const kurang = harus.filter(function (x) { return !dapat.has(x); });
  cek(nama, kurang.length === 0,
    kurang.length ? (label + ' tidak ada: ' + kurang.join(', ')) : '');
}

console.log('UI -> plugin   : ' + daftar(uiKirim));
console.log('plugin terima  : ' + daftar(pluginTerima));
console.log('plugin -> UI   : ' + daftar(pluginKirim));
console.log('UI terima      : ' + daftar(uiTerima));
console.log('');

// 1. Semua tipe yang dijamin kontrak harus hadir di kedua sisi.
subset('kontrak UI->plugin dikirim UI', MASUK, uiKirim, 'tipe');
subset('kontrak UI->plugin diterima plugin', MASUK, pluginTerima, 'tipe');
subset('kontrak plugin->UI dikirim plugin', KELUAR, pluginKirim, 'tipe');
subset('kontrak plugin->UI diterima UI', KELUAR, uiTerima, 'tipe');

// 2. Tidak ada pesan yang dikirim tetapi tidak ditangani (drift satu arah).
const masukYatim = Array.from(uiKirim).filter(function (x) { return !pluginTerima.has(x); });
const keluarYatim = Array.from(pluginKirim).filter(function (x) { return !uiTerima.has(x); });
cek('setiap pesan UI punya penangan di plugin', masukYatim.length === 0,
  masukYatim.length ? 'yatim: ' + masukYatim.join(', ') : '');
cek('setiap pesan plugin punya penangan di UI', keluarYatim.length === 0,
  keluarYatim.length ? 'yatim: ' + keluarYatim.join(', ') : '');

// 3. Tipe di luar kontrak boleh asal dicerminkan di kedua sisi (kompatibilitas).
const extraMasuk = Array.from(uiKirim).filter(function (x) { return MASUK.indexOf(x) < 0; });
const extraKeluar = Array.from(uiTerima).filter(function (x) { return KELUAR.indexOf(x) < 0; });
const extraMasukYatim = extraMasuk.filter(function (x) { return !pluginTerima.has(x); });
const extraKeluarYatim = extraKeluar.filter(function (x) { return !pluginKirim.has(x); });
cek('tipe masuk di luar kontrak tercermin', extraMasukYatim.length === 0,
  extraMasukYatim.length ? 'tidak ditangani: ' + extraMasukYatim.join(', ') : '');
cek('tipe keluar di luar kontrak tercermin', extraKeluarYatim.length === 0,
  extraKeluarYatim.length ? 'tidak dikirim: ' + extraKeluarYatim.join(', ') : '');
if (extraMasuk.length || extraKeluar.length) {
  console.log('INFO  tipe tambahan (meski di luar daftar kontrak): ' +
    (extraMasuk.concat(extraKeluar)).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', '));
}

// 4. `id` permintaan ikut di-echo plugin dan dibaca UI (regex sederhana).
cek('UI menandai id permintaan', /pesan\.id\s*=\s*id|\.id\s*=\s*id/.test(ui),
  'tidak ada penugasan pesan.id di ui.html');
cek('plugin menyimpan id permintaan', /idBalasan\s*=/.test(code),
  'tidak ada idBalasan = msg.id di code.js');
cek('plugin meng-echo id pada balasan', /keluar\.id\s*=/.test(code),
  'tidak ada keluar.id = idBalasan di code.js');
cek('UI membaca id balasan', /\bmsg\.id\b|\bcocokPermintaan\b/.test(ui),
  'tidak ada msg.id di ui.html');

console.log('\n' + (total - gagal) + '/' + total + ' uji lulus.' + (gagal ? ' ' + gagal + ' gagal.' : ''));
process.exit(gagal ? 1 : 0);
