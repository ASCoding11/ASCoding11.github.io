/*
 * The world of Bed Battles as you see it: sky, clouds, far islands, plants on the blocks, beds, stalls, forges, banners.
 * Drawing only; what is solid is decided by the `world` array in index.html, never from here.
 *   const I = BBIsles({ THREE, MK, PK, PAL, TEAMS, SL, hi, scene, renderer, sun, atlas, GY, B, get, WX, WZ, gemPix })
 *                                   gemPix: the moonstone as 16 rows of 16 pixels (tones '0'-'4', '.' empty), as in the HUD
 *   I.blockMat, I.kindOf(t)         material of the blocks, and what kind of block each is to it (see buildChunk() in index.html)
 *   I.detail(x0, x1, z0, z1)        a mesh of grass, flowers, mushrooms and crystal shards for a chunk (or null)
 *   I.furniture(gens)               stalls, banners and forges, one mesh per island, plus what moves (shopkeepers, turning ingots)
 *   I.bed(t)                        a team's bed, on its own because it can be broken
 *   I.coins                         geometry of a copper ingot, a silver ingot and a moonstone: what drops out of a forge
 *   I.ember, I.seed, I.arrow        geometry of thrown things
 *   I.relight()                     something solid changed: draw the sun's shadows again (they are still, so they cost nothing between)
 *   I.tick(t, camera)               every frame: sky follows the camera, clouds drift, grass sways, forges turn
 * Everything is boxes and cut-out pictures from pix.js (16 pixels to a block) or whole cubes, so it matches the blocks.
 */
