/*
 * Grand Burglary: core namespace (window.RP), tuning numbers, settings, save data, small maths helpers and the
 * registries for maps and missions. Every other file adds itself to RP. DESIGN.md is the plan they all follow; sys.js, loaded
 * next, holds the pieces parts plug into. (Forked from Agent 00X, ../blacktie/js/core.js.)
 *
 * Units: metres, seconds, radians unless a comment says otherwise. +Y up, +X crosstown east, +Z downtown (south).
 * A character's facing angle `yaw` is measured so that yaw 0 faces +Z and positive yaw turns toward +X.
 */
(function () {
  'use strict';
  var RP = window.RP = {};
  RP.GAME_NAME = 'Grand Burglary';
  RP.VERSION = '1';
  RP.SLUG = 'slickwater';

  // ------------------------------------------------------------------ tuning (all feel numbers live here)
  RP.TUNING = {
    step: 1 / 60,              // s, fixed simulation step
    // locomotion speeds, m/s
    walk: 1.55, jog: 3.9, sprint: 6.6, stealthWalk: 1.25, stealthJog: 2.3, aimWalk: 1.3, aimJog: 2.2,
    accel: 9,                  // m/s^2 ground acceleration toward the wanted speed (jog)
    sprintAccel: 6,            // m/s^2 when building up to a sprint (weight)
    decel: 12,                 // m/s^2 when stopping from walk/jog
    sprintDecel: 7.5,          // m/s^2 when stopping from a sprint (short slide/stop)
    turnRate: 9,               // rad/s facing turn while jogging
    sprintTurnRate: 4.2,       // rad/s while sprinting (momentum on sharp turns)
    sharpTurnSlow: 0.55,       // fraction of speed kept when a sprint turns more than ~100 degrees
    stamina: 7,                // s of sprint from full
    staminaRegen: 0.55,        // stamina per second as a fraction of drain rate while not sprinting
    radius: 0.32,              // m, character collision radius
    stepUp: 0.42,              // m, highest step walked up without a vault
    gravity: 22,               // m/s^2 (a little more than real so jumps feel snappy)
    jumpV: 5.6,                // m/s initial jump speed
    vaultMax: 1.25,            // m, obstacles up to this height (above feet) are vaulted
    climbMax: 2.35,            // m, ledges up to this are climbed; higher is blocked
    fallStagger: 3.2,          // m, landings from higher than this stagger
    fallRagdoll: 6.5,          // m, landings from higher than this ragdoll and hurt
    fallLethal: 16,            // m, falls this high are fatal
    rollTime: 0.62, rollSpeed: 5.6, rollCooldown: 0.9,
    dodgeTime: 0.38, dodgeSpeed: 5.2, dodgeCooldown: 0.55,
    // health
    maxHealth: 100, maxArmour: 100,
    regenTo: 0.5,              // regenerates up to half health only
    regenDelay: 5,             // s after the last hit
    regenRate: 6,              // hp/s
    // camera
    camDist: 3.1, camHeight: 1.62, camShoulder: 0.62, camFov: 62,
    aimDist: 1.85, aimShoulder: 0.62, aimFov: 46, aimHeight: 1.6,
    sprintDist: 3.5, sprintFov: 68,
    coverDist: 2.7,
    sens: 0.0023,              // rad per mouse pixel
    // stealth
    noiseWalk: 6, noiseJog: 14, noiseSprint: 22, noiseStealth: 1.2,   // m, hearing radius of footsteps
    // alert
    alertCool: [0, 18, 24, 30, 38, 46],   // s out of sight to lose each tier
  };

  // ------------------------------------------------------------------ settings (local to this browser)
  var SKEY = 'slickwater:settings';
  RP.settings = {
    quality: null,             // 'low' | 'medium' | 'high' (null: picked on first run)
    targeting: null,           // 'assistFull' | 'assistPartial' | 'freeAssist' | 'free'
    sens: 1, aimSens: 1, invertY: false, fov: 0, volume: 0.8, music: 0.4,
    blood: false,              // content toggle: off by default (hits show dust instead)
    camShake: true, subtitles: true, firstPerson: false,
    carView: null,             // at the wheel: 0 behind the car, 1 further back, 2 close, 3 from the seat (null: the seat with firstPerson on, else behind)
    vibrate: true,             // haptic feedback: phone vibration and gamepad rumble (RP.haptic)
    aaV: 0,                    // 1 once aim assist became the default on computers too
    difficulty: 'normal'       // 'easy' | 'normal' | 'hard'
  };
  try {
    var s = JSON.parse(localStorage.getItem(SKEY) || 'null');
    if (s && typeof s === 'object') for (var k in s) if (k in RP.settings) RP.settings[k] = s[k];
  } catch (e) {}
  if (!s && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) RP.settings.camShake = false;   // until they choose otherwise in Settings
  RP.touch = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
  if (!RP.settings.targeting) RP.settings.targeting = 'assistPartial';
  // aim assist used to start off on computers (and only worked with the right mouse button held): move that old
  // default over to assisted once; a choice made after this stays
  if (RP.settings.aaV !== 1) { if (RP.settings.targeting === 'free') RP.settings.targeting = 'assistPartial'; RP.settings.aaV = 1; }

  // ------------------------------------------------------------------ haptics: RP.haptic(kind, strength)
  // Phones: navigator.vibrate (Android). iPhone Safari has no vibrate; from iOS 18 toggling a hidden switch-style
  // checkbox plays the system's own light tick, used instead (it may only play from inside a touch, so the fire
  // button also asks for one when pressed). Gamepads: the controller's rumble. Off with Settings > Vibration.
  // kind: [ms or pattern, strong motor, weak motor]
  var HAP = { fire: [12, 0.25, 0.12], fireBig: [30, 0.6, 0.3], hit: [10, 0.1, 0.3], head: [16, 0.2, 0.45], kill: [[20, 45, 35], 0.55, 0.6],
    hurt: [45, 0.75, 0.5], boom: [[80, 30, 60], 1, 0.8], tick: [7, 0, 0.25] };
  var hapT = 0, iosSw = null;
  RP.haptic = function (kind, k) {
    var h = HAP[kind]; if (!h || !RP.settings.vibrate) return;
    var now = performance.now(), urgent = kind === 'hurt' || kind === 'boom' || kind === 'kill';
    if (now - hapT < 45 && !urgent) return; hapT = now;
    k = k == null ? 1 : Math.min(1.5, k);
    var pat = Array.isArray(h[0]) ? h[0] : null, ms = pat ? pat.reduce(function (a, b) { return a + b; }, 0) : Math.round(h[0] * k);
    try {
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) {
        var gp = pads[i]; if (!gp || !gp.connected || !gp.vibrationActuator) continue;
        var pr = gp.vibrationActuator.playEffect('dual-rumble', { duration: ms * 2, strongMagnitude: Math.min(1, h[1] * k), weakMagnitude: Math.min(1, h[2] * k) });
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) {}
    if (!RP.touch) return;
    try {
      if (navigator.vibrate) { navigator.vibrate(pat || ms); return; }
      if (!iosSw) {
        iosSw = document.createElement('label'); iosSw.setAttribute('aria-hidden', 'true'); iosSw.style.display = 'none';
        var cb = document.createElement('input'); cb.type = 'checkbox'; cb.setAttribute('switch', ''); cb.tabIndex = -1; iosSw.appendChild(cb);
        iosSw.addEventListener('click', function (e) { e.stopPropagation(); });
        document.body.appendChild(iosSw);
      }
      iosSw.click();
      if (pat) setTimeout(function () { iosSw.click(); }, pat[0] + pat[1]);
    } catch (e) {}
  };
  RP.saveSettings = function () { try { localStorage.setItem(SKEY, JSON.stringify(RP.settings)); } catch (e) {} };

  // ------------------------------------------------------------------ save data: {v:1, done:{missionId:{best, stealth}}, ...}
  var GKEY = 'slickwater:save';
  RP.save = { v: 1, done: {} };
  try {
    var g = JSON.parse(localStorage.getItem(GKEY) || 'null');
    if (g && g.v === 1) { if (!g.done || typeof g.done !== 'object' || Array.isArray(g.done)) g.done = {}; RP.save = g; }
  } catch (e) {}
  RP.writeSave = function () { try { localStorage.setItem(GKEY, JSON.stringify(RP.save)); } catch (e) {} };

  // ------------------------------------------------------------------ difficulty
  RP.DIFF = {
    easy:   { react: 1.5, acc: 0.6, aggr: 0.7, hp: 0.8, aware: 0.75, dmgTaken: 0.6 },
    normal: { react: 1.0, acc: 1.0, aggr: 1.0, hp: 1.0, aware: 1.0, dmgTaken: 1.0 },
    hard:   { react: 0.7, acc: 1.3, aggr: 1.3, hp: 1.2, aware: 1.25, dmgTaken: 1.35 }
  };
  RP.diff = function () { return RP.DIFF[RP.settings.difficulty] || RP.DIFF.normal; };

  // ------------------------------------------------------------------ maths
  var M = RP.M = {
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    // frame-rate independent smoothing: move a fraction of the way each second
    damp: function (a, b, rate, dt) { return a + (b - a) * (1 - Math.exp(-rate * dt)); },
    approach: function (v, t, rate, dt) { var d = t - v, m = rate * dt; return Math.abs(d) <= m ? t : v + Math.sign(d) * m; },
    wrap: function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; },
    dampAngle: function (a, b, rate, dt) { return a + M.wrap(b - a) * (1 - Math.exp(-rate * dt)); },
    approachAngle: function (a, b, rate, dt) { var d = M.wrap(b - a), m = rate * dt; return Math.abs(d) <= m ? b : a + Math.sign(d) * m; },
    smooth: function (x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); },
    // seeded random (mulberry32), so maps build the same every time
    rng: function (seed) {
      var a = seed >>> 0;
      return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    },
    hash2: function (x, z) { var h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); },
    // smooth value noise, 2D
    noise2: function (x, z) {
      var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
      var u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
      var a = M.hash2(xi, zi), b = M.hash2(xi + 1, zi), c = M.hash2(xi, zi + 1), d = M.hash2(xi + 1, zi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    },
    fbm: function (x, z, oct) { var s = 0, amp = 0.5, f = 1; for (var i = 0; i < (oct || 4); i++) { s += amp * M.noise2(x * f, z * f); f *= 2.03; amp *= 0.5; } return s; }
  };

  // sRGB hex authored colour -> linear THREE.Color (the r187 page runs with colour management off, like r128)
  RP.col = function (hex) { return new THREE.Color(hex).convertSRGBToLinear(); };

  // A one-draw-call stand-in for a model seen from a distance: every mesh under `root` (except skinned ones, meshes
  // named 'far*' and any in `skip`) merged into one mesh in root's own space, coloured per vertex from its material
  // (o.userData.farCol overrides, for textured parts). Hidden until the caller shows it; add it to root.
  var FARMAT = null;
  RP.farMat = function () { return FARMAT || (FARMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3 })); };
  RP.farMesh = function (root, skip) {
    var T = THREE, pos = [], nrm = [], col = [], inv = new T.Matrix4(), mx = new T.Matrix4(), nm = new T.Matrix3();
    var v = new T.Vector3(), n = new T.Vector3();
    root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
    root.traverse(function (o) {
      if (!o.isMesh || o.isSkinnedMesh || /^far/.test(o.name) || (skip && skip.indexOf(o) >= 0) || !o.geometry.attributes.normal) return;
      var c = o.userData.farCol || (o.material && o.material.userData && o.material.userData.farCol) || (o.material && o.material.color) || RP.col('#808080');
      mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
      var P = o.geometry.attributes.position, N = o.geometry.attributes.normal, idx = o.geometry.index, cnt = idx ? idx.count : P.count;
      for (var i = 0; i < cnt; i++) {
        var j = idx ? idx.getX(i) : i;
        v.fromBufferAttribute(P, j).applyMatrix4(mx); n.fromBufferAttribute(N, j).applyMatrix3(nm).normalize();
        pos.push(v.x, v.y, v.z); nrm.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b);
      }
    });
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.computeBoundingSphere();
    var m = new T.Mesh(g, RP.farMat()); m.name = 'far'; m.castShadow = false; m.visible = false;
    return m;
  };

  // the graphics card keeps its own copy of a mesh: numbers nobody here reads again go as soon as they are there (keep: a list of the attributes
  // that stay, 'index' too), or everything would lie in memory twice. The bounding sphere has to be known before
  RP.upOnly = function (g, keep) { function gone() { this.array = null; } var k, a; for (k in g.attributes) { a = g.attributes[k]; a = a.data || a; if (!keep || keep.indexOf(k) < 0) a.onUpload(gone); } if (g.index && (!keep || keep.indexOf('index') < 0)) g.index.onUpload(gone); return g; };

  // numbers that are read now and then (js/tops.js in a helicopter): only the card keeps them, and RP.numbers(a) fetches a copy when it is wanted
  RP.onCard = function (a) { a.onUpload(function () { var gl = RP.R.renderer.getContext(), b = gl.getParameter(gl.ARRAY_BUFFER_BINDING); if (b) { a.card = [b, a.array.length, a.array.constructor]; a.array = null; } }); };
  RP.numbers = function (a) {
    if (a.array || !a.card) return a.array || null; var gl = RP.R.renderer.getContext(), l = new a.card[2](a.card[1]); gl.bindBuffer(gl.COPY_READ_BUFFER, a.card[0]); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, l); gl.bindBuffer(gl.COPY_READ_BUFFER, null); return l;
  };

  // the same for a picture: a bitmap is closed, a canvas shrinks to a dot and a list of numbers goes once it is on the card (not for one that is drawn on or changed again)
  RP.picOnce = function (t) { t.onUpdate = function () { var m = this.image; this.onUpdate = null; if (m && m.close) m.close(); else if (m && m.getContext) m.width = m.height = 1; else if (m && m.data) m.data = null; }; return t; };

  // several plain geometries (position, normal, uv, index) as one
  RP.B = { mergeGeos: function (list) {
    var T = THREE, pos = [], nrm = [], uv = [], idx = [], base = 0, i;
    list.forEach(function (g) {
      var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index;
      for (i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
      for (i = 0; i < (I ? I.count : P.count); i++) idx.push(base + (I ? I.getX(i) : i)); base += P.count;
    });
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); o.setIndex(idx); return o;
  } };

  // ------------------------------------------------------------------ registries
  RP.maps = { list: {}, register: function (m) { this.list[m.id] = m; } };
  RP.missions = { list: {}, order: [], register: function (m) { this.list[m.id] = m; this.order.push(m.id); } };

  // ------------------------------------------------------------------ tiny event bus
  var subs = {};
  RP.on = function (n, f) { (subs[n] = subs[n] || []).push(f); };
  RP.emit = function (n, a, b, c) { var l = subs[n]; if (l) for (var i = 0; i < l.length; i++) l[i](a, b, c); };

  // ------------------------------------------------------------------ words
  // RP.t(english, { parts }): the player's language (../lang.js, js/es.js), kept so the HUD can ask every frame. Translate
  // the parts too: RP.t('Picked up {w}', { w: RP.t(name) }). For showing only: never save it or compare it.
  // RP.again(text): the same text in the language of now, whether it is English or something RP.t made before a switch.
  var made = new Map(), from = new Map();
  RP.t = function (en, vars) {
    if (typeof en !== 'string' || !en) return en == null ? '' : String(en);
    var k = en; if (vars) for (var v in vars) k += '\u0001' + vars[v];
    var s = made.get(k); if (s !== undefined) return s;
    var L = window.BackRoomLang; s = L ? L.t(en, vars) : en.replace(/\{(\w+)\}/g, function (m, n) { return vars && vars[n] != null ? vars[n] : m; });
    if (made.size > 600) made.clear(); if (from.size > 600) from.clear();
    made.set(k, s); if (s !== en) from.set(s, [en, vars]); return s;
  };
  RP.again = function (s) {
    var f = from.get(s); if (!f) return RP.t(s); if (!f[1]) return RP.t(f[0]);
    var v = {}; for (var k in f[1]) v[k] = typeof f[1][k] === 'string' ? RP.again(f[1][k]) : f[1][k]; return RP.t(f[0], v);
  };
  document.addEventListener('backroom:lang', function () { made.clear(); });

  // ------------------------------------------------------------------ the live game state (filled by main.js)
  RP.G = {
    time: 0,          // s of simulation since the mission started
    scale: 1,         // time scale (the weapon wheel slows time)
    player: null, ents: [], actors: [], guards: [], civilians: [], mission: null, map: null, paused: true,
    focus: null       // { x, y, z, vx, vz }: the place the city is built round (the player, or a test page's camera)
  };
  // numbers every shader and part may read (DESIGN.md, 5): the wind's clock, how dark it is (0 day, 1 night), how wet the street is
  RP.windU = { value: 0 }; RP.nightU = { value: 0 }; RP.wetU = { value: 0 };
  Object.defineProperty(RP, 'night', { get: function () { return RP.nightU.value; }, set: function (v) { RP.nightU.value = v; } });
  RP.test = /[?&]test\b/.test(location.search);
})();
