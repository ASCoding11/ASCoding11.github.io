/* WWII: Ironwing weather that moves: rain streaming past the camera, and lightning.
   Rain is one instanced draw of thin streaks that live entirely on the graphics card: each drop has a fixed place in
   a box that wraps round the camera, falls with the wind, and is smeared along the way it moves past the camera (so at
   speed it comes at you almost level, as it does through a windscreen). How hard it rains is read from the weather
   map under the camera (W.rainAt), so you fly into and out of it.
   Lightning strikes where the weather map has rain: the cloud lights up from inside (clouds.js marches the bolt's
   light), about half the strikes reach the sea as a forked bolt (camera-facing ribbons, one draw), thunder follows at
   the speed of sound, and a near strike lifts the whole picture's exposure in one soft pulse (never a strobe, and not
   at all with Reduce motion on). None of it touches gameplay. */
(function () {
  'use strict';
  const W = IW.world, WX = IW.weather = { rate: 0, rainK: 0 }, V3 = THREE.Vector3;
  const BOX = new V3(90, 46, 90), FALL = new V3(), off = new V3(), camPrev = new V3(), camVel = new V3();
  let rain = null, bolt = null, next = 4, strikes = [], had = false;

  WX.init = function () {
    const q = W.Q.name, N = q === 'low' ? 500 : q === 'medium' ? 1100 : 1800;
    // ---- rain
    const base = new THREE.PlaneGeometry(1, 1); base.translate(0, 0.5, 0);
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
    const seed = new Float32Array(N * 3), rnd = IW.rng(77); for (let i = 0; i < N * 3; i++) seed[i] = rnd();
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 3)); g.instanceCount = N;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { uBox: { value: BOX }, uOff: { value: off }, uFall: { value: FALL }, uVel: { value: camVel }, uRain: { value: 0 }, uCol: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `attribute vec3 aSeed; uniform vec3 uBox, uOff, uFall, uVel; uniform float uRain; varying float vA, vX;
        void main(){
          vec3 c = cameraPosition, p = c + (fract((aSeed * uBox + uOff - c) / uBox) - 0.5) * uBox;
          vec3 tail = (uFall - uVel) * 0.02;                                      // what a fiftieth of a second smears a drop into, as the camera sees it pass
          vec3 q = p - tail * position.y, view = normalize(q - c), side = normalize(cross(tail, view) + vec3(1e-5, 0.0, 0.0));
          float d = distance(c, q);
          q += side * position.x * max(0.02, d * 0.0017);
          vA = uRain * smoothstep(2.0, 7.0, d) * (1.0 - smoothstep(uBox.x * 0.36, uBox.x * 0.5, d)) * (0.45 + 0.55 * aSeed.y) * (1.0 - position.y * 0.6);
          vX = position.x * 2.0;
          gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
        }`,
      fragmentShader: `uniform vec3 uCol; varying float vA, vX; void main(){ float a = vA * (1.0 - vX * vX); if (a < 0.003) discard; gl_FragColor = vec4(uCol, a); }`
    });
    m.userData.linear = true;
    rain = new THREE.Mesh(g, m); rain.frustumCulled = false; rain.renderOrder = 5; rain.layers.set(1); rain.visible = false; rain.userData.warm = true;
    // ---- the bolt: up to 96 short ribbons
    const bg = new THREE.InstancedBufferGeometry(); bg.index = base.index; bg.setAttribute('position', base.attributes.position);
    const aA = new THREE.InstancedBufferAttribute(new Float32Array(96 * 4), 4), aB = new THREE.InstancedBufferAttribute(new Float32Array(96 * 4), 4);
    aA.setUsage(THREE.DynamicDrawUsage); aB.setUsage(THREE.DynamicDrawUsage); bg.setAttribute('aA', aA); bg.setAttribute('aB', aB); bg.instanceCount = 0;
    const bm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,      // (a ribbon's facing depends on which way its stretch of the bolt runs)
      uniforms: W.shared({ uK: { value: 0 }, uBoltC: { value: new THREE.Color(0.72, 0.82, 1) } }),
      vertexShader: `attribute vec4 aA, aB; varying float vX, vK; varying vec3 vW;
        void main(){
          vec3 p = mix(aA.xyz, aB.xyz, position.y), view = normalize(p - cameraPosition), side = normalize(cross(aB.xyz - aA.xyz, view));
          float d = distance(cameraPosition, p);
          p += side * position.x * max(1.2, d * 0.0034) * aA.w;                 // a few pixels wide however far off
          vX = position.x * 2.0; vK = aB.w; vW = p;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uK; uniform vec3 uBoltC; varying float vX, vK; varying vec3 vW;
        ${W.GLSL.atmo}
        ${W.GLSL.over}
        void main(){ float x2 = vX * vX, g = (1.0 - x2) * (1.0 - x2), core = exp(-x2 * 18.0);
          gl_FragColor = vec4((uBoltC * g * 6.0 + vec3(26.0) * core) * (uK * vK * iwHazeT(cameraPosition, vW) * iwCloudFront(distance(cameraPosition, vW)).a), 1.0); }`
    });
    bm.userData.linear = true;
    bolt = new THREE.Mesh(bg, bm); bolt.frustumCulled = false; bolt.renderOrder = 9; bolt.layers.set(1); bolt.visible = false; bolt.userData.warm = true;
    bolt.userData.aA = aA; bolt.userData.aB = aB;
    W.scene.add(rain, bolt);
  };
  // a mood's weather: clouds.bolts = strikes a second (a storm: about one every six seconds)
  WX.set = function (m) { WX.rate = m.clouds.bolts == null ? (m.clouds.rain ? 0.16 : 0) : m.clouds.bolts; next = 2 + Math.random() * 3; strikes.length = 0; W.U.uBolt.value.w = 0; if (bolt) bolt.visible = false; had = false; };

  // a jagged path from a to b, with forks: [[x0,y0,z0, x1,y1,z1, width, brightness], ...]
  function fork(a, b, out, n, wd, br, depth) {
    const pts = [a]; const d = b.clone().sub(a), len = d.length();
    for (let i = 1; i < n; i++) { const u = i / n, p = a.clone().addScaledVector(d, u), j = len / n * 0.42; p.x += (Math.random() - 0.5) * 2 * j; p.z += (Math.random() - 0.5) * 2 * j; p.y += (Math.random() - 0.5) * j * 0.5; pts.push(p); }
    pts.push(b);
    for (let i = 0; i < pts.length - 1 && out.length < 96; i++) {
      out.push([pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z, wd, br]);
      if (depth < 2 && i > 0 && i < pts.length - 2 && Math.random() < (depth ? 0.2 : 0.3)) {
        const e = pts[i].clone().add(new V3((Math.random() - 0.5) * len * 0.5, -len * (0.15 + Math.random() * 0.25), (Math.random() - 0.5) * len * 0.5));
        fork(pts[i], e, out, 4 + (Math.random() * 3 | 0), wd * 0.55, br * 0.45, depth + 1);
      }
    }
  }
  /* one strike at p (inside the cloud). cg: it reaches the sea. */
  WX.strike = function (p, cg, power) {
    const s = { p: p.clone(), t: 0, power: power || 0.8 + Math.random() * 0.8, pulses: [0, 0.07 + Math.random() * 0.06, 0.2 + Math.random() * 0.12], dur: 0.6, path: null };
    if (cg) { s.path = []; const g = new V3(p.x + (Math.random() - 0.5) * 500, Math.max(0, W.landAt(p.x, p.z)), p.z + (Math.random() - 0.5) * 500); fork(p, g, s.path, 13, 1, 1, 0); }
    strikes.push(s); if (strikes.length > 3) strikes.shift();
    IW.audio.thunder && IW.audio.thunder(p);
    return s;
  };
  function pick(cam) {
    const f = new V3(0, 0, -1).applyQuaternion(W.camera.quaternion), h = Math.atan2(f.x, f.z), base = W.U.uCloudA.value.x, top = W.U.uCloudA.value.y;
    for (let k = 0; k < 10; k++) {
      const a = h + (Math.random() - 0.5) * (k < 6 ? 1.9 : 6.28), r = 1400 + Math.random() * 6500, x = cam.x + Math.sin(a) * r, z = cam.z + Math.cos(a) * r;
      if (W.rainAt(x, z) < 0.3 && k < 9) continue;
      return WX.strike(new V3(x, base + (top - base) * (0.06 + Math.random() * 0.2), z), Math.random() < 0.5);
    }
  }

  WX.frame = function (dt, cam) {
    if (!rain) return;
    // ---- rain: only under raining cloud, below its base
    // (hard under a cell's core; under the rest of a storm's deck a steady lighter rain)
    const U = W.U, base = U.uCloudA.value.x, want = dt > 0 || WX.rainK ? IW.clamp(W.rainAt(cam.x, cam.z) * 1.3 + U.uCloudC.value.z * 0.4 * IW.sstep(0.3, 0.8, W.coverAt(cam.x, cam.z)), 0, 1) * (1 - IW.sstep(base - 60, base + 250, cam.y)) : 0;
    WX.rainK = IW.damp(WX.rainK, want, 0.9, dt);
    if (dt > 0) { camVel.copy(cam).sub(camPrev).multiplyScalar(1 / dt); if (camVel.lengthSq() > 500 * 500) camVel.set(0, 0, 0); }      // (a cut, not a move)
    camPrev.copy(cam);
    rain.visible = WX.rainK > 0.01;
    if (rain.visible) {
      const wd = IW.fx.wind; FALL.set(wd.x * 2.5, -9.5, wd.z * 2.5);
      off.addScaledVector(FALL, dt); off.x %= BOX.x; off.y %= BOX.y; off.z %= BOX.z;
      const u = rain.material.uniforms; u.uRain.value = WX.rainK * 0.8;
      u.uCol.value.copy(U.uZen.value).multiplyScalar(0.7).add(tC.copy(U.uHor.value).multiplyScalar(0.8)).addScalar(0.02);
    }
    IW.audio.rain && IW.audio.rain(WX.rainK);
    // ---- lightning
    if (WX.rate > 0 && dt > 0 && IW.clouds.on) { next -= dt; if (next <= 0) { next = Math.max(2.6, (0.5 + Math.random()) / WX.rate); pick(cam); } }
    let glow = 0, gp = null, vis = 0, vs = null, lift = 0;
    for (let i = strikes.length - 1; i >= 0; i--) {
      const s = strikes[i]; s.t += dt; if (s.t > s.dur) { strikes.splice(i, 1); continue; }
      let k = 0; for (const t0 of s.pulses) if (s.t >= t0) k = Math.max(k, Math.exp(-(s.t - t0) * 20));      // two or three strokes down the same channel
      k *= s.power;
      if (k > glow) { glow = k; gp = s.p; }
      if (s.path && k > vis) { vis = k; vs = s; }
      const d = s.p.distanceTo(cam); lift = Math.max(lift, s.power * (s.path ? 1 : 0.5) * Math.exp(-s.t * 7) * IW.clamp(1.25 - d / 6000, 0.15, 1));
    }
    if (gp) { U.uBolt.value.set(gp.x, gp.y, gp.z, glow); had = true; } else if (had) { U.uBolt.value.w = 0; had = false; }
    bolt.visible = !!vs;
    if (vs) {
      if (bolt.userData.shown !== vs) {
        const A = bolt.userData.aA.array, B = bolt.userData.aB.array; let n = 0;
        for (const e of vs.path) { A[n * 4] = e[0]; A[n * 4 + 1] = e[1]; A[n * 4 + 2] = e[2]; A[n * 4 + 3] = e[6]; B[n * 4] = e[3]; B[n * 4 + 1] = e[4]; B[n * 4 + 2] = e[5]; B[n * 4 + 3] = e[7]; n++; }
        bolt.geometry.instanceCount = n; bolt.userData.aA.needsUpdate = bolt.userData.aB.needsUpdate = true; bolt.userData.shown = vs;
      }
      bolt.material.uniforms.uK.value = vis * U.uEmis.value / 2.6;
    }
    IW.R.flash = IW.S && IW.S.motion ? 0 : lift * 0.55;
  };
  const tC = new THREE.Color();
})();
