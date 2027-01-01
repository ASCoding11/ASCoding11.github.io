/*
 * Starving Trials: the host leaves in the middle of an online match. Does the next page take the bots over and do they
 * carry on sensibly? And is what is sent for the bots still the same in shape and size? Two pages share a match over a
 * stand-in database kept in this program (ironveil/tests/fakedb.js, as phone-check.js does): nothing goes to the real one,
 * and the browser cannot reach any other machine.
 *   node e63334287a3deaa3/hemlock/tests/handover-check.js [which] [part]
 *     which  oldold, oldnew (an old page hosts, a new one takes over), newold, newnew, or several with commas; all if left out
 *     part   stand: every situation but the climber; climb: the same with a bot on its way up a trunk; climbdown: on its
 *            way down one; climbstart: just as it takes hold of the trunk; climbair: stepping from
 *            the branches to the trunk, seen in the air between them (put there, as that lasts a tenth of a second: a tenth of
 *            the way, half and nine tenths, with TIMES=3), and how far it falls and what that costs it; patchwatch: one bandaging in sight of a foe and
 *            one watching a fight, on purpose (the states 'patch' and 'watch': only when the page that hosts has them, and it
 *            says so if not); climbelder: far out under the elder oak's branches, on its way to that trunk; climbbranch: up on the
 *            branches, still marked as climbing, by the trunk or far out, or off the trunk and 0.85 m or 1.3 m short of the branches (four ways, TIMES=4; the last is measured, not judged; WAY=4 plays only that one);
 *            climbfall: already falling out of a tree, which nobody may stop in mid-air (three ways for the others, with
 *            TIMES=3; put there, as the climbair ones are); heads: nobody leaves; on the page that does not run the bots, does a bot 6 m from
 *            someone hidden in a bush, or behind a rock, turn its head or lift its guard to them (at most 5%), and to someone in
 *            plain view (at least 80%)? ROUNDS=24 of five at a time, 40 of each. All of them if left out. The climbers have runs of their own because of a fault that is older than
 *            this test: the new host's match stops dead (entity.js climbStep: no tree). What fails because of exactly that is
 *            marked KNOWN and counted apart, and the program still ends as failed.
 * GAME=<folder> is the copy of the site the old page comes from, GAME2=<folder> the new one (both this one if left out).
 * TIMES=3 plays each that often, with other dice; AFTER=60 watches that many seconds (26, a climber 14);
 * COST=1 also keeps, in OUT, how many frames there were after the takeover and the time spent in the step, the bots and the bodies;
 * TREE=1 has the climber on the second tallest of the trees used; OUT=<file.json> keeps everything seen; CHROME=<path> runs it in that browser. One browser, two pages, in real time: about a
 * minute for each `stand`, less for `climb`. Every "which" has the same dice, so the same forest and the same match.
 *
 * Just before the host leaves, the ten bots are put where they are needed, far apart: two fighting, one with a bandage
 * half on, one searching, one asleep on the ground, one hidden in a bush, one up in the branches, one asleep up there, one
 * climbing, one dead. From then on they are left to the game. The new host is not told what a bot was thinking, what
 * food and bandages it had or how tired it was (net.js: becomeHost), so "sensibly" means: whole, alive, as good and as
 * well armed as before, out of whatever it was in the middle of, and going about something within ten seconds.
 * One run shows faults, not how often they happen.
 */
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), fakedb = require('../../ironveil/tests/fakedb.js');
const HOME = path.resolve(__dirname, '../../..'), OLD = path.resolve(process.env.GAME || HOME), NEW = path.resolve(process.env.GAME2 || HOME), G = '/e63334287a3deaa3/hemlock/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const PAIRS = { oldold: 'oo', oldnew: 'on', newold: 'no', newnew: 'nn' }, which = (process.argv[2] || 'oldold,oldnew,newold,newnew').split(','), PARTS = ['stand', 'climb', 'climbdown', 'climbstart', 'climbair', 'climbelder', 'climbbranch', 'climbfall', 'patchwatch', 'heads'], PUT = ['climbair', 'climbelder', 'climbbranch', 'climbfall'], parts = process.argv[3] ? process.argv[3].split(',') : PARTS, TIMES = +process.env.TIMES || 1;
if (which.some(w => !PAIRS[w]) || parts.some(p => !PARTS.includes(p))) { console.log('which: ' + Object.keys(PAIRS).join(', ') + '; part: ' + PARTS.join(', ')); process.exit(2); }
let bad = 0, good = 0, known = 0, unsure = 0;
const ok = (c, what, extra, old) => { if (c) { good++; console.log('  ok   ' + what); } else { if (old) known++; else bad++; console.log((old ? '  KNOWN fault, FAILS: ' : '  FAIL ') + what + (extra === undefined ? '' : ' ' + JSON.stringify(extra))); } return c; };
const wait = ms => new Promise(r => setTimeout(r, ms));
function serve(root) {
  const s = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); } if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); });
  return new Promise(res => s.listen(0, '127.0.0.1', () => res({ s, root, base: 'http://127.0.0.1:' + s.address().port })));
}

