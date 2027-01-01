/*
 * Starving Trials: do the bots behave better than they did, and what does it cost? Real solo matches and short staged
 * situations, stepped much faster than real time and without drawing. It leans on play-measure.js, next to it: the
 * clumsy stand-in player, the duels and the matches with no player are that file's own.
 *   node e63334287a3deaa3/hemlock/tests/brain-check.js scenes  [easy,normal,hard] [times each]   (staged situations: SCENES below)
 *   node e63334287a3deaa3/hemlock/tests/brain-check.js matches [easy,normal,hard] [how many]     (whole matches, bots only)
 *   node e63334287a3deaa3/hemlock/tests/brain-check.js player  [easy,normal,hard] [how many]     (play-measure's match, and how many bots are after the player)
 *   node e63334287a3deaa3/hemlock/tests/brain-check.js duels   [easy,normal,hard] [how many]     (play-measure's duel)
 *   node e63334287a3deaa3/hemlock/tests/brain-check.js cost    [easy,normal,hard] [how many]     (time and memory with 11 bots; wants the machine to itself)
 *   node e63334287a3deaa3/hemlock/tests/brain-check.js compare before.json after.json            (two saved runs of one part, side by side)
 * GAME=<folder> measures another copy of the site; OUT=<file.json> keeps every match or scene; JOBS browsers at a time (2);
 * SEED=1 picks the dice (match 5 of one run meets the same forest, bots and luck as match 5 of any other, until the bots
 * choose differently); ONLY=lost,patch25 plays only those scenes. A lone match takes about a minute; a page
 * takes 10 to 30 seconds to open.
 *
 * Cost: BASE=<folder> plays the same match on a second copy, side by side, the two swapping every TURN=100 of the STEPS=3000,
 * so that a slow spell of the machine falls on both. First try a copy against itself: it should come out close to 1, and with
 * EXTRA=0.1 (a tenth more work on one side) close to 1.1. It runs at full speed (SLOW=1). SLOW=4 has the browser imitate a
 * processor 4 times slower, and was the setting until December 2026: dropped because it could not be trusted. A copy against
 * itself came out at 0.93, and work added outside the bots' part made that part look cheaper by almost half. So the
 * numbers hold for the machine they were taken on, and prove nothing about a slow laptop or a phone. DUMP=<file> keeps where the memory went.
 *
 * Everything is judged by what a bot does: where it goes, whom it reaches, whether it bandages. ai.state and ai.target
 * are read where every version has them; ai.branch and ai.pick are printed if they are there and never needed.
 */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const HOME = path.join(__dirname, '../../..'), ROOT = path.resolve(process.env.GAME || HOME), G = '/e63334287a3deaa3/hemlock/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const what = process.argv[2] || 'scenes', cmp = what === 'compare', levels = cmp ? [] : (process.argv[3] || 'easy,normal,hard').split(','), N = +process.argv[4] || { scenes: 10, matches: 1, player: 2, duels: 10, cost: 1 }[what] || 1;
const JOBS = what === 'cost' ? 1 : +process.env.JOBS || 2, SEED = +process.env.SEED || 1, SLOW = +process.env.SLOW || 1, STEPS = +process.env.STEPS || 3000, TURN = +process.env.TURN || 100, EXTRA = +process.env.EXTRA || 0;

// name: [what happens, { measure: [what it says, '>=' or '<=', the share of scenes that passes] }]
const SCENES = {
  lost: ['chased round a big rock, then out of sight and hearing, 18 m on', { left: ['does not walk up to where they really are', '>=', 0.7], went: ['goes to where it last saw them', '>=', 0.7], looks: ['looks about there for 2 s', '>=', 0.6], gaveup: ['has given up 20 s later', '>=', 0.8] }],
  back: ['the same, once it has given up, with others still about', { again: ['is back within 8 m of them in the next 25 s', '<=', 0.05] }],
  wander: ['nobody to look for: it starts whole where it would have last seen somebody', { again: ['happens to come within 8 m of where they would be, in 25 s', '<=', 1] }],      // (no pass or fail: what chance alone gives, to judge `back` by)
  // (for the next ones the limit is not in here: what counts is the share against its own `wander...`, the same with nobody there)
  back60: ['as `back`, watched for a minute', { again60: ['is back within 8 m of them in 60 s', '<=', 1], again25: ['in the first 25 s', '<=', 1] }],
  calledback: ['lost somebody and gave them up; 26 s on, crows call it from about 40 m off to where they still are', { came: ['is within 14 m of them in the 40 s after the call', '<=', 1] }],
  uncalled: ['the same, and no crows', { came: ['is within 14 m of them in the same 40 s', '<=', 1] }],
  wander60: ['as `wander`, watched for a minute', { again60: ['comes within 8 m of the spot in 60 s', '<=', 1], again25: ['in the first 25 s', '<=', 1] }],
  fledlost: ['ran from a better armed person, who is then out of sight and hearing', { again: ['comes within 8 m of them in 40 s', '<=', 1] }],
  wanderfled: ['the same with nobody there', { again: ['comes within 8 m of the spot in 40 s', '<=', 1] }],
  farlost: ['a hunter loses sight of a person at 35 m', { again: ['comes within 8 m of them in 40 s', '<=', 1] }],
  wanderfar: ['the same with nobody there', { again: ['comes within 8 m of the spot in 40 s', '<=', 1] }],
  boarsearch: ['a boar charges while it searches (or, if it never searches, while it walks)', { reacts: ['flees, fights or climbs within 2 s', '>=', 0] }],
  farlost2: ['a hunter loses sight of a person at 40 m, who then moves 20 m aside unseen', { aims: ['sets off for within 12 m of where they really are, in 40 s', '<=', 1], again: ['comes within 8 m of them', '<=', 1] }],
  wanderfar2: ['the same with nobody there', { aims: ['sets off for within 12 m of the spot, in 40 s', '<=', 1], again: ['comes within 8 m of it', '<=', 1] }],
  fledlost2: ['ran from a better armed person and lost them, its last fight long ago', { aims: ['once it stops running, first sets off for within 26 m of where they are', '<=', 1] }],
  wanderfled2: ['the same with nobody there', { aims: ['first sets off for within 26 m of the spot', '<=', 1] }],
  boarsearch2: ['a boar 14 m off goes for it while it searches (or, if it never searches, while it walks), a tree near', { early: ['flees, fights or climbs while the boar is over 7 m off', '>=', 0] }],
  headbush: ['a person hidden in a bush 6 m off, never seen', { head: ['its head turns to them', '<=', 0.05], guard: ['its guard goes up', '<=', 0.05] }],
  headrock: ['a person behind a rock 6 m off, never seen', { head: ['its head turns to them', '<=', 0.05], guard: ['its guard goes up', '<=', 0.05] }],
  headmixed: ['one person hidden behind a rock 6 m off, another in plain view 8 m off to the other side', { seen: ['its head turns to the one in view', '>=', 0.8], hidden: ['its head turns to the hidden one', '<=', 0.05] }],
  headplain: ['a person in plain view 6 m off', { head: ['its head turns to them', '>=', 0.8], guard: ['its guard goes up', '>=', 0.8] }],
  plain: ['the same chase in plain view', { kept: ['catches up', '>=', 0.95] }],
  patch36: ['badly hurt, a bandage, a foe 36 m off', { healed: ['patches up within 10 s', '>=', 0.8] }],
  patch25: ['on 40 health, a bandage, a foe standing 25 m off', { healed: ['patches up within 10 s', '>=', 0.7] }],
  patchrush: ['bandaging with a foe 25 m off, who is then at 14 m and sprinting in', { turned: ['having dropped the bandage, has its back to them for over 0.5 s of the next 3 without fleeing', '<=', 0.1] }],
  patch3: ['the same with the foe attacking from 3 m', { tried: ['starts a bandage under the blade', '<=', 0.05] }],
  pick9: ['a healthy armed foe at 9 m, a badly hurt one at 11 m', { weak: ['goes for the hurt one', '>=', 0.65] }],
  pick8: ['an unhurt foe at 8 m; one at 10 m, nearly dead, has just hit the bot', { weak: ['goes for the second', '>=', 0.8] }],
  picknear: ['a foe at 2.5 m, a nearly dead one at 12 m', { near: ['deals with the near one', '>=', 0.95] }],
  third: ['two others fighting 13 m off', { waits: ['stays out while both are strong', '>=', 0.5] }],
  fists: ['bare hands, a sword coming from 7 m', { runs: ['runs', '>=', 0.8] }],
  lasthurt: ['the last two, both badly hurt', { met: ['a blow lands within a minute', '>=', 0.85] }],
  lastbare: ['the last two, one with bare hands', { met: ['a blow lands within a minute', '>=', 0.85] }],
  crowd: ['a person with two bots on them already', { joined: ['a third joins in', '<=', 0.1] }],
  pile: ['a person in the open, five bots within 15 m', { alone: ['nobody goes for them at all', '<=', 0.1], mob: ['three or more on them most of the time', '<=', 0.25] }],
  still: ['two bots fighting', { stood: ['one stands idle for over 4 s with the other in reach', '<=', 0.05] }],
  flips: ['hurt, no bandage, a better armed foe coming', { steady: ['goes back on a decision 3 times or fewer in any 10 s', '>=', 0.9] }]
};

