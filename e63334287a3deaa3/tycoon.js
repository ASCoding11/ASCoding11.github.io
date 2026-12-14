/*
 * Tycoon kit: the economy helpers shared by the Back Room's tycoon games (Idle Woodshop Tycoon, Idle Mine Tycoon, Idle Garage Tycoon).
 *
 *   <script src="../tycoon.js"></script>        before the game's own scripts; gives window.Tycoon
 *   const T = require('../tycoon.js')           the same object in node, for the games' tests
 *
 * It holds only maths and saving. Each game keeps its own state, numbers, save key and look; nothing here knows which
 * game is running, so one game's money can never reach another's.
 *
 * NUMBERS. fmt(n) writes 999, 1.25K, 3.4M, 12B, 1T, then 1aa, 1ab ... 1az, 1ba ... (each step x1000). sci = true on
 * Tycoon switches every game on the page to 1.23e15 style. NaN, Infinity and negatives (where they shouldn't be) are
 * shown as 0 and safe(n) turns them into 0, so a bad value never spreads. Plain JS numbers are exact to 2^53 and
 * reach 1.8e308, past where these games end, so no big-number library is needed; saves store them as plain JSON.
 *
 * UPGRADE COSTS. The cost of the next level when a thing is at level L is cost(c0, g, L) = c0 * g^(L-1)
 * (c0: the first upgrade's price, g: growth per level). Buying n at once costs bulk(c0, g, L, n), the sum of the next
 * n prices (c0*g^(L-1) * (g^n - 1) / (g - 1), or n times the price when g is 1). maxBuy(...) is the most levels the
 * cash covers, checked against bulk() so the price shown is always the price charged. qty(mode, ...) turns the buy
 * button's mode (1, 10, 25, 100, 'next' for the next milestone, 'max') into a level count, capped by maxLevel.
 *
 * MILESTONES. A list of levels like [10, 25, 50, 100, 200, 400, 800]; next(L, list) is the next one above L,
 * passed(L, list) how many are at or below L (so a x2 per milestone is 2^passed, counted once whatever happens).
 *
 * PRESTIGE. prestige(value, unit) = floor(10 * sqrt(value / unit)), unit 1e6 by default ($1M = 10, $100M = 100).
 *
 * SAVING. store(key, version, migrate) gives { load(), save(obj), wipe(), exportText(obj), importText(text) }.
 * save() writes the object (with v = version and savedAt) to localStorage[key], after moving the last good save to
 * key + ':bak'; load() reads key, falls back to the backup if the main one is missing or broken, runs migrate(obj, v)
 * for older versions, and returns null when there is nothing (or storage is blocked: the game then just plays without
 * saving). exportText / importText are a copy-paste code (base64 JSON) for moving a save between browsers.
 *
 * OFFLINE. away(lastSeen, now, capSeconds) = how many seconds to pay for, 0 to cap (24 h by default), never negative
 * (a clock set back gives 0). A game pays offline earnings once: it adds the reward, sets its own lastSeen to now and
 * saves straight away, so a reload finds nothing more to pay.
 *
 * STEPPING. stepper(dt, fn) returns a function tick(realSeconds) that calls fn(dt) a whole number of times (at most
 * maxSteps per call, the rest dropped), so the economy runs the same at 20 or 144 frames a second.
 */
