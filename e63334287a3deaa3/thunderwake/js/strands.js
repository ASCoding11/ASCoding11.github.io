/*
 * Hair and beards made of strands (TW.Strands). The models carry hair and beards as solid shapes (tools/people/dress.py). Close up those are taken
 * off here, when a person is loaded, and thousands of narrow ribbons are grown where they were, each a wisp of a few hairs that
 * thin out to their ends, over a darker, smaller copy of the shape that stops the skin showing through. Far off the solid shape is still what is drawn.
 *   Strands.grow(name, root, body, info)   once for each kind of person, after TW.Skin.measure (info = what that gave)
 * How a head of hair lies is in STYLE. A ribbon follows the shape's own surface (an average of the points near it), the way hair is combed there, and
 * lets go of it at the edge. They are in random order: from further off only the first so many are drawn, each wider (`share` here and in the shader).
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, X = TW.Strands = {}, V3 = T.Vector3, PIECE = 56 / 255, tex = null, U = { uTime: { value: 0 }, uWind: { value: new V3() }, uHairT: { value: null } };
  // hair: how it is combed (back to a tie, or falling), where the tie is from the eyes (up, forward), how long a strand is, how many · beard: how long, how many · cards: grown over somebody's cut-out hair · flat: how much of its lift is left under a hood · crop, sleek: over a painted one, cut short or drawn back to a tie
  var STYLE = {
    magni:  { hair: { tie: [-.074, -.083], len: .13, n: 2600, w: .00130 }, beard: { len: .036, n: 3400 } },
    bride:  { hair: { tie: [-.074, -.083], len: .13, n: 2200, w: .00130 }, beard: { len: .036, n: 3200 } },
    drengr: { hair: { tie: [-.030, -.096], len: .10, n: 2200, w: .00124 }, beard: { len: .026, n: 4000 } },
    jotun:  { hair: { tie: [-.030, -.096], len: .10, n: 1500, w: .00136 }, beard: { len: .046, n: 3200 } },
    jotunb: { hair: { tie: [.118, -.092], knot: 1, len: .10, n: 2200, w: .00130 }, beard: { len: .038, n: 3200 } },
    thrym:  { hair: { len: .13, n: 2900, w: .00149 }, beard: { len: .055, n: 3900 } },
    draug:  { hair: { len: .13, n: 2900, w: .00136, wet: 1 }, beard: { len: .046, n: 2800, wet: 1 } },
    draugb: { beard: { len: .034, n: 2200, wet: 1 } }, bersi: { beard: { len: .046, n: 3300 } }, fisher: { beard: { len: .032, n: 2800 } },
    modi:   { cards: { len: .046, n: 3000, w: .0013 }, crop: { len: .020, n: 1300 } }, maid: { cards: { len: .040, n: 2600, w: .0013, flat: .3 }, crop: { len: .020, n: 1100, flat: .3 } }, lad: { crop: { len: .026, n: 3200, up: .006 } },
    ragna:  { sleek: { tie: [.062, -.105], len: .10, n: 1900 } }, tove: { sleek: { tie: [.050, -.090], len: .09, n: 1900, dark: .62 } }, busla: { sleek: { tie: [.040, -.105], len: .10, n: 1600 } },
    netter: { sleek: { tie: [-.030, -.105], len: .10, n: 1800 } }, weaver: { sleek: { tie: [.075, -.105], len: .10, n: 1900, dark: .62 } }
  };
  var seed = 1, R = function () { return (seed = seed * 16807 % 2147483647) / 2147483647; }, lin = function (c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };

  // a wisp: four different ones side by side, a few hairs each. Red: how solid; green: how light each hair is
  function wisps() {
    var W = 128, H = 128, d = new Uint8Array(W * H * 4), a = new Float32Array(W * H), g = new Float32Array(W * H).fill(.5), i, j, k, c; seed = 77;
    for (c = 0; c < 4; c++) for (k = 0; k < 5; k++) { var x0 = c * 32 + 4 + (k + .5) / 5 * 24 + (R() - .5) * 3, x1 = c * 32 + 16 + (x0 - c * 32 - 16) * (.25 + R() * .5) + (R() - .5) * 5, end = k === 2 ? 1 : .55 + R() * .45, w0 = 1.5 + R() * .9, br = .25 + R() * .75, bow = (R() - .5) * 5;
      for (j = 0; j < H; j++) { var v = j / (H - 1); if (v > end) break; var u = v / end, xc = x0 + (x1 - x0) * v + bow * Math.sin(v * 3.1), w = w0 * (1 - .75 * u * u); for (i = Math.floor(xc - 4); i <= xc + 4; i++) { if (i < c * 32 + 1 || i > c * 32 + 30) continue; var q = 1 - Math.abs(i + .5 - xc) / w, o = Math.max(0, Math.min(1, q * 1.6)) * (1 - Math.pow(u, 6)); if (o > a[j * W + i]) { a[j * W + i] = o; g[j * W + i] = br * (.7 + .3 * q); } } } }
    for (i = 0; i < W * H; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = g[i] * 255; d[i * 4 + 3] = 255; }
    var t = new T.DataTexture(d, W, H, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; t.userData = { keep: true }; return t;
  }

  // ------------------------------------------------------------------ a surface, from the points of some triangles (big ones get more points): near(p, dir) says where it is about p, and which way is out
  function Surface(P, N, tri, soft) {
    soft = soft || 3.0e-5;
    var cell = .010, h = {}, seen = {}, key = function (x, y, z) { return (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512; };
    function put(x, y, z, a, b, c, i) { var k = key(x, y, z); (h[k] = h[k] || []).push(x, y, z, a, b, c, i); }
    tri.forEach(function (t) {
      t.forEach(function (i) { if (!seen[i]) { seen[i] = 1; put(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), i); } }); va.fromBufferAttribute(P, t[0]); vb.fromBufferAttribute(P, t[1]); vc.fromBufferAttribute(P, t[2]); var m = Math.ceil(Math.max(va.distanceTo(vb), vb.distanceTo(vc), vc.distanceTo(va)) / .0065);
      for (var a = 0; a <= m; a++) for (var b = 0; a + b <= m; b++) { if (a === m || b === m || !a && !b) continue; var u = a / m, v = b / m, w = 1 - u - v; va.fromBufferAttribute(N, t[0]).multiplyScalar(w).addScaledVector(vb.fromBufferAttribute(N, t[1]), u).addScaledVector(vb.fromBufferAttribute(N, t[2]), v).normalize(); put(P.getX(t[0]) * w + P.getX(t[1]) * u + P.getX(t[2]) * v, P.getY(t[0]) * w + P.getY(t[1]) * u + P.getY(t[2]) * v, P.getZ(t[0]) * w + P.getZ(t[1]) * u + P.getZ(t[2]) * v, va.x, va.y, va.z, w > u && w > v ? t[0] : u > v ? t[1] : t[2]); }
    });
    var o = { at: new V3(), n: new V3(), i: -1, w: 0 };
    // the points about it that face the same way, the nearest counting most. false: there is nothing here
    o.near = function (p, dir) {
      var sx = 0, sy = 0, sz = 0, nx = 0, ny = 0, nz = 0, s = 0, best = 1e9; o.i = -1;
      for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) for (var c = -1; c < 2; c++) { var l = h[key(p.x + a * cell, p.y + b * cell, p.z + c * cell)]; if (l) for (var j = 0; j < l.length; j += 7) { var x = l[j], y = l[j + 1], z = l[j + 2], d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y) + (z - p.z) * (z - p.z); if (d > 1.6e-4) continue; var ux = l[j + 3], uy = l[j + 4], uz = l[j + 5]; if (dir && ux * dir.x + uy * dir.y + uz * dir.z < .15) continue; var w = Math.exp(-d / soft); if (d < best) { best = d; o.i = l[j + 6]; } sx += x * w; sy += y * w; sz += z * w; nx += ux * w; ny += uy * w; nz += uz * w; s += w; } }
      o.w = s; if (s < .02) return false; o.at.set(sx / s, sy / s, sz / s); o.n.set(nx, ny, nz).normalize(); o.far = Math.sqrt(best); return true;
    };
    return o;
  }
  // points spread evenly over some triangles: at(random) -> p, n
  function spread(P, N, UV, tri) {
    var sum = 0, acc = tri.map(function (t) { va.fromBufferAttribute(P, t[0]); vb.fromBufferAttribute(P, t[1]).sub(va); vc.fromBufferAttribute(P, t[2]).sub(va); sum += vb.cross(vc).length() / 2; return sum; });
    var o = { area: sum, u: 0, v: 0, at: function (p, n) { var r = R() * sum, a = 0, b = acc.length - 1; while (a < b) { var m = a + b >> 1; if (acc[m] < r) a = m + 1; else b = m; } var t = tri[a], u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } p.fromBufferAttribute(P, t[0]).multiplyScalar(1 - u - v).addScaledVector(va.fromBufferAttribute(P, t[1]), u).addScaledVector(va.fromBufferAttribute(P, t[2]), v); n.fromBufferAttribute(N, t[0]).multiplyScalar(1 - u - v).addScaledVector(va.fromBufferAttribute(N, t[1]), u).addScaledVector(va.fromBufferAttribute(N, t[2]), v).normalize(); o.u = UV.getX(t[0]) * (1 - u - v) + UV.getX(t[1]) * u + UV.getX(t[2]) * v; o.v = UV.getY(t[0]) * (1 - u - v) + UV.getY(t[1]) * u + UV.getY(t[2]) * v; return t[0]; } }; return o;
  }
  var va = new V3(), vb = new V3(), vc = new V3(), p0 = new V3(), n0 = new V3(), d0 = new V3(), d1 = new V3(), c0 = new V3();

  X.grow = function (name, root, me, info) {
    var st = STYLE[name]; if (!st || !me) return; var low = !!(TW.R.q && TW.R.q.small), k = low ? .4 : TW.R.q && TW.R.q.msaa < 4 ? .7 : 1, g = me.geometry, A = g.attributes, P = A.position, N = A.normal, Mt = A._mat, UV = A.uv, SI = A.skinIndex, SW = A.skinWeight, ix = g.index, i, n = P.count, B = info.ball; if (!Mt || !ix) return;
    seed = 1 + name.length * 977 + name.charCodeAt(0) * 131; var bald = g.userData.scalp || {};
    var col = colours(me, UV), body = { P: P, N: N, UV: UV, SI: SI, SW: SW };
    // which points are hair, and which of those the beard: what hangs together, and sits in front below the eyes
    var is = new Uint8Array(n), up = new Int32Array(n), at = {}, top = function (a) { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, join = function (a, b) { a = top(a); b = top(b); if (a !== b) up[a] = b; };
    for (i = 0; i < n; i++) { up[i] = i; if (Math.abs(Mt.getY(i) - PIECE) < .003 && Mt.getX(i) < .1 && Mt.getZ(i) < .1 && !bald[i]) { is[i] = 1; var ky = Math.round(P.getX(i) * 2e3) + ',' + Math.round(P.getY(i) * 2e3) + ',' + Math.round(P.getZ(i) * 2e3); if (at[ky] == null) at[ky] = i; else join(i, at[ky]); } }
    var rest = [], shell = [], front = {}, skin = []; for (i = 0; i < ix.count; i += 3) { var t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (is[t[0]] && is[t[1]] && is[t[2]]) { shell.push(t); join(t[0], t[1]); join(t[0], t[2]); } else { rest.push(t[0], t[1], t[2]); if (Mt.getX(t[0]) > .5 && P.getY(t[0]) > B.y - .14 && P.getZ(t[0]) > B.z - .06) skin.push(t); } } if (!shell.length && !st.cards && !st.crop && !st.sleek) return;
    shell.forEach(function (t) { var r = top(t[0]), f = front[r] = front[r] || { n: 0, s: 0 }; f.n++; if (P.getZ(t[0]) > B.z - .055 && P.getY(t[0]) < B.y - .03) f.s++; });
    var head = []; for (i = 0; i < rest.length; i += 3) if ((Mt.getX(rest[i]) > .3 || bald[rest[i]]) && P.getY(rest[i]) > B.y - .16 && Math.abs(P.getX(rest[i])) < .12) head.push([rest[i], rest[i + 1], rest[i + 2]]); var bare = Surface(P, N, head), brow = 0; for (i = 0; i < 9; i++) { p0.set((i % 3 - 1) * .015, B.y + .034 + (i / 3 | 0) * .006, B.z + .02); if (bare.near(p0)) { var bc = col(bare.i); brow += (bc.r + bc.g + bc.b) / 9; } }
    // some of the shape lies under the skin: nothing grows there
    function sunk(p) { return bare.near(p) && bare.n.dot(vb.subVectors(p, bare.at)) < -.0003 && bare.far < .02; } shell = shell.filter(function (t) { va.set(0, 0, 0); t.forEach(function (i) { va.add(vc.fromBufferAttribute(P, i)); }); p0.copy(va).multiplyScalar(1 / 3); return !sunk(p0); });
    var locks = /magni|bride/.test(name), mouth = lips(P, rest, B), parts = { hair: [], beard: [] }; shell.forEach(function (t) { var f = front[top(t[0])]; (f.s > f.n * .4 ? parts.beard : parts.hair).push(t); });
    var out = { p: [], n: [], t: [], q: [], c: [], j: [], w: [], ix: [] }, strands = [];
    for (var kind in parts) if (parts[kind].length) { if (st[kind]) comb(kind, parts[kind], st[kind]); under(parts[kind]); }
    if (parts.hair.length && st.hair) comb('scalp', painted(), st.hair, parts.hair); if (parts.beard.length && st.beard) comb('lip', skin.filter(function (t) { va.fromBufferAttribute(P, t[0]); return Math.abs(va.x) < .040 && va.y < mouth.nose + .006 && va.y > mouth.y - .012; }), st.beard);
    var cut = null; root.traverse(function (o) { if (o.isSkinnedMesh && o.name === 'Hair') cut = o; });
    if (st.cards && cut) { var a2 = cut.geometry.attributes, i2 = cut.geometry.index, l2 = []; for (i = 0; i < i2.count; i += 3) l2.push([i2.getX(i), i2.getX(i + 1), i2.getX(i + 2)]); comb('cards', l2, st.cards, null, { P: a2.position, N: a2.normal, UV: a2.uv, SI: a2.skinIndex, SW: a2.skinWeight }); cut.userData.lods = [0, 1, 0]; }
    if (st.crop) comb('crop', painted(), st.crop); if (st.sleek) comb('sleek', painted(), st.sleek);
    var solid = out.ix.length; shuffle(strands); strands.forEach(lay);

    // where hair can be painted on the head's own skin: over the brow and round the back (the picture says exactly where: comb)
    function painted() { return head.filter(function (t) { var i = t[0], y = P.getY(i), z = P.getZ(i); return y > B.y + (z > B.z - .035 ? .055 : .02) || z < B.z - .07 && y > B.y - .035; }); }
    // a lock hanging loose in front of an ear: too thin to have anything under its strands
    function lock(p) { return locks && Math.abs(p.x) > .070 && p.z > B.z - .10 && p.y < B.y + .040; }
    function across(t) { var x = 0, y = 0, z = 0; t.forEach(function (i) { x += P.getX(i) / 3; y += (P.getY(i) - mouth.y) / 3; z += P.getZ(i) / 3; }); return Math.abs(x) < .028 && y > -.012 && y < .012 && z > B.z - .03; }
    function under(tri) { var seen = {}; tri = tri.filter(function (t) { return !t.some(function (i) { var y = P.getY(i) - mouth.y; return Math.abs(P.getX(i)) < .032 && y > -.0095 && y < .015 && P.getZ(i) > B.z - .03; }) && !across(t); });      // (nothing of it lies over the mouth, which opens)
      tri = tri.filter(function (t) { return !lock(p0.fromBufferAttribute(P, t[0])) || p0.y < B.y - .06; }); tri.forEach(function (t) { t.forEach(function (i) { if (seen[i] == null) { seen[i] = out.p.length / 3; va.fromBufferAttribute(P, i); vb.fromBufferAttribute(N, i); va.addScaledVector(vb, -.0042); out.p.push(va.x, va.y, va.z); out.n.push(vb.x, vb.y, vb.z); out.t.push(0, -1, 0, 0); out.q.push(0, 0, 0, 0); var c = col(i); out.c.push(c.r * .75, c.g * .75, c.b * .75); weigh(i); } out.ix.push(seen[i]); }); }); }
    function weigh(i, s) { s = s || body; for (var k = 0; k < 4; k++) { out.j.push(s.SI.getComponent(i, k)); out.w.push(s.SW.getComponent(i, k)); } }
    // which way hair is combed at p, where the surface faces n (not yet along the surface)
    function way(kind, o, p, n, d) {
      if (kind === 'beard') { d.set(p.x * 1.2, -1, .30).normalize(); return; }
      if (kind === 'lip') { d.set((p.x < 0 ? -1 : 1) * M.lerp(.55, .8, M.sat(Math.abs(p.x) / .02)), -.45 - 26 * Math.max(0, Math.abs(p.x) - .012), 0).normalize(); return; }
      if (kind === 'crop' || kind === 'cards') { c0.set(-.012, B.y + .085, B.z - .175); d.subVectors(p, c0).normalize(); d.x += .55 * M.sat((p.z - B.z + .10) / .06); d.y -= .55; d.normalize(); return; }      // (short hair: away from the crown, and to one side over the brow)
      if (o.tie) { c0.set(0, B.y + o.tie[0], B.z - .093 + o.tie[1]); d.subVectors(c0, p); var l = d.length();
        if (o.knot && l < .046) { vb.set(0, .8, -.6); d.crossVectors(vb, d).normalize(); return; }
        if (p.y < c0.y + .004 && p.z < c0.z + .02 || kind !== 'sleek' && Math.abs(p.x) > .070 && p.z > B.z - .10 && p.y < B.y + .035) d.set(0, -1, 0); else { d.multiplyScalar(1 / l); d.lerp(vb.set(-p.x * 1.5, .25, -1), M.smooth(M.sat((p.z - B.z + .115) / .06))); } d.normalize(); return; }      // (from the front it goes back over the head first)
      var b = M.sat(n.y * 1.3 + Math.max(0, n.z) * .9 - .1) * M.sat((p.y - B.y) / .04); d.set(p.x * 5 * b, -(1 - b), -b).normalize();
    }
    // one strand after another: along the surface the way it is combed there, coming up out of it as it goes, and past the edge by itself
    function comb(kind, tri, o, over, src) {
      src = src || body; var P = src.P, N = src.N, UV = src.UV, onHead = kind === 'crop' || kind === 'sleek';
      if (!tri.length) return; var cap = over && Surface(P, N, over), face = kind === 'beard' || kind === 'lip'; if (over) tri = tri.concat(over);
      var S = Surface(P, N, kind === 'hair' ? tri.concat(head.filter(function (t) { return P.getZ(t[0]) < B.z - .10 && P.getY(t[0]) > B.y - .09; })) : tri, kind === 'scalp' || onHead ? 1.3e-5 : 0), from = spread(P, N, UV, over ? tri.slice(0, tri.length - over.length) : tri), num = Math.round((kind === 'scalp' ? 1900 : kind === 'lip' ? 700 : o.n) * k), press = o.flat || 1, seg = face || kind === 'crop' ? 3 : kind === 'cards' ? 4 : 6, w = (o.w || .00115) / Math.sqrt(k), tries = 0;
      // what the picture is like there on the whole: a strand that takes its colour from a pale edge of it would look like a thread of skin
      var m2 = null; if (kind === 'cards' || onHead) { m2 = new T.Color(0, 0, 0); var cn = 0; for (var q = 0; q < 160; q++) { from.at(p0, n0); var c2 = col.at(from.u, from.v); if (kind === 'cards' || c2.r + c2.g + c2.b < brow * .5) { m2.add(c2); cn++; } } m2.multiplyScalar(1 / Math.max(1, cn)); }
      while (num > 0 && tries++ < 2e4) {
        var i0 = from.at(p0, n0), high = 1; if (kind === 'beard' && Math.abs(p0.x) < .027 && p0.y > mouth.y - .0105 && p0.y < mouth.y + .02) continue; if (kind === 'lip' && (Math.abs(p0.x) > .031 || p0.y > mouth.nose - .001 - .16 * Math.max(0, Math.abs(p0.x) - .008) || p0.y < mouth.y + .0045 - .3 * Math.max(0, Math.abs(p0.x) - .016))) continue;
        if (cap || onHead) { var pc = col.at(from.u, from.v), lum = pc.r + pc.g + pc.b; if (onHead && Math.abs(p0.x) > .064 && p0.y < B.y + .022 && p0.z > B.z - .115 || lum > brow * (kind === 'sleek' ? o.dark || .45 : .62) || cap && cap.near(p0, n0) && cap.far < .007 && cap.n.dot(vb.subVectors(cap.at, p0)) > .0006) continue; high = M.sat((p0.y - B.y - .035) / .03); if (cap && high < R()) continue; }
        var L = (kind === 'lip' ? .017 : lock(p0) ? .035 : o.len) * (.6 + .7 * R()); if (kind === 'lip' && Math.abs(p0.x) < .018) L = Math.min(L, (p0.y - mouth.y + .0015) * 1.9); if (kind === 'lip' && L < .006) L = .006; var step = L / seg, pts = [], a = kind === 'cards' ? -.007 * R() : kind === 'scalp' || onHead ? 0 : kind === 'lip' ? -.0004 : -.0036 + .0024 * R(), b = kind === 'cards' ? a + .006 + .004 * R() : kind === 'crop' ? (o.up || .003) * (.5 + R()) : kind === 'sleek' ? .0008 + .0018 * R() : kind === 'scalp' ? .0034 + .004 * R() : face ? .0004 + .0032 * R() * R() : .0004 + .0022 * R() * R(), loose = R() < .06 && kind !== 'lip' && !o.flat ? .004 + .006 * R() : 0, j, free = 0, i = i0; way(kind, o, p0, n0, d0); d0.addScaledVector(n0, -d0.dot(n0)); if (d0.lengthSq() < .02) continue; d0.normalize(); var turn = (R() - .5) * (face || kind === 'crop' ? .55 : kind === 'cards' ? .6 : .12), droop = .004 * R();
        for (j = 0; j <= seg; j++) {
          var v = j / seg, off = a + (b * press - a) * Math.min(1, v * (kind === 'scalp' || kind === 'sleek' ? 4 : 1.7)) + loose * v * v;
          if (free < 1 && S.near(p0, n0) && (S.far < .009 || j === 0)) { i = S.i; n0.lerp(S.n, .7).normalize(); p0.addScaledVector(S.n, -vb.subVectors(p0, S.at).dot(S.n)); } else free += 1;
          pts.push(p0.x + n0.x * off, p0.y + n0.y * off, p0.z + n0.z * off, n0.x, n0.y, n0.z, i); if (free > (face ? 2 : .5)) { break; }
          if (!free) { way(kind, o, p0, n0, d1); va.crossVectors(n0, d1).normalize(); d1.addScaledVector(va, turn); d1.addScaledVector(n0, -d1.dot(n0)); var s = d1.length(); if (s < .25 && face) { free = .5; d0.y -= .35; d0.normalize(); } else { d1.multiplyScalar(1 / (s || 1)); if (d1.dot(d0) < .3) free = .5; else d0.lerp(d1, .75).normalize(); } } else { d0.y -= .12; d0.normalize(); }
          p0.addScaledVector(d0, step);
        }
        if (pts.length < 3 * 7) continue; num--; strands.push({ s: src, p: pts, w: w * (.7 + .6 * R()) * (kind === 'lip' ? .75 : 1), c: tint(col(i0), kind === 'scalp' || kind === 'lip' ? 0 : src === body && !onHead ? .4 : 1, m2 ? calm(col.at(from.u, from.v), m2) : null), r: R(), deep: (b - .0004) / .0032 });
      }
    }
    function calm(c, m) { var a = c.r + c.g + c.b, b = m.r + m.g + m.b; return a > b * 1.5 || a < b * .4 ? c.copy(m) : c.lerp(m, .4); }
    function tint(c, k, c2) { c = c2 || c; var l = .72 + .56 * R(), y = (R() - .5) * .16, m = col.mean; return [M.lerp(m.r, c.r, k) * l * (1 + y * .3), M.lerp(m.g, c.g, k) * l * (1 + y), M.lerp(m.b, c.b, k) * l * (1 + y * .6)]; }
    function lay(s) {
      var m = s.p.length / 7, b0 = out.p.length / 3, j, q; for (j = 0; j < m; j++) { var o = j * 7, a = Math.max(0, j - 1) * 7, b = Math.min(m - 1, j + 1) * 7, v = j / (m - 1); va.set(s.p[b] - s.p[a], s.p[b + 1] - s.p[a + 1], s.p[b + 2] - s.p[a + 2]).normalize();
        for (q = -1; q < 2; q += 2) { out.p.push(s.p[o], s.p[o + 1], s.p[o + 2]); out.n.push(s.p[o + 3], s.p[o + 4], s.p[o + 5]); out.t.push(va.x, va.y, va.z, q); out.q.push(s.w * (v < .12 ? .7 : 1 - .35 * v), v, s.r, .5 + .5 * s.deep); out.c.push(s.c[0], s.c[1], s.c[2]); weigh(s.p[o + 6], s.s); }
        if (j) { q = b0 + j * 2; out.ix.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
    }

    (X.mean = X.mean || {})[name] = col.mean.clone();
    // the mesh: first the under-shape, then the strands
    var G = new T.BufferGeometry(), f = function (a, s, C, nz) { return new T.BufferAttribute(new C(a), s, nz); }, by = function (a) { return a.map(function (x) { return Math.round(M.clamp(x, -1, 1) * 127); }); };
    G.setAttribute('position', f(out.p, 3, Float32Array)); G.setAttribute('normal', f(by(out.n), 3, Int8Array, true)); G.setAttribute('aTan', f(by(out.t), 4, Int8Array, true)); G.setAttribute('aHair', f(out.q, 4, Float32Array)); G.setAttribute('color', f(out.c.map(function (x) { return Math.round(M.clamp(Math.sqrt(x), 0, 1) * 65535); }), 3, Uint16Array, true)); G.setAttribute('skinIndex', f(out.j, 4, Uint16Array)); G.setAttribute('skinWeight', f(out.w, 4, Float32Array)); G.setIndex(out.p.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(out.ix), 1) : new T.BufferAttribute(new Uint16Array(out.ix), 1));
    G.userData.keep = true; G.boundingSphere = g.boundingSphere.clone(); var mesh = new T.SkinnedMesh(G, material(st)); mesh.name = 'Strands'; mesh.bind(me.skeleton, me.bindMatrix); mesh.boundingSphere = G.boundingSphere.clone(); mesh.receiveShadow = true; mesh.castShadow = false; mesh.userData.lods = [1, 0, 0]; mesh.userData.solid = solid; mesh.userData.all = out.ix.length;
    me.parent.add(mesh); var G2 = new T.BufferGeometry(); for (var an in A) G2.setAttribute(an, A[an]); G2.setIndex(new T.BufferAttribute(new Uint16Array(rest), 1)); G2.boundingSphere = g.boundingSphere; G2.boundingBox = g.boundingBox; G2.userData = g.userData; me.geometry = G2; return mesh;
  };
  // where the mouth is: down the middle of the face, the hollow under the nose, and the deepest fold between that and the chin
  function lips(P, list, B) {
    var tri = []; for (var q = 0; q < list.length; q += 3) if (Math.abs(P.getX(list[q])) < .03 && P.getZ(list[q]) > B.z && Math.abs(P.getY(list[q]) - B.y + .08) < .08) tri.push([list[q], list[q + 1], list[q + 2]]);
    var z = [], i, y, best = -1, o = { nose: B.y - .053, y: B.y - .072 }; for (i = 0; i < 50; i++) { y = B.y - .03 - i * .002; var m = -9; tri.forEach(function (t) { var ax = P.getX(t[0]), ay = P.getY(t[0]), bx = P.getX(t[1]), by = P.getY(t[1]), cx = P.getX(t[2]), cy = P.getY(t[2]), d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy), u = ((by - cy) * (.003 - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (.003 - cx) + (ax - cx) * (y - cy)) / d; if (u >= 0 && v >= 0 && u + v <= 1) m = Math.max(m, P.getZ(t[0]) * u + P.getZ(t[1]) * v + P.getZ(t[2]) * (1 - u - v)); }); z.push(m); }
    for (i = 17; i < 26; i++) { var c = Math.min(z[i - 1], z[i - 2]) + Math.min(z[i + 1], z[i + 2]) - 2 * z[i]; if (z[i] > -1 && c > best) { best = c; o.y = B.y - .03 - i * .002; } } for (i = 6, best = 0; i < 15; i++) if (z[i] - z[i + 1] > .0025) o.nose = B.y - .03 - (i + 1) * .002; return o;
  }
  function shuffle(l) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } }
  // the colour of a point in the person's own picture, and what all their hair comes to
  function colours(me, UV) {
    var c = new T.Color(.2, .15, .1), f = function () { return c; }, im = me.material.map && me.material.map.image, P = me.geometry.attributes._mat, m; f.at = f; m = f.mean = new T.Color(.2, .15, .1); try {
      var W = 256, H = Math.round(256 * im.height / im.width), cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = W; cv.height = H; x.drawImage(im, 0, 0, W, H); var px = x.getImageData(0, 0, W, H).data, n = 0; f = function (i) { return f.at(UV.getX(i), UV.getY(i)); }; f.at = function (u, v) { var q = (Math.min(H - 1, v * H | 0) * W + Math.min(W - 1, u * W | 0)) * 4; return c.setRGB(lin(px[q]), lin(px[q + 1]), lin(px[q + 2]), T.LinearSRGBColorSpace); };
      m.setRGB(0, 0, 0, T.LinearSRGBColorSpace); for (var i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - PIECE) < .003 && P.getX(i) < .1) { m.add(f(i)); n++; } m.multiplyScalar(1 / Math.max(1, n)); f.mean = m; } catch (e) { /* (the picture can't be read: brown) */ } return f;
  }

  // ------------------------------------------------------------------ how it is drawn
  X.material = material; function material(st) {
    if (!tex) tex = U.uHairT.value = wisps(); var m = new T.MeshStandardMaterial({ roughness: .7, metalness: 0, side: T.DoubleSide, vertexColors: true, alphaTest: .4 }), wet = (st.hair || st.beard || {}).wet ? 1 : 0; m.alphaToCoverage = !!(TW.R.q && TW.R.q.msaa); m.envMapIntensity = .3; m.userData.keep = true;
    m.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, U, m.userData.face || {}); TW.R.light(sh); var goes = m.userData.face ? 1 : 0;      // (a beard goes with the mouth of whoever wears it: mouth.js)
      sh.vertexShader = (goes ? TW.Mouth.VERT : '') + 'attribute vec4 aTan, aHair; uniform float uTime; uniform vec3 uWind; varying vec4 vHair; varying vec3 vTan; varying float vAcross; varying vec3 vRp;\n' + sh.vertexShader
        .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= vColor.rgb;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>' + (goes ? '\n transformed += twMouth();' : ''))
        .replace('#include <project_vertex>', ['#include <project_vertex>',
          '{ mat3 hk = mat3(modelViewMatrix)\n#ifdef USE_SKINNING\n * mat3(skinMatrix)\n#endif\n; vec3 tv = hk * aTan.xyz; float big = length(tv), far = -mvPosition.z / big, share = clamp(1.3 / far, 0.14, 1.0); tv /= big; vTan = tv; vHair = aHair; vAcross = aTan.w; vRp = position;',
          // each lies on the head, but turned a good way to whoever looks, or it would vanish seen from its edge
          '  if (aHair.x > 0.0) { vec3 vw = normalize(-mvPosition.xyz), nv = normalize(hk * normal), s1 = normalize(cross(tv, nv)), s2 = cross(tv, vw); s2 = normalize(s2 + s1 * 0.01); if (dot(s1, s2) < 0.0) s1 = -s1; vec3 sd = normalize(mix(s1, s2, 0.45 + 0.4 * aHair.z)); mvPosition.xyz += sd * aTan.w * aHair.x * big / share;',
          '   float sw = aHair.y * aHair.y * 0.0016 * big; mvPosition.xyz += (viewMatrix * vec4(sin(uTime * 2.3 + aHair.z * 9.0 + position.y * 30.0) + uWind.x * 0.3, 0.0, sin(uTime * 1.9 + aHair.z * 17.0) + uWind.z * 0.3, 0.0)).xyz * sw; gl_Position = projectionMatrix * mvPosition; } }'].join('\n'));
      sh.fragmentShader = ['uniform sampler2D uHairT; varying vec4 vHair; varying vec3 vTan; varying float vAcross; varying vec3 vRp; float hAo = 1.0, hLit = 0.5; vec3 hT = vec3(0.0, 1.0, 0.0);', ''].join('\n') + sh.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + [
          // light on hair: soft over the round of the head, a bright band across the strands and a second, coloured one, and light that comes through from behind
          'void RE_Direct_Hair(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {',
          ' vec3 L = directLight.direction, V = geometryViewDir, H = normalize(L + V); float nl = dot(geometryNormal, L), tl = dot(hT, L), wrap = clamp((nl + 0.3) / 1.3, 0.0, 1.0), thr = pow(clamp(dot(V, -L), 0.0, 1.0), 5.0);',
          ' vec3 t1 = normalize(hT + geometryNormal * (hLit * 0.22 - 0.16)), t2 = normalize(hT + geometryNormal * (hLit * 0.22 + 0.10)); float h1 = dot(t1, H), h2 = dot(t2, H), s1 = pow(max(0.0, 1.0 - h1 * h1), HAIR_WET > 0 ? 90.0 : 46.0), s2 = pow(max(0.0, 1.0 - h2 * h2), 12.0), on = smoothstep(-0.2, 0.4, nl) * hAo;',
          ' vec3 c = material.diffuseColor; reflectedLight.directDiffuse += directLight.color * RECIPROCAL_PI * c * (wrap * mix(1.0, sqrt(max(0.0, 1.0 - tl * tl)), 0.5) * hAo + thr * 0.7 * vHair.w);',
          ' reflectedLight.directSpecular += min(directLight.color, vec3(3.5)) * on * (s1 * (HAIR_WET > 0 ? 0.05 : 0.018) + s2 * (c * 0.22 + 0.002)); }',
          '#undef RE_Direct', '#define RE_Direct RE_Direct_Hair'].join('\n'))
        .replace('#include <map_fragment>', ['#include <map_fragment>', 'float hA = 1.0; if (vHair.x > 0.0) { vec2 uv = vec2((floor(vHair.z * 3.999) + 0.5 + vAcross * 0.47) * 0.25, vHair.y); vec4 s = texture2D(uHairT, uv); float px = fwidth(vAcross) * 14.0; hA = clamp(s.r * (1.0 + 0.35 * max(0.0, px - 1.0)), 0.0, 1.0); hLit = mix(s.g, 0.5, clamp(px * 0.12 - 0.2, 0.0, 1.0));',
          '  hAo = mix(0.62, 1.0, smoothstep(0.0, 0.4, vHair.y)) * mix(0.78, 1.0, vHair.w); diffuseColor.rgb *= mix(0.72, 1.5, hLit) * mix(0.92, 1.15, vHair.y); } else { hLit = texture2D(uHairT, vec2(vRp.x * 21.0 + vRp.z * 13.0, vRp.y * 5.0)).r; hAo = 0.68; diffuseColor.rgb *= mix(0.68, 1.2, hLit); }'].join('\n'))
        .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n diffuseColor.a = hA;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; hT = normalize(vTan);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.3; material.specularF90 = 0.1;')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= hAo; reflectedLight.indirectSpecular *= hAo;');
      sh.fragmentShader = '#define HAIR_WET ' + wet + '\n' + sh.fragmentShader;
    };
    m.customProgramCacheKey = function () { return 'tw-strands' + wet + (m.userData.face ? '-face' : ''); }; return m;
  }
  // for each person's own mesh: only as many strands as can be told apart from here
  X.share = function (p, big) { return M.clamp(1.3 * big / Math.max(.1, p.distanceTo(TW.R.camera.position) - .12 * big), .14, 1); };
  var w0 = new V3(); X.wear = function (mesh, head, big, name, face) {
    if (face) { var m = mesh.material = material(STYLE[name] || {}); m.userData.face = { uMouth: face.uMouth, uTongue: face.uTongue, uBrow: face.uBrow }; mesh.userData.own = m; }      // (their own mouth)
    mesh.onBeforeRender = function () { var a = mesh.userData.solid; mesh.geometry.setDrawRange(0, a + Math.ceil((mesh.userData.all - a) * X.share(w0.setFromMatrixPosition(head.matrixWorld), big) / 3) * 3); };
  };
  TW.on('ribbons', function () { U.uTime.value = TW.R.time; var w = TW.FX && TW.FX.wind; if (w) U.uWind.value.set(w.x || 0, 0, w.z || 0); });
})();
