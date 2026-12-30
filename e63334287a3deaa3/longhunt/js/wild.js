/*
 * Long Hunt: how the animals behave. LH.makeWild(THREE, MK, W, A) -> wild. Animals live in herds that wander between open
 * spots (W.spots), graze, look about and lie down. A shot is heard after the time sound takes to get there; how many run
 * depends on how nervous the species is, how far off it is and how quiet the rifle is. A frightened herd gallops for new
 * cover, then stops and looks back, which is the second chance every hunter hopes for.
 *
 *   wild.herd(spec, o)     a group from hunts.js      wild.stream(k, n, side, r, v)  a herd running past
 *   wild.flight(ks, side)  birds crossing             wild.attack(k, side, prey)     a wolf for the flock, or prey = null for the hide
 *   wild.trace(p, d, len)  what a bullet meets first on this stretch: { c, part: 'head' | 'vital' | 'neck' | 'body', d }
 *   wild.hurt(c, part)     -> 'down' | 'hurt' | 'safe'
 *   wild.noise(k), wild.close(x, z), wild.whistle()    what frightens them, or makes them stop
 *   wild.on(event, c)      set by the game: 'lost' (a guarded animal), 'reach' (one got to the hide), 'gone', 'fall' (hit the ground)
 */
(function () {
'use strict';
window.LH = window.LH || {};
LH.makeWild = function (T, MK, W, A) {
const PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth } = MK, SP = LH.SPECIES, rnd = (a, b) => a + (b - a) * Math.random(), pick = (a) => a[Math.floor(Math.random() * a.length)], wrap = (a) => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
const group = new T.Group(); W.scene.add(group);
const list = [], birds = [], pool = {}; let low = false, soft = null, clock = 0;
// a soft dark patch under every animal
const shGeo = new T.PlaneGeometry(1, 1); shGeo.rotateX(-PI / 2); const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 3, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.78)'); r.addColorStop(.5, 'rgba(0,0,0,.42)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const shMat = new T.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
function treeAt(x, z, d) { const a = Math.floor((x - d) / 8), b = Math.floor((x + d) / 8), e = Math.floor((z - d) / 8), f = Math.floor((z + d) / 8); for (let i = a; i <= b; i++) for (let j = e; j <= f; j++) { const c = W.treeCells.get((i + 512) * 1024 + j + 512); if (c) for (const t of c) if (!t.b && Math.hypot(t.x - x, t.z - z) < d + t.r) return t; } return null; }
const steep = (x, z) => { const g = W.grad(x, z); return Math.hypot(g[0], g[1]); };
const okAt = (x, z, wet, d) => { const y = W.h(x, z); return y > (wet ? -.9 : .3) && steep(x, z) < (W.P.ledges ? 1.1 : .75) && !treeAt(x, z, d == null ? .9 : d); };
function spot(r, a, o) { // an open place r metres out and a radians round, widened until there is one
  o = o || {}; for (let g = 0; g < 7; g++) { const w = g * 18, v = g * .08, l = W.spots.filter((s) => s.r > r[0] - w && s.r < r[1] + w && s.a > a[0] - v && s.a < a[1] + v && (!o.shore || s.shore > .35 - g * .05) && (o.shore || s.steep < .5 + g * .05 || W.P.ledges)); if (l.length) return pick(l); } return pick(W.spots);
}

// ---------- dry ways round the water: which 12 m squares are wet, once a hunt, and for each place a herd bolts to, the next square on the way there from everywhere ----------
const MC = 12, MW = 74, MH = 44, MX = -444, MZ = -492, MN = MW * MH, wet = new Uint8Array(MN), line = new Int16Array(MN), edge = new Float32Array((MW + 1) * (MH + 1)), ways = new Map(), NEAR = [1, -1, MW, -MW, MW + 1, MW - 1, 1 - MW, -MW - 1]; let land = null, chart = false;
const square = (x, z) => clamp(Math.floor((x - MX) / MC), 1, MW - 2) + MW * clamp(Math.floor((z - MZ) / MC), 1, MH - 2), midX = (i) => MX + (i % MW + .5) * MC, midZ = (i) => MZ + (Math.floor(i / MW) + .5) * MC;
const QX = [0, 0, 0, 0, 0, 1, 0, 1], QZ = [0, 0, 0, 0, 2, 2, 3, 3];
function survey() {
  land = W.group; ways.clear(); chart = !!(W.lake || W.P.pools); if (!chart) return; const R = MW + 1; for (let j = 0, i = 0; j <= MH; j++) for (let k = 0; k <= MW; k++, i++) edge[i] = W.h(MX + k * MC, MZ + j * MC);
  for (let i = 0; i < MN; i++) { const e = i + Math.floor(i / MW), x = i % MW, z = Math.floor(i / MW); wet[i] = x < 1 || z < 1 || x > MW - 2 || z > MH - 2 ? 2 : Math.min(edge[e], edge[e + 1], edge[e + R], edge[e + R + 1]) < .3 ? 1 : 0; }
}
function wayTo(x, z) { // spreads out from (x, z), over dry ground first and into the water after that
  const g = square(x, z); let next = ways.get(g); if (next) return next; ways.set(g, next = new Int16Array(MN).fill(-1)); let n = 1; line[0] = g; next[g] = g;
  for (let w = 0; w < 2; w++) for (let i = 0; i < n; i++) { const c = line[i]; for (let q = 0; q < 8; q++) { const j = c + NEAR[q]; if (next[j] < 0 && wet[j] <= w && (q < 4 || w || !wet[c + NEAR[QX[q]]] && !wet[c + NEAR[QZ[q]]])) { next[j] = c; line[n++] = j; } } }
  return next;
}
function dry(x, z, X, Z) { const n = Math.ceil(Math.hypot(X - x, Z - z) / 6) || 1, u = (X - x) / n, v = (Z - z) / n; for (let i = 1; i <= n; i++) if (wet[square(x + u * i, z + v * i)]) return false; return true; }

class Animal {
  constructor(k, x, z, o) {
    o = o || {}; const s = this.sp = SP[k]; this.k = k; this.rig = (pool[k + low] || (pool[k + low] = [])).pop() || new A.Rig(k, low); const R = this.rig, m = o.size || rnd(.94, 1.05); R.size = R.spec.size * m; R.g.scale.setScalar(R.size); this.m = m; this.half = R.M.hit.br * R.size;
    this.x = x; this.z = z; this.y = W.h(x, z); this.h = o.h == null ? rnd(-PI, PI) : o.h; this.v = 0; this.st = 'calm'; this.act = 'graze'; this.t = rnd(0, 4); this.herd = o.herd || null; this.off = [rnd(-1, 1), rnd(-1, 1)]; this.safe = s.safe || o.safe; this.best = o.best; this.wound = 0; this.fall = 0; this.side = Math.random() < .5 ? 1 : -1; this.scare = 0; this.wait = 0; this.lie = 0; this.vy = 0; this.steer = 0; this.steerT = 0;
    this.pose = { v: 0, graze: 0, alert: 0, yaw: 0, pitch: 0, fall: 0, side: this.side, lie: 0, turn: 0, charge: 0 }; Object.assign(R.c, { graze: 0, alert: 0, yaw: 0, lie: 0, turn: 0, charge: 0, v: 0 }); this.sh = new T.Mesh(shGeo, shMat); this.sh.renderOrder = 1; group.add(R.g, this.sh); this.dead = false; this.gone = false; this.water = k === 'gator' || k === 'moose'; this.place(0); R.update(.4, this.pose); list.push(this);
  }
  get r() { return Math.hypot(this.x, this.z); }
  to(x, z, v) { this.tx = this.vx = x; this.tz = this.vz = z; this.want = v; this.viaT = 0; }
  round() { // running away: straight there if that is dry, or else to the farthest square it can reach dry on the way round
    this.viaT = .5; this.vx = this.tx; this.vz = this.tz; if (dry(this.x, this.z, this.tx, this.tz)) return;
    const next = wayTo(this.runTo.x, this.runTo.z); let i = square(this.x, this.z); for (let n = 0; n < 12 && next[i] >= 0 && next[i] !== i; n++) { const j = next[i]; if (n > 1 && !dry(this.x, this.z, midX(j), midZ(j))) break; i = j; this.vx = midX(i); this.vz = midZ(i); }
  }
  flee(late) { if (this.dead || this.st === 'attack' || this.st === 'reach') return; if (late) { this.late = late; this.next = 'flee'; return; }
    if (this.sp.temper === 'charge' && this.wound) return this.charge(); this.st = 'flee'; this.t = rnd(7, 11); this.scare++; const H = this.herd, far = this.scare > 2;
    if (!H || !H.run || clock - H.runAt > 4) { let b = null, bs = -1e9, e = null, es = -1e9; const l = W.spots, wade = !chart || this.water; for (let i = 0; i < 26; i++) { const s = pick(l), d = Math.hypot(s.x - this.x, s.z - this.z), q = -Math.abs(d - (this.wound ? 60 : 130)) * .02 + (s.r - this.r) * .008 + s.f + rnd(0, 1.1) - (s.r < 90 ? 2 : 0) - (s.r > 390 ? 1.5 : 0); if (q > bs) { bs = q; b = s; } if (!wade && q > es && dry(this.x, this.z, s.x, s.z)) { es = q; e = s; } } if (!wade) b = es > bs - 2.5 ? e : null; if (far || !b) { const a = this.x > 0 ? 1.15 : -1.15; b = { x: Math.sin(a) * 430, z: -Math.cos(a) * 430, out: 1 }; } if (H) { H.run = b; H.runAt = clock; H.goal = b; } this.runTo = b; } else this.runTo = H.run;
    this.to(this.runTo.x + this.off[0] * 9, this.runTo.z + this.off[1] * 9, this.sp.run * rnd(.86, 1) * (this.wound ? .58 : 1)); }
  charge() { this.st = 'attack'; this.prey = null; this.chg = 1; this.want = this.sp.run; }
  look(t) { if (this.dead || this.st === 'attack') return; this.st = 'alert'; this.t = t || rnd(2.5, 5); this.want = 0; }
  think(dt) {
    this.t -= dt; if (this.late > 0) { this.late -= dt; if (this.late <= 0) { const n = this.next; this.next = null; if (n === 'flee') this.flee(); else if (n === 'look') this.look(); } }
    const P = this.pose, H = this.herd; P.charge = 0;
    if (this.st === 'calm') {
      P.alert = 0; if (this.act === 'walk') { const d = Math.hypot(this.tx - this.x, this.tz - this.z); P.graze = 0; if (d < 1.6 || this.t < 0) { this.act = 'graze'; this.t = rnd(5, 14); this.want = 0; } }
      else if (this.t < 0) { const q = Math.random(); this.want = 0; if (H && H.goal && Math.hypot(H.goal.x - this.x, H.goal.z - this.z) > 13 * (H.wide || 1) + 5) { this.act = 'walk'; this.t = 40; this.to(H.goal.x + this.off[0] * 8 * (H.wide || 1), H.goal.z + this.off[1] * 8 * (H.wide || 1), this.sp.walk * rnd(.85, 1.2)); } else if (q < .3) { this.act = 'look'; this.t = rnd(2, 5); } else if (q < .52 && !(H && H.still)) { this.act = 'walk'; this.t = 9; const a = rnd(-PI, PI), d = rnd(3, 9); this.to(this.x + Math.sin(a) * d, this.z + Math.cos(a) * d, this.sp.walk); } else { this.act = 'graze'; this.t = rnd(6, 16); } if (H && H.lie && Math.random() < .8) { this.act = 'lie'; this.t = rnd(14, 40); } }
      P.graze = this.act === 'graze' && !['fox', 'wolf', 'hyena', 'leopard', 'gator'].includes(this.k) ? 1 : 0; P.lie = this.act === 'lie' ? 1 : 0; P.yaw = 0;
    } else if (this.st === 'alert') { P.graze = 0; P.alert = 1; P.lie = 0; P.yaw = clamp(wrap(Math.atan2(-this.x, -this.z) - this.h), -1.25, 1.25); this.want = 0; if (this.t < 0) { if (this.wound && this.wound++ > 2) { this.st = 'calm'; this.act = 'lie'; this.t = 99; } else { this.st = 'calm'; this.act = 'graze'; this.t = rnd(1, 5); } } }
    else if (this.st === 'flee') { P.graze = 0; P.alert = .3; P.lie = 0; P.yaw = 0; const d = Math.hypot(this.tx - this.x, this.tz - this.z); if (this.runTo.out && Math.abs(Math.atan2(this.x, -this.z)) > 1.08) this.leave(); else if (!this.runTo.out && (d < 7 || this.t < 0)) { this.look(this.wound ? 9 : rnd(3.5, 6)); } }
    else if (this.st === 'pass') { P.graze = 0; P.alert = 0; P.lie = 0; if (Math.hypot(this.tx - this.x, this.tz - this.z) < 9 || Math.sign(this.x) === Math.sign(this.tx) && Math.abs(Math.atan2(this.x, -this.z)) > 1.06) this.leave(); }
    else if (this.st === 'attack') { P.graze = 0; P.lie = 0; P.alert = 0; P.charge = this.chg && this.r < 90 ? 1 : 0;
      if (this.prey !== null) { let p = this.prey; if (!p || p.dead || p.gone || p.taken && p.by !== this) { p = null; let b = 1e9; for (const c of list) if (c.guard && !c.dead && !c.gone && !c.taken) { const d = Math.hypot(c.x - this.x, c.z - this.z); if (d < b) { b = d; p = c; } } this.prey = p; } if (!p) { this.st = 'flee'; this.runTo = { x: Math.sin(1.2 * Math.sign(this.x || 1)) * 420, z: -150, out: 1 }; this.to(this.runTo.x, this.runTo.z, this.sp.run); this.done = 1; return; }
        const d = Math.hypot(p.x - this.x, p.z - this.z); if (this.stalk > 0) { this.stalk -= dt; this.to(p.x, p.z, this.sp.walk * 1.3); } else this.to(p.x, p.z, d < 9 ? 5 : this.sp.run * .74); if (d < 26 && !p.late && p.st !== 'mill') { p.st = 'mill'; p.t = 0; } if (d < 1.9) { p.taken = 1; p.by = this; this.bite = (this.bite || 0) + dt; this.want = 0; P.charge = 1; if (this.bite > 1.7) { p.guard = 0; p.st = 'flee'; p.runTo = { x: Math.sin(1.2 * Math.sign(p.x || 1)) * 420, z: -120, out: 1 }; p.to(p.runTo.x, p.runTo.z, p.sp.run); this.prey = undefined; this.st = 'flee'; this.runTo = p.runTo; this.to(p.x * 3, p.z - 60, this.sp.run); this.done = 1; wild.on('lost', p, this); } } }
      else { const r = this.r, zig = this.chg ? 0 : Math.sin(this.t * .9 + this.off[0] * 9) * clamp(r / 90, 0, 1) * 18; this.to(-this.z / r * zig, this.x / r * zig, this.sp.run * (this.chg ? .92 : .6)); if (r < 11) { this.st = 'reach'; this.done = 1; wild.on('reach', this); this.leave(); } } }
    else if (this.st === 'mill') { P.graze = 0; P.alert = .5; P.lie = 0; if (this.t < 0) { this.t = rnd(.8, 2); const a = rnd(-PI, PI), F = this.herd.goal; this.to(F.x + Math.sin(a) * 6, F.z + Math.cos(a) * 6, 2.6); if (!list.some((c) => c.st === 'attack' && Math.hypot(c.x - this.x, c.z - this.z) < 40)) { this.st = 'calm'; this.act = 'graze'; } } }
  }
  leave() { this.gone = true; this.rig.g.visible = this.sh.visible = false; wild.on('gone', this); }
  move(dt) {
    const w = this.want || 0; let rate = this.st === 'calm' ? 1.6 : 3.2;
    this.v += clamp(w - this.v, -dt * (w ? 9 : 14), dt * (this.st === 'calm' ? 1.4 : 9)); if (this.v < .02) { this.v = 0; this.pose.v = 0; this.pose.turn = 0; return; }
    if (w) { if (chart && this.st === 'flee' && !this.water && (this.viaT -= dt) <= 0) this.round(); let a = Math.atan2(this.vx - this.x, this.vz - this.z); this.steerT -= dt; if (this.steerT < 0) { this.steerT = .12 + Math.random() * .08; const L = 2.2 + this.v * .55; this.steer = 0; for (const o of [0, .45, -.45, .9, -.9, 1.5, -1.5, 2.3, -2.3]) { const q = a + o, sx = Math.sin(q), cz = Math.cos(q); if (okAt(this.x + sx * L, this.z + cz * L, this.water) && okAt(this.x + sx * L * .5, this.z + cz * L * .5, this.water, .6)) { this.steer = o; break; } } } a += this.steer; const d = wrap(a - this.h), k = clamp(d, -dt * rate, dt * rate); this.h = wrap(this.h + k); this.pose.turn = clamp(k / dt / 2.4, -1, 1) * clamp(this.v / 4, 0, 1); }
    const g = this.gx === this.x && this.gz === this.z ? this.g : W.grad(this.x, this.z), up = Math.sin(this.h) * g[0] + Math.cos(this.h) * g[1], v = this.v * (1 - clamp(up, -.2, .8) * .55); let nx = this.x + Math.sin(this.h) * v * dt, nz = this.z + Math.cos(this.h) * v * dt; const t = treeAt(nx, nz, .5); if (t) { const dx = nx - t.x, dz = nz - t.z, q = (t.r + .52) / (Math.hypot(dx, dz) || 1); nx = t.x + dx * q; nz = t.z + dz * q; } this.x = nx; this.z = nz; this.pose.v = v;
  }
  place(dt) {
    const R = this.rig, s = Math.sin(this.h), c = Math.cos(this.h); if (this.gx !== this.x || this.gz !== this.z || this.gh !== this.h) { const L = R.M.len * R.size * .3; if (this.gx !== this.x || this.gz !== this.z) { this.g = W.grad(this.x, this.z); this.y0 = W.h(this.x, this.z); } this.up = (W.h(this.x + s * L, this.z + c * L) - W.h(this.x - s * L, this.z - c * L)) / (2 * L); this.gx = this.x; this.gz = this.z; this.gh = this.h; } // the ground under one that hasn't moved is the same as last time
    const g = this.g, y0 = this.y0, up = this.up, ac = c * g[0] - s * g[1]; let y = y0; if (this.water && y < 0) y = Math.max(y, this.k === 'gator' ? -.2 : y); this.y = dt ? lerp(this.y, y, 1 - Math.exp(-dt * 14)) : y; const f = this.fall, e = f * f * (3 - 2 * f);
    R.g.position.set(this.x, this.y + Math.sin(e * PI / 2) * this.half * .78 - .02, this.z); this.px = lerp(this.px || 0, -Math.atan(up) * (1 - .3 * e), dt ? 1 - Math.exp(-dt * 7) : 1); R.g.rotation.set(this.px, this.h, this.side * 1.46 * e + Math.atan(ac) * (e > .5 ? 1 : .3));
    const w = R.M.len * R.size, sh = this.sh; sh.position.set(this.x - this.side * s * 0 + (e ? Math.cos(this.h) * -this.side * R.M.height * R.size * .3 * e : 0), Math.max(y0, W.lake || W.P.pools ? .02 : -99) + .05, this.z + (e ? Math.sin(this.h) * this.side * R.M.height * R.size * .3 * e : 0)); sh.rotation.set(-Math.atan(up), this.h, Math.atan(ac), 'YXZ'); sh.scale.set(this.half * lerp(4.2, 6, e), 1, w * 1.25);
  }
  update(dt, cam) {
    if (this.gone) return; if (!this.dead) { this.think(dt); if (this.gone) return; this.move(dt); }
    else { if (this.fall < 1) { const o = this.fall; this.fall = Math.min(1, this.fall + dt * (this.v > 3 ? 1.5 : 1.15)); if (o < .82 && this.fall >= .82) wild.on('fall', this); } this.v *= Math.exp(-dt * 2.6); if (this.v > .1) { this.x += Math.sin(this.h) * this.v * dt; this.z += Math.cos(this.h) * this.v * dt; } this.pose.fall = this.fall; this.pose.v = this.v * (1 - this.fall); this.pose.lie = 0; this.pose.graze = 0; this.pose.alert = 0; this.age = (this.age || 0) + dt; }
    this.place(dt); const seen = !cam || cam.sees(this.x, this.y + 1, this.z, 3 + this.rig.M.len); this.rig.g.visible = this.sh.visible = seen; this.skip = (this.skip || 0) + dt; if (seen && !(this.dead && this.age > 4)) { this.rig.update(Math.min(this.skip, .1), this.pose); this.skip = 0; }
  }
  drop() { group.remove(this.rig.g, this.sh); this.pose.fall = 0; const l = pool[this.k + low]; if (l && l.length < 8) l.push(this.rig); }
}

class Bird {
  constructor(k, o) { this.k = k; this.sp = SP[k]; this.rig = (pool[k] || (pool[k] = [])).pop() || new A.BirdRig(k); this.bird = 1; this.safe = this.sp.safe; Object.assign(this, o); this.p = new T.Vector3(); this.vel = new T.Vector3(); this.t = rnd(0, 9); this.fast = 1; this.s = { fast: 1, fall: 0, glide: 0 }; group.add(this.rig.g); this.dead = false; this.gone = false; this.half = .2; this.step(0); birds.push(this); }
  step(dt) { const F = this.f; this.p.set(F.x + this.off[0] * F.dx - this.off[1] * F.dz, F.y + this.off[2] + Math.sin(this.t * .7) * .35 + F.climb, F.z + this.off[0] * F.dz + this.off[1] * F.dx); const g = W.h(this.p.x, this.p.z) + 5; if (this.p.y < g) this.p.y = g; }
  get x() { return this.p.x; } get z() { return this.p.z; } get y() { return this.p.y; } get r() { return Math.hypot(this.p.x, this.p.z); } get v() { return this.dead ? this.vel.length() : this.f.v; }
  update(dt, cam) {
    if (this.gone) return; this.t += dt; const g = this.rig.g;
    if (!this.dead) { const F = this.f; this.step(dt); { const v = F.v * (F.scared ? 1.25 : 1); this.vel.set(F.dx * v, F.scared && F.climb < 9 ? 2 : 0, F.dz * v); } g.rotation.set(0, Math.atan2(F.dx, F.dz), Math.sin(this.t * .5) * .06); this.s.fast = F.scared ? 1.35 : 1; if (F.s > F.len) { this.gone = true; g.visible = false; wild.on('gone', this); } }
    else if (!this.down) { this.vel.y -= 9.8 * dt; this.vel.x *= 1 - dt * .5; this.vel.z *= 1 - dt * .5; this.vel.y = Math.max(this.vel.y, -17); this.p.addScaledVector(this.vel, dt); this.s.fall = Math.min(1, this.s.fall + dt * 3); g.rotation.x += dt * 2.4; g.rotation.z += dt * 5 * this.off[3]; const gy = Math.max(W.h(this.p.x, this.p.z), W.lake || W.P.pools ? 0 : -99); if (this.p.y < gy + .1) { this.p.y = gy + .08; this.down = 1; this.t = 0; g.rotation.set(0, g.rotation.y, 1.3); wild.on('fall', this); } }
    else if (this.t > 9) { this.gone = true; g.visible = false; }
    if (this.gone) return; g.position.copy(this.p); g.visible = !cam || cam.sees(this.p.x, this.p.y, this.p.z, 2); if (g.visible && !(this.down && this.t > .5)) this.rig.update(dt, this.s);
  }
  drop() { group.remove(this.rig.g); this.s.fall = 0; const l = pool[this.k]; if (l && l.length < 14) l.push(this.rig); }
}
const flights = [];

// ---------- where a bullet lands on an animal ----------
const a0 = new T.Vector3(), b0 = new T.Vector3(), w0 = new T.Vector3();
function bone(R, n, p, out) { const S = R.mesh.skeleton, i = R.idx || (R.idx = {}); if (i[n] == null) i[n] = S.bones.indexOf(R.B[n]); return out.set(p[0], p[1], p[2]).applyMatrix4(S.boneInverses[i[n]]).applyMatrix4(S.bones[i[n]].matrixWorld); }
const toBall = (p, d, c, r) => { w0.copy(c).sub(p); const t = w0.dot(d), q = w0.lengthSq() - t * t; return q > r * r ? null : t - Math.sqrt(r * r - q); };
function toPill(p, d, a, b, r) { let best = null; for (let i = 0; i <= 4; i++) { b0.copy(a).lerp(b, i / 4); const t = toBall(p, d, b0, r); if (t !== null && (best === null || t < best)) best = t; } return best; }
const e0 = new T.Vector3(), e1 = new T.Vector3();
function parts(c, p, d) { // a whole line against one animal: where it goes in, and the best thing it passes through. A bird is a little bigger here than it looks
  if (c.bird) { const t = toBall(p, d, c.p, .34 * c.rig.size + .2); return t === null ? null : { c, part: 'body', d: t }; }
  const R = c.rig, H = R.M.hit, z = R.size; let inn = null, part = null; const add = (t, n) => { if (t !== null) { if (inn === null || t < inn) inn = t; if (!part || n === 'head' || (n === 'vital' && part !== 'head') || (n === 'neck' && part === 'body')) part = n; } };
  add(toPill(p, d, bone(R, 'root', H.body[0], e0), bone(R, 'chest', H.body[1], e1), H.br * z), 'body'); add(toPill(p, d, bone(R, 'neck', H.neck[0], e0), bone(R, 'head', H.neck[1], e1), H.nr * z), 'neck');
  add(toBall(p, d, bone(R, 'head', H.head, a0), H.hr * z), 'head'); add(toBall(p, d, bone(R, 'chest', H.vit, a0), H.vr * z * 1.08), 'vital'); return inn === null ? null : { c, part, d: inn };
}

const wild = {
  list, birds, group, flights, on: () => {}, spot, parts, treeAt, setLow(v) { low = v; },
  clear() { for (const c of list) c.drop(); for (const b of birds) b.drop(); list.length = birds.length = flights.length = 0; clock = 0; },
  herd(s, o) {
    if (land !== W.group) survey(); o = o || {}; const at = o.at || spot(s.r, s.a, { shore: s.shore || s.do === 'drink' }), H = { goal: { x: at.x, z: at.z }, wide: s.wide, lie: s.do === 'lie', roam: s.do === 'walk', t: rnd(12, 30), members: [], still: s.shore }, n = s.n + (s.n2 || 0), big = s.best ? Math.floor(Math.random() * s.n) : -1;
    for (let i = 0; i < n; i++) { const k = i < s.n ? s.k : pick(s.mix), W0 = 4 * (s.wide || 1) + Math.sqrt(n) * 2.4 * (s.wide || 1); let x = at.x, z = at.z; for (let q = 0; q < 24; q++) { const a = rnd(-PI, PI), d = i || q ? rnd(.25, 1) * W0 : 0, tx = at.x + Math.sin(a) * d, tz = at.z + Math.cos(a) * d; if (!okAt(tx, tz, false, 1.4) || list.some((c) => !c.dead && Math.hypot(c.x - tx, c.z - tz) < 1.1 + c.half * 2)) continue; if (q < 14 && !W.los(W.eye.x, W.eye.y, W.eye.z, tx, W.h(tx, tz) + .6, tz, .7)) continue; x = tx; z = tz; break; }
      const kk = i < s.n && s.mix && !s.n2 && i % 3 === 2 ? pick(s.mix) : k, c = new Animal(kk, x, z, { herd: H, safe: s.safe, best: i === big, size: s.best ? (i === big ? 1.22 : rnd(.82, .92)) : 0 }); if (s.do === 'lie') { c.act = 'lie'; c.t = rnd(20, 60); c.pose.lie = 1; c.rig.c.lie = 1; c.rig.update(.05, c.pose); } if (o.guard) c.guard = 1; H.members.push(c); }
    if (o.enter) { const a = (Math.random() < .5 ? -1 : 1) * rnd(.86, .95), r = rnd(s.r[0] + 40, Math.min(420, s.r[1] + 130)), e = spot([r - 30, r + 30], [a - .06, a + .06]); H.members.forEach((c, i) => { c.x = e.x + c.off[0] * 7; c.z = e.z + c.off[1] * 7; c.st = 'calm'; c.act = 'walk'; c.t = 60; c.to(c.herd.goal.x + c.off[0] * 9, c.herd.goal.z + c.off[1] * 9, c.sp.walk * 2.4); c.place(0); }); }
    herds.push(H); return H.members;
  },
  stream(ks, n, side, r, v) { const R = rnd(r[0], r[1]), a = 1.02, at = [side * Math.sin(a) * R, -Math.cos(a) * R], to = [-side * Math.sin(1.12) * R * rnd(.9, 1.15), -Math.cos(1.12) * R * rnd(.8, 1.2)], out = []; for (let i = 0; i < n; i++) { let x = at[0] + side * i * rnd(3, 5), z = at[1] + rnd(-9, 9); for (let q = 0; q < 10 && !okAt(x, z, false, 1); q++) { x = at[0] + side * rnd(0, 20); z = at[1] + rnd(-24, 24); } const c = new Animal(pick(ks), x, z, { h: Math.atan2(to[0] - x, to[1] - z) }); c.st = 'pass'; c.v = v; c.to(to[0], to[1] + rnd(-14, 14), v * rnd(.92, 1.08)); out.push(c); } return out; },
  attack(k, side, prey, r) { const s = spot(r || [250, 340], side < 0 ? [-.9, -.35] : [.35, .9]), c = new Animal(k, s.x + rnd(-6, 6), s.z + rnd(-6, 6), { h: Math.atan2(-s.x, -s.z) }); c.st = 'attack'; c.prey = prey ? undefined : null; c.stalk = prey ? rnd(1, 4) : 0; c.t = rnd(0, 7); c.want = c.sp.walk; return c; },
  flight(ks, side, o) { o = o || {}; const n = o.n || Math.floor(rnd(3, 6)), k = pick(ks), sp = SP[k], R = rnd(o.r ? o.r[0] : 85, o.r ? o.r[1] : 165), a = 1.1, x0 = side * Math.sin(a) * R * 1.25, z0 = -Math.cos(a) * R * 1.25 - 20, x1 = -side * Math.sin(a) * R * 1.25, z1 = z0 + rnd(-60, 50), len = Math.hypot(x1 - x0, z1 - z0); const F = { x: x0, z: z0, y: W.eye.y + (k === 'duck' ? rnd(-3, 9) : rnd(5, 24)), dx: (x1 - x0) / len, dz: (z1 - z0) / len, v: sp.fly * rnd(.9, 1.06), len, s: 0, climb: 0 }; flights.push(F); const out = []; for (let i = 0; i < n; i++) { const w = Math.ceil(i / 2), sd = i % 2 ? 1 : -1; out.push(new Bird(k, { f: F, off: k === 'duck' ? [rnd(-5, 2), rnd(-4, 4), rnd(-1.4, 1.4), pick([-1, 1])] : [-w * 2.3 * sp.fly / 14, sd * w * 2, w * .12 + rnd(-.2, .2), pick([-1, 1])] })); } return out; },
  update(dt, cam) {
    clock += dt; if (land !== W.group) survey(); for (const H of herds) { H.t -= dt; if (H.t < 0) { H.t = H.roam ? rnd(14, 24) : rnd(28, 60); if (!H.still && !H.lie && H.members[0] && !H.guard) { const c = H.members.find((q) => !q.dead && !q.gone); if (c) { const l = W.spots.filter((s) => { const d = Math.hypot(s.x - c.x, s.z - c.z); return d > 14 && d < (H.roam ? 90 : 55) && s.r > 75; }); if (l.length) H.goal = pick(l); } } } }
    for (const F of flights) { const v = F.v * (F.scared ? 1.25 : 1); F.x += F.dx * v * dt; F.z += F.dz * v * dt; F.s += v * dt; if (F.scared) F.climb = Math.min(9, F.climb + dt * 2); }
    for (const c of list) c.update(dt, cam); for (const b of birds) b.update(dt, cam);
    for (let i = list.length - 1; i >= 0; i--) if (list[i].gone) { list[i].drop(); list.splice(i, 1); } for (let i = birds.length - 1; i >= 0; i--) if (birds[i].gone) { birds[i].drop(); birds.splice(i, 1); } for (let i = flights.length - 1; i >= 0; i--) if (flights[i].s > flights[i].len + 40) flights.splice(i, 1);
  },
  trace(p, d, len) { let b = null; for (const l of [list, birds]) for (const c of l) { if (c.dead || c.gone) continue; w0.set(c.x - p.x, (c.bird ? c.y : c.y + 1) - p.y, c.z - p.z); const t = w0.dot(d), R = c.bird ? 2 : 2 + c.rig.M.height * c.rig.size + c.rig.M.len * c.rig.size; if (t < -R || t > len + R || w0.lengthSq() - t * t > R * R) continue; const h = parts(c, p, d); if (h && h.d >= -1 && h.d <= len && (!b || h.d < b.d)) b = h; } return b; },
  hurt(c, part) {
    if (c.safe) { if (c.bird) c.f.scared = 1; else { c.st = 'calm'; c.flee(); } return 'safe'; } const kill = c.bird || !c.sp.big || part === 'head' || part === 'vital' || c.wound > 0;
    if (kill) { c.dead = true; if (!c.bird) c.pose.v = c.v; if (c.bird) { c.vel.set(c.f.dx * c.f.v * .75, 1.5, c.f.dz * c.f.v * .75); c.f.scared = 1; } else { c.want = 0; const H = c.herd; if (H) for (const m of H.members) if (m !== c && !m.dead && !m.guard && Math.hypot(m.x - c.x, m.z - c.z) < 30 && Math.random() < .75) m.flee(rnd(.15, .7)); } return 'down'; }
    c.wound = 1; if (c.sp.temper === 'charge') c.charge(); else { if (c.st === 'attack' || c.st === 'pass') { c.want *= .6; } else { c.st = 'calm'; c.flee(); } } return 'hurt';
  },
  noise(k) { for (const c of list) { if (c.dead || c.guard || c.st === 'attack' || c.st === 'pass' || c.st === 'flee') continue; const d = c.r, p = c.sp.wary * k * (1.25 - d / 420) + .08 * k, w = d / 340 + rnd(.08, .4); if (Math.random() < p) { c.flee(w); if (c.herd) for (const m of c.herd.members) if (m !== c && !m.dead && !m.guard && Math.random() < .7) m.flee(w + rnd(.1, .6)); } else if (!c.next) { c.late = w; c.next = 'look'; } } for (const F of flights) if (Math.random() < .3 + k * .7) F.scared = 1; },
  close(x, z) { for (const c of list) { if (c.dead || c.guard) continue; const d = Math.hypot(c.x - x, c.z - z); if (d < 13) { if (c.sp.temper === 'charge' && c.st !== 'attack' && Math.random() < .65) c.charge(); else if (c.st !== 'attack' && c.st !== 'pass') c.flee(rnd(.05, .3)); } } },
  whistle() { let n = 0; for (const c of list) { if (c.dead || c.guard || c.r > 340) continue; const q = Math.random(); if (c.st === 'flee' && !c.runTo.out && q < .8 || c.st === 'calm' && q < .9) { c.late = c.r / 340 + rnd(.05, .3); c.next = 'look'; n++; } } return n; }
};
const herds = []; const cl = wild.clear; wild.clear = function () { cl(); herds.length = 0; }; wild.herds = herds; return wild;
};
})();
