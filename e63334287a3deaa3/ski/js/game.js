/*
 * Powder Flip: the game. Steps the core 120 times a second, draws it, listens to keys, touch and pads, and runs the screens.
 * Saved in this browser as powderflip:v1 = { v: 1, best: { s, d, n, p }, runs, done: { <goal id>: 1 }, kit: { r, o, s }, told: { <hint>: 1 },
 * day: { <YYYYMMDD>: best score } (the last 10), set: { gfx, music, sfx, calm }, slow: steps down that Auto graphics has taken }.
 * powderflip:test holds the testers' switch while the game is a preview.
 */
(function () {
  'use strict';
  const $ = (q) => document.getElementById(q), T = window.THREE, PF = window.PF, A = PF.Audio, { clamp, lerp, smooth } = PF, PI = Math.PI, TEST = !!navigator.webdriver, Q = new URLSearchParams(location.search);
  const tr = (s, v) => window.BackRoomLang ? BackRoomLang.t(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m), num = (n) => window.BackRoomLang ? BackRoomLang.num(Math.round(n)) : String(Math.round(n)); // the game's own words go through tr(), names of tricks too
  const COARSE = matchMedia('(pointer: coarse)').matches, REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- the save ----------
  const KEY = 'powderflip:v1', S0 = { v: 1, slow: 0, best: { s: 0, d: 0, n: '', p: 0 }, runs: 0, done: {}, kit: { r: 0, o: 0, s: 0 }, told: {}, day: {}, set: { gfx: 'auto', music: 0.7, sfx: 0.9, calm: REDUCE } };
  const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, made = (s) => { const v = JSON.parse(JSON.stringify(S0)); try { const o = JSON.parse(s); if (o && o.v === 1) for (const k in S0) if (o[k] != null) v[k] = typeof S0[k] === 'object' ? Object.assign({}, S0[k], o[k]) : o[k]; } catch (e) {} return v; };
  let seen = saved(), save = made(seen);   // seen: the save as this page last read or wrote it
  // While the game is a preview, testers get "Unlock everything" in Settings (powderflip:test = { on, at, kit }): every skier, outfit and ski, and a start
  // in any part of the mountain. It plays on a copy of the save, so only settings are written back: no bests, goals, stats or daily scores.
  const PRE = window.SKI_PREVIEW === true, TK = 'powderflip:test'; let test = { on: false, at: 0, kit: null }, kept = null; if (PRE) try { Object.assign(test, JSON.parse(localStorage.getItem(TK)) || {}); } catch (e) {}
  const store = () => { try { if (kept) { kept.set = save.set; kept.slow = save.slow; test.kit = save.kit; localStorage.setItem(TK, JSON.stringify(test)); } const s = JSON.stringify(kept || save); localStorage.setItem(KEY, s); if (saved() === s) seen = s; } catch (e) {} };
  // another tab may have saved since: go on from that one, so only what this run adds is written over it
  const newest = () => { const s = saved(); if (s === seen) return; seen = s; if (kept) kept = made(s); else save = made(s); };
  const testing = (on) => { test.on = on; if (on && !kept) { kept = save; save = JSON.parse(JSON.stringify(save)); if (test.kit) save.kit = Object.assign({}, S0.kit, test.kit); } else if (!on && kept) { try { test.kit = save.kit; localStorage.setItem(TK, JSON.stringify(test)); } catch (e) {} kept.set = save.set; save = kept; kept = null; } store(); };
  if (PRE && test.on === true) testing(true);
  const stat = (f, k, v) => { if (kept) return; try { if (window.BackRoomStats) BackRoomStats[f](k, v); } catch (e) {} };

  // ---------- the renderer ----------
  const auto = () => { let q = COARSE || (navigator.hardwareConcurrency || 4) <= 4 ? 1 : 2; if (save.slow) q = Math.max(0, q - save.slow); return q; };
  let q = Q.has('gfx') && TEST ? +Q.get('gfx') : { low: 0, medium: 1, high: 2 }[save.set.gfx] == null ? auto() : { low: 0, medium: 1, high: 2 }[save.set.gfx];
  let R; try { R = new T.WebGLRenderer({ canvas: $('gl'), antialias: q === 1, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { $('nogl').hidden = false; $('load').hidden = true; return; }
  R.autoClear = true; R.setClearColor(0x33466f, 1); let res = 1; const dpr = () => Math.min(window.devicePixelRatio || 1, [COARSE ? 1.1 : 0.8, 1.25, 1.6][q]) * res; R.setPixelRatio(dpr()); R.outputEncoding = T.LinearEncoding;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, 0.25, 5200), U = PF.U; PF.makeTextures(Math.min(q > 1 ? 8 : q > 0 ? 4 : 1, R.capabilities.getMaxAnisotropy())); PF.setLight(0, 0, 0);
  PF.low = q < 1; let sky = PF.sky(q), peaks = PF.peaks(11, q), KIT = PF.World.kit(), post = q > 1 ? new PF.Post(R) : null; const shadow = new PF.Shadow(R, q > 1 ? 384 : 192), trail = new PF.Trail(scene, q > 0 ? 520 : 260), pow = new PF.Powder(scene, [220, 480, 900][q]), flakes = PF.flakes([240, 700, 1300][q]); KIT.mGold = KIT.mWood; scene.add(sky, peaks, flakes);
  const skier = new PF.Skier(scene, save.kit, q); let W = null, S = null, M = null, vw = 0, vh = 0;
  function size() { const w = innerWidth, h = innerHeight; if (w === vw && h === vh) return; vw = w; vh = h; R.setPixelRatio(dpr()); R.setSize(w, h, false); cam.aspect = w / h; }
  addEventListener('resize', size); size();

  // ---------- the ring that shows where you'll land, and whether you're lined up ----------
  const RN = 40, ring = (() => { const g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array((RN * 2 + 8) * 3), 3).setUsage(T.DynamicDrawUsage)); for (let i = 0; i < RN; i++) { const a = i * 2, b = ((i + 1) % RN) * 2; I.push(a, a + 1, b, b, a + 1, b + 1); } for (const o of [RN * 2, RN * 2 + 4]) I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); g.setIndex(I); const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { c: { value: new T.Vector3() }, a: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12, side: T.DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; uniform float a; void main() { gl_FragColor = vec4(c, a); }' })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; })();
  const RC = [[0.80, 0.10, 0.27], [1.0, 0.45, 0.08], [0.02, 0.56, 0.55]]; let rA = 0;
  function drawRing(dt) {
    const L = S.ld, on = !S.g && !S.rail && !S.over && S.air > 0.28 && L.t > 0.05 && L.t < 5; rA += ((on ? 0.9 : 0) - rA) * (1 - Math.exp(-14 * dt)); ring.visible = rA > 0.02 && L.t < 5; if (!ring.visible) return; ring.material.uniforms.a.value = rA; if (!on) return;
    const k = PF.lined(S), P = ring.geometry.attributes.position.array, r = 2.0 + Math.min(2.2, L.t * 0.8), hd = Math.atan2(S.vx, S.vd) + S.spin; ring.material.uniforms.c.value.set(...RC[k]);
    const pt = (o, x, d) => { P[o * 3] = x; P[o * 3 + 1] = M.surface(x, d) + 0.07; P[o * 3 + 2] = -d; }; for (let i = 0; i < RN; i++) { const a = i / RN * PI * 2, gap = k < 2 && (k ? i % 8 < 2 : i % 4 < 2), w = gap ? 0 : 0.26 + Math.min(0.3, L.t * 0.12); pt(i * 2, L.x + Math.sin(a) * r, L.d + Math.cos(a) * r); pt(i * 2 + 1, L.x + Math.sin(a) * (r - w), L.d + Math.cos(a) * (r - w)); }
    const s = Math.sin(hd), c = Math.cos(hd), tip = Math.abs(Math.cos(S.flip)); for (let j = 0; j < 2; j++) { const m = j ? 0.34 : -0.34; [[-0.1, -1.15], [0.1, -1.15], [-0.1, 1.15], [0.1, 1.15]].forEach(([a, l], i) => { const q = m + a, e = l * (0.25 + 0.75 * tip); pt(RN * 2 + j * 4 + i, L.x + q * c + e * s, L.d - q * s + e * c); }); } ring.geometry.attributes.position.needsUpdate = true;
  }

  // ---------- controls ----------
  const KB = window.Keybinds.create({ game: 'ski', actions: [{ id: 'left', label: 'Carve or spin left', keys: ['ArrowLeft', 'KeyA'] }, { id: 'right', label: 'Carve or spin right', keys: ['ArrowRight', 'KeyD'] }, { id: 'up', label: 'Tuck, or frontflip in the air', keys: ['ArrowUp', 'KeyW'] }, { id: 'down', label: 'Brake, or backflip in the air', keys: ['ArrowDown', 'KeyS'] }, { id: 'jump', label: 'Tuck and jump, or grab in the air', keys: ['Space', 'ShiftLeft'] }, { id: 'again', label: 'Start the run again', keys: ['KeyR'] }, { id: 'pause', label: 'Pause', keys: ['Escape', 'KeyP'], fixed: true }], classes: { button: 'b2', primary: 'go' }, mouse: false });
  const keys = {}, IN = { x: 0, y: 0, j: false }, pad = { x: 0, y: 0, j: false, was: 0 }, tch = { on: COARSE, id: null, ox: 0, oy: 0, x: 0, y: 0, j: null };
  addEventListener('keydown', (e) => {
    if (KB.busy() || /^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName) && e.target.type !== 'range') return; const act = KB.actionsFor(e.code); if (mode === 'play' && act.length) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; A.start();
    if (mode === 'play') { if (KB.is('pause', e.code)) pause(); else if (KB.is('again', e.code)) begin(run.daily); } else if (mode === 'pause' && KB.is('pause', e.code)) resume(); else if (mode === 'over') { if (KB.is('again', e.code) || (KB.is('jump', e.code) && over > 0.45)) { e.preventDefault(); begin(run.daily); } else if (KB.is('pause', e.code)) home(); } else if (mode === 'title' && e.code === 'Escape' && ui.querySelector('.panel')) show('title'); else if (mode === 'title' && KB.is('jump', e.code) && (document.activeElement === document.body || !document.activeElement)) { e.preventDefault(); begin(''); }
  });
  addEventListener('keyup', (e) => { delete keys[e.code]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; if (mode === 'play' && !TEST) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); leave(); } }); addEventListener('pagehide', () => leave()); addEventListener('contextmenu', (e) => { if (mode === 'play') e.preventDefault(); });
  const nub = document.querySelector('#stick i'), tj = $('t-jump');
  function touchOn() { tch.on = true; document.body.classList.add('touch'); $('touch').hidden = mode !== 'play'; } if (COARSE) document.body.classList.add('touch');
  // the left half steers from wherever the thumb lands, the right half is the button
  addEventListener('touchstart', (e) => { A.start(); if (!tch.on) touchOn(); if (mode !== 'play') return; for (const t of e.changedTouches) { if (t.target.closest && t.target.closest('#pauseb')) continue; if (t.clientX < innerWidth * 0.5) { if (tch.id === null) { tch.id = t.identifier; tch.ox = t.clientX; tch.oy = t.clientY; tch.x = tch.y = 0; } } else if (tch.j === null) { tch.j = t.identifier; tj.classList.add('on'); } e.preventDefault(); } }, { passive: false });
  addEventListener('touchmove', (e) => { if (mode !== 'play') return; for (const t of e.changedTouches) if (t.identifier === tch.id) { const dx = t.clientX - tch.ox, dy = t.clientY - tch.oy, r = 46; tch.x = clamp(dx / r, -1, 1); tch.y = clamp(-dy / r, -1, 1); if (Math.abs(dx) > r * 1.3) tch.ox += dx - Math.sign(dx) * r * 1.3; if (Math.abs(dy) > r * 1.3) tch.oy += dy - Math.sign(dy) * r * 1.3; nub.style.transform = `translate(${tch.x * 34}px,${-tch.y * 34}px)`; } e.preventDefault(); }, { passive: false });
  const tEnd = (e) => { for (const t of e.changedTouches) { if (t.identifier === tch.id) { tch.id = null; tch.x = tch.y = 0; nub.style.transform = ''; } if (t.identifier === tch.j) { tch.j = null; tj.classList.remove('on'); } } }; addEventListener('touchend', tEnd); addEventListener('touchcancel', tEnd);
  function input() {
    let x = (KB.held('right', keys) ? 1 : 0) - (KB.held('left', keys) ? 1 : 0), y = (KB.held('up', keys) ? 1 : 0) - (KB.held('down', keys) ? 1 : 0), j = KB.held('jump', keys);
    if (tch.id !== null) { const dz = (v, z) => Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z), ax = Math.abs(tch.x), ay = Math.abs(tch.y); x = dz(tch.x, 0.12); y = S && S.g ? (ay > 0.75 && ay > ax ? Math.sign(tch.y) : 0) : ay > 0.45 && ay > ax * 0.55 ? Math.sign(tch.y) : 0; if (S && !S.g) x = ax > 0.4 && ax > ay * 0.55 ? Math.sign(tch.x) : 0; } if (tch.j !== null) j = true;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected) : null; if (gp) { const a = gp.axes, b = (i) => gp.buttons[i] && gp.buttons[i].pressed; const gx = Math.abs(a[0]) > 0.18 ? a[0] : (b(15) ? 1 : 0) - (b(14) ? 1 : 0), gy = Math.abs(a[1]) > 0.4 ? -a[1] : (b(12) ? 1 : 0) - (b(13) ? 1 : 0); if (gx) x = gx; if (gy) y = gy; if (b(0) || b(7)) j = true; const st = b(9) || (mode !== 'play' && b(0)); if (st && !pad.was) { if (mode === 'play') pause(); else if (mode === 'pause') resume(); else if (mode === 'over' && over > 0.45) begin(run.daily); else if (mode === 'title') begin(''); } pad.was = st; }
    IN.x = x; IN.y = y; IN.j = j; if (window.__pf && window.__pf.input) Object.assign(IN, window.__pf.input); return IN;
  }

  // ---------- a run ----------
  let mode = 'title', run = null, over = 0, acc = 0, slow = 1, last = 0, tNow = 0, px = 0, py = 0, pd = 0, shake = 0, idle = 0, bot = null; const c = { x: 0, y: 0, z: 0, yaw: 0, fov: 62, dist: 7, up: 2.6, lx: 0, ly: 0, lz: 0, k: 0 };
  function mountain(seed, o) { if (W) W.dispose(); M = new PF.Mountain(seed, o); W = new PF.World(M, scene, q, KIT); S = PF.newRun(M, { gentle: o && o.first, at: o && o.at }); trail.clear(); skier.reset(); W.update(S.d, 1e9); W.la = -1; px = S.x; py = S.y; pd = S.d; light(S.d); peaks.userData.u.forEach((u) => { u.uLift.value = 0; }); }
  function startAt(i) { let d = 0, p; while (!(p = M.places.find((q2) => q2.i === i)) && d < 9000) M.ensure(d += 400); if (!p) return; S.d = S.dist = p.d0 + 8; M.ensure(S.d + 700); S.x = M.at(M.L, S.d); S.y = M.surface(S.x, S.d); S.v = 12; px = S.x; py = S.y; pd = S.d; W.update(S.d, 1e9); W.update(S.d, 1e9); trail.clear(); light(S.d); }
  function begin(daily) {
    if (mode === 'load' || (mode === 'play' && S && S.t < 0.3)) return; leave(); A.start(); A.hold(false); $('fade').classList.add('on'); const first = !daily && save.runs === 0, seed = Q.has('seed') && TEST ? +Q.get('seed') : daily ? PF.Board.seed(daily) : first ? 20261 : (Math.random() * 4294967296) >>> 0;
    const from = mode, B = PF.Board, known = daily && !B.uid && B.init().catch(() => {}); mode = 'load'; const go = () => {
      const uid = daily && B.uid; mountain(seed, { first, at: uid ? PF.spot(daily, uid) : 0 }); if (kept && test.at > 0) startAt(test.at); skier.wear(save.kit); run = { daily: daily || '', first, lip: 0, grabs: {}, close: 0, stomp: 0, roof: 0, row: 0, did: [], lv0: PF.level(save.done), bestS: save.best.s, bestD: save.best.d, bestT: save.day[daily] || 0, pastD: false, uid, tape: daily && new PF.Tape() }; mode = 'play'; bot = null; over = 0; acc = 0; slow = 1; c.k = from === 'title' ? 0 : 1; c.yaw = 0; shake = 0; place(1); show(null); $('hud').hidden = false; $('pauseb').hidden = false; $('touch').hidden = !tch.on; $('trick').textContent = ''; $('toast').textContent = ''; hint(''); hs = {}; hud(true); $('fade').classList.remove('on'); stat('add', 'runs', 1); last = 0;
      for (const k in keys) delete keys[k];
    }, soon = () => setTimeout(go, from === 'title' ? 90 : 40); if (known) Promise.race([known, new Promise((ok) => setTimeout(ok, from === 'title' ? 4000 : 1500))]).then(soon); else soon(); // (who is riding decides where a daily run starts, so one begun before we know waits a moment to hear)
  }
  function pause() { if (mode !== 'play' || S.over) return; mode = 'pause'; A.hold(true); $('touch').hidden = true; $('pauseb').hidden = true; tch.id = tch.j = null; tj.classList.remove('on'); show('pause'); }
  function resume() { mode = 'play'; A.hold(false); show(null); $('touch').hidden = !tch.on; $('pauseb').hidden = false; last = 0; }
  $('pauseb').onclick = pause;
  function home() { leave(); mode = 'title'; A.hold(false); $('hud').hidden = true; $('pauseb').hidden = true; $('touch').hidden = true; mountain(4242, { first: true }); skier.wear(save.kit); idle = 0; show('title'); }

  const WHY = { under: ['Not enough flip', 'You came down before the flip was finished.'], over: ['Too much flip', 'You came down with the flip still turning. Let go a little sooner.'], side: ['Landed sideways', 'Your skis weren\'t pointing down the hill. Let go of the spin and they line up.'], tree: ['Hit a tree', 'Look past the jump, and carve early.'], rock: ['Hit a rock', 'Look past the jump, and carve early.'], ice: ['Hit the ice', 'Ice turns slowly. Start carving sooner.'], house: ['Hit a cabin', 'Go over the roof from the snowy end, or go round.'], gap: ['Into the crevasse', 'Take the jump in the middle, fast, or go round.'] };
  // the bests of this run so far, kept when it ends and when it is left before that: Menu, Start again, R, or the page closed or put away
  // a best of the day goes to its ranking as well. ended: the run is over, so send it again unless the ranking has answered (a page put away can stop a send half way)
  function rank(s, ended) {
    const r = run; if (kept || !r.uid || (ended ? r.sent : r.sending) === s) return; r.sending = s;
    PF.Board.send(r.daily, { s, m: S.dist, k: S.best.n, p: S.best.p, uid: r.uid, tape: r.tape.text(), days: Object.keys(save.day) }).then(() => { r.sent = s; }, () => { if (r.sending === s) r.sending = 0; });
  }
  function keepBests(ended) {
    const s = Math.round(S.score), was = JSON.stringify([save.best, save.day]); if (s > save.best.s) save.best.s = s; if (S.dist > save.best.d) save.best.d = Math.round(S.dist); if (S.best.p > save.best.p) { save.best.p = S.best.p; save.best.n = S.best.n; }
    if (run.daily) { if (s > (save.day[run.daily] || 0)) save.day[run.daily] = s; rank(s, ended); const ks = Object.keys(save.day).filter((k) => k !== run.daily).sort(); while (ks.length > 9) delete save.day[ks.shift()]; }   // (never the one just ridden: a clock that ran ahead leaves days that are still to come)
    stat('max', 'score', s); stat('max', 'dist', Math.round(S.dist)); if (S.best.p) stat('max', 'trick', S.best.p); return JSON.stringify([save.best, save.day]) !== was;
  }
  function leave() { if ((mode === 'play' || mode === 'pause') && !S.over && !kept) { newest(); if (keepBests()) store(); } }
  function finished() {
    newest(); keepBests(true); const s = Math.round(S.score); save.runs++; run.newS = s > run.bestS && s >= save.best.s; run.newD = !!run.daily && s > run.bestT && s >= save.day[run.daily];
    if (window.AutoRes && AutoRes.scale <= 0.6 && save.set.gfx === 'auto' && S.t > 15 && (save.slow || 0) < 2 && !TEST) { save.slow = (save.slow || 0) + 1; }
    store(); if (S.flips) stat('add', 'flips', Math.min(100, S.flips)); stat('max', 'goals', PF.GOALS.filter((g) => save.done[g.id]).length);
  }

  // ---------- what the core says happened ----------
  const QN = ['Sketchy', 'Clean', 'Stomped']; let mPrev = 1, lastE = {};
  function pops(html, cls) { const t = $('trick'), d = document.createElement('div'); if (cls) d.className = cls; d.append(...html); t.textContent = ''; t.append(d); }
  const el = (n, c2, x) => { const e = document.createElement(n); if (c2) e.className = c2; if (x != null) e.textContent = x; return e; };
  const trickName = (n) => / Slide$/.test(n) ? tr(n) : n.replace(/[A-Za-z]+/g, (w) => tr(w)); PF.trickName = trickName;
  function toast(text, goal) { const t = $('toast'), d = el('div', goal ? 'goal' : '', text); t.append(d); setTimeout(() => d.remove(), 3200); while (t.children.length > 4) t.firstChild.remove(); }
  function scoreLine(n, q2, pts, m, rep) { const sp = el('span'); if (q2 != null) sp.append(el('em', '', tr(QN[q2]))); sp.append(document.createTextNode('+' + num(pts) + (m > 1 ? '  ×' + m : ''))); if (rep < 1) sp.append(el('small', '', tr('seen it'))); pops([el('b', '', n), sp], q2 != null ? 'q' + q2 : ''); }
  function burst(n, x, y, d, v, big) { for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, r = Math.random(); pow.emit(x + Math.cos(a) * r * 0.6, y + 0.1, -d + Math.sin(a) * r * 0.6, S.vx * 0.45 + Math.cos(a) * (1.5 + r * v), 0.8 + Math.random() * v * 0.7, -S.vd * 0.45 + Math.sin(a) * (1 + r * v), big * (0.5 + Math.random() * 0.8), 0.7 + Math.random() * 0.9, 0.36, 1, 2.2); if (i % 2) pow.emit(x, y + 0.1, -d, S.vx * 0.5 + Math.cos(a) * v * 1.1 * r, 1.5 + Math.random() * v, -S.vd * 0.5 + Math.sin(a) * v * r, 0.05 + Math.random() * 0.07, 0.6 + Math.random() * 0.6, 0.95, 0, 0.5); } }
  let nP = [0.35, 0.7, 1][q];
  function events() {
    for (const e of S.ev) {
      if (e.t === 'air') { if (e.pop) A.pop(e.pop > 1); if (S.g === false && M.sfF && M.sfF.t === 'h') run.offRoof = true; run.offRoof = lastSurf === 2; }
      else if (e.t === 'lip') { run.lip++; run.lipT = S.t; if (!save.told.lip || run.lip === 1) toast(tr('Right on the lip')); save.told.lip = 1; }
      else if (e.t === 'land') {
        A.land(e.into, e.q); shake = Math.max(shake, e.into / 26); const ice = M.at(M.ice, S.d); burst(Math.round((8 + e.into * 1.5) * nP * (1 - ice * 0.6)), S.x, S.y, S.d, 1.5 + e.into * 0.28, 0.9 * (1 - ice * 0.5));
        if (e.n) { scoreLine(trickName(e.n), e.q, e.pts, e.m, e.rep); if (e.q) A.trick(S.mult); run.row = e.q ? run.row + 1 : 0; if (e.q === 2) run.stomp++; for (const g of e.j.gs) run.grabs[g] = 1; if (run.offRoof && e.q) run.roof++; if (e.j.sp || e.j.fl) save.told.spin = 1; if (e.j.gs.length) save.told.grab = 1; if (e.j.fl) save.told.flip = 1; }
        else if (e.pts > 15) toast('+' + num(e.pts) + '  ' + tr('Air'));
      } else if (e.t === 'touch') { if (e.into > 2) A.land(e.into * 0.6, 1); burst(Math.round(4 * nP), S.x, S.y, S.d, 1.4, 0.6); }
      else if (e.t === 'grind') { scoreLine(tr(e.n), null, e.pts, e.m, e.rep); A.trick(S.mult); } else if (e.t === 'rail') { A.rail(e.k); skier.side = Math.random() < 0.5 ? -1 : 1; }
      else if (e.t === 'rot') { if (e.n > 1) A.rot(e.n); } else if (e.t === 'grab') A.grab(); else if (e.t === 'bell') { A.bell(); toast(tr('Bell rung') + '  +' + num(e.pts)); for (const b of M.bells) if (b.rung === 1 && b.mesh) { b.rung = 2; b.sw = 1; } } else if (e.t === 'gapped') toast(tr('Over the crevasse') + '  +' + num(e.pts));
      else if (e.t === 'close') { run.close++; A.close(); toast(tr('Close one') + '  +' + num(e.pts)); } else if (e.t === 'clip') { A.crash(''); shake = 0.5; toast(tr('Clipped it: multiplier gone')); burst(8, S.x, S.y + 1, S.d, 3, 0.8); }
      else if (e.t === 'place') { const p = $('place'); p.textContent = tr(PF.PLACES[e.i].n); p.className = ''; void p.offsetWidth; if (!e.first || !run.first) p.className = 'on'; if (e.first) p.className = run.first ? '' : 'on'; }
      else if (e.t === 'fall') { A.crash(e.why); skier.fall(S); slow = save.set.calm ? 0.7 : 0.32; shake = 1; burst(Math.round(46 * nP), S.x, S.y, S.d, 5, 1.5); finished(); hint(''); $('live').className = ''; over = 0; $('touch').hidden = true; $('pauseb').hidden = true; for (const k in keys) delete keys[k]; tch.id = tch.j = null; }
      goals(e);
    }
  }
  let lastSurf = 0, gT = 0;
  function goals(e) { if (kept) return; for (const g of PF.openGoals(save.done)) if (g.at(S, e, run)) { save.done[g.id] = 1; run.did.push(g.id); store(); toast(tr(g.text, gv(g)), true); A.goal(); return; } }
  const gv = (g) => g.v.n ? { n: num(g.v.n) } : {};

  // ---------- teaching, one line at a time, only what you haven't done yet ----------
  let hs = {}, hintNow = ''; const K = (a) => tch.on ? null : KB.label(a, ' ', ' ', 1);
  function hint(k) { if (k === hintNow) return; hintNow = k; const h = $('hint'); if (!k) { h.className = ''; return; } const [kk, a, b] = tch.on ? HT[k] : HK[k]; h.textContent = ''; if (a) h.append(tr(a) + ' '); if (kk) { const e = el('kbd', '', typeof kk === 'function' ? kk() : tr(kk)); h.append(e, ' '); } h.append(tr(b)); h.className = 'on'; }
  const HK = { carve: [() => KB.label(['left', 'right'], ' ', ' ', 1), 'Carve with', ''], load: [() => KB.label('jump', ' ', ' ', 1), 'Hold', 'to tuck and go faster. Let go at the blue line to jump.'], spin: [() => KB.label('right', ' ', ' ', 1), 'Hold', 'to spin. Let go and your skis line up to land.'], flip: [() => KB.label('down', ' ', ' ', 1), 'On a big jump, hold', 'for a backflip. Let go before you land.'], grab: [() => KB.label('jump', ' ', ' ', 1), 'Hold', 'in the air to grab your skis.'], one: [null, '', 'Harder tricks score more. One fall ends the run.'] };
  const HT = { carve: [null, '', 'Slide your left thumb to carve.'], load: [null, '', 'Hold the button to tuck. Let go at the blue line to jump.'], spin: [null, '', 'In the air, slide your left thumb sideways to spin. Let go to line up.'], flip: [null, '', 'On a big jump, slide your left thumb down for a backflip.'], grab: [null, '', 'Hold the button in the air to grab your skis.'], one: HK.one };
  function teach(dt) {
    const o = save.told; if (S.over) return hint(''); const kick = (m) => M.feats.some((f) => f.t === 'k' && f.size !== 'r' && f.d - S.d > -1 && f.d - S.d < m && Math.abs(f.x - S.x) < 14);
    if (!o.carve) { if (Math.abs(S.edge) > 0.5) hs.c = (hs.c || 0) + dt; if (hs.c > 0.7 || S.t > 7) { o.carve = 1; hint(''); } else if (o.load || !kick(80)) return hint(S.t > 0.8 ? 'carve' : ''); }
    if (!o.load) { if (S.popT < 0.2 && S.t > 3) { o.load = 1; hint(''); } else return hint(S.g && kick(95) ? 'load' : ''); }
    if (!o.spin) return hint((!S.g || kick(60)) && !(Math.abs(S.spin) > 5) ? 'spin' : ''); if (!o.one) { hs.one = (hs.one || 0) + dt; if (hs.one < 4) return hint('one'); o.one = 1; }
    if (!o.flip) return hint(kick(85) || !S.g ? 'flip' : ''); if (!o.grab) return hint(kick(70) || !S.g ? 'grab' : ''); hint('');
  }

  // ---------- numbers on screen ----------
  let hSc = -1, hM = -1, hD = -1, shown = 0;
  function hud(now, dt) {
    shown = now ? S.score : shown + (S.score - shown) * (1 - Math.exp(-12 * (dt || 0.016))); if (S.score - shown < 1) shown = S.score; const sc = Math.round(shown); if (sc !== hSc) { hSc = sc; $('score').textContent = num(sc); }
    if (S.mult !== hM) { const up = S.mult > hM; hM = S.mult; $('mult').hidden = S.mult < 2; $('mx').textContent = '×' + S.mult; $('mult').classList.remove('pop'); if (up) { void $('mult').offsetWidth; $('mult').classList.add('pop'); } }
    if (S.mult > 1) { $('mt').style.transform = `scaleX(${clamp(S.mT / PF.P.COMBO, 0, 1).toFixed(3)})`; $('mult').classList.toggle('low', S.mT < 1.6 && S.g); }
    const d = Math.floor(S.dist); if (d !== hD) { hD = d; $('dist').textContent = num(d) + ' m'; if (now) $('bst').textContent = run.daily ? tr('Daily best {n}', { n: num(save.day[run.daily] || 0) }) : save.best.s ? tr('Best {n}', { n: num(save.best.s) }) : ''; if (!run.pastD && run.bestD > 300 && d > run.bestD) { run.pastD = true; toast(tr('Farther than ever before')); } }
    let nm = ''; if (!S.g && !S.over && !S.rail && S.air > 0.25) { const j = PF.judge(S); if (j.real) nm = j.n; } const lv = $('live'); if (nm) { nm = trickName(nm); if (nm !== hs.live) { hs.live = nm; lv.textContent = nm; $('trick').textContent = ''; } lv.className = 'on'; } else if (lv.className) { lv.className = ''; hs.live = ''; }
    const tl = tr(S.g || S.rail ? 'Tuck' : 'Grab'); if (tch.on && tl !== hs.tl) { hs.tl = tl; $('t-lab').textContent = tl; }
  }

  // ---------- camera ----------
  function light(d) { const P = M.places; let i = 0; while (i < P.length - 1 && P[i + 1].d0 - 75 <= d) i++; const p = P[i], a = P[i - 1]; if (a && d < p.d0 + 65) PF.setLight(a.i, p.i, smooth(p.d0 - 75, p.d0 + 65, d)); else PF.setLight(p.i, p.i, 0); flakes.userData.u.uA.value = PF.light.fall; }
  const v0 = new T.Vector3(), v1 = new T.Vector3();
  function place(dt, x, y, d) { // behind and above, looking down the hill; higher and wider in the air so the landing is always in view
    if (x == null) { x = S.x; y = S.y; d = S.d; } const port = vw / vh < 0.8, air = !S.g && !S.rail, L = S.ld, snap = dt === 1, k = (r) => snap ? 1 : 1 - Math.exp(-r * dt), sp = clamp((S.v - 8) / 24, 0, 1), hang = air ? smooth(0.15, 0.9, S.air) * smooth(0, 0.7, L.t + 0.3) : 0;
    c.yaw += (clamp(S.va * 0.72, -0.7, 0.7) - c.yaw) * k(3.6); c.hang = (c.hang || 0) + (hang - (c.hang || 0)) * k(3.2); c.dist += (lerp(5.6, 7.2, sp) + c.hang * 1.5 + (S.rail ? 0.6 : 0) + (port ? 1.4 : 0) - c.dist) * k(4); c.up += (lerp(2.35, 2.75, sp) + c.hang * 1.5 + (S.rail ? 1.1 : 0) + (port ? 0.7 : 0) - c.up) * k(4);
    const s = Math.sin(c.yaw), co = Math.cos(c.yaw), sl = -M.at(M.gr, d), cx = x - s * c.dist, cd = d - co * c.dist; let cy = y + c.up + c.dist * -sl * 0.34; c.vy = c.vy == null || snap ? cy : c.vy + (cy - c.vy) * k(air ? 9 : 14) + (snap ? 0 : S.vy * dt * 0.62); cy = c.vy; const gy = M.surface(cx, cd) + 1.15; if (cy < gy) { cy = gy; c.vy = cy; }
    let up = 0; for (let t = 0.2; t < 0.96; t += 0.075) up = Math.max(up, (M.surface(lerp(cx, x, t), lerp(cd, d, t)) + 0.12 - (y + 0.75) * t) / (1 - t) - cy); up = Math.min(up, 5); c.see = (c.see || 0) + (up - (c.see || 0)) * k(up > (c.see || 0) ? 22 : 3); cy += c.see; // rise to look over the lip of a jump or a crest that hides the skier
    const ah = lerp(5.5, 9, sp), lx = x + s * ah, ld = d + co * ah, ly = y + 1.0 + ah * sl * 0.72, h = c.hang * 0.5, t = 1 - Math.exp(-9 * dt); v0.set(lerp(lx, lerp(x, L.x, 0.55), h), lerp(ly, lerp(y + 0.5, L.y, 0.42), h), -lerp(ld, lerp(d, L.d, 0.55), h)); if (snap) { c.lx = v0.x; c.ly = v0.y; c.lz = v0.z; } c.lx = lerp(c.lx, v0.x, k(16)) ; c.ly = lerp(c.ly, v0.y, k(16)); c.lz = lerp(c.lz, v0.z, k(16));
    cam.position.set(cx, cy, -cd); v1.set(c.lx, c.ly, c.lz); if (S.over) v1.lerp(skier.R.position, smooth(0, 0.5, over)); cam.up.set(0, 1, 0); cam.lookAt(v1); if (!save.set.calm) { cam.rotateZ(-S.edge * 0.05 * sp * (S.g ? 1 : 0.3)); if (shake > 0.01) { const a = shake * shake * 0.05; cam.rotateX((Math.random() - 0.5) * a); cam.rotateY((Math.random() - 0.5) * a); } } shake = Math.max(0, shake - dt * 2.2);
    c.fov += (lerp(58, save.set.calm ? 62 : 71, sp * sp * 0.6 + sp * 0.4) - c.fov) * k(3); let f = c.fov; if (port) f = Math.min(88, f + 16); if (Math.abs(cam.fov - f) > 0.02 || snap) cam.fov = f; cam.updateProjectionMatrix();
    if (c.k < 1) { c.k = Math.min(1, c.k + dt / 1.25); const e = c.k * c.k * (3 - 2 * c.k); titleCam(x, y, d); v0.copy(tp); v1.copy(tl); tp.lerp(cam.position, e); const q1 = cam.quaternion.clone(); cam.position.copy(v0); cam.lookAt(v1); cam.quaternion.slerp(q1, e); cam.position.copy(v0).lerp(tpEnd.set(cx, cy, -cd), e); }
  }
  const tp = new T.Vector3(), tl = new T.Vector3(), tpEnd = new T.Vector3();
  function titleCam(x, y, d) { const a = 0.52 + Math.sin(idle * 0.09) * 0.16, port = vw / vh < 0.8, r = port ? 5.4 : 4.7; const cx = x + Math.sin(a) * r * 0.55, cd = d - Math.cos(a) * r; tp.set(cx, Math.max(y + 1.15, M.surface(cx, cd) + 0.7), -cd); tl.set(x - (port ? 0.1 : 1.15), y + (port ? -1.0 : 1.42), -(d + 5)); }
  function titleView(dt) { idle += dt; titleCam(S.x, S.y, S.d); cam.position.copy(tp); cam.up.set(0, 1, 0); cam.lookAt(tl); const f = vw / vh < 0.8 ? 66 : 50; cam.fov = f; cam.updateProjectionMatrix(); }

  // a long frame is walked through in short steps, or the camera falls behind on a slow machine and the skier drops out of sight
  let ox = 0, oy = 0, od = -1e9;
  function follow(dt, x, y, d) { const n = Math.abs(d - od) > 30 || d < od ? 1 : clamp(Math.ceil(dt / 0.034), 1, 8), h = Math.min(0.05, dt / n); for (let i = 1; i <= n; i++) { const t = i / n; place(h, n > 1 ? lerp(ox, x, t) : x, n > 1 ? lerp(oy, y, t) : y, n > 1 ? lerp(od, d, t) : d); } ox = x; oy = y; od = d; }

  // ---------- snow off the skis ----------
  let em = 0;
  function spray(dt) {
    const ice = M.at(M.ice, S.d), sp = clamp(S.v / 26, 0, 1.3); if (!S.g || S.rail) { if (S.air < 0.35 && !S.rail && S.v > 9) { em += 40 * dt * nP; while (em > 1) { em--; pow.emit(S.x + (Math.random() - 0.5) * 0.7, S.y, -S.d, S.vx * 0.55, S.vy * 0.4, -S.vd * 0.55, 0.4, 0.8, 0.22, 1, 2.4); } } return; }
    const cut = clamp(Math.abs(S.skid) * 3.4 + Math.abs(S.edge) * 0.34, 0, 1.5) + (S.brake || 0) * 1.1, deep = 1 - ice * 0.75, side = -Math.sign(S.edge || S.skid || 1), cx = Math.cos(S.h), sx = Math.sin(S.h); em += (22 * sp + 190 * cut * sp) * dt * nP * deep;
    while (em > 1) { em--; const r = Math.random(), hard = Math.random() < 0.42, o = side * 0.24 * (cut > 0.2 ? 1 : (Math.random() < 0.5 ? 1 : -1)), l = -0.7 + Math.random() * 0.9, bx = S.x + o * cx + l * sx, bd = S.d - o * sx + l * cx, out = side * (1.4 + r * 5.5) * cut * sp; if (hard) pow.emit(bx, S.y + 0.06, -bd, S.vx * 0.5 + out * cx * 1.2, 1.2 + Math.random() * 4.4 * cut * sp, -(S.vd * 0.5 - out * sx * 1.2), 0.035 + Math.random() * 0.06, 0.45 + Math.random() * 0.5, 0.9, 0, 0.4); else pow.emit(bx, S.y + 0.1, -bd, S.vx * 0.34 + out * cx, 0.7 + Math.random() * 3.6 * cut * sp, -(S.vd * 0.34 - out * sx), (0.34 + Math.random() * 0.6) * (0.75 + cut * 0.75) * (0.5 + 0.5 * deep), 0.6 + Math.random() * 1.0, 0.18 + 0.36 * Math.min(1, cut), 1, 1.9); }
  }

  // ---------- the loop ----------
  let fr = 0, vo = 0; const held = {};
  function sim(dt) { // dt: real seconds since the last picture
    const D = PF.DT; if (M.safe < S.d + W.view * 48 + 320) M.work(50); // the next stretch of mountain, a little each frame
    if (mode === 'play' && !S.over) { acc = Math.min(acc + dt * slow, 0.25); while (acc >= D) { acc -= D; px = S.x; py = S.y; pd = S.d; const I = PF.tidy(bot ? PF.bot(S, bot.k, bot) : input(), held); if (run.tape) run.tape.add(I); if (S.g) { M.surface(S.x, S.d); lastSurf = M.sfK; } PF.step(S, I); if (S.ev.length) events(); if (S.n % 12 === 0) goals({}); if (S.over) break; if (S.g && !S.rail) trail.add(M, S.x, S.d, S.h, 0.4, lerp(0.085, 0.2, clamp(Math.abs(S.skid) * 3 + Math.abs(S.edge) * 0.4, 0, 1)), lerp(1, 0.35, M.at(M.ice, S.d)) * (M.sfK === 2 ? 0.6 : 1)); } }
  }
  function draw(dt) {
    vo += (side - vo) * (1 - Math.exp(-7 * dt)); if (vo > 0.004 && vw > vh * 1.15) cam.setViewOffset(vw, vh, -vw * 0.2 * vo, 0, vw, vh); else if (cam.view && cam.view.enabled) cam.clearViewOffset(); // a panel on the left: slide the view over, so the skier isn't behind it
    U.uT.value = tNow; const pl = mode === 'play' || mode === 'over' || mode === 'pause', a = S.over || mode !== 'play' ? 1 : clamp(acc / PF.DT, 0, 1), x = lerp(px, S.x, a), y = lerp(py, S.y, a), d = lerp(pd, S.d, a), vdt = dt * slow;
    if (mode === 'title') { S.crouch = 0; S.v = 0; S.edge = Math.sin(idle * 0.5) * 0.08; } skier.update(S, vdt, x, y, d); if (skier.down && skier.hit > 2) { burst(Math.round(12 * nP), skier.p.x, skier.p.y - 0.3, -skier.p.z, 3, 1.1); A.land(skier.hit, 1); }
    if (pl) { W.update(S.d, q > 1 ? 3.5 : 2.5); light(d); spray(vdt); follow(dt, x, y, d); } else titleView(dt); trail.flush(); pow.tick(vdt); drawRing(dt); for (const b of M.bells) if (b.sw > 0 && b.mesh) { b.sw = Math.max(0, b.sw - dt * 0.4); b.mesh.rotation.x = Math.sin(tNow * 9) * b.sw * 0.8; }
    const f = flakes.userData.u, w = f.uW.value; w.x = (w.x + dt * 1.1) % 44; w.y = (w.y + dt * 1.6) % 26; f.uC.value.copy(cam.position); const px2 = R.domElement.height / (2 * Math.tan(cam.fov * PI / 360)); f.uPx.value = pow.uPx.value = KIT.mGlow.uniforms.uPx.value = px2; PF.skyU.uDrift.value = tNow * 0.0011;
    peaks.position.set(cam.position.x, cam.position.y - 6, cam.position.z); const lift = clamp(S.d * 0.018, 0, 90); peaks.userData.u.forEach((u, i) => { u.uLift.value = lift * (0.5 + i * 0.3); }); peaks.rotation.y = (S.d * 0.00011) % 0.5;
    U.uSkOn.value = M.placeAt(d).i === 4 ? 0 : 1; cam.updateMatrixWorld(); shadow.draw(skier); if (post) post.render(scene, cam, save.set.calm ? 0 : pl && !S.over ? smooth(20, 36, S.v) : 0); else { R.setRenderTarget(null); R.render(scene, cam); }
    A.tick(S.v, clamp(Math.abs(S.skid) * 2.6 + Math.abs(S.edge) * 0.3 + (S.brake || 0) * 0.5, 0, 1), !S.g && !S.rail, M.at(M.ice, S.d), !!S.rail, S.mult, mode === 'play' && !S.over); fr++;
  }
  // too slow for this machine? On the title, with Graphics on Auto, step down to Medium or Low (that needs a reload). autores.js lowers the resolution
  // during a run, but it skips frames over 250 ms, so the slowest machines get theirs here
  // Everything Low graphics means, in the middle of a run: the same mountain and skier, drawn the light way, behind a short fade
  function toLow() {
    const back = mode; mode = 'load'; pS = -1e9; $('fade').classList.add('on'); setTimeout(() => {
      q = 0; PF.low = true; nP = 0.35; post = null; W.dispose(); for (const o of [sky, peaks]) { scene.remove(o); o.traverse((m) => { if (m.geometry) { m.geometry.dispose(); m.material.dispose(); } }); }
      sky = PF.sky(0); peaks = PF.peaks(11, 0); KIT = PF.World.kit(); KIT.mGold = KIT.mWood; scene.add(sky, peaks); scene.traverse((o) => { const m = o.material; if (m && m.defines && 'HERO' in m.defines) { m.defines.LOW = 1; m.needsUpdate = true; } });
      for (const b of M.bells) b.mesh = null; W = new PF.World(M, scene, 0, KIT); W.update(S.d, 1e9); W.la = -1; W.update(S.d, 1e9); res = 1; vw = 0; size(); mode = back; last = 0; pN = -4; pT = 0; pS = 0; $('fade').classList.remove('on');
    }, 130);
  }
  const canStep = () => q > 0 && !['low', 'medium', 'high'].includes(save.set.gfx) && !Q.has('gfx');
  let pN = -6, pT = 0, pS = 0;
  function pace(dt) {
    if (document.hidden || dt <= 0 || dt > 3 || (TEST && !Q.has('pace'))) return; if (++pN <= 0) return; pT += dt; if (pT < 1 || pN < 3) return; const ms = pT / pN * 1000; pT = pN = 0; pS = ms > 60 ? pS + 1 : 0; if (pS < 2) return;
    if (mode === 'play' && !S.over && canStep() && ms > 90) { save.slow = 2; store(); toLow(); } else if (mode === 'title' && canStep()) { save.slow = Math.min(2, (save.slow || 0) + (ms > 130 ? 2 : 1)); store(); pS = -1e9; let ok = false; try { ok = JSON.parse(localStorage.getItem(KEY)).slow === save.slow; } catch (e) {} if (ok) location.reload(); } else if (ms > 240 && res > 0.5) { res = Math.max(0.5, res - 0.25); pS = 0; vw = 0; size(); }
  }
  function frame(t) {
    if (window.__pfStop) return; requestAnimationFrame(frame); if (!last) last = t; let dt = (t - last) / 1000; last = t; pace(dt); if (dt < 0) dt = 0; dt = Math.min(dt, 0.25); tick(dt); // down to 4 frames a second the skier still moves at full speed
  }
  function tick(dt) {
    size(); if (mode === 'load') return; if (mode !== 'pause') tNow += dt; if (mode === 'play') { sim(dt); if (S.over) { over += dt; slow += (1 - slow) * (over > 0.5 ? 1 - Math.exp(-4 * dt) : 0); if (over > 0.95) { mode = 'over'; over = 0; $('hud').hidden = true; show('over'); } } else { teach(dt); hud(false, dt); } } else if (mode === 'over') over += dt; if (mode === 'pause') dt = 0; if (mode === 'over' && over > 6 && !dirtyShot) return; draw(dt);
  }
  const dirtyShot = true;

  // ---------- screens ----------
  const ui = $('ui'); var side; let tab = 'r', back = 'title';
  const btn = (cls, text, fn, more) => { const b = el('button', cls, text); if (more) b.append(' ', el('small', '', more)); b.onclick = () => { A.start(); A.click(); fn(); }; return b; };
  const goalList = (did) => { const u = el('ul', 'goals'); const add = (g, ok) => { const l = el('li', ok ? 'ok' : '', tr(g.text, gv(g))); u.append(l); }; (did || []).forEach((id) => add(PF.GOALS.find((g) => g.id === id), true)); PF.openGoals(save.done).forEach((g) => add(g, false)); return u; };
  const lvText = () => { const n = PF.GOALS.filter((g) => save.done[g.id]).length, l = PF.level(save.done); return l >= PF.LEVELS.length ? tr('Every goal done') : tr('Next unlock in {n}', { n: 3 - n % 3 }) + ': ' + tr(itemName(PF.LEVELS[l])); };
  const itemName = ([k, i]) => ({ r: PF.RIDERS, o: PF.OUTFITS, s: PF.SKIS })[k][i].n;
  function show(n) {
    PF.Board.stop(); ui.textContent = ''; document.body.classList.toggle('menu', !!n); side = +!!n && (n !== 'title' ? 1 : innerHeight < 520 ? 0.6 : 0); if (!n) return; ui.toggleAttribute('data-noi18n', n !== 'title'); /* the title holds the shared Leaderboard buttons, which lang.js translates */ const s = el('div', 'scr ' + (n === 'title' ? 'title' : 'side')); ui.append(s); const p = n === 'title' ? s : el('section', 'panel'); if (p !== s) s.append(p); const H = (t) => p.append(el('h2', '', t)), acts = (...b) => { const a = el('div', 'act'); a.append(...b); p.append(a); return a; };
    if (n === 'title') {
      const top = el('div'), h = el('h1'); h.append(el('span', '', 'Powder'), el('span', '', 'Flip')); top.append(h, el('p', 'sub', tr('One mountain, one life. Land bigger tricks for bigger points, and don\'t fall.'))); const f = el('div', 'foot'), l = el('div'), a = el('div', 'act'), day = PF.Board.today(), db = save.day[day];
      a.append(btn('go', tr('Ride'), () => begin('')), btn('b2', tr('Daily mountain'), () => show('daily'), db ? num(db) : '')); const k = el('div', 'links'); for (const [t, w] of [['Skier', 'gear'], ['How to play', 'how'], ['Settings', 'settings']]) k.append(btn('lnk', tr(t), () => show(w))); const br = el('a', 'lnk', 'Back Room'); br.href = '/e63334287a3deaa3/'; k.append(br); const bd = el('span'); bd.id = 'board'; k.append(bd); l.append(a, k); f.append(l, goalList()); s.append(top, f);
    } else if (n === 'over') {
      const w = WHY[S.why] || WHY.side; p.append(el('p', 'why', tr(w[0]))); const b = el('div', 'big', num(S.score)); p.append(b); if (kept) p.append(el('p', 'note', tr('Test run, not saved'))); else if (run.newS && run.bestS) p.append(el('span', 'new', tr('New best'))); else if (run.daily && run.newD) p.append(el('span', 'new', tr('Best today'))); else if (run.bestS) p.append(el('p', 'note', tr('Best {n}', { n: num(save.best.s) })));
      const r = el('div', 'row'); for (const [t, v] of [['Best trick', S.best.n ? trickName(S.best.n) + '  ' + num(S.best.p) : '–'], ['Distance', num(S.dist) + ' m'], ['Top speed', num(S.top * 3.6) + ' km/h'], ['Best multiplier', '×' + S.maxMult]]) { const d = el('div'); d.append(el('b', '', v), el('span', '', tr(t))); r.append(d); } p.append(r); if (!run.newS) p.append(el('p', 'note', tr(w[1]))); if (run.newD && !kept && PF.Board.live && !(run.uid && run.tape.text())) p.append(el('p', 'note', tr(run.uid ? 'Not on today\'s ranking: this run was too long to check.' : 'Not on today\'s ranking: it couldn\'t be reached when this run began.')));
      const lv = PF.level(save.done); for (let i = run.lv0; i < lv; i++) p.append(el('p', 'new', tr('Unlocked: {n}', { n: tr(itemName(PF.LEVELS[i])) }))); p.append(goalList(run.did)); if (lv < PF.LEVELS.length) p.append(el('p', 'lv', lvText()));
      const a = acts(btn('go', tr('Ride again'), () => begin(run.daily)), run.daily ? btn('b2', tr('Today\'s ranking'), () => show('daily')) : btn('b2', tr('Skier'), () => { back = 'over'; home(); show('gear'); }), btn('b2', tr('Menu'), home)); a.style.marginTop = '14px';
    } else if (n === 'pause') { H(tr('Paused')); p.append(goalList(run.did)); if (run.daily) p.append(el('p', 'note', tr('Daily mountain'))); acts(btn('go', tr('Keep riding'), resume), btn('b2', tr('Start again'), () => { leave(); mode = 'over'; begin(run.daily); }), btn('b2', tr('Menu'), home)); }
    else if (n === 'how') {
      H(tr('How to play')); const u = el('ul', 'how'), L = tch.on ? [['Left thumb', 'Carve on the snow. In the air: sideways spins, up is a frontflip, down is a backflip. Hold a corner for both at once.'], ['Button', 'Hold it to tuck and go faster, let go at the lip to jump. Hold it in the air to grab your skis.']] : [[KB.label(['left', 'right'], ' / ', ' ', 1), 'Carve on the snow, spin in the air'], [KB.label('jump', ' / ', ' ', 1), 'Hold to tuck and go faster, let go at the lip to jump. Hold in the air to grab'], [KB.label('up', ' / ', ' ', 1), 'Tuck, or a frontflip in the air'], [KB.label('down', ' / ', ' ', 1), 'Brake, or a backflip in the air']];
      for (const [k, t] of L) { const l = el('li'); l.append(el('b', '', tr(k)), el('span', '', tr(t))); u.append(l); } p.append(u); for (const t of ['The ring on the snow is where you\'ll land. A whole teal ring means you\'re lined up. A broken one means keep turning, or let go.', 'More turns, both kinds of turn at once, and long grabs score more. The same trick again scores less.', 'Land the next trick before the bar runs out and the multiplier climbs. One fall ends the run.']) p.append(el('p', '', tr(t))); [...p.querySelectorAll('p')].forEach((e) => { e.style.marginBottom = '10px'; }); acts(btn('go', tr('Ride'), () => begin('')), btn('b2', tr('Back'), () => show('title')));
    } else if (n === 'settings') {
      H(tr('Settings')); const row = (t, e) => { const r = el('div', 'opt'); r.append(el('span', '', tr(t)), e); p.append(r); }, rng = (k, t) => { const i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = 0.05; i.value = save.set[k]; i.setAttribute('aria-label', tr(t)); i.oninput = () => { save.set[k] = +i.value; A.start(); A.volume({ [k]: +i.value }); store(); }; row(t, i); }; rng('music', 'Music'); rng('sfx', 'Sounds');
      const seg = (t, k, os) => { const g = el('div', 'seg'); os.forEach(([v, l]) => { const b = btn('', tr(l), () => { const was = save.set[k]; save.set[k] = v; if (k === 'gfx') delete save.slow; store(); if (k === 'gfx' && was !== v) location.reload(); else show('settings'); }); b.setAttribute('aria-pressed', save.set[k] === v); g.append(b); }); row(t, g); }; seg('Graphics', 'gfx', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]); seg('Camera', 'calm', [[false, 'Full'], [true, 'Calm']]);
      if (PRE) { const g = el('div', 'seg'); for (const [v, l] of [[false, 'Off'], [true, 'On']]) { const b = btn('', tr(l), () => { testing(v); skier.wear(save.kit); show('settings'); }); b.setAttribute('aria-pressed', !!kept === v); g.append(b); } row('Unlock everything', g);
        if (kept) { const e = el('select'); e.setAttribute('aria-label', tr('Start at')); PF.PLACES.forEach((q2, i) => { const o = el('option', '', tr(q2.n)); o.value = i; o.selected = i === test.at; e.append(o); }); e.onchange = () => { test.at = +e.value; store(); }; row('Start at', e); p.append(el('p', 'note', tr('For testing: runs don\'t count toward bests, goals or the ranking.'))); } }
      const lg = el('span'); lg.setAttribute('data-lang-toggle', ''); row('Language', lg); if (window.BackRoomLang) BackRoomLang.apply(p); const a = acts(btn('go', tr('Done'), () => show('title')), ...(tch.on ? [] : [btn('b2', tr('Change keys'), () => KB.open())])); a.style.marginTop = '18px';
    } else if (n === 'gear') {
      H(tr('Skier')); p.append(el('p', 'lv', kept ? tr('Everything is unlocked for testing. Your own unlocks are untouched.') : lvText())); const t = el('div', 'tabs'); for (const [k, l] of [['r', 'Skiers'], ['o', 'Outfits'], ['s', 'Skis']]) { const b = btn('', tr(l), () => { tab = k; show('gear'); }); b.setAttribute('aria-selected', tab === k); t.append(b); } p.append(t); const g = el('div', 'items');
      ({ r: PF.RIDERS, o: PF.OUTFITS, s: PF.SKIS })[tab].forEach((it, i) => { const ok = kept || PF.has(save.done, tab, i) || (TEST && Q.has('all')), b = btn('', '', () => { save.kit[tab] = i; store(); skier.wear(save.kit); show('gear'); }); const sw = el('span', 'sw'); (tab === 'r' ? [it.skin, it.hair.color] : tab === 'o' ? [it.jacket, it.arm, it.pants, it.helmet] : [it.c, it.d, it.base]).forEach((q2) => { const x = el('i'); x.style.background = q2; sw.append(x); }); b.append(el('span', '', tr(it.n)), sw); if (!ok) { b.disabled = true; b.append(el('small', '', tr('{n} goals', { n: (PF.LEVELS.findIndex((l) => l[0] === tab && l[1] === i) + 1) * 3 }))); } b.setAttribute('aria-pressed', save.kit[tab] === i); g.append(b); }); p.append(g); acts(btn('go', tr('Ride'), () => begin('')), btn('b2', tr('Back'), () => show('title')));
    } else if (n === 'daily') {
      if (mode === 'over') { const d = run.daily; home(); run = { daily: d }; ui.textContent = ''; return show('daily'); } const day = PF.Board.today(); H(tr('Daily mountain')); p.append(el('p', '', tr('The same mountain for everyone, until midnight. Ride it as often as you like: your best counts.'))); const o = el('ol', 'bd'), st = el('p', 'note', tr('Loading the ranking…')); p.append(st, o); const mine = save.day[day]; if (mine) p.insertBefore(el('p', 'why', tr('Your best today: {n}', { n: num(mine) })), st);
      PF.Board.top(day, (r, i) => { const l = el('li', r.me ? 'me' : ''); l.append(el('span', '', String(i + 1)), el('span', '', r.n), el('span', '', num(r.s))); o.append(l); }).then(({ n, lost }) => { st.textContent = lost ? tr('Some runs couldn\'t be checked just now, so places may change.') : n ? '' : tr('Nobody has ridden it yet today. Be the first.'); }, () => { st.textContent = tr('Couldn\'t reach the ranking. Your runs still count here.'); }); acts(btn('go', tr('Ride today\'s mountain'), () => begin(day)), btn('b2', tr('Back'), () => show('title')));
    }
    const go = s.querySelector('.go'); if (go && n !== 'title' && !tch.on) go.focus({ preventScroll: true });
  }
  document.addEventListener('backroom:lang', () => { const m = mode; if (m === 'title') show('title'); });

  // ---------- off we go ----------
  if (Q.has('kit') && TEST) save.kit = Object.assign(save.kit, JSON.parse(Q.get('kit'))); A.volume({ music: save.set.music, sfx: save.set.sfx }); mountain(4242, { first: true }); if (Q.has('kit') && TEST) skier.wear(save.kit); show('title'); tick(0.016); setTimeout(() => $('load').classList.add('off'), 60); requestAnimationFrame(frame);
  if (TEST) window.__pf = { get S() { return S; }, get M() { return M; }, get W() { return W; }, get test() { return test; }, get kept() { return kept; }, testing, get mode() { return mode; }, get run() { return run; }, get save() { return save; }, skier, cam, c, R, scene, tick, begin, home, show, pause, resume, get q() { return q; }, set bot(b) { bot = b; }, input: null, U,
    jump(d) { S.d = d; M.ensure(d + 700); S.x = M.at(M.L, d); S.y = M.surface(S.x, d); S.v = 18; S.va = S.h = 0; px = S.x; py = S.y; pd = d; W.update(d, 1e9); W.update(d, 1e9); trail.clear(); place(1); } };
})();
