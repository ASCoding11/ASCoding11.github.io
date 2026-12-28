/* WWII: Frontline: materials. Every texture is baked once on the graphics card from a small GLSL function, surf(uv),
   written on a shared library of tiling noise. Each family bakes three maps:
     albedo  (rgb, square-root encoded; alpha = how much of the material's own colour tints it, so one "paint"
              texture gives any paint colour while rust and dirt keep theirs)
     ORM     (ambient occlusion, roughness, metalness: the packing three.js reads, plus height in alpha)
     normal  (from the height, by differences)
   The materials are ordinary MeshStandardMaterial with a few lines added (onBeforeCompile), so three's shadows,
   sky reflections and lighting all still apply: large-scale variation in world space to hide the tiling, and one
   weathering layer over every world material (December 2026, when the world looked new, wet and glossy everywhere):
   the colour faded by the sun, grime rising from the ground and dirty runs down the walls, soot round what has burnt
   (uScorch), dry dust on what faces up and along the foot of walls, snow on roofs, sills and ledges in a winter mood,
   and rain wetness (darker and glossy, not a mirror). How much of each comes from the mission's mood (sky.js), so one
   number takes the whole scene from dry to soaked; none of it falls under a roof (uDryB: the roofed boxes, MO.props.dry),
   and none of it touches the figures or the gun in your hands (the gun's own camera is found by its near plane). */