/* ---- in the page, after play-measure's inPage ---- */
function inCheck() {
  const K = __HK__, M = HK.Match, W = HK.World, A = HK.Arena, AI = HK.AI, P = HK.Char.prototype, DT = 1 / 60, KNOWN = ['roam', 'fight', 'flee', 'loot', 'zone', 'scatter', 'drop', 'hide', 'search', 'tree', 'perch', 'down'].concat(HK.Brain ? ['patch', 'watch'] : []);      // (the last two came with brain.js)
  const away = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), ray = W.ray, collide = W.collide, clear = W.clear, realStep = K.step, realBot = AI.botStep, realWin = M.checkWin;
  const pause = () => new Promise(r => setTimeout(r));
  let tally = null; let watch = null, rock = null, unseen = null, clock = null, blows = null;
  K.step = n => { for (let i = 0; i < (n || 1); i++) { realStep(1); if (watch) watch(); } };
  // a big rock that is only there for a scene (everything asks W.ray and W.collide), and somebody nothing can see
  W.ray = function (ox, oy, oz, dx, dy, dz, maxD, pad, step, noTrees) {
    const d = ray(ox, oy, oz, dx, dy, dz, maxD, pad, step, noTrees); if (!rock) return d;
    const r = rock.r + (pad || 0), ex = ox - rock.x, ez = oz - rock.z, a = dx * dx + dz * dz, b = ex * dx + ez * dz, q = b * b - a * (ex * ex + ez * ez - r * r); if (q <= 0 || a < 1e-9) return d;
    const t = Math.max(0, (-b - Math.sqrt(q)) / a); if ((-b + Math.sqrt(q)) / a < 0 || t >= d || oy + dy * t > rock.y1) return d;
    W.rayKind = 'rock'; W.rayRef = rock; return t;
  };
  W.collide = function (p, rad, y0, y1) { const h = collide(p, rad, y0, y1); if (!rock) return h; const dx = p.x - rock.x, dz = p.z - rock.z, d = Math.hypot(dx, dz) || 1e-4, rr = rad + rock.r; if (d >= rr) return h; p.x += dx / d * (rr - d); p.z += dz / d * (rr - d); return rock; };
  W.clear = function (a, b, pad) { return !(unseen && (a === unseen.eye || b === unseen.eye)) && clear(a, b, pad); };
  // bots that a scene drives itself (c.drive) or keeps where they are, thinking as they like (c.held: the way they face), and the clock on the rest
  AI.botStep = function brainCheckBotStep(c, dt, t) { if (c.drive) { still(c.inp); c.drive(c); return; } if (!clock) { const th = c.ai.think; realBot(c, dt, t); if (tally && c.ai.think > th && c.ai.pick) { tally.n++; tally[c.ai.pick] = (tally[c.ai.pick] || 0) + 1; if (c.ai.pick === 'leave' && c.ai.nearId != null && c.ai.nearId !== (c.ai.target && c.ai.target.id) && c.ai.nearD < c.ai.reach) tally.by++; } if (c.held != null) { still(c.inp); c.inp.yaw = c.held; } return; } const a = performance.now(); if (clock.from < 0) clock.from = a; realBot(c, dt, t); clock.to = performance.now(); };
  const still = i => { i.mx = i.mz = 0; i.jump = i.attack = i.heavy = i.use = i.drop = i.throwIt = i.sleep = i.eat = i.sprint = i.crouch = i.block = i.attackHeld = false; };
  const go = (c, x, z, run) => { c.inp.yaw = Math.atan2(x - c.pos.x, z - c.pos.z); const d = Math.hypot(x - c.pos.x, z - c.pos.z); if (d > 0.4) { c.inp.mz = 1; c.inp.sprint = !!run; } return d; };
  const hurt = P.hurt, consume = P.consume, finish = P.finishConsume;
  P.hurt = function (dmg, cl, quiet) { if (blows && this.alive && dmg > 0) blows(this, dmg, cl, quiet); return hurt.call(this, dmg, cl, quiet); };
  const meals = []; P.consume = function (k, ty) { const ok = consume.call(this, k, ty); if (ok) meals.push([this, HK.ITEMS[this.act.what].kind, 0, this.act.what]); return ok; };
  P.finishConsume = function (a) { meals.push([this, HK.ITEMS[a.what].kind, 1, a.what]); return finish.call(this, a); };
  const onDeath = M.onDeath; let deaths = null; M.onDeath = function (c, by, w, kind) { if (deaths) deaths(c, by, w, kind); return onDeath.call(M, c, by, w, kind); };
  // after this person: making for them or fighting them
  const after = (c, o) => c.alive && c.ai && c.ai.target === o && c.ai.state === 'fight';
  // (and by looks alone: within a sword's reach and facing them, or closing on them)
  function closing(c, o) { if (!c.alive) return false; const dx = o.pos.x - c.pos.x, dz = o.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1, v = Math.hypot(c.vel.x, c.vel.z); return d < 3.2 ? Math.abs(HK.angDiff(Math.atan2(dx, dz), c.yaw)) < 0.6 : d < 30 && v > 1.5 && (c.vel.x * dx + c.vel.z * dz) / d / v > 0.9; }
  let seed = 0; const clean = s => { seed = s; watch = rock = unseen = clock = blows = deaths = null; meals.length = 0; M.checkWin = realWin; M.stepN = 0; window.dice(s); };
  const extra = (o, c) => { for (const k of ['branch', 'pick']) if (c.ai && c.ai[k] != null) { const v = c.ai[k], n = k + ':' + (typeof v === 'object' ? v.name || v.id || 'object' : v); o[n] = (o[n] || 0) + 1; } };
  // how often it goes back to what it was doing just before (A, B, A): the times of each
  function Turns() { this.a = this.b = null; this.n = 0; this.back = []; }
  Turns.prototype.see = function (c, t) { const d = c.ai.state + (c.ai.target ? '>' + c.ai.target.id : ''); if (d === this.a) return; if (d === this.b) { this.back.push(t); this.pair = [this.a, d].map(q => q.split('>')[0]).sort().join('/'); } this.b = this.a; if (this.a != null) this.n++; this.a = d; };

  /* ---- whole matches, watched ---- */
  const MARKS = [35, 60, 120, 240, 360];
  function observe(o, bots) {
    Object.assign(o, { left: {}, share: {}, changes: 0, back: 0, pairs: {}, worst: 0, botMin: 0, stood: 0, stoodIn: '', stood60: 0, fights: 0, ends: { killed: 0, fled: 0, drifted: 0, cut: 0 }, winHp: [], bandages: 0, bandaged: 0, toxic: 0, causes: {}, bad: 0, odd: {}, extra: {}, len: 0, after: [0, 0, 0, 0, 0, 0], close: [0, 0, 0, 0, 0, 0] });
    const mem = new Map(), open = new Map(); let n = 0, over = false;
    const shut = (k, how) => { const f = open.get(k); if (!f) return; open.delete(k); o.ends[how]++; };
    blows = (c, dmg, cl) => { const by = cl && cl.aid != null && M.byId(cl.aid); if (!by || !by.isChar || by === c || M.phase !== 'play') return; const k = by.id < c.id ? by.id + ' ' + c.id : c.id + ' ' + by.id; let f = open.get(k); if (!f) { o.fights++; open.set(k, f = { a: by, b: c }); } f.t = M.time(); };
    deaths = (c, by, w, kind) => { if (over) return; const k = by != null ? M.byId(by) : null, on = k && k.isChar && k !== c;
      const why = on ? (kind && !/melee|arrow|throw/.test(kind) ? 'chased into ' + kind : w || 'someone') : k && k.kind || kind || 'other'; o.causes[why] = (o.causes[why] || 0) + 1; if (on) o.winHp.push(Math.round(k.hp));
      for (const [q, f] of open) if (f.a === c || f.b === c) shut(q, k && (f.a === k || f.b === k) ? 'killed' : 'cut'); };
    watch = () => {
      const t = M.time(); if (over || t < 0) return; if (M.phase === 'end') { over = true; o.len = M.endAt; for (const q of MARKS) if (o.left[q] == null) o.left[q] = 1; return; }
      n++; o.len = t; for (const q of MARKS) if (o.left[q] == null && t >= q) o.left[q] = M.aliveCount();
      for (const c of M.chars) if (c.ai && c.alive && c.present) {
        let m = mem.get(c); if (!m) mem.set(c, m = { t: new Turns(), s: c.ai.state, x: c.pos.x, z: c.pos.z, since: t, told: false });
        if (c.ai.state !== m.s) { o.changes++; m.s = c.ai.state; }
        const k = m.t.back.length; m.t.see(c, t); if (m.t.back.length > k) { o.back++; o.pairs[m.t.pair] = (o.pairs[m.t.pair] || 0) + 1; o.worst = Math.max(o.worst, m.t.back.filter(q => q > t - 10).length); } o.botMin += DT / 60;
        if (c.sleeping || c.climb || c.onPlat || c.act.type === 'use' || c.act.type === 'eat' || c.ai.state === 'hide' || c.ai.state === 'perch' || c.ai.state === 'drop' || Math.hypot(c.pos.x - m.x, c.pos.z - m.z) > 1) { m.x = c.pos.x; m.z = c.pos.z; m.since = t; m.told = false; }
        else if (t - m.since > o.stood) { o.stood = t - m.since; o.stoodIn = c.ai.state; }
        if (t - m.since > 60 && !m.told) { m.told = true; o.stood60++; }
        if (n % 30 === 0) { o.share[c.ai.state] = (o.share[c.ai.state] || 0) + 1; if (!KNOWN.includes(c.ai.state)) o.odd[c.ai.state] = 1; if (![c.pos.x, c.pos.y, c.pos.z, c.yaw, c.ai.gx, c.ai.gz].every(Number.isFinite)) o.bad++; extra(o.extra, c); }
      }
      if (n % 30) return;
      if (!bots && M.me.alive) { let a = 0, b = 0; for (const c of M.chars) if (c !== M.me) { if (after(c, M.me)) a++; if (closing(c, M.me)) b++; } o.after[Math.min(5, a)]++; o.close[Math.min(5, b)]++; }
      for (const [k, f] of open) if (t - f.t > 12) shut(k, (f.a.ai && f.a.ai.state === 'flee') || (f.b.ai && f.b.ai.state === 'flee') ? 'fled' : 'drifted');
      while (meals.length) { const q = meals.pop(); if (q[0] === M.me) continue; if (q[1] === 'heal') { if (q[2]) o.bandaged++; else o.bandages++; } else if (q[2] && M.toxic[q[3]]) o.toxic++; }
    };
  }
  window.checkMatches = async function (level, s) {
    clean(s); const o = {}; observe(o, true); tally = o.tally = { n: 0, by: 0 }; const r = await playKinds(level); o.S = r.S; o.wild = r.wild; o.crates = r.crates; o.won = null;
    const b = M.chars.filter(c => c !== M.me).map(c => { const l = M.log.find(q => q.id === c.id); return { kind: M.kindOf[c.id], skill: c.ai.skill, place: l ? l.place : 1, t: l ? l.t : o.len, kills: c.kills }; }), by = b.slice().sort((p, q) => p.skill - q.skill); by.forEach((q, i) => { q.rank = i / Math.max(1, by.length - 1); });
    o.bots = b; const w = b.find(q => q.place === 1); if (w) { o.won = w.kind; o.wonRank = w.rank; } tally = null; clean(s); return o;
  };
  window.checkPlayer = async function (level, s) { clean(s); const o = {}; observe(o, false); const r = await playMatch(level, 'match'); clean(s); return Object.assign(o, { r }); };
  window.checkDuel = async function (level, s, i) { clean(s); const r = await playDuel(level, i); clean(s); return r; };

  /* ---- what it costs ---- */
  // begun once, then stepped on a turn at a time (so that two copies can take short turns), then ended
  let cost = null;
  window.costBegin = async function (level, s, timed, close, extra) {
    clean(s); HK.settings.bots = level; HK.Game.startSolo('Tester'); K.manual(true); const me = M.me; me.hurt = () => {}; me.step = () => {}; me.present = false; me.pos.set(280, W.h(280, 280), 280); M.t0 = HK.now() - 20;
    blows = (c, dmg) => { if (c.hp - dmg < 5) c.hp = 105 + dmg; }; HK.Sky.update(1, HK.Game.camera.position); K.step(60);
    // (close: a small ring late on, all of them armed, within some twenty metres of each other and in plain sight)
    if (close) { M.t0 = HK.now() - 130000; A.events.length = 0; HK.Sky.update(130, HK.Game.camera.position); const l = M.chars.filter(c => c !== me), g = ground(l.map((c, i) => [Math.cos(i * 0.571) * 11, Math.sin(i * 0.571) * 11]), 30); l.forEach((c, i) => { arm(c, ['sword', 'axe', 'spear', 'knife'][i % 4]); g.put(c, [Math.cos(i * 0.571) * 11, Math.sin(i * 0.571) * 11]); c.ai.state = 'roam'; c.ai.hasGoal = false; }); K.step(60); }
         // (nobody dies: eleven bots all the way)
    if (window.gc) gc(); await pause(); cost = { all: [], ai: [], timed, close, extra, n: 0 }; if (timed) clock = { from: -1, to: 0 };
  };
  // (extra: a share of each step's own time spent doing nothing on top of it, to see that the check notices)
  window.costTurn = function brainCheckTurn(n) {
    const o = cost;
    for (let i = 0; i < n; i++) {
      if (clock) clock.from = clock.to = -1; const a = performance.now(); K.step(1);
      if (clock) { if (o.extra) { const b = performance.now(), till = b + (b - a) * o.extra; while (performance.now() < till); } o.all.push(performance.now() - a); o.ai.push(clock.to - clock.from); }
      if (o.n++ % 600 === 599) HK.Sky.update(o.close ? 130 : M.time(), HK.Game.camera.position);
    }
  };
  window.costEnd = s => { const me = M.me, o = cost, bots = M.chars.filter(c => c !== me && c.alive).length; cost = null; clean(s); return { all: o.all, ai: o.ai, bots }; };

  /* ---- staged scenes ---- */
  // n bots (c[0], c[1]...) by themselves in the middle of the match: no animals, dangers, loot, or kinds of contender; `far` more
  // stand about out of the way so that nobody thinks they are among the last. No crows (match.js): they send bots to a person who stays put. late: the fog has closed in, and people go for each other from further off.
  function stage(level, n, o) {
    HK.settings.bots = level; HK.Game.startSolo('Tester'); K.manual(true); M.crows = false; M.checkWin = () => {}; M.t0 = HK.now() - 130000; A.events.length = 0; M.animals.length = 0; HK.Items.clear(); M.kindOf = {}; M.zones = [];
    const me = M.me, b = M.chars.filter(c => c !== me), c = b.slice(0, n), pads = b.slice(n, n + (o.far == null ? 3 : o.far)); M.chars.length = 0; M.chars.push(me, ...c, ...pads); M.reindex();
    HK.Sky.update(130, HK.Game.camera.position); realStep(1); HK.Items.clear();
    pads.forEach((p, i) => { p.owned = false; const a = i * 2; p.pos.set(Math.cos(a) * 290, 5, Math.sin(a) * 290); });
    if (o.person) { const st = P.step, hu = P.hurt; me.hits = []; me.step = dt => { still(me.inp); if (me.drive) me.drive(me); st.call(me, dt); }; me.hurt = (d, cl, q) => { me.hits.push(cl && cl.aid); me.hp = 100 + d; hu.call(me, d, cl, q); }; }
    else { me.present = false; me.step = () => {}; me.hurt = () => {}; me.pos.set(-290, 5, -290); }
    for (const q of c) { q.ai.foughtAt = 130; q.ai.think = 0.05 + Math.random() * 0.2; q.ai.lookUpAt = 1e9; }
    return c;
  }
  // somewhere to stand these points ([x, z] round a middle): dry, level, open, each in sight of the next. Then at(p) puts one down.
  function ground(pts, ring) {
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(); let at = null;
    for (let k = 0; k < 6000; k++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * 190, cx = Math.cos(a) * d, cz = Math.sin(a) * d, r = Math.random() * 6.283, co = Math.cos(r), si = Math.sin(r), p = q => [cx + q[0] * co - q[1] * si, cz + q[0] * si + q[1] * co], h0 = W.h(cx, cz), l = pts.map(p); at = { p, x: cx, z: cz, sure: k < 5999 };
      if (d < 30) continue;
      if (l.every(([x, z]) => { const h = W.h(x, z); return h > 0.6 && Math.abs(h - h0) < 3 && !W.nearestTree(x, z, 1.2) && W.support(x, z, h + 3) < h + 0.05; }) &&
        l.every(([x, z], i) => { const [u, v] = l[(i + 1) % l.length]; return clear(e1.set(x, W.h(x, z) + 1.4, z), e2.set(u, W.h(u, v) + 1.4, v), 0.3); })) break;
    }
    if (ring) M.zones = [{ i: 0, t0: 0, t1: 1e9, x0: at.x, z0: at.z, r0: ring, x1: at.x, z1: at.z, r1: ring }];
    at.put = (c, q, look) => { const [x, z] = p2(q), [u, v] = p2(look || [0, 0]); c.pos.set(x, W.h(x, z), z); c.ppos.copy(c.pos); c.vel.set(0, 0, 0); c.yaw = c.inp.yaw = Math.atan2(u - x, v - z); c.animate(DT); };
    const p2 = q => at.p(q); return at;
  }
  const arm = (c, ...l) => { for (const t of l) c.give(t, 1); c.act.type = 'idle'; };
  // steps on for so many seconds, or until each() returns something
  async function run(s, each) { for (let i = 0, n = Math.round(s * 60); i < n; i++) { K.step(1); const v = each && each((i + 1) * DT, i); if (v !== undefined) return v; } }
  // for so many seconds, how near it comes to a spot [x, z], and how many of the places it decides to walk to are within 8 m of it
  async function nearby(c, x, z, secs) {
    let near = 99, near25 = 99, gx = c.ai.hasGoal ? c.ai.gx : null, gz = c.ai.gz, goals = 0, goalsNear = 0, t0 = 0; const from = Math.hypot(c.pos.x - x, c.pos.z - z);
    await run(secs, t => { t0 = t; const d = Math.hypot(c.pos.x - x, c.pos.z - z); near = Math.min(near, d); if (t <= 25) near25 = near; if (!c.alive) return 1; if (c.ai.hasGoal && (c.ai.gx !== gx || c.ai.gz !== gz)) { gx = c.ai.gx; gz = c.ai.gz; goals++; if (Math.hypot(gx - x, gz - z) < 8) goalsNear++; } });
    return { near, near25, from, goals, goalsNear, goalNear: goalsNear > 0, watched: t0 };
  }
  // the person is gone from the match, and it is where it was, as it was (health, weapon, kind), and after nobody
  const nobody = (c, me) => { me.present = false; me.drive = null; me.step = () => {}; me.pos.set(-290, 5, -290); unseen = null; Object.assign(c.ai, { state: 'roam', target: null, hasGoal: false, item: null, fleeT: 0, think: 0.05 + Math.random() * 0.2 }); };
  const vanish = me => { unseen = me; me.drive = null; watch = () => { me.moveAmt = 0; }; };      // (stands still where they are, unseen and unheard)
  const S = {
    async lost(level, x, hide, on25, alone) {
      const [c] = stage(level, 1, { person: true, far: alone ? 4 : 3 }); if (on25 === 'call' || on25 === 'nocall') window.dice(seed + 7);      // (the same ground for any version)
      const me = M.me, path = [[6.6, 0], [5.6, 4.2], [2, 8], [-7, 13]], g = ground(hide === false ? [[0, -13], [6.6, -1], [6.6, 14], [6.6, 0]] : [[0, -13], [6.6, -1], [6.6, 1], [5, 6], [-7, 13], [0, 12]], 125); arm(c, 'sword');
      if (hide !== false) rock = { x: g.x, z: g.z, r: 5, y0: -99, y1: W.h(g.x, g.z) + 6, top: false, kind: 'rock' };
      g.put(c, [0, -13], [6.6, -1]); g.put(me, [6.6, -1], [0, -13]);
      let on = false; await run(3, t => { if (after(c, me) && (away(c, me) < 11.5 || t > 2)) { on = true; return 1; } }); if (!on) return { void: 1 };
      let k = 0, lost = false; const at = { x: 0, z: 0 };
      if (hide === false) { me.drive = () => { const q = g.p([6.6, 14]); go(me, q[0], q[1]); }; let near = 99; await run(12, () => { near = Math.min(near, away(c, me)); }); return { kept: near < 4, near }; }
      me.drive = () => { if (k < path.length) { const q = g.p(path[k]); if (go(me, q[0], q[1]) < 0.6) k++; } };
      await run(4, () => { if (clear(c.eye, me.eye, 0) && W.clear(c.eye, me.eye, 0)) { at.x = me.pos.x; at.z = me.pos.z; } else { lost = true; return 1; } }); if (!lost) return { void: 1 };
      if (alone) {
        // the same chase over the same ground, and then as if it had never been: the person is gone from the match (one more stands far off instead), and it is whole and after nobody
        const q = g.p([-7, 13]); me.present = false; me.drive = null; me.step = () => {}; me.pos.set(-290, 5, -290); c.pos.set(at.x, W.h(at.x, at.z), at.z); c.ppos.copy(c.pos); c.vel.set(0, 0, 0); c.hp = 100; c.stamina = 100; c.act.type = 'idle';
        Object.assign(c.ai, { state: 'roam', target: null, hasGoal: false, item: null, foughtAt: M.time(), think: 0.05 + Math.random() * 0.2 }); let near = 99; const d0 = Math.hypot(at.x - q[0], at.z - q[1]);
        if (alone === 60) { const n = await nearby(c, q[0], q[1], 60); return { again60: n.near < 8, again25: n.near25 < 8, ...n, others: M.aliveCount() - 1 }; }
        await run(25, () => { near = Math.min(near, Math.hypot(c.pos.x - q[0], c.pos.z - q[1])); }); return { again: near < 8, near, from: d0, others: M.aliveCount() - 1 };
      }
      // from here on nothing sees them or hears them; they walk on and stop. (They walk every step of it: a bot may fairly guess at the first moments, and must not be told of a jump.)
      unseen = me; watch = () => { me.moveAmt = 0; }; let there = 99, real = 99, look = 0, last = 0;
      if (on25 === 'boar' || on25 === 'boar2') {
        const was = await run(8, t => { if (c.ai.state === 'search' && t > 1) return 'searching'; }) || 'walking'; if (was === 'walking') { nobody(c, me); await run(1.5); }
        if (on25 === 'boar2') { const tr = W.nearestTree(c.pos.x, c.pos.z, 8); if (!tr || tr.perchY - tr.y <= 2.5) return { void: 1 }; c.belt.fill(null); if (c.pack) c.pack.fill(null); arm(c, 'knife'); c.select(0); await run(0.1); }
        return Object.assign(await S.charge(c, on25 === 'boar2' ? 14 : 10, on25 === 'boar2' ? 1 : 0.4), { searching: was === 'searching' });
      }
      if (on25 === 'call' || on25 === 'nocall') {
        // 26 s of whatever it makes of that (bots that search give up; those that always knew come to where the person is), and
        // then for every version alike: about 40 m off, on its feet, after nobody. What it remembers of losing them it keeps.
        me.hurt = () => {}; await run(26); const was = c.ai.state, on = c.ai.target === me, L = HK.LEVELS[level].call, zn = M.zone; if (!c.alive) return { void: 1 };
        let q = null; for (const d of [40, 37, 43, 34, 46]) for (let k = 0; k < 36 && !q; k++) {
          const a = k * 0.1745, X = me.pos.x + Math.cos(a) * d, Z = me.pos.z + Math.sin(a) * d; if (Math.hypot(X - zn.x, Z - zn.z) > zn.r - 12 || W.nearestTree(X, Z, 1.2)) continue;
          let ok = true; for (let e = 0; e <= 1 && ok; e += 0.05) ok = W.h(me.pos.x + (X - me.pos.x) * e, me.pos.z + (Z - me.pos.z) * e) > 0.6; if (ok && W.support(X, Z, W.h(X, Z) + 3) < W.h(X, Z) + 0.05) q = [X, Z];
        }
        if (!q) return { void: 1 };
        c.pos.set(q[0], W.h(q[0], q[1]), q[1]); c.ppos.copy(c.pos); c.vel.set(0, 0, 0); c.climb = null; c.hp = 100; c.stamina = 100; c.act.type = 'idle'; c.select(c.belt.findIndex(b => b && b.type === 'sword'));
        Object.assign(c.ai, { state: 'roam', target: null, hasGoal: false, item: null, fleeT: 0, think: 0.1 }); M.animals.length = 0; me.foughtT = c.foughtT = -1e9;
        // (the last half second of the wait, the warning given: the call comes the next time the crows are seen to)
        M.crows = on25 === 'call'; me.freed = me.called = null; me.stay = { x: me.pos.x, z: me.pos.z, t: (L ? L[0] : 60) - 0.5, told: true };
        let near = 99, t14 = null, called = false, first = null, by = '', gx = null, gz = null, went = null; const from = away(c, me), view = () => clear(c.eye, me.eye, 0), view0 = view();      // (view: nothing in the way, though for the bot the person is out of sight here whatever there is)
        await run(40, t => { if (!c.alive) return 1; if (me.called && me.called.includes(c.id)) called = true; if (first == null && c.ai.hasGoal) { first = Math.hypot(c.ai.gx - me.pos.x, c.ai.gz - me.pos.z); by = c.ai.state; } if (c.ai.hasGoal && (c.ai.gx !== gx || c.ai.gz !== gz)) { gx = c.ai.gx; gz = c.ai.gz; const g = Math.hypot(gx - me.pos.x, gz - me.pos.z), n = v => (v && typeof v === 'object' ? v.name || v.id || 'object' : v == null ? '' : '' + v); if (!went && g < 14) went = { t, goal: g, view: view(), state: c.ai.state, branch: n(c.ai.branch), pick: n(c.ai.pick), item: c.ai.item ? c.ai.item.type || 'item' : '', onThem: c.ai.target === me, sinceFight: M.time() - (c.ai.foughtAt || 0) }; } const d = away(c, me); near = Math.min(near, d); if (d < 14) { t14 = t; return 1; } }); extra(x, c);
        return { came: near < 14, in15: t14 != null && t14 <= 15, called, view0, went, headed: !!went, near, from, in: t14, firstGoal: first, firstBy: by, kind: M.kindOf[c.id] || '', wasOnThem: on, stillLooking: was === 'search', remembers: c.ai.lostId === me.id, dx: Math.round(me.pos.x), dz: Math.round(me.pos.z) };
      }
      if (on25 === 60) {
        let calm = 0, gave = 0; await run(24, t => { calm = c.ai.target === me || c.ai.state === 'fight' || c.ai.state === 'search' ? 0 : calm + DT; if (calm > 1) { gave = t; return 1; } }); if (!gave) return { never: 1 };
        const n = await nearby(c, me.pos.x, me.pos.z, 60); return { again60: n.near < 8, again25: n.near25 < 8, ...n, gaveAt: gave, never: 0, others: M.aliveCount() - 1 };
      }
      if (on25) {
        let calm = 0, gave = 0, near = 99, chance = 99, mx = 0, mz = 0; await run(50, t => { if (!gave) { calm = c.ai.target === me || c.ai.state === 'fight' || c.ai.state === 'search' ? 0 : calm + DT; if (calm > 1) { gave = t; mx = 2 * c.pos.x - me.pos.x; mz = 2 * c.pos.z - me.pos.z; } else if (t > 24) return 1; } else { near = Math.min(near, away(c, me)); chance = Math.min(chance, Math.hypot(c.pos.x - mx, c.pos.z - mz)); if (t > gave + 25) return 1; } });
        // (chance: as near to a spot just as far off the other way, where there is nobody: what wandering about gives by itself)
        return gave ? { again: near < 8, chance: chance < 8, near, gaveAt: gave, never: 0 } : { never: 1 };      // (never gave up: nothing to judge)
      }
      await run(20, (t, i) => { const d = Math.hypot(c.pos.x - at.x, c.pos.z - at.z); there = Math.min(there, d); if (d < 8 && Math.hypot(c.vel.x, c.vel.z) < 2.6) look += DT; if (t > 3 && t < 12) real = Math.min(real, away(c, me)); if (t > 17 && c.ai.target === me) last++; if (i % 60 === 0) extra(x, c); });
      return { left: real > 4, went: there < 6, looks: look >= 2, gaveup: last === 0 && real > 4, near: real };
    },
    plain: (level, x) => S.lost(level, x, false), back: (level, x) => S.lost(level, x, true, true), wander: (level, x) => S.lost(level, x, true, false, true),
    // (it stands where it is, one radian off facing them, further than its idle looks round go, and thinks for itself; its head and guard are the drawn body's: rig.js)
    async heads(level, x, how) {
      const [c] = stage(level, 1, { person: true }), me = M.me, q = [Math.sin(1) * 6, Math.cos(1) * 6]; let g = null;
      if (how === 'bush') {
        const l = W.bushes.filter(b => b.s >= W.HIDE_S && Math.hypot(b.x, b.z) < 200); let b, bx, bz, k = 0;
        do { b = l[Math.floor(Math.random() * l.length)]; const a = Math.random() * 6.283; bx = b.x + Math.cos(a) * 6; bz = b.z + Math.sin(a) * 6; } while (++k < 3000 && !(W.h(bx, bz) > 0.6 && Math.abs(W.h(bx, bz) - b.y) < 1.2 && !W.nearestTree(bx, bz, 1.2) && W.support(bx, bz, W.h(bx, bz) + 3) < W.h(bx, bz) + 0.05));
        me.pos.set(b.x, W.h(b.x, b.z), b.z); c.pos.set(bx, W.h(bx, bz), bz); me.drive = () => { me.inp.crouch = true; };
      } else { g = ground([[0, 0], q]); g.put(c, [0, 0], [0, 5]); g.put(me, q); if (how === 'rock') { const [rx, rz] = g.p([q[0] / 2, q[1] / 2]); rock = { x: rx, z: rz, r: 1.8, y0: -99, y1: W.h(rx, rz) + 6, top: false, kind: 'rock' }; } }
      const to = Math.atan2(me.pos.x - c.pos.x, me.pos.z - c.pos.z); c.held = HK.wrap(to - 1); c.yaw = c.held; for (const p of [c, me]) { p.ppos.copy(p.pos); p.vel.set(0, 0, 0); p.act.type = 'idle'; p.animate(DT); }
      c.ai.think = 9; await run(1); c.ai.think = 0.05 + Math.random() * 0.2; c.alertT = 0; c.lookTo = 0; if (how === 'bush' && !me.concealed) return { void: 1 };
      let head = 0, up = 0, n = 0; await run(8, t => { if (t < 1) return; n++; if (Math.abs(HK.angDiff(c.lookTo, HK.angDiff(to, c.yaw))) < 0.12) head++; if (c.alertT > 0) up++; }); extra(x, c); return { head: head > 40, guard: up > 40, headShare: head / n, guardShare: up / n };
    },
    // (one radian to each side of the way it faces; which side is which changes)
    async headmixed(level, x) {
      const [c, o] = stage(level, 2, { person: true }), me = M.me, k = Math.random() < 0.5 ? 1 : -1, q = [Math.sin(k) * 6, Math.cos(k) * 6], v = [-Math.sin(k) * 8, Math.cos(k) * 8], g = ground([[0, 0], q, [0, 0], v]); if (!g.sure) return { void: 1 };
      g.put(c, [0, 0], [0, 5]); g.put(me, q); g.put(o, v); o.drive = () => {}; const [rx, rz] = g.p([q[0] / 2, q[1] / 2]); rock = { x: rx, z: rz, r: 1.8, y0: -99, y1: W.h(rx, rz) + 6, top: false, kind: 'rock' };
      const to = p => Math.atan2(p.pos.x - c.pos.x, p.pos.z - c.pos.z); c.held = c.yaw; c.ai.think = 9; await run(1); c.ai.think = 0.05 + Math.random() * 0.2; c.alertT = 0; c.lookTo = 0; if (W.clear(c.eye, me.eye, 0) || !W.clear(c.eye, o.eye, 0)) return { void: 1 };
      let a = 0, b = 0, n = 0; const at = p => Math.abs(HK.angDiff(c.lookTo, HK.angDiff(to(p), c.yaw))) < 0.12; await run(8, t => { if (t < 1) return; n++; if (at(o)) a++; if (at(me)) b++; }); extra(x, c);
      return { seen: a > 40, hidden: b > 40, seenShare: a / n, hiddenShare: b / n, moved: away(c, o) };
    },
    headbush: (l, x) => S.heads(l, x, 'bush'), headrock: (l, x) => S.heads(l, x, 'rock'), headplain: (l, x) => S.heads(l, x, 'plain'),
    calledback: (level, x) => S.lost(level, x, true, 'call'), uncalled: (level, x) => S.lost(level, x, true, 'nocall'), back60: (level, x) => S.lost(level, x, true, 60), wander60: (level, x) => S.lost(level, x, true, false, 60), boarsearch: (level, x) => S.lost(level, x, true, 'boar'),
    // (over again, up to 25 times, until it has a tree within 8 m when the boar comes)
    async boarsearch2(level, x) { for (let k = 0; k < 25; k++) { const r = await S.lost(level, x, true, 'boar2'); if (!r.void) return Object.assign(r, { tries: k + 1 }); } return { void: 1 }; },
    // a boar ten metres off to one side, about to charge
    async charge(c, far, wait) {
      let bx = 0, bz = 0; const v = new THREE.Vector3(); for (let k = 0; k < 400; k++) { const a = c.yaw + (Math.random() < 0.5 ? 1 : -1) * (0.6 + Math.random() * 1.9); bx = c.pos.x + Math.sin(a) * far; bz = c.pos.z + Math.cos(a) * far; if (W.h(bx, bz) > 0.6 && !W.nearestTree(bx, bz, 1.2) && W.clear(c.eye, v.set(bx, W.h(bx, bz) + 0.7, bz), 0.3)) break; }
      const b = AI.makeAnimal('boar0', 'boar', bx, bz, true); b.ai.target = c; b.ai.state = 'alert'; b.ai.t = wait; b.yaw = Math.atan2(c.pos.x - bx, c.pos.z - bz); M.addAnimal(b); const hp = c.hp; let how = '', at = 0, gap = 0, close = false; if (far < 12) { const on = await run(3, () => (b.ai.state === 'charge' ? 1 : undefined)); if (!on) return { void: 1 }; }
      await run(10, t => { if (away(c, b) <= 7 && !how) close = true; if (!how && c.alive) { const s = c.ai.state; if (s === 'tree' || c.climb) how = 'climbs'; else if (s === 'flee' && c.ai.target === b) how = 'flees'; else if (s === 'fight' && c.ai.target === b) how = 'fights'; if (how) { at = t; gap = away(c, b); } } });
      return { early: !!how && !close && gap > 7, gap, reacts: !!how && at <= 2, at: how ? at : 99, how, lost: hp - c.hp, died: !c.alive };
    },
    // it has a knife and they a sword, twelve metres off and coming: it runs, and once it is well away nothing sees or hears them any more
    async fled(level, x, alone) {
      const [c] = stage(level, 1, { person: true, far: alone ? 4 : 3 }), me = M.me, g = ground([[0, 0], [0, 12], [0, -10]]); arm(c, 'knife'); arm(me, 'sword'); g.put(c, [0, 0], [0, 12]); g.put(me, [0, 12], [0, 0]); me.drive = () => { go(me, c.pos.x, c.pos.z); };
      let ran = 0; const on = await run(8, () => { ran = c.ai.state === 'flee' ? ran + DT : 0; if (ran > 1 && away(c, me) > 14) return 1; }); if (!on) return { void: 1 };
      const px = me.pos.x, pz = me.pos.z; if (alone) nobody(c, me); else vanish(me); const n = await nearby(c, px, pz, 40); if (!alone) extra(x, c); return { again: n.near < 8, ...n, others: M.aliveCount() - 1 };
    },
    // (nobody there: they are taken away as it picks its first place to go, and it picks again)
    async fled2(level, x, alone) {
      const [c] = stage(level, 1, { person: true, far: alone ? 4 : 3 }), me = M.me, g = ground([[0, 0], [0, 12], [0, -10]]); c.ai.foughtAt = -999; arm(c, 'knife'); arm(me, 'sword'); g.put(c, [0, 0], [0, 12]); g.put(me, [0, 12], [0, 0]); me.drive = () => { go(me, c.pos.x, c.pos.z); };
      let ran = 0; const on = await run(8, () => { ran = c.ai.state === 'flee' ? ran + DT : 0; if (ran > 1 && away(c, me) > 14) return 1; }); if (!on) return { void: 1 };
      const px = me.pos.x, pz = me.pos.z, roams = () => (c.ai.state === 'roam' && c.ai.hasGoal ? 1 : undefined); let ended = 0; vanish(me); if (!await run(40, t => { ended = t; if (!c.alive) return 0; return roams(); })) return { void: 1, ended };
      const from = Math.hypot(c.pos.x - px, c.pos.z - pz), foughtAt = c.ai.foughtAt; if (alone) { nobody(c, me); if (!await run(3, roams)) return { void: 1 }; } extra(x, c); const off = Math.hypot(c.ai.gx - px, c.ai.gz - pz); return { aims: off < 26, off, from, ended, fought: foughtAt > 0, others: M.aliveCount() - 1 };
    },
    fledlost2: (l, x) => S.fled2(l, x, false), wanderfled2: (l, x) => S.fled2(l, x, true),
    fledlost: (l, x) => S.fled(l, x, false), wanderfled: (l, x) => S.fled(l, x, true),
    // whole, armed, by day: it knows of them (it need not have started a fight: Easy's don't from so far), and then they are gone
    async far(level, x, alone) {
      const [c] = stage(level, 1, { person: true, far: alone ? 4 : 3 }), me = M.me, g = ground([[0, 0], [0, 36.5]]); M.kindOf = { [c.id]: 'hunter' }; arm(c, 'sword'); arm(me, 'sword'); g.put(c, [0, 0], [0, 36.5]); g.put(me, [0, 36.5], [0, 0]);
      const on = await run(4, () => { if (c.ai.target === me && away(c, me) < 35.5) return 1; if (away(c, me) < 34) return 0; }); if (!on || !g.sure) return { void: 1 };
      const px = me.pos.x, pz = me.pos.z, was = c.ai.state; if (alone) nobody(c, me); else vanish(me); const n = await nearby(c, px, pz, 40); if (!alone) extra(x, c); return { again: n.near < 8, ...n, fighting: was === 'fight', others: M.aliveCount() - 1 };
    },
    // (a second and a half after they are lost, when no bot still knows where they are, they are put down 20 m to one side)
    async far2(level, x, alone) {
      const [c] = stage(level, 1, { person: true, far: alone ? 4 : 3 }), me = M.me, k = Math.random() < 0.5 ? 20 : -20, g = ground([[0, 0], [0, 41.5], [k, 41.5]]); if (!g.sure) return { void: 1, unsure: 1 }; M.kindOf = { [c.id]: 'hunter' }; arm(c, 'sword'); arm(me, 'sword'); g.put(c, [0, 0], [0, 41.5]); g.put(me, [0, 41.5], [0, 0]);
      const on = await run(4, () => { if (c.ai.target === me && away(c, me) < 40.5) return 1; if (away(c, me) < 39) return 0; }); if (!on) return { void: 1 };
      const was = c.ai.state, lostAt = away(c, me); let looked = c.ai.state === 'search', aims = 0, near = 99, gx = null, gz = null; vanish(me); await run(1.5); const [px, pz] = g.p([k, 41.5]); me.pos.set(px, W.h(px, pz), pz); me.ppos.copy(me.pos); me.vel.set(0, 0, 0); if (alone) nobody(c, me);
      await run(40, () => { if (!c.alive) return 1; if (c.ai.state === 'search') looked = true; near = Math.min(near, Math.hypot(c.pos.x - px, c.pos.z - pz)); if (c.ai.hasGoal && (c.ai.gx !== gx || c.ai.gz !== gz)) { gx = c.ai.gx; gz = c.ai.gz; if (Math.hypot(gx - px, gz - pz) < 12) aims++; } }); if (!alone) extra(x, c);
      return { aims: aims > 0, again: near < 8, near, looked, lostAt, fighting: was === 'fight', others: M.aliveCount() - 1 };
    },
    farlost2: (l, x) => S.far2(l, x, false), wanderfar2: (l, x) => S.far2(l, x, true),
    farlost: (l, x) => S.far(l, x, false), wanderfar: (l, x) => S.far(l, x, true),
    async patch(level, x, d, hp) {
      const [c, f] = stage(level, 2, {}), g = ground([[0, 0], [0, d]]); arm(c, 'sword', 'bandage'); arm(f, 'sword'); f.drive = () => {}; g.put(c, [0, 0], [0, d]); g.put(f, [0, d], [0, 0]); c.hp = hp;
      let at = 0; await run(10, t => { if (meals.some(m => m[0] === c && m[1] === 'heal' && m[2])) { at = t; return 1; } }); extra(x, c); return { healed: at > 0, at };
    },
    patch36: (l, x) => S.patch(l, x, 36, 30), patch25: (l, x) => S.patch(l, x, 25, 40),
    // (they stand at 25 m, where it does bandage, until it has started; back: more than 100 degrees away from them)
    async patchrush(level, x) {
      const [c] = stage(level, 1, { person: true }), me = M.me, g = ground([[0, 0], [0, 25], [0, 14]]); arm(c, 'sword', 'bandage'); arm(me, 'sword'); g.put(c, [0, 0], [0, 25]); g.put(me, [0, 25], [0, 0]); c.hp = 40;
      if (!await run(10, () => (c.act.type === 'use' ? 1 : undefined))) return { void: 1, why: 'never started' };
      const from = c.ai.state, seq = c.act.seq; let k = 0; g.put(me, [0, 14], [0, 0]); meals.length = 0; me.drive = () => { k++; if (go(me, c.pos.x, c.pos.z, true) < 2) { me.inp.sprint = false; me.inp.attack = k % 40 < 2; } };
      const done = () => meals.some(m => m[0] === c && m[1] === 'heal' && m[2]), hp = c.hp, end = await run(6, () => (!c.alive ? 'died' : done() ? 'finished' : c.act.type !== 'use' || c.act.seq !== seq ? 'dropped' : undefined)); if (end !== 'dropped') return { void: 1, why: end || 'still at it' };
      const gap = away(c, me), byHit = c.hp < hp; let back = 0, all = 0, n = 0, fled = 0; const as = {}; await run(3, () => { if (!c.alive) return 1; n++; if (c.ai.state === 'flee') fled += DT; if (Math.abs(HK.angDiff(Math.atan2(me.pos.x - c.pos.x, me.pos.z - c.pos.z), c.yaw)) > 1.745) { all += DT; if (c.ai.state !== 'flee') { back += DT; as[c.ai.state] = (as[c.ai.state] || 0) + 1; } } }); extra(x, c);
      return { turned: back > 0.5, back, backAtAll: all, fled, flees: fled > 0.5, as, gap, byHit, from, state: c.ai.state, watched: n / 60, lives: c.alive };
    },
    async patch3(level, x) {
      const [c, f] = stage(level, 2, {}), g = ground([[0, 0], [0, 3]]); arm(c, 'sword', 'bandage'); arm(f, 'sword'); g.put(c, [0, 0], [0, 3]); g.put(f, [0, 3], [0, 0]); c.hp = 40; f.ai.state = 'fight'; f.ai.target = c;
      const tried = !!(await run(8, () => { if (!c.alive || !f.alive) return 0; if (meals.some(m => m[0] === c && m[1] === 'heal') && away(c, f) < 5) return 1; meals.length = 0; })); extra(x, c); return { tried };
    },
    async pick(level, x, d1, d2, hp, hit) {
      const [c, a, b] = stage(level, 3, {}), s = Math.random() < 0.5 ? 1 : -1, p1 = [Math.sin(0.7) * d1 * s, Math.cos(0.7) * d1], p2 = [-Math.sin(0.7) * d2 * s, Math.cos(0.7) * d2], g = ground([p1, [0, 0], p2]); arm(c, 'sword'); arm(a, 'sword'); arm(b, 'knife'); a.drive = b.drive = () => {};
      g.put(c, [0, 0], [0, 5]); g.put(a, p1); g.put(b, p2); b.hp = hp; if (hit) { c.hp = 88; c.lastHitBy = b.id; c.lastHitT = HK.now(); }
      const at = await run(8, () => { const p = away(c, a), q = away(c, b); if (Math.min(p, q) < 2.4 && (M.time() - 130 > 1.2)) return p < q ? 'near' : 'weak'; }); extra(x, c); return { weak: at === 'weak', near: at === 'near' };
    },
    pick9: (l, x) => S.pick(l, x, 9, 11, 20), pick8: (l, x) => S.pick(l, x, 8, 10, 12, true), picknear: (l, x) => S.pick(l, x, 2.5, 12, 12),
    async third(level, x) {
      const [c, a, b] = stage(level, 3, {}), g = ground([[0, 0], [-1.3, 13], [1.3, 13]]); arm(c, 'sword'); arm(a, 'sword'); arm(b, 'axe'); g.put(c, [0, 0], [0, 13]); g.put(a, [-1.3, 13], [1.3, 13]); g.put(b, [1.3, 13], [-1.3, 13]); a.ai.state = b.ai.state = 'fight'; a.ai.target = b; b.ai.target = a;
      let joined = false, at = 0; await run(30, t => { if (!at && Math.min(away(c, a), away(c, b)) < 3.5) { at = t; joined = a.alive && b.alive && a.hp > 50 && b.hp > 50; } if ([a, b, c].filter(q => q.alive).length < 2) return 1; }); extra(x, c); return { waits: !joined, at, lives: c.alive, hp: c.hp };
    },
    async fists(level, x) {
      const [c, f] = stage(level, 2, {}), g = ground([[0, 0], [0, 7], [0, -9]]); arm(f, 'sword'); g.put(c, [0, 0], [0, 7]); g.put(f, [0, 7], [0, 0]); f.ai.state = 'fight'; f.ai.target = c; const x0 = c.pos.x, z0 = c.pos.z; let far = 0, swung = false;
      await run(5, () => { far = Math.max(far, Math.hypot(c.pos.x - x0, c.pos.z - z0)); if (c.act.type === 'attack') swung = true; }); extra(x, c); return { runs: far > 12 && !swung, far };
    },
    async last(level, x, bare) {
      const [a, b] = stage(level, 2, { far: 0 }), g = ground([[0, -6], [0, 6]], 45); if (!bare) arm(a, 'sword'); arm(b, bare ? 'sword' : 'axe'); g.put(a, [0, -6], [0, 6]); g.put(b, [0, 6], [0, -6]); if (!bare) { a.hp = 26; b.hp = 42; }
      let at = 0; blows = (c, d, cl) => { if (cl && (cl.aid === a.id || cl.aid === b.id)) at = at || M.time() - 130; }; await run(60, () => (at ? 1 : undefined)); extra(x, a); return { met: at > 0, at };
    },
    lasthurt: (l, x) => S.last(l, x, false), lastbare: (l, x) => S.last(l, x, true),
    async crowd(level, x) {
      const [c, a, b] = stage(level, 3, { person: true }), me = M.me, g = ground([[0, 0], [0, 10], [3.2, 10.6], [-3.2, 10.6]]); arm(me, 'sword'); for (const q of [a, b, c]) arm(q, 'sword'); g.put(me, [0, 10], [0, 0]); g.put(c, [0, 0], [0, 10]);
      for (const [q, w] of [[a, [3.2, 10.6]], [b, [-3.2, 10.6]]]) { g.put(q, w, [0, 10]); q.drive = () => { q.ai.state = 'fight'; q.ai.target = me; q.inp.yaw = Math.atan2(me.pos.x - q.pos.x, me.pos.z - q.pos.z); q.inp.block = Math.sin(M.time() * 3 + q.pos.x) > 0; }; }
      let n = 0; await run(10, () => { if (!a.alive || !b.alive) return 1; if (away(c, me) < 3.4 && closing(c, me) && c.ai.target === me) n++; }); extra(x, c); return { joined: n > 30 || me.hits.includes(c.id), n };
    },
    async pile(level, x) {
      const c = stage(level, 5, { person: true }), me = M.me, at = [[10, 0], [11, 4], [-4, 12], [-13, -2], [3, -14]], g = ground([[0, 0], at[0], [0, 0], at[1], [0, 0], at[2], [0, 0], at[3], [0, 0], at[4]]), w = ['sword', 'axe', 'spear', 'knife', 'sword']; arm(me, 'sword'); g.put(me, [0, 0], [0, 5]); c.forEach((q, i) => { arm(q, w[i]); g.put(q, at[i]); });
      let sum = 0, look = 0, n = 0, mob = 0, max = 0; await run(15, (t, i) => { if (i % 15) return; const k = c.filter(q => after(q, me)).length; look += c.filter(q => closing(q, me)).length; sum += k; n++; max = Math.max(max, k); if (k >= 3) mob++; if (i % 60 === 0) for (const q of c) extra(x, q); }); return { alone: max === 0 && !me.hits.length, mob: mob > n / 2, 'after them': sum / n, 'by looks alone': look / n };
    },
    async still(level, x) {
      const [a, b] = stage(level, 2, {}), g = ground([[0, -2.5], [0, 2.5]]), w = ['sword', 'axe', 'knife', 'spear'], p = () => w[Math.floor(Math.random() * 4)], m = [a, b].map(c => ({ c, x: 0, z: 0, t: 0 })); arm(a, p()); arm(b, p()); g.put(a, [0, -2.5], [0, 2.5]); g.put(b, [0, 2.5], [0, -2.5]); let worst = 0;
      await run(25, t => { if (!a.alive || !b.alive) return 1; for (const q of m) { const c = q.c; if (c.act.type !== 'idle' || c.sleeping || away(a, b) > 4 || Math.hypot(c.pos.x - q.x, c.pos.z - q.z) > 0.4) { q.x = c.pos.x; q.z = c.pos.z; q.t = t; } else worst = Math.max(worst, t - q.t); } }); extra(x, a); return { stood: worst > 4, worst };
    },
    async flips(level, x) {
      const [c, f] = stage(level, 2, {}), g = ground([[0, 0], [0, 10], [0, -8]]); arm(c, 'knife'); arm(f, 'axe'); g.put(c, [0, 0], [0, 10]); g.put(f, [0, 10], [0, 0]); c.hp = 40; f.ai.state = 'fight'; f.ai.target = c; const tr = new Turns();
      await run(20, t => { if (!c.alive || !f.alive) return 1; tr.see(c, t); }); let worst = 0; for (const s of tr.back) worst = Math.max(worst, tr.back.filter(q => q >= s && q < s + 10).length); extra(x, c); return { steady: worst <= 3, worst, turns: tr.n, lives: c.alive };
    }
  };
  window.checkScene = async function (name, level, s) { for (let k = 0; k < 4; k++) { clean(s + k * 100003); const x = {}, o = await S[name](level, x); o.extra = x; clean(s); if (!o.void || k === 3) return o; } };
}

