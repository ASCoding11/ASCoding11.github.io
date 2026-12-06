/*
 * Hemlock: effects. Blood, sparks and wood chips are small instanced particles; blood that lands leaves a stain on
 * the ground for a while. With "Blood" off in Settings, hits throw grey dust instead and leave no stains.
 * Also the fog wall: the pale ring that closes in on the arena.
 */
(function () {
  'use strict';
  const HK = window.HK, W = HK.World, col = HK.col;
  const FX = HK.FX = {};
  const NP = 520, ND = 110;
  let pIM, sIM, dIM, wall;
  const P = [];                 // live particles
  const decals = [];
  let decalI = 0;
  const cBlood = col(0x8f0f12), cBloodD = col(0x5e0a0c), cDust = col(0x9a948a), cWood = col(0x8a6a44), cSpark = new THREE.Color(1, 0.86, 0.5), cSparkW = new THREE.Color(1, 1, 0.92), cDrip = col(0xc9dde4);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

  FX.build = function (scene) {
    const g = new THREE.IcosahedronGeometry(1, 0);
    pIM = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), NP);
    sIM = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 220);
    const dg = new THREE.CircleGeometry(1, 10);
    dg.rotateX(-Math.PI / 2);
    dIM = new THREE.InstancedMesh(dg, new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), ND);
    for (const im of [pIM, sIM, dIM]) { im.count = 0; im.frustumCulled = false; im.matrixAutoUpdate = false; im.setColorAt(0, cBlood); scene.add(im); }
    dIM.receiveShadow = true;
    // the fog wall
    const wm = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false,
      uniforms: { t: { value: 0 }, c: { value: col(0xd9e2e6) }, night: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying float vY; void main(){ vUv = uv; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float t; uniform vec3 c; uniform float night; varying vec2 vUv; varying float vY;',
        'void main(){',
        '  float band = 0.5 + 0.5 * sin(vUv.x * 900.0 + t * 0.6 + sin(vY * 6.0 + t) * 1.5);',
        '  float a = (0.30 + 0.16 * band) * smoothstep(1.0, 0.25, vY) * smoothstep(-0.02, 0.06, vY);',
        '  gl_FragColor = vec4(c * mix(1.0, 0.35, night), a);',
        '}'].join('\n')
    });
    const cg = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true);
    cg.translate(0, 0.5, 0);
    wall = FX.wall = new THREE.Mesh(cg, wm);
    wall.frustumCulled = false; wall.renderOrder = 5;
    scene.add(wall);
  };

  function add(kind, x, y, z, vx, vy, vz, size, life, color) {
    if (P.length >= NP + 200) return;
    P.push({ kind, x, y, z, vx, vy, vz, size, life, max: life, color });
  }
  FX.burst = function (kind, x, y, z, dx, dy, dz) {
    dx = dx || 0; dy = dy || 0; dz = dz || 0;
    const R = () => Math.random() - 0.5;
    if (kind === 'blood') {
      const dust = !HK.settings.blood;
      for (let i = 0; i < 16; i++) {
        const sp = 1 + Math.random() * 3.2;
        add(dust ? 'dust' : 'blood', x, y, z, dx * sp + R() * 2.6, dy * sp + 1 + Math.random() * 2.2, dz * sp + R() * 2.6, 0.016 + Math.random() * 0.03, 0.5 + Math.random() * 0.6, dust ? cDust : (i % 3 ? cBlood : cBloodD));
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
      for (let i = 0; i < 10; i++) add('dust', x, y, z, R() * 2.4, 1.5 + Math.random() * 2, R() * 2.4, 0.02 + Math.random() * 0.03, 0.4 + Math.random() * 0.3, col(0xbfd6de));
    }
  };
  function stain(x, y, z, size) {
    const d = { x, y, z, size, born: performance.now() };
    W.normal(x, z, _n);
    d.nx = _n.x; d.ny = _n.y; d.nz = _n.z;
    if (decals.length < ND) decals.push(d); else { decals[decalI] = d; decalI = (decalI + 1) % ND; }
  }
  FX.step = function (dt) {
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      p.vy -= (p.kind === 'spark' ? 9 : 12) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      let dead = p.life <= 0;
      if (!dead && p.vy < 0) {
        const g = W.support(p.x, p.z, p.y + 0.3);
        if (p.y < g + 0.01) { dead = true; if (p.kind === 'blood' && Math.random() < 0.55) stain(p.x, g + 0.012, p.z, 0.05 + Math.random() * 0.13); }
      }
      if (dead) { P[i] = P[P.length - 1]; P.pop(); }
    }
  };
  FX.draw = function (zone, time) {
    let n = 0, ns = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], k = p.size * (0.4 + 0.6 * p.life / p.max);
      _m.makeScale(k, k, k).setPosition(p.x, p.y, p.z);
      if (p.kind === 'spark') { if (ns < 220) { sIM.setMatrixAt(ns, _m); sIM.setColorAt(ns++, p.color); } }
      else if (n < NP) { pIM.setMatrixAt(n, _m); pIM.setColorAt(n++, p.color); }
    }
    pIM.count = n; sIM.count = ns;
    pIM.instanceMatrix.needsUpdate = true; sIM.instanceMatrix.needsUpdate = true;
    if (pIM.instanceColor) pIM.instanceColor.needsUpdate = true;
    if (sIM.instanceColor) sIM.instanceColor.needsUpdate = true;
    const now = performance.now();
    let nd = 0;
    for (let i = 0; i < decals.length; i++) {
      const d = decals[i], age = (now - d.born) / 1000;
      if (age > 70) continue;
      const k = d.size * Math.min(1, age * 6) * (age > 55 ? 1 - (age - 55) / 15 : 1);
      _n.set(d.nx, d.ny, d.nz); _q.setFromUnitVectors(_up, _n);
      _m.compose(_p.set(d.x, d.y, d.z), _q, _s.set(k, 1, k));
      dIM.setMatrixAt(nd, _m); dIM.setColorAt(nd++, cBloodD);
    }
    dIM.count = nd; dIM.instanceMatrix.needsUpdate = true;
    if (dIM.instanceColor) dIM.instanceColor.needsUpdate = true;
    if (zone) {
      wall.visible = zone.r < 299;
      wall.position.set(zone.x, -10, zone.z);
      wall.scale.set(Math.max(0.3, zone.r), 110, Math.max(0.3, zone.r));
      wall.material.uniforms.t.value = time;
      wall.material.uniforms.night.value = HK.Sky.night;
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
  FX.clear = function () { P.length = 0; decals.length = 0; decalI = 0; };
  HK.on('fx', FX.burst);
})();
