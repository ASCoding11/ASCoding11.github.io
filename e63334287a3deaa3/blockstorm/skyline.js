/*
 * Blockstorm: what the arena looks like: the five roofs, the eight glass bridges, the towers' sides, the city below and the
 * storm above. Load after three.js and ../modelkit.js. Looks only: buildWorld in index.html decides where everything stands,
 * and what blocks a person or a shot (colAdd), and calls this to draw it. Nothing here is read by movement, shots or bots,
 * and nothing solid-looking stands more than about 6 cm outside the box that stops you.
 *
 *   const W = BSSkyline({ THREE, MK, hi, renderer })
 *   W.tower(t), W.parapet(...), W.lamp(...), W.crate(...), W.vent(...), W.barrier(...), W.pillar(...), W.sign(...),
 *   W.fort(...), W.pad(...), W.plinth(...), W.corePlinth(...), W.bridge(b, w, h), W.billboard(...)     the arena, piece by piece
 *   W.city(list), yield* W.finish(scene)       then everything is joined and the two light pictures are made (a generator: see finish)
 *   W.tick(time, flash)     every frame       W.arena(material)     lights a moving thing the way the arena is lit
 *
 * Light. There are no lamps in the three.js sense. Every neon tube, lamp and sign paints its colour into one small picture of
 * the arena seen from above (lit), and everything standing in it, fighters too, reads its light from there, so twelve
 * people in a street of neon cost no more than one. A second picture (occ) holds soft shadows at the foot of things and where
 * the rain reaches the floor.
 * Wet roofs. Each roof has a copy of itself hanging upside down inside the tower, and the floor lets a little of it through,
 * more in the puddles: a real reflection for the price of drawing the roof's things twice. */