/* ---- sums ---- */
const avg = l => l.reduce((a, b) => a + b, 0) / (l.length || 1), sd = l => Math.sqrt(avg(l.map(x => (x - avg(l)) ** 2)) * l.length / Math.max(1, l.length - 1)), se = l => sd(l) / Math.sqrt(l.length || 1), qu = (l, p) => { l = l.slice().sort((a, b) => a - b); return l[Math.min(l.length - 1, Math.floor(l.length * p))]; };
const f1 = v => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1)), pc = v => (100 * v).toFixed(0) + '%', add = (l, g) => { const o = {}; for (const r of l) for (const [k, v] of Object.entries(g(r) || {})) o[k] = (o[k] || 0) + v; return o; }, shares = o => { const t = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + pc(v / t)).join(', '); };
const kinds = ['lurker', 'hunter', 'keeper', 'wader'];
// every number of a part, from its raw results: [name, one value per match (or scene, or life)], so each can be given its spread
function numbers(part, l) {
  const ok = l.filter(Boolean);
  if (part === 'matches') { const lives = k => ok.flatMap(r => r.bots.filter(b => b.kind === k)); return [['length s', ok.map(r => r.len)], ...[35, 60, 120, 240, 360].map(q => ['left at ' + q + ' s', ok.map(r => r.left[q])]), ['fights', ok.map(r => r.fights)], ['fights to the death %', ok.map(r => 100 * r.ends.killed / Math.max(1, r.fights))], ['health on winning', ok.map(r => avg(r.winHp))], ['bandages started', ok.map(r => r.bandages)], ['bandages finished', ok.map(r => r.bandaged)], ['state changes a bot a minute', ok.map(r => r.changes / r.botMin)], ['goes back on it a bot a minute', ok.map(r => r.back / r.botMin)], ['most times back in any 10 s', ok.map(r => r.worst)], ['longest standstill s', ok.map(r => r.stood)], ['stood over 60 s', ok.map(r => r.stood60)], ['skill rank of the winner (0-1)', ok.filter(r => r.won).map(r => r.wonRank)],
    ...kinds.flatMap(k => [[k + ' lives s', lives(k).map(b => b.t)], [k + ' place', lives(k).map(b => b.place)], [k + ' wins', ok.map(r => (r.won === k ? 1 : 0))]])]; }
  if (part === 'player') { const sum = a => a.reduce((x, y) => x + y, 0) || 1, three = a => 100 * (a[3] + a[4] + a[5]) / sum(a); return [['place', ok.map(r => r.r.place)], ['alive s', ok.map(r => r.r.t)], ['won', ok.map(r => (r.r.by === 'won' ? 1 : 0))], ['out in the first minute', ok.map(r => (r.r.t < 60 ? 1 : 0))], ['felled', ok.map(r => r.r.dealt)], ['out after 35 s', ok.map(r => r.r.at35)], ['out after 60 s', ok.map(r => r.r.at60)], ['3 or more after them, % of their time', ok.map(r => three(r.after))], ['the same by looks alone', ok.map(r => three(r.close))], ['bots after them', ok.map(r => r.after.reduce((a, v, i) => a + v * i, 0) / sum(r.after))]]; }
  if (part === 'duels') return [['lost', ok.map(r => (r.out ? 1 : 0))], ['won', ok.map(r => (r.won ? 1 : 0))], ['length s', ok.map(r => r.t)], ['first hit to out s', ok.filter(r => r.out).map(r => r.sinceHit)], ['hits taken', ok.map(r => r.hits)], ['hits landed', ok.map(r => r.dealt)], ['most health lost in 4 s', ok.map(r => r.big)]];
  if (part === 'cost') return [['whole step, average ms', ok.map(r => avg(r.all))], ['whole step, median ms', ok.map(r => qu(r.all, 0.5))], ['whole step, 99th % ms', ok.map(r => qu(r.all, 0.99))], ['whole step, worst ms', ok.map(r => qu(r.all, 1))], ['bots, average ms', ok.map(r => avg(r.ai))], ['bots, median ms', ok.map(r => qu(r.ai, 0.5))], ['bots, 99th % ms', ok.map(r => qu(r.ai, 0.99))], ['bots, worst ms', ok.map(r => qu(r.ai, 1))], ['memory KB per 1000 steps', ok.map(r => r.kb)], ['of it the bots KB', ok.map(r => r.kbAI)], ['bots alive', ok.map(r => r.bots)]];
  const keys = [...new Set(ok.flatMap(r => Object.keys(r)))].filter(k => ok.some(r => typeof r[k] === 'boolean' || typeof r[k] === 'number') && k !== 'void' && k !== 'ms'); return keys.map(k => [k, ok.filter(r => !r.void && r[k] != null).map(r => +r[k])]);
}
function report(part, key, l, name) {
  const ok = l.filter(Boolean), [level, scene] = key.split(' '), secs = avg(ok.map(r => r.ms)) / 1000;
  if (part === 'scenes') {
    const n = numbers(part, l), un = ok.filter(r => r.void).length, judged = SCENES[scene][1];
    for (const [m, [say, op, lim]] of Object.entries(judged)) { const v = (n.find(q => q[0] === m) || [0, []])[1], r = avg(v); if (!v.length) { console.log(`none  ${level}, ${scene}: ${SCENES[scene][0]}; ${say}: it never came to that`); continue; } const pass = (op === '>=' ? r >= lim : r <= lim); console.log(`${pass ? 'pass' : 'FAIL'}  ${level}, ${scene}: ${SCENES[scene][0]}; ${say}: ${pc(r)} of ${v.length} (±${pc(Math.sqrt(r * (1 - r) / (v.length || 1)))}, wanted ${op === '>=' ? 'at least' : 'at most'} ${pc(lim)})`); }
    const rest = n.filter(q => !judged[q[0]] && q[0] !== 'extra' && q[1].length).map(q => `${q[0]} ${avg(q[1]).toFixed(2)} (±${se(q[1]).toFixed(2)})`).join(', '), ex = add(ok, r => r.extra); console.log(`      ${rest}${un ? `; could not be staged ${un}` : ''}; ${secs.toFixed(2)} s each` + (Object.keys(ex).length ? '; ' + shares(ex) : '')); return;
  }
  console.log(`${name || level}: ${ok.length} ${part === 'cost' ? 'runs of ' + ok[0].all.length + ' steps' : part}, ${f1(secs)} s each. ` + numbers(part, l).map(([k, v]) => `${k} ${part === 'cost' ? avg(v).toFixed(3) : f1(avg(v))}${v.length > 1 ? ` (±${part === 'cost' ? se(v).toFixed(3) : f1(se(v))})` : ''}`).join('; '));
  if (part === 'matches') { const S = {}; for (const r of ok) for (const k in r.S) for (const q in r.S[k]) ((S[k] = S[k] || {})[q] = (S[k][q] || 0) + r.S[k][q]);
    console.log(`  ${level} states: ${shares(add(ok, r => r.share))}\n  ${level} fights end: ${shares(add(ok, r => r.ends))}\n  ${level} deaths: ${shares(add(ok, r => r.causes))}\n  ${level} kinds: ` + Object.keys(S).map(k => { const s = S[k], p = (a, b) => (b ? pc(a / b) : '-'); return `${k} by water ${p(s.water, s.n)}, hidden ${p(s.lurk, s.n)}, by a crate ${p(s.crate, s.crateN)}, fighting by day ${p(s.day, s.dayN)}, by night ${p(s.night, s.nightN)}`; }).join('; ') + `\n  ${level} back and forth between: ${shares(add(ok, r => r.pairs))}\n  ${level} longest standstill was in: ${shares(add(ok, r => ({ [r.stoodIn || '-']: 1 })))}`);
    const b = ok.reduce((a, r) => a + r.bad, 0), tx = ok.reduce((a, r) => a + r.toxic, 0), odd = Object.keys(add(ok, r => r.odd)), ex = add(ok, r => r.extra); console.log(`  ${level} faults: numbers that are not numbers ${b}, toxic food eaten ${tx}, states not known ${odd.join(', ') || 'none'}` + (Object.keys(ex).length ? `\n  ${level} ${shares(ex)}` : '')); }
  if (part === 'player') { const h = add(ok, r => ({ ...r.after })), t = Object.values(h).reduce((a, b) => a + b, 0) || 1; console.log(`  ${level}: bots after them, share of all their time: ` + Object.keys(h).map(k => (k > 4 ? '5+' : k) + ' ' + pc(h[k] / t)).join(', ')); }
}
function compare(a, b) {
  const A = JSON.parse(fs.readFileSync(a)), B = JSON.parse(fs.readFileSync(b)); if (A.part !== B.part) throw new Error('two different parts: ' + A.part + ' and ' + B.part);
  for (const k of Object.keys(A.got)) if (B.got[k]) { console.log(k); const nb = numbers(A.part, B.got[k]); for (const [m, v] of numbers(A.part, A.got[k])) { const w = (nb.find(q => q[0] === m) || [0, []])[1], d = avg(w) - avg(v), e = Math.hypot(se(v), se(w)); console.log(`  ${m}: ${avg(v).toFixed(2)} -> ${avg(w).toFixed(2)}, change ${d.toFixed(2)} (±${e.toFixed(2)})${e && Math.abs(d) > 2 * e ? '  *' : ''}`); } }
  console.log('(± is one standard error; * marks a change of more than two)');
}