(function () {
  'use strict';
  window.BBIsles = function (X) {
    const LK = window.BedLooks, { THREE, MK, PK, PAL, TEAMS, SL, hi, scene, renderer, sun, atlas, GY, B, get, WX, WZ, gemPix } = X, { box, speck, join, hash } = PK, { lerp, clamp, mix, at } = MK;
    const PI = Math.PI, TAU = PI * 2, CX = WX / 2, CZ = WZ / 2, CREAM = '#fff1dc', INK = '#241d42', C = (h) => new THREE.Color(h);
    const U = { uT: { value: 0 } }, SUN = new THREE.Vector3(-0.5, 0.76, -0.4).normalize();

    // ---------- light ----------
    sun.position.copy(SUN);
    if (hi) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
      sun.castShadow = true; sun.target.position.set(CX, GY - 2, CZ); sun.position.copy(sun.target.position).addScaledVector(SUN, 110); scene.add(sun.target);
      const c = sun.shadow.camera; c.left = -66; c.right = 66; c.top = 60; c.bottom = -60; c.near = 20; c.far = 210; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.05; sun.shadow.radius = 1.5;
    }
    let stale = false, lastSun = -9; const relight = () => { stale = hi; };

    // ---------- sky ----------
    const HAZE = '#c4dff2', C3 = (h) => { const c = C(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
    scene.fog.color.set(HAZE); scene.fog.near = 70; scene.fog.far = 230;
    const sky = new THREE.Mesh(new THREE.BoxGeometry(400, 400, 400), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
      fragmentShader: `varying vec3 vD; void main(){ vec3 d = normalize(vD), S = normalize(vec3(-0.5, 0.42, -0.62)); float h = d.y;
          vec3 c = mix(${C3(HAZE)}, ${C3('#93c8f2')}, smoothstep(0.0, 0.22, h)); c = mix(c, ${C3('#5a9fe6')}, smoothstep(0.15, 0.6, h)); c = mix(c, ${C3('#3f7fd0')}, smoothstep(0.55, 1.0, h));
          // a square sun with a soft glow round it
          vec3 r = normalize(cross(S, vec3(0.0, 1.0, 0.0))), u = cross(r, S); float f = dot(d, S), q = max(abs(dot(d, r)), abs(dot(d, u))) / max(f, 0.001);
          c += vec3(1.0, 0.86, 0.6) * pow(max(f, 0.0), 24.0) * 0.28; if (f > 0.0) { c = mix(c, vec3(1.0, 0.95, 0.72), step(q, 0.075)); c = mix(c, vec3(1.0, 1.0, 0.94), step(q, 0.055)); }
          gl_FragColor = vec4(c, 1.0); }` }));
    sky.renderOrder = 9; sky.frustumCulled = false; scene.add(sky);   // drawn after everything solid, at the far end of the depth range, so only the sky you can see is worked out

    // ---------- the sea of cloud, and square clouds over and round it ----------
    const SEA = -9, sea = (() => {
      const N = 64, D = new Uint8Array(N * N * 4), R = MK.rand(41), grid = (n) => { const g = Array.from({ length: n * n }, R); return (x, y) => { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (p, r) => g[(r % n) * n + p % n]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; }, a = grid(6), b = grid(16), T = ['#cfe0f3', '#dde9f8', '#eaf2fb', '#f7fbff'].map(MK.rgb);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const f = a(x, y) * 0.65 + b(x, y) * 0.35, c = T[clamp((f - 0.28) * 9 | 0, 0, 3)], i = (y * N + x) * 4; D[i] = c[0] * 255; D[i + 1] = c[1] * 255; D[i + 2] = c[2] * 255; D[i + 3] = 255; }
      const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.repeat.set(800 / (N * 2.5), 800 / (N * 2.5)); t.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = -PI / 2; m.position.set(CX, SEA, CZ); m.renderOrder = 8; scene.add(m); return m;
    })();
    // whole cubes in one mesh, only the faces you can see. V: Map 'x,y,z' -> colour
    const SIDE = [[[1, 0, 0], 0.84], [[-1, 0, 0], 0.9], [[0, 1, 0], 1], [[0, -1, 0], 0.7], [[0, 0, 1], 0.78], [[0, 0, -1], 0.86]];
    function cubes(V, s, lit) {   // lit: how bright each side is
      const p = [], n = [], c = [], ix = [];
      for (const [k, col] of V) { const [x, y, z] = k.split(',').map(Number), q = MK.rgb(col);
        for (const [f, [d, sh]] of SIDE.entries()) { if (V.has((x + d[0]) + ',' + (y + d[1]) + ',' + (z + d[2]))) continue; const b = p.length / 3, u = d[0] ? [0, 1, 0] : d[1] ? [0, 0, 1] : [1, 0, 0], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], e = lit ? lit[f] : sh;
          for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { p.push((x + d[0] * 0.5 + u[0] * i + v[0] * j) * s, (y + d[1] * 0.5 + u[1] * i + v[1] * j) * s, (z + d[2] * 0.5 + u[2] * i + v[2] * j) * s); n.push(d[0], d[1], d[2]); c.push(q[0] * e, q[1] * e, q[2] * e); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
      const g = new THREE.BufferGeometry(), A = (k, a) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); A('position', p); A('normal', n); A('color', c); g.setIndex(ix); return g;
    }
    const clouds = (() => {   // flat square heaps, no two turned alike; the low ones stand in the sea, the high ones drift over
      const R = MK.rand(9), group = new THREE.Group(), mt = new THREE.MeshBasicMaterial({ vertexColors: true }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
      const kinds = [0, 1, 2].map((k) => { const V = new Map(); for (let i = 0; i < 4 + k; i++) { const w = 2 + (R() * 3 | 0), d = 1 + (R() * 3 | 0), x = (R() * 7 | 0) - 3, z = (R() * 4 | 0) - 2, h = 1 + (R() * 2.2 | 0); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) for (let y = 0; y < h; y++) V.set((x + a) + ',' + y + ',' + (z + b), '#ffffff'); } return cubes(V, 1, [0.94, 0.97, 1, 0.86, 0.92, 0.95]); });
      kinds.forEach((g, k) => { const lowN = 20, N = lowN + 9, m = new THREE.InstancedMesh(g, mt, N); for (let i = 0; i < N; i++) { const low = i < lowN, a = (i * 3 + k) * 2.39996, f = i / lowN, r = low ? 26 + Math.sqrt(f) * 190 : 40 + R() * 190, z = low ? lerp(2.5, 7, f) * (0.8 + R() * 0.5) : 5 + R() * 5; e.set(0, (R() * 4 | 0) * PI / 2, 0); m.setMatrixAt(i, M.compose(p.set(Math.cos(a) * r, low ? SEA + (r < 78 ? -z * 0.1 : z * 0.3) : 66 + R() * 26, Math.sin(a) * r), q.setFromEuler(e), s.set(z, low ? z * 0.8 : z * 0.45, z))); } m.frustumCulled = false; group.add(m); });
      group.position.set(CX, 0, CZ); scene.add(group); return group;
    })();

    // ---------- islands out of reach: a cottage with a light on, a mill, pines; and two balloons ----------
    const farMat = new THREE.MeshLambertMaterial({ vertexColors: true }), sails = [], balloons = [];
    (() => {
      const R = MK.rand(77), V = new Map(), h2 = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5; return v - Math.floor(v); };
      const isle = (ox, oy, oz, r, kind) => {
        const put = (x, y, z, c) => V.set((ox + x) + ',' + (oy + y) + ',' + (oz + z), c);
        for (let x = -r - 1; x <= r + 1; x++) for (let z = -r - 1; z <= r + 1; z++) { const d = Math.hypot(x, z), rr = r + Math.sin(Math.atan2(z, x) * 3 + ox) * 0.9; if (d > rr) continue; put(x, 0, z, h2(x, z) > 0.5 ? '#79b04e' : '#6ea544'); const dep = 2 + Math.floor(Math.pow(1 - d / (rr + 0.5), 0.75) * (r + 2) + h2(z, x) * 1.6); for (let j = 1; j <= dep; j++) put(x, -j, z, j < 3 ? '#8a6240' : j % 3 ? '#8e8e94' : '#7f7f86'); }
        const pine = (x, z, h) => { for (let y = 1; y < h; y++) put(x, y, z, '#6a4a33'); for (let y = 2; y <= h + 1; y++) { const w = y > h ? 0 : ((h + 1 - y) % 2 ? 1 : 2) * (y > h - 1 ? 0.5 : 1); for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (Math.abs(i) + Math.abs(k) <= w + 0.5 && (i || k || y >= h)) put(x + i, y, z + k, (i + k + y) % 2 ? '#3f7a3c' : '#4a8a45'); } };
        for (let i = 0; i < r * 0.7; i++) { const a = R() * TAU, d = r * (0.45 + R() * 0.35); pine(Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d), 5 + (R() * 4 | 0)); }
        if (kind === 'house') { for (let x = -2; x <= 2; x++) for (let z = -2; z <= 1; z++) for (let y = 1; y <= 3; y++) put(x, y, z, Math.abs(x) === 2 || z === -2 || z === 1 ? (y === 2 && (x === 0 || (Math.abs(x) === 2 && z === 0)) ? '#ffe39a' : '#e8d5b8') : '#a5804b'); for (let k = 0; k < 3; k++) for (let x = -3 + k; x <= 3 - k; x++) for (let z = -3; z <= 2; z++) put(x, 4 + k, z, k % 2 ? '#b4543f' : '#c4614a'); put(1, 7, -1, '#8a8a92'); put(1, 6, -1, '#8a8a92'); }
        if (kind === 'mill') { for (let y = 1; y <= 7; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) put(x, y, z, y > 6 ? '#b4543f' : y === 4 && !x ? '#ffe39a' : '#e8dcc8'); put(0, 8, 0, '#c4614a'); }
      };
      const at3 = (deg, r) => [Math.round(CX + Math.cos(deg * PI / 180) * r), Math.round(CZ + Math.sin(deg * PI / 180) * r)], mills = [];
      for (const [deg, r, y, size, kind] of (hi ? (a) => a : (a) => a.filter((q) => q[4]))([[24, 92, 24, 7, 'house'], [68, 118, 12, 9, ''], [118, 96, 28, 5, 'mill'], [158, 124, 17, 8, 'house'], [205, 98, 11, 6, ''], [246, 112, 27, 8, 'mill'], [292, 94, 20, 5, ''], [334, 126, 30, 9, '']])) { const [x, z] = at3(deg, r); isle(x, y, z, size, kind); if (kind === 'mill') mills.push([x, y, z]); }
      scene.add(new THREE.Mesh(cubes(V, 1), farMat));
      const sv = new Map(); for (let i = 1; i < 11; i++) { sv.set(i + ',0,0', '#6a4a33'); sv.set(-i + ',0,0', '#6a4a33'); sv.set('0,' + i + ',0', '#6a4a33'); sv.set('0,' + -i + ',0', '#6a4a33'); if (i > 2) for (let j = 1; j < 3; j++) { sv.set(i + ',' + j + ',0', CREAM); sv.set(-i + ',' + -j + ',0', CREAM); sv.set(-j + ',' + i + ',0', CREAM); sv.set(j + ',' + -i + ',0', CREAM); } }
      const sg = cubes(sv, 0.5); for (const [x, y, z] of mills) { const m = new THREE.Mesh(sg, farMat), a = Math.atan2(CX - x, CZ - z); m.position.set(x + Math.sin(a) * 2, y + 6, z + Math.cos(a) * 2); m.rotation.order = 'YXZ'; m.rotation.y = a; scene.add(m); sails.push(m); }
      for (const [c, d, deg, r, y] of [['#ff7a68', CREAM, 44, 84, 40], ['#8f7bf0', '#ffe0a0', 226, 92, 46]]) {
        const bv = new Map(); [1.2, 2.3, 3.3, 4.2, 4.6, 4.6, 4.2, 3.3, 1.8].forEach((w, j) => { for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) <= w) bv.set(x + ',' + j + ',' + z, Math.floor((Math.atan2(z, x) / TAU + 1) * 8) % 2 ? c : d); });
        for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) bv.set(x + ',-4,' + z, '#a06a42'); for (const x of [-1, 1]) for (const z of [-1, 1]) for (const k of [-3, -2, -1]) bv.set(x + ',' + k + ',' + z, '#6a4a33');
        const m = new THREE.Mesh(cubes(bv, 0.9), farMat), [x, z] = at3(deg, r); m.position.set(x, y, z); m.userData.y = y; scene.add(m); balloons.push(m);
      }
    })();

    // ---------- blocks ----------
    // edge: for each face, which of its four sides is an open edge (so the light can catch it); cell: where on the face
    const blockMat = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true });
    blockMat.onBeforeCompile = (s) => {
      s.uniforms.uT = U.uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 edge; attribute vec2 cell; attribute float kind; varying vec4 vEdge; varying vec2 vCell; varying float vKind; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vEdge = edge; vCell = cell; vKind = kind; vWp = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vEdge; varying vec2 vCell; varying float vKind; varying vec3 vWp; uniform float uT;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          { // the pixel along an open edge is a little lighter, and the seams of a block somebody built with a little darker, so you can count them on a bridge
            vec4 e = vEdge * step(vec4(vCell.x, 1.0 - vCell.x, vCell.y, 1.0 - vCell.y), vec4(0.0625)); float m = max(max(e.x, e.y), max(e.z, e.w));
            if (vKind > 3.5 && m > 0.0) diffuseColor.rgb *= m < 0.9 ? 0.8 : 1.1; else diffuseColor.rgb *= 1.0 + 0.07 * step(0.9, m);
            if (vKind > 0.5 && vKind < 1.5) diffuseColor.rgb *= mix(vec3(0.94, 0.98, 0.95), vec3(1.07, 1.03, 0.94), 0.5 + 0.5 * sin(floor(vWp.x) * 0.23 + 1.3 * sin(floor(vWp.z) * 0.17))); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (vKind > 2.5 && vKind < 3.5) totalEmissiveRadiance += diffuseColor.rgb * (0.26 + 0.1 * sin(uT * 1.7 + dot(floor(vWp), vec3(1.7, 2.3, 3.1))));
          else if (vKind > 1.5 && vKind < 2.5) totalEmissiveRadiance += diffuseColor.rgb * 0.16;`);   // leaves let some sun through
    };
    blockMat.customProgramCacheKey = () => 'bbblock';
    const kindOf = (t) => t === B.TURF ? 1 : t === B.LEAF ? 2 : t === B.CRYSTAL ? 3 : t >= B.FELT && t <= B.BASALT ? 4 : 0;   // 4: blocks players build with

    // ---------- plants: crossed cut-out pictures ----------
    const LEAFY = { l: '#84bd4c', h: '#a2d468', b: '#6ba33f', d: '#4f7f2f' };
    const TUFT = [['..l......l..', '..l..h...l..', '.ll..h..ll.l', '.lb.hl..lb.l', '.lb.hb.lb.bl', '..b.bb.bb.b.', '..bdbbbdbbb.', '...dbdbbdb..'], ['............', '......h.....', '.l....h..l..', '.l.h.hl..l..', '.bl.hhb.lb..', '..b.hbb.bb..', '..bbbdbbb...', '...dbbdb....'], ['....h.......', '....h....l..', '.l..hl..ll..', '.ll.lb..lb.l', '..b.lbh.b.bl', '..bbbbhbb.b.', '...bdbbbdbb.', '...dbbdbbd..']];
    const FLOWER = [['..aaa...', '.aaeaa..', '.aeeea..', '.aaeaa..', '..aaa...', '...s....', '...s.s..', '.s.sss..', '.sss....', '...s....'], ['........', '..aa....', '.aaaa...', '.aeea...', '..ea....', '...s..s.', '...s.ss.', '.s.sss..', '..sss...', '...s....']], FCOL = [['#fff6ea', '#ffc23f'], ['#f28cb4', '#fff1b8'], ['#7f9cf5', '#e8f0ff'], ['#ffcf4a', '#e08a2e']];
    const SHROOM = ['..rrrr....', '.rrwrrr...', 'rwrrrrwr..', 'rrrrwrrr..', '.dddddd.r.', '...cc..rwr', '...cc..rrr', '...ck...c.', '...ck...c.'], SHARD = ['......h.....', '.....hhl....', '.....hlb....', '.....hlb..h.', '..h..hlb.hl.', '..hl.hlb.hb.', '..hb.hlb.hb.', '.hlb.hlbhlb.', '.hlbbhlbhlb.', '..bbdblbbd..'];
    const plant = (rows, pal, s) => { const g = PK.cross(rows, pal, s).toNonIndexed(), P = g.attributes.position.array; return { p: P, u: g.attributes.uv.array, n: P.length / 3 }; };
    const PLANT = { tuft: TUFT.map((r) => plant(r, LEAFY, 0.8)), flower: FCOL.map(([a, e], i) => plant(FLOWER[i & 1], { a, e, s: '#5f9a3a' }, 0.8)), shroom: plant(SHROOM, { r: '#d9503f', w: '#fff1dc', d: '#a8382e', c: '#f3e3c8', k: '#cdb79a' }, 0.7), shard: plant(SHARD, { h: '#e8fffa', l: '#a8f2e6', b: '#5fd8c8', d: '#35a8a2' }, 1) };
    const plantMat = new THREE.MeshLambertMaterial({ map: PK.tex, alphaTest: 0.5, side: THREE.DoubleSide });
    plantMat.onBeforeCompile = (s) => {   // the tops sway; both sides are lit like the ground they stand on
      s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float w = uT * 1.6 + position.x * 0.7 + position.z * 0.5; transformed.x += sin(w) * sway; transformed.z += cos(w * 0.8) * sway * 0.7; }');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    };
    plantMat.customProgramCacheKey = () => 'bbplant';
    const h2 = (x, z) => { let h = (x * 374761393 + z * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const bare = new Set(), keepBare = (x, z, r) => { for (let i = Math.floor(x - r); i <= x + r; i++) for (let k = Math.floor(z - r); k <= z + r; k++) if (Math.hypot(i + 0.5 - x, k + 0.5 - z) < r) bare.add(i * 1000 + k); };   // nothing grows where furniture stands
    function detail(x0, x1, z0, z1) {
      const put = []; let n = 0; const add = (s, x, y, z, w) => { put.push([s, x, y, z, w]); n += s.n; };
      for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) for (let y = GY - 1; y < GY + 4; y++) {   // plants only grow on the islands' own ground
        const t = get(x, y, z); if ((t !== B.TURF && t !== B.CRYSTAL) || get(x, y + 1, z) !== 0) continue; const h = h2(x * 5 + y, z * 7 - y), h3 = h2(z * 3 + 11, x * 9 + y);
        if (t === B.CRYSTAL) { add(PLANT.shard, x + 0.5, y + 1, z + 0.5, 0); continue; } if (bare.has(x * 1000 + z)) continue;
        const px = x + 0.5 + (h3 - 0.5) * 0.3, pz = z + 0.5 + (h - 0.5) * 0.3, own = LK.grow && LK.grow(x, z, h, h3);
        if (own) { if (own[0]) add(own[0], px, y + 1, pz, own[1]); continue; }   // an island in another look grows its own
        if (h < 0.16) add(PLANT.tuft[(h3 * 3) | 0], px, y + 1, pz, 0.05); else if (h > 0.4 && h < 0.46) add(PLANT.flower[(h3 * 4) | 0], px, y + 1, pz, 0.03); else if (h > 0.985) add(PLANT.shroom, px, y + 1, pz, 0);
      }
      if (!n) return null;
      const p = new Float32Array(n * 3), N = new Float32Array(n * 3), u = new Float32Array(n * 2), w = new Float32Array(n); let q = 0;
      for (const [S, X0, Y0, Z0, sw] of put) { for (let i = 0; i < S.n; i++) { const o = q + i, y = S.p[i * 3 + 1]; p[o * 3] = S.p[i * 3] + X0; p[o * 3 + 1] = y + Y0; p[o * 3 + 2] = S.p[i * 3 + 2] + Z0; N[o * 3 + 1] = 1; w[o] = y > 0.1 ? sw : 0; } u.set(S.u, q * 2); q += S.n; }
      const g = new THREE.BufferGeometry(), A = (k, a, m) => g.setAttribute(k, new THREE.BufferAttribute(a, m)); A('position', p, 3); A('normal', N, 3); A('uv', u, 2); A('sway', w, 1); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, plantMat); m.receiveShadow = hi; return m;
    }

    // ---------- furniture ----------
    const solid = (m) => { m.castShadow = m.receiveShadow = hi; return m; };
    const wood = (c, up) => (f, x, y) => { const a = up ? x : y, b = up ? y : x; return a % 4 === 3 ? mix(c, '#3a2418', 0.32) : speck(c, a, (b >> 2) + a * 3, 0.09); };   // boards four pixels wide, with grain along them
    const OAK = '#b98d58', PINE = '#9a6f45', DARK = '#7a5434';
    // the bed lies along x, foot at -1, head at +1, inside its two cells
    function bedGeo(t) {
      const T = TEAMS[t], G = [], pat = (f, x, y) => SL.pat(t, f === 'l' || f === 'r' ? x : x, f === 't' ? y : y + 1);
      for (const x of [-14, 14]) for (const z of [-6.5, 6.5]) G.push(box(3, 4, 3, x * 0.98, 0, z, wood(DARK)));
      G.push(box(29, 3, 15, 0, 3, 0, wood(PINE)), box(28, 4, 14, 0, 6, 0, (f, x, y) => speck('#fbf6f0', x, y, 0.03)));
      G.push(box(17, 5, 16, -5.6, 5.6, 0, pat), box(4, 5, 16, 4.6, 5.7, 0, (f, x, y) => speck(CREAM, x, y, 0.035), { grow: 0.12 }));
      G.push(box(6, 3, 12, 10.2, 9.6, 0, (f, x, y, w, h) => (f === 't' ? x === 0 || x === w - 1 : false) ? T.col : speck('#ffffff', x, y, 0.035)));
      const board = (f, x, y, w, h) => { if (f === 't' || f === 'b' || f === 'f' || f === 'k') return speck(PINE, x, y, 0.08); if (x < 2 || x > w - 3 || y < 2 || y > h - 3) return speck(x < 2 || x > w - 3 ? PINE : OAK, x, y, 0.08); const p = h > 10 ? SL.patch(t, x - 4, y - 3) : null; return p || speck(T.col, x, y, 0.05); };
      G.push(box(2, 17, 16, 15, 0, 0, board), box(2, 10, 16, -15, 0, 0, board)); return join(G);
    }
    const ringGeo = new THREE.RingGeometry(2.3, 2.6, 4, 1, Math.PI / 4), beds = [];
    function bed(t) {
      const T = TEAMS[t], g = new THREE.Group(), m = solid(new THREE.Mesh(beds[t] || (beds[t] = bedGeo(t)), PK.mat)); m.rotation.y = Math.atan2(-T.sz, T.sx); g.add(m); keepBare((T.bed[0] + T.bed2[0]) / 2 + 0.5, (T.bed[1] + T.bed2[1]) / 2 + 0.5, 1.3);
      g.position.set((T.bed[0] + T.bed2[0]) / 2 + 0.5, GY, (T.bed[1] + T.bed2[1]) / 2 + 0.5);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: C(PAL.danger), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));   // the alarm ring shown when an enemy is close to it
      ring.rotation.x = -PI / 2; ring.position.y = 0.05; ring.visible = false; g.add(ring); g.userData.ring = ring; return g;
    }
    // the market stall: its front is +z (face 'k')
    function stallGeo(t) {
      const T = TEAMS[t], G = [], stripe = (f, x, y, w) => speck((f === 'l' || f === 'r' ? f === 'l' : ((f === 'k' ? x : w - 1 - x) >> 2) % 2 === 0) ? T.col : CREAM, x, y, 0.04);
      G.push(box(26, 12, 11, 0, 0, 0, wood(PINE, true)), box(29, 2, 15, 0, 12, 0, wood(OAK)));
      G.push(box(11, 1, 15, 0, 13.4, 0, (f, x, y) => SL.pat(t, x, y), { grow: 0.15 }), box(11, 9, 1, 0, 4.9, 7.2, (f, x, y) => (f === 'k' && SL.patch(t, x - 2, y - 1)) || (y === 8 ? CREAM : SL.pat(t, x, y + 2)), { grow: 0.15 }));
      for (const x of [-13.5, 13.5]) for (const z of [-6, 6.5]) G.push(box(2, z < 0 ? 35 : 31, 2, x, 0, z, wood(DARK, true)));
      [[35, -7], [33, 0], [31, 7]].forEach(([y, z]) => G.push(box(32, 2, 8, 0, y, z, stripe))); for (let i = 0; i < 8; i++) G.push(box(4, i % 2 ? 3 : 2, 1, 14 - i * 4, i % 2 ? 28 : 29, 10.4, i % 2 ? T.col : CREAM));
      // what's for sale: a bolt of cloth, a crate of buns, a moonstone; and two lanterns
      G.push(box(5, 5, 5, -10, 14, 1, (f, x, y) => SL.pat(t, x, y)), box(7, 3, 6, 10, 14, -2, wood(OAK)));
      for (const [x, z] of [[8.6, -3.4], [11.6, -3], [9.8, -0.6]]) G.push(box(3, 2, 3, x, 16.4, z, (f, u, v) => f === 't' ? speck('#d28f42', u, v, 0.12) : v ? '#f3d49c' : '#b06f2e'));
      G.push(MK.at(gemGeo().clone(), 9.5 / 16, 14 / 16, 5 / 16, 0, 0.3, 0, 0.95)); for (const x of [-10.5, 10.5]) G.push(box(3, 1, 3, x, 27.4, 8, '#4a3428'), box(2, 3, 2, x, 24.4, 8, '#ffe08a', { glow: 1.5 }), box(3, 1, 3, x, 23.4, 8, '#4a3428'));
      return join(G);
    }
    // the shopkeeper: a sleepy sheep in a nightcap, elbows on the counter
    const keeperGeo = (t) => { const T = TEAMS[t], wool = (f, x, y) => speck('#f7f1e8', x, y, 0.06), face = '#7c6d88', cap = (f, x, y) => y % 3 ? '#4a55b0' : '#6673cc';
      return join([box(10, 18, 8, 0, 0, 0, wool), box(6, 6, 6, 0, 18, 1, (f, x, y) => f === 'k' && y === 2 && x !== 2 && x !== 3 ? CREAM : f === 'k' && y === 4 && (x === 2 || x === 3) ? '#2f2838' : f === 'k' && y > 2 && x > 0 && x < 5 ? mix(face, CREAM, 0.14) : speck(face, x, y, 0.05)),
        box(8, 3, 7, 0, 22.5, -0.4, wool), box(2, 2, 2, -4, 20.4, 0, face), box(2, 2, 2, 4, 20.4, 0, face), box(7, 2, 6, 0, 25, -0.4, CREAM), box(6, 2, 5, 0, 26.6, -0.4, cap), box(4, 2, 4, 1.4, 28.4, -0.8, cap), box(2, 2, 2, 4, 27.4, -0.8, T.col), ...[-1, 1].map((s) => box(3, 3, 8, s * 5.4, 12.4, 5, (f, x, y) => f === 'k' ? face : wool(f, x, y)))]); };

    // ---------- currency: pixel-art ingots and a cut gem. Origin: the middle of the bottom, so a dropped one sits on the ground ----------
    const COPPER = ['#8a4522', '#b9652f', '#e08a4c', '#f3a765', '#ffd3a0'], SILVER = ['#6a6f7a', '#8f949f', '#b4b9c3', '#d9dde4', '#f8fafc'];
    const ingot = (T) => {   // 10 x 5 pixels, two layers and a narrower top, half the size of a block's pixels
      const side = (up) => (f, x, y, w, h) => { const r = hash(x, y, up ? 3 : 7); if (f === 'b') return T[0]; if (f === 't') return up ? (x === 0 || y === h - 1 ? T[4] : x === w - 1 || y === 0 ? T[2] : r < 0.12 ? T[4] : r > 0.86 ? T[2] : T[3]) : T[3]; return T[Math.max(0, (up ? 3 : y ? 1 : 2) - (f === 'r' || f === 'k' ? 1 : 0) + (r > 0.9 ? 1 : 0))]; };
      return at(join([box(10, 2, 5, 0, 0, 0, side(false)), box(8, 1, 3, 0, 2, 0, side(true))]), 0, 0, 0, 0, 0, 0, 0.5);
    };
    let _gem = null; const gemGeo = () => {   // the same picture as in the HUD, cut out of card with a dark line round it; it stands up
      if (_gem) return _gem; const g16 = (x, y) => y >= 0 && y < 16 && x >= 0 && x < 16 && gemPix[y][x] !== '.', rows = []; let lo = 0;
      for (let y = 0; y < 16; y++) { let r = ''; for (let x = 0; x < 16; x++) r += g16(x, y) ? gemPix[y][x] : g16(x - 1, y) || g16(x + 1, y) || g16(x, y - 1) || g16(x, y + 1) ? 'o' : '.'; rows.push(r); if (/[^.]/.test(r)) lo = y; }
      const s = 1 / 44; _gem = PK.slab(rows, { 0: '#17646b', 1: '#2a9c9c', 2: '#4fd6c6', 3: '#9df3e6', 4: '#f0fffc', o: '#0d3438' }, s, s * 2); return at(_gem, -8 * s, -(15 - lo) * s, 0);
    };
    const coins = { cu: ingot(COPPER), ag: ingot(SILVER), mo: gemGeo() };

    // ---------- forges ----------
    const padGeo = (gn) => {
      const moon = gn.kind === 'mo', c = moon ? PAL.moon : TEAMS[gn.team].col, lit = mix(c, '#ffffff', 0.25), G = [];
      G.push(box(26, 1.6, 26, 0, 0, 0, (f, x, y) => {
        if (f !== 't') return speck('#7d7d86', x, y, 0.1); const r = Math.max(Math.abs(x - 12.5), Math.abs(y - 12.5)), d = Math.min(Math.abs(x - 12.5), Math.abs(y - 12.5));
        if (r > 9) return (x + y * 3) % 7 === 0 ? '#6a6a73' : speck('#96969e', x, y, 0.1);                                                      // a paved rim
        if (r > 8) return d < 2 ? '#4a4856' : lit; if (r > 7) return '#34323e';                                                                   // the glowing ring, open in the middle of each side
        const p = !moon && SL.patch(gn.team, (x - 6) >> 1, (y - 6) >> 1); if (p === TEAMS[Math.max(0, gn.team)].dark) return c; if (moon && Math.abs(x - 12.5) + Math.abs(y - 12.5) < 5) return c; return speck('#45434f', x, y, 0.12);
      }));
      for (const x of [-11, 11]) for (const z of [-11, 11]) G.push(box(4, 5, 4, x, 0, z, (f, u, v) => v && f !== 't' ? speck('#85858e', u, v, 0.1) : '#a6a6ae'), box(2, 1, 2, x, 5, z, c, { glow: 1.25 }));
      return join(G);
    };
    // a flag at the back of each home island, so you can tell from far away whose it is
    const bannerGeo = (t) => {
      const T = TEAMS[t], G = [box(6, 3, 6, 0, 0, 0, (f, x, y) => speck('#8f8f97', x, y, 0.1)), box(2, 66, 2, 0, 3, 0, wood(DARK, true)), box(4, 3, 4, 0, 69, 0, '#ffd45e'), box(22, 2, 2, 0, 63, 2, wood(DARK))];
      const flag = (w, h, y, top) => G.push(box(w, h, 1, 0, y, 2, (f, x, v) => { const u = x + (20 - w) / 2, V = v + top; if (f === 'k' || f === 'f') { const p = SL.patch(t, (u - 3) >> 1, (V - 6) >> 1); if (p) return p; if (u === 0 || u === 19) return T.dark; } return SL.pat(t, u >> 1, V >> 1); }));
      flag(20, 26, 37, 0); flag(14, 2, 35, 26); flag(8, 2, 33, 28); return join(G);
    };

    // ---------- the islands' furniture, put together once ----------
    let built = null, spin = [], keepers = [];
    function furniture(gens) {
      const homes = TEAMS.map(() => []), moons = [];
      TEAMS.forEach((T, t) => {
        const a = Math.atan2(-T.sx, -T.sz), bx = T.cx + 0.5 + T.sx * 3.4 + T.ox * 4.4, bz = T.cz + 0.5 + T.sz * 3.4 + T.oz * 4.4, kx = T.stall[0] - Math.sin(a) * 0.66, kz = T.stall[1] - Math.cos(a) * 0.66;   // the counter faces the island's middle
        keepBare(T.stall[0], T.stall[1], 1.5); keepBare(kx, kz, 0.7); keepBare(bx, bz, 0.6);
        if (!built) { homes[t].push(at(stallGeo(t), T.stall[0], GY, T.stall[1], 0, a), at(bannerGeo(t), bx, GY, bz, 0, Math.atan2(-T.ox, -T.oz))); const k = solid(new THREE.Mesh(keeperGeo(t), PK.mat)); k.position.set(kx, GY, kz); k.rotation.order = 'YXZ'; k.rotation.y = a; keepers.push(k); }
      });
      const seen = new Set(); for (const gn of gens) { const k = gn.x + ',' + gn.z; keepBare(gn.x, gn.z, 1.25); if (seen.has(k) || built) continue; seen.add(k); const g = at(padGeo(gn), gn.x, gn.y, gn.z); if (gn.team >= 0) homes[gn.team].push(g); else moons.push(g); spin.push([gn.x, gn.y + (gn.kind === 'mo' ? 2.2 : 2.1), gn.z, gn.kind === 'mo' ? 1 : 0]); }
      relight(); if (built) return built;
      built = new THREE.Group(); for (const l of homes) built.add(solid(new THREE.Mesh(join(l), PK.mat))); for (const g of moons) { g.computeBoundingSphere(); const m = new THREE.Mesh(g, PK.mat); m.receiveShadow = hi; built.add(m); } built.add(...keepers);
      // what turns above a forge: a copper ingot with a silver one across it, or a big moonstone
      const big = [join([at(ingot(COPPER), 0, 0, 0, 0, 0, 0, 2.4), at(ingot(SILVER), 0, 0.225, 0, 0, PI / 2, 0, 2.4)]), at(gemGeo().clone(), 0, 0, 0, 0, 0, 0, 2.6)];
      spin = [0, 1].map((k) => { const L = spin.filter((s) => s[3] === k), m = new THREE.InstancedMesh(big[k], PK.mat, L.length); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); built.add(m); return [m, L]; });
      return built;
    }
    const clear = () => bare.clear();

    // ---------- thrown things ----------
    const fire = (f, x, y) => { const h = hash(x, y, f.charCodeAt(0)); return h < 0.3 ? '#fff0a8' : h < 0.65 ? '#ffb43c' : '#f0602c'; };
    const ember = at(join([box(5, 5, 5, 0, -2.5, 0, fire), box(3, 2, 3, 0, 2.5, 0, fire), box(1, 2, 1, 0.5, 4.5, 0, '#f0602c')]), 0, 0, 0);
    const seed = join([box(5, 5, 5, 0, -2.5, 0, (f, x, y) => x % 2 ? speck('#7ccc7c', x, y, 0.08) : '#5aa868'), box(1, 2, 1, 0, 2.5, 0, '#4a7d3c'), box(3, 1, 2, 1.5, 4, 0, '#8fd860')]);
    const arrow = join([box(1, 1, 10, 0, -0.5, 0, (f, x, y) => speck('#9a6c40', x, y, 0.1)), box(2, 2, 2, 0, -1, 5.5, (f, x, y) => x + y ? '#aab3c4' : '#ffffff'), box(1, 1, 1, 0, -0.5, 7, '#dfe5ee'), box(3, 0.4, 3, 0, -0.2, -4, (f, x, y) => y === 1 ? '#ff6f5e' : CREAM), box(0.4, 3, 3, 0, -1.5, -4, (f, x, y) => y === 1 ? '#ff6f5e' : CREAM)]);

    const _m = new THREE.Matrix4();
    function tick(t, camera) {
      if (stale && Math.abs(t - lastSun) > 0.2) { stale = false; lastSun = t; renderer.shadowMap.needsUpdate = true; }   // at most five times a second
      U.uT.value = t % 3600; sky.position.copy(camera.position); clouds.rotation.y = t * 0.0011;
      for (const s of sails) s.rotation.z = t * 0.35; balloons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 0.3 + i * 2) * 0.8; b.rotation.y = t * 0.03 + i; });
      if (!built) return;
      for (const [m, L] of spin) { for (let i = 0; i < L.length; i++) { const p = L[i]; m.setMatrixAt(i, _m.makeRotationY(t * 1.1 + p[0]).setPosition(p[0], p[1] + Math.sin(t * 1.5 + p[0]) * 0.09, p[2])); } m.instanceMatrix.needsUpdate = true; }
      keepers.forEach((m, i) => { m.rotation.x = Math.sin(t * 0.9 + i * 1.7) * 0.03 + 0.02; });
    }
    return { uT: U.uT, plant, keepBare, blockMat, kindOf, detail, bed, furniture, coins, clear, relight, tick, ember, seed, arrow };
  };
})();
