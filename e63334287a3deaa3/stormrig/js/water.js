/*
 * The sea (SR.Water). Five long waves move the surface, the same sum on the graphics chip and here, so boats, suits and bodies
 * float on exactly what is drawn (SR.Water.height). Finer ripples are pictures. The mesh is a wheel of rings round the camera,
 * fine close to and coarse far out; each wave fades away where the rings are too far apart to carry it.
 *
 * The coast brings its own picture of the sea (W.hf.sea, made by tools/world/coast.py): how deep it is, how open to the swell
 * (calm in the harbour and behind the islands) and where it is always white. Other levels are read from the height map. The
 * shore, the lamps and the clouds are mirrored; how rough the far water is comes from the slopes too small to draw.
 *
 *   build() once a level · set by the weather · update(dt) · height(x, z) · deep(x, z) · open(x, z) · slope(x, z, out) · on, level
 *   lamps: [{ p: [x, y, z], col: [r, g, b], k }]  lights that shine in the water (the nearest eight are drawn); push your own
 *   burst(x, y, z, k, nx, nz)  a sea breaking on something. It happens by itself along the rocks
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, W = SR.W, H = SR.Water = { on: false, level: 0, t: 0, swell: 1, k: 1 };
  // direction (deg), length (m), height (m at swell 1), how sharp the crest is (0..1)
  var WAVES = [[24, 74, .62, .75], [-14, 41, .34, .8], [58, 27, .19, .8], [-52, 17, .105, .7], [8, 9.5, .055, .6]], N = WAVES.length, NL = 8, wv = [], G = 9.8, mesh = null, U = null, tex = null, v4s = function (n) { for (var a = []; n--;) a.push(new T.Vector4(0, 0, 0, 0)); return a; }, hugU = { n: { value: 0 }, b: { value: v4s(8) }, r: { value: v4s(2) }, c: { value: [0, 1, 2, 3].map(function () { return new T.Vector3(); }) } }, undU = { p: { value: new T.Vector4(0, 0, 0, 0) }, c: { value: new T.Vector3() } };
  function setup() { wv = WAVES.map(function (w) { var a = w[0] * Math.PI / 180, k = 2 * Math.PI / w[1]; return { x: Math.sin(a), z: Math.cos(a), k: k, a: w[2], q: w[3], w: Math.sqrt(G * k) * .92, L: w[1] }; }); }
  setup();
  // metres of water under a point: from the level's own picture of the sea bed if it has one (W.hf.sea), else from the ground
  function deep(x, z) {
    var s = H.map; if (!s) return H.level - W.terrainH(x, z); var fx = (x - s.x) / s.sx * s.nx - .5, fz = (z - s.z) / s.sz * s.nz - .5; if (fx < 0 || fz < 0 || fx >= s.nx - 1 || fz >= s.nz - 1) return 25;
    var i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * s.nx + i, d = s.d; return ((d[o] + (d[o + 1] - d[o]) * a) * (1 - b) + (d[o + s.nx] + (d[o + s.nx + 1] - d[o + s.nx]) * a) * b) * 25 / 255;
  }
  H.deep = deep;
  // 0 (still) .. 1: how much of the swell gets here
  function open(x, z) { var s = H.map; if (!s || !s.e) return 1; var nx = s.nx >> 1, nz = s.nz >> 1, fx = (x - s.x) / s.sx * nx - .5, fz = (z - s.z) / s.sz * nz - .5; if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return 1; var i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * nx + i, d = s.e; return .13 + .87 * ((d[o] + (d[o + 1] - d[o]) * a) * (1 - b) + (d[o + nx] + (d[o + nx + 1] - d[o + nx]) * a) * b) / 255; }
  H.open = open;
  function shoreK(x, z) { return H.shore ? (M.smooth((deep(x, z) - .2) / 9) * .93 + .07) * open(x, z) : 1; }
  H.height = function (x, z) {
    if (!H.on) return -1e9; var px = x, pz = z, y = 0, i, w, p, sk = shoreK(x, z) * H.swell;
    for (var it = 0; it < 2; it++) { var dx = 0, dz = 0; y = 0; for (i = 0; i < N; i++) { w = wv[i]; p = w.k * (w.x * px + w.z * pz) - w.w * H.t; y += w.a * Math.sin(p); var c = w.q * w.a * Math.cos(p); dx += w.x * c; dz += w.z * c; } px = x - dx * sk; pz = z - dz * sk; }
    return H.level + y * sk;
  };
  H.slope = function (x, z, out) { var e = 1.2, hx = H.height(x + e, z) - H.height(x - e, z), hz = H.height(x, z + e) - H.height(x, z - e); return out.set(-hx, 2 * e, -hz).normalize(); };

  // where the storm wall stands on the sea (js/levels/coast.js, K.wall): at = x, z, how far out it is, how much of it there is; col: the spray there
  H.foot = { at: { value: new T.Vector4(0, 0, 400, 0) }, col: { value: new T.Vector3() } };
  // the white trails of whoever is fast, seen from above (js/wake.js): at = the middle of the picture, how many metres it is wide, whether there are any
  H.wake = { tex: { value: null }, at: { value: new T.Vector4(0, 0, 1, 0) } };
  // ripples: a tiling picture of many small waves. RG: slope · B: height · A: lace (foam, from assets/fx/foam.webp; without it, a rougher one out of the noise)
  function ripples(n) {
    var lace = null; if (H.pic) { var cv = document.createElement('canvas'); cv.width = cv.height = n; var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(H.pic, 0, 0, n, n); lace = cx.getImageData(0, 0, n, n).data; }
    var h = new Float32Array(n * n), d = new Uint8Array(n * n * 4), r = M.rng(77), i, x, y, L = []; for (i = 0; i < 46; i++) { var a = (r() - .5) * 2.6, f = 2 + Math.floor(Math.pow(r(), 1.6) * 26); L.push([Math.round(Math.sin(a) * f), Math.round(Math.cos(a) * f), r() * 6.28, 1 / Math.pow(f, 1.25)]); }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var s = 0; for (i = 0; i < L.length; i++) { var l = L[i], v = Math.sin((l[0] * x + l[1] * y) / n * 6.2832 + l[2]); s += l[3] * (1 - Math.abs(v)) * 1.3; } h[y * n + x] = s; }
    var mn = 1e9, mx = -1e9; for (i = 0; i < n * n; i++) { mn = Math.min(mn, h[i]); mx = Math.max(mx, h[i]); } var src = R.noise.image, nn = src.width;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var k = (y * n + x) * 4, hx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * n / 256 * 2.1, hy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * n / 256 * 2.1; d[k] = M.clamp(.5 - hx, 0, 1) * 255; d[k + 1] = M.clamp(.5 - hy, 0, 1) * 255; d[k + 2] = (h[y * n + x] - mn) / (mx - mn) * 255; var q = (Math.floor(y * nn / n) * nn + Math.floor(x * nn / n)) * 4; d[k + 3] = lace ? lace[k] : M.sat(1 - src.data[q + 2] / 255 * 2.2 + (src.data[q + 1] / 255 - .5) * .9) * 255; }
    var t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = R.aniso; t.needsUpdate = true; return t;
  }
  H.picture = function () { return tex || (tex = ripples(R.q.small ? 256 : 512)); };
  function rings(detail) {
    var nr = [70, 100, 128][detail], na = [96, 144, 192][detail], v = new Float32Array((nr * na + 1) * 3), ix = [], i, j, r = .6, g = [1.115, 1.08, 1.063][detail], o = 3; for (i = 0; i < nr; i++) { for (j = 0; j < na; j++, o += 3) { var a = (j + (i & 1) * .5) / na * 6.2832; v[o] = Math.cos(a) * r; v[o + 1] = 0; v[o + 2] = Math.sin(a) * r; } r = Math.max(r * g, r + .5); }
    for (j = 0; j < na; j++) ix.push(0, 1 + (j + 1) % na, 1 + j); for (i = 0; i < nr - 1; i++) for (j = 0; j < na; j++) { var p = 1 + i * na + j, q = 1 + i * na + (j + 1) % na, s = p + na, t = q + na; ix.push(p, q, s, q, t, s); }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(v, 3)); geo.setIndex(ix); geo.userData.step = 6.2832 / na; return geo;
  }
  H.build = function (o) {
    o = o || {}; H.on = true; H.level = o.level || 0; H.swell = o.swell == null ? 1 : o.swell; W.water = H.level; H.picture();
    // what the sea is like near land, one picture: metres deep (up to 25), how open to the swell, how white
    var hf = W.hf, sh = null, th = null, sm = H.map = hf && hf.sea || null, i, x, y, n, d; H.lamps = o.lamps || (sm && sm.lamps) || []; H.brk = sm && sm.brk || [];
    if (sm && o.shore !== false) {
      var st = R.q.small ? 2 : 1, nx = sm.nx / st | 0, nz = sm.nz / st | 0, hx = sm.nx >> 1; d = new Uint8Array(nx * nz * 4); for (y = 0; y < nz; y++) { var r0 = y * st * sm.nx, e0 = (y * st >> 1) * hx, k = y * nx * 4; for (x = 0; x < nx; x++, k += 4) { d[k] = sm.d[r0 + x * st]; d[k + 1] = sm.e[e0 + (x * st >> 1)]; d[k + 2] = sm.f[r0 + x * st]; d[k + 3] = 255; } }
      sh = new T.DataTexture(d, nx, nz, T.RGBAFormat); sh.generateMipmaps = true; sh.minFilter = T.LinearMipmapLinearFilter; sh.anisotropy = Math.min(4, R.aniso || 1); H.shore = { x: sm.x, z: sm.z, sx: sm.sx, sz: sm.sz };
      // the tops of the land, to be mirrored
      if (R.q.sea > 0) { n = hf.nx * hf.nz; d = new Uint8Array(n); for (i = 0; i < n; i++) d[i] = M.clamp(hf.h[i] * 2.5, 0, 255); th = new T.DataTexture(d, hf.nx, hf.nz, T.RedFormat); th.unpackAlignment = 1; th.minFilter = th.magFilter = T.LinearFilter; th.needsUpdate = true; }
    } else if (hf && o.shore !== false) {
      n = 512; d = new Uint8Array(n * n * 4); var sx = (hf.nx - 1) * hf.cell, sz = (hf.nz - 1) * hf.cell; for (y = 0; y < n; y++) for (x = 0; x < n; x++) { i = (y * n + x) * 4; d[i] = M.sat((H.level - W.terrainH(hf.x0 + (x + .5) / n * sx, hf.z0 + (y + .5) / n * sz)) / 25) * 255; d[i + 1] = 255; d[i + 3] = 255; }
      sh = new T.DataTexture(d, n, n, T.RGBAFormat); sh.minFilter = T.LinearFilter; H.shore = { x: hf.x0, z: hf.z0, sx: sx, sz: sz };
    } else H.shore = null;
    if (sh) { sh.magFilter = T.LinearFilter; sh.needsUpdate = true; }
    if (!mesh) {
      var lp = [], lc = []; for (i = 0; i < NL; i++) { lp.push(new T.Vector4(0, -500, 0, 0)); lc.push(new T.Vector3()); }
      U = Object.assign({ uT: { value: 0 }, uW: { value: wv.map(function (w) { return new T.Vector4(w.x, w.z, w.k, w.a); }) }, uW2: { value: wv.map(function (w) { return new T.Vector2(w.q, w.w); }) }, uSwell: { value: 1 }, uLevel: { value: 0 }, uC: { value: new T.Vector3() }, tR: { value: tex }, tS: { value: null }, uS: { value: new T.Vector4(0, 0, 1, 1) }, uHasS: { value: 0 }, tH: { value: null }, uH: { value: new T.Vector4(0, 0, 1, 1) }, uHasH: { value: 0 }, uDeep: { value: new T.Color() }, uShal: { value: new T.Color() }, uFoam: { value: 1 }, uAmb: { value: new T.Color() }, uSunK: { value: 1 }, uSkyFog: R.fogU, uFogD: SR.FX.fogD, uWind: { value: new T.Vector2(.42, .91) }, uRain: { value: 0 }, uStep: { value: 1 }, tVolA: R.vol.tVolA, uVolO: R.vol.uVolO, uVolS: R.vol.uVolS, uIn: { value: 0 }, uLP: { value: lp }, uLC: { value: lc }, uBdN: hugU.n, uBd: hugU.b, uRf: hugU.r, uRc: hugU.c, uUnd: undU.p, uUndC: undU.c }, R.skyU, R.cloudU, { tNoise: { value: R.noise }, uFoot: H.foot.at, uFootC: H.foot.col, tWake: H.wake.tex, uWake: H.wake.at, tCl1: R.clU.tCl1 });
      var decl = 'uniform float uT; uniform vec4 uW[' + N + ']; uniform vec2 uW2[' + N + ']; uniform float uSwell; uniform sampler2D tS; uniform vec4 uS; uniform float uHasS; uniform float uLevel; uniform vec3 uC;\n// metres deep, how much swell gets here, how white it always is\nvec3 seaAt(vec2 p){ if (uHasS < 0.5) return vec3(25.0, 1.0, 0.0); vec2 q = (p - uS.xy) / uS.zw; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec3(25.0, 1.0, 0.0); vec3 s = texture2D(tS, q).rgb; return vec3(s.r * 25.0, 0.13 + 0.87 * s.g, s.b); }\nfloat shoreK(float d){ float s = clamp((d - 0.2) / 9.0, 0.0, 1.0); return s * s * (3.0 - 2.0 * s) * 0.93 + 0.07; }\n// a wave from in front to behind: steep where it breaks, a long back\nfloat ringY(float e){ float k = e > 0.0 ? e / 1.55 : e / 5.2; return exp(-k * k); }\n';
      // the same water as a wave running out in a ring (the giant's): position.x is the angle, position.y how many metres in front of the crest
      water = function (own) { return new T.ShaderMaterial({ uniforms: own ? Object.assign({}, U, own) : U, defines: own ? { RING: 1 } : {}, fog: false,
        vertexShader: decl + ['uniform float uStep; varying vec3 vP; varying vec2 vQ;',
          '#ifdef RING', 'uniform vec4 uRing; uniform vec2 uRun; uniform sampler2D tNoise; varying vec4 vR; varying vec2 vF;', '#endif', 'void main(){',
          '#ifdef RING', ' float an = position.x + uRun.x, ar = position.x / 6.2832; vec2 dr = vec2(cos(an), sin(an)); vec4 l1 = texture2D(tNoise, vec2(ar * 2.0 + uRun.y, uRing.z * 0.0045 + uRun.y)), l2 = texture2D(tNoise, vec2(ar * 7.0, uRing.z * 0.010 + uRun.y));',
          ' float hh = uRing.w * clamp(0.40 + 0.72 * l1.r + 0.50 * l2.g, 0.55, 1.25); vec2 q = uRing.xy + dr * max(0.5, uRing.z + position.y + (l1.g - 0.5) * 5.0 + (l2.r - 0.5) * 3.0); float r = length(q - uC.xz); vR = vec4(position.y, hh, dr); vF = vec2(position.x * 46.0, position.y * 1.15 - uT * 3.2);',
          '#else', ' vec2 q = position.xz + uC.xz; float r = length(position.xz);', '#endif', ' vec3 s = seaAt(q); float sk = shoreK(s.x) * s.y * uSwell; vec3 p = vec3(q.x, 0.0, q.y);', ' for (int i = 0; i < ' + N + '; i++) { vec4 w = uW[i]; float L = 6.2832 / w.z, f = 1.0 - smoothstep(L * 0.10, L * 0.24, r * uStep); if (f <= 0.0) continue; float ph = w.z * dot(w.xy, q) - uW2[i].y * uT; float a = w.w * f * sk; p.y += a * sin(ph); p.xz += w.xy * uW2[i].x * a * cos(ph); }', ' p.y += uLevel;', '#ifdef RING', ' { float g = ringY(position.y); p.y += hh * g - 0.45 * (1.0 - smoothstep(0.0, 0.16, g)); }', '#endif', ' vP = p; vQ = q; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }'].join('\n'),
        fragmentShader: decl + R.SKY_GLSL + '\n' + SR.FX.HAZE + '\n' + ['#define NL ' + NL, 'uniform sampler2D tR; uniform sampler2D tNoise; uniform sampler2D tH; uniform vec4 uH; uniform float uHasH; uniform vec3 uDeep; uniform vec3 uShal; uniform float uFoam; uniform vec3 uAmb; uniform float uSunK; uniform vec2 uWind; uniform float uRain; uniform vec4 uFoot; uniform vec3 uFootC; uniform sampler2D tWake; uniform vec4 uWake; uniform sampler2D tCl1; uniform sampler2D tCl2; varying vec3 vP; varying vec2 vQ;\n#ifdef RING\nuniform vec4 uRing; varying vec4 vR; varying vec2 vF;\n#define RP vF\n#else\n#define RP vQ\n#endif\nuniform highp sampler3D tVolA; uniform vec4 uVolO; uniform vec3 uVolS; uniform float uIn; uniform vec4 uLP[NL]; uniform vec3 uLC[NL]; uniform float uBdN; uniform vec4 uBd[8]; uniform vec4 uRf[2]; uniform vec3 uRc[4]; uniform vec4 uUnd; uniform vec3 uUndC;',
          'uniform float uCloudT; uniform vec4 uCloud; uniform vec3 uCloudLit; uniform vec3 uCloudDark; uniform vec4 uCeil; uniform vec4 uEye;',
          // a picture of ripples laid down at an angle, so that no two layers line up: its slope back in the world, the rest in t
          'vec2 rip(vec2 p, float c, float s, float k, vec2 go, out vec4 t){ vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y) * k; t = texture2D(tR, q + go); vec2 g = t.rg - 0.5; return vec2(c * g.x + s * g.y, c * g.y - s * g.x); }',
          // the sky as the water sees it: two looks at the clouds, not six
          'vec3 skyIn(vec3 d){ vec3 c = skyBase(d); if (uCloud.w > 0.0) { float up = max(uCeil.x - vP.y, 60.0); vec2 p = vP.xz + d.xz * (up / (d.y + 0.045)); float hole = uEye.w > 0.0 ? smoothstep(uEye.z * 0.55, uEye.z * 1.15, length(p - uEye.xy)) : 1.0; vec2 q = p * uCloud.z * 0.00055, w = vec2(uCloudT * 0.0011, uCloudT * 0.0004), b1 = texture2D(tCl2, q * 0.71 + w * 1.4).rg; float b = texture2D(tNoise, q * 0.5 + w).r * 0.52 + b1.y * 0.34 + 0.13, m = smoothstep(uCloud.x, uCloud.x + uCloud.y, b) * hole * uCloud.w; float th = smoothstep(0.35, 1.05, b), sd = max(dot(d, uSunDir), 0.0); vec3 cc = mix(uCloudDark, uCloudLit, (0.20 + 0.75 * b1.x) * (1.0 - th * 0.35)) + uSunCol * pow(sd, 10.0) * 0.5 + vec3(0.62, 0.72, 1.0) * uBolt.w * (0.08 + pow(max(dot(d, uBolt.xyz), 0.0), 14.0)); c = mix(c, cc, m * (1.0 - pow(1.0 - clamp(d.y, 0.0, 1.0), 9.0) * uCeil.y)); } return c; }',
          // light off slopes too small to see: how much of them lean just so (v: to the eye, l: to the light, s2: how rough)
          'float glint(vec3 v, vec3 l, vec2 sl, float s2, float nv){ vec3 h = normalize(v + l); if (h.y < 0.05) return 0.0; vec2 d = h.xz / h.y - sl; float f = 0.02 + 0.98 * pow(1.0 - max(dot(v, h), 0.0), 5.0); return f * exp(-dot(d, d) / (2.0 * s2)) / (6.2832 * s2) / (4.0 * max(nv, 0.06) * h.y * h.y * h.y * h.y); }',
          'void main(){ vec3 dv = vP - cameraPosition; float dist = length(dv); vec3 v = -dv / dist; vec3 S = seaAt(vQ); float dep = S.x, ex = S.y, sk = shoreK(dep) * ex * uSwell, far1 = smoothstep(150.0, 1100.0, dist), hi = smoothstep(90.0, 320.0, dist);',
          // (seen from afar no crest runs on for ever: each comes and goes along its length, or five of them cross to a lattice)
          // ---- its shape: the five waves, then ripples of four sizes, stirred up in some places and slick in others
          ' vec2 sl = vec2(0.0); float s2 = 0.0, fold = 0.0, crest = 0.0; float foot = dist * 0.0013 / max(sqrt(max(v.y, 0.0)), 0.12);',
          ' for (int i = 0; i < ' + N + '; i++) { vec4 w = uW[i]; float L = 6.2832 / w.z, ph = w.z * dot(w.xy, vQ) - uW2[i].y * uT, f = 1.0 - smoothstep(L * 0.10, L * 0.42, foot), a = w.w * sk * mix(1.0, 0.15 + 1.2 * (0.5 + 0.5 * sin(dot(vQ, vec2(-w.y, w.x)) * (0.019 + 0.006 * float(i)) + dot(vQ, w.xy) * 0.008 + float(i) * 2.4 + 1.7 * sin(dot(vQ, w.xy) * 0.0061 + float(i)))), hi), sn = sin(ph); sl -= w.xy * w.z * a * cos(ph) * f; s2 += (1.0 - f * f) * 0.5 * w.z * w.z * a * a; fold += uW2[i].x * w.z * a * sn * f; if (i < 3) crest += sn * (0.5 - 0.12 * float(i)); }',
          ' vec2 wd = uWind; float gu = texture2D(tNoise, vQ * 0.0013 - wd * uT * 0.0035).r, gv = texture2D(tNoise, vQ.yx * 0.0047 - wd * uT * 0.006).r, gust = gu * 0.65 + gv * 0.35; float ruf = mix(0.45, 1.35, smoothstep(0.32, 0.66, gust)) * mix(0.30, 1.0, ex) * (0.62 + 0.30 * min(uSwell, 2.0));',
          ' vec2 bd = vec2(sin(vQ.y * 0.0131 + 1.3) + sin(vQ.x * 0.0083 - vQ.y * 0.0049), sin(vQ.x * 0.0117 + 0.4) + sin(vQ.y * 0.0071 + vQ.x * 0.0058 + 2.0)) * 9.0;',
          // (bd: the pictures are bent a little, differently everywhere. Seen from high up a straight tile stands in rows, like printed cloth)
          ' vec4 r0, r1, r2, r3; vec2 a0 = rip(RP, 0.89, 0.45, 0.31, -vec2(0.05, 0.13) * uT, r0), a1 = rip(RP, 0.97, -0.24, 0.087, -vec2(-0.012, 0.075) * uT, r1), a2 = rip(RP + bd, 0.80, 0.60, 0.0271, -vec2(0.010, 0.036) * uT, r2), a3 = rip(RP - bd.yx * 2.0, 0.92, -0.39, 0.0071, -vec2(-0.003, 0.0135) * uT, r3);',
          ' float n0 = 1.0 - smoothstep(12.0, 70.0, dist), n1 = 1.0 - smoothstep(60.0, 420.0, dist), n2 = 1.0 - smoothstep(200.0, 1000.0, dist); vec2 rp = a0 * 0.34 * n0 + a1 * 0.46 * n1 + a2 * 0.42 * (0.03 + 0.97 * n2) + a3 * 0.22 * (1.0 - 0.8 * smoothstep(700.0, 2400.0, dist)); sl += rp * ruf * (0.35 + 0.65 * smoothstep(0.0, 3.0, dep));',
          ' s2 += (0.0009 + (0.004 * (1.0 - n0) + 0.010 * (1.0 - n1) + 0.011 * (1.0 - n2)) * ruf) * (0.6 + 0.5 * uSwell);',
          '',
          // on the giant's wave: how steep it is here, and how white (the crest, what runs down its face, what it leaves behind it)
          '#ifdef RING', ' float rk = vR.x > 0.0 ? 1.55 : 5.2, rg = ringY(vR.x), rw = 0.0; sl += vR.zw * (vR.y * rg * 2.0 * vR.x / (rk * rk)) + rp * 2.6 * rg; s2 += 0.010 * rg; { float up = smoothstep(0.6, 3.0, vR.y); rw = up * (1.0 - smoothstep(12.0, 40.0, uRing.z)) * 0.95; rw = max(rw, up * max(1.18 * exp(-pow((vR.x - 0.15) / (vR.x > 0.15 ? 0.62 : 1.5), 2.0)), max(0.62 * smoothstep(3.4, 0.4, vR.x) * step(0.0, vR.x), 0.80 * exp(vR.x / 4.2) * step(vR.x, 0.0)))); }', '#endif',
          ' if (uRain > 0.01 && dist < 60.0) { for (int i = 0; i < 2; i++) { vec2 g = vQ * (1.5 + 0.9 * float(i)) + float(i) * 7.3; vec2 c = floor(g), f = fract(g) - 0.5; float h = fract(sin(dot(c, vec2(12.9, 78.2))) * 43758.5); float t = fract(uT * 1.5 + h * 7.0); if (fract(h * 13.7 + floor(uT * 1.5 + h * 7.0) * 0.37) > uRain) continue; vec2 o = vec2(fract(h * 91.0), fract(h * 57.0)) * 0.5 - 0.25; float rr = length(f - o); float wv = sin((rr - t * 0.45) * 46.0) * smoothstep(0.10, 0.0, abs(rr - t * 0.45)) * (1.0 - t); sl += (f - o) / max(rr, 0.02) * wv * 0.45 * smoothstep(60.0, 12.0, dist); } s2 += 0.003 * uRain; }',
          // whoever is in it (H.hug): rings run out from them, their picture stands on it, and foam clings to them
          ' float hug = 1e3; vec2 hd = vec2(0.0); if (uBdN > 0.0 && dist < 40.0) { float hw = 1e-6; for (int i = 0; i < 8; i++) { if (uBd[i].z <= 0.0) continue; vec2 d = vP.xz - uBd[i].xy; float l = length(d), e = l - uBd[i].z, w = 1.0 / pow(max(e, 0.0) + 0.09, 4.0); hug = min(hug, e); hd += d / max(l, 0.01) * w; hw += w; } hd /= hw; float e = max(hug, 0.0) + (r0.a - 0.4) * 0.14; sl += hd * sin(e * 13.0 - uT * 5.2) * exp(-e * 0.85) * 0.17 * uBdN; }',
          ' vec3 n = normalize(vec3(sl.x, 1.0, sl.y)); float nv = dot(n, v); if (nv < 0.03) { n = normalize(n + v * (0.03 - nv)); nv = 0.03; } float rs = sqrt(s2), fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0 * exp(-2.69 * rs)) / (1.0 + 22.7 * pow(rs, 1.5));',
          // ---- what it mirrors: sky and cloud, the shore standing in it, lamps
          ' vec3 rd = reflect(-v, n); rd.y = abs(rd.y) + rs * 0.55 + 0.012; rd = normalize(rd); vec3 refl = uIn > 0.5 ? skyBase(rd) : skyIn(rd);',
          ' if (uHasH > 0.5) { float b = 0.0, t = 5.0; vec2 q0 = (vP.xz - uH.xy) / uH.zw, qd = rd.xz / uH.zw; for (int i = 0; i < 5; i++) { float h = texture2D(tH, q0 + qd * t).r * 102.0, y = rd.y * t; b = max(b, smoothstep(0.0, 4.0 + t * 0.12, h - y - 1.0) * (1.0 - 0.10 * float(i))); t *= 2.0; } refl = mix(refl, uAmb * vec3(0.27, 0.27, 0.27) + uSunCol * uSunK * vec3(0.050, 0.042, 0.032), b * 0.80); }',
          ' if (hug < 6.0) { vec3 on = uAmb * 1.3 + uSunCol * uSunK * 0.30; for (int i = 0; i < 2; i++) { vec4 b = uRf[i]; if (b.w <= 0.0) continue; vec2 h = rd.xz, o = b.xy - vP.xz; float t = dot(o, h) / max(dot(h, h), 1e-4), y = rd.y * t, m = length(o - h * t), up = smoothstep(b.w * 0.34, b.w * 0.52, y), w = mix(b.z, 0.13, up); refl = mix(refl, mix(uRc[i * 2], uRc[i * 2 + 1], up) * on, uBdN * step(0.0, t) * smoothstep(w * 1.2, w * 0.75, m) * smoothstep(b.w, b.w * 0.85, y)); } refl *= 1.0 - 0.45 * uBdN * exp(-max(hug, 0.0) * 6.0); }',
          // ---- what comes back out of it: the bed where it is shallow, green water over it, light through the crests
          ' float kelp = smoothstep(0.42, 0.62, r3.b * 0.5 + r2.b * 0.25 + texture2D(tNoise, vQ * 0.009).g * 0.35); vec3 down = uAmb * 1.5 + uSunCol * uSunK * max(uSunDir.y, 0.0) * 0.75; vec3 bed = mix(vec3(0.30, 0.26, 0.18), vec3(0.045, 0.055, 0.030), kelp * smoothstep(1.0, 3.0, dep)); vec3 wat = mix(uDeep, uShal, exp(-dep * 0.20)) * (0.88 + 0.28 * gust);',
          ' vec3 body = (wat + (bed - wat) * exp(-dep * vec3(0.95, 0.36, 0.33))) * down; float th = clamp(fold * 2.0 + (vP.y - uLevel) * 0.28 / max(uSwell, 0.4), 0.0, 1.4) * ex; body += uShal * uSunCol * uSunK * th * pow(max(dot(-v, normalize(uSunDir - n * 0.30)), 0.0), 3.0) * 1.1 + uShal * uAmb * th * 0.42;',
          // a light under it (H.under): the eye's way bends at each ripple, and the water takes the red out of it first
          ' if (uUnd.w > 0.0) { vec3 rv = refract(-v, n, 0.75), o = uUnd.xyz - vP; float s = max(dot(o, rv), 0.0), m = length(o - rv * s), W = max(-o.y, 0.0); body += uUndC * uUnd.w * exp(-(s + m * 0.7) * vec3(0.34, 0.070, 0.095)) * (0.09 / (m * m + 0.05 + W * 0.02) + 0.15 / (m + 0.6) * exp(-m * 0.24)); }',
          ' vec3 col = mix(body, refl, fr);',
          // the giant's wave is thick below and thin above, and water runs down its face
          '#ifdef RING', ' col *= mix(1.0, (0.46 + 0.80 * smoothstep(0.05, 0.95, rg)) * (0.72 + 0.62 * r1.b), smoothstep(0.03, 0.30, rg)); col += uShal * uAmb * pow(rg, 5.0) * 0.55 * (1.0 - nv);', '#endif',
          // ---- foam: crests that break and what they leave behind, streaks down a strong wind, and the white water round rocks
          ' float c0 = dot(vQ, wd) - uT * 6.5, c1 = dot(vQ, vec2(wd.y, -wd.x)), wc = clamp((uSwell * ex - 0.45) * 0.60, 0.0, 1.0), big = texture2D(tNoise, vec2(c1 * 0.0021, c0 * 0.0033) + 0.4).r, cap = 0.0, old = 0.0;',
          // short white crests, two sizes, thin and sharp in front, with what they leave trailing behind them
          ' if (wc > 0.001) { float T0 = 1.03 - 0.345 * sqrt(wc) - (big - 0.5 - 0.03 * hi) * mix(0.20, 0.52, hi) - crest * 0.055; vec2 q1 = vec2(c1 * 0.0137, c0 * 0.0390 + sin(c1 * 0.11) * 0.012) + bd.yx * vec2(0.022, 0.034), q2 = vec2(c1 * 0.0331 + 0.37, c0 * 0.0893 - uT * 0.021) + bd * vec2(0.031, 0.060);',
          '  vec4 q0 = texture2D(tNoise, q1); float h0 = q0.g, h1 = texture2D(tNoise, q1 + vec2(0.004, 0.110)).g, h2 = texture2D(tNoise, q1 + vec2(-0.005, 0.270)).g; vec4 q3 = texture2D(tNoise, q2); float fine = 1.0 - smoothstep(180.0, 700.0, dist), m0 = smoothstep(T0 - 0.10, T0 + 0.16, h0), m3 = smoothstep(T0 - 0.06, T0 + 0.14, q3.g) * fine;',
          // the breaking edge is a thin line; what it leaves is lace
          '  float edge = smoothstep(0.66, 0.82, texture2D(tNoise, q1 * vec2(1.7, 1.9) + 0.21).a), e3 = smoothstep(0.64, 0.80, texture2D(tNoise, q2 * 1.6 + 0.57).a); cap = max(m0 * (0.50 + 0.55 * edge), m3 * (0.42 + 0.52 * e3)); old = max(smoothstep(T0 - 0.06, T0 + 0.24, h1) * 0.92, smoothstep(T0 - 0.05, T0 + 0.28, h2) * 0.70) * smoothstep(0.05, 0.5, wc); }',
          ' vec2 sq = vec2(dot(vQ, vec2(wd.y, -wd.x)), dot(vQ, wd)); float str = texture2D(tNoise, vec2(sq.x * 0.060, sq.y * 0.0065 - uT * 0.006)).r * 0.6 + texture2D(tNoise, vec2(sq.x * 0.021 + 0.3, sq.y * 0.0028 - uT * 0.003)).r * 0.4; str = smoothstep(0.50, 0.74, str) * smoothstep(0.9, 1.9, uSwell * ex) * (0.35 + 0.95 * big);',
          ' float beat = 0.5 + 0.5 * sin(uW[0].z * dot(uW[0].xy, vQ) - uW2[0].y * uT + (r3.b - 0.5) * 2.0), nb = texture2D(tNoise, vQ * 0.031 + wd * uT * 0.011).g, churn = r2.a * 0.40 + r1.a * 0.35 + nb * 0.55, tear = smoothstep(0.26, 0.58, r3.a * 0.45 + nb * 0.62), rock = S.z * (0.50 + 0.50 * beat * ex + 0.22 * min(uSwell, 2.0)) * (0.42 + 0.95 * churn) + exp(-dep * 1.5) * (0.35 + 0.4 * beat) * step(0.5, uHasS); rock = min(rock, 0.70 + 0.30 * churn) * mix(0.50 + 0.50 * tear, 1.0, smoothstep(0.62, 0.98, S.z + (nb - 0.5) * 0.35) * 0.85);',
          // a large net and a smaller one, each stronger in its own places; up close a third tears their edges; far off only how white it is on the whole
          ' float lw = smoothstep(0.34, 0.66, nb), nr = 1.0 - smoothstep(70.0, 260.0, dist), la = mix(0.36 + (r3.a - 0.40) * 0.55, r1.a, nr), lace = max(la * (1.0 - 0.42 * lw), r2.a * (0.58 + 0.42 * lw)) * 0.74 + la * r2.a * 0.34, cov = clamp(max(max(cap * 0.86, rock), max(old * 0.68, str * 0.56)) * uFoam, 0.0, 1.15); if (uWake.w > 0.5) { vec2 wq = (vP.xz - uWake.xy) / uWake.z + 0.5; if (wq.x > 0.0 && wq.y > 0.0 && wq.x < 1.0 && wq.y < 1.0) cov = max(cov, texture2D(tWake, wq).r * 1.12); }\n#ifdef RING\n cov = max(cov, rw);\n#endif\n lace += (r0.a - 0.40) * 0.62 * n0 * (0.30 + 0.70 * smoothstep(0.02, 0.45, lace)); float wide = 0.23 + 0.16 * (1.0 - n0), foam = mix(smoothstep(1.10 - cov * 1.10 - wide, 1.10 - cov * 1.10 + wide, lace), cov * cov * 0.85, 0.06 + 0.74 * max(far1, (1.0 - n1) * 0.55)) * smoothstep(0.02, 0.20, cov); foam *= 1.0 - n0 * (1.0 - smoothstep(0.0, 0.62, r0.a)) * (0.52 - 0.34 * smoothstep(0.7, 1.1, cov));',
          ' if (hug < 2.4) { float a = fract(uT * 0.17), b = fract(a + 0.5), k = abs(1.0 - 2.0 * a); vec2 q = vP.xz * 0.62 + 0.31, qa = q - hd * a * 0.26, qb = q - hd * b * 0.26 + 0.43; float f1 = mix(texture2D(tR, qa).a, texture2D(tR, qb).a, k), f2 = mix(texture2D(tR, qa * 2.9).a, texture2D(tR, qb * 2.9).a, k), ln = 1.0 - smoothstep(0.0, 0.055 + 0.05 * f1, abs(hug - 0.015 - 0.10 * max(f1 - 0.42, 0.0))); foam = max(foam, uBdN * clamp(ln * (0.10 + 1.25 * f2) + smoothstep(1.7, 0.05, hug) * smoothstep(0.46, 0.66, f1 * 0.62 + f2 * 0.46) * 0.75, 0.0, 0.92)); }',
          ' float bub = 0.70 + (0.34 * r0.b + 0.16 * r0.a) * n0 + 0.26 * r1.b * n1 + 0.10 * (1.0 - n1); vec3 fc = vec3(0.80, 0.85, 0.86) * bub * (uAmb * 1.35 + uSunCol * uSunK * (0.18 + 0.55 * max(dot(n, uSunDir), 0.0))); col += uShal * down * cov * (1.0 - foam) * 0.30; col = mix(col, fc, clamp(foam, 0.0, 0.96));',
          // ---- the sun's road and the lamps' roads
          ' col += uSunCol * uSunK * min(glint(v, uSunDir, sl, s2 + 0.0008, nv) * 1.6, 14.0) * (1.0 - foam * 0.85);',
          // a stroke of lightning: the slopes that lean toward it catch it, and the white water, not the whole sheet
          ' if (uBolt.w > 0.01) col += vec3(0.62, 0.74, 1.0) * uBolt.w * (min(glint(v, uBolt.xyz, sl, s2 + 0.004, nv) * 0.55, 3.0) * (1.0 - foam * 0.7) + 0.22 * foam * (0.4 + 0.6 * max(dot(n, uBolt.xyz), 0.0)));',
          ' for (int i = 0; i < NL; i++) { if (uLP[i].w <= 0.0) continue; vec3 l = uLP[i].xyz - vP; float d2 = dot(l, l); l /= sqrt(d2); col += uLC[i] * min(glint(v, l, sl, s2 + 0.0016, nv), 26.0) * uLP[i].w / (d2 + 30.0) * (1.0 - foam * 0.6) + uLC[i] * uLP[i].w * max(l.y, 0.0) / (d2 + 30.0) * mix(wat, vec3(0.7), foam) * 0.3; }',
          ' if (uVolO.w > 0.5) { vec3 lp = (vec3(vP.x, vP.y + 0.6, vP.z) - uVolO.xyz) * uVolS; vec3 lc = texture(tVolA, lp).rgb; lc *= lc * 4.0; vec3 rl = texture(tVolA, lp + rd * uVolS * 4.0).rgb; rl *= rl * 4.0; if (uIn > 0.5) { float sh = exp(-dep * 0.32); col = mix(uDeep, uShal, sh) * lc * 0.8 + rl * (0.15 + fr) * 0.9 + vec3(0.6) * lc * foam * 0.4; } else col += rl * (0.05 + fr) * 0.7 + mix(wat, vec3(0.7), foam) * lc * 0.35; }',
          ' float hz = hazeF(dv); col = mix(col, hazeC(dv), hz);',
          // the storm wall stands on it: the sea is torn to spray there, on both sides of the line where they meet, and it goes round with the wall
          ' if (uFoot.w > 0.0) { vec2 fq = vP.xz - uFoot.xy; float fl = length(fq), fd = abs(fl - uFoot.z); if (fd < 130.0) { float ro = uT * 0.062, cs = cos(ro), sn = sin(ro); fq = mat2(cs, -sn, sn, cs) * fq; float fn = texture2D(tCl1, fq * 0.0059).b * 0.75 + texture2D(tCl1, fq * 0.019).b * 0.45, near = 1.0 - fd / 130.0; col = mix(col, uFootC * (0.30 + 0.95 * fn), uFoot.w * clamp(near * near * (0.35 + 2.6 * fn) + smoothstep(12.0, 0.0, fd), 0.0, 0.95) * smoothstep(0.0, 0.25, near)); } }', ' gl_FragColor = vec4(col, 1.0);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n') }); };
      var m = water();
      var geo = full = rings(R.q.sea); lite = R.q.sea ? rings(0) : geo; U.uStep.value = Math.max(geo.userData.step, .07); mesh = new T.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = -1;
    }
    U.tS.value = sh; U.uHasS.value = sh ? 1 : 0; U.tH.value = th; U.uHasH.value = th ? 1 : 0; if (th) U.uH.value.set(hf.x0 - hf.cell / 2, hf.z0 - hf.cell / 2, hf.nx * hf.cell, hf.nz * hf.cell); if (H.shore) U.uS.value.set(H.shore.x, H.shore.z, H.shore.sx, H.shore.sz); R.scene.add(mesh); H.mesh = mesh; H.look();
  };
  // waves running out in a ring, drawn as water: call it once a drawn frame with all of them, [{ x, z, r: how far out the crest is, h: how high it stands }]. Three at a time
  var pool = null, ringG = null, water = null; H.rings = function (list) {
    if (!H.on || !water) return; if (!pool) {
      var E = [-15, -11, -8, -5.8, -4, -2.6, -1.5, -.7, -.1, .4, .85, 1.3, 1.8, 2.5, 3.4, 4.6], n = [160, 224, 288][R.q.sea] || 160, k = E.length, v = new Float32Array((n + 1) * k * 3), ix = [], i, j; for (i = 0; i <= n; i++) for (j = 0; j < k; j++) { v[(i * k + j) * 3] = i / n * 6.283185; v[(i * k + j) * 3 + 1] = E[j]; if (i < n && j < k - 1) { var a = i * k + j; ix.push(a, a + 1, a + k, a + 1, a + k + 1, a + k); } }
      ringG = new T.BufferGeometry(); ringG.setAttribute('position', new T.BufferAttribute(v, 3)); ringG.setIndex(ix); pool = [0, 1, 2].map(function (i) { var o = { uRing: { value: new T.Vector4(0, 0, 9, 0) }, uRun: { value: new T.Vector2(0, i * .37) } }, m = new T.Mesh(ringG, water(o)); m.material.side = T.DoubleSide; m.frustumCulled = false; m.renderOrder = -1; m.visible = false; m.own = o; return m; });
    }
    for (i = 0; i < 3; i++) { var w = list[i], g = pool[i]; if (g.parent !== R.scene) R.scene.add(g); g.visible = !!w && w.h > .05 && !H.hide; if (!g.visible) { g.of = null; continue; } if (g.of !== w) { g.of = w; g.own.uRun.value.set(Math.atan2(w.z - R.camera.position.z, w.x - R.camera.position.x), Math.random()); } g.own.uRing.value.set(w.x, w.z, w.r, w.h); }
  };
  // how much higher than the sea an eye at x, z has to be to ride over the wave that is just passing there (it feels it coming, and comes down behind it)
  H.over = function (x, z) { var o = 0; for (var i = 0; pool && i < 3; i++) if (pool[i].visible) { var w = pool[i].own.uRing.value, d = Math.abs(Math.hypot(x - w.x, z - w.y) - w.z) / 26; if (d < 1) { d = 1 - d; o = Math.max(o, w.w * 1.32 * d * d * (3 - 2 * d)); } } return o; };
  H.look = function () { var a = R.atmos; if (!a || !U) return; U.uDeep.value.copy(SR.col(a.sea.deep)); U.uShal.value.copy(SR.col(a.sea.shallow)); U.uFoam.value = a.sea.foam; U.uIn.value = a.inside ? 1 : 0; if (H.swellTo == null) H.swellTo = a.sea.swell; };
  SR.on('atmos', function (a) { H.swellTo = a.sea.swell; H.look(); });
  H.clear = function () { if (mesh && mesh.parent) mesh.parent.remove(mesh); if (pool) pool.forEach(function (g) { g.removeFromParent(); g.visible = false; g.of = null; }); if (U) ['tS', 'tH'].forEach(function (k) { if (U[k].value) { U[k].value.dispose(); U[k].value = null; } }); H.on = H.hide = false; H.shore = H.map = null; H.lamps = []; H.brk = []; H.swellTo = null; H.hug(null); H.under(null); };
  var full, lite;   // the sea's mesh, and a coarser one for when it is only seen through a door or a window
  H.update = function (dt) {
    if (!H.on) return; mesh.visible = !H.hide; H.t += dt; if (H.swellTo != null) H.swell = M.damp(H.swell, H.swellTo, .5, dt); var c = R.camera.position; U.uT.value = H.t; U.uSwell.value = H.swell; U.uLevel.value = H.level; U.uC.value.set(c.x, 0, c.z); U.uRain.value = SR.FX.rain * (1 - SR.FX.roof);
    var geo = H.map && W.indoor(c.x, c.y, c.z) ? lite : full; if (mesh.geometry !== geo) { mesh.geometry = geo; U.uStep.value = Math.max(geo.userData.step, .07); }
    lampsNear(c); breakers(c); U.uAmb.value.copy(R.hemi.color).multiplyScalar(R.hemi.intensity * .42); U.uSunK.value = R.atmos ? R.atmos.sunI * .33 : 1;
  };
  // the eight lamps that matter most from here
  var lampT = 0, _pick = []; H.lamps = []; H.brk = []; H.pick = function () { lampT = -9; };   // (pick: choose again now, one has come or gone)
  function lampsNear(c) {
    var L = H.lamps, i, j, n = L.length; if (H.t > lampT || H.t < lampT - 1) { lampT = H.t + .25; for (i = 0; i < n; i++) { var l = L[i], p = l.p, dx = p[0] - c.x, dy = p[1] - c.y, dz = p[2] - c.z; l.w_ = (l.k == null ? 1 : l.k) / (dx * dx + dy * dy + dz * dz + 900); } _pick = L.slice().sort(function (a, b) { return b.w_ - a.w_; }).slice(0, NL); }
    for (j = 0; j < NL; j++) { var q = _pick[j], u = U.uLP.value[j]; if (!q || q.off) { u.w = 0; continue; } u.set(q.p[0], q.p[1], q.p[2], (q.k == null ? 1 : q.k) * 60 * (R.atmos ? M.lerp(1.6, .35, M.sat((R.atmos.sunI || 0) / 3)) : 1)); U.uLC.value[j].set(q.col[0], q.col[1], q.col[2]); }
  }
  // ---- the swell bursting on the rocks: each place throws up white when a crest reaches it
  var brkI = 0;
  function breakers(c) {
    var B = H.brk, n = B.length; if (!n || H.swell < .35 || !SR.FX.p) return; for (var q = Math.min(n, 60); q > 0; q--) {
      var b = B[brkI = (brkI + 1) % n], dx = b[0] - c.x, dz = b[1] - c.z, d2 = dx * dx + dz * dz; if (d2 > 90000) { b.s = null; continue; } var w = wv[0], w2 = wv[1], s = Math.sin(w.k * (w.x * b[0] + w.z * b[1]) - w.w * H.t) + .45 * Math.sin(w2.k * (w2.x * b[0] + w2.z * b[1]) - w2.w * H.t); if (b.s != null && b.s < .75 && s >= .75) { var k = b[4] * H.swell * M.rnd(.35, 1.15); if (k > .3 && Math.random() < .75) H.burst(b[0], H.level + .3 * H.swell, b[1], Math.min(2.2, k), b[2], b[3], Math.sqrt(d2)); } b.s = s; }
  }
  H.burst = function (x, y, z, k, nx, nz, d) {
    var F = SR.FX, P = F.p, T_ = F.TILE, n = Math.round((d > 160 ? 3 : 6) * R.q.fx * Math.min(1.5, .6 + k * .5)) + 1, i, r = M.rnd; for (i = 0; i < n; i++) { var u = r(.4, 1); P({ x: x + r(-1.6, 1.6) * k, y: y, z: z + r(-1.2, 1.2) * k, vx: nx * r(.5, 3) * k + r(-1.4, 1.4), vy: (4.2 + 6.2 * k) * u, vz: nz * r(.5, 3) * k + r(-1, 1) + 1.2, life: r(1.1, 1.9) * (.7 + .3 * k), s0: 1.3 * k * r(.7, 1.2), s1: (3.6 + 2.6 * k) * r(.7, 1.2), r: .80, g: .86, b: .88, a: (i % 3 ? .74 : .40) * r(.7, 1.1), drag: .55, grav: 9.4, tile: i % 3 ? T_.SPLASH : T_.BILLOW, look: 1, fade: .1, spin: r(-.7, .7), wind: .25, floor: y - .8 }); }
    if (d < 200) P({ x: x + nx * 2.5, y: y + .1, z: z + nz * 2.5, life: 3.4, s0: 3 * k, s1: 8 * k + 3, r: .75, g: .82, b: .84, a: .38, tile: T_.FOAM, mode: 2, look: 1, fade: .2 });
  };
  // Who is in the water: list = up to eight round pieces of them where they come out of it, { x, z, r }, figs = up to two of them as the water mirrors them,
  // { x, z, r, h: how far they stand out of it, lo, hi: their colours, below and above }. Call it every drawn frame; H.hug(null) when they are gone
  H.hug = function (list, figs, k) { hugU.n.value = list ? k == null ? 1 : k : 0; if (!list) return; for (var i = 0; i < 8; i++) { var b = list[i]; if (b) hugU.b.value[i].set(b.x, b.z, b.r, 1); else hugU.b.value[i].set(0, 0, 0, 0); } for (i = 0; i < 2; i++) { var f = figs && figs[i], u = hugU.r.value[i]; if (!f) { u.w = 0; continue; } u.set(f.x, f.z, f.r, f.h); hugU.c.value[i * 2].fromArray(f.lo); hugU.c.value[i * 2 + 1].fromArray(f.hi); } };
  // One light under the water, its colour and how strong: H.under(pos, col, k); H.under(null) puts it out
  H.under = function (p, col, k) { undU.p.value.w = p ? k == null ? 1 : k : 0; if (!p) return; undU.p.value.set(p.x, p.y, p.z, undU.p.value.w); undU.c.value.fromArray(col); };
  H.waves = function () { return wv; };
})();
