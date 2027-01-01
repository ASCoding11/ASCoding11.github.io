/*
 * Slide Squad: the game round the core. Menus, garage, what you can do on each place, the heads-up display, cameras,
 * controls and saving. localStorage 'drift:save' holds everything you own.
 */
(function () {
  'use strict';
  const T = window.THREE, { DT, RAD, clamp, lerp, smooth, wrap } = DR, PI = Math.PI, $ = (id) => document.getElementById(id), LG = window.BackRoomLang;
  const X = (s, v) => LG ? LG.t(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m), F = (n) => LG && LG.num ? LG.num(Math.round(n)) : Math.round(n).toLocaleString('en-US');
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  /* ---------- saving ---------- */
  // Testing only: while the game is a preview, "Unlock everything" plays on a copy of the save, kept under its own key, with
  // every car, every look and plenty of credits. The real save isn't touched, and nothing earned that way reaches the
  // leaderboards or Elo. Once DRIFT_PREVIEW is false the switch and the copy are both ignored.
  const UNL = !!window.DRIFT_PREVIEW && (() => { try { return localStorage.getItem('drift:unlock') === '1'; } catch (e) { return false; } })();
  const REAL = 'drift:save', KEY = UNL ? 'drift:test' : REAL; let save;
  const RUN = 120, BATTLE = 180, WARM = 15, SHOWN = 14, GRID = 6, EASY = 0.7, /* online bots' points, the same for everyone */ MEDAL = [1000, 2500, 6000], EXTRA = 1500;
  function clean(s) {
    s = s && typeof s === 'object' ? s : {}; const o = { v: 1, cr: Math.max(0, Math.floor(+s.cr || 0)), car: 'sprig', own: {}, bits: {}, best: {}, daily: { d: '', best: 0, done: false, streak: 0, last: '' }, learned: !!s.learned, st: { runs: 0, wins: 0, earned: 0 }, set: { help: 0.8, kmh: 1, q: null, vol: 0.8, mute: false, cam: 0, gas: true }, name: typeof s.name === 'string' ? s.name.slice(0, 14) : '' };
    for (const c of DR.CARS) { const w = s.own && s.own[c.id]; if (w || !c.price) { const u = {}, t = (w && w.tune) || {}; for (const p of DR.PARTS) u[p.id] = clamp(Math.floor(+((w && w.up) || {})[p.id] || 0), 0, 4); o.own[c.id] = { up: u, tune: { lock: clamp(t.lock == null ? 1 : +t.lock || 1, 0.6, 1), power: clamp(t.power == null ? 1 : +t.power || 1, 0.5, 1), bias: clamp(+t.bias || 0, -1, 1) }, look: CarLook.cleanLook(c.id, w && w.look) }; } }
    if (s.car && o.own[s.car]) o.car = s.car; for (const k in s.bits || {}) if (s.bits[k]) o.bits[k] = 1;
    for (const p of DR.PLACES) { const b = (s.best && s.best[p.id]) || {}; o.best[p.id] = { p: Math.floor(+b.p || 0), c: Math.floor(+b.c || 0), k: Math.floor(+b.k || 0), g: [0, 1, 2, 3, 4].map((i) => b.g && b.g[i] ? 1 : 0) }; }
    Object.assign(o.daily, s.daily || {}); Object.assign(o.st, s.st || {}); Object.assign(o.set, s.set || {}); o.set.help = clamp(+o.set.help, 0, 1) || 0; o.set.vol = clamp(+o.set.vol, 0, 1) || 0; o.race = DR.raceClean(s.race); return o;
  }
  try { save = clean(JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(REAL) || 'null')); } catch (e) { save = clean(null); }
  try { save.name = (localStorage.getItem('drift:name') || save.name).slice(0, 14); } catch (e) { } // on its own, so a party launch can lend a name and put yours back
  if (UNL) { save.cr = 9999999; for (const c of DR.CARS) if (!save.own[c.id]) save.own[c.id] = clean({ own: { [c.id]: {} } }).own[c.id]; for (const [k, L] of [['style', CarLook.STYLES], ['kit', CarLook.KITS], ['rim', CarLook.RIMS], ['smoke', CarLook.SMOKES]]) L.forEach((_, i) => { save.bits[k + ':' + i] = 1; }); }
  function setUnlock(on) { try { localStorage.removeItem('drift:test'); if (on) localStorage.setItem('drift:unlock', '1'); else localStorage.removeItem('drift:unlock'); } catch (e) { } location.reload(); }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } }, earn = (n) => { save.cr += n; save.st.earned += n; store(); credits(); }, stat = (f, k, v) => { if (UNL) return; try { window.BackRoomStats && BackRoomStats[f](k, v); } catch (e) { } };
  const mine = () => save.own[save.car], credits = () => { $('crN').textContent = F(save.cr); };

  /* ---------- the picture ---------- */
  let cv = $('cv'); const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches, LITE = 'drift:lite', qual = () => { if (save.set.q != null) return save.set.q; try { return localStorage.getItem(LITE) ? 0 : 1; } catch (e) { return 1; } }; let R = null, W = null, smoke = null, marks = null, GAR = null, Q = qual();
  function renderer(canvas) { const r = new T.WebGLRenderer({ canvas, antialias: Q > 0, powerPreference: 'high-performance' }); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = Q > 0; r.shadowMap.type = T.PCFSoftShadowMap; return r; }
  try { R = renderer(cv); } catch (e) { $('loadT').textContent = X('This game needs 3D graphics, and this browser has them turned off.'); return; }
  const cam = new T.PerspectiveCamera(60, 1, 0.25, 1500); let vw = 1, vh = 1, lo = 1; /* our own cut in resolution, on top of autores.js */ try { const v = parseFloat(localStorage.getItem(LITE)); if (save.set.q == null && v >= 0.5 && v < 1) lo = v; } catch (e) { }
  function size() { vw = innerWidth; vh = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.5, 2][Q]) * Math.min(1, Math.max(lo, 0.5 / (window.AutoRes ? AutoRes.scale : 1)))); /* the two together never go under half */ R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); free = null; }
  addEventListener('resize', size);

  /* ---------- controls ---------- */
  // Boost came after players had moved keys: with no saved boost key, leave out a default that another action already has, and
  // if both are taken give it a free one. Nothing saved is changed
  const boostKeys = () => { let b = {}; try { b = JSON.parse(localStorage.getItem('keybinds:drift')).b || {}; } catch (e) { } const def = ['ShiftLeft', 'KeyE']; if (Array.isArray(b.nitro)) return def; const used = new Set(); for (const a in b) if (Array.isArray(b[a])) for (const c of b[a]) used.add(c === 'ShiftRight' ? 'ShiftLeft' : c); const free = def.filter((c) => !used.has(c)); return free.length ? free : [[...'QFXZVBGTHNJKLIOPUY'].map((c) => 'Key' + c).find((c) => !used.has(c))]; };
  const KB = Keybinds.create({ game: 'drift', actions: [{ id: 'left', label: 'Steer left', keys: ['ArrowLeft', 'KeyA'] }, { id: 'right', label: 'Steer right', keys: ['ArrowRight', 'KeyD'] }, { id: 'gas', label: 'Gas', keys: ['ArrowUp', 'KeyW'] }, { id: 'brake', label: 'Brake and reverse', keys: ['ArrowDown', 'KeyS'] }, { id: 'hb', label: 'Handbrake', keys: ['Space'] }, { id: 'reset', label: 'Back on the road', keys: ['KeyR'] }, { id: 'cam', label: 'Camera', keys: ['KeyC'] }, { id: 'mute', label: 'Sound', keys: ['KeyM'] }, { id: 'pause', label: 'Pause', keys: ['Escape'], fixed: true }, { id: 'nitro', label: 'Boost', keys: boostKeys() }], classes: { button: 'gh sm', primary: 'cta sm' }, mouse: false });
  const keys = new Set(), touch = { steer: 0, gas: 0, brk: 0, hb: 0, nit: 0, used: false }; let pad = null, padWas = [];
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || KB.busy() || typing(e)) { if (e.code === 'Escape' && typing(e)) e.target.blur(); return; } Snd.start(); if (e.code === 'Escape') { if (!e.repeat) esc(); return; } if (KB.is('mute', e.code) && !e.repeat) return setMute(!save.set.mute); if (!G || scr) return; const a = KB.actionsFor(e.code); if (a.length) { e.preventDefault(); setTouch(false); } if (e.repeat) return; keys.add(e.code); if (KB.is('reset', e.code)) reset(); if (KB.is('cam', e.code)) setCam((save.set.cam + 1) % 3); });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); lift(); if (G && !G.net && !scr && G.phase === 'go') pause(); });
  function setTouch(on) { document.body.classList.toggle('touch', on); } if (coarse) setTouch(true);
  addEventListener('pointerdown', (e) => { Snd.start(); if (e.pointerType === 'touch') setTouch(true); }, true);
  const lift = () => { touch.steer = touch.gas = touch.brk = touch.hb = touch.nit = 0; steerId = null; knob(); for (const i of ['tGas', 'tBrk', 'tHb', 'tNit']) $(i).classList.remove('on'); };
  let steerId = null, steerX = 0; const knob = () => { $('tKnob').style.transform = `translateX(${touch.steer * 66}px)`; };
  { const s = $('tSteer'), at = (e) => { const b = s.getBoundingClientRect(); touch.steer = clamp((e.clientX - (b.left + b.width / 2)) / (b.width * 0.36), -1, 1); if (Math.abs(touch.steer) < 0.08) touch.steer = 0; knob(); }; s.addEventListener('pointerdown', (e) => { steerId = e.pointerId; try { s.setPointerCapture(e.pointerId); } catch (x) { } at(e); e.preventDefault(); }); s.addEventListener('pointermove', (e) => { if (e.pointerId === steerId) at(e); }); const up = (e) => { if (e.pointerId === steerId) { steerId = null; touch.steer = 0; knob(); } }; s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); s.addEventListener('lostpointercapture', up); }
  for (const [id, k] of [['tGas', 'gas'], ['tBrk', 'brk'], ['tHb', 'hb'], ['tNit', 'nit']]) { const b = $(id), dn = (e) => { touch[k] = 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); }, up = () => { touch[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', dn); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); }
  $('tRes').addEventListener('click', () => reset()); document.addEventListener('contextmenu', (e) => { if (e.target.closest('#touch,#cv')) e.preventDefault(); });
  function readPad() { pad = null; if (!navigator.getGamepads) return; for (const p of navigator.getGamepads()) if (p && p.connected && p.buttons.length > 9) { pad = p; break; } if (!pad) return; const b = pad.buttons.map((q) => q.pressed), hit = (i) => b[i] && !padWas[i]; if (hit(9)) esc(); if (G && !scr) { if (hit(3)) setCam((save.set.cam + 1) % 3); if (hit(8)) reset(); } padWas = b; }
  const INP = { steer: 0, thr: 0, brk: 0, hb: 0, key: true, help: 0.8 };
  function readInput() {
    const h = (a) => KB.held(a, keys); INP.help = save.set.help; INP.key = true; INP.steer = (h('left') ? 1 : 0) - (h('right') ? 1 : 0); INP.thr = h('gas') ? 1 : 0; INP.brk = h('brake') ? 1 : 0; INP.hb = h('hb') ? 1 : 0; INP.nitro = h('nitro');
    if (document.body.classList.contains('touch')) { if (steerId != null) { INP.steer = -Math.sign(touch.steer) * Math.pow(Math.abs(touch.steer), 1.3); INP.key = false; } INP.thr = Math.max(INP.thr, save.set.gas ? (touch.brk ? 0 : 1) : touch.gas); INP.brk = Math.max(INP.brk, touch.brk); INP.hb = Math.max(INP.hb, touch.hb); INP.nitro = INP.nitro || !!touch.nit; }
    if (pad) { const ax = pad.axes[0] || 0, dz = Math.abs(ax) < 0.12 ? 0 : (ax - Math.sign(ax) * 0.12) / 0.88, d = (pad.buttons[15] && pad.buttons[15].pressed ? 1 : 0) - (pad.buttons[14] && pad.buttons[14].pressed ? 1 : 0); if (dz || d) { INP.steer = -(d || Math.sign(dz) * Math.pow(Math.abs(dz), 1.4)); INP.key = !!d; } INP.thr = Math.max(INP.thr, pad.buttons[7].value); INP.brk = Math.max(INP.brk, pad.buttons[6].value); if (pad.buttons[0].pressed || pad.buttons[5].pressed) INP.hb = 1; if (pad.buttons[1].pressed || pad.buttons[2].pressed) INP.nitro = true; }
    return INP;
  }

  /* ---------- a place, loaded ---------- */
  const frame = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 120); }); let MAPB = null, MAPT = null;
  async function goTo(id, racing) {
    if (W && W.id === id && !W.race === !racing) { smoke.clear(); marks.clear(); return; } $('loadT').textContent = X(DR.placeOf(id).n); $('load').hidden = false; await frame();
    if (W) { smoke.dispose(); marks.dispose(); W.dispose(); W = null; } W = new World(R, id, Q, racing ? DR.raceOf(id) : null); smoke = new FX.Smoke(W.scene, [150, 520, 900][Q]); marks = new FX.Marks(W.scene, [700, 1600, 2600][Q], id === 'lake' ? '#4f86ad' : '#0b0b0d'); const L = W.L; smoke.U.light.value.set(L.sl).convertSRGBToLinear(); smoke.U.shade.value.set(L.ss).convertSRGBToLinear(); smoke.U.fogC.value.set(L.fog).convertSRGBToLinear(); smoke.U.fogD.value.set(L.near, L.far); drawMap(); await frame();
  }
  function drawMap() { // the loop and the solid things, once; x is mirrored because the car's left is +x
    const E = W.race || W.env, D = W.def, w = 316, h = 264; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < E.n; i++) { x0 = Math.min(x0, E.X[i]); x1 = Math.max(x1, E.X[i]); z0 = Math.min(z0, E.Z[i]); z1 = Math.max(z1, E.Z[i]); } const k = Math.min((w - 44) / (x1 - x0), (h - 44) / (z1 - z0)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; MAPT = (x, z) => [w / 2 - (x - cx) * k, h / 2 - (z - cz) * k]; MAPB = document.createElement('canvas'); MAPB.width = w; MAPB.height = h; const g = MAPB.getContext('2d'); g.lineJoin = 'round';
    for (const q of D.solids || []) { const [x, y] = MAPT(q.x, q.z); g.fillStyle = 'rgba(21,23,28,.5)'; if (q.r) { g.beginPath(); g.arc(x, y, Math.max(3, q.r * k), 0, 7); g.fill(); } else { g.save(); g.translate(x, y); g.rotate(q.a || 0); g.fillRect(-q.w * k / 2, -q.d * k / 2, q.w * k, q.d * k); g.restore(); } }
    const path = () => { g.beginPath(); for (let i = 0; i <= E.n; i += 2) { const j = i % E.n, p = MAPT(E.X[j], E.Z[j]); g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } g.closePath(); g.stroke(); }; g.strokeStyle = 'rgba(21,23,28,.72)'; g.lineWidth = 17; path(); g.strokeStyle = 'rgba(244,241,234,.92)'; g.lineWidth = 6; path(); for (const c of E.clips) { const p = MAPT(c.x, c.z); g.fillStyle = '#ff5a1f'; g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill(); }
  }
  function mapDots() { const c = $('map').getContext('2d'); c.clearRect(0, 0, 316, 264); c.drawImage(MAPB, 0, 0); const dot = (x, z, col, r) => { const p = MAPT(x, z); c.fillStyle = col; c.strokeStyle = '#15171c'; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.stroke(); }; for (const o of G.cars.values()) dot(o.s.x, o.s.z, o.paint, 7); const p = MAPT(G.c.x, G.c.z); c.save(); c.translate(p[0], p[1]); c.rotate(-G.c.h); c.fillStyle = '#ff5a1f'; c.strokeStyle = '#f4f1ea'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -15); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.stroke(); c.fill(); c.restore(); }

  /* ---------- one drive ----------
   * G: { mode free | run | daily | learn | battle | net, phase count | go | end, t seconds, c car, S score, view, cars other cars on screen } */
  let G = null, busy = false;
  const dayKey = (d) => { d = d || new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() + ''; };
  function daily() { const d = dayKey(), r = DR.rand(DR.hash('slide' + d)); r(); const p = DR.PLACES[Math.floor(r() * 6)], c = DR.CARS[Math.floor(r() * 10)], up = 2; if (save.daily.d !== d) { const y = new Date(); y.setDate(y.getDate() - 1); if (save.daily.last !== dayKey(y)) save.daily.streak = 0; save.daily.d = d; save.daily.best = 0; save.daily.done = false; } return { d, p, c, up: { eng: up, tur: up, tyr: up, ang: up, wgt: up }, goal: Math.round(p.goals[1] * 0.8 / 1000) * 1000 }; }
  async function drive(mode, place, o) {
    if (busy) return; busy = true; o = o || {}; try {
      stop(); $('load').hidden = false; $('loadT').textContent = X(DR.placeOf(place).n); hideAll(); await goTo(place, mode === 'race'); const own = o.car ? { up: o.up, tune: DR.TUNE0, look: o.look } : mine(), id = o.car || save.car;
      G = { mode, place, o, net: mode === 'net', battle: mode === 'battle', phase: 'go', t: 0, dur: 0, acc: 0, n: 0, id, look: CarLook.cleanLook(id, own.look), c: DR.newCar(DR.spec(id, own.up, own.tune)), S: DR.newScore(), cars: new Map(), bots: [], cy: 0, shake: 0, near: null, soft: place === 'lake' ? 1 : place === 'city' ? 0.45 : 0, view: null, cones: 0 };
      G.view = new CarLook.CarView(id, G.look, 1); W.scene.add(G.view.g); G.smoke = G.look.smoke;
      if (mode === 'run' || mode === 'daily') G.dur = RUN; if (mode === 'battle') { G.dur = BATTLE; G.seed = 'solo' + Date.now(); G.ease = Math.min(1, 0.4 + 0.15 * save.st.wins); /* the bots score less until you have won a few */ addBots(G.seed, 0, 5, BATTLE); } if (mode === 'free') { G.seed = 'free' + Date.now(); addBots(G.seed, 0, 2, 240); }
      if (mode === 'race') { G.dur = 0; raceStart(o); } else grid(0); if (mode === 'learn') { roomy(); } if (G.dur && !G.net) { G.phase = 'count'; G.t = -3.2; }
      const b = document.body.classList; b.add('playing'); b.remove('inmenu'); b.toggle('learning', mode === 'learn'); b.toggle('net', G.net); b.toggle('battle', G.battle); b.toggle('race', mode === 'race'); b.toggle('autogas', !!save.set.gas); hudInit(); snapCam(); if (mode === 'learn') lesson(0); frameOnce(); $('load').hidden = true; cv.focus({ preventScroll: true }); if (o.cup) toast(cupLine(o.cup, o.cup.i + 1), 3600);
    } catch (e) { console.error(e); $('load').hidden = true; menu('home'); toast(X('That didn’t load. Try again.')); } finally { busy = false; rest = 1; last = performance.now(); }
  }
  function stop() { if (!G) return; if (G.due) G.due(); Snd.quiet(); if (G.view) G.view.dispose(); for (const o of G.cars.values()) o.view.dispose(); G = null; $('tags').textContent = ''; document.body.classList.remove('playing', 'learning', 'net', 'battle', 'race'); }
  function grid(slot) { const q = W.env.start(slot); DR.place(G.c, q.x, q.z, q.h, W.env); Object.assign(G.c, { px: q.x, pz: q.z, ph: q.h, py: G.c.y }); G.S.cd = {}; }
  function roomy() { DR.place(G.c, 14, -44, 0, W.env); Object.assign(G.c, { px: 14, pz: -44, ph: 0, py: G.c.y }); } // the lot's emptiest corner, for the lesson
  function reset() { if (!G || G.phase !== 'go') return; if (G.race) { G.race.reset(); const c = G.c; c.px = c.x; c.pz = c.z; c.ph = c.h; c.py = c.y; fade(); snapCam(); return; } const c = G.c, E = W.env, i = E.nearest(c.x, c.z), q = E.at(i * E.ds, 0); if (G.S.chain) DR.lose(G.S, 'reset'); fade(); if (G.mode === 'learn') roomy(); else DR.place(c, q.x, q.z, q.h, E); c.px = c.x; c.pz = c.z; c.ph = c.h; c.py = c.y; snapCam(); }
  function fade() { const f = $('fade'); f.style.transition = 'none'; f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = ''; f.classList.remove('on'); })); }
  function other(id, n, car, look, paint, rival) { let o = G.cars.get(id); const key = car + JSON.stringify(look); if (o && o.key === key) { if (o.n !== n) { o.n = n; o.tag.textContent = n; } return o; } if (o) { o.view.dispose(); o.tag.remove(); } o = { id, n, key, car, view: new CarLook.CarView(car, look, Q > 1 ? 1 : 0, rival), paint, smoke: CarLook.cleanLook(car, look).smoke, s: { x: 0, y: 0, z: 0, h: 0, slip: 0, v: 0, st: 0, w: 0, brk: 0, night: W.night, pitch: 0, roll: 0, slope: 0 }, tag: el('span', '', n), em: 0, sl: 0 }; W.scene.add(o.view.g); $('tags').append(o.tag); G.cars.set(id, o); return o; }
  const drop = (id) => { const o = G.cars.get(id); if (o) { o.view.dispose(); o.tag.remove(); G.cars.delete(id); } };
  const BC = new Map(); function botOf(seed, k, secs) { const key = [W.id, seed, secs].join(); if (!BC.has(key)) { if (BC.size > 24) BC.clear(); BC.set(key, DR.makeBots(W.env, seed, GRID - 1, secs)); } return BC.get(key)[k]; }
  const SMK = { '#f4f4f4': 0, '#ffb18a': 2, '#a9d8ff': 3, '#ffc4de': 4 };
  function addBots(seed, from, to, secs) { for (let k = from; k < to; k++) { const b = botOf(seed, k, secs), o = other('bot' + k, b.n, b.car, { paint: b.paint, rim: b.wheel, smoke: SMK[b.smoke] || 0, kit: 1 + k % 3, style: k % 5, low: 0.6 }, b.paint); o.bot = b; } G.botSecs = secs; }

  /* ---------- the clock ---------- */
  let last = 0, hidden = 0;
  // a computer that can't keep up gets thinner smoke (down to a third), and gets it back when there is room again
  let thin = 1, avg = 1 / 60; function ease(dt) { if (!G || document.hidden) return; avg += (dt - avg) * Math.min(1, dt * 0.8); if (avg > 1 / 42) thin = Math.max(0.33, thin - dt * 0.12); else if (avg < 1 / 54) thin = Math.min(1, thin + dt * 0.04); }
  // A computer that can't keep up. Watched on the title screen too, so it is usually settled before the first drive. real is the
  // true time between frames: autores.js skips anything over a quarter of a second, so the slowest computers are looked after
  // here. First Low graphics, all of it, straight away; then less resolution. A graphics setting the player picked is kept.
  let slow = 0, quick = 0, real = 1 / 60, rest = 1, ares = 1, kept = 0;
  function light(dt) {
    const ar = window.AutoRes ? AutoRes.scale : 1; if (ar !== ares) { ares = ar; if (lo < 1) size(); } if (document.hidden || dt > 1.5) return; if (rest > 0) { rest -= dt; return; } // (the first moments after loading are always slow)
    real += (dt - real) * Math.min(1, dt * 2); slow = real > 1 / 30 ? slow + dt : Math.max(0, slow - dt * 2); quick = real < 1 / 55 ? quick + dt : 0;
    if (lo < 1 && quick > 12 && performance.now() > kept) { lo = Math.min(1, lo + 0.1); quick = 0; keep(); size(); return; }
    if (slow < (real > 1 / 15 ? 1.2 : 3)) return; slow = 0;
    if (Q > 0 && save.set.q == null) { if (real > 1 / 15) lo = real > 1 / 8 ? 0.5 : 0.65; Q = 0; keep(); segs(); relight().then(() => toast(X('Low graphics are on, to keep it smooth. Change it in Settings.'), 3500)); return; }
    if (real > 1 / 24 && lo > 0.5) { lo = Math.max(0.5, lo - (real > 1 / 12 ? 0.3 : 0.15)); kept = performance.now() + 60000; keep(); size(); }
  }
  const keep = () => { if (save.set.q == null) try { localStorage.setItem(LITE, String(lo)); } catch (e) { } };
  // set the picture up again from scratch: edge smoothing can only be chosen when a canvas is new. Whatever is on screen carries on after
  async function relight() {
    if (busy) return; busy = true; const inG = !!G; $('loadT').textContent = X('Making it run smoother…'); $('load').hidden = false; Snd.quiet(); await frame();
    try {
      const c = cv.cloneNode(false), r = renderer(c), old = cv, oldR = R; if (GAR) { GAR.dispose(); GAR = null; } R = r; cv = c; old.replaceWith(c); canvasOn(); size();
      if (W) { const id = W.id.replace(/\*/g, ''); W.id += '*'; if (inG) { await goTo(id, inG && !!(G && G.race)); if (G) { W.scene.add(G.view.g); for (const o of G.cars.values()) W.scene.add(o.view.g); } } else { smoke.dispose(); marks.dispose(); W.dispose(); W = smoke = marks = null; } }
      if (!G) { GAR = new Garage(R, Q); GAR.show(gar.prev && gar.prev.car || save.car, gar.prev && gar.prev.car ? null : mine().look); }
      oldR.dispose(); try { oldR.forceContextLoss(); } catch (e) { }
    } catch (e) { console.error(e); size(); } finally { busy = false; rest = 1; real = 1 / 60; slow = 0; last = performance.now(); $('load').hidden = true; if (G) { snapCam(); frameOnce(); cv.focus({ preventScroll: true }); } }
  }
  function loop(now) { requestAnimationFrame(loop); const raw = Math.max(0, (now - last) / 1000), dt = Math.min(0.1, raw); last = now; readPad(); if (!R || busy) return; ease(dt); light(raw); if (busy) return; if (G) tick(dt); else if (GAR) { GAR.update(dt, vw, vh, freeBox(), scr === 'gar' && gar.tab === 'look' && gar.wheel ? 'wheel' : 'body'); R.toneMappingExposure = 0.95; R.render(GAR.scene, GAR.cam); } }
  const frameOnce = () => { if (G) tick(1 / 60); };
  function tick(dt) {
    const held = scr && !G.net; if (G.net) netRound(); if (!G) return; if (!held) {
      if (G.phase === 'count') { const a = Math.ceil(-G.t); G.t += dt; const b = Math.ceil(-G.t); if (b !== a) { if (b > 0 && b <= 3) { bigMsg(b); Snd.count(); } else if (b <= 0) begin(); } if (G.phase === 'count' && !G.said) { G.said = 1; bigMsg(3); Snd.count(); } }
      else if (G.phase === 'go' && !G.net) { G.t += dt; if (G.dur && G.t >= G.dur) finish(); }
      if (G && G.phase === 'end') { G.endT += dt; if (G.endT > (G.race ? 2.6 : 1.5) && !G.shown && (!G.race || G.race.phase === 'end')) { G.shown = true; if (G.race) raceResults(); else results(); } }
      G.acc = Math.min(G.acc + dt, DT * 10); const inp = readInput(); if (scr || G.phase === 'count') { inp.steer = 0; inp.brk = 0; inp.hb = 1; if (scr) inp.thr = 0; } inp.nitro = inp.nitro && !scr; if (G.phase === 'end' && !G.race) { inp.steer = 0; inp.thr = 0; inp.hb = 0; inp.brk = G.c.vf > 3 ? 0.6 : 0; }
      if (G.phase === 'count') { G.acc = 0; const c = G.c; c.rpm = lerp(c.rpm, inp.thr ? c.sp.red * 0.86 : 1000, Math.min(1, dt * 6)); c.thr = inp.thr; c.px = c.x; c.pz = c.z; c.ph = c.h; c.py = c.y; }
      others(dt); while (G.acc >= DT) { G.acc -= DT; stepOnce(inp); } if (G.race) raceEvents(); else hudEvents(); effects(dt); if (G.mode === 'learn') lessonTick(dt); if (!G) return;
    }
    draw(dt, held);
  }
  function begin() { G.phase = 'go'; G.t = 0; bigMsg(X('Go!'), 0.8); Snd.count(true); }
  function stepOnce(inp) {
    const c = G.c, E = ENV(); if (G.auto) inp = DR.autopilot(c, E, G.auto, { help: 0.8 }); if (G.race) G.race.step(inp); else { push(c); DR.step(c, inp, E, DT); if (G.phase === 'go') DR.score(G.S, c, DT, { env: E, near: G.near }); }
    if (c.hitV > 0.8) { G.shake = Math.max(G.shake, Math.min(1, c.hitV / 14)); if (performance.now() - (G.hitAt || 0) > 90) { G.hitAt = performance.now(); Snd.crash(c.hitV); smoke.spark(c.hitX, c.y + 0.45, c.hitZ, Math.min(18, 3 + c.hitV * 2 | 0), { x: c.vx * 0.4, z: c.vz * 0.4 }); } }
    if (W.cones.length) { const n = W.kick(c.x + Math.sin(c.h) * 1.2, c.z + Math.cos(c.h) * 1.2, c.vx, c.vz) + W.kick(c.x - Math.sin(c.h) * 1.2, c.z - Math.cos(c.h) * 1.2, c.vx, c.vz); if (n) Snd.cone(); }
  }
  // other cars: never a crash, only a nudge apart when two sit in the same spot
  function push(c) { for (const o of G.cars.values()) { const dx = c.x - o.s.x, dz = c.z - o.s.z, d = Math.hypot(dx, dz); if (d < 2.3 && d > 0.05 && !o.ghost) { const a = (2.3 - d) * 7 * DT; c.vx += dx / d * a; c.vz += dz / d * a; } } }
  function others(dt) {
    if (G.race) return raceOthers();
    let near = null, loud = null; const c = G.c;
    if (G.net) for (const [id, o] of G.cars) if (!o.bot && !(Net.others.has(id) && Net.fresh(Net.others.get(id)))) drop(id);
    if (G.net) for (const v of Net.others.values()) { if (!Net.fresh(v)) continue; const lk = v.lk || {}, o = other(v.id, v.n, DR.carOf(v.cr).id, lk, CarLook.cleanLook(v.cr, lk).paint); Net.move(v, dt); Object.assign(o.s, { x: v.x, y: v.y, z: v.z, h: v.h, slip: v.slip, v: v.v, st: v.st }); o.sl = v.s; o.pts = v.r === (Net.rd && Net.rd.id) ? v.p : 0; }
    for (const o of G.cars.values()) { if (o.bot) { const t = G.net ? (Net.now() - Net.rd.t0) / 1000 : G.mode === 'free' ? (G.t + 20) % (G.botSecs - 1) : Math.max(0, G.t); o.bot.at(t, o.s); o.s.pts = Math.round(o.s.pts * (G.ease || EASY)); o.s.st = clamp(-o.s.slip * 0.9, -0.7, 0.7); o.sl = Math.abs(o.s.slip) > 0.2 && o.s.v > 5 ? 1.4 : 0; o.pts = o.s.pts; }
      const s = o.s, d = Math.hypot(s.x - c.x, s.z - c.z), a = s.slip || 0; s.w = s.v * (o.sl > 0.3 ? 1.35 : 1); s.vv = s.v; s.roll = lerp(s.roll, clamp(-Math.sin(a) * s.v * 0.006, -0.12, 0.12), Math.min(1, dt * 6)); s.brk = 0; { const E = ENV(); if (!E.open) { o.i = E.track(s.x, s.z, o.i == null ? E.nearest(s.x, s.z) : o.i); const j = (o.i + 1) % E.n, k = (o.i + E.n - 1) % E.n; s.slope = (E.Y[j] - E.Y[k]) / (2 * E.ds) * (Math.sin(s.h) * E.TX[o.i] + Math.cos(s.h) * E.TZ[o.i]); } }
      if (Math.abs(a) > 0.17 && s.v > 6 && (near == null || d < near)) near = d; if (!loud || d < loud.d) loud = { d, o }; }
    G.near = near; G.loud = loud ? { d: loud.d, rpm: 2600 + (loud.o.s.v % 11) / 11 * 3600 + loud.o.sl * 500, cyl: DR.carOf(loud.o.car).cyl, slide: loud.o.sl } : null;
  }

  /* ---------- smoke and marks ---------- */
  function effects(dt) {
    const c = G.c, sh = Math.sin(c.h), ch = Math.cos(c.h), soft = G.soft, sp = c.sp, hw = G.view.wid * 0.42;
    const col = CarLook.smokeRGB(G.smoke), bk = -sp.b, k = clamp(c.slideR * 0.45 + Math.max(0, c.spin) * 0.03, 0, 1.3) * smooth(1.5, 6, c.v + Math.abs(c.spin) * 0.6), show = 0.10 + 0.90 * smooth(0.14, 0.40, c.v > 2 ? Math.abs(c.slip) : 0); /* wheelspin in a straight line only smokes a little */
    for (const s of [1, -1]) { const x = c.x + sh * bk + ch * s * hw, z = c.z + ch * bk - sh * s * hw; marks.lay('me' + s, x, c.y + 0.02, z, ch, -sh, 0.115, c.off ? 0 : clamp(k * (soft > 0.8 ? 0.40 : soft ? 0.24 : 0.62), 0, 0.7)); if (c.slideF > 0.5) { const fx = c.x + sh * sp.a + ch * s * hw, fz = c.z + ch * sp.a - sh * s * hw; marks.lay('mf' + s, fx, c.y + 0.02, fz, ch, -sh, 0.1, clamp(c.slideF * 0.12, 0, 0.3)); } else marks.lay('mf' + s, 0, 0, 0, 0, 0, 0, 0); }
    G.em = (G.em || 0) + dt * [20, 70, 104][Q] * k * thin * show; while (G.em > 1) { G.em--; const s = Math.random() < 0.5 ? 1 : -1; puff(c.x + sh * (bk - 0.35) + ch * s * hw, c.y, c.z + ch * (bk - 0.35) - sh * s * hw, c.vx, c.vz, col, k, c.off ? 2 : soft); }
    if (c.blow && Math.random() < 0.6) { smoke.puff(c.x + sh * -2.1, c.y + 0.35, c.z + ch * -2.1, c.vx * 0.9, 0.2, c.vz * 0.9, { life: 0.12, a: 1.4, s0: 0.22, s1: 0.5, r: 2.6, g: 1.2, b: 0.4, k: 4 }); }
    for (const o of G.cars.values()) { if (o.sl < 0.3) { marks.lay(o.id + 1, 0, 0, 0, 0, 0, 0, 0); marks.lay(o.id - 1, 0, 0, 0, 0, 0, 0, 0); marks.lay(o.id + '-1', 0, 0, 0, 0, 0, 0, 0); continue; } const s = o.s, a = Math.sin(s.h), b = Math.cos(s.h), kk = clamp(o.sl * 0.6, 0, 1), cr = s.h - (s.slip || 0), vx = Math.sin(cr) * s.v, vz = Math.cos(cr) * s.v, far = Math.hypot(s.x - c.x, s.z - c.z) > 90; if (far) continue; for (const q of [1, -1]) marks.lay(o.id + q, s.x - a * 1.25 + b * q * 0.75, s.y + 0.02, s.z - b * 1.25 - a * q * 0.75, b, -a, 0.11, 0.42 * kk * (soft ? 0.5 : 1)); o.em += dt * [6, 18, 30][Q] * kk * thin; const cl = CarLook.smokeRGB(o.smoke); while (o.em > 1) { o.em--; const q = Math.random() < 0.5 ? 1 : -1; puff(s.x - a * 1.25 + b * q * 0.75, s.y, s.z - b * 1.25 - a * q * 0.75, vx, vz, cl, kk, soft); } }
    if (G.race) { FX.fire(G.view, G.race.me.on, calm); for (const o of G.cars.values()) FX.fire(o.view, !!(o.e && o.e.on) && o.d < 80, calm); G.fl = (G.fl || 0) + dt * 90; const n = G.fl | 0; G.fl -= n; if (n) { if (G.race.me.on) flame(c.x, c.y, c.z, c.h, sp.b + 0.8, c.vx, c.vz, n); for (const o of G.cars.values()) if (o.e.on && o.d < 80) flame(o.s.x, o.s.y, o.s.z, o.s.h, 2, o.e.c.vx, o.e.c.vz, calm ? 1 : Math.min(2, n)); } }
    smoke.update(dt); marks.update();
  }
  // the flame out of the tail while a boost burns: a blue root and an orange tongue that falls behind the car
  function flame(x, y, z, h, back, vx, vz, n) { const a = Math.sin(h), b = Math.cos(h); for (let i = 0; i < n; i++) { const d = back + Math.random() * 0.25, s = i & 1 ? 0.38 : -0.38, blue = Math.random() < 0.35, px = x - a * (d + (blue ? 0 : 0.3)) + b * s, pz = z - b * (d + (blue ? 0 : 0.3)) - a * s; smoke.puff(px, y + 0.42, pz, vx * 0.88 + (Math.random() - 0.5), 0.15, vz * 0.88 + (Math.random() - 0.5), blue ? { life: 0.07, a: 1.5, s0: 0.2, s1: 0.3, r: 0.5, g: 1.1, b: 2.8, k: 4 } : { life: 0.13, a: 1.2, s0: 0.28, s1: 0.75, r: 2.8, g: 1.05, b: 0.25, k: 4 }); } }
  function puff(x, y, z, vx, vz, c, k, soft) { const j = () => (Math.random() - 0.5) * 1.6; if (soft === 2) return smoke.puff(x, y + 0.15, z, vx * 0.35 + j(), 1.1, vz * 0.35 + j(), { gy: y, life: 0.7 + Math.random() * 0.4, a: 0.32, s0: 0.3, s1: 1.7, r: 0.42, g: 0.34, b: 0.22, gr: 1.5 }); const ice = soft > 0.8, wet = soft && !ice; smoke.puff(x, y + 0.18, z, vx * 0.30 + j(), 0.45 + Math.random() * 0.5, vz * 0.30 + j(), { gy: y, life: (wet ? 0.9 : ice ? 1.0 : 2.1) + Math.random() * (wet ? 0.5 : 1.3), a: (wet ? 0.60 : ice ? 0.72 : 0.95) * clamp(k + 0.25, 0, 1), s0: 0.32, s1: (wet ? 2.0 : ice ? 2.0 : 3.5) + k * 0.8, r: c[0], g: c[1], b: c[2], gr: ice ? 1.2 : -0.25 }); }

  /* ---------- a race: grid, lights, five rivals (the rules are in race.js) ---------- */
  const ENV = () => G && G.race ? G.race.env : W.env; // the circuit the cars are on: a yard has one of its own for racing
  const ORD = (n) => X(['1st', '2nd', '3rd', '4th', '5th', '6th'][n - 1]);
  const lapT = (t) => t == null ? '–' : Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(2);
  function raceStart(o) {
    const own = mine();
    G.race = DR.newRace({ place: G.place, car: G.id, up: own.up, tune: own.tune, level: o.cup ? o.cup.lv : save.race.lv, name: save.name || X('You'), seed: Math.random() * 1e9 | 0, auto: o.auto, crew: o.cup ? o.cup.crew : null });
    G.c = G.race.me.c; G.c.px = G.c.x; G.c.pz = G.c.z; G.c.ph = G.c.h; G.c.py = G.c.y;
    for (const e of G.race.cars) { if (e.me) continue; const v = other('r' + e.k, e.n, e.id, { paint: e.paint, rim: e.look % 3, kit: 1 + e.look % 3, style: e.look % 5, low: 0.6 }, e.paint, true); v.e = e; }
    G.raced = { lit: 0, order: '', place: 0, goT: 0, endT: 0, said: false, hinted: 0, flash: 0, split: 0 };
    raceViews(1);
  }
  // the rivals' pictures follow their cars between two physics steps, like yours
  function raceViews(u) {
    for (const o of G.cars.values()) { const c = o.e.c, s = o.s, px = c.px == null ? c.x : c.px, pz = c.pz == null ? c.z : c.pz, ph = c.ph == null ? c.h : c.ph, py = c.py == null ? c.y : c.py; s.x = lerp(px, c.x, u); s.z = lerp(pz, c.z, u); s.y = lerp(py, c.y, u); s.h = ph + wrap(c.h - ph) * u; s.slip = c.v > 2 ? c.slip : 0; s.v = s.vv = c.v; s.st = c.st; s.brk = c.brk > 0.1 ? 1 : 0; s.pitch = c.pitch; s.roll = c.roll; s.slope = c.grade; s.w = c.w * c.sp.rw; }
  }
  function raceOthers() {
    let near = null, loud = null, ld = 1e9; const c = G.c; raceViews(1);
    for (const o of G.cars.values()) { const q = o.e.c, d = Math.hypot(q.x - c.x, q.z - c.z); o.sl = Math.abs(o.s.slip) > 0.2 && q.v > 5 ? 1.4 : 0; if (o.sl && (near == null || d < near)) near = d; if (d < ld) { ld = d; loud = o; } o.d = d; }
    G.near = near; G.loud = loud ? { d: ld, rpm: loud.e.c.rpm, cyl: DR.carOf(loud.car).cyl, slide: loud.sl } : null;
  }
  function raceEvents() {
    const r = G.race, H = G.raced;
    for (let i = 0; i < r.ev.length; i++) {
      const v = r.ev[i], k = v.k || v.type;
      if (k === 'light') Snd.count(false);
      else if (k === 'go') { Snd.count(true); bigMsg(X('Go!'), 0.8); H.goT = 0.9; }
      else if (k === 'lap') { pop(v.best && v.n > 1 ? X('Best lap {t}', { t: lapT(v.t) }) : X('Lap {t}', { t: lapT(v.t) }), v.best ? 'clip' : 'tap'); Snd.clip(); }
      else if (k === 'last') bigMsg(X('Last lap'), 1.5);
      else if (k === 'gate') { if (v.d != null) { H.split = 2.6; put('rSplit', (v.d > 0 ? '+' : '−') + Math.abs(v.d).toFixed(2)); cls('rSplit', 'num ' + (v.d > 0 ? 'bad' : 'good')); $('rSplit').hidden = false; } }
      else if (k === 'up') { if (!(G.race.t - H.passT < 1.1)) { H.passT = G.race.t; pop(X('Passed {name}', { name: v.who }), 'tandem'); } Snd.bank(1500); H.flash = 1; }
      else if (k === 'down') pop(X('{name} got past', { name: v.who }), 'tap');
      else if (k === 'full') { Snd.link(3); if (H.hinted < 3) { H.hinted++; pop(document.body.classList.contains('touch') ? X('Boost full: tap BOOST') : X('Boost full: press {k}', { k: KB.short('nitro') }), 'wall'); } }
      else if (k === 'boost') { if (v.who == null || v.who === 0) { Snd.boost(1); G.shake = Math.max(G.shake, 0.35); } else { const e = G.cars.get('r' + r.cars[v.who].k); if (e && e.d < 40) Snd.boost(1 - e.d / 45); } }
      else if (k === 'empty') { if (v.who == null || v.who === 0) Snd.boost(0); }
      else if (k === 'touch') { const hard = v.hard || v.v > 4; G.shake = Math.max(G.shake, Math.min(1, (v.v || 1) / (hard ? 10 : 24))); Snd.crash(Math.min(14, (v.v || 1) * (hard ? 1.6 : 0.8))); smoke.spark(v.x, G.c.y + 0.5, v.z, hard ? 12 : 4, { x: G.c.vx * 0.4, z: G.c.vz * 0.4 }); }
      else if (k === 'done') pop(X('{name} finished {pos}', { name: v.who, pos: ORD(v.pos) }), 'tap');
      else if (k === 'finish') { G.phase = 'end'; G.endT = 0; bigMsg(v.t == null ? X('Did not finish') : v.pos === 1 ? X('You win!') : X('Finished {pos}', { pos: ORD(v.pos) }), 2.4); Snd.count(true); if (v.pos <= 3) Snd.medal(); $('flag').classList.remove('on'); void $('flag').offsetWidth; $('flag').classList.add('on'); }
    }
    r.ev.length = 0;
  }
  function raceHudInit() {
    $('rOrder').textContent = ''; $('rSplit').hidden = true; $('rWrong').hidden = true; $('rStuck').hidden = true; $('flag').classList.remove('on'); $('lights').className = ''; $('rNitroK').textContent = document.body.classList.contains('touch') ? '' : KB.short('nitro'); $('tNit').textContent = X('BOOST'); $('rLastK').textContent = X('Last'); $('rBestK').textContent = X('Best'); $('rBoostL').textContent = X('Boost'); $('rWrong').textContent = X('Wrong way!');
    if (G.race && !save.name) G.race.me.n = X('You');   // and your own name with it
    if (G.raced) G.raced.order = ''; hudT = 0;   // the list was just emptied (a new language): draw it again at once
  }
  function raceHud(dt) {
    const r = G.race, me = r.me, H = G.raced, go = r.phase === 'go' || r.phase === 'end';
    // the five lamps: red one by one, then all green as they go out
    H.goT = Math.max(0, H.goT - dt); const lit = r.lit || 0; W.lights(lit, H.goT > 0); cls('lights', r.phase === 'lights' ? 'on n' + lit : H.goT > 0 ? 'on go' : '');
    put('rPos', ORD(me.pos)); put('rOf', X('of {n}', { n: r.cars.length })); put('rLap', X('Lap {a}/{b}', { a: clamp(me.lap, 1, r.laps), b: r.laps }));
    put('rTime', lapT(me.done ? me.time : go ? r.t : 0)); put('rLast', lapT(me.last)); put('rBest', lapT(me.best));
    // the list changes in the same frame as the big place number, so the two never disagree; only the gaps wait their turn
    let key = ''; for (let i = 0; i < r.order.length; i++) key += r.order[i].i; const moved = key !== H.order;
    hudT -= dt; if (hudT <= 0 || moved) { hudT = 0.12;
      const a = me.pos > 1 && r.order[me.pos - 2], b = r.order[me.pos], sec = (v) => Math.max(0.1, v).toFixed(1);
      put('rAhead', go && a && me.ahead != null ? a.n + '  −' + sec(me.ahead) : ''); put('rBehind', go && b && me.behind != null ? b.n + '  +' + sec(me.behind) : '');
      if (moved) { H.order = key; const L = $('rOrder'); while (L.children.length < r.order.length) { const li = el('li'); li.append(el('b'), el('i'), el('span')); L.append(li); } r.order.forEach((e, i) => { const li = L.children[i]; li.className = e.me ? 'me' : ''; li.children[0].textContent = i + 1; li.children[1].style.background = e.me ? G.look.paint : e.paint; li.children[2].textContent = e.n; }); }
    }
    const n = me.nitro, full = n >= 0.999; sty('rFill', 'transform', `scaleX(${n.toFixed(3)})`); cls('rNitro', me.on ? 'on' : full ? 'full' : n >= DR.RACE.min ? 'ready' : ''); cls('tNit', 'tb' + (n >= DR.RACE.min ? ' ready' : '') + (touch.nit ? ' on' : ''));
    put('rHint', me.fill > 0.25 ? X('Filling') : me.draft > 0.3 ? X('In the tow') : '');
    H.split = Math.max(0, H.split - dt); if (!H.split) $('rSplit').hidden = true;
    const over = r.phase === 'end'; $('rWrong').hidden = !me.wrong || over; const stuck = !!me.stuck && !over; $('rStuck').hidden = !stuck; if (!$('rWrong').hidden || stuck) $('pops').textContent = ''; if (stuck) put('rStuck', document.body.classList.contains('touch') ? X('Stuck? Tap the arrow at the top right.') : X('Stuck? Press {k}.', { k: KB.short('reset') }));
    H.flash = Math.max(0, H.flash - dt * 2); cls('rPosBox', H.flash > 0.3 ? 'up' : '');
    const sp = G.c.v, fx = calm ? 0 : clamp(smooth(30, 55, sp) * 0.5 + (me.on ? 0.75 : 0) + (me.draft > 0.3 ? 0.2 : 0), 0, 1); G.fx = lerp(G.fx || 0, fx, Math.min(1, dt * 6)); sty('streaks', 'opacity', G.fx.toFixed(2));
    // speed, revs and gear
    const c = G.c; put('spd', Math.round(c.v * (save.set.kmh ? 3.6 : 2.237))); put('gear', c.rev ? 'R' : String(c.gear + 1)); const deg = Math.min(180, Math.abs(c.slip) / RAD); put('angN', c.v > 3 ? Math.round(deg) + '°' : '0°'); dialSet(c, deg, me.on, dt);
    mapDots();
  }
  // the race is over: what you won, the order with times, and the records
  function raceResults() {
    const r = G.race, res = r.result(save.race), rec = DR.raceSave(save.race, res), cup = G.o.cup ? DR.cupAdd(G.o.cup, res) : null; G.cup = cup; save.st.runs++; stat('add', 'runs', 1); earn(res.cr); if (cup && cup.prize) earn(cup.prize); store();
    const out = res.time == null, title = out ? X('Did not finish') : res.pos === 1 ? X('You win!') : X('Finished {pos}', { pos: ORD(res.pos) });
    $('resT').textContent = X(DR.placeOf(G.place).n) + ' · ' + (cup ? X('Race {i} of {n}', { i: cup.i, n: DR.cupOf(cup.id).at.length }) : lvN(res.level)); $('resN').textContent = out ? '–' : ORD(res.pos);
    const M = $('resM'); M.textContent = title; M.hidden = false; $('resC').textContent = ''; $('resC').append(el('i', 'coin'), el('span', '', X('+{n} credits', { n: F(res.cr) })));
    const g = $('resG'); g.textContent = ''; g.hidden = !res.bits.length; for (const [t, w] of res.bits) { const part = t === 'Taking part', li = el('li', part ? '' : 'y'); li.append(el('span', '', part ? '·' : '✓'), el('span', '', X(t)), el('b', '', '+' + F(w))); g.append(li); }
    if (cup) standings(cup); const b = $('resB'); if (!cup) b.textContent = ''; b.hidden = false; if (!cup) res.order.forEach((e, i) => { const li = el('li', e.me ? 'me' : ''); li.append(el('span', '', i + 1), el('span', 'n', e.n), el('span', 'lt', e.best == null ? '' : lapT(e.best)), el('span', '', e.time == null ? '–' : i ? '+' + Math.max(0, e.time - res.order[0].time).toFixed(1) : lapT(e.time))); b.append(li); });
    const s = $('resS'); s.textContent = ''; for (const [t, v, hot] of [[X('Race time'), out ? X('Did not finish') : lapT(res.time), rec.time], [X('Best lap'), lapT(res.best), rec.best], [X('Clean passes'), F(res.passes || 0)]]) s.append(el('span', '', t), el('b', hot ? 'rec' : '', hot ? v + ' · ' + X('Record') : v));
    $('res').classList.add('race'); resBtns(!cup ? 'race' : cup.over ? 'last' : 'mid'); show('res');
  }
  /* ---------- a cup ---------- js/race.js keeps the points; G.o.cup is the cup as it stood before this race, G.cup after it */
  const lvN = (l) => X(l === 'ace' ? 'Ace' : l === 'pro' ? 'Pro' : 'Rookie'), cupLine = (c, i) => X(DR.cupOf(c.id).n) + ' · ' + X('Race {i} of {n}', { i, n: DR.cupOf(c.id).at.length });
  // the points so far, best first; at the end with the place in every race, in place of what the last one was worth
  function standings(cup, end) {
    const h = $('resH'), b = $('resB'); h.hidden = false; h.textContent = X(end ? 'Final standings' : '{cup} standings', { cup: X(DR.cupOf(cup.id).n) }); b.textContent = '';
    cup.table.forEach((q, i) => { const li = el('li', q.me ? 'me' : ''); li.append(el('span', '', i + 1), el('span', 'n', q.n), el('span', 'lt', end ? q.run.map((p) => p || '–').join('\u2002') : '+' + q.add), el('span', '', X('{n} pts', { n: q.pts }))); b.append(li); });
  }
  function cupEnd(cup) {
    G.cupEnd = true; $('resT').textContent = X(DR.cupOf(cup.id).n) + ' · ' + lvN(cup.lv); $('resN').textContent = ORD(cup.pos); const M = $('resM'), C = $('resC'); M.textContent = cup.pos === 1 ? X('You win the cup!') : X('{n} pts', { n: cup.table[cup.pos - 1].pts }); M.hidden = false;
    C.textContent = ''; if (cup.prize) C.append(el('i', 'coin'), el('span', '', X('+{n} credits', { n: F(cup.prize) }))); else C.textContent = X('The top three win credits');
    $('resG').textContent = $('resS').textContent = ''; $('resG').hidden = true; standings(cup, true); resBtns('end'); show('res'); if (cup.prize) Snd.medal();
  }
  function cupNext() { const c = G && G.cup; if (!c) return; if (!c.over) drive('race', DR.cupOf(c.id).at[c.i], { ...G.o, cup: c }); else if (!G.cupEnd) cupEnd(c); else cupStart(c.id, c.lv, G.o); }
  function cupStart(id, lv, o) { drive('race', DR.cupOf(id).at[0], { ...o, cup: DR.cupNew(id, lv) }); }
  // which buttons a results screen has. In a cup nothing drives the same race again
  function resBtns(k) {
    const on = { race: 'rAgain rNext rPick rGar rMenu', mid: 'rCup rMenu', last: 'rCup rMenu', end: 'rCup rPick rGar rMenu', drift: 'rAgain rPick rGar rMenu', net: '' }[k].split(' '); for (const id of ['rCup', 'rAgain', 'rNext', 'rPick', 'rGar', 'rMenu']) $(id).hidden = !on.includes(id);
    $('rCup').textContent = k === 'mid' ? 'Next race' : k === 'last' ? 'See the final standings' : 'Race this cup again'; $('rPick').textContent = k === 'end' ? 'Another cup' : 'Another place'; $('rMenu').textContent = k === 'mid' ? 'Leave the cup' : 'Menu'; if (k === 'race' || k === 'drift' || k === 'net') $('resH').hidden = true;
  }
  function nextPlace() { const L = DR.PLACES, i = L.findIndex((p) => p.id === G.place), p = L[(i + 1) % L.length]; save.lastPlace = p.id; drive('race', p.id); }

  /* ---------- camera ---------- */
  const CP = new T.Vector3(), CL = new T.Vector3(), HO = { d: 0, nx: 0, nz: 0 }; let camD = 7;
  function snapCam() { G.cy = G.c.h; G.snap = true; camD = 7; }
  function setCam(i) { save.set.cam = i; store(); if (G) { G.snap = true; toast(X(['Chase camera', 'Far camera', 'Bonnet camera'][i]), 900); } segs(); }
  function camera(dt, p) {
    const c = G.c, m = save.set.cam, tall = vw / vh < 1, v = c.v, course = v > 3.5 ? Math.atan2(c.vx, c.vz) : p.h, a = wrap(course - p.h); let want = c.rev || v < 2 ? p.h : p.h + clamp(a, -1.9, 1.9) * 0.60; if (G.phase === 'end') want = G.cy + 0.5 * dt * 6; if (G.phase === 'count' && !calm) want = p.h + 2.6 * Math.pow(clamp(-G.t / 3.2, 0, 1), 1.6); if (G.race && !calm && (G.race.phase === 'grid' || G.race.phase === 'lights')) want = p.h + 2.4 * Math.pow(clamp(1 - G.t / 2.6, 0, 1), 1.7); const nit = G.race && G.race.me.on && !calm ? 1 : 0; G.nk = lerp(G.nk || 0, nit, Math.min(1, dt * (nit ? 7 : 3)));
    if (G.snap) { G.cy = want; G.snap = false; } else G.cy = wrap(G.cy + wrap(want - G.cy) * (1 - Math.exp(-dt * (G.phase === 'end' ? 6 : 6.5)))); const y = G.cy, fov = (tall ? 80 : 58) + (calm ? 0 : smooth(12, 50, v) * 12) + G.nk * 12 + (G.race && !calm ? smooth(28, 58, v) * 4 : 0); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = lerp(cam.fov, fov, Math.min(1, dt * 4)); cam.updateProjectionMatrix(); }
    G.view.body.visible = true; if (m === 2) { const s = Math.sin(p.h), k = Math.cos(p.h); CP.set(p.x + s * 0.35, p.y + 1.28 + (G.id === 'parcel' ? 0.75 : 0), p.z + k * 0.35); const l = p.h + a * 0.35; CL.set(CP.x + Math.sin(l) * 10, CP.y - 0.9 + Math.atan(c.grade) * 10, CP.z + Math.cos(l) * 10); }
    else { const big = G.id === 'parcel' || G.id === 'deckhand' ? 0.8 : 0, D = (m ? 9.2 : 6.5) + big + (tall ? 1.4 : 0) + smooth(10, 50, v) * 0.9 + G.nk * 0.7, H = (m ? 3.7 : 2.35) + big * 0.4 + (tall ? 0.7 : 0), s = Math.sin(y), k = Math.cos(y); let d = D; if (W.env.open) { for (let q = 2.2; q <= D; q += 0.6) if (blocked(p.x - s * q, p.z - k * q)) { d = Math.max(2.4, q - 0.7); break; } } camD = d < camD ? lerp(camD, d, Math.min(1, dt * 18)) : lerp(camD, d, Math.min(1, dt * 3)); CP.set(p.x - s * camD, p.y + H * (0.55 + 0.45 * camD / D), p.z - k * camD); if (W.landD) CP.y = Math.max(CP.y, W.hAt(CP.x, CP.z) + 1.0 + (W.clear(CP.x, CP.z, 0) ? 0.4 : -3)); CL.set(p.x + s * 5, p.y + (tall ? 0.6 : 1.0) - Math.tan(c.grade) * -4, p.z + k * 5); }
    G.shake *= Math.exp(-dt * 7); if (G.race && !calm && (v > 30 || nit)) G.shake = Math.max(G.shake, smooth(30, 55, v) * 0.05 + nit * 0.09); if (G.shake > 0.01 && !calm) { const q = G.shake * 0.16, t = performance.now(); CP.x += Math.sin(t * 0.071) * q; CP.y += Math.sin(t * 0.093) * q; } cam.position.copy(CP); cam.up.set(0, 1, 0); cam.lookAt(CL);
  }
  const TALL = { tower: 1, cont: 1, hut: 1 }; function blocked(x, z) { const D = W.def; if (D.box && (x < D.box[0] - 0.2 || x > D.box[1] + 0.2 || z < D.box[2] - 0.2 || z > D.box[3] + 0.2)) return W.id !== 'lot' && W.id !== 'dock'; for (const q of W.env.solids) { if (!TALL[q.t]) continue; if (q.r) { if (Math.hypot(x - q.x, z - q.z) < q.r + 0.4) return true; continue; } if (Math.abs(x - q.x) < q.w / 2 + 0.5 && Math.abs(z - q.z) < q.d / 2 + 0.5) return true; } return false; }

  const P = { x: 0, y: 0, z: 0, h: 0, slip: 0, pitch: 0, roll: 0, st: 0, slope: 0, w: 0, v: 0, brk: 0, night: false }, FO = { x: 0, y: 0, z: 0, h: 0, fx: 0, fz: 0 }, TV = new T.Vector3(); let wt = 0;
  function draw(dt, held) {
    const c = G.c, u = clamp(G.acc / DT, 0, 1), d = held ? 0 : dt; wt += d; P.x = lerp(c.px, c.x, u); P.z = lerp(c.pz, c.z, u); P.y = lerp(c.py == null ? c.y : c.py, c.y, u); P.h = c.ph + wrap(c.h - c.ph) * u; P.pitch = c.pitch; P.roll = c.roll; P.st = c.st; P.slope = c.grade; P.w = c.w * c.sp.rw; P.v = c.vf; P.brk = c.brk > 0.1 || c.hb && G.phase === 'go'; P.night = W.night; P.bob = 0; G.view.set(P, d);
    if (G.race) raceViews(u);
    for (const o of G.cars.values()) { o.s.v = o.s.vv == null ? o.s.v : o.s.vv; const v = o.s.v; o.s.v = v * Math.cos(o.s.slip || 0); o.view.set(o.s, d); o.s.v = v; }
    camera(Math.max(d, 1e-4), P); FO.x = P.x; FO.y = P.y; FO.z = P.z; FO.h = P.h; FO.fx = Math.sin(G.cy); FO.fz = Math.cos(G.cy); W.update(wt, d, cam, FO); R.toneMappingExposure = smoke.U.expo.value = W.L.exp; R.render(W.scene, cam); tags(); hud(dt);
    if (held || G.phase === 'end' && G.shown) Snd.quiet(); else Snd.drive(c, c.off ? 1 : G.soft, G.loud); Snd.roar(!held && G.race && G.race.me.on ? 1 : 0, c.v, !held && G.race ? G.race.me.draft : 0);
  }
  // names never print over each other: the nearest car keeps its place, one behind it moves up, and if there is no room it goes unnamed.
  // Each tag keeps its last row and needs spare room to change it, so nothing flickers.
  function tags() {
    const list = [], put = [], now = performance.now() / 1000;   // not G.t, which stands still in a room
    for (const o of G.cars.values()) { TV.set(o.s.x, o.s.y + 2.2, o.s.z); const d = TV.distanceTo(cam.position); TV.project(cam); o.view.g.visible = d > 4.6 || d > camD + 1; /* never let a car behind you fill the screen */ const on = TV.z < 1 && d < 85 && Math.abs(TV.x) < 1.1 && Math.abs(TV.y) < 1; if (on !== o.tagOn) { o.tagOn = on; o.tag.style.display = on ? '' : 'none'; o.row = 0; } if (on) list.push({ o, d, x: (TV.x + 1) * vw / 2, y: (1 - TV.y) * vh / 2, key: d * (o.row === 0 ? 0.85 : 1) }); }
    list.sort((a, b) => a.key - b.key);
    for (const t of list) {
      const o = t.o; if (!o.tw || o.twOf !== o.tag.textContent) { o.tw = o.tag.offsetWidth; o.twOf = o.tag.textContent; }
      const w = o.tw || 40, h = 18, free = (row, pad) => !put.some((p) => Math.abs(p.x - t.x) < (p.w + w) / 2 + pad && Math.abs(p.y - (t.y - row * h)) < h + pad);
      const was = o.row || 0, held = now - o.rowAt < 0.35; let row = held && was < 0 ? -1 : held && free(was, 0) ? was : -1;   // a fresh change stays a moment unless it would overlap
      if (row < 0 && !(held && was < 0)) for (let r = 0; r < 3 && row < 0; r++) if (free(r, r === was ? 0 : 5)) row = r;
      if (row !== was) o.rowAt = now; o.row = row;
      if (row >= 0) put.push({ x: t.x, y: t.y - row * h, w });
      o.tag.style.transform = `translate(${t.x.toFixed(1)}px,${(t.y - Math.max(0, row) * h).toFixed(1)}px) translate(-50%,-100%)`; o.tag.style.opacity = row < 0 ? '0' : clamp(1.4 - t.d / 60, 0.25, 1).toFixed(2);
    }
  }

  /* ---------- heads-up display ---------- */
  const memo = new Map(), put = (id, v) => { if (memo.get(id) !== v) { memo.set(id, v); $(id).textContent = v; } }, sty = (id, k, v) => { const q = id + k; if (memo.get(q) !== v) { memo.set(q, v); $(id).style[k] = v; } }, cls = (id, v) => { const q = id + '.'; if (memo.get(q) !== v) { memo.set(q, v); $(id).className = v; } };
  const DOT = ['dot b', 'dot s', 'dot g'];
  function hudInit() { memo.clear(); $('pops').textContent = ''; $('msg').hidden = true; $('learn').hidden = G.mode !== 'learn'; $('clock').hidden = !G.dur && !(G.net && Net.rd && Net.rd.k === 'battle'); $('clock').className = 'num'; $('board').hidden = !(G.battle || G.net); $('board').textContent = ''; $('totL').textContent = X('Banked'); $('chain').className = ''; $('spdU').textContent = save.set.kmh ? 'km/h' : 'mph'; $('med').hidden = !(G.mode === 'run' || G.mode === 'daily'); $('goal2').hidden = G.mode !== 'run'; $('goal2').textContent = ''; for (const [i, t] of [['tGas', 'GAS'], ['tBrk', 'BRAKE'], ['tHb', 'HANDBRAKE']]) $(i).textContent = X(t); tip(); showTot = G.S.total; hudT = 0; if (G.race) raceHudInit(); }
  function tip() { const t = $('tip'), m = document.body.classList.contains('touch'); let s = ''; if (G.mode === 'free' && !save.st.runs) s = X('Drive as long as you like. Straighten up and your points turn into credits.'); if (G.mode === 'battle' && save.st.wins < 1) s = X('Three minutes. Most points in the bank wins.'); t.hidden = !s; t.textContent = s; if (s) setTimeout(() => { t.hidden = true; }, 6500); }
  let showTot = 0, hudT = 0, chainOff = 0; const goals = () => G.mode === 'daily' ? [G.o.goal] : W.def.goals;
  function hud(dt) {
    if (G.race) return raceHud(dt);
    const S = G.S, c = G.c, deg = Math.min(180, Math.abs(c.slip) / RAD), live = S.on || S.t > 0; showTot += (S.total - showTot) * Math.min(1, dt * 9); if (Math.abs(S.total - showTot) < 1) showTot = S.total; put('totN', F(showTot));
    if (live && (S.chain >= 1)) { chainOff = 0; if (memo.get('chain.') !== 'on') cls('chain', 'on'); put('chN', F(S.chain)); const m = '×' + (Math.floor(S.mult * 10) / 10).toFixed(1); if (memo.get('chM') !== m) { const big = Math.floor(S.mult) !== G.mI; G.mI = Math.floor(S.mult); put('chM', m); if (big) { const e = $('chM'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } } const k = S.on ? 1 : clamp(S.t / DR.SC.grace, 0, 1); $('chT').firstChild.style.transform = `scaleX(${k.toFixed(3)})`; put('chL', S.tan ? X('Tandem') : S.wall ? X('Wall ride') : S.links ? X(S.links === 1 ? '1 link' : '{n} links', { n: S.links }) : ''); }
    else if (chainOff > 0) { chainOff -= dt; if (chainOff <= 0) cls('chain', ''); } else if (memo.get('chain.') !== '') cls('chain', '');
    hudT -= dt; const kmh = Math.abs(c.v) * (save.set.kmh ? 3.6 : 2.237); if (hudT <= 0) { hudT = 0.07; put('spd', Math.round(kmh)); put('gear', c.rev ? 'R' : c.gear + 1); put('angN', Math.round(c.v > 3 ? deg : 0) + '°'); mapDots(); if (G.battle || G.net) board(); medals(); }
    dialSet(c, deg, S.on, dt);
    if (G.dur || G.net) { let s = G.net ? netClock() : Math.max(0, G.dur - Math.max(0, G.t)); if (s != null) { const q = Math.ceil(s); put('clock', Math.floor(q / 60) + ':' + String(q % 60).padStart(2, '0')); cls('clock', 'num' + (q <= 10 && G.phase === 'go' ? ' low' : '')); if (q <= 5 && q > 0 && q !== G.tick && G.phase === 'go') { G.tick = q; Snd.count(); } } }
    if (G.c.v < 0.8 && G.phase === 'go' && INP.thr && !scr) { G.stuck = (G.stuck || 0) + dt; if (G.mode === 'learn' && G.stuck > 1.2) { G.stuck = 0; reset(); } else if (G.stuck > 2.2) { G.stuck = -8; toast(document.body.classList.contains('touch') ? X('Stuck? Tap the arrow at the top right.') : X('Stuck? Press {k}.', { k: KB.short('reset') }), 2600); } } else if (G.stuck > 0) G.stuck = 0;
  }
  function dialSet(c, deg, on, dt) {
    const a = clamp(c.v > 3 ? c.slip : 0, -PI / 2, PI / 2); G.na = lerp(G.na || 0, a, Math.min(1, dt * 14)); $('ndl').setAttribute('transform', `rotate(${(-G.na / RAD).toFixed(1)} 108 112)`); const ex = 108 - Math.sin(G.na) * 88, ey = 112 - Math.cos(G.na) * 88; $('arcA').setAttribute('d', Math.abs(G.na) < 0.02 ? '' : `M108 24A88 88 0 0 ${G.na > 0 ? 0 : 1} ${ex.toFixed(1)} ${ey.toFixed(1)}`); $('arcA').setAttribute('stroke', deg > 75 ? '#ff4a3d' : on ? '#ff5a1f' : '#f4f1ea'); const rv = clamp(c.rpm / c.sp.red, 0, 1); $('revs').firstChild.style.transform = `scaleX(${rv.toFixed(3)})`; cls('revs', rv > 0.93 ? 'red' : '');
  }
  function medals() { if (G.mode !== 'run' && G.mode !== 'daily') return; const g = goals(), n = g.findIndex((v) => G.S.total < v), i = n < 0 ? g.length : n, lo = i ? g[i - 1] : 0, hi = g[Math.min(i, g.length - 1)]; cls('medD', i === 0 ? 'dot' : G.mode === 'daily' ? 'dot g' : DOT[i - 1]); sty('medB', 'width', (i >= g.length ? 100 : clamp((G.S.total - lo) / (hi - lo), 0, 1) * 100).toFixed(1) + '%'); put('medT', i >= g.length ? X(G.mode === 'daily' ? 'Beaten!' : 'Gold!') : F(hi)); if (G.mode === 'run') { const b = save.best[G.place].g, d = W.def; put('goal2', !b[4] && G.S.clipN < d.clips ? X('Posts {a}/{b}', { a: G.S.clipN, b: d.clips }) : ''); } if (G.md != null && i > G.md) { Snd.medal(); pop(X(G.mode === 'daily' ? 'Daily target beaten' : ['Bronze', 'Silver', 'Gold'][i - 1]), 'wall'); } G.md = i; }
  function pop(t, k) { const b = el('b', k, t), p = $('pops'); if (G && G.race) { if (!$('msg').hidden || !$('rWrong').hidden || !$('rStuck').hidden) return; p.textContent = ''; } p.prepend(b); while (p.children.length > 3) p.lastChild.remove(); setTimeout(() => b.remove(), 1250); }
  function bigMsg(t, s) { if (G && G.race) $('pops').textContent = ''; const m = $('msg'); m.textContent = t; m.hidden = false; m.classList.remove('in'); void m.offsetWidth; m.classList.add('in'); clearTimeout(bigMsg.t); bigMsg.t = setTimeout(() => { m.hidden = true; }, (s || 0.95) * 1000); }
  function end3(c, n, l) { cls('chain', 'on ' + c); put('chN', n); put('chL', l); chainOff = 1.3; }
  function hudEvents() {
    const S = G.S; for (const e of S.ev) {
      if (e.k === 'link') Snd.link(e.n); else if (e.k === 'clip') { pop(X('Post +{n}', { n: F(e.n) }), 'clip'); Snd.clip(); W.clipHit(e.x.i); } else if (e.k === 'wall') { pop(X('Wall ride +{n}', { n: F(e.n) }), 'wall'); Snd.wall(); } else if (e.k === 'tandem') { pop(X('Tandem +{n}', { n: F(e.n) }), 'tandem'); Snd.wall(); } else if (e.k === 'tap') pop(X('Tapped the wall'), 'tap');
      else if (e.k === 'bank') { Snd.bank(e.n); end3('banked', '+' + F(e.n), X(e.n > 20000 ? 'Unreal' : e.n > 9000 ? 'Beautiful' : e.n > 3500 ? 'Clean' : 'Banked')); const t = $('totN'); t.classList.remove('up'); void t.offsetWidth; t.classList.add('up'); if (G.mode === 'free' || G.net && Net.rd && Net.rd.k === 'free') { const n = Math.floor(e.n / 25); if (n) earn(n); } if (G.mode !== 'learn') stat('max', 'chain', e.n); if (G.ls) G.ls.bank = Math.max(G.ls.bank || 0, e.n); }
      else if (e.k === 'lose') { Snd.lose(); end3('lost', '−' + F(e.n), X(e.why === 'crash' ? 'Crashed: chain lost' : e.why === 'spin' ? 'Spun out: chain lost' : 'Chain dropped')); }
      if (G.ls && e.k === 'link') G.ls.link = 1; if (G.ls && e.k === 'clip') G.ls.clip = 1;
    } S.ev.length = 0;
  }
  function board() { const L = [{ n: myName(), p: G.S.total, me: true, c: G.look.paint }]; for (const o of G.cars.values()) L.push({ n: o.n, p: o.pts || 0, c: o.paint }); if (!G.net || Net.rd && Net.rd.k === 'battle') L.sort((a, b) => b.p - a.p); const key = L.map((l) => l.n + l.p + l.c).join(); if (key === G.bk) return; G.bk = key; const b = $('board'), free = G.net && Net.rd && Net.rd.k !== 'battle'; while (b.children.length > L.length) b.lastChild.remove(); L.forEach((l, i) => { let li = b.children[i]; if (!li) { li = el('li'); li.append(el('i', 'c'), el('span', 'n'), el('span', 'p')); b.append(li); } li.className = l.me ? 'me' : ''; li.children[0].style.background = l.c; li.children[1].textContent = l.n; li.children[2].textContent = F(l.p); }); G.rank = L.findIndex((l) => l.me) + 1; }

  /* ---------- the end of a drive ---------- */
  function finish() { DR.bank(G.S); hudEvents(); G.phase = 'end'; G.endT = 0; bigMsg(X('Time!'), 1.4); Snd.count(true); }
  function results() {
    const S = G.S, p = S.total, m = G.mode; let cr = Math.floor(p / 15), title = '', gl = [], best = false; save.st.runs++; stat('add', 'runs', 1);
    if (m === 'run') { const b = save.best[G.place], d = W.def, hit = [p >= d.goals[0], p >= d.goals[1], p >= d.goals[2], S.best >= d.chain, S.clipN >= d.clips], nm = [X('Bronze: {n}', { n: F(d.goals[0]) }), X('Silver: {n}', { n: F(d.goals[1]) }), X('Gold: {n}', { n: F(d.goals[2]) }), X('One chain of {n}', { n: F(d.chain) }), X('{n} posts in a run', { n: d.clips })]; hit.forEach((h, i) => { const w = i < 3 ? MEDAL[i] : EXTRA; if (h && !b.g[i]) { b.g[i] = 1; cr += w; gl.push([nm[i], '+' + F(w), 1]); } else gl.push([nm[i], '', b.g[i]]); }); best = p > b.p; b.p = Math.max(b.p, p); b.c = Math.max(b.c, S.best); b.k = Math.max(b.k, S.clipN); title = X(best && p ? 'New best!' : W.def.n); stat('max', 'run-' + G.place, p); G.medal = p >= d.goals[2] ? 3 : p >= d.goals[1] ? 2 : p >= d.goals[0] ? 1 : 0; stat('max', 'golds', DR.PLACES.filter((q) => save.best[q.id].g[2]).length); }
    if (m === 'daily') { const D = save.daily, won = p >= G.o.goal; best = p > D.best; D.best = Math.max(D.best, p); title = X('Daily slide'); if (won && !D.done) { D.done = true; D.streak++; D.last = D.d; const w = 2500 + 500 * Math.min(5, D.streak - 1); cr += w; gl.push([X('Target beaten: {n}', { n: F(G.o.goal) }), '+' + F(w), 1]); if (D.streak > 1) gl.push([X('{n} days in a row', { n: D.streak }), '', 1]); stat('max', 'daily', D.streak); } else gl.push([X('Target: {n}', { n: F(G.o.goal) }), '', D.done]); G.medal = won ? 3 : 0; }
    let list = null; if (m === 'battle') { list = [{ n: myName(), p, me: true }]; for (const o of G.cars.values()) list.push({ n: o.n, p: Math.round(o.bot.at(BATTLE, {}).pts * (G.ease || EASY)) }); list.sort((a, b) => b.p - a.p); const r = list.findIndex((l) => l.me) + 1, w = [2000, 1200, 600][r - 1] || 0; cr += w; title = r === 1 ? X('You win!') : X('You came {n} of {m}', { n: r, m: list.length }); if (r === 1) { save.st.wins++; stat('add', 'botwins', 1); } G.medal = r === 1 ? 3 : 0; }
    earn(cr); showRes(title, p, cr, gl, list, S); if (G.medal) Snd.medal();
  }
  function showRes(title, p, cr, gl, list, S) {
    $('res').classList.remove('race'); $('resT').textContent = title; const N = $('resN'); let t0 = performance.now(); const up = (t) => { const k = calm ? 1 : clamp((t - t0) / 900, 0, 1); N.textContent = F(p * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(up); }; up(t0); const M = $('resM'); M.textContent = ''; M.hidden = !(G.mode === 'run' && G.medal); if (!M.hidden) M.append(el('i', DOT[G.medal - 1]), el('span', '', X(['Bronze', 'Silver', 'Gold'][G.medal - 1]))); $('resC').textContent = ''; $('resC').append(el('i', 'coin'), el('span', '', X('+{n} credits', { n: F(cr) })));
    const g = $('resG'); g.textContent = ''; g.hidden = !gl.length; for (const [t, w, y] of gl) { const li = el('li', y ? 'y' : ''); li.append(el('span', '', y ? '✓' : '·'), el('span', '', t)); if (w) { const q = el('b', '', w); li.append(q); } g.append(li); }
    const b = $('resB'); b.textContent = ''; b.hidden = !list; if (list) list.forEach((l, i) => { const li = el('li', l.me ? 'me' : ''); li.append(el('span', '', i + 1), el('span', 'n', l.n), el('span', '', F(l.p))); b.append(li); });
    const s = $('resS'); s.textContent = ''; for (const [t, v] of [[X('Best chain'), F(S.best)], [X('Longest slide'), X('{n} s', { n: S.longest.toFixed(1) })], [X('Posts'), S.clipN], [X('Lost to spins and walls'), F(S.lost)]]) s.append(el('span', '', t), el('b', '', v)); resBtns(G.net ? 'net' : 'drift'); show('res');
  }

  /* ---------- the lesson ---------- */
  const kk = (a) => document.body.classList.contains('touch') ? null : a;
  const LES = [
    { h: 'Get moving', k: 'Hold {gas}. Reach 45 km/h.', t: 'The car speeds up by itself. Steer with your left thumb.', f: (l, c) => c.v / 12.5 },
    { h: 'Kick the tail out', k: 'Turn in with {left} or {right}, tap {hb}, and stay on the gas.', t: 'Push the wheel to one side, tap HANDBRAKE, then let it go.', f: (l, c, dt) => { if (Math.abs(c.slip) > 0.30 && c.v > 6) l.a = (l.a || 0) + dt; return (l.a || 0) / 0.6; } },
    { h: 'Hold it', k: 'Start another slide. Keep the gas down and let go of the steering: the car holds the angle. Two seconds in one go.', t: 'Start another slide, then let the wheel go back to the middle: the car holds the angle. Two seconds in one go.', f: (l, c, dt) => { l.a = Math.abs(c.slip) > 0.21 && c.v > 6 ? (l.a || 0) + dt : Math.max(0, (l.a || 0) - dt * 3); return l.a / 2; } },
    { h: 'Swap sides', k: 'While you slide, hold the steering the other way. The car swings across: that is a link, and it raises your multiplier.', t: 'While you slide, push the wheel the other way. The car swings across: that is a link, and it raises your multiplier.', f: (l) => l.link ? 1 : 0 },
    { h: 'Bank it', k: 'The points at the top are not yours yet. Slide, then let go of {gas}: the car straightens up, and a moment later they are banked. Bank 300.', t: 'The points at the top are not yours yet. Slide, then hold BRAKE for a moment: the car straightens up, and the points are banked. Bank 300.', f: (l) => (l.bank || 0) / 300 },
    { h: 'Hit a post', k: 'The orange posts mark the inside of each bend. Slide past one with your nose close to it.', t: 'The orange posts mark the inside of each bend. Slide past one with your nose close to it.', f: (l) => l.clip ? 1 : 0 }
  ];
  function lesson(i) { const L = LES[i]; G.ls = { i, p: 0 }; $('lsX').textContent = X('Skip the lesson'); $('lsS').textContent = X('Step {a} of {b}', { a: i + 1, b: LES.length }); $('lsH').textContent = X(L.h); lessonText(); $('lsB').style.width = '0'; }
  function lessonText() { const L = LES[G.ls.i], p = $('lsP'), tch = document.body.classList.contains('touch'); G.ls.tch = tch; p.textContent = ''; if (tch) p.textContent = X(G.ls.i === 0 && !save.set.gas ? 'Hold GAS. Steer with your left thumb.' : L.t); else X(L.k).split(/(\{\w+\})/).forEach((s) => { const m = /^\{(\w+)\}$/.exec(s); p.append(m ? el('kbd', '', KB.short(m[1])) : s); }); }
  function lessonTick(dt) { const l = G.ls; if (!l) return; if (l.tch !== document.body.classList.contains('touch')) lessonText(); if (l.done) { l.done -= dt; if (l.done <= 0) { if (l.i + 1 < LES.length) lesson(l.i + 1); else { const first = !save.learned; save.learned = true; store(); if (first) earn(1500); Snd.medal(); menu('home'); dlgDone(first); } } return; } const v = clamp(LES[l.i].f(l, G.c, dt) || 0, 0, 1); l.p = Math.max(l.i === 2 ? 0 : l.p, v); $('lsB').style.width = (l.p * 100).toFixed(0) + '%'; if (l.p >= 1) { l.done = 0.9; Snd.buy(); pop(X(['That’s it', 'Sideways!', 'Lovely', 'Linked!', 'In the bank', 'Perfect'][l.i]), 'wall'); } }
  function dlgDone(first) { toast(first ? X('You can drift. 1,500 credits to get you started.') : X('Lesson done.'), 4200); }

  /* ---------- online: every client works out the same round from the host's message ---------- */
  const myName = () => Net.cleanName(save.name) || X('You'); let copied = 0;
  Net.node = () => { const c = G && G.net ? G.c : null, r = (v, k) => Math.round((v || 0) * k) / k, ps = CarLook.PAINTS.indexOf(mine().look.paint), o = { n: Net.cleanName(save.name) || 'Driver', c: Math.max(0, ps), x: c ? r(c.x, 100) : 0, y: c ? r(c.y, 100) : 0, z: c ? r(c.z, 100) : 0, h: c ? r(c.h, 1000) : 0, vx: c ? r(c.vx, 100) : 0, vz: c ? r(c.vz, 100) : 0, w: c && c.v > 2 ? r(clamp((c.ayW || 0) / Math.max(4, c.v), -3, 3), 1000) : 0, st: c ? r(c.st, 100) : 0, s: c ? r(clamp(c.slideR, 0, 4), 10) : 0, p: G && G.net ? G.S.total : 0, ch: G && G.net ? Math.round(G.S.chain) : 0, ml: G && G.net ? r(G.S.mult, 10) : 1, r: (G && G.net && G.rid) || '', ts: Math.round(Net.now()), j: Net.j, cr: save.car, lk: mine().look }; if (Net.rd && Net.host) o.rd = Net.rd; return o; };
  const PL = DR.PLACES.map((p) => p.id), newRound = (k, p, wait) => ({ id: Math.round(Net.now()).toString(36) + Math.floor(Math.random() * 1296).toString(36), k, p, t0: Math.round(Net.now() + (wait == null ? WARM : wait) * 1000) });
  async function online(kind, code) {
    if (busy || online.busy) return; online.busy = true; const nm = Net.cleanName($('name').value); save.name = nm || 'Driver' + (10 + Math.floor(Math.random() * 90)); $('name').value = save.name; store(); try { localStorage.setItem('drift:name', save.name); } catch (e) { } note('Finding a room…'); for (const i of ['nBattle', 'nFree', 'nRoomB', 'nRoomF']) $(i).disabled = true;
    try { if (code == null) await Net.quick(kind); else await Net.join(code); const h = Net.people().find((p) => !p.me && p.rd); Net.rd = h ? h.rd : newRound(kind, kind === 'battle' ? PL[Math.floor(Math.random() * 6)] : save.lastPlace || 'lot'); Net.dirty = true; note(''); try { history.replaceState(null, '', '#' + Net.room); } catch (e) { } await netDrive(); }
    catch (e) { Net.leave(); note(X(e && e.message || 'Something went wrong.'), true); } finally { online.busy = false; for (const i of ['nBattle', 'nFree', 'nRoomB', 'nRoomF']) $(i).disabled = false; }
  }
  const note = (t, bad) => { const m = $('netMsg'); m.textContent = t; m.classList.toggle('err', !!bad); };
  async function netDrive() { const rd = Net.rd; await drive('net', rd.p, {}); if (!G) return; G.rid = rd.id; G.np = ''; G.joinAt = Net.now(); }
  const netClock = () => { const r = Net.rd; if (!r || r.k !== 'battle') return null; const t = (Net.now() - r.t0) / 1000; return t < 0 ? -t : t < BATTLE ? BATTLE - t : Math.max(0, BATTLE + SHOWN - t); };
  // a battle is over once its results have been up; whose round comes next
  const overBy = (r) => r.k === 'battle' && Net.now() - r.t0 > (BATTLE + SHOWN) * 1000;
  // the next battle, from the host: one that somebody here is already in (this page lost its signal and they went on), else a new one
  function nextRound(ppl) { const o = ppl.find((p) => !p.me && p.rd && p.rd.k === 'battle' && !overBy(p.rd)); if (!o && Net.lost) return false; Net.rd = o ? o.rd : newRound('battle', PL[(PL.indexOf(Net.rd.p) + 1) % 6]); Net.dirty = true; return true; }
  // the host is in another round than this page, and it isn't one that is over while this one still runs
  const moved = (host) => !host.me && host.rd && host.rd.id !== Net.rd.id && !(overBy(host.rd) && !overBy(Net.rd));
  // a hidden tab draws nothing, so its loop stands still: the others still need their next battle, and it has to know which one
  // they are in, or it would begin another when the host leaves and it is next in line
  Net.hid = () => { if (busy || !G || !G.net || !Net.rd) return; const ppl = Net.people(), host = ppl[0]; if (moved(host)) Net.rd = host.rd; else if (host.me && overBy(Net.rd)) nextRound(ppl); };
  function netRound() {
    if (busy) return; const ppl = Net.people(), host = ppl[0]; if (!Net.refs) { menu('home'); return toast(X('You left the room.')); }
    if (G.rid !== Net.rd.id) return swapRound();
    if (moved(host)) { Net.rd = host.rd; Net.dirty = true; return swapRound(); }
    const r = Net.rd, t = (Net.now() - r.t0) / 1000; if (r.k !== 'battle') { if (G.np !== 'free') { G.np = 'free'; $('clock').hidden = true; } return; }
    if (host.me && overBy(r) && nextRound(ppl)) return swapRound();
    const ph = t < -3.2 ? 'warm' : t < 0 ? 'count' : t < BATTLE ? 'go' : 'over';
    if (ph !== G.np) { const was = G.np; G.np = ph; $('clock').hidden = false; if (ph === 'warm') { G.phase = 'go'; pop(X('Warm up: the battle starts soon'), 'wall'); }
      if (ph === 'count') { DR.bank(G.S); G.S = DR.newScore(); G.phase = 'count'; G.t = t; G.said = 0; const slot = ppl.findIndex((p) => p.me); fade(); grid(Math.max(0, slot)); snapCam(); marks.clear(); fill(ppl.length); }
      if (ph === 'go') { fill(ppl.length); if (was !== 'count') { G.S = DR.newScore(); G.late = t; } begin(); G.t = t; }
      if (ph === 'over') { if (was === 'go') { finish(); G.shown = true; const g = G, all = new Map(Net.others); G.due = () => { g.due = null; if (g === G) netOver(r.id, all); }; setTimeout(() => { if (g.due) g.due(); }, 1600); } else { G.phase = 'end'; G.endT = 0; G.shown = true; } } }
    if (ph === 'count') G.t = t - 0; if ((ph === 'count' || ph === 'go') && ppl.length !== G.hum) fill(ppl.length);
  }
  function fill(h) { G.hum = h; const from = Math.max(0, h - 1), to = GRID - 1; for (let k = 0; k < 8; k++) if (k < from || k >= to) drop('bot' + k); if (from < to) addBots(Net.rd.id, from, to, BATTLE); }
  async function swapRound() { if (scr === 'res') hideAll(); const r = Net.rd; await netDrive(); if (G && Net.rd !== r) swapRound(); }
  // The result waits 1.6 seconds for the others' last points. all: who was here at the end, so that somebody who is gone by then still counts.
  // Leaving or closing the page before it is up brings it forward (G.due).
  addEventListener('pagehide', () => { if (G && G.due) G.due(); });
  function netOver(id, all) {
    if (!G || !G.net || G.rid !== id) return; const L = [{ n: myName(), p: G.S.total, me: true }]; for (const v of new Map([...all, ...Net.others]).values()) if (v.r === id && Net.fresh(v)) L.push({ n: v.n, p: v.p, u: v.id }); for (const o of G.cars.values()) if (o.bot) L.push({ n: o.n, p: Math.round(o.bot.at(BATTLE, {}).pts * EASY), bot: 1 }); L.sort((a, b) => b.p - a.p); const r = L.findIndex((l) => l.me), real = L.filter((l) => l.u), beat = real.filter((l) => l.p < G.S.total).length, cr = Math.floor(G.S.total / 15) + ([2000, 1200, 600][r] || 0) + beat * 500; save.st.runs++; if (r === 0) { save.st.wins++; if (real.length) stat('add', 'wins', 1); } G.medal = r === 0 ? 3 : 0; earn(cr);
    if (real.length && (G.late || 0) < BATTLE * 0.4) { try { !UNL && window.BackRoomElo && BackRoomElo.report({ id: 'df' + id, won: r === 0, opp: L.filter((l) => !l.me).map((l) => ({ ...(l.u ? { u: l.u } : { bot: 1 }), s: G.S.total > l.p ? 1 : G.S.total === l.p ? 0.5 : 0 })) }); } catch (e) { } }
    showRes(r === 0 ? X('You win!') : X('You came {n} of {m}', { n: r + 1, m: L.length }), G.S.total, cr, [[X('Next place in a few seconds'), '', 0]], L, G.S); if (r === 0) Snd.medal();
  }

  /* ---------- menus ---------- */
  let scr = 'load', free = null, back = [];
  const SC = ['home', 'pick', 'gar', 'net', 'pause', 'res', 'set', 'how']; const hideAll = () => { for (const s of SC) $(s).hidden = true; scr = null; keys.clear(); lift(); };
  function show(id, keep) { if (!keep) for (const s of SC) $(s).hidden = s !== id; else $(id).hidden = false; scr = id; free = null; keys.clear(); lift(); $('homeBtn').hidden = !!G || id === 'home'; $('back').hidden = !!G || id !== 'home'; document.body.classList.toggle('inmenu', !G); document.body.classList.toggle('dlgon', id === 'set' || id === 'how'); const f = $(id).querySelector('.cta:not([hidden]),.big.go,.pl,button'); if (f && !document.body.classList.contains('touch')) f.focus({ preventScroll: true }); if (id === 'gar') garage(); if (id === 'home') home(); if (id === 'pick') places(); }
  function menu(id) { const was = G && G.net; stop(); if (was || Net.room) { Net.leave(); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } } if (!GAR) GAR = new Garage(R, Q); GAR.show(save.car, mine().look); gar.prev = null; show(id); }
  function esc() { if (KB.busy()) return; if (scr === 'set' || scr === 'how') return closeTop(); if (G) { if (scr === 'pause') return resume(); if (!scr) pause(); return; } if (scr && scr !== 'home') { menu('home'); Snd.ui(); } }
  function closeTop() { const b = back.pop(); if (b) show(b); else { hideAll(); } Snd.ui(); }
  const over = (id) => { back.push(scr); show(id); Snd.ui(); };
  function pause() { if (!G || G.phase === 'end') return; $('pauseT').textContent = X(G.net ? 'In the room' : 'Paused'); const cup = G.o && G.o.cup; $('pAgain').hidden = G.net || G.mode === 'learn' || !!cup; $('pQuit').textContent = cup ? 'Leave the cup' : 'Leave'; $('roomRow').hidden = !G.net; if (G.net) { $('roomN').textContent = Net.room; const h = Net.host; $('hostRow').hidden = !h; if (h) hostPlaces(); } else $('hostRow').hidden = true; show('pause'); Snd.quiet(); }
  function hostPlaces() { const b = $('hostPl'); b.textContent = ''; for (const p of DR.PLACES) { const q = el('button', '', X(p.n)); q.type = 'button'; q.setAttribute('aria-pressed', Net.rd.p === p.id); q.onclick = () => { Net.rd = newRound(Net.rd.k, p.id); Net.dirty = true; hideAll(); swapRound(); }; b.append(q); } }
  function resume() { hideAll(); last = performance.now(); cv.focus({ preventScroll: true }); }
  function freeBox() { if (free) return free; const p = scr === 'home' ? $('homeP') : scr === 'gar' ? $('garP') : null, tall = vw / vh < 1; if (!p) return (free = { x: 0, y: 0, w: 1, h: 1 }); const b = p.getBoundingClientRect(); return (free = tall ? { x: 0, y: 0.08, w: 1, h: Math.max(0.2, b.top / vh - 0.08) } : scr === 'home' ? { x: b.right / vw, y: 0, w: 1 - b.right / vw, h: 1 } : { x: 0, y: 0, w: b.left / vw, h: 1 }); }
  function home() { credits(); $('mLearn').hidden = save.learned; $('mDrive').classList.toggle('go', save.learned); const d = daily(); $('dailyS').textContent = X(d.p.n) + ', ' + d.c.n; $('dailyT').hidden = !save.daily.done && !save.daily.streak; $('dailyT').textContent = save.daily.done ? X('Done') : X('{n} in a row', { n: save.daily.streak }); $('hcN').textContent = DR.carOf(save.car).n; $('hcS').textContent = X('Your car'); }
  let mode = 'race'; const NOTE = { race: 'A grid, five rivals and three laps or more. Slide to fill your boost, then spend it to get past.', cup: 'A few races against the same five rivals. Each race scores 10, 7, 5, 3, 2 or 1, and the top three at the end win credits.', run: 'Two minutes against the clock. Medals and side goals pay credits the first time you reach them.', free: 'No clock. Every chain you bank turns into credits, and two locals are out for tandems.', battle: 'Three minutes against five bots. Most points in the bank wins.' };
  function places() { for (const b of $('modeSeg').children) b.setAttribute('aria-pressed', b.dataset.v === mode); $('modeNote').textContent = NOTE[mode]; const racing = mode === 'race', cups = mode === 'cup', lv = $('lvSeg'); $('lvRow').hidden = !racing && !cups; if (racing || cups) { for (const b of lv.children) b.setAttribute('aria-pressed', b.dataset.v === save.race.lv); $('lvNote').textContent = X(DR.RACE.levels.find((l) => l.id === save.race.lv).about); } const P = $('places'); P.textContent = ''; P.classList.toggle('cups', cups); if (cups) return cupCards(P); for (const p of DR.PLACES) { const b = el('button', 'pl'), B = save.best[p.id]; b.type = 'button'; b.dataset.p = p.id; const im = el('div', 'im'); im.style.backgroundImage = `url(places/${p.id}.webp)`; const tx = el('div', 'tx'), g = el('div', 'g'); g.dataset.noi18n = ''; for (let i = 0; i < 3; i++) { const d = el('i', B.g[i] ? DOT[i] : 'dot'); d.title = X(['Bronze', 'Silver', 'Gold'][i]) + ' ' + F(p.goals[i]); g.append(d); } if (B.p) g.append(el('span', 'b', F(B.p))); else g.append(el('span', 'b tk', F(p.goals[0]))); if (racing) { const E = DR.raceOf(p.id), R = save.race.by[p.id]; g.textContent = ''; g.append(el('span', 'lp', X('{n} laps · {m}', { n: E.laps, m: save.set.kmh ? (E.len / 1000).toFixed(2) + ' km' : (E.len / 1609.34).toFixed(2) + ' mi' }))); if (R && R.pos) { g.append(el('span', 'pos p' + R.pos, ORD(R.pos))); if (R.time) g.append(el('span', 'b', lapT(R.time))); } else g.append(el('span', 'b tk', X('Not raced'))); } tx.append(el('h3', '', p.n), el('p', '', p.tag), g); b.append(im, tx); b.onclick = () => { Snd.ui(); save.lastPlace = p.id; drive(mode, p.id); }; P.append(b); } }

  function cupCards(P) {
    for (const c of DR.CUPS) {
      const b = el('button', 'pl'), im = el('div', 'im cut'), tx = el('div', 'tx'), g = el('div', 'g'), win = el('span', 'b'); b.type = 'button'; b.dataset.c = c.id; g.dataset.noi18n = '';
      for (const p of c.at) { const s = el('i'); s.style.backgroundImage = `url(places/${p}.webp)`; im.append(s); } win.append(X('Win') + ' ', el('i', 'coin'), F(DR.cupPay(c.id, save.race.lv, 1))); g.append(el('span', 'lp', X('{n} races', { n: c.at.length })), win);
      const via = el('p', 'via', c.at.map((p) => X(DR.placeOf(p).n)).join(' · ')); via.dataset.noi18n = ''; tx.append(el('h3', '', c.n), el('p', '', c.d), via, g); b.append(im, tx); b.onclick = () => { Snd.ui(); cupStart(c.id, save.race.lv); }; P.append(b);
    }
  }

  /* ---------- the garage ---------- */
  const gar = { tab: 'cars', prev: null, wheel: false }, bit = (k, i) => k + ':' + i;
  // Looks with a price are on sale to everyone, for credits that only come from play. false hides them again: your own and the free ones still show, and an owner sees them all.
  const LOOKS_OPEN = true, looksShown = () => LOOKS_OPEN || !!(window.BackRoomCaptains && BackRoomCaptains.captain());
  const has = (k, i) => i === 0 || !!save.bits[bit(k, i)], coin = (n) => { const s = el('span', 'pr'); s.dataset.noi18n = ''; s.append(el('i', 'coin'), document.createTextNode(F(n))); return s; };
  function buy(n) { if (save.cr < n) { Snd.no(); toast(X('You need {n} more credits.', { n: F(n - save.cr) })); return false; } save.cr -= n; store(); credits(); Snd.buy(); return true; }
  function bars(id, up, nx) { const s = DR.spec(id, up, {}), t = nx && DR.spec(id, nx, {}), v = (q) => [smooth(60, 420, q.kw / (1000 * 1.70) * (1 + q.boost) / q.m * 1300) * 0.92 + 0.08, (q.muR / 1.30 - 0.95) / 0.5, (q.lock / RAD - 38) / 26, 1 - (q.m - 700) / 1150], a = v(s), b = t && v(t), g = el('div', 'bars'); ['Power', 'Grip', 'Angle', 'Lightness'].forEach((n, i) => { const e = el('i'); e.style.setProperty('--v', clamp(a[i], 0.04, 1) * 100 + '%'); if (b) e.style.setProperty('--n', clamp(b[i], 0.04, 1) * 100 + '%'); g.append(el('span', '', n), e); }); return g; }
  function garage(keep) {
    const B = $('garB'), top = keep ? B.scrollTop : 0, id = gar.prev && gar.prev.car || save.car, C = DR.carOf(id), own = save.own[id]; for (const t of $('garT').children) t.setAttribute('aria-selected', t.dataset.t === gar.tab); $('gnN').textContent = C.n; $('gnA').textContent = C.about; B.textContent = ''; gar.wheel = false; credits();
    if (gar.tab === 'cars') { B.append(bars(id, own ? own.up : {})); if (!own) { const b = el('button', 'buy'); b.style.cssText = 'width:100%;margin-bottom:10px'; b.append(el('span', '', 'Buy'), coin(C.price)); b.onclick = () => { if (buy(C.price)) { save.own[id] = { up: { eng: 0, tur: 0, tyr: 0, ang: 0, wgt: 0 }, tune: Object.assign({}, DR.TUNE0), look: CarLook.cleanLook(id) }; save.car = id; gar.prev = null; store(); stat('max', 'cars', Object.keys(save.own).length); GAR.show(id, mine().look, true); garage(true); } }; B.append(b); }
      for (const c of DR.CARS) { const b = el('button', 'car'); b.type = 'button'; b.setAttribute('aria-pressed', c.id === id); const pr = save.own[c.id] ? el('span', 'pr own', c.id === save.car ? 'Yours, in use' : 'Yours') : coin(c.price); const nm = el('b', '', c.n); nm.dataset.noi18n = ''; b.append(nm, pr); b.onclick = () => { Snd.ui(); if (save.own[c.id]) { save.car = c.id; gar.prev = null; store(); } else gar.prev = { car: c.id }; GAR.show(c.id, save.own[c.id] ? mine().look : null, true); garage(true); }; B.append(b); } }
    else if (!own) { gar.prev = null; GAR.show(save.car, mine().look); return garage(); }
    if (gar.tab === 'parts') { B.append(bars(id, own.up)); if (UNL) { const row = el('div', 'row'); for (const [t, v] of [['Fit every part', 4], ['Take them all off', 0]]) { const b = el('button', 'gh sm', t); b.type = 'button'; b.onclick = () => { for (const p of DR.PARTS) own.up[p.id] = v; store(); Snd.ui(); garage(true); }; row.append(b); } B.append(row); } for (const p of DR.PARTS) { const l = own.up[p.id], r = el('div', 'part'), d = el('div'), pp = el('div', 'pips'); for (let i = 0; i < 4; i++) pp.append(el('i', i < l ? 'y' : '')); d.append(el('b', '', p.n), el('p', '', p.about), pp); r.append(d); if (l < 4) { const n = DR.partPrice(id, p.id, l), b = el('button', 'buy'); b.type = 'button'; b.append(coin(n)); b.setAttribute('aria-label', X(p.n) + ' ' + F(n)); const nx = Object.assign({}, own.up, { [p.id]: l + 1 }); b.onpointerenter = b.onfocus = () => B.firstChild.replaceWith(bars(id, own.up, nx)); b.onpointerleave = b.onblur = () => B.firstChild.replaceWith(bars(id, own.up)); b.onclick = () => { if (buy(n)) { own.up[p.id]++; store(); garage(true); } }; r.append(b); } else r.append(el('b', '', 'Full')); B.append(r); } }
    if (gar.tab === 'tune') { const sl = (t, sub, k, lo, hi, o, f, look) => { const w = el('div', 'sl'), l = el('label'), v = el('span', '', f(o[k])); v.dataset.noi18n = ''; l.append(el('span', '', t), v); const i = el('input'); i.type = 'range'; i.min = lo; i.max = hi; i.step = (hi - lo) / 20; i.value = o[k]; i.setAttribute('aria-label', t); i.oninput = () => { o[k] = +i.value; v.textContent = f(o[k]); store(); if (look) GAR.show(id, own.look); }; w.append(l, i, el('p', '', sub)); B.append(w); }, pc = (v) => Math.round(v * 100) + '%';
      sl('Steering angle', 'More holds bigger slides. Less makes the car calmer.', 'lock', 0.6, 1, own.tune, (v) => Math.round(DR.spec(id, own.up, { lock: v }).lock / RAD) + '°'); sl('Power', 'Turn it down if the back keeps getting away from you.', 'power', 0.5, 1, own.tune, pc); sl('Grip balance', 'Left: the back holds on. Right: it lets go sooner.', 'bias', -1, 1, own.tune, (v) => Math.abs(v) < 0.04 ? X('Even') : X(v < 0 ? 'Rear +{n}' : 'Loose +{n}', { n: Math.round(Math.abs(v) * 10) })); sl('Ride height', 'Looks only.', 'low', 0, 1, own.look, (v) => '−' + Math.round(v * 6.5) + ' cm', 1); sl('Camber', 'Looks only.', 'camber', 0, 1, own.look, (v) => Math.round(3 + v * 6) + '°', 1); const r = el('button', 'gh sm', 'Back to standard'); r.type = 'button'; r.onclick = () => { own.tune = Object.assign({}, DR.TUNE0); store(); Snd.ui(); garage(true); }; B.append(r); }
    if (gar.tab === 'look') { const pv = Object.assign({}, own.look, gar.prev && gar.prev.set), look = own.look, set = (k, v) => { look[k] = v; gar.prev = null; store(); Snd.ui(); GAR.show(id, look); garage(true); };
      const sw = (t, k, L) => { B.append(el('p', 'sec', t)); const g = el('div', 'sw'); for (const c of L) { const b = el('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-pressed', pv[k] === c); b.setAttribute('aria-label', X(t) + ' ' + c); b.onclick = () => set(k, c); g.append(b); } B.append(g); }, op = (t, k, L) => { const see = (i) => has(k, i) || looksShown(); if (!L.some((_, i) => i && see(i))) return; B.append(el('p', 'sec', t)); const g = el('div', 'opt'); L.forEach((q, i) => { if (!see(i)) return; const b = el('button'); b.type = 'button'; b.append(el('span', '', q[1])); if (!has(k, i)) b.append(coin(q[2])); b.setAttribute('aria-pressed', pv[k] === i); b.onclick = () => { if (has(k, i)) return set(k, i); if (gar.prev && gar.prev.set && gar.prev.set[k] === i) { if (buy(q[2])) { save.bits[bit(k, i)] = 1; set(k, i); } return; } gar.prev = { set: { [k]: i } }; Snd.ui(); GAR.show(id, Object.assign({}, look, gar.prev.set)); garage(true); toast(X('Tap it again to buy it for {n}.', { n: F(q[2]) }), 2200); }; g.append(b); }); B.append(g); };
      sw('Paint', 'paint', CarLook.PAINTS); op('Stripes', 'style', CarLook.STYLES); if (pv.style) sw('Second colour', 'two', ['#f4f4f2', '#15171c', '#ff5a1f', '#f2c230', '#35d6a4', '#2b6fd6', '#ef6aa0', '#c8102e']); op('Body kit', 'kit', CarLook.KITS); op('Wheels', 'rim', CarLook.RIMS); sw('Wheel colour', 'rimc', CarLook.RIMC); op('Smoke', 'smoke', CarLook.SMOKES.map((s) => [s[0], s[1], s[2]])); }
    B.scrollTop = top;
  }
  document.addEventListener('backroom:captain', () => { if (!G && gar.tab === 'look' && !$('gar').hidden) garage(true); });
  function canvasOn() { const cv = $('cv'); let x = 0, on = null; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (cv.isConnected) toast(X('The graphics stopped. Reload the page to carry on.'), 1e6); }); cv.addEventListener('pointerdown', (e) => { if (!G && GAR) { on = e.pointerId; x = e.clientX; GAR.drag = true; try { cv.setPointerCapture(on); } catch (q) { } } }); cv.addEventListener('pointermove', (e) => { if (e.pointerId === on && GAR) { const d = e.clientX - x; x = e.clientX; GAR.a += d * 0.009; GAR.v = clamp(d * 0.3, -3, 3); } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, () => { on = null; if (GAR) GAR.drag = false; }); }
  canvasOn();

  /* ---------- settings ---------- */
  function segs() { const S = save.set; for (const [id, v] of [['sCam', S.cam], ['sKmh', S.kmh], ['sQ', Q]]) for (const b of $(id).children) b.setAttribute('aria-pressed', +b.dataset.v === +v); $('sHelp').value = Math.round(S.help * 100); $('sHelpV').textContent = Math.round(S.help * 100) + '%'; $('sVol').value = S.mute ? 0 : Math.round(S.vol * 100); $('sVolV').textContent = $('sVol').value + '%'; $('sGas').checked = !!S.gas; }
  function setMute(m) { save.set.mute = m; store(); Snd.set(save.set.vol, m); segs(); toast(X(m ? 'Sound off' : 'Sound on'), 900); }
  $('sHelp').oninput = () => { save.set.help = $('sHelp').value / 100; store(); segs(); }; $('sVol').oninput = () => { save.set.vol = $('sVol').value / 100; save.set.mute = save.set.vol === 0; store(); Snd.set(save.set.vol, save.set.mute); segs(); };
  $('sGas').onchange = () => { save.set.gas = $('sGas').checked; store(); document.body.classList.toggle('autogas', save.set.gas); }; const segOn = (id, f) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { f(b.dataset.v); Snd.ui(); } });
  $('sUnlR').hidden = !window.DRIFT_PREVIEW; $('sUnl').checked = UNL; $('sUnl').onchange = () => setUnlock($('sUnl').checked);
  segOn('sCam', (v) => setCam(+v)); segOn('sKmh', (v) => { save.set.kmh = +v; store(); segs(); if (G) $('spdU').textContent = +v ? 'km/h' : 'mph'; }); segOn('sQ', (v) => { save.set.q = +v; store(); if (+v !== Q) { Q = +v; lo = 1; segs(); relight(); } }); segOn('lvSeg', (v) => { save.race.lv = v; store(); places(); }); segOn('modeSeg', (v) => { mode = v; places(); });

  let tt = 0; function toast(t, ms) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => { e.hidden = true; }, ms || 2600); }
  const on = (id, f) => { $(id).addEventListener('click', f); }, ui = (f) => () => { Snd.start(); Snd.ui(); f(); };
  on('mLearn', ui(() => drive('learn', 'lot'))); on('mDrive', ui(() => show('pick'))); on('mDaily', ui(() => { const d = daily(); store(); drive('daily', d.p.id, { car: d.c.id, up: d.up, look: { kit: 3, style: 1, rim: 2 }, goal: d.goal }); })); on('mGar', ui(() => show('gar'))); on('mNet', ui(() => { $('name').value = save.name; note(''); $('nRoomB').textContent = 'Battle room'; $('nRoomF').hidden = false; show('net'); })); on('homeBtn', ui(() => menu('home')));
  on('nBattle', () => online('battle')); on('nFree', () => online('free')); const code = () => { const c = Net.cleanRoom($('room').value) || ['apex', 'smoke', 'kerb', 'boost', 'slick', 'sway'][Math.floor(Math.random() * 6)] + '-' + (100 + Math.floor(Math.random() * 900)); $('room').value = c; return c; }; on('nRoomB', () => online('battle', code())); on('nRoomF', () => online('free', code()));
  on('copyBtn', () => { const u = location.origin + '/#' + Net.room, ok = () => toast(X('Invite link copied')); if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, () => toast(u, 6000)); else toast(u, 6000); });
  on('pauseBtn', () => pause()); on('pGo', ui(resume)); on('pAgain', ui(() => again())); on('pSet', () => { segs(); over('set'); }); on('pHow', () => over('how')); on('pQuit', ui(() => menu('home'))); on('setBtn', () => { segs(); over('set'); }); on('setX', closeTop); on('setH', () => over('how')); on('setK', () => KB.open()); on('howX', closeTop); on('lsX', () => { save.learned = true; store(); menu('home'); });
  const again = () => { const g = G; drive(g.mode, g.place, g.o); }; on('rAgain', ui(again)); on('rCup', ui(cupNext)); on('rPick', ui(() => menu('pick'))); on('rGar', ui(() => menu('gar'))); on('rNext', ui(nextPlace)); on('rMenu', ui(() => menu('home')));
  $('garT').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { gar.tab = b.dataset.t; if (gar.prev) { gar.prev = null; GAR.show(save.car, mine().look); } Snd.ui(); garage(); } });
  document.addEventListener('backroom:lang', () => { if (scr === 'home') home(); if (scr === 'pick') places(); if (scr === 'gar') garage(true); if (G) { hudInit(); if (G.ls) lesson(G.ls.i); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.net && !scr) pause(); last = performance.now(); });

  /* ---------- go ---------- */
  document.body.classList.toggle('autogas', !!save.set.gas); Snd.set(save.set.vol, save.set.mute); size(); segs(); credits(); menu('home'); $('load').hidden = true; last = performance.now(); requestAnimationFrame(loop);
  { const h = /^#(df-[a-z0-9-]+)$/i.exec(location.hash); if (h) { show('net'); $('name').value = save.name; $('room').value = Net.cleanRoom(h[1]); note('You have an invite. Put your name in and join.'); const f = ui(() => online('battle', code())); $('nRoomB').textContent = 'Join the room'; $('nRoomF').hidden = true; } }
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.DBG = { get G() { return G; }, get W() { return W; }, get R() { return R; }, get lo() { return lo; }, get Q() { return Q; }, relight, cam, get save() { return save; }, store, drive, menu, show, finish: () => { G.t = G.dur; }, tick, full: () => { thin = 1; avg = real = 1 / 60; slow = 0; rest = 1e9; }, get smoke() { return smoke; }, INP, get GAR() { return GAR; } };
})();
