/*
 * Explore: what things are made of (see explore/ in README.md).
 *
 * Every wall, roof and path is painted by a small program that runs once on the graphics card while a place loads. Each
 * surface becomes one layer in two stacks of pictures (texture arrays): "col" is its colour with the shade in its
 * cracks, "nrm" its bumps, how rough it is and how high it stands. One material can then draw a whole neighbourhood in a
 * single go: each corner of the shape says which layer it wears. Nothing is a photograph or a downloaded texture.
 *
 * Colours are linear light, stored with a gamma of 2 (three's own colour management is off in this site's build).
 * The first surfaces started life in the intro film (intro/surfaces.js).
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {};
  const S = EX.surf = {};
  const HEAD = [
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
  const TAIL = [
    'void main(){',
    '  Surf s = surf(vUv);',
    '  if (uOut < 0.5) { float d = (h21(vUv * 4096.0 + 3.0) - 0.5) / 255.0; gl_FragColor = vec4(sqrt(clamp(s.col, 0.0, 1.0)) + d, 1.0); }',
    '  else if (uOut < 1.5) {',
    '    float e = uPx; float hx = surf(vUv + vec2(e, 0.0)).h - surf(vUv - vec2(e, 0.0)).h, hy = surf(vUv + vec2(0.0, e)).h - surf(vUv - vec2(0.0, e)).h;',
    '    vec3 n = normalize(vec3(-hx, -hy, 2.0 * e * SIZE)); gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }',
    '  else gl_FragColor = vec4(s.ao, s.rough, s.metal, 1.0);',
    '}'
  ].join('\n');


  // metres covered by one repeat of each surface
  S.SIZES = { rivet: 1.6, zinc: 2.4, gravelled: 2.6, setts: 2.4, leaves: 3.1, glass: 0.9, pane: 1.2, lime: 2.4, trim: 1.6, sand: 2.5, schist: 2.2, slate: 2.4, tile: 2.4, lead: 1.5, wood: 1.2, paint: 1.0, iron: 1.0, bronze: 1.0, gold: 1.0, lawn: 5.0, pathC: 3.0, pathB: 2.6, bark: 1.5, brick: 1.6, brown: 2.4, concrete: 3.6, marble: 2.4, stucco: 2.6, clap: 1.6, shingle: 2.4, gravel: 2.0, granite: 3.0, panel: 3.0, asphalt: 4.0, mulch: 2.4, turf: 4.0, pave: 1.8,
    yule: 6.4, smooth: 3.2, black: 1.6, names: 1.016, lattice: 3.0, rubble: 3.0, pale: 3.0, steel: 1.2, patina: 8.0, ashlar: 4.8,
    travertine: 5.4, romanbrick: 1.8, tufa: 4.8, caement: 3.4, travpave: 6.0, oldmarble: 5.0, romagravel: 2.6, sanpietrini: 2.0, basoli: 6.0, coppi: 2.6, boards: 2.4,
    desert: 5.0, bedrock: 7.0, debris: 4.0, track: 5.0, core: 3.4, casing: 3.4, redgranite: 1.6, strata: 6.0, mason: 4.5, cairo: 3.05, flagstone: 4.0, plank: 1.2,
    makrana: 5.2, minar: 5.2, agra: 4.4, starpave: 4.2, walkpave: 2.7, flagred: 4.2, plinthpave: 4.4, hallfloor: 2.4, chevron: 0.8, jali: 0.72, vault: 2.4, redfield: 6.0 };

  // one entry per surface
  // star and cross: eight-pointed stars set point to point, n to a side of the square, and the crosses left between them. x: how far to the
  // line between the two (metres, below 0 inside a star), y: a number of its own for each piece
  const STARS = 'vec3 stars(vec2 uv, float n){ vec2 p = uv * n, i = floor(p), f = fract(p) - 0.5, a = abs(f); float A = 0.3535534, st = min(max(a.x, a.y), (a.x + a.y) * 0.7071068) - A; vec2 k = mod(floor(p + 0.5), n); return vec3(st * SIZE / n, st < 0.0 ? h21(mod(i, n) + 11.0) : h21(k + 77.0), 0.0); }';
  const SURF = {
    lime: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 8.0, 3.0, 0.62, 0.0, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 64.0, vec2(64.0)) - 0.5) * 0.006;',
      '  float m = smoothstep(0.0035, 0.0085, jd), grain = fbm(uv * 110.0, vec2(110.0)), mott = fbm(uv * 9.0 + b.z * 37.0, vec2(9.0));',
      '  float fx = floor(b.z * 3.0) * 60.0 + 180.0, tool = sin(6.2832 * (uv.x * fx + uv.y * (fx * 0.5 + 60.0)));',
      '  float pit = smoothstep(0.80, 0.9, vn(uv * 300.0, vec2(300.0)));',
      '  s.h = m * (0.0045 + (b.z - 0.5) * 0.0022 + grain * 0.0016 + tool * 0.00022 - pit * 0.0012 + mott * 0.0012);',
      '  vec3 c = mix(lin(vec3(0.57, 0.548, 0.50)), lin(vec3(0.66, 0.636, 0.575)), b.z);',
      '  c = mix(c, lin(vec3(0.54, 0.535, 0.515)), smoothstep(0.55, 0.9, h21(vec2(b.z * 91.0, 5.0))) * 0.7);',
      '  c *= (0.83 + 0.34 * mott) * (0.93 + 0.14 * grain) * (1.0 - pit * 0.22);',
      '  c *= mix(0.84, 1.0, smoothstep(0.0, 0.05, jd));',
      '  float soot = smoothstep(0.52, 0.8, fbm(uv * vec2(5.0, 3.0) + 7.0, vec2(5.0, 3.0))); c *= 1.0 - soot * 0.2;',
      '  s.col = mix(lin(vec3(0.60, 0.59, 0.55)) * (0.85 + 0.3 * grain), c, m);',
      '  s.rough = mix(0.96, 0.9 - 0.1 * grain, m); s.metal = 0.0; s.ao = mix(0.5, 1.0, smoothstep(0.0, 0.014, jd)); return s; }'
    ],
    trim: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 3.0, 1.6, 0.5, 0.0, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE; float m = smoothstep(0.0015, 0.004, jd), grain = fbm(uv * 90.0, vec2(90.0)), mott = fbm(uv * 6.0 + b.z * 11.0, vec2(6.0));',
      '  float pit = smoothstep(0.82, 0.92, vn(uv * 220.0, vec2(220.0)));',
      '  s.h = m * (0.002 + grain * 0.0009 - pit * 0.0008 + mott * 0.0008);',
      '  vec3 c = mix(lin(vec3(0.62, 0.597, 0.54)), lin(vec3(0.69, 0.667, 0.605)), b.z) * (0.86 + 0.28 * mott) * (0.95 + 0.1 * grain) * (1.0 - pit * 0.16);',
      '  float soot = smoothstep(0.5, 0.85, fbm(uv * 4.0 + 3.0, vec2(4.0))); c *= 1.0 - soot * 0.16;',
      '  s.col = mix(c * 0.72, c, m); s.rough = 0.86 - 0.08 * grain; s.metal = 0.0; s.ao = mix(0.6, 1.0, smoothstep(0.0, 0.008, jd)); return s; }'
    ],
    sand: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 10.0, 5.0, 0.82, 0.62, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 40.0, vec2(40.0)) - 0.5) * 0.02;',
      '  float m = smoothstep(0.004, 0.016, jd), grain = fbm(uv * 80.0, vec2(80.0)), face = fbm(uv * 14.0 + b.z * 23.0, vec2(14.0)), k = h21(vec2(b.z * 77.0, 3.0));',
      '  float lay = fbm(uv * vec2(6.0, 70.0) + b.z * 5.0, vec2(6.0, 70.0));',
      '  s.h = m * (0.008 + (b.z - 0.5) * 0.008 + face * 0.009 + grain * 0.002 + lay * 0.002);',
      '  vec3 c = lin(vec3(0.64, 0.53, 0.385));',
      '  c = mix(c, lin(vec3(0.60, 0.495, 0.37)), step(0.28, k)); c = mix(c, lin(vec3(0.56, 0.435, 0.32)), step(0.58, k));',
      '  c = mix(c, lin(vec3(0.51, 0.45, 0.38)), step(0.74, k)); c = mix(c, lin(vec3(0.68, 0.60, 0.47)), step(0.87, k)); c = mix(c, lin(vec3(0.48, 0.38, 0.31)), step(0.96, k));',
      '  c *= (0.78 + 0.42 * face) * (0.9 + 0.2 * grain) * (0.94 + 0.12 * lay);',
      '  s.col = mix(lin(vec3(0.66, 0.62, 0.54)) * (0.8 + 0.3 * grain), c, m);',
      '  s.rough = mix(0.97, 0.93, m); s.metal = 0.0; s.ao = mix(0.6, 1.0, smoothstep(0.0, 0.02, jd)) * (0.85 + 0.15 * face); return s; }'
    ],
    schist: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 13.0, 4.0, 0.85, 0.7, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 40.0, vec2(40.0)) - 0.5) * 0.014;',
      '  float m = smoothstep(0.004, 0.013, jd), grain = fbm(uv * 90.0, vec2(90.0)), k = h21(vec2(b.z * 53.0, 9.0));',
      '  float lay = fbm(uv * vec2(7.0, 90.0) + b.z * 9.0, vec2(7.0, 90.0)), face = fbm(uv * 12.0 + b.z * 13.0, vec2(12.0));',
      '  s.h = m * (0.007 + (b.z - 0.5) * 0.009 + lay * 0.005 + face * 0.006 + grain * 0.0015);',
      '  vec3 c = lin(vec3(0.47, 0.465, 0.455));',
      '  c = mix(c, lin(vec3(0.52, 0.50, 0.46)), step(0.25, k)); c = mix(c, lin(vec3(0.42, 0.435, 0.45)), step(0.50, k));',
      '  c = mix(c, lin(vec3(0.48, 0.42, 0.355)), step(0.74, k)); c = mix(c, lin(vec3(0.385, 0.38, 0.39)), step(0.86, k)); c = mix(c, lin(vec3(0.52, 0.42, 0.325)), step(0.965, k));',
      '  c *= (0.8 + 0.4 * face) * (0.9 + 0.2 * lay) * (0.93 + 0.14 * grain);',
      '  s.col = mix(lin(vec3(0.57, 0.56, 0.52)) * (0.8 + 0.3 * grain), c, m);',
      '  s.rough = mix(0.97, 0.88 - 0.1 * lay, m); s.metal = 0.0; s.ao = mix(0.55, 1.0, smoothstep(0.0, 0.018, jd)) * (0.85 + 0.15 * face); return s; }'
    ],
    slate: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 12.0, 8.0, 0.16, 0.0, ed, sz);',
      '  float gap = smoothstep(0.0012, 0.0035, ed.x * SIZE), k = h21(vec2(b.z * 61.0, 2.0)), cleft = fbm(uv * vec2(50.0, 24.0) + b.z * 3.0, vec2(50.0, 24.0));',
      '  float butt = smoothstep(0.0, 0.035, b.y);',
      '  s.h = gap * (0.0075 * (1.0 - b.y) + (b.z - 0.5) * 0.003 + cleft * 0.0018) + 0.0 * butt;',
      '  vec3 c = lin(vec3(0.325, 0.34, 0.36)); c = mix(c, lin(vec3(0.33, 0.352, 0.345)), step(0.4, k)); c = mix(c, lin(vec3(0.345, 0.332, 0.355)), step(0.72, k)); c = mix(c, lin(vec3(0.29, 0.30, 0.325)), step(0.9, k));',
      '  c *= (0.9 + 0.2 * h21(vec2(b.z * 19.0, 4.0))) * (0.9 + 0.2 * cleft);',
      '  c *= mix(0.6, 1.0, smoothstep(0.0, 0.2, b.y)) * mix(0.72, 1.0, gap);',
      '  float lich = smoothstep(0.66, 0.78, fbm(uv * 26.0, vec2(26.0))) * smoothstep(0.45, 0.7, fbm(uv * 3.0 + 5.0, vec2(3.0)));',
      '  c = mix(c, lin(vec3(0.62, 0.62, 0.47)), lich * 0.32);',
      '  s.col = c; s.rough = mix(0.5, 0.74, cleft) + lich * 0.2; s.metal = 0.0; s.ao = mix(0.55, 1.0, smoothstep(0.0, 0.12, b.y)) * mix(0.6, 1.0, gap); return s; }'
    ],
    tile: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 10.0, 9.0, 0.1, 0.0, ed, sz);',
      '  float gap = smoothstep(0.0015, 0.004, ed.x * SIZE), k = h21(vec2(b.z * 43.0, 6.0)), gr = fbm(uv * 70.0, vec2(70.0));',
      '  s.h = gap * (0.011 * (1.0 - b.y) + 0.004 * sin(3.1416 * b.x) + (b.z - 0.5) * 0.004 + gr * 0.0012);',
      '  vec3 c = lin(vec3(0.475, 0.285, 0.225)); c = mix(c, lin(vec3(0.52, 0.325, 0.25)), step(0.35, k)); c = mix(c, lin(vec3(0.435, 0.255, 0.205)), step(0.6, k)); c = mix(c, lin(vec3(0.36, 0.23, 0.20)), step(0.82, k)); c = mix(c, lin(vec3(0.52, 0.385, 0.30)), step(0.94, k));',
      '  c *= (0.84 + 0.3 * h21(vec2(b.z * 29.0, 8.0))) * (0.9 + 0.2 * gr) * mix(0.55, 1.0, smoothstep(0.0, 0.22, b.y)) * mix(0.7, 1.0, gap);',
      '  float moss = smoothstep(0.6, 0.76, fbm(uv * 18.0, vec2(18.0))) * smoothstep(0.5, 0.75, fbm(uv * 2.0 + 9.0, vec2(2.0))) * (1.0 - smoothstep(0.1, 0.5, b.y));',
      '  c = mix(c, lin(vec3(0.22, 0.26, 0.13)), moss * 0.7);',
      '  s.col = c; s.rough = 0.88; s.metal = 0.0; s.ao = mix(0.5, 1.0, smoothstep(0.0, 0.14, b.y)) * mix(0.6, 1.0, gap); return s; }'
    ],
    lead: [
      'Surf surf(vec2 uv){ Surf s; float x = fract(uv.x * 3.0), d = abs(x - 0.5); float roll = sqrt(max(0.0, 1.0 - pow(d / 0.03, 2.0)));',
      '  float lap = smoothstep(0.0, 0.012, abs(fract(uv.y + 0.5) - 0.5)); float n = fbm(uv * 14.0, vec2(14.0)), st = fbm(uv * vec2(30.0, 3.0), vec2(30.0, 3.0));',
      '  s.h = roll * 0.016 + n * 0.0012 + lap * 0.002;',
      '  vec3 c = lin(vec3(0.44, 0.46, 0.49)) * (0.78 + 0.4 * n); c = mix(c, lin(vec3(0.66, 0.68, 0.69)), smoothstep(0.55, 0.8, st) * 0.45); c *= mix(0.7, 1.0, lap);',
      '  s.col = c; s.rough = 0.5 + 0.3 * n; s.metal = 0.55; s.ao = mix(1.0, 0.7, smoothstep(0.03, 0.045, d) * (1.0 - smoothstep(0.045, 0.08, d))); return s; }'
    ],
    wood: [
      'Surf surf(vec2 uv){ Surf s; float x = uv.x * 8.0, pl = floor(x), f = fract(x), k = h21(vec2(pl, 5.0));',
      '  float groove = smoothstep(0.0, 0.05, min(f, 1.0 - f)); float gr = fbm(vec2(uv.x * 120.0, uv.y * 5.0 + k * 9.0), vec2(120.0, 5.0)), r2 = ridge(vec2(uv.x * 46.0 + k * 3.0, uv.y * 2.0), vec2(46.0, 2.0));',
      '  s.h = groove * 0.004 + gr * 0.0011 + r2 * 0.0007;',
      '  vec3 c = mix(lin(vec3(0.33, 0.215, 0.13)), lin(vec3(0.42, 0.29, 0.17)), k) * (0.72 + 0.5 * gr) * (0.85 + 0.25 * r2) * mix(0.5, 1.0, groove);',
      '  s.col = c; s.rough = 0.55 + 0.25 * gr; s.metal = 0.0; s.ao = mix(0.5, 1.0, groove); return s; }'
    ],
    paint: [
      'Surf surf(vec2 uv){ Surf s; float gr = fbm(vec2(uv.x * 9.0, uv.y * 90.0), vec2(9.0, 90.0)), d = fbm(uv * 5.0, vec2(5.0)), st = fbm(uv * vec2(24.0, 2.0) + 3.0, vec2(24.0, 2.0));',
      '  s.h = gr * 0.0006 + d * 0.0005; vec3 c = lin(vec3(0.87, 0.85, 0.79)) * (0.9 + 0.14 * d); c *= 1.0 - smoothstep(0.55, 0.85, st) * 0.16;',
      '  s.col = c; s.rough = 0.48 + 0.2 * d; s.metal = 0.0; s.ao = 1.0; return s; }'
    ],
    iron: [
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 40.0, vec2(40.0)), r = smoothstep(0.7, 0.86, fbm(uv * 12.0 + 5.0, vec2(12.0)));',
      '  s.h = n * 0.0008 + r * 0.0006; s.col = mix(vec3(0.012, 0.012, 0.014) * (0.7 + 0.6 * n), lin(vec3(0.33, 0.17, 0.09)), r * 0.5); s.rough = 0.42 + 0.3 * n + r * 0.3; s.metal = 0.0; s.ao = 1.0; return s; }'
    ],
    bronze: [
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 9.0, vec2(9.0)), f = fbm(uv * 60.0, vec2(60.0)), p = smoothstep(0.50, 0.92, 0.55 * fbm(uv * vec2(14.0, 4.0) + 9.0, vec2(14.0, 4.0)) + 0.45 * fbm(uv * 26.0, vec2(26.0)));',
      '  s.h = f * 0.0012 + n * 0.001; vec3 c = mix(lin(vec3(0.40, 0.31, 0.215)), lin(vec3(0.27, 0.21, 0.15)), n); c = mix(c, lin(vec3(0.33, 0.39, 0.35)), p * 0.4);',
      '  s.col = c; s.rough = mix(0.40, 0.68, p) + 0.12 * f; s.metal = mix(0.62, 0.3, p); s.ao = 1.0; return s; }'
    ],
    gold: [
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 30.0, vec2(30.0)); s.h = n * 0.0005; s.col = vec3(1.0, 0.72, 0.27) * (0.85 + 0.2 * n); s.rough = 0.24 + 0.2 * n; s.metal = 1.0; s.ao = 1.0; return s; }'
    ],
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
    pathC: [
      'Surf surf(vec2 uv){ Surf s; vec2 g = fract(uv * 2.0); float jd = min(min(g.x, 1.0 - g.x), min(g.y, 1.0 - g.y)) * SIZE / 2.0; float j = smoothstep(0.004, 0.011, jd);',
      '  float agg = vn(uv * 400.0, vec2(400.0)), n = fbm(uv * 12.0, vec2(12.0)), broom = fbm(vec2(uv.x * 420.0, uv.y * 6.0), vec2(420.0, 6.0)), st = fbm(uv * 3.0 + 7.0, vec2(3.0));',
      '  float cr = 1.0 - smoothstep(0.0, 0.012, abs(ridge(uv * 3.0 + 2.0, vec2(3.0)) - 0.62)); cr *= smoothstep(0.5, 0.7, fbm(uv * 2.0 + 11.0, vec2(2.0)));',
      '  s.h = j * (0.006 + broom * 0.0012 + agg * 0.0006 + n * 0.001) - cr * 0.002;',
      '  vec3 c = lin(vec3(0.60, 0.585, 0.55)) * (0.82 + 0.3 * n) * (0.93 + 0.14 * agg); c *= 1.0 - smoothstep(0.5, 0.82, st) * 0.26; c *= 1.0 - cr * 0.5;',
      '  c *= mix(0.86, 1.0, smoothstep(0.0, 0.08, jd));',
      '  s.col = mix(lin(vec3(0.20, 0.19, 0.17)), c, j); s.rough = 0.88; s.metal = 0.0; s.ao = mix(0.5, 1.0, j) * (1.0 - cr * 0.4); return s; }'
    ],
    pathB: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 4.0, 3.0, 0.6, 0.3, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 30.0, vec2(30.0)) - 0.5) * 0.008; float m = smoothstep(0.005, 0.014, jd);',
      '  float cl = fbm(uv * 26.0 + b.z * 7.0, vec2(26.0)), gr = fbm(uv * 120.0, vec2(120.0)), k = h21(vec2(b.z * 31.0, 2.0)), st = fbm(uv * 5.0 + 3.0, vec2(5.0));',
      '  s.h = m * (0.007 + cl * 0.003 + gr * 0.0008 + (b.z - 0.5) * 0.003);',
      '  vec3 c = lin(vec3(0.41, 0.435, 0.46)); c = mix(c, lin(vec3(0.46, 0.465, 0.46)), step(0.35, k)); c = mix(c, lin(vec3(0.445, 0.44, 0.44)), step(0.70, k)); c = mix(c, lin(vec3(0.47, 0.455, 0.43)), step(0.92, k));',
      '  c *= (0.8 + 0.36 * cl) * (0.93 + 0.14 * gr) * (1.0 - smoothstep(0.55, 0.85, st) * 0.2);',
      '  vec3 jc = mix(lin(vec3(0.20, 0.19, 0.16)), lin(vec3(0.19, 0.26, 0.11)), smoothstep(0.4, 0.7, st));',
      '  s.col = mix(jc, c, m); s.rough = mix(0.95, 0.72 + 0.2 * cl, m); s.metal = 0.0; s.ao = mix(0.5, 1.0, m); return s; }'
    ],
    bark: [
      'Surf surf(vec2 uv){ Surf s; float wx = fbm3(uv * vec2(5.0, 3.0), vec2(5.0, 3.0)) - 0.5; vec2 q = vec2(uv.x + wx * 0.05, uv.y); float f = ridge(vec2(q.x * 15.0, q.y * 2.0), vec2(15.0, 2.0)), g = ridge(vec2(q.x * 37.0 + 3.0, q.y * 6.0), vec2(37.0, 6.0)), f2 = fbm(vec2(uv.x * 90.0, uv.y * 22.0), vec2(90.0, 22.0)), cr = 1.0 - smoothstep(0.02, 0.10, abs(vn(vec2(q.x * 15.0, q.y * 11.0), vec2(15.0, 11.0)) - 0.5)), l = smoothstep(0.58, 0.78, fbm(uv * 5.0 + 4.0, vec2(5.0)));',
      '  float pl = smoothstep(0.42, 0.72, f) * mix(0.55, 1.0, smoothstep(0.4, 0.7, g)) * (1.0 - cr * 0.45); s.h = pl * 0.026 + f2 * 0.006 + g * 0.004;',
      '  vec3 c = mix(lin(vec3(0.12, 0.10, 0.085)), lin(vec3(0.355, 0.315, 0.27)), pl) * (0.62 + 0.76 * f2); c = mix(c, lin(vec3(0.38, 0.41, 0.33)), l * 0.42 * pl);',
      '  s.col = c; s.rough = 0.95; s.metal = 0.0; s.ao = 0.35 + 0.65 * pl; return s; }'
    ],
    brick: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; float rowi = floor(uv.y * 24.0); vec2 u2 = uv; vec3 b = blocks(u2, 24.0, 7.0, 0.06, 0.03, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 90.0, vec2(90.0)) - 0.5) * 0.004; float m = smoothstep(0.002, 0.0062, jd), k = h21(vec2(b.z * 57.0, 3.0)), gr = fbm(uv * 130.0, vec2(130.0)), face = fbm(uv * 30.0 + b.z * 11.0, vec2(30.0));',
      '  s.h = m * (0.0062 + (b.z - 0.5) * 0.0022 + gr * 0.0014 + face * 0.0016);',
      '  vec3 c = lin(vec3(0.52, 0.26, 0.19)); c = mix(c, lin(vec3(0.58, 0.31, 0.22)), step(0.3, k)); c = mix(c, lin(vec3(0.46, 0.22, 0.17)), step(0.55, k)); c = mix(c, lin(vec3(0.36, 0.20, 0.18)), step(0.78, k)); c = mix(c, lin(vec3(0.62, 0.38, 0.27)), step(0.92, k));',
      '  c *= (0.78 + 0.4 * face) * (0.9 + 0.2 * gr); float eff = smoothstep(0.62, 0.86, fbm(uv * vec2(6.0, 4.0) + 3.0, vec2(6.0, 4.0))); c = mix(c, lin(vec3(0.66, 0.56, 0.50)), eff * 0.22);',
      '  s.col = mix(lin(vec3(0.60, 0.57, 0.52)) * (0.72 + 0.4 * gr), c, m); s.rough = mix(0.97, 0.86, m); s.metal = 0.0; s.ao = mix(0.62, 1.0, smoothstep(0.0, 0.008, jd)); return s; }'
    ],
    brown: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 8.0, 4.0, 0.7, 0.25, ed, sz);',
      '  float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 50.0, vec2(50.0)) - 0.5) * 0.012; float m = smoothstep(0.003, 0.011, jd), gr = fbm(uv * 110.0, vec2(110.0)), face = fbm(uv * 12.0 + b.z * 19.0, vec2(12.0)), k = h21(vec2(b.z * 71.0, 4.0)), lay = fbm(uv * vec2(5.0, 60.0) + b.z * 7.0, vec2(5.0, 60.0));',
      '  s.h = m * (0.009 + (b.z - 0.5) * 0.007 + face * 0.013 + gr * 0.002 + lay * 0.002);',
      '  vec3 c = lin(vec3(0.44, 0.31, 0.245)); c = mix(c, lin(vec3(0.49, 0.35, 0.275)), step(0.35, k)); c = mix(c, lin(vec3(0.39, 0.275, 0.225)), step(0.65, k)); c = mix(c, lin(vec3(0.53, 0.40, 0.32)), step(0.88, k));',
      '  c *= (0.76 + 0.44 * face) * (0.9 + 0.2 * gr) * (0.93 + 0.14 * lay); s.col = mix(lin(vec3(0.40, 0.33, 0.28)) * (0.8 + 0.3 * gr), c, m); s.rough = 0.95; s.metal = 0.0; s.ao = mix(0.55, 1.0, smoothstep(0.0, 0.02, jd)) * (0.84 + 0.16 * face); return s; }'
    ],
    concrete: [
      'Surf surf(vec2 uv){ Surf s; vec2 g = fract(uv * vec2(2.0, 3.0)); vec2 e2 = min(g, 1.0 - g) * SIZE / vec2(2.0, 3.0); float jd = min(e2.x, e2.y), j = smoothstep(0.004, 0.012, jd);',
      '  float n = fbm(uv * 7.0, vec2(7.0)), gr = fbm(uv * 150.0, vec2(150.0)), st = fbm(uv * vec2(22.0, 2.0) + 5.0, vec2(22.0, 2.0)); vec2 ti = abs(g - 0.5) - vec2(0.3, 0.28); float hole = 1.0 - smoothstep(0.010, 0.016, length(ti * SIZE / vec2(2.0, 3.0)));',
      '  float pit = smoothstep(0.84, 0.93, vn(uv * 210.0, vec2(210.0))); s.h = j * 0.006 + n * 0.002 + gr * 0.0008 - pit * 0.002 - hole * 0.008;',
      '  vec3 c = lin(vec3(0.66, 0.645, 0.61)) * (0.8 + 0.34 * n) * (0.94 + 0.12 * gr); c *= 1.0 - smoothstep(0.5, 0.85, st) * 0.2; c *= (1.0 - pit * 0.25) * (1.0 - hole * 0.5) * mix(0.62, 1.0, j);',
      '  s.col = c; s.rough = 0.88; s.metal = 0.0; s.ao = mix(0.6, 1.0, j) * (1.0 - hole * 0.4); return s; }'
    ],
    marble: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 4.0, 1.7, 0.4, 0.0, ed, sz); float jd = min(ed.x, ed.y) * SIZE, m = smoothstep(0.0012, 0.0035, jd), n = fbm(uv * 5.0 + b.z * 13.0, vec2(5.0)), v = ridge(uv * 3.0 + vec2(n * 0.0) + b.z * 7.0, vec2(3.0)), gr = fbm(uv * 120.0, vec2(120.0)), st = fbm(uv * vec2(18.0, 2.0) + 9.0, vec2(18.0, 2.0));',
      '  s.h = m * 0.0022 + gr * 0.0004; vec3 c = lin(vec3(0.83, 0.82, 0.79)) * (0.88 + 0.18 * n); c = mix(c, lin(vec3(0.60, 0.61, 0.62)), smoothstep(0.72, 0.92, v) * 0.35); c *= 1.0 - smoothstep(0.5, 0.86, st) * 0.09;',
      '  s.col = c * mix(0.7, 1.0, m); s.rough = 0.56 + 0.2 * gr; s.metal = 0.0; s.ao = mix(0.7, 1.0, m); return s; }'
    ],
    // for places that ask for them (surfaces in place.js): a temple's great marble blocks, marble without a joint, polished
    // black granite plain and engraved with row on row of names (only their look, no real ones), and a pierced bronze screen
    yule: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 6.0, 3.0, 0.5, 0.0, ed, sz); float jd = min(ed.x, ed.y) * SIZE, m = smoothstep(0.0025, 0.007, jd), n = fbm(uv * 7.0 + b.z * 13.0, vec2(7.0)), v = ridge(vec2(uv.x * 6.0 + b.z * 7.0, uv.y * 9.0), vec2(6.0, 9.0)), gr = fbm(uv * 120.0, vec2(120.0)), st = fbm(uv * vec2(40.0, 3.0) + 9.0, vec2(40.0, 3.0)), lo = fbm(uv * 2.0 + 4.0, vec2(2.0));',
      '  s.h = m * 0.004 + gr * 0.0005 + (b.z - 0.5) * 0.0012; vec3 c = lin(vec3(0.845, 0.835, 0.81)) * (0.88 + 0.16 * n) * (0.95 + 0.1 * b.z) * (0.92 + 0.16 * lo); c = mix(c, lin(vec3(0.62, 0.62, 0.61)), smoothstep(0.76, 0.95, v) * 0.28); c *= 1.0 - smoothstep(0.5, 0.86, st) * 0.07;',
      '  s.col = c * mix(0.62, 1.0, m); s.rough = 0.72 + 0.16 * gr; s.metal = 0.0; s.ao = mix(0.7, 1.0, m); return s; }'
    ],
    smooth: [
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 4.0, vec2(4.0)), v = ridge(vec2(uv.x * 3.0, uv.y * 4.0) + 2.0, vec2(3.0, 4.0)), gr = fbm(uv * 220.0, vec2(220.0)), st = fbm(uv * vec2(26.0, 2.0) + 5.0, vec2(26.0, 2.0)); s.h = gr * 0.0004;',
      '  vec3 c = lin(vec3(0.85, 0.84, 0.815)) * (0.9 + 0.15 * n) * (0.97 + 0.06 * gr); c = mix(c, lin(vec3(0.66, 0.66, 0.66)), smoothstep(0.80, 0.96, v) * 0.22); c *= 1.0 - smoothstep(0.55, 0.9, st) * 0.07; s.col = c; s.rough = 0.55 + 0.16 * gr; s.metal = 0.0; s.ao = 1.0; return s; }'
    ],
    black: [
      'Surf surf(vec2 uv){ Surf s; float sp = vn(uv * 500.0, vec2(500.0)), n = fbm(uv * 3.0, vec2(3.0)); s.h = n * 0.0004; vec3 c = vec3(0.0125, 0.0132, 0.0145) * (0.8 + 0.5 * n) + vec3(0.03) * smoothstep(0.8, 0.95, sp); s.col = c; s.rough = 0.10 + 0.05 * n; s.metal = 0.0; s.ao = 1.0; return s; }'
    ],
    names: [
      'Surf surf(vec2 uv){ Surf s; float sp = vn(uv * 320.0, vec2(320.0)); vec3 c = vec3(0.0125, 0.0132, 0.0145) + vec3(0.02) * smoothstep(0.8, 0.95, sp); s.rough = 0.12; float R = 42.0, y = uv.y * R, r = floor(y), f = fract(y), x = uv.x * 78.0 + h21(vec2(r, 5.0)) * 9.0, id = floor(x);',
      '  float g1 = floor((id + h21(vec2(r, 9.0)) * 15.0) / 15.0), word = step(0.07, h21(vec2(mod(id, 78.0), r + 40.0))) * step(1.5, mod(id + floor(h21(vec2(r, 9.0)) * 15.0), 15.0)); vec2 q = vec2(fract(x), (f - 0.2) / 0.56); float k = h21(vec2(mod(id, 78.0) * 3.0, r + 7.0)), k2 = h21(vec2(mod(id, 78.0) * 5.0, r + 17.0));',
      '  float stem = step(abs(q.x - 0.26), 0.1), bar = step(abs(q.y - (k < 0.3 ? 0.92 : k < 0.6 ? 0.5 : 0.08)), 0.1) * step(0.16, q.x) * step(q.x, 0.8), st2 = step(abs(q.x - 0.72), 0.1) * step(0.45, k2), dg = step(abs(q.x - mix(0.26, 0.72, q.y)), 0.11) * step(k2, 0.3); float a = clamp(max(max(stem, bar), max(st2, dg)), 0.0, 1.0) * step(0.0, q.y) * step(q.y, 1.0) * word;',
      '  float pj = min(uv.x, 1.0 - uv.x) * SIZE; a *= step(0.03, pj); float j = smoothstep(0.0008, 0.0022, pj); s.col = mix(c, lin(vec3(0.52, 0.52, 0.51)), a * 0.85) * mix(0.3, 1.0, j); s.rough = mix(s.rough, 0.85, a); s.h = -a * 0.0004 + j * 0.0008; s.metal = 0.0; s.ao = 1.0; return s; }'
    ],
    pale: [   // pale granite, a touch of pink in it, in big slabs
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 4.0, 2.0, 0.0, 0.0, ed, sz); float jd = min(ed.x, ed.y) * SIZE, m = smoothstep(0.002, 0.006, jd), sp = fbm3(uv * 150.0, vec2(150.0)), sp2 = fbm3(uv * 110.0 + 9.0, vec2(110.0)), n = fbm(uv * 4.0 + b.z * 5.0, vec2(4.0)), st = fbm(uv * vec2(9.0, 7.0) + 3.0, vec2(9.0, 7.0));',
      '  s.h = m * 0.0035 + sp * 0.0004; vec3 c = lin(vec3(0.735, 0.695, 0.665)); c = mix(c, lin(vec3(0.84, 0.81, 0.79)), smoothstep(0.5, 0.8, sp) * 0.6); c = mix(c, lin(vec3(0.42, 0.39, 0.385)), smoothstep(0.62, 0.8, sp2) * 0.42); c *= 0.74 * (0.84 + 0.26 * n) * (0.88 + 0.22 * b.z) * mix(0.42, 1.0, m); c *= 1.0 - smoothstep(0.50, 0.82, st) * 0.18;',
      '  s.col = c; s.rough = 0.80 + 0.12 * sp; s.metal = 0.0; s.ao = mix(0.65, 1.0, m); return s; }'
    ],
    patina: [   // sheet copper, green from the weather: darker where the rain runs, with the seams between the sheets just showing
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 6.0, 4.0, 0.55, 0.4, ed, sz); float jd = min(ed.x, ed.y) * SIZE, seam = 1.0 - smoothstep(0.004, 0.022, jd), n = fbm(uv * 5.0, vec2(5.0)), fine = fbm(uv * 90.0, vec2(90.0)), run = fbm(uv * vec2(30.0, 3.0), vec2(30.0, 3.0)), run2 = fbm(uv * vec2(90.0, 6.0) + 4.0, vec2(90.0, 6.0));',
      '  s.h = n * 0.02 + fine * 0.0016 - seam * 0.004 + (b.z - 0.5) * 0.003; vec3 c = mix(lin(vec3(0.44, 0.605, 0.535)), lin(vec3(0.60, 0.745, 0.665)), clamp(n * 0.8 + run * 0.5 - 0.15, 0.0, 1.0)); c = mix(c, lin(vec3(0.28, 0.32, 0.265)), smoothstep(0.54, 0.76, run) * 0.5); c = mix(c, lin(vec3(0.72, 0.83, 0.765)), smoothstep(0.55, 0.8, run2) * 0.4);',
      '  s.col = c * (0.93 + 0.14 * b.z) * (0.9 + 0.2 * fine) * (1.0 - seam * 0.3); s.rough = 0.74 + 0.12 * fine; s.metal = 0.0; s.ao = 1.0 - seam * 0.25; return s; }'
    ],
    ashlar: [   // big granite blocks left rough on the face, a hundred and more winters old
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 8.0, 3.0, 0.6, 0.0, ed, sz); float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 48.0, vec2(48.0)) - 0.5) * 0.014, m = smoothstep(0.004, 0.016, jd), face = fbm(uv * 22.0 + b.z * 31.0, vec2(22.0)), chip = ridge(uv * vec2(26.0, 20.0) + b.z * 7.0, vec2(26.0, 20.0)), gr = vn(uv * 520.0, vec2(520.0)), k = h21(vec2(b.z * 67.0, 4.0));',
      '  s.h = m * (0.014 + face * 0.034 + chip * 0.012 + (b.z - 0.5) * 0.01) + gr * 0.0008; vec3 c = mix(lin(vec3(0.505, 0.49, 0.46)), lin(vec3(0.66, 0.635, 0.59)), b.z); c = mix(c, lin(vec3(0.60, 0.515, 0.455)), step(0.72, k) * 0.7); c = mix(c, lin(vec3(0.42, 0.42, 0.405)), step(k, 0.2) * 0.8);',
      '  float run = fbm(uv * vec2(24.0, 2.0) + 5.0, vec2(24.0, 2.0)); c *= (0.80 + 0.36 * face) * (0.88 + 0.2 * gr) * (0.9 + 0.16 * chip) * (1.0 - 0.3 * smoothstep(0.52, 0.8, run)); s.col = mix(lin(vec3(0.60, 0.58, 0.54)) * (0.75 + 0.3 * gr), c, m); s.rough = 0.92; s.metal = 0.0; s.ao = mix(0.5, 1.0, smoothstep(0.0, 0.03, jd)) * (0.8 + 0.2 * face); return s; }'
    ],
    steel: [   // cast steel, left out in the weather
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 5.0, vec2(5.0)), gr = fbm(uv * 60.0, vec2(60.0)), st = fbm(uv * vec2(16.0, 2.0) + 3.0, vec2(16.0, 2.0)); s.h = gr * 0.0012 + n * 0.0006; s.col = vec3(0.50, 0.51, 0.52) * (0.78 + 0.34 * n) * (0.9 + 0.2 * gr) * (1.0 - 0.3 * smoothstep(0.5, 0.85, st)); s.rough = 0.46 + 0.2 * gr; s.metal = 0.72; s.ao = 0.8 + 0.2 * gr; return s; }'
    ],
    lattice: [
      'float leafy(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p) - 0.5; float a = (h21(mod(i, per)) - 0.5) * 1.2 + 0.785; f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f; return smoothstep(0.46, 0.30, length(f * vec2(1.0, 1.9))); }',
      'Surf surf(vec2 uv){ Surf s; vec2 g = fract(uv * vec2(2.0, 2.0)), e2 = min(g, 1.0 - g) * SIZE / 2.0; float fr = 1.0 - smoothstep(0.028, 0.040, min(e2.x, e2.y)); float a = leafy(uv * vec2(18.0, 14.0), vec2(18.0, 14.0)), b = leafy(uv * vec2(14.0, 18.0) + 0.5, vec2(14.0, 18.0)), rg = 1.0 - smoothstep(0.03, 0.055, abs(length((g - 0.5) * vec2(1.0, 1.0)) - 0.30)), v = smoothstep(0.10, 0.04, abs(fract(g.x * 4.0 + sin(g.y * 12.566) * 0.35) - 0.5) - 0.02);',
      '  float solid = clamp(max(max(a, b * 0.95), max(fr, max(rg, v * 0.9))), 0.0, 1.0), n = fbm(uv * 6.0, vec2(6.0)); s.h = solid * 0.012; vec3 c = lin(vec3(0.52, 0.375, 0.25)) * (0.8 + 0.4 * n); s.col = mix(vec3(0.012, 0.010, 0.009), c, solid); s.rough = mix(0.9, 0.42 + 0.14 * n, solid); s.metal = 0.55 * solid; s.ao = mix(0.35, 1.0, solid); return s; }'
    ],
    rivet: [   // iron plates under many coats of paint: rivets in rows up both edges of each strip, a cover plate now and then; the tint is the paint
      'Surf surf(vec2 uv){ Surf s; float x = fract(uv.x * 4.0) * SIZE * 0.25, e = min(x, SIZE * 0.25 - x), jy = min(fract(uv.y + 0.5), 1.0 - fract(uv.y + 0.5)) * SIZE; vec2 q = vec2(e - 0.055, (fract(uv.y * 14.0) - 0.5) / 14.0 * SIZE); float r = sqrt(max(0.0, 1.0 - dot(q, q) / 0.00030));',
      '  vec2 q2 = vec2((fract(uv.x * 16.0) - 0.5) / 16.0 * SIZE, jy - 0.06); float r2 = sqrt(max(0.0, 1.0 - dot(q2, q2) / 0.00030)); r = max(r, r2); float pl = 1.0 - smoothstep(0.118, 0.123, jy), an = 1.0 - smoothstep(0.100, 0.105, e), n = fbm(uv * 5.0, vec2(5.0)), n2 = fbm(uv * 40.0, vec2(40.0)), st = fbm(uv * vec2(22.0, 2.0) + 3.0, vec2(22.0, 2.0));',
      '  s.h = r * 0.011 + max(pl, an) * 0.006 + n2 * 0.0008; vec3 c = lin(vec3(0.86)) * (0.84 + 0.22 * n) * (0.95 + 0.1 * n2) * (1.0 - smoothstep(0.55, 0.85, st) * 0.20); c = mix(c, c * vec3(0.92, 0.82, 0.70), smoothstep(0.62, 0.8, n2) * 0.4);',
      '  s.col = c; s.rough = 0.44 + 0.22 * n; s.metal = 0.0; s.ao = mix(1.0, 0.62, (1.0 - smoothstep(0.0, 0.5, r)) * (step(length(q), 0.026) + step(length(q2), 0.026)) * 0.8) * mix(1.0, 0.75, smoothstep(0.112, 0.105, e) * smoothstep(0.098, 0.105, e)); return s; }'
    ],
    zinc: [   // sheets of zinc with standing seams, gone dull and pale in the weather
      'Surf surf(vec2 uv){ Surf s; float x = fract(uv.x * 4.0), d = abs(x - 0.5) * SIZE * 0.25, k = h21(vec2(mod(floor(uv.x * 4.0 + 0.5), 4.0), 3.0)), ly = fract(uv.y + k), lp = min(ly, 1.0 - ly) * SIZE, n = fbm(uv * 5.0, vec2(5.0)), n2 = fbm(uv * 26.0, vec2(26.0)), st = fbm(uv * vec2(26.0, 2.0) + k * 5.0, vec2(26.0, 2.0)); float seam = 1.0 - smoothstep(0.012, 0.016, d), lap = smoothstep(0.0, 0.008, lp);',
      '  s.h = seam * 0.032 + n * 0.004 + step(0.5, ly) * 0.002 * lap; vec3 c = lin(vec3(0.465, 0.495, 0.53)) * (0.78 + 0.38 * n) * (0.92 + 0.16 * n2) * (0.93 + 0.14 * k); c = mix(c, lin(vec3(0.62, 0.645, 0.665)), smoothstep(0.52, 0.8, st) * 0.36); c = mix(c, c * vec3(0.78, 0.74, 0.68), smoothstep(0.60, 0.82, n2 * 0.5 + n * 0.5) * 0.5); c *= mix(0.62, 1.0, lap);',
      '  s.col = c; s.rough = 0.60 + 0.24 * n2; s.metal = 0.10; s.ao = mix(1.0, 0.62, smoothstep(0.030, 0.017, d) * (1.0 - seam)); return s; }'
    ],
    setts: [   // small granite blocks in rows, worn round at the edges, sand in the joints
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec2 wv = uv + (vec2(fbm(uv * 3.0, vec2(3.0)), fbm(uv * 3.0 + 7.0, vec2(3.0))) - 0.5) * 0.012; vec3 b = blocks(wv, 14.0, 18.0, 0.5, 0.0, ed, sz); vec2 q = min(b.xy, 1.0 - b.xy); float jd = min(ed.x, ed.y) * SIZE + (vn(uv * 90.0, vec2(90.0)) - 0.5) * 0.008, m = smoothstep(0.003, 0.012, jd), k = h21(vec2(b.z * 91.0, 7.0)), gr = vn(uv * 420.0, vec2(420.0)), n = fbm(uv * 5.0, vec2(5.0)), face = fbm(uv * 60.0 + b.z * 9.0, vec2(60.0));',
      '  float dome = smoothstep(0.0, 0.05, jd); s.h = dome * 0.014 + (b.z - 0.5) * 0.006 + face * 0.003; vec3 c = mix(lin(vec3(0.43, 0.42, 0.41)), lin(vec3(0.555, 0.54, 0.52)), b.z); c = mix(c, lin(vec3(0.54, 0.475, 0.43)), step(0.86, k) * 0.45); c = mix(c, lin(vec3(0.39, 0.40, 0.415)), step(k, 0.2) * 0.5); c *= (0.8 + 0.34 * n) * (0.86 + 0.2 * gr) * (0.86 + 0.24 * face);',
      '  s.col = mix(lin(vec3(0.34, 0.31, 0.265)) * (0.7 + 0.5 * gr), c, m); s.rough = 0.78 + 0.1 * face; s.metal = 0.0; s.ao = mix(0.42, 1.0, smoothstep(0.0, 0.03, jd)); return s; }'
    ],
    gravelled: [   // fine pale gravel rolled into sand, the way Paris lays its park walks
      'Surf surf(vec2 uv){ Surf s; vec2 g = uv * 130.0, id = mod(floor(g), 130.0); float k = h21(id), peb = smoothstep(0.42, 0.2, length(fract(g) - 0.5 - (vec2(h21(id + 9.0), h21(id + 21.0)) - 0.5) * 0.3)) * step(0.5, h21(id + 4.0)), n = fbm(uv * 4.0, vec2(4.0)), n2 = fbm(uv * 60.0, vec2(60.0)), sp = vn(uv * 400.0, vec2(400.0)); s.h = peb * 0.005 * (0.5 + k) + sp * 0.0016 + n * 0.004;',
      '  vec3 c = lin(vec3(0.765, 0.705, 0.60)) * (0.84 + 0.24 * n) * (0.88 + 0.2 * n2) * (0.9 + 0.2 * sp); c = mix(c, mix(lin(vec3(0.62, 0.585, 0.53)), lin(vec3(0.85, 0.82, 0.75)), k), peb * 0.75); s.col = c; s.rough = 0.95; s.metal = 0.0; s.ao = 0.72 + 0.28 * max(peb, sp); return s; }'
    ],
    rubble: [
      'Surf surf(vec2 uv){ Surf s; float a = fbm(uv * 6.0, vec2(6.0)), r1 = ridge(uv * vec2(5.0, 3.0), vec2(5.0, 3.0)), r2 = ridge(uv * vec2(14.0, 9.0) + 3.0, vec2(14.0, 9.0)), gr = vn(uv * 420.0, vec2(420.0)), sp = vn(uv * 300.0 + 9.0, vec2(300.0)); s.h = r1 * 0.05 + r2 * 0.018 + a * 0.02 + gr * 0.0012;',
      '  vec3 c = mix(lin(vec3(0.72, 0.665, 0.60)), lin(vec3(0.83, 0.79, 0.73)), a) * (0.86 + 0.2 * gr) * (0.80 + 0.24 * r1); c = mix(c, lin(vec3(0.52, 0.47, 0.43)), smoothstep(0.82, 0.95, sp) * 0.5); s.col = c; s.rough = 0.9; s.metal = 0.0; s.ao = 0.72 + 0.28 * r1; return s; }'
    ],
    stucco: [
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 4.0, vec2(4.0)), gr = fbm(uv * 160.0, vec2(160.0)), l = fbm(uv * 34.0, vec2(34.0)), st = fbm(uv * vec2(20.0, 2.0) + 2.0, vec2(20.0, 2.0)); s.h = gr * 0.0022 + l * 0.0018 + n * 0.001;',
      '  vec3 c = lin(vec3(0.86, 0.84, 0.79)) * (0.86 + 0.24 * n) * (0.92 + 0.14 * gr); c *= 1.0 - smoothstep(0.52, 0.85, st) * 0.15; s.col = c; s.rough = 0.93; s.metal = 0.0; s.ao = 0.85 + 0.15 * l; return s; }'
    ],
    clap: [
      'Surf surf(vec2 uv){ Surf s; float y = uv.y * 13.0, r = floor(y), f = fract(y), off = h21(vec2(mod(r, 13.0), 4.0)); float x = fract(uv.x * 0.999 + off), bt = smoothstep(0.0, 0.003, min(x, 1.0 - x)); float gr = fbm(vec2(uv.x * 9.0, uv.y * 130.0), vec2(9.0, 130.0)), n = fbm(uv * 5.0, vec2(5.0));',
      '  s.h = (1.0 - f) * 0.012 * bt + gr * 0.0006; vec3 c = lin(vec3(0.88, 0.87, 0.83)) * (0.9 + 0.13 * n) * (0.95 + 0.08 * gr); c *= mix(0.52, 1.0, smoothstep(0.0, 0.10, f)) * mix(0.8, 1.0, bt); s.col = c; s.rough = 0.58; s.metal = 0.0; s.ao = mix(0.5, 1.0, smoothstep(0.0, 0.16, f)); return s; }'
    ],
    shingle: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 16.0, 10.0, 0.3, 0.0, ed, sz); float gap = smoothstep(0.001, 0.005, ed.x * SIZE), gr = vn(uv * 420.0, vec2(420.0)), k = h21(vec2(b.z * 37.0, 2.0)), n = fbm(uv * 3.0, vec2(3.0));',
      '  s.h = gap * 0.004 * (1.0 - b.y) + gr * 0.0014; vec3 c = mix(lin(vec3(0.29, 0.28, 0.27)), lin(vec3(0.39, 0.37, 0.345)), k); c = mix(c, lin(vec3(0.33, 0.30, 0.26)), step(0.8, k)); c *= (0.8 + 0.4 * gr) * (0.82 + 0.34 * n) * mix(0.62, 1.0, smoothstep(0.0, 0.14, b.y)) * mix(0.75, 1.0, gap);',
      '  s.col = c; s.rough = 0.95; s.metal = 0.0; s.ao = mix(0.6, 1.0, smoothstep(0.0, 0.12, b.y)); return s; }'
    ],
    gravel: [
      'Surf surf(vec2 uv){ Surf s; float a = vn(uv * 150.0, vec2(150.0)), b = vn(uv * 90.0 + 7.0, vec2(90.0)), c2 = vn(uv * 260.0 + 3.0, vec2(260.0)), n = fbm(uv * 4.0, vec2(4.0)); float h = max(a * a, b * b * 0.9); s.h = h * 0.010 + c2 * 0.002;',
      '  vec3 c = mix(lin(vec3(0.38, 0.36, 0.33)), lin(vec3(0.70, 0.66, 0.59)), smoothstep(0.1, 0.9, a * 0.6 + c2 * 0.4)); c = mix(c, lin(vec3(0.52, 0.42, 0.34)), step(0.72, b) * 0.5); c *= (0.8 + 0.36 * n) * (0.5 + 0.6 * smoothstep(0.0, 0.5, h)); s.col = c; s.rough = 0.95; s.metal = 0.0; s.ao = 0.5 + 0.5 * smoothstep(0.0, 0.4, h); return s; }'
    ],
    granite: [
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 4.0, 2.0, 0.0, 0.0, ed, sz); float jd = min(ed.x, ed.y) * SIZE, m = smoothstep(0.003, 0.007, jd), sp = vn(uv * 420.0, vec2(420.0)), sp2 = vn(uv * 300.0 + 9.0, vec2(300.0)), n = fbm(uv * 6.0 + b.z * 5.0, vec2(6.0));',
      '  s.h = m * 0.004 + sp * 0.0004; vec3 c = lin(vec3(0.47, 0.40, 0.355)); c = mix(c, lin(vec3(0.62, 0.54, 0.48)), smoothstep(0.6, 0.8, sp)); c = mix(c, lin(vec3(0.24, 0.21, 0.20)), smoothstep(0.68, 0.8, sp2)); c *= (0.88 + 0.22 * n) * (0.93 + 0.14 * b.z) * mix(0.5, 1.0, m);',
      '  s.col = c; s.rough = 0.62 + 0.2 * sp; s.metal = 0.0; s.ao = mix(0.6, 1.0, m); return s; }'
    ],
    glass: [   // leaded lights, for windows made in full
      'Surf surf(vec2 uv){ Surf s; vec2 p = uv * vec2(8.0, 5.0), id = floor(p), f = fract(p); float d = min(min(f.x, 1.0 - f.x) / 8.0, min(f.y, 1.0 - f.y) / 5.0) * SIZE, a = h21(id + 40.0), b = h21(id + 91.0), c = h21(id + 143.0), came = 1.0 - smoothstep(0.004, 0.0068, d);',
      '  s.h = mix(dot(f - 0.5, vec2(a, b) - 0.5) * 0.0085, 0.004, came); s.col = mix(mix(vec3(0.075, 0.09, 0.10), vec3(0.11, 0.115, 0.095), c) * (0.7 + 0.6 * a), vec3(0.05), came); s.rough = mix(0.05 + 0.12 * b * b, 0.7, came); s.metal = (1.0 - came) * 0.62; s.ao = 1.0; return s; }'
    ],
    pane: [
      'Surf surf(vec2 uv){ Surf s; float w = fbm3(uv * 3.0, vec2(3.0)); s.h = w * 0.0022; s.col = vec3(0.06, 0.075, 0.082) * (0.85 + 0.3 * w); s.rough = 0.045 + 0.05 * w; s.metal = 0.62; s.ao = 1.0; return s; }'
    ],
    panel: [
      'Surf surf(vec2 uv){ Surf s; vec2 g = fract(uv * vec2(2.0, 4.0)); vec2 e2 = min(g, 1.0 - g) * SIZE / vec2(2.0, 4.0); float jd = min(e2.x, e2.y), j = smoothstep(0.003, 0.007, jd); vec2 id = mod(floor(uv * vec2(2.0, 4.0)), vec2(2.0, 4.0)); float k = h21(id + 5.0), n = fbm(uv * 3.0 + k * 9.0, vec2(3.0)), br = fbm(vec2(uv.x * 4.0, uv.y * 180.0), vec2(4.0, 180.0));',
      '  s.h = j * 0.006 + dot(g - 0.5, vec2(k - 0.5, h21(id + 9.0) - 0.5)) * 0.006 + n * 0.0014 + br * 0.0001; s.col = vec3(0.56, 0.57, 0.58) * (0.86 + 0.16 * k) * (0.95 + 0.08 * n) * mix(0.35, 1.0, j); s.rough = 0.34 + 0.12 * br + 0.08 * k; s.metal = 0.9 * j; s.ao = mix(0.6, 1.0, j); return s; }'
    ],
    asphalt: [
      'Surf surf(vec2 uv){ Surf s; float a = vn(uv * 380.0, vec2(380.0)), b = vn(uv * 240.0 + 3.0, vec2(240.0)), n = fbm(uv * 4.0, vec2(4.0)), n2 = fbm(uv * 14.0, vec2(14.0)); float cr = 1.0 - smoothstep(0.0, 0.010, abs(ridge(uv * 4.0 + 2.0, vec2(4.0)) - 0.6)); cr *= smoothstep(0.52, 0.7, fbm(uv * 3.0 + 11.0, vec2(3.0)));',
      '  s.h = a * 0.003 + b * 0.002 - cr * 0.004; vec3 c = mix(lin(vec3(0.25, 0.25, 0.255)), lin(vec3(0.43, 0.425, 0.415)), a * 0.5 + b * 0.3); c *= (0.8 + 0.36 * n) * (0.9 + 0.2 * n2) * (1.0 - cr * 0.55); s.col = c; s.rough = 0.9; s.metal = 0.0; s.ao = 0.7 + 0.3 * a - cr * 0.3; return s; }'
    ],
    leaves: [   // fallen leaves, scattered: ao says in what order they landed, so a thin fall shows only the last ones
      'float leafAt(vec2 uv, float n, float sd, out vec3 c, out float shade){ vec2 g = uv * n, i0 = floor(g); float best = 0.0; c = vec3(0.0); shade = 1.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 i = i0 + vec2(float(x), float(y)), w = mod(i, n) + sd; float a = h21(w), b = h21(w + 51.0), d = h21(w + 97.0), e = h21(w + 143.0); vec2 p = g - i - vec2(a, b); float th = d * 6.2832, cs = cos(th), sn = sin(th); p = mat2(cs, -sn, sn, cs) * p; p.y *= 1.0 + e * 0.5; float r = length(p), t = atan(p.x, p.y); float maple = 0.40 + 0.17 * cos(t * 5.0) + 0.05 * cos(t * 15.0) - 0.10 * smoothstep(2.5, 3.14, abs(t)), oval = 0.26 / sqrt(pow(sin(t) / 0.55, 2.0) + pow(cos(t) / 1.05, 2.0)) * 1.6; float edge = mix(maple, oval, step(0.5, e)) * (0.75 + 0.35 * a);',
      '  if (r < edge && e * 0.999 + 0.001 > best) { best = e * 0.999 + 0.001; float vein = smoothstep(0.0, 0.03, abs(p.x)) * (0.85 + 0.15 * smoothstep(0.1, 0.3, abs(fract(t * 0.8 + r * 3.0) - 0.5))); c = b < 0.3 ? vec3(0.50, 0.27, 0.05) : b < 0.55 ? vec3(0.40, 0.17, 0.045) : b < 0.75 ? vec3(0.27, 0.15, 0.07) : b < 0.9 ? vec3(0.55, 0.38, 0.09) : vec3(0.38, 0.08, 0.035); c *= (0.65 + 0.6 * d) * mix(0.72, 1.0, vein); shade = smoothstep(edge, edge * 0.7, r); } } return best; }',
      'Surf surf(vec2 uv){ Surf s; vec3 c1, c2; float h1, h2; float a = leafAt(uv, 26.0, 3.0, c1, h1), b = leafAt(uv + 0.37, 34.0, 400.0, c2, h2) * 0.97; s.col = a > b ? c1 : c2; s.ao = max(a, b); float k = a > b ? h1 : h2; s.h = s.ao > 0.0 ? 0.004 + 0.006 * k + s.ao * 0.006 : 0.0; s.rough = 0.8; s.metal = 0.0; return s; }'
    ],
    mulch: [
      'Surf surf(vec2 uv){ Surf s; float a = ridge(vec2(uv.x * 60.0 + uv.y * 25.0, uv.y * 26.0 - uv.x * 0.0), vec2(85.0, 26.0)), b = ridge(vec2(uv.x * 24.0, uv.y * 70.0 + uv.x * 31.0) + 5.0, vec2(24.0, 101.0)), n = fbm(uv * 6.0, vec2(6.0)), sp = vn(uv * 300.0, vec2(300.0)); float h = max(a, b);',
      '  s.h = h * 0.014 + sp * 0.002; vec3 c = mix(lin(vec3(0.17, 0.125, 0.09)), lin(vec3(0.40, 0.30, 0.215)), smoothstep(0.5, 0.95, h) * (0.4 + 0.6 * sp)); c *= 0.72 + 0.5 * n; s.col = c; s.rough = 0.97; s.metal = 0.0; s.ao = 0.45 + 0.55 * smoothstep(0.4, 0.8, h); return s; }'
    ],
    turf: [
      'Surf surf(vec2 uv){ Surf s; float a = fbm(vec2(uv.x * 300.0, uv.y * 180.0), vec2(300.0, 180.0)), n = fbm(uv * 5.0, vec2(5.0)), sp = vn(uv * 512.0, vec2(512.0)); s.h = a * 0.006; vec3 c = mix(lin(vec3(0.16, 0.30, 0.10)), lin(vec3(0.27, 0.43, 0.15)), a) * (0.84 + 0.28 * n) * (0.9 + 0.2 * sp); s.col = c; s.rough = 0.85; s.metal = 0.0; s.ao = 0.75 + 0.25 * a; return s; }'
    ],
    pave: [
      'Surf surf(vec2 uv){ Surf s; vec2 q = uv * 8.0; vec2 c = floor(q); vec2 f = fract(q); float flip = mod(c.x + c.y, 2.0); vec2 g = flip > 0.5 ? vec2(f.x, fract(f.y * 2.0)) : vec2(fract(f.x * 2.0), f.y); vec2 g2 = flip > 0.5 ? vec2(1.0, 0.5) : vec2(0.5, 1.0); vec2 e2 = min(g, 1.0 - g) * g2 * SIZE / 8.0; float jd = min(e2.x, e2.y), m = smoothstep(0.002, 0.006, jd); vec2 id = mod(c, 8.0) * 2.0 + (flip > 0.5 ? vec2(0.0, step(0.5, f.y)) : vec2(step(0.5, f.x), 0.0)); float k = h21(id + 31.0), gr = fbm(uv * 120.0, vec2(120.0)), n = fbm(uv * 5.0, vec2(5.0));',
      '  s.h = m * (0.006 + (k - 0.5) * 0.003 + gr * 0.001); vec3 col = mix(lin(vec3(0.45, 0.25, 0.19)), lin(vec3(0.57, 0.34, 0.26)), k); col = mix(col, lin(vec3(0.38, 0.28, 0.25)), step(0.8, k)); col *= (0.8 + 0.35 * n) * (0.9 + 0.2 * gr); s.col = mix(lin(vec3(0.33, 0.30, 0.25)), col, m); s.rough = 0.88; s.metal = 0.0; s.ao = mix(0.55, 1.0, m); return s; }'
    ]
  };

  // loose stones on a square, n cells across: how high the stone at a point stands (0 where there is none), and a number of its own for each
  const STONES = 'float stones(vec2 uv, float n, float sd, float dens, out float id){ vec2 g = uv * n, i0 = floor(g); float best = 0.0; id = 0.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 i = i0 + vec2(float(x), float(y)), w = mod(i, n) + sd; float a = h21(w), b = h21(w + 51.0), c = h21(w + 97.0), e = h21(w + 143.0); if (c > dens) continue; vec2 p = g - i - vec2(a, b); float th = e * 6.2832, cs = cos(th), sn = sin(th); p = mat2(cs, -sn, sn, cs) * p; p.y *= 1.0 + fract(e * 7.0) * 0.9; float t = atan(p.y, p.x), r = length(p) * (1.0 + 0.13 * sin(t * 3.0 + e * 40.0) + 0.09 * sin(t * 5.0 + e * 90.0)), R = 0.13 + 0.34 * fract(c * 331.0); float d = sqrt(clamp((1.0 - r / R) * 2.4, 0.0, 1.0)) * R * 2.0; if (d > best) { best = d; id = fract(e * 13.0 + a); } } return best; }';
  // cracks running across rock, wd of a square wide
  const CRACK = 'float crack(vec2 uv, float n, float wd, float sd){ vec2 q = uv * n + (vec2(fbm3(uv * n * 3.0 + sd, vec2(n * 3.0)), fbm3(uv * n * 3.0 + sd + 9.0, vec2(n * 3.0))) - 0.5) * 0.28, i0 = floor(q); float d1 = 9.0, d2 = 9.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 i = i0 + vec2(float(x), float(y)), w = mod(i, n) + sd; float d = length(q - i - vec2(h21(w), h21(w + 51.0))); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } float part = smoothstep(0.52, 0.66, fbm3(uv * n + sd * 7.0, vec2(n))); return (1.0 - smoothstep(0.0, wd * (0.4 + 1.2 * part), d2 - d1)) * part; }',
    PITS = STONES + '\nfloat pits(vec2 uv, float n, float sd, float dens){ float id, d = stones(uv, n, sd, dens, id); return smoothstep(0.0, 0.5, d) * (0.4 + 0.6 * id); }';
  Object.assign(SURF, {
    // ---- Rome
    travertine: [   // big blocks of warm grey stone laid dry, full of long natural pores, black where the rain never washes, with ragged holes at the joints where the iron was dug out
      'float holes(vec2 uv, vec2 n, float dens, float sd){ vec2 g = uv * n, i0 = floor(g); float best = 0.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 i = i0 + vec2(float(x), float(y)), w = mod(i, n) + sd; if (h21(w + 31.0) > dens) continue; vec2 p = (g - i - 0.25 - 0.5 * vec2(h21(w), h21(w + 7.0))) / n * SIZE; float a = atan(p.y, p.x), k = h21(w + 17.0), r = 0.035 + 0.085 * k * k; r *= 1.0 + 0.16 * sin(a * 2.0 + k * 40.0) + 0.10 * sin(a * 3.0 + k * 90.0) + 0.9 * (vn(uv * 90.0, vec2(90.0)) - 0.5); p.x *= mix(0.7, 1.4, h21(w + 23.0)); best = max(best, 1.0 - smoothstep(r * 0.72, r, length(p))); } return best; }',
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 8.0, 3.0, 0.75, 0.16, ed, sz); float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 60.0, vec2(60.0)) - 0.5) * 0.024, m = smoothstep(0.0, 0.012, jd), k = h21(vec2(b.z * 77.0, 5.0)), gr = vn(uv * 480.0, vec2(480.0)), face = fbm(uv * 14.0 + b.z * 21.0, vec2(14.0));',
      '  float bed = fbm(uv * vec2(10.0, 90.0) + b.z * 9.0, vec2(10.0, 90.0)), por = smoothstep(0.60, 0.74, fbm(uv * vec2(52.0, 230.0) + b.z * 3.0, vec2(52.0, 230.0))) * smoothstep(0.38, 0.62, fbm(uv * vec2(7.0, 26.0) + 4.0, vec2(7.0, 26.0))), hz = smoothstep(0.34, 0.62, fbm(uv * 3.0 + 21.0, vec2(3.0))), hl = max(holes(uv + vec2(0.0, 0.004), vec2(6.0, 8.0), 0.06 + 0.20 * hz, 5.0), holes(uv, vec2(11.0, 20.0), 0.05, 61.0) * 0.8) * (0.55 + 0.45 * hz), chip = smoothstep(0.62, 0.8, ridge(uv * 9.0 + b.z, vec2(9.0))) * (1.0 - smoothstep(0.02, 0.12, jd));',
      '  s.h = m * (0.020 + (b.z - 0.5) * 0.016 + face * 0.012 + bed * 0.004) - por * 0.010 - hl * 0.075 - chip * 0.022 + gr * 0.001;',
      '  vec3 c = mix(lin(vec3(0.74, 0.69, 0.61)), lin(vec3(0.83, 0.785, 0.70)), b.z); c = mix(c, lin(vec3(0.78, 0.71, 0.60)), step(0.66, k) * 0.8); c = mix(c, lin(vec3(0.62, 0.575, 0.505)), step(k, 0.2) * 0.8); c *= (0.80 + 0.36 * face) * (0.88 + 0.22 * bed) * (0.92 + 0.14 * gr);',
      '  float run = fbm(uv * vec2(18.0, 2.0) + 5.0, vec2(18.0, 2.0)), soot = smoothstep(0.50, 0.80, run) * 0.40 + smoothstep(0.52, 0.8, fbm(uv * 3.0 + 9.0, vec2(3.0))) * 0.26; c *= 1.0 - soot; c = mix(c, c * vec3(0.92, 0.84, 0.72), smoothstep(0.55, 0.8, fbm(uv * 5.0 + 2.0, vec2(5.0))) * 0.6);',
      '  c *= mix(0.52, 1.0, m) * (1.0 - por * 0.42); c = mix(c, lin(vec3(0.26, 0.22, 0.175)), hl * 0.8); s.col = c; s.rough = 0.92; s.metal = 0.0; s.ao = mix(0.42, 1.0, smoothstep(0.0, 0.03, jd)) * (1.0 - hl * 0.6) * (1.0 - por * 0.3); return s; }'
    ],
    romanbrick: [   // long flat bricks, hardly thicker than the mortar between them, from yellow to dark red
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec2 wv = uv + (vec2(fbm3(uv * 5.0, vec2(5.0)), fbm3(uv * 5.0 + 7.0, vec2(5.0))) - 0.5) * 0.006; vec3 b = blocks(wv, 30.0, 6.0, 0.7, 0.25, ed, sz); float gr = fbm(uv * 150.0, vec2(150.0)), face = fbm(uv * 36.0 + b.z * 11.0, vec2(36.0)), jd = min(ed.x * 1.4, ed.y) * SIZE + (gr - 0.5) * 0.008, wear = fbm(uv * 4.0 + 3.0, vec2(4.0)), m = smoothstep(0.005, 0.013, jd) * smoothstep(0.92, 0.80, h21(vec2(b.z * 91.0, 9.0)) * 0.6 + wear * 0.6), k = h21(vec2(b.z * 57.0, 3.0));',
      '  s.h = m * (0.013 + (b.z - 0.5) * 0.007 + face * 0.003) + gr * 0.003 + wear * 0.006; vec3 c = lin(vec3(0.635, 0.455, 0.335)); c = mix(c, lin(vec3(0.66, 0.49, 0.365)), step(0.28, k)); c = mix(c, lin(vec3(0.60, 0.41, 0.30)), step(0.52, k)); c = mix(c, lin(vec3(0.69, 0.54, 0.405)), step(0.76, k)); c = mix(c, lin(vec3(0.53, 0.375, 0.29)), step(0.92, k)); c *= 0.84 + 0.34 * wear;',
      '  c *= (0.76 + 0.42 * face) * (0.88 + 0.22 * gr); float dirt = smoothstep(0.5, 0.8, fbm(uv * vec2(7.0, 2.0) + 3.0, vec2(7.0, 2.0))); s.col = mix(lin(vec3(0.63, 0.575, 0.49)) * (0.66 + 0.5 * gr), c, m) * (1.0 - dirt * 0.32); s.rough = 0.94; s.metal = 0.0; s.ao = mix(0.56, 1.0, smoothstep(0.0, 0.016, jd)); return s; }'
    ],
    tufa: [   // dark soft volcanic blocks, their edges long since rounded off
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 8.0, 4.0, 0.5, 0.12, ed, sz); float n2 = fbm(uv * 30.0, vec2(30.0)), jd = min(ed.x, ed.y) * SIZE + (n2 - 0.5) * 0.09, m = smoothstep(0.004, 0.05, jd), face = fbm(uv * 16.0 + b.z * 23.0, vec2(16.0)), gr = vn(uv * 420.0, vec2(420.0)), pit = smoothstep(0.60, 0.72, fbm(uv * 62.0, vec2(62.0))), k = h21(vec2(b.z * 63.0, 4.0));',
      '  s.h = m * (0.045 + (b.z - 0.5) * 0.035 + face * 0.03) - pit * 0.012 + gr * 0.0015; vec3 c = mix(lin(vec3(0.435, 0.375, 0.30)), lin(vec3(0.56, 0.485, 0.385)), b.z); c = mix(c, lin(vec3(0.50, 0.385, 0.29)), step(0.7, k) * 0.8); c = mix(c, lin(vec3(0.40, 0.385, 0.345)), step(k, 0.24) * 0.8); c *= (0.72 + 0.5 * face) * (0.88 + 0.2 * gr) * (1.0 - pit * 0.34);',
      '  s.col = c * mix(0.5, 1.0, m); s.rough = 0.96; s.metal = 0.0; s.ao = mix(0.45, 1.0, smoothstep(0.0, 0.07, jd)) * (1.0 - pit * 0.2); return s; }'
    ],
    caement: [STONES, 'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 5.0, vec2(5.0)), n2 = fbm(uv * 34.0, vec2(34.0)), gr = vn(uv * 420.0, vec2(420.0)), i1, i2, i3; float a = stones(uv, 15.0, 13.0, 0.62, i1), b = stones(uv, 24.0, 3.0, 0.62, i2), c0 = stones(uv, 56.0, 77.0, 0.6, i3);',   // Roman concrete with its facing gone: fist-sized lumps of stone and brick in grey mortar
      '  float st = max(a, b * 0.8), id = a > b * 0.8 ? i1 : i2; s.h = n * 0.05 + n2 * 0.014 + st * 0.05 + c0 * 0.008 + gr * 0.001; vec3 c = lin(vec3(0.60, 0.545, 0.46)) * (0.70 + 0.42 * n) * (0.80 + 0.36 * n2), q = mix(lin(vec3(0.47, 0.40, 0.32)), lin(vec3(0.66, 0.60, 0.51)), fract(id * 7.0)); q = mix(q, lin(vec3(0.60, 0.36, 0.26)), step(0.78, fract(id * 23.0)));',
      '  c = mix(c, q, smoothstep(0.02, 0.18, st)); c = mix(c, q * 1.05, smoothstep(0.1, 0.3, c0) * 0.35); c *= 0.9 + 0.16 * gr; s.col = c; s.rough = 0.97; s.metal = 0.0; s.ao = 0.55 + 0.45 * smoothstep(0.0, 0.25, st + n2 * 0.25); return s; }'
    ],
    travpave: [   // travertine slabs worn by two thousand years of feet, and their new neighbours
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 6.0, 4.0, 0.7, 0.3, ed, sz); float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 60.0, vec2(60.0)) - 0.5) * 0.02, m = smoothstep(0.004, 0.018, jd), n = fbm(uv * 7.0 + b.z * 13.0, vec2(7.0)), n2 = fbm(uv * 44.0, vec2(44.0)), gr = vn(uv * 460.0, vec2(460.0)), por = smoothstep(0.62, 0.76, fbm(uv * vec2(34.0, 120.0) + b.z * 3.0, vec2(34.0, 120.0)));',
      '  s.h = m * (0.014 + (b.z - 0.5) * 0.010 + n * 0.008) - por * 0.004 + gr * 0.0007; vec3 c = mix(lin(vec3(0.66, 0.615, 0.54)), lin(vec3(0.74, 0.695, 0.615)), b.z) * (0.80 + 0.32 * n) * (0.90 + 0.18 * n2) * (0.93 + 0.12 * gr); c *= 1.0 - por * 0.35; s.col = mix(lin(vec3(0.40, 0.36, 0.30)) * (0.7 + 0.4 * gr), c, m); s.rough = mix(0.95, 0.70 + 0.2 * n2, m); s.metal = 0.0; s.ao = mix(0.55, 1.0, smoothstep(0.0, 0.02, jd)); return s; }'
    ],
    sanpietrini: [   // the small dark setts of every street in Rome, laid on the slant
      'Surf surf(vec2 uv){ Surf s; vec2 p = vec2(uv.x + uv.y, uv.x - uv.y) * 11.0 + (vec2(fbm(uv * 4.0, vec2(4.0)), fbm(uv * 4.0 + 7.0, vec2(4.0))) - 0.5) * 0.34, i = floor(p), f = fract(p) - 0.5; vec2 cell = mod(vec2(i.x + i.y, i.x - i.y), 22.0); float k = h21(cell + 3.0), k2 = h21(cell + 41.0), gr = vn(uv * 420.0, vec2(420.0)), n = fbm(uv * 4.0 + 3.0, vec2(4.0)), face = fbm(uv * 60.0 + k * 9.0, vec2(60.0)), r = 0.5 - 0.035 - 0.05 * k2; vec2 q = abs(f) - (r - 0.16); float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16, m = smoothstep(0.02, -0.05, d);',
      '  s.h = smoothstep(0.03, -0.22, d) * 0.017 + (k - 0.5) * 0.007 + face * 0.0025; vec3 c = mix(lin(vec3(0.325, 0.325, 0.335)), lin(vec3(0.455, 0.445, 0.44)), k); c = mix(c, lin(vec3(0.44, 0.40, 0.365)), step(0.82, k2) * 0.5); c *= (0.76 + 0.44 * n) * (0.86 + 0.2 * gr) * (0.86 + 0.24 * face); s.col = mix(lin(vec3(0.31, 0.285, 0.245)) * (0.7 + 0.5 * gr), c, m); s.rough = 0.66 + 0.16 * face; s.metal = 0.0; s.ao = mix(0.42, 1.0, smoothstep(0.03, -0.14, d)); return s; }'
    ],
    basoli: [   // the old roads: great flat lumps of dark lava, many-sided, worn round at the edges
      'Surf surf(vec2 uv){ Surf s; float N = 7.0; vec2 q = uv * N + (vec2(fbm3(uv * 14.0, vec2(14.0)), fbm3(uv * 14.0 + 9.0, vec2(14.0))) - 0.5) * 0.12, i0 = floor(q); float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0), c1 = vec2(0.0), c2 = vec2(0.0); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 i = i0 + vec2(float(x), float(y)), w = mod(i, N), o = i + 0.16 + 0.68 * vec2(h21(w + 3.0), h21(w + 51.0)); float d = length(q - o); if (d < d1) { d2 = d1; c2 = c1; d1 = d; id = w; c1 = o; } else if (d < d2) { d2 = d; c2 = o; } }',
      '  float e = dot(q - 0.5 * (c1 + c2), normalize(c1 - c2 + 1e-4)) / N * SIZE, k = h21(id + 17.0), n = fbm(uv * 6.0, vec2(6.0)), face = fbm(uv * 26.0 + k * 9.0, vec2(26.0)), gr = vn(uv * 460.0, vec2(460.0)), m = smoothstep(0.012, 0.05, e); s.h = smoothstep(0.0, 0.16, e) * 0.05 + (k - 0.5) * 0.022 + face * 0.012 + gr * 0.0008;',
      '  vec3 c = mix(lin(vec3(0.375, 0.365, 0.355)), lin(vec3(0.50, 0.485, 0.46)), k) * (0.78 + 0.4 * n) * (0.82 + 0.3 * face) * (0.92 + 0.12 * gr); s.col = mix(lin(vec3(0.47, 0.41, 0.325)) * (0.6 + 0.5 * gr), c, m); s.rough = mix(0.96, 0.62 + 0.2 * face, m); s.metal = 0.0; s.ao = mix(0.45, 1.0, smoothstep(0.0, 0.10, e)); return s; }'
    ],
    coppi: [   // Roman roof tiles: rows of half-round tiles over flat ones, in every colour from straw to rust, with moss
      'Surf surf(vec2 uv){ Surf s; float X = uv.x * 12.0, cx = floor(X), fx = fract(X), Y = uv.y * 7.0 + h21(vec2(cx, 5.0)) * 0.3, r = floor(Y), fy = fract(Y); float up = step(0.36, fx), u = up > 0.5 ? (fx - 0.36) / 0.64 : fx / 0.36, k = h21(vec2(cx + up * 31.0, mod(r, 7.0) + 3.0)), k2 = h21(vec2(cx + up * 31.0, mod(r, 7.0) + 57.0)), n = fbm(uv * 5.0, vec2(5.0)), gr = fbm(uv * 90.0, vec2(90.0)), rd = up > 0.5 ? sqrt(max(0.0, 1.0 - pow(u * 2.0 - 1.0, 2.0))) : -0.12 * (1.0 - pow(u * 2.0 - 1.0, 2.0));',
      '  s.h = rd * 0.075 + (1.0 - fy) * 0.018 + gr * 0.003 + (k - 0.5) * 0.008; vec3 c = lin(vec3(0.64, 0.455, 0.335)); c = mix(c, lin(vec3(0.70, 0.55, 0.42)), step(0.3, k)); c = mix(c, lin(vec3(0.565, 0.36, 0.265)), step(0.58, k)); c = mix(c, lin(vec3(0.50, 0.41, 0.34)), step(0.80, k)); c = mix(c, lin(vec3(0.745, 0.625, 0.49)), step(0.92, k)); c *= (0.76 + 0.4 * n) * (0.84 + 0.3 * gr) * (0.85 + 0.25 * k2); float moss = smoothstep(0.52, 0.74, fbm(uv * 16.0, vec2(16.0))) * smoothstep(0.4, 0.7, fbm(uv * 3.0 + 9.0, vec2(3.0))); c = mix(c, lin(vec3(0.37, 0.36, 0.27)), moss * 0.6);',
      '  float sh = up > 0.5 ? smoothstep(-0.1, 0.7, rd) : 0.42; c *= mix(0.42, 1.0, sh) * mix(0.62, 1.0, smoothstep(0.0, 0.10, fy)); s.col = c; s.rough = 0.93; s.metal = 0.0; s.ao = mix(0.4, 1.0, sh); return s; }'
    ],
    oldmarble: [   // white marble that has stood outside for seventeen centuries: grey where the rain runs, brown where it doesn't
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 5.0, 2.0, 0.7, 0.2, ed, sz); float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 70.0, vec2(70.0)) - 0.5) * 0.012, m = smoothstep(0.0, 0.006, jd), n = fbm(uv * 6.0 + b.z * 13.0, vec2(6.0)), n2 = fbm(uv * 40.0, vec2(40.0)), gr = fbm(uv * 180.0, vec2(180.0)), pit = smoothstep(0.64, 0.76, fbm(uv * 90.0, vec2(90.0))) * smoothstep(0.45, 0.7, n), st = fbm(uv * vec2(20.0, 2.0) + 9.0, vec2(20.0, 2.0)), st2 = fbm(uv * vec2(46.0, 3.0) + 3.0, vec2(46.0, 3.0));',
      '  s.h = m * (0.006 + n * 0.006 + n2 * 0.003) + gr * 0.0012 - pit * 0.004; vec3 c = mix(lin(vec3(0.76, 0.725, 0.66)), lin(vec3(0.84, 0.815, 0.76)), b.z) * (0.80 + 0.32 * n) * (0.90 + 0.18 * n2); c = mix(c, c * vec3(0.84, 0.74, 0.60), smoothstep(0.46, 0.74, fbm(uv * 4.0 + 31.0, vec2(4.0))) * 0.75); c *= 1.0 - smoothstep(0.46, 0.8, st) * 0.42 - smoothstep(0.55, 0.85, st2) * 0.16; c *= 1.0 - pit * 0.35;',
      '  s.col = c * mix(0.55, 1.0, m); s.rough = 0.82 + 0.12 * gr; s.metal = 0.0; s.ao = mix(0.6, 1.0, m); return s; }'
    ],
    boards: [   // wide planks of the new floor, silvered by the sun
      'Surf surf(vec2 uv){ Surf s; float x = uv.x * 14.0, i = floor(x), f = fract(x), e = min(f, 1.0 - f) * SIZE / 14.0, k = h21(vec2(i, 3.0)), y = uv.y + k, by = min(fract(y), 1.0 - fract(y)) * SIZE; float g = fbm(vec2(uv.x * 150.0, uv.y * 5.0 + k * 9.0), vec2(150.0, 512.0)), n = fbm(uv * 4.0, vec2(4.0)), m = smoothstep(0.002, 0.006, min(e, by)); s.h = m * 0.006 + g * 0.0014; vec3 c = mix(lin(vec3(0.60, 0.525, 0.43)), lin(vec3(0.70, 0.635, 0.54)), k) * (0.74 + 0.42 * g) * (0.84 + 0.3 * n); s.col = mix(vec3(0.03, 0.026, 0.02), c, m); s.rough = 0.86; s.metal = 0.0; s.ao = mix(0.5, 1.0, m); return s; }'
    ],
    // the open desert: pale sand with grit, chips of limestone and a few flints
    desert: [STONES, 'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 5.0, vec2(5.0)), n2 = fbm(uv * 26.0, vec2(26.0)), g = vn(uv * 512.0, vec2(512.0)), i1, i2, i3; float rp = sin((uv.y * 34.0 + (fbm3(uv * 4.0 + 3.0, vec2(4.0)) - 0.5) * 7.0) * 6.2832) * smoothstep(0.5, 0.75, fbm3(uv * 3.0 + 21.0, vec2(3.0)));',
      '  float a = stones(uv, 34.0, 3.0, 0.10, i1), b = stones(uv, 90.0, 77.0, 0.20, i2), c = stones(uv, 220.0, 9.0, 0.28, i3);',
      '  vec3 sand = mix(lin(vec3(0.655, 0.560, 0.425)), lin(vec3(0.740, 0.640, 0.495)), n) * (0.9 + 0.2 * n2) * (0.9 + 0.2 * g) * (1.0 + 0.05 * rp);',
      '  s.h = n * 0.03 + n2 * 0.007 + g * 0.0012 + rp * 0.004 + a * 0.05 + b * 0.020 + c * 0.008; float ao = 1.0;',
      '  vec3 st = mix(lin(vec3(0.56, 0.49, 0.385)), lin(vec3(0.80, 0.735, 0.61)), i3); s.col = mix(sand, st, smoothstep(0.0, 0.1, c)); st = mix(lin(vec3(0.50, 0.44, 0.355)), lin(vec3(0.82, 0.76, 0.64)), i2); st = mix(st, lin(vec3(0.33, 0.28, 0.24)), step(0.9, i2)); s.col = mix(s.col, st, smoothstep(0.0, 0.08, b)); st = mix(lin(vec3(0.55, 0.48, 0.38)), lin(vec3(0.80, 0.73, 0.60)), i1) * (0.86 + 0.28 * n2); s.col = mix(s.col, st, smoothstep(0.0, 0.05, a));',
      '  s.ao = 0.82 + 0.18 * smoothstep(0.35, 0.6, n2); s.rough = 0.98; s.metal = 0.0; return s; }'],
    // the limestone of the plateau where the wind keeps it bare: worn in shelves, cracked and pitted, sand in the hollows
    bedrock: [PITS, CRACK, 'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 4.0, vec2(4.0)), n2 = fbm(uv * 17.0, vec2(17.0)), g = fbm3(uv * 170.0, vec2(170.0)), i1; float sh = n * 6.0, st = floor(sh) + smoothstep(0.62, 0.95, fract(sh)), cr = max(crack(uv, 5.0, 0.030, 2.0), crack(uv, 11.0, 0.034, 5.0) * 0.6), pit = pits(uv, 80.0, 31.0, 0.4) * smoothstep(0.4, 0.6, n2), a = stones(uv, 70.0, 5.0, 0.12, i1);',
      '  float h = st * 0.075 + n2 * 0.05 + g * 0.006 - cr * 0.05 - pit * 0.012; float sand = 1.0 - smoothstep(0.215, 0.30, h);',
      '  vec3 c = mix(lin(vec3(0.60, 0.525, 0.415)), lin(vec3(0.745, 0.675, 0.555)), fbm(uv * 9.0 + 4.0, vec2(9.0))); c = mix(c, lin(vec3(0.585, 0.54, 0.47)), smoothstep(0.55, 0.8, n2) * 0.5); c *= (0.84 + 0.3 * g) * (1.0 - 0.55 * cr) * (1.0 - 0.3 * pit) * (0.86 + 0.14 * smoothstep(0.2, 0.7, fract(sh)));',
      '  vec3 sd = lin(vec3(0.70, 0.60, 0.46)) * (0.86 + 0.28 * n2); s.col = mix(c, sd, sand); s.h = mix(h, 0.26 + n2 * 0.006, sand * 0.8) + a * 0.022; s.col = mix(s.col, mix(lin(vec3(0.58, 0.51, 0.41)), lin(vec3(0.82, 0.76, 0.64)), i1), smoothstep(0.0, 0.07, a)); s.rough = 0.96; s.metal = 0.0; s.ao = mix(1.0 - cr * 0.6, 1.0, sand) * (0.8 + 0.2 * smoothstep(0.3, 0.6, n2)); return s; }'],
    // rubble and chips from thousands of years of building and digging
    debris: [STONES, 'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 6.0, vec2(6.0)), n2 = fbm(uv * 40.0, vec2(40.0)), i1, i2, i3, i4; float a = stones(uv, 11.0, 13.0, 0.30, i1), b = stones(uv, 26.0, 3.0, 0.46, i2), c = stones(uv, 60.0, 77.0, 0.6, i3), d = stones(uv, 150.0, 9.0, 0.6, i4);',
      '  s.col = mix(lin(vec3(0.60, 0.515, 0.40)), lin(vec3(0.69, 0.60, 0.465)), n) * (0.86 + 0.28 * n2); s.h = n * 0.03 + n2 * 0.006 + max(max(a * 0.16, b * 0.075), max(c * 0.034, d * 0.013));',
      '  vec3 p0 = lin(vec3(0.50, 0.435, 0.345)), p1 = lin(vec3(0.80, 0.735, 0.615)); s.col = mix(s.col, mix(p0, p1, i4), smoothstep(0.0, 0.1, d)); s.col = mix(s.col, mix(p0, p1, i3), smoothstep(0.0, 0.08, c)); s.col = mix(s.col, mix(p0, p1, i2) * (0.8 + 0.35 * n2), smoothstep(0.0, 0.06, b)); s.col = mix(s.col, mix(p0, p1, i1) * (0.8 + 0.35 * n2), smoothstep(0.0, 0.05, a)); s.rough = 0.97; s.metal = 0.0; s.ao = 0.55 + 0.45 * smoothstep(0.0, 0.12, max(max(a, b), max(c, d * 0.6)) + 0.03); return s; }'],
    // sand trodden flat by feet, hoofs and wheels
    track: [STONES, 'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 5.0, vec2(5.0)), n2 = fbm(uv * 30.0, vec2(30.0)), g = vn(uv * 480.0, vec2(480.0)), i1, i2; float f1 = stones(uv, 15.0, 31.0, 0.62, i1), a = stones(uv, 130.0, 3.0, 0.24, i2);',
      '  float dent = smoothstep(0.0, 0.5, f1); s.h = n * 0.018 + n2 * 0.009 + g * 0.001 - dent * 0.016 + a * 0.012; s.col = mix(lin(vec3(0.67, 0.585, 0.46)), lin(vec3(0.75, 0.66, 0.525)), n) * (0.88 + 0.24 * n2) * (0.92 + 0.16 * g) * (1.0 - 0.10 * dent); s.col = mix(s.col, mix(lin(vec3(0.54, 0.47, 0.375)), lin(vec3(0.80, 0.735, 0.61)), i2), smoothstep(0.0, 0.1, a)); s.rough = 0.98; s.metal = 0.0; s.ao = 1.0 - 0.2 * dent; return s; }'],
    // the face of one rough block of the pyramids: quarried long ago, eaten by the wind, no joints in it
    core: [CRACK, PITS, 'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 3.0, vec2(3.0)), n2 = fbm(uv * 11.0, vec2(11.0)), n3 = fbm(uv * 60.0, vec2(60.0)), g = vn(uv * 420.0, vec2(420.0)); float bed = fbm(uv * vec2(4.0, 26.0) + 7.0, vec2(4.0, 26.0)), hole = smoothstep(0.58, 0.80, fbm(uv * vec2(9.0, 14.0) + 2.0, vec2(9.0, 14.0))) * smoothstep(0.42, 0.6, n), pit = max(pits(uv, 34.0, 5.0, 0.30), pits(uv, 80.0, 31.0, 0.34) * 0.7) * smoothstep(0.38, 0.6, n2), cr = crack(uv, 4.0, 0.024, 3.0);',
      '  s.h = n * 0.085 + n2 * 0.055 + bed * 0.030 + n3 * 0.011 + g * 0.0018 - hole * 0.050 - pit * 0.020 - cr * 0.03;',
      '  vec3 c = mix(lin(vec3(0.625, 0.535, 0.405)), lin(vec3(0.735, 0.650, 0.510)), n2); c = mix(c, lin(vec3(0.60, 0.545, 0.455)), smoothstep(0.5, 0.75, n) * 0.6); c = mix(c, lin(vec3(0.70, 0.575, 0.40)), smoothstep(0.55, 0.8, bed) * 0.5); c *= (0.80 + 0.38 * n3) * (0.94 + 0.12 * g) * (1.0 - 0.36 * hole) * (1.0 - 0.38 * pit) * (1.0 - 0.5 * cr);',
      '  s.col = c; s.rough = 0.96; s.metal = 0.0; s.ao = (1.0 - 0.45 * hole) * (1.0 - 0.3 * cr) * (1.0 - 0.3 * pit) * (0.78 + 0.22 * smoothstep(0.3, 0.6, n2)); return s; }'],
    // what is left of the smooth white skin: fine limestone gone tan, stained, chipped at the edges
    casing: [CRACK, PITS, 'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 4.0, vec2(4.0)), n2 = fbm(uv * 15.0, vec2(15.0)), n3 = fbm(uv * 80.0, vec2(80.0)), run = fbm(uv * vec2(22.0, 3.0) + 5.0, vec2(22.0, 3.0)), sp = smoothstep(0.60, 0.68, fbm(uv * 7.0 + 13.0, vec2(7.0))), pit = max(pits(uv, 46.0, 5.0, 0.12), pits(uv, 120.0, 31.0, 0.22) * 0.6), cr = crack(uv, 3.0, 0.008, 8.0) * 0.7;',
      '  s.h = n * 0.012 + n2 * 0.006 + n3 * 0.0018 - sp * 0.014 - pit * 0.006 - cr * 0.010; vec3 c = mix(lin(vec3(0.655, 0.575, 0.455)), lin(vec3(0.76, 0.69, 0.57)), n); c = mix(c, lin(vec3(0.57, 0.485, 0.375)), smoothstep(0.45, 0.72, run) * 0.6); c = mix(c, lin(vec3(0.79, 0.735, 0.63)), sp * 0.7); c *= (0.86 + 0.28 * n2) * (0.92 + 0.16 * n3) * (1.0 - 0.3 * pit) * (1.0 - 0.45 * cr); s.col = c; s.rough = mix(0.82, 0.95, sp); s.metal = 0.0; s.ao = 1.0 - 0.3 * cr - 0.12 * sp; return s; }'],
    // red granite from Aswan, a coarse mix of pink, grey and black grains
    redgranite: ['vec3 cells(vec2 uv, float n, float sd){ vec2 g = uv * n, i0 = floor(g); float d1 = 9.0, d2 = 9.0, id = 0.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 i = i0 + vec2(float(x), float(y)), w = mod(i, n) + sd; vec2 p = g - i - vec2(h21(w), h21(w + 51.0)); float d = dot(p, p); if (d < d1) { d2 = d1; d1 = d; id = h21(w + 97.0); } else if (d < d2) d2 = d; } return vec3(id, sqrt(d2) - sqrt(d1), d1); }',
      'Surf surf(vec2 uv){ Surf s; vec3 a = cells(uv, 90.0, 3.0), b = cells(uv, 190.0, 40.0); float n = fbm(uv * 4.0, vec2(4.0)), n2 = fbm(uv * 30.0, vec2(30.0)); vec3 c = mix(lin(vec3(0.545, 0.405, 0.350)), lin(vec3(0.660, 0.520, 0.450)), fract(a.x * 9.0)); c = mix(c, lin(vec3(0.555, 0.520, 0.490)), step(0.60, a.x)); c = mix(c, lin(vec3(0.300, 0.272, 0.258)), step(0.76, b.x)); c = mix(c, lin(vec3(0.60, 0.53, 0.44)), 0.30 * smoothstep(0.35, 0.7, n)); c *= (0.80 + 0.36 * n) * (0.92 + 0.16 * n2); s.h = n * 0.008 + n2 * 0.0022 + (b.x > 0.74 ? -0.0006 : 0.0); s.col = c; s.rough = 0.60 + 0.24 * n; s.metal = 0.0; s.ao = 1.0; return s; }'],
    // living rock laid open on end: soft beds worn back between hard ones
    strata: [CRACK, PITS, 'float layer(float v){ float a = vn(vec2(v * 13.0, 3.0), vec2(13.0, 64.0)), b = vn(vec2(v * 29.0, 9.0), vec2(29.0, 64.0)), c = vn(vec2(v * 67.0, 17.0), vec2(67.0, 64.0)); return smoothstep(0.25, 0.75, a * 0.55 + b * 0.30 + c * 0.15); }',
      'Surf surf(vec2 uv){ Surf s; float w = (fbm(uv * vec2(4.0, 3.0), vec2(4.0, 3.0)) - 0.5) * 0.05, v = uv.y + w, l = layer(v), n = fbm(uv * vec2(7.0, 12.0), vec2(7.0, 12.0)), n2 = fbm(uv * vec2(30.0, 50.0), vec2(30.0, 50.0)), g = fbm3(uv * 180.0, vec2(180.0)), cr = crack(uv, 5.0, 0.034, 4.0), pit = max(pits(uv, 40.0, 5.0, 0.4), pits(uv, 90.0, 31.0, 0.4) * 0.6) * (1.0 - l * 0.6);',
      '  s.h = l * 0.17 + n * 0.09 + n2 * 0.028 + g * 0.006 - cr * 0.05 - pit * 0.022; vec3 c = mix(lin(vec3(0.60, 0.51, 0.385)), lin(vec3(0.745, 0.665, 0.535)), l * 0.65 + n * 0.35); c = mix(c, lin(vec3(0.66, 0.545, 0.40)), smoothstep(0.5, 0.8, vn(vec2(v * 19.0, 31.0), vec2(19.0, 64.0))) * 0.5); c *= (0.82 + 0.3 * n2) * (0.93 + 0.14 * g) * (1.0 - 0.45 * cr) * (1.0 - 0.3 * pit); s.col = c; s.rough = 0.96; s.metal = 0.0; s.ao = mix(0.80, 1.0, smoothstep(0.05, 0.6, l)) * (1.0 - 0.4 * cr); return s; }'],
    // small squared blocks: tombs, temple walls, and the many repairs to the Sphinx
    mason: [PITS, 'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 10.0, 5.0, 0.7, 0.24, ed, sz); float n2 = fbm(uv * 30.0, vec2(30.0)), g = fbm3(uv * 170.0, vec2(170.0)), face = fbm(uv * 10.0 + b.z * 23.0, vec2(10.0)), jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 48.0, vec2(48.0)) - 0.5) * 0.028; float m = smoothstep(0.002, 0.030, jd), k = h21(vec2(b.z * 77.0, 3.0)), pit = pits(uv, 80.0, 31.0, 0.4);',
      '  s.h = m * (0.03 + (b.z - 0.5) * 0.03 + face * 0.035 + n2 * 0.010 - pit * 0.008) + g * 0.002; vec3 c = mix(lin(vec3(0.635, 0.550, 0.425)), lin(vec3(0.755, 0.675, 0.545)), b.z); c = mix(c, lin(vec3(0.60, 0.545, 0.455)), step(0.7, k)); c *= (0.80 + 0.36 * face) * (0.88 + 0.24 * n2) * (1.0 - 0.2 * pit); s.col = mix(lin(vec3(0.58, 0.495, 0.38)) * (0.72 + 0.3 * g), c, m); s.rough = 0.96; s.metal = 0.0; s.ao = mix(0.5, 1.0, smoothstep(0.0, 0.045, jd)); return s; }'],
    // the way most of Cairo is built: a frame of rough concrete, one square to a room, filled in with red brick
    cairo: ['Surf surf(vec2 uv){ Surf s; vec2 p = uv * SIZE; float col = min(p.x, SIZE - p.x) * 1.0 - 0.13, beam = p.y - 0.30, f = min(col, beam), e = f + (fbm3(uv * 40.0, vec2(40.0)) - 0.5) * 0.03, inn = smoothstep(-0.006, 0.006, e); vec2 ed, sz; vec3 b = blocks(uv, 40.0, 13.0, 0.10, 0.0, ed, sz); float jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 90.0, vec2(90.0)) - 0.5) * 0.006, m = smoothstep(0.002, 0.008, jd), g = fbm3(uv * 130.0, vec2(130.0)), n = fbm(uv * 4.0, vec2(4.0)), k = h21(vec2(b.z * 57.0, 3.0));',
      '  vec3 br = mix(lin(vec3(0.52, 0.315, 0.225)), lin(vec3(0.64, 0.42, 0.30)), b.z); br = mix(br, lin(vec3(0.66, 0.50, 0.37)), step(0.84, k)); br *= (0.8 + 0.4 * n) * (0.88 + 0.24 * g); br = mix(lin(vec3(0.55, 0.50, 0.43)) * (0.8 + 0.3 * g), br, m); vec3 co = lin(vec3(0.565, 0.535, 0.485)) * (0.8 + 0.3 * n) * (0.88 + 0.24 * g); s.col = mix(co, br, inn); s.h = mix(0.03 + g * 0.004, m * 0.008 + g * 0.002, inn); s.rough = 0.95; s.metal = 0.0; s.ao = mix(1.0, mix(0.7, 1.0, m) * smoothstep(-0.05, 0.06, e), inn); return s; }'],
    // boards underfoot, pale and dusty, the grain running along u
    plank: ['Surf surf(vec2 uv){ Surf s; float w = fbm(uv * vec2(2.0, 3.0), vec2(2.0, 3.0)), gr = fbm(vec2(uv.x * 5.0, uv.y * 60.0 + w * 3.5), vec2(5.0, 60.0)), f = fbm3(vec2(uv.x * 14.0, uv.y * 220.0), vec2(14.0, 220.0)), n = fbm(uv * 9.0, vec2(9.0)); vec3 c = mix(lin(vec3(0.46, 0.37, 0.275)), lin(vec3(0.68, 0.58, 0.455)), gr); c = mix(c, lin(vec3(0.66, 0.60, 0.51)), smoothstep(0.45, 0.75, n) * 0.55); c *= 0.80 + 0.36 * f; s.h = gr * 0.010 + f * 0.0025; s.col = c; s.rough = 0.93; s.metal = 0.0; s.ao = 0.85 + 0.15 * smoothstep(0.3, 0.55, gr); return s; }'],
    // paving older than any road: worn slabs of limestone, each a different shape, sand in the joints
    // for the Taj Mahal: Makrana marble, the red sandstone of Agra, and the patterned floors
    makrana: ['Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 8.0, 5.0, 0.62, 0.22, ed, sz); float jd = min(ed.x, ed.y) * SIZE, m = smoothstep(0.0009, 0.0028, jd), n = fbm(uv * 4.0 + b.z * 19.0, vec2(4.0)), v = ridge(uv * vec2(5.0, 4.0) + b.z * 11.0, vec2(5.0, 4.0)), gr = fbm(uv * 160.0, vec2(160.0)), st = fbm(uv * vec2(20.0, 2.0) + 9.0, vec2(20.0, 2.0)), k = h21(vec2(b.z * 53.0, 2.0));',
      '  s.h = m * 0.0014 + gr * 0.0003; vec3 c = mix(lin(vec3(0.79, 0.775, 0.745)), lin(vec3(0.845, 0.83, 0.80)), b.z) * (0.93 + 0.13 * n); c = mix(c, lin(vec3(0.60, 0.605, 0.60)), smoothstep(0.80, 0.97, v) * (0.10 + 0.34 * step(0.72, k))); c = mix(c, lin(vec3(0.80, 0.745, 0.65)), step(0.88, k) * 0.35); c *= 1.0 - smoothstep(0.52, 0.86, st) * 0.07;',
      '  s.col = c * mix(0.66, 1.0, m); s.rough = 0.50 + 0.16 * gr + 0.05 * n; s.metal = 0.0; s.ao = mix(0.75, 1.0, m); return s; }'],
    minar: [   // the minarets' marble: every joint let in with black stone
      'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 7.0, 4.0, 0.0, 0.0, ed, sz); float jd = min(ed.x, ed.y) * SIZE, m = smoothstep(0.011, 0.0145, jd), n = fbm(uv * 4.0 + b.z * 19.0, vec2(4.0)), v = ridge(uv * vec2(5.0, 4.0) + b.z * 11.0, vec2(5.0, 4.0)), gr = fbm(uv * 160.0, vec2(160.0));',
      '  s.h = gr * 0.0003; vec3 c = mix(lin(vec3(0.79, 0.775, 0.745)), lin(vec3(0.845, 0.83, 0.80)), b.z) * (0.93 + 0.13 * n); c = mix(c, lin(vec3(0.60, 0.605, 0.60)), smoothstep(0.80, 0.97, v) * 0.22); s.col = mix(lin(vec3(0.20, 0.195, 0.19)), c, m); s.rough = 0.50 + 0.16 * gr; s.metal = 0.0; s.ao = 1.0; return s; }'],
    agra: [PITS, 'Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 8.0, 3.0, 0.66, 0.36, ed, sz); float n2 = fbm(uv * 26.0, vec2(26.0)), g = fbm3(uv * 200.0, vec2(200.0)), face = fbm(uv * 9.0 + b.z * 23.0, vec2(9.0)), jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 60.0, vec2(60.0)) - 0.5) * 0.005, m = smoothstep(0.0012, 0.006, jd), k = h21(vec2(b.z * 77.0, 3.0)), k2 = h21(vec2(b.z * 31.0, 9.0));',
      '  float fl = smoothstep(0.62, 0.72, fbm(uv * 34.0 + b.z * 5.0, vec2(34.0))) * step(0.45, k2), bed = fbm(vec2(uv.x * 3.0 + b.z * 9.0, uv.y * 40.0), vec2(3.0, 40.0)), run = fbm(uv * vec2(18.0, 2.0) + 5.0, vec2(18.0, 2.0)); s.h = m * (0.004 + (b.z - 0.5) * 0.002) + face * 0.0016 + g * 0.0008;',
      '  vec3 c = mix(lin(vec3(0.645, 0.385, 0.305)), lin(vec3(0.695, 0.445, 0.350)), k); c = mix(c, lin(vec3(0.735, 0.515, 0.405)), step(0.88, k2) * 0.55); c = mix(c, lin(vec3(0.595, 0.345, 0.285)), step(k2, 0.12) * 0.6); c = mix(c, lin(vec3(0.80, 0.63, 0.51)), fl * 0.20); c *= (0.86 + 0.28 * face) * (0.93 + 0.14 * bed) * (0.94 + 0.12 * g); c *= 1.0 - smoothstep(0.50, 0.82, run) * 0.20;',
      '  s.col = c * mix(0.72, 1.0, m); s.rough = 0.84 + 0.1 * g; s.metal = 0.0; s.ao = mix(0.74, 1.0, m); return s; }'],
    starpave: [STARS, 'Surf surf(vec2 uv){ Surf s; vec3 q = stars(uv, 2.0); float n = fbm(uv * 9.0 + q.y * 17.0, vec2(9.0)), g = fbm3(uv * 200.0, vec2(200.0)), d = abs(q.x), w = 1.0 - smoothstep(0.034, 0.040, d), jd = min(abs(d - 0.037), min(abs(fract(uv.x * 4.0 + 0.5) - 0.5), abs(fract(uv.y * 4.0 + 0.5) - 0.5)) * SIZE / 4.0 + w), m = smoothstep(0.0015, 0.006, jd), wear = fbm(uv * 3.0 + 4.0, vec2(3.0));',
      '  vec3 c = mix(lin(vec3(0.565, 0.335, 0.265)), lin(vec3(0.68, 0.45, 0.35)), q.y); c = mix(c, lin(vec3(0.72, 0.53, 0.42)), step(0.0, q.x) * 0.55); c *= (0.84 + 0.3 * n) * (0.93 + 0.14 * g); c = mix(c, lin(vec3(0.78, 0.765, 0.73)) * (0.85 + 0.2 * n), w); c = mix(c, lin(vec3(0.60, 0.50, 0.42)), smoothstep(0.45, 0.8, wear) * 0.28);',
      '  s.h = m * 0.004 + n * 0.0012 + g * 0.0006; s.col = c * mix(0.5, 1.0, m); s.rough = mix(0.8, 0.55, w); s.metal = 0.0; s.ao = mix(0.6, 1.0, m); return s; }'],
    walkpave: [STARS, 'Surf surf(vec2 uv){ Surf s; vec3 q = stars(uv, 3.0); float n = fbm(uv * 9.0 + q.y * 17.0, vec2(9.0)), g = fbm3(uv * 200.0, vec2(200.0)), jd = abs(q.x) + (fbm3(uv * 50.0, vec2(50.0)) - 0.5) * 0.004, m = smoothstep(0.002, 0.009, jd), k = h21(vec2(q.y * 91.0, 5.0)), wear = fbm(uv * 3.0 + 4.0, vec2(3.0));',
      '  vec3 c = mix(lin(vec3(0.55, 0.325, 0.26)), lin(vec3(0.675, 0.45, 0.35)), k); c = mix(c, lin(vec3(0.735, 0.58, 0.46)), step(0.0, q.x) * 0.5); c *= (0.84 + 0.3 * n) * (0.93 + 0.14 * g); c = mix(c, lin(vec3(0.62, 0.50, 0.41)), smoothstep(0.40, 0.8, wear) * 0.42);',
      '  s.h = m * (0.005 + 0.003 * k) + n * 0.0016 + g * 0.0006; s.col = c * mix(0.42, 1.0, m); s.rough = 0.84; s.metal = 0.0; s.ao = mix(0.55, 1.0, m); return s; }'],
    flagred: ['Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec3 b = blocks(uv, 6.0, 4.0, 0.5, 0.3, ed, sz); float n = fbm(uv * 9.0 + b.z * 17.0, vec2(9.0)), g = fbm3(uv * 200.0, vec2(200.0)), jd = min(ed.x, ed.y) * SIZE + (fbm3(uv * 50.0, vec2(50.0)) - 0.5) * 0.008, m = smoothstep(0.003, 0.012, jd), k = h21(vec2(b.z * 91.0, 5.0)), wear = fbm(uv * 3.0 + 4.0, vec2(3.0));',
      '  vec3 c = mix(lin(vec3(0.55, 0.335, 0.27)), lin(vec3(0.69, 0.48, 0.38)), k) * (0.84 + 0.3 * n) * (0.93 + 0.14 * g); c = mix(c, lin(vec3(0.62, 0.51, 0.42)), smoothstep(0.40, 0.8, wear) * 0.45); s.h = m * (0.006 + 0.005 * k) + n * 0.002 + g * 0.0006; s.col = c * mix(0.42, 1.0, m); s.rough = 0.86; s.metal = 0.0; s.ao = mix(0.5, 1.0, m); return s; }'],
    plinthpave: [STARS, 'Surf surf(vec2 uv){ Surf s; vec3 q = stars(uv, 2.0); float n = fbm(uv * 6.0 + q.y * 17.0, vec2(6.0)), g = fbm(uv * 150.0, vec2(150.0)), d = abs(q.x), w = 1.0 - smoothstep(0.013, 0.018, d), jx = min(abs(fract(uv.x * 4.0) - 0.5), abs(fract(uv.y * 4.0) - 0.5)) * SIZE / 4.0, m = smoothstep(0.0012, 0.004, jx), v = ridge(uv * 5.0 + q.y * 9.0, vec2(5.0)), wear = fbm(uv * 3.0 + 4.0, vec2(3.0));',
      '  vec3 c = mix(lin(vec3(0.72, 0.71, 0.68)), lin(vec3(0.80, 0.785, 0.75)), q.y) * (0.90 + 0.18 * n); c = mix(c, lin(vec3(0.56, 0.565, 0.56)), smoothstep(0.80, 0.97, v) * 0.3); c = mix(c, lin(vec3(0.24, 0.225, 0.215)), w * 0.9); c *= mix(0.62, 1.0, max(m, w)); c = mix(c, lin(vec3(0.66, 0.63, 0.58)), smoothstep(0.45, 0.85, wear) * 0.3); s.h = m * 0.0014 + g * 0.0004; s.col = c; s.rough = 0.42 + 0.2 * g; s.metal = 0.0; s.ao = mix(0.8, 1.0, m); return s; }'],
    hallfloor: [STARS, 'Surf surf(vec2 uv){ Surf s; vec3 q = stars(uv, 3.0); float n = fbm(uv * 6.0 + q.y * 17.0, vec2(6.0)), g = fbm(uv * 150.0, vec2(150.0)), w = smoothstep(-0.0015, 0.0015, q.x) * (1.0 - smoothstep(0.052, 0.055, q.x)), v = ridge(uv * 5.0 + q.y * 9.0, vec2(5.0)), m = smoothstep(0.0006, 0.002, abs(q.x)); vec3 c = mix(lin(vec3(0.76, 0.745, 0.71)), lin(vec3(0.84, 0.82, 0.78)), q.y) * (0.90 + 0.18 * n); c = mix(c, lin(vec3(0.56, 0.565, 0.56)), smoothstep(0.80, 0.97, v) * 0.3);',
      '  c = mix(c, lin(vec3(0.17, 0.16, 0.16)) * (0.8 + 0.5 * n), w); s.h = g * 0.0002 + m * 0.0004; s.col = c * mix(0.7, 1.0, m); s.rough = 0.24 + 0.16 * g; s.metal = 0.0; s.ao = 1.0; return s; }'],
    chevron: ['Surf surf(vec2 uv){ Surf s; float t = fract(uv.y * 2.0 + abs(fract(uv.x * 4.0) - 0.5) * 1.0), n = fbm(uv * 20.0, vec2(20.0)); vec3 mb = lin(vec3(0.83, 0.815, 0.785)), bk = lin(vec3(0.155, 0.15, 0.15)), oc = lin(vec3(0.72, 0.56, 0.32)); vec3 c = t < 0.38 ? mb : t < 0.5 ? bk : t < 0.88 ? mb * vec3(0.98, 0.93, 0.80) : bk; c = mix(c, oc, step(0.5, t) * step(t, 0.88) * 0.45); s.h = 0.0; s.col = c * (0.92 + 0.12 * n); s.rough = 0.42; s.metal = 0.0; s.ao = 1.0; return s; }'],
    jali: [   // a marble screen cut into hexagons and stars, with the dark behind it
      'Surf surf(vec2 uv){ Surf s; vec2 p = uv * vec2(4.0, 4.0 / 1.7320508 * 1.7320508); vec2 r = vec2(1.0, 1.0), q = p; q.y *= 1.0; vec2 c1 = vec2(fract(q.x) - 0.5, fract(q.y) - 0.5), c2 = vec2(fract(q.x + 0.5) - 0.5, fract(q.y + 0.5) - 0.5); vec2 c0 = dot(c1, c1) < dot(c2, c2) ? c1 : c2; vec2 a = abs(c0); float oct = max(max(a.x, a.y), (a.x + a.y) * 0.7071), hole = 1.0 - smoothstep(0.255, 0.285, oct), n = fbm(uv * 12.0, vec2(12.0));',
      '  vec2 a2 = abs(vec2(fract(q.x + 0.5) - 0.5, fract(q.y) - 0.5)), a3 = abs(vec2(fract(q.x) - 0.5, fract(q.y + 0.5) - 0.5)); float sq = min(a2.x + a2.y, a3.x + a3.y), h2 = 1.0 - smoothstep(0.125, 0.155, sq); hole = max(hole, h2); s.h = (1.0 - hole) * 0.02; vec3 c = mix(lin(vec3(0.80, 0.785, 0.755)) * (0.9 + 0.16 * n), vec3(0.030, 0.027, 0.024), hole); s.col = c; s.rough = mix(0.5, 0.95, hole); s.metal = 0.0; s.ao = mix(1.0, 0.25, hole); return s; }'],
    vault: [   // stucco drawn with a net of raised lines, as on the insides of the great arches
      'Surf surf(vec2 uv){ Surf s; vec2 p = vec2(uv.x * 4.0, uv.y * 4.0), g = abs(fract(vec2(p.x + p.y, p.x - p.y) * 0.5) - 0.5), g2 = abs(fract(p * 0.5 + 0.25) - 0.5); float d = min(g.x, g.y) * 0.9, d2 = min(g2.x, g2.y), l = 1.0 - smoothstep(0.012, 0.030, min(d, d2)), n = fbm(uv * 6.0, vec2(6.0)); s.h = l * 0.012; vec3 c = lin(vec3(0.80, 0.78, 0.745)) * (0.9 + 0.16 * n); s.col = c * mix(0.97, 1.05, l); s.rough = 0.6; s.metal = 0.0; s.ao = 0.9 + 0.1 * l; return s; }'],
    redfield: [   // the ground across the river and the lanes: pale dust, a little dry grass
      'Surf surf(vec2 uv){ Surf s; float n = fbm(uv * 5.0, vec2(5.0)), n2 = fbm(uv * 30.0, vec2(30.0)), g = fbm3(uv * 260.0, vec2(260.0)), gr = smoothstep(0.55, 0.72, fbm(uv * 11.0 + 6.0, vec2(11.0))) * smoothstep(0.35, 0.6, fbm3(vec2(uv.x * 180.0 + uv.y * 60.0, uv.y * 90.0), vec2(240.0, 90.0))); vec3 c = mix(lin(vec3(0.60, 0.52, 0.42)), lin(vec3(0.71, 0.635, 0.53)), n) * (0.82 + 0.3 * n2) * (0.88 + 0.24 * g); c = mix(c, lin(vec3(0.42, 0.43, 0.24)), gr * 0.7); s.h = n2 * 0.02 + g * 0.004 + gr * 0.01; s.col = c; s.rough = 0.95; s.metal = 0.0; s.ao = 0.85 + 0.15 * n2; return s; }'],
    flagstone: ['Surf surf(vec2 uv){ Surf s; vec2 ed, sz; vec2 q = uv + (vec2(fbm3(uv * 6.0, vec2(6.0)), fbm3(uv * 6.0 + 9.0, vec2(6.0))) - 0.5) * 0.02; vec3 b = blocks(q, 5.0, 3.0, 0.85, 0.7, ed, sz); float n = fbm(uv * 8.0 + b.z * 13.0, vec2(8.0)), n2 = fbm(uv * 40.0, vec2(40.0)), g = fbm3(uv * 190.0, vec2(190.0)), jd = min(ed.x, ed.y) * SIZE + (n2 - 0.5) * 0.05, m = smoothstep(0.012, 0.034, jd);',
      '  s.h = m * (0.02 + (b.z - 0.5) * 0.02 + n * 0.02 + n2 * 0.006) + g * 0.0015; vec3 c = mix(lin(vec3(0.61, 0.54, 0.435)), lin(vec3(0.745, 0.68, 0.565)), b.z) * (0.82 + 0.34 * n) * (0.9 + 0.2 * n2); s.col = mix(lin(vec3(0.69, 0.60, 0.465)) * (0.85 + 0.25 * n2), c, m); s.rough = mix(0.98, 0.88, m); s.metal = 0.0; s.ao = mix(0.75, 1.0, m); return s; }']
  });
  SURF.romagravel = SURF.gravelled.map(q => q.replace('s.col = c;', 's.col = c * vec3(0.60, 0.555, 0.50);'));      // the brown volcanic grit of the walks in the Forum

  /* ---------- windows ---------- */
  // Each is painted over one opening, x across and y up, both 0 to 1; WH is the size (metres) it was drawn for. metal
  // says where there is glass (1) and where there is frame (0). Walls lay these behind their openings (see FACADE).
  const WHEAD = [
    'uniform vec2 WH;',
    'float box2(vec2 p, vec2 c, vec2 h){ vec2 q = abs(p - c) - h; return max(q.x, q.y); }',
    'void frame(inout Surf s, float d, vec3 col, float hgt, float rough){ float m = 1.0 - smoothstep(-0.0035, 0.0035, d); s.col = mix(s.col, col, m); s.h = max(s.h, m * hgt * smoothstep(0.0, 0.02, -d + 0.004)); s.rough = mix(s.rough, rough, m); s.metal *= 1.0 - m; s.ao = min(s.ao, mix(mix(0.55, 1.0, smoothstep(0.0, 0.06, d)), 1.0, m)); }',
    // leaded lights: small panes in lead, each tipped a hair; k = 0 diamonds, 1 upright rectangles
    'void leaded(inout Surf s, vec2 p, float k){ vec2 q = k < 0.5 ? vec2(p.x / 0.105 + p.y / 0.15, p.x / 0.105 - p.y / 0.15) : p / vec2(0.115, 0.165); vec2 id = floor(q), f = fract(q); float d = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 0.1; float a = h21(id + 40.0), b = h21(id + 91.0), c = h21(id + 143.0); float came = 1.0 - smoothstep(0.004, 0.0068, d);',
    '  s.h = mix(dot(f - 0.5, vec2(a, b) - 0.5) * 0.0045, 0.003, came); s.col = mix(mix(vec3(0.075, 0.09, 0.10), vec3(0.11, 0.115, 0.095), c) * (0.7 + 0.6 * a), vec3(0.05), came); s.rough = mix(0.05 + 0.12 * b * b, 0.7, came); s.metal = 1.0 - came; }',
    'void plain(inout Surf s, vec2 p, float k){ float w = fbm3(p * 3.0 + k * 17.0, vec2(512.0)); s.h = w * 0.0016; s.col = vec3(0.07, 0.085, 0.095) * (0.85 + 0.3 * w); s.rough = 0.045 + 0.05 * w; s.metal = 1.0; }',
    'Surf base(){ Surf s; s.h = 0.0; s.col = vec3(0.05); s.rough = 0.1; s.metal = 1.0; s.ao = 1.0; return s; }',
    'vec3 stone(vec2 p){ return lin(vec3(0.69, 0.665, 0.60)) * (0.8 + 0.32 * fbm(p * 14.0, vec2(512.0))); }',
    'vec3 white(vec2 p){ return lin(vec3(0.88, 0.87, 0.82)) * (0.9 + 0.14 * fbm3(p * 9.0, vec2(512.0))); }',
    // a double-hung sash: nx by ny panes in each half
    'Surf sash(vec2 uv, float nx, float ny, vec3 col){ Surf s = base(); vec2 p = uv * WH; float up = step(WH.y * 0.5, p.y); vec2 g = fract(vec2(uv.x * nx, uv.y * 2.0 * ny)), c = floor(vec2(uv.x * nx, uv.y * 2.0 * ny)); plain(s, p, h21(c)); s.h += dot(g - 0.5, vec2(h21(c + 3.0), h21(c + 7.0)) - 0.5) * 0.004;',
    '  vec2 e = min(g, 1.0 - g) * vec2(WH.x / nx, WH.y / (2.0 * ny)); frame(s, min(e.x, e.y) - 0.011, col, 0.012, 0.5); frame(s, abs(p.y - WH.y * 0.5) - 0.024, col, 0.03 + up * 0.02, 0.5); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.062, col, 0.03 + up * 0.02, 0.5); return s; }'
  ].join('\n');
  const WIN = {
    // three stone-framed lights in two rows, leaded
    mull3: [[1.9, 2.0], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; leaded(s, p, 1.0); vec3 st = stone(p); float x = fract(uv.x * 3.0), dx = min(x, 1.0 - x) * WH.x / 3.0; frame(s, dx - 0.055, st, 0.05, 0.9); frame(s, abs(p.y - WH.y * 0.58) - 0.05, st, 0.05, 0.9); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.085, st, 0.05, 0.9); return s; }'],
    // two lights with little arched heads
    mull2: [[1.25, 1.9], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; leaded(s, p, 1.0); vec3 st = stone(p); float x = fract(uv.x * 2.0), dx = min(x, 1.0 - x) * WH.x / 2.0; frame(s, dx - 0.055, st, 0.05, 0.9); float hw = WH.x * 0.25, cx = (x - 0.5) * WH.x * 0.5, top = WH.y - 0.085; float arch = length(vec2(abs(cx) + 0.1, max(p.y - (top - 0.26), 0.0))) - (hw - 0.055 + 0.1); if (p.y > top - 0.26) frame(s, -arch, st, 0.05, 0.9); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.085, st, 0.05, 0.9); return s; }'],
    // tall Gothic tracery: lancet lights under a cusped circle
    trac: [[2.4, 5.2], ['Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; leaded(s, p, 0.0); s.col = mix(s.col, s.col * vec3(1.5, 0.8, 0.9), step(0.7, h21(floor(p * 5.0)))); vec3 st = stone(p); float n = 3.0, x = fract(uv.x * n), lw = WH.x / n, cx = (x - 0.5) * lw, sp = WH.y * 0.56; float dx = min(x, 1.0 - x) * lw; float lan = max(length(vec2(abs(cx) + lw * 0.5, max(p.y - sp, 0.0))) - lw * 0.945, -1.0); if (p.y < sp + lw) frame(s, p.y < sp ? dx - 0.06 : -lan, st, 0.07, 0.9);',
      '  if (p.y >= sp + lw * 0.55) { vec2 q = p - vec2(WH.x * 0.5, sp + lw * 1.75); float r = length(q), a = atan(q.y, q.x); float foil = r - lw * (0.62 + 0.16 * abs(cos(a * 2.0))); float ring = abs(r - lw * 0.92) - 0.055; vec2 q2 = vec2(abs(q.x) - lw * 0.98, q.y + lw * 0.72); float r2 = length(q2), foil2 = r2 - lw * (0.32 + 0.07 * abs(cos(atan(q2.y, q2.x) * 1.5))); float open = min(foil, foil2); if (-lan < 0.06 || p.y > sp + lw * 0.95) frame(s, -open, st, 0.07, 0.9); frame(s, ring, st, 0.08, 0.9); }',
      '  frame(s, abs(p.y - sp * 0.5) - 0.05, st, 0.06, 0.9); return s; }'].join('\n')],
    sash66: [[1.1, 2.05], 'Surf surf(vec2 uv){ return sash(uv, 3.0, 2.0, white(uv * WH)); }'],
    sash22: [[1.1, 2.2], 'Surf surf(vec2 uv){ return sash(uv, 2.0, 1.0, lin(vec3(0.20, 0.155, 0.12)) * (0.85 + 0.3 * vn(uv * 60.0, vec2(60.0)))); }'],
    sash11: [[1.05, 1.8], 'Surf surf(vec2 uv){ return sash(uv, 1.0, 1.0, white(uv * WH)); }'],
    // bronze-finished aluminium: a fixed light over an opening one
    alum: [[1.7, 1.9], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; float k = step(0.5, uv.x) + 2.0 * step(0.36, uv.y); plain(s, p, k * 0.31); s.h += dot(uv - 0.5, vec2(h21(vec2(k, 3.0)), h21(vec2(k, 8.0))) - 0.5) * 0.004; vec3 c = lin(vec3(0.21, 0.195, 0.18)); frame(s, abs(p.x - WH.x * 0.5) - 0.028, c, 0.035, 0.4); frame(s, abs(p.y - WH.y * 0.36) - 0.026, c, 0.035, 0.4); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.05, c, 0.035, 0.4); return s; }'],
    // a wall of glass: tall sheets, thin fins, a solid band at each floor
    curtain: [[3.6, 3.7], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; vec2 c = floor(vec2(uv.x * 3.0, uv.y * 2.0)); plain(s, p, h21(c)); s.h += dot(fract(vec2(uv.x * 3.0, uv.y * 2.0)) - 0.5, vec2(h21(c + 3.0), h21(c + 8.0)) - 0.5) * 0.006; vec3 al = lin(vec3(0.62, 0.63, 0.64)); float sp = step(p.y, 0.55); s.col = mix(s.col, lin(vec3(0.33, 0.36, 0.38)), sp); s.metal *= 1.0 - sp * 0.7; float x = fract(uv.x * 3.0), dx = min(x, 1.0 - x) * WH.x / 3.0; frame(s, dx - 0.026, al, 0.09, 0.35); frame(s, abs(p.y - 0.55) - 0.024, al, 0.05, 0.35); frame(s, min(p.y, WH.y - p.y) - 0.03, al, 0.05, 0.35); return s; }'],
    // a shop front: big panes over a panelled stall riser, a row of small lights above
    shop: [[3.4, 3.0], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; vec2 c = vec2(floor(uv.x * 2.0), step(2.35, p.y)); plain(s, p, h21(c + 2.0)); vec3 w = lin(vec3(0.16, 0.17, 0.165)); float x = fract(uv.x * 2.0), dx = min(x, 1.0 - x) * WH.x / 2.0; frame(s, 0.5 - p.y > 0.0 ? -1.0 : 1.0, w, 0.03, 0.5); vec2 g = vec2(fract(uv.x * 4.0) - 0.5, p.y / 0.5 - 0.5); if (p.y < 0.5) { float pn = max(abs(g.x) - 0.40, abs(g.y) - 0.34); s.h -= 0.012 * (1.0 - smoothstep(-0.03, 0.0, pn)); s.ao = mix(0.75, 1.0, smoothstep(0.0, 0.05, abs(pn))); } frame(s, dx - 0.035, w, 0.045, 0.5); frame(s, abs(p.y - 2.35) - 0.04, w, 0.045, 0.5); float x4 = fract(uv.x * 8.0); if (p.y > 2.35) frame(s, min(x4, 1.0 - x4) * WH.x / 8.0 - 0.012, w, 0.03, 0.5); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.07, w, 0.05, 0.5); return s; }'],
    // a round-headed sash with a fan of bars in its head
    fan: [[1.2, 2.6], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; float sp = WH.y - WH.x * 0.5; vec3 w = white(p); vec2 c = floor(vec2(uv.x * 3.0, p.y / sp * 5.0)); plain(s, p, h21(c)); s.h += dot(fract(vec2(uv.x * 3.0, p.y / sp * 5.0)) - 0.5, vec2(h21(c + 3.0), h21(c + 8.0)) - 0.5) * 0.004; if (p.y < sp) { vec2 g = fract(vec2(uv.x * 3.0, p.y / sp * 5.0)); vec2 e = min(g, 1.0 - g) * vec2(WH.x / 3.0, sp / 5.0); frame(s, min(e.x, e.y) - 0.012, w, 0.014, 0.5); } else { vec2 q = p - vec2(WH.x * 0.5, sp); float r = length(q), a = atan(q.y, q.x) / 3.14159 * 5.0, f = fract(a); if (r > WH.x * 0.2) frame(s, min(f, 1.0 - f) / 5.0 * 3.14159 * r - 0.011, w, 0.014, 0.5); frame(s, abs(r - WH.x * 0.2) - 0.012, w, 0.014, 0.5); } frame(s, abs(p.y - sp) - 0.026, w, 0.03, 0.5); return s; }'],
    // small panes in black steel
    steel: [[2.4, 2.4], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; vec2 n = vec2(4.0, 5.0), c = floor(uv * n), g = fract(uv * n); plain(s, p, h21(c)); s.h += dot(g - 0.5, vec2(h21(c + 3.0), h21(c + 8.0)) - 0.5) * 0.006; vec3 w = vec3(0.02, 0.022, 0.022); vec2 e = min(g, 1.0 - g) * WH / n; frame(s, min(e.x, e.y) - 0.013, w, 0.02, 0.5); frame(s, abs(p.x - WH.x * 0.5) - 0.022, w, 0.03, 0.5); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.045, w, 0.03, 0.5); return s; }'],
    // the open side of a parking garage: dark, with a low wall and cables
    slot: [[7.0, 2.0], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; s.metal = 0.0; s.rough = 0.95; s.col = vec3(0.016, 0.015, 0.014) * (0.5 + 1.2 * uv.y); s.col += vec3(0.05, 0.045, 0.035) * smoothstep(0.75, 0.95, uv.y) * step(0.4, fract(p.x * 0.29)) * (1.0 - step(0.6, fract(p.x * 0.29))); return s; }'],
    // white-framed casements with small leaded panes, for half-timbered houses
    case: [[1.6, 1.35], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; leaded(s, p, 0.0); vec3 w = lin(vec3(0.25, 0.19, 0.14)); float x = fract(uv.x * 3.0), dx = min(x, 1.0 - x) * WH.x / 3.0; frame(s, dx - 0.04, w, 0.03, 0.6); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.06, w, 0.03, 0.6); return s; }'],
    // boarded double doors
    // a Paris window: two tall leaves that open inwards, a light above, and an iron guard across the foot of it
    french: [[1.25, 2.45], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; vec3 w = lin(vec3(0.86, 0.85, 0.81)) * (0.92 + 0.1 * fbm3(p * 9.0, vec2(512.0))); vec2 c = vec2(step(0.5, uv.x), floor(p.y / 0.62)); plain(s, p, h21(c)); s.h += dot(vec2(fract(uv.x * 2.0), fract(p.y / 0.62)) - 0.5, vec2(h21(c + 3.0), h21(c + 8.0)) - 0.5) * 0.004; float x = fract(uv.x * 2.0), dx = min(x, 1.0 - x) * WH.x * 0.5; frame(s, min(fract(p.y / 0.62), 1.0 - fract(p.y / 0.62)) * 0.62 - 0.013, w, 0.016, 0.5); frame(s, dx - 0.052, w, 0.03, 0.5); frame(s, p.y - 0.30, w, 0.028, 0.5); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.06, w, 0.034, 0.5);' +
      ' if (p.y < 0.95) { vec3 k = vec3(0.012, 0.013, 0.014); float bx = fract(p.x / 0.115) - 0.5; vec2 q = vec2(bx * 0.115, p.y - 0.70); float d = min(abs(bx) * 0.115 - 0.0085, abs(length(q) - 0.045) - 0.008); d = max(d, p.y - 0.90); d = min(d, abs(p.y - 0.90) - 0.020); d = min(d, abs(p.y - 0.12) - 0.012); d = min(d, abs(p.y - 0.60) - 0.008); if (p.y > 0.10) frame(s, d, k, 0.07, 0.5); } return s; }'],
    door: [[1.9, 2.8], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; s.metal = 0.0; float x = p.x / 0.16, k = h21(vec2(floor(x), 5.0)), f = fract(x), gr = fbm(vec2(p.x * 90.0, p.y * 4.0 + k * 9.0), vec2(512.0)); float gv = smoothstep(0.0, 0.07, min(f, 1.0 - f)); s.h = gv * 0.006 + gr * 0.001; s.col = lin(vec3(0.30, 0.19, 0.115)) * (0.7 + 0.35 * k) * (0.7 + 0.5 * gr) * mix(0.4, 1.0, gv); s.rough = 0.6; s.ao = mix(0.5, 1.0, gv); vec3 ir = vec3(0.012); for (int i = 0; i < 3; i++) { float y = WH.y * (0.16 + 0.3 * float(i)); frame(s, max(abs(p.y - y) - 0.032, abs(abs(p.x - WH.x * 0.5) - WH.x * 0.26) - WH.x * 0.2), ir, 0.014, 0.5); } frame(s, abs(p.x - WH.x * 0.5) - 0.008, vec3(0.004), 0.0, 0.9); frame(s, length(p - vec2(WH.x * 0.5 + 0.13, 1.05)) - 0.035, ir, 0.02, 0.4); return s; }'],
    // glazed double doors in dark metal
    gdoor: [[2.2, 2.7], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; plain(s, p, step(0.5, uv.x)); vec3 w = lin(vec3(0.17, 0.155, 0.14)); frame(s, abs(p.x - WH.x * 0.5) - 0.06, w, 0.04, 0.45); frame(s, p.y - 0.24, w, 0.04, 0.45); frame(s, abs(p.y - 2.15) - 0.05, w, 0.04, 0.45); vec2 o = min(p, WH - p); frame(s, min(o.x, o.y) - 0.09, w, 0.04, 0.45); frame(s, max(abs(abs(p.x - WH.x * 0.5) - 0.15) - 0.016, abs(p.y - 1.1) - 0.24), vec3(0.4, 0.36, 0.3), 0.06, 0.3); return s; }'],
    // open shutters either side of a deep window (green, then brown): the leaves lie back against the wall
    shutg: [[2.05, 1.95], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; float w = 0.50, L = min(p.x, WH.x - p.x), n = fbm(p * vec2(14.0, 5.0), vec2(512.0)); if (L < w) { s.metal = 0.0; s.rough = 0.62; vec3 c = lin(vec3(0.255, 0.33, 0.265)) * (0.72 + 0.5 * n); float sl = fract(p.y / 0.055), fr = min(min(L, w - L), min(p.y, WH.y - p.y)), mid = abs(p.y - WH.y * 0.46), rail = step(fr, 0.055) + step(mid, 0.045); s.col = c * (rail > 0.5 ? 1.0 : 0.42 + 0.62 * sl); s.h = rail > 0.5 ? 0.034 : 0.012 + 0.016 * sl; s.ao = rail > 0.5 ? 1.0 : 0.6 + 0.4 * sl; } else { float x = (L - w); plain(s, p, h21(vec2(step(WH.x * 0.5, p.x), floor(p.y / 0.62)))); vec3 f = lin(vec3(0.80, 0.78, 0.72)) * (0.85 + 0.2 * n); frame(s, abs(p.x - WH.x * 0.5) - 0.045, f, 0.012, 0.5); frame(s, x - 0.085, f, 0.012, 0.5); frame(s, WH.y - p.y - 0.09, f, 0.012, 0.5); frame(s, p.y - 0.09, f, 0.012, 0.5); frame(s, abs(p.y - WH.y * 0.68) - 0.022, f, 0.012, 0.5); float sh = smoothstep(0.0, 0.22, WH.y - p.y) * smoothstep(0.0, 0.10, x); s.col *= 0.35 + 0.65 * sh; s.h -= 0.03; s.ao = 0.45 + 0.55 * sh; } return s; }'],
    shutb: [[2.05, 1.95], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; float w = 0.50, L = min(p.x, WH.x - p.x), n = fbm(p * vec2(14.0, 5.0), vec2(512.0)); if (L < w) { s.metal = 0.0; s.rough = 0.62; vec3 c = lin(vec3(0.40, 0.31, 0.235)) * (0.72 + 0.5 * n); float sl = fract(p.y / 0.055), fr = min(min(L, w - L), min(p.y, WH.y - p.y)), mid = abs(p.y - WH.y * 0.46), rail = step(fr, 0.055) + step(mid, 0.045); s.col = c * (rail > 0.5 ? 1.0 : 0.42 + 0.62 * sl); s.h = rail > 0.5 ? 0.034 : 0.012 + 0.016 * sl; s.ao = rail > 0.5 ? 1.0 : 0.6 + 0.4 * sl; } else { float x = (L - w); plain(s, p, h21(vec2(step(WH.x * 0.5, p.x), floor(p.y / 0.62)))); vec3 f = lin(vec3(0.80, 0.77, 0.70)) * (0.85 + 0.2 * n); frame(s, abs(p.x - WH.x * 0.5) - 0.045, f, 0.012, 0.5); frame(s, x - 0.085, f, 0.012, 0.5); frame(s, WH.y - p.y - 0.09, f, 0.012, 0.5); frame(s, p.y - 0.09, f, 0.012, 0.5); frame(s, abs(p.y - WH.y * 0.68) - 0.022, f, 0.012, 0.5); float sh = smoothstep(0.0, 0.22, WH.y - p.y) * smoothstep(0.0, 0.10, x); s.col *= 0.35 + 0.65 * sh; s.h -= 0.03; s.ao = 0.45 + 0.55 * sh; } return s; }'],
    // the round-headed doorway of a shop or a garage in an old Roman house: dark boards, a barred light above
    arco: [[2.4, 3.1], 'Surf surf(vec2 uv){ Surf s = base(); vec2 p = uv * WH; float n = fbm(vec2(p.x * 30.0, p.y * 3.0), vec2(512.0)), f = fract(p.x / 0.2), y = 2.05; s.metal = 0.0; if (p.y < y) { s.col = lin(vec3(0.27, 0.20, 0.145)) * (0.7 + 0.5 * n) * mix(0.45, 1.0, smoothstep(0.0, 0.08, min(f, 1.0 - f))); s.rough = 0.6; s.h = smoothstep(0.0, 0.08, min(f, 1.0 - f)) * 0.008; frame(s, abs(p.x - WH.x * 0.5) - 0.012, vec3(0.006), 0.0, 0.9); frame(s, abs(abs(p.y - y * 0.5) - y * 0.36) - 0.05, lin(vec3(0.25, 0.185, 0.135)), 0.02, 0.6); } else { plain(s, p, 0.4); float b = abs(fract(p.x / 0.14) - 0.5) * 0.14; frame(s, b - 0.009, vec3(0.012), 0.02, 0.5); } frame(s, abs(p.y - y) - 0.06, lin(vec3(0.24, 0.18, 0.13)), 0.03, 0.6); return s; }']
  };

  /* ---------- walls: which stone, which windows, how far apart ---------- */
  // bay: how wide one window's share of the wall is; gf / fh: the height of the ground floor and of each floor above;
  // win: ground, middle and top floors as [picture, width, height, sill above the floor, head (0 flat, 1 low arch,
  // 2 pointed, 3 round), how deep it is set, width of the stone round it, width of the frame]
  const FA = {
    gothic:      { wall: 'schist', roof: 'slate', bay: 3.3, gf: 4.0, fh: 3.35, trim: [1, 0.98, 0.93], win: [['mull3', 1.75, 1.75, 1.25, 0, 0.26, 0.15, 0.0], ['mull3', 1.75, 1.65, 0.95, 0, 0.26, 0.15, 0.0], ['mull2', 1.2, 1.55, 0.95, 0, 0.26, 0.15, 0.0]], band: 1 },
    limegothic:  { wall: 'lime', roof: 'slate', bay: 3.9, gf: 4.6, fh: 4.3, trim: [1.02, 1.0, 0.96], win: [['mull3', 2.2, 2.3, 1.3, 1, 0.32, 0.18, 0.0], ['mull3', 2.2, 2.7, 0.9, 1, 0.32, 0.18, 0.0], ['mull2', 1.5, 2.0, 0.9, 1, 0.3, 0.16, 0.0]], band: 1 },
    chicago:     { wall: 'lime', roof: 'tile', bay: 3.7, gf: 4.6, fh: 4.2, tint: [0.94, 0.94, 0.95], trim: [1.0, 0.99, 0.96], win: [['mull3', 2.1, 2.3, 1.3, 1, 0.32, 0.18, 0.0], ['mull3', 2.1, 2.6, 0.9, 1, 0.32, 0.18, 0.0], ['mull2', 1.5, 2.0, 0.9, 1, 0.3, 0.16, 0.0]], band: 1 },
    greystone:   { wall: 'lime', roof: 'gravel', bay: 3.0, gf: 4.0, fh: 3.6, tint: [0.86, 0.86, 0.87], trim: [0.92, 0.92, 0.92], win: [['sash11', 1.15, 2.1, 1.0, 3, 0.26, 0.2, 0.06], ['sash11', 1.15, 2.0, 0.8, 0, 0.26, 0.2, 0.06], ['sash11', 1.1, 1.7, 0.8, 0, 0.26, 0.2, 0.06]], band: 1 },
    walkup:      { wall: 'brick', roof: 'gravel', bay: 3.0, gf: 3.9, fh: 3.3, tint: [0.92, 0.88, 0.84], trim: [1.0, 0.97, 0.9], win: [['sash11', 1.25, 1.9, 0.9, 0, 0.2, 0.2, 0.05], ['sash11', 1.25, 1.8, 0.8, 0, 0.2, 0.2, 0.05], ['sash11', 1.2, 1.7, 0.8, 0, 0.2, 0.2, 0.05]], band: 1 },
    regenstein:  { wall: 'lime', roof: 'gravel', bay: 2.1, gf: 4.2, fh: 3.9, tint: [0.8, 0.79, 0.78], trim: [1, 1, 1], win: [['alum', 0.62, 3.2, 0.5, 0, 0.75, 0.0, 0.0], ['alum', 0.62, 3.0, 0.45, 0, 0.75, 0.0, 0.0], ['alum', 0.62, 3.0, 0.45, 0, 0.75, 0.0, 0.0]] },
    shaft:       { wall: 'brick', roof: 'gravel', bay: 4.4, gf: 5.0, fh: 4.4, tint: [0.8, 0.72, 0.66], trim: [1, 1, 1], win: [['curtain', 3.0, 3.8, 0.3, 0, 0.6, 0.0, 0.0], ['alum', 0.8, 3.0, 0.7, 0, 0.7, 0.0, 0.0], ['alum', 0.8, 3.0, 0.7, 0, 0.7, 0.0, 0.0]] },
    fins:        { wall: 'concrete', roof: 'gravel', bay: 2.2, gf: 5.0, fh: 3.5, tint: [1.08, 1.07, 1.04], trim: [1, 1, 1], win: [['curtain', 1.75, 4.5, 0.2, 0, 0.5, 0.0, 0.0], ['alum', 1.35, 3.0, 0.25, 0, 0.55, 0.0, 0.0], ['alum', 1.35, 3.0, 0.25, 0, 0.55, 0.0, 0.0]] },
    palevsky:    { wall: 'brick', roof: 'gravel', bay: 3.3, gf: 4.0, fh: 3.3, tint: [1.0, 0.82, 0.62], trim: [1, 1, 1], win: [['alum', 2.0, 2.4, 0.8, 0, 0.18, 0.0, 0.0], ['alum', 1.7, 1.9, 0.85, 0, 0.18, 0.0, 0.0], ['alum', 1.7, 1.9, 0.85, 0, 0.18, 0.0, 0.0]] },
    brickgothic: { wall: 'brick', roof: 'slate', bay: 3.6, gf: 4.4, fh: 4.0, trim: [1, 0.98, 0.93], win: [['mull3', 2.0, 2.0, 1.2, 0, 0.24, 0.24, 0.0], ['mull3', 2.0, 2.2, 0.9, 0, 0.24, 0.24, 0.0], ['mull2', 1.4, 1.8, 0.9, 1, 0.24, 0.2, 0.0]], band: 1 },
    firestone:   { wall: 'schist', roof: 'gravel', bay: 3.8, gf: 5.0, fh: 4.2, trim: [1, 0.98, 0.93], win: [['mull3', 2.2, 2.8, 1.2, 1, 0.3, 0.18, 0.0], ['mull3', 2.2, 2.3, 0.9, 0, 0.3, 0.18, 0.0], ['mull2', 1.4, 1.8, 0.9, 0, 0.3, 0.16, 0.0]], band: 1, crown: 1 },
    sandstone:   { wall: 'sand', roof: 'slate', bay: 3.2, gf: 4.0, fh: 3.5, trim: [0.86, 0.72, 0.54], win: [['sash66', 1.1, 2.1, 1.0, 0, 0.22, 0.16, 0.07], ['sash66', 1.1, 2.1, 0.85, 0, 0.22, 0.16, 0.07], ['sash66', 1.1, 1.8, 0.8, 0, 0.22, 0.16, 0.07]], band: 1 },
    brownstone:  { wall: 'brown', roof: 'slate', bay: 3.7, gf: 4.7, fh: 4.2, trim: [0.62, 0.47, 0.39], win: [['sash22', 1.3, 2.5, 1.1, 2, 0.34, 0.2, 0.09], ['sash22', 1.3, 2.4, 0.9, 3, 0.34, 0.2, 0.09], ['sash22', 1.2, 1.9, 0.8, 0, 0.3, 0.18, 0.09]], band: 1 },
    romanesque:  { wall: 'granite', roof: 'slate', bay: 3.8, gf: 5.0, fh: 4.6, trim: [0.58, 0.42, 0.34], win: [['sash22', 1.5, 2.6, 1.2, 3, 0.4, 0.3, 0.09], ['sash22', 1.5, 2.8, 0.9, 3, 0.4, 0.3, 0.09], ['sash22', 1.2, 1.9, 0.8, 0, 0.35, 0.22, 0.09]], band: 1 },
    victorian:   { wall: 'schist', roof: 'slate', bay: 3.2, gf: 4.2, fh: 3.9, tint: [0.92, 0.95, 1.0], trim: [0.62, 0.6, 0.58], win: [['sash22', 1.15, 2.3, 1.05, 2, 0.3, 0.2, 0.08], ['sash22', 1.15, 2.2, 0.85, 1, 0.3, 0.2, 0.08], ['sash22', 1.0, 1.9, 0.8, 2, 0.3, 0.18, 0.08]], band: 1 },
    palazzo:     { wall: 'sand', roof: 'slate', bay: 3.5, gf: 4.3, fh: 4.0, tint: [0.9, 0.88, 0.85], trim: [0.72, 0.58, 0.45], win: [['fan', 1.25, 2.6, 1.0, 3, 0.26, 0.22, 0.07], ['sash66', 1.2, 2.3, 0.85, 0, 0.26, 0.2, 0.07], ['sash66', 1.1, 1.7, 0.9, 0, 0.24, 0.18, 0.07]], band: 1 },
    colonial:    { wall: 'brick', roof: 'slate', bay: 2.9, gf: 3.6, fh: 3.1, trim: [1.12, 1.1, 1.05], win: [['sash66', 1.05, 1.85, 0.85, 0, 0.13, 0.12, 0.06], ['sash66', 1.05, 1.7, 0.75, 0, 0.13, 0.12, 0.06], ['sash66', 1.0, 1.35, 0.8, 0, 0.13, 0.12, 0.06]] },
    brick:       { wall: 'brick', roof: 'slate', bay: 3.1, gf: 3.9, fh: 3.4, trim: [1.05, 1.02, 0.96], win: [['sash66', 1.15, 2.0, 0.95, 0, 0.16, 0.14, 0.06], ['sash66', 1.15, 1.9, 0.8, 0, 0.16, 0.14, 0.06], ['sash66', 1.05, 1.5, 0.8, 0, 0.16, 0.14, 0.06]], band: 1 },
    house:       { wall: 'clap', roof: 'shingle', bay: 3.0, gf: 3.2, fh: 2.9, trim: [1.1, 1.1, 1.08], win: [['sash11', 0.95, 1.65, 0.8, 0, 0.07, 0.11, 0.05], ['sash11', 0.95, 1.5, 0.75, 0, 0.07, 0.11, 0.05], ['sash11', 0.9, 1.3, 0.8, 0, 0.07, 0.11, 0.05]] },
    tudor:       { wall: 'stucco', roof: 'slate', bay: 3.4, gf: 3.6, fh: 3.1, trim: [0.28, 0.2, 0.14], win: [['case', 1.7, 1.4, 1.0, 0, 0.1, 0.13, 0.05], ['case', 1.7, 1.3, 0.9, 0, 0.1, 0.13, 0.05], ['case', 1.2, 1.1, 0.9, 0, 0.1, 0.13, 0.05]], timber: 1 },
    cairobrick:  { wall: 'cairo', roof: 'concrete', bay: 3.05, gf: 3.05, fh: 3.05, trim: [0.8, 0.76, 0.7], win: [['shop', 2.3, 2.3, 0.1, 0, 0.2, 0.0, 0.0], ['alum', 1.25, 1.35, 1.0, 0, 0.16, 0.0, 0.05], ['slot', 1.25, 1.35, 1.0, 0, 0.22, 0.0, 0.0]] },
    cairoplaster: { wall: 'stucco', roof: 'concrete', bay: 3.05, gf: 3.05, fh: 3.05, tint: [0.88, 0.76, 0.60], trim: [0.86, 0.78, 0.66], win: [['shop', 2.3, 2.3, 0.1, 0, 0.2, 0.0, 0.0], ['french', 1.2, 2.1, 0.15, 0, 0.2, 0.10, 0.05], ['alum', 1.25, 1.35, 1.0, 0, 0.16, 0.08, 0.05]], band: 1 },
    agrabrick:   { wall: 'brick', roof: 'concrete', bay: 3.05, gf: 3.05, fh: 3.05, tint: [1.02, 0.86, 0.76], trim: [0.72, 0.68, 0.62], win: [['shop', 2.3, 2.3, 0.1, 0, 0.2, 0.0, 0.0], ['case', 1.1, 1.35, 1.0, 0, 0.16, 0.0, 0.05], ['slot', 1.1, 1.35, 1.0, 0, 0.22, 0.0, 0.0]] },
    agraplaster: { wall: 'stucco', roof: 'concrete', bay: 3.05, gf: 3.05, fh: 3.05, tint: [0.90, 0.80, 0.60], trim: [0.82, 0.74, 0.62], win: [['shop', 2.3, 2.3, 0.1, 0, 0.2, 0.0, 0.0], ['case', 1.1, 1.35, 1.0, 0, 0.16, 0.10, 0.05], ['french', 1.2, 2.1, 0.15, 0, 0.2, 0.08, 0.05]], band: 1 },
    agrawhite:   { wall: 'stucco', roof: 'concrete', bay: 3.05, gf: 3.05, fh: 3.05, tint: [0.86, 0.84, 0.80], trim: [0.9, 0.88, 0.84], win: [['shop', 2.3, 2.3, 0.1, 0, 0.2, 0.0, 0.0], ['case', 1.1, 1.35, 1.0, 0, 0.16, 0.10, 0.05], ['case', 1.1, 1.35, 1.0, 0, 0.16, 0.10, 0.05]], band: 1 },
    agrapink:    { wall: 'stucco', roof: 'concrete', bay: 3.05, gf: 3.05, fh: 3.05, tint: [0.88, 0.60, 0.52], trim: [0.9, 0.84, 0.76], win: [['shop', 2.3, 2.3, 0.1, 0, 0.2, 0.0, 0.0], ['case', 1.1, 1.35, 1.0, 0, 0.16, 0.10, 0.05], ['case', 1.1, 1.35, 1.0, 0, 0.16, 0.10, 0.05]], band: 1 },
    agrablue:    { wall: 'stucco', roof: 'concrete', bay: 3.05, gf: 3.05, fh: 3.05, tint: [0.52, 0.68, 0.76], trim: [0.86, 0.88, 0.86], win: [['shop', 2.3, 2.3, 0.1, 0, 0.2, 0.0, 0.0], ['case', 1.1, 1.35, 1.0, 0, 0.16, 0.10, 0.05], ['case', 1.1, 1.35, 1.0, 0, 0.16, 0.10, 0.05]], band: 1 },
    cairopaint:  { wall: 'stucco', roof: 'concrete', bay: 3.05, gf: 3.05, fh: 3.05, tint: [0.80, 0.72, 0.64], trim: [0.9, 0.86, 0.78], win: [['shop', 2.3, 2.3, 0.1, 0, 0.2, 0.0, 0.0], ['alum', 1.3, 1.4, 0.95, 0, 0.16, 0.10, 0.05], ['alum', 1.3, 1.4, 0.95, 0, 0.16, 0.10, 0.05]], band: 1 },
    gizahut:     { wall: 'mason', roof: 'debris', bay: 4.4, gf: 3.4, fh: 3.1, tint: [0.92, 0.88, 0.82], trim: [0.86, 0.8, 0.7], win: [['alum', 1.0, 1.0, 1.35, 0, 0.2, 0.0, 0.05], ['alum', 1.0, 1.1, 1.0, 0, 0.2, 0.0, 0.05], ['alum', 1.0, 1.1, 1.0, 0, 0.2, 0.0, 0.05]] },
    shop:        { wall: 'brick', roof: 'gravel', bay: 3.9, gf: 4.2, fh: 3.4, trim: [0.95, 0.92, 0.85], win: [['shop', 3.35, 3.0, 0.12, 0, 0.18, 0.12, 0.0], ['sash11', 1.1, 1.8, 0.85, 1, 0.16, 0.14, 0.05], ['sash11', 1.1, 1.6, 0.8, 0, 0.16, 0.14, 0.05]], band: 1 },
    whitechurch: { wall: 'stucco', roof: 'slate', bay: 4.4, gf: 9.5, fh: 5.0, trim: [1.0, 0.98, 0.94], win: [['fan', 1.7, 5.2, 2.2, 3, 0.3, 0.2, 0.08], ['fan', 1.4, 2.6, 1.0, 3, 0.3, 0.2, 0.08], ['fan', 1.4, 2.6, 1.0, 3, 0.3, 0.2, 0.08]] },
    brickmodern: { wall: 'brick', roof: 'gravel', bay: 3.6, gf: 4.3, fh: 3.9, tint: [0.94, 0.9, 0.86], trim: [0.96, 0.93, 0.87], win: [['alum', 2.0, 2.3, 0.8, 0, 0.2, 0.0, 0.0], ['alum', 1.9, 1.9, 0.95, 0, 0.2, 0.0, 0.0], ['alum', 1.9, 1.9, 0.95, 0, 0.2, 0.0, 0.0]], band: 2 },
    limemodern:  { wall: 'lime', roof: 'gravel', bay: 4.6, gf: 5.2, fh: 4.6, trim: [1, 1, 1], win: [['curtain', 3.7, 4.3, 0.2, 0, 0.35, 0.0, 0.0], ['alum', 1.6, 3.2, 0.7, 0, 0.35, 0.0, 0.0], ['alum', 1.6, 3.2, 0.7, 0, 0.35, 0.0, 0.0]] },
    concrete:    { wall: 'concrete', roof: 'gravel', bay: 3.6, gf: 3.4, fh: 3.1, trim: [1, 1, 1], win: [['alum', 2.7, 2.3, 0.35, 0, 0.45, 0.0, 0.0], ['alum', 2.7, 2.1, 0.45, 0, 0.45, 0.0, 0.0], ['alum', 2.7, 2.1, 0.45, 0, 0.45, 0.0, 0.0]] },
    granite:     { wall: 'granite', roof: 'gravel', bay: 3.6, gf: 5.0, fh: 4.0, trim: [0.8, 0.78, 0.75], win: [['alum', 2.4, 3.2, 0.7, 0, 0.4, 0.0, 0.0], ['alum', 1.7, 2.3, 0.8, 0, 0.4, 0.0, 0.0], ['alum', 1.7, 2.3, 0.8, 0, 0.4, 0.0, 0.0]] },
    glass:       { wall: 'panel', roof: 'gravel', bay: 3.6, gf: 4.4, fh: 4.2, trim: [1, 1, 1], win: [['curtain', 3.52, 4.3, 0.05, 0, 0.06, 0.0, 0.0], ['curtain', 3.52, 4.1, 0.05, 0, 0.06, 0.0, 0.0], ['curtain', 3.52, 4.1, 0.05, 0, 0.06, 0.0, 0.0]] },
    steel:       { wall: 'panel', roof: 'lead', bay: 5.2, gf: 5.0, fh: 4.6, trim: [1, 1, 1], win: [['curtain', 4.2, 4.2, 0.2, 0, 0.25, 0.0, 0.0], ['steel', 2.4, 2.4, 1.0, 0, 0.25, 0.0, 0.0], ['steel', 2.4, 2.4, 1.0, 0, 0.25, 0.0, 0.0]] },
    aggregate:   { wall: 'concrete', roof: 'gravel', bay: 7.2, gf: 5.8, fh: 5.0, tint: [0.72, 0.66, 0.60], trim: [1, 1, 1], win: [['curtain', 4.4, 4.6, 0.2, 0, 0.5, 0.0, 0.0], ['alum', 1.2, 3.4, 0.8, 0, 0.6, 0.0, 0.0], ['alum', 1.2, 3.4, 0.8, 0, 0.6, 0.0, 0.0]] },
    garage:      { wall: 'concrete', roof: 'concrete', bay: 8.0, gf: 3.3, fh: 3.1, trim: [1, 1, 1], win: [['slot', 7.2, 1.75, 1.05, 0, 0.5, 0.0, 0.0], ['slot', 7.2, 1.55, 1.05, 0, 0.5, 0.0, 0.0], ['slot', 7.2, 1.55, 1.05, 0, 0.5, 0.0, 0.0]] },
    robertson:   { wall: 'marble', roof: 'gravel', bay: 4.2, gf: 9.0, fh: 4.0, trim: [1, 1, 1], win: [['curtain', 3.4, 7.8, 0.2, 0, 0.3, 0.0, 0.0], ['alum', 1.2, 2.4, 0.7, 0, 0.6, 0.0, 0.0], ['alum', 1.2, 2.4, 0.7, 0, 0.6, 0.0, 0.0]] },
    federal:     { wall: 'marble', roof: 'gravel', bay: 4.3, gf: 5.4, fh: 4.7, tint: [0.93, 0.91, 0.87], trim: [1.0, 0.98, 0.94], win: [['sash22', 1.5, 3.1, 1.2, 0, 0.4, 0.24, 0.07], ['sash22', 1.5, 2.6, 0.95, 0, 0.4, 0.22, 0.07], ['sash22', 1.4, 1.6, 1.0, 0, 0.36, 0.2, 0.07]], band: 1 },
    tilestucco:  { wall: 'stucco', roof: 'tile', bay: 4.0, gf: 4.8, fh: 4.0, tint: [0.96, 0.93, 0.86], trim: [1.0, 0.97, 0.9], win: [['fan', 1.5, 3.0, 0.8, 3, 0.3, 0.2, 0.06], ['sash66', 1.2, 2.0, 0.9, 0, 0.26, 0.16, 0.06], ['sash66', 1.2, 1.8, 0.9, 0, 0.26, 0.16, 0.06]] },
    schisthouse: { wall: 'schist', roof: 'shingle', bay: 2.7, gf: 3.0, fh: 2.6, trim: [0.98, 0.96, 0.9], win: [['sash66', 0.95, 1.5, 0.85, 0, 0.24, 0.12, 0.06], ['sash66', 0.85, 1.1, 0.7, 0, 0.24, 0.12, 0.06], ['sash66', 0.85, 1.1, 0.7, 0, 0.24, 0.12, 0.06]] },
    kiosk:       { wall: 'wood', roof: 'lead', bay: 3.0, gf: 3.4, fh: 3.0, tint: [0.62, 0.55, 0.46], trim: [0.4, 0.38, 0.34], win: [['shop', 2.3, 1.7, 1.0, 0, 0.12, 0.08, 0.0], ['case', 1.6, 1.2, 0.9, 0, 0.1, 0.1, 0.05], ['case', 1.6, 1.2, 0.9, 0, 0.1, 0.1, 0.05]] },
    haussmann:   { wall: 'lime', roof: 'zinc', bay: 2.75, gf: 4.3, fh: 3.25, tint: [1.09, 1.0, 0.85], trim: [1.03, 0.965, 0.85], win: [['french', 1.35, 2.9, 0.5, 0, 0.42, 0.0, 0.06], ['french', 1.22, 2.45, 0.12, 0, 0.42, 0.17, 0.06], ['french', 1.12, 2.1, 0.16, 0, 0.38, 0.14, 0.06]], band: 1 },
    hausbrick:   { wall: 'brick', roof: 'zinc', bay: 2.9, gf: 4.3, fh: 3.2, tint: [0.92, 0.80, 0.72], trim: [1.0, 0.955, 0.87], win: [['french', 1.35, 2.9, 0.5, 0, 0.42, 0.24, 0.06], ['french', 1.25, 2.4, 0.12, 0, 0.42, 0.26, 0.06], ['french', 1.12, 2.0, 0.16, 0, 0.38, 0.2, 0.06]], band: 2 },
    plain30s:    { wall: 'stucco', roof: 'gravel', bay: 3.1, gf: 3.9, fh: 3.1, tint: [0.98, 0.93, 0.85], trim: [1.0, 0.96, 0.9], win: [['french', 1.7, 2.6, 0.4, 0, 0.3, 0.0, 0.05], ['french', 1.75, 2.1, 0.3, 0, 0.3, 0.09, 0.05], ['french', 1.75, 2.0, 0.3, 0, 0.3, 0.09, 0.05]], band: 1 },
    classic:     { wall: 'lime', roof: 'slate', bay: 3.6, gf: 5.4, fh: 4.8, tint: [1.0, 0.955, 0.865], trim: [1.0, 0.96, 0.88], win: [['sash66', 1.6, 3.5, 0.6, 1, 0.45, 0.24, 0.07], ['sash66', 1.45, 2.9, 0.5, 1, 0.42, 0.22, 0.07], ['sash66', 1.4, 2.4, 0.5, 0, 0.4, 0.2, 0.07]], band: 2 },
    chaillot:    { wall: 'pale', roof: 'gravel', bay: 4.6, gf: 6.4, fh: 11.0, tint: [1.02, 0.965, 0.87], trim: [1.0, 0.96, 0.88], win: [['curtain', 1.9, 3.6, 1.2, 0, 0.5, 0.0, 0.07], ['curtain', 2.3, 9.4, 0.7, 0, 0.7, 0.0, 0.07], ['curtain', 2.3, 9.4, 0.7, 0, 0.7, 0.0, 0.07]], band: 0 },
    annexe:      { wall: 'stucco', roof: 'zinc', bay: 3.4, gf: 3.4, fh: 3.0, tint: [0.92, 0.87, 0.79], trim: [0.96, 0.92, 0.85], win: [['french', 1.2, 2.1, 0.3, 0, 0.25, 0.08, 0.05], ['french', 1.2, 1.9, 0.3, 0, 0.25, 0.08, 0.05], ['french', 1.2, 1.9, 0.3, 0, 0.25, 0.08, 0.05]], band: 0 },
    temple:      { wall: 'marble', roof: 'lead', bay: 3.4, gf: 9.0, fh: 6.0, trim: [1, 1, 1], win: [['door', 1.7, 3.6, 0.3, 0, 0.3, 0.2, 0.0], ['sash66', 1.1, 2.1, 0.9, 0, 0.2, 0.16, 0.07], ['sash66', 1.1, 2.1, 0.9, 0, 0.2, 0.16, 0.07]] },
    romaochre: { wall: 'stucco', roof: 'coppi', bay: 3.5, gf: 4.9, fh: 3.75, tint: [0.92, 0.66, 0.36], trim: [0.92, 0.86, 0.75], win: [['arco', 2.2, 3.1, 0.05, 3, 0.35, 0.22, 0.0], ['shutb', 2.0, 2.0, 0.95, 0, 0.05, 0.10, 0.0], ['shutb', 2.0, 1.75, 0.95, 0, 0.05, 0.08, 0.0]], band: 1 },
    romapeach: { wall: 'stucco', roof: 'coppi', bay: 3.5, gf: 4.9, fh: 3.75, tint: [0.93, 0.68, 0.50], trim: [0.95, 0.89, 0.79], win: [['arco', 2.2, 3.1, 0.05, 3, 0.35, 0.22, 0.0], ['shutg', 2.0, 2.0, 0.95, 0, 0.05, 0.10, 0.0], ['shutg', 2.0, 1.75, 0.95, 0, 0.05, 0.08, 0.0]], band: 1 },
    romacream: { wall: 'stucco', roof: 'coppi', bay: 3.6, gf: 4.9, fh: 3.75, tint: [0.96, 0.86, 0.66], trim: [0.96, 0.91, 0.82], win: [['arco', 2.2, 3.1, 0.05, 3, 0.35, 0.22, 0.0], ['shutg', 2.0, 2.0, 0.95, 0, 0.05, 0.10, 0.0], ['shutg', 2.0, 1.75, 0.95, 0, 0.05, 0.08, 0.0]], band: 1 },
    romared: { wall: 'stucco', roof: 'coppi', bay: 3.4, gf: 4.9, fh: 3.75, tint: [0.80, 0.46, 0.32], trim: [0.93, 0.87, 0.77], win: [['arco', 2.2, 3.1, 0.05, 3, 0.35, 0.22, 0.0], ['shutb', 2.0, 2.0, 0.95, 0, 0.05, 0.10, 0.0], ['shutb', 2.0, 1.75, 0.95, 0, 0.05, 0.08, 0.0]], band: 1 },
    romabrick: { wall: 'romanbrick', roof: 'coppi', bay: 3.8, gf: 4.9, fh: 3.75, tint: [1.02, 0.92, 0.84], trim: [0.96, 0.91, 0.82], win: [['arco', 2.2, 3.1, 0.05, 3, 0.35, 0.22, 0.0], ['shutb', 2.0, 2.0, 0.95, 0, 0.05, 0.10, 0.0], ['shutb', 2.0, 1.75, 0.95, 0, 0.05, 0.08, 0.0]], band: 1 },
    romachurch: { wall: 'romanbrick', roof: 'coppi', bay: 5.2, gf: 7.5, fh: 5.0, tint: [1.0, 0.94, 0.86], trim: [0.96, 0.91, 0.82], win: [['fan', 1.3, 3.0, 3.0, 3, 0.35, 0.2, 0.06], ['fan', 1.4, 2.6, 1.0, 3, 0.35, 0.2, 0.06], ['fan', 1.4, 2.6, 1.0, 3, 0.35, 0.2, 0.06]] }
  };
  S.FA = FA;
  const FNAMES = S.styleNames = Object.keys(FA);
  S.styleId = n => Math.max(0, FNAMES.indexOf(n));

  /* ---------- painting the stacks ---------- */
  let THREE, R, Q, nz = null;
  const U = S.U = {
    uTime: { value: 0 }, uNoise: { value: null }, uSunDir: { value: null }, uSunCol: { value: null }, uFog: { value: null }, uFogCol: { value: null }, uFogSun: { value: null },
    uWind: { value: 1 }, uLit: { value: null }, uSkyMap: { value: null }, uHgt: { value: null }, uWorld: { value: null },
    uShN: { value: null }, uShF: { value: null }, uShNM: { value: null }, uShFM: { value: null }, uShP: { value: null }, uSkyLight: { value: 1 }
  };
  S.layer = {};
  function bakeStack(names, src, px, head, extra) {
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
    mesh.frustumCulled = false; scene.add(mesh);
    const stacks = [];
    for (let i = 0; i < 2; i++) {
      const rt = new THREE.WebGLArrayRenderTarget(px, px, names.length, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
      rt.texture.wrapS = rt.texture.wrapT = extra ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      rt.texture.minFilter = THREE.LinearMipmapLinearFilter; rt.texture.magFilter = THREE.LinearFilter;
      rt.texture.anisotropy = Math.min(Q > 1 ? 8 : Q > 0 ? 4 : 2, R.capabilities.getMaxAnisotropy());
      stacks.push(rt);
    }
    names.forEach((n, k) => {
      const e = src[n], wh = extra ? e[0] : null, body = extra ? e[1] : e.join('\n');
      const m = new THREE.ShaderMaterial({
        uniforms: { uOut: { value: 0 }, uPx: { value: 1 / px }, SIZE: { value: extra ? 1 : S.SIZES[n] || 1 }, WH: { value: wh ? new THREE.Vector2(wh[0], wh[1]) : new THREE.Vector2(1, 1) } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: HEAD + '\n' + (head || '') + '\n' + body + '\n' + (extra ? TAILW : TAILS), depthTest: false, depthWrite: false
      });
      mesh.material = m;
      for (let i = 0; i < 2; i++) {
        m.uniforms.uOut.value = i;
        stacks[i].texture.generateMipmaps = k === names.length - 1;
        R.setRenderTarget(stacks[i], k); R.render(scene, cam);
      }
      m.dispose();
    });
    R.setRenderTarget(null); mesh.geometry.dispose();
    return stacks;
  }
  // colour with the cracks' shade in the fourth number; then bumps (two numbers), roughness, and glass or metal
  const TAILS = [
    'void main(){ Surf s = surf(vUv);',
    '  if (uOut < 0.5) { float d = (h21(vUv * 4096.0 + 3.0) - 0.5) / 255.0; gl_FragColor = vec4(sqrt(clamp(s.col, 0.0, 1.0)) + d, s.ao); }',
    '  else { float e = uPx; float hx = surf(vUv + vec2(e, 0.0)).h - surf(vUv - vec2(e, 0.0)).h, hy = surf(vUv + vec2(0.0, e)).h - surf(vUv - vec2(0.0, e)).h;',
    '    vec3 n = normalize(vec3(-hx, -hy, 2.0 * e * SIZE)); gl_FragColor = vec4(n.xy * 0.5 + 0.5, s.rough, s.metal); } }'
  ].join('\n');
  const TAILW = TAILS.replace('normalize(vec3(-hx, -hy, 2.0 * e * SIZE))', 'normalize(vec3(-hx / WH.x, -hy / WH.y, 2.0 * e))');

  function noiseTex() {
    const n = 256, d = new Uint8Array(n * n * 4);
    const h = (ix, iy, per, seed) => { ix = ((ix % per) + per) % per; iy = ((iy % per) + per) % per; let v = Math.imul(ix + seed * 131, 374761393) ^ Math.imul(iy + seed * 17, 668265263); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
    const vn = (px, py, per, seed) => { const xi = Math.floor(px), yi = Math.floor(py), xf = px - xi, yf = py - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h(xi, yi, per, seed), b = h(xi + 1, yi, per, seed), c = h(xi, yi + 1, per, seed), e = h(xi + 1, yi + 1, per, seed); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
    for (let c = 0; c < 4; c++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let s = 0, a = 0.5, t = 0, f = 6;
      for (let o = 0; o < 5; o++) { s += a * vn(x / n * f, y / n * f, f, c * 7 + o + 1); t += a; a *= 0.5; f *= 2; }
      d[(y * n + x) * 4 + c] = Math.max(0, Math.min(255, Math.round(((s / t - 0.5) * 1.7 + 0.5) * 255)));
    }
    const tex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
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
  function crownSheet(kind, far) {   // clusters of leaves on a few twigs: one card of a tree's crown; far: more, smaller leaves, for cards that are drawn larger
    if (kind === 4) return sheet(Q > 0 ? 1024 : 512, function (ctx, alpha, cell, s, rnd) {   // a spray of needles, its stem running up the middle
      function twig(x0, y0, x1, y1, len, n) {
        ctx.strokeStyle = alpha ? '#fff' : '#4a3a2a'; ctx.lineWidth = s * 0.012; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        var a = Math.atan2(y1 - y0, x1 - x0); ctx.lineWidth = s * 0.0068;
        for (var i = 0; i < n; i++) { var f = i / n, px = x0 + (x1 - x0) * f, py = y0 + (y1 - y0) * f, l = len * (0.7 + rnd() * 0.5) * (1 - f * 0.35); for (var k = -1; k < 2; k += 2) { var t = a + k * (0.75 + rnd() * 0.35), v = Math.round(150 + rnd() * 105); ctx.strokeStyle = alpha ? '#fff' : 'rgb(' + Math.round(v * 0.94) + ',' + v + ',' + Math.round(v * 0.9) + ')'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(t) * l, py + Math.sin(t) * l); ctx.stroke(); } }
      }
      // canvas y runs down: the stem starts at the foot of the picture
      for (var j = 0; j < 9; j++) { var f = (j + 0.3) / 9, y = s * (0.97 - f * 0.86), r = s * (0.44 - 0.3 * f) * (0.85 + rnd() * 0.25); twig(s / 2, y, s / 2 - r, y - r * 0.62, s * 0.05, 26); twig(s / 2, y, s / 2 + r, y - r * 0.62, s * 0.05, 26); }
      twig(s / 2, s, s / 2, s * 0.03, s * 0.055, 60);
    }, 'rgb(170,180,160)');
    if (kind === 6) return sheet(Q > 0 ? 1024 : 512, function (ctx, alpha, cell, s, rnd) {   // a palm frond: narrow blades off a rib that runs up the middle, thinner towards the tip
      var n = 54, i, k; ctx.lineCap = 'round';
      for (i = 0; i < n; i++) { var f = i / n, y = s * (0.985 - f * 0.93), l = s * 0.47 * Math.pow(Math.sin(Math.min(1, 0.13 + f * 1.02) * Math.PI * 0.93), 0.62) * (0.86 + rnd() * 0.2); for (k = -1; k < 2; k += 2) { var a = (0.95 - f * 0.5) + (rnd() - 0.5) * 0.24, v = Math.round((0.56 + rnd() * 0.44) * 255), x1 = s / 2 + k * Math.sin(a) * l, y1 = y - Math.cos(a) * l; if (cell === 3 && rnd() < 0.2) continue;
        ctx.fillStyle = alpha ? '#fff' : 'rgb(' + Math.round(v * 0.93) + ',' + v + ',' + Math.round(v * 0.84) + ')'; var w = s * 0.0105, px = Math.cos(a) * w * k, py = Math.sin(a) * w; ctx.beginPath(); ctx.moveTo(s / 2 - px * 0.7, y - py * 0.7); ctx.lineTo(s / 2 + k * Math.sin(a) * l * 0.45 + px, y - Math.cos(a) * l * 0.45 + py); ctx.lineTo(x1, y1); ctx.lineTo(s / 2 + k * Math.sin(a) * l * 0.45 - px, y - Math.cos(a) * l * 0.45 - py); ctx.closePath(); ctx.fill(); } }
      ctx.strokeStyle = alpha ? '#fff' : '#b9ad78'; for (i = 0; i < 12; i++) { ctx.lineWidth = s * (0.024 - 0.0016 * i); ctx.beginPath(); ctx.moveTo(s / 2, s * (1 - i / 12 * 0.95)); ctx.lineTo(s / 2, s * (1 - (i + 1) / 12 * 0.95)); ctx.stroke(); }
    }, 'rgb(150,160,130)');
    if (kind === 5) return sheet(Q > 0 ? 1024 : 512, function (ctx, alpha, cell, s, rnd) {   // blossom: bunches of five-petalled flowers along bare twigs
      function flower(x, y, r, tilt, v) {
        var a0 = rnd() * 6.283, p; ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * 6.283); ctx.scale(1, tilt);
        for (p = 0; p < 5; p++) { var a = a0 + p * 1.2566, px = Math.cos(a) * r * 0.52, py = Math.sin(a) * r * 0.52, w = Math.min(255, Math.round(v * (0.9 + rnd() * 0.16))); ctx.fillStyle = alpha ? '#fff' : 'rgb(' + w + ',' + Math.round(w * 0.985) + ',' + Math.round(w * 0.99) + ')'; ctx.beginPath(); ctx.ellipse(px, py, r * 0.5, r * 0.37, a, 0, 6.283); ctx.fill(); }
        if (!alpha) { ctx.fillStyle = 'rgba(196,92,112,0.55)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgb(236,206,128)'; for (p = 0; p < 5; p++) { var b = a0 + p * 1.2566 + 0.6; ctx.fillRect(Math.cos(b) * r * 0.3 - r * 0.045, Math.sin(b) * r * 0.3 - r * 0.045, r * 0.09, r * 0.09); } }
        ctx.restore();
      }
      var n = far ? 15 : 12, t, i, j;
      for (t = 0; t < n; t++) {
        var a = t * 2.4 + cell * 1.7 + rnd() * 0.7, r1 = s * (0.09 + 0.34 * Math.sqrt((t + rnd()) / n)) * (0.8 + rnd() * 0.25), sx = s / 2 + (rnd() - 0.5) * s * 0.16, sy = s / 2 + (rnd() - 0.5) * s * 0.16, x1 = s / 2 + Math.cos(a) * r1, y1 = s / 2 + Math.sin(a) * r1;
        ctx.strokeStyle = alpha ? '#fff' : '#3a2f2a'; ctx.lineWidth = s * 0.006; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + x1) / 2 + (rnd() - 0.5) * s * 0.1, (sy + y1) / 2 + (rnd() - 0.5) * s * 0.1, x1, y1); ctx.stroke();
        var m = 4 + Math.floor(rnd() * 3), fr = s * (far ? 0.017 : 0.0235);
        for (i = 0; i < m; i++) { var f = 0.15 + 0.85 * (i + 0.5) / m, px = sx + (x1 - sx) * f + (rnd() - 0.5) * s * 0.05, py = sy + (y1 - sy) * f + (rnd() - 0.5) * s * 0.05, q = (far ? 9 : 6) + Math.floor(rnd() * 4); for (j = 0; j < q; j++) { var e = rnd() * 6.283, d = Math.sqrt(rnd()) * s * 0.045; flower(px + Math.cos(e) * d, py + Math.sin(e) * d, fr * (0.8 + rnd() * 0.4), 0.55 + rnd() * 0.45, 150 + 105 * Math.pow((j + 1) / q, 0.7)); } }
      }
    }, 'rgb(214,206,208)');
    return sheet(Q > 0 ? 1024 : 512, function (ctx, alpha, cell, s, rnd) {
      // twigs of every length going every way, so the edge of a cluster is ragged leaf by leaf and never star-shaped
      var n = far ? 17 : 14, t, i;
      for (t = 0; t < n; t++) {
        var a = t * 2.4 + cell * 1.7 + rnd() * 0.7, r1 = s * (0.09 + 0.34 * Math.sqrt((t + rnd()) / n)) * (0.8 + rnd() * 0.25), sx = s / 2 + (rnd() - 0.5) * s * 0.16, sy = s / 2 + (rnd() - 0.5) * s * 0.16, x1 = s / 2 + Math.cos(a) * r1, y1 = s / 2 + Math.sin(a) * r1;
        ctx.strokeStyle = alpha ? '#fff' : '#3a2f24'; ctx.lineWidth = s * 0.006; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + x1) / 2 + (rnd() - 0.5) * s * 0.1, (sy + y1) / 2 + (rnd() - 0.5) * s * 0.1, x1, y1); ctx.stroke();
        var m = (far ? 9 : 7) + Math.floor(rnd() * 4);
        for (i = 0; i < m; i++) {
          var f = 0.2 + 0.8 * (i + 0.5) / m, px = sx + (x1 - sx) * f + (rnd() - 0.5) * s * 0.085, py = sy + (y1 - sy) * f + (rnd() - 0.5) * s * 0.085;
          var len = s * (kind === 1 ? 0.068 : 0.062) * (far ? 0.64 : 1) * (0.65 + rnd() * 0.6);
          leaf(ctx, alpha, kind, px, py, a + Math.PI / 2 + (i % 2 ? 1 : -1) * (0.7 + rnd() * 0.9) + (rnd() - 0.5) * 0.8, len, len * (kind === 1 ? 0.62 : 0.5), 0.62 + rnd() * 0.36, rnd() - 0.5);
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
  const V_DECL = 'varying vec3 vWPos; varying vec3 vWN; uniform float uTime; uniform float uWind; uniform sampler2D uNoise;\n';
  const F_LIGHT = [
    'varying vec3 vWPos; varying vec3 vWN;',
    'uniform float uTime; uniform sampler2D uNoise; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec4 uFog; uniform vec3 uFogCol; uniform vec3 uFogSun; uniform vec3 uLit; uniform float uSkyLight;',
    'uniform sampler2D uSkyMap; uniform sampler2D uHgt; uniform vec4 uWorld;',
    'uniform highp sampler2DShadow uShN; uniform highp sampler2DShadow uShF; uniform mat4 uShNM; uniform mat4 uShFM; uniform vec4 uShP;',
    'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }',
    // The sun's shadow, from two pictures taken from the sun: a sharp one round the visitor and one of the whole place.
    // uShP: softness of each (as a share of the picture), and how far to step off a surface before looking (metres).
    'float asSun(vec3 wp, vec3 n){',
    '  float rot = ign(gl_FragCoord.xy) * 6.2832; float c0 = cos(rot), s0 = sin(rot); mat2 rm = mat2(c0, s0, -s0, c0);',
    '  vec3 a = (uShNM * vec4(wp + n * uShP.z, 1.0)).xyz; vec2 e = min(a.xy, 1.0 - a.xy); float edge = min(e.x, e.y), nearK = smoothstep(0.004, 0.05, edge) * step(a.z, 1.0), s = 0.0, f = 0.0;',
    '  if (nearK > 0.0) { for (int i = 0; i < SH_TAPS; i++) { float fi = float(i) + 0.5, r = sqrt(fi / float(SH_TAPS)), th = fi * 2.39996; s += texture(uShN, vec3(a.xy + rm * vec2(cos(th), sin(th)) * r * uShP.x, a.z)); } s /= float(SH_TAPS); }',
    '  if (nearK < 1.0) { vec3 b = (uShFM * vec4(wp + n * uShP.w, 1.0)).xyz; vec2 e2 = min(b.xy, 1.0 - b.xy); if (min(e2.x, e2.y) > 0.0 && b.z < 1.0) { for (int i = 0; i < 6; i++) { float fi = float(i) + 0.5, r = sqrt(fi / 6.0), th = fi * 2.39996; f += texture(uShF, vec3(b.xy + rm * vec2(cos(th), sin(th)) * r * uShP.y, b.z)); } f /= 6.0; } else f = 1.0; }',
    '  return mix(f, s, nearK); }',
    // how much open sky a point sees: surveyed at the ground, opening up with height
    'float asSky(vec3 wp, vec3 n){ vec2 q = ((wp.xz + n.xz * 1.6) - uWorld.xy) * uWorld.zw; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 1.0; float g = texture2D(uHgt, q).r, v = texture2D(uSkyMap, q).r; return mix(v, 1.0, smoothstep(0.5, 17.0, wp.y - g) * 0.85); }',
    // haze between the eye and the point: thick near the ground, thinning with height, glowing towards the sun
    'vec3 asHaze(vec3 col){ vec3 v = vWPos - cameraPosition; float dist = length(v); vec3 d = v / max(dist, 1e-4);',
    '  float t = uFog.y * d.y, k = abs(t) > 1e-4 ? (1.0 - exp(-dist * t)) / t : dist;',
    '  float amt = uFog.x * exp(-uFog.y * (cameraPosition.y - uFog.z)) * k, f = 1.0 - exp(-max(amt, 0.0));',
    '  float s = max(dot(d, uSunDir), 0.0); vec3 fc = mix(uFogCol, uFogSun, pow(s, 6.0) * uFog.w + pow(s, 2.0) * 0.18 * uFog.w);',
    '  return mix(col, fc, clamp(f, 0.0, 1.0)); }'
  ].join('\n');
  // reading the stacks
  const F_STACK = [
    'uniform mediump sampler2DArray uCol; uniform mediump sampler2DArray uNrm;',
    'vec3 gCol; vec2 gN; float gRough; float gMetal; float gAO; float gSun; float gEmis; vec3 gT; vec3 gB; vec3 gWN;',
    'void lay(float L, vec2 uv, vec2 dx, vec2 dy, float k){ vec4 a = textureGrad(uCol, vec3(uv, L), dx, dy), b = textureGrad(uNrm, vec3(uv, L), dx, dy); gCol = mix(gCol, a.rgb * a.rgb, k); gN = mix(gN, b.xy * 2.0 - 1.0, k); gRough = mix(gRough, b.z, k); gMetal = mix(gMetal, b.w, k); gAO = mix(gAO, a.a, k); }',
    'void frameOf(vec3 n){ gWN = n; if (abs(n.y) > 0.9995) { gT = vec3(1.0, 0.0, 0.0); gB = vec3(0.0, 0.0, 1.0); } else { float h = length(n.xz); gT = vec3(n.z, 0.0, -n.x) / h; gB = vec3(-n.y * n.x / h, h, -n.y * n.z / h); } }',
    // weather on a wall: big soft blotches, dark streaks running down, a damp band near the ground
    'void weather(float k){ float g = texture2D(uHgt, (vWPos.xz + gWN.xz - uWorld.xy) * uWorld.zw).r; float mac = texture2D(uNoise, vWPos.xz * 0.017 + vWPos.y * 0.023).r, mac2 = texture2D(uNoise, vWPos.xz * 0.11 + vWPos.y * 0.09).b, str = texture2D(uNoise, vec2((vWPos.x + vWPos.z) * 0.41, vWPos.y * 0.03)).g, low = 1.0 - smoothstep(0.0, 1.5, vWPos.y - g);',
    '  gCol *= mix(1.0, mix(0.80, 1.14, mac) * mix(0.92, 1.07, mac2) * (1.0 - smoothstep(0.52, 0.85, str) * 0.24) * (1.0 - low * 0.30 * (0.5 + mac)), k); gCol = mix(gCol, gCol * vec3(0.72, 0.86, 0.62), low * mac2 * 0.5 * k); }'
  ].join('\n');
  const F_FACADE = () => {
    return [
      // the styles come as a small picture, one row each: as plain uniforms they are more than many phones allow (224 in all)
      'uniform highp sampler2D uTab; uniform mediump sampler2DArray uWCol; uniform mediump sampler2DArray uWNrm; uniform float uSize[NL]; uniform float uTrimL;',
      'varying vec4 vF; varying vec2 vS;',
      // how far inside (negative) an opening a point is; p from the middle of its sill
      'float sdOpen(vec2 p, vec2 wh, float sh){ float hw = wh.x * 0.5; vec2 q = abs(p - vec2(0.0, wh.y * 0.5)) - vec2(hw, wh.y * 0.5); float b = max(q.x, q.y); if (sh < 0.5) return b;',
      '  float ax = abs(p.x), r, cx, sp; if (sh < 1.5) { float rise = wh.x * 0.2; r = wh.x * 1.05; cx = r - hw; float y0 = sqrt(max(0.0, r * r - cx * cx)); float yc = wh.y - y0; float yj = yc + sqrt(max(0.0, r * r - (hw * 0.86 + cx) * (hw * 0.86 + cx))); return p.y > wh.y - rise * 2.6 ? max(b, length(vec2(ax * 0.62 + cx, p.y - yc)) - r) : b; }',
      '  if (sh < 2.5) { r = wh.x; cx = r - hw; sp = wh.y - wh.x * 0.866; } else { r = hw; cx = 0.0; sp = wh.y - hw; }',
      '  return p.y > sp ? length(vec2(ax + cx, p.y - sp)) - r : max(b, ax - hw); }',
      'void facade(){',
      '  int st = int(vS.x + 0.5); vec4 A = texelFetch(uTab, ivec2(0, st), 0), Bq = texelFetch(uTab, ivec2(1, st), 0); float s = vF.x, v = vF.y, L = vF.z, H = abs(vF.w), gb = step(vF.w, 0.0);',
      '  vec2 wdx = dFdx(vec2(s, v)), wdy = dFdy(vec2(s, v)); float px = max(length(wdx), length(wdy));',
      '  float wl = Bq.x, sz = uSize[int(wl + 0.5)]; float ho = floor(vS.y * 7.0) * 0.37; vec2 wuv = vec2(s + ho * 3.1, vWPos.y) / sz;',
      '  gEmis = 0.0; gSun = 1.0; lay(wl, wuv, wdx / sz, wdy / sz, 1.0); gCol *= vColor.rgb * 1.275 * texelFetch(uTab, ivec2(2, st), 0).rgb; weather(1.0);',
      '  vec3 trim = texelFetch(uTab, ivec2(3, st), 0).rgb; float ts = uSize[int(uTrimL + 0.5)]; vec2 tuv = vec2(s, vWPos.y) / ts;',
      // the plinth and the bands between floors
      '  float fl = v < A.y ? 0.0 : 1.0 + floor((v - A.y) / A.z), fy = fl < 0.5 ? 0.0 : A.y + (fl - 1.0) * A.z;',
      '  float bandK = 0.0;',
      '  if (Bq.y > 0.5 && L > 1.0) { float w2 = max(px, 0.004); float by = v - fy; float bd = fl > 0.5 ? max(-by, by - 0.17) : 1.0; if (Bq.y > 1.5) bd = fl > 0.5 ? max(-by, by - 0.3) : 1.0; float top = max(H - 0.34 - v, v - H); bd = min(bd, top + gb * 9.0); float plh = max(v - 0.75, -v - 5.0); bd = min(bd, plh); bandK = 1.0 - smoothstep(-w2, w2, bd);',
      '    if (bandK > 0.0) { float kk = gAO; lay(uTrimL, tuv, wdx / ts, wdy / ts, bandK); gCol = mix(gCol, gCol * trim, bandK); float lip = fl > 0.5 && by < 0.17 ? (by - 0.085) / 0.085 : 0.0; gN.y += lip * abs(lip) * 0.55 * bandK; }',
      '    float under = fl > 0.5 ? 0.0 : 0.0; float uy = fy + A.z - v; if (fl < 0.5) uy = A.y - v; if (uy > 0.0 && uy < 0.12 && v < H - 0.4) { float sl = max(0.0, uSunDir.y) / max(0.15, dot(uSunDir, gWN)); gSun *= 1.0 - (1.0 - smoothstep(0.05 * sl, 0.05 * sl + 0.03, uy)) * 0.8 * step(0.0, dot(uSunDir, gWN)); gCol *= mix(0.7, 1.0, smoothstep(0.0, 0.12, uy)); } }',
      '  float bays = floor((L - 0.5) / A.x + 0.25); if (bays < 0.5) { if (L > A.x * 0.62) bays = 1.0; else return; }',
      '  float bw = L / bays, k = clamp(floor(s / bw), 0.0, bays - 1.0), x = s - (k + 0.5) * bw;',
      '  float nf = 1.0 + floor((H - A.y - 0.25) / A.z + 0.12); if (fl > nf - 0.5) return; float tier = fl < 0.5 ? 0.0 : (fl > nf - 1.5 && nf > 2.5 ? 2.0 : 1.0); int wi = int(tier + 0.5); vec4 W0 = texelFetch(uTab, ivec2(5 + wi, st), 0), W1 = texelFetch(uTab, ivec2(8 + wi, st), 0);',
      '  if (fy + W0.z + W0.y > H - 0.28) W0.y = H - 0.4 - fy - W0.z; if (W0.y < 0.7 || W0.x > bw - 0.02) return;',
      '  vec2 p = vec2(x, v - fy - W0.z), wh = W0.xy; float sd = floor(vS.y * 1024.0 + 0.5), id = h21v(vec2(k * 7.0 + fl * 131.0 + sd * 0.75, fl + mod(sd, 61.0) * 3.0));',
      '  if (abs(p.x) > wh.x * 0.5 + 0.6 || p.y < -0.4 || p.y > wh.y + 0.5) return;',
      '  float d = sdOpen(p, wh, W0.w), aa = max(px * 0.7, 0.002);',
      // dressed stone round the opening, and a sill
      '  float sw = W1.z; if (sw > 0.0) { float tooth = sw * (1.0 + 0.55 * step(0.5, fract(p.y / 0.62)) * step(p.y, wh.y - 0.2) * step(0.0, p.y)); float ring = 1.0 - smoothstep(tooth - aa, tooth + aa, d); float sill = max(abs(p.x) - wh.x * 0.5 - sw - 0.06, max(-0.17 - p.y, p.y)); ring = max(ring * step(-0.02, p.y + sw), 1.0 - smoothstep(-aa, aa, sill));',
      '    if (ring > 0.0) { lay(uTrimL, tuv, wdx / ts, wdy / ts, ring); gCol = mix(gCol, gCol * trim, ring); float jn = min(fract(p.y / 0.31), 1.0 - fract(p.y / 0.31)) * 0.31; gCol *= 1.0 - ring * 0.22 * (1.0 - smoothstep(0.002, 0.007 + px, jn)) * step(0.0, p.y); gN.y += ring * (1.0 - smoothstep(0.0, 0.05, abs(p.y))) * step(p.y, 0.0) * 0.5; } float bs = -0.17 - p.y; if (bs > 0.0 && bs < 0.25 && abs(p.x) < wh.x * 0.5 + sw) gCol *= mix(0.72, 1.0, smoothstep(0.0, 0.25, bs)); }',
      '  float open = 1.0 - smoothstep(-aa, aa, d); if (open <= 0.0) return;',
      // look into the opening: down to the window set back in it, or on to the side of the hole
      '  vec3 vd = normalize(vWPos - cameraPosition); float vn2 = max(-dot(vd, gWN), 0.08); vec2 vt = vec2(dot(vd, gT), dot(vd, gB)) / vn2; float D = W1.y; vec2 q = p + vt * D; float dq = sdOpen(q, wh, W0.w);',
      '  float ln = max(dot(uSunDir, gWN), 0.02); vec2 lt = vec2(dot(uSunDir, gT), dot(uSunDir, gB)) / ln;',
      '  vec3 c0 = gCol; vec2 n0 = gN; float r0 = gRough, m0 = gMetal, a0 = gAO; float sun, em = 0.0;',
      '  if (dq < 0.0) { vec2 wuv2 = vec2(q.x / wh.x + 0.5, q.y / wh.y), sc = 1.0 / wh; vec4 a = textureGrad(uWCol, vec3(wuv2, W1.x), wdx * sc, wdy * sc), b = textureGrad(uWNrm, vec3(wuv2, W1.x), wdx * sc, wdy * sc); float gl = b.w; vec3 gc = a.rgb * a.rgb;',
      '    float fr = W1.w; if (fr > 0.0) { float fk = 1.0 - smoothstep(fr - aa, fr + aa, -dq); gc = mix(gc, texelFetch(uTab, ivec2(4, st), 0).rgb, fk); gl *= 1.0 - fk; }',
      // the room behind: a blind part way down in some, a pale wall far back in others
      '    float blind = step(0.62, id) * step(1.0 - fract(id * 37.0) * 0.75, wuv2.y); vec3 room = vec3(0.012, 0.012, 0.011) + vec3(0.05, 0.045, 0.038) * fract(id * 13.0) * smoothstep(0.1, 1.0, wuv2.y); room = mix(room, vec3(0.34, 0.32, 0.28) * (0.6 + 0.4 * fract(id * 91.0)), blind); gc = mix(gc, gc * 0.35 + room * 0.6, gl);',
      '    gCol = gc; gN = b.xy * 2.0 - 1.0; gRough = b.z; gMetal = gl * 0.62; gAO = a.a * mix(0.45, 1.0, smoothstep(0.0, D * 1.1 + 0.05, -dq)); sun = smoothstep(-0.012, 0.022, -sdOpen(q + lt * D, wh, W0.w));',
      '    em = gl * step(1.0 - Bq.z * uLit.r, fract(id * 53.0)) * (0.5 + 0.5 * fract(id * 17.0)) * (0.55 + 0.45 * wuv2.y); }',
      '  else { float t = clamp(d / (d - dq), 0.0, 1.0); vec2 j = p + vt * D * t; vec2 e2 = vec2(0.01, 0.0); vec2 gd = normalize(vec2(sdOpen(j + e2.xy, wh, W0.w) - sdOpen(j - e2.xy, wh, W0.w), sdOpen(j + e2.yx, wh, W0.w) - sdOpen(j - e2.yx, wh, W0.w)) + 1e-5);',
      '    vec2 ju = abs(gd.x) > 0.7 ? vec2(D * t, vWPos.y) : vec2(j.x, D * t); vec4 a = textureGrad(uCol, vec3(ju / ts, uTrimL), wdx / ts, wdy / ts); gCol = a.rgb * a.rgb * trim * (sw > 0.0 ? 1.0 : 0.62); gN = vec2(0.0); gRough = 0.9; gMetal = 0.0; gAO = mix(1.0, 0.5, t); vec3 jn3 = -(gT * gd.x + gB * gd.y); gWN = normalize(mix(gWN, jn3, 0.97)); vec3 kt = gT; sun = step(0.0, dot(uSunDir, jn3)) * smoothstep(-0.01, 0.02, -sdOpen(j + lt * D * t + (-gd) * 0.012, wh, W0.w)); }',
      '  gCol = mix(c0, gCol, open); gN = mix(n0, gN, open); gRough = mix(r0, gRough, open); gMetal = mix(m0, gMetal, open); gAO = mix(a0, gAO, open); gSun = mix(gSun, sun, open); gEmis = em * open;',
      '}'
    ].join('\n');
  };
  // the ground: grass, with walks, roads and beds laid over it from the pictures of the map (uMapA, uMapB)
  const F_GROUND = [
    'uniform sampler2D uMapA; uniform sampler2D uMapB; uniform sampler2D uMapL; uniform float uSize[NL]; uniform float uGL[8]; uniform vec3 uGrassT; uniform vec3 uPaveT; uniform float uLeafy; uniform float uLeafL;\n#ifdef FARLAND\nuniform sampler2D uFarMap; uniform vec4 uFarBox;\n#endif',
    'float cov(float v){ return smoothstep(0.42, 0.58, v); }',
    'void gl2(int i, float k, vec2 dx, vec2 dy){ if (k <= 0.004) return; float L = uGL[i], z = uSize[int(L + 0.5)]; lay(L, vWPos.xz / z, dx / z, dy / z, k); }',
    'void ground(){ float wood = 0.0; vec2 dx = dFdx(vWPos.xz), dy = dFdy(vWPos.xz); float dist = distance(vWPos, cameraPosition); vec2 q = (vWPos.xz - uWorld.xy) * uWorld.zw; vec4 a = vec4(0.0), b = vec4(0.0); if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) { a = texture2D(uMapA, q); b = texture2D(uMapB, q); b.a = texture2D(uMapL, q).r; }',
    '#ifdef FARLAND\n  else { vec2 fq = (vWPos.xz - uFarBox.xy) * uFarBox.zw; vec3 fm = texture2D(uFarMap, fq).rgb; if (fm.b > 0.5 && fm.r < 0.3) discard; a.b = smoothstep(0.2, 0.55, fm.r); a.g = fm.g * 0.75; b.a = 0.2;\n#ifdef FARWOOD\n wood = smoothstep(0.14, 0.22, fm.b) * (1.0 - smoothstep(0.42, 0.5, fm.b)) * (1.0 - smoothstep(0.25, 0.45, fm.r));\n#endif\n }\n#endif',
    '  gEmis = 0.0; gSun = 1.0; float z = uSize[int(uGL[0] + 0.5)]; lay(uGL[0], vWPos.xz / z, dx / z, dy / z, 1.0);',
    '  if (dist > 9.0) { vec2 r2 = mat2(0.81, 0.59, -0.59, 0.81) * vWPos.xz / (z * 2.7); vec4 t = textureGrad(uCol, vec3(r2, uGL[0]), dx / z / 2.7, dy / z / 2.7); gCol = mix(gCol, t.rgb * t.rgb, 0.5 * smoothstep(9.0, 30.0, dist)); }',
    '  \n#ifndef FARLAND\n if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) { gCol *= vec3(0.62, 0.56, 0.5); b.a = 0.75; }\n#endif\n float mac = texture2D(uNoise, vWPos.xz * 0.012).r, mac2 = texture2D(uNoise, vWPos.xz * 0.05 + 0.3).g, mac3 = texture2D(uNoise, vWPos.xz * 0.21).b; gCol *= mix(0.76, 1.2, mac) * mix(0.88, 1.12, mac2) * uGrassT;\n#ifdef DESERT\n gCol = mix(gCol, gCol * vec3(1.10, 1.0, 0.86), smoothstep(0.45, 0.75, mac2 * 0.6 + mac3 * 0.4) * 0.8);\n#else\n gCol = mix(gCol, gCol * vec3(1.22, 1.05, 0.66), smoothstep(0.55, 0.8, mac2 * 0.6 + mac3 * 0.4) * 0.6);\n#endif',
    '  float slope = 1.0 - smoothstep(0.80, 0.93, gWN.y);\n#ifdef DESERT\n float bare = smoothstep(0.40, 0.66, 1.0 - smoothstep(0.86, 0.985, gWN.y) + (mac3 - 0.5) * 0.7 + (mac - 0.5) * 0.9); gl2(5, bare, dx, dy); gl2(4, smoothstep(0.60, 0.74, mac2 * 0.55 + mac3 * 0.45 + (0.5 - mac) * 0.25) * (1.0 - bare), dx, dy);\n#else\n gCol = mix(gCol, gCol * vec3(0.8, 0.86, 0.75), slope);\n#endif',
    // leaf fall under the trees (autumn): a scatter of small bright flecks, thicker where the map says a crown hangs over
    '  float lf = b.a * uLeafy; if (lf > 0.02) { float lz = uSize[int(uLeafL + 0.5)]; vec2 luv = vWPos.xz / lz; vec4 l1 = textureGrad(uCol, vec3(luv, uLeafL), dx / lz, dy / lz), l2 = textureGrad(uNrm, vec3(luv, uLeafL), dx / lz, dy / lz); float farK = smoothstep(12.0, 45.0, dist), th = 1.0 - lf * (0.55 + 0.75 * mac3) , m = mix(smoothstep(th, th + 0.04, l1.a), clamp(1.0 - th, 0.0, 0.85), farK); gCol = mix(gCol, l1.rgb * l1.rgb * 1.15, m); gN = mix(gN, l2.xy * 2.0 - 1.0, m); gRough = mix(gRough, 0.8, m); }',
    '  float turfK = cov(b.r), bed = cov(b.g), pave = cov(b.b), blue = cov(a.r), conc = cov(a.g), asp = cov(a.b);',
    '  gl2(5, turfK, dx, dy); if (bed > 0.0) { gl2(4, bed, dx, dy); gCol *= mix(1.0, 0.9 + 0.2 * mac2, bed); }',
    // the worn, darker edge where grass meets a walk
    '  float edge = max(max(a.r, a.g), max(a.b, b.b)); float worn = smoothstep(0.16, 0.42, edge) * (1.0 - cov(edge)); \n#ifndef DESERT\n gCol = mix(gCol, gCol * vec3(0.62, 0.54, 0.44), worn * 0.8); gAO *= 1.0 - worn * 0.25;\n#endif',
    '  gl2(6, pave, dx, dy); gCol *= mix(vec3(1.0), uPaveT, pave); gl2(2, conc, dx, dy); gl2(1, blue, dx, dy); if (asp > 0.0) { float kerb = asp * (1.0 - smoothstep(0.66, 0.74, a.b)); gl2(3, asp, dx, dy); gl2(2, kerb, dx, dy); gAO *= 1.0 - 0.45 * asp * smoothstep(0.66, 0.74, a.b) * (1.0 - smoothstep(0.74, 0.95, a.b)); }',
    '  float hard = max(max(pave, asp), max(conc, blue)); gCol *= mix(1.0, mix(0.84, 1.1, mac) * mix(0.93, 1.06, mac3), hard); if (hard > 0.0 && lf > 0.02) { float lz = uSize[int(uLeafL + 0.5)]; vec2 luv = vWPos.zx / lz * 1.07; vec4 l1 = textureGrad(uCol, vec3(luv, uLeafL), dx.yx / lz, dy.yx / lz); float th = 1.0 - lf * 0.36 * mac3, m = smoothstep(th, th + 0.02, l1.a) * hard * (1.0 - smoothstep(12.0, 40.0, dist) * 0.7); gCol = mix(gCol, l1.rgb * l1.rgb, m); }',
    // miles off, a city is mostly roofs, trees and shaded walls, not the bare paving between them
    '#ifdef FARLAND\n  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) {\n#ifdef DESERT\n gCol = mix(gCol, vec3(0.115, 0.092, 0.070), smoothstep(900.0, 4200.0, dist) * 0.85 * smoothstep(0.12, 0.6, hard));\n#else\n gCol = mix(gCol, vec3(0.030, 0.034, 0.029), smoothstep(1100.0, 4200.0, dist) * mix(0.55, 0.93, hard));\n#endif\n }\n#endif',
    // a wood from above: treetops, lit on one side and dark between, some turned by autumn
    '#ifdef FARWOOD\n#ifdef DESERT\n  if (wood > 0.01) { float n1 = texture2D(uNoise, vWPos.xz * 0.0031).r, n2 = texture2D(uNoise, vWPos.xz * 0.0127 + 0.4).g; gCol = mix(gCol, mix(vec3(0.034, 0.058, 0.014), vec3(0.070, 0.092, 0.026), n2) * mix(0.7, 1.3, n1), wood); gRough = mix(gRough, 1.0, wood); }\n#else\n  if (wood > 0.01) { vec2 w = vWPos.xz; float n1 = texture2D(uNoise, w * 0.0031).r, n2 = texture2D(uNoise, w * 0.0127 + 0.4).g, n3 = texture2D(uNoise, w * 0.034 + 0.7).b, top = clamp(n2 * 0.9 + n3 * 0.7 - 0.3, 0.0, 1.0); vec3 leaf = mix(vec3(0.004, 0.007, 0.004), vec3(0.021, 0.027, 0.010), top) * mix(0.62, 1.38, smoothstep(0.3, 0.7, n1 * 0.5 + texture2D(uNoise, w * 0.0011).g * 0.5)); leaf = mix(leaf, leaf * vec3(2.6, 1.15, 0.5), clamp(uLeafy, 0.0, 1.0) * smoothstep(0.35, 0.7, n2 * 0.5 + n1 * 0.5)); gCol = mix(gCol, leaf, wood); gRough = mix(gRough, 1.0, wood); }\n#endif\n#endif',
    '}'
  ].join('\n');

  /*
   * Rooms: places under a roof, where the sky's light thins out with the distance from the way in, and floodlights that
   * come on at dusk. place.js lists them: { box: [x0, x1, y0, y1] on the map or disc: [x, y, r], h: [low, high] heights,
   * dark: how much sky is left at the back, way: [x, y] where the light comes in, reach: how fast it falls off (m),
   * lamp: [x, y, height, strength, how far it carries] } or, for a flood, { disc, h, flood: [strength at the foot, share left at the top],
   * reach: over how many metres it fades at its edge, oval: how much longer than deep it is, warm: 0 to 1, from white to amber }. Floods come after the rooms, and stay out of them.
   */
  let ROOMS = [];
  S.rooms = (three, list) => {
    ROOMS = list || []; const V4 = three.Vector4, v = f => ({ value: ROOMS.map(r => new V4(...f(r))) }); if (!ROOMS.length) return;
    U.uRmA = v(r => r.box ? [r.box[0], -r.box[3], r.box[1], -r.box[2]] : [r.disc[0], -r.disc[1], r.disc[2], r.oval || 1]);
    U.uRmB = v(r => [r.h[0], r.h[1], r.flood ? 1 : r.dark, r.reach || (r.flood ? 0.3 : 8)]);
    U.uRmC = v(r => [r.way ? r.way[0] : 0, r.way ? -r.way[1] : 0, r.lamp ? r.lamp[4] : 1, (r.box ? 0 : 1) + (r.flood ? 2 : 0)]);
    U.uRmD = v(r => r.flood ? [r.flood[1], r.warm || 0, 0, r.flood[0]] : r.lamp ? [r.lamp[0], r.lamp[2], -r.lamp[1], r.lamp[3]] : [0, 0, 0, 0]);
  };
  // the same sum for where the visitor stands, so that the eye can open up
  S.indoors = (x, y, z) => { let o = 1; ROOMS.forEach(r => { if (r.flood || y < r.h[0] || y > r.h[1]) return; const d = r.box ? Math.min(x - r.box[0], r.box[1] - x, -z - r.box[2], r.box[3] + z) : r.disc[2] - Math.hypot(x - r.disc[0], -z - r.disc[1]); if (d <= 0) return; const s = r.dark + (1 - r.dark) * Math.exp(-Math.hypot(x - r.way[0], -z - r.way[1]) / (r.reach || 8)); o = Math.min(o, 1 + (s - 1) * Math.min(1, d / 2)); }); return o; };
  const F_ROOM = [
    'uniform vec4 uRmA[NROOM]; uniform vec4 uRmB[NROOM]; uniform vec4 uRmC[NROOM]; uniform vec4 uRmD[NROOM]; float gRoom; vec3 gLamp;',
    'void asRoom(vec3 p, vec3 n){ gRoom = 1.0; gLamp = vec3(0.0); float ins = 0.0; for (int i = 0; i < NROOM; i++) { vec4 a = uRmA[i], b = uRmB[i], c = uRmC[i], e = uRmD[i]; if (p.y < b.x || p.y > b.y) continue; float d = mod(c.w, 2.0) > 0.5 ? a.z - length((p.xz - a.xy) * vec2(1.0, a.w)) : min(min(p.x - a.x, a.z - p.x), min(p.z - a.y, a.w - p.z)); float k = smoothstep(0.0, c.w > 1.5 ? b.w : 0.3, d); if (k <= 0.0) continue;',
    '  if (c.w > 1.5) { gLamp += mix(vec3(1.0, 0.86, 0.66), vec3(1.0, 0.66, 0.34), e.y) * k * (1.0 - ins) * (1.0 - 0.72 * smoothstep(0.5, 0.95, n.y)) * e.w * uLit.z * uLit.z * mix(1.0, e.x, clamp((p.y - b.x) / (b.y - b.x), 0.0, 1.0)) * (0.55 + 0.45 * abs(n.x + n.z * 0.35)); continue; }',
    '  ins = max(ins, k); gRoom *= mix(1.0, b.z + (1.0 - b.z) * exp(-distance(p.xz, c.xy) / b.w), k); vec3 l = e.xyz - p; float r = max(length(l), 0.3), nl = dot(n, l) / r * 0.5 + 0.5; gLamp += vec3(1.0, 0.83, 0.62) * k * e.w * mix(1.0, 0.34, uLit.z) * nl * nl / (1.0 + r * r / (c.z * c.z)); } }'
  ].join('\n');
  // a lamp that carries more than 500 m stands for light worked out beforehand and kept in the walls' own colour (place.js: lamplit)
  const F_LAMPLIT = F_ROOM.replace('* nl * nl /', '* (c.z > 500.0 ? 1.0 : nl * nl) /');

  function patch(mat, o) {
    mat.onBeforeCompile = sh => {
      for (const k in U) sh.uniforms[k] = U[k];
      if (o.mode === 'facade' || o.mode === 'solid' || o.mode === 'ground' || o.mode === 'bark') { sh.uniforms.uCol = S.uCol; sh.uniforms.uNrm = S.uNrm; sh.uniforms.uSize = S.uSize; }
      if (o.mode === 'facade') Object.assign(sh.uniforms, S.fu);
      if (o.mode === 'ground') Object.assign(sh.uniforms, S.gu);
      if (o.uniforms) Object.assign(sh.uniforms, o.uniforms);
      let v = sh.vertexShader, f = sh.fragmentShader; const miss = [];
      const rep = (src, a, b) => { if (src.indexOf(a) < 0) { miss.push(a); return src; } return src.replace(a, () => b); };
      const inst = 'mat4 mWI = modelMatrix;\n#ifdef USE_INSTANCING\n mWI = modelMatrix * instanceMatrix;\n#endif\n';
      let decl = V_DECL, body = '';
      if (o.mode === 'facade') { decl += 'attribute vec4 aF; attribute vec2 aS; varying vec4 vF; varying vec2 vS;\n'; body += 'vF = aF; vS = aS;\n'; }
      if (o.mode === 'solid') { decl += 'attribute float aL; varying float vL; varying vec2 vQ;\n'; body += 'vL = aL; vQ = uv;\n'; }
      if (o.mode === 'bark') { decl += 'varying vec2 vQ;\n'; body += 'vQ = uv;\n'; }
      if (o.fade) { decl += 'uniform vec4 uFade; varying vec2 vFade;\n'; body += 'vec3 ip = mWI[3].xyz; float fd = distance(ip.xz, cameraPosition.xz); vFade = vec2(smoothstep(uFade.x, uFade.y, fd), 1.0 - smoothstep(uFade.z, uFade.w, fd)); if (min(vFade.x, vFade.y) <= 0.0) transformed = vec3(0.0, -1e5, 0.0);\n';
        // a crown comes and goes card by card (four corners each, once welded), in an order of its own for every tree; trunks just swap
        if (o.crown) body += 'float ch = fract(sin(float(gl_VertexID / 4) * 12.9898 + ip.x * 3.17 + ip.z * 1.73) * 43758.5453); if (ch > vFade.y || ch < 1.0 - vFade.x) transformed = vec3(0.0, -1e5, 0.0);\n'; }
      if (o.sway) {   // a crown stirs: whole boughs slowly, single sprays faster, more the higher they are
        body += ['vec3 wp0 = (mWI * vec4(transformed, 1.0)).xyz; float ih = transformed.y;', 'float wa = uWind * smoothstep(1.0, 14.0, ih);', 'vec4 wn = texture2D(uNoise, wp0.xz * 0.011 + uTime * vec2(0.021, 0.013));', o.sway > 1 ? 'vec4 wn2 = texture2D(uNoise, wp0.xz * 0.19 + wp0.y * 0.07 + uTime * vec2(0.11, 0.09));' : 'vec4 wn2 = vec4(0.5);', 'transformed.xz += (wn.xy - 0.5) * 0.34 * wa + (wn2.xy - 0.5) * 0.10 * wa; transformed.y += (wn2.z - 0.5) * 0.08 * wa;\n'].join('\n');
      }
      if (o.ivy) body += 'vec3 wp0 = (mWI * vec4(transformed, 1.0)).xyz; vec4 wn = texture2D(uNoise, wp0.xy * 0.31 + wp0.z * 0.2 + uTime * vec2(0.17, 0.12)); transformed += (wn.xyz - 0.5) * 0.022 * uWind;\n';
      if (o.vert) { decl += o.vert[0]; body = o.vert[1] + body; }
      v = rep(v, '#include <common>', '#include <common>\n' + decl);
      v = rep(v, '#include <begin_vertex>', '#include <begin_vertex>\n' + inst + body);
      v = rep(v, '#include <project_vertex>', '#include <project_vertex>\nvWPos = (mWI * vec4(transformed, 1.0)).xyz; ' + (o.worldN ? 'vWN = ' + o.worldN + ';' : 'vWN = mat3(mWI) * objectNormal;'));
      let fd = `#define SH_TAPS ${Q > 1 ? 14 : Q > 0 ? 9 : 5}\n#define NL ${S.names.length}\n#define NROOM ${ROOMS.length}\n${S.farland ? '#define FARLAND\n' : ''}${S.farwood ? '#define FARWOOD\n' : ''}${S.earth ? '#define DESERT\n' : ''}` + F_LIGHT + '\n' + (ROOMS.length ? (S.lamplit ? F_LAMPLIT : F_ROOM) + '\n' : '');
      if (o.mode) fd += F_STACK + '\n';
      if (o.mode === 'facade') fd += 'float h21v(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n' + F_FACADE() + '\n';
      if (o.mode === 'solid') fd += 'varying float vL; varying vec2 vQ; uniform float uSize[NL];\n';
      if (o.mode === 'bark') fd += 'varying vec2 vQ; uniform float uBarkL;\n';
      if (o.mode === 'ground') fd += F_GROUND + '\n';
      if (o.frag) fd += o.frag[0] + '\n';
      f = rep(f, '#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + fd);
      let pre = '';
      if (o.mode) {
        const nn = 'vec3 nW = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0); frameOf(nW); gCol = vec3(0.0); gN = vec2(0.0); gRough = 1.0; gMetal = 0.0; gAO = 1.0; gSun = 1.0; gEmis = 0.0;\n';
        const main = o.mode === 'facade' ? 'facade();' : o.mode === 'ground' ? 'ground();' :
          o.mode === 'bark' ? 'lay(uBarkL, vQ, dFdx(vQ), dFdy(vQ), 1.0); gCol *= vColor.rgb;' :
          (o.key === 'lace' ? 'float cv = lace(floor(vL + 0.5), vQ, vColor.a); if (cv < 0.03) discard; diffuseColor.a = clamp(cv + (ign(gl_FragCoord.xy) - 0.5) * 0.24 * step(cv, 0.97), 0.0, 1.0); vec2 lq = vec2(dot(vWPos, gT), dot(vWPos, gB)) / uSize[int(uIronL + 0.5)]; lay(uIronL, lq, dFdx(lq), dFdy(lq), 1.0); gN *= 0.4; gCol *= vColor.rgb; ' : 'lay(floor(vL + 0.5), vQ, dFdx(vQ), dFdy(vQ), 1.0); gCol *= vColor.rgb; ') + (ROOMS.length ? 'asRoom(vWPos, gWN); ' : 'const float gRoom = 1.0; ') + 'if (abs(gWN.y) < 0.6) weather(0.75 * smoothstep(0.55, 1.0, gRoom)); gEmis = vColor.a > 0.99 ? 0.0 : 0.0;';
        f = rep(f, '#include <map_fragment>', pre + nn + main + '\ndiffuseColor.rgb = gCol;');
        f = rep(f, '#include <color_fragment>', '');
        f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, 0.04, 1.0);');
        f = rep(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;');
        f = rep(f, '#include <normal_fragment_maps>', 'float nk = 1.0 / sqrt(max(1.0 - min(dot(gN, gN), 0.95), 0.05)); vec3 nP = normalize(gWN + (gT * gN.x + gB * gN.y) * nk * ' + (o.bump || 1).toFixed(2) + '); normal = normalize((viewMatrix * vec4(nP, 0.0)).xyz);');
      } else {
        f = rep(f, '#include <map_fragment>', pre + '#ifdef USE_MAP\n vec4 sampledDiffuseColor = texture2D( map, vMapUv );\n sampledDiffuseColor.rgb *= sampledDiffuseColor.rgb;\n' +
          (o.cut ? ' { vec2 tq = vMapUv * ' + o.cut.toFixed(1) + '; float lod = max(0.0, 0.5 * log2(max(dot(dFdx(tq), dFdx(tq)), dot(dFdy(tq), dFdy(tq))))); sampledDiffuseColor.a *= 1.0 + lod * 0.42; }\n' : '') + ' diffuseColor *= sampledDiffuseColor;\n' +
          (o.edge ? ' { float ev = abs(dot(normalize(cross(dFdx(vWPos), dFdy(vWPos))), normalize(vWPos - cameraPosition))); diffuseColor.a *= smoothstep(0.04, ' + o.edge.toFixed(2) + ', ev); }\n' : '') + '#endif\n vec3 gWN = normalize(vWN); float gAO = 1.0, gSun = 1.0, gEmis = 0.0;' + (o.frag ? o.frag[1] : ''));
        if (o.crown) f = rep(f, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n normal = normal * faceDirection;\n nonPerturbedNormal = normal;\n#endif');
        if (o.normal) f = rep(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
      }
      // the sun: three's one directional light, through our own shadows
      f = rep(f, '#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\(\s*directionalLight,\s*directLight\s*\);/, m => m + `\n { float nl = dot(gWN, uSunDir); float sv = gSun > 0.0 ${o.crown ? '' : '&& nl > -0.15'} ? asSun(vWPos, ${o.crown ? 'uSunDir * 8.0' : 'gWN'}) : 0.0; gShade = sv; directLight.color *= sv * gSun; }`).replace('#if ( NUM_DIR_LIGHTS > 0 )', 'float gShade = 1.0;\n#if ( NUM_DIR_LIGHTS > 0 )'));
      f = rep(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (o.spec !== undefined ? 'reflectedLight.directSpecular *= ' + o.spec.toFixed(3) + ';' : ''));
      f = rep(f, '#include <aomap_fragment>', 'float gSky = asSky(vWPos, gWN); float amb = gAO * mix(0.3, 1.0, gSky) * uSkyLight; reflectedLight.indirectDiffuse *= amb; reflectedLight.indirectSpecular *= mix(gAO, 1.0, 0.3) * mix(0.28, 1.0, gSky) * uSkyLight' + (o.crown ? ' * 0.25' : '') + ';' +
        // sunlit sand throws a good part of its light back up: it is what keeps the shaded side of things in a desert warm, and far from black (least where the sun falls, so that carving keeps its depth)
        (S.earth || S.bounce ? ' reflectedLight.indirectDiffuse += diffuseColor.rgb * uSunCol * max(uSunDir.y, 0.0) * vec3(' + (S.bounce || [0.47, 0.425, 0.35]).map(n => n.toFixed(3)).join(', ') + ') * (0.55 - 0.34 * gWN.y) * mix(0.35, 1.0, gSky) * gAO * gAO * 1.0 * (1.0 - 0.7 * gShade * smoothstep(0.0, 0.4, dot(gWN, uSunDir)));' : '') +
        // still water mirrors the trees and walls round it, not the open sky, wherever the reflection leaves at a low angle: less of them out in the open
        (o.wet ? ' { vec3 rr = reflect(normalize(vWPos - cameraPosition), inverseTransformDirection(normal, viewMatrix)); float op = smoothstep(0.45, 0.85, gSky), ln = (0.02 + 0.62 * texture2D(uNoise, normalize(rr.xz + 1e-4) * 0.27 + 0.5).x) * mix(1.0, 0.3, op); reflectedLight.indirectSpecular *= mix(mix(vec3(0.045, 0.05, 0.036), vec3(0.2, 0.21, 0.2), op), vec3(0.72), smoothstep(ln - 0.05, ln + 0.07, rr.y)); }' : '') +
        (ROOMS.length ? ' asRoom(vWPos, gWN); ' + (S.lamplit && o.mode ? 'gLamp *= clamp(1.0 + 1.5 * dot(nP - gWN, vec3(0.52, 0.60, -0.42)), 0.35, 1.7); ' : '') + 'reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * gRoom + diffuseColor.rgb * gLamp * gAO * (1.0 + 1.4 * metalnessFactor); reflectedLight.indirectSpecular *= gRoom;' : ''));
      let trans = 'totalEmissiveRadiance += 0.0;';
      if (o.sea) {   // a harbor: short waves from the wind and longer ones under them. Close by each one is drawn; further off they melt into a slope that varies more and more, which stretches what is mirrored and breaks the sun up into a path of glitter
        if (o.mirror) Object.assign(sh.uniforms, o.mirror); sh.uniforms.uWake = S.uWake; f = rep(f, 'void main() {', ['uniform sampler2D uMir; uniform mat4 uMirM; uniform float uMirOn; uniform vec4 uMirP; vec2 gSl; float gVar, gFoam = 0.0; uniform vec4 uWake[2];',
          'vec2 wv(vec2 p, vec2 d, float l, float s, float t){ vec2 q = vec2(dot(p, d), dot(p, vec2(-d.y, d.x)) * 0.45) / l - vec2(t * sqrt(1.56 / l), 0.0); float k = 0.18; vec2 e = vec2(0.03, 0.0); float a = texture2D(uNoise, q * k).r, b = texture2D(uNoise, q * k + e.xy).r, c = texture2D(uNoise, q * k + e.yx).r; vec2 g = vec2(b - a, (c - a) * 0.45) * 9.0 * s; return (d * g.x + vec2(-d.y, d.x) * g.y); }', 'void main() {'].join('\n'));
        f = rep(f, '#include <normal_fragment_maps>', ['#include <normal_fragment_maps>', '{ vec3 vd = cameraPosition - vWPos; float ds = length(vd); vd /= ds; vec2 wp = vWPos.xz; float px = ds * uMirP.z / max(vd.y, 0.02), gust = mix(0.62, 1.25, smoothstep(0.3, 0.7, texture2D(uNoise, wp * 0.0021 + uTime * 0.0008).r));',
          ' float k0 = 1.0 - smoothstep(9.0, 60.0, px), k1 = 1.0 - smoothstep(3.0, 22.0, px), k2 = 1.0 - smoothstep(1.0, 7.0, px), k3 = 1.0 - smoothstep(0.25, 1.8, px); gSl = (wv(wp, vec2(0.864, -0.503), 26.0, 0.075, uTime) * k0 + wv(wp, vec2(0.622, -0.783), 9.0, 0.10, uTime) * k1 + wv(wp, vec2(0.979, -0.202), 3.3, 0.10, uTime) * k2 + wv(wp, vec2(0.352, -0.936), 1.15, 0.085, uTime) * k3 + wv(wp, vec2(0.906, 0.423), 0.42, 0.06, uTime) * k3) * gust;',
          ' for (int i = 0; i < 2; i++) { vec4 bk = uWake[i]; vec2 dq = wp - bk.xy; float al = -dot(dq, bk.zw) / max(dot(bk.zw, bk.zw), 1e-4) * length(bk.zw), sp = length(bk.zw); if (sp < 0.1 || al < -24.0) continue; vec2 bd = bk.zw / sp; float la = dot(dq, vec2(-bd.y, bd.x)), ab = abs(la), fr = clamp(sp / 5.0, 0.0, 1.0), tn = texture2D(uNoise, wp * 0.045 + uTime * 0.01).r * 0.6 + texture2D(uNoise, wp * 0.21).g * 0.6;',
          '  float wd = 3.4 + max(al, 0.0) * 0.045, st = smoothstep(17.0, 21.0, al) * exp(-max(al - 20.0, 0.0) / 70.0) * exp(-la * la / (wd * wd)), arm = 0.34 * (al + 19.0), ar = exp(-pow((ab - arm - 1.2) / (0.7 + 0.03 * max(al + 19.0, 0.0)), 2.0)) * smoothstep(-19.0, -15.0, al) * exp(-max(al + 19.0, 0.0) / 60.0); gFoam += fr * (0.8 * st * smoothstep(0.38, 0.88, tn + 0.22 * st) + 0.62 * ar * smoothstep(0.40, 0.90, tn + 0.12)); gSl += fr * bd.yx * vec2(-1.0, 1.0) * sign(la) * ar * 0.16; }',
          ' gVar = (0.0012 + 0.0022 * (1.0 - k0) + 0.0042 * (1.0 - k1) + 0.0046 * (1.0 - k2) + 0.0048 * (1.0 - k3)) * gust * gust; normal = normalize((viewMatrix * vec4(-gSl.x, 1.0, -gSl.y, 0.0)).xyz); }'].join('\n'));
        trans = ['{ vec3 vd = normalize(cameraPosition - vWPos), wn = normalize(vec3(-gSl.x, 1.0, -gSl.y)), rc = reflectedLight.indirectSpecular; float nf = max(vd.y, 0.004), sg = sqrt(gVar); vec2 aw = normalize(vd.xz + 1e-5);',
          // how much is mirrored, averaged over the slopes too small to draw: a rough sea is never a perfect mirror, even at the horizon
          ' float fr = 0.02 + 0.98 * pow(1.0 - clamp(max(dot(wn, vd), 0.0) + sg * 0.55, 0.0, 1.0), 5.0) / (1.0 + 11.0 * sg); vec3 sky = uSunCol * max(uSunDir.y, 0.0) * gShade * 0.30 + rc * 0.5;',
          ' if (uMirOn > 0.5) { vec4 mp = uMirM * vec4(vWPos, 1.0); vec2 mu = mp.xy / mp.w, of = vec2(dot(gSl, vec2(-aw.y, aw.x)) * nf, dot(gSl, aw) + 0.5 * sg) * 2.0 * uMirP.xy; float jt = ign(gl_FragCoord.xy) - 0.5, ws = 0.0; rc = vec3(0.0); for (int i = 0; i < 11; i++) { float g = (float(i) - 5.0 + jt) * 0.36, w = exp(-g * g * 0.5); rc += w * texture2D(uMir, clamp(mu + of + vec2(g * sg * nf, g * sg) * 2.0 * uMirP.xy, 0.002, 0.998)).rgb; ws += w; } rc /= ws; }',
          ' vec3 deep = vec3(0.026, 0.044, 0.040) * sky * (1.0 + 2.2 * clamp(dot(gSl, -aw) + 0.02, 0.0, 0.3)), hv = normalize(vd + uSunDir); vec2 hs = -hv.xz / max(hv.y, 0.05) - gSl;',
          ' float v2 = gVar + 0.0009, gp = exp(-dot(hs, hs) / (2.0 * v2)) / (6.2832 * v2), hf = 0.02 + 0.98 * pow(1.0 - max(dot(hv, vd), 0.0), 5.0); vec3 glit = uSunCol * gShade * hf * gp / (4.0 * max(nf, 0.06) * pow(max(hv.y, 0.2), 4.0)) * 0.32;',
          ' outgoingLight = mix(deep * (1.0 - fr) + rc * fr + min(glit, vec3(26.0)), (sky * 0.75 + uSunCol * gShade * max(uSunDir.y, 0.0) * 0.22) * 0.9, clamp(gFoam, 0.0, 0.9)) + totalEmissiveRadiance; }'].join('\n');
      } else
      if (o.mirror) {   // look the reflection up in the picture drawn from under the water (vista.js); each ripple tilts it, and beyond the ripples you can make out it is drawn out downwards
        Object.assign(sh.uniforms, o.mirror); f = rep(f, '#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nuniform sampler2D uMir; uniform mat4 uMirM; uniform float uMirOn; uniform vec4 uMirP; varying float vCalm;'); v = v.replace('#include <common>', '#include <common>\nattribute float aCalm; varying float vCalm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCalm = aCalm;');
        trans = ['if (uMirOn > 0.5 && vCalm > 0.01) { vec3 vd = cameraPosition - vWPos; float ds = length(vd); vd /= ds; float am = mix(0.052, 0.013, smoothstep(0.4, 1.0, vCalm)), nv = max(vd.y, 0.004); vec2 aw = normalize(vd.xz + 1e-5);',
          ' vec2 sl = vec2(0.0); vec2 wp = vWPos.xz; vec4 a1 = texture2D(uNoise, wp * 0.083 + uTime * vec2(0.012, 0.009)), a2 = texture2D(uNoise, wp * 0.31 - uTime * vec2(0.021, 0.027)), a3 = texture2D(uNoise, wp * 1.13 + uTime * vec2(0.06, -0.05)); float k3 = 1.0 - smoothstep(6.0, 40.0, ds), k2 = 1.0 - smoothstep(40.0, 200.0, ds); sl = (a1.xy - 0.5) * 0.9 + (a2.zw - 0.5) * 1.3 * k2 + (a3.xy - 0.5) * 1.7 * k3; float gust = 0.35 + 1.3 * smoothstep(0.35, 0.75, texture2D(uNoise, wp * 0.0045 + uTime * 0.0012).r); sl *= am * gust;',
          ' vec4 mp = uMirM * vec4(vWPos, 1.0); vec2 mu = mp.xy / mp.w; float along = dot(sl, aw), side = dot(sl, vec2(-aw.y, aw.x)); vec2 of = vec2(side * nv * 2.0, along * 2.0) * uMirP.xy; float sp = am * gust * (1.5 - k2 * 0.5 - k3 * 0.6) * 1.1 * uMirP.y; float jt = ign(gl_FragCoord.xy) - 0.5; vec3 rc = vec3(0.0); for (int i = 0; i < 9; i++) { float g = (float(i) - 4.0 + jt) * 0.28; rc += texture2D(uMir, clamp(mu + of + vec2(0.0, g * sp), 0.002, 0.998)).rgb; } rc /= 9.0;',
          ' float c5 = 1.0 - clamp(nv + abs(along) * 0.8, 0.0, 1.0), fr = 0.02 + 0.98 * pow(c5, 5.0); vec3 deep = mix(vec3(0.020, 0.030, 0.024), vec3(0.030, 0.040, 0.026), vCalm) * (uSunCol * 0.32 * gShade * max(uSunDir.y, 0.0) + reflectedLight.indirectDiffuse * 14.0 + 0.02); outgoingLight = deep * (1.0 - fr) + rc * fr + totalEmissiveRadiance; }'].join('\n');
      }
      if (o.crown) trans = '{ vec3 vd = normalize(vWPos - cameraPosition); float bk = 0.22 + 0.78 * pow(max(dot(vd, uSunDir), 0.0), 3.0); outgoingLight += diffuseColor.rgb * uSunCol * gShade * bk * ' + o.crown.toFixed(2) + '; }';
      if (o.petal) { sh.uniforms.uPetal = o.petal; f = rep(f, '#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nuniform float uPetal;'); trans += '\noutgoingLight += diffuseColor.rgb * (uSunCol * max(uSunDir.y, 0.0) * 0.055 + reflectedLight.indirectDiffuse * 0.9) * uPetal;'; }   // daylight that has come through many thin petals reaches the shaded side of a tree in bloom
      if (o.mode === 'facade') trans = 'outgoingLight += vec3(1.6, 0.98, 0.48) * uLit.g * gEmis;';
      if (o.mode === 'solid' && o.key !== 'lace') trans = 'if (vColor.a < 0.99) outgoingLight += vec3(1.9, 1.1, 0.5) * ' + (S.lamplit ? 'max(uLit.b, 1.0 - gRoom)' : 'uLit.b') + ' * (1.0 - vColor.a);';
      f = rep(f, '#include <opaque_fragment>', trans + '\n#include <opaque_fragment>');
      f = rep(f, '#include <fog_fragment>', 'gl_FragColor.rgb = asHaze(gl_FragColor.rgb);');
      if (miss.length) console.warn('explore: material patch missed', miss);
      sh.vertexShader = v; sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = () => 'ex' + JSON.stringify([o.mode, o.fade ? 1 : 0, o.sway, o.ivy, o.crown, o.cut, o.edge, o.spec, o.bump, o.key, o.wet, o.sea ? 1 : 0, o.mirror ? 1 : 0, o.petal ? 1 : 0, o.worldN, o.vert ? o.vert[1].length : 0]);
    return mat;
  }
  S.patch = patch; S.uWake = { value: null };   // boats under way: where each is, and how fast it goes which way (x and z in the world, metres and metres a second)

  /* ---------- ironwork you can see through ---------- */
  // One flat face stands for a whole laced girder or a railing: which parts of it are iron is worked out from how far across it
  // (q.x) and how far along it (q.y) a point is, and once the bars are finer than the picture's own grain it settles to the share
  // of the face they cover. kind 0: bars down both edges and crossed bars between them, q.x from 0 to 1, q.y in widths of the face;
  // 1: single bars going to and fro; 2: a plain railing, q.x counted in uprights, q.y from 0 at its foot to 1; 3: the same with a
  // row of rings, as on the balconies of Paris; 4: a net; 5: a marble screen cut into octagons and small squares, q counted in octagons. w: how wide a bar is, as a share of the face (0, 1), or of the gap (2, 3, 4)
  const F_LACE = [
    'float lbar(float d, float w, float f){ return clamp((min(d + f * 0.5, w * 0.5) - max(d - f * 0.5, -w * 0.5)) / f, 0.0, 1.0); }',
    'float lace(float kind, vec2 q, float w){ vec2 fw = max(fwidth(q), vec2(1e-5));',
    '  if (kind > 4.5) { vec2 c1 = fract(q) - 0.5, c2 = fract(q + 0.5) - 0.5, c = abs(dot(c1, c1) < dot(c2, c2) ? c1 : c2), d1 = abs(vec2(c2.x, c1.y)), d2 = abs(vec2(c1.x, c2.y)); float f = max(fw.x, fw.y), o = max(max(c.x, c.y), (c.x + c.y) * 0.7071), r = min(d1.x + d1.y, d2.x + d2.y), h = max(clamp((0.31 - w * 0.5 - o) / f + 0.5, 0.0, 1.0), clamp((0.19 - w * 0.5 - r) / f * 0.7071 + 0.5, 0.0, 1.0)); return mix(1.0 - h, 0.36 + w, smoothstep(0.35, 0.9, f)); }',
    '  if (kind < 1.5) { float v = fract(q.y), f = max(max(fw.x, fw.y), 1e-4) * 0.8, u = min(q.x, 1.0 - q.x), e = 0.135, ed = clamp((min(u + f * 0.5, e) - max(u - f * 0.5, 0.0)) / f, 0.0, 1.0), a, b, m; if (kind < 0.5) { a = lbar(min(abs(q.x - v), min(abs(q.x - v + 1.0), abs(q.x - v - 1.0))) * 0.7071, w, f); b = lbar(min(abs(1.0 - q.x - v), min(abs(2.0 - q.x - v), abs(-q.x - v))) * 0.7071, w, f); m = 1.0 - (1.0 - w * 1.414) * (1.0 - w * 1.414); } else { a = lbar(abs(q.x - abs(v * 2.0 - 1.0)) * 0.8944 * 0.5 * 2.0, w, f); b = 0.0; m = w * 1.2; }',
    '    float k = smoothstep(0.35, 0.9, f); return mix(1.0 - (1.0 - ed) * (1.0 - a) * (1.0 - b), 2.0 * e + (1.0 - 2.0 * e) * m, k); }',
    '  if (kind < 3.5) { float x = abs(fract(q.x) - 0.5), up = lbar(x, w, fw.x), t = max(lbar(q.y - 0.965, 0.07, fw.y), lbar(q.y - 0.09, 0.035, fw.y)), k = smoothstep(0.3, 0.9, fw.x), r = 0.0; up = mix(up, w, k);',
    '    if (kind > 2.5) { t = max(t, lbar(q.y - 0.72, 0.028, fw.y)); vec2 c = vec2(fract(q.x * 0.5) - 0.5, (q.y - 0.84) * 4.2); float d = abs(length(c) - 0.36), g = max(fw.x * 0.5, fw.y * 4.2); r = lbar(d, w * 0.6, g) * step(abs(q.y - 0.84), 0.12); r = mix(r, 0.3 * step(abs(q.y - 0.84), 0.12), smoothstep(0.3, 0.9, g)); vec2 c2 = vec2(fract(q.x * 0.5 + 0.5) - 0.5, (q.y - 0.40) * 2.0); d = abs(abs(c2.x) + abs(c2.y) * 0.9 - 0.40); g = max(fw.x * 0.5, fw.y * 2.0); r = max(r, lbar(d, w * 0.5, g) * step(abs(c2.y), 0.5) * (1.0 - smoothstep(0.3, 0.9, g))); up *= step(q.y, 0.72); }',
    '    return max(t, max(r, up * step(0.09, q.y))); }',
    '  vec2 g = abs(fract(vec2(q.x + q.y, q.x - q.y)) - 0.5); vec2 f2 = max(fwidth(vec2(q.x + q.y, q.x - q.y)), vec2(1e-5)); float a = lbar(g.x, w, f2.x), b = lbar(g.y, w, f2.y); return mix(max(a, b), 2.0 * w, smoothstep(0.3, 0.9, max(f2.x, f2.y))); }'
  ].join('\n');
  // what the sun sees of it, for the two shadow pictures
  S.laceShade = T => { const m = new T.ShaderMaterial({ side: T.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3, vertexColors: true, defines: { USE_COLOR_ALPHA: '' }, vertexShader: 'attribute float aL; varying vec2 vQ; varying float vL; varying float vW; void main(){ vQ = uv; vL = aL; vW = color.a; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vQ; varying float vL; varying float vW;\n' + F_LACE + '\nvoid main(){ float r = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (lace(floor(vL + 0.5), vQ, vW) < 0.12 + 0.76 * r) discard; gl_FragColor = vec4(1.0); }' }); return m; };

  /* ---------- the materials ---------- */
  const mats = {}, sheets = {};
  const std = p => new THREE.MeshStandardMaterial(p);
  S.material = key => {
    if (mats[key]) return mats[key];
    let m;
    if (key === 'facade') m = patch(std({ roughness: 1, metalness: 0, vertexColors: true }), { mode: 'facade' });
    else if (key === 'solid') m = patch(std({ roughness: 1, metalness: 1, vertexColors: true, side: THREE.DoubleSide }), { mode: 'solid' });
    else if (key === 'front') m = patch(std({ roughness: 1, metalness: 1, vertexColors: true }), { mode: 'solid' });   // seen from one side only: cells named 'front:', for a shell you can be inside
    else if (key === 'lace') { m = patch(std({ roughness: 1, metalness: 1, vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true }), { mode: 'solid', key: 'lace', uniforms: { uIronL: { value: [S.layer.makrana, S.layer.rivet, S.layer.iron, 0].find(v => v !== undefined) } }, frag: ['uniform float uIronL;\n' + F_LACE, ''] }); }   // T.lace() in build.js
    else if (key === 'ground') m = patch(std({ roughness: 1, metalness: 0 }), { mode: 'ground', spec: 0.35 });
    else if (key === 'ivy') { m = patch(std({ map: sheets.ivy || (sheets.ivy = ivySheet()), roughness: 0.55, metalness: 0, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.4, alphaToCoverage: true }), { ivy: 1, cut: 256, crown: 0.35 }); m.envMapIntensity = 0.8; }
    else if (key === 'clear') m = patch(std({ color: 0x223029, roughness: 0.05, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }), { key: 'clear', frag: ['', ' { float fz = pow(1.0 - abs(dot(normalize(cameraPosition - vWPos), gWN)), 3.0); diffuseColor.a = mix(0.14, 0.8, fz); }'] });   // sheet glass you see through: T.clear() in build.js
    mats[key] = m; m.name = key; return m;
  };
  S.crown = (kind, far) => { const id = 'c' + kind + (far && kind !== 4 && kind !== 6 ? 'f' : ''); return sheets[id] || (sheets[id] = crownSheet(kind, far)); };
  S.litterSheet = () => sheets.litter || (sheets.litter = litterSheet());

  // names: the surfaces this place wears. ground: which of them lie on the ground, in the order lawn, bluestone, concrete, asphalt, mulch, turf, brick
  S.init = (three, renderer, quality, names) => {
    THREE = three; R = renderer; Q = quality; window.ASKit = window.ASKit || EX.kit;
    U.uNoise.value = nz = noiseTex(); S.uWake.value = [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)];
    U.uSunDir.value = new THREE.Vector3(0.4, 0.4, 0.6).normalize(); U.uSunCol.value = new THREE.Color(1, 0.9, 0.8);
    U.uFog.value = new THREE.Vector4(0.0006, 0.02, 0, 1); U.uFogCol.value = new THREE.Color(0.6, 0.7, 0.8); U.uFogSun.value = new THREE.Color(1, 0.8, 0.6);
    U.uLit.value = new THREE.Vector3(0.3, 1, 1); U.uShNM.value = new THREE.Matrix4(); U.uShFM.value = new THREE.Matrix4(); U.uShP.value = new THREE.Vector4(0.0007, 0.0007, 0.03, 0.3);
    S.names = names; names.forEach((n, i) => { S.layer[n] = i; });
    const px = quality > 1 ? 1024 : 512, wpx = quality > 0 ? 512 : 256;
    const a = bakeStack(names, SURF, px); S.uCol = { value: a[0].texture }; S.uNrm = { value: a[1].texture };
    S.uSize = { value: names.map(n => S.SIZES[n] || 1) };
    const wn = Object.keys(WIN), w = bakeStack(wn, WIN, wpx, WHEAD, true), V3 = THREE.Vector3, V4 = THREE.Vector4;
    const has = n => S.layer[n] === undefined ? S.layer.lime !== undefined ? S.layer.lime : 0 : S.layer[n], fr = { sash66: [0.72, 0.7, 0.63], sash11: [0.74, 0.73, 0.68], fan: [0.72, 0.7, 0.63], sash22: [0.034, 0.021, 0.013], case: [0.05, 0.03, 0.017] };
    const L = FNAMES.map(n => FA[n]);
    // each style's row: spacing and floors, wall, tint, stone, frame, then the three windows twice (size and place, look and depth)
    const tab = new Float32Array(FNAMES.length * 11 * 4), row = (i, k, v) => tab.set(v, (i * 11 + k) * 4);
    L.forEach((f, i) => {
      row(i, 0, [f.bay, f.gf, f.fh, 0.9]); row(i, 1, [has(f.wall), f.band || 0, 0.55, 0]); row(i, 2, f.tint || [1, 1, 1]); row(i, 3, f.trim); row(i, 4, fr[f.win[1][0]] || [0.5, 0.5, 0.5]);
      f.win.forEach((q, n) => { row(i, 5 + n, [q[1], q[2], q[3], q[4]]); row(i, 8 + n, [wn.indexOf(q[0]), q[5], q[6], q[7]]); });
    });
    const tt = new THREE.DataTexture(tab, 11, FNAMES.length, THREE.RGBAFormat, THREE.FloatType); tt.needsUpdate = true;
    S.fu = {
      uTab: { value: tt },
      uWCol: { value: w[0].texture }, uWNrm: { value: w[1].texture }, uTrimL: { value: S.layer.trim }
    };
    S.gu = { uMapA: { value: null }, uMapB: { value: null }, uMapL: { value: null }, uGL: { value: [(S.earth || {}).base || 'lawn', S.flags || 'pathB', S.paths || 'pathC', 'asphalt', (S.earth || {}).bed || S.bed || 'mulch', (S.earth || {}).turf || S.turf || 'turf', S.walk || 'pave', 'gravel'].map(n => S.layer[n] || 0) }, uGrassT: { value: new V3(1, 1, 1) }, uPaveT: { value: new THREE.Vector3(1, 1, 1) }, uLeafy: { value: 1 }, uLeafL: { value: S.layer.leaves || 0 } }; Object.assign(S.gu, S.farland);
  };
})(typeof self !== 'undefined' ? self : this);
