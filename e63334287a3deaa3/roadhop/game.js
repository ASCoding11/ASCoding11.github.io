/*
 * Road Rascals: the game around the rules. The loop, input, menus, missions, coins, rounds and results.
 * Saved in this browser: roadhop:save (see blank()), roadhop:name, keys under keybinds:roadhop, roadhop:posted (the last
 * day this browser put on the daily ranking).
 */
(function () {
  'use strict';
  var R = window.RHCore, CAST = window.RHCast, LIST = CAST.LIST, S = window.RHSound, N = window.RHNet, M = window.RHModels, $ = function (id) { return document.getElementById(id); };
  var TEST = !!navigator.webdriver, TOUCH = window.matchMedia('(hover: none) and (pointer: coarse)').matches, L10 = window.BackRoomLang;
  function T(s, v) { return L10 ? L10.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); }
  function num(n) { return Number(n).toLocaleString(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function stat(fn, k, v) { if (!TEST && window.BackRoomStats) try { BackRoomStats[fn](k, v); } catch (e) {} }
  if (TOUCH) document.body.classList.add('touch');

  // ---------------- What is saved ----------------
  function blank() { return { v: 1, coins: 0, own: ['basil'], ch: 'basil', best: 0, runs: 0, rows: 0, worlds: 0, wins: 0, n: {}, mis: null, done: {}, day: null, streak: 0, lastDay: 0, set: { fx: 1, mu: 1, gfx: null, ghost: 1 }, lvl: 1, mode: 'race', seen: 0 }; }
  function load() {
    var o = blank(), s = null; try { s = JSON.parse(localStorage.getItem('roadhop:save')); } catch (e) {} if (!s || typeof s !== 'object') return o;
    ['coins', 'best', 'runs', 'rows', 'worlds', 'wins', 'streak', 'lastDay', 'lvl', 'seen'].forEach(function (k) { if (s[k] >= 0 && isFinite(s[k])) o[k] = Math.floor(s[k]); });
    if (Array.isArray(s.own)) s.own.forEach(function (id) { if (o.own.indexOf(id) < 0 && CAST.by(id).id === id) o.own.push(id); }); if (o.own.indexOf(s.ch) >= 0) o.ch = s.ch;
    ['n', 'done'].forEach(function (k) { if (s[k] && typeof s[k] === 'object') for (var q in s[k]) if (s[k][q] >= 0) o[k][q] = +s[k][q]; });
    if (Array.isArray(s.mis)) o.mis = s.mis.filter(function (m) { return m && MIS[m.k] && m.t >= 0; }).map(function (m) { return { k: m.k, t: m.t | 0, p: +m.p || 0 }; });
    if (s.day && s.day.d && s.day.s >= 0) o.day = { d: s.day.d, s: s.day.s | 0, rp: String(s.day.rp || ''), sent: s.day.sent | 0 }; if (s.set) for (var k in o.set) if (s.set[k] === 0 || s.set[k] === 1) o.set[k] = s.set[k]; if (s.mode === 'stand') o.mode = 'stand'; o.lvl = Math.min(2, o.lvl); return o;
  }
  // Missions: [what, how many at each level, one run only]. cur(p) reads it from the run being played.
  var MIS = {
    row: ['Reach row {n} in one run', [25, 45, 70, 100, 140, 190, 250], 1], coin1: ['Pick up {n} coins in one run', [5, 9, 14, 20, 28], 1], close1: ['Have {n} close calls in one run', [2, 4, 7, 11], 1],
    road: ['Cross {n} road lanes', [40, 120, 300, 700, 1500]], log: ['Land on {n} boats and rafts', [15, 40, 100, 250, 600]], rail: ['Cross {n} railways', [5, 15, 40, 100, 250]], light: ['Cross {n} lanes with traffic lights', [8, 25, 70, 180]],
    ice: ['Slide across {n} ice tiles', [10, 40, 120, 300]], sand: ['Hop over {n} quicksand tiles', [10, 40, 120, 300]], float: ['Land on {n} pontoons', [8, 30, 90, 220]], fly: ['Take off from {n} launch pads', [2, 8, 20, 50]], belt: ['Cross {n} walkways', [4, 15, 40, 100]],
    daily: ['Play the daily course on {n} days', [1, 3, 7, 14, 30]], race: ['Finish {n} races', [1, 4, 10, 25, 60]], win: ['Win {n} rounds', [1, 4, 10, 25, 60]], shove: ['Shove {n} rivals', [3, 12, 40, 100]], world: ['See {n} worlds', [2, 3, 4, 5]]
  };
  var ORDER = ['row', 'road', 'coin1', 'race', 'log', 'daily', 'close1', 'rail', 'win', 'ice', 'light', 'shove', 'world', 'sand', 'float', 'belt', 'fly'];
  function misGoal(m) { return MIS[m.k][1][m.t]; }
  function misPay(m) { return 25 + m.t * 20; }
  function fillMis() {
    if (!sv.mis) sv.mis = []; sv.mis = sv.mis.filter(function (m) { return !m.ok; });
    var tries = 0; while (sv.mis.length < 3 && tries++ < 40) { var best = null, bt = 99; ORDER.forEach(function (k, i) { var t = sv.done[k] || 0; if (t >= MIS[k][1].length || sv.mis.some(function (m) { return m.k === k; })) return; if (t + i / 100 < bt) { bt = t + i / 100; best = k; } }); if (!best) break; sv.mis.push({ k: best, t: sv.done[best] || 0, p: 0 }); }
  }
  var sv = load(); if (sv.set.gfx === null) sv.set.gfx = TOUCH ? 0 : 1; fillMis();
  // "Unlock everything", for the owners' tests, only while the game is a preview: every character, and a choice of world.
  // While it is on nothing is saved or put on the ranking, so turning it off gives back the real save untouched.
  // roadhop:tester holds { w: world or -1, ch }.
  var TR = null; if (window.RH_PREVIEW) try { TR = JSON.parse(localStorage.getItem('roadhop:tester')); } catch (e) {}
  function unlockAll() { sv.own = LIST.map(function (c) { return c.id; }); if (sv.own.indexOf(TR.ch) >= 0) sv.ch = TR.ch; if (!(TR.w >= 0 && TR.w < 5)) TR.w = -1; }
  function keepTR() { try { if (TR) localStorage.setItem('roadhop:tester', JSON.stringify({ w: TR.w, ch: sv.ch })); else localStorage.removeItem('roadhop:tester'); } catch (e) {} }
  function setTR(on) { TR = on ? { w: -1, ch: sv.ch } : null; if (on) unlockAll(); else { var o = load(); for (var k in o) sv[k] = o[k]; if (sv.set.gfx === null) sv.set.gfx = TOUCH ? 0 : 1; fillMis(); } keepTR(); }
  function home() { return TR && TR.w >= 0 ? TR.w : CAST.by(sv.ch).start || 0; }
  function anyWorld() { return TR && TR.w >= 0 ? TR.w : Math.floor(Math.random() * 5); }
  if (TR) unlockAll();
  // Every save first takes over what another tab has done better since this one read it: the best, and the best of today.
  function catchUp() {
    if (TR) return; var o = load(), d = o.day, m = sv.day; if (o.best > sv.best) sv.best = o.best;
    if (d && d.d === N.day() && (!m || m.d !== d.d || d.s > m.s || (d.s === m.s && d.sent))) sv.day = d;
  }
  function save() { if (TR) { keepTR(); return; } catchUp(); try { localStorage.setItem('roadhop:save', JSON.stringify(sv)); } catch (e) {} }

  // ---------------- State ----------------
  var V = new window.RHView($('cv')), G = { mode: 'menu', Rn: null, me: null, acts: [], bots: [], ghost: null, paused: false, over: 0, acc: 0, menu: 1, day: 0, duo: null, res: false, lvl: 1, spec: null };
  V.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; V.setQuality(!!sv.set.gfx);
  S.set(!!sv.set.fx, !!sv.set.mu); if (!sv.set.fx && !sv.set.mu) document.body.classList.add('muted');
  if (N.rules) N.v = R.RULES || 1;         // which rules this copy can play, told to the room; each file may be cached at a different age
  function chIdx() { return CAST.idx(sv.ch); }
  function clearActs() { V.actors.slice().forEach(function (a) { a.kill(); }); G.acts = []; }
  function actFor(p, ch, o) { var a = V.actor(ch, o); a.p = p; G.acts.push(a); return a; }
  var KB = window.Keybinds.create({ game: 'roadhop', actions: [
    { id: 'p1f', label: 'Forward', keys: ['KeyW'] }, { id: 'p1l', label: 'Left', keys: ['KeyA'] }, { id: 'p1b', label: 'Back', keys: ['KeyS'] }, { id: 'p1r', label: 'Right', keys: ['KeyD'] },
    { id: 'p2f', label: 'Forward (player 2)', keys: ['ArrowUp'] }, { id: 'p2l', label: 'Left (player 2)', keys: ['ArrowLeft'] }, { id: 'p2b', label: 'Back (player 2)', keys: ['ArrowDown'] }, { id: 'p2r', label: 'Right (player 2)', keys: ['ArrowRight'] },
    { id: 'pause', label: 'Pause', keys: ['Escape', 'KeyP'], fixed: true }], classes: { button: 'sign btn', primary: 'sign yellow btn' } });
  var DIRS = [['p1f', 0, 0], ['p1r', 1, 0], ['p1b', 2, 0], ['p1l', 3, 0], ['p2f', 0, 1], ['p2r', 1, 1], ['p2b', 2, 1], ['p2l', 3, 1]];

  // ---------------- Starting things ----------------
  function fresh(o) {       // a new run of any kind: course, players, bodies
    clearActs(); if (!o.rules) o.rules = R.RULES; G.Rn = R.newRun(o); G.me = null; G.bots = []; G.ghost = null; G.acc = 0; G.over = 0; G.res = false; G.spec = null; G.world = -1; G.paused = false; G.warned = 0; G.best0 = sv.best;
    show('res', false); $('order').hidden = true; $('msg').innerHTML = ''; $('hint').hidden = true;
    var fx = CAST.by(sv.ch).fx || ''; V.setCourse(G.Rn.C, fx); V.setMarkers([]);
  }
  function mine(p, ch) { p.ev = []; var a = actFor(p, ch == null ? chIdx() : ch); a.me = 1; return a; }
  function startMenu() {
    G.mode = 'menu'; document.body.classList.add('menu'); document.body.classList.remove('playing'); fresh({ seed: (Math.random() * 4294967296) >>> 0, world: home() }); G.me = G.Rn.ps[0]; mine(G.me); G.me.dir = 2; G.acts[0].rot = Math.PI; G.menu = 1; G.snap = 1; markBest(); drawMenu(); G.Rn.i = Math.floor(Math.random() * 3000);
  }
  function markBest() { if (sv.best > 5) V.setMarkers([{ row: sv.best, label: T('Your best {n}', { n: sv.best }), color: '#0d6b52' }]); }
  function play() {
    document.body.classList.remove('menu'); document.body.classList.add('playing'); S.boot(); S.music(G.Rn.C.lane(0).w); hud(true); G.misCur = {}; G.bumps = 0; G.bonus = 0;
    if (sv.runs < 3 && (G.mode === 'endless' || G.mode === 'daily')) hint(TOUCH ? T('Tap to hop. Swipe to go another way.') : T('Hop with the arrow keys or WASD'));
  }
  function startEndless() { if (G.mode === 'menu' && G.Rn && !G.over && G.me.hops === 0) { G.mode = 'endless'; G.me.dir = 0; } else { fresh({ seed: (Math.random() * 4294967296) >>> 0, world: home() }); G.mode = 'endless'; G.me = G.Rn.ps[0]; mine(G.me); markBest(); G.snap = 1; G.menu = 0; } play(); }
  function dayOpts(d) { var n = Math.floor(Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100) / 864e5); return { seed: R.hash('road-rascals-' + d), world: n % 5, rules: d < 20261224 ? 1 : 2 }; }      // the harder rules start with a new day, so runs already on the ranking still check out
  // The ranking is read again when it is over half a minute old, so the next go chases today's best as it is now.
  function startDaily() {
    resend(); if (!G.rank || Date.now() - (G.rank.at || 0) > 30000) loadRank();
    var d = N.day(), o = dayOpts(d); fresh(o); G.mode = 'daily'; G.day = d; G.me = G.Rn.ps[0]; mine(G.me); G.snap = 1; G.menu = 0;
    if (sv.day && sv.day.d !== d) sv.day = null; var marks = []; if (sv.day && sv.day.s > 4) marks.push({ row: sv.day.s, label: T('You today {n}', { n: sv.day.s }), color: '#0d6b52' });
    (G.rank && G.rank.day === d ? G.rank.list : []).filter(function (e) { return !e.me; }).slice(0, 3).forEach(function (e, i) { if (!marks.some(function (m) { return m.row === e.s; })) marks.push({ row: e.s, label: e.n + ' ' + e.s, color: ['#c77700', '#1c55a8', '#7d5bc7'][i] }); }); V.setMarkers(marks);
    var g = null; if (sv.set.ghost) { if (sv.day && sv.day.rp) g = { rp: sv.day.rp, ch: chIdx() }; var top = G.rank && G.rank.day === d && G.rank.list[0]; if (top && !top.me && (!sv.day || top.s > sv.day.s)) g = { rp: top.rp, ch: top.ch, n: top.n }; }
    if (g) { var P = R.player(o, g.rp); if (P.ok) { G.ghost = P; P.n = g.n; P.run.ps[0].id = 9; actFor(P.run.ps[0], g.ch, { ghost: true }); } }
    if (sv.lastDay !== d) { var y = N.day(Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100) - 864e5); sv.streak = sv.lastDay === y ? sv.streak + 1 : 1; sv.lastDay = d; var gift = Math.min(60, 15 + sv.streak * 5); sv.coins += gift; count('daily', 1); save(); toast(T('Day {d} in a row: +{n} coins', { d: sv.streak, n: gift })); }
    play();
  }
  var BOTN = ['Biscuit', 'Mop', 'Snap', 'Gus', 'Zest', 'Bernard', 'Quill', 'Truffle', 'Tofu', 'Dame Dot', 'Crumb', 'Clementine'];
  function botList(n, seed, not) { var r = R.rng(seed), a = [], out = []; BOTN.forEach(function (b) { if (b !== not) a.push(b); }); while (out.length < n) { var b = a.splice(Math.floor(r() * a.length), 1)[0], i = 0; LIST.forEach(function (c, k) { if (c.n === b) i = k; }); out.push(['b' + out.length, b, i]); } return out; }
  function startRound(mode, lvl) {       // you and five bots
    sv.mode = mode; sv.lvl = lvl; G.lvl = lvl; save(); var seed = (Math.random() * 4294967296) >>> 0, w = anyWorld();
    fresh({ seed: seed, world: w, mode: mode, n: 6, finish: mode === 'race' ? 60 : 0, one: mode === 'race', shoves: mode === 'stand' }); G.mode = mode; G.me = G.Rn.ps[0]; mine(G.me); G.me.nm = T('You');
    botList(5, seed, CAST.by(sv.ch).n).forEach(function (b, i) { var p = G.Rn.ps[i + 1]; p.nm = b[1]; p.ch = b[2]; p.ev = []; actFor(p, b[2]); var bt = R.newBot(seed + i, R.clamp([0.12, 0.45, 0.82][lvl] + (i - 2) * 0.07, 0, 1)); bt.next = 3 + Math.random() * 0.3; G.bots.push([p, bt]); });
    G.count = 3; G.go = 3; G.snap = 1; G.menu = 0; play();
  }
  function startDuo(again) {
    if (!again) G.duo = [0, 0]; var seed = (Math.random() * 4294967296) >>> 0; fresh({ seed: seed, world: anyWorld(), mode: 'stand', n: 2, shoves: true }); G.Rn.tow = 1; G.mode = 'duo'; G.me = G.Rn.ps[0]; var c2 = chIdx() === 1 ? 2 : 1;
    [chIdx(), c2].forEach(function (c, i) { var p = G.Rn.ps[i]; p.nm = T('Player {n}', { n: i + 1 }); p.ch = c; p.x = i ? 1 : -1; mine(p, c); }); G.count = 3; G.go = 3; G.snap = 1; G.menu = 0; play();
  }

  // ---------------- Pressing ----------------
  function open_() { return !!document.querySelector('.over:not([hidden]):not(#res)') || KB.busy(); }
  function press(dir, who) {
    if (open_() || G.paused) return; S.boot();
    if (G.mode === 'menu') { if (dir !== 0) return; startEndless(); }
    if (G.res) { if (performance.now() - G.resAt > 280 && G.mode !== 'online') again(); return; }
    var p = G.mode === 'duo' ? G.Rn.ps[who] : G.me; if (!p || !p.alive || G.over) return;
    if (G.go && G.Rn.t < G.go) return;
    if (R.pressRun(G.Rn, p, dir) && G.mode === 'online') tape(dir); if (G.mode === 'endless' || G.mode === 'daily') hideHint();
  }
  addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName || '')) return; var c = e.code, i;
    if (KB.busy()) return;
    if (/^Arrow|^Space$/.test(c) && !open_()) e.preventDefault(); if (e.repeat) return;
    if (KB.is('pause', c)) { if (!$('ovPause').hidden) resume(); else if (open_()) closeAll(); else if (G.mode !== 'menu') pause(); return; }
    if (c === 'KeyM' && !open_() && !DIRS.some(function (d) { return KB.is(d[0], c); })) { mute(); return; }
    if ((c === 'Space' || c === 'Enter') && !open_()) { if (document.activeElement && document.activeElement.tagName === 'BUTTON' && G.mode === 'menu' && document.activeElement !== document.body) return; if (G.res || G.mode === 'menu') { e.preventDefault(); if (G.res && G.mode !== 'online') { if (performance.now() - G.resAt > 280) again(); } else if (G.mode === 'menu') startEndless(); } else press(0, 0); return; }
    for (i = 0; i < DIRS.length; i++) if (KB.is(DIRS[i][0], c)) { press(DIRS[i][1], DIRS[i][2]); return; }
  });
  // Touch and mouse: a tap hops forward; a swipe hops that way the moment it is clear which way it goes.
  var touches = {};
  $('cv').addEventListener('pointerdown', function (e) { e.preventDefault(); S.boot(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); touches[e.pointerId] = { x: e.clientX, y: e.clientY, did: 0 }; });
  addEventListener('pointermove', function (e) { var q = touches[e.pointerId]; if (!q || (e.pointerType === 'mouse' && !e.buttons)) return; var dx = e.clientX - q.x, dy = e.clientY - q.y, lim = q.did ? 46 : 22; if (Math.abs(dx) < lim && Math.abs(dy) < lim) return; q.x = e.clientX; q.y = e.clientY; q.did = 1; press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy < 0 ? 0 : 2, 0); });
  addEventListener('pointerup', function (e) { var q = touches[e.pointerId]; delete touches[e.pointerId]; if (q && !q.did) press(0, 0); }); addEventListener('pointercancel', function (e) { delete touches[e.pointerId]; });
  document.addEventListener('visibilitychange', function () { S.hush(document.hidden || G.paused); if (document.hidden && /endless|daily|race|stand|duo/.test(G.mode) && !G.res && G.Rn.go) pause(); });

  // ---------------- Counting, missions, coins ----------------
  function count(k, n) { sv.n[k] = (sv.n[k] || 0) + n; bumpMis(k, n); }
  function bumpMis(k, n, most) { sv.mis.forEach(function (m) { if (m.k !== k || m.ok) return; m.p = most ? Math.max(m.p, n) : m.p + n; checkMis(m, m.p); }); }
  function checkMis(m, v) { if (m.ok || v < misGoal(m)) return; m.ok = 1; sv.done[m.k] = m.t + 1; sv.coins += misPay(m); G.earned = (G.earned || 0) + misPay(m); hud(true); toast(T('Mission done: {m} +{n} coins', { m: T(MIS[m.k][0], { n: num(misGoal(m)) }), n: misPay(m) })); S.win(); save(); }
  function live() {         // missions finish the moment they are done, not at the end of the run
    var p = G.me; if (!p || G.mode === 'menu') return; var c = { row: p.best, coin1: p.coins, close1: p.n.close, road: p.n.road, log: p.n.log, rail: p.n.rail, light: p.n.light, ice: p.n.ice, sand: p.n.sand, float: p.n.float, fly: p.n.fly, belt: p.n.belt, shove: p.n.shove };
    if (G.mode !== 'endless' && G.mode !== 'daily') { delete c.row; } sv.mis.forEach(function (m) { if (!m.ok && c[m.k] != null) checkMis(m, MIS[m.k][2] ? c[m.k] : m.p + c[m.k]); });
  }
  function bank() {         // the end of a run or round: add up what it counted
    var p = G.me; if (!p || p.banked) return; p.banked = 1; ['road', 'log', 'rail', 'light', 'ice', 'sand', 'float', 'fly', 'belt', 'shove'].forEach(function (k) { if (p.n[k]) { sv.n[k] = (sv.n[k] || 0) + p.n[k]; sv.mis.forEach(function (m) { if (m.k === k && !m.ok) m.p += p.n[k]; }); } });
    sv.coins += p.coins; sv.rows += p.best; sv.runs++; fillMis();
  }
  function earn() {         // characters that are earned, not bought
    var got = []; LIST.forEach(function (c) { if (!c.deed || sv.own.indexOf(c.id) >= 0) return; if ((c.deed === 'w5' && sv.worlds === 31) || (c.deed === 'win10' && sv.wins >= 10) || (c.deed === 'row250' && sv.best >= 250)) { sv.own.push(c.id); got.push(c); } }); return got;
  }

  // ---------------- The loop ----------------
  var evs = [];
  function step() {
    var Rn = G.Rn, i; Rn.busy = 0;
    if (!G.go || Rn.t >= G.go) for (i = 0; i < G.bots.length; i++) R.stepBot(Rn, G.bots[(i + Rn.i) % G.bots.length][0], G.bots[(i + Rn.i) % G.bots.length][1]);
    R.stepRun(Rn); if (G.ghost) G.ghost.step();
    for (i = 0; i < G.acts.length; i++) { var a = G.acts[i], p = a.p; if (p.ev && p.ev.length) { evs = p.ev; p.ev = []; if (G.onEv) G.onEv(p, evs); evs.forEach(function (e) { event(a, p, e); }); } }
  }
  function near(p) { return p === G.me ? 1 : Math.max(0, 0.5 - Math.abs(R.posZ(p) - G.fz) * 0.05); }
  function event(a, p, e) {
    var me = !!a.me, v = me ? 1 : near(p), l = G.Rn.C.lane(p.r), x = R.posX(p), z = -R.posZ(p);
    switch (e.e) {
      case 'hop': if (me && G.bumps) { G.bumps = 0; hideHint(); } if (v > 0.05) S.hop(a.c.voice, e.a, v); if (me && a.c.fx === 'sparkle') V.burst(x, 0.2, z, 4, { c: ['#ffc93c', '#fff3b8'], up: 2, sp: 0.8, s: 0.08 }); break;
      case 'shoved': V.burst(x, 0.4, z, 8, { c: ['#fbf7ee', '#ffc93c'], up: 2 }); if (me) { S.shove(); V.shake = Math.max(V.shake, 0.25); if (p.by != null && G.Rn.ps[p.by] && G.Rn.ps[p.by].nm) toast(T('{n} shoved you!', { n: G.Rn.ps[p.by].nm }), 1100); } break;
      case 'shove': if (me) { S.shove(); live(); } break;
      case 'bump': if (me) { S.bump(); if (++G.bumps > 1 || sv.runs < 3) hint(TOUCH ? T('Something’s in the way. Swipe to go round it.') : T('Something’s in the way. Go round it.')); } break;
      case 'row': if (me) { if ((G.mode === 'endless' || G.mode === 'daily') && G.Rn.C.lane(e.a).gate) { G.bonus += 10; sv.coins += 10; } hud(); live(); if (G.mode === 'endless' && G.best0 > 5 && e.a === G.best0 + 1) { S.best(); toast(T('New best!'), 1300); } if (G.mode === 'daily' && sv.day && e.a === sv.day.s + 1 && sv.day.s > 4) { S.best(); toast(T('Best today!'), 1300); } } land(a, p, l, me); break;
      case 'log': if (me) S.land(l.w === 4 ? 'metal' : 'wood'); V.land(a); if (l.w !== 4) V.burst(x, -0.1, z, 4, { c: ['#ffffff', '#bdeaff'], up: 1.6, sp: 1.4, s: 0.08, life: 0.35 }); break;
      case 'touch': V.land(a, 1); if (me) S.land('soft'); V.burst(x, 0.05, z, 10, { c: ['#fbf7ee', '#c3bfe4'], up: 1.6, sp: 2.4 }); break;
      case 'fly': if (v > 0.1) S.fly(); V.burst(x, 0.1, z, 14, { c: ['#57e389', '#ffffff'], up: 3 }); if (me) live(); break;
      case 'glide': if (me) S.land('ice'); V.burst(x, 0, z, 2, { c: ['#ffffff', '#d6f2ff'], up: 0.9, sp: 0.8, s: 0.08, life: 0.35 }); break;
      case 'stop': V.land(a); break;
      case 'coin': if (me) { S.coin(e.a); hud(); live(); V.burst(x, 0.5, z, e.a > 1 ? 18 : 6, { c: ['#ffc21f', '#ffe27a'], up: 3 }); } break;
      case 'close': if (me) { S.close(); live(); V.burst(x, 0.3, z, 3, { c: ['#ffffff'], up: 1 }); } break;
      case 'die': if (v > 0.05 || me) S.die(p.dk, l.w); if (me) G.diedAt = G.Rn.t; if (p.by != null && G.Rn.t - (p.byT || 0) < 1.6 && G.Rn.ps[p.by] === G.me && G.me !== p) toast(T('You shoved {n} out!', { n: p.nm }), 1500); break;
      case 'back': V.land(a, 1); break;
    }
    if ((e.e === 'row' || e.e === 'touch') && a.c.fx === 'bloom' && l.k === 'grass') V.bloom(p.x, p.r);
  }
  function land(a, p, l, me) { V.land(a); if (me) S.land(l.k === 'ice' ? 'ice' : l.k === 'belt' || l.k === 'rail' ? 'metal' : l.k === 'float' || l.k === 'pads' ? 'wood' : 'soft'); if (l.k === 'grass' || l.k === 'sand') V.burst(R.posX(p), 0.03, -R.posZ(p), 3, { c: [M.WORLDS[l.w].a2, M.WORLDS[l.w].edge], up: 1, sp: 1, s: 0.08, life: 0.3 }); }

  function sounds(f) {       // what is near the player: a train coming, the sweeper behind, a car bearing down
    var C = G.Rn.C, t = G.Rn.t, r, l, q, i, d; if (!S.ready || G.mode === 'menu') { S.brush(0); return; }
    for (r = Math.max(0, f.r - 3); r <= f.r + 5; r++) { l = C.lane(r); d = 1 - Math.abs(r - f.r) * 0.16; if (l.k === 'rail') { q = R.trainAt(l, t); if (q.warn && d > 0) S.bell(d); if (q.on && Math.abs(q.x) < 12 && d > 0) S.train(d); } }
    l = C.lane(f.r); if ((l.k === 'road' || l.k === 'light') && G.me && G.me.alive) for (i = 0; i < l.cars.length; i++) { d = (G.me.x - R.carX(l, i, t)) * l.dir - l.cars[i].n / 2; if (d > 0 && d < 1.6 + l.v * 0.3 && !(l.k === 'light' && R.lightAt(l, t) === 'stop')) { S.honk(l.cars[i].n, d); break; } }
    S.brush(G.Rn.mode !== 'race' && G.Rn.go !== 0 && G.me ? R.clamp(1 - (f.fr - G.Rn.sweep) / 6.5, 0, 1) : 0);
  }

  var last = 0, F = { taken: null };
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; tick(dt);
  }
  function tick(dt) {
    var Rn = G.Rn, i, a, p; if (!Rn) return;
    if (G.mode === 'online' && G.t0) { var want = (N.now() - G.t0) / 1000, n = 0; while (Rn.t + R.STEP <= want && n++ < 2400) step(); if (G.netFrame) G.netFrame(); }
    else if (!G.paused) { G.acc += dt; while (G.acc >= R.STEP) { G.acc -= R.STEP; step(); } }
    var t = Rn.t + (G.paused || G.mode === 'online' ? 0 : G.acc), vdt = G.paused ? 0 : dt;
    if (G.go) countdown(Rn.t);
    // who the camera follows: you, or whoever leads once you're out
    var f = G.me; if (G.mode === 'duo') { var A = Rn.ps[0], B = Rn.ps[1]; f = !A.alive ? B : !B.alive ? A : null; G.fz = f ? R.posZ(f) : Math.max(R.posZ(A), R.posZ(B)) * 0.72 + Math.min(R.posZ(A), R.posZ(B)) * 0.28; G.fx = f ? R.posX(f) : (R.posX(A) + R.posX(B)) / 2; }
    else { if (!f || (!f.alive && Rn.mode === 'stand' && (G.mode === 'online') && Rn.t - (G.diedAt || 0) > 1.6)) { f = null; for (i = 0; i < Rn.ps.length; i++) { p = Rn.ps[i]; if (p.alive && (!f || p.best > f.best)) f = p; } f = f || G.me || Rn.ps[0]; } G.fz = R.posZ(f); G.fx = R.posX(f); if (!f.alive && f.dk === 'sweep') G.fz += 1.5; }
    G.menu += ((G.mode === 'menu' ? 1 : 0) - G.menu) * Math.min(1, dt * 9); if (G.menu < 0.003) G.menu = 0;
    F.t = t; F.dt = vdt; F.x = R.clamp(G.fx, -7, 7); F.r = G.fz; F.fr = G.fz; F.menu = G.menu; F.snap = G.snap; F.res = G.res; G.snap = 0; F.sweep = G.mode === 'menu' || Rn.mode === 'race' ? null : Rn.sweep; F.taken = G.me ? G.me.got : null;
    V.frame(F); for (i = 0; i < G.acts.length; i++) { a = G.acts[i]; p = a.p; a.g.visible = !(a.ghost && !p.alive && G.ghost && G.ghost.run.t - p.dt > 1); V.pose(a, p, t, vdt); } V.draw();
    var w = Rn.C.lane(Math.max(0, Math.round(G.fz))).w; if (w !== G.world) { if (G.world >= 0 && G.mode !== 'menu') { banner(T(M.WORLDS[w].n)); S.world(); } G.world = w; S.music(w); if (G.mode === 'endless' || G.mode === 'daily') { var had = sv.worlds; sv.worlds |= 1 << w; if (sv.worlds !== had && G.mode !== 'menu') { var c = 0; for (i = 0; i < 5; i++) if (sv.worlds >> i & 1) c++; bumpMis('world', c, 1); save(); } } }
    sounds({ r: Math.max(0, Math.round(G.fz)), fr: G.fz }); tags(); if (G.mode === 'race' || G.mode === 'stand' || G.mode === 'online') order();
    if (!G.paused) rules();
  }
  function countdown(t) { var n = Math.ceil(G.go - t); if (n === G.count) { if (!G.said && n > 0 && n < 4) { G.said = 1; big(n); S.tick(0); } return; } G.count = n; if (n > 0 && n < 4) { G.said = 1; big(n); S.tick(0); } else if (n === 0) { big(T('Hop!')); S.tick(1); setTimeout(function () { $('msg').innerHTML = ''; }, 500); } }
  function big(n) { $('msg').innerHTML = '<div class="n">' + esc(n) + '</div>'; }
  var bt = 0; function banner(s, ms) { $('msg').innerHTML = '<div class="sign">' + esc(s) + '</div>'; clearTimeout(bt); bt = setTimeout(function () { $('msg').innerHTML = ''; }, ms || 1300); }

  // When a run or round is over
  function rules() {
    var Rn = G.Rn, p = G.me, i, up; if (G.res || G.mode === 'menu' || G.mode === 'online') return;
    if (G.mode === 'endless' || G.mode === 'daily') { if (!p.alive && Rn.t - p.dt > (p.dk === 'sweep' ? 1.15 : 0.62)) endSolo(); }
    else if (G.mode === 'duo') { up = Rn.ps.filter(function (q) { return q.alive; }); if (up.length < 2) { if (!G.over) G.over = Rn.t; if (Rn.t - G.over > 1.1) endDuo(up[0]); } }
    else if (G.mode === 'stand') { up = Rn.ps.filter(function (q) { return q.alive; }); if (!p.alive || up.length < 2) { if (!G.over) G.over = Rn.t; if (Rn.t - G.over > 0.9) endRound(); } }
    else if (G.mode === 'race') { var first = 0; for (i = 0; i < Rn.ps.length; i++) if (Rn.ps[i].fin && (!first || Rn.ps[i].fin < first)) first = Rn.ps[i].fin; if (p.fin || (first && Rn.t > first + 30)) { if (!G.over) G.over = Rn.t; if (Rn.t - G.over > 0.8) endRound(); } }
  }
  var DIED = { car: ['Flattened by the traffic', 'You were a speed bump, briefly', 'The road won that one'], bonk: ['You hopped into the side of it', 'Bonk. It was parked in your way'], train: ['The train was on time', 'Express delivery, by train'], splash: ['That was water', 'Glub', 'Missed the boat'], swept: ['You rode it all the way out of town'], lost: ['Off to lost luggage'], sand: ['The sand was hungry'], sweep: ['Swept up, boxed and tied with a bow', 'The sweeper likes things tidy'] };
  function diedText(p) { var w = G.Rn.C.lane(p.r).w, a = p.dk === 'splash' && w === 4 ? ['Drifting. Send a postcard'] : p.dk === 'splash' && w === 1 ? ['Served on ice'] : DIED[p.dk] || DIED.car; return T(a[Math.floor(p.dt * 1000) % a.length]); }
  function nextUp() { var c = null; LIST.forEach(function (q) { if (q.cost && sv.own.indexOf(q.id) < 0 && (!c || q.cost < c.cost)) c = q; }); return c; }
  function bits(a) { $('resBits').innerHTML = a.join(''); }
  function nextLine() { var c = nextUp(); if (!c) return ''; return sv.coins >= c.cost ? '<div class="good">' + esc(T('You can unlock {n}!', { n: c.n })) + '</div>' : '<div>' + esc(T('{a} of {b} coins to unlock {n}', { a: num(sv.coins), b: num(c.cost), n: c.n })) + '<div class="bar"><i style="width:' + Math.round(100 * sv.coins / c.cost) + '%"></i></div></div>'; }
  function showRes(n, title, sub, list) { G.res = true; G.resAt = performance.now(); $('resN').textContent = n; $('resT').textContent = title; $('resS').textContent = sub; bits(list); $('rAgain').hidden = false; $('rAgain').textContent = 'Again'; show('res', true); hideHint(); hud(true); }
  // What was nearly there: your best, or the next world.
  function nearLine(n, was, isBest) {
    var d = was - n, r; if (!isBest && d >= 0 && d < 9) return '<div class="good">' + esc(d ? T(d === 1 ? '1 row short of your best' : '{n} rows short of your best', { n: d }) : T('Level with your best')) + '</div>';
    for (r = n + 1; r < n + 11; r++) if (G.Rn.C.lane(r).gate) return '<div class="good">' + esc(T(r - n === 1 ? '1 row short of {w}' : '{n} rows short of {w}', { n: r - n, w: T(M.WORLDS[G.Rn.C.lane(r).w].n) })) + '</div>'; return '';
  }
  // The mission closest to done, of those that add up from run to run.
  function misLine() {
    var b = null, f = 0; sv.mis.forEach(function (m) { if (m.ok || MIS[m.k][2] || !m.p) return; var q = m.p / misGoal(m); if (q > f) { f = q; b = m; } });
    return b ? '<div>' + esc(T('Mission: {m}', { m: T(MIS[b.k][0], { n: num(misGoal(b)) }) }) + ' · ' + num(Math.floor(b.p)) + ' / ' + num(misGoal(b))) + '<div class="bar"><i style="width:' + Math.min(100, Math.round(100 * f)) + '%"></i></div></div>' : '';
  }
  function gotLines() { return earn().map(function (c) { return '<div class="good">' + esc(T('New character: {n}', { n: c.n })) + '</div>'; }); }
  function keepBest() {     // the best of a run alone, also of one that is left before its end
    catchUp(); var n = G.me.best, d = sv.day; if (n > sv.best) sv.best = n; stat('max', 'best', n);
    if (G.mode === 'daily') { stat('max', 'daily', n); if (!d || d.d !== G.day || n > d.s) { sv.day = { d: G.day, s: n, rp: R.pack(G.Rn.log), sent: 0 }; postDay(); } }
  }
  function endSolo() {
    var mine = function () { return sv.day && sv.day.d === G.day ? sv.day.s : 0; }, b0 = mine(); catchUp(); var p = G.me, n = p.best, was = G.mode === 'daily' ? Math.max(b0, mine()) : sv.best, isBest = n > was, a = []; bank(); keepBest();
    a = gotLines(); a.push(nearLine(n, was, isBest)); if (G.bonus) a.push('<div>' + esc(T('+{n} coins for new worlds', { n: G.bonus })) + '</div>'); if (p.coins) a.push('<div>' + esc(T(p.coins === 1 ? '+1 coin picked up' : '+{n} coins picked up', { n: p.coins })) + '</div>'); a.push(nextLine()); a.push(misLine()); save();
    showRes(n, isBest && n > 5 ? T(G.mode === 'daily' ? 'Best today!' : 'New best!') : diedText(p), isBest && n > 5 ? diedText(p) : T(G.mode === 'daily' ? 'Your best today: {n}' : 'Your best: {n}', { n: Math.max(was, n) }), a); if (isBest && n > 5) S.best();
  }
  function placed(Rn) { var a = Rn.ps.slice(); return a.sort(Rn.mode === 'race' ? function (p, q) { return (p.fin || 1e9) - (q.fin || 1e9) || q.best - p.best; } : function (p, q) { return (q.alive ? 1e9 : q.dt) - (p.alive ? 1e9 : p.dt) || q.best - p.best; }); }
  function secs(t) { return (Math.round(t * 100) / 100).toFixed(2); }
  function ord(n) { return L10 && L10.lang === 'es' ? n + '.º' : n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'); }
  function rankRows(list) { return '<ol class="rank">' + list.map(function (e, i) { return '<li' + (e.me ? ' class="me"' : '') + '><b>' + (i + 1) + '</b><img alt="" src="' + V.face(e.ch) + '"><span>' + esc(e.n) + '</span><b>' + esc(e.v) + '</b></li>'; }).join('') + '</ol>'; }
  function endRound() {
    var Rn = G.Rn, p = G.me, l = placed(Rn), at = l.indexOf(p) + 1, pay = Math.round([25, 15, 10, 5, 5, 5][at - 1] * [0.6, 1, 1.5][G.lvl]); bank(); sv.coins += pay; count('race', G.mode === 'race' && p.fin ? 1 : 0); if (at === 1) { sv.wins++; count('win', 1); if (G.lvl > 0) stat('add', 'botwins', 1); }
    var a = gotLines(); a.push(rankRows(l.map(function (q) { return { me: q === p, ch: q === p ? chIdx() : q.ch, n: q.nm, v: Rn.mode === 'race' ? (q.fin ? secs(q.fin - G.go) + ' s' : T('row {n}', { n: q.best })) : T('row {n}', { n: q.best }) }; }))); a.push('<div>' + esc(T('+{n} coins', { n: pay + p.coins })) + '</div>'); fillMis(); save();
    showRes(ord(at), at === 1 ? T(G.mode === 'race' ? 'First over the line!' : 'Last one standing!') : p.alive || p.fin ? T('Good race') : diedText(p), T(G.mode === 'race' ? 'Race' : 'Last one standing') + ' · ' + T(['Easy', 'Normal', 'Hard'][G.lvl]), a); if (at === 1) { S.win(); party(); }
  }
  function party() { for (var i = 0; i < 5; i++) V.burst(G.fx + (i - 2) * 1.6, 2.6, -G.fz - 1, 22, { c: ['#e2483d', '#ffc93c', '#3b7dd8', '#57c785', '#f283a5', '#fbf7ee'], up: 4.5, sp: 2.4, life: 1.5, g: 6 }); }
  function endDuo(w) {
    var Rn = G.Rn, i = w ? Rn.ps.indexOf(w) : placed(Rn)[0] === Rn.ps[0] ? 0 : 1; G.duo[i]++; var won = G.duo[i] >= 3; p0bank();
    showRes(G.duo[0] + '–' + G.duo[1], T(won ? 'Player {n} wins the match!' : 'Player {n} wins the round', { n: i + 1 }), T('First to 3'), []); $('rAgain').textContent = won ? 'Rematch' : 'Next round'; G.duoWon = won; S.win(); if (won) party();
  }
  function p0bank() { sv.runs++; save(); }
  function again() { S.ui(); if (G.mode === 'daily') startDaily(); else if (G.mode === 'duo') startDuo(!G.duoWon); else if (G.mode === 'race' || G.mode === 'stand') startRound(G.mode, G.lvl); else startEndless(); }

  // ---------------- Heads-up display ----------------
  var hudKey = '';
  function hud(force) {
    var p = G.me, n = p ? p.best : 0, c = sv.coins + (p && !p.banked && G.mode !== 'menu' ? p.coins : 0), s = G.mode === 'race' || (G.mode === 'online' && G.Rn.mode === 'race') ? T('of {n}', { n: G.Rn.C.finish }) : G.mode === 'daily' ? T('daily · best {n}', { n: sv.day ? sv.day.s : 0 }) : G.mode === 'endless' ? T('best {n}', { n: sv.best }) : G.mode === 'duo' ? G.duo[0] + '–' + G.duo[1] : T('row');
    if (G.mode === 'duo') n = Math.max(G.Rn.ps[0].best, G.Rn.ps[1].best); var k = n + '|' + c + '|' + s; if (k === hudKey && !force) return; hudKey = k; $('score').firstElementChild.textContent = n; $('score').lastElementChild.textContent = s; $('coinN').textContent = num(c);
  }
  var ordAt = 0; function order() {
    var now = performance.now(); if (now - ordAt < 200) return; ordAt = now; hud(); var small = innerWidth < 1100 || innerHeight < 620, l = G.Rn.mode === 'race' ? placed(G.Rn) : G.Rn.ps.slice().sort(function (a, b) { return b.alive - a.alive || (a.alive ? b.best - a.best : b.dt - a.dt); }), at = l.indexOf(G.me); if (small && l.length > 4) l = at < 3 || at < 0 ? l.slice(0, 4) : l.slice(0, 2).concat(l.slice(at - 1, at + 1));
    $('order').hidden = G.res; $('order').innerHTML = l.map(function (p) { return '<div class="' + (p === G.me ? 'me ' : '') + (!p.alive && G.Rn.mode === 'stand' ? 'out' : '') + '"><span>' + esc(p.nm || '') + '</span><i>' + (p.fin ? secs(p.fin - (G.go || 0)) : p.best) + '</i></div>'; }).join('');
  }
  // Names over heads. Yours goes first and stays put; one that would cover another moves up a line, and past two lines it is
  // left out. The order list goes see-through while a racer is behind it.
  var tagEls = []; function tags() {
    var put = [], under = 0, ow = innerWidth - $('order').offsetWidth - 24, oh = $('order').offsetTop + $('order').offsetHeight + 26, L = [];
    var n = 0, i, a, p, q; if (/race|stand|online|duo|daily/.test(G.mode) && !G.res) for (i = 0; i < G.acts.length; i++) { a = G.acts[i]; p = a.p; if ((p === G.me && G.mode === 'daily') || !p.alive || Math.abs(R.posZ(p) - G.fz) > 13) continue; var mine_ = p === G.me && G.mode !== 'duo', nm = mine_ ? T('You') : a.ghost ? (G.ghost && G.ghost.n) || T('Your best') : p.nm; if (!nm) continue; q = V.project(R.posX(p), 1.35, -R.posZ(p)); if (!q.on) continue; if (q.x > ow && q.y < oh) under = 1; L.push({ i: i, nm: nm, me: mine_, x: q.x, y: q.y, w: nm.length * 7.4 + 16, d: mine_ ? -1 : Math.abs(R.posZ(p) - G.fz) }); }
    L.sort(function (a, b) { return a.d - b.d; }); for (i = 0; i < tagEls.length; i++) if (tagEls[i]) tagEls[i].on = 0;
    L.forEach(function (t) {
      var up = 0, y, hit = function (o) { return Math.abs(o.x - t.x) < (o.w + t.w) / 2 && Math.abs(o.y - y) < 21; }; for (; up < 3; up++) { y = t.y - up * 22; if (!put.some(hit)) break; } if (up === 3) return; put.push({ x: t.x, y: y, w: t.w });
      var e = tagEls[t.i] || (tagEls[t.i] = $('tags').appendChild(document.createElement('span'))), c = t.me ? 'me' : ''; if (e.textContent !== t.nm) e.textContent = t.nm; if (e.className !== c) e.className = c;
      e.up = e.hidden || e.up == null ? up * 22 : e.up + (up * 22 - e.up) * 0.3; e.style.transform = 'translate(' + t.x.toFixed(1) + 'px,' + (t.y - e.up).toFixed(1) + 'px) translate(-50%,-100%)'; e.hidden = false; e.on = 1;
    });
    for (i = 0; i < tagEls.length; i++) if (tagEls[i] && !tagEls[i].on) tagEls[i].hidden = true; $('order').classList.toggle('thin', !!under);
  }
  var tt = 0; function toast(s, ms) { var e = $('toast'); e.textContent = s; e.hidden = false; clearTimeout(tt); tt = setTimeout(function () { e.hidden = true; }, ms || 2600); }
  function hint(s) { $('hint').textContent = s; $('hint').hidden = false; $('hint').classList.remove('gone'); } function hideHint() { if (!$('hint').hidden) { $('hint').classList.add('gone'); setTimeout(function () { if ($('hint').classList.contains('gone')) $('hint').hidden = true; }, 420); } }
  function show(id, on) { $(id).hidden = !on; }
  function closeAll() { ['ovCast', 'ovMore', 'ovRace', 'ovDuo', 'ovNet'].forEach(function (id) { show(id, false); }); if (N.on && G.mode !== 'online') { N.leave(); lobby(); } }
  function pause() { if (G.mode === 'menu' || G.res) return; G.paused = G.mode !== 'online'; show('ovPause', true); $('pTitle').textContent = G.paused ? 'Paused' : 'The round goes on'; $('pMenu').textContent = G.mode === 'online' ? 'Leave room' : 'Menu'; S.hush(G.paused); segs(); }
  function resume() { show('ovPause', false); G.paused = false; S.hush(false); last = performance.now(); }
  function toMenu() { show('ovPause', false); show('res', false); G.paused = false; S.hush(false); bank2(); if (N.on) N.leave(); lobby(); G.go = 0; startMenu(); }
  function bank2() { if (G.me && G.mode !== 'menu' && G.mode !== 'duo' && (G.me.hops || G.me.coins) && !G.me.banked) { if (G.mode === 'endless' || G.mode === 'daily') keepBest(); bank(); save(); } }
  function mute() { var on = !sv.set.fx && !sv.set.mu ? 1 : 0; sv.set.fx = sv.set.mu = on; document.body.classList.toggle('muted', !on); S.set(!!on, !!on); save(); segs(); }

  // ---------------- Menus ----------------
  function misHTML() { return sv.mis.map(function (m) { var g = misGoal(m), v = Math.min(g, m.p); return '<div class="mis"><p><span data-noi18n>' + esc(T(MIS[m.k][0], { n: num(g) })) + '</span><b><span class="coin"></span>' + misPay(m) + '</b></p>' + (MIS[m.k][2] ? '' : '<div class="bar"><i style="width:' + Math.round(100 * v / g) + '%"></i></div>') + '</div>'; }).join('') || '<div class="mis">All done. You are a true rascal.</div>'; }
  function drawMenu() {
    var c = CAST.by(sv.ch); $('whoN').textContent = c.n; $('whoS').textContent = T(c.what) + '. ' + T(c.say); $('castSub').textContent = T('{a} of {b}', { a: sv.own.length, b: LIST.length }); $('misSub').textContent = T('{n} finished', { n: Object.keys(sv.done).reduce(function (s, k) { return s + sv.done[k]; }, 0) }); [].forEach.call(document.querySelectorAll('.misBox'), function (e) { e.innerHTML = misHTML(); });
    var d = N.day(), left = 864e5 - N.now() % 864e5; $('dailySub').textContent = sv.day && sv.day.d === d ? T('Your best today: {n}', { n: sv.day.s }) : T('Same course for everyone'); $('dayLeft').textContent = T('new in {h} h', { h: Math.max(1, Math.round(left / 36e5)) }); drawRank(); hud(true);
    $('recList').innerHTML = [['Best run', T('row {n}', { n: sv.best })], ['Runs', num(sv.runs)], ['Rows hopped', num(sv.rows)], ['Rounds won', num(sv.wins)], ['Days in a row', num(sv.streak)]].map(function (e) { return '<li><span>' + e[0] + '</span><b data-noi18n>' + esc(e[1]) + '</b></li>'; }).join('');
  }
  function drawRank() { var r = G.rank, e = $('dayRank'); if (!r || r.day !== N.day()) { e.innerHTML = '<li class="e">' + (G.rankErr ? 'Can’t reach the ranking right now.' : 'Loading…') + '</li>'; return; } e.innerHTML = r.list.length ? r.list.slice(0, 6).map(function (q, i) { return '<li' + (q.me ? ' class="me"' : '') + '><b>' + (i + 1) + '</b><img alt="" src="' + V.face(q.ch) + '"><span data-noi18n>' + esc(q.n) + '</span><b>' + q.s + '</b></li>'; }).join('') : '<li class="e">Nobody has played today’s course yet. Be first.</li>'; }
  function loadRank() { var d = N.day(); if (TEST && !window.__rhNet) return Promise.resolve(); return N.listDay(d, function (rp) { return R.verify(dayOpts(d), rp); }).then(function (r) { r.day = d; r.at = Date.now(); G.rank = r; G.rankErr = 0; drawRank(); }, function () { G.rankErr = 1; drawRank(); }); }
  // a best of today that never got through (the page was closed, or there was no connection) goes out again
  var posting = null;       // the best that is on its way now: it is not sent twice
  function resend() { catchUp(); if (sv.day && !sv.day.sent && sv.day !== posting && sv.day.d === N.day()) postDay(); }
  function postDay() { if (TR || (TEST && !window.__rhNet) || !sv.day || sv.day.s < 1 || sv.day.rp.length > 19000) return; var d = posting = sv.day, done = function () { if (posting === d) posting = null; }; N.postDay(d.d, { n: myName(), s: d.s, ch: chIdx(), rp: d.rp }, function (rp) { return R.verify(dayOpts(d.d), rp); }).then(function () { done(); d.sent = 1; save(); return loadRank(); }).then(function () { if (!G.res || G.mode !== 'daily' || !G.rank) return; var at = -1; G.rank.list.forEach(function (e, i) { if (e.me) at = i; }); if (at >= 0) $('resBits').insertAdjacentHTML('beforeend', '<div class="good">' + esc(T('{p} of {n} on today’s ranking', { p: ord(at + 1), n: G.rank.all })) + '</div>'); }).catch(done); }
  var look = 'basil';
  function testBar() {
    if (!window.RH_PREVIEW) return; var e = $('testBar'); if (!e) { e = document.createElement('div'); e.id = 'testBar'; $('castPick').parentNode.insertBefore(e, $('castPick'));
      e.onclick = function (ev) { var q = ev.target.closest('button'); if (!q) return; S.boot(); S.ui(); if (q.dataset.on) setTR(!TR); else { TR.w = +q.dataset.w; keepTR(); } look = sv.ch; hud(true); segs(); S.set(!!sv.set.fx, !!sv.set.mu); document.body.classList.toggle('muted', !sv.set.fx && !sv.set.mu); if (G.mode === 'menu' && !N.on) startMenu(); drawCast(); }; }
    e.innerHTML = '<div><b>Unlock everything (testing)</b><button data-on="1" aria-pressed="' + !!TR + '">' + (TR ? 'On' : 'Off') + '</button></div>' + (TR ? '<div class="wd">' + ['Any'].concat(M.WORLDS.map(function (w) { return w.n; })).map(function (n, k) { return '<button data-w="' + (k - 1) + '"' + (TR.w === k - 1 ? ' class="sel"' : '') + '>' + n + '</button>'; }).join('') + '</div><small>Nothing is saved or ranked while this is on.</small>' : '');
  }
  function drawCast() {
    testBar();
    var c = CAST.by(look), own = sv.own.indexOf(look) >= 0, i = CAST.idx(look), DEED = { w5: 'Reach all five worlds in solo runs', win10: 'Win 10 rounds', row250: 'Reach row 250 in one run' }, FX = { night: 'Every world at night', rain: 'Rain everywhere', snow: 'Snow everywhere', mono: 'Black and white', disco: 'Disco lights', bloom: 'Leaves flowers', snack: 'Food for traffic', bath: 'Bath toys for traffic', float: 'Floaty hops', spooky: 'Spooky skies', sparkle: 'Gold sparkles', honk: 'Honks', wobble: 'Extra wobble' };
    $('castPick').innerHTML = '<img alt="" src="' + V.face(i) + '"><div><b data-noi18n>' + esc(c.n) + '</b><p>' + esc(T(c.what)) + (c.fx ? ' · ' + esc(T(FX[c.fx])) : c.start ? ' · ' + esc(T('Starts in {w}', { w: M.WORLDS[c.start].n })) : '') + '</p><p>' + esc(T(c.say)) + '</p></div>' + (own ? '<button class="sign yellow btn" id="useCh">' + (c.id === sv.ch ? 'Done' : 'Play as this one') + '</button>' : c.deed ? '<button class="sign btn" disabled>' + esc(T(DEED[c.deed])) + '</button>' : '<button class="sign yellow btn" id="buyCh"' + (sv.coins < c.cost ? ' disabled' : '') + '><span class="coin"></span>' + esc(sv.coins < c.cost ? T('{n} more coins', { n: num(c.cost - sv.coins) }) : T('Unlock for {n}', { n: c.cost })) + '</button>');
    if ($('useCh')) $('useCh').onclick = function () { sv.ch = look; save(); S.boot(); S.hop(c.voice, 0); show('ovCast', false); if (G.mode === 'menu' || G.res) { if (N.on) lobby(); else startMenu(); } };
    if ($('buyCh')) $('buyCh').onclick = function () { if (sv.coins < c.cost || sv.own.indexOf(look) >= 0) return; sv.coins -= c.cost; sv.own.push(look); sv.ch = look; save(); S.boot(); S.win(); hud(true); drawCast(); };
    if (!$('castGrid').children.length) { $('castGrid').innerHTML = LIST.map(function (q, k) { return '<button class="ch" data-id="' + q.id + '"><img alt="" src="' + V.face(k) + '"><span data-noi18n>' + esc(q.n) + '</span><small></small></button>'; }).join(''); $('castGrid').onclick = function (e) { var b = e.target.closest('.ch'); if (!b) return; look = b.dataset.id; S.boot(); S.hop(CAST.by(look).voice, 0); drawCast(); }; }
    [].forEach.call($('castGrid').children, function (b) { var q = CAST.by(b.dataset.id), o = sv.own.indexOf(q.id) >= 0; b.className = 'ch' + (q.id === look ? ' sel' : '') + (o ? '' : ' no'); b.lastElementChild.innerHTML = o ? (q.id === sv.ch ? esc(T('Playing')) : '') : q.deed ? esc(T('Earned')) : '<span class="coin"></span>' + q.cost; });
  }
  function segs() { var st = { fx: sv.set.fx, mu: sv.set.mu, gfx: sv.set.gfx, ghost: sv.set.ghost }; [].forEach.call(document.querySelectorAll('[data-set]'), function (s) { [].forEach.call(s.children, function (b) { b.classList.toggle('sel', +b.dataset.v === st[s.dataset.set]); }); }); }
  [].forEach.call(document.querySelectorAll('[data-set]'), function (s) { s.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; sv.set[s.dataset.set] = +b.dataset.v; save(); segs(); S.set(!!sv.set.fx, !!sv.set.mu); document.body.classList.toggle('muted', !sv.set.fx && !sv.set.mu); if (s.dataset.set === 'gfx') V.setQuality(!!sv.set.gfx); }; });
  function seg(id, v, fn) { [].forEach.call($(id).children, function (b) { b.classList.toggle('sel', b.dataset.v === String(v)); }); if (fn) $(id).onclick = function (e) { var b = e.target.closest('button'); if (!b) return; S.ui(); fn(b.dataset.v); }; }
  function raceBox() { seg('segMode', sv.mode, function (v) { sv.mode = v; raceBox(); }); seg('segLvl', sv.lvl, function (v) { sv.lvl = +v; raceBox(); }); $('raceSay').textContent = sv.mode === 'race' ? 'First to row 60. Get knocked out and you come back at the last safe row.' : 'One life each. The sweeper keeps getting faster. Hop into a rival to shove them.'; }
  function on(id, fn) { $(id).addEventListener('click', function () { S.boot(); S.ui(); fn(); }); }
  on('bPlay', startEndless); on('bDaily', startDaily); on('bRace', function () { raceBox(); show('ovRace', true); }); on('raceGo', function () { show('ovRace', false); startRound(sv.mode, sv.lvl); }); on('bDuo', function () { show('ovDuo', true); }); on('duoGo', function () { show('ovDuo', false); startDuo(); });
  on('bCast', function () { look = sv.ch; drawCast(); show('ovCast', true); }); on('rCast', function () { look = (nextUp() && sv.coins >= nextUp().cost && nextUp().id) || sv.ch; drawCast(); show('ovCast', true); }); on('bMore', function () { drawMenu(); show('ovMore', true); }); on('rAgain', function () { if (G.mode === 'online') return; again(); }); on('rMenu', toMenu); on('pause', pause); on('pGo', resume); on('pMenu', toMenu); on('pKeys', function () { KB.open(); }); on('snd', mute);
  [].forEach.call(document.querySelectorAll('[data-close]'), function (b) { b.onclick = closeAll; }); [].forEach.call(document.querySelectorAll('.over:not(#res):not(#ovPause)'), function (o) { o.addEventListener('click', function (e) { if (e.target === o) closeAll(); }); });
  document.addEventListener('backroom:lang', function () { drawMenu(); if (!$('ovCast').hidden) drawCast(); });

  // ---------------- Online ----------------
  var PUBS = ['pub-1', 'pub-2', 'pub-3', 'pub-4'];
  try { $('name').value = N.name(localStorage.getItem('roadhop:name') || localStorage.getItem('ol:name') || ''); } catch (e) {}
  function myName() { return N.name($('name').value) || 'Guest'; }
  $('name').addEventListener('change', function () { try { localStorage.setItem('roadhop:name', myName()); } catch (e) {} });
  var O = { log: null, sv: [], svn: 0, rem: {}, blog: {}, done: '', shown: '', mode: 'race', bots: 1, seenS: {} };
  function isPub() { return /^cr-pub-/.test(N.room || ''); } function isParty() { return /^cr-p[a-hjkmnp-z2-9]{6}$/.test(N.room || ''); }
  // My tape of this round: how far it goes (it stops when I finish or am out), and adding a press (0-3) or a push I took (4-7).
  function taped() { var p = G.me; if (O.end === null && (p.fin || (G.Rn.mode === 'stand' && !p.alive))) O.end = G.Rn.i; return O.end === null ? G.Rn.i : O.end; }
  function tape(k) { taped(); if (O.end === null) O.tape.add(k, G.Rn.i); }
  function node() {
    var p = G.mode === 'online' ? G.me : null, o = { n: myName(), c: N.COLORS[chIdx() % 8], x: p ? N.r3(R.posX(p)) : 0, z: p ? N.r3(R.posZ(p)) : 0, h: p ? p.dir : 0, ch: chIdx() };
    if (p && G.rid) { o.rd = G.rid; o.k = JSON.stringify(O.log.a); if (O.sv.length) o.sv = JSON.stringify(O.sv);
      var up = taped(), at = performance.now(); if (at - O.rpAt > 1400 || (O.end !== null && (!O.endSent || !N.amHost || N.hs.ph === 'end'))) { O.rpAt = at; if (O.end !== null) O.endSent = 1; o.rp = up + '.' + O.tape.s; } }
    if (N.amHost && G.mode === 'online' && G.bots.length) { var b = {}; G.bots.forEach(function (q) { if (O.blog[q[0].nid]) b[q[0].nid] = O.blog[q[0].nid].a.slice(-5); }); o.bt = JSON.stringify(b); } return o;
  }
  function busy(b) { ['quick', 'joinRoom', 'newRoom'].forEach(function (id) { $(id).disabled = b; }); if (b) $('netSay').textContent = 'Connecting…'; }
  function join(code) { code = N.code(code); if (!code) { toast(T('Type a room code first')); return; } try { localStorage.setItem('roadhop:name', myName()); } catch (e) {} busy(true); O.mode = 'race'; O.bots = /^p[a-hjkmnp-z2-9]{6}$/.test(code) ? 0 : 1; O.done = ''; try { O.done = sessionStorage.getItem('roadhop:round') || ''; } catch (e) {}      // loaded again in a round: out of it, as with the menu, not a new life at row 0
    N.join(code, node).then(function () { busy(false); lobby(); }, function (e) { busy(false); $('netSay').textContent = e.message; }); }
  function quick() { busy(true); N.init().then(function () { return Promise.all(PUBS.map(function (c) { return N.count('cr-' + c); })); }).then(function (n) { var b = 0, i; for (i = 0; i < 4; i++) if (n[i] < N.MAX && (n[b] >= N.MAX || n[i] > n[b])) b = i; join(PUBS[b]); }, function (e) { busy(false); $('netSay').textContent = e.message; }); }
  on('bOnline', function () { show('ovNet', true); lobby(); }); on('quick', quick); on('joinRoom', function () { join($('room').value); }); on('newRoom', function () { join(String(1000 + Math.floor(Math.random() * 9000))); }); on('netLeave', function () { N.leave(); lobby(); });
  on('copyLink', function () { var u = location.origin + (window.RH_PREVIEW ? location.pathname : '/') + '#' + N.room; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast(T('Invite link copied')); }, function () { toast(u, 6000); }); });
  on('netStart', function () { if (N.amHost) hostStart(); }); $('netBots').addEventListener('change', function () { O.bots = $('netBots').checked ? 1 : 0; pushLobby(); });
  function pushLobby() { if (N.amHost && N.hs && N.hs.ph !== 'run') { N.hs.mode = O.mode; N.hs.bots = O.bots; N.send(true); } lobby(); }
  function lobby() {
    var here = N.on; show('netJoinBox', !here); show('lobby', here); if (!here) { $('netSay').textContent = 'Everyone gets the same course and the same traffic. Up to 8 in a room.'; return; }
    var hs = N.hs || {}, h = N.humans(), pub = isPub(); $('roomCode').textContent = N.room.replace(/^cr-/, '');
    $('lobbyList').innerHTML = h.map(function (e, i) { return '<li' + (e.me ? ' class="me"' : '') + '><img alt="" src="' + V.face(e.me ? chIdx() : e.ch) + '"><span>' + esc(e.me ? myName() : e.n) + '</span><b>' + (i === 0 ? esc(T('Host')) : '') + '</b></li>'; }).join('');
    if (N.amHost) hs = { mode: O.mode, bots: O.bots, nx: hs.nx, ph: hs.ph }; seg('segNet', hs.mode, function (v) { if (N.amHost) { O.mode = v; pushLobby(); } }); $('segNet').style.pointerEvents = N.amHost && !pub ? '' : 'none'; $('netBots').checked = !!hs.bots; $('netBots').disabled = !N.amHost || pub; $('netStart').hidden = !N.amHost || pub;
    var left = Math.max(0, Math.ceil(((hs.nx || 0) - N.now()) / 1000)); $('netSay').textContent = hs.ph === 'run' ? T('A round is on. You join the next one.') : pub ? (left ? T('Starting in {n}…', { n: left }) : T('Starting…')) : N.amHost ? T('Press Start when everyone is here.') : T('Waiting for the host to start.');
  }
  function hostStart() {
    if (N.cut) { toast(T('No connection. Try again in a moment.')); return; }
    var h = N.humans().slice(0, N.MAX), seed = (Math.random() * 4294967296) >>> 0, el = h.map(function (e) { return [e.uid, e.me ? myName() : e.n, e.me ? chIdx() : e.ch]; }), n = O.bots ? Math.max(0, (el.length > 3 ? 6 : 5) - el.length) : 0;
    N.hs = { ph: 'run', id: seed.toString(36) + (N.now() % 1e6).toString(36), mode: O.mode, seed: seed, w: seed % 5, v: N.rules ? N.rules() : 1, t0: Math.round(N.now() + 1200), bots: O.bots, el: el, bl: n ? botList(n, seed, '') : [], rk: [], nx: 0 }; N.send(true); netTick();
  }
  function startNet(hs) {
    var inIt = false, all = hs.el.concat(hs.bl), X = [0, 2, -2, 4, -4, 6, -6, 1]; closeNet(); fresh({ seed: hs.seed, world: hs.w, mode: hs.mode, n: 0, finish: hs.mode === 'race' ? 60 : 0, one: hs.mode === 'race', rules: hs.v || 1, shoves: hs.mode === 'stand' });
    try { sessionStorage.setItem('roadhop:round', hs.id); } catch (e) {}
    G.Rn.ps = []; G.mode = 'online'; G.rid = hs.id; G.t0 = hs.t0; O.rem = {}; O.log = new N.Log(); O.sv = []; O.blog = {}; O.seenS = {}; O.jd = {}; O.tape = new R.Tape(); O.end = null; O.endSent = 0; O.rpAt = -1e6; O.lost = O.back = null;
    all.forEach(function (e, i) {
      var p, bot = i >= hs.el.length; if (e[0] === N.uid) { p = R.newP({ id: i, x: X[i] }); G.me = p; inIt = true; mine(p); } else if (bot && N.amHost) { p = R.newP({ id: i, x: X[i] }); p.ev = []; O.blog[e[0]] = new N.Log(); var b = R.newBot(hs.seed + i, 0.35 + (i % 4) * 0.13); b.next = 3.1; G.bots.push([p, b]); actFor(p, e[2]); }
      else { var m = new N.Remote(i, X[i]); p = m.p; O.rem[e[0]] = m; p.ns = 0; actFor(p, e[2]); if (!bot) O.jd[e[0]] = new R.Judge({ seed: hs.seed, world: hs.w, mode: hs.mode, finish: hs.mode === 'race' ? 60 : 0, one: hs.mode === 'race', rules: hs.v || 1 }, X[i], 3 / R.STEP); }
      p.nid = e[0]; p.nm = e[1]; p.ch = e[2]; p.bot = bot; G.Rn.ps.push(p);
    });
    G.Rn.onShove = function (a, q, dir) { O.svn++; O.sv.push([O.svn, q.nid, dir, N.r3(G.Rn.t), a.nm, a.nid]); if (O.sv.length > 4) O.sv.shift(); O.rpAt = -1e6; N.send(true); };
    G.Rn.onPush = function (q, dir) { if (q === G.me) tape(4 + dir); };
    if (!inIt) { G.me = null; banner(T('Watching. You join the next round.'), 3000); } G.count = 9; G.said = 0; G.go = 3; G.snap = 1; G.menu = 0; play();
  }
  function closeNet() { show('ovNet', false); show('res', false); }
  G.onEv = function (p, ev) { if (G.mode !== 'online') return; if (p === G.me) { if (O.log.take(p, ev, G.Rn.t)) N.send(); } else if (O.blog[p.nid]) O.blog[p.nid].take(p, ev, G.Rn.t); };
  G.netFrame = function () { for (var u in O.jd) { var J = O.jd[u], w = O.rem[u]; J.to(J.up, 400); if (w) { if (J.p.fin) w.p.fin = J.p.fin; if (J.bad) w.p.best = J.p.best; } }
    for (var k in O.rem) { var m = O.rem[k], T0 = m.lag && m.lag.last !== null ? (m.lag.time(N.now()) - G.t0) / 1000 : G.Rn.t; m.at(G.Rn.C, T0, G.Rn.t); if (m.p.bot && !m.p.seen && m.p.best >= 60) m.p.seen = G.Rn.t; m.ev.forEach(function (e) { var a = G.acts.find(function (q) { return q.p === m.p; }); if (!a) return; if (e === 'hop') { V.land(a); S.ready && near(m.p) > 0.1 && S.hop(a.c.voice, m.p.dir, near(m.p)); } else if (near(m.p) > 0.1) S.die(m.p.dk, G.Rn.C.lane(m.p.r).w); }); } };
  // Can this push have happened? The one who pushed was standing next to me, by their own tape (bots: by where the host has them).
  function pushOk(o, e, q) {
    var d = e[2] & 3, bot = /^b\d$/.test(e[5]) ? O.rem[e[5]] : null, J = O.jd[o.uid], p; if (e[5] && e[5] !== o.uid && !(bot && o.uid === N.host)) return false;
    if (bot) p = bot.p; else { if (!J || J.bad || J.up * R.STEP < e[3] - 0.05) return false; J.to(J.up); p = J.p; }
    return !!p.alive && p.r >= 2 && Math.abs(p.r + R.DR[d] - q.r) <= (bot ? 3 : 2) && Math.abs(R.posX(p) + R.DX[d] - R.posX(q)) <= 2.6;
  }
  N.onNode = function (o) {
    if (G.mode !== 'online') return; var m = O.rem[o.uid], J = O.jd[o.uid], now = N.now(), in_ = o.rd === G.rid;
    if (m && in_) { m.feed(o.k, o.ts, now); if (J && o.rp) J.feed(o.rp[1], o.rp[0], (now - G.t0) / 1000 / R.STEP); }
    if (o.uid === N.host && o.bt) for (var k in o.bt) if (O.rem[k] && O.rem[k].p.bot) O.rem[k].feed(o.bt[k], o.ts, now);
    if (in_ && G.Rn.shoves && Array.isArray(o.sv)) o.sv.slice(-4).forEach(function (e) {
      if (!Array.isArray(e)) return; var id = o.uid + ':' + e[0]; if (O.seenS[id]) return; O.seenS[id] = 1; if (!(Math.abs(G.Rn.t - e[3]) <= 1.2)) return;
      var q = null, by = -1; G.Rn.ps.forEach(function (p, i) { if (p.nid === e[1] && !p.remote) q = p; if (p.nid === (e[5] || o.uid)) by = i; }); if (!q || !pushOk(o, e, q)) return;
      if (q === G.me) tape(4 + (e[2] & 3)); if (R.shove(G.Rn.C, q, e[2] & 3, G.Rn.t)) { if (by >= 0) q.by = by; q.byT = G.Rn.t; }
    });
  };

  // Four times a second: does a round start, has it ended, what comes next.
  function netTick(newHost) {
    if (!N.on) return; var now = N.now(), h;
    if (N.cut) { if (O.lost == null || O.back != null) { O.lost = G.Rn ? G.Rn.t - (Date.now() - N.okAt) / 1000 : 0; O.back = null; } } else if (O.lost != null && O.back == null) O.back = G.Rn ? G.Rn.t : 0;
    if (N.amHost) {
      if (!N.hs) N.hs = { ph: 'lobby', id: '', mode: O.mode, bots: O.bots, seed: 1, w: 0, t0: 0, el: [], bl: [], rk: [], nx: isPub() ? now + 6000 : 0 };
      if (newHost && N.hs.ph === 'run' && G.rid === N.hs.id) adopt(N.hs);
      if (newHost) { O.mode = N.hs.mode; O.bots = N.hs.bots; if (N.hs.ph !== 'run' && isPub() && N.hs.nx < now) N.hs.nx = now + 5000; }
      h = N.hs; if (h.ph === 'run' && (G.rid === h.id)) hostEnd(h); else if (h.ph === 'run' && (now > h.t0 + 200000 || (!N.cut && now > h.t0 + 8000 && !N.humans().some(function (e) { return e.rd === h.id; })))) { h.ph = 'end'; h.nx = now + 4000; }      // nobody is playing it any more: on to the next one
      if (!N.cut && h.ph !== 'run' && h.nx && now > h.nx) { if (isPub()) { if (h.ph === 'end') O.mode = O.mode === 'race' ? 'stand' : 'race'; hostStart(); return; } h.nx = 0; }
    }
    if (!N.amHost && G.mode === 'online' && G.bots.length) handBack();
    h = N.hs; if (!h) { lobby(); return; }
    if (h.ph === 'run' && h.id !== G.rid && h.id !== O.done && now < h.t0 + 200000) { startNet(h); return; }
    if (h.ph === 'end' && G.mode === 'online' && G.rid === h.id && O.shown !== h.id) endNet(h);
    if (G.mode === 'online' && O.shown && G.res && h.ph === 'end' && isPub()) $('resS').textContent = T('Next round in {n}…', { n: Math.max(0, Math.ceil((h.nx - now) / 1000)) });
    if (!$('ovNet').hidden) lobby(); if (G.mode === 'online' && document.hidden) tick(0.016);
  }
  // The host left mid-round: whoever is host now plays the bots on from where they were last seen.
  function adopt(h) {
    h.bl.forEach(function (e, i) {
      var m = O.rem[e[0]], p = m && m.p; if (!p) return; delete O.rem[e[0]]; if (p.hop) m.land(G.Rn.C); p.remote = 0; p.ev = []; p.q = []; var sr = p.r; while (sr > 0 && G.Rn.C.lane(sr).k !== 'grass') sr--; var sl = G.Rn.C.lane(sr), sc = 6; for (var j = 0; j < 7; j++) { if (!sl.b || !sl.b[6 + j]) { sc = 6 + j; break; } if (!sl.b[6 - j]) { sc = 6 - j; break; } } p.sr = sr; p.sx = sc - 6; if (!p.alive && G.Rn.mode === 'race') p.dt = G.Rn.t;
      var l = O.blog[e[0]] = new N.Log(); l.s = m.s + 20; var b = R.newBot(h.seed + i, 0.5); b.next = G.Rn.t + 0.3; G.bots.push([p, b]);
    });
  }
  // The other way round: back after a lost connection, and somebody else is host now. The bots are theirs to play from here on.
  function handBack() {
    G.bots.forEach(function (q) { var p = q[0], m = new N.Remote(p.id, p.x); m.p = p; m.s = -1; p.remote = 1; p.fin = 0; if (p.alive) p.best = 0; O.rem[p.nid] = m; delete O.blog[p.nid]; }); G.bots = [];
  }
  N.onTick = netTick;
  // What somebody really did in this round: me from my own run, everyone else from their tape. Out without falling: the moment they were last heard.
  function did(h, p) {
    var st = G.Rn.mode === 'stand', t = G.Rn.t, J = p.remote && !p.bot ? O.jd[p.nid] : null, o = N.others[p.nid], d;
    if (!J) return { p: p, fin: p.fin || null, out: !p.alive && (st || (p.bot && p.remote)) ? p.dt : null, b: p.best, here: true };
    J.to(J.up); d = { p: p, fin: J.p.fin || null, out: J.out(), b: J.p.best, here: !J.bad && !!o && N.now() - o.ts < 8000 && (o.rd === h.id || t < 8) && t - J.up * R.STEP < 9 };
    if (d.out === null && !d.fin && !d.here) d.out = p.gone = Math.max(0.01, J.up * R.STEP); return d;
  }
  function byPlace(race) { return race ? function (a, b) { return (a.fin || 1e9) - (b.fin || 1e9) || b.b - a.b; } : function (a, b) { return (b.out == null ? 1e9 : b.out) - (a.out == null ? 1e9 : a.out) || b.b - a.b; }; }
  function row(race) { return function (e) { return [e.p.nid, e.p.nm, e.p.ch, race && e.fin ? secs(e.fin - 3) + ' s' : String(e.b)]; }; }
  // The places at the end, worked out again here: bots stand where the host has them, people by what they did. ok: the round was really over.
  function places(h) {
    if (G.rid !== h.id || G.mode !== 'online') return { rk: h.rk, ok: false }; var race = h.mode === 'race', t = (N.now() - G.t0) / 1000, open_ = 0, first = 0, rk, me = G.me;
    var st = G.Rn.ps.filter(function (p) { return !p.bot; }).map(function (p) {
      var d = did(h, p); if (p === me && !N.amHost && O.lost !== null && (O.back === null ? t : O.back) - O.lost > 7.5 && !d.fin && (O.back === null || t - O.back < 4)) d.out = Math.min(d.out === null ? 1e9 : d.out, O.lost);      // cut off when it ended: I was out of it
      if (d.out === null && !d.fin) open_++; if (d.fin && (!first || d.fin < first)) first = d.fin; return d; }).sort(byPlace(race)).map(row(race));
    G.Rn.ps.forEach(function (p) { var f = p.fin || p.seen; if (p.bot && race && f && (!first || f < first)) first = f; });
    rk = h.rk.map(function (e) { return /^b\d$/.test(e[0]) ? e : st.shift(); }).filter(Boolean).concat(st);
    return { rk: rk, ok: race ? !open_ || (first && t > first + 16) || t > 148 : open_ <= 1 || t > 168 };
  }
  function hostEnd(h) {       // only the host: is the round over, and in what order did they come?
    var Rn = G.Rn, t = Rn.t, st = [], up = 0, first = 0, open_ = 0, folk = 0, last = 0; if (t < 3.5 || (N.cut && h.el.length > 1)) return;
    Rn.ps.forEach(function (p) {
      var d = did(h, p), here = d.here, out = d.out, fin = d.fin; if (p.bot && p.remote && N.amHost) out = out == null ? (p.gone || (p.gone = t)) : out; if (out == null && !fin) { up++; if (here) { open_++; if (!p.bot) folk++; } } if (fin && !p.bot) last = Math.max(last, fin); if (fin && (!first || fin < first)) first = fin; st.push({ p: p, out: out, fin: fin, b: d.b });
    });
    var race = Rn.mode === 'race', over = race ? open_ === 0 || (!folk && last && t > last + 2.5) || (first && t > first + 18) || t > 150 : up <= (Rn.ps.length > 1 ? 1 : 0) || t > 170; if (!over) { h.wait = 0; return; } if (!h.wait) { h.wait = t; return; } if (t - h.wait < 0.7) return;
    st.sort(byPlace(race));
    N.hs = { ph: 'end', id: h.id, mode: h.mode, bots: h.bots, seed: h.seed, w: h.w, t0: h.t0, el: h.el, bl: h.bl, nx: N.now() + (isPub() ? 8000 : 0), rk: st.map(row(race)) }; N.send(true);
  }
  function endNet(h) {
    O.shown = O.done = h.id; var at = -1, real = 0, race = h.mode === 'race', end = places(h), rk = end.rk, met = function (u) { return /^b\d$/.test(u) || (O.jd[u] && O.jd[u].up > 0); }; rk.forEach(function (e, i) { if (e[0] === N.uid) at = i; else if (!/^b\d$/.test(e[0]) && met(e[0])) real++; });
    var a = []; if (at >= 0 && G.me) { var pay = [30, 20, 14, 10, 8, 6, 5, 5][at]; bank(); sv.coins += pay; if (race && G.me.fin) count('race', 1); if (at === 0 && rk.length > 1 && end.ok) { sv.wins++; count('win', 1); if (real) stat('add', 'wins', 1); } a = gotLines(); fillMis(); save(); a.push(null);
      if (!TEST && window.BackRoomElo && real && end.ok) try { BackRoomElo.report({ id: N.room + ':' + h.id, won: at === 0, opp: rk.map(function (e, i) { return { u: e[0], bot: /^b\d$/.test(e[0]) ? 1 : 0, s: i > at ? 1 : 0, i: i }; }).filter(function (e) { return e.i !== at && met(e.u); }) }); } catch (e) {}
      a[a.length - 1] = '<div>' + esc(T('+{n} coins', { n: pay + G.me.coins })) + '</div>'; }
    a.unshift(rankRows(rk.map(function (e) { return { me: e[0] === N.uid, ch: e[2], n: e[1], v: /s$/.test(e[3]) ? e[3] : T('row {n}', { n: e[3] }) }; })));
    showRes(at >= 0 ? ord(at + 1) : '–', at === 0 ? T(race ? 'First over the line!' : 'Last one standing!') : T('{n} wins', { n: rk[0] ? rk[0][1] : '' }), isPub() ? '' : N.amHost ? T('Next round brings everyone along.') : T('The host starts the next round.'), a); $('rAgain').hidden = isPub(); $('rAgain').textContent = N.amHost ? 'Next round' : 'Back to the room'; if (at === 0) { S.win(); party(); }
  }
  $('rAgain').addEventListener('click', function () { if (G.mode !== 'online' || !N.on) return; clearNet(); if (N.amHost) { hostStart(); return; } show('ovNet', true); lobby(); });
  function clearNet() { show('res', false); G.go = 0; G.t0 = 0; startMenu(); }
  addEventListener('pagehide', function () { bank2(); if (N.on) N.leave(); });
  // Back again with the browser's Forward button, and the page was kept as it was: the room is gone, so the menu and not a race that stands still.
  addEventListener('pageshow', function (e) { if (e.persisted && G.mode === 'online' && !N.on) startMenu(); });
  function fromHash() { var m = /^#cr-([a-z0-9-]{1,12})$/.exec(location.hash); if (!m) return; $('room').value = m[1]; show('ovNet', true); lobby(); setTimeout(function () { $('joinRoom').focus(); }, 60); }

  startMenu(); segs(); requestAnimationFrame(frame); fromHash(); (window.requestIdleCallback || setTimeout)(function () { setTimeout(function () { resend(); loadRank(); }, 1500); });
  if (document.fonts) document.fonts.ready.then(function () { if (G.mode === 'menu') markBest(); });
  if (TEST) window.__rh = { G: G, V: V, R: R, N: N, O: O, sv: sv, save: save, press: press, startEndless: startEndless, startDaily: startDaily, startRound: startRound, startDuo: startDuo, startMenu: startMenu, tick: tick, step: step, endSolo: endSolo, fresh: fresh, drawMenu: drawMenu, hud: hud,
    // jump to a row of a world for pictures and checks
    at: function (o) { fresh({ seed: o.seed || 7, world: o.world || 0 }); G.mode = 'endless'; G.me = G.Rn.ps[0]; mine(G.me); G.me.r = G.me.best = G.me.sr = o.row || 0; G.me.x = o.x || 0; G.me.inv = o.inv ? 1e9 : 0; G.Rn.i = Math.floor((o.t || 0) * 120); G.Rn.t = G.Rn.i / 120; G.snap = 1; G.menu = 0; play(); } };
})();
