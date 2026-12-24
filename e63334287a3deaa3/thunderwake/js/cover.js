/*
 * What grows and lies on the ground (TW.Cover): grass that sways and parts round people, dry stalks and flowers in it, weed on the tide line,
 * and loose stones. A map paints where (its surfaces, see kit.js); nothing here is stored.
 *
 *   TW.Cover.lay(level data)      after the map's boxes are in: works out how thick each square metre is, and puts the field in the scene
 *   TW.Cover.gust(x, z, r, k)     a blow of wind outward from a point (a slam, a landing, a catch)
 *
 * Three draws: single blades close by, clumps on small cards out to the distance, and the stones. Each tuft has a fixed place in a square tile that repeats; the vertex shader moves
 * it to the copy nearest the camera, reads the ground's height there, and drops the ones the map does not want. So the field goes with you
 * and no tuft ever slides.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, R = TW.R, C = TW.Cover = { on: false }, U = null, fields = [], stones = null;
  // blades: tufts, blades in one, how far they reach (m) · cards: how many, -, how far · stones
  var AMT = { low: [[900, 3, 7], [2600, 0, 20], 90], medium: [[4200, 4, 9], [9000, 0, 34], 240], high: [[10000, 5, 12], [20000, 0, 50], 460] };
  var MAP = ['attribute vec4 aI; uniform sampler2D tMap; uniform vec4 uMap; uniform vec3 uAt; uniform float uSpan; uniform float uSee;',
    // the ground at a place: height, and how much grows, lies, washes up there; its slope as well
    'vec4 land(vec2 p, out vec2 sl){ vec2 f = clamp((p - uMap.xy) * uMap.z, vec2(0.0), vec2(textureSize(tMap, 0)) - 1.01); ivec2 i = ivec2(floor(f)); vec2 t = f - vec2(i);',
    ' vec4 a = texelFetch(tMap, i, 0), b = texelFetch(tMap, i + ivec2(1, 0), 0), c = texelFetch(tMap, i + ivec2(0, 1), 0), d = texelFetch(tMap, i + ivec2(1, 1), 0);',
    ' sl = vec2(mix(b.x - a.x, d.x - c.x, t.y), mix(c.x - a.x, d.x - b.x, t.x)) * uMap.z; return mix(mix(a, b, t.x), mix(c, d, t.x), t.y); }',
    'vec2 near(vec2 p){ vec2 q = p * uSpan; return q + floor((uAt.xz - q) / uSpan + 0.5) * uSpan; }'].join('\n');

  function tuft(n) { // blades from one root: each a tapering strip that leans its own way. position.x across (-1..1), .y up (0..1), .z which blade
    var p = [], ix = [], b, k = 0; for (b = 0; b < n; b++) { p.push(-1, 0, b, 1, 0, b, -.72, .45, b, .72, .45, b, 0, 1, b); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); k += 5; }
    var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map(function (v, i) { return i % 3 === 1 ? 1 : 0; }), 3)); g.setIndex(ix); return g;
  }
  // a card: a clump's picture on a strip that bends in three
  function card() { var p = [], ix = [], i; for (i = 0; i < 3; i++) { p.push(-1, i / 2, 0, 1, i / 2, 0); if (i) { var k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } } var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map(function (v, i) { return i % 3 === 1 ? 1 : 0; }), 3)); g.setIndex(ix); return g; }
  // three clumps side by side: turf, stalks with seed heads, and flowers. Red: how light a blade is; green less than red: a petal; alpha: where there is one
  var pic = null; function clumps() {
    if (pic) return pic; var c = document.createElement('canvas'), W_ = 256, H = 128, x, i, k, rr = M.rng(5); c.width = W_ * 4; c.height = H; x = c.getContext('2d'); x.lineCap = 'round';
    for (k = 0; k < 2; k++) for (i = 0; i < (k ? 30 : 46); i++) { var bx = k * W_ + 26 + rr() * (W_ - 52), h = H * (k ? .5 + .46 * rr() : .34 + .58 * rr()), ln = (rr() - .5) * (k ? 46 : 74), w = k ? 2.2 : 3.6 + 3 * rr(), l = 110 + 145 * (i / 46) | 0, ex = M.clamp(bx + ln, k * W_ + 5, (k + 1) * W_ - 5); x.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'; x.beginPath(); x.moveTo(bx - w, H); x.quadraticCurveTo(bx - w * .6 + ln * .15, H - h * .6, ex, H - h); x.quadraticCurveTo(bx + w * .6 + ln * .15, H - h * .6, bx + w, H); x.fill(); if (k && rr() < .7) { x.beginPath(); x.ellipse(ex, H - h + 7, 2.6, 9, ln * .008, 0, 7); x.fill(); } }
    for (i = 0; i < 30; i++) { bx = 2 * W_ + 24 + rr() * (W_ - 48); h = H * (i < 16 ? .25 + .3 * rr() : .45 + .45 * rr()); ex = M.clamp(bx + (rr() - .5) * 60, 2 * W_ + 9, 3 * W_ - 9); l = 120 + 60 * rr() | 0; w = i < 16 ? 3.4 : 1.5; x.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'; x.beginPath(); x.moveTo(bx - w, H); x.quadraticCurveTo(bx - w * .6, H - h * .6, ex, H - h); x.quadraticCurveTo(bx + w * .6, H - h * .6, bx + w, H); x.fill(); if (i >= 16) for (k = 0; k < 5; k++) { l = 190 + 60 * rr() | 0; x.fillStyle = 'rgb(' + l + ',0,0)'; x.beginPath(); x.arc(ex + Math.cos(k * 1.257) * 4.4, H - h + 6 + Math.sin(k * 1.257) * 3.6, 3.4, 0, 7); x.fill(); } }
    pic = new T.CanvasTexture(c); pic.generateMipmaps = true; pic.minFilter = T.LinearMipmapLinearFilter; pic.anisotropy = 4; return pic;
  }
  function places(g, n, seed) { var r = M.rng(seed), a = new Float32Array(n * 4), s = Math.ceil(Math.sqrt(n)), o = [], i; for (i = 0; i < s * s; i++) o.push(i); for (i = o.length - 1; i > 0; i--) { var j = r() * (i + 1) | 0, t = o[i]; o[i] = o[j]; o[j] = t; } for (i = 0; i < n; i++) { a[i * 4] = (o[i] % s + r()) / s; a[i * 4 + 1] = ((o[i] / s | 0) + r()) / s; a[i * 4 + 2] = r(); a[i * 4 + 3] = (i + .5) / n; } g.setAttribute('aI', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9); }
  function uni(sh, m) { for (var k in U) sh.uniforms[k] = U[k]; for (k in m.userData.own) sh.uniforms[k] = m.userData.own[k]; }

  function grassMat(cards) {
    var Mt = TW.Mat; var m = Mt.wire(Mt.std({ side: T.DoubleSide, envMapIntensity: .25 }), cards ? 'covcard' : 'cover', function (sh) {
      uni(sh, m); sh.uniforms.tPic = { value: clumps() };  sh.vertexShader = (cards ? '#define CARD\n' : '') + MAP + ['', 'uniform vec4 uPush[8]; uniform vec4 uGust[3]; uniform vec3 uWindV; uniform float uClock; uniform vec3 uGrass; uniform highp sampler2DArray tAlb; uniform sampler2D tNoise; varying vec4 vC; varying vec3 vUpN; varying float vUp; varying vec2 vPic; varying vec3 vPet;',
        'vec3 linV(vec3 c){ return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }'].join('\n') + '\n' + sh.vertexShader.replace('#include <begin_vertex>', ['vec2 at = near(aI.xy), sl; vec4 g = land(at, sl); float dist = distance(at, uAt.xz), up = position.y, bl = position.z;',
        // thinner with distance, and each blade wider to make up for it
        'float thin = 1.0 - smoothstep(uSee * 0.55, uSee, dist), far = smoothstep(uSee * 0.2, uSee, dist); float want = g.y * thin; float weed = g.w; float grow = max(want, weed * 0.5 * thin);',
        'vec4 n1 = textureLod(tNoise, at * 0.021, 0.0), n2 = textureLod(tNoise, at.yx * 0.11, 0.0), n3 = textureLod(tNoise, at * 0.037 + 0.41, 0.0);',
        'float a = (aI.z * 7.0 + bl * 0.37) * 6.2831853, r1 = fract(aI.w * 13.7 + bl * 0.618), r2 = fract(aI.z * 31.1 + bl * 0.382); vec2 dir = vec2(cos(a), sin(a)); float isW = step(want, 0.02) * step(0.02, weed);',
        // three plants: short turf, long pale stalks in drifts, and a flower here and there
        'float drift = smoothstep(0.50, 0.68, n3.r) * (1.0 - isW), stalk = drift * step(0.45, r1), flower = 0.0;',
        'float tall = (0.15 + 0.21 * r1) * (0.55 + 0.95 * n2.g) * (0.42 + 0.58 * g.y) * (1.0 + 1.25 * stalk) * (1.0 + 0.25 * far); tall = mix(tall, 0.05, isW); tall *= step(aI.w, grow) * smoothstep(0.0, 0.12, grow - aI.w + 0.06);',
        'float wide = (0.0075 + 0.0065 * r2) * (1.0 + 3.2 * far) * mix(1.0, 0.62, stalk) * mix(1.0, 2.2, isW);',
        'vec2 root = at + dir * (0.02 + 0.085 * r2) * (1.0 + 1.4 * far); vec3 gr = vec3(root.x, g.x + dot(sl, root - at) - 0.035, root.y);',
        // the wind comes across the field in waves; a blow opens it; feet lay it flat
        'float wv = textureLod(tNoise, root * 0.012 - uWindV.xz * uClock * 0.0105, 0.0).r, fl = sin(uClock * (5.0 + 3.0 * r1) + aI.z * 40.0) * 0.11; vec2 lean = dir * (0.16 + 0.30 * r1) + uWindV.xz * (0.012 + 0.115 * smoothstep(0.35, 0.85, wv)) + dir.yx * fl * (0.4 + wv); lean = mix(lean, dir * 3.0, isW); float down = 0.0;',
        'for (int i = 0; i < 8; i++) { vec2 d = root - uPush[i].xz; float w = 1.0 - smoothstep(0.0, uPush[i].w, length(d)); w *= step(abs(gr.y - uPush[i].y), 1.2); lean += normalize(d + 1e-4) * w * 1.5; down = max(down, w); }',
        'for (int i = 0; i < 3; i++) { vec2 d = root - uGust[i].xy; float l = length(d), w = exp(-pow((l - uGust[i].z) * 0.75, 2.0)) * uGust[i].w; lean += d / (l + 0.01) * w * 2.2; }',
        '',
        '#ifdef CARD\n stalk = drift * step(0.4, r1); tall = (0.24 + 0.16 * r1) * (0.55 + 0.95 * n2.g) * (0.4 + 0.6 * g.y) * (1.0 + 0.75 * stalk) * step(aI.w, want) * smoothstep(0.0, 0.10, want - aI.w + 0.04); wide = (0.30 + 0.16 * r2) * (1.0 + 0.5 * far); flower = step(0.72, r2) * smoothstep(0.52, 0.62, n3.g) * step(0.4, g.y); flower = step(0.5, flower) * (1.0 - stalk); tall *= 1.0 + 0.25 * flower; root = at; gr = vec3(at.x, g.x - 0.03, at.y); lean *= 0.62; vPic = vec2((position.x * 0.5 + 0.5) * 0.25 + 0.25 * stalk + 0.5 * flower, up); vPet = n1.r > 0.52 ? vec3(0.66, 0.65, 0.58) : n2.r > 0.5 ? vec3(0.72, 0.50, 0.08) : vec3(0.36, 0.15, 0.44);\n#else\n vPic = vec2(0.0); vPet = vec3(0.0);\n#endif',
        'tall *= 1.0 - 0.6 * down; float ll = length(lean); vec2 ld = lean / (ll + 1e-4); float ang = min(1.45, ll * 1.05), sn = sin(ang * up), cs = cos(ang * up);',
        'vec3 side = normalize(vec3(-dir.y, 0.0, dir.x) + vec3(0.0, 0.0, 1e-3)); vec3 tc = normalize(vec3(uAt.x - root.x, 0.0, uAt.z - root.y)); side = normalize(mix(side, vec3(-tc.z, 0.0, tc.x) * sign(dot(side, vec3(-tc.z, 0.0, tc.x)) + 1e-4), 0.55));',
        'vec3 transformed = gr + vec3(ld.x * sn, cs, ld.y * sn) * tall * up + side * position.x * wide * step(0.001, tall); transformed.y += dot(sl, side.xz) * position.x * wide;',
        'vUp = up; vUpN = normalize(vec3(-sl.x, 1.0, -sl.y) + vec3(ld.x, 0.0, ld.y) * sn * 0.35 + side * position.x * 0.22);',
        // the same colours the ground is painted with, so root and earth are one
        'vec3 base = mix(linV(textureLod(tAlb, vec3(at * 0.42, 4.0), 6.0).rgb), linV(textureLod(tAlb, vec3(at * 0.029, 5.0), 3.0).rgb), 0.4); base *= mix(vec3(0.88, 0.79, 0.50), vec3(0.55, 0.70, 0.44), smoothstep(0.35, 0.65, n1.r)) * (0.62 + 0.62 * n1.g) * uGrass; base = mix(base, vec3(0.16, 0.085, 0.07) * (0.5 + n2.g), smoothstep(0.56, 0.70, n1.b * 0.7 + n2.b * 0.3) * 0.5);',
        'vec3 tip = base * mix(vec3(1.25, 1.35, 1.05), vec3(1.62, 1.42, 1.12), r1); tip = mix(tip, vec3(0.42, 0.33, 0.17) * (0.7 + 0.5 * r2), stalk * 0.85); ',
        'vec3 col = mix(base * 0.85, tip, smoothstep(0.05, 0.95, up)); col = mix(col, vec3(0.045, 0.042, 0.018) * (0.7 + r1), isW); vC = vec4(col, mix(0.42 + 0.58 * up, 1.0, far * 0.6));'].join('\n'));
      sh.fragmentShader = (cards ? '#define CARD\n' : '') + 'varying vec4 vC; varying vec3 vUpN; varying float vUp; varying vec2 vPic; varying vec3 vPet; uniform sampler2D tPic;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', 'diffuseColor.rgb = vC.rgb;\n#ifdef CARD\n vec4 pc = texture2D( tPic, vPic ); if ( pc.a < 0.32 ) discard; diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.55 + 0.85 * pc.r ), vPet * pc.r, step( pc.g + 0.25, pc.r ) );\n#endif')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.95, 0.62, vUp * 0.6 );')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( normalize( vUpN ), 0.0 ) ).xyz ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;')
        .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= vC.a; reflectedLight.indirectDiffuse *= vC.a; reflectedLight.directSpecular *= vC.a * vUp; reflectedLight.indirectSpecular *= vC.a * 0.6;');
    }); return m;
  }
  function stoneMat() {
    var Mt = TW.Mat; var m = Mt.wire(Mt.std({ envMapIntensity: .4 }), 'covstone', function (sh) {
      uni(sh, m); sh.vertexShader = MAP + '\nvarying vec3 vSn; varying vec4 vS;\n' + sh.vertexShader.replace('#include <begin_vertex>', ['vec2 at = near(aI.xy), sl; vec4 g = land(at, sl); float dist = distance(at, uAt.xz); float s = (0.05 + 0.26 * pow(aI.z, 5.0)) * step(aI.w, g.z) * (1.0 - smoothstep(uSee * 0.8, uSee, dist));',
        'float a = aI.w * 91.0, c = cos(a), n = sin(a); vec3 k = vec3(1.0 + 0.5 * fract(aI.z * 7.0), 0.55 + 0.35 * fract(aI.w * 17.0), 0.8 + 0.4 * fract(aI.z * 23.0)); vec3 q = position * k, m = normal / k; q = vec3(q.x * c - q.z * n, q.y, q.x * n + q.z * c); m = normalize(vec3(m.x * c - m.z * n, m.y, m.x * n + m.z * c));',
        'vec3 transformed = vec3(at.x, g.x, at.y) + q * s; transformed.y += dot(sl, q.xz * s) - s * 0.12; vSn = m; vS = vec4(q + aI.z * 9.0, aI.z);'].join('\n'));
      sh.fragmentShader = 'varying vec3 vSn; varying vec4 vS; uniform highp sampler2DArray tAlb; uniform highp sampler2DArray tNR; uniform sampler2D tNoise; uniform float uWetW;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', 'vec3 sw = abs( normalize( vSn ) ); vec2 su = sw.y > max( sw.x, sw.z ) ? vS.xz : sw.x > sw.z ? vS.zy : vS.xy; vec3 sc = texture( tAlb, vec3( su * 0.3, 0.0 ) ).rgb; sc *= sc; float moss = smoothstep( 0.55, 0.9, normalize( vSn ).y ) * smoothstep( 0.5, 0.65, texture2D( tNoise, vWp.xz * 0.3 ).r ); sc *= mix( vec3( 0.8, 0.82, 0.9 ), vec3( 1.15, 1.0, 0.85 ), fract( vS.w * 11.0 ) ); sc = mix( sc, vec3( 0.07, 0.085, 0.03 ), moss * 0.7 ); diffuseColor.rgb = sc * ( 1.0 - 0.35 * uWetW );')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.9, 0.5, uWetW );')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( normalize( vSn ), 0.0 ) ).xyz ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;');
    }); return m;
  }
  function stoneGeo() { var s = new T.IcosahedronGeometry(1, 1), p = s.attributes.position, i, v = new T.Vector3(); for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var k = .74 + .5 * M.noise2(v.x * 1.7 + 9 + v.z, v.y * 1.9 + v.z * 1.3 + 4); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } s.computeVertexNormals(); var g = new T.InstancedBufferGeometry(); g.setAttribute('position', p); g.setAttribute('normal', s.attributes.normal); return g; }

  // how thick, square metre by square metre
  C.lay = function (d) {
    C.clear(); var h = d.hf; if (!h || !h.s || d.nocover) return; var n = h.nx * h.nz, g = new Float32Array(n), st = new Float32Array(n), wd = new Float32Array(n), a = new Float32Array(n * 4), W = TW.W, i, j, k, q, any = 0, sea = TW.G.level && TW.G.level.water ? TW.G.level.water.level || 0 : -1e9;
    for (i = 0; i < n; i++) { var s = h.s[i], y = h.h[i] - sea; g[i] = s === 0 ? 1 : s === 1 ? .10 : 0; st[i] = s === 1 ? .16 : s === 2 ? .8 : s === 4 ? .5 : .05; if (y < .45) g[i] = 0; if (y < -.6) st[i] = 0; if (s === 2 && y > .02 && y < .9) wd[i] = 1 - Math.abs(y - .4) / .5; if (d.extra && d.extra.bare) d.extra.bare.forEach(function (b) { var x = h.x0 + (i % h.nx) * h.cell, z = h.z0 + (i / h.nx | 0) * h.cell; if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) g[i] = st[i] = 0; }); }
    // nothing grows indoors, or under a wall, a jetty or a heap; it is thick along the foot of one
    function wipe(x, z, yaw, hx, hz, m) { var c = Math.cos(yaw), s = Math.sin(yaw), r = Math.hypot(hx, hz) + 1, i0 = Math.max(0, Math.floor((x - r - h.x0) / h.cell)), i1 = Math.min(h.nx - 1, Math.ceil((x + r - h.x0) / h.cell)), j0 = Math.max(0, Math.floor((z - r - h.z0) / h.cell)), j1 = Math.min(h.nz - 1, Math.ceil((z + r - h.z0) / h.cell)); for (var b = j0; b <= j1; b++) for (var a_ = i0; a_ <= i1; a_++) { var dx = h.x0 + a_ * h.cell - x, dz = h.z0 + b * h.cell - z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < hx + m && Math.abs(lz) < hz + m) g[b * h.nx + a_] = st[b * h.nx + a_] = wd[b * h.nx + a_] = 0; } }
    (d.extra && d.extra.roofs || []).forEach(function (r) { wipe(r[0], r[1], r[2], r[4] / 2, r[3] / 2, .1); }); W.boxes.forEach(function (b) { if (b.hx * b.hz > 1.2 && b.kind !== 'roof' && b.kind !== 'wall') wipe(b.x, b.z, b.yaw || 0, b.hx, b.hz, 0); });
    for (j = 0; j < h.nz; j++) for (i = 0; i < h.nx; i++) { k = j * h.nx + i; var sum = 0, w = 0; for (q = 0; q < 9; q++) { var x = i + q % 3 - 1, z = j + (q / 3 | 0) - 1; if (x < 0 || z < 0 || x >= h.nx || z >= h.nz) continue; var e = q === 4 ? 2 : 1; sum += g[z * h.nx + x] * e; w += e; } a[k * 4] = h.h[k]; a[k * 4 + 1] = g[k] ? sum / w : 0; a[k * 4 + 2] = st[k]; a[k * 4 + 3] = wd[k]; any += g[k] + st[k]; }
    if (any < 30) return; var t = new T.DataTexture(a, h.nx, h.nz, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    var am = AMT[R.qname] || AMT.medium, v4 = function (n) { var o = []; for (var i = 0; i < n; i++) o.push(new T.Vector4(0, -99, 0, .01)); return o; }; if (TW.touch && R.qname !== 'low') am = AMT.low;
    U = { tMap: { value: t }, uMap: { value: new T.Vector4(h.x0, h.z0, 1 / h.cell, 0) }, uAt: { value: new T.Vector3() }, uPush: { value: v4(8) }, uGust: { value: v4(3) }, uWindV: { value: new T.Vector3() }, uClock: { value: 0 }, uGrass: { value: new T.Vector3().fromArray(d.grass || [1, 1, 1]) } }; U.uGust.value.forEach(function (g) { g.w = 0; });
    function add(g, m, name, n, see) { places(g, n, 71 + see); var e = new T.Mesh(g, m); e.material.userData.own = { uSpan: { value: see * 2 }, uSee: { value: see } }; e.userData = { n: n, see: see }; e.name = name; e.frustumCulled = false; e.receiveShadow = true; e.castShadow = false; e.matrixAutoUpdate = false; R.scene.add(e); return e; }
    fields = [add(tuft(am[0][1]), grassMat(), 'grass', am[0][0], am[0][2]), add(card(), grassMat(true), 'grasscards', am[1][0], am[1][2])]; stones = add(stoneGeo(), stoneMat(), 'stones', am[2], am[1][2]); C.on = true; C.map = t; C.dens = a; C.hf = h; C.fields = fields; C.stones = stones; C.look = 0;
  };
  C.clear = function () { fields.concat(stones || []).forEach(function (m) { R.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); if (C.map) C.map.dispose(); C.map = stones = U = null; fields = []; C.on = false; };
  // how much grows at a place (0..1): for footsteps and chips
  C.at = function (x, z) { if (!C.on) return 0; var h = C.hf, i = Math.round((x - h.x0) / h.cell), j = Math.round((z - h.z0) / h.cell); return i < 0 || j < 0 || i >= h.nx || j >= h.nz ? 0 : C.dens[(j * h.nx + i) * 4 + 1]; };
  var gn = 0, gusts = [{ t: 9 }, { t: 9 }, { t: 9 }]; C.gust = function (x, z, r, k) { gusts[gn = (gn + 1) % 3] = { x: x, z: z, r: r || 6, k: k || 1, t: 0 }; };
  C.frame = function (dt) {
    if (!C.on) return; var c = R.camera.position, G = TW.G, P = G.player, p = U.uPush.value, n = 0, w = TW.FX.wind; U.uAt.value.copy(c); if (P) { U.uAt.value.x = M.lerp(c.x, P.cpos.x, .6); U.uAt.value.z = M.lerp(c.z, P.cpos.z, .6); } U.uClock.value = (U.uClock.value + dt) % 4000; U.uWindV.value.set(w.x * .6, 0, w.z * .6);
    // the tufts are in order of how thick a place must be to have them, so bare ground draws next to none
    if (--C.look <= 0) { C.look = 20; var h = C.hf; fields.forEach(function (f) { var r = f.userData.see, x0 = Math.max(0, Math.floor((U.uAt.value.x - r - h.x0) / h.cell)), x1 = Math.min(h.nx - 1, Math.ceil((U.uAt.value.x + r - h.x0) / h.cell)), z0 = Math.max(0, Math.floor((U.uAt.value.z - r - h.z0) / h.cell)), z1 = Math.min(h.nz - 1, Math.ceil((U.uAt.value.z + r - h.z0) / h.cell)), top = 0, st = r > 15 ? 2 : 1; for (var j = z0; j <= z1; j += st) for (var i = x0; i <= x1; i += st) { var k = (j * h.nx + i) * 4; top = Math.max(top, C.dens[k + 1], C.dens[k + 3] * .5); } f.geometry.instanceCount = Math.ceil(f.userData.n * Math.min(1, top + .08)); f.visible = top > .01; }); }
    function put(x, y, z, r) { if (n < 8) p[n++].set(x, y, z, r); } if (P && !P.ride) put(P.pos.x, P.pos.y, P.pos.z, .62); G.actors.forEach(function (a) { if (n < 8 && a.pos && a.pos.distanceToSquared && a.pos.distanceToSquared(c) < 200) put(a.pos.x, a.pos.y, a.pos.z, a.D && a.D.r ? .4 + a.D.r : .8); }); while (n < 8) p[n++].set(0, -99, 0, .01);
    gusts.forEach(function (g, i) { var u = U.uGust.value[i]; if (g.t > 1.2) { u.w = 0; return; } g.t += dt; var s = g.t / .9; u.set(g.x, g.z, g.r * (1 - Math.pow(1 - Math.min(1, s), 2)), g.k * Math.max(0, 1 - s)); });
  };
  TW.on('drawn', function (real) { C.frame(TW.G.paused ? 0 : real * (TW.G.scale == null ? 1 : TW.G.scale)); });
})();
