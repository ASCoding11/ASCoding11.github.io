/* Backrooms 1v1–4v4: what the rooms are made of. Looks only: where walls, posts, doorways and builds are, and what they
 * block, is decided in index.html (buildMap, pieceShape) and nothing here is read by movement, shots or the bots. Nothing drawn
 * stands more than 5 cm proud of the box that stops you, apart from the cornice right under the 12 m ceiling.
 *
 *   const ROOM = BRRoom({ THREE, hi, CEIL, canvasTex, noise });
 *   ROOM.geo         wallH, wallV, jamb, post, pillar, bigPillar, lowH, lowV, panel, frame: one geometry each, for instancing
 *   ROOM.mat         wall, low, floor, ceil, trimLight (the metal round a ceiling light), lens(col): a light's own face
 *   ROOM.board(kind, rects)   a plywood build: framed sheets for the rectangles that are left of it
 *   ROOM.shade({ N, cell, walls, low, posts }) and ROOM.light(fn)   the baked shade and the light of each cell (below)
 *   ROOM.dress(list, N)       sockets, vents, stains and peeling paper, as one mesh for the whole map
 *
 * Light. Every surface of the room asks two small pictures of the map, seen from above, how bright it is: `occ`, how closed in
 * a spot is (walls darken the carpet at their feet, and each other in the corners), and `lit`, the light in each cell. When a
 * bank of lights flickers only `lit` is redrawn: one pixel a cell. */