(function () {
  'use strict';
  const MO = window.MO;
  const V4 = () => new THREE.Vector4(1e6, 1e6, 1e6, 1e6);
  MO.shared = { uWet: { value: 1 }, uTime: { value: 0 }, uLite: { value: 0 }, uFar: { value: 0 }, uFig: { value: new THREE.Vector3(0.09, 0.12, 0.19) },      // uFig: the light that picks figures out (set by the mood: see sky.js)
    /* the weathering layer (patchStd), all set from the mood by sky.js: uWet rain wetness, uDust dry dust, uSnow snow cover,
       uGrime grime and runs, uFade sun fading, uSpecK how much sky the world reflects (1: as three works it out), uDustC
       and uSnowC their colours, uRoomAmb how much light reaches a dark room behind a window */
    uDust: { value: 0.4 }, uSnow: { value: 0 }, uGrime: { value: 1 }, uFade: { value: 0.22 }, uSpecK: { value: 0.6 },
    uDustC: { value: new THREE.Vector3(0.21, 0.17, 0.12) }, uSnowC: { value: new THREE.Vector3(0.62, 0.66, 0.72) }, uRoomAmb: { value: 0.02 },
    uScorch: { value: [V4(), V4(), V4(), V4(), V4(), V4(), V4(), V4()] }, uScN: { value: 0 },      // soot: up to 8 burnt places, xyz and reach (level.js, from MO.props.scorch)
    uDryB: { value: Array.from({ length: 16 }, V4) }, uDryY: { value: new Array(16).fill(-1e6) }, uDryN: { value: 0 },      // under a roof: up to 16 boxes (minX, minZ, maxX, maxZ) and the height of the ceiling (level.js, from MO.props.dry)
    /* December 2026, second pass: how worn each building is (MO.wear below: a map of the level, painted from MO.props.wear),
       the sky a burnt-out room shows through its missing roof, and the wind's heading on the ground (the snow's ripples) */
    tWear: { value: null }, uSkyC: { value: new THREE.Vector3(0.03, 0.04, 0.06) }, uWindD: { value: new THREE.Vector2(1, 0) } };

  const LIB = `
precision highp float;
varying vec2 vUv; uniform float uMode; uniform float uPx; uniform float uBump; uniform sampler2D tH;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p){ return vec2(hash(p), hash(p + 17.17)); }
float pn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash(mod(i, per)), b = hash(mod(i + vec2(1, 0), per)), c = hash(mod(i + vec2(0, 1), per)), d = hash(mod(i + vec2(1, 1), per));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float fbm(vec2 uv, vec2 per, int oct){ float a = 0.5, s = 0.0; for (int i = 0; i < 8; i++) { if (i >= oct) break; s += a * pn(uv * per + float(i) * 7.3, per); per *= 2.0; a *= 0.5; } return s; }
float ridge(vec2 uv, vec2 per, int oct){ float a = 0.5, s = 0.0; for (int i = 0; i < 8; i++) { if (i >= oct) break; s += a * (1.0 - abs(2.0 * pn(uv * per + float(i) * 3.1, per) - 1.0)); per *= 2.0; a *= 0.5; } return s; }
vec3 voro(vec2 uv, vec2 per){ vec2 p = uv * per, i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(i + g, per); vec2 o = hash2(c) * 0.8 + 0.1; float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = hash(c + 3.7); } else if (d < d2) d2 = d; }
  return vec3(d1, d2, id); }
float sat(float x){ return clamp(x, 0.0, 1.0); }
struct S { vec3 alb; float tint; float ao; float r; float m; float h; };
`;
  // each family: surf() body. uv tiles over 0..1; the tile's real size in metres is in FAM[name].tile
  const FAM = {
    /* the village streets: squared granite setts laid in rows, each its own width, height and grey, worn smooth on top, with
       earth and a little moss between them (until December 2026 they were cracked-glass shapes and read as crazy paving) */
    cobble: { tile: 3, bump: 2.0, src: `
      vec2 w = uv + 0.012 * vec2(fbm(uv, vec2(4.0), 3) - 0.5, fbm(uv + 0.4, vec2(4.0), 3) - 0.5) + 0.004 * vec2(fbm(uv + 0.7, vec2(44.0), 2) - 0.5, fbm(uv + 0.2, vec2(44.0), 2) - 0.5);
      const float R = 22.0; float yy = w.y * R, r = floor(yy);
      #define RB(k) ((k) + 0.24 * (hash(vec2(mod(k, R), 3.3)) - 0.5))
      if (yy < RB(r)) r -= 1.0; else if (yy >= RB(r + 1.0)) r += 1.0;
      float y0 = RB(r), y1 = RB(r + 1.0), rr = mod(r, R), N = 16.0 + floor(hash(vec2(rr, 5.3)) * 4.99), xx = w.x * N + hash(vec2(rr, 9.1)), c0 = floor(xx);
      #define XB(k) ((k) + 0.42 * (hash(vec2(mod(k, N), rr + 20.0)) - 0.5))
      if (xx < XB(c0)) c0 -= 1.0; else if (xx >= XB(c0 + 1.0)) c0 += 1.0;
      float x0 = XB(c0), x1 = XB(c0 + 1.0); vec2 id2 = vec2(mod(c0, N), rr + 80.0), q = vec2(min(xx - x0, x1 - xx) * 3.0 / N, min(yy - y0, y1 - yy) * 3.0 / R);      // (q: metres to the nearest side, and to the nearest top or bottom)
      float id = hash(id2), idb = hash(id2 + 41.7), idc = hash(id2 + 13.9), n = fbm(uv, vec2(48.0), 4), nf = fbm(uv, vec2(130.0), 3), rad = 0.02 + 0.022 * idb;
      float d = (q.x < rad && q.y < rad ? rad - length(rad - q) : min(q.x, q.y)) + (n - 0.5) * 0.012, jw = 0.002 + 0.009 * fbm(uv + 0.9, vec2(9.0), 3), earth = smoothstep(0.5, 0.78, fbm(uv, vec2(5.0), 4));
      float st = smoothstep(jw, jw + 0.008, d), dome = smoothstep(jw, jw + 0.052, d);
      vec2 lean = (vec2(idb, idc) - 0.5) * (vec2(xx - x0, yy - y0) - 0.5);      // (none sits quite level)
      s.h = st * (0.40 + 0.34 * dome + 0.16 * id + 0.24 * (lean.x + lean.y)) + n * 0.06 + nf * 0.05 + (1.0 - st) * 0.3 * earth;
      vec3 stone = mix(vec3(0.138, 0.133, 0.127), vec3(0.245, 0.228, 0.202), id);
      stone = mix(stone, vec3(0.2, 0.155, 0.12), step(0.88, idb) * 0.5); stone = mix(stone, vec3(0.14, 0.147, 0.155), step(idb, 0.16) * 0.6);
      stone *= (0.66 + 0.4 * n + 0.3 * nf) * (0.82 + 0.2 * dome);
      stone = mix(stone, vec3(0.16, 0.125, 0.093), earth * 0.42);      // (trodden earth, which packs the joints too)
      vec3 joint = mix(vec3(0.05, 0.043, 0.035), vec3(0.045, 0.055, 0.026), smoothstep(0.5, 0.65, fbm(uv + 0.3, vec2(7.0), 3))) * (0.7 + 0.6 * nf);
      joint = mix(joint, vec3(0.115, 0.09, 0.067) * (0.7 + 0.6 * nf), earth);
      s.alb = mix(joint, stone, st); s.r = mix(0.95, 0.5 + 0.25 * n, st); s.ao = mix(0.58, 1.0, st * (0.6 + 0.4 * dome));` },
    mud: { tile: 4, bump: 2.6, src: `
      float n = fbm(uv, vec2(6.0), 6), f = fbm(uv + 0.5, vec2(24.0), 4);
      float rut = pow(abs(sin(uv.x * 6.2832 * 2.0 + 2.5 * fbm(uv, vec2(3.0), 3))), 6.0);
      vec3 v = voro(uv, vec2(36.0)); float peb = smoothstep(0.16, 0.1, v.x) * step(0.72, v.z);
      s.h = n * 0.6 + f * 0.15 - rut * 0.22 + peb * 0.25;
      s.alb = mix(vec3(0.045, 0.032, 0.022), vec3(0.12, 0.088, 0.058), n * 0.7 + f * 0.3);
      s.alb = mix(s.alb, vec3(0.17, 0.16, 0.145) * (0.6 + 0.6 * v.z), peb);
      s.r = mix(0.5, 0.92, smoothstep(0.3, 0.6, n)) - rut * 0.25; s.ao = 0.75 + 0.25 * n;` },
    /* rubble masonry (December 2026, third pass: the stones were jigsaw pieces in dark joints, like crazy paving stood on
       end). A country wall is roughly squared stones laid in courses: each course has its own height and its own number of
       stones (7 to 10 in 3 m), some are two thin ones in place of a thick one, no line is quite straight, corners are
       broken, and the lime mortar between them is a little darker than the stone. A few patches of the old render are still on it */
    stone: { tile: 3, bump: 2.0, src: `
      vec2 w = uv + 0.016 * vec2(fbm(uv, vec2(6.0), 3) - 0.5, fbm(uv + 0.4, vec2(5.0), 3) - 0.5) + 0.0045 * vec2(fbm(uv + 0.7, vec2(38.0), 2) - 0.5, fbm(uv + 0.2, vec2(38.0), 2) - 0.5);
      const float R = 13.0; float yy = w.y * R, r = floor(yy);
      #define RB(k) ((k) + 0.55 * (hash(vec2(mod(k, R), 1.7)) - 0.5))
      if (yy < RB(r)) r -= 1.0; else if (yy >= RB(r + 1.0)) r += 1.0;
      float y0 = RB(r), y1 = RB(r + 1.0), rr = mod(r, R), fy = (yy - y0) / (y1 - y0), N = 7.0 + floor(hash(vec2(rr, 5.3)) * 3.99), xx = w.x * N + hash(vec2(rr, 9.1)), c0 = floor(xx);
      #define XB(k) ((k) + 0.62 * (hash(vec2(mod(k, N), rr + 20.0)) - 0.5) + 0.3 * (hash(vec2(mod(k, N), rr + 50.0)) - 0.5) * (fy - 0.5))
      if (xx < XB(c0)) c0 -= 1.0; else if (xx >= XB(c0 + 1.0)) c0 += 1.0;
      float x0 = XB(c0), x1 = XB(c0 + 1.0); vec2 id2 = vec2(mod(c0, N), rr + 80.0), q = vec2(min(xx - x0, x1 - xx) * 3.0 / N, min(yy - y0, y1 - yy) * 3.0 / R);      // (q: metres to the nearest side, and to the nearest top or bottom)
      if (hash(id2 + 3.1) > 0.7 && y1 - y0 > 0.9) { float ym = mix(y0, y1, 0.38 + 0.24 * hash(id2 + 6.2) + 0.1 * (hash(id2 + 8.8) - 0.5) * (xx - x0)); q.y = min(q.y, abs(yy - ym) * 3.0 / R); if (yy > ym) id2 += 17.3; }
      float id = hash(id2), idb = hash(id2 + 41.7), n = fbm(uv, vec2(40.0), 4), nf = fbm(uv, vec2(120.0), 3), big = fbm(uv + 0.2, vec2(3.0), 4), rad = 0.02 + 0.045 * idb;
      float d = (q.x < rad && q.y < rad ? rad - length(rad - q) : min(q.x, q.y)) + (n - 0.5) * 0.02, jw = 0.007 + 0.016 * fbm(uv + 0.9, vec2(9.0), 3);
      float st = smoothstep(jw, jw + 0.008, d), face = smoothstep(jw, jw + 0.045, d);
      s.h = st * (0.44 + 0.12 * face + 0.16 * id + 0.12 * (fbm(uv + idb, vec2(16.0), 3) - 0.5)) + nf * 0.14 + (1.0 - st) * (0.12 + 0.08 * n);
      vec3 c = mix(vec3(0.27, 0.24, 0.195), vec3(0.13, 0.127, 0.12), id);
      c = mix(c, vec3(0.27, 0.205, 0.145), step(0.86, idb) * 0.55); c = mix(c, vec3(0.115, 0.115, 0.115), step(idb, 0.1) * 0.6);
      c *= (0.68 + 0.42 * n + 0.25 * (nf - 0.5)) * (0.85 + 0.3 * fbm(w + id, vec2(60.0), 2));      // (each stone mottled)
      vec3 mortar = vec3(0.17, 0.157, 0.133) * (0.55 + 0.45 * nf + 0.3 * n);
      float rend = smoothstep(0.62, 0.68, big + 0.08 * n);
      s.alb = mix(mix(mortar, c, st), vec3(0.25, 0.235, 0.205) * (0.8 + 0.35 * n), rend * (0.55 + 0.45 * st)); s.h = mix(s.h, 0.6 + 0.05 * n, rend);
      s.r = mix(0.97, 0.75 + 0.2 * n, st); s.ao = mix(0.52, 1.0, max(st, rend)) * (0.86 + 0.14 * max(face, rend));` },
    /* a heap of coal: broken lumps of two sizes, black between them, with a dull shine on some faces (it was the wall above, painted black) */
    coal: { tile: 2, bump: 3.0, src: `
      vec2 w = uv + 0.03 * vec2(fbm(uv, vec2(11.0), 4) - 0.5, fbm(uv + 0.4, vec2(11.0), 4) - 0.5);
      vec3 a = voro(w, vec2(13.0)), b = voro(w + 0.31, vec2(29.0)), f = voro(uv + 0.17, vec2(37.0)); float n = fbm(uv, vec2(60.0), 3);      // f: the broken faces on each lump
      float ea = smoothstep(0.0, 0.3, a.y - a.x), eb = smoothstep(0.0, 0.3, b.y - b.x), top = step(0.4, a.z) * step(0.04, a.y - a.x);
      s.h = mix(eb * (0.1 + 0.4 * b.z), 0.35 + 0.35 * ea + 0.3 * a.z, top) + 0.22 * f.z + 0.06 * n;
      s.alb = vec3(0.052, 0.052, 0.056) * (0.55 + 0.6 * f.z) * (0.7 + 0.6 * n); s.r = mix(0.42, 0.95, fract(f.z * 7.3)); s.ao = 0.35 + 0.65 * mix(eb * 0.7, 0.5 + 0.5 * ea, top);` },
    /* plaster over brick (December 2026: more of it has fallen away, and what shows is courses of brick and mortar, not a
       flat dark patch; the face is stained by damp and soot) */
    plaster: { tile: 3, bump: 1.6, src: `
      float n = fbm(uv, vec2(5.0), 5), f = fbm(uv, vec2(40.0), 4), streak = fbm(uv, vec2(18.0, 2.0), 4);
      float gm = fbm(uv + 0.21, vec2(2.0), 6) + 0.1 * (fbm(uv + 0.5, vec2(9.0), 3) - 0.5) + 0.06 * f;      // a few big ragged patches, not an even spotting
      float gone = smoothstep(0.63, 0.66, gm), edge = smoothstep(0.59, 0.63, gm) - gone;      // (fewer since the second pass: they repeat every 3 m; the big holes are the wear's, in tex.js's weathering)
      float crack = smoothstep(0.93, 0.985, ridge(uv + 0.13, vec2(5.0), 4));
      vec3 c = vec3(0.40, 0.355, 0.28) * (0.68 + 0.45 * n) * (0.85 + 0.25 * f); c *= 1.0 - 0.42 * smoothstep(0.45, 0.75, streak);
      c = mix(c, vec3(0.11, 0.1, 0.08), smoothstep(0.6, 0.85, fbm(uv + 0.6, vec2(3.0, 7.0), 4)) * 0.45);      // damp and old soot
      vec2 bq = uv * vec2(14.0, 40.0); bq.x += mod(floor(bq.y), 2.0) * 0.5; vec2 bf = fract(bq); float bid = hash(mod(floor(bq), vec2(14.0, 40.0)));
      float mort = smoothstep(0.0, 0.1, min(min(bf.x, 1.0 - bf.x) * 0.36, min(bf.y, 1.0 - bf.y)));
      vec3 under = mix(vec3(0.07, 0.065, 0.06), mix(vec3(0.2, 0.085, 0.05), vec3(0.16, 0.11, 0.08), bid) * (0.6 + 0.7 * bid), mort) * (0.7 + 0.5 * f);
      s.alb = mix(c * (1.0 - 0.45 * edge), under, gone) * (1.0 - 0.7 * crack);
      s.h = 0.62 + 0.08 * f - gone * (0.45 - 0.12 * mort) - crack * 0.3 + edge * 0.04; s.r = 0.88 + 0.1 * f; s.ao = 1.0 - 0.35 * gone * (1.0 - 0.5 * mort) - 0.4 * crack;` },
    /* plaster in a room somebody lives in (December 2026): whole, painted, a little uneven from the trowel and yellowed
       in places by smoke, with a few hairline cracks and small chips down to the white undercoat. The one above is for the
       outside of a house in a war: used indoors it gave a general's rooms holes down to the brick */
    plaster_in: { tile: 3, bump: 0.8, src: `
      float n = fbm(uv, vec2(3.0), 5), f = fbm(uv, vec2(40.0), 4), tr = fbm(uv + 0.37, vec2(16.0, 9.0), 4);
      float crack = smoothstep(0.95, 0.99, ridge(uv + 0.13, vec2(3.0), 4)) * smoothstep(0.52, 0.66, fbm(uv + 0.7, vec2(2.0), 3));
      float cm = fbm(uv + 0.41, vec2(9.0), 4), chip = smoothstep(0.775, 0.79, cm), lip = smoothstep(0.70, 0.72, cm) - chip;
      vec3 c = vec3(0.36, 0.325, 0.265) * (0.84 + 0.2 * n) * (0.94 + 0.1 * f) * (1.0 - 0.1 * smoothstep(0.45, 0.75, tr));
      c = mix(c, c * vec3(0.86, 0.76, 0.6), 0.55 * smoothstep(0.48, 0.75, fbm(uv + 0.6, vec2(2.0, 3.0), 4)));
      s.alb = mix(c * (1.0 - 0.25 * lip), vec3(0.42, 0.4, 0.36) * (0.8 + 0.3 * f), chip) * (1.0 - 0.5 * crack);
      s.h = 0.6 + 0.1 * tr + 0.03 * f - 0.09 * chip - 0.12 * crack; s.r = 0.8 + 0.1 * f; s.ao = 1.0 - 0.3 * crack;` },
    planks: { tile: 2, bump: 1.8, src: `
      float pl = floor(uv.x * 10.0), fx = fract(uv.x * 10.0), id = hash(vec2(pl, 9.0));
      float g = fbm(vec2(uv.x, uv.y + id), vec2(80.0, 3.0), 5), fine = pn(vec2(uv.x, uv.y + id) * vec2(320.0, 6.0), vec2(320.0, 6.0));
      float gap = smoothstep(0.0, 0.07, min(fx, 1.0 - fx));
      float knot = smoothstep(0.1, 0.0, length((fract(vec2(uv.x * 10.0, uv.y * 2.0 + id * 5.0)) - 0.5) * vec2(1.0, 3.0)) - 0.05) * step(0.7, id);
      vec3 c = mix(vec3(0.075, 0.05, 0.032), vec3(0.19, 0.14, 0.09), g) * (0.65 + 0.6 * id);
      c = mix(c, vec3(0.16, 0.155, 0.145) * (0.5 + 0.7 * g), 0.62 * smoothstep(0.3, 0.65, fbm(uv, vec2(6.0), 4)));      // bleached grey by the weather (more of it since December 2026)
      float split = smoothstep(0.012, 0.0, abs(fx - 0.25 - 0.5 * hash(vec2(pl, 4.4))) - 0.003) * step(0.55, fbm(vec2(uv.x, uv.y + id), vec2(10.0, 5.0), 3));      // splits along the grain
      float nail = smoothstep(0.03, 0.012, length((vec2(fx, fract(uv.y * 2.0 + id)) - vec2(0.5, 0.5)) * vec2(1.0, 5.0)));
      s.alb = c * (0.4 + 0.6 * gap) * (1.0 - 0.6 * knot) * (0.9 + 0.2 * fine) * (1.0 - 0.75 * split) * (1.0 - 0.6 * nail) + vec3(0.07, 0.03, 0.01) * nail * 0.3;
      s.h = gap * (0.6 + 0.25 * g + 0.1 * fine) - knot * 0.2 - split * 0.25; s.r = 0.86; s.ao = (0.5 + 0.5 * gap) * (1.0 - 0.5 * split);
      s.tint = 1.0;      // so that planks_dark below can be a wood of its own (planks is white: no change)` },
    slate: { tile: 2, bump: 2.0, src: `
      vec2 p = uv * vec2(7.0, 9.0); float row = floor(p.y); p.x += mod(row, 2.0) * 0.5; float cx = floor(p.x); vec2 f = fract(p);
      float id = hash(vec2(mod(cx, 7.0), mod(row, 9.0))), n = fbm(uv, vec2(48.0), 4);
      float gx = smoothstep(0.0, 0.06, min(f.x, 1.0 - f.x)), lip = smoothstep(0.0, 0.1, f.y);
      s.h = (1.0 - f.y) * 0.7 * gx + 0.2 * id + n * 0.06;
      vec3 c = mix(vec3(0.06, 0.07, 0.085), vec3(0.13, 0.13, 0.135), id) * (0.75 + 0.5 * n);
      c = mix(c, vec3(0.05, 0.075, 0.03), smoothstep(0.62, 0.8, fbm(uv, vec2(5.0), 4)) * 0.6);
      s.alb = c * (0.45 + 0.55 * gx * lip); s.r = 0.5 + 0.25 * n; s.ao = 0.55 + 0.45 * gx * lip;` },
    paint: { tile: 2, bump: 1.0, src: `
      // chips about a centimetre across, thick only where a patch is worn (wp), and scratches there; faded unevenly by the sun (fd)
      float wp = fbm(uv + 0.6, vec2(4.0), 4), n = fbm(uv, vec2(58.0), 4) * 0.66 + wp * 0.34, f = fbm(uv + 0.3, vec2(90.0), 3), fd = fbm(uv + 0.45, vec2(3.0), 4);
      float scr = smoothstep(0.7, 0.76, fbm(uv + 0.2, vec2(8.0, 110.0), 3)) * smoothstep(0.52, 0.68, wp);
      float chip = max(smoothstep(0.64, 0.665, n + 0.06 * f), scr), halo = (smoothstep(0.59, 0.64, n + 0.06 * f) - chip) * 0.4;
      float run = smoothstep(0.55, 0.9, fbm(uv, vec2(30.0, 3.0), 4)) * 0.5, rust = chip * smoothstep(0.35, 0.65, fbm(uv + 0.8, vec2(12.0), 4)) * (1.0 - scr);
      // matte army paint (December 2026: it had a satin shine), worn through to rust and bare metal at the chips
      s.tint = 1.0 - chip; s.alb = mix(vec3(0.62) * (0.8 + 0.3 * f) * (0.84 + 0.32 * fd) * (1.0 - 0.3 * halo - 0.35 * run), mix(mix(vec3(0.07, 0.065, 0.06), vec3(0.14, 0.12, 0.1), f), mix(vec3(0.18, 0.07, 0.025), vec3(0.26, 0.11, 0.04), f), rust), chip);
      s.m = chip * 0.55 * (1.0 - rust); s.r = mix(0.68 + 0.2 * f, mix(0.75, 0.95, rust), chip); s.h = 0.5 - chip * 0.25 + f * 0.04 + rust * 0.05; s.ao = 1.0 - 0.2 * chip;` },
    /* the enemy tank's armour (December 2026): the paint takes the material's dark yellow, with soft-edged sprayed bands of green and
       red-brown; chips and scratches a few millimetres across, dust in patches, rain streaks */
    armour: { tile: 3, bump: 0.8, src: `
      float g = smoothstep(0.445, 0.485, fbm(uv + 0.15, vec2(4.0, 3.0), 3)), b = smoothstep(0.455, 0.495, fbm(uv + 0.7, vec2(3.0, 4.0), 3)) * (1.0 - g);
      float wp = fbm(uv + 0.6, vec2(6.0), 4), f = fbm(uv + 0.3, vec2(120.0), 3), fd = fbm(uv + 0.45, vec2(4.0), 4);
      float scr = smoothstep(0.71, 0.76, fbm(uv + 0.2, vec2(14.0, 230.0), 3)) * smoothstep(0.5, 0.66, wp);
      float chip = max(smoothstep(0.69, 0.71, fbm(uv, vec2(190.0), 3) * 0.7 + wp * 0.36), scr * 0.8), rust = chip * smoothstep(0.45, 0.7, fbm(uv + 0.8, vec2(30.0), 3));
      float run = smoothstep(0.55, 0.9, fbm(uv, vec2(44.0, 4.0), 4)) * 0.4, dust = smoothstep(0.5, 0.8, fbm(uv + 0.33, vec2(5.0, 7.0), 4)) * 0.3;
      vec3 band = mix(mix(vec3(1.0), vec3(0.3, 0.44, 0.46), g), vec3(0.5, 0.29, 0.34), b);
      s.tint = 1.0 - chip; s.alb = mix(mix(band, vec3(0.95), dust) * 0.62 * (0.86 + 0.2 * f) * (0.86 + 0.28 * fd) * (1.0 - run), mix(vec3(0.085, 0.08, 0.075), vec3(0.16, 0.075, 0.035), rust), chip);
      s.m = chip * 0.5 * (1.0 - rust); s.r = mix(0.76 + 0.16 * f, 0.72, chip); s.h = 0.5 - chip * 0.14 + f * 0.05; s.ao = 1.0 - 0.15 * chip;` },
    /* painted boards (the rail yard's goods wagons): the paint takes the material's tint; worn edges show the dark wood */
    boards: { tile: 2, bump: 1.4, src: `
      float pl = floor(uv.x * 12.0), fx = fract(uv.x * 12.0), id = hash(vec2(pl, 5.0));
      float g = fbm(vec2(uv.x, uv.y + id), vec2(96.0, 3.0), 4), n = fbm(uv, vec2(5.0, 9.0), 4);
      float gap = smoothstep(0.0, 0.06, min(fx, 1.0 - fx));
      // years of weather: whole patches of the paint gone chalky, soot lying in others, dirty water run down the boards
      float chalk = smoothstep(0.48, 0.72, fbm(uv + vec2(0.31, 0.07), vec2(3.0, 2.0), 4)), soot = smoothstep(0.42, 0.74, fbm(uv + vec2(0.63, 0.41), vec2(4.0, 3.0), 4));
      float run = smoothstep(0.5, 0.78, fbm(uv, vec2(36.0, 2.0), 3) + 0.12 * (n - 0.5)), grime = smoothstep(0.35, 0.85, n) * 0.35;
      float wear = smoothstep(0.62, 0.82, fbm(vec2(uv.x, uv.y + id * 3.0), vec2(48.0, 14.0), 4) + 0.16 * (1.0 - gap)) * smoothstep(0.4, 0.62, fbm(uv + vec2(0.17, 0.59), vec2(5.0, 4.0), 3));
      vec3 wood = mix(vec3(0.030, 0.024, 0.018), vec3(0.082, 0.066, 0.050), g);
      vec3 paint = vec3(0.64) * (0.74 + 0.34 * id) * (0.86 + 0.24 * g) * (1.0 - grime) * (1.0 - 0.55 * soot) * mix(vec3(1.0), vec3(0.62, 0.60, 0.58), run);
      s.tint = (1.0 - wear) * (1.0 - 0.055 * chalk); s.alb = mix(paint, wood, wear) * (0.4 + 0.6 * gap);
      s.h = gap * (0.62 + 0.15 * g) - wear * 0.06; s.r = mix(0.72 + 0.12 * n + 0.08 * chalk, 0.9, wear); s.ao = 0.5 + 0.5 * gap;` },
    /* sooty black paint (a steam engine): grime and streaks, no chips */
    soot: { tile: 2, bump: 0.5, src: `
      float n = fbm(uv, vec2(5.0, 8.0), 5), f = fbm(uv + 0.37, vec2(64.0), 3), st = smoothstep(0.4, 0.95, fbm(uv, vec2(36.0, 2.0), 4));
      s.tint = 1.0; s.alb = vec3(0.62) * (0.78 + 0.3 * n) * (1.0 - 0.3 * st) * (0.93 + 0.14 * f);
      s.r = 0.5 + 0.28 * n + 0.15 * st; s.h = 0.5 + 0.04 * f - 0.02 * st;` },
    steel: { tile: 0.5, bump: 0.5, src: `
      float n = fbm(uv, vec2(64.0), 4), sc = smoothstep(0.86, 0.93, pn(uv * vec2(6.0, 300.0), vec2(6.0, 300.0))) * step(0.5, fbm(uv, vec2(7.0), 2) );
      s.tint = 1.0; s.alb = vec3(0.55) * (0.8 + 0.4 * n) + sc * 0.35; s.m = 1.0; s.r = 0.4 + 0.22 * n - sc * 0.15; s.h = 0.5 + n * 0.1 - sc * 0.1;` },
    cloth: { tile: 0.4, bump: 1.2, src: `
      float wv = 0.5 + 0.25 * (sin(uv.x * 6.2832 * 110.0) * sin(uv.y * 6.2832 * 55.0 + sin(uv.x * 6.2832 * 110.0)) + sin((uv.x + uv.y) * 6.2832 * 55.0) * 0.6);
      float n = fbm(uv, vec2(9.0), 5), f = fbm(uv, vec2(60.0), 3);
      s.tint = 1.0; s.alb = vec3(0.7) * (0.72 + 0.3 * wv) * (0.72 + 0.5 * n) * (0.9 + 0.2 * f); s.r = 0.94; s.h = wv * 0.6 + n * 0.3; s.ao = 0.8 + 0.2 * wv;` },
    burlap: { tile: 0.8, bump: 1.3, src: `
      // jute: 128 threads across 0.8 m, some thicker than others, and the soft dents of what is packed behind it
      float a = sin(uv.x * 6.2832 * 128.0), b = sin(uv.y * 6.2832 * 128.0), wv = 0.5 + 0.25 * (a * b + a + b) * 0.6, n = fbm(uv, vec2(7.0), 5);
      float slub = fbm(uv + 0.3, vec2(6.0, 90.0), 3) * 0.5 + fbm(uv + 0.6, vec2(90.0, 6.0), 3) * 0.5, dent = fbm(uv + 0.15, vec2(4.0, 6.0), 3);
      s.alb = vec3(0.27, 0.22, 0.135) * (0.74 + 0.26 * wv) * (0.55 + 0.7 * n) * (0.8 + 0.4 * slub); s.alb = mix(s.alb, vec3(0.07, 0.055, 0.035), smoothstep(0.55, 0.8, fbm(uv + 0.7, vec2(5.0), 4)) * 0.6);
      s.r = 0.95; s.h = wv * 0.3 + slub * 0.25 + dent * 1.1 + n * 0.2; s.ao = 0.8 + 0.2 * wv;` },
    bark: { tile: 1, bump: 3.0, src: `
      float g = ridge(uv, vec2(14.0, 2.0), 5), n = fbm(uv, vec2(30.0), 4);
      s.alb = mix(vec3(0.03, 0.025, 0.02), vec3(0.11, 0.09, 0.07), g * g) * (0.7 + 0.6 * n); s.alb = mix(s.alb, vec3(0.05, 0.08, 0.035), smoothstep(0.6, 0.8, fbm(uv, vec2(4.0), 4)) * 0.5);
      s.r = 0.9; s.h = g * 0.8 + n * 0.15; s.ao = 0.45 + 0.55 * g;` },
    leaves: { tile: 1.6, bump: 4.0, src: `
      vec3 v = voro(uv, vec2(34.0)), v2 = voro(uv + 0.31, vec2(71.0)); float l = (1.0 - v.x) * (0.45 + 0.55 * (1.0 - v2.x)), n = fbm(uv, vec2(6.0), 4);
      s.alb = mix(vec3(0.006, 0.014, 0.005), mix(vec3(0.03, 0.065, 0.02), vec3(0.065, 0.085, 0.025), v.z), l * l) * (0.6 + 0.8 * n);
      s.r = 0.55 + 0.3 * v2.z; s.h = l; s.ao = 0.3 + 0.7 * l * l;` },
    leafcard: { tile: 1, bump: 1.5, src: `
      // a spray of small leaves (each about a twelfth of the card): four layers of them, the lower ones darker, dense in the
      // middle and thinning to separate leaves and twig ends round a ragged edge
      float cov = 0.0, shade = 0.0, idd = 0.0, rib = 0.0; vec2 pc = uv - 0.5; float th = atan(pc.y, pc.x), rr = length(pc);
      float edge = 0.33 + 0.13 * sin(th * 5.0 + 1.3) * sin(th * 3.0 + 0.4) + 0.05 * sin(th * 11.0 + 2.0);
      for (int k = 0; k < 7; k++) { float ta = float(k) * 0.93 + 0.35, tl = 0.3 + 0.12 * hash(vec2(float(k), 4.7)); vec2 dr = vec2(cos(ta), sin(ta)); float al = dot(pc, dr), ac = abs(dot(pc, vec2(-dr.y, dr.x)) - 0.12 * al * al);      // the twigs
        if (al > 0.0 && al < tl && ac < 0.0065 * (1.3 - al / tl)) { cov = 1.0; shade = 0.3; idd = 0.1; } }
      for (int l = 0; l < 4; l++) { float fl = float(l), per = 7.0 + fl * 1.0; vec2 p = uv * per + fl * vec2(0.37, 0.61), i = floor(p), c = mod(i, vec2(per)) + fl * 17.0;
        vec2 ctr = (i + 0.5 - fl * vec2(0.37, 0.61)) / per; float dc = length(ctr - 0.5), id = hash(c + 1.7);
        if (dc > edge + (id - 0.5) * 0.1 || hash(c + 8.3) < 0.1 + 0.3 * smoothstep(0.1, 0.4, dc)) continue;
        vec2 f = fract(p) - 0.5; float a = atan(ctr.y - 0.5, ctr.x - 0.5) + (hash(c + 5.1) - 0.5) * 2.6; vec2 o = (hash2(c + 3.1) - 0.5) * 0.34, d = f - o; d = vec2(d.x * cos(a) + d.y * sin(a), -d.x * sin(a) + d.y * cos(a));
        float u = d.x / 0.46, w = 0.25 * (1.0 - u * u) * (1.0 - 0.35 * u), lf = step(abs(u), 1.0) * step(abs(d.y), w);
        if (lf > 0.5) { cov = 1.0; float ab = abs(d.y) / max(w, 0.001); rib = smoothstep(0.0, 0.12, ab); shade = (0.5 + 0.17 * fl) * (0.72 + 0.28 * rib) * (0.86 + 0.14 * step(0.0, d.y)); idd = id; } }
      s.tint = cov; s.alb = mix(vec3(0.013, 0.029, 0.009), vec3(0.052, 0.078, 0.021), idd) * shade * (0.75 + 0.5 * fbm(uv, vec2(5.0), 3)); s.r = 0.8 + 0.1 * idd; s.h = cov * shade; s.ao = 0.55 + 0.45 * shade;` },
    twigcard: { tile: 1, bump: 0.6, src: `
      // the end of one bare branch along u, from the wood it grows on (u 0) to its tip (u 1), on v 0.5: a crooked stem and
      // side twigs turn about on each side, angled forward, each with finer ones of its own, all thinning to nothing. The
      // card is 0.7 as wide as it is long, so q puts back the same scale both ways
      vec2 q = vec2(uv.x, (uv.y - 0.5) * 0.7); q.y -= (0.02 * sin(q.x * 8.0) + 0.009 * sin(q.x * 21.0 + 1.0)) * smoothstep(0.0, 0.25, q.x); float cov = 0.0, rd = 0.0, fine = 0.0;
      { float w = mix(0.013, 0.003, sqrt(q.x)); cov = smoothstep(w, w * 0.5, abs(q.y)) * step(q.x, 0.97); rd = cov * (0.5 + 0.5 * q.y / w); }
      for (int k = 0; k < 13; k++) {
        float fk = float(k), h1 = hash(vec2(fk * 1.7, 5.1)), h2 = hash(vec2(fk, 2.3)), uk = 0.05 + fk * 0.069 + (h2 - 0.5) * 0.03, sd = mod(fk, 2.0) < 0.5 ? 1.0 : -1.0;
        float ang = 0.6 + 0.4 * h1, len = min((0.42 - 0.3 * uk) * (0.7 + 0.5 * h2), min(0.32 / sin(ang), (0.97 - uk) / cos(ang)));
        vec2 dir = vec2(cos(ang), sd * sin(ang)), d = q - vec2(uk, 0.0); float al = dot(d, dir), ac = dot(d, vec2(-dir.y, dir.x));
        if (al < -0.1 * len || al > 1.35 * len) continue;
        ac += sd * (0.22 * len * pow(max(al, 0.0) / len, 2.0) + 0.006 * sin(al * 34.0 + fk));      // it curves forward, and is not straight
        float tt = al / len, w = 0.0075 * (1.0 - 0.6 * clamp(tt, 0.0, 1.0)), a = smoothstep(w, w * 0.4, abs(ac)) * step(0.0, tt) * step(tt, 1.0); if (a > cov) { cov = a; rd = 0.5 + 0.5 * ac / w; fine = 0.5; }
        for (int m = 0; m < 5; m++) {
          float fm = float(m), h3 = hash(vec2(fk * 3.1 + fm, 7.7)), s2 = mod(fm + fk, 2.0) < 0.5 ? 1.0 : -1.0, b2 = 0.5 + 0.5 * h3, l2 = len * (0.42 - 0.05 * fm) * (0.7 + 0.6 * h3);
          vec2 d2 = vec2(al - len * (0.2 + 0.17 * fm + 0.05 * h3), ac), e2 = vec2(cos(b2), s2 * sin(b2)); float al2 = dot(d2, e2), ac2 = dot(d2, vec2(-e2.y, e2.x)) + s2 * 0.2 * al2 * al2 / l2, t2 = al2 / l2;
          float w2 = 0.0048 * (1.0 - 0.45 * clamp(t2, 0.0, 1.0)), a2 = smoothstep(w2, w2 * 0.35, abs(ac2)) * step(0.0, t2) * step(t2, 1.0); if (a2 > cov) { cov = a2; rd = 0.5 + 0.5 * ac2 / w2; fine = 1.0; }
        }
      }
      cov *= smoothstep(1.0, 0.98, uv.x) * smoothstep(0.0, 0.02, uv.y) * smoothstep(1.0, 0.98, uv.y);
      s.tint = cov; s.alb = mix(vec3(0.075, 0.062, 0.05), vec3(0.058, 0.043, 0.034), fine) * (0.7 + 0.6 * fbm(uv, vec2(24.0), 3)); s.r = 0.9; s.h = cov * rd; s.ao = 1.0;` },
    needlecard: { tile: 1, bump: 1.5, src: `
      // one spruce branch along u, from the trunk (u 0) to its tip (u 1), on v 0.5: a stem, bare near the trunk, and two
      // rows of shoots angled forward, turn about on each side, every one a bottle brush of needles, reaching out to a
      // ragged edge that is widest halfway along. The card is half as wide as it is long, so q puts back the same scale
      // both ways. The shoots overlap, so a branch still covers enough of its card to pass the alpha test seen small
      vec2 q = vec2(uv.x, (uv.y - 0.5) * 0.5); float cov = 0.0, sh = 0.0, idd = 0.5, tip = 0.0;
      { float w = 0.012 * (1.4 - q.x), a = step(0.02, q.x) * step(q.x, 0.97) * smoothstep(w, w * 0.5, abs(q.y)); if (a > 0.0) { cov = a; sh = 0.35; } }
      for (int k = 0; k < 30; k++) {
        float fk = float(k), lay = fk < 15.0 ? 0.0 : 1.0, kk = mod(fk, 15.0), hk = hash(vec2(fk * 1.7, 3.1)), h2 = hash(vec2(fk, 9.3));
        float uk = 0.12 + kk * 0.056 + lay * 0.028 + (h2 - 0.5) * 0.02, sd = mod(kk + lay, 2.0) < 0.5 ? 1.0 : -1.0;
        float env = 0.23 * pow(sin(3.1416 * pow(clamp((uk - 0.08) / 0.92, 0.0, 1.0), 0.75)), 0.6);
        float ang = 0.8 + 0.35 * hk, len = env / sin(ang) * (0.8 + 0.4 * h2) * (1.0 - 0.4 * lay);
        vec2 dir = vec2(cos(ang), sd * sin(ang)), d = q - vec2(uk, 0.0);
        float al = dot(d, dir), ac = dot(d, vec2(-dir.y, dir.x)), tt = al / max(len, 0.001);
        if (tt < -0.1 || tt > 1.05) continue;
        ac += sd * 0.25 * len * tt * tt;                 // each shoot curves forward towards its end
        float fz = pn(vec2(al * 120.0 + fk * 13.0, ac * 40.0), vec2(4096.0)), w = 0.048 * sqrt(max(0.0, 1.0 - max(tt, 0.0) * 0.92)) * (0.65 + 0.5 * fz);
        float a = smoothstep(w, w * 0.45, abs(ac));      // (its edge ragged with needles)
        if (a > 0.5) { sh = (0.5 + 0.5 * max(tt, 0.0)) * (0.75 + 0.25 * (1.0 - abs(ac) / max(w, 1e-4))); idd = hk; tip = max(tt, 0.0); }
        cov = max(cov, a);
      }
      cov *= smoothstep(0.0, 0.02, uv.x) * smoothstep(1.0, 0.98, uv.x) * smoothstep(0.0, 0.02, uv.y) * smoothstep(1.0, 0.98, uv.y);
      float inner = 0.45 + 0.55 * smoothstep(0.08, 0.6, q.x);      // the part of a branch near the trunk is inside the crown, in its shade
      s.tint = cov; s.alb = mix(mix(vec3(0.008, 0.02, 0.014), vec3(0.014, 0.03, 0.02), idd), vec3(0.026, 0.048, 0.026), tip * tip) * sh * inner * (0.8 + 0.4 * fbm(uv, vec2(5.0), 3));
      s.r = 0.85; s.h = cov * sh; s.ao = 0.5 + 0.5 * sh;` },
    chain: { tile: 2, bump: 0.5, src: `
      vec2 q = vec2(uv.x + uv.y, uv.x - uv.y) * 30.0 * 0.7071; vec2 f = abs(fract(q) - 0.5); float line = smoothstep(0.36, 0.42, max(f.x, f.y));
      float n = fbm(uv, vec2(8.0), 3); s.tint = line; s.alb = vec3(0.3, 0.29, 0.27) * (0.6 + 0.6 * n); s.alb = mix(s.alb, vec3(0.22, 0.1, 0.04), smoothstep(0.55, 0.75, n) * 0.7); s.m = 0.6; s.r = 0.6; s.h = line;` },
    grass: { tile: 4, bump: 2.0, src: `
      float n = fbm(uv, vec2(7.0), 5), b = ridge(uv, vec2(90.0, 60.0), 3), f = fbm(uv + 0.6, vec2(40.0), 3);
      s.alb = mix(vec3(0.016, 0.028, 0.01), vec3(0.05, 0.075, 0.025), b * 0.6 + f * 0.4) * (0.6 + 0.8 * n);
      s.alb = mix(s.alb, vec3(0.06, 0.045, 0.03), smoothstep(0.62, 0.8, fbm(uv + 0.2, vec2(5.0), 4)) * 0.7);
      s.r = 0.8; s.h = b * 0.6 + n * 0.3; s.ao = 0.6 + 0.4 * b;` },
    concrete: { tile: 3, bump: 1.2, src: `
      float n = fbm(uv, vec2(6.0), 5), f = fbm(uv, vec2(70.0), 3); vec3 v = voro(uv, vec2(60.0)); float pore = smoothstep(0.12, 0.05, v.x) * step(0.6, v.z);
      float form = smoothstep(0.0, 0.012, abs(fract(uv.y * 5.0) - 0.5) );
      s.alb = vec3(0.26, 0.255, 0.24) * (0.65 + 0.5 * n) * (0.9 + 0.2 * f) * (0.75 + 0.25 * form) * (1.0 - 0.5 * pore);
      s.alb *= 1.0 - 0.35 * smoothstep(0.5, 0.85, fbm(uv, vec2(14.0, 2.0), 4)); s.r = 0.85; s.h = 0.5 + f * 0.1 - pore * 0.3 - (1.0 - form) * 0.2; s.ao = 1.0 - 0.4 * pore;
      // spalled patches with the stones in it showing, rust running from the steel inside, cracks (December 2026)
      float sp = smoothstep(0.66, 0.7, fbm(uv + 0.45, vec2(8.0), 5)), cr = smoothstep(0.94, 0.99, ridge(uv + 0.31, vec2(6.0), 4));
      float rs = smoothstep(0.6, 0.9, fbm(uv + 0.2, vec2(20.0, 2.0), 4)) * smoothstep(0.55, 0.7, fbm(uv + 0.9, vec2(5.0), 3));
      // (fine gravel, 1.5-2 cm, set in cement: with bigger stones and more contrast it looked like camouflage paint)
      vec3 g = voro(uv + 0.07, vec2(170.0)); float st = smoothstep(0.03, 0.14, g.y - g.x) * step(0.3, g.z);
      s.alb = mix(s.alb, mix(vec3(0.15, 0.142, 0.128) * (0.7 + 0.6 * f), mix(vec3(0.115, 0.11, 0.104), vec3(0.215, 0.2, 0.178), fract(g.z * 7.3)), st * 0.85), sp);
      s.alb = mix(s.alb, vec3(0.16, 0.075, 0.03), rs * 0.55) * (1.0 - 0.65 * cr); s.h -= sp * (0.3 - 0.14 * st) + cr * 0.25; s.ao *= 1.0 - 0.3 * sp - 0.4 * cr;` },
    leather: { tile: 0.25, bump: 1.4, src: `
      vec3 v = voro(uv, vec2(46.0)); float n = fbm(uv, vec2(8.0), 4), cr = smoothstep(0.02, 0.1, v.y - v.x);
      s.tint = 1.0; s.alb = vec3(0.62) * (0.6 + 0.4 * cr) * (0.7 + 0.5 * n); s.r = 0.5 + 0.3 * n; s.h = cr * 0.5 + n * 0.3; s.ao = 0.7 + 0.3 * cr;` },
    /* the leather of your own gloves, a hand's breadth from your eye: a fine grain, long soft creases, and pale scuffs where
       the finish has rubbed off (until December 2026 they had the boots' pebbled leather, far too coarse this near) */
    glovehide: { tile: 0.25, bump: 0.75, src: `
      vec3 v = voro(uv, vec2(96.0)); float n = fbm(uv, vec2(5.0), 4), g = smoothstep(0.02, 0.16, v.y - v.x);
      float c1 = smoothstep(0.0, 0.055, abs(fbm(uv + 0.7, vec2(5.0, 8.0), 4) - 0.5)), c2 = smoothstep(0.0, 0.04, abs(fbm(uv + 0.21, vec2(15.0, 10.0), 3) - 0.5));
      float sc = smoothstep(0.55, 0.8, fbm(uv + 0.5, vec2(8.0), 4)) * (0.5 + 0.5 * g);
      s.tint = 1.0 - 0.035 * sc; s.alb = vec3(0.6) * (0.86 + 0.22 * n) * (0.88 + 0.12 * g) * (0.78 + 0.22 * c1) * (0.88 + 0.12 * c2) * (1.0 + 0.12 * sc);
      s.r = 0.5 + 0.12 * n + 0.14 * sc; s.h = 0.4 + 0.07 * g + 0.2 * c1 + 0.09 * c2; s.ao = 0.75 + 0.15 * c1 + 0.1 * c2;` },
    walnut: { tile: 0.6, bump: 0.6, src: `
      float w = fbm(uv, vec2(3.0, 2.0), 4), g = 0.5 + 0.5 * sin((uv.y * 30.0 + w * 14.0) * 6.2832 / 3.0), fine = pn(uv * vec2(8.0, 260.0), vec2(8.0, 260.0));
      s.alb = mix(vec3(0.06, 0.024, 0.012), vec3(0.17, 0.075, 0.032), g * 0.7 + fine * 0.3) * (0.8 + 0.4 * w); s.r = 0.36 + 0.2 * fine; s.h = 0.5 + fine * 0.15 + g * 0.05;` },
    skin: { tile: 0.3, bump: 0.8, src: `
      vec3 v = voro(uv, vec2(70.0)); float n = fbm(uv, vec2(6.0), 4);
      s.tint = 1.0; s.alb = vec3(0.78, 0.74, 0.72) * (0.85 + 0.25 * n) * (0.9 + 0.1 * smoothstep(0.0, 0.1, v.y - v.x)); s.r = 0.55 + 0.15 * n; s.h = 0.5 + 0.2 * smoothstep(0.0, 0.1, v.y - v.x);` },
    /* ---- December 2026: the worn, burnt world ---- */
    /* weathered board siding (huts, sheds): boards of uneven width, the old paint (the material's tint) mostly flaked off
       to grey wood, dark gaps, nail rows at the studs with rust bleeding under them, splits and knots */
    siding: { tile: 2, bump: 2.2, src: `
      float bx = uv.x * 9.0 + 0.3 * sin(uv.x * 6.2832 * 2.0), pl = floor(bx), fx = fract(bx), id = hash(vec2(mod(pl, 9.0), 3.0)), id2 = hash(vec2(mod(pl, 9.0), 7.7));      // (uneven widths that still tile)
      float g = fbm(vec2(uv.x, uv.y + id), vec2(70.0, 2.0), 5), fine = pn(vec2(uv.x * 300.0, uv.y * 6.0 + id * 9.0), vec2(300.0, 6.0));
      float gap = smoothstep(0.0, 0.07, min(fx, 1.0 - fx));
      float pm = fbm(uv + id * 0.37, vec2(12.0, 9.0), 5) + 0.12 * fine, paint = smoothstep(0.6, 0.64, pm) * step(0.3, id2), pe = smoothstep(0.56, 0.6, pm) - paint;
      vec3 wood = mix(vec3(0.13, 0.125, 0.115), vec3(0.27, 0.255, 0.23), g) * (0.68 + 0.5 * id);
      wood = mix(wood, vec3(0.17, 0.12, 0.08) * (0.7 + 0.6 * g), 0.4 * id2) * (0.78 + 0.35 * fine);
      float ny = fract(uv.y * 3.0), nail = smoothstep(0.05, 0.02, length(vec2(fx - 0.5, (ny - 0.5) * 0.35))) ;
      float rr = smoothstep(0.07, 0.0, abs(fx - 0.5)) * step(ny, 0.5) * smoothstep(0.1, 0.5, ny) * 0.6;      // rust run under each nail
      float split = smoothstep(0.012, 0.0, abs(fx - 0.2 - 0.6 * id2) - 0.003) * step(0.5, fbm(vec2(uv.x, uv.y + id), vec2(9.0, 4.0), 3));
      float knot = smoothstep(0.1, 0.0, length((fract(vec2(fx, uv.y * 3.0 + id * 5.0)) - 0.5) * vec2(1.0, 3.0)) - 0.05) * step(0.75, id);
      s.tint = paint; s.alb = mix(wood, vec3(0.62) * (0.82 + 0.22 * fine) * (0.85 + 0.2 * g), paint) * (1.0 - 0.55 * pe);
      s.alb = mix(s.alb, vec3(0.14, 0.055, 0.02), rr * (1.0 - paint) * 0.7) * (1.0 - 0.7 * split) * (1.0 - 0.6 * knot) * (0.3 + 0.7 * gap);
      s.alb = mix(s.alb, vec3(0.04, 0.035, 0.03), nail);
      s.h = gap * (0.55 + 0.2 * g + 0.12 * fine + 0.07 * paint) - split * 0.3 - knot * 0.15 - nail * 0.1; s.r = mix(0.9, 0.74, paint); s.ao = (0.3 + 0.7 * gap) * (1.0 - 0.4 * split);` },
    /* corrugated sheet: ridges about 7.7 cm apart, dents, rust over most of it, the paint (tint) left in patches */
    tin: { tile: 2, bump: 2.4, src: `
      float cor = sin(uv.x * 6.2832 * 26.0), n = fbm(uv, vec2(6.0), 5), f = fbm(uv + 0.3, vec2(40.0), 3), dent = fbm(uv + 0.71, vec2(3.0), 3);
      float rust = smoothstep(0.42, 0.7, n + 0.25 * (f - 0.5)), streak = smoothstep(0.5, 0.85, fbm(uv + 0.11, vec2(26.0, 2.0), 4));
      vec3 rc = mix(vec3(0.11, 0.045, 0.018), vec3(0.3, 0.13, 0.05), f) * (0.8 + 0.3 * streak);
      s.tint = 1.0 - rust; s.alb = mix(vec3(0.5) * (0.8 + 0.3 * f) * (1.0 - 0.3 * streak), rc, rust) * (0.82 + 0.18 * cor);
      s.h = 0.5 + 0.32 * cor + (dent - 0.5) * 0.45; s.m = 0.6 * (1.0 - rust); s.r = mix(0.5 + 0.2 * f, 0.93, rust); s.ao = 0.7 + 0.3 * (cor * 0.5 + 0.5);` },
    /* a burnt-out vehicle's metal: the paint burnt to black and grey ash, blistered, rust breaking through; scraps of the
       old paint (tint) left where the fire did not reach */
    wreck: { tile: 2, bump: 1.8, src: `
      float n = fbm(uv, vec2(5.0), 6), f = fbm(uv + 0.5, vec2(32.0), 4), b = fbm(uv + 0.21, vec2(12.0), 4);
      float rust = smoothstep(0.42, 0.68, n + 0.3 * (f - 0.5)), blister = smoothstep(0.6, 0.68, b) * (1.0 - rust), ashy = smoothstep(0.55, 0.8, b);
      float paint = smoothstep(0.7, 0.74, fbm(uv + 0.9, vec2(4.0), 4)) * (1.0 - rust);
      vec3 burnt = mix(vec3(0.03, 0.028, 0.026), vec3(0.15, 0.14, 0.13), ashy) * (0.7 + 0.6 * f);
      vec3 rc = mix(vec3(0.1, 0.04, 0.016), vec3(0.27, 0.11, 0.04), f);
      s.tint = paint; s.alb = mix(mix(burnt, rc, rust), vec3(0.5) * (0.8 + 0.3 * f), paint);
      s.h = 0.5 + 0.22 * rust * f + 0.25 * blister - 0.05 * ashy; s.r = mix(0.88, 0.96, rust); s.m = 0.2 * (1.0 - rust) * (1.0 - paint); s.ao = 0.75 + 0.25 * f;` },
    /* charred wood: black blocks split by the fire (alligator cracks), grey ash on them */
    char: { tile: 1, bump: 2.6, src: `
      vec3 v = voro(uv, vec2(9.0, 16.0)); float cr = smoothstep(0.02, 0.1, v.y - v.x), n = fbm(uv, vec2(6.0), 4), f = fbm(uv + 0.4, vec2(50.0), 3);
      s.alb = mix(vec3(0.006, 0.005, 0.0045), vec3(0.035, 0.032, 0.029) * (0.6 + 0.8 * v.z), cr) * (0.8 + 0.4 * f);
      s.alb = mix(s.alb, vec3(0.15, 0.145, 0.14) * (0.6 + 0.6 * f), smoothstep(0.62, 0.85, n) * 0.65 * cr);
      s.h = cr * (0.6 + 0.3 * v.z) + f * 0.1; s.r = 0.96; s.ao = 0.35 + 0.65 * cr;` },
    /* snow lying (second pass: it was smooth as a sheet): a wind crust broken into lumps and clods, small pits where it
       has dripped, and the grain of its crystals; the ground's snow reads it too (ground.js) */
    snow: { tile: 3, bump: 2.4, src: `
      float n = fbm(uv, vec2(4.0), 5), f = fbm(uv + 0.3, vec2(48.0), 3), w = fbm(uv + 0.6, vec2(9.0, 3.0), 4);
      vec3 v = voro(uv, vec2(26.0)), v2 = voro(uv + 0.37, vec2(70.0));
      float clod = smoothstep(0.42, 0.0, v.x) * step(0.8, v.z), pit = smoothstep(0.28, 0.0, v2.x) * step(0.72, v2.z);
      float grain = pn(uv * 420.0, vec2(420.0)) * 0.6 + pn(uv * 190.0 + 3.1, vec2(190.0)) * 0.4;
      s.h = n * 0.3 + w * 0.18 + f * 0.12 + clod * 0.3 + grain * 0.1 - pit * 0.18;
      s.tint = 1.0; s.alb = vec3(0.6, 0.63, 0.69) * (0.88 + 0.12 * n + 0.08 * (grain - 0.5) + 0.04 * clod) * (1.0 - 0.14 * pit);      // (it takes the preset's colour: heaped snow as grey as what lies on the ground)
      s.r = 0.7 + 0.2 * f - 0.25 * step(0.9, grain); s.ao = 0.85 + 0.15 * n - 0.25 * pit;` },
    /* painted boards peeling (shutters, doors): the paint (tint) chalky and faded, lifting in flakes at its edges, the
       grey weathered wood under it, dark gaps between the boards. The paint's own brightness is low: the vertex colour,
       a colour scaled to its brightness (MO.props), gives it its colour (see vtint) */
    peel: { tile: 1.5, bump: 1.6, src: `
      float pl = floor(uv.x * 9.0), fx = fract(uv.x * 9.0), id = hash(vec2(mod(pl, 9.0), 2.0));
      float g = fbm(vec2(uv.x, uv.y + id), vec2(60.0, 2.0), 5), fine = pn(vec2(uv.x * 240.0, uv.y * 5.0 + id * 9.0), vec2(240.0, 5.0));
      float gap = smoothstep(0.0, 0.08, min(fx, 1.0 - fx));
      vec3 wood = mix(vec3(0.11, 0.105, 0.095), vec3(0.22, 0.205, 0.18), g) * (0.75 + 0.4 * id) * (0.8 + 0.3 * fine);
      float pm = fbm(uv + id * 0.31, vec2(10.0, 7.0), 5) * 0.8 + fbm(uv, vec2(40.0, 24.0), 3) * 0.2;
      float paint = smoothstep(0.45, 0.48, pm), edge = smoothstep(0.4, 0.45, pm) - paint, chalk = fbm(uv + 0.5, vec2(5.0), 4);
      s.tint = paint; s.alb = mix(wood, vec3(0.085) * (0.75 + 0.45 * chalk) * (0.92 + 0.1 * fine), paint) * (1.0 - 0.45 * edge) * (0.35 + 0.65 * gap);
      s.h = gap * (0.55 + 0.15 * g + 0.08 * paint) + edge * 0.08; s.r = mix(0.92, 0.8, paint); s.ao = 0.4 + 0.6 * gap;` },
    /* broken brick and stone in a heap (rubble): lumps of brick, stone and mortar dust */
    rubble: { tile: 2, bump: 3.0, src: `
      vec3 v = voro(uv, vec2(18.0)), v2 = voro(uv + 0.37, vec2(41.0)); float e = smoothstep(0.02, 0.12, v.y - v.x), e2 = smoothstep(0.02, 0.1, v2.y - v2.x), n = fbm(uv, vec2(7.0), 4);
      vec3 brick = mix(vec3(0.17, 0.07, 0.04), vec3(0.24, 0.13, 0.08), v.z), stone = mix(vec3(0.14, 0.13, 0.115), vec3(0.27, 0.25, 0.22), v.z);
      s.alb = mix(vec3(0.09, 0.085, 0.075) * (0.6 + 0.6 * n), mix(stone, brick, step(0.55, v.z)) * (0.75 + 0.35 * v2.z), e * (0.6 + 0.4 * e2));
      s.h = e * (0.45 + 0.35 * v.z) + e2 * 0.15 + n * 0.1; s.r = 0.93; s.ao = 0.4 + 0.6 * e;` }
  };
  /* the top stones of a wall: one cut stone each, so no joints in it. Weathered limestone in the wall's own colours, with pits, lichen and a little moss */
  FAM.coping = { tile: 2, bump: 1.7, src: `
      float n = fbm(uv, vec2(5.0), 5), m = fbm(uv + 0.3, vec2(22.0), 4), f = fbm(uv, vec2(110.0), 3);
      vec3 v = voro(uv, vec2(46.0)); float pit = smoothstep(0.24 * v.z, 0.05, v.x + 0.25 * (f - 0.5)) * step(0.68, v.z);
      vec3 l = voro(uv + 0.03 * vec2(m - 0.5, f - 0.5), vec2(12.0)); float li = smoothstep(0.36, 0.27, l.x + 0.5 * (m - 0.5) + 0.2 * (f - 0.5)) * step(0.55, l.z);
      vec3 c = mix(vec3(0.27, 0.24, 0.195), vec3(0.155, 0.15, 0.138), smoothstep(0.32, 0.68, n)) * (0.55 + 0.6 * m + 0.4 * (f - 0.5));
      c = mix(c, step(0.8, l.z) > 0.5 ? vec3(0.29, 0.285, 0.235) : vec3(0.095, 0.096, 0.085), li * (0.3 + 0.35 * f));
      float moss = smoothstep(0.6, 0.72, fbm(uv + 0.6, vec2(7.0), 5) + 0.2 * (f - 0.5)); c = mix(c, vec3(0.085, 0.098, 0.05) * (0.7 + 0.6 * f), moss * 0.6);
      s.alb = c * 0.82 * (1.0 - 0.28 * pit); s.h = 0.5 + 0.34 * (m - 0.5) + 0.2 * (n - 0.5) + 0.14 * f - 0.3 * pit + 0.05 * moss; s.r = 0.86 + 0.1 * f; s.ao = 1.0 - 0.4 * pit;` };
  FAM.rubble_stone = { tile: 2, bump: 3.0, src: FAM.rubble.src.replace('step(0.55, v.z)', '0.0') };      // the same with no brick in it, for stone walls
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const fragFor = (src) => LIB + `
S surf(vec2 uv){ S s; s.alb = vec3(0.5); s.tint = 0.0; s.ao = 1.0; s.r = 0.8; s.m = 0.0; s.h = 0.5; ${src}
  return s; }
void main(){
  if (uMode > 1.5) {    // height -> normal
    float l = texture2D(tH, vUv - vec2(uPx, 0.0)).a, r = texture2D(tH, vUv + vec2(uPx, 0.0)).a, d = texture2D(tH, vUv - vec2(0.0, uPx)).a, u = texture2D(tH, vUv + vec2(0.0, uPx)).a;
    vec3 n = normalize(vec3((l - r) * uBump, (d - u) * uBump, 1.0)); gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); return; }
  S s = surf(vUv);
  if (uMode < 0.5) gl_FragColor = vec4(sqrt(clamp(s.alb, 0.0, 1.0)), sat(s.tint));
  else gl_FragColor = vec4(sat(s.ao), clamp(s.r, 0.04, 1.0), sat(s.m), sat(s.h));
}`;

  let quad, qscene, qcam; const baked = {};
  function bake(name) {
    if (baked[name]) return baked[name];
    const F = FAM[name], R = MO.R.renderer, size = MO.R.Q.tex >= 1024 && (F.px || F.tile >= 1.5) ? F.px || 1024 : (F.tile < 0.6 ? 256 : 512);      // (px: a small tile that is looked at from close by, the guns')
    if (!quad) { qscene = new THREE.Scene(); qcam = new THREE.Camera(); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qscene.add(quad); }
    const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fragFor(F.src), depthTest: false, depthWrite: false,
      uniforms: { uMode: { value: 0 }, uPx: { value: 1 / size }, uBump: { value: F.bump * size / 512 * 3.0 / Math.max(0.5, F.tile) * 0.5 }, tH: { value: null } } });
    const mk = (type, k) => { const t = new THREE.WebGLRenderTarget(size, size, { type: type, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
      t.texture.anisotropy = Math.min(MO.R.Q.aniso[k], R.capabilities.getMaxAnisotropy()); t.texture.repeat.set(1 / F.tile, 1 / F.tile); return t; };      // (how sharp it stays seen at a slant: the colour most, see the presets)
    const A = mk(THREE.UnsignedByteType, 0), O = mk(THREE.UnsignedByteType, 1), Nn = mk(THREE.UnsignedByteType, 1);
    // the relief is worked out from the height, which needs more than 8 bits: draw it once into a float target that is
    // thrown away after. What the game reads every frame (occlusion, roughness, metal, height) is fine at 8 bits and half the memory.
    const H = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    quad.material = mat; const prev = R.getRenderTarget();
    mat.uniforms.uMode.value = 0; R.setRenderTarget(A); R.render(qscene, qcam);
    mat.uniforms.uMode.value = 1; R.setRenderTarget(H); R.render(qscene, qcam); R.setRenderTarget(O); R.render(qscene, qcam);
    mat.uniforms.uMode.value = 2; mat.uniforms.tH.value = H.texture; R.setRenderTarget(Nn); R.render(qscene, qcam);
    R.setRenderTarget(prev); mat.dispose(); H.dispose();
    return (baked[name] = { map: A.texture, orm: O.texture, normal: Nn.texture });
  }

  // ---- the lines added to MeshStandardMaterial
  const FPARS = `
varying vec3 vWP; varying float vFig; varying vec3 vOP; varying float vGun; varying float vDry; uniform vec3 uFig; uniform float uWet; uniform float uWetK; uniform float uMacro;
uniform float uDust, uSnow, uGrime, uFade, uSpecK, uDustK, uSnowK, uGrimeK, uSpecM, uShine; uniform vec3 uDustC, uSnowC; uniform vec4 uScorch[8]; uniform int uScN;
uniform sampler2D tWear; uniform float uWallT, uLite;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float vh2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(vh2(i), vh2(i + vec2(1.0, 0.0)), f.x), mix(vh2(i + vec2(0.0, 1.0)), vh2(i + vec2(1.0, 1.0)), f.x), f.y); }
/* a bump from a height (metres) worked out per pixel, from how it changes across the screen (as three's bump map does) */
vec3 wBump(vec3 n, float h){ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float hx = dFdx(h), hy = dFdy(h);
  vec3 r1 = cross(py, n), r2 = cross(n, px); float det = dot(px, r1); if (!(abs(det) > 0.0)) return n; return normalize(abs(det) * n - sign(det) * (hx * r1 + hy * r2)); }
`;
  /* the vertex side: where the point is (vWP; vOP in the object's own space, so a pattern sticks to a thing that moves),
     whether this is a figure (skinned) or the gun's own camera (its near plane is 0.01 m, the world's 0.08), and whether
     the point is under a roof (one of MO.props.dry, from the floor to its ceiling: no rain, no snow there) */
  const VPARS = `varying vec3 vWP; varying float vFig; varying vec3 vOP; varying float vGun; varying float vDry; uniform vec4 uDryB[16]; uniform float uDryY[16]; uniform int uDryN; uniform float uWet; uniform float uSnow;`;
  const VMAIN = `
 vec4 wp4 = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
 wp4 = instanceMatrix * wp4;
#endif
 vWP = (modelMatrix * wp4).xyz; vOP = transformed;
 vFig = 0.0;
#ifdef USE_SKINNING
 vFig = 1.0;
#endif
 vGun = projectionMatrix[3][2] > -0.05 ? 1.0 : 0.0;
 vDry = 0.0;
 if (uWet + uSnow > 0.001) for (int i = 0; i < 16; i++) { if (i >= uDryN) break; vec4 b = uDryB[i]; if (vWP.x > b.x && vWP.x < b.z && vWP.z > b.y && vWP.z < b.w && vWP.y < uDryY[i]) { vDry = 1.0; break; } }
`;
  /* The weathering layer, after three's colour, roughness, metal and normal maps, for world materials only. In order:
     sun fading, grime rising from the ground (to 1 to 2 m) and dirty runs down the walls; soot round the burnt places in
     uScorch (taller above than below, the edge feathered); dust on what faces up and kicked up along the foot of walls,
     never on wet ground (rain turns it to mud); snow on what faces up and banked against the foot of walls, none under a
     roof or near a fire; then the rain. Dust and soot kill the shine and flatten the relief; snow flattens it too. */
  const PLASTER = 'mix(mix(vec3(1.0, 0.92, 0.78), vec3(0.93, 0.8, 0.64), fract(sd * 1.31)), mix(vec3(0.78, 0.8, 0.78), vec3(1.0, 0.82, 0.74), fract(sd * 2.71)), step(0.55, fract(sd * 0.73)))', STONE = 'mix(vec3(1.0, 0.95, 0.86), vec3(0.86, 0.9, 0.95), fract(sd * 1.73)) * (0.85 + 0.25 * fract(sd * 3.31))';      // each building's own wash of colour, and its own shade of stone
  const WEATHER = `
  { vec3 wN = inverseTransformDirection(normal, viewMatrix), gN = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
    float wk = (1.0 - vGun) * (1.0 - vFig), up = smoothstep(-0.1, 0.75, wN.y), streak = vn3(vec3(vWP.x * 3.0, vWP.y * 0.35, vWP.z * 3.0));
    if (wk > 0.5) {
      float n1 = vn3(vOP * 0.83 + 3.1), n2 = vn3(vOP * 3.3 + 17.0), hh = vWP.y, top = smoothstep(0.3, 0.9, gN.y), side = 1.0 - smoothstep(0.35, 0.75, abs(gN.y));
      float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum) * vec3(1.06, 1.0, 0.88), uFade * (0.55 + 0.45 * n1));
      float gr = uGrime * uGrimeK * (1.0 - smoothstep(0.05, 0.9 + 1.2 * n1, hh)) * (0.6 + 0.4 * streak) * (1.0 - 0.6 * top);      // (in vertical runs, not blotches)
      float run = uGrime * uGrimeK * side * smoothstep(0.52, 0.82, streak) * (0.4 + 0.6 * n1);
      diffuseColor.rgb *= (1.0 - 0.55 * gr) * (1.0 - 0.45 * run);
      roughnessFactor = mix(roughnessFactor, 0.95, 0.5 * gr + 0.3 * run);
      // ---- the buildings (December 2026, second pass: walls looked new everywhere but the huts). How worn each one is comes
      // from the wear map (MO.wear: r how worn, g how burnt, b the top of its walls, a its seed), so no two look alike:
      // plaster washed a colour of its own and fallen away to the brick, bullet pocks in bursts, damp rising to a ragged tide
      // line, mud splashed up the foot, water stains hanging from the eaves and dirt under them, big stains, moss on stone low
      // down and on the north faces, lichen on roofs, and on a burnt one soot in tongues up the walls, heaviest high up.
      // uWallT says what the material is to a building: 1 plaster, 2 stone, 3 wood, 4 concrete, 5 a roof (0: none of it)
      // uLite (December 2026): the walls' wear left to its colours and an even grime, for the puddles' mirror, where it is too
      // small and blurred to read, and for a computer that can't keep up (render.js: R.watch)
      if (uWallT > 0.5) { vec4 wr = texture2D(tWear, vWP.xz / 200.0 + 0.5);
        if (wr.a > 0.002 && uLite > 0.5) { float sd = wr.a * 61.7;
          if (uWallT < 1.5) diffuseColor.rgb *= ${PLASTER}; else if (uWallT < 2.5) diffuseColor.rgb *= ${STONE};
          diffuseColor.rgb *= 1.0 - 0.3 * wr.r; if (uWallT < 4.5) wSoot = max(wSoot, wr.g * 0.6 * side); }
        else if (wr.a > 0.002) {
          float wear = wr.r, sd = wr.a * 61.7, wtop = wr.b * 25.5, sv = side * step(uWallT, 4.5), dist = length(vViewPosition), y = hh;
          vec2 hz = normalize(gN.xz + vec2(1e-5, 0.0)); float u = dot(vWP.xz, vec2(-hz.y, hz.x));      // (along the wall)
          if (uWallT < 1.5) { vec3 pt = ${PLASTER};
            diffuseColor.rgb *= pt;
            float pl = vn2(vec2(u * 0.55, y * 0.75) + sd * 7.0) * 0.6 + vn2(vec2(u * 2.0, y * 2.5) + sd * 3.0) * 0.28 + vn2(vec2(u * 7.0, y * 7.0)) * 0.12;
            float thr = 0.79 - 0.15 * wear - 0.07 * (1.0 - smoothstep(0.2, 1.5, y)), lost = smoothstep(thr, thr + 0.012, pl) * sv, lip = (smoothstep(thr - 0.03, thr, pl) - lost) * sv;
            vec2 bq = vec2(u / 0.24, y / 0.08); bq.x += 0.5 * mod(floor(bq.y), 2.0); vec2 bf = fract(bq); float bid = vh2(floor(bq) + sd);
            float mort = smoothstep(0.04, 0.14, min(min(bf.x, 1.0 - bf.x) * 3.0, min(bf.y, 1.0 - bf.y)));
            vec3 brick = mix(vec3(0.12, 0.062, 0.045), vec3(0.2, 0.105, 0.07), bid) * (0.7 + 0.45 * vn2(bq * vec2(2.0, 1.0)));
            diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.45 * lip), mix(vec3(0.1, 0.092, 0.08), brick, mort), lost);
            wH -= lost * (0.012 + 0.006 * (1.0 - mort)); roughnessFactor = mix(roughnessFactor, 0.95, lost); }
          else if (uWallT < 2.5) diffuseColor.rgb *= ${STONE};      // (stone: warmer or greyer, lighter or darker)
          if (dist < 30.0) { float cl = smoothstep(0.48, 0.7, vn2(vec2(u * 0.42, y * 0.6) + sd * 11.0)) * smoothstep(0.2, 0.7, y) * (1.0 - smoothstep(2.6, 4.2, y));
            vec2 cp = vec2(u, y) / 0.22, ci = floor(cp), cf = fract(cp); float hs = vh2(ci + sd * 3.1);
            if (hs < (0.05 + 0.8 * cl) * wear * 0.75 * sv) { vec2 o = vec2(vh2(ci + 7.3), vh2(ci + 1.9)) * 0.5 + 0.25, dd = (cf - o) * 0.22; float r = length(dd), rad = 0.009 + 0.017 * vh2(ci + 4.4);
              float an = atan(dd.y, dd.x), jag = 1.0 + 0.3 * sin(an * 5.0 + hs * 40.0) * sin(an * 3.0 + 1.0), fd = 1.0 - smoothstep(16.0, 30.0, dist);
              float hole = 1.0 - smoothstep(rad * 0.5, rad, r), chip = 1.0 - smoothstep(rad * 1.1, rad * 2.5 * jag, r);
              diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.3 + 0.025, vec3(0.015), hole), max(chip * 0.75, hole) * fd);
              wH -= (chip * 0.004 + hole * 0.012) * fd; } }
          float tide = 0.45 + 1.15 * wear + 0.4 * (vn2(vec2(u * 0.7, sd)) - 0.5) + 0.14 * (vn2(vec2(u * 3.1, sd * 2.0)) - 0.5);
          float dmp = (1.0 - smoothstep(tide - 0.35, tide + 0.04, y)) * sv, tl = exp(-pow((y - tide) / 0.05, 2.0)) * sv * wear, spl = (1.0 - smoothstep(0.04, 0.28 + 0.2 * n2, y)) * sv;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.52, 0.55, 0.5), dmp * (0.4 + 0.6 * wear)) * (1.0 - 0.3 * tl);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.042, 0.03), spl * (0.35 + 0.45 * wear));
          float tb = wtop - y, eav = step(0.0, tb) * step(0.5, wtop);
          float st = smoothstep(0.45, 0.8, vn2(vec2(u * 4.5 + sd * 5.0, y * 0.2)) * 0.75 + vn2(vec2(u * 13.0, y * 0.5)) * 0.25) * exp(-max(tb, 0.0) / (1.2 + 3.6 * wear * vn2(vec2(u * 1.1, sd * 3.0)))) * eav;
          diffuseColor.rgb *= 1.0 - (0.65 * st + 0.5 * exp(-max(tb, 0.0) / 0.35) * eav) * sv * (0.35 + 0.65 * wear);
          // stains in two sizes, and the whole face darker toward its foot: grime, not a clean wash
          float bl = clamp(smoothstep(0.45, 0.8, vn2(vec2(u * 0.28, y * 0.4) + sd * 2.3)) + 0.6 * smoothstep(0.55, 0.85, vn2(vec2(u * 1.1, y * 0.9) + sd * 4.7)), 0.0, 1.0) * wear;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.52, 0.47, 0.41), bl * (sv + (1.0 - sv) * 0.5)) * (1.0 - 0.18 * wear * sv * (1.0 - smoothstep(0.3, 2.8, y)));
          float north = 1.0 - smoothstep(-0.9, -0.3, gN.z), roofK = step(4.5, uWallT) * top;
          float mz = smoothstep(0.56, 0.8, vn2(vec2(u * 1.3, y * 1.6) + sd * 9.0) * 0.7 + vn2(vWP.xz * 3.1 + y) * 0.3) * wear * (step(1.5, uWallT) * step(uWallT, 2.5) * sv * (dmp * 0.9 + north * 0.6) + roofK * 0.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.04, 0.055, 0.025), vec3(0.11, 0.1, 0.04), roofK) * (0.7 + 0.6 * n2), min(1.0, mz));
          roughnessFactor = mix(roughnessFactor, 1.0, 0.5 * dmp + 0.6 * mz);
          if (wr.g > 0.01) { float lk = vn2(vec2(u * 1.4 + sd, y * 0.32)) * 0.65 + vn2(vec2(u * 4.0, y * 1.1)) * 0.35 + 0.35 * smoothstep(1.0, 5.0, y) - 0.12;
            wSoot = max(wSoot, wr.g * smoothstep(0.25, 0.6, lk) * (0.78 + 0.22 * step(2.5, uWallT) * step(uWallT, 3.5))); } }
        normal = wBump(normal, wH); }
      for (int i = 0; i < 8; i++) { if (i >= uScN) break; vec3 d = vWP - uScorch[i].xyz; d.y *= d.y > 0.0 ? 0.45 : 1.6;
        wSoot = max(wSoot, 1.0 - smoothstep(0.25, 1.0, length(d) / uScorch[i].w + (n2 - 0.5) * 0.55 + (streak - 0.5) * 0.4)); }
      diffuseColor.rgb *= 1.0 - 0.92 * wSoot;
      float dm = top * (0.45 + 0.75 * n1) + (1.0 - top) * (1.0 - smoothstep(0.0, 0.6 + 0.9 * n1, hh)) * 0.6;
      wDust = uDust * uDustK * clamp(dm * (0.55 + 0.75 * mix(streak, n2, top)) - 0.2, 0.0, 1.0) * (1.0 - 0.85 * uWet * uWetK * (1.0 - vDry)) * (1.0 - wSoot);
      diffuseColor.rgb = mix(diffuseColor.rgb, uDustC * (0.7 + 0.6 * n2), min(1.0, wDust * 0.9));
      if (uSnow > 0.0) { float drift = (1.0 - smoothstep(0.0, 0.2 + 0.7 * n1, hh)) * (1.0 - top);
        float sm = max(smoothstep(0.15, 0.65, gN.y + (n2 - 0.5) * 0.4), drift) * (0.7 + 0.6 * n1);
        wSnow = smoothstep(0.32, 0.62, sm * uSnow * uSnowK * (1.0 - vDry) * (1.0 - wSoot));
        float sg = vn3(vWP * 23.0) * 0.6 + vn3(vWP * 61.0) * 0.4;      // (its grain and lumps: second pass, it was a smooth white skin)
        diffuseColor.rgb = mix(diffuseColor.rgb, uSnowC * (0.8 + 0.22 * n2 + 0.14 * (sg - 0.5)), wSnow); wH = wSnow * (sg * 0.006 + n2 * 0.01); }
      roughnessFactor = mix(mix(roughnessFactor, 1.0, max(wDust, wSoot)), 0.78 + 0.16 * n2, wSnow);
      metalnessFactor *= 1.0 - max(max(wDust, wSnow), wSoot);
      normal = normalize(mix(normal, nonPerturbedNormal, max(wDust * 0.6, wSnow * 0.6)));
      if (uSnow > 0.0) normal = wBump(normal, wH);
    }
    // rain (December 2026: a gloss, not a mirror; it was roughness down to 0.07 on every map, dawn and dusk included)
    wWet = uWet * uWetK * (1.0 - vDry) * (1.0 - wSnow) * mix(0.4 * smoothstep(0.3, 0.75, streak) + 0.18, 1.0, up);
    diffuseColor.rgb *= mix(1.0, 0.62, wWet); roughnessFactor = mix(roughnessFactor, max(0.2, roughnessFactor * 0.5), wWet); }
`;
  /* ?noweather (for timing the layer against what it replaced): only the rain, worked out as before December 2026 */
  let NOW = MO.params.has('noweather'); const PATCHED = [], RAIN_ONLY = `
  { vec3 wN = inverseTransformDirection(normal, viewMatrix); float up = smoothstep(-0.1, 0.75, wN.y), streak = vn3(vec3(vWP.x * 3.0, vWP.y * 0.35, vWP.z * 3.0));
    wWet = uWet * uWetK * (1.0 - vDry) * mix(0.4 * smoothstep(0.3, 0.75, streak) + 0.18, 1.0, up);
    diffuseColor.rgb *= mix(1.0, 0.62, wWet); roughnessFactor = mix(roughnessFactor, max(0.2, roughnessFactor * 0.5), wWet); }
`;
  /* Two savings that leave the picture exactly as it was. (1) A material's roughness, metalness and occlusion are one
     texture (see MO.mat), and three reads it once for each: read it once. (2) A lamp, a muzzle flash or a blast lights
     only what is inside its reach, but three works out its shine for every pixel on screen: skip that for every pixel it
     does not reach, and for a lamp of the pool that is off. Each falls back to three's own lines if they ever change. */
  const AO0 = THREE.ShaderChunk.aomap_fragment, AO1 = AO0.replace('texture2D( aoMap, vAoMapUv ).r', 'texelRoughness.r');
  const LB0 = THREE.ShaderChunk.lights_fragment_begin, LB1 = LB0.replace(/(getPointLightInfo\([^;]*\);[\s\S]*?)(RE_Direct\([^;]*\);)/, '$1if ( directLight.visible ) { $2 }');
  const oneRead = (m) => !!m.roughnessMap && m.aoMap === m.roughnessMap && m.metalnessMap === m.roughnessMap && AO1 !== AO0;
  /* o: wet (how much rain wets it), macro (world-space variation), dust, snow, grime (how much of each it takes, 1 unless
     given), spec (0: keeps all its reflection, as glass does; 1: the mood's uSpecK applies), shine (the share it keeps of the highlight a light makes on it), and the hooks: vpars, vbegin,
     vmain, fpars, fmap (after the colour), fnormal (after the normal and the weathering), femit (the emissive light), fend
     (after the lighting); key names the shader variant; own and card as below */
  MO.patchStd = (m, o) => {
    o = o || {}; const S = MO.shared, k1 = (v) => ({ value: v === undefined ? 1 : v });
    m.userData.u = { uWet: S.uWet, uFig: S.uFig, uFar: S.uFar, uWetK: k1(o.wet), uMacro: { value: o.macro === undefined ? 0.5 : o.macro },
      uDust: S.uDust, uSnow: S.uSnow, uGrime: S.uGrime, uFade: S.uFade, uSpecK: S.uSpecK, uDustC: S.uDustC, uSnowC: S.uSnowC, uScorch: S.uScorch, uScN: S.uScN,
      uDryB: S.uDryB, uDryY: S.uDryY, uDryN: S.uDryN, uDustK: k1(o.dust), uSnowK: k1(o.snow), uGrimeK: k1(o.grime), uSpecM: k1(o.spec), uShine: k1(o.shine), tWear: S.tWear, uLite: S.uLite, uWallT: { value: o.wall || 0 } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, m.userData.u, o.uniforms || {});
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VPARS + (o.vpars || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vbegin || ''))
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + VMAIN + (o.vmain || ''));
      let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FPARS + (o.fpars || ''))
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float wWet = 0.0, wDust = 0.0, wSnow = 0.0, wSoot = 0.0, wH = 0.0, gTint = 1.0;');      // (what the weathering found, for the lighting after it; wH a height for the walls' bump; gTint the map's tint mask)
      // vtint: the vertex colour tints only what the map lets the material's colour tint (painted wood: the paint takes
      // the colour, the bare wood under it only its brightness), so one material draws shutters and doors of every colour
      // a wall or roof with a corner exactly level with your eye (in the plane the camera looks out from) has no slope to read there and no
      // sound painted colour: wBump answered with nothing at all, or the colour came out thousands of times too bright, and the glow then spread
      // that over a third of the picture while the roof went black (until December 2026). so: no slope, no bump; and the paint stays within reach
      const vc = o.vtint ? 'mix(vec3(dot(vCol, vec3(0.3333))), vCol, gTint * 0.75)' : 'vCol';
      f = f.replace('#include <color_fragment>', '#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )\n  vec3 vCol = clamp(vColor.rgb, 0.0, 4.0); diffuseColor.rgb *= ' + vc + ';' + (o.vtint ? '' : ' diffuseColor.a *= vColor.a;') + '\n#endif\n  /* painted */');      // (painted: Warzone's daylight puts its own colour after this line, mp.js)
      // own: the material works out its colour, roughness and normal itself from its own reads of the maps (the ground), so
      // three's reads of the same three maps, and the frame it builds for a normal map, would only be thrown away: leave them out
      if (o.own) f = f.replace('#include <map_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;\n vec3 normal = normalize( vNormal );\n vec3 nonPerturbedNormal = normal;').replace('#include <normal_fragment_maps>', o.fnormal || '');
      // card: a leaf card's normal is set to point out of the crown or hedge it sits on (it is a scrap of that surface), so
      // its back is lit the same as its front. three turns a double-sided material's normal round on the back, which lit
      // the back of every card turned away from you as if it faced the other way: on the dark side of a tree, half its
      // cards caught the moon and flashed white like confetti (until December 2026)
      if (o.card) f = f.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
      f = f.replace('#include <map_fragment>', `
#ifdef USE_MAP
  vec4 tx = texture2D(map, vMapUv); vec3 alb = tx.rgb * tx.rgb; gTint = tx.a;
  float mac = vn3(vWP * 0.31) * 0.6 + vn3(vWP * 1.37) * 0.4; alb *= 1.0 + uMacro * (mac - 0.5);
  ${o.alpha ? 'diffuseColor = vec4(alb, tx.a);' : 'diffuseColor.rgb = alb * mix(vec3(1.0), diffuse, tx.a);'}
#endif
` + (o.fmap || ''));
      f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (NOW ? RAIN_ONLY : WEATHER) + (o.fnormal || ''));
      if (o.femit) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.femit);
      // Figures (the only skinned meshes) get a thin rim of the mood's light on the edges turned away from you, more on what
      // faces the sky: at night a soldier is otherwise a black shape against a black hedge, and he is what you must see first.
      // The rim is the colour of what he wears lit by that light (not the light's own colour added on top, which made soldiers
      // glow pale blue like ghosts until December 2026), and only on the edge.
      // Before that, the world's reflections: the mood's uSpecK of the sky it reflects (less on a dry night than three's
      // full amount; wet surfaces keep it all), and much less where dust or soot lies.
      f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { float sk = mix(mix(1.0, uSpecK, (1.0 - vGun) * (1.0 - vFig) * uSpecM), 1.0, wWet) * (1.0 - 0.75 * max(wDust, wSoot));
    reflectedLight.indirectSpecular *= sk; reflectedLight.directSpecular *= mix(1.0, sk, 0.6) * uShine; }
  if (vFig > 0.5) { float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); vec3 wNf = inverseTransformDirection(normal, viewMatrix);
    vec3 cloth = mix(vec3(dot(diffuseColor.rgb, vec3(0.333))), diffuseColor.rgb, 0.8) * 3.2;
    reflectedLight.directDiffuse += uFig * cloth * (1.5 * rimF * (0.4 + 0.6 * saturate(wNf.y * 0.6 + 0.5)) + 0.12); }      // (and a little all over, so he is never quite as black as what is behind him)
