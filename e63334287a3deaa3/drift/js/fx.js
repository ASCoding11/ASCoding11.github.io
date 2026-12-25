/*
 * Slide Squad: smoke, sparks and tyre marks. Each is one mesh with a fixed number of slots that are reused, so eight cars
 * smoking at once cost two draw calls and never more memory.
 */
(function () {
  'use strict';
  const T = window.THREE, DR = window.DR, { clamp } = DR;

  // four soft puffs in one picture, each a pile of blurred blobs so its edge is ragged like smoke
  function puffs() {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d'), r = DR.rand(11);
    for (let k = 0; k < 4; k++) {
      const ox = (k & 1) * S + S / 2, oy = (k >> 1) * S + S / 2; g.save(); g.beginPath(); g.rect(ox - S / 2, oy - S / 2, S, S); g.clip();
      for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.pow(r(), 0.7) * S * 0.27, R = S * (0.09 + 0.13 * r()) * (1 - d / S), x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, R), l = 150 + Math.floor(105 * r()); q.addColorStop(0, `rgba(${l},${l},${l},.24)`); q.addColorStop(0.55, `rgba(${l},${l},${l},.13)`); q.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
      g.restore();
    }
    const t = new T.CanvasTexture(c); t.generateMipmaps = true; return t;
  }

  // ---------- smoke and sparks ----------
  class Smoke {
    constructor(scene, cap) {
      this.cap = cap; this.i = 0; this.live = 0;
      const n = cap, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => { const a = (i + 0.5) * Math.PI / 4, r = 0.80 / Math.cos(Math.PI / 8); return [Math.cos(a) * r, Math.sin(a) * r, 0]; })), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7]); // eight sides, just round the puff: the empty corners of a square cost as much to draw as smoke does
      this.P = new Float32Array(n * 4); this.C = new Float32Array(n * 4); this.R = new Float32Array(n * 3);     // place + size, colour + alpha, turn + kind (0-3 puff, 4 spark) + height of the ground
      this.aP = new T.InstancedBufferAttribute(this.P, 4); this.aC = new T.InstancedBufferAttribute(this.C, 4); this.aR = new T.InstancedBufferAttribute(this.R, 3);
      for (const a of [this.aP, this.aC, this.aR]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('ip', this.aP); g.setAttribute('ic', this.aC); g.setAttribute('ir', this.aR); g.instanceCount = 0;
      this.s = []; for (let k = 0; k < n; k++) this.s.push({ t: 9, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, s0: 0, s1: 0, rot: 0, vr: 0, r: 1, g: 1, b: 1, k: 0 });
      this.U = { map: { value: puffs() }, light: { value: new T.Color(1, 1, 1) }, shade: { value: new T.Color(0.6, 0.65, 0.75) }, fogC: { value: new T.Color(1, 1, 1) }, fogD: { value: new T.Vector2(100, 400) }, expo: { value: 1 } };
      const m = new T.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
        // colours are lit, fogged and tone-mapped (the same ACES curve as the scene) per corner, not per pixel: smoke covers a lot of pixels
        vertexShader: `uniform vec3 light; uniform vec3 shade; uniform vec3 fogC; uniform vec2 fogD; uniform float expo; varying vec3 vL; varying vec3 vS;
          vec3 aces(vec3 c){ c *= expo / 0.6; c = mat3(0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777) * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); c = clamp(mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602) * c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(0.0031308, c)); }
          attribute vec4 ip; attribute vec4 ic; attribute vec3 ir; varying float vG; varying vec2 vU; varying vec4 vC; varying float vK; varying float vY; varying float vF;
          void main(){ vec4 mv = viewMatrix * vec4(ip.xyz, 1.0); float c = cos(ir.x), s = sin(ir.x); vec2 p = position.xy; vec2 q = vec2(p.x*c - p.y*s, p.x*s + p.y*c) * ip.w; vF = -mv.z; vG = (ip.y + viewMatrix[1][0] * q.x + viewMatrix[1][1] * q.y - ir.z) / max(0.25, ip.w * 0.55); mv.xy += q; vU = p * 0.5 + 0.5; vC = ic; vC.a *= smoothstep(1.0, 4.8, -mv.z); float fg = smoothstep(fogD.x, fogD.y, vF); vL = aces(mix(ic.rgb * light, fogC, fg)); vS = aces(mix(ic.rgb * shade, fogC, fg)); vK = ir.y; vY = q.y / max(ip.w, 0.01); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform sampler2D map; varying vec3 vL; varying vec3 vS; varying vec2 vU; varying vec4 vC; varying float vK; varying float vY; varying float vF; varying float vG;
          void main(){ if (vK > 3.5) { float d = length(vU - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.0) * vC.a; gl_FragColor = vec4(vC.rgb * a, 0.0); return; }
            vec2 o = vec2(mod(vK, 2.0), floor(vK * 0.5)) * 0.5; vec4 t = texture2D(map, vU * 0.5 + o); float a = t.a * vC.a * smoothstep(-0.05, 1.0, vG); if (a < 0.004) discard;
            gl_FragColor = vec4(mix(vS, vL, clamp(0.46 + 0.42 * vY + (t.r - 0.80) * 2.6, 0.0, 1.0)) * a, a);
          }` });
      this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; scene.add(this.mesh);
    }
    puff(x, y, z, vx, vy, vz, o) {
      const p = this.s[this.i]; this.i = (this.i + 1) % this.cap; p.t = 0; p.life = o.life; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.a = o.a; p.s0 = o.s0; p.s1 = o.s1; p.rot = Math.random() * 6.28; p.vr = (Math.random() - 0.5) * 1.1; p.r = o.r; p.g = o.g; p.b = o.b; p.k = o.k == null ? Math.floor(Math.random() * 4) : o.k; p.gr = o.gr || 0; p.gy = o.gy == null ? -99 : o.gy; p.drag = o.drag == null ? 1.5 : o.drag;
    }
    spark(x, y, z, n, v, col) { for (let i = 0; i < n; i++) this.puff(x, y, z, v.x + (Math.random() - 0.5) * 7, 1 + Math.random() * 4, v.z + (Math.random() - 0.5) * 7, { life: 0.25 + Math.random() * 0.35, a: 1.6, s0: 0.10, s1: 0.03, r: col ? col[0] : 3, g: col ? col[1] : 1.6, b: col ? col[2] : 0.5, k: 4, gr: 11, drag: 0.4 }); }
    clear() { for (const p of this.s) p.t = 9e9; }
    update(dt) {
      let n = 0; const { P, C, R } = this;
      for (const p of this.s) {
        if (p.t >= p.life) continue; p.t += dt; if (p.t >= p.life) continue; const u = p.t / p.life, d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; if (p.y < 0.03 && p.k === 4) { p.y = 0.03; p.vy *= -0.4; }
        const i = n * 4, s = p.s0 + (p.s1 - p.s0) * (1 - (1 - u) * (1 - u)); P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z; P[i + 3] = s; C[i] = p.r; C[i + 1] = p.g; C[i + 2] = p.b; C[i + 3] = p.a * (p.k === 4 ? 1 - u : Math.min(1, u * 9) * (1 - u) * (1 - u)); R[n * 3] = p.rot; R[n * 3 + 1] = p.k; R[n * 3 + 2] = p.gy; n++;
      }
      this.live = n; this.mesh.geometry.instanceCount = n; if (n) { for (const [a, k] of [[this.aP, 4], [this.aC, 4], [this.aR, 3]]) { if (a.clearUpdateRanges) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); } a.needsUpdate = true; } }
    }
    dispose() { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.U.map.value.dispose(); }
  }

  // ---------- tyre marks: strips of quads laid in a ring; the oldest are taken up when the ring comes round ----------
  class Marks {
    constructor(scene, cap, tint) {
      this.cap = cap; this.i = 0; this.last = new Map(); const g = this.g = new T.BufferGeometry(); this.P = new Float32Array(cap * 12); this.C = new Float32Array(cap * 16);
      const ix = new Uint32Array(cap * 6); for (let i = 0; i < cap; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
      this.aP = new T.BufferAttribute(this.P, 3); this.aC = new T.BufferAttribute(this.C, 4); this.aP.setUsage(T.DynamicDrawUsage); this.aC.setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.aP); g.setAttribute('color', this.aC); g.setIndex(new T.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
      this.mat = new T.MeshBasicMaterial({ color: tint || '#0b0b0d', vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: T.DoubleSide });
      this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh); this.n = 0; this.lo = 1e9; this.hi = -1;
    }
    // one wheel's mark: carries on from where that wheel left it; a = how dark (0 lifts the wheel)
    lay(id, x, y, z, nx, nz, w, a) {
      let l = this.last.get(id); if (a < 0.04) { if (l) l.on = false; return; } if (!l) this.last.set(id, l = { on: false });
      const ax = x - nx * w, az = z - nz * w, bx = x + nx * w, bz = z + nz * w; if (!l.on) { Object.assign(l, { on: true, x, z, y, ax, az, bx, bz, a: 0 }); return; }
      const d = Math.hypot(x - l.x, z - l.z); if (d < 0.28) return; if (d > 5) { l.on = false; return; }
      const i = this.i; this.i = (this.i + 1) % this.cap; this.n = Math.min(this.cap, this.n + 1); this.P.set([l.ax, l.y, l.az, l.bx, l.y, l.bz, ax, y, az, bx, y, bz], i * 12); const C = this.C, o = i * 16; for (let k = 0; k < 4; k++) { C[o + k * 4] = C[o + k * 4 + 1] = C[o + k * 4 + 2] = 1; C[o + k * 4 + 3] = k < 2 ? l.a : a; }
      this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); Object.assign(l, { x, z, y, ax, az, bx, bz, a });
    }
    update() {
      if (this.hi < 0) return; for (const [a, k] of [[this.aP, 12], [this.aC, 16]]) { if (a.clearUpdateRanges) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * k, (this.hi - this.lo + 1) * k); } a.needsUpdate = true; } this.g.setDrawRange(0, this.n * 6); this.lo = 1e9; this.hi = -1;
    }
    clear() { this.n = this.i = 0; this.last.clear(); this.g.setDrawRange(0, 0); }
    dispose() { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.g.dispose(); this.mat.dispose(); }
  }
  // ---------- boost flames: solid shapes on the two exhausts, so they show at any frame rate, day or night ----------
  let fk = null;
  function fireKit() {
    if (fk) return fk;
    const tex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [p, col] of stops) r.addColorStop(p, col); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };
    const flat = (o) => new T.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide }, o));
    const glow = tex([[0, 'rgba(255,255,255,1)'], [0.22, 'rgba(160,225,255,1)'], [0.45, 'rgba(255,170,40,.9)'], [1, 'rgba(255,90,0,0)']]);
    const pool = tex([[0, 'rgba(255,160,60,.8)'], [0.55, 'rgba(255,110,20,.3)'], [1, 'rgba(255,90,0,0)']]);
    // one mesh for both pipes, so the two tongues are always the same length. The shape: narrow at the pipe, a soft belly, a point
    const prof = [[0.12, 0], [0.25, 0.16], [0.23, 0.34], [0.17, 0.55], [0.09, 0.78], [0.005, 1]], pos = [], nor = [], idx = [];
    for (const x of [-0.42, 0.42]) {
      const g = new T.LatheGeometry(prof.map(([r, u]) => new T.Vector2(r, u)), 10); g.rotateX(-Math.PI / 2); g.translate(x, 0, 0);
      const at = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(i + at); g.dispose();
    }
    const tongues = new T.BufferGeometry(); tongues.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); tongues.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); tongues.setIndex(idx);
    // soft edges (fade where the surface turns away, measured against the most it can face the camera from this angle, or the
    // chase camera, nearly end-on, would see nothing), pale at the pipe through orange to nothing at the tip. Part additive: it
    // glows on a dark road and still covers enough of a pale one to be seen
    const mf = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vU; varying float vE; varying float vK; void main(){ vU = -position.z; float cx = sign(position.x) * 0.42, an = atan(position.y, position.x - cx), r = 1.0 + 0.24 * sin(an * 5.0 + vU * 9.0 - uT * 23.0) * sin(an * 2.0 + uT * 11.0 + cx); vec4 mv = modelViewMatrix * vec4(cx + (position.x - cx) * r, position.y * r, position.z, 1.0); vE = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); vK = abs(dot(normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vU; varying float vE; varying float vK; void main(){ float u = clamp(vU, 0.0, 1.0); vec3 c = mix(vec3(1.0, 0.97, 0.85), vec3(1.0, 0.72, 0.16), smoothstep(0.05, 0.32, u)); c = mix(c, vec3(1.0, 0.36, 0.02), smoothstep(0.32, 0.68, u)); c = mix(c, vec3(0.8, 0.12, 0.0), smoothstep(0.68, 1.0, u)); float f = clamp(vE / max(sqrt(max(0.0, 1.0 - vK * vK)), 0.3), 0.0, 1.0); c = mix(c, vec3(1.0, 0.33, 0.0), (1.0 - f) * vK); float a = pow(f, 2.2) * (1.0 - smoothstep(0.25, 1.0, u)); gl_FragColor = vec4(c * min(1.0, a * 1.5), a * 0.75); }' });
    fk = { tongues, mf, ground: new T.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), mg: flat({ map: pool, blending: T.AdditiveBlending }),
      ms: new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, toneMapped: false, fog: false }) };
    return fk;
  }
  // view: a CarView (the car points along +z). calm: steady and smaller
  function fire(view, on, calm) {
    let f = view.fire;
    if (!on) { if (f) f.visible = false; return; }
    if (!f) {
      const k = fireKit(), z = -view.len / 2; f = view.fire = new T.Group(); f.glows = [];
      // tipped up a little: level flames seen from the chase camera look as if they point at the road
      f.flame = new T.Mesh(k.tongues, k.mf); f.flame.position.set(0, 0.42, z + 0.05); f.flame.rotation.x = 0.13; f.flame.renderOrder = 11; f.add(f.flame);
      for (const x of [-0.42, 0.42]) { const s = new T.Sprite(k.ms); s.position.set(x, 0.44, z - 0.16); s.renderOrder = 13; f.glows.push(s); f.add(s); }
      const g = new T.Mesh(k.ground, k.mg); g.position.set(0, 0.06, z - 0.9); g.renderOrder = 4; f.add(g); view.g.add(f);
    }
    f.visible = true;
    const j = calm ? 0.75 : 0.95 + Math.random() * 0.1, w = calm ? 0.85 : 1, d = calm ? 0.3 : 0.36 + Math.random() * 0.04;
    fk.mf.uniforms.uT.value = calm ? 0 : (performance.now() / 1000) % 100;
    f.flame.scale.set(1, w, 1.8 * j); for (const s of f.glows) s.scale.set(d, d, 1);
  }

  window.FX = { Smoke, Marks, fire };
})();
