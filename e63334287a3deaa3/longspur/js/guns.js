/*
 * Longspur: guns, what a shot hits, and everything that drifts in the air afterwards.
 *
 *   LS.guns.G                the three guns: damage, rounds, time between shots, reload, spread (radians), reach (m)
 *   LS.guns.fire(o)          one pull of the trigger: o = { by, x, y, z, dx, dy, dz, gun, spread, magnet }; returns what
 *                            the first ball hit: { kind: 'land' | 'solid' | 'water' | 'obj' | null, obj, part, t, x, y, z, dead }
 *   LS.guns.playerFire()     from the middle of the screen     LS.guns.npcFire(by, target, miss)   miss: metres of error
 *   LS.guns.props            extra things a bullet can hit: { x, y, z, hitShapes(out), hurt(dmg, by, part) }
 *   LS.fx.dust / smoke / chips / splash (x, y, z, amount)       LS.fx.spawn(...) one speck
 *
 * A bullet is a straight line worked out at once (no bullet objects): the ground, then walls, trunks and rocks, then
 * the round shapes people, horses and animals hand over (hitShapes). Nobody bleeds here: a hit throws dust off a coat.
 * Townsfolk are never hit (actor.safe). Smoke and dust are one cloud of points, drawn in a single call.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, { clamp, lerp, smooth, ease, land, col, gfx, folk } = LS, TU = LS.TUNING, PI = Math.PI, rnd = LS.rnd;
const G = { revolver: { name: 'Revolver', ammo: 'revolver', dmg: 40, head: 2.6, mag: 6, rate: 0.34, reload: 2.0, spread: 0.011, kick: 0.03, range: 75, pellets: 1, push: 62 },
  rifle: { name: 'Repeater', ammo: 'rifle', dmg: 66, head: 2.4, mag: 12, rate: 0.6, reload: 2.7, spread: 0.0035, kick: 0.04, range: 240, pellets: 1, push: 95 },
  shot: { name: 'Shotgun', ammo: 'shot', dmg: 17, head: 1.5, mag: 2, rate: 0.48, reload: 2.2, spread: 0.05, kick: 0.075, range: 36, pellets: 9, push: 20 } };
const guns = LS.guns = { G, props: [] }, fx = LS.fx = {};
const R = { kind: null, obj: null, part: null, t: 0, x: 0, y: 0, z: 0, dead: false, mat: null }, SH = [], EMPTY = [], V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3();

// ---------- what a line hits ----------
let loose = null;      // the barrel or crate the last line ended on
function trace(ox, oy, oz, dx, dy, dz, max, self, magnet) {
  let best = max; loose = null; R.kind = null; R.obj = null; R.part = null; R.mat = null;
  const tl = land.ray(ox, oy, oz, dx, dy, dz, max); if (tl >= 0 && tl < best) { best = tl; R.kind = land.depth(ox + dx * tl, oz + dz * tl) > 0.12 ? 'water' : 'land'; }
  const tc = col.ray(ox, oy, oz, dx, dy, dz, best); if (tc >= 0 && tc < best) { best = tc; R.kind = 'solid'; R.mat = col.hit && col.hit.kind; loose = col.hit && col.hit.loose; }
  const lists = [folk.list, folk.mounts, LS.wild ? LS.wild.list : EMPTY, guns.props], gang = self && self.team === 'gang', mine = self && self.mount;
  for (let li = 0; li < 4; li++) { const L = lists[li]; for (let i = 0; i < L.length; i++) { const o = L[i]; if (o === self || o === mine || o.dead || o.safe || (gang && (o.team === 'gang' || o.owner === 'gang'))) continue;
      const px = o.x - ox, py = o.y + 1 - oy, pz = o.z - oz, b = px * dx + py * dy + pz * dz; if (b < -4 || b > best + 4) continue; if (px * px + py * py + pz * pz - b * b > 20) continue;
      const S = o.hitShapes(SH); for (let k = 0; k < S.length; k++) { const s = S[k], cx = s[0] - ox, cy = s[1] - oy, cz = s[2] - oz, bb = cx * dx + cy * dy + cz * dz; if (bb < 0) continue; const r = s[3] * (magnet || 1), d2 = cx * cx + cy * cy + cz * cz - bb * bb; if (d2 > r * r) continue; const t = bb - Math.sqrt(r * r - d2); if (t >= 0 && t < best) { best = t; loose = null; R.kind = 'obj'; R.obj = o; R.part = s[4]; } } } }
  R.t = best; R.x = ox + dx * best; R.y = oy + dy * best; R.z = oz + dz * best; return R;
}
guns.trace = trace;
// o: see the top of the file. Sends 'gunshot' (by, x, y, z) for anyone listening and 'sfx' for the sound.
guns.fire = function (o) {
  const g = G[o.gun], by = o.by, first = { kind: null, obj: null, part: null, t: 0, x: 0, y: 0, z: 0, dead: false }; let got = false, took = 0;
  V1.set(o.dx, o.dy, o.dz); V2.set(-o.dz, 0, o.dx); if (V2.lengthSq() < 1e-6) V2.set(1, 0, 0); V2.normalize(); V3.crossVectors(V1, V2);
  if (by && by.muzzle) by.muzzle(M0); else M0.set(o.x, o.y, o.z);
  for (let p = 0; p < g.pellets; p++) {
    const a = rnd() * PI * 2, rr = Math.sqrt(rnd()) * (o.spread == null ? g.spread : g.pellets > 1 ? Math.max(o.spread, g.spread) : o.spread); let dx = o.dx + (V2.x * Math.cos(a) + V3.x * Math.sin(a)) * rr, dy = o.dy + (V2.y * Math.cos(a) + V3.y * Math.sin(a)) * rr, dz = o.dz + (V2.z * Math.cos(a) + V3.z * Math.sin(a)) * rr; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    const h = trace(o.x, o.y, o.z, dx, dy, dz, g.range * 1.5, by, o.magnet), ex = h.x, ey = h.y, ez = h.z;
    if (p < 3) fx.tracer(M0.x, M0.y, M0.z, ex, ey, ez);
    if (h.kind === 'obj') { const t = h.obj, dist = h.t; let d = g.dmg * (1 - 0.55 * smooth(g.range * 0.4, g.range, dist)) * (h.part === 'head' ? g.head : h.part === 'leg' ? 0.75 : 1);
      // shots at you are softer than yours, never count as head shots, and one pull of a trigger can take a third of your health at most: it always takes three hits
      if (by && by.team !== 'player') { if (t === (LS.player && LS.player.a)) { if (h.part === 'head') d /= g.head; d = Math.min(d * (g.pellets > 1 ? 0.26 : 0.4), 34 - took); took += d; if (d <= 0) continue; } else d *= 0.8; }
      const part = h.part, was = t.dead; t.hurt(d, by, part); fx.chips(ex, ey, ez, 5, t.puff || [0.62, 0.55, 0.45]); if (!got) { got = true; first.kind = 'obj'; first.obj = t; first.part = part; first.dead = !was && !!t.dead; first.t = dist; first.x = ex; first.y = ey; first.z = ez; } }
    else if (h.kind) { if (loose) LS.loose.shot(loose, ex, ey, ez, dx, dy, dz, g.push); if (h.kind === 'water') fx.splash(ex, ey, ez, 1); else if (h.kind === 'land') fx.dust(ex, ey + 0.05, ez, 1.2); else fx.chips(ex, ey, ez, 6, h.mat === 'rock' ? [0.5, 0.47, 0.44] : [0.56, 0.46, 0.35]); if (!got && p === 0) { first.kind = h.kind; first.t = h.t; first.x = ex; first.y = ey; first.z = ez; } if (p === 0) LS.emit('sfx', 'ricochet', h.kind, ex, ey, ez); }
  }
  fx.flash(M0.x, M0.y, M0.z, o.dx, o.dy, o.dz, o.gun === 'shot' ? 1.5 : 1);
  LS.emit('gunshot', by, o.x, o.y, o.z); LS.emit('sfx', 'shot', o.gun, o.x, o.y, o.z, by);
  return first;
};
const M0 = new T.Vector3();
guns.playerFire = function () {
  const pl = LS.player, a = pl.a, cam = gfx.cam; cam.getWorldDirection(V1); const t0 = pl.dist + 0.3, dx = V1.x, dy = V1.y, dz = V1.z;
  a.kick = 1; const h = guns.fire({ by: a, x: cam.position.x + dx * t0, y: cam.position.y + dy * t0, z: cam.position.z + dz * t0, dx, dy, dz, gun: pl.slot, spread: pl.spread, magnet: LS.COARSE ? 1.7 : 1.15 });
  if (h.kind === 'obj' && h.obj.hp != null) { pl.hitT = LS.time.real; if (h.dead) pl.killT = LS.time.real; LS.emit('hitmark', h.part, h.dead, h.obj); if (h.part === 'head' && h.dead) pl.steady = Math.min(TU.steady.max, pl.steady + TU.steady.head); }
  return h;
};
// an outlaw's shot: toward the target's chest, off by up to `miss` metres at the target
guns.npcFire = function (by, target, miss) {
  by.eye(V1); const ox = V1.x, oy = V1.y - 0.12, oz = V1.z, tp = target.g ? target.g.position : target, ty = tp.y + (target.H ? target.H * (target.mount ? 0.62 : 0.68 - 0.25 * (target.crouch || 0)) : 1);
  let dx = tp.x + (rnd() * 2 - 1) * miss - ox, dy = ty + (rnd() * 2 - 1) * miss * 0.7 - oy, dz = tp.z + (rnd() * 2 - 1) * miss - oz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  by.aimYaw = Math.atan2(dx, dz); by.aimPitch = Math.asin(clamp(dy, -1, 1)); by.kick = 1;
  const h = guns.fire({ by, x: ox + dx * 0.5, y: oy + dy * 0.5, z: oz + dz * 0.5, dx, dy, dz, gun: by.gun || 'revolver', spread: 0 });
  if (h.obj !== target && LS.player && target === LS.player.a) { const c = gfx.cam.position, b = (c.x - ox) * dx + (c.y - oy) * dy + (c.z - oz) * dz; if (b > 0 && (h.t === 0 || b < h.t + 2)) { const d2 = (c.x - ox) ** 2 + (c.y - oy) ** 2 + (c.z - oz) ** 2 - b * b; if (d2 < 9) LS.emit('sfx', 'whizz'); } }
  return h;
};

// ---------- specks in the air ----------
const N = 1000, pos = new Float32Array(N * 3), colr = new Float32Array(N * 4), siz = new Float32Array(N), sed = new Float32Array(N);
const vel = new Float32Array(N * 3), age = new Float32Array(N), life = new Float32Array(N), s0 = new Float32Array(N), s1 = new Float32Array(N), a0 = new Float32Array(N), drag = new Float32Array(N), grav = new Float32Array(N), rgb = new Float32Array(N * 3);
let head = 0, pts = null, pgeo = null, puni = null, tracers = null, tpos = null, tcol = null, tage = null, thead = 0, flashL = null, fireL = null, flashT = 0, hoofT = 0, fireT = 0;
// add: 1 for things that glow (flame, flash, sparks), 0 for things the daylight falls on (smoke, dust)
fx.spawn = function (x, y, z, vx, vy, vz, lf, sa, sb, r, g, b, a, dr, gv, add) {
  const i = head; head = (head + 1) % N; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; age[i] = 0; life[i] = lf; s0[i] = sa; s1[i] = sb; rgb[i * 3] = r; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = b; a0[i] = a; drag[i] = dr || 0; grav[i] = gv || 0; sed[i] = rnd() * 0.999 + (add ? 2 : 0);
};
fx.dust = function (x, y, z, k, c) { c = c || [0.6, 0.5, 0.38]; const n = Math.round(4 * k); for (let i = 0; i < n; i++) fx.spawn(x + (rnd() - 0.5) * 0.3, y + rnd() * 0.15, z + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 1.6, 0.5 + rnd() * 1.4, (rnd() - 0.5) * 1.6, 0.7 + rnd() * 0.9, 0.18 * k, 0.9 * k + rnd() * 0.5, c[0], c[1], c[2], 0.34, 2.2, -0.6, 0); };
fx.chips = function (x, y, z, n, c) { for (let i = 0; i < n; i++) fx.spawn(x, y, z, (rnd() - 0.5) * 2.6, rnd() * 2.2, (rnd() - 0.5) * 2.6, 0.35 + rnd() * 0.45, 0.07, 0.4 + rnd() * 0.3, c[0], c[1], c[2], 0.42, 3.4, -3, 0); };
fx.splash = function (x, y, z, k) { for (let i = 0; i < 7 * k; i++) fx.spawn(x + (rnd() - 0.5) * 0.3, y + 0.05, z + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 1.5, 1.5 + rnd() * 2.6, (rnd() - 0.5) * 1.5, 0.5 + rnd() * 0.4, 0.1, 0.5, 0.86, 0.9, 0.94, 0.5, 1, -9, 0); };
fx.smoke = function (x, y, z, k, vx, vy, vz) { fx.spawn(x, y, z, (vx || 0) + (rnd() - 0.5) * 0.5, (vy == null ? 0.5 : vy) + rnd() * 0.3, (vz || 0) + (rnd() - 0.5) * 0.5, 1.6 + rnd() * 1.6, 0.25 * k, 1.5 * k + rnd() * k, 0.8, 0.79, 0.76, 0.3, 1.5, 0.12, 0); };
fx.flash = function (x, y, z, dx, dy, dz, k) {
  for (let i = 0; i < 3; i++) fx.spawn(x + dx * 0.1 * i, y + dy * 0.1 * i, z + dz * 0.1 * i, dx * 3, dy * 3, dz * 3, 0.05 + rnd() * 0.03, 0.34 * k - 0.07 * i, 0.12, 22, 13, 5, 0.9, 0, 0, 1);
  for (let i = 0; i < 4 * k; i++) fx.spawn(x + dx * 0.2, y + dy * 0.2, z + dz * 0.2, dx * (2.5 + rnd() * 3.5) + (rnd() - 0.5) * 0.8, dy * (2.5 + rnd() * 3) + 0.25 + rnd() * 0.3, dz * (2.5 + rnd() * 3.5) + (rnd() - 0.5) * 0.8, 1.3 + rnd() * 1.5, 0.16, 1.1 * k + rnd() * 0.7, 0.84, 0.83, 0.8, 0.26, 2.6, 0.1, 0);
  if (flashL) { flashL.position.set(x + dx * 0.3, y + dy * 0.3 + 0.1, z + dz * 0.3); flashT = 0.06; }
};
fx.tracer = function (ax, ay, az, bx, by, bz) { if (!tpos) return; const i = thead; thead = (thead + 1) % 16; const L = Math.hypot(bx - ax, by - ay, bz - az), k = L > 60 ? 60 / L : 1, sx = ax + (bx - ax) * (1 - k) * rnd(), sy = ay + (by - ay) * (1 - k) * 0.5, sz = az + (bz - az) * (1 - k) * rnd();
  tpos[i * 6] = ax; tpos[i * 6 + 1] = ay; tpos[i * 6 + 2] = az; tpos[i * 6 + 3] = bx; tpos[i * 6 + 4] = by; tpos[i * 6 + 5] = bz; tage[i] = 0.09; };

LS.system({ name: 'guns', order: 30,
  init() {
    pgeo = new T.BufferGeometry(); pgeo.setAttribute('position', new T.BufferAttribute(pos, 3)); pgeo.setAttribute('aCol', new T.BufferAttribute(colr, 4)); pgeo.setAttribute('aSize', new T.BufferAttribute(siz, 1)); pgeo.setAttribute('aSeed', new T.BufferAttribute(sed, 1));
    puni = { tNz: { value: gfx.noise }, uPx: { value: 600 }, uLit: { value: new T.Vector3(1, 1, 1) } };
    const m = new T.ShaderMaterial({ uniforms: puni, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation,
      vertexShader: 'attribute vec4 aCol; attribute float aSize; attribute float aSeed; uniform float uPx; varying vec4 vCol; varying float vSeed; varying float vFade;\n void main() { vCol = aCol; vSeed = aSeed; vec4 mv = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float s = aSize * uPx / max(0.1, -mv.z); vFade = clamp(s / 2.0, 0.0, 1.0) * smoothstep(0.3, 1.1, -mv.z); gl_PointSize = aCol.a <= 0.0 ? 0.0 : clamp(s, 1.0, 380.0); }',
      fragmentShader: 'uniform sampler2D tNz; uniform vec3 uLit; varying vec4 vCol; varying float vSeed; varying float vFade;\n void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard; float add = step(1.5, vSeed), sd = fract(vSeed); float n = texture2D(tNz, gl_PointCoord * 0.33 + vec2(sd, sd * 7.3)).r; float a = (1.0 - r) * (1.0 - r) * vCol.a * vFade * mix(clamp(n * 1.9 - 0.3, 0.0, 1.0), 1.0, add); gl_FragColor = vec4(vCol.rgb * mix(uLit, vec3(1.0), add) * a, a * (1.0 - add)); }' });
    pts = new T.Points(pgeo, m); pts.frustumCulled = false; pts.renderOrder = 6; gfx.scene.add(pts);
    tpos = new Float32Array(16 * 6); tcol = new Float32Array(16 * 6); tage = new Float32Array(16); const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(tpos, 3)); tg.setAttribute('color', new T.BufferAttribute(tcol, 3));
    tracers = new T.LineSegments(tg, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); tracers.frustumCulled = false; tracers.renderOrder = 7; gfx.scene.add(tracers);
    flashL = new T.PointLight(0xffc27a, 0, 18, 2); fireL = new T.PointLight(0xff9a4a, 0, 24, 2); gfx.scene.add(flashL); gfx.scene.add(fireL);
  },
  frame(dtReal) {
    if (!pts) return; const dt = dtReal * LS.time.scale, U = LS.U, sk = LS.sky, cam = gfx.cam, f = LS.focus, wx = sk ? sk.wind[0] * 0.12 : 0.4, wz = sk ? sk.wind[1] * 0.12 : 0.2, playing = LS.state === 'play' || LS.state === 'title';
    // glow of the nearest fire, and its flames
    const F = LS.town ? LS.town.fires : EMPTY; let near = null, nd = 80 * 80; fireT += dt;
    for (let i = 0; i < F.length; i++) { const q = F[i], d = (q.x - f.x) * (q.x - f.x) + (q.z - f.z) * (q.z - f.z); if (d < nd) { nd = d; near = q; } }
    if (near && playing) { const n = Math.min(4, Math.floor(fireT * 34)); if (n > 0) fireT = 0; for (let i = 0; i < n; i++) { fx.spawn(near.x + (rnd() - 0.5) * 0.5, near.y + 0.12 + rnd() * 0.15, near.z + (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.3, 1.0 + rnd() * 1.1, (rnd() - 0.5) * 0.3, 0.45 + rnd() * 0.45, 0.5, 0.1, 10, 3.6 + rnd() * 2, 0.7, 0.55, 0.4, 0.3, 1); }
      if (rnd() < dt * 3) fx.spawn(near.x, near.y + 0.9, near.z, wx, 0.9, wz, 4 + rnd() * 2, 0.5, 2.6, 0.5, 0.49, 0.47, 0.2, 0.2, 0.05, 0); if (rnd() < dt * 4) fx.spawn(near.x + (rnd() - 0.5) * 0.4, near.y + 0.4, near.z + (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.8, 1.6 + rnd(), (rnd() - 0.5) * 0.8, 1 + rnd(), 0.05, 0.03, 14, 5, 1, 1, 0.3, -0.4, 1);
      fireL.position.set(near.x, near.y + 0.7, near.z); fireL.intensity = (1.6 + 0.5 * Math.sin(LS.time.real * 11) * Math.sin(LS.time.real * 7.3)) * (0.3 + 0.7 * (sk ? sk.night : 0)); } else if (fireL) fireL.intensity = 0;
    flashT -= dtReal; flashL.intensity = flashT > 0 ? 7 : 0;
    // dust under hooves and running boots
    hoofT -= dt; if (hoofT <= 0 && playing) { hoofT = 0.09; const M = folk.mounts; for (let i = 0; i < M.length; i++) { const m = M[i]; if (m.dead || m.v < 5.5) continue; const d = (m.x - f.x) * (m.x - f.x) + (m.z - f.z) * (m.z - f.z); if (d > 160 * 160) continue; const bx = m.x - Math.sin(m.a) * 0.7, bz = m.z - Math.cos(m.a) * 0.7; if (m.wet) fx.splash(bx, m.y + land.depth(bx, bz), bz, 0.4); else if (!m.floor) fx.spawn(bx + (rnd() - 0.5) * 0.5, m.y + 0.1, bz + (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.8, 0.5 + rnd() * 0.6, (rnd() - 0.5) * 0.8, 1.2 + rnd() * 1.2, 0.3, 1.5 + rnd() * 0.8, 0.6, 0.5, 0.38, 0.17 + 0.1 * smooth(8, 13, m.v), 1.4, 0.05, 0); } }
    // move every speck
    for (let i = 0; i < N; i++) { const L = life[i]; if (L <= 0) { colr[i * 4 + 3] = 0; continue; } const a = age[i] + dt; age[i] = a; if (a >= L) { life[i] = 0; colr[i * 4 + 3] = 0; continue; }
      const k = a / L, j = i * 3, dr = Math.max(0, 1 - drag[i] * dt), ad = sed[i] > 1.5; vel[j] = vel[j] * dr + (ad ? 0 : wx * dt); vel[j + 1] = vel[j + 1] * dr + grav[i] * dt; vel[j + 2] = vel[j + 2] * dr + (ad ? 0 : wz * dt); pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
      siz[i] = lerp(s0[i], s1[i], Math.sqrt(k)); colr[i * 4] = rgb[j]; colr[i * 4 + 1] = rgb[j + 1]; colr[i * 4 + 2] = rgb[j + 2]; colr[i * 4 + 3] = a0[i] * (1 - k) * Math.min(1, k * 9 + 0.15); }
    pgeo.attributes.position.needsUpdate = true; pgeo.attributes.aCol.needsUpdate = true; pgeo.attributes.aSize.needsUpdate = true; pgeo.attributes.aSeed.needsUpdate = true;
    puni.uPx.value = gfx.r.domElement.height / (2 * Math.tan(cam.fov * PI / 360));
    if (U && U.uKeyC) { const kc = U.uKeyC.value, sc = U.uSkyC.value; puni.uLit.value.set(kc.x * 0.3 + sc.x * 0.75 + 0.004, kc.y * 0.3 + sc.y * 0.75 + 0.005, kc.z * 0.3 + sc.z * 0.75 + 0.007); }
    for (let i = 0; i < 16; i++) { const a = tage[i]; if (a > 0) tage[i] = a - dtReal; const v = Math.max(0, tage[i]) / 0.09; tcol[i * 6] = 5 * v; tcol[i * 6 + 1] = 3.6 * v; tcol[i * 6 + 2] = 1.9 * v; tcol[i * 6 + 3] = 1.2 * v; tcol[i * 6 + 4] = 0.9 * v; tcol[i * 6 + 5] = 0.5 * v; }
    tracers.geometry.attributes.position.needsUpdate = true; tracers.geometry.attributes.color.needsUpdate = true;
  }
});
})();
