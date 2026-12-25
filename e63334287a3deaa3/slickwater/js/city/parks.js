/*
 * The squares, parks and plazas of Manhattan as they are (RP.Parks). See MANHATTAN.md.
 *
 * Where everything stands (paths, beds, lawns, walls, fences, every tree and bench) comes from OpenStreetMap, baked by
 * tools/parks/bake.py into assets/parks/<id>.json. What makes a place itself (its fountain, statues, kiosks) is in js/city/parks/*.js:
 *
 *   RP.Parks.add('bryant', {
 *     ground: [[material, height, [x, z, x, z ...]] ...]    more ground, on top of the map's (water in a basin)
 *     cut: [[x, z, r] ...]        the City's plain buildings to leave out (tools/parks/blds.js lists them)
 *     things: function (S, p)     more things out of the pools: S.add(model, x, y, z, yaw ...) (models: parks/things.js, props.js, trees.js)
 *     build: [function (k, p) ...]   what is one of a kind, with the landmarks' kit (landmarks.js); a piece a frame, when you come near
 *     near: 190   metres from its edge at which that is built
 *     live: function (p, t, dt)    every frame while it is built (jets, a turning carousel) })
 *
 *   P.at(x, z)       the park there (its data are in), or null · p.y(x, z) how high the ground is there, in metres above the road
 *   P.solid(p, box)  something to bump into, like RP.W.addBox; comes and goes with the park (k.solid in build does the same)
 *   P.seats          [x, y, z, yaw] of every bench and chair near you (60 m), yaw where one looks, for people who want to sit. Things add theirs
 *                    to p.seats, what is built with the kit to p.kitSeats
 *
 * How it hangs together: the index of all boxes is there before the first tile, so that park.js plants nothing in them. A park's file
 * is fetched when you are within REACH; then its classes are written into the tiles (t.kinds: what you hear and where grass grows), its
 * heights are added to RP.City.floor, its ground becomes one mesh over the tiles' and its things one set of RP.Pool. Within `near` metres
 * its walls, steps, statues are built with the landmarks' kit into one mesh.
 */
