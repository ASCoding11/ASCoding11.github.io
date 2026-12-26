/*
 * What the parks' own files share: people and horses in bronze, plinths, basins, water in the air, kiosks (RP.Parks.*).
 * k is the landmarks' kit. All of these are plain stand-ins of our own for the sculptors' work, of the same size and place: right from the path, not nose to nose.
 *
 *   K.man(k, x, y, z, yaw, h, style, { arm: [right, left], coat, hat, cape, staff, sit, robe, beard })   arm: 0 hangs, 1 on the hip, 2 held out, 3 raised, 4 at the breast, 5 in the lap
 *   K.horse(k, x, y, z, yaw, l, style, { lift, rider: {arm, hat} })     K.bust(k, x, y, z, yaw, h, style)
 *   K.plinth(k, x, z, yaw, [[w, d, h] ...] from the bottom, y0, style)  returns the height of its top; solid
 *   K.bowl(k, x, y, z, r, h, style)     a round dish on a stem
 *   K.basin(k, p, x, z, r, y, h, w, style)   a round rim you can sit on; its water is own.ground (K.disc)
 *   K.jets(p, [[x, y, z, how high (m), how far out (m), direction, how wide, drops] ...])    water that falls, in live places only; K.jetsOff(p)
 *   K.disc(x, z, r, n)  a circle as an outline · K.shed(k, x, z, yaw, w, d, h, o)   a kiosk: { wall, roof, glass, sign }
 */
