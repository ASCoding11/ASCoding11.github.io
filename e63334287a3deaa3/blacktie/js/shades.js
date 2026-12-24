/*
 * The shadows of whoever and whatever moves, worked out instead of drawn (RP.Shades): on land on Low, on water on every quality.
 *
 * Medium and High draw everybody into a sharp shadow map for every picture (render.js). Low can't afford that and has only the kept map of what stands
 * still (sunmap.js), so there every pixel asks the few bodies near it instead: is one of you between me and the sun? A person is thirteen round-ended
 * rods from joint to joint, taken from the skeleton as it stands in this very picture, and one more for a rifle; a car or a launch is up to three boxes. No draw calls, and a true
 * shadow: it runs up steps and walls, moves with every arm and leg, and falls on cars, doors and other people.
 *
 *   how     a body is kept in the sun's own axes (x and y across its rays, z along them). Seen that way it lies flat, so a rod is a distance to a line on
 *           paper, and the edge gets softer the farther the shadow falls. A car's boxes are asked in the car's own axes
 *   who     of all within REACH metres whose shadow can be in the picture, the N nearest; the last ones fade, so nobody's shadow jumps in or out
 *   where   bodyShade() is part of every material's sunShade() on Low (render.js) and of the sea's and the pool's (sea.js). uShade: [0..2] the sun's axes,
 *           then each body's middle and how wide it is across the rays; tShade: a row a body (a texel: how many rods or boxes, which of the two, how much
 *           of the shadow is there; then two a piece)
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, N = 8, REACH = 32, W = 32, SH = RP.Shades = { N: N, REACH: REACH, count: 0 };
  var U = new Float32Array(4 * (3 + N)), D = new Float32Array(W * N * 4), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), c = new T.Vector3(), L = [], pool = [], row = 0, col = 0, wide = 0;
  SH.U = { value: U }; SH.tex = { value: null };
  SH.init = function () { var t = new T.DataTexture(D, W, N, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; t.isTexture = false; SH.tex.value = t; };   // (isTexture: or three.js copies it for every material)
  SH.GLSL = [
    'uniform vec4 uShade[' + (3 + N) + ']; uniform highp sampler2D tShade;',
    'float bodyShade( vec3 p, float own ) {',   // (own: what is closer than this casts nothing here. A few centimetres for the ground under a shoe; a hand for people's own clothes, or every sleeve and back wears the hard outline of its own rod)
    '\tfloat k = 1.0; if ( dot( vFogDir, vFogDir ) > ' + ((REACH + 12) * (REACH + 12)).toFixed(1) + ' ) return k;',
    '\tfor ( int i = 0; i < ' + N + '; i ++ ) {',
    '\t\tvec4 b = uShade[ 3 + i ]; if ( b.w <= 0.0 ) break;',
    '\t\tvec3 d = p - b.xyz, P = vec3( dot( d, uShade[ 0 ].xyz ), dot( d, uShade[ 1 ].xyz ), dot( d, uShade[ 2 ].xyz ) );',
    '\t\tif ( dot( P.xy, P.xy ) > b.w * b.w || P.z > b.w ) continue;',
    '\t\tvec4 h = texelFetch( tShade, ivec2( 0, i ), 0 ); int n = int( h.x ); float m = h.y < 0.5 ? 2.0 : 0.0;',
    '\t\tif ( h.y < 0.5 ) {',   // (rods)
    '\t\t\tfor ( int j = 0; j < n; j ++ ) {',
    '\t\t\t\tvec4 A = texelFetch( tShade, ivec2( 1 + j * 2, i ), 0 ), B = texelFetch( tShade, ivec2( 2 + j * 2, i ), 0 ); vec2 q = P.xy - A.xy, e = B.xy - A.xy;',
    '\t\t\t\tfloat u = clamp( dot( q, e ) / max( dot( e, e ), 1e-5 ), 0.0, 1.0 ), t = mix( A.z, B.z, u ) - P.z;',
    '\t\t\t\tm = min( m, max( ( length( q - e * u ) - mix( A.w, B.w, u ) ) / ( 0.014 + 0.015 * max( t, 0.0 ) ), 1.0 - 2.0 * smoothstep( own, own * 3.0, t ) ) );',
    '\t\t\t}',
    '\t\t\tm = 1.0 - smoothstep( -1.0, 1.0, m );',
    '\t\t} else {',
    '\t\t\tvec4 x = texelFetch( tShade, ivec2( 1, i ), 0 ), y = texelFetch( tShade, ivec2( 2, i ), 0 ), z = texelFetch( tShade, ivec2( 3, i ), 0 ); vec3 o = vec3( dot( x.xyz, d ), dot( y.xyz, d ), dot( z.xyz, d ) ), w = 1.0 / vec3( x.w, y.w, z.w );',
    '\t\t\tfor ( int j = 0; j < n; j ++ ) {',
    '\t\t\t\tvec3 a = ( texelFetch( tShade, ivec2( 4 + j * 2, i ), 0 ).xyz - o ) * w, f = abs( texelFetch( tShade, ivec2( 5 + j * 2, i ), 0 ).xyz * w ), lo = a - f, hi = a + f;',
    '\t\t\t\tfloat s = max( lo.x, max( lo.y, lo.z ) ); if ( s > 0.0 ) m = max( m, min( hi.x, min( hi.y, hi.z ) ) - s );',   // (how far the ray runs through the box; what lies inside it is the car itself)
    '\t\t\t}',
    '\t\t\tm = smoothstep( 0.1, 0.42, m );',
    '\t\t}',
    '\t\tk *= 1.0 - m * h.z;',
    '\t}',
    '\treturn k;',
    '}'].join('\n');

  // ------------------------------------------------------------------ writing a body down
  function texel(a, b, d, e) { var o = (row * W + col++) * 4; D[o] = a; D[o + 1] = b; D[o + 2] = d; D[o + 3] = e; }
  function end(x, y, z, r) { x -= c.x; y -= c.y; z -= c.z; var u = x * X.x + y * X.y + z * X.z, v = x * Y.x + y * Y.y + z * Y.z; wide = Math.max(wide, Math.sqrt(u * u + v * v) + r); texel(u, v, x * Z.x + y * Z.y + z * Z.z, r); }
  function head(kind, n, k) { var o = row * W * 4; D[o] = n; D[o + 1] = kind; D[o + 2] = k; o = 12 + row * 4; U[o] = c.x; U[o + 1] = c.y; U[o + 2] = c.z; U[o + 3] = wide + 0.2; row++; }   // (0.2: the soft edge)
  // from joint to joint, and how thick at both ends
  var RODS = [['pelvis', 0.16, 'spine_03', 0.155], ['neck_01', 0.07, 'Head', 0.115], ['upperarm_l', 0.075, 'upperarm_r', 0.075]], BULK = { sentry: 1.14, sentry2: 1.14, marksman: 1.14, elite: 1.18, enforcer: 1.24 };   // (BULK: vests and helmets)
  ['_l', '_r'].forEach(function (s) { RODS.push(['upperarm' + s, 0.062, 'lowerarm' + s, 0.05], ['lowerarm' + s, 0.05, 'middle_01' + s, 0.042], ['thigh' + s, 0.098, 'calf' + s, 0.074], ['calf' + s, 0.074, 'foot' + s, 0.058], ['foot' + s, 0.055, 'ball' + s, 0.05]); });
  function person(a, k) {
    a.root.updateMatrixWorld(); var B = a.bones, big = BULK[a.body] || 1, p = B.pelvis.matrixWorld.elements, h = a.held, u = h && h.parent && h.visible && h.userData, n = RODS.length, i, e, f, l; c.set(p[12], p[13], p[14]); col = 1; wide = 0;
    for (i = 0; i < RODS.length; i++) {
      var R = RODS[i]; e = B[R[0]].matrixWorld.elements; f = B[R[2]].matrixWorld.elements; l = i === 1 ? 0.1 / (Math.hypot(f[12] - e[12], f[13] - e[13], f[14] - e[14]) || 1) : 0;   // (the head's middle lies beyond its joint)
      end(e[12], e[13], e[14], R[1] * big); end(f[12] + (f[12] - e[12]) * l, f[13] + (f[13] - e[13]) * l, f[14] + (f[14] - e[14]) * l, R[3] * big);
    }
    if (u && u.muzzle && !u.oneHand) { e = h.matrixWorld.elements; f = u.muzzle.matrixWorld.elements; l = -0.9 * (u.butt || 0.28); end(e[12] + e[8] * l, e[13] + e[9] * l, e[14] + e[10] * l, 0.045); end(f[12], f[13], f[14], 0.022); n++; }   // (a long gun in the hands)
    head(0, n, k);
  }
  function boxes(g, B, k) {
    g.updateMatrixWorld(); var e = g.matrixWorld.elements, i, w, b; c.set(e[12], e[13], e[14]); col = 1; wide = 0;
    for (i = 0; i < 12; i += 4) { w = e[i] * Z.x + e[i + 1] * Z.y + e[i + 2] * Z.z; texel(e[i], e[i + 1], e[i + 2], Math.abs(w) < 1e-4 ? 1e-4 : w); }
    for (i = 0; i < B.length; i++) { b = B[i]; texel(b[0], b[1], b[2], 0); texel(b[3], b[4], b[5], 0); wide = Math.max(wide, Math.hypot(Math.abs(b[0]) + b[3], Math.abs(b[1]) + b[4], Math.abs(b[2]) + b[5])); }
    head(1, B.length, k);
  }
  // a car's boxes, from its simplest shape: up to the windows, the lower half of the windows, the roof (an open one: only the first)
  var BOX = {};
  function outline(type, open) {
    if (BOX[type]) return BOX[type]; var P = RP.Cars.far(type, '#808080').geometry.attributes.position.array, top = 0, i, j, a, b, out = [];
    for (i = 1; i < P.length; i += 3) top = Math.max(top, P[i]);
    var cut = open ? [0.16, top * 0.72] : [0.16, top * 0.6, top * 0.8, top + 0.01];
    for (j = 0; j + 1 < cut.length; j++) {
      a = [1e9, 1e9]; b = [-1e9, -1e9];
      for (i = 0; i < P.length; i += 3) if (P[i + 1] >= (j ? cut[j] + 0.03 : -1) && P[i + 1] <= cut[j + 1]) { a[0] = Math.min(a[0], P[i]); a[1] = Math.min(a[1], P[i + 2]); b[0] = Math.max(b[0], P[i]); b[1] = Math.max(b[1], P[i + 2]); }
      if (b[0] > a[0]) out.push([(a[0] + b[0]) / 2, (cut[j] + cut[j + 1]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / 2 - 0.03, (cut[j + 1] - cut[j]) / 2, (b[1] - a[1]) / 2 - 0.03]);
    }
    return (BOX[type] = out);
  }

  // ------------------------------------------------------------------ who throws one in this picture
  var R = RP.R, fr = new T.Frustum(), pm = new T.Matrix4(), ball = new T.Sphere();
  function near(a, b) { return a.d - b.d; }
  function take(o, car, p, r, first) {   // (a body of size r standing at p; first: before all others)
    var q = R.camera.position, d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) - r, l = 3.2 / Math.max(Z.y, 0.2), i, e; if (d > REACH) return;
    for (i = 0; i < 5; i++) { ball.center.set(p.x - Z.x * l * i / 4, p.y + 0.9 - Z.y * l * i / 4, p.z - Z.z * l * i / 4); ball.radius = r + l / 8; if (fr.intersectsSphere(ball)) break; } if (i === 5) return;   // (nowhere along it is it in the picture)
    e = pool[L.length] || (pool[L.length] = {}); e.o = o; e.car = car; e.d = first ? d - 1e3 : d; L.push(e);
  }
  SH.frame = function () {
    var G = RP.G, E = G && G.ents || [], V = RP.Vehicles && RP.Vehicles.list || [], s = R.sunDir, cam = R.camera, i, e, v, k, me = G && G.player; L.length = 0;
    Z.copy(s); X.set(s.z, 0, -s.x).normalize(); Y.crossVectors(Z, X); U[0] = X.x; U[1] = X.y; U[2] = X.z; U[4] = Y.x; U[5] = Y.y; U[6] = Y.z; U[8] = Z.x; U[9] = Z.y; U[10] = Z.z;
    cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (i = 0; i < E.length; i++) { e = E[i]; v = e.vehicle; if (!e.actor || e.ghost || !e.actor.bones || (v && !v.ty.open && !v.ty.water) || (e !== me && !e.actor.root.visible)) continue; take(e.actor, false, e.actor.root.position, 1.1, e === me); }
    for (i = 0; i < V.length; i++) { e = V[i]; if (e.g && (e.g.visible || e.driver && e.driver === me)) take(e, true, e.g.position, 2.4, e.driver && e.driver === me); }
    L.sort(near); var n = Math.min(N, L.length), far = L.length > N ? Math.max(L[N].d, 0) : REACH;
    row = 0; for (i = 0; i < n; i++) { e = L[i]; k = M.smooth((far - e.d) / 2.5); if (k <= 0) continue; if (e.car) boxes(e.o.g, outline(e.o.type, e.o.ty.open), k); else person(e.o, k); }
    SH.count = row; for (i = row; i < N; i++) U[12 + i * 4 + 3] = 0; SH.tex.value.needsUpdate = true;
  };
})();
