/*
 * Windows, doors, shop fronts and arches (RP.Open). (Until December 2026 they were flat pictures laid on the walls.)
 *
 * An opening is one rectangle laid on a wall, drawn out to the town's full range, and a shader that works out what
 * would be seen through it: it follows the view into a recess of the opening's own depth, so the sides of the wall, the
 * lintel and the sill show as you walk past, the sun throws the lintel's shadow into it, and on its back stand the
 * frame, the bars and the glass. Glass mirrors the photographed sky (every pane hangs a little differently) and lets
 * you see a dim room behind it: walls, floor, ceiling, curtains, a patch of sun on the floor, shelves of goods in a
 * shop. At dusk some rooms are lit. Round the opening the same rectangle paints what belongs to it: a plaster or
 * stone surround, a cornice, the sill, open shutters, and the shade all of these throw on the wall.
 * Within TRIM metres of the camera the shutters, the sill and the cornice are solid (O.trim, one mesh for whichever
 * openings are near just now) and the painted ones make way.
 *
 *   O.add(F, u, y, w, h, kind, o)   an opening on a wall face F (K.faceFrame), its foot at height y, w by h metres
 *       kind   window · french (down to the floor) · door · shop · loggia (a deep open arch with a rail) · grille (a window
 *              behind iron bars) · gate (planks) · blind (a shallow niche) · lead (a church window; stone tracery in a wide
 *              one) · open (a deep dark arch: belfries, passages)
 *       o      rise: height of the arch at its top (0 square; over half the width it is pointed) · round: a round window, w
 *              across (h is not used) · deep · shut: 0 none, 1 open, 2 closed, 3 half closed ·
 *              edge: 0 none, 1 a plaster band, 2 the band and a cornice, 3 stone · sill (true) · col: shutters, or the
 *              wood of a door or shop · wall: the wall's colour · leaf: width of a shutter
 *   O.finish()      a mesh a chunk (B.finish calls it), an instance an opening
 *   O.stream(cam)   picks the openings near enough for solid pieces (B.stream calls it every frame)
 */
