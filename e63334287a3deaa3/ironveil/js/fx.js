/* WWII: Frontline: effects, on fixed budgets. Background effects (rain) run entirely in a vertex shader with no state
   on the CPU. Gameplay effects (sparks, smoke, tracers, splashes, fire, chips) are pools of instanced quads simulated
   on the CPU: one additive, one lit and alpha-blended (smoke and dust, and solid chips and splinters that fall and
   bounce). Plus a ring of bullet holes and scorch marks, bouncing brass, three point lights shared by every flash, and
   the picture's own shake, added after the shot so it never moves where rounds go. */
(function () {
  'use strict';
  const MO = window.MO, F = MO.fx = { shake: 0 }, NDRY = 8;      // NDRY: how many roofed boxes the rain leaves out (MO.props.dry; the first eight)
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  /* kinds: 0 a billboard (a puff, a glow), 1 a streak stretched along its motion (sparks, tracers, drops), 2 flat on the
     ground (a ring), 3 a solid chip (stone, earth, glass), 4 a splinter (a chip drawn long and thin); and in the glowing pool only,
     5 and 6, a soldier's muzzle flash (F.flash): tongues round the muzzle, seen as far as you are in front of it, and the flame
     thrown forward, which lies along the barrel in depth too, so from the front it is only its end. A streak's sides are
     laid out the other way round from its corners, and a ring faces down, so both come out back to front: the pools (and
     the rain) draw both sides. Until December 2026 they drew only the front, so no streak or ring had ever been drawn:
     no tracers, sparks, spray or rain (checked: 0 pixels changed with the rain on or off). */
  const PV = `attribute vec3 iPos; attribute vec4 iData; attribute vec4 iCol; attribute vec3 iVel; varying vec2 vUv; varying vec4 vCol; varying float vKind; varying float vD; varying float vSeed;
    void main(){ vec4 mv = viewMatrix * vec4(iPos, 1.0); float s = iData.x, r = iData.y, k = iData.w; vec2 c = position.xy;
      if (k > 1.5 && k < 2.5) { mv = viewMatrix * vec4(iPos + vec3(c.x, 0.0, c.y) * s, 1.0); }                 // flat on the ground
      else if (k > 0.5 && k < 1.5) { vec3 vv = (viewMatrix * vec4(iVel, 0.0)).xyz; vec2 d = normalize(vv.xy + vec2(1e-5)); mv.xy += d * c.y * s * (1.0 + length(vv)) + vec2(-d.y, d.x) * c.x * max(s * 0.22, -mv.z * 0.0012); }   // stretched along its motion
      else if (k > 5.5) { vec3 e = normalize((viewMatrix * vec4(iVel, 0.0)).xyz); vec2 d = normalize(e.xy + vec2(1e-5)); mv.xyz += e * (c.y + 0.5) * s; mv.xy += vec2(-d.y, d.x) * c.x * s * 0.45; }   // a flame out of the muzzle
      else { if (k > 3.5 && k < 4.5) c.x *= 0.24; mv.xy += vec2(c.x * cos(r) - c.y * sin(r), c.x * sin(r) + c.y * cos(r)) * s; }
      gl_Position = projectionMatrix * mv; vUv = position.xy + 0.5; vCol = vec4(iCol.rgb, iData.z); vKind = k; vD = k > 4.5 ? abs(normalize((viewMatrix * vec4(iVel, 0.0)).xyz + vec3(0.0, 0.0, 1e-5)).z) : -mv.z; vSeed = iCol.a; }`;      // (vD of a flash: 1 when its muzzle points at you or away, 0 seen from the side)
  class Pool {
    constructor(n, additive) {
      this.n = n; this.live = 0; const f = (k) => new Float32Array(n * k);
      this.p = f(3); this.v = f(3); this.life = f(1); this.max = f(1); this.size = f(1); this.grow = f(1); this.rot = f(1); this.spin = f(1); this.col = f(3); this.a = f(1); this.kind = f(1); this.drag = f(1); this.grav = f(1); this.fade = f(1); this.fl = f(1); this.seed = f(1);
      const g = this.geo = quad(); const at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
      g.setAttribute('iPos', this.aP = at(3)); g.setAttribute('iData', this.aD = at(4)); g.setAttribute('iCol', this.aC = at(4)); g.setAttribute('iVel', this.aV = at(3));
      const m = new THREE.ShaderMaterial({ vertexShader: PV, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uFog: { value: MO.sky.fogColor } },
        fragmentShader: additive ? `precision highp float; varying vec2 vUv; varying vec4 vCol; varying float vKind; varying float vD; varying float vSeed;
          float h(float n){ return fract(sin(n * 91.7 + vSeed * 311.7) * 43758.5); }
          float n1(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
          void main(){ float d = length(vUv - 0.5) * 2.0;
            if (vKind > 4.5) { float a = 0.0;      // the same burning gas as your own flash (weapon.js, burn), plainer
              if (vKind > 5.5) { float x = vUv.y / (0.55 + 0.45 * h(61.0)), y = (vUv.x - 0.5) * 2.0 + 0.4 * x * (n1(x * 8.0 + 40.0) - 0.5), w = (0.2 + 1.4 * x) * (1.0 - x) * (0.75 + 0.5 * n1(vUv.y * 12.0 + 71.0)) + 1e-4;
                a = step(x, 1.0) * smoothstep(w, w * 0.1, abs(y)) * max(0.0, 1.0 - x) * smoothstep(0.0, 0.05, x) * 1.2; }
              else { vec2 q = (vUv - 0.5) * 2.0; for (int i = 0; i < 5; i++) { float k = float(i), an = (k + 0.85 * h(k + 1.0)) * 1.2566, ln = 0.35 + 0.65 * h(k + 11.0) * h(k + 17.0), wd = 0.11 + 0.13 * h(k + 23.0); vec2 e = vec2(cos(an), sin(an)); float x = dot(q, e) / ln, y = dot(q, vec2(-e.y, e.x)), w = wd * (0.35 + 1.5 * x) * (1.0 - x) + 1e-4;
                  a += step(0.0, x) * step(x, 1.0) * smoothstep(w, w * 0.15, abs(y)) * (1.0 - x); }
                a = a * smoothstep(0.15, 0.8, vD) * smoothstep(1.0, 0.8, d) + 1.4 * exp(-d * d * 30.0) + 0.22 * exp(-d * d * 5.0) * smoothstep(1.0, 0.6, d); }
              a = min(a, 1.4); gl_FragColor = vec4(mix(vec3(2.6, 0.75, 0.12), vec3(6.0, 4.3, 2.1), smoothstep(0.25, 1.0, a)) * a * vCol.rgb * vCol.a, 1.0); return; }
            float a = vKind > 1.5 ? smoothstep(0.16, 0.0, abs(d - 0.78)) : (vKind > 0.5 ? pow(max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0), 2.0) * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.55, vUv.y) : pow(max(0.0, 1.0 - d), 2.2));
            gl_FragColor = vec4(vCol.rgb * a * vCol.a, 1.0); }`
          : `precision highp float; varying vec2 vUv; varying vec4 vCol; varying float vD; varying float vKind; varying float vSeed; uniform vec3 uFog;
          float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          void main(){ float fg = 1.0 - exp(-vD * vD * 0.00011); vec2 q = vUv - 0.5;
            if (vKind > 2.5) {      // a chip or a splinter: solid, its outline broken, lit from above
              float a;
              if (vKind > 3.5) a = step(abs(q.x), 0.5 * (1.0 - pow(abs(q.y) * 2.0, 1.6)));
              else { float an = atan(q.y, q.x); a = smoothstep(0.43, 0.37, length(q) + 0.09 * sin(an * 3.0 + vSeed * 40.0) + 0.06 * sin(an * 5.0 + vSeed * 17.0)); }
              if (a < 0.5) discard;
              vec3 c = vCol.rgb * (0.55 + 0.9 * (vUv.y * 0.7 + 0.3 * vSeed)); gl_FragColor = vec4(mix(c, uFog, fg), min(1.0, vCol.a * 1.5)); return; }
            float d = length(q) * 2.0; float a = smoothstep(1.0, 0.15, d + 0.45 * (n(vUv * 4.0 + vCol.a * 7.0 + vSeed * 13.0) - 0.5) + 0.2 * (n(vUv * 9.0 + vSeed * 5.0) - 0.5)) * vCol.a;
            vec3 c = vCol.rgb * (0.75 + 0.5 * (vUv.y)); gl_FragColor = vec4(mix(c, uFog, fg), a * smoothstep(0.15, 0.7, vD)); }` });
      this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 20 : 15; MO.R.scene.add(this.mesh);
    }
    /* o: x,y,z, vx,vy,vz, life, size, grow, r,g,b, a, kind (above), drag, grav, spin, fade (1 = fade in too), floor (the
       height it lands and bounces on, if it falls; 0.02 unless given) */
    add(o) {
      let i = this.live; if (i >= this.n) { i = (Math.random() * this.n) | 0; } else this.live++;
      this.p[i * 3] = o.x; this.p[i * 3 + 1] = o.y; this.p[i * 3 + 2] = o.z; this.v[i * 3] = o.vx || 0; this.v[i * 3 + 1] = o.vy || 0; this.v[i * 3 + 2] = o.vz || 0;
      this.life[i] = this.max[i] = o.life || 1; this.size[i] = o.size || 0.1; this.grow[i] = o.grow || 0; this.rot[i] = Math.random() * 6.28; this.spin[i] = o.spin || 0;
      this.col[i * 3] = o.r; this.col[i * 3 + 1] = o.g; this.col[i * 3 + 2] = o.b; this.a[i] = o.a === undefined ? 1 : o.a; this.kind[i] = o.kind || 0; this.drag[i] = o.drag || 0; this.grav[i] = o.grav || 0; this.fade[i] = o.fade || 0;
      this.fl[i] = o.floor === undefined ? 0.02 : o.floor; this.seed[i] = Math.random();
    }
    update(dt) {
      const p = this.p, v = this.v, P = this.aP.array, D = this.aD.array, C = this.aC.array, V = this.aV.array;
      for (let i = 0; i < this.live; i++) {
        this.life[i] -= dt;
        if (this.life[i] <= 0) { const l = --this.live; if (i !== l) { for (const k of ['p', 'v', 'col']) { this[k][i * 3] = this[k][l * 3]; this[k][i * 3 + 1] = this[k][l * 3 + 1]; this[k][i * 3 + 2] = this[k][l * 3 + 2]; }
          for (const k of ['life', 'max', 'size', 'grow', 'rot', 'spin', 'a', 'kind', 'drag', 'grav', 'fade', 'fl', 'seed']) this[k][i] = this[k][l]; } i--; continue; }
        const dr = Math.exp(-this.drag[i] * dt); v[i * 3] *= dr; v[i * 3 + 1] = v[i * 3 + 1] * dr - this.grav[i] * dt; v[i * 3 + 2] *= dr;
        p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
        if (this.grav[i] > 0 && p[i * 3 + 1] < this.fl[i] && (this.kind[i] < 1.5 || this.kind[i] > 2.5)) { p[i * 3 + 1] = this.fl[i]; v[i * 3 + 1] *= -0.3; v[i * 3] *= 0.5; v[i * 3 + 2] *= 0.5; this.spin[i] *= 0.5; }
        this.size[i] += this.grow[i] * dt; this.rot[i] += this.spin[i] * dt;
        const t = this.life[i] / this.max[i], al = this.a[i] * (this.fade[i] ? Math.min(1, (1 - t) * 6) * Math.min(1, t * 1.6) : Math.min(1, t * 2.5));
        P[i * 3] = p[i * 3]; P[i * 3 + 1] = p[i * 3 + 1]; P[i * 3 + 2] = p[i * 3 + 2]; D[i * 4] = this.size[i]; D[i * 4 + 1] = this.rot[i]; D[i * 4 + 2] = al; D[i * 4 + 3] = this.kind[i];
        C[i * 4] = this.col[i * 3]; C[i * 4 + 1] = this.col[i * 3 + 1]; C[i * 4 + 2] = this.col[i * 3 + 2]; C[i * 4 + 3] = this.seed[i]; V[i * 3] = v[i * 3] * 0.012; V[i * 3 + 1] = v[i * 3 + 1] * 0.012; V[i * 3 + 2] = v[i * 3 + 2] * 0.012;
      }
      this.geo.instanceCount = this.live; this.aP.needsUpdate = this.aD.needsUpdate = this.aC.needsUpdate = this.aV.needsUpdate = true;
    }
  }
  const rr = (a) => (Math.random() - 0.5) * a, R01 = Math.random;
  let add, smoke, gsm, rain, decals, shells, lights = [], dPtr = 0;

  /* Bullet holes (December 2026: they stay, and each surface marks its own way). DN marks in one mesh, the newest taking
     the place of the oldest, which fades out first. Each is a small square laid on the surface with world up as its up, so
     the light inside a crater comes from above (and wood's splinters run along the boards); its pattern is turned at
     random in the shader. A mark scales what is under it by a factor (alpha: under 1 a hole, over 1 the paler fresh
     stone, wood or steel; the frame is floating point, so it lightens), so it takes the wall's own light, and adds a
     little of that fresh material lit by the sky's fill (uAmb, F.amb), so a mark on a wall in shadow still shows; by
     moonlight a mark is dim, in daylight bright. Styles: 0 stone, brick or
     concrete (a dark hole in a crater of fresh broken stone, chipped at its edge, grit round it), 1 wood (a hole torn along
     the grain with pale splinters), 2 metal (a dent: a dark middle, a bright ring where it was struck, a grey smear of
     lead), 3 earth (a dark damp scar), 4 plaster (a hole in a halo of white powder), 5 glass (a star of cracks), 6 a
     blast's scorch. */
  const DN = 240, DSTYLE = { stone: 0, concrete: 0, brick: 0, cobble: 0, slate: 0, wood: 1, planks: 1, metal: 2, dirt: 3, mud: 3, sand: 3, grass: 3, plaster: 4, glass: 5 };
  const DV = `attribute vec4 aD; uniform float uHead; uniform float uN; varying vec2 vUv; varying vec4 vD; varying float vF; varying float vDist;
    void main(){ vUv = uv; vD = aD; vF = smoothstep(0.0, 24.0, mod(aD.z - uHead + uN, uN)) * aD.w; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const DF = `precision highp float; varying vec2 vUv; varying vec4 vD; varying float vF; varying float vDist; uniform float uAmb;
    float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      float st = vD.x, sd = vD.y, ra = st > 0.5 && st < 1.5 ? 1.5708 + (sd - 0.5) * 0.4 : sd * 6.2832; vec2 q = vUv - 0.5, p = mat2(cos(ra), -sin(ra), sin(ra), cos(ra)) * q;
      float d = length(q) * 2.0, up = q.y / max(length(q), 1e-3), mul = 1.0; vec3 add = vec3(0.0);
      vec2 dir = p / max(length(p), 1e-4); float ang = vn(dir * 2.6 + sd * 17.0), ang2 = vn(dir * 6.0 + sd * 29.0);      // noise round the mark (no seam, unlike an angle)
      if (st < 0.5 || (st > 3.5 && st < 4.5)) {      // stone (and plaster: a hole in white powder)
        bool pl = st > 3.5;
        float rim = (pl ? 0.62 : 0.46) + 0.3 * (ang - 0.5) + 0.14 * (ang2 - 0.5) + 0.08 * (vn(p * 13.0 + sd * 31.0) - 0.5);
        float crater = smoothstep(rim, rim - 0.06, d), hole = smoothstep(0.25, 0.16, d + 0.1 * (ang2 - 0.5) + 0.05 * (vn(p * 15.0 + sd) - 0.5)), wall = crater * (1.0 - hole);
        float mott = 0.75 + 0.5 * vn(p * 30.0 + sd * 9.0) - 0.35 * step(0.82, vn(p * 52.0 + sd * 3.0)), lit = 1.0 - 0.5 * up * smoothstep(0.55, 0.2, d);
        mul = mix(mul, (pl ? 2.6 : 1.9) * mott * lit, wall); add += (pl ? vec3(0.32, 0.31, 0.29) : vec3(0.15, 0.145, 0.135)) * mott * lit * wall;
        mul *= mix(1.0, 0.05, hole);
        float grit = step(0.8, vn(p * 46.0 + sd * 7.0)) * smoothstep(1.0, rim, d) * (1.0 - crater); mul *= 1.0 - 0.5 * grit;
        mul *= 1.0 - (pl ? 0.08 : 0.3) * smoothstep(0.98, rim + 0.04, d) * (1.0 - crater);      // a dark ring of grit and lead round it
        if (!pl) for (int i = 0; i < 3; i++) { float ca = sd * 9.0 + float(i) * 2.1; vec2 cd = vec2(cos(ca), sin(ca)); float cl = abs(dot(p, vec2(-cd.y, cd.x))) * 2.0;
          mul *= 1.0 - 0.55 * smoothstep(0.012, 0.0, cl) * step(0.0, dot(p, cd)) * smoothstep(rim + 0.3, rim, d) * (1.0 - hole); }
      } else if (st < 1.5) {                         // wood: split along the grain (the mark's up runs along the boards), pale torn fibres of uneven length
        float fy = floor(p.y * 30.0), len = 0.32 + 0.55 * h2(vec2(fy, sd * 13.0)) * (0.4 + 0.6 * h2(vec2(fy + 3.1, sd))), fib = 0.6 + 0.6 * h2(vec2(fy, sd * 7.0));
        float spl = smoothstep(len, len - 0.08, abs(p.x) * 2.0 - 0.1) * smoothstep(0.52, 0.36, abs(p.y) * 2.0 + 0.12 * (ang - 0.5)) * step(0.18, h2(vec2(fy + 7.0, sd)));
        float hole = smoothstep(0.24, 0.15, length(vec2(p.x * 0.8, p.y * 1.2)) * 2.0 * 0.5 + 0.05 * (ang2 - 0.5) + 0.02);
        mul = mix(mul, 2.1 * fib, spl * (1.0 - hole)); add += vec3(0.13, 0.085, 0.045) * fib * spl * (1.0 - hole); mul *= mix(1.0, 0.05, hole);
        mul *= 1.0 - 0.25 * smoothstep(0.7, 0.3, d) * (1.0 - spl) * (1.0 - hole);
      } else if (st < 2.5) {                         // metal: a round dent, bright where it was struck, a grey splash of lead round it
        float r = 0.32 + 0.06 * (ang - 0.5);
        float core = smoothstep(r * 0.55, r * 0.35, d), ring = smoothstep(r * 0.4, r * 0.7, d) * smoothstep(r * 1.1, r * 0.82, d);
        float splash = smoothstep(0.95, 0.35, d + 0.35 * (ang2 - 0.5) + 0.25 * (vn(dir * 14.0 + sd * 5.0) - 0.5)) * (1.0 - core) * (1.0 - ring);
        mul = mix(mul, 0.62, splash); add += vec3(0.09) * splash;
        mul = mix(mul, 2.8 * (1.0 - 0.35 * up), ring); add += vec3(0.3, 0.3, 0.29) * ring; mul *= mix(1.0, 0.25, core);
      } else if (st < 3.5) {                         // earth: a dark, damp scar
        float k = smoothstep(0.9, 0.35, d + 0.35 * (vn(p * 6.0 + sd * 11.0) - 0.5));
        mul *= mix(1.0, 0.5, k) * mix(1.0, 0.6, smoothstep(0.3, 0.1, d + 0.1 * vn(p * 20.0)));
      } else if (st < 5.5) {                         // glass: a star of cracks round a small hole
        float c = 0.0;
        for (int i = 0; i < 7; i++) { float ca = sd * 13.0 + float(i) * 0.9 + 0.4 * sin(float(i) * 7.3 + sd * 5.0), ln = 0.55 + 0.4 * fract(sin(float(i) * 12.9 + sd * 7.0) * 43758.5);
          vec2 cd = vec2(cos(ca), sin(ca)); c = max(c, smoothstep(0.016, 0.0, abs(dot(p, vec2(-cd.y, cd.x))) * 2.0) * step(0.0, dot(p, cd)) * smoothstep(ln, ln - 0.1, d)); }
        c = max(c, smoothstep(0.014, 0.0, abs(d - 0.3 - 0.05 * (ang - 0.5))) * 0.7);
        mul = mix(mul, 2.4, c); add += vec3(0.32, 0.34, 0.36) * c; mul *= mix(1.0, 0.15, smoothstep(0.1, 0.05, d));
      } else {                                       // a blast's scorch
        mul *= mix(1.0, 0.14, smoothstep(1.0, 0.25, d + 0.4 * (vn(p * 4.0 + sd * 3.0) - 0.5) + 0.12 * (vn(p * 15.0) - 0.5)) * 0.92);
      }
      float a = vF * smoothstep(1.0, 0.9, d) * exp(-vDist * vDist * 0.00011);      // fades out when old, at its edge and into the fog
      gl_FragColor = vec4(add * uAmb * a, mix(1.0, mul, a)); }`;

  F.init = () => {
    const S = MO.R.scene;
    add = F.add = new Pool(1100, true); smoke = F.smoke = new Pool(760, false);
    gsm = F.gunSmoke = new Pool(64, false); gsm.mesh.layers.set(1);      // smoke off your own hot barrel: drawn by the gun's camera, so it rises from the muzzle as you see it
    // --- rain: every drop's position is a function of a seed and the time, wrapped in a box around the camera
    const n = Math.max(1, Math.floor(9000 * MO.R.Q.rain * MO.mood.rain)), g = quad(), seed = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) seed[i] = Math.random();
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    const dry = []; for (let i = 0; i < NDRY; i++) dry.push(new THREE.Vector4(1e6, 1e6, 1e6, 1e6));
    rain = F.rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: MO.shared.uTime, uDry: { value: dry }, uDryY: { value: 6 }, uK: { value: 1 }, uPy: { value: 0.0028 } },
      vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform vec4 uDry[${NDRY}]; uniform float uDryY, uPy; varying float vA; varying vec2 vUv;
        void main(){ vec3 box = vec3(30.0, 20.0, 30.0), vel = vec3(2.6, -(17.0 + 5.0 * aSeed.w), 0.9);
          vec3 p = aSeed.xyz * box + vel * uTime; p = mod(p - cameraPosition + 0.5 * box, box) - 0.5 * box + cameraPosition;
          float a = 1.0; for (int i = 0; i < ${NDRY}; i++) { if (p.x > uDry[i].x && p.x < uDry[i].z && p.z > uDry[i].y && p.z < uDry[i].w && p.y < uDryY) a = 0.0; } if (p.y < 0.0) a = 0.0;
          vec4 mv = viewMatrix * vec4(p, 1.0); vec3 vv = (viewMatrix * vec4(normalize(vel), 0.0)).xyz; vec2 d = normalize(vv.xy + vec2(1e-5));
          float len = 0.38 + 0.25 * aSeed.w, w = max(0.006, -mv.z * uPy * 1.5 / projectionMatrix[1][1]);      // (never thinner than a pixel and a half, and fainter for it: thinner, a drop was a dotted line)
          mv.xy += d * position.y * len + vec2(-d.y, d.x) * position.x * w; gl_Position = projectionMatrix * mv;
          vA = a * (0.006 / w) * smoothstep(0.3, 1.4, -mv.z) * smoothstep(15.0, 9.0, -mv.z) * (0.5 + 0.5 * aSeed.w); vUv = position.xy + 0.5; }`,
      fragmentShader: 'precision highp float; uniform float uK; varying float vA; varying vec2 vUv; void main(){ float a = max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.6, vUv.y); gl_FragColor = vec4(vec3(0.42, 0.52, 0.7) * a * vA * 0.48 * uK, 1.0); }' }));
    // (max, above: at the edge of a thin streak the card works vUv out just past the side of it, where this went below nothing and took light away: a row of black dots down every drop until 25 December 2026)
    rain.frustumCulled = false; rain.renderOrder = 18; S.add(rain);      // (0.4 of the brightness it was written with, December 2026, when it first drew at all: the world was to look less wet; 0.32 since 25 December 2026, when the black dots that had cancelled part of it went)
    MO.on('reflect', (on) => { rain.visible = !on; add.mesh.visible = !on; });
    // --- bullet holes and scorch marks (DN, above)
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DN * 12), 3)); dg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(DN * 8), 2)); dg.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(DN * 16), 4));
    const idx = []; for (let i = 0; i < DN; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); dg.setIndex(idx);
    decals = F.decals = new THREE.Mesh(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: DV, fragmentShader: DF,
      uniforms: { uHead: { value: 0 }, uN: { value: DN }, uAmb: { value: 0.5 } }, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor }));
    decals.frustumCulled = false; decals.renderOrder = 5; decals.userData.n = DN; S.add(decals);
    /* --- spent brass, in the shape of what was fired (F.shell): the Thompson's short .45, the rifles' long bottlenecked .30-06 and the M1's
       empty clip. A Builder material takes its shade from the model's own colours, and a model with none is drawn black: until 25 December
       2026 every case was one, a black block. So each has them: white, dark down its open mouth. */
    const tint = (g, f) => { const q = g.attributes.position, c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) c.fill(f(q.getX(i), q.getY(i), q.getZ(i), i), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
    const brass = (pts, len) => { const g = MO.lathe(pts, 10), n = pts.length; tint(g, (x, y, z, i) => (i % n >= n - 2 ? 0.04 : i % n >= n - 3 ? 0.5 : 1)); g.translate(0, -len / 2, 0); return g; };      // (the last two points are the inside)
    const clip = MO.extrude([[-0.0115, -0.012], [0.0115, -0.012], [0.0115, 0.012], [0.0095, 0.012], [0.0095, -0.01], [-0.0095, -0.01], [-0.0095, 0.012], [-0.0115, 0.012]], 0.034); tint(clip, () => 1);
    const kinds = [[brass([[0, 0], [0.006, 0], [0.006, 0.0012], [0.0051, 0.0016], [0.0051, 0.0026], [0.006, 0.0034], [0.006, 0.0228], [0.0054, 0.0228], [0.0052, 0.004], [0, 0.004]], 0.0228), 'brass', 40],
      [brass([[0, 0], [0.006, 0], [0.006, 0.0012], [0.0052, 0.0017], [0.0052, 0.003], [0.006, 0.004], [0.0056, 0.0495], [0.0043, 0.0538], [0.0043, 0.0633], [0.0038, 0.0633], [0.0037, 0.05], [0, 0.05]], 0.0633), 'brass', 24], [clip, 'steel', 4]];
    shells = F.shells = kinds.map((k) => { const m = new THREE.InstancedMesh(k[0], MO.mat(k[1]), k[2]), s = []; m.frustumCulled = false; m.visible = false;
      for (let i = 0; i < k[2]; i++) s.push({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), life: 0, b: 0 }); m.userData = { i: 0, s: s }; S.add(m); return m; });
    for (let i = 0; i < (MO.R.Q.name === 'low' ? 2 : 3); i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.layers.enableAll(); l.userData = { t: 0, d: 1, i: 0, gk: 1 }; S.add(l); lights.push(l); }
    dPtr = 0;
  };
  F.setDry = (boxes) => { const u = rain.material.uniforms.uDry.value; for (let i = 0; i < NDRY; i++) { const b = boxes[i]; if (b) u[i].set(b.minX, b.minZ, b.maxX, b.maxZ); else u[i].set(1e6, 1e6, 1e6, 1e6); } };
  /* a short flash of light: x, y, z, [r,g,b], intensity, reach, seconds, and how much of it your gun and hands get (1
     unless given; see F.forGun) */
  F.light = (x, y, z, c, i, d, dur, gk) => { i *= MO.flashK || 1;      // (Settings, Softer flashes: every flash of light is dimmed)
    // a free light, else the one closest to going out (from 2 to 5 December 2026 this search sat inside the comment above, so
    // every flash took the first light and put out the one before)
    let best = lights[0]; for (const l of lights) if (l.userData.t <= 0) { best = l; break; } else if (l.userData.t < best.userData.t) best = l;
    best.position.set(x, y, z); best.color.setRGB(c[0], c[1], c[2]); best.distance = d; best.userData.t = best.userData.d = dur; best.userData.i = i; best.userData.gk = gk === undefined ? 1 : gk; best.intensity = i; };
  /* render.js calls this around the gun's own pass (on, then off). Your own muzzle flash is half a metre from the receiver, so
     at full strength it lit the gun and hands like polished gold with a white glare on every shot (until December 2026); the
     world still gets all of it, the gun only its gk share */
  F.forGun = (on) => { for (const l of lights) { const u = l.userData;
    if (on) { if (u.gk < 1 && l.intensity > 0) { u.full = l.intensity; l.intensity *= u.gk; u.cut = 1; } } else if (u.cut) { l.intensity = u.full; u.cut = 0; } } };
  const M4 = new THREE.Matrix4(), T = new THREE.Vector3(), B = new THREE.Vector3(), Nn = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), E = new THREE.Euler(), dq = new THREE.Quaternion();
  const CORNER = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  /* a mark on a surface: where, the surface's normal, its half size in metres, and its style (DSTYLE, above; a number
     style, or a surface's tag; anything else is stone), and how strong (0-1, 1 unless given) */
  F.decal = (x, y, z, nx, ny, nz, size, style, k) => {
    const g = decals.geometry, P = g.attributes.position.array, U = g.attributes.uv.array, A = g.attributes.aD.array, i = dPtr; dPtr = (dPtr + 1) % DN;
    const st = typeof style === 'number' ? style : (DSTYLE[style] === undefined ? 0 : DSTYLE[style]);
    // up on the mark is world up laid on the surface (on the ground, any way)
    Nn.set(nx, ny, nz).normalize(); if (Math.abs(Nn.y) > 0.92) T.set(1, 0, 0); else T.set(0, 1, 0).addScaledVector(Nn, -Nn.y).normalize().cross(Nn); B.crossVectors(Nn, T);
    const sd = R01();
    for (let c = 0; c < 4; c++) { const u = CORNER[c][0] * size, v = CORNER[c][1] * size, o = (i * 4 + c) * 3;
      P[o] = x + T.x * u + B.x * v + Nn.x * 0.004; P[o + 1] = y + T.y * u + B.y * v + Nn.y * 0.004; P[o + 2] = z + T.z * u + B.z * v + Nn.z * 0.004;
      U[(i * 4 + c) * 2] = (CORNER[c][0] + 1) / 2; U[(i * 4 + c) * 2 + 1] = (CORNER[c][1] + 1) / 2; const a = (i * 4 + c) * 4; A[a] = st; A[a + 1] = sd; A[a + 2] = i; A[a + 3] = k === undefined ? 1 : k; }
    g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = g.attributes.aD.needsUpdate = true; decals.material.uniforms.uHead.value = dPtr;
  };
  /* a case thrown out: from where, how fast, and which (0 a pistol round's, 1 a rifle round's, 2 the M1's clip) */
  F.shell = (x, y, z, vx, vy, vz, kind) => { const u = shells[kind || 0].userData, s = u.s[u.i]; u.i = (u.i + 1) % u.s.length; s.p.set(x, y, z); s.v.set(vx, vy, vz); s.w.set(rr(30), rr(30), rr(30)); s.life = 6; s.b = 0; };
  /* a soldier's muzzle flash, new every shot: x, y, z his muzzle, dx, dy, dz the way it points, k its size (1 a rifle's: tongues half a
     metre across, a flame as long), n puffs of smoke (none past 45 m). Past 12 m it swells to 0.9 m, so it is as easy
     to see as it ever was: it is how you tell where he is. (Until 25 December 2026 a round yellow ball, in front of his chest and not at his gun.) */
  F.flash = (x, y, z, dx, dy, dz, k, n) => { const c = MO.R.camera.position, far = Math.hypot(x - c.x, y - c.y, z - c.z), a = (MO.flashK || 1) < 1 ? 0.45 : 1, s = Math.max(k * (0.5 + R01() * 0.16), k * Math.min(0.9, far * 0.042), far * 0.014), o = { x: x, y: y, z: z, vx: dx, vy: dy, vz: dz, life: 0.05, size: s, r: 1, g: 1, b: 1, a: a, kind: 5 };
    add.add(o); o.kind = 6; o.size = k * (0.42 + R01() * 0.3); add.add(o);
    if (far < 45) for (let i = 0; i < n; i++) { const v = 0.6 + 2.2 * (i + R01()) / n; smoke.add({ x: x + dx * 0.1, y: y + dy * 0.1, z: z + dz * 0.1, vx: dx * v + rr(0.3), vy: dy * v + 0.15 + rr(0.2), vz: dz * v + rr(0.3), life: 0.7 + R01() * 0.7, size: 0.1 + R01() * 0.08, grow: 0.55, r: 0.3 * F.dusk, g: 0.3 * F.dusk, b: 0.31 * F.dusk, a: 0.16, drag: 3.5, grav: -0.12, spin: rr(1.5) }); } };
  /* a tracer from x0.. to x1.. (hot: yours, brighter). Only some rounds are tracers (one in three of yours, one in two of
     theirs), as in a belt or a magazine loaded for it: since streaks first drew (December 2026) every round was one, which
     read as a laser show. lk: the look of your own, from the Locker (looks.js: r, g, b and size); the same rounds in three show */
  let trN = 0;
  F.tracer = (x0, y0, z0, x1, y1, z1, hot, lk) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, d = Math.hypot(dx, dy, dz); if (d < 2 || (trN++ % (hot ? 3 : 2)) !== 0) return; const sp = 260, k = hot ? 1 : 0.55;
    add.add({ x: x0 + dx / d * 1.2, y: y0 + dy / d * 1.2, z: z0 + dz / d * 1.2, vx: dx / d * sp, vy: dy / d * sp, vz: dz / d * sp, life: Math.max(0.02, (d - 1.2) / sp), size: lk ? lk.size : 0.42, r: lk ? lk.r : 2.6 * k, g: lk ? lk.g : 1.8 * k, b: lk ? lk.b : 0.8 * k, a: 1, kind: 1 }); };

  /* What a bullet does to what it hits (December 2026, after the way CoD Ghosts answers a shot): every surface throws its
     own mix, out along the way the round glances off (dir, the round's direction, when the shooter gives it; else straight
     out): stone, brick and concrete a bright flash and sparks, a jet and a puff of dust that hangs, and chips that fall and
     bounce; metal a shower of sparks, a flash of light, a glow where it struck and a wisp of smoke; wood pale splinters and
     brown dust; earth a spray of clods and a brown puff; water a crown of drops, a ring and spray; glass a glitter and
     shards; leaves and cloth what they always threw. Then a mark that stays (F.decal). */
  const RD = new THREE.Vector3(), PN = new THREE.Vector3(), OUT = new THREE.Vector3(), IP = new THREE.Vector3();
  const DUST = { stone: [0.25, 0.235, 0.21], concrete: [0.27, 0.265, 0.25], plaster: [0.42, 0.41, 0.38], brick: [0.26, 0.17, 0.13], glass: [0.3, 0.32, 0.34] };
  const CHIP = { stone: [0.2, 0.19, 0.17], concrete: [0.24, 0.235, 0.22], plaster: [0.4, 0.39, 0.37], brick: [0.25, 0.12, 0.08], glass: [0.35, 0.42, 0.48] };
  F.impact = (x, y, z, nx, ny, nz, tag, dir) => {
    if (tag === 'flesh') { if (MO.settings.blood) { for (let i = 0; i < 5; i++) smoke.add({ x: x, y: y, z: z, vx: nx * 1.5 + rr(1.6), vy: 0.6 + rr(1.4), vz: nz * 1.5 + rr(1.6), life: 0.35 + R01() * 0.3, size: 0.07 + R01() * 0.08, grow: 0.5, r: 0.12, g: 0.004, b: 0.004, a: 0.85, drag: 3, grav: 4 }); }
      else for (let i = 0; i < 3; i++) smoke.add({ x: x + nx * 0.05, y: y + ny * 0.05, z: z + nz * 0.05, vx: nx * (0.6 + R01()) + rr(0.9), vy: ny * (0.6 + R01()) + rr(0.9) + 0.3, vz: nz * (0.6 + R01()) + rr(0.9), life: 0.5 + R01() * 0.7, size: 0.12 * (0.6 + R01() * 0.6), grow: 0.9, r: 0.2, g: 0.19, b: 0.17, a: 0.5, drag: 2.5, grav: -0.2, spin: rr(2) });
      return; }
    PN.set(nx, ny, nz); if (PN.lengthSq() < 1e-6) PN.set(0, 1, 0); PN.normalize();
    if (dir) { RD.set(dir.x, dir.y, dir.z).normalize(); RD.addScaledVector(PN, -2 * RD.dot(PN)); } else RD.copy(PN);      // the way it glances off
    if (RD.dot(PN) < 0.15) RD.addScaledVector(PN, 0.4).normalize();
    if (MO.weather && MO.weather.impact && MO.weather.impact(IP.set(x, y, z), PN)) return;      // snow there: weather.js throws up the powder, and there is no earth, dust or mark to add
    const near = Math.hypot(x - MO.player.pos.x, z - MO.player.pos.z), lod = near > 45 ? 0.4 : near > 22 ? 0.7 : 1;      // far off, fewer bits (you wouldn't see them)
    const fl = MO.phys.floor(x + PN.x * 0.15, y + 0.05, z + PN.z * 0.15, 0.02) + 0.015;      // where what falls lands
    // a cone round a direction: out (unit), spread (0-1), speed
    const cone = (sp, spread, w) => { OUT.copy(PN).multiplyScalar(1 - w).addScaledVector(RD, w); OUT.x += rr(2 * spread); OUT.y += rr(2 * spread); OUT.z += rr(2 * spread); OUT.normalize().multiplyScalar(sp); return OUT; };
    const n = (k) => Math.max(1, Math.round(k * lod)), L = (F.lit || 0.5) * 1.4;      // L: dust, chips and splinters are lit by the scene (it used to be one colour, tuned for the night)
    const sparks = (k, c, sp, life) => { for (let i = 0; i < n(k); i++) { const o = cone(sp * (0.45 + R01() * 0.8), 1.1, 0.35); add.add({ x: x + PN.x * 0.02, y: y + PN.y * 0.02, z: z + PN.z * 0.02, vx: o.x, vy: o.y + 0.6, vz: o.z, life: life * (0.4 + R01() * 0.9), size: 0.028 + R01() * 0.02, r: c[0], g: c[1], b: c[2], kind: 1, grav: 9.8, drag: 1.4, floor: fl }); } };      // (a wide fan: sparks glance off every way, not only back at you)
    const flash = (s, c) => add.add({ x: x + PN.x * 0.04, y: y + PN.y * 0.04, z: z + PN.z * 0.04, life: 0.05, size: s * (0.8 + R01() * 0.5), r: c[0], g: c[1], b: c[2] });
    const dust = (k, c, sz, sp, life, a) => { for (let i = 0; i < n(k); i++) { const o = cone(sp * (0.4 + R01()), 0.5, 0.45); smoke.add({ x: x + PN.x * 0.05, y: y + PN.y * 0.05, z: z + PN.z * 0.05, vx: o.x, vy: o.y + 0.25, vz: o.z, life: life * (0.7 + R01() * 0.6), size: sz * (0.6 + R01() * 0.6), grow: sz * 5, r: c[0] * L, g: c[1] * L, b: c[2] * L, a: a, drag: 3.2, grav: -0.12, spin: rr(1.6) }); } };
    const haze = (c, sz, a) => smoke.add({ x: x + PN.x * 0.25, y: y + PN.y * 0.25 + 0.05, z: z + PN.z * 0.25, vx: PN.x * 0.3 + rr(0.2), vy: 0.12, vz: PN.z * 0.3 + rr(0.2), life: 2.2 + R01() * 1.6, size: sz, grow: sz * 0.9, r: c[0] * L, g: c[1] * L, b: c[2] * L, a: a, drag: 1.2, spin: rr(0.6), fade: 1 });      // a puff that hangs a while
    const chips = (k, c, sz, sp, kind, life) => { for (let i = 0; i < n(k); i++) { const o = cone(sp * (0.4 + R01() * 0.9), 0.7, 0.55), j = (0.75 + R01() * 0.5) * L;
      smoke.add({ x: x + PN.x * 0.02, y: y + PN.y * 0.02, z: z + PN.z * 0.02, vx: o.x, vy: o.y + 1.2, vz: o.z, life: (life || 1.6) * (0.7 + R01() * 0.6), size: sz * (0.5 + R01()), r: c[0] * j, g: c[1] * j, b: c[2] * j, a: 1, kind: kind || 3, grav: 9.8, drag: 0.4, spin: rr(24), floor: fl }); } };
    const ring = (sz, c) => add.add({ x: x, y: y + 0.01, z: z, life: 0.5, size: sz, grow: 1.6, r: c[0], g: c[1], b: c[2], kind: 2 });
    if (tag === 'puddle' || tag === 'water') {      // a crown of drops, a ring, spray
      for (let i = 0; i < n(12); i++) { const a = R01() * 6.283, s = 0.6 + R01() * 1.4; add.add({ x: x + Math.cos(a) * 0.04, y: y + 0.02, z: z + Math.sin(a) * 0.04, vx: Math.cos(a) * s, vy: 2.2 + R01() * 3.4, vz: Math.sin(a) * s, life: 0.35 + R01() * 0.35, size: 0.026, r: 0.42, g: 0.5, b: 0.62, kind: 1, grav: 12, floor: y - 0.05 }); }
      for (let i = 0; i < n(4); i++) add.add({ x: x + rr(0.04), y: y + 0.03, z: z + rr(0.04), vx: rr(0.4), vy: 4.5 + R01() * 2.5, vz: rr(0.4), life: 0.4 + R01() * 0.2, size: 0.03, r: 0.5, g: 0.58, b: 0.7, kind: 1, grav: 12, floor: y - 0.05 });      // the jet in the middle
      ring(0.15, [0.3, 0.38, 0.5]); ring(0.08, [0.22, 0.28, 0.38]);
      smoke.add({ x: x, y: y + 0.12, z: z, vx: rr(0.3), vy: 0.7, vz: rr(0.3), life: 0.8 + R01() * 0.5, size: 0.14, grow: 0.7, r: 0.3 * L, g: 0.35 * L, b: 0.42 * L, a: 0.42, drag: 3, spin: rr(1) });
      return; }
    if (tag === 'leaf') { for (let i = 0; i < n(6); i++) smoke.add({ x: x, y: y, z: z, vx: rr(2), vy: rr(1.5), vz: rr(2), life: 0.9 + R01() * 0.7, size: 0.035, r: 0.03 * L, g: 0.07 * L, b: 0.02 * L, a: 1, grav: 2.5, drag: 2, spin: rr(9), kind: 3, floor: fl }); return; }
    if (tag === 'cloth') { dust(3, [0.1, 0.08, 0.06], 0.13, 1.4, 0.9, 0.45); return; }
    if (tag === 'metal') {         // sparks, a flash of light, a glow where it struck, a wisp of smoke
      flash(0.32, [7, 5, 2.6]); sparks(16, [4.2, 2.7, 1.1], 9, 0.5); sparks(5, [3, 1.6, 0.5], 4, 0.9);
      add.add({ x: x + PN.x * 0.01, y: y + PN.y * 0.01, z: z + PN.z * 0.01, life: 0.45, size: 0.045, r: 2.6, g: 1.0, b: 0.25, a: 1, fade: 0 });      // the struck spot glows a moment
      dust(1, [0.12, 0.12, 0.13], 0.1, 0.8, 0.9, 0.3);
      if (near < 30) F.light(x + PN.x * 0.15, y + PN.y * 0.15, z + PN.z * 0.15, [1, 0.72, 0.35], 2.2, 5, 0.06);
    } else if (tag === 'wood' || tag === 'planks') {      // pale splinters and brown dust
      flash(0.12, [1.4, 1.0, 0.6]);
      chips(7, [0.36, 0.26, 0.15], 0.05, 4.2, 4, 1.6); chips(3, [0.2, 0.14, 0.08], 0.022, 3, 3, 1.4);
      dust(3, [0.15, 0.115, 0.08], 0.1, 2.2, 0.9, 0.5); haze([0.13, 0.1, 0.07], 0.22, 0.18);
    } else if (tag === 'dirt' || tag === 'mud' || tag === 'grass' || tag === 'sand') {      // earth thrown up, and a brown puff
      const wet = tag === 'mud', gr = tag === 'grass';
      for (let i = 0; i < n(10); i++) { const o = cone(2 + R01() * 3, 0.45, 0.25), j = (0.7 + R01() * 0.6) * L; smoke.add({ x: x, y: y + 0.02, z: z, vx: o.x * 0.6, vy: Math.abs(o.y) + 1.6 + R01() * 2.2, vz: o.z * 0.6, life: 1 + R01() * 0.6, size: 0.02 + R01() * 0.025, r: (gr ? 0.05 : 0.07) * j, g: (gr ? 0.06 : 0.05) * j, b: (gr ? 0.025 : 0.035) * j, a: 1, kind: 3, grav: 9.8, drag: 0.5, spin: rr(18), floor: fl }); }
      if (gr) for (let i = 0; i < n(4); i++) smoke.add({ x: x, y: y + 0.02, z: z, vx: rr(1.6), vy: 1.2 + R01() * 1.6, vz: rr(1.6), life: 1.2 + R01() * 0.6, size: 0.04, r: 0.03 * L, g: 0.06 * L, b: 0.02 * L, a: 1, kind: 4, grav: 4, drag: 2.2, spin: rr(10), floor: fl });      // torn grass
      const c = wet ? [0.075, 0.06, 0.045] : gr ? [0.1, 0.095, 0.065] : [0.13, 0.105, 0.075];
      dust(wet ? 2 : 4, c, 0.14, 2.2, 1, wet ? 0.4 : 0.55); haze(c, 0.3, wet ? 0.12 : 0.22);
      for (let i = 0; i < n(3); i++) smoke.add({ x: x, y: y + 0.05, z: z, vx: rr(0.5), vy: 2.4 + R01() * 1.5, vz: rr(0.5), life: 0.7, size: 0.1, grow: 0.5, r: c[0] * L, g: c[1] * L, b: c[2] * L, a: 0.5, drag: 2.5, grav: 1.5 });      // the column
    } else {                       // stone, brick, concrete, plaster, glass
      const k = DUST[tag] ? tag : 'stone', gl = tag === 'glass';
      flash(gl ? 0.12 : 0.19, gl ? [3, 3.4, 4] : [7, 5, 2.6]);
      if (!gl) { sparks(tag === 'plaster' ? 2 : 8, [4, 2.6, 1.1], 7, 0.32); }
      else for (let i = 0; i < n(10); i++) { const o = cone(2 + R01() * 3, 0.8, 0.5); add.add({ x: x, y: y, z: z, vx: o.x, vy: o.y + 1, vz: o.z, life: 0.5 + R01() * 0.6, size: 0.015, r: 2.4, g: 2.6, b: 3, kind: 1, grav: 9.8, drag: 0.6, floor: fl }); }      // glitter
      chips(gl ? 5 : 7, CHIP[k] || CHIP.stone, gl ? 0.018 : 0.022, 4, 3, 1.8);
      dust(gl ? 1 : 5, DUST[k], 0.1, 3.2, 1.1, 0.55);      // the jet
      if (!gl) { dust(2, DUST[k], 0.16, 0.9, 1.6, 0.4); haze(DUST[k], 0.28, 0.24); }      // and the puff that hangs
    }
    if (tag !== 'grass' && near < 90) F.decal(x, y, z, nx, ny, nz, tag === 'plaster' ? 0.09 + R01() * 0.025 : tag === 'dirt' || tag === 'mud' || tag === 'sand' ? 0.1 + R01() * 0.045 : tag === 'metal' ? 0.05 + R01() * 0.015 : 0.068 + R01() * 0.026, tag, tag === 'dirt' || tag === 'mud' ? 0.7 : 1);
  };
  F.dusk = 1;
  F.barrelSmoke = (x, y, z, k) => { gsm.add({ x: x + rr(0.006), y: y, z: z + rr(0.006), vx: rr(0.1), vy: 0.08 + R01() * 0.08, vz: rr(0.1), life: 1 + R01() * 0.8, size: 0.016 + R01() * 0.01, grow: 0.042, r: 0.3 * F.dusk, g: 0.3 * F.dusk, b: 0.32 * F.dusk, a: 0.1 + 0.32 * k, drag: 1.5, grav: -0.15, spin: rr(1.2), fade: 1 }); };      // k: how hot (0-1)
  /* what a shot pushes out of the muzzle, as you see it (the gun's camera): a few grey puffs thrown forward that slow at once, spread and lift away. n: how many */
  // gun smoke is as bright as the place it hangs in (F.dusk: 1 by day, about a third at night; until 26 December 2026 it was one light grey, a white ball over the front sight in the dark). thin: how much of it, less when aimed
  F.shotSmoke = (x, y, z, dx, dy, dz, n, thin) => { for (let i = 0; i < n; i++) { const v = 0.5 + 2.4 * (i + R01()) / n; gsm.add({ x: x + dx * 0.02 * i, y: y + dy * 0.02 * i, z: z + dz * 0.02 * i, vx: dx * v + rr(0.35), vy: dy * v + 0.12 + rr(0.25), vz: dz * v + rr(0.35), life: 0.35 + R01() * 0.45, size: 0.035 + R01() * 0.03, grow: 0.34, r: 0.34 * F.dusk, g: 0.34 * F.dusk, b: 0.35 * F.dusk, a: 0.2 * (thin || 1), drag: 7, grav: -0.35, spin: rr(2) }); } };
  F.muzzleSmoke = (x, y, z, dx, dy, dz, thin) => { smoke.add({ x: x, y: y, z: z, vx: dx * 2.5 + rr(0.4), vy: dy * 2.5 + 0.4, vz: dz * 2.5 + rr(0.4), life: 0.6 + R01() * 0.5, size: 0.08, grow: 0.7, r: 0.3 * F.dusk, g: 0.3 * F.dusk, b: 0.32 * F.dusk, a: 0.16 * (thin || 1), drag: 3, grav: -0.3 }); };
  /* camera shake: F.shake is a 0..1 "trauma" that decays; the frame loop (main.js) turns its square into a smooth wobble, so a
     light knock barely moves the view and a heavy one punches. A blast sets it by distance; a hit on you adds to it; so does
     each of your own shots, up to a limit (joltCap). */
  F.jolt = (v) => { F.shake = Math.min(1, F.shake + v); };
  F.joltCap = (v, cap) => { if (F.shake < cap) F.shake = Math.min(cap, F.shake + v); };      // your own shots: they build a wobble through a burst, never past cap, and never cut a bigger one short
  /* ...and on top of it (December 2026), the picture's own shake, added to the camera after the gun has fired (F.update), so
     it never moves where rounds go: each of your shots gives a short hard judder (fireShake: a gun's kick), a blast near
     you a heavy shudder that dies away over a second or so (blast), and player.js's nod at each footfall and on landing and
     its small turn with the walk. All of it follows Settings > Camera shake. */
  let fsh = 0, blast = 0;
  F.fireShake = (k) => { fsh = Math.min(1.8, fsh + 0.5 * k); };
  F.blast = (k) => { blast = Math.min(1.4, Math.max(blast, k)); };
  /* vibration (Settings, Vibration): a buzz of ms milliseconds, k 0-1, on phones that can (navigator.vibrate: Android; iPhones
     and computers have nothing a page can buzz, so there the camera kick, the shake and the sound carry it). A buzz never
     cuts a longer one short. */
  let buzzEnd = 0;
  MO.buzz = (ms, k) => { if (!MO.touch || !navigator.vibrate || MO.settings.vibe === false) return; const d = Math.round(ms * (k === undefined ? 1 : k)), now = performance.now();
    if (d < 8 || now + d < buzzEnd) return; buzzEnd = now + d; try { navigator.vibrate(d); } catch (e) {} };
  MO.on('hurt', (n) => F.jolt(0.1 + n / 90));
  F.explosion = (x, y, z, s) => {
    s = s || 1; const pd = Math.hypot(x - MO.player.pos.x, z - MO.player.pos.z);
    const own = !!F.burst && F.burst(x, y, z, s);      // (blast.js: the campaign's; the rest of this is what Warzone shows)
    if (!own) F.light(x, y + 1.2, z, [1, 0.6, 0.25], 60 * s, 42 * s, 0.7); F.shake = Math.max(F.shake, 1.2 * s * MO.sat(1.4 - pd / 40)); MO.buzz(320, MO.sat(1.2 * s * (1.2 - pd / 40)));
    F.blast(s * MO.sat(1.15 - pd / 32));      // the shudder: hard up close, nothing past about 35 m
    if (MO.weather && MO.weather.blast) MO.weather.blast(x, z, s);      // on snow, a white burst round the dark one (weather.js)
    if (own) return;
    for (let i = 0; i < 26; i++) add.add({ x: x + rr(1), y: y + 0.4 + R01() * 1.2, z: z + rr(1), vx: rr(9) * s, vy: (2 + R01() * 8) * s, vz: rr(9) * s, life: 0.35 + R01() * 0.5, size: (0.9 + R01() * 1.4) * s, grow: 3.5, r: 7, g: 3.2, b: 0.8, a: 1, drag: 3.5 });
    for (let i = 0; i < 70; i++) add.add({ x: x, y: y + 0.6, z: z, vx: rr(34) * s, vy: (3 + R01() * 20) * s, vz: rr(34) * s, life: 0.7 + R01() * 1.3, size: 0.05 + R01() * 0.05, r: 5, g: 2.4, b: 0.6, kind: 1, grav: 13, drag: 0.8 });
    for (let i = 0; i < 30; i++) smoke.add({ x: x + rr(1.6), y: y + 0.5 + R01() * 1.6, z: z + rr(1.6), vx: rr(5) * s, vy: (1.5 + R01() * 5) * s, vz: rr(5) * s, life: 2.5 + R01() * 3.5, size: (1.1 + R01() * 1.2) * s, grow: 1.5, r: 0.06, g: 0.055, b: 0.055, a: 0.75, drag: 1.4, grav: -0.5, spin: rr(0.8), fade: 1 });
    for (let i = 0; i < 18; i++) { const j = 0.7 + R01() * 0.6; smoke.add({ x: x + rr(0.8), y: y + 0.3, z: z + rr(0.8), vx: rr(14) * s, vy: (4 + R01() * 9) * s, vz: rr(14) * s, life: 1.6 + R01(), size: 0.04 + R01() * 0.07, r: 0.06 * j, g: 0.045 * j, b: 0.032 * j, a: 1, kind: 3, grav: 9.8, drag: 0.3, spin: rr(14), floor: 0.03 }); }      // clods and stones thrown out
    add.add({ x: x, y: 0.03, z: z, life: 0.45, size: 1.5, grow: 34, r: 1.4, g: 1.0, b: 0.6, kind: 2 });
    for (let i = 0; i < 5; i++) F.decal(x + rr(3), 0, z + rr(3), 0, 1, 0, 1.2 + R01() * 1.6, 6);
  };
  let fireT = 0, splashT = 0;
  F.update = (dt, time) => {
    add.update(dt); smoke.update(dt); gsm.update(dt);
    F.shake = Math.max(0, Math.min(1, F.shake) - dt * 1.1);
    const K = MO.sky; if (K && K.hemi && K.light) { const h = K.hemi.color, l = K.light.color;      // the scene's light level: what the lit bits of an impact and the fresh stone in a hole take
      F.amb = (0.2126 * h.r + 0.7152 * h.g + 0.0722 * h.b) * K.hemi.intensity; F.lit = F.amb + (0.2126 * l.r + 0.7152 * l.g + 0.0722 * l.b) * K.light.intensity * 0.5; F.dusk = Math.min(1, Math.pow(F.lit / 0.8, 2.2)); decals.material.uniforms.uAmb.value = F.amb; }
    for (const l of lights) { const u = l.userData; if (u.t > 0) { u.t -= dt; l.intensity = u.t > 0 ? u.i * (u.t / u.d) * (u.t / u.d) : 0; } }
    // the picture's own shake (above): judders at unrelated quick rates, so it reads as a shock and not a hum
    fsh *= Math.exp(-dt * 15); blast *= Math.exp(-dt * 2.6);
    const st = MO.mission && MO.mission.state;
    if (st === 'play' || st === 'intro' || st === 'dead' || st === 'done') {
      const c = MO.R.camera, P = MO.player, sk = MO.shakeK === undefined ? 1 : MO.shakeK, f = fsh * sk, b = blast * blast * sk, t = time;
      c.rotation.x += (P.nodP || 0) + f * 0.0042 * (Math.sin(t * 131) + 0.6 * Math.sin(t * 77 + 1)) + b * 0.022 * (Math.sin(t * 23) + 0.5 * Math.sin(t * 41 + 2));
      c.rotation.y += (P.bobYaw || 0) + f * 0.0032 * Math.sin(t * 113 + 2) + b * 0.017 * (Math.sin(t * 19 + 1) + 0.4 * Math.sin(t * 37));
      c.rotation.z += f * 0.0075 * Math.sin(t * 97 + 3) + b * 0.03 * Math.sin(t * 17 + 0.5);
      if (b > 0.001) { c.position.y += b * 0.035 * Math.sin(t * 29); c.position.x += b * 0.025 * Math.sin(t * 31 + 1); }
    }
    // brass
    for (const m of shells) { const l = m.userData.s; let any = false;
    for (let i = 0; i < l.length; i++) { const s = l[i]; if (s.life <= 0) continue; any = true; s.life -= dt;
      if (s.b < 4) { s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); E.set(s.w.x * dt, s.w.y * dt, s.w.z * dt); s.q.multiply(dq.setFromEuler(E));
        const fl = MO.phys.floor(s.p.x, s.p.y + 0.3, s.p.z, 0.02) + 0.006; if (s.p.y < fl) { s.p.y = fl; s.v.y *= -0.38; s.v.x *= 0.55; s.v.z *= 0.55; s.w.multiplyScalar(0.5); s.b++; if (s.b === 1) MO.audio && MO.audio.play('shell', { x: s.p.x, y: s.p.y, z: s.p.z, vol: 0.5 }); if (s.b >= 4) E.set(Math.PI / 2, R01() * 6, 0), s.q.setFromEuler(E); } }
      if (s.life <= 0) s.p.y = -50; M4.compose(s.p, s.q, SC); m.setMatrixAt(i, M4); }
    if (any) m.instanceMatrix.needsUpdate = true; m.visible = any; }
    rain.material.uniforms.uPy.value = 2 / (MO.R.h || 720);      // (a pixel's height, for the rain's streaks)
    // rain splashes around the player: little crowns where drops land
    splashT += dt; const pp = MO.player.pos;
    const every = 0.012 / MO.mood.rain;
    while (splashT > every) { splashT -= every; const a = R01() * 6.28, d = 1 + R01() * 11, sx = pp.x + Math.cos(a) * d, sz = pp.z + Math.sin(a) * d, g = MO.ground.at(sx, sz);
      if (g.kind === 'grass') continue; add.add({ x: sx, y: 0.012, z: sz, life: 0.22, size: 0.03, grow: 0.5, r: 0.12, g: 0.15, b: 0.2, kind: 2 });
      if (g.kind === 'puddle' || R01() < 0.3) add.add({ x: sx, y: 0.02, z: sz, vy: 1.1, life: 0.12, size: 0.02, r: 0.22, g: 0.27, b: 0.36, kind: 1, grav: 9 }); }
    // fires
    fireT += dt;
    if (fireT > 0.045) { fireT = 0; for (const f of MO.props.fires) { if (Math.hypot(f.x - pp.x, f.z - pp.z) > 80) continue; const s = f.s;
      add.add({ x: f.x + rr(0.9) * s, y: f.y + R01() * 0.3, z: f.z + rr(0.9) * s, vx: rr(0.5), vy: 1.6 + R01() * 1.6, vz: rr(0.5), life: 0.5 + R01() * 0.5, size: (0.5 + R01() * 0.5) * s, grow: -0.5, r: 3.2, g: 1.25, b: 0.25, a: 0.9, fade: 1 });
      if (R01() < 0.5) add.add({ x: f.x + rr(0.8) * s, y: f.y + 0.4, z: f.z + rr(0.8) * s, vx: rr(1.5) + 0.8, vy: 2 + R01() * 3, vz: rr(1.5), life: 1 + R01() * 1.6, size: 0.03, r: 4, g: 1.6, b: 0.3, kind: 1, grav: -0.6, drag: 0.5 });
      if (R01() < 0.35) smoke.add({ x: f.x + rr(0.6) * s, y: f.y + 1.2, z: f.z + rr(0.6) * s, vx: 0.9 + rr(0.4), vy: 1.6 + R01(), vz: 0.3 + rr(0.4), life: 4 + R01() * 3, size: 0.8 * s, grow: 0.7, r: 0.05, g: 0.045, b: 0.045, a: 0.55, drag: 0.3, spin: rr(0.5), fade: 1 }); } }
  };
})();
