/*
 * The sea (RP.Sea): a grid that follows the camera with a slow swell in the vertex shader (Medium and High; S.height
 * gives the same swell to floating things), and one shader:
 *
 *   waves     three scales of one tiling picture of wind waves, drawn once at start-up: slopes, and slopes squared.
 *             Shrunk into the distance the slopes average away, and what they averaged (their spread) roughens the
 *             water instead: far water mirrors a higher, bluer part of the sky and the sun widens into a glitter path
 *   mirror    the photographed sky (RP.Sky), and near a coast the coast: the reflected ray is walked over the land's
 *             heights, so cliffs darken the water below them (Medium and High)
 *   body      sunlight that went in and came back: pale turquoise over a shallow bottom, deep blue offshore, by the
 *             depth from the land's heights
 *   foam      where the swell meets the shore and the rocks
 *   wake      behind a moving boat: its way is drawn as a band into a small picture of the water seen from above (foam,
 *             and how high its waves stand), which the shader lays on the water (S.wake, called by vehicles.js)
 *
 * RP.Sea.update runs every frame, so it also drives the map's chunk streaming (RP.B.stream, RP.Flora.stream).
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, M = RP.M;
  var S = RP.Sea = { pools: [] };
  var WAVES = [   // the swell: direction x, z, wavelength m, amplitude m
    [0.8, 0.6, 38, 0.22], [0.3, 0.95, 21, 0.13], [-0.5, 0.86, 13, 0.07], [0.95, -0.3, 8, 0.035]
  ];
  S.height = function (x, z, t) {
    if (!R.q || R.q.sea === 0) return 0;
    var y = 0;
    for (var i = 0; i < WAVES.length; i++) {
      var w = WAVES[i], k = 2 * Math.PI / w[2], c = Math.sqrt(9.8 / k), l = Math.hypot(w[0], w[1]);
      y += w[3] * Math.sin(k * ((w[0] * x + w[1] * z) / l) - c * k * t * 0.25);
    }
    return y;
  };
  // a hull lying at (x, z), hl half its length and hw half its width: how high the swell lifts it and how it tilts it
  S.t = 0;
  S.ride = function (x, z, yaw, hl, hw, out) {
    var s = Math.sin(yaw), c = Math.cos(yaw), t = S.t, bow = S.height(x + s * hl, z + c * hl, t), aft = S.height(x - s * hl, z - c * hl, t), l = S.height(x + c * hw, z - s * hw, t), r = S.height(x - c * hw, z + s * hw, t);
    out.y = (bow + aft + l + r) / 4; out.pitch = Math.atan2(aft - bow, 2 * hl); out.roll = Math.atan2(l - r, 2 * hw); return out;
  };

  S.repaint = function () { var u = S.mat && S.mat.uniforms.tWave; if (u) { u.value.dispose(); u.value = wavePicture(R.q.sea ? 512 : 256); } };   // (R.repaint)

  // the tiling picture of wind waves: sixty waves that all fit the tile a whole number of times, most of them running
  // with the wind, longer ones higher. red, green: slope along x and z; blue: slope squared; alpha: height (0..1)
  function wavePicture(N) {
    var r = M.rng(77), w = [], i, a, k, kx, ky;
    while (w.length < 60) {
      k = 2 + 34 * Math.pow(r(), 1.7); a = 0.95 + (r() + r() + r() - 1.5) * 1.5;
      kx = Math.round(Math.cos(a) * k); ky = Math.round(Math.sin(a) * k); if (!kx && !ky) continue;
      w.push([kx, ky, r() * 6.283, Math.pow(Math.hypot(kx, ky), -1.75)]);
    }
    var sum = 0; for (i = 0; i < 60; i++) { k = Math.hypot(w[i][0], w[i][1]); sum += Math.pow(k * w[i][3], 2) / 2; }   // so the slopes' spread is 1 and the caller scales it
    var s = 1 / Math.sqrt(sum), rt = new T.WebGLRenderTarget(N, N, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: Math.min(8, R.aniso || 4) });
    var m = new T.ShaderMaterial({
      uniforms: { w: { value: w.map(function (v) { return new T.Vector4(v[0], v[1], v[2], v[3] * s); }) } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'precision highp float; varying vec2 vUv; uniform vec4 w[60]; void main(){ vec2 g = vec2(0.0); float h = 0.0; for (int i = 0; i < 60; i++) { float p = 6.2831853 * dot(w[i].xy, vUv) + w[i].z; g += w[i].xy * w[i].w * cos(p); h += w[i].w * sin(p); } gl_FragColor = vec4(g, dot(g, g), 0.5 + h * 1.2); }'
    });
    var q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene(), cam = new T.Camera(); q.frustumCulled = false; sc.add(q);
    var was = R.renderer.getRenderTarget(); R.renderer.setRenderTarget(rt); R.renderer.render(sc, cam); R.renderer.setRenderTarget(was);
    q.geometry.dispose(); m.dispose();
    return rt.texture;
  }

  // the net of light that ripples throw on a shallow bottom, as a tiling picture: a fine grid of sunbeams goes through a field of small waves, every
  // beam bends where it enters the water and is counted where it lands. A sixth of full = as bright as under still water
  function netPicture() {
    var n = 256, g = 512, r = M.rng(21), C = new Float32Array(g), dx = new Float32Array(g * g), dz = new Float32Array(g * g), sum = new Float32Array(n * n), px = new Uint8Array(n * n), i, j, q, k, m, x, z, a, b, u, v, c = 0;
    for (i = 0; i < g; i++) C[i] = Math.cos(i / g * 6.2831853);
    while (c < 26) {
      x = Math.round((r() * 2 - 1) * 8); z = Math.round((r() * 2 - 1) * 8); k = Math.hypot(x, z); if (k < 1.5 || k > 8) continue; c++; a = r() * g | 0; b = 3.9 * Math.pow(k, -1.6) * (0.6 + 0.8 * r());
      for (j = 0, m = 0; j < g; j++) for (i = 0, q = a + z * j & g - 1; i < g; i++, m++, q = q + x & g - 1) { dx[m] += C[q] * b * x; dz[m] += C[q] * b * z; }
    }
    for (j = 0, m = 0; j < g; j++) for (i = 0; i < g; i++, m++) {
      x = i / 2 + dx[m] + n; z = j / 2 + dz[m] + n; a = x | 0; b = z | 0; u = x - a; v = z - b; a &= n - 1; q = a + 1 & n - 1; k = (b + 1 & n - 1) * n; b = (b & n - 1) * n;
      sum[b + a] += (1 - u) * (1 - v); sum[b + q] += u * (1 - v); sum[k + a] += (1 - u) * v; sum[k + q] += u * v;
    }
    for (i = 0; i < px.length; i++) px[i] = Math.min(255, sum[i] / 4 * 42.5 + 0.5);
    var t = new T.DataTexture(px, n, n, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, R.aniso || 4); t.needsUpdate = true; return t;
  }
  // two of them drifting through each other, lit where both are: 1 on average, up to about 6 in the lines
  var NET = 'float net(vec2 p, float t){ return min(texture2D(tNet, p * 0.37 + t * vec2(0.021, 0.013)).r, texture2D(tNet, vec2(p.y, -p.x) * 0.31 + t * vec2(-0.015, 0.019)).r) * 9.6; }';

  // ------------------------------------------------------------------ wakes
  // A boat leaves two lines of points, where its bow and its stern have been. From the bow two waves run along the hull
  // and then spread out behind it, breaking white; behind the stern lies the water its screw has churned.
  var TR = [], WK = null, WSIZE = 104, WN = 70, WTR = 2, WROWS = WTR * 2 * (WN + 3);
  function follow(o, x, z, k) {
    var L = o.P, l = L[L.length - 1], d = l ? Math.hypot(x - l.x, z - l.z) : 0;
    if (!l || d > 1.1 && k) { if (d > 6) L.length = 0; L.push({ x: x, z: z, t: S.t, k: k, s: l ? l.s + d : 0 }); if (L.length > WN) L.shift(); d = 0; l = L[L.length - 1]; }
    o.x = x; o.z = z; o.k = k; o.s = l.s + d;
  }
  S.wake = function (v) {   // every simulation step, for a boat under way
    var tr = v.trail, k = M.clamp((Math.abs(v.v) - 1.5) / 8, 0, 1), s = Math.sin(v.yaw), c = Math.cos(v.yaw), hl = v.ty.len / 2;
    if (!tr) { if (!k || TR.length >= WTR) return; tr = v.trail = { v: v, len: v.ty.len, hw: v.ty.wid / 2, lines: [{ P: [] }, { P: [], stern: true }] }; TR.push(tr); }
    follow(tr.lines[0], v.pos.x + s * hl * 0.8, v.pos.z + c * hl * 0.8, k); follow(tr.lines[1], v.pos.x - s * hl * 0.96, v.pos.z - c * hl * 0.96, k);
  };
  S.calm = function () { TR.forEach(function (tr) { tr.v.trail = null; }); TR.length = RINGS.length = 0; };
  // something struck the water there: it leaves a patch of froth and ripples run out from it (k: how hard, 1 for a
  // person jumping in)
  var RINGS = [], RMAX = 16, RLIFE = 3;
  S.ring = function (x, z, k) { if (RINGS.length >= RMAX) RINGS.shift(); RINGS.push({ x: x, z: z, k: k, t: S.t }); };
  function wakes() {
    var U = S.mat.uniforms, i, j;
    for (i = TR.length - 1; i >= 0; i--) { var tr = TR[i]; tr.lines.forEach(function (o) { while (o.P.length && !(S.t - o.P[0].t >= 0 && S.t - o.P[0].t < 6.5)) o.P.shift(); }); if (!tr.lines[0].P.length || !tr.lines[1].P.length) { tr.v.trail = null; TR.splice(i, 1); } }
    for (i = RINGS.length - 1; i >= 0; i--) { var ag = S.t - RINGS[i].t; if (!(ag >= 0 && ag < RLIFE * Math.sqrt(Math.max(1, RINGS[i].k)))) RINGS.splice(i, 1); }
    if (!TR.length && !RINGS.length) { U.uWake.value.w = 0; return; }
    if (!WK) {
      var g = new T.BufferGeometry(), ix = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(WROWS * 6), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aQ', new T.BufferAttribute(new Float32Array(WROWS * 8), 4).setUsage(T.DynamicDrawUsage));
      for (i = 0; i < WROWS - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
      var m = new T.ShaderMaterial({ uniforms: { uW: { value: new T.Vector3() }, uB: { value: new T.Vector2() } }, side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
        vertexShader: 'attribute vec4 aQ; uniform vec3 uW; varying vec4 vQ; void main(){ vQ = aQ; gl_Position = vec4((position.xz - uW.xy) / uW.z * 2.0, 0.0, 1.0); }',
        fragmentShader: [   // vQ: metres off the middle, metres behind the bow (below 0: behind the stern), seconds old, how fast it was going (0 to 1); uB: the boat's length and half its width
          'varying vec4 vQ; uniform vec2 uB;', 'void main(){ float x = abs(vQ.x), s = vQ.y, a = vQ.z, foam, high;',
          '  if (s >= 0.0) { float w = 0.12 + min(uB.y * 1.06, s * 0.52) + max(0.0, s - uB.x * 0.55) * 0.17, e = (x - w) / (0.17 + 0.026 * s), arm = exp(-e * e); foam = arm * smoothstep(0.0, 1.2, s) * exp(-a / 1.25); high = arm * exp(-a / 2.4); }',
          '  else { float mid = smoothstep(0.0, 0.5, -s) * (1.0 - smoothstep(0.35, 1.0, x / (uB.y * 0.74 - 0.075 * s))); foam = mid * exp(-a / 2.6); high = mid * 0.3 * exp(-a / 1.5); }',
          '  gl_FragColor = vec4(vec2(foam, high) * vQ.w, 0.0, 1.0); }'].join('\n') });
      var b = new T.Mesh(g, m), sc = new T.Scene(); b.frustumCulled = false; sc.add(b);
      // the rings: a square each. vQ: metres from the middle, seconds old, how hard it was struck. In blue: the froth
      var rg = new T.BufferGeometry(), rx = []; rg.setAttribute('position', new T.BufferAttribute(new Float32Array(RMAX * 12), 3).setUsage(T.DynamicDrawUsage)); rg.setAttribute('aQ', new T.BufferAttribute(new Float32Array(RMAX * 16), 4).setUsage(T.DynamicDrawUsage)); for (i = 0; i < RMAX; i++) rx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); rg.setIndex(rx);
      var rm = m.clone(); rm.uniforms.uW = m.uniforms.uW; rm.fragmentShader = ['varying vec4 vQ; uniform vec3 uW;', 'void main(){ float r = length(vQ.xy), a = vQ.z, k = vQ.w, q = sqrt(max(k, 1.0)), m = min(1.0, 0.3 + 0.6 * k), end = 1.0 - smoothstep(0.7, 1.0, a / (3.0 * q));',
        '  float R = k * 0.16 + 0.55 * k / q * (1.0 - exp(-a * 2.6 / q)) + a * 0.10, e = (r - R) / (0.09 * q + 0.10 * a);',
        '  float froth = max((1.0 - smoothstep(R * 0.45, R * 1.08, r)) * exp(-a * 1.0 / q), 0.75 * exp(-e * e) * exp(-a * 1.7 / q));',
        '  float L = max(0.36 * q, uW.z * 0.0068), F = k * 0.16 + 0.95 * sqrt(q) * a, env = smoothstep(F - 3.4 * L, F - 1.3 * L, r) * (1.0 - smoothstep(F - 0.4 * L, F + 0.5 * L, r));',
        '  gl_FragColor = vec4(0.0, (0.5 + 0.5 * cos(6.2832 * (r - F) / L)) * env * exp(-a * 0.8 / q) * 0.15 * m * end, froth * m * end, 1.0); }'].join('\n');
      var rb = new T.Mesh(rg, rm); rb.frustumCulled = false; sc.add(rb);
      WK = { g: g, m: m, b: b, rg: rg, rb: rb, sc: sc, cam: new T.Camera(), rt: new T.WebGLRenderTarget(512, 512, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) }; U.tWake.value = WK.rt.texture;
    }
    var P = WK.g.attributes.position.array, Q = WK.g.attributes.aQ.array, n = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    function row(x, z, nx, nz, s, t, k) { var B = 2.2 + Math.abs(s) * 0.24; for (var e = -1; e < 2; e += 2) { P[n * 3] = x + nx * B * e; P[n * 3 + 2] = z + nz * B * e; Q[n * 4] = B * e; Q[n * 4 + 1] = s; Q[n * 4 + 2] = t; Q[n * 4 + 3] = k; n++; } }
    TR.forEach(function (tr) { tr.lines.forEach(function (h) {
      var L = h.P, sg = h.stern ? -1 : 1, nx = 0, nz = 0;
      for (j = L.length; j >= 0; j--) {   // from the boat back; the ends fade to nothing, so one line's band may follow another's in the same strip
        var a = j === L.length ? h : L[j], q = j ? L[j - 1] : a, o = j < L.length ? (j + 1 === L.length ? h : L[j + 1]) : a, dx = o.x - q.x, dz = o.z - q.z, l = Math.hypot(dx, dz), age = a === h ? 0 : S.t - a.t; if (l > 0.05) { nx = -dz / l; nz = dx / l; }
        if (a === h) row(a.x, a.z, nx, nz, sg * 0.001, 0, 0); row(a.x, a.z, nx, nz, sg * (h.s - a.s + 0.001), age, a.k); if (!j) row(a.x, a.z, nx, nz, sg * (h.s - a.s + 0.001), age, 0);
        x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); z0 = Math.min(z0, a.z); z1 = Math.max(z1, a.z);
      }
    }); });
    // rings alone are drawn in a finer picture, round the one nearest the camera
    var size = TR.length ? WSIZE : 34, tx = size / 512, U3 = WK.m.uniforms, was = R.renderer.getRenderTarget(), RP3 = WK.rg.attributes.position, RQ = WK.rg.attributes.aQ, eye = R.camera.position, nd = 1e9;
    if (!TR.length) RINGS.forEach(function (o) { var d = Math.hypot(o.x - eye.x, o.z - eye.z); if (d < nd) { nd = d; x0 = x1 = o.x; z0 = z1 = o.z; } });
    RINGS.forEach(function (o, i) { var q = Math.sqrt(Math.max(1, o.k)), B = o.k * 0.16 + 0.95 * Math.sqrt(q) * (S.t - o.t) + o.k * 0.6 / q + 0.8 * q; for (var e = 0; e < 4; e++) { var ex = e === 1 || e === 2 ? B : -B, ez = e > 1 ? B : -B; RP3.setXYZ(i * 4 + e, o.x + ex, 0, o.z + ez); RQ.setXYZW(i * 4 + e, ex, ez, S.t - o.t, o.k); } });
    RP3.needsUpdate = RQ.needsUpdate = true; WK.rg.setDrawRange(0, RINGS.length * 6); WK.rb.visible = RINGS.length > 0; WK.b.visible = TR.length > 0;
    U3.uW.value.set(Math.round((x0 + x1) / 2 / tx) * tx, Math.round((z0 + z1) / 2 / tx) * tx, size); if (TR.length) U3.uB.value.set(TR[0].len, TR[0].hw);
    WK.g.attributes.position.needsUpdate = WK.g.attributes.aQ.needsUpdate = true; WK.g.setDrawRange(0, (n / 2 - 1) * 6);
    R.renderer.setRenderTarget(WK.rt); R.renderer.render(WK.sc, WK.cam); R.renderer.setRenderTarget(was);
    U.uWake.value.set(U3.uW.value.x, U3.uW.value.y, size, 1);
  }

  // hf: the land's heights; reef: rocks standing in the water, [x, z, half size, top] four numbers each
  S.build = function (hf, reef) {
    var q = R.q.sea, seg = q === 2 ? 220 : q === 1 ? 150 : 12;   // (Low: no swell, so hardly any corners)
    // a square grid that is fine under the camera and stretches out past the horizon (16 km across)
    var g = new T.PlaneGeometry(2, 2, seg, seg); g.rotateX(-Math.PI / 2);
    var gp = g.attributes.position, INNER = 420, OUTER = 8000;
    for (var gi = 0; gi < gp.count; gi++) {
      var ux = gp.getX(gi), uz = gp.getZ(gi);
      gp.setX(gi, ux * INNER + Math.pow(Math.abs(ux), 4) * ux * (OUTER - INNER)); gp.setZ(gi, uz * INNER + Math.pow(Math.abs(uz), 4) * uz * (OUTER - INNER));
    }
    // the land's heights, for the water's depth and the coast it mirrors (half floats: phones can't smooth full ones)
    var data = new Uint16Array(hf.nx * hf.nz);
    for (var i = 0; i < data.length; i++) data[i] = T.DataUtils.toHalfFloat(hf.h[i]);
    for (i = 0; reef && i < reef.length; i += 4) {
      var rx = (reef[i] - hf.x0) / hf.cell, rz = (reef[i + 1] - hf.z0) / hf.cell, rr = reef[i + 2] / hf.cell * 0.9 + 0.35;
      for (var jz = Math.max(0, Math.ceil(rz - rr)); jz <= Math.min(hf.nz - 1, rz + rr); jz++) for (var jx = Math.max(0, Math.ceil(rx - rr)); jx <= Math.min(hf.nx - 1, rx + rr); jx++) { var o = jz * hf.nx + jx; data[o] = T.DataUtils.toHalfFloat(Math.max(hf.h[o], Math.min(reef[i + 3], 0.3))); }
    }
    var tex = new T.DataTexture(data, hf.nx, hf.nz, T.RedFormat, T.HalfFloatType);
    tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
    var u = Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), {
      uTime: { value: 0 }, tLand: { value: tex }, uHF: { value: new T.Vector4(hf.x0 - hf.cell / 2, hf.z0 - hf.cell / 2, hf.nx * hf.cell, hf.nz * hf.cell) },
      tWave: { value: wavePicture(q ? 512 : 256) }, tNet: { value: netPicture() }, uSwell: { value: q > 0 ? 1 : 0 }, uSunDir: { value: R.sunDir }, uSun: { value: new T.Color() }, uFill: { value: new T.Color() }, tWake: { value: null }, uWake: { value: new T.Vector4(0, 0, 1, 0) }
    });
    u.uHazeRing = RP.Sky.fogU; for (var k in RP.Sky.U) u[k] = RP.Sky.U[k];
    var wv = WAVES.map(function (w) { return 'vec4(' + w.map(function (n) { return n.toFixed(3); }).join(',') + ')'; });
    var mat = S.mat = new T.ShaderMaterial({
      uniforms: u, fog: true, transparent: true, depthWrite: true, defines: q > 0 ? { SEA_FINE: '' } : {},
      vertexShader: [
        'uniform float uTime; uniform float uSwell; varying vec3 vW; varying float vH;',
        '#include <fog_pars_vertex>',
        'const vec4 WV[4] = vec4[4](' + wv.join(',') + ');',
        'void main(){',
        '  vec4 w = modelMatrix * vec4(position, 1.0); vec3 p = w.xyz; float h = 0.0;',
        '  for (int i = 0; i < 4; i++) { vec4 q = WV[i]; float k = 6.2831/q.z; float c = sqrt(9.8/k);',
        '    float ph = k*dot(normalize(q.xy), p.xz) - c*k*uTime*0.25; h += q.w*sin(ph); }',
        '  h *= uSwell * (1.0 - smoothstep(150.0, 400.0, length(p.xz - cameraPosition.xz)));',   // (the grid is too coarse for it further out)
        '  w.y += h; vW = w.xyz; vH = h;',
        '  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;',
        '  #include <fog_vertex>',
        '}'
      ].join('\n'),
      fragmentShader: [
        RP.Sky.GLSL,
        'uniform float uTime; uniform sampler2D tLand; uniform sampler2D tWave; uniform vec4 uHF; uniform vec3 uSunDir; uniform vec3 uSun; uniform vec3 uFill; uniform sampler2D tWake; uniform vec4 uWake; varying vec3 vW; varying float vH;',
        '#include <fog_pars_fragment>', 'uniform sampler2D tNet;', NET,
        'float land(vec2 p){ vec2 uv = (p - uHF.xy) / uHF.zw; vec2 o = step(vec2(0.0), uv) * step(uv, vec2(1.0)); return mix(-40.0, texture2D(tLand, uv).r, o.x * o.y); }',
        'float cloud(vec2 p){ vec2 i = floor(p), f = p - i; i = mod(i, 289.0); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.71, 31.17)), dot(i + vec2(1.0, 0.0), vec2(12.71, 31.17)), dot(i + vec2(0.0, 1.0), vec2(12.71, 31.17)), dot(i + 1.0, vec2(12.71, 31.17)))) * 4375.85); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }',
        'void main(){',
        '  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;',
        // the waves: slope, and the spread of the slopes this pixel is too large to show
        '  vec2 p = vW.xz; float spread = 0.0016; vec2 sl = vec2(0.0); vec4 w;',
        '  w = texture2D(tWave, p * 0.0117 + uTime * vec2(-0.0052, -0.0071)); sl += w.xy * 0.055; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0030; float crest = w.a;',
        '  w = texture2D(tWave, vec2(p.y, -p.x) * 0.043 + uTime * vec2(-0.021, 0.009)); sl += vec2(-w.y, w.x) * 0.075; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0056;',
        '  #ifdef SEA_FINE',
        '  w = texture2D(tWave, p.yx * 0.19 + uTime * vec2(-0.047, -0.061)); sl += w.yx * 0.085; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0072;',
        '  #else',
        '  spread += 0.0072;',
        '  #endif',
        // a boat's wake: its waves tilt the water, its foam lies on it (further down)
        '  float fz = 0.0; if (uWake.w > 0.0) { vec2 q = (p - uWake.xy) / uWake.z + 0.5; if (q.x > 0.002 && q.x < 0.996 && q.y > 0.002 && q.y < 0.996) { vec4 c = texture2D(tWake, q); fz = max(c.r * 0.92, c.b); sl += (vec2(texture2D(tWake, q + vec2(0.002, 0.0)).g, texture2D(tWake, q + vec2(0.0, 0.002)).g) - c.g) * 1.3 * (104.0 / uWake.z); } }',
        '  vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y)); float rough = sqrt(spread);',
        '  float depth = max(0.0, vH - land(p));',
        // the mirror: seen from low down the wave sides turned toward us are what shows, so the ray goes up by the spread
        '  vec3 Nv = normalize(N + vec3(V.x, 0.0, V.z) * rough * 1.1 * (1.0 - V.y)); float cv = max(dot(Nv, V), 0.02);',
        '  float fres = 0.02 + 0.98 * pow(1.0 - cv, 5.0 * exp(-2.0 * rough)) / (1.0 + 16.0 * pow(rough, 1.5));',
        '  vec3 rf = reflect(-V, Nv); rf.y = abs(rf.y) + 0.01; rf = normalize(rf);',
        '  vec3 refl = skyAt(rf, 1.5 + rough * 22.0);',
        '  #ifdef SEA_FINE',
        '  { float hit = 0.0, top = 0.0, t = 5.0; for (int i = 0; i < 6; i++) { vec3 s = vW + rf * t; float h = land(s.xz); float k = clamp((h - s.y) * 0.25 + 0.5, 0.0, 1.0) * step(1.0, h); if (k > hit) { hit = k; top = h; } t *= 2.1; }',
        '    vec3 coast = (uSun * 0.35 + uFill) * mix(vec3(0.20, 0.185, 0.15), vec3(0.085, 0.10, 0.05), smoothstep(14.0, 70.0, top)); refl = mix(refl, coast, hit * 0.85); }',
        '  #endif',
        // what comes back out of the water: the bottom through it (red goes first), and the blue of the water itself
        '  float sh = sunMap(vW, 1.0, uSunDir.y) * bodyShade(vW, 0.04); vec3 lit = uSun * (max(uSunDir.y, 0.0) * sh) + uFill;',   // (cliffs, quays and houses lay their shade on it: sunmap.js; the launch and its driver too: shades.js)
        '  vec3 flo = lit; if (depth < 3.2 && dist < 70.0) flo += uSun * (max(uSunDir.y, 0.0) * sh * (net(p + sl * depth * 1.5, uTime) - 1.0) * smoothstep(0.0, 0.5, depth) * (1.0 - smoothstep(1.6, 3.2, depth)) * (1.0 - smoothstep(40.0, 70.0, dist)));',
        '  vec3 body = flo * (vec3(0.30, 0.285, 0.24) * exp(-vec3(0.62, 0.125, 0.10) * depth * 1.9) * smoothstep(0.0, 0.5, depth + 0.35)) + lit * (vec3(0.004, 0.030, 0.056) * (1.0 - exp(-depth * 0.22)));',
        '  body += lit * vec3(0.004, 0.045, 0.045) * smoothstep(0.45, 0.95, crest) * (1.0 - smoothstep(40.0, 260.0, dist));',   // light through the crests
        '  vec3 col = mix(body, refl, fres);',
        // the sun: how many of the little slopes in this pixel face just the right way
        '  vec3 H = normalize(uSunDir + V); vec2 hs = -H.xz / max(H.y, 0.05) - sl; float s2 = spread * 0.5 + 0.0009;',
        '  float gl = exp(-0.5 * dot(hs, hs) / s2) / (6.2832 * s2) * (0.02 + 0.98 * pow(1.0 - max(dot(H, V), 0.0), 5.0)) / (4.0 * pow(max(H.y, 0.2), 4.0) * max(V.y, 0.06));',
        '  col += uSun * (sh * min(gl * 0.55, 9.0));',
        // foam: a ragged edge that comes and goes with the swell, and a second, thinner line behind it
        '  float reach = 0.55 + 0.4 * sin(uTime * 0.9 + dot(p, vec2(0.21, 0.13)));',
        '  if (depth < 2.2) { float f1 = texture2D(tWave, p * 0.31 + uTime * 0.02).a, f2 = texture2D(tWave, p.yx * 0.83 - uTime * 0.03).a, lace = smoothstep(0.36, 0.62, f1 * 0.55 + f2 * 0.45);',
        '    float foam = (1.0 - smoothstep(0.0, reach, depth)) * (0.35 + 0.65 * lace) + (1.0 - smoothstep(0.0, 0.22, abs(depth - reach - 0.75))) * lace * 0.55;',
        '    col = mix(col, lit * 0.62, clamp(foam, 0.0, 0.92)); }',
        // froth, a wake's or a splash's: nearly solid while it is fresh, then the holes in it grow until only flecks and thin
        // streaks are left; the water under it is full of air, and paler
        '  if (fz > 0.01) { vec2 o = p * 2.9; o += vec2(cloud(o * 0.8 + 3.1), cloud(o * 0.8 + 47.7)) * 1.5; float f = 0.46 * (1.0 - abs(cloud(o) * 2.0 - 1.0)) + 0.32 * (1.0 - abs(cloud(o * 2.4 + 5.3) * 2.0 - 1.0)) + 0.22 * cloud(o * 6.7 + 9.1), T = 0.86 - fz * 0.72;',
        '    col = mix(col, lit * vec3(0.07, 0.20, 0.23), smoothstep(0.0, 0.7, fz) * 0.65); col = mix(col, lit * (0.30 + 0.36 * f), smoothstep(T, T + 0.22, f) * smoothstep(0.0, 0.15, fz) * 0.92); }',
        '  float alpha = mix(0.35, 1.0, smoothstep(0.0, 1.8, depth)); alpha = max(alpha, fres);',
        '  gl_FragColor = vec4(col, alpha);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '  #include <fog_fragment>',
        '}'
      ].join('\n')
    });
    S.step = INNER * 2 / seg;
    var m = S.mesh = new T.Mesh(g, mat);
    m.frustumCulled = false; m.renderOrder = 2;
    R.scene.add(m); S.pools.forEach(function (P) { makePool(P, u); });
    S.atmos();
    return m;
  };
  // A still pool (the villa's). Drawn whole by one shader: the floor and sides as they look through the water (bent,
  // tiled, with the light playing on them), lamps under the surface after dark, and a mirror of the sky, the land behind
  // and the buildings beside it, each a box [x, z, half width, half depth, top]
  S.pool = function (x, y, z, w, d, boxes) { S.pools.push([x, y, z, w, d, boxes || []]); RP.Kit.skip(12); };   // (12: what the old one drew from the map's stream)
  function makePool(P, u) {
    var v = Object.assign({}, u, { uP: { value: new T.Vector4(P[0], P[2], P[3] / 2, P[4] / 2) }, uLit: RP.MapTex.glowU, uBox: { value: new Float32Array(10) } });
    P[5].slice(0, 2).forEach(function (b, i) { for (var k = 0; k < 5; k++) v.uBox.value[i * 5 + k] = b[k]; });
    var m = new T.Mesh(new T.PlaneGeometry(P[3], P[4]).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: v, fog: true, transparent: true, defines: S.mat.defines,
      vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: [
        RP.Sky.GLSL,
        'uniform float uTime; uniform float uLit; uniform sampler2D tLand; uniform sampler2D tWave; uniform vec4 uHF; uniform vec4 uP; uniform float uBox[10]; uniform vec3 uSunDir; uniform vec3 uSun; uniform vec3 uFill; varying vec3 vW;',
        '#include <fog_pars_fragment>', 'uniform sampler2D tNet;', NET,
        'float land(vec2 p){ return texture2D(tLand, (p - uHF.xy) / uHF.zw).r; }',
        'void main(){',
        '  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec2 p = vW.xz;',
        '  vec4 a = texture2D(tWave, p * 0.083 + uTime * vec2(0.011, -0.008)), b = texture2D(tWave, vec2(-p.y, p.x) * 0.21 + uTime * vec2(-0.017, 0.013));',
        '  vec2 sl = a.xy * 0.010 + vec2(b.y, -b.x) * 0.012; vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y));',
        // down through the water to the floor, or to a side
        '  vec3 r = refract(-V, N, 0.752); float D = 0.62, t = D / max(-r.y, 0.05); vec2 q = p - uP.xy;',
        '  vec2 tw = (sign(r.xz) * uP.zw - q) * sign(r.xz) / (abs(r.xz) + 1e-4); float side = min(tw.x, tw.y); bool wall = side < t; t = min(t, max(side, 0.0));',
        '  vec3 h = vec3(q.x, 0.0, q.y) + r * t; vec2 e = wall ? (tw.x < tw.y ? h.zy : h.xy) : h.xz;',
        '  vec2 g = abs(fract(e * 4.0) - 0.5), fw = fwidth(e * 4.0); float line = clamp((0.05 - min(0.5 - g.x, 0.5 - g.y)) / max(max(fw.x, fw.y), 0.02) + 0.5, 0.0, 1.0) * (1.0 - smoothstep(0.15, 0.6, max(fw.x, fw.y)));',
        '  float mot = fract(sin(dot(floor(e * 4.0), vec2(12.99, 78.23))) * 43758.5); vec3 tile = mix(vec3(0.30, 0.46, 0.47), vec3(0.40, 0.57, 0.56), mot * (1.0 - smoothstep(0.3, 1.2, max(fw.x, fw.y)))) * (1.0 - 0.25 * line);',
        '  vec3 rs = refract(-uSunDir, vec3(0.0, 1.0, 0.0), 0.752); float ca = net((h.xz - rs.xz * (h.y / rs.y)) * 1.15 + sl * 2.0, uTime);',   // (on the sides too: back up the sunbeam to the surface)
        '  float gone = t + D * 0.6; vec3 thru = exp(-vec3(1.15, 0.20, 0.17) * gone);',
        '  float sh = sunMap(vW, 1.0, uSunDir.y) * bodyShade(vW, 0.04); vec3 body = tile * thru * (uSun * (sh * max(uSunDir.y, 0.0) * (0.25 + 0.75 * ca)) + uFill * 0.75) + vec3(0.010, 0.055, 0.060) * (uFill + uSun * (0.2 * sh)) * gone;',
        '  if (uLit > 0.02) { float l = 0.0; for (int i = 0; i < 6; i++) { vec2 s = vec2(i < 3 ? -1.0 : 1.0, (float(i - (i / 3) * 3) - 1.0) * 0.66) * uP.zw; float dd = length(vec3(h.xz - s, (h.y + 0.35) * 2.0)); l += 1.0 / (0.12 + dd * dd * 0.55); }',
        '    body += tile * vec3(0.16, 0.95, 1.0) * thru * l * (0.92 + 0.08 * ca) * 0.75 * uLit; }',
        // the mirror
        '  vec3 rf = reflect(-V, N); rf.y = abs(rf.y) + 0.004; rf = normalize(rf); vec3 refl = skyAt(rf, 1.0);',
        '  #ifdef SEA_FINE',
        '  { float s = 6.0; for (int i = 0; i < 9; i++) { vec3 c = vW + rf * s; float y = land(c.xz), k = smoothstep(-1.5, 2.5, y - c.y); refl = mix(refl, (uSun * 0.22 + uFill * 0.8) * mix(vec3(0.25, 0.235, 0.20), vec3(0.075, 0.09, 0.045), step(y, vW.y + 3.0)), k * 0.8); s *= 1.45; } }',
        '  #endif',
        '  for (int i = 0; i < 10; i += 5) { if (uBox[i + 2] <= 0.0) break; vec2 c = vec2(uBox[i], uBox[i + 1]), hs = vec2(uBox[i + 2], uBox[i + 3]), o = p - c; vec2 inv = 1.0 / (abs(rf.xz) + 1e-4) * sign(rf.xz + 1e-6);',
        '    vec2 t0 = (-hs - o) * inv, t1 = (hs - o) * inv, lo = min(t0, t1), hi = max(t0, t1); float n = max(lo.x, lo.y), f = min(hi.x, hi.y), y = vW.y + rf.y * n;',
        '    if (n > 0.0 && f > n && y < uBox[i + 4]) { bool fx = lo.x > lo.y; vec2 at = o + rf.xz * n; float u = fx ? at.y : at.x, up = y - vW.y; vec3 nn = fx ? vec3(-sign(rf.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(rf.z));',
        '      vec3 w = vec3(0.60, 0.36, 0.23); if (abs(up - 3.5) < 0.14 || up > 6.9) w = vec3(0.62, 0.57, 0.48);',
        '      vec2 wn = vec2(abs(fract(u / 4.4 + 0.5) - 0.5) * 4.4, up > 3.6 ? up - 5.2 : up - 1.6); vec3 cl = w * (uSun * max(dot(nn, uSunDir), 0.0) + uFill * 0.7);',
        '      if (abs(wn.y) < 0.8 && wn.x < 0.95) cl = wn.x < 0.46 ? mix(vec3(0.03, 0.04, 0.045) * uFill, vec3(1.5, 0.86, 0.36), uLit * 0.8) : vec3(0.10, 0.23, 0.18) * uFill; refl = cl; } }',
        '  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0); vec3 col = mix(body, refl, fres);',
        '  vec3 H = normalize(uSunDir + V); vec2 hv = -H.xz / max(H.y, 0.05) - sl * 1.6; col += uSun * (sh * min(exp(-dot(hv, hv) / 0.0009) * 30.0, 6.0)) * (0.02 + 0.98 * pow(1.0 - max(dot(H, V), 0.0), 5.0));',
        '  gl_FragColor = vec4(col, 1.0);',
        '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '  #include <fog_fragment>',
        '}'
      ].join('\n')
    }));
    m.position.set(P[0], P[1], P[2]); m.renderOrder = 2; R.scene.add(m);
  }
  // the time of day changed: the light on the water; street lamps and lit windows glow at dusk, barely by day
  S.atmos = function () {
    if (RP.MapTex && R.atmos) RP.MapTex.glowU.value = R.atmos.win;
    if (S.mat) { var u = S.mat.uniforms; u.uSun.value.copy(R.sun.color).multiplyScalar(R.sun.intensity); u.uFill.value.copy(R.hemi.color).multiplyScalar(R.hemi.intensity); }
  };
  S.update = function (t, cam) {
    if (RP.B && RP.B.stream) RP.B.stream(cam);   // the map's chunks follow the camera too (see build.js)
    RP.Flora.stream(cam); RP.Grass.stream(cam);  // and so do the plants (flora.js) and the grass (grass.js)
    if (!S.mesh) return;
    S.mat.uniforms.uTime.value = S.t = t;
    if (!RP._noDraw) wakes();
    var st = S.step;
    S.mesh.position.set(Math.round(cam.position.x / st) * st, 0, Math.round(cam.position.z / st) * st);
  };
})();
