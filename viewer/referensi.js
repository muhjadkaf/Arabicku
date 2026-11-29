/* Indeks referensi — pencarian, filter, dan pembahasan pola dari tujuh dataset. */
(function () {
  "use strict";

  var DATA = window.REFERENSI_DATA;
  var BAHASA = window.RumahLamBahasa || {
    init: function () {}, aktif: function () { return true; }
  };
  var ARAH = window.RumahLamArab || null;
  function teksToken(t, tipe) {
    var isi = t.t || "";
    return tipe === "pill" && ARAH ? ARAH.tampilPill(isi) : isi;
  }
  var daftar = document.getElementById("daftar");
  var detail = document.getElementById("detail");
  if (!DATA || !daftar || !detail) return;

  var HEX = {
    hitam: "#000000", hijau: "#03FF13", merah: "#FF0606", kuning: "#FFE600",
    coklat: "#B57810", ungu: "#E1BEE7", abu: "#9E9E9E", putih: "#FFFFFF"
  };
  var PILL = {
    kuning: "#FFF450", hijau: "#4FFF59", merah: "#FF5252",
    putih: "#FFFFFF", coklat: "#B57810"
  };
  var JUDUL = {
    pola: "Pola & Diskusi",
    kosakata: "Kosakata (kata + pill)",
    kalimat: "Kalimat / ayat / paragraf"
  };
  var PETUNJUK = {
    pola: "Pilih pola untuk melihat penjelasan, perbandingan varian, dan contoh dari dataset.",
    kosakata: "Klik kosakata untuk melihat semua bentuk, warna, i'rab, dan penggunaan dalam kalimat korpus.",
    kalimat: "Klik ayat/paragraf untuk melihat susunan kartu dan terjemahnya."
  };

  var param = new URLSearchParams(location.search);
  var state = {
    tab: param.get("tab") || "pola",
    q: param.get("cari") || "",
    dataset: "semua", pola: "semua", fill: "semua", status: "semua",
    pilih: param.get("pilih") || ""
  };
  if (!JUDUL[state.tab]) state.tab = "pola";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function bersih(s) {
    return String(s || "").replace(/`/g, "").replace(/\*\*/g, "");
  }

  function warna(nama, cadangan) {
    return HEX[nama] || cadangan || "#000000";
  }

  function tokenNode(t) {
    var type = t.y === "pill" ? "pill" : "text";
    var n = el("span", "token type-" + type + (t.b ? " has-border" : ""));
    n.textContent = teksToken(t, type);
    if (type === "pill") n.style.setProperty("--pill-bg", PILL[t.f] || "#FFF450");
    n.style.setProperty("--token-color", warna(t.w, type === "pill" ? "#000000" : null));
    return n;
  }

  function kartuNode(contoh, maks) {
    var wrap = el("div", "ref-contoh");
    var ar = el("div", "ref-kosakata lang-ar");
    (contoh.ar || []).slice(0, maks || 20).forEach(function (t) {
      var w = el("span", "ref-token-wrap");
      w.appendChild(tokenNode(t));
      ar.appendChild(w);
    });
    wrap.appendChild(ar);
    var meta = el("div", "ref-meta");
    meta.appendChild(document.createTextNode(contoh.id + " · " + contoh.ds + " · "
      + (contoh.irab || "i'rab belum ada")));
    wrap.appendChild(meta);
    if (contoh.ind) wrap.appendChild(el("div", "ref-terjemah lang-ind", contoh.ind));
    if (contoh.eng) wrap.appendChild(el("div", "ref-terjemah lang-eng", contoh.eng));
    var link = el("a", "ref-link", "Lihat di Peta Kata →");
    link.href = "peta-v24.html?dataset=" + encodeURIComponent(contoh.ds)
      + "&ayat=" + encodeURIComponent(contoh.ayat)
      + "&card=" + encodeURIComponent(contoh.id);
    wrap.appendChild(link);
    return wrap;
  }

  function chip(teks, kelas) {
    return el("span", "ref-chip " + (kelas || ""), teks);
  }

  function induk(key) {
    if (key.indexOf("ali:") === 0) return "ali-ya";
    if (key.indexOf("lam-jar:") === 0) return "lam-jar";
    if (key.indexOf("la:") === 0) return "la-satu-pill";
    if (key === "lam-lain") return "lam-putih";
    if (key === "dhamir" || key === "mudhoroah") return "dhamir-mudhoroah";
    return key;
  }

  function polaCocok(entry, filter) {
    if (filter === "semua") return true;
    return entry.pola.indexOf(filter) >= 0
      || entry.pola.indexOf(induk(filter)) >= 0;
  }

  function isiPencarian(entry) {
    var q = state.q.trim().toLowerCase();
    if (!q) return true;
    return String(entry.hay || "").toLowerCase().indexOf(q) >= 0;
  }

  function hayKosakata(e) {
    return [e.dasar, e.kata_kunci, e.status]
      .concat(e.pola || [])
      .concat((e.bentuk || []).map(function (b) { return b.teks; }))
      .concat(e.semua_id || []).join(" ");
  }

  function hayKalimat(k) {
    return [k.kunci, k.dataset, k.unit, k.teks, (k.token || []).join(" "),
      k.terjemah.ind, k.terjemah.eng, (k.pola || []).join(" ")].join(" ");
  }

  function hayPola(p) {
    var out = [p.id, p.judul, p.ringkas, p.tanya, p.kesimpulan, p.kata_kunci, p.status];
    (p.varian || []).forEach(function (v) {
      out.push(v.nama, v.kapan);
      out = out.concat(v.bentuk || [], v.dasar || []);
      (v.contoh || []).forEach(function (c) { out.push(c.id); });
    });
    return out.join(" ");
  }

  function tersaring() {
    var q = state.q.trim();
    if (state.tab === "kosakata") {
      return DATA.kosakata.filter(function (e) {
        if (state.dataset !== "semua" && !e.dataset[state.dataset]) return false;
        if (!polaCocok(e, state.pola)) return false;
        if (state.fill !== "semua" && !e.fill[state.fill]) return false;
        if (state.status !== "semua" && e.status !== state.status) return false;
        return isiPencarian({ hay: hayKosakata(e) });
      });
    }
    if (state.tab === "kalimat") {
      return DATA.kalimat.filter(function (k) {
        if (state.dataset !== "semua" && k.dataset !== state.dataset) return false;
        if (state.pola !== "semua" && k.pola.indexOf(state.pola) < 0
            && k.pola.indexOf(induk(state.pola)) < 0) return false;
        return isiPencarian({ hay: hayKalimat(k) });
      });
    }
    return DATA.pola.filter(function (p) {
      if (state.pola !== "semua" && p.id !== state.pola
          && p.id !== induk(state.pola)) return false;
      return isiPencarian({ hay: hayPola(p) });
    });
  }

  function barisKosakata(e) {
    var row = el("button", "ref-row");
    row.type = "button";
    var top = el("div", "ref-row-top");
    var arab = el("span", "ref-ar lang-ar", e.dasar);
    top.appendChild(arab);
    top.appendChild(el("span", "ref-meta", e.jumlah + " token"));
    top.appendChild(chip(e.status === "disetujui" ? "disetujui" : "draf", e.status));
    row.appendChild(top);

    var bawah = el("div", "ref-row-bawah");
    var mini = el("span", "ref-kosakata lang-ar");
    (e.bentuk || []).slice(0, 3).forEach(function (b) {
      var contoh = { ar: [{ t: b.teks, y: "pill", f: Object.keys(e.fill)[0] || "putih" }] };
      mini.appendChild(kartuMini(contoh));
    });
    bawah.appendChild(mini);
    Object.keys(e.fill || {}).slice(0, 3).forEach(function (f) {
      bawah.appendChild(chip(f, f === "None" ? "" : f));
    });
    Object.keys(e.dataset || {}).forEach(function (d) {
      bawah.appendChild(chip(d));
    });
    row.appendChild(bawah);
    row.addEventListener("click", function () { tampilKosakata(e, row); });
    return row;
  }

  function kartuMini(contoh) {
    var w = el("span", "ref-token-wrap");
    var n = el("span", "token type-pill");
    n.textContent = teksToken(contoh.ar[0], "pill");
    n.style.setProperty("--pill-bg", PILL[contoh.ar[0].f] || "#FFF450");
    w.appendChild(n);
    return w;
  }

  function barisKalimat(k) {
    var row = el("button", "ref-row");
    row.type = "button";
    var top = el("div", "ref-row-top");
    top.appendChild(el("span", "ref-judul", k.kunci));
    top.appendChild(el("span", "ref-meta", "· " + k.unit + " " + k.ayat
      + " · " + k.kartu.length + " kartu"));
    row.appendChild(top);
    row.appendChild(el("div", "ref-ar kecil lang-ar", k.teks));
    var bawah = el("div", "ref-row-bawah");
    (k.pola || []).slice(0, 4).forEach(function (p) { bawah.appendChild(chip(p)); });
    bawah.appendChild(chip(k.dataset));
    row.appendChild(bawah);
    row.addEventListener("click", function () { tampilKalimat(k, row); });
    return row;
  }

  function barisPola(p) {
    var row = el("button", "ref-row");
    row.type = "button";
    var top = el("div", "ref-row-top");
    top.appendChild(el("span", "ref-judul", bersih(p.judul)));
    row.appendChild(top);
    row.appendChild(el("div", "ref-meta", bersih(p.ringkas)));
    var bawah = el("div", "ref-row-bawah");
    (p.varian || []).forEach(function (v) {
      bawah.appendChild(chip(v.nama.split("—")[0].trim() + ": " + v.jumlah));
    });
    bawah.appendChild(chip(p.status, p.status.indexOf("diskusi") >= 0 ? "draf" : "disetujui"));
    row.appendChild(bawah);
    row.addEventListener("click", function () { tampilPola(p, row); });
    return row;
  }

  function aktifkan(row) {
    Array.prototype.forEach.call(daftar.querySelectorAll(".ref-row"), function (n) {
      n.classList.toggle("is-aktif", n === row);
    });
  }

  function judulDetail(judul, sub, kelas) {
    detail.innerHTML = "";
    detail.appendChild(el("h2", kelas || null, judul));
    detail.appendChild(el("div", "ref-sub", sub || ""));
  }

  function kotakNode(teks, kelas) {
    return el("div", "ref-kotak " + (kelas || ""), bersih(teks));
  }

  function kotak(teks, kelas) {
    detail.appendChild(kotakNode(teks, kelas));
  }

  function daftarTeks(judul, array) {
    if (!array || !array.length) return;
    detail.appendChild(el("h3", null, judul));
    var ul = el("ul");
    array.forEach(function (x) { ul.appendChild(el("li", null, bersih(x))); });
    detail.appendChild(ul);
  }

  function tampilPola(p, row) {
    aktifkan(row);
    judulDetail(bersih(p.judul), "Status: " + p.status);
    kotak(p.tanya, "standar");
    kotak(p.ringkas);
    daftarTeks("Penjelasan", p.penjelasan);

    detail.appendChild(el("h3", null, "Perbandingan varian"));
    (p.varian || []).forEach(function (v) {
      var box = el("div", "ref-varian");
      box.appendChild(el("b", null, v.nama));
      box.appendChild(el("div", "ref-meta", v.jumlah + " kejadian"));
      if (v.bentuk && v.bentuk.length) {
        var ar = el("div", "ref-ar kecil lang-ar");
        ar.textContent = v.bentuk.join("  ·  ");
        box.appendChild(ar);
      }
      box.appendChild(el("div", "ref-kapan", bersih(v.kapan)));
      (v.contoh || []).slice(0, 4).forEach(function (c) {
        var mini = el("div", "ref-contoh");
        var w = el("span", "ref-kosakata lang-ar");
        (c.ar || []).forEach(function (t) {
          var x = el("span", "ref-token-wrap");
          x.appendChild(tokenNode(t));
          w.appendChild(x);
        });
        mini.appendChild(w);
        mini.appendChild(el("div", "ref-id", c.id + " · " + (c.irab || "—")));
        box.appendChild(mini);
      });
      detail.appendChild(box);
    });
    kotak(p.kesimpulan, "diskusi");
  }

  function kalimatKorpus(e) {
    var dasar = e.dasar;
    var ids = {};
    (e.semua_id || []).forEach(function (id) { ids[id] = true; });
    var out = [];
    (DATA.kalimat || []).forEach(function (k) {
      var hit = (k.token || []).indexOf(dasar) >= 0;
      if (!hit) {
        for (var i = 0; i < (k.kartu || []).length; i++) {
          if (ids[k.kartu[i]]) { hit = true; break; }
        }
      }
      if (hit) out.push(k);
    });
    return out;
  }

  function barisKorpus(k, dasar) {
    var wrap = el("div", "ref-contoh ref-korpus");
    var meta = el("div", "ref-meta");
    meta.appendChild(document.createTextNode(k.kunci + " · " + k.dataset + " · " + k.unit + " " + k.ayat));
    wrap.appendChild(meta);
    var ar = el("div", "ref-kosakata lang-ar");
    (k.token || []).forEach(function (t) {
      var c = el("span", "ref-chip lang-ar" + (t === dasar ? " ref-hit" : ""), t);
      ar.appendChild(c);
    });
    wrap.appendChild(ar);
    if (k.teks) wrap.appendChild(el("div", "ref-ar kecil lang-ar", k.teks));
    if (k.terjemah && k.terjemah.ind) wrap.appendChild(el("div", "ref-terjemah lang-ind", k.terjemah.ind));
    if (k.terjemah && k.terjemah.eng) wrap.appendChild(el("div", "ref-terjemah lang-eng", k.terjemah.eng));
    var link = el("a", "ref-link", "Buka ayat di Peta Kata →");
    link.href = "peta-v24.html?dataset=" + encodeURIComponent(k.dataset)
      + "&ayat=" + encodeURIComponent(k.ayat)
      + (k.kartu && k.kartu[0] ? "&card=" + encodeURIComponent(k.kartu[0]) : "");
    wrap.appendChild(link);
    return wrap;
  }

  function tampilKosakata(e, row) {
    aktifkan(row);
    judulDetail(e.dasar, e.status + " · " + e.jumlah + " token · "
      + Object.keys(e.dataset || {}).join(", "), "lang-ar");
    detail.appendChild(el("div", "ref-ar besar lang-ar", e.dasar));

    detail.appendChild(el("h3", null, "Bentuk yang muncul"));
    (e.bentuk || []).forEach(function (b) {
      var line = el("div", "ref-meta lang-ar");
      line.textContent = b.teks.replace(/\u200D/g, "·").replace(/\u0640/g, "-")
        + "  × " + b.n;
      detail.appendChild(line);
    });

    detail.appendChild(el("h3", null, "Jenis, warna, dan i'rab"));
    var ringkas = el("div", "ref-kotak");
    ringkas.appendChild(el("div", null, "Jenis: " + JSON.stringify(e.jenis)));
    ringkas.appendChild(el("div", null, "Fill: " + JSON.stringify(e.fill)));
    ringkas.appendChild(el("div", null, "Warna huruf: " + JSON.stringify(e.warna)));
    if (Object.keys(e.border || {}).length) {
      ringkas.appendChild(el("div", null, "Border: " + JSON.stringify(e.border)));
    }
    detail.appendChild(ringkas);
    daftarTeks("I'rab yang tercatat", (e.irab || []).map(function (x) {
      return x.teks + " × " + x.n;
    }));

    detail.appendChild(el("h3", null, "Contoh kartu"));
    (e.contoh || []).slice(0, 4).forEach(function (c) {
      detail.appendChild(kartuNode(c));
    });

    var korpus = kalimatKorpus(e);
    detail.appendChild(el("h3", null, "Penggunaan dalam korpus (" + korpus.length + " kalimat/ayat)"));
    if (!korpus.length) {
      detail.appendChild(el("div", "ref-kosong", "Belum ada kalimat korpus yang cocok untuk entri ini."));
    } else {
      var batas = 8;
      var wadah = el("div", "ref-korpus-wrap");
      korpus.slice(0, batas).forEach(function (k) { wadah.appendChild(barisKorpus(k, e.dasar)); });
      detail.appendChild(wadah);
      if (korpus.length > batas) {
        var lagi = el("button", "ref-link ref-more", "Tampilkan " + (korpus.length - batas) + " lagi");
        lagi.type = "button";
        lagi.addEventListener("click", function () {
          korpus.slice(batas).forEach(function (k) { wadah.appendChild(barisKorpus(k, e.dasar)); });
          lagi.remove();
        });
        detail.appendChild(lagi);
      }
    }

    detail.appendChild(el("h3", null, "Semua id kartu (" + e.semua_id.length + ")"));
    detail.appendChild(el("div", "ref-daftar-id", e.semua_id.slice(0, 80).join("  ")
      + (e.semua_id.length > 80 ? " …" : "")));
  }

  function tampilKalimat(k, row) {
    aktifkan(row);
    judulDetail(k.kunci, k.label + " · " + k.unit + " " + k.ayat);
    var ar = el("div", "ref-kosakata lang-ar");
    (k.token || []).forEach(function (t) {
      ar.appendChild(el("span", "ref-chip lang-ar", t));
    });
    detail.appendChild(el("h3", null, "Token dasar"));
    detail.appendChild(ar);

    detail.appendChild(el("h3", null, "Teks dari hasil kodifikasi"));
    detail.appendChild(el("div", "ref-ar besar lang-ar", k.teks));

    var terjemah = el("div", "lang-terjemah");
    terjemah.appendChild(el("h3", null, "Terjemah (" + k.sumber_terjemah + ")"));
    if (k.terjemah.ind) terjemah.appendChild(kotakNode(k.terjemah.ind, "lang-ind"));
    if (k.terjemah.eng) terjemah.appendChild(kotakNode(k.terjemah.eng, "lang-eng"));
    detail.appendChild(terjemah);

    detail.appendChild(el("h3", null, "Kartu dalam " + k.unit + " ini (" + k.kartu.length + ")"));
    detail.appendChild(el("div", "ref-daftar-id", k.kartu.join("  ")));
    detail.appendChild(el("div", "ref-meta",
      "Buka satu kartu lewat id di atas pada kolom Cari, atau klik contoh pada tab Pola."));
  }

  function render() {
    document.getElementById("refJudul").textContent = JUDUL[state.tab];
    document.getElementById("refPetunjuk").textContent = PETUNJUK[state.tab];
    var kontekstual = state.tab === "kosakata";
    document.getElementById("filterFill").disabled = !kontekstual;
    document.getElementById("filterStatus").disabled = !kontekstual;

    Array.prototype.forEach.call(document.querySelectorAll(".segmented [data-tab]"), function (b) {
      b.classList.toggle("active", b.getAttribute("data-tab") === state.tab);
    });

    var hasil = tersaring();
    document.getElementById("hitung").textContent = hasil.length + " entri";
    daftar.innerHTML = "";
    if (!hasil.length) {
      daftar.appendChild(el("div", "ref-kosong", "Tidak ada yang cocok. Coba kata kunci lain atau kosongkan filter."));
      detail.innerHTML = '<div class="empty">Tidak ada entri yang dipilih.</div>';
      return;
    }
    hasil.slice(0, 500).forEach(function (e) {
      if (state.tab === "kosakata") daftar.appendChild(barisKosakata(e));
      else if (state.tab === "kalimat") daftar.appendChild(barisKalimat(e));
      else daftar.appendChild(barisPola(e));
    });
    if (hasil.length > 500) {
      daftar.appendChild(el("div", "ref-kosong", "Menampilkan 500 dari " + hasil.length + " entri. Perkecil filter."));
    }
  }

  function isiSelect(id, nilai, label) {
    var sel = document.getElementById(id);
    nilai.forEach(function (v, i) {
      var o = el("option", null, label ? label[i] : v);
      o.value = v;
      sel.appendChild(o);
    });
  }

  function init() {
    BAHASA.init();
    var ds = ["semua"].concat(DATA.sumber.dataset);
    isiSelect("filterDataset", ds);

    var polaKeys = ["semua"].concat(DATA.pola.map(function (p) { return p.id; }));
    var polaLabel = ["Semua pola"].concat(DATA.pola.map(function (p) { return p.id; }));
    Object.keys(DATA.ringkasan.pola || {}).forEach(function (k) {
      if (k.indexOf(":") > 0 || k === "dhamir" || k === "mudhoroah" || k === "lam-lain") {
        polaKeys.push(k);
        polaLabel.push(induk(k) + " › " + k + " (" + DATA.ringkasan.pola[k] + ")");
      }
    });
    isiSelect("filterPola", polaKeys, polaLabel);

    var fills = {};
    DATA.kosakata.forEach(function (e) {
      Object.keys(e.fill || {}).forEach(function (f) { fills[f] = true; });
    });
    isiSelect("filterFill", ["semua"].concat(Object.keys(fills).sort()));
    isiSelect("filterStatus", ["semua", "disetujui", "draf"]);

    document.getElementById("cari").value = state.q;
    document.getElementById("cari").addEventListener("input", function (e) {
      state.q = e.target.value;
      render();
    });
    var filterMap = {
      filterDataset: "dataset", filterPola: "pola",
      filterFill: "fill", filterStatus: "status"
    };
    Object.keys(filterMap).forEach(function (id) {
      document.getElementById(id).addEventListener("change", function (e) {
        state[filterMap[id]] = e.target.value;
        render();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".segmented [data-tab]"), function (b) {
      b.addEventListener("click", function () {
        state.tab = b.getAttribute("data-tab");
        render();
      });
    });

    render();

    if (state.pilih) {
      var row = Array.prototype.filter.call(daftar.querySelectorAll(".ref-row"), function (n) {
        return n.textContent.indexOf(state.pilih) >= 0;
      })[0];
      if (row) row.click();
    }
  }

  init();
})();
