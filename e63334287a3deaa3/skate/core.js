/*
 * Curb Club: the rules and physics of the skating, with no drawing, sound or DOM in it, so a node script can run it
 * (tests/run.js does). Everything steps at a fixed 1/120 s. Sets CC (window.CC, or module.exports in node).
 *
 *   const w = new CC.World(); ...pieces (levels.js)...; w.done();
 *   const s = new CC.Skater(w, { stats, seed }); s.step(input);   s.ev is a list of things that happened, for the page
 *
 * input: { x, y (-1..1, y up = +1), ollie, flip, grab, grind, manual, special } where the buttons are "held right now".
 * A skater is always in one of: ground, air, grind, lip, bail. Manuals and reverts are flags on ground.
 */
(function (root) {
'use strict';
const CC = {}, PI = Math.PI, TAU = PI * 2, DT = 1 / 120;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
CC.DT = DT; CC.clamp = clamp; CC.wrap = wrap;
CC.rng = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------- tuning ----------
const PH = CC.PH = {
  g: 15,              // gravity: heavier than real, so airs are tall but snappy
  cruise: 9.2, tuck: 12.2, max: 18,   // rolling speed, speed with the ollie charged, and the most you can ever do
  push: 7.5, stroke: 17, reach: 0.82, glide: 0.3, brake: 13, roll: 0.35, // m/s2: the steady shove (tucked, or straight off a wall), a foot stroke and the metres it covers, what rolling costs between strokes; braking; how fast extra speed fades (per second)
  turn: 2.7, turnFast: 1.75,          // rad/s at a crawl and flat out
  lean: 10, unlean: 14, carve: 0.035, // how quickly your weight goes over into a turn and comes back up (per second), and the speed a carve scrubs off
  pop0: 5.6, pop1: 8.1, charge: 0.45, // ollie: a tap, a full charge, and how long a full charge takes
  spin: 7.4, spinV: 9.4,              // rad/s on flat and off vert
  coyote: 0.13, buffer: 0.16,
  grindReach: 1.5, grindMin: 7.2,
  easy: 0.6,                          // what a trick is worth when its key did the jumping too
  linkT: 0.34                         // how long after touching down a manual still links the combo
};

// ---------- tricks ----------
// dirs: n none, u d l r, and the corners. t = seconds the flip takes; roll / yaw / pitch = turns of the board.
CC.FLIPS = {
  n: { n: 'Kickflip', p: 120, t: 0.40, roll: 1 }, l: { n: 'Kickflip', p: 120, t: 0.40, roll: 1 }, r: { n: 'Heelflip', p: 120, t: 0.40, roll: -1 },
  u: { n: 'Impossible', p: 220, t: 0.50, pitch: 1 }, d: { n: 'Pop Shove-It', p: 110, t: 0.36, yaw: 0.5 },
  ul: { n: 'Varial Kickflip', p: 250, t: 0.50, roll: 1, yaw: 0.5 }, ur: { n: 'Varial Heelflip', p: 250, t: 0.50, roll: -1, yaw: -0.5 },
  dl: { n: '360 Flip', p: 400, t: 0.60, roll: 1, yaw: 1 }, dr: { n: 'Hardflip', p: 360, t: 0.56, roll: 1, pitch: 0.12, yaw: -0.5 }
};
CC.DOUBLE = { Kickflip: { n: 'Double Kickflip', p: 330, t: 0.62, roll: 2 }, Heelflip: { n: 'Double Heelflip', p: 330, t: 0.62, roll: -2 }, 'Pop Shove-It': { n: '360 Shove-It', p: 300, t: 0.56, yaw: 1 },
  'Double Kickflip': { n: 'Triple Kickflip', p: 620, t: 0.80, roll: 3 }, 'Double Heelflip': { n: 'Triple Heelflip', p: 620, t: 0.80, roll: -3 } }; // Flip again, and again, while it turns
CC.RUSH = 1.5; // how much faster a flip turns when there is little air left for it
CC.GRABS = {
  n: { n: 'Indy', p: 150 }, l: { n: 'Melon', p: 150 }, r: { n: 'Indy', p: 150 }, u: { n: 'Nosegrab', p: 170 }, d: { n: 'Tailgrab', p: 170 },
  ul: { n: 'Mute', p: 190 }, ur: { n: 'Stalefish', p: 220 }, dl: { n: 'Method', p: 230 }, dr: { n: 'Roastbeef', p: 230 }
};
// yaw = how the board sits across the rail (turns), pit = nose up (+) or down (-)
CC.GRINDS = {
  n: { n: '50-50', p: 100, yaw: 0, pit: 0 }, u: { n: 'Nosegrind', p: 160, yaw: 0, pit: -0.3 }, d: { n: '5-0', p: 150, yaw: 0, pit: 0.3 },
  l: { n: 'Boardslide', p: 200, yaw: 0.25, pit: 0 }, r: { n: 'Lipslide', p: 210, yaw: -0.25, pit: 0 },
  ul: { n: 'Crooked Grind', p: 230, yaw: 0.07, pit: -0.26 }, ur: { n: 'Overcrook', p: 240, yaw: -0.07, pit: -0.26 },
  dl: { n: 'Smith Grind', p: 240, yaw: 0.07, pit: 0.24 }, dr: { n: 'Feeble Grind', p: 230, yaw: -0.07, pit: 0.24 }
};
CC.LIPS = { n: { n: 'Axle Stall', p: 250 }, l: { n: 'Rock to Fakie', p: 280 }, r: { n: 'Rock to Fakie', p: 280 }, u: { n: 'Nose Stall', p: 320 }, d: { n: 'Tail Stall', p: 300 }, ul: { n: 'Handplant', p: 450 }, ur: { n: 'Handplant', p: 450 }, dl: { n: 'Blunt Stall', p: 380 }, dr: { n: 'Blunt Stall', p: 380 } };
const REPEAT = [1, 0.75, 0.5, 0.25, 0.1];
const SPINX = (n) => n <= 0 ? 1 : n === 1 ? 1.25 : 1 + (n - 1) * 0.6 + 0.0; // per half turn: 180 x1.25, 360 x1.6, 540 x2.2, 720 x2.8
// Pushing, as a number any skater object can carry (.pu): 0 riding; 0-1 the front foot turns and the back foot comes off the
// tail and reaches forward; 1-2 the stroke, foot planted; 2-3 it swings forward for another; 3-4 back on to the tail. The
// stroke lasts as long as PH.reach metres of ground take to pass, so the drawn foot stands still on the ground, and it is
// quicker the faster you roll. on: carry on pushing. True during a stroke. Other players' skaters run it too, just to be drawn.
CC.pushing = (q, sp, dt, on) => {
  const u = q.pu || 0; if (!u) { if (on) { q.pu = 0.001; q.pd = 0; } return false; }
  if (u < 1) { q.pu = u + dt / 0.24; if (q.pu >= 1) { q.pu = 1; q.pd = 0; } return false; }
  if (u < 2) { q.pd = (q.pd || 0) + sp * dt; q.pu = 1 + q.pd / PH.reach; if (q.pu >= 2) q.pu = 2; return true; }
  if (u < 3) { if (!on && u < 2.4) { q.pu = 3 + (u - 2) * 0.5; return false; } q.pu = u + dt / 0.36; if (q.pu >= 3) { q.pu = 1; q.pd = 0; } return false; }
  q.pu = u + dt / 0.34; if (q.pu >= 4) q.pu = 0; return false;
};
CC.dirOf = (x, y) => { const a = y > 0.4 ? 'u' : y < -0.4 ? 'd' : '', b = x > 0.4 ? 'r' : x < -0.4 ? 'l' : ''; return (a + b) || 'n'; };

const ROUGH = { asphalt: 1.6, tile: 1.25, roof: 2, conc: 1.1, soil: 4 }; // what rolling costs on each ground, next to a smooth ramp

// ---------- the world: triangles in a grid, rails, gaps ----------
// Each triangle: 3 corners, 3 corner normals, kind (0 plain, 1 = a transition with coping at the top), rail (its coping).
const CELL = 4;
class World {
  constructor() { this.T = []; this.rails = []; this.gaps = []; this.pick = []; this.grid = new Map(); this.b = [1e9, -1e9, 1e9, -1e9]; }
  tri(a, b, c, na, nb, nc, kind, rail) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-9) return -1;
    const g = [x / l, y / l, z / l];
    this.T.push({ a, b, c, g, na: na || g, nb: nb || g, nc: nc || g, kind: kind || 0, rail: rail == null ? -1 : rail });
    return this.T.length - 1;
  }
  quad(a, b, c, d, kind, rail, ns) { this.tri(a, b, c, ns && ns[0], ns && ns[1], ns && ns[2], kind, rail); this.tri(a, c, d, ns && ns[0], ns && ns[2], ns && ns[3], kind, rail); }
  // pts: [[x,y,z]...]; o: { kind: 'metal' | 'ledge' | 'coping' | 'wood', closed, inn: [[x,z]...] (coping: which way is back into the ramp), name }
  rail(pts, o) {
    const r = Object.assign({ pts, kind: 'metal', closed: false, id: this.rails.length, name: '' }, o), n = pts.length;
    r.cum = [0]; const m = r.closed ? n : n - 1;
    for (let i = 0; i < m; i++) { const p = pts[i], q = pts[(i + 1) % n]; r.cum.push(r.cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); }
    r.len = r.cum[m]; r.segs = m;
    r.box = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[2])), Math.max(...pts.map((p) => p[2])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
    this.rails.push(r); return r.id;
  }
  done() {
    this.T.forEach((t, i) => {
      const x0 = Math.floor(Math.min(t.a[0], t.b[0], t.c[0]) / CELL), x1 = Math.floor(Math.max(t.a[0], t.b[0], t.c[0]) / CELL), z0 = Math.floor(Math.min(t.a[2], t.b[2], t.c[2]) / CELL), z1 = Math.floor(Math.max(t.a[2], t.b[2], t.c[2]) / CELL);
      this.b[0] = Math.min(this.b[0], x0 * CELL); this.b[1] = Math.max(this.b[1], (x1 + 1) * CELL); this.b[2] = Math.min(this.b[2], z0 * CELL); this.b[3] = Math.max(this.b[3], (z1 + 1) * CELL);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = (x + 512) * 1024 + z + 512; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(i); }
    });
    return this;
  }
  // first triangle hit going from (ox,oy,oz) by (dx,dy,dz), front faces only. Fills this.hit = { t 0..1, x,y,z, n (smooth), T }
  ray(ox, oy, oz, dx, dy, dz) {
    const x0 = Math.floor(Math.min(ox, ox + dx) / CELL), x1 = Math.floor(Math.max(ox, ox + dx) / CELL), z0 = Math.floor(Math.min(oz, oz + dz) / CELL), z1 = Math.floor(Math.max(oz, oz + dz) / CELL);
    let best = 1.0000001, bt = null, bu = 0, bv = 0;
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const l = this.grid.get((cx + 512) * 1024 + cz + 512); if (!l) continue;
      for (let i = 0; i < l.length; i++) {
        const t = this.T[l[i]], g = t.g, d = g[0] * dx + g[1] * dy + g[2] * dz; if (d >= -1e-9) continue;
        const a = t.a, sx = ox - a[0], sy = oy - a[1], sz = oz - a[2], k = -(g[0] * sx + g[1] * sy + g[2] * sz) / d;
        if (k < -1e-6 || k >= best) continue;
        const px = sx + dx * k, py = sy + dy * k, pz = sz + dz * k, e1x = t.b[0] - a[0], e1y = t.b[1] - a[1], e1z = t.b[2] - a[2], e2x = t.c[0] - a[0], e2y = t.c[1] - a[1], e2z = t.c[2] - a[2];
        const d11 = e1x * e1x + e1y * e1y + e1z * e1z, d12 = e1x * e2x + e1y * e2y + e1z * e2z, d22 = e2x * e2x + e2y * e2y + e2z * e2z, p1 = px * e1x + py * e1y + pz * e1z, p2 = px * e2x + py * e2y + pz * e2z, den = d11 * d22 - d12 * d12;
        const u = (d22 * p1 - d12 * p2) / den, v = (d11 * p2 - d12 * p1) / den;
        if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
        best = k; bt = t; bu = u; bv = v;
      }
    }
    if (!bt) return null;
    const w = 1 - bu - bv, A = bt.na, B = bt.nb, C = bt.nc; let nx = A[0] * w + B[0] * bu + C[0] * bv, ny = A[1] * w + B[1] * bu + C[1] * bv, nz = A[2] * w + B[2] * bu + C[2] * bv; const l = Math.hypot(nx, ny, nz) || 1;
    return { t: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, n: [nx / l, ny / l, nz / l], T: bt };
  }
  // height of the ground under a point (null if none within drop)
  under(x, y, z, drop) { return this.ray(x, y, z, 0, -(drop || 40), 0); }
  // nearest point on rail r to p, measured flat (coping) or in 3D: { s (metres along), d2, x, y, z, i, k }
  near(r, x, y, z, flat) {
    let bd = 1e9, o = null; const n = r.pts.length;
    for (let i = 0; i < r.segs; i++) {
      const p = r.pts[i], q = r.pts[(i + 1) % n], ex = q[0] - p[0], ey = q[1] - p[1], ez = q[2] - p[2], hh = flat ? ex * ex + ez * ez : ex * ex + ey * ey + ez * ez;
      const raw = ((x - p[0]) * ex + (z - p[2]) * ez + (flat ? 0 : (y - p[1]) * ey)) / (hh || 1), k = clamp(raw, 0, 1), rx = p[0] + ex * k, ry = p[1] + ey * k, rz = p[2] + ez * k;
      const d = (x - rx) ** 2 + (z - rz) ** 2 + (flat ? 0 : (y - ry) ** 2);
      if (d < bd) { bd = d; o = { s: r.cum[i] + (r.cum[i + 1] - r.cum[i]) * k, d2: d, x: rx, y: ry, z: rz, i, k, over: !r.closed && ((i === 0 && raw < -0.001) || (i === r.segs - 1 && raw > 1.001)) }; }
    }
    return o;
  }
  // point and direction at s metres along a rail
  at(r, s) {
    if (r.closed) s = ((s % r.len) + r.len) % r.len; s = clamp(s, 0, r.len); let i = 0; while (i < r.segs - 1 && r.cum[i + 1] < s) i++;
    const n = r.pts.length, p = r.pts[i], q = r.pts[(i + 1) % n], L = r.cum[i + 1] - r.cum[i] || 1, k = (s - r.cum[i]) / L;
    return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, z: p[2] + (q[2] - p[2]) * k, tx: (q[0] - p[0]) / L, ty: (q[1] - p[1]) / L, tz: (q[2] - p[2]) / L, i, k };
  }
  inn(r, i, k) { const a = r.inn[i], b = r.inn[(i + 1) % r.inn.length], x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
}
CC.World = World;