/* ---- in the page ---- */
function inPage() {
  const K = __HK__, M = HK.Match, W = HK.World, AI = HK.AI, ids = 'fightA fightB patch search sleep hide perch treesleep climb dead'.split(' ');
  const H = window.HO = { cast: {}, wire: [], log: [], before: {}, took: 0 }, bots = () => M.chars.filter(c => c.isBot);
  // everything this page writes about the match (before it is on its way)
  const put = window.__dbPut; window.__dbPut = ops => { if (H.rec) H.wire.push([Date.now(), ops.map(([p, v]) => [p.split('/').slice(3).join('/'), v])]); return put(ops); };
  // the bots by their part, the same on both pages
  H.names = () => { bots().sort((a, b) => (+a.id.slice(3)) - (+b.id.slice(3))).forEach((c, i) => { if (ids[i]) H.cast[ids[i]] = c; }); return Object.keys(H.cast).length; };
  // a quiet afternoon a minute in: no dangers, no beasts close by, and nobody hurts the two people
  H.quiet = t0 => { M.t0 = t0; HK.Arena.events.length = 0; M.me.hurt = () => {}; };
  // places far from each other, each by a tree that can be climbed
  H.sites = () => {
    const out = [], all = W.trees.filter(t => { const d = Math.hypot(t.x, t.z), up = t.perchY - t.y; return d > 45 && d < 150 && up > 3.5 && up < 12 && W.h(t.x, t.z) > 1.2 && W.h(t.x + 3, t.z) > 1 && Math.abs(W.h(t.x + 5, t.z) - t.y) < 1.2; }).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    for (const t of all) if (out.length < 10 && out.every(q => Math.hypot(q.x - t.x, q.z - t.z) > 48)) out.push(t);
    return out;
  };
  const stand = (c, x, z, y) => { if (c.sleeping) c.wake(); c.climb = null; c.pos.set(x, y == null ? W.h(x, z) : y, z); c.ppos.copy(c.pos); c.vel.set(0, 0, 0); c.grounded = true; c.onPlat = y != null; c.fallV = 0; HK.Combat.idle(c); c.hp = 100; c.stamina = 100; c.hunger = 95; c.rest = 90; c.lastHitBy = null; };
  const arm = (c, ...what) => { c.belt.fill(null); if (c.pack) c.pack.fill(null); c.sel = 0; c.arrowsN = 0; for (const w of what) c.give(w, 1); c.sel = 0; c.refreshItem(); };
  H.stage = climb => {
    const S = H.sites(), t = M.time(), at = {}, say = (n, c, o) => Object.assign(c.ai, { target: null, item: null, hasGoal: false, tree: null, bush: null, think: 0.2, napT: 0, fled: true }, o);
    if (S.length < 9) return 'only ' + S.length + ' places';
    ids.forEach((n, i) => { at[n] = S[Math.max(0, i - 1)]; }); { const up = n => at[n].perchY - at[n].y, hi = Object.keys(at).filter(n => n !== 'fightA' && n !== 'fightB').sort((a, b) => up(b) - up(a))[H.tree || 0], q = at[hi]; at[hi] = at.climb; at.climb = q; }      // (the climber has the tallest, or with TREE=1 the next)
    for (const a of M.animals) { let k = 0; while (k++ < 60 && S.some(s => Math.hypot(s.x - a.pos.x, s.z - a.pos.z) < 60)) { const q = Math.random() * 6.283; a.pos.x = Math.cos(q) * 250; a.pos.z = Math.sin(q) * 250; } a.pos.y = W.h(a.pos.x, a.pos.z); a.ai.hx = a.ai.gx = a.pos.x; a.ai.hz = a.ai.gz = a.pos.z; a.ai.target = null; a.ai.state = 'roam'; }
    const A = H.cast.fightA, B = H.cast.fightB;
    for (const [n, c] of Object.entries(H.cast)) if (c.alive) { const s = at[n]; stand(c, s.x + (n === 'fightB' ? 4.6 : 3), s.z); arm(c, 'sword', 'knife'); say(n, c, { state: 'roam' }); }
    say('', A, { state: 'fight', target: B, atkCd: 0.1 }); say('', B, { state: 'fight', target: A, atkCd: 0.3 }); A.yaw = Math.PI / 2; B.yaw = -Math.PI / 2;
    let c = H.cast.patch; arm(c, 'axe', 'bandage'); c.hp = 40; c.consume('heal'); say('', c, { state: 'roam', think: 0.3 });
    c = H.cast.search; c.belt[1] = { type: 'bow', n: 1 }; c.arrowsN = 7; say('', c, { state: 'search', hasGoal: true, gx: c.pos.x + 9, gz: c.pos.z, searchT: t + 9, lookYaw: 1 });
    c = H.cast.sleep; c.rest = 30; c.sleep(); say('', c, { napT: 40 });
    c = H.cast.hide; const b = W.bushNear(c.pos.x, c.pos.z, 60, W.HIDE_S); if (!b) return 'no bush'; c.pos.set(b.x, W.h(b.x, b.z), b.z); c.ppos.copy(c.pos); say('', c, { state: 'hide', hideWhy: 'lurk', bush: b, hideAt: t, seenAt: t });
    for (const n of ['perch', 'treesleep']) { c = H.cast[n]; const s = at[n], a = W.limbAt(s, 0, Math.min(s.perchR - 0.3, s.r + 0.55)), r = Math.min(s.perchR - 0.3, s.r + 0.55); stand(c, s.x + Math.cos(a) * r, s.z + Math.sin(a) * r, s.perchY); say('', c, { state: 'perch', tree: s, perchAt: t, calmAt: t + 3, treeWhy: n === 'perch' ? 'pack' : 'sleep' }); if (n === 'treesleep') { c.rest = 30; c.sleep(); c.ai.napT = 40; c.ai.calmAt = t + 60; } }
    if (climb === 'patchwatch') {      // (held there: no second thoughts before the host goes)
      const foe = H.cast.sleep, w = H.cast.search, q = at.patch, u = at.fightA; c = H.cast.patch; foe.wake(); stand(foe, q.x + 3, q.z + 25); say('', foe, { think: 9 });
      say('', c, { state: 'patch', target: foe, patchAt: t, think: 9 }); stand(w, u.x + 3.8, u.z + 13); arm(w, 'sword', 'knife'); say('', w, { state: 'watch', target: A, watchOther: B, watchT: t + 9, think: 9 });
    }
    c = H.cast.climb; if (/^climb/.test(climb)) { const s = at.climb; stand(c, s.x + s.r + 0.36, s.z); c.startClimb(s); const dn = /^climb(down|air|elder|branch|fall)$/.test(climb); if (dn) { c.climb.h = s.perchY - s.y - 0.9; c.climb.down = true; } if (climb === 'climbstart') { stand(c, s.x + s.r + 7, s.z); c.ai.run = true; } say('', c, { state: dn ? 'down' : 'tree', tree: s, treeAt: t, treeWhy: 'pack' }); }
    c = H.cast.dead; if (c.alive) { delete c.hurt; c.hurt(999, { kind: 'fall', w: '' }, true); }
    H.at = {}; for (const n of ids) H.at[n] = [at[n].x, at[n].z];
    return '';
  };
  const N = Number.isFinite, look = c => ({ x: c.pos.x, y: c.pos.y, z: c.pos.z, yaw: c.yaw, hp: c.hp, alive: c.alive, item: c.item, carry: c.carry | 0, mask: HK.Rig.carryMask(c), arrows: c.arrowsN, act: c.act.type, sleeping: c.sleeping, climb: !!c.climb, plat: c.onPlat, up: c.pos.y - W.h(c.pos.x, c.pos.z), hide: !!c.concealed, owned: c.owned, st: c.ai ? c.ai.state : '', tgt: c.ai && c.ai.target ? c.ai.target.id : '', branch: c.ai && c.ai.branch || '' });
  H.look = () => { const o = {}; for (const n of ids) o[n] = look(H.cast[n]); return o; };
  H.head = () => ({ skill: Object.fromEntries(ids.map(n => [n, H.cast[n].ai ? H.cast[n].ai.skill : null])), alive: M.aliveCount(), log: M.log.length, animals: M.animals.length, beasts: M.animals.filter(a => a.alive).length });
  // the climber as the page taking over may have it, by H.put: [which, which way of three]
  H.putThere = k => {
    const [how, i] = H.put, t = how === 'climbelder' ? W.trees.find(q => q.elder) : W.nearestTree(k.pos.x, k.pos.z, 2), rr = t.r + 0.36, a = W.limbAt(t, Math.atan2(k.pos.z - t.z, k.pos.x - t.x), rr), set = (d, y, vy) => { k.pos.set(t.x + Math.cos(a) * d, y, t.z + Math.sin(a) * d); k.ppos.copy(k.pos); k.vel.set(0, vy || 0, 0); };
    // (seen between the last two places it was sent from: well out on the branches, and already a little way down the trunk.
    // Less than some 0.75 m below the branches a body is lifted back onto them, entity.js fall(): nothing to see there)
    if (how === 'climbelder') { const f = [0.5, 0.54, 0.58][i % 3]; set(t.perchR - 0.15 + (rr - t.perchR + 0.15) * f, t.perchY - 1.6 * f); }
    else if (how === 'climbbranch') { const limb = Math.min(t.perchR - 0.3, t.r + 0.55); if (i < 2) set(i ? t.perchR - 0.1 : limb, t.perchY); else { set((rr + limb) / 2, t.perchY - (i === 2 ? 0.85 : 1.3)); k.climb = null; k.grounded = true; } }
    else { set(rr + 0.2, t.perchY - [0.8, 1.5, 2.4][i % 3], -3); k.climb = null; k.grounded = k.onPlat = false; }
    H.putAt = { x: t.x, z: t.z, out: Math.hypot(k.pos.x - t.x, k.pos.z - t.z) - rr };
  };
  // ---- heads: five pairs a round, 6 m apart, one of each looking a radian past the other; the page that runs them holds them still ----
  H.hold = () => { AI.botStep = c => { const i = c.inp; i.mx = i.mz = 0; i.jump = i.attack = i.heavy = i.use = i.drop = i.throwIt = i.sleep = i.eat = i.sprint = i.block = i.attackHeld = false; i.crouch = !!c.inBush; if (c.held != null) i.yaw = c.held; }; };
  H.pairs = round => {
    const list = bots().sort((a, b) => (+a.id.slice(3)) - (+b.id.slice(3))), out = [], v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), R = Math.random, dry = (x, z, y) => { const h = W.h(x, z); return h > 0.6 && Math.hypot(x, z) < 200 && Math.abs(h - y) < 1.2 && !W.nearestTree(x, z, 1.2) && W.support(x, z, h + 3) < h + 0.05 && !W.bushAt(x, z); };
    const sees = (p, q) => W.clear(v1.set(p[0], W.h(...p) + 1.6, p[1]), v2.set(q[0], W.h(...q) + 1.6, q[1]), 0), through = (p, q) => (sees(p, q) ? '' : W.rayKind), apart = (x, z) => Math.hypot(x, z) > 40 && out.every(o => Math.hypot(o.c[0] - x, o.c[1] - z) > 40);
    const bushes = W.bushes.filter(b => b.s >= W.HIDE_S), rocks = W.rocks.filter(k => k.s * k.sy * 0.82 > 1.75 && k.s * 0.8 < 2.5);
    for (let i = 0; i < 5; i++) {
      const how = ['bush', 'rock', 'plain'][(round * 5 + i) % 3]; let got = null;
      for (let k = 0; k < 20000 && !got; k++) {
        const a = R() * 6.283, s = Math.sin(a), co = Math.cos(a); let c, o;
        if (how === 'bush') { const b = bushes[Math.floor(R() * bushes.length)]; o = [b.x, b.z]; c = [b.x + s * 6, b.z + co * 6]; if (apart(...c) && dry(...c, b.y)) got = { c, o }; }
        else if (how === 'rock') { const b = rocks[Math.floor(R() * rocks.length)]; if (!b) break; o = [b.x + s * 3, b.z + co * 3]; c = [b.x - s * 3, b.z - co * 3]; if (apart(...c) && dry(...c, b.y) && dry(...o, b.y) && through(c, o) === 'rock' && through(o, c) === 'rock') got = { c, o }; }
        else { const r = 45 + R() * 140, b = R() * 6.283; c = [Math.cos(b) * r, Math.sin(b) * r]; o = [c[0] + s * 6, c[1] + co * 6]; if (apart(...c) && dry(...c, W.h(...c)) && dry(...o, W.h(...c)) && sees(c, o)) got = { c, o }; }
      }
      if (!got) { out.push({ how, none: true, c: [0, 0] }); continue; }
      const c = list[i * 2], o = list[i * 2 + 1], to = Math.atan2(got.o[0] - got.c[0], got.o[1] - got.c[1]); for (const [q, p, y] of [[c, got.c, to - 1], [o, got.o, to]]) { stand(q, p[0], p[1]); arm(q, 'sword'); q.held = q.yaw = HK.wrap(y); } c.inBush = false; o.inBush = how === 'bush';
      out.push({ how, id: c.id, who: o.id, c: got.c, o: got.o, to });
    }
    for (const a of M.animals) { a.pos.set(0, -50, 0); a.ai.state = 'roam'; a.alive = false; a.hidden = true; }
    return out;
  };
  // on the page that only watches: the same count as brain-check.js heads() makes, over seven seconds
  H.heads = pairs => new Promise(done => {
    const l = pairs.filter(p => !p.none).map(p => ({ p, c: M.byId(p.id), o: M.byId(p.who), n: 0, head: 0, guard: 0, fair: 0 })), t0 = performance.now(); let k = M.stepN; for (const q of l) { q.c.alertT = 0; q.c.lookTo = 0; }
    const f = () => { const t = (performance.now() - t0) / 1000; if (t > 1 && M.stepN !== k) for (const q of l) { q.n++; const at = Math.hypot(q.c.pos.x - q.p.c[0], q.c.pos.z - q.p.c[1]) < 0.4 && Math.hypot(q.o.pos.x - q.p.o[0], q.o.pos.z - q.p.o[1]) < 0.4, open = W.clear(q.c.eye, q.o.eye, 0); if (at && !q.c.owned && q.c.alive && q.o.alive && (q.p.how === 'bush' ? q.o.concealed : !q.o.concealed && open === (q.p.how === 'plain'))) q.fair++; if (Math.abs(HK.angDiff(q.c.lookTo, HK.angDiff(q.p.to, q.c.yaw))) < 0.12) q.head++; if (q.c.alertT > 0) q.guard++; } k = M.stepN; if (t < 8) requestAnimationFrame(f); else done(l.map(q => ({ how: q.p.how, n: q.n, fair: q.n > 20 && q.fair > q.n * 0.95, head: q.head > q.n * 0.095, guard: q.guard > q.n * 0.095, share: [q.fair, q.head, q.guard].map(v => +(v / q.n).toFixed(2)) }))); }; requestAnimationFrame(f);
  });
  // the one who stays: note each bot as it was the moment before it was taken over, and every tenth of a second after that
  H.watch = () => {
    const ghost = H.cast.climb.climb; H.ghost = () => !ghost || JSON.stringify(ghost) === '{"ghost":true}';      // (one object stands for every climb seen from afar: net.js)
    const init = AI.initBot, name = c => ids.find(n => H.cast[n] === c);
    AI.initBot = function (c, s) { const n = name(c); if (!H.took) { H.took = Date.now(); H.triedThen = tried; const k = H.cast.climb;
      // (from as far out on the branches as one can start down from, to where the climb begins: entity.js, climbTarget and startClimb)
      if (H.air != null && k.climb) { const t = W.nearestTree(k.pos.x, k.pos.z, 2), a = Math.atan2(k.pos.z - t.z, k.pos.x - t.x), d0 = Math.min(t.perchR - 0.1, t.r + 0.9), d = d0 + (t.r + 0.36 - d0) * H.air; k.pos.set(t.x + Math.cos(a) * d, t.perchY - 0.9 * H.air, t.z + Math.sin(a) * d); k.ppos.copy(k.pos); k.vel.set(0, 0, 0); }
      if (H.put) H.putThere(k);
      const tr = k.climb && W.nearestTree(k.pos.x, k.pos.z, 12); H.near = k.climb ? { to: tr ? +(Math.hypot(tr.x - k.pos.x, tr.z - k.pos.z) - tr.r).toFixed(2) : null, up: +(k.pos.y - W.h(k.pos.x, k.pos.z)).toFixed(2), at: tr && [tr.x, tr.z] } : null; H.headThen = { alive: M.aliveCount(), log: M.log.length, animals: M.animals.length, beasts: M.animals.filter(a => a.alive).length }; } if (n && !H.before[n]) H.before[n] = look(c); return init.apply(this, arguments); };
    // the memory of a bot as this version makes it, to hold the taken over ones against
    H.fresh = () => { const c = { id: 'x' }; init(c, 0.5); return Object.keys(c.ai); };
    let steps = 0, tried = 0; const step = M.step; M.step = function (dt) { tried++; H.tried = tried; step.call(M, dt); steps++; };      // (tried: also the ones that fail halfway, as the bots before the fault have moved by then)
    // COST=1: from the takeover on, how many frames, and the time spent in the whole step, in the bots and in posing the bodies (one inside another: not to be added up)
    const cost = { frames: 0, step: 0, bots: 0, solve: 0 }; if (H.cost) {
      for (const [o, k, n] of [[M, 'step', 'step'], [AI, 'botStep', 'bots'], [HK.Rig, 'solve', 'solve']]) { const was = o[k]; o[k] = function () { if (!H.took) return was.apply(this, arguments); const a = performance.now(); try { return was.apply(this, arguments); } finally { cost[n] += performance.now() - a; } }; }
      const f = () => { if (H.took) cost.frames++; requestAnimationFrame(f); }; requestAnimationFrame(f);
    }
    H.timer = setInterval(() => { if (!H.took) return; H.log.push({ t: (Date.now() - H.took) / 1000, steps, tried, cost: H.cost ? Object.assign({}, cost) : undefined, phase: M.phase, b: H.look(), bad: bots().filter(c => ![c.pos.x, c.pos.y, c.pos.z, c.yaw, c.hp].concat(c.alive && c.ai ? [c.ai.gx, c.ai.gz, c.ai.skill] : []).every(N)).map(c => c.id) }); }, 100);
  };
  // is every bot's memory whole (nothing missing that a new one has, nothing undefined, no number that isn't one)?
  // (watchHit and patchHit copy lastHitT, which a bot nobody has hit yet doesn't have; they are only ever compared with it)
  H.memory = () => { const keys = H.fresh(), out = []; const odd = (v, at, d) => { if (v === undefined || typeof v === 'number' && Number.isNaN(v)) out.push(at + '=' + v); else if (d < 2 && v && typeof v === 'object' && !v.isChar && !v.isAnimal && /^(Object|Array|Vector3)$/.test(v.constructor && v.constructor.name)) for (const k of Object.keys(v)) odd(v[k], at + '.' + k, d + 1); };
    for (const c of bots()) { if (!c.owned) out.push(c.id + ' not owned'); if (!c.ai) { out.push(c.id + ' no ai'); continue; } for (const k of keys) if (!(k in c.ai)) out.push(c.id + ' lacks ' + k); for (const k of Object.keys(c.ai)) if (!(c.ai[k] === undefined && (k === 'watchHit' || k === 'patchHit'))) odd(c.ai[k], c.id + '.' + k, 0); if (c.belt.length !== 4 || c.belt.some(s => s === undefined || s && !(HK.ITEMS[s.type] && s.n > 0))) out.push(c.id + ' belt'); } return out.slice(0, 20); };
}

