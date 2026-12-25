/*
 * Chapter 2, Boiling Point: the Kettle. Out through the gate, free the others, through the iron door, hold the lift, the Hermit, the
 * sea, and up the shaft on one boiler of steam. The same mine as chapter 1 (levels/mine.js has what the two share).
 *
 *   save points: 1 the haulage way · 2 the cells are open · 3 the iron door · 4 the great stope · 5 the Hermit · 6 the sea is in
 *   · 7 the top of the shaft (levels/crown.js)
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, C = SR.Combat, Cam = SR.Cam, V3 = T.Vector3, Lv = SR.Levels, X = Lv.tools, face = X.face, HPI = Math.PI / 2;
  var say = function (id, o) { return SR.say(id, o); }, snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); }, at = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); }, vec = function (x, y, z) { return new V3(x, y, z); }, tween = X.tween, shot = X.shot, drift = X.drift, spot = X.spot, scene = Lv.scene, R1 = Lv._R1;
  var P0 = new V3(), P1 = new V3(), P2 = new V3();
  function away(m) { if (m && !m.gone) { m.dispose(); m.gone = true; } }

  Lv[2] = function () {
    if (SR.Menu.cp >= 7) return Lv._crown();
    var P, h = null, kos = 0, men = [], den, jago, tam, mor, riders = [], cage = null, bottles = [], sea = null, tide = null, gap = null, box = null, shaft = null, lampK = .28, L = Lv._mine({ begin: begin, step: step, draw: draw, end: end, level: { people: ['hand', 'lampman', 'stoker', 'foreman', 'morwenna', 'denzil', 'jago', 'tamsin'], rigs: ['kettle', 'props', 'hermit'], makes: ['lit'] } });

    // ---------------------------------------------------------------- things that break
    // a moving part comes loose: from here on it turns about its middle, and it is not good to be in front of it
    function fly(name, v, o) {
      var g = L.dyn[name], b, c = new T.Group(); g.updateWorldMatrix(true, true); b = new T.Box3().setFromObject(g); b.getCenter(c.position); SR.R.scene.add(c); c.updateMatrixWorld(true); c.attach(g); g.traverse(function (m) { if (m.isMesh) m.matrixAutoUpdate = true; }); var hit = [];
      return SR.Foes.toss(c, v, 90, Object.assign({ r: .16, ws: 3, land: function (d, k) { at('clank', c.position, { rate: .5, vol: Math.min(1, k * .1) }); Cam.quake(c.position, 3); F.puff(c.position.x, c.position.y, c.position.z, 8, { s0: .5, s1: 2.6, speed: 4 }); }, each: function (d) { if (d.v.lengthSq() < 30) return; G.foes.forEach(function (f) { if (!f.alive || hit.indexOf(f) >= 0 || f.kind === 'hermit' || f.c.distanceTo(c.position) > 2) return; hit.push(f); C.hit(f, 90, { kind: 'debris', from: c.position.clone(), dir: P0.copy(d.v).normalize().clone(), at: f.c.clone(), force: 14 }); }); } }, o));
    }
    // the boards over a side passage, broken in from behind: every plank goes its own way. What is left is too low for the Kettle, though not for a man
    // (so the walkers' map has a way through there only until the function it gives back is called)
    function breakIn(name, vz) {
      var g = L.dyn[name], me = null, up = [], key = {}, parts = {}, i, k, a; g.updateWorldMatrix(true, true); g.traverse(function (o) { if (o.isMesh && o.visible && !me) me = o; }); L.solid[name].off = true; if (!me) return; var A = me.geometry.attributes, ix = me.geometry.index, N3 = new T.Matrix3().getNormalMatrix(me.matrixWorld), c0 = g.position;
      function root(i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; } for (i = 0; i < A.position.count; i++) { up[i] = i; k = A.position.getX(i).toFixed(4) + ' ' + A.position.getY(i).toFixed(4) + ' ' + A.position.getZ(i).toFixed(4); if (key[k] == null) key[k] = i; else up[i] = root(key[k]); }
      for (i = 0; i < ix.count; i += 3) { a = root(ix.getX(i)); up[root(ix.getX(i + 1))] = a; up[root(ix.getX(i + 2))] = a; } for (i = 0; i < ix.count; i++) { k = root(ix.getX(i)); (parts[k] = parts[k] || []).push(ix.getX(i)); }
      for (k in parts) (function (l) {
        var q = new T.BufferGeometry(), c = vec(0, 0, 0), v = vec(0, 0, 0), pos = new Float32Array(l.length * 3), nor = new Float32Array(l.length * 3), m, r = 0; l.forEach(function (i, j) { v.fromBufferAttribute(A.position, i).applyMatrix4(me.matrixWorld).toArray(pos, j * 3); c.add(v); v.fromBufferAttribute(A.normal, i).applyMatrix3(N3).normalize().toArray(nor, j * 3); }); c.divideScalar(l.length); for (var j = 0; j < pos.length; j += 3) { pos[j] -= c.x; pos[j + 1] -= c.y; pos[j + 2] -= c.z; r = Math.max(r, Math.hypot(pos[j], pos[j + 1], pos[j + 2])); }
        q.setAttribute('position', new T.BufferAttribute(pos, 3)); q.setAttribute('normal', new T.BufferAttribute(nor, 3)); [['uv', 2], ['_tint', 4], ['_mat', 4]].forEach(function (e) { var s = A[e[0]], b = new Float32Array(l.length * e[1]); l.forEach(function (i, j) { for (var n = 0; n < e[1]; n++) b[j * e[1] + n] = s.getComponent(i, n); }); q.setAttribute(e[0], new T.BufferAttribute(b, e[1])); });
        m = new T.Mesh(q, me.material); m.position.copy(c); SR.R.scene.add(m); SR.Foes.toss(m, vec(M.rnd(-2.4, 2.4) + (c.x - c0.x) * 2.2, M.rnd(1, 4.2), vz * M.rnd(.6, 1.15)), 14, { r: .05, flat: vec(0, 0, 1), len: r * .9, free: true, w: vec(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).normalize(), ws: M.rnd(3, 9) });
      })(parts[k]); g.visible = false; W.addBox({ x: c0.x, z: c0.z, y0: 1.78, y1: 2.8, hx: 1.3, hz: .2, mat: 'wood', see: true });
      P1.set(c0.x, 1.1, c0.z + .4); F.puff(P1.x, P1.y, P1.z, 16, { s0: .5, s1: 2.6, speed: 4, area: .8, col: [.40, .36, .30], a: .7 }); F.chips(P1.x, P1.y, P1.z, 0, .4, 1, 16, [.24, .16, .09]); at('doorBurst', P1, { k: 3, rate: 1.25 }); at('crate', P1, { k: 3 }); at('woodCreak', P1, { k: 2 }); Cam.quake(P1, 7);
      var N = W.nav, open = [], x, z; for (x = c0.x - 1; x <= c0.x + 1; x += N.cell / 2) for (z = c0.z - 1.2; z <= c0.z + 1.2; z += N.cell / 2) { i = W.navCell(x, z); if (i < 0 || N.ok[i] || W.caveD(x, z) < .4) continue; open.push(i); N.ok[i] = 1; N.h[i] = W.ground(x, z, .6, 0).y; } return function () { open.forEach(function (i) { N.ok[i] = 0; }); };
    }
    // something in the way that takes some hitting. need: how much of it; a charge counts for more
    function sturdy(box, need, o) {
      var got = 0, last = -9, h2 = { done: false }; box.smash = function (who, kind, p) {
        if (box.off || G.time - last < .3) return; last = G.time; var k = (o.k && o.k[kind] != null) ? o.k[kind] : { ram: 1, charge: 2, slam: .7, boil: .5 }[kind] || .5; if (!k) { if (o.no) o.no(kind, p); return; } got += k; P0.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); F.sparks(p.x, p.y, p.z, -P0.x, .4, -P0.z, 26, { speed: 11 }); F.puff(box.x, box.y1 - .1, box.z, 8, { s0: .3, s1: 1.8, speed: 2, area: 1.4, col: [.42, .39, .35] }); Cam.shake(.35);
        if (got < need) { at('doorDent', p); if (o.dent) o.dent(got / need, P0.clone(), kind); return; } box.off = true; h2.done = true; at('doorBurst', p); SR.hitstop(.13); SR.slow(.3, .55); Cam.shake(.7); Cam.punch(7); F.ring(p.x, p.y, p.z, .4, 4.5, .4, [.5, .46, .4], { n: P0, a: .6, look: 1 }); F.puff(p.x, p.y, p.z, 20, { s0: .6, s1: 3.2, speed: 6, area: 1, col: [.42, .39, .35] }); F.chips(p.x, p.y, p.z, P0.x, .4, P0.z, 24, [.2, .19, .17], { speed: 10 }); o.go(P0.clone(), kind);
      }; return h2;
    }
    // The crates are part of the mine's mesh. Each finds its own triangles in it when the chapter starts, and which of them make up one board. Hit hard
    // enough it is taken out of the mesh, and those boards fly
    function crates() {
      var all = L.lv.still.concat(L.lv.fine).map(function (m) { var s = m.geometry.boundingSphere, e = m.matrixWorld.elements; return { m: m, k: e[0], x: e[12], y: e[13], z: e[14], cx: s.center.x * e[0] + e[12], cz: s.center.z * e[0] + e[14], r: s.radius * e[0] }; });
      W.boxes.forEach(function (b) {
        var h = b.y1 - b.y0; if (b.off || b.smash || b.mat !== 'wood' || Math.min(b.hx, b.hz) < .3 || Math.max(b.hx, b.hz) > 1 || h < .5 || h > 1.7) return;
        b.bits = []; all.forEach(function (q) { if (Math.hypot(q.cx - b.x, q.cz - b.z) < q.r + b.r) boards(b, q); }); if (b.bits.length) { b.crate = true; b.smash = function (who, kind, p) { if (!b.off) burst(b, who && who.pos || p, kind); }; unlit(b); }
      });
      L.on('blast', function (p, r, dmg) { if (dmg < 20) return; W.near(p.x, p.z, r, []).forEach(function (b) { if (b.crate && Math.hypot(b.x - p.x, b.z - p.z) < r * .7 + b.r && b.y0 < p.y + r) b.smash(null, 'blast', p); }); });
    }
    // The lamplight was worked out with the crates standing: where one stands the grid of light is dark. It takes the light from round about
    // (the crate keeps its shadow all the same, that is in the floor's own shading: see burst)
    function unlit(b) {
      var v = L.lv.data.light, i, j, k, e = .4, r = b.r + 1.5, i0 = Math.floor((b.x - r - v.x) / v.cell), i1 = Math.ceil((b.x + r - v.x) / v.cell), k0 = Math.floor((b.z - r - v.z) / v.cell), k1 = Math.ceil((b.z + r - v.z) / v.cell), j1 = Math.ceil((b.y1 + .3 - v.y) / v.cell);
      for (j = Math.max(0, Math.floor((b.y0 - .4 - v.y) / v.cell)); j < Math.min(v.ny, j1); j++) {
        var in_ = [], n = 0, s = [0, 0, 0, 0, 0, 0, 0, 0], c; for (k = Math.max(0, k0); k < Math.min(v.nz, k1); k++) for (i = Math.max(0, i0); i < Math.min(v.nx, i1); i++) { var x = v.x + (i + .5) * v.cell, z = v.z + (k + .5) * v.cell, dx = x - b.x, dz = z - b.z, o = ((k * v.ny + j) * v.nx + i) * 4; if (Math.abs(b.c * dx - b.s * dz) < b.hx + e && Math.abs(b.s * dx + b.c * dz) < b.hz + e) in_.push(o); else if (W.caveD(x, z) > .35) { for (c = 0; c < 4; c++) { s[c] += v.a[o + c]; s[c + 4] += v.b[o + c]; } n++; } }
        if (n) in_.forEach(function (o) { for (c = 0; c < 4; c++) { v.a[o + c] = Math.max(v.a[o + c], s[c] / n); v.b[o + c] = s[c + 4] / n; } });
      }
      SR.R.vol.tVolA.value.needsUpdate = SR.R.vol.tVolB.value.needsUpdate = true;
    }
    function raw(A) { return A.data ? { a: A.data.array, st: A.data.stride, of: A.offset } : { a: A.array, st: A.itemSize, of: 0 }; }
    function boards(b, q) {
      var g = q.m.geometry, A = raw(g.attributes.position), a = A.a, n = g.attributes.position.count, ix = g.index.array, k = q.k / 65535, ok = new Uint8Array(n), any = false, i, o;
      for (i = 0; i < n; i++) { o = i * A.st + A.of; var dx = a[o] * k + q.x - b.x, dz = a[o + 2] * k + q.z - b.z, y = a[o + 1] * k + q.y; if (y > b.y0 - .04 && y < b.y1 + .45 && Math.abs(b.c * dx - b.s * dz) < b.hx + .8 && Math.abs(b.s * dx + b.c * dz) < b.hz + .8) any = ok[i] = 1; } if (!any) return;
      // what shares a corner belongs together
      var ids = new Map(), up = [], tri = [], by = new Map(); function root(j) { while (up[j] !== j) j = up[j] = up[up[j]]; return j; } function corner(v) { var p = v * A.st + A.of, key = a[p] + a[p + 1] * 65536 + a[p + 2] * 4294967296, j = ids.get(key); if (j == null) { ids.set(key, j = up.length); up.push(j); } return root(j); }
      for (i = 0; i < ix.length; i += 3) if (ok[ix[i]] && ok[ix[i + 1]] && ok[ix[i + 2]]) { up[corner(ix[i + 1])] = corner(ix[i]); up[corner(ix[i + 2])] = corner(ix[i]); tri.push(i); }
      tri.forEach(function (i) { var r = corner(ix[i]), l = by.get(r); if (!l) by.set(r, l = []); l.push(i); });
      by.forEach(function (l) { var x0 = 65535, x1 = 0, z0 = 65535, z1 = 0, y0 = 65535, y1 = 0; l.forEach(function (i) { for (var j = 0; j < 3; j++) { var p = ix[i + j] * A.st + A.of; x0 = Math.min(x0, a[p]); x1 = Math.max(x1, a[p]); z0 = Math.min(z0, a[p + 2]); z1 = Math.max(z1, a[p + 2]); y0 = Math.min(y0, a[p + 1]); y1 = Math.max(y1, a[p + 1]); } }); var dx = (x0 + x1) / 2 * k + q.x - b.x, dz = (z0 + z1) / 2 * k + q.z - b.z, e = b.y1 - b.y0 > 1.15 && (y0 + y1) / 2 * k + q.y > b.y0 + .65 * (b.y1 - b.y0) ? .25 : .05; /* (the upper one of two may stand askew) */ if (Math.abs(b.c * dx - b.s * dz) < b.hx + e && Math.abs(b.s * dx + b.c * dz) < b.hz + e) b.bits.push({ q: q, tri: l }); });
    }
    // one board, as a mesh of its own that turns about its middle
    function plank(t, wide) {
      var q = t.q, src = q.m.geometry, ix = src.index.array, map = new Map(), I = [], g = new T.BufferGeometry(), n = 0, c = new T.Group(), m; t.tri.forEach(function (i) { for (var j = 0; j < 3; j++) { var v = ix[i + j], w = map.get(v); if (w == null) map.set(v, w = n++); I.push(w); } });
      for (var name in src.attributes) { var A = src.attributes[name], R = raw(A), k = A.itemSize, w4 = k === 3 ? 4 : k, out = new R.a.constructor(n * w4); map.forEach(function (w, v) { for (var j = 0; j < k; j++) out[w * w4 + j] = R.a[v * R.st + R.of + j]; if (name === '_tint') out[w * w4 + 3] = Math.max(205, out[w * w4 + 3]); });   // (its inner side never saw any light)
        g.setAttribute(name, new T.BufferAttribute(out, w4, A.normalized)); }
      g.setIndex(I); g.computeBoundingBox(); g.computeBoundingSphere(); g.boundingBox.getCenter(c.position); g.boundingBox.getSize(P2); t.s = P2.clone().multiplyScalar(q.k); m = new T.Mesh(g, q.m.material); m.scale.set(q.k, q.k * wide, q.k); m.position.copy(c.position).multiply(m.scale).negate(); c.position.multiplyScalar(q.k).add(P2.set(q.x, q.y, q.z)); c.add(m); c.userData.g = g;
      // its broadest side is the one it will come to lie on
      var pa = g.attributes.position, A0 = vec(0, 0, 0), B0 = vec(0, 0, 0), C0 = vec(0, 0, 0), flat = vec(0, 1, 0), big = 0, r = 0, len = 0; function pt(i, o) { return o.fromBufferAttribute(pa, I[i]).multiply(m.scale).add(m.position); }
      for (var i = 0; i < I.length; i += 3) { pt(i, A0); pt(i + 1, B0).sub(A0); pt(i + 2, C0).sub(A0); B0.cross(C0); var ar = B0.length(); if (ar > big * 1.02) { big = ar; flat.copy(B0).divideScalar(ar); } } for (i = 0; i < I.length; i++) { pt(i, A0); r = Math.max(r, Math.abs(A0.dot(flat))); len = Math.max(len, A0.length()); } c.userData.lie = { flat: flat, r: M.clamp(r, .015, .4), len: len }; return c;
    }
    function burst(b, from, kind) {
      b.off = true; var x = b.x, y = (b.y0 + b.y1) / 2, z = b.z, d = vec(x - from.x, 0, z - from.z), push = { charge: 13, ram: 9 }[kind] || 6, l = [], rails = [], knocks = 3; if (d.lengthSq() < .01) d.set(0, 0, 1); d.normalize();
      b.bits.forEach(function (t) { var c = plank(t, 1), s = [t.s.x, t.s.y, t.s.z].sort(function (p, q) { return p - q; }); if (t.tri.length < 13 && s[0] > .3) { c.userData.g.dispose(); for (var i = 0; i < 4; i++) l.push(null); return; } l.push(c); if (t.s.y > .07 && t.s.y < .15 && s[2] > .4) rails.push(t); });
      // (the box inside the frame is only a skin: its sides are made of the frame's rails, twice as wide)
      l = l.map(function (c) { return c || (rails.length ? plank(rails[Math.random() * rails.length | 0], 2.2) : null); }).filter(Boolean); if (l.length > 15) { for (var i = l.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, h = l[i]; l[i] = l[j]; l[j] = h; } l.splice(15).forEach(function (c) { c.userData.g.dispose(); }); }
      b.bits.forEach(function (t) { var I = t.q.m.geometry.index, a = I.array; t.tri.forEach(function (i) { a[i] = a[i + 1] = a[i + 2] = 0; }); I.needsUpdate = true; }); b.bits = null;
      // and the floor it kept dark
      L.lv.rock.forEach(function (m) { var s = m.geometry.boundingSphere, e = m.matrixWorld.elements; if (Math.hypot(s.center.x * e[0] + e[12] - x, s.center.z * e[0] + e[14] - z) > s.radius * e[0] + 2) return; var A = raw(m.geometry.attributes.position), t = m.geometry.attributes._tint, k = e[0] / 65535, hit = false; for (var i = 0; i < t.count; i++) { var o = i * A.st + A.of, dx = A.a[o] * k + e[12] - x, dy = A.a[o + 1] * k + e[13] - b.y0, dz = A.a[o + 2] * k + e[14] - z; if (Math.abs(dy) < .4 && Math.abs(b.c * dx - b.s * dz) < b.hx + .5 && Math.abs(b.s * dx + b.c * dz) < b.hz + .5 && t.getW(i) < .86) { t.setW(i, .86); hit = true; } } if (hit) t.needsUpdate = true; });
      l.forEach(function (c) { var o = c.position, v = vec((o.x - x) * M.rnd(2, 6) + d.x * push * M.rnd(.45, 1) + M.rnd(-1.4, 1.4), M.rnd(1.5, 5.5) + (o.y - y) * 3, (o.z - z) * M.rnd(2, 6) + d.z * push * M.rnd(.45, 1) + M.rnd(-1.4, 1.4)); SR.R.scene.add(c); SR.Foes.toss(c, v, M.rnd(7, 11), { r: c.userData.lie.r, flat: c.userData.lie.flat, len: c.userData.lie.len, ws: M.rnd(4, 13), land: function (q, im) { if (knocks-- > 0) at('stepWood', c.position, { rate: M.rnd(.7, 1), vol: Math.min(.8, im * .08) }); }, end: function () { c.userData.g.dispose(); } }); });
      SR.Foes.wake(x, z, b.r + .9); P0.set(x, y, z); at('crate', P0); F.chips(x, y, z, d.x, .6, d.z, 30, [.42, .29, .16], { speed: 6 + push * .4, size: 1.5 }); F.puff(x, y, z, 7, { s0: .4, s1: 2, speed: 3, area: .6, col: [.46, .40, .31] }); Cam.quake(P0, 1.6); if (SR.haptic && push > 6) SR.haptic('hit');
    }
    function shudder(g, k) { var t0 = g.userData.y0 == null ? (g.userData.y0 = g.rotation.y) : g.userData.y0; tween(.4, function (u) { g.rotation.x = Math.sin(u * 26) * .03 * k * (1 - u); g.rotation.y = t0 + Math.sin(u * 31) * .02 * k * (1 - u); }); }
    // a bottle of gas somebody left lying about. Anything at all sets it off
    var bg = null; function bottle(x, z) {
      var src = L.dyn.bottleA; if (!src) return; var o = src.children[0], m = new T.Mesh(o.geometry, o.material), p = vec(x, W.ground(x, z, 9, 0).y, z), g = new T.Group(); m.scale.copy(o.scale); m.position.copy(o.position); g.add(m); g.position.copy(p); g.rotation.y = Math.random() * 6; SR.R.scene.add(g); var b = { p: p, g: g, fuse: 0, lit: false, gone: false, box: W.addBox({ x: x, z: z, y0: p.y, y1: p.y + 1.4, hx: .16, hz: .16, mat: 'metal', see: true }) }; bottles.push(b);
      function light() { if (b.lit) return; b.lit = true; b.box.nocol = true; b.fuse = .55; at('vent', p); } b.box.hit = function (d, kind) { if (kind !== 'spit') light(); }; b.box.smash = function () { light(); }; b.light = light; return b;
    }
    function stepBottles(dt) {
      for (var i = bottles.length - 1; i >= 0; i--) { var b = bottles[i]; if (!b.lit) continue; b.fuse -= dt; P0.copy(b.p).setY(b.p.y + 1.36); F.steam(P0.x, P0.y, P0.z, P1.set(M.rnd(-1, 1), 7, M.rnd(-1, 1)), .5, 1); F.glow(P0.x, P0.y, P0.z, .5, [5, 2.4, .7], .05); b.g.rotation.z = Math.sin(b.fuse * 60) * .05; if (b.fuse > 0) continue;
        bottles.splice(i, 1); b.box.off = true; b.g.removeFromParent(); P0.copy(b.p).setY(b.p.y + .8); F.boom(P0, 5); F.light(P0, 60, .35, [1, .6, .3], 34); at('boom', P0); Cam.quake(P0, 8); C.blast(P0, 5.2, 95, { kind: 'blast', force: 16 }); if (P.cpos.distanceTo(P0) < 3) P.hurt(14, { kind: 'blast', from: P0.clone(), dir: P1.subVectors(P.cpos, P0).normalize().clone(), at: P.cpos.clone(), force: 5 }); bottles.forEach(function (q) { if (q.p.distanceTo(b.p) < 5) SR.after(.18, q.light); }); }
    }

    // ---------------------------------------------------------------- who is about
    function man(kind, x, z, o) { var m = SR.Foes.man(kind, x, o && o.y != null ? o.y : null, z, Object.assign({ yaw: Math.atan2(P.pos.x - x, P.pos.z - z), lampLen: 10 }, o)); men.push(m); if (o && o.top) m.rope(o.top, o.wait); return m; }
    // some men, and how they are doing. asleep: they are standing about somewhere down the tunnel until s.wake(), or until somebody comes
    // near or shoots at them: made well before the player can see that far, so nobody turns up out of thin air
    function squad(l, asleep) {
      var s = { all: l.map(function (e) { return man(e[0], e[1], e[2], Object.assign({}, e[3], asleep ? { hush: true } : null)); }), up: !asleep };
      s.hit = function () { return s.all.some(function (m) { return !m.alive || m.hp < m.hpMax || m.pos.distanceTo(P.pos) < 12; }); }; s.wake = function () { if (s.up) return; s.up = true; s.all.forEach(function (m) { m.o.hush = false; m.wait = Math.random() * .8; }); };
      if (asleep) SR.run(function* () { yield function () { return s.up || s.hit(); }; s.wake(); });
      s.left = function () { var n = 0; s.all.forEach(function (m) { if (m.alive) n++; }); return n; }; 
      // until only n are standing. The last one or two that nobody finds are marked after a while: one man with a carbine at the dark end is not worth a search
      s.to = function (n) { var k0 = -1, t = 0, on = false; return function () { var k = s.left(); if (k !== k0) { k0 = k; t = G.time; } if (k <= n) { if (on) Lv.coast.unmark(); return true; } on = on || k - n < 3 && G.time - t > 6; if (on) Lv.coast.marks(s.all); return false; }; }; return s; }
    // where a rope comes down: in from the wall by sp n, nothing in its way from the roof to the floor, the floor open to the rest of
    // the stope (this fight waits for every man, so nobody may land where he cannot get out), and never two on one line
    function land(n, used) {
      var s = L.spots['sp' + n], N = W.nav, mx = 10 - s[0], mz = 59 - s[2], d = Math.hypot(mx, mz), best = null; mx /= d; mz /= d;
      for (var i = 0; i < 40; i++) {
        var k = M.rnd(2.5, 6), a = M.rnd(-3.2, 3.2), q = W.navSnap(s[0] + mx * k - mz * a, s[2] + mz * k + mx * a, 3); if (q < 0) continue;
        var x = N.x0 + (q % N.nx + .5) * N.cell, z = N.z0 + ((q / N.nx | 0) + .5) * N.cell, y = N.h[q], top = W.ceiling(x, z), clear = top - y > 7 && Math.hypot(P.pos.x - x, P.pos.z - z) > 2.5;
        if (!clear || !W.path(x, z, 10, 57, 6000)) continue; best = best || [x, y, z, top]; if (used.some(function (u) { return Math.hypot(u[0] - x, u[2] - z) < 1.7; })) continue;
        for (var j = 0; j < 5 && clear; j++) if (W.ray(x + [0, .5, -.5, 0, 0][j], top - .4, z + [0, 0, 0, .5, -.5][j], 0, -1, 0, top - y - .9)) clear = false; if (clear) { best = [x, y, z, top]; break; }
      }
      best = best || [10, W.ground(10, 52, 5, 0).y, 52, W.ceiling(10, 52)]; used.push(best); return best;
    }
    L.land = land;   // (tests/ropes.js asks it a thousand times over)
    // in on ropes, a few at a time
    function wave(l) { var used = []; return squad(l.map(function (e, i) { var q = land(e[1], used); return [e[0], q[0], q[2], Object.assign({ top: q[3], y: q[1], wait: i * .32 + Math.random() * .25 }, e[2])]; })); }
    function near(x, z, r) { return function () { return Math.hypot(P.pos.x - x, P.pos.z - z) < r; }; }
    function goal(t, p, o) { SR.Hud.goal(t); if (p) SR.Hud.mark('goal', p, o); else SR.Hud.unmark('goal'); }
    // the three from the cells keep up, a little way behind, and stop when it stops
    function follow(m, i) { m.idle = null; m.script = function (q, dt) { var d = q.pos.distanceTo(P.pos); q.ft = (q.ft || 0) - dt; if (d > 5.5 + i * 1.3 && q.ft <= 0) { q.ft = .7; q.go(P.pos.x, P.pos.z, d > 12 ? 4.4 : 3.2, 4.2 + i * 1.3); } if (d < 4 + i) q.stop(); if (!q.path) q.turnTo(P.pos.x, P.pos.z); return true; }; }
    function crew(where) { den = SR.Foes.friend('denzil', where[0][0], null, where[0][1], { yaw: where[0][2], say: 'den' }); jago = SR.Foes.friend('jago', where[1][0], null, where[1][1], { yaw: where[1][2], say: 'jago' }); tam = SR.Foes.friend('tamsin', where[2][0], null, where[2][1], { yaw: where[2][2], say: 'tam' }); return [den, jago, tam]; }
    function lamps(k, sec) { var a = lampK; lampK = k; if (sec) tween(sec, function (u) { R1(M.lerp(a, k, u) * (u < 1 && Math.random() < .12 ? .6 : 1)); }); else R1(k); }

    function begin() {
      P = G.player = SR.Kettle({}); var cp = L.opts.cp || 0, S = [[-7.4, 3.0, HPI], [6.6, 1.2, 2], [26.4, -22.4, HPI], [10, 27, 0], [10, 40.6, 0], [10, 46, 0], [8, 50, 0]][cp] || [-7.4, 3, HPI]; P.place(S[0], null, S[1], S[2]); Cam.snap(S[2], -.06); P.actor.root.visible = true; SR.R.casts(P.actor.root, false); P.steam = .7; P.can.charge = cp > 0; P.can.rivet = P.can.hook = cp > 1; P.can.boil = cp > 2; W.buildCover(); crates();
      var sl = SR.R.lampShadow(new T.SpotLight(SR.col(0xffdfb4), 0, 30, .46, .85, .62)); L.root.add(sl); L.root.add(sl.target); L.sl = sl; if (!SR.R.q.small) P.lamp = F.spot = sl;
      L.on('playerDown', function () { SR.hush(); SR.Menu.fail('The Kettle has gone cold', 2.4); }); L.on('ko', function (m) { if (m.D) kos++; }); L.dyn.boards.visible = L.dyn.boardsN.visible = L.dyn.boardsE.visible = true; ['plateA', 'winchA', 'helmetA'].forEach(function (n) { L.dyn[n].visible = false; });
      if (cp >= 1) gone('gate', 'gate'); if (cp >= 2) gone('cell', 'cell'); if (cp >= 4) gone('irondoor', 'iron'); [[11.7, 13.2], [8.4, -9.5], [11.8, -16.8], [18.2, -23.8], [8.5, 24], [11.6, 29.6], [2.2, 52.6], [18.8, 55.2], [-2.6, 60.2], [22.6, 59.4], [5.6, 71.6], [16.4, 69.2]].forEach(function (b) { bottle(b[0], b[1]); }); L.dyn.bottleA.visible = false; tide = water(); mouth(); gap = SR.breach(GAP, GDIR); L.root.add(gap.group); if (cp >= 5) L.dyn.cage.visible = false; if (cp >= 6) wreck();
      if (SR.Audio) { SR.Audio.through('mor', cp >= 4 ? 'room' : 'pipe'); } SR.run(story(cp), 'story');
      var sh = L.spots.shaftTop; L.day = F.cone({ pos: vec(sh[0], 46, sh[2]), dir: vec(0, -1, 0), len: 50, spread: .046, col: [.5, .72, 1], k: .10 });
    }
    function gone(d, s) { L.dyn[d].visible = false; L.solid[s].off = true; }

    var GAP = vec(24.25, 3.9, 46.5), GDIR = vec(-.778, 0, .628), REST = vec(20.4, 1.85, 57.6), QREST = new T.Quaternion().setFromEuler(new T.Euler(.05, 2.0, 1.49, 'YXZ'));

    // ================================================================ the chapter
    function story(cp) { return function* () {
      SR.Hud.show(true); if (SR.Audio) SR.Audio.music('kettle', 2); lamps(cp < 1 ? .5 : .8);
      if (cp < 1) yield* wakes(); if (cp < 2) yield* haulage(cp); if (cp < 3) yield* cells(cp); if (cp < 4) yield* iron(cp); if (cp < 5) yield* lift(); if (cp < 6) yield* hermit(); yield* up();
    }; }

    // ---- "There's something here."
    function* wakes() {
      var s = P.suit, a, b, c, d, fl = { k: 0 }; P.noLamp = true; P.pose = 'stand'; P.steam = .1; lamps(.10); L.solid.gate.off = false;
      a = man('lampman', .1, 1.1, { hush: true, yaw: -HPI, lampLen: 8 }); b = man('hand', -1.2, 3.9, { hush: true, yaw: -HPI }); c = man('hand', -.4, 5.4, { hush: true, yaw: -HPI - .3 }); d = man('lampman', -.2, 2.9, { hush: true, yaw: -HPI, lampLen: 8 }); var four = [a, b, c, d], e = man('hand', .75, 2.0, { hush: true, yaw: -HPI, hatch: true }), late = [[-8.35, -5.6], [-8.75, -7.1], [-8.95, -8.8]].map(function (q) { return man('hand', q[0], q[1], { hush: true, yaw: 0 }); }), all = four.concat(e, late);
      SR.fade(1, .01); yield* scene(function* () {
        yield .3; SR.fade(0, 1.2); drift(vec(1.35, 1.95, 3.5), vec(.75, 1.8, 3.3), vec(-7, 1.3, 2.7), vec(-7, 1.4, 2.8), 6, 44); a.go(-2.3, 1.5, 1.0, .2); d.go(-2.6, 3.1, 1.0, .2); yield .9; b.go(-3.2, 4.4, 1.0, .2); yield say('c2_01'); yield .4; shot(vec(-5.5, 1.62, .9), vec(-7.45, 1.56, 3.0), 36); yield .7; yield say('c2_02');
        // fire, needle, lamp
        shot(vec(-6.05, 1.18, 3.55), vec(-7.3, 1.28, 2.95), 32); s.want.door = .8; at('forge', P.cpos); tween(1.1, function (k) { P.steam = .1 + .75 * k; fl.k = k; }); yield 1.0; shot(vec(-5.5, 1.75, 2.1), vec(-7.3, 1.86, 3.0), 30); yield .35; P.noLamp = false; snd('lampOn'); snd('whistle', { rate: 1.05 }); Cam.shake(.3); L.cord.kick(1.5, .7); F.glow(P.cpos.x + .4, P.cpos.y + .8, P.cpos.z, 1.6, [6, 4, 2], .2); yield .9;
        four.forEach(function (m) { m.a.flinch(1, 0, .6); m.go(m.pos.x + 1.6, m.pos.z, 2.4, .2); }); shot(vec(-1.4, .55, 4.6), vec(-7.0, 1.5, 2.9), 46); P.pose = null; P.auto = { x: 0, y: 0, to: vec(-5.0, 0, 2.0) }; yield 1.15; P.auto = null; yield say('c2_03'); lamps(1, .8); L.cord.k = 1;
      }); fl.k = 1; P.auto = null; P.pose = null; P.noLamp = false; P.steam = Math.max(P.steam, .8); s.want.door = 0; SR.fade(0, .3); P.place(P.pos.x, null, P.pos.z, HPI); Cam.snap(HPI, -.06); lampK = 1; R1(1); L.cord.k = 1; L.cord.kick(-1.3, .8);
      // they come in three lots, so that there is something to try each blow on: some who run straight at it, one who comes on behind a ship's door, and then three at once, through the boards behind it
      var lots = [[a, b, c], [e, d], late], shut = null, t0, was = -1, i; function tell() { var n = all.filter(function (m) { return !m.alive; }).length; if (n !== was) { was = n; SR.Hud.goal('Out of the way', { n: n, of: all.length }); } return n; } function wake(m) { if (!m.o.hush) return; m.o.hush = false; m.armed = 1; m.wait = M.rnd(.1, .7); }
      for (i = 0; i < 3; i++) {
        if (i === 2) { yield .5; shut = breakIn('boards', 7); P.steam = Math.max(P.steam, .5); } lots[i].forEach(wake); t0 = 0; tell(); if (i === 0) SR.Hud.tip('Hold {fire} to ram. Three in a row, and the third one throws them', 9, SR.In.tried('fire'), true); if (i === 1) SR.Hud.tip('That one is behind a hatch. Three in a row, {fire}, and the third takes it off him', 9, function () { return !e.hatch; }, true); if (i === 2) SR.Hud.tip('{melee}: both fists on the floor. It takes steam, and every blow that lands puts some back', 10, SR.In.tried('melee'), true);
        yield function (dt) { t0 += dt; all.forEach(function (m) { if (!m.alive || m.rag || !m.o.hush || late.indexOf(m) >= 0) return; m.turnTo(P.pos.x, P.pos.z); if (m.hp < m.hpMax || m.pos.distanceTo(P.pos) < 2.4) wake(m); }); if (tell() >= all.length) return true; if (i === 2) return false; var up = lots[i].filter(function (m) { return m.alive; }).length; return !up && t0 > 1 || t0 > 2.4 && (i ? !e.hatch : up < 2) || t0 > [7, 15][i]; };
      } if (shut) shut();
      if (SR.Audio) SR.Audio.through('mor', 'pipe'); say('c2_04'); say('c2_05'); yield .3; [[10.6, 8.4, 5.0, 1.2], [9.4, 9.6, 5.6, 2.8]].forEach(function (q) { man('hand', q[0], q[1], { hush: true, yaw: Math.PI }).go(q[2], q[3], 4.4, .3); });   // two come running round the corner to see
      yield .3;
      var g = L.dyn.gate, q = sturdy(L.solid.gate, 2, { dent: function (k) { shudder(g, 1.6); L.cord.kick(1.2, .4); g.position.x = 1.75 + .16 * k; g.rotation.z = -.05 * k; }, go: function (d) { L.cord.kick(3, 1); fly('gate', P1.copy(d).multiplyScalar(17).setY(4.5), { ws: 2.6 }); men.forEach(function (m) { m.o.hush = false; }); } });
      goal('Go through the gate', vec(1.75, 1.4, 2)); P.give('charge'); SR.Hud.tip('Hold {sprint} and go forward to charge. The gate will not mind', 9); yield q; SR.Hud.tip(null); SR.Hud.unmark('goal'); SR.Hud.card('Chapter 2', 'Boiling Point', 3.6); SR.Menu.checkpoint(1); SR.after(5, function () { SR.Menu.told(1); });   // (chapter 1 runs straight into this one: the name comes when the Kettle walks out)
    }

    // ---- the haulage way: rivets, then the hook
    function* haulage(cp) {
      if (cp === 1) { P.steam = .8; } lamps(.8, 1.6); var a = squad([['lampman', 10.9, 15.5], ['hand', 9.2, 12.5], ['lampman', 9.0, -11.5], ['hand', 10.6, -8]]); say('c2_06'); yield .1; var b = squad([['lampman', 10.8, -24.6], ['hand', 9, -22.5, { hatch: true }], ['stoker', 10, -26], ['hand', 13.5, -22.6]], true); yield .1; var c = squad([['lampman', 25.0, -21.2], ['hand', 24.2, -23.4], ['hand', 23.4, -22.4]], true); yield .1; if (!den) crew([[32.2, -23.8, -HPI], [33.4, -21.2, -HPI], [31.4, -20.2, -HPI]]); say('c2_07'); goal('Find the cells', spot(L, 'cell', 1.4)); yield near(6, 2, 2.6); P.give('rivet'); SR.Hud.tip('Hold {aim} for rivets. Good for anyone who keeps their distance', 8, SR.In.tried('aim'), true); yield a.to(2); say('c2_08', { soft: 1 }); yield a.to(1);
      b.wake(); yield function () { return P.pos.z < -4 || b.left() < 3; }; P.give('hook'); SR.Hud.tip('{sprat} throws the winch hook. It brings them to you, and a hatch without its man', 9, SR.In.tried('sprat'), true); yield function () { return b.left() <= 1 || P.pos.z < -15 && P.pos.x > 13; };
      c.wake(); yield near(24.5, -22.5, 4.2); say('c2_10'); say('c2_11'); [den, jago, tam].forEach(function (m) { m.watch = P.pos; m.go(m.pos.x + 1.6, m.pos.z, 1.8, .2); }); goal('Break the bars', vec(27.77, 1.4, -22.5)); var g = L.dyn.cell;
      yield sturdy(L.solid.cell, 1, { go: function (d) { at('cellBurst', g.position); fly('cell', P1.copy(d).multiplyScalar(9).setY(3), { ws: 2.4, each: null }); } }); SR.Hud.unmark('goal'); yield .8; say('c2_12'); yield say('c2_13'); [den, jago, tam].forEach(function (m, i) { m.watch = null; follow(m, i); }); SR.Menu.checkpoint(2);
    }

    // ---- back up the haulage way, and they come from both ends at once
    function* cells(cp) {
      if (cp === 2) { crew([[29.6, -23.4, -HPI], [30.6, -21.6, -HPI], [29.0, -21.2, -HPI]]); [den, jago, tam].forEach(follow); } say('c2_14'); goal('Take them to the iron door', vec(10, 1.7, 36.6));
      var a = squad([['hand', 9.2, 3.2, { hatch: true }], ['hand', 10.8, 5.0], ['hand', 7.6, 2.0], ['hand', 9.6, 7.5], ['stoker', 10.4, 10.5], ['lampman', 9.6, 13.5]], true); yield function () { return P.pos.z > -13.5 && P.pos.x < 13 || a.up; }; a.wake(); P.steam = Math.max(P.steam, .55); SR.after(1.2, function () { P.give('boil'); SR.Hud.tip('{beam} opens every valve at once. It clears the room, and it mends you', 9, SR.In.tried('beam'), true); }); yield a.to(1); yield near(10, 30, 7); SR.Menu.checkpoint(3);
    }

    // ---- "It's a foot thick." "So am I."
    function* iron(cp) {
      if (cp === 3) { crew([[9.2, 23.4, 0], [10.8, 22.6, 0], [10, 21, 0]]); [den, jago, tam].forEach(follow); } goal('Open the iron door', vec(10, 1.7, 36.6)); var g = L.dyn.irondoor;
      var q = sturdy(L.solid.iron, 4, { dent: function (k, d) { shudder(g, 1); tween(.12, function (u) { g.position.z = 37 + .14 * k * u; g.rotation.x = .05 * k * u; }); for (var i = 0; i < 4; i++) F.puff(10 + M.rnd(-1.6, 1.6), 3.2, 36.8, 2, { s0: .3, s1: 1.6, speed: 1, col: [.42, .39, .35] }); }, go: function (d) { fly('irondoor', P1.copy(d).multiplyScalar(15).setY(3.4), { ws: 1.6, r: .2 }); F.light(P1.set(10, 2, 38), 12, .35, [1, .8, .6], 16); } });
      // (it takes blows from the start: whoever runs straight at it need not wait for the talk)
      SR.run(function* () { yield near(10, 34, 6); if (!q.done) yield say('c2_15'); if (!q.done) yield say('c2_16'); if (!q.done) SR.Hud.tip('A charge does the most. Take a run at it', 9); }, 'door'); yield q; SR.Hud.tip(null); SR.Hud.unmark('goal'); SR.Hud.goal(null); yield 1.1; SR.Menu.checkpoint(4);
    }

    // ---- the great stope, and the lift
    function board(m, x, z) { m.watch = null; m.script = function (q) { if (q.aboard) { q.turnTo(P.pos.x, P.pos.z); return true; } if (!q.path) q.go(x, z, 3.0, .3); if (Math.hypot(q.pos.x - x, q.pos.z - z) < .7) { q.stop(); q.aboard = true; riders.push(q); } return true; }; }
    function* lift() {
      if (!den || den.gone) crew([[8.6, 36.2, 0], [11.2, 36.6, 0], [10, 35, 0]]); if (SR.Audio) SR.Audio.through('mor', 'room'); mor = SR.Foes.friend('morwenna', 11.2, null, 59.6, { yaw: Math.PI, say: 'mor' }); mor.watch = P.pos; cage = { y: 0, v: 0, k: 0 }; lamps(.85, 1);
      var w = null; function first() { return wave([['hand', 0], ['hand', 0], ['lampman', 0], ['hand', 1], ['hand', 1], ['lampman', 1]]); }
      yield* scene(function* () {
        P.place(10, null, 41.5, 0); [den, jago, tam].forEach(function (m, i) { m.script = null; m.pos.set(8.4 + i * 1.6, W.ground(8.4 + i * 1.6, 38.4, 5, 0).y, 38.4 + (i & 1) * .8); m.stop(); m.go(8.2 + i * 1.8, 54.6 + (i & 1), 2.4, .3); }); P.auto = { x: 0, y: 0, to: vec(10, 0, 55.6) }; drift(vec(4.5, 1.0, 45.5), vec(4.0, 1.4, 48.5), vec(10, 4.5, 60), vec(10, 13, 63), 4.8, 60); yield 3.6; shot(vec(12.6, 1.55, 55.2), X.head(mor, -.05), 34); yield 1.0; P.auto = null; P.place(10, null, 55.8, 0); yield say('c2_20'); shot(vec(10.9, 1.5, 58.2), function () { return P0.copy(P.cpos).setY(P.pos.y + 1.72); }, 36); snd('vent', { vol: .4 }); yield .8; mor.a.face.mood = 'smile'; mor.a.face.k = .4; face(mor, { to: P, side: -.5, d: 1.7, fov: 32, h: .05 }); yield .15; say('c2_22'); yield 1.5; board(den, 9.4, 62.9); board(jago, 10.7, 62.8); board(tam, 9.4, 64.3); drift(vec(5.2, 1.7, 57.4), vec(5.8, 1.9, 58.0), vec(10, 1.5, 60), vec(10.4, 1.4, 62), 4, 50); mor.a.face.mood = null; if (SR.talking) yield function () { return !SR.talking; }; yield .5; shot(vec(9.3, 1.7, 57.6), X.head(mor, -.04), 32); yield say('c2_23'); shot(vec(10.9, 1.5, 58.2), function () { return P0.copy(P.cpos).setY(P.pos.y + 1.72); }, 34); yield say('c2_24'); board(mor, 10.6, 64.2);
        P.place(10, null, 55.4, Math.PI); w = first(); drift(vec(7.8, 1.15, 55.4), vec(7.2, .85, 54.6), vec(.4, 13, 48.4), vec(.4, 3.0, 48.8), 2.6, 58); yield 2.6;
      }, 'lift'); P.auto = null; [[den, 9.4, 62.9], [jago, 10.7, 62.8], [tam, 9.4, 64.3], [mor, 10.6, 64.2]].forEach(function (q) { board(q[0], q[1], q[2]); }); P.place(10, null, 55.4, Math.PI); Cam.snap(Math.PI, -.05); if (SR.Audio) SR.Audio.heat(1);
      goal('Hold the lift', vec(10, 3.4, 63.5)); at('liftClank', vec(10, 2, 63.5)); w = w || first(); yield 1.5; if (P.steam < .5) P.steam = .5; yield w.to(1);
      SR.Hud.goal('Hold the lift', { n: 1, of: 3 }); w = wave([['stoker', 2], ['hand', 2, { hatch: true }], ['lampman', 3], ['hand', 3], ['hand', 2], ['lampman', 3], ['hand', 0], ['hand', 3]]); yield 5; cage.v = .55; at('liftGo', vec(10, 2, 63.5)); if (SR.Audio) cage.loop = SR.Audio.loopAt('liftLoop', cage.p = vec(10, 2, 63.5), .8); riders.forEach(function (m) { m.watch = P.pos; }); yield w.to(1);
      SR.Hud.goal('Hold the lift', { n: 2, of: 3 }); w = wave([['stoker', 4], ['hand', 5, { hatch: true }], ['lampman', 0], ['hand', 4, { hatch: true }], ['stoker', 1], ['foreman', 5], ['hand', 5], ['lampman', 2], ['hand', 0], ['hand', 1]]); cage.v = .9; yield w.to(0); SR.Hud.unmark('goal'); SR.Hud.goal(null); men.forEach(function (m) { if (m.alive) m.hurt(999, { kind: 'slam', dir: vec(0, 1, 0), from: m.pos, at: m.c }); }); SR.Menu.checkpoint(5); yield 1.2;
    }

    // ---- the Hermit
    function* hermit() {
      SR.Mat.warm('coast');
      var s = L.spots.hermit, f; h = SR.Hermit(s[0] + 3.4, s[2] - 2.4, { yaw: Math.PI + .5, hush: true, onDie: function () { L.dead = true; } }); lamps(.85); men.forEach(function (m) { if (!m.alive && m.goneT > 6) m.goneT = 6; });
      var key = F.hold({ pos: vec(6.4, 2.5, 70.5), k: 2.4, col: [1, .62, .34], r: 5 });   // (made out here: a scene that is skipped would leave it burning)
      yield* scene(function* () {
        f = SR.Foes.friend('foreman', 4.6, null, 72.2, { yaw: 2.6, say: 'fore' }); f.watch = P.pos; P.place(9.0, null, 52.0, .1); drift(vec(6.05, 1.5, 70.0), vec(5.75, 1.54, 70.5), X.head(f, -.05)().clone(), X.head(f, -.05)().clone(), 2.6, 34); yield say('c2_30'); key.k = 0; f.watch = null; f.go(-6, 67, 4.4, .5); shot(vec(10.6, .75, 65.4), vec(16.2, 2.7, 68.6), 50); yield .45; h.eye = 1.6; snd('hermitDoor'); yield .5; h.hush = false; h.go('rise'); h.struck = true; at('hermitRoar', h.c); yield 1.1; drift(vec(6.6, 2.0, 49.6), vec(6.2, 2.4, 49.2), vec(14, 3, 66), vec(14, 3.2, 64), 3, 52); say('c2_31'); yield 1.9; h.hush = false; h.go('sleep'); h.go('stalk');
      }); F.drop(key); away(f); h.hush = false; h.go('stalk'); h.cool = 1.4; h.stepTo(true); P.place(9.0, null, 52.0, .3); Cam.snap(.3, .02); P.hp = P.hpMax; P.steam = Math.max(.6, P.steam); SR.Hud.boss(h, 'The Hermit'); if (SR.Audio) SR.Audio.heat(1); say('c2_33'); goal('Break its legs'); legs(true);
      var told = 0, rocks = 0; L.on('hermitDown', function () { SR.Hud.tip(null); legs(false); SR.Hud.goal('Hit the fire behind it'); SR.Hud.mark('goal', h.aim, { kind: 'foe' }); if (!told++) say('c2_34'); }); L.on('hermitUp', function () { if (!h.alive) return; SR.Hud.unmark('goal'); SR.Hud.goal(h.live.length ? 'Break its legs' : 'Wait for the doors'); legs(true); }); L.on('hermitRock', function () { if (rocks++ < 2) SR.Hud.tip('Ram it back: {fire}', 3); }); var rolls = 0, trips = 0; L.on('hermitRoll', function () { if (trips || !P.can.hook || rolls > 3) return; SR.Hud.tip('It is about to charge. Hook a leg: {sprat}', 3.2, function () { return trips; }); if (!rolls++) SR.slow(.45, .9); }); L.on('hermitTrip', function () { trips++; SR.Hud.toast('Off its feet'); }); L.on('hermitLeg', function (q, n) { h.legs.forEach(function (l) { if (!l.alive) SR.Hud.unmark('leg' + l.n); }); if (n === 1 && !q.trip) SR.Hud.toast('One down. One more and it falls'); if (!h.live.length) SR.Hud.goal('Wait for the doors'); });
      var ph = 0; L.on('hermitPhase', function (q, n) { ph = n; if (n === 1) wave([['hand', 0], ['hand', 1], ['lampman', 1]]); if (n === 2) wave([['hand', 2], ['hand', 0], ['stoker', 1], ['lampman', 0]]); }); yield function () { return L.dead; }; SR.Hud.boss(null); SR.Hud.unmark('goal'); SR.Hud.goal(null); legs(false); men.forEach(function (m) { if (m.alive) { m.o.hush = true; m.stop(); m.go(P.pos.x > 10 ? -7 : 27, 50, 4.6, 1); } });
      yield 1.1; var c = h.c; take(); yield* scene(function* () {
        P.god = true; var dx = P.pos.x - c.x, dz = P.pos.z - c.z, d = Math.hypot(dx, dz) || 1; if (d < 8) P.place(M.clamp(c.x + dx / d * 9, -4, 24), null, M.clamp(c.z + dz / d * 9, 46, 70), Math.atan2(-dx, -dz)); shot(function () { return P0.copy(P.pos).add(P1.set(dx / d * 3.4 + dz / d * 1.6, 1.0, dz / d * 3.4 - dx / d * 1.6)); }, function () { return P2.copy(h.c).setY(h.c.y + .6); }, 50); for (var i = 0; i < 4; i++) { P1.set(M.rnd(-2, 2), M.rnd(0, 2.4), M.rnd(-2, 2)).add(c); F.boom(P1, 2, { noMark: true }); at('boomS', P1); Cam.shake(.25); yield .38; } var flown = h.burst(GAP); blow(dx / d, dz / d, 5); if (SR.Audio) { SR.Audio.heat(0); } yield .85;
        if (flown) flown.m.visible = false; tidy(); P.place(17.2, null, 47.4, Math.atan2(GAP.x - 17.2, GAP.z - 47.4)); drift(vec(13.2, 1.5, 50.2), vec(13.8, 1.45, 50.0), vec(22.4, 3.3, 48.0), vec(22.4, 3.0, 48.2), 5, 54); yield* through(); yield .55; say('c2_35'); yield 2.7;
      }); if (!sea) flood(true); lie(); P.place(13.4, null, 54.6, -.36); Cam.snap(-.36, -.02); SR.Menu.checkpoint(6); P.god = false;
    }

    // ---- What the Hermit lived in goes into the wall like a nail. For a second it holds. Then it comes back out, with the sea behind it.
    // GAP: the middle of the hole, on the face of the rock. GDIR: into the stope. box: the container, as a thing of its own. REST: where it ends up
    function blow(x, z, v) { P.S.jolt = .5; P.vel.set(x * v, 0, z * v); }
    function take() { box = h.piece('shell'); box.visible = false; L.root.add(box); }
    // While the view is on the wall the wreck goes where it is in nobody's way (it fell wherever it was hit last: on the way to the shaft, or
    // right between the hero and the eye), and nobody is left lying where the sea comes in
    function tidy() { if (!h.laid) { h.strip(); h.layAt(15.7, 67.3, 2.3); } men.forEach(function (m) { if (!m.alive) away(m); }); }
    function lie() { if (!box || box.lain) return; tidy(); box.lain = true; box.visible = true; box.position.copy(REST); box.quaternion.copy(QREST); W.addBox({ x: REST.x, z: REST.z, hx: 2.0, hz: 3.2, y0: 0, y1: 3.7, yaw: 2.0, mat: 'metal' }); }
    // (come back to after a failure, or from the menu: it all lies where it fell)
    function wreck() { h = SR.Hermit(15.7, 67.3, { yaw: 2.3, hush: true }); h.alive = false; h.go('dead'); h.liftTo = -.74; take(); lie(); }
    // water under all that weight, out of the cracks round it: straight as rods, more of them every tenth of a second
    var leak = 0, _rod = new Float32Array(21); function leaks() {
      for (var j = 0; j < 9; j++) {
        var s = leak - .08 - j * .12; if (s <= 0) continue; var b = j * 2.4 + .4, c = Math.cos(b), n = Math.sin(b), v = 9 + 5 * M.sat(s) + M.rnd(-.4, .4), w = (.05 + .13 * M.sat(s * 1.4)) * (j % 3 ? .7 : 1.2), T1 = Math.min(.5, s * 4), i;
        for (i = 0; i < 7; i++) { var q = i / 6 * T1; _rod[i * 3] = GAP.x - GDIR.z * c * (2.9 + 3 * q) + GDIR.x * v * q; _rod[i * 3 + 1] = GAP.y + n * (2.6 + 2.4 * q) + .8 * q - 4.9 * q * q; _rod[i * 3 + 2] = GAP.z + GDIR.x * c * (2.9 + 3 * q) + GDIR.z * v * q; }
        for (var e = 0; e < 3; e++) { for (i = 1; i < 7; i++) for (var x = 0; x < 3; x++) _rod[i * 3 + x] += M.rnd(-.02, .02) * i; F.strip(_rod, 7, function (k) { return w * (.35 + .16 * k); }, [.20, .225, .235], function (k) { return .95 - .13 * k; }, 0); } if (Math.random() < .5) gap.fleck(_rod[18], _rod[19], _rod[20], GDIR.x * v * .4, 1, GDIR.z * v * .4, .45); if (Math.random() < .2) gap.fleck(_rod[0], _rod[1], _rod[2], GDIR.x * 3, 1, GDIR.z * 3, .4);
      }
    }
    function* through() {
      var A = vec(15.8, 6.4, 56.4), B = GAP.clone().addScaledVector(GDIR, 1.45), qa = new T.Quaternion().setFromEuler(new T.Euler(1.3, .6, .9, 'YXZ')), qb = new T.Quaternion().setFromEuler(new T.Euler(.16, 2.25 + .13, .30, 'YXZ')), t = 0, i; box.visible = true; SR.glide(box, true); snd('whoosh', { rate: .55 });
      yield function (dt) { t = Math.min(1, t + dt / .4); box.position.lerpVectors(A, B, t); box.position.y += .7 * Math.sin(t * Math.PI); box.quaternion.slerpQuaternions(qa, qb, t); P0.copy(box.position); F.puff(P0.x, P0.y, P0.z, 2, { s0: .8, s1: 2.6, speed: 2, area: 1.2, col: [.10, .09, .09], a: .6 }); F.light(P0, 6, .06, [1, .5, .2], 12); return t >= 1; };
      at('ramWall', B, { rate: .55 }); at('doorBurst', B, { rate: .8 }); Cam.shake(.9); Cam.punch(-5); SR.hitstop(.08); lamps(.6, .5); F.chips(GAP.x, GAP.y, GAP.z, GDIR.x, .2, GDIR.z, 60, [.2, .17, .14], { speed: 12, size: 2.6 }); F.sparks(B.x, B.y, B.z, GDIR.x, .4, GDIR.z, 40, { speed: 13 }); for (i = 0; i < 14; i++) { var a = i / 14 * 6.283; P0.set(GAP.x - GDIR.z * Math.cos(a) * 2.2, GAP.y + Math.sin(a) * 2.2, GAP.z + GDIR.x * Math.cos(a) * 2.2); F.puff(P0.x, P0.y, P0.z, 1, { s0: .7, s1: 3, speed: 3, col: [.40, .35, .29], dir: GDIR }); }
      // it holds. Water in every crack, stones, and iron that groans
      t = 0; var next = .25, n = 0; yield function (dt) {
        t += dt; var k = M.sat(t / 1.25); box.position.set(B.x + M.rnd(-.05, .05) * k, B.y + M.rnd(-.05, .05) * k, B.z + M.rnd(-.05, .05) * k); if (t > next) { next = t + .22 - .1 * k; n++; at(n % 3 === 1 ? 'hermitScreech' : 'woodCreak', B, { rate: .45 + .1 * n, vol: .35 + .5 * k }); Cam.shake(.10 + .14 * k); F.chips(GAP.x + M.rnd(-1.6, 1.6), GAP.y + M.rnd(-1, 2.4), GAP.z + M.rnd(-1.6, 1.6), GDIR.x, .1, GDIR.z, 5, [.2, .17, .14], { speed: 4, size: 2 }); }
        leak = t; return t > 1.25;
      }; leak = 0;
      // and lets go
      flood(false); blow(GDIR.x, GDIR.z, 3.2); at('floodBurst', GAP); at('boom', GAP, { rate: .7 }); Cam.shake(1); Cam.punch(7); SR.hitstop(.07); lamps(.5, 1.2); F.chips(GAP.x, GAP.y, GAP.z, GDIR.x, .3, GDIR.z, 70, [.2, .17, .14], { speed: 15, size: 3 });
      for (i = 0; i < 7; i++) { var s = SR.boulder(), z = M.rnd(.16, .40); s.scale.setScalar(z); s.position.copy(GAP).addScaledVector(GDIR, .8); s.position.y += M.rnd(-1.2, 1.2); L.root.add(s); SR.Foes.toss(s, P1.set(-.45, 0, .89).multiplyScalar(M.rnd(6, 13)).add(P2.set(M.rnd(-3, 3), M.rnd(1, 5), M.rnd(-3, 3))), 90, { r: z * .75, ws: M.rnd(2, 6) }); }
      for (i = 0; i < 44; i++) gap.fleck(GAP.x + M.rnd(-.6, .6), GAP.y + M.rnd(-1.2, 1.2), GAP.z + M.rnd(-.6, .6), GDIR.x * M.rnd(4, 15) + M.rnd(-4, 4), M.rnd(-1, 6), GDIR.z * M.rnd(4, 15) + M.rnd(-4, 4), M.rnd(.8, 1.8)); W.near(20, 47.4, 4.5, []).forEach(function (b) { if (b.crate && !b.off) b.smash(null, 'blast', GAP); });
      // over and over, out of the picture and down on its side
      var u = 0, QA = box.quaternion.clone(), turn = new T.Quaternion(), ax = new V3(.62, .1, .78).normalize(), hit = false; SR.run(function* () { yield function (dt) {
        if (box.lain) return true; u = Math.min(1, u + dt / 1.05); box.position.lerpVectors(B, REST, u); box.position.y += 2.1 * Math.sin(Math.min(1, u * 1.25) * Math.PI) * (u < .8 ? 1 : 0); box.quaternion.copy(QA).slerp(QREST, M.smooth(u)).premultiply(turn.setFromAxisAngle(ax, (1 - M.smooth(u)) * u * 5)); if (u > .8 && !hit) { hit = true; at('gateBang', REST, { rate: .6 }); at('clank', REST, { rate: .5 }); Cam.quake(REST, 9); F.puff(REST.x, .3, REST.z, 14, { s0: .8, s1: 3, speed: 5, area: 2.4 }); } if (u >= 1) { lie(); return true; } };
      }, 'box');
    }
    // small marks on the legs that are left
    function legs(on) { if (!h) return; h.legs.forEach(function (l) { var id = 'leg' + l.n; if (on && l.alive) SR.Hud.mark(id, l.lo.c, { kind: 'foe', near: 26, lift: .8 }); else SR.Hud.unmark(id); }); }

    // ---- the sea is in: thick with silt, white where it comes down. It waits, unseen, from the start
    function water() {
      var w = SR.Pool({ pts: [[-14, 13], [34, 13], [34, 78], [-14, 78]], y: 1, n: 64, lamps: L.lv.data.lamps.filter(function (l) { return l.show && l.r > 12 && l.p[2] > 40; }), away: 10, loss: [2.4, 1.7, 1.8], own: [.042, .070, .066, 1.6], live: 1.8, from: new T.Vector4(0, 0, 0, 9), drops: 8 });
      w.mesh.position.y = -.3; w.mesh.visible = false; L.root.add(w.mesh); return w;
    }
    // ---- the way out, seen from below: a square frame of baulks over the shaft, the winding wheel black against the storm, and rain falling in
    var top = null; function mouth() {
      var l = [], q = new T.Quaternion(), m4 = new T.Matrix4(), e = new T.Euler(), box = function (w, h, d, x, y, z, rx, ry, rz) { l.push(new T.BoxGeometry(w, h, d).toNonIndexed().applyMatrix4(m4.compose(P0.set(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), P1.set(1, 1, 1)))); }, i, s, r = M.rng(9);
      for (s = -1; s < 2; s += 2) {
        for (i = 0; i < 9; i++) { box(1.18, .12, 3.1, -5.0 + i * 1.25, 50.3 + r() * .05, s * 4.4, 0, (r() - .5) * .03); box(3.1, .12, .62, s * 4.4, 50.3 + r() * .05, -2.6 + i * .65, 0, (r() - .5) * .03); }   // boards round the hole
        box(8.4, .44, .44, 0, 49.95, s * 2.95); box(.44, .44, 8.4, s * 2.95, 49.6, 0); box(.34, .40, 7.4, s * .62, 53.6, 0); box(7.0, .36, .36, 0, 53.2, s * 2.9);                                  // baulks; what carries the wheel
        for (i = -1; i < 2; i += 2) box(.32, 4.6, .32, s * 3.0, 52.2, i * 3.0, -i * .06, 0, s * .06);
      }
      for (i = 0; i < 20; i++) { var a = i / 20 * 6.2832; box(.13, .20, .60, 0, 54.4 + Math.sin(a) * 1.75, Math.cos(a) * 1.75, HPI - a); if (i % 4 === 0) box(.07, 3.4, .09, 0, 54.4, 0, a / 2); } box(.05, 9, .05, .0, 49.9, 1.75);
      var g = new T.BufferGeometry(); ['position', 'normal'].forEach(function (k) { var n = 0, o = 0; l.forEach(function (x) { n += x.attributes[k].array.length; }); var v = new Float32Array(n); l.forEach(function (x) { v.set(x.attributes[k].array, o); o += x.attributes[k].array.length; x.dispose(); }); g.setAttribute(k, new T.BufferAttribute(v, 3)); });
      top = new T.Group(); top.add(new T.Mesh(g, SR.Build.lit(new T.MeshStandardMaterial({ color: SR.col(0x2e241a), roughness: .95 })))); top.sky = { value: 0 };
      var sky = new T.Mesh(new T.CircleGeometry(24, 24).rotateX(HPI), new T.ShaderMaterial({ uniforms: Object.assign({ uT: F.time, uFl: top.sky }, SR.R.clU), vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vQ; uniform sampler2D tCl2; uniform float uT; uniform float uFl; void main(){ vec2 a = texture2D(tCl2, vQ * 0.021 + vec2(0.010, 0.004) * uT).rg, b = texture2D(tCl2, vQ.yx * 0.047 + vec2(0.013, -0.006) * uT + 0.3).rg; float th = a.y * 0.65 + b.y * 0.35, li = a.x * 0.6 + b.x * 0.4; vec3 c = mix(vec3(0.072, 0.128, 0.205), vec3(0.020, 0.036, 0.064), smoothstep(0.30, 0.75, th)) * (0.45 + 1.1 * li); c += vec3(0.55, 0.66, 0.95) * uFl * (0.25 + 0.9 * li); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); sky.position.y = 62; top.add(sky);
      top.position.set(10, 0, 63.5); top.visible = false; L.root.add(top);
    }
    // long: it has been coming in for a while
    function flood(long) {
      tide.mesh.visible = top.visible = true; sea = { m: tide.mesh, y: long ? .1 : -.3, to: 1.15, k: long ? 1 : 0, ring: 0 }; gap.open(long); if (SR.Audio) sea.loop = SR.Audio.loopAt('flood', gap.land.clone().setY(1.5), 1);
    }
    function* up() {
      if (!sea) { flood(true); sea.y = .3; lamps(.5); } if (SR.Audio) { SR.Audio.through('mor', 'horn'); SR.Audio.heat(.7); } say('c2_36'); say('c2_37'); goal('Get under the shaft', vec(10, 1.6, 63.5)); yield near(10, 63.5, 1.25); goal(null); P.frozen = true; P.god = true; for (var n in P.can) P.can[n] = false; P.can.hop = true;   /* (a phone has no button for what can't be done, and this is done with Hop) */ P.place(10, null, 63.5, P.yaw); say('c2_38'); SR.Hud.tip('Hold {jump} to fill the boiler', 20); var k = 0, tk = 0; P.steam = 0;
      yield function (dt) { var on = SR.In.down('jump') || SR.In.down('use') || SR.In.down('fire'); k = M.sat(k + (on ? dt / 3 : -dt * .25)); P.steam = k; Cam.shake(on ? .035 * k * 2 : 0); if (on && Math.random() < .5 + k) { P0.set(M.rnd(-1, 1), .3, M.rnd(-1, 1)).add(P.pos); F.steam(P0.x, P0.y, P0.z, P1.set(M.rnd(-2, 2), 3 + 5 * k, M.rnd(-2, 2)), 1, 1); } tk -= dt; if (on && tk <= 0) { tk = .5 - .3 * k; snd('jobTick', { rate: .7 + .7 * k }); } return k >= 1; };
      P.can.hop = false; SR.Hud.tip(null); snd('whistle', { rate: 1.2 }); snd('shaftGo'); Cam.shake(.9); SR.hitstop(.08); for (var i = 0; i < 40; i++) { var a = Math.random() * 6.28; F.steam(P.pos.x, P.pos.y + .3, P.pos.z, P1.set(Math.cos(a) * 12, M.rnd(0, 3), Math.sin(a) * 12), 1.7, 1); } F.boom(P.pos, 4, { noMark: true }); P.lampTo = vec(0, 1, 0); shaft = { t: 0, v: 5, y: P.pos.y, x: 0, z: 0, hit: 0, rocks: [], next: .8 }; if (SR.Audio) shaft.loop = SR.Audio.loop('shaftLoop'); SR.Hud.tip('{move} to steer. Mind the falling timber', 4); yield function () { return shaft.y > 42; }; snd('whistle', { rate: 1.3 }); yield SR.fade(1, .3);  SR.Menu.swap(7);
    }
    var ST = new V3(), SA = new V3(); function rise(dt) {
      var s = shaft, In = SR.In, i; s.t += dt; s.v = M.damp(s.v, 9.5 + 2 * Math.sin(s.t * 1.3), .9, dt); s.hit = Math.max(0, s.hit - dt); s.y += s.v * (1 - .7 * s.hit) * dt; var cy = Cam.yaw, mx = In.move.x, my = In.move.y; s.vx = M.damp(s.vx || 0, (Math.sin(cy) * my - Math.cos(cy) * mx) * 4.2, 6, dt); s.vz = M.damp(s.vz || 0, (Math.cos(cy) * my + Math.sin(cy) * mx) * 4.2, 6, dt); s.x = M.clamp(s.x + s.vx * dt, -1.0, 1.0); s.z = M.clamp(s.z + s.vz * dt, -1.0, 1.0); P.pos.set(10 + s.x, s.y, 63.5 + s.z); P.S.fall = 0; P.S.air = true; P.ride = 'up'; P.S.y0 = s.y; P.steam = Math.max(.05, 1 - s.t / 7); SR.R.speed = .8;
      for (i = 0; i < 3; i++) F.steam(P.pos.x + M.rnd(-.3, .3), P.pos.y + .1, P.pos.z + M.rnd(-.3, .3), P1.set(M.rnd(-1.5, 1.5), -9, M.rnd(-1.5, 1.5)), 1.3, 1); if (Math.random() < .6) F.sparks(P.pos.x, P.pos.y, P.pos.z, 0, -1, 0, 3, { speed: 8 }); F.light(P0.copy(P.pos), 14, .05, [1, .6, .3], 9); Cam.shake(.02);
      s.next -= dt; if (s.next <= 0 && s.y < 38) { s.next = M.rnd(.5, .85); if (!s.plank) s.plank = new T.Mesh(new T.BoxGeometry(1, .24, .24), SR.Build.lit(new T.MeshStandardMaterial({ color: SR.col(0x5b4734), roughness: .9 }))); var g = SR.glide(s.plank.clone()); g.scale.x = M.rnd(1.2, 2.2); g.position.set(10 + M.clamp(s.x + M.rnd(-.4, .4), -.95, .95), s.y + 17, 63.5 + M.clamp(s.z + M.rnd(-.4, .4), -.95, .95)); g.rotation.set(M.rnd(-.4, .4), Math.random() * 6, M.rnd(-.4, .4)); L.root.add(g); s.rocks.push({ m: g, v: -2, w: M.rnd(-3, 3) }); }
      for (i = s.rocks.length - 1; i >= 0; i--) { var q = s.rocks[i]; q.v -= 6 * dt; q.m.position.y += q.v * dt; q.m.rotation.x += q.w * dt; P0.copy(P.cpos).setY(P.pos.y + 1.7); if (!q.hit && Math.abs(q.m.position.y - P0.y) < .9 && Math.hypot(q.m.position.x - P0.x, q.m.position.z - P0.z) < 1.0) { q.hit = 1; s.hit = .5; s.v *= .5; P.hp = Math.max(Math.min(P.hp, 40), P.hp - 26); P.hurtT = 0; SR.R.hurt = Math.min(1, SR.R.hurt + .5); SR.haptic('hurt', .8); SR.emit('hurt', 26, { kind: 'blow', dir: P1.set(0, -1, 0).clone(), at: P0.clone() }); Cam.shake(.6); SR.hitstop(.05); snd('hurt'); snd('ramHit'); F.chips(q.m.position.x, q.m.position.y, q.m.position.z, 0, 1, 0, 20, [.36, .27, .18], { speed: 8 }); q.m.position.y = -99; } if (q.m.position.y < s.y - 12) { L.root.remove(q.m); s.rocks.splice(i, 1); } }
    }

    // ================================================================ every step
    function step(L_, dt) {
      stepBottles(dt); if (h && !h.gone && h.alive) { P0.set(10, 0, 63.5); var dx = h.pos.x - 10, dz = h.pos.z - 63.5, d = Math.hypot(dx, dz), R = 2.2 + 2.15 * h.scale * .8; if (d < R && !(cage && cage.y < 4)) { h.pos.x += dx / d * (R - d); h.pos.z += dz / d * (R - d); } }
      if (cage && cage.v > 0) { cage.y = Math.min(47, cage.y + cage.v * M.sat(cage.y * .5 + .15) * 2.2 * dt); L.dyn.cage.position.y = cage.y; if (cage.p) cage.p.y = cage.y + 2; if (cage.y > 44) { cage.v = 0; L.dyn.cage.visible = false; riders.forEach(away); riders = []; if (cage.loop) cage.loop.stop && cage.loop.stop(); } } if (cage) riders.forEach(function (m) { m.pos.y = cage.y + .13; m.fall = 0; });
      if (shaft) rise(dt); if (sea) { sea.y = M.approach(sea.y, sea.to, .075, dt); }
    }
    function draw(L_, dt, real) {
      if (dt <= 0) return; if (L.day) L.day.k = .09 + (Math.random() < dt * .22 ? (L.fl = .8, .8) : 0) + (L.fl = Math.max(0, (L.fl || 0) - dt * 3)) * .5; if (top) top.sky.value = L.fl; if (shaft && Math.random() < dt * 70) F.p({ x: 10 + M.rnd(-2, 2), y: P.pos.y + M.rnd(4, 13), z: 63.5 + M.rnd(-2, 2), vx: 0, vy: -13, vz: 0, life: .7, s0: .025, s1: .02, r: .62, g: .72, b: .85, a: .8, tile: F.TILE.STREAK, look: 0, mode: 1, stretch: 1.2, wind: 0 }); if (L.fl > .75) at('thunder', P0.set(10, 40, 63.5), { vol: .5 });
      if (h && h.alive) legs2(); if (leak > 0) leaks(); if (sea) { sea.m.position.y = sea.y + .02 * Math.sin(G.time * 1.3); gap.draw(dt, Math.max(.03, sea.y)); sea.k = M.damp(sea.k, 1, .8, dt); tide.u.uFrom.value.set(gap.land.x, gap.land.z, sea.k, 9); SR.R.see.uLid.value = sea.y; if (L.day) L.day.k += .10 * M.sat(sea.y + .4); sea.ring -= dt * (.4 + P.spd); if (sea.ring <= 0 && P.pos.y < sea.y) { sea.ring = .9; tide.drop(P.pos.x, P.pos.z, P.spd > .5 ? 1.6 : .7); } if (P.spd > .5 && P.pos.y < sea.y && Math.random() < dt * 26) { F.spray(P.pos.x, sea.y, P.pos.z, P.v.x * .5, 2.4, P.v.z * .5, .8, 2); F.foam(P.pos.x, sea.y + .02, P.pos.z, 1.6, 1.6); } }
      if (shaft && !L.shot) { L.shot = 1; Cam.cine = { pos: function () { return ST.set(10 - Math.sin(Cam.yaw) * 1.5, P.actor.root.position.y - 2.2, 63.5 - Math.cos(Cam.yaw) * 1.5); }, at: function () { return SA.set(10 + shaft.x * .6, P.actor.root.position.y + 5, 63.5 + shaft.z * .6); }, fov: 82, ease: .5 }; }
    }
    function legs2() { if (h.mode === 'down') return; }
    function end() { if (L.day) F.drop(L.day); bottles.forEach(function (b) { b.g.removeFromParent(); }); bottles = []; if (shaft && shaft.loop) shaft.loop.stop(); if (shaft && shaft.plank) { shaft.plank.geometry.dispose(); shaft.plank.material.dispose(); } }
    L._t = { get h() { return h; }, get cage() { return cage; }, get sea() { return sea; }, get shaft() { return shaft; }, men: men };
    return L;
  };
})();
