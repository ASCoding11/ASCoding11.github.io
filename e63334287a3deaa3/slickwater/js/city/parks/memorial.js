/*
 * The memorial where the two towers stood. Two square pools as large as their footprints, water falling nine metres down all four sides and on
 * into a smaller void nobody sees the bottom of; low bronze round them (it carries no names here); oaks, ivy and grass in strips. Quiet: nothing
 * to collect, no missions, no vehicles, and nobody can climb in.
 */
(function () {
  'use strict';
  var K = RP.Parks, T = THREE, Y = 0.15, D = 9, D2 = 15.5, POOLS = [[397.1, 5548.1, 451.6, 5602.3], [463.9, 5652, 518.4, 5706.2]], V = 8.2, uT = { value: 0 }, mat = null, lid = null, G = [];
  function mid(q) { return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]; }
  function rect(a, b, c, d) { return [a, b, c, b, c, d, a, d]; }
  POOLS.forEach(function (q) { var m = mid(q); G.push(['pit', -D, rect(q[0], q[1], q[2], m[1] - V)], ['pit', -D, rect(q[0], m[1] + V, q[2], q[3])], ['pit', -D, rect(q[0], m[1] - V, m[0] - V, m[1] + V)], ['pit', -D, rect(m[0] + V, m[1] - V, q[2], m[1] + V)]); });
  // falling water: sheets with threads running down them
  function material() {
    if (mat) return mat; mat = new T.MeshLambertMaterial({ color: 0xdfe8ec, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, depthWrite: false, side: T.DoubleSide }); var old = mat.onBeforeCompile;
    mat.onBeforeCompile = function (s, r) {
      if (old) old.call(mat, s, r); s.uniforms.uFallT = uT; s.vertexShader = 'varying vec2 vFall;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFall = uv;');
      s.fragmentShader = 'uniform float uFallT; varying vec2 vFall;\nfloat fh(float n) { return fract(sin(n * 91.7) * 43758.5); }\nfloat fl(float x, float w, float k) { float i = floor(x * w), f = fract(x * w), s = fh(i + k); float y = sqrt(max(vFall.y, 0.0)) * 3.1 - uFallT * (1.5 + 0.5 * s) + s * 9.0; return smoothstep(0.5, 0.12, abs(f - 0.5)) * (0.45 + 0.55 * fh(floor(y * 2.3) + i * 3.7 + k)); }\n' +
        s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float fa = min(fwidth(vFall.x) * 3.0, 1.0), ff = mix(max(fl(vFall.x, 5.0, 1.0), 0.75 * fl(vFall.x + 0.13, 11.0, 7.0)), 0.5, fa); diffuseColor.a = ff * mix(0.75, 0.42, clamp(vFall.y / 9.0, 0.0, 1.0));');
    };
    mat.customProgramCacheKey = function () { return 'pkfall'; }; return mat;
  }
  function falls(p) {
    var P = [], U = [], N = [], X = [], m = mid([POOLS[0][0], POOLS[0][1], POOLS[1][2], POOLS[1][3]]);
    function side(x0, z0, x1, z1, y0, y1, nx, nz, out) { for (var j = 0, S = 4; j <= S; j++) { var t = j / S, y = y0 + (y1 - y0) * t, o = out * Math.sqrt(t); [[x0, z0, 0], [x1, z1, Math.hypot(x1 - x0, z1 - z0)]].forEach(function (e) { P.push(e[0] + nx * o - m[0], y, e[1] + nz * o - m[1]); U.push(e[2], y0 - y); N.push(nx * 0.6, 0.8, nz * 0.6); }); if (j) { var n = P.length / 3; X.push(n - 4, n - 3, n - 2, n - 3, n - 1, n - 2); } } }
    function four(a, b, c, d, y0, y1, s, o) { side(a, b, c, b, y0, y1, 0, s, o); side(a, d, c, d, y0, y1, 0, -s, o); side(a, b, a, d, y0, y1, s, 0, o); side(c, b, c, d, y0, y1, -s, 0, o); }
    POOLS.forEach(function (q) { var c = mid(q); four(q[0] + 0.5, q[1] + 0.5, q[2] - 0.5, q[3] - 0.5, Y - 0.05, Y - D, 1, 0.7); four(c[0] - V, c[1] - V, c[0] + V, c[1] + V, Y - D + 0.02, Y - D2, 1, 0.4); });
    var g = new T.BufferGeometry(), f = function (a, s) { return new T.BufferAttribute(new Float32Array(a), s); }; g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(U, 2)); g.setIndex(X); g.computeBoundingSphere();
    var o = p.fall = new T.Mesh(g, material()); o.name = 'park water'; o.position.set(m[0], 0, m[1]); o.renderOrder = 1.2; o.updateMatrix(); o.matrixAutoUpdate = false; o.receiveShadow = true; RP.City.root.add(o); o.updateMatrixWorld(true);
    // the river's surface runs on under the whole city: a lid nobody sees, drawn after the pits and before it, keeps it out of them (so the falls are drawn before the lid too)
    P = []; X = []; POOLS.forEach(function (q, i) { P.push(q[0] - m[0], -0.4, q[1] - m[1], q[2] - m[0], -0.4, q[1] - m[1], q[2] - m[0], -0.4, q[3] - m[1], q[0] - m[0], -0.4, q[3] - m[1]); X.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); g = new T.BufferGeometry(); g.setAttribute('position', f(P, 3)); g.setIndex(X); g.computeBoundingSphere();
    var l = new T.Mesh(g, lid = lid || new T.MeshBasicMaterial({ colorWrite: false })); l.name = 'park lid'; l.renderOrder = 1.5; o.add(l); l.updateMatrixWorld(true);
  }
  K.add('memorial', { near: 210, bench: 'pkblock', erase: POOLS, touch: true, cut: [[492.5, 5614.5, 15]], ground: G, dry: true,
    build: POOLS.map(function (q) {
      return function (k) {
        var c = mid(q), s = 'pkNight', I = [q[0], q[1], q[2], q[3]], H = [c[0] - V, c[1] - V, c[0] + V, c[1] + V]; k.flood = ['#efe2c4', 0.55, 0.35, -D2, 0];
        [[I, Y, Y - D], [H, Y - D, Y - D2]].forEach(function (w) { var r = w[0], a = w[1], b = w[2]; [[r[0], r[1], r[2], r[1], 0, 1], [r[2], r[3], r[0], r[3], 0, -1], [r[0], r[3], r[0], r[1], 1, 0], [r[2], r[1], r[2], r[3], -1, 0]].forEach(function (e) { K.face(k, [[e[0], a, e[1]], [e[2], a, e[3]], [e[2], b, e[3]], [e[0], b, e[1]]], s, [e[4], 0, e[5]]); }); }); k.flood = null;
        K.face(k, [[H[0], Y - D2, H[1]], [H[2], Y - D2, H[1]], [H[2], Y - D2, H[3]], [H[0], Y - D2, H[3]]], 'pkBronzeD', [0, 1, 0]);
        // the parapet: dark bronze plates that lean toward you, on a shadow gap; a channel of water behind them
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (n) {
          var L = (n[0] ? q[3] - q[1] : q[2] - q[0]) / 2, F = (n[0] ? q[2] - q[0] : q[3] - q[1]) / 2, P = function (t, o, y) { return n[0] ? [c[0] + n[0] * (F + o), Y + y, c[1] + t] : [c[0] + t, Y + y, c[1] + n[1] * (F + o)]; }, i, N = 18, e = 0.004, up = [n[0], 2.6, n[1]];
          for (i = 0; i < N; i++) { var a = -L - 1.75 + (L * 2 + 3.5) * i / N + e, b = -L - 1.75 + (L * 2 + 3.5) * (i + 1) / N - e, a1 = Math.max(-L - 0.35, Math.min(L + 0.35, a)), b1 = Math.max(-L - 0.35, Math.min(L + 0.35, b)); K.face(k, [P(a, 1.75, 0.78), P(b, 1.75, 0.78), P(b1, 0.35, 1.12), P(a1, 0.35, 1.12)], 'pkBronzeD', up); K.face(k, [P(a, 1.75, 0.78), P(b, 1.75, 0.78), P(b, 1.7, 0.62), P(a, 1.7, 0.62)], 'pkBronzeD', [n[0], 0, n[1]]); }
          K.face(k, [P(-L - 1.45, 1.45, 0.62), P(L + 1.45, 1.45, 0.62), P(L + 1.45, 1.45, 0), P(-L - 1.45, 1.45, 0)], s, [n[0], 0, n[1]]); K.face(k, [P(-L - 0.35, 0.35, 1.12), P(L + 0.35, 0.35, 1.12), P(L + 0.35, 0.35, 0), P(-L - 0.35, 0.35, 0)], 'pkBronzeD', [-n[0], 0, -n[1]]); K.face(k, [P(-L - 0.35, 0.35, 0), P(L + 0.35, 0.35, 0), P(L, -0.02, 0), P(-L, -0.02, 0)], s, [0, 1, 0]);
          var m = P(0, 0.9, 0); k.solid(m[0], m[2], n[0] ? 0.85 : L + 1.75, n[0] ? L + 1.75 : 0.85, -1, Y + 1.12); m = P(0, 0.1, 0); k.solid(m[0], m[2], n[0] ? 0.12 : L, n[0] ? L : 0.12, -1, Y + 6);   // (nobody climbs over)
        });
      };
    }).concat([function (k) {   // the museum's way in: a low, leaning building of steel bands, glass at its northern corner
      var F = [[461.3, 5617.5], [483, 5611.3], [515.5, 5595.5], [523, 5630.5], [459.5, 5631.3]], H = [10.5, 13.5, 19.5, 16.5, 11.5], n = F.length, i, j; for (i = 0; i < n; i++) {
        var a = F[i], b = F[(i + 1) % n], ha = H[i], hb = H[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, at = function (t, y, o) { return [a[0] + (b[0] - a[0]) * t + nx * o, Y + y, a[1] + (b[1] - a[1]) * t + nz * o]; }, h = function (t) { return ha + (hb - ha) * t; }, m = Math.round(L / 1.6), glass = function (t) { return i === 1 && t < 0.62 || i === 0 && t > 0.45; };
        for (j = 0; j < m; j++) { var u = j / m, v = (j + 1) / m, g = glass((u + v) / 2); K.face(k, [at(u, 0, 0), at(v, 0, 0), at(v, h(v), 0), at(u, h(u), 0)], g ? 'pkPane' : 'pkSteel', [nx, 0, nz]); if (g) { var p0 = at(u, 0, 0.05); k.box(p0[0], p0[2], 0.1, 0.22, 0, Y + h(u), 'pkSteel', { yaw: Math.atan2(nx, nz), plain: true }); } }
        for (j = 1; j < 12; j++) { var t0 = i === 1 ? 0.62 : 0, t1 = i === 0 ? 0.45 : 1; K.face(k, [at(t0, h(t0) * j / 12, 0.05), at(t1, h(t1) * j / 12, 0.05), at(t1, h(t1) * j / 12 + 0.07, 0.05), at(t0, h(t0) * j / 12 + 0.07, 0.05)], 'pkSlate', [nx, 0, nz]); }
        var c = at(0.5, 0, -0.4); k.solid(c[0], c[2], L / 2, 0.4, 0, Math.min(ha, hb), Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
      }
      for (i = 1; i + 1 < n; i++) K.face(k, [0, i, i + 1].map(function (o) { return [F[o][0], Y + H[o], F[o][1]]; }), 'pkSteel', [0, 1, 0]);
    }]),
    here: function (p) { falls(p); }, live: function (p, t) { uT.value = t % 600; }, gone: function (p) { if (p.fall) { RP.City.root.remove(p.fall); p.fall.geometry.dispose(); p.fall.children[0].geometry.dispose(); p.fall = null; } } });
})();
