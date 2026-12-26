/*
 * The memorial where the two towers stood. Two square pools as large as their footprints, water falling nine metres down all four sides and on
 * into a smaller void nobody sees the bottom of; low bronze round them (it carries no names here); oaks, ivy and grass in strips. Quiet: nothing
 * to collect, no missions, no vehicles, and nobody can climb in.
 */
(function () {
  'use strict';
  var K = RP.Parks, T = THREE, Y = 0.15, D = 9, D2 = 15.5, POOLS = [[396.8, 5549.2, 451.8, 5604.2], [463.3, 5651.4, 519.2, 5707.4]], V = 6.5,   /* measured in the laser scan */  uT = { value: 0 }, wat = null, IN = 0.62, TR = 0.86, lid = null, dark = null, G = [];
  var styles = K.styles; K.styles = function () { styles(); var S = RP.Landmarks.style; S('pkPool', { kind: 0, tex: 'stone', wall: '#1d1e20', rough: 0.4, jw: 1.5, jh: 0.75 }); S('pkVoid', { kind: 0, tex: 'stone', wall: '#060607', rough: 0.6, jw: 1.5, jh: 0.75 }); };
  function mid(q) { return [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]; }
  function rect(a, b, c, d) { return [a, b, c, b, c, d, a, d]; }
  POOLS.forEach(function (q) { var m = mid(q); G.push(['pit', -D, rect(q[0], q[1], q[2], m[1] - V)], ['pit', -D, rect(q[0], m[1] + V, q[2], q[3])], ['pit', -D, rect(q[0], m[1] - V, m[0] - V, m[1] + V)], ['pit', -D, rect(m[0] + V, m[1] - V, q[2], m[1] + V)]); });
  // falling water: sheets with threads running down them (the memorial's, 1.75, thicker here and thinner there)
  var mats = {}; function material(gain) {   // gain: how thick the water is (1: a veil)
    var mat = mats[gain]; if (mat) return mat; mat = mats[gain] = new T.MeshLambertMaterial({ color: 0xdfe8ec, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, depthWrite: false, side: T.DoubleSide }); var old = mat.onBeforeCompile;
    mat.onBeforeCompile = function (s, r) {
      if (old) old.call(mat, s, r); s.uniforms.uFallT = uT; s.uniforms.uNight = RP.Facade.U.uNight; s.uniforms.uGain = { value: gain }; s.vertexShader = 'varying vec2 vFall;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFall = uv;');
      s.fragmentShader = 'uniform float uFallT; uniform float uNight; uniform float uGain; varying vec2 vFall;\nfloat fh(float n) { return fract(sin(n * 91.7) * 43758.5); }\nfloat fn(float x) { float i = floor(x), f = fract(x); return mix(fh(i), fh(i + 1.0), f * f * (3.0 - 2.0 * f)); }\nfloat fl(float x, float w, float k) { float i = floor(x * w), f = fract(x * w), s = fh(i + k); float y = sqrt(max(vFall.y, 0.0)) * 3.1 - uFallT * (1.5 + 0.5 * s) + s * 9.0; return smoothstep(0.5, 0.05, abs(f - 0.5 + 0.22 * (s - 0.5))) * (0.4 + 0.65 * fn(y * 2.3 + i * 3.7 + k)); }\n' +
        s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float fw = fwidth(vFall.x), t1 = fl(vFall.x, 5.0, 1.0), t2 = 0.75 * fl(vFall.x + 0.13, 11.0, 7.0), ff; ff = max(mix(t1, 0.34, smoothstep(0.03, 0.12, fw)), mix(t2, 0.27, smoothstep(0.014, 0.05, fw))) * (0.2 + 1.5 * fn(vFall.x * 3.1) * fn(vFall.x * 0.7 + 9.0) + 1.6 * fn(vFall.x * 6.7 + 3.0) * fn(vFall.x * 1.3)); if (uGain > 2.0) ff = 0.16 + ff * 1.25; diffuseColor.a = uGain * ff * mix(0.2, 0.11, clamp(vFall.y / 9.0, 0.0, 1.0)); float fg = uNight * smoothstep(1.0, 9.0, vFall.y); diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 3.0 * fg));')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.86, 0.66) * (0.12 * uNight + 0.75 * fg);');
    };
    mat.customProgramCacheKey = function () { return 'pkfall'; }; return mat;
  }
  // the water itself: nearly black, small ripples, the sky only at a flat angle. vW: metres from the void's edge, metres from the outer wall (-9: the still trough behind the
  // parapet). A white line where the falls land, a paler band of stone just under the water round the void. (Look: an open photo, credits/parks.md)
  function water() {
    if (wat) return wat; wat = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -60 }); var old = wat.onBeforeCompile;
    wat.onBeforeCompile = function (s, r) {
      if (old) old.call(wat, s, r); s.uniforms.uFallT = uT; s.uniforms.uNight = RP.Facade.U.uNight; s.vertexShader = 'varying vec2 vW; varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = uv; vP = (modelMatrix * vec4(position, 1.0)).xyz;');
      s.fragmentShader = 'uniform float uFallT; uniform float uNight; varying vec2 vW; varying vec3 vP;\nfloat wh(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }\nfloat wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }\nfloat ws(vec2 p) { return wn(p * 2.1 + uFallT * vec2(0.5, 0.3)) * 0.6 + wn(p * 4.7 - uFallT * vec2(0.4, 0.7)) * 0.4; }\n' +
        s.fragmentShader.replace(/#include <(opaque|output)_fragment>/, function (all) { return `
 { vec2 q = mod(vP.xz, 512.0); vec3 e = normalize(cameraPosition - vP); float still = vW.y < -8.0 ? 1.0 : 0.0, far = clamp(1.0 - length(cameraPosition - vP) / 130.0, 0.15, 1.0), a = ws(q), k = (1.0 - still * 0.97) * 0.42 * far; vec3 n = normalize(vec3((a - ws(q + vec2(0.12, 0.0))) * k * 4.0, 1.0, (a - ws(q + vec2(0.0, 0.12))) * k * 4.0));
 float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(n, e), 0.0, 1.0), 5.0); vec3 deep = vW.x < 2.0 && still < 0.5 ? vec3(0.019, 0.02, 0.02) : vec3(0.0075, 0.009, 0.0105); vec3 rr = reflect(-e, n); float up = (vW.y + 12.0) * rr.y / max(length(rr.xz), 0.02); vec3 c = mix(deep, mix(vec3(0.05, 0.054, 0.058), vec3(0.42, 0.5, 0.6), still > 0.5 ? 1.0 : smoothstep(5.0, 14.0, up)), F * 0.8);
 float foam = still > 0.5 ? 0.0 : smoothstep(0.34, 0.0, abs(vW.y - 0.6)) * (0.35 + 0.65 * wn(vP.xz * 3.0 + uFallT * 1.3)); foam += still > 0.5 ? 0.0 : 0.5 * smoothstep(0.1, 0.0, vW.x); outgoingLight *= vW.x > 50.0 ? vec3(0.004) : mix(c, vec3(0.75, 0.8, 0.82), clamp(foam, 0.0, 1.0)); if (still < 0.5 && vW.x < 50.0) outgoingLight += vec3(1.0, 0.86, 0.66) * uNight * (foam * 0.35 + 0.1 * exp(-vW.y * 0.35) * (0.5 + a)); }