(function () {
  'use strict';
  var T = THREE, K = RP.Parks, TAU = Math.PI * 2;
  // a skin round a path in the plane of up and ahead: ru to the sides, rv across the path
  function skin(k, pts, ru, rv, n, s) {
    var L = RP.Landmarks, rings = [], i, j; for (i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = L.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), side = L.norm(L.cross([0, d[2], -d[1]], d)), v; if (Math.abs(d[0]) > 0.98) side = [0, 0, 1]; if (side[0] < 0) side = [-side[0], -side[1], -side[2]]; v = L.cross(d, side); rings.push(k.n);
      for (j = 0; j <= n; j++) { var t = j / n * TAU, c = Math.cos(t), q = Math.sin(t), U = ru[i], V = rv[i], p = [0, 1, 2].map(function (e) { return pts[i][e] + side[e] * c * U + v[e] * q * V; }), N = L.norm([0, 1, 2].map(function (e) { return side[e] * c * (V + 0.01) + v[e] * q * (U + 0.01); })); k.v(p[0], p[1], p[2], N[0], N[1], N[2], j / n * 0.8, i * 0.2, s, 1); }
    }
    for (i = 0; i + 1 < rings.length; i++) for (j = 0; j < n; j++) { var A = rings[i] + j, B = rings[i + 1] + j; k.t(A, B + 1, B); k.t(A, A + 1, B + 1); }
  }
  var up = skin; K.skin = skin;
  function limb(k, pts, r, s, m) { k.tube(pts.map(function (p) { return [p[0] * m, p[1] * m, p[2] * m]; }), r.map(function (v) { return v * m; }), 7, s); }
  function torso(k, o, s, m, y, lean) {   // from the hips at y up to the head
    var P = function (a) { return a.map(function (q) { return [0, (y + q[0]) * m, ((lean || 0) * q[0] + (q[3] || 0)) * m]; }); }, RU = function (a) { return a.map(function (q) { return q[1] * m; }); }, RV = function (a) { return a.map(function (q) { return q[2] * m; }); }, a;
    a = o.robe ? [[-0.9, 0.27, 0.24], [-0.5, 0.24, 0.2], [0, 0.2, 0.16]] : o.coat && !o.sit ? [[-0.42, 0.25, 0.21], [-0.2, 0.215, 0.17], [0, 0.19, 0.145]] : [[-0.05, 0.16, 0.12], [0, 0.18, 0.13]];
    a = a.concat([[0.16, 0.175, 0.13], [0.3, 0.2, 0.135, 0.01], [0.43, 0.215, 0.125, 0.01], [0.51, 0.17, 0.095], [0.56, 0.075, 0.07]]); up(k, P(a), RU(a), RV(a), 12, s);
    a = [[0.52, 0.062, 0.066], [0.61, 0.058, 0.064], [0.64, 0.07, 0.088, 0.015], [0.72, 0.079, 0.102, 0.012], [0.8, 0.08, 0.1, 0.002], [0.86, 0.06, 0.075, -0.005], [0.892, 0.012, 0.02, -0.005]]; if (o.beard) a[2] = [0.6, 0.075, 0.1, 0.045]; up(k, P(a), RU(a), RV(a), 10, s);
    var hz = (lean || 0) * 0.85, H = (y + 0.84) * m; if (o.hat === 'top') k.lathe(0, hz * m, [[0.13 * m, H], [0.13 * m, H + 0.015 * m], [0.085 * m, H + 0.02 * m], [0.09 * m, H + 0.2 * m], [0, H + 0.2 * m]], 10, s); if (o.hat === 'cocked') { up(k, [[0, H - 0.01 * m, hz * m], [0, H + 0.07 * m, hz * m], [0, H + 0.13 * m, hz * m]], [0.19 * m, 0.14 * m, 0.02 * m], [0.1 * m, 0.09 * m, 0.02 * m], 8, s); } if (o.hat === 'cap') k.lathe(0, hz * m, [[0.1 * m, H], [0.1 * m, H + 0.06 * m], [0, H + 0.08 * m]], 10, s);
    if (o.cape) { a = [[-0.75, 0.33, 0.12, -0.17], [-0.2, 0.3, 0.1, -0.12], [0.3, 0.25, 0.09, -0.06], [0.5, 0.2, 0.09, -0.01], [0.54, 0.1, 0.07, 0]]; up(k, P(a), RU(a), RV(a), 10, s); }
    (o.arm || [0, 0]).forEach(function (v, i) { var e = i ? 1 : -1, yy = function (q) { return y + q; }, z = function (q, d) { return (lean || 0) * q + d; }, A = [e * 0.2, yy(0.45), z(0.45, 0)], B, C; if (v === 0) { B = [e * 0.26, yy(0.18), z(0.18, -0.02)]; C = [e * 0.25, yy(-0.08), 0.05]; } else if (v === 1) { B = [e * 0.4, yy(0.2), -0.06]; C = [e * 0.2, yy(0.02), 0.08]; } else if (v === 2) { B = [e * 0.3, yy(0.26), 0.14]; C = [e * 0.3, yy(0.32), 0.42]; } else if (v === 3) { B = [e * 0.36, yy(0.6), 0.12]; C = [e * 0.4, yy(0.88), 0.26]; } else if (v === 4) { B = [e * 0.29, yy(0.2), 0.05]; C = [e * 0.05, yy(0.3), 0.18]; } else { B = [e * 0.28, yy(0.18), 0.04]; C = [e * 0.12, yy(0.04), 0.3]; }
      limb(k, [A, B, C], [0.075, 0.062, 0.042], s, m); limb(k, [C, [C[0], C[1] + (v === 3 ? 0.07 : v === 0 ? -0.08 : 0.01), C[2] + (v === 0 ? 0.01 : 0.07)], [C[0], C[1] + (v === 3 ? 0.11 : v === 0 ? -0.12 : 0.01), C[2] + (v === 0 ? 0.01 : 0.12)]], [0.036, 0.045, 0.012], s, m); if (o.staff === i + 1) limb(k, [[C[0], y - 0.92, C[2] + 0.05], [C[0], C[1] + 0.12, C[2] + 0.05]], [0.016, 0.016], s, m); });
  }
  K.man = function (k, x, y, z, yaw, h, s, o) { if (k.later) return k.later(function (k) { K.man(k, x, y, z, yaw, h, s, o); });
    o = o || {}; var m = h / 1.8; k.at(x, z, yaw, y);
    if (o.sit) { [-1, 1].forEach(function (e) { limb(k, [[e * 0.1, 0.52, 0], [e * 0.15, 0.54, 0.44], [e * 0.15, 0.3, 0.5], [e * 0.15, 0.06, 0.46]], [0.1, 0.085, 0.07, 0.05], s, m); foot(k, e * 0.15, 0.52, s, m); }); if (o.robe) up(k, [[0, 0.02, 0.3 * m], [0, 0.3 * m, 0.28 * m], [0, 0.6 * m, 0.12 * m]], [0.32 * m, 0.29 * m, 0.24 * m], [0.32 * m, 0.3 * m, 0.24 * m], 10, s); torso(k, Object.assign({}, o, { robe: false }), s, m, 0.52, 0.02); }
    else { if (!o.robe) [-1, 1].forEach(function (e) { if (o.peg === e) { limb(k, [[e * 0.1, 0.95, 0], [e * 0.13, 0.66, 0.06], [e * 0.135, 0.5, 0.07]], [0.11, 0.09, 0.075], s, m); limb(k, [[e * 0.135, 0.52, 0.07], [e * 0.14, 0.3, 0.08], [e * 0.145, 0, 0.09]], [0.05, 0.036, 0.024], s, m); [0.42, 0.34].forEach(function (y) { limb(k, [[e * 0.137, y, 0.075], [e * 0.137, y + 0.03, 0.075]], [0.058, 0.058], s, m); }); return; } var st = e > 0 ? 0.06 : -0.05; limb(k, [[e * 0.1, 0.95, 0], [e * 0.105, 0.5, st * 0.5 + 0.02], [e * 0.11, 0.06, st]], [0.105, 0.075, 0.052], s, m); foot(k, e * 0.11, st + 0.06, s, m); }); torso(k, o, s, m, 0.92, 0); }
    k.at();
  };
  function foot(k, x, z, s, m) { up(k, [[x * m, 0, z * m], [x * m, 0.05 * m, z * m], [x * m, 0.1 * m, (z - 0.04) * m]], [0.05 * m, 0.05 * m, 0.03 * m], [0.14 * m, 0.12 * m, 0.05 * m], 8, s); }
  K.bust = function (k, x, y, z, yaw, h, s, o) { if (k.later) return k.later(function (k) { K.bust(k, x, y, z, yaw, h, s, o); }); o = Object.assign({ arm: [] }, o); var m = h / 0.62; k.at(x, z, yaw, y - (0.27) * m); torsoTop(k, o, s, m); k.at(); };
  function torsoTop(k, o, s, m) { var a = [[0.27, 0.12, 0.1], [0.33, 0.2, 0.13], [0.43, 0.215, 0.125], [0.51, 0.17, 0.095], [0.56, 0.075, 0.07], [0.61, 0.058, 0.064], [0.64, 0.07, 0.088, 0.015], [0.72, 0.079, 0.102, 0.012], [0.8, 0.08, 0.1, 0.002], [0.86, 0.06, 0.075], [0.892, 0.012, 0.02]]; up(k, a.map(function (q) { return [0, q[0] * m, (q[3] || 0) * m]; }), a.map(function (q) { return q[1] * m; }), a.map(function (q) { return q[2] * m; }), 12, s); }
  K.horse = function (k, x, y, z, yaw, l, s, o) { if (k.later) return k.later(function (k) { K.horse(k, x, y, z, yaw, l, s, o); });
    o = o || {}; var m = l / 2.4, Q = function (a) { return a.map(function (q) { return [0, q[0] * m, q[1] * m]; }); }, r = function (a, i) { return a.map(function (q) { return q[i] * m; }); }, a, lift = o.lift; k.at(x, z, yaw, y);
    a = [[1.3, -1.0, 0.05, 0.08], [1.33, -0.92, 0.2, 0.24], [1.32, -0.6, 0.29, 0.31], [1.26, -0.1, 0.3, 0.33], [1.27, 0.35, 0.28, 0.33], [1.32, 0.66, 0.23, 0.3], [1.36, 0.86, 0.08, 0.12]]; up(k, Q(a), r(a, 2), r(a, 3), 12, s);
    a = [[1.32, 0.55, 0.19, 0.28], [1.62, 0.82, 0.13, 0.24], [1.95, 1.0, 0.1, 0.17], [2.14, 1.06, 0.08, 0.1]]; up(k, Q(a), r(a, 2), r(a, 3), 10, s); a = [[1.62, 1.44, 0.045, 0.05], [1.72, 1.38, 0.07, 0.08], [1.92, 1.22, 0.085, 0.11], [2.1, 1.08, 0.085, 0.13], [2.16, 0.98, 0.03, 0.05]]; up(k, Q(a), r(a, 2), r(a, 3), 10, s);
    [-1, 1].forEach(function (e) { limb(k, [[e * 0.05, 2.14, 1.0], [e * 0.075, 2.3, 1.02]], [0.035, 0.008], s, m); });
    var legs = [[-1, 0.62, 0], [1, 0.62, 1], [-1, -0.72, 0.3], [1, -0.72, -0.2]]; legs.forEach(function (g, i) { var e = g[0] * 0.17, z0 = g[1], f = i < 2, up2 = f && g[2] && lift !== 0, p = up2 ? [[e, 1.25, z0], [e, 0.98, z0 + 0.34], [e, 0.66, z0 + 0.24], [e, 0.6, z0 + 0.14]] : f ? [[e, 1.25, z0], [e, 0.72, z0 + 0.05], [e, 0.18, z0], [e, 0.0, z0 + 0.04]] : [[e, 1.3, z0], [e, 0.86, z0 + 0.12 + g[2] * 0.4], [e, 0.62, z0 - 0.16 + g[2] * 0.5], [e, 0.14, z0 - 0.08 + g[2] * 0.6], [e, 0, z0 - 0.04 + g[2] * 0.6]]; limb(k, p, f ? [0.14, 0.075, 0.05, 0.075] : [0.19, 0.11, 0.07, 0.05, 0.075], s, m); });
    limb(k, [[0, 1.42, -0.95], [0, 1.3, -1.16], [0, 0.8, -1.22], [0, 0.45, -1.16]], [0.05, 0.09, 0.1, 0.03], s, m);
    if (o.rider) { var q = o.rider; [-1, 1].forEach(function (e) { limb(k, [[e * 0.12, 1.62, -0.05], [e * 0.34, 1.4, 0.24], [e * 0.36, 0.95, 0.1], [e * 0.36, 0.82, 0.22]], [0.1, 0.09, 0.07, 0.04], s, m); }); k.at(x, z, yaw, y + 1.56 * m); torso(k, q, s, m, 0.02, -0.03); }
    k.at();
  };
  K.plinth = function (k, x, z, yaw, L, y0, s, o) { var y = y0, w = 0, d = 0; L.forEach(function (q) { k.box(x, z, q[0], q[1], y, y + q[2], s, { yaw: yaw, plain: true }); y += q[2]; w = Math.max(w, q[0]); d = Math.max(d, q[1]); }); k.solid(x, z, w / 2, d / 2, y0 - 0.4, y, yaw); return y; };
  K.bowl = function (k, x, y, z, r, h, s) { k.lathe(x, z, [[r * 0.34, y], [r * 0.34, y + h * 0.08], [r * 0.2, y + h * 0.16], [r * 0.16, y + h * 0.4], [r * 0.24, y + h * 0.62], [r * 0.7, y + h * 0.8], [r * 0.98, y + h * 0.93], [r, y + h], [r * 0.93, y + h], [r * 0.6, y + h * 0.88], [0, y + h * 0.86]], 28, s); };
  K.basin = function (k, x, z, r, y, h, w, s, o) { o = o || {}; k.lathe(x, z, [[r + w * 0.75, y - 0.2], [r + w * 0.75, y + h * 0.2], [r + w * 0.45, y + h * 0.32], [r + w * 0.5, y + h * 0.75], [r + w * 0.8, y + h * 0.86], [r + w * 0.8, y + h], [r - w * 0.3, y + h], [r - w * 0.3, y + h * 0.9], [r, y + h * 0.86], [r, y - 0.2]], o.n || 48, s); var n = o.m || 20; for (var i = 0; i < n; i++) { var a = (i + 0.5) / n * TAU; k.solid(x + Math.sin(a) * (r + w * 0.25), z + Math.cos(a) * (r + w * 0.25), (r + w) * Math.PI / n + 0.05, w * 0.55, y - 0.3, y + h, a); } };
  K.disc = function (x, z, r, n) { var a = [], i; n = n || 32; for (i = 0; i < n; i++) a.push(x + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r); return a; };
  // a kiosk: a box of glass or panels with a roof that stands out. o.roof 'hip' 'flat', o.wall o.top styles, o.awn an awning's style on the front
  K.shed = function (k, x, z, yaw, w, d, h, y, o) {
    o = o || {}; var s = o.wall || 'pkGreen', e = o.over == null ? 0.45 : o.over; k.at(x, z, yaw, y); k.box(0, 0, w + 0.1, d + 0.1, -0.2, 0.12, 'pkConc', { plain: true }); k.box(0, 0, w, d, 0.12, 1.0, s, { plain: true, top: null }); k.box(0, 0, w - 0.12, d - 0.12, 1.0, h - 0.35, o.glass || 'pkGlass', { e: 0, top: null }); k.box(0, 0, w, d, h - 0.35, h, s, { plain: true, top: null });
    [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { k.box(a * (w / 2 - 0.07), b * (d / 2 - 0.07), 0.14, 0.14, 0.12, h - 0.3, s, { plain: true, top: null }); }); });
    if (o.roof === 'hip') { var W = w / 2 + e, D = d / 2 + e, H = o.rise || Math.min(w, d) * 0.32, c = [[-W, h, -D], [W, h, -D], [W, h, D], [-W, h, D]], r = Math.max(0, W - D), R = [[-r, h + H, 0], [r, h + H, 0]], t = o.top || 'pkCopper'; K.face(k, [c[3], c[2], R[1], R[0]], t, [0, 1, 1]); K.face(k, [c[1], c[0], R[0], R[1]], t, [0, 1, -1]); K.face(k, [c[2], c[1], R[1]], t, [1, 1, 0]); K.face(k, [c[0], c[3], R[0]], t, [-1, 1, 0]); k.cap([-W, -D, W, -D, W, D, -W, D], h, s, { down: true }); k.lathe(0, 0, [[0.12, h + H - 0.05], [0.05, h + H + 0.2], [0, h + H + 0.45]], 6, s); }
    else { k.box(0, 0, w + e * 2, d + e * 2, h, h + 0.22, o.top || s, { plain: true, under: true }); }
    if (o.awn) K.face(k, [[-w / 2, h - 0.55, d / 2], [w / 2, h - 0.55, d / 2], [w / 2 + 0.1, h - 1.0, d / 2 + 1.1], [-w / 2 - 0.1, h - 1.0, d / 2 + 1.1]].reverse(), o.awn, [0, 1, 0.5], true); if (o.counter) k.box(0, d / 2 + 0.18, w * 0.8, 0.36, 1.0, 1.06, 'pkSteel', { plain: true, under: true }); k.at(); k.solid(x, z, w / 2, d / 2, y - 0.3, y + h + 0.2, yaw);
  };
  // a flat piece that looks roughly along n (its own direction, made exact); both: from both sides
  K.face = function (k, P, s, n, both) { var L = RP.Landmarks, a = [0, 0, 0], i; for (i = 0; i < P.length; i++) { var p = P[i], q = P[(i + 1) % P.length]; a[0] += (p[1] - q[1]) * (p[2] + q[2]); a[1] += (p[2] - q[2]) * (p[0] + q[0]); a[2] += (p[0] - q[0]) * (p[1] + q[1]); } if (a[0] * n[0] + a[1] * n[1] + a[2] * n[2] < 0) { P = P.slice().reverse(); a = [-a[0], -a[1], -a[2]]; } a = L.norm(a); k.poly(P, s, { n: a }); if (both) k.poly(P.slice().reverse(), s, { n: [-a[0], -a[1], -a[2]] }); };

  // ---- falling water: drops as short bright streaks along their path, all worked out on the graphics card
  var mat = null, uT = { value: 0 };
  function material() {
    if (mat) return mat; mat = new T.MeshLambertMaterial({ color: 0xe8f0f4, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }); var old = mat.onBeforeCompile;
    mat.onBeforeCompile = function (s, r) { if (old) old.call(mat, s, r); s.uniforms.uJetT = uT; s.vertexShader = 'attribute vec4 aO; attribute vec4 aV; uniform float uJetT; varying float vJ;\n' + s.vertexShader.replace('#include <begin_vertex>', 'float T2 = aV.w, tj = fract(aO.w + uJetT / T2) * T2; vec3 pj = aO.xyz + vec3(aV.x * tj, aV.y * tj - 4.9 * tj * tj, aV.z * tj), vj = vec3(aV.x, aV.y - 9.8 * tj, aV.z); vec3 dj = normalize(vj + vec3(0.0, 0.01, 0.0)), ej = normalize(cross(dj, normalize(cameraPosition - pj))); float wj = uv.x * (0.6 + 0.9 * tj / T2); vec3 transformed = pj + ej * position.x * wj + dj * position.y * (uv.y + length(vj) * 0.02); vJ = 1.0 - abs(position.x) * 0.4;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);'); s.fragmentShader = 'varying float vJ;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vJ;'); };
    mat.customProgramCacheKey = function () { return 'pkjet'; }; return mat;
  }
  K.jets = function (p, J) {
    var A = [], V = [], Q = [], U = [], X = [], N = [], n = 0, x0 = J[0][0], z0 = J[0][2], H = RP.M.rng(17), low = RP.R.qname === 'low' ? 0.5 : 1, fat = low < 1 ? 1.7 : 1; J.forEach(function (j) { var vy = Math.sqrt(2 * 9.8 * Math.max(0.05, j[3])), drop = j[8] || 0, t = (vy + Math.sqrt(vy * vy + 19.6 * drop)) / 9.8, c = Math.round((j[7] || 60) * low); for (var i = 0; i < c; i++) { var a = j[5] == null ? H() * TAU : j[5] + (H() - 0.5) * 0.16, v = j[4] / t * (0.85 + 0.3 * H()), k = 0.92 + 0.16 * H(), w = (j[6] || 0.03) * (0.6 + 0.8 * H()) * fat, o = H(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { Q.push(e[0], e[1], 0); N.push(0, 1, 0); U.push(w, w * 2.2); A.push(j[0] - x0, j[1], j[2] - z0, o); V.push(Math.sin(a) * v, vy * k, Math.cos(a) * v, t); }); X.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } });
    var g = new T.BufferGeometry(), f = function (a, s) { return new T.BufferAttribute(new Float32Array(a), s); }; g.setAttribute('position', f(Q, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(U, 2)); g.setAttribute('aO', f(A, 4)); g.setAttribute('aV', f(V, 4)); g.setIndex(X); g.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 0), 26);
    var m = p.jet = new T.Mesh(g, material()); m.name = 'park water'; m.position.set(x0, 0, z0); m.renderOrder = 6; m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = true; RP.City.root.add(m); m.updateMatrixWorld(true);
  };
  K.jetsOff = function (p) { if (p.jet) { RP.City.root.remove(p.jet); p.jet.geometry.dispose(); p.jet = null; } };
  K.time = function (t) { uT.value = t % 3600; };
})();