` + (o.fend || ''));
      // On Low a man far off is a few dark pixels, so from 10 m out, in full at 24, he catches more of that light, as if the
      // moon stood over your left shoulder, and less of all the rest: helmet, one shoulder and an arm bright, the other side
      // of him dark, so he shows against a black hedge and a pale wall alike (sky.js: far). Only Low's shader has it.
      if (MO.R.Q.name === 'low') f = f.replace('+ 0.12); }', `+ 0.12);
    float farK = smoothstep(10.0, 24.0, length(vViewPosition)); reflectedLight.directDiffuse *= 1.0 - 0.6 * farK * min(uFar, 1.0); reflectedLight.indirectDiffuse *= 1.0 - 0.6 * farK * min(uFar, 1.0);
    reflectedLight.directDiffuse += uFar * farK * uFig * mix(vec3(dot(cloth, vec3(0.333))), cloth, 0.5) * pow(saturate(dot(normal, vec3(-0.53, 0.72, 0.45))), 1.8); }`).replace('uniform vec3 uFig;', 'uniform vec3 uFig; uniform float uFar;');
      if (oneRead(m)) f = f.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * texelRoughness.b;').replace('#include <aomap_fragment>', AO1);
      if (LB1 !== LB0) f = f.replace('#include <lights_fragment_begin>', LB1);
      sh.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'mo-' + (o.key || 'std') + (oneRead(m) ? '1' : '') + (NOW ? '-now' : ''); PATCHED.push(m);
    return m;
  };

  /* presets: name -> family, tint colour (sRGB hex, for families with a tint mask), roughness and metalness
     multipliers, how much rain wets it, and env: how much of the sky it reflects (1 unless given). Leaves are matte:
     a crown or a bush is thousands of leaves at every angle, so it has no one shine (until December 2026 the leaf
     masses caught the moon like wet balloons, and the woods' bushes looked like boulders). So is grass: a hedge's bank
     reflected so much sky that at night it read as a pale grey pipe along the foot of the hedge. dust, snow, grime and
     spec: how much of the weathering layer it takes (1 unless given; see patchStd). shine: leaves keep a fifth of a light's highlight, as the grass
     does (level.js): with the moon behind a tree every leaf caught it edge on, as wet glass would, and the crown was paler than the sky behind it (until 25 December 2026) */
  const PRE = {
    /* grass takes little dust (December 2026, second pass): the dust kicked up along the foot of walls lay on the sides of
       the hedges' earth banks too, and on a dry night read as a pale smeared band along the foot of every hedge */
    cobble: { f: 'cobble', wet: 1 }, mud: { f: 'mud', wet: 1 }, grass: { f: 'grass', wet: 0.12, r: 1.3, env: 0.4, grime: 0.4, dust: 0.12 },
    /* wall: what the material is to a building, for the wear (see the weathering layer): 1 plaster, 2 stone, 3 wood, 4
       concrete, 5 a roof */
    stone: { f: 'stone', wet: 0.8, wall: 2 }, coping: { f: 'coping', wet: 0.8 }, plaster: { f: 'plaster', wet: 0.7, wall: 1 }, plaster_in: { f: 'plaster_in', wet: 0, grime: 0.35, dust: 0.3, snow: 0 }, concrete: { f: 'concrete', wet: 0.9, wall: 4 }, concrete_in: { f: 'concrete', wet: 0.15, wall: 4 },
    planks: { f: 'planks', wet: 0.8, wall: 3 }, planks_dark: { f: 'planks', wet: 0.8, c: 0xe2cbb3, wall: 3 }, slate: { f: 'slate', wet: 1, wall: 5 },
    /* painted wood (shutters, doors): one material for every colour, the paint's colour in the vertex colour (vtint: see
       patchStd; MO.props passes it as a colour of the paint's own brightness), faded and peeling to grey wood */
    shutter: { f: 'peel', wet: 0.7, wall: 3, vtint: true },
    /* paint_field is the enemy's trucks and flak guns, a dark field grey. They were paint_grey until December 2026, which the
       blue moon turned a pale toy blue; paint_grey is still the soldiers' kit, the mast, lockers, bollards and searchlight */
    paint_olive: { f: 'paint', c: 0x4a5230, wet: 1 }, paint_grey: { f: 'paint', c: 0x5a6068, wet: 1 }, paint_dark: { f: 'paint', c: 0x2a2d2c, wet: 1 },
    paint_field: { f: 'paint', c: 0x4a4d42, wet: 1 },
    /* the enemy tank's armour: dark yellow under its sprayed bands, and matte, so its big flat plates don't mirror a bright dawn
       sky and read as pale cream (December 2026) */
    paint_armour: { f: 'armour', c: 0x7d7048, wet: 1, r: 1.2, env: 0.5 },
    wagon_red: { f: 'boards', c: 0x633a2d, wet: 0.8 }, loco_black: { f: 'soot', c: 0x2a2c2c, wet: 0.7 }, tank_grey: { f: 'soot', c: 0x45483f, wet: 0.7 }, charred: { f: 'soot', c: 0x1c1b1a, wet: 0.3, r: 1.5 }, coal: { f: 'coal', wet: 0.7, dust: 0.12 },      // the rail yard's goods wagons, engine and coal
    paint_red: { f: 'paint', c: 0x6a2a20, wet: 1 }, paint_tan: { f: 'paint', c: 0x8a7a55, wet: 1 }, paint_blue: { f: 'paint', c: 0x3c4a58, wet: 1 },
    steel: { f: 'steel', c: 0x55585c, wet: 0.6 }, steel_dark: { f: 'steel', c: 0x1c1d1f, wet: 0.5 }, steel_blue: { f: 'steel', c: 0x14171c, wet: 0.5, r: 0.8 },
    brass: { f: 'steel', c: 0xc09a45, wet: 0.2, r: 0.7, grime: 0.3 }, rubber: { f: 'leather', c: 0x101010, wet: 0.6, r: 1.4 }, paper: { f: 'leather', c: 0xcfc3a2, wet: 0.2, r: 1.5, flat: 0.22 },
    canvas: { f: 'cloth', c: 0x5a573c, wet: 0.5 }, canvas_dark: { f: 'cloth', c: 0x32331f, wet: 0.5 }, silk: { f: 'cloth', c: 0xb9b59c, wet: 0.3, side: 2, grime: 0, dust: 0.3 },
    wool_grey: { f: 'cloth', c: 0x575c4c, wet: 0.35 }, wool_olive: { f: 'cloth', c: 0x4b4a30, wet: 0.35 }, wool_khaki: { f: 'cloth', c: 0x6e6650, wet: 0.35 },
    burlap: { f: 'burlap', wet: 0.6 }, bark: { f: 'bark', wet: 0.6, grime: 0.6 }, leaves: { f: 'leaves', shine: 0.2, wet: 0.2, r: 1.6, env: 0.5, grime: 0, dust: 0.5 }, hedge: { f: 'leaves', shine: 0.2, wet: 0.2, r: 1.6, env: 0.5, grime: 0, dust: 0.5 },
    chain: { f: 'chain', wet: 0.3, alpha: true, side: 2, noCast: true, grime: 0.3, dust: 0.3, snow: 0.3 }, leafcard: { f: 'leafcard', shine: 0.2, wet: 0.0, alpha: true, side: 2, noCast: true, r: 1.0, card: true, grime: 0, dust: 0.3, snow: 0.8 },
    twigcard: { f: 'twigcard', shine: 0.2, wet: 0.0, alpha: true, cut: 0.16, side: 2, noCast: true, r: 1.0, card: true, whole: true, grime: 0, dust: 0.2 },      // (cut low: thin twigs still pass the alpha test seen small)
    needlecard: { f: 'needlecard', shine: 0.2, wet: 0.0, alpha: true, side: 2, noCast: true, r: 1.0, card: true, whole: true, grime: 0, dust: 0.2 },
    leather: { f: 'leather', c: 0x4a3018, wet: 0.5 }, leather_dark: { f: 'leather', c: 0x1c1410, wet: 0.5 }, glove: { f: 'glovehide', c: 0x6b4a28, wet: 0.4 },
    walnut: { f: 'walnut', wet: 0.3 }, skin: { f: 'skin', c: 0xc98c6a, wet: 0.15 }, skin_pale: { f: 'skin', c: 0xd7a084, wet: 0.15 },
    /* December 2026: weathered siding (huts, sheds) with what is left of its paint; corrugated tin; burnt-out vehicles;
       charred timber; snow lying in drifts; rubble */
    siding: { f: 'siding', c: 0x76786a, wet: 0.7, wall: 3 }, siding_red: { f: 'siding', c: 0x765a4c, wet: 0.7, wall: 3 }, siding_tar: { f: 'siding', c: 0x26241f, wet: 0.7, wall: 3 },
    tin: { f: 'tin', c: 0x5a5d56, wet: 0.8, wall: 5 }, tin_red: { f: 'tin', c: 0x6a3428, wet: 0.8, wall: 5 },
    wreck: { f: 'wreck', c: 0x4a4d42, wet: 0.5, env: 0.6 }, wreck_olive: { f: 'wreck', c: 0x4a5230, wet: 0.5, env: 0.6 },
    charcoal: { f: 'char', wet: 0.3, dust: 0.2, env: 0.4 }, earth: { f: 'mud', wet: 1, snow: 0.55, dust: 0.6 },      // earth thrown up (a crater's rim): snow lies on it only in patches
    snow: { f: 'snow', c: 0xa6b3cc, wet: 0, dust: 0, grime: 0, snow: 0, env: 0.7 }, rubble: { f: 'rubble', wet: 0.6, env: 0.6, wall: 2 }, rubble_stone: { f: 'rubble_stone', wet: 0.6, env: 0.6, wall: 2 },
    ice: { f: 'snow', c: 0x9fb2c8, wet: 0, dust: 0, grime: 0, snow: 0, r: 0.3, env: 1.3, spec: 0, noCast: true }      // icicles (second pass: the winter map)
  };
  const mats = {};
  MO.matInfo = (n) => PRE[n] || mats[n] && mats[n].userData || {};
  MO.mat = (name) => {
    if (mats[name]) return mats[name];
    const p = PRE[name]; if (!p) throw new Error('no material ' + name);
    const t = bake(p.f);
    const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, aoMap: t.orm, roughnessMap: t.orm, metalnessMap: t.orm,
      color: p.c !== undefined ? MO.lin(p.c) : new THREE.Color(1, 1, 1), roughness: p.r || 1, metalness: 1, vertexColors: true, envMapIntensity: p.env === undefined ? 1 : p.env });
    if (p.side) m.side = THREE.DoubleSide;
    if (p.flat) m.normalScale.setScalar(p.flat);
    if (p.alpha) m.alphaTest = p.cut || 0.4;
    MO.patchStd(m, { wet: p.wet, alpha: p.alpha, card: p.card, dust: p.dust, snow: p.snow, grime: p.grime, spec: p.spec, shine: p.shine, wall: p.wall, vtint: p.vtint, key: p.card ? 'card' : p.alpha ? 'alpha' : p.vtint ? 'vtint' : 'std' });
    return (mats[name] = m);
  };
  /* special materials other modules make themselves register here so builders can use them by name */
  MO.addMat = (name, m, info) => { mats[name] = m; m.userData = Object.assign(m.userData || {}, info || {}); return m; };
  MO.bake = bake; MO.FAM = FAM;

  /* ---- how worn each building is (December 2026, second pass): a map of the level, 512 by 512 over the 200 m the
     ground covers, painted once the level is built (level.js) from MO.props.wear, one entry per building: its box on the
     ground (minX, minZ, maxX, maxZ; painted 0.45 m past its walls so they read it whole), how worn (wear, 0 to 1), how
     burnt (burnt, 0 to 1), the top of its walls (top, metres) and a seed (0 to 1). The weathering reads it at every point
     of a wall: nearest, not blended, so the houses of a terrace keep their own wash and wear right up to the party wall.
     Later entries are painted over earlier ones. */
  MO.wear = { paint: (list) => {
    const N = 512, S = 200, d = new Uint8Array(N * N * 4), px = (v) => Math.floor((v / S + 0.5) * N);
    for (const w of list) { const sg = w.seg, e = sg ? (w.t || 0.5) / 2 + 0.45 : 0.45;      // (seg: [x1, z1, x2, z2], a wall t thick, painted as a strip along it)
      const bx0 = sg ? Math.min(sg[0], sg[2]) : w.minX, bx1 = sg ? Math.max(sg[0], sg[2]) : w.maxX, bz0 = sg ? Math.min(sg[1], sg[3]) : w.minZ, bz1 = sg ? Math.max(sg[1], sg[3]) : w.maxZ;
      const i0 = Math.max(0, px(bx0 - e)), i1 = Math.min(N - 1, px(bx1 + e)), j0 = Math.max(0, px(bz0 - e)), j1 = Math.min(N - 1, px(bz1 + e));
      const r = MO.clamp(w.wear, 0, 1) * 255, g = MO.clamp(w.burnt || 0, 0, 1) * 255, b = MO.clamp((w.top || 0) / 25.5, 0, 1) * 255, a = 1 + Math.floor(MO.clamp(w.seed || 0, 0, 0.999) * 254);
      const dx = sg ? sg[2] - sg[0] : 0, dz = sg ? sg[3] - sg[1] : 0, l2 = dx * dx + dz * dz || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (sg) { const x = (i + 0.5) / N * S - S / 2, z = (j + 0.5) / N * S - S / 2, t = MO.clamp(((x - sg[0]) * dx + (z - sg[1]) * dz) / l2, 0, 1); if (Math.hypot(x - sg[0] - dx * t, z - sg[1] - dz * t) > e) continue; }
        const o = (j * N + i) * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = a; } }
    let t = MO.shared.tWear.value; if (t) t.dispose();
    t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    MO.shared.tWear.value = t; } };

  /* ---- windows with rooms behind them (December 2026: they were flat panes, dark glass or a lit orange rectangle).
     One quad per pane, drawn with interior mapping: the ray from your eye through the pane goes on into a room that is
     not there, through the depth of the wall (its stone reveal), past a curtain, to the back wall, the side walls, the
     floor and ceiling and two pieces of furniture standing in it, each picked from where the window is. A lit room has a
     lamp hanging in it; a dark one gets only what light comes in at the window (uRoomAmb, from the mood). The glass is
     dirty and often broken: a third whole, a third with a hole knocked in it, a third mostly gone, cracks running out
     from the break. Where there is no glass there is no reflection. The pane's UVs carry its size and whether it is lit
     (MO.paneGeo); its seed comes from where it stands. Since the second pass a room can be burnt out (b 1): charred
     walls with the ash run down them, rubble and ash on the floor, nothing left standing in it, the glass gone; or burnt
     out under a roof that has fallen in (b 2), so the night sky shows where its ceiling was, across the black rafters. */
  const ROOM = `
