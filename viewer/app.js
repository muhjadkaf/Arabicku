/* Viewer Peta Kata — referensi rendering untuk SPESIFIKASI-STIKER-TUNGGAL.md v2.4 */
(function () {
  "use strict";

  var PAYLOAD = window.STICKER_DATA;
  var BAHASA = window.RumahLamBahasa || {
    init: function () {}, aktif: function () { return true; }
  };
  var ARAH = window.RumahLamArab || null;
  function teksToken(t, tipe) {
    var isi = t.text || "";
    return tipe === "pill" && ARAH ? ARAH.tampilPill(isi) : isi;
  }
  if (!PAYLOAD || !PAYLOAD.datasets || !PAYLOAD.datasets.length) {
    document.getElementById("canvas").textContent = "Data tidak ditemukan. Jalankan: node viewer/build-data.js";
    return;
  }

  var HEX = {
    hitam: "#000000", hijau: "#03FF13", merah: "#FF0606", kuning: "#FFE600",
    coklat: "#B57810", ungu: "#E1BEE7", abu: "#9E9E9E", putih: "#FFFFFF"
  };
  var PILL = {
    kuning: "#FFF450", hijau: "#4FFF59", merah: "#FF5252",
    putih: "#FFFFFF", coklat: "#B57810"
  };
  var SHAPE = { kotak: "Kotak", oval: "Oval", daun: "Daun", lingkaran: "Lingkaran" };
  var BG = {
    coklat: "Coklat — benda / nama", ungu: "Ungu — kata kerja sedang / perintah",
    abu: "Abu — kata kerja lampau", putih: "Putih — tanpa pengaruh"
  };
  var FONT_MURID = {
    hitam: "tidak diubah", hijau: "jadi objek", kuning: "diikuti kata depan / jadi milik",
    merah: "dipotong atau perintah"
  };
  var FONT_GURU = {
    hitam: "marfu’ / tanpa pengaruh", hijau: "manshub", kuning: "majrur", merah: "majzum / amr"
  };
  var CIRCLE_MURID = {
    kuning: "menempel pada kata setelahnya", hijau: "mengubah kata lain jadi objek",
    merah: "memotong kata kerja"
  };
  var CIRCLE_GURU = {
    kuning: "amal jar", hijau: "amal nashab", merah: "amal jazm"
  };

  var TATWEEL = "\u0640";
  var ZWJ = "\u200D";
  var HARAKAT = "\u064B-\u065F\u0670\u06D6-\u06ED";
  var RE_MARKS = new RegExp("[" + HARAKAT + TATWEEL + ZWJ + "]", "g");
  var RE_AWAL_MARK = new RegExp("^[" + HARAKAT + "]");
  var HURUF_PISAH = "\u0627\u0623\u0625\u0622\u0671\u062F\u0630\u0631\u0632\u0648\u0624\u0629\u0621\u0649";
  var HURUF_TAK_DISAMBUNG = "\u0621";
  var HURUF_MUDHOROAH = "\u0623\u0646\u064A\u062A";
  // Tautan dari indeks referensi: ?dataset=S010&ayat=4&card=S010A004W002P26340
  var Q = new URLSearchParams(location.search);
  var awalCard = Q.get("card");
  var awalKey = Q.get("dataset");
  var dsAwal = PAYLOAD.datasets.filter(function (d) { return d.key === awalKey; })[0]
    || PAYLOAD.datasets[0];
  var awalAyat = Q.get("ayat");
  if (!awalAyat && awalCard) {
    var kartuAwal = dsAwal.stickers.filter(function (s) { return s.id === awalCard; })[0];
    if (kartuAwal) awalAyat = String(kartuAwal.ayat);
  }
  var awalMode = Q.get("mode") === "guru" ? "guru" : "murid";
  var state = {
    key: dsAwal.key,
    ayat: awalAyat || "semua",
    mode: awalMode,
    selected: awalCard || null
  };

  function stripMarks(s) { return String(s || "").replace(RE_MARKS, ""); }
  function bisaNyambungKeKiri(s) {
    var d = stripMarks(s);
    return d.length > 0 && HURUF_PISAH.indexOf(d.charAt(d.length - 1)) === -1;
  }
  function bisaNyambungDariKanan(s) {
    var d = stripMarks(s);
    return d.length > 0 && d.charAt(0) !== HURUF_TAK_DISAMBUNG;
  }
  function perluSambung(a, b) { return bisaNyambungKeKiri(a) && bisaNyambungDariKanan(b); }
  function tanpaSambung(s) {
    return ((s && s._fitur && s._fitur.tanpa_sambung) || []).map(Number);
  }
  function joinFlags(t) {
    var teks = String(t.text || "");
    var jenis = t.type || "text";
    return {
      prev: teks.charAt(0) === ZWJ || (jenis === "pill" && teks.charAt(0) === TATWEEL),
      next: teks.charAt(teks.length - 1) === ZWJ ||
            (jenis === "pill" && teks.charAt(teks.length - 1) === TATWEEL)
    };
  }
  function tatweelSah(teks, tipe) {
    var re = new RegExp(TATWEEL + "(?![" + HARAKAT + "])", "g");
    var m;
    while ((m = re.exec(teks))) {
      var i = m.index;
      var pembawa = RE_AWAL_MARK.test(teks.slice(i + 1));
      var penyambung = tipe === "pill" && (i === 0 || i === teks.length - 1);
      if (!pembawa && !penyambung) return false;
    }
    return true;
  }

  function $(sel) { return document.querySelector(sel); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function colorOf(name, table, fallback) {
    if (!name) return fallback;
    if (HEX[name]) return HEX[name];
    if (PILL[name]) return PILL[name];
    return /^#[0-9a-fA-F]{6}$/.test(String(name)) ? name : fallback;
  }
  function tokens(s) {
    var arr = s.ar;
    if (typeof arr === "string") arr = [{ text: arr, type: "text", color: "hitam" }];
    return Array.isArray(arr) ? arr : [];
  }
  function joined(s) {
    return tokens(s).map(function (t) { return t.text || ""; }).join("").replace(/[\u0640\u200D]/g, "");
  }
  function dataset() {
    return PAYLOAD.datasets.filter(function (d) { return d.key === state.key; })[0];
  }
  function unitLabel(ds) {
    return ds.settings && ds.settings.unit === "paragraf" ? "paragraf" : "ayat";
  }
  var CIRCLE_URUTAN = ["hijau", "merah", "kuning"];
  function circleList(s) {
    var out = [];
    (Array.isArray(s.circles) ? s.circles : []).concat(s.circle ? [s.circle] : [])
      .forEach(function (c) {
        if (c && out.indexOf(c) === -1) out.push(c);
      });
    return out.sort(function (a, b) {
      return CIRCLE_URUTAN.indexOf(a) - CIRCLE_URUTAN.indexOf(b);
    });
  }
  function normalize(ds) {
    ds.stickers.forEach(function (s) {
      if (!Array.isArray(s.ar)) s.ar = tokens(s);
      if (!s.circle && Array.isArray(s.circles) && s.circles.length) s.circle = s.circles[0];
    });
    return ds;
  }

  function init() {
    BAHASA.init();
    var sel = $("#surahSelect");
    PAYLOAD.datasets.forEach(function (d) {
      var o = el("option", null, d.label + " (" + d.key + ")");
      o.value = d.key;
      sel.appendChild(o);
    });
    sel.value = state.key;
    document.body.classList.remove("mode-murid", "mode-guru");
    document.body.classList.add("mode-" + state.mode);
    Array.prototype.forEach.call(document.querySelectorAll(".segmented [data-mode]"), function (b) {
      b.classList.toggle("active", b.getAttribute("data-mode") === state.mode);
    });
    sel.addEventListener("change", function () {
      state.key = sel.value;
      state.ayat = "semua";
      state.selected = null;
      fillAyat();
      render();
    });

    $("#ayatSelect").addEventListener("change", function (e) {
      state.ayat = e.target.value;
      state.selected = null;
      render();
    });

    Array.prototype.forEach.call(document.querySelectorAll(".segmented [data-mode]"), function (b) {
      b.addEventListener("click", function () {
        state.mode = b.getAttribute("data-mode");
        document.body.classList.remove("mode-murid", "mode-guru");
        document.body.classList.add("mode-" + state.mode);
        Array.prototype.forEach.call(document.querySelectorAll(".segmented [data-mode]"), function (x) {
          x.classList.toggle("active", x === b);
        });
        if (state.selected) renderDetailById(state.selected);
        else clearDetail();
      });
    });

    $("#printBtn").addEventListener("click", function () { window.print(); });
    $("#checkBtn").addEventListener("click", showValidation);

    fillAyat();
    render();
    if (state.selected) selectCard(state.selected);
  }

  function fillAyat() {
    var ds = normalize(dataset());
    var sel = $("#ayatSelect");
    sel.innerHTML = "";
    var all = el("option", null, "Semua ayat");
    all.value = "semua";
    sel.appendChild(all);
    var seen = {};
    var unit = unitLabel(ds);
    var namaUnit = unit.charAt(0).toUpperCase() + unit.slice(1);
    ds.stickers.forEach(function (s) {
      if (s.ayat === undefined || seen[s.ayat]) return;
      seen[s.ayat] = true;
      var o = el("option", null, namaUnit + " " + s.ayat);
      o.value = String(s.ayat);
      sel.appendChild(o);
    });
    sel.value = state.ayat;
  }

  function render() {
    var ds = normalize(dataset());
    var canvas = $("#canvas");
    canvas.innerHTML = "";
    $("#canvasTitle").textContent = ds.label
      + (state.ayat === "semua" ? "" : " · " + unitLabel(ds) + " " + state.ayat);
    $("#canvasHint").textContent = state.mode === "murid"
      ? "Klik kartu: warna huruf = aku dipengaruhi, titik kecil = aku memengaruhi."
      : "Klik kartu: rafa’ / nashab / jar / jazm, amil, dan peran i’rab.";

    var groups = [];
    var byAyat = {};
    ds.stickers.forEach(function (s) {
      var key = s.ayat === undefined ? "_" : String(s.ayat);
      if (!byAyat[key]) { byAyat[key] = []; groups.push(key); }
      byAyat[key].push(s);
    });

    groups.forEach(function (key) {
      if (state.ayat !== "semua" && key !== state.ayat) return;
      var row = el("div", "ayat");
      row.setAttribute("data-ayat", key);
      byAyat[key].forEach(function (s) { row.appendChild(renderCard(s)); });
      canvas.appendChild(row);
    });

    var check = validate(ds);
    var badge = $("#checkBadge");
    var pending = ds.stickers.filter(function (s) { return s.catatan; }).length;
    badge.className = "badge " + (check.issues.length ? "bad" : pending ? "warn" : "ok");
    badge.textContent = check.issues.length
      ? check.issues.length + " masalah JSON"
      : "✓ " + ds.stickers.length + " kartu" + (pending ? " · " + pending + " perlu ahli" : "");

    clearDetail();
  }

  function renderCard(s) {
    var shape = s.shape || "kotak";
    var bgn = typeof s.bg === "string" ? s.bg : "coklat";
    var card = el("div", "card shape-" + shape + " bg-" + bgn);
    card.dataset.id = s.id;
    card.style.setProperty("--card-bg", colorOf(bgn, HEX, "#B57810"));
    card.title = (s.ind || s.id) + " — klik untuk melihat hubungannya";

    card.appendChild(el("div", "row-ind lang-ind", textOrEmpty(s.ind)));
    var ar = el("div", "row-ar lang-ar");
    var tanpa = tanpaSambung(s);
    tokens(s).forEach(function (t, k) {
      var type = t.type || "text";
      var span = el("span", "token type-" + type);
      var sambung = joinFlags(t);
      if (sambung.prev) span.classList.add("join-prev");
      if (tanpa.indexOf(k) !== -1) span.classList.add("tanpa-sambung");
      else if (sambung.next) span.classList.add("join-next");
      if (type === "pill") {
        var fill = t.fill || "putih";
        span.classList.add("fill-" + fill);
        if (t.border === "putih") span.classList.add("has-border");
        span.style.setProperty("--pill-bg", colorOf(fill, PILL, "#FFF450"));
        span.style.setProperty("--token-color", colorOf(t.color, HEX, "#000000"));
      } else {
        span.style.setProperty("--token-color", colorOf(t.color || s.color, HEX, "#000000"));
      }
      span.textContent = teksToken(t, type);
      ar.appendChild(span);
    });
    card.appendChild(ar);
    card.appendChild(el("div", "row-eng lang-eng", textOrEmpty(s.eng)));

    var kanan = 0;
    circleList(s).forEach(function (c) {
      if (!PILL[c]) return;
      var dot = el("i", "circle " + c + (c === "kuning" ? "" : " kanan-" + kanan));
      if (c !== "kuning") kanan++;
      dot.title = state.mode === "murid" ? CIRCLE_MURID[c] : CIRCLE_GURU[c];
      card.appendChild(dot);
    });

    card.addEventListener("click", function () { selectCard(s.id); });
    return card;
  }

  function textOrEmpty(v) {
    if (v === undefined || v === null) return "";
    return String(v);
  }

  function selectCard(id) {
    state.selected = id;
    var ds = normalize(dataset());
    var current = ds.stickers.filter(function (s) { return s.id === id; })[0];
    if (!current) return;

    var related = {};
    if (current.amil && /^S\d{3}A\d{3}W\d{3}P\d{5}$/.test(current.amil)) related[current.amil] = "amil";
    ds.stickers.forEach(function (s) {
      if (s.amil === id && s.id !== id) related[s.id] = "dependent";
    });

    Array.prototype.forEach.call(document.querySelectorAll(".card"), function (node) {
      node.classList.remove("is-selected", "is-amil", "is-dependent");
      if (node.dataset.id === id) node.classList.add("is-selected");
      else if (related[node.dataset.id]) node.classList.add(related[node.dataset.id]);
    });

    renderDetailById(id);
  }

  function addRow(panel, key, value) {
    var row = el("div", "detail-row");
    row.appendChild(el("span", "key", key));
    var v = el("span", "val");
    if (typeof value === "string") v.textContent = value;
    else if (value) v.appendChild(value);
    row.appendChild(v);
    panel.appendChild(row);
    return v;
  }

  function chip(text, color) {
    return el("span", "chip " + color, text);
  }

  function clearDetail() {
    $("#detailPanel").innerHTML = '<div class="empty">Pilih satu kartu di kanvas untuk melihat ceritanya.</div>';
  }

  function renderDetailById(id) {
    var ds = normalize(dataset());
    var s = ds.stickers.filter(function (x) { return x.id === id; })[0];
    if (!s) return clearDetail();
    var panel = $("#detailPanel");
    panel.innerHTML = "";
    panel.appendChild(el("h2", null, "Bacaan kartu"));

    var word = el("div", "detail-word lang-ar", joined(s));
    panel.appendChild(word);
    panel.appendChild(el("div", "detail-trans lang-ind", "ID: " + textOrEmpty(s.ind)));
    panel.appendChild(el("div", "detail-trans lang-eng", "EN: " + textOrEmpty(s.eng)));
    if (s.terjemah_paragraf) {
      var tp = s.terjemah_paragraf;
      panel.appendChild(el("div", "detail-trans lang-ind", "Paragraf ID: " + textOrEmpty(tp.ind)));
      panel.appendChild(el("div", "detail-trans lang-eng", "Paragraf EN: " + textOrEmpty(tp.eng)));
    }

    addRow(panel, "Bentuk", (SHAPE[s.shape || "kotak"] || "Kotak"));
    addRow(panel, "Latar", BG[typeof s.bg === "string" ? s.bg : "coklat"] || String(s.bg));

    var colors = [];
    tokens(s).forEach(function (t) {
      var col = t.color || s.color || "hitam";
      if (colors.indexOf(col) === -1) colors.push(col);
    });
    var fontBox = el("div");
    colors.forEach(function (col) {
      fontBox.appendChild(chip(
        state.mode === "murid" ? FONT_MURID[col] || col : FONT_GURU[col] || col,
        col
      ));
    });
    addRow(panel, state.mode === "murid" ? "Hurufnya bilang" : "Warna font (i’rab)", fontBox);

    var daftarCircle = circleList(s);
    var circleText = daftarCircle.length
      ? daftarCircle.map(function (c) {
          return state.mode === "murid" ? CIRCLE_MURID[c] : CIRCLE_GURU[c];
        }).join("; ")
      : "tidak memengaruhi kata lain";
    addRow(panel, state.mode === "murid" ? "Titiknya bilang" : "Circle (amal)", circleText);

    var amilText;
    if (s.amil === null || s.amil === undefined) {
      amilText = "tidak ada";
    } else if (String(s.amil).indexOf("maknawi:") === 0) {
      amilText = "maknawi: " + String(s.amil).split(":")[1];
    } else if (s.amil === s.id) {
      amilText = "awalan di kata ini sendiri";
    } else {
      var target = ds.stickers.filter(function (x) { return x.id === s.amil; })[0];
      amilText = target ? joined(target) + " — " + textOrEmpty(target.ind) : "id tidak ditemukan";
    }
    addRow(panel, "Datang dari", amilText);

    var deps = ds.stickers.filter(function (x) { return x.amil === s.id && x.id !== s.id; });
    var depBox = el("div");
    if (!deps.length) depBox.textContent = "tidak ada kata yang diubahnya";
    deps.slice(0, 8).forEach(function (d) {
      var b = el("button", "link-btn");
      b.appendChild(el("span", "lang-ar", joined(d)));
      b.appendChild(el("span", "lang-ind", d.ind ? " (" + d.ind + ")" : ""));
      b.type = "button";
      b.addEventListener("click", function () { selectCard(d.id); });
      depBox.appendChild(b);
      depBox.appendChild(document.createTextNode(" "));
    });
    if (deps.length > 8) depBox.appendChild(el("span", null, "… +" + (deps.length - 8)));
    addRow(panel, "Pergi ke", depBox);

    var pieces = tokens(s).filter(function (t) { return t.type === "pill"; });
    if (pieces.length) {
      addRow(panel, "Kepingan", pieces.map(function (t) {
        return teksToken(t, "pill");
      }).join("  ·  "));
    }

    if (state.mode === "guru") addRow(panel, "I’rab", s.irab || "—");
    if (s.catatan) panel.appendChild(el("div", "catatan", "Perlu ahli: " + s.catatan));
    if (s.needs_review !== undefined && Boolean(s.needs_review) !== Boolean(s.catatan)) {
      panel.appendChild(el("div", "catatan", "Catatan: needs_review tidak cocok dengan catatan."));
    }
  }

  function validate(ds) {
    var issues = [];
    var ids = {};
    var referenced = {};
    ds.stickers.forEach(function (s) { if (s.amil) referenced[s.amil] = true; });

    var pNums = [];
    ds.stickers.forEach(function (s, i) {
      var label = s.id || "kartu #" + (i + 1);
      if (!/^S\d{3}A\d{3}(W\d{3}P\d{5}|_NO)$/.test(s.id || "")) {
        issues.push(label + ": id tidak sesuai pola.");
      }
      if (ids[label]) issues.push(label + ": id ganda.");
      ids[label] = true;

      if (s.jenis === "nomor-ayat") {
        if (s.shape !== "lingkaran") issues.push(label + ": nomor ayat harus lingkaran.");
        if (s.amil || s.irab) issues.push(label + ": nomor ayat tidak punya amil/irab.");
        return;
      }

      var m = /^S(\d{3})A(\d{3})W(\d{3})P(\d{5})$/.exec(s.id || "");
      if (m) {
        if (Number(m[1]) !== s.surah || Number(m[2]) !== s.ayat || Number(m[3]) !== s.kata) {
          issues.push(label + ": surah/ayat/kata tidak cocok dengan id.");
        }
        pNums.push(Number(m[4]));
      }

      if (["coklat", "ungu", "abu", "putih"].indexOf(s.bg) === -1 && !/^#/.test(String(s.bg))) {
        issues.push(label + ": bg tidak dikenal (" + s.bg + ").");
      }
      if (s.shape && ["kotak", "oval", "daun", "lingkaran"].indexOf(s.shape) === -1) {
        issues.push(label + ": shape tidak dikenal (" + s.shape + ").");
      }
      circleList(s).forEach(function (c) {
        if (c && ["kuning", "hijau", "merah"].indexOf(c) === -1) issues.push(label + ": warna circle tidak sah (" + c + ").");
      });
      if (Array.isArray(s.circles)) {
        if (s.circles.length !== new Set(s.circles).size) issues.push(label + ": circles mengandung warna ganda.");
        var urut = s.circles.map(function (c) { return CIRCLE_URUTAN.indexOf(c); });
        if (urut.some(function (n, i) { return n < 0 || (i && n < urut[i - 1]); })) {
          issues.push(label + ": circles tidak diurutkan hijau > merah > kuning.");
        }
        if (s.circle && s.circle !== s.circles[0]) {
          issues.push(label + ": circle bukan elemen pertama circles (prioritas hijau > merah > kuning).");
        }
      }

      var toks = tokens(s);
      toks.forEach(function (t, k) {
        var pos = label + " token " + (k + 1);
        var teks = String(t.text || "");
        if (t.type === "pill") {
          if (t.fill === "coklat" && t.border !== "putih") issues.push(pos + ": pill coklat wajib border putih.");
          if (t.fill === "putih" && t.border) issues.push(pos + ": pill putih tidak boleh berborder.");
        }
        if (!tatweelSah(teks, t.type)) issues.push(pos + ": tatweel hiasan (U+0640) tidak sah.");
        var isi = teks.replace(new RegExp("^" + ZWJ), "");
        if (RE_AWAL_MARK.test(isi)) issues.push(pos + ": token diawali harakat tanpa pembawa tatweel.");
        if (t.color && !HEX[t.color]) issues.push(pos + ": warna font tidak sah (" + t.color + ").");
      });
      var tanpa = tanpaSambung(s);
      for (var k = 0; k < toks.length - 1; k++) {
        var ta = String(toks[k].text || "");
        var tb = String(toks[k + 1].text || "");
        var perlu = perluSambung(ta.replace(new RegExp(ZWJ, "g"), ""), tb.replace(new RegExp(ZWJ, "g"), ""));
        var adaKiri = ta.charAt(ta.length - 1) === ZWJ || (toks[k].type === "pill" && ta.charAt(ta.length - 1) === TATWEEL);
        var adaKanan = tb.charAt(0) === ZWJ || tb.charAt(0) === TATWEEL;
        var batas = label + " batas token " + (k + 1) + "｜" + (k + 2);
        if (tanpa.indexOf(k) !== -1) {
          if (adaKiri || tb.charAt(0) === ZWJ) issues.push(batas + ": batas jar mandiri tidak boleh memakai penyambung (v2.4).");
          continue;
        }
        if (perlu && !adaKiri) issues.push(batas + ": sambungan hilang di akhir token.");
        else if (perlu && !adaKanan) issues.push(batas + ": sambungan hilang di awal token.");
        else if (!perlu && ta.charAt(ta.length - 1) === ZWJ) issues.push(batas + ": ZWJ berlebih (huruf tidak menyambung).");
        else if (!perlu && tb.charAt(0) === ZWJ) issues.push(batas + ": ZWJ berlebih (huruf tidak menyambung).");
      }

      // v2.4: huruf mudāra‘ah pada fi'il mudhari' wajib jadi pill coklat berborder.
      if (/mudhari|mudhori/i.test(String(s.irab || ""))) {
        var j = -1;
        for (var q = 0; q < toks.length; q++) {
          if (toks[q].type === "text") { j = q; break; }
        }
        if (j >= 0) {
          var dasar = stripMarks(String(toks[j].text || "")).charAt(0);
          var seb = j > 0 ? toks[j - 1] : null;
          var dasarSeb = seb ? stripMarks(String(seb.text || "")) : "";
          if (HURUF_MUDHOROAH.indexOf(dasar) !== -1 && !(
              seb && seb.type === "pill" && seb.fill === "coklat" &&
              seb.border === "putih" && dasarSeb.length === 1 &&
              HURUF_MUDHOROAH.indexOf(dasarSeb) !== -1)) {
            issues.push(label + ": huruf mudāra‘ah belum jadi pill coklat berborder putih (v2.4).");
          } else if (seb && seb.color && toks[j].color && seb.color !== toks[j].color) {
            issues.push(label + ": warna pill mudāra‘ah beda dari i'rab fi'il (v2.4).");
          }
        }
      }

      var awalanGabung = (s._fitur && s._fitur.prefiks_gabung) || [];
      if (circleList(s).length && !referenced[s.id] && !s.catatan && !awalanGabung.length) {
        issues.push(label + ": circle tanpa justifikasi amil / catatan / awalan gabung.");
      }
      var irab = String(s.irab || "");
      if (circleList(s).length && /ma'thuf|pengikut|na't|badal|taukid/.test(irab) && !/mudhaf|amil/.test(irab)) {
        issues.push(label + ": kata pengikut murni tidak boleh bercircle.");
      }
      if (s.needs_review !== undefined && Boolean(s.needs_review) !== Boolean(s.catatan)) {
        issues.push(label + ": needs_review tidak cocok dengan catatan.");
      }
      if (Array.isArray(s.ind) && s.ind.length !== tokens(s).length) issues.push(label + ": jumlah token ind tidak sama dengan ar.");
      if (Array.isArray(s.eng) && s.eng.length !== tokens(s).length) issues.push(label + ": jumlah token eng tidak sama dengan ar.");
    });

    // v2.4: P boleh melompati nomor kata yang digabung, tetapi tidak ganda/mundur.
    for (var i = 1; i < pNums.length; i++) {
      if (pNums[i] === pNums[i - 1]) {
        issues.push("P ganda di " + pNums[i] + ".");
      } else if (pNums[i] < pNums[i - 1]) {
        issues.push("P mundur di sekitar " + pNums[i - 1] + " → " + pNums[i] + ".");
      }
    }
    return { issues: issues };
  }

  function showValidation() {
    var ds = normalize(dataset());
    var result = validate(ds);
    var panel = $("#detailPanel");
    panel.innerHTML = "";
    panel.appendChild(el("h2", null, "Hasil pemeriksaan"));
    panel.appendChild(el("div", "detail-trans", ds.label + " · " + ds.stickers.length + " kartu"));
    if (!result.issues.length) {
      panel.appendChild(el("div", "detail-row", "Semua aturan struktural lolos. I'rab tetap perlu diperiksa ahli."));
    } else {
      var ul = el("ul", "issue-list");
      result.issues.forEach(function (x) { ul.appendChild(el("li", null, x)); });
      panel.appendChild(ul);
    }
  }

  init();
})();