(function () {
  'use strict';
  var T = THREE, O = RP.Open = {};
  var SELLS = ['bottles', 'plates', 'fruit', 'clothes', 'books', 'bread', 'fish', 'ices', 'tables', 'clocks', 'sandals', 'papers'];   // (their numbers are in oGoods and oShop)
  var KIND = O.KIND = { window: 0, french: 1, door: 2, shop: 3, loggia: 4, grille: 5, gate: 6, blind: 7, lead: 8, open: 9 };
  var DEEP = [0.2, 0.2, 0.3, 0.24, 1.5, 0.2, 0.22, 0.07, 0.4, 1.7];
  O.U = { uSunW: { value: null }, uLit: { value: 0 }, uTrim: { value: 0 } };   // uLit: how many rooms are lit, 0 by day to 1 at dusk (R.ATMOS)
  O.TRIM = { low: 0, medium: 42, high: 65 };
  var Q = {}, at = null, WHITE = new T.Color(1, 1, 1), MOVE = 5, CAP = 3000;
  function enc(v) { return Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255))); }

  // every opening so far: fn(x, y of its foot, z, yaw it faces, width, height)
  O.each = function (fn) { for (var k in Q) for (var f = Q[k].f, i = 0; i < f.length; i += 8) fn(f[i], f[i + 1], f[i + 2], f[i + 3], f[i + 4], f[i + 5]); };
  O.reset = function () { Q = {}; O.doors = []; O.lists = []; O.trim = O.one = null; at = null; };
  O._q = function () { return Q; };   // (for tests)
  O.add = function (F, u, y, w, h, kind, o) {
    o = o || {};
    var p = RP.Kit.fp(F, u, y, 0), k = Math.floor(p.x / RP.B.CH) + '|' + Math.floor(p.z / RP.B.CH), l = Q[k] || (Q[k] = { f: [], b: [] });
    var c = o.col || WHITE, wl = o.wall || WHITE, kd = KIND[kind], shut = o.shut || 0;
    var nx = F.nx * F.c + F.nz * F.s, nz = -F.nx * F.s + F.nz * F.c;
    if (kd === 2 || kd === 3 || kd === 6 || kd === 9 || kd === 1) O.doors.push([p.x, p.y, p.z, w / 2]);   // (nothing is put down in front of these)
    l.f.push(p.x, p.y, p.z, Math.atan2(nx, nz), w, o.round ? w : h, o.deep || DEEP[kd], o.round ? -1 : o.rise || 0);
    l.b.push(kd, shut, (o.edge || 0) + (o.sill === false || o.round || kd === 9 ? 8 : 0), kd === 3 ? SELLS.indexOf(o.sells) + 1 : Math.round((o.leaf || w / 2) * 100), enc(c.r), enc(c.g), enc(c.b), 0, enc(wl.r), enc(wl.g), enc(wl.b), 0);
  };
  // the meshes of a list: { open, trim }, and the arrays they read
  O.mesh = function (l) {
    var n = l.f.length / 8, f = new Float32Array(l.f), fb = new T.InstancedInterleavedBuffer(f, 8), bb = new T.InstancedInterleavedBuffer(new Uint8Array(l.b), 12), i;
    var box = new T.Box3(), v = new T.Vector3(); for (i = 0; i < n; i++) { v.set(f[i * 8], f[i * 8 + 1], f[i * 8 + 2]); box.expandByPoint(v); v.y += f[i * 8 + 5]; box.expandByPoint(v); }
    box.expandByScalar(3); if (!O.mat) material();
    function make(pos, nrm, idx, mat, piece) {
      var g = new T.InstancedBufferGeometry(), m;
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nrm), 3)); g.setIndex(idx);
      if (piece) g.setAttribute('aPiece', new T.BufferAttribute(new Float32Array(piece), 1));
      g.setAttribute('oP', new T.InterleavedBufferAttribute(fb, 4, 0)); g.setAttribute('oS', new T.InterleavedBufferAttribute(fb, 4, 4));
      g.setAttribute('oK', new T.InterleavedBufferAttribute(bb, 4, 0, false)); g.setAttribute('oC', new T.InterleavedBufferAttribute(bb, 4, 4, true)); g.setAttribute('oW', new T.InterleavedBufferAttribute(bb, 4, 8, true));
      g.instanceCount = n; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere());
      m = new T.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false;
      return m;
    }
    var o = make([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3], O.mat); o.renderOrder = -1;
    // five boxes: two shutters, the sill, the cornice's two mouldings (no backs)
    var pos = [], nrm = [], idx = [], pc = [], FACE = [[[0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]], [[1, 0, 1], [0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 1, 1], [1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]]];
    for (i = 0; i < 5; i++) FACE.forEach(function (F) {
      var k = pos.length / 3; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (c) { for (var q = 0; q < 3; q++) { pos.push(F[0][q] + F[1][q] * c[0] + F[2][q] * c[1]); nrm.push(F[3][q]); } pc.push(i); });
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    });
    return { open: o, trim: O.U.uTrim.value ? make(pos, nrm, idx, O.trimMat, pc) : null, f: f, b: bb.array };
  };
  // Low: one mesh for them all, holding those that are in range and in the picture; they are kept in squares of 32 m
  function finishLow() {
    var by = {}, i, j, k, v = new T.Vector3();
    for (k in Q) { var ij = k.split('|'), c = RP.B.chunkAt((+ij[0] + 0.5) * RP.B.CH, (+ij[1] + 0.5) * RP.B.CH), f = Q[k].f, b = Q[k].b;
      for (i = 0; i < f.length; i += 8) { var q = Math.floor(f[i] / 32) + '|' + Math.floor(f[i + 2] / 32), l = by[q] || (by[q] = { c: c, f: [], b: [], box: new T.Box3(), on: false });
        for (j = 0; j < 8; j++) l.f.push(f[i + j]); for (j = 0; j < 12; j++) l.b.push(b[i * 1.5 + j]); l.box.expandByPoint(v.set(f[i], f[i + 1], f[i + 2])); v.y += f[i + 5]; l.box.expandByPoint(v); O.n++; } }
    for (k in by) { l = by[k]; l.f = new Float32Array(l.f); l.b = new Uint8Array(l.b); l.box.expandByScalar(3); O.lists.push(l); }
    if (!O.n) return; O.one = O.mesh({ f: new Array(O.n * 8).fill(0), b: new Array(O.n * 12).fill(0) }).open; O.one.name = 'open'; O.one.frustumCulled = false; O.one.geometry.instanceCount = 0; O.one.visible = false; RP.R.scene.add(O.one);
  }
  function streamLow(fr) {
    var same = true, n = 0, L = O.lists, i, l, g = O.one.geometry, F = g.attributes.oP.data, G = g.attributes.oK.data;
    for (i = 0; i < L.length; i++) { l = L[i]; var on = !l.c.vFar && fr.intersectsBox(l.box); if (on !== l.on) { l.on = on; same = false; } }
    if (same) return; for (i = 0; i < L.length; i++) if (L[i].on) { l = L[i]; F.array.set(l.f, n * 8); G.array.set(l.b, n * 12); n += l.f.length / 8; }
    F.clearUpdateRanges(); G.clearUpdateRanges(); F.addUpdateRange(0, n * 8); G.addUpdateRange(0, n * 12); F.needsUpdate = G.needsUpdate = true; g.instanceCount = n; O.one.visible = n > 0;
  }
  O.finish = function () {
    O.n = 0; O.lists = []; if (RP.B.lite) { finishLow(); Q = {}; return; }
    Object.keys(Q).forEach(function (k) {
      var ij = k.split('|'), c = RP.B.chunkAt((+ij[0] + 0.5) * RP.B.CH, (+ij[1] + 0.5) * RP.B.CH), m = O.mesh(Q[k]);
      c.open = m.open; m.open.visible = false; RP.R.scene.add(m.open); O.n += m.f.length / 8; O.lists.push({ c: c, f: m.f, b: m.b });
    });
    Q = {};
    if (!O.U.uTrim.value || !O.n) return;
    O.trim = O.mesh({ f: new Array(CAP * 8).fill(0), b: new Array(CAP * 12).fill(0) }).trim; O.trim.frustumCulled = false; O.trim.geometry.instanceCount = 0; RP.R.scene.add(O.trim);
  };
  O.stream = function (cam, fr) {
    if (O.one) { streamLow(fr); return; }
    var p = cam.position, g, F, G, f, b, n = 0, r = O.U.uTrim.value + MOVE, i, j, q, l, a, dx, dy, dz;
    if (!O.trim || (at && at.distanceToSquared(p) < MOVE * MOVE)) return;
    at = (at || new T.Vector3()).copy(p); g = O.trim.geometry; F = g.attributes.oP.data; G = g.attributes.oK.data; f = F.array; b = G.array;
    for (i = 0; i < O.lists.length && n < CAP; i++) {
      l = O.lists[i]; if (l.c.d > r) continue;
      for (j = 0, a = l.f; j < a.length && n < CAP; j += 8) {
        dx = a[j] - p.x; dy = a[j + 1] - p.y; dz = a[j + 2] - p.z; if (dx * dx + dy * dy + dz * dz > r * r) continue;
        for (q = 0; q < 8; q++) f[n * 8 + q] = a[j + q]; for (q = 0; q < 12; q++) b[n * 12 + q] = l.b[j * 1.5 + q]; n++;
      }
    }
    g.instanceCount = n; F.needsUpdate = G.needsUpdate = true; O.trim.visible = n > 0;
  };

  // ------------------------------------------------------------------ the shader
  // Inside it a wall is a plane: x along it, y up, z out toward the street, in metres from the middle of the opening's foot
  var VERT = [
    'attribute vec4 oP; attribute vec4 oS; attribute vec4 oK; attribute vec4 oC; attribute vec4 oW;',
    'uniform float uTrim; flat varying vec4 vS; flat varying vec4 vK; flat varying vec3 vSc; flat varying vec3 vWc; flat varying vec4 vF;',
    'varying vec2 vQ; varying vec3 vRay;',
    'float oSeed() { return fract(sin(dot(oP.xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }'
  ].join('\n');
  var VBODY = [
    'float oSd = oK.y > 0.5 && oK.y < 1.5 ? oK.w * 0.01 + 0.16 : 0.0, oEg = mod(oK.z, 8.0);',
    'vec2 oM = vec2(max(oSd, oEg > 0.5 ? 0.34 : 0.1), oEg > 1.5 && oEg < 2.5 ? 0.42 : oEg > 0.5 ? 0.24 : 0.06);',
    'vQ = vec2((position.x - 0.5) * (oS.x + 2.0 * oM.x), mix(oS.w < 0.0 ? -oM.y : oK.z > 7.5 ? -0.02 : -0.5, oS.y + oM.y, position.y));',
    'vec3 transformed = oP.xyz + oTx * vQ.x + vec3(0.0, vQ.y, 0.0) + oNz * 0.012;',
    'vS = oS; vK = oK; vSc = oC.rgb * oC.rgb; vWc = oW.rgb * oW.rgb; vF = vec4(oNz.x, oNz.z, oSeed(), step(distance(cameraPosition, oP.xyz), uTrim));',
    'vec3 oR = transformed - cameraPosition; vRay = vec3(dot(oR, oTx), oR.y, dot(oR, oNz));'
  ].join('\n');
  // the solid pieces: 0, 1 the shutters, hinged at the opening's edge and standing a little off the wall, 2 the sill, 3, 4 the cornice
  var TBODY = [
    'float hw = oS.x * 0.5, eg = mod(oK.z, 8.0), sd = aPiece < 0.5 ? -1.0 : 1.0, on = step(distance(cameraPosition, oP.xyz), uTrim); vec3 lo, sz; objectNormal = normal;',
    'if (aPiece < 1.5) { on *= step(0.5, oK.y) * step(oK.y, 1.5); lo = vec3(0.0, 0.01, 0.0); sz = vec3(oK.w * 0.01, oS.y - 0.01 - (oS.w > 0.0 ? 0.0 : 0.01), 0.036); }',
    'else if (aPiece < 2.5) { on *= step(oK.z, 7.5) * (oK.x < 0.5 || (oK.x > 4.5 && oK.x < 5.5) || oK.x > 7.5 ? 1.0 : 0.0); lo = vec3(-hw - 0.1, -0.075, 0.0); sz = vec3(2.0 * hw + 0.2, 0.075, 0.1); }',
    'else { on *= step(1.5, eg) * step(eg, 2.5); float up = step(3.5, aPiece); lo = vec3(-hw - 0.17 - 0.06 * up, oS.y + 0.13 + 0.06 * up, 0.0); sz = vec3(-2.0 * lo.x, 0.06 + 0.01 * up, 0.065 + 0.065 * up); }',
    'bool lf = aPiece < 0.5; vec3 tq = lo + vec3(lf ? 1.0 - position.x : position.x, position.yz) * sz, n0 = normal; if (lf) n0.x = -n0.x; vT = vec4(tq, aPiece); vTs = sz;',   // (the left leaf is the right one mirrored)
    'if (aPiece < 1.5) {',
    '  float sr = fract(oSeed() * 7.31 + aPiece * 0.37), an = sr < 0.22 ? 0.10 + sr : 0.03 + 0.05 * sr, ca = cos(an), sa = sin(an); vec2 h = vec2(tq.x * ca - tq.z * sa, tq.x * sa + tq.z * ca);',
    '  tq = vec3(sd * (hw + 0.03 + h.x), tq.y, 0.014 + h.y); objectNormal = vec3(sd * (n0.x * ca - n0.z * sa), n0.y, n0.x * sa + n0.z * ca);',
    '}',
    'objectNormal = oTx * objectNormal.x + vec3(0.0, objectNormal.y, 0.0) + oNz * objectNormal.z;',
    'vec3 transformed = on > 0.5 ? oP.xyz + oTx * tq.x + vec3(0.0, tq.y, 0.0) + oNz * tq.z : vec3(0.0, -1e4, 0.0);',
    'vS = oS; vK = oK; vSc = oC.rgb * oC.rgb; vWc = oW.rgb * oW.rgb; vF = vec4(oNz.x, oNz.z, oSeed(), 1.0);'
  ].join('\n');

  function frag(low) {
    return [
      'flat varying vec4 vS; flat varying vec4 vK; flat varying vec3 vSc; flat varying vec3 vWc; flat varying vec4 vF; varying vec2 vQ; varying vec3 vRay;',
      'uniform vec3 uSunW; uniform float uLit;', RP.Sky.GLSL, RP.Scans.glsl(),
      'struct OS { vec3 c; vec3 n; vec3 e; float r; float s; float o; float a; };',   // colour, normal, own light, roughness, share of the sun, share of the sky, cover
      'vec3 oRd, oSd; vec2 oPx, oCc; float oHw, oH, oHs, oRr, oPt = 0.0, oKd, oShade = 1.0, oSun = 1.0, oSky = 1.0, oRough = 0.8; vec3 oSunL, oNm = vec3(0.0, 0.0, 1.0), oEm = vec3(0.0);',
      'float oh(float n) { return fract(sin(n * 91.345 + vF.z * 437.585) * 47453.5453); }',
      'float oh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + vF.z * 91.7) * 43758.5453); }',
      'float cv(float d, float px) { return clamp(0.5 + d / max(px, 1e-4), 0.0, 1.0); }',   // how much of a pixel an edge covers: d metres inside it
      'float ln(float d, float w, float px) { px = max(px, 1e-4); return clamp(0.5 + (d + w) / px, 0.0, 1.0) - clamp(0.5 + (d - w) / px, 0.0, 1.0); }',   // the same for a line: d from its middle, w half its width
      'float pl(float f, float w, float px) { px = min(px, 1.0); return ln(f, w, px) + ln(1.0 - f, w, px); }',   // and for a line on every whole number: f 0..1 between two of them
      'vec3 oWorld(vec3 t) { return vec3(vF.y * t.x + vF.x * t.z, t.y, -vF.x * t.x + vF.y * t.z); }',
      // distance to the outline, negative inside
      'float oOut(vec2 q) { float d = max(abs(q.x) - oHw, max(-q.y, q.y - oH)); return oRr > 0.0 && q.y > oHs ? max(d, length(vec2(abs(q.x) + oPt, q.y - oCc.y)) - oRr) : d; }',
      // where the view, entering at p, meets a recess D deep: how deep, the place q, and the side's normal (0: its back)
      'float oHit(vec2 p, vec3 d, float D, out vec2 q, out vec2 n) {',
      '  q = p + d.xy * (D / max(-d.z, 0.02)); n = vec2(0.0); if (oOut(q) < 0.0) return D;',
      '  float sx = abs(d.x) < 1e-4 ? 1e5 : ((d.x > 0.0 ? oHw : -oHw) - p.x) / d.x, sy = abs(d.y) < 1e-4 ? 1e5 : ((d.y > 0.0 ? oH : 0.0) - p.y) / d.y, t = max(0.0, min(sx, sy));',
      '  n = sx < sy ? vec2(-sign(d.x), 0.0) : vec2(0.0, -sign(d.y));',
      '  if (oRr > 0.0 && p.y + d.y * t > oHs) {',   // the arch: a circle, or the two a pointed one is made of
      '    float a = max(dot(d.xy, d.xy), 1e-6), t1 = 1e5; for (float k = -1.0; k < 2.0; k += 2.0) { vec2 o = p - vec2(k * oPt, oCc.y); float b = dot(o, d.xy), e = max(0.0, (-b + sqrt(max(b * b - a * (dot(o, o) - oRr * oRr), 0.0))) / a); if (e < t1) { t1 = e; n = -normalize(o + d.xy * e); } if (oPt == 0.0) break; }',
      '    t = t1;',
      '  }',
      '  q = p + d.xy * t; return clamp(-d.z * t, 0.0, D);',
      '}',
      // how much sun reaches a place z deep behind the wall's face: whatever comes through the opening, and past the cornice
      'float oSunIn(vec2 q, float z) {',
      '  if (oSd.z < 0.03) return 0.0; vec2 r = q + oSd.xy * (z / oSd.z); float s = clamp(0.5 - oOut(r) / (0.012 + z * 0.03 + oPx.x), 0.0, 1.0);',
      '  if (mod(vK.z, 8.0) > 1.5 && mod(vK.z, 8.0) < 2.5) { r = q + oSd.xy * ((z + 0.13) / oSd.z); s *= 1.0 - clamp(0.5 + min(r.y - oH - 0.17, oHw + 0.24 - abs(r.x)) / 0.02, 0.0, 1.0) * step(r.y, oH + 0.31); }',
      '  return s;',
      '}',
      // painted wood; a panel with a bevelled edge: d metres inside it, n toward its nearest side
      // (b: which board, x: where across it, -0.5 to 0.5, y: metres up it. The picture has nine boards side by side, upright:
      // each of ours is the middle of one of them, so none of its joints or knots fall where ours have none)
      'vec3 oBoard(float b, float x, float y, vec3 c) {',
      low ? '  return c * (0.92 + 0.16 * oh2(floor(vec2((b + x) * 18.0, y * 3.0))));' : '  float k = oh2(vec2(b + 3.0, floor(vF.z * 97.0))); vec3 w = textureGrad(uSA, vec3(0.1143 + 0.1113 * floor(k * 8.99) + x * 0.086, y * 0.45 + k * 7.0, SCAN_planks), dFdx(vQ) * 0.45, dFdy(vQ) * 0.45).rgb; return c * mix(1.0, dot(w, vec3(7.5)), 0.45);',
      '}',
      'vec3 oGrain(vec2 q, vec3 c) { float b = floor(q.x / 0.2); return oBoard(b, q.x / 0.2 - b - 0.5, q.y, c); }',
      'void oPanel(inout OS s, vec2 q, vec2 c, vec2 b) {',
      '  vec2 e = b - abs(q - c); float d = min(e.x, e.y); if (d < -0.01) return; vec2 n = e.x < e.y ? vec2(sign(q.x - c.x), 0.0) : vec2(0.0, sign(q.y - c.y));',
      '  float k = cv(d, max(oPx.x, oPx.y)), g = k * (1.0 - cv(d - 0.012, max(oPx.x, oPx.y))), f = k * (1.0 - cv(d - 0.05, max(oPx.x, oPx.y)));',
      '  s.c *= 1.0 - 0.55 * g; s.n = normalize(s.n + vec3(n * 0.55 * (f - g), 0.0));',
      '}',
      // the room behind a window, seen from q on the glass along d: walls, floor, ceiling, by the light that comes in
      'vec3 oRoom(vec2 q, vec3 d, float up, vec3 day) {',
      '  float D = 3.4, x1 = oHw + 0.7 + oh(3.0), y0 = -up, y1 = 2.85 - up; vec3 r = d;',
      '  float tz = D / max(-r.z, 0.02), tx = ((r.x > 0.0 ? x1 : -x1) - q.x) / (abs(r.x) < 1e-4 ? 1e-4 : r.x), ty = ((r.y > 0.0 ? max(y1, oH + 0.2) : y0) - q.y) / (abs(r.y) < 1e-4 ? 1e-4 : r.y), t = min(tz, min(tx, ty));',
      '  vec3 h = vec3(q + r.xy * t, -r.z * t), c = mix(vec3(0.62, 0.55, 0.44), mix(vec3(0.42, 0.50, 0.46), vec3(0.60, 0.42, 0.33), step(0.5, oh(5.0))), step(0.45, oh(4.0)));',
      '  bool fl = ty < min(tx, tz) && r.y < 0.0; if (fl) c = mix(vec3(0.30, 0.15, 0.09), vec3(0.34, 0.31, 0.27), step(0.5, oh(6.0))); else if (ty < min(tx, tz)) c = vec3(0.7);',
      '  else if (tz < tx) { vec2 w = vec2(h.x - (oh(8.0) - 0.5) * x1, h.y - (1.55 - up)); if (max(abs(w.x) - 0.32, abs(w.y) - 0.24) < 0.0) c *= max(abs(w.x) - 0.28, abs(w.y) - 0.2) < 0.0 ? 0.35 + 0.4 * oh(9.0) : 0.25; if (h.y < 0.9 - up && abs(h.x + 0.4) < 0.75) c = vec3(0.16, 0.09, 0.05); }',   // a picture, a sideboard
      '  float f = 1.0 / (1.0 + h.z * h.z * 0.55), lit = 0.0; vec3 l = day * (0.10 * f + 0.012);',
      '  if (oSd.z > 0.05) { vec2 b = h.xy + oSd.xy * (h.z / oSd.z); if (oOut(b) < -0.06) l += oSunL * (fl ? oSd.y : 0.4) * oShade; }',
      '  if (oh(21.0) < 0.04 + 0.5 * uLit) { float g = length(h - vec3(0.0, y1 - 0.35, 1.7)); l += vec3(1.25, 0.72, 0.31) * (0.9 / (0.5 + g * g)) * (0.35 + 0.65 * uLit) * (0.7 + 0.8 * oh(22.0)); }',
      '  return c * l;',
      '}',
      // goods on a shelf: x along, y up from the shelf (metres), sd a seed; what stands there and how much of it covers.
      // The shop sells: 0 lemon liqueur and wine, 1 painted plates, 2 fruit, 3 clothes, 4 books, 5 bread and cakes, 6 fish on
      // ice, 7 ices, 8 tables behind half a curtain (oShop), 9 clocks, 10 sandals, 11 papers. A shop without a sign takes one of the first five
      'float oTrade() { return vK.w > 0.5 ? floor(vK.w - 0.5) : floor(oh(31.0) * 5.0); }',
      'vec4 oGoods(vec2 p, float sd, bool big) {',
      '  float k = oTrade(), px = 0.004 + oPx.x; vec2 c, i, f; float a, b, d; vec3 u;',
      '  if (k < 0.5) {',
      '    c = vec2(0.105, 1.0); i = vec2(floor(p.x / c.x), sd); a = oh2(i); b = oh2(i + 5.0); f = vec2((fract(p.x / c.x) - 0.5) * c.x, p.y); if (a < 0.10) return vec4(0.0);',
      '    float h = 0.17 + 0.05 * b, w = mix(0.036, 0.012, smoothstep(h, h + 0.06, f.y)); d = min(w - abs(f.x), h + 0.13 - f.y);',
      '    u = b < 0.42 ? vec3(0.78, 0.56, 0.06) : b < 0.62 ? vec3(0.07, 0.11, 0.04) : b < 0.8 ? vec3(0.10, 0.015, 0.02) : vec3(0.55, 0.20, 0.04); if (f.y > 0.045 && f.y < 0.125) u = mix(vec3(0.72, 0.68, 0.58), u, 0.12); if (f.y > h + 0.10) u = vec3(0.45, 0.33, 0.12);',
      '    return vec4(u * (0.45 + 0.75 * pow(max(0.0, cos((f.x / w + 0.25) * 1.45)), 2.0)), cv(d, px));',
      '  }',
      '  if (k < 1.5) {',
      '    float s = big ? 0.36 : 0.30; i = vec2(floor(p.x / s), sd); a = oh2(i); b = oh2(i + 5.0); f = vec2((fract(p.x / s) - 0.5) * s, p.y - s * 0.5); float r = s * (0.36 + 0.10 * a), l = length(f), t = atan(f.y, f.x); d = r - l; l /= r;',
      '    u = mix(vec3(0.70, 0.67, 0.58), b < 0.4 ? vec3(0.03, 0.11, 0.36) : b < 0.7 ? vec3(0.72, 0.42, 0.04) : vec3(0.10, 0.30, 0.16), step(0.80, l) * (0.55 + 0.45 * sin(t * 16.0)) + step(0.70, l) * step(l, 0.74) + step(l, 0.36 + 0.10 * cos(t * (4.0 + floor(b * 4.0)))) * 0.85);',
      '    if (a > 0.72 && l < 0.6) u = mix(u, vec3(0.75, 0.55, 0.03), step(length(f / r - vec2(0.05, 0.08)), 0.3)); return vec4(u * (0.72 + 0.4 * smoothstep(-1.0, 1.0, f.y / r)), cv(d, px));',
      '  }',
      '  if (k < 2.5) {',
      '    i = vec2(floor(p.x / 0.46), sd); a = oh2(i); float g = 0.074 + 0.02 * step(0.6, a), y = p.y - 0.10, w = fract(p.x / 0.46); if (p.y < 0.13) return vec4(vec3(0.34, 0.22, 0.11) * (0.7 + 0.3 * step(0.04, w)) * (0.75 + 0.25 * step(0.02, abs(p.y - 0.065))), 1.0);',
      '    float rw = floor(y / (g * 0.80)); if (rw > 1.0) return vec4(0.0); c = vec2(p.x / g + 0.5 * mod(rw, 2.0), 0.0); f = vec2(fract(c.x) - 0.5, (y - rw * g * 0.80) / g - 0.5); b = oh2(vec2(floor(c.x), rw + sd)); d = 0.5 - length(f); if (d < 0.0 && rw < 0.5) return vec4(vec3(0.05, 0.04, 0.02), 1.0);',
      '    u = a < 0.34 ? vec3(0.80, 0.58, 0.05) : a < 0.55 ? vec3(0.78, 0.26, 0.03) : a < 0.75 ? vec3(0.55, 0.05, 0.03) : a < 0.88 ? vec3(0.20, 0.30, 0.06) : vec3(0.10, 0.03, 0.09); return vec4(u * (0.75 + 0.4 * b) * (0.45 + 0.85 * max(0.0, dot(vec3(f * 2.0, sqrt(max(0.0, 1.0 - 4.0 * dot(f, f)))), vec3(-0.3, 0.72, 0.62)))), cv(d * g, px));',
      '  }',
      '  if (k < 3.5) {',
      '    float s = big ? 0.72 : 0.44, h = big ? 1.30 : 0.36; i = vec2(floor(p.x / s), sd); a = oh2(i); b = oh2(i + 5.0); f = vec2((fract(p.x / s) - 0.5) * s, p.y);',
      '    u = a < 0.34 ? vec3(0.72, 0.70, 0.64) : a < 0.5 ? vec3(0.07, 0.13, 0.26) : a < 0.64 ? vec3(0.62, 0.20, 0.13) : a < 0.8 ? vec3(0.46, 0.56, 0.62) : vec3(0.66, 0.50, 0.20);',
      '    if (!big) { d = min(s * 0.40 - abs(f.x), min(f.y, 0.05 + 0.24 * b - f.y)); return vec4(u * (0.7 + 0.3 * step(0.25, fract(f.y / 0.055))), cv(d, px)); }',   // folded
      '    float y = f.y / h, w = y > 0.86 ? 0.045 : y > 0.80 ? mix(0.20, 0.06, (y - 0.80) / 0.06) : y > 0.56 ? mix(0.12, 0.20, (y - 0.56) / 0.24) : mix(0.24, 0.12, max(0.0, y - 0.05) / 0.51); if (y > 0.86) u = vec3(0.50, 0.38, 0.28); if (y > 0.995 || a < 0.12) return vec4(0.0);',
      '    if (y < 0.05) { w = 0.012; u = vec3(0.05); } return vec4(u * (0.66 + 0.30 * cos(f.x / w * 1.3) + 0.16 * sin(f.x * 95.0 + 3.0 * b) * step(y, 0.56)), cv(w - abs(f.x), px));',
      '  }',
      '  if (k > 10.5) {',
      '    vec2 g = vec2(0.235, 0.315); if (p.y > (big ? 1.25 : 0.31)) return vec4(0.0); i = floor(p / g) + vec2(0.0, sd * 7.0); f = fract(p / g); a = oh2(i); b = oh2(i + 5.0); d = min(0.47 - abs(f.x - 0.5), 0.47 - abs(f.y - 0.5)) * 0.25;',
      '    u = 0.34 + 0.30 * cos(6.283 * (a + vec3(0.0, 0.22, 0.44))); u = mix(u, vec3(0.70, 0.68, 0.62), step(0.6, b)); if (f.y < 0.70) u = mix(u, vec3(0.10, 0.12, 0.16) + 0.5 * vec3(b, a, 1.0 - b), smoothstep(0.30, 0.22, length((f - vec2(0.5, 0.34 + 0.1 * a)) * vec2(1.0, 0.8)))); if (abs(f.y - 0.84) < 0.055 && abs(f.x - 0.5) < 0.36) u = b > 0.6 ? vec3(0.55, 0.05, 0.03) : vec3(0.72);',
      '    return vec4(u * 0.85, cv(d, px));',
      '  }',
      '  if (k > 9.5) {',
      '    float tr = floor(p.y / 0.24), s = 0.34; if (tr > (big ? 2.0 : 0.0)) return vec4(0.0); f = vec2((fract(p.x / s) - 0.5) * s, mod(p.y, 0.24)); i = vec2(floor(p.x / s), sd + tr * 3.0); a = oh2(i); if (big && tr > 0.0 && f.y < 0.012) return vec4(0.30, 0.20, 0.11, 1.0);',
      '    u = a < 0.4 ? vec3(0.40, 0.21, 0.09) : a < 0.6 ? vec3(0.58, 0.42, 0.13) : a < 0.8 ? vec3(0.46, 0.07, 0.04) : vec3(0.05, 0.32, 0.35); d = min(0.125 - abs(f.x), min(f.y - 0.012, 0.034 + 0.030 * smoothstep(-0.10, 0.12, f.x) - f.y)); vec2 e = f - vec2(-0.045, 0.035); float st = f.y > 0.03 ? 0.010 - abs(length(e * vec2(1.0, 1.1)) - 0.058) : -1.0; e = f - vec2(0.07, 0.05); if (f.y > 0.05) st = max(st, 0.010 - abs(length(e * vec2(1.0, 0.85)) - 0.046));',
      '    return vec4(d > st ? u * 0.75 : u * 1.2, cv(max(d, st), px));',
      '  }',
      '  if (k > 8.5) {',
      '    float s = big ? 0.36 : 0.23, tr = big ? floor(p.y / 0.42) : 0.0; if (tr > 2.0) return vec4(0.0); f = vec2((fract(p.x / s) - 0.5) * s, p.y - tr * 0.42); i = vec2(floor(p.x / s), sd + tr * 3.0); a = oh2(i); b = oh2(i + 5.0); if (big && tr > 0.0 && f.y < 0.012) return vec4(0.30, 0.20, 0.11, 1.0);',
      '    float r = s * (0.30 + 0.12 * a); f.y -= r + 0.03; float l = length(f) / r, t = atan(f.x, f.y), n = a * 6.283, m = b * 6.283; d = b < 0.45 ? min(r * 1.06 - abs(f.x), r * 1.12 - abs(f.y)) : r - length(f);',
      '    u = l > 0.84 ? (a < 0.5 ? vec3(0.17, 0.085, 0.04) : vec3(0.52, 0.36, 0.11)) : vec3(0.72, 0.70, 0.62) * (1.0 - 0.85 * max(step(0.70, l) * step(abs(fract(t * 1.9099 + 0.5) - 0.5), 0.10), max(step(l, 0.46) * step(abs(sin(t - n)) * l, 0.05) * step(0.0, cos(t - n)), step(l, 0.70) * step(abs(sin(t - m)) * l, 0.034) * step(0.0, cos(t - m))))); return vec4(u, cv(d, px));',
      '  }',
      '  if (k > 6.5 && big) {',   // ices: steel tubs, a swirled heap in each
      '    float s = 0.25; i = vec2(floor(p.x / s), sd); a = oh2(i); b = oh2(i + 5.0); f = vec2((fract(p.x / s) - 0.5) * s, p.y - 0.12); if (f.y < 0.0) return vec4(vec3(0.44, 0.45, 0.46) * (0.6 + 0.5 * step(abs(f.x), s * 0.47)) * (0.8 + 0.4 * step(-0.012, f.y)), 1.0);',
      '    u = a < 0.2 ? vec3(0.80, 0.68, 0.24) : a < 0.36 ? vec3(0.40, 0.48, 0.20) : a < 0.54 ? vec3(0.74, 0.27, 0.27) : a < 0.68 ? vec3(0.15, 0.075, 0.04) : a < 0.86 ? vec3(0.78, 0.74, 0.64) : vec3(0.78, 0.40, 0.10); float h = 0.12 + 0.06 * b; d = h * sqrt(max(0.0, 1.0 - pow(f.x / (s * 0.47), 2.0))) - f.y;',
      '    return vec4(u * (0.80 + 0.22 * sin(f.y * 130.0 + f.x * 60.0 * (b - 0.5))), cv(d, px));',
      '  }',
      '  if (k > 5.5 && k < 6.5 && big) {',   // fish, side by side on crushed ice
      '    vec2 g = vec2((p.x + p.y * 0.5) / 0.135, p.y / 0.26); i = floor(g); f = fract(g) - 0.5; a = oh2(i + sd); b = oh2(i + 9.0); u = vec3(0.60, 0.66, 0.70) * (0.72 + 0.4 * oh2(floor(p / 0.014)));',
      '    d = 0.36 * (1.0 - pow(abs(f.y + 0.04) / 0.40, 2.0)) - abs(f.x); if (f.y < -0.34) d = (-f.y - 0.30) * 1.6 - abs(f.x); if (d > 0.0 && abs(f.y) < 0.47 && a > 0.06) { u = a < 0.5 ? mix(vec3(0.62, 0.66, 0.70), vec3(0.09, 0.14, 0.21), smoothstep(-0.12, 0.22, f.x)) : a < 0.75 ? mix(vec3(0.74, 0.46, 0.38), vec3(0.60, 0.14, 0.08), smoothstep(-0.2, 0.2, f.x)) : mix(vec3(0.62, 0.58, 0.48), vec3(0.22, 0.20, 0.14), smoothstep(-0.2, 0.2, f.x)); u *= 1.0 - 0.8 * step(length((f - vec2(0.06, 0.27)) * vec2(1.0, 1.8)), 0.075); }',
      '    return vec4(u, cv(0.50 + 0.012 * sin(p.x * 23.0) - p.y, px));',
      '  }',
      '  if (k > 4.5 && k < 5.5) {',   // bread and cakes on trays, one above the other
      '    float h = big ? 0.30 : 0.50, tr = floor(p.y / h), y = p.y - tr * h; if (tr > (big ? 2.0 : 0.0)) return vec4(0.0); if (y < 0.016) return vec4(0.40, 0.38, 0.34, 1.0); i = vec2(floor(p.x / 0.52), sd + tr * 3.0); a = oh2(i); float s = a < 0.35 ? 0.085 : a < 0.7 ? 0.125 : 0.24;',
      '    b = oh2(vec2(floor(p.x / s), i.y + 1.0)); f = vec2((fract(p.x / s) - 0.5) * s, y - 0.016); float t = s * (a < 0.7 ? 0.52 : 0.42) * (0.85 + 0.3 * b); d = s * 0.47 * sqrt(max(0.0, 1.0 - pow(min(f.y / t, 1.0), 2.0))) - abs(f.x); if (f.y > t) d = t - f.y;',
      '    u = a < 0.35 ? vec3(0.60, 0.33, 0.11) : a < 0.7 ? mix(vec3(0.60, 0.36, 0.13), vec3(0.76, 0.71, 0.58), step(0.45 + 0.1 * sin(f.x * 90.0), f.y / t)) : vec3(0.47, 0.26, 0.10) * (1.0 - 0.35 * step(abs(fract(f.x / 0.055 + f.y * 6.0) - 0.5), 0.10)); return vec4(u * (0.55 + 0.6 * clamp(f.y / t, 0.0, 1.0)), cv(d, px));',
      '  }',
      '  if (k > 5.5) {',   // (on the shelves behind the fish and the ices: tins and jars)
      '    i = vec2(floor(p.x / 0.095), sd); a = oh2(i); b = oh2(i + 5.0); f = vec2((fract(p.x / 0.095) - 0.5) * 0.095, p.y); if (oh2(vec2(floor(p.x / 0.76), sd)) < 0.3) return vec4(0.0); u = a < 0.4 ? vec3(0.62, 0.60, 0.54) : a < 0.7 ? vec3(0.08, 0.20, 0.36) : vec3(0.66, 0.44, 0.08); return vec4(u * (0.6 + 0.5 * cos(f.x * 30.0)), cv(min(0.041 - abs(f.x), 0.10 + 0.09 * b - f.y), px));',
      '  }',
      '  float s = 0.05; i = vec2(floor(p.x / s), sd); a = oh2(i); b = oh2(i + 5.0); f = vec2((fract(p.x / s) - 0.5) * s, p.y); if (oh2(vec2(floor(p.x / 0.6), sd + 2.0)) < 0.22) return vec4(0.0);',
      '  d = min(s * 0.47 - abs(f.x), 0.19 + 0.09 * b - f.y); u = 0.30 + 0.26 * cos(6.283 * (a * 0.8 + vec3(0.0, 0.10, 0.22))); u = mix(u, vec3(0.62, 0.56, 0.44), step(0.7, b)); return vec4(u * (0.7 + 0.4 * cos(f.x / s * 2.4)) * (1.0 - 0.4 * step(abs(f.y - 0.15), 0.006)), cv(d, px));',
      '}',
      'vec3 oShop(vec2 q, vec3 d, vec3 day) {',
      '  float D = 2.7, x1 = oHw + 0.35, y1 = max(2.9, oH + 0.15), k = oTrade(), sh = k > 2.5 && k < 3.5 ? 0.30 : 0.60; bool tb = k > 7.5 && k < 8.5; vec3 lamp = vec3(0.66, 0.51, 0.34) * (0.34 + 1.0 * uLit), c; vec4 g;',
      '  vec2 w = q + d.xy * (0.40 / max(-d.z, 0.02)); float in1 = step(abs(w.x), x1);',   // the display behind the glass
      '  vec3 near = lamp * 1.15 + day * 0.30 + oSunL * (oSunIn(w, 0.64) * max(oSd.z, 0.0) * oShade);',
      '  if (tb) {',   // a trattoria: half a curtain on a brass rail, the laid tables over and behind it
      '    vec2 e = q + d.xy * (0.05 / max(-d.z, 0.02)); if (e.y < 1.19) { vec3 l = lamp * 0.34 + day * 0.34 + oSunL * (oSunIn(e, 0.14) * max(oSd.z, 0.0) * oShade); if (e.y > 1.165) return vec3(0.52, 0.35, 0.11) * (l + 0.1); return mix(vec3(0.74, 0.70, 0.60), oh(33.0) < 0.5 ? vec3(0.55, 0.12, 0.08) : vec3(0.16, 0.27, 0.38), step(abs(e.y - 0.62), 0.022) + step(abs(e.y - 0.56), 0.008)) * (0.80 + 0.20 * sin(e.x * 44.0 + 2.0 * sin(e.x * 5.0))) * l; }',
      '    for (float z = 1.0; z < 3.0; z += 1.3) { vec2 v = q + d.xy * (z / max(-d.z, 0.02)); float u = abs(fract(v.x / 1.7 + 0.31 * z) - 0.5) * 1.7; if (abs(v.x) > x1 + 0.6) continue; if (v.y < 0.78 && u < 0.46) return vec3(0.70, 0.67, 0.60) * (lamp * 1.2 + day * 0.05) * (0.8 + 0.2 * sin(v.x * 30.0) * step(v.y, 0.74)); if (v.y < 1.08 && u < 0.035 && v.y >= 0.78) return vec3(0.09, 0.15, 0.06) * (lamp + 0.03); if (v.y < 0.98 && u > 0.56 && u < 0.62) return vec3(0.22, 0.12, 0.06) * lamp; }',
      '    D = 4.4;',
      '  } else {',
      '  if (w.y < sh && in1 > 0.5) { float t = (sh - q.y) / min(d.y, -1e-4); vec3 top = vec3(q + d.xy * t, -d.z * t); return d.y < 0.0 && t > 0.0 && top.z < 0.40 ? vec3(0.46, 0.38, 0.28) * near * 0.8 : vec3(0.36, 0.27, 0.18) * (lamp * 0.3 + day * 0.16); }',
      '  if (in1 > 0.5) { g = oGoods(vec2(w.x, w.y - sh), 3.0, true); if (g.a > 0.5) return g.rgb * near; } }',
      '  float tz = D / max(-d.z, 0.02), tx = ((d.x > 0.0 ? x1 : -x1) - q.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), ty = ((d.y > 0.0 ? y1 : 0.0) - q.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), t = min(tz, min(tx, ty)); vec3 h = vec3(q + d.xy * t, -d.z * t);',
      '  if (ty < min(tx, tz)) { if (d.y > 0.0) { vec2 o = vec2(abs(h.x) - x1 * 0.45, h.z - 1.4); return vec3(0.60, 0.56, 0.48) * lamp * 0.7 + vec3(2.2, 1.7, 1.0) * (0.5 + uLit) * smoothstep(0.11, 0.08, length(o)); } c = mix(vec3(0.34, 0.29, 0.23), vec3(0.20, 0.17, 0.14), mod(floor(h.x / 0.3) + floor(h.z / 0.3), 2.0)); }',
      '  else { float a = tz < tx ? h.x : h.z, y = h.y - 0.35, r = floor(y / 0.44); c = vec3(0.50, 0.42, 0.31); if (tb) { c = h.y < 1.0 ? vec3(0.20, 0.11, 0.06) : vec3(0.60, 0.47, 0.30); vec2 e = vec2(fract(a / 1.1) - 0.5, h.y - 1.65); if (max(abs(e.x) * 1.1 - 0.30, abs(e.y) - 0.22) < 0.0) c = max(abs(e.x) * 1.1 - 0.26, abs(e.y) - 0.18) < 0.0 ? mix(vec3(0.10, 0.24, 0.33), vec3(0.50, 0.44, 0.30), step(e.y, -0.03)) : vec3(0.16, 0.09, 0.04); } else if (y > 0.0 && h.y < 2.4) { float f = y - r * 0.44; g = oGoods(vec2(a, f), r * 3.0 + (tz < tx ? 11.0 : 17.0), false); c = f > 0.41 ? vec3(0.30, 0.19, 0.10) : mix(c * 0.42 * (0.7 + 0.3 * smoothstep(0.0, 0.3, 0.44 - f)), g.rgb, g.a); } }',
      '  vec3 b = h - vec3(0.0, 2.6, 1.2); return c * (lamp * (0.40 + 1.0 / (1.0 + dot(b, b) * 0.5)) + day * 0.10 / (1.0 + h.z * h.z));',
      '}',
      // glass at q, z deep: what it mirrors over what is behind it. id: which pane; up: how high the foot is above the floor
      'vec3 oGlass(vec2 q, float z, vec2 id, float up, bool shop) {',
      '  float a = oh2(id + 1.0) - 0.5, b = oh2(id + 7.0) - 0.5; vec3 n = normalize(vec3(a * 0.05 + 0.006 * sin(q.y * 9.0 + a * 40.0), b * 0.035 + 0.006 * sin(q.x * 11.0 + b * 40.0), 1.0)), r = oWorld(reflect(oRd, n));',
      '  float f = 0.075 + 0.925 * pow(1.0 - clamp(-oRd.z, 0.0, 1.0), 5.0); vec3 day = skyAt(vec3(vF.x, 0.75, vF.y) * 0.8, 6.0), m = skyAt(r, 1.0);',
      '  m = mix(day * vec3(0.52, 0.47, 0.40), m, smoothstep(-0.02, 0.34, r.y + a * 0.12));',   // low down it is the other side of the street that shows, not the sky
      '  vec3 c = shop ? oShop(q, oRd, day) : oRoom(q, oRd, up, day);',
      '  if (!shop) {',   // curtains
      '    float k = oh(41.0), x = abs(q.x) / oHw, y = q.y / oH, fo = q.x * 70.0 + 3.0 * sin(q.y * 2.0 + k * 30.0), w = 0.0, th = 0.85; vec3 cc = mix(vec3(0.66, 0.64, 0.58), mix(vec3(0.52, 0.38, 0.22), vec3(0.42, 0.20, 0.15), step(0.5, oh(43.0))), step(0.72, oh(42.0)));',
      '    if (k < 0.40) w = cv(x - (0.52 + 0.14 * y * y + 0.02 * sin(fo * 0.4)), oPx.x / oHw); else if (k < 0.60) { w = 1.0; th = 0.62; } else if (k < 0.72) { w = cv(0.56 - y, oPx.y / oH); th = 0.7; } else if (k < 0.80) w = cv(y - 0.35 - 0.4 * oh(44.0), oPx.y / oH);',
      '    if (w > 0.0) { float s = 0.80 + 0.20 * sin(fo) * (1.0 - smoothstep(0.01, 0.06, oPx.x)); vec3 l = day * 0.28 + oSunL * (oSunIn(q, z + 0.05) * max(oSd.z, 0.0) * oShade) + (oh(21.0) < 0.04 + 0.5 * uLit ? vec3(1.1, 0.66, 0.30) * (0.12 + 0.5 * uLit) : vec3(0.0)); c = mix(c, cc * s * l, w * th); }',
      '  }',
      '  return mix(c, m, f);',
      '}',

      // ---- what is behind the wall's face at p
      'OS oInner(vec2 p) {',
      '  OS s = OS(vWc, vec3(0.0, 0.0, 1.0), vec3(0.0), 0.88, 1.0, 1.0, 1.0); float D = vS.z; vec2 q, n; float z = oHit(p, oRd, D, q, n); s.s = oSunIn(q, z);',
      '  if (dot(n, n) > 0.0) {',   // the sides of the recess
      '    s.n = vec3(n, 0.0); s.c = n.y > 0.5 ? (oKd == 4.0 ? vec3(0.34, 0.27, 0.20) : vec3(0.56, 0.53, 0.47)) : mix(vWc, vec3(0.72, 0.70, 0.64), oKd == 4.0 || oKd > 7.5 ? 0.12 : 0.5);',
      '    s.o = oKd == 9.0 ? 0.62 * exp(-z * 3.2) : mix(0.82, oKd == 4.0 ? 0.30 : 0.5, z / D) * (n.y < -0.5 ? 0.75 : 1.0); s.c *= 1.0 - 0.45 * exp((z - D) / 0.018) * step(oKd, 3.5);',
      '    return s;',
      '  }',
      '  float ax = abs(q.x), od = -oOut(q); vec3 wc = oh(12.0) < 0.62 ? vec3(0.72, 0.70, 0.63) : oh(12.0) < 0.82 ? vec3(0.20, 0.105, 0.052) : vSc;',
      '  s.o = 0.62 * (0.55 + 0.45 * smoothstep(0.0, 0.16, od));',
      '  if (oKd == 0.0 || oKd == 1.0 || oKd == 5.0) {',   // a window, or a glazed door to a balcony
      '    float hy = oKd == 1.0 ? min(0.62, oH * 0.28) : 0.0, two = step(0.36, oHw), gx = two > 0.5 ? min(ax - 0.05, oHw - 0.085 - ax) : oHw - 0.085 - ax, gy = min(q.y - 0.09 - hy, od - 0.085);',
      '    float rows = max(2.0, floor((oH - hy) / 0.50 + 0.5)), rh = (oH - hy) / rows, ry = (q.y - hy) / rh, fy = abs(fract(ry + 0.5) - 0.5) * rh - 0.013;',
      '    float g = cv(gx, oPx.x) * cv(min(gy, fy), oPx.y), ed = min(gx, min(gy, fy));',
      '    s.c = wc * (0.93 + 0.14 * oh(13.0)) * mix(0.62, 1.0, smoothstep(0.0, 0.010 + oPx.x, -ed)) * (1.0 - 0.6 * two * ln(ax, 0.004, oPx.x)); s.r = 0.55;',
      '    if (hy > 0.0 && q.y < hy + 0.05) oPanel(s, vec2(two > 0.5 ? ax : ax * 1.0, q.y), vec2(two > 0.5 ? oHw * 0.5 - 0.018 : 0.0, hy * 0.5 + 0.035), vec2(two > 0.5 ? oHw * 0.5 - 0.066 : oHw - 0.085, hy * 0.5 - 0.055));',
      '    if (g > 0.0) { vec3 e = oGlass(q, z, vec2(step(0.0, q.x) * two, floor(ry)), oKd == 1.0 ? 0.0 : 0.95, false); s.e = e * g * mix(0.55, 1.0, smoothstep(0.0, 0.03, ed)); s.c *= 1.0 - g; s.o = mix(s.o, 0.0, g); s.r = mix(s.r, 1.0, g); }',
      '  } else if (oKd == 2.0) {',   // a panelled door, a fanlight over it when it is arched
      '    float th = oRr > 0.0 ? oHs + 0.06 : 10.0, two = step(0.56, oHw); s.c = oGrain(q, vSc) * (1.0 - 0.75 * two * ln(ax, 0.005, oPx.x)) * (1.0 - 0.6 * cv(0.012 - od, oPx.x)); s.r = 0.52;',
      '    if (q.y < th - 0.05) { float hx = two > 0.5 ? oHw * 0.5 : 0.0, bx = two > 0.5 ? oHw * 0.5 - 0.095 : oHw - 0.13, y1 = min(th, oH) - 0.12; vec2 qa = vec2(two > 0.5 ? ax : q.x, q.y);',
      '      oPanel(s, qa, vec2(hx, 0.14 + (y1 * 0.34 - 0.10) * 0.5), vec2(bx, (y1 * 0.34 - 0.10) * 0.5)); oPanel(s, qa, vec2(hx, y1 * 0.34 + 0.14 + y1 * 0.07), vec2(bx, y1 * 0.07)); oPanel(s, qa, vec2(hx, y1 * 0.755 + 0.09), vec2(bx, y1 * 0.245 - 0.09));',
      '      float kn = length(q - vec2(two > 0.5 ? 0.075 : oHw - 0.14, 1.04)) - 0.030, kc = cv(-kn, oPx.x); s.c = mix(s.c, vec3(0.55, 0.37, 0.12), kc); s.r = mix(s.r, 0.28, kc); s.n = normalize(mix(s.n, vec3((q - vec2(two > 0.5 ? 0.075 : oHw - 0.14, 1.04)) * 22.0, 1.0), kc)); }',
      '    else if (oRr > 0.0) { vec2 o = q - vec2(0.0, oHs + 0.02); float an = atan(o.y, abs(o.x)), rd = length(o), sp = abs(fract(an / 0.5236 + 0.5) - 0.5) * 0.5236 * rd - 0.012, g = cv(min(min(od - 0.07, o.y - 0.05), min(sp, abs(rd - 0.2) - 0.012)), oPx.x); if (g > 0.0) { s.e = oGlass(q, z, vec2(floor(an / 0.5236), 3.0), -2.0, false) * g; s.c *= 1.0 - g; s.o *= 1.0 - g; } }',
      '  } else if (oKd == 3.0) {',   // a shop front: a stall riser, posts, a door on one side, a row of small panes over it all
      '    float ds = oh(14.0) < 0.5 ? -1.0 : 1.0, dx = (oHw - 0.62) * ds, inD = step(abs(q.x - dx), 0.55), tr = min(2.12, oH - 0.4);',
      '    float ed = min(min(od - 0.08, abs(abs(q.x - dx) - 0.55) - 0.045), min(abs(q.y - tr) - 0.045, q.y - (inD > 0.5 ? 0.34 : 0.52))), wx = q.x + ds * oHw * 0.18; if (inD < 0.5 && oHw > 1.2) ed = min(ed, abs(fract(wx / 1.05) - 0.5) * 1.05 - 0.022); if (q.y > tr) ed = min(ed, abs(fract(q.x / 0.42) - 0.5) * 0.42 - 0.012);',
      '    float g = cv(ed, max(oPx.x, oPx.y)); s.c = oGrain(q, vSc) * mix(0.6, 1.0, smoothstep(0.0, 0.014, -ed)); s.r = 0.45;',
      '    if (q.y < 0.5) { if (inD > 0.5) oPanel(s, q, vec2(dx, 0.18), vec2(0.40, 0.12)); else { float pw = 0.9, pc = (floor(q.x / pw) + 0.5) * pw; oPanel(s, q, vec2(pc, 0.27), vec2(pw * 0.5 - 0.07, 0.17)); } }',
      '    if (g > 0.0) { s.e = oGlass(q, z, vec2(floor(q.x / 1.05), q.y > tr ? 2.0 : inD), 0.0, true) * g; s.c *= 1.0 - g; s.o *= 1.0 - g; }',
      '  } else if (oKd == 4.0) {',   // a loggia: its back wall, a shuttered door in it
      '    s.c = vWc * 0.96; s.o = 0.34 + 0.12 * smoothstep(0.0, 1.0, od); float dd = min(0.5 - ax, 2.15 - q.y); s.c = mix(s.c, vec3(0.62, 0.59, 0.52), cv(dd + 0.1, oPx.x)); if (dd > 0.0) { s.c = vSc * (0.55 + 0.45 * smoothstep(0.1, 0.5, fract(q.y / 0.05))) * (1.0 - 0.7 * ln(ax, 0.006, oPx.x)); s.o *= 0.9; }',
      '  } else if (oKd == 6.0) {',   // a gate of planks on iron straps
      '    float pk = fract(q.x / 0.145), id = floor(q.x / 0.145); s.c = oBoard(id, pk - 0.5, q.y, vSc) * (0.82 + 0.36 * oh2(vec2(id, 2.0))) * (1.0 - 0.7 * ln(min(pk, 1.0 - pk), 0.045, oPx.x / 0.145)) * (1.0 - 0.75 * ln(ax, 0.006, oPx.x)); s.r = 0.75;',
      '    float st = min(0.035 - min(abs(q.y - oH * 0.2), abs(q.y - oH * 0.78)), ax - oHw * 0.3), sc = cv(st, oPx.y); s.c = mix(s.c, vec3(0.045, 0.04, 0.036), sc); s.r = mix(s.r, 0.5, sc);',
      '  } else if (oKd == 7.0) { s.c = vWc * 0.93; s.o = 0.72; s.r = 0.9; }',
      '  else if (oKd == 9.0) { s.c = vWc * 0.4; s.o = 0.05; s.r = 1.0; }',
      '  else {',   // leaded glass in small diamond panes; stone tracery in it when it is wide (two lights under a circle) or round (a rose)
      '    float st = 1.0, hw = oHw;',   // metres into the glass from the nearest stone
      '    if (vS.w < 0.0) { vec2 o = q - oCc; float r = length(o), sg = hw > 0.8 ? 0.62832 : 0.7854, a = abs(fract(atan(o.y, o.x) / sg) - 0.5) * sg, c = hw * 0.68;',
      '      st = r < hw * 0.28 ? hw * 0.21 - r : min((0.5 * sg - a) * r - 0.035, r - hw * 0.35); if (r > c) st = min(st, c * sin(0.5 * sg) - 0.035 - length(vec2(r * cos(a) - c, r * sin(a)))); }',
      '    else if (hw > 0.52) { float m = hw * 0.5, pt = step(1e-4, oPt), ty = oHs - 0.1 * hw * pt, c = m * 0.6 * pt; vec2 e = vec2(abs(ax - m), q.y - ty);',
      '      st = q.y < ty ? ax - 0.055 : m - 0.05 + c - length(vec2(e.x + c, e.y)); st = max(st, hw * 0.29 - length(q - vec2(0.0, oHs + mix(hw * 0.667, (oH - oHs) * 0.55, pt)))); }',
      '    vec2 l = vec2(q.x + q.y * 0.62, q.x - q.y * 0.62) / 0.17, f = abs(fract(l) - 0.5); float ld = (0.5 - max(f.x, f.y)) * 0.17, g = cv(min(min(od - 0.05, st), ld - 0.006), oPx.x), a = oh2(floor(l)), ms = cv(-max(min(od - 0.05, st), -1.0), oPx.x); vec3 r = oWorld(reflect(oRd, normalize(vec3((a - 0.5) * 0.12, (oh2(floor(l) + 9.0) - 0.5) * 0.12, 1.0))));',
      '    s.c = vec3(0.035); s.r = 0.6; float f0 = 0.08 + 0.92 * pow(1.0 - clamp(-oRd.z, 0.0, 1.0), 5.0); s.e = g * (skyAt(r, 2.0) * f0 + vec3(0.020, 0.024, 0.030) * (0.6 + a) + vec3(0.9, 0.5, 0.2) * 0.25 * uLit * (0.5 + a)); s.o *= 0.5;',
      '    s.c = mix(s.c, vWc * 1.04, ms); s.r = mix(s.r, 0.85, ms); s.o = mix(s.o, 0.85, ms); s.n = normalize(s.n + vec3(0.0, 0.25, 0.0) * ms * smoothstep(-0.03, 0.0, st));',
      '  }',
      '  return s;',
      '}',

      // ---- what is on the wall round it at p
      'float oRect(vec2 p, vec2 a, vec2 b) { vec2 d = min(p - a, b - p); return min(d.x, d.y); }',   // metres inside a rectangle
      // shade on the wall from something at that rectangle, o metres thick and fixed to it: the sun's (y), and a soft dark edge round it (x)
      'vec2 oCast(vec2 p, vec2 a, vec2 b, float o) {',
      '  float s = 0.0; if (oSd.z > 0.04) { vec2 v = oSd.xy * (o / oSd.z); v += vec2(1e-4) * (step(0.0, v) * 2.0 - 1.0); vec2 t0 = (a - p) / v, t1 = (b - p) / v, l = min(t0, t1), h = max(t0, t1); s = cv(oRect(p + v * clamp(0.5 * (max(l.x, l.y) + min(h.x, h.y)), 0.0, 1.0), a, b), 0.014 + oPx.x); }',
      '  return vec2(0.34 * exp(min(0.0, oRect(p, a, b)) / 0.04), s);',
      '}',
      'void oOver(inout OS s, vec3 c, vec3 n, float r, float o, float k) { s.a = mix(s.a, 1.0, k); float w = k / max(s.a, 1e-3); s.c = mix(s.c, c, w); s.n = normalize(mix(s.n, n, w)); s.r = mix(s.r, r, w); s.o = mix(s.o, o, w); s.s = mix(s.s, 1.0, w); }',
      'OS oOuter(vec2 p, float d) {',
      '  OS s = OS(vec3(0.0), vec3(0.0, 0.0, 1.0), vec3(0.0), 1.0, 0.0, 0.0, 0.0); float eg = mod(vK.z, 8.0), sill = step(vK.z, 7.5) * (oKd == 0.0 || oKd == 5.0 || oKd == 8.0 ? 1.0 : 0.0), ax = abs(p.x); vec2 sh = vec2(0.0); bool flat_ = vF.w < 0.5; vec3 tr = eg > 2.5 ? vec3(0.55, 0.50, 0.42) : mix(vec3(0.74, 0.72, 0.66), vWc, 0.18);',
      '  if (eg > 0.5) {',   // the surround
      '    float bw = eg > 2.5 ? 0.17 : 0.13, k = cv(min(bw - d, p.y + (sill > 0.5 ? 0.0 : 0.6)), oPx.x); sh.x = max(sh.x, 0.30 * exp(-max(0.0, d - bw) / 0.03) * step(min(oHs, 0.0), p.y));',
      '    if (oSd.z > 0.04) { vec2 r = p + oSd.xy * (0.03 / oSd.z); sh.y = max(sh.y, cv(min(bw - oOut(r), r.y), 0.01 + oPx.x)); }',
      '    vec2 gd = p.y > oHs && oRr > 0.0 ? normalize(vec2(p.x + sign(p.x) * oPt, p.y - oCc.y)) : ax > oHw ? vec2(sign(p.x), 0.0) : vec2(0.0, 1.0); float bv = smoothstep(bw - 0.016, bw, d) - smoothstep(0.014, 0.0, d), jt = eg > 2.5 ? ln(abs(fract((p.y > oHs && oRr > 0.0 ? atan(p.x, p.y - oCc.y) * oRr : ax > oHw ? p.y : p.x) / 0.42) - 0.5) * 0.42, 0.004, oPx.x) : 0.0;',
      '    oOver(s, tr * (0.94 + 0.12 * oh2(vec2(floor(p.y / 0.42), 2.0)) * step(2.5, eg)) * (1.0 - 0.45 * jt), normalize(vec3(gd * bv * 0.9, 1.0)), 0.8, 0.95, k);',
      '  }',
      '  if (eg > 1.5 && eg < 2.5) {',   // its cornice: two mouldings, the upper one further out
      '    vec2 a = vec2(-oHw - 0.23, oH + 0.13), b = vec2(oHw + 0.23, oH + 0.26); sh = max(sh, oCast(p, a, b, 0.12)); float y = (p.y - a.y) / 0.13, up = step(0.46, y);',
      '    if (flat_) oOver(s, tr, y < 0.46 ? normalize(vec3(0.0, -0.35, 0.9)) : y > 0.9 ? vec3(0.0, 0.7, 0.7) : vec3(0.0, 0.0, 1.0), 0.8, mix(0.5, 1.0, up), cv(oRect(p, a + vec2(0.06 * (1.0 - up), 0.0), b - vec2(0.06 * (1.0 - up), 0.0)), oPx.y));',
      '  }',
      '  if (sill > 0.5) {',
      '    vec2 a = vec2(-oHw - 0.1, -0.075), b = vec2(oHw + 0.1, 0.0); sh = max(sh, oCast(p, a, b, 0.1)); sh.x = max(sh.x, 0.22 * smoothstep(0.10, 0.0, abs(ax - oHw - 0.06)) * smoothstep(-0.5, -0.1, p.y) * step(p.y, 0.0) * oh(51.0));',
      '    if (flat_) oOver(s, vec3(0.60, 0.57, 0.50), p.y > -0.014 ? vec3(0.0, 0.8, 0.6) : vec3(0.0, 0.0, 1.0), 0.7, 1.0, cv(oRect(p, a, b), oPx.y));',
      '  }',
      '  if (vK.y > 0.5 && vK.y < 1.5) {',   // open shutters
      '    float lw = vK.w * 0.01, x = ax - oHw - 0.03, top = oRr > 0.0 ? oH : oH - 0.01; vec2 a = vec2(0.0, 0.01), b = vec2(lw, top); float e = oRect(vec2(x, p.y), a, b); if (oRr > 0.0) e = min(e, -oOut(vec2(oHw - x * oHw / lw, p.y)));',
      '    sh.x = max(sh.x, 0.36 * exp(min(0.0, e) / 0.03)); if (oSd.z > 0.04) { vec2 r = p + oSd.xy * (0.05 / oSd.z); r.x = abs(r.x) - oHw - 0.03; float c = oRect(r, a, b); if (oRr > 0.0) c = min(c, -oOut(vec2(oHw - r.x * oHw / lw, r.y))); sh.y = max(sh.y, cv(c, 0.014 + oPx.x)); }',
      '    if (flat_) { float k = cv(e, oPx.x); if (k > 0.0) { OS t = oLeaf(vec2(x, p.y), vec2(lw, top)); oOver(s, t.c, t.n, t.r, t.o, k); } }',
      '  }',
      // the shade is the wall's own colour with the sky's light alone on it
      '  float k = max(sh.x, sh.y * 0.92 * oShade * step(0.04, oSd.z)); if (k > s.a + 0.004) { float a = 1.0 - (1.0 - k) * (1.0 - s.a), w = s.a / a; s.c = mix(vWc * 0.8, s.c, w); s.r = mix(0.9, s.r, w); s.o = mix(0.85, s.o, w); s.s *= w; s.a = a; }',
      '  return s;',
      '}'
    ].join('\n');
  }
  // one louvred leaf: q from its foot at the hinge, b its size
  var LEAF = [
    'OS oLeaf(vec2 q, vec2 b) {',
    '  OS s = OS(vSc * (0.88 + 0.24 * oh(15.0)), vec3(0.0, 0.0, 1.0), vec3(0.0), 0.62, 1.0, 0.95, 1.0); float m = b.y * 0.44, bd = min(min(q.x, b.x - q.x), min(min(q.y, b.y - q.y), abs(q.y - m) + 0.02)) - 0.062, w = cv(bd, max(oPx.x, oPx.y)), f = fract(q.y / 0.047), px = oPx.y / 0.047;',
    '  float fd = 1.0 - smoothstep(0.12, 0.4, px); s.c *= mix(1.0, 1.0 + 0.16 * (0.5 - f) * fd - 0.72 * pl(f, 0.14, px), w) * mix(1.0, 0.55, ln(abs(bd), 0.004, max(oPx.x, oPx.y)));',
    '  s.n = normalize(vec3(0.0, w * 0.62 * mix(0.6, step(0.2, f), fd), 1.0)); return s;',
    '}'
  ].join('\n');
  var MAIN = [
    'oSunL = directionalLights[0].color * 0.3183; oRd = normalize(vRay); oSd = vec3(dot(uSunW, vec3(vF.y, 0.0, -vF.x)), uSunW.y, dot(uSunW, vec3(vF.x, 0.0, vF.y))); oPx = abs(dFdx(vQ)) + abs(dFdy(vQ));',
    'oHw = vS.x * 0.5; oH = vS.y; oKd = vK.x; oRr = vS.w > 0.0 ? (oHw * oHw + vS.w * vS.w) / (2.0 * vS.w) : vS.w < 0.0 ? oHw : 0.0; oHs = vS.w < 0.0 ? -1.0 : oH - vS.w; oCc = vec2(0.0, oH - oRr);',
    'if (vS.w > oHw) { oPt = (vS.w * vS.w - oHw * oHw) / (2.0 * oHw); oRr = oHw + oPt; oCc.y = oHs; }',
    'oShade = sunShade(0.0, oSd.z);',
    'float oD = oOut(vQ), oE = max(oPx.x, oPx.y) * 0.5; OS oA;',
    'if (oD > oE) oA = oOuter(vQ, oD);',
    'else {',
    '  oA = oInner(vQ);',
    '  if (vK.y > 1.5) {',   // shutters pulled to: both leaves, or one
    '    vec2 r = vQ + oRd.xy * (0.05 / max(-oRd.z, 0.1)); float x = abs(r.x); if (oOut(r) < 0.0 && (vK.y < 2.5 || r.x * (oh(16.0) - 0.5) > 0.0)) { oA = oLeaf(vec2(oHw - x, r.y), vec2(oHw - 0.004, oH)); oA.s = oSunIn(r, 0.05); oA.c *= 1.0 - 0.7 * ln(x, 0.004, oPx.x); }',
    '  }',
    '  if (oKd == 4.0 || oKd == 5.0) {',   // iron in front: a rail before a loggia, bars before a ground-floor window
    '    vec2 r = vQ + oRd.xy * ((oKd == 4.0 ? 0.12 : 0.03) / max(-oRd.z, 0.1)); float b = ln((0.5 - abs(fract(r.x / 0.115) - 0.5)) * 0.115, 0.008, oPx.x), top = oKd == 4.0 ? 1.0 : oH;',
    '    b = max(b, oKd == 4.0 ? max(ln(abs(r.y - 0.99), 0.022, oPx.y), ln(abs(r.y - 0.10), 0.014, oPx.y)) : ln((0.5 - abs(fract(r.y / 0.5) - 0.5)) * 0.5, 0.012, oPx.y)) * step(r.y, top + 0.02) * step(oOut(r), 0.0); if (r.y > top) b = 0.0;',
    '    float is = oSunIn(r, 0.05); oA.c = mix(oA.c, vec3(0.03, 0.028, 0.026), b); oA.e *= 1.0 - b; oA.n = normalize(mix(oA.n, vec3(0.3, 0.0, 1.0), b)); oA.r = mix(oA.r, 0.5, b); oA.s = mix(oA.s, is, b); oA.o = mix(oA.o, 0.9, b);',
    '  }',
    '  if (oD > -oE) { OS b = oOuter(vQ, max(oD, 0.0)); float k = 0.5 + 0.5 * oD / oE, a = 1.0 - k + k * b.a; k = k * b.a / max(a, 1e-3); oA.c = mix(oA.c, b.c, k); oA.e *= 1.0 - k; oA.n = normalize(mix(oA.n, b.n, k)); oA.r = mix(oA.r, b.r, k); oA.s = mix(oA.s, b.s, k); oA.o = mix(oA.o, b.o, k); oA.a = a; }',
    '}',
    'if (oA.a < 0.01) discard;',
    'diffuseColor = vec4(oA.c, oA.a); oSun = oA.s; oSky = oA.o; oRough = oA.r; oNm = oA.n; oEm = oA.e;'
  ].join('\n');

  // the solid pieces' own colours: a shutter's louvres, stone, plaster
  var TMAIN = [
    'oPx = abs(dFdx(vT.xy)) + abs(dFdy(vT.xy)); oHw = vS.x * 0.5; oH = vS.y; oRr = vS.w > 0.0 ? (oHw * oHw + vS.w * vS.w) / (2.0 * vS.w) : 0.0; oHs = oH - vS.w; oCc = vec2(0.0, oH - oRr); vec3 tN = normalize(vNormal); float fr = step(0.5, dot(tN, (viewMatrix * vec4(vF.x, 0.0, vF.y, 0.0)).xyz)); oRough = 0.75;',
    'if (vT.w < 1.5) {',
    '  if (oRr > 0.0 && oOut(vec2(oHw - vT.x * oHw / vTs.x, vT.y)) > 0.0) discard;',
    '  OS t = oLeaf(vT.xy, vec2(vTs.x, vTs.y + 0.01)); diffuseColor.rgb = fr > 0.5 ? t.c : vSc * 0.9; oRough = 0.6; if (fr > 0.5) tN = normalize(tN + (viewMatrix * vec4(0.0, t.n.y, 0.0, 0.0)).xyz * 0.9);',
    '} else if (vT.w < 2.5) { diffuseColor.rgb = vec3(0.60, 0.57, 0.50) * (0.92 + 0.12 * oh(33.0)); oSky = tN.y < 0.0 ? 0.7 : 1.0; }',
    'else { diffuseColor.rgb = mix(vec3(0.74, 0.72, 0.66), vWc, 0.18); oSky = mix(0.8, 1.0, step(3.5, vT.w)); }'
  ].join('\n');
  function material() {
    var low = RP.R.qname === 'low';
    O.U.uSunW.value = RP.R.sunDir; O.U.uTrim.value = O.TRIM[RP.R.qname];
    function share(sh) {
      Object.keys(O.U).forEach(function (k) { sh.uniforms[k] = O.U[k]; });
      sh.uniforms.tSky = RP.Sky.U.tSky; sh.uniforms.uSky = RP.Sky.U.uSky; sh.uniforms.uGround = RP.Sky.U.uGround; sh.uniforms.uAfter = RP.Sky.U.uAfter; sh.uniforms.uSA = RP.Scans.uSA; sh.uniforms.uSB = RP.Scans.uSB;
    }
    var frame = 'vec3 oNz = vec3(sin(oP.w), 0.0, cos(oP.w)), oTx = vec3(oNz.z, 0.0, -oNz.x); vec3 objectNormal = oNz;', LIT = '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= oSky; reflectedLight.indirectSpecular *= oSky;';
    var code = frag(low).replace('float oRect(vec2 p, vec2 a, vec2 b)', LEAF + '\nfloat oRect(vec2 p, vec2 a, vec2 b)');
    var m = O.mat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 });
    m.defines = Object.assign({}, m.defines, { SUN_SHADE: 'oShade', SUN_PART: 'oSun' });
    m.onBeforeCompile = function (sh) {
      share(sh);
      sh.vertexShader = VERT + '\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', frame).replace('#include <begin_vertex>', VBODY);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', code + '\nvoid main() {').replace('#include <map_fragment>', MAIN)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = oRough;')
        .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * oWorld(oNm));')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += oEm;').replace('#include <lights_fragment_end>', LIT);
    };
    m.customProgramCacheKey = function () { return 'open6' + (low ? 'L' : ''); };
    if (!O.U.uTrim.value) return;
    // (the leaf's and the outline's functions are cut out of the same code)
    var need = ['struct OS', 'float oh(float', 'float oh2(', 'float cv(', 'float ln(', 'float pl(', 'float oOut('].map(function (k) { var i = code.indexOf(k); return code.slice(i, code.indexOf('\n', i)); }).join('\n');
    var t = O.trimMat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    t.onBeforeCompile = function (sh) {
      share(sh);
      sh.vertexShader = VERT + '\nattribute float aPiece; varying vec4 vT; flat varying vec3 vTs;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', frame + '\n' + TBODY).replace('#include <begin_vertex>', '');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'flat varying vec4 vS; flat varying vec4 vK; flat varying vec3 vSc; flat varying vec3 vWc; flat varying vec4 vF; varying vec4 vT; flat varying vec3 vTs; vec2 oPx, oCc; float oHw, oH, oHs, oRr, oPt = 0.0, oSky = 1.0, oRough = 0.8;\n' + need + '\n' + LEAF + '\nvoid main() {')
        .replace('#include <map_fragment>', TMAIN).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = oRough;').replace('#include <normal_fragment_maps>', 'normal = tN;').replace('#include <lights_fragment_end>', LIT);
    };
    t.customProgramCacheKey = function () { return 'openTrim4'; };
  }
})();
