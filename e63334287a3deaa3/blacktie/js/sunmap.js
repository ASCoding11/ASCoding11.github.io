/*
 * The sun's shadows over the whole neighbourhood (RP.SunMap), on all three qualities.
 *
 * Neither the sun nor the town moves, so these shadows are drawn once and kept. Every point is slid down along the sun's rays to sea level:
 * q = (x, z) - K y says where the ray through it lands. A sheet holds, for every landing place, how high the highest thing on that ray stands
 * (as a depth picture, so the graphics card compares and smooths in one read), and whatever is lower lies in its shade. Level ground keeps its
 * own scale this way, and a square of a sheet that has been drawn never has to be drawn again.
 *
 *   near sheet    fine dots, about 100 m each way round the player or more; benches, umbrellas and lamp posts are in it too
 *   far sheet     coarse ones, 512 m each way: from the edge of the near one on (the sizes of both: R.QUALITY's `sun`)
 *   squares       8 by 8 to a sheet. As the player goes along, those that fall out at one side make room for new ones at the other, one a
 *                 picture (SM.EACH), nearest first; until a whole row is there the shader keeps off it. After a jump, and when the time of day
 *                 changes, all are drawn at once (behind the loading screen)
 *   what's in it  walls, roofs, tunnels and floors from both sides, so a roof with no underside still shuts the light out; land and rocks only
 *                 where they face away from the sun, because the coarse copies drawn here would otherwise lay patches of shade on the fine
 *                 ones; trees, bushes and climbers cut out by their leaves
 *
 * On Medium and High the sharp shadow map round the player (render.js) goes over into this one across its last fifth. Low has only this one, and
 * nothing that moves is in it: people and cars stand in the town's shade but throw none (they have the soft patches of fx.js).
 */
