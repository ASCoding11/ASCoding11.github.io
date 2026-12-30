/* Slickwater: core. The SW namespace, maths, seeded random, events, the systems list, TUNING and the save.
   Read DESIGN.md in this folder first: it is the contract every file here follows.

   STYLE BRIEF (game-art-direction)
   1. Mood: salt-bright, sun-bleached, breezy. A small port city on a clear afternoon.
   2. Palette: SW.PAL below. Background family warm sand and pale sky; dominant teal (sea, glass, signs); accent coral
      (the player's markers, objectives); danger signal red-orange (heat, police lights). No hex values outside SW.PAL.
   3. Shape language: blocky with chamfered corners. Buildings, cars, people and HUD plates all use flat faces and
      small bevels; HUD corners are cut at 45 degrees, never rounded.
   4. Lighting: one warm late-afternoon sun with a soft shadow, a cool sky fill plus reflections of the sky (an
      environment map made from the sky dome), distance haze. Flat-shaded low-poly forms with physically based
      surfaces: matte asphalt and plaster, glossy paint, reflective glass and water (render.js, R.SURF).
   5. Realism level: polished-stylized, leaning realistic in light and material. Real-world sizes in metres, simple
      forms, surface detail drawn in the shader from world position (no photo textures).
   6. Type: Archivo Black for titles and numbers, Archivo for everything else. */
