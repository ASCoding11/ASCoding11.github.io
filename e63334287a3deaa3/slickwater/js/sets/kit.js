/*
 * What open ground is furnished with (RP.Yard): the shared kit of yards.js (every lot, pier and court in town) and the sets (js/sets/).
 * Three ways of drawing, all of them one draw call for the whole city:
 *
 *   things   solid objects: models in the Streets part's pools (pool.js), made in models.js
 *   nets     anything you see through: chain link, razor wire, debris netting, goal nets. One quad a bay, its wires worked out by the
 *            shader from their real width, so a fence is crisp at arm's length and a grey veil across the street, and never shimmers
 *   paint    anything flat on the ground or a wall: bays, court lines, arrows, oil, tyre marks, cracks, signs, murals. One quad each; lines
 *            are worked out by the shader, pictures come from one sheet that is drawn here in code (Y.pic)
 *
 *   var L = Y.lot('pound', { x, z, yaw })          a lot with its own frame: +z is yaw's direction, +x to the left of it as seen from above
 *   L.add(model, x, z, yaw, { y, s, sy, tint, solid: false, brk })     a thing; it brings its box (SOLID in models.js)
 *   L.net(type, x, y, z, yaw, w, h, { tint, bulge })                   w metres along yaw's own x
 *   L.fence([[x, z] ...], { h, top: 'barb' | 'razor', cloth: '#hex', gaps, brk })   posts, rails, wire and boxes; cars go through it
 *   L.paint(type, x, z, w, l, yaw, { c: '#hex', wear, p, y })          l metres along yaw · L.sign(pic, x, y, z, w, h, yaw)
 *   L.solid({ x, z, hx, hz, y0, y1, yaw, mat, cover })                 a box of its own · L.done()    it is in the city from now on
 *   L.near(on)   its boxes come and go (yards.js and sets.js call it) · L.drop() · L.at(x, z, yaw) a place in it, in the world's metres
 *
 * Things break: what has `brk` gives way to a car that is fast enough (Y.step), flies, falls or folds, and 'broke' is sent.
 */