uniform float uRoomAmb; uniform vec3 uSkyC;
float wh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 gRoom = vec3(0.0); float gGlass = 1.0, gDirt = 0.0, gCrack = 0.0;
vec3 paper(float u, float y, float fl, float sd, float burnt) {
  if (burnt > 0.5) { float a = wh(floor(vec2(u * 6.0, y * 1.3)) + sd), r = smoothstep(0.55, 0.9, wh(vec2(floor(u * 9.0), sd)));
    return mix(vec3(0.018, 0.016, 0.014), vec3(0.07, 0.066, 0.06), r * (0.3 + 0.7 * smoothstep(fl + 0.2, fl + 2.5, y))) * (0.7 + 0.5 * a) + vec3(0.05, 0.035, 0.02) * step(0.93, a); }
  vec3 base = mix(vec3(0.21, 0.17, 0.11), vec3(0.13, 0.16, 0.135), step(0.5, wh(vec2(sd, 31.0)))) * (0.75 + 0.5 * wh(vec2(sd, 32.0)));
  float stripe = 0.82 + 0.18 * step(0.5, fract(u * 5.0 + sd)), dado = step(fl + 0.95, y);
  vec3 c = mix(vec3(0.075, 0.055, 0.04), base * stripe, dado) * (1.0 - 0.6 * (1.0 - smoothstep(fl, fl + 0.15, y)));
  float tear = step(0.66, wh(floor(vec2(u * 1.6, y * 2.2)) + sd)) * dado, frame = step(abs(u - fract(sd) * 2.0 + 1.0), 0.32) * step(abs(y - fl - 1.65), 0.24);
  return mix(mix(c, vec3(0.09, 0.08, 0.065), tear * 0.65), vec3(0.03, 0.022, 0.015), frame * step(0.45, wh(vec2(sd, 33.0)))); }
