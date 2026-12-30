/*
 * Longspur: the things that are not nailed down. Barrels, crates and bottles stand where build.js put them until they are
 * shot, bumped by you or a horse, or knocked by something else; then they tip, roll, tumble and come to rest for real
 * (Jolt Physics, through Engine.physicsWorld in /lib/engine/engine.js). Bottles break.
 *
 *   LS.loose.list                       every one: { kind, x, y, z (its middle), q, s, col, body, dead (a broken bottle) }
 *   LS.loose.shot(t, x, y, z, dx, dy, dz, push)   a bullet found t there (guns.js); push: how hard, in kg m/s
 *   LS.loose.shards(x, y, z, colour)    a bottle's worth of flying glass
 *   LS.loose.ready                      a promise: true once the physics is in, false if it could not be fetched
 *
 * What stops people and bullets is still LS.col: each barrel and crate owns one collider, and it moves with it. Nothing is
 * simulated until something is touched: then the ground there (16 m squares), the walls on it and its neighbours join in,
 * and they drop out again once still. The physics is fetched while the game loads but never waited for; without it
 * barrels and crates simply stand. Where they end up is not saved: everything is back in its place when a game starts.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, { clamp, land, col, gfx, folk } = LS, PI = Math.PI, rnd = LS.rnd;
const SQ = 16, MASS = { barrel: 38, crate: 85 /* one a metre across; smaller ones by volume */, bottle: 0.6 }, SHOW = { barrel: 260, crate: 260, bottle: 110 };
const TINT = ['#3d5a34', '#6b4a22', '#8a9a9c', '#2f4a3c'], UP = new T.Vector3(0, 1, 0), V = new T.Vector3(), Q = new T.Quaternion(), M = new T.Matrix4(), S = new T.Vector3(), C = new T.Color(), NEAR = [];
const list = [], bits = [], loose = LS.loose = { list, on: false };
let J = null, world = null, shapes = {}, vec = null, spot = null, live = new Set(), squares = new Set(), mesh = {}, dirty = true, sx = 1e9, sz = 1e9, left = 0;

const mass = (t) => MASS[t.kind] * (t.kind === 'crate' ? t.s * t.s * t.s : 1);
const half = (t) => (t.kind === 'barrel' ? 0.45 : t.kind === 'crate' ? t.s / 2 : 0.14);

// ---------- joining the physics ----------
function shape(t) {
  const k = t.kind + t.s; if (shapes[k]) return shapes[k]; let s;
  if (t.kind === 'crate') { vec.Set(t.s / 2, t.s / 2, t.s / 2); s = new J.BoxShape(vec, 0.02); } else if (t.kind === 'barrel') s = new J.CylinderShape(0.45, 0.31, 0.03); else if (t.kind === 'bottle') s = new J.CylinderShape(0.14, 0.04, 0.01); else { vec.Set(0.035, 0.022, 0.006); s = new J.BoxShape(vec, 0.002); }
  s.AddRef(); return (shapes[k] = s);
}
function weigh(set, kg, rough, bounce) { set.mFriction = rough; set.mRestitution = bounce; set.mAngularDamping = 0.25; set.mLinearDamping = 0.08; set.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; set.mMassPropertiesOverride.mMass = kg; }
function still(s, x, y, z, a) { Q.setFromAxisAngle(UP, -a); world.add(s, { x, y, z, quaternion: Q, still: true, change: (o) => { o.mFriction = 0.8; } }); }
// the ground, walls, trunks and porches of one square
function lay(i, j) {
  const k = i + ',' + j; if (squares.has(k)) return; squares.add(k);
  const x0 = i * SQ, z0 = j * SQ, n = 16, P = new Float32Array((n + 1) * (n + 1) * 3), I = []; for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) { const o = (b * (n + 1) + a) * 3, x = x0 + a, z = z0 + b; P[o] = x; P[o + 1] = land.h(x, z); P[o + 2] = z; }
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const o = b * (n + 1) + a; I.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); world.addStillMesh(new T.Mesh(g));
  for (const c of col.near(x0, z0, x0 + SQ - 0.01, z0 + SQ - 0.01, NEAR)) { if (c.loose || c.laid) continue; c.laid = true; const h = c.t === 2 ? 0.2 : (c.y1 - c.y0) / 2, y = c.t === 2 ? c.y - 0.2 : (c.y0 + c.y1) / 2;
    if (c.t === 0) still(new J.CylinderShape(h, c.r, 0.02), c.x, y, c.z, 0); else { vec.Set(Math.max(c.hx, 0.05), h, Math.max(c.hz, 0.05)); still(new J.BoxShape(vec, 0.02), c.x, y, c.z, Math.atan2(c.s, c.c)); } }
}
function join(t) { if (t.body || t.dead) return; t.body = world.add(shape(t), { x: t.x, y: t.y, z: t.z, quaternion: t.q, change: (o) => { weigh(o, mass(t), t.kind === 'bottle' ? 0.5 : 0.75, t.kind === 'bottle' ? 0.25 : 0.1); if (t.kind === 'bottle') o.mMotionQuality = J.EMotionQuality_LinearCast; } }); world.bodies.DeactivateBody(t.body.GetID()); t.vx = t.vy = t.vz = 0; }
function around(x, z, r) { // everything within r metres joins in, and the ground under it
  for (let j = Math.floor((z - r) / SQ); j <= Math.floor((z + r) / SQ); j++) for (let i = Math.floor((x - r) / SQ); i <= Math.floor((x + r) / SQ); i++) lay(i, j);
  for (const t of list) if (!t.body && Math.abs(t.x - x) < r && Math.abs(t.z - z) < r) join(t);
}
function shove(t, x, y, z, ix, iy, iz) { around(t.x, t.z, 5); if (!t.body) return; vec.Set(ix, iy, iz); spot.Set(x, y, z); const id = t.body.GetID(); world.bodies.ActivateBody(id); world.bodies.AddImpulse(id, vec, spot); live.add(t); }
function leave(t) { if (t.body) { world.remove(t.body); t.body = null; } live.delete(t); }

