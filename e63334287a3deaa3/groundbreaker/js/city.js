/*
 * The town and how it breaks (GB.City).
 *
 * A building is a box of cells, 4 x 4 m and one floor (3.6 m) high, cut beforehand like a chocolate bar. Until something hits it, it is
 * twenty-odd triangles in one big mesh with its neighbours: the windows are drawn by the material. The first cell that goes takes the
 * building out of that mesh and gives it one of its own, made from the cells that are left, WITH THE SAME MATERIAL AND THE SAME WALL
 * COORDINATES, so nothing on it changes but the hole. Round a hole: the rooms behind, papered; broken floors; and a ragged fringe of wall.
 *
 *   City.hit(p, r, dir, o)     everything within r of p breaks. o: { speed: how fast the pieces leave, quiet }     -> cells broken
 *   City.breach(body, r, v)    the cells a moving body is in give way                                             -> cells broken
 *   City.inside(p)             the building p is in, or null
 *
 * Weight (after Red Faction: Guerrilla's per-floor idea): a floor that has lost too many of its cells for what stands on it gives way,
 * and everything above comes down through it, floor by floor, into dust. Cells no longer joined to the ground fall as rubble.
 * What is faked: rubble never rests on rubble, broken pieces are a fixed number re-used oldest first, and dust hides both.
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, W = GB.W, F = GB.FX, V3 = T.Vector3, C = GB.City = { list: [], count: 0, budget: 0, falls: [], onBreak: null }, CX = 4, CH = 3.6;
  C.CX = CX; C.CH = CH;

  // ------------------------------------------------------------------ the one material of the whole town
  // aF: u along the wall (m), v up it (m), style + a number of its own, what it is: 0 front, 1 roof, 2 papered room, 3 broken edge, 4 floor or ceiling, 5 plain
  var HEAD = ['varying vec4 vF; varying vec3 vCol;', 'float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }',
    'float bx(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }',
    'float wBox(vec2 p, vec2 a, vec2 b, vec2 w){ return bx(p.x, a.x, b.x, w.x) * bx(p.y, a.y, b.y, w.y); }',
    'vec3 glassC(vec2 id, vec2 p, float sd){ float h = h1(id + sd); float st = step(0.5, fract((p.x + p.y * 0.8 + h * 3.0) * 0.55)); vec3 g = mix(vec3(0.075, 0.20, 0.29), vec3(0.20, 0.42, 0.52), st * 0.75); if (h > 0.80) g = mix(vec3(0.85, 0.74, 0.55), vec3(0.72, 0.42, 0.33), step(0.92, h)); return g; }'].join('\n');
  var ALB = ['float kind = floor(vF.w + 0.5), sty = floor(vF.z), sd = floor(fract(vF.z) * 97.0 + 0.5); vec3 wall = diffuseColor.rgb;',
    'if (kind < 0.5) { vec2 q = vec2(vF.x / 4.0, vF.y / 3.6), id = floor(q), p = fract(q), w = max(fwidth(q), vec2(1e-4)); float far = smoothstep(0.22, 0.6, max(w.x, w.y)); vec3 c = wall; float avg = 0.38;',
    ' vec3 dark = wall * vec3(0.55, 0.50, 0.68), lite = min(wall * 1.18 + 0.03, vec3(1.0)); vec3 gl = glassC(id, p * vec2(4.0, 3.6), sd);',
    // a shop, along the street
    ' if (vF.y < 3.6) { float sh = h1(vec2(floor(vF.x / 8.0), sd)); vec3 pc = sh < 0.25 ? vec3(0.10, 0.34, 0.36) : sh < 0.5 ? vec3(0.50, 0.12, 0.13) : sh < 0.75 ? vec3(0.62, 0.40, 0.10) : vec3(0.16, 0.17, 0.32); c = pc; vec3 g2 = mix(vec3(0.09, 0.17, 0.22), vec3(0.24, 0.42, 0.48), step(0.55, fract((vF.x + vF.y) * 0.21))); c = mix(c, g2, wBox(p, vec2(0.07, 0.16), vec2(0.93, 0.74), w)); c = mix(c, vec3(0.93, 0.88, 0.76), bx(p.y, 0.83, 0.93, w.y) * 0.9); c = mix(c, dark, bx(p.y, 0.965, 1.1, w.y)); avg = 0.0; }',
    ' else if (sty < 0.5) {',   // tall windows with shutters, a sill and a band at each floor
    '  float win = wBox(p, vec2(0.34, 0.20), vec2(0.66, 0.80), w), fr = wBox(p, vec2(0.31, 0.17), vec2(0.69, 0.83), w), shu = wBox(p, vec2(0.17, 0.20), vec2(0.83, 0.80), w); vec3 sc = h1(vec2(sd, 3.0)) < 0.5 ? vec3(0.10, 0.36, 0.34) : vec3(0.22, 0.26, 0.48);',
    '  c = mix(c, sc * (0.85 + 0.3 * step(0.5, fract(p.y * 14.0))), shu * (1.0 - far)); c = mix(c, lite, fr); c = mix(c, gl, win); c = mix(c, dark, win * bx(p.y, 0.74, 0.81, w.y)); c = mix(c, lite, wBox(p, vec2(0.28, 0.13), vec2(0.72, 0.17), w)); c = mix(c, dark, bx(p.y, 0.0, 0.03, w.y) * 0.8); }',
    ' else if (sty < 1.5) {',   // long bands of glass
    '  float win = bx(p.y, 0.30, 0.86, w.y), mul = 1.0 - bx(fract(p.x * 3.0), 0.05, 0.95, w.x * 3.0); c = mix(c, gl, win); c = mix(c, dark, win * bx(p.y, 0.79, 0.87, w.y)); c = mix(c, lite, win * mul * (1.0 - far)); c = mix(c, lite, bx(p.y, 0.24, 0.30, w.y)); avg = 0.55; }',
    ' else if (sty < 2.5) {',   // brick, square windows in pairs with pale lintels
    '  vec2 b = vec2(p.x * 2.0, p.y); vec2 fb = vec2(fract(b.x), b.y), wb = vec2(w.x * 2.0, w.y); float win = wBox(fb, vec2(0.24, 0.26), vec2(0.76, 0.76), wb); float co = step(0.93, fract(vF.y * 2.2)) * (1.0 - smoothstep(0.05, 0.2, w.y)); c = mix(c, c * 0.88, co); c = mix(c, vec3(0.92, 0.86, 0.74), wBox(fb, vec2(0.18, 0.76), vec2(0.82, 0.84), wb)); c = mix(c, vec3(0.92, 0.86, 0.74), wBox(fb, vec2(0.18, 0.21), vec2(0.82, 0.26), wb)); c = mix(c, glassC(vec2(floor(b.x) + id.x * 2.0, id.y), p, sd), win); c = mix(c, dark * 0.7, win * bx(fb.y, 0.69, 0.77, w.y)); c = mix(c, vec3(0.92, 0.86, 0.74), win * bx(fb.x, 0.48, 0.52, wb.x) * (1.0 - far)); }',
    ' else {',                  // a glass tower: panes in a pale grid, the sky in them
    '  vec2 g = fract(vec2(p.x * 2.0, p.y)); float pane = wBox(g, vec2(0.05, 0.05), vec2(0.95, 0.95), vec2(w.x * 2.0, w.y)); vec3 dv = normalize(vWp - cameraPosition); float sky = smoothstep(-0.2, 0.5, dv.y + 0.3 * step(0.5, fract((vF.x + vF.y * 0.6 + sd) * 0.045))); vec3 gc = mix(vec3(0.09, 0.27, 0.38), vec3(0.36, 0.66, 0.78), sky); gc *= 0.93 + 0.14 * h1(id + sd); c = mix(lite, gc, pane); c = mix(c, lite, bx(p.y, 0.0, 0.07, w.y)); avg = 0.0; }',
    ' vec3 fc = mix(wall, vec3(0.16, 0.30, 0.38), avg); diffuseColor.rgb = mix(c, fc, avg > 0.0 ? far : 0.0); }',
    'else if (kind < 1.5) { float g = step(0.965, fract(vF.x / 3.0)) + step(0.965, fract(vF.y / 3.0)); diffuseColor.rgb = mix(wall, wall * 0.86, min(1.0, g) * (1.0 - smoothstep(0.02, 0.1, fwidth(vF.x)))); }',
    // a room: paper in one of six colours, a skirting, a door or a picture
    'else if (kind < 2.5) { vec2 q = vec2(vF.x / 4.0, vF.y / 3.6), id = floor(q), p = fract(q); float h = h1(id * 1.7 + sd); vec3 pc = h < 0.17 ? vec3(0.80, 0.52, 0.36) : h < 0.34 ? vec3(0.42, 0.60, 0.50) : h < 0.5 ? vec3(0.84, 0.72, 0.46) : h < 0.67 ? vec3(0.62, 0.38, 0.42) : h < 0.84 ? vec3(0.46, 0.50, 0.68) : vec3(0.80, 0.74, 0.64); float st = step(0.5, fract(p.x * 10.0)) * step(0.4, fract(h * 7.0)); vec3 c = pc * (0.9 + 0.12 * st) * 0.82; if (p.y < 0.05) c = vec3(0.86, 0.80, 0.68); float dr = step(0.55, fract(h * 13.0)); c = mix(c, vec3(0.34, 0.18, 0.12), dr * wBox(p, vec2(0.58, 0.0), vec2(0.82, 0.60), vec2(0.005))); c = mix(c, mix(vec3(0.9), vec3(0.15, 0.3, 0.4), step(0.5, fract(h * 29.0))), (1.0 - dr) * wBox(p, vec2(0.30, 0.45), vec2(0.62, 0.70), vec2(0.005))); diffuseColor.rgb = c; }',
    // broken: raw umber, courses of block, rust
    'else if (kind < 3.5) { float n = h1(floor(vWp.xz * 2.3) + floor(vWp.y * 3.0)); diffuseColor.rgb = mix(vec3(0.23, 0.105, 0.065), vec3(0.40, 0.19, 0.11), n) * (step(0.09, fract(vWp.y * 2.6)) * 0.35 + 0.65); }',
    'else if (kind < 4.5) { float bo = step(0.05, fract(vF.x * 1.6)); diffuseColor.rgb = mix(vec3(0.20, 0.10, 0.07), vec3(0.50, 0.31, 0.18), bo); }'].join('\n');
  var mat = null; C.mat = function () {
    if (!mat) { mat = GB.Ink.wrap(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }), { key: 'town', vhead: 'attribute vec4 aF; varying vec4 vF;', vmain: 'vF = aF;', head: HEAD.replace(' varying vec3 vCol;', ''), albedo: '' });
      var ob = mat.onBeforeCompile; mat.onBeforeCompile = function (sh) { ob(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + ALB); }; mat.userData.keep = true; }
    return mat;
  };

  GB.R.early.push(function () { var b = new Buf(); b.box(0, 0, 0, 1, 1, 1, [1, 1, 1], 0); var m = new T.Mesh(b.geo(), C.mat()); m.receiveShadow = true; return m; });

  // ------------------------------------------------------------------ writing triangles
  function Buf() { this.p = []; this.n = []; this.f = []; this.c = []; this.i = []; }
  // four corners counted round, a normal, the wall coordinates of each corner, style and kind
  Buf.prototype.quad = function (a, b, c, d, nx, ny, nz, uv, sty, kind, col) { var o = this.p.length / 3; this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); for (var i = 0; i < 4; i++) { this.n.push(nx, ny, nz); this.f.push(uv[i * 2], uv[i * 2 + 1], sty, kind); this.c.push(col[0], col[1], col[2]); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  Buf.prototype.tri = function (a, b, c, nx, ny, nz, uv, sty, kind, col) { var o = this.p.length / 3; this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (var i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.f.push(uv[i * 2], uv[i * 2 + 1], sty, kind); this.c.push(col[0], col[1], col[2]); } this.i.push(o, o + 1, o + 2); };
  Buf.prototype.box = function (x0, y0, z0, x1, y1, z1, col, kind, skipBottom) { var k = kind == null ? 5 : kind, u = [0, 0, 1, 0, 1, 1, 0, 1], q = this; q.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, u, 0, k, col); q.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, u, 0, k, col); q.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, u, 0, k, col); q.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, u, 0, k, col); q.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, u, 0, k, col); if (!skipBottom) q.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, u, 0, k, col); };
  Buf.prototype.geo = function () { var g = new T.BufferGeometry(), N = this.p.length / 3; g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); var nb = new Int8Array(this.n.length); for (var i = 0; i < nb.length; i++) nb[i] = Math.round(this.n[i] * 127); g.setAttribute('normal', new T.BufferAttribute(nb, 3, true)); g.setAttribute('aF', new T.BufferAttribute(new Float32Array(this.f), 4)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.c), 3)); g.setIndex(new T.BufferAttribute(N > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g; };
  C.Buf = Buf;

  // ------------------------------------------------------------------ a building
  // o: { x, z (corner), nx, nz, ny, y0, style 0..3, col [r,g,b] linear, roof [r,g,b], props }
  function Building(o) {
    this.x = o.x; this.z = o.z; this.y0 = o.y0 || 0; this.nx = o.nx; this.nz = o.nz; this.ny = o.ny; this.tough = o.tough; this.sty = o.style + (((o.x * 7.13 + o.z * 3.71) % 1 + 1) % 1) * .98; this.style = o.style; this.col = o.col; this.roof = o.roof || [.55, .5, .46]; this.name = o.name || ''; this.tough = o.tough || 1;
    this.w = this.nx * CX; this.d = this.nz * CX; this.h = this.ny * CH; this.cells = null; this.left = this.nx * this.ny * this.nz; this.total = this.left; this.cut = false; this.mesh = null; this.dirty = false; this.props = o.props || [];
    this.box = W.addBox({ x: this.x + this.w / 2, z: this.z + this.d / 2, y0: this.y0, y1: this.y0 + this.h, hx: this.w / 2, hz: this.d / 2, mat: 'stone', kind: 'house', bld: this }); C.list.push(this);
  }
  var BP = Building.prototype;
  BP.id = function (i, j, k) { return (j * this.nz + k) * this.nx + i; };                       // i along x, j up, k along z
  BP.has = function (i, j, k) { if (i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz) return 0; return this.cells ? this.cells[(j * this.nz + k) * this.nx + i] : 1; };
  BP.open = function () { if (this.cells) return; this.cells = new Uint8Array(this.nx * this.ny * this.nz).fill(1); this.cut = true; this.box.cut = true; if (this.range) C.hideRange(this); };

  // the walls of the whole, untouched: a few big faces (into the shared mesh)
  BP.shell = function (b) {
    var x0 = this.x, x1 = x0 + this.w, z0 = this.z, z1 = z0 + this.d, y0 = this.y0, y1 = y0 + this.h, s = this.sty, c = this.col, h = this.h, w = this.w, d = this.d;
    b.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, [0, 0, w, 0, w, h, 0, h], s, 0, c); b.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, [w, 0, 0, 0, 0, h, w, h], s, 0, c);
    b.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, [d, 0, 0, 0, 0, h, d, h], s, 0, c); b.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, [0, 0, d, 0, d, h, 0, h], s, 0, c);
    b.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, [0, 0, w, 0, w, d, 0, d], s, 1, this.roof);
    var me = this; if (this.style !== 3) { this.rim(b, x0, x1, 'z', z1, 1); this.rim(b, x0, x1, 'z', z0, -1); this.rim(b, z0, z1, 'x', x1, 1); this.rim(b, z0, z1, 'x', x0, -1); } this.props.forEach(function (p) { me.prop(b, p); });
  };
  // the ledge round the roof: a strip standing out from the wall
  BP.rim = function (b, a0, a1, ax, at, s) {
    var y1 = this.y0 + this.h, o = .35, l = [this.col[0] * 1.12, this.col[1] * 1.12, this.col[2] * 1.12], lo = Math.min(at + s * o, at - s * .3), hi = Math.max(at + s * o, at - s * .3); if (ax === 'z') b.box(a0 - (a0 === this.x ? o : 0), y1 - .35, lo, a1 + (a1 === this.x + this.w ? o : 0), y1 + .55, hi, l); else b.box(lo, y1 - .35, a0, hi, y1 + .55, a1, l);
  };
  BP.prop = function (b, p) {
    var x = this.x + p.i * CX + 2, z = this.z + p.k * CX + 2, y = this.y0 + this.h, W1 = [.86, .8, .68], D = [.22, .24, .34], i, a, n = 10;
    if (p.t === 'tank') { b.box(x - 1.2, y, z - 1.2, x - 1, y + 2.4, z - 1, D); b.box(x + 1, y, z + 1, x + 1.2, y + 2.4, z + 1.2, D); b.box(x + 1, y, z - 1.2, x + 1.2, y + 2.4, z - 1, D); b.box(x - 1.2, y, z + 1, x - 1, y + 2.4, z + 1.2, D);
      for (i = 0; i < n; i++) { a = i / n * 6.2832; var a2 = (i + 1) / n * 6.2832, r = 1.6, c0 = Math.cos(a) * r, s0 = Math.sin(a) * r, c1 = Math.cos(a2) * r, s1 = Math.sin(a2) * r, col = [.46, .22, .13]; b.quad([x + c0, y + 2.3, z + s0], [x + c1, y + 2.3, z + s1], [x + c1, y + 5, z + s1], [x + c0, y + 5, z + s0], (c0 + c1) / 2 / r, 0, (s0 + s1) / 2 / r, [0, 0, 1, 0, 1, 1, 0, 1], 0, 5, col); b.tri([x + c0 * 1.08, y + 5, z + s0 * 1.08], [x + c1 * 1.08, y + 5, z + s1 * 1.08], [x, y + 6.3, z], (c0 + c1) / 2 / r * .6, .8, (s0 + s1) / 2 / r * .6, [0, 0, 1, 0, 1, 1], 0, 5, [.18, .32, .36]); } }
    else if (p.t === 'hut') { b.box(x - 1.9, y, z - 1.6, x + 1.9, y + 2.7, z + 1.6, this.col); b.box(x - 2.1, y + 2.7, z - 1.8, x + 2.1, y + 2.95, z + 1.8, W1); b.box(x - .5, y, z + 1.6, x + .5, y + 2, z + 1.66, [.3, .16, .12]); }
    else if (p.t === 'vent') { b.box(x - 1.5, y, z - 1, x + 1.5, y + 1.4, z + 1, W1); b.box(x - .9, y + 1.4, z - .5, x + .9, y + 1.5, z + .5, D); }
    else if (p.t === 'sign') { b.box(x - 1.8, y, z - .1, x - 1.6, y + 3, z + .1, D); b.box(x + 1.6, y, z - .1, x + 1.8, y + 3, z + .1, D); b.box(x - 3.8, y + 2.2, z - .2, x + 3.8, y + 5.6, z + .2, p.c || [.75, .12, .1]); b.box(x - 3.3, y + 3.2, z - .26, x + 3.3, y + 3.7, z + .26, [.95, .9, .78]); b.box(x - 3.3, y + 4.3, z - .26, x + 1.4, y + 4.9, z + .26, [.95, .9, .78]); }
  };

  // what is left after the first blow: one mesh out of the cells. only(j): which floors (a part that is falling)
  BP.pieces = function (from, to) {
    var b = new Buf(), nx = this.nx, ny = this.ny, nz = this.nz, x0 = this.x, y0 = this.y0, z0 = this.z, s = this.sty, col = this.col, me = this, i, j, k; to = Math.min(ny, to == null ? ny : to); from = from || 0;
    var has = function (i, j, k) { return j < from || j >= to ? 0 : me.has(i, j, k); };
    for (j = from; j < to; j++) for (k = 0; k < nz; k++) for (i = 0; i < nx; i++) {
      if (!this.has(i, j, k)) continue; var X0 = x0 + i * CX, X1 = X0 + CX, Y0 = y0 + j * CH, Y1 = Y0 + CH, Z0 = z0 + k * CX, Z1 = Z0 + CX, u0 = i * CX, u1 = u0 + CX, w0 = k * CX, w1 = w0 + CX, v0 = j * CH, v1 = v0 + CH;
      if (!has(i, j, k + 1)) b.quad([X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1], 0, 0, 1, [u0, v0, u1, v0, u1, v1, u0, v1], s, k === nz - 1 ? 0 : 2, col); if (!has(i, j, k - 1)) b.quad([X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0], 0, 0, -1, [u1, v0, u0, v0, u0, v1, u1, v1], s, k === 0 ? 0 : 2, col);
      if (!has(i + 1, j, k)) b.quad([X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], 1, 0, 0, [w1, v0, w0, v0, w0, v1, w1, v1], s, i === nx - 1 ? 0 : 2, col); if (!has(i - 1, j, k)) b.quad([X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0], -1, 0, 0, [w0, v0, w1, v0, w1, v1, w0, v1], s, i === 0 ? 0 : 2, col);
      if (!has(i, j + 1, k)) b.quad([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], 0, 1, 0, [u0, w0, u1, w0, u1, w1, u0, w1], s, j === ny - 1 ? 1 : 4, j === ny - 1 ? this.roof : col); if (j > 0 && !has(i, j - 1, k)) b.quad([X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1], 0, -1, 0, [u0, w0, u1, w0, u1, w1, u0, w1], s, 4, col);
      if (j === ny - 1 && this.style !== 3) { if (k === nz - 1) this.rim(b, X0, X1, 'z', Z1, 1); if (k === 0) this.rim(b, X0, X1, 'z', Z0, -1); if (i === nx - 1) this.rim(b, Z0, Z1, 'x', X1, 1); if (i === 0) this.rim(b, Z0, Z1, 'x', X0, -1); }
    }
    // the fringe: from every standing piece of outer wall beside a hole, teeth of wall reach into it; and broken floors
    for (j = from; j < to; j++) for (k = 0; k < nz; k++) for (i = 0; i < nx; i++) {
      if (this.has(i, j, k)) continue; if (k === nz - 1) this.fringe(b, has, i, j, k, 'z', 1); if (k === 0) this.fringe(b, has, i, j, k, 'z', -1); if (i === nx - 1) this.fringe(b, has, i, j, k, 'x', 1); if (i === 0) this.fringe(b, has, i, j, k, 'x', -1);
      if (j > 0 && has(i, j - 1, k)) continue; for (var e = 0; e < 4; e++) { var di = e === 0 ? 1 : e === 1 ? -1 : 0, dk = e === 2 ? 1 : e === 3 ? -1 : 0; if (has(i + di, j, k + dk) && j > 0) this.shelf(b, i, j, k, di, dk); }
    }
    this.props.forEach(function (p) { if (has(p.i, ny - 1, p.k)) me.prop(b, p); }); return b.p.length ? b.geo() : null;
  };
  var hsh = function (a, b, c, d) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + d * 19.19) * 43758.5453; return h - Math.floor(h); };
  BP.fringe = function (b, has, i, j, k, ax, s) {
    var s0 = this.sty, col = this.col, a0 = (ax === 'z' ? i : k) * CX, v0 = j * CH, ox = this.x, oz = this.z, oy = this.y0, at = ax === 'z' ? oz + (s > 0 ? this.d : 0) : ox + (s > 0 ? this.w : 0), N = 5, T0 = .32;
    var P = function (u, v, dp) { return ax === 'z' ? [ox + u, oy + v, at - s * dp] : [at - s * dp, oy + v, oz + u]; }, nx = ax === 'x' ? s : 0, nz = ax === 'z' ? s : 0, nb = [[ax === 'z' ? 1 : 0, 0, ax === 'x' ? 1 : 0], [ax === 'z' ? -1 : 0, 0, ax === 'x' ? -1 : 0], [0, 1, 0], [0, -1, 0]];
    for (var e = 0; e < 4; e++) {
      var q = nb[e]; if (!has(i + q[0], j + q[1], k + q[2])) continue; var ver = e < 2, prev = null; for (var n = 0; n <= N; n++) {
        var r = hsh(i + e * 3.1, j, k + n * 1.7, s + (ax === 'x' ? 5 : 0)), dp = (n === 0 || n === N ? .25 : .15) + r * r * (e === 3 ? .7 : 1.35), t = n / N, eU, eV, pU, pV; if (ver) { eV = pV = v0 + t * CH; eU = a0 + (e === 0 ? CX : 0); pU = eU + (e === 0 ? -dp : dp); pV += (r - .5) * .4 * (n && n < N ? 1 : 0); } else { eU = pU = a0 + t * CX; eV = v0 + (e === 2 ? CH : 0); pV = eV + (e === 2 ? -dp : dp); pU += (r - .5) * .4 * (n && n < N ? 1 : 0); }
        var cur = [eU, eV, pU, pV]; if (prev) { var A = P(prev[0], prev[1], 0), B = P(cur[0], cur[1], 0), D = P(cur[2], cur[3], 0), E = P(prev[2], prev[3], 0), D2 = P(cur[2], cur[3], T0), E2 = P(prev[2], prev[3], T0), A2 = P(prev[0], prev[1], T0), B2 = P(cur[0], cur[1], T0); b.quad(A, B, D, E, nx, 0, nz, [prev[0], prev[1], cur[0], cur[1], cur[2], cur[3], prev[2], prev[3]], s0, 0, col); b.quad(A2, B2, D2, E2, -nx, 0, -nz, [0, 0, 1, 0, 1, 1, 0, 1], s0, 3, col); var fx = ver ? 0 : 0, up = e === 2 ? -1 : e === 3 ? 1 : 0, si = e === 0 ? -1 : e === 1 ? 1 : 0; b.quad(E, D, D2, E2, ax === 'z' ? si : fx, up, ax === 'x' ? si : 0, [0, 0, 1, 0, 1, 1, 0, 1], s0, 3, col); } prev = cur;
      }
    }
  };
  // a broken floor sticking out of the standing side into the hole, with a rod or two
  BP.shelf = function (b, i, j, k, di, dk) {
    var y = this.y0 + j * CH, N = 4, th = .3, cx = this.x + (i + .5) * CX, cz = this.z + (k + .5) * CX, ex = cx + di * 2, ez = cz + dk * 2, tx = dk ? 1 : 0, tz = di ? 1 : 0, prev = null, c = this.col;
    for (var n = 0; n <= N; n++) { var r = hsh(i * 1.3 + n, j, k, di * 3 + dk * 7), out = .25 + r * 1.3, a = (n / N - .5) * CX, e = [ex + tx * a, ez + tz * a], p = [e[0] - di * out, e[1] - dk * out]; if (prev) { var A = prev[0], P = prev[1]; b.quad([A[0], y, A[1]], [e[0], y, e[1]], [p[0], y, p[1]], [P[0], y, P[1]], 0, 1, 0, [A[0], A[1], e[0], e[1], p[0], p[1], P[0], P[1]], 0, 4, c); b.quad([A[0], y - th, A[1]], [e[0], y - th, e[1]], [p[0], y - th, p[1]], [P[0], y - th, P[1]], 0, -1, 0, [0, 0, 1, 0, 1, 1, 0, 1], 0, 3, c); b.quad([P[0], y, P[1]], [p[0], y, p[1]], [p[0], y - th, p[1]], [P[0], y - th, P[1]], -di, 0, -dk, [0, 0, 1, 0, 1, 1, 0, 1], 0, 3, c); } prev = [e, p]; if (r > .62) { var L = .5 + r * .7; b.box(Math.min(p[0], p[0] - di * L) - .03, y - .2, Math.min(p[1], p[1] - dk * L) - .03, Math.max(p[0], p[0] - di * L) + .03, y - .14, Math.max(p[1], p[1] - dk * L) + .03, [.30, .10, .05]); } }
  };
  BP.remesh = function () {
    this.dirty = false; var g = this.left > 0 ? this.pieces(0, this.top) : null; if (!this.mesh) { this.mesh = new T.Mesh(g || new T.BufferGeometry(), C.mat()); this.mesh.castShadow = this.mesh.receiveShadow = true; C.root.add(this.mesh); } else { this.mesh.geometry.dispose(); if (g) this.mesh.geometry = g; } this.mesh.visible = !!g;
  };

  // ------------------------------------------------------------------ being solid, cell by cell (world.js asks when box.cut)
  BP.topAt = function (x, z, y) { var i = Math.floor((x - this.x) / CX), k = Math.floor((z - this.z) / CX), j = Math.min(this.ny - 1, Math.floor((y - this.y0) / CH)); for (; j >= 0; j--) if (this.has(i, j, k)) { var t = this.y0 + (j + 1) * CH; if (t <= y) return t; } return -1e9; };
  var _h = { t: 0, nl: [0, 0, 0] };
  BP.ray = function (ox, oy, oz, dx, dy, dz, maxT) {
    var lx = ox - this.x, ly = oy - this.y0, lz = oz - this.z, t0 = 0, t1 = maxT, ax = -1, s = 0, o = [lx, ly, lz], d = [dx, dy, dz], S = [this.w, this.h, this.d], q; for (q = 0; q < 3; q++) { if (Math.abs(d[q]) < 1e-9) { if (o[q] < 0 || o[q] > S[q]) return null; continue; } var a = -o[q] / d[q], b = (S[q] - o[q]) / d[q]; if (a > b) { var w = a; a = b; b = w; } if (a > t0) { t0 = a; ax = q; } if (b < t1) t1 = b; if (t0 > t1) return null; }
    var e = t0 + 1e-4, cs = [CX, CH, CX], n = [this.nx, this.ny, this.nz], c = [], st = [], tm = [], td = []; for (q = 0; q < 3; q++) { c[q] = M.clamp(Math.floor((o[q] + d[q] * e) / cs[q]), 0, n[q] - 1); st[q] = d[q] > 0 ? 1 : -1; if (Math.abs(d[q]) < 1e-9) { tm[q] = 1e9; td[q] = 1e9; } else { tm[q] = ((c[q] + (d[q] > 0 ? 1 : 0)) * cs[q] - o[q]) / d[q]; td[q] = cs[q] / Math.abs(d[q]); } }
    for (var g = 0; g < 90; g++) { if (this.cells[(c[1] * this.nz + c[2]) * this.nx + c[0]]) { _h.t = t0; _h.nl = [0, 0, 0]; if (ax >= 0) _h.nl[ax] = d[ax] > 0 ? -1 : 1; else _h.nl[1] = 1; return _h; } ax = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2); t0 = tm[ax]; if (t0 > maxT) return null; c[ax] += st[ax]; if (c[ax] < 0 || c[ax] >= n[ax]) return null; tm[ax] += td[ax]; } return null;
  };
  BP.touch = function (p, r, push) {
    var i0 = Math.floor((p.x - r - this.x) / CX), i1 = Math.floor((p.x + r - this.x) / CX), j0 = Math.floor((p.y - r - this.y0) / CH), j1 = Math.floor((p.y + r - this.y0) / CH), k0 = Math.floor((p.z - r - this.z) / CX), k1 = Math.floor((p.z + r - this.z) / CX), any = false;
    for (var j = j0; j <= j1; j++) for (var k = k0; k <= k1; k++) for (var i = i0; i <= i1; i++) { if (!this.has(i, j, k)) continue; var X = this.x + i * CX, Y = this.y0 + j * CH, Z = this.z + k * CX, cx = M.clamp(p.x, X, X + CX), cy = M.clamp(p.y, Y, Y + CH), cz = M.clamp(p.z, Z, Z + CX), ex = p.x - cx, ey = p.y - cy, ez = p.z - cz, d2 = ex * ex + ey * ey + ez * ez; if (d2 >= r * r) continue; any = true; if (d2 > 1e-8) { var d = Math.sqrt(d2); push(ex / d, ey / d, ez / d, r - d, this.box, 'stone'); continue; }
      // inside a cell: out by the nearest side that is open
      var best = 1e9, bn = null, opt = [[1, 0, 0, X + CX - p.x], [-1, 0, 0, p.x - X], [0, 1, 0, Y + CH - p.y], [0, -1, 0, p.y - Y], [0, 0, 1, Z + CX - p.z], [0, 0, -1, p.z - Z]]; for (var q = 0; q < 6; q++) { var u = opt[q], cost = u[3] + (this.has(i + u[0], j + u[1], k + u[2]) ? 50 : 0); if (cost < best) { best = cost; bn = u; } } push(bn[0], bn[1], bn[2], bn[3] + r, this.box, 'stone'); } return any;
  };

  // the same question from someone on foot (world.js W.move): a standing circle of radius r between the heights y0 and y1. A hole is open, what still stands is a wall. The deepest wall
  // pushes first (two cells side by side are one flat wall, not a corner between them), sideways only, and nobody is ever moved through a cell that stands to get them out.
  var _wk = { x: 0, z: 0, pen: 0, top: 0 };
  BP.wall = function (x, z, r, y0, y1) {
    var i0 = Math.floor((x - r - this.x) / CX), i1 = Math.floor((x + r - this.x) / CX), k0 = Math.floor((z - r - this.z) / CX), k1 = Math.floor((z + r - this.z) / CX), j0 = Math.floor((y0 - this.y0) / CH), j1 = Math.ceil((y1 - this.y0) / CH) - 1, best = 1e-6, o = _wk;
    for (var j = j0; j <= j1; j++) for (var k = k0; k <= k1; k++) for (var i = i0; i <= i1; i++) {
      if (!this.has(i, j, k)) continue; var X = this.x + i * CX, Z = this.z + k * CX, ex = x - M.clamp(x, X, X + CX), ez = z - M.clamp(z, Z, Z + CX), d2 = ex * ex + ez * ez, d, pen, nx = 0, nz = 0; if (d2 >= r * r) continue;
      if (d2 > 1e-8) { d = Math.sqrt(d2); pen = r - d; nx = ex / d; nz = ez / d; }
      else { d = 1e9; if (!this.has(i + 1, j, k) && X + CX - x < d) { d = X + CX - x; nx = 1; nz = 0; } if (!this.has(i - 1, j, k) && x - X < d) { d = x - X; nx = -1; nz = 0; } if (!this.has(i, j, k + 1) && Z + CX - z < d) { d = Z + CX - z; nx = 0; nz = 1; } if (!this.has(i, j, k - 1) && z - Z < d) { d = z - Z; nx = 0; nz = -1; } if (d > 1e8) continue; pen = d + r; }
      if (pen > best) { best = pen; o.x = nx; o.z = nz; o.pen = pen; o.top = this.y0 + (j + 1) * CH; }
    } return best > 1e-6 ? o : null;
  };

  // ------------------------------------------------------------------ breaking
  var _p = new V3(), _q = new V3();
  // take out the cells a ball touches. fx: { dir, speed, quiet }
  BP.blow = function (p, r, fx) {
    if (this.tough >= 9) return 0;
    var rr = r * r, i0 = Math.max(0, Math.floor((p.x - r - this.x) / CX)), i1 = Math.min(this.nx - 1, Math.floor((p.x + r - this.x) / CX)), j0 = Math.max(0, Math.floor((p.y - r - this.y0) / CH)), j1 = Math.min(this.ny - 1, Math.floor((p.y + r - this.y0) / CH)), k0 = Math.max(0, Math.floor((p.z - r - this.z) / CX)), k1 = Math.min(this.nz - 1, Math.floor((p.z + r - this.z) / CX)), n = 0;
    for (var j = j0; j <= j1; j++) for (var k = k0; k <= k1; k++) for (var i = i0; i <= i1; i++) { if (!this.has(i, j, k)) continue; var X = this.x + i * CX, Y = this.y0 + j * CH, Z = this.z + k * CX, cx = M.clamp(p.x, X, X + CX), cy = M.clamp(p.y, Y, Y + CH), cz = M.clamp(p.z, Z, Z + CX), d2 = (p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy) + (p.z - cz) * (p.z - cz); if (d2 > rr) continue; this.open(); this.lose(i, j, k, fx); n++; }
    if (n) { this.dirty = true; this.check(); C.count += n; if (C.onBreak) C.onBreak(this, n, p); } return n;
  };
  BP.lose = function (i, j, k, fx) {
    this.cells[(j * this.nz + k) * this.nx + i] = 0; this.left--; fx = fx || {}; var x = this.x + (i + .5) * CX, y = this.y0 + (j + .5) * CH, z = this.z + (k + .5) * CX, out = i === 0 || k === 0 || i === this.nx - 1 || k === this.nz - 1, sp = fx.speed || 8, d = fx.dir, B = GB.Bits;
    if (C.budget < 26) { var n = out ? 6 : 3; for (var q = 0; q < n; q++) { var ax = M.rnd(-1.6, 1.6), ay = M.rnd(-1.5, 1.5), az = M.rnd(-1.6, 1.6), k2 = sp * M.rnd(.25, 1); B.chunk(x + ax, y + ay, z + az, (d ? d.x * k2 : 0) + ax * sp * .22, (d ? d.y * k2 : 0) + ay * sp * .16 + M.rnd(1, 5), (d ? d.z * k2 : 0) + az * sp * .22, out && Math.random() < .55 ? this.col : RAW[q % 3], M.rnd(.35, out ? 1.25 : .85)); } }
    if (C.budget < 14) { F.puff(x, y, z, 2, { s0: 1.6, s1: 7 + sp * .12, speed: 2.5 + sp * .14, area: 1.6, col: DUST, a: .82, life: 1.9, vx: d ? d.x * sp * .4 : 0, vy: d ? d.y * sp * .3 : 0, vz: d ? d.z * sp * .4 : 0 }); if (out) F.chips(x, y, z, d ? d.x : 0, .4, d ? d.z : 0, 7, [.72, .92, 1], { speed: sp * .9 + 5, size: .9 }); } C.budget++;
  };
  var RAW = [[.36, .17, .10], [.27, .12, .08], [.62, .54, .45]], DUST = [.80, .70, .60]; C.RAW = RAW; C.DUST = DUST;
  // is every floor still up to what stands on it, and is everything still joined to the ground?
  BP.check = function () {
    var nx = this.nx, ny = this.ny, nz = this.nz, per = nx * nz, j, i, k, top = this.top == null ? ny : this.top, n; if (this.falling) return;
    for (j = 0; j < top - 1; j++) { var c = 0; for (i = j * per, n = i + per; i < n; i++) c += this.cells[i]; var above = 0; for (i = (j + 1) * per; i < top * per; i++) above += this.cells[i]; if (!above) break; var need = (.2 + .26 * Math.min(1, above / (per * 14))) / this.tough; if (c / per < need && above > per * .5) { this.fall(j + 1); return; } }
    // flood from the ground
    var st = new Uint8Array(this.cells.length), q = [], h = 0; for (i = 0; i < per; i++) if (this.cells[i]) { st[i] = 1; q.push(i); }
    while (h < q.length) { var id = q[h++], jj = Math.floor(id / per), kk = Math.floor((id % per) / nx), ii = id % nx, me = this, go = function (a, b2, c2) { if (a < 0 || b2 < 0 || c2 < 0 || a >= nx || b2 >= top || c2 >= nz) return; var t = (b2 * nz + c2) * nx + a; if (me.cells[t] && !st[t]) { st[t] = 1; q.push(t); } }; go(ii + 1, jj, kk); go(ii - 1, jj, kk); go(ii, jj + 1, kk); go(ii, jj - 1, kk); go(ii, jj, kk + 1); go(ii, jj, kk - 1); }
    for (i = 0; i < top * per; i++) if (this.cells[i] && !st[i]) { j = Math.floor(i / per); k = Math.floor((i % per) / nx); this.lose(i % nx, j, k, { speed: 2 }); this.dirty = true; }
  };
  // the part from floor j up comes down through what is under it
  BP.fall = function (j) {
    var g = this.pieces(j, this.ny); if (!g) return; var me = this, m = new T.Mesh(g, C.mat()), per = this.nx * this.nz, lx = 0, lz = 0, c = 0, i, k; m.castShadow = m.receiveShadow = true; C.root.add(m);
    for (k = 0; k < this.nz; k++) for (i = 0; i < this.nx; i++) if (!this.has(i, j - 1, k)) { lx += i - (this.nx - 1) / 2; lz += k - (this.nz - 1) / 2; c++; } if (c) { lx /= c; lz /= c; } var L = Math.hypot(lx, lz) || 1;
    this.falling = true; this.top = j; this.dirty = true; var f = { b: this, m: m, j: j, n: this.ny - j, y: 0, v: 0, gone: 0, ax: lz / L, az: -lx / L, tilt: 0, vt: .02 + .05 * Math.min(1, L / Math.max(1, Math.min(this.nx, this.nz) / 3)), px: this.x + this.w / 2, pz: this.z + this.d / 2, py: this.y0 + j * CH, wait: .35 }; C.falls.push(f); for (i = j * per; i < this.cells.length; i++) { if (this.cells[i]) this.left--; this.cells[i] = 0; } this.box.y1 = this.y0 + j * CH; if (GB.Audio) GB.Audio.at('groan', _p.set(f.px, f.py, f.pz), { vol: 1 }); GB.emit('fall', this, f);
  };
  C.stepFalls = function (dt) {
    for (var q = C.falls.length - 1; q >= 0; q--) {
      var f = C.falls[q], b = f.b; if (f.wait > 0) { f.wait -= dt; if (Math.random() < dt * 30) F.puff(b.x + M.rnd(0, b.w), f.py, b.z + M.rnd(0, b.d), 1, { s0: 1, s1: 4, speed: 3, col: DUST, a: .7, life: 1.4 }); continue; }
      f.v += 13 * dt; f.y += f.v * dt; f.tilt += f.vt * dt * (1 + f.y * .08); if (GB.Cam) GB.Cam.quake(_p.set(f.px, f.py, f.pz), 9 * dt * 6);
      while (f.gone < f.n && f.y > (f.gone + 1) * CH) { // another floor meets the ones below
        f.gone++; f.v *= .84; if (f.gone % 2 === 0 && f.j - 1 > 1 && b.top > 1) { b.top--; b.dirty = true; var per = b.nx * b.nz; for (var i = b.top * per; i < (b.top + 1) * per; i++) { if (b.cells[i]) b.left--; b.cells[i] = 0; } b.box.y1 = b.y0 + b.top * CH; }
        var y = f.py - Math.floor(f.gone / 2) * CH * .5, per2 = (b.nx + b.nz) * 2, n = Math.min(14, per2); for (i = 0; i < n; i++) { var s = i / n * 4, e = s | 0, u = s - e, x = e === 0 ? u : e === 1 ? 1 : e === 2 ? 1 - u : 0, z = e === 0 ? 0 : e === 1 ? u : e === 2 ? 1 : 1 - u, X = b.x + x * b.w, Z = b.z + z * b.d, ox = (x - .5) * 2, oz = (z - .5) * 2; F.puff(X, y, Z, 2, { s0: 3, s1: 15, speed: 5, vx: ox * 13, vy: 1, vz: oz * 13, col: DUST, a: .9, life: 3.4, area: 2 }); if (C.budget < 60) for (var c = 0; c < 2; c++) { GB.Bits.chunk(X + ox * 1.5, y + M.rnd(-1, 2), Z + oz * 1.5, ox * M.rnd(3, 12), M.rnd(0, 7), oz * M.rnd(3, 12), Math.random() < .5 ? b.col : RAW[c], M.rnd(.6, 1.8)); C.budget++; } }
        if (GB.Cam) GB.Cam.quake(_p.set(f.px, y, f.pz), 26); if (GB.Audio) GB.Audio.at('crumble', _p.set(f.px, y, f.pz), { vol: .9, rate: .8 + Math.random() * .3 }); if (C.onFloor) C.onFloor(f);
      }
      if (f.gone >= f.n || f.y > f.n * CH) { C.root.remove(f.m); f.m.geometry.dispose(); C.falls.splice(q, 1); b.falling = false; b.dirty = true; if (b.top <= 2) GB.Bits.mound(b.x + b.w / 2, b.y0, b.z + b.d / 2, b.w * .5, b.d * .5, Math.min(7, 2 + f.n * .35), b.col); GB.emit('fell', b); continue; }
      f.m.position.set(f.px, f.py - f.y, f.pz); f.m.quaternion.setFromAxisAngle(_q.set(f.ax, 0, f.az), f.tilt); _p.set(-f.px, -f.py, -f.pz).applyQuaternion(f.m.quaternion); f.m.position.add(_p); f.clip = f.py - Math.floor(f.gone / 2) * CH;
    }
  };
  // is this point inside a part that is coming down?
  C.under = function (p) { for (var i = 0; i < C.falls.length; i++) { var f = C.falls[i], b = f.b; if (f.wait <= 0 && p.x > b.x - 1 && p.x < b.x + b.w + 1 && p.z > b.z - 1 && p.z < b.z + b.d + 1 && p.y < f.py + f.n * CH - f.y && p.y > f.py - f.y - 6) return f; } return null; };

  var nb = []; function around(p, r) { nb = W.near(p.x, p.z, r + 1, nb.length ? [] : nb); return nb; }
  C.hit = function (p, r, dir, o) { var l = around(p, r), n = 0; for (var i = 0; i < l.length; i++) { var b = l[i].bld; if (b && p.y - r < b.y0 + b.h) n += b.blow(p, r, { dir: dir, speed: o && o.speed || 9 }); } return n; };
  C.breach = function (p, r, v) { var L = v.length() || 1; _q.copy(v).divideScalar(L); return C.hit(p, r, _q.clone(), { speed: Math.min(26, L * .42) }); };
  C.inside = function (p) { var l = around(p, .1); for (var i = 0; i < l.length; i++) { var b = l[i].bld; if (b && p.x > b.x && p.x < b.x + b.w && p.z > b.z && p.z < b.z + b.d && p.y < b.y0 + (b.top == null ? b.ny : b.top) * CH) return b; } return null; };

  // ------------------------------------------------------------------ the shared meshes: 240 m squares, each one draw
  C.build = function (root) {
    C.root = root; var sq = {}; C.list.forEach(function (b) { var k = Math.floor((b.x + b.w / 2) / 240) + ',' + Math.floor((b.z + b.d / 2) / 240); (sq[k] = sq[k] || { buf: new Buf(), l: [] }).l.push(b); });
    (C.extra || []).forEach(function (e) { var k = Math.floor(e.x / 240) + ',' + Math.floor(e.z / 240); (sq[k] = sq[k] || { buf: new Buf(), l: [] }); e.f(sq[k].buf); });
    for (var k in sq) { var s = sq[k]; s.l.forEach(function (b) { var a = s.buf.i.length; b.shell(s.buf); b.range = { a: a, n: s.buf.i.length - a, s: s }; }); s.mesh = new T.Mesh(s.buf.geo(), C.mat()); s.mesh.castShadow = s.mesh.receiveShadow = true; root.add(s.mesh); s.buf = null; }
  };
  C.hideRange = function (b) { var g = b.range.s.mesh.geometry.index; for (var i = b.range.a; i < b.range.a + b.range.n; i++) g.array[i] = 0; if (g.addUpdateRange) g.addUpdateRange(b.range.a, b.range.n); g.needsUpdate = true; b.range = null; };
  C.reset = function () { C.list = []; C.extra = []; C.falls = []; C.count = 0; C.onBreak = C.onFloor = null; };
  C.add = function (o) { return new Building(o); };
  C.step = function (dt) { C.budget = Math.max(0, C.budget - dt * 160); C.stepFalls(dt); };
  // one or two broken buildings are cut again each frame, nearest first come first: never a dozen in one frame
  C.draw = function () { var n = 0; for (var i = 0; i < C.list.length && n < 3; i++) if (C.list[i].dirty) { C.list[i].remesh(); n++; } };
})();