vec3 lightIn(vec3 p, vec3 lamp, float T, float lit) { float dl = length(p - lamp);
  return lit * vec3(1.0, 0.55, 0.22) * (0.45 + 6.5 / (1.0 + dl * dl * 0.7)) + vec3(0.8, 0.88, 1.0) * uRoomAmb * (0.45 + 2.0 * exp(-(p.z - T) * 0.7)); }
vec3 room(vec2 o2, vec3 d, vec2 hs, float sd, float lit, float burnt) {
  const float T = 0.24; vec3 o = vec3(o2, 0.0), inv = 1.0 / d;
  float tx = ((d.x > 0.0 ? hs.x : -hs.x) - o.x) * inv.x, ty = ((d.y > 0.0 ? hs.y : -hs.y) - o.y) * inv.y, tz = T * inv.z, tr = min(tx, ty);
  if (tr < tz) { vec3 p = o + d * tr; float k = clamp(p.z / T, 0.0, 1.0);      // the reveal: the depth of the wall round the opening
    return vec3(0.1, 0.092, 0.08) * (0.75 + 0.4 * wh(floor(p.xy * 9.0 + p.z * 5.0) + sd)) * (vec3(0.8, 0.88, 1.0) * uRoomAmb * 3.0 * (1.0 - 0.6 * k) + lit * vec3(1.0, 0.55, 0.22) * 0.5 * k); }
  vec3 q = o + d * tz;
  float hw = max(hs.x + 0.6, 1.4 + 0.9 * wh(vec2(sd, 1.3))), fl = -hs.y - 0.8 - 0.3 * wh(vec2(sd, 2.1)), ce = hs.y + 0.55 + 0.3 * wh(vec2(sd, 3.7)), D = 2.4 + 2.4 * wh(vec2(sd, 5.9));
  float ax = ((d.x > 0.0 ? hw : -hw) - q.x) * inv.x, ay = ((d.y > 0.0 ? ce : fl) - q.y) * inv.y, az = (T + D - q.z) * inv.z, t = min(min(ax, ay), az);
  vec3 p = q + d * t, c, lamp = vec3((wh(vec2(sd, 21.0)) - 0.5) * 0.8, ce - 0.45, T + D * (0.35 + 0.3 * wh(vec2(sd, 22.0))));
  if (t == az) c = paper(p.x, p.y, fl, sd, burnt);
  else if (t == ax) c = paper(p.z + sign(p.x) * 3.0, p.y, fl, sd, burnt) * 0.85;
  else if (d.y < 0.0) { float b = fract(p.x * 5.0); c = burnt > 0.5 ? vec3(0.035, 0.032, 0.03) * (0.5 + 1.0 * wh(floor(p.xz * 7.0) + sd)) : vec3(0.07, 0.05, 0.034) * (0.6 + 0.6 * wh(vec2(floor(p.x * 5.0), sd + 1.0))) * (0.45 + 0.55 * smoothstep(0.0, 0.08, min(b, 1.0 - b))); }
  else c = burnt > 0.5 ? vec3(0.02, 0.018, 0.016) : vec3(0.11, 0.1, 0.088);
  vec3 col = c * lightIn(p, lamp, T, lit);
  if (burnt > 1.5 && t == ay && d.y > 0.0) col = uSkyC * (1.1 + 0.3 * wh(vec2(sd, 41.0))) * (1.0 - 0.9 * step(0.8, fract(p.x / 0.55 + sd)));      // the roof gone: the sky, across the black rafters
  if (burnt > 0.5) return col;
  // the furniture: a wardrobe, a bed or a dresser against the back half, a table or a chair nearer the window
  float zA = T + D * (0.55 + 0.3 * wh(vec2(sd, 7.1))), tA = (zA - q.z) * inv.z;
  if (tA < t) { vec3 a = q + d * tA; float cx = (wh(vec2(sd, 9.2)) - 0.5) * hw * 1.1, k = wh(vec2(sd, 9.9)), x = a.x - cx, y = a.y - fl, ins = 0.0;
    if (k < 0.4) ins = step(abs(x), 0.5) * step(y, 1.95);
    else if (k < 0.7) ins = step(abs(x), 0.8) * step(y, 0.5) + step(abs(x + 0.75), 0.06) * step(y, 1.0);
    else ins = step(abs(x), 0.6) * step(y, 0.85) + 1.6 * step(abs(x), 0.28) * step(abs(y - 1.35), 0.24);
    if (ins > 0.0) col = (ins > 1.5 ? vec3(0.13, 0.13, 0.12) : vec3(0.055, 0.037, 0.024) * (0.8 + 0.4 * wh(floor(a.xy * 8.0) + sd))) * lightIn(a, lamp, T, lit); }
  float zB = T + D * (0.18 + 0.2 * wh(vec2(sd, 8.3))), tB = (zB - q.z) * inv.z;
  if (tB < t) { vec3 a = q + d * tB; float cx = (wh(vec2(sd, 10.2)) - 0.5) * hw, k = wh(vec2(sd, 10.9)), x = a.x - cx, y = a.y - fl, ins = 0.0;      // (nearer, so it is drawn over the first)
    if (k < 0.5) ins = step(abs(x), 0.7) * step(abs(y - 0.75), 0.04) + step(abs(abs(x) - 0.64), 0.035) * step(y, 0.75);
    else ins = step(abs(x), 0.22) * step(abs(y - 0.45), 0.03) + step(abs(x), 0.2) * step(abs(y - 0.72), 0.25) + step(abs(abs(x) - 0.19), 0.025) * step(y, 0.45);
    if (ins > 0.0) col = vec3(0.05, 0.034, 0.022) * lightIn(a, lamp, T, lit); }
  // a curtain either side, just inside (on half the windows): lit from behind it glows
  if (wh(vec2(sd, 11.1)) < 0.5) { float tc = (T + 0.1 - o.z) * inv.z; vec3 a = o + d * tc; float e = abs(a.x) - hs.x * 0.45;
    if (e > 0.0 && a.y > -hs.y - 0.4 && a.y < hs.y + 0.4) { vec3 cl = mix(vec3(0.16, 0.06, 0.04), vec3(0.12, 0.13, 0.1), wh(vec2(sd, 12.0))) * (0.6 + 0.4 * sin(a.x * 38.0));
      col = cl * (vec3(0.8, 0.88, 1.0) * uRoomAmb * 2.2 + lit * vec3(1.0, 0.55, 0.22) * 0.75); } }
  // the lamp itself, if the line of sight passes it: the bulb and its glow (a lit room)
  { float tl = dot(lamp - q, d); if (lit > 0.5 && tl > 0.0 && tl < t) { vec3 cp = q + d * tl - lamp; float e = dot(cp, cp); col += vec3(1.0, 0.6, 0.28) * (exp(-e * 90.0) * 9.0 + exp(-e * 2.5) * 0.35); } }
  return col; }
