/* WWII: Frontline: the weather and the air (December 2026). What falls, drifts and burns on its own, on fixed budgets:
   - snow, in a snowy mood (sky.js: snowfall): flakes in a box that wraps round the camera, all worked out in the vertex
     shader from a seed, the time and how far the wind has carried them (W.drift, integrated here so a gust never makes
     them jump); a gusting wind drives them, each flutters on its own, and the lamps of the light pool light the ones near
     them, so a floodlight shows a cone of snow. A second, small box close round your eyes holds big wet flakes that
     streak across the view. No snow falls under a roof (MO.props.dry).
   - snow kicked up: powder at your feet on each step on snowy ground (the 'step' event from player.js), a spray while
     you slide, and at soldiers' feet when they run; MO.weather.impact(point, normal) throws powder up where a bullet
     hits snow (fx.js calls it: see the note on W.impact).
   - ash and dust in the air, in a dry mood (ash): specks drifting on the wind, near invisible in the open and bright
     where a lamp or a fire catches them.
   - the fires of wrecks: layered flames (a hot core, tongues torn by rising noise, red tips), embers that stream up and
     away, and a column of thick black smoke, lit orange from below, that rises, spreads and leans with the wind. Each
     has a flickering light from the level's pool (MO.props.lights). Fires listed in MO.props.burning when the level is
     built start with it; MO.weather.fire(x, y, z, s) lights one later (a target that blows: MO.props.burn) and
     MO.weather.unfire(f) puts it out (a checkpoint mends it). A fire far from you is fed less, past 150 m not at all. */