(function (root) {
  'use strict';
  var T = {};
  T.sci = false;

  var SUF = ['', 'K', 'M', 'B', 'T'];
  function letters(i) {           // 0 -> aa, 1 -> ab, ... 25 -> az, 26 -> ba
    var a = Math.floor(i / 26), b = i % 26;
    return String.fromCharCode(97 + (a % 26)) + String.fromCharCode(97 + b);
  }
  function safe(n) { return (typeof n === 'number' && isFinite(n) && n > 0) ? n : 0; }
  T.safe = safe;
  // Drop trailing zeros after a decimal point only: '1.50' -> '1.5', '2.00' -> '2', but '140' stays '140'.
  function trim(s) { return s.indexOf('.') >= 0 ? s.replace(/\.?0+$/, '') : s; }

  T.fmt = function (n, digits) {
    if (typeof n !== 'number' || !isFinite(n)) return '0';
    var neg = n < 0; n = Math.abs(n);
    var s;
    if (n < 1000) {
      s = n >= 100 || n === Math.floor(n) ? String(Math.floor(n)) : n >= 10 ? n.toFixed(1).replace(/\.0$/, '') : trim(n.toFixed(2));
    } else if (T.sci && n >= 1e6) {
      var e = Math.floor(Math.log10(n)), m = n / Math.pow(10, e);
      if (m >= 9.995) { m = 1; e++; }
      s = m.toFixed(2) + 'e' + e;
    } else {
      var k = Math.floor(Math.log10(n) / 3), v = n / Math.pow(1000, k);
      if (v >= 999.5) { v = v / 1000; k++; }
      var suf = k < SUF.length ? SUF[k] : letters(k - SUF.length);
      var d = digits == null ? (v >= 100 ? 0 : v >= 10 ? 1 : 2) : digits;
      s = trim(v.toFixed(d)) + suf;
    }
    return (neg ? '-' : '') + s;
  };
  T.money = function (n) { return (n < 0 ? '-$' : '$') + T.fmt(Math.abs(n)); };
  T.time = function (sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (h) return h + 'h ' + (m < 10 ? '0' : '') + m + 'm';
    if (m) return m + 'm ' + (s < 10 ? '0' : '') + s + 's';
    return s + 's';
  };

  // ---- upgrade costs
  T.cost = function (c0, g, L) { return c0 * Math.pow(g, Math.max(0, L - 1)); };
  T.bulk = function (c0, g, L, n) {
    if (n <= 0) return 0;
    var first = T.cost(c0, g, L);
    if (Math.abs(g - 1) < 1e-12) return first * n;
    return first * (Math.pow(g, n) - 1) / (g - 1);
  };
  T.maxBuy = function (c0, g, L, cash, cap) {
    cash = safe(cash);
    cap = cap == null ? Infinity : Math.max(0, cap);
    var first = T.cost(c0, g, L);
    if (!(first > 0) || cash < first || cap <= 0) return 0;
    var n = Math.abs(g - 1) < 1e-12 ? Math.floor(cash / first) : Math.floor(Math.log(cash * (g - 1) / first + 1) / Math.log(g));
    n = Math.min(Math.max(0, n), cap);
    while (n > 0 && T.bulk(c0, g, L, n) > cash) n--;          // floating point can be one over
    while (n < cap && T.bulk(c0, g, L, n + 1) <= cash) n++;   // or one under
    return n;
  };
  T.next = function (L, list) { for (var i = 0; i < list.length; i++) if (list[i] > L) return list[i]; return 0; };
  T.passed = function (L, list) { var c = 0; for (var i = 0; i < list.length; i++) if (L >= list[i]) c++; return c; };
  // mode: 1 | 10 | 25 | 100 | 'next' | 'max'. Returns how many levels that button buys now (0 if it can't).
  // For 1/10/25/100 the full count is returned even when unaffordable, so the price can be shown; 'max' is what the
  // cash covers (at least 1 so it can show the next price).
  T.qty = function (mode, c0, g, L, cash, maxLevel, milestones) {
    var room = maxLevel == null ? Infinity : Math.max(0, maxLevel - L);
    if (room <= 0) return 0;
    if (mode === 'max') return Math.max(1, T.maxBuy(c0, g, L, cash, room));
    if (mode === 'next') { var nx = T.next(L, milestones || []); return Math.min(room, nx ? nx - L : 1); }
    return Math.min(room, +mode || 1);
  };

  T.prestige = function (value, unit) { return Math.floor(10 * Math.sqrt(safe(value) / (unit || 1e6))); };

  // ---- offline and stepping
  T.away = function (lastSeen, now, cap) {
    if (!lastSeen || !now) return 0;
    var s = (now - lastSeen) / 1000;
    if (!(s > 0)) return 0;
    return Math.min(s, cap || 86400);
  };
  T.stepper = function (dt, fn, maxSteps) {
    var acc = 0, max = maxSteps || 240;
    return function (real) {
      if (!(real > 0)) return 0;
      acc += Math.min(real, dt * max);
      var n = 0;
      while (acc >= dt && n < max) { fn(dt); acc -= dt; n++; }
      if (n >= max) acc = 0;
      return n;
    };
  };

  // ---- saving
  function ls() { try { return root.localStorage || null; } catch (e) { return null; } }
  function parse(s) { if (!s) return null; try { var o = JSON.parse(s); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
  T.store = function (key, version, migrate) {
    var api = {
      ok: true,
      load: function () {
        var st = ls(); if (!st) { api.ok = false; return null; }
        var raw, bak;
        try { raw = st.getItem(key); bak = st.getItem(key + ':bak'); } catch (e) { api.ok = false; return null; }
        var o = parse(raw) || parse(bak);
        if (!o) return null;
        if (migrate && (o.v || 0) < version) { try { o = migrate(o, o.v || 0) || o; } catch (e) {} }
        o.v = version;
        return o;
      },
      save: function (obj) {
        var st = ls(); if (!st) { api.ok = false; return false; }
        obj.v = version; obj.savedAt = Date.now();
        var s;
        try { s = JSON.stringify(obj); } catch (e) { return false; }
        try {
          var prev = st.getItem(key);
          if (prev && parse(prev)) st.setItem(key + ':bak', prev);
          st.setItem(key, s);
          api.ok = true; return true;
        } catch (e) { api.ok = false; return false; }
      },
      wipe: function () { var st = ls(); if (!st) return; try { st.removeItem(key); st.removeItem(key + ':bak'); } catch (e) {} },
      exportText: function (obj) {
        var copy = {}; for (var k in obj) copy[k] = obj[k];
        copy.v = version;
        var s = JSON.stringify(copy);
        try { return (root.btoa ? root.btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64')); } catch (e) { return ''; }
      },
      importText: function (text) {
        var s;
        try { s = root.atob ? decodeURIComponent(escape(root.atob(String(text).trim()))) : Buffer.from(String(text).trim(), 'base64').toString('utf8'); } catch (e) { return null; }
        var o = parse(s);
        if (!o) return null;
        if (migrate && (o.v || 0) < version) { try { o = migrate(o, o.v || 0) || o; } catch (e) {} }
        return o;
      }
    };
    return api;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else root.Tycoon = T;
})(typeof window !== 'undefined' ? window : globalThis);