/* ---- the browsers ---- */
const servers = [];
async function serve(root) {
  // (the two extra headers make the page's clock fine enough to time a single step)
  const s = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); } if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }); r.end(d); }); });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); servers.push(s); return 'http://127.0.0.1:' + s.address().port;
}
const errors = {};
async function open(base) {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--enable-webgl', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--disable-gpu-compositing'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(), bad = m => { errors[m] = (errors[m] || 0) + 1; }; p.on('pageerror', e => bad(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) bad(m.text().slice(0, 200)); }); p.setDefaultTimeout(0);
    await p.route(u => !u.href.startsWith(base), r => r.abort());
    await p.goto(base + G + '?test&solo'); await p.waitForFunction('window.__HK__ && HK.Match.phase !== "menu" && !LoadScreen.up', null, { timeout: 180000, polling: 300 }); await p.unrouteAll();
    // the dice first, so that everything after them rolls the same
    await p.evaluate(() => { let a = 1; window.dice = s => { a = (s * 2654435761) >>> 0; }; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    const src = fs.readFileSync(path.join(__dirname, 'play-measure.js'), 'utf8'), from = src.indexOf('function inPage()'), to = src.indexOf('\nconst med', from); if (from < 0 || to < 0) throw new Error('play-measure.js has changed shape: inPage not found');
    await p.evaluate('(' + src.slice(from, to).replace(/rested % 100 === 0/g, 'rested % 600 === 0') + ')()');       // (each rest costs a page this heavy about a tenth of a second)
    // (left in the page, the hidden canvas has the browser making up mouse moves without end, for a good part of its time)
    await p.evaluate(inCheck); await p.evaluate(() => { const c = document.getElementById('gl'); if (c) c.remove(); }); return { b, p };
  } catch (e) { await b.close().catch(() => {}); throw e; }
}
// one match on each copy, side by side: TURN steps on one, then as many on the other, who goes first swapping every turn, so that a
// slow spell of the machine falls on both alike. Then the same steps again at full speed, a copy at a time, counting what they
// leave behind for the browser to clear up.
async function costPair(pages, l, s, close, i) {
  const cdp = [], out = pages.map(() => ({ ms: 0 }));
  for (const [, pg] of pages) cdp.push(await pg.p.context().newCDPSession(pg.p));
  const begin = (k, timed) => pages[k][1].p.evaluate(([l, s, t, c, x]) => costBegin(l, s, t, c, x), [l, s, timed, close, k ? EXTRA : 0]), turn = (k, n) => pages[k][1].p.evaluate(n => costTurn(n), n), end = k => pages[k][1].p.evaluate(s => costEnd(s), s);
  for (let k = 0; k < pages.length; k++) { await cdp[k].send('Emulation.setCPUThrottlingRate', { rate: SLOW }); await begin(k, true); }
  for (let done = 0, t = i; done < STEPS; done += TURN, t++) for (let q = 0; q < pages.length; q++) { const k = (q + t) % pages.length, a = Date.now(); await turn(k, Math.min(TURN, STEPS - done)); out[k].ms += Date.now() - a; }
  for (let k = 0; k < pages.length; k++) { Object.assign(out[k], await end(k)); await cdp[k].send('Emulation.setCPUThrottlingRate', { rate: 1 }); }
  for (let k = 0; k < pages.length; k++) {
    await cdp[k].send('HeapProfiler.enable'); await cdp[k].send('HeapProfiler.startSampling', { samplingInterval: 65536, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    await begin(k, false); for (let done = 0; done < STEPS; done += TURN) await turn(k, Math.min(TURN, STEPS - done)); await end(k); const { profile } = await cdp[k].send('HeapProfiler.stopSampling'); let all = 0, ai = 0;      // (by names the browser keeps: once it has optimised the game, small ones such as `sim` are folded away)
    (function walk(n, k, i) { const f = n.callFrame.functionName; k = k || /brainCheckTurn/.test(f); i = i || /brainCheckBotStep|AI\.botStep/.test(f); if (k) all += n.selfSize; if (k && i) ai += n.selfSize; for (const c of n.children) walk(c, k, i); })(profile.head, false, false);
    if (process.env.DUMP) { const L = []; (function w(n, d) { let t = 0; (function u(m) { t += m.selfSize; m.children.forEach(u); })(n); if (d < 8 && t) L.push(' '.repeat(d) + (n.callFrame.functionName || '-') + ' ' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber + ' ' + (t / 1024 | 0)); n.children.forEach(c => w(c, d + 1)); })(profile.head, 0); fs.appendFileSync(process.env.DUMP, `== run ${i} copy ${k} close ${close} kb ${all / 1024 | 0}\n` + L.slice(0, 60).join('\n') + '\n'); }
    Object.assign(out[k], { kb: all / 1024 / STEPS * 1000, kbAI: ai / 1024 / STEPS * 1000 }); await cdp[k].detach();
  }
  return out;
}
async function main() {
  if (cmp) return compare(process.argv[3], process.argv[4]);
  const T0 = Date.now(), got = {}, jobs = []; let fails = 0, unread = 0, turn = Promise.resolve(), loads = 0, loadN = 0;
  const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(SCENES); if (!['scenes', 'matches', 'player', 'duels', 'cost'].includes(what) || only.some(s => !SCENES[s])) throw new Error('no such part or scene');
  const save = () => { if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ part: what, root: ROOT, seed: SEED, levels, n: N, secs: (Date.now() - T0) / 1000, fails, errors, got })); };
  if (what === 'cost') {
    const roots = [['', ROOT]]; if (process.env.BASE) roots.unshift(['before, ', path.resolve(process.env.BASE)]), roots[1][0] = 'after, ';
    const pages = []; for (const [n, r] of roots) pages.push([n, await open(await serve(r))]);
    // the start of a match, everyone running about; and late on, all eleven close together (where looking for foes costs most)
    for (const l of levels) for (const close of [false, true]) {
      const key = n => l + (close ? ' close together' : ' from the start') + (n ? ' ' + n.slice(0, -2) : '');
      for (let i = 0; i < N; i++) { const o = await costPair(pages, l, SEED * 1000 + i, close, i); o.forEach((r, k) => { const n = key(pages[k][0]); (got[n] = got[n] || []).push(r); if (!(r.kb > 0 && r.kbAI > 0)) { unread++; console.log(`ERROR  ${n}, run ${i + 1}: the memory count read 0`); } }); save(); }
      for (const [n] of pages) report('cost', key(n), got[key(n)], key(n));
      if (pages.length > 1) { const a = numbers('cost', got[key('before, ')]), b = numbers('cost', got[key('after, ')]); console.log(`${key('')}, after against before, the middle of ${N} pairs (and each pair):\n` + a.map(([k, v], q) => { const r = v.map((x, i) => b[q][1][i] / x), o = r.slice().sort((x, y) => x - y), h = o.length / 2; return `  ${k.replace(/ (ms|KB)( |$)/, '$2')} ${((o[Math.ceil(h) - 1] + o[Math.floor(h)]) / 2).toFixed(3)}  (${r.map(x => x.toFixed(3)).join(', ')})`; }).join('\n')); }
    }
    for (const [, pg] of pages) await pg.b.close(); if (unread) process.exitCode = 1; console.log(`(processor slowed ${SLOW} times for the times, not for the memory)`);
  } else {
    const base = await serve(ROOT), keys = []; for (const l of levels) for (const s of what === 'scenes' ? only : ['']) { const k = s ? l + ' ' + s : l; got[k] = []; keys.push(k); }
    for (let i = 0; i < N; i++) for (const k of keys) jobs.push([k, i]);
    const per = what === 'scenes' ? 900 : what === 'duels' ? 250 : 8;
    await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, async () => {
      // (a new browser now and then, one opening at a time; whatever a crash cuts short is played again on the same dice)
      while (jobs.length) { let pg = null, j = null, free = null; try {
        const before = turn; turn = new Promise(r => { free = r; }); await before; if (!jobs.length) { free(); break; } const t0 = Date.now(); pg = await open(base); loads += Date.now() - t0; loadN++; free();
        for (let k = 0; k < per; k++) { j = jobs.shift(); if (!j) break; const [l, s] = j[0].split(' '), t = Date.now();
          const r = await pg.p.evaluate(([w, l, s, seed, i]) => w === 'scenes' ? checkScene(s, l, seed) : w === 'matches' ? checkMatches(l, seed) : w === 'player' ? checkPlayer(l, seed) : checkDuel(l, seed, i), [what, l, s, SEED * 1000 + j[1], j[1]]);
          r.ms = Date.now() - t; got[j[0]][j[1]] = r; if (process.env.SAY) console.log(j[0], j[1], JSON.stringify(r)); j = null; if (what !== 'scenes' && what !== 'duels') save(); }
      } catch (e) { fails++; console.log('(again: ' + e.message.split('\n')[0].slice(0, 160) + ')'); if (j) jobs.unshift(j); if (fails > 12) throw e; }
      if (free) free(); if (pg) await pg.b.close().catch(() => {}); }
    }));
    for (const k of keys) report(what, k, got[k]);
    console.log(`(${loadN} pages opened, ${f1(loads / 1000 / Math.max(1, loadN))} s each)`);
  }
  save(); console.log(`page errors: ${Object.keys(errors).length ? JSON.stringify(errors) : 'none'}; played again after a crash: ${fails}; ${f1((Date.now() - T0) / 1000)} s in all`);
}
main().then(() => servers.forEach(s => s.close()), e => { console.error(e); servers.forEach(s => s.close()); process.exit(1); });