`;
  const PANE = `
  { vec2 uv = vUv; float N = floor((uv.x + 2.0) / 4.0), Mt = floor((uv.y + 2.0) / 4.0), fl = floor(Mt / 100.0), M = Mt - 100.0 * fl, lit = mod(fl, 2.0), burnt = floor(fl / 2.0);
    vec2 lp = vec2(uv.x - 4.0 * N, uv.y - 4.0 * Mt), hs = vec2(N, M) / 40.0;      // where on the pane (metres from its middle), its half size, lit or not
    vec3 wn = normalize(inverseTransformDirection(nonPerturbedNormal, viewMatrix)), R = normalize(cross(vec3(0.0, 1.0, 0.0), wn));
    vec3 cen = vWP - R * lp.x - vec3(0.0, lp.y, 0.0); float sd = wh(floor(cen.xz * 3.0) + floor(cen.y * 2.0) * 7.0 + 0.5) * 97.0;
    vec3 V = normalize(vWP - cameraPosition), d = vec3(dot(V, R), V.y, max(0.02, -dot(V, wn)));
    gRoom = room(lp, d, hs, sd, lit, burnt) * (1.0 - wSoot);
    float bk = max(wh(vec2(sd, 13.7)), step(0.5, burnt) * 0.7); vec2 dp = lp - (vec2(wh(vec2(sd, 14.1)), wh(vec2(sd, 15.3))) - 0.5) * hs * 1.1; float r = length(dp), an = atan(dp.y, dp.x);      // (a burnt room's glass is gone)
    float jag = 0.62 + 0.3 * sin(an * 7.0 + sd) * sin(an * 3.0 + 1.7) + 0.12 * sin(an * 23.0 + sd * 2.0);
    float Rb = (bk < 0.3 ? 0.0 : bk < 0.65 ? 0.22 + 0.25 * wh(vec2(sd, 16.1)) : 1.0 + 0.6 * wh(vec2(sd, 16.9))) * max(hs.x, hs.y);
    gGlass = 1.0 - step(r, Rb * jag);
    gCrack = gGlass * step(0.3, bk) * smoothstep(0.012, 0.0, abs(fract(an / 6.2832 * 11.0 + sd) - 0.5) * r * 1.3) * step(r, Rb * 2.4 + 0.15);
    gDirt = clamp(0.3 + 0.5 * (0.5 - 0.5 * lp.y / max(hs.y, 0.1)) * (0.5 + wh(floor(lp * 6.0) + sd)) + 0.12 * sin(lp.x * 13.0 + sd), 0.0, 1.0); gDirt = max(gDirt, step(0.5, burnt) * 0.9);      // (what glass is left in a burnt window is black with soot: it mirrored the sky)
    diffuseColor.rgb = (mix(vec3(0.012, 0.014, 0.017), vec3(0.08, 0.072, 0.06), gDirt) * gGlass + vec3(0.2) * gCrack) * (1.0 - wSoot);
    roughnessFactor = mix(1.0, mix(0.06, 0.5, gDirt), gGlass); metalnessFactor = 0.0; }