window.BRRoom = function (X) {
  'use strict';
  const { THREE, hi, CEIL, canvasTex, noise } = X, V3 = THREE.Vector3, PI = Math.PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const rand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  // =====================================================================
  //  Pictures
  // =====================================================================
  const Q = hi ? 1024 : 512, K = Q / 1024;
  const soft = (g, x, y, r, col, squash) => { g.save(); g.translate(x, y); g.scale(1, squash || 1); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
  // Wallpaper: a 2 m square of it, two rolls wide. Pale bands with a column of nested chevrons, and a chain of small diamonds
  // between two hairlines, printed a little darker than the paper with a light edge, so it looks pressed in.
  const wallTex = canvasTex(Q, Q, (g) => {
    g.scale(K, K); g.fillStyle = '#d9c06c'; g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = 'rgba(120,88,20,.05)'; g.fillRect(512, 0, 512, 1024);
    for (let x = 0; x < 1024; x += 128) {
      const q = g.createLinearGradient(x + 14, 0, x + 82, 0); q.addColorStop(0, 'rgba(255,240,178,0)'); q.addColorStop(.5, 'rgba(255,242,186,.32)'); q.addColorStop(1, 'rgba(255,240,178,0)'); g.fillStyle = q; g.fillRect(x + 14, 0, 68, 1024);
      for (const [l, a] of [[13, .3], [83, .3], [96, .2], [117, .2]]) { g.fillStyle = 'rgba(112,82,22,' + a + ')'; g.fillRect(x + l, 0, 2, 1024); g.fillStyle = 'rgba(255,246,200,' + a * .8 + ')'; g.fillRect(x + l + 2, 0, 1.5, 1024); }
    }
    const chev = (x, y, w, h) => { g.beginPath(); g.moveTo(x - w, y + h); g.lineTo(x, y); g.lineTo(x + w, y + h); g.stroke(); };
    for (const [dx, dy, col] of [[1.5, 1.8, 'rgba(255,248,208,.5)'], [0, 0, 'rgba(116,84,22,.5)']]) {
      g.strokeStyle = g.fillStyle = col; g.lineJoin = 'miter'; g.lineCap = 'butt';
      for (let c = 0; c < 8; c++) for (let r = 0; r < 8; r++) {
        const x = c * 128 + 48 + dx, y = r * 128 + (c % 2 ? 64 : 0) + dy;
        for (const o of [-1024, 0]) { g.lineWidth = 5; chev(x, y + 26 + o, 23, 23); g.lineWidth = 3.6; chev(x, y + 42 + o, 18, 18); g.lineWidth = 2.6; chev(x, y + 56 + o, 12.5, 12.5); g.beginPath(); g.arc(x, y + 84 + o, 3.6, 0, 7); g.fill(); g.beginPath(); g.arc(x, y + 12 + o, 2.6, 0, 7); g.fill(); }
      }
      for (let c = 0; c < 8; c++) for (let y = 16; y < 1024; y += 32) { const x = c * 128 + 107.5 + dx; g.beginPath(); g.moveTo(x, y - 7 + dy); g.lineTo(x + 5, y + dy); g.lineTo(x, y + 7 + dy); g.lineTo(x - 5, y + dy); g.closePath(); g.fill(); }
    }
    // where two rolls meet
    for (const x of [0, 512]) { g.fillStyle = 'rgba(70,50,10,.42)'; g.fillRect(x, 0, 1.6, 1024); g.fillStyle = 'rgba(255,248,214,.4)'; g.fillRect(x + 1.6, 0, 2, 1024); g.fillStyle = 'rgba(80,58,14,.08)'; g.fillRect((x + 1018) % 1024, 0, 6, 1024); }
    g.setTransform(1, 0, 0, 1, 0, 0); noise(g, Q, Q, 13);
  }, 1, 1);
  // Carpet: 2 m of a worn loop pile, lit from one side
  const carpetTex = canvasTex(Q, Q, (g) => {
    const im = g.createImageData(Q, Q), p = im.data, R = rand(11), H = new Float32Array(Q * Q), n = Math.round(Q / (hi ? 9 : 5));   // loops
    const s = Q / n, jx = [], jy = [], kk = []; for (let i = 0; i < n * n; i++) { jx.push((R() - .5) * .5); jy.push((R() - .5) * .5); kk.push(.72 + R() * .5 + (R() < .06 ? .3 : 0)); }
    for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) {
      const cx = Math.floor(x / s), cy = Math.floor(y / s); let best = 9, k = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = (cx + a + n) % n, j = (cy + b + n) % n, q = j * n + i, u = x / s - (cx + a + .5 + jx[q]), v = y / s - (cy + b + .5 + jy[q]), d = u * u * 1.3 + v * v; if (d < best) { best = d; k = kk[q]; } }
      H[y * Q + x] = k * (1 - Math.min(.8, best * 1.5));
    }
    for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) { const o = (y * Q + x) * 4, h = H[y * Q + x], l = H[((y + 1) % Q) * Q + (x + 1) % Q], v = .5 + h * .5 + (h - l) * .9 + (R() - .5) * .1; p[o] = 152 * v; p[o + 1] = 131 * v; p[o + 2] = 78 * v; p[o + 3] = 255; }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 26; i++) { const x = R() * Q, y = R() * Q, r = (30 + R() * 130) * K, c = R() < .5 ? 'rgba(44,32,8,.1)' : 'rgba(214,192,128,.07)'; for (const a of [-Q, 0, Q]) for (const b of [-Q, 0, Q]) soft(g, x + a, y + b, r, c); }
  }, 1, 1);
  // Ceiling: 2 m of it: mineral-fibre tiles 1 m square, let into a white metal grid
  const ceilTex = canvasTex(512, 512, (g) => {
    const R = rand(5); g.fillStyle = '#ddd6b8'; g.fillRect(0, 0, 512, 512);
    for (const [a, b] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { g.fillStyle = 'rgba(' + (R() < .5 ? '120,96,40' : '255,252,232') + ',' + (.03 + R() * .05) + ')'; g.fillRect(a, b, 256, 256); }
    for (let i = 0; i < 2600; i++) { const s = 1 + R() * R() * 3; g.fillStyle = 'rgba(96,84,52,' + (.18 + R() * .3) + ')'; g.fillRect(R() * 512, R() * 512, s, s * (.5 + R() * .7)); }
    for (let k = 0; k < 512; k += 256) for (const t of [0, 1]) { const f = (o, w, c) => { g.fillStyle = c; if (t) g.fillRect(k + o, 0, w, 512); else g.fillRect(0, k + o, 512, w); }; f(0, 12, '#efe9d2'); f(0, 1.5, 'rgba(60,50,24,.55)'); f(12, 5, 'rgba(60,50,24,.42)'); f(17, 5, 'rgba(60,50,24,.14)'); f(507, 5, 'rgba(60,50,24,.2)'); }
    noise(g, 512, 512, 7);
  }, 1, 1);
  // A light's face: two tubes behind ribbed plastic
  const lensTex = canvasTex(64, 128, (g) => { g.fillStyle = '#e4dcb8'; g.fillRect(0, 0, 64, 128); for (const x of [18, 46]) { const q = g.createLinearGradient(x - 15, 0, x + 15, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - 15, 3, 30, 122); } for (let y = 0; y < 128; y += 4) { g.fillStyle = 'rgba(120,108,70,.13)'; g.fillRect(0, y, 64, 1); } for (let x = 0; x < 64; x += 4) { g.fillStyle = 'rgba(120,108,70,.09)'; g.fillRect(x, 0, 1, 128); } g.strokeStyle = 'rgba(80,70,40,.4)'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 128); }, 1, 1);
  // Office felt: 1 m of it
  const fabricTex = canvasTex(256, 256, (g) => { const R = rand(3); g.fillStyle = '#8890a0'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 3) for (let x = 0; x < 256; x += 3) { g.fillStyle = (x / 3 + y / 3) % 2 ? 'rgba(200,206,218,' + (.06 + R() * .16) + ')' : 'rgba(40,44,56,' + (.06 + R() * .18) + ')'; g.fillRect(x, y, 3, 3); } noise(g, 256, 256, 12); }, 1, 1);
  // Plywood: a whole 4 m build. Two sheets with a joint down the middle, and the timbers of the frame and brace along where the
  // model has them (a Locker build skin paints its own frame and brace in the same places)
  const plyTex = canvasTex(Q, Q, (g) => {
    const R = rand(17); g.scale(K * 8, K * 8);   // 128 units across, like the build skins
    const wood = (x, y, w, h, base, dark, along, gap) => {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = base; g.fillRect(x, y, w, h); const L = along ? h : w, S = along ? w : h;
      for (let s = -4; s < S + 4; s += gap) { const ph = R() * 7, a = .5 + R() * 1.1, f = .05 + R() * .05; g.strokeStyle = dark + (.05 + R() * .17).toFixed(2) + ')'; g.lineWidth = .1 + R() * .34; g.beginPath(); for (let l = 0; l <= L; l += 3) { const o = s + Math.sin(l * f + ph) * a + Math.sin(l * .021 + ph * 2) * 1.6; along ? g.lineTo(x + o, y + l) : g.lineTo(x + l, y + o); } g.stroke(); }
      g.restore();
    };
    wood(0, 0, 64, 128, '#d2b07c', 'rgba(126,84,38,', 1, .55); wood(64, 0, 64, 128, '#caa774', 'rgba(118,78,36,', 1, .55);
    for (let i = 0; i < 9; i++) { const x = 12 + R() * 104, y = 12 + R() * 104, r = .5 + R() * .8; for (let k = 3; k > 0; k--) { g.strokeStyle = 'rgba(104,64,24,.3)'; g.lineWidth = .3; g.beginPath(); g.ellipse(x, y, r * k * .5, r * k * 1.1, 0, 0, 7); g.stroke(); } g.fillStyle = 'rgba(82,46,16,.75)'; g.beginPath(); g.ellipse(x, y, r * .5, r * .8, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(52,32,10,.75)'; g.fillRect(63.8, 0, .4, 128); g.fillStyle = 'rgba(255,236,196,.35)'; g.fillRect(64.2, 0, .3, 128);
    const T = '#b08550', D = 'rgba(88,54,20,';
    g.save(); g.translate(64, 64); g.rotate(-PI / 4); wood(-92, -2.6, 184, 5.2, T, D, 0, .55); g.restore();
    wood(0, 0, 128, 8, T, D, 0, .7); wood(0, 120, 128, 8, T, D, 0, .7); wood(0, 0, 8, 128, '#a97e4a', D, 1, .7); wood(120, 0, 8, 128, '#a97e4a', D, 1, .7);
    g.fillStyle = 'rgba(40,36,32,.85)'; for (const a of [4, 124]) for (let b = 4; b <= 124; b += 12) for (const [x, y] of [[a, b], [b, a]]) { g.beginPath(); g.arc(x, y, .42, 0, 7); g.fill(); }
    g.setTransform(1, 0, 0, 1, 0, 0); noise(g, Q, Q, 12);
  }, 1, 1);

  // Slow, even noise for the dirt that never quite repeats, and the two pictures of the map
  const cloud = (() => { const S = 64, b = new Uint8Array(S * S * 4).fill(255); for (let k = 0; k < 3; k++) { const R = rand(29 + k * 13), d = new Float32Array(S * S); for (const [c, a] of [[4, .5], [8, .27], [16, .15], [32, .08]]) { const L = []; for (let i = 0; i < c * c; i++) L.push(R()); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * c, v = y / S * c, i = u | 0, j = v | 0, f = u - i, h = v - j, F = f * f * (3 - 2 * f), H = h * h * (3 - 2 * h), q = (m, n) => L[(n % c) * c + m % c]; d[y * S + x] += a * lerp(lerp(q(i, j), q(i + 1, j), F), lerp(q(i, j + 1), q(i + 1, j + 1), F), H); } } for (let i = 0; i < S * S; i++) b[i * 4 + k] = clamp((d[i] - .2) / .6, 0, 1) * 255; }
    const t = new THREE.DataTexture(b, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
  const dataTex = (n) => { const b = new Uint8Array(n * n * 4).fill(128), t = new THREE.DataTexture(b, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  const U = { uOcc: { value: dataTex(1) }, uLit: { value: dataTex(1) }, uFlr: { value: dataTex(1) }, uCloud: { value: cloud }, uW: { value: 48 } };

  // =====================================================================
  //  Materials. kind: 0 wall, 1 floor, 2 ceiling, 3 decal
  // =====================================================================
  function roomMat(kind, opt) {
    const m = new THREE.MeshLambertMaterial(opt); if (kind === 0 || kind === 3) m.vertexColors = true;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float trim; varying float vTrim; varying vec3 vWp; varying vec3 vWn;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { vec4 q = vec4(transformed, 1.); vec3 wn = normal;
          #ifdef USE_INSTANCING
            q = instanceMatrix * q; wn = mat3(instanceMatrix) * wn;
          #endif
          vWp = (modelMatrix * q).xyz; vWn = mat3(modelMatrix) * wn; vTrim = ${kind === 0 ? 'trim' : '0.'}; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          uniform sampler2D uOcc, uLit, uFlr, uCloud; uniform float uW; varying float vTrim; varying vec3 vWp; varying vec3 vWn;`)
        .replace('#include <map_fragment>', kind === 1 ? `
          diffuseColor.rgb *= mapTexelToLinear(texture2D(map, vWp.xz * .5)).rgb; vec2 cl = texture2D(uCloud, vWp.xz * .053).rg; diffuseColor.rgb *= mix(.8, 1.12, cl.r) * mix(.9, 1.08, cl.g);`
          + (hi ? 'diffuseColor.rgb *= mix(.7, 1., .7 + dot(texture2D(map, vWp.zx * .137 + .31).rgb, vec3(.62)));' : '')
        : kind === 2 ? 'diffuseColor.rgb *= mapTexelToLinear(texture2D(map, vWp.xz * .5 + vec2(.25, 0.))).rgb * mix(.88, 1.06, texture2D(uCloud, vWp.xz * .06).r);'
        : kind === 0 ? `
          vec2 along = vec2(abs(vWn.x) > .5 ? vWp.z + 7. : vWp.x, vWp.y);
          vec3 cl = texture2D(uCloud, vTrim < .5 ? along * vec2(.11, .05) : vWp.y < .17 ? vec2(vWp.y * 5., along.x * .4) : vec2((vWp.x + vWp.z) * 3.1, vWp.y * .22)).rgb;
          vec3 papr = mapTexelToLinear(texture2D(map, vUv)).rgb * mix(vec3(.86, .83, .74), vec3(1.05), cl.r);
          papr *= mix(vec3(1.), vec3(.76, .66, .47), smoothstep(.5, .8, cl.g) * (smoothstep(1.5, .1, vWp.y) * .75 + smoothstep(${(CEIL - 4).toFixed(1)}, ${(CEIL - .3).toFixed(1)}, vWp.y) * .55));
          diffuseColor.rgb *= mix(papr, vec3(.62 + .7 * cl.b), vTrim);`
        : '#include <map_fragment>')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 wn = normalize(vWn); ` + (kind === 1 ? `
          float oc = texture2D(uOcc, vWp.xz / uW).r; vec2 cc = fract(vWp.xz * .25) - .5;
          diffuseColor.rgb *= texture2D(uFlr, vWp.xz / uW).rgb * 2. * (1. - .7 * smoothstep(.04, .62, oc)) * (1.06 - .5 * dot(cc, cc));`
        : kind === 2 ? 'float oc = texture2D(uOcc, vWp.xz / uW).r; diffuseColor.rgb *= texture2D(uLit, vWp.xz / uW).rgb * 2. * (1. - .4 * smoothstep(.05, .7, oc));'
        : kind === 3 ? 'if (abs(wn.y) > .5) diffuseColor.rgb *= texture2D(uFlr, vWp.xz / uW).rgb * 2.; else diffuseColor.rgb *= texture2D(uLit, (vWp.xz + wn.xz * 1.3) / uW).rgb * 2. * mix(.8, 1., smoothstep(0., 2.6, vWp.y));'
        : `float oc = texture2D(uOcc, (vWp.xz + wn.xz * .34) / uW).r;
          diffuseColor.rgb *= texture2D(uLit, (vWp.xz + wn.xz * 1.3) / uW).rgb * 2. * (1. - .62 * smoothstep(.16, .66, oc)) * mix(.6, 1., smoothstep(-.6, 2.2, vWp.y)) * mix(1., 1.14, smoothstep(2., 10., vWp.y));`));
    };
    m.customProgramCacheKey = () => 'brroom' + kind; return m;
  }
  const mat = { wall: roomMat(0, { map: wallTex }), low: roomMat(0, { map: fabricTex }), floor: roomMat(1, { map: carpetTex }), ceil: roomMat(2, { map: ceilTex }),
    trimLight: new THREE.MeshLambertMaterial({ color: 0xe9e3cd, emissive: 0x6a6450 }), lens: (c) => new THREE.MeshBasicMaterial({ map: lensTex, color: c }) };

  // =====================================================================
  //  Shapes
  // =====================================================================
  function Buf() { const B = { p: [], n: [], u: [], c: [], t: [], i: [] }; return B; }
  const _a = new V3(), _b = new V3();
  // a flat four-cornered face, corners given going round; it faces the way n points (or, without n, the way they go round)
  function quad(B, P, uv, c, trim, n) {
    const o = B.p.length / 3; _a.set(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]); _b.set(P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]); if (_a.lengthSq() < 1e-12) _a.set(P[2][0] - P[1][0], P[2][1] - P[1][1], P[2][2] - P[1][2]); _a.cross(_b).normalize(); let f = 0; if (n && _a.x * n[0] + _a.y * n[1] + _a.z * n[2] < 0) { _a.negate(); f = 1; }
    P.forEach((q, k) => { B.p.push(...q); B.n.push(_a.x, _a.y, _a.z); B.u.push(...uv[k]); const s = c[k] || c[0]; B.c.push(s[0], s[1], s[2]); B.t.push(trim); });
    if (f) B.i.push(o, o + 2, o + 1, o, o + 3, o + 2); else B.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  function done(B, noTrim) { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', F(B.p, 3)); g.setAttribute('normal', F(B.n, 3)); g.setAttribute('uv', F(B.u, 2)); g.setAttribute('color', F(B.c, 3)); if (!noTrim) g.setAttribute('trim', F(B.t, 1)); g.setIndex(B.i); return g; }
  const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, W1 = [1, 1, 1], WOOD = lin(0x6b4726), WOOD2 = lin(0x8e643a), WOOD3 = lin(0x3f2914), CROWN = lin(0xd9cd9c), CROWN2 = lin(0xa99a66);
  // mouldings, from the bottom up: [how far it stands out, height, colour]
  const SKIRT = [[.046, 0, WOOD3], [.044, .02, WOOD2], [.028, .038, WOOD3], [.028, .128, WOOD], [.02, .144, WOOD2], [.008, .15, WOOD2], [0, .166, WOOD2]];
  const CORNICE = [[0, CEIL - .34, CROWN2], [.02, CEIL - .3, CROWN], [.13, CEIL - .12, CROWN2], [.18, CEIL - .06, CROWN], [.18, CEIL, CROWN]];
  // wallpaper and mouldings along a path seen from above ([x, z] corners, the room on the left of the way you walk). closed: it
  // goes right round. sharp corners of the mouldings are mitred
  function run(B, path, closed, u0, profiles) {
    const n = path.length, segs = closed ? n : n - 1, dir = [], out = []; for (let i = 0; i < segs; i++) { const a = path[i], b = path[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); dir.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]); }
    const nor = (i) => [dir[i][1], -dir[i][0]];   // out into the room
    for (let i = 0; i < n; i++) { const A = closed ? nor((i + n - 1) % n) : nor(Math.max(0, i - 1)), C = closed ? nor(i) : nor(Math.min(segs - 1, i)), k = 1 + A[0] * C[0] + A[1] * C[1]; out.push([(A[0] + C[0]) / k, (A[1] + C[1]) / k]); }
    let u = u0 || 0; for (let i = 0; i < segs; i++) {
      const a = path[i], b = path[(i + 1) % n], N = nor(i), oa = out[i], ob = out[(i + 1) % n], L = dir[i][2], e = L < .06, w = e ? [1.12, 1.12, 1.1] : W1;   // a cut corner catches the light
      quad(B, [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], CEIL, b[1]], [a[0], CEIL, a[1]]], [[u / 2, 0], [(u + L) / 2, 0], [(u + L) / 2, CEIL / 2], [u / 2, CEIL / 2]], [w], 0, [N[0], 0, N[1]]);
      for (const P of profiles) for (let k = 0; k < P.length - 1; k++) { const [d0, y0, c0] = P[k], [d1, y1] = P[k + 1]; if (y0 === y1 && d0 === d1) continue; const q = (p, o, d, y) => [p[0] + o[0] * d, y, p[1] + o[1] * d]; quad(B, [q(a, oa, d0, y0), q(b, ob, d0, y0), q(b, ob, d1, y1), q(a, oa, d1, y1)], [[u, y0], [u + L, y0], [u + L, y1], [u, y1]], [c0], 1, [N[0], (d0 - d1) || .001, N[1]]); }
      u += L;
    }
  }
  const TRIMS = [SKIRT, CORNICE];
  const box4 = (w, d, c) => c ? [[-w + c, -d], [w - c, -d], [w, -d + c], [w, d - c], [w - c, d], [-w + c, d], [-w, d - c], [-w, -d + c]] : [[-w, -d], [w, -d], [w, d], [-w, d]];
  const shift = (g) => { g.translate(0, -CEIL / 2, 0); return g; };   // the game places these by their middle
  // a wall 4 m long, along x: its two faces (a post covers each end)
  const wallH = (() => { const B = Buf(); run(B, [[-2, -.15], [2, -.15]], false, 0, TRIMS); run(B, [[2, .15], [-2, .15]], false, 0, TRIMS); return shift(done(B)); })();
  const wallV = wallH.clone().rotateY(PI / 2);
  // a doorway jamb, .8 m of wall with a wooden casing round its open end (the other end is inside a post)
  const jamb = (() => { const B = Buf(), h = .4, t = .15, co = .012, cw = .1; run(B, box4(h, t, .02), true, 0, TRIMS);
    for (const s of [-1, 1]) { // casing: a flat board on each face and one across the end
      const x0 = s * (h - cw), x1 = s * (h + co), up = CEIL - .35, g = (P, n, c) => quad(B, P, [[0, 0], [1, 0], [1, up], [0, up]], [c], 1, n);
      for (const z of [-1, 1]) { const a = z * (t + co), b = z * t; g([[x0, .17, a], [x1, .17, a], [x1, up, a], [x0, up, a]], [0, 0, z], WOOD); g([[x0, .17, b], [x0, .17, a], [x0, up, a], [x0, up, b]], [-s, 0, 0], WOOD3); quad(B, [[x0, up, b], [x1, up, b], [x1, up, a], [x0, up, a]], [[0, 0], [1, 0], [1, 1], [0, 1]], [WOOD2], 1, [0, 1, 0]); const r = z * (t + co + .008); g([[x0 + s * .012, .17, r], [x0 + s * .034, .17, r], [x0 + s * .034, up, r], [x0 + s * .012, up, r]], [0, 0, z], WOOD2); }
      // across the end: a stop down the middle, as if a door had once hung there
      const e = (z0, z1, d, c) => g([[x1 + s * d, .17, z0], [x1 + s * d, .17, z1], [x1 + s * d, up, z1], [x1 + s * d, up, z0]], [s, 0, 0], c), side = (z, n) => g([[x1, .17, z], [x1 + s * .014, .17, z], [x1 + s * .014, up, z], [x1, up, z]], [0, 0, n], WOOD3);
      e(-t - co, -.05, 0, WOOD); e(.05, t + co, 0, WOOD); e(-.05, .05, .014, WOOD2); side(-.05, -1); side(.05, 1);
    } return shift(done(B)); })();
  const post = (() => { const B = Buf(); run(B, box4(.18, .18, .022), true, 0, TRIMS); return shift(done(B)); })();
  const pillarOf = (r) => { const B = Buf(); run(B, box4(r, r, .05), true, 0, TRIMS); return shift(done(B)); };
  // an office partition: felt in a metal frame, on two feet
  const lowH = (() => { const B = Buf(), H = 1.25, M = lin(0x6f6f6a), M2 = lin(0x9d9c94), M3 = lin(0x44443f), t = .045, f = .06, bx = (x0, x1, y0, y1, z, c) => { for (const s of [-1, 1]) quad(B, [[x0, y0, s * z], [x1, y0, s * z], [x1, y1, s * z], [x0, y1, s * z]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], 1, [0, 0, s]); quad(B, [[x0, y1, -z], [x1, y1, -z], [x1, y1, z], [x0, y1, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], [M2], 1, [0, 1, 0]); for (const [x, s] of [[x0, -1], [x1, 1]]) quad(B, [[x, y0, -z], [x, y0, z], [x, y1, z], [x, y1, -z]], [[0, 0], [1, 0], [1, 1], [0, 1]], [c], 1, [s, 0, 0]); };
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x0 = -2 + k + .02, x1 = x0 + .96; for (const [y0, y1] of [[.14, .62], [.66, H - f]]) quad(B, [[x0, y0, s * t], [x1, y0, s * t], [x1, y1, s * t], [x0, y1, s * t]], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [[.86, .86, .86], [.86, .86, .86], W1, W1], 0, [0, 0, s]); }
    bx(-2, 2, H - f, H, .06, M); bx(-2, 2, .06, .14, .052, M); bx(-2, 2, .62, .66, .048, M); for (let k = 0; k <= 4; k++) { const x = clamp(-2 + k, -1.98, 1.98); bx(x - .02, x + .02, 0, H - f, .055, M); } for (const x of [-1.5, 1.5]) bx(x - .04, x + .04, 0, .03, .06, M3);
    const g = done(B); g.translate(0, -H / 2, 0); return g; })();
  const lowV = lowH.clone().rotateY(PI / 2);
  // a ceiling light: its glowing face, and the metal tray round it. 1 x 2 m, the size of two ceiling tiles
  const panel = (() => { const g = new THREE.PlaneGeometry(.94, 1.94); g.rotateX(PI / 2); g.translate(0, .016, 0); return g; })();
  const frame = (() => { const B = Buf(), ring = [[.53, 1.03, .03], [.53, 1.03, -.02], [.5, 1, -.03], [.48, .98, -.02], [.47, .97, .018]]; for (let k = 0; k < 4; k++) { const [w0, d0, y0] = ring[k], [w1, d1, y1] = ring[k + 1], P = (w, d, y) => [[-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d]], A = P(w0, d0, y0), C = P(w1, d1, y1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, out = [[0, -1], [1, 0], [0, 1], [-1, 0]][i], s = k < 2 ? 1 : -1; quad(B, [A[i], A[j], C[j], C[i]], [[0, 0], [1, 0], [1, 1], [0, 1]], [W1], 0, [out[0] * s * .6, -.5, out[1] * s * .6]); } } return done(B, true); })();

  // =====================================================================
  //  Builds. A piece is 4 m square and .25 thick; rects are the parts of it that are left ([a0, b0, a1, b1], metres from its
  //  middle: a along it, b up or across it). Every part is a sheet let into a timber frame of its own; a floor's or ramp's top is
  //  planks, level with what you walk on.
  // =====================================================================
  const TH = .125, FW = .25, CUT = [.76, .64, .48];
  function board(kind, rects) {
    const B = Buf(), wall = kind === 'wall', k = kind === 'ramp' ? Math.SQRT2 : 1;
    // a, b, t (t: through the piece) to the frame its mesh uses, and back to where it is on the picture
    const at = wall ? (a, b, t) => [a, b, t] : kind === 'floor' ? (a, b, t) => [a, t, b] : (a, b, t) => [b, t, a * k], uv = kind === 'ramp' ? (a, b) => [(b + 2) / 4, (a + 2) / 4] : (a, b) => [(a + 2) / 4, (b + 2) / 4];
    let tone = W1; const face = (P, c, n) => quad(B, P.map((p) => at(...p)), P.map((p) => uv(p[0], p[1])), P.map((p, i) => { const s = c[i] == null ? c[0] : c[i]; return [s * tone[0], s * tone[1], s * tone[2]]; }), 0, at(...n));
    // a length of timber over [a0, a1] x [b0, b1], from t0 to t1, its long edges planed off
    const timber = (a0, b0, a1, b1, t0, t1, sh) => {
      if (a0 > -1.99 && a1 < 1.99 && (a1 - a0) < (b1 - b0) || b0 > -1.99 && b1 < 1.99 && (b1 - b0) <= (a1 - a0)) tone = CUT;   // timber round a cut, away from the painted frame
      const e = .014, A = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], In = [[a0 + e, b0 + e], [a1 - e, b0 + e], [a1 - e, b1 - e], [a0 + e, b1 - e]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      for (const s of [-1, 1]) { const t = s > 0 ? t1 : t0; face(In.map((p) => [p[0], p[1], t]), [sh], [0, 0, s]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face([[...A[i], t - s * e], [...A[j], t - s * e], [...In[j], t], [...In[i], t]], [sh * 1.12], [N[i][0], N[i][1], s]); } }
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face([[...A[i], t0 + e], [...A[j], t0 + e], [...A[j], t1 - e], [...A[i], t1 - e]], [sh * .82], [N[i][0], N[i][1], 0]); }
      tone = W1;
    };
    for (const [a0, b0, a1, b1] of rects) {
      const w = Math.min(FW, (a1 - a0) * .22), h = Math.min(FW, (b1 - b0) * .22), T0 = -TH, T1 = wall ? TH : TH - .045, S = .06;
      timber(a0, b0, a1, b0 + h, T0, T1, .96); timber(a0, b1 - h, a1, b1, T0, T1, .96); timber(a0, b0 + h, a0 + w, b1 - h, T0 + .004, T1 - .004, .92); timber(a1 - w, b0 + h, a1, b1 - h, T0 + .004, T1 - .004, .92);
      // the sheet, darker along the frame
      const u = [a0 + w, a0 + w + .14, a1 - w - .14, a1 - w], v = [b0 + h, b0 + h + .14, b1 - h - .14, b1 - h];
      for (const s of wall ? [-1, 1] : [-1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const q = (x, y) => x === 0 || x === 3 || y === 0 || y === 3 ? .7 : 1.02; face([[u[i], v[j], s * S], [u[i + 1], v[j], s * S], [u[i + 1], v[j + 1], s * S], [u[i], v[j + 1], s * S]], [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], [0, 0, s]); }
      if (wall) { // the brace across a whole wall, corner to corner, on both sides
        if (a1 - a0 > 3.9 && b1 - b0 > 3.9) for (const s of [-1, 1]) { const e = 2 - FW, o = .11, t0 = s * S, t1 = s * (TH - .02), P = [[-e, -e], [-e + o, -e], [e, e - o], [e, e], [e - o, e], [-e, -e + o]]; face([P[0], P[1], P[2], P[3]].map((p) => [...p, t1]), [1], [0, 0, s]); face([P[0], P[3], P[4], P[5]].map((p) => [...p, t1]), [1], [0, 0, s]); face([[...P[1], t0], [...P[2], t0], [...P[2], t1], [...P[1], t1]], [.72], [1, -1, 0]); face([[...P[4], t0], [...P[5], t0], [...P[5], t1], [...P[4], t1]], [1.1], [-1, 1, 0]); }
      } else { // planks across the top, and joists under it
        const n = Math.round((a1 - a0) / .5), g = .008; for (let i = 0; i < n; i++) { const p0 = a0 + (a1 - a0) * i / n + g, p1 = a0 + (a1 - a0) * (i + 1) / n - g, e = .012, s = .94 + ((i * 7 + Math.round(b0 * 3)) % 5 + 5) % 5 * .03; face([[p0 + e, b0, TH], [p1 - e, b0, TH], [p1 - e, b1, TH], [p0 + e, b1, TH]], [s], [0, 0, 1]); for (const [x, y] of [[p0, p0 + e], [p1, p1 - e]]) face([[x, b0, TH - e], [y, b0, TH], [y, b1, TH], [x, b1, TH - e]], [s * .8], [y > x ? -1 : 1, 0, 1]); for (const [b, d] of [[b0, -1], [b1, 1]]) face([[p0, b, TH - .045], [p1, b, TH - .045], [p1, b, TH], [p0, b, TH]], [s * .85], [0, d, 0]); }
        for (const [a, d] of [[a0, -1], [a1, 1]]) face([[a, b0, TH - .045], [a, b1, TH - .045], [a, b1, TH], [a, b0, TH]], [.8], [d, 0, 0]);
        face([[a0, b0, TH - .044], [a1, b0, TH - .044], [a1, b1, TH - .044], [a0, b1, TH - .044]], [.3], [0, 0, 1]);
        const m = Math.round((b1 - b0) / 1); for (let i = 1; i < m; i++) { const b = b0 + (b1 - b0) * i / m; timber(a0 + w, b - .05, a1 - w, b + .05, T0 + .02, -S, .84); }
      }
    }
    return done(B, true);
  }

  // =====================================================================
  //  The two pictures of the map
  // =====================================================================
  // walls and low: rectangles [x0, z0, x1, z1] in metres; posts: [x, z, half width]
  function shade({ N, cell, walls, low, posts }) {
    const S = 16, n = N * S, m = S / cell; let a = new Float32Array(n * n), b = new Float32Array(n * n);
    const put = (x0, z0, x1, z1, v) => { x0 *= m; x1 *= m; z0 *= m; z1 *= m; for (let z = Math.max(0, Math.floor(z0)); z < Math.min(n, Math.ceil(z1)); z++) { const cz = Math.min(z + 1, z1) - Math.max(z, z0); for (let x = Math.max(0, Math.floor(x0)); x < Math.min(n, Math.ceil(x1)); x++) { const i = z * n + x; a[i] = Math.max(a[i], Math.min(1, v * cz * (Math.min(x + 1, x1) - Math.max(x, x0)))); } } };
    for (const w of walls) put(...w, 1); for (const w of low) put(...w, 1); for (const [x, z, r] of posts) put(x - r, z - r, x + r, z + r, 1);
    // spread it out: three passes of a running average, the edge of the map counting as wall
    const R = 2, W = 2 * R + 1; for (let k = 0; k < 3; k++) for (const [p, q] of [[1, n], [n, 1]]) { for (let j = 0; j < n; j++) { let s = 0; const at = (i) => i < 0 || i >= n ? .3 : a[j * q + i * p]; for (let i = -R - 1; i < R; i++) s += at(i); for (let i = 0; i < n; i++) { s += at(i + R) - at(i - R - 1); b[j * q + i * p] = s / W; } } const t = a; a = b; b = t; }
    const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = Math.min(255, a[i] * 560); d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; U.uOcc.value.dispose(); U.uOcc.value = t; U.uW.value = N * cell;
    for (const k of ['uLit', 'uFlr']) { U[k].value.dispose(); U[k].value = dataTex(N); }
  }
  // fn(x, z, floor) gives a cell's colour, 1 being ordinary light
  function light(N, fn) {
    [['uLit', false], ['uFlr', true]].forEach(([k, f]) => { const t = U[k].value, d = t.image.data; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const c = fn(x, z, f), o = (z * N + x) * 4; d[o] = clamp(c[0] * 127.5, 0, 255); d[o + 1] = clamp(c[1] * 127.5, 0, 255); d[o + 2] = clamp(c[2] * 127.5, 0, 255); d[o + 3] = 255; } t.needsUpdate = true; });
  }

  // =====================================================================
  //  What's on the walls and the carpet: flat pictures a few millimetres off them, as one mesh
  // =====================================================================
  const bitsTex = canvasTex(Q, Q, (g) => {
    const R = rand(41); g.scale(K, K); g.clearRect(0, 0, 1024, 1024);
    const plate = (x, y, w, h) => { g.fillStyle = 'rgba(40,28,6,.4)'; g.fillRect(x + 8, y + 10, w - 12, h - 12); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#f1e8cc'); q.addColorStop(1, '#d2c69e'); g.fillStyle = q; g.beginPath(); g.moveTo(x + 16, y + 6); g.arcTo(x + w - 10, y + 6, x + w - 10, y + h - 10, 9); g.arcTo(x + w - 10, y + h - 10, x + 6, y + h - 10, 9); g.arcTo(x + 6, y + h - 10, x + 6, y + 6, 9); g.arcTo(x + 6, y + 6, x + 20, y + 6, 9); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,252,236,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 14, y + 9); g.lineTo(x + w - 18, y + 9); g.stroke(); g.fillStyle = '#8b8160'; g.beginPath(); g.arc(x + w / 2 - 2, y + h / 2 - 2, 4, 0, 7); g.fill(); };
    plate(0, 0, 128, 192); for (const y of [34, 112]) { g.fillStyle = '#c4b78c'; g.beginPath(); g.ellipse(62, y + 22, 34, 27, 0, 0, 7); g.fill(); g.fillStyle = '#2c2412'; g.fillRect(46, y + 8, 6, 19); g.fillRect(72, y + 10, 6, 16); g.beginPath(); g.arc(62, y + 38, 6, 0, 7); g.fill(); }
    plate(128, 0, 128, 192); g.fillStyle = '#b3a678'; g.fillRect(170, 60, 40, 66); g.fillStyle = '#f5eed6'; g.fillRect(174, 63, 32, 30); g.fillStyle = '#c9bc93'; g.fillRect(174, 93, 32, 30);
    // a vent grille
    g.fillStyle = 'rgba(40,28,6,.45)'; g.fillRect(8, 214, 500, 304); g.fillStyle = '#d6caa2'; g.fillRect(4, 206, 500, 300); g.fillStyle = '#efe6c8'; g.fillRect(4, 206, 500, 5); g.fillStyle = '#9d9067'; g.fillRect(4, 500, 500, 6); g.fillStyle = '#120e06'; g.fillRect(34, 236, 440, 240);
    for (let y = 240; y < 472; y += 20) { const q = g.createLinearGradient(0, y, 0, y + 15); q.addColorStop(0, '#e8dfbf'); q.addColorStop(.6, '#a99c70'); q.addColorStop(1, '#4a4124'); g.fillStyle = q; g.fillRect(34, y, 440, 14); } g.fillStyle = '#c0b388'; g.fillRect(250, 236, 9, 240); g.fillStyle = '#7d7250'; for (const x of [19, 489]) for (const y of [221, 491]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    // paper hanging off the wall, bare plaster behind it
    { const P = (n, f) => { const L = []; for (let i = 0; i <= n; i++) L.push(f(i / n)); return L; }, l = P(16, (t) => [20 + 26 * t + R() * 9, 530 + t * 470]), r = P(16, (t) => [222 - 60 * t * t + R() * 9, 530 + t * 470]), poly = (A, c) => { g.fillStyle = c; g.beginPath(); A.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };
      poly(l.concat(r.slice().reverse()), '#a99a78'); for (let i = 0; i < 500; i++) { g.fillStyle = R() < .5 ? 'rgba(90,74,46,.16)' : 'rgba(226,214,180,.2)'; const t = R(); g.fillRect(lerp(44, 200 - 60 * t * t, R()), 532 + t * 462, 3 + R() * 9, 2 + R() * 5); }
      const c = P(16, (t) => [222 - 60 * t * t + 4, 530 + t * 470]), d = P(16, (t) => [222 - 60 * t * t - 8 - 78 * t * (1.2 - .4 * t), 530 + t * 462]); poly(c.concat(d.slice().reverse()).map(([x, y]) => [x - 9, y + 9]), 'rgba(40,28,8,.45)'); poly(c.concat(d.slice().reverse()), '#e9dfbc'); const q = g.createLinearGradient(120, 0, 220, 0); q.addColorStop(0, 'rgba(120,98,50,.55)'); q.addColorStop(.5, 'rgba(120,98,50,0)'); poly(c.concat(d.slice().reverse()), q); }
    // water run down from the ceiling
    for (let i = 0; i < 60; i++) { const x = 512 + 60 + R() * 392, l = 60 + R() * R() * 420, w = 6 + R() * 40; const q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(96,62,14,.13)'); q.addColorStop(.8, 'rgba(84,54,12,.1)'); q.addColorStop(1, 'rgba(84,54,12,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - w, 0); g.quadraticCurveTo(x - w * .5, l * .6, x, l); g.quadraticCurveTo(x + w * .5, l * .6, x + w, 0); g.fill(); }
    // a dried puddle: rings inside rings, dark at the rim
    for (const [cx, cy, r0] of [[768, 768, 205], [690, 850, 110], [860, 700, 120]]) { const n = 60, h = []; for (let i = 0; i < 9; i++) h.push([R() * 7, .05 / (1 + i * .7)]); for (const [k, a] of [[1, .075], [.86, .04], [.62, .035]]) { g.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * PI * 2; let r = 1; h.forEach(([p, m], j) => { r += Math.sin(t * (j + 2) + p + k) * m * 1.6; }); const x = cx + Math.cos(t) * r * r0 * k, y = cy + Math.sin(t) * r * r0 * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.fillStyle = 'rgba(58,38,8,' + a + ')'; g.fill(); g.strokeStyle = 'rgba(52,32,6,' + a * 2.2 + ')'; g.lineWidth = 4; g.stroke(); } }
  }, 1, 1);
  mat.bits = roomMat(3, { map: bitsTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  // [picture's corner and size out of 1024], size in metres, height of its middle
  const BITS = { socket: [[0, 0, 128, 192], .11, .165, .36], sw: [[128, 0, 128, 192], .11, .165, 1.25], vent: [[0, 200, 512, 320], .95, .6, .62], high: [[0, 200, 512, 320], .95, .6, 3.05], peel: [[8, 524, 232, 484], .62, 1.35, 2.6], run: [[520, 2, 496, 500], 2.4, 3.6, CEIL - 2.1], floor: [[540, 540, 460, 460], 2.6, 2.6, 0] };
  // faces: wall faces 4 m long, [x, z of the middle of its foot, the way it faces x, z]; cells: [x, z] middles. What goes where
  // depends only on where the wall is, so a map always looks the same
  function dress(faces, cells) {
    const B = Buf(), put = (k, x, y, z, nx, nz, r, flip) => { const [[px, py, pw, ph], w0, h0] = BITS[k], w = w0 * (r || 1) / 2 * (flip ? -1 : 1), h = h0 * (r || 1) / 2, u0 = px / 1024, u1 = (px + pw) / 1024, v0 = 1 - (py + ph) / 1024, v1 = 1 - py / 1024, uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      if (k === 'floor') { const a = flip * 6.28, c = Math.cos(a) * h, s = Math.sin(a) * h; quad(B, [[x - c - s, .006, z + s - c], [x + c - s, .006, z - s - c], [x + c + s, .006, z - s + c], [x - c + s, .006, z + s + c]], uv, [W1], 0, [0, 1, 0]); return; }
      const X0 = x + nx * .006, Z0 = z + nz * .006, tx = nz, tz = -nx; quad(B, [[X0 - tx * w, y - h, Z0 - tz * w], [X0 + tx * w, y - h, Z0 + tz * w], [X0 + tx * w, y + h, Z0 + tz * w], [X0 - tx * w, y + h, Z0 - tz * w]], uv, [W1], 0, [nx, 0, nz]); };
    for (const [x, z, nx, nz] of faces) {
      const R = rand((x * 731 + z * 9176 + nx * 53 + nz * 97 + 4096) | 0); R(); const a = R(), b = R(), c = (R() - .5) * 2.4, e = R(), tx = nz, tz = -nx, go = (k, o, r, f) => put(k, x + tx * o, BITS[k][3], z + tz * o, nx, nz, r, f);
      if (a < .2) go('socket', c); else if (a < .27) go('sw', c); else if (a < .35) go('vent', c * .8); else if (a < .4) go('high', c * .8);
      if (b < .1) go('peel', e > .5 ? -c : -c * .7, .8 + e * .5, e < .5); else if (b < .24) go('run', c * .5, .8 + e * .3, e < .5);
    }
    for (const [x, z] of cells) { const R = rand((x * 911 + z * 3571 + 77) | 0); R(); if (R() < .16) put('floor', x + (R() - .5) * .9, 0, z + (R() - .5) * .9, 0, 0, .6 + R() * .5, R()); }
    return B.p.length ? new THREE.Mesh(done(B), mat.bits) : null;
  }
  return { dress, bitsTex, geo: { wallH, wallV, jamb, post, pillar: pillarOf(.45), bigPillar: pillarOf(.75), lowH, lowV, panel, frame }, mat, board, shade, light, plyTex, wallTex };
};
