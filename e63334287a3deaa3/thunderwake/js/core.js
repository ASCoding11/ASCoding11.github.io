/*
 * Thunderwake: core namespace (window.TW), every feel number, settings, the save, small maths helpers and the event bus.
 * Everything else adds itself to TW; load order is in index.html, the story and the code contract in DESIGN.md.
 *
 * Units: metres, seconds, radians. +Y up. yaw 0 faces +Z, positive yaw turns toward +X. A character's left is +X.
 */
(function () {
  'use strict';
  var TW = window.TW = window.TW || {};
  TW.GAME_NAME = 'Thunderwake'; TW.SLUG = 'thunderwake'; TW.ASSET_V = '2';
  TW.STEP = 1 / 60;

  // ------------------------------------------------------------------ tuning: every number that decides how it feels
  TW.TUNING = {
    gravity: 20, stepUp: 0.45, radius: 0.36, sens: 0.0022, camFov: 58,
    hero: { run: 5.4, sprint: 7.8, aim: 2.6, accel: 44, decel: 38, turn: 15, jump: 7.2, hp: 100, regen: 7, regenAfter: 5, dodge: 10.5, back: { heavy: { up: 5.0, go: 8.2 }, free: { up: 5.7, go: 8.8 }, side: 5, bend: 24 }, dodgeT: 0.36, dodgeCool: 0.28, dodgeSafe: 0.30 },
    hammer: { strike: [34, 34, 62], reach: 2.5, lunge: 3, speed: 46, range: 46, dmg: 48, bend: 3.4, shake: 0.10, home: 1.3, backDmg: 40, catchT: 0.35, draw: 0.55, pin: 3,
      slam: 70, slamR: 5, slamHigh: 7.5, bolt: 85, jump: 0.6, jumps: 6, jumpLen: 9, charges: 3, perStrike: 0.08, perSky: 0.55, whirl: 26, whirlRate: 5, whirlR: 2.4, whirlT: 3 },
    belt: { t: 8, k: 2, fill: 1 / 2400 },       // fills by damage dealt
    chariot: { slow: 24, cruise: 38, fast: 58 },
    noise: { sneak: 1.4, walk: 5, run: 12 }
  };

  // ------------------------------------------------------------------ settings (this browser only)
  var SKEY = 'thunderwake:settings', had = null;
  TW.settings = { quality: null, sens: 1, invertY: false, volume: 0.85, music: 0.6, voice: 1, shake: true, flashes: true, subtitles: true, vibrate: true, difficulty: 'normal', assist: true };
  try { had = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (had && typeof had === 'object') for (var k in had) if (k in TW.settings) TW.settings[k] = had[k]; } catch (e) {}
  if (!had && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { TW.settings.shake = false; TW.settings.flashes = false; }
  TW.saveSettings = function () { try { localStorage.setItem(SKEY, JSON.stringify(TW.settings)); } catch (e) {} };
  TW.touch = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches) || /[?&]touch\b/.test(location.search);
  TW.test = /[?&]test\b/.test(location.search);

  // ------------------------------------------------------------------ the save: { v:1, ch: furthest chapter, done: { ch: {t, ...} }, best: {}, cpc + cp: the story's chapter and save point, where Continue goes, ct: the seconds that took;
  // at: { ch: save point }: how far one has got in every chapter that is begun and not finished, tm: { ch: the seconds that took } (0 seconds: not known); silver, runes, finds: see runes.js }
  var GKEY = 'thunderwake:save';
  TW.save = { v: 1, ch: 1, done: {}, best: {}, cpc: 0, cp: 0, ct: 0, at: {}, tm: {}, silver: 0, runes: {}, finds: {} };
  try { var g = JSON.parse(localStorage.getItem(GKEY) || 'null'); if (g && g.v === 1) { for (k in TW.save) if (g[k] != null && typeof g[k] === typeof TW.save[k]) TW.save[k] = g[k]; } } catch (e) {}
  if (TW.save.cpc && TW.save.cp > (TW.save.at[TW.save.cpc] || 0)) TW.save.at[TW.save.cpc] = TW.save.cp;   // (a save from before `at`)
  // such a save had one place only, and Continue went to the furthest chapter: from its save point if that was the chapter in hand. It still does
  if (g && g.v === 1 && !g.at) { var c0 = Math.min(5, TW.save.ch); if (TW.save.cpc !== c0) { TW.save.cpc = c0; TW.save.cp = 0; } }
  TW.writeSave = function () { try { localStorage.setItem(GKEY, JSON.stringify(TW.save)); } catch (e) {} };

  TW.DIFF = { easy: { hurt: 0.55, hp: 0.8, acc: 0.65, react: 1.45 }, normal: { hurt: 1, hp: 1, acc: 1, react: 1 }, hard: { hurt: 1.5, hp: 1.25, acc: 1.3, react: 0.72 } };
  var kind = {}; TW.falls = 0;   // each time the player goes down at one save point, hits there hurt a little less (menu.js counts)
  TW.diff = function () { var d = TW.DIFF[TW.settings.difficulty] || TW.DIFF.normal; for (var k in d) kind[k] = d[k]; kind.hurt = d.hurt * Math.max(.45, Math.pow(.87, TW.falls)); return kind; };

  // ------------------------------------------------------------------ haptics: phones buzz (Android), pads rumble
  var HAP = { tick: [7, 0, 0.25], hit: [14, 0.15, 0.4], fire: [8, 0.05, 0.25], hurt: [45, 0.75, 0.5], boom: [[70, 30, 55], 1, 0.8], land: [40, 0.9, 0.3], beam: [60, 0.7, 0.7], weld: [30, 0.1, 0.5], hammer: [24, 0.8, 0.3] }, hapT = 0;
  TW.haptic = function (kind, k) {
    var h = HAP[kind]; if (!h || !TW.settings.vibrate) return;
    var now = performance.now(); if (now - hapT < 45 && kind !== 'hurt' && kind !== 'boom') return; hapT = now; k = k == null ? 1 : Math.min(1.5, k);
    var pat = Array.isArray(h[0]) ? h[0] : Math.round(h[0] * k), ms = Array.isArray(h[0]) ? 160 : h[0] * k;
    try {
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected && pads[i].vibrationActuator) { var p = pads[i].vibrationActuator.playEffect('dual-rumble', { duration: ms * 2, strongMagnitude: Math.min(1, h[1] * k), weakMagnitude: Math.min(1, h[2] * k) }); if (p && p.catch) p.catch(function () {}); }
      if (TW.touch && navigator.vibrate) navigator.vibrate(pat);
    } catch (e) {}
  };

  // ------------------------------------------------------------------ maths
  var M = TW.M = {
    PI: Math.PI, D: Math.PI / 180,
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    sat: function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    inv: function (a, b, v) { return M.sat((v - a) / (b - a)); },
    damp: function (a, b, rate, dt) { return a + (b - a) * (1 - Math.exp(-rate * dt)); },
    approach: function (v, t, rate, dt) { var d = t - v, m = rate * dt; return Math.abs(d) <= m ? t : v + Math.sign(d) * m; },
    wrap: function (a) { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; },
    dampAngle: function (a, b, rate, dt) { return a + M.wrap(b - a) * (1 - Math.exp(-rate * dt)); },
    approachAngle: function (a, b, rate, dt) { var d = M.wrap(b - a), m = rate * dt; return Math.abs(d) <= m ? b : a + Math.sign(d) * m; },
    smooth: function (x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); },
    // 0 -> 1 with a little overshoot, for things that snap into place
    back: function (x) { x = M.sat(x) - 1; return 1 + x * x * (2.7 * x + 1.7); },
    outCubic: function (x) { x = 1 - M.sat(x); return 1 - x * x * x; },
    inCubic: function (x) { x = M.sat(x); return x * x * x; },
    bell: function (x) { return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI); },
    rnd: function (a, b) { return a + Math.random() * (b - a); },
    pick: function (l) { return l[Math.floor(Math.random() * l.length)]; },
    rng: function (seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
    hash2: function (x, z) { var h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); },
    noise2: function (x, z) {
      var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
      var a = M.hash2(xi, zi), b = M.hash2(xi + 1, zi), c = M.hash2(xi, zi + 1), d = M.hash2(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    },
    fbm: function (x, z, oct) { var s = 0, amp = 0.5, f = 1; for (var i = 0; i < (oct || 4); i++) { s += amp * M.noise2(x * f, z * f); f *= 2.03; amp *= 0.5; } return s; },
    // a damped spring: s = {x, v}; w: how quick (rad/s), z: 1 no overshoot, less for a wobble
    spring: function (s, to, w, z, dt) { var f = 1 + 2 * dt * z * w, oo = w * w, h = dt * oo, hh = dt * h, d = 1 / (f + hh); var x = (f * s.x + dt * s.v + hh * to) * d; s.v = (s.v + h * (to - s.x)) * d; s.x = x; return x; }
  };
  TW.col = function (hex) { return new THREE.Color(hex).convertSRGBToLinear(); };

  // ------------------------------------------------------------------ event bus. TW.on returns a way to stop listening
  var subs = {};
  TW.on = function (n, f) { (subs[n] = subs[n] || []).push(f); return function () { subs[n] = (subs[n] || []).filter(function (x) { return x !== f; }); }; };
  TW.emit = function (n, a, b, c) { var l = subs[n]; if (l) for (var i = 0; i < l.length; i++) l[i](a, b, c); };

  // ------------------------------------------------------------------ words: TW.t(english, {parts}) in the player's language (../lang.js, js/es.js)
  var made = new Map();
  TW.t = function (en, vars) {
    if (typeof en !== 'string' || !en) return en == null ? '' : String(en);
    var k = en; if (vars) for (var v in vars) k += '\u0001' + vars[v];
    var s = made.get(k); if (s !== undefined) return s;
    var L = window.BackRoomLang; s = L ? L.t(en, vars) : en.replace(/\{(\w+)\}/g, function (m, n) { return vars && vars[n] != null ? vars[n] : m; });
    if (made.size > 800) made.clear(); made.set(k, s); return s;
  };
  document.addEventListener('backroom:lang', function () { made.clear(); TW.emit('lang'); });

  // ------------------------------------------------------------------ the live game (main.js fills it)
  TW.G = { time: 0, scale: 1, hit: 0, player: null, foes: [], allies: [], actors: [], level: null, paused: true, running: false, cine: false };
  // a blow lands: the world holds its breath for a moment (s), then runs on. Kept short: it is a beat, not a pause
  TW.hitstop = function (s) { TW.G.hit = Math.max(TW.G.hit, Math.min(0.14, s)); };
  // slow motion: to a speed, for a time in real seconds, easing back
  TW.slow = function (k, dur) { TW.G.slowK = k; TW.G.slowT = dur; TW.G.slowD = dur; };
})();