// ---------- glass ----------
loose.shards = function (x, y, z, colour) {
  LS.fx.chips(x, y, z, 6, [0.6, 0.75, 0.62]); if (!world) return; around(x, z, 3); const n = gfx.Q && gfx.Q.name === 'low' ? 3 : 8;
  for (let k = 0; k < n; k++) { let b = bits.length < 48 ? null : bits.shift(); if (b) world.remove(b.body); b = { s: 0.6 + rnd() * 0.9, t: 5 + rnd() * 2, c: colour }; Q.setFromAxisAngle(V.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), rnd() * 6);
    b.body = world.add(shape({ kind: 'bit', s: 1 }), { x: x + (rnd() - 0.5) * 0.06, y: y + (rnd() - 0.5) * 0.2, z: z + (rnd() - 0.5) * 0.06, quaternion: Q, change: (o) => { weigh(o, 0.05, 0.5, 0.3); o.mMotionQuality = J.EMotionQuality_LinearCast; vec.Set((rnd() - 0.5) * 4, 1 + rnd() * 2.6, (rnd() - 0.5) * 4); o.mLinearVelocity = vec; vec.Set(rnd() * 20 - 10, rnd() * 20 - 10, rnd() * 20 - 10); o.mAngularVelocity = vec; } }); bits.push(b); }
};
function smash(t) { if (t.dead) return; t.dead = true; if (world) leave(t); dirty = true; loose.shards(t.x, t.y, t.z, t.c); LS.emit('sfx', 'glass', 0, t.x, t.y, t.z); }

// ---------- being hit ----------
loose.shot = function (t, x, y, z, dx, dy, dz, push) { if (world) shove(t, x, y, z, dx * push, dy * push + push * 0.12, dz * push); };
// someone walking or riding into one: it is pushed along at their pace
function bump(o, r, tall, vx, vz, strong) {
  const v = Math.hypot(vx, vz); if (v < 0.4) return; const ux = vx / v, uz = vz / v;
  for (const t of list) { if (t.kind === 'bottle') continue; const dx = t.x - o.x, dz = t.z - o.z, m = r + (t.kind === 'crate' ? t.s * 0.72 : 0.5) + 0.06; if (dx > m || dx < -m || dz > m || dz < -m || dx * dx + dz * dz > m * m || t.y > o.y + tall || t.y < o.y - 0.4 || dx * ux + dz * uz < 0.1) continue;
    const kg = mass(t), top = strong ? Math.min(v, 7) * clamp(70 / kg, 0.3, 1) : kg < 45 ? Math.min(v, 3) * 0.9 : 0; if (!top) continue; const now = t.body ? t.vx * ux + t.vz * uz : 0; if (now < top) { const k = (top - now) * kg * (strong ? 0.8 : 0.35); shove(t, t.x - ux * 0.3, t.y + (strong ? 0.05 : 0.12), t.z - uz * 0.3, ux * k, strong ? k * 0.12 : 0, uz * k); } }
}

