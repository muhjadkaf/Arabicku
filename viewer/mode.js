/* Mode Murid/Guru bersama — disimpan di localStorage, dibaca semua halaman viewer. */
(function () {
  "use strict";
  var KEY = "rumahlam.mode";
  var CFG = "rumahlam.github";
  function get() { try { return localStorage.getItem(KEY) || "murid"; } catch (_) { return "murid"; } }
  function set(v) { try { localStorage.setItem(KEY, v === "guru" ? "guru" : "murid"); } catch (_) {} }
  function isGuru() { return get() === "guru"; }
  function getCfg() {
    try { return JSON.parse(localStorage.getItem(CFG) || "{}") || {}; } catch (_) { return {}; }
  }
  function setCfg(obj) { try { localStorage.setItem(CFG, JSON.stringify(obj || {})); } catch (_) {} }
  window.RumahLamMode = { get: get, set: set, isGuru: isGuru, getCfg: getCfg, setCfg: setCfg, KEY: KEY };
})();