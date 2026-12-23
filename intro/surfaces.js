/*
 * The intro film's surfaces (see intro/ in README.md): what stone, slate, glass, grass, bark and leaves look like.
 *
 * Nothing here is a photograph or a downloaded texture. Each surface is a small program that runs once on the
 * graphics card when the film loads and paints three pictures of one square of the surface: its colour, its
 * bumps (as a normal map) and a third with how rough it is, how much it behaves like metal and how dark its
 * cracks are. The square repeats without a seam. Leaves are drawn on a 2-D canvas instead, since they need
 * cut-out edges.
 *
 * ASSurf.init(renderer, quality) bakes everything; ASSurf.material(key) gives the material for one of the kit's
 * buckets ("lime", "slate", "glass" ...). All of them share ASSurf.U, the film's own uniforms (time, sun, haze),
 * and the same additions to three's standard material: haze that thickens near the ground and glows towards the
 * sun, weathering on walls, lamps behind windows, wind and light coming through leaves.
 *
 * Colours: pictures are stored with a gamma of 2 (the square root of the real value) so an 8-bit picture keeps its
 * dark tones, and the material squares them again. three's own colour management is off on this site's build
 * (see lib/three/README.md), so colours written here are already linear light.
 */
(function () {
  'use strict';
  var THREE, R, Q, S = {}, texSize = 1024, blank = null;
  var U = S.U = {
    uTime: { value: 0 }, uNoise: { value: null },
    uSunDir: { value: null }, uSunCol: { value: null },
    uFog: { value: null },          // x density at the base height, y how fast it thins with height, z the base height, w how far the sun reaches into it
    uFogCol: { value: null }, uFogSun: { value: null },
    uGround: { value: 0 }, uWind: { value: 1 }, uLit: { value: null }, uWet: { value: 0 },
    // the running tiger's own small shadow (creatures.js draws it each frame; the sets' big shadow map is drawn once a shot)
    uCrSh: { value: null }, uCrMat: { value: null }, uCrOn: { value: 0 },
    // the closing shot's pool of light: how far it has moved from the logo, and a second pool (x, y, z, how wide) under the phoenix
    uPool: { value: null }, uPool2: { value: null }
  };

  /* ---------- the painting programs ---------- */
  var HEAD = [
    'varying vec2 vUv; uniform float uOut; uniform float uPx; uniform float SIZE;',
    'struct Surf { float h; vec3 col; float rough; float metal; float ao; };',
    'uint ih(uvec2 v){ v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; return v.x ^ v.y; }',
    'float h21(vec2 p){ return float(ih(uvec2(ivec2(floor(p)) + 65536)) >> 8) / 16777216.0; }',
    'float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  float a = h21(mod(i, per)), b = h21(mod(i + vec2(1, 0), per)), c = h21(mod(i + vec2(0, 1), per)), d = h21(mod(i + vec2(1, 1), per));',
    '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }',
    'float fbm(vec2 p, vec2 per){ float s = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < 5; i++){ s += a * vn(p, per); n += a; p = p * 2.0 + 19.0; per *= 2.0; a *= 0.5; } return s / n; }',
    'float fbm3(vec2 p, vec2 per){ float s = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < 3; i++){ s += a * vn(p, per); n += a; p = p * 2.0 + 19.0; per *= 2.0; a *= 0.5; } return s / n; }',
    'float ridge(vec2 p, vec2 per){ float s = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < 4; i++){ s += a * (1.0 - abs(vn(p, per) * 2.0 - 1.0)); n += a; p = p * 2.0 + 7.0; per *= 2.0; a *= 0.5; } return s / n; }',
    'vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }',
    // Stones laid in courses: `rows` courses and about `cols` stones to a course across the square; jx and jy say how
    // uneven the stones' lengths and the courses' heights are. Gives where you are inside the stone (xy, 0 to 1), a
    // number of its own for each stone (z), how far it is to the stone's edge (ed, in squares) and the stone's size.
    'vec3 blocks(vec2 uv, float rows, float cols, float jx, float jy, out vec2 ed, out vec2 sz){',
    '  float y = uv.y * rows, r = floor(y);',
    '  float b0 = r + (h21(vec2(mod(r, rows), 7.0)) - 0.5) * jy, b1 = r + 1.0 + (h21(vec2(mod(r + 1.0, rows), 7.0)) - 0.5) * jy;',
    '  if (y < b0) { r -= 1.0; b1 = b0; b0 = r + (h21(vec2(mod(r, rows), 7.0)) - 0.5) * jy; }',
    '  else if (y >= b1) { r += 1.0; b0 = b1; b1 = r + 1.0 + (h21(vec2(mod(r + 1.0, rows), 7.0)) - 0.5) * jy; }',
    '  float rr = mod(r, rows), off = h21(vec2(rr, 13.0)) * cols;',
    '  float x = uv.x * cols + off, c = floor(x);',
    '  float a0 = c + (h21(vec2(mod(c, cols), rr * 17.0 + 3.0)) - 0.5) * jx, a1 = c + 1.0 + (h21(vec2(mod(c + 1.0, cols), rr * 17.0 + 3.0)) - 0.5) * jx;',
    '  if (x < a0) { c -= 1.0; a1 = a0; a0 = c + (h21(vec2(mod(c, cols), rr * 17.0 + 3.0)) - 0.5) * jx; }',
    '  else if (x >= a1) { c += 1.0; a0 = a1; a1 = c + 1.0 + (h21(vec2(mod(c + 1.0, cols), rr * 17.0 + 3.0)) - 0.5) * jx; }',
    '  ed = vec2(min(x - a0, a1 - x) / cols, min(y - b0, b1 - y) / rows); sz = vec2((a1 - a0) / cols, (b1 - b0) / rows);',
    '  return vec3((x - a0) / (a1 - a0), (y - b0) / (b1 - b0), h21(vec2(mod(c, cols), rr) + 101.0));',
    '}'
  ].join('\n');
  var TAIL = [
    'void main(){',
    '  Surf s = surf(vUv);',
    '  if (uOut < 0.5) { float d = (h21(vUv * 4096.0 + 3.0) - 0.5) / 255.0; gl_FragColor = vec4(sqrt(clamp(s.col, 0.0, 1.0)) + d, 1.0); }',
    '  else if (uOut < 1.5) {',
    '    float e = uPx; float hx = surf(vUv + vec2(e, 0.0)).h - surf(vUv - vec2(e, 0.0)).h, hy = surf(vUv + vec2(0.0, e)).h - surf(vUv - vec2(0.0, e)).h;',
    '    vec3 n = normalize(vec3(-hx, -hy, 2.0 * e * SIZE)); gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }',
    '  else gl_FragColor = vec4(s.ao, s.rough, s.metal, 1.0);',
    '}'
  ].join('\n');

  // one entry per surface: the kit's tile size comes from ASKit.SIZES[key]
  var SURF = {
    // Indiana limestone in even courses, the grey-buff stone of the Chicago quadrangles: fine grain, faint tooling,
    // thin joints, each stone a shade of its own
    lime: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 8.0, 3.0, 0.62, 0.0, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 64.0, vec2(64.0)) - 0.5) * 0.006;',
      '  float m = smoothstep(0.0035, 0.0085, jd), grain = fbm(uv * 110.0, vec2(110.0)), mott = fbm(uv * 9.0 + b.z * 37.0, vec2(9.0));',
      '  float fx = floor(b.z * 3.0) * 60.0 + 180.0, tool = sin(6.2832 * (uv.x * fx + uv.y * (fx * 0.5 + 60.0)));',
      '  float pit = smoothstep(0.80, 0.9, vn(uv * 300.0, vec2(300.0)));',
      '  s.h = m * (0.0045 + (b.z - 0.5) * 0.0022 + grain * 0.0016 + tool * 0.00022 - pit * 0.0012 + mott * 0.0012);',
      '  vec3 c = mix(lin(vec3(0.60, 0.575, 0.52)), lin(vec3(0.71, 0.685, 0.61)), b.z);',
      '  c = mix(c, lin(vec3(0.54, 0.535, 0.515)), smoothstep(0.55, 0.9, h21(vec2(b.z * 91.0, 5.0))) * 0.7);',
      '  c *= (0.83 + 0.34 * mott) * (0.93 + 0.14 * grain) * (1.0 - pit * 0.22);',
      '  c *= mix(0.84, 1.0, smoothstep(0.0, 0.05, jd));',
      '  float soot = smoothstep(0.52, 0.8, fbm(uv * vec2(5.0, 3.0) + 7.0, vec2(5.0, 3.0))); c *= 1.0 - soot * 0.2;',
      '  s.col = mix(lin(vec3(0.60, 0.59, 0.55)) * (0.85 + 0.3 * grain), c, m);',
      '  s.rough = mix(0.96, 0.9 - 0.1 * grain, m); s.metal = 0.0; s.ao = mix(0.5, 1.0, smoothstep(0.0, 0.014, jd)); return s; }'
    ],
    // dressed stone for window tracery, copings and steps: big smooth blocks, hairline joints
    trim: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 3.0, 1.6, 0.5, 0.0, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE; float m = smoothstep(0.0015, 0.004, jd), grain = fbm(uv * 90.0, vec2(90.0)), mott = fbm(uv * 6.0 + b.z * 11.0, vec2(6.0));',
      '  float pit = smoothstep(0.82, 0.92, vn(uv * 220.0, vec2(220.0)));',
      '  s.h = m * (0.002 + grain * 0.0009 - pit * 0.0008 + mott * 0.0008);',
      '  vec3 c = mix(lin(vec3(0.66, 0.635, 0.57)), lin(vec3(0.74, 0.715, 0.645)), b.z) * (0.86 + 0.28 * mott) * (0.95 + 0.1 * grain) * (1.0 - pit * 0.16);',
      '  float soot = smoothstep(0.5, 0.85, fbm(uv * 4.0 + 3.0, vec2(4.0))); c *= 1.0 - soot * 0.16;',
      '  s.col = mix(c * 0.72, c, m); s.rough = 0.86 - 0.08 * grain; s.metal = 0.0; s.ao = mix(0.6, 1.0, smoothstep(0.0, 0.008, jd)); return s; }'
    ],
    // the warm, uneven sandstone of Nassau Hall: honey, tan and rust stones, rough faces, wide light joints
    sand: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 10.0, 5.0, 0.82, 0.62, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 40.0, vec2(40.0)) - 0.5) * 0.02;',
      '  float m = smoothstep(0.004, 0.016, jd), grain = fbm(uv * 80.0, vec2(80.0)), face = fbm(uv * 14.0 + b.z * 23.0, vec2(14.0)), k = h21(vec2(b.z * 77.0, 3.0));',
      '  float lay = fbm(uv * vec2(6.0, 70.0) + b.z * 5.0, vec2(6.0, 70.0));',
      '  s.h = m * (0.008 + (b.z - 0.5) * 0.008 + face * 0.009 + grain * 0.002 + lay * 0.002);',
      '  vec3 c = lin(vec3(0.69, 0.56, 0.37));',
      '  c = mix(c, lin(vec3(0.62, 0.50, 0.35)), step(0.28, k)); c = mix(c, lin(vec3(0.57, 0.41, 0.28)), step(0.52, k));',
      '  c = mix(c, lin(vec3(0.50, 0.435, 0.36)), step(0.70, k)); c = mix(c, lin(vec3(0.73, 0.64, 0.47)), step(0.84, k)); c = mix(c, lin(vec3(0.46, 0.33, 0.27)), step(0.95, k));',
      '  c *= (0.78 + 0.42 * face) * (0.9 + 0.2 * grain) * (0.94 + 0.12 * lay);',
      '  s.col = mix(lin(vec3(0.66, 0.62, 0.54)) * (0.8 + 0.3 * grain), c, m);',
      '  s.rough = mix(0.97, 0.93, m); s.metal = 0.0; s.ao = mix(0.6, 1.0, smoothstep(0.0, 0.02, jd)) * (0.85 + 0.15 * face); return s; }'
    ],
    // the grey, brown and blue-grey rubble of Princeton\'s Gothic dormitories: flat stones in thin uneven courses
    schist: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 13.0, 4.0, 0.85, 0.7, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 40.0, vec2(40.0)) - 0.5) * 0.014;',
      '  float m = smoothstep(0.004, 0.013, jd), grain = fbm(uv * 90.0, vec2(90.0)), k = h21(vec2(b.z * 53.0, 9.0));',
      '  float lay = fbm(uv * vec2(7.0, 90.0) + b.z * 9.0, vec2(7.0, 90.0)), face = fbm(uv * 12.0 + b.z * 13.0, vec2(12.0));',
      '  s.h = m * (0.007 + (b.z - 0.5) * 0.009 + lay * 0.005 + face * 0.006 + grain * 0.0015);',
      '  vec3 c = lin(vec3(0.47, 0.47, 0.47));',
      '  c = mix(c, lin(vec3(0.54, 0.51, 0.46)), step(0.25, k)); c = mix(c, lin(vec3(0.40, 0.44, 0.48)), step(0.47, k));',
      '  c = mix(c, lin(vec3(0.50, 0.41, 0.33)), step(0.66, k)); c = mix(c, lin(vec3(0.36, 0.36, 0.38)), step(0.80, k)); c = mix(c, lin(vec3(0.57, 0.42, 0.30)), step(0.93, k));',
      '  c *= (0.8 + 0.4 * face) * (0.9 + 0.2 * lay) * (0.93 + 0.14 * grain);',
      '  s.col = mix(lin(vec3(0.57, 0.56, 0.52)) * (0.8 + 0.3 * grain), c, m);',
      '  s.rough = mix(0.97, 0.88 - 0.1 * lay, m); s.metal = 0.0; s.ao = mix(0.55, 1.0, smoothstep(0.0, 0.018, jd)) * (0.85 + 0.15 * face); return s; }'
    ],
    // roofing slate: grey, green-grey and plum, each one a little tipped, lichen here and there
    slate: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 12.0, 8.0, 0.16, 0.0, ed, sz);',
      '  float gap = smoothstep(0.0012, 0.0035, ed.x * SIZE), k = h21(vec2(b.z * 61.0, 2.0)), cleft = fbm(uv * vec2(50.0, 24.0) + b.z * 3.0, vec2(50.0, 24.0));',
      '  float butt = smoothstep(0.0, 0.035, b.y);',
      '  s.h = gap * (0.0075 * (1.0 - b.y) + (b.z - 0.5) * 0.003 + cleft * 0.0018) + 0.0 * butt;',
      '  vec3 c = lin(vec3(0.33, 0.35, 0.38)); c = mix(c, lin(vec3(0.34, 0.385, 0.36)), step(0.4, k)); c = mix(c, lin(vec3(0.385, 0.34, 0.39)), step(0.72, k)); c = mix(c, lin(vec3(0.27, 0.28, 0.31)), step(0.9, k));',
      '  c *= (0.82 + 0.36 * h21(vec2(b.z * 19.0, 4.0))) * (0.9 + 0.2 * cleft);',
      '  c *= mix(0.6, 1.0, smoothstep(0.0, 0.2, b.y)) * mix(0.72, 1.0, gap);',
      '  float lich = smoothstep(0.66, 0.78, fbm(uv * 26.0, vec2(26.0))) * smoothstep(0.45, 0.7, fbm(uv * 3.0 + 5.0, vec2(3.0)));',
      '  c = mix(c, lin(vec3(0.62, 0.62, 0.47)), lich * 0.55);',
      '  s.col = c; s.rough = mix(0.5, 0.74, cleft) + lich * 0.2; s.metal = 0.0; s.ao = mix(0.55, 1.0, smoothstep(0.0, 0.12, b.y)) * mix(0.6, 1.0, gap); return s; }'
    ],
    // red clay tiles, the roofs of the Chicago quadrangles: terracotta, orange and fired brown, moss in the laps
    tile: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 10.0, 9.0, 0.1, 0.0, ed, sz);',
      '  float gap = smoothstep(0.0015, 0.004, ed.x * SIZE), k = h21(vec2(b.z * 43.0, 6.0)), gr = fbm(uv * 70.0, vec2(70.0));',
      '  s.h = gap * (0.011 * (1.0 - b.y) + 0.004 * sin(3.1416 * b.x) + (b.z - 0.5) * 0.004 + gr * 0.0012);',
      '  vec3 c = lin(vec3(0.57, 0.31, 0.22)); c = mix(c, lin(vec3(0.62, 0.37, 0.25)), step(0.35, k)); c = mix(c, lin(vec3(0.52, 0.27, 0.19)), step(0.6, k)); c = mix(c, lin(vec3(0.40, 0.23, 0.19)), step(0.82, k)); c = mix(c, lin(vec3(0.60, 0.42, 0.30)), step(0.94, k));',
      '  c *= (0.84 + 0.3 * h21(vec2(b.z * 29.0, 8.0))) * (0.9 + 0.2 * gr) * mix(0.55, 1.0, smoothstep(0.0, 0.22, b.y)) * mix(0.7, 1.0, gap);',
      '  float moss = smoothstep(0.6, 0.76, fbm(uv * 18.0, vec2(18.0))) * smoothstep(0.5, 0.75, fbm(uv * 2.0 + 9.0, vec2(2.0))) * (1.0 - smoothstep(0.1, 0.5, b.y));',
      '  c = mix(c, lin(vec3(0.22, 0.26, 0.13)), moss * 0.7);',
      '  s.col = c; s.rough = 0.88; s.metal = 0.0; s.ao = mix(0.5, 1.0, smoothstep(0.0, 0.14, b.y)) * mix(0.6, 1.0, gap); return s; }'
    ],
    // sheet lead with rolled seams (tinted green where it stands for weathered copper)
    lead: [
      'Surf surf(vec2 uv){ Surf s; float x = fract(uv.x * 3.0), d = abs(x - 0.5); float roll = sqrt(max(0.0, 1.0 - pow(d / 0.03, 2.0)));',
      '  float lap = smoothstep(0.0, 0.012, abs(fract(uv.y + 0.5) - 0.5)); float n = fbm(uv * 14.0, vec2(14.0)), st = fbm(uv * vec2(30.0, 3.0), vec2(30.0, 3.0));',
      '  s.h = roll * 0.016 + n * 0.0012 + lap * 0.002;',
      '  vec3 c = lin(vec3(0.44, 0.46, 0.49)) * (0.78 + 0.4 * n); c = mix(c, lin(vec3(0.66, 0.68, 0.69)), smoothstep(0.55, 0.8, st) * 0.45); c *= mix(0.7, 1.0, lap);',
      '  s.col = c; s.rough = 0.5 + 0.3 * n; s.metal = 0.55; s.ao = mix(1.0, 0.7, smoothstep(0.03, 0.045, d) * (1.0 - smoothstep(0.045, 0.08, d))); return s; }'
    ],
    // leaded glass: diamond panes in lead cames, every pane tipped a hair so each catches the sky differently
    glass: [
      'Surf surf(vec2 uv){ Surf s; float n = 7.0; vec2 p = vec2(uv.x * 1.0 + uv.y * 0.62, uv.x * 1.0 - uv.y * 0.62) * n; p = vec2(uv.x + uv.y, uv.x - uv.y) * n;',
      '  vec2 c = floor(p), f = fract(p); float d = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * SIZE / n * 0.707;',
      '  vec2 id = mod(c, n); float k = h21(id + 3.0), k2 = h21(id + 71.0), k3 = h21(id + 143.0);',
      '  float came = 1.0 - smoothstep(0.003, 0.0048, d);',
      '  vec2 q = (f - 0.5) * SIZE / n; float wav = fbm3(uv * 30.0, vec2(30.0));',
      '  s.h = mix(dot(q, (vec2(k, k2) - 0.5) * 0.085) + wav * 0.0005, 0.004 * sqrt(max(0.0, 1.0 - pow(d / 0.0048, 2.0))) + 0.002, came);',
      '  vec3 g = mix(vec3(0.085, 0.10, 0.11), vec3(0.11, 0.115, 0.095), k3); g = mix(g, vec3(0.13, 0.11, 0.075), step(0.9, k3)); g *= 0.75 + 0.5 * k;',
      '  s.col = mix(g, vec3(0.055, 0.055, 0.06), came); s.rough = mix(0.05 + 0.16 * k2 * k2, 0.75, came); s.metal = mix(0.72, 0.0, came); s.ao = mix(1.0, 0.75, smoothstep(0.012, 0.004, d)); return s; }'
    ],
    // plain old window glass: slightly wavy, so reflections swim
    pane: [
      'Surf surf(vec2 uv){ Surf s; float w = fbm3(uv * 7.0, vec2(7.0)), w2 = fbm3(uv * vec2(3.0, 16.0) + 4.0, vec2(3.0, 16.0));',
      '  s.h = w * 0.0022 + w2 * 0.0012; s.col = vec3(0.075, 0.09, 0.10) * (0.85 + 0.3 * w2); s.rough = 0.045 + 0.07 * fbm3(uv * 5.0 + 2.0, vec2(5.0)); s.metal = 0.72; s.ao = 1.0; return s; }'
    ],
    // oak boards for doors
    wood: [
      'Surf surf(vec2 uv){ Surf s; float x = uv.x * 8.0, pl = floor(x), f = fract(x), k = h21(vec2(pl, 5.0));',
      '  float groove = smoothstep(0.0, 0.05, min(f, 1.0 - f)); float gr = fbm(vec2(uv.x * 120.0, uv.y * 5.0 + k * 9.0), vec2(120.0, 5.0)), r2 = ridge(vec2(uv.x * 46.0 + k * 3.0, uv.y * 2.0), vec2(46.0, 2.0));',
      '  s.h = groove * 0.004 + gr * 0.0011 + r2 * 0.0007;',
      '  vec3 c = mix(lin(vec3(0.33, 0.215, 0.13)), lin(vec3(0.42, 0.29, 0.17)), k) * (0.72 + 0.5 * gr) * (0.85 + 0.25 * r2) * mix(0.5, 1.0, groove);',
      '  s.col = c; s.rough = 0.55 + 0.25 * gr; s.metal = 0.0; s.ao = mix(0.5, 1.0, groove); return s; }'
    ],
    // white-painted wood: the cupola, sashes and cornices
    paint: [
      'Surf surf(vec2 uv){ Surf s; float gr = fbm(vec2(uv.x * 9.0, uv.y * 90.0), vec2(9.0, 90.0)), d = fbm(uv * 5.0, vec2(5.0)), st = fbm(uv * vec2(24.0, 2.0) + 3.0, vec2(24.0, 2.0));',
      '  s.h = gr * 0.0006 + d * 0.0005; vec3 c = lin(vec3(0.87, 0.85, 0.79)) * (0.9 + 0.14 * d); c *= 1.0 - smoothstep(0.55, 0.85, st) * 0.16;',
      '  s.col = c; s.rough = 0.48 + 0.2 * d; s.metal = 0.0; s.ao = 1.0; return s; }'
    ],
    // black-painted iron
    iron: [
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 40.0, vec2(40.0)), r = smoothstep(0.7, 0.86, fbm(uv * 12.0 + 5.0, vec2(12.0)));',
      '  s.h = n * 0.0008 + r * 0.0006; s.col = mix(vec3(0.012, 0.012, 0.014) * (0.7 + 0.6 * n), lin(vec3(0.33, 0.17, 0.09)), r * 0.5); s.rough = 0.42 + 0.3 * n + r * 0.3; s.metal = 0.0; s.ao = 1.0; return s; }'
    ],
    // statue bronze, brown going green in the hollows
    bronze: [
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 9.0, vec2(9.0)), f = fbm(uv * 60.0, vec2(60.0)), p = smoothstep(0.48, 0.72, fbm(uv * 5.0 + 9.0, vec2(5.0)));',
      '  s.h = f * 0.0012 + n * 0.001; vec3 c = mix(lin(vec3(0.34, 0.235, 0.13)), lin(vec3(0.20, 0.145, 0.09)), n); c = mix(c, lin(vec3(0.30, 0.44, 0.38)), p * 0.6);',
      '  s.col = c; s.rough = mix(0.36, 0.7, p) + 0.12 * f; s.metal = mix(0.95, 0.35, p); s.ao = 1.0; return s; }'
    ],
    gold: [
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 30.0, vec2(30.0)); s.h = n * 0.0005; s.col = vec3(1.0, 0.72, 0.27) * (0.85 + 0.2 * n); s.rough = 0.24 + 0.2 * n; s.metal = 1.0; s.ao = 1.0; return s; }'
    ],
    // a mown lawn seen from standing height: greens in patches, blades as fine strokes, the odd dry fleck
    lawn: [
      'Surf surf(vec2 uv){ Surf s; float big = fbm(uv * 4.0, vec2(4.0)), mid = fbm(uv * 22.0 + 4.0, vec2(22.0));',
      '  float bl = fbm(vec2(uv.x * 260.0 + uv.y * 120.0, uv.y * 110.0), vec2(380.0, 110.0)), bl2 = fbm(vec2(uv.x * 150.0 - uv.y * 90.0, uv.y * 280.0 + 5.0), vec2(240.0, 280.0)), sp = vn(uv * 512.0, vec2(512.0));',
      '  float blade = bl * 0.55 + bl2 * 0.45;',
      '  s.h = blade * 0.014 + mid * 0.006 + sp * 0.003;',
      '  vec3 c = mix(lin(vec3(0.17, 0.27, 0.085)), lin(vec3(0.30, 0.42, 0.13)), smoothstep(0.25, 0.75, blade));',
      '  c = mix(c, lin(vec3(0.43, 0.50, 0.20)), smoothstep(0.66, 0.9, blade) * 0.6);',
      '  c *= 0.74 + 0.5 * big; c = mix(c, c * vec3(1.14, 1.04, 0.7), smoothstep(0.5, 0.8, mid) * 0.5);',
      '  c = mix(c, lin(vec3(0.50, 0.46, 0.26)), step(0.965, sp) * 0.5); c *= 0.8 + 0.4 * sp * blade;',
      '  s.col = c; s.rough = 0.72 + 0.2 * blade; s.metal = 0.0; s.ao = 0.62 + 0.38 * smoothstep(0.2, 0.7, blade); return s; }'
    ],
    // a poured concrete walk: joints, a broomed finish, stains and hairline cracks
    pathC: [
      'Surf surf(vec2 uv){ Surf s; vec2 g = fract(uv * 2.0); float jd = min(min(g.x, 1.0 - g.x), min(g.y, 1.0 - g.y)) * SIZE / 2.0; float j = smoothstep(0.004, 0.011, jd);',
      '  float agg = vn(uv * 400.0, vec2(400.0)), n = fbm(uv * 12.0, vec2(12.0)), broom = fbm(vec2(uv.x * 420.0, uv.y * 6.0), vec2(420.0, 6.0)), st = fbm(uv * 3.0 + 7.0, vec2(3.0));',
      '  float cr = 1.0 - smoothstep(0.0, 0.012, abs(ridge(uv * 3.0 + 2.0, vec2(3.0)) - 0.62)); cr *= smoothstep(0.5, 0.7, fbm(uv * 2.0 + 11.0, vec2(2.0)));',
      '  s.h = j * (0.006 + broom * 0.0012 + agg * 0.0006 + n * 0.001) - cr * 0.002;',
      '  vec3 c = lin(vec3(0.60, 0.585, 0.55)) * (0.82 + 0.3 * n) * (0.93 + 0.14 * agg); c *= 1.0 - smoothstep(0.5, 0.82, st) * 0.26; c *= 1.0 - cr * 0.5;',
      '  c *= mix(0.86, 1.0, smoothstep(0.0, 0.08, jd));',
      '  s.col = mix(lin(vec3(0.20, 0.19, 0.17)), c, j); s.rough = 0.88; s.metal = 0.0; s.ao = mix(0.5, 1.0, j) * (1.0 - cr * 0.4); return s; }'
    ],
    // bluestone flags, the walks at Princeton: blue-grey and lilac slabs, moss in the joints
    pathB: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 4.0, 3.0, 0.6, 0.3, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 30.0, vec2(30.0)) - 0.5) * 0.008; float m = smoothstep(0.005, 0.014, jd);',
      '  float cl = fbm(uv * 26.0 + b.z * 7.0, vec2(26.0)), gr = fbm(uv * 120.0, vec2(120.0)), k = h21(vec2(b.z * 31.0, 2.0)), st = fbm(uv * 5.0 + 3.0, vec2(5.0));',
      '  s.h = m * (0.007 + cl * 0.003 + gr * 0.0008 + (b.z - 0.5) * 0.003);',
      '  vec3 c = lin(vec3(0.40, 0.44, 0.49)); c = mix(c, lin(vec3(0.47, 0.475, 0.47)), step(0.35, k)); c = mix(c, lin(vec3(0.49, 0.44, 0.445)), step(0.65, k)); c = mix(c, lin(vec3(0.52, 0.45, 0.37)), step(0.9, k));',
      '  c *= (0.8 + 0.36 * cl) * (0.93 + 0.14 * gr) * (1.0 - smoothstep(0.55, 0.85, st) * 0.2);',
      '  vec3 jc = mix(lin(vec3(0.20, 0.19, 0.16)), lin(vec3(0.19, 0.26, 0.11)), smoothstep(0.4, 0.7, st));',
      '  s.col = mix(jc, c, m); s.rough = mix(0.95, 0.72 + 0.2 * cl, m); s.metal = 0.0; s.ao = mix(0.5, 1.0, m); return s; }'
    ],
    // bark: deep furrows running up the trunk, lichen in patches
    bark: [
      'Surf surf(vec2 uv){ Surf s; float f = ridge(vec2(uv.x * 9.0, uv.y * 1.5), vec2(9.0, 2.0)), f2 = fbm(vec2(uv.x * 44.0, uv.y * 9.0), vec2(44.0, 9.0)), l = smoothstep(0.6, 0.78, fbm(uv * 5.0 + 4.0, vec2(5.0)));',
      '  float pl = smoothstep(0.35, 0.75, f); s.h = pl * 0.018 + f2 * 0.005;',
      '  vec3 c = mix(lin(vec3(0.16, 0.135, 0.11)), lin(vec3(0.40, 0.355, 0.30)), pl) * (0.75 + 0.5 * f2); c = mix(c, lin(vec3(0.50, 0.55, 0.44)), l * 0.4 * pl);',
      '  s.col = c; s.rough = 0.95; s.metal = 0.0; s.ao = 0.45 + 0.55 * pl; return s; }'
    ],
    dark: ['Surf surf(vec2 uv){ Surf s; s.h = 0.0; s.col = vec3(0.006); s.rough = 1.0; s.metal = 0.0; s.ao = 1.0; return s; }']
  };
  // how the standard material is set for each bucket (everything not listed: plain stone-like, casts and takes shadows)
  var KIND = {
    lime: { wall: 1 }, trim: { wall: 0.6 }, sand: { wall: 1 }, schist: { wall: 1 },
    slate: { env: 1.0 }, tile: {}, lead: { env: 1.0 }, glass: { glass: 1, env: 1.6 }, pane: { glass: 1, env: 1.7 },
    wood: {}, paint: {}, iron: { env: 1.2 }, bronze: { env: 1.3 }, gold: { env: 1.4 },
    lawn: { ground: 1 }, pathC: { ground: 1 }, pathB: { ground: 1 }, bark: {}, dark: { flat: 1 }
  };

  /* ---------- baking ---------- */
  var bakeScene, bakeCam, bakeMesh;
  function bake(key, size) {
    var px = size || texSize, src = SURF[key].join('\n');
    var mat = new THREE.ShaderMaterial({
      uniforms: { uOut: { value: 0 }, uPx: { value: 1 / px }, SIZE: { value: (window.ASKit && ASKit.SIZES[key]) || 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: HEAD + '\n' + src + '\n' + TAIL, depthTest: false, depthWrite: false
    });
    bakeMesh.material = mat;
    var out = [], aniso = Math.min(Q > 1 ? 8 : Q > 0 ? 4 : 2, R.capabilities.getMaxAnisotropy());
    for (var i = 0; i < 3; i++) {
      var rt = new THREE.WebGLRenderTarget(px, px, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
      rt.texture.anisotropy = aniso;
      mat.uniforms.uOut.value = i;
      R.setRenderTarget(rt); R.render(bakeScene, bakeCam);
      out.push(rt);
    }
    R.setRenderTarget(null);
    mat.dispose();
    return out;
  }

  // a square of smooth noise that repeats, four different ones in the four channels: the cheap source of every
  // large, soft variation in the film (stains on walls, clouds, wind)
  function noiseTex() {
    var n = 256, d = new Uint8Array(n * n * 4), K = window.ASKit, c, x, y;
    function h(ix, iy, per, seed) { ix = ((ix % per) + per) % per; iy = ((iy % per) + per) % per; var v = Math.imul(ix + seed * 131, 374761393) ^ Math.imul(iy + seed * 17, 668265263); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }
    function vn(px, py, per, seed) { var xi = Math.floor(px), yi = Math.floor(py), xf = px - xi, yf = py - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); var a = h(xi, yi, per, seed), b = h(xi + 1, yi, per, seed), cc = h(xi, yi + 1, per, seed), dd = h(xi + 1, yi + 1, per, seed); return a + (b - a) * u + (cc - a) * v + (a - b - cc + dd) * u * v; }
    for (c = 0; c < 4; c++) for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      var s = 0, a = 0.5, t = 0, f = 6;
      for (var o = 0; o < 5; o++) { s += a * vn(x / n * f, y / n * f, f, c * 7 + o + 1); t += a; a *= 0.5; f *= 2; }
      d[(y * n + x) * 4 + c] = Math.max(0, Math.min(255, Math.round(((s / t - 0.5) * 1.7 + 0.5) * 255)));
    }
    var tex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
    return tex;
  }

  /* ---------- leaves, drawn on a canvas ---------- */
  // Four pictures in a 2 x 2 sheet. `draw(ctx, alpha, cell, size, rnd)` paints one cell twice: once in colour on a
  // filled ground (so no dark fringe creeps in at the edges when the picture is shrunk) and once in white for the cut-out.
  function sheet(size, draw, ground) {
    var cv = document.createElement('canvas'), al = document.createElement('canvas'); cv.width = cv.height = al.width = al.height = size;
    var c = cv.getContext('2d'), a = al.getContext('2d'), half = size / 2;
    c.fillStyle = ground; c.fillRect(0, 0, size, size); a.fillStyle = '#000'; a.fillRect(0, 0, size, size);
    for (var i = 0; i < 4; i++) {
      var ox = (i % 2) * half, oy = Math.floor(i / 2) * half;
      [c, a].forEach(function (ctx, pass) {
        ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, half, half); ctx.clip(); ctx.translate(ox, oy);
        draw(ctx, pass === 1, i, half, window.ASKit.RNG(101 + i * 17));
        ctx.restore();
      });
    }
    var cd = c.getImageData(0, 0, size, size), ad = a.getImageData(0, 0, size, size), d = cd.data;
    for (var p = 0; p < d.length; p += 4) d[p + 3] = ad.data[p];
    // flip so that v runs up, as in the kit's cards
    var out = new Uint8Array(d.length), row = size * 4;
    for (var y = 0; y < size; y++) out.set(d.subarray(y * row, y * row + row), (size - 1 - y) * row);
    var tex = new THREE.DataTexture(out, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
    tex.anisotropy = Math.min(4, R.capabilities.getMaxAnisotropy()); tex.needsUpdate = true;
    return tex;
  }
  // one leaf at the origin pointing up the y axis, len long: kind 0 a toothed oval (elm), 1 five points (maple), 2 three lobes (ivy), 3 lobed (oak)
  function leafPath(ctx, kind, len, wd) {
    var i;
    ctx.beginPath();
    if (kind === 0) {
      ctx.moveTo(0, 0); ctx.bezierCurveTo(wd * 0.62, -len * 0.18, wd * 0.56, -len * 0.74, 0, -len); ctx.bezierCurveTo(-wd * 0.52, -len * 0.7, -wd * 0.6, -len * 0.2, 0, 0);
    } else if (kind === 1) {
      var pts = [[0, 0], [0.16, -0.1], [0.5, -0.02], [0.4, -0.26], [0.62, -0.42], [0.36, -0.48], [0.42, -0.78], [0.16, -0.66], [0, -1], [-0.16, -0.66], [-0.42, -0.78], [-0.36, -0.48], [-0.62, -0.42], [-0.4, -0.26], [-0.5, -0.02], [-0.16, -0.1]];
      for (i = 0; i < pts.length; i++) { var x = pts[i][0] * wd * 1.5, y = pts[i][1] * len; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    } else if (kind === 2) {
      var q = [[0, 0], [0.22, -0.06], [0.6, -0.3], [0.34, -0.42], [0.3, -0.6], [0, -1], [-0.3, -0.6], [-0.34, -0.42], [-0.6, -0.3], [-0.22, -0.06]];
      ctx.moveTo(0, 0);
      for (i = 1; i <= q.length; i++) { var a = q[i % q.length], b = q[(i + 1) % q.length]; ctx.quadraticCurveTo(a[0] * wd * 1.5, a[1] * len, (a[0] + b[0]) / 2 * wd * 1.5, (a[1] + b[1]) / 2 * len); }
    } else {
      ctx.moveTo(0, 0);
      for (i = 0; i <= 10; i++) { var t = i / 10, w = Math.sin(t * Math.PI) * wd * 0.55 * (0.62 + 0.38 * Math.abs(Math.cos(t * Math.PI * 4))); ctx.lineTo(w, -t * len); }
      for (i = 10; i >= 0; i--) { var t2 = i / 10, w2 = Math.sin(t2 * Math.PI) * wd * 0.55 * (0.62 + 0.38 * Math.abs(Math.cos(t2 * Math.PI * 4))); ctx.lineTo(-w2, -t2 * len); }
    }
    ctx.closePath();
  }
  function leaf(ctx, alpha, kind, x, y, rot, len, wd, shade, hue) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    leafPath(ctx, kind, len, wd);
    if (alpha) { ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); return; }
    // a near-white leaf, lighter towards the tip and one edge, so the tint laid over it in the film sets the colour
    var g = ctx.createLinearGradient(-wd * 0.5, 0, wd * 0.5, -len), v = Math.round(255 * shade), v2 = Math.round(255 * Math.min(1, shade * 1.22));
    var r = Math.min(255, Math.round(v * (1 + hue * 0.16))), b = Math.min(255, Math.round(v * (1 - hue * 0.2)));
    g.addColorStop(0, 'rgb(' + Math.round(r * 0.8) + ',' + Math.round(v * 0.8) + ',' + Math.round(b * 0.8) + ')'); g.addColorStop(1, 'rgb(' + Math.min(255, Math.round(r * 1.2)) + ',' + v2 + ',' + Math.min(255, Math.round(b * 1.2)) + ')');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(40,36,20,0.35)'; ctx.lineWidth = Math.max(1, len * 0.025);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * 0.92);
    if (len > 26) for (var i = 1; i < 5; i++) { var yy = -len * i / 5.4; ctx.moveTo(0, yy); ctx.lineTo(wd * 0.36, yy - len * 0.13); ctx.moveTo(0, yy); ctx.lineTo(-wd * 0.36, yy - len * 0.13); }
    ctx.stroke(); ctx.restore();
  }
  function crownSheet(kind) {   // clusters of leaves on a few twigs: one card of a tree's crown
    return sheet(Q > 0 ? 1024 : 512, function (ctx, alpha, cell, s, rnd) {
      var n = 5 + (cell % 2), t, i;
      for (t = 0; t < n; t++) {
        var a = t / n * Math.PI * 2 + rnd() * 0.8, r0 = s * 0.04, r1 = s * (0.3 + rnd() * 0.12), x0 = s / 2 + Math.cos(a) * r0, y0 = s / 2 + Math.sin(a) * r0, x1 = s / 2 + Math.cos(a) * r1, y1 = s / 2 + Math.sin(a) * r1;
        ctx.strokeStyle = alpha ? '#fff' : '#3a2f24'; ctx.lineWidth = s * 0.008; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + (rnd() - 0.5) * s * 0.08, (y0 + y1) / 2 + (rnd() - 0.5) * s * 0.08, x1, y1); ctx.stroke();
        var m = 7 + Math.floor(rnd() * 4);
        for (i = 0; i < m; i++) {
          var f = (i + 0.5) / m, px = x0 + (x1 - x0) * f + (rnd() - 0.5) * s * 0.04, py = y0 + (y1 - y0) * f + (rnd() - 0.5) * s * 0.04;
          var len = s * (kind === 1 ? 0.105 : 0.115) * (0.72 + rnd() * 0.5);
          leaf(ctx, alpha, kind, px, py, a + Math.PI / 2 + (i % 2 ? 1 : -1) * (0.7 + rnd() * 0.7) + (rnd() - 0.5) * 0.4, len, len * (kind === 1 ? 0.62 : 0.5), 0.62 + rnd() * 0.36, rnd() - 0.5);
        }
      }
    }, 'rgb(190,190,180)');
  }
  function ivySheet() {
    return sheet(512, function (ctx, alpha, cell, s, rnd) {
      var n = 7 + cell;
      for (var i = 0; i < n; i++) {
        var a = rnd() * Math.PI * 2, r = s * 0.3 * Math.sqrt(rnd()), len = s * 0.3 * (0.7 + rnd() * 0.45);
        leaf(ctx, alpha, 2, s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r + len * 0.45, (rnd() - 0.5) * 1.6 + Math.PI * (rnd() < 0.2 ? 1 : 0) * 0.3, len, len * 0.62, 0.6 + rnd() * 0.4, rnd() - 0.5);
      }
    }, 'rgb(190,190,180)');
  }
  function litterSheet() {
    return sheet(256, function (ctx, alpha, cell, s, rnd) {
      leaf(ctx, alpha, [1, 0, 3, 1][cell], s / 2, s * 0.93, (rnd() - 0.5) * 0.3, s * 0.86, s * 0.56, 0.8 + rnd() * 0.2, rnd() - 0.5);
    }, 'rgb(200,196,184)');
  }

  /* ---------- the additions to three's standard material ---------- */
  var V_DECL = 'varying vec3 vWPos;\nuniform float uTime; uniform float uWind; uniform sampler2D uNoise;\n';
  var F_DECL = [
    'varying vec3 vWPos;',
    'uniform float uTime; uniform sampler2D uNoise; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec4 uFog; uniform vec3 uFogCol; uniform vec3 uFogSun; uniform float uGround; uniform vec3 uLit; uniform float uWet;',
    // haze between the eye and the point: thick near the ground, thinning with height, glowing towards the sun
    'vec3 asHaze(vec3 col){',
    '  vec3 v = vWPos - cameraPosition; float dist = length(v); vec3 d = v / max(dist, 1e-4);',
    '  float t = uFog.y * d.y, k = abs(t) > 1e-4 ? (1.0 - exp(-dist * t)) / t : dist;',
    '  float amt = uFog.x * exp(-uFog.y * (cameraPosition.y - uFog.z)) * k;',
    '  float f = 1.0 - exp(-max(amt, 0.0));',
    '  float s = max(dot(d, uSunDir), 0.0); vec3 fc = mix(uFogCol, uFogSun, pow(s, 6.0) * uFog.w + pow(s, 2.0) * 0.18 * uFog.w);',
    '  return mix(col, fc, clamp(f, 0.0, 1.0)); }',
    // how much sun reaches this point past the animal: its depth as the sun sees it, looked up five times for a soft edge
    'uniform sampler2D uCrSh; uniform mat4 uCrMat; uniform float uCrOn; uniform vec3 uPool; uniform vec4 uPool2;',
    'float asCrShade(){',
    '  if (uCrOn <= 0.0) return 1.0;',
    '  vec4 cp = uCrMat * vec4(vWPos, 1.0);',
    '  if (cp.x <= 0.004 || cp.x >= 0.996 || cp.y <= 0.004 || cp.y >= 0.996 || cp.z <= 0.0 || cp.z >= 1.0) return 1.0;',
    '  float b = cp.z - 0.004, e = 1.5 / 512.0;',
    '  float s = 2.0 * step(b, texture2D(uCrSh, cp.xy).r) + step(b, texture2D(uCrSh, cp.xy + vec2(e, e)).r) + step(b, texture2D(uCrSh, cp.xy + vec2(-e, e)).r) + step(b, texture2D(uCrSh, cp.xy + vec2(e, -e)).r) + step(b, texture2D(uCrSh, cp.xy - vec2(e, e)).r);',
    '  return mix(1.0, s / 6.0, uCrOn); }'
  ].join('\n');
  function patch(mat, o) {
    o = o || {};
    mat.onBeforeCompile = function (sh) {
      for (var k in U) sh.uniforms[k] = U[k];
      var v = sh.vertexShader, f = sh.fragmentShader, miss = [];
      function rep(src, a, b) { if (src.indexOf(a) < 0) { miss.push(a); return src; } return src.replace(a, b); }
      v = rep(v, '#include <common>', '#include <common>\n' + V_DECL + (o.grass ? 'varying float vBlade;\n' : ''));
      var sway = '';
      if (o.leaf) {   // a crown stirs: whole boughs slowly, single cards faster, more the higher they are
        sway = [
          'vec3 wp0 = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          'float wa = uWind * smoothstep(1.0, 14.0, wp0.y - ' + (o.groundRef || 'uGroundV') + ');',
          'vec4 wn = texture2D(uNoise, wp0.xz * 0.011 + uTime * vec2(0.021, 0.013));',
          'vec4 wn2 = texture2D(uNoise, wp0.xz * 0.19 + wp0.y * 0.07 + uTime * vec2(0.11, 0.09));',
          'transformed.xz += (wn.xy - 0.5) * 0.34 * wa + (wn2.xy - 0.5) * 0.09 * wa; transformed.y += (wn2.z - 0.5) * 0.07 * wa;'
        ].join('\n');
      } else if (o.grass) {
        sway = [
          'vec3 wp0 = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          'vec4 wn = texture2D(uNoise, wp0.xz * 0.045 + uTime * vec2(0.07, 0.05));',
          'transformed.xz += (wn.xy - 0.5) * 0.05 * uv.y * uv.y * uWind; vBlade = uv.y;'
        ].join('\n');
      } else if (o.fall) {   // a falling leaf: see the kit's K.falling
        sway = [
          'vec2 crn = step(0.5, fract(uv * 2.0)) * 2.0 - 1.0;',
          'float h1 = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h1 * 97.13 + 0.37), h3 = fract(h1 * 41.7 + 0.11);',
          'float tt = uTime * mix(0.6, 1.2, h2) + h1 * 37.0, up = mod(position.y - uGroundV - tt * 1.05, 14.0);',
          'vec3 org = vec3(position.x + sin(tt * 1.3 + h1 * 6.2832) * 0.55 + uWind * (14.0 - up) * 0.11, uGroundV + up, position.z + cos(tt * 1.1 + h2 * 6.2832) * 0.5);',
          'float a1 = tt * (1.6 + h3 * 2.2) * (h2 > 0.5 ? 1.0 : -1.0), a2 = tt * 0.9 + h1 * 6.2832;',
          'vec3 ax = vec3(cos(a1), sin(a1) * sin(a2), sin(a1) * cos(a2)), ay = normalize(cross(vec3(sin(a2), cos(a2), 0.3), ax));',
          'float sz = (0.065 + 0.05 * h3) * smoothstep(0.0, 0.5, up) * (1.0 - smoothstep(12.6, 14.0, up)) * smoothstep(2.5, 7.0, distance(org, cameraPosition));',   // none right in front of the lens
          'transformed = org + (ax * crn.x + ay * crn.y) * sz;'
        ].join('\n');
      } else if (o.ivy) {
        sway = [
          'vec3 wp0 = (modelMatrix * vec4(transformed, 1.0)).xyz;',
          'vec4 wn = texture2D(uNoise, wp0.xy * 0.31 + wp0.z * 0.2 + uTime * vec2(0.17, 0.12));',
          'transformed += (wn.xyz - 0.5) * 0.022 * uWind;'
        ].join('\n');
      }
      if (o.leaf || o.fall) v = v.replace(V_DECL, V_DECL + 'uniform float uGroundV;\n');
      v = rep(v, '#include <project_vertex>', sway + '\n#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      f = rep(f, '#include <common>', '#include <common>\n' + F_DECL + (o.grass ? '\nvarying float vBlade;\n' : ''));
      // colour pictures are stored with a gamma of 2
      f = rep(f, '#include <map_fragment>', '#ifdef USE_MAP\n vec4 sampledDiffuseColor = texture2D( map, vMapUv );\n sampledDiffuseColor.rgb *= sampledDiffuseColor.rgb;\n' +
        (o.cut ? ' { vec2 tq = vMapUv * ' + (o.cutSize || 512).toFixed(1) + '; float lod = max(0.0, 0.5 * log2(max(dot(dFdx(tq), dFdx(tq)), dot(dFdy(tq), dFdy(tq))))); sampledDiffuseColor.a *= 1.0 + lod * 0.42; }\n' : '') +
        ' diffuseColor *= sampledDiffuseColor;\n#endif');
      var after = '';
      if (o.wall) {
        // weather on a wall: big soft blotches, dark streaks running down, and a damp, greenish band near the ground
        after += [
          '{ float mac = texture2D(uNoise, vWPos.xz * 0.017 + vWPos.y * 0.023).r, mac2 = texture2D(uNoise, vWPos.xz * 0.11 + vWPos.y * 0.09).b;',
          '  float str = texture2D(uNoise, vec2((vWPos.x + vWPos.z) * 0.41, vWPos.y * 0.03)).g;',
          '  float low = 1.0 - smoothstep(uGround, uGround + 1.5, vWPos.y);',
          '  diffuseColor.rgb *= mix(0.80, 1.12, mac) * mix(0.93, 1.06, mac2) * (1.0 - smoothstep(0.52, 0.85, str) * 0.26 * ' + o.wall.toFixed(2) + ') * (1.0 - low * 0.30 * (0.5 + mac));',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.86, 0.62), low * mac2 * 0.55); }'
        ].join('\n');
      }
      if (o.ground) {
        after += '{ float mac = texture2D(uNoise, vWPos.xz * 0.012).r, mac2 = texture2D(uNoise, vWPos.xz * 0.05 + 0.3).g; diffuseColor.rgb *= mix(0.78, 1.16, mac) * mix(0.9, 1.1, mac2); }\n';
      }
      if (o.grass) after += 'diffuseColor.rgb *= mix(0.42, 1.12, vBlade);\n';
      // stone and grass seen against a low sun would glare like water: keep most of that back
      if (o.ground) f = rep(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.3;');
      else if (o.spec !== undefined) f = rep(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= ' + o.spec.toFixed(3) + ';');
      if (after) f = rep(f, '#include <color_fragment>', '#include <color_fragment>\n' + after);
      // the tiger's shadow falls on everything but the animals themselves
      if (!o.noCr) f = rep(f, '#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n{ float crs = asCrShade(); reflectedLight.directDiffuse *= crs; reflectedLight.directSpecular *= crs; }');
      if (o.glass) {
        // lamps on behind some windows: the tint\'s fourth number says how bright (0 = dark)
        f = rep(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR_ALPHA\n { float room = texture2D(uNoise, vWPos.xy * 0.23 + vWPos.z * 0.17).a; totalEmissiveRadiance += uLit * vColor.a * (0.35 + 1.1 * room) * smoothstep(0.2, 0.6, metalnessFactor); }\n#endif');
      }
      if (o.leaf || o.ivy || o.cutout) {
        // a crown is lit as one round mass (the kit\'s normals), so the back of a card must not flip them
        f = rep(f, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal = normal * faceDirection;\n nonPerturbedNormal = normal;\n#endif');
      }
      var trans = '';
      if (o.leaf || o.ivy || o.grass || o.fall) {
        // sunlight coming through leaves when you look towards the sun
        trans = '{ vec3 vd = normalize(vWPos - cameraPosition); float bk = pow(max(dot(vd, uSunDir), 0.0), 3.0); outgoingLight += diffuseColor.rgb * uSunCol * bk * ' + (o.grass ? '0.5' : '0.85') + ' * (0.35 + 0.65 * vColor.g / max(0.05, max(vColor.r, max(vColor.g, vColor.b)))); }\n';
      }
      // the closing shot's studio: a pool of light that falls away to black, and a reflection that fades with depth
      if (o.pool) trans += '{ float pl = 1.0 - smoothstep(' + o.pool[3].toFixed(2) + ', ' + o.pool[4].toFixed(2) + ', distance(vWPos, vec3(' + o.pool[0].toFixed(3) + ' + uPool.x, ' + o.pool[1].toFixed(3) + ', ' + o.pool[2].toFixed(3) + (o.poolZ ? ' + uPool.z' : '') + '))); pl *= pl;' +
        ' if (uPool2.w > 0.0) pl = max(pl, 1.0 - smoothstep(uPool2.w * 0.2, uPool2.w, distance(vWPos, uPool2.xyz))); outgoingLight *= pl; }\n';
      if (o.under) trans += '{ float ud = clamp((vWPos.y - ' + (o.under[0] - o.under[1]).toFixed(3) + ') / ' + o.under[1].toFixed(3) + ', 0.0, 1.0); diffuseColor.a *= ud * ud * ' + (o.under[2] || 1).toFixed(3) + '; }\n';
      f = rep(f, '#include <opaque_fragment>', trans + '#include <opaque_fragment>');
      f = rep(f, '#include <fog_fragment>', 'gl_FragColor.rgb = asHaze(gl_FragColor.rgb);');
      if (miss.length && window.console) console.warn('intro film: material patch missed', miss);
      sh.vertexShader = v; sh.fragmentShader = f;
      if (o.leaf || o.fall) sh.uniforms.uGroundV = U.uGround;
    };
    mat.customProgramCacheKey = function () { return 'as' + JSON.stringify(o); };
    return mat;
  }
  S.patch = patch;

  /* ---------- materials ---------- */
  var mats = {}, baked = {}, sheets = {};
  S.material = function (key) {
    if (mats[key]) return mats[key];
    var m, k = KIND[key] || {};
    if (SURF[key]) {
      var t = baked[key] || (baked[key] = bake(key, key === 'dark' || key === 'gold' ? 64 : (key === 'paint' || key === 'iron' || key === 'bronze' || key === 'lead' || key === 'wood' || key === 'pane') ? Math.min(512, texSize) : texSize));
      m = new THREE.MeshStandardMaterial({ map: t[0].texture, normalMap: t[1].texture, roughnessMap: t[2].texture, metalnessMap: t[2].texture, aoMap: t[2].texture, roughness: 1, metalness: 1, vertexColors: true });
      m.envMapIntensity = k.env || 1;
      if (key === 'lawn') m.normalScale.set(0.9, 0.9);
      if (k.glass) { m.normalScale.set(1, 1); }
      patch(m, { wall: k.wall || 0, ground: k.ground || 0, glass: k.glass || 0 });
    } else if (key === 'leafE' || key === 'leafM' || key === 'leafO') {
      var kind = key === 'leafM' ? 1 : key === 'leafO' ? 3 : 0, sh = sheets[kind] || (sheets[kind] = crownSheet(kind));
      m = new THREE.MeshStandardMaterial({ map: sh, roughness: 0.62, metalness: 0, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.36, alphaToCoverage: true });
      m.envMapIntensity = 0.75;
      patch(m, { leaf: 1, cut: 1, cutSize: sh.image.width / 2 });
    } else if (key === 'ivy') {
      var iv = sheets.ivy || (sheets.ivy = ivySheet());
      m = new THREE.MeshStandardMaterial({ map: iv, roughness: 0.5, metalness: 0, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.4, alphaToCoverage: true });
      m.envMapIntensity = 0.8;
      patch(m, { ivy: 1, cut: 1, cutSize: 256 });
    } else if (key === 'litter') {
      var lt = sheets.litter || (sheets.litter = litterSheet());
      m = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.7, metalness: 0, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true });
      m.envMapIntensity = 0.7;
      patch(m, { cutout: 1, cut: 1, cutSize: 128 });
    } else if (key === 'fall') {
      var fl = sheets.litter || (sheets.litter = litterSheet());
      m = new THREE.MeshStandardMaterial({ map: fl, roughness: 0.7, metalness: 0, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true });
      m.envMapIntensity = 0.9;
      patch(m, { cutout: 1, cut: 1, cutSize: 128, fall: 1 });
    } else if (key === 'grass') {
      m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.115, 0.2, 0.032), roughness: 0.6, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
      m.envMapIntensity = 0.8;
      patch(m, { grass: 1 });
    } else {
      m = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 0.9, vertexColors: true });
      patch(m, {});
    }
    m.name = key;
    return (mats[key] = m);
  };
  // which buckets cast and take shadows
  S.shadows = function (key) {
    if (key === 'litter' || key === 'grass' || key === 'fall') return [false, true];
    if (key === 'dark') return [false, false];
    return [true, true];
  };

  S.init = function (three, renderer, quality) {
    THREE = three; R = renderer; Q = quality;
    texSize = quality > 1 ? 1024 : quality > 0 ? 1024 : 512;
    bakeScene = new THREE.Scene(); bakeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    bakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); bakeMesh.frustumCulled = false; bakeScene.add(bakeMesh);
    U.uNoise.value = noiseTex();
    U.uSunDir.value = new THREE.Vector3(0.4, 0.4, 0.6).normalize(); U.uSunCol.value = new THREE.Color(1, 0.9, 0.8);
    U.uFog.value = new THREE.Vector4(0.002, 0.03, 0, 1); U.uFogCol.value = new THREE.Color(0.6, 0.7, 0.8); U.uFogSun.value = new THREE.Color(1, 0.8, 0.6);
    U.uLit.value = new THREE.Color(1.6, 0.95, 0.42);
    blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
    U.uCrSh.value = blank; U.uCrMat.value = new THREE.Matrix4(); U.uCrOn.value = 0;
    U.uPool.value = new THREE.Vector3(); U.uPool2.value = new THREE.Vector4();
  };
  S.dispose = function () {
    var k;
    for (k in mats) mats[k].dispose();
    for (k in baked) baked[k].forEach(function (rt) { rt.dispose(); });
    for (k in sheets) sheets[k].dispose();
    if (U.uNoise.value) U.uNoise.value.dispose();
    if (bakeMesh) bakeMesh.geometry.dispose();
    if (blank) blank.dispose();
    mats = {}; baked = {}; sheets = {}; U.uNoise.value = null; U.uCrSh.value = null; blank = null;
  };
  window.ASSurf = S;
})();
