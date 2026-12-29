/*
 * Mouths that open (TW.Mouth). The heads have lips that are cut apart but nothing behind them. When a kind of person is loaded the cut is found, the skin
 * round it is given more points, and the inside of a mouth is built behind it: gums, teeth, a tongue. How each point moves is worked out here once; the
 * shaders of skin.js and strands.js then only add it up, so beards and moustaches go with the lip and the jaw they grow on.
 *   Mouth.build(root, body, info)   once for each kind of person, after TW.Strands.grow (info = what TW.Skin.measure gave)
 *   Mouth.uniforms() -> { uMouth: jaw 0..1, wide -1 (oo) .. 1 (ee), upper lip up, lower lip down (both below 0: pressed shut), uTongue 0..1, uBrow -1..1 }
 * What to say when is in speech.js. Each point carries aMo0 (which way it goes when the jaw drops; w: 1 less how much it turns with the jaw), aMo1 (the same for
 * a wide mouth; w: 1 less how much it is brow) and aMo2 (upper lip, lower lip, what it is: 0 skin, up to 1 the inside of a lip, 2 teeth, 3 tongue; w: how much
 * light gets there). A mesh without them (the models further off) reads 0,0,0,1 and stays as it was.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, X = TW.Mouth = {}, V3 = T.Vector3, MM = .001, TURN = .23, U = 32;      // TURN: how far the jaw drops at 1, in radians · U: what 1 is in the attributes, in millimetres
  var ss = function (a, b, x) { x = M.sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  // ------------------------------------------------------------------ how a face moves. All of it in millimetres of a grown man's face, from between the eyeballs
  function Field(L, k, B) {
    var o = { L: L, k: k, B: B }, cx = o.cx = L.cx, HY = -40, HZ = -68; o.out = { jaw: [0, 0, 0], w: 0, wide: [0, 0, 0], up: 0, low: 0, brow: 0 };
    o.line = function (x) { x = M.clamp(x, -cx, cx); var p = L.pts, i = 1; while (i < p.length - 1 && p[i][0] < x) i++; var a = p[i - 1], b = p[i], u = M.sat((x - a[0]) / Math.max(1e-6, b[0] - a[0])); return a[1] + (b[1] - a[1]) * u; };
    // side: 1 the upper lip and what is above it, -1 below, 0 by where it is. hair: it hangs in front of the neck and goes with the chin
    o.at = function (x, y, z, side, hair) {
      var r = o.out, u = Math.abs(x) / cx, in_ = M.sat(u), c = in_ * in_ * in_, yl = o.line(x), t = u > 1 ? M.sat((L.cz - z) / (L.cz - HZ)) : 0, d = y - yl - (HY - yl) * t; if (!side) side = d < 0 ? -1 : 1; if (u < 1) d = side > 0 ? Math.max(0, d) : Math.min(0, d);
      var g = 1 - ss(-24, 20, d), w = side > 0 ? g * c : 1 - (1 - g) * c; w *= ss(-72, -34, z); if (!hair) w *= ss(-150, -112, y - (z < 0 ? -z * .35 : 0));
      if (hair) y = Math.max(y, -104); var ry = y - HY, rz = z - HZ, cs = Math.cos(TURN), sn = Math.sin(TURN);
      r.w = w; r.jaw[0] = -.03 * x * w; r.jaw[1] = (ry * cs - rz * sn - ry) * w; r.jaw[2] = (rz * cs + ry * sn - rz) * w * .8;
      // wide and narrow: the corners go out and back, or in, and then the lips come forward
      var near = Math.exp(-Math.pow(d / 13, 2)) * (u < 1 ? 1 : Math.exp(-Math.pow((u - 1) * cx / 17, 2))) * ss(-15, 5, z), s = x < 0 ? -1 : 1;
      r.wide[0] = s * 4.4 * Math.min(1, u * 1.05) * near; r.wide[1] = .9 * c * near; r.wide[2] = (-2.7 + 1.5 * in_) * near;
      var mid = (1 - c * in_) * ss(-10, 8, z); r.up = side > 0 ? 3.4 * mid * (1 - ss(1, 15, d)) : 0; r.low = side < 0 ? 4.2 * mid * (1 - ss(1, 15, -d)) : 0;
      r.brow = ss(9, 17, y) * (1 - ss(24, 48, y)) * ss(-8, 12, z) * (1 - .35 * ss(18, 45, Math.abs(x))); return r;
    };
    return o;
  }

  // ------------------------------------------------------------------ the cut: edges round the mouth that only one triangle has
  function cut(P, ix, B, k) {
    var id = {}, key = new Int32Array(P.count).fill(-1), of = function (i) { if (key[i] < 0) { var q = Math.round(P.getX(i) * 4e5) + ',' + Math.round(P.getY(i) * 4e5) + ',' + Math.round(P.getZ(i) * 4e5); if (id[q] == null) id[q] = i; key[i] = id[q]; } return key[i]; };
    var near = function (i) { return Math.abs(P.getX(i)) < .036 * k && Math.abs(P.getY(i) - B.y + .073 * k) < .017 * k && P.getZ(i) > B.z; }, in_ = function (x, y, z) { return Math.abs(x) < 46 && y < -44 && y > -108 && z > -12; }, zone = function (i) { return in_(P.getX(i) / k / MM, (P.getY(i) - B.y) / k / MM, (P.getZ(i) - B.z) / k / MM); };
    var E = {}, tris = [], i, q; for (i = 0; i < ix.length; i += 3) if (zone(ix[i]) || zone(ix[i + 1]) || zone(ix[i + 2])) { tris.push(i); for (q = 0; q < 3; q++) { var a = of(ix[i + q]), b = of(ix[i + (q + 1) % 3]), e = a < b ? a + '_' + b : b + '_' + a; (E[e] = E[e] || []).push([i, a, b]); } }
    var nb = {}, e; for (e in E) if (E[e].length === 1) { a = E[e][0][1]; b = E[e][0][2]; if (near(a) && near(b)) { (nb[a] = nb[a] || []).push(b); (nb[b] = nb[b] || []).push(a); } }
    var seen = {}, best = null; for (var s in nb) if (!seen[s]) { var c = {}, st = [+s], x0 = 9, x1 = -9; seen[s] = 1; while (st.length) { a = st.pop(); c[a] = 1; x0 = Math.min(x0, P.getX(a)); x1 = Math.max(x1, P.getX(a)); nb[a].forEach(function (b) { if (!seen[b]) { seen[b] = 1; st.push(b); } }); } if (x1 - x0 > .034 * k && (!best || x1 - x0 > best.w)) best = { c: c, w: x1 - x0, x0: x0, x1: x1 }; }
    if (!best) return null; var side = {}, todo = [], L = { up: [], low: [] }; // round the cut from one corner to the other and back
    var c0 = -1, c1 = -1; for (s in best.c) { if (P.getX(+s) === best.x0) c0 = +s; if (P.getX(+s) === best.x1) c1 = +s; } var ways = nb[c0].map(function (v) { var w = [c0, v], sum = P.getY(v), n = 1; while (v !== c1 && n < 99) { var f = nb[v].filter(function (x) { return x !== w[w.length - 2]; })[0]; if (f == null) return null; w.push(v = f); sum += P.getY(v); n++; } return { w: w, y: sum / n }; }); if (ways.length !== 2 || !ways[0] || !ways[1]) return null; 
    // (which is which: what hangs on the edge of the upper lip goes up from it)
    ways.forEach(function (o) { o.up = 0; for (var j = 1; j < o.w.length; j++) { a = o.w[j - 1]; b = o.w[j]; i = E[a < b ? a + '_' + b : b + '_' + a][0][0]; for (q = 0; q < 3; q++) { var v = of(ix[i + q]); if (v !== a && v !== b && Math.abs(P.getX(v)) < .018 * k) o.up += P.getY(v) - (P.getY(a) + P.getY(b)) / 2; } } }); ways.sort(function (a, b) { return b.up - a.up; });
    ways.forEach(function (o, h) { for (var j = 1; j < o.w.length; j++) { a = o.w[j - 1]; b = o.w[j]; i = E[a < b ? a + '_' + b : b + '_' + a][0][0]; side[i] = h ? -1 : 1; todo.push(i); } });
    // which lip everything near belongs to: what is reached from the one before the other
    for (var h = 0; h < todo.length; h++) { i = todo[h]; for (q = 0; q < 3; q++) { a = of(ix[i + q]); b = of(ix[i + (q + 1) % 3]); (E[a < b ? a + '_' + b : b + '_' + a] || []).forEach(function (n) { if (!side[n[0]]) { side[n[0]] = side[i]; todo.push(n[0]); } }); } }
    var p = []; for (s in best.c) p.push([P.getX(+s) / k / MM, (P.getY(+s) - B.y) / k / MM, (P.getZ(+s) - B.z) / k / MM]); p.sort(function (a, b) { return a[0] - b[0]; });
    var l = [], run = null; p.forEach(function (v) { if (run && v[0] - run.x / run.n < 1.6) { run.x += v[0]; run.y += v[1]; run.z += v[2]; run.n++; } else { run = { x: v[0], y: v[1], z: v[2], n: 1 }; l.push(run); } }); L.pts = l.map(function (r) { return [r.x / r.n, r.y / r.n, r.z / r.n]; });
    L.cx = (best.x1 - best.x0) / 2 / k / MM; L.cz = (L.pts[0][2] + L.pts[L.pts.length - 1][2]) / 2; L.side = side; L.tris = tris; L.of = of; L.zone = in_; return L;
  }

  X.build = function (root, me, info) {
    if (!me || !me.geometry.index) return null; var g = me.geometry, A0 = g.attributes, B = info.ball, k = B.w / .0176, ix = Array.from(g.index.array), n0 = A0.position.count, L = cut(A0.position, ix, B, k); if (!L) { if (TW.test) console.log('no mouth found: ' + root.name); return null; }
    var F = Field(L, k, B), A = {}, n = n0, red = [], more = {}, side = {}, i, q; ['position', 'normal', 'uv', 'skinIndex', 'skinWeight', '_mat'].forEach(function (a) { A[a] = A0[a]; more[a] = []; });
    var skin = {}, mark = g.userData.scalp || {}; for (i = 0; i < n0; i++) if ((A._mat.getX(i) > .02 || mark[i]) && A._mat.getZ(i) < .5) skin[i] = 1;      // (lips and stubble are not marked as skin in the model, but hang together with it)
    var get = function (a, i, c) { return i < n0 ? A[a].getComponent(i, c) : more[a][(i - n0) * A[a].itemSize + c]; }, px = function (i, c) { return (get('position', i, c) - (c ? c > 1 ? B.z : B.y : 0)) / k / MM; };
    // one point more: between two others, or the same one again
    function between(a, b) {
      for (var at in more) { if (at === 'skinIndex' || at === 'skinWeight') continue; var c, m = [], s = A[at].itemSize; for (c = 0; c < s; c++) m.push((get(at, a, c) + get(at, b, c)) / 2); if (at === 'normal') { var l = Math.hypot(m[0], m[1], m[2]) || 1; m = m.map(function (x) { return x / l; }); } for (c = 0; c < s; c++) more[at].push(m[c]); }
      var w = {}, j; [a, b].forEach(function (i) { for (c = 0; c < 4; c++) { j = get('skinIndex', i, c); w[j] = (w[j] || 0) + get('skinWeight', i, c) / 2; } }); if (skin[a] || skin[b]) skin[n] = 1; var l4 = Object.keys(w).sort(function (x, y) { return w[y] - w[x]; }).slice(0, 4), sum = 0; l4.forEach(function (j) { sum += w[j]; }); for (c = 0; c < 4; c++) { more.skinIndex.push(+(l4[c] || 0)); more.skinWeight.push(l4[c] ? w[l4[c]] / sum : 0); } return n++;
    }
    // a ring through the lower lip: a small piece by the mouth that hangs together with nothing else. It is left as it is, and later goes with the lip in one piece
    var up = {}, root_ = function (i) { while (up[i] != null && up[i] !== i) i = up[i]; return i; }, sets = {}, ring = {}; L.tris.forEach(function (i) { var a = root_(L.of(ix[i])); for (q = 1; q < 3; q++) { var b = root_(L.of(ix[i + q])); if (a !== b) up[b] = a; } });
    L.tris.forEach(function (i) { var a = root_(L.of(ix[i])); (sets[a] = sets[a] || []).push(i); }); for (var c0 in sets) if (sets[c0].length < 150 && sets[c0].every(function (i) { return [0, 1, 2].every(function (q) { var v = ix[i + q]; return skin[v] && Math.abs(px(v, 0)) < 36 && Math.abs(px(v, 1) - F.line(px(v, 0))) < 16 && px(v, 2) > 0; }); })) sets[c0].forEach(function (i) { for (q = 0; q < 3; q++) ring[ix[i + q]] = 1; ring['t' + i] = 1; });
    L.tris = L.tris.filter(function (i) { return !ring['t' + i]; });
    // a point both lips share is made two; then each knows whose it is
    var mine = {}, tris = L.tris.map(function (i) { return { v: [ix[i], ix[i + 1], ix[i + 2]], s: L.side[i] || 0 }; }), gone = {}; L.tris.forEach(function (i) { gone[i] = 1; });
    tris.forEach(function (t) { for (q = 0; q < 3; q++) { var v = t.v[q]; if (!t.s) continue; if (side[v] == null) side[v] = t.s; else if (side[v] !== t.s && Math.abs(px(v, 0)) < L.cx * .97 && Math.abs(px(v, 1) - F.line(px(v, 0))) < 3) { if (mine[v] == null) { mine[v] = between(v, v); side[mine[v]] = t.s; } t.v[q] = mine[v]; } } });
    // more points round the lips, so that they open in a curve: every edge that is too long is halved, on both its sides alike
    for (var pass = 0; pass < 3; pass++) {
      var half = {}, next = []; tris.forEach(function (t) {
        var m = [0, 1, 2].map(function (q) { var a = t.v[q], b = t.v[(q + 1) % 3], dx = px(a, 0) - px(b, 0), dy = px(a, 1) - px(b, 1), dz = px(a, 2) - px(b, 2), x = (px(a, 0) + px(b, 0)) / 2, y = (px(a, 1) + px(b, 1)) / 2, z = (px(a, 2) + px(b, 2)) / 2, far = Math.max(Math.abs(y - F.line(x)), Math.abs(x) - L.cx), want = far < 7 ? 2.7 : far < 15 ? 4.4 : 7; if (far > 26 || !L.zone(px(a, 0), px(a, 1), px(a, 2)) && !L.zone(px(b, 0), px(b, 1), px(b, 2)) || dx * dx + dy * dy + dz * dz < want * want) return -1; var e = a < b ? a + '_' + b : b + '_' + a; if (half[e] == null) { half[e] = a < b ? between(a, b) : between(b, a); if (side[a] === side[b]) side[half[e]] = side[a]; else side[half[e]] = side[a] || side[b]; } return half[e]; }), v = t.v, c = m.filter(function (x) { return x >= 0; }).length, add = function (a, b, c) { next.push({ v: [a, b, c], s: t.s }); };
        if (!c) { next.push(t); return; } if (c === 3) { add(v[0], m[0], m[2]); add(v[1], m[1], m[0]); add(v[2], m[2], m[1]); add(m[0], m[1], m[2]); return; }
        if (c === 1) { q = m[0] >= 0 ? 0 : m[1] >= 0 ? 1 : 2; add(v[q], m[q], v[(q + 2) % 3]); add(m[q], v[(q + 1) % 3], v[(q + 2) % 3]); return; }
        q = m[0] < 0 ? 0 : m[1] < 0 ? 1 : 2; var a = v[q], b = v[(q + 1) % 3], d = v[(q + 2) % 3], e1 = m[(q + 1) % 3], e2 = m[(q + 2) % 3]; add(d, e2, e1); add(a, b, e1); add(a, e1, e2);
      }); tris = next;
    }
    // the two edges, as they are now
    var E = {}, at = {}, id = function (v) { var q = Math.round(px(v, 0) * 50) + ',' + Math.round(px(v, 1) * 50) + ',' + Math.round(px(v, 2) * 50); return at[q] == null ? at[q] = v : at[q]; }; L.edge = { '1': {}, '-1': {} };
    tris.forEach(function (t) { for (q = 0; q < 3; q++) { var a = id(t.v[q]), b = id(t.v[(q + 1) % 3]), e = a < b ? a + '_' + b : b + '_' + a; E[e] = E[e] ? 1 : [t.v[q], t.v[(q + 1) % 3], t.s]; } });
    for (var e in E) if (E[e] !== 1 && E[e][2] && [0, 1].every(function (j) { var v = E[e][j]; return Math.abs(px(v, 0)) < L.cx + .8 && Math.abs(px(v, 1) - F.line(px(v, 0))) < 1.8 && px(v, 2) > L.cz - 4; })) { L.edge[E[e][2]][E[e][0]] = L.edge[E[e][2]][E[e][1]] = 1; L.tip = E[e][0]; }
    var out = []; for (i = 0; i < ix.length; i += 3) if (!gone[i]) out.push(ix[i], ix[i + 1], ix[i + 2]); tris.forEach(function (t) { out.push(t.v[0], t.v[1], t.v[2]); });
    if (TW.test) X.last = { L: L, row: [1, -1].map(function (s) { return Object.keys(L.edge[s]).map(function (v) { return [0, 1, 2].map(function (c) { return +px(+v, c).toFixed(1); }).concat(side[v] || 0); }).sort(function (a, b) { return a[0] - b[0]; }); }) };
    for (i = 0; i < n; i++) if (skin[i] && get('_mat', i, 0) < .9) { var dx = Math.abs(px(i, 0)) - L.cx, dl = px(i, 1) - F.line(px(i, 0)); if (dx < 1 && dl < 7 && dl > -10 && px(i, 2) > L.cz - 3) red.push(i); }
    // how each of them moves
    var mo = [[], [], []]; function set(i, r, what, light, f, w) { var f2 = f == null ? 1 : f; for (var c = 0; c < 3; c++) { mo[0][i * 4 + c] = r.jaw[c] / U; mo[1][i * 4 + c] = r.wide[c] * f2 / U; } mo[0][i * 4 + 3] = 1 - r.w; mo[1][i * 4 + 3] = w == null ? 1 - r.brow : w; mo[2][i * 4] = r.up * f2 / U; mo[2][i * 4 + 1] = r.low * f2 / U; mo[2][i * 4 + 2] = (what || 0) / 4; mo[2][i * 4 + 3] = light == null ? 1 : light; }
    var head = {}; me.skeleton.bones.forEach(function (b, j) { if (/^(Head|neck)/.test(b.name)) head[j] = 1; });
    for (i = 0; i < n; i++) { var y = px(i, 1), on = y > -165 && y < 60 && Math.abs(px(i, 0)) < 95 && head[get('skinIndex', i, 0)] && (skin[i] || get('_mat', i, 1) > .55 && Math.abs(y + 72) < 14 && px(i, 2) > 0); if (on) set(i, F.at(px(i, 0), y, px(i, 2), Math.abs(y - F.line(px(i, 0))) < 6 && side[i] || 0)); else set(i, NONE); }
    ring = Object.keys(ring).filter(function (i) { return i[0] !== 't'; }).map(Number); if (ring.length) { var rx = 0, rz = 0; ring.forEach(function (i) { rx += px(i, 0) / ring.length; rz += px(i, 2) / ring.length; }); var rr = copy(F.at(rx, F.line(rx) - 2, rz, -1)), own = {}; ring.forEach(function (i) { set(i, rr); own[i] = 1; }); if (TW.test) console.log('a ring in the lip: ' + root.name + ' ' + ring.length);
      for (i = 0; i < out.length; i += 3) if (own[out[i]] && Math.max(px(out[i], 1), px(out[i + 1], 1), px(out[i + 2], 1)) > F.line(rx) + 1) { out.splice(i, 3); i -= 3; } }      // (what of it was hidden between the lips is left out)
    inside();

    // the inside. Rings go back from the edge of each lip: round it, up behind it to where the gum begins, over the roof (or the floor) of the mouth, and together at the back
    function add(x, y, z, r, what, light, f, w, uvw) { more.position.push(x * k * MM, y * k * MM + B.y, z * k * MM + B.z); more.normal.push(0, 0, 1); more.uv.push(uvw[0], uvw[1]); for (var c = 0; c < 4; c++) { more.skinIndex.push(c ? 0 : L.bone); more.skinWeight.push(c ? 0 : 1); more._mat.push(c ? c === 1 ? .3 : 0 : 1); } set(n, r, what, light, f, w); return n++; }
    function inside() {
      for (i = 0; i < 4; i++) if (i === 0 || get('skinWeight', L.tip, i) > get('skinWeight', L.tip, L.bi || 0)) { L.bi = i; L.bone = get('skinIndex', L.tip, i); } var first = n, tri = [], uv0 = [get('uv', L.tip, 0), get('uv', L.tip, 1)], front = -99; for (var v = 0; v < first; v++) if (Math.abs(px(v, 0)) < 3 && Math.abs(px(v, 1) - F.line(0)) < 9 && get('_mat', v, 0) > .3) front = Math.max(front, px(v, 2));
      var y0 = F.line(0), z0 = L.pts[Math.floor(L.pts.length / 2)][2], zt = Math.min(z0 - 2.2, front - 8), R = [[1.2, 1.2, 1, .8, 1], [3.2, 3.4, 1, .5, .9], [9.5, 4.6, 1, .3, .7], [9.5, 13, 1.06, .22, .4], [9.5, 30, 1.12, .13, .1], [0, 46, .9, .06, 0]];
      [1, -1].forEach(function (s) {
        var row = Object.keys(L.edge[s]).map(Number).sort(function (a, b) { return px(a, 0) - px(b, 0); }), l = [], last = null; row.forEach(function (v) { if (l.length && px(v, 0) - px(l[l.length - 1], 0) < .25) return; l.push(v); });
        l.forEach(function (v, j) {
          var x = px(v, 0), y = px(v, 1), z = px(v, 2), u = M.sat(Math.abs(x) / L.cx), e = 1 - Math.pow(u, 8), a = F.at(x, y, z, s), col = [], edge = copy(a); if (j === 0 || j === l.length - 1) e = 0; col.push(add(x, y, z, edge, .15, 1, 1, 1, uv0));
          R.forEach(function (q, h) { var f = M.lerp(1, .35, ss(0, 1, q[1] / 20)), X = x * q[2], Y = y + s * q[0] * (e && .12 + .88 * e) * (s < 0 ? .95 : 1), Z = h > 2 ? Math.min(z - 4, zt - q[1] - x * x * .01) : Math.min(z - q[1] * (.35 + .65 * e), h > 1 ? zt + 1.4 - x * x * .012 : 99), r; if (h < 2) { r = copy(edge); } else if (h === 5) { Y = y0; r = scale(F.at(0, -104, 0, -1), 0); r = copy(F.at(0, y0 - 2, Z, -1)); r = scale(r, .5); } else { r = copy(F.at(0, s > 0 ? y0 : Math.min(Y, y0 - 6), Math.max(Z, -20), s)); if (s < 0) { r.w = 1; } r = u > .9 ? mix(r, edge, (u - .9) * 10) : r; } col.push(add(X, Y, Z, r, 1, q[3], h < 2 ? 1 : q[4], 1, uv0)); });
          if (last) for (var h = 1; h < col.length; h++) { var p = last, c = col; if (s > 0) tri.push(p[h - 1], p[h], c[h - 1], c[h - 1], p[h], c[h]); else tri.push(p[h - 1], c[h - 1], p[h], c[h - 1], c[h], p[h]); } last = col;
        });
      });
      // teeth, one by one, on an arch. Their own place on the picture: across a tooth, and from the gum to its edge
      var W = [4.3, 3.4, 3.9, 3.6, 3.5, 5], W2 = [2.8, 3.1, 3.6, 3.6, 3.7, 5.4]; [1, -1].forEach(function (s) {
        var w = s > 0 ? W : W2, zf = zt - (s > 0 ? 0 : 2.4), arch = function (a) { var x = 0, z = 0, st = .5; for (var q = 0; q < a; q += st) { var sl = .118 * x; var l = st / Math.sqrt(1 + sl * sl); x += l; z -= sl * l; } return [x, zf + z]; }, a = 0; w.forEach(function (hw, j) {
          var c = arch(a + hw), c0 = arch(a), c1 = arch(a + 2 * hw), nx = -(c1[1] - c0[1]), nz = c1[0] - c0[0], l = Math.hypot(nx, nz); nx /= l; nz /= l; a += 2 * hw + .12; var hgt = (s > 0 ? [10, 8.8, 10.4, 8.6, 8, 7] : [8.6, 8.8, 10, 8.4, 7.8, 7])[j], tip = s > 0 ? [-1.6, -.9, -1.9, -.6, -.3, 0][j] : [.3, .3, .5, -1.4, -3.6, -6][j];
          [1, -1].forEach(function (m) { var grid = [], ta = (j * 7 + (m > 0 ? 3 : 0) + (s > 0 ? 0 : 5)) % 11 / 11; for (var r = 0; r < 5; r++) for (var q = 0; q < 5; q++) { var p = q / 4 * 2 - 1, v = r / 4, wd = hw * (.86 + .14 * Math.sin(v * 2.2)) * .985, bulge = 1.05 * (1 - p * p * p * p) + .5 * Math.sin(v * 3) - (v > .9 ? .8 : 0), corner = r === 4 ? .55 * p * p * (j === 2 ? 3 : 1) : 0, Y = y0 + tip + s * (hgt * (1 - v) + corner), Xx = m * (c[0] + nz * p * wd + nx * bulge), Zz = c[1] - nx * p * wd + nz * bulge;
            Y += .7 * (F.line(Xx) - y0); var rr = s > 0 ? NONE : jaw(Xx, Y, Zz); grid.push(add(Xx, Y, Zz, rr, 2, (.95 - .10 * j) * (.8 + .2 * ta), 0, q / 4, uv0)); mo[2][(n - 1) * 4] = 0; mo[2][(n - 1) * 4 + 1] = v; }
            for (r = 0; r < 4; r++) for (q = 0; q < 4; q++) { var i0 = grid[r * 5 + q], i1 = grid[r * 5 + q + 1], i2 = grid[r * 5 + 5 + q], i3 = grid[r * 5 + 6 + q]; if (m * s > 0) tri.push(i0, i2, i1, i1, i2, i3); else tri.push(i0, i1, i2, i1, i3, i2); } });
        });
      });
      // the tongue: a low mound with a furrow down its middle. Its tip can go up behind the teeth
      var gr = [], NX = 9, NZ = 8; for (var r = 0; r < NZ; r++) for (q = 0; q < NX; q++) { var p = q / (NX - 1) * 2 - 1, v = r / (NZ - 1), wide = 15.5 * Math.sqrt(1 - Math.pow(1 - Math.min(1, v * 1.7 + .05), 2.4)), x = p * wide, z = zt - 5.5 - v * 33 - 3 * p * p, y = y0 - 5.5 + 3.5 * ss(0, .5, v) - 6 * p * p * p * p - .9 * Math.exp(-p * p * 30) - (r ? 0 : 4), j = jaw(x, y, z); j.up = 6.5 * (1 - v) * (1 - .4 * p * p); gr.push(add(x, y, z, j, 3, .75 - .6 * v, 1, 1, uv0)); mo[1][(n - 1) * 4] = 0; }
      for (r = 0; r < NZ - 1; r++) for (q = 0; q < NX - 1; q++) { var a = gr[r * NX + q], b = gr[r * NX + q + 1], c = gr[(r + 1) * NX + q], d = gr[(r + 1) * NX + q + 1]; tri.push(a, b, c, b, d, c); }
      // which way each of these faces
      var N = {}, e1 = new V3(), e2 = new V3(), e0 = new V3(), P3 = function (i, o) { return o.set(get('position', i, 0), get('position', i, 1), get('position', i, 2)); }; for (i = 0; i < tri.length; i += 3) { P3(tri[i], e0); P3(tri[i + 1], e1).sub(e0); P3(tri[i + 2], e2).sub(e0); e1.cross(e2); for (q = 0; q < 3; q++) { var o = N[tri[i + q]] = N[tri[i + q]] || new V3(); o.add(e1); } } for (var m in N) { N[m].normalize(); var b3 = (+m - n0) * 3; more.normal[b3] = N[m].x; more.normal[b3 + 1] = N[m].y; more.normal[b3 + 2] = N[m].z; }
      for (i = 0; i < tri.length; i++) out.push(tri[i]); L.inner = tri.length / 3;
    }
    function jaw(x, y, z) { var r = copy(F.at(0, -90, 20, -1)), ry = y + 40, rz = z + 68, cs = Math.cos(TURN), sn = Math.sin(TURN); r.w = 1; r.jaw = [0, ry * cs - rz * sn - ry, (rz * cs + ry * sn - rz) * .8]; r.wide = [0, 0, 0]; r.up = r.low = r.brow = 0; return r; }

    // (and the lips take the light as skin does)
    red.forEach(function (i) { if (i < n0) A._mat.setX(i, .95); else more._mat[(i - n0) * 4] = .95; });
    // the new points go to every model that shared the old ones, so that nothing is kept twice
    var N = {}; for (var a in A) { var s = A[a].itemSize, src = A[a], arr = new (src.isInterleavedBufferAttribute ? src.data.array : src.array).constructor(n * s), b = new T.BufferAttribute(arr, s, src.normalized); for (i = 0; i < n; i++) for (q = 0; q < s; q++) b.setComponent(i, q, get(a, i, q)); N[a] = b; }
    root.traverse(function (o) { if (o.isSkinnedMesh && o !== me && o.geometry.attributes.position === A0.position) for (var a in N) o.geometry.setAttribute(a, N[a]); });
    for (a in N) g.setAttribute(a, N[a]); mo.forEach(function (m, j) { var b = new T.BufferAttribute(new Int16Array(n * 4), 4, true); for (i = 0; i < n * 4; i++) b.array[i] = Math.round(M.clamp(m[i], -1, 1) * 32767); g.setAttribute('aMo' + j, b); });
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
    root.traverse(function (o) { if (o.name === 'Strands') hair(o, F); }); if (TW.test) X.last[root.name] = L; root.userData.mouth = { cx: L.cx, tris: out.length / 3 - ix.length / 3, points: n - n0 }; return F;
  };
  var NONE = { jaw: [0, 0, 0], w: 0, wide: [0, 0, 0], up: 0, low: 0, brow: 0 };
  function copy(r) { return { jaw: r.jaw.slice(), w: r.w, wide: r.wide.slice(), up: r.up, low: r.low, brow: 0 }; }
  function scale(r, f) { r.jaw = r.jaw.map(function (x) { return x * f; }); r.w *= f; r.wide = [0, 0, 0]; r.up *= f; r.low *= f; return r; }
  function mix(a, b, u) { var r = copy(a), l = function (x, y) { return x + (y - x) * u; }; r.jaw = a.jaw.map(function (x, i) { return l(x, b.jaw[i]); }); r.wide = a.wide.map(function (x, i) { return l(x, b.wide[i]); }); r.w = l(a.w, b.w); r.up = l(a.up, b.up); r.low = l(a.low, b.low); return r; }

  // a strand goes as one with the skin it grows out of (aHair.y is 0 where one begins); the shape under a beard goes point by point
  function hair(o, F) {
    var g = o.geometry, P = g.attributes.position, H = g.attributes.aHair, n = P.count, a = [0, 1, 2].map(function () { return new Int16Array(n * 4); }), r = NONE, k = F.k, B = F.B;
    for (var i = 0; i < n; i++) { if (H.getX(i) === 0 || H.getY(i) === 0) { var x = P.getX(i) / k / MM, y = (P.getY(i) - B.y) / k / MM, z = (P.getZ(i) - B.z) / k / MM; r = y > 12 && y > 40 || y > 0 && z < 0 ? NONE : F.at(x, y, z, 0, true); } for (var c = 0; c < 3; c++) { a[0][i * 4 + c] = r.jaw[c] / U * 32767; a[1][i * 4 + c] = r.wide[c] / U * 32767; } a[0][i * 4 + 3] = (1 - r.w) * 32767; a[1][i * 4 + 3] = (1 - r.brow) * 32767; a[2][i * 4] = r.up / U * 32767; a[2][i * 4 + 1] = r.low / U * 32767; a[2][i * 4 + 3] = 32767; }
    a.forEach(function (b, j) { g.setAttribute('aMo' + j, new T.BufferAttribute(b, 4, true)); });
  }

  // ------------------------------------------------------------------ for the shaders: what to add to a point, and how to turn what is on the jaw
  X.uniforms = function () { return { uMouth: { value: new T.Vector4(0, 0, 0, 0) }, uTongue: { value: 0 }, uBrow: { value: 0 } }; };
  X.VERT = 'attribute vec4 aMo0, aMo1, aMo2; uniform vec4 uMouth; uniform float uTongue, uBrow; varying vec4 vMo;\n' +
    'vec3 twMouth() { float what = aMo2.z * 4.0, w = uMouth.y; vec3 d = aMo0.xyz * uMouth.x + aMo1.xyz * (w < 0.0 ? w * vec3(1.6, 1.0, 1.7) : vec3(w)); if (what < 1.5) { d.y += aMo2.x * uMouth.z - aMo2.y * uMouth.w; d.z += aMo2.x * uMouth.z * 0.2 - abs(aMo2.y) * max(0.0, -uMouth.w) * 0.5; } else if (what > 2.5) d.y += aMo2.x * uTongue; if (what < 0.01) d.y += (1.0 - aMo1.w) * uBrow * 0.0035 * ' + (1000 / U).toFixed(3) + '; return d * ' + (U * MM).toFixed(4) + '; }\n' +
    'vec3 twJawN(vec3 n) { float a = (1.0 - aMo0.w) * uMouth.x * ' + TURN + ', c = cos(a), s = sin(a); return vec3(n.x, n.y * c - n.z * s, n.z * c + n.y * s); }\n';
  // the inside of a mouth: red and wet, darker further in and while it is hardly open; teeth, each a little different, with dark between them
  X.FRAG = [
    'if (vMo.x > 0.01) { float open = clamp(uMouth.x * 2.2 + uMouth.z * 0.35 + uMouth.w * 0.3, 0.0, 1.0), lit = vMo.y * mix(0.35, 1.0, open) * (gl_FrontFacing || vMo.x < 1.5 ? 1.0 : 0.45); vec3 hue = clamp(uTone / max(dot(uTone, vec3(0.3333)), 0.01) / vec3(1.38, 0.92, 0.70), 0.45, 1.3);',
    '  if (vMo.x > 1.5 && vMo.x < 2.5) { float v = vMo.w, a = vMo.z, side = abs(a * 2.0 - 1.0), gum = 1.0 - smoothstep(0.0, 0.06, v - 0.16 - 0.14 * side * side); vec3 t = mix(vec3(0.50, 0.40, 0.26), vec3(0.66, 0.60, 0.47), smoothstep(0.2, 0.75, v)); t = mix(t, vec3(0.50, 0.52, 0.52), smoothstep(0.86, 1.0, v) * 0.5); t *= 1.0 - 0.75 * smoothstep(0.80, 1.0, side); t *= mix(vec3(1.0), hue, 0.5) * mix(0.72, 1.0, smoothstep(0.10, 0.40, dot(uTone, vec3(0.3333)))); diffuseColor.rgb = mix(t, vec3(0.36, 0.11, 0.10) * hue, gum) * lit; rpSkin = 0.25; twRough = 0.34; }',
    '  else { float in_ = vMo.x > 2.5 ? 1.0 : smoothstep(0.15, 0.9, vMo.x); vec3 c = (vMo.x > 2.5 ? vec3(0.36, 0.12, 0.11) : vec3(0.31, 0.06, 0.052)) * hue; diffuseColor.rgb = mix(diffuseColor.rgb, c, in_) * mix(1.0, lit, smoothstep(0.1, 0.5, vMo.x)); rpSkin = mix(rpSkin, 0.4, in_); twRough = mix(twRough, 0.42, in_); }',
    '  twTilt *= 0.0; rpCav = 0.0; twWet = vMo.x > 1.5 ? lit * 0.7 : vMo.x > 0.5 ? lit * 0.2 : 1.0; }'].join('\n');
})();
