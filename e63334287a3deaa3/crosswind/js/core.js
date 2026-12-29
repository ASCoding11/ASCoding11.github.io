/* Crosswind core: the CW namespace, the TUNING object, small maths, the event bus, the key table, weather presets, the sun,
   settings and the save. Loaded first, and also in Node by tests/ (no page needed), so nothing here may touch the page
   without asking whether there is one.
   Inside: metres, seconds, kilograms, radians. World +x east, +y up, -z north, sea level y = 0. Body: nose -z, right +x, up +y. */
(function () {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis, PAGE = typeof document !== 'undefined';
  const CW = G.CW = {};
  CW.NAME = 'Crosswind';
  CW.params = new URLSearchParams(PAGE ? location.search : '');
  CW.testing = CW.params.has('test');               // CW.test is the set of hooks main.js makes when this is on
  CW.page = PAGE;
  CW.isTouch = PAGE && matchMedia('(pointer: coarse)').matches && 'ontouchstart' in G;
  CW.$ = id => document.getElementById(id);

  // ---------------------------------------------------------------- units and small maths
  CW.DEG = Math.PI / 180; CW.KT = 0.514444; CW.FT = 0.3048; CW.NM = 1852; CW.FPM = 0.00508; CW.TAU = Math.PI * 2;
  CW.kt = v => v / CW.KT; CW.ft = m => m / CW.FT; CW.fpm = v => v / CW.FPM; CW.nm = m => m / CW.NM; CW.deg = r => r / CW.DEG;
  CW.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  CW.lerp = (a, b, t) => a + (b - a) * t;
  CW.smooth = (a, b, v) => { const t = CW.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  CW.damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);                     // toward b, the same at any frame rate
  CW.wrap2 = a => { a %= CW.TAU; return a < 0 ? a + CW.TAU : a; };                      // to 0..2pi (a heading)
  CW.wrap = a => { a = CW.wrap2(a); return a > Math.PI ? a - CW.TAU : a; };             // to -pi..pi
  CW.rand = seed => { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  CW.hdg3 = r => String(Math.round(CW.deg(CW.wrap2(r))) % 360 || 360).padStart(3, '0');   // a heading as three figures: north is 360

  // ---------------------------------------------------------------- numbers that shape the feel (SI unless marked)
  CW.TUNING = {
    step: 1 / 120,                     // s, the fixed step
    maxDt: 0.1,                        // s, the most real time one frame may stand for
    g: 9.80665, rho0: 1.225,
    edge: 32000, edgeHard: 38000,      // m from the middle of the world: "turn back" is said; the flight ends as lost
    cam: {
      look: 0.0042, lookMax: [150 * CW.DEG, 70 * CW.DEG],                                // rad a pixel of drag; how far round and up
      sit: -6 * CW.DEG,                                                                  // the pilot looks a little down: the horizon is 40% from the top
      zoomFov: 26,                                                                       // degrees, the panel zoom
      chase: { jet: [1.6, 0.3], prop: [2.2, 0.45], lag: 4, bank: 0.25 },                 // lengths behind and up; 1/s; the share of the bank it takes
      head: 0.03,                                                                        // m, the most the head moves with g
      inner: [0.04, 80], near: [0.8, 8], far: 90000,                                     // m: near and far of the cockpit's own pass; the world's near plane, low and high up
      crashHold: 3                                                                       // s of the crash seen from outside before the report
    }
  };
  // the interface's colours (index.html has the same as CSS variables). No other hex in interface code
  CW.COL = { paper: '#F3F6F7', paper2: '#E1E8EB', ink: '#14284B', ink2: '#4A5B78', magenta: '#B0136B', water: '#A9CFE4', land1: '#DCE8C4', land2: '#EEE3B0', land3: '#D9B582', land4: '#B98A5E', good: '#1E7A46', caution: '#F2B705', warning: '#C4261D' };
  // most draw calls and triangles by tier, checked at the worst places
  CW.BUDGET = [{ calls: 175, tris: 450e3 }, { calls: 260, tris: 650e3 }, { calls: 350, tris: 900e3 }];

  // ---------------------------------------------------------------- events
  const subs = {};
  CW.errors = [];
  CW.err = msg => { if (CW.errors.length < 100) CW.errors.push(String(msg)); if (PAGE && CW.testing) { const e = CW.$('err'); if (e) { e.hidden = false; e.textContent += msg + '\n'; } } };
  CW.on = (name, fn) => { (subs[name] || (subs[name] = [])).push(fn); return () => CW.off(name, fn); };
  CW.off = (name, fn) => { const l = subs[name], i = l ? l.indexOf(fn) : -1; if (i >= 0) l.splice(i, 1); };
  CW.log = null;                       // an array while testing: every event's name and plain numbers
  CW.emit = (name, data) => {
    if (CW.log && CW.log.length < 5000) { const o = {}; for (const k in data) { const v = data[k]; if (v === null || typeof v !== 'object') o[k] = v; } o.name = name; CW.log.push(o); }
    const l = subs[name]; if (l) for (let i = 0; i < l.length; i++) { try { l[i](data); } catch (e) { CW.err(name + ': ' + (e && e.message)); if (G.console) console.error(e); } }
  };

  // ---------------------------------------------------------------- words (English in the code, Spanish in js/es.js)
  CW.t = (s, vars) => G.BackRoomLang ? G.BackRoomLang.t(s, vars) : vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m) : String(s);
  CW.num = (n, o) => G.BackRoomLang ? G.BackRoomLang.num(n, o) : Number(n).toLocaleString('en-US', o);

  CW.STRINGS = () => Object.keys(G.CW_WORDS || {});      // every English line that has Spanish (js/es.js sets window.CW_WORDS)
  // ---------------------------------------------------------------- colour. The site's three.js r187 runs without colour management:
  // a hex colour meant as seen on screen goes through CW.lin, a painted canvas used as colour through CW.tex; roughness, bump and normal maps through neither
  CW.lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  CW.tex = (canvas, o) => { const t = new THREE.CanvasTexture(canvas); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return Object.assign(t, o || {}); };
  // the two typefaces are here (or are not coming): wait for this before painting words on a canvas once
  CW.fonts = PAGE && document.fonts ? Promise.race([Promise.all(['700 20px B612', '400 20px B612', '600 20px Jost'].map(f => document.fonts.load(f))).catch(() => 0), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();

  // ---------------------------------------------------------------- actions. hold: true while down (CW.input.held(id)); the rest are said once, as 'action' { id }
  CW.ACTIONS = [
    { id: 'noseDown', label: 'Nose down', keys: ['ArrowUp'], hold: 1 }, { id: 'noseUp', label: 'Nose up', keys: ['ArrowDown'], hold: 1 },
    { id: 'rollL', label: 'Bank left', keys: ['ArrowLeft'], hold: 1 }, { id: 'rollR', label: 'Bank right', keys: ['ArrowRight'], hold: 1 },
    { id: 'yawL', label: 'Left rudder', keys: ['KeyA'], hold: 1 }, { id: 'yawR', label: 'Right rudder', keys: ['KeyD'], hold: 1 },
    { id: 'thrUp', label: 'More power', keys: ['KeyW', 'PageUp'], hold: 1 }, { id: 'thrDown', label: 'Less power', keys: ['KeyS', 'PageDown'], hold: 1 },
    { id: 'brake', label: 'Brakes', keys: ['Space'], hold: 1 }, { id: 'parkBrake', label: 'Parking brake', keys: ['KeyB'] },
    { id: 'flapsDown', label: 'Flaps down', keys: ['KeyF'] }, { id: 'flapsUp', label: 'Flaps up', keys: ['KeyR'] },
    { id: 'gear', label: 'Landing gear', keys: ['KeyG'] },
    { id: 'spoilers', label: 'Spoilers', keys: ['Slash'] }, { id: 'reverse', label: 'Reverse thrust', keys: ['KeyX'], hold: 1 },
    { id: 'trimUp', label: 'Trim nose up', keys: ['BracketRight'], hold: 1 }, { id: 'trimDown', label: 'Trim nose down', keys: ['BracketLeft'], hold: 1 },
    { id: 'engine', label: 'Engine start or stop', keys: ['KeyE'] }, { id: 'lights', label: 'Landing lights', keys: ['KeyL'] },
    { id: 'autopilot', label: 'Autopilot', keys: ['KeyT'] }, { id: 'nav', label: 'Next landing guide', keys: ['KeyI'] },
    { id: 'zoom', label: 'Look closer at the panel', keys: ['KeyZ'], hold: 1 },
    { id: 'view', label: 'Next view', keys: ['KeyC'] }, { id: 'view1', label: 'Cockpit view', keys: ['Digit1'] }, { id: 'view2', label: 'Chase view', keys: ['Digit2'] },
    { id: 'view3', label: 'Wing view', keys: ['Digit3'] }, { id: 'view4', label: 'Tower view', keys: ['Digit4'] }, { id: 'view5', label: 'Fly-by view', keys: ['Digit5'] },
    { id: 'lookReset', label: 'Look straight ahead', keys: ['Backspace'] },
    { id: 'map', label: 'Map', keys: ['KeyM'] }, { id: 'hud', label: 'Show or hide the readouts', keys: ['KeyH'] }, { id: 'checklist', label: 'Checklist', keys: ['KeyK'] },
    { id: 'rate', label: 'Speed up time', keys: ['KeyN'] }, { id: 'next', label: 'Continue the lesson', keys: ['Enter'] },
    { id: 'mute', label: 'Sound on or off', keys: ['KeyU'] }, { id: 'pause', label: 'Pause', keys: ['Escape', 'KeyP'] }
  ];
  CW.VIEWS = ['cockpit', 'chase', 'wing', 'tower', 'flyby'];

  // ---------------------------------------------------------------- weather and the clock: what everybody reads is CW.wx
  // cover 0..1; base, top m above the sea; vis m; rain 0..1; wind m/s, gust m/s on top of it; turb 0..1; storm: lightning
  const k = CW.KT;
  CW.WEATHER = {
    clear:     { name: 'Clear',           cover: 0.06, base: 2400, top: 2700, vis: 60000, rain: 0,    wind: 5 * k,  gust: 0,      turb: 0.05, storm: 0 },
    scattered: { name: 'Scattered cloud', cover: 0.4,  base: 1100, top: 2100, vis: 35000, rain: 0,    wind: 9 * k,  gust: 3 * k,  turb: 0.2,  storm: 0 },
    low:       { name: 'Low cloud',       cover: 1,    base: 120,  top: 900,  vis: 4000,  rain: 0.15, wind: 6 * k,  gust: 0,      turb: 0.06, storm: 0 },
    storm:     { name: 'Storm',           cover: 0.97, base: 450,  top: 5200, vis: 7000,  rain: 0.9,  wind: 24 * k, gust: 12 * k, turb: 0.75, storm: 1 }
  };
  CW.HOURS = { dawn: 6.35, day: 10.5, sunset: 19.75, night: 23 };       // the sun is up from 6 to 20
  // where the light comes from at an hour: el, az (rad), dir (a unit vector toward it), moon (true at night: the moon, 35 degrees up)
  CW.sunAt = (hour, out) => {
    out = out || { dir: {} }; const up = hour > 5.6 && hour < 20.4; let el, az;
    if (up) { el = Math.asin(Math.sin(Math.PI * (hour - 6) / 14) * Math.sin(58 * CW.DEG)); az = (90 + 180 * (hour - 6) / 14) * CW.DEG; } else { el = 35 * CW.DEG; az = 140 * CW.DEG; }
    out.el = el; out.az = az; out.moon = !up; const c = Math.cos(el); out.dir.x = Math.sin(az) * c; out.dir.y = Math.sin(el); out.dir.z = -Math.cos(az) * c; return out;
  };
  CW.wx = Object.assign({ id: 'clear', hour: 10.5, from: 250 * CW.DEG, seed: 1 }, CW.WEATHER.clear);
  /* o: { weather: id, time: 'day' or an hour 0-24, wind: { dir (degrees true, where it comes FROM), kt, gust (kt on top) }, turb, base, vis, cover, rain, seed }.
     A weather id starts from its preset; without one only what is named changes. Fills CW.wx and says 'wx' */
  CW.setWeather = function (o) {
    o = o || {}; const w = CW.wx;
    if (CW.WEATHER[o.weather]) { Object.assign(w, CW.WEATHER[o.weather]); w.id = o.weather; }
    if (o.time != null) { const h = CW.HOURS[o.time] != null ? CW.HOURS[o.time] : +o.time; if (isFinite(h)) w.hour = ((h % 24) + 24) % 24; }
    if (o.wind) { if (o.wind.dir != null) w.from = CW.wrap2(o.wind.dir * CW.DEG); if (o.wind.kt != null) { w.wind = o.wind.kt * k; w.gust = 0; } if (o.wind.gust != null) w.gust = o.wind.gust * k; }
    for (const n of ['turb', 'base', 'top', 'vis', 'cover', 'rain', 'seed']) if (o[n] != null) w[n] = o[n];
    if (w.top < w.base + 300) w.top = w.base + 300;
    CW.emit('wx', w); return w;
  };

  // ---------------------------------------------------------------- the save: one key, localStorage 'crosswind:save'
  // { v: 1, settings, school: { id: { done, stars, best } }, chal: { id: { best, stars, grade } }, log: { flights, landings, hours, best }, last: the last free flight's options }
  const KEY = 'crosswind:save';
  const DEFAULTS = {
    quality: CW.isTouch ? 0 : 1, assist: 'easy', view: 'cockpit', hud: 'auto', bright: 1, fov: 56,
    invert: false, sens: 1, mouseFly: false, lookSens: 1, vol: 0.8, engineVol: 0.8, mute: false,
    calm: PAGE && matchMedia('(prefers-reduced-motion: reduce)').matches       // no camera shake
  };
  const RANGE = { quality: [0, 2], bright: [0.7, 1.4], fov: [45, 80], sens: [0.3, 2.5], lookSens: [0.3, 2.5], vol: [0, 1], engineVol: [0, 1] };
  const ONE_OF = { assist: ['easy', 'realistic'], view: CW.VIEWS, hud: ['auto', 'on', 'off'] };      // hud auto: hidden in the cockpit on a computer
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  // a setting of the wrong kind or out of its range (a save edited by hand, or half written) goes back to where it starts
  function clean(s) {
    s = obj(s); const o = {};
    for (const n in DEFAULTS) { const d = DEFAULTS[n], v = s[n], r = RANGE[n], c = ONE_OF[n];
      o[n] = typeof v !== typeof d || (r && !(v >= r[0] && v <= r[1])) || (c && c.indexOf(v) < 0) || (n === 'quality' && v % 1) ? d : v; }
    return o;
  }
  // progress and scores: only entries that are objects of plain values are kept
  const rows = v => { const o = {}; v = obj(v); for (const n in v) if (v[n] && typeof v[n] === 'object' && !Array.isArray(v[n])) o[n] = v[n]; return o; };
  let newer = false;                   // a save from a later version of the game: read what fits, never write over it
  function read() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    s = obj(s); newer = typeof s.v === 'number' && s.v > 1;
    const l = obj(s.log), n = q => typeof l[q] === 'number' && isFinite(l[q]) && l[q] >= 0 ? l[q] : 0;
    return { v: 1, settings: clean(s.settings), school: rows(s.school), chal: rows(s.chal), log: { flights: n('flights'), landings: n('landings'), hours: n('hours'), best: n('best') }, last: s.last ? obj(s.last) : null };
  }
  CW.save = read();
  CW.S = CW.save.settings;
  CW.persist = () => { if (!PAGE || newer) return; try { localStorage.setItem(KEY, JSON.stringify(CW.save)); } catch (e) {} };
  CW.set = (n, v) => { if (!(n in DEFAULTS)) return; const o = Object.assign({}, CW.S); o[n] = v; CW.S[n] = clean(o)[n]; CW.persist(); CW.emit('settings', { key: n, value: CW.S[n] }); };
  // progress goes; settings stay unless all
  CW.resetSave = all => { CW.save.school = {}; CW.save.chal = {}; CW.save.log = { flights: 0, landings: 0, hours: 0, best: 0 }; CW.save.last = null; if (all) Object.assign(CW.S, DEFAULTS); newer = false; CW.persist(); CW.emit('settings', { key: '*' }); };
  if (CW.params.has('q')) CW.S.quality = CW.clamp(+CW.params.get('q') | 0, 0, 2);
})();
