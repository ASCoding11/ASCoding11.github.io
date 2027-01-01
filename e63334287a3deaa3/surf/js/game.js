/*
 * Greenroom: the game. Steps the core 120 times a second, hands the picture to SF.View and the sound to SF.Audio, listens to keys, touch and
 * pads, and runs the numbers on screen, the lessons and the menus.
 * Saved in this browser as greenroom:v1 = { v: 1, best: { s score, d metres, n best move, p its points, tube longest barrel, waves }, runs,
 * done: { <goal id>: 1 }, kit: { r, o, b }, told: { <lesson>: 1 }, day: { <YYYYMMDD>: best score } (the last 10), set: { gfx, music, sfx, calm },
 * slow: steps down that Auto graphics has taken }. greenroom:test holds the testers' switch while the game is a preview. Nothing leaves the browser.
 */
(function () {
  'use strict';
  const $ = (q) => document.getElementById(q), SF = window.SF, A = SF.Audio, PI = Math.PI, TEST = !!navigator.webdriver, Q = new URLSearchParams(location.search);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const L = window.BackRoomLang, tr = (s, v) => L ? L.t(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m), num = (n) => L ? L.num(Math.round(n)) : String(Math.round(n)); // the game's own words go through tr(), names of moves too
  const secs = (t) => (L ? L.num(t, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : t.toFixed(1)) + ' s';
  const COARSE = matchMedia('(pointer: coarse)').matches, REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- the save ----------
  const KEY = 'greenroom:v1', S0 = { v: 1, slow: 0, best: { s: 0, d: 0, n: '', p: 0, tube: 0, waves: 0 }, runs: 0, done: {}, kit: { r: 0, o: 0, b: 0 }, told: {}, day: {}, set: { gfx: 'auto', music: 0.7, sfx: 0.9, calm: REDUCE } };
  // A damaged save: a part that isn't what it should be starts again as in a new save, and the rest is kept
  const like = (a, b) => typeof a === 'number' ? typeof b === 'number' && b >= 0 : b !== null && typeof b === typeof a && !Array.isArray(b), WEAR = { r: SF.RIDERS, o: SF.OUTFITS, b: SF.BOARDS };
  const mend = (k, o) => {
    const s = S0[k]; if (typeof s !== 'object') return like(s, o) ? o : s;
    const m = Object.assign({}, s); if (like(s, o)) for (const j in o) if (k === 'kit' ? WEAR[j] && Number.isInteger(o[j]) && WEAR[j][o[j]] : like(j in s ? s[j] : 0, o[j])) m[j] = o[j];
    return m;
  };
  let save = JSON.parse(JSON.stringify(S0)); try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) for (const k in S0) save[k] = mend(k, o[k]); } catch (e) {}
  // While the game is a preview, testers get "Unlock everything" in Settings (greenroom:test = { on, at, kit }): every surfer, suit and board, and a
  // start at any of the places. It plays on a copy of the save, so only settings are written back: no bests, no goals.
  const PRE = window.SURF_PREVIEW === true, TK = 'greenroom:test'; let test = { on: false, at: 0, kit: null }, kept = null; if (PRE) try { Object.assign(test, JSON.parse(localStorage.getItem(TK)) || {}); } catch (e) {}
  const store = () => { try { if (kept) { kept.set = save.set; kept.slow = save.slow; test.kit = save.kit; localStorage.setItem(TK, JSON.stringify(test)); } localStorage.setItem(KEY, JSON.stringify(kept || save)); } catch (e) {} };
  const testing = (on) => { test.on = on; if (on && !kept) { kept = save; save = JSON.parse(JSON.stringify(save)); if (test.kit) save.kit = mend('kit', test.kit); } else if (!on && kept) { try { test.kit = save.kit; localStorage.setItem(TK, JSON.stringify(test)); } catch (e) {} kept.set = save.set; kept.slow = save.slow; save = kept; kept = null; } store(); };
  if (PRE && test.on === true) testing(true);

  // ---------- today's swell: the same waves for everyone, by the date on this computer. The best is kept here and nowhere else ----------
  const today = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return '' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()); };
  const seedOf = (day) => { let h = 2166136261; for (const c of 'greenroom ' + day) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ h >>> 15) >>> 0; };

  // ---------- the picture ----------
  const TIER = { low: 0, medium: 1, high: 2 }, auto = () => { let q = COARSE || (navigator.hardwareConcurrency || 4) <= 4 ? 1 : 2; if (save.slow) q = Math.max(0, q - save.slow); return q; };
  let q = Q.has('gfx') && TEST ? +Q.get('gfx') : TIER[save.set.gfx] == null ? auto() : TIER[save.set.gfx], V, S = null;
  const view = (cv) => { SF.low = q < 1; V = new SF.View(cv, q); V.calm = !!save.set.calm; V.heard = (k) => { if (S && mode !== 'title') A.event({ t: 'body', into: k }, S); }; V.gone = () => { if (S && mode !== 'title') A.event({ t: 'under' }, S); }; V.wear(save.kit); V.size(); };
  try { view($('gl')); } catch (e) { console.error(e); $('nogl').hidden = false; $('load').hidden = true; return; }
  addEventListener('resize', () => V.size());

  // ---------- controls ----------
  const KB = window.Keybinds.create({ game: 'surf', actions: [{ id: 'left', label: 'Turn or spin left', keys: ['ArrowLeft', 'KeyA'] }, { id: 'right', label: 'Turn or spin right', keys: ['ArrowRight', 'KeyD'] }, { id: 'up', label: 'Paddle, go faster, or frontflip in the air', keys: ['ArrowUp', 'KeyW'] }, { id: 'down', label: 'Slow down, or backflip in the air', keys: ['ArrowDown', 'KeyS'] }, { id: 'jump', label: 'Stand up, load an air, or grab in the air', keys: ['Space', 'ShiftLeft'] }, { id: 'again', label: 'Start the run again', keys: ['KeyR'] }, { id: 'pause', label: 'Pause', keys: ['Escape', 'KeyP'], fixed: true }], classes: { button: 'b2', primary: 'b2 on' }, mouse: false });
  const keys = {}, IN = { x: 0, y: 0, j: false }, pad = { was: 0 }, tch = { on: COARSE, id: null, ox: 0, oy: 0, x: 0, y: 0, j: null }, letGo = () => { for (const k in keys) delete keys[k]; tch.id = tch.j = null; tch.x = tch.y = 0; nub.style.transform = ''; tj.classList.remove('on'); };
  const nub = document.querySelector('#stick i'), tj = $('t-jump'); let away = false;
  const again = () => mode === 'over' || (mode === 'play' && S.over && over > 0.6); // the button starts a new run this soon after a wipeout, before the panel is even up
  addEventListener('keydown', (e) => {
    if (KB.busy() || (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) && !(e.target.type === 'range' && KB.is('pause', e.code)))) return; const act = KB.actionsFor(e.code); if (mode === 'play' && act.length) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; keys[e.code] = true; A.start();
    if (KB.is('again', e.code) && (mode === 'play' || mode === 'over')) begin(run.daily); else if (KB.is('jump', e.code) && again() && !(document.activeElement && document.activeElement !== document.body && document.activeElement.tagName === 'BUTTON' && !document.activeElement.matches('.go'))) { e.preventDefault(); begin(run.daily); }
    else if (KB.is('pause', e.code)) { if (mode === 'play') pause(); else if (mode === 'pause') resume(); else if (mode === 'over') home(); else if (mode === 'title' && scr !== 'title') show('title'); }
    else if (mode === 'title' && scr === 'title' && KB.is('jump', e.code) && (document.activeElement === document.body || !document.activeElement)) { e.preventDefault(); begin(''); }
  });
  addEventListener('keyup', (e) => { delete keys[e.code]; if (/^Meta|^OS/.test(e.code)) for (const k in keys) delete keys[k]; }); // while Cmd is down a Mac never says other keys came up
  // looking away: let go of everything and pause; keys still held when you come back don't count until they're pressed again
  const leave = () => { away = true; letGo(); if (mode === 'play') pause(); };
  addEventListener('blur', leave); addEventListener('focus', () => { away = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) { leave(); A.hold(true); } else { away = false; last = 0; A.hold(mode === 'pause'); } }); addEventListener('contextmenu', (e) => { if (mode === 'play') e.preventDefault(); });
  function touchOn() { tch.on = true; document.body.classList.add('touch'); $('touch').hidden = mode !== 'play'; } if (COARSE) document.body.classList.add('touch');
  // the left half steers from wherever the thumb lands, the right half is the button
  addEventListener('touchstart', (e) => { A.start(); if (!tch.on) touchOn(); if (mode !== 'play') return; if (again()) { e.preventDefault(); return begin(run.daily); } for (const t of e.changedTouches) { if (t.target.closest && t.target.closest('#pauseb')) continue; if (t.clientX < innerWidth * 0.5) { if (tch.id === null) { tch.id = t.identifier; tch.ox = t.clientX; tch.oy = t.clientY; tch.x = tch.y = 0; } } else if (tch.j === null) { tch.j = t.identifier; tj.classList.add('on'); } e.preventDefault(); } }, { passive: false });
  addEventListener('touchmove', (e) => { if (mode !== 'play') return; for (const t of e.changedTouches) if (t.identifier === tch.id) { const dx = t.clientX - tch.ox, dy = t.clientY - tch.oy, r = 46; tch.x = clamp(dx / r, -1, 1); tch.y = clamp(-dy / r, -1, 1); if (Math.abs(dx) > r * 1.3) tch.ox += dx - Math.sign(dx) * r * 1.3; if (Math.abs(dy) > r * 1.3) tch.oy += dy - Math.sign(dy) * r * 1.3; nub.style.transform = `translate(${tch.x * 34}px,${-tch.y * 34}px)`; } e.preventDefault(); }, { passive: false });
  const tEnd = (e) => { for (const t of e.changedTouches) { if (t.identifier === tch.id) { tch.id = null; tch.x = tch.y = 0; nub.style.transform = ''; } if (t.identifier === tch.j) { tch.j = null; tj.classList.remove('on'); } } }; addEventListener('touchend', tEnd); addEventListener('touchcancel', tEnd);
  function gamepad() {
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected) : null; if (!gp) return null; const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed), st = b(9) || (mode !== 'play' || S.over) && b(0);
    if (st && !pad.was) { if (again()) begin(run.daily); else if (mode === 'play') pause(); else if (mode === 'pause') resume(); else if (mode === 'title') begin(''); } pad.was = st; return { a: gp.axes, b };
  }
  function input() {
    let x = (KB.held('right', keys) ? 1 : 0) - (KB.held('left', keys) ? 1 : 0), y = (KB.held('up', keys) ? 1 : 0) - (KB.held('down', keys) ? 1 : 0), j = KB.held('jump', keys); const air = S && S.mode === 'air';
    if (tch.id !== null) { const dz = (v, z) => Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z), ax = Math.abs(tch.x), ay = Math.abs(tch.y); x = air ? (ax > 0.4 && ax > ay * 0.55 ? Math.sign(tch.x) : 0) : dz(tch.x, 0.12); y = air ? (ay > 0.45 && ay > ax * 0.55 ? Math.sign(tch.y) : 0) : ay > 0.6 && ay > ax * 0.8 ? Math.sign(tch.y) : 0; } if (tch.j !== null) j = true;
    const g = pads; if (g) { const gx = Math.abs(g.a[0]) > 0.18 ? g.a[0] : (g.b(15) ? 1 : 0) - (g.b(14) ? 1 : 0), gy = Math.abs(g.a[1]) > 0.4 ? -g.a[1] : (g.b(12) ? 1 : 0) - (g.b(13) ? 1 : 0); if (gx) x = gx; if (gy) y = gy; if (g.b(0) || g.b(7)) j = true; }
    IN.x = x; IN.y = y; IN.j = j; if (window.__sf && window.__sf.input) Object.assign(IN, window.__sf.input); return IN;
  }

  // ---------- a run ----------
  // mode: title, load (behind the fade), play, pause, over. turn: the short fade from one wave to the next. B: the surfer behind the menu
  let mode = 'title', scr = 'title', run = null, over = 0, acc = 0, slow = 1, last = 0, bot = null, turn = null, B = {}, pads = null; const NONE = { x: 0, y: 0, j: false };
  const wave = () => { V.wave(S.W); reader(S.W); };
  const bank = () => { if (run && !run.done && S && S.dist > 60 && (mode === 'play' || mode === 'pause')) finished(); }; // stopping a run on purpose keeps its score as well
  function begin(daily) {
    if (mode === 'load' || (mode === 'play' && S && !S.over && S.T < 0.3)) return; bank(); A.start(); A.hold(false); $('fade').classList.add('on'); const first = !daily && save.runs === 0, seed = Q.has('seed') && TEST ? +Q.get('seed') : daily ? seedOf(daily) : first ? 20261 : (Math.random() * 4294967296) >>> 0;
    const from = mode; mode = 'load'; turn = null; letGo(); setTimeout(() => {
      S = SF.newRun(seed, { first, place: kept ? test.at : null }); V.wear(save.kit); wave(); run = { daily: daily || '', day0: daily ? save.day[daily] || 0 : 0, first, n: {}, perfect: 0, row: 0, grabs: {}, tube: 0, did: [], lv0: SF.level(save.done), bestS: save.best.s, bestD: save.best.d, pastD: false };
      mode = 'play'; bot = null; over = 0; acc = 0; slow = 1; show(null); $('hud').hidden = false; $('pauseb').hidden = false; $('touch').hidden = !tch.on; for (const k of ['trick', 'toast', 'live']) $(k).textContent = ''; $('live').className = ''; hint(''); hs = {}; hud(true); placeName(); $('fade').classList.remove('on'); last = 0; letGo(); if (away || document.hidden) pause();
    }, from === 'title' ? 130 : 60);
  }
  function pause() { if (mode !== 'play' || S.over) return; if (S.dist > 60) bests(); // in case the page never comes back
    mode = 'pause'; A.hold(true); $('touch').hidden = true; $('pauseb').hidden = true; letGo(); show('pause'); }
  function resume() { mode = 'play'; A.hold(false); show(null); $('touch').hidden = !tch.on; $('pauseb').hidden = false; last = 0; letGo(); }
  $('pauseb').onclick = () => { A.click(); pause(); };
  let dip = 0;
  const behind = () => { clearTimeout(dip); dip = 0; B = {}; S = SF.newRun(TEST && Q.has('seed') ? +Q.get('seed') : 4242, {}); for (let i = 0; i < 1500 && !(S.mode === 'ride' && S.tm > 1.2); i++) SF.step(S, SF.bot(S, 0.9, B)); V.wave(S.W); acc = 0; slow = 1; }; // the wave behind the menu, already standing
  const loop = () => { $('fade').classList.add('on'); dip = setTimeout(() => { dip = 0; if (mode === 'title') { behind(); $('fade').classList.remove('on'); } }, 170); }; // and round again, behind a short dip
  function home(to) { bank(); mode = 'title'; turn = null; $('fade').classList.remove('on'); A.hold(document.hidden); $('hud').hidden = true; $('pauseb').hidden = true; $('touch').hidden = true; behind(); V.wear(save.kit); show(typeof to === 'string' ? to : 'title'); }

  // why you fell: what happened, and what to do about it
  const WHY = {
    deep: ['Caught by the foam', 'You stayed behind the breaking part too long. Let go of slowing down sooner, point along the wave, and turn back only when there\'s room behind you.'],
    lip: ['The lip landed on you', 'You were down in the flat water, right where the lip lands. In a barrel hold the middle of the wave, and speed up before it closes.'],
    under: ['Not enough flip', 'You came down before the flip was finished. Save flips for big ramps, and start them the moment you leave the wave.'],
    over: ['Too much flip', 'You came down with the flip still turning. Let go of the key a little sooner.'],
    side: ['Landed sideways', 'The board was across the wave when it touched down. Let go of the spin and it lines up again.']
  };
  function bests() { // safe to do more than once in a run
    const s = Math.round(S.score), b = save.best; run.newS = s > run.bestS; b.s = Math.max(b.s, s); b.d = Math.max(b.d, Math.round(S.dist)); b.tube = Math.max(b.tube, Math.round(run.tube * 10) / 10); b.waves = Math.max(b.waves, S.waves); if (S.best.p > b.p) { b.p = S.best.p; b.n = S.best.n; }
    if (run.daily) { run.newD = s > run.day0; if (run.newD) save.day[run.daily] = Math.max(s, save.day[run.daily] || 0); const ks = Object.keys(save.day).sort(); while (ks.length > 10) delete save.day[ks.shift()]; }
    store();
  }
  function finished() {
    bests(); save.runs++; run.done = true;
    if (window.AutoRes && AutoRes.scale <= 0.6 && save.set.gfx === 'auto' && S.T > 15 && (save.slow || 0) < 2 && !TEST) save.slow = (save.slow || 0) + 1; store();
  }

  // ---------- what the core says happened ----------
  const QN = ['Sketchy', 'Clean', 'Perfect'], el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const NAMES = /^(Bottom turn|Off the lip|Foam climb|Straight Air)$/, moveName = (n) => NAMES.test(n) ? tr(n) : String(n).replace(/[A-Za-z]+/g, (w) => tr(w));
  const again1 = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }; // plays an animation from its start
  function toast(text, goal) { const t = $('toast'), d = el('div', goal ? 'goal' : '', text); if (t.lastChild && t.lastChild.textContent === text) t.lastChild.remove(); t.append(d); setTimeout(() => d.remove(), 3400); while (t.children.length > 4) t.firstChild.remove(); }
  function scored(e) {
    const t = $('trick'), d = el('div', 'q' + e.q), sp = el('span'); sp.append(el('em', '', tr(QN[e.q] || QN[1])), el('u', '', '+' + num(e.pts) + (e.m > 1 ? ' ×' + e.m : ''))); if (e.rep < 1) sp.append(el('small', '', tr('done before'))); d.append(el('b', '', moveName(e.n)), sp); t.textContent = ''; t.append(d);
  }
  function placeName() { const p = $('place'); $('trick').textContent = ''; p.children[0].textContent = tr(SF.PLACES[S.W.place].n); p.children[1].textContent = tr('Wave {n}', { n: S.n + 1 }); again1(p, 'on'); }
  function events() {
    for (const e of S.ev) {
      V.event(e, S); A.event(e, S); const o = save.told;
      if ((e.t === 'move' || e.t === 'land') && e.n) {
        scored(e); run.n[e.n] = (run.n[e.n] || 0) + 1; run.row = e.q ? run.row + 1 : 0; if (e.q === 2) run.perfect++;
        if (e.j) { for (const g of e.j.gs) run.grabs[g] = 1; if (e.j.sp > 1 || e.j.fl) o.spin = 1; }
        if (/^(Snap|Off the lip)$/.test(e.n)) o.lip = 1; if (/^(Cutback|Roundhouse)$/.test(e.n)) hs.cutDone = 1;
      } else if (e.t === 'pop') { o.pop = 1; $('place').className = ''; toast(tr(['Up, but late', 'Good timing', 'Perfect timing'][e.q] || 'Good timing') + (e.pts ? '  +' + num(e.pts) : '')); }
      else if (e.t === 'saved') toast(tr('Too close to the foam. Multiplier lost.'));
      else if (e.t === 'miss') { toast(tr(e.held ? 'It went under you. Let go first, then press when it lights up.' : 'That one went under you. Here comes another.')); turn = { t: 0, same: true }; $('fade').classList.add('on'); } else if (e.t === 'air') o.air = 1; else if (e.t === 'in') { o.tube = 1; again1($('tube'), 'hit'); }
      else if (e.t === 'spit') toast(tr('Blown out of the barrel')); else if (e.t === 'sec') { for (const s of $('rd-t').children) if (Math.abs(s.x0 - e.x) < 1) again1(s, 'ping'); }
      else if (e.t === 'end') { toast(tr('Wave {n} ridden to the end', { n: S.n + 1 }) + (e.pts ? '  +' + num(e.pts) : '')); hint(''); }
      else if (e.t === 'next') { turn = { t: 0 }; $('fade').classList.add('on'); }
      else if (e.t === 'fall') { slow = save.set.calm ? 0.75 : 0.45; over = 0; finished(); hint(''); $('live').className = ''; $('touch').hidden = !tch.on; $('pauseb').hidden = true; letGo(); }
      goals(e);
    }
  }
  function goals(e) { if (kept) return; for (const g of SF.openGoals(save.done)) if (g.at(S, e, run)) { save.done[g.id] = 1; run.did.push(g.id); store(); toast(tr(g.text, gv(g)), true); A.goal(); return; } }
  const gv = (g) => g.v.n ? { n: num(g.v.n) } : {};

  // ---------- teaching, one line at a time, only what you haven't done yet ----------
  let hs = {}, hintNow = ''; const key = (a) => () => KB.label(a, ' ', ' ', 1), wall = () => S.W.dir > 0 ? 'right' : 'left', off = () => S.W.dir > 0 ? 'left' : 'right'; // the wave stands up on the side it peels to
  const HK = {
    paddle: ['Hold', key('up'), 'to paddle. A wave is lifting up behind you.'], pop: ['Press', key('jump'), 'the moment it lights up, and you stand.'],
    climb: ['Hold', () => key(wall())(), 'to turn up the wave.'], drop: ['Now hold', () => key(off())(), 'to turn back down it. Down gives you speed.'],
    lip: ['Climb all the way up, then hold', () => key(off())(), 'to turn off the lip.'], tube: ['Barrel ahead. Stop turning and hold', key('down'), 'to slow down until it covers you.'], out: ['Now let go of', key('down'), 'to drive out before it closes.'],
    cut: ['Slow part. Go high, then hold', () => key(off())(), 'until you face back at the foam.'], round: ['Now hold', () => key(wall())(), 'to come round again.'], fast: ['Fast part. Hold', key('up'), 'and stay ahead of the foam.'],
    air: ['Hold', key('jump'), 'and climb. Let go at the very top to fly.'], spin: ['In the air, hold', () => key(['left', 'right'])(), 'to spin. Let go before you land.'], one: ['', null, 'Harder moves score more. One wipeout ends the run.'],
    foam: ['The foam is right behind you. Hold', key('up'), 'and stop turning.'], again: ['Let go, then press', key('jump'), 'to stand up.'], loose: ['', null, 'Let go of the turn and you land it.']
  };
  const HT = {
    paddle: 'Slide your left thumb up to paddle. A wave is lifting up behind you.', pop: 'Press the button the moment it lights up, and you stand.', climb: () => S.W.dir > 0 ? 'Slide your left thumb right to turn up the wave.' : 'Slide your left thumb left to turn up the wave.', drop: 'Now slide it the other way to turn back down. Down gives you speed.', lip: 'Climb all the way up, then turn back down off the lip.',
    tube: 'Barrel ahead. Slide your thumb straight down to slow until it covers you.', out: 'Let go and drive out before it closes.', cut: 'Slow part. Go high, then keep turning down until you face back at the foam.', round: 'Now slide the other way to come round again.', fast: 'Fast part. Slide up and stay ahead of the foam.', air: 'Hold the button and climb. Let go at the very top to fly.', spin: 'In the air, slide your left thumb sideways to spin. Let go before you land.', one: 'Harder moves score more. One wipeout ends the run.', foam: 'The foam is right behind you. Slide up and stop turning.', again: 'Let go, then press the button to stand up.', loose: 'Let go of the turn and you land it.'
  };
  function hint(k) {
    const id = k + (S && S.W ? S.W.dir : ''); if (id === hintNow || (!k && !hintNow)) return; hintNow = k ? id : ''; const h = $('hint'); if (!k) { h.className = ''; return; } h.textContent = '';
    if (tch.on) h.append(tr(typeof HT[k] === 'function' ? HT[k]() : HT[k])); else { const [a, kk, b] = HK[k]; if (a) h.append(tr(a) + ' '); if (kk) h.append(el('kbd', '', tr(kk())), ' '); h.append(tr(b)); } h.className = 'on';
  }
  const section = (x) => S.W.secs.find((s) => x >= s.x0 && x < s.x1);
  function teach(dt) {
    const o = save.told; if (S.over || S.mode === 'out') return hint('');
    if (S.mode === 'paddle') return hint(!o.pad ? (S.pad > 0.75 && (hs.pad = (hs.pad || 0) + dt) > 0.5 ? (o.pad = 1, '') : 'paddle') : S.now && S.held ? 'again' : !o.pop && S.lift > 0.25 ? 'pop' : ''); if (S.mode === 'pop') return hint('');
    const now = section(S.x) || {}, soon = section(S.x + S.v * 2.6) || {}, k = now.k, nx = soon.k; if (S.edge > 0.3 && S.psi > 0.15) hs.up = (hs.up || 0) + dt; if (S.edge < -0.3 && S.psi < 0.1) hs.dn = (hs.dn || 0) + dt;
    if (S.mode === 'air') return hint(o.air && !o.spin && S.air < 0.5 && Math.abs(S.ws) < 1 ? 'spin' : !o.spin && Math.abs(S.ws) > 3 && S.air > 0.35 ? 'loose' : ''); // up there only what helps up there
    if (hs.cut) { if (S.psi > -0.6) { hs.cut = 0; if (hs.cutDone) o.cut = 1; } else return hint('round'); } else if (S.psi < -1.2 && !o.cut) { hs.cut = 1; hs.cutDone = 0; return hint('round'); }
    if (S.danger > (S.tube > 0.4 ? 0.8 : 0.5) && !(S.tube > 0.4 && !o.tubes) && (o.foam || 0) < 15) hs.foam = 0.9; if (hs.foam > 0) { hs.foam -= dt; o.foam = (o.foam || 0) + dt; return hint('foam'); }
    if (!o.climb) { if (hs.up > 0.35) o.climb = 1; else return hint('climb'); } if (!o.drop) { if (hs.dn > 0.3) o.drop = 1; else return hint('drop'); }
    if (S.tube > 0.4) return hint(o.tubes ? '' : S.tubeNow > 0.5 && (S.open - S.tau < 0.9 || S.tubeNow > 2) ? 'out' : ''); if (o.tube && !o.tubes && !S.tubeNow) o.tubes = 1;
    if (!o.tube && (k === 'barrel' || nx === 'barrel')) return hint('tube'); if (!o.fast && (k === 'race' || nx === 'race')) { hs.fast = (hs.fast || 0) + dt; if (hs.fast > 3) o.fast = 1; return hint('fast'); }
    if (!o.lip) return hint('lip'); if (!o.cut && k === 'fat' && now.x1 - S.x > 10) return hint('cut'); if (!o.air && (k === 'ramp' || nx === 'ramp')) return hint('air'); if (o.air && !o.spin && (k === 'ramp' || nx === 'ramp')) return hint('spin');
    if (!o.one) { hs.one = (hs.one || 0) + dt; if (hs.one < 4) return hint('one'); o.one = 1; } hint('');
  }

  // ---------- the wave reader: the next five seconds of wave, drawn as a small swell that runs the way the wave does ----------
  const AHEAD = 56, BEHIND = 12, SPAN = AHEAD + BEHIND, SEC = { // word, what the crest looks like, a sign for what to do there
    wall: ['Wall', 'M0 40V14C30 11 70 11 100 14V40Z', 'M3 16C8 16 9 7 14 7S20 17 25 17S30 9 33 9'], bowl: ['Bowl', 'M0 40V14C22 14 28 5 52 5S80 14 100 14V40Z', 'M3 6C3 22 25 24 29 8M24 10L29.500 6L32 12'],
    barrel: ['Barrel', 'M0 40V14C14 14 22 2 50 2S86 14 100 14V40Z', 'M4 21C7 5 19 1 27 6C35 12 29 21 22 19C17 17 19 11 23 12'], ramp: ['Ramp', 'M0 40V14C40 15 64 10 84 2C88 6 92 14 100 14V40Z', 'M3 20C13 20 20 16 26 6M19 6L27 4L28.500 12'],
    fat: ['Slow', 'M0 40V14C12 25 88 25 100 14V40Z', 'M31 19H16C5 19 5 6 15 6H24M19 1L25 6L19 11'], race: ['Fast', 'M0 40V14C6 7 94 7 100 14V40Z', 'M5 4L13 12L5 20M14 4L22 12L14 20M23 4L31 12L23 20'], end: ['End', 'M0 40V14C24 30 60 36 100 38V40Z', 'M4 8C9 8 9 13 14 13S19 8 24 8S28 13 32 13']
  };
  const NS = 'http://www.w3.org/2000/svg', pic = (d, box, cls, r) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', box); if (r) s.setAttribute('preserveAspectRatio', r); if (cls) s.setAttribute('class', cls); p.setAttribute('d', d); s.append(p); return s; };
  let cur = null;
  function reader(W) {
    const t = $('rd-t'), side = W.dir > 0 ? 'right' : 'left'; t.textContent = ''; cur = null; $('rd').className = W.dir > 0 ? 'left' : ''; // it runs the way the wave does on the screen: seen from the beach, a wave with its wall on your right breaks to the left
    for (const s of W.secs) { const [w, shape, sign] = SEC[s.k] || SEC.wall, d = el('div', 'k-' + s.k), l = el('span'); d.x0 = s.x0; d.x1 = s.x1; d.style[side] = s.x0 / SPAN * 100 + '%'; d.style.width = (s.x1 - s.x0) / SPAN * 100 + '%'; l.append(pic(sign, '0 0 36 24')); l.append(el('b', '', tr(w))); d.append(pic(shape, '0 0 100 40', 'sh', 'none'), l); d.lab = l; t.append(d); }
  }
  function readerAt() {
    const d = -S.W.dir; $('rd-t').style.transform = `translateX(${(-d * (S.x - BEHIND) / SPAN * 100).toFixed(3)}%)`; const g = clamp(S.gap == null ? 99 : S.gap, 0, 40), ride = S.mode !== 'paddle';
    $('rd-f').style.transform = `translateX(${(-d * (ride ? g + 1 : 40) / SPAN * 100).toFixed(3)}%)`; $('rd').classList.toggle('hot', S.danger > (S.tube > 0.4 ? 0.6 : 0.45) && ride && !S.over);
    let c = cur; if (!c || S.x < c.x0 || S.x >= c.x1) { c = [...$('rd-t').children].find((s) => S.x >= s.x0 && S.x < s.x1) || null; if (cur) cur.classList.remove('now'); if (c) c.classList.add('now'); cur = c; } // the word for where you are now rides along beside you
    if (c) { c.lab.style[d > 0 ? 'left' : 'right'] = clamp((S.x + 2.6 - c.x0) / (c.x1 - c.x0), 0, 1) * 100 + '%'; c.lab.style.opacity = c.x1 - S.x > 13 ? 1 : 0; }
  }

  // ---------- numbers on screen ----------
  let hSc = -1, hM = -1, hD = -1, shown = 0;
  function hud(now, dt) {
    shown = now ? S.score : shown + (S.score - shown) * (1 - Math.exp(-12 * (dt || 0.016))); if (S.score - shown < 1) shown = S.score; const sc = Math.round(shown); if (sc !== hSc) { hSc = sc; $('score').textContent = num(sc); }
    if (S.mult !== hM) { const up = S.mult > hM && hM > 0; hM = S.mult; $('mult').hidden = S.mult < 2; $('mx').textContent = '×' + S.mult; if (up) again1($('mult'), 'pop'); }
    if (S.mult > 1) { const m = clamp(S.mT / SF.P.COMBO, 0, 1); $('mt').style.clipPath = `inset(0 ${((1 - m) * 100).toFixed(1)}% 0 0)`; $('mult').classList.toggle('low', S.mT < 1.6 && S.mode !== 'air'); }
    const d = Math.floor(S.dist); if (d !== hD || now) { hD = d; $('dist').textContent = num(d) + ' m'; if (!run.pastD && run.bestD > 150 && d > run.bestD) { run.pastD = true; toast(tr('Farther than you\'ve ever surfed')); } }
    if (now || hs.w !== S.n) { hs.w = S.n; const b = run.daily ? save.day[run.daily] : save.best.s; $('bst').textContent = tr('Wave {n}', { n: S.n + 1 }) + (b ? '  ·  ' + tr(run.daily ? 'Best today {n}' : 'Best {n}', { n: num(b) }) : ''); }
    let nm = ''; if (S.mode === 'air' && !S.over && S.air > 0.18) { const j = SF.judge(S); if (j.real) nm = j.n; } const lv = $('live'); if (nm) { nm = moveName(nm); if (nm !== hs.live) { hs.live = nm; lv.textContent = nm; $('trick').textContent = ''; } lv.className = 'on l' + SF.lined(S); } else if (lv.className) { lv.className = ''; hs.live = ''; }
    const inT = S.tubeNow > 0.15 && S.tube > 0.25 && !S.over, tb = $('tube'); tb.classList.toggle('on', inT); if (inT) { $('trick').textContent = ''; tb.children[0].textContent = secs(S.tubeNow); tb.children[1].textContent = tr('in the barrel'); }
    const f = S.over || S.mode === 'paddle' ? 0 : smooth(0.3, 1, S.danger), F = $('foam'); F.className = (S.W.dir > 0 ? 'right' : 'left') + (f > 0.55 ? ' hot' : ''); F.style.setProperty('--f', f.toFixed(2)); readerAt();
    const pd = $('pad'), P = S.mode === 'paddle' && !S.over; pd.classList.toggle('on', P); if (P) { if (hs.pd !== 1) { hs.pd = 1; const [a, b] = [$('pd-a'), $('pd-b')]; a.children[0].hidden = b.children[0].hidden = tch.on; a.children[0].textContent = tr(KB.short('up')); b.children[0].textContent = tr(KB.short('jump')); a.children[1].textContent = tr('Paddle'); b.children[1].textContent = tr('Stand up'); } pd.classList.toggle('low', S.pad < 0.5); pd.classList.toggle('now', !!S.now); pd.children[1].children[0].style.clipPath = `inset(0 ${(100 - clamp(S.lift, 0, 1) * 100).toFixed(1)}% 0 0)`; } else hs.pd = 0;
    if (tch.on) { const tl = tr(S.mode === 'paddle' ? 'Stand up' : S.mode === 'air' ? 'Grab' : 'Load'); if (tl !== hs.tl) { hs.tl = tl; $('t-lab').textContent = tl; } tj.classList.toggle('now', !!S.now && P); }
  }
  KB.onChange(() => { hs.pd = 0; hintNow = ''; });

  // ---------- the loop ----------
  function sim(dt) { // dt: real seconds since the last picture
    const D = SF.DT; acc = Math.min(acc + dt * slow, 0.25);
    while (acc >= D) {
      acc -= D; if (mode === 'title') { SF.step(S, SF.bot(S, 0.9, B)); let end = S.over; for (const e of S.ev) { if (e.t === 'next' || e.t === 'fall') end = true; else V.event(e, S); } if (end) { behind(); $('fade').classList.remove('on'); break; } if (!dip && S.mode === 'out' && S.tm > 1.9) loop(); continue; }
      SF.step(S, S.over ? NONE : bot ? SF.bot(S, bot.k == null ? 0.9 : bot.k, bot) : input()); if (S.tubeNow > run.tube) run.tube = S.tubeNow; if (S.ev.length) events(); if (!S.over && ++tk % 12 === 0) goals({}); if (turn) { acc = 0; break; }
    }
  }
  let tk = 0;
  // too slow for this machine? On the title, with Graphics on Auto, step down to Medium or Low (that needs a reload). autores.js lowers the resolution
  // during a run, but it skips frames over 250 ms, so the slowest machines get theirs here
  function toLow() { // in the middle of a run: the same wave and surfer drawn the light way, on a fresh canvas, behind a short fade
    const back = mode, old = V; mode = 'load'; pS = -1e9; $('fade').classList.add('on'); setTimeout(() => {
      const c = $('gl'), n = c.cloneNode(false); c.replaceWith(n); try { if (old.dispose) old.dispose(); if (old.R && old.R.forceContextLoss) old.R.forceContextLoss(); } catch (e) {} q = 0; view(n); V.wave(S.W); mode = back; last = 0; pN = -4; pT = 0; pS = 0; $('fade').classList.remove('on'); if (mode === 'play' && (away || document.hidden)) pause();
    }, 130);
  }
  const canStep = () => q > 0 && TIER[save.set.gfx] == null && !Q.has('gfx');
  let pN = -6, pT = 0, pS = 0;
  function pace(dt) {
    if (document.hidden || dt <= 0 || dt > 3 || turn || (TEST && !Q.has('pace'))) return; if (++pN <= 0) return; pT += dt; if (pT < 1 || pN < 3) return; const ms = pT / pN * 1000; pT = pN = 0; pS = ms > 60 ? pS + 1 : 0; if (pS < 2) return;
    if (mode === 'play' && !S.over && canStep() && ms > 90) { save.slow = 2; store(); toLow(); } else if (mode === 'title' && scr === 'title' && canStep()) { save.slow = Math.min(2, (save.slow || 0) + (ms > 130 ? 2 : 1)); store(); pS = -1e9; let ok = false; try { ok = JSON.parse(localStorage.getItem(KEY)).slow === save.slow; } catch (e) {} if (ok) location.reload(); }
    else if (ms > 240 && V.R && V.R.getPixelRatio() > 0.3) { V.R.setPixelRatio(V.R.getPixelRatio() * 0.75); pS = 0; }
  }
  function frame(t) { if (window.__sfStop) return; requestAnimationFrame(frame); if (!last) last = t; let dt = (t - last) / 1000; last = t; pace(dt); tick(clamp(dt, 0, 0.25)); } // down to 4 frames a second the surfer still moves at full speed
  function tick(dt) {
    pads = gamepad(); if (mode === 'load') return;
    if (turn && mode === 'play') { turn.t += dt; if (!turn.done) { if (turn.t < 0.17) return; turn.done = 1; wave(); if (!turn.same) placeName(); $('fade').classList.remove('on'); last = 0; } else turn = null; hud(false, dt); V.update(S, 0, mode, 1); V.render(); return; } // the old wave stays up until the fade has covered it
    if (mode === 'play') {
      if (S.over) { over += dt; slow += (1 - slow) * (over > 0.4 ? 1 - Math.exp(-4 * dt) : 0); } sim(dt); if (turn) return;
      if (S.over) { hud(false, dt); if (over > 2.6) { mode = 'over'; over = 0; $('hud').hidden = true; $('touch').hidden = true; show('over'); } } else { teach(dt); hud(false, dt); }
    } else if (mode === 'title' || mode === 'over') sim(dt); // the sea keeps moving behind the menus
    if (mode === 'pause') dt = 0; V.update(S, dt * slow, mode, clamp(acc / SF.DT, 0, 1)); V.render(); A.tick(S, mode, dt);
  }

  // ---------- screens ----------
  const ui = $('ui'); let tab = 'r';
  const btn = (cls, text, fn, more) => { const b = el('button', cls), t = el('span', '', text); b.append(t); if (more) b.append(el('small', '', more)); b.onclick = () => { A.start(); A.click(); fn(); }; return b; };
  const use = (id, cls, box) => { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#' + id); s.setAttribute('viewBox', box); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); s.append(u); return s; };
  const goalList = (did, max) => { const u = el('ul', 'goals'), add = (g, ok) => { if (u.children.length < (max || 9)) u.append(el('li', ok ? 'ok' : '', tr(g.text, gv(g)))); }; (did || []).slice(-3).forEach((id) => add(SF.GOALS.find((g) => g.id === id), true)); if (did !== null) SF.openGoals(save.done).forEach((g) => add(g, false)); return u; };
  const itemName = ([k, i]) => ({ r: SF.RIDERS, o: SF.OUTFITS, b: SF.BOARDS })[k][i].n, lvText = () => { const n = SF.GOALS.filter((g) => save.done[g.id]).length, l = SF.level(save.done); return l >= SF.LEVELS.length ? tr('Every goal done') : tr('Next unlock in {n}', { n: 3 - n % 3 }) + ': ' + tr(itemName(SF.LEVELS[l])); };
  function show(n) {
    scr = n; ui.textContent = ''; document.body.classList.toggle('menu', !!n); document.body.classList.toggle('home', n === 'title'); V.side = n ? 1 : 0; if (!n) return; ui.setAttribute('data-noi18n', '');
    const s = el('div', n === 'title' ? 'scr title' : 'scr'), p = n === 'title' ? s : el('section', 'in'); if (p !== s) { const sh = el('div', 'sheet'); sh.append(p); s.append(sh); } ui.append(s);
    const H = (t) => p.append(el('h2', '', t)), acts = (...b) => { const a = el('div', 'act'); a.append(...b); p.append(a); return a; }, back = () => btn('b2', tr('Back'), () => show('title')), surf = () => btn('go', tr('Surf'), () => begin(''));
    if (n === 'title') {
      const top = el('div', 'top'), h = el('h1'); h.setAttribute('aria-label', 'Greenroom'); h.append(use('word', 'w2', '0 0 2150 482'), use('word', 'w1', '0 0 2150 482')); top.append(h, el('p', 'sub', tr('Surfers call the inside of a breaking wave the green room. Paddle in, stand up, and see how long you can stay.')));
      const f = el('div', 'foot'), l = el('div'), a = el('div', 'act'), db = save.day[today()], k = el('div', 'links'); a.append(surf(), btn('b2', tr('Today\'s swell'), () => show('daily'), db ? num(db) : ''));
      for (const [t, w] of [['Surfer', 'gear'], ['How to play', 'how'], ['Settings', 'settings']]) k.append(btn('lnk', tr(t), () => show(w))); const br = el('a', 'lnk', 'Back Room'); br.href = '/e63334287a3deaa3/'; k.append(br); l.append(a, k);
      const g = el('div', 'next'); g.append(el('h3', '', tr('Try next')), goalList()); f.append(pic('M0 34C160 4 330 0 520 22S900 66 1100 44S1330 6 1440 14V400H0Z', '0 0 1440 400', 'band', 'none'), pic('M0 34C160 4 330 0 520 22S900 66 1100 44S1330 6 1440 14', '0 0 1440 400', 'line', 'none'), l, g); s.append(top, f);
    } else if (n === 'over') {
      const w = WHY[S.why] || WHY.deep; H(tr(w[0])); p.append(el('p', 'tip', tr(w[1]))); const b = el('div', 'big'); b.append(el('b', '', num(S.score))); b.append(kept ? el('span', 'note', tr('Test run, not saved')) : run.newS && run.bestS ? el('span', 'new', tr('New best')) : run.daily && run.newD ? el('span', 'new', tr('Your best today')) : el('span', 'note', save.best.s && !run.newS ? tr('Best {n}', { n: num(save.best.s) }) : tr('points'))); p.append(b);
      const r = el('div', 'row'); for (const [t, v, m] of [['Best move', S.best.n ? moveName(S.best.n) : '–', S.best.p ? '+' + num(S.best.p) : ''], ['Waves ridden', num(S.waves)], ['Distance', num(S.dist) + ' m'], ['Longest barrel', run.tube > 0.15 ? secs(run.tube) : '–'], ['Top speed', num(S.top * 3.6) + ' km/h'], ['Best multiplier', '×' + S.maxMult]]) { const d = el('div'); d.append(el('span', '', tr(t)), el('b', '', v)); if (m) d.lastChild.append(el('small', '', m)); r.append(d); } p.append(r);
      const lv = SF.level(save.done), nw = el('div', 'nws'); if (lv > run.lv0) p.append(nw); for (let i = run.lv0; i < lv; i++) nw.append(el('p', 'new', tr('Unlocked: {n}', { n: tr(itemName(SF.LEVELS[i])) }))); if (!kept) p.append(goalList(run.did, lv > run.lv0 ? 3 : 4)); if (!kept && lv < SF.LEVELS.length) p.append(el('p', 'note', lvText()));
      acts(btn('go', tr('Surf again'), () => begin(run.daily)), run.daily ? btn('b2', tr('Today\'s swell'), () => home('daily')) : btn('b2', tr('Surfer'), () => home('gear')), btn('b2', tr('Menu'), home));
    } else if (n === 'pause') { H(tr('Paused')); const b = el('div', 'big'); b.append(el('b', '', num(S.score)), el('span', 'note', tr(run.daily ? 'Today\'s swell' : 'points'))); p.append(b, el('h3', '', tr('Try next')), goalList()); if (run.did.length) p.append(el('h3', '', tr('Done this run')), goalList(run.did, Math.min(3, run.did.length))); acts(btn('go', tr('Keep surfing'), resume), btn('b2', tr('Start again'), () => { bank(); mode = 'over'; begin(run.daily); }), btn('b2', tr('Menu'), home)); }
    else if (n === 'how') {
      H(tr('How to play')); const u = el('ul', 'how'), Lk = tch.on ? [['Left thumb', 'Up paddles, and later goes faster. Down slows you. Sideways turns: toward the wave climbs, away from it drops. In the air, sideways spins and up or down flips.'], ['Button', 'Press it to stand up. Hold it while you climb and let go at the top for an air. Hold it in the air to grab the board.']] : [[['up'], 'Paddle. Once you\'re up: go faster. In the air: frontflip. Let go and it finishes'], [['jump'], 'Stand up. Then hold it while you climb and let go at the top for an air. Hold it in the air to grab'], [['left', 'right'], 'Turn. Toward the wave climbs, away from it drops. In the air: spin. Let go before you land'], [['down'], 'Slow down, to let the barrel cover you. In the air: backflip']];
      for (const [k, t] of Lk) { const l = el('li'), c = el('span', 'ks'); if (typeof k === 'string') c.append(el('b', '', tr(k))); else for (const i of k) c.append(el('kbd', '', tr(KB.short(i)))); l.append(c, el('span', '', tr(t))); u.append(l); } p.append(u);
      const r = el('div', 'legend'); r.append(el('h3', '', tr('The strip at the top is the wave ahead of you'))); const g = el('div', 'secs'); for (const [k, t] of [['wall', 'Room for turns'], ['bowl', 'Steep: the best snaps'], ['barrel', 'It throws over. Slow down and let it cover you'], ['ramp', 'Lifts you for airs'], ['fat', 'Turn back to the foam'], ['race', 'Go. The foam is quick here']]) { const d = el('div', 'k-' + k); d.append(pic(SEC[k][2], '0 0 36 24'), el('b', '', tr(SEC[k][0])), el('span', '', tr(t))); g.append(d); } r.append(g); p.append(r);
      for (const t of ['Clean new moves raise the multiplier, until its bar runs dry or you get too close to the foam. The same move over and over scores next to nothing.', 'Stay ahead of the foam. If one edge of the screen goes dark, it\'s right behind you. One wipeout ends the run.']) p.append(el('p', '', tr(t))); acts(surf(), back());
    } else if (n === 'settings') {
      H(tr('Settings')); const row = (t, e) => { const r = el('div', 'opt'); r.append(el('span', '', tr(t)), e); p.append(r); }, rng = (k, t) => { const i = document.createElement('input'), v = () => i.style.setProperty('--v', i.value * 100 + '%'); i.type = 'range'; i.min = 0; i.max = 1; i.step = 0.05; i.value = save.set[k]; v(); i.setAttribute('aria-label', tr(t)); i.oninput = () => { save.set[k] = +i.value; v(); A.start(); A.volume({ [k]: +i.value }); store(); }; row(t, i); }; rng('music', 'Music'); rng('sfx', 'Sounds');
      const seg = (t, os, on, fn) => { const g = el('div', 'seg'); os.forEach(([v, l]) => { const b = btn('', tr(l), () => fn(v)); b.setAttribute('aria-pressed', on === v); g.append(b); }); row(t, g); };
      seg('Graphics', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], TIER[save.set.gfx] == null ? 'auto' : save.set.gfx, (v) => { if (v === save.set.gfx) return; save.set.gfx = v; save.slow = 0; store(); location.reload(); }); seg('Camera', [[false, 'Full'], [true, 'Calm']], !!save.set.calm, (v) => { save.set.calm = v; V.calm = v; store(); show('settings'); });
      if (PRE) { seg('Unlock everything', [[false, 'Off'], [true, 'On']], !!kept, (v) => { testing(v); V.wear(save.kit); show('settings'); }); if (kept) { const e = el('select'); e.setAttribute('aria-label', tr('Start at')); SF.PLACES.forEach((q2, i) => { const o = el('option', '', tr(q2.n)); o.value = i; o.selected = i === test.at; e.append(o); }); e.onchange = () => { test.at = +e.value; store(); }; row('Start at', e); p.append(el('p', 'note', tr('For testing: these runs don\'t count toward bests or goals.'))); } }
      const lg = el('span'); lg.setAttribute('data-lang-toggle', ''); row('Language', lg); if (L) L.apply(p); acts(btn('go', tr('Done'), () => show('title')), ...(tch.on ? [] : [btn('b2', tr('Change keys'), () => KB.open())]));
    } else if (n === 'gear') {
      H(tr('Surfer')); p.append(el('p', 'tip', kept ? tr('Everything is unlocked for testing. Your own unlocks are untouched.') : lvText())); const t = el('div', 'tabs'); for (const [k, l] of [['r', 'Surfers'], ['o', 'Suits'], ['b', 'Boards']]) { const b = btn('', tr(l), () => { tab = k; show('gear'); }); b.setAttribute('aria-pressed', tab === k); t.append(b); } p.append(t); const g = el('div', 'items is-' + tab);
      ({ r: SF.RIDERS, o: SF.OUTFITS, b: SF.BOARDS })[tab].forEach((it, i) => { const ok = kept || SF.has(save.done, tab, i) || (TEST && Q.has('all')), b = btn('', tr(it.n), () => { save.kit[tab] = i; store(); V.wear(save.kit); show('gear'); }); b.prepend(swatch(tab, it)); if (!ok) { b.disabled = true; b.append(el('small', '', tr('{n} goals', { n: (SF.LEVELS.findIndex((l) => l[0] === tab && l[1] === i) + 1) * 3 }))); } b.setAttribute('aria-pressed', save.kit[tab] === i); g.append(b); }); p.append(g); acts(surf(), back());
    } else if (n === 'daily') {
      const day = today(), mine = save.day[day]; H(tr('Today\'s swell')); p.append(el('p', 'tip', tr('The same set of waves for everyone, until midnight. Surf it as often as you like. Your best today is kept in this browser.'))); const b = el('div', 'big'); if (mine) b.append(el('b', '', num(mine))); b.append(el('span', 'note', tr(mine ? 'Your best today' : 'You haven\'t surfed it yet.'))); p.append(b); acts(btn('go', tr('Surf today\'s swell'), () => begin(day)), back());
    }
    const go = s.querySelector('.go'); if (go && n !== 'title' && !tch.on) go.focus({ preventScroll: true });
  }
  // the pictures in the gear list, from the thing's own colours: any hex colour it lists, first ones first
  const hues = (o, out = []) => { for (const k in o) { const v = o[k]; if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) { if (!out.includes(v)) out.push(v); } else if (v && typeof v === 'object' && !Array.isArray(v)) hues(v, out); } return out; };
  function swatch(k, it) { const c = hues(it), s = el('span', 'sw'); if (k === 'r') { const h = (it.hair && it.hair.color) || c[1], i = el('i'); i.style.background = it.skin || c[0]; i.style.setProperty('--h', h); s.append(i); } else c.slice(0, k === 'b' ? 3 : 4).forEach((x) => { const i = el('i'); i.style.background = x; s.append(i); }); return s; }
  document.addEventListener('backroom:lang', () => { if (S) reader(S.W); hs.pd = 0; hintNow = ''; if (scr) show(scr); });

  // ---------- off we go ----------
  if (Q.has('kit') && TEST) { save.kit = Object.assign(save.kit, JSON.parse(Q.get('kit'))); V.wear(save.kit); } A.volume({ music: save.set.music, sfx: save.set.sfx }); behind(); show('title'); tick(0.016); setTimeout(() => $('load').classList.add('off'), 60); requestAnimationFrame(frame);
  if (TEST) window.__sf = { get S() { return S; }, set S(s) { S = s; }, get mode() { return mode; }, get scr() { return scr; }, get save() { return save; }, get run() { return run; }, get test() { return test; }, get kept() { return kept; }, get V() { return V; }, get q() { return q; }, get turn() { return turn; }, get slow() { return slow; }, keys, KB, testing, tick, begin, home, show, pause, resume, hud, teach, toLow, set bot(b) { bot = b; }, get bot() { return bot; }, input: null };
})();
