/*
 * Groundbreaker: core namespace (window.GB), every feel number, settings, the save, small maths helpers and the event bus.
 * Everything else adds itself to GB; load order is in index.html, the story and the code contract in DESIGN.md.
 *
 * Units: metres, seconds, radians. +Y up. yaw 0 faces +Z, positive yaw turns toward +X. A character's left is +X.
 */
(function () {
  'use strict';
  var GB = window.GB = window.GB || {};
  GB.GAME_NAME = 'Groundbreaker'; GB.SLUG = 'groundbreaker'; GB.ASSET_V = '3';
  GB.STEP = 1 / 60;

  // ------------------------------------------------------------------ tuning: every number that decides how it feels
  GB.TUNING = {
    gravity: 22, stepUp: 0.45, radius: 0.32, sens: 0.0023, camFov: 62,
    foot: { walk: 2.4, run: 5.6, sprint: 11, accel: 24, decel: 30 },
    // Rafa. m/s and seconds. Nothing here is instant: speed is built, and spent by turning, stopping and going through things
    hero: { hp: 200, radius: 0.42, regenDelay: 5, regen: 16,
      leap0: 13, leap: 58, leapT: 0.95,                     // a tap, a full wind-up, and how long that takes
      hover: 12, rise: 10, sink: 13, hoverK: 3.5, stop: 1.7,   // stop: how hard he can stop. Not very
      cruise: 48, boost: 138, brake: 20, push: 24, boom: 112,   // push: m/s gained a second with W held
      turn: 2.95, turnFast: 0.74, slide: 5.2, slideFast: 2.1, turnCost: 0.42,   // slide: how fast his way follows his nose
      skimY: 6.5, skimV: 44, breakV: 34, cellCost: 6.5,
      jab: 15, end: 30, hay: 52, hayT: 0.8, ram: 46, chase: 34, clap: 34, clapR: 24, clapCool: 5, slam: 58, slamR: 12, reach: 9, far: 40,   // far: how far off somebody he looks at can be and still be flown at, fist first (m)
     
      launch: 46, knockV: 22, launchHay: 84, launchChase: 74, dodge: 25, dodgeT: 0.36, dodgeCool: 0.55, rise1: 1.35 },   // rise1: seconds of holding on to get up
    noise: { walk: 5, run: 12 }
  };

  // ------------------------------------------------------------------ settings (this browser only)
  var SKEY = 'groundbreaker:settings', had = null;
  GB.settings = { quality: null, sens: 1, invertY: false, volume: 0.85, music: 0.6, voice: 1, shake: true, flashes: true, subtitles: true, vibrate: true, difficulty: 'normal', assist: true, holdUp: true };
  try { had = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (had && typeof had === 'object') for (var k in had) if (k in GB.settings) GB.settings[k] = had[k]; } catch (e) {}
  if (!had && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { GB.settings.shake = false; GB.settings.flashes = false; }
  GB.saveSettings = function () { try { localStorage.setItem(SKEY, JSON.stringify(GB.settings)); } catch (e) {} };
  GB.touch = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches) || /[?&]touch\b/.test(location.search);
  GB.test = /[?&]test\b/.test(location.search);

  // ------------------------------------------------------------------ the save: { v:1, ch: furthest chapter, done: { ch: {t, ...} }, cpc + cp: the story's chapter and save point, where Continue goes, ct: the seconds that took;
  // at: { ch: save point }: how far one has got in every chapter that is begun and not finished, tm: { ch: the seconds that took } } (0 seconds: not known)
  var GKEY = 'groundbreaker:save';
  GB.save = { v: 1, ch: 1, done: {}, cpc: 0, cp: 0, ct: 0, at: {}, tm: {} };
  try { var g = JSON.parse(localStorage.getItem(GKEY) || 'null'); if (g && g.v === 1) { for (k in GB.save) if (g[k] != null && typeof g[k] === typeof GB.save[k]) GB.save[k] = g[k]; } } catch (e) {}
  if (GB.save.cpc && GB.save.cp > (GB.save.at[GB.save.cpc] || 0)) GB.save.at[GB.save.cpc] = GB.save.cp;   // (a save from before `at`)
  // (in those, Continue went to the furthest chapter whatever was played last, and to the last one when all were done)
  if (g && g.v === 1 && !g.at) { var s0 = GB.save; if (s0.cpc && s0.cpc < s0.ch && s0.done[s0.ch - 1] && s0.done[s0.ch - 1].t) { s0.cpc = s0.ch; s0.cp = 0; } if (s0.cpc === 5 && !s0.cp && s0.done[5]) s0.cpc = 0; }
  GB.writeSave = function () { try { localStorage.setItem(GKEY, JSON.stringify(GB.save)); } catch (e) {} };

  GB.DIFF = { easy: { hurt: 0.55, hp: 0.8, acc: 0.65, react: 1.45 }, normal: { hurt: 1, hp: 1, acc: 1, react: 1 }, hard: { hurt: 1.5, hp: 1.25, acc: 1.3, react: 0.72 } };
  GB.diff = function () { return GB.DIFF[GB.settings.difficulty] || GB.DIFF.normal; };

  // ------------------------------------------------------------------ haptics: phones buzz (Android), pads rumble
  var HAP = { tick: [7, 0, 0.25], hit: [14, 0.15, 0.4], fire: [8, 0.05, 0.25], hurt: [45, 0.75, 0.5], boom: [[70, 30, 55], 1, 0.8], land: [40, 0.9, 0.3], beam: [60, 0.7, 0.7], weld: [30, 0.1, 0.5], hammer: [24, 0.8, 0.3] }, hapT = 0;
  GB.haptic = function (kind, k) {
    var h = HAP[kind]; if (!h || !GB.settings.vibrate) return;
    var now = performance.now(); if (now - hapT < 45 && kind !== 'hurt' && kind !== 'boom') return; hapT = now; k = k == null ? 1 : Math.min(1.5, k);
    var pat = Array.isArray(h[0]) ? h[0] : Math.round(h[0] * k), ms = Array.isArray(h[0]) ? 160 : h[0] * k;
    try {
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected && pads[i].vibrationActuator) { var p = pads[i].vibrationActuator.playEffect('dual-rumble', { duration: ms * 2, strongMagnitude: Math.min(1, h[1] * k), weakMagnitude: Math.min(1, h[2] * k) }); if (p && p.catch) p.catch(function () {}); }
      if (GB.touch && navigator.vibrate) navigator.vibrate(pat);
    } catch (e) {}
  };

  // ------------------------------------------------------------------ maths
  var M = GB.M = {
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
  GB.col = function (hex) { return new THREE.Color(hex).convertSRGBToLinear(); };

  // ------------------------------------------------------------------ event bus. GB.on returns a way to stop listening
  var subs = {};
  GB.on = function (n, f) { (subs[n] = subs[n] || []).push(f); return function () { subs[n] = (subs[n] || []).filter(function (x) { return x !== f; }); }; };
  GB.emit = function (n, a, b, c) { var l = subs[n]; if (l) for (var i = 0; i < l.length; i++) l[i](a, b, c); };

  // ------------------------------------------------------------------ words: GB.t(english, {parts}) in the player's language (../lang.js, js/es.js)
  var made = new Map();
  GB.t = function (en, vars) {
    if (typeof en !== 'string' || !en) return en == null ? '' : String(en);
    var k = en; if (vars) for (var v in vars) k += '\u0001' + vars[v];
    var s = made.get(k); if (s !== undefined) return s;
    var L = window.BackRoomLang; s = L ? L.t(en, vars) : en.replace(/\{(\w+)\}/g, function (m, n) { return vars && vars[n] != null ? vars[n] : m; });
    if (made.size > 800) made.clear(); made.set(k, s); return s;
  };
  document.addEventListener('backroom:lang', function () { made.clear(); GB.emit('lang'); });

  // ------------------------------------------------------------------ the live game (main.js fills it)
  GB.G = { time: 0, scale: 1, hit: 0, player: null, foes: [], allies: [], actors: [], level: null, paused: true, running: false, cine: false };
  // a blow lands: the world holds its breath for a moment (s), then runs on. Kept short: it is a beat, not a pause
  GB.hitstop = function (s) { GB.G.hit = Math.max(GB.G.hit, Math.min(0.14, s)); };
  // slow motion: to a speed, for a time in real seconds, easing back
  GB.slow = function (k, dur) { GB.G.slowK = k; GB.G.slowT = dur; GB.G.slowD = dur; };
})();