// ---------- the skater ----------
const inBox = (b, x, y, z) => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && y >= b[4] && y <= b[5];
class Skater {
  constructor(world, o) {
    o = o || {}; this.w = world; this.stats = Object.assign({ speed: 1, pop: 1, spin: 1, bal: 1 }, o.stats);
    this.rand = CC.rng(o.seed || 7); this.sig = o.sig || CC.SIGS[0]; this.ev = []; this.got = {}; this.gapsHit = {};
    this.score = 0; this.special = 0; this.best = 0; this.steps = 0; this.perfect = !!o.perfect; this.assist = !!o.assist; // assist: the first flip or grab with the special ready becomes the signature trick by itself
    this.special = o.special || 0;
    const s = o.spawn || world.spawn || { x: 0, y: 0, z: 0, h: 0 }; this.place(s.x, s.y, s.z, s.h);
  }
  emit(t, o) { o = o || {}; o.t = t; this.ev.push(o); if (this.ev.length > 60) this.ev.shift(); }
  place(x, y, z, h) {
    const u = this.w.under(x, y + 2, z, 30);
    this.p = [x, u ? u.y : y, z]; this.n = u ? u.n.slice() : [0, 1, 0]; this.f = [Math.sin(h), 0, Math.cos(h)]; this.v = [0, 0, 0]; this.orth();
    this.st = 'ground'; this.T = u ? u.T : null; this.t = 0; this.spin = 0; this.om = 0; this.sw = false; this.vert = -1; this.crouch = 0; this.chg = 0;
    this.flip = null; this.grab = null; this.man = null; this.rev = 0; this.link = 0; this.bal = 0; this.bv = 0; this.balT = 0; this.rail = null; this.lastRail = -1; this.lastRailT = 9; this.slipped = false; this.lip = null;
    this.prev = this.prev || {}; this.buf = { ollie: 9, flip: 9, grab: 9, grind: 9, manual: 9, special: 9 }; this.air = 0; this.airTricks = []; this.airPts = 0; this.combo = null; this.safe = [this.p[0], this.p[1], this.p[2], h]; this.safeT = 0; this.since = 0; this.offT = 9; this.stuck = 0; this.wallT = 9; this.kick = 0; this.pu = 0; this.pd = 0; this.wish = null; this.seek = 0; this.toRail = 0; this.left = 9; this.leftN = 0; this.rs2 = { n: 0, t: 0 }; this.sense = { n: 0, k: 0, t: 0 }; this.landT = 9; this.hard = 0; this.tw = 0; this.brk = 0;
  }
  orth() { const f = this.f, n = this.n, d = f[0] * n[0] + f[1] * n[1] + f[2] * n[2]; f[0] -= n[0] * d; f[1] -= n[1] * d; f[2] -= n[2] * d; const l = Math.hypot(f[0], f[1], f[2]); if (l > 1e-5) { f[0] /= l; f[1] /= l; f[2] /= l; } else { f[0] = n[1]; f[1] = -n[0]; f[2] = 0; const m = Math.hypot(f[0], f[1]) || 1; f[0] /= m; f[1] /= m; } }
  speed() { return Math.hypot(this.v[0], this.v[1], this.v[2]); }
  get chgOn() { return (this.st === 'ground' || this.st === 'grind') && !!(this.I && this.I.ollie); }
  get vertOn() { return this.vert >= 0; }
  heading() { return Math.atan2(this.f[0], this.f[2]); }