// ---------- where it stands now ----------
const X = new T.Vector3();
function solid(t) { // its collider follows it: a circle for a barrel on its end, a turned box for anything else
  if (!t.col) return; const x = t.x, z = t.z; if (t.kind === 'barrel') { X.set(0, 1, 0).applyQuaternion(t.q); const u = Math.abs(X.y), f = Math.sqrt(Math.max(0, 1 - u * u)), h = 0.45 * u + 0.31 * f; if (u > 0.93) { col.move(t.col, { x, z, r: 0.33, y0: t.y - h - 0.05, y1: t.y + h }); return; } col.move(t.col, { x, z, hx: 0.45 * f + 0.31 * u, hz: 0.31, rot: Math.atan2(X.z, X.x), y0: t.y - h - 0.05, y1: t.y + h }); return; }
  let best = null, h = 0; for (const a of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { X.set(...a).applyQuaternion(t.q); h += Math.abs(X.y) * t.s / 2; if (!best || Math.abs(X.y) < best[2]) best = [X.x, X.z, Math.abs(X.y)]; }
  const w = t.s / 2 * Math.min(1.2, 0.5 + h / t.s); col.move(t.col, { x, z, hx: w, hz: w, rot: Math.atan2(best[1], best[0]), y0: t.y - h - 0.05, y1: t.y + h });
}
// it has come to rest: the paths are worked out again where it was and where it is
function rested(t) { if (!t.col) return; if (LS.paths) { LS.paths.stale(t.px, t.pz); LS.paths.stale(t.x, t.z); } t.px = t.x; t.pz = t.z; }
function home(t) { t.x = t.hx; t.y = t.hy; t.z = t.hz; t.q.setFromAxisAngle(UP, -t.ha); t.dead = false; t.vx = t.vy = t.vz = 0; t.px = t.x; t.pz = t.z; }

LS.system({ name: 'loose', order: 31,
  init() {
    if (!LS.town || !LS.town.looseShapes) { loose.ready = Promise.resolve(false); return; } const G = LS.town.looseShapes(), n = { barrel: 0, crate: 0, bottle: 0 };
    G.bottle = new T.LatheGeometry([[0, 0], [0.04, 0], [0.042, 0.15], [0.016, 0.21], [0.016, 0.27], [0.02, 0.28], [0, 0.28]].map((q) => new T.Vector2(q[0], q[1] - 0.14)), 10); G.bit = new T.BoxGeometry(0.07, 0.044, 0.012);
    for (const q of LS.town.loose) { const t = { kind: q.kind, s: q.s, col: q.col, hx: q.x, hy: q.y + half(q), hz: q.z, ha: q.a, q: new T.Quaternion(), body: null }; home(t); n[t.kind]++; if (t.col) { const c = t.col; c.loose = t; t.at = { x: c.x, z: c.z, r: t.kind === 'barrel' ? c.r : null, hx: c.hx, hz: c.hz, rot: q.a, y0: c.y0, y1: c.y1 }; } list.push(t);
      if (t.kind === 'bottle') { t.c = TINT[list.length % TINT.length]; t.puff = [0.5, 0.62, 0.5]; t.hp = 1; t.hitShapes = (out) => { out.length = 0; if (!t.dead) out.push([t.x, t.y, t.z, 0.13, 'body']); return out; }; t.hurt = () => { if (t.dead) return false; smash(t); return true; }; if (LS.guns) LS.guns.props.push(t); } }
    const glass = gfx.lit(new T.MeshStandardMaterial({ roughness: 0.12, metalness: 0, envMap: gfx.env || null, envMapIntensity: 0.7 })); n.bit = 48;
    for (const k in G) { const m = mesh[k] = new T.InstancedMesh(G[k], k === 'bottle' || k === 'bit' ? glass : LS.town.mats.wood, Math.max(1, n[k])); m.count = 0; m.frustumCulled = false; m.castShadow = k !== 'bit'; m.receiveShadow = true; m.name = 'loose:' + k; if (k === 'bottle' || k === 'bit') m.setColorAt(0, C.set('#ffffff')); gfx.scene.add(m); }
    loose.ready = (window.Engine ? Engine.load('jolt') : Promise.reject(new Error('no engine.js'))).then(({ Jolt }) => { J = Jolt; world = Engine.physicsWorld(J, { gravity: -11, maxBodies: 2048 }); vec = new J.Vec3(0, 0, 0); spot = new J.RVec3(0, 0, 0); loose.on = true; return true; })
      .catch((e) => { console.warn('Longspur: no physics (' + e.message + '); barrels and crates stay put'); return false; });
  },
  reset() { for (const b of bits) world.remove(b.body); bits.length = 0; for (const t of list) { const moved = Math.hypot(t.x - t.hx, t.y - t.hy, t.z - t.hz) > 0.02 || t.body; const px = t.px, pz = t.pz; if (world) leave(t); home(t); if (moved && t.col) { col.move(t.col, t.at); t.px = px; t.pz = pz; rested(t); } } dirty = true; },
  step(dt) {
    if (!world) return; const a = LS.player && LS.player.a; if (a && !a.dead && !a.mount) bump(a, a.r, a.tall, a.mvx, a.mvz, false);
    const H = folk.mounts; for (let i = 0; i < H.length; i++) { const m = H[i]; if (!m.dead && m.v > 0.6) bump(m, m.r, 1.6, Math.sin(m.a) * m.v, Math.cos(m.a) * m.v, true); }
    if (!live.size && !bits.length) return;
    left = world.step(dt) / 60; dirty = true;
    for (let i = bits.length - 1; i >= 0; i--) { bits[i].t -= dt; if (bits[i].t <= 0) { world.remove(bits[i].body); bits.splice(i, 1); } }
    for (const t of list) { if (!t.body) continue; if (!t.body.IsActive()) { if (live.delete(t)) { t.vx = t.vy = t.vz = 0; rested(t); } continue; } live.add(t);
      const p = t.body.GetPosition(), ox = t.x, oz = t.z; t.x = p.GetX(); t.y = p.GetY(); t.z = p.GetZ(); const q = t.body.GetRotation(); t.q.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW()); const v = t.body.GetLinearVelocity(), vx = v.GetX(), vy = v.GetY(), vz = v.GetZ(), jolt = Math.hypot(vx - t.vx, vy - t.vy, vz - t.vz); t.vx = vx; t.vy = vy; t.vz = vz;
      if (t.kind === 'bottle' && jolt > 2.4) { smash(t); continue; } if (jolt > 1.3 && t.kind !== 'bottle' && LS.time.t - (t.said || -9) > 0.16) { t.said = LS.time.t; LS.emit('sfx', 'knock', clamp(jolt / 6, 0.15, 1), t.x, t.y, t.z); if (jolt > 2.5) LS.fx.dust(t.x, t.y - half(t), t.z, 0.8); }
      if (t.y < land.h(t.x, t.z) - 2) { leave(t); t.y = land.h(t.x, t.z) + half(t); }
      if (Math.floor(ox) !== Math.floor(t.x) || Math.floor(oz) !== Math.floor(t.z)) around(t.x, t.z, 4); solid(t); }
  },
  frame() {
    const f = LS.focus; if (Math.abs(f.x - sx) + Math.abs(f.z - sz) > 12) dirty = true; if (!dirty || !mesh.barrel) return; dirty = false; sx = f.x; sz = f.z; const n = { barrel: 0, crate: 0, bottle: 0 };
    for (const t of list) { if (t.dead || Math.hypot(t.x - f.x, t.z - f.z) > SHOW[t.kind]) continue; const m = mesh[t.kind], i = n[t.kind]++, k = live.has(t) ? left : 0; m.setMatrixAt(i, M.compose(V.set(t.x + (k ? t.vx * k : 0), t.y + (k ? t.vy * k : 0), t.z + (k ? t.vz * k : 0)), t.q, S.setScalar(t.s))); if (t.c) m.setColorAt(i, C.setRGB(...LS.MK.rgb(t.c))); }
    let b = 0; for (const o of bits) { const p = o.body.GetPosition(), x = p.GetX(), y = p.GetY(), z = p.GetZ(), q = o.body.GetRotation(); Q.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW()); mesh.bit.setMatrixAt(b, M.compose(V.set(x, y, z), Q, S.setScalar(o.s * Math.min(1, o.t)))); mesh.bit.setColorAt(b++, C.setRGB(...LS.MK.rgb(o.c))); } n.bit = b;
    for (const k in n) { const m = mesh[k]; m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
});
})();