(function () {
  'use strict';
  var T = THREE, SM = RP.SunMap = { EACH: 1, stats: { squares: 0, calls: 0, tris: 0 } }, N = 8, Y0 = -10, Y1 = 250, LEN = Y1 - Y0;
  var U = new Float32Array(16), SH = null, cast = null, cam = null, scene = null, _d = new T.Vector3(), kx = 0, kz = 0;
  SM.U = { value: U };   // [0] K, depth = c - d * height; [1], [2] the part of each sheet that is there: its middle, 1 / half its sides; [3] the sun's height
  SM.glsl = function (Q, fine) { var f = function (x) { return x.toFixed(10); }, a = Q[1], b = Q[3], A = f(1 / (Q[0] * a)), F = f(1 / (Q[2] * b)), h = f(0.6 / Q[0]), l = f(0.2 / Q[0]); return [
    'uniform vec4 uSunMap[4]; uniform highp sampler2DShadow tSunNear; uniform highp sampler2DShadow tSunFar;',
    // (four reads, turned off the grid, where a dot is large enough on the screen to show its steps)
    'float sunRead( vec2 u, float z ) { ' + (fine ? '' : 'if ( dot( vFogDir, vFogDir ) > 900.0 ) return texture( tSunNear, vec3( u, z ) ); ') + 'const vec2 a = vec2( ' + h + ', ' + l + ' ), b = vec2( -' + l + ', ' + h + ' );',
    '\treturn 0.25 * ( texture( tSunNear, vec3( u + a, z ) ) + texture( tSunNear, vec3( u - a, z ) ) + texture( tSunNear, vec3( u + b, z ) ) + texture( tSunNear, vec3( u - b, z ) ) ); }',
    // p: the place; ny, nd: how much its surface faces up, and the sun. A surface that leans rises within one dot of the sheet, so it is let off by that much
    'float sunMap( vec3 p, float ny, float nd ) {',
    '\tvec2 q = p.xz - uSunMap[ 0 ].xy * p.y, e = abs( q - uSunMap[ 1 ].xy ) * uSunMap[ 1 ].zw; float k = smoothstep( 0.88, 1.0, max( e.x, e.y ) ), s = 1.0;',
    '\tfloat g = min( sqrt( max( 0.0, 1.0 - ny * ny ) ) * uSunMap[ 3 ].x / max( nd, 0.03 ), 4.0 ), z = uSunMap[ 0 ].z - uSunMap[ 0 ].w * p.y;',
    '\tif ( k < 1.0 ) s = sunRead( q * ' + A + ', z - uSunMap[ 0 ].w * ( ' + f(0.02 + a * 0.12) + ' + ' + f(a * 2.1) + ' * g ) );',
    '\tif ( k > 0.0 ) { e = abs( q - uSunMap[ 2 ].xy ) * uSunMap[ 2 ].zw; float f = smoothstep( 0.88, 1.0, max( e.x, e.y ) ), w = 1.0;',
    '\t\tif ( f < 1.0 ) w = texture( tSunFar, vec3( q * ' + F + ', z - uSunMap[ 0 ].w * ( ' + f(0.1 + b * 0.2) + ' + ' + f(b * 1.45) + ' * g ) ) ); s = mix( s, mix( w, 1.0, f ), k ); }',
    '\treturn s;',
    '}'].join('\n'); };

  function sheet(px, m) {
    var d = new T.DepthTexture(px, px, T.UnsignedShortType, undefined, T.RepeatWrapping, T.RepeatWrapping, T.LinearFilter, T.LinearFilter);
    d.compareFunction = T.LessEqualCompare; d.isTexture = false;   // (or three.js copies it for every material)
    var rt = new T.WebGLRenderTarget(px, px, { format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthTexture: d });
    rt.scissorTest = true;
    return { px: px, side: px / N, w: px * m / N, m: m, tex: d, rt: rt, i0: 0, j0: 0, have: new Int32Array(N * N).fill(-1), r: [0, 0, 0, 0], new: true };
  }
  SM.init = function () {
    var Q = RP.R.q.sun; SH = [sheet(Q[0], Q[1]), sheet(Q[2], Q[3])]; SM.sheets = SH; SM.GLSL = SM.glsl(Q, RP.R.q.shadow > 0); SM.near = { value: SH[0].tex }; SM.far = { value: SH[1].tex };
    cam = new T.Camera(); cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false; scene = new T.Scene(); scene.matrixWorldAutoUpdate = false;
  };
  // seen along the sun's rays from below (x to the right, z up), so what faces away from the sun is a "front"
  function material(side) { return new T.MeshBasicMaterial({ colorWrite: false, fog: false, toneMapped: false, side: side }); }
  function ready() {
    if (cast) return true; if (!RP.B.casters || !RP.map || !RP.Flora.casters || !RP.B.range) return false;
    cast = SM.casters = RP.B.casters(scene, material(T.DoubleSide), material(T.FrontSide)); if (!cast) return false;
    RP.Flora.casters(scene, material(T.FrontSide)); RP.Cars.casters(scene, material(T.DoubleSide)); return true;
  }

  // ------------------------------------------------------------------ which squares
  function code(i, j) { return (i + 4096) * 8192 + j + 4096; }
  function slot(i, j) { return ((j % N + N) % N) * N + (i % N + N) % N; }
  function has(s, i, j) { return s.have[slot(i, j)] === code(i, j); }
  function slide(i0, q) { return Math.abs(q - i0 - N / 2) < 0.8 ? i0 : Math.round(q) - N / 2; }
  SM.follow = function (p) {
    var D = RP.R.sunDir, qx, qz;
    if (!_d.equals(D)) {
      _d.copy(D); kx = D.x / D.y; kz = D.z / D.y; U[0] = kx; U[1] = kz; U[2] = Y1 / LEN; U[3] = 1 / LEN; U[12] = D.y;
      SH.forEach(function (s) { s.have.fill(-1); s.new = true; s.i0 = s.j0 = 1e9; });
    }
    qx = p.x - kx * p.y; qz = p.z - kz * p.y; SH.forEach(function (s) { s.i0 = slide(s.i0, qx / s.w); s.j0 = slide(s.j0, qz / s.w); s.qx = qx; s.qz = qz; });
  };

  SM.repaint = function () { if (SH) SH.forEach(function (s) { s.have.fill(-1); s.new = true; }); };   // (R.repaint)

  // ------------------------------------------------------------------ drawing
  // a box slid down along the rays: does it touch this square?
  function meets(b, x0, z0, x1, z1) {
    var a = b.min, c = b.max; return a.x - Math.max(kx * a.y, kx * c.y) < x1 && c.x - Math.min(kx * a.y, kx * c.y) > x0 && a.z - Math.max(kz * a.y, kz * c.y) < z1 && c.z - Math.min(kz * a.y, kz * c.y) > z0;
  }
  function square(s, i, j) {
    var h = s.w / 2, x = i * s.w + h, z = j * s.w + h, e = s.m * 2, r = RP.R.renderer, c = (i % N + N) % N, d = (j % N + N) % N, l, q, m;
    cam.projectionMatrix.set(1 / h, -kx / h, 0, -x / h, 0, -kz / h, 1 / h, -z / h, 0, -2 / LEN, 0, 1 + 2 * Y0 / LEN, 0, 0, 0, 1);
    for (l = 0; l < cast.length; l++) { m = cast[l]; m.m.none(); if (!m.fine || s === SH[0]) for (q = 0; q < m.L.length; q++) if (meets(m.L[q].box, x - h - e, z - h - e, x + h + e, z + h + e)) m.m.take(m.L[q]); m.m.done(); }
    RP.Flora.cast(x - h - e, z - h - e, x + h + e, z + h + e, kx, kz, s.m); RP.Cars.cast(x - h - e, z - h - e, x + h + e, z + h + e, kx, kz, s.m);
    s.rt.viewport.set(c * s.side, d * s.side, s.side, s.side); s.rt.scissor.copy(s.rt.viewport); r.setRenderTarget(s.rt); r.render(scene, cam); s.have[slot(i, j)] = code(i, j); SM.stats.squares++;
  }
  // the largest part of the window with nothing missing in it: at every gap the side gives way that loses the fewest good squares by it
  function part(s, a) {
    var i, j, k, gap, best, w; a[0] = s.i0; a[1] = s.j0; a[2] = s.i0 + N; a[3] = s.j0 + N;
    function good(x0, z0, x1, z1) { var n = 0, x, z; for (x = x0; x < x1; x++) for (z = z0; z < z1; z++) if (has(s, x, z)) n++; return n; }
    for (;;) {
      gap = null; for (i = a[0]; i < a[2] && !gap; i++) for (j = a[1]; j < a[3]; j++) if (!has(s, i, j)) { gap = [i, j]; break; } if (!gap) return a;
      w = [good(a[0], a[1], gap[0] + 1, a[3]), good(a[0], a[1], a[2], gap[1] + 1), good(gap[0], a[1], a[2], a[3]), good(a[0], gap[1], a[2], a[3])]; best = 0; for (k = 1; k < 4; k++) if (w[k] < w[best]) best = k;
      a[best] = best < 2 ? gap[best] + 1 : gap[best - 2];
    }
  }
  var _a = [0, 0, 0, 0], _t = [];
  SM.draw = function (dt) {
    if (!SH || SH[0].i0 === 1e9 || SH[0].qx == null || !ready()) return;
    var r = RP.R.renderer, I = r.info.render, c0 = I.calls, t0 = I.triangles, was = null, n, i, j, k; _t.length = 0; SM.stats.squares = 0;
    SH.forEach(function (s, o) {
      for (i = s.i0; i < s.i0 + N; i++) for (j = s.j0; j < s.j0 + N; j++) if (!has(s, i, j)) _t.push({ s: s, i: i, j: j, d: o * 1e6 + Math.hypot((i + 0.5) * s.w - s.qx, (j + 0.5) * s.w - s.qz) });
    });
    if (_t.length) {
      was = r.getRenderTarget(); n = _t.length > 2.5 * N ? _t.length : Math.min(SM.EACH, _t.length); _t.sort(function (a, b) { return a.d - b.d; });
      for (k = 0; k < n; k++) square(_t[k].s, _t[k].i, _t[k].j); r.setRenderTarget(was);
    }
    SM.stats.calls = I.calls - c0; SM.stats.tris = I.triangles - t0; SM.wait = _t.length ? _t.length - n : 0;
    SH.forEach(function (s, o) {   // (a new row is let in over half a second, not at a stroke)
      part(s, _a); var R = s.r, g = s.new ? 1e9 : (dt || 0) * s.w * 2, u = 4 + o * 4, w = s.w; s.new = false; for (k = 0; k < 4; k++) _a[k] *= w;
      R[0] = Math.max(_a[0], R[0] - g); R[1] = Math.max(_a[1], R[1] - g); R[2] = Math.min(_a[2], R[2] + g); R[3] = Math.min(_a[3], R[3] + g); if (R[2] <= R[0] || R[3] <= R[1]) { for (k = 0; k < 4; k++) R[k] = _a[k]; }
      U[u] = (R[0] + R[2]) / 2; U[u + 1] = (R[1] + R[3]) / 2; U[u + 2] = 2 / Math.max(0.01, R[2] - R[0] - 2 * s.m); U[u + 3] = 2 / Math.max(0.01, R[3] - R[1] - 2 * s.m);
    });
  };
})();
