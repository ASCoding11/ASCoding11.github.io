/* Slickwater: the renderer, the scene, the sun and sky, and the shared materials. Written the r128 way on the
   site's r187 build (lib/three/README.md). One drawing path: SW.R.draw(). */
(function () {
  'use strict';
  const SW = window.SW, R = SW.R = { calls: 0, tris: 0 };
  const mats = {};
  /* A shared flat-shaded material for one palette colour. Use these (or SW.R.vc for merged, vertex-coloured
     geometry) and never make a material per object: every new material is another draw call and shader. */
  R.mat = (key, opts) => {
    const id = key + (opts ? JSON.stringify(opts) : '');
    if (!mats[id]) mats[id] = new THREE.MeshLambertMaterial(Object.assign({ color: SW.lin(SW.PAL[key] || key), flatShading: true }, opts || {}));
    return mats[id];
  };
  R.init = (canvas) => {
    const q = SW.settings.quality;
    SW.low = SW.params.has('low') || q === 'low' || (q === 'auto' && SW.touch);
    const r = R.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !SW.low, powerPreference: 'high-performance' });
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = !SW.low; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const sc = R.scene = new THREE.Scene();
    sc.background = SW.lin(SW.PAL.sky); sc.fog = new THREE.FogExp2(SW.lin(SW.PAL.sky).getHex()   /* the sky's own colour, so far things fade into it with no seam at the horizon */, SW.TUNING.stream.fog);
    R.camera = new THREE.PerspectiveCamera(SW.TUNING.cam.fov, 1, 0.15, 900); R.camera.position.set(SW.city.start.x, 30, SW.city.start.z - 40);
    sc.add(new THREE.HemisphereLight(SW.lin(SW.PAL.fill).getHex(), SW.lin(SW.PAL.sand).getHex(), 0.62));
    const sun = R.sun = new THREE.DirectionalLight(SW.lin(SW.PAL.sun).getHex(), 0.95);
    R.sunDir = new THREE.Vector3(-0.45, 0.78, -0.42).normalize();
    sun.castShadow = !SW.low; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    const c = sun.shadow.camera; c.left = c.bottom = -60; c.right = c.top = 60; c.near = 1; c.far = 260; c.updateProjectionMatrix();
    sc.add(sun); sc.add(sun.target);
    /* merged, vertex-coloured static geometry (a chunk of city) draws with this one material: colours are written
       into the 'color' attribute as linear values (SW.lin) */
    R.vc = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    R.resize(); window.addEventListener('resize', R.resize);
  };
  R.resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, SW.low ? 1 : 1.5)); R.renderer.setSize(w, h, false);
    R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
  };
  /* The sun's shadow follows a point (the player), snapped to shadow texels so shadows do not swim. */
  R.follow = (x, z) => {
    const s = 120 / 2048, sx = Math.round(x / s) * s, sz = Math.round(z / s) * s;
    R.sun.target.position.set(sx, 0, sz); R.sun.position.set(sx + R.sunDir.x * 140, R.sunDir.y * 140, sz + R.sunDir.z * 140); R.sun.target.updateMatrixWorld();
  };
  R.draw = () => { R.renderer.render(R.scene, R.camera); const i = R.renderer.info.render; R.calls = i.calls; R.tris = i.triangles; };
})();
