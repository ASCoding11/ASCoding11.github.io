/* Slickwater: the renderer, the scene, the sun and sky, and the shared materials. Written the r128 way on the
   site's r187 build (lib/three/README.md). One drawing path: SW.R.draw().

   Two looks, chosen at boot by SW.low:
   - High (desktops): physically based materials lit by the sun, a sky-coloured fill and an environment map made
     once from the sky dome, so glass, water and car paint reflect the sky. The merged city material (R.vc) reads a
     per-vertex 'surf' attribute (R.SURF) and paints surface detail in its shader from world position: asphalt grain,
     tyre wear and patches, paving joints, plaster grime, brick courses, glass with mullions and room tints, moving
     water, grass and leaf variation, roof grain. No texture files and no extra draw calls.
   - Low (phones, ?low, the Low setting): flat Lambert materials, no shadows, no detail shader. The sky dome stays
     (one draw, a cheap shader).
   Auto quality (R.adapt): on High, a rolling frame time above TUNING.render.slowMs steps the pixel ratio down, then
   turns shadows off; it steps back up only after a long run of fast frames. Off in tests. */
(function () {
  'use strict';
  const SW = window.SW, R = SW.R = { calls: 0, tris: 0, level: 0 };
  const TR = SW.TUNING.render = {
    ratioHigh: 1.5,        // max device pixel ratio on High
    ratioSteps: [1.5, 1.25, 1.0, 0.85],   // pixel ratios auto quality steps through (the last also turns shadows off)
    slowMs: 21,            // ms, rolling frame time above which quality steps down
    fastMs: 12.5,          // ms, rolling frame time below which quality may step back up
    downAfter: 2,          // s of slow frames before a step down
    upAfter: 12,           // s of fast frames before a step up
    skyR: 820,             // m, radius of the sky dome (the camera's far plane is 900)
    envIntensity: 0.42,    // environment reflections on the city
    hemi: 0.34,            // hemisphere fill on High (the environment map adds the rest)
    hemiLow: 0.62,         // hemisphere fill on Low
    sun: 1.2,              // sun intensity
    exposure: 0.98,        // tone mapping exposure
    cloudSpeed: 3.5,       // m/s the cloud layer drifts
    saturation: 1.18,     // colour grade after tone mapping (1 = none)
    detailFar: 150         // m, distance at which fine surface detail has faded out
  };
  /* Surface kinds written per vertex by stream.js, vehicle.js and player.js (0 = no detail). */
  R.SURF = { plain: 0, asphalt: 1, paving: 2, plaster: 3, brick: 4, glass: 5, roof: 6, grass: 7, water: 8, metal: 9, lamp: 10, rubber: 11, marking: 12, leaf: 13, sand: 14, cladding: 15, pane: 16, chrome: 17, satin: 18, window: 19, louver: 20 };
  const mats = {};
  const U = { uTime: { value: 0 } };            // shared shader uniforms
  /* A shared flat-shaded material for one palette colour. Use these (or SW.R.vc for merged, vertex-coloured
     geometry) and never make a material per object: every new material is another draw call and shader. */
  R.mat = (key, opts) => {
    const id = key + (opts ? JSON.stringify(opts) : '');
    if (!mats[id]) mats[id] = new THREE.MeshLambertMaterial(Object.assign({ color: SW.lin(SW.PAL[key] || key), flatShading: true }, opts || {}));
    return mats[id];
  };
  /* Car paint: a glossy clear-coated look on High (reflects the sky), the plain material on Low. */
  R.paint = (key) => {
    if (SW.low) return R.mat(key, { flatShading: false });
    const id = 'paint:' + key;
    if (!mats[id]) mats[id] = new THREE.MeshStandardMaterial({ color: SW.lin(SW.PAL[key] || key), roughness: 0.28, metalness: 0.32, envMapIntensity: 1.25 });
    return mats[id];
  };

  // ---- shader text for the detailed city material
  const NOISE = `
    uniform float uTime;
    varying float vSurf; varying vec3 vWP; varying vec3 vWN;
    float swH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float swN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(swH(i), swH(i + vec2(1.0, 0.0)), f.x), mix(swH(i + vec2(0.0, 1.0)), swH(i + vec2(1.0, 1.0)), f.x), f.y); }
    float swF(vec2 p) { return swN(p) * 0.5 + swN(p * 2.07 + 13.1) * 0.3 + swN(p * 4.31 + 7.7) * 0.2; }
    float swLine(float d, float w) { float aa = fwidth(d) * 1.2 + 1e-4; return 1.0 - smoothstep(w - aa, w + aa, d); }
    float swWave(vec2 p, float t) {
      return sin(dot(p, vec2(0.31, 0.12)) + t * 1.3) * 0.5 + sin(dot(p, vec2(-0.17, 0.41)) + t * 1.7) * 0.35
           + sin(dot(p, vec2(0.67, -0.52)) + t * 2.6) * 0.18 + (swN(p * 0.9 + t * 0.35) - 0.5) * 0.6;
    }
  `;
  const FRAG_SURFACE = `
    float sId = floor(vSurf + 0.5);
    float swRough = 0.9, swMetal = 0.0; vec3 swEmit = vec3(0.0);
    float swDist = length(vWP - cameraPosition), swNear = 1.0 - smoothstep(25.0, ${TR.detailFar.toFixed(1)}, swDist);
    vec2 xz = vWP.xz;
    float swU = abs(vWN.x) > abs(vWN.z) ? vWP.z : vWP.x;             // the coordinate along a wall
    if (sId < 0.5) { swRough = 0.82; }
    else if (sId < 1.5) {                                             // asphalt: grain, patches, tyre wear, hairline cracks
      float g = swN(xz * 7.0), n = swF(xz * 0.35), patchy = smoothstep(0.62, 0.66, swN(xz * 0.07 + 3.0));
      vec2 l = mod(xz, 96.0);
      float lane = l.y > 16.0 ? abs(abs(l.x - 8.0) - 2.5) : (l.x > 16.0 ? abs(abs(l.y - 8.0) - 2.5) : 9.0);
      float wear = 1.0 - smoothstep(0.2, 0.6, abs(lane - 0.75));        // two wheel tracks in each lane
      float crack = swLine(abs(swN(xz * 0.45) - 0.5), 0.006) * smoothstep(0.66, 0.74, swN(xz * 0.11 + 9.0)) * swNear;
      diffuseColor.rgb *= (0.9 + (g - 0.5) * 0.16 * swNear + (n - 0.5) * 0.22) * (1.0 - patchy * 0.16) * (1.0 - wear * 0.1) * (1.0 - crack * 0.35);
      swRough = 0.86 - wear * 0.14 + g * 0.06;
    }
    else if (sId < 2.5) {                                             // paving slabs: joints and wear
      vec2 t = xz / 1.2; vec2 f = abs(fract(t) - 0.5);
      float joint = max(swLine(0.5 - f.x, 0.025), swLine(0.5 - f.y, 0.025)) * swNear;
      float n = swF(xz * 0.8), slab = swH(floor(t));
      diffuseColor.rgb *= (0.95 + (slab - 0.5) * 0.06 * swNear + (n - 0.5) * 0.12) * (1.0 - joint * 0.22);
      swRough = 0.88;
    }
    else if (sId < 3.5 || (sId > 14.5 && sId < 15.5)) {               // plaster walls and sheet cladding: grime low down, rain streaks, soft noise
      float n = swF(vec2(swU * 0.45, vWP.y * 0.3)), streak = swN(vec2(swU * 3.1, vWP.y * 0.08)) * swN(vec2(swU * 0.7, 3.0));
      float wall = 1.0 - abs(vWN.y), grime = (1.0 - smoothstep(0.0, 1.7, vWP.y)) * wall;
      diffuseColor.rgb *= (0.96 + (n - 0.5) * 0.12) * (1.0 - grime * 0.22) * (1.0 - streak * 0.08 * swNear);
      if (sId > 14.5) { float rib = swLine(abs(fract(swU / 0.6) - 0.5), 0.08) * swNear; diffuseColor.rgb *= 1.0 - rib * 0.12; swMetal = 0.25; swRough = 0.55; }
      else swRough = 0.9;
    }
    else if (sId < 4.5) {                                             // brick courses with mortar
      float row = floor(vWP.y / 0.22), bu = swU / 0.5 + mod(row, 2.0) * 0.5;
      float mortar = max(swLine(abs(fract(vWP.y / 0.22) - 0.5), 0.07), swLine(abs(fract(bu) - 0.5), 0.035)) * swNear;
      float b = swH(vec2(floor(bu), row));
      diffuseColor.rgb *= (0.9 + (b - 0.5) * 0.2 * swNear) * (1.0 - (1.0 - smoothstep(0.0, 1.5, vWP.y)) * 0.18 * (1.0 - abs(vWN.y)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.39, 0.35), mortar * 0.55);
      swRough = 0.92;
    }
    else if (sId < 5.5) {                                             // glass: reflective, with mullions and a room behind
      float lum = dot(vColor.rgb, vec3(0.3, 0.59, 0.11));
      float lit = smoothstep(0.32, 0.5, lum);
      float room = swH(floor(vec2(swU / 2.6, vWP.y / 3.2)) + floor(xz.x * 0.01 + xz.y * 0.013));
      float mull = max(swLine(abs(fract(swU / 1.3) - 0.5), 0.022), swLine(abs(fract(vWP.y / 3.4 + 0.12) - 0.5), 0.02)) * swNear;
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.38 + room * 0.22), vec3(0.03, 0.04, 0.045), mull);
      swEmit = vColor.rgb * lit * 0.35 * (0.6 + room * 0.6);
      swRough = mix(0.06, 0.4, mull); swMetal = mix(0.55, 0.2, mull);
    }
    else if (sId < 6.5) {                                             // roofing: grain and weathering
      float n = swF(xz * 0.6), g = swN(xz * 6.0);
      diffuseColor.rgb *= 0.9 + (n - 0.5) * 0.2 + (g - 0.5) * 0.08 * swNear;
      swRough = 0.8;
    }
    else if (sId < 7.5) {                                             // grass: patches of colour and mowing stripes
      float n = swF(xz * 0.25), g = swN(xz * 5.0), stripe = step(0.5, fract(xz.x / 4.0));
      diffuseColor.rgb *= vec3(0.92 + n * 0.16, 0.95 + n * 0.12, 0.9) * (0.93 + g * 0.1 * swNear) * (0.97 + stripe * 0.05);
      swRough = 0.96;
    }
    else if (sId < 8.5) {                                             // water: darker in the troughs, glinting at the crests
      float w = swWave(xz, uTime);
      diffuseColor.rgb *= 0.62 + w * 0.08;
      swRough = 0.05; swMetal = 0.1;
    }
    else if (sId < 9.5) { swRough = 0.38; swMetal = 0.65; diffuseColor.rgb *= 0.95 + (swN(vec2(swU, vWP.y) * 3.0) - 0.5) * 0.08; }
    else if (sId < 10.5) { swEmit = vColor.rgb * 0.9; swRough = 0.2; }
    else if (sId < 11.5) { swRough = 0.92; diffuseColor.rgb *= 0.85; }
    else if (sId < 12.5) {                                            // road paint, worn through in places
      float w = smoothstep(0.35, 0.75, swF(xz * 1.6));
      diffuseColor.rgb *= 0.9 - w * 0.25; swRough = 0.7;
    }
    else if (sId < 13.5) {                                            // leaves: clumps of light and shade
      float n = swF(vWP.xz * 1.3 + vWP.y * 0.9);
      vec3 an = abs(vWN), aw = pow(an, vec3(4.0)); aw /= aw.x + aw.y + aw.z;      // leaves from the side each face is seen from, so they never stretch
      float leafy = 1.0 - smoothstep(6.0, 45.0, swDist);
      float l = (swN(vWP.zy * 7.0) * 0.55 + swN(vWP.zy * 17.0) * 0.45) * aw.x + (swN(vWP.xz * 7.0) * 0.55 + swN(vWP.xz * 17.0) * 0.45) * aw.y + (swN(vWP.xy * 7.0) * 0.55 + swN(vWP.xy * 17.0) * 0.45) * aw.z;
      diffuseColor.rgb *= vec3(0.86 + n * 0.3, 0.9 + n * 0.25, 0.88 + n * 0.12) * (1.0 + (smoothstep(0.28, 0.66, l) - 0.6) * 0.62 * leafy);
      swRough = 0.8;
    }
    else if (sId < 14.5) { float n = swF(xz * 1.1); diffuseColor.rgb *= 0.94 + (n - 0.5) * 0.14 + (swN(xz * 14.0) - 0.5) * 0.06 * swNear; swRough = 0.95; }
    else if (sId < 15.5) { }
    else if (sId < 16.5) { swRough = 0.05; swMetal = 0.8; }           // car windows
    else if (sId < 17.5) { swRough = 0.2; swMetal = 0.9; }             // chrome and bright rims
    else if (sId < 18.5) { swRough = 0.42; swMetal = 0.45; }           // painted or brushed metal
    else if (sId < 19.5) {                                            // a framed window: glass with a dim room behind, no mullions of its own
      float lit = smoothstep(0.32, 0.5, dot(vColor.rgb, vec3(0.3, 0.59, 0.11)));
      diffuseColor.rgb *= 0.5; swEmit = vColor.rgb * lit * 0.3; swRough = 0.07; swMetal = 0.6;
    }
    else if (sId < 20.5) {                                            // slats: blinds, shutters, roller doors, grilles
      float f = fract(vWP.y / 0.1), s = smoothstep(0.0, 0.3, f) * (1.0 - smoothstep(0.82, 1.0, f));
      diffuseColor.rgb *= mix(0.84, 0.62 + 0.42 * s, swNear); swRough = 0.62;
    }
  `;
  const FRAG_WATER_NORMAL = `
    if (abs(vSurf - 8.0) < 0.5) {
      vec2 p = vWP.xz; float e = 0.35;
      float h0 = swWave(p, uTime), hx = swWave(p + vec2(e, 0.0), uTime), hz = swWave(p + vec2(0.0, e), uTime);
      vec3 nw = normalize(vec3(-(hx - h0) / e * 0.22, 1.0, -(hz - h0) / e * 0.22));
      normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
    }
  `;
  function detailMaterial() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: TR.envIntensity });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = U.uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float surf;\nvarying float vSurf; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <fog_vertex>', `#include <fog_vertex>
          vec4 swP = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            swP = instanceMatrix * swP;
          #endif
          vWP = (modelMatrix * swP).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal); vSurf = surf;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + NOISE)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_SURFACE)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = swRough;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = swMetal;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_WATER_NORMAL)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += swEmit;');
      if (sh.fragmentShader.indexOf('roughnessFactor = swRough') < 0 || sh.fragmentShader.indexOf('totalEmissiveRadiance += swEmit') < 0) SW.errors.push('render: detail shader patch did not apply');
    };
    m.customProgramCacheKey = () => 'sw-detail-4';
    return m;
  }

  // ---- the sky: a dome that follows the camera, a gradient from the haze at the horizon to deep blue overhead,
  // the sun with its glow, and a drifting layer of fair-weather clouds
  function skyMaterial(clouds) {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uSun: { value: R.sunDir }, uTop: { value: SW.lin(SW.PAL.skyTop) }, uHor: { value: SW.lin(SW.PAL.sky) },
        uLow: { value: SW.lin(SW.PAL.haze) }, uSunC: { value: SW.lin(SW.PAL.sun) }, uCloud: { value: SW.lin(SW.PAL.cloud) }, uShade: { value: SW.lin(SW.PAL.cloudShade) },
        uSpeed: { value: TR.cloudSpeed }, uClouds: { value: clouds ? 1 : 0 } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `
        uniform float uTime, uSpeed, uClouds; uniform vec3 uSun, uTop, uHor, uLow, uSunC, uCloud, uShade; varying vec3 vDir;
        float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += n(p) * a; p = p * 2.03 + 17.1; a *= 0.5; } return s; }
        void main() {
          vec3 d = normalize(vDir); float y = d.y;
          vec3 c = mix(uHor, uTop, pow(smoothstep(0.0, 0.75, y), 0.7));
          c = mix(c, uLow, smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.05, 0.16, y)) * 0.35);   // a thin pale band just above the horizon; at and below it the dome is the fog colour
          float sd = max(dot(d, normalize(uSun)), 0.0);
          c += uSunC * (pow(sd, 8.0) * 0.18 + pow(sd, 64.0) * 0.35);
          if (uClouds > 0.5 && y > 0.01) {
            vec2 p = d.xz / (y + 0.08) * 1.6 + vec2(uTime * uSpeed * 0.004, uTime * uSpeed * 0.0015);
            float f = fbm(p), cov = smoothstep(0.5, 0.78, f) * smoothstep(0.05, 0.3, y);
            float thick = smoothstep(0.55, 0.95, fbm(p * 1.4 + 3.0));
            vec3 cc = mix(uCloud, uShade, thick * 0.6) + uSunC * pow(sd, 6.0) * 0.25;
            c = mix(c, cc, cov * 0.92);
          }
          c += uSunC * smoothstep(0.9993, 0.9997, sd) * 3.0;
          gl_FragColor = vec4(c, 1.0);       // written as is, like the scene's fog colour, so the horizon meets the fogged city with no seam
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false
    });
  }
  function makeEnv(r) {
    /* The environment map: the sky dome (without clouds) over a ground of sand and asphalt, blurred by PMREM once. */
    const es = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial(false));
    es.add(dome);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 24), new THREE.MeshBasicMaterial({ color: SW.lin(SW.PAL.sand).multiplyScalar(0.5) }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -2; es.add(ground);
    const pm = new THREE.PMREMGenerator(r), rt = pm.fromScene(es, 0.02, 0.1, 200);
    pm.dispose(); dome.geometry.dispose(); dome.material.dispose(); ground.geometry.dispose(); ground.material.dispose();
    return rt.texture;
  }

  /* A light colour grade after tone mapping, for every material on this page: a little more saturation, so the
     palette's corals and teals hold up against the bright sky light. */
  function grade() {
    const ch = THREE.ShaderChunk, t = ch && ch.tonemapping_fragment;
    if (!t || t.indexOf('swGrade') >= 0 || t.indexOf('#endif') < 0) return;
    const i = t.lastIndexOf('#endif');
    ch.tonemapping_fragment = t.slice(0, i) + '\tgl_FragColor.rgb = max(mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, ' + TR.saturation.toFixed(3) + '), 0.0); // swGrade\n' + t.slice(i);
  }
  R.init = (canvas) => {
    grade();
    const q = SW.settings.quality;
    SW.low = SW.params.has('low') || q === 'low' || (q === 'auto' && SW.touch);
    const r = R.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !SW.low, powerPreference: 'high-performance' });
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = TR.exposure;
    r.shadowMap.enabled = !SW.low; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const sc = R.scene = new THREE.Scene();
    sc.background = SW.lin(SW.PAL.sky); sc.fog = new THREE.FogExp2(SW.lin(SW.PAL.sky).getHex()   /* the sky's own colour at the horizon, so far things fade into it with no seam */, SW.TUNING.stream.fog);
    R.camera = new THREE.PerspectiveCamera(SW.TUNING.cam.fov, 1, 0.15, 900); R.camera.position.set(SW.city.start.x, 30, SW.city.start.z - 40);
    R.hemi = new THREE.HemisphereLight(SW.lin(SW.PAL.fill).getHex(), SW.lin(SW.PAL.sand).getHex(), SW.low ? TR.hemiLow : TR.hemi); sc.add(R.hemi);
    const sun = R.sun = new THREE.DirectionalLight(SW.lin(SW.PAL.sun).getHex(), TR.sun);
    R.sunDir = new THREE.Vector3(-0.5, 0.64, -0.44).normalize();          // late afternoon: long shadows across the streets
    sun.castShadow = !SW.low; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    const c = sun.shadow.camera; c.left = c.bottom = -60; c.right = c.top = 60; c.near = 1; c.far = 260; c.updateProjectionMatrix();
    sc.add(sun); sc.add(sun.target);
    R.sky = new THREE.Mesh(new THREE.SphereGeometry(TR.skyR, 16, 8), skyMaterial(!SW.low));      // coarse on purpose: its shader works from the direction of each pixel, so it looks the same however few triangles it has
    R.sky.frustumCulled = false; R.sky.renderOrder = -10; R.sky.name = 'sw-sky'; sc.add(R.sky);
    /* merged, vertex-coloured static geometry (a chunk of city) draws with this one material: colours are written
       into the 'color' attribute as linear values (SW.lin), the surface kind into 'surf' (R.SURF) */
    if (SW.low) R.vc = new THREE.MeshLambertMaterial({ vertexColors: true });
    else {
      try { sc.environment = makeEnv(r); } catch (e) { SW.errors.push('render: environment map ' + e); }
      R.vc = detailMaterial();
    }
    R.resize(); window.addEventListener('resize', R.resize);
  };
  let ratioCap = 0;
  R.resize = () => {
    const w = window.innerWidth, h = window.innerHeight, cap = SW.low ? 1 : (ratioCap || TR.ratioHigh);
    R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap)); R.renderer.setSize(w, h, false);
    R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
  };
  /* The sun's shadow follows a point (the player), snapped to shadow texels so shadows do not swim. */
  R.follow = (x, z) => {
    const s = 120 / 2048, sx = Math.round(x / s) * s, sz = Math.round(z / s) * s;
    R.sun.target.position.set(sx, 0, sz); R.sun.position.set(sx + R.sunDir.x * 140, R.sunDir.y * 140, sz + R.sunDir.z * 140); R.sun.target.updateMatrixWorld();
  };

  // ---- auto quality: step the pixel ratio (then shadows) down when frames run long, back up after a long fast run
  let lastT = 0, idle = 0, avg = 16.7, slowFor = 0, fastFor = 0;
  function setLevel(l) {
    const st = TR.ratioSteps; l = SW.clamp(l, 0, st.length - 1); if (l === R.level) return;
    R.level = l; ratioCap = st[l]; R.resize();
    const shadows = l < st.length - 1;
    if (R.renderer.shadowMap.enabled !== shadows) { R.renderer.shadowMap.enabled = shadows; R.sun.castShadow = shadows; R.scene.traverse((o) => { if (o.material && o.material.needsUpdate !== undefined) o.material.needsUpdate = true; }); }
    SW.emit('settings', 'autoQuality', l);
  }
  R.setLevel = setLevel;
  R.adapt = (ms) => {
    if (SW.low || SW.test || SW.state !== 'play') { slowFor = fastFor = 0; return; }
    avg += (ms - avg) * 0.05; const s = ms / 1000;
    if (avg > TR.slowMs) { slowFor += s; fastFor = 0; if (slowFor > TR.downAfter) { slowFor = 0; avg = 16.7; setLevel(R.level + 1); } }
    else if (avg < TR.fastMs) { fastFor += s; slowFor = 0; if (fastFor > TR.upAfter) { fastFor = 0; setLevel(R.level - 1); } }
    else { slowFor = Math.max(0, slowFor - s); fastFor = 0; }
  };

  R.draw = () => {
    const now = performance.now(), ms = lastT ? Math.min(100, now - lastT) : 16.7; lastT = now;
    if (SW.state !== 'play' && !SW.test) idle += ms / 1000;                  // waves and clouds follow play time (repeatable in tests) and keep moving on the menus
    U.uTime.value = (SW.time + idle) % 7200;
    R.sky.position.copy(R.camera.position);
    R.renderer.render(R.scene, R.camera); const i = R.renderer.info.render; R.calls = i.calls; R.tris = i.triangles;
    R.adapt(ms);
  };
})();