  // ---- combos ----
  // Every trick adds to base and one to the multiplier. A trick done again in the same run is worth less each time.
  trick(name, pts, o) {
    if (!this.combo) this.combo = { base: 0, mult: 0, list: [], bals: 0, used: {}, rails: {} };
    const c = this.combo, k = REPEAT[Math.min(REPEAT.length - 1, c.used[name] || 0)] * (this.easy && this.st === 'air' ? PH.easy : 1) /* jumping for yourself pays more */; c.used[name] = (c.used[name] || 0) + 1;
    const e = Object.assign({ n: name, p: Math.round(pts * k), full: pts, spin: 0 }, o); c.list.push(e); c.base += e.p; if (c.used[name] <= 3) c.mult += 1; // the same trick over and over stops raising the multiplier
    this.emit('trick', { n: name, k: e.k, rep: c.used[name] }); return e;
  }
  addPts(e, p) { const c = this.combo; if (!c) return; e.p += p; c.base += p; }
  bank() {
    const c = this.combo; this.combo = null; if (!c || !c.list.length) return;
    // the first full bar of a run comes quickly, so everyone gets to see a signature trick; after that it has to be earned
    const total = Math.round(c.base) * Math.max(1, c.mult); this.score += total; if (total > this.best) this.best = total;
    this.special = clamp(this.special + (this.hots ? Math.min(0.35, 0.02 + total / 45000) : Math.min(0.5, 0.12 + total / 11000)), 0, 1); if (this.special >= 1 && !this.hot) { this.hot = true; this.hots = 1; this.emit('hot'); }
    this.emit('bank', { total, base: Math.round(c.base), mult: Math.max(1, c.mult), list: c.list });
  }
  bail(why) {
    if (this.st === 'bail') return; const c = this.combo; this.combo = null; this.emit('bail', { why, lost: c ? Math.round(c.base) * Math.max(1, c.mult) : 0, v: this.v.slice(), p: this.p.slice() });
    this.st = 'bail'; this.pu = 0; this.t = 0; this.special = Math.max(0, this.special - 0.25); if (this.special < 0.6) this.hot = false; this.flip = null; this.grab = null; this.man = null; this.rev = 0; this.link = 0; this.rail = null; this.lip = null; this.chg = 0; this.bales = (this.bales || 0) + 1;
    const v = this.v, u = Math.max(0, v[1]); v[0] *= 0.55; v[2] *= 0.55; v[1] = Math.min(3, u + 1.5);
  }

  // ---- one step ----
  step(I) {
    const b = this.buf, P = this.prev, w = this.w; this.steps++; this.t += DT; this.since += DT;
    for (const k in b) { b[k] += DT; if (I[k] && !P[k]) b[k] = 0; }
    this.rel = !!P.ollie && !I.ollie; this.I = I;
    if (!I.grind) this.slipped = false;
    if (this.kick > 0) this.kick -= DT;
    this.lastRailT += DT; this.wallT += DT; this.landT += DT; this.offT += DT;
    if (this.st !== 'ground') { this.tw *= 0.92; this.brk = 0; }
    if (this.st === 'ground') this.ground(I); else if (this.st === 'air') this.fly(I); else if (this.st === 'grind') this.grind(I); else if (this.st === 'lip') this.lipT(I); else this.down(I);
    for (const k in b) P[k] = !!I[k];
    if (this.special > 0 && !this.combo) { this.special = Math.max(0, this.special - DT * (this.hot ? 0.02 : 0.004)); if (this.hot && this.special < 0.6) { this.hot = false; this.emit('cool'); } }
    if (this.p[1] < -14) { this.emit('fell'); this.respawn(); }
    for (const q of w.pick) if (!this.got[q.id]) { const dx = this.p[0] - q.x, dy = this.p[1] + 0.8 - q.y, dz = this.p[2] - q.z; if (dx * dx + dz * dz < 1.9 && Math.abs(dy) < 1.7) { this.got[q.id] = 1; this.emit('pick', { q }); } }
  }
  respawn() { const s = this.safe, sc = this.score, sp = this.special, hot = this.hot; this.place(s[0], s[1], s[2], s[3]); this.score = sc; this.special = sp; this.hot = hot; this.combo = null; this.emit('up'); }

  canOllie() { return this.rel || (this.buf.ollie < DT * 1.5 && false); }
  popV() { return (PH.pop0 + (PH.pop1 - PH.pop0) * clamp(this.chg / PH.charge, 0, 1)) * this.stats.pop; }

