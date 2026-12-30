/* WWII: Frontline: what a round does to a man (December 2026). Every round that strikes a soldier is followed through him, from
   his bones as they are posed this frame (zone(): the head, the chest, the belly, an arm, a leg; where it went in, where it
   came out): a little blood puffs back toward the shooter where it went in; out of the far side, the way the round was
   going, comes a spray of drops and a mist (much more from the head), and if a wall is close behind him it is spattered
   (spray); drops that reach the ground spot it. Each wound leaves a mark on him that stays: a hole, wet and dark round its
   edge, and a stain that soaks out through the cloth over a few seconds and runs downward (one small skinned mesh per
   wounded man, over the parts of him near his wounds, that darkens what is under it: see mark() and the shaders below; it
   moves with him alive or dead). A man who is hurt and still on his feet drips now and then. When a body has come to rest,
   blood pools out from under it over a few seconds (settle()). A rifle round goes through a man into the man behind him
   with what it has left (about half: TW.pierce); a Thompson round only through an arm or a leg. With Blood effects off in
   Settings: dust off the cloth instead, grey holes, no stains, no drops, no pools.
   MO.wounds: zone(s, x, y, z, dx, dy, dz, head) -> the part struck (and the details in MO.wounds.zi); bullet(...) the
   player's round (weapon.js); struck(s, ...) blood and a wound for a hit from anyone else (the squad, a blast), called
   by Soldier.hit; settle(s) a body at rest; update(dt) each frame (from MO.enemies.update); clear() at a restart; forget(s)
   when a soldier is taken away. It also stops fx.js drawing its old round red puff for the 'flesh' impact (see the end). */
