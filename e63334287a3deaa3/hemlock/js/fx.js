/*
 * Starving Trials: effects. Hits, sparks, spray and wood chips are small instanced particles. There is no blood: a blow
 * that lands is a quick fan of pale streaks the way it was going and a puff of dust, so it reads at a glance and looks
 * nothing like a block, whose sparks fly every way and cool from white-hot to orange.
 * Also the fog wall, a bank of mist round the ring the arena is closing to, and the closing fog's colour and place
 * for every material (FX.fogView; the fog itself is in core.js).
 */
(function () {
  'use strict';
  const HK = window.HK, W = HK.World, col = HK.col;
  const FX = HK.FX = {};
  const NP = 520;
  let pIM, sIM, wall, wallGy = null, wallX = 1e9, wallZ = 1e9, wallR = 1e9;
  const WSEG = 256, WROWS = [-2, 0.5, 3, 7, 12, 19, 28, 39, 52, 70], WCOL = (WROWS.length - 1) * 6;       // (the wall's corners round and up; indices per column)
  const P = [];                 // live particles
  const cHit = new THREE.Color(1, 0.97, 0.88), cHitE = new THREE.Color(0.62, 0.66, 0.7), cDust = col(0x9a948a), cWood = col(0x8a6a44), cSpark = new THREE.Color(1, 0.74, 0.3), cSparkW = new THREE.Color(1, 0.93, 0.7), cSparkO = new THREE.Color(0.95, 0.3, 0.04), cDrip = col(0xc9dde4), cSplash = col(0xbfd6de);
  const _m = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

  // The closing fog's colour and where it is, for every material's fog and the sky's (HK.zoneFog in core.js) and the
  // wall's. Called each frame after the sky and the storms have set the scene's fog. The mist is the horizon's colour
  // lifted toward a pale grey by the daylight. Beyond the ring things fade into it over a few tens of metres (half
  // gone 12 m out, nearly all 50 m out). Out in the fog the stars fade too.
  const _mc = new THREE.Color(), _mg = new THREE.Color();
  FX.fogView = function (zone, cam) {
    if (!wall) return;
    const S = HK.Sky, u = wall.material.uniforms, L = 0.18 + 0.82 * S.light, zf = HK.zoneFog;
    _mg.setRGB(0.86 * L, 0.875 * L, 0.88 * L);
    _mc.copy(S.scene.fog.color).lerp(_mg, 0.78);
    u.uCol.value.copy(_mc); HK.zoneCol[0] = _mc.r; HK.zoneCol[1] = _mc.g; HK.zoneCol[2] = _mc.b;
    u.uSun.value.copy(S.sunDir);
    u.uSunC.value.copy(S.sun.color).multiplyScalar(0.3 * S.sun.intensity * (S.isDay ? 1 : 0.4));
    if (!zone || zone.r >= 299) { zf[3] = 0; return; }
    zf[0] = zone.x; zf[1] = zone.z; zf[2] = zone.r; zf[3] = 1 / 17;
    // Only the part of the wall nearer than the haze's far end (and a little) is drawn: the rest is hidden by the haze
    // already, and the closing fog shows the bank there. It fades out toward that distance, so there is no end to see.
    // The columns are listed twice round, so any arc of them is one run.
    if (cam) {
      const D = S.scene.fog.far + 30, dx = cam.x - zone.x, dz = cam.z - zone.z, dc = Math.hypot(dx, dz), r = Math.max(0.3, zone.r);
      let c0 = 0, n = WSEG;
      const k = dc < 1 ? (r < D ? -2 : 2) : (dc * dc + r * r - D * D) / (2 * dc * r);
      if (k >= 1) n = 0;
      else if (k > -1) {
        const h = Math.acos(k), az = Math.atan2(dz, dx), f = WSEG / (Math.PI * 2), a0 = Math.floor((az - h) * f);
        n = Math.min(WSEG, Math.ceil((az + h) * f) - a0 + 1); c0 = ((a0 % WSEG) + WSEG) % WSEG;
      }
      wall.geometry.setDrawRange(c0 * WCOL, n * WCOL); u.uFar.value = D;
    }
    if (cam) { const out = Math.hypot(cam.x - zone.x, cam.z - zone.z) - zone.r; if (out > -2) S.stars.material.opacity *= 1 - Math.min(1, (out + 2) / 10); }
  };
  FX.build = function (scene) {
    const g = new THREE.IcosahedronGeometry(1, 0);
    pIM = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), NP);
    // (sparks keep their own colours: the scene's tone mapping would wash them out to white)
    sIM = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }), 220);
    HK.Post.glow(sIM.material, 2.4);      // (brighter than white through HK.Post's curve, so sparks bloom)
    for (const im of [pIM, sIM]) { im.count = 0; im.frustumCulled = false; im.matrixAutoUpdate = false; im.setColorAt(0, cDust); scene.add(im); }
    buildRings(scene);
    // The fog wall: a bank of mist round the ring the arena is closing to. One open cylinder, 256 corners round, with
    // rows from 2 m under the ground to 70 m up, its foot following the ground: `gy` is the ground's height under each
    // column (or the ponds' level where it crosses one), worked out again whenever the ring has moved half a metre. It
    // is drawn as a shell of mist some metres thick: how opaque it is comes from how much of the shell a line of sight
    // crosses, so it is thin where you look straight at it and thick where you look along it, as a real bank of fog
    // is. It is thickest near the ground and thins upward to a ragged top, in billows that drift slowly round, and
    // smaller ones in them (the shared noise; each a whole number of times round, so they meet without a seam). Its
    // foot rises softly out of the ground; it fades away within a few metres of the camera, so you walk into it rather
    // than through a sheet; and it is brighter toward the sun. All of that is worked out at its corners, which keeps it
    // cheap where it fills the screen; each pixel only does the fading near the camera. Its colour is the mist's
    // (FX.fogView). What lies beyond it is hidden by the closing fog in every material (HK.zoneFog in core.js).
    const SEG = WSEG, ROWS = WROWS, NR = ROWS.length, NV = (SEG + 1) * NR;
    const wp = new Float32Array(NV * 3), wuv = new Float32Array(NV * 2), wi = [];
    wallGy = new Float32Array(NV);
    for (let r = 0; r < NR; r++) for (let i = 0; i <= SEG; i++) {
      const a = i / SEG * Math.PI * 2, o = r * (SEG + 1) + i;
      wp[o * 3] = Math.cos(a); wp[o * 3 + 1] = ROWS[r]; wp[o * 3 + 2] = Math.sin(a);
      wuv[o * 2] = i / SEG; wuv[o * 2 + 1] = r / (NR - 1);
    }
    for (let j = 0; j < SEG * 2; j++) for (let r = 0; r < NR - 1; r++) { const o = r * (SEG + 1) + j % SEG, c = o + SEG + 1; wi.push(o, c, o + 1, o + 1, c, c + 1); }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); cg.setAttribute('uv', new THREE.BufferAttribute(wuv, 2));
    cg.setAttribute('gy', new THREE.BufferAttribute(wallGy, 1)); cg.setIndex(wi);
    const wm = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: true,
      uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), {
        t: { value: 0 }, uZ: { value: new THREE.Vector3(0, 0, 300) }, uCol: { value: col(0xd9e2e6) }, uSunC: { value: new THREE.Color(0, 0, 0) },
        uSun: { value: new THREE.Vector3(0, 1, 0) }, uN: { value: HK.noise3(true) }, uFar: { value: 1e4 } }),
      vertexShader: [
        '#include <fog_pars_vertex>',
        'attribute float gy;',
        'uniform float t; uniform vec3 uZ; uniform highp sampler3D uN; uniform vec3 uCol; uniform vec3 uSunC; uniform vec3 uSun; uniform float uFar;',
        'varying vec3 vW; varying vec4 vC;',
        'void main(){',
        '  float h = position.y;',
        '  vec3 wp = vec3(uZ.x + position.x * uZ.z, gy + h, uZ.y + position.z * uZ.z);',
        // (billows wider than they are tall, and smaller ones in them, each a whole number of times round the ring)
        '  vec2 n = texture(uN, vec3(uv.x * max(3.0, floor(6.2832 * uZ.z / 150.0 + 0.5)) + t * 0.0012, h / 70.0 - t * 0.0016, 0.6)).rg;',
        '  float n2 = texture(uN, vec3(uv.x * max(9.0, floor(6.2832 * uZ.z / 45.0 + 0.5)) - t * 0.003, h / 25.0 - t * 0.004, 0.2)).g;',
        '  float dens = (0.35 + 1.25 * smoothstep(0.1, 0.9, n.r)) * (0.6 + 0.8 * n2) * (1.0 - smoothstep(8.0, 58.0, h + 34.0 * (n.g - 0.5))) * smoothstep(-1.0, 2.0, h);',
        // how squarely the line of sight crosses the wall (from either side): the shell is crossed 1 / that times as far
        '  vec3 dv = wp - cameraPosition; float dl = length(dv); vec3 v = dv / dl;',
        '  float th = max(abs(position.x * v.x + position.z * v.z), 0.07);',
        '  vC = vec4(uCol + uSunC * pow(max(dot(v, uSun), 0.0), 6.0), (1.0 - exp(-0.9 * dens / th)) * (1.0 - smoothstep(uFar - 80.0, uFar, dl)));',
        '  vW = wp;',
        '  vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;',
        '  #include <fog_vertex>',
        '}'].join('\n'),
      fragmentShader: [
        HK.Post.UNTONE_GLSL,
        '#include <fog_pars_fragment>',
        'varying vec3 vW; varying vec4 vC;',
        'void main(){',
        // (fading out within a few metres of the camera, worked out here: the corners are metres apart)
        '  gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(0.8, 6.0, length(vW - cameraPosition)));',
        '  #ifdef HK_POST', '    gl_FragColor.rgb = hkUntone(gl_FragColor.rgb);', '  #endif',
        '  #include <fog_fragment>',
        '}'].join('\n')
    });
    HK.Post.define(wm);
    wall = FX.wall = new THREE.Mesh(cg, wm);
    wall.frustumCulled = false; wall.renderOrder = 5; wall.matrixAutoUpdate = false;
    scene.add(wall);
  };

  function add(kind, x, y, z, vx, vy, vz, size, life, color) {
    if (P.length >= NP + 200) return;
    P.push({ kind, x, y, z, vx, vy, vz, size, life, max: life, color, wet: color === cSplash || color === cDrip });
  }
  FX.burst = function (kind, x, y, z, dx, dy, dz) {
    dx = dx || 0; dy = dy || 0; dz = dz || 0;
    const R = () => Math.random() - 0.5;
    if (kind === 'hit') {
      // (dx, dy, dz: the way the blow went) a fan of pale streaks on that way, gone in a fifth of a second, and dust
      // knocked off after them
      for (let i = 0; i < 14; i++) {
        const sp = 2.6 + Math.random() * 4.2;
        add('hit', x, y, z, dx * sp + R() * 4.6, dy * sp + 0.6 + R() * 4.2, dz * sp + R() * 4.6, 0.011 + Math.random() * 0.012, 0.1 + Math.random() * 0.14, cHit);
      }
      for (let i = 0; i < 12; i++) {
        const sp = 0.8 + Math.random() * 2.4;
        add('dust', x, y, z, dx * sp + R() * 2, dy * sp + 0.8 + Math.random() * 1.6, dz * sp + R() * 2, 0.014 + Math.random() * 0.026, 0.4 + Math.random() * 0.5, cDust);
      }
    } else if (kind === 'spark' || kind === 'bigspark') {
      const n = kind === 'bigspark' ? 26 : 12;
      for (let i = 0; i < n; i++) add('spark', x, y, z, R() * 9, R() * 9 + 2, R() * 9, 0.012 + Math.random() * 0.014, 0.12 + Math.random() * 0.24, i % 2 ? cSpark : cSparkW);
    } else if (kind === 'wood') {
      for (let i = 0; i < 9; i++) add('dust', x, y, z, R() * 3.5, 1 + Math.random() * 2, R() * 3.5, 0.015 + Math.random() * 0.02, 0.4 + Math.random() * 0.4, cWood);
    } else if (kind === 'dust') {
      for (let i = 0; i < 8; i++) add('dust', x, y, z, R() * 1.6, 0.4 + Math.random(), R() * 1.6, 0.03 + Math.random() * 0.04, 0.4 + Math.random() * 0.4, cDust);
    } else if (kind === 'drip') {
      add('dust', x, y, z, R() * 0.12, -0.25 - Math.random() * 0.35, R() * 0.12, 0.009 + Math.random() * 0.006, 1.1, cDrip);
    } else if (kind === 'splash') {
      for (let i = 0; i < 10; i++) add('dust', x, y, z, R() * 2.4, 1.5 + Math.random() * 2, R() * 2.4, 0.02 + Math.random() * 0.03, 0.4 + Math.random() * 0.3, cSplash);
    } else if (kind === 'stroke') {
      // a swimmer's hand going into the water (dx, dz: how fast they are going, which the spray keeps up with a little)
      for (let i = 0; i < 7; i++) add('dust', x, y, z, dx * 0.4 + R() * 1.3, 0.7 + Math.random() * 1.3, dz * 0.4 + R() * 1.3, 0.012 + Math.random() * 0.016, 0.28 + Math.random() * 0.22, cSplash);
    } else if (kind === 'strokeOut') {
      // and coming out: drops running off it
      for (let i = 0; i < 4; i++) add('dust', x, y, z, dx * 0.5 + R() * 0.5, 0.2 + Math.random() * 0.6, dz * 0.5 + R() * 0.5, 0.009 + Math.random() * 0.008, 0.35 + Math.random() * 0.2, cSplash);
    } else if (kind === 'wade') {
      // a foot coming down into shallow water (dy: how hard, 0.35 walking to 1.6 sprinting; dx, dz: how fast they are
      // going, which the spray goes on with a little): thrown up and out all round, higher and wider the harder
      const n = Math.round(6 + 9 * dy);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, r = 0.3 + Math.random() * 0.9 * dy;
        add('dust', x + Math.cos(a) * 0.06, y, z + Math.sin(a) * 0.06, dx * 0.3 + Math.cos(a) * r, (0.9 + Math.random() * 1.6) * (0.6 + 0.5 * dy), dz * 0.3 + Math.sin(a) * r, 0.016 + Math.random() * 0.024, 0.35 + Math.random() * 0.35, cSplash);
      }
      // (and a few bigger, slower blobs of white water just round the foot)
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283; add('dust', x + Math.cos(a) * 0.08, y, z + Math.sin(a) * 0.08, dx * 0.15 + Math.cos(a) * 0.5, 0.5 + Math.random() * 0.7 * dy, dz * 0.15 + Math.sin(a) * 0.5, 0.035 + Math.random() * 0.025, 0.2 + Math.random() * 0.12, cSplash); }
    } else if (kind === 'wake') {
      // a leg pushed quickly through deeper water: spray thrown up off the front of it, ahead with them
      for (let i = 0; i < 4; i++) add('dust', x, y, z, dx * 0.7 + R() * 0.7, 0.6 + Math.random() * 1.2, dz * 0.7 + R() * 0.7, 0.014 + Math.random() * 0.018, 0.3 + Math.random() * 0.25, cSplash);
    }
  };
  FX.step = function (dt) {
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      p.vy -= (p.kind === 'spark' ? 9 : p.kind === 'hit' ? 3 : 12) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      let dead = p.life <= 0;
      if (!dead && p.vy < 0) {
        const g = W.support(p.x, p.z, p.y + 0.3);
        if (p.y < g + 0.01) dead = true;
        else if (p.wet && p.y < W.levelAt(p.x, p.z)) dead = true;      // (spray falls back into the water, not through it)
      }
      if (dead) { P[i] = P[P.length - 1]; P.pop(); }
    }
    for (let i = rings.length - 1; i >= 0; i--) if ((rings[i].life -= dt) <= 0) { rings[i] = rings[rings.length - 1]; rings.pop(); }
  };
  // ---- rings spreading over the water (FX.ring): where a foot goes in, and round legs wading through it. Each grows
  // from r0 to r1 metres, quickly at first and then slowly, fading as it goes, over `life` seconds; k: how bright it
  // starts. A thin pale band with a fainter one inside it, added onto the water (dimmer by night); the shore hides
  // what would be over dry ground. They are drawn as bands of triangles shaded across, not a picture of a ring, which
  // seen at a low angle would blur into a pale disc. When there are too many, the one nearest its end makes way.
  // FX.collar: a ring for this frame only, where a leg or the body goes through the surface.
  const NRG = 112, rings = [], collars = [], _rc = new THREE.Color();
  let rIM = null;
  FX.ring = function (x, y, z, r0, r1, life, k) {
    const r = { x, y, z, r0, r1, life, max: life, k, rot: Math.random() * 6.283 };
    if (rings.length < NRG - 16) { rings.push(r); return; }
    let j = 0;
    for (let i = 1; i < rings.length; i++) if (rings[i].life < rings[j].life) j = i;
    rings[j] = r;
  };
  FX.collar = function (x, y, z, r, k) { if (collars.length < 80) collars.push(x, y, z, r, k); };
  function buildRings(scene) {
    // (out from the middle: where each loop of corners is, as a share of the radius, and how bright it is)
    // (brighter in some places round it than others, so it reads as a ripple catching the light and not a drawn circle;
    // each is turned a different way, FX.ring's rot)
    const RAD = [0.5, 0.6, 0.7, 0.83, 0.93, 1], LUM = [0, 0.32, 0, 0, 1, 0], SEG = 28, pos = [], cl = [], idx = [];
    for (let l = 0; l < RAD.length; l++) for (let i = 0; i < SEG; i++) {
      const a = i / SEG * Math.PI * 2, v = LUM[l] * Math.min(1, Math.max(0.25, 0.6 + 0.28 * Math.sin(2 * a + 0.6) + 0.2 * Math.sin(5 * a + 2.1) + 0.12 * Math.sin(9 * a + 4)));
      pos.push(Math.cos(a) * RAD[l], 0, Math.sin(a) * RAD[l]); cl.push(v, v, v);
    }
    for (let l = 0; l < RAD.length - 1; l++) {
      if (!LUM[l] && !LUM[l + 1]) continue;
      for (let i = 0; i < SEG; i++) { const a = l * SEG + i, b = l * SEG + (i + 1) % SEG; idx.push(a, b + SEG, a + SEG, a, b, b + SEG); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx);
    rIM = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }), NRG);
    rIM.count = 0; rIM.frustumCulled = false; rIM.matrixAutoUpdate = false; rIM.renderOrder = 4; rIM.setColorAt(0, cSplash);
    scene.add(rIM);
  }
  function drawRings() {
    const L = 0.15 + 0.85 * (HK.Sky ? HK.Sky.light : 1);
    let n = 0;
    const put = (x, y, z, rad, k, rot) => {
      _m.compose(_p.set(x, y + 0.012, z), _q.setFromAxisAngle(_up, rot), _s.set(rad, 1, rad));
      rIM.setMatrixAt(n, _m); rIM.setColorAt(n++, _rc.setRGB(0.75 * k, 0.82 * k, 0.86 * k));
    };
    for (const r of rings) {
      const u = 1 - r.life / r.max, e = 1 - (1 - u) * (1 - u) * (1 - u);
      put(r.x, r.y, r.z, r.r0 + (r.r1 - r.r0) * e, r.k * (1 - u) * Math.sqrt(1 - u) * L, r.rot);
    }
    for (let i = 0; i < collars.length && n < NRG; i += 5) put(collars[i], collars[i + 1], collars[i + 2], collars[i + 3], collars[i + 4] * L, i * 1.7);
    collars.length = 0;
    rIM.count = n; rIM.instanceMatrix.needsUpdate = true;
    if (rIM.instanceColor) rIM.instanceColor.needsUpdate = true;
  }
  // (a particle w across, drawn out along the way it is going by t seconds' travel: the blur of its movement over about
  // a frame, so a fast one reads as moving, not as a dot left behind each frame)
  function streak(p, w, t) {
    const sp = Math.hypot(p.vx, p.vy, p.vz);
    if (sp < 0.05) _q.identity(); else _q.setFromUnitVectors(_up, _v.set(p.vx / sp, p.vy / sp, p.vz / sp));
    _m.compose(_p.set(p.x, p.y, p.z), _q, _s.set(w, w + sp * t, w));
  }
  FX.draw = function (zone, time) {
    let n = 0, ns = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], f = p.life / p.max;
      if (p.kind === 'spark') {
        // a thin streak, white-hot and cooling to orange through the last two thirds of its life
        if (ns >= 220) continue;
        streak(p, p.size * 0.25 * (0.6 + 0.4 * f), 0.009);
        sIM.setMatrixAt(ns, _m); sIM.setColorAt(ns++, _c.copy(p.color).lerp(cSparkO, Math.min(1, Math.max(0, (0.65 - f) / 0.6))));
      } else if (p.kind === 'hit') {
        // longer and paler than a spark, thinning away to a cool grey instead of glowing orange
        if (ns >= 220) continue;
        streak(p, p.size * 0.3 * Math.min(1, f * 1.8), 0.017);
        sIM.setMatrixAt(ns, _m); sIM.setColorAt(ns++, _c.copy(p.color).lerp(cHitE, 1 - f));
      } else if (n < NP) {
        const k = p.size * (0.4 + 0.6 * f);
        _m.makeScale(k, k, k).setPosition(p.x, p.y, p.z);
        pIM.setMatrixAt(n, _m); pIM.setColorAt(n++, p.color);
      }
    }
    pIM.count = n; sIM.count = ns;
    for (const im of [pIM, sIM]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    drawRings();
    if (zone) {
      wall.visible = zone.r < 299;
      const r = Math.max(0.3, zone.r), u = wall.material.uniforms;
      u.uZ.value.set(zone.x, zone.z, r); u.t.value = time % 10000;
      // the ground under the wall's foot, again whenever the ring has moved half a metre
      if (wall.visible && Math.abs(zone.x - wallX) + Math.abs(zone.z - wallZ) + Math.abs(r - wallR) > 0.5) {
        wallX = zone.x; wallZ = zone.z; wallR = r;
        const n = 257, NR = wallGy.length / n;
        for (let i = 0; i < n; i++) {
          const a = i / (n - 1) * Math.PI * 2, g = Math.max(W.h(zone.x + Math.cos(a) * r, zone.z + Math.sin(a) * r), W.WATER_Y - 0.3);
          for (let k = 0; k < NR; k++) wallGy[k * n + i] = g;
        }
        wall.geometry.attributes.gy.needsUpdate = true;
      }
    } else wall.visible = false;
  };
  // ---- the path a blade has just cut through the air, as a ribbon that fades in a sixth of a second
  const TRAIL_MAX = 14 * 11 * 6;
  let trailMesh = null, trailPos = null, trailCol = null, blobIM = null;
  FX.buildExtras = function (scene) {
    const g = new THREE.BufferGeometry();
    trailPos = new Float32Array(TRAIL_MAX * 3); trailCol = new Float32Array(TRAIL_MAX * 3);
    g.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
    trailMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    trailMesh.frustumCulled = false; trailMesh.renderOrder = 4;
    scene.add(trailMesh);
    // a soft dark blob under each body, for when real shadows are off
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const ctx = cv.getContext('2d'), gr = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 64, 64);
    const bg = new THREE.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
    blobIM = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 48);
    blobIM.count = 0; blobIM.frustumCulled = false; blobIM.renderOrder = 1;
    scene.add(blobIM);
  };
  FX.drawExtras = function (chars, animals, cam) {
    let o = 0;
    const put = (v, k) => { trailPos[o] = v.x; trailPos[o + 1] = v.y; trailPos[o + 2] = v.z; trailCol[o] = 0.7 * k; trailCol[o + 1] = 0.76 * k; trailCol[o + 2] = 0.86 * k; o += 3; };
    for (const c of chars) {
      const tr = c.trail;
      if (!tr || tr.length < 2 || c.hidden) continue;
      for (let i = 0; i < tr.length - 1 && o < TRAIL_MAX * 3 - 18; i++) {
        const a = tr[i], b = tr[i + 1], ka = Math.pow(Math.max(0, 1 - a.t / 0.17), 2) * 0.3, kb = Math.pow(Math.max(0, 1 - b.t / 0.17), 2) * 0.3;
        put(a.a, 0); put(a.b, ka); put(b.b, kb);
        put(a.a, 0); put(b.b, kb); put(b.a, 0);
      }
    }
    trailMesh.geometry.setDrawRange(0, o / 3);
    trailMesh.geometry.attributes.position.needsUpdate = true; trailMesh.geometry.attributes.color.needsUpdate = true;
    let n = 0;
    if (!W.shadows) {
      const blob = (e, size) => {
        if (n >= 48 || e.hidden || Math.abs(e.pos.x - cam.x) > 55 || Math.abs(e.pos.z - cam.z) > 55) return;
        const g = W.support(e.pos.x, e.pos.z, e.pos.y + 0.3), k = size * Math.max(0.4, 1 - (e.pos.y - g) * 0.25);
        _m.makeScale(k, 1, k).setPosition(e.pos.x, g + 0.03, e.pos.z);
        blobIM.setMatrixAt(n++, _m);
      };
      for (const c of chars) blob(c, c.lieK > 0.5 ? 1.6 : 0.95);
      for (const a of animals) blob(a, a.kind === 'boar' ? 1.3 : 1.1);
    }
    blobIM.count = n; blobIM.instanceMatrix.needsUpdate = true;
  };
  FX.clear = function () { P.length = 0; rings.length = 0; collars.length = 0; };
  HK.on('fx', FX.burst);
})();