(function () {
  'use strict';
  var T = THREE, C = RP.City, M = RP.M, K = RP.Parks = { by: {}, own: {}, seats: [], MS: 1.5 }, DIR = 'assets/parks/', VERSION = 23, REACH = { low: 380, medium: 700, high: 1000 }, list = [], TAU = Math.PI * 2;
  K.add = function (id, o) { K.own[id] = Object.assign(K.own[id] || {}, o); };

  // ------------------------------------------------------------------ what lies there
  // material: [class of RP.Ground.KINDS, what the rest of the game takes it for (RP.City.GROUND)]
  var G = RP.Ground, MAT = K.MAT = {}, row = function (n, base, k) { MAT[n] = [G.KINDS.length, base]; G.KINDS.push(k); };
  MAT.lawn = [4, 4]; MAT.wood_ = [4, 4]; MAT.hexa = [5, 5]; MAT.asph = [7, 5]; MAT.conc = [1, 6]; MAT.court = [10, 10]; MAT.dirt = [11, 11]; MAT.turf = [12, 12]; MAT.play = [13, 13]; MAT.water = [14, 14]; MAT.track = [16, 16]; MAT.wood = [17, 17]; MAT.slab = [6, 6];
  row('bed', 11, ['meadow', '#39422a', 0.97, 3, 1.5]);          // earth and low leaves; the plants stand on it
  row('gravel', 5, ['dirt', '#a3967f', 0.97, 0, 0.7]);          // crushed stone, buff
  row('blue', 6, ['walk', '#777876', 0.72, 1, 0.6]);            // bluestone flags
  row('setts', 6, ['setts', '#77746e', 0.85, 0, 1.2]);
  row('brick', 6, ['herring', '#7c6256', 0.88, 0, 1]);
  row('sand', 11, ['dirt', '#c4b08a', 0.98, 0, 0.6]);
  row('pale', 6, ['pavers', '#b3ada1', 0.7, 0, 0.7]);           // granite, light
  row('yline', 5, ['pavers', '#c8a02c', 0.8, 0, 3]);           // the line down a bicycle path
  row('wline', 5, ['pavers', '#cfcec6', 0.8, 0, 3]);            // and the white ones along its edges
  row('dark', 6, ['pavers', '#6b6a67', 0.7, 0, 0.8]);           // granite, dark

  row('ballast', 11, ['dirt', '#5f5a53', 0.98, 0, 0.6]);        // crushed stone of a railway, brown with rust
  row('ice', 13, ['walk', '#c3d3da', 0.12, 0, 3]);
  row('basin', 14, ['stucco', '#46594f', 0.07, 4, 0]);          // a fountain's or pond's water, shallow over stone: not a swimming pool's blue
  // the shader's table (ground.js) has room for 40 kinds, 20 of them the Ground's own: what comes after is drawn black. So these share one
  MAT.line = [MAT.wline[0], 13]; MAT.bike = [0, 5]; MAT.cinder = [11, 11]; MAT.pit = MAT.basin; if (G.KINDS.length > 40) console.error('parks: more kinds of ground than the table holds: ' + G.KINDS.length);

  // ------------------------------------------------------------------ a park's data
  function Park(id, b) { this.id = id; this.b = b; this.off = b[4]; this.cut = b[5] || []; this.own = K.own[id] || {}; this.state = 0; this.boxes = []; this.live = false; this.near = this.own.near || 190; }
  // its floor, on a grid of half a metre: R the material's class for the game (255 none), Y centimetres, I which piece of ground + 1
  // in small steps (p.prep), so that no frame takes long over it; at the end the tiles there are learn of it, one a step
  function raster(p) {
    var J = p.J, b = J.b, w = p.w = (b[2] - b[0]) * 2, h = p.h = (b[3] - b[1]) * 2, R = p.R = new Uint8Array(w * h).fill(255), Y = p.Y = new Int16Array(w * h), I = p.I = new Uint16Array(w * h), Q = p.prep = []; p.hilly = false; p.ready = false; p.rk = [];
    for (var a = 0, m; a < J.g.length; a += m) (function (a) { m = 0; for (var sz = 0, q; a + m < J.g.length && m < 12 && sz < 2e8;) { q = J.g[a + m][2]; var lo = 1e9, hi = -1e9, l2 = 1e9, h2 = -1e9; for (var i = 0; i < q.length; i += 2) { lo = Math.min(lo, q[i]); hi = Math.max(hi, q[i]); l2 = Math.min(l2, q[i + 1]); h2 = Math.max(h2, q[i + 1]); } sz += (hi - lo) * (h2 - l2); m++; } var e = a + m, nb = Math.max(1, Math.min(12, Math.ceil(sz / 2e8))), hb = Math.ceil(h / nb); for (var r = 0; r < nb; r++) (function (r) { Q.push(function () { J.g.slice(a, e).forEach(function (g, n) { var c = (MAT[g[0]] || MAT.conc)[1], y = g[1]; if (y) p.hilly = true; fill(g.slice(2), w, h, function (i) { R[i] = c; Y[i] = y; I[i] = a + n + 1; }, r * hb, r * hb + hb); }); }); })(r); })(a);   // (a big lawn in bands)
    Q.push(function () {
      J.s.forEach(function (s) {   // (steps: a slope)
        var dx = s[2] - s[0], dz = s[3] - s[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, r = s[4]; p.hilly = true;
        fill([[s[0], s[1], s[2], s[3], s[2] + nx * r, s[3] + nz * r, s[0] + nx * r, s[1] + nz * r]], w, h, function (i) { var x = (i % w + 0.5) * 50, z = (Math.floor(i / w) + 0.5) * 50, t = ((x - s[0]) * nx + (z - s[1]) * nz) / r; R[i] = 6; Y[i] = s[6] + (s[5] - s[6]) * Math.max(0, Math.min(1, t)); I[i] = 0; });
      });
      (p.own.ground || []).forEach(function (g) { if (g[3]) return; var c = MAT[g[0]][1]; fill([g[2].map(function (v, i) { return (v - b[i & 1]) * 100; })], w, h, function (i) { R[i] = c; Y[i] = g[1] * 100; if (g[1]) p.hilly = true; }); });
    });
    // (rocks: heights on a coarse grid, then for every cell)
    if (K.rock) (J.r || []).forEach(function (r) { var g; Q.push(function () { g = K.rock(r.map(function (v, i) { return v / 100 + b[i & 1]; }), p.own.rockTop); p.rk.push(g); }, function () { fill([r], w, h, function (i) { var y = K.rockY(g, b[0] + (i % w + 0.5) / 2, b[1] + (Math.floor(i / w) + 0.5) / 2); if (y > 0.02) { R[i] = 11; Y[i] = y * 100; p.hilly = true; } }); }); });
    // (forms: shapes of our own you can walk on, {q: outline, y: function (x, z) height over the ground, e: size of a cell, s: style}: bowls to skate in, boulders)
    (p.own.forms || []).forEach(function (f) { for (var r = 0; r < h; r += 16) (function (r) { Q.push(function () { fill([f.q.map(function (v, i) { return (v - b[i & 1]) * 100; })], w, h, function (i) { var y = f.y(b[0] + (i % w + 0.5) / 2, b[1] + (Math.floor(i / w) + 0.5) / 2); R[i] = f.k || 6; if (y > 0.02) { Y[i] = y * 100; p.hilly = true; } }, r, r + 16); }); })(r); });
    if (p.own.h) for (var hr = 0; hr < h; hr += 24) (function (r) { Q.push(function () { hills(p, r * w, Math.min(h, r + 24) * w); }); })(hr);
    // where each row begins and ends
    Q.push(function () { p.lo = new Int16Array(h).fill(w); p.hi = new Int16Array(h).fill(-1); }); for (a = 0; a < h; a += 160) (function (a) { Q.push(function () { for (var z = a; z < Math.min(h, a + 160); z++) { var o = z * w, x = 0; while (x < w && R[o + x] === 255) x++; if (x === w) continue; p.lo[z] = x; x = w - 1; while (R[o + x] === 255) x--; p.hi[z] = x; } }); })(a);
    Q.push(function () { p.ready = true; for (var k in C.tiles) (function (t) { if (t.x0 < b[2] && t.x0 + 256 > b[0] && t.z0 < b[3] && t.z0 + 256 > b[1]) Q.push(function () { if (C.tiles[t.k] === t) patch(t, p); }); })(C.tiles[k]); Q.push(function () { if (RP.Park && RP.Park.stale) RP.Park.stale(); }); });
  }
  // the ground as it was measured (tools/parks/heights.py): fn(x, z), metres above the streets. Smooth between the half metres, but sharp where a terrace ends
  K.scanned = function (J) {
    var H = J.H, b = J.b, w = H.w, d = H.d, n = Math.floor(d.length / w), st = H.s; function at(i, j) { return (d.charCodeAt((j < 0 ? 0 : j >= n ? n - 1 : j) * w + (i < 0 ? 0 : i >= w ? w - 1 : i)) - 35) * st; }
    return function (x, z) {
      var u = (x - b[0]) * 2 - 0.5, v = (z - b[1]) * 2 - 0.5; if (u < -1 || v < -1 || u > w || v > n) return 0; var i = Math.floor(u), j = Math.floor(v), A = at(i, j), B = at(i + 1, j), D = at(i, j + 1), E = at(i + 1, j + 1);
      if (Math.max(A, B, D, E) - Math.min(A, B, D, E) > 0.3) return at(Math.round(u), Math.round(v)); u -= i; v -= j; return (A * (1 - u) + B * u) * (1 - v) + (D * (1 - u) + E * u) * v;
    };
  };
  function hills(p, from, to) { var H = p.own.h, b = p.b, i; if (!H) return; p.hilly = true; for (i = from; i < to; i++) if (p.R[i] !== 255) p.Y[i] += Math.round(H(b[0] + (i % p.w + 0.5) / 2, b[1] + (Math.floor(i / p.w) + 0.5) / 2) * 100); }
  // the city's own ground (and its walls) inside [x0, z0, x1, z1] goes away: the park stands on something else there
  // (touch: every triangle that reaches into the box, for a pit; the park's own ground then has to cover what is lost round it)
  function touches(A, X, i, t, b) {
    var q = [0, 1, 2].map(function (n) { return [A.getX(X[i + n]) / 64 + t.x0 + 128, A.getZ(X[i + n]) / 64 + t.z0 + 128]; }), c = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], ax = [[1, 0], [0, 1]], n; for (n = 0; n < 3; n++) ax.push([q[n][1] - q[(n + 1) % 3][1], q[(n + 1) % 3][0] - q[n][0]]);
    return ax.every(function (a) { var f = function (v) { return v[0] * a[0] + v[1] * a[1]; }, u = q.map(f), w = c.map(f); return Math.max.apply(null, u) > Math.min.apply(null, w) + 0.01 && Math.min.apply(null, u) < Math.max.apply(null, w) - 0.01; });
  }
  // (touch 'cut': the box is cut out of the triangles that reach into it and the rest of them stays. One of the Memorial's reaches from its pool to West Street: without it Fulton Street was open water)
  function trim(t, l) {
    var g = t.ground.geometry, D = g.attributes.aP.data.array, X = g.index.array, V = [], N = [], base = D.length / 6, hit = false, i, j, mx = t.x0 + 128, mz = t.z0 + 128;
    function part(P, h, v, s) { var o = [], n = P.length, i; for (i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n], u = (a[h] - v) * s, w = (b[h] - v) * s; if (u >= 0) o.push(a); if (u > 0 && w < 0 || u < 0 && w > 0) { var c = a.slice(), k = u / (u - w); c[0] += (b[0] - a[0]) * k; c[1] += (b[1] - a[1]) * k; c[2] += (b[2] - a[2]) * k; o.push(c); } } return o.length > 2 ? o : null; }
    for (i = 0; i < X.length; i += 3) {
      var T3 = [X[i] * 6, X[i + 1] * 6, X[i + 2] * 6].map(function (o) { return [D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4], D[o + 5]]; }), R = [T3], any = false;
      l.forEach(function (b) {
        var q = [(b[0] - mx) * 64, (b[1] - mz) * 64, (b[2] - mx) * 64, (b[3] - mz) * 64], W = []; R.forEach(function (P) {
          if ([[0, 0, 1], [2, 1, 1], [0, 2, -1], [2, 3, -1]].some(function (e) { return P.every(function (c) { return (c[e[0]] - q[e[1]]) * e[2] <= 0; }); })) { W.push(P); return; }
          var out = [], In = P; [[0, q[0], 1], [0, q[2], -1], [2, q[1], 1], [2, q[3], -1]].forEach(function (e) { if (!In) return; var o = part(In, e[0], e[1], -e[2]); if (o) out.push(o); In = part(In, e[0], e[1], e[2]); }); if (!In) { W.push(P); return; } any = true; W.push.apply(W, out);
        }); R = W;
      });
      if (!any) { N.push(X[i], X[i + 1], X[i + 2]); continue; } hit = true;
      R.forEach(function (P) { var I = P.map(function (c) { V.push(Math.round(c[0]), Math.round(c[1]), Math.round(c[2]), c[3], c[4], c[5]); return base + V.length / 6 - 1; }); for (j = 1; j + 1 < I.length; j++) N.push(I[0], I[j], I[j + 1]); });
    }
    if (!hit) return; var n = base + V.length / 6, buf = new ArrayBuffer(n * 12), all = new Int16Array(buf); all.set(D); all.set(V, D.length);
    t.ground.geometry = RP.Ground.ground({ v: buf, i: n > 65535 ? new Uint32Array(N) : new Uint16Array(N), n: n }, g.boundingBox.clone()).geometry; g.dispose();
  }
  function erase(t, p) {
    var g = t.ground && t.ground.geometry, l = p.own.erase; if (!l || !g || !g.index) return; if (p.own.touch === 'cut') trim(t, l); var A = g.attributes.aP, X = g.index.array, i, j, hit = false, x, z;
    var B = l.map(function (b) { return [(b[0] - t.x0 - 128) * 64, (b[1] - t.z0 - 128) * 64, (b[2] - t.x0 - 128) * 64, (b[3] - t.z0 - 128) * 64]; }), D = A.data ? A.data.array : A.array, st = A.data ? A.data.stride : A.itemSize, o = A.offset || 0;
    for (i = 0; p.own.touch !== 'cut' && i < X.length; i += 3) {
      var a = X[i] * st + o, b = X[i + 1] * st + o, c = X[i + 2] * st + o, ax = D[a], az = D[a + 2], bx = D[b], bz = D[b + 2], cx = D[c], cz = D[c + 2]; for (j = 0; j < B.length; j++) {
        var q = B[j]; if (ax < q[0] && bx < q[0] && cx < q[0] || ax > q[2] && bx > q[2] && cx > q[2] || az < q[1] && bz < q[1] && cz < q[1] || az > q[3] && bz > q[3] && cz > q[3]) continue; x = (ax + bx + cx) / 3; z = (az + bz + cz) / 3;
        if (p.own.touch ? touches(A, X, i, t, l[j]) : x > q[0] && z > q[1] && x < q[2] && z < q[3]) { X[i + 1] = X[i + 2] = X[i]; hit = true; break; }
      }
    } if (hit) g.index.needsUpdate = true;
    for (j = 0; j < l.length; j++) for (z = Math.max(l[j][1], t.z0) * 2; z < Math.min(l[j][3], t.z0 + 256) * 2; z++) for (x = Math.max(l[j][0], t.x0) * 2; x < Math.min(l[j][2], t.x0 + 256) * 2; x++) if (p.R[p.cell(x / 2 + 0.1, z / 2 + 0.1)] === 255 || p.cell(x / 2 + 0.1, z / 2 + 0.1) < 0) t.kinds[(z - t.z0 * 2) * 512 + x - t.x0 * 2] = 255;
  }
  // every cell whose middle lies inside the rings (even-odd), a line at a time
  function fill(rings, w, h, fn, from, to) {   // (from, to: only those rows)
    var z0 = 1e9, z1 = -1e9, r, i, j; rings[0].forEach(function (v, i) { if (i & 1) { z0 = Math.min(z0, v); z1 = Math.max(z1, v); } });
    for (j = Math.max(from || 0, Math.floor(z0 / 50)); j < Math.min(h, to || h) && j * 50 < z1; j++) {
      var z = j * 50 + 25, X = []; for (r = 0; r < rings.length; r++) { var q = rings[r], n = q.length; for (i = 0; i < n; i += 2) { var k = (i + 2) % n, a = q[i + 1], b = q[k + 1]; if (a > z !== b > z) X.push(q[i] + (z - a) / (b - a) * (q[k] - q[i])); } }
      X.sort(function (a, b) { return a - b; }); for (i = 0; i + 1 < X.length; i += 2) for (var x = Math.max(0, Math.ceil(X[i] / 50 - 0.5)); x < w && x * 50 + 25 < X[i + 1]; x++) fn(j * w + x);
    }
  }
  Park.prototype.cell = function (x, z) { var i = Math.floor((x - this.b[0]) * 2), j = Math.floor((z - this.b[1]) * 2); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i; };
  Park.prototype.y = function (x, z) { var i = this.Y ? this.cell(x, z) : -1; return 0.15 + (i < 0 ? 0 : this.Y[i] / 100); };
  Park.prototype.mat = function (x, z) { var i = this.I ? this.cell(x, z) : -1, g = i < 0 ? 0 : this.I[i]; return g ? this.J.g[g - 1][0] : null; };
  K.at = function (x, z) { for (var i = 0; i < list.length; i++) { var p = list[i], b = p.b; if (p.J && p.R && x >= b[0] && z >= b[1] && x < b[2] && z < b[3] && p.R[p.cell(x, z)] !== 255) return p; } return null; };
  // a tile learns what it is made of
  function patch(t, p) {
    var b = p.b, x0 = Math.max(b[0], t.x0), x1 = Math.min(b[2], t.x0 + 256), z0 = Math.max(b[1], t.z0), z1 = Math.min(b[3], t.z0 + 256); if (x0 >= x1 || z0 >= z1) return;
    for (var z = z0 * 2; z < z1 * 2; z++) for (var q = z - b[1] * 2, x = Math.max(x0 * 2, b[0] * 2 + p.lo[q]), e = Math.min(x1 * 2 - 1, b[0] * 2 + p.hi[q]); x <= e; x++) { var c = p.R[q * p.w + x - b[0] * 2], o = (z - t.z0 * 2) * 512 + x - t.x0 * 2; if (c !== 255 && t.kinds[o] !== 254) t.kinds[o] = c; }
    erase(t, p); if (p.hilly) (t.gbHills = t.gbHills || []).push(p);
  }
  var floor0 = C.floor;
  C.floor = function (x, z) {
    var t = C.at(x, z), H = t && t.gbHills; if (H) for (var i = 0; i < H.length; i++) { var p = H[i], c = p.cell(x, z); if (c >= 0 && p.R[c] !== 255 && p.Y[c]) return 0.15 + p.Y[c] / 100; } return floor0(x, z);
  };
  // The open lots inside our parks (assets/parks/lots.json, tools/parks/lots.py) are spoken for: the Yards ask RP.Sets first, and put no second set of
  // railings, lamps and benches there
  var LOTS = {}; K.claims = [];   // (claims: fn(x, z, margin), ground a part of ours stands on that no map knows of: parks/eastwalk.js)
  function claim() { var s = RP.Sets; if (!s || !s.has || s.pkLots) return; var has = s.has; s.pkLots = true; s.has = function (x, z, m) { return LOTS[Math.round(x * 4) + ',' + Math.round(z * 4)] === 1 || K.claims.some(function (f) { return f(x, z, m || 0); }) || has.apply(s, arguments); }; }
  C.on('tile', function (t) { claim(); list.forEach(function (p) { if (p.ready) patch(t, p); }); });

  // ------------------------------------------------------------------ the ground
  function* ground(p) {   // (a few pieces a step)
    var b = p.J.b, cx = Math.round((b[0] + b[2]) / 2), cz = Math.round((b[1] + b[3]) / 2), V = [], X = [], n = 0, ang = p.J.ang || 0;
    var H = p.own.h; function vert(x, y, z, k, nx, ny, nz) { if (H) { var u = H(x + cx, z + cz); if (ny) { nx = u - H(x + cx + 0.6, z + cz); nz = u - H(x + cx, z + cz + 0.6); var nl = Math.hypot(nx, 0.6, nz); nx /= nl; nz /= nl; ny = 0.6 / nl; } y += u; } V.push(x, y, z, k, nx, ny, nz); return n++; }
    // measured ground: a triangle that bends by more than 3 cm is cut along a grid of 5 m, then 2.5; a corner on the edge of a terrace belongs to the side its piece lies on.
    // own.fine(x, z): 1 where the grid must be half a metre, 2 where steps lie over it too (it goes a little under them)
    function half(P, i, v, s) { var o = [], n = P.length; for (var j = 0; j < n; j++) { var A = P[j], B = P[(j + 1) % n], a = (A[i] - v) * s, b = (B[i] - v) * s; if (a >= 0) o.push(A); if (a > 0 && b < 0 || a < 0 && b > 0) { var t = a / (a - b), q = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; q[i] = v; o.push(q); } } return o; }
    function reach(P, i, c) { var a = 1e9, b = -1e9; P.forEach(function (q) { a = Math.min(a, q[i]); b = Math.max(b, q[i]); }); return [Math.floor(a / c), Math.ceil(b / c)]; }
    function cutup(P, c, f) {
      var r = reach(P, 0, c); for (var i = r[0]; i < r[1]; i++) { var A = half(half(P, 0, i * c, 1), 0, (i + 1) * c, -1); if (A.length < 3) continue; var e = reach(A, 1, c); for (var j = e[0]; j < e[1]; j++) { var Q = half(half(A, 1, j * c, 1), 1, (j + 1) * c, -1); if (Q.length > 2) f(Q); } }
    }
    function mid(Q) { var x = 0, z = 0; Q.forEach(function (q) { x += q[0]; z += q[1]; }); return [x / Q.length, z / Q.length]; }
    var since = performance.now(); function* squares(outer, holes, all, Y, k) {
      var F = T.ShapeUtils.triangulateShape(outer, holes), fine = p.own.fine, O;
      function up(q, c) {
        if (p.own.over && fine(q[0] + cx, q[1] + cz)) return H(q[0] + (c[0] - q[0]) * 0.05 + cx, q[1] + (c[1] - q[1]) * 0.05 + cz);   // (own.over: by a tunnel's edge a corner belongs to the side its piece lies on)
        var x = q[0] + cx, z = q[1] + cz, u = H(x, z), lo = u, hi = u, l, t, w, g; for (g = 0; g < 8; g += 2) { w = H(x + Math.sin(g * 0.785) * 0.8, z + Math.cos(g * 0.785) * 0.8); if (w < lo) lo = w; if (w > hi) hi = w; }
        if (hi - lo > 0.35 && !(fine && fine(x, z))) { l = Math.hypot(O[0] - q[0], O[1] - q[1]) || 1; t = Math.min(0.9, 1.3 / l); w = H(x + (O[0] - q[0]) * t, z + (O[1] - q[1]) * t); u = w - lo < hi - w ? lo : hi; } return u;
      }
      function lay(Q, size) {
        var m = mid(Q), U = Q.map(function (q) { return up(q, m); }), a = 0, f = fine ? fine(m[0] + cx, m[1] + cz) : 0, bent = false, i, q, r, h; for (i = 0; i < Q.length; i++) a += U[i] / Q.length;
        if (p.own.over && size > 0.5) { r = reach(Q, 0, 1); h = reach(Q, 1, 1); q = p.own.over.q; if (r[1] + cx > q[0] - 1.5 && r[0] + cx < q[2] + 1.5 && h[1] + cz > q[1] - 0.5 && h[0] + cz < q[3] + 0.5) { cutup(Q, size > 5 ? 5 : size > 2.5 ? 2.5 : size > 1 ? 1 : 0.5, function (e) { lay(e, size > 5 ? 5 : size > 2.5 ? 2.5 : size > 1 ? 1 : 0.5); }); return; } }
        if (size > (fine ? 0.5 : 2.5)) {
          bent = Math.abs(up(m, m) - a) > 0.03; for (i = 0; i < Q.length && !bent; i++) { q = Q[i]; r = Q[(i + 1) % Q.length]; h = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]; bent = Math.abs(up(h, m) - (U[i] + U[(i + 1) % Q.length]) / 2) > 0.03 || fine && (fine(h[0] + cx, h[1] + cz) !== f || fine(q[0] * 0.98 + m[0] * 0.02 + cx, q[1] * 0.98 + m[1] * 0.02 + cz) !== f); }
          if (bent && (size > 2.5 || f || fine && Q.some(function (q) { return fine(q[0] + cx, q[1] + cz); }))) { var s = size > 5 ? 5 : size > 2.5 ? 2.5 : size > 1 ? 1 : 0.5; cutup(Q, s, function (e) { lay(e, s); }); return; }
        }
        var at = n, y = Y - (f === 2 ? 0.1 : 0); Q.forEach(function (q, i) {
          var x = q[0] + cx, z = q[1] + cz, gx = H(x - 0.6, z) - H(x + 0.6, z), gz = H(x, z - 0.6) - H(x, z + 0.6); if (Math.abs(gx) + Math.abs(gz) > 0.6) gx = gz = 0; var nl = Math.hypot(gx, 1.2, gz); V.push(q[0], y + U[i], q[1], k, gx / nl, 1.2 / nl, gz / nl); n++;
        });
        for (var e = 1; e + 1 < Q.length; e++) X.push(at, at + e, at + e + 1);
      }
      for (var i = 0; i < F.length; i++) {
        var P = F[i].map(function (v) { return [all[v].x, all[v].y]; }), s = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]); if (Math.abs(s) < 1e-5) continue; if (s > 0) P.reverse(); O = mid(P); lay(P, 20);
        if (performance.now() - since > 1.2) { yield; since = performance.now(); }
      }
    }
    function* piece(m, y, rings, raw) {
      if (m === 'water' && p.id !== 'asser' && p.id !== 'hamiltonfish') m = 'basin';
      var c = MAT[m] || MAT.conc, k = c[0] * 256 + Math.round(ang / 90 * 252), outer = [], holes = [], all = [], base = n, Y = 0.15 + y + (raw ? 0 : 0.016);
      rings.forEach(function (r, j) { var q = []; for (var i = 0; i < r.length; i += 2) { var v = new T.Vector2(raw ? r[i] - cx : r[i] / 100 + b[0] - cx, raw ? r[i + 1] - cz : r[i + 1] / 100 + b[1] - cz); q.push(v); all.push(v); } if (j) holes.push(q); else outer = q; });
      if (p.own.scan) { yield* squares(outer, holes, all, Y, k); return; }
      all.forEach(function (v) { vert(v.x, Y, v.y, k, 0, 1, 0); });
      T.ShapeUtils.triangulateShape(outer, holes).forEach(function (f) { var A = all[f[0]], B = all[f[1]], D = all[f[2]], s = (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x); X.push(base + f[0], base + (s > 0 ? f[2] : f[1]), base + (s > 0 ? f[1] : f[2])); });
      // where it ends in a drop, its side
      if (y > 0.02 && !raw) rings.forEach(function (r) { var l = r.length; for (var i = 0; i < l; i += 2) { var j = (i + 2) % l, x0 = r[i] / 100, z0 = r[i + 1] / 100, x1 = r[j] / 100, z1 = r[j + 1] / 100, L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue; var ux = (x1 - x0) / L, uz = (z1 - z0) / L, mx = (x0 + x1) / 2 + b[0], mz = (z0 + z1) / 2 + b[1], lo = 1e9;
        [1, -1].forEach(function (s) { for (var a = -0.4; a <= 0.4; a += 0.4) lo = Math.min(lo, p.y(mx + uz * s * 0.6 + ux * L * a, mz - ux * s * 0.6 + uz * L * a)); }); if (lo > Y - 0.05) continue; if (y > 6) lo = Y - 0.4;   // (on a roof: only the edge of the slab)
        var kk = MAT.conc[0] * 256, q = [vert(x0 + b[0] - cx, Y, z0 + b[1] - cz, kk, uz, 0, -ux), vert(x1 + b[0] - cx, Y, z1 + b[1] - cz, kk, uz, 0, -ux), vert(x1 + b[0] - cx, lo - 0.1, z1 + b[1] - cz, kk, uz, 0, -ux), vert(x0 + b[0] - cx, lo - 0.1, z0 + b[1] - cz, kk, uz, 0, -ux)]; X.push(q[0], q[1], q[2], q[0], q[2], q[3]); } });
    }
    for (var gi = 0; gi < p.J.g.length; gi++) { var gg = p.J.g[gi]; if (gg[0] !== 'none') yield* piece(gg[0], gg[1] / 100, gg.slice(2)); if (gi % 24 === 23 || performance.now() - since > 1.2) { yield; since = performance.now(); } } yield; since = performance.now(); for (gi = 0; p.own.ground && gi < p.own.ground.length; gi++) yield* piece(p.own.ground[gi][0], p.own.ground[gi][1], [p.own.ground[gi][2]], true); for (gi = 0; p.paint && gi < p.paint.length; gi++) { yield* piece('line', p.paint[gi][1], [p.paint[gi][0]], true); if (gi % 60 === 59) yield; }
    yield; if (K.knolls) yield* K.knolls(p, cx, cz, MAT.lawn[0] * 256, vert, X);
    // own.over: the ground that goes on over a tunnel: { q: [x0, z0, x1, z1], h: its height, mat(x, z) }
    if (p.own.over) { var ov = p.own.over; for (var ox = ov.q[0]; ox < ov.q[2] - 0.01; ox += 0.5) for (var oz = ov.q[1]; oz < ov.q[3] - 0.01; oz += 0.5) { var ok = MAT[ov.mat(ox + 0.25, oz + 0.25)][0] * 256, o0 = n; [[0, 0], [0, 0.5], [0.5, 0.5], [0.5, 0]].forEach(function (e) { var x = ox + e[0], z = oz + e[1], gx = ov.h(x - 0.6, z) - ov.h(x + 0.6, z), gz = ov.h(x, z - 0.6) - ov.h(x, z + 0.6), l = Math.hypot(gx, 1.2, gz); V.push(x - cx, 0.166 + ov.h(x, z), z - cz, ok, gx / l, 1.2 / l, gz / l); n++; }); X.push(o0, o0 + 1, o0 + 2, o0, o0 + 2, o0 + 3); } yield; }
    if (!n) return; var buf = new ArrayBuffer(n * 12), S = new Int16Array(buf), U = new Uint16Array(buf), N = new Int8Array(buf); for (var i = 0; i < n; i++) { for (var j = 0; j < 3; j++) { S[i * 6 + j] = Math.round(V[i * 7 + j] * 64); N[i * 12 + 8 + j] = Math.round(V[i * 7 + 4 + j] * 127); } U[i * 6 + 3] = V[i * 7 + 3]; if (i % 5000 === 4999) yield; } yield;
    var r = Math.max(b[2] - b[0], b[3] - b[1]) / 2 + 4, m = G.ground({ v: buf, i: n > 65535 ? new Uint32Array(X) : new Uint16Array(X), n: n }, new T.Box3(new T.Vector3(-r, -4, -r), new T.Vector3(r, 24, r)));
    m.material = groundMat(); m.name = 'park ' + p.id; m.position.set(cx, 0, cz); m.updateMatrix(); C.root.add(m); m.updateMatrixWorld(true); p.ground = m; p.tris = X.length / 3;
  }
  // (the tiles' own material, drawn a hair nearer, so that it lies on their ground at any distance)
  var gm = null; function groundMat() { if (gm) return gm; var a = G.mat; gm = a.clone(); gm.onBeforeCompile = a.onBeforeCompile; gm.customProgramCacheKey = a.customProgramCacheKey; gm.defines = a.defines; gm.polygonOffset = true; gm.polygonOffsetFactor = -1.5; gm.polygonOffsetUnits = -6; return gm; }

  // ------------------------------------------------------------------ its things
  function h(x, z, k) { return RP.Flora.hash(x, z, k); }
  // what grows in a bed: [how close (m), [model, share, scale, how much it varies, height] ...]. 'any': each bed takes one of the first few
  var BEDS = K.BEDS = {
    ivy: [0.85, ['ivybed', 0.86, 1.15, 0.4], ['fern', 0.08, 0.9, 0.3], ['pkhosta', 0.06, 1, 0.3]],
    shrub: [1.15, ['bush', 0.3, 0.62, 0.35], ['pklow', 0.35, 1, 0.4], ['ivybed', 0.2, 1.2, 0.3], ['fern', 0.15, 1, 0.3]],
    hosta: [0.8, ['pkhosta', 0.6, 1.05, 0.4], ['fern', 0.15, 0.9, 0.3], ['ivybed', 0.2, 1.1, 0.3], ['pkhydrangea', 0.05, 1, 0.2]],
    flower: [0.75, ['bedWhite', 0.2, 1.1, 0.3], ['bedPink', 0.2, 1.1, 0.3], ['pklow', 0.2, 0.9, 0.3], ['pkhosta', 0.2, 0.9, 0.3], ['pkhydrangea', 0.2, 0.95, 0.3]],
    hydrangea: [1.0, ['pkhydrangea', 0.55, 1.1, 0.3], ['pkhosta', 0.25, 1, 0.3], ['pklow', 0.2, 0.9, 0.3]],
    grasses: [0.8, ['pkgrass', 0.6, 1.1, 0.5], ['tall', 0.15, 1, 0.4], ['weed', 0.15, 1.2, 0.4], ['pkcone', 0.1, 1, 0.3]],
    clipped: [0.75, ['box', 0.9, 0.95, 0.15], ['ivybed', 0.1, 1, 0.2]], none: [9]
  }, ANY = ['ivy', 'shrub', 'hosta', 'ivy', 'hydrangea', 'shrub', 'flower'];
  function plant(p, S, ms) {
    var J = p.J, b = J.b, low = RP.R.qname === 'low', k = low ? 1.7 : RP.R.qname === 'high' ? 0.9 : 1.05, end = performance.now() + ms, one = typeof J.bed === 'string' ? J.bed : null, some = J.bed instanceof Array ? J.bed : ANY;
    for (; p.job < J.g.length; p.job++) {
      if (performance.now() > end) return false; var g = J.g[p.job]; if (g[0] !== 'bed') continue; var q = g[2], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i, B = BEDS[one || some[Math.floor(h(q[0] + b[0], q[1] + b[1], 31) * 0.999 * some.length)]], st = B[0] * k * 100, y = 0.15 + g[1] / 100;
      for (i = 0; i < q.length; i += 2) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); z0 = Math.min(z0, q[i + 1]); z1 = Math.max(z1, q[i + 1]); }
      for (var z = p.bedZ || z0 + st * 0.4; z < z1; z += st) { if (performance.now() > end) { p.bedZ = z; return false; } for (var x = x0 + st * 0.4; x < x1; x += st) {   // (a big bed: row by row)
        var a = b[0] + (x + (h(x, z, 1) - 0.5) * st * 0.8) / 100, c = b[1] + (z + (h(z, x, 2) - 0.5) * st * 0.8) / 100, o = p.cell(a, c); if (o < 0 || p.I[o] !== p.job + 1 || p.I[p.cell(a + 0.35, c)] !== p.job + 1 || p.I[p.cell(a - 0.35, c)] !== p.job + 1 || p.I[p.cell(a, c + 0.35)] !== p.job + 1 || p.I[p.cell(a, c - 0.35)] !== p.job + 1) continue;
        var u = h(a, c, 3), n = 1; while (n < B.length - 1 && u > B[n][1]) { u -= B[n][1]; n++; } var e = B[n]; if (!e) continue; var s = e[2] * (1 - e[3] / 2 + e[3] * h(a, c, 4)), v = 0.85 + 0.3 * h(a, c, 5); S.add(e[0], a, p.own.h ? p.y(a, c) : y, c, h(a, c, 6) * TAU, s, s, P.tint(v * (0.94 + 0.12 * h(a, c, 7)), v, v * 0.95));
      } } p.bedZ = 0;
    }
    return true;
  }
  K.VERSION = VERSION;
  var P = RP.Pool, SEG = { fence: ['pkfence', 2.2, 1.2], low: ['pklowrail', 2.0, 0.45], iron: ['pkiron', 2.4, 2.2], link: ['pklink', 3.0, 3.0], chain: ['pkchain', 2.0, 0.7], post: ['pkpost', 2.0, 0.9], bal: ['pkbal', 1.5, 0.9], hoop: ['pkhoop', 1.2, 0.35], rail: ['pkrail', 2.0, 1.1] };
  K.SEG = SEG;
  // a line of railing between two points
  K.run = function (p, S, kind, x0, z0, x1, z1, y, hh) {
    var F = p.own.follow && p.own.h, s = SEG[kind], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.35) return;   // (own.clear: [x, z, r] where no railing stands; own.follow: railings and kerbs go up and down with own.h)
    var n = Math.max(1, Math.round(L / s[1])), l = L / n, yaw = Math.atan2(-(z1 - z0), x1 - x0); for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, ax = x0 + (x1 - x0) * t, az = z0 + (z1 - z0) * t; if (p.own.clear && p.own.clear.some(function (c) { return Math.hypot(ax - c[0], az - c[1]) < c[2]; })) continue; S.add(s[0], ax, y + (F ? F(ax, az) : 0), az, yaw, l / s[1], (hh || s[2]) / s[2]); }
    if ((hh || s[2]) > 0.3) K.solid(p, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: L / 2, hz: kind === 'bal' ? 0.17 : 0.04, y0: y - 0.4, y1: y + (hh || s[2]) + (F ? Math.max(F(x0, z0), F(x1, z1)) : 0), yaw: yaw, mat: kind === 'bal' ? 'stone' : 'metal', see: kind !== 'bal' });
  };
  K.solid = function (p, b) { b.kind = b.kind || 'street'; p.boxes.push(b); return b; };
  // a real tree's place is the middle of its crown; its trunk goes where the map has one within 2.6 m, or else off the path, the water and the court onto the
  // green beside it; then clear of walls and railings round that green, of benches and statues, and of the next trunk
  function* settle(p, R) {
    var t = p.J.t, E = p.J.e, used = {}, b = p.J.b, out = [], w = p.w, SOFT = { 4: 1, 11: 1 }, HARD = { 10: 1, 12: 1, 14: 1, 16: 1 };
    function cell(x, z) { return x >= 0 && x < w ? p.R[z * w + x] : 255; } function deep(x, z) { for (var i = 0; i < 9; i++) if (!SOFT[cell(x + (i % 3 - 1) * 2, z + (Math.floor(i / 3) - 1) * 2)]) return false; return true; }
    function to(a, r, f) { var cx = Math.floor(a[1] / 50), cz = Math.floor(a[2] / 50), n = null, u, v, d; for (v = -10; v <= 10; v++) for (u = -10; u <= 10; u++) if ((d = Math.hypot(u, v)) < r && f(cx + u, cz + v)) { r = d; n = [(cx + u + 0.5) * 50, (cz + v + 0.5) * 50]; } return n; }
    function one(a) {
      var i, best = -1, d, bd = 260, k, n, at = [a[1], a[2]]; for (i = 0; i < t.length; i++) if (!used[i] && (d = Math.hypot(t[i][1] - a[1], t[i][2] - a[2])) < bd) { bd = d; best = i; } if (best >= 0) { used[best] = 1; a[1] = t[best][1]; a[2] = t[best][2]; }
      k = cell(Math.floor(a[1] / 50), Math.floor(a[2] / 50)); if (!SOFT[k] && best < 0) { n = to(a, HARD[k] ? 11 : 6, function (x, z) { return SOFT[cell(x, z)]; }); if (n) { a[1] = n[0]; a[2] = n[1]; k = 4; } else if (HARD[k]) return; }
      if (SOFT[k] && !deep(Math.floor(a[1] / 50), Math.floor(a[2] / 50)) && (n = to(a, 4, deep))) { a[1] = n[0]; a[2] = n[1]; }
      E.forEach(function (e) { d = Math.hypot(a[1] - e[0], a[2] - e[1]); if (d < 120) { a[1] = e[0] + (d ? (a[1] - e[0]) / d : 1) * 140; a[2] = e[1] + (d ? (a[2] - e[1]) / d : 0) * 140; } });
      if (out.some(function (o) { return Math.hypot(o[1] - a[1], o[2] - a[2]) < 200; })) { if (best >= 0 || HARD[cell(Math.floor(at[0] / 50), Math.floor(at[1] / 50))]) return; a[1] = at[0]; a[2] = at[1]; }
      if (!p.J.n.some(function (n) { return Math.hypot(b[0] + a[1] / 100 - n[2], b[1] + a[2] / 100 - n[3]) < 1.5; })) out.push(a);
    }
    for (var j = 0; j < R.length; j++) { one(R[j]); if (j % 30 === 29) yield 0; } return out;
  }
  function* things(p, S) {   // (a few at a time)
    var J = p.J, b = J.b, i, own = p.own, near = {}, F = RP.Flora, X = function (v) { return b[0] + v / 100; }, Z = function (v) { return b[1] + v / 100; };
    // street trees the City counted too stand there already
    for (var k in C.tiles) { var t = C.tiles[k], A = t.props[0]; if (A && t.x0 < b[2] && t.x0 + 256 > b[0] && t.z0 < b[3] && t.z0 + 256 > b[1]) for (i = 0; i < A.length; i += 6) near[Math.floor(A[i] / 3) + '_' + Math.floor(A[i + 2] / 3)] = 1; }
    yield 0;
    // the real ones, where somebody has looked (tools/city/treesbin.py): in place of the map's
    var real = [], J_t = C.trees(b[0], b[1], b[2], b[3], true, function (k, x, z, H, w) { var c = p.cell(x, z); if (c >= 0 && p.R[c] !== 255) real.push([F.kinds[k] || 'elm', (x - b[0]) * 100, (z - b[1]) * 100, H * 10, w]); }) && real.length >= J.t.length * 0.2 ? yield* settle(p, real) : J.t;   // (hardly any there: the park was being rebuilt, or lies on a roof)
    function tree(a) {
      var x = X(a[1]), z = Z(a[2]), i = Math.floor(x / 3), j = Math.floor(z / 3), u, v; for (u = -1; u < 2; u++) for (v = -1; v < 2; v++) if (near[(i + u) + '_' + (j + v)]) return; if (own.noTree && own.noTree(x, z)) return;
      var H = a[3] / 10, y = p.y(x, z); F.addTree(S, a[0], x, y - 0.02, z, h(x, z, 8) * TAU, H, 1, J_t.length > 90 ? 'w' : '', a[4]); K.solid(p, { x: x, z: z, hx: 0.013 * H, hz: 0.013 * H, y0: y - 0.5, y1: y + 3.2, yaw: 0.4, mat: 'wood', cover: true });
    }
    for (i = 0; i < J_t.length; i++) { tree(J_t[i]); if (i % 12 === 11) yield 0; } yield 0;
    function bench(a) { var x = X(a[0]), z = Z(a[1]), y = p.y(x, z), w = a[2] / 57.2958; S.add(own.bench || 'parkbench', x, y, z, w, 0.9); p.seats.push([x, y, z, w]); K.solid(p, { x: x, z: z, hx: 1.02, hz: 0.27, y0: y, y1: y + 0.6, yaw: w, mat: 'wood' }); }
    for (i = 0; i < J.e.length; i++) { bench(J.e[i]); if (i % 25 === 24) yield 0; } yield 0;
    function line(l) { if (own.noLine && own.noLine(l, X, Z)) return;   // (something else stands there: js/sets/terminal.js)
      var q = l[4], hh = l[1] / 100, y = 0.15 + l[2] / 100, i, j; if (l[0] === 'wall' || l[0] === 'kerb') { p.walls.push(l); return; }
      if (l[0] === 'hedge') { for (i = 0; i + 3 < q.length; i += 2) { var dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1], L = Math.hypot(dx, dz) / 100, n = Math.max(1, Math.round(L / 0.62)); for (j = 0; j < n; j++) { var x = X(q[i] + dx * (j + 0.5) / n), z = Z(q[i + 1] + dz * (j + 0.5) / n); S.add('box', x, y, z, j * 2.1, 0.95, hh / 0.86); } K.solid(p, { x: X(q[i] + dx / 2), z: Z(q[i + 1] + dz / 2), hx: L / 2, hz: 0.3, y0: y, y1: y + hh, yaw: Math.atan2(-dz, dx), mat: 'dirt' }); } return; }
      for (i = 0; i + 3 < q.length; i += 2) K.run(p, S, l[0] === 'fence' && hh > 1.7 ? 'iron' : l[0], X(q[i]), Z(q[i + 1]), X(q[i + 2]), Z(q[i + 3]), y, hh);
    }
    for (i = 0; i < J.l.length; i++) { line(J.l[i]); if (i % 8 === 7) yield 0; } yield 0;
    var L = [], U = J.p; function each(n, f) { var a = U[n]; if (a) for (var i = 0; i < a.length; i += 3) { var x = X(a[i]), z = Z(a[i + 1]); f(x, p.y(x, z), z, a[i + 2] / 57.2958); } }
    each('lamp', function (x, y, z) { S.add(own.lamp || 'parklamp', x, y, z, h(x, z, 9) * TAU); L.push(x, y + 3.1, z, 2); K.solid(p, { x: x, z: z, hx: 0.12, hz: 0.12, y0: y, y1: y + 2.9, mat: 'metal' }); });
    each('bin', function (x, y, z) { S.add('basket', x, y, z, 0); K.solid(p, { x: x, z: z, hx: 0.28, hz: 0.28, y0: y, y1: y + 0.86, mat: 'metal' }); });
    each('drink', function (x, y, z, w) { S.add('pkdrink', x, y, z, w); K.solid(p, { x: x, z: z, hx: 0.2, hz: 0.2, y0: y, y1: y + 0.95, mat: 'stone' }); });
    each('picnic', function (x, y, z) { S.add('pkchess', x, y, z, h(x, z, 5) * TAU); K.solid(p, { x: x, z: z, hx: 0.38, hz: 0.38, y0: y, y1: y + 0.76, mat: 'stone' }); });
    each('sign', function (x, y, z, w) { if (RP.Highway && RP.Highway.on(x, z, 0.5)) return; var c = Math.cos(w), s = Math.sin(w); p.paint = p.paint || []; K.sign().forEach(function (q) { p.paint.push([[].concat.apply([], q.map(function (v) { return [x - v[0] * c + v[1] * s, z + v[0] * s + v[1] * c]; })), y - 0.15 + 0.038]); }); });   // (painted on a bicycle path; one of them lay on Route 9A's roadway at 26th Street)
    each('flag', function (x, y, z) { S.add('pkflag', x, y, z, 0.5); K.solid(p, { x: x, z: z, hx: 0.12, hz: 0.12, y0: y, y1: y + 12, mat: 'metal' }); });
    each('bollard', function (x, y, z) { S.add('pkbollard', x, y, z, 0); K.solid(p, { x: x, z: z, hx: 0.11, hz: 0.11, y0: y, y1: y + 0.95, mat: 'metal' }); });
    each('block', function (x, y, z) { S.add('granite', x, y, z, h(x, z, 5) * 0.2); K.solid(p, { x: x, z: z, hx: 0.6, hz: 0.3, y0: y, y1: y + 0.5, mat: 'stone' }); });
    if (K.play) (J.f || []).forEach(function (f) { K.play(p, S, f[0], X(f[1]), Z(f[2]), f[3] / 57.2958, f[4] / 100, f[5] / 100); });
    yield 0; if (own.things) own.things(S, p, L); p.lamps = L;
  }
  K.lampAt = function (S, p, L, x, z, yaw) { var y = p.y(x, z); S.add(p.own.lamp || 'parklamp', x, y, z, yaw || 0); L.push(x, y + 3.1, z, 2); K.solid(p, { x: x, z: z, hx: 0.12, hz: 0.12, y0: y, y1: y + 2.9, mat: 'metal' }); };
  // spread models over a box, on some materials only, jittered but always the same: step apart, share of the places taken; keep: [[x, z, r] ...] stays free
  K.scatter = function (p, S, models, x0, z0, x1, z1, step, share, mats, keep, o) {
    o = o || {}; for (var x = x0; x < x1; x += step) for (var z = z0; z < z1; z += step) { var u = x + (h(x, z, 11) - 0.5) * step * 0.7, v = z + (h(x, z, 12) - 0.5) * step * 0.7, q = h(x, z, 13), r = o.r || 0.6; if (q > share) continue; if (mats && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(function (e) { return mats.indexOf(p.mat(u + e[0], v + e[1])) < 0; })) continue; if (keep && keep.some(function (c) { return c.length === 4 ? u > c[0] && v > c[1] && u < c[2] && v < c[3] : Math.hypot(c[0] - u, c[1] - v) < c[2]; })) continue;
      var m = models[Math.floor(q / share * 0.999 * models.length)], y = p.y(u, v), w = o.yaw != null ? o.yaw + (h(x, z, 14) - 0.5) * (o.turn == null ? 0.6 : o.turn) : h(x, z, 14) * TAU; S.add(m, u, y, v, w); if (/set|chess|stall/.test(m)) K.solid(p, { x: u, z: v, hx: 0.3, hz: 0.3, y0: y, y1: y + 0.72, yaw: w, mat: 'metal' }); }
  };
  // a form's skin: a grid whose light runs over it smoothly
  function form(k, f) {   // (hid: only to walk on, its park draws it)
    if (f.hid) return;
    var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, i, j, q = f.q, e = f.e || 1, n = q.length, H, I; for (i = 0; i < n; i += 2) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); z0 = Math.min(z0, q[i + 1]); z1 = Math.max(z1, q[i + 1]); }
    function y(x, z) { for (var on = false, j = 0; j < n; j += 2) { var o = (j + 2) % n; if (q[j + 1] > z !== q[o + 1] > z && x < q[j] + (z - q[j + 1]) / (q[o + 1] - q[j + 1]) * (q[o] - q[j])) on = !on; } return on ? f.y(x, z) : 0; }
    var a = Math.ceil((x1 - x0) / e) + 1, b = Math.ceil((z1 - z0) / e) + 1; H = []; I = []; for (j = 0; j < b; j++) for (i = 0; i < a; i++) H.push(y(x0 + i * e, z0 + j * e));
    function at(i, j) { return i < 0 || j < 0 || i >= a || j >= b ? 0 : H[j * a + i]; }
    for (j = 0; j < b; j++) for (i = 0; i < a; i++) { var nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1), l = Math.hypot(nx, 2 * e, nz), v = at(i, j); I.push(k.v(x0 + i * e, v > 0.02 ? 0.17 + v : 0.1, z0 + j * e, nx / l, 2 * e / l, nz / l, x0 + i * e, z0 + j * e, f.s || 'pkConc', 1)); }
    for (j = 0; j < b - 1; j++) for (i = 0; i < a - 1; i++) { var o = j * a + i; if (Math.max(H[o], H[o + 1], H[o + a], H[o + a + 1]) < 0.02) continue; k.t(I[o], I[o + a], I[o + 1]); k.t(I[o + 1], I[o + a], I[o + a + 1]); }
  }
  // Every chair is a place to sit: the sets of tables and chairs say where theirs are (K.CHAIRS, things.js: [x, z, yaw] each)
  function sitting(p) {
    var S = p.set, add = S.add; S.add = function (m, x, y, z, yaw) {
      var l = K.CHAIRS && K.CHAIRS[m], w = yaw || 0, c, s; if (m === 'bench' && p.own.bench !== 'bench') p.seats.push([x, y, z, w]);
      if (l) { c = Math.cos(w); s = Math.sin(w); l.forEach(function (q) { p.seats.push([x + q[0] * c + q[1] * s, y, z + q[1] * c - q[0] * s, w + q[2]]); }); } return add.apply(S, arguments);
    };
  }
  // the lamps join the tile's own in what the night lights (night.js: x, z, dx, dz, reach, height, radius, foot, colour, seed)
  function light(p, t) {
    var q = [], i, L = p.lamps, o = t.night.lamps; for (i = 0; i < L.length; i += 4) if (L[i] >= t.x0 && L[i] < t.x0 + 256 && L[i + 2] >= t.z0 && L[i + 2] < t.z0 + 256) { var s = h(L[i], L[i + 2], 9); q.push(L[i], L[i + 2], 0, 1, 0, 3.2, 13, L[i + 1] - 3.1, 0.62, 0.45, 0.27, s * 0.98); }
    if (!q.length) return; var A = new Float32Array(o.length + q.length); A.set(o); A.set(q, o.length); t.night.lamps = A;
  }

  // ------------------------------------------------------------------ walls and steps, with the kit
  // on measured ground a wall goes in lengths of a few metres, each from the foot of the lower side to a little over the higher one; tops in steps of 15 cm
  function terrace(k, H, q, hh, w, st, closed, kerb) {
    var P = [], i, j; if (closed && Math.hypot(q[0] - q[q.length - 2], q[1] - q[q.length - 1]) > 0.02) q = q.concat([q[0], q[1]]);
    for (i = 0; i + 3 < q.length; i += 2) { var L = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]), n = Math.max(1, Math.ceil(L / 6)); if (L < 0.02) continue; for (j = 0; j < n; j++) P.push([q[i] + (q[i + 2] - q[i]) * j / n, q[i + 1] + (q[i + 3] - q[i + 1]) * j / n]); } P.push([q[q.length - 2], q[q.length - 1]]);
    var run = null, len = 0; function put() { if (!run) return; K.wall(k, run.q, run.lo, run.hi, w, run.st, false, kerb ? 0 : 0.05); if (!kerb) for (var i = 0; i + 3 < run.q.length; i += 2) { var dx = run.q[i + 2] - run.q[i], dz = run.q[i + 3] - run.q[i + 1]; k.solid(run.q[i] + dx / 2, run.q[i + 1] + dz / 2, Math.hypot(dx, dz) / 2 + w * 0.7, w, run.lo, run.hi, Math.atan2(-dz, dx)); } run = null; }
    for (i = 0; i + 1 < P.length; i++) {
      var A = P[i], B = P[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, lo = 9, hi = -9; [0.05, 0.5, 0.95].forEach(function (t) { [-0.75, 0.75].forEach(function (s) { var y = H(A[0] + ux * l * t - uz * s, A[1] + uz * l * t + ux * s); lo = Math.min(lo, y); hi = Math.max(hi, y); }); });
      var top = Math.ceil((hi + (kerb ? hh : hi - lo > 0.6 ? 0.25 : Math.min(hh, 0.5))) / 0.15 - 0.2) * 0.15 + 0.15; if (kerb) top = 0.15 + hi + hh; lo = 0.15 + lo - 0.35;
      var sty = typeof st === 'function' ? st(A[0] / 2 + B[0] / 2, A[1] / 2 + B[1] / 2) : st; if (run && run.st === sty && Math.abs(run.hi - top) < (kerb ? 0.04 : 0.01) && len < 14) { run.q.push(B[0], B[1]); run.lo = Math.min(run.lo, lo); len += l; } else { put(); run = { q: [A[0], A[1], B[0], B[1]], lo: lo, hi: top, st: sty }; len = l; }
    } put();
  }
  function walls(k, p) {
    var J = p.J, b = J.b, own = p.own, st = own.stone || 'pkGranite';
    p.walls.forEach(function (l) {
      var q = l[4].map(function (v, i) { return b[i & 1] + v / 100; }), hh = l[1] / 100, y = 0.15 + l[2] / 100, kerb = l[0] === 'kerb', w = kerb ? 0.075 : hh > 1.4 ? 0.22 : 0.2; if (own.scan) { terrace(k, own.over ? own.over.h : own.h, q, hh, w, kerb ? 'pkKerb' : own.stoneOf || st, l[3], kerb); return; } if (kerb && own.follow) y += own.h(q[0], q[1]); K.wall(k, q, y - 0.3, y + hh, w, kerb ? 'pkKerb' : st, !!l[3], kerb ? 0 : 0.05);
      if (hh > 0.32) for (var i = 0; i + 3 < q.length; i += 2) { var dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1]; k.solid(q[i] + dx / 2, q[i + 1] + dz / 2, Math.hypot(dx, dz) / 2 + w * 0.7, w, y - 0.3, y + hh, Math.atan2(-dz, dx)); }
    });
    J.s.forEach(function (s) { K.stairs(k, b[0] + s[0] / 100, b[1] + s[1] / 100, b[0] + s[2] / 100, b[1] + s[3] / 100, s[4] / 100, 0.15 + s[5] / 100, 0.15 + s[6] / 100, s[7], st); });
  }
  // a wall along a line of points, w to each side, with a coping that stands out by c
  K.wall = function (k, q, y0, y1, w, s, closed, c) {
    var n = q.length / 2, i, A = [[], []], cp = c ? Math.min(0.16, (y1 - y0) * 0.3) : 0; if (closed && Math.hypot(q[0] - q[n * 2 - 2], q[1] - q[n * 2 - 1]) < 0.02) n--;
    for (i = 0; i < n; i++) {
      var a = closed ? (i + n - 1) % n : Math.max(0, i - 1), e = closed ? (i + 1) % n : Math.min(n - 1, i + 1), d1 = dir(q, a, i), d2 = dir(q, i, e); if (!closed && i === 0) d1 = d2; if (!closed && i === n - 1) d2 = d1;
      var nx = -(d1[1] + d2[1]), nz = d1[0] + d2[0], l = 1 / Math.max(0.5, 1 + d1[0] * d2[0] + d1[1] * d2[1]); A[0].push([q[i * 2] + nx * l * w, q[i * 2 + 1] + nz * l * w, nx * l, nz * l]); A[1].push([q[i * 2] - nx * l * w, q[i * 2 + 1] - nz * l * w, -nx * l, -nz * l]);
    }
    for (i = 0; i < (closed ? n : n - 1); i++) {
      var j = (i + 1) % n, L0 = A[0][i], L1 = A[0][j], R0 = A[1][i], R1 = A[1][j]; side(k, L0, L1, y0, y1, cp, c, s); side(k, R1, R0, y0, y1, cp, c, s);
      var o = c || 0; quad(k, [L0[0] + L0[2] * o, y1, L0[1] + L0[3] * o], [L1[0] + L1[2] * o, y1, L1[1] + L1[3] * o], [R1[0] + R1[2] * o, y1, R1[1] + R1[3] * o], [R0[0] + R0[2] * o, y1, R0[1] + R0[3] * o], s, { n: [0, 1, 0], plain: true });
    }
    if (!closed && n > 1) { endcap(k, A[1][0], A[0][0], y0, y1, s); endcap(k, A[0][n - 1], A[1][n - 1], y0, y1, s); }
  };
  // (four corners in any order round, facing n)
  function quad(k, a, b, c, d, s, o) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = o.n; if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) k.quad(b, a, d, c, s, o); else k.quad(a, b, c, d, s, o); }
  K.quad = quad;
  function dir(q, a, b) { var x = q[b * 2] - q[a * 2], z = q[b * 2 + 1] - q[a * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
  function out(a, b, m) { var x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1, n = [-z / l, 0, x / l]; return n[0] * m[2] + n[2] * m[3] < 0 ? [-n[0], 0, -n[2]] : n; }
  function side(k, a, b, y0, y1, cp, c, s) {
    var n = out(a, b, a), f = function (p, o, y) { return [p[0] + p[2] * o, y, p[1] + p[3] * o]; }; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01) return; quad(k, f(a, 0, y0), f(b, 0, y0), f(b, 0, y1 - cp), f(a, 0, y1 - cp), s, { n: n, plain: true });
    if (cp) { quad(k, f(a, c, y1 - cp), f(b, c, y1 - cp), f(b, c, y1), f(a, c, y1), s, { n: n, plain: true }); quad(k, f(a, 0, y1 - cp), f(b, 0, y1 - cp), f(b, c, y1 - cp), f(a, c, y1 - cp), s, { n: [0, -1, 0], plain: true }); }
  }
  function endcap(k, a, b, y0, y1, s) { var x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; quad(k, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], s, { n: [-z / l, 0, x / l], plain: true }); }
  // a flight: its top edge from x0, z0 to x1, z1, going down over `run` metres on the right-hand side as you walk along it with +z toward you
  K.stairs = function (k, x0, z0, x1, z1, run, y0, y1, n, s) {
    var dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, r = run / n, h = (y1 - y0) / n, i; for (i = 0; i < n; i++) { var a = r * i, b = r * (i + 1), y = y1 - h * i;
quad(k, [x0 + nx * a, y - h, z0 + nz * a], [x1 + nx * a, y - h, z1 + nz * a], [x1 + nx * a, y, z1 + nz * a], [x0 + nx * a, y, z0 + nz * a], 'pkRiser', { n: [nx, 0, nz], plain: true });   // (a riser stands in its nosing's shade)
      quad(k, [x0 + nx * b, y - h, z0 + nz * b], [x1 + nx * b, y - h, z1 + nz * b], [x1 + nx * a, y - h, z1 + nz * a], [x0 + nx * a, y - h, z0 + nz * a], s, { n: [0, 1, 0], plain: true }); }
  };
  // the small houses the map has in a park: a comfort station of brick under a hipped roof, or a kiosk
  function houses(k, p) {
    var b = p.J.b; if (!p.own.noHouse) (p.J.h || []).forEach(function (h) {
      var x = b[0] + h[0] / 100, z = b[1] + h[1] / 100, w = h[2] / 50, d = h[3] / 50, yaw = h[4] / 57.2958, y = p.y(x, z), H = h[5] / 10, i; if (!h[6]) { K.shed(k, x, z, yaw, w, d, Math.max(2.9, H), y, { roof: Math.min(w, d) > 2.5 ? 'hip' : '', wall: 'pkGreen', awn: w > 3 ? 'pkCream' : '', counter: w > 3 }); return; }
      if (w < 4.5) { K.shed(k, x, z, yaw, w, d, 2.9, y, { wall: 'pkSteel', top: 'pkSteel' }); return; }
      k.at(x, z, yaw, y); k.box(0, 0, w + 0.16, d + 0.16, -0.2, 0.7, 'pkGranite', { plain: true }); k.box(0, 0, w, d, 0.7, H, 'pkBrick', { plain: true, top: null }); k.box(0, 0, w + 0.2, d + 0.2, H - 0.32, H, 'limeP', { plain: true, under: true }); [-1, 1].forEach(function (e) { k.box(e * w * 0.3, d / 2 + 0.03, 1.3, 0.12, 0, 2.5, 'limeP', { plain: true }); k.box(e * w * 0.3, d / 2 + 0.08, 0.95, 0.1, 0, 2.15, 'pkGreen', { plain: true }); });
      for (i = -1; i < 2; i++) [-1, 1].forEach(function (e) { if (e < 0 || !i) k.box(i * w * 0.27, e * (d / 2 + 0.03), 0.9, 0.1, 1.9, 2.8, 'pkPane', { plain: true }); });
      var e = 0.45, W = w / 2 + e, D = d / 2 + e, R = Math.max(0, W - D), T2 = H + D * 0.55, c = [[-W, H, -D], [W, H, -D], [W, H, D], [-W, H, D]], r = [[-R, T2, 0], [R, T2, 0]], s = 'pkSlate'; K.face(k, [c[3], c[2], r[1], r[0]], s, [0, 1, 1]); K.face(k, [c[1], c[0], r[0], r[1]], s, [0, 1, -1]); K.face(k, [c[2], c[1], r[1]], s, [1, 1, 0]); K.face(k, [c[0], c[3], r[0]], s, [-1, 1, 0]); K.face(k, c, 'limeP', [0, -1, 0]); k.at(); k.solid(x, z, w / 2, d / 2, y - 0.3, y + H, yaw);
    });
    (p.hand || []).forEach(function (h) { k.box(h[0][0], h[0][1], h[2] * 2, 0.32, h[3] - 0.2, h[3] + 4.9, 'pkConc', { yaw: h[1], plain: true }); k.solid(h[0][0], h[0][1], h[2], 0.16, h[3] - 0.2, h[3] + 4.9, h[1]); });   // (a wall to play handball against)
  }
  K.styles = function () {
    var S = RP.Landmarks.style, D = function (n, o) { S(n, Object.assign({ kind: 0 }, o)); };
    D('pkGranite', { tex: 'stone', wall: '#9a948a', rough: 0.75, jw: 1.5, jh: 0 }); D('pkSand', { tex: 'stone', wall: '#a8916b', rough: 0.85, jw: 1.4, jh: 0.5 }); D('pkPane', { tex: 'stucco', wall: '#46565f', rough: 0.07, metal: 0.75, grit: 0.05 }); D('pkNight', { tex: 'stone', wall: '#4b4c4d', rough: 0.45, jw: 1.5, jh: 0.75 }); D('pkBrickD', { tex: 'brick', wall: '#6a4e44', rough: 0.85 }); D('pkIvory', { tex: 'stucco', wall: '#cfc4a6', rough: 0.55, grit: 0.4 }); D('pkTile', { tex: 'brick', wall: '#a8814e', rough: 0.4 }); D('pkTile2', { tex: 'brick', wall: '#7e8f78', rough: 0.4 }); D('pkSeal', { tex: 'stucco', wall: '#3a2f27', rough: 0.35, grit: 0.3 }); D('pkGrit', { tex: 'stucco', wall: '#6e675b', rough: 1, grit: 1 }); D('pkPath', { tex: 'tar', wall: '#7b7871', rough: 0.95 }); D('pkRust', { tex: 'stucco', wall: '#5b3d2c', rough: 0.8, metal: 0.4, grit: 0.8 }); D('pkSleeper', { tex: 'planks', wall: '#5e4f3e', rough: 0.95 }); D('pkIvy', { tex: 'stucco', wall: '#2c4422', rough: 0.95, grit: 1 }); D('pkLawn', { tex: 'stucco', wall: '#454d28', rough: 0.95, grit: 1 }); D('pkSoil', { tex: 'stucco', wall: '#3d3226', rough: 1, grit: 1 }); D('pkRiser', { tex: 'stone', wall: '#5e5a54', rough: 0.9 }); D('pkKerb', { tex: 'stone', wall: '#8d8983', rough: 0.8, jw: 1.2 }); D('pkBrown', { tex: 'stone', wall: '#8f7355', rough: 0.85, jw: 1.2, jh: 0.45 }); D('pkPink', { tex: 'stone', wall: '#a88577', rough: 0.55, jw: 1.4 }); D('pkSchist', { tex: 'rock', wall: '#6f6a60', rough: 0.95, jw: 0.7, jh: 0.35 });
    D('pkGraniteP', { tex: 'stone', wall: '#9a948a', rough: 0.7 }); D('pkMarble', { tex: 'stucco', wall: '#d6d0c2', rough: 0.55, grit: 0.7 }); D('pkBronze', { tex: 'stucco', wall: '#3d4a40', rough: 0.45, metal: 0.55, grit: 0.7 }); D('pkBronzeD', { tex: 'stucco', wall: '#3a3128', rough: 0.38, metal: 0.7, grit: 0.5 }); D('pkBull', { tex: 'stucco', wall: '#5f4a31', rough: 0.3, metal: 0.6, grit: 0.4 }); D('pkGold', { tex: 'stucco', wall: '#e0b04c', rough: 0.32, metal: 1, grit: 0.25 });
    D('pkGreen', { tex: 'stucco', wall: '#22412f', rough: 0.45, grit: 0.4 }); D('pkIron', { tex: 'stucco', wall: '#1c1f1e', rough: 0.5, metal: 0.3, grit: 0.4 }); D('pkWhite', { tex: 'stucco', wall: '#e6e3da', rough: 0.6, grit: 0.5 }); D('pkWood', { tex: 'planks', wall: '#8a6b4a', rough: 0.85 }); D('pkTeak', { tex: 'planks', wall: '#a08a6c', rough: 0.85 }); D('pkSlate', { tex: 'tar', wall: '#4b5054', rough: 0.8 }); D('pkCopper', { tex: 'stucco', wall: '#6f9484', rough: 0.7, grit: 0.8 }); D('pkRed', { tex: 'stucco', wall: '#8c2f27', rough: 0.5, grit: 0.4 }); D('pkCream', { tex: 'stucco', wall: '#dccfae', rough: 0.55, grit: 0.4 }); D('pkBlue', { tex: 'stucco', wall: '#3f5f7a', rough: 0.5, grit: 0.4 }); D('pkSteel', { tex: 'stucco', wall: '#a9adae', rough: 0.35, metal: 0.9, grit: 0.35 }); D('pkRedC', { tex: 'concrete', wall: '#96604f', rough: 0.85 }); D('pkConc', { tex: 'concrete', wall: '#a8a49a', rough: 0.85 }); D('pkSkate', { tex: 'concrete', wall: '#7f7d78', rough: 0.8 }); D('pkBrick', { tex: 'brick', wall: '#8a4d3b', rough: 0.9 }); D('pkNeedle', { tex: 'stone', wall: '#8f7c72', rough: 0.8, jw: 40, jh: 0 }); D('pkNeedleD', { tex: 'stone', wall: '#75645b', rough: 0.85, jw: 40, jh: 0 }); D('pkRock', { tex: 'rock', wall: '#565556', rough: 0.95 });
    S('pkGlow', { kind: 4, sp: '#e9dcc0', tex: 'stucco', wall: '#ffe2b0', glow: 2.2, grit: 0 }); S('pkGlass', { gl: '#e6f0f0', kind: 1, bay: 1.4, fh: 3, w: 1.34, h: 2.9, sill: 0.05, n: 1, mw: 0.05, dep: 0.03, px: 1, py: 1, fr: 0.03, wall: '#2b2e2c', mu: '#2b2e2c', tex: 'stucco', e: 0, bl: 0, lit: 2.5, f0: 0.1, grit: 0.3 }); S('pkWin', { kind: 1, bay: 2.2, fh: 3.2, w: 1.2, h: 2.1, sill: 0.8, px: 2, py: 2, wall: '#cfc5b1', mu: '#26332b', tex: 'stone', jw: 1.2, jh: 0.45, e: 0.4, bl: 0.1 });
  };

  // ------------------------------------------------------------------ coming and going
  function dist(p, f) { var b = p.b; return Math.hypot(Math.max(0, b[0] - f.x, f.x - b[2]), Math.max(0, b[1] - f.z, f.z - b[3])); }
  function tilesIn(p) { for (var x = Math.floor(p.b[0] / 256); x * 256 < p.b[2]; x++) for (var z = Math.floor(p.b[1] / 256); z * 256 < p.b[3]; z++) if (C.listed(x * 256 + 1, z * 256 + 1) && !C.at(x * 256 + 1, z * 256 + 1) && far(x * 256, z * 256) < C.reach[0]) return false; return true; }
  function far(x, z) { var f = RP.G.focus; return Math.hypot(Math.max(0, x - f.x, f.x - x - 256), Math.max(0, z - f.z, f.z - z - 256)); }   // (a tile out of reach never comes)
  function up(J, h) { J.g.forEach(function (g) { g[1] += h; }); J.l.forEach(function (l) { l[2] += h; }); J.s.forEach(function (s) { s[5] += h; s[6] += h; }); }   // (own.lift: a park on a roof, metres over the sidewalk; own.prep(J): puts right what the map has wrong, once; own.scan = own.h: a ground of its own that is cut fine where it bends)
  function fetchIt(p) { p.state = 1; p.own = K.own[p.id] || {}; if (p.J || p.own.J) { p.J = p.J || p.own.J; raster(p); return; } fetch(DIR + p.id + '.json?v=' + VERSION).then(function (r) { return r.json(); }).then(function (J) { p.J = J; p.own = K.own[p.id] || {}; if (p.own.prep) p.own.prep(J); if (p.own.scan && !J.H) p.own.follow = true; if (p.own.lift) up(J, p.own.lift * 100); if (J.H) { p.own.scan = K.scanned(J); p.own.h = p.own.h || p.own.scan; p.own.follow = true; } raster(p); }, function (e) { p.state = 9; console.error('park ' + p.id, e); setTimeout(function () { p.state = 0; }, 20000); }); }
  // Far off, with none of its tiles there, its floor goes too (five bytes for every half metre: the parks of a drive round town were 30 MB). Its map stays, and the floor is made again from that
  function forget(p) { for (var k in C.tiles) { var t = C.tiles[k]; if (t.x0 < p.b[2] && t.x0 + 256 > p.b[0] && t.z0 < p.b[3] && t.z0 + 256 > p.b[1]) return; } p.R = p.Y = p.I = p.lo = p.hi = null; p.rk = []; p.ready = false; p.state = 0; }
  function away(p) {   // its drawn part; the data stay
    if (p.ground) { C.root.remove(p.ground); p.ground.geometry.dispose(); p.ground = null; } (p.keys || []).forEach(P.drop); p.keys = []; P.farDrop('pk ' + p.id); undo(p); for (var i = 0; i < p.cells.length; i++) if (p.cells[i].on) RP.W.drop(p.cells[i].on); p.cells = []; p.boxes = []; p.seats = []; p.state = 2;
    for (var k in C.tiles) if (C.tiles[k].gbLit) delete C.tiles[k].gbLit[p.id];
  }
  function undo(p) { if (p.mesh) { RP.Landmarks.root.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh = null; } p.todo = p.gen = null; if (p.kit) { p.cells = p.cells.filter(function (c) { if (c.kit && c.on) RP.W.drop(c.on); return !c.kit; }); p.kit = null; } if (p.own.gone) p.own.gone(p); else if (p.jet) K.jetsOff(p); p.live = false; p.step = 0; }
  // solid things by squares of 64 m
  function cells(p, l, kit) { var Q = {}; l.forEach(function (b) { var a = Math.floor(b.x / 64), c = Math.floor(b.z / 64), q = Q[a + '_' + c] || (Q[a + '_' + c] = { x: a * 64 + 32, z: c * 64 + 32, b: [], on: null, kit: kit }); q.b.push(b); }); for (var k in Q) p.cells.push(Q[k]); }
  // A long step of the kit in slices: the pieces it asks for are only noted down and made afterwards, as many as fit into a frame. Whoever wants the kit's
  // own arrays (k.v, k.t ...) gets everything noted so far made first, so the order stays the same.
  var LATER = {}; 'at box prism cap lathe tube cornice poly quad wall face column balustrade flagpole steps'.split(' ').forEach(function (n) { LATER[n] = 1; });
  function make(kit, c) { if (c[0] === 'call') c[1][0](kit); else kit[c[0]].apply(kit, c[1]); }   // ('call': a whole figure, k.later in bronze.js)
  function slow(kit, Q) {
    var me, made = {}; function all() { for (var i = 0; i < Q.length; i++) make(kit, Q[i]); Q.length = 0; }
    return me = new Proxy(kit, {
      get: function (k, n) { if (n === 'later') return function (f) { Q.push(['call', [f]]); }; if (LATER[n]) return made[n] || (made[n] = function () { Q.push([n, arguments]); return me; }); if (n !== 'solid' && n !== 'solids' && n !== 'rect') all(); var v = k[n]; return typeof v === 'function' ? v.bind(k) : v; },
      set: function (k, n, v) { all(); k[n] = v; return true; } });
  }
  function* geometry(k) {   // (what Kit.geometry does, an array at a time)
    var g = new T.BufferGeometry(), A = [['position', Float32Array, 'P', 3], ['normal', Int8Array, 'N', 4, true], ['uv', Float32Array, 'U', 2], ['aS', Uint16Array, 'Q', 4], ['aL', Uint8Array, 'F', 4, true]], i;
    var o, e, j; for (i = 0; i < 5; i++) { var a = A[i], arr = new a[1](k.n * a[3]); arr.set(k[a[2]].subarray(0, arr.length)); if (i % 2) yield 0; g.setAttribute(a[0], new T.BufferAttribute(arr, a[3], !!a[4])); }
    var X = k.n > 65535 ? new Uint32Array(k.X.length) : new Uint16Array(k.X.length); for (o = 0; o < X.length; o += 21000) { for (e = Math.min(X.length, o + 21000), j = o; j < e; j++) X[j] = k.X[j]; yield 0; } g.setIndex(new T.BufferAttribute(X, 1));
    var P = g.attributes.position.array, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (o = 0; o < P.length; o += 21000) { for (e = Math.min(P.length, o + 21000), j = o; j < e; j += 3) { if (P[j] < b[0]) b[0] = P[j]; if (P[j] > b[3]) b[3] = P[j]; if (P[j + 1] < b[1]) b[1] = P[j + 1]; if (P[j + 1] > b[4]) b[4] = P[j + 1]; if (P[j + 2] < b[2]) b[2] = P[j + 2]; if (P[j + 2] > b[5]) b[5] = P[j + 2]; } yield 0; }
    g.boundingBox = new T.Box3(new T.Vector3(b[0], b[1], b[2]), new T.Vector3(b[3], b[4], b[5])); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere()); return RP.upOnly(g);
  }
  // Its trees, plants and benches go to the pool by blocks of 128 m (four of the pool's own squares), one a frame: the Battery's five thousand at once took 10 ms.
  function* blocks(p) {
    var N = P.N, l = p.set.l, n = p.set.n, A = new Float32Array(n * N), by = {}, i, j, k, w; p.keys = [];
    for (i = 0; i < n; i++) { w = i * N; k = Math.floor(l[w] / 128) + '_' + Math.floor(l[w + 2] / 128); var s = by[k] || (by[k] = P.set()); for (j = 0; j < N; j++) { A[w + j] = l[w + j]; s.l.push(l[w + j]); } s.n++; if (i % 1500 === 1499) yield 0; }
    yield 0; for (k in by) { p.keys.push('pk ' + p.id + ' ' + k); P.put('pk ' + p.id + ' ' + k, by[k]); yield 0; }
    P.farPut('pk ' + p.id, { n: n, a: A }); yield 0;
  }
  function work(p, ms) {   // one step of the way there; true when there is more
    var L = RP.Landmarks; if (p.state === 1) { p.prep.shift()(); if (!p.prep.length) { p.prep = null; p.state = 2; } return true; }
    if (p.state === 2) { p.part = 0; p.paint = null; p.set = P.set(); p.boxes = []; p.seats = []; sitting(p); p.cells = []; p.walls = []; p.job = 0; p.bedZ = 0; p.gen = things(p, p.set); p.state = 2.5; return true; }
    if (p.state === 2.5) { if (p.gen.next().done) { p.gen = null; p.state = 3; } return true; }
    if (p.state === 3) { if (plant(p, p.set, ms)) p.state = 4; return true; }
    if (p.state === 4) { p.gen = p.gen || ground(p); if (p.gen.next().done) { p.gen = null; p.state = 5; } return true; }
    if (p.state === 5) { p.part = (p.part || 0) + 1; if (p.part === 1) p.gen = blocks(p); if (p.gen) { if (p.gen.next().done) p.gen = null; } else { cells(p, p.boxes, false); p.set = null; p.boxes = []; p.part = 0; p.state = 6; } return true; }   // (a frame each)
    if (p.state === 6 && p.want && L && L.root) {
      if (!p.kit) { p.kitSeats = []; p.kit = new L.Kit(null, L.NOBODY); p.kit.i = L.NOBODY;   /* (nobody's number: never hidden) */ p.kit.lm = { i: 0 }; p.kit.solids = []; p.steps = (p.rk || []).map(function (g) { return function (k) { K.rockDraw(k, g); }; }).concat((p.own.forms || []).map(function (f) { return function (k) { form(k, f); }; }), [walls, houses, function (k, p) { if (K.waters) K.waters(k, p); }], p.own.build || []); p.step = 0; }
      if (p.todo && p.done < p.todo.length) { var kit = p.kit, E = performance.now() + ms; do { var c = p.todo[p.done++]; try { make(kit, c); } catch (e) { console.error('park ' + p.id, e); } } while (p.done < p.todo.length && performance.now() < E); return true; }
      if (p.step < p.steps.length) { try { p.kit.at(); p.kit.flood = null; p.kit.far(false); p.todo = []; p.done = 0; p.steps[p.step](ms < 100 && K.slices !== false ? slow(p.kit, p.todo) : p.kit, p); } catch (e) { console.error('park ' + p.id, e); } p.step++; return true; }
      if (!p.live) { if (p.kit.n) { p.gen = p.gen || geometry(p.kit); var g = p.gen.next(); if (!g.done) return true; p.gen = null; var m = p.mesh = new T.Mesh(g.value, L.mat); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = true; m.name = 'park ' + p.id; L.root.add(m); } p.ktris = p.kit.X.length / 3; cells(p, p.kit.solids, true); p.kit.free(); p.kit = { done: 1, n: 0 }; p.live = true; if (p.own.here) p.own.here(p); return true; }
    }
    return false;
  }
  // (K.log = [] before the start: how long each step took)
  function timed(p) { var t = performance.now(), n = p.id + ' ' + p.state + '.' + (p.state === 6 ? p.step : p.prep ? p.prep.length : 0), r = work(p, K.MS); K.log.push([n, performance.now() - t]); return r; }
  var last = 0;
  function frame(dt) {
    var f = RP.G.focus; if (!f || !P.ready) return; var now = performance.now(), i, p, d, all = RP.CityLight && RP.CityLight.now, R = Math.min(C.reach[0], REACH[RP.R.qname] || 700), best = null, k; K.busy = 0;
    if (now - last > 200 || all) {
      last = now; K.seats = [];
      for (i = 0; i < list.length; i++) {
        p = list[i]; d = p.d = dist(p, f); if (d < R + 60 && !p.state) fetchIt(p); if (p.state > 2 && p.state !== 9 && d > R + 160) away(p); if (p.state === 2 && p.ready && !p.prep && d > R + 600) forget(p); if (p.live && d > p.near + 70) undo(p); p.want = d < p.near + (p.live ? 70 : 0); if (p.state > 5 && p.state !== 9) for (k in C.tiles) { var t = C.tiles[k]; if (t.night && t.night.lamps && !(t.gbLit && t.gbLit[p.id]) && t.x0 < p.b[2] && t.x0 + 256 > p.b[0] && t.z0 < p.b[3] && t.z0 + 256 > p.b[1]) { (t.gbLit = t.gbLit || {})[p.id] = 1; light(p, t); } }
        if (d < 60 && p.seats) K.seats = K.seats.concat(p.seats, p.kitSeats || []);
        if (RP.W && RP.W.boxes && p.cells) p.cells.forEach(function (c) { var e = Math.hypot(Math.max(0, Math.abs(c.x - f.x) - 32), Math.max(0, Math.abs(c.z - f.z) - 32)); if (e < 90 && !c.on) c.on = c.b.map(function (b) { return RP.W.addBox(Object.assign({}, b)); }); else if (e > 150 && c.on) { RP.W.drop(c.on); c.on = null; } });
      }
    }
    for (i = 0; i < list.length; i++) { p = list[i]; if (p.state === 1 && p.d < Math.min(R, 300)) K.busy++; if ((p.state > 1 || p.prep) && p.state < 7 && (p.state < 6 || p.want && !p.live) && p.d < R && (p.state !== 2 || tilesIn(p)) && (!best || p.d < best.d)) best = p; }
    if (best) { K.busy++; var end = now + (all ? 60 : K.MS); do { if (!(K.log ? timed(best) : work(best, all ? 1000 : K.MS))) break; } while (performance.now() < end); }
    for (i = 0; i < list.length; i++) { p = list[i]; if (p.live && p.own.live) p.own.live(p, RP.windU.value, dt); }
    if (K.time) K.time(RP.windU.value); C.missing += K.busy;   // (whoever waits for the city to be complete waits for this too)
    // blades of grass stand on the ground where you are, if the lawn is raised
    var g = RP.Park && RP.Park.grass && RP.Park.grass.mesh; if (g && g.visible) { p = K.at(f.x, f.z); var y = p && p.hilly && p.own.grass != null ? p.own.grass : 0; if (y) { g.position.y = y; g.updateMatrix(); g.updateMatrixWorld(true); } }
  }

  // ------------------------------------------------------------------ into the game
  // (the models go into the Streets' pools, which are filled once, so they are made with theirs)
  if (RP.Park && RP.Park.jobs) { var jobs0 = RP.Park.jobs; RP.Park.jobs = function () { return jobs0().concat(K.models ? K.models() : []); }; }
  // K.water: rings of [x, z, ...] where the river shows although the City's map has land (between the fingers of a pier): once, before the first picture
  function openWater() {
    var m = RP.Sea && RP.Sea.mat, t = m && m.uniforms.tLand && m.uniforms.tLand.value; if (!t || !K.water) return; var W = K.water, D = t.image, st = 6656 / D.width; K.water = null; if (D.width < 832) return;
    W.forEach(function (q) { var b = [1e9, 1e9, -1e9, -1e9], i; for (i = 0; i < q.length; i += 2) { b[0] = Math.min(b[0], q[i]); b[1] = Math.min(b[1], q[i + 1]); b[2] = Math.max(b[2], q[i]); b[3] = Math.max(b[3], q[i + 1]); }
      for (var z = Math.floor((b[1] + 5376) / st); z * st - 5376 < b[3]; z++) for (var x = Math.floor((b[0] + 1792) / st); x * st - 1792 < b[2]; x++) { var X = (x + 0.5) * st - 1792, Z = (z + 0.5) * st - 5376, on = false; for (i = 0; i < q.length; i += 2) { var j = (i + 2) % q.length; if (q[i + 1] > Z !== q[j + 1] > Z && X < q[i] + (Z - q[i + 1]) / (q[j + 1] - q[i + 1]) * (q[j] - q[i])) on = !on; } if (on) D.data[(z * D.width + x) * 2] = 0; } });
    t.needsUpdate = true;
  }
  RP.sys.add('parks', {
    order: 13,
    load: function () {
      if (RP.Landmarks) K.styles(); claim(); var lots = fetch(DIR + 'lots.json?v=' + VERSION).then(function (r) { return r.json(); }).then(function (a) { for (var i = 0; i < a.length; i += 2) LOTS[a[i] + ',' + a[i + 1]] = 1; }, function () {});
      return lots.then(function () { return fetch(DIR + 'index.json?v=' + VERSION); }).then(function (r) { return r.json(); }).then(function (I) { if (K.quietDeck) K.quietDeck(); if (K.marks) K.marks(); for (var o in K.own) if (K.own[o].box) I[o] = K.own[o].box.concat([[], []]); for (var id in I) { var p = new Park(id, I[id]); p.cells = []; p.seats = []; list.push(p); K.by[id] = p; (p.own.cut || []).concat(p.cut).forEach(function (c, i) { C.cut('pk-' + id + i, c[0], c[1], c[2] || 3); }); if (RP.Park && RP.Park.OFF) p.off.forEach(function (o) { RP.Park.OFF.push(o); }); } }); },
    frame: function (a, b, c) { if (K.water) openWater(); frame(a, b, c); }
  });
})();
