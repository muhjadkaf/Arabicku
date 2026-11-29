/* Tampilan Arab: tatweel penghubung di dalam pill.
   Data JSON tidak diubah; ini hanya bentuk yang dikirim ke layar. */
(function () {
  "use strict";

  var TATWEEL = "\u0640";
  var ZWJ = "\u200D";
  var HARAKAT = "\u064B-\u065F\u0670\u06D6-\u06ED";
  var RE_HARAKAT = new RegExp("[" + HARAKAT + "]");
  // Huruf yang tidak menyambung ke kiri (alif, hamzah lepas, dal, dhal, ra', zai, waw, dll).
  var TIDAK_NYAMBUNG = "\u0627\u0623\u0625\u0622\u0671\u067F\u062F\u0630\u0631\u0632\u0648\u0624\u0629\u0621\u0649";
  // Hamzah murni tidak bisa disambung dari kanan.
  var TIDAK_DISAMBUNG = "\u0621";

  function harakat(c) { return RE_HARAKAT.test(c); }

  function pecah(teks) {
    var hasil = [];
    for (var i = 0; i < teks.length;) {
      var c = teks.charAt(i);
      if (c === TATWEEL) {
        hasil.push({ dasar: TATWEEL, teks: c });
        i++;
      } else if (harakat(c)) {
        if (hasil.length) hasil[hasil.length - 1].teks += c;
        else hasil.push({ dasar: "", teks: c });
        i++;
      } else {
        var g = c;
        i++;
        while (i < teks.length && harakat(teks.charAt(i))) {
          g += teks.charAt(i);
          i++;
        }
        hasil.push({ dasar: c, teks: g });
      }
    }
    return hasil;
  }

  function harusBersambung(a, b) {
    return a.dasar && b.dasar &&
      a.dasar !== TATWEEL && b.dasar !== TATWEEL &&
      TIDAK_NYAMBUNG.indexOf(a.dasar) === -1 &&
      TIDAK_DISAMBUNG.indexOf(b.dasar) === -1;
  }

  function tampilPill(teks) {
    var s = String(teks || "").split(ZWJ).join(TATWEEL);
    var bagian = pecah(s);
    var out = "";
    for (var i = 0; i < bagian.length; i++) {
      if (i && harusBersambung(bagian[i - 1], bagian[i])) out += TATWEEL;
      out += bagian[i].teks;
    }
    return out;
  }

  window.RumahLamArab = { tampilPill: tampilPill };
})();
