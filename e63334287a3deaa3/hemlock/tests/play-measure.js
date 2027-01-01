/*
 * Starving Trials: how hard is it, really? Whole solo matches played by a clumsy, slow, human-like player, through the game's own
 * controls (the keys, the mouse and where the camera looks), much faster than real time and without drawing.
 *   node e63334287a3deaa3/hemlock/tests/play-measure.js duel   [easy,normal,hard] [how many]
 *   node e63334287a3deaa3/hemlock/tests/play-measure.js stand  [easy,normal,hard] [how many]     (the same duel, but the player does nothing at all)
 *   node e63334287a3deaa3/hemlock/tests/play-measure.js match  [easy,normal,hard] [how many]
 *   node e63334287a3deaa3/hemlock/tests/play-measure.js sleep  [easy,normal,hard] [how many]     (walks off, then sleeps up a tree all match)
 *   node e63334287a3deaa3/hemlock/tests/play-measure.js idle   [easy,normal,hard] [how many]     (never touches a key)
 *   node e63334287a3deaa3/hemlock/tests/play-measure.js kinds  [easy,normal,hard] [how many]     (no player: what each kind of contender does, and
 *                                                                                               which side the dangers and the crates come down on)
 * GAME=<folder> measures another copy of the site (a check-out of an older commit, for before and after); HZ=30 plays at 30 steps a
 * second; ASSIST=0|1 turns "Turn to face the nearest foe" off or on (left out: as a new player gets it); TRY='{"normal":{"hit":0.6}}' tries other numbers for
 * a level (HK.LEVELS, and skill for HK.BOT_SKILL); ABLE=1 plays as someone who has learned the game on Easy (guards against one
 * swing in two, strikes back after stopping one, aims a little better, always backs out of a fight when badly hurt); JOBS browsers at a time.
 *
 * The player: sees everything a quarter of a second late (and only what is in front of them, or has just hit them); aims with an
 * error that wanders up to about 14 degrees; swings every half to one second when they think a foe is near; raises a guard for about
 * one swing in four they see coming; runs from a fight when badly hurt only half the time; eats and bandages when nobody is about;
 * needs two seconds to do anything about a danger they are standing in. It is a stand-in, not a person: it never panics, never gets
 * lost and never learns, so read the numbers as before against after, not as what a player will get.
 */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.GAME || path.join(__dirname, '../../..')), G = '/e63334287a3deaa3/hemlock/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const what = process.argv[2] || 'match', levels = (process.argv[3] || 'easy,normal,hard').split(','), N = +process.argv[4] || 20, HZ = +process.env.HZ || 60, JOBS = +process.env.JOBS || 4;
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });

/* ---- in the page ---- */
function inPage() {
  const K = __HK__, M = HK.Match, W = HK.World, T = HK.TUNING, A = HK.Arena;
  const REACH = { fist: 1.1, knife: 1.3, sword: 1.9, axe: 1.7, spear: 2.4, bow: 1.4, item: 1 }, LATE = 0.25, R = Math.random;
  const W0 = window.W0 = { down: {}, set(code, on) { if (!!this.down[code] === on) return; this.down[code] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); } };
  K.manual(true); K.nodraw(true);
  document.documentElement.style.display = 'none'; window.requestAnimationFrame = () => 0;      // (or the browser spends twice as long again on pictures nobody sees)
  // the pieces of the world the player goes by, LATE seconds old
  function Player() { this.hist = []; this.err = 0; this.errTo = 0; this.errT = 0; this.nextSwing = 0; this.seen = {}; this.guardFrom = 0; this.guardTo = 0; this.yaw = M.me.yaw; this.run = false; this.goal = null; this.hazT = 0; this.brave = !window.ABLE && R() < 0.5; this.lastX = 0; this.lastZ = 0; this.stuck = 0; this.side = 0; this.sideT = 0; this.held = 0; }
  Player.prototype.step = function (t, dt, o) {
    const me = M.me, h = this.hist; o = o || {};
    h.push({ t, l: M.chars.filter(c => c !== me && c.alive).map(c => ({ c, x: c.pos.x, z: c.pos.z, a: c.act.type, s: c.act.seq, at: c.act.t, w: c.act.w, hid: c.concealed })).concat(M.animals.filter(a => a.alive && a.kind !== 'deer' && a.ai && a.ai.target === me).map(a => ({ c: a, beast: true, x: a.pos.x, z: a.pos.z }))) });
    while (h.length > 2 && h[1].t <= t - LATE) h.shift();
    const see = h[0].l, hurtBy = me.lastHitT != null && HK.now() - me.lastHitT < 6000 ? me.lastHitBy : null;
    let foe = null, fd = 1e9;
    for (const s of see) { const d = Math.hypot(s.x - me.pos.x, s.z - me.pos.z); if (d >= fd || d > (s.c.id === hurtBy ? 40 : 30) || (s.hid && d > 3)) continue; if (s.c.id !== hurtBy && d > 3 && Math.abs(HK.angDiff(Math.atan2(s.x - me.pos.x, s.z - me.pos.z), this.yaw)) > 1.1) continue; fd = d; foe = s; }
    // the hand on the mouse
    if (t > this.errT) { this.errT = t + 0.35 + R() * 0.4; this.errTo = (R() + R() - 1) * (window.ABLE ? 0.18 : 0.25); }
    this.err += (this.errTo - this.err) * Math.min(1, dt * 5);
    let want = this.yaw, fwd = 0, side = 0, run = false, block = false, jump = false;
    const cls = HK.Rig.clsOf(me.item), armed = me.item && HK.ITEMS[me.item].kind === 'weapon' && me.item !== 'bow';
    const zone = M.zone, out = Math.hypot(me.pos.x - zone.x, me.pos.z - zone.z) > zone.r - 4, late = zone.nr < zone.r - 1 && Math.hypot(me.pos.x - zone.nx, me.pos.z - zone.nz) > zone.nr - 6 && (zone.shrinking || zone.nextIn < 25);
    const hz = A.unsafe(me.pos.x, me.pos.z, t, 1); this.hazT = hz ? this.hazT + dt : 0;
    const engage = foe && (fd < (armed ? 9 : 4) || foe.c.id === hurtBy && fd < 16) && !(me.hp < 35 && !this.brave && fd > 2);
    const go = (x, z, fast) => { want = Math.atan2(x - me.pos.x, z - me.pos.z); fwd = 1; run = fast; return Math.hypot(x - me.pos.x, z - me.pos.z); };
    if (o.fight && !foe && o.foe) go(o.foe.pos.x, o.foe.pos.z, false);
    else if (engage) {
      want = Math.atan2(foe.x - me.pos.x, foe.z - me.pos.z) + this.err;
      const reach = foe.beast ? 1.9 : REACH[cls] || 1.1;
      fwd = fd > reach ? 1 : fd < 0.8 ? -1 : 0; side = fd < 3 ? Math.sin(t * 1.3) * 0.5 : 0;
      if (!foe.beast && foe.a === 'attack' && this.seen[foe.c.id] !== foe.s && fd < 3.2) { this.seen[foe.c.id] = foe.s; if (R() < (window.ABLE ? 0.5 : 0.25)) { this.guardFrom = t + R() * 0.12; this.guardTo = this.guardFrom + 0.5 + R() * 0.5; } }
      block = t >= this.guardFrom && t < this.guardTo;
      if (window.ABLE && me.riposteT > 0 && me.riposteT < 0.85) { block = false; this.guardTo = 0; this.nextSwing = Math.min(this.nextSwing, t); }      // (a quarter of a second to see that they stopped it, then strikes back)
      if (!block && fd < reach + 0.35 && t > this.nextSwing && me.stamina > 6) { K.mouse(true, false); this.held = 2; this.nextSwing = t + 0.5 + R() * 0.5; }
    } else if (foe && me.hp < 35 && !this.brave && fd < 14) go(me.pos.x * 2 - foe.x, me.pos.z * 2 - foe.z, true);
    else if (out || late) go(zone.nx, zone.nz, true);
    else if (this.hazT > 2) { let bx = me.pos.x - hz.x, bz = me.pos.z - hz.z; const l = Math.hypot(bx, bz) || 1; if (hz.kind === 'fire' && hz.ux != null) { bx = -hz.uz * Math.sign(bx * -hz.uz + bz * hz.ux || 1); bz = hz.ux * Math.sign(bx * hz.ux || 1); } go(me.pos.x + bx / l * 20, me.pos.z + bz / l * 20, true); }
    else {
      const calm = !foe || fd > 14, has = k => me.slots().find(s => s && HK.ITEMS[s.type].kind === k && !(M.toxic[s.type] > 0));
      if (calm && me.act.type === 'idle' && me.grounded) { if (me.hp < 60 && has('heal')) me.consume('heal'); else if ((me.hunger < 55 || me.hp < 75) && has('food')) me.consume('food', has('food').type); }
      // something to pick up that is worth it, else on to the next cache
      const own = me.slots().filter(Boolean).map(s => s.type), rank = Math.max(0, ...own.map(s => HK.ITEMS[s].rank || 0));
      if (!this.goal || t > this.goal.till || (this.goal.it && !HK.Items.get(this.goal.it.id))) {
        let b = null, bs = 0;
        for (const it of HK.Items.list.values()) { const q = HK.ITEMS[it.type], d = Math.hypot(it.pos.x - me.pos.x, it.pos.z - me.pos.z); if (d > (rank < 2 ? 40 : 20) || Math.abs(it.pos.y - me.pos.y) > 2.5 && d < 6 || Math.hypot(it.pos.x - zone.nx, it.pos.z - zone.nz) > zone.nr) continue;
          const v = q.kind === 'weapon' ? (it.type !== 'bow' && q.rank > rank ? 6 : 0) : q.kind === 'heal' ? 4 : q.kind === 'pack' ? (me.hasPack ? 0 : 3) : q.kind === 'food' ? (M.toxic[it.type] ? 0 : own.length < 4 ? 2 : 0) : 0; const s = v / (1 + d / 8); if (s > bs) { bs = s; b = it; } }
        if (b) this.goal = { x: b.pos.x, z: b.pos.z, it: b, till: t + 14 };
        else { const l = W.caches.filter(c => Math.hypot(c.x - zone.nx, c.z - zone.nz) < zone.nr - 5 && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 12).sort((p, q) => Math.hypot(p.x - me.pos.x, p.z - me.pos.z) - Math.hypot(q.x - me.pos.x, q.z - me.pos.z)), c = l[Math.floor(R() * Math.min(4, l.length))]; this.goal = c ? { x: c.x, z: c.z, till: t + 40 } : { x: zone.nx + (R() - 0.5) * zone.nr, z: zone.nz + (R() - 0.5) * zone.nr, till: t + 12 }; }
      }
      const d = go(this.goal.x, this.goal.z, t < 25 && !armed);
      if (this.goal.it && d < 1.7) { M.tryPickup(me, this.goal.it); this.goal.till = Math.min(this.goal.till, t + 0.4); } else if (d < 2.5) this.goal = null;
      // the best blade in hand
      let bi = -1, br = 0; me.belt.forEach((s, i) => { const r = s && s.type !== 'bow' ? HK.ITEMS[s.type].rank || 0 : 0; if (r > br) { br = r; bi = i; } }); if (bi >= 0 && bi !== me.sel && me.act.type === 'idle') me.select(bi);
    }
    // stuck against something: to one side for a moment
    this.stuck += dt; if (this.stuck > 1) { if (fwd > 0 && !engage && Math.hypot(me.pos.x - this.lastX, me.pos.z - this.lastZ) < 0.8) { this.sideT = t + 0.9; this.side = R() < 0.5 ? 1.4 : -1.4; jump = true; } this.stuck = 0; this.lastX = me.pos.x; this.lastZ = me.pos.z; }
    if (t < this.sideT) want += this.side;
    const turn = HK.angDiff(want, this.yaw), mt = 6 * dt; this.yaw = HK.wrap(this.yaw + Math.max(-mt, Math.min(mt, turn)));
    this.keys(fwd, side, run && me.stamina > 15, block, jump);
  };
  Player.prototype.keys = function (fwd, side, run, block, jump) {
    const me = M.me;
    if (run && fwd > 0 && !this.run) { W0.set('KeyW', false); W0.set('KeyW', true); W0.set('KeyW', false); }
    this.run = run && fwd > 0;
    if (!this.run && W0.down.KeyW && me.sprinting) W0.set('KeyW', false);
    W0.set('KeyW', fwd > 0); W0.set('KeyS', fwd < 0); W0.set('KeyA', side < -0.25); W0.set('KeyD', side > 0.25); W0.set('ShiftLeft', !!block);
    if (jump) K.press('jump');
    if (this.held > 0 && --this.held === 0) K.mouse(false, false);
    const p = -0.12; K.look(this.yaw, p); K.aim(me.pos.x + Math.sin(this.yaw) * 12, me.pos.y + 1.3 + 12 * Math.tan(p) + 0.4, me.pos.z + Math.cos(this.yaw) * 12);
  };
  if (window.TRY) for (const l in TRY) { Object.assign(HK.LEVELS[l], TRY[l]); if (TRY[l].skill) HK.BOT_SKILL[l] = TRY[l].skill; }
  const cam = HK.Game.camera; let skyT = 0;
  function step(t) { if (t >= skyT || t < skyT - 2) { skyT = t + 0.5; cam.position.set(M.me.pos.x, M.me.pos.y + 3, M.me.pos.z - 3); HK.Sky.update(Math.max(0, t), cam.position); } K.step(1); }
  function begin(level) { for (const k in W0.down) W0.set(k, false); K.mouse(false, false); HK.settings.bots = level; skyT = 0; document.getElementById('msgs').textContent = ''; HK.Game.startSolo('Tester'); K.manual(true); }
  const rest = () => { if (window.gc && rested % 2400 === 0) gc(); return new Promise(r => setTimeout(r)); };      // (or the browser never clears up, and runs out of memory)
  let rested = 0;
  window.playMatch = async function (level, how) {
    begin(level);
    const me = M.me, p = new Player(), dt = 1 / 60, o = { at35: 0, at60: 0, t: 0, place: 0, by: '', hits: 0, dealt: 0 }; let far = null;
    while (M.phase !== 'end' && M.time() < 1100) {
      const t = M.time();
      if (t > 0 && me.alive && how === 'match') p.step(t, dt);
      else if (t > 0 && me.alive && how === 'sleep') {
        // walks off to a tree about ninety metres out, up it, and asleep; up again only when woken
        if (!far) { const l = W.trees.filter(q => Math.hypot(q.x - me.pos.x, q.z - me.pos.z) < 110 && Math.hypot(q.x, q.z) > 70 && q.perchY - q.y > 2 && Math.hypot(q.x - M.zones[M.zones.length - 1].x1, q.z - M.zones[M.zones.length - 1].z1) < 130); far = l[Math.floor(R() * l.length)] || W.nearestTree(60, 60, 60); }
        const zn = M.zone; if (!me.sleeping && me.onPlat && (Math.hypot(me.pos.x - zn.nx, me.pos.z - zn.nz) > zn.nr - 3 && (zn.shrinking || zn.nextIn < 20))) { const c = W.nearestTree(zn.nx, zn.nz, 40); if (c && c !== far) { far = c; me.startClimb(W.nearestTree(me.pos.x, me.pos.z, 2.5)); p.off = true; } }
        if (me.sleeping) { if (Math.hypot(me.pos.x - zn.nx, me.pos.z - zn.nz) > zn.nr - 3 && (zn.shrinking || zn.nextIn < 20)) me.wake(); }
        else if (me.climb) p.keys(p.off ? -1 : 1, 0, false, false, false);
        else if (me.onPlat && Math.hypot(me.pos.x - far.x, me.pos.z - far.z) < 2.5) { p.keys(0, 0, false, false, false); me.inp.mz = 0; if (me.act.type === 'idle' && me.hunger > 0) me.sleep(); }
        else { p.off = false; const d = Math.hypot(far.x - me.pos.x, far.z - me.pos.z); p.yaw = Math.atan2(far.x - me.pos.x, far.z - me.pos.z); p.stuck += dt; if (p.stuck > 1) { if (Math.hypot(me.pos.x - p.lastX, me.pos.z - p.lastZ) < 0.8) { p.sideT = t + 0.9; p.side = R() < 0.5 ? 1.4 : -1.4; } p.stuck = 0; p.lastX = me.pos.x; p.lastZ = me.pos.z; } if (t < p.sideT) p.yaw += p.side; p.keys(1, 0, d > 5 && me.stamina > 25, false, false); if (d < far.r + 0.9 && me.grounded) me.startClimb(far); }
      }
      step(t); if (++rested % 100 === 0) await rest();
      if (M.time() < 35) o.at35 = 12 - M.aliveCount(); if (M.time() < 60) o.at60 = 12 - M.aliveCount();
      if (!me.alive && !o.t) { o.t = M.time(); const e = M.log.find(q => q.id === me.id); o.place = e.place; o.by = e.say(); if (o.t > 60 && how !== 'sleep') break; }
      if (!me.alive && M.time() > 61 && how !== 'idle') break;
    }
    if (me.alive) { o.t = M.time(); o.place = 1; o.by = 'won'; }
    o.end = M.time(); o.dealt = me.kills; o.hits = M.mine.hits; o.best = !!(M.placed && M.placed.best); return o;
  };
  window.playKinds = async function (level) {
    begin(level); const me = M.me, S = {}, seen = new Set(), wild = [0, 0], crates = [0, 0]; me.hurt = () => {}; me.step = () => {}; me.present = false; me.pos.set(280, W.h(280, 280), 280);
    for (const k of M.KINDS || ['all']) S[k] = { n: 0, water: 0, lurk: 0, crate: 0, crateN: 0, day: 0, dayN: 0, night: 0, nightN: 0, t: 0, c: 0, p: 0, w: 0, k: 0 };
    while (M.phase !== 'end' && M.time() < 1100) {
      step(M.time()); if (++rested % 100 === 0) await rest(); const t = M.time(); if (rested % 30 || t < 45 || t > 420) continue;
      for (const e of A.events) if (e.placed && !seen.has(e)) { seen.add(e); (e.kind === 'drop' ? crates : wild)[!A.isWild || A.isWild(e.x, e.z, M.zone) ? 0 : 1]++; }
      for (const c of M.chars) if (c !== me && c.alive) { const s = S[(M.kindOf && M.kindOf[c.id]) || 'all']; if (!s) continue; s.n++; if (W.ponds.some(q => Math.hypot(q.x - c.pos.x, q.z - c.pos.z) < q.r + 20)) s.water++; if (c.ai.state === 'hide' && c.concealed) s.lurk++;
        const g = A.gift(c.pos.x, c.pos.z, t, 90); if (g) { s.crateN++; if (Math.hypot(g.x - c.pos.x, g.z - c.pos.z) < 15) s.crate++; } const f = c.ai.state === 'fight' && c.ai.target && c.ai.target.isChar; if (HK.Sky.night > 0.5) { s.nightN++; if (f) s.night++; } else { s.dayN++; if (f) s.day++; } }
    }
    for (const c of M.chars) if (c !== me) { const s = S[(M.kindOf && M.kindOf[c.id]) || 'all'], l = M.log.find(q => q.id === c.id); if (s) { s.t += l ? l.t : M.time(); s.c++; s.p += l ? l.place : 1; s.k += c.kills; if (!l || l.place === 1) s.w++; } }
    return { S, wild, crates };
  };
  // one bot with an axe against the player with a sword or a knife, both whole, six metres apart, mid-match
  window.playDuel = async function (level, i, stand) {
    begin(level); M.t0 = HK.now() - 130000; M.zones = []; A.events.length = 0; const me = M.me, b = M.chars[1]; K.step(1);
    for (const c of M.chars) if (c !== me && c !== b) { c.present = false; c.alive = false; c.pos.set(280, 5, 280); }
    for (const a of M.animals) { a.alive = false; a.pos.x = -280; }
    const won0 = M.checkWin; M.checkWin = () => {}; HK.Items.clear();
    me.pos.set(30, W.h(30, 0), 0); b.pos.set(30, W.h(30, 6), 6); me.give(i % 2 ? 'knife' : 'sword', 1); b.give('axe', 1); b.ai.state = 'roam'; b.ai.foughtAt = 130;
    b.yaw = Math.PI; me.yaw = 0; const p = new Player(); p.brave = true; let first = 0, hp = me.hp, n = 0, hits = [], big = 0; const s0 = M.time();
    while (me.alive && b.alive && M.time() - s0 < 180) { const t = M.time(); if (!stand) p.step(t, 1 / 60, { fight: true, foe: b }); step(t); if (++rested % 100 === 0) await rest(); if (me.hp < hp - 2) { if (!first) first = t; n++; hits.push([t, hp - me.hp]); } hp = me.hp; }
    M.checkWin = won0; const e = M.time();
    for (let q = 0; q < hits.length; q++) { let s = 0; for (let z = q; z < hits.length && hits[z][0] - hits[q][0] <= 4; z++) s += hits[z][1]; big = Math.max(big, s); }
    return { out: !me.alive, won: !b.alive, t: e - s0, sinceHit: first ? e - first : 0, hits: n, dealt: M.mine.hits, big };
  };
}
const med = l => { l = l.slice().sort((a, b) => a - b); return l.length ? l.length % 2 ? l[(l.length - 1) / 2] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2 : NaN; }, avg = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), f1 = v => v.toFixed(1), mm = s => Math.floor(s / 60) + ':' + ('0' + Math.round(s % 60)).slice(-2);
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port, jobs = [], got = {}; let fails = 0; let turn = Promise.resolve();
  for (const l of levels) { got[l] = []; for (let i = 0; i < N; i++) jobs.push([l, i]); }
  await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, async () => {
    // (a new browser every few matches, to keep what one uses in bounds; one loads at a time, since building the forest
    // takes the most memory; a match lost to a crash is played again)
    while (jobs.length) { let b = null, j = null, free = null; try {
    const before = turn; turn = new Promise(r => { free = r; }); await before;
    b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--enable-webgl', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--disable-gpu-compositing'] });
    const p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(); p.on('pageerror', e => console.log('page error', e.message)); p.setDefaultTimeout(0);
    await p.route(u => !u.href.startsWith(base), r => r.abort());
    if (HZ !== 60) await p.route('**/hemlock/js/main.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(ROOT + G + 'js/main.js', 'utf8').replace('STEP = 1 / 60', 'STEP = 1 / ' + HZ) }));
    await p.goto(base + G + '?test&solo'); await p.waitForFunction('window.__HK__ && HK.Match.phase !== "menu" && !LoadScreen.up', null, { timeout: 180000, polling: 300 }); await p.unrouteAll();
    free(); if (process.env.TRY) await p.evaluate(o => { window.TRY = o; }, JSON.parse(process.env.TRY)); await p.evaluate(inPage); if (process.env.ABLE) await p.evaluate(() => { window.ABLE = true; }); if (process.env.ASSIST) await p.evaluate(a => { HK.settings.assist = a; }, process.env.ASSIST === '1');
    for (let k = 0; k < 8; k++) { j = jobs.shift(); if (!j) break; const r = await p.evaluate(([w, l, i]) => w === 'kinds' ? playKinds(l) : w === 'duel' || w === 'stand' ? playDuel(l, i, w === 'stand') : playMatch(l, w), [what, j[0], j[1]]); got[j[0]].push(r); if (process.env.SAY) console.log(j[0], JSON.stringify(r)); j = null; }
    } catch (e) { console.log('(again: ' + e.message.split('\n')[0].slice(0, 80) + ')'); if (j) jobs.unshift(j); if (++fails > 12) throw e; }
    free(); if (b) await b.close().catch(() => {});
    }
  }));
  for (const l of levels) {
    const g = got[l];
    if (what === 'kinds') {
      const pc = (a, b) => (b ? (100 * a / b).toFixed(0) : '-') + '%'; for (const k of Object.keys(g[0].S)) { const s = {}; for (const r of g) for (const q in r.S[k]) s[q] = (s[q] || 0) + r.S[k][q]; console.log(`${l}, ${k}: by the water ${pc(s.water, s.n)}, hidden in a bush ${pc(s.lurk, s.n)}, beside a crate that is down ${pc(s.crate, s.crateN)}, fighting by day ${pc(s.day, s.dayN)} by night ${pc(s.night, s.nightN)}, lives ${mm(s.t / s.c)}, place ${f1(s.p / s.c)}, wins ${pc(s.w, s.c)}, felled ${f1(s.k / s.c)}`); }
      const w = [0, 0, 0, 0]; for (const r of g) { w[0] += r.wild[0]; w[1] += r.wild[1]; w[2] += r.crates[0]; w[3] += r.crates[1]; } console.log(`${l}: dangers on the wild side ${w[0]} of ${w[0] + w[1]}, crates ${w[2]} of ${w[2] + w[3]}`); continue;
    }
    if (what === 'duel' || what === 'stand') { const lost = g.filter(r => r.out), h = lost.map(r => r.sinceHit); console.log(`${l}: ${g.length} ${what === 'stand' ? 'times standing still before an axe' : 'duels against an axe'}; the player lost ${lost.length}, won ${g.filter(r => r.won).length}. First hit to out: median ${f1(med(h))} s, shortest ${f1(Math.min(...h))}, under 8 s ${h.filter(x => x < 8).length}. Meeting to out: median ${f1(med(lost.map(r => r.t)))} s. Hits taken ${f1(avg(g.map(r => r.hits)))}, landed ${f1(avg(g.map(r => r.dealt)))}. Most health lost in any 4 s: median ${f1(med(g.map(r => r.big)))}, worst ${f1(Math.max(...g.map(r => r.big)))}`); }
    else { const by = {}; for (const r of g) { const k = r.by.replace(/Tester/, '').replace(/ to \S+’s/, ' to').replace(/ to [A-Z]\w+$/, '').trim(); by[k] = (by[k] || 0) + 1; }
      console.log(`${l}: ${g.length} matches; out after 35 s: ${f1(avg(g.map(r => r.at35)))} (most ${Math.max(...g.map(r => r.at35))}), after 60 s: ${f1(avg(g.map(r => r.at60)))}. The player: alive median ${mm(med(g.map(r => r.t)))} (shortest ${mm(Math.min(...g.map(r => r.t)))}), median place ${med(g.map(r => r.place))}, won ${g.filter(r => r.by === 'won').length}, out in the first minute ${g.filter(r => r.t < 60).length}. Felled ${f1(avg(g.map(r => r.dealt)))}. ${JSON.stringify(by)}` + (what === 'idle' || what === 'sleep' ? ` Places ${g.map(r => r.place).sort((a, b) => a - b).join(',')}; matches ended ${mm(med(g.map(r => r.end)))}; "best yet" ${g.filter(r => r.best).length}` : '')); }
  }
  server.close();
})();
