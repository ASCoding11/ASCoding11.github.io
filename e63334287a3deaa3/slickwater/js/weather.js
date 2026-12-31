/*
 * The weather (RP.Weather). One set of numbers says what it is like; the sky, the haze, the light, the wet streets and the rain all read it.
 *
 *   RP.Weather.set(name, seconds)   clear, cloudy, fog, rain or storm; it goes over in that time (default 40, 0: at once) and stays until
 *   RP.Weather.free(seconds)        hands it back to the plan: every four game hours something else, the same in every game (W.PLAN)
 *   RP.Weather.name                 what it is, or is turning into · event 'weather' with the name when it starts to turn
 *   .rain  0 to 1: how hard it falls now (for sounds, umbrellas, drivers) · .wet  0 dry to 1 soaked: follows the rain, dries in about four minutes
 *   .wind  [x, z] m/s · .fog  0 to 1 · .flash  lightning, now · event 'lightning' with { d: metres away, delay: seconds until the thunder }
 *
 * The rain falls in two boxes that move with the camera: a near one with thin streaks and a wide one behind it. Everything moves in the
 * vertex shader. No drop falls below a roof (the height picture, light.js) or in a room, and lamps and headlights light them (night.js).
 * Nor does it fall under awnings, canopies, scaffold decks, bus shelters and parasols (cover, below); of what falls on a tree a third drips through.
 * The ground under a solid cover stays nearly dry (ground.js). Splashes land on whatever is highest at that spot. From the edges of awnings, and under the signs of shops without one, the water drips. All that is four draw calls, none when dry.
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, W = RP.Weather = { name: 'clear', wet: 0, rain: 0, fog: 0, dark: 0, flash: 0, wind: [1.2, 0.5], haze: [0.00006, 260, 0.5] };
  // cover, dens, base, thick, high, gloom: the clouds (sky.js) · haze: how dense, the height over which it thins, how much of it covers the sky itself.
  // (On clear and cloudy days the air over New York is far clearer than one thinks: on open photos dark glass towers read .21 to .25 at 1.2 km and Midtown stays crisp at 5 km. With 0.0002 and
  // 0.00038, as it was until December 2026, half of the skyline from the river was haze)
  var K = {
    clear: { cover: 0.42, dens: 1, base: 1300, thick: 1100, high: 0.35, gloom: 0, h0: 0.00006, h1: 260, h2: 0.5, rain: 0, fog: 0, dark: 0, wx: 1.2, wz: 0.5 },
    cloudy: { cover: 1.0, dens: 1, base: 1100, thick: 900, high: 1.0, gloom: 0.42, h0: 0.00008, h1: 260, h2: 0.8, rain: 0, fog: 0, dark: 0.1, wx: 2.2, wz: 0.9 },
    fog: { cover: 0.95, dens: 1, base: 700, thick: 500, high: 0, gloom: 0.4, h0: 0.0080, h1: 150, h2: 1.2, rain: 0, fog: 1, dark: 0.3, wx: 0.5, wz: 0.2 },
    rain: { cover: 1.0, dens: 1.1, base: 800, thick: 1300, high: 0, gloom: 0.7, h0: 0.0017, h1: 420, h2: 1, rain: 0.6, fog: 0.2, dark: 0.4, wx: 2.6, wz: 1.1 },
    storm: { cover: 1.0, dens: 1.5, base: 650, thick: 2200, high: 0, gloom: 1, h0: 0.0027, h1: 420, h2: 1, rain: 1, fog: 0.35, dark: 0.75, wx: 5.0, wz: 2.2 }
  }, KEYS = Object.keys(K.clear), now = Object.assign({}, K.clear), from = Object.assign({}, now), at = 1, over = 1, pinned = false;
  W.KINDS = Object.keys(K);
  function turn(name, s) { var was = W.name; from = Object.assign({}, now); over = s == null ? 40 : s; at = 0; W.name = name; if (!over) { at = 1; now = Object.assign({}, K[name]); W.wet = now.rain ? 1 : 0; put(); if (RP.Sky.jump) RP.Sky.jump(); } if (was !== name) RP.emit('weather', name); }
  W.set = function (name, s) { if (!K[name]) return; pinned = true; if (W.name !== name || s === 0) turn(name, s); };
  W.free = function (s) { pinned = false; plan(s); };
  // the first day stays fair until the evening, and the first rain comes in its night; after that it is drawn from the day and the hour
  W.PLAN = function (day, h) {
    var s = Math.floor(h / 4), k = RP.M.rng(day * 131 + s * 977 + 11)(); if (day <= 1) return s < 5 ? 'clear' : 'cloudy'; if (day === 2 && s < 2) return s ? 'cloudy' : 'rain';
    return k < 0.50 ? 'clear' : k < 0.72 ? 'cloudy' : k < 0.82 ? (h < 9 ? 'fog' : 'cloudy') : k < 0.94 ? 'rain' : 'storm';
  };
  function plan(s) { var n = W.PLAN(RP.Clock.day, RP.Clock.h); if (n !== W.name) turn(n, s == null ? 60 : s); }
  function put() {
    var C = RP.Sky.cloud; C.cover = now.cover; C.dens = now.dens; C.base = now.base; C.thick = now.thick; C.high = now.high; C.gloom = now.gloom;
    W.haze[0] = now.h0; W.haze[1] = now.h1; W.haze[2] = now.h2; W.rain = now.rain; W.fog = now.fog; W.dark = now.dark; W.wind[0] = now.wx; W.wind[1] = now.wz;
  }
  W.grade = function (L) { var g = now.gloom; L.sat *= 1 - 0.10 * g; L.vig += 0.04 * g; L.lift += 0.1 * g; };

  // ------------------------------------------------------------------ lightning
  var next = 6, t0 = -9, time = 0, n = 0, bolt, boltG;
  function strike() {
    var a = RP.M.hash2(n, 3), b = RP.M.hash2(n, 8), d = 500 + 5000 * b * b; n++; t0 = time; W.near = 1 - 0.55 * b; next = time + 7 + 15 * RP.M.hash2(n, 21);
    RP.emit('lightning', { d: d, delay: d / 343 });
    if (d < 3200 && bolt) {   // the bolt itself: a jagged ribbon from the cloud down, with two arms
      var p = boltG.attributes.position.array, i = 0, r = 7, rnd = function () { r += 1.37; return RP.M.hash2(n, r) - 0.5; }, seg = function (x, y, m, step, w, lean) { for (var j = 0; j < m; j++) { var x2 = x + (rnd() * 1.5 + lean) * step, y2 = y - step * (0.7 + 0.3 * rnd()), w2 = w * (1 - 0.6 / m); [x - w, y, x + w, y, x2 - w2, y2, x2 - w2, y2, x + w, y, x2 + w2, y2].forEach(function (v, q) { p[i++] = v; if (q % 2) p[i++] = 0; }); if (j === 6 || j === 13) forks.push([x2, y2]); x = x2; y = y2; w = w2; } }, forks = [];
      seg(0, 1, 24, 0.046, 0.0035, 0); forks.forEach(function (f, q) { seg(f[0], f[1], 8, 0.036, 0.0016, q ? -0.7 : 0.7); }); boltG.setDrawRange(0, i / 3); boltG.attributes.position.needsUpdate = true;
      bolt.userData.az = a * 6.283; bolt.userData.el = 0.10 + 0.28 * Math.min(1, 900 / d); bolt.userData.on = true;
    } else if (bolt) bolt.userData.on = false;
  }
  W.strike = strike;
  function flash() { var t = time - t0; if (t > 0.9) return 0; return (t < 0.07 ? 1 : t < 0.13 ? 0.12 : t < 0.19 ? 0.75 : 0.45 * Math.exp(-(t - 0.19) * 7)) * W.near; }

  // ------------------------------------------------------------------ what falls
  var rain, splash, drip, dripG, U, NR, NP, last = new T.Vector3(), vel = new T.Vector3(), dripAt = -9;
  function quads(n, w, seed) { var g = new T.InstancedBufferGeometry(), a = new Float32Array(n * 4), r = RP.M.rng(seed), i; for (i = 0; i < a.length; i++) a[i] = r(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aS', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = 0; return g; }

  // What keeps the rain off below the roofs' own picture: 48 m round the camera, a quarter of a metre a cell, made anew every few metres while it
  // rains. Red: the top of a solid thing (32 m at most, an eighth a step) · green and blue: a tree's crown, its top and its underside
  var CN = 192, CC = 0.25, cov = new Uint8Array(CN * CN * 4), covT, covU = W.coverU = { tCov: { value: null }, uCov: { value: new T.Vector3(0, 0, 0) } }, covX = 1e9, covZ = 0, covAt = -9, edges = [];
  // roofs on posts, by the model's name: along the wall or bench from, to; out from, to; how high (and at the front)
  var ROOFS = null, SHAPES = { shed: [0, 3, 0, 2.75, 2.9], canopy: [-1.15, 1.15, 0, 3.6, 2.9], awn0: [-2.5, 2.5, 0, 1.25, 0, -0.72], awn1: [-2.5, 2.5, 0, 1.25, 0, -0.72], ssteel: [-1.5, 1.5, 0, 3, 2.75], shelter: [-2.3, 2.3, -0.77, 0.87, 2.62], shelterBare: [-2.3, 2.3, -0.77, 0.87, 2.62], newsstand: [-1.92, 1.92, -1.17, 1.17, 2.7], bistro2: [-1, 1, -1, 1, 2.35], bistro3: [-1, 1, -1, 1, 2.35] };
  function slab(x, z, sn, c, a, b, d0, d1, y0, y1) {   // sn, c: the way out from the wall; y0 at d0, y1 at d1
    var X = [], Z = [], i, j; [[a, d0], [b, d0], [b, d1], [a, d1]].forEach(function (q) { X.push(x + sn * q[1] + c * q[0]); Z.push(z + c * q[1] - sn * q[0]); });
    var i0 = Math.max(0, Math.floor((Math.min.apply(0, X) - covX) / CC)), i1 = Math.min(CN - 1, Math.ceil((Math.max.apply(0, X) - covX) / CC)), j0 = Math.max(0, Math.floor((Math.min.apply(0, Z) - covZ) / CC)), j1 = Math.min(CN - 1, Math.ceil((Math.max.apply(0, Z) - covZ) / CC));
    for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) {
      var dx = covX + (i + 0.5) * CC - x, dz = covZ + (j + 0.5) * CC - z, u = dx * sn + dz * c, v = dx * c - dz * sn; if (u < d0 - 0.05 || u > d1 + 0.05 || v < a - 0.05 || v > b + 0.05) continue;
      var h = Math.min(255, Math.max(1, Math.round((y0 + (y1 - y0) * (u - d0) / (d1 - d0)) * 8))), o = (j * CN + i) * 4; if (h > cov[o]) cov[o] = h;
    }
  }
  function crown(x, z, w, lo, hi) {
    var n = Math.ceil(w / CC), ci = Math.floor((x - covX) / CC), cj = Math.floor((z - covZ) / CC), i, j; for (j = Math.max(0, cj - n); j <= Math.min(CN - 1, cj + n); j++) for (i = Math.max(0, ci - n); i <= Math.min(CN - 1, ci + n); i++) {
      var dx = covX + (i + 0.5) * CC - x, dz = covZ + (j + 0.5) * CC - z, q = (dx * dx + dz * dz) / (w * w); if (q > 1) continue; q = Math.sqrt(1 - q); var m = lo + (hi - lo) * 0.4, o = (j * CN + i) * 4, t = Math.min(255, Math.round((m + (hi - m) * q) * 8)), b = Math.min(255, Math.max(1, Math.round((m - (m - lo) * q) * 8)));
      if (t > cov[o + 1]) cov[o + 1] = t; if (!cov[o + 2] || b < cov[o + 2]) cov[o + 2] = b;
    }
  }
  function edge(x, z, sn, c, a, b, d, y) { d -= 0.24; edges.push(x + sn * d + c * a, z + c * d - sn * a, x + sn * d + c * b, z + c * d - sn * b, y, (Math.abs(x * 7 + z * 13) | 0) % 97, 0, 0); }   // (the drip hangs 0.24 m before its line)
  function cover(c) {
    var P = RP.Pool, S = RP.Shops && RP.Shops.sets, k, i, sn, cs, H = CN * CC / 2; covX = Math.floor(c.x - H); covZ = Math.floor(c.z - H); cov.fill(0); edges.length = 0;
    if (P && P.near && P.id) {
      if (!ROOFS) { ROOFS = {}; for (k in SHAPES) if (P.id[k] != null) ROOFS[P.id[k]] = SHAPES[k]; }
      P.near(c.x, c.z, H * 1.42 + 6, function (s, n) {
        var a = s.a, w = n * P.N, M = P.models[a[w + 7]], q = ROOFS[a[w + 7]], y = a[w + 1], f = a[w + 4], g = a[w + 5], y1; sn = Math.sin(a[w + 3]); cs = Math.cos(a[w + 3]);
        if (q) { y1 = y + (q[5] == null ? q[4] : q[5]) * g; slab(a[w], a[w + 2], sn, cs, q[0] * f, q[1] * f, q[2] * f, q[3] * f, y + q[4] * g, y1); if (q[2] === 0) edge(a[w], a[w + 2], sn, cs, q[0] * f, q[1] * f, q[3] * f, y1 - 0.2); } else if (M.w && M.H > 3) crown(a[w], a[w + 2], M.w * f * 0.92, y + M.H * g * 0.28, y + M.H * g);
      });
    }
    for (k in S) { var t = S[k], A = t.signs; if (!A || Math.abs(t.x - c.x) > 170 || Math.abs(t.z - c.z) > 170) continue; for (i = 0; i < A.length; i += 20) if (A[i + 7] > 1.5 && Math.abs(A[i] - c.x) < H + 4 && Math.abs(A[i + 2] - c.z) < H + 4) {
      sn = Math.sin(A[i + 3]); cs = Math.cos(A[i + 3]); slab(A[i], A[i + 2], sn, cs, -A[i + 4] / 2, A[i + 4] / 2, 0, A[i + 6], A[i + 1] + A[i + 5], A[i + 1] + 0.2); edge(A[i], A[i + 2], sn, cs, -A[i + 4] / 2, A[i + 4] / 2, A[i + 6], A[i + 1]); } }
    var D = RP.Collide && RP.Collide.decks || [], b;   // under a viaduct or a bridge it is dry, too
    for (i = 0; i < D.length; i++) { b = D[i]; if (b.kind !== 'deck' || b.y0 < 2 || Math.abs(b.x - c.x) > H + b.r || Math.abs(b.z - c.z) > H + b.r) continue; slab(b.x, b.z, b.s, b.c, -b.hx, b.hx, -b.hz, b.hz, b.ramp[0], b.ramp[1]); }
    covT.needsUpdate = true; covU.uCov.value.set(covX, covZ, 1); covAt = time;
  }
  W.cover = function (x, z) { var i = Math.floor((x - covX) / CC), j = Math.floor((z - covZ) / CC), o = (j * CN + i) * 4; return i < 0 || j < 0 || i >= CN || j >= CN || !covU.uCov.value.z ? null : { solid: cov[o] / 8, top: cov[o + 1] / 8, under: cov[o + 2] / 8 }; };
  W.init = function () {
    covT = covU.tCov.value = new T.DataTexture(cov, CN, CN, T.RGBAFormat, T.UnsignedByteType); covT.minFilter = covT.magFilter = T.NearestFilter; covT.generateMipmaps = false; covT.needsUpdate = true;
    var q = R.qname, S = RP.Sky, L = RP.CityLight; NR = q === 'high' ? 16000 : q === 'low' ? 4500 : 10000; NP = q === 'high' ? 2200 : q === 'low' ? 500 : 1300;
    U = { uT: { value: 0 }, uW: { value: new T.Vector3() }, uV: { value: new T.Vector3() }, uPx: { value: 0.002 }, uK: { value: 0 }, uFl: { value: 0 } };
    var HEAD = '#define USE_FOG\n' + S.HAZE_GLSL + '\n' + S.ROOM_GLSL + '\n' + L.GLSL + '\nuniform float uT; uniform vec3 uW; uniform vec3 uV; uniform float uPx; uniform float uK; uniform float uFl;\n';
    var KEEP = 'uniform sampler2D tCov; uniform vec3 uCov; vec3 cover(vec2 p){ ivec2 i = ivec2(floor((p - uCov.xy) * 4.0)); return uCov.z < 0.5 || min(i.x, i.y) < 0 || max(i.x, i.y) > 191 ? vec3(0.0) : texelFetch(tCov, i, 0).rgb * 31.875; }\n';
    var END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
    var make = function (g, vs, fs, name) { var m = new T.ShaderMaterial({ uniforms: Object.assign({}, S.share(), L.U, U, covU), vertexShader: HEAD + KEEP + vs, fragmentShader: fs + END, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide }); m.customProgramCacheKey = function () { return 'gb-' + name; }; var o = new T.Mesh(g, m); o.name = name; o.frustumCulled = false; o.visible = false; o.renderOrder = 9; R.scene.add(o); return o; };
    // colours leave multiplied by how much they cover, so they can add light and hide a little at once
    var LIT = 'vec3 lit(vec3 p){ vec3 L = cityLamps(p, vec3(0.0, 1.0, 0.0)); L *= mix(0.16, 0.85, smoothstep(0.06, 0.55, dot(L, vec3(0.3, 0.5, 0.2)))); return uSkyC * 0.55 * citySky(p, vec3(0.0)) + uSunC * 0.05 + L + uFl * vec3(0.8, 0.9, 1.1); }\n';
    rain = make(quads(NR, 1, 11), LIT + 'attribute vec4 aS; varying vec4 vC; varying vec2 vQ; void main(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = position.xy; vC = vec4(0.0); if (fract(aS.w * 7.0) > uK) return;' +
      ' bool far = aS.w > 0.5; vec3 B = far ? vec3(44.0, 22.0, 44.0) : vec3(16.0, 11.0, 16.0); vec3 v = vec3(uW.x, -8.0 - 3.0 * fract(aS.w * 31.0), uW.z) * (0.9 + 0.2 * fract(aS.w * 53.0));' +
      ' vec3 p = mod(aS.xyz * B + v * uT - cameraPosition, B) - 0.5 * B + cameraPosition; if (cityH(p.xz, 0.0) > p.y + 0.2 || p.y < -0.3) return; if (roomLight(p) < 0.97) return; vec3 cv = cover(p.xz); if (p.y < cv.r || p.y < cv.g && fract(aS.w * 97.0) > 0.35) return;' +
      ' vec3 s = (v - uV) * 0.030, e = p - cameraPosition; float d = length(e); if (d < 0.6) return; vec3 side = normalize(cross(s, e) + 1e-5); float w0 = far ? 0.0022 : 0.0010, w = max(w0, d * uPx * 0.55);' +
      ' vec3 q = p + s * (position.y - 0.5) + side * w * position.x; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); float a = min(1.0, w0 / w * 1.6) * 0.34 * smoothstep(0.6, 2.0, d) * (1.0 - smoothstep(0.35, 0.5, length(e / B)));' +
      ' vC = vec4(lit(p) * 1.25 * a * (1.0 - hazeOver(e)), a * 0.35); }',
      'varying vec4 vC; varying vec2 vQ; void main(){ float k = (1.0 - vQ.x * vQ.x) * smoothstep(0.0, 0.25, vQ.y) * smoothstep(1.0, 0.75, vQ.y); gl_FragColor = vC * k;', 'rain');
    splash = make(quads(NP, 1, 23), LIT + 'attribute vec4 aS; varying vec4 vC; varying vec3 vQ; float h1(float n){ return fract(sin(n * 91.17) * 43758.5); } void main(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec4(0.0); vQ = vec3(0.0); if (fract(aS.w * 7.0) > uK) return;' +
      ' float t = uT * (3.2 + aS.w) + aS.z * 17.0, n = floor(t), f = t - n; vec2 B = vec2(26.0), s = fract(aS.xy + vec2(h1(n + aS.x * 40.0), h1(n + 7.0 + aS.y * 40.0))) * B; vec3 p; p.xz = mod(s - cameraPosition.xz, B) - 0.5 * B + cameraPosition.xz; float h = cityH(p.xz, 0.0); p.y = h > 0.5 ? h : 0.0; vec3 cv = cover(p.xz); p.y = max(p.y, cv.r); if (p.y < cv.g && fract(aS.w * 97.0) > 0.35) return; if (p.y > cameraPosition.y) return; if (roomLight(p + vec3(0.0, 0.3, 0.0)) < 0.97) return;' +
      ' vec3 e = p - cameraPosition; float d = length(e), r = 0.010 + 0.030 * sqrt(f) * (0.5 + 0.9 * aS.z); if (d < 0.7) return; vec3 side = normalize(vec3(-e.z, 0.0, e.x)); vQ = vec3(position.x, position.y, f); vec3 q = p + side * position.x * r + vec3(0.0, position.y * r * 1.1, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);' +
      ' float a = (1.0 - f) * 0.45 * min(1.0, r / (d * uPx * 1.5)) * (1.0 - smoothstep(9.0, 13.0, length(e.xz))); vC = vec4(lit(p + vec3(0.0, 0.2, 0.0)) * a, a * 0.5); }',
      'varying vec4 vC; varying vec3 vQ; void main(){ float x = abs(vQ.x), k = smoothstep(0.28, 0.0, abs(vQ.y - x * x * 0.9)) * smoothstep(1.0, 0.7, x) * (0.5 + 0.5 * sin(vQ.x * 11.0)) + smoothstep(0.22, 0.0, vQ.y) * (1.0 - x * x) * 0.8 + smoothstep(0.10, 0.0, x) * smoothstep(1.0, 0.2, vQ.y) * 0.5; gl_FragColor = vC * min(k, 1.0);', 'splash');
    // the drip from the signs of shops: one sheet along each wall, on which drops fall
    dripG = quads(1, 1, 5); dripG.deleteAttribute('aS'); dripG.instanceCount = 0;
    drip = make(dripG, LIT + 'attribute vec4 aA; attribute vec4 aB; varying vec4 vC; varying vec3 vQ; void main(){ vec2 d = aA.zw - aA.xy; float l = max(length(d), 0.01); d /= l; float s = (position.x * 0.5 + 0.5) * l; vec3 p = vec3(aA.x + d.x * s + d.y * 0.24, position.y * aB.x, aA.y + d.y * s - d.x * 0.24); vQ = vec3(s + aB.y * 3.0, aB.x - p.y, l); vec3 e = p - cameraPosition; float n = length(e); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); vC = vec4(lit(p + vec3(d.y, 0.0, -d.x)), 1.0 - smoothstep(18.0, 34.0, n)); }',
      'uniform float uT; uniform float uK; varying vec4 vC; varying vec3 vQ; float h1(float n){ return fract(sin(n * 91.17) * 43758.5); } void main(){ float c = floor(vQ.x / 0.13), r = h1(c), on = step(r, 0.45 * uK); if (on < 0.5 || vC.a <= 0.0) discard; float t = fract(uT * (0.55 + 0.6 * h1(c + 3.0)) + r * 9.0) * 1.6, y = 4.9 * t * t, v = 0.05 + 9.8 * t * 0.022, x = (fract(vQ.x / 0.13) - 0.3 - 0.4 * h1(c + 8.0)) * 0.13, w = max(0.004, fwidth(vQ.x) * 0.6), k = smoothstep(w, 0.0, abs(x)) * smoothstep(y - v, y, vQ.y) * step(vQ.y, y) * min(1.0, 0.006 / w); if (k * vC.a < 0.03) discard; gl_FragColor = vec4(vC.rgb * 1.3, 0.4) * k * vC.a;', 'drip');
    boltG = new T.BufferGeometry(); boltG.setAttribute('position', new T.BufferAttribute(new Float32Array(40 * 18), 3));
    bolt = new T.Mesh(boltG, new T.ShaderMaterial({ uniforms: { uA: { value: 0 } }, vertexShader: 'void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.99995; }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(vec3(5.0, 5.6, 8.0) * uA, 1.0);' + END, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    bolt.frustumCulled = false; bolt.visible = false; bolt.renderOrder = -9; bolt.name = 'bolt'; R.scene.add(bolt); put();
  };
  function drips(p) {   // the shop walls within reach (night.js reads them out of the tiles)
    var C = RP.City.tiles, k, v = [], i; for (k in C) { var t = C[k]; if (!t.night || Math.abs(t.x0 + 128 - p.x) > 170 || Math.abs(t.z0 + 128 - p.z) > 170) continue; var a = t.night.shops; for (i = 0; i < a.length; i += 8) if (Math.abs((a[i] + a[i + 2]) / 2 - p.x) < 45 && Math.abs((a[i + 1] + a[i + 3]) / 2 - p.z) < 45) { var m = W.cover((a[i] + a[i + 2]) / 2 + (a[i + 3] - a[i + 1]) * 0.24 / Math.max(0.1, Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1])), (a[i + 1] + a[i + 3]) / 2 - (a[i + 2] - a[i]) * 0.24 / Math.max(0.1, Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1]))); if (m && m.solid > 0) continue; v.push(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 7] - 0.2, a[i + 6] % 97, 0, 0); } }
    for (i = 0; i < edges.length; i++) v.push(edges[i]);
    dripG.dispose(); var b = new T.InstancedInterleavedBuffer(new Float32Array(v), 8); dripG.setAttribute('aA', new T.InterleavedBufferAttribute(b, 4, 0)); dripG.setAttribute('aB', new T.InterleavedBufferAttribute(b, 4, 4)); dripG.instanceCount = v.length / 8;
  }
  // before the sky looks at it (order 4); the camera has its place of the frame before, which is near enough
  W.frame = function (dt) {
    time += dt; if (at < 1) { at = Math.min(1, at + dt / Math.max(0.01, over)); var k = at * at * (3 - 2 * at), b = K[W.name], i; for (i = 0; i < KEYS.length; i++) now[KEYS[i]] = from[KEYS[i]] + (b[KEYS[i]] - from[KEYS[i]]) * k; put(); }
    if (now.rain > 0.02) W.wet = Math.min(1, W.wet + dt * (0.012 + 0.030 * now.rain)); else W.wet = Math.max(0, W.wet - dt / 240); RP.Night.U.uNK.value[2] = W.wet;
    if (W.name === 'storm' && at > 0.7) { if (next < time - 60) next = time + 4; if (time > next) strike(); } W.flash = flash();
    var u = RP.Facade.U.uRain; if (u) u.value = now.rain; if (!rain) return;
    var c = R.camera, on = now.rain > 0.02; rain.visible = splash.visible = on; drip.visible = on || W.wet > 0.75;
    if ((on || W.wet > 0.02) && (Math.abs(c.position.x - covX - 24) > 2.5 || Math.abs(c.position.z - covZ - 24) > 2.5 || time - covAt > 2)) { cover(c.position); if (on) dripAt = -9; }
    if (on || drip.visible) {
      if (dt > 0) { vel.copy(c.position).sub(last).divideScalar(dt); if (vel.lengthSq() > 3600) vel.set(0, 0, 0); U.uV.value.lerp(vel, Math.min(1, dt * 8)); }
      U.uT.value = (U.uT.value + dt) % 3600; var g = 1 + 0.25 * Math.sin(time * 0.7) + 0.15 * Math.sin(time * 1.9); U.uW.value.set(now.wx * g, 0, now.wz * g); U.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / Math.max(200, R.renderer.domElement.height); U.uK.value = on ? now.rain : 0.35; U.uFl.value = W.flash;
      rain.geometry.instanceCount = NR; splash.geometry.instanceCount = NP;
      if (time - dripAt > 1.5) { dripAt = time; drips(c.position); }
    }
    last.copy(c.position);
    bolt.visible = !!bolt.userData.on && W.flash > 0.02; if (bolt.visible) { var a = bolt.userData.az, s = 700; bolt.position.set(c.position.x + Math.cos(a) * s, c.position.y, c.position.z + Math.sin(a) * s); bolt.scale.setScalar(s * bolt.userData.el * 1.25); bolt.rotation.set(0, -a - Math.PI / 2, 0); bolt.material.uniforms.uA.value = W.flash; }
  };
  RP.on('hour', function () { if (!pinned) plan(); });
  RP.sys.add('weather', { order: 4, init: W.init, frame: W.frame });
})();
