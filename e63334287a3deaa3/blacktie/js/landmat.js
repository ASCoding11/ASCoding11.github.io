/*
 * The land's surface (RP.Land): RP.mat.land, the one material for the ground, the cliffs, the hills beyond the map, the
 * lids over the tunnels and the loose rocks (instanced, see rocks.js). Everything on it is a photograph from RP.Scans,
 * laid on in world space, so neighbouring meshes and different levels of detail always match.
 *
 *   steep faces   limestone: three scans of rock, 20 m, 8 m and 2 m to a tile (the last only near the camera), each
 *                 divided by its average and multiplied together, laid on the sides of the world so nothing smears down
 *                 a cliff. Dark water stains, ochre patches, a wet band at the sea. Where the map asks for walls (the
 *                 lemon terraces) the steep faces are dry-stone instead.
 *   the rest      stony soil, dry meadow, watered lawn or beach pebbles, whichever the map asks for, blended by their
 *                 own heights (grass grows out of the low places between stones, not in a smooth fade)
 *   paved         squares, lay-bys and the ground between houses: setts, flagstones, asphalt, earth in their joints
 *   far away      the hillsides' scrub: round clumps with their own light and shade, where the real bushes stop
 *
 * What lies where comes from textures with a texel per heightfield cell (2 m), made by RP.Land.set(land) from
 * land.colour(x, z, h, slope, out, outer), which fills out = [r, g, b, plants, drystone, lawn, beach, setts, flags,
 * asphalt]: a tint around 1, then amounts from 0 to 1. The last three are paving, by how far inside its edge a point
 * lies: a half on the edge itself, an eighth more or less to the metre (roads.js, K.pave). Meshes carry `aCol`: a tint (as square roots, halved) and in alpha the plants,
 * or 255: a mesh with its own normals and tint (tunnel lids), or 252: a loose rock.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, D = RP.Land = {}, SC = RP.Scans;
  RP.mat = RP.mat || {};
  var U = D.U = { tLandN: { value: null }, tLandC: { value: null }, tLandS: { value: null }, tLandP: { value: null }, uLB: { value: new T.Vector4(0, 0, 1, 1) } };
  // average colours (linear), from photographs of the coast: the scans only bring the variation round these
  var LIME = [0.30, 0.282, 0.248], EARTH = [0.255, 0.215, 0.155], GRASS = [0.105, 0.118, 0.044], STRAW = [0.275, 0.225, 0.115], LAWN = [0.072, 0.1, 0.026],
    PEBBLE = [0.30, 0.282, 0.25], WALL = [0.33, 0.295, 0.23], SCRUB = [0.058, 0.074, 0.028];
  D.TONES = { EARTH: EARTH, GRASS: GRASS, STRAW: STRAW, SCRUB: SCRUB, LAWN: LAWN };   // (maptex.js lays the same ground on built things, grass.js grows blades in these colours)

  D.build = function () {
    if (RP.mat.land) return;
    var LOW = RP.R.qname === 'low', land = RP.mat.land = new T.MeshStandardMaterial({ roughness: 0.95 });
    function v3(a) { return 'vec3(' + a.map(function (v) { return v.toFixed(4); }).join(', ') + ')'; }
    // a layer over its own average, times a colour
    function g(name, c) { return v3(SC.gain(name, c[0], c[1], c[2])); }
    var ONE = [1, 1, 1], inv = function (name, k) { return ((k || 1) / SC.size(name)).toFixed(5); };
    land.onBeforeCompile = function (sh) {
      for (var u in U) sh.uniforms[u] = U[u];
      sh.uniforms.uSA = SC.uSA; sh.uniforms.uSB = SC.uSB;
      sh.vertexShader = 'attribute vec4 aCol; varying vec3 vWP; varying vec4 vVC; varying vec3 vVN;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'vec4 lwp = vec4(transformed, 1.0); vVN = normal; vVC = aCol;',
          '#ifdef USE_INSTANCING',
          'lwp = instanceMatrix * lwp; { mat3 im = mat3(instanceMatrix); vVN = im * (normal / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))); }',
          '#endif',
          'vWP = (modelMatrix * lwp).xyz;'
        ].join('\n'));
      sh.fragmentShader = [
        'uniform sampler2D tLandN; uniform sampler2D tLandC; uniform sampler2D tLandS; uniform sampler2D tLandP; uniform vec4 uLB;',
        SC.glsl(),
        'varying vec3 vWP; varying vec4 vVC; varying vec3 vVN;',
        'float lHash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
        'float lNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(lHash(i), lHash(i+vec2(1.,0.)), f.x), mix(lHash(i+vec2(0.,1.)), lHash(i+vec2(1.,1.)), f.x), f.y); }',
        'vec3 lWN = vec3(0.0, 1.0, 0.0), lDx, lDy, lBw, lOff = vec3(0.0); float lRo = 0.95;',
        '#define lWall(k, o) mix(lNoise(wA * (k) + (o)), lNoise(wB * (k) + (o)), wz)',
        // a layer laid on the sides of the world that this surface faces: rgb colour, a height. Its relief goes into
        // `off` (a push on the world normal), its roughness into `ro`. soft: above 1 blurs it
        'vec4 lSide(float layer, float k, inout vec3 off, inout float ro, float amt, float soft) {',
        '  vec3 gx = lDx * soft, gy = lDy * soft;',
        '  vec4 c = vec4(0.0);',
        '  if (lBw.x > 0.0) { vec3 t = vec3(vWP.zy * k, layer); vec2 a = gx.zy * k, b = gy.zy * k; c += textureGrad(uSA, t, a, b) * lBw.x;',
        LOW ? '' : '    vec3 n = textureGrad(uSB, t, a, b).xyz; off += vec3(0.0, n.y * 2.0 - 1.0, n.x * 2.0 - 1.0) * (lBw.x * amt); ro += n.z * lBw.x;',
        '  }',
        '  if (lBw.z > 0.0) { vec3 t = vec3(vWP.xy * k + 0.37, layer); vec2 a = gx.xy * k, b = gy.xy * k; c += textureGrad(uSA, t, a, b) * lBw.z;',
        LOW ? '' : '    vec3 n = textureGrad(uSB, t, a, b).xyz; off += vec3(n.x * 2.0 - 1.0, n.y * 2.0 - 1.0, 0.0) * (lBw.z * amt); ro += n.z * lBw.z;',
        '  }',
        '  if (lBw.y > 0.0) { vec3 t = vec3(vWP.xz * k + 0.71, layer); vec2 a = gx.xz * k, b = gy.xz * k; c += textureGrad(uSA, t, a, b) * lBw.y;',
        LOW ? '' : '    vec3 n = textureGrad(uSB, t, a, b).xyz; off += vec3(n.x * 2.0 - 1.0, 0.0, n.y * 2.0 - 1.0) * (lBw.y * amt); ro += n.z * lBw.y;',
        '  }',
        '  return c;',
        '}',
        // a layer laid on from above
        'vec4 lTop(float layer, vec2 k, inout vec3 off, inout float ro, float amt) {',
        '  vec3 t = vec3(vWP.xz * k, layer); vec2 a = lDx.xz * k, b = lDy.xz * k;',
        LOW ? '' : '  vec3 n = textureGrad(uSB, t, a, b).xyz; off += vec3(n.x * 2.0 - 1.0, 0.0, n.y * 2.0 - 1.0) * amt; ro += n.z;',
        '  return textureGrad(uSA, t, a, b);',
        '}',
        // Low has no relief pictures: there how light a texel is stands in for how proud it is (scans.js), and three looks at a
        // layer give its relief. On the one side of the world that the surface faces most; deep: metres from dark to light
        LOW ? [
          'vec4 lRise(float layer, float k, float deep, inout vec3 off) {',
          '  vec3 u, v = vec3(0.0, 1.0, 0.0); vec2 p, a, b;',
          '  if (lBw.x > lBw.y && lBw.x > lBw.z) { p = vWP.zy * k; a = lDx.zy * k; b = lDy.zy * k; u = vec3(0.0, 0.0, 1.0); }',
          '  else if (lBw.z > lBw.y) { p = vWP.xy * k + 0.37; a = lDx.xy * k; b = lDy.xy * k; u = vec3(1.0, 0.0, 0.0); }',
          '  else { p = vWP.xz * k + 0.71; a = lDx.xz * k; b = lDy.xz * k; u = vec3(1.0, 0.0, 0.0); v = vec3(0.0, 0.0, 1.0); }',
          '  float e = max(0.003, 0.7 * (length(a) + length(b))); vec4 c = textureGrad(uSA, vec3(p, layer), a, b);',
          '  vec2 g = vec2(textureGrad(uSA, vec3(p + vec2(e, 0.0), layer), a, b).a, textureGrad(uSA, vec3(p + vec2(0.0, e), layer), a, b).a) - c.a;',
          '  g *= deep * k / e; off -= (u * g.x + v * g.y) / max(1.0, length(g) * 1.2);',
          '  return c;',
          '}'
        ].join('\n') : ''
      ].join('\n') + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', [
          'lDx = dFdx(vWP); lDy = dFdy(vWP);',
          'vec2 luv = (vWP.xz - uLB.xy) / uLB.zw;',
          'float lRk = step(0.98, vVC.a) * (1.0 - step(0.995, vVC.a));',   // a loose rock
          'float inB = step(0.0, luv.x) * step(luv.x, 1.0) * step(0.0, luv.y) * step(luv.y, 1.0) * (1.0 - step(0.98, vVC.a));',
          'vec4 lc = texture2D(tLandC, luv), ls = texture2D(tLandS, luv) * inB; vec3 lnn = textureLod(tLandN, luv, 0.0).xyz * 2.0 - 1.0;',
          // (a high wall is only a cell or two wide on that picture, and every dent of the grid would run down all of it as a
          // flute: there the wall takes the way it faces from the ground around, and its relief from the rock)
          '{ float wk = smoothstep(0.45, 0.72, 1.0 - lnn.y) * 0.9; if (wk > 0.0) { vec2 lw = textureLod(tLandN, luv, 2.7).xz * 2.0 - 1.0; float ll = length(lw); if (ll > 0.05) lnn = normalize(mix(lnn, vec3(lw.x / ll * length(lnn.xz), lnn.y, lw.y / ll * length(lnn.xz)), wk)); } }',
          'lWN = normalize(mix(normalize(vVN), lnn, inB));',
          'vec3 lTint = mix(vVC.rgb * vVC.rgb, lc.rgb, inB) * 2.0; float lVeg = mix(vVC.a > 0.98 ? 0.55 : vVC.a, lc.a, inB);',
          'float camD = length(vWP - cameraPosition), slp = 1.0 - lWN.y;',
          'float big = lNoise(vWP.xz * 0.011) * 0.6 + lNoise(vWP.xz * 0.037 + 7.0) * 0.4;',
          // which sides of the world the rock is laid on from: chosen by the face really drawn here, or it would smear (the
          // normal picture keeps narrow cliffs steeper than the mesh, and a scanned rock's normals are smoothed)
          'vec3 lFn = cross(lDx, lDy); lFn = mix(normalize(vVN), lFn / max(length(lFn), 1e-9), (1.0 - smoothstep(90.0, 160.0, camD)) * step(1e-9, length(lFn)));',
          'lBw = pow(abs(normalize(lFn)), vec3(5.0)); lBw = max(lBw / (lBw.x + lBw.y + lBw.z) - 0.06, 0.0); lBw /= lBw.x + lBw.y + lBw.z;',
          // (where the ground is paved, a bank is a stone revetment long before open ground would turn to rock)
          'vec3 lp = texture2D(tLandP, luv).xyz * inB; float pv = max(lp.x, max(lp.y, lp.z));',
          'float st0 = slp + (big - 0.5) * 0.16 + lRk * 2.0 + 0.2 * smoothstep(0.4, 0.6, pv);',
          'vec3 gcol = vec3(0.0), rcol = vec3(0.0), gOff = vec3(0.0), rOff = vec3(0.0); float gRo = 0.0, rRo = 0.0, gH = 0.5, rH = 0.5;',

          // ---- the ground from above
          'if (st0 < 0.62) {',
          '  float vm = 0.0; vec3 ro3 = vec3(0.0), oA = vec3(0.0), oB = vec3(0.0); float rA = 0.0, rB = 0.0;',
          // which two kinds meet here: beach and lawn cover the rest where the map has them
          '  vec4 a; vec3 ca, cb; float hb;',
          '  if (ls.b > 0.5) { a = lTop(SCAN_pebbles, vec2(' + inv('pebbles') + '), oA, rA, 1.1); ca = a.rgb * ' + g('pebbles', PEBBLE) + ';',
          //   finer shingle higher up the beach, in drifts
          '    float sh = smoothstep(0.35, 0.7, lNoise(vWP.xz * 0.21) * 0.7 + lNoise(vWP.xz * 0.9 + 3.0) * 0.3);',
          '    vec3 oC = vec3(0.0); float rC = 0.0; vec4 f = lTop(SCAN_scree, vec2(' + inv('scree', 1.7) + '), oC, rC, 0.8); ca = mix(ca, f.rgb * ' + g('scree', [0.31, 0.28, 0.23]) + ', sh * 0.75); oA = mix(oA, oC, sh * 0.75); rA = mix(rA, rC, sh * 0.75); }',
          '  else { a = lTop(SCAN_scree, vec2(' + inv('scree') + '), oA, rA, 1.0); ca = a.rgb * ' + g('scree', EARTH) + '; }',
          '  if (ls.g > 0.5) { vec4 b = lTop(SCAN_lawn, vec2(' + inv('lawn') + '), oB, rB, 0.9); cb = b.rgb * ' + g('lawn', LAWN) + '; hb = b.a;',
          //   a mown lawn still has its drier and thicker places
          '    cb *= mix(vec3(1.32, 1.12, 0.92), vec3(0.8, 0.92, 0.86), smoothstep(0.25, 0.75, lNoise(vWP.xz * 0.19) * 0.6 + lNoise(vWP.xz * 0.61 + 5.0) * 0.4))' + (LOW ? ' * 0.74' : '') + '; rB = 0.85; }',
          '  else { vec4 b = lTop(SCAN_meadow, vec2(' + inv('meadow') + '), oB, rB, 1.1); hb = b.a;',
          '    float dry = smoothstep(0.25, 0.8, big * 0.55 + lNoise(vWP.xz * 0.23 + 13.0) * 0.45 + (0.5 - lVeg) * 0.5);',
          '    vec3 mr = b.rgb * ' + g('meadow', ONE) + '; mr = mix(vec3(dot(mr, vec3(0.33))), mr, 0.6); cb = mr * mix(' + v3(GRASS) + ', ' + v3(STRAW) + ', dry); rB = rB * 0.4 + 0.65; }',
          '  float pat = lNoise(vWP.xz * 0.16 + 2.0) * 0.6 + lNoise(vWP.xz * 0.71) * 0.4;',
          '  vm = lVeg * 1.5 - 0.42 + (pat - 0.5) * 0.9 + (hb - a.a) * 0.55; if (ls.g > 0.5) vm = 1.0; if (ls.b > 0.5) vm = lVeg * 2.0 - 1.2;',
          '  vm = smoothstep(0.0, 0.34, vm);',
          LOW ? '' : '  cb *= 1.0 - 0.34 * (1.0 - smoothstep(2.5, mix(22.0, 12.0, ls.g), camD));',   // (in the shade between the blades that stand here: grass.js)
          '  gcol = mix(ca, cb, vm); gOff = mix(oA, oB, vm); gRo = mix(rA, rB, vm); gH = mix(a.a, hb, vm);',
          // a photograph of soil fifty metres across over everything, so the tiles never show
          '  gcol *= mix(1.0, textureGrad(uSA, vec3(vWP.zx * 0.021, SCAN_scree), lDx.zx * 0.021, lDy.zx * 0.021).g * ' + (1 / SC.L[SC.id.scree][3]).toFixed(4) + ', ls.g > 0.5 ? 0.18 : 0.42);',
          // the scrub on far hillsides: round clumps two or three metres across, dark between them (a photograph of
          // pebbles, thirty times too big, has just the shapes, the light and the shade)
          '  float fk = smoothstep(45.0, 150.0, camD) * smoothstep(0.35, 0.75, lVeg) * (1.0 - ls.g) * (1.0 - ls.b);',
          '  if (fk > 0.0) { vec3 oS = vec3(0.0); float rS = 0.0; vec4 s = lTop(SCAN_pebbles, vec2(0.0148), oS, rS, 0.85);',
          '    float cl = smoothstep(0.12, 0.3, s.a - 0.36 * smoothstep(0.35, 0.8, lNoise(vWP.xz * 0.05 + 4.0))); float hue = lNoise(vWP.xz * 0.33);',
          '    vec3 sc = ' + v3(SCRUB) + ' * (0.45 + 1.5 * s.a) * mix(vec3(0.82, 1.0, 0.95), vec3(1.5, 1.22, 0.9), hue * hue);',
          '    gcol = mix(gcol, mix(gcol * 0.8, sc, cl), fk); gOff = mix(gOff, oS, cl * fk); gRo = mix(gRo, 0.95, fk); }',
          // paving. Its edge is where the earth beside it has crept over the stones; pd: metres inside it
          '  if (pv > 0.3) {',
          '    float pd = (pv - 0.5) * 8.0 + (lNoise(vWP.xz * 0.9 + 3.0) - 0.5) * 0.7 + (lNoise(vWP.xz * 3.3) - 0.5) * 0.25, rP = 0.0; vec3 oP = vec3(0.0), cp; vec4 p;',
          '    if (lp.x >= lp.y && lp.x >= lp.z) { p = lTop(SCAN_setts, vec2(' + inv('setts') + '), oP, rP, 2.6); cp = p.rgb * ' + g('setts', [0.19, 0.178, 0.16]) + '; rP *= 0.75; }',
          '    else if (lp.y >= lp.z) { p = lTop(SCAN_flags, vec2(' + inv('flags') + '), oP, rP, 1.9); cp = p.rgb * ' + g('flags', [0.33, 0.305, 0.26]) + '; rP *= 0.92; }',
          '    else { p = lTop(SCAN_asphalt, vec2(' + inv('asphalt') + '), oP, rP, 1.5); cp = p.rgb * ' + g('asphalt', [0.165, 0.157, 0.144]) + '; float op = lNoise(vWP.xz * 0.55 + 17.0); cp *= 1.0 - 0.35 * smoothstep(0.62, 0.9, op); }',
          '    cp *= mix(1.0, textureGrad(uSA, vec3(vWP.zx * 0.09, SCAN_aged), lDx.zx * 0.09, lDy.zx * 0.09).g * ' + (1 / SC.L[SC.id.aged][3]).toFixed(4) + ', 0.45);',
          '    float pm = smoothstep(-0.1, 0.32, pd + (p.a - gH) * 0.9);',
          '    gcol = mix(gcol, cp, pm); gOff = mix(gOff, oP, pm); gRo = mix(gRo, rP, pm); gH = mix(gH, p.a, pm);',
          '  }',
          '}',

          // ---- rock
          'if (st0 > 0.22) {',
          // close up the two big scans are only blurs of a few texels, so there they fade to a broad change of tone and the
          // small one takes over, twice: at its own size and again at a quarter of it
          '  float nr = 1.0 - smoothstep(4.0, 26.0, camD);',
          '  vec4 a = lSide(SCAN_cliff, ' + inv('cliff') + ', rOff, rRo, 1.3 * (1.0 - 0.8 * nr), 1.0 + 7.0 * nr);',
          // from far off that scan is only a row of dots: there it gives way to itself four times the size
          '  { float fr = smoothstep(200.0, 480.0, camD) * 0.85; if (fr > 0.0) { vec3 o2 = vec3(0.0); float ro2 = 0.0; vec4 a2 = lSide(SCAN_cliff, ' + inv('cliff', 0.23) + ', o2, ro2, 1.5, 1.0); a = mix(a, a2, fr); rOff = mix(rOff, o2, fr); rRo = mix(rRo, ro2, fr); } }',
          '  rcol = pow(a.rgb * ' + g('cliff', ONE) + ', vec3(0.72)); rcol = mix(vec3(dot(rcol, vec3(0.33))), rcol, 0.7) * ' + v3(LIME) + '; rH = a.a;',
          '  float side = smoothstep(0.35, 0.8, slp), wz = lBw.x / max(lBw.x + lBw.z, 1e-3); vec2 wA = vWP.xy, wB = vWP.zy + vec2(40.0, 0.0);',   // the two ways a wall can run
          LOW ? '  if (camD > 30.0 && camD < 320.0) { vec3 o1 = vec3(0.0); lRise(SCAN_cliff, ' + inv('cliff') + ', 2.2, o1); rOff += o1 * smoothstep(30.0, 70.0, camD) * (1.0 - smoothstep(200.0, 320.0, camD)); }' : '',
          LOW ? '  if (camD < 90.0) { float ck = 1.0 - smoothstep(40.0, 90.0, camD); vec3 o1 = vec3(0.0); vec4 b = lRise(SCAN_crag, ' + inv('crag') + ', 0.5, o1); rOff += o1 * ck;' : '',
          LOW ? '    vec3 r8 = b.rgb * ' + g('crag', ONE) + '; r8 = mix(vec3(dot(r8, vec3(0.33))), r8, 0.35); rcol *= mix(vec3(1.0), 0.5 + 0.5 * r8, ck); }' : '',
          LOW ? '  if (camD < 24.0) { float ck = 1.0 - smoothstep(10.0, 24.0, camD); vec3 o1 = vec3(0.0); vec4 b = lRise(SCAN_rock, ' + inv('rock') + ', 0.055, o1); rOff += o1 * ck; rcol *= mix(vec3(1.0), 0.45 + 0.55 * b.rgb * ' + g('rock', ONE) + ', ck); }' : '',
          LOW ? '' : '  if (camD < 260.0) { float ck = 1.0 - smoothstep(140.0, 260.0, camD), rx = 0.0; vec4 b = lSide(SCAN_crag, ' + inv('crag') + ', rOff, rx, 1.25 * ck * (1.0 - 0.6 * nr), 1.0 + 3.0 * nr);',
          LOW ? '' : '    vec3 r8 = b.rgb * ' + g('crag', ONE) + '; r8 = mix(vec3(dot(r8, vec3(0.33))), r8, 0.35); rcol *= mix(vec3(1.0), 0.42 + 0.58 * r8, ck * (1.0 - 0.45 * nr)); rH = mix(rH, b.a, 0.5 * ck); }',
          LOW ? '' : '  if (camD < 40.0) { float ck = 1.0 - smoothstep(18.0, 40.0, camD), rx = 0.0; vec4 b = lSide(SCAN_rock, ' + inv('rock') + ', rOff, rx, 1.3 * ck, 1.0);',
          LOW ? '' : '    vec3 r2 = b.rgb * ' + g('rock', ONE) + '; rcol *= mix(vec3(1.0), 0.45 + 0.55 * r2, ck) * mix(vec3(1.0), 0.5 + 0.5 * r2, nr); rH = mix(rH, b.a, 0.4 * ck);',
          LOW ? '' : '    if (camD < 9.0) { float cf = 1.0 - smoothstep(4.0, 9.0, camD); vec4 f = lSide(SCAN_rock, ' + inv('rock', 3.7) + ', rOff, rx, 0.8 * cf, 1.0); rcol *= mix(vec3(1.0), 0.5 + 0.5 * f.rgb * ' + g('rock', ONE) + ', cf); } }',
          // rain has run down it for a thousand years: dark curtains below the ledges, and iron in patches
          '  float curt = (lWall(vec2(0.21, 0.031), 3.0) * 0.62 + lWall(vec2(0.83, 0.12), 0.0) * 0.38) * (0.62 + 0.5 * lWall(vec2(0.043, 0.055), 11.0));',
          '  rcol *= mix(vec3(1.0), vec3(0.5, 0.49, 0.48), smoothstep(0.5, 0.74, curt) * side * 0.8);',
          '  rcol *= mix(vec3(1.0), vec3(1.2, 0.99, 0.78), smoothstep(0.55, 0.9, lWall(vec2(0.075), 21.0) * 0.7 + lWall(vec2(0.31), 0.0) * 0.3) * 0.75);',
          '  rcol *= 0.82 + 0.36 * big;',
          // plants and soil in the hollows of anything that is not sheer
          '  float tuft = smoothstep(0.1, 0.42, lVeg * (0.72 - slp) + (0.46 - rH) * 0.8 + (big - 0.5) * 0.3) * (1.0 - lRk * 0.75) * (1.0 - side * 0.55);',
          '  rcol = mix(rcol, ' + v3(SCRUB) + ' * (0.6 + 1.1 * rH) * mix(vec3(1.0), vec3(2.1, 1.75, 1.3), pow(lNoise(vWP.xz * 0.6 + vWP.y * 0.4), 2.0)), tuft * 0.85);',
          // dry-stone walls where the map has terraces
          '  if (ls.r > 0.02) { vec3 oW = vec3(0.0); float rW = 0.0; vec4 w = lSide(SCAN_drystone, ' + inv('drystone') + ', oW, rW, 1.3, 1.0);',
          '    rcol = mix(rcol, w.rgb * ' + g('drystone', WALL) + ', ls.r); rOff = mix(rOff, oW, ls.r); rRo = mix(rRo, 0.95, ls.r); rH = mix(rH, w.a, ls.r); }',
          '}',

          'float steep = smoothstep(0.34, 0.5, st0 + (rH - gH) * 0.2 * step(0.22, st0) * step(st0, 0.62));',
          'vec3 lcol = mix(gcol, rcol, steep) * lTint; lOff = mix(gOff, rOff, steep); lRo = ' + (LOW ? '0.95' : 'mix(gRo, rRo, steep)') + ';',
          // the sea wets the foot of everything: darker and shiny up to where the swell reaches, weed below it
          'float tide = vWP.y - 0.45 - 0.75 * steep - 0.5 * (lNoise(vWP.xz * 0.4) - 0.3) * (0.4 + steep);',
          'float wet = 1.0 - smoothstep(-0.25, 0.35, tide);',
          'lcol *= mix(vec3(1.0), vec3(0.42, 0.41, 0.4), wet); lRo = mix(lRo, 0.3, wet * 0.85);',
          'lcol = mix(lcol, lcol * vec3(0.62, 0.8, 0.5), wet * steep * smoothstep(0.1, -0.5, vWP.y - 0.4));',
          'diffuseColor.rgb *= lcol;'
        ].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(lRo, 0.05, 1.0);')
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(lWN + lOff), 0.0)).xyz);');
    };
    land.customProgramCacheKey = function () { return 'landM' + (LOW ? 'l' : ''); };
  };

  // the ground's textures: normals; tint and plants; what lies where
  D.set = function (land) {
    var hf = land.hf, nx = hf.nx, nz = hf.nz, h = hf.h, c = hf.cell;
    var nd = new Uint8Array(nx * nz * 4), cd = new Uint8Array(nx * nz * 4), sd = new Uint8Array(nx * nz * 4), pd = new Uint8Array(nx * nz * 4), n = new T.Vector3(), out = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
    function b(v) { return M.clamp(v * 255, 0, 255); }
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var o = (j * nx + i) * 4, x = hf.x0 + i * c, z = hf.z0 + j * c;
      var h0 = h[j * nx + i], xa = h[j * nx + Math.min(nx - 1, i + 1)] - h0, xb = h0 - h[j * nx + Math.max(0, i - 1)], za = h[Math.min(nz - 1, j + 1) * nx + i] - h0, zb = h0 - h[Math.max(0, j - 1) * nx + i];
      var hx = Math.abs(xa) > Math.abs(xb) ? xa : xb, hz = Math.abs(za) > Math.abs(zb) ? za : zb;   // the steeper one-cell step: narrow cliffs and terrace walls stay steep
      n.set(-hx, c, -hz).normalize();
      nd[o] = b(n.x * 0.5 + 0.5); nd[o + 1] = b(n.y * 0.5 + 0.5); nd[o + 2] = b(n.z * 0.5 + 0.5); nd[o + 3] = 255;
      out[4] = out[5] = out[6] = out[7] = out[8] = out[9] = 0; land.colour(x, z, h0, 1 - n.y, out, false);
      cd[o] = b(out[0] * 0.5); cd[o + 1] = b(out[1] * 0.5); cd[o + 2] = b(out[2] * 0.5); cd[o + 3] = b(out[3]);
      sd[o] = b(out[4]); sd[o + 1] = b(out[5]); sd[o + 2] = b(out[6]); sd[o + 3] = 255;
      pd[o] = b(out[7]); pd[o + 1] = b(out[8]); pd[o + 2] = b(out[9]); pd[o + 3] = 255;
    }
    function dt(d, mips) { var t = new T.DataTexture(d, nx, nz, T.RGBAFormat, T.UnsignedByteType); t.magFilter = T.LinearFilter; t.minFilter = mips ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = !!mips; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; return t; }
    [['tLandN', nd], ['tLandC', cd], ['tLandS', sd], ['tLandP', pd]].forEach(function (q) { if (U[q[0]].value) U[q[0]].value.dispose(); U[q[0]].value = dt(q[1], q[0] === 'tLandN'); });
    U.uLB.value.set(hf.x0 - c / 2, hf.z0 - c / 2, nx * c, nz * c);
  };
})();