(function () {
  'use strict';
  const MO = window.MO, W = MO.weather = { wind: new THREE.Vector3(), drift: new THREE.Vector3(), gust: 1, fires: [] };
  const R01 = Math.random, rr = (a) => (Math.random() - 0.5) * a, NL = 8, ND = 8;
  let S = null, mood = null, low = false, snowy = false, flakes = [], puffs, flames, smoke, stepFx = 0, slideT = 0, enT = 0, warm = false;
  const amb = new THREE.Vector3(), lp = [], lc = [], ld = [], dry = [], dryY = [];
  for (let i = 0; i < NL; i++) { lp.push(new THREE.Vector3(0, -1e4, 0)); lc.push(new THREE.Vector3()); ld.push(1); }
  for (let i = 0; i < ND; i++) { dry.push(new THREE.Vector4(1e6, 1e6, 1e6, 1e6)); dryY.push(-1e6); }

  /* ---- falling things: snow, and the near layer, and ash. One instanced quad per flake; nothing on the CPU per flake */
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  /* n flakes in a box (x, y, z metres) round the camera; size in metres; fall in metres a second; wk how much of the wind
     carries them; mote: ash (additive, lit mostly by lamps) instead of snow; near and far: where they fade in and out;
     thin: how much narrower than long a streak is drawn, and alpha, how opaque (the near layer: thin, faint streaks) */
  function fall(n, box, size, fallV, wk, mote, near, far, thin, alpha) {
    const g = quad(), seed = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) seed[i] = R01();
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    const u = { uTime: MO.shared.uTime, uDrift: { value: W.drift }, uWind: { value: W.wind }, uBox: { value: new THREE.Vector3(box[0], box[1], box[2]) }, uSize: { value: size }, uFall: { value: fallV }, uWk: { value: wk },
      uAmb: { value: amb }, uLp: { value: lp }, uLc: { value: lc }, uLd: { value: ld }, uDry: { value: dry }, uDryY: { value: dryY }, uNear: { value: near }, uFar: { value: far }, uThin: { value: thin || 1 }, uA: { value: alpha || 1 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: mote ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: u,      // (double-sided: a streak's corners are wound the other way round)
     
      vertexShader: `attribute vec4 aSeed; uniform float uTime, uSize, uFall, uWk, uNear, uFar, uThin, uA; uniform vec3 uDrift, uWind, uBox, uAmb; uniform vec3 uLp[${NL}]; uniform vec3 uLc[${NL}]; uniform float uLd[${NL}]; uniform vec4 uDry[${ND}]; uniform float uDryY[${ND}];
        varying float vA; varying vec2 vUv; varying vec3 vC;
        void main(){ float k = 0.7 + 0.6 * aSeed.w;
          vec3 p = aSeed.xyz * uBox + uDrift * uWk * k + vec3(0.0, -uFall * k * uTime, 0.0);
          p.x += sin(uTime * (1.1 + aSeed.w) + aSeed.y * 40.0) * 0.32; p.z += cos(uTime * (0.9 + aSeed.x) + aSeed.z * 40.0) * 0.32; p.y += sin(uTime * 1.7 + aSeed.x * 30.0) * 0.12;      // each one flutters on its own
          p = mod(p - cameraPosition + 0.5 * uBox, uBox) - 0.5 * uBox + cameraPosition;
          float a = 1.0; for (int i = 0; i < ${ND}; i++) { if (p.x > uDry[i].x && p.x < uDry[i].z && p.z > uDry[i].y && p.z < uDry[i].w && p.y < uDryY[i]) a = 0.0; } if (p.y < 0.0) a = 0.0;
          vec4 mv = viewMatrix * vec4(p, 1.0); float dist = -mv.z;
          vec3 vel = vec3(uWind.x * uWk * k, -uFall * k, uWind.z * uWk * k), vv = (viewMatrix * vec4(vel, 0.0)).xyz; vec2 d = normalize(vv.xy + vec2(1e-5));
          float s = uSize * (0.6 + 0.8 * aSeed.w), w = max(s * uThin, dist * 0.0014), len = max(s, length(vv.xy) * 0.024);      // a streak along its motion, as a camera would catch it; never thinner than about a pixel
          mv.xy += d * position.y * len * 2.0 + vec2(-d.y, d.x) * position.x * w * 2.0; gl_Position = projectionMatrix * mv;
          vec3 c = uAmb * ${mote ? '0.1' : '2.4'}; for (int i = 0; i < ${NL}; i++) { float q = max(0.0, 1.0 - length(uLp[i] - p) / uLd[i]); c += uLc[i] * q * q; }
          vC = c; vUv = position.xy + 0.5;
          vA = a * smoothstep(uNear, uNear * 2.5 + 0.05, dist) * (1.0 - smoothstep(uFar * 0.7, uFar, dist)) * (s * uThin / w) * sqrt(s / len) * 1.7 * uA; }`,
      fragmentShader: `precision highp float; varying float vA; varying vec2 vUv; varying vec3 vC;
        void main(){ vec2 q = vUv - 0.5; float a = smoothstep(0.5, 0.1, length(q * vec2(2.0, 1.0))) * min(1.0, vA);
          ${mote ? 'gl_FragColor = vec4(vC * a * 1.5, 1.0);' : 'if (a < 0.01) discard; gl_FragColor = vec4(vC * 0.9, a * 0.85);'} }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 17; S.add(mesh); flakes.push(mesh); return mesh;
  }

  /* ---- particles simulated on the CPU, in fixed pools: powder (lit, alpha), flames and embers (additive), smoke (alpha) */
  const PV = `uniform float uTurn; attribute vec3 iPos; attribute vec4 iData; attribute vec3 iCol; attribute vec3 iCol2; attribute vec3 iVel; attribute vec2 iX; varying vec2 vUv; varying vec4 vCol; varying vec3 vX; varying float vD;
    void main(){ vec4 mv = viewMatrix * vec4(iPos, 1.0); float s = iData.x, r = iData.y; vec2 c = position.xy;
      if (iX.y > 0.5) { vec3 vv = (viewMatrix * vec4(iVel, 0.0)).xyz; vec2 d = normalize(vv.xy + vec2(1e-5)); mv.xy += d * c.y * (s + length(vv.xy) * 0.035) + vec2(-d.y, d.x) * c.x * max(s * 0.35, -mv.z * 0.0012); }      // an ember: a streak along its motion
      else mv.xy += vec2(c.x * cos(r) - c.y * sin(r), c.x * sin(r) + c.y * cos(r)) * s;
      gl_Position = projectionMatrix * mv; vUv = position.xy + 0.5; vCol = vec4(mix(iCol, iCol2, min(1.0, iData.w * uTurn)), iData.z); vX = vec3(iX, iData.w); vD = -mv.z; }`;
  const NOISE = `float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }`;
  const FLAME = `precision highp float; uniform float uTime; varying vec2 vUv; varying vec4 vCol; varying vec3 vX; ${NOISE}
    void main(){ if (vX.y > 0.5) { float a = pow(max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0), 2.0) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y); gl_FragColor = vec4(vCol.rgb * a * vCol.a, 1.0); return; }
      vec2 p = vUv - vec2(0.5, 0.42); float t = vX.z, sd = vX.x;
      float k = nn(vec2(p.x * 3.2 + sd, p.y * 2.6 - uTime * 2.6 - sd)) * 0.6 + nn(vec2(p.x * 7.5 - sd, p.y * 6.5 - uTime * 4.4)) * 0.4;      // torn by noise that rises through it
      float w = 0.34 * (1.0 - smoothstep(-0.35, 0.52, p.y)) + 0.05;
      float sh = (1.0 - smoothstep(w * 0.55, w * 1.15, abs(p.x) + (k - 0.5) * 0.24)) * smoothstep(-0.44, -0.26, p.y) * (1.0 - smoothstep(0.05, 0.52, p.y + (k - 0.5) * 0.4));
      float heat = sh * (1.0 - 0.75 * t) * (0.75 + 0.5 * k);
      vec3 c = mix(vec3(1.3, 0.2, 0.025), vec3(3.0, 1.15, 0.22), smoothstep(0.1, 0.55, heat)); c = mix(c, vec3(4.2, 3.0, 1.5), smoothstep(0.55, 0.95, heat));      // red at the edges and tips, orange, a white-yellow core
      gl_FragColor = vec4(c * vCol.rgb * sh * vCol.a, 1.0); }`;
  const SMOKE = `precision highp float; uniform vec3 uFog; uniform float uFogD; varying vec2 vUv; varying vec4 vCol; varying vec3 vX; varying float vD; ${NOISE}
    void main(){ vec2 p = vUv - 0.5; float sd = vX.x, k = nn(p * 3.0 + sd) * 0.55 + nn(p * 7.0 - sd * 1.7) * 0.3 + nn(p * 15.0 + sd) * 0.15;
      float a = smoothstep(1.0, 0.22, length(p) * 2.0 + (k - 0.5) * 0.95) * vCol.a;
      if (a < 0.004) discard;
      vec3 c = vCol.rgb * (0.6 + 0.75 * k) * (0.8 + 0.45 * vUv.y);      // billows, a little lighter on top
      float f = 1.0 - exp(-vD * vD * uFogD * uFogD); gl_FragColor = vec4(mix(c, uFog, f), a * smoothstep(0.2, 1.2, vD)); }`;
  class Pool {
    constructor(n, frag, additive, order, uniforms) {
      this.n = n; this.live = 0; const f = (k) => new Float32Array(n * k);
      this.p = f(3); this.v = f(3); this.life = f(1); this.max = f(1); this.size = f(1); this.grow = f(1); this.rot = f(1); this.spin = f(1); this.a = f(1); this.drag = f(1); this.grav = f(1); this.fin = f(1);
      const g = this.geo = quad(), at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
      g.setAttribute('iPos', this.aP = at(3)); g.setAttribute('iData', this.aD = at(4)); g.setAttribute('iCol', this.aC = at(3)); g.setAttribute('iCol2', this.aC2 = at(3)); g.setAttribute('iVel', this.aV = at(3)); g.setAttribute('iX', this.aX = at(2));
      const m = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: Object.assign({ uTurn: { value: 1 } }, uniforms) });
      this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; S.add(this.mesh);
    }
    /* position, velocity, life (s), size and growth (m, m/s), colour at birth and at death, alpha, drag, gravity (negative
       rises), spin, seed, streak (1: an ember), fade in (1) */
    add(x, y, z, vx, vy, vz, life, size, grow, r, g, b, r2, g2, b2, a, drag, grav, spin, streak, fin) {
      let i = this.live; if (i >= this.n) i = (R01() * this.n) | 0; else this.live++;
      const P = this.p, V = this.v, C = this.aC.array, C2 = this.aC2.array, X = this.aX.array;
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz;
      this.life[i] = this.max[i] = life; this.size[i] = size; this.grow[i] = grow; this.rot[i] = R01() * 6.28; this.spin[i] = spin; this.a[i] = a; this.drag[i] = drag; this.grav[i] = grav; this.fin[i] = fin;
      C[i * 3] = r; C[i * 3 + 1] = g; C[i * 3 + 2] = b; C2[i * 3] = r2; C2[i * 3 + 1] = g2; C2[i * 3 + 2] = b2; X[i * 2] = R01() * 9; X[i * 2 + 1] = streak;
    }
    update(dt) {
      const p = this.p, v = this.v, P = this.aP.array, D = this.aD.array, C = this.aC.array, C2 = this.aC2.array, X = this.aX.array, VV = this.aV.array, wx = W.wind.x, wz = W.wind.z;
      for (let i = 0; i < this.live; i++) {
        this.life[i] -= dt;
        if (this.life[i] <= 0) { const l = --this.live; if (i !== l) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = p[l * 3 + k]; v[i * 3 + k] = v[l * 3 + k]; C[i * 3 + k] = C[l * 3 + k]; C2[i * 3 + k] = C2[l * 3 + k]; }
          X[i * 2] = X[l * 2]; X[i * 2 + 1] = X[l * 2 + 1]; this.life[i] = this.life[l]; this.max[i] = this.max[l]; this.size[i] = this.size[l]; this.grow[i] = this.grow[l]; this.rot[i] = this.rot[l]; this.spin[i] = this.spin[l]; this.a[i] = this.a[l]; this.drag[i] = this.drag[l]; this.grav[i] = this.grav[l]; this.fin[i] = this.fin[l]; } i--; continue; }
        const dr = Math.exp(-this.drag[i] * dt), wk = 1 - dr;      // drag pulls toward the wind, not toward still air
        v[i * 3] = v[i * 3] * dr + wx * wk; v[i * 3 + 1] = v[i * 3 + 1] * dr - this.grav[i] * dt; v[i * 3 + 2] = v[i * 3 + 2] * dr + wz * wk;
        p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
        if (p[i * 3 + 1] < 0.02 && this.grav[i] > 0) { p[i * 3 + 1] = 0.02; v[i * 3 + 1] = 0; v[i * 3] *= 0.4; v[i * 3 + 2] *= 0.4; }
        this.size[i] = Math.max(0.005, this.size[i] + this.grow[i] * dt); this.rot[i] += this.spin[i] * dt;
        const t = 1 - this.life[i] / this.max[i], al = this.a[i] * (this.fin[i] ? Math.min(1, t * 5) * Math.min(1, (1 - t) * 2.2) : Math.min(1, (1 - t) * 3));
        P[i * 3] = p[i * 3]; P[i * 3 + 1] = p[i * 3 + 1]; P[i * 3 + 2] = p[i * 3 + 2]; D[i * 4] = this.size[i]; D[i * 4 + 1] = this.rot[i]; D[i * 4 + 2] = al; D[i * 4 + 3] = t;
        VV[i * 3] = v[i * 3]; VV[i * 3 + 1] = v[i * 3 + 1]; VV[i * 3 + 2] = v[i * 3 + 2];
      }
      this.geo.instanceCount = this.live; this.aP.needsUpdate = this.aD.needsUpdate = this.aC.needsUpdate = this.aC2.needsUpdate = this.aV.needsUpdate = this.aX.needsUpdate = true;
    }
  }

  W.init = (def) => {
    S = MO.R.scene; mood = MO.mood; low = MO.R.Q.name === 'low'; snowy = !!mood.snow; flakes.length = 0; W.fires.length = 0;
    const wv = mood.wind || [1.5, 0, 0.5]; W.base = new THREE.Vector3(wv[0], wv[1], wv[2]); W.wind.copy(W.base); W.drift.set(0, 0, 0);
    const k = low ? 0.45 : MO.R.Q.name === 'medium' ? 0.7 : 1;
    if (mood.snowfall) { fall(Math.round(7000 * k * mood.snowfall), [38, 24, 38], 0.03, 1.15, 1, false, 0.35, 24);
      fall(Math.round(420 * k * mood.snowfall), [7, 5, 7], 0.03, 1.6, 1.35, false, 0.12, 3.2, 0.4, 0.45); }      // the near layer: flakes streaking past your eyes, thin and faint (drawn whole and opaque they looked like saucers)
    if (mood.ash) fall(Math.round(1800 * k * mood.ash), [30, 14, 30], 0.007, 0.12, 0.55, true, 0.4, 18);
    const fu = { uTime: MO.shared.uTime }, su = { uFog: { value: MO.sky.fogColor }, uFogD: { value: mood.fogD || 0.01 }, uTurn: { value: 2.2 } };      // (uTurn: how much sooner than its life the smoke loses the fire's glow: dark by half way up)
    puffs = new Pool(low ? 220 : 340, SMOKE, false, 16, { uFog: { value: MO.sky.fogColor }, uFogD: { value: (mood.fogD || 0.01) * 0.6 } });
    flames = new Pool(low ? 420 : 640, FLAME, true, 21, fu); smoke = new Pool(low ? 300 : 460, SMOKE, false, 15, su);
    for (const f of MO.props.burning) W.fire(f.x, f.y, f.z, f.s, f); warm = W.fires.length > 0;
    // no snow under the first eight roofs (MO.props.dry), up to their ceilings
    for (let i = 0; i < ND; i++) { const d = MO.props.dry[i]; if (d) { dry[i].set(d.minX, d.minZ, d.maxX, d.maxZ); dryY[i] = d.y !== undefined ? d.y : d.maxY - 1; } else { dry[i].set(1e6, 1e6, 1e6, 1e6); dryY[i] = -1e6; } }
    MO.on('reflect', (on) => { for (const m of flakes) m.visible = !on; flames.mesh.visible = !on; puffs.mesh.visible = !on; });
  };

  /* a fire: x, y, z, size s (1 a car; 2 a lorry or a tank wagon). o.light false: no light (one is already there); o.smoke:
     how thick the column is (1 unless given). Returns the fire, for W.unfire */
  W.fire = (x, y, z, s, o) => { o = o || {};
    const f = { x: x, y: y, z: z, s: s, sm: o.smoke === undefined ? 1 : o.smoke, ft: 0, et: 0, st: 0, light: null, t: R01() * 9, roof: 1e9 };
    for (const d of MO.props.dry) if (x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ && y < d.maxY) f.roof = Math.min(f.roof, d.y !== undefined ? d.y : d.maxY - 1);      // under a roof: the smoke stays under it
    if (o.light !== false) { f.light = { x: x, y: y + 0.9 + 0.4 * s, z: z, c: [1, 0.46, 0.13], i: 3.2 + 1.6 * s, d: 9 + 6 * s, flicker: 1 }; MO.props.lights.push(f.light); if (MO.level.relight) MO.level.relight(); }
    W.fires.push(f); return f; };
  W.unfire = (f) => { if (!f) return; const i = W.fires.indexOf(f); if (i >= 0) W.fires.splice(i, 1);
    if (f.light) { const j = MO.props.lights.indexOf(f.light); if (j >= 0) MO.props.lights.splice(j, 1); f.light.off = true; if (MO.level.relight) MO.level.relight(); } };

  /* is there snow lying at this point? (on the ground, or on something that faces up; not under a roof, not on water) */
  W.snowAt = (x, y, z, ny) => { if (!snowy) return false; if (y > 0.25 && !(ny > 0.6)) return false;
    for (const d of MO.props.dry) if (x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ && y < (d.y !== undefined ? d.y : d.maxY - 1)) return false;
    return y > 0.25 || MO.ground.at(x, z).water < 0.3; };
  /* snow thrown up: at a point, k how hard (1 a footstep), dirx, dirz which way it goes */
  function powder(x, y, z, k, dx, dz) { const c = amb, l = 0.75;
    for (let i = 0, n = Math.round(3 + 4 * k); i < n; i++) puffs.add(x + rr(0.3), y + 0.03 + R01() * 0.08, z + rr(0.3), dx * (0.4 + R01()) * k + rr(0.8) * k, (0.5 + R01() * 1.1) * k, dz * (0.4 + R01()) * k + rr(0.8) * k,
      0.5 + R01() * 0.6 * k, (0.1 + R01() * 0.14) * (0.7 + 0.5 * k), 0.5 + 0.4 * k, c.x * 3 + 0.03, c.y * 3 + 0.034, c.z * 3 + 0.04, c.x * 2.4 + 0.02, c.y * 2.4 + 0.024, c.z * 2.4 + 0.03, l, 2.4, 1.2, rr(2), 0, 1); }
  /* fx.js: a bullet that hits snow at point p (x, y, z) with surface normal nrm throws up a burst of powder, a plume that
     hangs and drifts, and glints. Returns true if it did (there was snow there), so the caller can leave out its dust. */
  W.impact = (p, nrm) => { const x = p.x, y = p.y, z = p.z, nx = nrm ? nrm.x : 0, ny = nrm ? nrm.y : 1, nz = nrm ? nrm.z : 0;
    if (!puffs || !W.snowAt(x, y, z, ny)) return false;
    const c = amb, br = 3.2;
    for (let i = 0; i < 16; i++) { const sp = 1.5 + R01() * 4; puffs.add(x, y + 0.04, z, nx * sp + rr(2.8), ny * sp * 0.7 + 1.0 + R01() * 3.2, nz * sp + rr(2.8), 0.7 + R01() * 1.0, 0.1 + R01() * 0.16, 1.3, c.x * br + 0.03, c.y * br + 0.034, c.z * br + 0.04, c.x * 2.6 + 0.02, c.y * 2.6 + 0.024, c.z * 2.6 + 0.03, 0.8, 3.2, 3.5, rr(3), 0, 1); }
    for (let i = 0; i < 4; i++) puffs.add(x + rr(0.25), y + 0.15 + i * 0.22, z + rr(0.25), nx * 0.4 + rr(0.4), 0.5 + R01() * 0.7, nz * 0.4 + rr(0.4), 1.8 + R01() * 1.2, 0.3 + i * 0.1, 0.85, c.x * br + 0.03, c.y * br + 0.034, c.z * br + 0.04, c.x * 2.4, c.y * 2.4, c.z * 2.4, 0.55, 1.4, 0.15, rr(0.8), 0, 1);
    for (let i = 0; i < 6; i++) flames.add(x, y + 0.05, z, nx * 2 + rr(3), 1.5 + R01() * 3, nz * 2 + rr(3), 0.25 + R01() * 0.3, 0.012, 0, 0.9, 0.95, 1.05, 0.4, 0.45, 0.5, 1, 1.5, 6, 0, 1, 0);
    return true; };
  /* a blast on snow (a grenade, a shell): a big white burst round the dark one */
  W.blast = (x, z, s) => { if (!puffs || !W.snowAt(x, 0, z, 1)) return false; const c = amb; s = s || 1;
    for (let i = 0; i < 22; i++) { const a = R01() * 6.28, sp = (3 + R01() * 7) * s; puffs.add(x + rr(1), 0.2, z + rr(1), Math.cos(a) * sp, (2 + R01() * 6) * s, Math.sin(a) * sp, 1.2 + R01() * 1.5, (0.3 + R01() * 0.5) * s, 1.2 * s, c.x * 3.2 + 0.03, c.y * 3.2 + 0.034, c.z * 3.2 + 0.04, c.x * 2.4, c.y * 2.4, c.z * 2.4, 0.7, 1.8, 3, rr(1), 0, 1); }
    return true; };

  MO.on('step', (kind, loud) => { if (!snowy || !puffs) return; const P = MO.player; if (!W.snowAt(P.pos.x, P.pos.y, P.pos.z, 1)) return;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), k = 0.6 + 0.8 * (loud || 0.5);
    powder(P.pos.x + fx * 0.45, P.pos.y, P.pos.z + fz * 0.45, k, fx, fz); stepFx++; });

  /* breath in the cold (second pass, the winter map): a faint puff in front of your face every few seconds, quicker when
     you have been running, and from the mouths of the men near you; lit like the powder, carried off by the wind */
  let breathT = 1.5, breathN = 0;
  const breath = (x, y, z, fx, fz, k, sp) => { const c = amb, l = 2.6; sp = sp || 1;      // (sp: how fast it leaves the mouth: yours faster, so it is seen as it drifts off; the puffs fade in from 1.2 m)
    for (let i = 0; i < 3; i++) puffs.add(x + fx * (0.05 + i * 0.04), y - 0.02 * i, z + fz * (0.05 + i * 0.04), fx * (0.35 + R01() * 0.25) * sp, 0.06 + R01() * 0.1, fz * (0.35 + R01() * 0.25) * sp,
      0.9 + R01() * 0.5, 0.05 + i * 0.02, 0.32 * k, c.x * l + 0.02, c.y * l + 0.024, c.z * l + 0.03, c.x * l, c.y * l, c.z * l, 0.16 * k, 1.6, -0.02, rr(0.6), 0, 1); };
  const breatheAll = (list, pp) => { if (!list) return;
    for (let i = 0; i < list.length; i++) { const s = list[i]; if (!s || !s.alive || R01() > 0.28) continue; const d = Math.hypot(s.x - pp.x, s.z - pp.z); if (d > 22 || d < 1) continue;
      const fx = Math.sin(s.h || 0), fz = Math.cos(s.h || 0); breath(s.x + fx * 0.22, (s.y || 0) + 1.58 - 0.5 * (s.crouch || 0), s.z + fz * 0.22, fx, fz, 1); } };
  const kickAll = (list, pp) => { if (!list) return;      // (no closure made per call: this runs eight times a second)
    for (let i = 0; i < list.length; i++) { const s = list[i]; if (!s || !s.alive || !(s.speed > 1.3) || (s.y || 0) > 0.3) continue;
      const d = Math.hypot(s.x - pp.x, s.z - pp.z); if (d > 40 || R01() > s.speed * 0.13) continue; if (!W.snowAt(s.x, 0, s.z, 1)) continue; powder(s.x, 0, s.z, 0.8, rr(1), rr(1)); } };

  /* the fires: flames, embers and smoke, fed less the farther they are */
  function burn(dt, pp) {
    for (const f of W.fires) { const d = Math.hypot(f.x - pp.x, f.z - pp.z); if (d > 150) continue; const s = f.s, nearK = d < 70 ? 1 : 0.45;
      f.ft += dt * 40 * s * nearK; f.et += dt * 7 * s * nearK; f.st += dt * (d < 90 ? 10 : 5) * f.sm * (0.6 + 0.4 * s); f.t += dt;
      while (f.ft > 1) { f.ft -= 1; const core = R01() < 0.3, sz = (core ? 0.45 : 0.75 + R01() * 0.55) * s, up = (core ? 0.9 : 1.3 + R01() * 1.3) * Math.sqrt(s);
        flames.add(f.x + rr(core ? 0.5 : 1.0) * s, f.y + R01() * 0.25 * s, f.z + rr(core ? 0.5 : 1.0) * s, rr(0.4), up, rr(0.4), core ? 0.3 + R01() * 0.2 : 0.45 + R01() * 0.45, sz, -0.35 * s, 1, 1, 1, 0.8, 0.7, 0.6, 0.95, 1.2, -0.6, rr(1.5), 0, 1); }
      while (f.et > 1) { f.et -= 1; flames.add(f.x + rr(0.8) * s, f.y + 0.4 * s, f.z + rr(0.8) * s, rr(2.2), 2.4 + R01() * 3.5, rr(2.2), 1.4 + R01() * 2.0, 0.025, 0, 4.2, 1.7, 0.35, 2.2, 0.5, 0.08, 1, 0.6, -0.5, 0, 1, 0); }
      while (f.st > 1) { f.st -= 1; const inside = f.roof < 1e8, life = inside ? 2.5 + R01() * 1.5 : 7 + R01() * 5, up = inside ? Math.max(0.1, (f.roof - f.y - 0.6) / life) : 1.3 + R01() * 0.9;
        smoke.add(f.x + rr(0.7) * s, f.y + (0.9 + R01() * 0.5) * s * (inside ? 0.4 : 1), f.z + rr(0.7) * s, rr(0.4), up, rr(0.4), life, (0.9 + R01() * 0.5) * s * (inside ? 0.5 : 1), (inside ? 0.25 : 0.6 + R01() * 0.4) * (0.7 + 0.3 * s), 0.2, 0.1, 0.045, 0.045, 0.043, 0.046, (inside ? 0.35 : 0.72) * f.sm, inside ? 0.12 : 0.35, inside ? 0 : -0.12, rr(0.35), 0, 1); } }
  }
  W.update = (dt, time) => {
    if (!S || !puffs) return;
    // the wind: the mood's, in gusts (and a slow swing of its heading)
    const g = 0.62 + 0.3 * Math.sin(time * 0.37) * Math.sin(time * 0.83 + 1.1) + 0.32 * Math.max(0, Math.sin(time * 0.21 + 0.4)) ** 3, sw = 0.25 * Math.sin(time * 0.05);
    W.gust = g; W.wind.set((W.base.x * Math.cos(sw) - W.base.z * Math.sin(sw)) * g, W.base.y, (W.base.x * Math.sin(sw) + W.base.z * Math.cos(sw)) * g);
    W.drift.addScaledVector(W.wind, dt);
    if (Math.abs(W.drift.x) > 1e5 || Math.abs(W.drift.z) > 1e5) W.drift.set(0, 0, 0);
    // what lights the air: the night's own light, and the lamps of the pool
    const sk = MO.sky, h = sk.hemi, L = sk.light; amb.set(h.color.r * h.intensity * 0.5 + L.color.r * L.intensity * 0.08, h.color.g * h.intensity * 0.5 + L.color.g * L.intensity * 0.08, h.color.b * h.intensity * 0.5 + L.color.b * L.intensity * 0.08);
    const pool = MO.level.lights || [];
    for (let i = 0; i < NL; i++) { const l = pool[i]; if (l && l.intensity > 0.01) { lp[i].copy(l.position); lc[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * 0.12); ld[i] = l.distance * 1.3 || 10; } else { lp[i].set(0, -1e4, 0); lc[i].set(0, 0, 0); ld[i] = 1; } }
    const P = MO.player, pp = P.pos;
    // snow: a spray while you slide; soldiers running through it kick it up
    if (snowy) {
      if (P.slideT > 0 && P.grounded && W.snowAt(pp.x, pp.y, pp.z, 1)) { slideT -= dt; if (slideT <= 0) { slideT = 0.05; powder(pp.x - Math.sin(P.yaw) * 0.6, pp.y, pp.z - Math.cos(P.yaw) * 0.6, 1.3, -Math.sin(P.yaw), -Math.cos(P.yaw)); } }
      enT -= dt; if (enT <= 0) { enT = 0.12; kickAll(MO.enemies.list, pp); kickAll(MO.squad && MO.squad.list, pp); }
      breathT -= dt * (P.sprintK > 0.5 ? 1.7 : 1); if (breathT <= 0 && P.alive !== false) { breathT = 2.8 + R01() * 1.4; const cam = MO.R.camera, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
        breath(cam.position.x + fx * 0.45, cam.position.y - 0.14, cam.position.z + fz * 0.45, fx, fz, 0.9, 2.2); if (++breathN % 2 === 0) { breatheAll(MO.enemies.list, pp); breatheAll(MO.squad && MO.squad.list, pp); } } }
    // what was burning when the mission opened has burned for a while: its smoke is already up (until December 2026 it began
    // with none, and for the first seconds the glider's was a round orange ball in the sky)
    if (warm) { warm = false; for (let i = 0; i < 45; i++) { burn(0.2, pp); flames.update(0.2); smoke.update(0.2); } }
    burn(dt, pp);
    puffs.update(dt); flames.update(dt); smoke.update(dt);
  };
})();
