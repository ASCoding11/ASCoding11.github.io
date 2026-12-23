/*
 * Gun, tool and melee models (RP.GunModels), made in code. Every design is invented: no real maker's shapes, marks or logos.
 *
 * How one is made: a builder B.<id> adds pieces with add(material, geometry, part): side outlines cut out and bevelled (prof),
 * cross-sections drawn along the barrel (bar), rounded grips, stocks and handguards (loft), turned barrels and scopes with a real
 * hole at the muzzle (barrel, lathe), and dark cuts for ports and serrations (cut). Pieces with no part are the body; the others
 * (slide, bolt, pump, cyl, barrels, hammer, trig, mag) hang on their own pivot and MOVE. It all shares ONE material: colour, roughness, metal and
 * kind (plain, wood, chequered, cast) are in the vertices, and the shader adds grain, smudges, scratches and bright worn edges
 * (worked out from how sharply the surface turns). So a gun is one draw call and one more for each moving part.
 *
 * Contract: barrel along +Z, up +Y, metres, origin in the middle of the right-hand grip. userData.muzzle, .gripL (left hand, long guns),
 * .eject, .mag (the magazine group, chars.js takes it out and puts it back), .oneHand, .len. GM.setFar(g, 0 | 1 | 2) picks the full model, a plain one
 * of the same shape, or boxes. GM.shot(g) and GM.work(g, dt, state) work the action; GM.pose(g, {slide: 0..1, …}) sets parts by hand.
 */
