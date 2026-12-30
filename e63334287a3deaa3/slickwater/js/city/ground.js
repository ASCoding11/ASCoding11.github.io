/*
 * Everything underfoot and overhead that lies flat (RP.Ground): roads, sidewalks, parks and lots; the paint on the road;
 * the roofs. One material each. The tile says what a piece of ground is (its class) and which way it runs, so sidewalk
 * flags line up with their street; the surfaces are the scans (assets/tex). Rain wets all of it (F.U.uWet, facade.js).
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, G = RP.Ground = {};
  // class: scan · colour (its average, sRGB) · roughness · pattern: 0 none, 1 sidewalk flags, 2 road, 3 grass, 4 water, 5 plaza slabs, laid differently from plaza to plaza · relief
  G.KINDS = [
    ['asphalt', '#565655', 0.88, 2, 1], ['walk', '#898680', 0.9, 1, 0.8], ['walk', '#8c8983', 0.8, 0, 0.8], ['walk', '#8a867e', 0.95, 0, 1], ['lawn', '#545d3a', 0.95, 3, 1.4],
    ['hex', '#7d7a74', 0.92, 0, 1], ['stone', '#8f8a82', 0.68, 5, 0.5], ['asphalt', '#6a6865', 0.92, 2, 1], ['walk', '#8d8982', 0.9, 0, 1], ['walk', '#7a776f', 0.9, 0, 1],
    ['asphalt', '#53655a', 0.85, 0, 0.6], ['dirt', '#8a7455', 0.98, 0, 1.2], ['lawn', '#566a38', 0.9, 3, 0.8], ['asphalt', '#54606b', 0.92, 0, 0.6], ['stucco', '#3f8fa8', 0.08, 4, 0],
    ['stucco', '#2c3a2e', 0.05, 4, 0], ['asphalt', '#9a5240', 0.92, 0, 0.6], ['planks', '#8a7864', 0.85, 0, 1], ['ashlar', '#7d776c', 0.9, 0, 1], ['asphalt', '#8b8171', 0.9, 0, 0.7]   // the last: walking space painted on the road, beige with fine gravel in it
  ];
  function table() {   // (rows 40 to 159: the edges of the concrete highway along the Hudson, highway.js)
    var W = 4, H = 160, A = new Float32Array(W * H * 4), S = RP.Scans;
    G.KINDS.forEach(function (k, j) {
      var i = S.id[k[0]], l = S.L[i], c = RP.col(k[1]); [[i, 1 / l[1], k[2], k[3]], [c.r / l[2], c.g / l[3], c.b / l[4], k[4]], [c.r, c.g, c.b, k[2] / l[5]]].forEach(function (v, x) { for (var q = 0; q < 4; q++) A[(j * W + x) * 4 + q] = v[q]; });
    });
    var t = new T.DataTexture(A, W, H, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  }
  var COMMON = [
    'float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y); }',
    'float cov(float x, float a, float b, float w){ return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }',
    'float grid(float x, float p, float t, float w){ float d = abs(fract(x / p + 0.5) - 0.5) * p; return mix(cov(d, -t * 0.5, t * 0.5, w), t / p, smoothstep(p * 0.4, p, w)); }'].join('\n');
  // where water lies: the same everywhere that asks (night.js mirrors the lamps in it)
  var PUD = 'float puddle(vec3 P, float hgt){ return smoothstep(0.50, 0.36, hgt * 0.30 + vn(P.xz * 0.21) * 0.45 + vn(P.xz * 1.3) * 0.2); }'; G.NOISE = COMMON + '\nfloat worn(vec2 p){ return smoothstep(0.70, 0.80, vn(p * 0.13 + 60.0) * 0.62 + vn(p * 0.55 + 12.0) * 0.26 + vn(p * 2.7) * 0.12); }\n' + PUD;   // worn: where a lawn is trodden bare (grass.js leaves its blades out there)
  // water on a surface: soaks in (darker), then lies in the low spots and mirrors the street
  var WET = [
    'vec2 ring(vec2 p, float t){ vec2 i = floor(p), f = p - i - 0.5; float r = h21(i), k = fract(t + r * 7.0); vec2 d = f - (vec2(h21(i + floor(t + r * 7.0)), h21(i + 9.0 + floor(t + r * 7.0))) - 0.5) * 0.5; float l = length(d), q = abs(l - k * 0.42); return d / (l + 1e-4) * sin((l - k * 0.42) * 45.0) * smoothstep(0.08, 0.0, q) * (1.0 - k); }',
    'void wetDown(inout vec3 c, inout float rough, inout vec3 n, float hgt, vec3 P, float flatness){',
    '  if (uWet <= 0.0) return; vec2 px = fwidth(P.xz); float pw = max(px.x, px.y), pud = mix(puddle(P, hgt), 0.16, smoothstep(0.03, 0.30, pw)) * flatness * smoothstep(0.35, 1.0, uWet);',   // (far off, one even sheen: a puddle smaller than the pixels is only a ragged edge)
    '  pud = max(pud, gGut * smoothstep(0.25, 0.8, uWet));', '  c *= mix(1.0, 0.50 - 0.16 * min(1.0, uNK.x), uWet * 0.85); rough = mix(mix(rough, 0.30, uWet), 0.035, pud); n = normalize(mix(n, vec3(0.0, 1.0, 0.0), pud));',
    '  float w = length(fwidth(P.xz)); if (uRain > 0.0 && pud > 0.05 && w < 0.05) { vec2 r = ring(P.xz * 3.1, uTime * 1.3) + ring(P.xz * 5.3 + 11.0, uTime * 1.7) * 0.7; n = normalize(n + vec3(r.x, 0.0, r.y) * 0.16 * pud * uRain * smoothstep(0.05, 0.01, w)); }',
    '}'].join('\n');

  // how wet it is here: under an awning or a scaffold's deck nearly dry, with a ragged edge where the wind blows it in (the cover: weather.js, 48 m round you)
  var COVER = G.COVER = ['uniform sampler2D tCov; uniform vec3 uCov;', 'float shelter(vec3 P){ vec2 p = (P.xz + 0.5 * (vec2(vn(P.xz * 1.7), vn(P.xz * 1.7 + 30.0)) - 0.5) - uCov.xy) * 4.0 - 0.5, i = floor(p), f = p - i; ivec2 c = ivec2(i); if (min(c.x, c.y) < 1 || max(c.x, c.y) > 189) return 0.0;',
    '  vec4 h = vec4(texelFetch(tCov, c, 0).r, texelFetch(tCov, c + ivec2(1, 0), 0).r, texelFetch(tCov, c + ivec2(0, 1), 0).r, texelFetch(tCov, c + 1, 0).r) * 31.875; h = step(vec4(P.y + 0.8), h); vec2 e = abs(p - 95.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y) * smoothstep(88.0, 72.0, max(e.x, e.y)); }'].join('\n');
  function build(name, vh, vb, vn, fh, fm, extra, defs) {
    var m = new T.MeshStandardMaterial(Object.assign({ roughness: 1, metalness: 0 }, extra || {})); m.name = name; m.customProgramCacheKey = function () { return 'gb-' + name; };   // (three would share one program between these: their onBeforeCompile reads the same)
    m.defines = Object.assign({ STANDARD: '', MIRROR_N: 4, MIRROR_K: '2.4' }, R.qname === 'low' ? {} : { RELIEF: 1 }, defs || {});
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, RP.Facade.U, RP.Sky.U, { uSA: RP.Scans.uSA, uSB: RP.Scans.uSB, tGK: G.table, tPave: G.pave, tCurb: G.curb, uCurb: G.curbAt, uTime: G.time }, name === 'ground' ? RP.CityLight.spots : {}, name === 'ground' ? RP.Weather.coverU : {});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vh).replace('#include <beginnormal_vertex>', vn).replace('#include <begin_vertex>', vb);
      s.fragmentShader = s.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + RP.Scans.glsl() + RP.Sky.GLSL + '\n' + RP.CityLight.MIRROR + '\nuniform float uWet; uniform float uRain; uniform float uNight; uniform float uTime; uniform highp sampler2D tGK; uniform sampler2D tPave; uniform sampler2D tCurb; uniform vec4 uCurb; vec3 gN, gEmi; float gRough, gMetal, gOcc, gGut = 0.0, gWet = 0.0, gOwn = 1.0;\n' + G.NOISE + '\n' + WET.replace(/uWet/g, 'gWet') + '\n' + (name === 'ground' ? RP.CityLight.SCREENS + '\n' + COVER + '\n' : '') + fh)
        .replace('#include <map_fragment>', '{\nvec3 P = cameraPosition + vFogDir, V = normalize(-vFogDir); gEmi = vec3(0.0); gMetal = 0.0; gOcc = 1.0; gWet = uWet;' + (name === 'ground' ? ' if (uWet > 0.0 && uCov.z > 0.5) gWet *= 1.0 - 0.82 * shelter(P);' : '') + '\n' + fm.replace(/uWet/g, 'gWet') + '\n}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz); vec3 nonPerturbedNormal = normal;').replace('#include <normal_fragment_maps>', '')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEmi;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gOcc; reflectedLight.indirectSpecular *= gOcc * 0.7 * gOwn;');
    };
    return m;
  }

  // what each street is paved with (assets/tex/paving.png, made by tools/tex/paving.py, which says what is in it); without it, plain asphalt and concrete
  G.pave = { value: null };
  G.load = function () {
    var one = function (d, w, h) { var t = new T.DataTexture(d, w, h, T.RGBAFormat, T.UnsignedByteType); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }; G.pave.value = one(new Uint8Array([0, 188, 0, 255]), 1, 1);
    return fetch('assets/tex/paving.png?v=6').then(function (q) { if (!q.ok) throw 0; return q.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }).then(function (m) {
      // (G.stones: its first number, for whoever asks what is underfoot: audio.js)
      var c = document.createElement('canvas'), x, d, i, n = m.width * m.height; c.width = m.width; c.height = m.height; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0); d = x.getImageData(0, 0, m.width, m.height).data; G.stones = { w: m.width, h: m.height, d: new Uint8Array(n) }; for (i = 0; i < n; i++) G.stones.d[i] = d[i * 4]; c.width = c.height = 1;
      var t = new T.Texture(m); t.format = T.RGBAFormat; t.flipY = false; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; G.pave.value = RP.picOnce(t);
    }).catch(function () { });
  };

  // How far the road at a point is from the nearest kerb, for the gutters: a picture of the 128 m round the camera, half a metre a dot, 60 a metre, made
  // from the map of what the ground is (RP.City.kind) in a dozen frames, a few rows in each. uCurb: its corner x, z, 1 / its size, there or not.
  // Its green says where the ground is paved and a kerb's height up: there night.js draws what the wet sidewalk mirrors of the lamps
  var CN = 256, CS = 128, cb = null, cd = null, cz = -1, cx0 = 0, cz0 = 0, cgo = [1e9, 1e9, 0];
  G.curb = { value: null }; G.curbAt = { value: new Float32Array(4) };
  G.gutters = function (now) {
    var c = R.camera.position, C = RP.City, i, j, k, d; if (!C || !C.count || C.nearMissing) return;
    if (!cd) { cd = new Float32Array(CN * CN); cb = new T.DataTexture(new Uint8Array(CN * CN * 2), CN, CN, T.RGFormat, T.UnsignedByteType); cb.minFilter = cb.magFilter = T.LinearFilter; cb.generateMipmaps = false; cb.unpackAlignment = 1; }
    if (cz < 0) { if (Math.abs(c.x - cgo[0]) < 16 && Math.abs(c.z - cgo[1]) < 16 && cgo[2] === C.count) return; cgo = [c.x, c.z, C.count]; cx0 = Math.round(c.x - CS / 2); cz0 = Math.round(c.z - CS / 2); cz = 0; }
    do {
      if (cz < CN) for (j = cz; j < cz + 32; j++) for (i = 0; i < CN; i++) {   // down: what is there, and the way from above and the left
        k = C.kind(cx0 + (i + 0.5) / 2, cz0 + (j + 0.5) / 2); var o = j * CN + i; d = k === 8 && C.flat(cx0 + (i + 0.5) / 2, cz0 + (j + 0.5) / 2) ? 4 : k === 1 || k === 2 || k === 6 || k === 8 || k === 4 ? 0 : k === 0 ? 4 : 9;
        if (k === 0) { if (i) d = Math.min(d, cd[o - 1] + 0.5); if (j) { d = Math.min(d, cd[o - CN] + 0.5); if (i) d = Math.min(d, cd[o - CN - 1] + 0.7071); if (i < CN - 1) d = Math.min(d, cd[o - CN + 1] + 0.7071); } } cd[o] = d; cb.image.data[o * 2 + 1] = k > 0 && k < 14 && k !== 4 && k !== 7 && k !== 12 && k !== 11 ? 255 : 0;
      } else for (j = CN * 2 - 1 - cz; j > CN * 2 - 33 - cz; j--) for (i = CN - 1; i >= 0; i--) {   // and back up from below and the right
        o = j * CN + i; d = cd[o]; if (d > 0 && d < 9) { if (i < CN - 1) d = Math.min(d, cd[o + 1] + 0.5); if (j < CN - 1) { d = Math.min(d, cd[o + CN] + 0.5); if (i) d = Math.min(d, cd[o + CN - 1] + 0.7071); if (i < CN - 1) d = Math.min(d, cd[o + CN + 1] + 0.7071); } cd[o] = d; } cb.image.data[o * 2] = Math.min(255, d * 60);
      }
      cz += 32;
    } while (now && cz < CN * 2);
    if (cz >= CN * 2) { cz = -1; cb.needsUpdate = true; G.curb.value = cb; G.curbAt.value.set([cx0, cz0, 1 / CS, 1]); }
  };

  G.init = function () {
    G.curb.value = new T.DataTexture(new Uint8Array(4).fill(255), 1, 1); G.curb.value.needsUpdate = true;
    G.table = { value: table() }; G.time = { value: 0 };
    // ---- the ground
    G.mat = build('ground', 'attribute vec4 aP; attribute vec3 aN; flat varying vec4 vG; varying vec3 vGN;',
      'vec3 transformed = aP.xyz / 64.0; if (abs(aN.y) < 0.5) transformed.y += transformed.y > 0.1 ? 0.006 : -0.03; { float k = aP.w < 0.0 ? aP.w + 65536.0 : aP.w; float a = mod(k, 256.0) / 2.8 * 0.0174533; vG = vec4(floor(k / 256.0), cos(a), sin(a), 0.0); }', 'vec3 objectNormal = normalize(aN + vec3(0.0, 1e-4, 0.0)); vGN = objectNormal;',
      ['flat varying vec4 vG; varying vec3 vGN;',
        // how far p is from the nearest edge between two plates of broken asphalt
        'float plates(vec2 p){ vec2 n = floor(p), f = p - n, mg = vec2(0.0), mr = vec2(0.0); float md = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + vec2(h21(n + g), h21(n + g + 37.0)) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }',
        '  md = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + vec2(h21(n + g), h21(n + g + 37.0)) - f, e = r - mr; if (dot(e, e) > 1e-4) md = min(md, dot(0.5 * (mr + r), normalize(e))); } return md; }'].join('\n'),
      [
        'int cl = int(vG.x + 0.5); vec4 A = texelFetch(tGK, ivec2(0, cl), 0), B = texelFetch(tGK, ivec2(1, cl), 0), C = texelFetch(tGK, ivec2(2, cl), 0); gN = normalize(vGN); bool up = gN.y > 0.5;',
        'vec2 q = up ? vec2(P.x * vG.y + P.z * vG.z, P.z * vG.y - P.x * vG.z) : vec2(dot(P.xz, vec2(-gN.z, gN.x)), P.y); vec2 uv = q * A.y; vec2 w2 = vec2(length(vec2(dFdx(q.x), dFdy(q.x))), length(vec2(dFdx(q.y), dFdy(q.y)))) + 1e-4; float w = max(w2.x, w2.y);',
        'vec4 t = texture(uSA, vec3(uv, A.x)); vec3 c = t.rgb * B.rgb; float hgt = t.a; gRough = A.z;',
        'float n1 = vn(P.xz * 0.045), n2 = vn(P.xz * 0.31 + 7.0);',
        'vec4 pave = vec4(0.0, 0.74, 0.0, 1.0); int walk = 0; float way = 0.0; { vec2 pu = (P.xz + vec2(1536.0, 1400.0)) / 4.0; if (cl < 3 && pu.x > 1.0 && pu.y > 1.0 && pu.x < 1023.0 && pu.y < 2047.0 && textureSize(tPave, 0).x > 1) { pave = textureLod(tPave, pu / vec2(1024.0, 2048.0), 0.0); float b = floor(texelFetch(tPave, ivec2(pu), 0).b * 255.0 + 0.5); walk = int(b / 64.0); way = mod(b, 64.0) * 0.0490874; } }',
        'float cond = clamp(pave.g * 1.02, 0.0, 1.0); vec2 qx = dFdx(q), qy = dFdy(q);',   // (cond: the asphalt from 0.1 broken to 1 new)
        '#ifdef RELIEF', 'vec3 nb = texture(uSB, vec3(uv, A.x)).xyz; vec2 nn = (nb.xy * 2.0 - 1.0) * B.w; gRough = clamp(nb.z * C.w, 0.05, 1.0);', '#else', 'vec2 nn = vec2(0.0);', '#endif',
        '{ if (A.w == 2.0) nn *= 0.45; if (!up) nn *= 0.35; float fl = 1.0 / (1.0 + w * w * 4000.0); gRough = sqrt(min(1.0, gRough * gRough + dot(nn, nn) * 0.35 * (1.0 - fl) + 0.30 * (1.0 - fl))); nn *= fl; }',   // (bumps too small for the pixel make it rougher instead of glittering)
        'c = mix(C.rgb, c, A.w == 2.0 ? 0.55 : 0.9);',
        'float gd = 9.0; if (cl == 0 && up && uCurb.w > 0.5) { vec2 u = (P.xz - uCurb.xy) * uCurb.z, e = abs(u - 0.5); if (max(e.x, e.y) < 0.49) gd = textureLod(tCurb, u, 0.0).r * 4.25 - 0.25 + 4.0 * smoothstep(0.42, 0.49, max(e.x, e.y)); }',
        'if (A.w == 2.0) {',                                          // asphalt: worn and patched differently from one stretch to the next
        '  vec4 t2 = texture(uSA, vec3(q / 6.0 + 0.37, SCAN_patchy)); float k = smoothstep(0.42, 0.8, n1 + (t2.a - 0.5) * 0.3 + (0.74 - cond) * 0.8); c = mix(c, mix(C.rgb, t2.rgb * C.rgb / vec3(0.0441, 0.0432, 0.0396), 0.6), k * 0.55); hgt = mix(hgt, t2.a, k);',
        '  c *= 0.82 + 0.30 * n1 * n2 + 0.10 * n2; c = mix(c, c * vec3(1.05, 1.0, 0.93), n2 * 0.5); if (cl == 0) c *= mix(1.42, 1.02, smoothstep(0.45, 1.0, cond)) * (0.88 + 0.26 * vn(P.xz * 0.09 + 21.0));',   // new asphalt is dark, old is grey. In open sun the photographs have it from .41 (a new lane) over .50 to .68 (an old crossing), with concrete beside it at .60 to .72
        '  if (up && w < 0.12) { float nr = smoothstep(0.12, 0.04, w), old = smoothstep(0.30, 0.52, vn(P.xz * 0.028 + 40.0) + (0.72 - cond) * 0.9);',   // cracks somebody has run a tar wand along, and a finer net where the road is oldest
        '    if (old > 0.0) { vec2 tw = 0.10 * vec2(vn(P.xz * 0.9) - 0.5, vn(P.xz * 0.9 + 31.0) - 0.5) + 0.035 * vec2(vn(P.xz * 4.0) - 0.5, vn(P.xz * 4.0 + 9.0) - 0.5), tq = q + tw;',
        // (nearly straight: along the joints between the lanes, a stretch at a time, and square across the street every 5 to 12 m; a few short crooked ones between)
        '      float lj = floor(tq.y / 3.3), ls = floor(tq.x / 13.0 + h21(vec2(lj, 3.0))), ld = abs(tq.y - (lj + 0.5) * 3.3) + 9.0 * step(h21(vec2(lj, ls)), 0.45), cj = floor(tq.x / 8.5), cd = abs(tq.x - (cj + 0.5 + 0.4 * (h21(vec2(cj, 5.0)) - 0.5)) * 8.5) + 9.0 * step(h21(vec2(cj, 17.0)), 0.3);',
        '      vec2 cp = P.xz * 0.23 + 0.12 * vec2(vn(P.xz * 1.1), vn(P.xz * 1.1 + 17.0)); float e = 0.02, m = vn(cp), g = length(vec2(vn(cp + vec2(e, 0.0)) - m, vn(cp + vec2(0.0, e)) - m)) / e * 0.23, sd = abs(m - 0.5) / max(g, 0.02) + 9.0 * (1.0 - smoothstep(0.05, 0.11, g) * smoothstep(0.66, 0.72, vn(P.xz * 0.16 + 80.0)));',
        '      float d = min(min(ld, cd), sd), th = 0.024 + 0.016 * n2, k = (1.0 - smoothstep(th, th + 0.008 + w, d)) * old * nr; c = mix(c, vec3(0.013, 0.013, 0.014), k * 0.85); gRough = mix(gRough, 0.38, k * 0.8); nn *= 1.0 - k;',
        '#ifdef RELIEF', '      float pl = smoothstep(0.035, 0.012, w) * smoothstep(0.60, 0.74, old * (0.30 * n2 + 0.70 * vn(P.xz * 0.21 + 60.0)) + 0.35 * (0.80 - cond)); if (pl > 0.01) { float e2 = plates(P.xz * 10.0 + 0.9 * vec2(vn(P.xz * 7.0), vn(P.xz * 7.0 + 5.0))) / 10.0; c *= 1.0 - 0.42 * pl * (0.55 + 0.9 * vn(P.xz * 2.3 + 14.0)) * (1.0 - smoothstep(0.001, 0.0025 + w * 0.7, e2)); }', '#endif', '    }',
        '    vec2 og = floor(P.xz / 3.1), oo = P.xz / 3.1 - og - 0.5; float r = h21(og + 2.0); if (r > 0.62) { vec2 d = (oo - (vec2(h21(og + 5.0), h21(og + 8.0)) - 0.5) * 0.6) * 3.1; float l = length(d) + (vn(P.xz * 5.0) - 0.5) * 0.22, k = smoothstep(0.42 * r, 0.05, l) * nr; c *= 1.0 - 0.55 * k; gRough = mix(gRough, 0.5, k * 0.6); } }',   // oil
        '  if (cl == 0 && pave.r > 0.44) { vec2 su = q / 1.6, sx = qx / 1.6, sy = qy / 1.6; vec4 s = textureGrad(uSA, vec3(su, SCAN_setts), sx, sy); vec2 mg = floor(q / vec2(11.0, 6.5)), mo = q - mg * vec2(11.0, 6.5) - vec2(5.5, 3.25) - (vec2(h21(mg + 2.0), h21(mg + 6.0)) - 0.5) * vec2(5.0, 3.0), mh = vec2(0.5 + 2.2 * h21(mg + 11.0), 0.4 + 0.9 * h21(mg + 17.0)), md = mh - abs(mo + 0.05 * (vn(q * 3.0) - 0.5)); float mend = step(0.82, h21(mg + 23.0)) * smoothstep(-w, w + 0.01, min(md.x, md.y)), on = smoothstep(0.495, 0.515, pave.r) * (1.0 - mend);',   // Belgian block, mended with asphalt here and there
        '    vec3 g = s.rgb * vec3(0.150, 0.138, 0.122) / vec3(0.2626, 0.2547, 0.2329) * (0.72 + 0.36 * n2 + 0.24 * n1); g = mix(g, g * vec3(1.18, 0.98, 0.84), smoothstep(0.45, 0.75, vn(P.xz * 0.55 + 90.0)) * 0.6); g = mix(g, vec3(dot(g, vec3(0.3, 0.6, 0.1))) * vec3(0.72, 0.68, 0.60), smoothstep(1.02, 1.25, s.g / max(s.r, 0.004)) * 0.85); g *= mix(1.0, 0.45 + 0.75 * s.a, smoothstep(0.25, 0.03, w)); c = mix(c, g, on); hgt = mix(hgt, s.a, on); gRough = mix(gRough, 0.78, on);',
        '#ifdef RELIEF', '    vec3 sb = textureGrad(uSB, vec3(su, SCAN_setts), sx, sy).xyz; nn = mix(nn, (sb.xy * 2.0 - 1.0) * 1.5, on);', '#endif', '  }',
        // Route 9A along the Hudson is concrete: slabs of 5.3 m between joints that keep to the lanes, each poured or mended in another year, darker where the wheels and the oil go, rusty along the walls (highway.js has its edges)
        '  if (cl == 0 && up && P.y < 0.09 && pave.r < 0.47 && P.x < 640.0 && P.x > -1440.0) { float si = (P.z + 1200.0) / 16.0; if (si > 0.0 && si < 478.0) { int i = int(si); vec4 a = texelFetch(tGK, ivec2(i & 3, 40 + (i >> 2)), 0), b = texelFetch(tGK, ivec2((i + 1) & 3, 40 + ((i + 1) >> 2)), 0), m = mix(a, b, fract(si)); if (max(max(a.x, b.x), max(a.w, b.w)) < 9e5 && P.x > m.x - 4.6 && P.x < m.w + 2.2) {',
        '    float sl = (b.x - a.x) / 16.0, k = inversesqrt(1.0 + sl * sl), u = (P.x < (m.y + m.z) * 0.5 ? m.y - P.x : P.x - m.z) * k, v = P.z + (P.x - m.x) * sl * k * k, wx = w, z = 16.0 / 3.0; vec2 f = vec2(floor(u / 3.5) + (P.x < m.y ? 40.0 : 0.0), floor(v / z)); float h = h21(f + 3.0), h2 = h21(f + 19.0), far = smoothstep(1.0, 4.0, w);',
        '    vec3 cc = texture(uSA, vec3(P.xz / 2.7, SCAN_concrete)).rgb / vec3(0.2619, 0.2331, 0.1592); cc = vec3(0.157, 0.147, 0.125) * mix(vec3(1.0), cc, 0.30) * (0.80 + 0.22 * n1 + 0.14 * n2) * mix(0.90 + 0.17 * h, 0.985, far); cc *= mix(1.0, h2 > 0.93 ? 1.16 : h2 < 0.05 ? 0.80 : 1.0, 1.0 - far);',
        '    float lc = abs(fract(u / 3.5) - 0.5), oil = smoothstep(0.20, 0.02, lc) * (0.5 + 0.7 * vn(vec2(u * 0.6, v * 0.09) + 5.0)), tyre = smoothstep(0.11, 0.02, abs(lc - 0.26)) * (0.4 + 0.6 * vn(vec2(u, v * 0.05) + 60.0)); cc *= 1.0 - 0.15 * oil - 0.10 * tyre; cc = mix(cc, cc * vec3(1.12, 0.92, 0.70), 0.7 * smoothstep(0.8, 0.1, gd + 0.4 * vn(P.xz * 0.6)) * step(u, 3.0));',
        '    float j = max(grid(u, 3.5, 0.028, wx), grid(v, z, 0.022, wx)); cc *= 1.0 - 0.66 * j; if (w < 0.10) { float cr = 1.0 - smoothstep(0.004, 0.012 + w, abs(vn(P.xz * 0.5 + 8.0) - 0.5) / 0.6); cc *= 1.0 - 0.45 * cr * step(0.80, h21(f + 31.0)) * smoothstep(0.10, 0.04, w); }',
        '    c = cc; gRough = 0.86; nn *= 0.35; cond = 1.0; } } }',
        // seen from close by: where the tar is worn off, the stones in it show pale and dark (most along the curb, where nobody drives it smooth), and scraps of paper and flat gum lie about
        '  if (w < 0.022 && up && pave.r < 0.5) { float nr = smoothstep(0.022, 0.006, w), bare = clamp(0.30 + 0.9 * (0.80 - cond) + 0.45 * (n2 - 0.5) + 0.40 * smoothstep(3.0, 0.4, gd), 0.0, 1.0); vec2 g = P.xz / 0.019, i = floor(g); float r = h21(i + 3.0), l = length(g - i - 0.5 - (vec2(h21(i + 11.0), h21(i + 27.0)) - 0.5) * 0.45);',
        '    float on = smoothstep(0.44, 0.24, l) * nr * bare * smoothstep(0.028, 0.045, c.g); c = mix(c, r > 0.70 ? vec3(0.150, 0.143, 0.130) * (0.6 + 0.9 * (r - 0.70) / 0.30) : c * (0.62 + 0.7 * r), on * (r > 0.70 ? 0.85 : 0.6));',
        '    g = P.xz / 0.34; i = floor(g); r = h21(i + 51.0); if (r > 0.94 - 0.28 * smoothstep(2.4, 0.3, gd)) { vec2 o = (g - i - 0.5 - (vec2(h21(i + 61.0), h21(i + 67.0)) - 0.5) * 0.7) * 0.34; float z = r * 91.0, h = h21(i + 71.0); o = vec2(o.x * cos(z) + o.y * sin(z), o.y * cos(z) - o.x * sin(z)); float k = h < 0.6 ? 1.0 - smoothstep(0.010, 0.013 + w, length(o)) : 1.0 - smoothstep(0.0, 0.002 + w, max(abs(o.x) - 0.022 * h, abs(o.y) - 0.012)); c = mix(c, h < 0.35 ? vec3(0.016) : h < 0.6 ? vec3(0.14, 0.135, 0.125) : vec3(0.42, 0.41, 0.38), k * nr * 0.75); } }',
        // the gutter: black silt against the kerb, dead leaves and scraps in it, and in the rain a stream along it
        '  if (gd < 1.6) { float a = vn(P.xz * 0.9 + 70.0), b = vn(P.xz * 3.7 + 5.0), k = smoothstep(0.50 + 0.65 * a, 0.02, gd + (b - 0.5) * 0.22); c = mix(c, vec3(0.026, 0.024, 0.021) * (0.7 + 0.6 * b), k * 0.72); gRough = mix(gRough, 0.95, k); gGut = smoothstep(0.62 + 0.55 * a, 0.30, gd + (b - 0.5) * 0.3);',
        '    if (w < 0.03) { vec2 g = floor(P.xz / 0.075), o = fract(P.xz / 0.075) - 0.5; float s = h21(g + 41.0), z = s * 77.0; o = vec2(o.x * cos(z) + o.y * sin(z), o.y * cos(z) - o.x * sin(z)); float lz = h21(g + 19.0), leaf = step(length((o - (vec2(lz, h21(g + 29.0)) - 0.5) * 0.4) * vec2(1.0, 1.4 + 1.4 * lz)), 0.12 + 0.24 * h21(g + 23.0)) * step(0.80 + 0.20 * smoothstep(0.05, 0.70, gd + 0.5 * (a - 0.5)), s) * smoothstep(0.03, 0.012, w); c = mix(c, s > 0.993 ? vec3(0.25, 0.24, 0.22) : mix(vec3(0.070, 0.050, 0.032), vec3(0.125, 0.105, 0.060), h21(g + 7.0)), leaf * 0.9); gGut *= 1.0 - leaf; }',
        '  }',
        '}',
        'else if (A.w == 1.0 && up) {',                                // sidewalk: five-foot flags, a dark joint, every flag its own age
        '  vec2 f = floor(q / 1.524); float j = max(grid(q.x, 1.524, 0.007, w2.x), grid(q.y, 1.524, 0.007, w2.y)); float a = h21(f), nf = smoothstep(1.2, 0.3, w), n3 = vn(P.xz * 1.1 + 23.0); c *= (0.90 + 0.07 * (a - 0.5) * nf) * (0.88 + 0.13 * n2 + 0.11 * n3) * (0.92 + 0.14 * n1); c *= 1.0 - 0.60 * j;',   // (street photographs: one even grey, a joint as thin as a pencil line)
        '  { vec2 rp = vec2(floor(f.x / 3.0), floor(f.y / 2.0)); float rs = h21(rp + 61.0), ro = step(0.86, rs) * step(h21(rp + 67.0) * 2.0, mod(f.x, 3.0)) * step(0.3, h21(f + 71.0) + step(0.95, rs)); c *= mix(1.0, rs > 0.95 ? 1.13 : 0.80 + 0.6 * (rs - 0.86), ro * nf); }',   // a flag or a few that were broken up and poured again
        '  { vec2 lot = vec2(floor((abs(dot(vec2(cos(way), sin(way)), vG.yz)) > 0.707 ? q.x : q.y) / 7.62), floor(way * 2.0)); float ls = h21(lot + 51.0), lk = h21(lot + 77.0); c *= 0.92 + 0.15 * ls;',   // each owner lays the walk before his own door: a stretch of five flags keeps one colour
        '    if (walk == 1 && lk < 0.42) { vec2 z = vec2(1.905, 1.524); float row = floor(q.y / z.y), xx = q.x; vec2 o = vec2(floor(xx / z.x), row); float b = h21(o + 9.0), jj = max(grid(xx, z.x, 0.022, w2.x), grid(q.y, z.y, 0.022, w2.y)); vec3 st = mix(vec3(0.094, 0.097, 0.099), vec3(0.112, 0.109, 0.100), step(0.7, b)); c = st * (0.86 + 0.22 * b) * (0.80 + 0.40 * vn(q * vec2(0.8, 3.0) + b * 40.0)) * (1.0 - 0.6 * jj); nn *= 0.45; gRough = 0.72; }',   // bluestone
        '    if (walk == 2 && lk < 0.38) { vec2 z = vec2(2.54, 1.27); float row = floor(q.y / z.y), xx = q.x + mod(row, 2.0) * 1.27; vec2 o = vec2(floor(xx / z.x), row); float b = h21(o + 9.0), jj = max(grid(xx, z.x, 0.016, w2.x), grid(q.y, z.y, 0.016, w2.y)); vec3 st = mix(vec3(0.255, 0.245, 0.228), vec3(0.205, 0.208, 0.212), b); c = st * (0.82 + 0.34 * b) * (0.86 + 0.24 * n2) * (1.0 - 0.6 * jj); if (w < 0.02) c *= 0.82 + 0.36 * mix(0.5, h21(floor(q / 0.012)), smoothstep(0.02, 0.006, w)); nn *= 0.6; gRough = 0.70; }',   // granite
        '    if (walk == 3 && lk < 0.45) { c *= vec3(0.66, 0.65, 0.66); gRough = 0.62; if (w < 0.012) { float g = h21(floor(q / 0.009)); c += vec3(0.16) * step(0.985, g) * smoothstep(0.012, 0.004, w); } } }',   // the dark concrete with a glitter in it that Midtown lays
        '  if (w < 0.03) { float nr = smoothstep(0.03, 0.010, w), busy = 0.52 + 0.55 * vn(P.xz * 0.16 + 3.0); for (int i = 0; i < 2; i++) { float fi = float(i), z = 0.21 - 0.06 * fi; vec2 g = floor(q / z + fi * 0.5), o = fract(q / z + fi * 0.5) - 0.5; float s = h21(g + 3.0 + 40.0 * fi); if (s < busy * (0.62 - 0.22 * fi)) { vec2 d = (o - (vec2(h21(g + 5.0), h21(g + 8.0)) - 0.5) * 0.7) * z; float rr = 0.007 + 0.010 * h21(g + 12.0 + fi), l = length(d * vec2(1.0, 0.8 + 0.5 * s)) + (vn(q * 60.0) - 0.5) * 0.006, k = smoothstep(rr + 0.002 + w * 0.6, rr - w * 0.4, l) * nr; c *= mix(1.0, h21(g + 17.0) > 0.70 ? 1.28 : 0.62, k * 0.85); } } }',   // old chewing gum: most of it black, some still pale
        '  if (w < 0.008) c *= 1.0 + 0.22 * (h21(floor(q / 0.006)) - 0.5) * smoothstep(0.008, 0.003, w);',   // sand in the concrete
        '  if (w < 0.10) { vec2 g = floor(q / 2.3), o = (fract(q / 2.3) - 0.5) * 2.3; float s = h21(g + 13.0); if (s > 0.55) { vec2 d = o - (vec2(h21(g + 15.0), h21(g + 18.0)) - 0.5) * 1.4; float l = length(d * vec2(1.0, 0.7)) + (vn(q * 4.0) - 0.5) * 0.35, k = smoothstep(0.55 * s, 0.10, l) * smoothstep(0.10, 0.05, w); vec3 st = s > 0.93 ? vec3(0.80, 0.62, 0.45) : vec3(0.66, 0.65, 0.64); c *= mix(vec3(1.0), st, k * 0.75); } } }',   // spills, and rust from something that stood here
        'else if (A.w == 3.0) { vec4 t2 = texture(uSA, vec3(P.xz / 2.0, SCAN_meadow)); c = mix(c, t2.rgb * C.rgb / vec3(0.2710, 0.1998, 0.0899), 0.25 + 0.45 * smoothstep(0.45, 0.8, n1)); float a = vn(P.xz * 0.11 + 3.0), b = vn(P.xz * 0.43 + 9.0), d = vn(P.xz * 1.9); c *= 0.60 + 0.42 * a + 0.24 * b + 0.16 * d;',
        '  c = mix(c, vec3(dot(c, vec3(0.4, 0.5, 0.1))) * vec3(1.22, 1.02, 0.52), 0.65 * smoothstep(0.50, 0.85, b * 0.6 + a * 0.3 + d * 0.2)); c = mix(c, c * vec3(0.80, 0.92, 0.78), smoothstep(0.55, 0.75, vn(P.xz * 0.7 + 31.0)) * 0.55);',   // dry patches and clover
        // a park's lawn: bands left by the mower, bare trodden spots, clover in flower and a few fallen leaves
        '  if (cl == 4) { vec2 g = floor(P.xz / 90.0); float m = (h21(g) > 0.5 ? P.x : P.z) + 2.0 * (n1 - 0.5); c *= 1.0 + 0.10 * step(0.35, h21(g + 5.0)) * clamp(sin(m * 2.6) * 2.5, -1.0, 1.0) * smoothstep(1.6, 0.4, w) * smoothstep(0.62, 0.45, n1) * smoothstep(0.0, 14.0, 45.0 - max(abs(P.x - g.x * 90.0 - 45.0), abs(P.z - g.y * 90.0 - 45.0)));',
        '    float wo = worn(P.xz); vec3 so = texture(uSA, vec3(P.xz / 1.3, SCAN_dirt)).rgb; so = mix(vec3(0.150, 0.108, 0.066), so, 0.55); c = mix(c, so, wo * (0.55 + 0.35 * smoothstep(0.35, 0.65, t.a))); nn *= 1.0 - 0.6 * wo;',
        '    if (w < 0.035) { float fade = smoothstep(0.035, 0.012, w); vec2 k = floor(P.xz / 0.16), o = fract(P.xz / 0.16) - 0.5; float s = h21(k + 3.0); vec2 e = o - (vec2(h21(k + 5.0), h21(k + 8.0)) - 0.5) * 0.7; float l = length(e);',
        '      c = mix(c, vec3(0.62, 0.62, 0.52) * (0.7 + 0.6 * h21(floor(o * 24.0))), step(0.955 - 0.16 * smoothstep(0.62, 0.8, vn(P.xz * 0.7 + 31.0)), s) * smoothstep(0.075, 0.045, l) * fade * (1.0 - wo));',
        '      k = floor(P.xz / 0.55); o = fract(P.xz / 0.55) - 0.5; s = h21(k + 23.0); float a2 = s * 91.0; e = o - (vec2(h21(k + 25.0), h21(k + 28.0)) - 0.5) * 0.7; e = vec2(e.x * cos(a2) + e.y * sin(a2), e.y * cos(a2) - e.x * sin(a2)); e.x *= 1.0 + 1.6 * s * s * e.y * 4.0; l = abs(e.y) * 2.2 + e.x * e.x * 12.0 + abs(e.x) * 0.15; c = mix(c, mix(vec3(0.13, 0.070, 0.030), vec3(0.23, 0.155, 0.045), h21(k + 31.0)) * (1.0 - 0.45 * smoothstep(0.006, 0.0, abs(e.y))) * (0.75 + 0.5 * t.a), step(0.80, s) * smoothstep(0.060, 0.048, l) * fade); } } }',
        'else if (A.w == 5.0 && up) {',
        '  float s = h21(floor(P.xz / 130.0) + 4.0); vec2 z = s < 0.25 ? vec2(0.9, 0.9) : s < 0.5 ? vec2(1.5, 0.75) : s < 0.75 ? vec2(0.6, 0.6) : vec2(1.2, 0.4); float row = floor(q.y / z.y), qx = q.x + (s < 0.25 || (s >= 0.5 && s < 0.75) ? 0.0 : fract(row * 0.5) * z.x); vec2 f = vec2(floor(qx / z.x), row); float a = h21(f + 7.0), far = smoothstep(z.y * 0.4, z.y * 1.2, w);',
        '  float j = max(grid(qx, z.x, 0.010, w2.x), grid(q.y, z.y, 0.010, w2.y)); vec2 bn = abs(fract(q / 7.2) - 0.5) * 7.2; float band = mix(step(min(bn.x, bn.y), z.y * 0.5), 0.2, smoothstep(0.8, 2.5, w)) * step(0.35, h21(vec2(s, 3.0)));',
        '  c *= mix(0.84 + 0.30 * a, 1.0, far); if (s >= 0.5 && s < 0.75) c *= mix(mix(0.72, 1.10, mod(f.x + f.y, 2.0)), 0.91, far); c = mix(c, c * vec3(0.55, 0.54, 0.55), band); c *= (1.0 - 0.5 * j) * (0.84 + 0.22 * n2) * (0.90 + 0.18 * n1); gRough = mix(gRough, 0.5, 0.4 * a); }',
        'else if (A.w == 0.0 && up) c *= (0.82 + 0.24 * n2) * (0.88 + 0.22 * n1);',
        // yards, lots and the decks of piers: concrete poured in big slabs, some of it asphalted over; tarred joints, cracks, oil, tyre marks, weeds
        'if (up && (cl == 3 || cl == 9)) { float z = cl == 9 ? 6.1 : 4.57; vec2 sl = P.xz / z + 0.3, f = floor(sl), wx = vec2(length(vec2(dFdx(P.x), dFdy(P.x))), length(vec2(dFdx(P.z), dFdy(P.z)))) + 1e-4; float a = h21(f + 3.0), old = vn(P.xz * 0.06 + 20.0), far = smoothstep(1.0, 3.0, w);',
        '  vec3 con = c * 0.80 * mix(0.74 + 0.42 * a, 0.95, far); con = mix(con, con * vec3(1.06, 1.0, 0.90), step(0.6, h21(f + 9.0)) * 0.7);',
        '  float tar = smoothstep(0.485, 0.515, vn(P.xz * 0.043 + 8.0) + 0.05 * (h21(f + 12.0) - 0.5) + 0.02 * (vn(P.xz * 1.3) - 0.5) - (cl == 9 ? 0.16 : 0.02)); vec3 asp = vec3(0.128, 0.126, 0.122) * (0.72 + 0.35 * n2 + 0.30 * hgt);',
        '  float jo = max(grid(P.x + 0.3 * z, z, 0.030, wx.x), grid(P.z + 0.3 * z, z, 0.030, wx.y)); con *= 1.0 - 0.72 * jo;',
        '  if (w < 0.10) { float nr = smoothstep(0.10, 0.03, w), e = plates(P.xz * 0.55 + 0.30 * vec2(vn(P.xz * 1.7), vn(P.xz * 1.7 + 5.0)) + 0.045 * vec2(vn(P.xz * 9.0), vn(P.xz * 9.0 + 5.0))) / 0.55, cr = (1.0 - smoothstep(0.001, 0.005 + w * 0.8, e)) * smoothstep(0.25, 0.55, vn(P.xz * 1.1 + 9.0)) * step(0.62, h21(f + 21.0)); con *= 1.0 - 0.70 * cr * nr;',
        '    float weed = max(cr, jo) * smoothstep(0.55, 0.75, vn(P.xz * 2.3 + 40.0)) * smoothstep(0.45, 0.7, old); con = mix(con, vec3(0.060, 0.072, 0.026), weed * 0.8 * nr); }',
        '  c = mix(con, asp, tar); gRough = mix(gRough, 0.92, tar);',
        '  { vec2 g = floor(P.xz / 5.3), o = (fract(P.xz / 5.3) - 0.5) * 5.3; float s = h21(g + 31.0); vec2 d = o - (vec2(h21(g + 35.0), h21(g + 38.0)) - 0.5) * 2.6; float l = length(d * vec2(1.0, 0.75)) + (vn(P.xz * 2.6) - 0.5) * 0.7; c *= 1.0 - 0.52 * step(0.45, s) * smoothstep(0.95 * s, 0.10, l) * smoothstep(1.2, 0.4, w); }',   // oil
        '  { vec2 g = floor(P.xz / 19.0); float s = h21(g + 51.0), R1 = 6.0 + 9.0 * h21(g + 55.0); vec2 d = P.xz - (g + 0.5) * 19.0 - vec2(s - 0.5, h21(g + 58.0) - 0.5) * 9.0; float rr = length(d), arc = max(smoothstep(0.13, 0.05, abs(rr - R1 * 0.55)), smoothstep(0.13, 0.05, abs(rr - R1 * 0.55 - 1.55))) * smoothstep(0.1, 0.9, sin(atan(d.y, d.x) + s * 9.0)); c *= 1.0 - 0.45 * arc * step(0.35, s) * smoothstep(0.3, 0.05, w) * (0.5 + vn(P.xz * 5.0)) ; }',   // where somebody turned hard
        '}',
        'if (cl == 2) { if (walk == 1 || walk == 2) { float b = h21(vec2(floor(q.x / 2.1), 5.0)); c = mix(vec3(0.225, 0.220, 0.212), vec3(0.265, 0.232, 0.210), b) * (0.80 + 0.35 * b) * (0.85 + 0.25 * n2) * (up ? 1.0 : 0.78) * (1.0 - 0.6 * grid(q.x, 2.1, 0.014, w2.x)); gRough = 0.68; } else { c *= up ? 0.96 + 0.08 * n2 : 0.80; c *= 1.0 - 0.4 * grid(q.x, 3.048, 0.012, w2.x); if (walk == 3 || h21(floor(P.xz / 37.0) + 81.0) < 0.35) c = up ? c : mix(c, vec3(0.085, 0.075, 0.068), 0.75); } }',   // granite kerbs in the old quarters, steel-faced ones in Midtown
        'if (cl == 18) { c *= 0.75; c = mix(c, vec3(0.045, 0.055, 0.035), smoothstep(-1.2, -2.0, P.y + n2 * 0.5)); }',
        'if (up) gN = normalize(vec3(nn.x * vG.y - nn.y * -vG.z, 1.0, nn.x * vG.z + nn.y * -vG.y)); else gN = normalize(gN + vec3(-gN.z, 0.0, gN.x) * nn.x + vec3(0.0, nn.y, 0.0));',
        'if (A.w == 4.0) { vec2 s = P.xz; float t0 = uTime; vec2 d = vec2(vn(s * 1.7 + t0 * 0.35) - vn(s * 1.7 + 9.0 - t0 * 0.3), vn(s * 1.9 + 21.0 + t0 * 0.33) - vn(s * 1.5 + 4.0 - t0 * 0.28)) * 0.07 * exp(-w * 1.5); gN = normalize(vec3(d.x, 1.0, d.y)); c = C.rgb * 0.7; float Fr = 0.02 + 0.98 * pow(1.0 - max(dot(V, gN), 0.0), 5.0); gRough = 0.6; gEmi = cityMirror(P, reflect(-V, gN), 0.0) * Fr; c *= 1.0 - Fr; }',
        'else if (up) { float turf = uWet > 0.0 && (cl == 4 || cl == 12) ? 1.0 - (cl == 4 ? worn(P.xz) : 0.0) : 0.0; vec3 dryC = c; wetDown(c, gRough, gN, hgt, P, cl == 4 || cl == 12 ? 0.35 * (1.0 - turf) : cl == 11 ? 0.25 : cl == 1 || cl == 2 ? 0.55 : A.w == 5.0 ? 0.45 : 1.0); c = mix(c, dryC * mix(1.0, 0.74, uWet), turf); gRough = mix(gRough, 0.62, turf * uWet);',   // (a lawn keeps the water between its blades: it darkens a little and never mirrors; only its bare spots puddle)
        '#if MIRROR_N > 0', '  if (uWet > 0.02) { float Fr = (0.03 + 0.97 * pow(1.0 - max(dot(V, gN), 0.15), 5.0)) * mix((cl == 0 ? 0.62 : mix(0.42, 0.62, min(uHr.y, 1.0))) * smoothstep(0.75, 0.30, gRough), 1.0, smoothstep(0.28, 0.05, gRough)) * uWet * (1.0 - 0.88 * turf); vec3 rr = reflect(-V, gN); rr.y = max(abs(rr.y), 0.01); rr = normalize(rr); gEmi = cityMirror(P, rr, 1.0 + 5.0 * gRough); { float gr = cl == 5 || cl == 11 || cl == 13 || cl == 16 || cl == 4 ? 0.85 : cl == 6 ? 0.5 : 0.0; if (gr > 0.0) gEmi = mix(gEmi, vec3(0.050, 0.062, 0.032) * uSkyC + gEmi * 0.12, gr * smoothstep(0.42, 0.12, rr.y)); } if (uSpN > 0) { vec4 sc = screensIn(P, rr, gRough, mirrorFar); gEmi = mix(gEmi, sc.rgb / max(sc.a, 0.001) * (1.0 + 1.5 * smoothstep(0.08, 0.28, gRough)), sc.a); } gEmi *= Fr; c *= 1.0 - Fr; gOwn = 1.0 - gWet; }', '#endif', '}',   // (0.15: waves and grains hide each other, so nothing out here is a perfect mirror at a flat angle: without it puddles by day look like snow. gOwn: and the sky that three.js mirrors by itself goes, or it would be there twice. gr: a park's paths and courts have trees round them, which the picture of the houses' heights doesn't know)
        'if (!up && cl == 2 && uCity.w > 0.5) gEmi += c * uSunC * 0.22 * citySun(P + vec3(gN.x, 0.1, gN.z) * vec3(0.8, 1.0, 0.8), vec3(0.0));',   // the sunlit road lights the kerb's shaded face
        'diffuseColor.rgb = c;'].join('\n'), { side: T.DoubleSide });
    // ---- paint, manhole covers, patches
    G.markMat = build('marks', 'attribute vec4 aP; attribute vec4 aK; attribute vec2 aL; varying vec2 vL; flat varying vec4 vK; flat varying float vLen;',
      'vec3 transformed = vec3(aP.x / 64.0, 0.012 + aL.y / 64.0, aP.y / 64.0); vL = aP.zw / 64.0; vK = aK; vLen = aL.x / 64.0;', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);', 'varying vec2 vL; flat varying vec4 vK; flat varying float vLen;',
      [
        'float a = 0.0, l = vL.x, x = vL.y, hw = vK.y / 64.0, L = vLen; int k = int(vK.x + 0.5); vec2 w = vec2(length(vec2(dFdx(l), dFdy(l))), length(vec2(dFdx(x), dFdy(x)))) + 1e-4; vec3 c = vec3(0.70, 0.70, 0.67); gN = vec3(0.0, 1.0, 0.0); gRough = 0.6;',
        'vec4 s = texture(uSA, vec3(P.xz / 4.0, SCAN_patchy)); float wear = 0.55 * smoothstep(0.30, 0.62, vn(P.xz * 1.7) * 0.5 + vn(P.xz * 6.0) * 0.25 + s.a * 0.35 + (vK.w / 255.0 - 0.5) * 0.25);',
        'if (k == 0) a = cov(x, -hw, hw, w.y); else if (k == 1) a = cov(x, -hw, hw, w.y) * mix(cov(mod(l + vK.z / 20.0, 12.2), 0.0, 3.05, w.x), 0.25, smoothstep(3.0, 9.0, w.x));',
        'else if (k == 2) { a = cov(abs(x), 0.06, 0.18, w.y); c = vec3(0.62, 0.36, 0.035); }',
        'else if (k == 4) { a = mix(cov(abs(fract(l / 1.25) - 0.5) * 1.25, -1.0, 0.305, w.x), 0.49, smoothstep(0.6, 1.5, w.x)); wear *= 1.25; }',
        'else if (k == 14) a = max(cov(x, -hw, -hw + 0.3, w.y), cov(x, hw - 0.3, hw, w.y));',
        'else if (k == 5) a = cov(x, -hw, hw, w.y);',
        'else if (k >= 8 && k <= 10) { float y = l, m = k == 8 ? x : (k == 9 ? -x : x); if (k == 8) { a = cov(m, -0.07, 0.07, w.y) * cov(y, 0.0, L - 0.9, w.x); float h = (L - y) * 0.42; a = max(a, cov(abs(m), -1.0, h, w.y) * cov(y, L - 0.95, L, w.x)); } else { a = cov(m, -0.07, 0.07, w.y) * cov(y, 0.0, L - 1.1, w.x); a = max(a, cov(y, L - 1.24, L - 1.1, w.x) * cov(m, -0.07, 0.28, w.y)); float h = (0.80 - m) * 0.62; a = max(a, cov(abs(y - (L - 1.17)), -1.0, h, w.x) * cov(m, 0.22, 0.80, w.y)); } }',
        'else if (k == 16 || k == 18) { vec2 d = vec2(l - L * 0.5, x); float r = length(d), Rr = min(hw, L * 0.5); a = cov(r, -1.0, Rr, max(w.x, w.y)); float p = k == 16 ? grid(d.x, 0.075, 0.03, w.x) * grid(d.y, 0.075, 0.03, w.y) : 0.5 + 0.5 * sin(r * 90.0) * smoothstep(0.03, 0.01, w.x); c = vec3(0.075, 0.070, 0.064) * (0.75 + 0.6 * p) * (0.8 + 0.4 * vn(P.xz * 3.0)); c = mix(c, vec3(0.02), cov(abs(r - Rr + 0.035), -1.0, 0.012, w.x)); gRough = 0.42; gMetal = 0.55; wear = 0.0; }',
        'else if (k == 17) { a = 0.30 * smoothstep(1.0, 0.25, abs(x) / hw) * smoothstep(0.0, 5.0, l) * smoothstep(L, L - 5.0, l); c = vec3(0.028, 0.028, 0.030); gRough = 0.55; wear = 0.0; }',
        'else if (k == 19) { a = 0.9; c = vec3(0.040, 0.040, 0.041) * (0.8 + 0.4 * s.r / 0.0441) ; float e = min(min(l, L - l), hw - abs(x)); c = mix(vec3(0.012), c, smoothstep(0.02, 0.06, e + (s.a - 0.5) * 0.05)); wear = 0.0; gRough = 0.8; }',
        'a *= 1.0 - wear; if (a < 0.004) discard; float kk = 0.0; vec3 cc = c * (k < 16 ? 0.72 + 0.35 * vn(P.xz * 0.9) : 1.0); wetDown(cc, gRough, gN, 0.6, P, 0.4); diffuseColor = vec4(cc, a);'].join('\n'),
      { transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    // ---- roofs, each in its own colour (from the aerial photo, tools/city/roofcol.py): felt, silver or white paint, tiles or a deck, gravel, planted; and the undersides of overhangs
    // (the look itself, for the hand-made houses' roofs too: landmarks.js. c: as the tile has it, the root of twice the albedo; k: what it is covered with; at: the place)
    G.ROOF = ['vec3 roofTop(vec3 c, int k, vec2 at, bool up, out float rough, out float hgt) {',
      'float r1 = fract(dot(c, vec3(17.3, 31.7, 47.1))); c *= c * 0.5; vec2 q = at * mat2(0.94, 0.34, -0.34, 0.94) + r1 * 50.0; float w = length(fwidth(q)) + 1e-4;',
      'vec4 t = texture(uSA, vec3(q / 2.2, SCAN_tar)); vec3 rel = t.rgb / vec3(0.0478, 0.0422, 0.0349); float n1 = vn(q * 0.17), n2 = vn(q * 0.8 + 3.0), n3 = vn(q * 0.23 + 11.0);',
      'c *= mix(vec3(1.0), rel, !up ? 0.2 : k == 1 ? 0.35 : k == 3 ? 0.9 : 0.6) * (0.84 + 0.18 * n1 + 0.12 * n2);',
      'if (up && k < 2) c *= 1.0 - (k == 1 ? 0.14 : 0.24) * grid(q.x, 0.95, 0.03, w);',                                      // laps of the felt
      'if (up && k == 0) { c = mix(c, c * 0.70, smoothstep(0.52, 0.85, n3) * 0.6); c = mix(c, vec3(0.040, 0.038, 0.036), step(0.86, vn(floor(q / vec2(0.95, 3.1)) * 3.7)) * 0.7 * smoothstep(0.8, 0.2, w)); }',   // where it was mended
      'if (up && k == 1) c = mix(c, c * vec3(0.66, 0.63, 0.58), smoothstep(0.50, 0.88, n3) * 0.7 + 0.35 * smoothstep(0.62, 0.95, n2));',   // puddles dry on it
      'if (up && k == 2) c *= (1.0 - 0.40 * max(grid(q.x, 0.61, 0.012, w), grid(q.y, 0.61, 0.012, w))) * (0.90 + 0.2 * vn(floor(q / 0.61) * 5.3));',
      'if (up && k == 4) c = mix(c * vec3(0.75, 0.85, 0.55), c * vec3(1.35, 1.25, 1.0), smoothstep(0.35, 0.75, 0.6 * n2 + 0.4 * vn(q * 3.1)));',
      'rough = k == 1 ? 0.55 : k == 0 && t.a > 0.6 ? 0.75 : 0.92; hgt = t.a; return c; }'].join('\n');
    G.roofMat = build('roofs', 'attribute vec4 aP; attribute vec4 aK; flat varying vec4 vK;', 'vec3 transformed = vec3(aP.x / 64.0, aP.y / 32.0, aP.z / 64.0); if ((int(aK.w + 0.5) & 2) != 0) transformed.xz *= 2.0; vK = aK;', 'vec3 objectNormal = vec3(0.0, (int(aK.w + 0.5) & 1) != 0 ? 1.0 : -1.0, 0.0);', 'flat varying vec4 vK;\n' + G.ROOF,
      [
        'int fk = int(vK.w + 0.5); bool up = (fk & 1) != 0; float hg; gN = vec3(0.0, up ? 1.0 : -1.0, 0.0); vec3 c = roofTop(vK.rgb / 255.0, fk >> 2, P.xz, up, gRough, hg);',
        'if (up) wetDown(c, gRough, gN, hg, P, 0.6); else gOcc = 0.55; diffuseColor.rgb = c;'].join('\n'), { side: T.DoubleSide });
    G.roofMat.shadowSide = T.DoubleSide;
    var dep = function (vh, vb) { var d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); d.customProgramCacheKey = function () { return 'gb-dep' + vh; }; d.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vh).replace('#include <begin_vertex>', vb); }; return d; };
    G.roofDepth = dep('attribute vec4 aP;', 'vec3 transformed = vec3(aP.x / 64.0, aP.y / 32.0, aP.z / 64.0);');
  };
  function geo(d, box) { var g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(d.i, 1)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3)); return g; }
  function mesh(g, m, name) { var o = new T.Mesh(g, m); o.matrixAutoUpdate = false; o.receiveShadow = true; o.castShadow = false; o.name = name; return o; }
  // (three wants an attribute called position; none of these shaders reads it, so a stand-in of the right length is shared)
  var STAND = null; function stand(g, n) { if (!STAND || STAND.count < n) STAND = new T.BufferAttribute(new Uint8Array(Math.max(n, 65536) * 4), 4); g.setAttribute('position', STAND); }
  G.ground = function (d, box) { var g = geo(d, box), i = new T.InterleavedBuffer(new Int16Array(d.v), 6), b = new T.InterleavedBuffer(new Int8Array(d.v), 12); g.setAttribute('aP', new T.InterleavedBufferAttribute(i, 4, 0)); g.setAttribute('aN', new T.InterleavedBufferAttribute(b, 3, 8, true)); stand(g, d.n); return mesh(g, G.mat, 'ground'); };
  G.marks = function (d, box) { var g = geo(d, box), i = new T.InterleavedBuffer(new Int16Array(d.v), 8), b = new T.InterleavedBuffer(new Uint8Array(d.v), 16); g.setAttribute('aP', new T.InterleavedBufferAttribute(i, 4, 0)); g.setAttribute('aK', new T.InterleavedBufferAttribute(b, 4, 8)); g.setAttribute('aL', new T.InterleavedBufferAttribute(i, 2, 6)); stand(g, d.n); var m = mesh(g, G.markMat, 'marks'); m.renderOrder = 1; return m; };
  G.roofs = function (d, box) { var g = geo(d, box), i = new T.InterleavedBuffer(new Int16Array(d.v), 6), b = new T.InterleavedBuffer(new Uint8Array(d.v), 12); g.setAttribute('aP', new T.InterleavedBufferAttribute(i, 4, 0)); g.setAttribute('aK', new T.InterleavedBufferAttribute(b, 4, 8)); stand(g, d.n); var m = mesh(g, G.roofMat, 'roofs'); return m; };   // (the walls under them cast their shadow)
})();
