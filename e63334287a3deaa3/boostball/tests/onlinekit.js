/* What the online tests share: real pages in one room on fakenet.js, each driven by the game's own bot brain (so goals,
   saves, bumps and demolitions really happen), each writing down every frame it draws, and the sums that compare them:
   who runs the ball, how far a car or the ball on one screen is from its owner's screen, jumps in a single frame. */
'use strict';
const L = require('./lib.js'), fakenet = require('./fakenet.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* global window, document, __bb, __real, performance */
// Runs in the page once the game is up: the recorder, the driver, and stand-ins that count what stats.js and elo.js are told.
function pageKit() {
  const b = __bb; b.noRender = true; const K = window.__kit = { s: [], on: false, slow: 0, drive: false }; const r2 = (v) => Math.round(v * 100) / 100;
  const look = () => {
    const R = b.R, now = b.nowMs(), o = b.ballVisOff, p = b.ball.pos, v = b.ball.vel;
    return { t: __real(), n: Math.round(now), w: b.owner, lt: b.lastTouchBt, ph: R ? b.phaseOf(now) : 'none', st: b.state, r: R ? [R.id, R.g, R.sb, R.so, R.ko, R.rem, R.fin] : null, h: b.ballHidden ? 1 : 0, b: [r2(p.x + o.x), r2(p.y + o.y), r2(p.z + o.z)], bv: [r2(v.x), r2(v.y), r2(v.z)], c: b.cars.map((c) => [c.id, r2(c.pos.x), r2(c.pos.y), r2(c.pos.z), c.remote ? 1 : 0, c.demo > 0 ? 1 : 0, c.placed ? 1 : 0, c.team, c.isBot ? 1 : 0, c.name]) };
  };
  K.look = look; const f = () => { if (K.on) K.s.push(look()); requestAnimationFrame(f); }; requestAnimationFrame(f);
  b.testInput = (inp, now, me) => { if (K.fn) return K.fn(inp, now, me); if (!K.drive) return Object.assign(inp, b.newInput()); me.diff = K.diff || 'normal'; if (b.takeLook && !b.cars.some((c) => c.isBot && !c.remote) && (K.n = (K.n | 0) + 1) % 2) b.takeLook(now); b.botThink(me, 1 / 60, now, b.R ? b.phaseOf(now) : 'play'); };
}
const stubs = () => { window.__stats = []; window.__elo = []; window.BackRoomStats = { add: (k, n) => window.__stats.push([k, n]), max() { } }; window.BackRoomElo = { report: (o) => { window.__elo.push(o); return Promise.resolve(null); }, ranked: () => true }; window.__rp = 1; window.BackRoomRanked = { pref: () => true, match() { } }; };

// A room: net (fakenet), the site under test, and pages by name.
async function lab(o) {
  o = o || {}; const net = await fakenet(o.net), site = await L.start(o.root), old = o.old ? await L.start(o.old) : null, pages = {}, order = [];
  const T = {
    net, site, pages, room: o.room || 'test1',
    async open(uid, q) {
      q = q || {}; order.push(uid); const at = { attach: async (p, u) => { await net.attach(p, u, { line: q.line, skew: q.skew }); await p.addInitScript(stubs); } };
      const p = await (q.old ? old : site).open({ size: q.size || 'short', net: at, uid, store: Object.assign({ size: String(q.sz || 2), bots: q.bots === false ? '0' : '1', name: uid }, q.store) });
      await p.evaluate(pageKit); p.uid = uid; pages[uid] = p; for (const k of order) if (pages[k]) { const x = pages[k]; delete pages[k]; pages[k] = x; } return p;   // (kept in the order they were asked for)
    },
    // press Play in room (or Find match); resolves once the arena is up, or with the menu's message
    async join(p, code) {
      await p.evaluate((c) => { if (c) document.getElementById('room').value = c; document.getElementById(c ? 'joinRoom' : 'quick').click(); }, code === undefined ? T.room : code);
      return p.waitForFunction(() => __bb.mode === 'online' && __bb.state !== 'menu' && __bb.R ? 'in' : document.getElementById('netMsg').classList.contains('err') && document.getElementById('netMsg').textContent, null, { timeout: 45000, polling: 50 }).then((h) => h.jsonValue(), () => 'stuck');
    },
    round: (code) => net.get('rooms/bb-' + (code || T.room) + '/round'),
    setRound: (o, code) => net.patch('rooms/bb-' + (code || T.room) + '/round', o),
    all: (f, a) => Promise.all(Object.values(pages).map((p) => p.evaluate(f, a))),
    rec: (on) => T.all((v) => { __kit.on = v; if (v) __kit.s = []; }, on),
    drive: (on, d) => T.all(([v, d]) => { __kit.drive = v; __kit.diff = d; }, [on, d]),
    async take() { const out = {}; for (const [k, p] of Object.entries(pages)) out[k] = await p.evaluate(() => { __kit.on = false; return __kit.s; }); return out; },
    errs: () => Object.entries(pages).flatMap(([k, p]) => p.errs.map((e) => k + ': ' + e)),
    async gone(p, how) { delete pages[p.uid]; await net[how || 'close'](p); },
    async stop() { await site.stop(); if (old) await old.stop(); net.stop(); }
  };
  return T;
}
const until = (p, f, ms, a) => p.waitForFunction(f, a, { timeout: ms || 10000, polling: 50 }).then(() => true, () => false);

// ---------------- sums over the recordings ----------------
const pct = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * q))] * 100) / 100; };
const sum = (a) => ({ med: pct(a, .5), p95: pct(a, .95), max: pct(a, 1), n: a.length });
const at = (s, t) => { let lo = 0, hi = s.length - 1; if (hi < 0 || t < s[0].t || t > s[hi].t) return null; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m].t <= t) lo = m; else hi = m; } return [s[lo], s[hi], s[hi].t > s[lo].t ? (t - s[lo].t) / (s[hi].t - s[lo].t) : 0]; };
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const posAt = (s, t, f) => { const m = at(s, t); if (!m) return null; const a = f(m[0]), b = f(m[1]); if (!a || !b) return null; return dist(a, b) > 6 ? b : mix(a, b, m[2]); };
function study(rec) {
  const ids = Object.keys(rec), t0 = Math.max(...ids.map((k) => rec[k][0].t)), t1 = Math.min(...ids.map((k) => rec[k][rec[k].length - 1].t)), out = { sec: Math.round((t1 - t0) / 100) / 10 };
  out.fps = ids.map((k) => Math.round(rec[k].length / ((rec[k][rec[k].length - 1].t - rec[k][0].t) / 1000)));
  const S = (k, t) => { const m = at(rec[k], t); return m && m[0]; }, car = (f, id) => { const c = f.c.find((x) => x[0] === id); return c && [c[1], c[2], c[3]]; };
  // owners, agreement on the round, bots: every 50 ms
  let none = 0, two = 0, runNone = 0, runTwo = 0, mostNone = 0, mostTwo = 0, off = 0, mostOff = 0, ph = 0, mostPh = 0, play = 0, hid = {}, hidRun = {}, dup = 0, frozen = {}; const carE = [], botE = [], ballE = [];
  for (let t = t0; t < t1; t += 50) {
    const fs = ids.map((k) => S(k, t)); if (fs.some((f) => !f || !f.r)) continue;
    const mine = ids.filter((k, i) => fs[i].w === k), playing = fs.every((f) => f.ph === 'play');
    if (playing) { play += 50; if (!mine.length) { none += 50; runNone += 50; mostNone = Math.max(mostNone, runNone); } else runNone = 0; if (mine.length > 1) { two += 50; runTwo += 50; mostTwo = Math.max(mostTwo, runTwo); } else runTwo = 0; }
    const same = fs.every((f) => f.r.slice(0, 4).join() === fs[0].r.slice(0, 4).join()); if (same) off = 0; else { off += 50; mostOff = Math.max(mostOff, off); }
    if (fs.every((f) => f.ph === fs[0].ph)) ph = 0; else { ph += 50; mostPh = Math.max(mostPh, ph); }
    ids.forEach((k, i) => { if (fs[i].ph === 'play' && fs[i].h) { hidRun[k] = (hidRun[k] || 0) + 50; hid[k] = Math.max(hid[k] || 0, hidRun[k]); } else hidRun[k] = 0; const n = fs[i].c.map((c) => c[0]); if (new Set(n).size !== n.length) dup++; });
    if (!playing) continue;
    // the ball against the screen of whoever runs it (the newest touch, if two think they do)
    if (mine.length && fs.every((f) => !f.h)) { const o = mine.sort((a, b) => S(b, t).lt - S(a, t).lt)[0], truth = posAt(rec[o], t, (f) => f.b); for (const k of ids) if (k !== o) { const p = posAt(rec[k], t, (f) => f.b); if (p && truth) ballE.push(dist(p, truth)); } }
    // every car against its own screen
    for (const o of ids) { const f = S(o, t); for (const c of f.c) { if (c[4] || c[5] || !c[6]) continue; const truth = posAt(rec[o], t, (x) => car(x, c[0])); for (const k of ids) { if (k === o) continue; const g = S(k, t).c.find((x) => x[0] === c[0]); if (!g || !g[4] || g[5]) continue; const p = posAt(rec[k], t, (x) => car(x, c[0])); if (p && truth) (c[8] ? botE : carE).push(dist(p, truth)); } } }
  }
  // the biggest move in one frame that no speed explains, outside kickoffs, goals, respawns and demolitions (over 1 unit, which counts a fast glide too; big: over 4, a jump)
  const jb = [], jc = [];
  for (const k of ids) { const s = rec[k]; for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i], dt = Math.min(.1, (b.t - a.t) / 1000); if (a.ph !== 'play' || b.ph !== 'play' || !a.r || !b.r || a.r[1] !== b.r[1]) continue; if (!a.h && !b.h) { const j = dist(a.b, b.b) - Math.hypot(...a.bv) * dt - 1; if (j > 0) jb.push(j + 1); } for (const c of b.c) { if (!c[4]) continue; const w = a.c.find((x) => x[0] === c[0]); if (!w || w[5] || c[5]) continue; const j = dist([w[1], w[2], w[3]], [c[1], c[2], c[3]]) - 78 * dt; if (j > 0) jc.push([Math.round(j * 10) / 10, k, c[0], b.t]); } } }
  Object.assign(out, { playSec: play / 1000, nobody: [Math.round(none / play * 1000) / 10 + '%', mostNone], twoOwners: [Math.round(two / play * 1000) / 10 + '%', mostTwo], scoreApart: mostOff, phaseApart: mostPh, ballGone: hid, doubled: dup, ball: sum(ballE), cars: sum(carE), bots: sum(botE), ballJump: Object.assign(sum(jb), { big: jb.filter((j) => j > 4).length }), carJump: { n: jc.length, big: jc.filter((j) => j[0] > 4).length, max: jc.length ? Math.max(...jc.map((j) => j[0])) : 0 } });
  // a kickoff: every car's own screen when the clock starts
  out.kick = []; const kos = new Set(ids.flatMap((k) => rec[k].filter((f) => f.r && f.ph === 'countdown').map((f) => f.r[4])));
  for (const ko of kos) { const spots = []; for (const k of ids) { const s = rec[k], i = s.findIndex((f) => f.r && f.r[4] === ko && f.ph === 'play'); if (i < 1) continue; const f = s[i - 1]; for (const c of f.c) if (!c[4]) spots.push([c[0], c[1], c[3], c[7], f.t]); } let near = 99, who = ''; for (let i = 0; i < spots.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(spots[i][1] - spots[j][1], spots[i][2] - spots[j][2]); if (d < near) { near = Math.round(d * 10) / 10; who = spots[i][0] + '+' + spots[j][0]; } } const ts = [...new Set(spots.map((s) => s[4]))]; out.kick.push({ n: spots.length, near, who, start: Math.max(...ts) - Math.min(...ts) }); }
  return out;
}
module.exports = Object.assign({ lab, study, until, sleep, fakenet }, L);