(function () {
  'use strict';
  var T = THREE, D = Math.PI / 180;
  var GM = RP.GunModels = {};

  // ------------------------------------------------------------------ the one material
  // [colour, roughness, metal, kind]: kind 0 plain, 1 wood, 2 chequered, 3 rough cast (polymer, rubber, brick)
  var S = {
    blued: ['#3a3e45', 0.46, 0.92, 0], parker: ['#4d4f4d', 0.62, 0.85, 0], steel: ['#8d9196', 0.4, 1, 0], alu: ['#b2b6ba', 0.38, 0.95, 0], blade: ['#c6cacd', 0.27, 1, 0], brass: ['#bd9650', 0.36, 1, 0],
    poly: ['#26272a', 0.62, 0, 3], polyg: ['#212225', 0.72, 0, 2], tan: ['#86755a', 0.66, 0, 3], tang: ['#786850', 0.76, 0, 2], green: ['#4c5442', 0.66, 0, 3], rubber: ['#1a1a1b', 0.92, 0, 3], wood: ['#7a4a2a', 0.45, 0, 1], woodg: ['#6b4025', 0.6, 0, 2],
    grip: ['#3a281c', 0.8, 0, 3], black: ['#060607', 0.95, 0, 0], glass: ['#0a1016', 0.06, 0.25, 0], dot: ['#e6e4da', 0.6, 0, 0], red: ['#962f22', 0.5, 0, 0], yellow: ['#dcb51e', 0.55, 0, 3], clay: ['#9a5138', 0.95, 0, 3], orange: ['#c9561c', 0.55, 0, 0]
  };
  var MAT = null;
  function detailTex() {   // r fine grain, g soft smudges, b hairline scratches: tiles
    var n = 256, d = new Uint8Array(n * n * 4), r = RP.M.rng(41), i, k, g = new Float32Array(n * n), b = new Float32Array(n * n);
    for (k = 0; k < 46; k++) { var cx = r() * n, cy = r() * n, R = 14 + r() * 40, a = (r() - 0.5) * 0.9; for (var y = -R | 0; y < R; y++) for (var x = -R | 0; x < R; x++) { var q = 1 - (x * x + y * y) / (R * R); if (q > 0) g[((cy + y + n * 2 | 0) % n) * n + (cx + x + n * 2 | 0) % n] += a * q * q; } }
    for (k = 0; k < 90; k++) { var sx = r() * n, sy = r() * n, an = (r() < 0.7 ? (r() - 0.5) * 0.7 : r() * 6.28), L = 12 + r() * 70, s = 0.35 + r() * 0.65; for (i = 0; i < L; i++) b[((sy + Math.sin(an) * i + n * 2 | 0) % n) * n + (sx + Math.cos(an) * i + n * 2 | 0) % n] = s * Math.sin(i / L * 3.14); }
    for (i = 0; i < n * n; i++) { d[i * 4] = 128 + (r() - 0.5) * 200; d[i * 4 + 1] = Math.max(0, Math.min(255, 128 + g[i] * 110)); d[i * 4 + 2] = b[i] * 255; d[i * 4 + 3] = 255; }
    var t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  GM.material = function () {
    if (MAT) return MAT;
    MAT = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1 }); MAT.name = 'gun';
    var tx = { value: detailTex() };
    MAT.onBeforeCompile = function (s) {
      s.uniforms.uGrain = tx;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSurf; varying vec3 vSurf, vGp, vGn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf; vGp = position; vGn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGrain; varying vec3 vSurf, vGp, vGn; float gRough, gMetal;')
        .replace('#include <color_fragment>', ['#include <color_fragment>', '{ vec3 an = abs(vGn); vec2 q = an.x > max(an.y, an.z) ? vGp.zy : an.y > an.z ? vGp.zx : vGp.xy;',
          '  vec3 g = texture2D(uGrain, q * 17.0).rgb; vec3 g2 = texture2D(uGrain, q * 5.3 + 0.37).rgb; float metal = step(0.5, vSurf.y), k = vSurf.z;',
          // an edge is where the surface turns fast (per metre) and outward: handled steel shines there, polymer goes a little grey
          '  vec3 px = dFdx(vGp), py = dFdy(vGp), nx = dFdx(vGn), ny = dFdy(vGn); float cv = max(dot(nx, px) / max(dot(px, px), 1e-12), dot(ny, py) / max(dot(py, py), 1e-12));',
          '  float edge = smoothstep(170.0, 620.0, cv) * smoothstep(0.004, 0.0012, length(px) + length(py)) * smoothstep(0.32, 0.62, g2.g + (g.r - 0.5) * 0.35);',
          '  float scr = g.b * 0.55 + g2.b * 0.45;',
          '  if (k > 0.5 && k < 1.5) { float w = texture2D(uGrain, vec2(vGp.z * 1.3, (vGp.y + vGp.x * 0.6) * 21.0)).g * 0.7 + texture2D(uGrain, vec2(vGp.z * 4.0, (vGp.y - vGp.x * 0.4) * 60.0)).r * 0.3; diffuseColor.rgb *= 0.5 + w * w * 1.9; }',
          '  if (k > 1.5 && k < 2.5) { vec2 c = vec2(q.x + q.y, q.x - q.y) * 420.0; vec2 f = abs(fract(c) - 0.5); vec2 fw = fwidth(c); float ln = max(smoothstep(0.36, 0.48, f.x), smoothstep(0.36, 0.48, f.y)); diffuseColor.rgb *= 1.0 - 0.5 * mix(ln, 0.36, clamp(max(fw.x, fw.y) * 1.6, 0.0, 1.0)); }',
          '  float fine = (g.r - 0.5) * smoothstep(0.0022, 0.0006, length(px) + length(py));',
          '  diffuseColor.rgb *= 1.0 + fine * (k > 2.5 ? 0.34 : 0.1) + (g2.g - 0.5) * 0.24;',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.7 + 0.012, vec3(0.42, 0.43, 0.44), metal), edge * mix(0.45, 0.62, metal)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + 0.02 * metal, scr * 0.32);',
          '  gRough = clamp(vSurf.x + (g2.g - 0.5) * 0.3 + fine * 0.18 - scr * 0.1 - edge * 0.12, 0.05, 1.0); gMetal = vSurf.y; }'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;');
    };
    MAT.customProgramCacheKey = function () { return 'gun1'; };
    return MAT;
  };

  // ------------------------------------------------------------------ shapes. LO: the plain version (fewer sides, no small things)
  var LO = false, parts = null, moves = null;
  function add(mat, geo, part) { if (!geo) return; if (Array.isArray(geo)) { geo.forEach(function (g) { add(mat, g, part); }); return; } (parts[part || 'body'] = parts[part || 'body'] || []).push([mat, geo]); }
  function fine(mat, geo, part) { if (!LO) add(mat, geo(), part); }   // (small things: a function, so the plain version never makes them)
  // a side outline [z, y] (4 numbers: a curve through a control point), cut out `width` thick across x, edges rounded by b
  function prof(pts, width, b, holes) {
    function path(P, o) { o.moveTo(P[0][0], P[0][1]); for (var i = 1; i < P.length; i++) { var p = P[i]; if (p.length === 4) o.quadraticCurveTo(p[0], p[1], p[2], p[3]); else o.lineTo(p[0], p[1]); } return o; }
    b = b == null ? 0.0015 : b; if (LO && b < 0.003) b = 0;
    var sh = path(pts, new T.Shape()); if (holes) holes.forEach(function (h) { sh.holes.push(path(h, new T.Path())); });
    var g = new T.ExtrudeGeometry(sh, { depth: Math.max(0.0004, width - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: LO ? 1 : 3, curveSegments: LO ? 3 : 8 });
    g.rotateY(-Math.PI / 2); g.translate((width - 2 * b) / 2, 0, 0); return g;
  }
  // a cross-section, its right half [x, y] from the bottom up, drawn from z0 to z1
  function bar(half, z0, z1, b) {
    b = b == null ? 0.0012 : b; if (LO) b = 0;
    var sh = new T.Shape(), P = half.concat(half.slice().reverse().map(function (p) { return [-p[0], p[1]]; }).filter(function (p) { return p[0] !== 0; }));
    P.forEach(function (p, i) { if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); });
    var g = new T.ExtrudeGeometry(sh, { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2 }); g.translate(0, 0, z0 + b); return g;
  }
  function box(w, h, d, x, y, z, b) {
    if (!LO && Math.min(w, h, d) > 0.0055) { b = b || Math.min(0.0014, Math.min(w, h, d) * 0.2); var g = prof([[-d / 2, -h / 2], [d / 2, -h / 2], [d / 2, h / 2], [-d / 2, h / 2]], w, b); g.translate(x || 0, y || 0, z || 0); return g; }
    var q = new T.BoxGeometry(w, h, d); q.translate(x || 0, y || 0, z || 0); return q;
  }
  function lathe(p, z0, y, x) { var g = new T.LatheGeometry(p.map(function (q) { return new T.Vector2(Math.max(0, q[0]), q[1]); }), LO ? 9 : 24); g.rotateX(Math.PI / 2); g.translate(x || 0, y || 0, z0 || 0); return g; }
  function tube(r, len, z0, y, x, r2) { var c = Math.min(0.0008, r * 0.2); r2 = r2 == null ? r : r2; return lathe([[0, 0], [r - c, 0], [r, c], [r2, len - c], [r2 - c, len], [0, len]], z0, y, x); }
  function pin(r, len, x, y, z) { var g = new T.CylinderGeometry(r, r, len, LO ? 6 : 14); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return g; }   // across the gun
  // a barrel with a hole in its end
  function barrel(mat, r, hole, z0, len, y, x, part, step) {
    add(mat, lathe((step || [[r, 0]]).concat([[r, len - 0.0015], [r - 0.0012, len], [hole, len]]), z0, y, x), part);
    add('black', lathe([[hole, len], [hole * 0.92, len - 0.028], [0, len - 0.028]], z0, y, x), part);
  }
  // a rounded solid: rings along the gun (dir z: [z, yc, half width, half height, squareness]) or down a grip (dir y: [y, zc, half width, half depth, squareness])
  function loft(rings, dir) {
    var n = LO ? 8 : 22, P = [], I = [], i, j, m = rings.length;
    rings.forEach(function (r) { for (j = 0; j < n; j++) { var a = j / n * 6.28318, c = Math.cos(a), s = Math.sin(a), e = 2 / (r[4] || 2), x = Math.sign(c) * Math.pow(Math.abs(c), e) * r[2], w = Math.sign(s) * Math.pow(Math.abs(s), e) * r[3]; if (dir === 'y') P.push(x + (r[5] || 0), r[0], r[1] + w); else P.push(x + (r[5] || 0), r[1] + w, r[0]); } });
    for (i = 0; i < m - 1; i++) for (j = 0; j < n; j++) { var a0 = i * n + j, a1 = i * n + (j + 1) % n; I.push(a0, a1, a0 + n, a1, a1 + n, a0 + n); }
    [0, m - 1].forEach(function (k, e) { var r = rings[k], c = P.length / 3; if (dir === 'y') P.push(r[5] || 0, r[0], r[1]); else P.push(r[5] || 0, r[1], r[0]); for (j = 0; j < n; j++) { var u = k * n + j, v = k * n + (j + 1) % n; if (e) I.push(c, u, v); else I.push(c, v, u); } });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return out(g);
  }
  // turn a closed solid's faces outward if they came out inside out
  function out(g) {
    var P = g.attributes.position, I = g.index.array, v = 0, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), i;
    for (i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]); c.fromBufferAttribute(P, I[i + 2]); v += a.dot(b.cross(c)); }
    if (v < 0) for (i = 0; i < I.length; i += 3) { var t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return g;
  }
  function round(rings, r, dir) {   // the same, its two ends rounded off by r
    var a = rings[0], b = rings[rings.length - 1], s = b[0] > a[0] ? 1 : -1, k = LO ? [[0.3, 0.6]] : [[0, 0.55], [0.3, 0.8], [0.65, 0.95]], A = [], Z = [];
    k.forEach(function (q) { var c = (1 - q[1]) * r; A.push([a[0] + s * q[0] * r, a[1], a[2] - c, a[3] - c, a[4], a[5]]); Z.unshift([b[0] - s * q[0] * r, b[1], b[2] - c, b[3] - c, b[4], b[5]]); });
    A.push([a[0] + s * r].concat(a.slice(1))); Z.unshift([b[0] - s * r].concat(b.slice(1))); return loft(A.concat(rings.slice(1, -1), Z), dir);
  }
  function rot(g, ax, a, at) { at = at || [0, 0, 0]; g.translate(-at[0], -at[1], -at[2]); g['rotate' + ax.toUpperCase()](a); g.translate(at[0], at[1], at[2]); return g; }
  // cuts: dark slots standing a hair proud of both sides (from a step away they read as cut in)
  function slots(n, z, step, y, h, w, t, lean, part) { fine('black', function () { var o = []; for (var i = 0; i < n; i++) { var g = new T.BoxGeometry(w + 0.0004, h, t || 0.0014); if (lean) g.rotateX(lean); g.translate(0, y, z + i * step); o.push(g); } return o; }, part); }
  function rail(z0, len, y, w, part) { add('blued', box(w || 0.0205, 0.005, len, 0, y + 0.0025, z0 + len / 2), part); fine('blued', function () { var o = []; for (var z = z0 + 0.005; z < z0 + len - 0.004; z += 0.0102) o.push(prof([[z - 0.0026, y + 0.004], [z + 0.0026, y + 0.004], [z + 0.0026, y + 0.0082], [z - 0.0026, y + 0.0082]], (w || 0.0205) + 0.001, 0.0006)); return o; }, part); }
  function screws(list, x, r) { fine('steel', function () { var o = []; list.forEach(function (p) { o.push(pin(r || 0.0024, x * 2 + 0.0008, 0, p[1], p[0])); }); return o; }); }
  // the pistol grip of a long gun, its top at y
  function pgrip(mat, y, rake) { rake = rake == null ? 0.36 : rake; function zc(q) { return q * rake - 0.004; } add(mat, round([[y, zc(y) + 0.003, 0.0135, 0.021, 3], [-0.012, zc(-0.012), 0.0145, 0.0195, 2.7], [-0.04, zc(-0.04), 0.0155, 0.0205, 2.6], [-0.07, zc(-0.07) - 0.001, 0.015, 0.02, 2.6], [-0.09, zc(-0.09) - 0.002, 0.0155, 0.0215, 2.8]], 0.004, 'y')); }
  // trigger guard: a bow from z0 back to z1 forward, hanging d under y; and the trigger on its own pivot
  function guard(mat, z0, z1, y, d, w) {
    add(mat, prof([[z0 - 0.002, y + 0.004], [z1 + 0.003, y + 0.004], [z1 + 0.004, y - d * 0.5, z1 - 0.004, y - d - 0.002], [z0 + 0.012, y - d - 0.002, z0, y - d + 0.006]], w || 0.009, 0.0012, [[[z0 + 0.002, y + 0.002], [z1 - 0.0005, y + 0.002], [z1 - 0.0005, y - d * 0.5, z1 - 0.007, y - d + 0.001], [z0 + 0.012, y - d + 0.001, z0 + 0.003, y - d + 0.008]]]));
    var zt = z0 + (z1 - z0) * 0.42; add('blued', prof([[zt - 0.002, y + 0.003], [zt + 0.0035, y + 0.003], [zt + 0.001, y - 0.008, zt + 0.0055, y - 0.0165], [zt - 0.002, y - 0.012, zt - 0.002, y + 0.003]], 0.006, 0.001), 'trig'); moves.trig = { rot: 'x', by: 0.3, at: [0, y + 0.002, zt] };
  }
  function boxmag(mat, y, zc, len, d, w, curve, part) {   // a magazine, curving forward as it goes down; its base plate
    var a = zc - d / 2, b = zc + d / 2, m = y - len / 2, e = y - len; part = part || 'mag';
    add(mat, prof([[a, y], [b, y], [b + curve * 0.25, m, b + curve, e], [a + curve, e - curve * 0.16], [a + curve * 0.25, m, a, y]], w, 0.0022), part);
    add('poly', prof([[a + curve - 0.002, e - curve * 0.16 + 0.001], [b + curve + 0.003, e + 0.001], [b + curve + 0.003, e - 0.007], [a + curve - 0.002, e - curve * 0.16 - 0.007]], w + 0.004, 0.0018), part);
    fine('brass', function () { return rot(tube(0.0042, 0.022, zc - 0.012, y + 0.0035), 'x', -0.12, [0, y, zc]); }, part);
    fine('black', function () { var o = []; for (var i = 1; i < 4; i++) o.push(prof([[a + 0.006 + curve * i * i / 18, m + len * 0.22 - i * len * 0.17], [b - 0.004 + curve * i * i / 18, m + len * 0.22 - i * len * 0.17], [b - 0.004 + curve * i * i / 18, m + len * 0.22 - i * len * 0.17 - 0.0022], [a + 0.006 + curve * i * i / 18, m + len * 0.22 - i * len * 0.17 - 0.0022]], w + 0.0006, 0)); return o; }, part);
  }
  function scope(z0, len, y, r, mountY) {
    var e = r * 1.42, o = r * 1.62; add('blued', lathe([[e * 0.86, 0], [e, 0.002], [e, 0.05], [r, 0.068], [r, len - 0.085], [o, len - 0.05], [o, len - 0.003], [o * 0.9, len]], z0, y));
    add('glass', [lathe([[0, 0.004], [e * 0.86, 0.004], [e * 0.86, 0]].reverse(), z0, y), lathe([[o * 0.9, len], [o * 0.9, len - 0.006], [0, len - 0.004]], z0, y)]);
    add('blued', [tube(r * 1.12, 0.03, z0 + len * 0.42, y), pin(r * 0.62, r * 2 + 0.022, r * 0.55, y, z0 + len * 0.42 + 0.015)]); fine('blued', function () { return rot(tube(r * 0.6, r + 0.013, z0 + len * 0.42 + 0.015, y), 'x', -Math.PI / 2, [0, y, z0 + len * 0.42 + 0.015]); });
    [z0 + 0.082, z0 + len - 0.1].forEach(function (z) { add('parker', prof([[z - 0.008, mountY], [z + 0.008, mountY], [z + 0.007, y - r * 0.3], [z + 0.005, y + r + 0.003], [z - 0.005, y + r + 0.003], [z - 0.007, y - r * 0.3]], r * 2 + 0.006, 0.0015)); });
  }
  function sightBox(z, y) {   // a small reflex sight: a hood with a tinted window
    add('poly', bar([[0, y], [0.015, y], [0.015, y + 0.01], [0.013, y + 0.012], [0, y + 0.012]], z, z + 0.05)); add('blued', prof([[z + 0.002, y + 0.01], [z + 0.036, y + 0.01], [z + 0.044, y + 0.044], [z + 0.012, y + 0.044]], 0.031, 0.002, null)); fine('glass', function () { return box(0.0235, 0.024, 0.0375, 0, y + 0.027, z + 0.023, 0.001); });
    fine('black', function () { return [prof([[z + 0.012, y + 0.016], [z + 0.03, y + 0.016], [z + 0.035, y + 0.038], [z + 0.017, y + 0.038]], 0.0314, 0)]; });
  }

  // ------------------------------------------------------------------ guns
  var B = {};
  // a service pistol: square-shouldered slide, polymer frame with an underslung rail
  function pistolFrame(front, mat, matg) {
    add(mat, prof([[-0.05, 0.031], [front, 0.031], [front, 0.018], [front - 0.012, 0.014], [0.062, 0.014], [0.02, 0.012], [0.014, 0.004], [-0.034, 0.004], [-0.047, 0.012], [-0.06, 0.02], [-0.0605, 0.026]], 0.0245, 0.0022));
    var zc = function (y) { return -0.008 + y * 0.3; };
    add(matg, round([[0.024, zc(0.02) - 0.004, 0.0135, 0.0275, 3.2], [0.006, zc(0.006) - 0.001, 0.0146, 0.0262, 3], [-0.022, zc(-0.022), 0.0156, 0.0258, 2.8], [-0.052, zc(-0.052), 0.0155, 0.0262, 2.8], [-0.078, zc(-0.078), 0.0158, 0.0275, 3], [-0.088, zc(-0.088), 0.0162, 0.0285, 3.2]], 0.003, 'y'));
    guard(mat, 0.014, 0.062, 0.015, 0.026, 0.0115);
    fine('blued', function () { return [box(0.0262, 0.005, 0.02, 0, 0.0275, 0.008), pin(0.003, 0.0262, 0, 0.022, 0.026), pin(0.0045, 0.028, 0, 0.004, 0.012)]; });
    add('poly', round([[-0.086, zc(-0.086), 0.0145, 0.0265, 3], [-0.096, zc(-0.096) + 0.001, 0.0155, 0.0285, 3]], 0.002, 'y'), 'mag');
    fine('blued', function () { return loft([[-0.02, zc(-0.02), 0.0095, 0.02, 4], [-0.085, zc(-0.085), 0.0095, 0.02, 4]], 'y'); }, 'mag');
  }
  B.corsa = function () {
    var sec = [[0, 0.031], [0.0128, 0.031], [0.0132, 0.05], [0.0102, 0.0588], [0, 0.0602]];
    add('blued', bar(sec, -0.055, 0.135, 0.0015), 'slide'); moves.slide = { by: [0, 0, -0.036] };
    slots(7, -0.048, 0.0046, 0.045, 0.019, 0.0264, 0.0017, 0.12, 'slide'); slots(4, 0.106, 0.0046, 0.045, 0.019, 0.0264, 0.0017, 0.12, 'slide');
    add('black', box(0.0142, 0.011, 0.034, -0.0063, 0.0552, 0.026), 'slide'); fine('steel', function () { return box(0.0125, 0.0095, 0.031, -0.0052, 0.0552, 0.026); });
    fine('blued', function () { return [box(0.0036, 0.006, 0.006, 0, 0.0628, 0.127), prof([[-0.05, 0.059], [-0.036, 0.059], [-0.039, 0.0665], [-0.05, 0.0665]], 0.018, 0.0008)]; }, 'slide');
    fine('dot', function () { return [pin(0.0001, 0.001, 0, 0, 0), box(0.0018, 0.0018, 0.0008, 0, 0.0636, 0.1237), box(0.0018, 0.0018, 0.0008, 0.0056, 0.0636, -0.0503), box(0.0018, 0.0018, 0.0008, -0.0056, 0.0636, -0.0503)]; }, 'slide');
    barrel('steel', 0.0068, 0.0046, 0.03, 0.108, 0.0465); pistolFrame(0.133, 'poly', 'polyg');
    fine('black', function () { return [0, 1, 2].map(function (i) { return box(0.0249, 0.0032, 0.0035, 0, 0.0165, 0.1 + i * 0.0098); }); });
    return { muzzle: [0, 0.0465, 0.138], eject: [-0.016, 0.06, 0.026], oneHand: true, len: 0.2 };
  };
  // the quiet one: a slim small-bore pistol whose barrel is one long can
  B.hush = function () {
    add('blued', bar([[0, 0.031], [0.0108, 0.031], [0.0112, 0.045], [0.0078, 0.0538], [0, 0.0555]], -0.052, 0.052, 0.0014), 'slide'); moves.slide = { by: [0, 0, -0.028] };
    slots(8, -0.046, 0.0036, 0.043, 0.016, 0.0224, 0.0014, 0, 'slide'); add('black', box(0.012, 0.009, 0.026, -0.0052, 0.05, 0.022), 'slide');
    add('blued', bar([[0, 0.02], [0.0105, 0.02], [0.0112, 0.034], [0.0085, 0.052], [0, 0.0535]], 0.052, 0.094, 0.0014)); add('parker', lathe([[0.012, 0], [0.0165, 0.004], [0.0165, 0.142], [0.0155, 0.146], [0.0042, 0.146]], 0.09, 0.0405)); add('black', lathe([[0.0042, 0.146], [0.0035, 0.12], [0, 0.12]], 0.09, 0.0405));
    fine('black', function () { return [0.106, 0.112, 0.214, 0.22].map(function (z) { return lathe([[0.0163, 0], [0.01669, 0.0003], [0.01669, 0.0015], [0.0163, 0.0018]], z, 0.0405); }); });
    fine('blued', function () { return [box(0.003, 0.005, 0.005, 0, 0.0592, 0.224), prof([[-0.047, 0.0545], [-0.035, 0.0545], [-0.037, 0.061], [-0.047, 0.061]], 0.014, 0.0008)]; });
    pistolFrame(0.09, 'blued', 'woodg'); return { muzzle: [0, 0.0405, 0.237], eject: [-0.014, 0.055, 0.022], oneHand: true, len: 0.3 };
  };
  // the revolver: top strap, full underlug, six chambers that turn, swing out on a crane, and show brass
  B.bastion = function () {
    var cy = 0.036, r = 0.0208;
    add('blued', prof([[-0.05, 0.05], [-0.032, 0.063], [0.052, 0.064], [0.054, 0.056], [0.05, 0.02], [0.03, 0.009], [0.006, 0.008], [-0.03, 0.008], [-0.046, 0.026]], 0.0165, 0.002, [[[-0.014, 0.0585], [0.034, 0.0585], [0.034, 0.0145], [-0.014, 0.0145]]]));
    barrel('blued', 0.0088, 0.0056, 0.046, 0.142, 0.0482, 0, null, [[0.0122, 0], [0.0122, 0.012], [0.0088, 0.017]]); add('blued', bar([[0, 0.05], [0.0042, 0.05], [0.0042, 0.0625], [0.0034, 0.0636], [0, 0.0636]], 0.05, 0.184, 0.0006));
    add('blued', prof([[0.05, 0.026], [0.11, 0.028], [0.128, 0.041], [0.05, 0.043]], 0.0115, 0.0018)); add('steel', tube(0.0030, 0.05, 0.05, 0.033, 0.0058));
    fine('black', function () { return [0, 1, 2, 3].map(function (i) { return box(0.0089, 0.0042, 0.014, 0, 0.0588, 0.074 + i * 0.026, 0.0005); }); });
    var cs = new T.Shape(), n = LO ? 18 : 72; for (var i = 0; i < n; i++) { var a = i / n * 6.28318, k = r - 0.0034 * Math.pow(Math.max(0, Math.cos(a * 6)), 5); if (i) cs.lineTo(Math.cos(a) * k, Math.sin(a) * k); else cs.moveTo(Math.cos(a) * k, Math.sin(a) * k); }
    var c = new T.ExtrudeGeometry(cs, { depth: 0.041, bevelEnabled: !LO, bevelThickness: 0.0014, bevelSize: 0.0014, bevelOffset: -0.0014, bevelSegments: 2 }); c.translate(0, cy, -0.011); add('blued', c, 'cyl');
    for (i = 0; i < 6; i++) { var b = (i + 0.5) / 6 * 6.28318, x = Math.cos(b) * 0.0132, y = cy + Math.sin(b) * 0.0132; add('brass', tube(0.0058, 0.002, -0.0142, y, x), 'cyl'); if (!LO) { add('steel', tube(0.0018, 0.0006, -0.0146, y, x), 'cyl'); add('black', tube(0.0046, 0.0006, 0.0306, y, x), 'cyl'); } }
    add('steel', tube(0.0032, 0.03, 0.03, cy), 'cyl'); moves.cyl = { rot: 'z', by: 1.9, at: [0.012, 0.02, 0], spin: [0, cy] };
    add('blued', prof([[-0.052, 0.046], [-0.04, 0.05], [-0.036, 0.062], [-0.044, 0.0755], [-0.056, 0.074], [-0.05, 0.066]], 0.0075, 0.001), 'hammer'); moves.hammer = { rot: 'x', by: -0.75, at: [0, 0.046, -0.044] };
    fine('blued', function () { return prof([[0.158, 0.063], [0.182, 0.063], [0.178, 0.073], [0.171, 0.073]], 0.0036, 0.0008); }); fine('red', function () { return box(0.0038, 0.004, 0.0052, 0, 0.0705, 0.1735); });
    add('wood', round([[0.034, -0.034, 0.0125, 0.0135, 2.4], [0.014, -0.022, 0.0165, 0.0215, 2.5], [-0.012, -0.013, 0.0165, 0.02, 2.4], [-0.04, -0.021, 0.0178, 0.022, 2.4], [-0.07, -0.033, 0.0195, 0.0255, 2.5], [-0.086, -0.04, 0.0185, 0.0265, 2.6]], 0.005, 'y')); fine('brass', function () { return pin(0.0042, 0.0344, 0, -0.03, -0.018); });
    guard('blued', 0.004, 0.046, 0.011, 0.024, 0.009); return { muzzle: [0, 0.0482, 0.19], eject: [-0.02, 0.036, 0], oneHand: true, len: 0.27 };
  };
  // a machine pistol you could hide under a coat: a stamped box, the magazine through the grip, no stock
  B.wren = function () {
    add('parker', bar([[0, 0.016], [0.0165, 0.016], [0.018, 0.021], [0.018, 0.058], [0.014, 0.0635], [0, 0.0645]], -0.075, 0.128, 0.002)); add('blued', bar([[0, 0.0635], [0.0055, 0.0635], [0.0055, 0.0745], [0, 0.0755]], 0.012, 0.028, 0.001), 'bolt'); moves.bolt = { by: [0, 0, -0.06] };
    fine('black', function () { return [box(0.0062, 0.0008, 0.108, 0, 0.0648, -0.012), box(0.0372, 0.013, 0.036, 0.0004, 0.046, 0.032), box(0.0364, 0.0014, 0.19, 0, 0.0265, 0.026)]; }); add('steel', box(0.0366, 0.0105, 0.03, -0.0006, 0.046, 0.03), 'bolt2'); moves.bolt2 = { by: [0, 0, -0.03] };
    barrel('blued', 0.0085, 0.005, 0.12, 0.052, 0.044); fine('blued', function () { return [lathe([[0.0085, 0], [0.0125, 0.001], [0.0125, 0.012], [0.0085, 0.013]], 0.126, 0.044), prof([[0.108, 0.063], [0.124, 0.063], [0.12, 0.0745], [0.113, 0.0745]], 0.0055, 0.001), prof([[-0.07, 0.063], [-0.054, 0.063], [-0.058, 0.0735], [-0.07, 0.0735]], 0.02, 0.001)]; });
    add('polyg', round([[0.018, -0.006, 0.0165, 0.0225, 4], [-0.02, -0.011, 0.0168, 0.0228, 3.6], [-0.07, -0.018, 0.0168, 0.0232, 3.6], [-0.084, -0.02, 0.0175, 0.0245, 3.8]], 0.003, 'y')); guard('parker', 0.018, 0.068, 0.0165, 0.026, 0.012);
    var m = prof([[-0.022, -0.02], [0.004, -0.02], [-0.012, -0.142], [-0.04, -0.142]], 0.0195, 0.002); add('blued', m, 'mag'); add('poly', box(0.024, 0.008, 0.036, 0, -0.145, -0.0265), 'mag');
    add('polyg', loft([[-0.005, 0.104, 0.0135, 0.0125, 3], [0.018, 0.104, 0.0135, 0.0145, 3]], 'y')); add('parker', box(0.02, 0.022, 0.004, 0, 0.03, -0.0765)); fine('black', function () { return [pin(0.005, 0.0372, 0, 0.026, -0.052)]; });
    return { muzzle: [0, 0.044, 0.173], eject: [-0.022, 0.05, 0.032], oneHand: true, len: 0.27 };
  };
  // the full submachine gun: a round receiver, a shroud full of holes, a wire stock that folds
  B.vespa = function () {
    add('parker', lathe([[0, 0], [0.019, 0], [0.0215, 0.003], [0.0215, 0.236], [0.019, 0.24], [0, 0.24]], -0.075, 0.042)); add('parker', lathe([[0.0165, 0], [0.0178, 0.002], [0.0178, 0.118], [0.0165, 0.12], [0.009, 0.12]], 0.163, 0.042)); barrel('blued', 0.0085, 0.0048, 0.2, 0.108, 0.042);
    fine('black', function () { var o = []; for (var j = 0; j < 6; j++) for (var i = 0; i < 6; i++) { var g = new T.CylinderGeometry(0.0046, 0.0046, 0.0006, 10), a = (j + (i % 2) * 0.5) / 6 * 6.28318; g.translate(0, 0.0178, 0); g.rotateZ(a); g.translate(0, 0.042, 0.177 + i * 0.0165); o.push(g); } return o; });
    fine('black', function () { return [box(0.0436, 0.015, 0.05, 0.0004, 0.05, 0.05), rot(box(0.0434, 0.0044, 0.11, 0, 0.042, -0.012), 'z', 0.9, [0, 0.042, 0])]; }); add('steel', box(0.0428, 0.0125, 0.042, -0.0008, 0.05, 0.046), 'bolt2'); moves.bolt2 = { by: [0, 0, -0.045] };
    add('blued', [rot(pin(0.0042, 0.026, -0.03, 0.042, 0.038), 'z', -0.5, [0, 0.042, 0])], 'bolt'); fine('blued', function () { return rot(pin(0.0068, 0.012, -0.044, 0.042, 0.038), 'z', -0.5, [0, 0.042, 0]); }, 'bolt'); moves.bolt = { by: [0, 0, -0.07] };
    add('parker', prof([[-0.05, 0.03], [0.12, 0.03], [0.122, 0.008], [0.088, 0.004], [0.018, 0.012], [-0.05, 0.014]], 0.026, 0.002)); add('parker', bar([[0, -0.018], [0.0145, -0.018], [0.0145, 0.02], [0, 0.02]], 0.082, 0.124, 0.0016));
    pgrip('polyg', 0.02, 0.3); guard('parker', 0.012, 0.062, 0.013, 0.026); boxmag('blued', 0.012, 0.103, 0.185, 0.034, 0.0215, 0.02);
    fine('blued', function () { return [prof([[0.262, 0.058], [0.28, 0.058], [0.276, 0.0745], [0.268, 0.0745]], 0.004, 0.0008), prof([[0.262, 0.057], [0.28, 0.057], [0.28, 0.063], [0.262, 0.063]], 0.016, 0.001), prof([[-0.055, 0.062], [-0.036, 0.062], [-0.038, 0.075], [-0.052, 0.075]], 0.018, 0.001)]; });
    // the stock: two wires back to a bent butt
    [-1, 1].forEach(function (s) { var cv = new T.CatmullRomCurve3([[s * 0.0235, 0.03, -0.045], [s * 0.0235, 0.032, -0.1], [s * 0.0235, 0.03, -0.26], [s * 0.021, 0.018, -0.292], [s * 0.012, -0.05, -0.3]].map(function (q) { return new T.Vector3(q[0], q[1], q[2]); }), false, 'catmullrom', 0.2); add('blued', new T.TubeGeometry(cv, LO ? 8 : 30, 0.0036, LO ? 4 : 8, false)); });
    add('blued', [pin(0.0036, 0.028, 0, -0.05, -0.3), pin(0.008, 0.052, 0, 0.03, -0.045)]); fine('rubber', function () { return round([[0.012, -0.302, 0.02, 0.007, 3], [-0.056, -0.304, 0.018, 0.007, 3]], 0.003, 'y'); });
    return { muzzle: [0, 0.042, 0.309], gripL: [0, 0.03, 0.2], eject: [-0.026, 0.055, 0.05], len: 0.62 };
  };
  // the carbine: flat-topped receiver, slotted handguard, a box sight, a sliding stock
  B.tern = function () {
    add('parker', bar([[0, 0.03], [0.0165, 0.03], [0.018, 0.034], [0.018, 0.05], [0.0135, 0.0605], [0, 0.0605]], -0.098, 0.128, 0.0018)); add('parker', prof([[-0.096, 0.036], [0.1, 0.036], [0.102, 0.008], [0.056, 0.002], [0.052, 0.012], [-0.03, 0.012], [-0.05, 0.024], [-0.096, 0.028]], 0.0225, 0.002));
    rail(-0.09, 0.215, 0.0595); fine('black', function () { return [box(0.0366, 0.0125, 0.052, 0.0004, 0.0445, 0.04)]; }); add('steel', box(0.036, 0.0105, 0.044, -0.0007, 0.0445, 0.037), 'bolt2'); moves.bolt2 = { by: [0, 0, -0.045] };
    add('blued', prof([[-0.112, 0.053], [-0.09, 0.053], [-0.09, 0.0595], [-0.112, 0.0595]], 0.038, 0.0012), 'bolt'); moves.bolt = { by: [0, 0, -0.055] };
    add('poly', bar([[0, 0.014], [0.011, 0.014], [0.0215, 0.026], [0.0215, 0.047], [0.0125, 0.0595], [0, 0.0595]], 0.128, 0.372, 0.002)); rail(0.13, 0.24, 0.0585); fine('black', function () { var o = []; for (var i = 0; i < 6; i++) o.push(prof([[0.148 + i * 0.037, 0.0325], [0.172 + i * 0.037, 0.0325], [0.176 + i * 0.037, 0.0365], [0.172 + i * 0.037, 0.0405], [0.148 + i * 0.037, 0.0405], [0.144 + i * 0.037, 0.0365]], 0.0434, 0)); return o; });
    barrel('blued', 0.0078, 0.004, 0.34, 0.12, 0.0425); add('blued', lathe([[0.0078, 0], [0.0112, 0.002], [0.0112, 0.05], [0.0098, 0.053], [0.0042, 0.053]], 0.458, 0.0425)); fine('black', function () { var o = []; for (var i = 0; i < 5; i++) o.push(rot(box(0.0008, 0.0032, 0.034, 0.0111, 0.0425, 0.486), 'z', i / 5 * 6.28, [0, 0.0425, 0])); o.push(lathe([[0.006, 0.0005], [0.005, -0.03], [0, -0.03]], 0.511, 0.0425)); return o; });
    add('blued', lathe([[0.013, 0], [0.0142, 0.002], [0.0142, 0.19], [0, 0.19]], -0.286, 0.0445)); add('poly', prof([[-0.335, 0.064], [-0.21, 0.06], [-0.196, 0.045], [-0.2, 0.026], [-0.24, 0.02], [-0.31, -0.042], [-0.335, -0.046]], 0.034, 0.0045, [[[-0.312, 0.018], [-0.258, 0.018], [-0.312, -0.022]]])); add('rubber', round([[0.066, -0.339, 0.0165, 0.0065, 3], [-0.048, -0.339, 0.0165, 0.0065, 3]], 0.003, 'y'));
    pgrip('polyg', 0.016); guard('parker', 0.012, 0.058, 0.0125, 0.024); boxmag('poly', 0.01, 0.078, 0.168, 0.036, 0.024, 0.036); screws([[-0.03, 0.03], [0.05, 0.024]], 0.0113); fine('blued', function () { return pin(0.005, 0.0262, 0, 0.0225, -0.004); });
    sightBox(-0.03, 0.0675); return { muzzle: [0, 0.0425, 0.512], gripL: [0, 0.03, 0.27], eject: [-0.022, 0.05, 0.04], len: 0.86 };
  };
  // the battle rifle: a long receiver in sand-coloured furniture, a short scope, a brake on the barrel
  B.gale = function () {
    add('parker', bar([[0, 0.012], [0.0165, 0.012], [0.0185, 0.018], [0.0185, 0.052], [0.014, 0.062], [0, 0.0625]], -0.11, 0.165, 0.002)); rail(-0.1, 0.25, 0.0615); fine('black', function () { return [box(0.0376, 0.0135, 0.064, 0.0004, 0.0445, 0.048)]; }); add('steel', box(0.037, 0.0115, 0.056, -0.0007, 0.0445, 0.045), 'bolt2'); moves.bolt2 = { by: [0, 0, -0.055] };
    add('blued', [pin(0.0045, 0.03, 0.03, 0.05, 0.14), pin(0.0068, 0.014, 0.044, 0.05, 0.14)], 'bolt'); moves.bolt = { by: [0, 0, -0.07] };
    add('tan', loft([[0.162, 0.038, 0.0225, 0.026, 3.4], [0.2, 0.037, 0.0245, 0.0275, 3.2], [0.34, 0.038, 0.0235, 0.025, 3], [0.425, 0.0395, 0.021, 0.0215, 2.8], [0.432, 0.04, 0.018, 0.0185, 2.8]])); fine('black', function () { var o = []; for (var i = 0; i < 7; i++) o.push(box(0.05, 0.0045, 0.02, 0, 0.05, 0.2 + i * 0.031, 0.0005)); return o; });
    barrel('blued', 0.0088, 0.0046, 0.4, 0.165, 0.0425); add('blued', bar([[0, 0.03], [0.0085, 0.03], [0.0125, 0.0365], [0.0125, 0.0485], [0.0085, 0.055], [0, 0.055]], 0.545, 0.6, 0.0014)); fine('black', function () { return [box(0.0256, 0.012, 0.01, 0, 0.0425, 0.562, 0.0005), box(0.0256, 0.012, 0.01, 0, 0.0425, 0.581, 0.0005), tube(0.0052, 0.0006, 0.6, 0.0425)]; });
    fine('blued', function () { return prof([[0.436, 0.05], [0.456, 0.05], [0.45, 0.078], [0.444, 0.078]], 0.006, 0.001); });
    add('tan', round([[-0.105, 0.036, 0.0185, 0.0245, 3], [-0.16, 0.034, 0.0165, 0.0235, 2.8], [-0.24, 0.022, 0.0185, 0.034, 2.8], [-0.33, 0.008, 0.0195, 0.051, 2.9], [-0.385, 0.002, 0.0195, 0.06, 3]], 0.004)); add('rubber', round([[-0.383, 0.002, 0.019, 0.0595, 3], [-0.402, 0.002, 0.0185, 0.0585, 3]], 0.004)); add('tan', loft([[-0.2, 0.05, 0.012, 0.01, 2.4], [-0.23, 0.055, 0.0155, 0.013, 2.4], [-0.32, 0.055, 0.0155, 0.013, 2.4], [-0.34, 0.05, 0.012, 0.01, 2.4]]));
    pgrip('tang', 0.016); guard('parker', 0.012, 0.062, 0.0125, 0.025); boxmag('blued', 0.014, 0.084, 0.142, 0.044, 0.025, 0.016); scope(-0.085, 0.25, 0.1, 0.0135, 0.069); screws([[-0.04, 0.03], [0.13, 0.024]], 0.0185);
    return { muzzle: [0, 0.0425, 0.601], gripL: [0, 0.016, 0.31], eject: [-0.023, 0.05, 0.05], len: 1.0 };
  };
  // the pump gun: walnut, a ribbed fore-end that slides on the tube, a bead at the end
  B.breaker = function () {
    add('blued', prof([[-0.075, 0.05], [-0.05, 0.064], [0.135, 0.065], [0.138, 0.062], [0.138, 0.012], [0.134, 0.01], [-0.05, 0.008], [-0.075, 0.018]], 0.0335, 0.0035)); fine('black', function () { return [box(0.034, 0.02, 0.07, 0.0003, 0.047, 0.06), box(0.018, 0.0006, 0.078, 0, 0.0103, 0.07)]; }); add('steel', box(0.0336, 0.0175, 0.064, -0.0005, 0.047, 0.057), 'bolt2'); moves.bolt2 = { by: [0, 0, -0.062], with: 'pump' };
    barrel('blued', 0.0112, 0.0092, 0.13, 0.49, 0.051); barrel('blued', 0.0108, 0.004, 0.13, 0.385, 0.0245); add('blued', lathe([[0, 0], [0.0125, 0], [0.0132, 0.002], [0.0132, 0.022], [0.0115, 0.026], [0, 0.026]], 0.5, 0.0245)); fine('blued', function () { return [prof([[0.488, 0.016], [0.499, 0.016], [0.499, 0.06], [0.488, 0.06]], 0.012, 0.001), box(0.0062, 0.003, 0.47, 0, 0.0635, 0.375)]; }); fine('brass', function () { return new T.SphereGeometry(0.0028, 10, 8).translate(0, 0.0665, 0.61); });
    add('wood', round([[0.215, 0.0255, 0.0205, 0.0195, 2.5], [0.24, 0.0245, 0.0222, 0.0212, 2.5], [0.34, 0.0245, 0.0222, 0.0212, 2.5], [0.368, 0.0255, 0.0205, 0.0195, 2.5]], 0.004), 'pump'); fine('black', function () { var o = []; for (var i = 0; i < 9; i++) o.push(loft([[0.247 + i * 0.0115, 0.0245, 0.02245, 0.02145, 2.5], [0.2495 + i * 0.0115, 0.0245, 0.02245, 0.02145, 2.5]])); return o; }, 'pump'); add('blued', box(0.005, 0.005, 0.1, 0.0115, 0.03, 0.17), 'pump'); moves.pump = { by: [0, 0, -0.085] };
    add('wood', round([[-0.066, 0.036, 0.0165, 0.0255, 2.8], [-0.1, 0.028, 0.0155, 0.0215, 2.4], [-0.14, 0.02, 0.0158, 0.0215, 2.3], [-0.2, 0.012, 0.0178, 0.031, 2.4], [-0.3, -0.004, 0.0195, 0.05, 2.5], [-0.375, -0.014, 0.0205, 0.0635, 2.6]], 0.003)); add('rubber', round([[-0.373, -0.014, 0.0205, 0.0632, 2.6], [-0.394, -0.0145, 0.0195, 0.0622, 2.6]], 0.004));
    guard('blued', 0.0, 0.054, 0.0105, 0.026, 0.011); screws([[-0.02, 0.022], [0.03, 0.02]], 0.0168); return { muzzle: [0, 0.051, 0.621], gripL: [0, 0.018, 0.29], eject: [-0.02, 0.05, 0.06], len: 1.02 };
  };
  // the sawn-off: two short barrels side by side that tip down to load, two hammers, a stock cut back to a grip
  B.twinbore = function () {
    add('steel', prof([[-0.05, 0.044], [-0.03, 0.06], [0.03, 0.0625], [0.034, 0.03], [0.05, 0.026], [0.05, 0.009], [0.01, 0.007], [-0.035, 0.009], [-0.05, 0.022]], 0.034, 0.003)); fine('black', function () { return [0, 1, 2].map(function (i) { return prof([[-0.028 + i * 0.016, 0.02], [-0.018 + i * 0.016, 0.034, -0.01 + i * 0.016, 0.02], [-0.018 + i * 0.016, 0.031, -0.028 + i * 0.016, 0.02]], 0.0345, 0); }); });
    [-1, 1].forEach(function (s) { barrel('blued', 0.0118, 0.0094, 0.036, 0.262, 0.0475, s * 0.0122, 'barrels', [[0, 0], [0.0136, 0], [0.0136, 0.02], [0.0118, 0.06]]); fine('brass', function () { return tube(0.0095, 0.0008, 0.0354, 0.0475, s * 0.0122); }, 'barrels');
      add('blued', prof([[-0.036, 0.05], [-0.024, 0.052], [-0.018, 0.068], [-0.028, 0.079], [-0.041, 0.079], [-0.031, 0.068]], 0.006, 0.001).translate(s * 0.0105, 0, 0), 'hammer'); });
    moves.hammer = { rot: 'x', by: -0.6, at: [0, 0.05, -0.03] }; add('blued', box(0.0075, 0.004, 0.25, 0, 0.0595, 0.17), 'barrels'); fine('brass', function () { return new T.SphereGeometry(0.0024, 10, 8).translate(0, 0.0632, 0.29); }, 'barrels');
    add('wood', round([[0.052, 0.027, 0.0205, 0.0145, 2.6], [0.09, 0.0265, 0.0225, 0.016, 2.5], [0.15, 0.03, 0.0215, 0.0135, 2.4], [0.176, 0.034, 0.018, 0.009, 2.3]], 0.004), 'barrels'); moves.barrels = { rot: 'x', by: 0.62, at: [0, 0.016, 0.04] };
    add('woodg', round([[-0.044, 0.035, 0.0168, 0.0225, 2.6], [-0.066, 0.026, 0.0158, 0.0215, 2.4], [-0.09, 0.01, 0.0162, 0.0222, 2.4], [-0.118, -0.014, 0.0172, 0.0258, 2.4], [-0.142, -0.036, 0.0178, 0.0285, 2.5]], 0.006)); guard('steel', -0.012, 0.036, 0.0095, 0.024, 0.01); return { muzzle: [0, 0.0475, 0.299], gripL: [0, 0.012, 0.115], eject: [0, 0.06, 0.03], len: 0.46 };
  };
  // the long rifle: a heavy barrel in a green stock, a big scope, a bolt you work by hand
  B.longreach = function () {
    add('blued', lathe([[0, 0], [0.0145, 0], [0.0158, 0.002], [0.0158, 0.21], [0.0125, 0.225], [0, 0.225]], -0.07, 0.0445)); fine('black', function () { return [box(0.0322, 0.0115, 0.07, 0.0004, 0.0505, 0.045)]; }); add('steel', [tube(0.0092, 0.18, -0.1, 0.0445), rot(pin(0.0042, 0.05, -0.03, 0.0445, -0.045), 'z', 0.55, [0, 0.0445, 0])], 'bolt'); add('blued', rot(new T.SphereGeometry(0.0088, LO ? 6 : 14, LO ? 5 : 10).translate(-0.056, 0.0445, -0.045), 'z', 0.55, [0, 0.0445, 0]), 'bolt'); moves.bolt = { by: [0, 0, -0.075], turn: 0.9, at: [0, 0.0445, 0] };
    barrel('blued', 0.0096, 0.0045, 0.14, 0.53, 0.0445, 0, null, [[0.0138, 0], [0.0138, 0.03], [0.0112, 0.09]]); add('blued', lathe([[0.0096, 0], [0.0138, 0.002], [0.0138, 0.056], [0.0125, 0.058], [0.005, 0.058]], 0.668, 0.0445)); fine('black', function () { return [box(0.0282, 0.0085, 0.009, 0, 0.0445, 0.686, 0.0005), box(0.0282, 0.0085, 0.009, 0, 0.0445, 0.704, 0.0005), tube(0.005, 0.0005, 0.726, 0.0445)]; });
    add('green', loft([[-0.1, 0.022, 0.019, 0.0215, 3], [0, 0.018, 0.0235, 0.0245, 3.2], [0.13, 0.018, 0.0242, 0.0245, 3.2], [0.3, 0.0235, 0.0215, 0.019, 3], [0.4, 0.0275, 0.0185, 0.0145, 2.8], [0.408, 0.028, 0.015, 0.0115, 2.6]])); add('green', round([[-0.09, 0.02, 0.0185, 0.0215, 2.8], [-0.14, 0.02, 0.0175, 0.022, 2.6], [-0.2, 0.017, 0.0195, 0.0365, 2.8], [-0.31, 0.006, 0.0205, 0.0545, 3], [-0.375, 0.0, 0.0205, 0.06, 3]], 0.003)); add('green', loft([[-0.17, 0.058, 0.012, 0.01, 2.4], [-0.195, 0.064, 0.016, 0.014, 2.4], [-0.3, 0.064, 0.016, 0.014, 2.4], [-0.32, 0.058, 0.012, 0.01, 2.4]])); add('rubber', round([[-0.373, 0, 0.02, 0.0595, 3], [-0.394, 0, 0.0195, 0.0585, 3]], 0.004));
    pgrip('green', 0.012, 0.32); guard('blued', 0.012, 0.062, -0.0045, 0.022); boxmag('blued', -0.002, 0.094, 0.044, 0.072, 0.0255, 0.004); scope(-0.11, 0.33, 0.1, 0.0155, 0.058); screws([[0.02, 0.012], [0.16, 0.012]], 0.0242);
    fine('parker', function () { var o = [box(0.03, 0.012, 0.022, 0, 0.004, 0.36)]; [-1, 1].forEach(function (s) { o.push(tube(0.0048, 0.17, 0.2, 0.002, s * 0.0135), tube(0.0066, 0.02, 0.19, 0.002, s * 0.0135)); }); return o; });
    return { muzzle: [0, 0.0445, 0.727], gripL: [0, 0.0, 0.26], eject: [-0.02, 0.055, 0.045], len: 1.14 };
  };
  // the stun gun: a fat yellow toy of a thing with a cartridge of two darts on the front
  B.volt = function () {
    add('yellow', round([[-0.05, 0.045, 0.0165, 0.018, 3.2], [-0.03, 0.046, 0.0195, 0.021, 3.4], [0.06, 0.046, 0.02, 0.0205, 3.6], [0.098, 0.045, 0.0195, 0.0195, 3.6]], 0.004)); add('black', bar([[0, 0.028], [0.0175, 0.028], [0.0175, 0.062], [0, 0.062]], 0.097, 0.124, 0.002), 'mag'); add('orange', [box(0.013, 0.026, 0.0015, 0.0082, 0.045, 0.1245), box(0.013, 0.026, 0.0015, -0.0082, 0.045, 0.1245)], 'mag');
    add('polyg', round([[0.03, -0.004, 0.0155, 0.0255, 3], [0, -0.008, 0.0165, 0.025, 2.8], [-0.04, -0.02, 0.0165, 0.0258, 2.8], [-0.078, -0.031, 0.0175, 0.0275, 3]], 0.004, 'y')); guard('yellow', 0.014, 0.064, 0.0265, 0.034, 0.014); fine('black', function () { return [box(0.0406, 0.006, 0.05, 0, 0.055, 0.035, 0.0005), box(0.0406, 0.003, 0.05, 0, 0.0445, 0.035, 0.0005)]; }); fine('blued', function () { return [prof([[-0.03, 0.064], [-0.016, 0.064], [-0.018, 0.072], [-0.03, 0.072]], 0.016, 0.001), box(0.004, 0.007, 0.006, 0, 0.0675, 0.088), pin(0.0045, 0.043, 0, 0.034, -0.012)]; });
    return { muzzle: [0, 0.045, 0.126], eject: [-0.02, 0.05, 0.05], oneHand: true, len: 0.2 };
  };

  // ------------------------------------------------------------------ things to swing
  B.knife = function () {   // a folding knife: clip point, a scale with a finger groove, the pivot
    add('blade', prof([[-0.004, 0.0095], [0.055, 0.0105], [0.082, 0.007, 0.102, -0.003], [0.082, -0.0115, 0.05, -0.012], [-0.004, -0.01]], 0.0032, 0.001)); fine('steel', function () { return prof([[0.004, -0.0065], [0.05, -0.0078], [0.08, -0.0068, 0.1, -0.0032], [0.082, -0.0112, 0.05, -0.0117], [0.004, -0.0105]], 0.0034, 0.0002); });
    add('polyg', prof([[0.004, 0.0115], [-0.09, 0.0115], [-0.106, 0.009, -0.112, -0.002], [-0.11, -0.013, -0.096, -0.0145], [-0.07, -0.0145], [-0.045, -0.0085, -0.02, -0.013], [0.004, -0.0125]], 0.015, 0.0035)); add('steel', pin(0.0035, 0.0156, 0, 0, -0.004)); return { muzzle: [0, 0, 0.1], oneHand: true, len: 0.21 };
  };
  B.bat = function () { add('wood', lathe([[0.0, -0.064], [0.022, -0.064], [0.0265, -0.058], [0.024, -0.052], [0.0145, -0.044], [0.013, 0.06], [0.0148, 0.2], [0.022, 0.36], [0.031, 0.5], [0.0335, 0.62], [0.033, 0.72], [0.027, 0.75], [0.014, 0.758], [0, 0.759]], 0, 0)); add('rubber', lathe([[0.0138, 0], [0.0152, 0.002], [0.0148, 0.2], [0.0136, 0.202]], -0.04, 0)); fine('black', function () { return [0.33, 0.337].map(function (z) { return lathe([[0.0205, 0], [0.0211, 0.0002], [0.0213, 0.0024], [0.0207, 0.0026]], z, 0); }); }); return { muzzle: [0, 0, 0.72], oneHand: true, len: 0.8 }; };
  B.crowbar = function () {   // one bent bar: a flat chisel at the hand end, a hook with a split claw at the other
    var cv = new T.CatmullRomCurve3([[0, -0.07], [0, 0.2], [0, 0.49], [0.012, 0.54], [0.05, 0.566], [0.08, 0.54], [0.078, 0.512]].map(function (q) { return new T.Vector3(0, q[0], q[1]); }), false, 'catmullrom', 0.4);
    add('red', [new T.TubeGeometry(cv, LO ? 12 : 40, 0.0105, 6, false), prof([[-0.112, -0.002], [-0.06, -0.009], [-0.06, 0.009], [-0.112, 0.002]], 0.024, 0.001)]); add('steel', [-0.0065, 0.0065].map(function (x) { return box(0.008, 0.006, 0.05, x, 0.073, 0.492); })); return { muzzle: [0, 0.05, 0.56], oneHand: true, len: 0.68 };
  };
  B.hammer = function () {   // a claw hammer: the face looks the way it swings (down), the claw curves back over the top
    function y(r, h, cy, r2) { return new T.CylinderGeometry(r, r2 == null ? r : r2, h, LO ? 8 : 18).translate(0, cy, 0.292); }
    add('wood', round([[-0.082, 0, 0.0125, 0.0175, 2.2], [-0.04, 0, 0.012, 0.0165, 2.2], [0.06, 0, 0.0105, 0.0135, 2.2], [0.16, 0, 0.0085, 0.0115, 2.2], [0.275, 0, 0.0085, 0.0125, 2.4]], 0.004)); add('steel', [y(0.0155, 0.018, -0.056), y(0.011, 0.03, -0.034, 0.0145), box(0.026, 0.036, 0.03, 0, -0.004, 0.292), prof([[0.279, 0.012], [0.305, 0.012], [0.307, 0.05, 0.268, 0.088], [0.285, 0.05, 0.279, 0.012]], 0.023, 0.002)]); return { muzzle: [0, 0, 0.3], oneHand: true, len: 0.36 };
  };
  B.club = function () { add('steel', tube(0.0065, 0.82, 0.03, 0, 0, 0.0048)); add('steel', [prof([[0.832, 0.006], [0.868, 0.004], [0.912, -0.026], [0.914, -0.046], [0.9, -0.054], [0.842, -0.03]], 0.0095, 0.002)]); fine('black', function () { return [0, 1, 2, 3, 4].map(function (i) { return rot(box(0.0098, 0.0008, 0.034, 0, -0.022 - i * 0.004, 0.874 + i * 0.002), 'x', -0.35, [0, -0.022 - i * 0.004, 0.874]); }); }); add('rubber', lathe([[0, 0], [0.0132, 0], [0.0138, 0.003], [0.0105, 0.25], [0.0085, 0.256], [0, 0.256]], -0.1, 0)); return { muzzle: [0, 0, 0.88], oneHand: true, len: 0.95 }; };
  B.machete = function () {   // a cane knife: the blade widens toward a blunt, turned-up tip; three rivets in the grip
    add('blade', prof([[0.03, 0.013], [0.35, 0.017], [0.43, 0.024], [0.458, 0.006, 0.44, -0.022], [0.41, -0.042, 0.35, -0.038], [0.2, -0.024], [0.03, -0.014]], 0.0036, 0.0012)); add('grip', prof([[0.04, 0.0155], [-0.075, 0.0145], [-0.098, 0.011, -0.1, -0.006], [-0.094, -0.022, -0.078, -0.018], [-0.02, -0.0145], [0.04, -0.0165]], 0.022, 0.006)); fine('brass', function () { return [-0.06, -0.02, 0.02].map(function (z) { return pin(0.004, 0.0227, 0, 0, z); }); }); return { muzzle: [0, 0, 0.45], oneHand: true, len: 0.56 };
  };
  // ------------------------------------------------------------------ and to throw
  function lever() { add('steel', [tube(0.0085, 0.022, 0.05, 0), prof([[0.066, 0.004], [0.076, 0.004], [0.077, 0.018], [0.06, 0.032, -0.03, 0.036], [-0.032, 0.0335], [0.052, 0.028, 0.066, 0.012]], 0.0115, 0.0006)]); fine('steel', function () { return new T.TorusGeometry(0.0105, 0.0013, 6, 18).translate(-0.017, 0.004, 0.066); }); }
  B.frag = function () { add('green', lathe([[0, -0.034], [0.014, -0.033], [0.026, -0.022], [0.0315, 0], [0.029, 0.022], [0.018, 0.04], [0.011, 0.046], [0.011, 0.053], [0, 0.053]], 0, 0)); fine('black', function () { return [-0.012, 0.002, 0.016].map(function (z) { var r = 0.0318 - z * z * 7; return lathe([[r - 0.001, 0], [r + 0.0002, 0.0005], [r + 0.0002, 0.0018], [r - 0.001, 0.0023]], z, 0); }); }); lever(); return { muzzle: [0, 0, 0.04], oneHand: true, len: 0.11 }; };
  B.smoke = function () { add('alu', lathe([[0, -0.062], [0.026, -0.062], [0.029, -0.059], [0.029, 0.044], [0.026, 0.048], [0.012, 0.052], [0, 0.052]], 0, 0)); add('green', lathe([[0.029, 0], [0.0294, 0.0004], [0.0294, 0.03], [0.029, 0.0304]], -0.03, 0)); lever(); return { muzzle: [0, 0, 0.07], oneHand: true, len: 0.14 }; };
  B.flash = function () {
    add('blued', lathe([[0, -0.066], [0.0215, -0.066], [0.0225, -0.064], [0.0225, -0.052], [0.0185, -0.05], [0.0185, 0.034], [0.0225, 0.036], [0.0225, 0.047], [0.012, 0.052], [0, 0.052]], 0, 0)); add('alu', lathe([[0.0125, -0.05], [0.0125, 0.034]], 0, 0));
    fine('black', function () { var o = []; for (var j = 0; j < 6; j++) for (var i = 0; i < 4; i++) { var g = new T.CylinderGeometry(0.0046, 0.0046, 0.0006, 10); g.translate(0, 0.0186, 0); g.rotateZ((j + (i % 2) * 0.5) / 6 * 6.28318); g.translate(0, 0, -0.037 + i * 0.0195); o.push(g); } return o; }); lever(); return { muzzle: [0, 0, 0.07], oneHand: true, len: 0.14 };
  };
  B.sticky = function () { add('tan', [box(0.062, 0.028, 0.05, 0, 0, -0.022, 0.004), box(0.062, 0.028, 0.05, 0, 0, 0.03, 0.004)]); add('black', [box(0.0635, 0.0295, 0.007, 0, 0, -0.022), box(0.0635, 0.0295, 0.007, 0, 0, 0.03)]); add('poly', box(0.034, 0.011, 0.046, 0, 0.019, 0.004, 0.002)); add('red', box(0.0062, 0.004, 0.0062, 0.009, 0.0255, 0.018)); fine('glass', function () { return box(0.02, 0.0012, 0.013, -0.003, 0.0248, -0.004); }); return { muzzle: [0, 0, 0.06], oneHand: true, len: 0.11 }; };
  B.brick = function () { add('clay', box(0.094, 0.058, 0.2, 0, 0, 0.02, 0.0035)); fine('black', function () { return [-0.045, 0.02, 0.085].map(function (z) { var g = new T.CylinderGeometry(0.0135, 0.0135, 0.0588, 12); g.translate(0, 0, z); return g; }); }); return { muzzle: [0, 0, 0.1], oneHand: true, len: 0.2 }; };
  // the bag for what they carry: on the back from about 4 kilos (player.js). Lies along the gun's axis, pushed off the back
  B.lootbag = function () {
    // [z, height of the middle, half width, half thickness, squareness]: full at the low end, slack at the top, a dent where the straps pull
    var R = [[-0.2, 0.05, 0.135, 0.078, 3.2], [-0.12, 0.052, 0.158, 0.094, 2.9], [-0.03, 0.048, 0.15, 0.084, 2.8], [0.06, 0.053, 0.163, 0.096, 2.8], [0.16, 0.05, 0.152, 0.088, 2.7], [0.25, 0.044, 0.142, 0.076, 2.7], [0.34, 0.038, 0.118, 0.06, 3]];
    add('green', round(R, 0.03));
    add('rubber', [2, 4].map(function (k) { var r = R[k]; return loft([-0.019, 0.019].map(function (z) { return [r[0] + z, r[1], r[2] + 0.004, r[3] + 0.004, r[4]]; })); }));   // the webbing, flat on the cloth
    fine('steel', function () { return box(0.006, 0.003, 0.36, 0, 0.1405, 0.07); });                                             // the zip
    fine('rubber', function () { return [-0.05, 0.05].map(function (x) { return box(0.03, 0.007, 0.2, x, 0.146, 0.065, 0.003); }); });       // both handles, lying down
    return { muzzle: [0, 0, 0.36], len: 0.56 };
  };
  B.coin = function () { add('steel', rot(lathe([[0, -0.0011], [0.0122, -0.0011], [0.0128, 0], [0.0122, 0.0011], [0, 0.0011]], 0, 0), 'x', Math.PI / 2)); return { muzzle: [0, 0, 0.02], oneHand: true, len: 0.026 }; };

  // ------------------------------------------------------------------ putting one together
  // one mesh from a list of [material, geometry]: smooth across gentle turns, creased across sharp ones
  var COS = Math.cos(42 * D);
  function weld(list, at) {
    var pos = [], nrm = [], col = [], srf = [], fn = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    list.forEach(function (it) {
      var m = S[it[0]], g = it[1].index ? it[1].toNonIndexed() : it[1], P = g.attributes.position, n = P.count, F = new Float32Array(n), map = {}, i, k, q = RP.col(m[0]), keys = new Array(n);
      for (i = 0; i < n; i += 3) {
        a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); fn.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); if (fn.lengthSq() < 1e-18) { F[i] = 9; continue; } fn.normalize(); F[i] = fn.x; F[i + 1] = fn.y; F[i + 2] = fn.z;
        for (k = 0; k < 3; k++) { var s = Math.round(P.getX(i + k) * 5e4) + ',' + Math.round(P.getY(i + k) * 5e4) + ',' + Math.round(P.getZ(i + k) * 5e4); keys[i + k] = s; (map[s] = map[s] || []).push(i); }
      }
      for (i = 0; i < n; i += 3) if (F[i] !== 9) for (k = 0; k < 3; k++) {
        var L = map[keys[i + k]], x = 0, y = 0, z = 0; for (var j = 0; j < L.length; j++) { var f = L[j]; if (F[f] * F[i] + F[f + 1] * F[i + 1] + F[f + 2] * F[i + 2] > COS) { x += F[f]; y += F[f + 1]; z += F[f + 2]; } }
        var l = Math.hypot(x, y, z) || 1; pos.push(P.getX(i + k) - at[0], P.getY(i + k) - at[1], P.getZ(i + k) - at[2]); nrm.push(x / l, y / l, z / l); col.push(q.r, q.g, q.b); srf.push(m[1], m[2], m[3]);
      }
    });
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); o.setAttribute('color', new T.Float32BufferAttribute(col, 3)); o.setAttribute('aSurf', new T.Float32BufferAttribute(srf, 3)); o.computeBoundingSphere(); return o;
  }
  // the farthest one: a box for every piece longer than 3 cm
  function boxes(P) {
    var U = new T.BoxGeometry(1, 1, 1).toNonIndexed().attributes, pos = [], nrm = [], col = [], bs = new T.Vector3(), bc = new T.Vector3();
    Object.keys(P).forEach(function (k) { P[k].forEach(function (it) { if (it[0] === 'black' || it[0] === 'glass') return; it[1].computeBoundingBox(); it[1].boundingBox.getSize(bs); it[1].boundingBox.getCenter(bc); if (Math.max(bs.x, bs.y, bs.z) < 0.03) return; var c = RP.col(S[it[0]][0]); for (var i = 0; i < 36; i++) { pos.push(bc.x + U.position.getX(i) * bs.x, bc.y + U.position.getY(i) * bs.y, bc.z + U.position.getZ(i) * bs.z); nrm.push(U.normal.getX(i), U.normal.getY(i), U.normal.getZ(i)); col.push(c.r, c.g, c.b); } }); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeBoundingSphere(); return g;
  }
  var DONE = {};   // each design is cut once; every copy shares its shapes
  function cut(id) {
    if (DONE[id]) return DONE[id]; var f = B[id]; if (!f) return null;
    var d = { geo: {} }; LO = false; parts = {}; moves = {}; d.o = f(); d.moves = moves; Object.keys(parts).forEach(function (k) { d.geo[k] = weld(parts[k], moves[k] && moves[k].at || [0, 0, 0]); });
    LO = true; parts = {}; moves = {}; f(); d.far2 = boxes(parts); var all = []; Object.keys(parts).forEach(function (k) { all = all.concat(parts[k]); }); d.far = weld(all, [0, 0, 0]); LO = false; parts = moves = null; return (DONE[id] = d);
  }
  GM.build = function (id) {
    var d = cut(id); if (!d) return null; var g = new T.Group(), M = GM.material(), u = g.userData, P = u.parts = {}, o = d.o;
    Object.keys(d.geo).forEach(function (k) {
      var m = new T.Mesh(d.geo[k], M); m.castShadow = true; if (k === 'body') { g.add(m); return; }
      var h = new T.Group(), at = d.moves[k] && d.moves[k].at; h.name = k; if (at) h.position.set(at[0], at[1], at[2]); h.add(m); g.add(h); P[k] = h; if (k === 'mag') u.mag = h;
    });
    function pt(name, p) { var q = new T.Object3D(); q.position.set(p[0], p[1], p[2]); q.name = name; g.add(q); return q; }
    u.muzzle = pt('muzzle', o.muzzle); if (o.gripL) { u.gripL = pt('gripL', o.gripL); u.foreZ = o.gripL[2]; } u.eject = pt('eject', o.eject || [-0.02, 0.05, 0.05]); if (o.oneHand) u.oneHand = true; u.len = o.len; u.id = id; u.long = !o.oneHand; u.moves = d.moves;
    u.far = new T.Mesh(d.far, M); u.far.name = 'far'; u.far.visible = false; u.far2 = new T.Mesh(d.far2, RP.farMat()); u.far2.name = 'far2'; u.far2.visible = false; g.add(u.far); g.add(u.far2);
    u.w = { t: 9, n: 0, slide: 0, pump: 0, bolt: 0, hammer: 0, trig: 0, cyl: 0, barrels: 0, spin: 0, heat: 0 }; return g;
  };
  GM.ids = Object.keys(B);
  // show the full model (0), the plain one (1 or true) or the boxes (2)
  GM.setFar = function (g, lvl) {
    lvl = lvl === true ? 1 : lvl === false ? 0 : lvl; var u = g.userData; if (!u.far || u._far === lvl) return; u._far = lvl;
    for (var i = 0; i < g.children.length; i++) { var c = g.children[i]; if (c === u.far) c.visible = lvl === 1; else if (c === u.far2) c.visible = lvl === 2; else if (c.isMesh || c.name === 'mag' || u.parts[c.name] === c) c.visible = lvl === 0; }
  };
  // parts by hand: 0 at rest, 1 all the way (cyl: swung out; spin: sixths of a turn; barrels: tipped down)
  GM.pose = function (g, s) {
    var P = g.userData.parts, V = g.userData.moves; if (!P) return;
    for (var k in V) {
      var h = P[k], m = V[k]; if (!h) continue; var v = m.with ? s[m.with] : k === 'bolt2' ? s.slide : s[k]; if (v == null) continue; var at = m.at;
      if (m.by.length) h.position.set((at ? at[0] : 0) + m.by[0] * v, (at ? at[1] : 0) + m.by[1] * v, (at ? at[2] : 0) + m.by[2] * v); else h.rotation[m.rot] = m.by * v;
      if (m.turn) { var tv = Math.min(1, v * 4); h.rotation.z = -m.turn * tv; h.position.z = m.by[2] * Math.max(0, (v - 0.25) / 0.75); }
      if (m.spin && s.spin != null) { var ms = h.children[0], q = s.spin * 1.0472, cx = -at[0], cy = m.spin[1] - at[1]; ms.rotation.z = q; ms.position.set(cx - Math.cos(q) * cx + Math.sin(q) * cy, cy - Math.sin(q) * cx - Math.cos(q) * cy, 0); }
    }
    if (g.userData.gripL && s.pump != null && P.pump) g.userData.gripL.position.z = g.userData.foreZ + V.pump.by[2] * s.pump;   // (the left hand goes with the pump)
  };
  GM.shot = function (g) { var w = g && g.userData.w; if (!w) return; w.t = 0; w.n++; w.heat = Math.min(1, w.heat + 0.12); };
  // the action, every picture: s = { empty, reload (0..1 or -1), trig, pump (when the pump is worked, s after the shot), bolt }
  function ramp(t, a, b, c, d) { return t <= a || t >= d ? 0 : t < b ? (t - a) / (b - a) : t <= c ? 1 : 1 - (t - c) / (d - c); }
  GM.work = function (g, dt, s) {
    var u = g.userData, w = u.w; if (!w || u._far) return; w.t += dt; w.heat = Math.max(0, w.heat - dt * 0.35);
    var ru = s.reload == null ? -1 : s.reload, t = w.t; if (w.t > 3 && w.still && ru < 0 && !s.trig && w.was === !!s.empty) return;
    var auto = !u.moves.cyl && !u.moves.barrels && !u.moves.pump && u.id !== 'longreach';
    w.slide = auto ? Math.max(ramp(t, 0, 0.018, 0.03, 0.075), s.empty && ru < 0 || ru >= 0 && s.wasEmpty && ru < 0.86 ? 1 : 0, ru >= 0 && !s.wasEmpty ? ramp(ru, 0.78, 0.84, 0.86, 0.9) : 0) : 0;
    w.pump = Math.max(ramp(t, 0.17, 0.3, 0.33, 0.5), 0); w.bolt = u.id === 'longreach' ? Math.max(ramp(t, 0.3, 0.58, 0.66, 0.95), ru >= 0 ? ramp(ru, 0.76, 0.84, 0.86, 0.95) : 0) : ru >= 0 ? ramp(ru, 0.76, 0.84, 0.86, 0.92) : 0;
    w.trig = s.trig ? 1 : 0; w.hammer = u.moves.barrels ? (t < 0.05 ? 0 : ru > 0.8 || ru < 0 && !s.empty ? 0.9 : 0) : u.moves.cyl ? (s.trig ? 1 : 0) * (t < 0.12 ? 0 : 0) + ramp(t, 0.2, 0.34, 0.36, 0.44) * 0.5 : 0;
    w.cyl = ru >= 0 ? RP.M.smooth(RP.M.clamp((ru - 0.1) / 0.12, 0, 1)) * (1 - RP.M.smooth(RP.M.clamp((ru - 0.8) / 0.08, 0, 1))) : 0; w.barrels = w.cyl; w.spin += (w.n - w.spin) * Math.min(1, dt * 22);
    GM.pose(g, w); w.still = t > 3; w.was = !!s.empty;
  };
  // ---- fitted parts (RP.Weapons.dress): a can, a longer magazine, a scope, a foregrip
  var FIT = {};
  function fit(k, f) { if (!FIT[k]) { parts = {}; moves = {}; LO = false; f(); FIT[k] = weld(parts.body, [0, 0, 0]); parts = moves = null; } var m = new T.Mesh(FIT[k], GM.material()); m.castShadow = true; return m; }
  GM.dress = function (g, mods) {
    var u = g.userData, m, mz = u.muzzle;
    if (mods.suppressor && mz) { m = fit('can', function () { add('parker', lathe([[0.011, 0], [0.0168, 0.003], [0.0168, 0.15], [0.0155, 0.154], [0.0055, 0.154]], 0, 0)); add('black', lathe([[0.0055, 0.154], [0.005, 0.13], [0, 0.13]], 0, 0)); fine('black', function () { return [0.014, 0.02, 0.138].map(function (z) { return lathe([[0.0165, 0], [0.01695, 0.0003], [0.01695, 0.0016], [0.0165, 0.0019]], z, 0); }); }); }); m.position.copy(mz.position); m.position.z -= 0.004; g.add(m); mz.position.z += 0.15; }
    if (mods.scope) { m = fit('scope', function () { scope(-0.1, 0.21, 0.1, 0.0125, 0.066); }); g.add(m); }
    if (mods.grip && u.gripL) { m = fit('grip', function () { add('polyg', round([[0.012, 0, 0.0125, 0.0165, 3], [-0.03, -0.002, 0.0145, 0.0165, 2.6], [-0.066, -0.002, 0.0155, 0.0175, 2.6]], 0.004, 'y')); }); var q = u.gripL.position; m.position.set(q.x, q.y - 0.02, q.z); g.add(m); q.y -= 0.055; }
    if (mods.extmag && u.mag) u.mag.scale.y = 1.32; return g;
  };
})();
