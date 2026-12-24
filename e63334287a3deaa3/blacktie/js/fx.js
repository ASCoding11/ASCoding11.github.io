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

  // One sheet of eight particle shapes (2 x 4 tiles): 0 a soft round blob (glow, dust), 1 a muzzle flash (a hot core
  // with ragged spikes), 2 a billowing puff (smoke, plaster dust), 3 a hard-edged chip (splinters, stone, glass),
  // 4 and 5 tongues of flame (the top is the tip), 6 water thrown up (streaks and drops out of a thick foot, torn at the
  // top), 7 a handful of drops.
  // Alpha is the shape; red and green are which way the surface faces there (for the light), blue how open it lies
  function atlas() {
    var N = 256, c = document.createElement('canvas'); c.width = N * 2; c.height = N * 4;
    var x = c.getContext('2d', { willReadFrequently: true }), rr = M.rng(77), g, i, j;
    function at(t) { return [(t % 2) * N + N / 2, (3 - Math.floor(t / 2)) * N + N / 2]; }   // tile centre (canvas y runs down, v runs up)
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
    function drop(t, px, py, len, wid, turn, al) { var o = at(t); x.save(); x.translate(o[0] + px * N / 2, o[1] - py * N / 2); x.rotate(turn); x.fillStyle = 'rgba(255,255,255,' + al.toFixed(3) + ')'; x.beginPath(); x.ellipse(0, 0, wid * N / 2, len * N / 2, 0, 0, 6.283); x.fill(); x.restore(); }
    o = at(6); x.save(); x.translate(o[0], o[1] + N * 0.46); x.scale(1, 0.62); g = x.createRadialGradient(0, 0, 0, 0, 0, N * 0.34); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.55, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-N * 0.36, -N * 0.5, N * 0.72, N * 0.5); x.restore();
    for (i = 0; i < 900; i++) {   // (bs: where it leaves the water; th: which way it flies, off the vertical; far: how high the water got on that side; the first of them the mist between)
      var bs = (rr() + rr() - 1) * 0.44, th = bs * 0.85 + (rr() + rr() - 1) * 0.3, far = (0.42 + 0.72 * M.noise2(th * 7 + 40, 7.3)) * Math.cos(th), dd = Math.pow(rr(), 0.8) * far, up = dd / Math.max(0.1, far), fog = i < 170;
      drop(6, bs + Math.sin(th) * dd * 1.4, -0.94 + Math.cos(th) * dd * 1.86, fog ? 0.1 + 0.16 * rr() * (1 - up) : 0.018 + 0.13 * rr() * (1.05 - up), fog ? 0.05 + 0.07 * rr() * (1 - up) : 0.007 + 0.024 * rr() * (1.1 - up), th, fog ? 0.09 * (1 - 0.6 * up) : (0.3 + 0.6 * rr()) * (1 - 0.35 * up));
    }
    for (i = 0; i < 46; i++) { var ra = rr() * 6.283, rd = Math.pow(rr(), 0.7) * 0.84, rs = 0.012 + 0.042 * rr() * rr() * (1.2 - rd); drop(7, Math.cos(ra) * rd, Math.sin(ra) * rd, rs * (1 + rr() * 0.7), rs, ra, 0.65 + 0.35 * rr()); }
    var W2 = N * 2, H2 = N * 4, src = x.getImageData(0, 0, W2, H2).data, D = new Uint8Array(W2 * H2 * 4);
    for (j = 0; j < H2; j++) for (i = 0; i < W2; i++) {   // (the canvas's rows run the other way)
      var p = (j * W2 + i) * 4, q = ((H2 - 1 - j) * W2 + i) * 4; D[p] = D[p + 1] = 128; D[p + 2] = 255; D[p + 3] = src[q + 3];
      if (i > N && j > N && j < N * 2 && (i - N * 1.5) * 0.5 + (j - N * 1.5) > N * 0.02) D[p + 2] = 178;   // a chip's darker facet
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
    // the flames: a few licks each, round at the foot, drawn out to a point, swaying more the higher they get; torn by noise
    [[[-0.05, 0.03, 0.94, 0.42, 0.24, 0.4], [-0.42, 0.05, 0.56, 0.24, -0.2, 2.1], [0.4, 0.04, 0.66, 0.26, 0.22, 4.4]],
      [[0.14, 0.03, 0.9, 0.38, -0.3, 1.3], [-0.3, 0.03, 0.74, 0.32, 0.26, 3.2], [0.5, 0.08, 0.42, 0.2, 0.16, 5.6]]].forEach(function (licks, col) {
      for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
        var u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N, no = 1;
        for (var k = 0; k < 3; k++) {
          var q = licks[k], t = (v - q[1]) / q[2]; if (t <= 0 || t >= 1) continue;
          var wd = q[3] * (t < 0.24 ? Math.sqrt(1 - Math.pow(1 - t / 0.24, 2)) : Math.pow(1 - (t - 0.24) / 0.76, 0.85)), cx = q[0] + (Math.sin(q[5] + t * 4.2) - Math.sin(q[5])) * q[4] * t + (M.fbm(t * 4 + q[5] * 7, col * 9 + k * 3) - 0.5) * 0.5 * t, d = (u - cx) / Math.max(0.01, wd);
          no *= 1 - Math.max(0, 1 - d * d) * (1 - 0.4 * t);
        }
        var a = 1 - no; if (a > 0) a = M.clamp((a - (M.fbm(u * 4 + 3 + col * 7, v * 5 + 8) - 0.36) * (0.3 + 1.1 * v)) * 1.35, 0, 1) * M.clamp((1 - Math.abs(u)) * 8, 0, 1) * M.clamp((1 - v) * 8, 0, 1) * M.clamp(v * 14, 0, 1);
        D[((N * 2 + j) * W2 + col * N + i) * 4 + 3] = Math.round(a * a * (3 - 2 * a) * 255);
      }
    });
    var tx = new T.DataTexture(D, W2, H2, T.RGBAFormat); tx.minFilter = T.LinearMipmapLinearFilter; tx.magFilter = T.LinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true;
    return tx;
  }
  var ATLAS = null, _vm = null, PIX = { value: 0.001 };   // (PIX: how wide a dot of the picture is, 1 m off)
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
    return (_sl.v = RP.W.ray(x + D.x * 0.25, y + D.y * 0.25 + 0.1, z + D.z * 0.25, D.x, D.y, D.z, 160, { noWater: true }) ? 0.06 : 1);
  }
  // Low draws straight to the screen, where light added up clips to flat white and, thinned before the picture's grading, turns blue at
  // its edges. So there how much light there is decides how much of the picture it covers and how white it is; its colour is graded
  // at full strength, and thinned after that. In: vec3 e (the light), float a (how thick); out: gl_FragColor (before the grading), a
  var SHINE = 'float m = max(e.r, max(e.g, e.b)), q = m * a; gl_FragColor = vec4(mix(pow(e / m, vec3(1.35)), vec3(1.0, 0.9, 0.74), clamp(q * 0.4, 0.0, 0.75)) * (0.95 + 1.3 * q), 1.0); a = 1.0 - exp(-2.4 * q);', THIN = '  gl_FragColor = vec4(gl_FragColor.rgb, 0.85) * a;';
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
      uniforms: { tMap: { value: ATLAS || (ATLAS = atlas()) }, uGrade: R.gradeU, uPix: PIX, uHazeRing: RP.Sky.fogU, uSunV: LIGHT.dir, uSun: LIGHT.sun, uSky: LIGHT.sky, uGnd: LIGHT.gnd },
      // (a flash adds its light to the picture; a flame also covers part of what is behind it, or it would be nothing but a glare
      // against a bright sky. On Low everything covers: see SHINE)
      transparent: true, depthWrite: false, blending: additive ? T.CustomBlending : T.NormalBlending, blendSrc: additive ? T.OneFactor : T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: [
        'attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iSt; attribute vec2 iFl; varying vec2 vUv; varying vec4 vCol; varying vec3 vAt; varying vec4 vTurn; varying float vHot; varying float vTile; uniform float uPix;',
        'void main(){ vUv = (uv * 0.94 + 0.03 + vec2(mod(iSt.z, 2.0), floor(iSt.z * 0.5))) * vec2(0.5, 0.25); vCol = iCol; vTile = iSt.z + (iSt.z < 0.5 && iPos.w > 1.0 ? 0.5 : 0.0);',   // (.5: a glow metres wide)
        '  vec4 mv = viewMatrix * vec4(iPos.xyz, 1.0);',
        '  float c = cos(iSt.x), s = sin(iSt.x); vec2 p = position.xy * vec2(1.0, iSt.y) * iPos.w;',
        additive ? '  float w = max(iPos.w, -mv.z * uPix * 2.2); if (w > iPos.w) { p = position.xy * max(vec2(w), vec2(1.0, iSt.y) * iPos.w); vCol.a *= max(0.4, iPos.w / w); }' : '',   // (a spark never falls between the pixels)
        '  mv.xy += vec2(c*p.x - s*p.y, s*p.x + c*p.y); vAt = mv.xyz * mat3(viewMatrix); vTurn = vec4(c, s, iSt.w, (vAt.y + cameraPosition.y - iFl.x) / max(0.02, min(0.7, iPos.w * 0.3))); vHot = iFl.y;',
        '  gl_Position = projectionMatrix * mv; }'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tMap; varying vec2 vUv; varying vec4 vCol; varying vec3 vAt; varying vec4 vTurn; varying float vHot; varying float vTile;', RP.Sky.HAZE_GLSL,
        'uniform vec3 uSunV, uSun, uSky, uGnd;',
        'void main(){ vec4 t = texture2D(tMap, vUv); float a = t.a * vCol.a * clamp(vTurn.w, 0.0, 1.0); if (a < 0.004) discard;',
        '  float f = hazeOver(vAt);', additive ? '  if (vTile > 0.3 && vTile < 0.7) a *= t.a * t.a;' : '',   // (all core and no rim, or it is a dome)
        (additive ? (R.q.post ? '  gl_FragColor = vec4(vCol.rgb * a * (1.0 - f), 0.0); if (vTile > 3.5) gl_FragColor *= vec4(mix(vec3(0.38, 0.19, 0.08), vec3(0.62, 0.46, 0.34), smoothstep(0.55, 1.0, a)), 1.0), gl_FragColor.a = a * 0.72;' : '  a *= 1.0 - f; if (vTile > 3.5) gl_FragColor = vec4(vCol.rgb * mix(vec3(0.34, 0.15, 0.04), vec3(0.42, 0.55, 0.8), smoothstep(0.55, 1.0, a)), 1.0); else { vec3 e = vCol.rgb * 0.36; ' + SHINE + ' }') : [
          // lit like a cloud: which way each part of the puff faces, the sky above it and the ground below; the sun wraps
          // round it, and shines through where it is thin when it stands between the camera and the sun
          '  vec2 q = t.rg * 2.0 - 1.0; q = vec2(vTurn.x*q.x - vTurn.y*q.y, vTurn.y*q.x + vTurn.x*q.y); vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));',
          '  float up = dot(n, viewMatrix[1].xyz), sn = dot(n, uSunV), thr = max(0.0, dot(normalize(vAt), uSunV * mat3(viewMatrix)));',
          '  vec3 L = mix(uGnd, uSky, 0.5 + 0.5 * up) + uSun * vTurn.z * (0.16 + 0.72 * max(0.0, sn * 0.62 + 0.38) + 0.5 * pow(thr, 9.0) * (1.0 - 0.75 * t.a));',
          // fire is smoke that is still burning: it cools from the outside in, yellow to orange to a dark ember red in the folds
          // (it dims faster than it reddens: a red that outlasts the orange looks like paint)
          '  float h = clamp(vHot * 1.5 - (t.b - 0.5) * 1.15, 0.0, 1.0) * step(0.001, vHot); vec3 glow = vec3(5.4, 2.7, 1.4) * vec3(h * h, h * h * h, h * h * h * h * h);',
          '  gl_FragColor = vec4(mix(vCol.rgb * L * t.b + glow, hazeAt(normalize(vAt)), f), a);'].join('\n')),
        '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', additive && !R.q.post ? THIN : '',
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

  // Rounds in flight: thin streaks turned to the camera, all in one draw. Their width is set on screen, not in metres (a
  // hair at any distance: one that goes by your ear is no bar of light across the view), and one very near you is faint
  var TRACERS = 24, TRV = 320, TRL = 7;   // how many at once; m/s, slow enough to see it leave; metres of streak
  function makeTracers() {
    var g = new T.InstancedBufferGeometry(), A = new Float32Array(TRACERS * 4), B = new Float32Array(TRACERS * 4);
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(B, 4)); g.instanceCount = 0;   // tail and how bright; head and whose (0 theirs, 1 yours)
    var m = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: { uPix: PIX, uGrade: R.gradeU }, transparent: true, depthWrite: false, side: T.DoubleSide,
      blending: R.q.post ? T.AdditiveBlending : T.CustomBlending, blendSrc: R.q.post ? T.SrcAlphaFactor : T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: [
        'attribute vec4 iA; attribute vec4 iB; uniform float uPix; varying vec3 vP; varying vec3 vC;',
        'void main(){ vec3 a = (viewMatrix * vec4(iA.xyz, 1.0)).xyz, b = (viewMatrix * vec4(iB.xyz, 1.0)).xyz; float n = -0.35; vP = vec3(position.xy, 0.0); vC = mix(vec3(3.4, 1.75, 0.62), vec3(3.4, 2.5, 1.3), iB.w);',
        '  if (a.z > n && b.z > n) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }',
        '  if (a.z > n) a = mix(b, a, (n - b.z) / (a.z - b.z)); else if (b.z > n) b = mix(a, b, (n - a.z) / (b.z - a.z));',
        '  vec3 p = mix(a, b, position.y); vec2 s = b.xy / -b.z - a.xy / -a.z; float l = length(s); s = l > 1e-5 ? s / l : vec2(0.0, 1.0);',
        '  float px = -p.z * uPix, w = clamp(0.011, 0.75 * px, 1.7 * px); p.xy += vec2(-s.y, s.x) * position.x * w;',
        '  vP.z = iA.w * smoothstep(0.6, 7.0, -p.z); gl_Position = projectionMatrix * vec4(p, 1.0); }'].join('\n'),
      fragmentShader: [
        'varying vec3 vP; varying vec3 vC;',
        'void main(){ float a = 1.0 - vP.x * vP.x; a *= vP.y * vP.y * smoothstep(1.0, 0.96, vP.y) * vP.z; if (a < 0.004) discard;',
        R.q.post ? '  gl_FragColor = vec4(vC, a);' : '  vec3 e = vC * 0.95; ' + SHINE,
        '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', R.q.post ? '}' : THIN + ' }'].join('\n')
    }));
    m.frustumCulled = false; m.renderOrder = 6; R.scene.add(m); F.streaks = { g: g, A: A, B: B, mesh: m }; F.tracers = [];
  }
  function stepTracers(dt) {
    var S = F.streaks, L = F.tracers, k = 0, i;
    for (i = 0; i < L.length; i++) {
      var t = L[i], u = t.at; t.at += dt * TRV; if (u >= t.L) continue;
      var h = Math.min(t.L, u + TRL), a = k * 4; L[k++] = t;
      S.A[a] = t.x + t.dx * u; S.A[a + 1] = t.y + t.dy * u; S.A[a + 2] = t.z + t.dz * u; S.A[a + 3] = t.k;
      S.B[a] = t.x + t.dx * h; S.B[a + 1] = t.y + t.dy * h; S.B[a + 2] = t.z + t.dz * h; S.B[a + 3] = t.own;
    }
    PIX.value = 2 * Math.tan(R.camera.fov * Math.PI / 360) / M.clamp(R.renderer.domElement.height, 420, 900);   // (a small picture needs a wider one: on a phone it was thinner than a dot)
    L.length = k; S.g.instanceCount = k; S.mesh.visible = k > 0; if (!k) return;
    S.g.attributes.iA.needsUpdate = S.g.attributes.iB.needsUpdate = true;
  }

  // The way a grenade will go, while the arm is held back (player.js, p.lob): a thin line from the hand to where it lies still,
  // and round that spot, on the ground, how far it reaches (a sticky charge: a small ring on what it will stick to). Gold;
  // broad and bright once a guard is within reach; pale and broken off where something close stops it. Drawn twice: as it is
  // seen, and faintly where a wall or a flight of steps hides it (from below, a ring on the steps can't be seen at all)
  var LOBN = 150;
  function makeLob() {
    var g = new T.InstancedBufferGeometry(), A = new Float32Array(LOBN * 4), B = new Float32Array(LOBN * 4);
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(B, 4)); g.instanceCount = 0;   // both ends: where, and how far along (metres; the ring: -1)
    var U = { uGrade: R.gradeU, uPix: { value: 0.001 }, uCol: { value: new T.Vector3() }, uW: { value: 1 }, uAt: { value: 0 }, uA: { value: 0 } };
    function mat(hid) { var o = {}; for (var k in U) o[k] = U[k]; o.uHid = { value: hid ? 1 : 0 }; return new T.ShaderMaterial({
      uniforms: o, transparent: true, depthWrite: false, side: T.DoubleSide, depthFunc: hid ? T.GreaterDepth : T.LessEqualDepth,
      vertexShader: [
        'attribute vec4 iA; attribute vec4 iB; uniform float uPix, uW; varying vec2 vP; varying float vZ;',
        'void main(){ vec3 a = (viewMatrix * vec4(iA.xyz, 1.0)).xyz, b = (viewMatrix * vec4(iB.xyz, 1.0)).xyz; float n = -0.35; vP = vec2(position.x, mix(iA.w, iB.w, position.y));',
        '  if (a.z > n && b.z > n) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }',
        '  if (a.z > n) a = mix(b, a, (n - b.z) / (a.z - b.z)); else if (b.z > n) b = mix(a, b, (n - a.z) / (b.z - a.z));',
        '  vec3 p = mix(a, b, position.y); vec2 s = b.xy / -b.z - a.xy / -a.z; float l = length(s); s = l > 1e-6 ? s / l : vec2(0.0, 1.0);',
        '  p.xy += vec2(-s.y, s.x) * position.x * max(-p.z * uPix * uW, 0.004); p.z += 0.004 * -p.z; vZ = -p.z; gl_Position = projectionMatrix * vec4(p, 1.0); }'].join('\n'),
      fragmentShader: [
        'uniform vec3 uCol; uniform float uAt, uA, uHid; varying vec2 vP; varying float vZ;',
        'void main(){ float x = abs(vP.x), core = smoothstep(0.66, 0.46, x), a = uA * mix(0.42 * smoothstep(1.0, 0.7, x), 1.0, core);',
        '  if (vP.y >= 0.0) a *= smoothstep(0.25, 1.3, vP.y) * (0.62 + 0.38 * smoothstep(0.18, 0.34, abs(fract((vP.y - uAt) * 0.8) - 0.5) + 0.02));',
        '  a *= mix(1.0, vP.y >= 0.0 ? 0.3 * smoothstep(1.5, 4.0, vP.y) : 0.34, uHid); if (a < 0.01) discard;',
        '  gl_FragColor = vec4(uCol * mix(0.05, 1.0, core), a);', '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '}'].join('\n')
    }); }
    var m = new T.Group(); [0, 1].forEach(function (hid) { var o = new T.Mesh(g, mat(hid)); o.frustumCulled = false; o.renderOrder = 8 - hid; m.add(o); });
    m.visible = false; R.scene.add(m); F.lob = { g: g, A: A, B: B, mesh: m, u: U, k: 0 };
  }
  function stepLob(dt) {
    var S = F.lob, p = RP.G.player, L = RP.G.running && p && p.alive && p.lob && p.lob.show ? p.lob : null, u = S.u;
    S.k = L ? Math.min(1, S.k + dt * 7) : 0; S.mesh.visible = !!L; if (!L) return;
    var way = L.way, P = way.P, n = way.n / 3, k = 0, run = 0, i, j, d, e = way.end, f = way.first, sticky = L.id === 'sticky', hot = false, me = L.id !== 'smoke' && P[1] - e.y < 4 && e.distanceTo(p.pos) < 4.2, A = S.A, B = S.B;
    function seg(ax, ay, az, wa, bx, by, bz, wb) { if (k >= LOBN) return; var q = k++ * 4; A[q] = ax; A[q + 1] = ay; A[q + 2] = az; A[q + 3] = wa; B[q] = bx; B[q + 1] = by; B[q + 2] = bz; B[q + 3] = wb; }
    for (i = 1; i < n; i++) { j = i * 3; d = Math.hypot(P[j] - P[j - 3], P[j + 1] - P[j - 2], P[j + 2] - P[j - 1]); if (d < 1e-4) continue; seg(P[j - 3], P[j - 2], P[j - 1], way.near ? -1 : run, P[j], P[j + 1], P[j + 2], way.near ? -1 : run + d); run += d; if (way.near && f && run > f.run) break; }
    if (way.near && f) {   // (a cross where it is stopped)
      var cx = Math.cos(RP.Cam.yaw) * 0.09, cz = -Math.sin(RP.Cam.yaw) * 0.09;
      seg(f.x - cx, f.y - 0.09, f.z - cz, -1, f.x + cx, f.y + 0.09, f.z + cz, -1); seg(f.x - cx, f.y + 0.09, f.z - cz, -1, f.x + cx, f.y - 0.09, f.z + cz, -1);
    } else {
      var r = sticky ? 0.22 : L.id === 'smoke' ? 4 : 3.5, N = sticky ? 20 : 40, px, py, pz, x, y, z;
      if (L.id !== 'smoke') RP.G.guards.forEach(function (o) { if (o.alive && Math.abs(o.pos.y - e.y) < 2 && Math.hypot(o.pos.x - e.x, o.pos.z - e.z) < 3.5) hot = true; });
      for (i = 0; i <= N; i++) {
        d = i / N * Math.PI * 2; x = e.x + Math.sin(d) * r; z = e.z + Math.cos(d) * r;
        if (sticky && f && f.up < 0.7) { y = e.y + Math.cos(d) * r; var hx = Math.cos(RP.Cam.yaw), hz = -Math.sin(RP.Cam.yaw); x = e.x + hx * Math.sin(d) * r - Math.sin(RP.Cam.yaw) * 0.04; z = e.z + hz * Math.sin(d) * r - Math.cos(RP.Cam.yaw) * 0.04; }
        else { y = RP.W.ground(x, z, e.y + 0.7, 0.3).y + 0.05; if (Math.abs(y - e.y) > 1.2) y = 1e9; }
        if (i && y < 1e8 && py < 1e8 && Math.abs(y - py) < 0.7) seg(px, py, pz, -1, x, y, z, -1);
        px = x; py = y; pz = z;
      }
    }
    // (it pulses when it would reach you too)
    var c = way.near ? [0.75, 0.78, 0.82] : hot || me ? [2.4, 0.5, 0.1] : [2, 1.2, 0.26];
    u.uCol.value.set(c[0], c[1], c[2]); u.uW.value = hot ? 4 : 3; u.uA.value = S.k * (way.near ? 0.65 : me ? 0.65 + 0.35 * Math.sin(RP.G.time * 14) : 1); L.me = me && !way.near; u.uAt.value = (RP.G.time * 1.6) % 1000;
    u.uPix.value = 2 * Math.tan(R.camera.fov * Math.PI / 360) / M.clamp(R.renderer.domElement.height, 420, 1000);
    S.g.instanceCount = k; S.g.attributes.iA.needsUpdate = S.g.attributes.iB.needsUpdate = true;
  }

  F.init = function () {
    var q = R.q;
    F.add = makePool(Math.round(700 * q.particles), true);
    F.alpha = makePool(Math.round(1200 * q.particles), false);
    // decals
    F.decals = []; F.decalMax = q.decals; F.decalI = 0;
    var dg = new T.PlaneGeometry(1, 1);
    F.decalMat = new T.MeshStandardMaterial({ map: RP.tex.hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 1 });
    F.decalGeo = dg;
    // tracers
    makeTracers(); makeLob(); var i;
    // shells
    var sg = new T.CylinderGeometry(0.005, 0.005, 0.022, 6); sg.rotateZ(Math.PI / 2);
    F.shellMesh = new T.InstancedMesh(sg, new T.MeshStandardMaterial({ metalness: 0.75, roughness: 0.32 }), 60);
    F.shellMesh.count = 0; F.shellMesh.frustumCulled = false; F.shellMesh.setColorAt(0, CASE[0]); R.scene.add(F.shellMesh); F.shells = [];
    // point lights: muzzle flashes and explosions (fixed counts per quality; lamps are lamplight.js's)
    F.flashLights = [];
    var nf = R.qname === 'low' ? 1 : 2;
    for (i = 0; i < nf; i++) { var l = new T.PointLight(0xffc27a, 0, 14, 2); R.scene.add(l); F.flashLights.push({ l: l, t: 0, max: 0.06, i0: 0 }); }
    F.smokes = [];

    // contact shadows: a soft dark patch under everyone's feet and under every car, the darkening where a body meets the
    // ground (their real shadows: render.js, on Low shades.js). It still shows when someone stands in a building's shade. Low has no contact shading, so
    // there it is darker out of the sun, and people near by have one under each shoe as well
    var bg = new T.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
    F.blobMat = new T.MeshBasicMaterial({ map: RP.tex.blob, color: 0x000000, transparent: true, opacity: R.q.shadow ? 0.3 : 0.36, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    if (!R.q.shadow) F.blobMat.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.a *= 1.0 + 0.6 * ( 1.0 - sunMap( cameraPosition + vFogDir, 1.0, uSunMap[ 3 ].x ) );'); };
    F.blobs = new T.InstancedMesh(bg, F.blobMat, 100); F.blobs.count = 0; F.blobs.frustumCulled = false; F.blobs.renderOrder = 1; R.scene.add(F.blobs);
    F.underMat = new T.MeshBasicMaterial({ map: underTex(), color: 0x000000, transparent: true, opacity: 0.72, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    F.under = new T.InstancedMesh(bg, F.underMat, 40); F.under.count = 0; F.under.frustumCulled = false; F.under.renderOrder = 1; R.scene.add(F.under);
  };

  // ------------------------------------------------------------------ building blocks
  function rnd(a, b) { return a + Math.random() * (b - a); }
  F.dust = function (x, y, z, nx, ny, nz, colHex, n, size, speed) {
    var c = RP.col(colHex || '#b9ab95'); n = Math.round((n || 6) * R.q.particles);
    for (var i = 0; i < n; i++) emit(F.alpha, { x: x, y: y, z: z, vx: nx * speed * rnd(0.3, 1) + rnd(-1, 1) * speed * 0.4, vy: ny * speed * rnd(0.3, 1) + rnd(0, 0.6), vz: nz * speed * rnd(0.3, 1) + rnd(-1, 1) * speed * 0.4,
      max: rnd(0.6, 1.4), size0: size * 0.5, size1: size * rnd(1.6, 2.8), r: c.r, g: c.g, b: c.b, a0: 0.6, a1: 0, drag: 3, grav: -0.15, tile: 2, spin: rnd(-0.8, 0.8) });
  };
  F.sparks = function (x, y, z, nx, ny, nz, n) {
    n = Math.ceil((n || 10) * 0.6 * R.q.particles);
    for (var i = 0; i < n; i++) {
      var sp = rnd(3, 9);
      emit(F.add, { x: x, y: y, z: z, vx: nx * sp + rnd(-3, 3), vy: ny * sp + rnd(-1, 4), vz: nz * sp + rnd(-3, 3), max: rnd(0.08, 0.28), size0: 0.013, size1: 0.004, r: 10, g: 6, b: 2.3, a0: rnd(0.45, 1), a1: 0.1, grav: 9.8, drag: 1, stretch: sp * rnd(0.6, 1.5), align: true });
    }
  };
  // a heavy round striking the road: a jet of dust as tall as a man, a ring along the ground, a few sparks
  F.strafe = function (x, y, z) {
    if (RP.W.ground(x, z, y + 1).y < RP.W.water - 0.2) return F.splash(x, RP.W.water, z, 1.3);
    for (var i = 0; i < 3 * R.q.particles; i++) emit(F.alpha, { x: x, y: y + 0.2, z: z, vx: rnd(-0.8, 0.8), vy: rnd(5, 11), vz: rnd(-0.8, 0.8), max: rnd(0.35, 0.6), size0: rnd(0.2, 0.3), size1: rnd(0.6, 1), r: 0.74, g: 0.68, b: 0.58, a0: 0.7, a1: 0, drag: 6, grow: 0.12, stretch: 2.6, align: true, tile: 2, soft: y });
    for (i = 0; i < 2 * R.q.particles; i++) emit(F.alpha, { x: x + rnd(-0.2, 0.2), y: y + rnd(0.3, 0.9), z: z + rnd(-0.2, 0.2), vx: rnd(-0.4, 0.4), vy: rnd(0.3, 1.2), vz: rnd(-0.4, 0.4), max: rnd(0.8, 1.5), size0: 0.5, size1: rnd(1.8, 2.8), r: 0.7, g: 0.65, b: 0.56, a0: 0.34, a1: 0, grow: 0.25, tile: 2, spin: rnd(-0.6, 0.6), soft: y });
    F.sparks(x, y + 0.05, z, 0, 0.7, 0, 4);
  };
  F.chunks = function (x, y, z, nx, ny, nz, colHex, n) {
    var c = RP.col(colHex); n = Math.round((n || 6) * R.q.particles);
    for (var i = 0; i < n; i++) emit(F.alpha, { x: x, y: y, z: z, vx: nx * rnd(1, 4) + rnd(-1.5, 1.5), vy: ny * rnd(1, 3) + rnd(0.5, 3), vz: nz * rnd(1, 4) + rnd(-1.5, 1.5),
      max: rnd(0.5, 1), size0: rnd(0.035, 0.075), size1: 0.03, r: c.r, g: c.g, b: c.b, a0: 1, a1: 1, grav: 9.8, drag: 0.5, spin: rnd(-10, 10), floor: RP.W.terrainH(x, z), tile: 3 });
  };
  // bodywork meeting something hard at k metres a second, going (vx, vz): a flash, sparks and bits of glass, chrome and paint (its colour)
  // thrown on ahead and left lying on the road, a cloud of dust. stone: against a wall, which gives way a little too
  var _cv = new T.Vector3();
  F.crash = function (x, y, z, vx, vz, k, paint, stone) {
    var q = R.q.particles, h = M.clamp((k - 2) / 11, 0.1, 1), g = RP.W.ground(x, z, y + 0.3, 0.3).y, i, c, s, p, lit = sunny(x, y + 0.6, z), d = RP.col(stone ? '#bdb09a' : '#a39d94');
    emit(F.add, { x: x, y: y, z: z, vx: vx * 0.5, vy: 0, vz: vz * 0.5, max: 0.075, size0: 0.45 + h * 0.8, size1: 0.8 + h * 1.5, r: 8, g: 5, b: 2.2, a0: 1, a1: 0.15, tile: 1 }); F.light(_cv.set(x, y + 0.2, z), 1 + h * 2.4, 0.09, '#ffc186');
    for (i = (10 + 46 * h) * q; i > 0; i--) { c = rnd(0.4, 1.35); emit(F.add, { x: x + rnd(-0.25, 0.25), y: y + rnd(-0.2, 0.25), z: z + rnd(-0.25, 0.25), vx: vx * c + rnd(-5, 5), vy: rnd(-0.5, 5.5), vz: vz * c + rnd(-5, 5), max: rnd(0.16, 0.62), size0: rnd(0.02, 0.034), size1: 0.006, r: 10, g: 5.6, b: 2, a0: 1, a1: 0.1, grav: 9.8, drag: 0.7, stretch: rnd(8, 17), align: true, floor: g }); }
    p = [RP.col('#c9d2d6'), RP.col('#17191b'), paint || RP.col('#9aa0a4'), RP.col(stone ? '#a89b86' : '#8f979b')];
    for (i = Math.round((9 + 26 * h) * q); i > 0; i--) { c = rnd(0.25, 1.1); s = rnd(0.04, 0.085 + 0.05 * h); emit(F.alpha, { x: x + rnd(-0.4, 0.4), y: y + rnd(-0.1, 0.4), z: z + rnd(-0.4, 0.4), vx: vx * c + rnd(-3, 3), vy: rnd(0.8, 5), vz: vz * c + rnd(-3, 3), max: rnd(1.3, 3.4), size0: s, size1: s, r: p[i % 4].r, g: p[i % 4].g, b: p[i % 4].b, a0: 1, a1: 0, hold: 0.8, grav: 9.8, drag: 0.4, spin: rnd(-12, 12), floor: g + 0.03, tile: 3 }); }
    for (i = Math.round(12 * h * q); i > 0; i--) { c = rnd(0.3, 1.1); emit(F.add, { x: x, y: y + 0.2, z: z, vx: vx * c + rnd(-3, 3), vy: rnd(0.5, 4), vz: vz * c + rnd(-3, 3), max: rnd(0.5, 1.1), size0: rnd(0.025, 0.05), size1: 0.015, r: 1.2, g: 1.4, b: 1.5, a0: 0.9, a1: 0, grav: 9.8, drag: 0.5, floor: g, tile: 3, spin: rnd(-9, 9) }); }
    for (i = Math.round((2 + 7 * h) * q); i > 0; i--) emit(F.alpha, { x: x + rnd(-0.4, 0.4), y: y + rnd(-0.3, 0.2), z: z + rnd(-0.4, 0.4), vx: vx * rnd(0.1, 0.5) + rnd(-1.6, 1.6), vy: rnd(0.3, 1.7), vz: vz * rnd(0.1, 0.5) + rnd(-1.6, 1.6), max: rnd(0.8, 1.8), size0: 0.45 + 0.4 * h, size1: rnd(1.6, 2.7) * (0.65 + 0.5 * h), r: d.r, g: d.g, b: d.b, a0: 0.3 + 0.2 * h, a1: 0, drag: 2.4, grow: 0.4, tile: 2, spin: rnd(-1, 1), soft: g, lit: lit });
  };
  // bodywork dragged along stone or metal at (vx, vz), which faces (nx, nz), for dt seconds: a stream of sparks behind it
  F.scrape = function (x, y, z, vx, vz, nx, nz, dt) {
    var sp = Math.hypot(vx, vz), n = Math.floor(sp * 6 * dt * R.q.particles + Math.random()), c; for (; n > 0; n--) { c = rnd(0.2, 0.75);
      emit(F.add, { x: x + rnd(-0.1, 0.1), y: y, z: z + rnd(-0.1, 0.1), vx: vx * c + nx * rnd(0.5, 3) + rnd(-1, 1), vy: rnd(-0.5, 2.8), vz: vz * c + nz * rnd(0.5, 3) + rnd(-1, 1), max: rnd(0.14, 0.45), size0: rnd(0.016, 0.028), size1: 0.005, r: 10, g: 6, b: 2.3, a0: 1, a1: 0.1, grav: 9.8, drag: 0.8, stretch: rnd(7, 15), align: true }); }
    if (Math.random() < 9 * dt * R.q.particles) F.dust(x, y - 0.1, z, nx, 0.3, nz, '#b8ac98', 1, 0.5, 1.4);
  };
  // rubber burnt off on the road, k 0..1: pale smoke that stays behind the car
  F.tyre = function (x, y, z, vx, vz, k) {
    emit(F.alpha, { x: x + rnd(-0.12, 0.12), y: y + 0.16, z: z + rnd(-0.12, 0.12), vx: vx * 0.14 + rnd(-0.5, 0.5) + WIND.x, vy: rnd(0.3, 0.9), vz: vz * 0.14 + rnd(-0.5, 0.5) + WIND.z, max: rnd(0.7, 1.5), size0: 0.32, size1: rnd(1.3, 2.4), r: 0.8, g: 0.79, b: 0.77, a0: 0.3 * k, a1: 0, grow: 0.5, drag: 1.4, tile: 2, spin: rnd(-1.2, 1.2), soft: y, lit: sunny(x, y + 0.6, z) });
  };
  // the drops a boat's bow throws out to both sides (its wake is part of the water: sea.js)
  F.spray = function (v, k) {
    var s = Math.sin(v.yaw), c = Math.cos(v.yaw), hl = v.ty.len / 2, y = v.g.position.y + 0.12;
    for (var sd = -1; sd < 2; sd += 2) for (var i = 0; i < 2; i++) {
      var f = hl * rnd(0.42, 0.72), w = v.ty.wid * 0.5 * (1 - (f / hl - 0.4) * 1.1) + 0.08, o = rnd(1.2, 3.4) * k, d = v.v * rnd(0.45, 0.8);
      emit(F.alpha, { x: v.pos.x + s * f + c * sd * w, y: y, z: v.pos.z + c * f - s * sd * w, vx: s * d + c * sd * o, vy: rnd(0.7, 2.3) * k, vz: c * d - s * sd * o, max: rnd(0.3, 0.6), size0: rnd(0.12, 0.26), size1: rnd(0.4, 0.9), r: 0.82, g: 0.91, b: 0.98, a0: 0.95, a1: 0, hold: 0.4, grav: 9.8, drag: 0.8, tile: 7, spin: rnd(-3, 3) });
    }
  };
  // the air a helicopter blows down: a ring of spray off the sea, dust off the ground. h: how high over it
  F.wash = function (p, h, sea, dt) {
    F._wsh = (F._wsh || 0) + dt * 60 * R.q.particles * (1 - h / 17); var y = p.y - h + 0.15, q = R.qname === 'low' ? 1.3 : 1;
    while (F._wsh >= 1) { F._wsh--; var a = Math.random() * 6.283, r = rnd(3, 6.5), v = rnd(5, 11), c = Math.cos(a), s = Math.sin(a); emit(F.alpha, { x: p.x + c * r, y: y, z: p.z + s * r, vx: c * v, vy: rnd(0.4, 1.8), vz: s * v, max: rnd(0.7, 1.4), size0: rnd(0.4, 0.8) * q, size1: rnd(1.8, 3.4) * q, r: sea ? 0.86 : 0.6, g: sea ? 0.9 : 0.54, b: sea ? 0.93 : 0.46, a0: sea ? 0.3 : 0.2, a1: 0, drag: 1.7, fadeIn: 0.12, tile: 2, spin: rnd(-0.8, 0.8), soft: y - 0.1, lit: 1 });
      if (sea && a > 3.6) emit(F.alpha, { x: p.x + c * r, y: y, z: p.z + s * r, vx: c * v * 1.2, vy: rnd(1, 3), vz: s * v * 1.2, max: rnd(0.5, 0.9), size0: 0.5, size1: rnd(1.4, 2.4), r: 0.84, g: 0.92, b: 1, a0: 0.8, a1: 0, hold: 0.3, grav: 6, drag: 1.2, tile: 7, spin: rnd(-2, 2), soft: y - 0.1, lit: 1 }); }
  };
  // something falls into the water or strikes it (k 1: a person jumping in; .6 a bullet; 7 a helicopter): sheets of white
  // water that go up out of the surface and fall back into it, drops thrown out all round, and on the water froth and
  // ripples (sea.js)
  F.splash = function (x, y, z, k) {
    k = k || 1; var q = Math.sqrt(k), H = 0.85 * k, W = 0.16 * k, many = R.q.particles, e = R.camera.matrixWorld.elements, i, a, v, s, h, w;
    if (Math.abs(y - RP.W.water) < 0.4) RP.Sea.ring(x, z, k);
    for (i = 0; i < (k < 0.5 ? 2 : 4); i++) {
      h = H * [1, 0.74, 0.62, 0.45][i] * rnd(0.85, 1.12); w = H * [0.5, 0.62, 0.8, 1.1][i]; a = [0, -0.26, 0.3, -0.04][i] * w;
      emit(F.alpha, { x: x + e[0] * a, y: y - h * 0.46, z: z + e[2] * a, vx: 0, vy: Math.sqrt(19.6 * h), vz: 0, grav: 9.8, max: 2 * Math.sqrt(2 * h / 9.8), size0: w * 0.65, size1: w * 1.3, stretch: h / w, rot: -a / w * 0.7 + rnd(-0.08, 0.08),
        r: 0.8, g: 0.91, b: 1, a0: 0.95, a1: 0, hold: 0.5, tile: 6, soft: y - w * 0.03 });
    }
    for (i = 0; i < Math.min(16, 3 + 4 * k) * many; i++) {   // handfuls of drops
      a = Math.random() * 6.283; v = rnd(0.3, 1.1) * q; s = rnd(0.13, 0.26) * q;
      emit(F.alpha, { x: x + Math.cos(a) * W, y: y + 0.03, z: z + Math.sin(a) * W, vx: Math.cos(a) * v, vy: rnd(1.6, 4) * q, vz: Math.sin(a) * v, max: rnd(0.5, 0.85) * q, size0: s, size1: s * 2.2, r: 0.82, g: 0.92, b: 1, a0: 0.95, a1: 0, hold: 0.5, grav: 9.8, drag: 0.3, tile: 7, spin: rnd(-1, 1), soft: y - s * 0.3 });
    }
  };
  F.glassBurst = function (x, y, z, nx, nz) {
    for (var i = 0; i < 20 * R.q.particles; i++) emit(F.add, { x: x, y: y, z: z, vx: nx * rnd(0.5, 3) + rnd(-1, 1), vy: rnd(-0.5, 2.5), vz: nz * rnd(0.5, 3) + rnd(-1, 1), max: rnd(0.5, 1.1), size0: rnd(0.025, 0.06), size1: 0.02, r: 1.2, g: 1.4, b: 1.5, a0: 0.9, a1: 0.4, grav: 9.8, spin: rnd(-12, 12), floor: RP.W.terrainH(x, z), tile: 3 });
  };
  // the surface reaction to a bullet: by material
  F.impact = function (h, dx, dy, dz, opts) {
    var x = h.x, y = h.y, z = h.z, nx = h.nx || 0, ny = h.ny || 1, nz = h.nz || 0, mat = h.mat || 'stone';
    var heavy = opts && opts.heavy ? 1.6 : 1;
    switch (mat) {
      case 'metal': case 'car': F.sparks(x, y, z, nx, ny, nz, 12 * heavy); F.dust(x, y, z, nx, ny, nz, '#6f6a66', 2, 0.15, 1); break;
      case 'glass': F.glassBurst(x, y, z, -dx, -dz); break;
      case 'wood': F.chunks(x, y, z, nx, ny, nz, '#8a6a48', 7 * heavy); F.dust(x, y, z, nx, ny, nz, '#a08466', 3, 0.15, 1.2); break;
      case 'water': F.splash(x, y, z, 0.6 * heavy); break;
      case 'dirt': case 'sand': F.dust(x, y, z, nx, ny, nz, mat === 'sand' ? '#d4c29a' : '#8a7a5e', 7 * heavy, 0.22, 2.2); F.chunks(x, y, z, nx, ny, nz, '#6d5f48', 3); break;
      case 'cloth': F.dust(x, y, z, nx, ny, nz, '#e8e2d6', 4, 0.12, 1); break;
      case 'flesh':
        if (RP.settings.blood) F.dust(x, y, z, -dx, 0.3, -dz, '#7a1010', 5, 0.1, 1.5);
        else F.dust(x, y, z, -dx, 0.3, -dz, '#8b8478', 4, 0.12, 1.2);
        return;
      default: F.dust(x, y, z, nx, ny, nz, mat === 'plaster' ? '#e8dfcf' : '#c9bfae', 8 * heavy, 0.2, 2.6); F.chunks(x, y, z, nx, ny, nz, '#bfb5a4', 4 * heavy);
        emit(F.alpha, { x: x + nx * 0.04, y: y + ny * 0.04, z: z + nz * 0.04, vx: nx * 5, vy: ny * 5, vz: nz * 5, max: 0.16, size0: 0.1, size1: 0.5 * heavy, r: 0.93, g: 0.9, b: 0.84, a0: 0.75, a1: 0, drag: 9, tile: 2 });
    }
    if (mat !== 'water' && mat !== 'cloth' && !(opts && opts.noDecal)) F.decal(x, y, z, nx, ny, nz, mat === 'glass' ? 0.12 : 0.09);
    RP.Audio.impact(mat, new T.Vector3(x, y, z));
  };
  F.decal = function (x, y, z, nx, ny, nz, size) {
    if (!F.decalMax) return;
    var d;
    if (F.decals.length < F.decalMax) { d = new T.Mesh(F.decalGeo, F.decalMat); d.renderOrder = 1; R.scene.add(d); F.decals.push(d); }
    else { d = F.decals[F.decalI]; F.decalI = (F.decalI + 1) % F.decalMax; }
    d.position.set(x + nx * 0.01, y + ny * 0.01, z + nz * 0.01);
    d.lookAt(x + nx, y + ny, z + nz); d.rotateZ(Math.random() * 6.28);
    d.scale.setScalar(size * rnd(0.8, 1.2));
  };
  // a round from a to b (own: one of yours). Not every one shows, as in a belt loaded with tracer: the first after a pause
  // does, then one in two of theirs and one in three of yours
  F.tracer = function (a, b, who) {
    var now = RP.G.time, own = who === RP.G.player, L = a.distanceTo(b); if (L < 3) return;
    if (who) { var n = who.trT == null || now - who.trT > 0.4 || now < who.trT ? 0 : (who.trN || 0) + 1; who.trT = now; who.trN = n; if (n % (own ? 3 : 2)) return; }
    if (F.tracers.length >= TRACERS) F.tracers.shift();
    F.tracers.push({ x: a.x, y: a.y, z: a.z, dx: (b.x - a.x) / L, dy: (b.y - a.y) / L, dz: (b.z - a.z) / L, L: L, at: 0, k: own ? 0.75 : 1, own: own ? 1 : 0 });
  };
  // a shot's flash at the muzzle: a ragged star that lasts two frames, a jet along the barrel, a few sparks thrown
  // forward, grey smoke that drifts off, and a 50 ms light on whatever is near
  F.muzzle = function (pos, dir, big) {
    var s = (big === 2 ? 1.5 : big ? 0.6 : 0.36) * rnd(0.85, 1.2), q = R.q.particles;   // (2: a gun on a machine, seen from far off)
    if (pos.distanceToSquared(R.camera.position) < 1.44) s *= 0.42;   // seen from behind the sights (first person), a flash that size would fill the view
    emit(F.add, { x: pos.x + dir.x * 0.06, y: pos.y + dir.y * 0.06, z: pos.z + dir.z * 0.06, vx: dir.x * 2, vy: dir.y * 2, vz: dir.z * 2, max: 0.045, size0: s, size1: s * 1.3, r: 7.5, g: 4.6, b: 1.8, a0: 1, a1: 0.2, tile: 1 });
    emit(F.add, { x: pos.x + dir.x * 0.2, y: pos.y + dir.y * 0.2, z: pos.z + dir.z * 0.2, vx: dir.x * 5, vy: dir.y * 5, vz: dir.z * 5, max: 0.04, size0: s * 0.42, size1: s * 0.3, r: 7, g: 3.6, b: 1.1, a0: 0.95, a1: 0, stretch: 3.2, align: true });
    for (var i = 0; i < (big ? 4 : 2) * q; i++) emit(F.add, { x: pos.x, y: pos.y, z: pos.z, vx: dir.x * rnd(8, 16) + rnd(-2.5, 2.5), vy: dir.y * rnd(8, 16) + rnd(-2, 2.5), vz: dir.z * rnd(8, 16) + rnd(-2.5, 2.5), max: rnd(0.06, 0.16), size0: 0.022, size1: 0.006, r: 7, g: 4, b: 1.3, a0: 1, a1: 0.2, drag: 3, stretch: 5, align: true });
    emit(F.alpha, { x: pos.x + dir.x * 0.25, y: pos.y + dir.y * 0.25, z: pos.z + dir.z * 0.25, vx: dir.x * 1.6 + rnd(-0.2, 0.2), vy: 0.45, vz: dir.z * 1.6 + rnd(-0.2, 0.2), max: rnd(0.7, 1.1), size0: 0.1, size1: big ? 0.8 : 0.55, r: 0.72, g: 0.72, b: 0.72, a0: 0.22, a1: 0, drag: 2.2, tile: 2, spin: rnd(-1, 1) });
    F.light(pos, big ? 5 : 3, 0.05);
  };
  F.light = function (pos, intensity, dur, colHex) {
    var best = F.flashLights[0];
    for (var i = 0; i < F.flashLights.length; i++) if (F.flashLights[i].t >= F.flashLights[i].max) { best = F.flashLights[i]; break; }
    if (!best) return;
    best.l.position.copy(pos); best.t = 0; best.max = dur; best.i0 = intensity; best.l.intensity = intensity;
    best.l.color.copy(colHex ? RP.col(colHex) : RP.col('#ffc27a'));
  };
  // a spent case. o: k (times a rifle's), c (0 brass, 1 a shotgun's red, 2 grey)
  var CASE = ['#c9a040', '#a2392c', '#8f9499'].map(function (h) { return RP.col(h).clone(); }), _ej = new T.Vector3();
  F.shell = function (pos, v, o) {
    if (F.shells.length >= 60) F.shells.shift();
    F.shells.push({ p: pos.clone(), v: v.clone(), r: new T.Euler(Math.random() * 3, Math.random() * 3, 0), w: rnd(10, 25), t: 0, floor: RP.W.ground(pos.x, pos.z, pos.y).y, bounced: 0, k: o && o.k || 1, c: o && o.c || 0 });
  };
  // out of a gun's port (model), to its right, while it fires along dir and moves at vx, vz
  F.eject = function (model, dir, o, vx, vz) {
    var e = model && model.userData.eject; if (!e) return; var l = Math.hypot(dir.x, dir.z) || 1, s = rnd(1.7, 2.6);
    F.shell(e.getWorldPosition(_ej), new T.Vector3(-dir.z / l * s + dir.x * 0.3 + (vx || 0), rnd(1.6, 2.6), dir.x / l * s + dir.z * 0.3 + (vz || 0)), o);
  };
  F.explosion = function (pos, radius) {
    var k = radius / 6;
    // the flash (a soft ball of light and a ragged star over it), then the fire
    var i, gy = RP.W.ground(pos.x, pos.z, pos.y + 1).y; emit(F.add, { soft: gy,  x: pos.x, y: pos.y + 0.5 * k, z: pos.z, vx: 0, vy: 0, vz: 0, max: 0.13, size0: radius * 0.8, size1: radius * 1.5, r: 5, g: 2.9, b: 1.1, a0: 1, a1: 0, tile: 0 });
    emit(F.add, { soft: gy, x: pos.x, y: pos.y + 0.4, z: pos.z, vx: 0, vy: 0, vz: 0, max: 0.09, size0: radius * 0.9, size1: radius * 1.4, r: 6, g: 4, b: 1.7, a0: 1, a1: 0, tile: 1 });
    for (i = 0; i < 40 * R.q.particles * k; i++) F.sparks(pos.x, pos.y + 0.5, pos.z, rnd(-1, 1), rnd(0.2, 1.4), rnd(-1, 1), 1);
    // the fireball: burning puffs thrown out hard and stopped by the air, cooling into black smoke that goes on rising;
    // a ring of dust along the ground, embers
    var lit = sunny(pos.x, pos.y + 1.5, pos.z), an, sp, el, nf = Math.max(9, 22 * R.q.particles) * Math.min(1.5, k);
    for (i = 0; i < nf; i++) { an = Math.random() * 6.283; el = Math.asin(rnd(-0.05, 1)); sp = rnd(3, 11) * k; emit(F.alpha, { x: pos.x + rnd(-0.3, 0.3) * k, y: pos.y + rnd(0.1, 0.7) * k, z: pos.z + rnd(-0.3, 0.3) * k, vx: Math.cos(an) * Math.cos(el) * sp, vy: Math.sin(el) * sp + 1.2, vz: Math.sin(an) * Math.cos(el) * sp, max: rnd(0.9, 2.2), size0: 0.7 * k, size1: rnd(2, 3.3) * k, grow: 0.16,
      r: 0.17, g: 0.155, b: 0.145, a0: 0.96, hold: 0.35, drag: 4.6, grav: -1.6, hot: rnd(0.34, 0.78), tile: 2, spin: rnd(-1.4, 1.4), soft: gy, lit: lit }); }
    for (i = 0; i < 18 * R.q.particles * k; i++) emit(F.alpha, { x: pos.x + rnd(-0.9, 0.9) * k, y: pos.y + rnd(0.2, 1.6) * k, z: pos.z + rnd(-0.9, 0.9) * k, vx: rnd(-1.4, 1.4) * k + WIND.x, vy: rnd(1.6, 4.4) * k, vz: rnd(-1.4, 1.4) * k + WIND.z, max: rnd(3, 6.5), size0: rnd(0.8, 1.4) * k, size1: rnd(3.2, 5.4) * k, grow: 1.5,
      r: 0.23, g: 0.215, b: 0.2, a0: 0.8, hold: 0.3, drag: 1.05, grav: -0.3, fadeIn: 0.18, hot: rnd(0.25, 0.5), tile: 2, spin: rnd(-0.5, 0.5), soft: gy, lit: lit });
    for (i = 0; i < 24 * R.q.particles * k; i++) { an = Math.random() * 6.283; sp = rnd(5, 13) * k; emit(F.alpha, { x: pos.x + Math.cos(an) * 0.5, y: gy + rnd(0.15, 0.4) * k, z: pos.z + Math.sin(an) * 0.5, vx: Math.cos(an) * sp, vy: rnd(0.1, 0.7), vz: Math.sin(an) * sp, max: rnd(1.1, 2.6), size0: rnd(0.5, 0.9) * k, size1: rnd(2, 3.4) * k,
      r: 0.56, g: 0.49, b: 0.4, a0: 0.55, a1: 0, drag: 3, fadeIn: 0.05, tile: 2, spin: rnd(-0.7, 0.7), soft: gy, lit: lit }); }
    for (i = 0; i < 18 * R.q.particles * k; i++) emit(F.add, { x: pos.x, y: pos.y + 0.5, z: pos.z, vx: rnd(-4, 4) * k, vy: rnd(2, 7) * k, vz: rnd(-4, 4) * k, max: rnd(0.9, 2.3), size0: 0.05, size1: 0.015, r: 6, g: 2.4, b: 0.5, a0: 1, a1: 0, grav: 2.2, drag: 0.9, floor: gy + 0.03 });
    F.chunks(pos.x, pos.y + 0.3, pos.z, 0, 1, 0, '#5e5850', 14 * k);
    F.light(pos, 40 * k, 0.35, '#ffb066');
    F.decal(pos.x, gy + 0.02, pos.z, 0, 1, 0, radius * 0.8);
    R.flash.set(0.2, 0.12, 0.045).multiplyScalar(Math.max(0, 1 - pos.distanceTo(R.camera.position) / 60));
    RP.Audio.explosion(pos, k);
  };
  var WIND = { x: 0.32, z: -0.14 };   // m/s: smoke drifts a little
  // A car in trouble (V.update calls this for each, every step): smoke from under the bonnet, thin and pale at first, then thick and
  // dark; flames once it burns; and the burnt shell goes on smouldering for v.ash seconds, a black column over it
  var _fireT = 0;
  F.burn = function (v, dt) {
    function tip(x, y, z) { var e = R.camera.matrixWorldInverse.elements; return Math.atan2(-(e[0] * x + e[4] * y + e[8] * z), e[1] * x + e[5] * y + e[9] * z); }   // (turned so that its tip points that way on screen)
    if (v.gone || (v.fly && v.fly.wet)) return;
    var P = v.pos, now = RP.G.time, D = P.distanceTo(R.camera.position), q = Math.min(1, R.q.particles * 1.25) * (D > 140 ? 0.4 : D > 70 ? 0.7 : 1), c = Math.cos(v.yaw), s = Math.sin(v.yaw), L = v.ty.len, h = v.ty.h;
    var ash = v.ash || 0, fire = v.burnt ? M.clamp((ash - 6) / 14, 0, 1) : v.dead || v.hp < v.full * 0.2 ? 1 : 0, bad = M.smooth(M.clamp((0.45 - v.hp / v.full) / 0.3, 0, 1)), sp = Math.abs(v.v), vx = Math.sin(v.yaw) * v.v, vz = Math.cos(v.yaw) * v.v;
    var B = v.big || 1, B2 = Math.sqrt(B);   // (big: something larger than a car: thicker smoke that hangs longer, and more fire)
    if (v.fly) { vx = v.fly.x; vz = v.fly.z; } if (v.ash) v.ash = Math.max(0, ash - dt); if (v.burnt && !ash) return;
    if (!(v._sunT > now && v._sunT < now + 1)) { v._sunT = now + 0.5; v._sun = sunny(P.x, P.y + h + 0.6, P.z); }
    function puff(lx, ly, lz, o) { o.x = P.x + lx * c + lz * s; o.y = P.y + ly; o.z = P.z - lx * s + lz * c; o.tile = 2; o.lit = v._sun; emit(F.alpha, o); }
    // the smoke
    v._smk = (v._smk || 0) + dt * q * B * (v.burnt ? 8.5 : 9 + sp * 0.5 + bad * 5);
    while (v._smk >= 1) {
      v._smk--; var k = v.burnt ? M.clamp(ash / 12, 0.35, 1) : 0.35 + 0.65 * bad, g = v.burnt ? 0.075 : M.lerp(0.5, 0.1, bad), carry = 0.3;
      puff(rnd(-0.35, 0.35), h * (v.burnt ? 0.85 : 0.62), v.burnt ? rnd(-L * 0.25, L * 0.25) : L * rnd(0.24, 0.36), { vx: vx * carry + WIND.x + rnd(-0.3, 0.3), vy: rnd(1.1, 2) * (0.7 + 0.5 * k), vz: vz * carry + WIND.z + rnd(-0.3, 0.3), max: (v.burnt ? rnd(2.8, 4.6) : rnd(1.1, 1.9) * B) * (0.6 + 0.4 * k), size0: (v.burnt ? 0.8 : 0.3 + 0.25 * bad) * B2, size1: (v.burnt ? rnd(3, 4.4) : rnd(1.5, 2.6)) * (0.55 + 0.45 * k) * B2,
        r: g * 1.04, g: g, b: g * 0.97, a0: 0.3 + 0.45 * k, hold: 0.25, drag: 0.7, grav: -0.35, fadeIn: 0.12, spin: rnd(-0.6, 0.6) });
    }
    if (!fire) return;
    // the flames, over the engine first, all over it once it has gone up; a glow at their feet, and sparks off them. While it is driven they stay
    // low and in front of the windscreen, however fast it goes: nobody sits in the fire, and the road can be seen
    var used = !v.burnt && !v.fly && (v.driver || v.crew) && sp > 2, back = used ? Math.min(0.34, 1.5 / sp) : 0.34;
    v._flm = (v._flm || 0) + dt * q * B * (v.burnt ? 16 + 26 * fire : 30);
    while (v._flm >= 1) {
      v._flm--; var on = v.burnt, w = on ? 0.55 + 0.6 * fire : used ? 0.56 : 0.85, ux = WIND.x + rnd(-0.3, 0.3) - vx * back, uy = used ? rnd(0.8, 1.7) : rnd(1.5, 2.9), uz = WIND.z + rnd(-0.3, 0.3) - vz * back, big = Math.random(), fl = big < 0.2 ? null : 1;
      var fall = v.fly ? v.fly.y * 0.72 : 0, o = { vx: vx + ux, vy: uy + fall, vz: vz + uz, max: rnd(0.34, 0.66), tile: fl ? (big < 0.6 ? 4 : 5) : 0, stretch: fl ? rnd(1.25, 1.75) : 1, rot: tip(ux, uy - fall * 0.4, uz) + rnd(-0.22, 0.22), spin: rnd(-0.6, 0.6), drag: 0.5, grav: -1.4, size0: 0.42 * w * B2, size1: rnd(0.95, 1.6) * w * (fl ? 1 : 1.3) * B2, grow: 0.16, r: fl ? 4.2 : 1.5, g: fl ? 1.62 : 0.5, b: fl ? 0.36 : 0.1, a0: fl ? 0.95 : 0.4, a1: 0, hold: 0.35 };
      var lx = rnd(-0.6, 0.6), lz = on ? rnd(-L * 0.4, L * 0.4) : L * (used ? rnd(0.26, 0.44) : rnd(0.18, 0.42)); o.x = P.x + lx * c + lz * s; o.y = P.y + h * (on ? rnd(0.45, 0.95) : rnd(0.58, 0.72)) + 0.12; o.z = P.z - lx * s + lz * c; emit(F.add, o);
      if (Math.random() < 0.16) emit(F.add, { x: P.x + rnd(-0.6, 0.6), y: P.y + h * 0.8, z: P.z + rnd(-0.6, 0.6), vx: vx * 0.6 + rnd(-1, 1), vy: rnd(1.5, 4), vz: vz * 0.6 + rnd(-1, 1), max: rnd(0.6, 1.5), size0: 0.045, size1: 0.015, r: 6, g: 2.4, b: 0.5, a0: 1, a1: 0, grav: -0.4, drag: 0.7 });
    }
    // and their light on whatever is round it (the nearest fire only: there are two such lights for everything)
    if (R.qname !== 'low' && D < 42 && !(now < _fireT && _fireT < now + 1)) { _fireT = now + 0.07; F.light(_bp.set(P.x, P.y + h + 0.3, P.z), rnd(2.4, 4.8) * (0.4 + 0.6 * fire), 0.075, '#ffa04c'); }
  };
  // a fire on the ground, burning down over so many seconds
  F.fires = [];
  F.burnAt = function (x, y, z, sec, big) { F.fires.push({ pos: new T.Vector3(x, y, z), yaw: Math.random() * 6.28, v: 0, big: big, ty: { len: 1.7 * (big || 1), h: 0.25 }, hp: 0, full: 1, dead: true, burnt: true, ash: 6 + sec }); };
  // gas on fire, straight up out of a hole, for this step
  F.jet = function (x, y, z) {
    for (var i = 0; i < 2; i++) emit(F.add, { x: x + rnd(-0.03, 0.03), y: y, z: z + rnd(-0.03, 0.03), vx: rnd(-0.7, 0.7), vy: rnd(7, 13), vz: rnd(-0.7, 0.7), max: rnd(0.1, 0.2), size0: 0.09, size1: rnd(0.3, 0.55), r: 3.4, g: 1.7, b: 0.55, a0: 0.9, a1: 0, stretch: 2.2, align: true, tile: 4 });
    if (Math.random() < 0.3) emit(F.alpha, { x: x, y: y + 0.3, z: z, vx: rnd(-0.6, 0.6), vy: rnd(2, 4), vz: rnd(-0.6, 0.6), max: rnd(0.4, 0.8), size0: 0.2, size1: 0.9, r: 0.8, g: 0.8, b: 0.8, a0: 0.35, a1: 0, drag: 1.5, tile: 2 });
  };
  F.smokeCloud = function (pos, radius, dur) {
    var s = { p: pos.clone(), r: radius, t: 0, dur: dur || 18, acc: 0 }; F.smokes.push(s); return s;
  };
  F.inSmoke = function (p) { for (var i = 0; i < F.smokes.length; i++) { var s = F.smokes[i], k = Math.min(1, s.t / 1.5) * (s.t > s.dur - 3 ? (s.dur - s.t) / 3 : 1); if (k > 0.3 && p.distanceTo(s.p) < s.r * k) return true; } return false; };

  // ------------------------------------------------------------------ per frame
  var _eu = new T.Euler(), _e = new T.Matrix4(), _q = new T.Quaternion(), _bq = new T.Quaternion(), _bp = new T.Vector3(), _bsv = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
  var _ly = { head: new T.Vector3(), feet: new T.Vector3(), pelvis: new T.Vector3() };
  F.update = function (dt) {
    relight(); stepPool(F.add, dt); stepPool(F.alpha, dt);
    stepTracers(dt); stepLob(dt);
    F.fires = F.fires.filter(function (q) { F.burn(q, dt); return q.ash > 0; });
    for (var i = 0; i < F.flashLights.length; i++) { var f = F.flashLights[i]; if (f.t < f.max) { f.t += dt; f.l.intensity = f.i0 * Math.max(0, 1 - f.t / f.max); } else f.l.intensity = 0; }
    // shells
    var n = 0;
    for (i = 0; i < F.shells.length; i++) {
      var s = F.shells[i]; s.t += dt; if (s.t > 4) continue;
      if (s.bounced < 3) {
        s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w * dt; s.r.y += s.w * 0.6 * dt;
        if (s.p.y < s.floor + 0.004 * s.k) { s.p.y = s.floor + 0.004 * s.k; s.v.y *= -0.35; s.v.x *= 0.5; s.v.z *= 0.5; s.w *= 0.5; s.bounced++; if (s.bounced === 1 && Math.random() < 0.5) RP.Audio.mech('brass', s.p); }
      }
      _q.setFromEuler(s.r); _e.compose(s.p, _q, _bsv.setScalar(s.k)); F.shellMesh.setColorAt(n, CASE[s.c]); F.shellMesh.setMatrixAt(n++, _e);
    }
    F.shellMesh.count = n; F.shellMesh.instanceMatrix.needsUpdate = true; if (n) F.shellMesh.instanceColor.needsUpdate = true;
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
        if (!R.q.shadow && ex * ex + ez * ez < 320 && nb < 98 && en.actor.bones) for (var sd = 0; sd < 2; sd++) {
          var fe = en.actor.bones[sd ? 'foot_r' : 'foot_l'].matrixWorld.elements, be = en.actor.bones[sd ? 'ball_r' : 'ball_l'].matrixWorld.elements, sx = (fe[12] + be[12]) / 2, sz = (fe[14] + be[14]) / 2, sg = RP.W.ground(sx, sz, be[13] + 0.12).y, up = 1 - M.smooth((be[13] - sg - 0.05) / 0.2); if (up < 0.1) continue;
          _bq.setFromAxisAngle(_up, Math.atan2(be[12] - fe[12], be[14] - fe[14])); _e.compose(_bp.set(sx, sg + 0.032, sz), _bq, _bsv.set(0.27 * up, 1, 0.48 * up)); F.blobs.setMatrixAt(nb++, _e);
        }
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
  };
})();
