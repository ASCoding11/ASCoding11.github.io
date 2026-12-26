/* WWII: Ironwing world: the hub the rest of the picture hangs from. It owns the quality tiers (the series' numbers), the
   uniforms every shader shares (W.U), the scene, camera, sun and fill light, a fixed pool of point lights, and the
   mission's own root (W.world). The parts live in their own files and add themselves to W:
     sky.js      the moods (time of day and weather), the baked sky, the haze every surface fades into
     clouds.js   the cloud layer: a weather map and a block of noise, marched on the graphics card, mirrored in JS
     ocean.js    the sea: ONE wave function written twice (JS waveAt and GLSL), so ships float on what is drawn
     terrain.js  islands: baked height fields, their textures, trees
     weather.js  rain past the camera, lightning
     render.js   the frame: scene -> clouds -> effects -> bloom -> the one tone-map and grade
   Colours are authored in sRGB and converted once with IW.lin (the page runs three.js without colour management);
   every material made here is marked userData.linear. Light is on one scale everywhere: a white card in full sun
   reads sunCol x sunI (about 2.5 to 3), the blue of the sky about 0.2 to 0.5, and render.js sets the exposure. */
(function () {
  'use strict';
  const W = IW.world = {};
  const lin = IW.lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  /* pr: pixel ratio cap; msaa: samples of the scene target; shadow: sun shadow map size (0 = none); lights: pooled
     point lights; bloom: levels of the bloom chain; cloud: the march (res: its share of the picture's width and
     height, steps: samples along a ray, light: samples toward the sun, grow: how fast steps lengthen with distance);
     rings/seg: the sea's mesh; field: an island's height grid; mesh: its drawn grid; tex: its texture size */
  W.QUALITY = [
    { name: 'low', pr: 0.85, msaa: 0, shadow: 0, lights: 3, bloom: 4, cloud: { res: 0.25, steps: 28, light: 2, grow: 0.14 }, rings: 56, seg: 96, field: 257, mesh: 128, tex: 256, veg: 0.4, vegShadow: false, noise: 48, weather: 256 },
    { name: 'medium', pr: 1, msaa: 2, shadow: 1024, lights: 5, bloom: 5, cloud: { res: 1 / 3, steps: 44, light: 3, grow: 0.095 }, rings: 72, seg: 128, field: 385, mesh: 192, tex: 512, veg: 0.6, vegShadow: false, noise: 64, weather: 512 },
    { name: 'high', pr: 1.5, msaa: 4, shadow: 2048, lights: 6, bloom: 5, cloud: { res: 0.5, steps: 64, light: 4, grow: 0.07 }, rings: 88, seg: 160, field: 513, mesh: 256, tex: 512, veg: 0.8, vegShadow: true, noise: 64, weather: 512 }
  ];
  W.time = 0;
  const V2 = THREE.Vector2, V3 = THREE.Vector3, V4 = THREE.Vector4, C = THREE.Color;
  /* every shader's shared numbers. A material gets them by reference (W.shared, or the hook in installChunks), so
     setting .value here reaches all of them. */
  W.U = {
    uTime: { value: 0 }, uWaveK: { value: 0.6 },
    uSunDir: { value: new V3(0, 1, 0) }, uSunCol: { value: new C(1, 1, 1) },          // the light's direction and what a white card facing it reads
    uZen: { value: new C() }, uHor: { value: new C() }, uGround: { value: new C() },   // the sky overhead, at the horizon, and the sea's far colour (read from the baked sky)
    uAmb: { value: new C() },                                                          // what the whole sky gives a matte surface facing up (the fill light plus the reflection map's share): trees and foam are lit by it
    tSky: { value: null }, uSkyP: { value: new V4(0, 1, 0, 0) },                       // sky.js
    uFogP: { value: new V4(3e-5, 1 / 1500, 0.2, 0) }, uFogK: { value: new V3(0.85, 1, 1.2) },
    tWeather: { value: null }, tNoise: { value: null },                                // clouds.js
    uCloudA: { value: new V4(900, 2600, 1 / 38400, 0.04) }, uCloudB: { value: new V4(0, 0, 1 / 5200, 0.3) },
    uCloudC: { value: new V4(0, 0, 0, 1) }, uCloudLit: { value: new C(1, 1, 1) }, uCloudTop: { value: new C() }, uCloudBot: { value: new C() }, uCloudUnder: { value: new C() },
    uBolt: { value: new V4(0, 0, 0, 0) }, uBoltCol: { value: new C(0.75, 0.82, 1) },
    tCloud: { value: null }, tCloudI: { value: null },                                 // render.js: this frame's marched cloud (its light and what shows through; how far away it lies)
    uView: { value: new V4(1, 1, 0, 0) },                                              // xy: 1 / the picture's width and height; zw: the cloud picture's offset (z 0: no cloud layer)
    tLin: { value: null },                                                             // the scene's depth as distances (for effects)
    uEmis: { value: 2.6 }                                                              // how bright things that give their own light are (fire, tracers), on the scene's scale
  };
  W.shared = extra => Object.assign({}, W.U, extra || {});
  // pieces of shader text the parts share (sky.js: atmo, light; clouds.js: cloudU, shadow, over; ocean.js: wave)
  W.GLSL = { depth: 'uniform sampler2D tLin; float iwSceneZ(vec2 uv){ vec2 d = texture2D(tLin, uv).rg; return (d.r + d.g) * 32.0; }' };      // the scene's depth, as render.js packs it (m)

  // ---------------------------------------------------------------- init
  W.init = function (canvas) {
    const q = W.Q = W.QUALITY[IW.S.quality | 0];
    IW.R.init(canvas);
    const r = W.renderer = IW.R.renderer;
    W.scene = new THREE.Scene();
    W.camera = new THREE.PerspectiveCamera(IW.TUNING.cam.fov, innerWidth / innerHeight, 3, 40000);   // chase camera only: a 3 m near plane keeps far shorelines from z-fighting
    W.scene.add(W.camera);
    W.scene.fog = new THREE.FogExp2(0xffffff, 0.00004);   // only switches the haze on in every material: the look comes from sky.js (W.GLSL.atmo), not from these numbers
    const sun = W.sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.castShadow = q.shadow > 0;
    if (q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); const c = sun.shadow.camera; c.left = c.bottom = -80; c.right = c.top = 80; c.near = 10; c.far = 900; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; }
    W.scene.add(sun); W.scene.add(sun.target);
    W.hemi = new THREE.HemisphereLight(0xffffff, 0x223344, 0.3); W.scene.add(W.hemi);
    // fixed pool of point lights (never changes size at run time: that would recompile every shader)
    W.lights = [];
    for (let i = 0; i < q.lights; i++) { const l = new THREE.PointLight(0xffaa55, 0, 160, 2); l.position.set(0, -9999, 0); W.scene.add(l); W.lights.push({ l, t: 0, T: 1, i0: 0 }); }
    for (const l of [sun, W.hemi].concat(W.lights.map(L => L.l))) l.layers.enableAll();   // the after-cloud layer (render.js) is lit too
    installChunks();
    IW.sky.init(); IW.clouds.init(); IW.ocean.init();
    W.world = new THREE.Group(); W.scene.add(W.world);
    IW.weather.init();
    addEventListener('resize', W.resize); W.resize();
    // the graphics card can be reset under a running page (a driver update, a laptop waking): three.js puts back everything it holds a
    // copy of, but the sky, its reflections and the pictures of far trees were painted on the card and have to be painted again
    let gone = 0;
    // (W.lost: nothing moves and Resume waits until there is a picture again: main.js. The five seconds count only while somebody is looking at the page)
    let sat = 0; const sorry = () => { if (!W.lost) return; sat = document.hidden ? 0 : sat + 1; if (sat < 6) { gone = setTimeout(sorry, 1000); return; } IW.err(IW.t('The graphics stopped. Your progress is saved: reload the page to carry on.')); const b = document.createElement('button'); b.className = 'again'; b.textContent = IW.t('Reload'); b.onclick = () => location.reload(); IW.$('err').appendChild(b); };
    canvas.addEventListener('webglcontextlost', () => { W.lost = true; IW.emit('gfxlost'); clearTimeout(gone); sat = 0; sorry(); });
    canvas.addEventListener('webglcontextrestored', () => { W.lost = false; IW.emit('gfxback'); clearTimeout(gone); const e = IW.$('err'); e.hidden = true; e.textContent = ''; IW.sky.rebake(); IW.terrain.repaint(); });
  };
  /* The haze, the cloud and the clouds' shadows go into three's own materials through its shader chunks, once, before
     anything is compiled: every material with fog on fades into the baked sky by distance and height (W.GLSL.atmo),
     then takes its share of the cloud lying in front of it (W.GLSL.over), and the sun on standard materials dims
     under a cloud (W.GLSL.shadow). Doing it in the material, not as a pass over the finished picture, is what keeps
     anti-aliased edges right: each surface on a pixel carries its own haze and cloud. The hook hands each compiled
     shader the shared uniforms those need. */
  function installChunks() {
    const K = THREE.ShaderChunk, G = W.GLSL;
    K.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying vec3 vIwW;\n#endif';
    K.fog_vertex = '#ifdef USE_FOG\n\tvIwW = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
    K.fog_pars_fragment = '#ifdef USE_FOG\n\tvarying vec3 vIwW;\n' + G.atmo + G.over + '\n#endif';
    K.fog_fragment = '#ifdef USE_FOG\n\tgl_FragColor.rgb = iwCloudOver(iwHaze(gl_FragColor.rgb, cameraPosition, vIwW), distance(cameraPosition, vIwW));\n#endif';
    const a = 'light.color = directionalLight.color * PI;';
    if (K.lights_pars_begin.includes(a)) {
      K.lights_pars_begin = '#if defined( STANDARD ) && defined( USE_FOG )\n' + G.shadow +
        '\nfloat iwSunK = 1.0;\nfloat iwSunVis(){ return iwSunK * iwCloudShadow(cameraPosition + transpose(mat3(viewMatrix)) * (-vViewPosition)); }\n#else\nfloat iwSunVis(){ return 1.0; }\n#endif\n' +
        K.lights_pars_begin.replace(a, 'light.color = directionalLight.color * PI * iwSunVis();');
    } else console.warn('WWII: Ironwing: cloud shadows on models are off (three changed its light code)');
    const names = ['tSky', 'uSkyP', 'uFogP', 'uFogK', 'uSunDir', 'uSunCol', 'tWeather', 'uCloudA', 'uCloudB', 'uCloudC', 'tCloud', 'tCloudI', 'uView', 'uZen', 'uHor', 'uAmb'];
    THREE.Material.prototype.onBeforeCompile = function (sh) { for (const n of names) if (!sh.uniforms[n]) sh.uniforms[n] = W.U[n]; };
  }
  W.resize = function () {
    IW.R.resize();
    W.camera.aspect = innerWidth / innerHeight; W.camera.updateProjectionMatrix();
    IW.hud && IW.hud.resize && IW.hud.resize();
  };

  // ---------------------------------------------------------------- moods
  W.setMood = function (name, over) {
    const base = W.MOODS[name] || W.MOODS.morning;
    const m = W.mood = over ? IW.sky.merge(base, over) : base; W.moodName = name;
    IW.sky.set(m);          // sun, sky, haze, lights, the grade
    IW.clouds.set(m, name); // the weather
    IW.weather.set(m);      // rain and lightning
    IW.ocean.set(m);
    IW.sky.env();           // what metal and glass reflect: the sky, the sea and the cloud cover, baked once per mood
  };
  W.setBrightness = b => { IW.R.bright = b; };

  // ---------------------------------------------------------------- per-mission world root
  W.reset = function () {
    if (W.world.parent) W.scene.remove(W.world);
    W.world.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.userData.dispose) o.userData.dispose(); });
    W.world = new THREE.Group(); W.scene.add(W.world);
    IW.terrain.reset();
    for (const L of W.lights) { L.t = L.T; L.l.intensity = 0; }
  };

  // ---------------------------------------------------------------- point light pool
  // power: what a white card a few metres away reads, on the scene's scale (full sun is about 2.7); it fades to nothing at range
  W.flash = function (pos, color, power, dur, range) {
    let best = W.lights[0]; for (const L of W.lights) { if (L.t >= L.T) { best = L; break; } if (L.T - L.t < best.T - best.t) best = L; }
    if (!best) return;
    best.l.position.copy(pos); best.l.color.copy(color); best.l.distance = range || 220; best.i0 = power * W.U.uEmis.value / 2.6; best.t = 0; best.T = dur;
  };

  // ---------------------------------------------------------------- per frame
  W.frame = function (dt, focus) {
    W.time += dt; W.U.uTime.value = W.time;
    const cam = W.camera.position;
    for (const L of W.lights) { if (L.t < L.T) { L.t += dt; const k = 1 - L.t / L.T; L.l.intensity = L.i0 * k * k; } else L.l.intensity = 0; }
    if (W.sun.castShadow && focus) {
      // the shadow box follows what the camera looks at, snapped to its texels so shadows do not swim
      const S = 80, px = 2 * S / W.Q.shadow;
      const f = focus.clone(); f.x = Math.round(f.x / px) * px; f.z = Math.round(f.z / px) * px;
      W.sun.target.position.copy(f); W.sun.position.copy(f).addScaledVector(W.sunDir, 400);
    }
    IW.sky.frame(dt, cam); IW.clouds.frame(dt, cam); IW.ocean.frame(dt, cam); IW.terrain.frame(dt, cam); IW.weather.frame(dt, cam);
  };
  W.draw = function (dt) { IW.R.render(dt); };
  // build every shader the mission can need now (behind the loading screen), not as a hitch on the first explosion
  W.warmShaders = function () {
    const hidden = []; W.scene.traverse(o => { if (!o.visible && o.userData.warm) { hidden.push(o); o.visible = true; } });
    try { IW.R.warm(); } catch (e) { console.warn(e); }
    hidden.forEach(o => { o.visible = false; });
  };
  W.setQuality = function (qi) {
    // resolution changes now; anti-aliasing, shadows, lights, clouds and detail follow on the next page load
    IW.S.quality = qi; IW.persist();
    IW.R.setScale(W.QUALITY[qi].pr); W.resize();
  };
})();
