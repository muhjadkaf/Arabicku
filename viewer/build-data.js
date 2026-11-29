// Menghasilkan viewer/data.js dari JSON sumber (legacy + hasil alur QAC).
// Jalankan: node viewer/build-data.js
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const hasil = path.join(root, "python-sajad", "out", "final");
const sources = [
  {
    key: "S001",
    label: "Al-Fatihah — diperbarui v2.4",
    file: path.join(hasil, "S001.json"),
  },
  {
    key: "S002",
    label: "Al-Baqarah 1–5 — diperbarui v2.4",
    file: path.join(hasil, "S002.json"),
  },
  {
    key: "S010",
    label: "Yunus — draf perlu ahli",
    file: path.join(hasil, "S010.json"),
  },
  {
    key: "S012",
    label: "Yusuf — draf perlu ahli",
    file: path.join(hasil, "S012.json"),
  },
  {
    key: "S014",
    label: "Ibrahim — draf perlu ahli",
    file: path.join(hasil, "S014.json"),
  },
  {
    key: "S047",
    label: "Muhammad — draf perlu ahli",
    file: path.join(hasil, "S047.json"),
  },
  {
    key: "F001",
    label: "Khutbah Sayyidah Fatimah — draf multi-agen",
    file: path.join(hasil, "F001.json"),
  },
];

const datasets = sources.map((src) => {
  const raw = JSON.parse(fs.readFileSync(src.file, "utf8"));
  return {
    key: src.key,
    label: src.label,
    source: path.basename(src.file),
    settings: raw.settings || {},
    stickers: raw.stickers || [],
  };
});

const payload = {
  spec: "SPESIFIKASI-STIKER-TUNGGAL.md v2.4",
  generated: new Date().toISOString(),
  datasets,
};

const out = path.join(__dirname, "data.js");
fs.writeFileSync(out, "window.STICKER_DATA = " + JSON.stringify(payload, null, 2) + ";\n", "utf8");
console.log("Ditulis:", out);
datasets.forEach((d) => console.log(" -", d.key, d.label, d.stickers.length, "kartu"));
