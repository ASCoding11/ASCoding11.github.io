/*
 * The buildings that make it New York (RP.Landmarks): hand-made ones that stand where the generic ones are left out.
 *
 * Each landmark (js/city/landmarks/*.js) is a small program that builds it out of the kit below, in the world's metres, from its
 * real outline and heights (tools/landmarks/sect.py prints them from the City's 3D model). It has two halves:
 *
 *   shell(k)    what it looks like from anywhere: a few hundred to a few thousand triangles. All shells of the city are one mesh, one draw
 *               call, always there. Windows, joints, spandrels, blinds, lit rooms are worked out per pixel from the style table below
 *   detail(k)   what you see from close by: doors, columns, cornices, eagles. Built when you come within `near` metres, a piece a frame
 *               (detail may be a list of functions), and thrown away when you leave. k.far(true) marks parts of the shell that give
 *               way to the detail
 *
 *   local: true   for everything that isn't seen over the roofs from more than a kilometre away. Such a landmark is there only while its
 *               square of the city (256 m) is: its shell is built when the square comes in, together with the square's other ones into one
 *               mesh, and further off the skyline (far.js) shows the plain building. Its x and z must lie in the square of the building it cuts
 *
 *   L.add('empireState', { x, z, near: 300, cut: [[x, z, r]...], shell: fn, detail: fn or [fn...], solid: [[outline], y0, y1]... })
 *
 * The kit (k): outlines are flat lists [x, z, x, z ...] in either direction, heights are metres above the road, o is optional:
 *   k.prism(P, y0, y1, style, o)      walls all round (o.top: a roof style, o.sides: only these, by number)
 *   k.wall(x0, z0, x1, z1, y0, y1, style, o)  one wall; outside is on the left as you walk from 0 to 1 with +Z toward you (the same as an
 *                                     outline of positive area). o.n: windows across, o.fl: floors, o.e: blank at the corners, o.t, o.b:
 *                                     blank at the top and foot, o.v0: where the first floor starts, o.plain: no windows
 *   k.cap(P, y, style, o)             a flat roof (o.holes, o.down: seen from below) · k.box(x, z, w, d, y0, y1, style, o)
 *   k.cornice(P, y, [[out, up]...], style, o)   a moulding all round, mitred: the profile from bottom to top (o.open: not closed)
 *   k.lathe(x, z, [[r, y]...], n, style, o)     round things (o.flat: faceted) · k.shrub(x, z, y, r, h, style, n) a clipped bush · k.tube(points, r, n, style) · k.column(x, z, r, y0, y1, style, o)
 *   k.face(x0, z0, x1, z1, y0, outline, holes, style, o)   a wall of any shape, [u, v ...] from its left foot as seen from outside; o.deep:
 *                                     how far its holes and edges go in, o.fill: a style for what stands at the back of the holes
 *   k.arch(u, v, w, h, n)             an arched opening for face(): middle, foot, width, height to the springing
 *   k.poly(points, style, o)          a flat piece in space (o.n: the way it faces) · k.quad(a, b, c, d, style, o)
 *   k.at(x, z, yaw, y)                from here on x and z are measured from there (+z is its front); k.at() ends it
 *   k.leaves(x, z, w, d, y0, y1, yaw)   leaves all over a clipped hedge of this size, close by (box, shrub, a lathe that closes at its top and the village kit's slab do it by themselves for a style with leaf: 1)
 *   k.tree(kind, x, y, z, height, wide)   one of the City's own trees (trees.js: plane locust pear oak ginkgo cherry elm), close by; wide: how far its leaves reach
 *   k.flood = [colour, at the foot, at the top, y0, y1]     the floodlights at night on what follows (null: none)
 *   k.solid(x, z, hx, hz, y0, y1, yaw) something to bump into (in the world's x and z, whatever k.at says; in a shell or a detail)
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, L = RP.Landmarks = { list: [], by: {}, S: {}, tris: 0 };
  var MAXN = 2048;         // how many with parts for the distance can be here at once: a bit each for the vertex shader (128 in a uvec4)

  // ------------------------------------------------------------------ styles
  // bay fh: metres from bay to bay and floor to floor (walls are stretched a little so whole ones fit) · w h sill: the opening, and how
  // high it sits · n: windows side by side in it, mw: the mullions between them · dep: how deep · px py fr: panes, frame · kind: 0 plain,
  // 1 windows, 2 louvres, 4 glows at night (sp: its colour by day), 5 round-headed windows, 6 fluted · span: between floors 0 wall, 1 a dark panel, so that piers run up ·
  // tex: scan · jw jh: stone joints · cast: 1 the joints run straight through, 2 cast concrete too: the four holes of its formwork in every panel · bl: share of blinds · f0: how much the glass mirrors · lit: share of the city's lit rooms ·
  // bn bh: a band every bn floors · e: blank at corners · wall, sp, mu, gl: colours of wall, panel, mullions and frames, glass
  var D = { bay: 3, fh: 3.6, w: 1.4, h: 1.8, sill: 0.8, n: 1, mw: 0.12, dep: 0.2, px: 1, py: 2, fr: 0.06, kind: 1, span: 0, tex: 'stone', rough: 0.8, metal: 0, jw: 0, jh: 0, bl: 0.4, f0: 0.08, lit: 0.8, bn: 0, bh: 0.3, e: 0.8, grit: 0.85,
    wall: '#c4baa7', sp: '#6d6c69', mu: '#8b8c8c', gl: '#ffffff', glow: 1, tiny: 0, cast: 0 };
  // top: 1 = a plain roof covering: a flat roof in it (k.cap) shows what the photographs from the air show there instead, cover and colour (kind 7; topAt below)
  // A style belongs to the file it stands in: a name that another file uses already is kept beside it, seen by this file's landmarks (and by those of the
  // files that share its first word: chelsea, chelsea-mile). So nobody repaints anybody else's buildings; the same name twice in one file is a mistake (made from itself, S('a', { ... }, 'a'), it is a change)
  var rows = L.looks = [], KIN = {}, OWN = {}; L.STYLES = 65536; L.same = [];
  function here() { var c = document.currentScript; return c ? c.src.replace(/[?#].*$/, '').replace(/^.*\//, '').replace(/\.js$/, '') : ''; }
  function kin(f) { return f.replace(/-.*$/, '').replace(/(kit|data|s|\d)+$/, ''); }
  function scope(f) { if (!f) return L.S; var m = kin(f); return OWN[f] || (OWN[f] = Object.create(KIN[m] || (KIN[m] = Object.create(L.S)))); }
  L.style = function (name, o, from) {
    var f = here(), W = scope(f), was = W[name], s = Object.create(D), b = from ? W[from] : D, k, v; s.file = f; for (k in D) { v = o[k] == null ? b[k] : o[k]; if (v !== D[k]) s[k] = v; } s.top = o.top ? 1 : 0; if (o.leaf || b.leaf) s.leaf = 1;   // (12,000 looks: each keeps only what is its own, or they take 11 MB)
   
    if (was && (!f || was.file === f)) { if (from !== name) { L.same.push(name); console.warn('landmarks: ' + (f || 'one file') + ' has two styles called ' + name); } s.i = was.i; rows[s.i] = s; } else { s.i = rows.length; rows.push(s); }
    if (!f || !L.S[name] || L.S[name].file === f) L.S[name] = s; else { W[name] = s; if (kin(L.S[name].file) !== kin(f) && !Object.prototype.hasOwnProperty.call(KIN[kin(f)], name)) KIN[kin(f)][name] = s; }
    return name;
  };
  var tS = { value: null }, uNear = { value: new Uint32Array(MAXN / 32) }, uFar = { value: 4000 };
  // the table the shader reads: 1,024 looks a column of 16 texels (a phone's largest picture may be 4,096 high)
  function table() {
    var W = 16 * Math.max(1, Math.ceil(rows.length / 1024)), H = 1024, A = new Float32Array(W * H * 4), S = RP.Scans;
    rows.forEach(function (s, j) {
      if (S.id[s.tex] == null) { console.error('landmarks: ' + s.file + ' asks for a surface that is not there: ' + s.tex); s.tex = 'stucco'; } var q = S.id[s.tex], l = S.L[q], put = function (i, a, b, c, d) { var o = ((j & 1023) * W + (j >> 10) * 16 + i) * 4; A[o] = a; A[o + 1] = b; A[o + 2] = c; A[o + 3] = d || 0; }, col = function (i, h, wall) { var c = RP.col(h); if (wall) c = RP.Walls.worn(c, s.tex); put(i, c.r, c.g, c.b); };   // (brick with its joints: walls.js)
      put(0, s.bay, s.fh, s.w, s.h); put(1, s.sill, s.dep, s.kind, s.span); put(2, s.px, s.py, s.fr, s.n); put(3, q, 1 / l[1], s.rough, s.metal); put(4, s.f0, s.bl, s.lit, s.mw); put(5, s.jw, s.jh, s.grit, s.glow); put(6, 1 / l[2], 1 / l[3], 1 / l[4], 1 / l[5]); put(7, s.bn, s.bh, s.tiny, s.cast);
      col(8, s.wall, 1); col(9, s.sp, 1); col(10, s.mu); col(11, s.gl);
    });
    var t = tS.value = RP.picOnce(new T.DataTexture(A, W, H, T.RGBAFormat, T.FloatType)); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  }
  L.table = table;
  L.style('cityRoof', { kind: 7, tex: 'tar', wall: '#6b6964' });

  // ------------------------------------------------------------------ the kit
  // Its corners go into lists of plain numbers, n of them in use, that the next kit gets when this one is done with them (K.free). Pushed one by one onto ordinary
  // lists they were a good part of all that a drive threw away, and clearing that up stopped the picture. (P in full: roofs.js and walls.js cut solid boxes by it)
  var LISTS = [];
  function lists(n) { return { fits: n, P: new Float64Array(n * 3), N: new Float32Array(n * 4), U: new Float32Array(n * 2), Q: new Uint16Array(n * 4), F: new Uint8Array(n * 4) }; }
  function Kit(lm, index) {
    this.lm = lm; this.own = scope(lm && lm.file); this.i = index; this.use(LISTS.pop() || lists(4096)); this.X = []; this.n = 0; this.flood = null; this.isFar = 0; this.solids = []; this.m = null; this.seed = 7;
  }
  var K = Kit.prototype;
  K.use = function (l) { this.fits = l.fits; this.P = l.P; this.N = l.N; this.U = l.U; this.Q = l.Q; this.F = l.F; };
  K.more = function () { var o = this, l = lists(this.fits * 2); ['P', 'N', 'U', 'Q', 'F'].forEach(function (n) { l[n].set(o[n]); }); this.use(l); };
  K.free = function () { if (this.P && this.fits <= 65536 && !LISTS.length) LISTS.push({ fits: this.fits, P: this.P, N: this.N, U: this.U, Q: this.Q, F: this.F }); this.P = this.N = this.U = this.Q = this.F = null; };
  K.at = function (x, z, yaw, y) { this.m = x == null ? null : [x, z, Math.cos(yaw || 0), Math.sin(yaw || 0), y || 0]; return this; };
  K.far = function (b) { if (b && this.take) this.take(); this.isFar = b ? 2 : 0; return this; };
  // one corner; nx..: which way it faces
  K.v = function (x, y, z, nx, ny, nz, u, v, s, flag) {
    var m = this.m; if (m) { var a = x * m[2] + z * m[3], b = -x * m[3] + z * m[2]; x = m[0] + a; z = m[1] + b; y += m[4]; a = nx * m[2] + nz * m[3]; nz = -nx * m[3] + nz * m[2]; nx = a; }
    var i = this.n++, i4 = i * 4; if (i >= this.fits) this.more(); var P = this.P, N = this.N, Q = this.Q, F = this.F, f = this.flood, t = this.top;
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N[i4] = nx * 127; N[i4 + 1] = ny * 127; N[i4 + 2] = nz * 127; N[i4 + 3] = 0; this.U[i * 2] = u; this.U[i * 2 + 1] = v; Q[i4] = this.own[s].i; Q[i4 + 1] = this.seed & 255; Q[i4 + 2] = this.i; Q[i4 + 3] = flag | this.isFar;
    if (t) { F[i4] = t[0]; F[i4 + 1] = t[1]; F[i4 + 2] = t[2]; F[i4 + 3] = t[3]; }
    else if (f) { var c = f.c || (f.c = RP.col(f[0])), k = (f[1] + (f[2] - f[1]) * Math.pow(Math.max(0, Math.min(1, (y - f[3]) / (f[4] - f[3]))), f[5] || 0.6)) * 0.25; F[i4] = c.r * 255; F[i4 + 1] = c.g * 255; F[i4 + 2] = c.b * 255; F[i4 + 3] = Math.min(255, k * 255); }
    else F[i4] = F[i4 + 1] = F[i4 + 2] = F[i4 + 3] = 0;
    return i;
  };
  K.t = function (a, b, c) { this.X.push(a, b, c); };
  K.style = function (s) { var o = this.own[s]; if (!o) throw new Error('no style ' + s); return o; };

  // a, b, c, d go round; the first edge is its foot from left to right as seen from outside. u0, v0: where its picture starts
  K.quad = function (a, b, c, d, s, o) {
    // (called tens of thousands of times a house: no lists of its own)
    var ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], gx = d[0] - a[0], gy = d[1] - a[1], gz = d[2] - a[2], w = Math.sqrt(ex * ex + ey * ey + ez * ez), h = Math.sqrt(gx * gx + gy * gy + gz * gz), u = o && o.u || 0, v = o && o.v || 0, f = o && o.plain ? 1 : 0, n = o && o.n, nx, ny, nz;
    if (n) { nx = n[0]; ny = n[1]; nz = n[2]; } else { nx = ey * gz - ez * gy; ny = ez * gx - ex * gz; nz = ex * gy - ey * gx; var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; }
    var i = this.v(a[0], a[1], a[2], nx, ny, nz, u, v, s, f); this.v(b[0], b[1], b[2], nx, ny, nz, u + w, v, s, f); this.v(c[0], c[1], c[2], nx, ny, nz, u + w, v + h, s, f); this.v(d[0], d[1], d[2], nx, ny, nz, u, v + h, s, f);
    this.t(i, i + 1, i + 2); this.t(i, i + 2, i + 3); return this;
  };
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  L.cross = cross; L.norm = norm;

  K.wall = function (x0, z0, x1, z1, y0, y1, s, o) {
    o = o || {}; var S = this.style(s), dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz); if (len < 0.01 || y1 - y0 < 0.01) return this; dx /= len; dz /= len;
    var nx = dz, nz = -dx, e = o.e == null ? S.e : o.e, t = o.t || 0, b = o.b || 0, self = this, win = S.kind === 1 || S.kind === 5 || S.kind === 2, v0 = o.v0 == null ? y0 + b : o.v0;
    if (len - 2 * e < S.w * 0.9 || o.plain) win = false;
    // d: metres from the left-hand end (seen from outside), so u grows to the right
    function piece(a, c, ya, yb, ua, uc, va, vb, plain) {
      if (c - a < 0.004 || yb - ya < 0.004) return; var xa = x1 - dx * a, za = z1 - dz * a, xc = x1 - dx * c, zc = z1 - dz * c, f = plain ? 1 : 0, i = self.v(xa, ya, za, nx, 0, nz, ua, va, s, f);
      self.v(xc, ya, zc, nx, 0, nz, uc, va, s, f); self.v(xc, yb, zc, nx, 0, nz, uc, vb, s, f); self.v(xa, yb, za, nx, 0, nz, ua, vb, s, f); self.t(i, i + 1, i + 2); self.t(i, i + 2, i + 3);
    }
    if (!win) { piece(0, len, y0, y1, o.u || 0, len + (o.u || 0), y0, y1, true); return this; }
    var li = len - 2 * e, n = o.n || Math.max(1, Math.round(li / S.bay)), h = y1 - t - v0, fl = o.fl || Math.max(1, Math.round(h / S.fh)), k = fl * S.fh / h, yb = y0 + b;
    var u0 = (o.u || 0) * S.bay, uw = S.bay ? n * S.bay : li;   // (bay 0: stripes only, nothing repeats sideways; its brick still runs in metres)
    piece(e, len - e, yb, y1 - t, u0, u0 + uw, (yb - v0) * k, (y1 - t - v0) * k, false);
    piece(0, e, y0, y1, 0, e, y0, y1, true); piece(len - e, len, y0, y1, len - e, len, y0, y1, true);
    piece(e, len - e, y1 - t, y1, e, len - e, y1 - t, y1, true); piece(e, len - e, y0, yb, e, len - e, y0, yb, true);
    return this;
  };
  function area(P) { var a = 0, n = P.length, i; for (i = 0; i < n; i += 2) { var j = (i + 2) % n; a += P[i] * P[j + 1] - P[j] * P[i + 1]; } return a / 2; }
  function wound(P) { if (area(P) > 0) return P; var Q = [], i; for (i = P.length - 2; i >= 0; i -= 2) Q.push(P[i], P[i + 1]); return Q; }
  L.wound = wound; L.area = area;
  K.prism = function (P, y0, y1, s, o) {
    o = o || {}; P = wound(P); var n = P.length / 2, i;
    for (i = 0; i < n; i++) { if (o.sides && o.sides.indexOf(i) < 0) continue; var j = (i + 1) % n, q = o.each ? o.each(i, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]) : null; if (q === false) continue; q = q ? Object.assign({}, o, q) : o; this.wall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], y0, y1, q.s || s, q); }
    if (o.top) this.cap(P, y1, o.top, o); return this;
  };
  K.rect = function (x0, z0, x1, z1) { return [x0, z0, x1, z0, x1, z1, x0, z1]; };
  K.box = function (x, z, w, d, y0, y1, s, o) {
    if (this.hedge(x, z, w, d, y0, y1, s, o && o.yaw)) return this;
    o = Object.assign({ e: 0.2 }, o || {}); var c = Math.cos(o.yaw || 0), q = Math.sin(o.yaw || 0), P = [[-w, -d], [w, -d], [w, d], [-w, d]].reduce(function (a, p) { a.push(x + (p[0] * c + p[1] * q) / 2, z + (-p[0] * q + p[1] * c) / 2); return a; }, []);
    if (o.top === undefined) o.top = s; this.prism(P, y0, y1, s, o); if (o.under) this.cap(P, y0, s, { down: true }); return this;
  };
  // where leaves go: [x, z, long, short, foot, top, yaw, round, how far beyond that], in the world's metres; planted once the close work of the house stands
  K.leaves = function (x, z, w, d, y0, y1, yaw, round) {
    if (!this.green || y1 - y0 < 0.15 || Math.min(Math.abs(w), Math.abs(d)) < 0.25) return false; var m = this.m, t = yaw || 0, a, b; if (m) { a = x * m[2] + z * m[3]; b = -x * m[3] + z * m[2]; x = m[0] + a; z = m[1] + b; y0 += m[4]; y1 += m[4]; t += Math.atan2(m[3], m[2]); }
    w = Math.abs(w); d = Math.abs(d); this.green.push([x, z, Math.max(w, d), Math.min(w, d), y0, y1, w >= d ? t : t + Math.PI / 2, round, this.take ? 0.16 : 0.04]); return true;
  };
  // true: a hedge with leaves of its own, so whoever asks has nothing to build (a shell builds its box all the same, that is what is seen from afar)
  K.hedge = function (x, z, w, d, y0, y1, s, yaw) { return !!(this.green && this.own[s] && this.own[s].leaf) && this.leaves(x, z, w, d, y0, y1, yaw) && !this.take; };
  K.tree = function (kind, x, y, z, H, wide) { if (!this.green) return this; var m = this.m, a, b; if (m) { a = x * m[2] + z * m[3]; b = -x * m[3] + z * m[2]; x = m[0] + a; z = m[1] + b; y += m[4]; } this.green.push([x, z, H, wide || 0, y, y + H, 0, kind, 0]); return this; };
  // (clipped hedge comes in pieces of 1.2 by 0.5 by 0.6 m, medians.js: as many side by side, end to end and one on the other as it takes, bigger ones for a whole bed)
  function plant(o, G) {
    var Q = RP.Pool; if (!Q || !Q.set || !Q.id || Q.id.hedge == null || !G.length) return; var S = Q.set();
    G.forEach(function (g) {
      var h = g[5] - g[4] + 0.03, c = Math.cos(g[6]), q = Math.sin(g[6]), e = Math.abs(Math.sin(g[0] * 12.9 + g[1] * 78.2) * 43758.5) % 1, r = g[2] / 2 * (g[8] > 0.1 ? 1.18 : 1), t; if (typeof g[7] === 'string') { RP.Flora.addTree(S, g[7], g[0], g[4], g[1], e * 6.3, g[2], 1, '', g[3], true); return; }
      if (g[7]) { if (r >= 0.7) { S.add('bush', g[0], g[4], g[1], e * 6.3, r / 1.1, h / 1.6); return; } t = Math.max(1, Math.round(h / (2.6 * r))); for (var u = 0; u < t; u++) S.add('box', g[0], g[4] + u * h / t * 0.94, g[1], e * 6.3 + u * 2, r / 0.43 * (1 - 0.5 * u / t), h / t / 0.84); return; }   // (a tall slim one: a few on top of each other, each a little smaller)
      var L = g[2] + g[8], D = g[3] + g[8], s = Math.max(0.5, Math.min(2, D / Math.max(1, Math.round(D / 0.55)) / 0.5)); while (L * D / (0.6 * s * s) > 90) s *= 1.15; s = Math.min(s, L / 1.2);
      var n = Math.max(1, Math.ceil(L / (1.2 * s) - 0.05)), w = Math.max(1, Math.round(D / (0.5 * s))), m = Math.max(1, Math.round(h / (0.75 * s))), i, j, k, x, z;
      for (k = 0; k < m; k++) for (j = 0; j < w; j++) for (i = 0; i < n; i++) {
        if (k < m - 1 && i && j && i < n - 1 && j < w - 1) continue; e = (e * 7.13 + 0.37) % 1; x = n > 1 ? (i / (n - 1) - 0.5) * (L - 1.2 * s) : 0; z = w > 1 ? (j / (w - 1) - 0.5) * (D - 0.5 * s) : 0;
        S.add('hedge', g[0] + x * c + z * q, g[4] + k * h / m, g[1] - x * q + z * c, g[6] + (e < 0.5 ? Math.PI : 0), s, h / m / 0.6, Q.tint(0.92 + e * 0.16, 0.94 + e * 0.12, 0.92));
      }
    });
    if (S.n) { Q.put('hedges ' + o.id, S); o.leafy = true; }
  }
  function tri2(P, holes) {
    var c = [], h = [], i; for (i = 0; i < P.length; i += 2) c.push(new T.Vector2(P[i], P[i + 1])); (holes || []).forEach(function (q) { var a = []; for (var j = 0; j < q.length; j += 2) a.push(new T.Vector2(q[j], q[j + 1])); h.push(a); });
    return T.ShapeUtils.triangulateShape(c, h);
  }
  // the City's roof that a flat roof of ours stands on: the nearest one at about its height, among those of the buildings left out for us (worker.js, tops; for what stands
  // for good assets/city/seen.bin, which tools/city/seenbin.py writes): colour and cover, or null
  var BIG = null;
  var SQ = null; function near64(x, z) {
    if (!SQ) { SQ = {}; for (var i = 0; i < BIG.length; i += 8) { var r = 14.01 + 0.6 * Math.sqrt(BIG[i + 3]), a = Math.floor((BIG[i] - r) / 64), b = Math.floor((BIG[i] + r) / 64), c = Math.floor((BIG[i + 1] - r) / 64), e = Math.floor((BIG[i + 1] + r) / 64); for (var u = a; u <= b; u++) for (var v = c; v <= e; v++) (SQ[u + '_' + v] = SQ[u + '_' + v] || []).push(i); } }
    return SQ[Math.floor(x / 64) + '_' + Math.floor(z / 64)] || [];
  }
  function topAt(o, x, z, y) {
    var T = o.local ? o.cityRoofs : BIG, best = null, cost = 14, c = RP.City, i, j, k, d;
    if (!T && o.local) { T = []; for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) if ((k = c.tiles[c.key(o.x + i * c.TILE, o.z + j * c.TILE)]) && k.tops) for (d = 0; d < k.tops.length; d += 8) { for (var C = o.cut || [], e = 0, tx = k.tops[d], tz = k.tops[d + 1]; e < C.length; e++) if ((C[e][0] - tx) * (C[e][0] - tx) + (C[e][1] - tz) * (C[e][1] - tz) < 4900) break; if (e < C.length) for (var n = 0; n < 8; n++) T.push(k.tops[d + n]); } o.cityRoofs = T = Float32Array.from(T); }
    if (!T) { var b = c.seen && c.seen['127_127'] || new Uint8Array(0), V = new DataView(b.buffer, b.byteOffset, b.byteLength); T = BIG = []; for (i = 0; i + 11 < b.length; i += 12) T.push(V.getInt16(i, true) / 4, V.getInt16(i + 2, true) / 4, V.getUint16(i + 4, true) / 16, V.getUint16(i + 6, true), b[i + 8], b[i + 9], b[i + 10], b[i + 11]); BIG = T = Float32Array.from(T); }
    // (of the whole island's only those whose reach comes into this square of 64 m: there are thousands, and each roof of ours asks)
    var N = T === BIG ? near64(x, z) : null, n0 = N ? N.length : T.length / 8, h; for (h = 0; h < n0; h++) { i = N ? N[h] : h * 8; var qx = T[i] - x, qz = T[i + 1] - z; d = Math.max(0, Math.sqrt(qx * qx + qz * qz) - 0.6 * Math.sqrt(T[i + 3])) + 0.4 * Math.abs(T[i + 2] - y); if (d < cost) { cost = d; best = i; } }
    if (best == null) return null; var cr = T[best + 5], cg = T[best + 6], cb = T[best + 7];
    // (one roof in five was photographed in the shade of a tower, where only the blue sky lights it: a little blue is that, not paint, and goes back to grey; what is really blue is far bluer)
    if (cb > cr + 4 && cb < cr * 1.6) { d = (cr + cg + cb) / 3; cr = Math.round(d * 1.02); cg = Math.round(d); cb = Math.round(d * 0.95); } else if (cr > cg + 5 && cb > cg) cb = Math.round(cg * 0.94);   // (nor is a roof pink: that is red tile in the shade)
    return [cr, cg, cb, T[best + 4]];
  }
  K.cap = function (P, y, s, o) {
    var w = null, m = this.m, t, x = 0, z = 0, j; if (this.lm && this.style(s).top && !(o && o.down)) {
      for (j = 0; j < P.length; j += 2) { x += P[j] / P.length * 2; z += P[j + 1] / P.length * 2; } if (m) { t = m[0] + x * m[2] + z * m[3]; z = m[1] - x * m[3] + z * m[2]; x = t; } if (w = topAt(this.lm, x, z, y + (m ? m[4] : 0))) s = 'cityRoof'; }
    this.top = w; this.flat(P, y, s, o); this.top = null; return this;
  };
  K.flat = function (P, y, s, o) {
    o = o || {}; var A = P.slice(), i, self = this, ny = o.down ? -1 : 1, b = this.n, F = tri2(P, o.holes); (o.holes || []).forEach(function (h) { A = A.concat(h); });
    for (i = 0; i < A.length; i += 2) this.v(A[i], y, A[i + 1], 0, ny, 0, A[i], A[i + 1], s, 1);
    F.forEach(function (f) { var q = (A[f[1] * 2] - A[f[0] * 2]) * (A[f[2] * 2 + 1] - A[f[0] * 2 + 1]) - (A[f[1] * 2 + 1] - A[f[0] * 2 + 1]) * (A[f[2] * 2] - A[f[0] * 2]); if ((q > 0) === (ny > 0)) self.t(b + f[0], b + f[2], b + f[1]); else self.t(b + f[0], b + f[1], b + f[2]); });
    return this;
  };
  // the outline moved out by d, corners mitred
  L.grow = function (P, d) {
    P = wound(P); var n = P.length / 2, Q = [], i; if (!(d instanceof Array)) d = [d];
    for (i = 0; i < n; i++) { var m = mitre(P, i, true); Q.push(P[i * 2] + m[0] * d[0], P[i * 2 + 1] + m[1] * d[0]); } return Q;
  };
  function mitre(P, i, closed) {
    var n = P.length / 2, a = (i + n - 1) % n, b = (i + 1) % n, d1 = dir(P, a, i), d2 = dir(P, i, b); if (!closed && i === 0) d1 = d2; if (!closed && i === n - 1) d2 = d1;
    var x = d1[1] + d2[1], z = -d1[0] - d2[0], k = 1 / Math.max(0.3, 1 + d1[0] * d2[0] + d1[1] * d2[1]); return [x * k, z * k];
  }
  function dir(P, a, b) { var x = P[b * 2] - P[a * 2], z = P[b * 2 + 1] - P[a * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
  K.cornice = function (P, y, prof, s, o) {
    o = o || {}; if (!o.open) P = wound(P); var n = P.length / 2, M = [], i, j, u = 0, self = this; for (i = 0; i < n; i++) M.push(mitre(P, i, !o.open));
    for (i = 0; i < (o.open ? n - 1 : n); i++) {
      var q = (i + 1) % n, d = dir(P, i, q), len = Math.hypot(P[q * 2] - P[i * 2], P[q * 2 + 1] - P[i * 2 + 1]), v = 0; if (len < 0.02) continue;
      for (j = 0; j + 1 < prof.length; j++) {
        var A = prof[j], B = prof[j + 1], dq = B[0] - A[0], dy = B[1] - A[1], h = Math.hypot(dq, dy); if (h < 1e-4) continue; var nx = d[1] * dy / h, nz = -d[0] * dy / h, ny = -dq / h, pt = function (k, a, uu, vv) { return self.v(P[k * 2] + M[k][0] * a[0], y + a[1], P[k * 2 + 1] + M[k][1] * a[0], nx, ny, nz, uu, vv, s, 1); };
        var i0 = pt(q, A, u, v); pt(i, A, u + len, v); pt(i, B, u + len, v + h); pt(q, B, u, v + h); this.t(i0, i0 + 1, i0 + 2); this.t(i0, i0 + 2, i0 + 3); v += h;
      }
      u += len;
    }
    return this;
  };
  K.lathe = function (x, z, prof, n, s, o) {
    o = o || {}; var i, j, a0 = o.a0 || 0, a1 = o.a1 == null ? a0 + Math.PI * 2 : o.a1, sq = o.sq || 1, tw = o.turn || 0; if (typeof n !== 'number') n = 12; var v = 0, plain = o.win ? 0 : 1, R0 = o.ru || Math.max.apply(null, prof.map(function (p) { return p[0]; }));
    if (this.green && this.own[s] && this.own[s].leaf && R0 >= 0.2 && prof[prof.length - 1][0] < R0 / 2 && this.leaves(x, z, R0 * 2, R0 * 2, prof[0][1], prof[prof.length - 1][1], 0, true) && !this.take) return this;
    for (j = 0; j + 1 < prof.length; j++) {
      var A = prof[j], B = prof[j + 1], h = Math.hypot(B[0] - A[0], B[1] - A[1]); if (h < 1e-4) continue; var nr = (B[1] - A[1]) / h, ny = -(B[0] - A[0]) / h, uw = o.win ? o.win : R0 * (a1 - a0);
      for (i = 0; i < n; i++) {
        // angle a: toward +z at 0, to the right (from outside) as it grows
        var p = a0 + (a1 - a0) * i / n + tw, q = a0 + (a1 - a0) * (i + 1) / n + tw, m = (p + q) / 2, np = o.flat ? m : p, nq = o.flat ? m : q, k = this.n;
        this.v(x + Math.sin(p) * A[0], A[1], z + Math.cos(p) * A[0] * sq, Math.sin(np) * nr, ny, Math.cos(np) * nr, uw * i / n, v, s, plain); this.v(x + Math.sin(q) * A[0], A[1], z + Math.cos(q) * A[0] * sq, Math.sin(nq) * nr, ny, Math.cos(nq) * nr, uw * (i + 1) / n, v, s, plain);
        this.v(x + Math.sin(q) * B[0], B[1], z + Math.cos(q) * B[0] * sq, Math.sin(nq) * nr, ny, Math.cos(nq) * nr, uw * (i + 1) / n, v + h, s, plain); this.v(x + Math.sin(p) * B[0], B[1], z + Math.cos(p) * B[0] * sq, Math.sin(np) * nr, ny, Math.cos(np) * nr, uw * i / n, v + h, s, plain);
        if (A[0] > 1e-3) this.t(k, k + 1, k + 2); if (B[0] > 1e-3) this.t(k, k + 2, k + 3);
      }
      v += h;
    }
    return this;
  };
  // a clipped bush: its foot at y, r metres round, h high, soft all over and a little uneven (n sides: 9 n triangles)
  K.shrub = function (x, z, y, r, h, s, n) {
    if (this.green && this.own[s || 'hedge'].leaf && this.leaves(x, z, r * 2, r * 2, y, y + h, 0, true) && !this.take) { r *= 0.84; h *= 0.9; }   // (the heart of it: from farther off than its leaves are drawn there is still a bush)
    n = n || 10; var P = [[0.3, 0, -0.6], [0.82, 0.14, -0.45], [1, 0.4, 0], [0.93, 0.66, 0.4], [0.62, 0.9, 0.8], [0, 1, 1]], m = P.length, b = this.n, d = x * 7.3 + z * 3.1, i, j, a, w, e, k;
    for (j = 0; j < m; j++) for (i = 0; i <= n; i++) {
      a = i / n * Math.PI * 2; w = P[j][0] * r * (1 + 0.07 * Math.sin(a * 3 + d + j * 1.9) + 0.05 * Math.sin(a * 5 - d * 2 + j)); e = Math.sqrt(1 - P[j][2] * P[j][2]);
      this.v(x + Math.sin(a) * w, y + P[j][1] * h, z + Math.cos(a) * w, Math.sin(a) * e, P[j][2], Math.cos(a) * e, r * a, P[j][1] * h * 1.3, s || 'hedge', 1);
    }
    for (j = 0; j + 1 < m; j++) for (i = 0; i < n; i++) { k = b + j * (n + 1) + i; this.t(k, k + 1, k + n + 2); if (j + 2 < m) this.t(k, k + n + 2, k + n + 1); }
    return this;
  };
  // a round bar through points [[x, y, z] ...]
  K.tube = function (pts, r, n, s, o) {
    o = o || {}; var rings = [], i, j, u = 0;
    for (i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), up = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], sx = norm(cross(d, up)), sy = cross(sx, d), rr = r instanceof Array ? r[i] : r; if (i) u += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
      var ring = this.n; rings.push(ring); for (j = 0; j <= n; j++) { var t = j / n * Math.PI * 2 + (o.turn || 0), c = Math.cos(t), q = Math.sin(t), N = [sx[0] * c + sy[0] * q, sx[1] * c + sy[1] * q, sx[2] * c + sy[2] * q]; this.v(pts[i][0] + N[0] * rr, pts[i][1] + N[1] * rr, pts[i][2] + N[2] * rr, N[0], N[1], N[2], j / n * rr * 6.28, u, s, 1); }
    }
    for (i = 0; i + 1 < rings.length; i++) for (j = 0; j < n; j++) { var p = rings[i] + j, w = rings[i + 1] + j; this.t(p, w + 1, p + 1); this.t(p, w, w + 1); } return this;
  };
  // a flat piece in space from points [[x, y, z] ...]
  K.poly = function (pts, s, o) {
    o = o || {}; var n = o.n, i; if (!n) { n = [0, 0, 0]; for (i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } n = norm(n); }
    var tx = Math.abs(n[1]) > 0.999 ? [1, 0, 0] : norm([n[2], 0, -n[0]]), ty = cross(n, tx), P = [], b0 = this.n, self = this;
    for (i = 0; i < pts.length; i++) { var p = pts[i], u = p[0] * tx[0] + p[1] * tx[1] + p[2] * tx[2] - (o.u || 0), v = p[0] * ty[0] + p[1] * ty[1] + p[2] * ty[2] - (o.v || 0); P.push(u, v); this.v(p[0], p[1], p[2], n[0], n[1], n[2], u * (o.ku || 1), v * (o.kv || 1), s, o.win ? 0 : 1); }
    if (pts.length === 3) this.tn(b0, b0 + 1, b0 + 2, P, 0, 1, 2); else tri2(P).forEach(function (f) { self.tn(b0 + f[0], b0 + f[1], b0 + f[2], P, f[0], f[1], f[2]); }); return this;
  };
  K.tn = function (a, b, c, P, i, j, k) { var q = (P[j * 2] - P[i * 2]) * (P[k * 2 + 1] - P[i * 2 + 1]) - (P[j * 2 + 1] - P[i * 2 + 1]) * (P[k * 2] - P[i * 2]); if (q > 0) this.t(a, b, c); else this.t(a, c, b); };
  K.arch = function (u, v, w, h, n, rise) { var P = [u - w / 2, v, u + w / 2, v], i; n = n || 10; rise = rise == null ? w / 2 : rise; for (i = 0; i <= n; i++) { var a = Math.PI * i / n; P.push(u + Math.cos(a) * w / 2, v + h + Math.sin(a) * rise); } return P; };
  // a wall of any outline. (x0,z0) .. (x1,z1): its foot from left to right as seen from outside; outline and holes in metres from there
  K.face = function (x0, z0, x1, z1, y0, O, holes, s, o) {
    o = o || {}; var dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); dx /= l; dz /= l; var nx = -dz, nz = dx, self = this, A = O.slice(), b = this.n, i, F; holes = holes || []; holes.forEach(function (h) { A = A.concat(h); });
    var pt = function (u, v, d) { return [x0 + dx * u - nx * d, y0 + v, z0 + dz * u - nz * d]; }, off = o.off || 0, deep = o.deep || 0;
    for (i = 0; i < A.length; i += 2) { var p = pt(A[i], A[i + 1], -off); this.v(p[0], p[1], p[2], nx, 0, nz, A[i], y0 + A[i + 1], s, o.win ? 0 : 1); }
    tri2(O, holes).forEach(function (f) { self.tn(b + f[0], b + f[1], b + f[2], A, f[0], f[1], f[2]); });
    function edge(H, inward) {
      var a = area(H) > 0, n = H.length / 2, u = 0; for (var i = 0; i < n; i++) { var j = (i + 1) % n, p = a === inward ? j : i, q = a === inward ? i : j, U = H[q * 2] - H[p * 2], V = H[q * 2 + 1] - H[p * 2 + 1], L2 = Math.hypot(U, V); if (L2 < 1e-3) continue; if (!inward && o.noFoot && Math.abs(H[p * 2 + 1]) + Math.abs(H[q * 2 + 1]) < 0.01) continue;
        var N = [V / L2, -U / L2], nn = [dx * N[0], N[1], dz * N[0]], P = [pt(H[p * 2], H[p * 2 + 1], -off), pt(H[p * 2], H[p * 2 + 1], deep), pt(H[q * 2], H[q * 2 + 1], deep), pt(H[q * 2], H[q * 2 + 1], -off)], k = self.n, dd = deep + off;
        [[0, u], [dd, u], [dd, u + L2], [0, u + L2]].forEach(function (t, m) { self.v(P[m][0], P[m][1], P[m][2], nn[0], nn[1], nn[2], t[0], t[1], o.edge || s, 1); }); self.t(k, k + 1, k + 2); self.t(k, k + 2, k + 3); u += L2; }
    }
    if (deep) { holes.forEach(function (h) { edge(h, true); }); if (o.rim !== false) edge(O, false); }
    if (o.fill) holes.forEach(function (h) { var b2 = self.n, u0 = 1e9, u1 = -1e9, v0 = 1e9; for (var i = 0; i < h.length; i += 2) { u0 = Math.min(u0, h[i]); u1 = Math.max(u1, h[i]); v0 = Math.min(v0, h[i + 1]); } var S = self.style(o.fill), w = S.kind === 1 || S.kind === 5, k = w ? Math.max(1, Math.round((u1 - u0) / S.bay)) * S.bay / (u1 - u0) : 1;
      for (i = 0; i < h.length; i += 2) { var p = pt(h[i], h[i + 1], deep); self.v(p[0], p[1], p[2], nx, 0, nz, (h[i] - u0) * k, h[i + 1] - v0, o.fill, w ? 0 : 1); } tri2(h).forEach(function (f) { self.tn(b2 + f[0], b2 + f[1], b2 + f[2], h, f[0], f[1], f[2]); }); });
    return this;
  };
  // a column with a base and a capital. o.order: 0 plain (Tuscan), 1 Corinthian (a bell of leaves), 2 Ionic · o.n sides
  K.column = function (x, z, r, y0, y1, s, o) {
    o = o || {}; var n = o.n || 14, h = y1 - y0, c = o.order === 1 ? r * 2.3 : o.order === 2 ? r * 0.9 : r * 0.8, b = r * 0.9, t = r * 0.85, fl = o.fluted || s, yc = y1 - c;
    this.box(x, z, r * 2.7, r * 2.7, y0, y0 + b * 0.35, s, { plain: true });
    this.lathe(x, z, [[r * 1.32, y0 + b * 0.35], [r * 1.34, y0 + b * 0.5], [r * 1.2, y0 + b * 0.62], [r * 1.08, y0 + b * 0.72], [r * 1.18, y0 + b * 0.86], [r * 1.04, y0 + b], [r, y0 + b * 1.1]], n, s);
    this.lathe(x, z, [[r, y0 + b * 1.1], [r * 0.99, y0 + h * 0.4], [t, yc]], n, fl, { ru: r, win: 20 });
    if (o.order === 1) this.lathe(x, z, [[t * 1.08, yc], [t * 1.02, yc + c * 0.08], [t * 1.25, yc + c * 0.3], [t * 1.1, yc + c * 0.36], [t * 1.42, yc + c * 0.62], [t * 1.18, yc + c * 0.68], [t * 1.62, yc + c * 0.9]], n, o.cap || s);
    else this.lathe(x, z, [[t * 1.1, yc], [t * 1.0, yc + c * 0.15], [t * 1.05, yc + c * 0.35], [t * 1.35, yc + c * 0.75]], n, s);
    if (o.order === 2) for (var i = -1; i < 2; i += 2) { this.tube([[x + i * t * 1.15, yc + c * 0.35, z - t * 1.15], [x + i * t * 1.15, yc + c * 0.35, z + t * 1.15]], t * 0.42, 8, s); }
    this.box(x, z, t * 3.0, t * 3.0, y1 - c * 0.14, y1, s, { plain: true }); return this;
  };
  K.solid = function (x, z, hx, hz, y0, y1, yaw) { this.solids.push({ x: x, z: z, hx: hx, hz: hz, y0: y0, y1: y1, yaw: yaw || 0, mat: 'stone' }); return this; };
  K.geometry = function (keep) { for (var s = this.made(keep), r; !(r = s.next()).done; ); return r.value; };
  // (a whole square's takes 10 to 40 ms: one list after the other)
  K.made = function* (keep) {
    var g = new T.BufferGeometry(), n = this.n; g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.P.subarray(0, n * 3)), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.N.subarray(0, n * 4)), 4, true)); yield 0; g.setAttribute('uv', new T.BufferAttribute(this.U.slice(0, n * 2), 2)); g.setAttribute('aS', new T.BufferAttribute(this.Q.slice(0, n * 4), 4)); g.setAttribute('aL', new T.BufferAttribute(this.F.slice(0, n * 4), 4, true));
    yield 0; g.setIndex(new T.BufferAttribute(this.n > 65535 ? new Uint32Array(this.X) : new Uint16Array(this.X), 1)); yield 0; g.computeBoundingBox(); g.computeBoundingSphere(); return RP.upOnly(g, keep);
  };
  L.Kit = Kit;

  // ------------------------------------------------------------------ less of what is far
  // From Times Square you look at half the island's landmarks, and a column a metre thick is less than a dot of the screen from a kilometre away. So
  // the pieces of each shell are put in order, thick ones first, and from far only those are drawn: o.many[n] corners are left when everything
  // thinner than THICK[n - 1] metres is gone. A piece is what one call of the kit makes. What stands up against the sky (a mast, a finial) and all of
  // a bridge counts three times, a tall narrow piece (the fins that give a tower its stripes) nearly as much. Strips that go on from one another (a round tower made of narrow ones) are one piece, however narrow each is
  var THICK = [0.2, 0.35, 0.6, 1, 1.6, 2.5, 4, 6.5], NOT = { v: 1, t: 1, tn: 1, at: 1, far: 1, style: 1, rect: 1, arch: 1, solid: 1, geometry: 1, made: 1, use: 1, more: 1, free: 1, on: 1, side: 1, mass: 1, row: 1, steps: 1, fence: 1, graves: 1, letters: 1, balustrade: 1, hull: 1 }, FLAT = { quad: 4, wall: 1, poly: 2, face: 1, leaf: 2 };
  // Past the last of those (two miles off on a small screen, three on a large one) the corners that are left are drawn together, all of one cell of a
  // grid to one of them, and what has no breadth then goes: a round tower of two hundred strips is one of twenty (o.low: its triangles)
  var STEP = THICK.concat(7.4), GRID = [1, 2, 3.5, 5.5];
  function coarse(k, o, l, all) {
    var P = k.P, N = k.N, Q = k.Q, M = GRID.map(function () { return new Map(); }), low = []; o.low = null;
    l.forEach(function (q) {
      var g = 1, w = q.w || 4, m, R = [0, 0, 0], c, h; while (g < GRID.length && GRID[g] <= w / 2) g++; m = M[--g]; g = GRID[g];
      for (h = q[0]; h < q[1]; h += 3) {
        for (c = 0; c < 3; c++) {
          var v = k.X[h + c], nx = N[v * 4], ny = N[v * 4 + 1], a = ny > 90 ? 8 : ny < -90 ? 9 : Math.round(Math.atan2(nx, N[v * 4 + 2]) / 0.7854 + 8) & 7,
            key = (((Math.floor((P[v * 3] - o.x) / g) + 2048) * 4096 + Math.floor((P[v * 3 + 2] - o.z) / g) + 2048) * 1024 + Math.floor(P[v * 3 + 1] / g + 16)) * 65536 + Q[v * 4] * 16 + a, r = m.get(key); if (r === undefined) m.set(key, r = v); R[c] = r;
        }
        if (R[0] !== R[1] && R[1] !== R[2] && R[2] !== R[0]) low.push(R[0], R[1], R[2]);
      }
    });
    if (low.length < all * 0.7) o.low = new Uint32Array(low);
  }
  function wide(p) { var a = 1e9, b = -1e9, c = 1e9, d = -1e9; p.forEach(function (q) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }); return Math.max(b - a, d - c); }   // (of a profile swept along a road)
  function pieces() {   // the outermost call counts
    Object.keys(K).forEach(function (n) {
      var f = K[n]; if (NOT[n] || typeof f !== 'function' || f.piece) return; var kind = FLAT[n] || (n === 'cornice' ? 5 : n === 'tube' ? 6 : n === 'sweep' ? 7 : 0);
      K[n] = function () {
        if (this.inOne || !this.ones) return f.apply(this, arguments); var x = this.X.length, v = this.n, r = 0; if (kind === 6) r = 2 * (arguments[1] instanceof Array ? Math.max.apply(null, arguments[1]) : arguments[1]); if (kind === 7) r = wide(arguments[1].call ? arguments[1](arguments[0][arguments[0].length >> 1]) : arguments[1]);
        this.inOne = 1; var out = f.apply(this, arguments); this.inOne = 0; if (this.X.length > x) this.ones.push([x, this.X.length, v, this.n, kind, r]); return out;
      }; K[n].piece = true;
    });
  }
  // puts the corners from number x0 on in order and counts them
  function order(k, o, x0) {
    var P = k.P, parts = k.ones, i, j, q, top = -1e9, roof = -1e9, B = [1e9, -1e9, 1e9, -1e9], small = [], n = THICK.length, span = o.group && o.group.charAt(0) !== 'v';   // (a bridge; not the viaducts)
    for (i = 0; i < parts.length; i++) {
      q = parts[i]; var a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9; for (j = q[2] * 3; j < q[3] * 3; j += 3) { var x = P[j], y = P[j + 1], z = P[j + 2]; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; if (z < e) e = z; if (z > f) f = z; }
      if (a < B[0]) B[0] = a; if (b > B[1]) B[1] = b; if (e < B[2]) B[2] = e; if (f > B[3]) B[3] = f; if (d > top) top = d; var dx = b - a, dy = d - c, dz = f - e, w; q.y = d; q.b = [a, b, c, d, e, f];
      if (q[4] > 5) w = q[5]; else if (q[4] === 5) w = Math.max(dy, 0.3); else if (q[4]) w = dy < 0.3 ? Math.min(dx, dz) : Math.min(Math.hypot(dx, dz), dy); else w = dx + dy + dz - Math.max(dx, dy, dz) - Math.min(dx, dy, dz);
      q.w = w; if (q[4] && q[4] < 5 && w < THICK[n - 1]) small.push(q);
    }
    if (small.length > 1) join(k, small);
    for (i = 0; i < parts.length; i++) if (parts[i].w >= 5 && parts[i].y > roof) roof = parts[i].y;
    // what no call made stays (drawn by hand, corner by corner)
    var cls = [], at = x0; for (i = 0; i <= n; i++) cls.push([]); parts.push([k.X.length, 0]);
    for (i = 0; i < parts.length; i++) { q = parts[i]; if (q[0] > at) cls[n].push([at, q[0]]); if (!q[1]) break; w = q.w * (span || q.y > roof + 1.5 ? 3 : q.b && q.b[3] - q.b[2] > 12 ? 2.5 : 1); for (j = n; j > 0 && w < THICK[j - 1]; j--); cls[j].push(q); at = q[1]; }
    var X = [], many = []; for (i = n; i >= 0; i--) { cls[i].forEach(function (q) { for (var h = q[0]; h < q[1]; h++) X.push(k.X[h]); }); many[i] = X.length; }
    if (!o.local && many[n] > 900) coarse(k, o, cls[n], many[n]); many[n + 1] = o.low ? o.low.length : many[n];
    for (i = 0; i < X.length; i++) k.X[x0 + i] = X[i]; o.x0 = x0; ball(o, P, X); o.many = many; o.lv = 0; o.close = true; o.rad = B[0] > 1e8 ? 0 : Math.max(Math.hypot(Math.max(o.x - B[0], B[1] - o.x), Math.max(o.z - B[2], B[3] - o.z)), 0);
  }
  // the ball round everything it draws (o.x is where it says it is, which for some is a corner), and how high it goes
  function ball(o, P, X) {
    var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], i, j, v; for (i = 0; i < X.length; i++) for (j = 0; j < 3; j++) { v = P[X[i] * 3 + j]; if (v < a[j]) a[j] = v; if (v > b[j]) b[j] = v; }
    o.ball = X.length ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 + 1, b[1], Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 + 0.5] : null; o.out = false;
  }
  // narrow strips that share an edge and nearly face the same way
  function join(k, S) {
    var P = k.P, N = k.N, E = new Map(), up = S.map(function (q, i) { return i; }), i, j; function root(i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }
    function key(x0, y0, z0, x1, y1, z1) { var a = Math.round(x0 * 12) * 73856093 ^ Math.round(y0 * 12) * 19349663 ^ Math.round(z0 * 12) * 83492791, b = Math.round(x1 * 12) * 73856093 ^ Math.round(y1 * 12) * 19349663 ^ Math.round(z1 * 12) * 83492791; return a < b ? a * 4294967296 + b : b * 4294967296 + a; }
    function edge(i, a, b) { var h = key(a[0], a[1], a[2], b[0], b[1], b[2]), o = E.get(h); if (o === undefined) { E.set(h, i); return; } if (o === i) return; var u = S[o][2] * 4, v = S[i][2] * 4; if (N[u] * N[v] + N[u + 1] * N[v + 1] + N[u + 2] * N[v + 2] > 7000) up[root(i)] = root(o); }   // (127 x 127 is the same way)
    for (i = 0; i < S.length; i++) {
      var q = S[i], c = [], v = q[2]; if (q[4] === 1) { var b = q.b, nx = N[v * 4], nz = N[v * 4 + 2], tx = -nz, tz = nx, lo = 1e9, hi = -1e9, A, Z; for (j = q[2]; j < q[3]; j++) { var t = P[j * 3] * tx + P[j * 3 + 2] * tz; if (t < lo) { lo = t; A = j; } if (t > hi) { hi = t; Z = j; } } c = [[P[A * 3], b[2], P[A * 3 + 2]], [P[Z * 3], b[2], P[Z * 3 + 2]], [P[Z * 3], b[3], P[Z * 3 + 2]], [P[A * 3], b[3], P[A * 3 + 2]]]; }
      else for (j = q[2]; j < q[3] && c.length < 12; j++) c.push([P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]);
      for (j = 0; j < c.length; j++) edge(i, c[j], c[(j + 1) % c.length]);
    }
    var G = {}; for (i = 0; i < S.length; i++) { j = root(i); (G[j] = G[j] || []).push(S[i]); }
    for (j in G) { var g = G[j]; if (g.length < 2) continue; var B = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; g.forEach(function (q) { for (var h = 0; h < 6; h += 2) { B[h] = Math.min(B[h], q.b[h]); B[h + 1] = Math.max(B[h + 1], q.b[h + 1]); } }); var dx = B[1] - B[0], dy = B[3] - B[2], dz = B[5] - B[4], w = dy < 0.3 ? Math.min(dx, dz) : Math.min(Math.hypot(dx, dz), dy); g.forEach(function (q) { if (w > q.w) q.w = w; }); }
  }
  // a mesh of shells whose list of triangles is made anew when you come near one of them or leave it; those close to you come first (light.js draws them twice)
  var thins = [];
  function thin(m, list) {
    var g = m.geometry, X = g.index.array, n = new T.BufferGeometry(), h = m.userData.thin = { m: m, all: X.slice(), X: X, list: list, near: n, dirty: true }, k; for (k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere; n.setDrawRange(0, 0);
    g.index.setUsage(T.DynamicDrawUsage); RP.onCard(g.attributes.position); list.forEach(function (o) { o.home = h; }); thins.push(h); L.seen++;
  }
  function compose(h) {
    var n = 0, p, i, o, c, l = h.list, near = 0; h.dirty = false;
    for (p = 0; p < 2; p++) { for (i = 0; i < l.length; i++) { o = l[i]; if (!o.many || o.out || !!o.close !== !p) continue; c = L.whole ? o.many[0] : o.many[o.lv]; h.X.set(o.low && o.lv === STEP.length && !L.whole ? o.low : h.all.subarray(o.x0, o.x0 + c), n); n += c; } if (!p) near = n; }
    var g = h.m.geometry; g.index.clearUpdateRanges(); g.index.addUpdateRange(0, n); g.index.needsUpdate = true; g.setDrawRange(0, n); h.near.setDrawRange(0, near); h.n = n;
  }

  // Those out of the picture, or wholly behind the houses near you (hidden.js), are left out of the list. Looked at when the camera has turned by TURN or moved by 12 m since the last time, with
  // MARGIN to spare on every side, so what comes into the picture is there before you see it. facade.js calls it just before each picture is
  // drawn, so a cut to another camera is right from its first picture.
  var TURN = 0.18, MARGIN = 0.32, was = { x: 1e9, y: 0, z: 0, dx: 0, dy: 0, dz: 0, w: 0 };
  L.cull = true;   // (tests/walls-facing.js turns it off to compare)
  L.view = function (cam) {
    var e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], fx = -e[8], fy = -e[9], fz = -e[10], V = Math.atan(1 / cam.projectionMatrix.elements[5]), H = Math.atan(1 / cam.projectionMatrix.elements[0]), i, o, d, on = L.cull && !L.whole;
    var g = RP.Hidden ? RP.Hidden.gen : 0; if (on === was.on && was.g === g && was.n === L.seen && H <= was.w + 0.05 && fx * was.dx + fy * was.dy + fz * was.dz > Math.cos(TURN) && Math.hypot(x - was.x, y - was.y, z - was.z) < 12) return;
    was.on = on; was.g = g; was.n = L.seen; was.w = H; was.x = x; was.y = y; was.z = z; was.dx = fx; was.dy = fy; was.dz = fz; H += MARGIN; V += MARGIN; var ch = Math.cos(H), sh = Math.sin(H), cv = Math.cos(V), sv = Math.sin(V);
    for (i = 0; i < L.list.length; i++) {
      o = L.list[i]; if (!o.on || !o.home || !o.ball) continue; var b = o.ball, X = b[0] - x, Y = b[1] - y, Z = b[2] - z, r = b[3] + 12, f = X * fx + Y * fy + Z * fz; d = X * X + Y * Y + Z * Z;
      var out = on && d > r * r && (Math.abs(X * e[0] + Y * e[1] + Z * e[2]) * ch - f * sh > r || Math.abs(X * e[4] + Y * e[5] + Z * e[6]) * cv - f * sv > r || g && RP.Hidden.behind(b[0], b[2], b[5], b[4])); if (out !== o.out) { o.out = out; o.home.turn = true; }
    }
    for (i = 0; i < thins.length; i++) if (thins[i].turn) { thins[i].turn = false; compose(thins[i]); }
  };
  L.seen = 0;   // (goes up when another square's landmarks have come)

  // ------------------------------------------------------------------ the material
  // for a vertex shader that has aS (light.js too): L.NEARS declares, L.HIDE takes a shell's far-only part away while its detail stands there
  function near(i, on) { if (i >= MAXN - 1) return; var w = i >> 5, b = 1 << (i & 31); uNear.value[w] = on ? uNear.value[w] | b : uNear.value[w] & ~b; }
  L.NOBODY = MAXN - 1; L.NEARS = 'uniform uvec4 uNear[' + MAXN / 128 + '];'; L.HIDE = 'if (mod(floor(aS.w * 0.5), 2.0) > 0.5) { uint ni = uint(aS.z + 0.5); if (((uNear[ni >> 7u][(ni >> 5u) & 3u] >> (ni & 31u)) & 1u) == 1u) transformed = vec3(0.0, -50.0, 0.0); }';
  var VH = 'attribute vec4 aS; attribute vec4 aL; flat varying vec4 vS; varying vec4 vL; varying vec3 vNw; varying vec2 vUm; uniform float uFarP; ' + L.NEARS;
  var VP = L.HIDE + '\n vS = aS; vL = vec4(aL.rgb, aL.a * 4.0); vNw = normal; vUm = uv;';
  // (what lies beyond the camera's far plane is drawn all the same, squeezed into the last bit of depth)
  L.SQUEEZE = '{ float dz = gl_Position.w, d0 = uFarP * 0.8; if (dz > d0) { float a = (projectionMatrix[2][2] * -d0 + projectionMatrix[3][2]) / d0; gl_Position.z = dz * (a + (1.0 - a) * (1.0 - d0 / dz) * 0.998); } }';
  var FH = [
    'uniform highp sampler2D tSt; uniform float uNight; uniform float uLitWin; uniform float uWet; flat varying vec4 vS; varying vec4 vL; varying vec3 vNw; varying vec2 vUm;',
    'vec3 fCol, fN, fEmi, fN0; float fRough, fMetal, fSun, fOcc;',
    'float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }',
    'float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }',
    'float cov(float x, float a, float b, float w){ return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y); }',
    'float grid(float x, float p, float t, float w){ float d = abs(fract(x / p + 0.5) - 0.5) * p; return mix(cov(d, -t * 0.5, t * 0.5, w), t / p, smoothstep(p * 0.4, p, w)); }',
    'vec3 scan(vec2 uv, float layer, vec3 inv){ vec3 c = texture(uSA, vec3(uv, layer)).rgb * inv; return mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.45); }'].join('\n');
  var FM = [
    '{',
    '  int si = int(vS.x + 0.5), sx = (si >> 10) * 16, sy = si & 1023, fg = int(vS.w + 0.5); float seed = vS.y;',
    '  vec4 A0 = texelFetch(tSt, ivec2(sx + 0, sy), 0), A1 = texelFetch(tSt, ivec2(sx + 1, sy), 0), A2 = texelFetch(tSt, ivec2(sx + 2, sy), 0), A3 = texelFetch(tSt, ivec2(sx + 3, sy), 0), A4 = texelFetch(tSt, ivec2(sx + 4, sy), 0), A5 = texelFetch(tSt, ivec2(sx + 5, sy), 0), A6 = texelFetch(tSt, ivec2(sx + 6, sy), 0), A7 = texelFetch(tSt, ivec2(sx + 7, sy), 0);',
    '  vec3 cW = texelFetch(tSt, ivec2(sx + 8, sy), 0).rgb, cS = texelFetch(tSt, ivec2(sx + 9, sy), 0).rgb, cM = texelFetch(tSt, ivec2(sx + 10, sy), 0).rgb, cG = texelFetch(tSt, ivec2(sx + 11, sy), 0).rgb;',
    '  float u = vUm.x, y = vUm.y, kind = A1.z;',
    '  vec3 N = normalize(vNw); if (!gl_FrontFacing) N = -N; vec3 Tn = abs(N.y) > 0.995 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(N.z, 0.0, -N.x)), Bn = cross(N, Tn), P = cameraPosition + vFogDir, V = -vFogDir; float dist = length(V); V /= dist; fN0 = N;',
    '  vec2 w = max(vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(y), dFdy(y)))), vec2(1e-4));',
    '  vec3 v = vec3(dot(V, Tn), dot(V, Bn), max(dot(V, N), 0.02)), sn = vec3(dot(uSunDir, Tn), dot(uSunDir, Bn), dot(uSunDir, N)); fSun = 1.0; fOcc = 1.0; fEmi = vec3(0.0); fMetal = A3.w; float sk = sn.z > 0.02 ? 1.0 / sn.z : 0.0;',
    '  vec2 uv = vec2(u, y) * A3.y; uv.x += seed * 0.37; float big = stain(vec2(u, y) * 0.031 + seed, max(w.x, w.y) * 0.031); vec3 tex = scan(uv, A3.x, A6.xyz); if (w.x < 0.06) tex = mix(tex, scan(uv + vec2(0.37, 0.5), A3.x, A6.xyz), smoothstep(0.985, 1.015, big)); tex = mix(vec3(1.0), tex, A5.z); float streak = stain(vec2(u * 0.23 + seed, y * 0.021), max(w.x * 0.23, w.y * 0.021));',
    '  float grime = mix(1.0, (0.76 + 0.24 * big) * (0.82 + 0.18 * streak), A5.z); vec3 wall = cW * tex * grime; fRough = A3.z; vec2 nt = vec2(0.0);',
    '#ifdef RELIEF', '  { vec4 nb = texture(uSB, vec3(uv, A3.x)); nt = (nb.rg * 2.0 - 1.0) * A5.z * 0.9; fRough = mix(A3.z, clamp(A3.z * nb.b * A6.w, 0.05, 1.0), A5.z); }', '#endif',
    '  if (A5.y > 0.0) { bool form = A7.w > 0.5; float vy = form ? y + A5.y * 0.5 : y, row = floor(vy / A5.y), ux = u + (A5.x > 0.0 ? form ? A5.x * 0.5 : fract(row * 0.5) * A5.x : 0.0), j = grid(vy, A5.y, 0.016, w.y); if (A5.x > 0.0) j = max(j, grid(ux, A5.x, 0.016, w.x)); wall *= (1.0 - 0.42 * j) * mix(1.0, 1.0 + (form ? 0.05 : 0.14) * (h21(vec2(A5.x > 0.0 ? floor(ux / A5.x) : 0.0, row) + seed) - 0.5), smoothstep(0.6, 0.15, w.y));',
    '    if (A7.w > 1.5 && w.y < 0.12) { vec2 h = (abs(fract(vec2(ux, vy) / A5.xy) - 0.5) - 0.27) * A5.xy; wall *= 1.0 - 0.6 * (1.0 - smoothstep(0.024, 0.036 + w.y, length(h))) * smoothstep(0.12, 0.03, w.y); } }',
    '  bool open = (fg & 1) == 0 && gl_FrontFacing; float wGlass = 0.0; vec3 cGlass = vec3(0.0), cBl = vec3(0.0), nG = N, gT = vec3(1.0), gLean = vec3(0.0); fN = N;',
    '  if (kind == 6.0) { float a = u * 6.2832, k = smoothstep(0.6, 0.2, w.x); nt.x += cos(a) * 0.55 * k; wall *= 1.0 - 0.28 * (0.5 - 0.5 * sin(a)) * k - 0.14 * (1.0 - k); }',
    '  if (kind == 2.0 && open) { float g = grid(y, A0.y, A0.w, w.y); wall = mix(wall, cS * tex, g); nt.y += (cov(mod(y, A0.y), 0.0, A0.w * 0.5, w.y) - 0.3) * 0.5; if (A0.x > 0.0) wall = mix(wall, cM, grid(u, A0.x, A4.w, w.x)); }',
    '  if (kind == 4.0) { fEmi += cW * A5.w * uNight; wall = cS; }',
    '  if (A7.x > 0.0 && open) { float k = A7.x * A0.y; wall = mix(wall, cS * tex, mix(cov(mod(y + A7.y * 0.5, k), 0.0, A7.y, w.y), A7.y / k, smoothstep(k * 0.3, k, w.y))); }',
    '  if ((kind == 1.0 || kind == 5.0) && open) {',
    '    float bay = A0.x, fh = A0.y, ww = A0.z, wh = A0.w, ws = A1.x, dep = A1.y, nw = A2.w, cw = ww / nw, mw = A4.w; bool strip = A1.w > 0.5;',
    '    float bi = floor(u / bay), x = u - (bi + 0.5) * bay, far = smoothstep(0.30, 0.75, max(w.x / cw, w.y / fh)); vec2 q = vec2(x, y) - v.xy / v.z * dep * (1.0 - far);',
    '    float inX = mix(cov(x, -ww * 0.5, ww * 0.5, w.x), ww / bay, smoothstep(bay * 0.35, bay, w.x));',
    '    float yy = strip ? q.y : y, fl = floor(yy / fh), fy = yy - fl * fh, qy = q.y - fl * fh; float qx = strip ? q.x : x, ci = clamp(floor((qx + ww * 0.5) / cw), 0.0, nw - 1.0), cx = qx + ww * 0.5 - (ci + 0.5) * cw;',
    '    float ow = cw - mw, y0 = ws, y1 = ws + wh; if (kind == 5.0) { float a = ow * 0.5, xn = clamp(cx / a, -1.0, 1.0); y1 -= a * (1.0 - sqrt(max(0.0, 1.0 - xn * xn))); }',
    '    float mu = nw > 1.5 || strip ? mix(1.0 - cov(cx, -ow * 0.5, ow * 0.5, w.x), mw / cw, smoothstep(cw * 0.35, cw, w.x)) : 0.0;',
    '    float inH = mix(cov(fy, y0, y1, w.y), wh / fh, smoothstep(fh * 0.4, fh, w.y));',
    '    float op = strip ? inX : inX * inH * (1.0 - mu), ox = strip ? cx : cx - v.x / v.z * dep * (1.0 - far), oy = strip ? fy : qy;',
    '    if (op > 0.001) {',
    '      vec2 id = vec2(bi * nw + ci, fl); float ph = h21(id + seed * 0.71), pk = h21(id * 1.3 + seed + 4.0);',
    '      float inP = strip ? mix(cov(q.x, -ww * 0.5, ww * 0.5, w.x), 1.0, far) : mix(cov(ox, -ow * 0.5, ow * 0.5, w.x) * cov(oy, y0, y1, w.y), 1.0, far);',
    '      vec3 back = strip ? mix(cS * (0.8 + 0.2 * tex) * grime, cM * grime, mu) : cM; float win = strip ? inH * (1.0 - mu) : 1.0; vec2 g = vec2(ox + ow * 0.5, oy - y0), gs = vec2(ow, max(y1 - y0, 0.05));',
    '      float fr = A2.z, f = max(1.0 - cov(g.x, fr, gs.x - fr, w.x), 1.0 - cov(g.y, fr, gs.y - fr, w.y)); if (A2.x > 1.5) f = max(f, grid(g.x, ow / A2.x, fr * 0.8, w.x)); if (A2.y > 1.5) f = max(f, grid(g.y, wh / A2.y, fr * 0.8, w.y));',
    '      f = mix(f, min(0.5, 2.0 * fr / ow + 2.0 * fr / wh), far); float gl = (1.0 - f) * win * inP;',
    // (an office floor is often one firm's: its lamps go on and off together, or three bays at a time; windows too small to tell apart share the average)
    '      bool home = A4.y >= 0.4 && ow * wh < 6.5; vec2 ro = vec2(floor(id.x / 3.0), fl); float lit = uLitWin * A4.z, wee = smoothstep(0.55, 1.4, max(w.x / cw, w.y / fh)), few = smoothstep(0.30, 0.90, max(w.x / cw, w.y / fh));',   // (few: 1 when a window is smaller than a dot of the picture: then all of them get the average, or a glass tower a mile away looks like salt and pepper)
    '      vec3 ins = vec3(0.012, 0.013, 0.014) * uSkyC * 2.0; float occ = home ? step(pk, lit) : step(h21(vec2(fl * 1.9, seed + 11.0)) < 0.55 ? h21(vec2(fl, seed + 19.0)) : h21(ro * 1.7 + seed + 31.0), lit) * step(pk, 0.95); occ = mix(occ, min(lit, 1.0), wee);',
    // (from far off groups of windows two dots wide go on and off instead, an office's groups along its floors: a skyline glitters, where the average of all is only a grey; each size of group goes over into the next)
    '      if (wee > 0.0 && lit > 0.0 && uNight > 0.0) { float z = log2(max(max(w.x / cw, w.y / fh) * 2.0, 1.0)), z0 = floor(z), g0 = exp2(z0); vec2 wd = vec2(home ? 1.0 : 4.0, 1.0); float a = step(h21(floor(id / (wd * g0)) + seed * 0.37 + z0 * 3.0), lit), b = step(h21(floor(id / (wd * g0 * 2.0)) + seed * 0.37 + z0 * 3.0 + 3.0), lit); occ = mix(occ, mix(min(lit, 1.0), mix(a, b, z - z0), 0.8) * 1.4, wee * uNight); }',
    // (by day the lamps behind a window are lost against what the pane mirrors: photographs of towers in the sun show none. A style with lit 2 or more, a lobby, keeps its light)
    '      if (A4.z < 1.9) occ *= mix(0.14, 1.0, smoothstep(0.03, 0.40, uNight));',
    '#ifdef ROOMS',
    '      if (w.x < 0.14 && far < 0.5) { float rw = max(bay, 3.0); ins = room(vec2(clamp(q.x + rw * 0.5, 0.01, rw - 0.01), clamp(oy, 0.01, fh - 0.01)), vec3(-v.x, -v.y, v.z), vec3(rw, fh, 4.5), bi * 3.1 + fl * 17.0 + seed, home ? step(h21(vec2(bi, fl) * 1.3 + seed + 4.0), lit) : occ); } else',
    '#endif',
    '      ins += mix(vec3(1.0, 0.70, 0.40), vec3(0.85, 0.92, 1.0), step(0.75, h21((home ? id : ro) + 7.7))) * occ * 0.30 * (1.0 + uNight * (1.6 + 0.9 * nightAir()) * smoothstep(0.10, 0.5, max(w.x / cw, w.y / fh)));',
    // blinds and shades (facade.js): people's homes have more of them, white, cream or dark; offices one kind for the whole house, each pane's a little higher or lower than the next, none in the street floor's big panes. Under the window's head they hang in its shade
    '      vec2 of = home ? vec2(ph, pk) : vec2(h21(ro * 1.9 + seed + 41.0), h21(ro * 2.9 + seed + 43.0)); float hg = home ? of.x : clamp(of.x + (ph - 0.5) * 0.34, 0.0, 1.0), many = home ? min(A4.y * 1.3, 0.82) : P.y < 9.0 ? 0.0 : A4.y, drop = mix(of.y < many ? 0.12 + 0.88 * (home ? hg : hg * hg) : 0.0, many * (home ? 0.56 : 0.42), few), thr = max(0.3, 1.0 - 2.2 * A4.x), bl = mix(cov(gs.y - g.y, 0.0, gs.y * drop, w.y), drop, far), cz = h21(id + 2.0);',
    '      vec3 cB = home ? mix(cz < 0.62 ? vec3(0.74, 0.73, 0.69) : cz < 0.86 ? vec3(0.64, 0.58, 0.46) : vec3(0.36, 0.36, 0.35), vec3(0.66, 0.64, 0.59), few) : mix(vec3(0.66, 0.66, 0.63), vec3(0.58, 0.53, 0.44), step(0.5, h11(seed + 23.0))) * mix(0.84 + 0.16 * cz, 0.92, few); cB *= (0.86 + 0.14 * cos(g.y * 95.0) * smoothstep(0.03, 0.01, w.y)) * mix(0.62, 1.0, max(smoothstep(0.0, 0.7, gs.y - g.y), few * 0.7)) * (home ? 1.0 : 0.74); ins = mix(ins, cB * vec3(1.0, 0.75, 0.48) * occ * 0.55, bl); cBl = cB * bl * thr * thr;',
    // (each pane hangs a little askew, and an old front's mirror breaks up; the walls of a tower without blinds, bl 0, are flat to the millimetre)
    '      vec2 pn = max(A2.xy, vec2(1.0)), pane = floor(g / (gs / pn)) + id * 5.0; vec2 tip = (1.0 - few) * (vec2(h21(pane + seed), h21(pane.yx + seed + 9.0)) - 0.5) * mix(0.004, 0.035, smoothstep(0.0, 0.12, A4.y)); gLean = vec3((vec2(h21(pane + seed + 5.0), h21(pane.yx + seed + 14.0)) - 0.5) * 0.034, wee); nG = normalize(N + Tn * (tip.x + (1.0 - few) * 0.008 * sin(g.x * 2.4 + ph * 6.0)) + Bn * (tip.y + (1.0 - few) * 0.008 * sin(g.y * 1.9 + pk * 6.0)));',
    '      vec3 rev = wall * 0.85, inside = mix(rev, mix(back, cM * 0.9, win * f), inP); float sl = 0.0; if (sk > 0.0) { vec2 s = vec2(strip ? q.x : ox, oy) + sn.xy * sk * dep; sl = strip ? cov(s.x, -ww * 0.5, ww * 0.5, w.x + 0.01) : cov(s.x, -ow * 0.5, ow * 0.5, w.x + 0.01) * cov(s.y, y0, y1, w.y + 0.01); } sl = mix(sl, 0.8, far);',
    '      wall = mix(wall, inside, op); fRough = mix(fRough, 0.5, op); fMetal = mix(fMetal, 0.0, op); nt *= 1.0 - op; wGlass = gl * op; cGlass = ins; gT = cG;',
    '      fSun = mix(1.0, mix(0.4, sl, inP), op); fOcc = mix(1.0, mix(0.66, 0.88, inP), op * (1.0 - far)); vec3 rn = strip || abs(ox) > ow * 0.5 ? (q.x < x ? Tn : -Tn) : vec3(0.0, oy < y0 ? 1.0 : -1.0, 0.0); fN = normalize(mix(N, mix(rn, N, inP), op * (1.0 - far)));',
    '    }',
    '  }',
    '  if (kind == 7.0) { float hg; wall = roofTop(floor(vL.rgb * 255.0 + 0.5) / 255.0, int(vL.a * 63.75 + 0.5), P.xz, true, fRough, hg); wall *= mix(1.0, 0.68, uWet); fRough = mix(fRough, 0.30, uWet * 0.6); nt = vec2(0.0); }',   // (a flat roof, like the City's: ground.js)
    '  fN = normalize(fN + (Tn * nt.x + Bn * nt.y)); fCol = wall * (1.0 - wGlass);',
    '  if (kind != 7.0) fEmi += fCol * vL.rgb * vL.a * uNight * 0.5;',
    '  if (wGlass > 0.002) { float c = 1.0 - clamp(dot(V, nG), 0.0, 1.0); c *= c; float Fr = A4.x + (1.0 - A4.x) * c * c; fCol += wGlass * (1.0 - Fr) * cBl * mix(vec3(1.0), gT, 0.5); vec3 m = paneMirror(cityMirror(P, reflect(-V, nG), 0.0), c * c); fEmi += wGlass * (Fr * m * gT + (1.0 - Fr) * cGlass * mix(vec3(1.0), gT, 0.5));',
    // the low sun in single panes (facade.js)
    '    if (uSunDir.y > 0.0 && uSunDir.y < 0.36) { vec3 r2 = reflect(-V, normalize(N + Tn * gLean.x + Bn * gLean.y)); float s1 = smoothstep(5.0e-4, 1.2e-4, 1.0 - dot(r2, uSunDir)), s2 = 0.12 * exp((dot(reflect(-V, N), uSunDir) - 1.0) * 900.0), s = mix(s1, s2, gLean.z) * smoothstep(0.36, 0.20, uSunDir.y);',
    '      if (s > 0.002) fEmi += wGlass * (Fr + 0.08) * uSunC * s * 70.0 * citySun(P, N); } }',
    '  diffuseColor.rgb = fCol;',
    '}'].join('\n');
  function material() {
    var low = R.qname === 'low', high = R.qname === 'high', m = L.mat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    m.defines = { STANDARD: '', MIRROR_N: high ? 7 : low ? 0 : 5, MIRROR_K: high ? '1.75' : '2.1', SUN_PART: 'fSun', CITY_N: 'fN0' }; if (!low) { m.defines.RELIEF = 1; m.defines.ROOMS = 1; }
    m.customProgramCacheKey = function () { return 'gb-landmark'; };
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, RP.Facade.U, RP.Sky.U, { uSA: RP.Scans.uSA, uSB: RP.Scans.uSB, tSt: tS, uNear: uNear, uFarP: uFar });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VH).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VP).replace('#include <project_vertex>', '#include <project_vertex>\n' + L.SQUEEZE);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + RP.Scans.glsl() + RP.Sky.GLSL + '\n' + RP.CityLight.MIRROR + '\n' + FH + '\n' + RP.Ground.ROOF + '\n' + RP.Facade.ROOM)
        .replace('#include <map_fragment>', FM).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMetal;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = gl_FrontFacing ? 1.0 : -1.0; vec3 normal = normalize((viewMatrix * vec4(fN, 0.0)).xyz); vec3 nonPerturbedNormal = normal;').replace('#include <normal_fragment_maps>', '')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += fEmi;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= fOcc; reflectedLight.indirectSpecular *= fOcc;');
    };
  }

  // ------------------------------------------------------------------ all of them
  L.add = function (id, o) { if (L.by[id]) console.warn('landmark ' + id + ' twice'); o.id = id; o.file = here(); o.near = o.near || 260; L.list.push(o); L.by[id] = o; return o; };
  // (of a shell the corners and the triangles stay, the corners on the card only, RP.numbers: tops.js, night.js and compose() read them; and of a detail with o.opens: js/rooms.js opens its front for a room)
  function mesh(k, cast, keep, made) { var m = new T.Mesh(made || k.geometry(cast && !keep ? null : ['position', 'index']), L.mat); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = !!cast; L.root.add(m); return m; }
  L.uFar = uFar;
  // a number for the shader's list of who is seen from near; only those with parts for the distance (k.far) need one, taken when the first is drawn; local ones give it back
  var free = []; for (var fi = 0; fi < MAXN - 1; fi++) free.push(MAXN - 2 - fi);
  function number(o, k) { if (o.detail && o.i === MAXN - 1) { if (free.length) o.i = k.i = free.pop(); else if (!L.full) { L.full = true; console.error('landmarks: no numbers left, ' + o.id); } } }
  function shell(k, o, j) {
    var n = k.X.length; o.i = k.i = MAXN - 1; k.take = function () { number(o, k); }; k.lm = o; k.own = scope(o.file); k.solids = o.boxes = []; k.green = o.green = []; k.flood = null; k.at(); k.far(false); k.seed = 7 + j * 13; k.ones = []; k.inOne = 0;
    try { o.shell(k); } catch (e) { console.error('landmark ' + o.id, e); } order(k, o, n); k.ones = k.take = k.green = null; if (!o.green.length) o.green = null; o.tris = (k.X.length - n) / 3; o.on = true; if (!(o.hot >= 0)) { o.hot = 2; ring[2].push(o); }
  }
  // what is solid, by squares of 128 m
  function cells(list) {
    var Q = {}, l = []; list.forEach(function (o) { (o.boxes || []).forEach(function (b) { var x = Math.floor(b.x / 128), z = Math.floor(b.z / 128), q = x + '_' + z; if (!Q[q]) l.push(Q[q] = { x: x * 128 + 64, z: z * 128 + 64, b: [], in: null }); Q[q].b.push(b); }); }); return l;
  }
  function drop(m) { var h = m.userData.thin; if (h) { thins.splice(thins.indexOf(h), 1); h.near.dispose(); h.list.forEach(function (o) { if (o.home === h) o.home = null; }); }   // (what still points at it keeps all its lists in memory)
    L.root.remove(m); m.geometry.dispose(); }
  function away(o) { if (o.mesh) drop(o.mesh); o.mesh = null; if (o.leafy) { RP.Pool.drop('hedges ' + o.id); o.leafy = false; } if (o.near_in) RP.W.drop(o.near_in); o.near_in = null; o.bare = false; }   // a detail, and what was solid in it
  // What one part has made by hand no other part's list makes again (o.rows: the list a group is made from, one line for each of its cuts and details); between two lists the first wins
  function once() {
    var H = {}, W = {}, out = function (r) { return r[3] && r[3].length > 5 && typeof r[3][0] === 'number' ? r[3] : null; }, q = function (x, z) { return Math.floor(x / 8) + ',' + Math.floor(z / 8); };
    function put(M, c) { var k = q(c[0], c[1]); (M[k] = M[k] || []).push(c); }
    // (one list may split a building of the City's into several houses, so inside a list only the same outline counts as the same house)
    function met(M, c, r, kind, P) { for (var a = -8; a <= 8; a += 8) for (var b = -8; b <= 8; b += 8) { var l = M[q(c[0] + a, c[1] + b)] || [], i; for (i = 0; i < l.length; i++) if (Math.hypot(l[i][0] - c[0], l[i][1] - c[1]) <= (r || l[i][2] || 2) && (!kind || l[i][3] !== kind || P && l[i][4] && Math.hypot(l[i][4][0] - P[0], l[i][4][1] - P[1]) < 0.6)) return true; } return false; }
    L.list.forEach(function (o) { if (!o.rows) (o.cut || []).forEach(function (c) { if ((c[2] || 2) <= 5) put(H, c); }); }); L.spared = [];
    // and none builds over a room you can go into: a room opens the City's own wall (js/rooms.js), or that of the landmark it names (def.landmark)
    var RO = (RP.Rooms && RP.Rooms.list || []).filter(function (r) { return r.def.at && !r.def.landmark && !r.noWall; }).map(function (r) { var a = r.def.at; return [a.x + Math.sin(a.yaw) * 1.5, a.z + Math.cos(a.yaw) * 1.5]; });
    function room(P) { return P && RO.some(function (p) { for (var i = 0, j = P.length - 2, y = false; i < P.length; j = i, i += 2) if ((P[i + 1] > p[1]) !== (P[j + 1] > p[1]) && p[0] < (P[j] - P[i]) * (p[1] - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) y = !y; return y; }); }
    // (a house and its wings, r.wing, are one house of the City's: a room in one of them has them all left out, or the room would stand without its walls)
    var full = new Set(); L.list.forEach(function (o) { (o.rows || []).forEach(function (r) { if (room(out(r))) full.add(r.wing || r); }); });
    L.list.forEach(function (o) {
      if (!o.rows) return; var kind = o.id.replace(/\d+$/, '');
      for (var i = o.rows.length - 1; i >= 0; i--) if (met(H, o.cut[i]) || full.has(o.rows[i].wing || o.rows[i]) || met(W, o.cut[i], 0.8, kind, out(o.rows[i]))) { L.spared.push(o.id + ' ' + o.rows[i][0]); o.rows.splice(i, 1); o.cut.splice(i, 1); o.detail.splice(i, 1); }
      o.cut.forEach(function (c, i) { put(W, [c[0], c[1], 1, kind, out(o.rows[i])]); });
    });
    L.list = L.list.filter(function (o) { var pl = !o.outline && !o.rows && L.D && L.D[o.id]; if (room(o.outline || pl && pl.l && pl.l[0][2])) { L.spared.push(o.id); return false; } return !o.rows || o.rows.length; });   // (o.outline: of a house that isn't in a list, [x, z, ...], so that it can be left out for a room; one drawn from L.plans has its ground floor there)
    // a group is as far off as its middle, not as its first house: else the last ones of a long row never got their close work (never into another tile: what is local goes with its own)
    L.list.forEach(function (o) { if (!o.rows) return; var X = o.cut.map(function (c) { return c[0]; }), Z = o.cut.map(function (c) { return c[1]; }), x = (Math.min.apply(0, X) + Math.max.apply(0, X)) / 2, z = (Math.min.apply(0, Z) + Math.max.apply(0, Z)) / 2; if (Math.floor(x / 256) === Math.floor(o.x / 256) && Math.floor(z / 256) === Math.floor(o.z / 256)) { o.x = x; o.z = z; } });
  }
  // low ones that no street further off than the city's squares reach shows (measured with L.weigh: under 70 m and nowhere near the water, or shut in by towers): local, whatever their file says
  var HID = 'fortysecondN west42 hudsonLantern supremeCourt redSteps centre240 portAuthority policePlaza garden holyRedeemer recruiting haarenHall canal54 holyCross broadway1 stGeorgeUkr wall55 gallo library knickerbocker winterGardenTheatre cable malachys avenueB143 vbig132 forward vbig87 norfolk105 mercer181 washingtonArch rivington107 columbus2 broadway1530 duffyWest sardines green388w pennLot east48 astor51 passage41 shubertAlley hotelsEighth hotels46 radiator cake77 cake99 worldwideHomes'.split(' ');
  L.init = function () {
    once(); table(); material(); pieces(); L.root = new T.Group(); L.root.name = 'landmarks'; L.root.matrixAutoUpdate = false; R.scene.add(L.root);
    var only = /[?&]lm=([^&]+)/.exec(location.search); only = only && only[1].split(','); (L.before || []).forEach(function (f) { try { f(); } catch (e) { console.error('landmarks', e); } });
    // one mesh for each part of town and each bridge, so what is behind you costs nothing (o.group, o.seen: metres from which it is left out)
    // (screens.js wants to know every screen and shop window before the first picture, and they are named while a shell is built: so each of these is built once now and thrown away)
    L.list.forEach(function (o) { if (HID.indexOf(o.id) < 0 || o.group || o.seen || only && only.indexOf(o.id) < 0) return; o.local = o.named = true; var k = new Kit(o, 0); try { k.at(); o.shell(k); } catch (e) { console.error('landmark ' + o.id, e); } k.free(); });
    var G = {}, C = RP.City; L.shells = []; L.tris = 0; L.squares = {};
    L.list.forEach(function (o, j) {
      o.j = j; if (only && only.indexOf(o.id) < 0) { o.off = true; return; } (o.cut || []).forEach(function (c, n) { var id = 'lm-' + o.id + n; C.cut(id, c[0], c[1], c[2] || 2, c[3]); if (o.local) C.cuts[id].local = true; });
      if (o.local) { var q = C.key(o.x, o.z); (L.squares[q] = L.squares[q] || { k: q, x: o.x, z: o.z, list: [], state: 0, mesh: null, cells: [] }).list.push(o); return; }
      var key = o.group || Math.floor(o.x / 2600 + 0.5) + '_' + Math.floor(o.z / 2000), g = G[key] || (G[key] = { seen: 0, list: [] }); g.seen = Math.max(g.seen, o.seen || 1e9); g.list.push(o);
    });
    // (one after the other: the lists of numbers a mesh is made from take six times its own room, 120 MB for all of them together, so each goes as soon as its mesh stands)
    Object.keys(G).forEach(function (key) { var g = G[key], k = new Kit(null, 0), m; g.list.forEach(function (o) { shell(k, o, o.j); }); if (!k.n) return; m = mesh(k); thin(m, g.list); m.name = 'landmarks ' + key; m.userData.seen = g.seen; L.shells.push(m); L.tris += k.X.length / 3; k.free(); }); L.shell = L.shells[0]; G = null;
    L.cells = cells(L.list.filter(function (o) { return o.on; }));
    C.on('tile', function (t) { var q = L.squares[t.k]; if (q && !q.state) q.state = 1; }); C.on('drop', function (t) { var q = L.squares[t.k]; if (q) leave(q); });
    for (var key in C.tiles) if (L.squares[key]) L.squares[key].state = 1;
  };
  // the local ones of a square: state 0 not here, 1 wanted, 2 there
  var job = null, now = 0, at = { x: 1e9, z: 1e9 };
  function close(o) { return R.qname === 'low' ? o.near * 0.6 : o.near; }   // metres from which its close work is there (on Low nearer: fewer to build and to draw)
  function leave(q) {
    if (job && (job.q === q || q.list.indexOf(job.o) >= 0)) { job.k.free(); job = null; }
    q.list.forEach(function (o) { away(o); if (o.i != null && o.i < MAXN - 1) { near(o.i, false); free.push(o.i); } o.i = null; o.on = false; o.boxes = o.hit = o.green = o.cityRoofs = o.tops = o.low = null; });
    if (q.mesh) { drop(q.mesh); q.mesh = null; } q.cells.forEach(function (c) { if (c.in) RP.W.drop(c.in); L.cells.splice(L.cells.indexOf(c), 1); }); q.cells = []; q.state = 0;
  }
  // true while a landmark near here is still to come; all: or the close pieces of one that is near enough for them
  L.busy = function (x, z, d, all) {
    if (all && (job || L.list.some(function (o) { return o.on && o.detail && !o.mesh && !o.bare && Math.hypot(o.x - x, o.z - z, Math.max(0, (RP.G.focus && RP.G.focus.y || 0) - (o.high || 60))) < Math.min(close(o), all); }))) return true;
    for (var k in L.squares) { var q = L.squares[k]; if (q.state === 1 && Math.hypot(q.x - x, q.z - z) < (d || 300)) return true; } return false; };
  function work() {   // one step of the job in hand
    var o = job.o, k = job.k, q = job.q;
    if (q) {
      if (job.n < q.list.length) { o = q.list[job.n++]; shell(k, o, o.j); return; }
      if (k.n) { if (!job.steps) job.steps = k.made(['position', 'index']); var made = job.steps.next(); if (!made.done) return; q.mesh = mesh(k, false, false, made.value); thin(q.mesh, q.list); q.mesh.name = 'landmarks at ' + q.k; } q.cells = cells(q.list); L.cells = L.cells.concat(q.cells); q.state = 2; k.free(); job = null; return;
    }
    if (job.n < job.F.length) { try { k.at(); k.flood = null; job.F[job.n].call(o, k); } catch (e) { console.error('landmark ' + o.id, e); } job.n++; return; }
    if (k.solids.length && RP.W && RP.W.boxes) o.near_in = k.solids.map(function (b) { return RP.W.addBox(b); }); if (k.n) o.mesh = mesh(k, true, o.opens); else o.bare = true;   /* (nothing to see of it, only solid: until its square goes) */ near(o.i, true); o.dtris = k.X.length / 3; plant(o, k.green.concat(o.green || [])); k.free(); job = null;
  }
  // the landmarks whose own middle lies within r of a place (for whoever asks often: there are thousands)
  var grid = null, nGrid = -1;
  L.housesBy = function (x, z, r) {
    var A = [], i, j, k, q; if (nGrid !== L.list.length) { nGrid = L.list.length; grid = {}; L.list.forEach(function (o) { k = Math.floor(o.x / 128) + '_' + Math.floor(o.z / 128); (grid[k] = grid[k] || []).push(o); }); }
    for (i = Math.floor((x - r) / 128); i <= Math.floor((x + r) / 128); i++) for (j = Math.floor((z - r) / 128); j <= Math.floor((z + r) / 128); j++) if (q = grid[i + '_' + j]) for (k = 0; k < q.length; k++) if (Math.hypot(q[k].x - x, q[k].z - z) < r) A.push(q[k]);
    return A;
  };
  var turn = 0, seen = -1;
  // how near a house that stands is (o.hot): 2 next to you, 1 near enough to matter, 0 all others. Each kind has its list, so nobody goes through the thousands that aren't there
  var ring = [[], [], []]; function rate(o) { var c = !o.on ? -1 : o.d < 200 ? 2 : o.d < Math.max(560, o.near + 170) ? 1 : 0, l = ring[o.hot], i; if (c === o.hot) return; if (l && (i = l.indexOf(o)) >= 0) { l[i] = l[l.length - 1]; l.pop(); } o.hot = c; if (c >= 0) ring[c].push(o); }
  function build() { var t0 = performance.now(); do work(); while (job && (L.now || performance.now() - t0 < 1.5)); }
  L.frame = function () {
    var f = RP.G.focus; if (!f) return; uFar.value = R.camera.far; var i, o, d, best = null, sq = null, sd = 1e9; var twice = L.twice = R.qname === 'low' ? 90 : 230;   // (metres within which a landmark is drawn twice, light.js: on Low the few pixels it saves farther off don't pay for its triangles)
    function look(o) {
      var dx = o.x - f.x, dy = Math.max(0, (f.y || 0) - (o.high || 60)), dz = o.z - f.z, d = o.d = Math.sqrt(dx * dx + dy * dy + dz * dz), e, lv, cl;
      if (o.home) { e = Math.max(0, d - o.rad); lv = o.lv; while (lv < STEP.length && e * dot > STEP[lv]) lv++; while (lv && e * dot < STEP[lv - 1] * 0.8) lv--; cl = e < (o.close ? twice + 50 : twice); if (lv !== o.lv || cl !== o.close) { if (cl !== o.close || o.many[lv] !== o.many[o.lv]) o.home.dirty = true; o.lv = lv; o.close = cl; } }
      e = close(o); if (o.mesh && d > e + 70) { away(o); near(o.i, false); }
      if (d < e && !o.mesh && !o.bare && o.detail && (!best || d < best.d)) best = o;
    }
    turn = turn + 1 & 15; var c = R.camera, dot = 1.3 * 2 * Math.tan(c.fov * Math.PI / 360) / Math.max(300, R.renderer.domElement.height), e, far = Math.hypot(f.x - at.x, f.z - at.z) > 60; at.x = f.x; at.z = f.z;   // (dot: how big a piece must be at one metre to be more than a dot of the screen)
    var skip = far || L.now ? 1 : 8, from = skip > 1 ? turn & 7 : 0;   // (what can wait goes one in eight a frame, all of it after a jump)
    for (i = from; i < L.shells.length; i += skip) { o = L.shells[i]; if (o.userData.seen < 1e8) { d = o.geometry.boundingSphere; o.visible = Math.hypot(d.center.x - f.x, d.center.z - f.z) - d.radius < o.userData.seen; } }
    // solid things: in within 170 m, out beyond 260
    if (RP.W && RP.W.boxes) for (i = from; i < L.cells.length; i += skip) { o = L.cells[i]; d = Math.hypot(Math.max(0, Math.abs(o.x - f.x) - 64), Math.max(0, Math.abs(o.z - f.z) - 64)); if (d < 170 && !o.in) o.in = o.b.map(function (b) { return RP.W.addBox(Object.assign({}, b)); }); else if (d > 260 && o.in) { RP.W.drop(o.in); o.in = null; } }
    if (!job || L.now) for (i in L.squares) { o = L.squares[i]; if (o.state === 1) { d = Math.hypot(o.x - f.x, o.z - f.z); if (d < sd) { sd = d; sq = o; } } }
    // thousands of houses: those next to you are looked at every frame, those near enough to matter one frame in four, all the others one in sixteen (all at once after a jump)
    var all = far || L.now || L.list.length !== seen; if (all) { ring = [[], [], []]; seen = L.list.length; for (i = 0; i < seen; i++) { o = L.list[i]; o.hot = -1; if (o.on) { look(o); rate(o); } } }
    // (from the end: one that leaves a list has its place taken by one looked at already)
    if (!all) for (var c2 = 2; c2 >= 0; c2--) for (var each = [16, 4, 1][c2], l = ring[c2], i = l.length - 1 - (turn & each - 1); i >= 0; i -= each) if (o = l[i]) { if (o.on) look(o); rate(o); }
    for (i = 0, e = far || L.now ? 99 : 2; i < thins.length && e; i++) if (thins[i].dirty) { compose(thins[i]); e--; }
    if (!job && sq && (!best || sd < 400)) job = { q: sq, k: new Kit(null, 0), n: 0 };   // (what you stand before comes before whole squares far away)
    if (!job && best) { job = { o: best, k: new Kit(best, best.i), n: 0, F: [].concat(best.detail) }; job.k.seed = 7 + best.j * 13; job.k.green = []; }
    if (job) { RP.sys.bit('houses', build, 1); if (!job && L.now && ++now < 40) L.frame(); else now = 0; } else now = 0;   // (L.now: all of them at once, for pictures and behind the dark picture)
  };
  // builds one by itself and throws it away: { shell, detail: triangles, top: metres, box: [x0, z0, x1, z1] of the shell, ms: the slowest piece, error, green: its hedges }; tests/landmarks-each.js asks it of all
  L.weigh = function (o) {
    var r = { id: o.id, local: !!o.local, shell: 0, detail: 0, ms: 0, error: null, green: [] }, k; [[o.shell], [].concat(o.detail || [])].forEach(function (F, n) {
      k = new Kit(o, 0); k.green = r.green; F.forEach(function (fn) { var t = performance.now(); try { k.at(); k.flood = null; fn.call(o, k); } catch (e) { r.error = r.error || String(e && e.stack || e).slice(0, 300); } r.ms = Math.max(r.ms, performance.now() - t); }); r[n ? 'detail' : 'shell'] = k.X.length / 3; if (n) r.solids = k.solids; else { r.top = 0; r.box = [1e9, 1e9, -1e9, -1e9]; for (var j = 0; j < k.n * 3; j += 3) { r.top = Math.max(r.top, k.P[j + 1]); r.box = [Math.min(r.box[0], k.P[j]), Math.min(r.box[1], k.P[j + 2]), Math.max(r.box[2], k.P[j]), Math.max(r.box[3], k.P[j + 2])]; } }
      for (var i = 0; i < k.n * 3; i++) if (!isFinite(k.P[i])) { r.error = r.error || 'a corner that is not a number'; break; }
    }); return r;
  };
  RP.sys.add('landmarks', { order: 12, init: L.init, frame: L.frame });
})();
