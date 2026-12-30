/*
 * What lies beyond the map (RP.Beyond): New Jersey with the towers of Jersey City and the wooded cliffs of the Palisades, Harlem and the
 * Bronx, Queens, Brooklyn, Staten Island, and the two great bridges at the ends of the harbour and the river. assets/landmarks/beyond.bin
 * (tools/landmarks/beyond.py) has the land and 13,500 plain boxes; nobody ever gets near them. One draw call for the land and one for
 * the boxes of each eighth of the compass that is in view.
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, L = RP.Landmarks, B = RP.Beyond = { ready: false, list: [], boxes: 0 }, MX = 1500, MZ = 1000, asked = false, wait = 0;
  // nearer to the eye than it is, by 3 in 100 (the sea's sheet runs on beneath the land and the depth buffer can't tell them apart from so far), and never past the end of the view
  var DEPTH = '{ float d = gl_Position.w, e = d < 9000.0 ? d : 9000.0 + (1.0 - 9000.0 / d) * 2500.0; gl_Position.z = -projectionMatrix[2][2] * d + projectionMatrix[3][2] * d / (0.97 * e); }';
  var COL = ['#8a5a46', '#a08a72', '#b7a68e', '#9c9a94', '#c0b8aa', '#77797c', '#6f8ea3', '#8c98a0'], LAND = ['#5b5f4c', '#7a7a74', '#4c5636'];
  function mat(land) {
    var m = new T.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }), c = (land ? LAND : COL).map(function (h) { return RP.col(h); }); m.customProgramCacheKey = function () { return 'gb-beyond-' + land; };
    m.onBeforeCompile = function (s) {
      s.uniforms.uCol = { value: c }; s.uniforms.uNight = RP.nightU;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (land ? 'attribute float aK; varying float vK; varying vec3 vP;' : 'attribute vec2 aP; attribute vec4 aB; attribute vec2 aH; varying vec3 vP; varying vec3 vL; flat varying vec3 vI;'))
        .replace('#include <beginnormal_vertex>', land ? '#include <beginnormal_vertex>' : 'float ya = aB.z * 0.01227185, ca = cos(ya), sa = sin(ya); vec3 objectNormal = vec3(normal.x * ca + normal.z * sa, normal.y, normal.z * ca - normal.x * sa);')
        .replace('#include <begin_vertex>', land ? '#include <begin_vertex>\n vK = aK; vP = position;' : 'vec2 hw = aB.xy * position.xz; float top = aH.y * 0.25, foot = aH.x * 0.25 - 3.0; vec3 transformed = vec3(aP.x + hw.x * ca + hw.y * sa, foot + (top + 3.0) * position.y, aP.y + hw.y * ca - hw.x * sa); vP = transformed; vL = vec3(abs(normal.x) > 0.5 ? hw.y : hw.x, (top + 3.0) * position.y, normal.y); vI = vec3(aB.w, fract(aP.x * 0.173 + aP.y * 0.311), top);')
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + DEPTH);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCol[' + c.length + ']; uniform float uNight; varying vec3 vP; vec3 bEmi; float bh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.547); }' + (land ? 'varying float vK;' : 'varying vec3 vL; flat varying vec3 vI;'))
        .replace('#include <map_fragment>', land ? [
          // streets and yards from far off: a blur of roofs and trees; the cliff is woods
          '{ vec2 q = floor(vP.xz / 60.0); float n = bh(q), fw = clamp(length(fwidth(vP.xz)) / 90.0, 0.0, 1.0); vec3 g = mix(uCol[0], uCol[1], mix(step(0.45, n), 0.55, fw)); float cliff = 1.0 - smoothstep(0.80, 0.93, normalize(cross(dFdx(vP), dFdy(vP))).y * sign(normalize(cross(dFdx(vP), dFdy(vP))).y)); g = mix(g, uCol[2] * (0.8 + 0.4 * n), cliff); diffuseColor.rgb = g; bEmi = vec3(1.0, 0.62, 0.3) * uNight * (1.0 - cliff) * mix(step(0.9, bh(floor(vP.xz / 22.0))) * 0.5, 0.05, clamp(length(fwidth(vP.xz)) / 30.0, 0.0, 1.0)); }'
        ].join('\n') : [
          '{ vec3 c = uCol[int(vI.x + 0.5)] * (0.82 + 0.36 * vI.y); float glass = step(5.5, vI.x); bEmi = vec3(0.0); if (vL.z > 0.5) c = mix(c, vec3(0.32, 0.32, 0.33), 0.75); else {',
          '  vec2 w = vL.xy / vec2(3.4, 3.6), f = fwidth(w); float far = clamp(max(f.x, f.y) * 1.4 - 0.2, 0.0, 1.0); vec2 e = abs(fract(w) - 0.5); float win = mix(step(e.x, 0.27) * step(e.y, 0.3), 0.32, far);',
          '  c = mix(c, vec3(0.09, 0.11, 0.13), win * mix(0.75, 0.35, glass)); vec2 k = floor(vL.xy / vec2(6.8, 7.2)); vec2 g = fwidth(vL.xy / 7.0); float blur = clamp(max(g.x, g.y) - 0.6, 0.0, 1.0), h = bh(k + vI.y * 91.0);',
          '  bEmi = mix(vec3(1.0, 0.72, 0.42), vec3(0.85, 0.92, 1.0), step(0.75, fract(h * 17.0))) * uNight * mix(step(0.66, h) * mix(win, 0.7, 0.4), 0.17, blur) * (vI.z > 60.0 ? 1.0 : 0.5); }',
          '  diffuseColor.rgb = c; }'].join('\n'))
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += bEmi;');
    }; return m;
  }
  function build(buf) {
    var d = new DataView(buf), nv = d.getUint32(0, true), ni = d.getUint32(4, true), n = d.getUint32(8, true), o = 12, i, s;
    var xz = new Int16Array(buf.slice(o, o += nv * 4)), hk = new Uint8Array(buf.slice(o, o += nv * 2)), idx = new Uint32Array(buf.slice(o, o += ni * 4)), P = new Int16Array(buf.slice(o, o += n * 4)), D = new Uint8Array(buf.slice(o, o += n * 4)), H = new Uint16Array(buf.slice(o, o += n * 4));
    for (i = 0; i < n; i++) if (Math.hypot(P[i * 2] + 659, P[i * 2 + 1] - 9082) < 260) { D[i * 4] = D[i * 4 + 1] = 0; H[i * 2 + 1] = 0; }   // Liberty's own island is made by hand (downtown.js)
    var V = RP.Governors && RP.Governors.hide, inV = function (x, z) { return V && x > V[0] && z > V[1] && x < V[2] && z < V[3]; };   // Governors Island as well (governors.js)
    for (i = 0; i < n; i++) if (inV(P[i * 2], P[i * 2 + 1])) { D[i * 4] = D[i * 4 + 1] = 0; H[i * 2 + 1] = 0; }
    for (i = 0; i < ni; i += 3) if ([0, 1, 2].every(function (j) { return inV(xz[idx[i + j] * 2], xz[idx[i + j] * 2 + 1]); })) idx[i] = idx[i + 1] = idx[i + 2];
    var g = new T.BufferGeometry(), p = new Float32Array(nv * 3), k = new Float32Array(nv); for (i = 0; i < nv; i++) { p[i * 3] = xz[i * 2]; p[i * 3 + 1] = hk[i * 2]; p[i * 3 + 2] = xz[i * 2 + 1]; k[i] = hk[i * 2 + 1]; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aK', new T.BufferAttribute(k, 1)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
    var m = B.land = new T.Mesh(g, mat(true)), root = B.root = new T.Group(); m.frustumCulled = false; m.name = 'beyond land'; root.name = 'beyond'; root.add(m);
    var box = new T.BoxGeometry(2, 1, 2); box.translate(0, 0.5, 0); var q = [], X = box.index.array; for (i = 0; i < X.length; i += 3) if (box.attributes.normal.getY(X[i]) > -0.5) q.push(X[i], X[i + 1], X[i + 2]);
    var bm = mat(false), a = 0, low = R.qname === 'low';
    while (a < n) {
      s = Math.floor((Math.atan2(P[a * 2 + 1] - MZ, P[a * 2] - MX) + Math.PI) / (Math.PI / 4)); var b = a, r = new T.Box3(); while (b < n && Math.floor((Math.atan2(P[b * 2 + 1] - MZ, P[b * 2] - MX) + Math.PI) / (Math.PI / 4)) === s) { r.expandByPoint(new T.Vector3(P[b * 2], 60, P[b * 2 + 1])); b++; }
      var e = new T.InstancedBufferGeometry(); e.setAttribute('position', box.attributes.position); e.setAttribute('normal', box.attributes.normal); e.setIndex(q); e.setAttribute('aP', new T.InstancedBufferAttribute(P.slice(a * 2, b * 2), 2)); e.setAttribute('aB', new T.InstancedBufferAttribute(D.slice(a * 4, b * 4), 4)); e.setAttribute('aH', new T.InstancedBufferAttribute(H.slice(a * 2, b * 2), 2));
      e.instanceCount = Math.round((b - a) * (low ? 0.4 : 1)); r.expandByScalar(150); e.boundingBox = r; e.boundingSphere = r.getBoundingSphere(new T.Sphere()); var bx = new T.Mesh(e, bm); bx.name = 'beyond ' + s; root.add(bx); B.list.push(bx); B.boxes += e.instanceCount; a = b;
    }
    root.traverse(function (o) { o.matrixAutoUpdate = false; }); R.scene.add(root); B.ready = true;
  }

  // ------------------------------------------------------------------ the George Washington and the Verrazzano-Narrows, as they look from the city
  var st = L.style; st('farSteel', { kind: 0, tex: 'stucco', wall: '#8b969c', rough: 0.6, grit: 0.3 }); st('farRoad', { kind: 0, tex: 'stucco', wall: '#6d7478', rough: 0.8, grit: 0.3 }); st('farLamp', { kind: 4, tex: 'stucco', wall: '#ffe2ae', sp: '#8b969c', glow: 3, grit: 0 });
  function bridge(k, o) {
    var S = o.span / 2, W = o.w / 2, i, m, n = 24, y; k.at(o.x, o.z, o.yaw); function sag(z) { var a = Math.abs(z); return a <= S ? o.mid + (o.top - o.mid) * (a / S) * (a / S) : o.top + (o.deck - o.top) * (a - S) / o.side; }
    k.box(0, 0, o.w, o.span + 2 * o.side, o.deck - o.thick, o.deck, 'farRoad', { plain: true, under: true }); k.box(0, S + o.side + 60, o.w, 120, 0, o.deck, 'farRoad', { plain: true }); k.box(0, -S - o.side - 60, o.w, 120, 0, o.deck, 'farRoad', { plain: true });
    [-1, 1].forEach(function (e) {
      var z = e * S, t = o.leg; [-1, 1].forEach(function (s) { k.box(s * W, z, t, t * 1.1, -2, o.top, 'farSteel', { plain: true }); }); k.box(0, z, o.w + t, t, o.top - 14, o.top, 'farSteel', { plain: true, under: true }); k.box(0, z, o.w, t * 0.7, o.deck - o.thick - 10, o.deck - o.thick, 'farSteel', { plain: true, under: true });
      if (o.lattice) for (y = 0; y < 4; y++) { var a = o.deck + 6 + y * (o.top - o.deck - 24) / 4, b = a + (o.top - o.deck - 24) / 4; [-0.4, 0.4].forEach(function (f) { k.tube([[-W, a, z + f * t], [W, b, z + f * t]], 1.1, 4, 'farSteel'); k.tube([[W, a, z + f * t], [-W, b, z + f * t]], 1.1, 4, 'farSteel'); }); k.box(0, z, o.w, 3, b - 1.5, b + 1.5, 'farSteel', { plain: true, under: true }); }
    });
    [-W, W].forEach(function (x) { m = []; for (i = -n - 6; i <= n + 6; i++) { var z = Math.abs(i) <= n ? i * S / n : Math.sign(i) * (S + (Math.abs(i) - n) * o.side / 6); m.push([x, sag(z), z]); } k.tube(m, 1, 4, 'farSteel'); for (i = 1; i < m.length - 1; i++) { if (m[i][1] - o.deck > 3 && Math.abs(Math.abs(m[i][2]) - S) > 5) k.tube([[x, o.deck, m[i][2]], m[i]], 0.35, 3, 'farSteel'); if (i % 2) k.box(x, m[i][2], 2, 2, m[i][1] + 0.6, m[i][1] + 2.4, 'farLamp', { plain: true, under: true }); } }); k.at();
  }
  var GW = { x: -2630, z: -10454, yaw: 0, span: 1067, side: 190, w: 34, deck: 74, thick: 10, mid: 83, top: 184, leg: 15, lattice: true }, VZ = { x: 3773, z: 17119, yaw: 0, span: 1298, side: 370, w: 32, deck: 72, thick: 9, mid: 80, top: 211, leg: 11 };
  GW.yaw = 1.7458; VZ.yaw = 2.5198;
  L.add('washingtonBridge', { x: GW.x, z: GW.z, near: 0, group: 'farBridges', seen: 1e9, shell: function (k) { bridge(k, GW); bridge(k, VZ); } });

  RP.sys.add('beyond', { order: 14, frame: function (dt) {
    if (asked || !(RP.Far && RP.Far.ready || (wait += dt || 0) > 20)) return; asked = true;   // (last of all: after the skyline, or 20 s when that doesn't come)
    fetch('assets/landmarks/beyond.bin?v=1').then(function (r) { if (!r.ok) throw new Error('beyond.bin ' + r.status); return r.arrayBuffer(); }).then(build).catch(function (e) { console.error('beyond', e); });
  } });
})();