/* ---- two pages in one match ---- */
async function open(b, root, uid, DB, seen, tag, dice) {
  const c = await b.newContext({ viewport: { width: 480, height: 300 }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(90000);
  const said = m => { if (seen.length < 400) seen.push(tag + ': ' + m); };
  p.on('pageerror', e => said(String(e.stack || e).split('\n').slice(0, 3).join(' | ').slice(0, 320))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) said('console ' + m.text().slice(0, 300)); });
  await DB.attach(p);
  await p.addInitScript(([uid, db, dice]) => {
    window.HK_ONLINE = true;      // (rooms are off for players: see "Opening rooms" in the game's notes)
    let s = 20260 + dice * 977; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    sessionStorage.setItem('hemlock:preview', '1'); localStorage.setItem('hemlock:settings', JSON.stringify({ v: 1, name: uid, quality: 'low', bots: 'normal', volume: 0, music: 0 }));
    const auth = { currentUser: { uid }, onAuthStateChanged: f => { setTimeout(f, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp() {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) };
  }, [uid, DB.script, dice]);
  await p.route('**/netrelay-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(u => !u.href.startsWith(root.base), r => r.abort());
  await p.goto(root.base + G + '?test'); await p.waitForFunction('window.__HK__ && !LoadScreen.up'); await p.evaluate('(' + inPage + ')()');
  await p.evaluate(() => { __HK__.nodraw(true); document.getElementById('room').value = 'hnd1'; document.getElementById('btnJoin').click(); }); await p.waitForFunction('HK.UI.screen === "lobby"');
  return p;
}
const KNOWN = 'roam fight flee loot zone scatter drop hide search tree perch down'.split(' '), FRESH = ['patch', 'watch'];      // (the last two: only a new page may show them)
async function run(b, sides, pair, part, dice) {
  const climb = /^climb/.test(part), put = PUT.includes(part), way4 = +process.env.WAY ? +process.env.WAY - 1 : dice % 4, only = part === 'climbbranch' && way4 === 3, newer = part === 'patchwatch';
  const [h, s] = PAIRS[pair].split('').map(k => sides[k]), say = { o: 'old', n: 'new' }, label = pair + ' ' + part, DB = fakedb(), seen = [], out = { pair, part, host: PAIRS[pair][0], next: PAIRS[pair][1] };
  console.log(`${label}: ${say[out.host]} page hosts, ${say[out.next]} page takes over`);
  const a = await open(b, h, 'ua', DB, seen, 'host', dice), g = await open(b, s, 'ub', DB, seen, 'next', dice);
  try {
    await wait(700); await a.evaluate(() => { HO.rec = true; document.getElementById('sBots').checked = true; document.getElementById('btnStart').click(); });
    for (const p of [a, g]) { await p.waitForFunction('HK.Match.phase === "count" || HK.Match.phase === "play"'); const n = await p.evaluate(() => HO.names()); if (n !== 10) throw new Error('ten bots expected, ' + n); }
    // (the same afternoon on both: no waiting for the countdown, a minute into the match)
    const t0 = Date.now() - 58000; for (const p of [a, g]) await p.evaluate(t => HO.quiet(t), t0);
    await a.waitForFunction('HK.Match.phase === "play"'); await g.waitForFunction('HK.Match.phase === "play"');
    for (const p of [a, g]) await p.evaluate(x => { const m = HK.Match.me; m.pos.set(x, HK.World.h(x, 0), 0); m.ppos.copy(m.pos); m.vel.set(0, 0, 0); }, p === a ? 0 : 4);
    if (part === 'heads') { await heads(a, g, out, seen); return out; }
    await a.evaluate(n => { HO.tree = n; }, +process.env.TREE || 0); const why = await a.evaluate(c => HO.stage(c), part === 'stand' ? '' : part); if (why) throw new Error('could not set the stage: ' + why);
    if (part === 'climbstart') { await a.waitForFunction('HO.cast.climb.climb', null, { polling: 'raf', timeout: 8000 }); await g.waitForFunction('HO.cast.climb.climb', null, { polling: 'raf', timeout: 3000 }); } else await wait(1100);      // (the moment the other page hears of it: bots far from people are sent only every 0.6 s)
    if (part === 'climbair') await g.evaluate(f => { HO.air = f; }, [0.1, 0.5, 0.9][dice % 3]);
    if (put && part !== 'climbair') await g.evaluate(q => { HO.put = q; }, [part, way4]);
    await g.evaluate(c => { HO.cost = c; HO.watch(); }, !!process.env.COST);
    const last = await a.evaluate(() => { const o = { b: HO.look(), head: HO.head(), wire: HO.wire }; __HK__.manual(true); o.at = HO.at; return o; });      // (stopped on the spot, so this is the last the others can know)
    out.wire = wireOf(last.wire); const L = last.b, was = { fight: L.fightA.st === 'fight' || L.fightB.st === 'fight', patch: L.patch.act === 'use', search: L.search.st === 'search', sleep: L.sleep.sleeping, hide: L.hide.hide, perch: L.perch.plat, treesleep: L.treesleep.plat && L.treesleep.sleeping, dead: !L.dead.alive };
    if (climb) was.climb = L.climb.climb; if (part === 'climbstart') for (const k of Object.keys(was)) if (!/climb|dead/.test(k)) delete was[k];
    if (newer) { delete was.search; delete was.sleep; was.patch = was.patch && L.patch.st === 'patch'; was.watch = L.search.st === 'watch'; } const not = Object.keys(was).filter(k => !was[k]); ok(!not.length, 'the scene stood when the host left: ' + Object.keys(was).join(', '), not.map(k => [k, L[k === 'fight' ? 'fightA' : k === 'watch' ? 'search' : k]]));
    const mid = seen.length, went = Date.now(); await a.context().close();
    const took = await g.waitForFunction(() => HO.took, null, { timeout: 25000 }).then(() => true, () => false); if (!ok(took, 'the page left behind takes over')) throw new Error('nobody took over');
    await g.evaluate(() => { HO.rec = true; HO.wire.length = 0; }); await wait(1000); const now = await g.evaluate(() => ({ mem: HO.memory(), head: HO.head(), then: HO.headThen, before: HO.before, near: HO.near, tried: HO.triedThen, host: HK.Net.isHost && HK.Match.isHost && HK.Net.hostUid === HK.Net.uid, took: HO.took, putAt: HO.putAt, beasts: HK.Match.animals.filter(q => !q.owned).length, first: HO.log[0] }));
    await wait(1000 * (+process.env.AFTER || (climb ? 14 : 26))); const end = await g.evaluate(() => ({ log: HO.log, wire: HO.wire, mem: HO.memory(), ghost: HO.ghost(), phase: HK.Match.phase, screen: HK.UI.screen || '' })), log = end.log, B = now.before, F = now.first.b, all = Object.keys(L), live = all.filter(n => L[n].alive);
    out.wire2 = wireOf(end.wire); out.last = L; out.before = B; out.log = log; out.errors = seen.slice();
    console.log('  taken over ' + ((now.took - went) / 1000).toFixed(1) + ' s after the host went; ' + log.length + ' looks at them since');
    if (now.putAt) last.at.climb = [now.putAt.x, now.putAt.z];
    if (now.near) { out.near = now.near; const q = now.near.at, z = last.at.climb; now.near.right = !!q && Math.hypot(q[0] - z[0], q[1] - z[1]) < 0.01; console.log(`  the climber: seen ${now.near.up} m up, ${now.near.to} m from the bark of the nearest tree, ${now.near.right ? 'the one it was on' : 'NOT the one it was on'}`); }
    // whole
    const errs = [...new Set(seen.slice(mid))], old = climb && errs.some(e => /perchY/.test(e) && /climbStep/.test(e)); out.old = old; ok(!seen.slice(0, mid).length, 'no page errors before', [...new Set(seen.slice(0, mid))].slice(0, 3)); ok(!errs.length, 'no page errors after', { times: seen.length - mid, first: errs.slice(0, 2) }, old && errs.every(e => /climbStep/.test(e)));
    ok(now.host, 'it is the host to itself as well'); ok(!now.mem.length && !end.mem.length, 'every bot is looked after here, with a whole memory', now.mem.concat(end.mem)); ok(!now.beasts && now.then.animals === last.head.animals && now.then.beasts === last.head.beasts, 'and every animal', [now.beasts, now.then, last.head]);
    const rate = (log[log.length - 1].steps - log[0].steps) / (log[log.length - 1].t - log[0].t); ok(rate > 30, 'the match runs on here (' + Math.round(rate) + ' steps a second)', undefined, old);
    ok(all.every(n => Math.abs(now.head.skill[n] - last.head.skill[n]) < 0.006), 'each as good as it was', [last.head.skill, now.head.skill]);
    // (a bot can change what it holds on its own once it thinks: held against the first moment)
    const arms = all.filter(n => L[n].item !== F[n].item || L[n].mask !== F[n].mask || L[n].arrows !== F[n].arrows); ok(!arms.length, 'with the same weapons and arrows', arms.map(n => [n, L[n].item, L[n].mask, L[n].arrows, F[n].item, F[n].mask, F[n].arrows]));
    // (far from people a bot is sent every 0.6 s: a climber is seen that much of the climb behind)
    const hurt = all.filter(n => B[n].alive !== F[n].alive || B[n].hp !== F[n].hp && !/fight/.test(n) || Math.abs(L[n].hp - B[n].hp) > (/fight/.test(n) ? 60 : 1.01)); ok(!hurt.length, 'health, and who is dead, unchanged by it', hurt.map(n => [n, L[n].hp, B[n].hp, F[n].hp]));
    const moved = all.filter(n => Math.hypot(L[n].x - F[n].x, L[n].z - F[n].z) > (/sleep|perch|dead|hide/.test(n) ? 0.6 : 4) || Math.abs(L[n].y - F[n].y) > (climb && n === 'climb' ? 2.5 : 1.2)).filter(n => !put || n !== 'climb'); ok(!moved.length, 'where they were', moved.map(n => [n, L[n], F[n]].map(q => q.x == null ? q : [q.x, q.y, q.z].map(v => +v.toFixed(1)))));
    ok(now.then.alive === last.head.alive - 1 && now.head.log === last.head.log && end.phase === 'play', 'one fewer in the match (the host), nobody dies twice', [last.head, now.then, now.head, end.phase], old && end.phase === 'menu');
    ok(!log.some(l => l.bad.length), 'no place or number goes wrong', log.filter(l => l.bad.length).slice(0, 2).map(l => [l.t, l.bad])); const odd = [...new Set(log.flatMap(l => live.map(n => l.b[n].st)))].filter(q => !KNOWN.includes(q) && !(out.next === 'n' && FRESH.includes(q))); ok(!odd.length, 'nothing in a state nobody knows', odd);
    // sensibly
    const till = t => log.filter(l => l.t <= t), far = (n, t) => Math.max(0, ...till(t).map(l => Math.hypot(l.b[n].x - F[n].x, l.b[n].z - F[n].z, l.b[n].y - F[n].y))), some = (n, t, f) => till(t).some(l => f(l.b[n])), story = n => { const o = []; for (const l of log) { const q = l.b[n], w = q.st + (q.tgt ? '>' + q.tgt : '') + '/' + q.act + (q.sleeping ? '/asleep' : '') + (q.climb ? '/climbing' : '') + (q.plat ? '/up' : ''); if (!o.length || o[o.length - 1][1] !== w) o.push([+l.t.toFixed(1), w]); } return o.slice(0, 12); };
    const up = live.filter(n => !/perch|treesleep/.test(n) && (n !== 'climb' || !climb)), still = up.filter(n => far(n, 10) < 1 && log.some(l => l.t > 9 && l.b[n].alive) && !log.filter(l => l.t >= 9 && l.t <= 10).every(l => /^(hide|patch|watch)$/.test(l.b[n].st)));      // (keeping still on purpose all through the tenth second)
    ok(still.length <= up.length * 0.1, 'nine in ten of those on the ground have moved within 10 s', still.map(n => [n, story(n)]), old);
    const long = live.filter(n => { let from = null; return log.some(l => { const q = l.b[n]; if (!q.alive || !FRESH.includes(q.st)) { from = null; return false; } if (!from || from.st !== q.st) from = { st: q.st, t: l.t }; return l.t - from.t > 12; }); }); ok(!long.length, 'nobody bandages or watches for more than 12 s on end', long.map(n => [n, story(n)]));
    if (newer) {
      const on = n => far(n, 10) >= 1 || some(n, 10, q => /^(fight|flee|hide|patch|watch)$/.test(q.st)); ok(some('patch', 1, q => q.act !== 'use') && on('patch'), 'the one bandaging in sight of a foe is out of it and about something', story('patch')); ok(!some('patch', 2, q => q.hp > B.patch.hp + 5), 'and is not healed for nothing', [B.patch.hp, F.patch.hp]);
      ok(on('search'), 'the one watching a fight goes about something', story('search')); ok(['fightA', 'fightB'].some(n => some(n, 5, q => /fight|flee/.test(q.st) && q.tgt)), 'and the two it watched still mind each other', [story('fightA'), story('fightB')]);
    } else if (climb) {
      // (the first two seconds, from the moment before: what a sprint covers in the steps played since the last look, a tenth over, and half a
      // metre. The climber at the first look, which is when it is put on a trunk: a metre, or 1.8 m
      // between the elder oak's branches and its trunk (the director's limit, December 2026); a first look that came too late can't tell)
      // (what it has lost half a second after this look, too: seen just off the ground it may still be falling)
      const drop = l => B.climb.hp - Math.min(...log.filter(q => q.t >= l.t && q.t < l.t + 0.6).map(q => q.b.climb.hp));
      const jump = [], most = { climber: 0, others: 0 }; for (const n of live) { let w = { t: 0, q: B[n], k: now.tried }; for (const l of log) { if (l.t > 2) break; const q = l.b[n], d = Math.hypot(q.x - w.q.x, q.z - w.q.z), z = n === 'climb' ? 'climber' : 'others'; if (!w.t) most[z] = Math.max(most[z], +d.toFixed(2)); if (d > (n === 'climb' && !w.t ? (part === 'climbelder' ? 1.8 : 1) : 0.5 + 1.1 * 6.7 * (l.tried - w.k) / 60)) jump.push([n, +l.t.toFixed(2), +d.toFixed(2)]); w = { t: l.t, q, k: l.tried }; } } const late = log[0].tried - now.tried; out.most = most; console.log(`  furthest sideways at the first look, ${late} steps after it: the climber ${most.climber} m, anyone else ${most.others} m`); if (late > 12 && !jump.length) { unsure++; console.log(`  NOT JUDGED: nobody jumps sideways as they are taken over (first look ${late} steps after it)`); } else ok(!jump.length, 'nobody jumps sideways as they are taken over', jump);
      if (put && part !== 'climbair') {
        // (falling: down within three seconds and never back on a trunk before that. The other two: never off their feet, and nothing lost by it)
        const C = l => l.b.climb, low = log.find(l => C(l).up < 0.6), to = low ? log.filter(l => l.t <= low.t) : log, held = to.filter(l => C(l).climb || C(l).plat).length / to.length, lost = low ? drop(low) : B.climb.hp - C(log[log.length - 1]).hp, f = out.fell = { from: +B.climb.up.toFixed(1), down: low ? +low.t.toFixed(1) : null, held: +held.toFixed(2), lost: +lost.toFixed(1), alive: C(log[log.length - 1]).alive };
        console.log(`  way ${way4 + 1}: ${f.from} m up, ${low ? `on the ground after ${f.down} s` : 'not down again'}, on a trunk or branch in ${Math.round(held * 100)}% of the looks till then, ${f.lost} health lost`);
        if (only) console.log(`  measured, not judged: ${f.held > 0.8 ? 'does not fall' : 'FALLS'}, ${f.alive ? 'alive' : 'dead'} at the end, the match ran on at ${Math.round(rate)} steps a second; ` + JSON.stringify(story('climb').slice(0, 6)));
        else if (part === 'climbfall') ok(low && low.t < 3 && !to.some(l => C(l).climb), 'the one falling goes on falling, to the ground', story('climb'), old);
        else ok(f.alive && held > 0.8 && lost <= 1, 'the one up there does not drop, and loses nothing by it', [f, story('climb')], old);
      }
      if (part === 'climbair') {
        const way = [0.1, 0.5, 0.9][dice % 3], low = log.find(l => l.b.climb.up < 0.6), to = low ? log.filter(l => l.t <= low.t) : log, held = to.filter(l => l.b.climb.climb || l.b.climb.plat).length, f = out.fell = { way, from: +B.climb.up.toFixed(2), down: low ? +low.t.toFixed(1) : null, fell: !!low && held < to.length / 2, lost: +(low ? drop(low) : B.climb.hp - log[log.length - 1].b.climb.hp).toFixed(1), alive: log[log.length - 1].b.climb.alive };
        console.log(`  ${way * 100}% of the way from branch to trunk, ${f.from} m up: ` + (old ? 'stuck there, as the match has stopped' : !low ? 'did not come down' : `${f.fell ? 'FELL' : 'climbed down'}, on the ground after ${f.down} s, ${f.lost} health lost`));
      }
      if (part !== 'climbfall' && !only) { const d = log.find(l => l.b.climb.plat || !l.b.climb.climb && l.b.climb.up < 0.6); ok(d && d.b.climb.alive && drop(d) <= 1, 'the climber gets up into the branches or back to the ground, unhurt', story('climb'), old); }
      ok(end.ghost, 'the stand-in for a climb seen from afar is left as it was');
    } else {
      ok(['fightA', 'fightB'].some(n => some(n, 5, q => /fight|flee/.test(q.st) && q.tgt)), 'the two fighting still mind each other within 5 s', [story('fightA'), story('fightB')]);
      ok(some('patch', 1, q => q.act !== 'use') && far('patch', 10) >= 1 && !log.some(l => l.b.patch.hp > 100), 'the one bandaging is not stuck in it', story('patch'));
      ok(!some('patch', 2, q => q.hp > B.patch.hp + 5), 'and is not healed for nothing', [B.patch.hp, F.patch.hp]);
      ok(far('search', 10) >= 1, 'the one searching goes on somewhere', story('search')); ok(some('sleep', 3, q => !q.sleeping) && far('sleep', 10) >= 1, 'the sleeper wakes and gets going', story('sleep'));
      ok(some('hide', 15, q => q.st === 'hide') || far('hide', 15) >= 1, 'the one in the bush stays hidden on purpose or leaves', story('hide'));
      // (they climb down when nothing waits below, six seconds after they were taken over: ai.js, the perch)
      for (const n of ['perch', 'treesleep']) { ok(B[n].up > 2 && F[n].up > 2 && !till(3).some(l => l.b[n].up < 2), 'the one ' + (n === 'perch' ? 'up a tree' : 'asleep up a tree') + ' does not drop out of it', story(n)); const d = log.find(q => q.t > 1 && q.b[n].up < 0.6 || !q.b[n].alive), l = (d || log[log.length - 1]).b[n], slept = n === 'treesleep' && l.sleeping; ok(l.alive && l.hp >= B[n].hp - 1 && (slept || d && log.some(q => q.t <= d.t && q.b[n].climb)), 'and then ' + (n === 'perch' ? 'climbs down whole' : 'climbs down whole, or sleeps on'), [l, story(n)]); }
      ok(log.every(l => !l.b.dead.alive && Math.hypot(l.b.dead.x - F.dead.x, l.b.dead.z - F.dead.z) < 0.5), 'the dead one stays where it fell');
    }
    const d = DB.tree.rooms && DB.tree.rooms['hk-hnd1'], np = d && d.players && d.players.ub && d.players.ub.np; ok(np && Object.keys(np).filter(k => /^bot/.test(k)).length === 10, 'and all ten are sent to whoever is left in the room', np && Object.keys(np), old);
    const plain = w => Object.keys(w.fields).filter(q => !/^(ev|ms):|^np\/[wbdh]#/.test(q)), extra = plain(out.wire2).filter(q => !plain(out.wire).includes(q)); ok(!extra.length && (old || out.wire2.n > 0), 'and nothing is sent that the first host did not send', extra, old);
  } catch (e) { ok(false, label + ' stopped', String(e.stack || e).slice(0, 500)); if (seen.length) console.log('  errors so far: ' + JSON.stringify([...new Set(seen)].slice(0, 3))); }
  for (const p of [a, g]) await p.context().close().catch(() => {});
  return out;
}

/* ---- where a bot looks, on the page that does not run it ---- */
async function heads(a, g, out, seen) {
  const n = +process.env.ROUNDS || 24, all = []; await a.evaluate(() => HO.hold());
  for (let i = 0; i < n; i++) { const pairs = await a.evaluate(k => HO.pairs(k), i); await g.evaluate(() => { for (const b of HK.Match.animals) { b.alive = false; b.hidden = true; } }); await wait(2600); all.push(...await g.evaluate(p => HO.heads(p), pairs)); }
  out.heads = all; ok(!seen.length, 'no page errors', [...new Set(seen)].slice(0, 3));
  for (const [how, said, most] of [['bush', 'someone hidden in a bush', 1], ['rock', 'someone behind a rock', 1], ['plain', 'someone in plain view', 0]]) {
    const l = all.filter(q => q.how === how), fair = l.filter(q => q.fair), k = fair.length; if (k < Math.min(40, Math.floor(n * 5 / 3)) * 0.75) { unsure++; console.log(`  NOT JUDGED: ${said}: only ${k} fair scenes of ${l.length} staged ` + JSON.stringify(l.slice(0, 3))); continue; }
    for (const [w, what] of [['head', 'its head turns to '], ['guard', 'its guard goes up at ']]) { const c = fair.filter(q => q[w]).length, line = `${what}${said} 6 m off in ${c} of ${k}`; if (out.next === 'o') console.log('  measured only (an old page watches): ' + line); else ok(most ? c <= k * 0.05 : c >= k * 0.8, line + (most ? ' (at most 5%)' : ' (at least 80%)')); }
  }
}

/* ---- what was sent ---- */
// the shape: which fields each write has, how many numbers a bot's string has and what kind each one is; the size: how long
// the strings are and how much is sent a second for each bot
function wireOf(w) {
  const o = { fields: {}, ms: {}, bot: {}, beast: {}, n: 0, len: 0, max: 0, secs: 0, bad: [] }; if (!w || w.length < 2) return o; o.secs = (w[w.length - 1][0] - w[0][0]) / 1000;
  for (const [, ops] of w) for (const [p, v] of ops) {
    const m = /^players\/[^/]+\/(.+)$/.exec(p) || /^[^/]+\/(.+)$/.exec(p), k = m ? m[1] : p, bot = /^np\/bot\d+$/.test(k); if (v === null) continue;
    const kind = q => typeof q === 'object' ? (Array.isArray(q) ? 'list' : 'object') : typeof q; o.fields[k.replace(/\d+$/, '#') + ':' + kind(v)] = 1; if (k === 'ms') for (const q of Object.keys(v)) o.ms[q + ':' + kind(v[q])] = 1;
    if (!/^np\//.test(k)) continue; const f = String(v).split(','); (bot ? o.bot : o.beast)[f.length] = 1; if (!f.every(q => q !== '' && isFinite(+q))) o.bad.push(v);
    if (bot) { o.n++; o.len += v.length; o.max = Math.max(o.max, v.length); f.forEach((q, i) => { const d = (q.split('.')[1] || '').length; o.dec = o.dec || []; o.dec[i] = Math.max(o.dec[i] || 0, d); }); }
  }
  return o;
}
function wires(outs) {
  const by = { o: [], n: [] }; for (const r of outs) { if (r.wire && r.wire.n) by[r.host].push(r.wire); if (r.wire2 && r.wire2.n) by[r.next].push(r.wire2); }
  // (an old page has hosted the scene as staged, and so has a new one: like with like, the ten bots in the same place)
  const both = p => ['o', 'n'].every(k => outs.some(r => r.host === k && r.part === p && r.wire && r.wire.n)), as = k => outs.filter(r => r.host === k && both(r.part) && r.wire && r.wire.n).map(r => r.wire), sum = l => ({ each: l.reduce((a, w) => a + w.len, 0) / l.reduce((a, w) => a + w.n, 0), rate: l.reduce((a, w) => a + w.n, 0) / l.reduce((a, w) => a + w.secs, 0) / 10, max: Math.max(...l.map(w => w.max)) });
  const say = l => { const s = sum(l); return s.each.toFixed(1) + ' characters each, ' + s.max + ' at most, ' + s.rate.toFixed(1) + ' a second for each bot'; }, keys = (l, k) => [...new Set(l.flatMap(w => Object.keys(w[k])))].sort().join(' ');
  console.log('what is sent for the bots'); for (const k of ['o', 'n']) if (by[k].length) { const l = by[k]; console.log('  ' + (k === 'o' ? 'old' : 'new') + ' pages: ' + say(l) + '; ' + keys(l, 'bot') + ' numbers');
    ok(keys(l, 'bot') === '22' && (keys(l, 'beast') || '7') === '7' && !l.some(w => w.bad.length), 'every string has its 22 numbers (7 for an animal)', [keys(l, 'bot'), keys(l, 'beast'), l.flatMap(w => w.bad).slice(0, 2)]); }
  if (!as('o').length || !as('n').length) { console.log('  old and new not held against each other: that takes one of each hosting (oldnew,newold)'); return; }
  // (ev comes and goes with what happens; the rest is there every time)
  const plain = l => keys(l, 'fields').split(' ').filter(q => !/^ev:|^az|^np\/[wbdh]#/.test(q)).join(' '), O = sum(as('o')), Q = sum(as('n')), dec = l => l.reduce((a, w) => w.dec.map((d, i) => Math.max(d, a[i] || 0)), []).join('');
  ok(plain(as('o')) === plain(as('n')), 'the same fields, old and new', [plain(as('o')), plain(as('n'))]); const m = l => keys(l, 'ms').split(' ').filter(q => !/^(az|hu):/.test(q)).join(' '); ok(m(as('o')) === m(as('n')), 'the same match state', [m(as('o')), m(as('n'))]);
  const most = [3, 0, 2, 3, 2, 2]; ok([by.o, by.n].every(l => dec(l).split('').every((d, i) => +d <= (i === 1 ? 2 : most[i] || 0) || i === 0 && +d === 0)), 'numbers as finely cut as they should be', [dec(by.o), dec(by.n)]);
  ok(Math.abs(Q.each / O.each - 1) < 0.1 && Q.max <= O.max * 1.1 + 2, 'the strings are as long, within a tenth', [O, Q]); ok(Q.rate < O.rate * 1.25, 'and no more than a quarter more of them', [O.rate, Q.rate]);
}

const hasFresh = side => { const f = fs.readFileSync(path.join(side.root, G, 'js/ai.js'), 'utf8'); return /['"]patch['"]/.test(f) && /['"]watch['"]/.test(f); };
const sum = root => require('crypto').createHash('md5').update(fs.readFileSync(path.join(root, G, 'js/net.js'))).digest('hex');
(async () => {
  const o = await serve(OLD), n = await serve(NEW), t0 = Date.now(), outs = [];
  console.log('old: ' + OLD + '\nnew: ' + NEW + (OLD === NEW ? '  (the same copy)' : '') + '\nnet.js (md5): old ' + sum(OLD) + ', new ' + sum(NEW));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--enable-webgl', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
  try { for (const w of which) for (const p of parts) if (p === 'patchwatch' && !hasFresh(PAIRS[w][0] === 'o' ? o : n)) console.log(`${w} patchwatch LEFT OUT: the page that would host has no 'patch' and 'watch' (${PAIRS[w][0] === 'o' ? OLD : NEW})`); else for (let k = 0; k < TIMES; k++) { try { outs.push(await run(b, { o, n }, w, p, k)); } catch (e) { ok(false, w + ' ' + p + ' did not open', String(e.stack || e).slice(0, 500)); } console.log(`${w} ${p} done, ${Math.round((Date.now() - t0) / 1000)} s`); } wires(outs); }
  finally { await b.close(); o.s.close(); n.s.close(); if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(outs)); }
  console.log(`${good} passed, ${bad} failed` + (unsure ? `, ${unsure} not judged` : '') + (known ? `, and ${known} more for the known old fault with a climber (in ${outs.filter(r => r.old).length} of ${outs.filter(r => /^climb/.test(r.part)).length} runs with one)` : '')); { const q = outs.map(r => r.near).filter(Boolean); if (q.length) console.log(`climbers when taken over: at most ${Math.max(...q.map(r => r.to))} m from the bark, the right tree nearest in ${q.filter(r => r.right).length} of ${q.length}`); } process.exit(bad || known || unsure ? 1 : 0);
})();