(function () {
  'use strict';
  const MO = window.MO, Wd = MO.wounds = {};
  const TW = (MO.TUNE = MO.TUNE || {}).wounds = {
    pierce: { rifle: { body: 0.55, head: 0.45, limb: 0.8 }, smg: { body: 0, head: 0, limb: 0.5 } },      // what a round has left after going through a man (of its damage), by what it went through: 0, it stays in him
    stain: { entry: 0.06, exit: 0.095, head: 0.045, grow: 2.4 },      // how far the stain round a wound spreads (metres; in, out, on the head) and the seconds it takes to get most of the way
    pool: { r: 0.5, rand: 0.35, grow: 6 },                            // a pool under a body: its size (metres, at least, plus up to; it spreads to about three quarters of that) and the seconds it takes to get most of the way
    spray: 2.4,                                                       // how far behind him a wall still gets the spray from a wound (metres)
    drip: [0.6, 1.2]                                                  // seconds between drops from a man who is hurt and still standing (at least, plus up to)
  };
  const R01 = Math.random, rr = (a) => (Math.random() - 0.5) * a, blood = () => MO.settings.blood !== false;
  const V = () => new THREE.Vector3(), v0 = V(), v1 = V(), M4 = new THREE.Matrix4(), RH = {};

  /* ---------------- where it struck ---------------- */
  /* the parts a round can strike, from the bones as he is posed: [bone, point in it, bone (null: a ball), point in it, radius,
     part, which bone a wound goes on before the split (0 to 1 along the part) and after it] */
  const SEG = [
    ['head', [0, 0.135, 0.01], null, null, 0.11, 'head', 1, 'head', 'head'],
    ['spine', [0, 0, 0], 'chest', [0, 0.25, 0], 0.17, 'chest', 0.35, 'spine', 'chest'],
    ['hips', [0, -0.07, 0], 'spine', [0, 0, 0], 0.165, 'gut', 0.6, 'hips', 'spine'],
    ['lUp', [0, 0, 0], 'lFo', [0, 0, 0], 0.062, 'armL', 0.9, 'lUp', 'lFo'], ['lFo', [0, 0, 0], 'lHa', [0, -0.08, 0], 0.052, 'armL', 0.8, 'lFo', 'lHa'],
    ['rUp', [0, 0, 0], 'rFo', [0, 0, 0], 0.062, 'armR', 0.9, 'rUp', 'rFo'], ['rFo', [0, 0, 0], 'rHa', [0, -0.08, 0], 0.052, 'armR', 0.8, 'rFo', 'rHa'],
    ['lTh', [0, 0, 0], 'lSh', [0, 0, 0], 0.088, 'legL', 0.9, 'lTh', 'lSh'], ['lSh', [0, 0, 0], 'lFt', [0, 0, 0], 0.066, 'legL', 0.85, 'lSh', 'lFt'],
    ['rTh', [0, 0, 0], 'rSh', [0, 0, 0], 0.088, 'legR', 0.9, 'rTh', 'rSh'], ['rSh', [0, 0, 0], 'rFt', [0, 0, 0], 0.066, 'legR', 0.85, 'rSh', 'rFt']];
  /* zone()'s details: the part, the bone the wound goes on, where it went in (x, y, z) and came out (ex, ey, ez), as distances
     along the round from where the caller said it landed (t0, t1), and the outward side of him where it went in (nx, ny, nz) */
  const ZI = Wd.zi = { zone: 'chest', bone: 'chest', x: 0, y: 0, z: 0, ex: 0, ey: 0, ez: 0, t0: 0, t1: 0.3, nx: 0, ny: 0, nz: 1, graze: false };
  const seg = { s: 0, t: 0 };
  /* closest approach of two segments (p + s*d, q + t*e): the distance squared; where along each in seg.s, seg.t */
  function segSeg(px, py, pz, dx, dy, dz, qx, qy, qz, ex, ey, ez) {
    const rx = px - qx, ry = py - qy, rz = pz - qz, a = dx * dx + dy * dy + dz * dz, e = ex * ex + ey * ey + ez * ez, f = ex * rx + ey * ry + ez * rz; let s = 0, t = 0;
    if (a > 1e-9 || e > 1e-9) { if (a <= 1e-9) t = MO.sat(f / e);
      else { const c = dx * rx + dy * ry + dz * rz; if (e <= 1e-9) s = MO.sat(-c / a);
        else { const b = dx * ex + dy * ey + dz * ez, den = a * e - b * b; s = den > 1e-9 ? MO.sat((b * f - c * e) / den) : 0; t = (b * s + f) / e;
          if (t < 0) { t = 0; s = MO.sat(-c / a); } else if (t > 1) { t = 1; s = MO.sat((b - c) / a); } } } }
    const cx = rx + dx * s - ex * t, cy = ry + dy * s - ey * t, cz = rz + dz * s - ez * t; seg.s = s; seg.t = t; return cx * cx + cy * cy + cz * cz;
  }
  const at = (s, bone, p, out) => out.set(p[0], p[1], p[2]).applyMatrix4(s.b[bone].matrixWorld);
  /* the part of soldier s that a round landing at x, y, z going (dx, dy, dz) strikes. head: the hit test already counted it a
     head shot (the head is only chosen then, and always then). A round that passes between his parts (by the arm, between
     the legs) still counts, on the nearest: a graze. */
  Wd.zone = (s, x, y, z, dx, dy, dz, head) => {
    const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const sc = s.group.scale.x, L = 1.8, B = 0.8;
    const ox = x - dx * B, oy = y - dy * B, oz = z - dz * B;      // from a little before where it landed (the shape it was tested against is bigger than he is)
    let best = 1e9, bi = 1, bs = 0, bu = 0, half = 0;
    for (let i = 0; i < SEG.length; i++) { const S = SEG[i]; if (!head === (S[5] === 'head')) continue;
      at(s, S[0], S[1], v0); if (S[2]) at(s, S[2], S[3], v1); else v1.copy(v0);
      const ax = v1.x - v0.x, ay = v1.y - v0.y, az = v1.z - v0.z, d2 = segSeg(ox, oy, oz, dx * L, dy * L, dz * L, v0.x, v0.y, v0.z, ax, ay, az), r = S[4] * sc, m = Math.sqrt(d2) - r;
      if (m < best) { best = m; bi = i; bs = seg.s * L - B; bu = seg.t;
        const al = Math.hypot(ax, ay, az), sn = al > 1e-4 ? Math.sqrt(Math.max(0, 1 - Math.pow((ax * dx + ay * dy + az * dz) / al, 2))) : 1;      // (a slanting round cuts a longer way through a limb)
        half = m < 0 ? Math.sqrt(Math.max(0, r * r - d2)) / Math.max(0.45, sn) : 0; } }
    const S = SEG[bi]; ZI.zone = S[5]; ZI.bone = bu < S[6] ? S[7] : S[8]; ZI.graze = best > 0;
    ZI.t0 = bs - half; ZI.t1 = bs + Math.max(half, 0.04); ZI.x = x + dx * ZI.t0; ZI.y = y + dy * ZI.t0; ZI.z = z + dz * ZI.t0; ZI.ex = x + dx * ZI.t1; ZI.ey = y + dy * ZI.t1; ZI.ez = z + dz * ZI.t1;
    // the outward side where it went in: from the part's middle line to there
    at(s, S[0], S[1], v0); if (S[2]) { at(s, S[2], S[3], v1); v1.sub(v0); v0.addScaledVector(v1, MO.sat(bu)); }
    let nx = ZI.x - v0.x, ny = ZI.y - v0.y, nz = ZI.z - v0.z; const nl = Math.hypot(nx, ny, nz); if (nl > 1e-4) { nx /= nl; ny /= nl; nz /= nl; } else { nx = -dx; ny = -dy; nz = -dz; }
    ZI.nx = nx; ZI.ny = ny; ZI.nz = nz;
    return ZI.zone;
  };

  /* ---------------- blood in the air ---------------- */
  /* a fixed pool of quads simulated here: mist (a soft ragged puff that spreads) and drops (short streaks that fall and spot
     the ground they land on). Lit by the sky's light, so blood at night is near black and red only where something lights it. */
  const PV = `attribute vec3 iPos; attribute vec4 iData; attribute vec3 iCol; attribute vec3 iVel; varying vec2 vUv; varying vec4 vCol; varying float vKind; varying float vD; varying float vSeed;
    void main(){ vec4 mv = viewMatrix * vec4(iPos, 1.0); float s = iData.x, r = iData.y; vec2 c = position.xy;
      if (iData.w > 0.5) { vec3 vv = (viewMatrix * vec4(iVel, 0.0)).xyz; vec2 d = normalize(vv.xy + vec2(1e-5)); mv.xy += d * c.y * s * (1.0 + 3.0 * length(vv)) + vec2(-d.y, d.x) * c.x * max(s * 0.45, -mv.z * 0.0011); }
      else { mv.xy += vec2(c.x * cos(r) - c.y * sin(r), c.x * sin(r) + c.y * cos(r)) * s; }
      gl_Position = projectionMatrix * mv; vUv = position.xy + 0.5; vCol = vec4(iCol, iData.z); vKind = iData.w; vD = -mv.z; vSeed = r; }`;
  const PF = `precision highp float; varying vec2 vUv; varying vec4 vCol; varying float vKind; varying float vD; varying float vSeed; uniform vec3 uLight; uniform vec3 uFog;
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){ float a;
      if (vKind > 0.5) a = pow(max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0), 1.4) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
      else { float d = length(vUv - 0.5) * 2.0; a = smoothstep(1.0, 0.1, d + 0.55 * (n(vUv * 4.0 + vSeed * 3.0) - 0.5) + 0.25 * (n(vUv * 11.0 - vSeed) - 0.5)); }
      vec3 c = vCol.rgb * uLight * (0.8 + 0.4 * vUv.y); float f = 1.0 - exp(-vD * vD * 0.00011);
      gl_FragColor = vec4(mix(c, uFog, f), a * vCol.a * smoothstep(0.12, 0.6, vD)); }`;
  class Pool {
    constructor(n) {
      this.n = n; this.live = 0; const f = (k) => new Float32Array(n * k);
      this.p = f(3); this.v = f(3); this.life = f(1); this.max = f(1); this.size = f(1); this.grow = f(1); this.rot = f(1); this.col = f(3); this.a = f(1); this.kind = f(1); this.drag = f(1); this.grav = f(1); this.gy = f(1);
      const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
      g.setAttribute('iPos', this.aP = at(3)); g.setAttribute('iData', this.aD = at(4)); g.setAttribute('iCol', this.aC = at(3)); g.setAttribute('iVel', this.aV = at(3)); g.instanceCount = 0;
      this.mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, uniforms: { uLight: { value: new THREE.Color(0.3, 0.3, 0.3) }, uFog: { value: MO.sky.fogColor } } });
      this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 16; MO.R.scene.add(this.mesh);
    }
    /* o: x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, kind (0 mist, 1 drop), drag, grav, gy (the floor a drop lands on; a drop with gy spots it) */
    add(o) {
      let i = this.live; if (i >= this.n) i = (Math.random() * this.n) | 0; else this.live++;
      this.p[i * 3] = o.x; this.p[i * 3 + 1] = o.y; this.p[i * 3 + 2] = o.z; this.v[i * 3] = o.vx || 0; this.v[i * 3 + 1] = o.vy || 0; this.v[i * 3 + 2] = o.vz || 0;
      this.life[i] = this.max[i] = o.life || 0.5; this.size[i] = o.size || 0.05; this.grow[i] = o.grow || 0; this.rot[i] = Math.random() * 6.28; this.col[i * 3] = o.r; this.col[i * 3 + 1] = o.g; this.col[i * 3 + 2] = o.b;
      this.a[i] = o.a === undefined ? 1 : o.a; this.kind[i] = o.kind || 0; this.drag[i] = o.drag || 0; this.grav[i] = o.grav || 0; this.gy[i] = o.gy === undefined ? -99 : o.gy;
    }
    update(dt) {
      const p = this.p, v = this.v, P = this.aP.array, D = this.aD.array, C = this.aC.array, Vv = this.aV.array;
      for (let i = 0; i < this.live; i++) {
        this.life[i] -= dt;
        if (this.kind[i] > 0.5 && p[i * 3 + 1] <= this.gy[i] + 0.01 && this.life[i] > 0) { if (this.gy[i] > -50) spot(p[i * 3], this.gy[i], p[i * 3 + 2], this.size[i]); this.life[i] = 0; }      // a drop lands
        if (this.life[i] <= 0) { const l = --this.live; if (i !== l) { for (const k of ['p', 'v', 'col']) { this[k][i * 3] = this[k][l * 3]; this[k][i * 3 + 1] = this[k][l * 3 + 1]; this[k][i * 3 + 2] = this[k][l * 3 + 2]; }
          for (const k of ['life', 'max', 'size', 'grow', 'rot', 'a', 'kind', 'drag', 'grav', 'gy']) this[k][i] = this[k][l]; } i--; continue; }
        const dr = Math.exp(-this.drag[i] * dt); v[i * 3] *= dr; v[i * 3 + 1] = v[i * 3 + 1] * dr - this.grav[i] * dt; v[i * 3 + 2] *= dr;
        p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt; this.size[i] += this.grow[i] * dt;
        const t = this.life[i] / this.max[i], al = this.a[i] * Math.min(1, t * 2.2) * (this.kind[i] > 0.5 ? 1 : Math.min(1, (1 - t) * 12 + 0.25));
        P[i * 3] = p[i * 3]; P[i * 3 + 1] = p[i * 3 + 1]; P[i * 3 + 2] = p[i * 3 + 2]; D[i * 4] = this.size[i]; D[i * 4 + 1] = this.rot[i]; D[i * 4 + 2] = al; D[i * 4 + 3] = this.kind[i];
        C[i * 3] = this.col[i * 3]; C[i * 3 + 1] = this.col[i * 3 + 1]; C[i * 3 + 2] = this.col[i * 3 + 2]; Vv[i * 3] = v[i * 3] * 0.012; Vv[i * 3 + 1] = v[i * 3 + 1] * 0.012; Vv[i * 3 + 2] = v[i * 3 + 2] * 0.012;
      }
      this.geo.instanceCount = this.live; this.aP.needsUpdate = this.aD.needsUpdate = this.aC.needsUpdate = this.aV.needsUpdate = true;
    }
  }

  /* ---------------- blood on the ground and the walls ---------------- */
  /* a ring of quads laid on surfaces, blood lit by the scene's light (the same as the drops in the air): a pool that
     spreads out from under a body (kind 0, growing over d seconds), a spatter where a wound's spray reached a wall (kind 1,
     drops and streaks thrown along the quad's u side), a spot where a drop landed (kind 2) */
  const DV = `attribute vec4 aD; varying vec2 vUv; varying vec4 vD; varying float vDist;
    void main(){ vUv = uv; vD = aD; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const DF = `precision highp float; uniform float uTime; uniform vec3 uLight; varying vec2 vUv; varying vec4 vD; varying float vDist;
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){ float age = uTime - vD.x, kind = vD.y, sd = vD.z * 37.0; vec2 p = vUv; float r = length(p), a = 0.0; vec3 col = vec3(0.24, 0.035, 0.03);
      float n1 = n(p * 2.6 + sd), n2 = n(p * 7.0 - sd), n3 = n(p * 19.0 + sd * 0.5);
      if (kind < 0.5) {      // a pool: a ragged edge that creeps out, lobes where it found low ground, darker and thicker in the middle
        float g = 1.0 - exp(-max(age, 0.0) / vD.w), R = 0.86 * g * (0.72 + 0.4 * n1);
        a = smoothstep(R, R - 0.06, r + (n2 - 0.5) * 0.16 + (n3 - 0.5) * 0.04);
        col = mix(vec3(0.13, 0.024, 0.021), vec3(0.055, 0.010, 0.009), smoothstep(R, R * 0.3, r)); }
      else if (kind < 1.5) {      // a spatter: a blot where most of it struck, streaks and drops thrown on the way it was going (+u)
        float blot = smoothstep(0.3, 0.12, length(vec2(p.x + 0.25, p.y * 1.3)) + (n2 - 0.5) * 0.22);
        float ang = atan(p.y, p.x + 0.45), rad = length(vec2(p.x + 0.45, p.y)), rays = smoothstep(0.75, 0.97, n(vec2(ang * 9.0 + sd, rad * 1.5)));
        float streak = rays * smoothstep(1.05, 0.35, rad) * smoothstep(0.1, 0.3, rad) * smoothstep(0.5, 0.0, abs(ang));
        float drops = smoothstep(0.82, 0.9, n3) * smoothstep(1.0, 0.45, r);
        a = max(blot, max(streak, drops * 0.9)); col = vec3(0.17, 0.027, 0.023); }
      else { a = smoothstep(1.0, 0.55, r + (n2 - 0.5) * 0.45); col = vec3(0.17, 0.028, 0.024); }      // a drop's spot (all three about half as bright since December 2026: they were scarlet by starlight)
      a *= smoothstep(0.0, 0.06, age) * smoothstep(90.0, 60.0, vDist);
      if (a < 0.01) discard;
      gl_FragColor = vec4(col * (uLight * 0.95 + vec3(0.012, 0.004, 0.004)), a * 0.93); }`;
  const DN = 110;
  let parts = null, dmesh = null, dPtr = 0, dCount = 0, ovMat = null, dummy = null, ready = false;
  /* a quad of half-width size on a surface at x, y, z facing (nx, ny, nz), its u side along (ux, uy, uz) laid onto the surface;
     len stretches it along u */
  function decal(x, y, z, nx, ny, nz, size, kind, ux, uy, uz, d, len) {
    if (!ready) return; const g = dmesh.geometry, P = g.attributes.position.array, A = g.attributes.aD.array, i = dPtr; dPtr = (dPtr + 1) % DN; dCount = Math.max(dCount, dPtr === 0 ? DN : dPtr);
    let k = ux * nx + uy * ny + uz * nz; let ax = ux - nx * k, ay = uy - ny * k, az = uz - nz * k, al = Math.hypot(ax, ay, az);
    if (al < 1e-3) { ax = Math.abs(ny) > 0.9 ? 1 : 0; ay = Math.abs(ny) > 0.9 ? 0 : 1; az = 0; k = ax * nx + ay * ny; ax -= nx * k; ay -= ny * k; az -= nz * k; al = Math.hypot(ax, ay, az); }
    ax /= al; ay /= al; az /= al; const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, L = size * (len || 1), off = 0.006 + 0.0015 * (i % 4);
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let c = 0; c < 4; c++) { const u = C[c][0], v = C[c][1], o = (i * 4 + c) * 3;
      P[o] = x + ax * u * L + bx * v * size + nx * off; P[o + 1] = y + ay * u * L + by * v * size + ny * off; P[o + 2] = z + az * u * L + bz * v * size + nz * off;
      A[(i * 4 + c) * 4] = MO.time; A[(i * 4 + c) * 4 + 1] = kind; A[(i * 4 + c) * 4 + 2] = R01(); A[(i * 4 + c) * 4 + 3] = d || 1; }
    g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = true; g.setDrawRange(0, dCount * 6);
  }
  function spot(x, y, z, s) { if (R01() < 0.7) decal(x, y, z, 0, 1, 0, 0.012 + s * 0.9 + R01() * 0.02, 2, 1, 0, 0, 1); }

  /* ---------------- the marks on him ---------------- */
  /* one small skinned mesh per wounded man, made of the triangles of his own figure that lie near a wound (in his rest pose),
     drawn over them: it multiplies what is under it, so a dark wet stain and a hole sit on the cloth or skin in any light.
     Each triangle says which wounds may mark it (aMask): a wound's own bone and its neighbours along the body, so a stain on
     his side never comes out on the arm that hangs beside it. Up to eight wounds a man; a ninth joins the nearest. */
  const OV = `#include <common>
    #include <skinning_pars_vertex>
    attribute float aMask; varying vec3 vRest; varying vec4 vMa; varying vec4 vMb;
    void main(){ vRest = position; int m = int(aMask + 0.5);
      vMa = vec4(float(m & 1), float((m >> 1) & 1), float((m >> 2) & 1), float((m >> 3) & 1)); vMb = vec4(float((m >> 4) & 1), float((m >> 5) & 1), float((m >> 6) & 1), float((m >> 7) & 1));
      #include <skinbase_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
    }`;
  const OF = `precision highp float; uniform vec4 uW[8]; uniform vec4 uQ[8]; uniform float uBlood; varying vec3 vRest; varying vec4 vMa; varying vec4 vMb;
    float h3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    void main(){ vec3 mul = vec3(1.0); float n = n3(vRest * 32.0), m2 = n3(vRest * 88.0 + 3.1);
      for (int k = 0; k < 8; k++) { float on = k < 4 ? vMa[k] : vMb[k - 4]; vec4 w = uW[k], q = uQ[k]; if (on < 0.5 || q.x <= 0.0) continue;
        vec3 d = vRest - w.xyz; d.y *= d.y < 0.0 ? 0.5 : 1.35; float r = length(d), hole = q.x, R = w.w;      // (a stain runs down further than up)
        float stain = R > 0.0 ? smoothstep(R, R * 0.3, r + ((n - 0.5) * 0.55 + (m2 - 0.5) * 0.2) * R) : 0.0;
        float wet = smoothstep(hole * (2.4 + 1.2 * q.y), hole * 0.9, r + (m2 - 0.5) * hole * 0.9);
        float hl = smoothstep(hole, hole * 0.45, r + (m2 - 0.5) * hole * 0.7);
        vec3 c = mix(vec3(1.0), mix(vec3(0.66, 0.63, 0.6), vec3(0.4, 0.1, 0.085), uBlood), stain * (0.55 + 0.45 * uBlood));
        c = mix(c, mix(vec3(0.45, 0.43, 0.41), vec3(0.17, 0.028, 0.024), uBlood), wet * 0.92);
        mul *= mix(c, vec3(0.05, 0.03, 0.025), hl); }
      if (min(mul.r, min(mul.g, mul.b)) > 0.993) discard;
      gl_FragColor = vec4(mul, 1.0); }`;
  const NAMES = ['hips', 'spine', 'chest', 'head', 'lUp', 'lFo', 'lHa', 'rUp', 'rFo', 'rHa', 'lTh', 'lSh', 'lFt', 'rTh', 'rSh', 'rFt'];
  const NEAR = { hips: ['hips', 'spine', 'lTh', 'rTh'], spine: ['hips', 'spine', 'chest'], chest: ['spine', 'chest', 'head'], head: ['head', 'chest'],
    lUp: ['lUp', 'lFo'], lFo: ['lUp', 'lFo', 'lHa'], lHa: ['lFo', 'lHa'], rUp: ['rUp', 'rFo'], rFo: ['rUp', 'rFo', 'rHa'], rHa: ['rFo', 'rHa'],
    lTh: ['hips', 'lTh', 'lSh'], lSh: ['lTh', 'lSh', 'lFt'], lFt: ['lSh', 'lFt'], rTh: ['hips', 'rTh', 'rSh'], rSh: ['rTh', 'rSh', 'rFt'], rFt: ['rSh', 'rFt'] };
  function wd(s) {      // his wounds: the list, his skeleton, and each bone's place in it
    if (s.wd) return s.wd; const sk = s.sh.skeleton, idx = {}; for (const n of NAMES) idx[n] = sk.bones.indexOf(s.b[n]);
    return (s.wd = { list: [], mesh: null, sk: sk, idx: idx, dripT: MO.time + 0.5, dirty: false });
  }
  /* a wound on bone `bone` at the world point x, y, z: kind 0 where a round went in, 1 where it came out, 2 a fragment's nick
     (it goes on him at the next update: rebuild(), once a frame however many rounds struck him). With the way the round went (dx, dy, dz), the mark goes where that line meets his
     figure's surface: the first triangle of that bone or its neighbours it crosses going in, the last coming out. */
  const vd = V();
  function mark(s, bone, x, y, z, kind, dx, dy, dz) {
    const D = wd(s), bi = D.idx[bone]; if (bi === undefined || bi < 0) return;
    M4.copy(s.b[bone].matrixWorld).invert(); v0.set(x, y, z).applyMatrix4(M4); const iv = D.sk.boneInverses[bi].elements;
    if (dx !== undefined && kind !== 2) { vd.set(dx, dy, dz).transformDirection(M4); const sg = kind === 1 ? -1 : 1;      // (in the bone's frame; out of him, the line is followed back from beyond the wound)
      let hx = -1; for (const n of NEAR[bone] || [bone]) { const j = D.idx[n]; if (j < 0) continue;      // (its own bone's triangles and its neighbours': a plate carrier may hang on the chest when the round struck the waist)
        const h = surface(s, j, v0.x - iv[12] - vd.x * 0.35 * sg, v0.y - iv[13] - vd.y * 0.35 * sg, v0.z - iv[14] - vd.z * 0.35 * sg, vd.x * sg, vd.y * sg, vd.z * sg, hx >= 0 ? hx : 0.6); if (h >= 0) hx = h; }
      if (hx >= 0) v0.addScaledVector(vd, (hx - 0.35) * sg); }
    const w = { x: v0.x - iv[12], y: v0.y - iv[13], z: v0.z - iv[14], lx: v0.x, ly: v0.y, lz: v0.z, bone: bone, bi: bi, mask: 0, t0: MO.time, kind: kind,
      hole: (kind === 2 ? 0.006 : bone === 'head' ? 0.007 : kind ? 0.013 : 0.009) * (0.85 + R01() * 0.3), R: (bone === 'head' ? TW.stain.head : kind === 1 ? TW.stain.exit : kind === 2 ? 0.03 : TW.stain.entry) * (0.8 + R01() * 0.45) };
    for (const n of NEAR[bone] || [bone]) { const j = D.idx[n]; if (j >= 0) w.mask |= 1 << j; }
    const L = D.list;
    for (const o of L) if (Math.hypot(o.x - w.x, o.y - w.y, o.z - w.z) < 0.035) { o.R = Math.min(0.16, Math.max(o.R, w.R) * 1.18); o.hole = Math.max(o.hole, w.hole); o.t0 = Math.min(o.t0, MO.time - 0.5); return; }      // (another round in the same place opens the wound)
    if (L.length >= 8) { let k = 0, bd = 1e9; for (let i = 0; i < L.length; i++) { const d = Math.hypot(L[i].x - w.x, L[i].y - w.y, L[i].z - w.z); if (d < bd) { bd = d; k = i; } } L[k].R = Math.min(0.16, L[k].R * 1.15); return; }
    L.push(w);
  }
  /* his figure's triangles by the bone each hangs on, with its middle and size, so a new wound looks only at the triangles on the
     bones it can mark. Made once for each geometry (every man who wears it shares it; 5 to 20 ms for a whole figure, so prime() does it behind the loading
     screen: made at the first hit, it cost a picture just as you hit your first man). Returns the geometries and, for each, its triangles by bone. */
  const TRI = new Map(), NONE = [];
  function part(g) {
    let by = TRI.get(g); if (by) return by; by = []; for (let b = 0; b < 32; b++) by.push([]);
    const pa = g.attributes.position.array, si = g.attributes.skinIndex.array, ix = g.index ? g.index.array : null, nt = (ix ? ix.length : pa.length / 3) / 3;
    for (let t = 0; t < nt; t++) { const a = ix ? ix[t * 3] : t * 3, b = ix ? ix[t * 3 + 1] : t * 3 + 1, c = ix ? ix[t * 3 + 2] : t * 3 + 2, b0 = si[a * 4];
      const cx = (pa[a * 3] + pa[b * 3] + pa[c * 3]) / 3, cy = (pa[a * 3 + 1] + pa[b * 3 + 1] + pa[c * 3 + 1]) / 3, cz = (pa[a * 3 + 2] + pa[b * 3 + 2] + pa[c * 3 + 2]) / 3;
      let r = 0; for (const v of [a, b, c]) r = Math.max(r, Math.hypot(pa[v * 3] - cx, pa[v * 3 + 1] - cy, pa[v * 3 + 2] - cz));
      if (b0 < 32) by[b0].push(t, cx, cy, cz, r); }
    by = by.map((L) => new Float32Array(L)); TRI.set(g, by); return by;
  }
  function tris(s) {
    const D = s.wd, src = []; for (const m of s.group.children) if (m.isSkinnedMesh && m.visible && m !== s.sh && m !== D.mesh && m.geometry.attributes.skinIndex) src.push(m.userData.fine || m.geometry);      // (his full figure, however far off he is)
    return { src: src, by: src.map(part) };
  }
  /* the distance along a line (from o, unit direction d, rest pose) to the first triangle of bone bi it crosses, within max;
     -1 when it crosses none. Triangles too far from the line are passed over by their bounding ball first. */
  function surface(s, bi, ox, oy, oz, dx, dy, dz, max) {
    const T = tris(s); let best = max, hit = false;
    for (let gi = 0; gi < T.src.length; gi++) for (let i = 0, A = T.by[gi][bi] || NONE; i < A.length; i += 5) { const cx = A[i + 1] - ox, cy = A[i + 2] - oy, cz = A[i + 3] - oz, tc = cx * dx + cy * dy + cz * dz, r = A[i + 4];
      if (tc < -r || tc > best + r) continue; const qx = cx - dx * tc, qy = cy - dy * tc, qz = cz - dz * tc; if (qx * qx + qy * qy + qz * qz > r * r) continue;
      const g = T.src[gi], pa = g.attributes.position.array, ix = g.index ? g.index.array : null, t = A[i], a = ix ? ix[t * 3] : t * 3, b = ix ? ix[t * 3 + 1] : t * 3 + 1, c = ix ? ix[t * 3 + 2] : t * 3 + 2;
      const e1x = pa[b * 3] - pa[a * 3], e1y = pa[b * 3 + 1] - pa[a * 3 + 1], e1z = pa[b * 3 + 2] - pa[a * 3 + 2], e2x = pa[c * 3] - pa[a * 3], e2y = pa[c * 3 + 1] - pa[a * 3 + 1], e2z = pa[c * 3 + 2] - pa[a * 3 + 2];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;      // (Moller and Trumbore's test, both faces)
      const iD = 1 / det, sx = ox - pa[a * 3], sy = oy - pa[a * 3 + 1], sz = oz - pa[a * 3 + 2], u = (sx * px + sy * py + sz * pz) * iD; if (u < 0 || u > 1) continue;
      const kx = sy * e1z - sz * e1y, ky = sz * e1x - sx * e1z, kz = sx * e1y - sy * e1x, v = (dx * kx + dy * ky + dz * kz) * iD; if (v < 0 || u + v > 1) continue;
      const tt = (e2x * kx + e2y * ky + e2z * kz) * iD; if (tt > 0 && tt < best) { best = tt; hit = true; } }
    return hit ? best : -1;
  }
  /* the overlay: the triangles of his figure within reach of a wound, and which wounds each may show (once a round, however
     many wounds it made) */
  function rebuild(s) {
    const D = s.wd, L = D.list, T = tris(s), M = T.src.map((g) => new Uint8Array((g.index ? g.index.count : g.attributes.position.count) / 3)), hit = [];
    for (let k = 0; k < L.length; k++) { const w = L[k], reach = w.R * 1.6 + 0.02;
      for (let j = 0; j < 32; j++) { if (!(w.mask & (1 << j))) continue;
        for (let gi = 0; gi < T.src.length; gi++) for (let i = 0, A = T.by[gi][j]; i < A.length; i += 5) { const dx = A[i + 1] - w.x, dy = (A[i + 2] - w.y) * (A[i + 2] < w.y ? 0.5 : 1.35), dz = A[i + 3] - w.z, r = reach + A[i + 4];
          if (dx * dx + dy * dy + dz * dz < r * r) { const t = A[i]; if (!M[gi][t]) hit.push(gi, t); M[gi][t] |= 1 << k; } } } }
    const n = hit.length / 2, P = new Float32Array(n * 9), SI = new Uint16Array(n * 12), SW = new Float32Array(n * 12), MK = new Float32Array(n * 3);
    for (let h = 0; h < n; h++) { const gi = hit[h * 2], t = hit[h * 2 + 1], g = T.src[gi], pa = g.attributes.position.array, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, ix = g.index ? g.index.array : null, mk = M[gi][t];
      for (let j = 0; j < 3; j++) { const v = ix ? ix[t * 3 + j] : t * 3 + j, o = h * 3 + j;
        P[o * 3] = pa[v * 3]; P[o * 3 + 1] = pa[v * 3 + 1]; P[o * 3 + 2] = pa[v * 3 + 2]; for (let q = 0; q < 4; q++) { SI[o * 4 + q] = si[v * 4 + q]; SW[o * 4 + q] = sw[v * 4 + q]; } MK[o] = mk; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); g.setAttribute('aMask', new THREE.BufferAttribute(MK, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
    if (D.mesh) { D.mesh.geometry.dispose(); D.mesh.geometry = g; }
    else { const m = D.mesh = new THREE.SkinnedMesh(g, ovMat); m.bind(D.sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = 4; m.onBeforeRender = () => fill(D); s.group.add(m); }
  }
  /* this man's wounds into the overlay's uniforms, just before he is drawn (the overlay's material is shared) */
  const UW = [], UQ = []; for (let i = 0; i < 8; i++) { UW.push(new THREE.Vector4()); UQ.push(new THREE.Vector4()); }
  function fill(D) {
    const t = MO.time, bl = blood() ? 1 : 0;
    for (let k = 0; k < 8; k++) { const w = D.list[k]; if (!w) { UQ[k].x = 0; continue; } const g = 1 - Math.exp(-(t - w.t0) / TW.stain.grow);
      UW[k].set(w.x, w.y, w.z, bl ? w.R * (0.22 + 0.78 * g) : 0); UQ[k].set(w.hole * (bl ? 1 : 0.8), w.kind === 1 ? 1 : 0, 0, 0); }
    ovMat.uniforms.uBlood.value = bl; ovMat.uniformsNeedUpdate = true;
  }

  /* ---------------- a round through a man ---------------- */
  const BL = [0.32, 0.016, 0.013];      // blood (lit by the sky's light in the shader)
  function mist(x, y, z, dx, dy, dz, n, sz, sp, a) { for (let i = 0; i < n; i++) { const k = 0.3 + R01() * 0.9;
    parts.add({ x: x + rr(0.04), y: y + rr(0.04), z: z + rr(0.04), vx: dx * sp * k + rr(0.6), vy: dy * sp * k + rr(0.5) + 0.15, vz: dz * sp * k + rr(0.6), life: 0.35 + R01() * 0.45, size: sz * (0.6 + R01() * 0.7), grow: sz * 2.2, r: BL[0] * (0.8 + R01() * 0.4), g: BL[1], b: BL[2], a: a || 0.65, drag: 3.2, grav: 0.4 }); } }
  function drops(x, y, z, dx, dy, dz, n, sp, gy, cone) { for (let i = 0; i < n; i++) { const k = 0.35 + R01() * 0.9, c = cone || 0.45;
    parts.add({ x: x, y: y, z: z, vx: (dx + rr(c * 2)) * sp * k, vy: (dy + rr(c * 1.6)) * sp * k + 0.6 + R01() * 0.8, vz: (dz + rr(c * 2)) * sp * k, life: 1.2 + R01() * 0.6, size: 0.008 + R01() * 0.014, r: BL[0] * 1.1, g: BL[1], b: BL[2], a: 0.95, kind: 1, drag: 0.6, grav: 9.8, gy: gy }); } }
  function dust(x, y, z, dx, dy, dz, n, up) { for (let i = 0; i < n; i++) { const g = 0.16 + R01() * 0.04;
    parts.add({ x: x, y: y, z: z, vx: dx * (0.4 + R01()) + rr(0.7), vy: dy * (0.4 + R01()) + rr(0.6) + (up || 0.3), vz: dz * (0.4 + R01()) + rr(0.7), life: 0.5 + R01() * 0.5, size: 0.05 + R01() * 0.05, grow: 0.25, r: g, g: g * 0.92, b: g * 0.84, a: 0.45, drag: 3, grav: -0.15 }); } }
  /* the spray out of a wound reaching a wall behind him: spattered, more the closer it was */
  function spray(x, y, z, dx, dy, dz, big) {
    const d = MO.phys.ray(x, y, z, dx, dy, dz, TW.spray, RH, true) ? RH.t : -1; if (d < 0) return;
    const k = 1 - d / TW.spray, size = (0.16 + 0.22 * (d / TW.spray) + 0.08 * R01()) * (big ? 1.3 : 1);
    decal(RH.x, RH.y, RH.z, RH.nx, RH.ny, RH.nz, size, 1, dx, dy, dz, 1, 1.25 + 0.4 * (1 - k));
  }
  /* blood (or dust) where a round went into a man and out of him, the marks it leaves, and the spray behind him. k: how much
     the round had left; heavy: a rifle round */
  function through(s, Z, dx, dy, dz, k, heavy) {
    const gy = s.y, head = Z.zone === 'head', sz = heavy ? 1.2 : 1;
    if (blood()) {
      mist(Z.x, Z.y, Z.z, -dx, -dy, -dz, 2, 0.05 * sz, 0.8, 0.55); drops(Z.x, Z.y, Z.z, -dx * 0.5 + Z.nx * 0.5, 0.2, -dz * 0.5 + Z.nz * 0.5, 2, 1.4, gy);
      if (!Z.graze) { const n = head ? 7 : 4, out = (0.6 + 0.7 * k) * (heavy ? 1.3 : 1);
        mist(Z.ex, Z.ey, Z.ez, dx, dy, dz, n, (head ? 0.11 : 0.075) * sz, 1.9 * out, head ? 0.75 : 0.62); drops(Z.ex, Z.ey, Z.ez, dx, dy, dz, Math.round((head ? 16 : 9) * sz * (0.6 + 0.4 * k)), 4.2 * out, gy);
        spray(Z.ex, Z.ey, Z.ez, dx, dy, dz, head); }
    } else { dust(Z.x, Z.y, Z.z, -dx, -dy, -dz, 3); if (!Z.graze) dust(Z.ex, Z.ey, Z.ez, dx, dy, dz, 3, 0.2); }
    mark(s, Z.bone, Z.x, Z.y, Z.z, Z.graze ? 2 : 0, dx, dy, dz); if (!Z.graze) mark(s, Z.bone, Z.ex, Z.ey, Z.ez, 1, dx, dy, dz); if (s.wd) s.wd.dirty = true;
  }
  /* The player's round (weapon.js): going (dx, dy, dz) from ox, oy, oz, it strikes eh.e at eh.t (eh.head: in the head; the
     hit test's say), and could go on to far (where it meets the world). Each man it strikes takes the hit (a headshot always
     kills; otherwise G.dmg, less past 60 m, less again for what a man before him took out of it), and shows it. A rifle round
     goes on through the first man into a second, a Thompson round only through an arm or a leg. Returns true when it came
     out of the last man it struck and went on to far, so the wall or ground there takes it as well. */
  Wd.bullet = (eh, ox, oy, oz, dx, dy, dz, far, G) => {
    const A = MO.audio, F = MO.TUNE.enemy.fall, heavy = G.dmg >= 60, PK = TW.pierce[heavy ? 'rifle' : 'smg'];
    let s = eh.e, t = eh.t, head = eh.head, k = 1, n = 0;
    for (;;) {
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, zone = Wd.zone(s, x, y, z, dx, dy, dz, head), Z = ZI, t1 = t + Z.t1;
      const dmg = head ? 999 : Math.max(1, Math.round(G.dmg * (t > 60 ? G.far : 1) * k));
      through(s, Z, dx, dy, dz, k, heavy); A && A.play('hit_flesh', { x: Z.x, y: Z.y, z: Z.z, vol: 0.8 * (0.6 + 0.4 * k) });
      const killed = s.hit(dmg, head, dx, dz, false, { x: Z.x, y: Z.y, z: Z.z, dy: dy, f: F.base + G.dmg * k * F.perDmg, zone: zone, gun: heavy ? 'rifle' : 'smg', fx: true });
      MO.emit('hit', head, killed);
      const go = zone === 'head' ? PK.head : zone === 'chest' || zone === 'gut' ? PK.body : PK.limb;
      if (!go || ++n >= 2) return false;
      k *= go; const nh = MO.enemies.rayHit(ox + dx * t1, oy + dy * t1, oz + dz * t1, dx, dy, dz, far - t1, s);
      if (!nh) return true;
      s = nh.e; t = t1 + nh.t; head = nh.head;
    }
  };
  /* blood and a wound for a hit that did not come through bullet(): a squadmate's round (from where it landed), a blast (its
     fragments nick him on the side toward it). A rifle butt draws no blood. */
  Wd.struck = (s, dmg, head, dx, dz, w, zone) => {
    if (!ready || w.kind === 'melee') return;
    if (w.kind === 'blast') { const bx = w.x === undefined ? s.x : w.x, bz = w.z === undefined ? s.z : w.z;
      for (let i = 0; i < 2 + (R01() * 3 | 0); i++) { const bn = ['chest', 'spine', 'hips', 'lTh', 'rTh', 'lUp', 'rUp', 'lSh', 'rSh'][(R01() * 9) | 0]; at(s, bn, [rr(0.1), rr(0.1), rr(0.1)], v0);
        const ax = v0.x - bx, az = v0.z - bz, al = Math.hypot(ax, az) || 1; mark(s, bn, v0.x - ax / al * 0.08, v0.y, v0.z - az / al * 0.08, 2); }
      if (s.wd) s.wd.dirty = true;
      at(s, 'chest', [0, 0, 0], v0); if (blood()) mist(v0.x, v0.y, v0.z, (s.x - bx) * 0.3, 0.3, (s.z - bz) * 0.3, 3, 0.09, 1.2, 0.5); else dust(v0.x, v0.y, v0.z, 0, 0.5, 0, 4); return; }
    if (w.x === undefined) return;
    const l = Math.hypot(dx, dz) || 1, dy = w.dy || 0; Wd.zone(s, w.x, w.y, w.z, dx / l, dy, dz / l, head); through(s, ZI, dx / l, dy, dz / l, 1, dmg >= 60);
  };
  /* a body has come to rest: blood spreads from under it over a few seconds, under the head for a head wound, else his middle */
  Wd.settle = (s) => {
    if (!ready || !blood() || !s.rag) return; const p = s.rag.p, D = s.wd, hd = !!(s.kill && s.kill.head) || !!(D && D.list.some((w) => w.bone === 'head'));
    const i = hd ? 5 : 2, x = p[i * 3] * 0.8 + (p[0] + p[3]) / 2 * 0.2, z = p[i * 3 + 2] * 0.8 + (p[2] + p[5]) / 2 * 0.2, gy = MO.phys.floor(x, p[i * 3 + 1] + 0.1, z, 0.05);
    const R = (TW.pool.r + R01() * TW.pool.rand) * (hd ? 0.85 : 1) * (s.kill && s.kill.kind === 'blast' ? 0.7 : 1);
    decal(x, gy, z, 0, 1, 0, R, 0, R01() - 0.5, 0, R01() - 0.5, TW.pool.grow * (0.8 + R01() * 0.4));
  };

  /* ---------------- each frame ---------------- */
  const LC = new THREE.Color();
  Wd.update = (dt) => {
    if (!ready) return; parts.update(dt); dmesh.material.uniforms.uTime.value = MO.time;
    for (const s of MO.enemies.list) if (s.wd && s.wd.dirty) { s.wd.dirty = false; rebuild(s); }      // (new wounds onto the overlay, once a frame)
    // the sky's light on the blood (the fill light and a share of the moon or sun)
    const H = MO.sky && MO.sky.hemi, Lt = MO.sky && MO.sky.light; if (H) { LC.copy(H.color).multiplyScalar(H.intensity * 1.1); if (Lt) { const k = Lt.intensity * 0.35; LC.r += Lt.color.r * k; LC.g += Lt.color.g * k; LC.b += Lt.color.b * k; } parts.mat.uniforms.uLight.value.copy(LC); }
    // a man who is hurt and still standing drips from a wound now and then
    if (blood()) for (const s of MO.enemies.list) { const D = s.wd; if (!s.alive || !D || !D.list.length || MO.time < D.dripT || s.hp > (MO.TUNE.enemy.hp[s.kind] || 80) * 0.75) continue;
      D.dripT = MO.time + TW.drip[0] + R01() * TW.drip[1]; const w = D.list[(R01() * D.list.length) | 0]; v0.set(w.lx, w.ly - 0.02, w.lz).applyMatrix4(s.b[w.bone].matrixWorld);
      parts.add({ x: v0.x, y: v0.y, z: v0.z, vx: s.vx * 0.5, vy: -0.2, vz: s.vz * 0.5, life: 1.4, size: 0.008 + R01() * 0.006, r: BL[0], g: BL[1], b: BL[2], a: 0.95, kind: 1, drag: 0.4, grav: 9.8, gy: s.y }); }
  };
  /* a restart: nothing in the air, nothing on the ground, every man's marks gone (their soldiers are about to be taken away) */
  Wd.clear = () => {
    if (!ready) return; parts.live = 0; parts.geo.instanceCount = 0; dPtr = 0; dCount = 0; dmesh.geometry.setDrawRange(0, 0);
    for (const s of MO.enemies.list.concat(MO.enemies.extra)) Wd.forget(s);
  };
  /* behind the loading screen (main.js): the triangles of every loadout this figure carries, hidden ones too (see part()); then, with `fall`, a round
     through him and his fall, unseen, so the browser has met that code before the first man you hit */
  Wd.prime = (s, fall) => {
    if (!ready) return; for (const m of s.group.children) if (m.isSkinnedMesh && m.userData.fine && !m.userData.spare) part(m.userData.fine);
    if (!fall) return; s.group.updateMatrixWorld(true); const k = { x: s.x, y: s.y + 1.25, z: s.z + 0.12, dx: 0, dy: 0, dz: -1, f: 12, kind: 'shot', zone: 'chest', gun: 'smg' };
    for (const zone of ['chest', 'lTh', 'head']) mark(s, zone, k.x, zone === 'head' ? s.y + 1.65 : zone === 'lTh' ? s.y + 0.8 : k.y, k.z, 0, 0, 0, -1); rebuild(s); Wd.forget(s);
    const r = MO.rag.make(s, k); for (let i = 0; i < 45; i++) MO.rag.update(r, s, 0.033);
  };
  Wd.ready = (g) => { part(g); };      // (a surface put on him later, such as an arm band: its triangles are listed now, not at the first hit)
  Wd.made = (g) => g ? TRI.has(g) : TRI.size;      // (tests: how many figures' triangles are ready)
  Wd.forget = (s) => { const D = s.wd; if (!D) return; if (D.mesh) { D.mesh.parent && D.mesh.parent.remove(D.mesh); D.mesh.geometry.dispose(); } s.wd = null; };

  /* made once the renderer and the scene are up. The overlay's shader is built with everything else before play (R.warm draws
     what is hidden too): a stand-in that is never shown keeps it in the scene. */
  MO.on('boot', () => {
    parts = new Pool(420);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DN * 12), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(DN * 8), 2)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(DN * 16), 4));
    const U = g.attributes.uv.array, idx = []; for (let i = 0; i < DN; i++) { U.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } g.setIndex(idx); g.setDrawRange(0, 0);
    const mul = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
    dmesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: DV, fragmentShader: DF, uniforms: { uTime: { value: 0 }, uLight: parts.mat.uniforms.uLight }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }));
    dmesh.frustumCulled = false; dmesh.renderOrder = 6; MO.R.scene.add(dmesh);
    ovMat = new THREE.ShaderMaterial(Object.assign({ vertexShader: OV, fragmentShader: OF, uniforms: { uW: { value: UW }, uQ: { value: UQ }, uBlood: { value: 1 } }, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }, mul));
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0], 3)); dg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4));
    dg.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4)); dg.setAttribute('aMask', new THREE.Float32BufferAttribute([0, 0, 0], 1));
    const bone = new THREE.Bone(); dummy = new THREE.SkinnedMesh(dg, ovMat); dummy.add(bone); dummy.bind(new THREE.Skeleton([bone]), new THREE.Matrix4()); dummy.visible = false; dummy.frustumCulled = false; dummy.position.set(0, -50, 0); MO.R.scene.add(dummy);
    MO.on('reflect', (on) => { parts.mesh.visible = !on; dmesh.visible = !on; });      // (not in the wet ground's mirror: they lie on it)
    ready = true;
  });
  /* fx.js drew a round red puff for every 'flesh' impact; the blood here takes its place (the squad's rounds still call it,
     just before the hit that brings them here) */
  const imp0 = MO.fx && MO.fx.impact; if (imp0) MO.fx.impact = function (x, y, z, nx, ny, nz, tag) { if (tag === 'flesh') return; return imp0.apply(this, arguments); };
})();
