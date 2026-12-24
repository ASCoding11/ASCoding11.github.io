/*
 * Rock (RP.Rocks): scanned cliffs and boulders (Poly Haven, CC0) set into the hillsides. The ground itself is a grid of
 * heights two metres apart, so on its own every cliff is a smooth slope with a photograph of rock on it; these give it
 * ledges, cracks and a skyline.
 *
 *   assets/rocks.bin   eight rocks at four levels of detail, made by tools/rocks (pack.mjs describes the file)
 *   Rk.clothe(o)       covers the steep open slopes of a map with faces, puts boulders where cliffs meet the ground or the
 *                      sea, and leaves plants on the ledges. Nothing it places reaches over a road, a building or ground
 *                      people walk on. No collision: the slopes behind are already too steep to climb
 *   Rk.stone(...)      one loose rock
 *
 * They are drawn by flora.js (F.set) in the land's own material (landmat.js), so stone and ground always match.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, Rk = RP.Rocks = {}, F = RP.Flora, VERSION = 3, SHAPE = {};
  var FACES = [['faceA', 0.42], ['faceB', 0.62], ['faceC', 0.8], ['faceD', 1]];   // (with running shares)

  Rk.load = function () {
    return fetch('assets/rocks.bin?v=' + VERSION).then(function (r) { if (!r.ok) throw new Error('rocks'); return r.arrayBuffer(); }).then(function (buf) {
      var len = new DataView(buf).getUint32(0, true), base = 4 + len;
      JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))).forEach(function (k) {
        SHAPE[k.name] = k; k.buf = buf; k.base = base;
        F.MODEL[k.name] = function (lod) { return geometry(k, k.lods[RP.R.qname === 'low' ? lod + 1 : lod]); };   // (five levels: Low uses the four coarser ones)
        F.KIND[k.name] = [k.kind, k.kind === 'face' ? 7.4 : 2.1, 0, 1, function () { return RP.mat.land; }];
      });
    });
  };
  function geometry(k, L) {
    var g = new T.BufferGeometry(), p = new Int16Array(k.buf, k.base + L.p, L.n * 3), v = new Uint8Array(k.buf, k.base + L.v, L.n * 2), P = new Float32Array(L.n * 3), C = new Uint8Array(L.n * 4), i;
    for (i = 0; i < P.length; i++) P[i] = p[i] * L.s;
    for (i = 0; i < L.n; i++) { var t = (0.4 + 0.75 * M.smooth(v[i * 2] / 215)) * Math.pow(v[i * 2 + 1] / 128, 0.55); C[i * 4] = C[i * 4 + 1] = C[i * 4 + 2] = Math.round(Math.sqrt(M.clamp(t / 2, 0, 1)) * 255); C[i * 4 + 3] = 252; }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(k.buf, k.base + L.q, L.n * 3), 3, true)); g.setAttribute('aCol', new T.BufferAttribute(C, 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(k.buf, k.base + L.x, L.i), 1));
    return g;
  }
  var _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _q = new T.Quaternion(), _n = new T.Vector3();
  // limestone goes from grey to buff along the coast, and no two blocks are quite the same
  function tint(x, y, z, r, by) { var b = M.noise2(x * 0.017 + 9, z * 0.017 + y * 0.03), k = 0.99 + (by || 0.26) * (r() - 0.5); return [k * (0.97 + 0.12 * b), k, k * (1.05 - 0.17 * b)]; }

  // one loose rock about 2 s metres across; tall stretches it upward
  Rk.stone = function (x, y, z, s, r, tall) {
    var k = 'stone' + 'ABCD'[Math.floor(r() * 3.999)];
    _q.setFromEuler(new T.Euler((r() - 0.5) * 0.9, r() * 6.283, (r() - 0.5) * 0.9));
    _x.set(1, 0, 0).applyQuaternion(_q); _y.set(0, 1, 0).applyQuaternion(_q); _z.set(0, 0, 1).applyQuaternion(_q);
    if (tall) { _x.y *= tall; _y.y *= tall; _z.y *= tall; }
    F.set(k, x, y, z, _x, _y, _z, s, tint(x, y, z, r));
    return k;
  };
  // the last rock set down stops people, when it stands high enough out of the ground to be in their way
  function solid(name, x, y, z, s) {
    var k = SHAPE[name], L = k.lods[3], p = new Int16Array(k.buf, k.base + L.p, L.n * 3), g = W.terrainH(x, z), yaw = Math.atan2(-_x.z, _x.x), c = Math.cos(yaw), sn = Math.sin(yaw), top = -1e9, u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (var i = 0; i < L.n; i++) {
      var a = p[i * 3] * L.s * s, b = p[i * 3 + 1] * L.s * s, d = p[i * 3 + 2] * L.s * s, wx = _x.x * a + _y.x * b + _z.x * d, wy = y + _x.y * a + _y.y * b + _z.y * d, wz = _x.z * a + _y.z * b + _z.z * d;
      if (wy < g + 0.15) continue; var u = wx * c - wz * sn, v = wx * sn + wz * c; top = Math.max(top, wy); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    if (top < g + 0.5) return; var mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
    W.addBox({ x: x + mu * c + mv * sn, z: z - mu * sn + mv * c, y0: g - 1, y1: g + (top - g) * 0.86, hx: (u1 - u0) * 0.39, hz: (v1 - v0) * 0.39, yaw: yaw, mat: 'stone', kind: 'rock' });
  }

  // o: bounds, seed, far (a coast only seen from a distance: fewer, larger pieces), road(x, z, more) is this on a road or within `more` metres of one, stretches(x, z, m) the pieces of road within m metres, built(x, z) is something built
  // here, walk(x, z) do people get to this place, skip(x, z, h) leave this place alone, green(x, z, h, slope) how much grows here (0..1), wild(x, z) boulders
  // allowed at this shore; clear(x, z, r) nothing comes up within r metres of here (a garden); anew(x, z, r) neither here:
  // a place whose own ground (ground(x, z)) is not the one the rocks are being given out on. It gets its own in a second
  // pass, which is told what already stands beside it (among: the first pass's list, `beside`) and lays no boulders (bare).
  // not(x, z): the piece whose middle is there isn't put up (a face wider than the spur it hangs on); all others stay as they are
  Rk.clothe = function (o) {
    var r = M.rng(o.seed || 4211), b = o.bounds, low = RP.R.qname === 'low', done = {}, beside = [], faces = 0, stones = 0, moved = 0, i, j, x, z, h;
    function near(x, z, s, far) {
      var cx = Math.floor(x / 24), cz = Math.floor(z / 24);
      for (var a = -1; a < 2; a++) for (var c = -1; c < 2; c++) { var l = done[(cx + a) * 4096 + cz + c]; if (l) for (var i = 0; i < l.length; i += 4) { var dx = l[i] - x, dz = l[i + 2] - z, dy = l[i + 1] - h, d = (s + l[i + 3]) * far; if (dx * dx + dz * dz + dy * dy < d * d) return true; } }
      return false;
    }
    function mark(x, y, z, s) { var k = Math.floor(x / 24) * 4096 + Math.floor(z / 24); (done[k] || (done[k] = [])).push(x, y, z, s); }
    (o.among || []).forEach(function (q) { mark(q[0], q[1], q[2], q[3]); });
    // the outermost points of a face (its coarsest level, without the walls that run back into the hill)
    function rim(name) { var k = SHAPE[name]; if (k.rim) return k.rim; var L = k.lods[3], p = new Int16Array(k.buf, k.base + L.p, L.n * 3), out = []; for (var i = 0; i < L.n; i++) if (p[i * 3 + 2] * L.s > -3) out.push(p[i * 3] * L.s, p[i * 3 + 1] * L.s, p[i * 3 + 2] * L.s); return (k.rim = out); }
    function fits(name, cx, cy, cz, s) {
      var p = rim(name), bad = 0, n = p.length / 3;
      for (var i = 0; i < p.length; i += 3) {
        var a = p[i] * s, c = p[i + 1] * s, d = p[i + 2] * s, wx = cx + _x.x * a + _y.x * c + _z.x * d, wy = cy + _x.y * a + _y.y * c + _z.y * d, wz = cz + _x.z * a + _y.z * c + _z.z * d, g = W.terrainH(wx, wz);
        if (wy < g + 0.05) continue;   // inside the hill
        if (o.built(wx, wz) || o.road(wx, wz, 1.4)) return false;
        if (g > 0.6 && wy - g > (o.walk(wx, wz) ? 0.6 : 1.3)) { W.terrainN(wx, wz, _n); if (_n.y > 0.8 && ++bad > n * 0.035) return false; }   // over ground people can walk on, or standing up over a brow
      }
      return true;
    }
    // How far a face stands up through a road (fits() looks at its rim alone, and a finer shape reaches further): 0 where it
    // keeps clear. Every level of detail counts, and the middles of its bigger triangles
    function pokes(name, cx, cy, cz, s) {
      var S = o.stretches ? o.stretches(cx, cz, 5.2 * s) : [], k = SHAPE[name], up = 0; if (!S.length) return 0;
      function at(wx, wy, wz) {
        for (var q = 0; q < S.length; q++) {
          var A = S[q][0].a, B = S[q][0].b, dx = B[0] - A[0], dz = B[1] - A[1], t = M.clamp(((wx - A[0]) * dx + (wz - A[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = wx - A[0] - dx * t, ez = wz - A[1] - dz * t, w = S[q][1] + 0.2;
          if (ex * ex + ez * ez < w * w) { var d = wy - (A[2] + (B[2] - A[2]) * t); if (d > -0.12 && d < (S[q][0].tunnel ? 5.4 : 3.4) && d + 0.12 > up) up = d + 0.12; }
        }
      }
      for (var l = 1; l < 4; l++) {
        var L = k.lods[l], p = new Int16Array(k.buf, k.base + L.p, L.n * 3), X = new Uint16Array(k.buf, k.base + L.x, L.i), V = new Float32Array(L.n * 3), e, i;
        for (i = 0; i < V.length; i += 3) { var a = p[i] * L.s * s, c = p[i + 1] * L.s * s, d = p[i + 2] * L.s * s; at(V[i] = cx + _x.x * a + _y.x * c + _z.x * d, V[i + 1] = cy + _x.y * a + _y.y * c + _z.y * d, V[i + 2] = cz + _x.z * a + _y.z * c + _z.z * d); }
        if (l > 1) for (i = 0; i < X.length; i += 3) { var u = X[i] * 3, v = X[i + 1] * 3, w = X[i + 2] * 3; for (e = 0; e < 4; e++) { var wu = e === 0 ? 1 / 3 : e === 1 ? 0 : 0.5, wv = e === 0 ? 1 / 3 : e === 2 ? 0 : 0.5, ww = 1 - wu - wv; at(V[u] * wu + V[v] * wv + V[w] * ww, V[u + 1] * wu + V[v + 1] * wv + V[w + 1] * ww, V[u + 2] * wu + V[v + 2] * wv + V[w + 2] * ww); } }
      }
      return up;
    }
    // does any of it come out of the ground in a place that is to stay clear?
    function into(name, cx, cy, cz, s) {
      var a0 = o.clear && o.clear(cx, cz, 5.2 * s), b0 = o.anew && o.anew(cx, cz, 5.2 * s); if (!a0 && !b0) return false;
      var k = SHAPE[name], L = k.lods[1], p = new Int16Array(k.buf, k.base + L.p, L.n * 3);
      for (var i = 0; i < L.n * 3; i += 3) {
        var a = p[i] * L.s * s, c = p[i + 1] * L.s * s, d = p[i + 2] * L.s * s, wx = cx + _x.x * a + _y.x * c + _z.x * d, wz = cz + _x.z * a + _y.z * c + _z.z * d;
        var wy = cy + _x.y * a + _y.y * c + _z.y * d; if ((a0 && o.clear(wx, wz, 0) && wy > W.terrainH(wx, wz) - 0.1) || (b0 && o.anew(wx, wz, 0) && wy > o.ground(wx, wz) - 0.1)) return true;
      }
      return false;
    }
    function ledges(name, cx, cy, cz, s, grow, mute) {
      var k = SHAPE[name], L = k.lods[2], p = new Int16Array(k.buf, k.base + L.p, L.n * 3), q = new Int8Array(k.buf, k.base + L.q, L.n * 3), want = Math.round(grow * s * 3.4 + r());
      for (var t = 0; t < 40 && want > 0; t++) {
        var i = Math.floor(r() * L.n) * 3, ny = (_x.y * q[i] + _y.y * q[i + 1] + _z.y * q[i + 2]) / 127; if (ny < 0.55 || p[i + 2] * L.s < -2) continue;
        var a = p[i] * L.s * s, c = p[i + 1] * L.s * s, d = p[i + 2] * L.s * s, wx = cx + _x.x * a + _y.x * c + _z.x * d, wy = cy + _x.y * a + _y.y * c + _z.y * d, wz = cz + _x.z * a + _y.z * c + _z.z * d;
        if (wy < W.terrainH(wx, wz) + 0.2) continue; want--;
        var u = r(), kd = u < 0.34 ? 'rosemary' : u < 0.52 ? 'lentisk' : u < 0.55 ? 'broom' : u < 0.82 ? 'straw' : 'grass', sz = /straw|grass/.test(kd) ? 0.8 + r() * 0.7 : 0.4 + r() * 0.5, g = 0.85 + r() * 0.3;
        var py = r() * 6.28, pt = 0.8 + r() * 0.4; if (!mute) F.plant(kd, wx, wy - 0.12, wz, py, sz, pt, [g, g, g]);
      }
    }
    // One face at (px, pz), s times its scanned size (some 10 metres), unless the ground there bends too much for it or it
    // would reach over something. out: how far its middle stands out of the hill, in its own sizes. big: a slab of a high wall
    function face(px, pz, s, out, big) {
      var v = r(), w = r(), up = r(); h = W.terrainH(px, pz);
      for (var tries = 0; tries < 3; tries++, s *= 0.72) {
        // the slope over the whole piece, not only under its middle
        var L = s * 3.2, gx = (W.terrainH(px + L, pz) - W.terrainH(px - L, pz)) / (2 * L), gz = (W.terrainH(px, pz + L) - W.terrainH(px, pz - L)) / (2 * L);
        if (big) { L = Math.min(2, s); gx = (W.terrainH(px + L, pz) - W.terrainH(px - L, pz)) / (2 * L); gz = (W.terrainH(px, pz + L) - W.terrainH(px, pz - L)) / (2 * L); }   // (a wall is only a few metres deep)
        _z.set(-gx, 1, -gz).normalize(); if (_z.y > (big ? 0.5 : 0.8) || s < 0.45) return false;
        _x.set(_z.z, 0, -_z.x).normalize(); _y.crossVectors(_z, _x);
        // how far the ground is from that plane, on average and at worst
        var sum = 0, sq = 0, m = 0; for (i = -2; i < 3; i++) for (j = -2; j < 3; j++) { var ex = px + (_x.x * i + _y.x * j) * s * 2, ey = h + (_x.y * i + _y.y * j) * s * 2, ez = pz + (_x.z * i + _y.z * j) * s * 2, e = (W.terrainH(ex, ez) - ey) * _z.y; sum += e; sq += e * e; m++; }
        sum /= m; var dev = Math.sqrt(Math.max(0, sq / m - sum * sum)); if (dev > s * (big ? 0.7 : 1.5)) continue;
        for (i = 0; FACES[i][1] < v; i++); var name = FACES[i][0];
        // beds of limestone dip the same way for a long stretch of coast; the blocky face can stand on its head
        var turn = (M.noise2(px * 0.006, pz * 0.006 + 40) - 0.5) * 0.9 + (w - 0.5) * 0.24 + (name === 'faceA' && up < 0.5 ? Math.PI : 0), ct = Math.cos(turn), st = Math.sin(turn);
        var tx = _x.clone(); _x.multiplyScalar(ct).addScaledVector(_y, st); _y.multiplyScalar(ct).addScaledVector(tx, -st);
        var off = sum + out * s, q, cx, cy, cz;
        for (q = 0; q < 3; q++, off -= 0.55 * s) {
          cx = px + _z.x * off; cy = h + _z.y * off; cz = pz + _z.z * off;
          if (big && q) break;   // (sunk any deeper, only a splinter of it would show)
          if (!fits(name, cx, cy, cz, s)) continue;
          // one that comes up through a road is let down until it doesn't, or left out where that would bury it
          var over = pokes(name, cx, cy, cz, s), dn = 0, col = tint(cx, cy, cz, r, big ? 0.13 : 0.26); while (over > 0 && dn < 1.6 * s) { dn += over + 0.15; over = pokes(name, cx, cy - dn, cz, s); }
          var no = over || into(name, cx, cy - dn, cz, s) || (o.not && o.not(cx, cz)); if (!no) F.set(name, cx, cy - dn, cz, _x, _y, _z, s, col); if (!no && o.anew && o.anew(px, pz, 24)) beside.push([px, h, pz, s]); ledges(name, cx, cy, cz, s, o.green(px, pz, h), dn > 0 || no); if (dn) moved++;
          mark(px, h, pz, s); faces++; return true;
        }
      }
      return false;
    }
    // The high walls first, in big overlapping slabs. (A wall of a hundred metres is hardly ten metres deep on the map, so
    // a point every few metres of map is far too few for it: more tries the steeper it is)
    var step = o.far ? low ? 9 : 7 : 5.2, slabs, k, px, pz, u, s, v;
    for (slabs = 1; slabs >= 0; slabs--) for (z = b.z0 + 6; z < b.z1 - 6; z += step) for (x = b.x0 + 6; x < b.x1 - 6; x += step) for (k = 0; k < (!o.far ? 7 : low ? 3 : slabs ? 6 : 2); k++) {
      px = x + (r() - 0.5) * step; pz = z + (r() - 0.5) * step; h = W.terrainH(px, pz); if (h < 0.5) continue;
      var ny = W.terrainN(px, pz, _n).y; if (ny > (slabs || k ? 0.42 : 0.74) || o.skip(px, pz, h)) continue;
      s = slabs ? 1.35 + r() * 1.15 : 0.95 + r() * r() * (k ? 0.8 : 1.5); if (near(px, pz, s, (slabs ? 2.7 : 2.6) * (o.close || 1))) continue;
      face(px, pz, s, slabs ? 0.3 - 0.3 * r() : k ? 0.1 - 0.25 * r() : -0.05 - 0.32 * r(), slabs);
    }
    // boulders: in the shallows and along the shore below cliffs, and fallen where a slope meets level ground
    step = o.far ? low ? 5 : 5.5 : 3.1;
    if (!o.bare) for (z = b.z0 + 6; z < b.z1 - 6; z += step) for (x = b.x0 + 6; x < b.x1 - 6; x += step) {
      px = x + (r() - 0.5) * step; pz = z + (r() - 0.5) * step; u = r(); v = r(); h = W.terrainH(px, pz); if (h < -2.6 || h > 60) continue;
      W.terrainN(px, pz, _n); var shore = h < 1.6, sl = Math.max(W.terrainH(px + 5, pz), W.terrainH(px - 5, pz), W.terrainH(px, pz + 5), W.terrainH(px, pz - 5)) - h;
      if (sl < (shore ? 3 : 4.5) || (!shore && _n.y < 0.66)) continue;
      if (u > (shore ? 0.5 : 0.24) || (shore && !o.wild(px, pz)) || o.built(px, pz) || o.skip(px, pz, h)) continue;
      s = shore ? 0.4 + v * v * 2.1 : 0.16 + v * v * 0.5; if (o.road(px, pz, 0.6 + s)) continue;
      if (o.anew && o.anew(px, pz, s)) { for (i = 0; i < 5; i++) r(); continue; }   // (the numbers Rk.stone draws)
      var ry = h + s * (shore ? 0.05 : 0.12), rk = Rk.stone(px, ry, pz, s, r); stones++; if (h > -0.6 && o.walk(px, pz)) solid(rk, px, ry, pz, s);
      if (o.onStone && shore && h > -1.6) o.onStone(px, pz, s, h + s * 0.55);
    }
    Rk.placed = { faces: faces, stones: stones, moved: moved, beside: beside };
  };
})();
