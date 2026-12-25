/*
 * The lead (GB.Lead): Rafa Castellan, built here when the game loads. No model file, no pictures.
 *
 *   JOINTS     the rig every move in the library is played on, with his own proportions put on it (long legs, wide shoulders)
 *   sculpt     the body as a few dozen soft shapes (cones, eggs, cut cones), one for each muscle, melted together: a distance field
 *   skin       a net laid over that field (surface nets), pulled onto it, with normals and creases read off it. How far each point is
 *              from every bone's own shapes says how much that bone moves it
 *   ink        the suit, the crack across it, the eyes, brows and mouth are drawn in the shader from where a point sits on the body at
 *              rest, so that their edges are as sharp from ten centimetres as from ten metres
 *
 * GB.Lead.build(small) -> the same thing a loaded person is: { Armature, Body, LOD1, LOD2 } on one skeleton.
 * GB.Lead.uni on his material: uPlain (1: a T-shirt, jeans and trainers, before he has the suit), uTear (0..1 the suit in pieces), uHurt, uHot (the crack lit up), uBlink, uFrown (-1..1), uMouth (0..1), uGrit (teeth), uGaze.
 */
(function () {
  'use strict';
  var T = THREE, L = GB.Lead = {};
  // name, parent, where it is in its parent, how it is turned
  var JOINTS = [
    ['root',-1,0,0,0,-.70711,0,0,.70711], ['pelvis',0,0,0,.8961,.79047,0,0,.6125], ['spine_01',1,0,.116,-.0316,-.0647,0,0,.9979],
    ['spine_02',2,0,.151,-.0256,-.07728,0,0,.99701], ['spine_03',3,0,.153,-.0063,-.00027,0,0,1], ['clavicle_l',4,.0728,.1383,.0006,.54821,.42858,.55694,-.45344],
    ['upperarm_l',5,0,.1411,0,-.16299,.72762,-.21354,.63119], ['lowerarm_l',6,0,.2858,0,.17942,0,0,.98377], ['hand_l',7,0,.2709,0,.02409,-.131,-.03769,.99037],
    ['index_01_l',8,.0011,.096,.014,.03371,.77718,-.10855,.61892], ['index_02_l',9,0,.0313,0,.09347,0,0,.99562], ['index_03_l',10,0,.0238,0,.02109,0,0,.99978],
    ['index_04_leaf_l',11,0,.0217,0,0,1,0,0], ['middle_01_l',8,-.0043,.0951,-.0093,.02807,.67755,-.15272,.7189], ['middle_02_l',13,0,.038,0,.06659,0,0,.99778],
    ['middle_03_l',14,0,.0285,0,.09047,0,0,.9959], ['middle_04_leaf_l',15,0,.0229,0,0,1,0,0], ['pinky_01_l',8,.0006,.0764,-.0483,.09136,.58727,-.2542,.76299],
    ['pinky_02_l',17,0,.0291,0,.02145,0,0,.99977], ['pinky_03_l',18,0,.0154,0,.02495,0,0,.99969], ['pinky_04_leaf_l',19,0,.0179,0,0,1,0,0],
    ['ring_01_l',8,-.0052,.0875,-.0307,.05981,.66553,-.17731,.72253], ['ring_02_l',21,0,.0337,0,.04961,0,0,.99877], ['ring_03_l',22,0,.0244,0,.0251,0,0,.99969],
    ['ring_04_leaf_l',23,0,.0208,0,0,1,0,0], ['thumb_01_l',8,.013,.0295,.0272,.2613,.93693,.21133,-.096], ['thumb_02_l',25,0,.0283,0,.11265,0,0,.99363],
    ['thumb_03_l',26,0,.031,0,.10686,0,0,.99427], ['thumb_04_leaf_l',27,0,.027,0,0,.50618,0,.86243], ['clavicle_r',4,-.0728,.1383,.0006,.55694,-.45344,.54821,.42858],
    ['upperarm_r',29,0,.1411,0,.21354,.63119,.16299,.72762], ['lowerarm_r',30,0,.2858,0,.17942,0,0,.98377], ['hand_r',31,0,.2709,0,.02409,.131,.03769,.99037],
    ['index_01_r',32,-.0011,.096,.014,.03371,-.77718,.10855,.61892], ['index_02_r',33,0,.0313,0,.09347,0,0,.99562], ['index_03_r',34,0,.0238,0,.02109,0,0,.99978],
    ['index_04_leaf_r',35,0,.0217,0,0,1,0,0], ['middle_01_r',32,.0043,.0951,-.0093,.02807,-.67755,.15272,.7189], ['middle_02_r',37,0,.038,0,.06659,0,0,.99778],
    ['middle_03_r',38,0,.0285,0,.09047,0,0,.9959], ['middle_04_leaf_r',39,0,.0229,0,0,1,0,0], ['pinky_01_r',32,-.0006,.0764,-.0483,.09136,-.58727,.2542,.76299],
    ['pinky_02_r',41,0,.0291,0,.02145,0,0,.99977], ['pinky_03_r',42,0,.0154,0,.02495,0,0,.99969], ['pinky_04_leaf_r',43,0,.0179,0,0,1,0,0],
    ['ring_01_r',32,.0052,.0875,-.0307,.05981,-.66553,.17731,.72253], ['ring_02_r',45,0,.0337,0,.04961,0,0,.99877], ['ring_03_r',46,0,.0244,0,.0251,0,0,.99969],
    ['ring_04_leaf_r',47,0,.0208,0,0,1,0,0], ['thumb_01_r',32,-.013,.0295,.0272,-.2613,.93693,.21133,.096], ['thumb_02_r',49,0,.0283,0,.11265,0,0,.99363],
    ['thumb_03_r',50,0,.031,0,.10686,0,0,.99427], ['thumb_04_leaf_r',51,0,.027,0,0,-.50618,0,.86243], ['weapon_r',32,0,.0396,0,0,0,0,1],
    ['weapon_r.001',32,0,0,0,0,0,0,1], ['neck_01',4,0,.1993,.014,.11099,0,0,.99382], ['Head',55,0,.0689,.0074,-.07867,0,0,.9969],
    ['thigh_l',1,.0884,0,0,.97891,.00576,-.14041,.14827], ['calf_l',57,0,.399,0,.06168,0,0,.9981], ['foot_l',58,0,.3967,0,-.52463,.00312,.02453,.85097],
    ['ball_l',59,0,.1694,.0148,-.00014,.96431,-.26479,-.0005], ['ball_leaf_l',60,0,.0809,0,0,0,0,1], ['thigh_r',1,-.0884,0,0,.97891,-.00576,.14041,.14827],
    ['calf_r',62,0,.399,0,.06168,0,0,.9981], ['foot_r',63,0,.3967,0,-.52466,-.00401,-.02399,.85097], ['ball_r',64,.0001,.1694,.0148,-.00014,.96431,-.26479,-.0005],
    ['ball_leaf_r',65,0,.0809,0,0,0,0,1]];
  // his build, on that rig: longer legs, a wider and slightly longer trunk
  var LONG = { clavicle: 1.13, upperarm: 1, lowerarm: 1.02, hand: 1.0, spine: 1.02, calf: 1.055, foot: 1.055, neck: 1.0, Head: 1.04 };

  function rig() {
    var out = { bones: [], by: {} }, B = out.by;
    JOINTS.forEach(function (j) {
      var b = new T.Bone(), k = 1, m = /^(clavicle|upperarm|lowerarm|spine|calf|foot|neck|Head)/.exec(j[0]); if (m) { if (m[1] === 'upperarm') k = LONG.clavicle; else if (m[1] === 'lowerarm') k = 1.02; else if (m[1] !== 'clavicle') k = LONG[m[1]]; }
      b.name = j[0]; b.position.set(j[2] * (m && m[1] === 'clavicle' ? 1.08 : k), j[3] * k, j[4] * k); b.quaternion.set(j[5], j[6], j[7], j[8]).normalize(); out.bones.push(b); B[j[0]] = b; if (j[1] >= 0) out.bones[j[1]].add(b);
    });
    var leg = B.calf_l.position.length() + B.foot_l.position.length(), was = leg / LONG.calf; B.pelvis.position.z += leg * .985 - was * .985;
    return out;
  }

  // ------------------------------------------------------------------ the field
  // shapes: [kind, how it joins (0 melts on, 1 is cut away), softness, bone, ...numbers]; a list is worked through in order
  var CONE = 0, EGG = 1, CUT = 2;
  function Sculpt() { this.s = []; }
  var v = function (x, y, z) { return new T.Vector3(x, y, z); }, SP = Sculpt.prototype;
  SP.cone = function (bone, a, b, r1, r2, k, op) { var c = a.clone().lerp(b, .5); this.s.push({ t: CONE, op: op || 0, k: k, b: bone, a: a, r1: r1, r2: r2, d: b.clone().sub(a), c: c, R: a.distanceTo(b) / 2 + Math.max(r1, r2) }); return this; };
  // an egg lies along `up` (its own y), with its face toward `front`
  SP.egg = function (bone, c, r, k, o) {
    o = o || {}; var y = (o.up || v(0, 1, 0)).clone().normalize(), z = (o.front || v(0, 0, 1)).clone(); z.addScaledVector(y, -z.dot(y)); if (z.lengthSq() < 1e-6) z.set(1, 0, 0).addScaledVector(y, -y.x); z.normalize(); var x = new T.Vector3().crossVectors(y, z);
    this.s.push({ t: EGG, op: o.cut ? 1 : 0, k: k, b: bone, c: c, r: r, x: x, y: y, z: z, R: Math.max(r[0], r[1], r[2]) }); return this;
  };
  // a cone cut off flat at both ends: cuffs, boot tops, the collar
  SP.cut = function (bone, a, b, r1, r2, k, round) { var d = b.clone().sub(a), h = d.length() / 2; this.s.push({ t: CUT, op: 0, k: k, b: bone, a: a, c: a.clone().lerp(b, .5), u: d.normalize(), h: h, r1: r1, r2: r2, e: round || .003, R: Math.hypot(h, Math.max(r1, r2)) }); return this; };
  // everything on the left, again on the right
  SP.mirror = function (from) {
    var fl = function (q) { return v(-q.x, q.y, q.z); }, n = this.s.length; for (var i = from || 0; i < n; i++) { var s = this.s[i], m = Object.assign({}, s); m.b = s.b.replace(/_l$/, '_r'); m.c = fl(s.c); ['a', 'd', 'u', 'x', 'y', 'z'].forEach(function (k) { if (s[k]) m[k] = fl(s[k]); }); if (s.x) m.x = m.x.negate(); this.s.push(m); } return this;
  };
  function one(s, x, y, z) {
    if (s.t === CONE) {
      var px = x - s.a.x, py = y - s.a.y, pz = z - s.a.z, d = s.d, l2 = d.x * d.x + d.y * d.y + d.z * d.z, h = (px * d.x + py * d.y + pz * d.z) / l2; h = h < 0 ? 0 : h > 1 ? 1 : h; px -= d.x * h; py -= d.y * h; pz -= d.z * h; return Math.sqrt(px * px + py * py + pz * pz) - s.r1 - (s.r2 - s.r1) * h;
    }
    var cx = x - s.c.x, cy = y - s.c.y, cz = z - s.c.z;
    if (s.t === EGG) {
      var a = (cx * s.x.x + cy * s.x.y + cz * s.x.z) / s.r[0], b = (cx * s.y.x + cy * s.y.y + cz * s.y.z) / s.r[1], c = (cx * s.z.x + cy * s.z.y + cz * s.z.z) / s.r[2], k0 = Math.sqrt(a * a + b * b + c * c); a /= s.r[0]; b /= s.r[1]; c /= s.r[2]; var k1 = Math.sqrt(a * a + b * b + c * c);
      return k1 < 1e-6 ? -Math.min(s.r[0], s.r[1], s.r[2]) : k0 * (k0 - 1) / k1;
    }
    var t = cx * s.u.x + cy * s.u.y + cz * s.u.z, q = Math.sqrt(Math.max(0, cx * cx + cy * cy + cz * cz - t * t)), rr = s.r1 + (s.r2 - s.r1) * Math.min(1, Math.max(0, t / s.h * .5 + .5)), dx = q - rr + s.e, dy = Math.abs(t) - s.h + s.e;
    return Math.min(Math.max(dx, dy), 0) + Math.sqrt(Math.max(dx, 0) * Math.max(dx, 0) + Math.max(dy, 0) * Math.max(dy, 0)) - s.e;
  }
  function field(list, x, y, z) {
    var d = 1e3, i, s, e, k, h; for (i = 0; i < list.length; i++) {
      s = list[i]; e = one(s, x, y, z); k = s.k; if (s.op) { h = k - Math.abs(-e - d); d = Math.max(d, -e) + (h > 0 ? h * h / (4 * k) : 0); } else { h = k - Math.abs(e - d); d = Math.min(d, e) - (h > 0 ? h * h / (4 * k) : 0); }
    } return d;
  }

  // ------------------------------------------------------------------ the net over it
  function net(list, cell, floor) {
    var lo = v(1e3, 1e3, 1e3), hi = v(-1e3, -1e3, -1e3), i, j, k, s, B = 4; list.forEach(function (s) { if (s.op) return; var r = v(s.R + cell * 2, s.R + cell * 2, s.R + cell * 2); lo.min(s.c.clone().sub(r)); hi.max(s.c.clone().add(r)); });
    if (floor != null) lo.y = Math.max(lo.y, floor - cell * 2.5);
    var nx = Math.ceil((hi.x - lo.x) / cell / B) * B + 1, ny = Math.ceil((hi.y - lo.y) / cell / B) * B + 1, nz = Math.ceil((hi.z - lo.z) / cell / B) * B + 1, G = new Float32Array(nx * ny * nz).fill(9), at = function (i, j, k) { return i + nx * (j + ny * k); }, half = cell * B * .87, F = function (l, x, y, z) { var d = field(l, x, y, z); return floor != null ? Math.max(d, floor - y) : d; };
    for (var bk = 0; bk < nz - 1; bk += B) for (var bj = 0; bj < ny - 1; bj += B) for (var bi = 0; bi < nx - 1; bi += B) {
      var cx = lo.x + (bi + B / 2) * cell, cy = lo.y + (bj + B / 2) * cell, cz = lo.z + (bk + B / 2) * cell, near = [], m = 1e3; for (i = 0; i < list.length; i++) { s = list[i]; var e = Math.hypot(cx - s.c.x, cy - s.c.y, cz - s.c.z) - s.R; if (e > half + .05) continue; near.push(s); if (!s.op) m = Math.min(m, one(s, cx, cy, cz)); }
      if (m > half * 1.6 + .02) continue;
      for (k = bk; k <= bk + B; k++) for (j = bj; j <= bj + B; j++) for (i = bi; i <= bi + B; i++) G[at(i, j, k)] = F(near, lo.x + i * cell, lo.y + j * cell, lo.z + k * cell);
    }
    var idx = new Int32Array(nx * ny * nz).fill(-1), P = [], tri = [], c, C8 = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], g = new Float64Array(8);
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      var mask = 0; for (c = 0; c < 8; c++) { g[c] = G[at(i + C8[c][0], j + C8[c][1], k + C8[c][2])]; if (g[c] < 0) mask |= 1 << c; } if (!mask || mask === 255) continue;
      var x = 0, y = 0, z = 0, n = 0; for (c = 0; c < 12; c++) { var a = ED[c][0], b = ED[c][1]; if ((g[a] < 0) === (g[b] < 0)) continue; var t = g[a] / (g[a] - g[b]); x += C8[a][0] + (C8[b][0] - C8[a][0]) * t; y += C8[a][1] + (C8[b][1] - C8[a][1]) * t; z += C8[a][2] + (C8[b][2] - C8[a][2]) * t; n++; }
      idx[at(i, j, k)] = P.length / 3; P.push(lo.x + (i + x / n) * cell, lo.y + (j + y / n) * cell, lo.z + (k + z / n) * cell);
    }
    var quad = function (a, b, c, d, flip) { if (a < 0 || b < 0 || c < 0 || d < 0) return; var D = function (p, q) { return Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]); }; if (flip) { var t = b; b = d; d = t; } if (D(a, c) < D(b, d)) tri.push(a, b, c, a, c, d); else tri.push(b, c, d, b, d, a); };
    for (k = 1; k < nz - 1; k++) for (j = 1; j < ny - 1; j++) for (i = 1; i < nx - 1; i++) {
      var o = G[at(i, j, k)] < 0; if (o !== G[at(i + 1, j, k)] < 0) quad(idx[at(i, j - 1, k - 1)], idx[at(i, j, k - 1)], idx[at(i, j, k)], idx[at(i, j - 1, k)], !o);
      if (o !== G[at(i, j + 1, k)] < 0) quad(idx[at(i - 1, j, k - 1)], idx[at(i - 1, j, k)], idx[at(i, j, k)], idx[at(i, j, k - 1)], !o);
      if (o !== G[at(i, j, k + 1)] < 0) quad(idx[at(i - 1, j - 1, k)], idx[at(i, j - 1, k)], idx[at(i, j, k)], idx[at(i - 1, j, k)], !o);
    }
    // onto the surface itself, and what the light and the ink need to know there
    var N = new Float32Array(P.length), AO = new Float32Array(P.length / 3), h = Math.min(.004, cell * .3), q, it, gx, gy, gz, l, d;
    for (q = 0; q < P.length; q += 3) {
      var near2 = list.filter(function (s) { return Math.hypot(P[q] - s.c.x, P[q + 1] - s.c.y, P[q + 2] - s.c.z) - s.R < .09; });
      for (it = 0; it < 3; it++) {
        x = P[q]; y = P[q + 1]; z = P[q + 2]; d = field(near2, x, y, z); gx = field(near2, x + h, y, z) - field(near2, x - h, y, z); gy = field(near2, x, y + h, z) - field(near2, x, y - h, z); gz = field(near2, x, y, z + h) - field(near2, x, y, z - h); l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
        if (floor != null && y <= floor + cell * .35) { P[q + 1] = floor; gx *= .3; gz *= .3; gy = -1; l = Math.hypot(gx, gy, gz); gx /= l; gy /= l; gz /= l; break; } if (it === 2) break; d = Math.max(-cell * .5, Math.min(cell * .5, d * Math.min(1, 2 * h / l))); P[q] -= gx * d; P[q + 1] -= gy * d; P[q + 2] -= gz * d; if (floor != null) P[q + 1] = Math.max(floor, P[q + 1]);
      }
      N[q] = gx; N[q + 1] = gy; N[q + 2] = gz; AO[q / 3] = Math.max(0, Math.min(1, field(near2, P[q] + gx * .03, P[q + 1] + gy * .03, P[q + 2] + gz * .03) / .03));
    }
    return { P: P, N: N, AO: AO, I: tri };
  }

  // ------------------------------------------------------------------ who moves what
  var sm = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // w: { bone: weight } for a point of the trunk: up the spine by height, and a share to the shoulder blades
  function trunk(J, x, y, w, k) {
    var S = ['pelvis', 'spine_01', 'spine_02', 'spine_03'], i, t; for (i = 0; i < 3; i++) if (y < J[S[i + 1]].y + .02) break; if (i > 0 && i < 3 || i === 0) { t = i === 3 ? 1 : sm(J[S[i]].y - (i ? 0 : .02), J[S[i + 1]].y + .02, y); w[S[i]] = (w[S[i]] || 0) + k * (1 - t); w[S[i + 1]] = (w[S[i + 1]] || 0) + k * t; }
    else { var c = sm(.07, .17, Math.abs(x)) * sm(J.spine_03.y + .04, J.clavicle_l.y, y) * .75, n = x > 0 ? 'clavicle_l' : 'clavicle_r'; w[n] = (w[n] || 0) + k * c; w.spine_03 = (w.spine_03 || 0) + k * (1 - c); }
  }
  function weigh(list, J, soft) {
    var by = {}; list.forEach(function (s) { if (!s.op) (by[s.b] = by[s.b] || []).push(s); }); var names = Object.keys(by);
    return function (x, y, z) {
      var d = names.map(function (n) { var m = 1e3, l = by[n]; for (var i = 0; i < l.length; i++) m = Math.min(m, one(l[i], x, y, z)); return m; }), lo = Math.min.apply(null, d), w = {}, sum = 0; names.forEach(function (n, i) { var k = Math.exp(-(d[i] - lo) / soft); if (k < .02) return; if (n === 'trunk') trunk(J, x, y, w, k); else w[n] = (w[n] || 0) + k; });
      var top = Object.keys(w).sort(function (a, b) { return w[b] - w[a]; }).slice(0, 4); top.forEach(function (n) { sum += w[n]; }); return top.map(function (n) { return [n, w[n] / sum]; });
    };
  }

  // ------------------------------------------------------------------ Rafa
  function shapes(J) {
    var mid = function (a, b, t, o) { var p = J[a].clone().lerp(J[b], t); return o ? p.add(o) : p; }, dir = function (a, b) { return J[b].clone().sub(J[a]).normalize(); }, py = J.pelvis.y, y3 = J.spine_03.y, cy = J.upperarm_l.y, F = v(0, 0, 1), b, u, i, n;
    // the trunk and the limbs
    b = new Sculpt();
    b.egg('trunk', v(0, py + .012, -.006), [.150, .098, .104], .03).egg('trunk', v(0, J.spine_01.y + .055, -.004), [.137, .165, .095], .06).egg('trunk', v(0, y3 - .015, -.014), [.160, .180, .110], .06);
    n = b.s.length;
    b.cone('trunk', v(.02, cy + .000, -.028), v(.150, cy + .004, -.030), .074, .062, .05);
    b.egg('trunk', v(.074, y3 + .048, .070), [.090, .060, .044], .022, { up: v(.22, 1, -.16) });
    b.egg('trunk', v(.128, y3 - .055, -.050), [.052, .135, .058], .04, { up: v(.28, 1, 0) }).egg('trunk', v(.066, y3 + .06, -.098), [.070, .080, .036], .03);
    b.cone('trunk', v(.036, J.neck_01.y - .012, -.034), v(.150, cy + .028, -.034), .034, .034, .035);
    b.egg('trunk', v(.072, py - .058, -.070), [.076, .080, .062], .035);
    for (i = 0; i < 3; i++) b.egg('trunk', v(.033, y3 - .080 - i * .060, .079 + i * .001), [.032, .027, .0165], .012); b.egg('trunk', v(.104, J.spine_01.y + .05, .018), [.044, .085, .058], .035, { up: v(-.2, 1, .1) });
    u = dir('upperarm_l', 'lowerarm_l'); b.egg('upperarm_l', mid('upperarm_l', 'lowerarm_l', .10, v(.004, .010, 0)), [.071, .092, .070], .028, { up: u });
    b.cone('upperarm_l', mid('upperarm_l', 'lowerarm_l', .12), J.lowerarm_l, .050, .041, .03); b.egg('upperarm_l', mid('upperarm_l', 'lowerarm_l', .56, v(0, 0, .021)), [.038, .080, .036], .018, { up: u }).egg('upperarm_l', mid('upperarm_l', 'lowerarm_l', .46, v(0, 0, -.022)), [.040, .092, .036], .018, { up: u });
    u = dir('lowerarm_l', 'hand_l'); b.cone('lowerarm_l', J.lowerarm_l, J.hand_l, .041, .030, .02).egg('lowerarm_l', mid('lowerarm_l', 'hand_l', .26), [.048, .085, .044], .02, { up: u });
    b.cut('lowerarm_l', mid('lowerarm_l', 'hand_l', .40), mid('lowerarm_l', 'hand_l', 1.0), .058, .040, .004, .004);
    u = dir('thigh_l', 'calf_l'); b.cone('thigh_l', mid('thigh_l', 'calf_l', .06), J.calf_l, .083, .052, .035).egg('thigh_l', mid('thigh_l', 'calf_l', .42, v(.010, 0, .030)), [.060, .165, .052], .03, { up: u }).egg('thigh_l', mid('thigh_l', 'calf_l', .46, v(0, 0, -.030)), [.056, .150, .046], .03, { up: u });
    b.egg('thigh_l', mid('thigh_l', 'calf_l', .82, v(-.026, 0, .024)), [.024, .044, .026], .02, { up: u }).egg('calf_l', J.calf_l.clone().add(v(0, -.004, .018)), [.042, .048, .040], .02);
    u = dir('calf_l', 'foot_l'); b.cone('calf_l', J.calf_l, J.foot_l, .049, .037, .025).egg('calf_l', mid('calf_l', 'foot_l', .28, v(.004, 0, -.026)), [.047, .105, .042], .025, { up: u });
    b.cut('calf_l', mid('calf_l', 'foot_l', .40), mid('calf_l', 'foot_l', 1.02), .068, .050, .004, .005);
    var ft = J.ball_l.clone().sub(J.foot_l).setY(0).normalize(), an = J.foot_l, ba = J.ball_l; b.cone('foot_l', an.clone().add(v(0, -.03, 0)).addScaledVector(ft, -.012), ba.clone().setY(.044), .050, .040, .02).egg('foot_l', an.clone().setY(.040).addScaledVector(ft, -.034), [.041, .046, .050], .02, { front: ft });
    b.egg('ball_l', ba.clone().setY(.034).addScaledVector(ft, .038), [.048, .036, .068], .016, { front: ft }); b.mirror(n);
    b.cut('trunk', v(0, J.neck_01.y - .050, -.022), v(0, J.neck_01.y + .020, -.010), .080, .067, .006, .004);
    var body = b.s;
    // the gloves
    b = new Sculpt(); u = dir('hand_l', 'middle_01_l'); var ac = J.index_01_l.clone().sub(J.pinky_01_l).normalize(), pn = new T.Vector3().crossVectors(u, ac).normalize();
    b.cone('hand_l', mid('lowerarm_l', 'hand_l', .93), mid('hand_l', 'middle_01_l', .30), .033, .033, .02).egg('hand_l', mid('hand_l', 'middle_01_l', .60).add(J.ring_01_l).add(J.index_01_l).multiplyScalar(1 / 3), [.021, .050, .043], .012, { up: u, front: ac });
    ['index', 'middle', 'ring', 'pinky'].forEach(function (f, i) { var r = [.0125, .0130, .0125, .0112][i]; b.cone('hand_l', mid('hand_l', f + '_01_l', .45), J[f + '_01_l'], .017, .0165, .012); for (var j = 1; j < 4; j++) b.cone(f + '_0' + j + '_l', J[f + '_0' + j + '_l'], J[j < 3 ? f + '_0' + (j + 1) + '_l' : f + '_04_leaf_l'], r + (j === 1 ? .0022 : 0), r - (j === 3 ? .001 : 0), .003); });
    b.cone('hand_l', mid('hand_l', 'thumb_01_l', .2), J.thumb_01_l, .024, .021, .012); for (i = 1; i < 4; i++) b.cone('thumb_0' + i + '_l', J['thumb_0' + i + '_l'], J[i < 3 ? 'thumb_0' + (i + 1) + '_l' : 'thumb_04_leaf_l'], .0175 - i * .0012, .0163 - i * .0012, .006); b.mirror();
    var hands = b.s;
    // head and neck
    var H = J.Head, at = function (x, y, z) { return v(H.x + x, H.y + y, H.z + z); }; b = new Sculpt();
    b.egg('Head', at(0, .122, -.006), [.0745, .096, .0955], .02).egg('Head', at(0, .064, .034), [.0590, .082, .062], .03).egg('Head', at(0, .120, .060), [.060, .040, .036], .02);
    n = b.s.length; b.cone('Head', at(.051, .034, .008), at(.016, -.014, .073), .0190, .0170, .018).egg('Head', at(.044, .066, .068), [.021, .014, .018], .018, { up: v(.3, 1, 0) }).cone('Head', at(.010, .1130, .0975), at(.047, .1160, .078), .0095, .0085, .010);
    b.egg('Head', at(.079, .086, -.004), [.0065, .030, .0175], .005, { up: v(.10, 1, -.22), front: v(.55, 0, 1) }).egg('Head', at(.0880, .088, .003), [.0055, .019, .0100], .003, { up: v(.10, 1, -.22), front: v(.55, 0, 1), cut: 1 });
    b.egg('Head', at(.0325, .0965, .1125), [.0185, .0105, .0145], .010, { cut: 1 }); b.mirror(n);
    b.egg('Head', at(0, -.014, .078), [.024, .015, .015], .014).cone('Head', at(0, .108, .0965), at(0, .069, .1145), .0072, .0094, .010).egg('Head', at(0, .0635, .1100), [.0165, .0072, .0100], .005).egg('Head', at(0, .030, .0905), [.027, .022, .0150], .012).egg('Head', at(0, .0335, .1045), [.0205, .0048, .0052], .003).egg('Head', at(0, .0235, .1030), [.0165, .0058, .0062], .003);
    b.egg('Head', at(.0325, .0965, .0885), [.0140, .0125, .0125], .002).egg('Head', at(-.0325, .0965, .0885), [.0140, .0125, .0125], .002);
    b.cone('neck_01', v(0, J.neck_01.y - .06, -.024), at(0, .035, -.014), .056, .050, .02);
    var head = b.s;
    // the hair: a cap that is short at the sides, and curls on top of it, bigger toward the front
    b = new Sculpt(); b.egg('Head', at(0, .1320, -.0130), [.0785, .0915, .0960], .012); var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(77), N = 120, d;
    for (i = 0; i < N; i++) { var yy = 1 - i / N * 1.05, rr = Math.sqrt(1 - yy * yy), th = i * 2.39996; d = v(Math.cos(th) * rr, yy, Math.sin(th) * rr); if (yy < .16 - d.z * .0 || d.z > .62 && yy < .50) continue; var top = sm(.25, .8, yy) * (.65 + .5 * sm(-.4, .9, d.z)), R = .0105 + .0085 * top + rnd() * .004; b.egg('Head', at(d.x * (.0755 + .012 * top), .128 + d.y * (.092 + .016 * top), -.010 + d.z * (.094 + .012 * top)), [R, R * (.8 + rnd() * .3), R], .0055, { up: v(rnd() - .5, 1, rnd() - .5) }); }
    for (i = 0; i < 9; i++) { var a = (i / 8 - .5) * 2; b.egg('Head', at(a * .052, .190 - Math.abs(a) * .016 + (i % 2) * .005, .080 - a * a * .026), [.0165, .0150, .0165], .0055); }
    // (cut back to the hairline: the forehead, the temples, round the ears)
    b.egg('Head', at(0, .108, .118), [.060, .060, .050], .004, { cut: 1 }).egg('Head', at(.078, .062, .040), [.030, .062, .032], .004, { cut: 1 }).egg('Head', at(-.078, .062, .040), [.030, .062, .032], .004, { cut: 1 }).egg('Head', at(0, -.02, -.02), [.12, .070, .12], .004, { cut: 1 });
    return { body: body, hands: hands, head: head, hair: b.s };
  }

  L.parts = shapes;
  // one figure at one fineness: cells (m) for the body, the hands, the head and the hair
  function figure(S, J, cells, index) {
    var P = [], N = [], A = [], SI = [], SW = [], I = [], legs = [J.thigh_l, J.calf_l, J.foot_l, J.ball_l], arms = [J.upperarm_l, J.lowerarm_l, J.hand_l, J.middle_01_l], w0 = {}, H = J.Head;
    // how far down a limb a point is: 0 at the shoulder, 1 the elbow, 2 the wrist (hip, knee, ankle)
    var along = function (c, x, y, z) { var bd = 1e9, t = 0; for (var i = 0; i < 3; i++) { var a = c[i], b = c[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, h = ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz), hc = Math.max(0, Math.min(1, h)), d = Math.hypot(x - a.x - dx * hc, y - a.y - dy * hc, z - a.z - dz * hc); if (d < bd) { bd = d; t = i + hc; } } return t; };
    [['body', 0, .017, 0], ['hands', 1, .004, null], ['head', 2, .02, null], ['hair', 3, .02, null]].forEach(function (p, pi) {
      var list = S[p[0]], m = net(list, cells[pi], p[3]), W = weigh(list, J, p[2]), o = P.length / 3, q, x, y, z, w, i;
      for (q = 0; q < m.P.length; q += 3) {
        x = m.P[q]; y = m.P[q + 1]; z = m.P[q + 2]; w = W(x, y, z); if (pi === 2) { var t = sm(J.neck_01.y - .02, H.y + .025, y + z * .35), s = sm(J.neck_01.y - .05, J.neck_01.y + .02, y); w = [['Head', t], ['neck_01', (1 - t) * s], ['spine_03', (1 - t) * (1 - s)]]; }
        P.push(x, y, z); N.push(m.N[q], m.N[q + 1], m.N[q + 2]); var ax = Math.abs(x), arm = pi === 0 ? (w[0][0].indexOf('arm') > 0 || w[1] && w[1][0].indexOf('arm') > 0 ? along(arms, ax, y, z) : 0) : pi === 1 ? 2.5 : 0, leg = pi === 0 && y < J.pelvis.y + .02 ? along(legs, ax, y, z) : 0;
        A.push(p[1], arm, leg, m.AO[q / 3]); for (i = 0; i < 4; i++) { SI.push(w[i] ? index[w[i][0]] : 0); SW.push(w[i] ? w[i][1] : 0); }
      }
      m.I.forEach(function (i) { I.push(i + o); });
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aInk', new T.Float32BufferAttribute(A, 4)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4)); g.setIndex(I); return g;
  }

  L.build = function (small) {
    var t0 = performance.now(), arm = new T.Group(), root = new T.Group(), R = rig(); arm.name = 'Armature'; arm.add(R.bones[0]); root.add(arm); root.updateMatrixWorld(true); var J = {}, index = {}; R.bones.forEach(function (b, i) { J[b.name] = b.getWorldPosition(new T.Vector3()); index[b.name] = i; });
    var S = shapes(J), sk = new T.Skeleton(R.bones), mat = L.ink(J), F = small ? [[.034, .0115, .0105, .0150], [.050, .017, .018, .025], [.070, .026, .030, .038]] : [[.026, .0090, .0072, .0110], [.040, .014, .0145, .020], [.062, .022, .026, .034]];
    F.forEach(function (c, i) { var m = new T.SkinnedMesh(figure(S, J, c, index), mat); m.name = i ? 'LOD' + i : 'Body'; root.add(m); m.bind(sk, new T.Matrix4()); });
    root.userData.h = 1.87; root.userData.eyes = [.0325, .0965, .10]; root.userData.kind = 'rafa'; root.userData.sc = R.by.pelvis.position.z / .8961; L.info = { ms: Math.round(performance.now() - t0), tris: root.children.slice(1).map(function (m) { return m.geometry.index.count / 3; }) }; return root;
  };

  // ------------------------------------------------------------------ the ink
  var c3 = function (hex) { var c = GB.col(hex); return 'vec3(' + c.r.toFixed(4) + ', ' + c.g.toFixed(4) + ', ' + c.b.toFixed(4) + ')'; };
  L.COL = { main: '#e2412a', dark: '#3a2346', cream: '#f8ead0', skin: '#c08058', hair: '#2a1a1e', sole: '#241a2c', tee: '#f1e4cb', sleeve: '#b8452f', jean: '#4b4a63', shoe: '#e9dcc6' };
  L.ink = function (J) {
    var K = L.COL, py = J.pelvis.y, H = J.Head, cy = J.clavicle_l.y, f = function (x) { return x.toFixed(4); };
    // the crack: down from the left shoulder, across the chest, to the right hip, with its branches; over the back the other way
    var front = [[.150, cy + .06], [.118, cy - .035], [.066, cy - .052], [.050, cy - .120], [-.010, cy - .150], [-.004, cy - .222], [-.062, cy - .262], [-.058, cy - .330], [-.104, py + .100], [-.098, py + .01]], br = [[2, .012, cy - .040], [3, .108, cy - .168], [4, -.072, cy - .112], [5, .056, cy - .262], [6, -.112, cy - .232], [7, -.012, cy - .372]], back = [[.150, cy + .06], [.108, cy - .060], [.052, cy - .078], [.040, cy - .160], [-.016, cy - .190], [-.010, cy - .270], [-.050, cy - .330]], seg = function (a, b, w0, w1) { return 'ck = max(ck, crk(q, vec2(' + f(a[0]) + ',' + f(a[1]) + '), vec2(' + f(b[0]) + ',' + f(b[1]) + '), ' + f(w0) + ', ' + f(w1) + '));'; };
    var line = function (l, w) { return l.slice(1).map(function (b, i) { var n = l.length - 1; return seg(l[i], b, w * (1 - i / n * .72), w * (1 - (i + 1) / n * .72)); }).join('\n'); };
    var make = function () {
      var m = new T.MeshLambertMaterial({ color: 0xffffff }), u = m.userData.u = { uTear: { value: 0 }, uTint: { value: new T.Color(1, 1, 1) }, uPlain: { value: 0 }, uHurt: { value: 0 }, uHot: { value: 0 }, uBlink: { value: 0 }, uFrown: { value: 0 }, uMouth: { value: 0 }, uGrit: { value: 0 }, uGaze: { value: new T.Vector2() } }; m.userData.make = make;
      return GB.Ink.wrap(m, { local: true, stroke: 34, amp: '(vInk.x > 1.5 ? 0.05 : 0.17)', uniforms: u, key: 'rafa', vhead: 'attribute vec4 aInk; varying vec4 vInk; varying vec3 vBn;', vmain: 'vInk = aInk; vBn = normal;', head: [
        'varying vec4 vInk; varying vec3 vBn; uniform float uPlain; uniform float uTear; uniform vec3 uTint; uniform float uHurt; uniform float uHot; uniform float uBlink; uniform float uFrown; uniform float uMouth; uniform float uGrit; uniform vec2 uGaze;',
        'float th(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }', 'float tn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(th(i), th(i + vec3(1,0,0)), f.x), mix(th(i + vec3(0,1,0)), th(i + vec3(1,1,0)), f.x), f.y), mix(mix(th(i + vec3(0,0,1)), th(i + vec3(1,0,1)), f.x), mix(th(i + vec3(0,1,1)), th(i + vec3(1,1,1)), f.x), f.y), f.z); }',
        // over(x): 1 where x > 0, with an edge one pixel soft
        'float over(float x){ float w = max(fwidth(x), 1e-5); return clamp(x / w + 0.5, 0.0, 1.0); }',
        'float crk(vec2 p, vec2 a, vec2 b, float w0, float w1){ vec2 d = b - a; float h = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return over(mix(w0, w1, h) - length(p - a - d * h)); }',
        'float saw(float x){ return abs(fract(x) - 0.5) * 2.0; }'].join('\n'),
        albedo: [
          'float ck = 0.0; vec3 bp = vHp; float ax = abs(bp.x); vec3 C = ' + c3(K.main) + ';',
          'if (vInk.x < 1.5) {',
          ' if (vInk.x < 0.5) {',
          '  float ang = atan(bp.y * 7.0 + bp.z * 30.0, 6.0), trunk = 1.0 - over(vInk.y - 0.02);',
          //  the sides of the trunk, and everything under a V at the hips
          '  float side = over(ax * 0.62 - abs(bp.z + 0.006) - 0.012 + (bp.y - ' + f(cy - .06) + ') * -0.10 * step(bp.y, ' + f(cy - .06) + ')) * over(' + f(cy - .085) + ' - bp.y);',
          '  float hips = over(' + f(py - .03) + ' + ax * 0.78 - bp.y); C = mix(C, ' + c3(K.dark) + ', max(side * trunk, hips * trunk));',
          //  arms: the red breaks off in splinters below the shoulder
          '  float armD = over(vInk.y - 0.40 - 0.16 * saw(bp.z * 21.0 + 0.3) - 0.05 * saw(bp.z * 47.0)); C = mix(C, ' + c3(K.dark) + ', armD);',
          //  the crack itself
          '  if (vInk.y < 0.3 && bp.y > ' + f(py - .04) + ') { vec2 q = bp.xy; if (bp.z > -0.03) {', line(front, .0145), br.map(function (b) { return seg(front[b[0]], [b[1], b[2]], .0072, .0006); }).join('\n'), '  } else {', line(back, .0135), '  } }', '  C = mix(C, ' + c3(K.cream) + ', ck);',
          //  cuffs: a cream lip, then red to the fingertips; boots the same, on a dark sole
          '  float cuff = over(vInk.y - 1.392), lip = over(1.470 - vInk.y); C = mix(C, mix(' + c3(K.main) + ', ' + c3(K.cream) + ', lip), cuff);',
          '  float boot = over(vInk.z - 1.392), blip = over(1.452 - vInk.z); C = mix(C, mix(' + c3(K.main) + ', ' + c3(K.cream) + ', blip), boot); C = mix(C, ' + c3(K.sole) + ', over(0.020 - bp.y));',
          '  C = mix(C, ' + c3(K.cream) + ', over(bp.y - ' + f(J.neck_01.y + .004) + ' - (bp.z + 0.01) * 0.10) * step(ax, 0.09));',
          //  what he has on before there is a suit: a shirt with red sleeves to the elbow, jeans, trainers
          '  if (uPlain > 0.5) { ck = 0.0; float arm = over(vInk.y - 0.02), hem = over(' + f(py + .015) + ' - bp.y) * (1.0 - arm); C = mix(' + c3(K.tee) + ', ' + c3(K.sleeve) + ', over(vInk.y - 0.10 - 0.5 * (bp.z + 0.02))); C = mix(C, ' + c3(K.skin) + ', over(vInk.y - 0.98)); C = mix(C, C * 0.6, over(0.016 - abs(vInk.y - 0.965)) * arm); C = mix(C, ' + c3(K.jean) + ', hem); C = mix(C, C * 0.62, over(0.004 - abs(bp.y - ' + f(py + .015) + ')) * (1.0 - arm)); C = mix(C, C * 0.72, over(0.0022 - abs(bp.z + 0.004)) * hem * step(0.05, ax));',
          '   C = mix(C, C * 1.35, over(vInk.z - 1.80) * hem); C = mix(C, ' + c3(K.shoe) + ', over(vInk.z - 1.86)); C = mix(C, ' + c3(K.sleeve) + ', over(0.030 - bp.y)); C = mix(C, ' + c3(K.jean) + ', over(0.016 - bp.y)); C = mix(C, ' + c3(K.sleeve) + ', over(bp.y - ' + f(J.neck_01.y + .004) + ' - (bp.z + 0.01) * 0.10) * step(ax, 0.09)); }',
          //  the suit coming to pieces: skin under it, a pale ragged edge round every hole (never below the belt)
          '  if (uTear > 0.0) { float keep = smoothstep(' + f(py + .10) + ', ' + f(py - .02) + ', bp.y) * (1.0 - smoothstep(0.55, 0.75, vInk.z)); float e = tn(bp * vec3(9.0, 6.0, 9.0)) * 0.62 + tn(bp * vec3(31.0, 17.0, 31.0)) * 0.38 - 1.0 + uTear * (1.0 - keep) * (1.0 - 0.6 * cuff) * (1.0 - 0.6 * boot); if (e > 0.0) { C = ' + c3(K.skin) + ' * 0.94; ck = 0.0; } else if (e > -0.022) { C = mix(C, ' + c3(K.cream) + ', 0.75); ck = 0.0; } }',
          ' }',
          ' else if (uPlain > 0.5) C = ' + c3(K.skin) + ';',
          ' C *= mix(0.62, 1.0, smoothstep(0.10, 0.62, vInk.w));',
          '} else if (vInk.x < 2.5) {',
          ' C = ' + c3(K.skin) + ' * mix(vec3(0.74, 0.62, 0.62), vec3(1.0), smoothstep(0.05, 0.60, vInk.w)); vec3 h = bp - vec3(0.0, ' + f(H.y) + ', ' + f(H.z) + '); float hx = abs(h.x), sx = sign(h.x);',
          ' C = mix(C, C * vec3(1.10, 0.80, 0.74), 0.55 * smoothstep(0.026, 0.004, length(h - vec3(sx * 0.044, 0.062, 0.082))) + 0.45 * smoothstep(0.014, 0.004, length(h - vec3(0.0, 0.066, 0.124))));',
          //  the beard he has not quite got, and the short hair above the ears
          ' C = mix(C, C * vec3(0.80, 0.76, 0.80), 0.5 * smoothstep(0.022, 0.004, h.y) * smoothstep(0.02, 0.06, h.z) * step(-0.04, h.y));',
          ' if (h.z > 0.055 && h.y > -0.03) {',
          '  vec2 e = vec2((hx - 0.0325) / 0.0165, h.y - 0.0970); float up = 0.0080 * (1.0 - e.x * e.x) + 0.0016 * e.x, dn = -0.0050 * (1.0 - e.x * e.x) + 0.0010 * e.x; up = mix(up, dn + 0.0003, uBlink); up = min(up, 0.0066 - uFrown * 0.0030 * (0.7 - e.x));',
          '  float in_ = over(up - e.y) * over(e.y - dn) * step(abs(e.x), 1.0);',
          '  vec2 ir = vec2(h.x - sx * 0.0325, h.y - 0.0974) - uGaze * vec2(0.0055, 0.0030); float r = length(ir); vec3 W = vec3(0.86, 0.83, 0.79) * mix(0.62, 1.0, over(up - 0.0022 - e.y)); W = mix(W, vec3(0.16, 0.075, 0.03), over(0.0064 - r)); W = mix(W, vec3(0.055, 0.02, 0.012), over(r - 0.0053) * over(0.0064 - r)); W = mix(W, vec3(0.008), over(0.0030 - r)); W = mix(W, vec3(1.0), over(0.0015 - length(ir - vec2(0.0021, 0.0025))));',
          '  C = mix(C, W, in_); float lash = over(0.0017 + 0.0006 * e.x - abs(e.y - up - 0.0006)) * over(1.10 - abs(e.x)); C = mix(C, vec3(0.018, 0.010, 0.014), lash); C = mix(C, C * 0.45, over(0.0006 - abs(e.y - dn)) * over(0.95 - abs(e.x)) * step(-0.2, e.x));',
          '  C = mix(C, C * 0.62, over(0.0005 - abs(e.y - 0.0118 - 0.0022 * (1.0 - e.x * e.x) + uFrown * 0.0022)) * over(0.85 - abs(e.x)));',
          //  brows: heavy, and they do most of the acting. The left one has a nick in it
          '  float bx = (hx - 0.0330) / 0.0215, by = 0.0186 + 0.0042 * bx - 0.0052 * bx * bx - uFrown * 0.0062 * (0.55 - bx) + uFrown * 0.001; float bt = 0.0040 * (1.0 - 0.55 * smoothstep(-0.2, 1.0, bx)); float brow = over(bt - abs(e.y - by)) * over(1.0 - abs(bx)); brow *= 1.0 - step(0.0, h.x) * over(0.05 - abs(bx - 0.46 + (e.y - by) * 60.0)); C = mix(C, ' + c3(K.hair) + ', brow);',
          //  the mouth: a line; open, it is dark with the upper teeth in it; gritted, all teeth
          '  float mx = h.x / 0.0215, my = h.y - 0.0287 - 0.0012 * mx * mx, op = max(uMouth, uGrit * 0.42) * 0.0088 * max(0.0, 1.0 - mx * mx); float hole = over(op - abs(my + op * 0.35)) * step(abs(mx), 1.0) * step(0.0006, op); vec3 In = mix(vec3(0.055, 0.012, 0.018), vec3(0.84, 0.80, 0.74), max(uGrit, over(my + op * 0.35 - op * 0.30))); In = mix(In, In * 0.35, uGrit * over(0.0004 - abs(my + op * 0.35)));',
          '  C = mix(C, C * vec3(0.92, 0.66, 0.62), 0.55 * over(1.0 - (mx * mx * 1.25 + pow((h.y - 0.0287) / 0.0095, 2.0)))); C = mix(C, In, hole); C = mix(C, vec3(0.07, 0.022, 0.024), over(0.00085 - abs(my + op * 0.35 - sign(my + op * 0.35) * op)) * over(1.0 - abs(mx)));',
          ' }',
          '} else { C = ' + c3(K.hair) + ' * mix(0.55, 1.55, smoothstep(0.15, 0.8, vInk.w)); }',
          'if (uHurt > 0.0 && vInk.x < 2.5) { float s = tn(vHp * 13.0 + 7.0); C = mix(C, vec3(0.24, 0.17, 0.14), uHurt * smoothstep(0.52, 0.6, s) * (vInk.x < 1.5 ? 0.55 : 0.30)); }',
          'gGlow += ck * uHot * vec3(2.2, 1.25, 0.55); diffuseColor.rgb = C * uTint;'].join('\n') });
    }; return make();
  };
})();
