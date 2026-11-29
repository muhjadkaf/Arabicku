/* Kontrol bahasa bersama: menyembunyikan/menampilkan lapisan ID, EN, dan Arab.
   Dipakai oleh index.html dan referensi.html; dengan aman pada file:// (offline). */
(function () {
  "use strict";

  var KEY = "rumahlam.bahasa";
  var DAFTAR = [
    { k: "ind", s: "ID", n: "Indonesia" },
    { k: "eng", s: "EN", n: "English" },
    { k: "ar", s: "ع", n: "Arab" }
  ];
  var aktif = { ind: true, eng: true, ar: true };

  function kosong() {
    return { ind: true, eng: true, ar: true };
  }

  function artikan(nilai) {
    if (!nilai) return null;
    var teks = String(nilai).trim();
    var objek = null;
    try { objek = JSON.parse(teks); } catch (e) { /* bentuk lama: dipisah koma */ }
    if (objek && typeof objek === "object") {
      var hasil = { ind: true, eng: true, ar: true };
      DAFTAR.forEach(function (d) {
        if (typeof objek[d.k] === "boolean") hasil[d.k] = objek[d.k];
      });
      return hasil;
    }
    var rendah = teks.toLowerCase();
    if (rendah === "semua" || rendah === "all") return kosong();
    if (rendah === "none" || rendah === "tidak") return { ind: false, eng: false, ar: false };
    var pilihan = { ind: false, eng: false, ar: false };
    var ada = false;
    rendah.split(/[,+]/).forEach(function (x) {
      x = x.trim();
      if (Object.prototype.hasOwnProperty.call(pilihan, x)) {
        pilihan[x] = true;
        ada = true;
      }
    });
    return ada ? pilihan : null;
  }

  function bacaSimpanan() {
    try { return artikan(window.localStorage.getItem(KEY)); }
    catch (e) { return null; }
  }

  function simpan() {
    try { window.localStorage.setItem(KEY, JSON.stringify(aktif)); }
    catch (e) { /* file:// mungkin melarang localStorage; tampilan tetap berubah */ }
  }

  function terapkan() {
    var tubuh = document.body;
    if (!tubuh) return;
    DAFTAR.forEach(function (d) {
      tubuh.classList.toggle("hide-" + d.k, !aktif[d.k]);
    });
  }

  function sinkronTombol() {
    var grup = document.getElementById("langToggle");
    if (!grup) return;
    Array.prototype.forEach.call(grup.querySelectorAll("button[data-lang]"), function (b) {
      var k = b.getAttribute("data-lang");
      var hidup = Boolean(aktif[k]);
      b.classList.toggle("active", hidup);
      b.setAttribute("aria-pressed", hidup ? "true" : "false");
    });
  }

  function init(onChange) {
    var dariUrl = new URLSearchParams(window.location.search).get("lang");
    var pilihan = artikan(dariUrl) || bacaSimpanan();
    if (pilihan) aktif = pilihan;

    var grup = document.getElementById("langToggle");
    if (grup) {
      DAFTAR.forEach(function (d) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("data-lang", d.k);
        b.setAttribute("aria-label", "Tampilkan " + d.n);
        b.title = "Tampilkan/sembunyikan " + d.n;
        b.textContent = d.s;
        b.addEventListener("click", function () {
          aktif[d.k] = !aktif[d.k];
          simpan();
          terapkan();
          sinkronTombol();
          if (typeof onChange === "function") onChange(aktif);
        });
        grup.appendChild(b);
      });
    }

    terapkan();
    sinkronTombol();
  }

  window.RumahLamBahasa = {
    init: init,
    aktif: function (k) { return Boolean(aktif[k]); }
  };
})();
