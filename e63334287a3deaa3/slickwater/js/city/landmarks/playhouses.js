/*
 * The fronts of Broadway's theatres, one by one, made after openly licensed photographs (credits/timessquare.md). timessquare.js makes what they all have (theatre(): the row of brass doors, posters, the
 * marquee with its bulbs, the name on edge over the street, the stage door, the roofs); what stands over the street floor comes from here, by the name on our sign:
 *   FRONTS[name] = { base: style of the street floor, round: a round corner at that end (-1 left, 1 right) and its radius, draw(k, h) }
 * draw is called twice: h.fine false for the bodies, true for the close work (rails, brackets). Measures are the front's own: u to the right as you face it (0 in its middle), d toward you, metres;
 * h: W width, H height, a and b the ends of its flat part, F the plane of the wall, y0 the top of the street floor. h.sg(line, y0, y1, o) hangs a screen (only while h.fine is false).
 * Heights and widths are the City's; how high a balcony or a window sits is measured by eye.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, H = L.ts, PI = Math.PI, FR = H.fronts = {};
  function P(n, tex, wall, o) { S('tf' + n, Object.assign({ kind: 0, tex: tex, wall: wall, jw: 0, jh: 0, grit: 0.5 }, o)); }
  P('Stone', 'stone', '#9b8f7c', { jw: 1.2, jh: 0.5 }); P('StoneP', 'stone', '#a39783'); P('Shade', 'stucco', '#6b6156', { rough: 0.9 }); P('Brick', 'brickbuff', '#8b7c70'); P('Dark', 'brickbuff', '#695a4e'); P('Tan', 'brickbuff', '#94836e'); P('Gold', 'brickbuff', '#9c8262'); P('Umber', 'brickbuff', '#746353');
  P('White', 'stone', '#aba79c', { jw: 1.3, jh: 0.5 }); P('WhiteP', 'stone', '#b0aca1'); P('Lime', 'stone', '#958d7e', { jw: 1.6, jh: 0.65 }); P('LimeP', 'stone', '#9c9485'); P('Plaster', 'stucco', '#aa9a86', { grit: 0.35 }); P('Black', 'stone', '#26272a', { jw: 1.3, jh: 0.55, rough: 0.4 }); P('BlackP', 'stucco', '#222326', { rough: 0.45 });
  P('Red', 'brick', '#7a4a3c'); P('Paint', 'stucco', '#ddd8cc', { grit: 0.2 }); P('Bronze', 'stucco', '#3f5a4d', { rough: 0.55, metal: 0.3 }); P('Iron', 'stucco', '#232527', { rough: 0.6 }); P('Tile', 'stucco', '#4f6b5a', { jw: 0.35, jh: 0, rough: 0.6 }); P('TileR', 'stucco', '#80523e', { jw: 0.35, jh: 0 }); P('Slate', 'stucco', '#545b61', { jw: 0.6, jh: 0.35, rough: 0.6 }); P('Navy', 'stucco', '#1b2c5c', { rough: 0.9 }); P('Orange', 'stucco', '#c4551f', { rough: 0.9 });
  S('tfSash', { kind: 1, bay: 0.95, fh: 1.75, w: 0.86, h: 1.66, sill: 0.05, n: 1, dep: 0.05, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#cfcabd', mu: '#cfcabd', bl: 0.4, e: 0, lit: 1.6 }); S('tfLead', { kind: 1, bay: 0.85, fh: 1.5, w: 0.8, h: 1.45, sill: 0.03, n: 1, dep: 0.04, px: 2, py: 3, fr: 0.04, tex: 'stucco', wall: '#2c2822', mu: '#37322a', bl: 0, e: 0, lit: 2.6, gl: '#ffdca0' });

  function bx(k) { return function (u, d, w, dd, y0, y1, s, o) { k.box(u, d, w, dd, y0, y1, s, o || { plain: true, under: true, top: s }); }; }
  // a flat field of wall from u0 to u1 with openings [[outline]...] in measures of the front
  function field(k, h, u0, u1, y0, y1, holes, s, fill, deep, d) { k.face(u0, d == null ? h.F : d, u1, d == null ? h.F : d, 0, [0, y0, u1 - u0, y0, u1 - u0, y1, 0, y1], holes.map(function (o) { return o.map(function (v, i) { return i & 1 ? v : v - u0; }); }), s, { deep: deep || 0.35, fill: fill || 'tfLead', rim: false }); }
  function hole(u, y, w, t) { return [u - w / 2, y, u + w / 2, y, u + w / 2, y + t, u - w / 2, y + t]; }
  function arch(k, u, y, w, t, n) { return k.arch(u, y, w, t, n || 8); }
  // a ring of stones over an arch: its foot at y, w wide, t thick
  function hood(k, u, y, w, t, d, s, n) { n = n || 9; var r = w / 2, i, p = function (a, q) { return [u - Math.cos(a) * q, y + Math.sin(a) * q, d]; }; for (i = 0; i < n; i++) { var a = PI * i / n, b = PI * (i + 1) / n; k.quad(p(a, r), p(b, r), p(b, r + t), p(a, r + t), s, { plain: true, n: [0, 0, 1] }); } }
  // brackets under a ledge
  function teeth(k, u0, u1, d, y0, y1, s, step, dd) { var n = Math.round((u1 - u0) / step), i, b = bx(k); for (i = 0; i <= n; i++) b(u0 + (u1 - u0) * i / n, d, 0.22, dd || 0.4, y0, y1, s); }
  function ledge(k, u0, u1, F, y, s, o, t) { var b = bx(k), m = (u0 + u1) / 2, w = u1 - u0; o = o || 0.7; t = t || 0.5; b(m, F + o * 0.25, w, o * 0.5 + 0.2, y - t, y - t * 0.45, s); b(m, F + o * 0.5, w + 0.1, o + 0.2, y - t * 0.45, y, s); }
  // iron: a floor on brackets, a rail; roof: height of its little roof of tiles, on thin posts
  function balcony(k, h, u0, u1, y, o, roof, tile) {
    var b = bx(k), F = h.F, w = u1 - u0, m = (u0 + u1) / 2, n, i; if (!h.fine) { b(m, F + o / 2, w, o, y - 0.12, y, 'tfIron'); if (roof) { k.quad([u0 - 0.2, y + roof, F + o + 0.35], [u1 + 0.2, y + roof, F + o + 0.35], [u1 + 0.2, y + roof + 0.75, F], [u0 - 0.2, y + roof + 0.75, F], tile || 'tfTile', { plain: true }); k.quad([u0 - 0.2, y + roof, F], [u1 + 0.2, y + roof, F], [u1 + 0.2, y + roof, F + o + 0.35], [u0 - 0.2, y + roof, F + o + 0.35], 'tfWood', { plain: true, n: [0, -1, 0] }); } return; }
    [0.12, 0.98].forEach(function (r) { b(m, F + o - 0.04, w, 0.05, y + r, y + r + 0.05, 'tfIron'); [u0, u1].forEach(function (u) { b(u, F + o / 2, 0.05, o, y + r, y + r + 0.05, 'tfIron'); }); }); n = Math.round(w / 0.3); for (i = 0; i <= n; i++) k.box(u0 + w * i / n, F + o - 0.04, 0.03, 0.03, y, y + 1, 'tfIron', { plain: true });
    n = Math.max(2, Math.round(w / 2.6)); for (i = 0; i <= n; i++) { var u = u0 + w * i / n; if (roof) b(u, F + o - 0.04, 0.09, 0.09, y, y + roof, 'tfIron'); H.strut(k, [u, y - 0.9, F], [u, y - 0.1, F + o - 0.1], 0.05, 'tfIron'); }
  }
  // stairs of iron going up along the wall, one landing over the other
  function escape(k, h, u0, u1, Y) {
    Y.forEach(function (y, i) { balcony(k, h, u0, u1, y, 1.15); if (h.fine && i + 1 < Y.length) { var s = i % 2 ? -1 : 1, m = (u0 + u1) / 2, w = (u1 - u0) * 0.36; [0.4, 0.95].forEach(function (d) { H.strut(k, [m - s * w, y, h.F + d], [m + s * w, Y[i + 1], h.F + d], 0.05, 'tfIron'); }); } });
  }
  // the round corner of a front at one end: r its radius; the street door in it with a little gable, a band, what the wall is made of
  function turret(k, h, s, r, o) {
    var c = s > 0 ? h.b : h.a, e = h.F - r, q = s > 0 ? { a0: 0, a1: PI / 2 } : { a0: -PI / 2, a1: 0 }, n = 9, b = bx(k), H1 = o.top, A = s * PI / 4, wall = function (y0, y1, st, dr) { k.lathe(c, e, [[r + (dr || 0), y0], [r + (dr || 0), y1]], n, st, q); }, ring = function (y0, y1, dr, st) { k.lathe(c, e, [[r, y0], [r + dr, y0 + (y1 - y0) * 0.4], [r + dr, y1], [r - 0.3, y1]], n, st, q); };
    if (!h.fine) { wall(0, 1, o.foot, 0.06); wall(1, h.y0, o.stone || o.wall); wall(h.y0, H1, o.wall); (o.rings || []).forEach(function (g) { ring(g[0], g[1], g[2], o.trim); }); }
    // where the wall looks half to the street and half to the alley
    var sn = Math.sin(A), cs = Math.cos(A), pt = function (u, d) { return [c + sn * (r + d) + cs * u, e + cs * (r + d) - sn * u]; }, v = function (u, y, d) { var p = pt(u, d); return [p[0], y, p[1]]; }, slab = function (u, w, d, dd, y0, y1, st) { var p = pt(u, d); k.box(p[0], p[1], w, dd, y0, y1, st, { plain: true, under: true, top: st, yaw: A }); };
    if (h.fine) return;
    slab(0, 2.5, -0.1, 0.5, 0, 3.7, o.trim); k.quad(v(-0.85, 0.05, 0.17), v(0.85, 0.05, 0.17), v(0.85, 2.6, 0.17), v(-0.85, 2.6, 0.17), 'thDoor'); k.quad(v(-0.85, 2.7, 0.17), v(0.85, 2.7, 0.17), v(0.85, 3.35, 0.17), v(-0.85, 3.35, 0.17), 'tfBlackP', { plain: true });
    slab(0, 3.1, 0, 0.8, 3.7, 3.95, o.trim); k.poly([v(-1.5, 3.95, 0.35), v(1.5, 3.95, 0.35), v(0, 4.95, 0.35)], o.trim); k.poly([v(1.5, 3.95, 0.34), v(1.5, 3.95, -0.6), v(0, 4.95, -0.6), v(0, 4.95, 0.34)], o.trim); k.poly([v(-1.5, 3.95, -0.6), v(-1.5, 3.95, 0.34), v(0, 4.95, 0.34), v(0, 4.95, -0.6)], o.trim);
    if (o.window) { slab(0, 1.7, -0.12, 0.4, o.window - 0.2, o.window + 2.1, o.trim); k.quad(v(-0.6, o.window, 0.1), v(0.6, o.window, 0.1), v(0.6, o.window + 1.8, 0.1), v(-0.6, o.window + 1.8, 0.1), 'tfLead'); }
    if (o.shield) { var R = [], T = []; for (var i = 0; i < 12; i++) { var t = PI * i / 6; R.push(v(Math.cos(t) * 0.95, o.shield + Math.sin(t) * 1.25, 0.3)); T.push(v(Math.cos(t) * 0.55, o.shield + Math.sin(t) * 0.8, 0.36)); } k.poly(R, o.trim); k.poly(T, o.oval || o.trim); slab(0, 1.5, 0.08, 0.35, o.shield + 1.15, o.shield + 1.5, o.trim); slab(0, 0.7, 0.05, 0.3, o.shield + 1.5, o.shield + 1.8, o.trim); slab(0, 0.9, 0.05, 0.3, o.shield - 1.6, o.shield - 1.2, o.trim); [-1, 1].forEach(function (g) { for (var i = 0; i < 4; i++) slab(g * (1 + i * 0.12), 0.34 - i * 0.05, 0.02, 0.2, o.shield + 0.75 - i * 0.42, o.shield + 1.1 - i * 0.42, o.trim); }); }
    if (o.awning) { var z = 2.4; k.quad(v(-1.5, 2.75, z), v(1.5, 2.75, z), v(1.1, 3.5, 0.2), v(-1.1, 3.5, 0.2), o.awning, { plain: true }); k.quad(v(-1.5, 2.4, z), v(1.5, 2.4, z), v(1.5, 2.75, z), v(-1.5, 2.75, z), o.awning, { plain: true }); [-1.4, 1.4].forEach(function (u) { slab(u, 0.07, z - 0.05, 0.07, 0, 2.7, 'thBrass'); }); [1, -1].forEach(function (g) { var T3 = [v(g * 1.5, 2.75, z), v(g * 1.5, 2.4, z), v(g * 1.1, 2.75, 0.2), v(g * 1.1, 3.5, 0.2)]; k.poly(T3, o.awning); k.poly(T3.slice().reverse(), o.awning); }); }
  }
  // the wall behind a round corner, along the alley: draw(u from the street to the back)
  function side(k, h, s, r, len, fn) { var c = Math.cos(h.yaw), n = Math.sin(h.yaw), u = s * h.W / 2, d = h.F - r - len / 2, x = h.x + c * u + n * d, z = h.z - n * u + c * d; k.at(x, z, h.yaw + s * PI / 2); fn(len); k.at(h.x, h.z, h.yaw); }
  function close(k, h, s, y) { [h.a, h.b].forEach(function (u, i) { if (h.round === (i ? 1 : -1)) return; if (i) k.quad([u, 0, h.F], [u, 0, -1.3], [u, y, -1.3], [u, y, h.F], s, { plain: true }); else k.quad([u, 0, -1.3], [u, 0, h.F], [u, y, h.F], [u, y, -1.3], s, { plain: true }); }); }

  // ------------------------------------------------------------------ 44th Street, north side, by the alley: brick in frames of stone, carved bands, windows by threes under a deep cornice, round dormers in a slate roof
  function framed(k, h, u0, u1, F, o) {
    var b = bx(k), w = u1 - u0, m = (u0 + u1) / 2, y0 = h.y0, y1 = o.y1, i, n = o.n;
    if (!h.fine) {
      k.wall(u1, F, u0, F, y0, y1, 'tfBrick', { plain: true }); [u0 + 0.55, u1 - 0.55].forEach(function (u) { b(u, F + 0.1, 1.1, 0.3, 0, o.top, 'tfStone'); }); b(m, F + 0.05, w - 2.6, 0.16, y1 - 0.35, y1, 'tfStoneP'); b(m, F + 0.05, w - 2.6, 0.16, y0, y0 + 0.35, 'tfStoneP'); [u0 + 1.5, u1 - 1.5].forEach(function (u) { b(u, F + 0.05, 0.35, 0.16, y0, y1, 'tfStoneP'); });
      b(m, F + 0.02, w - 4.4, 0.12, y1 - 2.1, y1 - 0.6, 'tfCarve'); if (o.top - y1 < 1) return;
      var H2 = [], ww = (w - 2.4) / n; for (i = 0; i < n; i++) for (var j = -1; j < 2; j++) H2.push(hole(u0 + 1.2 + ww * (i + 0.5) + j * ww * 0.27, y1 + 0.75, ww * 0.2, 1.9)); field(k, h, u0, u1, y1, o.top - 0.6, H2, 'tfStoneP', 'tfSash', 0.3, F); ledge(k, u0, u1, F, y1 + 0.3, 'tfStoneP', 0.45, 0.4); ledge(k, u0, u1, F, o.top, 'tfStoneP', 1.1, 0.6);
    } else { for (i = 0; i <= n; i++) b(u0 + 1.2 + (w - 2.4) * i / n, F + 0.08, 0.5, 0.22, y1 + 0.4, o.top - 0.6, 'tfStoneP'); teeth(k, u0 + 0.3, u1 - 0.3, F + 0.45, o.top - 0.95, o.top - 0.5, 'tfStoneP', 0.75, 0.75); for (i = 0; i < Math.floor((w - 5) / 1.6); i++) k.lathe(u0 + 3 + i * 1.6, F + 0.08, [[0, y1 - 1.9], [0.45, y1 - 1.6], [0.5, y1 - 1.2], [0.2, y1 - 0.8], [0, y1 - 0.75]], 7, 'tfStoneP'); }
  }
  P('Carve', 'stucco', '#8d7f6b', { rough: 0.9 });
  function dormers(k, u0, u1, F, y, n, up, st) { var b = bx(k), i, w = u1 - u0; k.quad([u0, y, F], [u1, y, F], [u1, y + up, F - up * 0.55], [u0, y + up, F - up * 0.55], 'tfSlate', { plain: true }); for (i = 0; i < n; i++) { var u = u0 + w * (i + 0.5) / n, A = k.arch(0, 0, 1.3, up * 0.72, 8), Q = [], R = []; for (var j = 0; j < A.length; j += 2) { Q.push([u + A[j], y + 0.35 + A[j + 1], F + 0.02]); R.push([u + A[j] * 1.45, y + 0.1 + A[j + 1] * 1.2, F]); } b(u, F - 0.75, 1.88, 1.4, y, y + up * 0.62, st); k.poly(R, st); k.poly(Q, 'tfLead'); } }
  FR.HUBBARD = { lid: 3.4, base: 'tfStone', round: 1, r: 4.4, bu: 0.84, draw: function (k, h) {
    var T = h.H - 3.4, o = { y1: T - 4, top: T, n: 4 }; framed(k, h, h.a, h.b, h.F, o); turret(k, h, 1, 4.4, { top: T, wall: 'tfBrick', foot: 'tfShade', stone: 'tfStone', trim: 'tfStoneP', rings: [[T - 4, T - 3.7, 0.3], [T - 0.6, T, 1.0]], window: T - 3.2, shield: T - 5.4, oval: 'tfBrick' });
    if (!h.fine) { dormers(k, h.a, h.b, h.F, T, 4, 3, 'tfStoneP'); k.lathe(h.b, h.F - 4.4, [[4.4, T], [4.1, T + 0.9], [3.2, T + 2.2], [1.8, T + 3], [0, T + 3.3]], 9, 'tfSlate', { a0: 0, a1: PI / 2 }); close(k, h, 'tfBrick', T); }
    side(k, h, 1, 4.4, 27.2, function (len) { framed(k, h, -len / 2, len / 2, 0, { y1: T - 4, top: T, n: 4 }); if (!h.fine) { k.wall(len / 2, 0, -len / 2, 0, 0, h.y0, 'tfStone', { plain: true }); dormers(k, -len / 2, len / 2, 0, T, 4, 3, 'tfStoneP'); } });
    if (!h.fine) { var X = function (d) { var c = Math.cos(h.yaw), n = Math.sin(h.yaw), u = h.W / 2 + 0.05; return [h.x + c * u + n * d, h.z - n * u + c * d]; }, p = X(-7), q = X(-26); H.scr([p[0], p[1], q[0], q[1]], 6.6, 13.4, { kind: 'poster', ads: ['duchess'], off: 0.3, rim: 0.2, k: 0.8 }); }
  } };
  // 45th Street, back to back with it: lower, one floor of brick in a pale frame, two round arches with rays, the name carved in the wall, an oval window over the corner door
  FR.POTTS = { base: 'tfStone', round: -1, r: 4.4, m: [0.72, 11], draw: function (k, h) {
    var b = bx(k), T = h.H, F = h.F, u; if (!h.fine) {
      k.wall(h.b, F, h.a, F, h.y0, T - 1, 'tfBrick', { plain: true }); [h.a + 0.7, h.b - 0.7].forEach(function (u) { b(u, F + 0.1, 1.2, 0.3, 0, T - 1, 'tfStone'); }); b((h.a + h.b) / 2, F + 0.06, h.b - h.a - 3, 0.2, T - 4.6, T - 4.2, 'tfStoneP'); b((h.a + h.b) / 2, F + 0.03, h.b - h.a - 4.4, 0.1, T - 3.9, T - 1.7, 'tfCarve'); b(1.6, F + 0.12, 2.6, 0.3, T - 4.8, T - 1.2, 'tfStoneP');
      [h.mid - 2.6, h.mid + 2.6].forEach(function (u) { b(u, F + 0.03, 3.6, 0.12, h.y0, h.y0 + 1.2, 'tfStoneP'); hood(k, u, h.y0 + 1.2, 2.6, 0.85, F + 0.14, 'tfStoneP', 9); var A = k.arch(0, 0, 2.6, 2.5, 9), Q = []; for (var i = 0; i < A.length; i += 2) Q.push([u + A[i], h.y0 + A[i + 1], F + 0.12]); k.poly(Q, 'tfLead'); });
      k.letters('THE POTTS THEATRE', -0.4, T - 5.9, F + 0.04, 0.75, 'tfShade', { r: 0.4 }); ledge(k, h.a, h.b, F, T, 'tfStoneP', 1.1, 0.8); close(k, h, 'tfBrick', T);
    } else teeth(k, h.a + 0.3, h.b - 0.3, F + 0.45, T - 1.2, T - 0.7, 'tfStoneP', 0.7, 0.75);
    turret(k, h, -1, 4.4, { top: T, wall: 'tfBrick', foot: 'tfShade', stone: 'tfStone', trim: 'tfStoneP', rings: [[T - 5.6, T - 5.1, 0.35], [T - 0.8, T, 1.0]], shield: T - 3, oval: 'tfLead', awning: 'tfNavy' }); if (!h.fine) k.lathe(h.a, F - 4.4, [[4.4, T], [0, T + 0.4]], 9, 'tsRoof', { a0: -PI / 2, a1: 0 });
    side(k, h, -1, 4.4, 22.5, function (len) { framed(k, h, -len / 2, len / 2, 0, { y1: T - 0.9, top: T, n: 4 }); if (!h.fine) { k.wall(len / 2, 0, -len / 2, 0, 0, h.y0, 'tfStone', { plain: true }); ledge(k, -len / 2, len / 2, 0, T, 'tfStoneP', 0.9, 0.7); } });
  } };

  // the pair behind them: dark brown brick, a round corner with a shield, a hollow ledge of stone, a parapet that swings up; galleries of iron
  function swing(k, a, b, F, y, up, s) { var P0 = [], n = 14, i; for (i = 0; i < n; i++) { var u0 = a + (b - a) * i / n, u1 = a + (b - a) * (i + 1) / n, f = function (t) { return up * (0.35 + 0.65 * Math.pow(Math.cos(t * PI * 2), 2)); }, y1 = y + f(i / n), y2 = y + f((i + 1) / n); k.quad([u0, y, F], [u1, y, F], [u1, y2, F], [u0, y1, F], s, { plain: true }); k.quad([u1, y, F - 0.4], [u0, y, F - 0.4], [u0, y1, F - 0.4], [u1, y2, F - 0.4], s, { plain: true }); k.quad([u0, y1, F], [u1, y2, F], [u1, y2, F - 0.4], [u0, y1, F - 0.4], 'tfStoneP', { plain: true }); } }
  FR.BROADWATER = { lid: 3.4, base: 'tfDark', round: 1, r: 4.4, m: [0.36, 13], draw: function (k, h) {
    var b = bx(k), T = h.H - 3.6, F = h.F, Q = []; if (!h.fine) {
      [-9, -6, 4.2, 7.8].forEach(function (u, i) { Q.push(hole(u, i < 2 ? 8 : 8.6, 1.5, 2.6)); }); field(k, h, h.a, h.b, h.y0, T, Q, 'tfDark', 'tfLead', 0.3); ledge(k, h.a, h.b, F, T + 0.1, 'tfStoneP', 0.9, 1.1); swing(k, h.a, h.b, F, T + 0.1, 2.4, 'tfDark'); close(k, h, 'tfDark', T); k.lathe(h.b, F - 4.4, [[4.4, T], [4.4, T + 2.4], [4.1, T + 2.4]], 9, 'tfDark', { a0: 0, a1: PI / 2 });
      [-3, 1.1].forEach(function (u) { h.sg([u - 1.65, F, u + 1.65, F], 8, 13, { kind: 'poster', ads: ['baritone'], off: 0.75, rim: 0.06, k: 0.8 }); }); b(-11.6, F - 1.5, 5.4, 0.4, h.H - 1, h.H + 5.2, 'tfBlackP'); h.sg([-14.2, F - 1.28, -9, F - 1.28], h.H - 0.8, h.H + 5, { ads: ['baritone', 'gold'], t: 12, off: 0.05, rim: 0.05 });
    } else [4.2, 7.8].forEach(function (u) { balcony(k, Object.assign({}, h), u - 1.1, u + 1.1, 8.3, 0.5); });
    escape(k, h, h.a + 0.3, h.a + 4.2, [6.8, 10, 13.2]); turret(k, h, 1, 4.4, { top: T, wall: 'tfDark', foot: 'tfShade', trim: 'tfStoneP', rings: [[T - 1, T + 0.1, 0.85]], window: 9.2, shield: 13.1 });
    side(k, h, 1, 4.4, 24, function (len) { if (!h.fine) { k.wall(len / 2, 0, -len / 2, 0, 0, T, 'tfDark', { plain: true }); ledge(k, -len / 2, len / 2, 0, T + 0.1, 'tfStoneP', 0.5, 0.6); } });
  } };
  FR.PORTSEA = { lid: 3, back: 2, base: 'tfDark', round: -1, r: 4.4, m: [0.5, 14], draw: function (k, h) {
    var b = bx(k), T = h.H - 3.2, F = h.F, u0 = h.a + 1.4, u1 = h.b - 5.2; if (!h.fine) {
      field(k, h, h.a, h.b, h.y0, T, [[u0, 7.2, u1, 7.2, u1, T - 1.2, u0, T - 1.2]], 'tfDark', 'tfShade', 2); [u0 - 0.6, u1 + 0.6].forEach(function (u) { b(u, F + 0.06, 1.1, 0.24, h.y0, T, 'tfStoneP'); }); b((u0 + u1) / 2, F - 0.9, u1 - u0, 2, 10.6, 10.85, 'tfDark'); [7.35, 10.9].forEach(function (y) { [0.2, 0.5, 0.8].forEach(function (f) { var u = u0 + (u1 - u0) * f; k.quad([u - 0.6, y, F - 1.95], [u + 0.6, y, F - 1.95], [u + 0.6, y + 2.2, F - 1.95], [u - 0.6, y + 2.2, F - 1.95], 'thDoor'); }); });
      ledge(k, h.a, h.b, F, T + 0.1, 'tfStoneP', 1.0, 1); swing(k, h.a, h.b, F, T + 0.1, 2.2, 'tfDark'); close(k, h, 'tfDark', T); k.lathe(h.a, F - 4.4, [[4.4, T], [4.4, T + 2.2], [4.1, T + 2.2]], 9, 'tfDark', { a0: -PI / 2, a1: 0 });
      b(h.b - 7.4, F - 1.6, 5, 0.4, h.H - 1.6, h.H + 4.6, 'tfBlackP'); h.sg([h.b - 9.8, F - 1.38, h.b - 5, F - 1.38], h.H - 1.4, h.H + 4.4, { ads: ['knock', 'moose'], t: 11, off: 0.05, rim: 0.05 });
    }
    balcony(k, h, u0, u1, 10.8, 0.9); escape(k, h, h.b - 3.9, h.b - 0.3, [6.8, 9.6, 12.4]); turret(k, h, -1, 4.4, { top: T, wall: 'tfDark', foot: 'tfShade', trim: 'tfStoneP', rings: [[T - 1, T + 0.1, 1.0]], window: 9, shield: 12.8 });
    side(k, h, -1, 4.4, 24, function (len) { if (!h.fine) { k.wall(len / 2, 0, -len / 2, 0, 0, T, 'tfDark', { plain: true }); ledge(k, -len / 2, len / 2, 0, T + 0.1, 'tfStoneP', 0.5, 0.6); } });
  } };

  // ------------------------------------------------------------------ 44th Street: tan brick with stones set in, a black street floor, two long galleries of iron under roofs of green tiles, one window like a church's
  FR.MONARCH = { base: 'tfBlack', m: [0.3, 17], bu: 0.95, draw: function (k, h) {
    var b = bx(k), F = h.F, T = h.H, i, u; if (!h.fine) {
      field(k, h, h.a, h.b, h.y0, T - 1.6, [arch(k, -15.6, 10.4, 2.5, 3.6, 9), hole(15.6, 13.4, 1.4, 2)], 'tfTan', 'tfLead', 0.45); hood(k, -15.6, 14, 2.5, 0.5, F + 0.1, 'tfStoneP', 9); [-17.2, -14].forEach(function (u) { b(u, F + 0.1, 0.45, 0.35, 10, 14, 'tfStoneP'); }); b(-15.6, F + 0.15, 4, 0.5, 9.7, 10.1, 'tfStoneP');
      k.wall(h.b, F, h.a, F, T - 1.6, T, 'tfTan', { plain: true }); b(0, F - 0.4, h.W, 1, T, T + 0.2, 'tfStoneP'); [-14, 0, 14].forEach(function (u) { b(u, F + 0.05, 7.5, 0.2, T - 1.5, T - 0.2, 'tfStoneP'); b(u, F + 0.1, 6.6, 0.2, T - 1.2, T - 0.5, 'tfTan'); }); for (i = 0; i < 46; i++) { u = h.a + 1 + (i * 7.31) % (h.W - 2); b(u, F + 0.01, 0.42, 0.06, 6.6 + (i * 3.77) % (T - 9.4), 6.6 + (i * 3.77) % (T - 9.4) + 0.26, 'tfStoneP'); } close(k, h, 'tfTan', T);
      h.sg([-19.6, F, -11.4, F], 6.4, 9.6, { ads: ['automat'], off: 1.2, rim: 0.3 });
      [-9, -5.4, -1.8, 1.8, 5.4, 9, 12.6, 16.2].forEach(function (u) { k.quad([u - 0.6, 6.5, F + 0.03], [u + 0.6, 6.5, F + 0.03], [u + 0.6, 8.8, F + 0.03], [u - 0.6, 8.8, F + 0.03], 'thDoor'); if (u < 6 && u > -9) k.quad([u - 0.6, 11.6, F + 0.03], [u + 0.6, 11.6, F + 0.03], [u + 0.6, 13.8, F + 0.03], [u - 0.6, 13.8, F + 0.03], 'tfLead'); });
    }
    balcony(k, h, -10.6, h.b - 0.6, 6.4, 1.5, 3.1); balcony(k, h, -9, 7.6, 11.5, 1.4, 3);
  } };
  // across the street: smooth plaster between corner stones, a tall bay of green bronze, a row of small windows under the cornice, a round eye
  FR['ST. BARNABY'] = { base: 'tfBlack', m: [0.5, 26], bu: 0.7, draw: function (k, h) {
    var b = bx(k), F = h.F, T = h.H, i, j, Q = [], c = -1.5; if (!h.fine) {
      for (i = 0; i < 9; i++) Q.push(hole(-14.6 + i * 3.65, T - 4.4, 1.1, 1.5)); field(k, h, h.a, h.b, h.y0, T - 1.2, Q, 'tfPlaster', 'tfSash', 0.25); var O = []; for (i = 0; i < 14; i++) O.push([12.6 + Math.cos(PI * i / 7) * 0.8, 15.4 + Math.sin(PI * i / 7) * 1.05, F + 0.04]); k.poly(O, 'tfLead'); b(0, F + 0.06, h.W, 0.2, T - 5.2, T - 4.9, 'tfStoneP'); ledge(k, h.a, h.b, F, T, 'tfStoneP', 1.0, 1.2); close(k, h, 'tfPlaster', T); [h.a + 0.5, h.b - 0.5].forEach(function (u) { for (j = 0; j < 17; j++) b(u + (u < 0 ? 1 : -1) * (j % 2 ? 0.15 : 0), F + 0.05, j % 2 ? 1.3 : 1, 0.18, h.y0 + 0.1 + j * 0.8, h.y0 + 0.78 + j * 0.8, 'tfStoneP'); });
      // the bay: three lights wide, two floors, a little roof
      b(c, F + 0.6, 8.6, 1.2, 6.5, 7.6, 'tfBronze'); k.wall(c + 4, F + 1.05, c - 4, F + 1.05, 7.6, 12.6, 'tfLead', { fl: 3 }); [-4.05, -1.4, 1.4, 4.05].forEach(function (u) { k.column(c + u, F + 1.12, 0.16, 7.6, 12.4, 'tfBronze'); }); [-1, 1].forEach(function (s) { b(c + s * 4.1, F + 0.55, 0.3, 1, 7.6, 12.6, 'tfBronze'); }); b(c, F + 1.1, 8.2, 0.16, 9.9, 10.3, 'tfBronze'); b(c, F + 0.65, 8.8, 1.3, 12.4, 13.3, 'tfBronze'); k.quad([c - 4.5, 13.3, F + 1.4], [c + 4.5, 13.3, F + 1.4], [c + 3.6, 14.4, F], [c - 3.6, 14.4, F], 'tfBronze', { plain: true }); [[-1, 1], [1, -1]].forEach(function (s) { var T3 = [[c + s[0] * 4.5, 13.3, F + 1.4], [c + s[0] * 4.5, 13.3, F], [c + s[0] * 3.6, 14.4, F]]; k.poly(s[0] > 0 ? T3 : T3.reverse(), 'tfBronze'); }); b(c - 7.6, F + 0.05, 1.7, 0.2, 7.4, 13, 'tfBronze');
      h.sg([9.4, F + 3.4, 15, F + 3.4], 6.0, 9.4, { ads: ['chowder'], off: 0.1, rim: 0.3 });
    } else { teeth(k, h.a + 0.3, h.b - 0.3, F + 0.4, T - 1.6, T - 0.95, 'tfStoneP', 0.8, 0.7); for (i = 0; i < 8; i++) k.lathe(-12.8 + i * 3.65, F + 0.05, [[0, T - 4.3], [0.4, T - 4], [0.5, T - 3.5], [0.35, T - 3.1], [0, T - 3]], 7, 'tfStoneP'); }
  } };
  // the smallest: a red brick house with white shutters, a porch of stone with an orange awning
  FR.TEENY = { base: 'tfRed', m: [0.72, 11.5], sd: 9, draw: function (k, h) {
    var b = bx(k), F = h.F, T = h.H, i, Q = [], w = h.W / 6; if (!h.fine) {
      for (i = 0; i < 6; i++) { var u = h.a + w * (i + 0.5); [6.5, 9.7].forEach(function (y, r) { Q.push(hole(u, y, 1.25, 1.9)); [-1, 1].forEach(function (s) { b(u + s * 0.98, F + 0.05, 0.62, 0.1, y, y + 1.9, 'tfPaint'); }); b(u, F + 0.08, 1.7, 0.2, y - 0.14, y, 'tfPaint'); b(u, F + 0.05, 1.7, 0.14, y + 1.9, y + 2.15, 'tfPaint'); b(u, F + 0.09, 0.3, 0.2, y + 1.9, y + 2.35, 'tfPaint'); }); }
      field(k, h, h.a, h.b, h.y0, T - 0.7, Q, 'tfRed', 'tfSash', 0.2); ledge(k, h.a, h.b, F, T, 'tfPaint', 0.9, 0.9); close(k, h, 'tfRed', T); var c = h.a + 4.2; b(c, F + 0.6, 7, 1.2, 4.4, 5.6, 'tfStoneP'); b(c, F + 0.7, 7.4, 1.5, 5.6, 5.85, 'tfStoneP'); [-3.1, -2.3, 2.3, 3.1].forEach(function (u) { k.column(c + u, F + 0.8, 0.2, 0, 4.4, 'tfStoneP'); }); b(c, F + 0.1, 2.6, 0.2, 0, 3.4, 'tfStoneP'); k.quad([c - 0.9, 0.05, F + 0.22], [c + 0.9, 0.05, F + 0.22], [c + 0.9, 2.7, F + 0.22], [c - 0.9, 2.7, F + 0.22], 'thDoor');
      k.lathe(c, F + 0.2, [[2.1, 2.5], [2.1, 2.9], [1.5, 3.6], [0, 3.9]], 10, 'tfOrange', { a0: -PI / 2, a1: PI / 2, sq: 0.9 }); k.letters('TEENY', c, 2.56, F + 2.12, 0.28, 'tfPaint', { r: 0.7 });
    } else { teeth(k, h.a + 0.3, h.b - 0.3, F + 0.35, T - 1, T - 0.6, 'tfPaint', 0.55, 0.5); balcony(k, h, h.a + 0.7, h.a + 7.7, 5.85, 1.3); for (i = 2; i < 6; i++) balcony(k, h, h.a + w * (i + 0.5) - 0.9, h.a + w * (i + 0.5) + 0.9, 6.2, 0.5); }
  } };

  // ------------------------------------------------------------------ 45th Street, south side: two Spanish ones, golden brick over a white street floor
  function eye(k, u, y, F) { k.tube([[u, y, F], [u, y, F + 0.14]], 0.85, 12, 'tfStoneP'); var R = []; for (var i = 0; i < 12; i++) R.push([u + Math.cos(PI * i / 6) * 0.85, y + Math.sin(PI * i / 6) * 0.85, F + 0.15]); k.poly(R, 'tfStoneP'); }
  FR.REGALE = { base: 'tfWhite', bl: 1, draw: function (k, h) {
    var b = bx(k), F = h.F, T = h.H, i, Q = []; if (!h.fine) { [-3.6, 0, 3.6].forEach(function (u) { Q.push(arch(k, u, 7.4, 2.5, 3.6, 9)); }); field(k, h, h.a, h.b, h.y0, T, Q, 'tfGold', 'tfLead', 0.6); [-3.6, 0, 3.6].forEach(function (u) { hood(k, u, 11, 2.5, 0.6, F + 0.12, 'tfStoneP', 10); }); [-5.4, -1.8, 1.8, 5.4].forEach(function (u) { k.lathe(u, F + 0.22, [[0.3, 7.2], [0.2, 7.6], [0.26, 8.4], [0.18, 9.2], [0.26, 10], [0.2, 10.7], [0.36, 11.1], [0, 11.2]], 8, 'tfStoneP'); }); b(0, F + 0.2, 12.4, 0.6, 6.8, 7.2, 'tfStoneP');
      b(0, F - 0.2, h.W, 0.8, T, T + 0.25, 'tfStoneP'); b(0, F - 0.1, 9, 0.6, T, T + 1.2, 'tfGold'); b(0, F, 9.4, 0.9, T + 1.2, T + 1.5, 'tfStoneP'); [-4, -2, 0, 2, 4].forEach(function (u) { k.lathe(u, F, [[0.32, T + 1.5], [0.36, T + 1.8], [0.14, T + 2.3], [0, T + (u ? 2.8 : 3.4)]], 6, 'tfStoneP'); }); [-10, 10].forEach(function (u) { eye(k, u, 11.6, F); }); [-11.4, 11.4].forEach(function (u) { b(u, F - 0.6, 3.4, 1.8, T + 0.2, T + 1.1, 'tfGold'); k.quad([u - 2, T + 1.1, F + 0.6], [u + 2, T + 1.1, F + 0.6], [u + 2, T + 2, F - 0.9], [u - 2, T + 2, F - 0.9], 'tfTileR', { plain: true }); }); close(k, h, 'tfGold', T); } else teeth(k, h.a + 0.3, h.b - 0.3, F + 0.1, T - 0.5, T, 'tfStoneP', 0.6, 0.4);
  } };
  FR.GILDED = { base: 'tfWhite', draw: function (k, h) {
    var b = bx(k), F = h.F, T = h.H, Q = [], i; if (!h.fine) { [-2.8, 0, 2.8].forEach(function (u) { Q.push(arch(k, u, 7, 1.9, 4.4, 8)); }); Q.push(arch(k, -1.2, 13.6, 0.8, 1, 6)); field(k, h, h.a, h.b, h.y0, T - 1.4, Q, 'tfGold', 'tfLead', 0.5); [-2.8, 0, 2.8].forEach(function (u) { hood(k, u, 11.4, 1.9, 0.45, F + 0.1, 'tfStoneP', 9); }); [-7.2, 7.2].forEach(function (u) { eye(k, u, 13, F); }); [-4.2, -1.4, 1.4, 4.2].forEach(function (u) { b(u, F + 0.08, 0.4, 0.3, 6.8, 11.4, 'tfStoneP'); });
      // the gallery under the roof at the left, the wall falling off to the right
      b(-3.6, F - 0.8, 9.4, 2.4, T - 1.4, T - 0.9, 'tfStoneP'); k.quad([-8.2, T - 0.9, F - 1.6], [1, T - 0.9, F - 1.6], [1, T + 1.3, F - 1.6], [-8.2, T + 1.3, F - 1.6], 'tfShade', { plain: true }); for (i = 0; i < 6; i++) k.column(-8 + i * 1.8, F + 0.1, 0.15, T - 0.9, T + 1.2, 'tfStoneP'); b(-3.6, F - 0.8, 9.8, 2.6, T + 1.2, T + 1.5, 'tfStoneP'); k.quad([-8.9, T + 1.5, F + 0.9], [1.7, T + 1.5, F + 0.9], [0.2, T + 3, F - 1], [-7.4, T + 3, F - 1], 'tfTileR', { plain: true }); [[1.7, 0.2], [-8.9, -7.4]].forEach(function (q, j) { var T3 = [[q[0], T + 1.5, F + 0.9], [q[0], T + 1.5, F - 2], [q[1], T + 3, F - 1]]; k.poly(j ? T3.reverse() : T3, 'tfTileR'); });
      k.quad([1.2, T - 1.4, F], [h.b, T - 1.4, F], [h.b, T - 0.6, F], [1.2, T + 0.8, F], 'tfGold', { plain: true }); k.quad([1.2, T + 0.8, F + 0.2], [h.b, T - 0.6, F + 0.2], [h.b, T - 0.6, F - 0.8], [1.2, T + 0.8, F - 0.8], 'tfStoneP', { plain: true }); k.quad([h.a, T - 1.4, F], [-8.2, T - 1.4, F], [-8.2, T - 0.4, F], [h.a, T - 0.9, F], 'tfGold', { plain: true }); close(k, h, 'tfGold', T - 1); }
    else for (i = 0; i < 14; i++) { var q = i / 13; b(1.6 + q * 7, F + 0.12, 0.25, 0.3, T + 0.25 - q * 1.35, T + 0.7 - q * 1.35, 'tfStoneP'); }
  } };
  // across: pale stone, a porch two floors high behind four thin columns, a slate roof with three round dormers behind an iron fence
  FR['SONG CHEST'] = { back: 2.6, base: 'tfLime', m: [0.77, 11.5], bu: 0.965, draw: function (k, h) {
    var b = bx(k), F = h.F, T = h.H, i, u0 = h.a + 0.6, u1 = 3.6; if (!h.fine) {
      field(k, h, h.a, h.b, h.y0, T - 0.9, [[u0, h.y0 + 0.1, u1, h.y0 + 0.1, u1, T - 2.2, u0, T - 2.2], hole(8.6, 10, 1.7, 2.3), hole(8.6, 6.3, 3.4, 1.5)], 'tfLimeP', 'tfLime', 2.6); [[8.6, 10, 1.7, 2.3], [8.6, 6.3, 3.4, 1.5]].forEach(function (q) { k.quad([q[0] - q[2] / 2, q[1], F - 0.3], [q[0] + q[2] / 2, q[1], F - 0.3], [q[0] + q[2] / 2, q[1] + q[3], F - 0.3], [q[0] - q[2] / 2, q[1] + q[3], F - 0.3], 'tfSash'); }); hood(k, 8.6, 8, 2.6, 0.35, F + 0.1, 'tfLimeP', 8);
      for (i = 0; i < 4; i++) k.column(u0 + (u1 - u0) * (i + 0.8) / 4.6, F - 0.35, 0.33, h.y0 + 0.1, T - 2.2, 'tfLimeP'); [u1 + 0.6, u1 + 1.8, h.b - 0.6].forEach(function (u) { b(u, F + 0.08, 0.8, 0.25, h.y0, T - 2, 'tfLimeP'); }); [0.2, 0.5, 0.8].forEach(function (f) { var u = u0 + (u1 - u0) * f; b(u, F - 2.5, 1.9, 0.2, h.y0 + 0.1, h.y0 + 2.8, 'tfLimeP'); k.quad([u - 0.65, h.y0 + 0.1, F - 2.38], [u + 0.65, h.y0 + 0.1, F - 2.38], [u + 0.65, h.y0 + 2.4, F - 2.38], [u - 0.65, h.y0 + 2.4, F - 2.38], 'tfWood', { plain: true }); k.poly([[u - 1.1, h.y0 + 2.8, F - 2.35], [u + 1.1, h.y0 + 2.8, F - 2.35], [u, h.y0 + 3.5, F - 2.35]], 'tfStoneP'); k.lathe(u + 1.8, F - 1.2, [[0, 9.4], [0.17, 9.5], [0.2, 9.95], [0, 10.15]], 6, 'tsWarm'); });
      b(0, F + 0.08, h.W, 0.25, T - 2.1, T - 1.8, 'tfLimeP'); ledge(k, h.a, h.b, F, T - 0.1, 'tfLimeP', 1.0, 0.8); close(k, h, 'tfLimeP', T); dormers(k, h.a, h.b, F - 0.5, T - 0.1, 3, 2.7, 'tfLimeP');
      for (i = 0; i < 5; i++) { var q = u0 + (u1 - u0) * (i + 0.45) / 5; b(q, F + 0.15, 2.4, 0.06, h.y0 + 0.2, h.y0 + 1.1, i % 2 ? 'tfNavy' : 'tfBlue'); }
    } else { teeth(k, h.a + 0.3, h.b - 0.3, F + 0.4, T - 1.15, T - 0.75, 'tfLimeP', 0.55, 0.6); balcony(k, h, h.a + 0.2, h.b - 0.2, T, 0.6); }
  } };
  P('Wood', 'stucco', '#8a7a62'); P('Blue', 'stucco', '#2f7f9c', { rough: 0.9 });
  // west of Eighth: brown brick like a fort in Morocco, a great arch and five small ones over the marquee, windows by twos, a row of little arches along the top
  FR['MARTIN BUCKLE'] = { base: 'tfStone', m: [0.27, 17], draw: function (k, h) {
    var b = bx(k), F = h.F, T = h.H, i, Q = [], A = [[-14.6, 4.2, 2.4]]; for (i = 0; i < 5; i++) A.push([-10.2 + i * 2.75, 2.1, 2.4]); if (!h.fine) {
      A.forEach(function (q) { Q.push(arch(k, q[0], h.y0 + 0.4, q[1], q[2], 9)); }); for (i = 0; i < 9; i++) [-0.6, 0.6].forEach(function (s) { Q.push(arch(k, h.a + 2.4 + i * 4.4 + s, 11.4, 0.75, 1.1, 6)); }); for (i = 5; i < 9; i++) Q.push(arch(k, h.a + 2.4 + i * 4.4, 7.2, 1, 1.5, 6)); field(k, h, h.a, h.b, h.y0, T, Q, 'tfUmber', 'tfLead', 0.4); A.forEach(function (q) { hood(k, q[0], h.y0 + 0.4 + q[2], q[1], q[1] > 3 ? 0.8 : 0.4, F + 0.1, 'tfStoneP', 10); }); for (i = 0; i < 6; i++) k.column(-11.6 + i * 2.75, F + 0.05, 0.2, h.y0, h.y0 + 2.7, 'tfStoneP'); b(0, F - 0.3, h.W, 0.9, T, T + 0.3, 'tfStoneP'); close(k, h, 'tfUmber', T);
      b(9, F - 1, 11, 0.25, T + 0.3, T + 0.5, 'tfIron'); k.letters('BUCKLE UP!', 9, T + 0.7, F - 0.9, 1.7, 'tfNeon', { r: 0.8 });
    } else { var n = Math.round(h.W / 0.85); for (i = 0; i < n; i++) { var u = h.a + (i + 0.5) * h.W / n; b(u, F + 0.14, 0.2, 0.28, T - 1.1, T - 0.1, 'tfStoneP'); hood(k, u + h.W / n / 2, T - 0.6, 0.6, 0.14, F + 0.2, 'tfStoneP', 5); } }
  } };
  S('tfNeon', { kind: 4, tex: 'stucco', wall: '#ff4030', sp: '#b82a20', glow: 1.7, grit: 0, rough: 0.3 });
})();