`;
  MO.windowMat = () => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
    m.defines = { USE_UV: '' };
    return MO.patchStd(m, { wet: 0, macro: 0, spec: 0, dust: 0.3, snow: 0.3, key: 'window', uniforms: { uRoomAmb: MO.shared.uRoomAmb, uSkyC: MO.shared.uSkyC }, fpars: ROOM, fnormal: PANE,
      femit: 'totalEmissiveRadiance += gRoom * mix(1.0, 0.55 - 0.3 * gDirt, gGlass);',
      fend: 'reflectedLight.indirectSpecular *= gGlass; reflectedLight.directSpecular *= gGlass; reflectedLight.directDiffuse *= gGlass; reflectedLight.indirectDiffuse *= gGlass;' });
  };
  /* a pane w by h (metres) facing local +Z, for the window material: its UVs carry its half size (in 2.5 cm steps),
     whether its room is lit and whether it is burnt out (burnt 1, or 2 with its roof gone: see ROOM), so one material
     draws every window */
  const panes = {};
  MO.paneGeo = (w, h, lit, burnt) => { burnt = burnt || 0; if (burnt) lit = false; const key = w.toFixed(3) + ',' + h.toFixed(3) + ',' + (lit ? 1 : 0) + ',' + burnt; if (panes[key]) return panes[key];
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, p = g.attributes.position, N = Math.round(w / 2 * 40), M = Math.round(h / 2 * 40) + (lit ? 100 : 0) + burnt * 200;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + 4 * N, p.getY(i) + 4 * M);
    return (panes[key] = g); };
  /* a ragged opening (an outline of [x, y] points round the origin, facing local +Z) drawn with the window material: a
     shell hole you see into, the depth of the wall round it and a burnt room behind (burnt 1, or 2 with the sky where its
     ceiling was); no glass. Not cached: each hole has its own outline */
  MO.holeGeo = (pts, burnt) => { let hx = 0, hy = 0; for (const q of pts) { hx = Math.max(hx, Math.abs(q[0])); hy = Math.max(hy, Math.abs(q[1])); }
    const N = Math.max(1, Math.round(hx * 40)), M = Math.max(1, Math.round(hy * 40)) + (burnt || 1) * 200;
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0], q[1])))), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + 4 * N, p.getY(i) + 4 * M);
    return g; };

  /* ---- marks laid on a surface (December 2026): soot rising over a burnt opening, scorch on the ground under a fire or
     a blast, dirty runs under a sill, a dark stain. Drawn over the surface, darkening it, fading into the fog like it.
     The pattern is in the UVs (MO.decalGeo), so one material draws them all, in one mesh for the whole map. */
  /* for timing the layer in one page (the software renderer's times mean something only side by side): MO.weatherLayer(false)
     builds every patched material again without it (the rain alone, as ?noweather does), true puts it back */
  MO.weatherLayer = (on) => { NOW = !on; for (const m of PATCHED) m.needsUpdate = true; };
  MO.decalMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: true, vertexColors: true,      // (the vertex colour's red is the decal's seed: props.js)
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    vertexShader: '#include <common>\n#include <fog_pars_vertex>\nvarying vec2 vUv; varying vec3 vWP; varying float vSeed;\nvoid main(){ vUv = uv; vSeed = color.r; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <common>
#include <fog_pars_fragment>
varying vec2 vUv; varying vec3 vWP; varying float vSeed;
float dh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float dn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dh(i), dh(i + vec2(1, 0)), f.x), mix(dh(i + vec2(0, 1)), dh(i + vec2(1, 1)), f.x), f.y); }
void main(){ float ty = floor((vUv.x + 2.0) / 4.0); vec2 p = vec2(vUv.x - 4.0 * ty, vUv.y); float sd = vSeed * 50.0, a = 0.0; vec3 col = vec3(0.0);
  if (ty < 0.5) { float y = p.y * 0.5 + 0.5, w = 0.3 + 0.7 * y, x = abs(p.x) / w;      // soot over an opening: dense at its foot, rising and spreading
    a = (1.0 - smoothstep(0.35, 1.0, x + 0.4 * (dn(vec2(p.x * 3.0, p.y * 1.3) + sd) - 0.5))) * (1.0 - smoothstep(0.45, 1.0, y + 0.3 * (dn(p * 4.0 + sd) - 0.5))) * smoothstep(0.0, 0.1, y) * 0.95; col = vec3(0.008, 0.007, 0.006); }
  else if (ty < 1.5) { float r = length(p), an = atan(p.y, p.x), st = 0.5 + 0.5 * sin(an * 13.0 + sd * 6.0) * sin(an * 7.0 + 1.3);      // scorch on the ground: radial streaks, grey ash in the middle
    a = (1.0 - smoothstep(0.3 + 0.5 * st, 1.0, r + 0.3 * (dn(p * 3.0 + sd) - 0.5))) * mix(0.6, 0.86, smoothstep(0.0, 0.55, r)); col = mix(vec3(0.012, 0.01, 0.008), vec3(0.05, 0.038, 0.026), smoothstep(0.45, 0.0, r)); }
  else if (ty < 2.5) { float y = 0.5 - p.y * 0.5, s = dn(vec2(p.x * 9.0 + sd, y * 0.7));      // dirty runs hanging under a sill
    a = smoothstep(0.42, 0.8, s) * (1.0 - smoothstep(0.25, 1.0, y + 0.35 * (s - 0.5))) * smoothstep(1.0, 0.6, abs(p.x)) * 0.6; col = vec3(0.025, 0.02, 0.016); }
  else { float r = length(p); a = (1.0 - smoothstep(0.45, 1.0, r + 0.35 * (dn(p * 2.5 + sd) - 0.5))) * 0.75; col = vec3(0.012, 0.011, 0.01); }      // a dark stain: oil, ash, wet
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
#include <fog_fragment>
}` });
  /* a decal quad w by h facing local +Z; kind 0 soot plume, 1 ground scorch, 2 runs under a sill, 3 stain */
  const decs = {};
  MO.decalGeo = (kind, w, h) => { const key = kind + ',' + w.toFixed(2) + ',' + h.toFixed(2); if (decs[key]) return decs[key];
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 - 1 + 4 * kind, uv.getY(i) * 2 - 1);
    return (decs[key] = g); };
})();
