/* Pintu Stiker — permainan berlevel dari data asli Rumah Lam. */
(function () {
  "use strict";

  var DATA = window.STICKER_DATA;
  var ARAH = window.RumahLamArab || null;
  var ROOT = document.getElementById("permainan");
  var KEY = "rumah-lam-pintu-stiker-v1";

  if (!DATA || !DATA.datasets || !DATA.datasets.length) {
    if (ROOT) ROOT.textContent = "Data tidak ditemukan. Jalankan: node viewer/build-data.js";
    return;
  }

  var KARTU = [];
  DATA.datasets.forEach(function (ds) {
    (ds.stickers || []).forEach(function (st) {
      if (st && st.ar && st.ar.length) KARTU.push(st);
    });
  });

  var WARNA_HURUF = [
    { k: "hitam", t: "tidak diubah" },
    { k: "hijau", t: "jadi objek" },
    { k: "kuning", t: "diikuti kata depan / jadi milik" },
    { k: "merah", t: "dipotong atau perintah" }
  ];
  var LINGKARAN = [
    { k: "hijau", t: "mengubah kata lain jadi objek" },
    { k: "kuning", t: "menempel pada kata setelahnya" },
    { k: "merah", t: "memotong kata kerja" },
    { k: "putih", t: "tanpa pengaruh" }
  ];
  var KELAS_STIKER = [
    { k: "coklat", t: "Kata benda / nama" },
    { k: "ungu", t: "Kata kerja sedang / perintah" },
    { k: "abu", t: "Kata kerja lampau" },
    { k: "putih", t: "Tanpa pengaruh" }
  ];
  var GOLONGAN = ["Kata benda", "Kata kerja", "Nama diri", "Kata ganti"];

  var el = {
    permainan: ROOT,
    selesai: document.getElementById("selesai"),
    judul: document.getElementById("judulLevel"),
    kicker: document.getElementById("kickerLevel"),
    instruksi: document.getElementById("instruksi"),
    grid: document.querySelector(".soal-grid"),
    panggung: document.getElementById("panggung"),
    pilihan: document.getElementById("pilihan"),
    umpan: document.getElementById("umpan"),
    lanjut: document.getElementById("lanjutBtn"),
    track: document.getElementById("levelTrack"),
    progress: document.getElementById("progressFill"),
    statLevel: document.getElementById("statLevel"),
    statBenar: document.getElementById("statBenar"),
    statStreak: document.getElementById("statStreak"),
    statXp: document.getElementById("statXp"),
    reset: document.getElementById("resetBtn"),
    mainLagi: document.getElementById("mainLagi"),
    selesaiTeks: document.getElementById("selesaiTeks"),
    ringkasan: document.getElementById("ringkasan")
  };

  function keadaanAwal() {
    return { level: 0, soal: 0, xp: 0, benar: 0, total: 0, streak: 0, bestStreak: 0, selesai: false };
  }
  var state = keadaanAwal();

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function ambil(arr) { return arr.length ? arr[Math.floor(Math.random() * arr.length)] : null; }
  function pendek(s) {
    return String(s || "").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200D]/g, "").length;
  }
  function tampilToken(t) {
    var text = String(t.text || "");
    var s = t.type === "pill" && ARAH ? ARAH.tampilPill(text) : text;
    return s.replace(/\u200D/g, "").trim();
  }
  function teksArab(st) {
    return st.ar.map(tampilToken).join("").trim();
  }
  function arti(st) { return String(st.ind || st.eng || "").trim(); }
  function golonganIrab(irab) {
    var s = String(irab || "").toLowerCase();
    if (/huruf/.test(s)) return "Partikel";
    if (/dhamir/.test(s)) return "Kata ganti";
    if (/nama diri/.test(s)) return "Nama diri";
    if (/fi.il/.test(s)) return "Kata kerja";
    return "Kata benda";
  }

  function muat() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!s) return;
      state.xp = Number(s.xp) || 0;
      state.benar = Number(s.benar) || 0;
      state.total = Number(s.total) || 0;
      state.bestStreak = Number(s.bestStreak) || 0;
      state.selesai = !!s.selesai;
      state.level = Math.max(0, Math.min(Number(s.level) || 0, 5));
    } catch (e) { /* penyimpanan bisa diblokir; permainan tetap jalan */ }
  }
  function simpan() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        level: state.level, xp: state.xp, benar: state.benar, total: state.total,
        bestStreak: state.bestStreak, selesai: state.selesai
      }));
    } catch (e) { /* abaikan */ }
  }

  /* ---------- Bank soal ---------- */

  function soalWarnaStiker() {
    var kandidat = KARTU.filter(function (st) {
      return ["coklat", "abu", "ungu"].indexOf(st.bg) >= 0 && pendek(teksArab(st)) > 1 && arti(st);
    });
    var st = ambil(kandidat);
    if (!st) return soalCadangan();
    var opsi = shuffle(KELAS_STIKER).map(function (o) {
      return {
        teks: o.t,
        benar: o.k === st.bg,
        penjelasan: "Latar " + st.bg + " dipakai untuk " + o.t.toLowerCase() + "."
      };
    });
    return {
      panggung: '<div class="petunjuk-kecil">Contoh dari ' + esc(st.id) + '</div>' +
        '<div class="stiker bg-' + esc(st.bg) + '">' +
        '<span class="kata-ar arab">' + esc(teksArab(st)) + '</span>' +
        '<span class="arti">' + esc(arti(st)) + '</span></div>',
      opsi: opsi
    };
  }

  function soalWarnaHuruf() {
    var kandidat = [];
    KARTU.forEach(function (st) {
      st.ar.forEach(function (t) {
        if (WARNA_HURUF.some(function (w) { return w.k === t.color; }) && pendek(tampilToken(t)) > 1) {
          kandidat.push({ st: st, t: t });
        }
      });
    });
    var p = ambil(kandidat);
    if (!p) return soalCadangan();
    var makna = WARNA_HURUF.filter(function (w) { return w.k === p.t.color; })[0];
    var opsi = shuffle(WARNA_HURUF).map(function (o) {
      return {
        teks: o.t,
        benar: o.k === p.t.color,
        penjelasan: "Tulisan " + p.t.color + " berarti “" + makna.t + "” di mode Murid."
      };
    });
    return {
      panggung: '<div class="petunjuk-kecil">Lihat warna tulisannya, bukan latarnya.</div>' +
        '<div class="token-demo"><span class="kata-ar arab w-' + esc(p.t.color) + '">' + esc(tampilToken(p.t)) + '</span></div>' +
        '<p class="small muted" style="margin-top:14px">' + esc(arti(p.st)) + '</p>',
      opsi: opsi
    };
  }

  function soalLingkaran() {
    var kandidat = KARTU.filter(function (st) {
      return st.circles && st.circles.length && pendek(teksArab(st)) > 1 && arti(st);
    });
    var st = ambil(kandidat);
    if (!st) return soalCadangan();
    var warna = st.circles[0];
    var opsi = shuffle(LINGKARAN).map(function (o) {
      return {
        teks: o.t,
        benar: o.k === warna,
        penjelasan: "Lingkaran " + warna + " menandakan: " + LINGKARAN.filter(function (x) { return x.k === warna; })[0].t + "."
      };
    });
    return {
      panggung: '<div class="lingkaran-demo ' + esc(warna) + '">lingkaran<br>' + esc(warna) + '</div>' +
        '<div class="kata-ar arab" style="font-size:1.7rem;font-weight:700">' + esc(teksArab(st)) + '</div>' +
        '<p class="small muted">' + esc(arti(st)) + '</p>',
      opsi: opsi
    };
  }

  function soalKelasKata() {
    var kandidat = KARTU.filter(function (st) {
      return ["coklat", "abu", "ungu"].indexOf(st.bg) >= 0 && pendek(teksArab(st)) > 1 && arti(st) && st.irab;
    });
    var st = ambil(kandidat);
    if (!st) return soalCadangan();
    var opsi = shuffle(KELAS_STIKER).map(function (o) {
      return {
        teks: o.t,
        benar: o.k === st.bg,
        penjelasan: "Kartu ini ber-label “" + st.irab + "”, jadi masuk " + o.t.toLowerCase() + "."
      };
    });
    return {
      panggung: '<div class="petunjuk-kecil">Perhatikan latar, kata, dan maknanya.</div>' +
        '<div class="stiker bg-' + esc(st.bg) + '">' +
        '<span class="kata-ar arab">' + esc(teksArab(st)) + '</span>' +
        '<span class="arti">' + esc(arti(st)) + '</span></div>' +
        '<p class="small muted" style="margin-top:12px">Kode: ' + esc(st.irab) + '</p>',
      opsi: opsi
    };
  }

  function soalKodeNahwu() {
    var kandidat = KARTU.filter(function (st) {
      var g = golonganIrab(st.irab);
      return st.irab && GOLONGAN.indexOf(g) >= 0 && pendek(teksArab(st)) > 1;
    });
    var st = ambil(kandidat);
    if (!st) return soalCadangan();
    var benar = golonganIrab(st.irab);
    var opsi = shuffle(GOLONGAN).map(function (g) {
      return {
        teks: g,
        benar: g === benar,
        penjelasan: "Kode “" + st.irab + "” termasuk " + benar.toLowerCase() + "."
      };
    });
    return {
      panggung: '<div class="petunjuk-kecil">Kode nahwu dari kartu ini:</div>' +
        '<span class="kode-demo">' + esc(st.irab) + '</span>' +
        '<p class="small muted" style="margin-top:16px">' + esc(teksArab(st)) + ' — ' + esc(arti(st)) + '</p>',
      opsi: opsi
    };
  }

  function soalCadangan() {
    return {
      panggung: '<p>Belum ada contoh untuk level ini.</p>',
      opsi: [{ teks: "Lanjut", benar: true, penjelasan: "Data belum tersedia." }]
    };
  }

  function soalPasangan() {
    var dipakai = {};
    var items = [];
    var kandidat = shuffle(KARTU.filter(function (st) {
      var a = teksArab(st), b = arti(st);
      return pendek(a) > 2 && pendek(a) < 18 && b && b.length <= 26 && !/^\d/.test(pendek(a) ? a : "1");
    }));
    for (var i = 0; i < kandidat.length && items.length < 4; i++) {
      var st = kandidat[i], a = teksArab(st), b = arti(st);
      if (dipakai[a] || dipakai[b]) continue;
      dipakai[a] = dipakai[b] = true;
      items.push({ a: a, b: b, id: st.id });
    }
    return { pasangan: items };
  }

  var LEVELS = [
    { kicker: "Level 1 · Pintu Cara", judul: "Kenali warna stiker", instruksi: "Pilih maksud warna latar pada kartu stiker.", jumlah: 5, bangun: soalWarnaStiker },
    { kicker: "Level 2 · Kode huruf", judul: "Baca warna tulisan", instruksi: "Warna huruf memberi petunjuk. Pilih artinya di mode Murid.", jumlah: 5, bangun: soalWarnaHuruf },
    { kicker: "Level 3 · Lingkaran pengaruh", judul: "Ikuti lingkarannya", instruksi: "Lingkaran di sekitar kata menunjukkan pengaruhnya. Pilih artinya.", jumlah: 5, bangun: soalLingkaran },
    { kicker: "Level 4 · Klasifikasi", judul: "Kata benda atau kata kerja?", instruksi: "Gunakan latar stiker untuk mengklasifikasikan kosakatanya.", jumlah: 5, bangun: soalKelasKata },
    { kicker: "Level 5 · Kode nahwu", judul: "Terjemahkan kode i'rab", instruksi: "Kode nahwu bukan untuk dihafal dulu — kenali golongannya.", jumlah: 5, bangun: soalKodeNahwu },
    { kicker: "Level 6 · Tantangan akhir", judul: "Pasangkan Arab dan artinya", instruksi: "Klik satu kata Arab, lalu klik padanan Indonesianya. Lakukan empat pasangan.", jumlah: 1, bangun: soalPasangan }
  ];

  /* ---------- Render ---------- */

  function updateStats() {
    el.statLevel.textContent = state.selesai ? "Selesai" : "Level " + (state.level + 1) + " / " + LEVELS.length;
    el.statBenar.textContent = "Benar " + state.benar;
    el.statStreak.textContent = "Seri " + state.streak;
    el.statXp.textContent = "XP " + state.xp;
  }

  function renderTrack() {
    el.track.innerHTML = "";
    LEVELS.forEach(function (l, i) {
      var d = document.createElement("span");
      var selesai = state.selesai || i < state.level;
      d.className = "level-dot" + (selesai ? " selesai" : "") + (!state.selesai && i === state.level ? " aktif" : "");
      d.textContent = String(i + 1);
      d.title = l.judul;
      el.track.appendChild(d);
    });
    var label = document.createElement("span");
    label.className = "level-label";
    label.textContent = state.selesai ? "Enam pintu selesai" : LEVELS[state.level].judul;
    el.track.appendChild(label);
    var jumlah = state.selesai ? 1 : LEVELS[state.level].jumlah;
    var pct = state.selesai ? 100 : (state.level + state.soal / jumlah) / LEVELS.length * 100;
    el.progress.style.width = Math.min(100, pct) + "%";
  }

  function setUmpan(kind, text) {
    el.umpan.className = "umpan" + (kind ? " " + kind : "");
    el.umpan.textContent = text;
    el.umpan.hidden = false;
  }

  function renderOpsi(soal) {
    el.pilihan.innerHTML = "";
    soal.opsi.forEach(function (o, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "opsi";
      b.textContent = o.teks;
      b.setAttribute("data-index", String(i));
      el.pilihan.appendChild(b);
    });
  }

  function renderPasangan() {
    var m = state.match;
    if (!m) return;
    function kolom(sisi) {
      return '<div class="pasang-kolom">' + m.urutan[sisi].map(function (x) {
        var kelas = "pasang" + (m.done[x.idx] ? " jodoh" : "") +
          (m.selected && m.selected.side === sisi && m.selected.idx === x.idx ? " pilih" : "");
        return '<button type="button" class="' + kelas + '" data-side="' + sisi + '" data-index="' + x.idx + '">' +
          (sisi === "a" ? '<span class="kata-ar arab">' + esc(x.teks) + '</span>' : esc(x.teks)) + '</button>';
      }).join("") + '</div>';
    }
    el.panggung.innerHTML = '<div class="petunjuk-kecil">Klik kata Arab, lalu artinya.</div>' +
      '<div class="pasangan">' + kolom("a") + kolom("b") + '</div>' +
      '<p class="small muted" style="margin-top:12px">Pasangan cocok: ' + m.done.filter(Boolean).length + ' / ' + m.items.length + '</p>';
  }

  function renderSelesai() {
    el.permainan.hidden = true;
    el.selesai.hidden = false;
    el.selesaiTeks.textContent = "Enam pintu sudah dilewati: warna, huruf, lingkaran, klasifikasi kata, kode nahwu, dan pasangan kosakata.";
    el.ringkasan.innerHTML = "";
    [
      "XP " + state.xp,
      "Benar " + state.benar + " / " + state.total,
      "Seri terbaik " + state.bestStreak
    ].forEach(function (t) {
      var s = document.createElement("span"); s.textContent = t; el.ringkasan.appendChild(s);
    });
    updateStats();
    renderTrack();
  }

  function render() {
    el.selesai.hidden = true;
    el.permainan.hidden = false;
    if (state.selesai) { renderSelesai(); return; }

    var level = LEVELS[state.level];
    el.kicker.textContent = level.kicker;
    el.judul.textContent = level.judul;
    el.instruksi.textContent = level.instruksi;
    el.umpan.hidden = true;
    el.lanjut.hidden = true;
    state.jawab = null;
    state.match = null;
    state.soalSaatIni = level.bangun();

    if (state.soalSaatIni.pasangan) {
      var items = state.soalSaatIni.pasangan;
      state.match = {
        items: items,
        done: items.map(function () { return false; }),
        selected: null,
        urutan: {
          a: shuffle(items.map(function (it, i) { return { teks: it.a, idx: i }; })),
          b: shuffle(items.map(function (it, i) { return { teks: it.b, idx: i }; }))
        }
      };
      el.grid.classList.add("mode-pasangan");
      el.panggung.style.gridColumn = "1 / -1";
      el.pilihan.hidden = true;
      el.pilihan.innerHTML = "";
      renderPasangan();
    } else {
      el.grid.classList.remove("mode-pasangan");
      el.panggung.style.gridColumn = "";
      el.pilihan.hidden = false;
      el.panggung.innerHTML = state.soalSaatIni.panggung;
      renderOpsi(state.soalSaatIni);
    }
    updateStats();
    renderTrack();
  }

  /* ---------- Interaksi ---------- */

  el.pilihan.addEventListener("click", function (ev) {
    var b = ev.target.closest("button.opsi");
    if (!b || state.jawab !== null || !state.soalSaatIni || !state.soalSaatIni.opsi) return;
    var idx = Number(b.getAttribute("data-index"));
    var opsi = state.soalSaatIni.opsi[idx];
    var benarIdx = -1;
    state.soalSaatIni.opsi.forEach(function (o, i) { if (o.benar) benarIdx = i; });
    state.jawab = idx;
    state.total++;
    if (opsi.benar) {
      state.benar++; state.streak++; state.xp += 10;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    } else {
      state.streak = 0;
    }
    Array.prototype.forEach.call(el.pilihan.children, function (node, i) {
      node.disabled = true;
      if (state.soalSaatIni.opsi[i].benar) node.classList.add("benar");
      else if (i === idx) node.classList.add("salah");
    });
    if (opsi.benar) setUmpan("benar", "Benar! " + opsi.penjelasan);
    else setUmpan("salah", "Belum tepat. " + state.soalSaatIni.opsi[benarIdx].penjelasan);
    el.lanjut.hidden = false;
    simpan();
    updateStats();
  });

  el.panggung.addEventListener("click", function (ev) {
    var b = ev.target.closest("button.pasang");
    if (!b || !state.match) return;
    var m = state.match;
    var sisi = b.getAttribute("data-side");
    var idx = Number(b.getAttribute("data-index"));
    if (m.done[idx]) return;

    if (!m.selected) { m.selected = { side: sisi, idx: idx }; renderPasangan(); return; }
    if (m.selected.side === sisi) { m.selected = { side: sisi, idx: idx }; renderPasangan(); return; }

    if (m.selected.idx === idx) {
      m.done[idx] = true;
      state.benar++; state.total++; state.streak++; state.xp += 10;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      m.selected = null;
      renderPasangan();
      if (m.done.every(Boolean)) {
        setUmpan("benar", "Semua pasangan cocok. Selesai!");
        el.lanjut.hidden = false;
      } else {
        setUmpan("benar", "Pasangan cocok. Lanjutkan.");
      }
    } else {
      state.total++; state.streak = 0;
      m.selected = null;
      renderPasangan();
      setUmpan("salah", "Belum pas. Coba pasangan lain.");
    }
    simpan();
    updateStats();
  });

  function lanjutLevel() {
    state.level++;
    state.soal = 0;
    if (state.level >= LEVELS.length) { state.selesai = true; simpan(); renderSelesai(); return; }
    render();
  }

  el.lanjut.addEventListener("click", function () {
    if (state.match) { lanjutLevel(); return; }
    if (state.jawab === null) return;
    state.soal++;
    if (state.soal >= LEVELS[state.level].jumlah) { lanjutLevel(); return; }
    render();
  });

  function ulangi() {
    try { localStorage.removeItem(KEY); } catch (e) { /* abaikan */ }
    state = keadaanAwal();
    render();
  }
  el.reset.addEventListener("click", ulangi);
  el.mainLagi.addEventListener("click", ulangi);

  muat();
  render();
}());
