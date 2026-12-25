/*
 * Longspur: finding the way. People here used to walk in a straight line at where they wanted to be, and stop at the
 * first wall. Now they walk round buildings, fences, rocks and trunks, and step aside for each other.
 *
 *   LS.paths.go(a, x, z, v, stop)   sets off (or keeps going) to (x, z) at v m/s; true once there, or as near as it can get
 *   LS.paths.heading(a, x, z)       the way to face to ride there (horses keep off the porches)
 *   LS.paths.look(x0, z0, x1, z1)   somebody will be walking here: work it out in good time
 *   LS.paths.stale(x, z)            something solid has moved here: work this square out again
 *   LS.paths.ready                  a promise: true once the tool is in, false if it could not be fetched
 *
 * The map of where you can walk is made by Recast (Engine.pathWorld in /lib/engine/engine.js) in squares of 36 m, only
 * where somebody is walking, one at a time (round a gang's posts, before the shooting starts). It is fetched while the game loads but never waited for: until it is here,
 * or if it never comes (school Wi-Fi), everyone walks straight at things as before.
 */
(function () {
'use strict';
const LS = window.LS, { clamp, wrap, land, col, folk } = LS, TU = LS.TUNING, PI = Math.PI;
const TILE = 36, FAR = 60 /* m looked ahead at once */, KEEP = 280 /* squares kept */;
let world = null, early = false, queue = [], used = new Map(), beat = 0, ask = null;
const NEAR = [];

// ---------- what the ground is like, for Recast ----------
function ground(x0, z0, x1, z1) { // the land every 2 m, less deep water, and the porches and bridges you can stand on
  const n = Math.ceil((x1 - x0) / 2), m = Math.ceil((z1 - z0) / 2), P = [], I = [], sx = (x1 - x0) / n, sz = (z1 - z0) / m;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = x0 + i * sx, z = z0 + j * sz; P.push(x, land.h(x, z), z); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * sx, z = z0 + (j + 0.5) * sz; if (land.depth(x, z) > 1 || Math.abs(x) > 1930 || Math.abs(z) > 1930) continue; const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const open = I.length / 3; for (const c of col.near(x0, z0, x1, z1, NEAR)) { if (c.t !== 2) continue; const k = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(c.x + u * c.hx * c.c - v * c.hz * c.s, c.y, c.z + u * c.hx * c.s + v * c.hz * c.c); I.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  return [P, I, open];
}
const solids = (x0, z0, x1, z1) => col.near(x0, z0, x1, z1, NEAR).filter((c) => c.t !== 2);

// ---------- the squares ----------
const key = (i, j) => i + ',' + j;
function ask4(i, j, slow) { const k = key(i, j), q = queue.find((o) => o.k === k); if (q) q.slow = q.slow && slow; else queue.push({ i, j, k, slow }); }
function want(x0, z0, x1, z1, slow) { // asks for every square a box touches; true if all are here. slow: no hurry
  const [i0, j0] = world.at(Math.min(x0, x1), Math.min(z0, z1)), [i1, j1] = world.at(Math.max(x0, x1), Math.max(z0, z1)); let all = true;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = key(i, j); used.set(k, beat); if (world.has(i, j)) continue; all = false; ask4(i, j, !!slow); }
  return all;
}
function make(q) {
  try { if (!world.build(q.i, q.j)) console.warn('Longspur paths: square ' + q.k + ' could not be made'); } catch (e) { console.error(e); world = null; queue.length = 0; return; }
  if (world.count > KEEP) { let old = null, t = Infinity; for (const [k, b] of used) if (b < t && k !== q.k) { t = b; old = k; } if (old) { used.delete(old); world.drop(...old.split(',').map(Number)); } }
}

// ---------- the way there ----------
const A0 = { x: 0, y: 0, z: 0 }, B0 = { x: 0, y: 0, z: 0 };
function next() { const i = queue.findIndex((q) => !q.slow); return i > 0 ? queue.splice(i, 1)[0] : queue.shift(); }
function plan(a, x, z, ride) { // a.way: { x, z (where it was asked to go), pts, i, t (when) } or null to go straight
  const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), k = d > FAR ? FAR / d : 1, gx = a.x + dx * k, gz = a.z + dz * k, m = 10;
  if (!want(Math.min(a.x, gx) - m, Math.min(a.z, gz) - m, Math.max(a.x, gx) + m, Math.max(a.z, gz) + m)) return null;
  A0.x = a.x; A0.y = a.y; A0.z = a.z; B0.x = gx; B0.z = gz; B0.y = col.ground(gx, gz, land.h(gx, gz) + 0.6);
  const pts = world.path(A0, B0, ride); return pts && { x, z, pts, i: pts.length > 1 ? 1 : 0, t: LS.time.t, part: k < 1 };
}
function corner(a, x, z, ride) { // the next place to head for; null: straight there; undefined: this is as near as it gets
  let w = a.way; const now = LS.time.t;
  if (!w || Math.hypot(w.x - x, w.z - z) > 0.7 || now - w.t > (w.none ? 0.4 : ride ? 1.5 : 4)) { const o = w; w = plan(a, x, z, ride) || { x, z, none: true, t: now }; w.lx = o ? o.lx : a.x; w.lz = o ? o.lz : a.z; w.lt = o ? o.lt : now; a.way = w; }
  if (w.none) return null;
  while (w.i < w.pts.length) { const p = w.pts[w.i], last = w.i === w.pts.length - 1; if (Math.hypot(p.x - a.x, p.z - a.z) > (ride ? 3 : last ? 0.5 : 0.4)) { const b = ride && !last && w.i > 0 ? w.pts[w.i - 1] : null; if (!b || (p.x - a.x) * (p.x - b.x) + (p.z - a.z) * (p.z - b.z) > 0) return p; } w.i++; }      // (a horse can't turn on a corner: near it, or past it, will do)
  if (w.part) { w.t = -1e9; return null; }
  return undefined;
}
// people in the way: turn a little to pass them, everyone to the same side when they meet head on
function pass(a, ang, v) {
  let turn = 0; const s = Math.sin(ang), c = Math.cos(ang), look = 1.1 + v * 0.55;
  for (let li = 0; li < 2; li++) { const L = li ? folk.mounts : folk.list; for (let i = 0; i < L.length; i++) { const o = L[i]; if (o === a || o.dead || o.hidden || o.mount || o === a.mount) continue; const dx = o.x - a.x, dz = o.z - a.z; if (dx > look || dx < -look || dz > look || dz < -look) continue;
      const ahead = dx * s + dz * c, side = dx * c - dz * s, r = li ? 1.25 : 0.8; if (ahead < 0.05 || ahead > look || side > r || side < -r) continue; const k = (1 - ahead / look) * (1 - Math.abs(side) / r * 0.5) * 1.5; turn += Math.abs(side) < 0.12 ? -k : side > 0 ? -k : k; } }
  return ang + clamp(turn, -1.25, 1.25);
}

// caught on something: turn aside for `long` seconds, one way and then the other, and look again. Returns the turn, or 0
function caught(a, every, least, long) {
  const w = a.way, now = LS.time.t; if (now - w.lt > every) { const m = Math.hypot(a.x - w.lx, a.z - w.lz), fresh = now - w.lt < every * 2; w.lx = a.x; w.lz = a.z; w.lt = now; if (fresh && m < least && !(a.stun > 0)) { a.dodge = now + long; a.dodgeTo = a.dodgeTo > 0 ? -1.3 : 1.3; w.t = -1e9; } }
  return a.dodge > now ? a.dodgeTo : 0;
}

const paths = LS.paths = {
  get on() { return !!world; },
  go(a, x, z, v, stop) {
    const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d < (stop || 0.6)) { a.mvx = a.mvz = 0; a.way = null; return true; }
    let ang = Math.atan2(dx, dz);
    if (world) {
      const p = corner(a, x, z); if (p === undefined) { a.mvx = a.mvz = 0; return true; } if (p) ang = Math.atan2(p.x - a.x, p.z - a.z);
      const off = caught(a, 0.7, v * 0.12, 0.45); ang = off ? ang + off : pass(a, ang, v);
    }
    a.mvx = Math.sin(ang) * v; a.mvz = Math.cos(ang) * v; return false;
  },
  heading(a, x, z) { const ang = Math.atan2(x - a.x, z - a.z); if (!world) return ang; const p = corner(a, x, z, true); return (p ? Math.atan2(p.x - a.x, p.z - a.z) : ang) + caught(a, 1.2, 0.8, 1); },
  stale(x, z) { if (!world) return; const [i0, j0] = world.at(x - 1.5, z - 1.5), [i1, j1] = world.at(x + 1.5, z + 1.5); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (world.has(i, j)) ask4(i, j, true); },
  look(x0, z0, x1, z1) { if (world) want(x0, z0, x1, z1, true); },
  test: { get world() { return world; }, get queue() { return queue.length; }, one() { make(next()); }, all() { while (world && queue.length) make(next()); } }
};

LS.system({ name: 'paths', order: 39,
  init() {
    ask = window.Engine ? Engine.load('recast') : Promise.reject(new Error('no engine.js'));
    paths.ready = ask.then(({ Recast }) => { world = Engine.pathWorld(Recast, { origin: { x: -2064, y: 0, z: -2064 }, tile: TILE, squares: KEEP + 8, cell: 0.3, radius: TU.player.radius + 0.06, height: 1.7, climb: 0.5, slope: 41, ground, solids }); return true; })
      .catch((e) => { console.warn('Longspur: no path finding (' + e.message + '); people walk straight at things'); return false; });
  },
  reset() { for (const a of folk.list) a.way = null; },
  frame() { // the town is worked out while the title is up, so nobody waits for it later
    if (!world || LS.state !== 'title') return; if (!early) { early = true; want(-150, -70, 150, 70); } if (queue.length) make(next()); },
  step() { beat++; if (world && queue.length && beat % 5 === 0 && (beat % 15 === 0 || queue.some((q) => !q.slow))) make(next()); }
});
})();
