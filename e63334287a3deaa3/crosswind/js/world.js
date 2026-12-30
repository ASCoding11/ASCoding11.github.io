/* Crosswind world: the hub of the picture (CW.World). It owns the quality tiers, the numbers every shader shares (W.U), the
   two scenes (the world, and the cockpit's own pass), the lights, the lamps and particles, and the order things are built
   and drawn in. The parts add themselves: sky.js, clouds.js, water.js, terrain.js, scenery.js, airports.js, render.js.
   Colours go through CW.lin; light is unclamped (white in full sun about 2.7) and render.js tone-maps it once. */
(function () {
  'use strict';
  const W = CW.World || (CW.World = {}), V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4, C = THREE.Color, { clamp, lerp, smooth } = CW;
  const T = () => CW.Terrain;
  W.QUALITY = [
    { name: 'low', pr: CW.isTouch ? 1.25 : 1, msaa: 0, shadow: 0, bloom: 4, cloud: { res: 0.25, steps: 28, light: 2, grow: 0.14 }, rings: 56, seg: 96, noise: 48, weather: 256 },
    { name: 'medium', pr: 1.25, msaa: 2, shadow: 1024, bloom: 5, cloud: { res: 1 / 3, steps: 44, light: 3, grow: 0.095 }, rings: 72, seg: 128, noise: 64, weather: 512 },
    { name: 'high', pr: 1.5, msaa: 4, shadow: 2048, bloom: 5, cloud: { res: 0.5, steps: 60, light: 4, grow: 0.07 }, rings: 88, seg: 160, noise: 64, weather: 512 }
  ];
  W.time = 0; W.sunDir = new V3(0, 1, 0); W.hash = (i, j, s) => T().hash(i, j, s);
  W.U = {
    uTime: { value: 0 }, uWaveK: { value: 0.6 },
    uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new C(1, 1, 1) },
    uZen: { value: new C() }, uHor: { value: new C() }, uGround: { value: new C() }, uAmb: { value: new C() },
    tSky: { value: null }, uSkyP: { value: new V4(0, 1, 0, 0) },
    uFogP: { value: new V4(3e-5, 1 / 1500, 0.2, 0) }, uFogK: { value: new V3(0.85, 1, 1.2) },
    tWeather: { value: null }, tNoise: { value: null },
    uCloudA: { value: new V4(900, 2600, 1 / 38400, 0.04) }, uCloudB: { value: new V4(0, 0, 1 / 5200, 0.3) },
    uCloudC: { value: new V4(0, 0, 0, 1) }, uCloudLit: { value: new C(1, 1, 1) }, uCloudTop: { value: new C() }, uCloudBot: { value: new C() }, uCloudUnder: { value: new C() },
    uBolt: { value: new V4(0, 0, 0, 0) }, uBoltCol: { value: new C(0.75, 0.82, 1) },
    tCloud: { value: null }, tCloudI: { value: null }, uView: { value: new V4(1, 1, 0, 0) },
    uEmis: { value: 2.6 }, uNight: { value: 0 }, uLamp: { value: 0 }, uWet: { value: 0 },
    tHeight: { value: null }, uDom: { value: new V4(0, 0, 1, 2) }
  };
  W.shared = extra => Object.assign({}, W.U, extra || {});
  W.GLSL = {};

  // ---------------------------------------------------------------- haze, cloud and cloud shadows, put into three's own materials once
  function installChunks() {
    const K = THREE.ShaderChunk, G = W.GLSL;
    K.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying vec3 vCwW;\n#endif';
    K.fog_vertex = '#ifdef USE_FOG\n\tvCwW = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
    K.fog_pars_fragment = '#ifdef USE_FOG\n\tvarying vec3 vCwW;\n' + G.atmo + G.over + '\n#endif';
    K.fog_fragment = '#ifdef USE_FOG\n\tgl_FragColor.rgb = cwCloudOver(cwHaze(gl_FragColor.rgb, cameraPosition, vCwW), distance(cameraPosition, vCwW));\n#endif';
    const a = 'light.color = directionalLight.color * PI;', b = 'light.color = directionalLight.color;';
    const hit = K.lights_pars_begin.includes(a) ? a : K.lights_pars_begin.includes(b) ? b : null;
    if (hit) K.lights_pars_begin = '#if defined( STANDARD ) && defined( USE_FOG )\n' + G.shadow +
      '\nfloat cwSunVis(){ return cwCloudShadow(cameraPosition + transpose(mat3(viewMatrix)) * (-vViewPosition)); }\n#else\nfloat cwSunVis(){ return 1.0; }\n#endif\n' + K.lights_pars_begin.replace(hit, hit.slice(0, -1) + ' * cwSunVis();');
    const names = ['tSky', 'uSkyP', 'uFogP', 'uFogK', 'uSunDir', 'uSunCol', 'tWeather', 'uCloudA', 'uCloudB', 'uCloudC', 'tCloud', 'tCloudI', 'uView'];
    THREE.Material.prototype.onBeforeCompile = function (sh) { for (const n of names) if (!sh.uniforms[n]) sh.uniforms[n] = W.U[n]; };
  }

  // ---------------------------------------------------------------- one material for everything built: vertex colours, windows that light at night
  /* aMat: 0 plain, 1 a wall with windows, 2 a glass tower, 3 a roof (its colour picked per house), 4 glass, 5 a lamp that glows at night */
  W.buildMat = function (instanced) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.02 });
    m.onBeforeCompile = function (sh) {
      THREE.Material.prototype.onBeforeCompile.call(this, sh); sh.uniforms.uNight = W.U.uNight; sh.uniforms.uEmis = W.U.uEmis; sh.uniforms.uWet = W.U.uWet;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMat; varying float vMat; varying vec3 vBp, vBn;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vMat = aMat; vec4 bp = vec4(position, 1.0); vec3 bn = normal; float seed = 0.0;
          #ifdef USE_INSTANCING
            bp = instanceMatrix * bp; bn = mat3(instanceMatrix) * bn; seed = fract(instanceMatrix[3].x * 0.1731 + instanceMatrix[3].z * 0.0917);
          #endif
          vBp = (modelMatrix * bp).xyz; vBn = normalize(mat3(modelMatrix) * bn);
          #ifdef USE_COLOR
            if (aMat > 2.5 && aMat < 3.5) vColor.rgb = seed < 0.4 ? vec3(0.17, 0.06, 0.035) : seed < 0.65 ? vec3(0.07, 0.075, 0.085) : seed < 0.85 ? vec3(0.11, 0.075, 0.05) : vec3(0.27, 0.11, 0.055);
          #endif`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying float vMat; varying vec3 vBp, vBn; uniform float uNight, uEmis, uWet; float bRough = 0.85; vec3 bGlow = vec3(0.0);
          float bh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          {
            float mt = floor(vMat + 0.5);
            if ((mt == 1.0 || mt == 2.0) && abs(vBn.y) < 0.5) {
              bool glass = mt == 2.0;
              vec2 n = normalize(vBn.xz), uv = vec2(dot(vBp.xz, vec2(-n.y, n.x)) / (glass ? 1.6 : 3.1), vBp.y / (glass ? 3.6 : 3.1));
              vec2 c = floor(uv), f = fract(uv), fw = fwidth(uv);
              vec2 lo = glass ? vec2(0.05, 0.2) : vec2(0.24, 0.28), hi = glass ? vec2(0.95, 0.96) : vec2(0.76, 0.8);
              vec2 wv = smoothstep(lo - fw, lo + fw, f) * (1.0 - smoothstep(hi - fw, hi + fw, f));
              float far = clamp((max(fw.x, fw.y) - 0.25) * 2.0, 0.0, 1.0), cover = (hi.x - lo.x) * (hi.y - lo.y), win = mix(wv.x * wv.y, cover, far);
              float id = bh(c + floor(n * 7.0) * 13.0);
              vec3 pane = glass ? diffuseColor.rgb * 0.35 + vec3(0.02, 0.035, 0.05) : vec3(0.025, 0.035, 0.05) * (0.7 + 0.9 * bh(c + 3.1));
              diffuseColor.rgb = mix(diffuseColor.rgb * (0.9 + 0.2 * bh(floor(uv / 7.0))), pane, win); bRough = mix(0.85, glass ? 0.12 : 0.2, win);
              float lit = mix(step(id, glass ? 0.28 : 0.35), step(bh(floor(uv / vec2(4.0, 3.0)) + 5.3), 0.3) * 0.9 + 0.03, far);   // from afar: whole groups of windows, not an even glow
              bGlow = (bh(c + 9.7) < 0.65 ? vec3(1.0, 0.66, 0.3) : vec3(0.72, 0.85, 1.0)) * (lit * win * uNight * 1.5);
            }
            if (mt == 3.0) diffuseColor.rgb *= 0.88 + 0.24 * bh(floor(vBp.xz * 1.6));
            if (mt == 4.0) { bRough = 0.08; }
            if (mt == 5.0) bGlow = diffuseColor.rgb * uNight * 3.0;
            if (mt == 0.0 || mt == 1.0) diffuseColor.rgb *= 0.93 + 0.14 * bh(floor(vec2(vBp.x + vBp.z, vBp.y * 3.0) * 0.8));
            diffuseColor.rgb *= (1.0 - 0.2 * uWet) * (0.72 + 0.28 * smoothstep(-0.2, 0.9, vBn.y + 0.55));
          }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = bRough;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += bGlow * uEmis / 2.6;');
    };
    m.customProgramCacheKey = () => 'cw-build' + (instanced ? 'i' : '');
    return m;
  };

  // ---------------------------------------------------------------- many shapes into one mesh
  const tmp = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new V3(), ts = new V3(1, 1, 1), nm = new THREE.Matrix3();
  W.Batch = function () {
    const pos = [], nrm = [], col = [], mat = [], v = new V3();
    const b = {
      // geometry at (x, y, z), turned ry (then rx, rz), in a colour (hex or THREE.Color) and a kind (aMat)
      add(g, x, y, z, color, kind, ry, rx, rz) {
        const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, c = typeof color === 'string' ? CW.lin(color) : color;
        tmp.compose(tv.set(x, y, z), tq.setFromEuler(te.set(rx || 0, ry || 0, rz || 0, 'YXZ')), ts); nm.getNormalMatrix(tmp);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(tmp); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nrm.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); mat.push(kind || 0); }
        if (q !== g) q.dispose(); g.dispose(); return b;
      },
      box(w, h, d, x, y, z, color, kind, ry, rx, rz) { return b.add(new THREE.BoxGeometry(w, h, d), x, y, z, color, kind, ry, rx, rz); },
      cyl(r0, r1, h, seg, x, y, z, color, kind, ry, rx, rz) { return b.add(new THREE.CylinderGeometry(r0, r1, h, seg), x, y, z, color, kind, ry, rx, rz); },
      // a thin beam from one point to another
      beam(a, c, t, color) { const d = new V3().subVectors(c, a), l = d.length(), g = new THREE.BoxGeometry(t, t, l); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), d.normalize())); return b.add(g, (a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2, color, 0); },
      count: () => pos.length / 9,
      geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 1)); g.computeBoundingSphere(); return g; },
      mesh(m, shadow) { const o = new THREE.Mesh(b.geometry(), m || W.mat); o.receiveShadow = true; o.castShadow = shadow !== false; return o; }
    };
    return b;
  };

  // ---------------------------------------------------------------- things a wing can hit, in cells of 200 m
  const cells = new Map(), key = (x, z) => ((Math.floor(x / 200) + 512) << 10) | (Math.floor(z / 200) + 512);
  // a box turned ry, half sizes hx, hz, from y0 to y1
  W.solid = function (x, z, hx, hz, ry, y0, y1, name) {
    const o = { x, z, hx, hz, c: Math.cos(ry || 0), s: Math.sin(ry || 0), y0, y1, name }, r = Math.hypot(hx, hz);
    for (let i = Math.floor((x - r) / 200); i <= Math.floor((x + r) / 200); i++) for (let j = Math.floor((z - r) / 200); j <= Math.floor((z + r) / 200); j++) { const k = ((i + 512) << 10) | (j + 512); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(o); }
  };
  W.obstacle = function (x, y, z) {
    const l = cells.get(key(x, z)); if (!l) return null;
    for (let i = 0; i < l.length; i++) { const o = l[i]; if (y < o.y0 || y > o.y1) continue; const dx = x - o.x, dz = z - o.z, a = dx * o.c - dz * o.s, b = dx * o.s + dz * o.c; if (Math.abs(a) <= o.hx && Math.abs(b) <= o.hz) return o.name; }
    return null;
  };
  W.ground = (x, z, out) => CW.Terrain.ground(x, z, out);

  // ---------------------------------------------------------------- lamps: every light on the ground, in one draw
  const lp = { p: [], a: [], b: [], ax: [], d: [] };
  /* size: m across as a glow. kind: 0 lit at night and in murk, 1 always, 2 flasher (ph), 3 beacon white/green.
     b and (ax, az): seen looking along the axis it shows a, against it b */
  W.lamp = function (x, y, z, a, size, kind, ph, b, ax, az) {
    const ca = CW.lin(a), cb = b ? CW.lin(b) : ca; lp.p.push(x, y, z); lp.a.push(ca.r, ca.g, ca.b); lp.b.push(cb.r, cb.g, cb.b); lp.ax.push(ax || 0, az || 0); lp.d.push(size, kind || 0, ph || 0);
  };
  W.lampMat = () => {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: W.shared({ uPx: W.uPx }),
      vertexShader: `attribute vec3 aCa, aCb, aD; attribute vec2 aAx; varying vec3 vC; varying float vPx; uniform float uPx, uTime, uLamp, uEmis;
        ${W.GLSL.atmo}
        void main(){
          vec3 w = position; vec4 mv = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mv;
          float dist = length(mv.xyz), on = uLamp; vec3 c = dot(aAx, w.xz - cameraPosition.xz) >= 0.0 ? aCa : aCb;
          if (aD.y > 0.5) on = max(uLamp, 0.45);
          if (aD.y > 1.5 && aD.y < 2.5) on *= step(fract(uTime * 2.0 - aD.z), 0.09) * 3.0;
          if (aD.y > 2.5) { float t = fract(uTime * 0.43 + aD.z); on *= (step(t, 0.07) + step(abs(t - 0.5), 0.035)) * 3.0; c = t < 0.25 ? vec3(1.0) : vec3(0.1, 1.0, 0.25); }
          float want = aD.x * uPx / max(dist, 1.0), px = clamp(want, 2.2, 26.0);
          gl_PointSize = px; vPx = px;
          float T = sqrt(iwT(cameraPosition, w));
          vC = c * on * T * uEmis * 1.7 * clamp(want / 2.2, mix(0.04, 0.16, smoothstep(0.3, 1.2, uLamp)), 1.0);
          if (on < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`.replace('iwT', 'cwHazeT'),
      fragmentShader: `varying vec3 vC; varying float vPx; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float g = vPx < 3.5 ? 0.8 : exp(-r * 7.0) + 0.12 * (1.0 - r) * (1.0 - r); gl_FragColor = vec4(vC * g, 1.0); }`
    });
    return m;
  };
  function buildLamps() {
    const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    A('position', lp.p, 3); A('aCa', lp.a, 3); A('aCb', lp.b, 3); A('aAx', lp.ax, 2); A('aD', lp.d, 3);
    const o = new THREE.Points(g, W.lampMat()); o.name = 'lamps'; o.frustumCulled = false; o.renderOrder = 920; W.scene.add(o);
    for (const k in lp) lp[k] = [];
  }
  W.uPx = { value: 700 };

  // ---------------------------------------------------------------- puffs: tyre smoke, dust, spray
  const NP = 240, part = { i: 0, life: new Float32Array(NP), age: new Float32Array(NP), vel: new Float32Array(NP * 3), grow: new Float32Array(NP), a0: new Float32Array(NP) };
  let puffs = null; const rnd = CW.rand(4711);
  const KINDS = { tyre: ['#b9bcc0', 4, 0.9, 2.2, 0.35, 0.3], dust: ['#a8946f', 3, 1.8, 3, 0.45, 0.2], spray: ['#e8f0f4', 8, 1.2, 3, 0.55, 0], smoke: ['#4a4a4a', 2, 5, 3.5, 0.6, 1.5], crash: ['#8d7d62', 26, 3.5, 6, 0.65, 1] };
  function buildPuffs() {
    const g = new THREE.BufferGeometry(); const A = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(NP * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    A('position', 3); A('aCol', 3); A('aS', 2);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: W.shared({ uPx: W.uPx }),
      vertexShader: `attribute vec3 aCol; attribute vec2 aS; varying vec3 vC; varying float vA; uniform float uPx; uniform vec3 uAmb, uSunCol;
        void main(){ vec4 mv = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(400.0, aS.x * uPx / max(1.0, -mv.z)); vC = aCol * (uAmb + uSunCol * 0.45); vA = aS.y; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0 || vA < 0.005) discard; gl_FragColor = vec4(vC, vA * (1.0 - r) * (1.0 - r)); }` });
    puffs = new THREE.Points(g, m); puffs.name = 'puffs'; puffs.visible = false; puffs.frustumCulled = false; puffs.renderOrder = 940; W.scene.add(puffs);
  }
  W.fx = function (kind, pos, vel, size) {
    const k = KINDS[kind]; if (!k || !puffs) return; const g = puffs.geometry.attributes, c = CW.lin(k[0]), s = size || 1;
    for (let n = 0; n < k[1]; n++) {
      const i = part.i = (part.i + 1) % NP, spread = kind === 'crash' ? 6 : 1.2;
      g.position.array[i * 3] = pos.x + (rnd() - 0.5) * spread; g.position.array[i * 3 + 1] = pos.y + rnd() * 0.5; g.position.array[i * 3 + 2] = pos.z + (rnd() - 0.5) * spread;
      part.vel[i * 3] = (vel ? vel.x * 0.25 : 0) + (rnd() - 0.5) * spread; part.vel[i * 3 + 1] = k[5] + rnd() * spread * 0.6; part.vel[i * 3 + 2] = (vel ? vel.z * 0.25 : 0) + (rnd() - 0.5) * spread;
      g.aCol.array[i * 3] = c.r; g.aCol.array[i * 3 + 1] = c.g; g.aCol.array[i * 3 + 2] = c.b;
      part.life[i] = k[2] * (0.7 + 0.6 * rnd()); part.age[i] = 0; part.grow[i] = k[3] * s; part.a0[i] = k[4]; g.aS.array[i * 2] = 0.6 * s;
    }
    g.aCol.needsUpdate = true;
  };
  function stepPuffs(dt) {
    const g = puffs.geometry.attributes, p = g.position.array, s = g.aS.array; let any = false;
    for (let i = 0; i < NP; i++) {
      if (part.age[i] >= part.life[i]) { s[i * 2 + 1] = 0; continue; }
      any = true; part.age[i] += dt; const u = Math.min(1, part.age[i] / part.life[i]), d = Math.exp(-1.6 * dt);
      for (let j = 0; j < 3; j++) { part.vel[i * 3 + j] *= d; p[i * 3 + j] += part.vel[i * 3 + j] * dt; }
      s[i * 2] += part.grow[i] * dt; s[i * 2 + 1] = part.a0[i] * (1 - u) * smooth(0, 0.08, u);
    }
    puffs.visible = any; if (any) g.position.needsUpdate = g.aS.needsUpdate = true;
  }

  // ---------------------------------------------------------------- init
  let focusAt = new V3(), built = false;
  W.init = async function (canvas, part_) {
    const part = part_ || (() => {}), q = W.Q = W.QUALITY[CW.S.quality | 0];
    CW.Render.init(canvas); const r = W.renderer = CW.Render.renderer;
    W.scene = new THREE.Scene(); W.inner = new THREE.Scene();
    W.scene.fog = new THREE.FogExp2(0xffffff, 0.00004);      // only switches the haze on in every material: the look is W.GLSL.atmo
    const sun = W.sun = new THREE.DirectionalLight(0xffffff, 2.6); W.innerSun = new THREE.DirectionalLight(0xffffff, 2.6);
    W.hemi = new THREE.HemisphereLight(0xffffff, 0x223344, 0.3); W.innerHemi = new THREE.HemisphereLight(0xffffff, 0x223344, 0.3);
    if (q.shadow) {
      for (const [l, box, size] of [[sun, 90, q.shadow], [W.innerSun, 9, q.name === 'high' ? 1024 : 0]]) { if (!size) continue; l.castShadow = true; l.shadow.mapSize.set(size, size); const c = l.shadow.camera; c.left = c.bottom = -box; c.right = c.top = box; c.near = 10; c.far = 900; l.shadow.bias = -0.0005; l.shadow.normalBias = box > 20 ? 0.06 : 0.01; }
    }
    W.scene.add(sun, sun.target, W.hemi); W.inner.add(W.innerSun, W.innerSun.target, W.innerHemi);
    installChunks();
    { const px = new Uint8Array(4), flat = new THREE.DataTexture(px, 1, 1, THREE.RGBAFormat), cube = new THREE.Data3DTexture(px, 1, 1, 1); flat.needsUpdate = cube.needsUpdate = true;
      for (const n of ['tSky', 'tWeather', 'tCloud', 'tCloudI', 'tHeight']) if (!W.U[n].value) W.U[n].value = flat; W.U.tNoise.value = cube; }
    W.mat = W.buildMat(false); W.matI = W.buildMat(true);
    CW.Sky.init(); CW.Clouds.init(); CW.Clouds.weatherInit(); CW.Water.init();
    part(0.08);
    await CW.Terrain.build(k => part(0.08 + 0.72 * k));
    part(0.82); await new Promise(res => setTimeout(res, 0));
    await CW.fonts;
    CW.Scenery.build(); part(0.92); await new Promise(res => setTimeout(res, 0));
    CW.Airports.build(); buildLamps(); buildPuffs();
    built = true; copy(cur, CW.wx); apply(true);
    part(1);
  };

  // ---------------------------------------------------------------- weather and time: blended over 3 s when they change in flight
  const NUM = ['hour', 'cover', 'vis', 'base', 'top', 'rain', 'storm', 'wind', 'from'];
  const cur = {}, from = {}; let blend = 1, since = 0, above = 0, envDirty = false;
  const copy = (a, b) => { for (const n of NUM) a[n] = b[n]; };
  function apply(env) {
    const m = CW.Sky.mood(cur, above);
    CW.Sky.set(m); CW.Clouds.set(m); CW.Water.set(cur);
    W.U.uWet.value = clamp(cur.rain * 1.6, 0, 1);
    W.U.uLamp.value = Math.max(m.night * 1.6, 0.8 * smooth(9000, 4000, cur.vis), cur.storm * 0.25);
    if (env) { CW.Sky.env(); envDirty = false; } else envDirty = true;
  }
  CW.on('wx', () => {
    if (!built) return;
    if (CW.state && CW.state() === 'play') { copy(from, cur); blend = 0; }
    else { blend = 1; copy(cur, CW.wx); apply(true); }
  });
  function stepWeather(dt, cam) {
    const up = cur.cover > 0.8 ? Math.round(smooth(cur.top - 200, cur.top + 100, cam.position.y) * 8) / 8 : 0;
    let change = false;
    if (up !== above) { above = up; change = true; }
    if (blend < 1) {
      blend = Math.min(1, blend + dt / 3); since += dt;
      if (since > 0.3 || blend >= 1) { since = 0; for (const n of NUM) cur[n] = n === 'hour' || n === 'from' ? CW.wx[n] : lerp(from[n], CW.wx[n], blend); change = true; }
    }
    if (change) apply(false);
    if (envDirty && blend >= 1 && (above === 0 || above === 1)) { CW.Sky.env(); envDirty = false; }
  }
  CW.on('settings', e => { if (!W.renderer) return; if (e.key === 'bright' || e.key === '*') CW.Render.bright = CW.S.bright; if (e.key === 'quality') { CW.Render.setScale(W.QUALITY[CW.S.quality].pr); W.resize(innerWidth, innerHeight); } });

  // ---------------------------------------------------------------- per frame
  const tmpV = new V3();
  W.update = function (dt, cam, focus) {
    W.time += dt; W.U.uTime.value = W.time; focusAt.copy(focus || cam.position);
    stepWeather(dt, cam);
    W.uPx.value = W.renderer.domElement.height / (2 * Math.tan(cam.fov * CW.DEG / 2));
    const s = W.sun;
    if (s.castShadow) {      // the shadow box follows the aircraft, snapped to its texels so shadows do not swim
      const px = 180 / s.shadow.mapSize.x; tmpV.copy(focusAt); tmpV.x = Math.round(tmpV.x / px) * px; tmpV.z = Math.round(tmpV.z / px) * px;
      s.target.position.copy(tmpV); s.position.copy(tmpV).addScaledVector(W.sunDir, 450); s.target.updateMatrixWorld();
    } else { s.position.copy(W.sunDir).multiplyScalar(450); }
    W.innerSun.position.copy(W.sunDir).multiplyScalar(40);
    // under a cloud the cockpit is in its shade too
    let shade = 1; if (CW.Clouds.on && focusAt.y < cur.top) shade = 1 - 0.7 * smooth(0.3, 0.9, CW.World.coverAt(focusAt.x, focusAt.z)) * (1 - smooth(cur.base, cur.top, focusAt.y));
    W.innerSun.intensity = W.sun.intensity * shade;
    CW.Terrain.update(cam); CW.Scenery.update(dt, cam); CW.Airports.update(dt, cam);
    CW.Clouds.frame(dt); CW.Clouds.weather(dt, cam.position); CW.Sky.frame(dt, cam.position); CW.Water.frame(dt, cam.position);
    stepPuffs(dt);
  };
  W.render = function (dt, cam, inner) { CW.Render.draw(cam, inner || null); };
  W.ready = async function (at) {
    if (at) { const c = W.readyCam || (W.readyCam = new THREE.PerspectiveCamera(75, 1.8, 2, 90000)); c.position.set(at.x, Math.max(at.y || 0, CW.Terrain.at(at.x, at.z)) + 20, at.z); c.rotation.set(-0.1, -(at.hdg || 0), 0, 'YXZ'); c.updateMatrixWorld(); CW.Terrain.update(c); CW.Scenery.prime(c.position); }
  };
  W.warm = async function (cam, inner) {
    const r = W.renderer, hid = [];
    W.scene.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } });
    try { if (CW.Render.hdr) r.setRenderTarget(CW.Render.hdr); r.compile(W.scene, cam); if (inner) r.compile(W.inner, inner); r.setRenderTarget(null); } catch (e) { CW.err('warm: ' + e.message); }
    for (const o of hid) o.visible = false;
    W.render(0, cam, inner);
  };
  W.resize = function (w, h) { const r = W.renderer; r.setPixelRatio(Math.min(devicePixelRatio || 1, W.QUALITY[CW.S.quality | 0].pr)); r.setSize(w, h, false); CW.Render.bright = CW.S.bright; };
  const sum = { calls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0 };
  W.info = () => { const r = W.renderer, s = CW.Render.sceneInfo; sum.calls = s.calls; sum.triangles = s.triangles; sum.geometries = r.info.memory.geometries; sum.textures = r.info.memory.textures; sum.programs = r.info.programs.length; return sum; };
  W.lightAt = out => { out = out || { sun: new C(), sky: new C() }; out.sun.copy(W.U.uSunCol.value); out.sky.copy(W.U.uAmb.value); return out; };

  // ---------------------------------------------------------------- the chart: the whole square, north up
  // One copy for every screen. It is worked out a few rows at a time while the title is up (W.mapWork), and what is left at once when a screen asks for it (W.mapImage)
  let map = null;
  W.mapImage = function () { while (!W.mapWork(1000)); return map.c; };
  W.mapWork = function (ms) {      // true once it is done
    if (map && map.done) return true; if (!map) { const px = CW.isTouch ? 1024 : 2048, c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); map = { c, g, px, j: 0, img: g.createImageData(px, px), up: new Float32Array(px + 1), row: new Float32Array(px + 1) }; }
    const end = performance.now() + ms, { g, px, img } = map, L = CW.LAND, S = L.size, d = img.data, K = CW.COL;
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), cols = [K.water, K.land1, K.land2, K.land3, K.land4].map(rgb);
    if (!map.j) for (let i = 0; i <= px; i++) map.up[i] = CW.Terrain.at(((i - 0.5) / px - 0.5) * S, (-0.5 / px - 0.5) * S);
    for (; map.j < px; map.j++) { if (performance.now() > end) return false; const j = map.j, up = map.up, row = map.row; row[0] = CW.Terrain.at((-0.5 / px - 0.5) * S, ((j + 0.5) / px - 0.5) * S); for (let i = 0; i < px; i++) {
      const x = ((i + 0.5) / px - 0.5) * S, z = ((j + 0.5) / px - 0.5) * S, h = row[i + 1] = CW.Terrain.at(x, z), o = (j * px + i) * 4;
      const wet = CW.waterAt(x, z, h) > h, k = wet ? 0 : h < 150 ? 1 : h < 500 ? 2 : h < 1000 ? 3 : 4;
      const sh = wet ? 1 : clamp(1 + (h - up[i]) / (S / px) * 0.82, 0.78, 1.12);      // light from the north-west
      for (let n = 0; n < 3; n++) d[o + n] = clamp(cols[k][n] * sh, 0, 255); d[o + 3] = 255;
    } map.up = row; map.row = up; }
    g.putImageData(img, 0, 0);
    const P = (x, z) => [(x / S + 0.5) * px, (z / S + 0.5) * px], line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p[0], p[1]))); g.stroke(); };
    line(L.river, K.water, Math.max(1, px / 500));
    for (const r of L.roads) line(r.pts, 'rgba(74,91,120,.6)', Math.max(0.7, px / 800 * (r.w > 20 ? 2 : 1)));
    g.fillStyle = 'rgba(74,91,120,.45)'; for (const t of L.towns) { const p = P(t.x, t.z); g.beginPath(); g.arc(p[0], p[1], t.r / S * px * 0.8, 0, CW.TAU); g.fill(); }
    line([L.bridge.a, L.bridge.b], K.ink2, Math.max(1, px / 500));
    map.img = map.up = map.row = null; return map.done = true;
  };
})();
