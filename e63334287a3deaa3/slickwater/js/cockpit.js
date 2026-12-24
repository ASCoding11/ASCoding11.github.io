/*
 * What the driver sees from the seat (RP.Cockpit): the steering wheel under the hands, the dials behind it with needles that move, a hood over them. Drawn only
 * for the player and only in the view from the seat (js/camera.js); the bodies of js/cars.js have a dashboard and seats, but nobody else ever looks at a wheel.
 *   RP.Cockpit.can(v)          a car with a cabin (no bike, boat, helicopter)
 *   RP.Cockpit.eye(v, out)     where the driver's eyes are, in the world: they ride with the car, not with the head of the body, which nods as it breathes
 *   RP.Cockpit.shape(kind)     { eye: [x, y, z], roof, wheel: [x, y, z] } in the car's own metres, measured on its bodywork
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, C = RP.Cars, X = RP.Cockpit = { v: null }, kit = null, SH = {}, MPH = 2.23694, _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, 'YXZ'), _p = new T.Vector3(), _o = new T.Vector3(1, 1, 1);
  X.can = function (v) { return !!(v && v.h && v.h.K && v.h.K.seat && !v.ty.air && !v.ty.water && v.h.K.wheelAt.length >= 4 && v.h.K.W > 1.3); };

  // every height at which the bodywork lies over a place (x, z) of the car
  function over(S, x, z) {
    var p = S.P, I = S.X, K = 1 / 4096, out = []; for (var i = 0; i < I.length; i += 3) {
      var a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = p[a] * K, bx = p[b] * K, cx = p[c] * K, az = p[a + 2] * K, bz = p[b + 2] * K, cz = p[c + 2] * K, d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
      var u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, w = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue; out.push((p[a + 1] * u + p[b + 1] * w + p[c + 1] * (1 - u - w)) * K);
    } return out.sort(function (a, b) { return a - b; });
  }
  X.over = over;
  // (the same bodywork, only the triangles that reach into a slab between two heights and two places along the car: quicker to ask many times)
  function slab(S, y0, y1, z0, z1) { var p = S.P, I = S.X, K = 4096, X2 = []; for (var i = 0; i < I.length; i += 3) { var a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (Math.max(p[a + 1], p[b + 1], p[c + 1]) < y0 * K || Math.min(p[a + 1], p[b + 1], p[c + 1]) > y1 * K || Math.max(p[a + 2], p[b + 2], p[c + 2]) < z0 * K || Math.min(p[a + 2], p[b + 2], p[c + 2]) > z1 * K) continue; X2.push(I[i], I[i + 1], I[i + 2]); } return { P: p, X: X2 }; }
  X.shape = function (kind) {
    if (SH[kind]) return SH[kind]; var K = C.kinds[kind], S = C.skinOf(kind); if (!K || !S) return null; var s = K.seat, y = s[1] + 0.74, z = s[2] - 0.02, roof = over(S, s[0], z).filter(function (h) { return h > s[1] + 0.45; })[0];
    if (roof != null) y = Math.min(y, roof - 0.105); var o = SH[kind] = { eye: [s[0], y, z], roof: roof, wheel: [s[0], y - 0.335, z + 0.50] }, D = slab(S, 0.3, y, z + 0.5, z + 1.7), q, h, zz;
    // the dashboard the body has (its front edge and its top), and where the bonnet begins behind it
    for (zz = z + 0.55; zz < z + 1.7; zz += 0.03) { h = over(D, 0.2, zz).filter(function (v) { return v > 0.55 && v < y; }); q = h[h.length - 1]; if (q == null) continue; if (o.dash == null) { o.dash = zz; o.top = q; } else if (zz - o.dash > 0.25 && h.length === 1) { o.cowl = [zz, q]; break; } }
    if (o.dash == null) { o.dash = z + 0.8; o.top = y - 0.27; } if (!o.cowl) o.cowl = [o.dash + 0.5, o.top]; o.own = y - 0.27 > o.top + 0.06; if (o.own) o.top = Math.min(y - 0.25, Math.max(o.top, o.cowl[1] + 0.03)); if (y - o.top > 0.42) { o.top = y - 0.37; o.own = true; } if (o.own) o.dash = Math.max(o.dash, o.wheel[2] + 0.2); o.at = z; o.eye[2] = z + 0.13; return o;   // (the eye sits a hand further forward than the head: the windscreen grows and the roof leaves the picture)
  };
  X.eye = function (v, out) { var s = X.shape(v.h.kind); return s ? out.fromArray(s.eye).applyMatrix4(v.h.m) : null; };

  // ---- the shapes: numbers in lists, one mesh for what turns, one for what stays
  function part(g, col, m) { if (m) g.applyMatrix4(m); if (g.index) g = g.toNonIndexed(); var n = g.attributes.position.count, c = new Float32Array(n * 3), i; for (i = 0; i < n * 3; i++) c[i] = col[i % 3]; g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
  function join(L) { var out = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach(function (k) { var n = 0, o = 0; L.forEach(function (g) { n += g.attributes[k].array.length; }); var a = new Float32Array(n); L.forEach(function (g) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }); out.setAttribute(k, new T.BufferAttribute(a, 3)); }); return out; }
  function at(x, y, z, rx, ry, rz) { return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1)); }
  // a box with its edges rounded off
  function soft(w, h, d, r) { var s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 0.008), bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -d / 2 + 0.004); return g; }
  var DARK = [0.035, 0.035, 0.037], SOFT = [0.055, 0.055, 0.058], STEEL = [0.36, 0.37, 0.38];

  // The cloth under the roof (between the bodywork's roof and its windscreen there is a crack, and daylight stood in it) and the soft top of the dashboard, from the shape of this kind of car
  function lining(kind) {
    var o = X.shape(kind), S = C.skinOf(kind), K = C.kinds[kind], e = [o.eye[0], o.eye[1], o.at], R = slab(S, e[1] + 0.03, 9, e[2] - 0.8, e[2] + 1.0), rows = [], z, x, i, j, N = 12, pos = [], col = [], quad = function (a, b, c, d, t) { pos.push.apply(pos, a.concat(b, c, a, c, d)); for (var k = 0; k < 6; k++) col.push(t, t, t * 0.97); };
    if (o.roof != null) for (z = e[2] - 0.7; z < e[2] + 1; z += 0.05) {
      var up = function (x) { var h = over(R, x, z).filter(function (v) { return v > e[1] + 0.03 || z > e[2] + 0.35 && v > e[1] - 0.05; }); return h.length ? h[0] : null; }, top = up(0.02), L = []; if (top == null) { if (rows.length) break; continue; } if (z > e[2] + 0.3 && top - e[1] < (z - e[2]) * 0.30) break;   // (lower than that would hang in the view)
     
      var xe = 0.02, last = top; for (x = 0.06; x < K.W / 2; x += 0.03) { var h = up(x); if (h == null || h < last - 0.09) break; xe = x; last = h; } for (i = 0; i <= N; i++) { x = (i / N * 2 - 1) * xe; h = up(Math.abs(x) || 0.02); L.push([x, (h == null ? last : h) - 0.02, z]); }
      L.unshift([-xe - 0.045, L[0][1] - 0.035, z]); L.push([xe + 0.045, L[L.length - 1][1] - 0.035, z]); rows.push(L); L.xe = xe;
    }
    rows.forEach(function (L, j) { var m = L.xe, a = rows[j - 1], b = rows[j + 1]; if (a) m = Math.min(m, a.xe + 0.05); if (b) m = Math.min(m, b.xe + 0.05); if (m < L.xe) L.forEach(function (p) { p[0] *= m / L.xe; }); });   // (no flap where one row reaches further out)
    // (a coarse sheet under a bent roof: each corner as low as the lowest beside it, or the roof shows through between them)
    var low = rows.map(function (L, j) { return L.map(function (p, i) { var m = p[1], u, w; if (!i || i === L.length - 1) return m; for (u = -1; u < 2; u++) for (w = -1; w < 2; w++) { var q = rows[j + u] && rows[j + u][i + w]; if (q && i + w > 0 && i + w < L.length - 1) m = Math.min(m, q[1]); } return m - 0.006; }); }); rows.forEach(function (L, j) { L.forEach(function (p, i) { p[1] = low[j][i]; }); });
    if (rows.length > 2) { var F = rows[rows.length - 1]; rows.push(F.map(function (p) { return [p[0], p[1] - 0.016, p[2] + 0.02]; })); for (j = 0; j + 1 < rows.length; j++) for (i = 0; i < rows[j].length - 1; i++) quad(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i], 0.17); }
    var w = K.W / 2 - 0.2, t = o.top + 0.006, z0 = o.dash + (o.own ? -0.012 : 0.015), z1 = Math.max(o.cowl[0] + 0.02, z0 + 0.3), y1 = Math.min(o.cowl[1] - 0.012, t), M2 = 10, bow = function (f) { return o.own ? 0.035 * f * f : 0; };
    for (i = 0; i < M2; i++) { var f = i / M2 * 2 - 1, g = (i + 1) / M2 * 2 - 1, A = [f * w, t - 0.018, z0 + bow(f)], B = [g * w, t - 0.018, z0 + bow(g)], A1 = [f * w, t, z0 + 0.03 + bow(f)], B1 = [g * w, t, z0 + 0.03 + bow(g)]; quad(A, B, B1, A1, 0.07); quad(A1, B1, [g * w, y1, z1], [f * w, y1, z1], 0.06); var zf = z0 + (o.own ? 0.03 : -0.02), a0 = bow(f), a1 = bow(g); quad([f * w, t - 0.15, zf + a0], [g * w, t - 0.15, zf + a1], B, A, 0.10); quad([f * w, t - 0.172, zf - 0.006 + a0], [g * w, t - 0.172, zf - 0.006 + a1], [g * w, t - 0.15, zf + a1], [f * w, t - 0.15, zf + a0], 0.34);   // (its front, a strip of trim, and what is under it)
      quad([f * w, t - 0.55, zf + 0.10 + a0], [g * w, t - 0.55, zf + 0.10 + a1], [g * w, t - 0.172, zf - 0.006 + a1], [f * w, t - 0.172, zf - 0.006 + a0], 0.055); }
    // air vents: a dark mouth with four slats, one by each door and two in the middle
    var zv = z0 + (o.own ? 0.0 : -0.034); [-w + 0.13, -0.26, w - 0.13].forEach(function (x) { if (Math.abs(x - o.wheel[0]) < 0.2) return; var y = t - 0.085, a = 0.068, h = 0.034, k, z = zv - 0.004 + bow(x / w), box = function (x0, x1, y0, y1, z, c) { quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c); }; box(x - a - 0.006, x + a + 0.006, y - h - 0.006, y + h + 0.006, z, 0.22); box(x - a, x + a, y - h, y + h, z - 0.002, 0.008); for (k = 0; k < 4; k++) box(x - a, x + a, y - h + 0.008 + k * 0.017, y - h + 0.013 + k * 0.017, z - 0.004, 0.13); });
    o.screen = [0, t - 0.012, zv - 0.03];   // (high enough to hide the blank one that some bodies have)
    var G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); G.computeVertexNormals(); return G;
  }
  // the dials: numbers and ticks on a dark face, lit from behind
  function face(top) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 420; var g = c.getContext('2d'), k, a, i; g.fillStyle = '#050607'; g.fillRect(0, 0, 1024, 420);
    [[270, top, top > 150 ? 20 : 10, 1], [754, 8, 1, 0]].forEach(function (d) {
      var r = 180; g.lineWidth = 5; g.strokeStyle = '#59626b'; g.beginPath(); g.arc(d[0], 212, r + 8, Math.PI * 0.75, Math.PI * 2.25); g.stroke(); var n = d[1] / d[2];
      for (i = 0; i <= n * 2; i++) { a = Math.PI * (0.75 + 1.5 * i / (n * 2)); k = i % 2 ? 12 : 26; g.lineWidth = i % 2 ? 3 : 6; g.strokeStyle = !d[3] && i > n * 2 - 4 ? '#ff4a33' : '#e9eef2'; g.beginPath(); g.moveTo(d[0] + Math.cos(a) * r, 212 + Math.sin(a) * r); g.lineTo(d[0] + Math.cos(a) * (r - k), 212 + Math.sin(a) * (r - k)); g.stroke(); }
      g.fillStyle = '#e9eef2'; g.font = '600 30px "Hanken Grotesk", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (i = 0; i <= n; i++) { a = Math.PI * (0.75 + 1.5 * i / n); g.fillText(String(i * d[2]), d[0] + Math.cos(a) * (r - 52), 212 + Math.sin(a) * (r - 52)); }
      g.fillStyle = '#98a3ac'; g.font = '500 24px "Hanken Grotesk", system-ui, sans-serif'; g.fillText(d[3] ? 'mph' : 'x 1000', d[0], 330);
    });
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  // the screen in the middle of the dashboard: the time and what the radio plays
  function show() {
    var h = RP.Clock ? RP.Clock.h % 24 : 12, m = Math.floor(h * 12) % 12 * 5, H = Math.floor(h), st = RP.Radio && RP.Radio.station, on = st && st !== 'off', S = on && RP.Radio.STATIONS, q = S && (S[st] || S.find && S.find(function (a) { return a.id === st; })), name = q && q.name || '', key = H + ':' + m + name; if (kit.said === key) return; kit.said = key;
    var c = kit.pad, g = c.getContext('2d'); g.fillStyle = '#0a0f14'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#e8eef3'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '600 104px "Hanken Grotesk", system-ui, sans-serif'; g.fillText((H % 12 || 12) + ':' + (m < 10 ? '0' : '') + m, 34, 134);
    g.fillStyle = '#ff9a3c'; g.fillRect(36, 170, 440, 5); g.fillStyle = '#cfdae2'; g.font = '500 46px "Hanken Grotesk", system-ui, sans-serif'; g.fillText(name || (H < 12 ? 'AM' : 'PM'), 36, 234, 440); kit.screen.material.map.needsUpdate = true;
  }
  function init() {
    if (kit) return; var std = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }), L = [], i, R = 0.185;
    // the wheel, in its own plane, seen from +y... its axis is z, toward the driver at -z
    L.push(part(new T.TorusGeometry(R, 0.0155, 14, 56), DARK)); [0, Math.PI, -Math.PI / 2].forEach(function (a) { var w = a === -Math.PI / 2 ? 0.05 : 0.038; L.push(part(soft(R - 0.045, w, 0.014, 0.006), a === -Math.PI / 2 ? STEEL : SOFT, new T.Matrix4().makeRotationZ(a).multiply(at((R - 0.045) / 2 + 0.045, 0, 0.012)))); });
    L.push(part(soft(0.135, 0.105, 0.04, 0.04), SOFT, at(0, -0.004, 0.006))); L.push(part(new T.TorusGeometry(0.017, 0.0025, 8, 24), STEEL, at(0, 0, -0.018))); [-1, 1].forEach(function (s) { L.push(part(soft(0.03, 0.02, 0.006, 0.005), STEEL, at(s * 0.092, 0, 0.002))); });   // (thumb buttons)
    var turn = new T.Mesh(join(L), std); L = [];
    // the column, its two stalks, the hood over the dials
    L.push(part(new T.CylinderGeometry(0.036, 0.05, 0.16, 18), DARK, at(0, 0, 0.09, Math.PI / 2))); [-1, 1].forEach(function (s) { L.push(part(new T.CylinderGeometry(0.0055, 0.0075, 0.13, 10), SOFT, at(s * 0.095, 0.012, 0.055, 0, 0, Math.PI / 2 + s * 0.15))); });
    var stay = new T.Mesh(join(L), std); L = [];
    var N = 18, W = 0.19, P = [], n; for (i = 0; i <= N; i++) { var t = i / N * Math.PI, sx = -Math.cos(t), q = Math.pow(Math.abs(sx), 1.6) * Math.sign(sx); P.push([q * W, Math.sin(t) * 0.085]); }
    var pos = [], push = function (a, b, c, d) { pos.push.apply(pos, a.concat(b, c, a, c, d)); }; for (i = 0; i < N; i++) { var a = P[i], b = P[i + 1], g1 = 1.07; push([a[0], a[1], 0.10], [b[0], b[1], 0.10], [b[0], b[1], -0.018], [a[0], a[1], -0.018]); push([a[0], a[1], -0.018], [b[0], b[1], -0.018], [b[0] * g1, b[1] * g1 + 0.004, -0.018], [a[0] * g1, a[1] * g1 + 0.004, -0.018]); push([a[0] * g1, a[1] * g1 + 0.004, -0.018], [b[0] * g1, b[1] * g1 + 0.004, -0.018], [b[0] * g1, b[1] * g1 + 0.004, 0.12], [a[0] * g1, a[1] * g1 + 0.004, 0.12]); }
    var hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hg.computeVertexNormals(); var hm = std.clone(); hm.side = T.DoubleSide; hm.roughness = 0.85; var hood = new T.Mesh(part(hg, SOFT), hm);
    var dial = new T.Mesh(new T.PlaneGeometry(0.36, 0.148), new T.MeshBasicMaterial({ toneMapped: true })), ng = new T.BoxGeometry(0.0022, 0.058, 0.002); ng.translate(0, 0.024, 0); var nm = new T.MeshBasicMaterial({ color: 0xff5a30 }), na = new T.Mesh(ng, nm), nb = new T.Mesh(ng, nm);
    dial.rotation.y = Math.PI; n = new T.Group(); n.add(hood); n.add(dial); n.add(na); n.add(nb); dial.position.set(0, -0.006, 0.04); hood.position.set(0, -0.004, 0);
    var cloth = std.clone(); cloth.side = T.DoubleSide; cloth.roughness = 0.95; var skin = new T.Mesh(new T.BufferGeometry(), cloth);
    var pad = document.createElement('canvas'); pad.width = 512; pad.height = 288; var pt = new T.CanvasTexture(pad); pt.encoding = T.sRGBEncoding; pt.anisotropy = 4; var screen = new T.Mesh(new T.PlaneGeometry(0.205, 0.115), new T.MeshBasicMaterial({ map: pt, color: 0xb8b8b8 })), rim = new T.Mesh(part(soft(0.222, 0.132, 0.014, 0.012), DARK), std); screen.rotation.y = Math.PI;
    kit = { pad: pad, screen: screen, rim: rim, g: new T.Group(), skin: skin, lin: {}, turn: turn, stay: stay, box: n, dial: dial, na: na, nb: nb, tops: {}, rev: 0 }; [turn, stay, n, skin, rim, screen].forEach(function (o) { kit.g.add(o); }); kit.g.traverse(function (o) { o.frustumCulled = false; o.receiveShadow = true; }); kit.g.matrixAutoUpdate = false; kit.g.visible = false; RP.R.scene.add(kit.g);
  }
  X.frame = function (dt) {
    var p = RP.G.player, v = p && p.state === 'drive' ? p.vehicle : null, on = !!(RP.Cam && RP.Cam.fp && X.can(v) && X.shape(v.h.kind)); if (!on) { if (kit) kit.g.visible = false; X.v = null; return; }
    init(); var s = X.shape(v.h.kind), w = s.wheel, top = Math.max(120, Math.ceil(v.ty.top * MPH / 20) * 20), k = kit; if (X.v !== v) { X.v = v; k.dial.material.map = k.tops[top] || (k.tops[top] = face(top)); k.dial.material.needsUpdate = true; k.skin.geometry = k.lin[v.h.kind] || (k.lin[v.h.kind] = lining(v.h.kind)); }
    k.g.visible = true; k.g.matrix.copy(v.h.m); k.g.matrixWorldNeedsUpdate = true; var tilt = 0.40;
    k.turn.position.set(w[0], w[1], w[2]); k.turn.rotation.set(tilt, 0, -M.clamp(v.steer * 1.6, -2.2, 2.2), 'YXZ'); k.stay.position.copy(k.turn.position); k.stay.rotation.set(tilt, 0, 0, 'YXZ'); k.box.position.set(w[0], Math.min(s.top - 0.03, w[1] + 0.10), Math.min(s.dash - 0.05, w[2] + 0.34)); k.box.rotation.set(0.3, 0, 0); if (s.screen) { k.rim.position.fromArray(s.screen); k.screen.position.set(s.screen[0], s.screen[1], s.screen[2] - 0.0085); show(); }
    // the needles: the speed, and the engine's own revs where js/motor.js has them
    var mph = Math.abs(v.v) * MPH, rv = v.dead ? 0 : 0.02 + 0.8 * (v.rpm || 0); k.rev = M.damp(k.rev, rv, 9, dt); var ang = function (f) { return Math.PI * (0.75 - 1.5 * M.clamp(f, 0, 1)); };
    k.na.position.set(0.085, -0.0065, 0.036); k.na.rotation.set(0, 0, -ang(mph / top)); k.nb.position.set(-0.085, -0.0065, 0.036); k.nb.rotation.set(0, 0, -ang(k.rev));
  };
  RP.sys.add('cockpit', { order: 41.95, frame: X.frame });
})();
