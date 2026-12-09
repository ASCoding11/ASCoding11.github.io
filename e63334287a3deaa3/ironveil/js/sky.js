/* Midnight Ops: the sky and the light. One shader on a big sphere paints the whole sky: storm cloud from warped
   noise, a break in the cloud around a low moon (or sun) with bright edges, the orange glow of a burning town on the
   horizon, lightning inside the cloud. The same shader (without the disc) is captured once as the environment map,
   so every wet surface reflects the real sky. One directional light (the moon, or the rising sun) casts the shadows.
   A mission picks a mood (`mood: 'dawn'` in its file; night if it says nothing): every colour the sky, the light and
   the fog use, how much rain falls and whether there is lightning. To add a mood, add an entry to MOODS. */
(function () {
  'use strict';
  const MO = window.MO, K = MO.sky = {};
  const MOODS = K.MOODS = {
    // missions 1 and 2: a storm at night, a low moon in a break in the cloud
    night: { sun: [0.42, 0.30, -0.86], light: [0.62, 0.74, 1.0], lightI: 1.15, hemiSky: [0.10, 0.14, 0.24], hemiGnd: [0.03, 0.028, 0.025], hemiI: 0.8, fog: [0.028, 0.040, 0.062], fogD: 0.0105, env: 1.5,
      zen: [0.008, 0.013, 0.027], hor: [0.034, 0.048, 0.072], cloudA: [0.010, 0.014, 0.024], cloudB: [0.085, 0.11, 0.165], rim: [0.55, 0.66, 0.9], halo: [0.7, 0.82, 1.0], disc: 1, fire: 1, band: [0, 0, 0], fig: [0.15, 0.16, 0.19], exp: 1.15, lift: 1.3,
      below: [0.004, 0.005, 0.007], cover: 0, storm: true, rain: 1, rainVol: 1 },
    // mission 3: first light under broken cloud, the sun just up in the east, the rain easing to drizzle, mist on the river
    dawn: { sun: [0.93, 0.21, -0.3], light: [1.0, 0.76, 0.56], lightI: 1.3, hemiSky: [0.24, 0.29, 0.38], hemiGnd: [0.075, 0.066, 0.056], hemiI: 0.95, fog: [0.105, 0.118, 0.142], fogD: 0.0125, env: 1.25,
      zen: [0.05, 0.078, 0.13], hor: [0.17, 0.18, 0.21], cloudA: [0.032, 0.038, 0.055], cloudB: [0.34, 0.27, 0.27], rim: [1.3, 0.75, 0.42], halo: [1.0, 0.7, 0.42], disc: 0.7, fire: 0.35, band: [0.9, 0.5, 0.24], fig: [0.15, 0.12, 0.09], exp: 1.3,
      below: [0.02, 0.022, 0.026], cover: 0.05, storm: false, rain: 0.35, rainVol: 0.6 },
    // mission 5: the evening after, the sun just down behind the roofs in the north-west, the cloud breaking up red and the
    // last of the shower blowing through
    dusk: { sun: [-0.82, 0.1, -0.56], light: [1.0, 0.6, 0.4], lightI: 1.1, hemiSky: [0.18, 0.2, 0.32], hemiGnd: [0.06, 0.05, 0.045], hemiI: 0.9, fog: [0.09, 0.095, 0.125], fogD: 0.011, env: 1.3,
      zen: [0.03, 0.045, 0.1], hor: [0.2, 0.15, 0.17], cloudA: [0.03, 0.03, 0.045], cloudB: [0.38, 0.24, 0.22], rim: [1.4, 0.65, 0.35], halo: [1.0, 0.6, 0.35], disc: 0.6, fire: 0.3, band: [1.0, 0.45, 0.2], fig: [0.16, 0.12, 0.1], exp: 1.25, lift: 1.25,
      below: [0.016, 0.016, 0.02], cover: 0.1, storm: false, rain: 0.15, rainVol: 0.45 }
  };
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
    const S = MO.R.scene, Q = K.mood = MO.mood = MOODS[mood] || MOODS.night, v3 = (a) => ({ value: new THREE.Vector3(a[0], a[1], a[2]) });
    MO.shared.uFig.value.set(Q.fig[0], Q.fig[1], Q.fig[2]);      // the rim of light on figures (tex.js)
    // how bright the frame is made before the tone curve, and how much more its dark part gets (render.js). Night was a little
    // too dark to read until December 2026, so it was made 1.5 times brighter all over; that turned walls and soldiers facing
    // the low moon a daylight grey, as if floodlit. Now the dark part keeps that 1.5 and what the moon lights gets 1.15.
    MO.R.exposure = Q.exp || 1; MO.R.lift = Q.lift || 1;
    K.moonDir.fromArray(Q.sun).normalize(); K.fogColor.fromArray(Q.fog);
    const mat = K.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: FRAG, uniforms: { uMoon: { value: K.moonDir }, uTime: { value: 0 }, uFlash: { value: 0 }, uEnv: { value: 1 },
        uZen: v3(Q.zen), uHor: v3(Q.hor), uCloudA: v3(Q.cloudA), uCloudB: v3(Q.cloudB), uRim: v3(Q.rim), uHalo: v3(Q.halo), uBand: v3(Q.band), uBelow: v3(Q.below),
        uDisc: { value: Q.disc }, uFire: { value: Q.fire }, uCover: { value: Q.cover } } });
    const geo = new THREE.SphereGeometry(400, 32, 16);
    // capture once for reflections and ambient light
    const es = new THREE.Scene(); es.add(new THREE.Mesh(geo, mat));
    const pm = new THREE.PMREMGenerator(MO.R.renderer); K.env = pm.fromScene(es, 0, 1, 900).texture; pm.dispose();
    S.environment = K.env; S.environmentIntensity = Q.env;
    mat.uniforms.uEnv.value = 0;
    K.dome = new THREE.Mesh(geo, mat); K.dome.renderOrder = -10; K.dome.frustumCulled = false; S.add(K.dome);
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
  };
})();
