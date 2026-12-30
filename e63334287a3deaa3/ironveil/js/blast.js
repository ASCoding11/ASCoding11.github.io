/* WWII: Frontline: what an explosion looks like (25 December 2026; test: tests/blast.js). Campaign only: Warzone does not load this file and keeps the older
   one in fx.js, since how much smoke hides is part of a match. Until then every blast was a soft yellow ball with a glowing ring and one even grey puff
   that hung over the grass. A real one is a flash you hardly see, earth thrown up in spikes, dust running out along the ground, and a dirty cloud
   that shoots out, slows at once, and is carried off by the wind. Only the big ones (a charge, a tank, a fuel wagon) have fire to speak of.
     MO.fx.burst(x, y, z, s)   s: 0.8 a grenade, 1 a mortar bomb, 1.5 and up a charge, a tank's shell, a fuel wagon. Called by F.explosion (fx.js), which
                               keeps the shake, the buzz and the marks on the ground
   The puffs are one pool of instanced quads, drawn back to front in one call, premultiplied, so the same puff can glow while it is hot and be smoke when it has
   cooled. Their billows come from one small texture made here; each is lit as a ball would be, by the sky, the sun or moon and the flash, and
   fades out where it meets the ground. */
(function () {
  'use strict';
  const MO = window.MO, F = MO.fx, R01 = Math.random, rr = (a) => (R01() - 0.5) * a, PI = Math.PI;
  const N = F.B = {
    most: [240, 420],             // puffs at once: on low, and otherwise
    flash: 0.055, light: 0.17,    // seconds: the flash itself; how long it lights the ground
    fire: 0.075, big: 0.34,       // how fast a puff loses its glow (seconds to a third of it): a grenade; per size from 1.2 up
    sky: 2.2, sun: 1.3,           // the sky's light and the sun's or moon's on it (the ground also gets the whole sky's reflection: with less than this the smoke is black beside it)
    // what the ground throws up: how much light it gives back (0 to 1), by what it is
    earth: { mud: [0.13, 0.095, 0.065], grass: [0.12, 0.09, 0.06], stone: [0.3, 0.28, 0.25], wood: [0.24, 0.18, 0.12], puddle: [0.24, 0.25, 0.26], snow: [0.75, 0.78, 0.84] }
  };
  /* the billows: round heaps with dark creases between them (the distance to scattered points, three sizes over one another) and, in the last two channels,
     which way they slope. 128 texels across, and it repeats */
  function billows() {
    const n = 128, H = new Float32Array(n * n), G = new Float32Array(n * n), px = new Uint8Array(n * n * 4);
    const heaps = (A, c, k) => { const X = new Float32Array(c * c), Y = new Float32Array(c * c); for (let i = 0; i < c * c; i++) { X[i] = R01(); Y[i] = R01(); }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, cx = u | 0, cy = v | 0; let m = 9;
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = ((cy + j + c) % c) * c + (cx + i + c) % c, dx = cx + i + X[q] - u, dy = cy + j + Y[q] - v, d = dx * dx + dy * dy; if (d < m) m = d; }
        A[y * n + x] += k * Math.max(0, 1 - m); } };
    heaps(H, 4, 0.5); heaps(H, 9, 0.32); heaps(H, 19, 0.18); heaps(G, 14, 0.6); heaps(G, 31, 0.4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, gx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], gy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x];
      px[i * 4] = 255 * Math.min(1, Math.max(0, (H[i] - 0.35) / 0.65)); px[i * 4 + 1] = 255 * Math.min(1, Math.max(0, (G[i] - 0.35) / 0.65)); px[i * 4 + 2] = Math.min(255, Math.max(0, 128 - gx * 640)); px[i * 4 + 3] = Math.min(255, Math.max(0, 128 - gy * 640)); }
    const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  const VS = `attribute vec3 iPos; attribute vec4 iA, iB, iC; attribute vec3 iV; varying vec2 vP; varying vec4 vA, vB, vC; varying vec2 vR; varying float vH, vD;
    void main(){ vec4 mv = viewMatrix * vec4(iPos, 1.0); vec2 c = position.xy; float s = iA.x;
      vB = iB; if (iB.w > 0.0) { vec3 vv = (viewMatrix * vec4(iV, 0.0)).xyz; float l = length(vv.xy); vec2 d = l > 1e-3 ? vv.xy / l : vec2(0.0, 1.0); mv.xyz -= vv * (0.5 - position.y); mv.xy += d * c.y * s + vec2(-d.y, d.x) * -c.x * s; vR = vec2(d.y, -d.x); vB.w = (l + s) / s; }      // a jet of earth: from its foot (iV back from its tip) to its tip
      else { vR = vec2(cos(iA.y), sin(iA.y)); mv.xy += vec2(c.x * vR.x - c.y * vR.y, c.x * vR.y + c.y * vR.x) * s; }
      vH = cameraPosition.y + dot(vec3(viewMatrix[1][0], viewMatrix[1][1], viewMatrix[1][2]), mv.xyz) - iB.z; vD = -mv.z;
      vP = c * 2.0; vA = iA; vC = iC; gl_Position = projectionMatrix * mv; }`;
  /* iA size, turn, how thick, heat; iB seed, how much of it has been eaten away, the ground's height, how many times longer than wide (a jet; else 0); iC colour, the flash on it */
  const FS = `precision highp float; uniform sampler2D uN; uniform vec3 uFog, uSky, uSun, uL, uUp; uniform float uFogD; varying vec2 vP; varying vec4 vA, vB, vC; varying vec2 vR; varying float vH, vD;
    void main(){ float jet = step(0.01, vB.w), r2 = dot(vP, vP), y = vP.y; if (jet > 0.5) { r2 = max(abs(vP.x) / mix(0.95, 0.2, y * 0.5 + 0.5), smoothstep(0.55, 1.0, abs(y))); r2 *= r2; } if (r2 > 1.0) discard;
      vec2 uv = vec2(vP.x, y * mix(1.0, vB.w * 0.6, jet)) * mix(0.24, 0.16, jet) + vec2(vB.x * 7.13, vB.x * 3.77); vec4 t = texture2D(uN, uv), u = texture2D(uN, uv * 2.7 + vB.x);
      float n = t.r * 0.62 + u.g * 0.38, e = 1.0 - sqrt(r2);
      float a = smoothstep(0.0, 0.46, e * 1.25 + (n - 0.62) * mix(1.35, 1.3, jet) - vB.y * 0.95) * vA.z;
      a *= smoothstep(-0.03, min(0.45, vA.x * 0.4), vH) * smoothstep(0.25, 1.3, vD); if (a < 0.004) discard;
      vec2 g = (t.ba - 0.5) * 2.2 + (u.ba - 0.5) * 1.2; vec3 q = normalize(vec3(vP * 0.9 + g, sqrt(1.0 - r2) + 0.3)); vec3 nn = vec3(q.x * vR.x - q.y * vR.y, q.x * vR.y + q.y * vR.x, q.z);
      float df = clamp(dot(nn, uL) * 0.6 + 0.4, 0.0, 1.0), cr = mix(0.35, 1.15, smoothstep(0.1, 0.85, n));      // (the creases are dark)
      vec3 c = vC.rgb * (uSky * (0.62 + 0.38 * dot(nn, uUp)) + uSun * df * df + vec3(1.0, 0.6, 0.3) * vC.a) * cr;
      float k = vA.w * (0.3 + 1.1 * n) * (0.55 + 0.6 * e);
      vec3 h = vec3(1.0, 0.24, 0.035) * 1.5 * smoothstep(0.1, 0.45, k) + vec3(1.0, 0.55, 0.17) * 4.5 * smoothstep(0.38, 0.8, k) + vec3(1.0, 0.86, 0.6) * 8.0 * smoothstep(0.75, 1.15, k);
      float f = 1.0 - exp(-vD * vD * uFogD * uFogD); gl_FragColor = vec4((mix(c, uFog, f) + h * (1.0 - f * 0.5)) * a, a); }`;

  let n = 0, live = 0, P, G, U, mesh, order, dep; const KEY = ['x', 'y', 'z', 'vx', 'vy', 'vz', 't', 'life', 's0', 's1', 'k', 'rot', 'spin', 'a', 'heat', 'cool', 'r', 'g', 'b', 'drag', 'grav', 'seed', 'st', 'fl', 'lit', 'ox', 'oy', 'oz'];
  const init = () => {
    n = N.most[MO.R.Q.name === 'low' ? 0 : 1]; live = 0; P = {}; for (const k of KEY) P[k] = new Float32Array(n); order = new Uint16Array(n); dep = new Float32Array(n);
    const g = G = new THREE.InstancedBufferGeometry(), at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iPos', at(3)); g.setAttribute('iA', at(4)); g.setAttribute('iB', at(4)); g.setAttribute('iC', at(4)); g.setAttribute('iV', at(3)); g.instanceCount = 0;
    U = { uN: { value: billows() }, uFog: { value: MO.sky.fogColor }, uFogD: { value: (MO.mood.fogD || 0.01) * 0.7 }, uSky: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uL: { value: new THREE.Vector3(0, 1, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) } };
    mesh = F.puffs = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    mesh.frustumCulled = false; mesh.renderOrder = 16; MO.R.scene.add(mesh); MO.on('reflect', (on) => { mesh.visible = !on; });
  };
  /* one puff. s0 to s1: its size at birth and when it has spread (most of the way in 1/k seconds); st 1: a jet, from where it began to where it is; heat 0 to 1 and cool, seconds to a third of it */
  const puff = (o) => {
    let i = live; if (i >= n) { let m = -1; for (let j = 0; j < 12; j++) { const q = (R01() * n) | 0, u = P.t[q] / P.life[q]; if (u > m) { m = u; i = q; } } } else live++;
    const set = (k, v) => { P[k][i] = v; }; set('x', o.x); set('y', o.y); set('z', o.z); set('vx', o.vx); set('vy', o.vy); set('vz', o.vz); set('t', 0); set('life', o.life); set('s0', o.s0); set('s1', o.s1); set('k', o.k); set('rot', R01() * 6.283); set('spin', o.spin || 0); set('a', o.a);
    set('heat', o.heat || 0); set('cool', o.cool || 1); set('r', o.c[0] * (o.m || 1)); set('g', o.c[1] * (o.m || 1)); set('b', o.c[2] * (o.m || 1)); set('drag', o.drag); set('grav', o.grav || 0); set('seed', R01()); set('st', o.st || 0); set('fl', o.fl); set('lit', o.lit || 0); set('ox', o.x); set('oy', o.y); set('oz', o.z);
  };
  F.burst = (x, y, z, s) => {
    if (!mesh) return false; const low = MO.R.Q.name === 'low' ? 0.6 : 1, fl = MO.phys.floor(x, y + 0.4, z, 0.2), high = y - fl > 1.6, K = MO.flashK === undefined ? 1 : MO.flashK, hot = 0.65 + 0.35 * K, much = (q) => Math.max(1, Math.round(q * low));
    let kind = fl > 0.1 ? (MO.ground.at(x, z).kind === 'stone' ? 'stone' : 'wood') : MO.ground.at(x, z).kind; if (MO.weather && MO.weather.snowAt && MO.weather.snowAt(x, fl, z, 1)) kind = 'snow';
    const E = N.earth[kind] || N.earth.mud, D = [E[0] * 0.7 + 0.2, E[1] * 0.7 + 0.19, E[2] * 0.7 + 0.18], big = Math.max(0, s - 1.1), cool = N.fire * Math.sqrt(s) + N.big * big, y0 = Math.max(fl + 0.15, y);
    // 1 the flash, and what it does to the ground round it
    F.light(x, y0 + 0.9, z, [1, 0.74, 0.45], 46 * Math.min(1.3, s), 30 * s, N.light); if (big > 0.2) F.light(x, y0 + 2.2 * s, z, [1, 0.45, 0.14], 13 * s, 24 * s, 0.6 + 0.4 * big);
    F.add.add({ x: x, y: y0 + 0.45 * s, z: z, life: N.flash * (1 + big), size: 4.2 * s, r: 9 * K, g: 6.4 * K, b: 3.6 * K, a: 1 });
    for (let i = 0; i < 9; i++) { const a = R01() * 6.283, e = 0.15 + R01() * 1.2, v = (50 + R01() * 50) * s; F.add.add({ x: x, y: y0 + 0.2, z: z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: Math.sin(a) * Math.cos(e) * v, life: 0.05 + R01() * 0.03, size: 0.5 * s, r: 7 * K, g: 4 * K, b: 1.6 * K, kind: 1 }); }
    // 2 the heart of it: burning gas that is smoke a tenth of a second later (longer, and redder, the bigger it is)
    for (let i = much(8 + 12 * Math.min(1, big)); i > 0; i--) { const a = R01() * 6.283, e = R01() * 1.5, v = (5 + R01() * 6) * Math.sqrt(s) / (1 + big * 0.45), w = 0.4 + 0.6 * big; puff({ x: x + rr(w) * s, y: y0 + R01() * (0.5 + big * 0.4) * s, z: z + rr(w) * s, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v * 1.1, vz: Math.sin(a) * Math.cos(e) * v,
      life: 1.0 + R01() * 1.4 + big * 2, s0: 0.5 * s, s1: (1.3 + R01() * 0.7) * s, k: 7 / (1 + big), a: 0.9, heat: (1 + R01() * 0.25) * hot, cool: cool * (0.7 + R01() * 0.7), c: [0.2, 0.185, 0.17], drag: 6 / (1 + big), grav: -0.7 - big, fl: fl, spin: rr(1.4) }); }
    // 3 the cloud: earth and smoke, out at once and then hardly moving
    for (let i = much(17 + 6 * big); i > 0; i--) { const a = R01() * 6.283, e = 0.15 + R01() * 1.35, v = (3 + R01() * 13) * Math.sqrt(s); puff({ x: x + rr(0.6) * s, y: y0 + R01() * 0.4 * s, z: z + rr(0.6) * s, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v * 1.15, vz: Math.sin(a) * Math.cos(e) * v,
      life: 1.7 + R01() * 2.8 + big * 2, s0: 0.5 * s, s1: (1.5 + R01() * 1.3) * s, k: 3.2, a: 0.5 + R01() * 0.25, c: D, m: 0.75 + R01() * 0.5, drag: 4.6, grav: -0.35, fl: fl, spin: rr(0.7), lit: 1.1 * K }); }
    // 4 the big ones burn: a column of black smoke, red at its foot
    if (big > 0.2) for (let i = much(8 + 5 * big); i > 0; i--) puff({ x: x + rr(1.2) * s, y: y0 + R01() * 1.2 * s, z: z + rr(1.2) * s, vx: rr(1.4), vy: 3 + R01() * 4.5 * Math.sqrt(s), vz: rr(1.4), life: 5 + R01() * 5, s0: 0.9 * s, s1: (2.2 + R01() * 1.6) * s, k: 0.7, a: 0.8, heat: (0.75 + R01() * 0.35) * hot, cool: cool * 1.6, c: [0.045, 0.042, 0.04], drag: 0.9, grav: -1.4, fl: fl, spin: rr(0.5) });
    if (!high) {
      // 5 earth thrown up in spikes: jets, thin at the tip, their foot following slowly; they fall back and come apart
      for (let i = much(15); i > 0; i--) { const a = R01() * 6.283, e = 0.7 + R01() * 0.8, v = (9 + R01() * 11) * Math.sqrt(s), cx = Math.cos(a) * Math.cos(e), cz = Math.sin(a) * Math.cos(e), sy = Math.sin(e);
        puff({ x: x + cx * 0.3, y: fl + 0.05, z: z + cz * 0.3, vx: cx * v, vy: sy * v, vz: cz * v, life: 0.85 + R01() * 0.5, s0: 0.35 * s, s1: (0.9 + R01() * 0.6) * s, k: 2.6, a: 0.95, c: E, m: 0.8 + R01() * 0.5, drag: 1.3, grav: 9.8, st: 1, fl: fl, lit: 0.9 * K }); }
      // 6 dust running out along the ground
      for (let i = much(16); i > 0; i--) { const a = i * 2.4 + rr(0.5), v = (8 + R01() * 6) * Math.sqrt(s); puff({ x: x + Math.cos(a) * 0.5, y: fl + 0.18, z: z + Math.sin(a) * 0.5, vx: Math.cos(a) * v, vy: 0.3 + R01() * 0.5, vz: Math.sin(a) * v, life: 1.5 + R01() * 2, s0: 0.45 * s, s1: (1.5 + R01() * 0.8) * s, k: 2.4, a: 0.36, c: E, m: 1.15, drag: 3.8, grav: -0.06, fl: fl, spin: rr(0.5), lit: 1.2 * K }); }
      for (let i = 0; i < 3; i++) puff({ x: x + rr(1.5) * s, y: fl + 0.9 * s, z: z + rr(1.5) * s, vx: rr(2), vy: 0.5, vz: rr(2), life: 5 + R01() * 3, s0: 1.2 * s, s1: (2.6 + R01()) * s, k: 1, a: 0.2, c: D, drag: 1.5, grav: -0.05, fl: fl, spin: rr(0.3) });      // (what hangs in the air after it)
      // 7 clods and stones, up and down again
      const L = Math.min(1.6, F.lit === undefined ? 0.6 : F.lit) * 0.32; for (let i = much(30); i > 0; i--) { const a = R01() * 6.283, e = 0.5 + R01() * 0.95, v = (5 + R01() * 11) * Math.sqrt(s), m = L * (0.5 + R01() * 0.8); F.smoke.add({ x: x + rr(0.6), y: fl + 0.15, z: z + rr(0.6), vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: Math.sin(a) * Math.cos(e) * v, life: 1.8 + R01() * 1.4, size: (0.03 + R01() * R01() * 0.12) * s, r: E[0] * m, g: E[1] * m, b: E[2] * m, a: 1, kind: 3, grav: 9.8, drag: 0.25, spin: rr(16), floor: fl + 0.02 }); }
    }
    // 8 a few glowing splinters, gone in the blink of an eye (a fire's worth from the big ones)
    for (let i = much(16 + 40 * Math.min(1, big)); i > 0; i--) { const a = R01() * 6.283, e = R01() * 1.4, v = (14 + R01() * 26) * Math.sqrt(s); F.add.add({ x: x, y: y0 + 0.2, z: z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: Math.sin(a) * Math.cos(e) * v, life: (0.12 + R01() * 0.3) * (1 + 2 * big), size: 0.045 + R01() * 0.03, r: 5, g: 2.3, b: 0.6, kind: 1, grav: 11, drag: 1.6 }); }
    if (!high) for (let i = 0; i < 4; i++) F.decal(x + rr(1.6) * s, fl, z + rr(1.6) * s, 0, 1, 0, (1.1 + R01() * 1.2) * s, 6);
    return true;
  };

  const v3 = new THREE.Vector3(), W0 = new THREE.Vector3();
  const update = (dt) => {
    if (!mesh) return; if (!live) { G.instanceCount = 0; return; }
    const w = MO.weather && MO.weather.wind || W0, C = MO.R.camera, m = C.matrixWorldInverse.elements;
    for (let i = 0; i < live; i++) {
      P.t[i] += dt; if (P.t[i] >= P.life[i]) { const l = --live; if (i !== l) for (const k of KEY) P[k][i] = P[k][l]; i--; continue; }
      const d = Math.exp(-P.drag[i] * dt), q = P.st[i] > 0 ? 0 : (1 - d) * 0.35; P.vx[i] = P.vx[i] * d + w.x * q; P.vz[i] = P.vz[i] * d + w.z * q; P.vy[i] = P.vy[i] * d - P.grav[i] * dt;
      P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt; P.rot[i] += P.spin[i] * dt * Math.exp(-P.t[i]); if (P.y[i] < P.fl[i] + 0.05 && P.vy[i] < 0) { P.y[i] = P.fl[i] + 0.05; P.vy[i] = 0; P.vx[i] *= 0.6; P.vz[i] *= 0.6; if (P.st[i] > 0) P.vx[i] = P.vz[i] = 0; }
      dep[i] = m[2] * P.x[i] + m[6] * P.y[i] + m[10] * P.z[i]; }
    // the furthest first
    const o = order.subarray(0, live); for (let i = 0; i < live; i++) o[i] = i; o.sort((a, b) => dep[a] - dep[b]);
    const at = G.attributes, pa = at.iPos.array, A = at.iA.array, B = at.iB.array, Q = at.iC.array, V = at.iV.array;
    for (let j = 0; j < live; j++) { const i = o[j], t = P.t[i], u = t / P.life[i], j3 = j * 3, j4 = j * 4;
      pa[j3] = P.x[i]; pa[j3 + 1] = P.y[i]; pa[j3 + 2] = P.z[i]; if (P.st[i] > 0) { const q = 1 - 0.75 * u; V[j3] = (P.x[i] - P.ox[i]) * q; V[j3 + 1] = (P.y[i] - P.oy[i]) * q; V[j3 + 2] = (P.z[i] - P.oz[i]) * q; }
      A[j4] = P.s1[i] - (P.s1[i] - P.s0[i]) * Math.exp(-P.k[i] * t) + (P.st[i] > 0 ? 0 : 0.18 * t * P.s1[i]); A[j4 + 1] = P.rot[i]; A[j4 + 2] = P.a[i] * Math.min(1, t * 40 + 0.35) * (1 - u) * (1 + 0.6 * u); A[j4 + 3] = P.heat[i] * Math.exp(-t / P.cool[i]);
      B[j4] = P.seed[i]; B[j4 + 1] = u * u * 0.75 + u * 0.12; B[j4 + 2] = P.fl[i]; B[j4 + 3] = P.st[i]; Q[j4] = P.r[i]; Q[j4 + 1] = P.g[i]; Q[j4 + 2] = P.b[i]; Q[j4 + 3] = P.lit[i] * Math.exp(-t * 14); }
    G.instanceCount = live; for (const k of ['iPos', 'iA', 'iB', 'iC', 'iV']) at[k].needsUpdate = true;
    const K = MO.sky; if (K.hemi && K.light) { const h = K.hemi, l = K.light; U.uSky.value.set(h.color.r, h.color.g, h.color.b).multiplyScalar(h.intensity / PI * N.sky); U.uSun.value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity / PI * N.sun); U.uL.value.copy(K.moonDir).transformDirection(C.matrixWorldInverse); U.uUp.value.copy(v3.set(0, 1, 0)).transformDirection(C.matrixWorldInverse); }
  };
  F.puffN = () => live;
  const i0 = F.init, u0 = F.update; F.init = () => { i0(); init(); }; F.update = (dt, time) => { u0(dt, time); update(dt); };
})();
