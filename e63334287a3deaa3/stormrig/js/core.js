/*
 * Stormrig: core namespace (window.SR), every feel number, settings, the save, small maths helpers and the event bus.
 * Everything else adds itself to SR; load order is in index.html, the story and the code contract in DESIGN.md.
 *
 * Units: metres, seconds, radians. +Y up. yaw 0 faces +Z, positive yaw turns toward +X. A character's left is +X.
 */
(function () {
  'use strict';
  var SR = window.SR = window.SR || {};
  SR.GAME_NAME = 'Stormrig'; SR.SLUG = 'stormrig'; SR.ASSET_V = '3';
  SR.STEP = 1 / 60;

  // ------------------------------------------------------------------ tuning: every number that decides how it feels
  SR.TUNING = {
    gravity: 22, stepUp: 0.45, radius: 0.32, sens: 0.0023,
    camFov: 62,
    foot: { sneak: 2.1, walk: 2.6, run: 4.9, accel: 11, decel: 14, turn: 10, jump: 5.4 },
    // the Kettle: a tonne and a half of boiler. Slow to start, slower to stop, and nothing on two legs stops it
    kettle: { walk: 2.4, run: 4.4, charge: 11.5, accel: 5.5, decel: 8, turn: 5.2, hp: 300, radius: 0.62, jump: 7.5,
      punch: 60, slam: 80, slamR: 6.5, rivet: 14, rivetRate: 9, hookLen: 26,
      // steam, in per cent: a little comes back by itself, most of it from blows that land (perHit). A slam, a charge and Boil Over live on it
      steamRegen: 3.5, perHit: 7, slamCost: 15, chargeCost: 14, boil: 45, boilDmg: 130, boilR: 9, boilMend: 60 },
    // Kittiwake: flies
    fly: { run: 6.6, sprint: 9.5, accel: 26, hover: 15, hoverAim: 9, rise: 11, sink: 13, hoverK: 3.4,
      cruise: 46, boost: 88, dive: 118, ramp: 1.7,       // m/s, and the seconds from cruise to full boost
      turn: 2.5, turnFast: 1.65,                         // rad/s the flight path can turn, slow and at full speed
      strafe: 16, roll: 0.95, brake: 2.6,
      dash: 34, dashT: 0.42, dashCool: 0.75, radius: 0.5, hp: 240, regenDelay: 4.5, regen: 22,
      bolt: 13, boltSpeed: 210, boltRate: 6.6, heavy: 46, heavyT: 0.75,
      sprat: 34, spratMax: 12, spratCool: 5.5, spratRange: 260,
      beamDps: 190, beamT: 2.6, beamWind: 0.75, beamCost: 1, beamLen: 420,
      punch: 55, lunge: 17, slam: 90, slamR: 9, charge: 3, chargeRegen: 0.045, stormT: 12 },
    noise: { sneak: 1.4, walk: 5, run: 12 }
  };

  // ------------------------------------------------------------------ settings (this browser only)
  var SKEY = 'stormrig:settings', had = null;
  SR.settings = { quality: null, sens: 1, invertY: false, volume: 0.85, music: 0.6, voice: 1, shake: true, flashes: true, subtitles: true, vibrate: true, difficulty: 'normal', assist: true };
  try { had = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (had && typeof had === 'object') for (var k in had) if (k in SR.settings) SR.settings[k] = had[k]; } catch (e) {}
  if (!had && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { SR.settings.shake = false; SR.settings.flashes = false; }
  SR.saveSettings = function () { try { localStorage.setItem(SKEY, JSON.stringify(SR.settings)); } catch (e) {} };
  SR.touch = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches) || /[?&]touch\b/.test(location.search);
  SR.test = /[?&]test\b/.test(location.search);

  // ------------------------------------------------------------------ the save: { v:1, ch: furthest chapter, done: { ch: {t, ...} }, best: {}, livery, cpc + cp: the chapter in hand and its last save point, at: { ch: save point }: how far one has got in every chapter that is begun and not finished }
  var GKEY = 'stormrig:save';
  SR.save = { v: 1, ch: 1, done: {}, best: {}, livery: 0, cpc: 0, cp: 0, at: {} };
  try { var g = JSON.parse(localStorage.getItem(GKEY) || 'null'); if (g && g.v === 1) { for (k in SR.save) if (g[k] != null && typeof g[k] === typeof SR.save[k]) SR.save[k] = g[k]; } } catch (e) {}
  if (SR.save.cpc && SR.save.cp > (SR.save.at[SR.save.cpc] || 0)) SR.save.at[SR.save.cpc] = SR.save.cp;   // (a save from before `at`)
  SR.writeSave = function () { try { localStorage.setItem(GKEY, JSON.stringify(SR.save)); } catch (e) {} };

  SR.DIFF = { easy: { hurt: 0.55, hp: 0.8, acc: 0.65, react: 1.45, ease: 0.12 }, normal: { hurt: 1, hp: 1, acc: 1, react: 1, ease: 0.12 }, hard: { hurt: 1.5, hp: 1.25, acc: 1.3, react: 0.72, ease: 0.09 } };
  SR.diff = function () { return SR.DIFF[SR.settings.difficulty] || SR.DIFF.normal; };
  // each time the player goes down or is caught between the same two save points, everything there goes a little easier on them: nobody is left standing in front of a wall
  var tries = { at: '', n: 0 }; function here() { var N = SR.Menu; return N ? N.id + '/' + (N.cp || 0) : ''; }
  SR.again = function () { var a = here(); if (tries.at !== a) { tries.at = a; tries.n = 0; } tries.n++; }; SR.ease = function () { return tries.n && tries.at === here() ? 1 - Math.min(.5, SR.diff().ease * tries.n) : 1; };

  // ------------------------------------------------------------------ haptics: phones buzz (Android), pads rumble
  var HAP = { tick: [7, 0, 0.25], hit: [14, 0.15, 0.4], fire: [8, 0.05, 0.25], hurt: [45, 0.75, 0.5], boom: [[70, 30, 55], 1, 0.8], land: [40, 0.9, 0.3], beam: [60, 0.7, 0.7], weld: [30, 0.1, 0.5], hammer: [24, 0.8, 0.3] }, hapT = 0;
  SR.haptic = function (kind, k) {
    var h = HAP[kind]; if (!h || !SR.settings.vibrate) return;
    var now = performance.now(); if (now - hapT < 45 && kind !== 'hurt' && kind !== 'boom') return; hapT = now; k = k == null ? 1 : Math.min(1.5, k);
    var pat = Array.isArray(h[0]) ? h[0] : Math.round(h[0] * k), ms = Array.isArray(h[0]) ? 160 : h[0] * k;
    try {
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected && pads[i].vibrationActuator) { var p = pads[i].vibrationActuator.playEffect('dual-rumble', { duration: ms * 2, strongMagnitude: Math.min(1, h[1] * k), weakMagnitude: Math.min(1, h[2] * k) }); if (p && p.catch) p.catch(function () {}); }
      if (SR.touch && navigator.vibrate) navigator.vibrate(pat);
    } catch (e) {}
  };

  // ------------------------------------------------------------------ maths
  var M = SR.M = {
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
  SR.col = function (hex) { return new THREE.Color(hex).convertSRGBToLinear(); };

  // ------------------------------------------------------------------ event bus. SR.on returns a way to stop listening
  var subs = {};
  SR.on = function (n, f) { (subs[n] = subs[n] || []).push(f); return function () { subs[n] = (subs[n] || []).filter(function (x) { return x !== f; }); }; };
  SR.emit = function (n, a, b, c) { var l = subs[n]; if (l) for (var i = 0; i < l.length; i++) l[i](a, b, c); };

  // ------------------------------------------------------------------ words: SR.t(english, {parts}) in the player's language (../lang.js, js/es.js)
  var made = new Map();
  SR.t = function (en, vars) {
    if (typeof en !== 'string' || !en) return en == null ? '' : String(en);
    var k = en; if (vars) for (var v in vars) k += '\u0001' + vars[v];
    var s = made.get(k); if (s !== undefined) return s;
    var L = window.BackRoomLang; s = L ? L.t(en, vars) : en.replace(/\{(\w+)\}/g, function (m, n) { return vars && vars[n] != null ? vars[n] : m; });
    if (made.size > 800) made.clear(); made.set(k, s); return s;
  };
  document.addEventListener('backroom:lang', function () { made.clear(); SR.emit('lang'); });

  // ------------------------------------------------------------------ the live game (main.js fills it)
  SR.G = { time: 0, scale: 1, hit: 0, player: null, foes: [], allies: [], actors: [], level: null, paused: true, running: false, cine: false };
  // a blow lands: the world holds its breath for a moment (s), then runs on. Kept short: it is a beat, not a pause
  SR.hitstop = function (s) { SR.G.hit = Math.max(SR.G.hit, Math.min(0.14, s)); };
  // slow motion: to a speed, for a time in real seconds, easing back
  SR.slow = function (k, dur) { SR.G.slowK = k; SR.G.slowT = dur; SR.G.slowD = dur; };
})();