(function () {
  'use strict';
  const SW = window.SW = { GAME_NAME: 'Grand Burglary', CITY_NAME: 'Slickwater' };
  const P = SW.params = new URLSearchParams(location.search);

  // ---- maths
  SW.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  SW.sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  SW.lerp = (a, b, t) => a + (b - a) * t;
  SW.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));          // frame-rate independent ease
  SW.angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  SW.dampAng = (a, b, k, dt) => a + SW.angDiff(a, b) * (1 - Math.exp(-k * dt));
  SW.rng = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  SW.hash2 = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  SW.dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; };
  /* Headings: yaw 0 faces +Z, and the forward vector of yaw is (sin yaw, 0, cos yaw). An Object3D with
     rotation.y = yaw has its local +Z pointing forward. Every file uses this. */
  SW.fwdX = (yaw) => Math.sin(yaw); SW.fwdZ = (yaw) => Math.cos(yaw);
  SW.yawTo = (dx, dz) => Math.atan2(dx, dz);

  // ---- the palette (sRGB hex; SW.lin turns one into the linear colour three.js lights with)
  SW.PAL = {
    sky: '#bfe3f2', skyTop: '#4f97cf', haze: '#dcebe8', cloud: '#fbf8f1', cloudShade: '#b9c6d0', sun: '#ffe9c7', fill: '#9fc4dc',
    sea: '#2f8f95', seaDeep: '#1f6b78',
    road: '#4a4e52', roadLine: '#e9e2c8', walk: '#b9b3a4', curb: '#8f8a7e', lot: '#a9a48f', grass: '#7fae6a', sand: '#e2d3a6',
    wallA: '#e8dcc0', wallB: '#d9b99a', wallC: '#c9d4cf', wallD: '#e3a88a', wallE: '#9fb7c4', wallF: '#f1ece0', brick: '#b5694f', steel: '#7d8b92',
    roof: '#6f6a63', glass: '#3f7f8c', glassLit: '#8fd0d6', awning: '#2f8f95',
    carA: '#d8563f', carB: '#2f8f95', carC: '#f1ece0', carD: '#3b4046', carE: '#e2b23e', carF: '#5d7fb0', tyre: '#1e2022',
    patrol: '#f1ece0', patrolBand: '#234a6b', lightRed: '#ff5a36', lightBlue: '#3f8cff',
    skinA: '#e9c3a0', skinB: '#b9825c', skinC: '#7a5238', clothA: '#d8563f', clothB: '#2f6f8f', clothC: '#e2b23e', clothD: '#4c5a50', clothE: '#f1ece0', clothF: '#3b4046',
    pntFerry: '#f7f5ee', pntTar: '#22262a', pntMoss: '#6b7d4f', pntTide: '#7fb3b8', pntCoral: '#ff7a59', pntQuay: '#f0c419', pntPlum: '#6d4566', pntCopper: '#a65f34',      // garage.js: resprays and wheels
    rimWhite: '#ffffff', rimSoot: '#2c3034', rimBrass: '#c9962f', rimCoral: '#ff6a47', rimSea: '#4fb0a6',
    accent: '#ff7a59', danger: '#ff4a26', amber: '#ffa400', ok: '#58c08a', ink: '#14202a', paper: '#f6f1e4', plate: 'rgba(16,26,34,.72)'
  };
  SW.lin = (hex, mul) => { const c = new THREE.Color(hex), f = (v) => Math.pow(v, 2.2) * (mul || 1); return new THREE.Color(f(c.r), f(c.g), f(c.b)); };

  // ---- events
  const subs = {};
  SW.on = (n, f) => { (subs[n] = subs[n] || []).push(f); };
  SW.emit = (n, a, b, c) => { const l = subs[n]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c); };

  // ---- systems: SW.system({ name, order, init(), reset(), step(dt), frame(dt, alpha) }). main.js runs them by order.
  SW.systems = [];
  SW.system = (s) => { SW.systems.push(s); SW.systems.sort((a, b) => (a.order || 0) - (b.order || 0)); return s; };

  // ---- words (English in the code; js/es.js is the Spanish, through the Back Room's lang.js)
  SW.T = (en, vars) => (window.BackRoomLang ? BackRoomLang.t(en, vars) : en.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : m)));

  /* ---- TUNING: every feel number, with its unit. Systems read these; none of them keeps a magic number.
     A file may add its own block (SW.TUNING.vehicle = {...}) at load, but the shared ones are fixed here. */
  SW.TUNING = {
    step: 1 / 60,                       // s, the fixed simulation step
    world: { chunk: 96, road: 16, walk: 3, lane: 2.5, n: 10 },      // m: chunk size, road width curb to curb plus both sidewalks, sidewalk width, lane centre offset from the road centre; n chunks a side
    stream: { load: 2, keep: 3, msPerFrame: 1.5, fog: 0.0042 },     // chunks (Chebyshev) built around the player; chunks kept before unloading (hysteresis); build budget ms a frame; FogExp2 density
    player: { walk: 2.2, run: 5.6, accel: 22, radius: 0.35, height: 1.75, health: 100, useRange: 3.2 },      // m/s, m/s, m/s2, m, m, points, m to a car door
    cam: { footDist: 4.6, footHeight: 1.9, carDist: 7.4, carHeight: 2.7, far: 1.6, fov: 62, fovSpeed: 12, sens: 0.0024 },   // m, m, m, m, x the distance and height with the far camera (C), degrees, extra degrees at top speed, radians a pixel
    budget: { cars: 18, carsLow: 10, fullSim: 7, peds: 28, pedsLow: 14, police: 4, drawCalls: 200 },             // hard caps on live things
    /* Spawning (after Obbe Vermeij's account of GTA 3: far when the spot is on screen, near when it is not; a thing
       must be off screen for a grace time before it may be removed). Distances in m from the camera. */
    traffic: { spawnSeen: 95, spawnUnseen: 32, despawnSeen: 125, despawnUnseen: 48, grace: 2, fullSimR: 28, cruise: 11, gap: 9 },   // cruise m/s, following gap m
    peds: { spawnSeen: 60, spawnUnseen: 18, despawnSeen: 80, despawnUnseen: 30, grace: 2, walk: 1.3, flee: 4.6, witnessR: 40, reportTime: 3.5 },   // witnessR m, reportTime s from seeing a crime to heat going up
    heat: { max: 5, built: 2, zoneR: [0, 140, 200, 260, 320, 380], lose: 6, seeR: 60, bustSpeed: 1.5, bustTime: 4.5, coldT: 5, coldV: 10, coldR: 40 }   // zone radius m per level; s out of the zone and unseen to clear; m a unit can see; caught when slower than m/s for s beside a unit
                                        // unseen for coldT s, the zone shrinks by coldV m/s down to coldR m, so a chase nobody can follow ends
  };

  // ---- shared state every system may read. The owner of each is named in DESIGN.md.
  SW.state = 'boot';            // boot, title, play, pause, caught, down (main.js)
  SW.time = 0;                  // s of play simulated (main.js)
  SW.low = false;               // low quality: phones and ?low (render.js)

  /* ---- settings and save. localStorage 'slickwater:save' =
       { v: 1, settings: {quality, sens, vol, invertY, reduceMotion, farCam, music, radio}, missions: {id: {done, best}}, cash,
         hints: {id: 1},                       the first-run tips already shown; hints.finds is finds.js's (see there why)
         left: {id, hot},                      only while a job is going on: the one to offer again if the page is closed in the middle (mission.js)
         gold: {id: 1},                        jobs whose prize for a first gold time has been paid (mission.js)
         orders: {n, best},                    car orders delivered, the most one has paid (orders.js)
         garage: {owned: {slot: [n]}, worn: {slot: n}} }       (garage.js)
     Older v: 1 saves have fewer fields; every field is checked here, so a missing or damaged one gets its default. */
  const KEY = 'slickwater:save';
  const DEF = { quality: 'auto', sens: 1, vol: 0.8, invertY: false, reduceMotion: false, farCam: false, music: 0.7, radio: 'brine' };
  const S = SW.save = { v: 1, settings: Object.assign({}, DEF), missions: {}, cash: 0, hints: {}, orders: { n: 0, best: 0 }, garage: { owned: {}, worn: {} } };
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (isObj(j) && j.v === 1) {
      if (isObj(j.settings)) for (const k in j.settings) if (!(k in DEF) || (typeof j.settings[k] === typeof DEF[k] && j.settings[k] === j.settings[k])) S.settings[k] = j.settings[k];
      if (isObj(j.missions)) S.missions = j.missions;
      if (typeof j.cash === 'number' && isFinite(j.cash)) S.cash = Math.round(SW.clamp(j.cash, 0, 1e9));
      if (isObj(j.hints)) S.hints = j.hints;
      if (isObj(j.gold)) S.gold = j.gold; else if ('gold' in j) S.gold = { '?': 1 };      // damaged: mission.js counts the golds already there as paid
      if (isObj(j.left) && typeof j.left.id === 'string') S.left = { id: j.left.id, hot: j.left.hot === true };
      const whole = (n) => (typeof n === 'number' && isFinite(n) && n > 0 ? Math.floor(Math.min(n, 1e9)) : 0);
      if (isObj(j.orders)) { S.orders.n = whole(j.orders.n); S.orders.best = whole(j.orders.best); }
      if (isObj(j.garage)) {
        const o = j.garage.owned, w = j.garage.worn;
        if (isObj(o)) for (const k in o) if (Array.isArray(o[k])) S.garage.owned[k] = o[k].filter((n, i, a) => whole(n) === n && a.indexOf(n) === i);
        if (isObj(w)) for (const k in w) if (whole(w[k])) S.garage.worn[k] = whole(w[k]);
      }
    }
  } catch (e) {}
  if (!(S.settings.music >= 0 && S.settings.music <= 1)) S.settings.music = DEF.music;
  if (['brine', 'bilge', 'ferry', 'off'].indexOf(S.settings.radio) < 0) S.settings.radio = DEF.radio;
  SW.settings = S.settings;
  /* The new Grand Burglary (one folder up) keeps its own fields in the same save (story, you, two, cars, phone, ...): what this version doesn't know stays as it is in there. */
  const OURS = ['v', 'settings', 'missions', 'cash', 'hints', 'gold', 'left', 'orders', 'garage'];
  SW.store = () => {
    const out = Object.assign({}, S);
    try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (isObj(o) && o.v === 1) for (const k in o) if (OURS.indexOf(k) < 0) out[k] = o[k]; } catch (e) {}
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) {}
  };
  /* Touch controls only where a finger is the main pointer. A laptop or Chromebook with a touch screen has a trackpad
     or mouse as its main pointer: it gets the mouse and keyboard game and the High look. */
  SW.touch = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && !P.has('notouch') && (!window.matchMedia || window.matchMedia('(pointer: coarse)').matches);
  SW.test = P.has('test');
  SW.errors = [];
  window.addEventListener('error', (e) => { SW.errors.push(String(e.message || e)); });
})();