(function () {
  'use strict';
  var T = THREE, Y = RP.Yard = { lots: {} }, P = RP.Pool, M = RP.M, TAU = Math.PI * 2;
  var F = 12;   // numbers an instance, in both lists
  function rgb(h) { var c = RP.col(h); return [c.r, c.g, c.b]; }
  Y.rgb = rgb;
  function pack(c) { var f = function (v) { return Math.max(0, Math.min(255, Math.round(Math.sqrt(v) * 255))); }; return f(c[0]) + f(c[1]) * 256 + f(c[2]) * 65536; }
  Y.tint = function (h) { var c = rgb(h); return P.tint(c[0], c[1], c[2]); };

  // ------------------------------------------------------------------ a list of quads, drawn as one
  function Layer(name, reach) { this.name = name; this.reach = reach; this.by = {}; this.stale = true; this.n = 0; this.x = 1e9; this.z = 1e9; }
  Layer.prototype.put = function (key, a, x, z, r) { if (!a.length) return; this.by[key] = { a: a, x: x, z: z, r: r }; this.stale = true; };
  Layer.prototype.drop = function (key) { if (this.by[key]) { delete this.by[key]; this.stale = true; } };
  Layer.prototype.make = function (mat, nx, ny) {
    var g = new T.InstancedBufferGeometry(), v = [], ix = [], i, j; for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) v.push(i / nx, j / ny, 0); for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(v.length), 3)); g.setIndex(ix); g.instanceCount = 0;
    var m = this.mesh = new T.Mesh(g, mat); m.name = this.name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.receiveShadow = RP.R.q.shadow > 0; RP.R.scene.add(m); return m;
  };
  Layer.prototype.frame = function (x, z) {
    var dx = x - this.x, dz = z - this.z; if (!this.mesh || !this.stale && dx * dx + dz * dz < 144) return; this.x = x; this.z = z; this.stale = false;
    var g = this.mesh.geometry, n = 0, k, q, R = this.reach, ax = Math.round(x / 64) * 64, az = Math.round(z / 64) * 64, L = [];
    for (k in this.by) { q = this.by[k]; if (Math.hypot(q.x - x, q.z - z) - q.r < R + 12) { L.push(q.a); n += q.a.length; } }
    var b = this.buf; if (!b || b.array.length < n) { if (b) g.dispose(); b = this.buf = new T.InstancedInterleavedBuffer(new Float32Array(Math.ceil(n * 1.4 / F + 64) * F), F, 1); b.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', new T.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iB', new T.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('iC', new T.InterleavedBufferAttribute(b, 4, 8)); }
    var o = 0, A = b.array, i, a; for (k = 0; k < L.length; k++) { a = L[k]; for (i = 0; i < a.length; i += F) { var ex = a[i] - x, ez = a[i + 2] - z, e = R + a[i + 4]; if (ex * ex + ez * ez > e * e) continue; for (var j = 0; j < F; j++) A[o + j] = a[i + j]; A[o] -= ax; A[o + 2] -= az; o += F; } }
    b.clearUpdateRanges(); b.addUpdateRange(0, o); b.needsUpdate = true; g.instanceCount = this.n = o / F; this.mesh.visible = o > 0; this.mesh.position.set(ax, 0, az); this.mesh.updateMatrix(); this.mesh.updateMatrixWorld(true);
  };

  var VH = ['attribute vec4 iA, iB, iC; uniform float uWind; varying vec4 vQ; flat varying vec4 vT; varying vec3 vCol; vec3 gP, gN2;', 'vec3 u24(float f){ return vec3(mod(f, 256.0), mod(floor(f / 256.0), 256.0), floor(f / 65536.0)) / 255.0; }',
    'vec3 turn(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }',
    'vec3 lean(vec3 p, float a, float d){ vec2 ax = vec2(cos(d), -sin(d)), q = vec2(sin(d), cos(d)); float c = cos(a), s = sin(a), f = dot(p.xz, q), g = dot(p.xz, ax); vec2 r = q * (f * c + p.y * s) + ax * g; return vec3(r.x, p.y * c - f * s, r.y); }'].join('\n');
  var FH = ['varying vec4 vQ; flat varying vec4 vT; varying vec3 vCol;',
    'float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y); }',
    'float cov(float x, float a, float b, float w){ return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }',                 // how much of a pixel w wide lies between a and b
    'float ln(float d, float t, float w){ return cov(d, -t * 0.5, t * 0.5, w); }',                                                                 // a line t wide where d is 0
    'float grid(float x, float p, float t, float w){ float d = abs(fract(x / p + 0.5) - 0.5) * p; return mix(ln(d, t, w), t / p, smoothstep(p * 0.35, p * 0.8, w)); }'].join('\n');
  function lit(name, o, vh, vn, fh, fm, uni) {
    var m = new T.MeshLambertMaterial(Object.assign({ transparent: true, depthWrite: false }, o)); m.name = name; m.customProgramCacheKey = function () { return 'gb-' + name; };
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, { uWind: RP.windU }, uni || {}); s.vertexShader = VH + '\n' + vh + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'part(); vec3 objectNormal = gN2;').replace('#include <begin_vertex>', 'vec3 transformed = gP;');
      s.fragmentShader = FH + '\n' + fh + '\n' + s.fragmentShader.replace('#include <color_fragment>', '{\n' + fm + '\n}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (vn || ''));
    };
    return m;
  }

  // ------------------------------------------------------------------ nets
  // iA: foot of its left end, yaw · iB: width, height, type, colour · iC: lean and which way (when knocked down), bulge (m), seed
  Y.NET = { link: 0, cloth: 1, razor: 2, barb: 3, orange: 4, tennis: 5, goal: 6, debris: 7, rope: 8, iron: 9, grid: 10 };
  var nets = Y.nets = new Layer('yard-nets', 240), paints = Y.paints = new Layer('yard-paint', 170), slabs = Y.slabs = new Layer('yard-slabs', 900);   // slabs: whole surfaces, seen from far
  function netMat() {
    return lit('yard-net', { side: T.DoubleSide }, ['void part(){ vec2 e = position.xy; vT = vec4(iB.z, iC.w, iB.xy); vQ = vec4(e * iB.xy, 0.0, 0.0); vCol = u24(iB.w); vCol *= vCol;',
      ' vec3 p = vec3(e * iB.xy, 0.0); float b = sin(3.14159 * e.x), t = iB.z; p.z += iC.z * b * (1.0 - 0.45 * e.y); p.y -= abs(iC.z) * 0.3 * b * e.y;',
      ' if (t == 1.0 || t == 4.0 || t == 7.0) p.z += (t == 7.0 ? 0.10 : 0.035) * b * sin(3.14159 * min(1.0, e.y * 1.2)) * (0.4 + sin(uWind * 1.3 + iA.x * 0.4 + iA.z * 0.5 + e.y * 2.0));',
      ' if (t == 5.0) p.y -= 0.12 * b * e.y; gP = lean(turn(p, iA.w), iC.x, iC.y) + iA.xyz; gN2 = lean(turn(vec3(-cos(3.14159 * e.x) * iC.z * 2.0 / max(iB.x, 0.5), 0.0, 1.0), iA.w), iC.x, iC.y); }'].join('\n'), '', 'uniform float uLow;', [
      'vec2 q = vQ.xy; int t = int(vT.x + 0.5); vec2 W2 = fwidth(q) + 1e-4; float w = max(W2.x, W2.y), a = 0.0, h = vT.w; vec3 c = vCol; float n = vn(q * 0.9 + vT.y * 7.0);',
      'if (t == 0) { vec2 d = vec2(q.x + q.y, q.x - q.y) * 0.70711; float wd = w * 1.1; a = 1.0 - (1.0 - grid(d.x, 0.0572, 0.0042, wd)) * (1.0 - grid(d.y, 0.0572, 0.0042, wd)); c *= 0.75 + 0.5 * n; c = mix(c, vec3(0.16, 0.075, 0.035), 0.55 * smoothstep(0.62, 0.8, vn(q * vec2(1.3, 2.1) + vT.y * 13.0)) * smoothstep(1.2, 0.0, q.y)); }',
      'else if (t == 1) { a = 0.93; float f = sin(q.x * 2.1 + vT.y * 5.0 + sin(q.y * 1.3) * 0.7); c *= 0.86 + 0.12 * f + 0.1 * (n - 0.5); c = mix(c, vec3(0.20, 0.18, 0.15), 0.4 * smoothstep(0.7, 0.0, q.y) * (0.5 + n)); a *= 1.0 - 0.9 * step(abs(q.y - h + 0.04), 0.012) * step(abs(fract(q.x / 0.6) - 0.5) * 0.6, 0.012); a *= 1.0 - 0.75 * smoothstep(0.86, 0.88, vn(q * 1.3 + vT.y * 31.0)); }',
      'else if (t == 2) { float r = 0.235; vec2 p = q - vec2(0.0, r + 0.02); float s = 0.19, k0 = floor(p.x / s); for (int i = -1; i <= 2; i++) { vec2 e = p - vec2((k0 + float(i)) * s, 0.0); e.x *= 1.25; float d = length(e) - r, an = atan(e.y, e.x); float th = 0.0055 + 0.012 * smoothstep(0.80, 1.0, cos(an * 20.0)); a = max(a, cov(abs(d), 0.0, th, w)); } a = mix(a, 0.16, smoothstep(0.06, 0.16, w)) * step(q.y, 0.52); c *= 1.1; }',
      'else if (t == 3) { float y = abs(fract(q.y / 0.13 + 0.5) - 0.5) * 0.13; a = ln(y, 0.0045, w); vec2 b = vec2((fract(q.x / 0.13 + floor(q.y / 0.13 + 0.5) * 0.4) - 0.5) * 0.13, y); a = max(a, max(ln(b.x - b.y, 0.004, w), ln(b.x + b.y, 0.004, w)) * step(length(b), 0.017)); a = max(a, 0.0045 / 0.13 * smoothstep(0.05, 0.12, w)); }',
      'else if (t == 4) { vec2 g = vec2(grid(q.x, 0.062, 0.020, w), grid(q.y, 0.090, 0.024, w)); a = 1.0 - (1.0 - g.x) * (1.0 - g.y); a = max(a, step(abs(q.y - h * 0.97), 0.03)); }',
      'else if (t == 5) { a = 1.0 - (1.0 - grid(q.x, 0.045, 0.0045, w)) * (1.0 - grid(q.y, 0.045, 0.0045, w)); c = vec3(0.02); if (q.y > h - 0.065) { a = 0.97; c = vec3(0.62); } }',
      'else if (t == 6 || t == 8) { float p = t == 6 ? 0.11 : 0.25, e = t == 6 ? 0.006 : 0.022; a = 1.0 - (1.0 - grid(q.x + sin(q.y * 9.0) * 0.008, p, e, w)) * (1.0 - grid(q.y + sin(q.x * 7.0) * 0.01, p, e, w)); }',
      'else if (t == 10) a = 1.0 - (1.0 - grid(q.x, 0.115, 0.034, W2.x)) * (1.0 - grid(q.y, 0.115, 0.034, W2.y));',
      'else if (t == 9) { a = grid(q.x, 0.125, 0.016, w) * step(q.y, h - 0.02); float r = min(abs(q.y - h * 0.10), abs(q.y - h + 0.09)); a = max(a, ln(r, 0.034, w)); a = max(a, grid(q.x, 2.0, 0.05, w)); }',
      'else { float s = grid(q.x, 2.4, 0.04, W2.x) + grid(q.y, 1.9, 0.05, W2.y); a = 0.80 + 0.18 * s; c *= 0.75 + 0.45 * vn(q * vec2(0.6, 0.35) + vT.y * 3.0) + 0.25 * s; }',
      'float far = length(vFogDir); a *= 1.0 - smoothstep(200.0, 240.0, far); if (a < 0.01) discard; diffuseColor = vec4(c, min(a, 1.0));'].join('\n'));
  }

  // ------------------------------------------------------------------ paint
  // iA: its middle (or, standing up, the middle of its foot), yaw · iB: width, length, type, colour · iC: wear 0 to 1, p (see below), standing up 1, seed
  Y.COURT = ['#77797a', '#6d8573', '#687f97', '#a0766f', '#b08a68', '#c4ac69', '#a5a39b', '#84789a', '#b9a888', '#8ba6b3', '#62797d'];   // asphalt, green, blue, red, orange, yellow, light gray, purple, sand, light blue, teal
  Y.PAINT = { line: 0, dash: 1, ring: 2, hoops: 3, oil: 4, hatch: 5, pic: 6, tyres: 7, patch: 8, cracks: 9, tennis: 10, handball: 11, field: 12, under: 13, grime: 14, arc: 15, lanes: 16, dirt: 17, gravel: 18, slab: 19, bays: 20, flags: 21, loop: 22, star: 23 };
  var SHEET = { pics: [], rect: [], N: 2048, H: 2560 };
  // Y.pic('bastion', w, h, fn(ctx, w, h)): a picture of w by h points on the sheet (2048 across, 2560 down; on Low half of that). Before init
  Y.pic = function (name, w, h, fn) { SHEET.pics.push({ name: name, w: w, h: h, fn: fn }); };
  Y.picId = {}; Y.picShape = {};
  function sheet() {
    var N = SHEET.N, H = SHEET.H, k = RP.R.qname === 'low' ? 0.5 : 1, cv = document.createElement('canvas'), c, sky = new Array(N / 8).fill(0), used = 0; cv.width = N * k; cv.height = H * k; c = cv.getContext('2d'); c.scale(k, k);
    SHEET.pics.sort(function (a, b) { return b.h - a.h; }).forEach(function (p, i) {
      // (each goes to the lowest place wide enough for it; eight points of air between two)
      var w = Math.ceil((p.w + 8) / 8), x = 0, y = 1e9; for (var i0 = 0; i0 + w <= sky.length; i0++) { var top = 0; for (var j = 0; j < w; j++) top = Math.max(top, sky[i0 + j]); if (top < y) { y = top; x = i0; } }
      if (y + p.h + 8 > H) { console.warn('yard sheet full at', p.name); return; } for (j = 0; j < w; j++) sky[x + j] = y + p.h + 8; used = Math.max(used, y + p.h + 8); x = x * 8 + 4; y += 4;
      c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, p.w, p.h); c.clip(); p.fn(c, p.w, p.h); c.restore(); Y.picId[p.name] = i; Y.picShape[p.name] = p.w / p.h; SHEET.rect[i] = new T.Vector4(x / N, 1 - (y + p.h) / H, p.w / N, p.h / H);
    });
    while (SHEET.rect.length < 96) SHEET.rect.push(new T.Vector4()); for (var i = 0; i < 96; i++) if (!SHEET.rect[i]) SHEET.rect[i] = new T.Vector4();
    Y.sheetUsed = used / H; var t, an = Math.min(8, RP.R.aniso || 1);
    if (RP.Squeeze && RP.Squeeze.can()) { RP.Squeeze.canvas(cv, 'a', { aniso: an }).then(function (p) { Y.sheetU.value = p; }, function (e) { console.warn('yard sheet', e); }); t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; }   // (packed: until it is there, nothing is painted)
    t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = an; return RP.picOnce(t);
  }
  function paintMat() {
    var SL = RP.Scans.L;
    return lit('yard-paint', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, side: T.DoubleSide }, ['void part(){ vec2 e = position.xy; vT = vec4(iB.z, iC.x, iC.y, iC.w + 10.0 * iC.z); vQ = vec4((e - 0.5) * iB.xy, iB.xy); vCol = u24(iB.w); vCol *= vCol;',
      ' bool up = iC.z > 0.5; vec3 p = up ? vec3((e.x - 0.5) * iB.x, e.y * iB.y, 0.0) : vec3((e.x - 0.5) * iB.x, 0.0, (e.y - 0.5) * iB.y); gP = turn(p, iA.w) + iA.xyz; gN2 = up ? turn(vec3(0.0, 0.0, 1.0), iA.w) : vec3(0.0, 1.0, 0.0); }'].join('\n'), '',
      ['uniform sampler2D tPic; uniform vec4 uRect[96]; uniform float uWetY; uniform highp sampler2DArray uSA;', 'const float SIZE[' + SL.length + '] = float[](' + SL.map(function (l) { return l[1].toFixed(2); }).join(',') + '); const vec3 MEAN[' + SL.length + '] = vec3[](' + SL.map(function (l) { return 'vec3(' + l.slice(2, 5).map(function (v) { return v.toFixed(4); }).join(',') + ')'; }).join(',') + ');', 'float boxd(vec2 p, vec2 b){ vec2 d = abs(p) - b; return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }',
        // the paints of real courts (js/city/yards.js, COURT)
        'const vec3 COURT[11] = vec3[](' + Y.COURT.map(function (h) { return 'vec3(' + rgb(h).map(function (v) { return v.toFixed(4); }).join(',') + ')'; }).join(',') + ');',
        // half a basketball court; b: metres from the baseline
        'float hoopLines(float x, float b, float w, float L, float H){ float t = 0.05, a = 0.0; vec2 c = vec2(x, b - 1.6); float far = L; a = max(a, ln(b - 0.025, t, w) * step(abs(x), H)); a = max(a, ln(abs(x) - H + 0.025, t, w)); a = max(a, ln(b - far, t, w)); a = max(a, ln(length(vec2(x, b - far)) - 1.83, t, w));',
        '  a = max(a, ln(abs(x) - 1.83, t, w) * step(b, 5.8)); a = max(a, ln(b - 5.79, t, w) * step(abs(x), 1.85)); a = max(a, ln(length(vec2(x, b - 5.79)) - 1.83, t, w) * step(5.79, b)); a = max(a, b > 1.6 ? ln(length(c) - 6.02, t, w) : ln(abs(x) - 6.02, t, w));',
        '  for (int i = 0; i < 4; i++) a = max(a, step(abs(b - 2.4 - float(i) * 0.9), 0.03) * step(abs(abs(x) - 1.95), 0.09)); return a; }'].join('\n'), [
        'int t = int(vT.x + 0.5); vec3 P = cameraPosition + vFogDir; vec2 q = vQ.xy, W2 = fwidth(q) + 1e-4, u = q / vQ.zw + 0.5, wp = vT.w > 5.0 ? q + vT.w * 3.0 : P.xz; vec2 gX = dFdx(q), gY = dFdy(q), hX = dFdx(wp), hY = dFdy(wp); float w = max(W2.x, W2.y), wear = vT.y, p1 = vT.z, a = 0.0; vec3 c = vCol;',
        'float rub = vn(wp * 7.0) * 0.45 + vn(wp * 2.3 + 5.0) * 0.35 + vn(wp * 27.0) * 0.20, keep = smoothstep(wear - 0.14, wear + 0.10, rub * 0.8 + 0.18);',   // (paint goes first where tyres and feet rub it)
        'if (t == 0) a = cov(q.x, -vQ.z * 0.5, vQ.z * 0.5, W2.x);',
        'else if (t == 1) a = step(fract(q.y / p1), 0.5);',
        'else if (t == 2) a = ln(length(q) - vQ.z * 0.5 + p1 * 0.5, p1, w);',
        'else if (t == 15) a = ln(length(q) - vQ.z * 0.5 + p1 * 0.5, p1, w) * step(0.0, q.y);',
        'else if (t == 3) { int pI = int(p1 + 0.5), ky = pI / 100, st = pI % 10; float hf = float((pI / 10) % 10), L = hf > 0.5 ? vQ.w - 1.2 : vQ.w * 0.5 - 0.6, H = vQ.z * 0.5 - 0.6, b = hf > 0.5 ? q.y + vQ.w * 0.5 - 0.6 : L - abs(q.y), k; a = hoopLines(q.x, b, w, L, H); k = step(abs(q.x), H) * step(0.0, b) * step(b, L + 0.01); vec3 key = ky > 0 ? COURT[ky - 1] : vec3(0.21, 0.045, 0.03), base = vCol; float in_ = step(abs(q.x), 1.83) * step(b, 5.79), arc = b > 1.6 ? step(length(vec2(q.x, b - 1.6)), 6.02) : step(abs(q.x), 6.02); vec3 f = mix(base * 0.8, base, k); if (st == 4) f = mix(f, key, arc * k * (1.0 - in_ * 0.35)); else if (st > 1) f = mix(f, key, in_ * k); if (st == 3) f = mix(f, vec3(0.35, 0.22, 0.03), step(length(vec2(q.x, L - b)), 1.83) * k); f *= 0.86 + 0.24 * rub; float has = pI > 0 ? 1.0 : 0.0; c = mix(f, vec3(0.62), a * keep); a = max(a * keep, has * (0.96 - 0.5 * step(rub, 0.20))); keep = 1.0; }',
        'else if (t == 4) { float r = length(q / vQ.zw) * 2.0, n = vn(q * 3.0 + vT.w * 17.0) * 0.6 + vn(q * 11.0 + vT.w * 5.0) * 0.4; a = smoothstep(1.0, 0.35, r + (n - 0.5) * 0.9) * (0.35 + 0.5 * p1) * (0.6 + 0.6 * n); c = vec3(0.012, 0.011, 0.010); keep = 1.0; }',
        'else if (t == 5) a = cov(abs(fract((q.x + q.y) * 0.7071 / p1) - 0.5) * p1, 0.0, p1 * 0.25, w);',
        'else if (t == 6) { vec4 r = uRect[int(p1 + 0.5)], s = textureGrad(tPic, r.xy + clamp(u, 0.002, 0.998) * r.zw, gX / vQ.zw * r.zw, gY / vQ.zw * r.zw); c = s.rgb * vCol; a = s.a; keep = mix(1.0, keep, step(0.02, wear)); c *= 0.9 + 0.2 * rub; if (!gl_FrontFacing) c = vec3(0.24, 0.25, 0.25); }',
        'else if (t == 7) { float m = vn(vec2(q.y * 0.6, vT.w * 9.0)) * 0.3, s = abs(abs(q.x + m) - p1 * 0.5); a = smoothstep(0.13, 0.07, s) * (0.25 + 0.5 * vn(vec2(q.x * 30.0, q.y * 0.5))) * smoothstep(0.0, 0.2, u.y) * smoothstep(1.0, 0.7, u.y) * 0.8; c = vec3(0.010); keep = 1.0; }',
        'else if (t == 8) { float d = boxd(q, vQ.zw * 0.5 - 0.1) + (vn(q * 3.0 + vT.w) - 0.5) * 0.05; a = smoothstep(0.02, -0.02, d) * 0.80; c = vCol * (0.8 + 0.4 * rub); float s = smoothstep(0.06, 0.02, abs(d)); c = mix(c, vec3(0.010), s * 0.85); a = max(a, s * 0.9); keep = 1.0; }',
        'else if (t == 9) { vec2 s = q * p1 + vT.w * 31.0, g = floor(s), f = s - g; s += (vec2(vn(s * 3.0), vn(s * 3.0 + 9.0)) - 0.5) * 0.28; g = floor(s); f = s - g; float d1 = 9.0, d2 = 9.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 e = vec2(float(i), float(j)), o = e + vec2(h21(g + e), h21(g + e + 7.7)) - f; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } float e = (sqrt(d2) - sqrt(d1)) / p1;',
        '  float on = smoothstep(0.42, 0.62, vn(q * 0.35 + vT.w * 3.0)) * smoothstep(0.5, 0.3, max(abs(u.x - 0.5), abs(u.y - 0.5))), th = 0.004 + 0.012 * vn(q * 1.7) * vn(q * 0.9 + 3.0); a = cov(e, -0.004, th, max(w, 0.004)) * on * 0.85; float gr = smoothstep(0.55, 0.75, vn(q * 1.1 + 40.0)); c = mix(vec3(0.014, 0.013, 0.011), vec3(0.030, 0.050, 0.012), gr); keep = 1.0; }',
        'else if (t == 10) { float X = abs(q.x), Z = abs(q.y), k = 0.05, i = step(X, 5.485) * step(Z, 11.885); a = max(ln(X - 5.46, k, w) * step(Z, 11.885), ln(Z - 11.86, 0.08, w) * step(X, 5.485)); a = max(a, ln(X - 4.115, k, w) * step(Z, 11.885)); a = max(a, ln(Z - 6.4, k, w) * step(X, 4.115)); a = max(a, ln(X, k, w) * step(Z, 6.4)); vec3 f = mix(vCol * vec3(0.55, 0.9, 0.55), vCol, i) * (0.86 + 0.24 * rub); c = mix(f, vec3(0.66), a * keep); a = 0.97; keep = 1.0; }',
        'else if (t == 11) { float X = abs(q.x), Z = vQ.w * 0.5 - q.y, k = 0.05; a = max(ln(X - 3.05, k, w) * step(Z, 10.36), ln(Z - 10.36, k, w) * step(X, 3.05)); a = max(a, ln(Z - 4.88, k, w) * step(X, 3.05)); a = max(a, ln(Z - 7.62, k, w) * step(3.05, X) * step(X, 3.2)); c = vec3(0.62); }',
        'else if (t == 13) { vec2 d = abs(q) - vQ.zw * 0.5 + 0.55; a = 0.72 * smoothstep(0.55, -0.35, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0)); c = vec3(0.006); keep = 1.0; }',
        'else if (t == 14) { float n = vn(vec2(q.x * 1.3, vT.w * 7.0)) * 0.6 + vn(q * 4.0) * 0.4; a = smoothstep(1.0, 0.0, u.y + (n - 0.5) * 0.9) * (0.35 + 0.45 * n) * smoothstep(0.0, 0.04, u.x) * smoothstep(1.0, 0.96, u.x); c = vCol * (0.7 + 0.6 * vn(q * 13.0)); keep = 1.0; }',
        'else if (t == 16) { float lw = 1.07; a = ln(abs(fract(q.x / lw + 0.5) - 0.5) * lw, 0.05, w); c = vec3(0.62); }',
        'else if (t == 17 || t == 18) { float n = vn(q * 0.8 + vT.w * 11.0) * 0.6 + vn(q * 3.1 + vT.w) * 0.4; vec2 e = min(u, 1.0 - u) * vQ.zw; float d = p1 > 0.5 ? (1.0 - length(u * 2.0 - 1.0)) * min(vQ.z, vQ.w) * 0.5 : min(e.x, e.y); a = smoothstep(0.0, 1.0, d * (0.35 + n) - 0.12) * (t == 17 ? 0.92 : 0.96); vec2 g = floor(wp * 22.0); c = vCol * (0.70 + 0.45 * n) * (0.86 + 0.28 * mix(h21(g), 0.5, smoothstep(0.02, 0.08, w))); keep = 1.0; }',
        // a surface of its own (p: which scan of RP.Scans), broken up by stains so it never repeats
        'else if (t == 19) { int id = int(p1 + 0.5); float z = SIZE[id]; vec3 s = textureGrad(uSA, vec3(wp / z, p1), hX / z, hY / z).rgb, s2 = textureGrad(uSA, vec3(wp.yx / z * 0.37 + 0.31, p1), hX / z * 0.37, hY / z * 0.37).rgb; s = mix(s, s2, 0.35) / MEAN[id]; float n = vn(wp * 0.13) * 0.5 + vn(wp * 0.45 + 7.0) * 0.3 + vn(wp * 1.9) * 0.2; c = vCol * mix(vec3(1.0), s, 0.85) * (0.72 + 0.56 * n); c *= 1.0 - 0.35 * smoothstep(0.60, 0.78, vn(wp * 0.31 + 19.0)) * (0.5 + 0.5 * rub); vec2 e = min(u, 1.0 - u) * vQ.zw; a = smoothstep(0.0, 0.05 + wear, min(e.x, e.y) - wear * 0.6 * rub); keep = 1.0; }',
        'else if (t == 22) { float r = min(min(vQ.z, vQ.w) * 0.5, 5.5); a = ln(boxd(q, vQ.zw * 0.5 - r) - r + p1 * 0.5, p1, w); c *= 0.86 + 0.24 * rub; }',   // (a running loop round a field: its outer size, p its width)
        'else if (t == 23) { float n = 0.6283185, g = atan(q.x, q.y), m = abs(mod(g + n, 2.0 * n) - n), R = vQ.z * 0.5, l = length(q); vec2 e2 = vec2(sin(m), cos(m)) * l; float d = dot(e2 - vec2(0.0, R), normalize(vec2(R - 0.45 * R * cos(n), 0.45 * R * sin(n)))); a = cov(d, -99.0, 0.0, w); c *= 0.86 + 0.24 * rub; }',
        'else if (t == 20) { float d = abs(fract((q.y + vQ.w * 0.5) / p1 + 0.5) - 0.5) * p1; a = max(ln(d, 0.10, W2.y), 0.0); a = max(a, step(vQ.w * 0.5 - 0.05, abs(q.y))); }',   // parking bays: lines across, p metres apart
        // paving in flags (o.seed: which way they run, 0 to 1.6 rad; pieces side by side make one floor) (p: 0 five-foot concrete, 1 bluestone, 2 granite in courses), each flag its own age
        'else if (t == 21) { int k = int(p1 + 0.5), id = ' + RP.Scans.id.walk + '; vec2 g = k == 0 ? vec2(1.524) : k == 1 ? vec2(1.22, 0.915) : vec2(0.915, 0.61), o = vec2(P.x * cos(vT.w) - P.z * sin(vT.w), P.x * sin(vT.w) + P.z * cos(vT.w)); float row = floor(o.y / g.y), x = o.x + (k == 0 ? 0.0 : fract(row * 0.5) * g.x + (k == 1 ? h21(vec2(row, 3.0)) * 0.5 : 0.0)); vec2 f = vec2(floor(x / g.x), row), e = abs(fract(vec2(x, o.y) / g + 0.5) - 0.5) * g; float jw = k == 2 ? 0.006 : 0.009, j = max(mix(cov(e.x, -jw, jw, W2.x), jw * 2.0 / g.x, smoothstep(g.x * 0.4, g.x, W2.x)), mix(cov(e.y, -jw, jw, W2.y), jw * 2.0 / g.y, smoothstep(g.y * 0.4, g.y, W2.y))), z = SIZE[id], n = vn(wp * 0.45 + 7.0) * 0.6 + vn(wp * 1.9) * 0.4; vec3 s = textureGrad(uSA, vec3(wp / z, float(id)), hX / z, hY / z).rgb / MEAN[id]; float b = h21(f); c = vCol * mix(vec3(1.0), s, k == 2 ? 0.45 : 0.8) * (0.86 + 0.26 * n) * (1.0 + ((k == 1 ? 0.46 : 0.24) * (b - 0.5)) * smoothstep(1.2, 0.3, w)) * (1.0 - 0.6 * j); if (k == 1) c *= mix(vec3(1.0), vec3(1.09, 1.0, 0.90), step(0.88, b)); a = 1.0; keep = 1.0; }',
        'else a = 0.0;',
        'a *= keep * (t == 19 || t == 21 ? 1.0 - smoothstep(780.0, 890.0, length(vFogDir)) : 1.0 - smoothstep(135.0, 168.0, length(vFogDir))); if (a < 0.008) discard; c *= 1.0 - 0.4 * uWetY; diffuseColor = vec4(c, a);'].join('\n'), { tPic: Y.sheetU, uRect: { value: SHEET.rect }, uWetY: RP.wetU, uSA: RP.Scans.uSA });
  }
  Y.sheetU = { value: null };

  // ------------------------------------------------------------------ a lot
  function Lot(key, o) { this.key = key; this.x = o.x; this.z = o.z; this.yaw = o.yaw || 0; this.y = o.y == null ? null : o.y; this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw); this.passing = !!o.passing; this.set = P.set(); this.N = []; this.G = []; this.K = []; this.B = []; this.H = []; this.n = 0; }
  Y.lot = function (key, o) { return new Lot(key, o); };
  Lot.prototype.frame = function (x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.c = Math.cos(yaw); this.s = Math.sin(yaw); };   // go on in another place (yards.js: one lot a tile)
  Lot.prototype.at = function (x, z, yaw, y) { return { x: this.x + x * this.c + z * this.s, y: y, z: this.z + z * this.c - x * this.s, yaw: M.wrap ? M.wrap(this.yaw + (yaw || 0)) : this.yaw + (yaw || 0) }; };
  Lot.prototype.floor = function (w) { return this.y != null ? this.y : RP.City.floor(w.x, w.z); };
  Lot.prototype.rnd = function () { this.n++; var s = Math.sin(this.n * 12.9898 + this.x * 0.7331 + this.z * 1.3177) * 43758.5453; return s - Math.floor(s); };
  Lot.prototype.pick = function (l) { return l[Math.floor(this.rnd() * l.length)]; };
  Lot.prototype.add = function (m, x, z, yaw, o) {
    o = o || {}; if (P.id[m] == null) { console.warn('yard: no model', m); return null; } var w = this.at(x, z, yaw || 0), fy = this.floor(w), y = fy + (o.y || 0), s = o.s || 1, i = this.set.add(m, w.x, y, w.z, w.yaw, s, o.sy || s, o.tint ? Y.tint(o.tint) : null, o.slot), S = Y.SOLID[m], h = { i: i, m: m, x: w.x, y: y, z: w.z, yaw: w.yaw, floor: fy, net: [], also: [] };
    this.H.push(h); if (S && o.solid !== false) h.b = this.box({ x: w.x + (S.cx || 0) * s * Math.cos(w.yaw) + (S.cz || 0) * s * Math.sin(w.yaw), z: w.z + (S.cz || 0) * s * Math.cos(w.yaw) - (S.cx || 0) * s * Math.sin(w.yaw), hx: S.hx * s, hz: S.hz * s, y0: y + (S.y0 || 0) - (S.y0 ? 0 : 0.1), y1: y + S.h * (o.sy || s), yaw: w.yaw, mat: S.mat || 'metal', cover: S.cover, see: S.see, ramp: S.ramp ? [y + S.ramp[0], y + S.ramp[1]] : null }, h, o.brk === false ? null : o.brk || S.brk);
    if (m === 'mast') this.lamp(x, z, yaw, o.wide ? o.wide * 0.3 : 9, 9, o.wide || 32, o.power || 1.4); else if (m === 'walllamp') this.lamp(x, z, yaw, 1.6, 5, 11, 0.8);
    if (S && S.under && this.G) this.paint('under', x, z, S.hx * 2 * s + 0.7, S.hz * 2 * s + 0.6, yaw, { y: 0.004 }); return h;
  };
  Lot.prototype.box = function (b, h, brk) { if (!b.ramp) delete b.ramp; b.kind = b.kind || 'yard'; if (brk && h) { b.brk = brk; b.h = h; h.lot = this; } this.B.push(b); return b; };
  Lot.prototype.solid = function (o) { var w = this.at(o.x, o.z, o.yaw || 0), f = this.floor(w); return this.box(Object.assign({}, o, { x: w.x, z: w.z, yaw: w.yaw, y0: f + (o.y0 == null ? -0.1 : o.y0), y1: f + o.y1 })); };
  Lot.prototype.net = function (t, x, y, z, yaw, w, h, o) { o = o || {}; var a = this.at(x, z, yaw || 0), k = this.N.length; this.N.push(a.x, this.floor(a) + y, a.z, a.yaw, w, h, Y.NET[t], pack(rgb(o.tint || '#a9adb0')), 0, 0, o.bulge || 0, this.rnd()); return k; };
  Lot.prototype.paint = function (t, x, z, w, l, yaw, o) { o = o || {}; var a = this.at(x, z, yaw || 0); (t === 'slab' || t === 'flags' ? this.K : this.G).push(a.x, this.floor(a) + (o.y == null ? 0.012 : o.y), a.z, a.yaw, w, l, Y.PAINT[t], pack(rgb(o.c || '#d9d6cc')), o.wear == null ? 0.3 : o.wear, o.p || 0, 0, o.seed == null ? this.rnd() : o.seed); };
  // the ground itself: slab('asphalt', x, z, w, l, yaw, { c: '#8a8985' })
  Lot.prototype.slab = function (scan, x, z, w, l, yaw, o) { o = Object.assign({ y: 0.006, wear: 0.0 }, o); o.p = RP.Scans.id[scan]; this.paint('slab', x, z, w, l, yaw || 0, o); };
  Lot.prototype.line = function (x0, z0, x1, z1, w, o) { this.paint('line', (x0 + x1) / 2, (z0 + z1) / 2, w || 0.1, Math.hypot(x1 - x0, z1 - z0), Math.atan2(x1 - x0, z1 - z0), o); };
  // electric light: a pool on the ground reach m ahead of the lamp's foot, and the glow of its head h m up (quiet: no glow, the lamp isn't in sight; night.js paints both, frame by frame, near you)
  Lot.prototype.lamp = function (x, z, yaw, reach, h, radius, power, quiet) { var w = this.at(x, z, yaw || 0), k = power || 1; (this.lit = this.lit || []).push([w.x, this.floor(w), w.z, Math.sin(w.yaw), Math.cos(w.yaw), reach || 0, h, radius || 20, k, quiet ? 1 : 0]); };
  Y.shine = function () {
    var G = RP.Night, n = 0; Y.shining = 0; if (!G || !G.spot || !(G.k > 0.03)) return; var c = RP.R.camera.position, k, L, i, l, d, f; for (k in Y.lots) { L = Y.lots[k]; if (!L.lit || L.mx == null || Math.hypot(L.mx - c.x, L.mz - c.z) > L.r + 380) continue; for (i = 0; i < L.lit.length; i++) {
      l = L.lit[i]; d = Math.hypot(l[0] - c.x, l[2] - c.z); if (d > 380) continue; if (!l[9]) G.glow(l[0] + l[3] * 0.4, l[1] + l[6], l[2] + l[4] * 0.4, l[8] * 1.1, 1.0, 0.93, 0.78); f = Math.min(1, (125 - d) / 35) * l[8]; if (f <= 0 || n >= 28) continue; n++; G.spot(l[0] + l[3] * l[5], l[1] + l[6] * 0.7, l[2] + l[4] * l[5], l[7], 1.0 * f, 0.90 * f, 0.72 * f); } } Y.shining = n;
  };
  // a picture that hangs on a thing goes when the thing does
  Lot.prototype.hang = function (h) { if (h) (h.pics = h.pics || []).push(this.G.length - F); };
  // a picture: on a wall or a board (h high, standing on y), or on the ground (flat: true, l long)
  Lot.prototype.sign = function (pic, x, y, z, w, h, yaw, o) { o = o || {}; if (Y.picId[pic] == null) { console.warn('yard: no picture', pic); return; } var a = this.at(x, z, yaw || 0); h = h || w / Y.picShape[pic]; this.G.push(a.x, this.floor(a) + y, a.z, a.yaw, w, h, Y.PAINT.pic, pack(rgb(o.c || '#ffffff')), o.wear || 0, Y.picId[pic], o.flat ? 0 : 1, this.rnd()); return this.G.length - F; };
  // a fence from post to post. gaps: [[from, to] ...] in metres along it that stay open
  Lot.prototype.fence = function (pts, o) {
    o = o || {}; var h = o.h || 2.44, out = [], d0 = 0, self = this, k = h / 2.44; for (var i = 0; i < pts.length - 1; i++) {
      var ax = pts[i][0], az = pts[i][1], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az, L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 3.05)), st = L / n, yaw = Math.atan2(-dz, dx);
      for (var j = 0; j < n; j++) {
        var a = d0 + j * st, open = (o.gaps || []).some(function (g) { return a + st > g[0] + 0.2 && a < g[1] - 0.2; }), x = ax + dx * j / n, z = az + dz * j / n; if (open) continue;
        var q = self.add(o.low ? 'baylow' : 'bay', x, z, yaw, { s: st / 3.05, sy: k, solid: false }), w = self.at(x + dx / n / 2, z + dz / n / 2, yaw), f = self.floor(w), H = h + (o.top ? 0.35 : 0);
        q.net.push(self.net('link', x, 0.04, z, yaw, st, h - 0.06, { tint: o.tint })); if (o.cloth) q.net.push(self.net('cloth', x + Math.sin(yaw) * 0.03, 0.1, z + Math.cos(yaw) * 0.03, yaw, st, h - 0.2, { tint: o.cloth })); if (o.top) q.net.push(self.net(o.top, x, h - 0.02, z, yaw, st, o.top === 'razor' ? 0.52 : 0.36, { tint: '#b9bdc0' }));
        q.len = st; q.b = self.box({ x: w.x, z: w.z, hx: st / 2, hz: 0.05, y0: f - 0.1, y1: f + (o.top ? h + 0.3 : h), yaw: w.yaw, mat: 'metal', see: !o.cloth, thru: true, kind: 'fence' }, q, o.brk === false ? null : o.brk || { how: 'bay', v: 4.5, drag: 0.09, kind: 'fence' }); out.push(q);
        if (!out.length || j === n - 1) { var last = i === pts.length - 2 || (o.gaps || []).some(function (g) { return Math.abs(a + st - g[0]) < st; }); if (last) self.add('post', ax + dx * (j + 1) / n, az + dz * (j + 1) / n, yaw, { sy: k, solid: false }); }
      }
      (o.gaps || []).forEach(function (g) { [g[0]].forEach(function (e) { if (e > d0 && e < d0 + L) self.add('post', ax + dx * (e - d0) / L, az + dz * (e - d0) / L, yaw, { s: 1.6, sy: k * 1.04, solid: false }); }); }); d0 += L;
    }
    return out;
  };
  Lot.prototype.done = function () {
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, eat = function (x, z, r) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); }, i, l = this.set.l, N = P.N;
    for (i = 0; i < this.set.n; i++) eat(l[i * N], l[i * N + 2], 1); for (i = 0; i < this.N.length; i += F) eat(this.N[i], this.N[i + 2], this.N[i + 4]); for (i = 0; i < this.G.length; i += F) eat(this.G[i], this.G[i + 2], Math.max(this.G[i + 4], this.G[i + 5]) / 2); for (i = 0; i < this.K.length; i += F) eat(this.K[i], this.K[i + 2], Math.max(this.K[i + 4], this.K[i + 5]) / 2);
    this.mx = (x0 + x1) / 2; this.mz = (z0 + z1) / 2; this.r = Math.hypot(x1 - x0, z1 - z0) / 2; this.N = new Float32Array(this.N); this.G = new Float32Array(this.G); this.K = new Float32Array(this.K);
    // (put sorts them into cells: find each again by where it stands)
    if (this.passing) this.H = this.H.filter(function (h) { return h.b && h.b.brk; });   // (only what can break is ever looked for again)
    var at = {}, s = this.set, key = 'yard ' + this.key, want = {}; this.H.forEach(function (h) { want[P.id[h.m]] = true; }); if (s.n) { P.put(key, s); if (this.H.length) for (i = 0; i < s.n; i++) { var w = i * N; if (!want[s.a[w + 7]]) continue; var id = s.a[w] + ' ' + s.a[w + 2] + ' ' + s.a[w + 7] + ' ' + s.a[w + 1]; (at[id] = at[id] || []).push(w); } this.H.forEach(function (h) { var q = at[Math.fround(h.x) + ' ' + Math.fround(h.z) + ' ' + P.id[h.m] + ' ' + Math.fround(h.y)]; h.a = s.a; h.w = q && q.length ? q.shift() : -1; }); }
    slabs.put(key, this.K, this.mx, this.mz, this.r); nets.put(key, this.N, this.mx, this.mz, this.r); paints.put(key, this.G, this.mx, this.mz, this.r); if (this.cars) RP.Parked.stand(key, this.cars); Y.lots[this.key] = this; this.keep(); return this;
  };
  Lot.prototype.near = function (on) {
    if (!!this.on === !!on) return; this.on = !!on; var W = RP.W, i; if (on) for (i = 0; i < this.B.length; i++) { if (!this.B[i].gone) W.addBox(this.B[i]); } else for (i = 0; i < this.B.length; i++) W.drop(this.B[i]); if (W.nav && Math.abs(this.mx - W.nav.x0 - 84) < 84 + this.r && Math.abs(this.mz - W.nav.z0 - 84) < 84 + this.r) W.navStale = true;
  };
  // back to how it was built: whatever was knocked over stands again
  Lot.prototype.keep = function () { this.a0 = this.set.a && this.set.a.slice(); this.N0 = this.N.slice(); this.G0 = this.G.slice(); };
  Lot.prototype.reset = function () {
    for (var i = moving.length - 1; i >= 0; i--) if (moving[i].h.lot === this) moving.splice(i, 1); var W = RP.W, self = this; if (!this.a0) return; this.set.a.set(this.a0); this.N.set(this.N0); this.G.set(this.G0); this.H.forEach(function (h) { h.bent = false; });
    this.B.forEach(function (b) { if (b.x0 != null) W.shift(b, b.x0, b.z0); if (b.gone) { b.gone = false; if (self.on) W.addBox(b); } }); Y.dirty(); W.navStale = true;
  };
  // a thing and what hangs on it slide along (metres, in the lot's frame), its box with them
  Lot.prototype.slide = function (h, dx, dz) { if (!h || h.w < 0 || h.b && h.b.gone) return; var wx = dx * this.c + dz * this.s, wz = dz * this.c - dx * this.s, b = h.b; shift(h, wx, 0, wz); if (b) { if (b.x0 == null) { b.x0 = b.x; b.z0 = b.z; } if (this.on) RP.W.shift(b, b.x + wx, b.z + wz); else { b.x += wx; b.z += wz; } } Y.dirty(); };
  // a car of the same make every time: body in its colour, the rest as it is
  // The city's own kinds stand there as they do at the kerb (js/parked.js): the same shapes, solid, and to be taken, pushed or shot. Ours are for what it has no
  // shapes for (the tow lorry)
  var REAL = { saloon: ['saloon', 'hatch', 'saloon', 'muscle', 'blackcar'], wagon: ['crossover', 'suv', 'minivan'], coupe: ['muscle'], van: ['van'], pickup: ['pickup'], cab: ['cab'], cabsuv: ['cabsuv'], icecream: ['icecream'] };
  Lot.prototype.car = function (m, x, z, yaw, tint, o) {
    o = o || {}; var k = REAL[m] || !Y.SOLID[m] && RP.Cars.kinds[m] && [m]; if (k) { var w = this.at(x, z, yaw || 0), r = Math.sin(w.x * 7.13 + w.z * 3.71) * 9137.7; r -= Math.floor(r); (this.cars = this.cars || []).push({ x: w.x, y: this.floor(w) + (o.y || 0), z: w.z, yaw: w.yaw, k: k[Math.floor(r * k.length)], hex: tint }); return null; }
    var h = this.add(m, x, z, yaw, Object.assign({ tint: tint }, o)); this.add(m + '+', x, z, yaw, { s: o.s, y: o.y, solid: false }); return h;
  };
  Lot.prototype.drop = function () { this.near(false); var key = 'yard ' + this.key; if (this.cars) RP.Parked.stand(key, null); P.drop(key); nets.drop(key); paints.drop(key); slabs.drop(key); delete Y.lots[this.key]; for (var i = moving.length - 1; i >= 0; i--) if (moving[i].h.lot === this) moving.splice(i, 1); };
  Y.dirty = function () { P.dirty(); nets.stale = paints.stale = true; };


  // ------------------------------------------------------------------ giving way
  var moving = [], buf = [], _l = {}, _v = null;
  function shift(h, dx, dy, dz) { var i, L = h.lot; h.a[h.w] += dx; h.a[h.w + 1] += dy; h.a[h.w + 2] += dz; for (i = 0; i < h.net.length; i++) { L.N[h.net[i]] += dx; L.N[h.net[i] + 1] += dy; L.N[h.net[i] + 2] += dz; } }
  function tilt(h, a, way) { var i, L = h.lot; h.a[h.w + 8] = a ? 2000 + a : 0; h.a[h.w + 9] = way; for (i = 0; i < h.net.length; i++) { L.N[h.net[i] + 8] = a; L.N[h.net[i] + 9] = way; } }
  Y.shift = shift; Y.tilt = tilt;
  // Y.smash(box, vx, vz, by): it gives way, going vx, vz
  Y.smash = function (b, vx, vz, by) {
    var h = b.h, k = b.brk, sp = Math.hypot(vx, vz); if (!k || b.gone || !h || h.w < 0) return; b.gone = true; RP.W.drop(b); RP.W.navStale = true; var ux = vx / (sp || 1), uz = vz / (sp || 1), v = Math.min(sp, 22);
    var m = { h: h, how: k.how, vx: 0, vy: 0, vz: 0, lean: 0, t: 0, by: by }, side = Math.sin(h.yaw) * ux + Math.cos(h.yaw) * uz >= 0 ? h.yaw : h.yaw + Math.PI;
    if (k.how === 'bay' || k.how === 'gate') { m.way = side; m.tip = 2 + v * 0.35; m.end = 1.50; m.vx = ux * v * 0.55; m.vz = uz * v * 0.55; m.vy = 0.6; h.net.forEach(function (n) { h.lot.N[n + 10] = 0.35 * (Math.abs(side - h.yaw) < 1 ? 1 : -1); }); }
    else if (k.how === 'fall') { m.way = Math.atan2(ux, uz); m.tip = 1.2 + v * 0.2; m.end = 1.52; m.vx = ux * v * 0.25; m.vz = uz * v * 0.25; }
    else { m.way = Math.atan2(ux, uz); m.tip = 5 + v * 0.3; m.end = 0; m.spin = (h.lot.rnd() - 0.5) * 12; m.vx = ux * v * 0.9; m.vz = uz * v * 0.9; m.vy = 1.4 + v * 0.16; }
    (h.pics || []).forEach(function (i) { h.lot.G[i + 5] = 0; }); moving.push(m); if (h.onBreak) h.onBreak(by); var x = b.x, z = b.z, y = b.y0 + 0.6, A = RP.Audio, X = RP.FX;
    if (!_v) _v = new T.Vector3(); _v.set(x, y, z); if (A && A.impact) { A.impact(b.mat, _v, 1.3); if (A.thud) A.thud(_v, 1.2); } if (X && X.dust) { X.dust(x, y, z, ux, 0.5, uz, '#9a9184', 7, 0.5, 2.5); if (b.mat === 'metal') X.sparks(x, y, z, ux, 0.4, uz, 12); if (b.mat === 'wood') X.chunks(x, y, z, ux, 0.6, uz, '#9a7a52', 12); }
    RP.emit('broke', { kind: k.kind || h.m, pos: new T.Vector3(x, y, z), by: by || null, mat: b.mat, set: h.lot.key });
  };
  // the bays either side of a broken one lean over with it
  function neighbours(b, vx, vz) { var W = RP.W, L = W.near(b.x, b.z, b.hx * 2 + 1, []), i, sp = Math.hypot(vx, vz) || 1; for (i = 0; i < L.length; i++) { var o = L[i]; if (o === b || !o.brk || o.brk.how !== 'bay' || o.h.lot !== b.h.lot || Math.hypot(o.x - b.x, o.z - b.z) > b.hx + o.hx + 0.6 || o.h.bent) continue; o.h.bent = true; var d = Math.sin(o.h.yaw) * vx / sp + Math.cos(o.h.yaw) * vz / sp; tilt(o.h, 0.22, d >= 0 ? o.h.yaw : o.h.yaw + Math.PI); o.h.net.forEach(function (n) { o.h.lot.N[n + 10] = 0.25 * (d >= 0 ? 1 : -1); }); } }
  // cars: a circle at whichever end goes first, tried just before the car itself bumps into the boxes
  function cars() {
    var L = RP.Vehicles && RP.Vehicles.list; if (!L) return; for (var i = 0; i < L.length; i++) {
      var v = L[i], q = v.v || 0, sp = Math.abs(q); if (sp < 1.2 || !v.ty || v.ty.water) continue; var s = Math.sin(v.yaw - (v.slip || 0)), c = Math.cos(v.yaw - (v.slip || 0)), d = q < 0 ? -1 : 1, r = v.ty.wid / 2 + 0.12, e = v.ty.len / 2 - v.ty.wid / 2 + 0.15 + sp / 45;
      RP.W.near(v.pos.x, v.pos.z, v.ty.len / 2 + 3, buf); var n = RP.W.nearN; for (var j = 0; j < n; j++) {
        var b = buf[j]; if (!b.brk || b.gone || sp < b.brk.v || b.y0 > v.pos.y + 1.6 || b.y1 < v.pos.y + 0.1) continue; var hit = false; for (var k = 0; k < 3 && !hit; k++) { RP.W.toLocal(b, v.pos.x + s * d * e * k / 2, v.pos.z + c * d * e * k / 2, _l); hit = Math.abs(_l.x) < b.hx + r * 0.8 && Math.abs(_l.z) < b.hz + r; } if (!hit) continue;
        Y.smash(b, s * q, c * q, v.driver || null); if (b.brk.how === 'bay') neighbours(b, s * q, c * q); v.v *= 1 - b.brk.drag; if (v.vx != null) { v.vx *= 1 - b.brk.drag; v.vz *= 1 - b.brk.drag; } if (v.hit != null || b.brk.drag > 0.05) v.hit = Math.max(v.hit || 0, sp * b.brk.drag); if (b.brk.drag > 0.05 && v.hp) v.hp -= Math.min(4, sp * b.brk.drag);
      }
    }
  }
  Y.step = function (dt) {
    cars(); if (!moving.length) return; Y.dirty(); for (var i = moving.length - 1; i >= 0; i--) {
      var m = moving[i], h = m.h; m.t += dt; var f = RP.City.floor(h.a[h.w], h.a[h.w + 2]), y = h.a[h.w + 1], dy;
      if (m.end) { m.lean = Math.min(m.end, m.lean + m.tip * dt * (0.5 + m.lean)); m.vy -= 9.8 * dt; dy = m.vy * dt; if (y + dy < f + 0.05) { dy = f + 0.05 - y; m.vy = 0; var q = Math.exp(-dt * 3.2); m.vx *= q; m.vz *= q; } shift(h, m.vx * dt, dy, m.vz * dt); tilt(h, m.lean, m.way); if (m.t > 0.5 && m.lean >= m.end && Math.hypot(m.vx, m.vz) < 0.25) moving.splice(i, 1); }
      else { m.vy -= 9.8 * dt; dy = m.vy * dt; m.lean += m.tip * dt; h.a[h.w + 3] += (m.spin || 0) * dt; var low = f + Math.abs(Math.sin(m.lean)) * (Y.SOLID[h.m].hx || 0.3); if (y + dy < low) { dy = low - y; if (m.vy < 0) m.vy *= -0.3; q = Math.exp(-dt * 4); m.vx *= q; m.vz *= q; m.spin *= q; m.tip *= Math.exp(-dt * 5); m.lean += (Math.round(m.lean / (Math.PI / 2)) * Math.PI / 2 - m.lean) * Math.min(1, dt * 8); } shift(h, m.vx * dt, dy, m.vz * dt); tilt(h, m.lean || 0.001, m.way); if (m.t > 1 && Math.hypot(m.vx, m.vz) < 0.15 && m.vy < 0.3 || m.t > 9) moving.splice(i, 1); }
    }
  };

  // ------------------------------------------------------------------ one system for all of it (before Streets, which sends the pools' models to the card)
  Y.jobs = []; Y.makers = [];   // models.js: functions that call P.model
  RP.sys.add('yardkit', {
    order: 11.5,
    load: function () { var i = 0, t0 = performance.now(); return (function next() { var t = performance.now(); while (i < Y.jobs.length && performance.now() - t < 12) Y.jobs[i++](); if (i < Y.jobs.length) return new Promise(function (ok) { setTimeout(ok, 0); }).then(next); Y.buildMs = performance.now() - t0; })(); },
    init: function () { Y.sheetU.value = sheet(); var pm = paintMat(); nets.make(netMat(), 4, 3).renderOrder = 4; slabs.make(pm, 1, 1).renderOrder = 1; paints.make(pm, 1, 1).renderOrder = 2; },
    step: function (dt) { Y.step(dt); },
    frame: function () { var f = RP.R.camera.position; Y.shine(); nets.frame(f.x, f.z); slabs.frame(f.x, f.z); paints.frame(f.x, f.z); }
  });
})();
