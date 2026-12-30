/*
 * Effects (RP.FX): billboard particles (one additive pool for flashes, sparks and fire, one alpha pool for dust,
 * smoke, splinters and water), pooled bullet-hole decals, tracers, ejected shells, muzzle flashes with a fixed pool
 * of point lights (the count never changes at run time, so no shader recompiles), explosions, smoke clouds, and the
 * lamp lights at dusk. Impact effects depend on the surface: concrete/stone dust, metal sparks, glass shards,
 * wood splinters, dirt, water splashes. Blood is off by default (settings): hits on people show a puff of fabric dust.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M;
  var F = RP.FX = {};
  var R = RP.R;

  // One sheet of four particle shapes (2 x 2 tiles): 0 a soft round blob (glow, dust), 1 a muzzle flash (a hot core
  // with ragged spikes), 2 a billowing puff (smoke, plaster dust), 3 a hard-edged chip (splinters, stone, glass).
  // Alpha is the shape; red and green are which way the surface faces there (for the light), blue how open it lies
  function atlas() {
    var N = 256, c = document.createElement('canvas'); c.width = c.height = N * 2;
    var x = c.getContext('2d', { willReadFrequently: true }), rr = M.rng(77), g, i, j;
    function at(t) { return [(t % 2) * N + N / 2, (1 - Math.floor(t / 2)) * N + N / 2]; }   // tile centre (canvas y runs down, v runs up)
    var o = at(0); g = x.createRadialGradient(o[0], o[1], 0, o[0], o[1], N / 2 - 4);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(o[0] - N / 2, o[1] - N / 2, N, N);
    o = at(1); x.save(); x.globalCompositeOperation = 'lighter';
    for (i = 0; i < 9; i++) {   // spikes of different lengths, two of them long
      var a = i / 9 * 6.283 + rr() * 0.5, L = (N / 2 - 6) * (i % 4 === 0 ? 1 : 0.45 + rr() * 0.4), w = 10 + rr() * 12;
      x.save(); x.translate(o[0], o[1]); x.rotate(a);
      g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(L * 0.5, -w * 0.5, L, 0); x.quadraticCurveTo(L * 0.5, w * 0.5, 0, w); x.fill(); x.restore();
    }
    g = x.createRadialGradient(o[0], o[1], 0, o[0], o[1], N * 0.2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(o[0], o[1], N * 0.2, 0, 6.283); x.fill(); x.restore();
    o = at(3); x.fillStyle = 'rgba(255,255,255,1)'; x.beginPath();
    [[-0.3, -0.12], [-0.05, -0.34], [0.32, -0.16], [0.24, 0.2], [-0.1, 0.33], [-0.34, 0.14]].forEach(function (q, k) { if (k) x.lineTo(o[0] + q[0] * N, o[1] + q[1] * N); else x.moveTo(o[0] + q[0] * N, o[1] + q[1] * N); });
    x.closePath(); x.fill();
    var src = x.getImageData(0, 0, N * 2, N * 2).data, D = new Uint8Array(N * N * 16), W2 = N * 2;
    for (j = 0; j < W2; j++) for (i = 0; i < W2; i++) {   // (the canvas's rows run the other way)
      var p = (j * W2 + i) * 4, q = ((W2 - 1 - j) * W2 + i) * 4; D[p] = D[p + 1] = 128; D[p + 2] = 255; D[p + 3] = src[q + 3];
      if (i > N && j < N && (i - N * 1.5) * 0.5 + (j - N * 0.5) > N * 0.02) D[p + 2] = 178;   // a chip's darker facet
    }
    // the puff: a ball of smaller balls, the edge eaten away by noise
    var H = new Float32Array(N * N), A = new Float32Array(N * N), B = [[0, 0, 0.6]], u, v, h, k;
    for (k = 0; k < 26; k++) { var pa = rr() * 6.283, pd = 0.16 + Math.sqrt(rr()) * 0.42; B.push([Math.cos(pa) * pd, Math.sin(pa) * pd, (0.15 + rr() * 0.2) * (1.15 - pd * 0.7)]); }
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      u = (i + 0.5) / N * 2 - 1; v = (j + 0.5) / N * 2 - 1; h = 0;
      var wx = u + (M.fbm(u * 2.6 + 11, v * 2.6 + 3) - 0.5) * 0.26, wy = v + (M.fbm(u * 2.6 + 31, v * 2.6 + 17) - 0.5) * 0.26;
      for (k = 0; k < B.length; k++) { var dx = wx - B[k][0], dy = wy - B[k][1], r2 = B[k][2] * B[k][2] - dx * dx - dy * dy; if (r2 > 0) { var zz = Math.sqrt(r2) + (k ? 0.52 * Math.sqrt(Math.max(0, 0.42 - B[k][0] * B[k][0] - B[k][1] * B[k][1])) : 0); if (zz > h) h = zz; } }
      var n = M.fbm(u * 6 + 5, v * 6 + 9), rad = Math.hypot(u, v);
      H[j * N + i] = h + (n - 0.5) * 0.09; A[j * N + i] = M.clamp((h * 2.1 - 0.16) + (n - 0.55) * 0.9, 0, 1) * M.clamp((0.97 - rad) * 5, 0, 1);
    }
    for (j = 1; j < N - 1; j++) for (i = 1; i < N - 1; i++) {
      k = j * N + i; var gx = (H[k - 1] - H[k + 1]) * N * 0.25, gy = (H[k - N] - H[k + N]) * N * 0.25, gl = Math.sqrt(gx * gx + gy * gy + 1), al = A[k];
      var t = ((N + j) * W2 + i) * 4; D[t] = Math.round(128 + gx / gl * 126); D[t + 1] = Math.round(128 + gy / gl * 126); D[t + 2] = Math.round(M.clamp(0.52 + H[k] * 0.75, 0, 1) * 255); D[t + 3] = Math.round(al * al * (3 - 2 * al) * 235);
    }
    for (i = 0; i < N; i++) [[i, 0], [i, N - 1], [0, i], [N - 1, i]].forEach(function (e) { D[((N + e[1]) * W2 + e[0]) * 4 + 3] = 0; });
    var tx = new T.DataTexture(D, W2, W2, T.RGBAFormat); tx.minFilter = T.LinearMipmapLinearFilter; tx.magFilter = T.LinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true;
    return tx;
  }
  var ATLAS = null, _vm = null;
  // the light on dust and smoke: the sun and its way in the camera's frame, the sky and the ground (every frame, from the scene's own)
  var LIGHT = { dir: { value: new T.Vector3() }, sun: { value: new T.Vector3() }, sky: { value: new T.Vector3() }, gnd: { value: new T.Vector3() } };
  function relight() {
    var s = R.sun, h = R.hemi, e = R.camera.matrixWorldInverse.elements, D = R.sunDir, k = 1 - 0.6 * (RP.Sky.inside || 0);
    LIGHT.dir.value.set(e[0] * D.x + e[4] * D.y + e[8] * D.z, e[1] * D.x + e[5] * D.y + e[9] * D.z, e[2] * D.x + e[6] * D.y + e[10] * D.z);
    LIGHT.sun.value.set(s.color.r, s.color.g, s.color.b).multiplyScalar(s.intensity);
    LIGHT.sky.value.set(h.color.r, h.color.g, h.color.b).multiplyScalar(h.intensity * k); LIGHT.gnd.value.set(h.groundColor.r, h.groundColor.g, h.groundColor.b).multiplyScalar(h.intensity * k);
  }
  // does the sun reach this spot? (one look for everything thrown up in the same place in the same moment)
  var _sl = { x: 1e9, y: 0, z: 0, t: -1, v: 1 };
  function sunny(x, y, z) {
    var now = RP.G.time || 0, dx = x - _sl.x, dy = y - _sl.y, dz = z - _sl.z;
    if (Math.abs(now - _sl.t) < 0.25 && dx * dx + dy * dy + dz * dz < 1) return _sl.v;
    var D = R.sunDir; _sl.x = x; _sl.y = y; _sl.z = z; _sl.t = now;
    return (_sl.v = RP.W.ray(x + D.x * 0.25, y + D.y * 0.25 + 0.1, z + D.z * 0.25, D.x, D.y, D.z, 160, SUNRAY) ? 0.06 : 1);
  }
  function makePool(n, additive) {
    var g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    var P = new Float32Array(n * 4), C = new Float32Array(n * 4), S = new Float32Array(n * 4), E = new Float32Array(n * 2);
    g.setAttribute('iPos', new T.InstancedBufferAttribute(P, 4));   // xyz, size
    g.setAttribute('iCol', new T.InstancedBufferAttribute(C, 4));   // rgb, alpha
    g.setAttribute('iSt', new T.InstancedBufferAttribute(S, 4));    // rotation, stretch, tile of the sheet, how much sun gets there
    g.setAttribute('iFl', new T.InstancedBufferAttribute(E, 2));    // the ground under it (it fades out where it meets that), and how hot it still is
    g.instanceCount = 0;
    var mat = new T.ShaderMaterial({
      uniforms: { tMap: { value: ATLAS || (ATLAS = atlas()) }, uHazeRing: RP.Sky.fogU, uSunV: LIGHT.dir, uSun: LIGHT.sun, uSky: LIGHT.sky, uGnd: LIGHT.gnd },
      // (Low draws straight to the screen, where flames added up would clip to flat white: there each one covers part of what is behind it)
      transparent: true, depthWrite: false, blending: !additive ? T.NormalBlending : R.q.post ? T.AdditiveBlending : T.CustomBlending, blendSrc: additive && !R.q.post ? T.OneFactor : T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: [
        'attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iSt; attribute vec2 iFl; varying vec2 vUv; varying vec4 vCol; varying vec3 vAt; varying vec4 vTurn; varying float vHot;',
        'void main(){ vUv = (uv * 0.94 + 0.03 + vec2(mod(iSt.z, 2.0), floor(iSt.z * 0.5))) * 0.5; vCol = iCol;',
        '  vec4 mv = viewMatrix * vec4(iPos.xyz, 1.0);',
        '  float c = cos(iSt.x), s = sin(iSt.x); vec2 p = position.xy; p.y *= iSt.y; p = vec2(c*p.x - s*p.y, s*p.x + c*p.y);',
        '  mv.xy += p * iPos.w; vAt = mv.xyz * mat3(viewMatrix); vTurn = vec4(c, s, iSt.w, (vAt.y + cameraPosition.y - iFl.x) / max(0.02, min(0.7, iPos.w * 0.3))); vHot = iFl.y;',
        '  gl_Position = projectionMatrix * mv; }'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tMap; varying vec2 vUv; varying vec4 vCol; varying vec3 vAt; varying vec4 vTurn; varying float vHot;', RP.Sky.HAZE_GLSL,
        'uniform vec3 uSunV, uSun, uSky, uGnd;',
        'void main(){ vec4 t = texture2D(tMap, vUv); float a = t.a * vCol.a * clamp(vTurn.w, 0.0, 1.0); if (a < 0.004) discard;',
        '  float f = hazeOver(vAt);',
        (additive ? '  gl_FragColor = vec4(vCol.rgb * a * (1.0 - f)' + (R.q.post ? ', 1.0);' : ' * 0.36, a * 0.8);') : [
          // lit like a cloud: which way each part of the puff faces, the sky above it and the ground below; the sun wraps
          // round it, and shines through where it is thin when it stands between the camera and the sun
          '  vec2 q = t.rg * 2.0 - 1.0; q = vec2(vTurn.x*q.x - vTurn.y*q.y, vTurn.y*q.x + vTurn.x*q.y); vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));',
          '  float up = dot(n, viewMatrix[1].xyz), sn = dot(n, uSunV), thr = max(0.0, dot(normalize(vAt), uSunV * mat3(viewMatrix)));',
          '  vec3 L = mix(uGnd, uSky, 0.5 + 0.5 * up) + uSun * vTurn.z * (0.16 + 0.72 * max(0.0, sn * 0.62 + 0.38) + 0.5 * pow(thr, 9.0) * (1.0 - 0.75 * t.a));',
          // fire is smoke that is still burning: it cools from the outside in, yellow to orange to a dull red in the folds
          '  float h = clamp(vHot * 1.5 - (t.b - 0.5) * 1.15, 0.0, 1.0) * step(0.001, vHot); vec3 glow = vec3(5.4, 3.1, 1.4) * vec3(pow(h, 1.35), pow(h, 2.0), pow(h, 4.4))' + (R.q.post ? ';' : ' * 0.34;'),
          '  gl_FragColor = vec4(mix(vCol.rgb * L * t.b + glow, hazeAt(normalize(vAt)), f), a);'].join('\n')),
        '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });
    var mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = additive ? 6 : 5;
    R.scene.add(mesh);
    return { g: g, P: P, C: C, S: S, E: E, n: n, list: [], mesh: mesh, lit: !additive };
  }
  // particle: {x,y,z, vx,vy,vz, life, max, size0, size1, r,g,b, a0, a1, drag, grav, rot, spin, stretch, tile (shape,
  // see atlas), align (true: the long side follows the way it is flying, for sparks and jets), soft (the ground's height:
  // a big puff fades out where it meets it), hold (how much of its life it stays thick before it thins out), grow (seconds: it swells fast and then slows,
  // instead of evenly over its life), hot (seconds until it has stopped burning), lit (0 to 1: how much sun; worked out when left out)}
  function emit(pool, o) {
    if (pool.list.length >= pool.n) pool.list.shift();
    o.t = 0; o.rot = o.rot == null ? Math.random() * 6.28 : o.rot; o.spin = o.spin || 0; o.stretch = o.stretch || 1; o.tile = o.tile || 0;
    if (pool.lit && o.lit == null) o.lit = sunny(o.x, o.y, o.z);
    pool.list.push(o); return o;
  }
  function far(a, b) { return a.dp - b.dp; }
  function stepPool(pool, dt) {
    var L = pool.list, k = 0, P = pool.P, C = pool.C, S = pool.S, E = pool.E, e = R.camera.matrixWorldInverse.elements, big = 0;
    for (var i = 0; i < L.length; i++) {
      var p = L[i]; p.t += dt;
      if (p.t >= p.max) continue;
      var d = Math.exp(-(p.drag || 0) * dt);
      p.vx *= d; p.vy = p.vy * d - (p.grav || 0) * dt; p.vz *= d;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.floor != null && p.y < p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; }
      if (p.align) { var ax = e[0] * p.vx + e[4] * p.vy + e[8] * p.vz, ay = e[1] * p.vx + e[5] * p.vy + e[9] * p.vz; if (ax * ax + ay * ay > 1e-6) p.rot = Math.atan2(-ax, ay); }
      else p.rot += p.spin * dt;
      var u = p.t / p.max;
      P[k * 4] = p.x; P[k * 4 + 1] = p.y; P[k * 4 + 2] = p.z; P[k * 4 + 3] = p.size0 + (p.size1 - p.size0) * (p.grow ? 1 - Math.exp(-p.t / p.grow) : u);
      var fade = p.hold ? p.a0 * Math.min(1, (1 - u) / (1 - p.hold)) : p.a0 + (p.a1 - p.a0) * u; if (p.fadeIn) fade *= Math.min(1, p.t / p.fadeIn);
      C[k * 4] = p.r; C[k * 4 + 1] = p.g; C[k * 4 + 2] = p.b; C[k * 4 + 3] = fade;
      S[k * 4] = p.rot; S[k * 4 + 1] = p.stretch; S[k * 4 + 2] = p.tile; S[k * 4 + 3] = p.lit == null ? 1 : p.lit; E[k * 2] = p.soft == null ? -1e4 : p.soft; E[k * 2 + 1] = p.hot ? Math.max(0, 1 - p.t / p.hot) : 0;
      if (p.size1 > 1) big++;
      p.dp = e[2] * p.x + e[6] * p.y + e[10] * p.z; L[k++] = p;
    }
    L.length = k;
    if (pool.lit && big > 1) L.sort(far);   // big puffs cover one another: the farthest is drawn first (from the next frame on)
    pool.g.instanceCount = k;
    pool.g.attributes.iPos.needsUpdate = true; pool.g.attributes.iCol.needsUpdate = true; pool.g.attributes.iSt.needsUpdate = true; pool.g.attributes.iFl.needsUpdate = true;
  }

  // the dark under a car: the road there never sees the sky, sun or shade. The outline of a car with soft edges, blackest
  // round the four wheels (its quad is a quarter wider and an eighth longer than the car)
  function underTex() {
    var w = 64, h = 128, D = new Uint8Array(w * h * 4), i, j;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) {
      var u = Math.abs((i + 0.5) / w * 2 - 1) / 0.8, v = Math.abs((j + 0.5) / h * 2 - 1) / 0.89, d = Math.pow(Math.pow(u, 4) + Math.pow(v, 6), 0.2);
      var a = 1 - M.smooth(M.clamp((d - 0.62) / 0.56, 0, 1)), wx = (u - 0.84) / 0.3, wz = (v - 0.62) / 0.26, q = Math.max(0, 1 - Math.sqrt(wx * wx + wz * wz));
      D[(j * w + i) * 4 + 3] = Math.round(255 * Math.min(1, a * 0.86 + q * 0.75));
    }
    var t = new T.DataTexture(D, w, h, T.RGBAFormat); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  var PARKED = { city: 1, van: 1, coach: 1 };

  F.init = function () {
    var q = R.q;
    F.add = makePool(Math.round(700 * q.particles), true);
    F.alpha = makePool(Math.round(1200 * q.particles), false);
    // tracers
    F.tracers = [];
    var tg = new T.BoxGeometry(0.016, 0.016, 1); tg.translate(0, 0, 0.5);
    F.tracerMat = new T.MeshBasicMaterial({ color: new T.Color(5, 3.6, 1.6), transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
    for (var i = 0; i < 24; i++) { var m = new T.Mesh(tg, F.tracerMat); m.visible = false; m.frustumCulled = false; R.scene.add(m); F.tracers.push({ m: m, t: 1 }); }
    // shells
    var sg = new T.CylinderGeometry(0.005, 0.005, 0.02, 7); sg.rotateZ(Math.PI / 2);
    F.shellMesh = new T.InstancedMesh(sg, new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.36 }), nCase = { low: 40, medium: 110, high: 160 }[R.qname] || 90);
    F.shellMesh.count = 0; F.shellMesh.frustumCulled = false; R.scene.add(F.shellMesh); F.shells = [];
    // point lights: muzzle flashes and explosions; lamps at dusk (fixed counts per quality)
    F.flashLights = [];
    var nf = R.qname === 'low' ? 1 : 2;
    for (i = 0; i < nf; i++) { var l = new T.PointLight(0xffc27a, 0, 14, 2); R.scene.add(l); F.flashLights.push({ l: l, t: 0, max: 0.06, i0: 0 }); }
    F.lampLights = [];
    var nl = R.qname === 'low' ? 0 : R.qname === 'medium' ? 3 : 5;
    for (i = 0; i < nl; i++) { var ll = new T.PointLight(0xffb36b, 0, 16, 2); R.scene.add(ll); F.lampLights.push(ll); }
    F.smokes = [];

    // contact shadows: a soft dark patch under everyone's feet and under every car. Without sun shadows (Low) it is
    // what stops people floating; with them it is the darkening where a body meets the ground, and it still shows
    // when someone stands in a building's shade
    var bg = new T.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
    F.blobMat = new T.MeshBasicMaterial({ map: RP.tex.blob, color: 0x000000, transparent: true, opacity: R.q.shadow ? 0.3 : 0.5, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    F.blobs = new T.InstancedMesh(bg, F.blobMat, 72); F.blobs.count = 0; F.blobs.frustumCulled = false; F.blobs.renderOrder = 1; R.scene.add(F.blobs);
    F.underMat = new T.MeshBasicMaterial({ map: underTex(), color: 0x000000, transparent: true, opacity: 0.72, toneMapped: false, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    F.under = new T.InstancedMesh(bg, F.underMat, 40); F.under.count = 0; F.under.frustumCulled = false; F.under.renderOrder = 1; R.scene.add(F.under);
  };

  // ------------------------------------------------------------------ building blocks
  function rnd(a, b) { return a + Math.random() * (b - a); }
  F.dust = function (x, y, z, nx, ny, nz, colHex, n, size, speed) {
    var c = RP.col(colHex || '#b9ab95'); n = Math.round((n || 6) * R.q.particles);
    for (var i = 0; i < n; i++) emit(F.alpha, { x: x, y: y, z: z, vx: nx * speed * rnd(0.3, 1) + rnd(-1, 1) * speed * 0.4, vy: ny * speed * rnd(0.3, 1) + rnd(0, 0.6), vz: nz * speed * rnd(0.3, 1) + rnd(-1, 1) * speed * 0.4,
      max: rnd(0.6, 1.4), size0: size * 0.5, size1: size * rnd(1.6, 2.8), r: c.r, g: c.g, b: c.b, a0: 0.6, a1: 0, drag: 3, grav: -0.15, tile: 2, spin: rnd(-0.8, 0.8) });
  };
  // the mist a wheel throws up from a wet road. By day it is grey like the sky; at night there is no light in the air but the lamps and the car's own
  // tail lights, so it is a faint glow added to what is behind it (lit like dust it would be a black smudge). vx, vz: how fast the car goes; k: 0 to 1
  F.mist = function (x, y, z, vx, vz, k) {
    var n = RP.night > 0.5, keep = rnd(0.50, 0.82), p = { x: x + rnd(-0.12, 0.12), y: y + rnd(0.10, 0.34), z: z + rnd(-0.12, 0.12), vx: vx * keep + rnd(-0.5, 0.5), vy: rnd(0.15, 0.95) * (0.5 + 0.5 * k), vz: vz * keep + rnd(-0.5, 0.5),
      max: rnd(0.40, 0.85), size0: 0.45, size1: rnd(1.2, 2.1) * (0.55 + 0.45 * k), r: 0.80, g: 0.84, b: 0.88, a0: 0.31 * k, a1: 0, drag: 1.1, grav: 0.5, tile: 0, soft: y, fadeIn: 0.05 };
    if (n) { p.r = 0.115; p.g = 0.082; p.b = 0.070; p.a0 = k; }
    emit(n ? F.add : F.alpha, p);
  };
  // a spark is a thin streak: about two dots of the screen wide wherever it flies, 13 cm long (it was 3 cm wide, a lozenge from close by)
  function thin(x, y, z, most) { return Math.max(0.007, Math.min(most, 0.0032 * Math.sqrt(R.camera.position.distanceToSquared(_at.set(x, y, z))))); }
  F.sparks = function (x, y, z, nx, ny, nz, n) {
    var w = thin(x, y, z, 0.03), st = Math.max(5, 0.13 / w);
    n = Math.round((n || 10) * R.q.particles);
    for (var i = 0; i < n; i++) {
      var sp = rnd(3, 9);
      emit(F.add, { x: x, y: y, z: z, vx: nx * sp + rnd(-3, 3), vy: ny * sp + rnd(-1, 4), vz: nz * sp + rnd(-3, 3), max: rnd(0.12, 0.35), size0: w, size1: w * 0.4, r: 9, g: 5, b: 1.6, a0: 1, a1: 0.3, grav: 9.8, drag: 1, stretch: st * rnd(0.6, 1.2), align: true });
    }
  };
  F.chunks = function (x, y, z, nx, ny, nz, colHex, n) {
    var c = RP.col(colHex); n = Math.round((n || 6) * R.q.particles);
    for (var i = 0; i < n; i++) emit(F.alpha, { x: x, y: y, z: z, vx: nx * rnd(1, 4) + rnd(-1.5, 1.5), vy: ny * rnd(1, 3) + rnd(0.5, 3), vz: nz * rnd(1, 4) + rnd(-1.5, 1.5),
      max: rnd(0.5, 1), size0: rnd(0.035, 0.075), size1: 0.03, r: c.r, g: c.g, b: c.b, a0: 1, a1: 1, grav: 9.8, drag: 0.5, spin: rnd(-10, 10), floor: RP.W.terrainH(x, z), tile: 3 });
  };
  // the drops a boat's bow throws out to both sides (its wake is part of the water: sea.js)
  F.spray = function (v, k) {
    var s = Math.sin(v.yaw), c = Math.cos(v.yaw), hl = v.ty.len / 2, y = v.g.position.y + 0.12;
    for (var sd = -1; sd < 2; sd += 2) for (var i = 0; i < 2; i++) {
      var f = hl * rnd(0.42, 0.72), w = v.ty.wid * 0.5 * (1 - (f / hl - 0.4) * 1.1) + 0.08, o = rnd(1.2, 3.4) * k, d = v.v * rnd(0.45, 0.8);
      emit(F.alpha, { x: v.pos.x + s * f + c * sd * w, y: y, z: v.pos.z + c * f - s * sd * w, vx: s * d + c * sd * o, vy: rnd(0.7, 2.3) * k, vz: c * d - s * sd * o, max: rnd(0.3, 0.6), size0: rnd(0.05, 0.12), size1: rnd(0.16, 0.42), r: 0.88, g: 0.93, b: 0.96, a0: 0.75, a1: 0, grav: 9.8, drag: 0.8, tile: 0 });
    }
  };
  F.splash = function (x, y, z, k) {
    k = k || 1;
    for (var i = 0; i < 14 * R.q.particles * k; i++) emit(F.alpha, { x: x, y: y, z: z, vx: rnd(-1, 1) * k, vy: rnd(2, 5) * k, vz: rnd(-1, 1) * k, max: rnd(0.4, 0.8), size0: 0.08 * k, size1: 0.25 * k, r: 0.85, g: 0.92, b: 0.95, a0: 0.8, a1: 0, grav: 9.8, drag: 0.5 });
    emit(F.alpha, { x: x, y: y + 0.05, z: z, vx: 0, vy: 0, vz: 0, max: 0.9, size0: 0.3 * k, size1: 1.6 * k, r: 0.9, g: 0.95, b: 0.97, a0: 0.5, a1: 0, rot: 0 });
  };
  F.glassBurst = function (x, y, z, nx, nz) {
    if (RP.Scars) RP.Scars.shards(x, y, z, nx * 1.6, 0.4, nz * 1.6, 12);
    for (var i = 0; i < 9 * R.q.particles; i++) emit(F.add, { x: x, y: y, z: z, vx: nx * rnd(0.5, 3) + rnd(-1, 1), vy: rnd(-0.5, 2.5), vz: nz * rnd(0.5, 3) + rnd(-1, 1), max: rnd(0.5, 1.1), size0: rnd(0.012, 0.024), size1: 0.008, r: 1.2, g: 1.4, b: 1.5, a0: 0.9, a1: 0.4, grav: 9.8, spin: rnd(-12, 12), floor: RP.W.terrainH(x, z), tile: 3 });
  };
  // the parts of a hit: a flash of two frames; a narrow jet of dust, fast off the wall and at once held up by the air; the puff that stays
  function flash(x, y, z, nx, ny, nz, s, r, g, b) { emit(F.add, { x: x + nx * 0.04, y: y + ny * 0.04, z: z + nz * 0.04, vx: 0, vy: 0, vz: 0, max: 0.045, size0: s * rnd(0.8, 1.3), size1: s * 0.7, r: r, g: g, b: b, a0: 1, a1: 0.2, tile: 1 }); }
  function jet(x, y, z, nx, ny, nz, colHex, n, size, speed, a0) {
    var c = RP.col(colHex); n = Math.max(1, Math.round(n * R.q.particles));
    for (var i = 0; i < n; i++) { var v = speed * (0.35 + 1.25 * (i + Math.random()) / n), w = speed * 0.16; emit(F.alpha, { x: x + nx * 0.03, y: y + ny * 0.03, z: z + nz * 0.03, vx: nx * v + rnd(-w, w), vy: ny * v + rnd(-w, w) + 0.2, vz: nz * v + rnd(-w, w), max: rnd(0.45, 0.95), size0: size * 0.4, size1: size * rnd(2.6, 3.8), grow: 0.16, r: c.r, g: c.g, b: c.b, a0: a0, a1: 0, drag: 6.5, grav: 0.25, tile: 2, spin: rnd(-1.4, 1.4) }); }
  }
  function hang(x, y, z, nx, ny, nz, colHex, size, a0) { if (R.q.particles < 0.4) return; var c = RP.col(colHex); emit(F.alpha, { x: x + nx * 0.16, y: y + ny * 0.16, z: z + nz * 0.16, vx: nx * 0.5 + WIND.x * 0.25, vy: ny * 0.4 + 0.12, vz: nz * 0.5 + WIND.z * 0.25, max: rnd(1.5, 2.4), size0: size * 0.5, size1: size * 2.1, grow: 0.45, r: c.r, g: c.g, b: c.b, a0: a0, a1: 0, fadeIn: 0.06, drag: 1.3, grav: -0.03, tile: 2, spin: rnd(-0.4, 0.4) }); }
  // the surface reaction to a bullet: by material
  var _at = new T.Vector3(), SUNRAY = { noWater: true, res: {} };   // (its own result: the bullet's is still being read, and lost what it had hit)
  F.impact = function (h, dx, dy, dz, opts) {
    var x = h.x, y = h.y, z = h.z, nx = h.nx || 0, ny = h.ny == null ? 1 : h.ny, nz = h.nz || 0, mat = h.mat || 'stone';
    var heavy = opts && opts.heavy ? 1.6 : 1, dn = dx * nx + dy * ny + dz * nz;
    if (RP.Scars && mat !== 'flesh' && !(opts && opts.noDecal)) { mat = RP.Scars.hit(h, dx, dy, dz, heavy > 1); if (mat === 'air') return; var on = RP.Scars.last; if (on) { x = on.x; y = on.y; z = on.z; } }
    // what flies off goes the way a ball would bounce, not straight back
    nx = nx * 0.75 + (dx - 2 * dn * nx) * 0.45; ny = ny * 0.75 + (dy - 2 * dn * ny) * 0.45; nz = nz * 0.75 + (dz - 2 * dn * nz) * 0.45;
    // far off, fewer bits: nobody sees them. Close by a hit has its layers: a flash, what is knocked off, a jet of dust along the way it glances, and
    // for stone, earth and wood a thin puff that stays a while (after WWII: Frontline, whose hits read better than ours did)
    var cd = R.camera.position.distanceToSquared(_at.set(x, y, z)), k = heavy * (cd > 2500 ? 0.35 : cd > 500 ? 0.65 : 1), q = R.q.particles, i, a, s;
    switch (mat) {
      case 'metal': case 'car':
        flash(x, y, z, nx, ny, nz, 0.3 * heavy, 7, 4.8, 2.2); F.sparks(x, y, z, nx, ny, nz, 15 * k);
        emit(F.add, { x: x + nx * 0.012, y: y + ny * 0.012, z: z + nz * 0.012, vx: 0, vy: 0, vz: 0, max: 0.4, size0: 0.06, size1: 0.035, r: 3.2, g: 1.1, b: 0.25, a0: 1, a1: 0 });   // the struck spot glows a moment
        jet(x, y, z, nx, ny, nz, '#6f6d6b', 2 * k, 0.12, 1.6, 0.35); break;
      case 'glass': flash(x, y, z, nx, ny, nz, 0.12, 2.4, 2.9, 3.4); F.glassBurst(x, y, z, -dx, -dz); break;
      case 'wood': jet(x, y, z, nx, ny, nz, '#a98b66', 3 * k, 0.12, 2.4, 0.5); hang(x, y, z, nx, ny, nz, '#a98b66', 0.26, 0.2);
        for (i = 0; i < 8 * k * q; i++) { a = rnd(0.7, 1.15); emit(F.alpha, { x: x, y: y, z: z, vx: nx * rnd(1, 4.5) + rnd(-1.3, 1.3), vy: ny * rnd(1, 4) + rnd(0.3, 2.6), vz: nz * rnd(1, 4.5) + rnd(-1.3, 1.3), max: rnd(0.6, 1.1), size0: rnd(0.02, 0.034), size1: 0.02, r: 0.66 * a, g: 0.49 * a, b: 0.31 * a, a0: 1, a1: 1, grav: 9.8, drag: 0.5, spin: rnd(-14, 14), stretch: rnd(2.5, 5), floor: RP.W.terrainH(x, z), tile: 3 }); }   // splinters, long and thin
        break;
      case 'water': s = 0.6 * heavy; F.splash(x, y, z, s);   // a thin column up the middle, and a crown of drops round it
        for (i = 0; i < 4 * k * q; i++) emit(F.alpha, { x: x, y: y, z: z, vx: rnd(-0.2, 0.2), vy: rnd(4, 7) * s, vz: rnd(-0.2, 0.2), max: rnd(0.45, 0.75), size0: 0.05, size1: 0.12, r: 0.88, g: 0.94, b: 0.97, a0: 0.8, a1: 0, grav: 9.8, drag: 0.4, stretch: 2.6, align: true });
        break;
      case 'dirt': case 'sand': case 'grass':
        s = mat === 'sand' ? '#d9c8a0' : '#a58f6c'; jet(x, y, z, nx * 0.4, 1, nz * 0.4, s, 5 * k, 0.17, 3.2, 0.7); hang(x, y, z, 0, 1, 0, s, 0.34, 0.24);
        F.chunks(x, y, z, nx * 0.5, 1, nz * 0.5, mat === 'sand' ? '#b7a47c' : '#75624a', 8 * k); break;
      case 'cloth': F.dust(x, y, z, nx, ny, nz, '#e8e2d6', 4, 0.12, 1); break;
      case 'flesh':
        if (RP.settings.blood) F.dust(x, y, z, -dx, 0.3, -dz, '#7a1010', 5, 0.1, 1.5);
        else F.dust(x, y, z, -dx, 0.3, -dz, '#8b8478', 4, 0.12, 1.2);
        return;
      default: s = mat === 'plaster' ? '#ddd5c6' : '#aca596';
        flash(x, y, z, nx, ny, nz, 0.17 * heavy, 6, 4.2, 2.2); if (mat !== 'plaster') F.sparks(x, y, z, nx, ny, nz, 5 * k);
        jet(x, y, z, nx, ny, nz, s, 5 * k, 0.13, 4.2, 0.75); hang(x, y, z, nx, ny, nz, s, 0.36 * heavy, 0.3);
        F.chunks(x, y, z, nx, ny, nz, mat === 'plaster' ? '#e4ddd0' : '#7f786c', 6 * k);
    }
    if (!(opts && opts.quiet)) RP.Audio.impact(mat, _at.set(x, y, z));
  };
  F.decal = function (x, y, z, nx, ny, nz, size, kind) { return RP.Scars ? RP.Scars.add(kind || 'stone', x, y, z, nx, ny, nz, size) : null; };
  F.tracer = function (a, b, hot) {
    var t = null;
    for (var i = 0; i < F.tracers.length; i++) if (F.tracers[i].t >= 1) { t = F.tracers[i]; break; }
    if (!t) t = F.tracers[0];
    var L = a.distanceTo(b); if (L < 1) return;
    (t.a || (t.a = new T.Vector3())).copy(a); (t.b || (t.b = new T.Vector3())).copy(b); t.L = L; t.t = 0; t.speed = 320 / L;   // m/s: slow enough to see the streak leave
    t.m.visible = true; t.m.position.copy(a); t.m.lookAt(b);
  };
  // a shot's flash: a ragged star that lasts two frames, a jet along the barrel, sparks thrown forward, grey smoke that drifts off, and a
  // 50 ms light on whatever is near. kind: 'small' pistols, 'long' rifles (a longer jet), 'big' shotguns and heavy rounds, 'quiet' smoke only
  F.muzzle = function (pos, dir, kind) {
    var big = kind === true || kind === 'big', quiet = kind === 'quiet', long = kind === 'long', s = (big ? 0.5 : long ? 0.3 : 0.26) * rnd(0.8, 1.25), q = R.q.particles, x = pos.x, y = pos.y, z = pos.z;
    if (pos.distanceToSquared(R.camera.position) < 1.44) s *= 0.42;   // seen from behind the sights, a flash that size would fill the view
    if (!quiet) {
      emit(F.add, { x: x + dir.x * 0.06, y: y + dir.y * 0.06, z: z + dir.z * 0.06, vx: dir.x * 2, vy: dir.y * 2, vz: dir.z * 2, max: 0.042, size0: s, size1: s * 1.3, r: 7.5, g: 4.6, b: 1.8, a0: 1, a1: 0.2, tile: 1 });
      emit(F.add, { x: x + dir.x * 0.2, y: y + dir.y * 0.2, z: z + dir.z * 0.2, vx: dir.x * 5, vy: dir.y * 5, vz: dir.z * 5, max: 0.04, size0: s * 0.42, size1: s * 0.3, r: 7, g: 3.6, b: 1.1, a0: 0.95, a1: 0, stretch: big || long ? 4.2 : 2.6, align: true });
      var w = thin(x, y, z, 0.022); for (var i = 0; i < (big ? 6 : 2) * q; i++) emit(F.add, { x: x, y: y, z: z, vx: dir.x * rnd(8, 16) + rnd(-2.5, 2.5), vy: dir.y * rnd(8, 16) + rnd(-2, 2.5), vz: dir.z * rnd(8, 16) + rnd(-2.5, 2.5), max: rnd(0.06, 0.16), size0: w, size1: w * 0.4, r: 9, g: 5, b: 1.6, a0: 1, a1: 0.2, drag: 3, stretch: Math.max(5, 0.11 / w), align: true });
      F.light(pos, big ? 5 : 3, 0.05);
    }
    emit(F.alpha, { x: x + dir.x * 0.2, y: y + dir.y * 0.2, z: z + dir.z * 0.2, vx: dir.x * (big ? 3 : 1.6) + rnd(-0.2, 0.2), vy: 0.35 + dir.y, vz: dir.z * (big ? 3 : 1.6) + rnd(-0.2, 0.2), max: rnd(0.6, 1.1), size0: 0.08, size1: big ? 0.9 : quiet ? 0.4 : 0.5, r: 0.72, g: 0.72, b: 0.72, a0: quiet ? 0.16 : 0.22, a1: 0, drag: 2.6, tile: 2, spin: rnd(-1, 1) });
  };
  F.wisp = function (p, k) { emit(F.alpha, { x: p.x, y: p.y, z: p.z, vx: WIND.x * 0.4 + rnd(-0.05, 0.05), vy: rnd(0.3, 0.5), vz: WIND.z * 0.4 + rnd(-0.05, 0.05), max: rnd(0.7, 1.2), size0: 0.018, size1: 0.17, r: 0.75, g: 0.75, b: 0.76, a0: 0.3 * k, a1: 0, tile: 2, spin: rnd(-1.5, 1.5), lit: 0.6 }); };
  // something burns here (called again and again while it does): flames that lick up and tear off, black smoke over them, embers, a light that flickers
  var fireN = 0;
  F.fire = function (x, y, z, k) {
    k = k || 1; fireN++; var gy = y - 1.2 * k, i, q = R.q.particles; if (q < 0.7 && fireN % 2) return;
    for (i = 0; i < 2; i++) emit(F.alpha, { x: x + rnd(-0.3, 0.3) * k, y: y + rnd(-0.25, 0.1) * k, z: z + rnd(-0.3, 0.3) * k, vx: WIND.x * 0.6 + rnd(-0.3, 0.3), vy: rnd(1.6, 3.1) * k, vz: WIND.z * 0.6 + rnd(-0.3, 0.3), max: rnd(0.45, 0.85), size0: rnd(0.35, 0.6) * k, size1: rnd(0.7, 1.2) * k, r: 0.1, g: 0.09, b: 0.085, a0: 0.9, a1: 0, hot: rnd(0.4, 0.75), drag: 0.8, grav: -0.8, tile: 2, spin: rnd(-1.6, 1.6), soft: gy, stretch: 1.25, lit: 0.3 });
    if (fireN % 3 === 0) emit(F.alpha, { x: x + rnd(-0.2, 0.2) * k, y: y + 0.9 * k, z: z + rnd(-0.2, 0.2) * k, vx: WIND.x * 2 + rnd(-0.2, 0.2), vy: rnd(1.7, 2.6), vz: WIND.z * 2 + rnd(-0.2, 0.2), max: rnd(2.6, 4.2), size0: 0.7 * k, size1: rnd(2.4, 3.6) * k, r: 0.075, g: 0.07, b: 0.068, a0: 0.62, hold: 0.25, drag: 0.35, grav: -0.1, fadeIn: 0.3, hot: 0.2, tile: 2, spin: rnd(-0.4, 0.4), soft: gy });
    if (fireN % 4 === 0) emit(F.add, { x: x, y: y + 0.4, z: z, vx: rnd(-0.8, 0.8), vy: rnd(2, 4.2), vz: rnd(-0.8, 0.8), max: rnd(0.7, 1.7), size0: 0.035, size1: 0.01, r: 6, g: 2.4, b: 0.5, a0: 1, a1: 0, grav: -0.6, drag: 0.6 });
    var f = F.flashLights[F.flashLights.length - 1]; if (F.flashLights.length > 1 && (f.t >= f.max || f.fire)) { f.fire = true; f.l.position.set(x + rnd(-0.12, 0.12), y + 0.9 * k, z + rnd(-0.12, 0.12)); f.t = 0; f.max = 0.16; f.i0 = f.l.intensity = rnd(7, 11) * k; f.l.color.copy(RP.col('#ff8a3a')); }
  };
  // a tyre goes: the bang, dust off the road, rags of rubber, and it hisses itself flat
  F.tyre = function (x, y, z, nx, nz) {
    F.dust(x, y, z, nx, 0.2, nz, '#8f8a82', 9, 0.3, 3.4); F.chunks(x, y, z, nx, 0.4, nz, '#141414', 7); RP.Audio.impact('car', _at.set(x, y, z), 0.5); RP.Audio.impact('dirt', _at, 1.6);
    for (var i = 1; i < 8; i++) RP.after(i * 0.16, function () { emit(F.alpha, { x: x, y: y - 0.1, z: z, vx: nx * 2.4 + rnd(-0.3, 0.3), vy: rnd(0, 0.4), vz: nz * 2.4 + rnd(-0.3, 0.3), max: 0.4, size0: 0.07, size1: 0.42, r: 0.75, g: 0.74, b: 0.72, a0: 0.3, a1: 0, drag: 3, tile: 2 }); });
  };
  function tyres() {     // (whoever or whatever burst it: seen here, so shots, spikes and kerbs all count)
    var V = RP.Vehicles && RP.Vehicles.list; if (!V) return; for (var i = 0; i < V.length; i++) {
      var v = V[i], a = v.tyres, m = 0, j; if (!a) continue; for (j = 0; j < 4; j++) if (a[j]) m |= 1 << j; var was = v._tyres == null ? 15 : v._tyres; v._tyres = m; if (was === m || v.burnt || v.dead) continue;
      for (j = 0; j < 4; j++) if (was >> j & 1 && !(m >> j & 1)) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw), sd = j & 1 ? -1 : 1, lx = v.ty.two ? 0 : sd * v.ty.wid * 0.5, lz = (j < 2 ? 0.5 : -0.5) * v.ty.wb; F.tyre(v.pos.x + lx * c + lz * s, v.pos.y + 0.3, v.pos.z - lx * s + lz * c, sd * c, -sd * s); }
    }
  }
  // the stun gun: a blue snap at the front, and along the two wires to where the darts are
  F.zap = function (a, b) {
    F.light(a, 2.2, 0.09, '#9fc4ff'); for (var i = 0; i < 7; i++) emit(F.add, { x: a.x, y: a.y, z: a.z, vx: rnd(-3, 3), vy: rnd(-2, 3), vz: rnd(-3, 3), max: rnd(0.05, 0.12), size0: 0.03, size1: 0.008, r: 2.2, g: 3.6, b: 7, a0: 1, a1: 0, stretch: 4, align: true });
    if (b) for (i = 0; i < 9; i++) { var u = i / 8; emit(F.add, { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - Math.sin(u * 3.14) * 0.05, z: a.z + (b.z - a.z) * u, vx: 0, vy: 0, vz: 0, max: rnd(0.06, 0.2), size0: rnd(0.02, 0.05), size1: 0.01, r: 2, g: 3.4, b: 7, a0: 0.9, a1: 0, tile: 1 }); }
  };
  F.zapSound = function (p) { RP.Audio.dry(p); for (var i = 0; i < 6; i++) RP.after(0.02 + i * 0.055, function () { RP.Audio.impact('metal', p, 0.12); }); };   // (until the Sound part has a real one)
  F.flashBurst = function (p) { emit(F.add, { x: p.x, y: p.y + 0.2, z: p.z, vx: 0, vy: 0, vz: 0, max: 0.12, size0: 2.5, size1: 6, r: 8, g: 8.6, b: 10, a0: 1, a1: 0 }); F.dust(p.x, p.y + 0.1, p.z, 0, 1, 0, '#d8dadc', 10, 0.3, 2.5); F.sparks(p.x, p.y + 0.1, p.z, 0, 1, 0, 14); };
  F.light = function (pos, intensity, dur, colHex) {
    var best = F.flashLights[0];
    for (var i = 0; i < F.flashLights.length; i++) if (F.flashLights[i].t >= F.flashLights[i].max) { best = F.flashLights[i]; break; }
    if (!best) return;
    best.l.position.copy(pos); best.t = 0; best.fire = false; best.max = dur; best.i0 = intensity; best.l.intensity = intensity;
    best.l.color.copy(colHex ? RP.col(colHex) : RP.col('#ffc27a'));
  };
  // empty cases: a fixed number, used over and over. kind 0 short brass, 1 long brass, 2 a red hull; side: the way they are thrown (unit, level)
  var CASE = [{ s: [1, 1, 1], c: '#d2a548' }, { s: [1.7, 1.05, 1.05], c: '#c99a3c' }, { s: [2.7, 2, 2], c: '#a8281c' }], shellI = 0, nCase = 60;
  F.shell = function (pos, side, kind, hard) {
    var s = F.shells[shellI]; if (!s) s = F.shells[shellI] = { p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), n: shellI }; shellI = (shellI + 1) % nCase; var h = rnd(1.5, 2.6) * (hard || 1);
    s.p.copy(pos); s.v.set(side.x * h + rnd(-0.4, 0.4), rnd(1.6, 2.8) * (hard || 1), side.z * h + rnd(-0.4, 0.4)); s.r.set(rnd(0, 3), rnd(0, 3), 0); s.w = rnd(10, 25); s.t = 0; s.k = kind || 0; s.floor = RP.W.ground(pos.x + side.x * 0.8, pos.z + side.z * 0.8, pos.y).y; s.bounced = 0; s.on = true;
    F.shellMesh.setColorAt(s.n, RP.col(CASE[s.k].c)); if (F.shellMesh.instanceColor) F.shellMesh.instanceColor.needsUpdate = true;
  };
  F.explosion = function (pos, radius) {
    var k = radius / 6;
    // the flash (a soft ball of light and a ragged star over it), then the fire
    var i; emit(F.add, { x: pos.x, y: pos.y + 0.5 * k, z: pos.z, vx: 0, vy: 0, vz: 0, max: 0.13, size0: radius * 0.8, size1: radius * 1.5, r: 5, g: 2.9, b: 1.1, a0: 1, a1: 0, tile: 0 });
    emit(F.add, { x: pos.x, y: pos.y + 0.4, z: pos.z, vx: 0, vy: 0, vz: 0, max: 0.09, size0: radius * 0.9, size1: radius * 1.4, r: 6, g: 4, b: 1.7, a0: 1, a1: 0, tile: 1 });
    for (i = 0; i < 40 * R.q.particles * k; i++) F.sparks(pos.x, pos.y + 0.5, pos.z, rnd(-1, 1), rnd(0.2, 1.4), rnd(-1, 1), 1);
    // the fireball: burning puffs thrown out hard and stopped by the air, cooling into black smoke that goes on rising;
    // a ring of dust along the ground, embers
    var gy = RP.W.ground(pos.x, pos.z, pos.y + 1).y, lit = sunny(pos.x, pos.y + 1.5, pos.z), an, sp, el, nf = Math.max(9, 22 * R.q.particles) * Math.min(1.5, k);
    for (i = 0; i < nf; i++) { an = Math.random() * 6.283; el = Math.asin(rnd(-0.05, 1)); sp = rnd(3, 11) * k; emit(F.alpha, { x: pos.x + rnd(-0.3, 0.3) * k, y: pos.y + rnd(0.1, 0.7) * k, z: pos.z + rnd(-0.3, 0.3) * k, vx: Math.cos(an) * Math.cos(el) * sp, vy: Math.sin(el) * sp + 1.2, vz: Math.sin(an) * Math.cos(el) * sp, max: rnd(0.9, 2.2), size0: 0.7 * k, size1: rnd(2, 3.3) * k, grow: 0.16,
      r: 0.17, g: 0.155, b: 0.145, a0: 0.96, hold: 0.35, drag: 4.6, grav: -1.6, hot: rnd(0.34, 0.78), tile: 2, spin: rnd(-1.4, 1.4), soft: gy, lit: lit }); }
    for (i = 0; i < 18 * R.q.particles * k; i++) emit(F.alpha, { x: pos.x + rnd(-0.9, 0.9) * k, y: pos.y + rnd(0.2, 1.6) * k, z: pos.z + rnd(-0.9, 0.9) * k, vx: rnd(-1.4, 1.4) * k + WIND.x, vy: rnd(1.6, 4.4) * k, vz: rnd(-1.4, 1.4) * k + WIND.z, max: rnd(3, 6.5), size0: rnd(0.8, 1.4) * k, size1: rnd(3.2, 5.4) * k, grow: 1.5,
      r: 0.23, g: 0.215, b: 0.2, a0: 0.8, hold: 0.3, drag: 1.05, grav: -0.3, fadeIn: 0.18, hot: rnd(0.25, 0.5), tile: 2, spin: rnd(-0.5, 0.5), soft: gy, lit: lit });
    for (i = 0; i < 24 * R.q.particles * k; i++) { an = Math.random() * 6.283; sp = rnd(5, 13) * k; emit(F.alpha, { x: pos.x + Math.cos(an) * 0.5, y: gy + rnd(0.15, 0.4) * k, z: pos.z + Math.sin(an) * 0.5, vx: Math.cos(an) * sp, vy: rnd(0.1, 0.7), vz: Math.sin(an) * sp, max: rnd(1.1, 2.6), size0: rnd(0.5, 0.9) * k, size1: rnd(2, 3.4) * k,
      r: 0.56, g: 0.49, b: 0.4, a0: 0.55, a1: 0, drag: 3, fadeIn: 0.05, tile: 2, spin: rnd(-0.7, 0.7), soft: gy, lit: lit }); }
    for (i = 0; i < 18 * R.q.particles * k; i++) emit(F.add, { x: pos.x, y: pos.y + 0.5, z: pos.z, vx: rnd(-4, 4) * k, vy: rnd(2, 7) * k, vz: rnd(-4, 4) * k, max: rnd(0.9, 2.3), size0: 0.05, size1: 0.015, r: 6, g: 2.4, b: 0.5, a0: 1, a1: 0, grav: 2.2, drag: 0.9, floor: gy + 0.03 });
    F.chunks(pos.x, pos.y + 0.3, pos.z, 0, 1, 0, '#5e5850', 14 * k);
    F.light(pos, 40 * k, 0.35, '#ffb066');
    F.decal(pos.x, RP.W.ground(pos.x, pos.z, pos.y + 1).y + 0.02, pos.z, 0, 1, 0, radius * 1.15, 'scorch');
    emit(F.alpha, { x: pos.x, y: gy + 0.5, z: pos.z, vx: 0, vy: 0, vz: 0, max: 0.24, size0: radius * 0.4, size1: radius * 2.6, r: 0.8, g: 0.76, b: 0.7, a0: 0.26, a1: 0, tile: 0, soft: gy, lit: lit });     // the push of the air
    R.flash.set(0.2, 0.12, 0.045).multiplyScalar(Math.max(0, 1 - pos.distanceTo(R.camera.position) / 60));
    RP.Audio.explosion(pos, k);
  };
  var WIND = { x: 0.32, z: -0.14 };   // m/s: smoke drifts a little
  F.smokeCloud = function (pos, radius, dur) {
    var s = { p: pos.clone(), r: radius, t: 0, dur: dur || 18, acc: 0 }; F.smokes.push(s); return s;
  };
  F.inSmoke = function (p) { for (var i = 0; i < F.smokes.length; i++) { var s = F.smokes[i], k = Math.min(1, s.t / 1.5) * (s.t > s.dur - 3 ? (s.dur - s.t) / 3 : 1); if (k > 0.3 && p.distanceTo(s.p) < s.r * k) return true; } return false; };

  // ------------------------------------------------------------------ per frame
  var ZERO = new T.Matrix4().makeScale(0, 0, 0), _eu = new T.Euler(), _e = new T.Matrix4(), _q = new T.Quaternion(), _bq = new T.Quaternion(), _bp = new T.Vector3(), _bsv = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
  var _ly = { head: new T.Vector3(), feet: new T.Vector3(), pelvis: new T.Vector3() };
  F.update = function (dt) {
    tyres(); relight(); stepPool(F.add, dt); stepPool(F.alpha, dt);
    for (var i = 0; i < F.tracers.length; i++) {
      var t = F.tracers[i]; if (t.t >= 1) continue;
      t.t += dt * t.speed;
      if (t.t >= 1) { t.m.visible = false; continue; }
      var head = Math.min(1, t.t + Math.min(0.9, 9 / t.L)), tail = t.t;   // a streak about 9 m long
      t.m.position.copy(t.a).lerp(t.b, tail); t.m.scale.set(1, 1, t.L * (head - tail));
    }
    for (i = 0; i < F.flashLights.length; i++) { var f = F.flashLights[i]; if (f.t < f.max) { f.t += dt; f.l.intensity = f.i0 * Math.max(0, 1 - f.t / f.max); } else f.l.intensity = 0; }
    // empty cases: they fly, ring once or twice, roll and lie there for a while
    var live = 0, top = 0;
    for (i = 0; i < F.shells.length; i++) {
      var s = F.shells[i]; if (!s.on) continue; s.t += dt; top = i + 1;
      if (s.t > 45) { s.on = false; F.shellMesh.setMatrixAt(i, ZERO); live = 1; continue; } if (s.bounced > 3) continue; live = 1;
      s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w * dt; s.r.y += s.w * 0.6 * dt; var rad = 0.0055 * CASE[s.k].s[1];
      if (s.p.y < s.floor + rad) { s.p.y = s.floor + rad; s.v.y *= -0.35; s.v.x *= 0.5; s.v.z *= 0.5; s.w *= 0.5; s.bounced++; if (s.bounced === 1 && s.k < 2) RP.Audio.mech('brass', s.p); if (s.bounced > 3) { s.r.x = 0; s.r.z = 0; } }
      _q.setFromEuler(s.r); _e.compose(s.p, _q, _bsv.set(CASE[s.k].s[0], CASE[s.k].s[1], CASE[s.k].s[2])); F.shellMesh.setMatrixAt(i, _e);
    }
    F.shellMesh.count = top; if (live) F.shellMesh.instanceMatrix.needsUpdate = true;
    if (F.white > 0) { F.white = Math.max(0, F.white - dt * 0.42); var wk = Math.min(1, F.white * 2.2); R.flash.setRGB ? R.flash.setRGB(wk * 1.6, wk * 1.65, wk * 1.7) : R.flash.set(wk * 1.6, wk * 1.65, wk * 1.7); }   // (dazzled)
    // smoke clouds: keep emitting big slow puffs
    for (i = F.smokes.length - 1; i >= 0; i--) {
      var c = F.smokes[i]; c.t += dt; if (c.t > c.dur) { F.smokes.splice(i, 1); continue; }
      c.acc += dt;
      while (c.acc > 0.08 && c.t < c.dur - 3) {
        c.acc -= 0.08;
        // a dome of it, thickest in the middle, that grows out of the canister and leans with the wind
        var a = Math.random() * 6.28, gr = Math.min(1, 0.15 + c.t / 2.2), rr = Math.sqrt(Math.random()) * c.r * gr * 0.82, up = Math.sqrt(1 - rr / c.r * 0.9);
        if (c.lit == null || c.t - c.lt > 1) { c.lt = c.t; c.lit = sunny(c.p.x, c.p.y + 1.6, c.p.z); }
        emit(F.alpha, { x: c.p.x + Math.cos(a) * rr, y: c.p.y + (0.35 + Math.random() * 1.7 * up) * gr, z: c.p.z + Math.sin(a) * rr, vx: WIND.x + rnd(-0.2, 0.2), vy: rnd(0.08, 0.3), vz: WIND.z + rnd(-0.2, 0.2), max: rnd(3.2, 5.2), size0: 1.3 * gr + 0.3, size1: rnd(3, 4.4), r: 0.8, g: 0.81, b: 0.83, a0: 0.92, hold: 0.55, fadeIn: 0.6, drag: 0.15, tile: 2, spin: rnd(-0.16, 0.16), soft: c.p.y, lit: c.lit });
      }
    }
    // contact shadows under people (near the camera) and vehicles
    if (F.blobs) {
      var nb = 0, cp = R.camera.position, E = RP.G.ents || [], VL = (RP.Vehicles && RP.Vehicles.list) || [], lim = R.q.shadow ? 45 : 70;
      for (i = 0; i < E.length && nb < 60; i++) {
        var en = E[i]; if (!en.actor || !en.actor.root.visible || en.ghost || en.vehicle) continue;
        var ep = en.rpos || en.pos, ex = ep.x - cp.x, ez = ep.z - cp.z; if (ex * ex + ez * ez > lim * lim) continue;
        var rg = en.actor.rag, dd = !rg && en.actor.dead && en.actor.dead.t > 0.5 ? en.actor.lying(_ly) : null;
        if (rg || dd) {
          // a fallen body: a long shade under where it lies, turned along it
          var rj = rg ? rg.r : { ftL: dd.feet, ftR: dd.feet, head: dd.head, pelvis: dd.pelvis, chest: dd.pelvis }, fx = (rj.ftL.x + rj.ftR.x) * 0.5, fz = (rj.ftL.z + rj.ftR.z) * 0.5, lx = rj.head.x - fx, lz = rj.head.z - fz, bl = Math.hypot(lx, lz);
          var mx = (rj.head.x + fx) * 0.5 * 0.5 + rj.pelvis.x * 0.5, mz = (rj.head.z + fz) * 0.5 * 0.5 + rj.pelvis.z * 0.5, low = Math.min(rj.pelvis.y, rj.chest.y);
          var gy = RP.W.ground(mx, mz, low + 0.3).y, lift = M.clamp((low - gy - 0.15) * 0.8, 0, 0.6);
          _bq.setFromAxisAngle(_up, Math.atan2(lx, lz)); _bp.set(mx, gy + 0.03, mz); _bsv.set(0.85 - lift * 0.4, 1, Math.max(0.85, bl + 0.55) * (1 - lift * 0.4));
          _e.compose(_bp, _bq, _bsv); F.blobs.setMatrixAt(nb++, _e);
          continue;
        }
        var by = ep.y, bsz = 0.95;
        if (en.state === 'air' || en.state === 'vault' || en.state === 'climb') { by = RP.W.ground(en.pos.x, en.pos.z, en.pos.y + 0.3).y; bsz = Math.max(0.5, 0.95 - (en.pos.y - by) * 0.25); }
        else if (en.state === 'swim') continue;
        _bq.set(0, 0, 0, 1); _bp.set(ep.x, by + 0.03, ep.z); _bsv.set(bsz, 1, bsz);
        _e.compose(_bp, _bq, _bsv); F.blobs.setMatrixAt(nb++, _e);
      }
      F.blobs.count = nb; F.blobs.instanceMatrix.needsUpdate = true;
      // under cars: the ones that move, and the parked ones close by
      var nu = 0, PK = RP.Cars.parked(), dx, dz;
      for (i = 0; i < VL.length && nu < 40; i++) {
        var vh = VL[i]; if (!vh.g || !vh.g.visible || vh.ty.water || vh.air) continue;
        dx = vh.pos.x - cp.x; dz = vh.pos.z - cp.z; if (dx * dx + dz * dz > 10000) continue;
        _eu.set(vh.lie ? vh.lie[0] : vh.pitch || 0, vh.yaw || 0, vh.lie ? vh.lie[1] : vh.roll || 0, 'YXZ'); _bp.set(vh.g.position.x, vh.g.position.y + 0.02, vh.g.position.z);
        _e.compose(_bp, _bq.setFromEuler(_eu), _bsv.set(vh.ty.wid * 1.25, 1, vh.ty.len * 1.12)); F.under.setMatrixAt(nu++, _e);
      }
      for (i = 0; i < PK.length && nu < 40; i++) {
        var pk = PK[i]; if (!PARKED[pk.type]) continue; dx = pk.x - cp.x; dz = pk.z - cp.z; if (dx * dx + dz * dz > 3600) continue;
        var sz = RP.Cars.SPEC[pk.type], hw = pk.type === 'coach' ? 1.2 : pk.type === 'van' ? 0.72 : sz.W / 2, hl = pk.type === 'coach' ? 4.6 : pk.type === 'van' ? 1.6 : sz.L / 2;
        _eu.set(pk.pitch, pk.yaw, pk.roll, 'YXZ'); var off = pk.type === 'van' ? 0.6 : 0; _e.compose(_bp.set(pk.x - Math.sin(pk.yaw) * off, pk.y + 0.02, pk.z - Math.cos(pk.yaw) * off), _bq.setFromEuler(_eu), _bsv.set(hw * 2.5, 1, hl * 2.24)); F.under.setMatrixAt(nu++, _e);
      }
      F.under.count = nu; F.under.instanceMatrix.needsUpdate = true;
    }
    // lamp lights at dusk: the nearest lamps to the camera
    if (F.lampLights.length && RP.map && RP.map.lamps && RP.G.night) {
      var cam = R.camera.position, L = RP.map.lamps, best = [];
      for (i = 0; i < L.length; i++) { var d = L[i].distanceToSquared(cam); if (d < 3600) best.push([d, L[i]]); }
      best.sort(function (a, b) { return a[0] - b[0]; });
      for (i = 0; i < F.lampLights.length; i++) {
        var ll = F.lampLights[i];
        if (best[i]) { ll.position.copy(best[i][1]); ll.position.y -= 0.3; ll.intensity = 1.6; } else ll.intensity = 0;
      }
    } else F.lampLights.forEach(function (l) { l.intensity = 0; });
  };
})();
