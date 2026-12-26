/*
 * The rivers and the harbour (RP.Sea; from Agent 00X's sea): a grid that follows the camera with a slow swell, and one shader. The water
 * mirrors the sky and the buildings that stand round it (cityMirror, js/city/light.js), so towers darken the river below them and the sun
 * leaves a path of glitter; it is New York's green-brown, not blue. Where a boat goes it leaves a wake.
 * Where there is land that hasn't been streamed in yet, the same sheet shows its streets, blocks and parks instead, and the rows of street
 * lamps at night (assets/city/map.png says where).
 *
 *   RP.Sea.height(x, z, t)  how far the swell lifts the surface there above RP.City.SEA · RP.Sea.t  its clock
 *   RP.Sea.ride(x, z, yaw, half length, half width, out)  how a hull lies on it: out.y, .pitch, .roll
 *   RP.Sea.wake(v) every step for a boat under way · .calm() forgets the wakes
 *   RP.Sea.land(x, z)  true where the map has land (within 8 m)
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, M = RP.M;
  var S = RP.Sea = { t: 0 };
  var WAVES = [   // the swell: direction x, z, wavelength m, amplitude m (rivers: low, and they run with the stream)
    [0.25, 0.97, 34, 0.075], [0.6, 0.8, 19, 0.045], [-0.4, 0.92, 11, 0.028], [0.95, 0.3, 7, 0.014]
  ];
  S.height = function (x, z, t) {
    if (!R.q || !R.q.sea) return 0; var y = 0;
    for (var i = 0; i < WAVES.length; i++) { var w = WAVES[i], k = 2 * Math.PI / w[2], c = Math.sqrt(9.8 / k), l = Math.hypot(w[0], w[1]); y += w[3] * Math.sin(k * ((w[0] * x + w[1] * z) / l) - c * k * t * 0.25); }
    return y;
  };
  S.ride = function (x, z, yaw, hl, hw, out) {
    var s = Math.sin(yaw), c = Math.cos(yaw), t = S.t, bow = S.height(x + s * hl, z + c * hl, t), aft = S.height(x - s * hl, z - c * hl, t), l = S.height(x + c * hw, z - s * hw, t), r = S.height(x - c * hw, z + s * hw, t);
    out.y = (bow + aft + l + r) / 4; out.pitch = Math.atan2(aft - bow, 2 * hl); out.roll = Math.atan2(l - r, 2 * hw); return out;
  };

  // the tiling picture of wind waves: sixty waves that all fit the tile a whole number of times, most of them running
  // with the wind, longer ones higher. red, green: slope along x and z; blue: slope squared; alpha: height (0..1)
  var ANI = 2;   // (8 cost a sixth of a frame full of water; what it kept sharp far off, `spread` shows as a sheen anyway)
  function wavePicture(N) {
    var r = M.rng(77), w = [], i, a, k, kx, ky;
    while (w.length < 60) {
      k = 2 + 34 * Math.pow(r(), 1.7); a = 0.95 + (r() + r() + r() - 1.5) * 1.5;
      kx = Math.round(Math.cos(a) * k); ky = Math.round(Math.sin(a) * k); if (!kx && !ky) continue;
      w.push([kx, ky, r() * 6.283, Math.pow(Math.hypot(kx, ky), -1.75)]);
    }
    var sum = 0; for (i = 0; i < 60; i++) { k = Math.hypot(w[i][0], w[i][1]); sum += Math.pow(k * w[i][3], 2) / 2; }   // so the slopes' spread is 1 and the caller scales it
    var s = 1 / Math.sqrt(sum), rt = new T.WebGLRenderTarget(N, N, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: Math.min(R.q.sea ? ANI : 1, R.aniso || 4) });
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
  S.calm = function () { TR.forEach(function (tr) { tr.v.trail = null; }); TR.length = 0; };
  function wakes() {
    var U = S.mat.uniforms, i, j;
    for (i = TR.length - 1; i >= 0; i--) { var tr = TR[i]; tr.lines.forEach(function (o) { while (o.P.length && !(S.t - o.P[0].t >= 0 && S.t - o.P[0].t < 6.5)) o.P.shift(); }); if (!tr.lines[0].P.length || !tr.lines[1].P.length) { tr.v.trail = null; TR.splice(i, 1); } }
    if (!TR.length) { U.uWake.value.w = 0; return; }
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
      WK = { g: g, m: m, sc: sc, cam: new T.Camera(), rt: new T.WebGLRenderTarget(512, 512, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }) }; U.tWake.value = WK.rt.texture;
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
    var tx = WSIZE / 512, U3 = WK.m.uniforms, was = R.renderer.getRenderTarget(); U3.uW.value.set(Math.round((x0 + x1) / 2 / tx) * tx, Math.round((z0 + z1) / 2 / tx) * tx, WSIZE); U3.uB.value.set(TR[0].len, TR[0].hw);
    WK.g.attributes.position.needsUpdate = WK.g.attributes.aQ.needsUpdate = true; WK.g.setDrawRange(0, (n / 2 - 1) * 6);
    R.renderer.setRenderTarget(WK.rt); R.renderer.render(WK.sc, WK.cam); R.renderer.setRenderTarget(was);
    U.uWake.value.set(U3.uW.value.x, U3.uW.value.y, WSIZE, 1);
  }

  // ------------------------------------------------------------------ where the map has land, 8 m a step (0 water, 1 land)
  var X0 = -1792, Z0 = -5376, PX = 8, NX = 832, NZ = 1568, MASK = null, PLAN = null, PN = 1;   // PLAN, for the shader: land; and 0 park, 128 block, 255 street, at 8 / PN m a step
  function mask() {
    return new Promise(function (ok) {
      var i = new Image(); i.onerror = function () { ok(); }; i.src = 'assets/city/map.png';
      i.onload = function () { var c = document.createElement('canvas'); c.width = NX; c.height = NZ; var x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(i, 0, 0, NX, NZ); var d = x.getImageData(0, 0, NX, NZ).data; MASK = new Uint8Array(NX * NZ); for (var j = 0; j < MASK.length; j++) MASK[j] = d[j * 4] === 0x14 && d[j * 4 + 1] === 0x30 ? 0 : 255;
        PN = R.qname === 'high' ? 2 : 1; c.width = NX * 2; c.height = 512; x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; var W = NX * 2, w = NX * PN, sh = PN === 2 ? 0 : 1; PLAN = new Uint8Array(w * NZ * PN * 2);
        for (var y0 = 0; y0 < NZ * 2; y0 += 512) {   // (a strip at a time: the whole picture is 20 MB)
          var n = Math.min(512, NZ * 2 - y0); x.drawImage(i, 0, y0, W, n, 0, 0, W, n); var q = new Uint32Array(x.getImageData(0, 0, W, n).data.buffer);
          for (j = 0; j < W * n; j++) { var v = q[j] & 0xffffff, o = (((y0 + (j / W | 0)) >> sh) * w + ((j % W) >> sh)) * 2, k = sh ? 0.25 : 1; if (v !== 0x4a3014) { PLAN[o] += 255 * k; PLAN[o + 1] += (v === 0xbab0aa ? 255 : v === 0x456b3f ? 0 : 128) * k; } else PLAN[o + 1] += 128 * k; }
        }
        ok(); };
    });
  }
  S.land = function (x, z) { var i = Math.floor((x - X0) / PX), j = Math.floor((z - Z0) / PX); return !!(MASK && i >= 0 && j >= 0 && i < NX && j < NZ && MASK[j * NX + i]); };

  // how the water leans at p: sl, the slope of the waves seen one by one; spread, of those too small to see; crest, how high (also for the lamps' streaks, night.js)
  S.SLOPE = [
    // (from a bridge or a roof no ripple is kept sharper than the dots of the screen: they stood on the river as light stripes)
    '  float spread = 0.0012, bias = -0.8 * smoothstep(34.0, 6.0, cameraPosition.y); vec2 sl = vec2(0.0); vec4 w;',
    '  w = texture2D(tWave, p * 0.047 + uTime * vec2(-0.0090, -0.0180), bias); sl += w.xy * 0.014; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0006; float crest = w.a;',
    // (the same once more, turned and at a size that never falls in step with the first: one picture alone shows its 85 m squares from a roof)
    '  w = texture2D(tWave, vec2(p.x * 0.788 - p.y * 0.616, p.x * 0.616 + p.y * 0.788) * 0.0293 + uTime * vec2(0.0062, -0.0126)); crest = (crest + w.a) * 0.5; { vec2 t = vec2(w.x * 0.788 + w.y * 0.616, w.y * 0.788 - w.x * 0.616); sl += t * 0.013; } spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0006;',
    '  w = texture2D(tWave, vec2(p.y * 0.94 + p.x * 0.34, p.y * 0.34 - p.x * 0.94) * 0.163 + uTime * vec2(-0.041, 0.015), bias); sl += vec2(w.x * 0.34 - w.y * 0.94, w.x * 0.94 + w.y * 0.34) * 0.072; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0040;',
    // (the chop is two pictures at angles and sizes that never meet, stronger here and weaker there: one alone lay on the bay like woven cloth, seen from a bridge)
    '  w = texture2D(tWave, vec2(p.x * 0.515 + p.y * 0.857, p.y * 0.515 - p.x * 0.857) * 0.1069 + uTime * vec2(-0.012, 0.031), bias); sl += vec2(w.x * 0.515 - w.y * 0.857, w.x * 0.857 + w.y * 0.515) * 0.078; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0044; sl *= 0.62 + 0.76 * textureLod(tWave, p.yx * vec2(0.0071, 0.0043), 3.0).a;',
    '  #ifdef SEA_FINE',
    '  w = texture2D(tWave, p.yx * 0.39 + uTime * vec2(-0.062, -0.078), bias); sl += w.yx * 0.062; spread += max(w.z - dot(w.xy, w.xy), 0.0) * 0.0038;',
    '  #else', '  spread += 0.0038;', '  #endif',
    // (the harbour's chop is short and steep: waves of one to three metres, many small faces, some of them turned away from the sky and dark)
    // seen from high up a river is calm: single waves melt into a sheen, with broad streaks where the wind or the tide runs
    '  float high = smoothstep(5.0, 110.0, cameraPosition.y), gust = (textureLod(tWave, p * vec2(0.00131, 0.00047), 6.0).a + textureLod(tWave, p.yx * vec2(0.00061, 0.00183) + 0.37, 6.0).a - 1.0) * 1.3; spread = mix(spread + dot(sl, sl) * high * 0.8, 0.0125, high * 0.92); sl *= 1.0 - 0.97 * high; spread *= max(0.5, 1.0 + gust * mix(0.39, 0.32, high));'
  ].join('\n');

  S.build = function () {
    var q = R.q.sea, seg = q === 2 ? 200 : q === 1 ? 140 : 12, g = new T.PlaneGeometry(2, 2, seg, seg), INNER = 420, OUTER = 9000, gi; g.rotateX(-Math.PI / 2);   // fine under the camera, out past the horizon
    var gp = g.attributes.position; for (gi = 0; gi < gp.count; gi++) { var ux = gp.getX(gi), uz = gp.getZ(gi); gp.setX(gi, ux * INNER + Math.pow(Math.abs(ux), 4) * ux * (OUTER - INNER)); gp.setZ(gi, uz * INNER + Math.pow(Math.abs(uz), 4) * uz * (OUTER - INNER)); }
    var tex = new T.DataTexture(PLAN || new Uint8Array(2), PLAN ? NX * PN : 1, PLAN ? NZ * PN : 1, T.RGFormat, T.UnsignedByteType); tex.anisotropy = 4; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.unpackAlignment = 1; tex.needsUpdate = true;
    var u = Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), { uTime: { value: 0 }, tLand: { value: tex }, tWave: { value: wavePicture(q ? 512 : 256) }, uSwell: { value: q > 0 ? 1 : 0 }, tWake: { value: null }, uWake: { value: new T.Vector4(0, 0, 1, 0) } }, RP.Sky.U, RP.CityLight.U, { uHazeRing: RP.Sky.fogU, uRain: RP.Facade.U.uRain, uUnder: RP.Sky.underU });
    if (RP.Sky.roomU) u.uRooms = RP.Sky.roomU;
    var wv = WAVES.map(function (w) { return 'vec4(' + w.map(function (n) { return n.toFixed(3); }).join(',') + ')'; });
    S.mat = new T.ShaderMaterial({
      uniforms: u, fog: true, defines: Object.assign({ MIRROR_N: q > 1 ? 8 : q ? 6 : 4, MIRROR_K: q > 1 ? '1.8' : q ? '2.2' : '3.2', MIRROR_E: '0.0' }, q > 0 ? { SEA_FINE: '' } : {}),
      vertexShader: [
        'uniform float uTime; uniform float uSwell; varying vec3 vW; varying float vH;', '#include <fog_pars_vertex>', 'const vec4 WV[4] = vec4[4](' + wv.join(',') + ');',
        'void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vec3 p = w.xyz; float h = 0.0;',
        '  for (int i = 0; i < 4; i++) { vec4 q = WV[i]; float k = 6.2831 / q.z, c = sqrt(9.8 / k); h += q.w * sin(k * dot(normalize(q.xy), p.xz) - c * k * uTime * 0.25); }',
        '  h *= uSwell * (1.0 - smoothstep(150.0, 400.0, length(p.xz - cameraPosition.xz))); w.y += h; vW = w.xyz; vH = h;',   // (the grid is too coarse for it further out)
        // (a corner exactly beside the eye is divided by nothing, and its triangle lay over the whole street: such corners go a thousandth of their distance behind the eye, where nobody sees them)
        '  vec4 mvPosition = viewMatrix * w; float beside = 0.001 * length(mvPosition.xyz); if (abs(mvPosition.z) < beside) mvPosition.z = beside; gl_Position = projectionMatrix * mvPosition;', '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        RP.Sky.GLSL, 'uniform float uRain; uniform float uUnder; uniform float uTime; uniform sampler2D tLand; uniform sampler2D tWave; uniform sampler2D tWake; uniform vec4 uWake; varying vec3 vW; varying float vH;', '#include <fog_pars_fragment>', RP.CityLight.MIRROR,
        'float net(vec2 p){ vec2 i = floor(p), f = p - i; float a = 8.0, b = 8.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), c = mod(i + g, 289.0), d = g + fract(sin(vec2(dot(c, vec2(12.71, 31.17)), dot(c, vec2(26.95, 18.33)))) * 4375.85) - f; float l = dot(d, d); if (l < a) { b = a; a = l; } else if (l < b) b = l; } return sqrt(b) - sqrt(a); }',
        // rain on it: each drop leaves a ring that widens and dies, one to a square of the grid (xy: slope, z: the bright crown of the first moment)
        'vec4 h4(vec2 c){ return fract(sin(vec4(dot(c, vec2(12.71, 31.17)), dot(c, vec2(26.95, 18.33)), dot(c, vec2(7.13, 41.9)), dot(c, vec2(19.7, 3.3)))) * 4375.85); }',
        'vec3 drops(vec2 p, float w){ vec2 c = floor(p), f = p - c - 0.5; vec4 h = h4(mod(c, 289.0)); float a = uTime * (0.9 + 0.5 * h.x) + h.y * 9.0, n = floor(a), t = a - n; vec4 g = h4(mod(c, 289.0) + mod(n, 97.0) * 1.7); if (g.w > uRain) return vec3(0.0); vec2 d = f - (g.xy - 0.5) * 0.45; float l = length(d) + 1e-4, q = (l - t * 0.30) / (0.030 + w); float k = exp(-q * q) * (1.0 - t); return vec3(d / l * k * -q, smoothstep(0.06 + w, 0.0, l) * smoothstep(0.16, 0.0, t)); }',
        'void main(){',
        '  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; vec2 p = vW.xz; vec2 lu = (p - vec2(' + X0 + '.0, ' + Z0 + '.0)) / vec2(' + NX * PX + '.0, ' + NZ * PX + '.0), lo = step(vec2(0.0), lu) * step(lu, vec2(1.0));',
        '  vec2 plan = texture2D(tLand, lu).rg; float land = plan.r * lo.x * lo.y;',
        '  vec3 light = uSunC * 0.8 + uSkyC * 0.6 * (1.0 + 2.2 * uUnder * smoothstep(60.0, 240.0, cameraPosition.y));',
        // land that isn't in yet: flat ground in the haze
        '  if (land > 0.75 && dist > 160.0) { float street = smoothstep(0.55, 0.95, plan.g), park = smoothstep(0.40, 0.10, plan.g); vec3 g = mix(mix(vec3(0.115, 0.11, 0.105), vec3(0.092, 0.090, 0.088), street), vec3(0.050, 0.070, 0.024), park); vec3 lt = light;',
        '    if (uNK.x > 0.0) { float w = max(length(dFdx(p)), length(dFdy(p))); vec2 c = floor(p / 27.0), d = p - (c + 0.5) * 27.0 - (fract(sin(vec2(dot(c, vec2(12.71, 31.17)), dot(c, vec2(26.95, 18.33)))) * 4375.85) - 0.5) * 11.0; float k = mix(2.6 * exp(-dot(d, d) / 90.0) + 0.35, 1.0, smoothstep(5.0, 16.0, w)); lt += cityLamps(vec3(p.x, 0.0, p.y), vec3(0.0, 1.0, 0.0)) * mix(0.25, 1.0, street) * (1.0 - 0.85 * park) * k; }',
        '    gl_FragColor = vec4(g * lt, 1.0); }',
        '  else {',
        S.SLOPE,
        '  float wk = 0.0; if (uWake.w > 0.0) { vec2 q = (p - uWake.xy) / uWake.z + 0.5; if (q.x > 0.002 && q.x < 0.996 && q.y > 0.002 && q.y < 0.996) { vec4 c = texture2D(tWake, q); wk = c.r; sl += (vec2(texture2D(tWake, q + vec2(0.002, 0.0)).g, texture2D(tWake, q + vec2(0.0, 0.002)).g) - c.g) * 1.3; } }',
        // what ferries far off leave behind: a few low waves in a row that cross the chop, seen from low down
        '  if (cameraPosition.y < 90.0) for (int i = 0; i < 2; i++) { vec2 n = i == 0 ? vec2(0.81, 0.586) : vec2(-0.42, 0.907); float s = dot(p, n) + 22.0 * sin(dot(p, vec2(-n.y, n.x)) * 0.004 + float(i)) - uTime * 2.2, c = mod(s, i == 0 ? 520.0 : 760.0) - 200.0, k = exp(-c * c / 260.0) * (1.0 - smoothstep(300.0, 700.0, dist)); if (k > 0.01) sl += n * 0.075 * k * cos(s * 0.95) * (0.4 + crest); }',
        '  float crown = 0.0; if (uRain > 0.02) { spread += 0.0035 * uRain; float px = max(length(dFdx(p)), length(dFdy(p))), k = smoothstep(0.10, 0.03, px); if (k > 0.0) { vec3 a = drops(p * 2.3, px * 2.3), b = drops(p.yx * 3.7 + 11.3, px * 3.7); sl += (a.xy * 1.5 + b.yx * 1.1) * k; crown = (a.z + b.z * 0.7) * k; } }',
        // (a wave's back leans away from a low eye, and the crest before it hides most of that: left alone it shone like foam)
        '  { vec2 hv = V.xz / max(length(V.xz), 1e-3); float aw = min(-dot(sl, hv) - 0.02, 0.0); sl += hv * aw * smoothstep(0.7, 0.2, V.y); }',
        // (far off one sees the waves' near sides, which lean at the eye and mirror the blue high up, not the pale edge of the sky; by day, seen from a bridge or a roof)
        '  float up1 = smoothstep(4.0, 34.0, cameraPosition.y) * (1.0 - uUnder) * smoothstep(0.02, 0.25, uSunDir.y);',
        // (what stands behind the water: before a shore full of houses it mirrors those, grey, and only open water has the whole blue sky)
        '  float wide = 1.0; if (up1 > 0.0) { vec2 hv = -V.xz / max(length(V.xz), 1e-3), org = vec2(' + X0 + '.0, ' + Z0 + '.0), sz = vec2(' + NX * PX + '.0, ' + NZ * PX + '.0); for (int i = 0; i < 2; i++) { vec2 q = (p + hv * (i == 0 ? 170.0 : 480.0) - org) / sz, e = step(vec2(0.0), q) * step(q, vec2(1.0)); wide = min(wide, 1.0 - smoothstep(0.1, 0.7, textureLod(tLand, q, 4.0).r) * e.x * e.y); } }',
        '  spread = mix(spread, 0.0125, 0.6 * uUnder * high); vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y) * vec3(1.0 + 0.5 * up1, 1.0, 1.0 + 0.5 * up1)); float rough = sqrt(spread);',
        '  vec3 Nv = normalize(N + vec3(V.x, 0.0, V.z) * rough * mix(1.6, 1.1, high) * (1.0 + 0.7 * up1) * (1.0 - V.y)); float cv = max(dot(Nv, V), 0.02), fres = 0.02 + 0.98 * pow(1.0 - cv, 5.0 * exp(-2.0 * rough)) / (1.0 + mix(18.0, 16.0 * (1.0 - uUnder), high) * pow(rough, 1.5));',
        '  vec3 rf = reflect(-V, Nv); rf.y = abs(rf.y) + 0.01; rf = normalize(rf); vec3 refl = cityMirror(vW + vec3(0.0, 0.3, 0.0), rf, 1.5 + rough * 22.0 + 3.0 * up1); refl = mix(paneMirror(refl, 1.0), refl * mix(vec3(0.86, 0.86, 0.84), vec3(0.84, 1.0, 1.20), wide), up1 * mix(0.45, 0.85, smoothstep(100.0, 50.0, cameraPosition.y)));',
        // (in fog there is no sky to mirror, only the fog)
        '  refl = mix(refl, hazeAt(vec3(rf.x, 0.02, rf.z)), 1.0 - exp(-uHazeRing[32].x * 420.0));',
        // the river itself: silt and green, a little lighter where the light comes through a crest
        '  float sun = cityOut(p) ? 1.0 : citySun(vW, vec3(0.0)), open = citySky(vW, vec3(0.0)); { vec2 e = abs((p - uCity.xy) * uCity.z - 0.5); open = mix(open, 1.0, smoothstep(0.30, 0.49, max(e.x, e.y))); } vec3 lit = uSunC * max(uSunDir.y, 0.0) * sun + uSkyC * open; vec3 body = lit * vec3(0.036, 0.047, 0.038) + lit * vec3(0.006, 0.013, 0.010) * smoothstep(0.42, 0.85, crest) * (1.0 - smoothstep(25.0, 140.0, dist)) * smoothstep(13.0, 3.0, cameraPosition.y);',
        '  body *= (1.0 + vec3(5.6, 4.7, 4.6) * uUnder * high) * mix(vec3(1.0), vec3(0.88, 0.86, 0.94), up1); vec3 col = mix(body, refl, min(1.0, fres * (1.0 + 2.1 * up1 * wide * smoothstep(90.0, 50.0, cameraPosition.y) * smoothstep(170.0, 620.0, dist) * (1.0 - 0.6 * smoothstep(900.0, 2500.0, dist)) * (1.0 - clamp(dot(sl, V.xz) * 16.0, -0.9, 0.9)))));',
        '  vec3 H = normalize(uSunDir + V); vec2 hs = -H.xz / max(H.y, 0.05) - sl; float s2 = spread * 0.5 + 0.0030;',
        '  float gl = exp(-0.5 * dot(hs, hs) / s2) / (6.2832 * s2) * (0.02 + 0.98 * pow(1.0 - max(dot(H, V), 0.0), 5.0)) / (4.0 * pow(max(H.y, 0.2), 4.0) * max(V.y, 0.06)); col += uSunC * min(gl * 0.55, mix(5.0, 0.05, smoothstep(0.2, 0.55, uSunDir.y))) * sun;',
        '  col += lit * 0.13 * crown;',
        // at night the lit windows and lamps of the far shore lie on the water as long broken streaks that point at you (those of the near lamps: night.js)
        '  if (uNK.x > 0.02) { vec2 hv = -V.xz / max(length(V.xz), 1e-3), org = vec2(' + X0 + '.0, ' + Z0 + '.0), sz = vec2(' + NX * PX + '.0, ' + NZ * PX + '.0); float city = 0.35; for (int i = 0; i < 3; i++) { vec2 q = (p + hv * (350.0 + 900.0 * float(i)) - org) / sz, e = step(vec2(0.0), q) * step(q, vec2(1.0)); city = max(city, mix(0.35, textureLod(tLand, q, 3.0).r, e.x * e.y) * (1.0 - 0.22 * float(i))); }',
        '    float a = atan(hv.y, hv.x) * 89.9225 + 282.5 + dot(sl, vec2(-hv.y, hv.x)) * 9.0, n = floor(a); vec4 h = mix(h4(vec2(mod(n, 565.0), 3.0)), h4(vec2(mod(n + 1.0, 565.0), 3.0)), smoothstep(0.0, 1.0, a - n)); float face = smoothstep(-0.07, 0.09, dot(sl, hv));',
        '    col += mix(vec3(1.0, 0.72, 0.42), vec3(0.75, 0.85, 1.0), h.y * h.y) * (0.05 + 0.75 * h.x * h.x * h.x) * city * exp(-V.y * 11.0) * mix(0.12, 1.0, face) * uNK.x * 0.16 * (1.0 - 0.8 * high); }',
        // it laps at the walls, rocks and piers: broken foam that runs in and slides back, some metres wide
        '  if (dist < 160.0) { float sh = textureLod(tLand, lu, 1.4).r * lo.x * lo.y; if (sh > 0.03) { vec2 o = p + texture2D(tWave, p * 0.09).xy * 0.5; float t = texture2D(tWave, p * 0.021).a, in1 = 0.5 + 0.5 * sin(uTime * 0.75 + t * 14.0 - sh * 7.0), w = smoothstep(0.22 + 0.20 * in1, 0.70, sh) * (0.30 + 0.70 * in1) * smoothstep(0.25, 0.65, t + 0.12), op = w * 0.42;',
        '    float n = (1.0 - smoothstep(op * 0.45, op + 0.07, min(net(o * 0.9), 0.05 + net(o * 2.3) * 0.8))) * smoothstep(0.02, 0.3, w); col = mix(col, lit * 0.30, n * 0.7 * (1.0 - smoothstep(50.0, 160.0, dist))); } }',
        '  if (wk > 0.01) { vec2 o = p + texture2D(tWave, p * 0.11).xy * 0.16; float n = min(net(o * 1.15), 0.06 + net(o * 2.9) * 0.8), op = wk * 0.62; n = (1.0 - smoothstep(op * 0.45, op + 0.07, n)) * smoothstep(0.01, 0.22, wk);',
        '    col = mix(col, lit * vec3(0.06, 0.12, 0.11), smoothstep(0.0, 0.8, wk) * 0.6); col = mix(col, lit * (0.42 + 0.20 * smoothstep(0.0, 0.55, net(o * 0.62 + 7.3)) + 0.10 * smoothstep(0.0, 0.5, net(o * 2.3 + 3.1))), n * 0.92); }',
        '  gl_FragColor = vec4(col, 1.0); }',
        '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '#include <fog_fragment>', '  gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeAt(-V), smoothstep(3500.0, 8600.0, dist)); }'].join('\n')
    });
    S.mat.name = 'river'; S.step = INNER * 2 / seg; var m = S.mesh = new T.Mesh(g, S.mat); m.frustumCulled = false; m.renderOrder = 2; m.position.y = RP.City.SEA; R.scene.add(m);   // (last of the solid things: most of it is under the city and never drawn)
  };
  // From a street in the middle of the island the river is a flat thing at the end of it: the fine grid is only for those near it (39,000 triangles less)
  var fine = null, flat = null, lookT = 0;
  function wet(x, z) { var i = Math.floor((x - X0) / PX * PN), j = Math.floor((z - Z0) / PX * PN); return i < 0 || j < 0 || i >= NX * PN || j >= NZ * PN || PLAN[(j * NX * PN + i) * 2] < 200; }
  function near(x, z) { for (var r = 0; r <= 420; r += 70) for (var a = 0; a < 6.28; a += r ? 0.39 : 7) if (wet(x + Math.sin(a) * r, z + Math.cos(a) * r)) return true; return false; }
  function pick(cam) {
    if (!PLAN || R.q.sea === 0) return; var t = performance.now(); if (t - lookT < 600) return; lookT = t; if (!fine) { fine = S.mesh.geometry; flat = new T.PlaneGeometry(18000, 18000, 24, 24); flat.rotateX(-Math.PI / 2); }
    S.mesh.geometry = near(cam.position.x, cam.position.z) ? fine : flat;
  }
  S.update = function (t, cam) {
    if (!S.mesh) return; pick(cam); S.mat.uniforms.uTime.value = S.t = t; if (!RP._noDraw) wakes(); var st = S.step; S.mesh.position.set(Math.round(cam.position.x / st) * st, RP.City.SEA, Math.round(cam.position.z / st) * st);
  };
  RP.sys.add('water', { order: 12, load: mask, init: S.build, clear: S.calm, frame: function () { S.update(RP.G.time + (RP.G.running ? 0 : performance.now() / 1000 % 3600), R.camera); } });
})();
