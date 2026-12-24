/*
 * The town's houses (part of RP.Kit): plastered walls, windows and doors, balconies, terraces, vaults, domes, tiled roofs.
 *
 * It takes two passes. K.house(...) settles where a house stands, how tall it is and what shape it has, and adds its
 * collision boxes. K.raiseHouses(), called once when every building of the map is in place, draws them all. Only then
 * is it known what stands in front of each wall, so a wall goes down to whatever ground there is (however steep), a
 * wall that shows gets windows, and no window opens onto a neighbour's wall.
 *
 *   K.house(x, z, w, d, yaw, opts)   centre, width along the street, depth, yaw (local +z faces the street). opts:
 *       floors, wall, shutter, door (sRGB hex) · roof: 'flat' | 'vault' | 'tile' | 'dome' · base: the street's level (by
 *       default the ground in front, and then a house dug into a slope gets the storeys it needs to show above it) ·
 *       mass: 'one' | 'pair' (two side by side, one a storey lower) | 'step' (the top set back behind a terrace) · gf:
 *       height of the ground floor · shop: true or a sign number · arched: round heads on the top floor · balc: 0..1, how
 *       many bays have balconies · awning, lamp, noDoor · plain: nothing on the roof or walls · noPlinth · frames ·
 *       laundry: 0..1 · palette: where a pair's second colour comes from · back: the back is a street front too, at its own
 *       level (shops in it) · deck: French windows all along the first floor, onto a terrace built in front of it
 *   K.rooms, K.archOver   rooms over a passage; the same with piers and an arch, over a lane
 *   K.balcony, K.awning, K.laundry, K.wallLamp   things on a wall face (K.faceFrame) · K.hangLamp   a lantern from a ceiling
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, B = RP.B, K = RP.Kit, O = RP.Open, C = K.C, FH = K.FH, fp = K.fp, fq = K.fq, faceFrame = K.faceFrame;
  function Cv(hex, k) { return RP.col(hex).multiplyScalar(k); }
  var WHITE = C('#ffffff'), TRIM = C('#f1ece1'), STONE = C('#ddd4c4');
  K.WALLS = ['#f1ebdd', '#ede2c6', '#efd9a0', '#ebc79a', '#e8b897', '#e4a998', '#efe6d2', '#d99f6f', '#f3e3b5', '#e9cfa8', '#f4efe6', '#e7c08a'];
  K.PASTEL = ['#f4eee2', '#f0c9a6', '#eaa58c', '#f2dca2', '#e8b4a0', '#f6f1e8', '#e6966f', '#f1d3b4', '#dfa07e', '#f3e6c4', '#f7f3ec', '#e9bfa9', '#d98a6a', '#f2e2cf'];
  K.SHUTTERS = ['#4b6455', '#3c5548', '#5f7a68', '#6b5140', '#4c6a70', '#dcd8ce', '#7d8f82', '#41566a'];
  K.DOORS = ['#5b3b26', '#3e5a48', '#6e4a2e', '#2f4a5e', '#4a3324', '#7a5a3a'];

  function hh(H, k) { return M.hash2(H.x * 0.713 + k * 17.31, H.z * 1.117 - k * 9.77); }   // a house's own numbers, 0..1

  // ------------------------------------------------------------------ first pass: where, how tall, what shape
  K.house = function (x, z, w, d, yaw, o) {
    o = o || {};
    var c = Math.cos(yaw), s = Math.sin(yaw), floors = o.floors || 3, y0, hi, lo;
    function stand(ground, base) {   // the level it stands at, and storeys enough to show above the ground behind where it is dug deep into the hill
      var g = [[-w, -d], [w, -d], [w, d], [-w, d], [0, d + 1.6]].map(function (q) { return ground(x + q[0] / 2 * c + q[1] / 2 * s, z - q[0] / 2 * s + q[1] / 2 * c); });
      y0 = base != null ? base : g[4]; hi = Math.max(g[0], g[1], g[2], g[3]); lo = Math.min(g[0], g[1], g[2], g[3], y0) - 0.6;
      return base == null && hi - y0 > (floors - 1.2) * FH ? Math.min(6, Math.ceil((hi - y0) / FH + 1.3)) : floors;
    }
    var f0 = stand(K.was, o.laid != null ? o.laid : o.base); burn(x, z, w, d, c, s, f0, y0, o);
    floors = stand(W.terrainH, o.base); if (o.up) floors = o.up;
    var H = { x: x, z: z, w: w, d: d, yaw: yaw, c: c, s: s, y0: y0, lo: lo, rise: hi - y0, floors: floors, top: y0 + floors * FH, o: o, parts: [] };
    H.gf = floors < 2 ? FH : o.gf || (o.shop != null && o.shop !== false && floors > 2 ? 3.7 : FH);
    shape(H);
    H.parts.forEach(function (P) { W.addBox({ x: P.x, z: P.z, y0: lo, y1: P.top, hx: P.w / 2, hz: P.d / 2, yaw: yaw, mat: 'plaster', kind: 'house' }); });
    K.H.push(H); K.houses++;
    return H;
  };
  // The map was laid out while houses took their variety from the map's one shared random stream. Each still has to use
  // up as many numbers as it did then: any other count would move every house, wall and tree placed after it.
  function burn(x, z, w, d, c, s, floors, y0, o) {
    var n = 1, roof = o.roof || 'flat', bays = Math.max(1, Math.round(w / 3.3)), b, f, k = Math.floor(M.hash2(x * 0.91, z * 1.37) * 8);
    for (b = 0; b < bays; b++) if (M.hash2(x + b * 13.7, z - 3.1) < (o.balc == null ? 0.38 : o.balc)) for (f = 1; f < floors; f++) if (M.hash2(x - f * 3.3, z + b) < 0.8 && M.hash2(x + (-w / 2 + w / bays * (b + 0.5)) * 3, z + y0 + f * FH + 0.02) < 0.45) n += 2;
    if (roof === 'flat') { n++; if (!o.plain) n += k === 4 || k === 6 ? 4 : k === 2 && w > 5 && d > 5 ? Math.round(w * d / 36) * 4 : 0; }
    K.skip(n);
    if (roof === 'tile') K.hipGeo(w + 0.7, d + 0.7, Math.min(w, d) * 0.3);   // (a new shape's id is made of four)
    if (o.plain) return;
    if (M.hash2(x * 1.3, z) < 0.32) K.skip(1 + 7 * (5 + Math.floor(Math.random() * 6)));
    if (o.base != null && M.hash2(x * 5.1, z * 0.77) < 0.4) K.skip(2);
  }
  // the level of a storey's floor (0 the street's, below it the ones a slope uncovers)
  function level(H, k) { return k < 1 ? H.y0 + k * FH : H.y0 + H.gf + (k - 1) * (H.top - H.y0 - H.gf) / Math.max(1, H.floors - 1); }

  // One block; two side by side, one a storey lower; the top storeys set back behind a terrace; or both. Along the
  // coast hardly a house is a plain box: they are added to, storey by storey, wherever there is room
  function shape(H) {
    var o = H.o, hill = o.base == null, mass = o.mass || (o.frames ? 'one' : ''), F = H.floors, w = H.w, d = H.d, pal = o.palette || K.WALLS;
    var pair = mass === 'pair' || (!mass && w >= 7.2 && F >= 2 && hh(H, 1) < (hill ? 0.38 : 0.3) && level(H, F - 1) - H.y0 > H.rise + 1);
    var m = pair ? w * (0.42 + hh(H, 2) * 0.16) - w / 2 : 0, left = hh(H, 3) < 0.5, wall = calm(Cv(o.wall || K.WALLS[0], 0.95 + hh(H, 4) * 0.07)), wall2 = other(hh(H, 5));
    function other(q) { var i = Math.floor(q * pal.length) % pal.length, e = calm(Cv(pal[i], 0.97)); return Math.abs(e.r - wall.r) + Math.abs(e.g - wall.g) + Math.abs(e.b - wall.b) < 0.09 ? calm(Cv(pal[(i + 3) % pal.length], 0.97)) : e; }
    function add(u0, u1, z0, z1, f, roof, col, more) {
      var lx = (u0 + u1) / 2, lz = (z0 + z1) / 2, P = { x: H.x + lx * H.c + lz * H.s, z: H.z - lx * H.s + lz * H.c, w: u1 - u0, d: z1 - z0, F: f, top: level(H, f), roof: roof, wall: col, main: false, rear: false, i: H.parts.length };
      P.mat = hh(H, 6) < 0.6 ? 'stucco' : 'aged'; for (var k in more) P[k] = more[k];
      H.parts.push(P);
    }
    (pair ? [[-w / 2, m, left ? F - 1 : F], [m, w / 2, left ? F : F - 1]] : [[-w / 2, w / 2, F]]).forEach(function (q, i) {
      var f = q[2], low = pair && f < F, front = d / 2 - (low && hill ? 0.3 + hh(H, 7) * 0.9 : 0), col = low ? wall2 : wall, roof = low ? 'flat' : o.roof || 'flat';
      var step = mass === 'step' || (!mass && f >= 3 && d >= 5.4 && hh(H, 8 + i) < (f >= 5 ? 0.9 : hill ? 0.5 : 0.34)), up = f >= 5 ? 2 : 1, back = M.clamp(d * (0.26 + hh(H, 10 + i) * 0.16), 1.9, 3.2);
      var main = !pair || (q[1] - q[0] > w / 2);
      if (step) {
        add(q[0], q[1], -d / 2, front - back, f, roof, up > 1 && !low ? other(hh(H, 12)) : col, { rear: true });
        add(q[0], q[1], front - back, front, f - up, 'terrace', col, { main: main });
      } else add(q[0], q[1], -d / 2, front, f, roof, col, { main: main });
    });
  }
  function calm(c) { var l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; c.r += (l - c.r) * 0.14; c.g += (l - c.g) * 0.14; c.b += (l - c.b) * 0.14; return c; }   // sun and salt

  // ------------------------------------------------------------------ what stands in front of a wall
  var SOLID = { house: 1, church: 1, tower: 1, gate: 1, floor: 1 }, near = [], ENDS = [[3, 2], [2, 3], [0, 1], [1, 0]]; near._raw = true;   // ENDS: the faces a face meets at its two ends
  function inside(b, x, z) { var dx = x - b.x, dz = z - b.z; return Math.abs(dx * b.c - dz * b.s) < b.hx && Math.abs(dx * b.s + dz * b.c) < b.hz; }
  // the level a wall shows from at that place: the ground, a square, or the roof of what leans against it
  function low(F, u, out) {
    var p = fp(F, u, 0, out), g = W.terrainH(p.x, p.z), again = true, n, i, b;
    W.near(p.x, p.z, 0.1, near); n = W.nearN;
    while (again) { again = false; for (i = 0; i < n; i++) { b = near[i]; if (SOLID[b.kind] && b.y1 > g + 0.01 && b.y0 < g + 0.4 && inside(b, p.x, p.z)) { g = b.y1; again = true; } } }
    return g;
  }
  // is there nothing before a wall at that place, from ya up to yb?
  function free(F, u, out, ya, yb) {
    var p = fp(F, u, 0, out), n, i, b; if (W.terrainH(p.x, p.z) > ya) return false;
    W.near(p.x, p.z, 0.1, near); n = W.nearN;
    for (i = 0; i < n; i++) { b = near[i]; if ((SOLID[b.kind] || b.kind === 'wall' || b.kind === 'pier') && b.y1 > ya && b.y0 < yb && inside(b, p.x, p.z)) return false; }
    return true;
  }
  function room(F, u, half, out, ya, yb) { return free(F, u, out, ya, yb) && free(F, u - half, out, ya, yb) && free(F, u + half, out, ya, yb); }
  // A wall's foot: { seg: [[left, right], ...] the level it shows from at the ends of each piece, lo, hi, flat }
  function foot(F, len, from) {
    var n = Math.max(1, Math.round(len / 2.2)), S = [], L = { seg: [], lo: 1e9, hi: -1e9, flat: true }, i, a, b, c, d, k;
    for (i = 0; i <= n * 3; i++) { a = from != null ? from : low(F, M.clamp(-len / 2 + len * i / (n * 3), 0.12 - len / 2, len / 2 - 0.12), 0.3); S.push(a); L.lo = Math.min(L.lo, a); L.hi = Math.max(L.hi, a); }
    for (i = 0; i < n; i++) {
      a = S[i * 3]; b = S[i * 3 + 1]; c = S[i * 3 + 2]; d = S[i * 3 + 3];
      if (Math.max(a, b, c, d) - Math.min(a, b, c, d) > 2.2) a = d = Math.min(a, b, c, d);   // a neighbour covers a part of the piece
      else { k = Math.min(0, b - (2 * a + d) / 3, c - (a + 2 * d) / 3); a += k; d += k; }
      L.seg.push([a, d]);
    }
    L.flat = L.hi - L.lo < 0.35;
    return L;
  }

  // ------------------------------------------------------------------ second pass: drawing
  // (what climbs up them and grows on their roofs comes from one stream for all. moved: [x, z, n] of a house that stands
  // on other ground than it did when that was dealt out, n the numbers it took then: it gets a stream of its own, and
  // every house after it keeps what it had)
  K.raiseHouses = function (moved) {
    K.keepDraws(0, function () {
      K.H.forEach(function (H) { var m = (moved || []).filter(function (q) { return Math.hypot(q[0] - H.x, q[1] - H.z) < 0.1; })[0]; if (m) K.keepDraws(m[2], function () { raise(H); }); else raise(H); });
    }, 0.31);
    K.H = [];
  };
  function raise(H) {
    var q = hh(H, 20), o = H.o;
    H.S = {   // the house's manners: surrounds, shutters, window sizes
      edge: o.frames ? (q < 0.5 ? 2 : 3) : q < 0.36 ? 1 : q < 0.55 ? 2 : q < 0.73 ? 3 : 0, ww: 0.92 + hh(H, 21) * 0.24, wh: 1.45 + hh(H, 22) * 0.3, shut: hh(H, 23) < 0.84, col: C(o.shutter || K.SHUTTERS[0]),
      attic: hh(H, 24) < 0.4, head: hh(H, 25) < 0.16 ? 0.14 : 0, door: C(o.door || K.DOORS[Math.floor(M.hash2(H.x, H.z * 3) * K.DOORS.length)]), log: H.floors > 2 && !o.plain && hh(H, 26) < 0.24, cor: hh(H, 27)
    };
    H.parts.forEach(function (P) { part(H, P); });
  }
  function frames(H, P) {
    var c = H.c, s = H.s, F = [faceFrame(P.x, P.z, c, s, 0, P.d / 2, 0, 1), faceFrame(P.x, P.z, c, s, 0, -P.d / 2, 0, -1), faceFrame(P.x, P.z, c, s, P.w / 2, 0, 1, 0), faceFrame(P.x, P.z, c, s, -P.w / 2, 0, -1, 0)];
    F[0].fyaw = H.yaw; F[1].fyaw = H.yaw + Math.PI; F[2].fyaw = H.yaw + Math.PI / 2; F[3].fyaw = H.yaw - Math.PI / 2;
    return F;
  }
  // how light a wall is at height y above a foot at g: grimy at the bottom, a little lighter all the way up to the eaves
  function lit(H, y, g) { return (0.87 + 0.13 * M.clamp((y - H.y0) / (H.top - H.y0), 0, 1)) * (0.82 + 0.18 * M.clamp((y - g) / 1.3, 0, 1)); }
  var c0 = new T.Color(), c1 = new T.Color(), c2 = new T.Color(), c3 = new T.Color();
  function strip(bk, H, P, F, u0, u1, a0, a1, b0, b1, g0, g1) {
    var o = P.uo;
    B.quad(bk, fp(F, u0, a0, 0), fp(F, u1, a1, 0), fp(F, u1, b1, 0), fp(F, u0, b0, 0), [u0 / 3 + o, a0 / 3, u1 / 3 + o, a1 / 3, u1 / 3 + o, b1 / 3, u0 / 3 + o, b0 / 3],
      c0.copy(P.wall).multiplyScalar(lit(H, a0, g0)), c1.copy(P.wall).multiplyScalar(lit(H, a1, g1)), c2.copy(P.wall).multiplyScalar(lit(H, b1, g1)), c3.copy(P.wall).multiplyScalar(lit(H, b0, g0)));
  }
  // (on Low, pieces whose foot runs on in one line are drawn as one: a wall stands 0.45 m in the ground)
  function runsOn(S, i, j) {
    for (var a = S[i][0], b = S[j][1], k = i; k < j; k++) { var y = a + (b - a) * (k + 1 - i) / (j + 1 - i); if (Math.abs(S[k][1] - y) > 0.25 || Math.abs(S[k + 1][0] - y) > 0.25) return false; }
    return true;
  }
  function wall(H, P, F, len, L, yt) {
    var bk = B.bucket(P.mat, F.x, F.z, 'shell'), n = L.flat ? 1 : L.seg.length, sink = P.from != null ? 0 : 0.45, i, j;
    for (i = 0; i < n; i = j) {
      for (j = i + 1; B.lite && j < n && runsOn(L.seg, i, j);) j++;
      var u0 = -len / 2 + len * i / n, u1 = -len / 2 + len * j / n, g0 = L.flat ? L.lo : L.seg[i][0], g1 = L.flat ? L.lo : L.seg[j - 1][1], dirt = P.from != null ? -99 : 0;
      if (Math.min(g0, g1) > yt - 0.05) continue;
      var m0 = Math.min(yt, g0 + 1.3), m1 = Math.min(yt, g1 + 1.3);
      strip(bk, H, P, F, u0, u1, Math.min(g0, yt) - sink, Math.min(g1, yt) - sink, m0, m1, g0 + dirt, g1 + dirt);
      if (m0 < yt || m1 < yt) strip(bk, H, P, F, u0, u1, m0, m1, yt, yt, g0 + dirt, g1 + dirt);
    }
  }
  // far off, a wall is one rectangle with its windows painted on
  function farWall(H, P, F, len, L, blank) {
    var y = L.lo - 0.4, n = Math.max(1, Math.round(len / 3.3)), v0 = (y - H.y0) / FH, v1 = (P.top - H.y0) / FH;
    fq(blank ? 'aged' : 'facade', F, -len / 2, len / 2, y, P.top, c0.copy(P.wall).multiplyScalar(0.76), 0, blank ? [0, y / 3, len / 3, y / 3, len / 3, P.top / 3, 0, P.top / 3] : [0, v0, n, v0, n, v1, 0, v1], 'far', c1.copy(P.wall));
  }
  function fbox(mat, F, u, y, w, h, dep, colr, cls, o, more) {   // a box on a face: centre u, foot y, standing dep out from o
    var p = fp(F, u, y, (o || 0) + dep / 2), q = { col: colr, ao: 0, cls: cls || 'detail', noBack: B.lite && !o }; for (var k in more) q[k] = more[k];
    B.box(mat, p.x, y, p.z, w, h, dep, F.fyaw, q);
  }
  K.fbox = fbox;

  function part(H, P) {
    var o = H.o, S = H.S, F = frames(H, P), len = [P.w, P.w, P.d, P.d], L = [], f, open = P.roof === 'flat' || P.roof === 'terrace';
    P.uo = Math.floor(hh(H, 30) * 9) / 3; P.mean = RP.MTDEF[P.mat].mean;
    P.rail = P.roof === 'terrace' && hh(H, 31) < 0.5; P.par = open ? (P.rail ? 0.24 : P.roof === 'terrace' ? 0.95 : 0.55 + hh(H, 32) * 0.4) : P.roof === 'dome' ? 0.45 : 0;
    for (f = 0; f < 4; f++) L[f] = foot(F[f], len[f], P.from);
    // on a steep slope the whole foot is stone, up to just under the ground floor, on every side alike: a plastered wall
    // that runs down to a point over a cliff looks cut out of paper
    var fall = P.from == null && !o.plain ? H.y0 - Math.min(L[0].lo, L[1].lo, L[2].lo, L[3].lo) : 0, tip = Math.max(L[2].hi - L[2].lo, L[3].hi - L[3].lo, L[0].hi - L[0].lo);
    P.stone = fall > 3 && !o.back && (tip > 5.5 || hh(H, 35) < 0.42) ? H.y0 - 0.45 : null;
    for (f = 0; f < 4; f++) {
      if (L[f].lo > P.top + P.par - 0.1) continue;   // nothing of it shows
      wall(H, P, F[f], len[f], L[f], P.top + (L[f].lo > P.top + 0.4 ? 0 : P.par));
      farWall(H, P, F[f], len[f], L[f], len[f] < 2.4 || L[f].lo > P.top - 2.6);
      if (P.from == null && !(f === 1 && o.back)) footing(H, P, F[f], len[f], L[f]);
      openings(H, P, F[f], f, len[f], L[f]);
    }
    trims(H, P, F, len, L);
    roof(H, P, F, len, L);
    if (!o.plain && P.from == null) dressing(H, P, F, L);
  }

  // Where the ground falls away under a house, its foot is a battered base of rubble; along a level street, a stone skirting
  function footing(H, P, F, len, L) {
    var i, n = L.seg.length, drop = H.y0 - L.lo;
    if (P.stone != null ? drop > 0.8 : drop > 2 && hh(H, 33) < 0.6 && L.lo < P.top - 4) {
      var top = P.stone != null ? P.stone : L.lo + M.clamp(drop * 0.5, 1.1, 2.6), bk = B.bucket('rubble', F.x, F.z, 'shell'), col = C('#cfc6b6'), T0 = 0.05, k = P.stone != null ? 0.07 : 0.13;
      for (i = 0; i < n; i++) {
        var a = L.seg[i][0], b = L.seg[i][1]; if (Math.min(a, b) > top - 0.2) continue;
        var u0 = -len / 2 + len * i / n, u1 = u0 + len / n, y0 = Math.min(a, top) - 0.5, y1 = Math.min(b, top) - 0.5, o0 = T0 + (top - y0) * k, o1 = T0 + (top - y1) * k;
        var e0 = i ? 0 : 1, e1 = i < n - 1 ? 0 : 1;   // (the ends lean out too, to meet the next face's)
        B.quad(bk, fp(F, u0 - e0 * o0, y0, o0), fp(F, u1 + e1 * o1, y1, o1), fp(F, u1 + e1 * T0, top, T0), fp(F, u0 - e0 * T0, top, T0), [u0 / 2, y0 / 2, u1 / 2, y1 / 2, u1 / 2, top / 2, u0 / 2, top / 2], c0.copy(col).multiplyScalar(0.8), c0, col, col);
        fbox('stone', F, (u0 + u1) / 2, top, len / n + (e0 + e1) * 0.08, 0.1, 0.1, STONE, 'detail', 0, { uvs: 1.5 });
      }
      L.base = top; if (!H.o.back) P.base = Math.max(P.base || -1e9, top);   // (no windows in it: on any side, but for a house with a street behind it as well)
    }
  }
  function skirting(H, F, len, L, y0, gaps) {
    if (H.o.noPlinth || !L.flat || Math.abs(L.lo - y0) > 0.5) return;
    var u = -len / 2 - 0.045, h = 0.62 + hh(H, 34) * 0.4, col = C(H.o.plinth || '#cfc5b5'), g = gaps.sort(function (a, b) { return a[0] - b[0]; }).concat([[len / 2 + 0.045, 1e9]]);
    g.forEach(function (q) { if (q[0] - u > 0.06) fbox('stone', F, (u + q[0]) / 2, y0 - 0.1, q[0] - u, h + 0.1, 0.045, col, 'detail', 0, { uvs: 1.6, ao: 0.2 }); u = Math.max(u, q[1]); });
  }

  // ------------------------------------------------------------------ windows and doors
  function openings(H, P, F, f, len, L) {
    var o = H.o, S = H.S, rooms = P.from != null, second = f === 1 && o.back && !rooms, street = (f === 0 && !P.rear && !rooms) || second, view = f === 0 || second || rooms || (f === 1 && L.lo < H.y0 - 2.4), n, sp, b, k, u, gy;
    if (len < 2.2 || L.lo > P.top - 1.7) return;
    n = Math.max(1, Math.round(len / (view ? 3.2 : 3.6))); sp = len / n;
    var door = street && P.main && !o.noDoor ? Math.floor(n / 2) : -1, seed = P.i * 37 + f * 11, topF = P.F - 1, gaps = [];
    // the street front's ground floor: its storey, where it stands, how high it is
    var s0 = second ? Math.floor((L.lo - H.y0) / FH + 0.25) : 0; if (second && level(H, s0 + 1) - L.lo < 2.2) s0++;
    var y0 = second ? L.lo : H.y0, gh = level(H, s0 + 1) - y0, up = second ? s0 : 0;
    function hb(b, k, q) { return M.hash2(H.x * 1.31 + seed + b * 13.7 + q * 3.3, H.z * 0.77 + k * 7.1 - q); }
    function shade(y) { var c = P.wall.clone().multiplyScalar(lit(H, y, L.lo)); c.r *= P.mean[0]; c.g *= P.mean[1]; c.b *= P.mean[2]; return c; }
    function put(kind, u, y, w, h, q) { q.wall = shade(y + h / 2); O.add(F, u, y, w, h, kind, q); if (kind === 'door' || kind === 'shop' || kind === 'gate') { q = fp(F, u, 0, 0.9); K.occMark(q.x, q.z, w + 0.7, 1.8, F.fyaw, 0); } if (street && y < y0 + 0.5) gaps.push([u - w / 2 - (q.edge ? 0.2 : 0.02), u + w / 2 + (q.edge ? 0.2 : 0.02)]); }
    // one window; type: 'small', 'french', 'grille' or ''. Returns whether there was room for it
    function win(b, k, u, type, edge) {
      var fy = level(H, k), fh = level(H, k + 1) - fy, small = type === 'small', french = type === 'french', bars = type === 'grille', w = small ? 0.62 : S.ww, h = small ? 0.74 : S.wh, sill = small ? 1.42 : french ? 0.05 : 0.95, q = hb(b, k, 3);
      if (french) h = 2.3; else if (S.attic && k === topF && k > 1) { h = Math.min(h, 1.12); }
      h = Math.min(h, fh - 0.42 - sill); if (h < 0.5) return false;
      var rise = o.arched && k === topF && k > 0 && !small ? w * 0.48 : small || bars ? 0 : S.head, y = fy + sill, leaf = Math.min(w / 2, (sp - w) / 2 - 0.12), shut = small || bars || !S.shut || leaf < 0.26 ? 0 : q < 0.13 ? 2 : q < 0.2 && !french ? 3 : 1;
      if ((L.base && y < L.base + 0.15) || (P.base && y < P.base + 0.15)) return false;
      if (!room(F, u, w / 2 + 0.1, 0.4, y - 0.12, y + h)) return false;
      if (!free(F, u, 1.6, y, y + h) && q < 0.62) return false;   // (an alley's other wall)
      if (shut === 1 && !room(F, u, w / 2 + leaf, 0.12, y, y + h)) shut = 0;
      put(french ? 'french' : bars ? 'grille' : 'window', u, y, w, h, { rise: rise, shut: shut, edge: edge == null ? (small && S.edge === 2 ? 1 : S.edge) : edge, sill: !french, col: S.col, leaf: leaf > 0.26 ? leaf : w / 2 });
      if (view && !small && !french && !bars && k > up && k < 4 && !o.plain && hb(b, k, 5) < 0.12) { var p = fp(F, u, 0, 0.13); K.planter(p.x, y - 0.02, p.z, F.fyaw); }
      return true;
    }
    for (b = 0; b < n; b++) {
      u = -len / 2 + sp * (b + 0.5); gy = P.from != null ? P.from : low(F, u, 0.45);
      var bal = view && !rooms && hb(b, 0, 1) < (o.balc == null ? 0.36 : o.balc), k0 = rooms ? 0 : Math.floor((gy - H.y0) / FH + 0.25);
      for (k = k0; k < P.F; k++) {
        var fy = level(H, k), fh = level(H, k + 1) - fy, h2 = hb(b, k, 2);
        if (street && k === s0) { ground(b, u); continue; }
        if (street && k < s0) continue;
        if (o.deck && f === 0 && k === 1) { win(b, k, u, 'french'); continue; }
        if (Math.abs(fy - gy) < 0.35 && !rooms) {   // a door out onto a roof, or a window by the ground
          if (f === 0 && P.rear) win(b, k, u, b === Math.floor(n / 2) || hb(b, k, 4) < 0.4 ? 'french' : ''); else if (h2 < 0.7) win(b, k, u, 'grille');
          continue;
        }
        if (S.log && k === P.F - 1 && k > 0 && view && P.roof !== 'terrace' && fh > 2.7) {   // the top floor is an open gallery
          var lw = Math.min(2.1, sp - 0.75);
          if (room(F, u, lw / 2, 0.5, fy, fy + 2.3)) { put('loggia', u, fy + 0.12, lw, Math.min(2.45, fh - 0.5), { rise: lw * 0.42, edge: 0, col: S.col, deep: 1.4 }); continue; }
        }
        if (view) {
          if (bal && k > up && fh > 2.6 && hb(b, k, 6) < 0.8 && room(F, u, S.ww / 2 + 0.6, 0.9, fy - 0.25, fy + 2.1)) { if (win(b, k, u, 'french')) K.balcony(F, u, fy + 0.02, S.ww + Math.min(1.5, sp - S.ww - 0.5)); continue; }
          win(b, k, u, h2 < 0.05 ? 'small' : '');
        } else if (h2 < 0.7) win(b, k, u, h2 < 0.24 ? 'small' : fy - gy < 1.6 && k < 2 ? 'grille' : '');
      }
      // a store under the house, where the slope uncovers its foot
      if (!street && P.from == null && H.y0 - gy > 0.6 && level(H, k0 + 1) - gy > 2.9 && hb(b, 0, 7) < 0.3 && Math.abs(low(F, u - 0.9, 0.45) - low(F, u + 0.9, 0.45)) < 0.4 && room(F, u, 1, 0.8, gy + 0.35, gy + 2.2)) put('gate', u, gy - 0.12, 1.7, 2.35, { rise: 0.55, edge: 3, col: C(K.DOORS[Math.floor(hb(b, 0, 8) * K.DOORS.length)]) });
    }
    if (street) skirting(H, F, len, L, y0, gaps);

    // the street floor: the front door in the middle, shops, else windows behind bars
    function ground(b, u) {
      var shop = second ? b !== door : o.shop != null && o.shop !== false, y0 = H.y0, gh = level(H, s0 + 1) - y0;
      if (second) { y0 = L.flat ? L.lo : Math.max(low(F, u - 1.1, 0.5), low(F, u + 1.1, 0.5)); gh = level(H, s0 + 1) - y0; }   // (along a sloping street each opening has its own level)
      if (b === door) {
        var w = Math.min(1.18 + hh(H, 40) * 0.3, sp - 0.7), rise = hh(H, 41) < 0.55 ? w * 0.48 : 0, h = Math.min(2.25 + rise * 0.9 + hh(H, 42) * 0.2, gh - 0.2), p, gd;
        if (!room(F, u, w / 2, 0.4, y0 + 0.5, y0 + 2)) return;
        put('door', u, y0, w, h, { rise: rise, edge: 3, col: S.door });
        gd = fp(F, u, 0, 0.75); gd = low(F, u, 0.75);   // a step or two where the street is lower than the floor
        if (y0 - gd > 0.14) { p = fp(F, u, 0, 0.45); B.box('stone', p.x, gd - 0.2, p.z, w + 0.7, y0 - gd + 0.2, 0.9, F.fyaw, { col: STONE, cls: 'detail', uvs: 1.2 }); }
        if (o.lamp !== false && hh(H, 43) < 0.7) K.wallLamp(F, u + w / 2 + 0.55, y0 + 2.05);
        return;
      }
      if (shop) {
        var sw = Math.min(2.7, sp - 0.55), si = (typeof o.shop === 'number' ? o.shop : Math.floor(M.hash2(H.x * 1.7, H.z * 0.9) * 16)) + b, sh = Math.min(2.65, gh - (second ? 0.2 : 0.65)), uv = RP.MapTex.signUV(si), ar = hh(H, 44) < 0.4 ? 0.36 : 0, bw = Math.min(sw, 2.3) / 2;
        if (sw < 1.2 || !room(F, u, sw / 2, 0.4, y0 + 0.5, y0 + 2)) return;
        if (second && !L.flat && y0 - low(F, u - sw / 2, 0.5) > 0.06) fbox('stone', F, u, L.lo - 0.3, sw + 0.3, y0 - L.lo + 0.3, 0.32, STONE, 'detail', 0, { uvs: 1.2 });   // (its step)
        put('shop', u, y0, sw, sh, { sells: RP.MapTex.SELLS[si % 16], rise: ar, edge: 3, col: hb(b, 0, 9) < 0.5 ? S.door : S.col });
        fq('sign', F, u - bw, u + bw, y0 + sh + 0.24, y0 + sh + 0.66, WHITE, 0.07, [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]]);
        if (o.awning !== false && hb(b, 0, 10) < 0.7) K.awning(F, u, y0 + sh - 0.05, sw + 0.3, 1.25, si % 4);
        return;
      }
      if (!second) win(b, 0, u, 'grille');
    }
  }

  // ------------------------------------------------------------------ cornices, courses, corners
  function band(H, P, y, h, out, cls, under) { B.box('stucco', P.x, y, P.z, P.w + out * 2, h, P.d + out * 2, H.yaw, { col: TRIM, ao: 0.1, uvs: 3, cls: cls, bottom: !!under }); }
  function trims(H, P, F, len, L) {
    var S = H.S, o = H.o, k, sd;
    if (S.cor < 0.42 || P.roof === 'tile') band(H, P, P.top - 0.2, 0.2, 0.16, 'shell', true);
    else if (S.cor < 0.74) { band(H, P, P.top - 0.24, 0.13, 0.09, 'detail', true); band(H, P, P.top - 0.11, 0.13, 0.2, 'shell', true); }
    else band(H, P, P.top - 0.06, 0.1, 0.05, 'detail', true);
    if (P.from != null) return;
    if (P.F > 2 && !P.rear && hh(H, 46) < 0.55) band(H, P, level(H, 1) - 0.1, 0.12, 0.05, 'detail');
    if (!P.rear && !o.plain && hh(H, 47) < 0.2 && L[0].lo < H.y0 + 0.5) for (sd = -1; sd <= 1; sd += 2) fbox('stucco', F[0], sd * (P.w / 2 - 0.17), H.y0, 0.36, P.top - H.y0 - 0.2, 0.05, TRIM, 'detail', 0, { uvs: 3 });
    if (!P.rear && !o.plain && M.hash2(H.x * 1.9, H.z * 0.3) < 0.45 && L[0].lo < H.y0 + 0.5) {   // the rainwater pipe
      k = P.w / 2 - 0.2; var pc = C(hh(H, 48) < 0.5 ? '#8a6a52' : '#8f8a80');
      fbox('paint', F[0], k, H.y0 + 0.25, 0.085, P.top - H.y0 - 0.5, 0.085, pc, 'detail', 0.03); fbox('paint', F[0], k, P.top - 0.42, 0.2, 0.18, 0.17, pc, 'detail', 0);
    }
  }

  // ------------------------------------------------------------------ roofs
  var DISC = null;
  function roof(H, P, F, len, L) {
    var o = H.o, y = P.top, r = P.roof, i, f, n, w = P.w, d = P.d, c = H.c, s = H.s, q = hh(H, 50 + P.i), a, b, e, m;
    function flat(mat, col) { B.quad(B.bucket(mat, P.x, P.z, 'shell'), fp(F[0], -w / 2, y, 0), fp(F[0], w / 2, y, 0), fp(F[1], -w / 2, y, 0), fp(F[1], w / 2, y, 0), [0, 0, w / 3, 0, w / 3, d / 3, 0, d / 3], col); }
    B.quad(B.bucket('aged', P.x, P.z, 'far'), fp(F[0], -w / 2, y, 0), fp(F[0], w / 2, y, 0), fp(F[1], -w / 2, y, 0), fp(F[1], w / 2, y, 0), [0, 0, 1, 0, 1, 1, 0, 1], r === 'tile' ? C('#c47a52') : r === 'flat' || r === 'terrace' ? Cv('#cfc3b0', 0.9) : Cv('#efe9dc', 0.95));
    if (r === 'flat' || r === 'terrace') {
      flat('paving', Cv(q < 0.4 ? '#c98f6c' : q < 0.7 ? '#c9b6a2' : '#d9d2c4', 0.92));
      var on = L.map(function (l) { return l.lo < y + 0.4; }), t = 0.22, h = P.par;   // a wall round it, but not against a higher house
      for (f = 0; f < 4; f++) {
        if (!on[f]) continue;
        a = -len[f] / 2 + (on[ENDS[f][0]] ? t : 0); b = len[f] / 2 - (on[ENDS[f][1]] ? t : 0); e = B.bucket(P.mat, P.x, P.z, 'detail');
        B.quad(e, fp(F[f], b, y, -t), fp(F[f], a, y, -t), fp(F[f], a, y + h, -t), fp(F[f], b, y + h, -t), [0, 0, (b - a) / 3, 0, (b - a) / 3, h / 3, 0, h / 3], c0.copy(P.wall).multiplyScalar(0.86), c0, P.wall, P.wall);
        fbox('stucco', F[f], (a + b) / 2 + ((on[ENDS[f][1]] ? t : 0) - (on[ENDS[f][0]] ? t : 0)) / 2, y + h - 0.02, len[f] + 0.06, 0.07, t + 0.06, TRIM, 'detail', -t - 0.03, { uvs: 3, noEnds: B.lite });
        if (P.rail) { a = fp(F[f], -len[f] / 2 + 0.1, 0, -0.1); b = fp(F[f], len[f] / 2 - 0.1, 0, -0.1); K.railing(a.x, a.z, y + h + 0.05, b.x, b.z, y + h + 0.05, { h: 0.78, noCol: true }); }
      }
      if (!o.plain && P.from == null) clutter(H, P, F);
    } else if (r === 'vault') {   // barrel vaults front to back, the classic roof of the coast
      if (!DISC) DISC = new T.CircleGeometry(0.5, B.lite ? 10 : 24, 0, Math.PI);   // (as many steps as the vault)
      n = M.clamp(Math.round(w / 4.4), 1, 4); var vw = w / n, vr = Math.min(vw * 0.34, 1.6), vc = Cv(q < 0.6 ? '#efe9dd' : '#d6cdbd', 0.97);
      for (i = 0; i < n; i++) {
        m = -w / 2 + vw * (i + 0.5); a = fp(F[0], m, y, 0); b = fp(F[1], -m, y, 0);
        K.vault('stucco', P.x + m * c, y, P.z - m * s, H.yaw, vw, vr, d + 0.12, vc);
        B.geo(P.mat, DISC, a.x, y, a.z, H.yaw, vw, vr * 2, 1, P.wall, { cls: 'shell', uScale: vw / 3, vScale: vr / 3 });
        B.geo(P.mat, DISC, b.x, y, b.z, H.yaw + Math.PI, vw, vr * 2, 1, P.wall, { cls: 'shell', uScale: vw / 3, vScale: vr / 3 });
      }
    } else if (r === 'dome') {   // a low whitewashed dome on a drum, a wall round the roof
      flat('stucco', Cv('#e6dfd0', 0.93)); a = Math.min(w, d) * 0.72; vc = Cv('#f1ece1', 0.97);
      B.geo('stucco', B.geos.cyl, P.x, y, P.z, H.yaw, a + 0.3, 0.5, a + 0.3, vc, { uvs: 1, uScale: 6, vScale: 0.2, cls: 'shell' });
      B.geo('stucco', B.geos.hemi, P.x, y + 0.5, P.z, H.yaw, a, a * 0.62, a, vc, { uScale: 5, vScale: 2, cls: 'shell' });
      B.geo('stucco', B.geos.cyl8, P.x, y + 0.45 + a * 0.31, P.z, H.yaw, 0.34, 0.42, 0.34, vc, { cls: 'detail' });
      for (f = 0; f < 4; f++) if (L[f].lo < y + 0.3) { B.quad(B.bucket(P.mat, P.x, P.z, 'detail'), fp(F[f], len[f] / 2, y, -0.2), fp(F[f], -len[f] / 2, y, -0.2), fp(F[f], -len[f] / 2, y + 0.45, -0.2), fp(F[f], len[f] / 2, y + 0.45, -0.2), [0, 0, 2, 0, 2, 0.15, 0, 0.15], P.wall); fbox('stucco', F[f], 0, y + 0.43, len[f] + 0.06, 0.06, 0.26, TRIM, 'detail', -0.23, { uvs: 3 }); }
    } else {
      B.box('wood', P.x, y - 0.02, P.z, w + 0.62, 0.06, d + 0.62, H.yaw, { col: C('#8a6d52'), ao: 0, uvs: 0.8, cls: 'shell', bottom: true });
      B.geo('roof', K.hipGeo(w + 0.7, d + 0.7, Math.min(w, d) * 0.3), P.x, y + 0.03, P.z, H.yaw, 1, 1, 1, WHITE, { cls: 'shell' });
      if (!o.plain && q < 0.7) chimney(P.x + w * 0.24 * c + d * 0.12 * s, y + Math.min(w, d) * 0.1, P.z - w * 0.24 * s + d * 0.12 * c, H.yaw, P, 1.5);
    }
  }
  // a stack with a little roof on four feet
  function chimney(x, y, z, yaw, P, h) {
    var c = Math.cos(yaw), s = Math.sin(yaw), i, a, b;
    B.box(P.mat, x, y, z, 0.62, h, 0.62, yaw, { col: P.wall, uvs: 3, cls: 'shell' }); B.box('stucco', x, y + h, z, 0.76, 0.08, 0.76, yaw, { col: TRIM, ao: 0, cls: 'detail', bottom: true });
    if (!B.lite) for (i = 0; i < 4; i++) { a = i % 2 ? 0.27 : -0.27; b = i < 2 ? 0.27 : -0.27; B.box('stucco', x + a * c + b * s, y + h + 0.08, z - a * s + b * c, 0.13, 0.24, 0.13, yaw, { col: TRIM, ao: 0, cls: 'detail', noTop: true }); }
    B.box('stucco', x, y + h + 0.08, z, B.lite ? 0.54 : 0.36, 0.24, B.lite ? 0.54 : 0.36, yaw, { col: C('#4a4038'), ao: 0, cls: 'detail', noTop: true });
    B.geo('roof', K.hipGeo(0.86, 0.86, 0.24), x, y + h + 0.32, z, yaw, 1, 1, 1, WHITE, { cls: 'detail' });
  }
  // life on a roof terrace: chimneys, a stair head, pots, a pergola, a water tank, an aerial, washing
  function clutter(H, P, F) {
    var w = P.w, d = P.d, y = P.top, h = hh(H, 60 + P.i), h2 = hh(H, 64 + P.i), c = H.c, s = H.s, p, i;
    function at(lx, lz) { return { x: P.x + lx * c + lz * s, z: P.z - lx * s + lz * c }; }
    if (P.roof === 'terrace') {
      if (d > 2.1 && w > 3.4 && h < 0.3) K.pergola(P.x, P.z, w * 0.72, d * 0.72, y, H.yaw, { h: 2.25, noCol: true });
      for (i = -1; i <= 1; i += 2) if (hh(H, 68 + i) < 0.62) { p = at(i * (w / 2 - 0.6), d / 2 - 0.62); K.planter(p.x, y, p.z, 0, { pot: true, far: true }); }
      if (h > 0.72) line(at(-w * 0.36, 0), at(w * 0.36, 0), y);
      return;
    }
    if (w < 3 || d < 2.6) return;
    if (h2 < 0.62) { p = at(w * 0.3, -d * 0.22); chimney(p.x, y, p.z, H.yaw, P, 1.15); }
    if (h < 0.2 && w > 4.5 && d > 4.5) {   // the head of the stairs, with its door
      p = at(-w * 0.2, -d * 0.18); B.box(P.mat, p.x, y, p.z, 2.0, 2.3, 2.2, H.yaw, { col: P.wall, uvs: 3, cls: 'shell' }); B.box('stucco', p.x, y + 2.3, p.z, 2.2, 0.12, 2.4, H.yaw, { col: TRIM, ao: 0, cls: 'detail', bottom: true });
      var G = faceFrame(p.x, p.z, c, s, 0, 1.1, 0, 1), k = P.wall.clone().multiplyScalar(0.95); k.r *= P.mean[0]; k.g *= P.mean[1]; k.b *= P.mean[2]; G.fyaw = H.yaw; O.add(G, 0.2, y, 0.85, 1.95, 'door', { edge: 0, col: H.S.door, wall: k });
    } else if (h < 0.4 && w > 5 && d > 5) K.pergola(P.x, P.z, w * 0.5, d * 0.5, y, H.yaw, { h: 2.2, noCol: true });
    else if (h < 0.52) { p = at(-w * 0.24, -d * 0.24); B.box('metal', p.x, y, p.z, 1.0, 0.25, 1.0, H.yaw, { col: C('#6b6a68'), cls: 'detail', ao: 0 }); B.geo('paint', B.geos.cyl, p.x, y + 0.25, p.z, 0, 1.05, 1.15, 1.05, C('#cfd3d4'), { cls: 'detail' }); }
    else if (h < 0.7) line(at(-w * 0.3, d * 0.1), at(w * 0.28, d * 0.1), y);
    if (h2 > 0.45) for (i = -1; i <= 1; i += 2) { p = at(i * w * 0.36, d * 0.33); K.planter(p.x, y, p.z, 0, { pot: true, far: true, green: i > 0 }); }
    if (h > 0.6) { p = at(-w * 0.32, -d * 0.3); B.box('metal', p.x, y, p.z, 0.03, 2.2, 0.03, H.yaw, { col: C('#55524e'), cls: 'detail', ao: 0 }); for (i = 0; i < 3; i++) B.box('metal', p.x, y + 1.75 + i * 0.17, p.z, 0.8 - i * 0.18, 0.018, 0.018, H.yaw + 0.6, { col: C('#55524e'), cls: 'detail', ao: 0 }); }
  }
  // Washing on a line: sheets, towels, shirts and trousers, their folds growing toward the hem (they move in the wind: the
  // 'washing' material). Each garment is a shape a line's own hash picks, w metres wide, hanging from y 0
  var GARM = null, WASH = [['#f2efe8', '#ece4d4', '#f2efe8', '#b3c4d4', '#f2efe8'], ['#bf6a50', '#4c8283', '#d2a04a', '#e9e2d0', '#40566e'], ['#f2efe8', '#9db8cf', '#34495f', '#ad4a40', '#d9d2c2'], ['#4d6279', '#8c7f68', '#3c4046', '#b9ab90']];
  function garments() {
    if (GARM) return GARM;
    return (GARM = K.quiet(function () {
      function sm(a, b, x) { return M.smooth(M.clamp((x - a) / (b - a), 0, 1)); }
      function make(w, parts) {   // parts: [across, down, f(u, v) -> [x, y, z]]
        var pos = [], uv = [], idx = [];
        parts.forEach(function (p) {
          var nu = p[0], nv = p[1], o = pos.length / 3, i, j, q;
          for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { q = p[2](i / nu, j / nv); pos.push(q[0], q[1], q[2]); uv.push(q[0], -q[1]); }
          for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { q = o + j * (nu + 1) + i; idx.push(q, q + nu + 1, q + nu + 2, q, q + nu + 2, q + 1); }
        });
        var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
        return { g: g, w: w };
      }
      function fold(x, v, a, k, p) { return a * (0.18 + 0.82 * v) * (Math.sin(x * k + p + v * 0.8) + 0.35 * Math.sin(x * k * 2.3 + p * 2)); }
      var lo = B.lite; function hung(w, h, spans, a, k, p) { return function (u, v) { var x = (u - 0.5) * w; return [x * (1 - 0.05 * v), -v * h - 0.04 * Math.abs(Math.sin(u * Math.PI * spans)) * (1 - v * 0.8), 0.014 + fold(x, v, a, k, p)]; }; }
      return [
        [make(1.4, lo ? [[6, 2, hung(1.4, 1.3, 3, 0.05, 9, 0.4)]] : [[12, 4, hung(1.4, 1.3, 3, 0.05, 9, 0.4)], [8, 2, function (u, v) { var q = hung(1.36, 0.62, 3, 0.03, 7, 2)(1 - u, v); q[2] = -q[2] - 0.01; return q; }]]), make(1.1, [[lo ? 5 : 10, lo ? 2 : 4, hung(1.1, 1.05, 2, 0.045, 11, 1.7)]])],
        [make(0.52, [[lo ? 3 : 5, lo ? 1 : 4, hung(0.52, 0.98, 1, 0.026, 13, 0.3)]]), make(0.44, [[lo ? 2 : 4, lo ? 1 : 3, hung(0.44, 0.62, 1, 0.022, 14, 2.2)]])],
        [make(0.8, [   // a shirt pegged by its shoulders
          [lo ? 2 : 6, lo ? 2 : 5, function (u, v) { var x = (u - 0.5) * (0.5 + 0.06 * v); return [x, -v * 0.68 - 0.07 * (1 - v) * Math.max(0, 1 - Math.abs(u - 0.5) * 5) - 0.02 * Math.abs(u - 0.5) * (1 - v), 0.012 + fold(x, v, 0.022, 15, 0.8)]; }],
          [lo ? 1 : 2, lo ? 1 : 2, function (u, v) { return [0.24 + u * 0.13 - v * 0.02 * u, -0.01 - u * 0.21 - v * (0.2 - u * 0.05), 0.012 + 0.03 * Math.sin(u * 3 + v)]; }],
          [lo ? 1 : 2, lo ? 1 : 2, function (u, v) { return [-0.37 + u * 0.13 + v * 0.02 * (1 - u), -0.22 + u * 0.21 - v * (0.15 + u * 0.05), 0.012 + 0.03 * Math.sin(u * 2.4 + v + 1)]; }]
        ])],
        [make(0.5, [   // trousers by the waist
          [lo ? 2 : 4, lo ? 1 : 2, function (u, v) { var x = (u - 0.5) * 0.42; return [x, -v * 0.27, 0.012 + fold(x, v, 0.014, 16, 0.2)]; }],
          [lo ? 1 : 3, lo ? 1 : 4, function (u, v) { var x = lerp(-0.21, -0.004, u); return [x * (1 - 0.12 * v) - 0.012 * v, -0.27 - v * 0.74, 0.012 + fold(x, 0.3 + v * 0.7, 0.018, 21, 0.2)]; }],
          [lo ? 1 : 3, lo ? 1 : 4, function (u, v) { var x = lerp(0.004, 0.21, u); return [x * (1 - 0.12 * v) + 0.012 * v, -0.27 - v * 0.72, 0.012 + fold(x, 0.3 + v * 0.7, 0.018, 19, 1.4)]; }]
        ])]
      ];
    }));
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  // a washing line between two posts
  function line(a, b, y) {
    var L = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2, F = faceFrame((a.x + b.x) / 2, (a.z + b.z) / 2, Math.cos(yaw), Math.sin(yaw), 0, 0, 0, 1); F.fyaw = yaw;
    [a, b].forEach(function (p) { B.box('metal', p.x, y, p.z, 0.05, 1.95, 0.05, yaw, { col: C('#6b6a68'), cls: 'detail', ao: 0 }); });
    cloths(F, 0, y + 1.88, L, 0, L);
  }
  // u, y the middle of the line; len how much of it is hung with washing; out how far off the wall; whole: the line's own length
  function cloths(F, u, y, len, out, whole) {
    var G = garments(), rope = C('#9a948a'), W2 = (whole || len) / 2, sag = Math.min(0.16, W2 * 0.035), i, k, x = u - len / 2 + 0.08, n = 0, p;
    function at(v) { var t = (v - u) / W2; return y - sag * (1 - t * t); }
    for (i = 0; i < 4; i++) { var ua = u - W2 + W2 * i / 2, ub = ua + W2 / 2, m = (ua + ub) / 2; fbox('stone', F, m, (at(ua) + at(ub)) / 2 - 0.006, W2 / 2 + 0.02, 0.012, 0.012, rope, 'detail', out - 0.006, { noTop: B.lite, noEnds: B.lite }); }
    while (x < u + len / 2 - 0.3 && n < 14) {
      var a = M.hash2(x * 5.1 + F.x, y + F.z), b = M.hash2(y * 3.3 + x, x * 7.7), kind = a < 0.34 ? 0 : a < 0.62 ? 1 : a < 0.84 ? 2 : 3, g = G[kind][Math.floor(b * G[kind].length)], w = g.w * (0.92 + b * 0.16); n++;
      if (x + w > u + len / 2) { if (kind === 1) break; x += 0.05; g = G[1][1]; w = g.w; if (x + w > u + len / 2) break; kind = 1; }
      if (b > 0.93) { x += 0.4; continue; }
      p = fp(F, x + w / 2, at(x + w / 2) + 0.004, out); k = WASH[kind]; B.geo('washing', g.g, p.x, p.y, p.z, F.fyaw + (b < 0.5 ? Math.PI : 0), w / g.w, 1, 1, C(k[Math.floor(M.hash2(b * 91, a * 57) * k.length)]), { cls: 'detail' });
      x += w + 0.05 + a * 0.14;
    }
  }

  // ------------------------------------------------------------------ on the walls
  function dressing(H, P, F, L) {
    var o = H.o, x = H.x, z = H.z, p; if (P.rear || L[0].lo > H.y0 + 0.5) return;
    if (P.main && M.hash2(x * 1.3, z) < 0.32) K.climbers(F[0], P.w, H.y0, P.top, M.hash2(x, z * 2) < 0.6 ? 'boug' : 'ivy');
    if (P.main && P.F > 1 && M.hash2(x * 0.37, z * 2.9) < (o.laundry == null ? 0.22 : o.laundry)) K.laundry(F[0], (M.hash2(x, z) - 0.5) * P.w * 0.4, level(H, 1 + Math.floor(M.hash2(z, x) * (P.F - 1))) + 0.7, Math.min(3.4, P.w * 0.5));
    if (P.main && o.base != null && M.hash2(x * 5.1, z * 0.77) < 0.5) { p = fp(F[0], -P.w / 2 + 0.55, 0, 0.5); K.planter(p.x, H.y0, p.z, 0, { pot: true, door: true }); }
  }
  // a balcony: a slab on two brackets, an iron railing, sometimes a trough of flowers
  K.balcony = function (F, u, y, w) {
    var dep = 0.85, h = B.bucket('rail', F.x, F.z), iron = C('#242220'), a = fp(F, u - w / 2 + 0.03, y, dep - 0.04), b = fp(F, u + w / 2 - 0.03, y, dep - 0.04), a0 = fp(F, u - w / 2 + 0.03, y, 0), b0 = fp(F, u + w / 2 - 0.03, y, 0), sd, p;
    function up(p) { return new T.Vector3(p.x, y + 1, p.z); }
    fbox('stone', F, u, y - 0.1, w, 0.1, dep, C('#e2d9c9'), 'detail', 0, { bottom: true, uvs: 1.5 }); if (!B.lite) fbox('stone', F, u, y - 0.16, w - 0.1, 0.06, dep - 0.06, C('#d5cbba'), 'detail', 0, { noTop: true, bottom: true, uvs: 1.5 });
    for (sd = -1; sd <= 1; sd += 2) { if (!B.lite) fbox('stone', F, u + sd * (w / 2 - 0.28), y - 0.38, 0.13, 0.22, 0.34, C('#d5cbba'), 'detail', 0, { noTop: true, bottom: true }); fbox('stone', F, u + sd * (w / 2 - 0.28), y - (B.lite ? 0.3 : 0.27), 0.13, B.lite ? 0.2 : 0.11, B.lite ? 0.52 : 0.6, C('#d5cbba'), 'detail', 0, { noTop: true, bottom: true }); }
    B.quad(h, a, b, up(b), up(a), [0, 0, w, 0, w, 1, 0, 1], WHITE); B.quad(h, a0, a, up(a), up(a0), [0, 0, dep, 0, dep, 1, 0, 1], WHITE); B.quad(h, b, b0, up(b0), up(b), [0, 0, dep, 0, dep, 1, 0, 1], WHITE);
    fbox('metal', F, u, y + 0.98, w, 0.03, 0.05, iron, 'detail', dep - 0.065, { noEnds: B.lite }); if (!B.lite) for (sd = -1; sd <= 1; sd += 2) fbox('metal', F, u + sd * (w / 2 - 0.03), y + 0.98, 0.05, 0.03, dep - 0.04, iron, 'detail', 0);
    if (M.hash2(F.x + u * 3, F.z + y) < 0.5) { p = fp(F, u + (M.hash2(u, y) - 0.5) * w * 0.4, 0, dep - 0.2); K.planter(p.x, y, p.z, F.fyaw); }
  };
  // a striped awning sloping out from a face; variant 0..3 picks the cloth
  K.awning = function (F, u, y, w, out, variant) {
    var h = B.bucket('awning', F.x, F.z, 'detail'), u0 = (variant % 4) * 0.25 + 0.001, u1 = u0 + 0.248, drop = 0.5;
    var a = fp(F, u - w / 2, y + 0.25, 0.05), b = fp(F, u + w / 2, y + 0.25, 0.05), c = fp(F, u + w / 2, y + 0.25 - drop, out), d = fp(F, u - w / 2, y + 0.25 - drop, out);
    B.quad(h, d, c, b, a, [u0, 0, u1, 0, u1, 1, u0, 1], WHITE);
    B.quad(h, new T.Vector3(d.x, d.y - 0.22, d.z), new T.Vector3(c.x, c.y - 0.22, c.z), c, d, [u0, 0, u1, 0, u1, 0.2, u0, 0.2], WHITE);
  };
  K.laundry = function (F, u, y, len) {   // on a house front, from two iron arms (climbers keep off it)
    var m = fp(F, u, 0, 0); K.HUNG.push([m.x, y - 1.05, m.z, Math.sin(F.fyaw), Math.cos(F.fyaw), len / 2 + 0.3, 1.5]);
    cloths(F, u, y, len - 0.1, 0.46, len); for (var e = -1; e <= 1; e += 2) { fbox('metal', F, u + e * len / 2, y - 0.012, 0.022, 0.022, 0.5, C('#3a3633'), 'detail', 0); fbox('metal', F, u + e * len / 2, y - 0.2, 0.05, 0.24, 0.015, C('#3a3633'), 'detail', 0); }
  };
  // Washing strung from house to house over a street, at the middle (x, z): dir the street's way. The line runs from wall to
  // wall, so it is drawn when every house stands (K.raiseWalls); where there is no wall on one side there is none
  K.lineOver = function (x, z, y, dir, len) { K.LINES.push([x, z, y, dir, len]); };
  K.raiseLines = function () {
    K.LINES.forEach(function (q) {
      var c = Math.cos(q[3]), s = Math.sin(q[3]), e, i, x, z, y;
      for (i = 0; i < 27; i++) {   // along the street, then lower
        var v = Math.ceil((i % 9) / 2) * (i % 2 ? 1.6 : -1.6); x = q[0] + s * v; z = q[1] + c * v; y = q[2] - Math.floor(i / 9) * 1.4;
        e = [-1, 1].map(function (sd) { var h = W.ray(x, y, z, c * sd, 0, -s * sd, 7); return h && h.box && h.box.kind === 'house' ? h.t : 0; }); if (e[0] && e[1]) break;
      }
      if (!e[0] || !e[1]) return;
      var o = (e[1] - e[0]) / 2, F = faceFrame(x + c * o, z - s * o, c, s, 0, 0, 0, 1); F.fyaw = q[3]; cloths(F, 0, y, Math.min(q[4], e[0] + e[1] - 1.2), 0, e[0] + e[1]);
    });
    K.LINES = [];
  };
  // An iron lantern (it lights up at dusk): on a bracket, its arm leaving the wall at the origin toward +z, or hanging
  // from its ring at the origin. Two shapes, the iron and the glass
  var LAN = {};
  function lantern(arm) {
    if (LAN[arm]) return LAN[arm];
    return (LAN[arm] = K.quiet(function () {
      var L = [], z = arm ? 0.36 : 0, k, g, a;
      if (B.lite) return plainLantern(arm, z);
      function put(g, x, y, zz) { g.translate(x, y, zz); L.push(g); }
      function tube(p, r, n) { L.push(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(function (q) { return new T.Vector3(0, q[0], q[1]); })), n, r, 4)); }
      function four(r0, r1, h, open) { g = new T.CylinderGeometry(r0, r1, h, 4, 1, open); g.rotateY(Math.PI / 4); return g; }
      if (arm) {
        put(new T.BoxGeometry(0.075, 0.34, 0.02), 0, -0.05, 0.01);
        tube([[0.05, 0.015], [0.115, 0.1], [0.12, 0.25], [0.075, 0.345], [0.0, 0.36]], 0.012, 9); tube([[-0.18, 0.015], [-0.13, 0.12], [-0.02, 0.19], [0.1, 0.2]], 0.009, 6);
      } else tube([[0, 0], [0.45, 0]], 0.008, 1);
      put(four(0.02, 0.17, 0.11), 0, -0.065, z); put(four(0.145, 0.145, 0.02), 0, -0.125, z); put(four(0.092, 0.06, 0.035), 0, -0.415, z); put(new T.SphereGeometry(0.02, 5, 4), 0, -0.445, z);
      for (k = 0; k < 4; k++) { a = Math.PI / 4 + k * Math.PI / 2; g = new T.CylinderGeometry(0.009, 0.009, 0.28, 3); g.rotateX(0.165); g.translate(0, 0, 0.1); g.rotateY(a); put(g, 0, -0.265, z); }
      g = four(0.116, 0.076, 0.264, true); g.translate(0, -0.266, z);
      return { iron: B.mergeGeos(L), glass: g };
    }));
  }
  // the same from the same distance on Low: an arm, a cap, a foot and four corner strips round the glass
  function plainLantern(arm, z) {
    var L = [], k, g = arm ? new T.TubeGeometry(new T.CatmullRomCurve3([[0.05, 0.01], [0.12, 0.2], [0, 0.36]].map(function (q) { return new T.Vector3(0, q[0], q[1]); })), 4, 0.013, 3) : new T.CylinderGeometry(0.008, 0.008, 0.5, 3, 1, true).translate(0, 0.22, 0);
    L.push(g); if (arm) L.push(new T.PlaneGeometry(0.075, 0.34).translate(0, -0.05, 0.02));
    L.push(new T.ConeGeometry(0.17, 0.12, 4, 1, true).rotateY(Math.PI / 4).translate(0, -0.065, z), new T.ConeGeometry(0.09, 0.06, 4, 1, true).rotateX(Math.PI).rotateY(Math.PI / 4).translate(0, -0.425, z));
    for (k = 0; k < 4; k++) L.push(new T.PlaneGeometry(0.022, 0.28).rotateX(0.165).translate(0, 0, 0.104).rotateY(Math.PI / 4 + k * Math.PI / 2).translate(0, -0.265, z));
    return { iron: B.mergeGeos(L), glass: new T.CylinderGeometry(0.116, 0.076, 0.264, 4, 1, true).rotateY(Math.PI / 4).translate(0, -0.266, z) };
  }
  function hang(G, x, y, z, yaw) { B.geo('metal', G.iron, x, y, z, yaw, 1, 1, 1, C('#1f1c1a'), { cls: 'detail' }); B.geo('lamp', G.glass, x, y, z, yaw, 1, 1, 1, WHITE, { cls: 'flat' }); }
  K.wallLamp = function (F, u, y) {
    var p = fp(F, u, y + 0.42, 0), q = fp(F, u, y + 0.15, 0.36);
    hang(lantern(1), p.x, p.y, p.z, F.fyaw); K.light(q.x, q.y, q.z, 'wall');
  };
  K.hangLamp = function (x, y, z) { hang(lantern(0), x, y - 0.44, z, 0); K.light(x, y - 0.72, z, 'hang'); };   // from a ceiling at y

  // rooms over a passage, from y0 up to top; the passage itself is the caller's. kind: of its collision box
  K.rooms = function (x, z, w, d, yaw, y0, top, kind, o) {
    var n = Math.max(1, Math.round((top - y0) / FH)), H = { x: x, z: z, w: w, d: d, yaw: yaw, c: Math.cos(yaw), s: Math.sin(yaw), y0: y0, lo: y0, rise: 0, floors: n, gf: (top - y0) / n, top: top, o: o, parts: [] };
    H.parts.push({ x: x, z: z, w: w, d: d, F: n, top: top, roof: 'flat', wall: calm(Cv(o.wall || '#efe4cc', 1)), mat: 'aged', main: false, rear: false, i: 0, from: y0 });
    W.addBox({ x: x, z: z, y0: y0, y1: top, hx: w / 2, hz: d / 2, yaw: yaw, mat: 'plaster', kind: kind });
    K.H.push(H); return H.parts[0].wall;
  };
  // a house bridging a lane (a supportico): a pier on each side, rooms above, a vault under them
  K.archOver = function (x, z, yaw, span, depth, y, o) {
    o = o || {};
    var c = Math.cos(yaw), s = Math.sin(yaw), y1 = y + (o.clear || 3.3), rise = span * 0.25, wall = calm(Cv(o.wall || '#efe4cc', 0.87));
    [-1, 1].forEach(function (sd) {
      var lx = sd * (span / 2 + 0.45), ox = sd * (depth / 2 + 0.01), a = sd > 0 ? yaw : yaw + Math.PI;
      B.box('aged', x + lx * c, y - 1, z - lx * s, 0.9, y1 - y + 1, depth, yaw, { col: wall, uvs: 3, cls: 'shell', collide: 'plaster', kind: 'pier', cover: true, noTop: true });
      B.geo('aged', K.archGeo(span, rise + 0.02, rise), x + ox * s, y1 - rise, z + ox * c, a, 1, 1, 1, wall, { cls: 'shell', uvs: 3 });
      K.quiet(function () { B.geo('stone', K.archRing(span, rise, 0.3), x + (ox + sd * 0.035) * s, y1 - rise, z + (ox + sd * 0.035) * c, a, 1, 1, 1, STONE, { cls: 'detail', uvs: 1.5 }); });
    });
    K.vault('aged', x, y1 - rise, z, yaw, span, rise, depth, Cv('#e6dac0', 0.85), { inside: true });
    W.addZone({ x0: x - span / 2 - depth / 2, z0: z - span / 2 - depth / 2, x1: x + span / 2 + depth / 2, z1: z + span / 2 + depth / 2, y0: y - 1, y1: y1, indoor: true, name: o.name || 'archway' });
    K.hangLamp(x, y1, z);
    K.rooms(x, z, span + 1.8, depth, yaw, y1, y1 + (o.floors || 2) * FH, 'house', o);
  };
})();
