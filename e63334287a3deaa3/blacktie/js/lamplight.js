/*
 * Lamplight (RP.Lamps): the light of every lamp, chandelier, candle and string of bulbs at the villa after sunset.
 *
 *   each lamp   is worked out at every pixel from where it hangs (how far, which way the surface faces), so there is a pool of
 *               light under a lantern and a bright patch on the ceiling over a chandelier
 *   the grid    what stands in the way is worked out once, when the first mission at night starts: cells of half a metre over the
 *               house and its grounds (RP.map.lit). Each keeps the four lamps that matter most there, how much of each arrives, and the
 *               light that comes from many sides at once: off walls, floor and ceiling (two bounces, inside the house), from the
 *               strings of bulbs, and from whatever lamps are left over. The house's walls run along the lines between cells, so
 *               nothing shines through them
 *   people      throw a soft shadow away from where most of the light comes from
 *
 * Every lit material reads it (LP.lit, put into three's light chunk by sky.js), so nothing here costs a draw call or a shadow map, and
 * Low has the same light as High, only without the highlights. A new lamp needs K.light(x, y, z, kind, how strong) in its
 * builder and no more.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, LP = RP.Lamps = { ready: false, ms: 0 };
  var MAXL = 36, MAXB = 6, C = 0.5, SMAX = 6;
  // power: how bright a white wall a metre away gets, as the sun's light is measured in R.ATMOS; and where it goes: above 0 more up and
  // down than sideways (a lamp with a shade), below 0 more down than up
  LP.KINDS = { candles: [2.6, -0.45], shade: [1.0, 0.85], desk: [0.8, -1], wall: [1.3, -0.35], street: [4.2, -0.7], hang: [2, -0.6], candle: [0.22, 0], bulb: [1.1, -0.3] };
  LP.colour = [1, 0.60, 0.285]; LP.colour2 = [1, 0.545, 0.225];   // as it leaves a lamp, and after a warm wall has sent it back
  // [0] the grid's corner, and how strong the light is (0: no lamps lit); [1] its cells along x, y, z; [2..37] lamps: where, and power and
  // spread in one number; [38..43] people near the camera: feet, height (0: none)
  LP.U = { value: new Float32Array((2 + MAXL + MAXB) * 4) };
  // three pictures one over the other (along y): how much of each of four lamps arrives; which four; the light from many sides
  // (towards it, how much of it). three copies the textures it finds in a material's uniforms: this one has to stay the same one for all
  var tex = null;
  LP.tex = function () {
    if (!tex) { tex = new T.Data3DTexture(new Uint8Array(4 * 3), 1, 3, 1); tex.format = T.RGBAFormat; tex.type = T.UnsignedByteType; tex.minFilter = tex.magFilter = T.LinearFilter; tex.generateMipmaps = false; tex.unpackAlignment = 1; tex.isTexture = false; tex.needsUpdate = true; }
    return tex;
  };

  LP.GLSL = 'uniform vec4 uLamps[' + (2 + MAXL + MAXB) + ']; uniform highp sampler3D tLamps;';
  // for three's chunk with the lights. full: every lamp has its own highlight
  LP.lit = function (full) {
    var v = function (a) { return 'vec3( ' + a.map(function (x) { return x.toFixed(4); }).join(', ') + ' )'; };
    return [
      '#if defined( USE_FOG ) && defined( RE_Direct ) && defined( RE_IndirectDiffuse )',
      'if ( uLamps[ 0 ].w > 0.0 ) {',
      '\tvec3 lP = cameraPosition + vFogDir, lN = inverseTransformDirection( geometryNormal, viewMatrix ), lQ = uLamps[ 1 ].xyz, lG = ( lP + lN * 0.26 - uLamps[ 0 ].xyz ) * 2.0;',
      '\tif ( all( greaterThan( lG, vec3( 0.0 ) ) ) && all( lessThan( lG, lQ ) ) ) {',
      '\t\tlG.y = clamp( lG.y, 0.5, lQ.y - 0.5 ); vec3 lS = vec3( lQ.x, lQ.y * 3.0, lQ.z );',
      '\t\tvec4 lW = texture( tLamps, lG / lS ), lI = texelFetch( tLamps, ivec3( lG + vec3( 0.0, lQ.y, 0.0 ) ), 0 ) * 255.0, lF = texture( tLamps, ( lG + vec3( 0.0, lQ.y * 2.0, 0.0 ) ) / lS );',
      '\t\tfloat lA = lF.a * lF.a * ' + SMAX.toFixed(1) + '; vec3 lV = lF.rgb * 2.0 - 1.0, lT = lV * lA; vec4 lE = vec4( 0.0 ); vec3 lD[ 4 ];',
      '\t\tfor ( int i = 0; i < 4; i ++ ) {',
      '\t\t\tlD[ i ] = vec3( 0.0, 1.0, 0.0 ); if ( lW[ i ] < 0.004 || lI[ i ] < 0.5 ) continue;',
      '\t\t\tvec4 a = uLamps[ int( lI[ i ] + 1.5 ) ]; vec3 l = a.xyz - lP; float q = dot( l, l ), pw = floor( a.w ) / 256.0, sp = fract( a.w ) * 2.04 - 1.02, wn = clamp( 1.0 - q * q / ( pw * pw * 2500.0 ), 0.0, 1.0 ); l *= inversesqrt( q );',
      '\t\t\tlE[ i ] = pw * lW[ i ] * wn * wn / ( q + 0.05 ) * ( sp > 0.0 ? mix( 1.0, 0.2 + 1.7 * l.y * l.y, sp ) : mix( 1.0, max( 0.75 + 0.75 * l.y, 0.0 ), - sp ) ); lD[ i ] = l; lT += l * lE[ i ];',
      '\t\t}',
      // whoever stands between here and the light: an upright egg, narrower at the feet, softer the further away
      '\t\tfloat lK = 1.0, lL = length( lT ), lZ = lA + lE.x + lE.y + lE.z + lE.w;',
      '\t\tif ( lL > 0.004 ) { vec3 d = lT / lL; for ( int i = ' + (2 + MAXL) + '; i < ' + (2 + MAXL + (full ? MAXB : 3)) + '; i ++ ) { vec4 m = uLamps[ i ]; if ( m.w <= 0.0 ) break; vec3 e = vec3( 0.27, m.w * 0.52, 0.27 ), c = ( lP - m.xyz - vec3( 0.0, m.w * 0.5, 0.0 ) ) / e, w = d / e; float u = - dot( c, w ) / dot( w, w );',
      '\t\t\tif ( u > 0.25 && u < 3.6 ) { c += w * u; float r = dot( c, c ) * mix( 1.9, 0.85, clamp( c.y * 0.6 + 0.5, 0.0, 1.0 ) ); lK *= mix( 1.0, smoothstep( 0.75 - u * 0.2, 1.1 + u * 0.75, r ), smoothstep( 0.25, 0.65, u ) * smoothstep( 3.6, 1.2, u ) ); } }',
      '\t\t\tlK = mix( 1.0, lK, 0.9 * min( 1.0, lL / lZ * 1.25 ) ); }',
      '\t\tfloat lM = PI * uLamps[ 0 ].w * lK;',
      '\t\tirradiance += ' + v(LP.colour2) + ' * ( lM * lA * ( 0.25 * ( 1.0 - min( 1.0, length( lV ) ) ) + max( 0.0, dot( lN, lV ) ) ) );',
      // what shines (tiles, lacquer, brass) mirrors the lit room: the soft light out of the direction it reflects, blurred
      !full ? '' : '#if defined( RE_IndirectSpecular )\n\t\t{ vec3 r = inverseTransformDirection( normalize( mix( reflect( - geometryViewDir, geometryNormal ), geometryNormal, material.roughness * material.roughness ) ), viewMatrix ); radiance += ' + v(LP.colour2) + ' * ( uLamps[ 0 ].w * lK * lA * ( 0.25 * ( 1.0 - min( 1.0, length( lV ) ) ) + max( 0.0, dot( r, lV ) ) ) ); }\n#endif',
      full ?
        '\t\tdirectLight.visible = true; for ( int i = 0; i < 4; i ++ ) if ( lE[ i ] > 0.0008 ) { directLight.color = ' + v(LP.colour) + ' * ( lE[ i ] * lM ); directLight.direction = normalize( mat3( viewMatrix ) * lD[ i ] ); RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }' :
        '\t\tirradiance += ' + v(LP.colour) + ' * ( lM * dot( lE, max( vec4( dot( lN, lD[ 0 ] ), dot( lN, lD[ 1 ] ), dot( lN, lD[ 2 ] ), dot( lN, lD[ 3 ] ) ), 0.0 ) ) );',
      '\t}',
      '}',
      '#endif'].join('\n');
  };

  // ------------------------------------------------------------------ working it out
  // what the shader does with a lamp, for one point: d2 the distance squared, up how far above the point the lamp stands (-1..1)
  function glow(L, d2, up) {
    var w = 1 - d2 * d2 / (L.pw * L.pw * 2500); if (w <= 0) return 0;
    return L.pw * w * w / (d2 + 0.05) * (L.sp > 0 ? 1 + (0.2 + 1.7 * up * up - 1) * L.sp : 1 - (Math.max(0.75 + 0.75 * up, 0) - 1) * L.sp);
  }
  // the boxes near a lamp as plain numbers, those that stand square to the grid first; -> does the lamp's light reach a point? (1, 0)
  function wall(S, L) {
    var A = S.filter(square), Q = S.filter(function (b) { return !square(b); }), n = A.length * 6, m = Q.length * 8, D = new Float64Array(n), E = new Float64Array(m), last = 0, lastE = 0, lx = L.x, ly = L.y, lz = L.z;
    A.forEach(function (b, i) { D.set([b.x - b.ex, b.x + b.ex, b.y0, b.y1, b.z - b.ez, b.z + b.ez], i * 6); }); Q.forEach(function (b, i) { E.set([b.x, b.z, b.c, b.s, b.hx, b.hz, b.y0, b.y1], i * 8); });
    function hit(o, x, y, z, X, Y, Z) {   // (X, Y, Z: one over the way to the lamp)
      var p = (D[o] - x) * X, q = (D[o + 1] - x) * X, t0 = p < q ? p : q, t1 = p < q ? q : p; if (t0 < 0) t0 = 0; if (t1 > 1) t1 = 1; if (t0 >= t1) return false;
      p = (D[o + 4] - z) * Z; q = (D[o + 5] - z) * Z; if (p > q) { if (q > t0) t0 = q; if (p < t1) t1 = p; } else { if (p > t0) t0 = p; if (q < t1) t1 = q; } if (t0 >= t1) return false;
      p = (D[o + 2] - y) * Y; q = (D[o + 3] - y) * Y; if (p > q) { if (q > t0) t0 = q; if (p < t1) t1 = p; } else { if (p > t0) t0 = p; if (q < t1) t1 = q; } return t0 < t1;
    }
    function hitE(o, ax, y, az, dx, Y, dz) {
      var ox = ax - E[o], oz = az - E[o + 1], c = E[o + 2], s = E[o + 3], x = ox * c - oz * s, z = ox * s + oz * c, X = 1 / (dx * c - dz * s), Z = 1 / (dx * s + dz * c), h = E[o + 4], p = (-h - x) * X, q = (h - x) * X, t0 = p < q ? p : q, t1 = p < q ? q : p; if (t0 < 0) t0 = 0; if (t1 > 1) t1 = 1; if (t0 >= t1) return false;
      h = E[o + 5]; p = (-h - z) * Z; q = (h - z) * Z; if (p > q) { if (q > t0) t0 = q; if (p < t1) t1 = p; } else { if (p > t0) t0 = p; if (q < t1) t1 = q; } if (t0 >= t1) return false;
      p = (E[o + 6] - y) * Y; q = (E[o + 7] - y) * Y; if (p > q) { if (q > t0) t0 = q; if (p < t1) t1 = p; } else { if (p > t0) t0 = p; if (q < t1) t1 = q; } return t0 < t1;
    }
    return function (x, y, z) {   // (what was in the way last time is asked first)
      var dx = lx - x || 1e-9, dy = ly - y || 1e-9, dz = lz - z || 1e-9, X = 1 / dx, Y = 1 / dy, Z = 1 / dz, i;
      if (n && hit(last, x, y, z, X, Y, Z) || m && hitE(lastE, x, y, z, dx, Y, dz)) return 0;
      for (i = 0; i < n; i += 6) if (hit(i, x, y, z, X, Y, Z)) { last = i; return 0; }
      for (i = 0; i < m; i += 8) if (hitE(i, x, y, z, dx, Y, dz)) { lastE = i; return 0; }
      return 1;
    };
  }
  function square(b) { return b.ex > 0; }
  function inside(b, x, y, z) { var ox = x - b.x, oz = z - b.z; return y > b.y0 && y < b.y1 && Math.abs(ox * b.c - oz * b.s) < b.hx && Math.abs(ox * b.s + oz * b.c) < b.hz; }
  // marks (with what) the cells of a grid (its corner, the size of its cells h, how many) whose middle is in a box; one just on a face stays open
  function fill(b, what, A, ax, ay, az, h, mx, my, mz) {
    function from(v) { return Math.max(0, Math.ceil(v / h - 0.4999)); } function to(v, m) { return Math.min(m - 1, Math.floor(v / h - 0.5001)); }
    var rx = b.ex || b.r, rz = b.ez || b.r, u0 = from(b.x - rx - ax), u1 = to(b.x + rx - ax, mx), v0 = from(b.y0 - ay), v1 = to(b.y1 - ay, my), w0 = from(b.z - rz - az), w1 = to(b.z + rz - az, mz);
    for (var w = w0; w <= w1; w++) for (var v = v0; v <= v1; v++) { var o = mx * (v + my * w), u; if (b.ex) { if (u0 <= u1) A.fill(what, o + u0, o + u1 + 1); } else for (u = u0; u <= u1; u++) if (inside(b, ax + (u + 0.5) * h, ay + (v + 0.5) * h, az + (w + 0.5) * h)) A[o + u] = what; }
  }
  // g, what all the steps below work on: the grid (corner x, y, z; cells nx, ny, nz; one step along y is NY cells, along z NZ), B the boxes,
  // full (the cell's middle is in something: 1 a wall, 2 something low), under (where the ground is, less a little), S the light at each cell (towards it x, y, z; how
  // much from all sides), off (1: it has its share of the bounce)

  // ---- one lamp: how much of it gets to every cell within its reach (L.V), and how bright it is there (L.E)
  function shine(L, g) {
    var R = Math.sqrt(L.pw * 50), R2 = R * R, X0 = g.x, Y0 = g.y, Z0 = g.z, nx = g.nx, ny = g.ny, nz = g.nz, NY = g.NY, NZ = g.NZ, full = g.full, under = g.under, S = g.S, lx = L.x, ly = L.y, lz = L.z;
    var free = wall(g.B.filter(function (b) { return Math.hypot(b.x - L.x, b.z - L.z) < R + b.r && b.y1 > L.y - R && b.y0 < L.y + R && !inside(b, L.x, L.y, L.z); }).sort(function (a, b) { return Math.hypot(a.x - L.x, a.z - L.z) - a.r - Math.hypot(b.x - L.x, b.z - L.z) + b.r; }), L);
    function lo(v, m) { return Math.max(0, Math.min(m, Math.floor(v / C))); }
    var a0 = lo(lx - R - X0, nx), a1 = lo(lx + R - X0, nx - 1) + 1, b0 = lo(ly - R - Y0, ny), b1 = lo(ly + R - Y0, ny - 1) + 1, c0 = lo(lz - R - Z0, nz), c1 = lo(lz + R - Z0, nz - 1) + 1, w = a1 - a0, h = b1 - b0, dd = c1 - c0, wh = w * h, V = new Float32Array(wh * dd), V2 = new Float32Array(wh * dd), E = L.id ? new Float32Array(wh * dd) : null;
    var e = 0.14, ix, iy, iz, o, v, x, y, z, ex, ey, ez, d, d2, gl, n, k, edge, gr;
    if (!L.id) for (iz = c0 & 1; iz < dd - 1; iz += 2) for (iy = b0 & 1; iy < h - 1; iy += 2) for (ix = a0 & 1; ix < w - 1; ix += 2) {   // (the bulbs: one look for eight cells together, where nothing stands among them. V is one more than what it finds)
      n = ix + a0 + NY * (iy + b0) + NZ * (iz + c0); if (full[n] || full[n + 1] || full[n + NY] || full[n + NY + 1] || full[n + NZ] || full[n + NZ + 1] || full[n + NZ + NY] || full[n + NZ + NY + 1]) continue;
      x = X0 + (ix + a0 + 1) * C; y = Y0 + (iy + b0 + 1) * C; z = Z0 + (iz + c0 + 1) * C; ex = lx - x; ey = ly - y; ez = lz - z; v = 1; if (y > under[ix + a0 + nx * (iz + c0)] && ex * ex + ey * ey + ez * ez < R2) v += free(x, y, z);
      o = ix + w * iy + wh * iz; V[o] = V[o + 1] = V[o + w] = V[o + w + 1] = V[o + wh] = V[o + wh + 1] = V[o + wh + w] = V[o + wh + w + 1] = v;
    }
    for (iz = 0; iz < dd; iz++) { z = Z0 + (iz + c0 + 0.5) * C; ez = lz - z; for (ix = 0; ix < w; ix++) { x = X0 + (ix + a0 + 0.5) * C; ex = lx - x; gr = under[ix + a0 + nx * (iz + c0)]; for (iy = 0; iy < h; iy++) {
      o = ix + w * iy + wh * iz; if (V[o]) { V[o]--; continue; }
      y = Y0 + (iy + b0 + 0.5) * C; ey = ly - y; if (ex * ex + ey * ey + ez * ez > R2 || y < gr || full[ix + a0 + NY * (iy + b0) + NZ * (iz + c0)]) continue; V[o] = free(x, y, z); } } }
    // along the edge of a shadow four looks instead of one: a slanting edge comes out without steps. And the light fades out over the last
    // two metres of the grid, or it would end in a line
    for (iz = 0; iz < dd; iz++) for (iy = 0; iy < h; iy++) for (ix = 0; ix < w; ix++) {
      o = ix + w * iy + wh * iz; v = V[o]; edge = E && ix && iy && iz && ix < w - 1 && iy < h - 1 && iz < dd - 1 && (V[o - 1] !== v || V[o + 1] !== v || V[o - w] !== v || V[o + w] !== v || V[o - wh] !== v || V[o + wh] !== v); if (!v && !edge) continue;
      n = ix + a0 + NY * (iy + b0) + NZ * (iz + c0); x = X0 + (ix + a0 + 0.5) * C; y = Y0 + (iy + b0 + 0.5) * C; z = Z0 + (iz + c0 + 0.5) * C; ex = lx - x; ey = ly - y; ez = lz - z; d2 = ex * ex + ey * ey + ez * ez;
      if (edge) { if (full[n] || d2 > R2 || y < under[ix + a0 + nx * (iz + c0)]) continue; v = (free(x + e, y + e, z + e) + free(x - e, y - e, z + e) + free(x + e, y - e, z - e) + free(x - e, y + e, z - e)) / 4; if (!v) continue; }
      k = (Math.min(ix + a0, nx - 1 - ix - a0, iz + c0, nz - 1 - iz - c0) + 0.5) / 4; if (k < 1) v *= k;
      d = Math.sqrt(d2) || 1e-3; gl = glow(L, d2, ey / d); V2[o] = v; if (E) E[o] = gl; gl *= v; n *= 4; S[n] += ex / d * gl; S[n + 1] += ey / d * gl; S[n + 2] += ez / d * gl; S[n + 3] += gl;
    }
    L.a0 = a0; L.b0 = b0; L.c0 = c0; L.w = w; L.h = h; L.d = dd; L.V = V2; L.E = E;
  }

  // ---- which lamp goes into which of the four places, so that lamps which light the same spots don't share one
  function share(P, Q) {
    var sum = 0, a, b; for (var iz = Math.max(P.c0, Q.c0); iz < Math.min(P.c0 + P.d, Q.c0 + Q.d); iz += 2) for (var iy = Math.max(P.b0, Q.b0); iy < Math.min(P.b0 + P.h, Q.b0 + Q.h); iy += 2) for (var ix = Math.max(P.a0, Q.a0); ix < Math.min(P.a0 + P.w, Q.a0 + Q.w); ix += 2) { a = ix - P.a0 + P.w * (iy - P.b0 + P.h * (iz - P.c0)); b = ix - Q.a0 + Q.w * (iy - Q.b0 + Q.h * (iz - Q.c0)); if (P.V[a] && Q.V[b]) sum += Math.min(P.V[a] * P.E[a], Q.V[b] * Q.E[b]); }
    return sum;
  }
  function slots(few) {
    var F = few.map(function (P) { return few.map(function (Q) { return P.id > Q.id ? share(P, Q) : 0; }); }), of = function (i, j) { return F[i][j] + F[j][i]; }, tot = few.map(function (P, i) { return few.reduce(function (s, Q, j) { return s + of(i, j); }, 0); });
    few.map(function (P, i) { return i; }).sort(function (a, b) { return tot[b] - tot[a]; }).forEach(function (i) { var cost = [0, 0, 0, 0]; few.forEach(function (Q, j) { if (Q.slot != null) cost[Q.slot] += of(i, j); }); few[i].slot = cost.indexOf(Math.min.apply(null, cost)); });
  }

  // ---- the bounce, inside a room: from every cell 24 looks round (its neighbours take the 24 between those, and then they share); what they
  // meet sends back part of the light that falls on it. Three times
  var NR = 24, VX = 0.2, DIR = null;
  function rebound(r, g, bounce) {
    var X0 = g.x, Y0 = g.y, Z0 = g.z, nx = g.nx, ny = g.ny, nz = g.nz, NY = g.NY, NZ = g.NZ, S = g.S, full = g.full, off = g.off, i, j, k, m, p, q, s, t, u, x, y, z, a, D = DIR;
    if (!D) { D = DIR = new Float32Array(NR * 6); for (j = 0; j < 2; j++) for (i = 0; i < NR; i++) { a = i * 2 + j; y = 1 - (a + 0.5) / NR; t = Math.sqrt(1 - y * y); D.set([Math.cos(a * 2.399963) * t, y, Math.sin(a * 2.399963) * t], (j * NR + i) * 3); } }
    // the room in cubes of 0.2 m, their sides on the lines the walls run along: 1 solid, 2 the end of the picture
    var ax = Math.floor((r.x - r.hx - 0.45) / VX) * VX, az = Math.floor((r.z - r.hz - 0.45) / VX) * VX, ay = Math.floor(r.y0 / VX) * VX, mx = Math.ceil((r.hx * 2 + 0.9) / VX) + 1, mz = Math.ceil((r.hz * 2 + 0.9) / VX) + 1, my = Math.floor((r.y1 - 0.06 - ay) / VX) + 1, mxy = mx * my, vox = new Uint8Array(mxy * mz), cells = [], at;
    g.B.forEach(function (b) { fill(b, 1, vox, ax, ay, az, VX, mx, my, mz); });
    for (z = 0; z < mz; z++) for (y = 0; y < my; y++) for (x = 0; x < mx; x++) { u = x + mx * y + mxy * z; if (y === my - 1) vox[u] = 1; else if (!x || !z || !y || x === mx - 1 || z === mz - 1) vox[u] = 2; }   // (the ceiling is drawn, not built)
    function lo(v, m) { return Math.max(0, Math.min(m, Math.floor(v / C))); }
    var i0 = lo(r.x - r.hx - X0, nx - 1), i1 = lo(r.x + r.hx - X0, nx - 1), j0 = lo(r.y0 - Y0, ny - 1), j1 = lo(r.y1 - Y0, ny - 1), k0 = lo(r.z - r.hz - Z0, nz - 1), k1 = lo(r.z + r.hz - Z0, nz - 1), who = new Int32Array(g.N);
    for (k = k0; k <= k1; k++) for (j = j0; j <= j1; j++) { y = Y0 + (j + 0.5) * C; if (y > r.y1 - 0.06 || y < ay + VX) continue; for (i = i0; i <= i1; i++) if (!full[i + NY * j + NZ * k]) { cells.push(i, j, k); u = i + NY * j + NZ * k; off[u] = 1; who[u] = cells.length / 3; } }
    m = cells.length / 3; var hit = new Int32Array(m * NR), dirs = new Uint8Array(m), out = new Float32Array(m * 4), face = new Float32Array(m * 6 + 1), idx = new Int32Array(m), dj, gx, gy, gz, px, py, pz, x0, y0, z0, n, E, l;
    for (k = 0; k < m; k++) {   // which face of which cell each look ends at: six to a cell (along x, y, z; seen from below, from above)
      i = cells[k * 3]; j = cells[k * 3 + 1]; n = cells[k * 3 + 2]; idx[k] = i + NY * j + NZ * n; dirs[k] = (i + j + n & 1) * NR; x0 = (X0 + (i + 0.5) * C - ax) / VX; y0 = (Y0 + (j + 0.5) * C - ay) / VX; z0 = (Z0 + (n + 0.5) * C - az) / VX;
      for (i = 0; i < NR; i++) {
        dj = (dirs[k] + i) * 3; gx = D[dj] * 0.8; gy = D[dj + 1] * 0.8; gz = D[dj + 2] * 0.8; x = x0; y = y0; z = z0; p = k * NR + i; hit[p] = m * 6;
        do { x += gx; y += gy; z += gz; at = vox[(x | 0) + mx * (y | 0) + mxy * (z | 0)]; } while (at === 0); if (at === 2) continue;
        px = x - gx; py = y - gy; pz = z - gz; a = (py | 0) !== (y | 0) && vox[(px | 0) + mx * (y | 0) + mxy * (pz | 0)] ? 1 : (px | 0) !== (x | 0) && vox[(x | 0) + mx * (py | 0) + mxy * (pz | 0)] ? 0 : (pz | 0) !== (z | 0) ? 2 : (py | 0) !== (y | 0) ? 1 : 0;
        for (t = 0; t < 4; t++) { u = who[(((ax + px * VX - X0) / C) | 0) + NY * (((ay + py * VX - Y0) / C) | 0) + NZ * (((az + pz * VX - Z0) / C) | 0)]; if (u) { hit[p] = (u - 1) * 6 + a * 2 + (D[dj + a] > 0 ? 1 : 0); break; } px -= gx; py -= gy; pz -= gz; }
      }
    }
    for (t = 0; t < 3; t++) {
      for (k = 0; k < m; k++) { q = idx[k] * 4; x = S[q] + bounce[q]; y = S[q + 1] + bounce[q + 1]; z = S[q + 2] + bounce[q + 2]; l = 0.25 * Math.max(0, S[q + 3] + bounce[q + 3] - Math.sqrt(x * x + y * y + z * z)); p = k * 6;   // (how much a wall, the floor and the ceiling send back)
        face[p] = 0.52 * (l + Math.max(0, x)); face[p + 1] = 0.52 * (l + Math.max(0, -x)); face[p + 2] = 0.4 * (l + Math.max(0, y)); face[p + 3] = 0.72 * (l + Math.max(0, -y)); face[p + 4] = 0.52 * (l + Math.max(0, z)); face[p + 5] = 0.52 * (l + Math.max(0, -z)); }
      for (k = 0; k < m; k++) { x = 0; y = 0; z = 0; l = 0; for (i = 0, p = k * NR, dj = dirs[k] * 3; i < NR; i++, p++, dj += 3) { E = face[hit[p]]; x += D[dj] * E; y += D[dj + 1] * E; z += D[dj + 2] * E; l += E; } p = k * 4; out[p] = x * 4 / NR; out[p + 1] = y * 4 / NR; out[p + 2] = z * 4 / NR; out[p + 3] = l * 4 / NR; }
      for (k = 0; k < m; k++) { q = idx[k] * 4; p = k * 4; bounce[q] = out[p]; bounce[q + 1] = out[p + 1]; bounce[q + 2] = out[p + 2]; bounce[q + 3] = out[p + 3]; }
    }
    // shared among open cells with nothing between them
    var ST = [1, NY, NZ], c, sg, o;
    for (k = 0; k < m; k++) {
      n = idx[k]; q = n * 4; p = k * 4; x0 = (X0 + (cells[k * 3] + 0.5) * C - ax) / VX; y0 = (Y0 + (cells[k * 3 + 1] + 0.5) * C - ay) / VX; z0 = (Z0 + (cells[k * 3 + 2] + 0.5) * C - az) / VX; out[p] = out[p + 1] = out[p + 2] = out[p + 3] = 0; l = 0;
      for (i = 0; i < 6; i++) { c = i >> 1; sg = i & 1 ? 1 : -1; o = n + sg * ST[c]; if (!who[o]) continue; for (t = 0.8, u = 0; t < 2 && !u; t += 0.85) u = vox[((x0 + (c === 0 ? sg * t : 0)) | 0) + mx * ((y0 + (c === 1 ? sg * t : 0)) | 0) + mxy * ((z0 + (c === 2 ? sg * t : 0)) | 0)]; if (u) continue; l++; for (s = 0; s < 4; s++) out[p + s] += bounce[o * 4 + s]; }
      for (s = 0; s < 4; s++) out[p + s] = l ? out[p + s] / l * 0.5 + bounce[q + s] * 0.5 : bounce[q + s];
    }
    for (k = 0; k < m; k++) for (q = idx[k] * 4, s = 0; s < 4; s++) bounce[q + s] = out[k * 4 + s];
  }

  // ---- into the picture: in each of the four places the strongest lamp a cell sees; everything else goes into the light from many sides
  function best(L, id, sh, br, second, g) { var o = 0, s = L.slot, V = L.V, E = L.E, n, v, i; for (var iz = 0; iz < L.d; iz++) for (var iy = 0; iy < L.h; iy++) { n = (L.a0 + g.NY * (iy + L.b0) + g.NZ * (iz + L.c0)) * 4 + s; for (i = 0; i < L.w; i++, o++, n += 4) if (V[o]) { v = E[o] * V[o]; if (v > br[n]) { second[n] = br[n]; br[n] = v; id[n] = L.id; sh[n] = V[o]; } else if (v > second[n]) second[n] = v; } } }
  function picture(g, few, bounce) {
    var N = g.N, nx = g.nx, ny = g.ny, nz = g.nz, NY = g.NY, NZ = g.NZ, X0 = g.x, Y0 = g.y, Z0 = g.z, S = g.S, off = g.off, full = g.full, id = new Uint8Array(N * 4), sh = new Float32Array(N * 4), br = new Float32Array(N * 4), second = new Float32Array(N * 4), nb = new Int32Array(26), i, j, k, s, n, o, q, w, a, b, c, v, L, x, y, z, d, dir, ix, iy, iz, same;
    few.forEach(function (L) { best(L, id, sh, br, second, g); });
    for (i = 0; i < N * 4; i++) if (second[i]) sh[i] *= M.smooth((1 - second[i] / br[i]) * 1.6);
    for (i = -1, n = 0; i < 2; i++) for (j = -1; j < 2; j++) for (k = -1; k < 2; k++) if (i || j || k) nb[n++] = i + NY * j + NZ * k;
    // a cell nobody lights in one of the four places takes its neighbour's lamp (at nothing), so that the light can run out softly there; and
    // where two lamps meet in one place, both give it up to the light from many sides: no seam between them
    var id2 = id.slice(), sh2 = sh.slice(), top = new Float32Array(N * 4), lit = new Uint8Array(N), key = new Uint32Array(id.buffer), act = new Int32Array(N), rims = new Int32Array(N), na = 0, nr = 0, e1 = new Uint8Array(N), e2 = new Uint8Array(N);
    // (e2: this cell and the eight round it in its own slice see the same four; then the slices before and behind it)
    for (n = 1; n < N - 1; n++) { k = key[n]; if (key[n - 1] === k && key[n + 1] === k) e1[n] = 1; }
    for (n = NY; n < N - NY; n++) if (e1[n] && e1[n - NY] && e1[n + NY]) { k = key[n]; if (key[n - NY] === k && key[n + NY] === k) e2[n] = 1; }
    for (iz = 1; iz < nz - 1; iz++) for (iy = 1; iy < ny - 1; iy++) for (ix = 1, n = 1 + NY * iy + NZ * iz; ix < nx - 1; ix++, n++) {
      if (!S[n * 4 + 3] && !off[n]) continue; if (!lit[n]) { lit[n] = 1; act[na++] = n; }
      same = e2[n] && e2[n - NZ] && e2[n + NZ] && key[n - NZ] === key[n] && key[n + NZ] === key[n]; if (same && key[n]) continue;
      for (i = 0; i < 26; i++) { o = n + nb[i]; if (!lit[o]) { lit[o] = 1; act[na++] = o; } }
      if (same) continue; rims[nr++] = n;
      for (s = 0; s < 4; s++) { q = n * 4 + s; w = sh[q]; if (w) for (i = 0; i < 26; i++) { o = (n + nb[i]) * 4 + s; if (!id[o] && w > top[o]) { top[o] = w; id2[o] = id[q]; } } }
    }
    for (j = 0; j < nr; j++) for (n = rims[j], s = 0; s < 4; s++) if (sh[n * 4 + s]) for (i = 0, a = id2[n * 4 + s]; i < 26; i++) { b = id2[(n + nb[i]) * 4 + s]; if (b && b !== a) { sh2[n * 4 + s] = 0; break; } }
    // what is left for the light from many sides
    var level = LP.level = new Float32Array(N);
    for (j = 0; j < na; j++) {
      n = act[j]; q = n * 4; dir = 0;
      if (S[q + 3]) { ix = n % nx; iz = (n / NZ) | 0; iy = ((n - NZ * iz) / nx) | 0; for (s = 0; s < 4; s++) { w = sh2[q + s]; if (!w) continue; L = few[id2[q + s] - 1]; x = L.x - X0 - (ix + 0.5) * C; y = L.y - Y0 - (iy + 0.5) * C; z = L.z - Z0 - (iz + 0.5) * C; d = Math.sqrt(x * x + y * y + z * z) || 1e-3; v = glow(L, d * d, y / d) * w; dir += v; S[q] -= x / d * v; S[q + 1] -= y / d * v; S[q + 2] -= z / d * v; S[q + 3] = Math.max(0, S[q + 3] - v); } }
      if (off[n]) for (s = 0; s < 4; s++) S[q + s] += bounce[q + s];
      else { v = (dir + S[q + 3]) * 0.16; S[q + 1] -= v * 0.6; S[q + 3] += v; }   // (outside: a little off the ground)
      level[n] = dir + S[q + 3];
    }
    // a cell in a wall or under the ground takes the light of the open ones beside it: a wall that doesn't run along the grid is lit right up to its face
    var data = new Uint8Array(N * 12), u32 = new Uint32Array(data.buffer), S0, S1, S2, S3, o1, o2, o3, thin; for (iz = 0; iz < nz; iz++) u32.fill(0x00808080, (NZ * 3) * iz + NZ * 2, (NZ * 3) * iz + NZ * 3);
    for (j = 0; j < na; j++) {
      n = act[j]; ix = n % nx; iz = (n / NZ) | 0; iy = ((n - NZ * iz) / nx) | 0; q = n * 4; o1 = (ix + nx * iy + NZ * 3 * iz) * 4; o2 = o1 + NZ * 4; o3 = o2 + NZ * 4; S0 = S[q]; S1 = S[q + 1]; S2 = S[q + 2]; S3 = S[q + 3];
      if (full[n] && ix && iy && iz && ix < nx - 1 && iy < ny - 1 && iz < nz - 1) {
        thin = full[n] > 1 ? 0 : !full[n - 1] && !full[n + 1] ? 1 : !full[n - NZ] && !full[n + NZ] ? NZ : 0; S0 = S1 = S2 = S3 = 0;
        if (thin) {   // (a wall that is open on both sides: the darker one, or a lamp would show through)
          a = (n - thin) * 4; b = (n + thin) * 4; o = S[a + 3] < S[b + 3] ? a : b; S0 = S[o]; S1 = S[o + 1]; S2 = S[o + 2]; S3 = S[o + 3]; for (s = 0; s < 4; s++) sh[q + s] = id2[a + s] === id2[q + s] && id2[b + s] === id2[q + s] ? Math.min(sh2[a + s], sh2[b + s]) : 0;
        } else {
          for (i = 0, c = 0; i < 26; i++) { o = n + nb[i]; if (full[o]) continue; c++; o *= 4; S0 += S[o]; S1 += S[o + 1]; S2 += S[o + 2]; S3 += S[o + 3]; for (s = 0; s < 4; s++) if (sh2[o + s] > sh[q + s] && id2[o + s] === id2[q + s]) sh[q + s] = sh2[o + s]; }
          if (c) { S0 /= c; S1 /= c; S2 /= c; S3 /= c; }
        }
      } else for (s = 0; s < 4; s++) sh[q + s] = sh2[q + s];
      for (s = 0; s < 4; s++) { data[o1 + s] = sh[q + s] * 255 + 0.5; data[o2 + s] = id2[q + s]; }
      if (S3 > 1e-6) { data[o3 + 3] = Math.sqrt(Math.min(1, S3 / SMAX)) * 255 + 0.5; data[o3] = M.clamp(S0 / S3, -1, 1) * 127.5 + 128; data[o3 + 1] = M.clamp(S1 / S3, -1, 1) * 127.5 + 128; data[o3 + 2] = M.clamp(S2 / S3, -1, 1) * 127.5 + 128; }
    }
    return data;
  }

  function solve(G) {
    var X0 = G.x, Y0 = G.y, Z0 = G.z, X1 = X0 + G.nx * C, Y1 = Y0 + G.ny * C, Z1 = Z0 + G.nz * C, W = RP.W, N = G.nx * G.ny * G.nz, g = { x: X0, y: Y0, z: Z0, nx: G.nx, ny: G.ny, nz: G.nz, NY: G.nx, NZ: G.nx * G.ny, N: N, full: new Uint8Array(N), off: new Uint8Array(N), S: new Float32Array(N * 4), under: new Float32Array(G.nx * G.nz) }, ix, iz;
    // what light doesn't get through: walls, floors, hedges, furniture; not railings, posts or anything that moves
    g.B = W.boxes.filter(function (b) { return !b.off && !b.dyn && !b.veh && b.kind !== 'railing' && b.kind !== 'balustrade' && b.kind !== 'gate' && !(b.hx < 0.12 && b.hz < 0.12) && b.x + b.hx + b.hz > X0 && b.x - b.hx - b.hz < X1 && b.z + b.hx + b.hz > Z0 && b.z - b.hx - b.hz < Z1 && b.y1 > Y0 && b.y0 < Y1; })
      .map(function (b) { var c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), q = Math.abs(s) < 2e-3 ? 0 : Math.abs(c) < 2e-3 ? 1 : -1; return { x: b.x, z: b.z, y0: b.y0, y1: b.y1, hx: b.hx, hz: b.hz, c: c, s: s, r: Math.hypot(b.hx, b.hz), ex: q < 0 ? 0 : q ? b.hz : b.hx, ez: q < 0 ? 0 : q ? b.hx : b.hz }; });   // (ex, ez: only for one that stands square to the grid)
    g.B.sort(function (a, b) { return a.y1 - a.y0 - b.y1 + b.y0; }).forEach(function (b) { fill(b, b.y1 - b.y0 > 1.5 ? 1 : 2, g.full, X0, Y0, Z0, C, g.nx, g.ny, g.nz); });   // (1 wins: something you can't see over)
    for (iz = 0; iz < g.nz; iz++) for (ix = 0; ix < g.nx; ix++) g.under[ix + g.nx * iz] = W.terrainH(X0 + (ix + 0.5) * C, Z0 + (iz + 0.5) * C) - 0.6;
    var all = RP.map.lamps.filter(function (p) { return p.x > X0 && p.x < X1 && p.z > Z0 && p.z < Z1 && p.y > Y0 && p.y < Y1; }).map(function (p) { var q = LP.KINDS[p.kind] || LP.KINDS.street; return { x: p.x, y: p.y, z: p.z, pw: q[0] * (p.k || 1), sp: q[1], kind: p.kind, id: 0 }; });
    var few = all.filter(function (L) { return L.kind !== 'bulb'; }).sort(function (a, b) { return b.pw - a.pw; }).slice(0, MAXL); few.forEach(function (L, i) { L.id = i + 1; });
    all.forEach(function (L) { shine(L, g); }); slots(few);
    var bounce = new Float32Array(N * 4); (RP.map.rooms || []).filter(function (r) { return !r.lamp && r.x > X0 && r.x < X1 && r.z > Z0 && r.z < Z1 && r.y1 > Y0 && r.y0 < Y1; }).forEach(function (r) { rebound(r, g, bounce); });
    var data = picture(g, few, bounce); few.forEach(function (L) { L.V = L.E = null; });
    return { data: data, lamps: few, boxes: g.B.length };
  }

  // how much lamplight there is at a place (0: none; about 0.3: a well lit room)
  LP.at = function (x, y, z) { var G = RP.map && RP.map.lit; if (!LP.ready || !LP.U.value[3] || !G) return 0; var a = Math.floor((x - G.x) / C), b = Math.floor((y - G.y) / C), c = Math.floor((z - G.z) / C); return a < 0 || b < 0 || c < 0 || a >= G.nx || b >= G.ny || c >= G.nz ? 0 : LP.level[a + G.nx * (b + G.ny * c)]; };

  LP.prepare = function () {   // (once a page; Run.start asks for it behind the loading screen)
    var G = RP.map.lit, U = LP.U.value; if (LP.ready || !G) return; var t0 = performance.now(), r = solve(G), t = LP.tex();
    t.dispose(); t.image = { data: r.data, width: G.nx, height: G.ny * 3, depth: G.nz }; t.needsUpdate = true;
    U[0] = G.x; U[1] = G.y; U[2] = G.z; U[4] = G.nx; U[5] = G.ny; U[6] = G.nz;
    r.lamps.forEach(function (L) { var o = (L.id + 1) * 4; U[o] = L.x; U[o + 1] = L.y; U[o + 2] = L.z; U[o + 3] = Math.floor(L.pw * 256) + (L.sp + 1.02) / 2.04; });
    LP.lamps = r.lamps; LP.ready = true; LP.ms = performance.now() - t0;
  };
  LP.set = function (on) { LP.U.value[3] = on && LP.ready ? 1 : 0; };

  // every frame: who is near enough to throw a shadow that can be seen
  var _n = [];
  LP.frame = function () {
    var U = LP.U.value, o = (2 + MAXL) * 4, i; if (!U[3]) return; var cp = RP.R.camera.position; _n.length = 0;
    function body(e) { if (!e || !e.actor || !e.actor.root || e.vehicle || e.actor.rag || e.gone || e.away) return; var q = e.actor.root.position, d = (q.x - cp.x) * (q.x - cp.x) + (q.z - cp.z) * (q.z - cp.z); if (d < 400 || e === RP.G.player) _n.push({ d: d, e: e }); }
    body(RP.G.player); RP.G.guards.forEach(body); RP.G.civilians.forEach(body); _n.sort(function (a, b) { return a.d - b.d; });
    for (i = 0; i < MAXB; i++, o += 4) { if (!_n[i]) { U[o + 3] = 0; continue; } var a = _n[i].e.actor, q = a.root.position; a.head(_h); U[o] = q.x; U[o + 1] = q.y; U[o + 2] = q.z; U[o + 3] = Math.max(0.6, _h.y - q.y + 0.12); }
  };
  var _h = new T.Vector3();
})();
