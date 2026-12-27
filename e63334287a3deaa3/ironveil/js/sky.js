/* WWII: Frontline: the sky and the light. One shader on a big sphere paints the whole sky: storm cloud from warped
   noise, a break in the cloud around a low moon (or sun) with bright edges, the orange glow of a burning town on the
   horizon, lightning inside the cloud. The same shader (without the disc) is captured once as the environment map,
   so every wet surface reflects the real sky. One directional light (the moon, or the rising sun) casts the shadows.
   A mission picks a mood (`mood: 'dawn'` in its file; night if it says nothing): every colour the sky, the light and
   the fog use, how much rain falls and whether there is lightning. To add a mood, add an entry to MOODS.
   Since December 2026 a mood also says how the world has weathered (tex.js, ground.js): wet (rain wetness: until then
   every map was soaked, dawn and dusk too), dust, snow (cover on everything that faces up, and on the ground), grime,
   fade (sun-faded colour), spec (how much sky the world reflects; three's full amount made dry walls glossy), roomAmb
   (how much light reaches a dark room behind a window), and what the air carries (weather.js): snowfall, ash, the wind
   (x, y, z, metres a second). A wintry mood has its own cold colours: there is no separate colour grade. */
(function () {
  'use strict';
  const MO = window.MO, K = MO.sky = {};
  const MOODS = K.MOODS = {
    // missions 1 and 4: a storm at night, a low moon in a break in the cloud. Wet, but a gloss, not a mirror
    night: { sun: [0.42, 0.30, -0.86], light: [0.62, 0.74, 1.0], lightI: 1.15, hemiSky: [0.10, 0.14, 0.24], hemiGnd: [0.03, 0.028, 0.025], hemiI: 0.8, fog: [0.028, 0.040, 0.062], fogD: 0.0105, env: 1.5,
      zen: [0.008, 0.013, 0.027], hor: [0.034, 0.048, 0.072], cloudA: [0.010, 0.014, 0.024], cloudB: [0.085, 0.11, 0.165], rim: [0.55, 0.66, 0.9], halo: [0.7, 0.82, 1.0], disc: 1, fire: 1, band: [0, 0, 0], fig: [0.15, 0.16, 0.19], far: 12, exp: 1.15, lift: 1.3,
      below: [0.004, 0.005, 0.007], cover: 0, storm: true, rain: 1, rainVol: 1,
      wet: 0.62, dust: 0.3, snow: 0, grime: 1, fade: 0.2, spec: 0.55, roomAmb: 0.05, ash: 0.35, wind: [2.6, 0, 0.9] },
    // missions 6 and 8: a dry night after the rain, the cloud breaking up round a low moon; damp, dusty where it has dried
    clear: { sun: [0.42, 0.30, -0.86], light: [0.62, 0.74, 1.0], lightI: 1.15, hemiSky: [0.10, 0.14, 0.24], hemiGnd: [0.035, 0.032, 0.028], hemiI: 0.8, fog: [0.03, 0.04, 0.058], fogD: 0.0115, env: 1.35,
      zen: [0.008, 0.013, 0.027], hor: [0.036, 0.048, 0.07], cloudA: [0.010, 0.014, 0.024], cloudB: [0.085, 0.11, 0.165], rim: [0.55, 0.66, 0.9], halo: [0.7, 0.82, 1.0], disc: 1, fire: 1, band: [0, 0, 0], fig: [0.15, 0.16, 0.19], far: 14, exp: 1.15, lift: 1.3,
      below: [0.004, 0.005, 0.007], cover: -0.04, storm: false, rain: 0, rainVol: 0.18,
      wet: 0.14, dust: 0.65, snow: 0, grime: 1, fade: 0.24, spec: 0.5, roomAmb: 0.05, ash: 0.7, wind: [1.8, 0, 0.7] },
    // mission 2: winter. A snowstorm at night: low cloud lit from below, snow driven on a strong wind, everything under it
    // white but what is roofed, a cold blue light, the floodlights catching every flake. Since the second pass (December
    // 2026) the snow is a cold grey-blue under the moon and its shadows deep blue, not a white sheet lit evenly from all
    // round: a stronger moon, less light from the sky and the ground, a darker snow
    snow: { sun: [0.38, 0.46, -0.8], light: [0.58, 0.7, 1.0], lightI: 0.8, hemiSky: [0.085, 0.11, 0.18], hemiGnd: [0.04, 0.046, 0.06], hemiI: 0.72, fog: [0.042, 0.052, 0.074], fogD: 0.02, env: 0.85,
      zen: [0.014, 0.019, 0.03], hor: [0.055, 0.066, 0.088], cloudA: [0.022, 0.028, 0.042], cloudB: [0.095, 0.115, 0.155], rim: [0.25, 0.32, 0.46], halo: [0.35, 0.45, 0.65], disc: 0, fire: 0.25, band: [0, 0, 0], fig: [0.15, 0.17, 0.21], far: 5, exp: 0.92, lift: 1.1,
      below: [0.012, 0.014, 0.019], cover: 0.28, storm: false, rain: 0, rainVol: 0.24,
      wet: 0, dust: 0.05, snow: 1, snowC: [0.235, 0.275, 0.365], grime: 0.8, fade: 0.12, spec: 0.4, roomAmb: 0.06, snowfall: 1, ash: 0, wind: [8.5, 0, 2.6] },
    // mission 3: first light under broken cloud, the sun just up in the east, the rain easing to drizzle, mist on the river
    dawn: { cool: 0.5, sun: [0.93, 0.21, -0.3], light: [1.0, 0.76, 0.56], lightI: 1.3, hemiSky: [0.24, 0.29, 0.38], hemiGnd: [0.075, 0.066, 0.056], hemiI: 0.95, fog: [0.105, 0.118, 0.142], fogD: 0.0125, env: 1.25,
      zen: [0.05, 0.078, 0.13], hor: [0.17, 0.18, 0.21], cloudA: [0.032, 0.038, 0.055], cloudB: [0.34, 0.27, 0.27], rim: [1.3, 0.75, 0.42], halo: [1.0, 0.7, 0.42], disc: 0.7, fire: 0.35, band: [0.9, 0.5, 0.24], fig: [0.15, 0.12, 0.09], far: 17, exp: 1.3,
      below: [0.02, 0.022, 0.026], cover: 0.05, storm: false, rain: 0.35, rainVol: 0.6,
      wet: 0.3, dust: 0.55, snow: 0, grime: 1, fade: 0.26, spec: 0.6, roomAmb: 0.16, ash: 0.5, wind: [1.6, 0, 0.6] },
    // mission 5: the evening after, the sun just down behind the roofs in the north-west, the cloud breaking up red and the
    // last of the shower blowing through
    dusk: { cool: 0.5, sun: [-0.82, 0.1, -0.56], light: [1.0, 0.6, 0.4], lightI: 1.1, hemiSky: [0.18, 0.2, 0.32], hemiGnd: [0.06, 0.05, 0.045], hemiI: 0.9, fog: [0.09, 0.095, 0.125], fogD: 0.011, env: 1.3,
      zen: [0.03, 0.045, 0.1], hor: [0.2, 0.15, 0.17], cloudA: [0.03, 0.03, 0.045], cloudB: [0.38, 0.24, 0.22], rim: [1.4, 0.65, 0.35], halo: [1.0, 0.6, 0.35], disc: 0.6, fire: 0.3, band: [1.0, 0.45, 0.2], fig: [0.85, 0.66, 0.56], far: 3.1, exp: 1.25, lift: 1.25,
      below: [0.016, 0.016, 0.02], cover: 0.1, storm: false, rain: 0.15, rainVol: 0.45,
      wet: 0.16, dust: 0.65, snow: 0, grime: 1, fade: 0.28, spec: 0.6, roomAmb: 0.1, ash: 0.6, wind: [1.4, 0, -0.8] }
  };
  /* A light of its own for each mission (23 December 2026; four of the eight shared two nights before, and looked alike): made
     from the moods above. A mission names one as `light` when Warzone reads its `mood` as well (Night Drop), else as `mood` */
  const like = (k, o) => Object.assign({}, MOODS[k], o);
  /* fig in these night missions was a third to a fifth of this until 25 December 2026: in nearly half of all views of a man in plain sight at 10 to 30 m he was as dark
     as what stood behind him, and shot at you unseen (tests/seen.js). far (Low's own share, on top) went down by as much, so Low is as it was at a distance */
  // mission 1: the storm, with more of the sky's own light in the shadows
  MOODS.storm = like('night', { hemiSky: [0.13, 0.18, 0.3], hemiGnd: [0.04, 0.038, 0.036], hemiI: 1.0, fig: [1.05, 1.12, 1.3], far: 2.4 });
  // mission 3: 01:20, a town on fire behind the yard. A black night, the glow low on the horizon and on the underside of the smoke,
  // no moon and no disc of any kind (until 23 December 2026 the whole sky was orange with a pale round glow in it, and it read as a
  // sunset). What you play by is the ground's own light: enough of it, cold from above and warm from the fire's side, to see a man
  MOODS.fire = like('clear', { sun: [-0.74, 0.24, -0.63], light: [1.0, 0.58, 0.32], lightI: 0.9, hemiSky: [0.15, 0.17, 0.26], hemiGnd: [0.07, 0.05, 0.038], hemiI: 1.35, fog: [0.034, 0.028, 0.034], fogD: 0.0115, env: 1.35,
    zen: [0.006, 0.008, 0.016], hor: [0.020, 0.017, 0.022], cloudA: [0.007, 0.008, 0.013], cloudB: [0.030, 0.017, 0.016], rim: [0.015, 0.006, 0.003], halo: [0, 0, 0], disc: 0, fire: 0.6, band: [0.035, 0.011, 0.003], below: [0.008, 0.006, 0.006], fig: [1.2, 0.9, 0.65], far: 4.7, cover: 0.1, ash: 1, dust: 0.75, wet: 0.2 });
  // mission 5: the hour before sunrise over the sea. No moon and no hard shadows: a pale green east, mist off the water
  MOODS.sea = like('clear', { sun: [0.8, 0.3, -0.5], light: [0.62, 0.86, 0.9], lightI: 0.85, hemiSky: [0.17, 0.27, 0.32], hemiGnd: [0.055, 0.065, 0.062], hemiI: 1.05, fog: [0.07, 0.104, 0.114], fogD: 0.0115, env: 1.3,
    zen: [0.022, 0.045, 0.07], hor: [0.13, 0.19, 0.2], cloudA: [0.026, 0.042, 0.052], cloudB: [0.16, 0.23, 0.25], rim: [0.45, 0.7, 0.66], halo: [0.35, 0.55, 0.5], disc: 0, fire: 0.2, band: [0.36, 0.62, 0.5], below: [0.012, 0.018, 0.02], fig: [0.66, 0.76, 0.78], cover: 0.02, ash: 0.2 });
  // mission 6: a grey morning, the cloud down on the roofs. Flat light, no sun, fog at the ends of the roads
  MOODS.grey = like('dawn', { sun: [0.5, 0.62, -0.5], light: [0.86, 0.92, 1.0], lightI: 0.85, hemiSky: [0.36, 0.39, 0.42], hemiGnd: [0.11, 0.108, 0.1], hemiI: 1.15, fog: [0.21, 0.225, 0.235], fogD: 0.0165,
    zen: [0.17, 0.185, 0.2], hor: [0.24, 0.255, 0.265], cloudA: [0.13, 0.142, 0.155], cloudB: [0.28, 0.3, 0.31], rim: [0.2, 0.22, 0.24], halo: [0.12, 0.13, 0.14], disc: 0, fire: 0.1, band: [0.03, 0.03, 0.03], below: [0.05, 0.053, 0.056], cover: 0.34, rain: 0.2, rainVol: 0.35, wet: 0.45 });
  // mission 7: a full moon high in a clear sky. Silver on everything it reaches and hard shadows to keep to
  MOODS.moon = like('clear', { sun: [0.46, 0.66, -0.6], light: [0.74, 0.84, 1.0], lightI: 1.75, hemiSky: [0.12, 0.17, 0.27], hemiGnd: [0.05, 0.054, 0.056], hemiI: 0.95, fog: [0.042, 0.058, 0.082], fogD: 0.0075, env: 1.4,
    fig: [0.8, 0.9, 1.05], far: 2.6, zen: [0.012, 0.022, 0.05], hor: [0.055, 0.08, 0.12], fire: 0, cover: -0.3, ash: 0.1, dust: 0.4 });
  // mission 8: the snow, a little lighter
  MOODS.blizzard = like('snow', { lightI: 0.95, hemiI: 0.9, exp: 1.05 });
  K.moonDir = new THREE.Vector3(); K.fogColor = new THREE.Color();
  const FRAG = `precision highp float; varying vec3 vDir; uniform vec3 uMoon; uniform float uTime; uniform float uFlash; uniform float uEnv;
    uniform vec3 uZen, uHor, uCloudA, uCloudB, uRim, uHalo, uBand, uBelow; uniform float uDisc, uFire, uCover;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
    void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0), md = max(dot(d, uMoon), 0.0);
      vec3 col = mix(uHor, uZen, pow(h, 0.45));
      vec2 p = d.xz / (abs(d.y) + 0.14) * 1.1 + uTime * 0.006 * vec2(1.0, 0.35);
      vec2 w = vec2(fbm(p * 1.7), fbm(p * 1.7 + 5.2));
      float c = fbm(p + 0.7 * w), gap = smoothstep(0.85, 0.15, distance(d, uMoon));
      float dens = smoothstep(0.34 + uCover + 0.22 * gap, 0.7 + uCover + 0.12 * gap, c);
      float c2 = fbm(p + 0.7 * w + uMoon.xz * 0.22), shade = clamp((c - c2) * 3.5 + 0.45, 0.0, 1.0);
      vec3 cl = mix(uCloudA, uCloudB, shade * (0.22 + pow(md, 3.0) * 1.9));
      cl += uRim * pow(md, 14.0) * (1.0 - dens) * 0.55;
      cl += uFlash * vec3(0.5, 0.6, 0.9) * smoothstep(0.3, 0.9, fbm(p * 0.6 + 3.0));
      col = mix(col, cl, dens * smoothstep(-0.02, 0.1, d.y));
      col += uHalo * (pow(md, 260.0) * 1.4 + pow(md, 26.0) * 0.14) * (1.0 - 0.85 * dens);
      col += smoothstep(0.99955, 0.99975, md) * (1.0 - dens) * uHalo * 22.0 * uDisc * (1.0 - uEnv);
      float sa = max(dot(normalize(d.xz + 1e-5), normalize(uMoon.xz)), 0.0);                    // first light: a band along the horizon toward the sun
      col += uBand * (pow(sa, 3.0) * 0.85 + 0.15) * exp(-h * 6.5) * (1.0 - 0.5 * dens);
      float az = max(dot(normalize(d.xz + 1e-5), normalize(vec2(-0.75, -0.66))), 0.0);
      float fl = 0.75 + 0.25 * sin(uTime * 2.3) * sin(uTime * 3.7 + 1.0);
      col += vec3(0.62, 0.2, 0.035) * pow(az, 5.0) * exp(-h * 8.0) * fl * 0.5 * uFire * (0.6 + 0.8 * dens);
      col = mix(col, uBelow, smoothstep(0.0, -0.06, d.y));
      gl_FragColor = vec4(col, 1.0); }`;
  K.init = (mood) => {
    const S = MO.R.scene, own = !MO.mp && MO.missions && MO.missions.current && MO.missions.current.light, Q = K.mood = MO.mood = MOODS[own || mood] || MOODS.night, v3 = (a) => ({ value: new THREE.Vector3(a[0], a[1], a[2]) });
    MO.shared.uFig.value.set(Q.fig[0], Q.fig[1], Q.fig[2]);      // the rim of light on figures (tex.js)
    // far: how many times more of it a man 24 m off or further gets on Low, tuned so that one 30 m away differs from what is
    // behind him by about 40 of 255 (tests/play.js --sight). A mission may say otherwise: The Crossroads, in daylight, has none
    const far = MO.missions && MO.missions.current ? MO.missions.current.far : undefined;
    MO.shared.uFar.value = MO.R.Q.name === 'low' && !MO.mp ? (far === undefined ? Q.far || 0 : far) : 0;
    // how the world has weathered (tex.js, ground.js): see MOODS
    const sh = MO.shared, nv = (v, d) => (v === undefined ? d : v);
    sh.uWet.value = nv(Q.wet, 0.6); sh.uDust.value = nv(Q.dust, 0.4); sh.uSnow.value = nv(Q.snow, 0); sh.uGrime.value = nv(Q.grime, 1); sh.uFade.value = nv(Q.fade, 0.2);
    sh.uSpecK.value = nv(Q.spec, 0.6); sh.uRoomAmb.value = nv(Q.roomAmb, 0.02);
    if (Q.snow) sh.uDustC.value.set(0.16, 0.15, 0.14); else sh.uDustC.value.set(0.21, 0.17, 0.12);      // (in winter what lies on things is grey grit, not tan dust)
    if (Q.snowC) sh.uSnowC.value.fromArray(Q.snowC);
    // the sky a burnt-out room shows where its roof was (tex.js), and the wind's heading on the ground (the snow's ripples)
    sh.uSkyC.value.set((Q.hor[0] + Q.zen[0]) * 0.9, (Q.hor[1] + Q.zen[1]) * 0.9, (Q.hor[2] + Q.zen[2]) * 0.9);
    { const w = Q.wind || [1.5, 0, 0.5], l = Math.hypot(w[0], w[2]) || 1; sh.uWindD.value.set(w[0] / l, w[2] / l); }
    // how bright the frame is made before the tone curve, and how much more its dark part gets (render.js). Night was a little
    // too dark to read until December 2026, so it was made 1.5 times brighter all over; that turned walls and soldiers facing
    // the low moon a daylight grey, as if floodlit. Now the dark part keeps that 1.5 and what the moon lights gets 1.15.
    MO.R.exposure = Q.exp || 1; MO.R.lift = Q.lift || 1; MO.R.cool = Q.cool || 1; MO.R.roof = -1;      // cool: how blue the darkest parts are (render.js); half where no moon shines
    K.moonDir.fromArray(Q.sun).normalize(); K.fogColor.fromArray(Q.fog);
    const mat = K.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }',      // (as far away as anything can be: see the dome below)
      fragmentShader: FRAG, uniforms: { uMoon: { value: K.moonDir }, uTime: { value: 0 }, uFlash: { value: 0 }, uEnv: { value: 1 },
        uZen: v3(Q.zen), uHor: v3(Q.hor), uCloudA: v3(Q.cloudA), uCloudB: v3(Q.cloudB), uRim: v3(Q.rim), uHalo: v3(Q.halo), uBand: v3(Q.band), uBelow: v3(Q.below),
        uDisc: { value: Q.disc }, uFire: { value: Q.fire }, uCover: { value: Q.cover } } });
    const geo = new THREE.SphereGeometry(400, 32, 16);
    // capture once for reflections and ambient light
    const es = new THREE.Scene(); es.add(new THREE.Mesh(geo, mat));
    const pm = new THREE.PMREMGenerator(MO.R.renderer); K.env = pm.fromScene(es, 0, 1, 900).texture; pm.dispose();
    S.environment = K.env; S.environmentIntensity = Q.env;
    mat.uniforms.uEnv.value = 0;
    // drawn after every solid thing, only where none of them is (December 2026: it was drawn first, over the whole screen, and
    // then most of it was painted over; with the ground after the walls, that worked out 2.1 pixels for each one you saw, now 1.3)
    mat.depthTest = true; K.dome = new THREE.Mesh(geo, mat); K.dome.renderOrder = 0.9; K.dome.frustumCulled = false; S.add(K.dome);
    // the puddles' reflection camera (ground.js) sees no farther than 260 m and the dome is 400 m out, so until December 2026
    // puddles and the river reflected black where the sky should be (pitch-black holes at dawn). For that pass the dome is
    // half the size and centred on the reflection camera; its colour depends only on direction, so the sky looks the same.
    MO.on('reflect', (on) => { const v = MO.ground.vcam; K.dome.scale.setScalar(on ? 0.5 : 1); K.dome.position.copy(on && v ? v.position : MO.R.camera.position); });
    S.fog = new THREE.FogExp2(K.fogColor, Q.fogD);
    const L = K.light = new THREE.DirectionalLight(new THREE.Color().fromArray(Q.light), Q.lightI);
    L.castShadow = true; L.shadow.mapSize.set(MO.R.Q.shadow, MO.R.Q.shadow); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.05;
    L.layers.enableAll(); L.shadow.camera.layers.enable(2); S.add(L); S.add(L.target);
    K.hemi = new THREE.HemisphereLight(new THREE.Color().fromArray(Q.hemiSky), new THREE.Color().fromArray(Q.hemiGnd), Q.hemiI); K.hemi.layers.enableAll(); S.add(K.hemi);
    K.fit(0, 0, 80);
  };
  /* fit the shadow box to a level: centre and half-size */
  K.fit = (cx, cz, half) => {
    const L = K.light, c = L.shadow.camera; L.target.position.set(cx, 0, cz); L.position.copy(L.target.position).addScaledVector(K.moonDir, 160);
    c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 20; c.far = 320; c.updateProjectionMatrix(); L.target.updateMatrixWorld();
  };
  let flashT = 0, nextFlash = 9;
  K.update = (time, dt) => {
    K.dome.position.copy(MO.R.camera.position); K.mat.uniforms.uTime.value = time;
    nextFlash -= dt; if (nextFlash < 0 && K.mood.storm) { nextFlash = 14 + Math.random() * 22; flashT = 1; MO.emit('thunder'); }
    flashT = Math.max(0, flashT - dt * 2.2);
    const f = flashT > 0 ? flashT * flashT * (0.6 + 0.4 * Math.sin(time * 70)) : 0;
    K.mat.uniforms.uFlash.value = f; K.hemi.intensity = K.mood.hemiI + f * 2.2;
    if (MO.weather && MO.weather.update) MO.weather.update(dt, time);      // the snow, the ash and the fires of wrecks (weather.js)
  };
})();