` + all; });
    };
    wat.customProgramCacheKey = function () { return 'pkpool'; }; return wat;
  }
  function pools(p, m) {
    var P = [], U = [], N = [], X = [];
    function quad(q, y, uv) { var n = P.length / 3; q.forEach(function (c, i) { P.push(c[0] - m[0], y, c[1] - m[1]); U.push(uv[i][0], uv[i][1]); N.push(0, 1, 0); }); X.push(n, n + 2, n + 1, n, n + 3, n + 2); }
    POOLS.forEach(function (q) { var c = mid(q), i, hx = (q[2] - q[0]) / 2 - IN, hz = (q[3] - q[1]) / 2 - IN; [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(function (e) {
      function at(sx, sz, a, b) { return [c[0] + sx * a, c[1] + sz * b]; } var W = Math.min(hx, hz) - V;
      quad([at(e[0], e[1], hx, hz), at(e[2], e[3], hx, hz), at(e[2], e[3], V, V), at(e[0], e[1], V, V)], Y - D + 0.3, [[W, 0], [W, 0], [0, W], [0, W]]);
      quad([at(e[0], e[1], hx + IN + 0.95, hz + IN + 0.95), at(e[2], e[3], hx + IN + 0.95, hz + IN + 0.95), at(e[2], e[3], hx, hz), at(e[0], e[1], hx, hz)], Y + TR, [[9, -9], [9, -9], [9, -9], [9, -9]]); }); });
    // the void: black, whatever the light, and a mesh of its own (what holds the water in front of the paving would pull its walls in front of the water)
    var o = mesh(water()); P = []; U = []; N = []; X = [];
    POOLS.forEach(function (q) { var c = mid(q), v = V - 0.03, W = [[-v, -v], [v, -v], [v, v], [-v, v]], B = [[99, 0], [99, 0], [99, 0], [99, 0]], y0 = Y - D + 0.28, y1 = Y - D2 + 0.1; quad(W.map(function (e) { return [c[0] + e[0], c[1] + e[1]]; }), y1, B);
      W.forEach(function (a, i) { var b = W[(i + 1) % 4], n = P.length / 3; [[a, y0], [b, y0], [b, y1], [a, y1]].forEach(function (e) { P.push(c[0] + e[0][0] - m[0], e[1], c[1] + e[0][1] - m[1]); U.push(99, 0); N.push(0, 1, 0); }); X.push(n, n + 1, n + 2, n, n + 2, n + 3); }); });
    o.add(mesh(dark = dark || new T.MeshBasicMaterial({ color: 0x010101, side: T.DoubleSide, fog: false })));
    function mesh(mat) { var g = new T.BufferGeometry(), f = function (a, s) { return new T.BufferAttribute(new Float32Array(a), s); }, o; g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(U, 2)); g.setIndex(X); g.computeBoundingSphere(); o = new T.Mesh(g, mat); o.name = 'park pools'; o.renderOrder = 1.1; o.receiveShadow = true; return o; }
    return o;
  }
  // K.sheets(p, [[x0, z0, x1, z1, y0, y1, nx, nz, out] ...], gain): sheets of falling water; K.sheetsOff(p) in own.gone, K.sheetsRun(t) in own.live
  function sheets(m, L) {
    var P = [], U = [], N = [], X = [];
    function side(x0, z0, x1, z1, y0, y1, nx, nz, out) { for (var j = 0, S = 4; j <= S; j++) { var t = j / S, y = y0 + (y1 - y0) * t, o = out * Math.sqrt(t); [[x0, z0, 0], [x1, z1, Math.hypot(x1 - x0, z1 - z0)]].forEach(function (e) { P.push(e[0] + nx * o - m[0], y, e[1] + nz * o - m[1]); U.push(e[2], y0 - y); N.push(nx * 0.6, 0.8, nz * 0.6); }); if (j) { var n = P.length / 3; X.push(n - 4, n - 3, n - 2, n - 3, n - 1, n - 2); } } }
    L.forEach(function (l) { side.apply(null, l); }); var g = new T.BufferGeometry(), f = function (a, s) { return new T.BufferAttribute(new Float32Array(a), s); }; g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(U, 2)); g.setIndex(X); g.computeBoundingSphere(); return g;
  }
  function hang(p, g, m, gain) { var o = p.fall = new T.Mesh(g, material(gain)); o.name = 'park water'; o.position.set(m[0], 0, m[1]); o.renderOrder = 1.2; o.updateMatrix(); o.matrixAutoUpdate = false; o.receiveShadow = true; RP.City.root.add(o); o.updateMatrixWorld(true); return o; }
  K.sheets = function (p, L, gain) { var m = [L[0][0], L[0][1]]; hang(p, sheets(m, L), m, gain); };
  K.sheetsOff = function (p) { if (p.fall) { RP.City.root.remove(p.fall); p.fall.traverse(function (c) { c.geometry.dispose(); }); p.fall = null; } };
  K.sheetsRun = function (t) { uT.value = t % 600; };
  function falls(p) {
    var P, X, g, L = [], m = mid([POOLS[0][0], POOLS[0][1], POOLS[1][2], POOLS[1][3]]); function side() { L.push([].slice.call(arguments)); }
    function four(a, b, c, d, y0, y1, s, o) { side(a, b, c, b, y0, y1, 0, s, o); side(a, d, c, d, y0, y1, 0, -s, o); side(a, b, a, d, y0, y1, s, 0, o); side(c, b, c, d, y0, y1, -s, 0, o); }
    POOLS.forEach(function (q) { var c = mid(q); four(q[0] + IN + 0.03, q[1] + IN + 0.03, q[2] - IN - 0.03, q[3] - IN - 0.03, Y + TR, Y - D + 0.31, 1, 0.5); four(c[0] - V, c[1] - V, c[0] + V, c[1] + V, Y - D + 0.31, Y - D - 2.2, 1, 0.12); });
    var o = hang(p, sheets(m, L), m, 1.75), f = function (a, s) { return new T.BufferAttribute(new Float32Array(a), s); };
    o.receiveShadow = false;   // (leaves' shadows would make a wall of it)
    // the river's surface runs on under the whole city: a lid nobody sees, drawn after the pits and before it, keeps it out of them (so the falls are drawn before the lid too)
    P = []; X = []; POOLS.forEach(function (q, i) { P.push(q[0] - m[0], -0.4, q[1] - m[1], q[2] - m[0], -0.4, q[1] - m[1], q[2] - m[0], -0.4, q[3] - m[1], q[0] - m[0], -0.4, q[3] - m[1]); X.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); g = new T.BufferGeometry(); g.setAttribute('position', f(P, 3)); g.setIndex(X); g.computeBoundingSphere();
    var l = new T.Mesh(g, lid = lid || new T.MeshBasicMaterial({ colorWrite: false })); l.name = 'park lid'; l.renderOrder = 1.5; o.add(l); l.updateMatrixWorld(true); l = pools(p, m); o.add(l); l.updateMatrixWorld(true);
  }
  K.add('memorial', { prep: function (J) {   // the map's pools lie up to two metres beside the measured ones: its paving ends under our parapet
      J.g.forEach(function (g) { g.slice(2).forEach(function (q) { for (var i = 0; i < q.length; i += 2) POOLS.forEach(function (P) { var x = q[i] / 100 + J.b[0], z = q[i + 1] / 100 + J.b[1], cx = Math.abs(x - P[0]) < Math.abs(x - P[2]) ? P[0] : P[2], cz = Math.abs(z - P[1]) < Math.abs(z - P[3]) ? P[1] : P[3], inside = x > P[0] && x < P[2] && z > P[1] && z < P[3]; if (Math.hypot(x - cx, z - cz) < 3) { x = cx + (cx === P[0] ? -1 : 1); z = cz + (cz === P[1] ? -1 : 1); } else if (!inside) return; else if (Math.abs(x - cx) < Math.abs(z - cz)) x = cx + (cx === P[0] ? -1 : 1); else z = cz + (cz === P[1] ? -1 : 1); q[i] = Math.round((x - J.b[0]) * 100); q[i + 1] = Math.round((z - J.b[1]) * 100); }); }); }); }, near: 210, bench: 'pkblock', erase: POOLS, touch: 'cut', cut: [[492.5, 5614.5, 15]], ground: G, dry: true,
    build: POOLS.map(function (q) {
      return function (k) {
        var c = mid(q), s = 'pkPool', I = [q[0] + IN, q[1] + IN, q[2] - IN, q[3] - IN], H = [c[0] - V, c[1] - V, c[0] + V, c[1] + V]; k.flood = ['#efe2c4', 0.55, 0.35, -D2, 0];
        [[I, Y + TR - 0.02, Y - D], [H, Y - D, Y - D2]].forEach(function (w) { var r = w[0], a = w[1], b = w[2]; [[r[0], r[1], r[2], r[1], 0, 1], [r[2], r[3], r[0], r[3], 0, -1], [r[0], r[3], r[0], r[1], 1, 0], [r[2], r[1], r[2], r[3], -1, 0]].forEach(function (e) { K.face(k, [[e[0], a, e[1]], [e[2], a, e[3]], [e[2], b, e[3]], [e[0], b, e[1]]], r === H ? 'pkVoid' : s, [e[4], 0, e[5]]); }); }); k.flood = null;
        K.face(k, [[H[0], Y - D2, H[1]], [H[2], Y - D2, H[1]], [H[2], Y - D2, H[3]], [H[0], Y - D2, H[3]]], 'pkVoid', [0, 1, 0]);
        // the parapet: dark bronze plates that lean toward you, on a shadow gap; a channel of water behind them
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (n) {
          var L = (n[0] ? q[3] - q[1] : q[2] - q[0]) / 2, F = (n[0] ? q[2] - q[0] : q[3] - q[1]) / 2, P = function (t, o, y) { return n[0] ? [c[0] + n[0] * (F + o), Y + y, c[1] + t] : [c[0] + t, Y + y, c[1] + n[1] * (F + o)]; }, i, N = 18, e = 0, up = [n[0], 2.6, n[1]];
          for (i = 0; i < N; i++) { var a = -L - 1.75 + (L * 2 + 3.5) * i / N + e, b = -L - 1.75 + (L * 2 + 3.5) * (i + 1) / N - e, a1 = Math.max(-L - 0.95, Math.min(L + 0.95, a)), b1 = Math.max(-L - 0.95, Math.min(L + 0.95, b)); K.face(k, [P(a, 1.75, 0.78), P(b, 1.75, 0.78), P(b1, 0.95, 1.08), P(a1, 0.95, 1.08)], 'pkBronzeD', up); K.face(k, [P(a, 1.75, 0.78), P(b, 1.75, 0.78), P(b, 1.7, 0.62), P(a, 1.7, 0.62)], 'pkBronzeD', [n[0], 0, n[1]]); }
          K.face(k, [P(-L - 1.45, 1.45, 0.62), P(L + 1.45, 1.45, 0.62), P(L + 1.45, 1.45, 0), P(-L - 1.45, 1.45, 0)], s, [n[0], 0, n[1]]); K.face(k, [P(-L - 0.95, 0.95, 1.08), P(L + 0.95, 0.95, 1.08), P(L + 0.95, 0.95, 0.6), P(-L - 0.95, 0.95, 0.6)], 'pkBronzeD', [-n[0], 0, -n[1]]);
          var m = P(0, 0.9, 0); k.solid(m[0], m[2], n[0] ? 0.85 : L + 1.75, n[0] ? L + 1.75 : 0.85, -1, Y + 1.12); m = P(0, 0.1, 0); k.solid(m[0], m[2], n[0] ? 0.12 : L, n[0] ? L : 0.12, -1, Y + 6);   // (nobody climbs over)
        });
      };
    }),   // (the museum's pavilion is Downtown's: landmarks/fidi.js)
    here: function (p) { falls(p); }, live: function (p, t) { K.sheetsRun(t); }, gone: function (p) { K.sheetsOff(p); } });
})();