window.BSSkyline = function (X) {
  'use strict';
  const { THREE, MK, hi, renderer } = X, V3 = THREE.Vector3, PI = Math.PI, HALF = 48, PX = hi ? 1024 : 512;
  const { clamp, lerp, smooth, mix } = MK, paint = MK.paint;
  const hash = (a, b, c) => { let h = Math.imul(a * 73856093 | 0, 1) ^ Math.imul(b * 19349663 | 0, 1) ^ Math.imul((c || 0) * 83492791 | 0, 1); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const U = { tLit: { value: null }, tOcc: { value: null }, tDet: { value: null }, uT: { value: 0 }, uFlash: { value: 0 } };
  const srgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };   // linear, as every colour below

  // =====================================================================
  //  Pictures: concrete and metal grain, the light, the shade
  // =====================================================================
  // four kinds of noise in one picture that repeats: R concrete, G scratched metal, B rain streaks (long up and down), A broad patches
  function detail() {
    const N = 256, D = new Uint8Array(N * N * 4), R = MK.rand(99), grid = (gx, gy) => { const g = new Float32Array(gx * gy); for (let i = 0; i < g.length; i++) g[i] = R(); return { g, gx, gy, row: new Float64Array(N) }; };
    const a = grid(8, 8), b = grid(20, 20), c = grid(64, 64), d = grid(4, 4), e = grid(9, 9), s1 = grid(40, 3), s2 = grid(110, 5), m1 = grid(6, 90), m2 = grid(90, 6), all = [a, b, c, d, e, s1, s2, m1, m2];
    for (const k of all) { k.i0 = new Int32Array(N); k.i1 = new Int32Array(N); k.s = new Float64Array(N); for (let x = 0; x < N; x++) { const u = x / N * k.gx, i = Math.floor(u), f = u - i; k.i0[x] = i % k.gx; k.i1[x] = (i + 1) % k.gx; k.s[x] = f * f * (3 - 2 * f); } }
    for (let y = 0; y < N; y++) {
      for (const k of all) { const v = y / N * k.gy, j = Math.floor(v), f = v - j, t = f * f * (3 - 2 * f), A = (j % k.gy) * k.gx, B = ((j + 1) % k.gy) * k.gx, { g, i0, i1, s, row } = k; for (let x = 0; x < N; x++) row[x] = lerp(lerp(g[A + i0[x]], g[A + i1[x]], s[x]), lerp(g[B + i0[x]], g[B + i1[x]], s[x]), t); }
      for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, f = R(); const con = 0.42 * a.row[x] + 0.28 * b.row[x] + 0.18 * c.row[x] + 0.12 * f, met = 0.5 + (m1.row[x] - 0.5) * 0.35 + (m2.row[x] - 0.5) * 0.35 + (f - 0.5) * 0.12 + (e.row[x] - 0.5) * 0.4, str = 0.6 * s1.row[x] + 0.4 * s2.row[x], pat = 0.65 * d.row[x] + 0.35 * e.row[x]; D[i] = con * 255; D[i + 1] = clamp(met, 0, 1) * 255; D[i + 2] = str * 255; D[i + 3] = pat * 255; }
    }
    const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = hi ? 4 : 1; t.needsUpdate = true; return t;
  }
  U.tDet.value = detail();
  const lines = [], spots = [], feet = [], roofs = [], covers = [];   // what goes into the two pictures
  const glowLine = (ax, az, bx, bz, col, k, r) => lines.push([ax, az, bx, bz, col, k, r]), glowSpot = (x, z, r, col, k) => spots.push([x, z, r, col, k]);
  const foot = (x, z, w, d, yaw, r, k) => feet.push([x, z, w, d, yaw, r || 0.35, k == null ? 0.75 : k]);
  // The shade at the foot of things: each one is a box (w x d, turned by yaw) blurred by a normal curve, worked out dot by dot and multiplied in.
  // (Drawn as canvas shadows this was hundreds of blurs over a picture four times as wide, by far the slowest thing in starting the game.)
  function shade(px, S) {
    const N = 512, T = new Float32Array(N + 2); for (let i = 0; i <= N + 1; i++) { const x = (i / N) * 8 - 4, a = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * a), e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a); T[i] = x < 0 ? 0.5 - e / 2 : 0.5 + e / 2; }
    const cdf = (x) => { if (x <= -4) return 0; if (x >= 4) return 1; const u = (x + 4) * (N / 8), i = u | 0; return T[i] + (T[i + 1] - T[i]) * (u - i); };
    const R = new Float32Array(PX * PX); for (let i = 0; i < R.length; i++) R[i] = px[i * 4];
    for (const [x, z, w, d, yaw, r, k] of feet) {
      const q = Math.sqrt((r * S * 0.8) ** 2 + 1 / 12), hw = (w + r * 0.5) * S / 2, hd = (d + r * 0.5) * S / 2, cx = (x + HALF) * S, cy = (z + HALF) * S, c = Math.cos(yaw), s = Math.sin(yaw), m = 1 - Math.round(255 * (1 - k)) / 255, far = 3.2 * q, ex = Math.abs(c) * (hw + far) + Math.abs(s) * (hd + far), ey = Math.abs(s) * (hw + far) + Math.abs(c) * (hd + far);
      const x0 = Math.max(0, Math.floor(cx - ex)), x1 = Math.min(PX - 1, Math.ceil(cx + ex)), y0 = Math.max(0, Math.floor(cy - ey)), y1 = Math.min(PX - 1, Math.ceil(cy + ey));
      for (let j = y0; j <= y1; j++) { const dy = j + 0.5 - cy; for (let i = x0, o = j * PX + x0; i <= x1; i++, o++) { const dx = i + 0.5 - cx, a = Math.abs(c * dx - s * dy), b = Math.abs(s * dx + c * dy); if (a > hw + far || b > hd + far) continue; R[o] *= 1 - m * (cdf((hw - a) / q) - cdf((-hw - a) / q)) * (cdf((hd - b) / q) - cdf((-hd - b) / q)); } }
    }
    for (let i = 0; i < R.length; i++) px[i * 4] = Math.round(R[i]);
  }
  function* pictures() {
    const S = PX / (HALF * 2), at = (v) => (v + HALF) * S, done = (c) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t; };
    let c = cv(PX, PX), g = c.getContext('2d', { willReadFrequently: true }), n = 0; g.fillStyle = '#000'; g.fillRect(0, 0, PX, PX); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [ax, az, bx, bz, col, k, r] of lines) { g.strokeStyle = col; for (const [w, a] of [[1, 0.1], [0.72, 0.1], [0.48, 0.12], [0.28, 0.14], [0.13, 0.16]]) { g.globalAlpha = a * k; g.lineWidth = r * 2 * w * S; g.beginPath(); g.moveTo(at(ax), at(az)); g.lineTo(at(bx) + 0.01, at(bz)); g.stroke(); } if (++n % 24 === 0) { g.getImageData(0, 0, 1, 1); yield; } }
    g.globalAlpha = 1; for (const [x, z, r, col, k] of spots) { const q = g.createRadialGradient(at(x), at(z), 0, at(x), at(z), r * S), n = new THREE.Color(col), f = (a) => { const h = n.getHexString(); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; }; q.addColorStop(0, f(k)); q.addColorStop(0.25, f(k * 0.62)); q.addColorStop(0.55, f(k * 0.22)); q.addColorStop(1, f(0)); g.fillStyle = q; g.fillRect(at(x - r), at(z - r), r * 2 * S, r * 2 * S); }
    g.getImageData(0, 0, 1, 1); yield;
    U.tLit.value = done(c); lit = g.getImageData(0, 0, PX, PX).data; yield;
    // R: shade at the foot of things. G: where rain lands (roofs that no bridge covers). B: where the puddles are
    c = cv(PX, PX); g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = 'rgb(255,0,0)'; g.fillRect(0, 0, PX, PX); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgb(0,255,0)'; for (const [x, z, h] of roofs) g.fillRect(at(x - h), at(z - h), h * 2 * S, h * 2 * S); g.globalCompositeOperation = 'multiply';
    const rect = (x, z, w, d, yaw) => { g.save(); g.translate(at(x), at(z)); g.rotate(-yaw); g.fillRect(-w / 2 * S, -d / 2 * S, w * S, d * S); g.restore(); };
    g.fillStyle = 'rgb(255,0,255)'; for (const [x, z, w, d, yaw] of covers) rect(x, z, w, d, yaw);
    g.globalCompositeOperation = 'lighter'; for (const [x, z, w, d, yaw] of puddles) { g.save(); g.translate(at(x), at(z)); g.rotate(-yaw); g.scale(w / 2 * S * 1.25, d / 2 * S * 1.25); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgb(0,0,255)'); q.addColorStop(0.45, 'rgb(0,0,215)'); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
    const im = g.getImageData(0, 0, PX, PX); yield; shade(im.data, S); g.putImageData(im, 0, 0); U.tOcc.value = done(c); yield;
  }

  // =====================================================================
  //  Materials
  // =====================================================================
  const NOISE = `
    uniform sampler2D tLit, tOcc, tDet; uniform float uT, uFlash;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    vec3 litAt(vec2 xz){ vec3 a = texture2D(tLit, xz / ${(HALF * 2).toFixed(1)} + 0.5).rgb; return a * a; }`;
  // light for something that moves: strongest low down by the neon, fading with height, and gone below the roofs
  const ARENA = `
    vec3 arenaLight(vec3 p, vec3 n){ float y = max(p.y, 0.0); vec3 a = litAt(p.xz + n.xz * 0.7) * 1.5 + litAt(p.xz + n.xz * 2.2) * 0.8; return a * (0.62 + 0.38 * n.y) * mix(1.0, 0.6, smoothstep(0.3, 3.5, y)) * exp(min(p.y, 0.0) * 0.5); }`;
  function hook(m, key, vert, frag) { m.onBeforeCompile = ((was) => (s, r) => { if (was) was.call(m, s, r); Object.assign(s.uniforms, U); vert(s); frag(s); })(m.onBeforeCompile); const k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = () => key + (/^mk/.test(k0) ? k0 : ''); return m; }
  const rep = (s, k, a, b) => { s[k] = s[k].replace(a, b); };
  const WORLDPOS = '\n vec4 wp4 = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n wp4 = instanceMatrix * wp4;\n #endif\n wp4 = modelMatrix * wp4; vWp = wp4.xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);';
  function arena(m) {
    return hook(m, 'arena', (s) => { rep(s, 'vertexShader', '#include <common>', '#include <common>\nvarying vec3 vWp, vWn;'); rep(s, 'vertexShader', '#include <project_vertex>', '#include <project_vertex>' + WORLDPOS); },
      (s) => { rep(s, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec3 vWp, vWn;' + NOISE + ARENA); rep(s, 'fragmentShader', '#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * arenaLight(vWp, normalize(vWn));'); });
  }
  // everything solid in the arena. surf: roughness, metalness, glow. kind: 0 plain, 1 cast concrete, 2 painted metal, 3 smooth panel. neon: the colour of a
  // tube on this piece and how high it is (-1: a bridge wall, with one tube at the foot and one near the top)
  const solidMat = (() => {
    const o = { vertexColors: true }, m = hi ? new THREE.MeshStandardMaterial(Object.assign(o, { roughness: 1, metalness: 1, envMapIntensity: 0.9 })) : new THREE.MeshLambertMaterial(o);
    return hook(m, 'solid' + hi, (s) => { rep(s, 'vertexShader', '#include <common>', '#include <common>\nattribute vec3 surf; attribute float kind; attribute vec4 neon; varying vec3 vSurf; varying float vKind; varying vec4 vNeon; varying vec3 vWp, vWn;'); rep(s, 'vertexShader', '#include <project_vertex>', '#include <project_vertex>\n vSurf = surf; vKind = kind; vNeon = neon;' + WORLDPOS); },
      (s) => {
        rep(s, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec3 vSurf; varying float vKind; varying vec4 vNeon; varying vec3 vWp, vWn; float gWet;' + NOISE);
        rep(s, 'fragmentShader', '#include <color_fragment>', `#include <color_fragment>
          { vec3 n = normalize(vWn); float up = abs(n.y); vec2 q = up > 0.7 ? vWp.xz : vec2(vWp.x * n.z - vWp.z * n.x, abs(vWp.y)) ; vec4 d = texture2D(tDet, q * 0.23), d2 = texture2D(tDet, q * vec2(0.55, 0.16) + 0.37); gWet = 0.0;
            float seam = 1.0;
            if (vKind > 0.5 && vKind < 1.5) {
              vec2 c = q / vec2(1.25, 1.4), f = abs(fract(c - 0.5) - 0.5) * vec2(1.25, 1.4), w = fwidth(q) + 0.001; seam = up > 0.7 ? 1.0 : mix(0.5, 1.0, smoothstep(0.006, 0.014 + w.x, f.x) * smoothstep(0.006, 0.014 + w.y, f.y));
              vec2 h = abs(fract(c) - 0.5) * vec2(1.25, 1.4) - vec2(0.36, 0.42); float hole = length(h); if (up < 0.7) seam *= mix(0.55, 1.0, smoothstep(0.022, 0.032 + w.x, hole));
              diffuseColor.rgb *= (0.72 + 0.56 * d.r) * (0.86 + 0.28 * d.a); gWet = up > 0.7 ? 0.7 : smoothstep(0.52, 0.72, d2.b) * 0.8; diffuseColor.rgb *= seam * mix(1.0, 0.72, gWet); }
            else if (vKind > 1.5 && vKind < 2.5) { float wear = smoothstep(0.62, 0.86, d.g * 0.6 + d.a * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb * (0.84 + 0.3 * d.g), diffuseColor.rgb * 0.45 + 0.03, wear * 0.55); gWet = smoothstep(0.55, 0.75, d2.b) * 0.6; }
            else if (vKind > 2.5) { diffuseColor.rgb *= 0.9 + 0.2 * d.a; gWet = 0.25 * d2.b; } }`);
        if (hi) { rep(s, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vSurf.x, 0.12, gWet * 0.75);'); rep(s, 'fragmentShader', '#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;'); }
        rep(s, 'fragmentShader', '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vSurf.z;');
        rep(s, 'fragmentShader', '#include <lights_fragment_end>', `#include <lights_fragment_end>
          { vec3 n = normalize(vWn); float y = abs(vWp.y); vec3 L = litAt(vWp.xz + n.xz * 0.45) * 1.25 + litAt(vWp.xz + n.xz * 1.6) * 0.9; float base = texture2D(tOcc, (vWp.xz + n.xz * 0.25) / ${(HALF * 2).toFixed(1)} + 0.5).r;
            L *= mix(1.0, 0.45, smoothstep(0.2, 3.6, y)) * (0.75 + 0.25 * n.y) * step(-0.5, vWp.y + 6.0 * step(vWp.y, -0.0));
            if (vNeon.w < -0.5) { float a = abs(y - 0.07), b = abs(y - 3.87); L += vNeon.rgb * (exp(-a * 3.2) * 0.95 + exp(-a * 14.0) * 1.1 + exp(-b * 3.0) * 0.95 + exp(-b * 14.0) * 1.1); }
            else { float a = abs(y - vNeon.w); L += vNeon.rgb * (exp(-a * 4.0) * 0.8 + exp(-a * 16.0) * 1.0); }
            float ao = vWp.y < -0.05 ? 1.0 : mix(1.0, mix(0.45, 1.0, base), smoothstep(0.9, 0.0, y)); reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= ao; reflectedLight.indirectDiffuse += diffuseColor.rgb * L * ao; }`);
      });
  })();
  // neon tubes, lamps and lit panels: their own colour, hot in the middle
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  // a roof's floor: wet pavers with puddles; what is mirrored under it shows through
  const floorMat = (() => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, transparent: true, envMapIntensity: 0.75, depthWrite: true });
    return hook(m, 'floor' + hi, (s) => { rep(s, 'vertexShader', '#include <common>', '#include <common>\nvarying vec3 vWp, vWn;'); rep(s, 'vertexShader', '#include <project_vertex>', '#include <project_vertex>' + WORLDPOS); },
      (s) => {
        rep(s, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec3 vWp, vWn; float gPud, gRough; vec2 gRip;' + NOISE + `
          vec2 ripple(vec2 p, float t){ vec2 c = floor(p), f = fract(p) - 0.5; float h = h21(c), k = fract(t + h), w = floor(t + h); vec2 o = (vec2(h21(c + w * 1.7), h21(c - w * 2.3)) - 0.5) * 0.5, v = f - o; float d = length(v); return v / max(d, 0.02) * sin((d - k * 0.46) * 60.0) * smoothstep(0.07, 0.0, abs(d - k * 0.46)) * (1.0 - k) * 0.35; }`);
        rep(s, 'fragmentShader', '#include <color_fragment>', `#include <color_fragment>
          { vec2 p = vWp.xz; vec2 c = p / 1.0, id = floor(c), f = abs(fract(c) - 0.5); float w = max(fwidth(p.x), fwidth(p.y)); float gr = smoothstep(0.5, 0.485 - w, max(f.x, f.y)), h = h21(id * 0.37 + 5.1);
            vec4 d = texture2D(tDet, p * 0.31), b = texture2D(tDet, p * 0.052 + 0.21); float low = b.a * 0.62 + b.r * 0.3 + (h - 0.5) * 0.05 + (1.0 - gr) * 0.05 + texture2D(tOcc, p / ${(HALF * 2).toFixed(1)} + 0.5).b * 0.34; gPud = smoothstep(0.63, 0.68, low); float edge = smoothstep(0.56, 0.65, low);
            vec3 t = mix(vec3(0.05, 0.056, 0.08), vec3(0.082, 0.09, 0.115), h * 0.8 + 0.1) * (0.55 + 0.9 * d.r); t = mix(vec3(0.018, 0.02, 0.03), t, gr); t *= mix(1.0, 0.38, edge); diffuseColor.rgb = t;
            gRip = vec2(0.0); float open = texture2D(tOcc, p / ${(HALF * 2).toFixed(1)} + 0.5).g;
            ${hi ? 'if (open > 0.5 && length(vWp - cameraPosition) < 22.0) { gRip = (ripple(p * 2.1, uT * 1.3) + ripple(p * 3.3 + 7.0, uT * 1.7)) * (0.25 + 0.75 * gPud); }' : ''}
            gRough = mix(mix(0.42, 0.3, h) + (1.0 - gr) * 0.25 - d.r * 0.1, 0.04, max(gPud, edge * 0.45)); }`);
        rep(s, 'fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;');
        rep(s, 'fragmentShader', '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(gRip.x, 0.0, gRip.y, 0.0)).xyz);');
        rep(s, 'fragmentShader', '#include <lights_fragment_end>', `#include <lights_fragment_end>
          { float o = texture2D(tOcc, vWp.xz / ${(HALF * 2).toFixed(1)} + 0.5).r; reflectedLight.indirectDiffuse *= o; reflectedLight.directDiffuse *= o; reflectedLight.indirectSpecular *= mix(0.4, 1.0, o); reflectedLight.indirectDiffuse += diffuseColor.rgb * litAt(vWp.xz) * 3.6 * o; }`);
        rep(s, 'fragmentShader', '#include <opaque_fragment>', `float fz = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0); diffuseColor.a = 1.0 - clamp(mix(0.2 + 0.55 * fz, 0.55 + 0.45 * fz, gPud) * (1.0 + (gRip.x + gRip.y) * 1.6), 0.0, 0.94);\n#include <opaque_fragment>`);
      });
  })();
  // the glass underfoot on the bridges: a faint tint, wet, with a dotted grip and a frame
  const glassMat = (() => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, roughness: 0.06, metalness: 0, depthWrite: false, envMapIntensity: 1.1 });
    return hook(m, 'glass', (s) => { rep(s, 'vertexShader', '#include <common>', '#include <common>\nattribute vec2 cell; attribute vec3 tint; varying vec3 vWp, vWn, vTint; varying vec2 vCell;'); rep(s, 'vertexShader', '#include <project_vertex>', '#include <project_vertex>\n vCell = cell; vTint = tint;' + WORLDPOS); },
      (s) => {
        rep(s, 'fragmentShader', '#include <common>', '#include <common>\nvarying vec3 vWp, vWn, vTint; varying vec2 vCell; float gA;' + NOISE);
        rep(s, 'fragmentShader', '#include <color_fragment>', `#include <color_fragment>
          { vec2 f = abs(fract(vCell) - 0.5), w = fwidth(vCell); float bar = 1.0 - smoothstep(0.0, 1.0, (0.5 - max(f.x + 0.0, f.y) - 0.028) / max(w.x, w.y) + 0.5); vec2 g = fract(vCell * vec2(14.0, 13.0)) - 0.5; float dotr = smoothstep(0.24, 0.16, length(g)) * smoothstep(0.5, 0.2, max(w.x, w.y) * 14.0) * step(max(f.x, f.y), 0.43); vec4 d = texture2D(tDet, vWp.xz * vec2(0.2, 0.2) + vec2(0.0, uT * 0.01)), e = texture2D(tDet, vec2(vWp.x + vWp.z, vWp.x - vWp.z) * vec2(0.24, 0.07) + vec2(0.0, uT * 0.05));
            float drop = smoothstep(0.66, 0.78, e.b); vec3 col = mix(vec3(0.05, 0.075, 0.12), vec3(0.4, 0.5, 0.65), dotr * 0.6 + drop * 0.35); gA = 0.1 + 0.1 * d.a + dotr * 0.1 + drop * 0.1; col = mix(col, vec3(0.045, 0.05, 0.07), bar); gA = mix(gA, 0.97, bar); diffuseColor.rgb = col; }`);
        rep(s, 'fragmentShader', '#include <lights_fragment_end>', '#include <lights_fragment_end>\n { vec3 L = litAt(vWp.xz); reflectedLight.indirectDiffuse += diffuseColor.rgb * L * 2.4; reflectedLight.indirectDiffuse += L * 0.05; }');
        rep(s, 'fragmentShader', '#include <opaque_fragment>', 'float fz = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0); diffuseColor.a = clamp(gA + fz * 0.6, 0.0, 1.0);\n#include <opaque_fragment>');
      });
  })();

  // =====================================================================
  //  Gathering geometry: a group for each roof and each bridge, so what is out of sight isn't drawn
  // =====================================================================
  const groups = []; let G = null;
  const group = (mirror) => { G = { solid: [], glow: [], sign: [], mirror }; groups.push(G); return G; };
  const NONE = [0, 0, 0, 99], neonOf = (col, y) => { const c = srgb(col); return [c[0], c[1], c[2], y]; };
  function add(g, col, o) { o = o || {}; paint(g, col, o); g.userData.k = o.k || 0; g.userData.n = o.neon || NONE; G.solid.push(g); return g; }
  const slim = (w, h, d, b) => MK.cube(w, h, d, edge(w, h, d, b));
  // small or thin pieces get plain edges: nobody can see them
  const edge = (w, h, d, b) => { const m = Math.min(w, h, d); return m < (hi ? 0.06 : 0.3) ? 0 : b == null ? Math.min(0.05, m * 0.2) : b; };
  // a rounded box standing at y0. o: { r, m, e: finish, k: kind, neon, b: bevel, rx, rz }
  const box = (w, h, d, x, y0, z, yaw, col, o) => { o = o || {}; return add(MK.at(MK.cube(w, h, d, edge(w, h, d, o.b)), x, y0 + h / 2, z, o.rx || 0, yaw || 0, o.rz || 0), col, o); };
  const bright = (col, k) => { const c = srgb(col); return [Math.min(1.3, c[0] * 0.95 + (k == null ? 0.22 : k)), Math.min(1.3, c[1] * 0.95 + (k == null ? 0.22 : k)), Math.min(1.3, c[2] * 0.95 + (k == null ? 0.22 : k))]; };
  function glowBox(w, h, d, x, y, z, yaw, col, k) { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); if (yaw) g.rotateY(yaw); g.translate(x, y, z); paint(g, Array.isArray(col) ? col : bright(col, k)); G.glow.push(g); return g; }
  const glowAdd = (g, col, k) => { paint(g, Array.isArray(col) ? col : bright(col, k)); G.glow.push(g); };
  // things in a turned frame: L(x, y0, z) places them
  const frame = (cx, cz, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (x, z) => [cx + x * c + z * s, cz - x * s + z * c]; };
  const C = { con: '#6d7389', conD: '#4c5266', steel: '#3b4154', steelD: '#242938', steelL: '#8b93a8', rub: '#171a24' }, STEEL = { r: 0.4, m: 0.7, k: 2 }, DARK = { r: 0.5, m: 0.5, k: 2 };

  // ---------- signs: one picture holds them all ----------
  const SG = hi ? 2048 : 1024, signC = cv(SG, SG), sg = signC.getContext('2d'), signs = new Map();   // 4 across, 16 down
  const ICON = { ZAP: 'bolt', SKY: 'bowl', BLOCK: 'coin', NEON: 'star', CUBE: 'tv', RAIN: 'drop', PIXEL: 'slice', VOLT: 'bolt', STORM: 'note', BYTE: 'cup', DC: 'none' };
  function icon(g, n, S) {
    g.lineWidth = S * 0.09; g.beginPath();
    if (n === 'bolt') { g.moveTo(S * 0.1, -S * 0.45); g.lineTo(-S * 0.25, S * 0.06); g.lineTo(0, S * 0.06); g.lineTo(-S * 0.1, S * 0.45); g.lineTo(S * 0.27, -S * 0.1); g.lineTo(S * 0.02, -S * 0.1); g.closePath(); }
    else if (n === 'bowl') { g.arc(0, 0, S * 0.38, 0, PI); g.closePath(); g.moveTo(-S * 0.2, -S * 0.1); g.lineTo(S * 0.3, -S * 0.42); g.moveTo(0, -S * 0.1); g.lineTo(S * 0.4, -S * 0.3); }
    else if (n === 'coin') { g.arc(0, 0, S * 0.38, 0, PI * 2); g.moveTo(S * 0.14, -S * 0.14); g.lineTo(-S * 0.14, -S * 0.14); g.lineTo(-S * 0.14, S * 0.14); g.lineTo(S * 0.14, S * 0.14); }
    else if (n === 'star') { for (let i = 0; i <= 10; i++) { const a = -PI / 2 + i * PI / 5, r = S * (i % 2 ? 0.18 : 0.42); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }
    else if (n === 'tv') { g.rect(-S * 0.36, -S * 0.2, S * 0.72, S * 0.5); g.moveTo(-S * 0.2, -S * 0.42); g.lineTo(0, -S * 0.2); g.lineTo(S * 0.2, -S * 0.42); }
    else if (n === 'drop') { g.moveTo(0, -S * 0.42); g.bezierCurveTo(S * 0.1, -S * 0.15, S * 0.3, 0, S * 0.3, S * 0.15); g.arc(0, S * 0.15, S * 0.3, 0, PI); g.bezierCurveTo(-S * 0.3, 0, -S * 0.1, -S * 0.15, 0, -S * 0.42); }
    else if (n === 'slice') { g.moveTo(-S * 0.38, -S * 0.3); g.quadraticCurveTo(0, -S * 0.48, S * 0.38, -S * 0.3); g.lineTo(0, S * 0.42); g.closePath(); g.moveTo(S * 0.08, -S * 0.12); g.arc(0, -S * 0.12, S * 0.08, 0, 7); }
    else if (n === 'note') { g.arc(-S * 0.2, S * 0.26, S * 0.13, 0, 7); g.moveTo(-S * 0.07, S * 0.26); g.lineTo(-S * 0.07, -S * 0.36); g.lineTo(S * 0.3, -S * 0.42); g.lineTo(S * 0.3, S * 0.16); g.moveTo(S * 0.3, S * 0.18); g.arc(S * 0.18, S * 0.18, S * 0.13, 0, 7); }
    else if (n === 'cup') { g.moveTo(-S * 0.3, -S * 0.12); g.lineTo(S * 0.18, -S * 0.12); g.lineTo(S * 0.12, S * 0.36); g.lineTo(-S * 0.24, S * 0.36); g.closePath(); g.moveTo(S * 0.17, 0); g.arc(S * 0.17, S * 0.08, S * 0.12, -PI / 2, PI / 2); g.moveTo(-S * 0.14, -S * 0.24); g.lineTo(-S * 0.14, -S * 0.42); g.moveTo(S * 0.04, -S * 0.24); g.lineTo(S * 0.04, -S * 0.42); }
    g.stroke();
  }
  function signCell(word, col) {
    const key = word + col; if (signs.has(key)) return signs.get(key); const i = signs.size, w = SG / 4, h = SG / 16, x = (i % 4) * w, y = (i >> 2) * h, k = h / 128, g = sg;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.scale(k, k); const W = w / k; let q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#0d1122'); q.addColorStop(1, '#05060e'); g.fillStyle = q; g.fillRect(0, 0, W, 128); q = g.createRadialGradient(W / 2, 64, 10, W / 2, 64, W * 0.55); q.addColorStop(0, col); q.addColorStop(1, 'transparent'); g.globalAlpha = 0.3; g.fillStyle = q; g.fillRect(0, 0, W, 128); g.globalAlpha = 1;
    g.strokeStyle = '#1c2236'; g.lineWidth = 1; for (let u = 0; u < W; u += 16) { g.beginPath(); g.moveTo(u, 0); g.lineTo(u, 128); g.stroke(); }
    const n = ICON[word.split(' ')[0]] || 'none', has = n !== 'none', FS = Math.min(42, (W - (has ? 170 : 90)) / word.length * 0.98); g.font = `${FS}px "Press Start 2P", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round';
    const tube = (fn) => { g.shadowColor = col; g.shadowBlur = 22 * k; g.strokeStyle = g.fillStyle = col; fn(); fn(); g.shadowBlur = 5 * k; g.strokeStyle = g.fillStyle = 'rgba(255,255,255,.86)'; fn(1); g.shadowBlur = 0; };
    tube((core) => { g.lineWidth = core ? 2.5 : 7; g.beginPath(); const r = 16; g.moveTo(10 + r, 10); g.arcTo(W - 10, 10, W - 10, 118, r); g.arcTo(W - 10, 118, 10, 118, r); g.arcTo(10, 118, 10, 10, r); g.arcTo(10, 10, W - 10, 10, r); g.closePath(); g.stroke(); });
    if (has) { g.save(); g.translate(66, 64); tube((core) => { icon(g, n, core ? 70 : 72); }); g.restore(); } tube((core) => { if (core) g.globalAlpha = 0.9; g.fillText(word, W / 2 + (has ? 38 : 0), 68); g.globalAlpha = 1; });
    g.restore(); const r = [(x + 0.5) / SG, 1 - (y + h - 0.5) / SG, (x + w - 0.5) / SG, 1 - (y + 0.5) / SG]; signs.set(key, r); return r;
  }
  function signPlane(w, h, x, y, z, ry, word, col, to) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, r = signCell(word, col); for (let i = 0; i < 4; i++) uv.setXY(i, lerp(r[0], r[2], uv.getX(i)), lerp(r[1], r[3], uv.getY(i))); g.rotateY(ry); g.translate(x, y, z); (to || G.sign).push(g); }

  // ---------- halos: soft balls of light round lamps, all drawn at once ----------
  const halos = []; const halo = (x, y, z, size, col, k) => { const c = srgb(col); halos.push(x, y, z, size, c[0] * k, c[1] * k, c[2] * k); };

  // =====================================================================
  //  The roofs
  // =====================================================================
  const facades = [], cityBox = [], farSigns = [], marks = []; let outside = null;
  function tower(t, i) {
    const h = t.h; group(true); roofs.push([t.x, t.z, h]); glowSpot(t.x, t.z, h * 1.5, t.color, 0.2); glowSpot(t.x, t.z, h * 1.15, '#7f92ff', 0.2);
    // the ledge round the roof (outside the floor, so the mirror under it stays clear) and a tube below it
    for (const s of [-1, 1]) { box(h * 2 + 0.9, 0.62, 0.44, t.x, -0.63, t.z + s * (h + 0.21), 0, C.conD, { r: 0.6, k: 1, neon: neonOf(t.color, 0.3), b: 0.05 }); box(0.44, 0.62, h * 2 + 0.05, t.x + s * (h + 0.21), -0.63, t.z, 0, C.conD, { r: 0.6, k: 1, neon: neonOf(t.color, 0.3), b: 0.05 }); box(h * 2 + 1.3, 0.12, 0.3, t.x, -0.78, t.z + s * (h + 0.42), 0, C.steelD, DARK); box(0.3, 0.12, h * 2 + 1.3, t.x + s * (h + 0.42), -0.78, t.z, 0, C.steelD, DARK); }
    const roof = G; roof.mirror = { x: t.x, z: t.z }; outside = group(false);   // what hangs on the outside isn't mirrored
    for (const s of [-1, 1]) { glowBox(h * 2 + 0.98, 0.1, 0.07, t.x, -0.3, t.z + s * (h + 0.45), 0, t.color); glowBox(0.07, 0.1, h * 2 + 0.98, t.x + s * (h + 0.45), -0.3, t.z, 0, t.color);
      for (const s2 of [-1, 1]) { glowBox(0.12, 90, 0.12, t.x + s * (h + 0.16), -46, t.z + s2 * (h + 0.16), 0, t.color); for (const q of [-1, 1]) box(q > 0 ? 0.5 : 0.18, 90, q > 0 ? 0.18 : 0.5, t.x + s * (h + (q > 0 ? -0.2 : 0.06)), -91, t.z + s2 * (h + (q > 0 ? 0.06 : -0.2)), 0, C.steelD, { r: 0.5, m: 0.4, k: 2, neon: neonOf(t.color, 0.3) }); } }
    for (let y = -13.6, k = 0; y > -90; y -= 13.6, k++) for (const s of [-1, 1]) { box(h * 2 + 0.7, 0.5, 0.36, t.x, y, t.z + s * (h + 0.16), 0, C.conD, { r: 0.6, k: 1 }); box(0.36, 0.5, h * 2 + 0.7, t.x + s * (h + 0.16), y, t.z, 0, C.conD, { r: 0.6, k: 1 }); if (k % 2 === 0) { glowBox(h * 2 + 0.72, 0.07, 0.05, t.x, y + 0.02, t.z + s * (h + 0.35), 0, t.color, 0.1); glowBox(0.05, 0.07, h * 2 + 0.72, t.x + s * (h + 0.35), y + 0.02, t.z, 0, t.color, 0.1); } }
    facades.push([t.x, t.z, h, i]); G = roof;   // everything until the next tower or bridge stands on this roof
  }
  function parapet(x, z, w, d, col) {
    const along = w > d, len = Math.max(w, d), yaw = along ? 0 : PI / 2, L = frame(x, z, yaw), neon = neonOf(col, 0.6);
    box(len, 0.5, 0.34, x, 0, z, yaw, C.con, { r: 0.6, k: 1, neon, b: 0.02 }); box(len + 0.02, 0.09, 0.44, x, 0.49, z, yaw, C.steelD, { r: 0.4, m: 0.6, k: 2, neon, b: 0.025 }); box(len, 0.1, 0.42, x, 0, z, yaw, C.conD, { r: 0.6, k: 1, b: 0.02 });
    glowBox(along ? len : 0.07, 0.055, along ? 0.07 : len, x, 0.6, z, 0, col); const n = Math.max(1, Math.round(len / 2.4)); for (let i = 0; i <= n; i++) { const [px, pz] = L(clamp(-len / 2 + i * len / n, -len / 2 + 0.09, len / 2 - 0.09), 0); box(0.16, 0.57, 0.43, px, 0, pz, yaw, C.steel, STEEL); }
    const a = L(-len / 2, 0), b = L(len / 2, 0); glowLine(a[0], a[1], b[0], b[1], col, 0.85, 2.6); foot(x, z, w, d, 0, 0.4, 0.55);
  }
  function lamp(x, z) {
    add(MK.at(MK.turn([[0, 0], [0.2, 0], [0.2, 0.05], [0.13, 0.09], [0.125, 0.5], [0.11, 0.54], [0.09, 0.62], [0.085, 3.05], [0.11, 3.09], [0.11, 3.16], [0.08, 3.2], [0, 3.2]], hi ? 12 : 8), x, 0, z), C.steel, STEEL); for (let i = 0; i < 4; i++) box(0.05, 0.03, 0.05, x + (i % 2 ? 0.13 : -0.13), 0.05, z + (i > 1 ? 0.13 : -0.13), 0, C.steelL, STEEL);
    add(MK.at(MK.turn([[0, 3.62], [0.1, 3.62], [0.3, 3.53], [0.31, 3.49], [0.27, 3.475], [0, 3.475]], hi ? 16 : 10), x, 0, z), C.steelD, { r: 0.35, m: 0.7 }); { const was = G; G = outside; glowAdd(MK.at(MK.turn([[0, 3.2], [0.12, 3.2], [0.23, 3.3], [0.25, 3.475], [0, 3.476]], hi ? 14 : 8), x, 0, z), [1.25, 1.12, 0.85]); G = was; }   // (its reflection would be a white blob on the floor)
    for (const a of [0, PI / 2]) add(MK.at(MK.turn([[0.255, -0.015], [0.27, -0.015], [0.27, 0.015], [0.255, 0.015]], hi ? 14 : 8), x, 3.34, z, 0, a), C.steelD, { r: 0.35, m: 0.7 }); glowSpot(x, z, 6.4, '#ffdc9a', 0.62); foot(x, z, 0.3, 0.3, 0, 0.3, 0.6); halo(x, 3.36, z, 3.1, '#ffd48a', 0.5);
  }
  function crate(w, x, y0, z, yaw, col) {
    const L = frame(x, z, yaw), e = w * 0.1, h = w, k = hash(x * 10, z * 10, y0 * 7), dk = mix(col, '#0c0e18', 0.45), lt = mix(col, '#ffffff', 0.18), P = { r: 0.5, m: 0.15, k: 2 }, at = (lx, ly, lz, bw, bh, bd, c, o) => { const p = L(lx, lz); return box(bw, bh, bd, p[0], y0 + ly, p[1], yaw, c, o || P); };
    at(0, e * 0.5, 0, w - e, h - e, w - e, dk, { r: 0.6, m: 0.1, k: 2, b: 0.02 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const o = w / 2 - e / 2; at(a * o, 0, b * o, e, h, e, col, { r: 0.45, m: 0.15, k: 2, b: e * 0.22 }); at(0, a > 0 ? h - e : 0, b * o, w - e, e, e, lt, P); at(b * o, a > 0 ? h - e : 0, 0, e, e, w - e, lt, P); for (const c of [0, 1]) at(a * (w / 2 - e * 0.62), c * (h - e * 1.24), b * (w / 2 - e * 0.62), e * 1.24, e * 1.24, e * 1.24, C.steelD, { r: 0.35, m: 0.7, k: 2 }); }
    for (let i = 0; i < 4; i++) { const f = frame(0, 0, i * PI / 2), face = (u, v, bw, bh, bd, rz, c, o) => { const q = f(u, w / 2 - e * 0.45), p = L(q[0], q[1]); const g = slim(bw, bh, bd, 0.014); MK.at(g, 0, 0, 0, 0, 0, rz || 0); MK.at(g, p[0], y0 + v, p[1], 0, yaw + i * PI / 2, 0); add(g, c, o || P); };
      if (k < 0.55) { const s = (i % 2 ? 1 : -1), l = Math.hypot(w - 2 * e, h - 2 * e); face(0, h / 2, l, e * 0.85, e * 0.5, s * PI / 4, col); face(0, h / 2, w * 0.34, w * 0.26, e * 0.56, 0, dk, P); face(0, h / 2, w * 0.28, w * 0.04, e * 0.6, 0, '#e8ecf4', { r: 0.6 }); face(0, h / 2 - w * 0.07, w * 0.18, w * 0.03, e * 0.6, 0, '#e8ecf4', { r: 0.6 }); }
      else { for (let j = -2; j <= 2; j++) face(j * w * 0.15, h / 2, w * 0.07, h - 2.3 * e, e * 0.42, 0, col); face(0, h * 0.62, w * 0.36, e * 0.5, e * 0.72, 0, C.steelD, { r: 0.35, m: 0.7 }); } }
    if (y0 < 0.01) foot(x, z, w, w, yaw, 0.45, 0.85);
  }
  function vent(x, z, yaw, col) {
    const L = frame(x, z, yaw), B = (lx, y, lz, w, h, d, c, o) => { const p = L(lx, lz); return box(w, h, d, p[0], y, p[1], yaw, c, o); }, M = { r: 0.4, m: 0.55, k: 2 }, body = '#97a3ba';
    B(0, 0.1, 0, 1.76, 0.88, 1.26, body, Object.assign({ neon: neonOf(col, 1.02), b: 0.05 }, M)); B(0, 0.95, 0, 1.8, 0.09, 1.3, C.steel, M); for (const a of [-1, 1]) for (const b of [-1, 1]) B(a * 0.72, 0, b * 0.5, 0.2, 0.12, 0.2, C.rub, { r: 0.8 });
    for (const s of [-1, 1]) { B(-0.22, 0.2, s * 0.625, 1.16, 0.66, 0.03, C.steelD, DARK); for (let i = 0; i < 8; i++) { const p = L(-0.22, s * 0.64); box(1.12, 0.05, 0.05, p[0], 0.23 + i * 0.078, p[1], yaw, C.steelL, { r: 0.35, m: 0.7, k: 2, rx: 0, b: 0.008 }); } B(0.62, 0.26, s * 0.632, 0.36, 0.5, 0.02, C.steel, M); B(0.62, 0.58, s * 0.642, 0.2, 0.08, 0.02, '#ffd34a', { r: 0.5 }); B(0.76, 0.4, s * 0.65, 0.03, 0.12, 0.03, C.steelL, STEEL); }
    glowBox(1.83, 0.045, 1.33, x, 1.035, z, yaw, col); B(0, 1.03, 0, 1.78, 0.035, 1.28, C.steel, M);
    const f = L(-0.3, 0); add(MK.at(MK.turn([[0.3, 0], [0.45, 0], [0.45, 0.03], [0.4, 0.06], [0.4, 0.36], [0.43, 0.4], [0.37, 0.4], [0.36, 0.1], [0, 0.1]], hi ? 20 : 12), f[0], 1.05, f[1]), body, M); for (let i = 0; i < 5; i++) add(MK.at(slim(0.3, 0.02, 0.13, 0.006), f[0] + Math.cos(i * PI * 0.4) * 0.19, 1.3, f[1] - Math.sin(i * PI * 0.4) * 0.19, 0.4, i * PI * 0.4, 0), C.steelD, STEEL); add(MK.at(MK.turn([[0, 0], [0.09, 0], [0.09, 0.08], [0.05, 0.1], [0, 0.1]], 10), f[0], 1.28, f[1]), C.steelL, STEEL);
    for (const r of [0.14, 0.26, 0.37]) add(MK.at(MK.turn([[r - 0.008, 0], [r + 0.008, 0], [r + 0.008, 0.015], [r - 0.008, 0.015], [r - 0.008, 0]], hi ? 18 : 10), f[0], 1.43, f[1]), C.steelD, STEEL); for (const a of [0, PI / 2]) add(MK.at(slim(0.76, 0.015, 0.02, 0.004), f[0], 1.44, f[1], 0, a + yaw, 0), C.steelD, STEEL);
    const q = L(0.55, 0.25); add(MK.at(MK.turn([[0, 0], [0.1, 0], [0.1, 0.3], [0.14, 0.31], [0.14, 0.36], [0, 0.42]], 12), q[0], 1.05, q[1]), C.steelL, STEEL); foot(x, z, 1.8, 1.3, yaw, 0.5, 0.85); const a = L(-0.9, 0), b = L(0.9, 0); glowLine(a[0], a[1], b[0], b[1], col, 0.35, 1.9);
  }
  function barrier(x, z, yaw, col) {
    const L = frame(x, z, yaw), B = (lx, y, w, h, d, c, o) => { const p = L(lx, 0); return box(w, h, d, p[0], y, p[1], yaw, c, o); }, neon = neonOf(col, 1.08), K = { r: 0.6, k: 1, neon };
    B(0, 0, 3.6, 0.24, 0.5, C.conD, Object.assign({ b: 0.03 }, K)); B(0, 0.22, 3.56, 0.8, 0.4, C.con, Object.assign({ b: 0.03 }, K)); B(0, 1.0, 3.62, 0.09, 0.48, C.steelD, { r: 0.4, m: 0.6, k: 2, neon, b: 0.02 }); for (const u of [-1.7, -0.58, 0.58, 1.7]) B(u, 0.02, 0.16, 1.02, 0.47, C.steel, STEEL);
    for (const s of [-1, 1]) for (const u of [-1.14, 0, 1.14]) { const g = slim(0.74, 0.42, 0.03, 0.01), p = L(u, s * 0.205); add(MK.at(g, p[0], 0.62, p[1], 0, yaw, 0), C.conD, { r: 0.55, k: 3, neon }); for (let i = 0; i < 3; i++) { const q = L(u - 0.2 + i * 0.2, s * 0.222); add(MK.at(slim(0.09, 0.3, 0.014, 0.004), q[0], 0.62, q[1], 0, yaw, -0.5), i % 2 ? '#1b1f2c' : '#e0a92a', { r: 0.6, k: 2 }); } }
    glowBox(3.6, 0.05, 0.08, x, 1.105, z, yaw, col); foot(x, z, 3.6, 0.5, yaw, 0.45, 0.8); const a = L(-1.8, 0), b = L(1.8, 0); glowLine(a[0], a[1], b[0], b[1], col, 0.5, 2.0);
  }
  function pillar(x, z, col) {
    const K = { r: 0.6, k: 1, neon: neonOf(col, 3.0) }, K2 = { r: 0.6, k: 1, neon: neonOf(col, 0.5) }; box(0.99, 0.42, 0.99, x, 0, z, 0, C.conD, Object.assign({ b: 0.05 }, K2)); box(0.86, 2.6, 0.86, x, 0.42, z, 0, C.con, Object.assign({ b: 0.06 }, K2)); box(0.99, 0.5, 0.99, x, 3.08, z, 0, C.conD, Object.assign({ b: 0.05 }, K)); box(0.9, 0.12, 0.9, x, 2.9, z, 0, C.steelD, Object.assign({}, DARK, { neon: K.neon }));
    for (const y of [0.45, 3.02]) glowBox(0.94, 0.075, 0.94, x, y + 0.02, z, 0, col); for (const a of [0, 1, 2, 3]) { const f = frame(x, z, a * PI / 2), p = f(0, 0.44); add(MK.at(slim(0.34, 2.1, 0.04, 0.012), p[0], 1.72, p[1], 0, a * PI / 2, 0), C.steelD, { r: 0.4, m: 0.6, k: 2 }); const q = f(0, 0.465); const g = new THREE.BoxGeometry(0.05, 1.8, 0.012); g.deleteAttribute('uv'); g.rotateY(a * PI / 2); g.translate(q[0], 1.72, q[1]); glowAdd(g, col, 0.12); }
    foot(x, z, 1, 1, 0, 0.5, 0.85); glowSpot(x, z, 3.2, col, 0.42);
  }
  function post(x, z, h) { box(0.36, 0.05, 0.36, x, 0, z, 0, C.steel, STEEL); box(0.19, h, 0.19, x, 0, z, 0, C.steelD, { r: 0.4, m: 0.6, k: 2, b: 0.03 }); box(0.24, 0.08, 0.24, x, h - 0.05, z, 0, C.steel, STEEL); for (const y of [0.5, 1.6]) box(0.215, 0.05, 0.215, x, y, z, 0, C.steelL, STEEL); foot(x, z, 0.3, 0.3, 0, 0.3, 0.6); }
  function sign(x, z, rot, word, col) {
    const L = frame(x, z, rot); for (const s of [-1, 1]) { const p = L(s * 1.3, 0); post(p[0], p[1], 3.4); } box(3.12, 0.86, 0.12, x, 2.32, z, rot, C.rub, { r: 0.5, m: 0.4, k: 2, b: 0.03 }); for (const y of [2.26, 3.14]) box(3.2, 0.06, 0.18, x, y, z, rot, C.steel, STEEL);
    for (const s of [0, 1]) { const f = frame(x, z, rot + s * PI), p = f(0, 0.066); signPlane(3.0, 0.75, p[0], 2.75, p[1], rot + s * PI, word, col); } const a = L(-1.4, 0), b = L(1.4, 0); glowLine(a[0], a[1], b[0], b[1], col, 0.7, 3.4); halo(x, 2.75, z, 4.4, col, 0.16);
  }
  // the two tall walls round a flag, in the team's colour, and its stand
  function fort(x, z, w, d, team) {
    const along = w > d, len = Math.max(w, d), yaw = along ? 0 : PI / 2, L = frame(x, z, yaw), neon = neonOf(team, 2.4), K = { r: 0.5, k: 3, neon };
    box(len, 2.36, 0.4, x, 0, z, yaw, C.con, Object.assign({ b: 0.03 }, K)); box(len + 0.0, 0.3, 0.5, x, 0, z, yaw, C.conD, { r: 0.6, k: 1, b: 0.03 }); box(len + 0.02, 0.1, 0.5, x, 2.3, z, yaw, C.steelD, { r: 0.4, m: 0.6, k: 2, neon, b: 0.02 }); for (const u of [-1, -0.34, 0.34, 1]) { const p = L(u * (len / 2 - 0.1), 0); box(0.2, 2.34, 0.49, p[0], 0, p[1], yaw, C.steel, STEEL); }
    for (const s of [-1, 1]) for (const u of [-0.67, 0, 0.67]) { const p = L(u * (len / 2 - 0.1), s * 0.206); add(MK.at(slim(0.98, 1.5, 0.04, 0.015), p[0], 1.22, p[1], 0, yaw, 0), u ? C.conD : mix(team, '#141826', 0.45), { r: 0.45, m: 0.2, k: 2, neon }); if (!u) { const q = L(0, s * 0.232); for (let i = 0; i < 3; i++) { const g = slim(0.5, 0.11, 0.02, 0.006); add(MK.at(MK.at(g, 0, 0, 0, 0, 0, 0), q[0], 0.85 + i * 0.34, q[1], 0, yaw, 0), '#eef2fa', { r: 0.5, k: 2 }); } } }
    glowBox(len + 0.02, 0.07, 0.1, x, 2.43, z, yaw, team); const a = L(-len / 2, 0), b = L(len / 2, 0); glowLine(a[0], a[1], b[0], b[1], team, 0.7, 3.4); foot(x, z, len, 0.5, yaw, 0.6, 0.85);
  }
  function plinth(x, z, team) { add(MK.at(MK.turn([[0, 0], [0.8, 0], [0.8, 0.09], [0.7, 0.12], [0.7, 0.2], [0.62, 0.25], [0.2, 0.25], [0.16, 0.31], [0, 0.31]], 8, { crease: 10 }), x, 0, z, 0, PI / 8), C.steel, STEEL); glowAdd(MK.at(MK.turn([[0.7, 0.125], [0.725, 0.13], [0.725, 0.185], [0.7, 0.19]], 8, { crease: 10 }), x, 0, z, 0, PI / 8), team); glowSpot(x, z, 4.4, team, 0.75); foot(x, z, 1.4, 1.4, 0, 0.5, 0.7); }
  function corePlinth(x, z) {
    add(MK.at(MK.turn([[0, 0], [1.02, 0], [1.02, 0.16], [0.9, 0.22], [0.9, 0.44], [1.0, 0.5], [1.0, 0.58], [0.8, 0.64], [0.5, 0.6], [0, 0.56]], 8, { crease: 10 }), x, 0, z, 0, PI / 8), C.steel, STEEL); for (const [y, r] of [[0.33, 0.915], [0.6, 0.93]]) glowAdd(MK.at(MK.turn([[r - 0.03, y - 0.035], [r, y - 0.03], [r, y + 0.03], [r - 0.03, y + 0.035]], 8, { crease: 10 }), x, 0, z, 0, PI / 8), '#ffe14d'); glowAdd(MK.at(MK.turn([[0, 0.575], [0.42, 0.61], [0.42, 0.6], [0, 0.565]], 16), x, 0, z), [1.2, 0.95, 0.35]);
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, c = Math.cos(a), s = Math.sin(a); add(MK.tube([[x + c * 0.98, 0.12, z + s * 0.98], [x + c * 1.12, 0.5, z + s * 1.12], [x + c * 1.0, 1.0, z + s * 1.0], [x + c * 0.78, 1.22, z + s * 0.78]], [0.09, 0.08, 0.06, 0.03], hi ? 8 : 6), C.steelD, STEEL); glowAdd(MK.at(MK.ball(0.05, 0.05, 0.05, 8), x + c * 0.77, 1.23, z + s * 0.77), '#ffe14d', 0.5); }
    glowSpot(x, z, 7.5, '#ffcf3a', 0.85); foot(x, z, 2, 2, 0, 0.6, 0.75);
  }
  const puddles = [], puddle = (x, z, w, d, yaw) => puddles.push([x, z, w, d, yaw]);
  const mark = (kind, x, z, w, d, yaw, col) => marks.push([kind, x, z, w, d, yaw, col]);
  function pad(x, z, col, size) { mark('ring', x, z, size || 3.2, size || 3.2, 0, col); glowSpot(x, z, 2.7, col, 0.5); }
  // a big sign on the side of a building: (x, y, z) is on its wall, facing ry. framed: with a box behind it, for the ones up close
  function billboard(x, y, z, w, h, ry, word, col, framed) {
    const nx = Math.sin(ry), nz = Math.cos(ry), o = framed ? 0.32 : 0.2;
    if (framed) { const was = G; G = outside; box(w + 0.6, h + 0.6, 0.3, x + nx * 0.14, y - h / 2 - 0.3, z + nz * 0.14, ry, C.rub, DARK); for (const s of [-1, 1]) box(w + 0.8, 0.14, 0.5, x + nx * 0.2, y + s * (h / 2 + 0.3) - 0.07, z + nz * 0.2, ry, C.steel, STEEL); G = was; }
    signPlane(w, h, x + nx * o, y, z + nz * o, ry, word, col, farSigns);
  }

  // =====================================================================
  //  The bridges
  // =====================================================================
  const glassG = [];
  function bridge(b, W, H, at) {
    group(false); const L = b.L, yaw = b.yaw, col = b.color, tint = mix(b.color, '#7c8398', 0.86), side = mix(b.color, '#5b6176', 0.93), nn = neonOf(col, -1), B = (lx, y, lz, w, h, d, c, o) => { const p = at(lx, lz); return box(w, h, d, p[0], y, p[1], yaw, c, o); }, N = (lx, y, lz, w, h, d, c, k) => { const p = at(lx, lz); return glowBox(w, h, d, p[0], y, p[1], yaw, c, k); };
    // the glass and its frame
    const fg = new THREE.PlaneGeometry(W + 0.98, L, 1, 1); fg.rotateX(-PI / 2); const n4 = 4, uv = fg.attributes.uv, cell = new Float32Array(n4 * 2), tn = new Float32Array(n4 * 3), tc = srgb(col); for (let i = 0; i < n4; i++) { cell[i * 2] = (uv.getX(i) - 0.5) * (W + 0.98) / b.csx + 0.5 + 0.0; cell[i * 2 + 1] = uv.getY(i) * L / b.csz; tn.set(tc, i * 3); } fg.setAttribute('cell', new THREE.BufferAttribute(cell, 2)); fg.setAttribute('tint', new THREE.BufferAttribute(tn, 3)); fg.rotateY(yaw); const m = at(0, L / 2); fg.translate(m[0], 0.006, m[1]); glassG.push(fg);
    const S2 = { r: 0.45, m: 0.55, k: 2 }; for (let i = 0; i <= b.N; i++) B(0, -0.3, i * b.csz, W + 1, 0.27, 0.12, C.steelD, S2); for (let j = 0; j <= b.M; j++) B(-W / 2 + j * b.csx, -0.42, L / 2, 0.12, 0.38, L, C.steelD, S2); B(-W / 2 - 0.2, -1.25, L / 2, 0.56, 1.1, L, C.steel, S2); B(W / 2 + 0.2, -1.25, L / 2, 0.56, 1.1, L, C.steel, S2);
    // side walls, their ribs outside and in, the tubes, the roof
    for (const s of [-1, 1]) {
      B(s * (W / 2 + 0.25), -0.2, L / 2, 0.5, 4.8, L, side, { r: 0.55, k: 1, neon: nn, b: 0.01 });
      for (let i = 0; i <= b.N; i++) { const z = clamp(i * b.csz, 0.13, L - 0.13); B(s * (W / 2 + 0.02), 0, z, 0.1, H, 0.2, C.steel, { r: 0.4, m: 0.6, k: 2, neon: nn, b: 0.02 }); B(s * (W / 2 + 0.56), -1.2, z, 0.2, 5.9, 0.26, C.steel, S2); if (i < b.N) { const p = at(s * (W / 2 + 0.55), z), q = at(s * (W / 2 + 0.55), Math.min(L - 0.13, z + b.csz)), y0 = i % 2 ? 0.1 : 3.9, y1 = i % 2 ? 3.9 : 0.1; add(MK.tube([[p[0], y0, p[1]], [q[0], y1, q[1]]], 0.06, 6, { straight: 1 }), C.steelD, S2); } }
      N(s * (W / 2 + 0.68), 4.42, L / 2, 0.06, 0.12, L, col); N(s * (W / 2 + 0.68), -0.18, L / 2, 0.06, 0.12, L, col); N(s * (W / 2 - 0.055), 3.87, L / 2, 0.05, 0.07, L, col); N(s * (W / 2 - 0.055), 0.07, L / 2, 0.05, 0.06, L, col); B(s * (W / 2 - 0.02), 3.93, L / 2, 0.12, 0.06, L, C.steelD, S2); B(s * (W / 2 - 0.02), 0.0, L / 2, 0.12, 0.035, L, C.steelD, S2);
      const a = at(s * (W / 2 - 0.05), 0), z = at(s * (W / 2 - 0.05), L); glowLine(a[0], a[1], z[0], z[1], col, 0.62, 2.0); B(s * 2.6, H - 0.14, L / 2, 0.16, 0.09, L, C.steelL, S2);
    }
    B(0, H, L / 2, W + 1, 0.4, L, C.conD, { r: 0.6, k: 1, b: 0.02 }); for (let i = 0; i <= b.N; i++) { const z = clamp(i * b.csz, 0.1, L - 0.1); B(0, H - 0.1, z, W, 0.12, 0.18, C.steel, { r: 0.4, m: 0.6, k: 2, neon: nn }); B(0, H + 0.4, z, W + 1.2, 0.1, 0.24, C.steel, S2); } for (const x of [-1.4, 1.1]) B(x, H + 0.42, L / 2, 0.24, 0.2, L, C.steelL, S2);
    for (let i = 1; i < b.N; i += 2) { const z = (i + 0.5) * b.csz; B(0, H - 0.075, z, 2.0, 0.09, 0.66, C.steelD, S2); N(0, H - 0.08, z, 1.84, 0.02, 0.5, [1.15, 1.2, 1.3]); for (const x of [-0.31, 0.31]) B(x, H - 0.1, z, 0.03, 0.03, 0.5, C.steelD, S2); const p = at(0, z); glowSpot(p[0], p[1], 4.6, '#dfe8ff', 0.6); }
    // a lit doorway at each end
    for (const e of [0, 1]) { const z = e ? L - 0.12 : 0.12; for (const s of [-1, 1]) { B(s * (W / 2 + 0.3), 0, z, 0.56, H + 0.5, 0.36, C.steel, S2); N(s * (W / 2 + 0.3), H / 2, z + (e ? 0.19 : -0.19), 0.1, H - 0.4, 0.02, col); } B(0, H - 0.05, z, W + 1.2, 0.5, 0.34, C.steel, S2); N(0, H + 0.2, z + (e ? 0.18 : -0.18), W, 0.1, 0.02, col); const p = at(0, e ? L : 0), q = [at(-W / 2, e ? L : 0), at(W / 2, e ? L : 0)]; glowLine(q[0][0], q[0][1], q[1][0], q[1][1], col, 0.8, 2.6); mark('hazard', ...at(0, e ? L + 0.38 : -0.38), W, 0.62, yaw, '#e8b02a'); void p; }
    const c = at(0, L / 2); covers.push([c[0], c[1], W + 1, L, yaw]); for (const s of [-1, 1]) { const p = at(s * (W / 2 + 0.2), L / 2); foot(p[0], p[1], 0.4, L, yaw, 0.5, 0.6); }
  }
  // one wall of the maze: `u` long along x (or z), with its tubes. ends: draw a post at each end
  function mazeWall(b, at, lx, lz, len, along, H, T) {
    const nn = neonOf(b.color, -1), tint = mix(b.color, '#8088a0', 0.84), p = at(lx, lz), yaw = b.yaw + (along ? 0 : PI / 2), L = frame(p[0], p[1], yaw), S2 = { r: 0.4, m: 0.6, k: 2, neon: nn, b: 0.02 };
    box(len, H, T - 0.03, p[0], 0, p[1], yaw, tint, { r: 0.5, k: 1, neon: nn, b: 0.015 }); for (const s of [-1, 1]) { const q = L(s * (len / 2 - 0.1), 0); box(0.21, H, T + 0.03, q[0], 0, q[1], yaw, C.steel, S2); }
    for (const s of [-1, 1]) { const q = L(0, s * (T / 2 + 0.02)); for (const [y, h] of [[0.07, 0.055], [3.87, 0.07]]) glowBox(len - 0.42, h, 0.03, q[0], y, q[1], yaw, b.color); const r = L(0, s * (T / 2 - 0.01)); box(len - 0.42, 0.045, 0.06, r[0], 3.92, r[1], yaw, C.steelD, S2); box(len - 0.42, 0.03, 0.06, r[0], 0.0, r[1], yaw, C.steelD, S2); if (hash(lx * 9, lz * 9, s + 2) < 0.4) { const g = slim(0.62, 0.8, 0.03, 0.012), o = L((hash(lz * 7, lx * 3, s) - 0.5) * (len - 1.6), s * (T / 2 - 0.005)); add(MK.at(g, o[0], 1.9, o[1], 0, yaw, 0), C.steelD, S2); for (let i = 0; i < 4; i++) add(MK.at(slim(0.5, 0.05, 0.02, 0.005), o[0] + Math.sin(yaw) * s * 0.02, 1.66 + i * 0.16, o[1] + Math.cos(yaw) * s * 0.02, 0, yaw, 0), C.steelL, S2); } }
    const a = L(-len / 2, 0), z = L(len / 2, 0); glowLine(a[0], a[1], z[0], z[1], b.color, 0.42, 1.7); foot(p[0], p[1], len, T, yaw, 0.4, 0.55);
  }

  // =====================================================================
  //  The city, and the storm over it
  // =====================================================================
  // windows are worked out from where a point is, so they are the same size on every building and sharp at any distance
  const WIN = `
    varying vec3 vP, vN; varying vec4 vS; uniform float uFlash, uT; uniform vec3 fogColor; uniform float fogDensity;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    vec3 tone(float k, float s){ vec3 a = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.82, 0.55), h21(vec2(k, 1.3))), b = mix(vec3(0.35, 0.7, 1.0), vec3(0.75, 0.9, 1.0), h21(vec2(k, 2.7))); vec3 c = s < 0.45 ? a : s < 0.8 ? b : mix(a, b, step(0.5, h21(vec2(k, 4.1)))); return h21(vec2(k, 9.7)) > 0.965 ? vec3(1.0, 0.3, 0.75) : c; }`;
  const cityMat = (near) => new THREE.ShaderMaterial({ fog: false, uniforms: { uFlash: U.uFlash, uT: U.uT, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.0068 } }, vertexShader: `
      attribute vec4 seed; varying vec3 vP, vN; varying vec4 vS;
      void main(){ vec4 p = ${near ? 'vec4(position, 1.0)' : 'instanceMatrix * vec4(position, 1.0)'}; vP = p.xyz; vN = normal; vS = seed; gl_Position = projectionMatrix * viewMatrix * p; }`, fragmentShader: WIN + `
      void main(){ vec3 n = vN; float side = step(abs(n.y), 0.5); float u = abs(n.x) > 0.5 ? vP.z : vP.x; vec2 size = ${near ? 'vec2(1.5, 1.94)' : 'mix(vec2(2.4, 3.2), vec2(3.4, 3.7), vS.y)'}; vec2 q = vec2(u, vP.y) / size, id = floor(q), f = fract(q), w = fwidth(q); float far = smoothstep(0.35, 1.1, max(w.x, w.y));
        float s = floor(vS.x * 977.0 + 0.5), row = h21(vec2(id.y, s + 3.0)), lit = step(h21(id + s), mix(0.16, 0.5, vS.z) * (row > 0.86 ? 1.9 : row < 0.18 ? 0.15 : 1.0)), k = h21(id * 1.7 + s + 0.5); vec2 a = smoothstep(vec2(0.12, 0.14) - w, vec2(0.12, 0.14) + w, f) * smoothstep(vec2(0.12, 0.2) - w, vec2(0.12, 0.2) + w, 1.0 - f); float win = a.x * a.y; win *= 1.0 - 0.8 * (1.0 - smoothstep(0.02, 0.02 + w.x * 1.5, abs(f.x - 0.5))) * step(vS.w, 0.5);
        vec3 wall = mix(vec3(0.012, 0.016, 0.036), vec3(0.03, 0.026, 0.05), vS.w) * (0.7 + 0.6 * h21(vec2(id.y, s))) * (0.75 + 0.35 * abs(n.x)); vec3 glass = vec3(0.012, 0.02, 0.05) + vec3(0.02, 0.03, 0.06) * f.y; float blind = step(h21(id + s + 7.0), 0.4) * step(1.0 - h21(id + s + 8.0) * 0.6, f.y); vec3 in0 = tone(k * 40.0 + s, vS.y) * (0.35 + 0.75 * f.y) * mix(1.0, 0.35, blind) * (0.45 + 0.75 * k);
        vec3 c = mix(wall, mix(glass, in0, lit), win), av = mix(wall, tone(floor(vP.y / 20.0) + s, vS.y) * 0.5, mix(0.07, 0.24, vS.z)); c = mix(c, av, far);
        vec3 roof = vec3(0.02, 0.023, 0.04) * (0.6 + 0.8 * h21(floor(vP.xz * 0.7) + s)) + vec3(0.008, 0.01, 0.02) * step(0.93, fract(vP.x * 0.31)); c = mix(roof, c, side);
        c += uFlash * vec3(0.09, 0.1, 0.17) * (0.35 + 0.65 * max(n.y, 0.0) + 0.25 * abs(n.z));
        float deep = smoothstep(-70.0, -300.0, vP.y); c = mix(c, vec3(0.32, 0.1, 0.16) * 0.55 + vec3(0.25, 0.13, 0.03) * 0.5, deep * 0.9);   // the glow of the streets, far down
        float d = length(vP - cameraPosition), fg = 1.0 - exp(-fogDensity * fogDensity * d * d * 0.75); c = mix(c, mix(fogColor, vec3(0.1, 0.045, 0.09), smoothstep(-20.0, -160.0, vP.y) * 0.7), fg);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const cityM = cityMat(false), shaftM = cityMat(true);
  // list: [x, top, z, w, d, kind of light: 0 warm, 1 cool, 2 both]. Each becomes one to three stacked blocks with plant on the roof
  function city(list) {
    const put = (x, y, z, w, h, d, s) => cityBox.push([x, y, z, w, h, d, s]);
    for (const [x, top, z, w, d, tone] of list) {
      const r = (k) => hash(x * 3.1, z * 3.7, k), s = [r(1), [0.2, 0.6, 0.9][tone], r(3), r(4)], near = Math.hypot(x, z) < 190, bot = -440, st = r(5);
      if (st < 0.4) put(x, (top + bot) / 2, z, w, top - bot, d, s);
      else { const h1 = 8 + r(6) * 22, k1 = 0.66 + r(7) * 0.16; put(x, (top - h1 + bot) / 2, z, w, top - h1 - bot, d, s); if (st > 0.75) { put(x, top - h1 * 0.72, z, w * 0.86, h1 * 0.56, d * 0.86, s); put(x + (r(8) - 0.5) * w * 0.1, top - h1 * 0.5, z, w * k1 * 0.8, h1, d * k1 * 0.8, s); } else put(x, top - h1 / 2, z, w * k1, h1, d * k1, s); }
      if (near) { const n = [0, 0, 0, 0.3], tw = w * (st < 0.4 ? 1 : 0.5); for (let i = 0; i < 3; i++) put(x + (r(10 + i) - 0.5) * tw * 0.6, top + 0.6, z + (r(20 + i) - 0.5) * d * 0.35, 1.2 + r(30 + i) * 1.8, 1.2 + r(40 + i), 1.2 + r(50 + i) * 1.6, n); if (r(9) < 0.5) put(x + tw * 0.2, top + 4, z, 0.22, 8, 0.22, n); }
    }
  }
  const storm = (oct, warp) => `
      varying vec3 vD; uniform float uT, uFlash; float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < ${oct}; i++) { v += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
      vec3 storm(vec3 d){ float y = d.y; vec3 hor = vec3(0.022, 0.02, 0.052), top = vec3(0.002, 0.003, 0.011), c = y > 0.0 ? mix(hor, top, pow(clamp(y, 0.0, 1.0), 0.42)) : mix(hor, vec3(0.06, 0.026, 0.05), pow(clamp(-y, 0.0, 1.0), 0.6));
        if (y > -0.04) { vec2 q = d.xz / (y + 0.22) * 1.25 + vec2(uT * 0.016, uT * 0.006); float wp = ${warp ? 'fbm(q * 0.6) * 1.4' : '0.6'}, a = fbm(q + wp), b = fbm(q * 1.02 + vec2(0.12, 0.09) + wp), m = smoothstep(0.3, 0.8, a), rim = clamp((a - b) * 3.4 + 0.35, 0.0, 1.0), lo = 1.0 - smoothstep(0.0, 0.6, y); vec3 k = mix(vec3(0.004, 0.005, 0.015), vec3(0.016, 0.021, 0.052), rim) + vec3(0.036, 0.014, 0.044) * lo * lo * rim; float v = smoothstep(-0.04, 0.16, y); c = mix(c, k, m * v * 0.92); c += uFlash * (0.12 + rim * m * 0.95) * vec3(0.4, 0.46, 0.85) * v; }
        return c + uFlash * vec3(0.02, 0.025, 0.05); }`;
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: U.uT, uFlash: U.uFlash }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: storm(hi ? 5 : 3, true) + '\n void main(){ gl_FragColor = vec4(storm(normalize(vD)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' });
  // inside each tower's top, under the wet floor: the sky again, upside down, behind the mirrored roof
  const wellMat = new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, uniforms: { uT: U.uT, uFlash: U.uFlash }, vertexShader: 'varying vec3 vW; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec3 vW;' + storm(3, false) + '\n void main(){ vec3 d = normalize(vW - cameraPosition); d.y = max(0.02, -d.y); gl_FragColor = vec4(storm(d), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' });

  // =====================================================================
  //  Joining it all up
  // =====================================================================
  function join(list) {
    const n = list.map((g) => g.attributes.position.count), kinds = list.map((g) => g.userData.k), ne = list.map((g) => g.userData.n), g = MK.join(list), N = g.attributes.position.count, k = new Float32Array(N), e = new Float32Array(N * 4); let v = 0;
    list.forEach((_, i) => { for (let j = 0; j < n[i]; j++, v++) { k[v] = kinds[i]; e[v * 4] = ne[i][0]; e[v * 4 + 1] = ne[i][1]; e[v * 4 + 2] = ne[i][2]; e[v * 4 + 3] = ne[i][3]; } }); g.setAttribute('kind', new THREE.BufferAttribute(k, 1)); g.setAttribute('neon', new THREE.BufferAttribute(e, 4)); return g;
  }
  function plain(list, extra) {   // joins planes that keep their uvs (and any of `extra`)
    const g = new THREE.BufferGeometry(); let nv = 0; for (const p of list) nv += p.attributes.position.count; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]].concat(extra || [])) { const a = new Float32Array(nv * s); let o = 0; for (const p of list) { a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, s)); }
    const I = []; let b = 0; for (const p of list) { for (const i of p.index.array) I.push(i + b); b += p.attributes.position.count; } g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  function markTex() {   // painted on the roofs: a landing ring and a strip of hazard stripes
    const c = cv(256, 256), g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 40, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { g.save(); g.translate(64, 64); g.rotate(i * PI / 2); g.beginPath(); g.moveTo(-9, -33); g.lineTo(0, -22); g.lineTo(9, -33); g.closePath(); g.fill(); g.restore(); } g.globalAlpha = 0.22; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill(); g.globalAlpha = 1;
    g.save(); g.beginPath(); g.rect(0, 160, 256, 24); g.clip(); for (let i = -2; i < 22; i++) { g.beginPath(); g.moveTo(i * 16, 184); g.lineTo(i * 16 + 8, 184); g.lineTo(i * 16 + 20, 160); g.lineTo(i * 16 + 12, 160); g.closePath(); g.fill(); } g.restore();
    g.globalCompositeOperation = 'destination-out'; const R = MK.rand(5); for (let i = 0; i < 260; i++) { g.globalAlpha = 0.3 + R() * 0.6; g.beginPath(); g.arc(R() * 256, 150 + R() * 45, R() * 2.2, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  let root = null, mir = null, lit = null, pointH = null; const mirrored = [];
  // Everything is joined up a part at a time: each `yield` is a place where the page may draw and answer a tap. A yielded promise is waited for.
  function* finish(scene) {
    yield* pictures(); const signTex = new THREE.CanvasTexture(signC); signTex.colorSpace = THREE.SRGBColorSpace; signTex.anisotropy = 4; const signM = new THREE.MeshBasicMaterial({ map: signTex, fog: false }), farM = new THREE.MeshBasicMaterial({ map: signTex });
    root = new THREE.Group(); mir = new THREE.Group(); mir.scale.y = -1; root.add(mir); scene.add(root); const put = (geo, mat, m, ro) => { const a = new THREE.Mesh(geo, mat); if (ro) a.renderOrder = ro; root.add(a); if (m) { const b = new THREE.Mesh(geo, mat); mir.add(b); if (mat === solidMat) mirrored.push([m, b]); } return a; };
    for (const g of groups) { if (g.solid.length) put(join(g.solid), solidMat, g.mirror); if (g.glow.length) put(MK.join(g.glow), glowMat, g.mirror); if (g.sign.length) put(plain(g.sign), signM, g.mirror); yield; }
    if (farSigns.length) put(plain(farSigns), farM);
    for (const [x, z, h] of roofs) {
      const f = new THREE.PlaneGeometry(h * 2, h * 2); f.rotateX(-PI / 2); f.translate(x, 0, z); put(f, floorMat, false, 1); const w = new THREE.BoxGeometry(h * 2 - 0.02, 9, h * 2 - 0.02); w.translate(x, -4.52, z); const m = put(w, wellMat); m.renderOrder = -1; }
    // the towers' sides
    const sh = facades.map(([x, z, h, i]) => { const g = new THREE.BoxGeometry(h * 2, 320, h * 2); g.translate(x, -160.64, z); const s = new Float32Array(96); for (let k = 0; k < 24; k++) s.set([0.13 + i * 0.17, 0.2 + (i % 3) * 0.35, 0.7, 0.2], k * 4); g.setAttribute('seed', new THREE.BufferAttribute(s, 4)); const I = Array.from(g.index.array); I.splice(12, 6); g.setIndex(I); return g; }); put(plain(sh, [['seed', 4]]), shaftM);   // no lid: the mirror is in there
    if (cityBox.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityM, cityBox.length), sd = new Float32Array(cityBox.length * 4), M = new THREE.Matrix4(); cityBox.forEach((b, i) => { im.setMatrixAt(i, M.makeScale(b[3], b[4], b[5]).setPosition(b[0], b[1], b[2])); sd.set(b[6], i * 4); }); im.geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(sd, 4)); im.frustumCulled = false; root.add(im); yield; }
    if (glassG.length) put(plain(glassG, [['cell', 2], ['tint', 3]]), glassMat, false, 2);
    if (marks.length) { const g = marks.map(([k, x, z, w, d, yaw, col]) => { const p = new THREE.PlaneGeometry(w, d), uv = p.attributes.uv, r = k === 'ring' ? [0, 0.5, 0.5, 1] : [0, 1 - 184 / 256, 1, 1 - 160 / 256], c = srgb(col), t = new Float32Array(12); for (let i = 0; i < 4; i++) { uv.setXY(i, lerp(r[0], r[2], uv.getX(i)), lerp(r[1], r[3], uv.getY(i))); t.set(c, i * 3); } p.setAttribute('color', new THREE.BufferAttribute(t, 3)); p.rotateX(-PI / 2); p.rotateY(yaw); p.translate(x, 0.014, z); return p; }); put(plain(g, [['color', 3]]), new THREE.MeshBasicMaterial({ map: markTex(), vertexColors: true, transparent: true, depthWrite: false, opacity: 0.8 }), false, 3); }
    // halos: one quad each, turned to face the camera and brought towards it, clear of whatever holds the lamp
    if (halos.length) { const n = halos.length / 7, g = new THREE.InstancedBufferGeometry(); g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('hl', new THREE.InstancedInterleavedBuffer ? new THREE.InterleavedBufferAttribute(new THREE.InstancedInterleavedBuffer(new Float32Array(halos), 7), 4, 0) : null); g.setAttribute('hc', new THREE.InterleavedBufferAttribute(g.attributes.hl.data, 3, 4)); g.instanceCount = n;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 hl; attribute vec3 hc; varying vec2 vU; varying vec3 vC; void main(){ vU = position.xy; vC = hc; vec4 p = viewMatrix * vec4(hl.xyz, 1.0); float k = 1.0 - min(0.5, hl.w * 0.36 / length(p.xyz)); p.xyz *= k; p.xy += position.xy * hl.w * 0.5 * k; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 vU; varying vec3 vC; void main(){ float d = length(vU), a = max(0.0, 1.0 - d); gl_FragColor = vec4(vC * (a * a * 0.8 + pow(a, 7.0) * 1.2), 1.0);\n#include <colorspace_fragment>\n }' })); m.frustumCulled = false; m.renderOrder = 4; root.add(m); }
    // splashes where the rain lands
    const NS = hi ? 420 : 140, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { sp[i * 3] = Math.random(); sp[i * 3 + 1] = Math.random(); sp[i * 3 + 2] = Math.random(); } const sgx = new THREE.BufferGeometry(); sgx.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const splash = new THREE.Points(sgx, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, tOcc: U.tOcc, tLit: U.tLit, uH: { value: 700 } }, vertexShader: `uniform float uT, uH; uniform sampler2D tOcc, tLit; varying float vK; varying vec3 vC; void main(){ float t = uT * 2.6 + position.z * 7.0, k = fract(t), c = floor(t); vec2 r = fract(position.xy + vec2(c * 0.6180, c * 0.7549)); vec2 q = cameraPosition.xz - 13.0 + mod(r * 26.0 - cameraPosition.xz + 13.0, 26.0); float on = texture2D(tOcc, q / ${(HALF * 2).toFixed(1)} + 0.5).g * step(cameraPosition.y, 12.0); vec4 p = viewMatrix * vec4(q.x, 0.05, q.y, 1.0); vK = k; vec3 l = texture2D(tLit, q / ${(HALF * 2).toFixed(1)} + 0.5).rgb; vC = vec3(0.3, 0.36, 0.5) + l * l * 1.6; gl_Position = on > 0.5 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = min(40.0, uH * 0.16 / -p.z); }`,
      fragmentShader: 'varying float vK; varying vec3 vC; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float y = -p.y, r = length(vec2(p.x, y * 2.6 + 1.7)), ring = smoothstep(0.16, 0.0, abs(r - vK * 0.95)), x = abs(p.x) - vK * 0.55, up = vK * (1.0 - vK) * 3.2 - 0.62, jet = smoothstep(0.13, 0.0, length(vec2(x, y - up))); gl_FragColor = vec4(vC * (ring * 0.5 + jet * 0.9) * (1.0 - vK), 1.0); }' })); splash.frustumCulled = false; splash.renderOrder = 4; root.add(splash);
    // cars on the avenues far below
    const NC = hi ? 520 : 200, cp = new Float32Array(NC * 3); for (let i = 0; i < NC; i++) { cp[i * 3] = hash(i, 1, 2); cp[i * 3 + 1] = hash(i, 5, 3); cp[i * 3 + 2] = hash(i, 9, 4); } const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3));
    const cars = new THREE.Points(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uH: splash.material.uniforms.uH }, vertexShader: 'uniform float uT, uH; varying vec3 vC; void main(){ float lane = floor(position.y * 15.0) - 7.0, dirv = position.z > 0.5 ? 1.0 : -1.0, a = mod(position.x * 420.0 + dirv * uT * (9.0 + 6.0 * fract(position.x * 37.0)), 420.0) - 210.0; float s = lane * 24.0 + 12.0 + dirv * 1.6; vec3 p = fract(position.z * 9.0) > 0.5 ? vec3(a, 0.0, s) : vec3(s, 0.0, a); p.y = -66.0 - 46.0 * floor(fract(position.y * 71.0) * 3.0); vec4 v = viewMatrix * vec4(p, 1.0); vC = fract(position.x * 13.0) > 0.5 ? vec3(1.0, 0.8, 0.5) : vec3(1.0, 0.12, 0.08); vC *= 1.0 - smoothstep(90.0, 260.0, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uH * 1.7 / -v.z, 1.5, 26.0); }',
      fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d); gl_FragColor = vec4(vC * (a * a * 0.7 + pow(a, 6.0)), 1.0); }' })); cars.frustumCulled = false; cars.renderOrder = 4; root.add(cars);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyMat); root.add(sky); pointH = splash.material.uniforms.uH;
    // what shines in the wet floors and the metal: the arena itself, seen once from above its middle
    const rt = new THREE.WebGLCubeRenderTarget(hi ? 128 : 64, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.1, 1600, rt); cc.position.set(0, 4.5, 8); scene.add(cc); fogTo(scene); mir.visible = false; root.updateMatrixWorld(true);
    // the shaders are made ready side by side, with the page still alive, instead of one after another by the first picture
    const ready = () => renderer.compileAsync ? renderer.compileAsync(scene, cc.children[0]).catch(() => { }) : null;
    renderer.setRenderTarget(rt); const wait = ready(); renderer.setRenderTarget(null); yield wait;
    // CubeCamera.update, one side at a time
    cc.updateMatrixWorld(); if (cc.coordinateSystem !== renderer.coordinateSystem) { cc.coordinateSystem = renderer.coordinateSystem; cc.updateCoordinateSystem(); }
    for (let k = 0; k < 6; k++) { const ac = renderer.autoClear; renderer.autoClear = true; rt.texture.generateMipmaps = k === 5; renderer.setRenderTarget(rt, k); renderer.render(scene, cc.children[k]); renderer.setRenderTarget(null); renderer.autoClear = ac; yield; }
    rt.texture.needsPMREMUpdate = true; mir.visible = true; scene.remove(cc); const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromCubemap(rt.texture).texture; pm.dispose(); rt.dispose(); scene.environment = env;
    root.updateMatrixWorld(true); root.matrixWorldAutoUpdate = false; yield;   // none of it moves (index.html's scene.matrixAutoUpdate = false goes with this)
  }
  function fogTo(scene) { if (!scene.fog) return; for (const m of [cityM, shaftM]) { m.uniforms.fogColor.value.copy(scene.fog.color); m.uniforms.fogDensity.value = scene.fog.density; } }
  // the light where a person stands, for the gun in the player's own hands
  const _l = [0, 0, 0]; function lightAt(x, z) { const S = PX / (HALF * 2), i = clamp(Math.floor((x + HALF) * S), 0, PX - 1), j = clamp(Math.floor((z + HALF) * S), 0, PX - 1), k = (j * PX + i) * 4, D = lit; for (let n = 0; n < 3; n++) { const v = D ? D[k + n] / 255 : 0; _l[n] = v * v; } return _l; }
  function tick(time, flash, scene, camera) { U.uT.value = time % 4096; U.uFlash.value = flash; fogTo(scene); if (pointH) { const s = renderer.getDrawingBufferSize(_v2); pointH.value = s.y / (2 * Math.tan(camera.fov * PI / 360)); } const p = camera.position; if (mir) { mir.visible = p.y > 0 && p.y < 40; for (const [t, m] of mirrored) m.visible = Math.hypot(p.x - t.x, p.z - t.z) < (hi ? 38 : 20); } }
  const _v2 = new THREE.Vector2();
  return { tower, parapet, lamp, crate, vent, barrier, pillar, sign, fort, plinth, corePlinth, pad, puddle, billboard, bridge, mazeWall, city, finish, tick, arena, lightAt, get root() { return root; }, signs };
};
