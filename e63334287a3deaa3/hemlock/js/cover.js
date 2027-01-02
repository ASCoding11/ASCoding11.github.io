/*
 * Starving Trials: ground cover. Grass, wild flowers, ferns, herbs and fallen leaves, drawn only in a patch around the
 * camera. All but the flowers are cards with a picture of the plant on them (flora.js).
 *
 * Each kind is one instanced mesh with a fixed number of slots laid out as a grid of cells. As the camera moves, the
 * slots that fall off one edge of the patch are reused for the cells that come into view on the other, so only a row
 * or two is re-placed per step and nothing is ever created or destroyed. What grows in a cell (and whether anything
 * does) comes from a hash of the cell, so the same meadow is there every time you walk back.
 * Blades sway in the wind and shrink away toward the edge of the patch, each at a distance of its own (done in the
 * vertex shader), so the grass thins out rather than stopping along a line. Where a wildfire has passed they are burnt down to black stubble, and where a flood has been they lie flat (same shader). Purely decoration: nothing here affects play. The Fast graphics
 * setting has only thin grass and a few ferns.
 */
(function () {
  'use strict';
  const HK = window.HK, W = HK.World, col = HK.col, clamp = HK.clamp, hash = HK.hash;
  const C = HK.Cover = {};
  const layers = [];
  const uTime = { value: 0 };
  const _UP = new THREE.Vector3(0, 1, 0), _lq = new THREE.Quaternion();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _n = new THREE.Vector3(), _c = new THREE.Color();

  // a Lambert material (so cover takes the sun, fog and shadows like the ground) with wind and edge fade added
  function material(sway, radius, card, soft) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: !!(card && soft) }), FL = HK.Flora;
    if (sway === 0) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }     // (leaves lying on the ground: just in front of it)
    const uR = { value: radius };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = uTime; sh.uniforms.uR = uR;
      if (card) { sh.uniforms.uCards = FL.sheetU; sh.uniforms.uCardPx = FL.sizeU; sh.uniforms.uCardSoft = { value: soft ? 1 : 0 }; }
      Object.assign(sh.uniforms, W.burnU, W.galeU, W.wetU, { uLitN: W.litU.uLitN, uMdWind: W.litU.uMdWind });
      sh.vertexShader = (card ? 'attribute vec2 cuv; varying vec2 vCuv;\n' : '') + 'uniform float uTime;\nuniform float uR;\n' + W.BURN_GLSL + '\n' + W.GALE_GLSL + '\n' + W.WET_GLSL + '\n' + W.GUST_GLSL + '\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        card ? 'vCuv = cuv;' : '',
        '#ifdef USE_INSTANCING',
        '  vec3 ip = vec3(instanceMatrix[3].x, instanceMatrix[3].y, instanceMatrix[3].z);',
        // each blade (or flower, or fern) goes at a distance of its own, from 0.4 of the patch's radius out to its edge,
        // so the cover thins out over the outer half rather than all of it shrinking away along one line; and as it
        // goes it takes the ground's own shade (a blade is lighter than the ground it grows from, most of all its tip)
        '  float hr = fract(sin(dot(floor(ip.xz * 16.0), vec2(12.9898, 78.233))) * 43758.5453);',
        '  float fade = 1.0 - smoothstep(uR * (0.4 + 0.5 * hr), uR * (0.5 + 0.5 * hr), distance(ip.xz, cameraPosition.xz));',
        '  vColor.rgb *= mix(0.8, 1.0, fade);',
        '  float hh = max(position.y, 0.0);',
        // where a wildfire has been (world.js): burnt down to black stubble
        '  float burnt = burnAt(ip.xz).x;',
        '  fade *= 1.0 - ' + (card && sway ? '0.6' : '0.82') + ' * burnt;',
        card && sway ? '  transformed.xz *= 1.0 - 0.55 * burnt;' : '',
        '  vColor.rgb *= 1.0 - 0.93 * burnt;',
        sway === 0 ? '  transformed.xz *= fade;' : '  transformed.y *= fade;',
        '  transformed.x += sin(uTime * 1.9 + ip.x * 0.35 + ip.z * 0.27) * ' + sway.toFixed(3) + ' * hh * hh;',
        '  transformed.z += cos(uTime * 1.4 + ip.x * 0.21 - ip.z * 0.33) * ' + (sway * 0.7).toFixed(3) + ' * hh * hh;',
        // a gust going through (the same as the meadow's, world.js: W.GUST_GLSL) lightens it and leans it over the way
        // the wind blows
        '  { float gu = hkGust(ip.xz); vColor.rgb *= 1.0 + 0.16 * gu; mat3 gm = mat3(instanceMatrix);',
        '    transformed += transpose(gm) * vec3(-0.79, 0.0, -0.61) * gu * ' + (sway * 1.3).toFixed(3) + ' * hh * hh / dot(gm[0], gm[0]); }',
        // flattened by a gale (arena.js)
        '  { mat3 gm = mat3(instanceMatrix); vec2 gw = uGaleD * galeAt(ip.xz) * ' + (sway * 2.4).toFixed(3) + ' * hh * hh; transformed += transpose(gm) * vec3(gw.x, 0.0, gw.y) / dot(gm[0], gm[0]); }',
        // laid flat where a flood has been (world.js, W.setWet), pointing the way the water drained, and dulled by silt
        '  { float fk = 0.0; vec2 fv = vec2(0.0);',
        '    for (int i = 0; i < 2; i++) {',
        '      if (uWetA[i].z <= 0.0) continue;',
        '      vec2 fd = uWetA[i].xy - ip.xz; float fl = length(fd);',
        '      if (fl > uWetA[i].z) continue;',
        '      float k = uWetB[i].w * (0.45 + 0.55 * uWetB[i].y) * (1.0 - smoothstep(uWetA[i].w - 0.3, uWetA[i].w + 0.02, ip.y)) * (1.0 - smoothstep(uWetA[i].z - 5.0, uWetA[i].z, fl));',
        '      if (k > fk) { fk = k; fv = fd / max(fl, 0.01); }',
        '    }',
        '    if (fk > 0.0) {',
        '      mat3 gm = mat3(instanceMatrix);',
        '      transformed += transpose(gm) * vec3(fv.x, 0.0, fv.y) * hh * 1.1 * fk / dot(gm[0], gm[0]);',
        '      transformed.y *= 1.0 - 0.72 * fk;',
        '      vColor.rgb = mix(vColor.rgb, vec3(dot(vColor.rgb, vec3(0.3, 0.5, 0.2))) * vec3(1.05, 0.98, 0.82), 0.45 * fk);',
        '    }',
        '  }',
        '#endif'].join('\n'));
      // both faces of a blade are lit from above (three.js would otherwise flip the normal on the back and darken it)
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
      if (card) sh.fragmentShader = 'varying vec2 vCuv;\n' + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FL.CARD_GLSL).replace('#include <color_fragment>', [
        '#include <color_fragment>',
        '  vec3 cdT = texture2D(uCards, vCuv).rgb; float cdA = cardCut(cdT, vCuv);',
        '  if (cdA < mix(0.5, 0.04, uCardSoft)) discard;',
        '  diffuseColor.rgb = cardTone(diffuseColor.rgb, cdT); diffuseColor.a = mix(1.0, cdA, uCardSoft);'].join('\n'));
    };
    m.customProgramCacheKey = () => 'cover' + sway + (card ? 'c' : '');
    return m;
  }
  // a little geometry made of loose triangles, every normal pointing up so it is lit like the ground it grows on
  function build(tris) {
    const n = tris.length, pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), colr = new Float32Array(n * 9);
    let o = 0;
    const put = (v, c) => { pos[o] = v[0]; pos[o + 1] = v[1]; pos[o + 2] = v[2]; nor[o + 1] = 1; colr[o] = c[0]; colr[o + 1] = c[1]; colr[o + 2] = c[2]; o += 3; };
    for (const t of tris) { put(t[0], t[3]); put(t[1], t[4]); put(t[2], t[5]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    return g;
  }
  // cards (flora.js), every normal pointing up like the rest
  const UP = [0, 1, 0], WHITE = new THREE.Color(1, 1, 1);
  // a tuft of grass: three upright cards through one spot
  function grassGeo() {
    const k = new HK.Flora.Cards(), T = HK.Flora.rect('grass', 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + 0.2, c = Math.cos(a), s = Math.sin(a), o = 0.05; k.strip([[-s * o, 0, c * o], [-s * (o + 0.05), 0.4, c * (o + 0.05)]], [0.86, 0.86], [c, 0, s], [UP], [WHITE], 9, T); }
    return flat(k);
  }
  // (one face is enough: these are drawn from both sides anyway)
  function flat(k) { const ix = []; for (let i = 0; i < k.ix.length; i += 12) ix.push(...k.ix.slice(i, i + 6)); k.ix = ix; const g = k.addTo(null), n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; }
  function flowerGeo() {
    const tris = [], st = [0.2, 0.42, 0.16], pe = [1, 1, 1], ce = [1, 0.85, 0.3];
    tris.push([[-0.008, 0, 0], [0.008, 0, 0], [0, 0.3, 0.01], st, st, st]);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * 6.283, b = a + 6.283 / 5 * 0.62;
      tris.push([[0, 0.31, 0.01], [Math.cos(a) * 0.055, 0.3, 0.01 + Math.sin(a) * 0.055], [Math.cos(b) * 0.055, 0.3, 0.01 + Math.sin(b) * 0.055], ce, pe, pe]);
    }
    return build(tris);
  }
  // a fern: fronds arching out all round, each one bent card
  function fernGeo() {
    const k = new HK.Flora.Cards(), T = HK.Flora.rect('fern', 0), r = HK.rng(19), lo = new THREE.Color(0.6, 0.68, 0.6);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * 6.283 + r() * 0.5, c = Math.cos(a), s = Math.sin(a), R = 0.5 + r() * 0.16, h = 0.24 + r() * 0.14, w = 0.21 + r() * 0.05;
      k.strip([[c * 0.02, 0, s * 0.02], [c * R * 0.5, h, s * R * 0.5], [c * R, h * 0.72, s * R]], [w, w, w * 0.92], [-s, 0, c], [UP], [lo, WHITE, WHITE], 9, T);
    }
    return flat(k);
  }
  // a woodland herb: two cards crossed
  function herbGeo() {
    const k = new HK.Flora.Cards(), T = HK.Flora.rect('herb', 0);
    for (let i = 0; i < 2; i++) { const a = i * 1.45 + 0.3, c = Math.cos(a), s = Math.sin(a); k.strip([[0, -0.02, 0], [s * 0.05, 0.4, c * 0.05]], [0.46, 0.46], [c, 0, s], [UP], [WHITE], 9, T); }
    return flat(k);
  }
  // fallen leaves and twigs: one card lying down
  function litterGeo() {
    const k = new HK.Flora.Cards();
    k.strip([[0, 0, -0.75], [0, 0, 0.75]], [1.5, 1.5], [1, 0, 0], [UP], [WHITE], 9, HK.Flora.rect('litter', 0));
    return flat(k);
  }

  function Layer(scene, o) {
    this.o = o;
    const N = o.n * o.n;
    const im = this.im = new THREE.InstancedMesh(o.geo, material(o.sway, o.n * o.cell * 0.5, !!o.geo.attributes.cuv, o.soft), N);
    im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.matrixAutoUpdate = false;
    im.setColorAt(0, _c.setRGB(1, 1, 1));
    this.cx = new Int32Array(N).fill(1 << 30); this.cz = new Int32Array(N).fill(1 << 30);
    this.bx = 1 << 30; this.bz = 1 << 30;
    scene.add(im);
  }
  Layer.prototype.update = function (cam) {
    const o = this.o, n = o.n, s = o.cell, h2 = n >> 1, bx = Math.floor(cam.x / s), bz = Math.floor(cam.z / s), im = this.im;
    if (bx === this.bx && bz === this.bz) return;
    this.bx = bx; this.bz = bz;
    let dirty = false;
    for (let j = 0; j < n; j++) {
      const cz = bz - h2 + ((((j - (bz - h2)) % n) + n) % n);
      for (let i = 0; i < n; i++) {
        const cx = bx - h2 + ((((i - (bx - h2)) % n) + n) % n), k = i + j * n;
        if (this.cx[k] === cx && this.cz[k] === cz) continue;
        this.cx[k] = cx; this.cz[k] = cz; dirty = true;
        const x = (cx + hash(cx, cz, o.seed)) * s, z = (cz + hash(cx, cz, o.seed + 1)) * s;
        const sc = o.place(x, z, hash(cx, cz, o.seed + 2), hash(cx, cz, o.seed + 3), _c);
        if (sc <= 0) { _m.makeScale(0, 0, 0); _m.setPosition(x, -50, z); }
        else { _e.set(0, hash(cx, cz, o.seed + 4) * 6.283, 0); _q.setFromEuler(_e); if (o.lie) _q.premultiply(_lq.setFromUnitVectors(_UP, W.normal(x, z, _n))); _m.compose(_p.set(x, W.h(x, z) + (o.lie || -0.02), z), _q, _s.set(sc, sc, sc)); }
        im.setMatrixAt(k, _m); im.setColorAt(k, _c);
      }
    }
    if (dirty) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  };

  const FLOWERS = [col(0xf4f1e6), col(0xf2cf3a), col(0xb48ae0), col(0xe98aa6), col(0xf4f1e6)];
  // can something grow at (x, z)? returns how wooded it is (0 open .. 1 deep forest), or -1 for bare ground
  function ground(x, z) {
    const h = W.h(x, z), d = Math.hypot(x, z);
    if (h < 0.4 || d < 7.2 || d > 314 || h > 30) return -1;
    if (d > 22.5 && d < 25.5) for (const m of W.marks) if (Math.abs(m.x - x) < 1.1 && Math.abs(m.z - z) < 1.1) return -1;   // not through the starting stones
    if (W.normal(x, z, _n).y < 0.82) return -1;
    return W.forest(x, z);
  }
  C.build = function (scene, quality) {
    C.clear(scene);
    const hi = quality === 'high', lo = quality === 'low', soft = !lo && !!(HK.Post && HK.Post.on);
    HK.Flora.sheet();
    layers.push(new Layer(scene, { geo: grassGeo(), soft, n: lo ? 32 : hi ? 110 : 76, cell: lo ? 1.0 : hi ? 0.66 : 0.78, sway: 0.5, seed: 40, place(x, z, r1, r2, c) {
      const f = ground(x, z);
      // (thinner where fallen leaves lie thick under the trees)
      if (f < 0 || r1 > (1 - f * 0.72) * (1 - 0.6 * W.litterAt(x, z))) return 0;
      // the trodden ring round the starting stones is thin
      const d = Math.hypot(x, z);
      if (d < 30 && r2 > (d - 7) / 30) return 0;
      W.groundColor(x, z, W.h(x, z), 1, c);
      c.multiplyScalar(0.92 + r2 * 0.24); c.g *= 1.04;
      return (0.8 + r2 * 0.6) * (1 - f * 0.25);
    } }));
    if (!lo) layers.push(new Layer(scene, { geo: flowerGeo(), n: hi ? 44 : 32, cell: 1.7, sway: 0.25, seed: 60, place(x, z, r1, r2, c) {
      const f = ground(x, z);
      if (f < 0 || f > 0.34 || r1 > 0.34 || Math.hypot(x, z) < 26) return 0;
      c.copy(FLOWERS[Math.floor(r2 * FLOWERS.length) % FLOWERS.length]);
      return 0.8 + r2 * 0.6;
    } }));
    layers.push(new Layer(scene, { geo: fernGeo(), soft, n: lo ? 16 : hi ? 40 : 30, cell: 2.0, sway: 0.12, seed: 80, place(x, z, r1, r2, c) {
      const f = ground(x, z);
      if (f < 0.5 || r1 > 0.5) return 0;
      c.setRGB(0.07 + r2 * 0.045, 0.17 + r2 * 0.06, 0.032);
      return 0.7 + r2 * 0.6;
    } }));
    if (lo) return;
    layers.push(new Layer(scene, { geo: herbGeo(), soft, n: hi ? 44 : 32, cell: 1.6, sway: 0.2, seed: 100, place(x, z, r1, r2, c) {
      const f = ground(x, z);
      if (f < 0.2 || r1 > 0.12 + 0.3 * f) return 0;
      c.setRGB(0.062 + r2 * 0.05, 0.155 + r2 * 0.055, 0.036 + r2 * 0.02);
      return 0.55 + r2 * 0.75;
    } }));
    // (brown, tan and a few still golden; thick where the ground itself is painted with leaves: W.litterAt)
    layers.push(new Layer(scene, { geo: litterGeo(), soft, n: hi ? 46 : 34, cell: 1.15, sway: 0, lie: 0.012, seed: 120, place(x, z, r1, r2, c) {
      const f = ground(x, z);
      if (f < 0.12 || r1 > 0.15 + 1.1 * Math.max(W.litterAt(x, z), f * 0.75)) return 0;
      const k = r2 * r2;
      c.setRGB(0.12 + 0.14 * k, 0.078 + 0.075 * k, 0.042 + 0.016 * k);
      return 0.75 + ((r1 * 7.3) % 1) * 0.6;
    } }));
  };
  C.clear = function (scene) { for (const l of layers) { scene.remove(l.im); l.im.geometry.dispose(); l.im.material.dispose(); } layers.length = 0; };
  C.update = function (cam, t) { uTime.value = t; for (const l of layers) l.update(cam); };
  C.count = () => layers.reduce((n, l) => n + l.im.count, 0);
  C.meshes = () => layers.map(l => l.im);      // (left out of the ponds' mirror: W.reflect)
})();
