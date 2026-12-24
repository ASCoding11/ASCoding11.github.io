/*
 * The children's end of the Battery (2021), beside the ferry's bus loop: a field of sand with boulders, a white hill to climb and slide down on a floor of grey, two timber towers in the
 * trees, a pool of blue, a toy theatre. Paths, walls and beds are the map's (tools/parks/parks.py). Where each thing lies and how large it is: New York's public air photograph of 2024;
 * how the towers and the hill are made is our own drawing (no open photograph was found). And the trees of the Bosque by the water are what they are: London planes.
 */
(function () {
  'use strict';
  var K = RP.Parks, Y = 0.15, E = Math.PI / 2, o = K.own.battery || (K.own.battery = {});
  function P(s) { return s.split(' ').map(Number); }   // x, z in turn, metres from (850, 6560)
  function at(q) { return q.map(function (v, i) { return v + (i % 2 ? 6560 : 850); }); }
  var SAND = at(P('28.2 44.2 30 41.6 33.8 41 39.4 42.6 44.6 42.6 45.4 44.2 44.2 46.6 46.2 49 46.6 52.2 44.2 53.8 41 53 36.2 52.6 30.6 51.8 28.2 49')),
    GREY = at(P('36.2 70.4 38 65.6 41 62.8 44.2 62 46.2 64 46.6 67.2 49 70.4 53 72 59.4 73.2 62.6 74.8 63 78.4 64.2 83.2 66.2 86.8 61.8 90 54.6 92.8 53.4 90.4 51.4 87.2 52.2 84 50.2 80 46.6 77.6 41.8 79.2 40.2 79.6 37.4 76')),
    HILL = at(P('39 70.4 41 67.2 43.8 66.4 45.4 68.8 46.2 72 49 74.2 53 76 57 75.4 59.8 76.8 60.6 79.2 61.4 83.2 62 85.2 58.2 88.6 55.4 86.8 55.4 84 54.2 81.2 51.4 79.2 47.4 77.2 42.6 76.4 39.8 74')),
    BLUE = at(P('27.4 15.4 29.4 13.6 32 13.4 34.6 14 35.6 16 34.8 18 32.2 18.6 30 18.4 27.8 17.4'));
  function inside(q, x, z) { for (var c = false, i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > z) !== (q[j + 1] > z) && x < (q[j] - q[i]) * (z - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) c = !c; return c; }
  function edge(q, x, z) { for (var d = 1e9, i = 0, j = q.length - 2; i < q.length; j = i, i += 2) { var a = q[i] - q[j], b = q[i + 1] - q[j + 1], t = Math.max(0, Math.min(1, ((x - q[j]) * a + (z - q[j + 1]) * b) / (a * a + b * b))); d = Math.min(d, Math.hypot(x - q[j] - a * t, z - q[j + 1] - b * t)); } return d; }
  // the hill: low and round in the north, 2.6 m at its south end, where a small wall stands on it
  function high(x, z) { var d = edge(HILL, x, z); if (!inside(HILL, x, z)) return -0.45 * d; var s = Math.max(0, Math.min(1, (z - 6632) / 8)), top = 1.1 + 1.5 * s * s * (3 - 2 * s), w = 2.3 + 0.5 * s; d = Math.min(1, d / w); return top * d * (2 - d); }
  // (a row of heights at a time, kept for the next visit; k.later: the kit makes these in slices)
  var C = 0.5, X0 = 888.5, Z0 = 6626, NX = 48, NZ = 46, HI = [];
  function row(j) { if (!HI[j]) { HI[j] = new Float32Array(NX + 1); for (var i = 0; i <= NX; i++) HI[j][i] = high(X0 + i * C, Z0 + j * C); } return HI[j]; }
  function later(k, f) { if (k.later) k.later(f); else f(k); }
  function hill(k) {
    var I = [], i, j; function part(j) { later(k, function (k) {
      var a = row(Math.max(0, j - 1)), h = row(j), b = row(Math.min(NZ, j + 1)), i, n, z = Z0 + j * C, x;
      for (i = 0; i <= NX; i++) { if (h[i] < -0.36) { I.push(-1); continue; } x = X0 + i * C; n = RP.Landmarks.norm([Math.max(-0.1, h[Math.max(0, i - 1)]) - Math.max(-0.1, h[Math.min(NX, i + 1)]), 2 * C, Math.max(-0.1, a[i]) - Math.max(-0.1, b[i])]); I.push(k.v(x, Y + 0.03 + h[i], z, n[0], n[1], n[2], x, z, 'pkHill', 1)); }
      for (i = 0; j && i < NX; i++) { var q = I[(j - 1) * (NX + 1) + i], r = I[(j - 1) * (NX + 1) + i + 1], d = I[j * (NX + 1) + i], e = I[j * (NX + 1) + i + 1]; if (q < 0 || r < 0 || d < 0 || e < 0) continue; k.t(q, d, r); k.t(r, d, e); }
      for (i = 0; i <= NX; i++) if (h[i] > 0.05 && h[i] < 1.7) k.solid(X0 + i * C, z, 0.25, 0.25, 0, Y + h[i]); else if (h[i] > 1.7 && i % 2 && j % 2) k.solid(X0 + i * C, z, 0.75, 0.75, 0, Y + h[i]);   // (fine where you walk up; 1.7 m and more is its top)
    }); }
    for (j = 0; j <= NZ; j++) part(j); later(k, slides);
  }
  function slides(k) {
    var i;
    // its wall, two wide slides toward the west, a stair of blocks up its north side
    k.box(908.9, 6646.0, 5.2, 0.35, Y + 0.6, Y + 3.3, 'pkHill', { yaw: 0.62, plain: true }); k.solid(908.9, 6646.0, 2.6, 0.2, 0, Y + 3.3, 0.62);
    [6641.2, 6643.4].forEach(function (z) { var q = [], i, x, y; for (i = 0; i <= 14; i++) { x = 908.6 - i * 0.33; y = 0; [-0.7, -0.35, 0, 0.35, 0.7].forEach(function (e) { y = Math.max(y, high(x, z + e), high(x + 0.16, z + e), high(x - 0.16, z + e)); }); q.push([x, Y + Math.max(0.16, y + 0.1)]); }
      [-0.7, 0.7].forEach(function (e) { k.tube(q.map(function (v) { return [v[0], v[1] + 0.07, z + e]; }), 0.09, 6, 'pkGraniteP'); }); for (i = 0; i < 14; i++) { var A = q[i], B = q[i + 1]; K.face(k, [[A[0], A[1], z - 0.7], [A[0], A[1], z + 0.7], [B[0], B[1], z + 0.7], [B[0], B[1], z - 0.7]], 'pkSteel', [0, 1, 0]); } });
    for (i = 0; i < 6; i++) k.box(906.9 + i * 0.3, 6636.9 + i * 0.42, 3.4 - i * 0.2, 0.55, Y, Y + 0.35 + i * 0.33, 'pkGraniteP', { yaw: -0.2, plain: true });
  }
  function rock(k, x, z, r, h, i) { k.lathe(x, z, [[r, Y - 0.1], [r * 1.02, Y + h * 0.35], [r * 0.8, Y + h * 0.8], [r * 0.4, Y + h], [0, Y + h * 1.02]], 7 + i % 3, i % 3 ? 'pkSchist' : 'pkGranite', { flat: true }); k.solid(x, z, r * 0.8, r * 0.8, 0, Y + h * 0.9); }
  // a timber tower: posts, a deck with a rail of slats, a steep open roof of rafters, a ladder
  function tower(k, x, z, yaw, w, deck, s) {
    var t = 'pkTeak', i, e, H = w / 2, up = deck + 2.0; k.at(x, z, yaw, Y); [[-H, -H], [H, -H], [H, H], [-H, H]].forEach(function (q) { k.tube([[q[0] * 1.12, 0, q[1] * 1.12], [q[0], deck, q[1]], [q[0] * 0.96, up, q[1] * 0.96]], 0.09, 6, t); });
    k.box(0, 0, w + 0.25, w + 0.25, deck - 0.14, deck, t, { plain: true, under: true }); k.box(0, 0, w + 0.1, 0.1, deck * 0.5, deck * 0.5 + 0.1, t, { plain: true, under: true });
    [[0, -H, 0], [H, 0, E], [-H, 0, E]].forEach(function (q) { var a = q[2]; for (i = 0; i <= 8; i++) { e = (i / 8 - 0.5) * w; k.box(q[0] + (a ? 0 : e), q[1] + (a ? e : 0), a ? 0.03 : 0.08, a ? 0.08 : 0.03, deck, deck + 0.95 + (i % 2) * 0.12, t, { plain: true }); } });
    for (i = 0; i <= 6; i++) { e = (i / 6 - 0.5) * w * 1.1; [-1, 1].forEach(function (g) { k.tube([[g * (H + 0.35), up - 0.35, e], [0, up + 1.15, e]], 0.035, 4, t); }); } k.tube([[0, up + 1.15, -H * 1.15], [0, up + 1.15, H * 1.15]], 0.06, 5, t);
    // on the side without a rail: a slide of steel (s: how long) or a ladder
    if (s) { [-0.36, 0.36].forEach(function (g) { k.tube([[g, deck + 0.3, H], [g, deck + 0.28, H + 0.5], [g, 0.45, H + s - 0.7], [g, 0.4, H + s]], 0.04, 5, 'pkSteel'); }); [[[H, deck + 0.02], [H + 0.5, deck]], [[H + 0.5, deck], [H + s - 0.7, 0.26]], [[H + s - 0.7, 0.26], [H + s, 0.24]]].forEach(function (q) { K.face(k, [[-0.36, q[0][1], q[0][0]], [0.36, q[0][1], q[0][0]], [0.36, q[1][1], q[1][0]], [-0.36, q[1][1], q[1][0]]], 'pkSteel', [0, 1, 0.3], true); }); }
    [-0.28, 0.28].forEach(function (g) { k.tube([[s ? H + 0.5 : g, 0, s ? g : H + 0.5], [s ? H : g, deck + 0.8, s ? g : H]], 0.035, 5, t); }); for (i = 1; i < 8; i++) { e = i / 8 * deck; var d = H + 0.5 - 0.5 * e / (deck + 0.8); k.tube(s ? [[d, e, -0.28], [d, e, 0.28]] : [[-0.28, e, d], [0.28, e, d]], 0.025, 4, t); }
    k.at(); k.solid(x, z, H * 1.05, H * 1.05, 0, Y + deck, yaw); if (s) k.solid(x + Math.sin(yaw) * (H + s / 2), z + Math.cos(yaw) * (H + s / 2), 0.42, s / 2, 0, Y + deck * 0.45, yaw);
  }
  function play(k) {
    [[882.2, 6603.4, 0.55, 0.5], [884.6, 6605.4, 0.7, 0.75], [886.4, 6608.2, 0.5, 0.45], [889.3, 6605.2, 0.95, 1.0], [891.2, 6606.8, 0.8, 0.8], [890.2, 6608.6, 0.6, 0.55], [892.6, 6604.4, 0.5, 0.5], [881.2, 6607.2, 0.45, 0.4], [893.4, 6609.6, 0.7, 0.6]].forEach(function (q, i) { rock(k, q[0], q[1], q[2], q[3], i); });
    // the pool: a floor of blue, pale rocks where its water would come down
    var B = []; for (var i = 0; i < BLUE.length; i += 2) B.push([BLUE[i], Y + 0.05, BLUE[i + 1]]); k.poly(B.reverse(), 'pkTeal', { n: [0, 1, 0] }); [[880.4, 6572.6, 1.0, 1.1], [882.4, 6571.8, 1.2, 1.5], [884.3, 6572.8, 0.8, 0.9], [883.4, 6579.6, 0.9, 0.7], [885.4, 6580.8, 0.7, 0.5], [887.6, 6582.4, 0.8, 0.8], [889.8, 6581.6, 1.0, 1.0]].forEach(function (q, i) { rock(k, q[0], q[1], q[2], q[3], i * 3); });
    tower(k, 901.8, 6610.6, -0.22, 2.5, 2.6, 6.2); tower(k, 905.0, 6624.4, 1.62, 2.4, 2.0, 0); k.box(908.4, 6624.5, 3.2, 1.3, Y + 0.45, Y + 0.6, 'pkTeak', { yaw: -0.05, plain: true, under: true }); k.solid(908.4, 6624.5, 1.6, 0.65, 0, Y + 0.6);
    // a sail for shade
    k.at(900.7, 6626.8, 0.12, Y); [[-1.15, -1.15, 2.9], [1.15, -1.15, 2.5], [1.15, 1.15, 2.9], [-1.15, 1.15, 2.5]].forEach(function (q, i, A) { var r = A[(i + 1) % 4]; k.tube([[q[0], 0, q[1]], [q[0], q[2], q[1]]], 0.05, 6, 'pkSteel'); K.face(k, [[q[0], q[2], q[1]], [r[0], r[2], r[1]], [0, 2.7, 0]], 'pkTeal', [0, 1, 0], true); }); k.at();
    // the toy theatre: a stage a step high, a back wall with a window for the puppets, curtains, a flat roof; two rounds of seats before it
    var X = 916.6, Z = 6639.6; k.at(X, Z, 1.2, Y); k.box(0, 0, 4.4, 3.4, 0, 0.35, 'pkTeak', { plain: true }); k.box(0, -1.6, 4.4, 0.14, 0.35, 2.9, 'pkTeak', { plain: true }); k.box(0, -0.2, 5.0, 4.2, 2.9, 3.06, 'pkShell', { plain: true, under: true }); [-2.1, 2.1].forEach(function (e) { k.box(e, 1.55, 0.14, 0.14, 0.35, 2.9, 'pkTeak', { plain: true }); for (var i = 0; i < 4; i++) k.lathe(e - Math.sign(e) * (0.2 + i * 0.16), 1.5, [[0.09, 0.38], [0.075, 1.6], [0.09, 2.88]], 6, 'pkRed'); }); k.box(0, 1.55, 4.4, 0.12, 2.5, 2.9, 'pkRed', { plain: true }); k.quad([-0.8, 1.1, -1.5], [0.8, 1.1, -1.5], [0.8, 2.0, -1.5], [-0.8, 2.0, -1.5], 'pkPaneG'); k.at(); k.solid(X, Z, 2.2, 1.7, 0, Y + 0.35, 1.2); k.solid(X - Math.sin(1.2) * 1.6, Z - Math.cos(1.2) * 1.6, 2.2, 0.1, 0, Y + 3, 1.2); k.solid(X, Z, 2.5, 2.1, Y + 2.9, Y + 3.06, 1.2);
    [4.4, 5.6].forEach(function (r, j) { for (var i = -2; i <= 2; i++) { var a = 1.2 + i * 0.27, x = X + Math.sin(a) * r, z = Z + Math.cos(a) * r; k.box(x, z, r * 0.262, 0.42, Y, Y + 0.4 + j * 0.16, 'pkGraniteP', { yaw: a, plain: true }); k.solid(x, z, r * 0.13, 0.21, 0, Y + 0.4 + j * 0.16, a); } });
  }
  var styles = K.styles; K.styles = function () { styles(); var S = RP.Landmarks.style; S('pkHill', { kind: 0, tex: 'stucco', wall: '#a19d92', rough: 0.75, grit: 0.4 }); S('pkTeal', { kind: 0, tex: 'stucco', wall: '#2f7f8c', rough: 0.7, grit: 0.3 }); };
  // what must keep clear of trees; the plain kiosk the City's list put where the theatre is goes
  function free(x, z) { return x > 876 && x < 924 && z > 6570 && z < 6652 && (inside(HILL, x, z) || inside(SAND, x, z) || inside(BLUE, x, z) || Math.hypot(x - 901.6, z - 6611.5) < 2.6 || Math.hypot(x - 900.6, z - 6616) < 1.8 || Math.hypot(x - 905.6, z - 6624.4) < 2.6 || Math.hypot(x - 918, z - 6640.2) < 4.5); }
  var prep = o.prep, noTree = o.noTree; o.noTree = function (x, z) { return free(x, z) || !!noTree && noTree(x, z); };
  o.prep = function (J) {
    if (prep) prep(J); var b = J.b; J.h = (J.h || []).filter(function (h) { return Math.hypot(h[0] / 100 + b[0] - 916.3, h[1] / 100 + b[1] - 6638.8) > 2; });
    J.t = J.t.filter(function (t) { return !free(t[1] / 100 + b[0], t[2] / 100 + b[1]); }); J.t.forEach(function (t) { var x = t[1] / 100 + b[0], z = t[2] / 100 + b[1]; if (x > 645 && x < 862 && z > 6592 + Math.max(0, x - 700) * 0.42 && z < 6712) t[0] = 'plane'; });   // (south of the long path)
    J.e = J.e.filter(function (e) { return Math.hypot(e[0] / 100 + b[0] - 918, e[1] / 100 + b[1] - 6640.2) > 6.5; });   // (the theatre has its own seats)
  };
  o.ground = (o.ground || []).concat([['sand', 0.02, SAND, true], ['dark', 0.02, GREY, true]]);
  o.build = (typeof o.build === 'function' ? [o.build] : o.build || []).concat([hill, play]);
})();
