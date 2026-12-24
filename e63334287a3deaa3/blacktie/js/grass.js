/*
 * Grass (RP.Grass): real blades on the ground near the camera (on Low a few thousand, wider and simpler ones).
 *
 *   where     wherever the land's own pictures say lawn or meadow (landmat.js), but never on anything built: GR.build() makes a
 *             picture of the whole map from above, two dots to the metre, of every floor, path and wall standing on the ground.
 *             Beside a floor the blades get short, along the foot of a wall, where no mower reaches, long
 *   blades    one tile of 2 m, drawn again for every tile in view near the camera (GR.stream, each frame), in four meshes: all of its
 *             blades, a third of them (bent ones for a meadow, plain ones for a lawn), a twelfth. A blade has a rank, and shrinks
 *             away to nothing at the distance from which its rank is no longer drawn, so nothing pops; the ones left over grow
 *             wider, so the lawn stays as full
 *   drawing   all the rest is worked out in the vertex shader: how high the ground is under a blade (on the same triangles as the land's
 *             mesh), what grows there and in which colour (the same sums as landmat.js, so where the blades stop the ground carries on
 *             without an edge), the wind, and people's feet, which press it down
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, GR = RP.Grass = {}, W = RP.W;
  // n: blades to the square metre close by; d: metres up to which all of them are drawn, a third, a twelfth, none; w: half a blade's width in metres
  // (meadow, lawn); plain: one triangle each, never bent
  var SIZE = { low: { n: 240, d: [2.6, 5, 9, 16], w: [0.011, 0.0085], plain: true }, medium: { n: 520, d: [3.2, 6.4, 14, 27], w: [0.0075, 0.0068] }, high: { n: 900, d: [4.2, 9, 20, 40], w: [0.0072, 0.006] } };
  var TILE = 2, DOT = 0.5, FEET = 8, MEADOW = 0.45,   // (MEADOW: how thick a meadow stands next to a lawn)
    q = null, hf = null, grow = null, lo = null, hi = null, mesh = [], U = null;

  // ------------------------------------------------------------------ the tile
  function tile(n) {
    var P = new Float32Array(n * 15), B = new Float32Array(n * 20), K = new Float32Array(n * 10), R = M.rng(4711), near = [], far = [], C = [], i, v;
    for (i = 0; i < 34; i++) C.push([R() * TILE, R() * TILE]);
    for (i = 0; i < n; i++) {
      // (a sequence that is spread evenly however early it is cut off: the first third of the blades covers the tile as well as all of them)
      var x = ((i + 0.5) * 0.7548776662) % 1 * TILE, z = ((i + 0.5) * 0.5698402910) % 1 * TILE, a = R(), b = R(), best = 9, c = null, o = i * 5;
      x = M.clamp(x + (R() - 0.5) * 0.09, 0, TILE); z = M.clamp(z + (R() - 0.5) * 0.09, 0, TILE);
      C.forEach(function (k) { var d = Math.hypot(k[0] - x, k[1] - z); if (d < best) { best = d; c = k; } });
      for (v = 0; v < 5; v++) {
        P.set([x, v < 2 ? 0 : v < 4 ? 0.52 : 1, z], (o + v) * 3); B.set([v === 4 ? 0 : v & 1 ? 1 : -1, (i + 0.5) / n, a, b], (o + v) * 4); K.set(c, (o + v) * 2);
      }
      near.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); far.push(o, o + 1, o + 4);
    }
    var N = new Int8Array(n * 20); for (i = 0; i < n * 5; i++) N[i * 4 + 1] = 127;   // (never read: without one three.js shades every blade flat)
    var at = { position: new T.BufferAttribute(P, 3), normal: new T.BufferAttribute(N, 4, true), aB: new T.BufferAttribute(B, 4), aK: new T.BufferAttribute(K, 2) };
    return [q.plain ? far : near, q.plain ? far.slice(0, Math.floor(n / 3 * MEADOW) * 3) : near.slice(0, Math.floor(n / 3 * MEADOW) * 9), far.slice(0, Math.floor(n / 3) * 3), far.slice(0, Math.floor(n / 12) * 3)].map(function (ix) {
      var g = new T.InstancedBufferGeometry(), t = new T.InstancedBufferAttribute(new Float32Array(64 * 3), 3); for (var k in at) g.setAttribute(k, at[k]);
      t.setUsage(T.DynamicDrawUsage); g.setAttribute('aTile', t); g.setIndex(new T.BufferAttribute(new Uint16Array(ix), 1)); g.instanceCount = 0; return g;
    });
  }

  // ------------------------------------------------------------------ the picture from above: 128 open ground, less a floor, more a wall
  function above(H) {
    var w = Math.round((hf.nx - 1) * hf.cell / DOT), h = Math.round((hf.nz - 1) * hf.cell / DOT), D = new Uint8Array(w * h).fill(128), walls = [], i, j, k;
    function land(x, z) { var u = (x - hf.x0) / hf.cell, v = (z - hf.z0) / hf.cell, a = M.clamp(Math.floor(u), 0, hf.nx - 2), b = M.clamp(Math.floor(v), 0, hf.nz - 2), o = b * hf.nx + a; u -= a; v -= b; return (H[o] + (H[o + 1] - H[o]) * u) * (1 - v) + (H[o + hf.nx] + (H[o + hf.nx + 1] - H[o + hf.nx]) * u) * v; }
    // everything within a turned rectangle: f(dot, how much of it is covered, where along the rectangle, the land's height)
    function each(cx, cz, hx, hz, c, s, f) {
      var rx = Math.abs(hx * c) + Math.abs(hz * s) + DOT, rz = Math.abs(hx * s) + Math.abs(hz * c) + DOT, i0 = Math.max(0, Math.floor((cx - rx - hf.x0) / DOT)), i1 = Math.min(w - 1, Math.floor((cx + rx - hf.x0) / DOT)), j0 = Math.max(0, Math.floor((cz - rz - hf.z0) / DOT)), j1 = Math.min(h - 1, Math.floor((cz + rz - hf.z0) / DOT));
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
        var x = hf.x0 + (i + 0.5) * DOT, z = hf.z0 + (j + 0.5) * DOT, dx = x - cx, dz = z - cz, lx = dx * c - dz * s, lz = dx * s + dz * c, e = Math.min(hx - Math.abs(lx), hz - Math.abs(lz)) / DOT + 0.5;
        if (e > 0) f(j * w + i, Math.min(1, e), M.clamp(lz, -hz, hz), x, z);
      }
    }
    W.boxes.forEach(function (b) {
      if (b.off || b.dyn || b.veh) return; var c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0);
      each(b.x, b.z, b.hx, b.hz, c, s, function (o, e, lz, x, z) {
        var th = land(x, z), top = W.topAt(b, lz); if (top < th - 0.03 || b.y0 > th + 0.3) return;
        if (b.ramp || top - th < 0.45) D[o] = Math.min(D[o], 128 - e * 128); else walls.push(o, e);
      });
    });
    (RP.B.strips || []).forEach(function (R) {
      for (k = 1; k < R.length; k++) {
        var a = R[k - 1], b = R[k], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.01) continue;
        each((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2], l / 2 + 0.1, dz / l, dx / l, function (o, e) { D[o] = Math.min(D[o], 128 - e * 128); });
      }
    });
    // (a wall between a lawn and a paved yard counts as paving: from wall to floor the dots would pass through "open ground")
    var F = D.slice(); function floor(o) { return F[o] < 90; }
    for (k = 0; k < walls.length; k += 2) { i = walls[k]; if (F[i] < 128) continue; D[i] = floor(i - 1) || floor(i + 1) || floor(i - w) || floor(i + w) || floor(i - w - 1) || floor(i - w + 1) || floor(i + w - 1) || floor(i + w + 1) ? 0 : Math.max(D[i], 128 + walls[k + 1] * 127); }
    return { d: D, w: w, h: h };
  }

  GR.build = function () {
    q = SIZE[RP.R.qname]; if (!q || !RP.B.land) return;
    hf = RP.B.land.hf; var bed = RP.B.land.bed, n = hf.nx * hf.nz, H = new Float32Array(n), i, j, k, L = RP.Land.U;
    for (i = 0; i < n; i++) H[i] = hf.h[i] - (bed ? bed[i] / 100 : 0);
    var hT = new T.DataTexture(H, hf.nx, hf.nz, T.RedFormat, T.FloatType); hT.needsUpdate = true;
    var A = above(H), aT = new T.DataTexture(A.d, A.w, A.h, T.RedFormat, T.UnsignedByteType); aT.magFilter = aT.minFilter = T.LinearFilter; aT.unpackAlignment = 1; aT.needsUpdate = true;
    // which tiles have anything growing on them, and between which heights they lie
    var nx = hf.nx - 1, nz = hf.nz - 1, S = L.tLandS.value.image.data, C = L.tLandC.value.image.data, per = hf.cell / DOT; grow = new Uint8Array(nx * nz); lo = new Float32Array(nx * nz); hi = new Float32Array(nx * nz);
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var o = j * hf.nx + i, t = j * nx + i, c = [o, o + 1, o + hf.nx, o + hf.nx + 1], y0 = 1e9, y1 = -1e9, any = false, open = false;
      for (k = 0; k < 4; k++) { y0 = Math.min(y0, H[c[k]]); y1 = Math.max(y1, H[c[k]]); if (S[c[k] * 4 + 1] > 100 || C[c[k] * 4 + 3] > 55) any = true; }
      lo[t] = y0; hi[t] = y1; if (!any || y1 < 0.7 || y1 - y0 > 2.6) continue;
      for (k = 0; k < per * per && !open; k++) { var m = A.d[(j * per + Math.floor(k / per)) * A.w + i * per + k % per]; open = m > 64 && m < 200; }
      if (open) grow[t] = Math.max(S[c[0] * 4 + 1], S[c[1] * 4 + 1], S[c[2] * 4 + 1], S[c[3] * 4 + 1]) > 100 ? 2 : 1;
    }
    U = { tGH: { value: hT }, tGM: { value: aT }, uGH: { value: new T.Vector4(hf.x0, hf.z0, 1 / hf.cell, 0) }, uGM: { value: new T.Vector4(hf.x0, hf.z0, 1 / (A.w * DOT), 1 / (A.h * DOT)) }, uGD: { value: new T.Vector4(q.d[0], q.d[1], q.d[2], q.d[3]) }, uFeet: { value: [] }, uWind: RP.windU };
    for (i = 0; i < FEET; i++) U.uFeet.value.push(new T.Vector3(1e6, 1e6, 1));
    for (k in L) U[k] = L[k];
    var mat = GR.mat = material(); mesh = tile(q.n * TILE * TILE).map(function (g) {
      var m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = false; m.renderOrder = -1; m.visible = false; RP.R.scene.add(m); return m;   // (drawn before the ground: what they hide of it costs nothing)
    });
    GR.mesh = mesh; GR.grow = grow; GR.above = A;
  };

  // ------------------------------------------------------------------ the material
  var NOISE = [
    'float lHash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
    'float lNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(lHash(i), lHash(i+vec2(1.,0.)), f.x), mix(lHash(i+vec2(0.,1.)), lHash(i+vec2(1.,1.)), f.x), f.y); }'].join('\n');
  function v3(a) { return 'vec3(' + a.map(function (v) { return v.toFixed(4); }).join(', ') + ')'; }
  function material() {
    var m = new T.MeshLambertMaterial({ side: T.DoubleSide }), TN = RP.Land.TONES;
    m.onBeforeCompile = function (sh) {
      for (var u in U) sh.uniforms[u] = U[u];
      sh.vertexShader = [
        'attribute vec4 aB; attribute vec2 aK; attribute vec3 aTile;',
        'uniform highp sampler2D tGH; uniform sampler2D tGM; uniform sampler2D tLandN; uniform sampler2D tLandC; uniform sampler2D tLandS; uniform sampler2D tLandP;',
        'uniform vec4 uLB; uniform vec4 uGH; uniform vec4 uGM; uniform vec4 uGD; uniform vec3 uFeet[' + FEET + ']; uniform float uWind;',
        'varying vec3 vGc; varying float vGh; vec3 gP, gN;', NOISE,
        'float gRaw(ivec2 c) { return texelFetch(tGH, clamp(c, ivec2(0), textureSize(tGH, 0) - 1), 0).r; }',
        // the ground's height, on the very triangles that are drawn (build.js, gridPatch: each square is split along its flatter diagonal)
        'float gHeight(vec2 p) {',
        '  vec2 f = (p - uGH.xy) * uGH.z, i = floor(f), t = f - i; ivec2 k = ivec2(i);',
        '  float a = gRaw(k), b = gRaw(k + ivec2(1, 0)), c = gRaw(k + ivec2(0, 1)), d = gRaw(k + ivec2(1, 1));',
        '  if (abs(a - d) < abs(b - c)) return t.y > t.x ? a + (c - a) * t.y + (d - c) * t.x : a + (b - a) * t.x + (d - b) * t.y;',
        '  return t.x + t.y < 1.0 ? a + (b - a) * t.x + (c - a) * t.y : d + (c - d) * (1.0 - t.x) + (b - d) * (1.0 - t.y);',
        '}',
        'vec2 gTurn(vec2 p) { float k = aTile.z; if (mod(k, 2.0) > 0.5) p.x = ' + TILE + '.0 - p.x; if (mod(floor(k * 0.5), 2.0) > 0.5) p.y = ' + TILE + '.0 - p.y; return k > 3.5 ? p.yx : p; }',
        'void blade() {',
        '  vec2 c = aTile.xy + gTurn(aK), p = aTile.xy + gTurn(position.xz); float h = position.y, rank = aB.y;',
        '  vec2 uv = (p - uLB.xy) / uLB.zw; vec4 lc = textureLod(tLandC, uv, 0.0), ls = textureLod(tLandS, uv, 0.0); vec3 ln = normalize(textureLod(tLandN, uv, 0.0).xyz * 2.0 - 1.0), lp = textureLod(tLandP, uv, 0.0).xyz;',
        '  float lawn = step(0.5, ls.g); p = mix(p, c, ' + (q.plain ? '0.72' : '0.5') + ' * (1.0 - lawn));',   // (a meadow grows in clumps)
        '  float y = gHeight(p), am = textureLod(tGM, (p - uGM.xy) * uGM.zw, 0.0).r, fl = clamp(1.0 - am * 2.0, 0.0, 1.0), wa = clamp(am * 2.0 - 1.0, 0.0, 1.0);',
        '  vec3 to = vec3(p.x, y, p.y) - cameraPosition; float d = length(to);',
        '  float dens = d < uGD.x ? 1.0 : d < uGD.y ? mix(1.0, 0.3333, (d - uGD.x) / (uGD.y - uGD.x)) : d < uGD.z ? mix(0.3333, 0.0833, (d - uGD.y) / (uGD.z - uGD.y)) : 0.0833 * max(0.0, 1.0 - (d - uGD.z) / (uGD.w - uGD.z));',
        // what grows here, how thick and in which colour: the sums of landmat.js
        '  float big = lNoise(p * 0.011) * 0.6 + lNoise(p * 0.037 + 7.0) * 0.4, pv = max(lp.x, max(lp.y, lp.z)), pat = lNoise(p * 0.16 + 2.0) * 0.6 + lNoise(p * 0.71) * 0.4;',
        '  float st = 1.0 - ln.y + (big - 0.5) * 0.16 + 0.2 * smoothstep(0.4, 0.6, pv), full = 1.0; vec3 col; float H;',
        '  if (lawn > 0.5) { float lush = smoothstep(0.25, 0.75, lNoise(p * 0.19) * 0.6 + lNoise(p * 0.61 + 5.0) * 0.4);',
        '    col = ' + v3(TN.LAWN) + ' * mix(vec3(1.32, 1.12, 0.92), vec3(0.8, 0.92, 0.86), lush); H = mix(0.055, 0.12, aB.z) * mix(0.7, 1.35, lush); }',
        '  else { float dry = smoothstep(0.25, 0.8, big * 0.55 + lNoise(p * 0.23 + 13.0) * 0.45 + (0.5 - lc.a) * 0.5);',
        '    col = mix(' + v3(TN.GRASS) + ', ' + v3(TN.STRAW) + ', dry); full = ' + MEADOW + ' * smoothstep(0.05, 0.5, lc.a * 1.5 - 0.42 + (pat - 0.5) * 0.9); H = mix(0.1, 0.34, aB.z * aB.z) * mix(0.65, 1.3, pat); }',
        '  full *= (1.0 - smoothstep(0.28, 0.42, st)) * (1.0 - smoothstep(0.3, 0.5, pv)) * (1.0 - step(0.5, ls.b)) * step(0.7, y) * step(fl, 0.5) * step(wa, 0.55);',
        '  float k = clamp((dens * full - rank) / (0.3 * dens * full + 1e-4), 0.0, 1.0);',
        '  if (k <= 0.0) { gP = vec3(p.x, y - 1.0, p.y); gN = vec3(0.0, 1.0, 0.0); vGc = vec3(0.0); vGh = 0.0; return; }',   // (all five corners in one place: nothing is drawn)
        '  H *= (0.35 + 0.65 * k) * (1.0 - 0.75 * smoothstep(0.08, 0.5, fl)) * (1.0 + mix(0.9, 0.35, 1.0 - lawn) * smoothstep(0.06, 0.4, wa)) * smoothstep(0.45, 1.1, d);',
        // it leans one way, in a meadow out of its clump; the wind lays it over in gusts that travel; feet push it aside and down
        '  float an = aB.w * 6.2832 + aTile.z; vec2 dir = vec2(cos(an), sin(an)), out2 = p - c; dir = normalize(mix(dir, out2 / max(length(out2), 0.03), 0.55 * (1.0 - lawn)) + 1e-4);',
        '  float gust = lNoise(p * 0.13 - vec2(0.86, 0.5) * uWind * 0.55), sway = (gust * gust * 0.9 + 0.1 * sin(uWind * 2.3 + dot(p, vec2(0.9, 0.7)) + aB.z * 2.0)) * mix(0.75, 0.4, lawn);',
        '  vec2 push = vec2(0.0); float press = 0.0;',
        '  for (int i = 0; i < ' + FEET + '; i++) { vec2 e = p - uFeet[i].xy; float l = length(e), s = 1.0 - smoothstep(0.35 * uFeet[i].z, uFeet[i].z, l); push += e / max(l, 0.03) * s; press = max(press, s); }',
        '  H *= 1.0 - 0.72 * press; vec2 bend = dir * (0.35 + 0.5 * aB.z) + vec2(0.86, 0.5) * sway + push * 1.4; float bl = length(bend); bend *= min(1.0, 1.25 / max(bl, 1e-3)); bl = min(bl, 1.25);',
        '  float w = mix(' + q.w[0] + ', ' + q.w[1] + ', lawn) * (0.8 + 0.5 * aB.w) * inversesqrt(max(dens, 0.02)) * (0.4 + 0.6 * k);',
        '  vec2 cam = normalize(to.xz + 1e-4), fc = vec2(-cam.y, cam.x), sd = normalize(vec2(-bend.y, bend.x) + 1e-4); sd = normalize(sd * (dot(sd, fc) < 0.0 ? -1.0 : 1.0) + fc * 1.1);',   // (never edge on: it would vanish)
        '  gP = vec3(p.x, y - 0.012, p.y) + vec3(bend.x, 0.0, bend.y) * (H * h * h) + vec3(sd.x, 0.0, sd.y) * (aB.x * w * (1.0 - 0.35 * h)); gP.y += H * h * (1.0 - 0.32 * bl * h);',
        '  gN = normalize(ln + vec3(sd.x, 0.0, sd.y) * (aB.x * 0.4) + vec3(bend.x, 0.0, bend.y) * (0.35 * h));',
        '  float odd = fract(rank * 91.7 + aB.z * 13.0); if (odd < 0.04) col = mix(col, ' + v3(TN.STRAW) + ', 0.25);',   // (a dead one here and there)
        '  vGc = col * lc.rgb * 2.0 * mix(vec3(0.82, 0.88, 0.94), vec3(1.26, 1.15, 0.94), aB.w * aB.w) * mix(vec3(1.18), mix(vec3(0.38, 0.4, 0.44), vec3(2.2, 2.1, 1.75), h), ' + (q.plain ? '0.62' : 'mix(1.0, 0.3, lawn * smoothstep(4.0, 12.0, d))') + ')' + (q.plain ? ' * mix(1.0, 0.8, lawn)' : '') + '; vGh = h;',
        '}'
      ].join('\n') + '\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'blade(); vec3 objectNormal = gN;')
        .replace('#include <begin_vertex>', 'vec3 transformed = gP;');
      sh.fragmentShader = 'varying vec3 vGc; varying float vGh;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vGc;')
        .replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal);')   // (lit the same from both sides)
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          '#if NUM_DIR_LIGHTS > 0',   // the sun shining through the tips when you look towards it
          '{ vec3 eV = normalize(vViewPosition); reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb * vec3(1.2, 1.1, 0.6)) * (vGh * (0.10 + 1.1 * pow(max(0.0, -dot(eV, directLight.direction)), 4.0))); }',
          '#endif'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'grass1'; };
    return m;
  }

  // ------------------------------------------------------------------ drawing: which tiles, and whose feet
  var _pm = new T.Matrix4(), _fr = new T.Frustum(), L = [[], [], [], []], _p = new T.Vector3();
  function feet(cx, cy, cz) {
    var F = U.uFeet.value, G = RP.G, n = 0;
    function one(e, r) {
      if (n >= FEET || !e || !e.actor) return; var a = e.actor, p = e.rpos || e.pos; if (a.rag) { p = a.pelvis(_p); r = 0.62; }
      var dx = p.x - cx, dz = p.z - cz; if (dx * dx + dz * dz > 150 || Math.abs(p.y - W.terrainH(p.x, p.z)) > 0.7) return; F[n++].set(p.x, p.z, r);
    }
    if (G) { if (G.player && !G.player.vehicle) one(G.player, 0.36); (G.guards || []).forEach(function (g) { one(g, 0.36); }); (G.civilians || []).forEach(function (c) { if (!c.away) one(c, 0.36); }); }
    for (; n < FEET; n++) F[n].set(1e6, 1e6, 1);
  }
  GR.stream = function (cam) {
    if (!mesh.length) return;
    var cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, R = q.d[3], nx = hf.nx - 1, nz = hf.nz - 1, i0 = Math.max(0, Math.floor((cx - R - hf.x0) / TILE)), i1 = Math.min(nx - 1, Math.floor((cx + R - hf.x0) / TILE)), j0 = Math.max(0, Math.floor((cz - R - hf.z0) / TILE)), j1 = Math.min(nz - 1, Math.floor((cz + R - hf.z0) / TILE)), i, j, k;
    cam.updateMatrixWorld(); _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); var pl = _fr.planes; for (k = 0; k < 4; k++) L[k].length = 0;
    for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) {
      var t = j * nx + i; if (!grow[t]) continue;
      var x = hf.x0 + i * TILE, z = hf.z0 + j * TILE, dx = Math.max(x - cx, 0, cx - x - TILE), dz = Math.max(z - cz, 0, cz - z - TILE), dy = Math.max(lo[t] - cy, 0, cy - hi[t] - 0.5), d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= R) continue;
      var mx = x + 1, my = (lo[t] + hi[t]) / 2 + 0.2, mz = z + 1, r = 1.7 + (hi[t] - lo[t]) / 2, out = false;
      for (k = 0; k < 5; k++) { var p = pl[k]; if (p.normal.x * mx + p.normal.y * my + p.normal.z * mz + p.constant < -r) { out = true; break; } }
      if (!out) L[d < q.d[1] ? 0 : d >= q.d[2] ? 3 : grow[t]].push(x, z, (i * 7 + j * 13 + ((i * j) >> 2)) & 7);
    }
    GR.tris = 0;
    for (k = 0; k < 4; k++) {
      var g = mesh[k].geometry, a = g.attributes.aTile, n = L[k].length / 3; mesh[k].visible = n > 0; g.instanceCount = n; if (!n) continue;
      if (n > a.count) { g.deleteAttribute('aTile'); g.dispose(); a = new T.InstancedBufferAttribute(new Float32Array(Math.ceil(n * 1.4) * 3), 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute('aTile', a); }
      a.array.set(L[k]); a.clearUpdateRanges(); a.addUpdateRange(0, n * 3); a.needsUpdate = true; GR.tris += n * g.index.count / 3;
    }
    if (L[0].length || L[1].length || L[2].length) feet(cx, cy, cz);
  };
})();
