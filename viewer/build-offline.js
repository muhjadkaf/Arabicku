// Buat versi offline yang benar-benar mandiri: CSS, JS, data, dan font ditanam
// di dalam dua berkas HTML. Cukup di-copy ke laptop lalu dibuka dengan double-click.
// Jalankan: node viewer/build-offline.js
const fs = require("fs");
const path = require("path");

const viewer = __dirname;
const root = path.resolve(viewer, "..");
const out = path.join(root, "offline");
fs.mkdirSync(out, { recursive: true });

function baca(rel) {
  return fs.readFileSync(path.join(viewer, rel), "utf8");
}

function aman(js) {
  // Jangan sampai JSON/JS mengakhiri tag <script> lebih awal.
  return js.replace(/<\/script/gi, "<\\/script");
}

const fontPath = path.join(viewer, "fonts", "NotoNaskhArabic-Regular.woff2");
const fontData = "data:font/woff2;base64," + fs.readFileSync(fontPath).toString("base64");

const styles = baca("styles.css").replace(
  'url("fonts/NotoNaskhArabic-Regular.woff2")',
  'url("' + fontData + '")'
);
const refStyles = baca("referensi.css");

function tanam(html, pasangan) {
  let hasil = html;
  // Preload tidak diperlukan: font sudah menjadi data URI di dalam CSS.
  hasil = hasil.replace(/^\s*<link rel="preload"[^>]*>\s*$/m, "");
  pasangan.forEach(function (p) {
    if (hasil.indexOf(p.dari) < 0) throw new Error("Tag tidak ditemukan: " + p.dari);
    hasil = hasil.replace(p.dari, p.ke);
  });
  return hasil;
}

const styleTag = (css) => "<style>\n" + css + "\n</style>";
const scriptTag = (js) => "<script>\n" + aman(js) + "\n</script>";

const index = tanam(baca("index.html"), [
  { dari: '<link rel="stylesheet" href="styles.css">', ke: styleTag(styles) },
  { dari: '<script src="data.js"></script>', ke: scriptTag(baca("data.js")) },
  { dari: '<script src="lang.js"></script>', ke: scriptTag(baca("lang.js")) },
  { dari: '<script src="arabic.js"></script>', ke: scriptTag(baca("arabic.js")) },
  { dari: '<script src="app.js"></script>', ke: scriptTag(baca("app.js")) },
]);

const referensi = tanam(baca("referensi.html"), [
  { dari: '<link rel="stylesheet" href="styles.css">', ke: styleTag(styles) },
  { dari: '<link rel="stylesheet" href="referensi.css">', ke: styleTag(refStyles) },
  { dari: '<script src="referensi-data.js"></script>', ke: scriptTag(baca("referensi-data.js")) },
  { dari: '<script src="lang.js"></script>', ke: scriptTag(baca("lang.js")) },
  { dari: '<script src="arabic.js"></script>', ke: scriptTag(baca("arabic.js")) },
  { dari: '<script src="referensi.js"></script>', ke: scriptTag(baca("referensi.js")) },
]);

fs.writeFileSync(path.join(out, "index.html"), index, "utf8");
fs.writeFileSync(path.join(out, "referensi.html"), referensi, "utf8");
fs.copyFileSync(
  path.join(viewer, "fonts", "OFL.txt"),
  path.join(out, "LISENSI-FONT.txt")
);

const petunjuk = [
  "RUMAH LAM — VERSI OFFLINE",
  "=========================",
  "",
  "Cara pakai:",
  "1. Copy seluruh folder ini ke laptop (flashdisk, email, atau kirim file zip).",
  "2. Buka index.html dengan double-click. Tidak perlu internet, tidak perlu server,",
  "   tidak perlu Python. Halaman referensi: buka referensi.html.",
  "3. Semua data, gaya, dan font Arab sudah ditanam di dalam file HTML.",
  "4. Tombol Bahasa (ID / EN / ع) di toolbar menyembunyikan atau menampilkan",
  "   masing-masing lapisan bahasa. Pilihan tersimpan di browser.",
  "",
  "Catatan:",
  "- Dua file HTML bisa dipindah sendiri-sendiri; tautan antar keduanya tetap jalan",
  "  asalkan keduanya berada dalam satu folder yang sama.",
  "- Font memakai lisensi SIL Open Font License; salinannya ada di LISENSI-FONT.txt.",
  "- Tatweel (ـ) di dalam pill hanya penghubung tampilan; data JSON sumber tidak diubah.",
  "- Ini salinan beku. bila dataset diperbarui, jalankan: node viewer/build-offline.js",
  "  lalu copy ulang dua file HTML yang dihasilkan.",
  "",
].join("\n");
fs.writeFileSync(path.join(out, "PETUNJUK.txt"), petunjuk, "utf8");

console.log("Ditulis:");
["index.html", "referensi.html", "PETUNJUK.txt", "LISENSI-FONT.txt"].forEach(function (f) {
  const p = path.join(out, f);
  console.log(" -", p, fs.statSync(p).size, "byte");
});
