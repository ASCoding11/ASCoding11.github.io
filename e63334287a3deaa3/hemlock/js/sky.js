/*
 * Starving Trials: sky, sun and moon, fog, and the day and night clock.
 * Sky.update(t) takes seconds since play began: a long day (TUNING.DAY_LEN; the first only TUNING.DAY_ONE), then a
 * shorter night (TUNING.NIGHT_LEN).
 * Sky.night is 0 by day and 1 in the dark; other systems read it (wolves hunt, sleep restores more, you see less far).
 */
(function () {
  'use strict';
  const HK = window.HK, T = HK.TUNING, col = HK.col, lerp = HK.lerp, smooth = HK.smooth, clamp = HK.clamp;
  const S = HK.Sky = { night: 0, light: 1, dayNum: 1, phaseName: 'Morning', fogFar: 420 };
  const C = {
    dayTop: col(0x3b78c6), dayHor: col(0xb6d5ee), duskTop: col(0x2b3766), duskHor: col(0xf0a468), nightTop: col(0x03060d), nightHor: col(0x0d1727),
    sunHigh: col(0xfff3df), sunLow: col(0xffb26b), moon: col(0x9db9ec),
    cloudDay: col(0xf6f7fa), cloudDusk: col(0xf3b48a), cloudNight: col(0x161d2b),
    hemiDaySky: col(0xcfe2ff), hemiDayGnd: col(0x5f6c48), hemiNightSky: col(0x3f5688), hemiNightGnd: col(0x141c1c)
  };
  const top = new THREE.Color(), hor = new THREE.Color(), tmp = new THREE.Color();
  S.sunDir = new THREE.Vector3(0.4, 0.8, 0.3);

  S.init = function (scene) {
    S.scene = scene;
    const sun = S.sun = new THREE.DirectionalLight(0xffffff, 1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 46; sc.bottom = -46; sc.near = 10; sc.far = 260;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    scene.add(sun); scene.add(sun.target);
    S.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    scene.add(S.hemi);
    scene.fog = new THREE.Fog(0xffffff, 90, 420);
    const mat = S.domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: S.sunDir }, sunCol: { value: new THREE.Color() }, disc: { value: 1 }, time: { value: 0 }, cloudCol: { value: new THREE.Color() }, cloudShade: { value: new THREE.Color() }, hkZoneFog: { value: HK.zoneFog }, hkZoneCol: { value: HK.zoneCol }, hkPostZone: { value: HK.Post.zone } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }',
      fragmentShader: [
        'uniform vec4 hkZoneFog; uniform vec4 hkPostZone;', HK.ZONE_SKY_GLSL,
        'uniform vec3 hkZoneCol; uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float disc; uniform float time; uniform vec3 cloudCol; uniform vec3 cloudShade; varying vec3 vDir;',
        'float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
        'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }',
        'float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }',
        'void main(){',
        '  vec3 d = normalize(vDir); float h = max(d.y, 0.0);',
        '  vec3 c = mix(hor, top, pow(h, 0.5));',
        '  float s = max(dot(d, sunDir), 0.0);',
        '  c += sunCol * (smoothstep(0.9993, 0.9997, s) * 2.5 * disc + pow(s, 9.0) * 0.22 + pow(s, 90.0) * 0.5);',
        '  if (d.y > 0.01) {',
        '    vec2 uv = d.xz / (d.y + 0.2) * 1.5 + vec2(time * 0.006, time * 0.0025);',
        '    float n = fbm(uv);',
        '    float cl = smoothstep(0.5, 0.74, n) * smoothstep(0.01, 0.2, d.y);',
        '    float thick = smoothstep(0.5, 0.9, n);',
        '    vec3 cc = mix(cloudCol, cloudShade, thick * 0.7) + sunCol * pow(s, 6.0) * 0.25;',
        '    c = mix(c, cc, cl * 0.88);',
        '  }',
        '  c = mix(c, hor, smoothstep(0.02, -0.12, d.y));',
        '  gl_FragColor = vec4(c, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <encodings_fragment>',
        // the closing fog (HK.zoneFog in core.js), by how far this line of sight runs outside the ring below its top
        '  if (hkZoneFog.w > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, hkPostZone.w > 0.5 ? hkPostZone.rgb : hkZoneCol, hkZoneSky(normalize(vDir)));',
        '}'].join('\n')
    });
    const dome = S.dome = new THREE.Mesh(new THREE.SphereGeometry(560, 28, 14), mat);
    // The dome sits on the far plane (z = w above) and is drawn after everything solid, so the depth test leaves out
    // every pixel something stands in front of: its clouds are worked out only where the sky shows, not under the
    // land and trees as well.
    dome.frustumCulled = false; dome.renderOrder = 50; dome.matrixAutoUpdate = true;
    scene.add(dome);
    // stars
    const r = HK.rng(5), n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, y = 0.04 + r() * 0.96, k = Math.sqrt(1 - y * y);
      pos[i * 3] = Math.cos(a) * k * 520; pos[i * 3 + 1] = y * 520; pos[i * 3 + 2] = Math.sin(a) * k * 520;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    S.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    // (hidden behind the closing fog as the sky is: see HK.zoneFog in core.js)
    S.stars.material.onBeforeCompile = sh => {
      sh.uniforms.hkZoneFog = { value: HK.zoneFog };
      sh.vertexShader = 'uniform vec4 hkZoneFog;\nvarying float vHkStar;\n' + HK.ZONE_SKY_GLSL + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHkStar = hkZoneFog.w > 0.0 ? hkZoneSky(normalize(position)) : 0.0;');
      sh.fragmentShader = 'varying float vHkStar;\n' + sh.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n  gl_FragColor.a *= 1.0 - vHkStar;');
    };
    S.stars.frustumCulled = false; S.stars.renderOrder = -9;
    scene.add(S.stars);
  };

  // t: seconds since play began. focus: where the camera is looking from (the shadow map follows it).
  S.update = function (t, focus) {
    const now = t;
    t = t < T.DAY_ONE ? t * T.DAY_LEN / T.DAY_ONE : t - T.DAY_ONE + T.DAY_LEN;
    const cyc = T.DAY_LEN + T.NIGHT_LEN, f = ((t % cyc) + cyc) % cyc, day = f < T.DAY_LEN;
    S.dayNum = Math.floor(t / cyc) + 1;
    let L, el, az;
    if (day) {
      const p = f / T.DAY_LEN;
      el = Math.sin(Math.PI * (0.07 + 0.86 * p)) * 1.08;
      az = -1.1 + p * 2.6;
      L = Math.min(smooth(0, 30, f) * 0.5 + 0.5, 1 - smooth(T.DAY_LEN - 40, T.DAY_LEN, f) * 0.55);
      if (t < 30) L = 1;                     // the very first morning starts bright
      S.phaseName = p < 0.3 ? 'Morning' : p < 0.68 ? 'Midday' : p < 0.9 ? 'Afternoon' : 'Dusk';
    } else {
      const g = f - T.DAY_LEN, p = g / T.NIGHT_LEN;
      el = Math.sin(Math.PI * (0.12 + 0.76 * p)) * 0.85;
      az = 0.6 + p * 1.8;
      L = Math.max(0.45 * (1 - smooth(0, 28, g)), 0.5 * smooth(T.NIGHT_LEN - 26, T.NIGHT_LEN, g));
      S.phaseName = p > 0.86 ? 'Dawn' : 'Night';
    }
    S.light = L; S.night = clamp(1 - L * 1.6, 0, 1); S.isDay = day; S.dayFrac = f / cyc;
    S.sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
    // sky colours: day -> gold at the edges of the day -> night
    const gold = smooth(0.42, 0.62, L) * (1 - smooth(0.7, 0.98, L));
    top.copy(C.nightTop).lerp(C.dayTop, smooth(0.25, 0.9, L)).lerp(C.duskTop, gold * 0.75);
    hor.copy(C.nightHor).lerp(C.dayHor, smooth(0.25, 0.9, L)).lerp(C.duskHor, gold * 0.85);
    const u = S.domeMat.uniforms;
    u.top.value.copy(top); u.hor.value.copy(hor);
    // clouds: white by day, warm at the edges of the day, dark slate at night
    u.time.value = now;
    u.cloudCol.value.copy(C.cloudNight).lerp(C.cloudDay, smooth(0.15, 0.85, L)).lerp(C.cloudDusk, gold * 0.6);
    u.cloudShade.value.copy(u.cloudCol.value).multiplyScalar(0.62).lerp(hor, 0.25);
    const low = 1 - smooth(0.12, 0.6, S.sunDir.y);
    if (day) { tmp.copy(C.sunHigh).lerp(C.sunLow, low); u.sunCol.value.copy(tmp); u.disc.value = 1; }
    else { u.sunCol.value.copy(C.moon).multiplyScalar(0.9); u.disc.value = 0.7; }
    S.sun.color.copy(day ? tmp : C.moon);
    S.sun.intensity = day ? 1.12 * smooth(0.02, 0.3, S.sunDir.y) * (0.45 + 0.55 * L) : 0.85 * smooth(0.02, 0.25, S.sunDir.y) * (1 - smooth(0.2, 0.5, L));
    S.hemi.color.copy(C.hemiNightSky).lerp(C.hemiDaySky, smooth(0.1, 0.9, L));
    S.hemi.groundColor.copy(C.hemiNightGnd).lerp(C.hemiDayGnd, smooth(0.1, 0.9, L));
    S.hemi.intensity = lerp(1.05, 0.66, smooth(0.1, 0.9, L));
    const fog = S.scene.fog;
    fog.color.copy(hor);
    fog.near = lerp(18, 70, smooth(0.05, 0.9, L)); fog.far = S.fogFar = lerp(150, 350, smooth(0.05, 0.9, L));
    S.stars.material.opacity = clamp(1 - L * 2.4, 0, 1) * 0.9;
    if (focus) {
      S.dome.position.copy(focus); S.stars.position.copy(focus);
      // the shadow map follows the camera, in whole steps so shadow edges don't crawl
      const step = 92 / 2048 * 4, fx = Math.round(focus.x / step) * step, fz = Math.round(focus.z / step) * step, fy = Math.round(focus.y);
      S.sun.target.position.set(fx, fy, fz);
      S.sun.position.set(fx + S.sunDir.x * 130, fy + S.sunDir.y * 130, fz + S.sunDir.z * 130);
      S.sun.target.updateMatrixWorld();
    }
  };
  // the winner at night (main.js's heroK): the moon's light warms, brightens a little and comes from beside the camera, on their face.
  // The one light there is, moved, so it costs nothing. k 0 to 1; p: who; dx, dz: from them toward the camera
  const WARM = new THREE.Color(1.0, 0.8, 0.55);
  S.winner = function (k, p, dx, dz) {
    k *= S.night; if (!(k > 0.001)) return 0;
    const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, c = 0.8, s = 0.6, step = 92 / 2048 * 4;
    S.sun.color.lerp(WARM, k); S.sun.intensity = lerp(S.sun.intensity, 1.05, k);
    const x = lerp(S.sunDir.x, (ux * c + uz * s) * 0.76, k), y = lerp(S.sunDir.y, 0.65, k), z = lerp(S.sunDir.z, (uz * c - ux * s) * 0.76, k), n = 130 / (Math.hypot(x, y, z) || 1), fx = Math.round(p.x / step) * step, fz = Math.round(p.z / step) * step, fy = Math.round(p.y);
    S.sun.target.position.set(fx, fy, fz); S.sun.position.set(fx + x * n, fy + y * n, fz + z * n); S.sun.target.updateMatrixWorld(); return k;
  };
  S.clockText = function () { return HK.t('Day {n} · {phase}', { n: S.dayNum, phase: HK.t(S.phaseName) }); };
})();
