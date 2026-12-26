/*
 * Blades of grass on the lawns near you (RP.Grass, Light part). One draw call: tufts of half a metre, one for each cell of the ground's own table
 * (RP.City.kind) that is lawn, round the camera. The lawn's picture (ground.js) carries on where they end: the blades take their colour from the
 * same dry patches and clover, and shrink into it. Low has none.
 *   RP.Grass.update(camera)  every frame (its own system, below); what grows round the camera is only looked up anew when it enters another cell, and of that only what is in the picture is drawn
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, X = RP.Grass = { n: 0 }, CELL = 0.5, N = 0, at, mesh, cx = 1e9, cz = 1e9, tiles = -1, cells = [], near = [], old = [];

  X.init = function () {
    N = { low: 0, medium: 34, high: 48 }[R.qname] || 0; if (!N) return;
    var blades = R.qname === 'high' ? 240 : 190, rnd = RP.M.rng(4711), p = [], b = [], i, s;
    for (i = 0; i < blades; i++) { var x = (rnd() - 0.5) * CELL * 1.15, z = (rnd() - 0.5) * CELL * 1.15, a = rnd() * 6.283, h = rnd(), l = rnd(); for (s = 0; s < 3; s++) { p.push(x, s === 2 ? 1 : 0, z); b.push(a, h, l, s === 2 ? 0 : s * 2 - 1); } }
    var g = new T.InstancedBufferGeometry();   // (the normal is worked out in the shader, but without one three shades flat)
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length), 3)); g.setAttribute('aB', new T.Float32BufferAttribute(b, 4));
    at = new T.InstancedBufferAttribute(new Float32Array(N * N * 3), 3); at.setUsage(T.DynamicDrawUsage); g.setAttribute('aC', at); g.instanceCount = 0;
    var m = X.mat = new T.MeshStandardMaterial({ roughness: 0.85, metalness: 0, side: T.DoubleSide, depthWrite: false }); m.name = 'grass'; m.defines = { STANDARD: '', MIRROR_N: 0 };   // (it sees to its own wetness: the shared one, in sky.js, would make every blade shine like tin)
    m.customProgramCacheKey = function () { return 'gb-grass'; };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uWind = RP.windU; sh.uniforms.uWetG = RP.wetU; sh.uniforms.uSunTo = { value: R.sunDir }; sh.uniforms.uReach = { value: N * CELL * 0.5 };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aB; attribute vec3 aC; uniform float uWind; uniform vec3 uSunTo; uniform float uWetG; uniform float uReach; varying vec3 vGr;\n' + RP.Ground.NOISE)
        .replace('#include <beginnormal_vertex>', 'float rot = h21(aC.xz * 2.0 + 0.5) * 6.283, bA = aB.x + rot, cA = vn(aC.xz * 0.9 + 70.0) * 12.0; vec2 lean = normalize(vec2(cos(bA * 1.7), sin(bA * 1.7)) + 0.9 * vec2(cos(cA), sin(cA)) + 1e-3); vec3 objectNormal = normalize(vec3(lean.x * 0.16, 1.0, lean.y * 0.16));')
        .replace('#include <begin_vertex>', [
          'float cR = cos(rot), sR = sin(rot); vec3 P = vec3(aC.x + position.x * cR - position.z * sR, aC.y, aC.z + position.x * sR + position.z * cR); float far = distance(P, cameraPosition), s = position.y;',
          'float a = vn(P.xz * 0.11 + 3.0), b = vn(P.xz * 0.43 + 9.0), d = vn(P.xz * 1.9), dry = smoothstep(0.50, 0.85, b * 0.6 + a * 0.3 + d * 0.2), clo = smoothstep(0.55, 0.75, vn(P.xz * 0.7 + 31.0));',
          'float H = (0.030 + 0.050 * aB.y * aB.y) * (0.55 + 0.75 * vn(P.xz * 1.1 + 50.0)) * (1.0 - 0.45 * dry) * (1.0 - worn(P.xz)) * smoothstep(uReach, uReach * 0.55, far);',
          'float wd = max(0.0024 + 0.0022 * aB.z, far * 0.0009) * step(0.002, H); vec3 transformed = P + vec3(cos(bA), 0.0, sin(bA)) * aB.w * wd;',
          'transformed.y += s * H; transformed.xz += s * H * (lean * (0.45 + 1.0 * aB.z) + vec2(0.30, 0.18) * sin(uWind * 1.9 + P.x * 0.7 + P.z * 0.5) * (0.4 + 0.6 * vn(P.xz * 0.3 + uWind * 0.35)));',
          'vGr = GRASS * (0.60 + 0.42 * a + 0.24 * b + 0.16 * d); vGr = mix(vGr, vec3(dot(vGr, vec3(0.4, 0.5, 0.1))) * vec3(1.22, 1.02, 0.52), min(1.0, 0.65 * dry + 0.5 * step(0.88, aB.z))); vGr = mix(vGr, vGr * vec3(0.80, 0.92, 0.78), clo * 0.55); vGr *= mix(0.55, 1.22 + 0.22 * aB.y, s); float back = max(dot(normalize(P - cameraPosition), uSunTo), 0.0); vGr *= mix(1.0, 0.74, uWetG); vGr *= 1.0 + s * back * back * smoothstep(uReach * 0.95, uReach * 0.25, far) * vec3(0.9, 0.75, 0.15);'
        ].join('\n').replace('GRASS', 'vec3(' + ['r', 'g', 'b'].map(function (k) { return RP.col(RP.Ground.KINDS[4][1])[k].toFixed(4); }) + ')'));
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGr;').replace('#include <map_fragment>', 'diffuseColor.rgb = vGr;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');   // (both sides of a blade are lit alike: it lets the light through)
    };
    mesh = X.mesh = new T.Mesh(g, m); mesh.name = 'grass'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; mesh.castShadow = false; mesh.visible = false; mesh.renderOrder = 21; R.scene.add(mesh);   // after everything solid, the sky too, and without writing its depth: the contact shading (render.js) would take every blade for a crevice and blacken it
    var r = N / 2, j; for (j = -r; j < r; j++) for (i = -r; i < r; i++) if (i * i + j * j <= r * r) cells.push([i, j]); cells.sort(function (a, b) { return b[0] * b[0] + b[1] * b[1] - a[0] * a[0] - a[1] * a[1]; });   // the far ones first, so that near blades lie over them
  };

  X.update = function (cam) {
    if (!mesh) return; var C = RP.City, p = cam.position, x = Math.floor(p.x / CELL), z = Math.floor(p.z / CELL), n = 0, i, A = at.array;
    if (p.y > 14) { mesh.visible = false; return; }
    if (x !== cx || z !== cz || C.count !== tiles) {
      cx = x; cz = z; tiles = C.count; near.length = 0; old[0] = 9;
      for (i = 0; i < cells.length; i++) { var wx = (x + cells[i][0] + 0.5) * CELL, wz = (z + cells[i][1] + 0.5) * CELL; if (C.kind(wx, wz) === 4) near.push(wx, C.floor(wx, wz), wz); }
    }
    // only the tufts one can see: two in three lie behind the camera or beside its picture
    cam.updateMatrixWorld(); var E = cam.matrixWorld.elements, F = cam.projectionMatrix.elements, same = true; for (i = 0; i < 18; i++) { var v = i < 16 ? E[i] : F[(i - 16) * 5]; if (Math.abs(v - old[i]) > 1e-4) { old[i] = v; same = false; } }
    if (!same) {
      var kx = 1 / F[0], ky = 1 / F[5], lx = 0.6 * Math.hypot(1, kx), ly = 0.6 * Math.hypot(1, ky);   // (a tuft and its lean reach 0.6 m)
      for (i = 0; i < near.length; i += 3) {
        var a = near[i] - p.x, b = near[i + 1] - p.y, c = near[i + 2] - p.z, d = -(a * E[8] + b * E[9] + c * E[10]); if (d < -0.6 || Math.abs(a * E[0] + b * E[1] + c * E[2]) > d * kx + lx || Math.abs(a * E[4] + b * E[5] + c * E[6]) > d * ky + ly) continue;
        A[n * 3] = near[i]; A[n * 3 + 1] = near[i + 1]; A[n * 3 + 2] = near[i + 2]; n++;
      }
      X.n = mesh.geometry.instanceCount = n; at.clearUpdateRanges(); if (n) at.addUpdateRange(0, n * 3); at.needsUpdate = true;
    }
    mesh.visible = X.n > 0;
  };
  RP.sys.add('grass', { order: 13, init: X.init, frame: function () { X.update(R.camera); } });
})();