  ground(I) {
    const v = this.v, p = this.p, w = this.w; let n = this.n, f = this.f, sp = this.speed(); const cruise = PH.cruise * this.stats.speed, tuck = PH.tuck * this.stats.speed;
    if (sp > 0.25) { f[0] = v[0] / sp; f[1] = v[1] / sp; f[2] = v[2] / sp; }
    if (I.ollie) this.chg += DT; else if (!this.rel) this.chg = 0;
    // a trick key pressed on the ground with a charge is remembered; the ollie comes when the jump key is let go
    const manual = !!this.man, steep = n[1] < 0.8;
    // steer
    // The board turns because you lean on it: a turn builds up as the weight goes over, more slowly the faster you roll.
    const tr = (PH.turn + (PH.turnFast - PH.turn) * clamp(sp / 14, 0, 1)) * (steep ? 0.8 : 1) * (manual ? 0.7 : 1) * (I.y < -0.5 && !manual ? 1.45 : 1) * (1 + 0.5 * clamp(1 - sp / 7, 0, 1)); this.senseWall(I, sp); { const t = -I.x * tr, k = (Math.abs(t) < Math.abs(this.tw) && t * this.tw >= 0 ? PH.unlean : PH.lean) * (1 - 0.3 * clamp(sp / 14, 0, 1)); this.tw += (t - this.tw) * (1 - Math.exp(-DT * k)); } const S = this.sense, a = (this.tw + S.t * S.k * (I.x ? 3.4 : 4.2) + (S.k ? 0 : this.lineUp(I, sp))) * DT;
    if (a && this.rev <= 0) { const c = Math.cos(a), s = Math.sin(a), q = sp > 0.25 ? v : f, x = n[1] * q[2] - n[2] * q[1], y = n[2] * q[0] - n[0] * q[2], z = n[0] * q[1] - n[1] * q[0]; q[0] = q[0] * c + x * s; q[1] = q[1] * c + y * s; q[2] = q[2] * c + z * s; if (q === v) { f[0] = v[0] / sp; f[1] = v[1] / sp; f[2] = v[2] / sp; } }
    // speed: pushes on the flat, gravity on slopes, a pump for crouching through a transition on the way down
    let acc = -PH.g * f[1] - Math.abs(this.tw) * sp * PH.carve; const brake = I.y < -0.5 && !manual && !this.link && !steep && sp > 0.4; this.brk += ((brake ? 1 : 0) - this.brk) * (1 - Math.exp(-DT * 12)); // a foot goes down, or the board goes sideways: it bites, it does not snap
    if (!steep) {
      const top = I.ollie ? tuck : cruise;
      const free = !manual && !I.ollie && !(I.y < -0.5) && !this.link && this.rev <= 0 && n[1] > 0.93; if (!free) this.pu = 0;
      if (I.y < -0.5 && !manual && !this.link) acc -= sp > 0.4 ? PH.brake * this.brk : 0;
      else if (free) { // two or three pushes up to speed, then a glide until there is room for another
        const go = CC.pushing(this, sp, DT, this.landT > 0.18 && sp < cruise * (this.pu > 0 && this.pu < 3 ? 0.96 : 0.87));
        if (this.kick > 0 && sp < top) acc += PH.push * 2.4; else if (go && sp < top) acc += PH.stroke * this.stats.speed * this.stats.speed * (0.45 + 0.86 * Math.sin(PI * clamp(this.pu - 1, 0, 1))) /* a stroke builds and tails off, like a leg does */; else acc -= PH.glide * (ROUGH[this.T && this.T.m] || 1) * clamp(sp / 4, 0, 1) + Math.max(0, sp - top) * PH.roll;
      } else if (sp < top && !manual) acc += PH.push * (this.kick > 0 ? 2.4 : sp < 4 ? 1.5 : 1) * clamp((n[1] - 0.8) * 8, 0, 1);
      else if (sp > top) acc -= (sp - top) * PH.roll;
      if (manual) acc -= 0.45;
    } else { this.pu = 0;
      if (I.ollie && f[1] < -0.1) acc += 5.5; else if (I.ollie && f[1] > 0.1) acc += 1.8; else acc -= 0.25 * Math.sign(sp);
    }
    let ns = sp + acc * DT;
    if (steep && sp < 3.5) { const q = PH.g * 0.85 * DT, gx = n[0] * n[1], gy = -(1 - n[1] * n[1]), gz = n[2] * n[1]; v[0] = f[0] * sp + gx * q; v[1] = f[1] * sp + gy * q; v[2] = f[2] * sp + gz * q; ns = Math.hypot(v[0], v[1], v[2]); if (v[0] * f[0] + v[1] * f[1] + v[2] * f[2] < 0 && ns > 0.25) { this.sw = !this.sw; } if (ns > 0.02) { f[0] = v[0] / ns; f[1] = v[1] / ns; f[2] = v[2] / ns; } }
    else if (ns < 0) { if (Math.abs(f[1]) > 0.05) { f[0] = -f[0]; f[1] = -f[1]; f[2] = -f[2]; ns = -ns; this.sw = !this.sw; } else ns = 0; }
    ns = Math.min(ns, PH.max); v[0] = f[0] * ns; v[1] = f[1] * ns; v[2] = f[2] * ns; sp = ns;

    // the lip: a stall or a grind along the coping, straight from the ramp
    if (this.T && this.T.kind === 1 && !this.slipped && (I.grind && this.buf.grind < 0.5) && this.tryCoping(I)) return;
    // jump: with the ollie key, or a trick key does the whole trick from the ground
    if (this.rel) { this.jump(I); return; }
    if (this.wants(I)) return;

    // move, then find the ground again under the new spot
    const ox = p[0], oy = p[1], oz = p[2]; let nx = ox + v[0] * DT, ny = oy + v[1] * DT, nz = oz + v[2] * DT;
    if (sp > 0.05 && this.wall(ox, oy, oz, v, n)) { nx = p[0] + v[0] * DT; ny = p[1] + v[1] * DT; nz = p[2] + v[2] * DT; }
    const h = w.ray(nx + n[0] * 0.5, ny + n[1] * 0.5, nz + n[2] * 0.5, -n[0] * 0.95, -n[1] * 0.95, -n[2] * 0.95);
    if (h && h.n[0] * n[0] + h.n[1] * n[1] + h.n[2] * n[2] > 0.62) {
      const d = v[0] * h.n[0] + v[1] * h.n[1] + v[2] * h.n[2]; p[0] = h.x; p[1] = h.y; p[2] = h.z; this.n = n = h.n; this.T = h.T;
      v[0] -= h.n[0] * d; v[1] -= h.n[1] * d; v[2] -= h.n[2] * d; const l = Math.hypot(v[0], v[1], v[2]); if (l > 1e-6) { const k = sp / l; v[0] *= k; v[1] *= k; v[2] *= k; } this.orth();
    } else { p[0] = nx; p[1] = ny; p[2] = nz; this.leave(I, false); return; }

    if (n[1] > 0.93) { this.safeT += DT; if (this.safeT > 0.25 && !this.man) { this.safe = [p[0], p[1], p[2], this.heading()]; this.safeT = 0; } }
    if (this.rev > 0) this.rev -= DT;
    this.manuals(I);
  }
  // A trick key pressed while rolling pops the board by itself. On the way up a ramp it waits for the top.
  wants(I) {
    const b = this.buf, late = DT * 1.5; let k = b.flip < 0.2 ? 'flip' : b.grab < late ? 'grab' : b.special < 0.2 && this.hot ? 'special' : ''; if (k) { this.wish = { k, t: 0.9 }; b[k] = 9; }
    if (b.grind < late) this.seek = 1.1; // pressed a little early: it hops when a rail comes into reach
    if (this.seek > 0 && !I.ollie && this.n[1] > 0.9 && !(this.T && this.T.kind === 1)) { const r = this.railNear(); if (r) { b.grind = 9; if (!this.man && this.combo) { this.link = 0; this.bank(); } this.chg = Math.max(this.chg, PH.charge * 0.35); this.jump(I); this.easy = 1; this.seek = 0; this.toRail = 0.9; return true; } if ((this.seek -= DT) <= 0 && !this.man) this.emit('norail'); }
    const w = this.wish; if (!w) return false; if ((w.t -= DT) <= 0) { this.wish = null; return false; }
    if (this.T && this.T.kind === 1 && (this.n[1] < 0.93 || this.f[1] > 0.1) || this.rev > 0) return false;
    if (!this.man && this.combo) { this.link = 0; this.bank(); } // linking still takes a balance, a revert or a timed ollie: a trick key alone starts afresh
    this.chg = Math.max(this.chg, PH.charge * (w.k === 'flip' ? 0.55 : 0.95)); this.jump(I); this.easy = 1; return true;
  }
  // a rail or ledge close enough ahead to hop on to
  railNear() {
    const p = this.p, f = this.f, sp = this.speed(); let best = null, bs = 1e9;
    for (const k of [0.25, 0.55]) { const x = p[0] + f[0] * (sp * k + 0.4), z = p[2] + f[2] * (sp * k + 0.4); for (const r of this.w.rails) { if (r.kind === 'coping' || x < r.box[0] - 3 || x > r.box[1] + 3 || z < r.box[2] - 3 || z > r.box[3] + 3 || r.box[4] > p[1] + 1.5 || r.box[5] < p[1] - 0.2 || (r.id === this.lastRail && this.lastRailT < 0.6)) continue; const q = this.w.near(r, x, p[1] + 0.6, z, true), y = q.y - p[1]; if (q.d2 > 6.8 || y > 1.45 || y < -0.1 || q.over && q.d2 > 2) continue; if (q.d2 < bs) { bs = q.d2; best = r; } } }
    return best;
  }
  // Hands off the steering: line up with a rail you are nearly in line with, and go straight up a ramp you are nearly straight on.
  lineUp(I, sp) {
    const S = this.rs2; if (I.x || this.man || sp < 3) { S.t = 0; return 0; } if (--S.n > 0) return S.t; S.n = 6; S.t = 0; const p = this.p, n = this.n, h = this.heading();
    if (this.T && this.T.kind === 1 && this.f[1] > 0.12) { const e = wrap(Math.atan2(-n[0], -n[2]) - h); if (Math.abs(e) < 0.6) S.t = clamp(e * 3, -1, 1); return S.t; }
    if (n[1] < 0.93) return 0; const fx = Math.sin(h), fz = Math.cos(h); let bf = 9;
    for (const r of this.w.rails) { if (r.kind === 'coping' || r.closed || r.box[4] > p[1] + 1.3 || r.box[5] < p[1] + 0.1) continue; for (const end of [0, 1]) { const a = this.w.at(r, end ? r.len : 0), t = end ? -1 : 1, y = a.y - p[1]; if (y < 0.1 || y > 1.3) continue; const dx = a.x - p[0], dz = a.z - p[2], f = dx * fx + dz * fz, l = dx * fz - dz * fx, al = (a.tx * fx + a.tz * fz) * t; if (f < 1.2 || f > bf || al < 0.92 || Math.abs(l) > 1.5) continue; bf = f; S.t = clamp(wrap(Math.atan2(a.x + a.tx * t * 1.2 - p[0], a.z + a.tz * t * 1.2 - p[2]) - h) * 3, -0.7, 0.7); } }
    return S.t;
  }
  // A wall too tall to skate is coming up: which way to bend, and how hard (0 to 1). Low ledges, rails and ramps never count,
  // and holding the stick into the wall still takes you there, so it only helps people who didn't mean to hit it.
  senseWall(I, sp) {
    const S = this.sense; if (--S.n > 0) return; S.n = 5; S.k = 0; if (sp < 1.5 || this.n[1] < 0.93 || this.man || this.rev > 0) return;
    const v = this.v, p = this.p, l = Math.hypot(v[0], v[2]), D = 1 + sp * 0.8, dx = v[0] / l * D, dz = v[2] / l * D, h = this.w.ray(p[0], p[1] + 1.7, p[2], dx, 0, dz); if (!h || h.T.kind === 1 || Math.abs(h.T.g[1]) > 0.25) return;
    const g = h.T.g, d = Math.hypot(h.x - p[0], h.z - p[2]), side = v[2] * g[0] - v[0] * g[2]; // which way along the wall is shorter: + is a left turn
    let t = Math.abs(side) > l * 0.06 ? Math.sign(side) : 0; if (!t) { const a = this.w.ray(p[0], p[1] + 1.7, p[2], dz, 0, -dx); t = a ? -1 : 1; } // dead square: the side with more room
    if (I.x) { const s = -Math.sign(I.x); if (s !== t && Math.abs(side) > l * 0.5) return; t = s; } S.t = t; S.k = clamp(1.5 - d / D, 0, 1);
  }
  // walls: feel ahead at shin height. A glancing touch slides along and keeps its speed, a square one turns you round and pushes off.
  wall(ox, oy, oz, v, n) {
    const sp = Math.hypot(v[0], v[1], v[2]), k = (0.34 + sp * DT) / sp, up = 0.38, h = this.w.ray(ox + n[0] * up, oy + n[1] * up, oz + n[2] * up, v[0] * k, v[1] * k, v[2] * k);
    if (!h) return false; const g = h.T.g; if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] > 0.5) return false;
    let d = v[0] * g[0] + v[1] * g[1] + v[2] * g[2]; if (d >= 0) return false; const into = -d / sp;
    v[0] -= g[0] * d; v[1] -= g[1] * d; v[2] -= g[2] * d; d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; v[0] -= n[0] * d; v[1] -= n[1] * d; v[2] -= n[2] * d;
    if (into > 0.8) { // square on: bounce back
      v[0] = v[0] * 0.8 + g[0] * sp * 0.55; v[1] *= 0.5; v[2] = v[2] * 0.8 + g[2] * sp * 0.55; this.kick = 0.7; if (this.wallT > 0.3) this.emit('wall', { v: sp * into }); this.wallT = 0;
    } else { const l = Math.hypot(v[0], v[1], v[2]) || 1, q = sp * (1 - 0.3 * into * into) / l; v[0] = v[0] * q + g[0] * 0.5; v[1] *= q; v[2] = v[2] * q + g[2] * 0.5; if (into > 0.5) this.kick = 0.4; if (this.wallT > 0.3 && into * sp > 2.5) this.emit('wall', { v: sp * into }); this.wallT = 0; }
    return true;
  }
  manuals(I) {
    const flat = this.n[1] > 0.86, b = this.buf;
    const down = I.y < -0.5;
    if (this.man) {
      const m = this.man; if (I.manual && m.easy) { m.easy = 0; this.startBal(); }
      if (m.easy) { // holding Down: it balances itself for a while, a shorter while each time, then the front wheels drop
        m.time += DT; m.left -= DT; this.bal = Math.sin(m.time * 3) * 0.3 * (1 - clamp(m.left, 0, 1) * 0.6); this.addPts(m, DT * 90);
        if (down && m.left > 0 && this.n[1] >= 0.8 && this.speed() >= 0.8) return; this.man = null; this.link = 0; this.emit('manend'); this.bank(); return;
      }
      if (this.balance(I, I.y, 0.92)) { if (this.combo && this.combo.list.length <= 2) { this.man = null; this.link = 0; this.emit('slip'); this.bank(); } else this.bail('manual'); return; }
      this.addPts(m, DT * 130 * (1 + Math.min(1.5, this.speed() / 12))); m.time += DT;
      if (!I.manual || this.n[1] < 0.8 || this.speed() < 0.8) { this.man = null; this.link = 0; this.emit('manend'); this.bank(); }
      return;
    }
    if ((I.manual && (this.link > 0 || b.manual < 0.3) || down && this.link > 0 && this.combo) && flat && this.speed() > 1.5 && this.rev <= 0) {
      const easy = !I.manual, last = this.combo && this.combo.list[this.combo.list.length - 1]; if (last && last.k === 'man') this.man = last; else { this.man = this.trick(!easy && I.y > 0.4 ? 'Nose Manual' : 'Manual', 60, { k: 'man' }); this.man.time = 0; } /* the same manual, picked up again after rolling off a kerb */ this.man.nose = !easy && I.y > 0.4; this.startBal(); this.man.easy = easy ? 1 : 0; if (easy) { this.bal = 0; if (!(this.man.left > 0)) this.man.left = Math.max(0.8, 2.6 - this.combo.bals * 0.35); } this.link = 0; this.emit('manual', { easy }); return;
    }
    if (this.link > 0) { this.link -= DT; if (this.link <= 0) { this.link = 0; this.bank(); } }
  }
  startBal() { const c = this.combo; this.bal = (this.rand() - 0.5) * 0.24; this.bv = 0; this.balT = 0; if (c) c.bals++; this.balK = 1 + (c ? Math.max(0, c.bals - 1) * 0.12 : 0); this.wob = this.rand() * TAU; }
  // an upside-down pendulum: it always wants to fall the way it leans, faster the longer you hold it
  balance(I, inp, ease) {
    this.balT += DT; if (this.perfect) { this.bal *= 0.97; return false; }
    const k = this.balK * (1 + this.balT * 0.085) / this.stats.bal * ease * Math.min(1, 0.3 + this.balT * 1.0); // the first 0.7 s is gentle, so catching a rail isn't an instant fall
    this.wob += DT * 2.3;
    this.bv += (this.bal * 5.2 * k + Math.sin(this.wob) * 0.7 * k + inp * 6.4) * DT; this.bv *= 1 - 1.5 * DT; this.bal += this.bv * DT;
    return Math.abs(this.bal) >= 1;
  }

  // ---- leaving the ground ----
  jump(I) {
    const pop = this.popV(), vert = this.T && this.T.kind === 1 && this.n[1] < 0.75, full = this.chg / PH.charge; this.chg = 0; this.rel = false;
    this.man && (this.man = null); this.emit('ollie', { k: clamp(full, 0, 1) });
    if (vert) { const r = this.w.rails[this.T.rail], q = r && this.w.near(r, this.p[0], this.p[1], this.p[2], true); // near the top it is an air off the lip, lower down a hop off the wall
      if (q && q.y - this.p[1] < 1.6 && this.v[1] > 1) { this.v[1] += pop * 0.55; this.leave(I, true); return; }
      const n = this.n; this.v[0] += n[0] * pop * 0.45; this.v[1] += pop * 0.5; this.v[2] += n[2] * pop * 0.45; this.leave(I, true, true); return; }
    this.v[0] += this.n[0] * pop * 0.25; this.v[2] += this.n[2] * pop * 0.25; this.v[1] = Math.max(this.v[1] * 0.9, 0) + pop; this.leave(I, true, !!(this.T && this.T.kind === 1));
  }
  leave(I, popped, noVert) {
    this.seek = 0; this.st = 'air'; this.easy = this.tap = 0; this.pu = 0; this.air = 0; this.spin = 0; this.om = 0; this.vert = -1; this.airTricks = []; this.airPts = 0; this.takeoff = this.p.slice(); this.popped = popped; this.offT = 0; this.man = null; this.rev = 0; this.peak = this.p[1];
    if (this.link > 0) this.link = 0; this.from = null; this.side = 0; this.left = 9; this.leftN = 0; this.toRail = 0; if (this.wish) { this.buf[this.wish.k] = 0; this.wish = null; }
    const T = this.T, p = this.p, v = this.v;
    if (T && T.kind === 1 && !noVert) {
      const r = this.w.rails[T.rail], q = this.w.near(r, p[0], p[1], p[2], true), inn = this.w.inn(r, q.i, q.k);
      if (v[1] > 0 && !q.over) {
        if (I.y > 0.5) { // over the top: on to the deck, or across a spine
          v[0] = -inn[0] * 3.1 + v[0] * 0.55; v[2] = -inn[1] * 3.1 + v[2] * 0.55; p[1] = Math.max(p[1], q.y + 0.03); this.emit('over');
        } else this.goVert(r, q, inn);
      }
    } else if (T && !popped) { // rolling off a deck into a ramp: drop in
      for (const r of this.w.rails) if (r.kind === 'coping' && Math.abs(r.box[5] - p[1]) < 0.5 && p[0] > r.box[0] - 1 && p[0] < r.box[1] + 1 && p[2] > r.box[2] - 1 && p[2] < r.box[3] + 1) {
        const q = this.w.near(r, p[0], p[1], p[2], true); if (q.d2 > 0.5 || q.over) continue; const inn = this.w.inn(r, q.i, q.k), into = v[0] * inn[0] + v[2] * inn[1]; if (into < 0.4) continue;
        const sp = Math.max(2.5, this.speed() * 0.8), a = this.w.at(r, q.s), al = v[0] * a.tx + v[2] * a.tz; v[0] = a.tx * al * 0.8; v[2] = a.tz * al * 0.8; v[1] = -sp; p[1] = q.y - 0.02; this.goVert(r, q, inn); this.v0 = 0.01; this.dropin = true; this.emit('dropin'); break;
      }
    }
  }
  goVert(r, q, inn) {
    const v = this.v, p = this.p, a = this.w.at(r, q.s), al = v[0] * a.tx + v[2] * a.tz; this.dropin = false;
    v[0] = a.tx * al; v[2] = a.tz * al; this.vert = r.id; this.v0 = Math.max(0.5, v[1]); this.side = Math.abs(al) > 0.3 ? Math.sign(al) : (this.I && this.I.x ? this.I.x : 1) > 0 ? 1 : -1;
    p[0] = q.x + inn[0] * 0.16; p[2] = q.z + inn[1] * 0.16; const l = Math.hypot(1, 0.12); this.n = [inn[0] / l, 0.12 / l, inn[1] / l];
  }
  fly(I) {
    const p = this.p, v = this.v, w = this.w; this.air += DT; const px = p[0], py = p[1], pz = p[2];
    // a late ollie still counts just after rolling off an edge
    if (!this.popped && this.rel && this.air < PH.coyote) { v[1] = Math.max(v[1], 0) + this.popV() * (this.vert >= 0 ? 0.55 : 1); this.v0 = Math.max(this.v0 || 0, v[1]); this.popped = true; this.emit('ollie', { k: 0.5 }); }
    // the ollie key tapped again in the air is a flip too; held, it crouches for the next jump
    if (this.buf.ollie < DT * 1.5 && this.air > 0.06) this.tap = 1; if (this.rel) { if (this.tap && this.chg < 0.22 && !this.flip && !this.grab && this.timeLeft() > 0.32) this.buf.flip = 0; this.tap = 0; }
    if (I.ollie) this.chg += DT; else this.chg = 0;
    v[1] -= PH.g * DT; p[0] += v[0] * DT; p[1] += v[1] * DT; p[2] += v[2] * DT; if (p[1] > this.peak) this.peak = p[1];
    const Q = w.lim; if (Q && this.vert < 0) { if (p[0] < Q[0]) { p[0] = Q[0]; v[0] = Math.abs(v[0]) * 0.3; } if (p[0] > Q[1]) { p[0] = Q[1]; v[0] = -Math.abs(v[0]) * 0.3; } if (p[2] < Q[2]) { p[2] = Q[2]; v[2] = Math.abs(v[2]) * 0.3; } if (p[2] > Q[3]) { p[2] = Q[3]; v[2] = -Math.abs(v[2]) * 0.3; } } // an unseen wall round the level, however high you fly
    if (this.vert >= 0) {
      const r = w.rails[this.vert], q = w.near(r, p[0], p[1], p[2], true);
      if (q.over) this.vert = -1; else {
        const inn = w.inn(r, q.i, q.k), a = w.at(r, q.s), al = v[0] * a.tx + v[2] * a.tz; p[0] = q.x + inn[0] * 0.16; p[2] = q.z + inn[1] * 0.16; v[0] = a.tx * al; v[2] = a.tz * al;
        const l = Math.hypot(1, 0.12); this.n = [inn[0] / l, 0.12 / l, inn[1] / l];
        const k = this.dropin ? 1 : clamp(0.5 - v[1] / (2 * this.v0), 0, 1), t = PI * k, c = Math.cos(t), s = Math.sin(t) * this.side; this.f = [a.tx * s, c, a.tz * s]; this.orth();
        if (!this.dropin && I.y > 0.5 && this.air < 0.12) { v[0] += -inn[0] * 3.1; v[2] += -inn[1] * 3.1; p[1] = Math.max(p[1], q.y + 0.05); this.vert = -1; this.f = [-inn[0], 0, -inn[1]]; this.emit('over'); }
      }
    } else {
      // the body comes upright, then leans to match whatever it is about to land on
      let tx = 0, ty = 1, tz = 0; if (v[1] < 2) { const h = w.ray(p[0], p[1] + 0.4, p[2], v[0] * 0.3, Math.min(-1.5, v[1] * 0.45), v[2] * 0.3); if (h && h.n[1] > 0.15) { tx = h.n[0]; ty = h.n[1]; tz = h.n[2]; } }
      const n = this.n, k = Math.min(1, DT * 9); n[0] += (tx - n[0]) * k; n[1] += (ty - n[1]) * k; n[2] += (tz - n[2]) * k; const l = Math.hypot(n[0], n[1], n[2]) || 1; this.n = [n[0] / l, n[1] / l, n[2] / l];
      const sp = Math.hypot(v[0], v[2]); if (sp > 0.5) this.f = [v[0] / sp, 0, v[2] / sp]; this.orth();
    }
    // spin: hold a side to turn. Let go and it finishes to the nearest half turn by itself.
    if (v[1] < 0.5 && --this.leftN <= 0) { this.left = this.timeLeft(); this.leftN = 6; } else this.left -= DT; const near = this.left < 0.26; // about to land: the turn squares itself up
    const max = (this.vert >= 0 ? PH.spinV : PH.spin) * this.stats.spin * (this.grab ? 1.12 : 1);
    if (Math.abs(I.x) > 0.3 && this.air > 0.07 && !near) this.om += (-I.x * max - this.om) * Math.min(1, DT * 13);
    else { const e = Math.round(this.spin / PI) * PI - this.spin; this.om += (clamp(e * 11, -max, max) - this.om) * Math.min(1, DT * 16); }
    this.spin += this.om * DT;
    this.tricks(I);
    if (this.st !== 'air') return;
    if (this.toRail > 0) { // hopping at a rail: drift in over it
      this.toRail -= DT; const r = this.railNear(); if (r) { const x = p[0] + v[0] * 0.18, z = p[2] + v[2] * 0.18, q = w.near(r, x, p[1], z, true), k = DT * 16; v[0] += clamp(q.x - x, -1.5, 1.5) * k; v[2] += clamp(q.z - z, -1.5, 1.5) * k; } }
    if (!this.slipped && (I.grind || this.buf.grind < 0.25 || this.toRail > 0) && this.tryGrind(I)) return;
    if (!I.grind && this.vert < 0 && v[1] < 0 && this.air > 0.12 && this.tryGrind(I, true)) return; // coming down right on top of a rail
    // walls in the air: slide off, or get helped up if the edge is only just too high
    const hs = Math.hypot(v[0], v[2]);
    if (this.vert < 0 && hs > 0.4) for (const up of [0.12, 0.8]) {
      const k = (0.3 + hs * DT) / hs, h = w.ray(px, p[1] + up, pz, v[0] * k, 0, v[2] * k); if (!h || Math.abs(h.T.g[1]) > 0.35) continue; const g = h.T.g;
      const top = up < 0.5 ? w.ray(h.x - g[0] * 0.25, p[1] + 0.75, h.z - g[2] * 0.25, 0, -0.8, 0) : null;
      if (top && top.n[1] > 0.7 && v[1] < 3) { p[1] = top.y + 0.02; p[0] = h.x - g[0] * 0.12; p[2] = h.z - g[2] * 0.12; v[1] = Math.max(v[1], 0); break; }
      const d = v[0] * g[0] + v[2] * g[2]; if (d < 0) { const q = Math.hypot(v[0], v[2]), c = -d > q * 0.7 ? 1.5 : 1.15; v[0] -= g[0] * d * c; v[2] -= g[2] * d * c; if (c < 1.5) { const k = q * 0.9 / Math.max(0.1, Math.hypot(v[0], v[2])); if (k > 1) { v[0] *= k; v[2] *= k; } } this.kick = 0.7; p[0] = h.x + g[0] * 0.3; p[2] = h.z + g[2] * 0.3; if (this.wallT > 0.3) this.emit('wall', { v: -d }); this.wallT = 0; }
    }
    // touch down
    const n = this.n, ax = px + n[0] * 0.45, ay = py + n[1] * 0.45, az = pz + n[2] * 0.45, h = w.ray(ax, ay, az, p[0] - n[0] * 0.02 - ax, p[1] - n[1] * 0.02 - ay, p[2] - n[2] * 0.02 - az);
    if (h && h.n[1] > 0.02 && v[0] * h.n[0] + v[1] * h.n[1] + v[2] * h.n[2] < 0.05) this.land(h, I);
    else if (this.vert < 0) { const u = w.ray(px, py + 0.5, pz, p[0] - px, p[1] - py - 0.52, p[2] - pz); if (u && u.n[1] > 0.3 && v[1] < 0.5) this.land(u, I); }
  }
  // seconds until this air comes down
  timeLeft() {
    const p = this.p, v = this.v, g = PH.g; if (this.vert >= 0) { const h = p[1] - this.takeoff[1] + 0.05, q = v[1] * v[1] + 2 * g * h; return q > 0 ? Math.max(0, (v[1] + Math.sqrt(q)) / g) : 0; }
    let x = p[0], y = p[1], z = p[2], vy = v[1]; const D = 0.09; for (let t = 0; t < 1.9; t += D) { const dy = vy * D - g * D * D / 2, h = vy < 1 && this.w.ray(x, y + 0.05, z, v[0] * D, dy - 0.05, v[2] * D); if (h && h.n[1] > 0.02) return t + D * h.t; x += v[0] * D; y += dy; z += v[2] * D; vy -= g * D; } return 1.9;
  }
  // ---- flips and grabs ----
  tricks(I) {
    const b = this.buf, d = CC.dirOf(I.x, I.y), F = this.flip;
    if (F) {
      F.t += DT * F.r; const D = CC.DOUBLE[F.d.n];
      if (b.flip < DT * 1.5 && F.t < 0.36 && D && (D.t - F.t) / CC.RUSH < this.timeLeft() - 0.03) { const e = F.e, c = this.combo; { const q = Math.round((D.p - e.full) * (this.easy ? PH.easy : 1)); c.base += q; e.p += q; } e.full = D.p; c.used[e.n]--; e.n = D.n; c.used[D.n] = (c.used[D.n] || 0) + 1; F.d = D; F.r = Math.max(F.r, this.rush(D, F.t)); b.flip = 9; this.emit('trick', { n: D.n, k: 'flip', up: 1 }); }
      if (F.t >= F.d.t) { this.flip = null; this.emit('caught'); }
    }
    if (this.grab) {
      this.grab.t += DT; if (this.grab.t > 0.12) this.addPts(this.grab.e, DT * 420 * (this.grab.sig ? 3 : 1));
      if (!(this.grab.sig ? (I.special || I.grab) : I.grab) && this.grab.t > 0.34) { this.grab = null; this.emit('ungrab'); }
    }
    if (!this.flip && !this.grab && this.air > 0.03 && (b.flip < 0.2 || b.special < 0.2 || b.grab < 0.3)) {
      // a flip only starts if it can finish before the ground comes, turning faster if it has to; too late, and it waits for the landing
      const left = this.timeLeft() - 0.03, fits = (D) => D.t / CC.RUSH < left, S = this.sig, own = this.hot && this.assist && fits(S.flip);
      if (this.hot && (b.special < 0.2 || own)) {
        const g = I.y < -0.4 || (I.grab && !I.flip) ? S.grab : S.flip; if (g === S.flip && !fits(g)) { if (b.special < 0.2) { b.special = 9; this.wish = { k: 'special', t: 0.9 }; } return; }
        b.special = b.flip = b.grab = 9; const e = this.trick(g.n, g.p, { k: 'sig' }); this.airTricks.push(e); if (g === S.flip) this.flip = { t: 0, d: g, e, sig: 1, r: this.rush(g, 0) }; else this.grab = { t: 0, d: g, e, sig: 1 }; this.emit('sig', { n: g.n }); this.spend();
      } else if (b.flip < 0.2) {
        let D = CC.FLIPS[d]; if (!fits(D)) D = CC.FLIPS.n; b.flip = 9; if (!fits(D)) { this.wish = { k: 'flip', t: 0.9 }; return; }
        const e = this.trick(D.n, D.p, { k: 'flip' }); this.airTricks.push(e); this.flip = { t: 0, d: D, e, r: this.rush(D, 0) };
      } else if (b.grab < (I.grab ? 0.3 : 0.2) && left > 0.3) { const D = CC.GRABS[d]; b.grab = 9; const e = this.trick(D.n, D.p, { k: 'grab' }); this.airTricks.push(e); this.grab = { t: 0, d: D, e, dir: d }; }
    }
  }
  rush(D, t) { return clamp((D.t - t) / Math.max(0.05, this.timeLeft() - 0.05), 1, CC.RUSH); }
  spend() { this.special = Math.max(0, this.special - 0.35); if (this.special < 0.6) { this.hot = false; this.emit('cool'); } } // a full bar is two signature tricks
  // the spin of a whole air multiplies the tricks done in it, and counts as a trick of its own when there were none
  settle(halves) {
    if (halves > 0) {
      const deg = halves * 180;
      if (this.airTricks.length) { const e = this.airTricks[0]; for (const q of this.airTricks) this.addPts(q, Math.round(q.p * (SPINX(halves) - 1))); e.spin = deg; this.emit('spin', { deg, n: e.n }); }
      else if (halves >= 2 || this.vert >= 0) this.trick(deg + (this.vert >= 0 ? ' Air' : ' Spin'), 60 * halves * halves, { k: 'spin', spin: deg });
    }
    if (this.peak - this.takeoff[1] > 2.6 && this.air > 0.8 && this.airTricks.length) this.addPts(this.airTricks[0], Math.round((this.peak - this.takeoff[1]) * 60));
    if (halves % 2) this.sw = !this.sw;
  }
  gaps(x, y, z) { const t = this.takeoff; if (!t) return; for (const g of this.w.gaps) if (g.from && inBox(g.from, t[0], t[1], t[2]) && inBox(g.to, x, y, z)) this.gap(g); }
  gap(g) { const c = this.combo; if (c && c.used['gap:' + g.id]) return; this.gapsHit[g.id] = (this.gapsHit[g.id] || 0) + 1; const e = this.trick(g.n, g.p, { k: 'gap' }); this.combo.used['gap:' + g.id] = 1; this.emit('gap', { g, e }); }

  land(h, I) {
    const v = this.v, p = this.p, halves = Math.round(Math.abs(this.spin) / PI), err = Math.abs(Math.abs(this.spin) - halves * PI), fall = -(v[0] * h.n[0] + v[1] * h.n[1] + v[2] * h.n[2]);
    p[0] = h.x; p[1] = h.y; p[2] = h.z; this.n = h.n.slice(); this.T = h.T; const wasVert = this.vert >= 0, drop = this.dropin; this.dropin = false;
    if (this.flip && this.flip.t < this.flip.d.t * 0.72) return this.bail('flip');
    if (err > 1.3 && this.air > 0.2) return this.bail('spin');
    let late = false; if (this.grab && this.grab.t > 0.4 && I.grab || this.flip && this.flip.t < this.flip.d.t - 0.07) { late = true; const e = (this.grab || this.flip).e, k = Math.round(e.p * 0.5); this.addPts(e, -k); } // held or turned right into the ground: you stay up, for half its points
    this.flip = null; this.grab = null; this.gaps(p[0], p[1], p[2]); if (!drop) this.settle(halves); this.sketchy = err > 0.5 || late;
    const d = v[0] * h.n[0] + v[1] * h.n[1] + v[2] * h.n[2], sp = this.speed(); v[0] -= h.n[0] * d; v[1] -= h.n[1] * d; v[2] -= h.n[2] * d;
    const l = Math.hypot(v[0], v[1], v[2]), keep = wasVert || h.T.kind === 1 ? Math.max(l, sp * 0.96) : Math.max(l, Math.min(sp * 0.75, l + 1.5)); if (l > 0.2) { const k = Math.min(keep * (1 - 0.12 * Math.max(0, clamp(fall / 12, 0, 1) - 0.4)), PH.max) / l; v[0] *= k; v[1] *= k; v[2] *= k; }
    if (this.sketchy) { v[0] *= 0.7; v[1] *= 0.7; v[2] *= 0.7; }
    this.st = 'ground'; this.vert = -1; this.spin = 0; this.om = 0; this.landT = 0; this.hard = clamp(fall / 12, 0, 1); this.orth(); if (l > 0.2) { const s = this.speed(); this.f = [v[0] / s, v[1] / s, v[2] / s]; }
    this.emit('land', { hard: this.hard, sketchy: this.sketchy, vert: wasVert, air: this.air });
    if (!I.ollie) this.chg = 0;
    if (this.combo) {
      this.link = PH.linkT;
      // a revert off a ramp keeps the combo alive until the flat, where a manual can take over
      if ((h.T.kind === 1 || h.n[1] < 0.86) && (I.manual || this.buf.manual < 0.35 || I.y < -0.5)) { this.trick('Revert', 100, { k: 'rev' }); this.rev = 0.32; this.revD = this.rand() < 0.5 ? 1 : -1; this.sw = !this.sw; this.link = 1.3; this.emit('revert'); }
    }
  }

  // ---- rails, ledges and coping ----
  tryCoping(I) {
    const r = this.w.rails[this.T.rail]; if (!r || (this.lastRail === r.id && this.lastRailT < 0.35)) return false;
    const q = this.w.near(r, this.p[0], this.p[1], this.p[2], true), dy = q.y - this.p[1]; if (dy > 0.95 || q.over || this.v[1] < -0.5) return false;
    const a = this.w.at(r, q.s), sp = this.speed(), al = this.v[0] * a.tx + this.v[2] * a.tz; this.takeoff = this.p.slice(); this.airTricks = []; this.vert = -1; this.peak = this.p[1]; this.air = 0;
    if (Math.abs(al) < sp * 0.5) return this.startLip(r, q, I);
    return this.startGrind(r, q, a, I);
  }
  tryGrind(I, soft) { // soft: no key held, so only from right above a rail
    const p = this.p, v = this.v, w = this.w; if (this.air < 0.05 && this.popped !== 'rail') return false; let best = null, bs = 1e9; const R = soft ? 0.5 : PH.grindReach;
    for (const r of w.rails) {
      if (p[0] < r.box[0] - R || p[0] > r.box[1] + R || p[2] < r.box[2] - R || p[2] > r.box[3] + R || p[1] < r.box[4] - 0.9 || p[1] > r.box[5] + 1.3) continue;
      if (r.id === this.lastRail && this.lastRailT < (soft ? 1.5 : 0.4) || soft && r.kind !== 'metal') continue;
      const q = w.near(r, p[0], p[1], p[2], true), dy = p[1] - q.y, h = Math.sqrt(q.d2); if (h > R || q.over && h > 0.7) continue;
      if (dy < -0.55 || dy > (soft ? 0.2 : 0.95) || (v[1] > 2.5 && dy < 0.05) || (v[1] > 4)) continue; if (this.vert >= 0 && r.id === this.vert && v[1] > 0) continue;
      if (!r.closed) { const t = w.at(r, q.s), al = v[0] * t.tx + v[2] * t.tz; if (Math.abs(al) > 0.8 && (al > 0 ? r.len - q.s : q.s) < 0.5) continue; } // about to run out: nothing to grind (two ramps meeting end to end would trade you back and forth)
      const s = h + Math.abs(dy) * 0.6; if (s < bs) { bs = s; best = [r, q]; }
    }
    if (!best) return false; const [r, q] = best;
    if (this.flip && this.flip.t < this.flip.d.t - 0.16) return false;
    const a = w.at(r, q.s);
    if (r.kind === 'coping' && this.vert === r.id && Math.abs(v[0] * a.tx + v[2] * a.tz) < 1.6) return this.startLip(r, q, I);
    return this.startGrind(r, q, a, I);
  }
  startGrind(r, q, a, I) {
    const v = this.v, h = Math.hypot(v[0], v[2]), al = v[0] * a.tx + v[1] * a.ty * 0.3 + v[2] * a.tz; this.flip = null; if (this.grab) this.grab = null;
    const end = r.closed ? 0 : q.s < 0.6 ? 1 : q.s > r.len - 0.6 ? -1 : 0; this.dir = Math.abs(al) > 0.8 ? Math.sign(al) : end || (this.f[0] * a.tx + this.f[2] * a.tz >= 0 ? 1 : -1);
    const vs = Math.max(Math.abs(al), h * 0.82, this.vert >= 0 ? 6 : PH.grindMin), halves = Math.round(Math.abs(this.spin) / PI), g = this.hot && (this.buf.special < 0.4 || I.special), D = g ? this.sig.grind : CC.GRINDS[CC.dirOf(I.x, I.y)];
    const o = this.p.slice(); this.gaps(q.x, q.y, q.z); this.settle(halves);
    this.st = 'grind'; this.t = 0; this.rail = r; this.rs = q.s; this.rv = Math.min(PH.max, vs); this.vert = -1; this.spin = 0; this.om = 0; this.p = [q.x, q.y, q.z]; this.n = [0, 1, 0]; this.gd = D; this.buf.grind = 9; this.buf.special = 9;
    const c = this.combo; this.ge = this.trick(D.n, D.p, { k: g ? 'sig' : 'grind' }); if (g) this.spend(); if (r.name && !(c && c.rails[r.id])) this.combo.rails[r.id] = 0; this.ge.time = 0; this.gdist = 0; this.startBal(); this.chg = 0; this.link = 0; if (g) this.emit('sig', { n: D.n });
    this.emit('grind', { kind: r.kind, n: D.n, from: o }); return true;
  }
  grind(I) {
    const r = this.rail, w = this.w; let a = w.at(r, this.rs);
    if (I.ollie) this.chg += DT; else if (!this.rel) this.chg = 0;
    this.rv += (-PH.g * a.ty * this.dir * 0.8 - this.rv * 0.03) * DT; if (this.rv < 1.2) { if (a.ty * this.dir > 0.05) this.dir = -this.dir; this.rv = 1.2; } this.rv = Math.min(this.rv, PH.max);
    this.rs += this.dir * this.rv * DT; this.gdist += this.rv * DT; this.ge.time += DT; this.addPts(this.ge, DT * 190 * (1 + this.rv / 14) * (this.ge.k === 'sig' ? 2.5 : 1));
    const off = !r.closed && (this.rs <= 0 || this.rs >= r.len); a = w.at(r, this.rs); this.p[0] = a.x; this.p[1] = a.y; this.p[2] = a.z; this.v = [a.tx * this.dir * this.rv, a.ty * this.dir * this.rv, a.tz * this.dir * this.rv]; this.f = [a.tx * this.dir, a.ty * this.dir, a.tz * this.dir]; this.n = [0, 1, 0]; this.orth();
    for (const g of w.gaps) if (g.rail === r.id && this.gdist >= g.len) this.gap(g);
    if (this.balance(I, I.x, r.kind === 'coping' ? 0.88 : 1)) {
      // With only a trick or two at stake, losing it just drops you off, still on your feet.
      if (this.combo && this.combo.list.length <= 2) { this.emit('slip'); this.slipped = true; /* let go and press again to catch another */ this.leaveRail(I); return; }
      this.v[1] += 1; this.leaveRail(I); this.bail('grind'); return; }
    if (this.rel) { const pop = this.popV(); this.leaveRail(I); this.v[1] = Math.max(0, this.v[1]) + pop * 0.94; this.v[0] += I.x ? this.f[2] * -I.x * 1.6 : 0; this.v[2] += I.x ? this.f[0] * I.x * 1.6 : 0; if (this.vert >= 0) this.v0 = Math.max(0.5, this.v[1]); this.emit('ollie', { k: 0.7, rail: 1 }); this.chg = 0; return; }
    if (off) { this.leaveRail(I); this.v[1] += 1.7; this.emit('railend'); }
  }
  leaveRail(I) {
    const r = this.rail; this.lastRail = r.id; this.lastRailT = 0; this.T = null; const s = this.rs; this.leave(I, 'rail'); this.takeoff = this.p.slice(); this.rail = null;
    if (r.kind === 'coping' && s > 0.3 && (r.closed || s < r.len - 0.3) && !(I.y > 0.5)) { const q = this.w.near(r, this.p[0], this.p[1], this.p[2], true); this.v[1] = Math.max(this.v[1], 1.5); this.goVert(r, q, this.w.inn(r, q.i, q.k)); }
    else if (r.kind === 'coping' && r.inn) { const q = this.w.near(r, this.p[0], this.p[1], this.p[2], true), inn = this.w.inn(r, q.i, q.k); this.v[0] -= inn[0] * 2; this.v[2] -= inn[1] * 2; this.p[1] += 0.05; }
  }
  startLip(r, q, I) {
    const halves = Math.round(Math.abs(this.spin) / PI), D = CC.LIPS[CC.dirOf(I.x, I.y)]; this.flip = null; this.grab = null; this.settle(halves);
    this.st = 'lip'; this.t = 0; this.lip = { r, d: D, q }; this.rail = null; this.v = [0, 0, 0]; const inn = this.w.inn(r, q.i, q.k); this.p = [q.x, q.y, q.z]; this.n = [0, 1, 0]; this.f = [-inn[0], 0, -inn[1]]; this.linn = inn; this.spin = 0; this.om = 0; this.vert = -1; this.link = 0;
    this.ge = this.trick(D.n, D.p, { k: 'lip' }); this.ge.time = 0; this.startBal(); this.buf.grind = 9; this.emit('lip', { n: D.n }); return true;
  }
  lipT(I) {
    this.ge.time += DT; this.addPts(this.ge, DT * 340); const L = this.lip; if (I.ollie) this.chg += DT;
    const fell = this.balance(I, I.x, 1.05), out = this.rel || (!I.grind && this.t > 0.3); if (!fell && !out) return;
    this.lastRail = L.r.id; this.lastRailT = 0; this.T = null; const pop = this.rel ? 4 + this.popV() * 0.3 : 1.2; this.leave(I, 'rail'); this.v = [0, pop, 0]; this.goVert(L.r, L.q, this.linn); this.v0 = Math.max(0.5, pop); this.lip = null; this.chg = 0;
    if (fell) this.bail('lip'); else this.emit('lipout');
  }

  // ---- falling over ----
  down(I) {
    const v = this.v, p = this.p, w = this.w; v[1] -= PH.g * DT; const k = Math.hypot(v[0], v[2]), h0 = p[1];
    if (k > 0.3) { const q = (0.4 + k * DT) / k, h = w.ray(p[0], p[1] + 0.4, p[2], v[0] * q, 0, v[2] * q); if (h && Math.abs(h.T.g[1]) < 0.5) { const g = h.T.g, d = v[0] * g[0] + v[2] * g[2]; if (d < 0) { v[0] -= g[0] * d * 1.4; v[2] -= g[2] * d * 1.4; } } }
    p[0] += v[0] * DT; p[1] += v[1] * DT; p[2] += v[2] * DT; const u = w.ray(p[0], Math.max(h0, p[1]) + 0.6, p[2], 0, -(Math.max(h0, p[1]) + 0.6 - p[1]), 0);
    if (u) { p[1] = u.y; const d = v[0] * u.n[0] + v[1] * u.n[1] + v[2] * u.n[2]; if (d < 0) { v[0] -= u.n[0] * d; v[1] -= u.n[1] * d; v[2] -= u.n[2] * d; } const f = Math.exp(-(u.n[1] > 0.8 ? 4.5 : 1) * DT); v[0] *= f; v[2] *= f; }
    if (this.t > 1.25 || (this.t > 0.45 && this.buf.ollie < DT * 1.5)) this.respawn();
  }
}
CC.Skater = Skater;
// each skater's own three signature tricks: a flip, a grab and a grind (names are ours). body: whole turns the skater makes with it: over, round, sideways
CC.SIGS = [
  { flip: { n: 'Comet Flip', p: 1600, t: 0.85, roll: 3, yaw: 1, body: [0, 1, 1] }, grab: { n: 'Starfish', p: 1400, pose: 'star' }, grind: { n: 'Skyline Slide', p: 1200, yaw: 0.25, pit: 0.3 } },
  { flip: { n: 'Corkscrew Drop', p: 1700, t: 0.9, roll: 2, body: [-1, 0, 0] }, grab: { n: 'Deckchair', p: 1400, pose: 'chair' }, grind: { n: 'Tightrope', p: 1200, yaw: 0, pit: -0.45 } },
  { flip: { n: 'Ferris Wheel', p: 1600, t: 0.85, pitch: 1, body: [1, 0, 0] }, grab: { n: 'Hang Glider', p: 1500, pose: 'glide' }, grind: { n: 'Paperclip', p: 1250, yaw: 0.12, pit: 0.4 } },
  { flip: { n: 'Loose Wire', p: 1750, t: 0.95, roll: 4, body: [0, -1, 0] }, grab: { n: 'Radio Tower', p: 1400, pose: 'tower' }, grind: { n: 'Third Rail', p: 1250, yaw: -0.25, pit: -0.3 } }
];
if (typeof module !== 'undefined' && module.exports) module.exports = CC; root.CC = CC;
})(typeof window !== 'undefined' ? window : globalThis);
