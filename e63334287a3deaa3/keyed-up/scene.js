/*
 * Keyed Up: the race, drawn. window.KUScene. Needs three.js r187 (and ../autores.js, loaded before this).
 *
 * STYLE
 *  - Mood: warm, tactile, brisk. Toy cars made from mechanical-keyboard keycaps race across a green cutting mat on somebody's desk.
 *  - Real materials at toy scale (PBR, soft key light with shadows, warm late-afternoon light), not flat cartoon. Everything is
 *    built here in code: no downloaded models, textures or sounds.
 *  - Palette (PAL below): mat green, grid mint, keycap cream, charcoal, accent orange, walnut browns, danger red, 8 racer colours.
 *  - Shape: rounded keycap (soft square, dished top, thick bottom edge).
 *  - The track runs left to right across the whole view: start line left, chequered finish right, lanes on the mat's grid, a steel
 *    ruler along the front with marks at 25/50/75 %. Desk things sit behind, dimmer than the cars.
 *
 * INTERFACE
 *  const S = KUScene.create(canvas, {calm})        null if WebGL can't start (show plain bars)
 *  S.setRacers([{id,name,color,initial,me,ghost,bot}])   the `me` car takes the nearest lane, the ghost shares it
 *  S.progress(id, p01, speed01)   S.event(id, 'word'|'err'|'finish'|'gone'|'back', place)   S.phase('menu'|'lobby'|'count'|'race'|'over')
 *  S.count(n)   S.size()   S.frame(dtSeconds)   S.label(id) -> {x,y,vis} (CSS px in the canvas: top middle of the car)   S.colors
 * frame() draws only when something changed, so a still picture costs nothing.
 * phase('count') and phase('lobby') put every car back on the start line. In a low strip the lobby shows a two-row starting grid.
 */
(function () {
'use strict';
const PAL = {
  mat: '#1F4A3D', grid: '#7FB79F', cream: '#EFE7D6', charcoal: '#2E2D2B', orange: '#E8552D', red: '#C6322B',
  walnut: '#4A2F20', walnutDark: '#2F1D13', walnutLight: '#6E4A31', steel: '#C9CBC8', gone: '#8D8A84',
};
const COLORS = ['#EFE7D6', '#E8552D', '#2A9D8F', '#D9A21B', '#2F4C7A', '#7B4B7E', '#6FB3DE', '#8A8F3C'];
const FONT = 'Rubik, system-ui, -apple-system, "Segoe UI", sans-serif';
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const CAR = { len: 1.24, wid: 0.76, low: 0.14, high: 0.47, wheel: 0.19, ax: 0.375, az: 0.39 };
const BIG = 1.14; // the cars are drawn a little larger than a lane would hold them, so the letters read on a phone
const MAX_CARS = 9, DUST = 60, BITS = 180;

function create(canvas, opts) {
  const T = window.THREE;
  if (!T || !canvas) return null;
  try { // asked on a throwaway canvas first: autores.js covers the page when a renderer fails, and the game has its own fallback
    const c = document.createElement('canvas'), gl = c.getContext('webgl2');
    if (!gl) return null;
    const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  } catch (e) { return null; }
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  const calm = !!(opts && opts.calm);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new T.Scene();
  scene.background = new T.Color(PAL.walnutDark);
  const camera = new T.PerspectiveCamera(16, 2, 1, 400);
  const hemi = new T.HemisphereLight(0xfff0dc, 0x3a2a1e, 0.55);
  const sun = new T.DirectionalLight(0xffd7a3, 2.5);
  sun.castShadow = true;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2.5;
  const rim = new T.DirectionalLight(0xbfd4ff, 0.55);
  rim.position.set(7, 4, 2);
  scene.add(hemi, sun, sun.target, rim);

  // ---------- drawing on canvases ----------
  const paper = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h)); return c; };
  const texture = (c, repeat) => {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso;
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // the same desk every time
  function speckle(g, w, h, n, light, dark, a, s) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = rnd() < 0.5 ? light : dark; g.globalAlpha = a * rnd();
      g.fillRect(rnd() * w, rnd() * h, s, s);
    }
    g.globalAlpha = 1;
  }

  // ---------- something to reflect: a room with a warm window ----------
  (function environment() {
    const c = paper(256, 128), g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, '#cfc6b8'); sky.addColorStop(0.42, '#a8957c'); sky.addColorStop(0.55, '#5a4230'); sky.addColorStop(1, '#24170f');
    g.fillStyle = sky; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#fff3d8'; g.fillRect(34, 22, 46, 34);
    g.fillStyle = '#ffdba6'; g.fillRect(150, 30, 20, 26);
    g.fillStyle = '#ffffff'; g.fillRect(90, 4, 90, 9);
    const t = texture(c); t.mapping = T.EquirectangularReflectionMapping;
    const gen = new T.PMREMGenerator(renderer);
    scene.environment = gen.fromEquirectangular(t).texture;
    scene.environmentIntensity = 0.55;
    gen.dispose(); t.dispose();
  })();

  // ---------- geometry helpers ----------
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), SC = new T.Vector3(), COL = new T.Color();
  const mat4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
  // many shapes, each with its own colour, poured into one mesh
  function merge(parts) {
    const pos = [], nor = [], col = [];
    for (const [geo, color, m] of parts) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (m) g.applyMatrix4(m);
      COL.set(color);
      const p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(COL.r, COL.g, COL.b); }
      g.dispose(); if (geo.index) geo.dispose();
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return out;
  }
  // rounded rectangle: down the +x side towards -z, along to -x, back to +z
  function ringPoints(hx, hz, r, seg) {
    const out = [], centres = [[hx - r, -(hz - r), 0], [-(hx - r), -(hz - r), PI / 2], [-(hx - r), hz - r, PI], [hx - r, hz - r, 3 * PI / 2]];
    for (const [cx, cz, a0] of centres) for (let i = 0; i <= seg; i++) { const a = a0 + (PI / 2) * i / seg; out.push([cx + Math.cos(a) * r, cz - Math.sin(a) * r]); }
    return out;
  }
  // a solid lofted through rings [y, halfX, halfZ, cornerRadius, dish, tilt]; UVs are the view from above
  function loft(rings, seg) {
    const pos = [], uv = [], idx = [], maxX = Math.max(...rings.map((r) => r[1])), maxZ = Math.max(...rings.map((r) => r[2]));
    let n = 0;
    for (const [y, hx, hz, r, dish, tilt] of rings) {
      const pts = ringPoints(hx, hz, Math.min(r, hx, hz), seg);
      n = pts.length;
      for (const [x, z] of pts) {
        const d = dish ? dish * (1 - Math.min(1, (x / CAR.len * 2) ** 2)) : 0;
        pos.push(x, y - d - (tilt || 0) * z, z);
        uv.push(0.5 + x / (2 * maxX), 0.5 - z / (2 * maxZ));
      }
    }
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n;
      idx.push(a, b, d, a, d, c);
    }
    const top = rings[rings.length - 1], centre = pos.length / 3, base = (rings.length - 1) * n;
    pos.push(0, top[0] - (top[4] || 0), 0); uv.push(0.5, 0.5);
    for (let i = 0; i < n; i++) idx.push(base + i, base + (i + 1) % n, centre);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const slab = (hx, hz, h, r, bev) => loft([[0, hx - bev, hz - bev, r], [bev, hx, hz, r], [h - bev, hx, hz, r], [h - bev * 0.3, hx - bev * 0.3, hz - bev * 0.3, r], [h, hx - bev, hz - bev, r]], 4);

  // ---------- the car ----------
  const L2 = CAR.len / 2, W2 = CAR.wid / 2, H = CAR.high, K = 0.16; // K: the top leans towards the viewer, as SA caps do
  const bodyGeo = loft([
    [0, L2 - 0.05, W2 - 0.05, 0.1], [0.012, L2 - 0.012, W2 - 0.012, 0.12], [0.04, L2, W2, 0.13], [0.09, L2 - 0.004, W2 - 0.004, 0.13],
    [0.2, L2 - 0.04, W2 - 0.026, 0.13, 0, K * 0.25], [H - 0.09, L2 - 0.095, W2 - 0.06, 0.13, 0, K * 0.8], [H - 0.035, L2 - 0.12, W2 - 0.075, 0.13, 0, K],
    [H - 0.008, L2 - 0.135, W2 - 0.088, 0.125, 0.004, K], [H, L2 - 0.158, W2 - 0.108, 0.11, 0.01, K], [H - 0.012, L2 - 0.19, W2 - 0.135, 0.1, 0.028, K],
    [H - 0.02, 0.27, 0.16, 0.09, 0.036, K], [H - 0.022, 0.12, 0.07, 0.05, 0.034, K],
  ], 6);
  bodyGeo.translate(0, CAR.low, 0);
  const rubber = '#1d1c1b', chrome = '#d7d9d6';
  const chassisParts = () => {
    const cyl = (r, h, s) => new T.CylinderGeometry(r, r, h, s || 10);
    const p = [
      [slab(0.55, 0.27, 0.09, 0.08, 0.02), PAL.charcoal, mat4(0, 0.085, 0)],
      [cyl(0.028, CAR.az * 2), chrome, mat4(CAR.ax, CAR.wheel, 0, PI / 2)], [cyl(0.028, CAR.az * 2), chrome, mat4(-CAR.ax, CAR.wheel, 0, PI / 2)],
      [slab(0.035, 0.23, 0.07, 0.03, 0.012), chrome, mat4(L2 + 0.012, 0.1, 0)], [slab(0.03, 0.2, 0.06, 0.02, 0.01), chrome, mat4(-L2 - 0.008, 0.11, 0)],
      [cyl(0.032, 0.14), chrome, mat4(-L2 - 0.03, 0.1, 0.14, 0, 0, PI / 2)], [cyl(0.02, 0.02), '#111111', mat4(-L2 - 0.102, 0.1, 0.14, 0, 0, PI / 2)],
    ];
    for (const z of [-0.2, 0.2]) {
      p.push([new T.SphereGeometry(0.048, 10, 8), '#fff3c4', mat4(L2 - 0.012, 0.22, z, 0, 0, 0, 0.6, 1, 1)]);
      p.push([new T.SphereGeometry(0.038, 8, 6), PAL.red, mat4(-L2 + 0.014, 0.23, z, 0, 0, 0, 0.6, 1, 1)]);
    }
    return p;
  };
  // a wheel lies on its side along z: rounded tyre with tread, a metal hub with five holes so the spin shows
  function tyreParts() {
    const r = CAR.wheel, pts = [[0.095, -0.064], [0.145, -0.076], [r - 0.02, -0.07], [r, -0.046], [r, 0.046], [r - 0.02, 0.07], [0.145, 0.076], [0.095, 0.064]].map((q) => new T.Vector2(q[0], q[1]));
    const g = new T.LatheGeometry(pts, 24);
    const parts = [[g, rubber, mat4(0, 0, 0, PI / 2)]];
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; parts.push([new T.BoxGeometry(0.02, 0.012, 0.09), '#3a3835', mat4(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a + PI / 2)]); }
    return parts;
  }
  function hubParts() {
    const parts = [[new T.CylinderGeometry(0.106, 0.106, 0.126, 18), chrome, mat4(0, 0, 0, PI / 2)]];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; parts.push([new T.CircleGeometry(0.027, 8), '#34322f', mat4(Math.cos(a) * 0.063, Math.sin(a) * 0.063, s * 0.0645, s < 0 ? PI : 0)]); }
      parts.push([new T.SphereGeometry(0.028, 8, 6), PAL.orange, mat4(0, 0, s * 0.065, 0, 0, 0, 1, 1, 0.6)]);
    }
    return parts;
  }
  const vc = (o) => new T.MeshStandardMaterial(Object.assign({ vertexColors: true }, o));
  const inst = (geo, mat, n, cast) => {
    const m = new T.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.castShadow = !!cast; m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
    scene.add(m);
    return m;
  };
  const chassis = inst(merge(chassisParts()), vc({ roughness: 0.36, metalness: 0.45 }), MAX_CARS, true);
  const tyres = inst(merge(tyreParts()), vc({ roughness: 0.82 }), MAX_CARS * 4, true);
  const hubs = inst(merge(hubParts()), vc({ roughness: 0.28, metalness: 0.7 }), MAX_CARS * 4, false);
  const ghostRest = merge(chassisParts().concat(...[-1, 1].map((sx) => [-1, 1].map((sz) => tyreParts().concat(hubParts()).map(([g, c, m]) => [g, c, mat4(sx * CAR.ax, CAR.wheel, sz * CAR.az).multiply(m)]))).flat()));

  // soft dark patch under each car: it is what makes them sit on the mat
  const soft = (() => {
    const c = paper(96, 64), g = c.getContext('2d');
    g.filter = 'blur(9px)'; g.fillStyle = '#000'; g.fillRect(17, 17, 62, 30);
    return texture(c);
  })();
  const flat = (w, h) => { const g = new T.PlaneGeometry(w, h); g.rotateX(-PI / 2); return g; };
  const blobs = inst(flat(1.85, 1.2), new T.MeshBasicMaterial({ map: soft, transparent: true, opacity: 0.55, depthWrite: false }), MAX_CARS, false);
  blobs.receiveShadow = false; blobs.renderOrder = 1;

  // ---------- particles ----------
  const puff = (() => {
    const c = paper(64, 64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.6, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return texture(c);
  })();
  const dust = inst(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: puff, transparent: true, opacity: 0.85, depthWrite: false }), DUST, false);
  const bits = inst(new T.PlaneGeometry(0.16, 0.1), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.55 }), BITS, false);
  dust.receiveShadow = bits.receiveShadow = false; dust.renderOrder = 3;
  dust.setColorAt(0, COL.set('#fff')); bits.setColorAt(0, COL.set('#fff'));
  const motes = [], confetti = [];
  function smoke(x, y, z, color, n, size, spread) {
    for (let i = 0; i < n && motes.length < DUST; i++) motes.push({ x: x + (Math.random() - 0.5) * 0.12, y, z: z + (Math.random() - 0.5) * spread, vx: -0.3 - Math.random() * 0.8, vy: 0.15 + Math.random() * 0.35, vz: (Math.random() - 0.5) * 0.6, age: 0, life: 0.35 + Math.random() * 0.35, size: size * (0.7 + Math.random() * 0.6), color });
  }
  function party(x, z, color) {
    if (calm) return;
    const inks = [color, color, color, PAL.cream, color];
    for (let i = 0; i < 70 && confetti.length < BITS; i++) confetti.push({ x, y: 0.55, z, vx: (Math.random() - 0.65) * 2.6, vy: 1.6 + Math.random() * 2.8, vz: (Math.random() - 0.5) * 2.2, rx: Math.random() * TAU, ry: Math.random() * TAU, sx: 3 + Math.random() * 9, sy: 2 + Math.random() * 7, age: 0, life: 2.4 + Math.random(), color: inks[i % 5] });
  }

  // ---------- autores.js must not judge our own set-up (shaders, textures) as a slow computer ----------
  let held = false, heldFor = 0, heldTimer = 0;
  function hold() {
    if (!window.AutoRes || !window.AutoRes.hold) return;
    held = true; heldFor = 0; window.AutoRes.hold(true);
    clearTimeout(heldTimer); heldTimer = setTimeout(release, 4000); // however little gets drawn, it is let go
  }
  function release() {
    if (!held) return;
    held = false; clearTimeout(heldTimer);
    if (window.AutoRes && window.AutoRes.hold) window.AutoRes.hold(false);
  }

  // ---------- the desk, the mat, the ruler and the things on the desk: built to fit the view ----------
  let set = null, layout = null;
  const std = (o) => new T.MeshStandardMaterial(o);

  const wood = (() => {
    const c = paper(1024, 1024), g = c.getContext('2d');
    g.fillStyle = PAL.walnut; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 520; i++) {
      const y = rnd() * 1024, a = rnd() * TAU, amp = 2 + rnd() * 9, len = 1 + Math.floor(rnd() * 3);
      g.strokeStyle = rnd() < 0.55 ? PAL.walnutDark : PAL.walnutLight;
      g.globalAlpha = 0.1 + rnd() * 0.35; g.lineWidth = 0.6 + rnd() * rnd() * 7;
      g.beginPath();
      for (let x = 0; x <= 1024; x += 32) { const yy = y + Math.sin(x / 1024 * TAU * len + a) * amp; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.stroke();
    }
    g.globalAlpha = 1;
    speckle(g, 1024, 1024, 9000, '#8a5f3f', '#160c07', 0.5, 2);
    return texture(c, true);
  })();

  function matTexture(o) {
    const ppu = Math.min(96, 2048 / o.w, 1400 / o.d), c = paper(o.w * ppu, o.d * ppu), g = c.getContext('2d');
    const X = (x) => (x - o.x0) * ppu, Z = (z) => (z - o.z0) * ppu, w = c.width, h = c.height, n = o.lanes, half = o.half, gp = o.gap;
    seed = 11;
    g.fillStyle = PAL.mat; g.fillRect(0, 0, w, h);
    speckle(g, w, h, w * h / 90, '#3f7a66', '#0d261f', 0.35, 2);
    const line = (x1, z1, x2, z2, a, wd, col) => { g.strokeStyle = col || PAL.grid; g.globalAlpha = a; g.lineWidth = wd; g.beginPath(); g.moveTo(x1, z1); g.lineTo(x2, z2); g.stroke(); };
    const thin = Math.max(1, ppu / 56), edge = 0.22 * ppu;
    for (let x = Math.ceil(o.x0 * 2) / 2; x < o.x0 + o.w; x += 0.5) line(X(x), edge, X(x), h - edge, x % 1 ? 0.09 : 0.2, thin);
    for (let z = -half - 10; z < o.z0 + o.d; z += 0.5) if (z > o.z0) line(edge, Z(z), w - edge, Z(z), 0.09, thin);
    // the angle guides every cutting mat has
    g.save(); g.beginPath(); g.rect(edge, edge, w - 2 * edge, h - 2 * edge); g.clip();
    for (const a of [30, 45, 60]) { const r = a * PI / 180; line(edge, h - edge, edge + Math.cos(r) * w, h - edge - Math.sin(r) * w, 0.11, thin); }
    g.restore();
    if (o.mine && !o.grid) { g.globalAlpha = 0.085; g.fillStyle = PAL.cream; g.fillRect(X(-o.ML + 0.1), Z(half - gp), (o.L + o.ML + 0.55) * ppu, gp * ppu); }
    // lanes: the mat's heavier lines, dashed
    g.setLineDash([0.32 * ppu, 0.18 * ppu]);
    for (let k = 1; k < n; k++) line(X(-o.ML + 0.05), Z(half - k * gp), X(o.L + 0.9), Z(half - k * gp), 0.55, thin * 1.6);
    g.setLineDash([]);
    for (const z of [-half, half]) line(X(-o.ML + 0.05), Z(z), X(o.L + 0.9), Z(z), 0.8, thin * 2);
    // faint quarter lines up the track, matching the ruler
    for (const q of [0.25, 0.5, 0.75]) { g.setLineDash([0.1 * ppu, 0.12 * ppu]); line(X(q * o.L), Z(-half), X(q * o.L), Z(half), 0.34, thin * 1.5, PAL.cream); g.setLineDash([]); }
    // printed margin: a border and centimetre numbers
    g.globalAlpha = 0.4; g.strokeStyle = PAL.grid; g.lineWidth = thin * 1.5; g.strokeRect(edge, edge, w - 2 * edge, h - 2 * edge);
    g.fillStyle = PAL.grid; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 ' + Math.round(0.17 * ppu) + 'px ' + FONT;
    for (let i = 1; i < o.w - 1; i++) { g.globalAlpha = 0.5; g.fillText(String(i), X(Math.ceil(o.x0) + i), 0.12 * ppu); }
    // old knife cuts
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, z = rnd() * h, a = (rnd() - 0.5) * 0.7 + (rnd() < 0.3 ? PI / 2 : 0), l = (0.2 + rnd() * 1.4) * ppu;
      line(x, z, x + Math.cos(a) * l, z + Math.sin(a) * l, 0.05 + rnd() * 0.13, 1, '#bfe0d0');
    }
    // start: a strip of masking tape; finish: a chequered strip
    g.globalAlpha = 0.96; g.fillStyle = PAL.cream;
    g.beginPath();
    const tx = X(0) - 0.02 * ppu, tw = 0.15 * ppu, top = Z(-half - 0.1), bot = Z(half + 0.1);
    g.moveTo(tx, top);
    for (let i = 0; i <= 6; i++) g.lineTo(tx + tw * i / 6, top + (i % 2) * 0.05 * ppu);
    for (let i = 6; i >= 0; i--) g.lineTo(tx + tw * i / 6, bot - (i % 2) * 0.05 * ppu);
    g.fill();
    const sq = 0.19 * ppu, rows = Math.round(2 * half * ppu / sq), rh = 2 * half * ppu / rows;
    for (let r = 0; r < rows; r++) for (let k = 0; k < 2; k++) { g.fillStyle = (r + k) % 2 ? PAL.charcoal : PAL.cream; g.fillRect(X(o.L) + k * sq, Z(-half) + r * rh, sq + 0.6, rh + 0.6); }
    // light falling off towards the edges
    const v = g.createRadialGradient(w * 0.38, h * 0.3, Math.min(w, h) * 0.2, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    v.addColorStop(0, 'rgba(255,226,170,0.07)'); v.addColorStop(1, 'rgba(0,0,0,0.2)');
    g.globalAlpha = 1; g.fillStyle = v; g.fillRect(0, 0, w, h);
    return texture(c);
  }

  function rulerTexture(o) {
    const ppu = Math.min(128, 2048 / o.len), c = paper(o.len * ppu, o.dep * ppu), g = c.getContext('2d');
    const X = (x) => (x - o.x0) * ppu, w = c.width, h = c.height;
    seed = 23;
    g.fillStyle = PAL.steel; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { g.strokeStyle = rnd() < 0.5 ? '#ffffff' : '#70736f'; g.globalAlpha = 0.1 + rnd() * 0.18; g.lineWidth = 1; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + rnd() * 160, y); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = PAL.charcoal;
    const steps = 80, every = o.L * ppu / steps < 5 ? 2 : 1;
    for (let i = 0; i <= steps; i += every) {
      const big = i % 20 === 0, mid = i % 10 === 0;
      const x = X(o.L * i / steps), t = h * (big ? 0.34 : mid ? 0.28 : 0.17);
      g.fillRect(x - (big ? 1.5 : 0.75), 0, big ? 3 : 1.5, t);
    }
    g.textBaseline = 'alphabetic'; g.textAlign = 'center';
    g.font = '800 ' + Math.round(h * 0.54) + 'px ' + FONT;
    for (const [q, label] of [[0, '0'], [0.25, '25'], [0.5, '50'], [0.75, '75'], [1, '100']]) {
      g.fillStyle = PAL.charcoal; g.fillText(label, X(q * o.L), h * 0.9);
      if (q > 0 && q < 1) { g.fillStyle = PAL.red; g.beginPath(); g.moveTo(X(q * o.L) - h * 0.13, 0); g.lineTo(X(q * o.L) + h * 0.13, 0); g.lineTo(X(q * o.L), h * 0.3); g.fill(); }
    }
    return texture(c);
  }

  // a flat rounded sheet with the whole texture across it
  function sheet(w, d, r) {
    const s = new T.Shape(), x = w / 2, y = d / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    const g = new T.ShapeGeometry(s, 6), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / d + 0.5);
    g.rotateX(-PI / 2);
    return g;
  }

  function note(text, color, tilt) {
    const c = paper(128, 128), g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 0, 128, 22);
    g.fillStyle = PAL.charcoal; g.font = '700 28px ' + FONT; g.textAlign = 'center';
    g.save(); g.translate(64, 70); g.rotate(tilt); text.split('|').forEach((t, i) => g.fillText(t, 0, i * 34 - 8)); g.restore();
    return texture(c);
  }

  // desk things: all in one mesh, a shade darker than the cars
  function props(o) {
    const parts = [], dim = (hex) => '#' + COL.set(hex).multiplyScalar(0.62).getHexString();
    const add = (geo, color, m) => parts.push([geo, dim(color), m]);
    const cyl = (a, b, h, s) => new T.CylinderGeometry(a, b, h, s || 20);
    const z = o.back, L = o.L;
    { // mug of cocoa
      const x = L * 0.11, mz = z - 0.35;
      const prof = [[0.001, 0.03], [0.5, 0], [0.56, 0.06], [0.58, 0.95], [0.555, 0.99], [0.52, 0.96], [0.5, 0.16], [0.001, 0.14]].map((q) => new T.Vector2(q[0], q[1]));
      add(new T.LatheGeometry(prof, 32), PAL.cream, mat4(x, 0, mz));
      add(cyl(0.585, 0.585, 0.2, 32).toNonIndexed(), PAL.orange, mat4(x, 0.45, mz, 0, 0, 0, 1, 1, 1));
      add(new T.CircleGeometry(0.515, 28), '#5a3218', mat4(x, 0.84, mz, -PI / 2));
      add(new T.TorusGeometry(0.27, 0.075, 10, 24, PI * 1.25), PAL.cream, mat4(x - 0.6, 0.5, mz, 0, 0, PI * 0.38));
    }
    { // pencil
      const x = L * 0.8, pz = z - 0.05, a = -0.12, at = (d, y) => mat4(x + Math.cos(a) * d, y || 0.11, pz - Math.sin(a) * d, 0, a, -PI / 2);
      add(cyl(0.11, 0.11, 2.7, 6), '#d9a21b', at(0)); add(cyl(0.115, 0.115, 0.22, 16), PAL.steel, at(-1.45)); add(cyl(0.11, 0.11, 0.26, 14), '#d9798a', at(-1.69));
      add(new T.ConeGeometry(0.11, 0.34, 6), '#d8b98c', at(1.52)); add(new T.ConeGeometry(0.042, 0.13, 6), PAL.charcoal, at(1.64));
    }
    add(slab(0.42, 0.24, 0.24, 0.05, 0.03), PAL.cream, mat4(L * 0.95, 0, z - 0.5, 0, 0.35)); // eraser
    add(slab(0.26, 0.25, 0.26, 0.05, 0.02), '#2f4c7a', mat4(L * 0.95 + Math.cos(0.35) * 0.18, 0, z - 0.5 - Math.sin(0.35) * 0.18, 0, 0.35));
    { // the keyboard's coiled cable
      const pts = [], x0 = L * 0.24, x1 = L * 0.56;
      for (let i = 0; i <= 26; i++) pts.push(new T.Vector3(x0 - 2.4 + i * 0.09, 0.07, z - 0.5 - Math.sin((26 - i) / 26 * 2.2) * 1.3));
      const turns = Math.max(8, Math.round((x1 - x0) * 3.2));
      for (let i = 0; i <= turns * 12; i++) { const t = i / 12, a = t * TAU; pts.push(new T.Vector3(x0 + (x1 - x0) * t / turns + Math.cos(a) * 0.13, 0.2 - Math.cos(a) * 0.13, z - 0.5 + Math.sin(a) * 0.19 + Math.sin(t / turns * PI) * 0.25)); }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.min(1100, pts.length * 2), 0.058, 6), '#46433f');
      add(slab(0.2, 0.14, 0.2, 0.05, 0.03), PAL.steel, mat4(x1 + 0.28, 0.02, z - 0.5));
    }
    // loose keycaps and a paper clip
    for (const [fx, dz, r, col] of [[0.63, -0.15, 0.5, PAL.orange], [0.655, -0.75, -0.3, PAL.cream], [0.02, -1.1, 0.8, PAL.charcoal], [0.47, -1.15, 0.2, '#2a9d8f']]) add(bodyGeo.clone(), col, mat4(L * fx, -0.05, z + dz, 0, r, 0, 0.5, 0.75, 0.72));
    {
      const pts = [[-0.3, 0.08], [0.22, 0.08], [0.3, 0], [0.22, -0.08], [-0.22, -0.08], [-0.27, -0.02], [-0.22, 0.04], [0.14, 0.04]].map(([a, b]) => new T.Vector3(a, 0.02, b));
      add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.016, 5), PAL.steel, mat4(L * 0.71, 0, z + 0.05, 0, 0.5));
    }
    // flags on cocktail sticks at both ends
    for (const [x, chq] of [[-0.55, false], [L + 0.62, true]]) {
      const fz = -o.half - 0.22;
      add(cyl(0.025, 0.03, 1.25, 8), '#d8b98c', mat4(x, 0.62, fz));
      for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) parts.push([new T.BoxGeometry(0.15, 0.13, 0.02), chq ? ((i + k) % 2 ? PAL.charcoal : PAL.cream) : PAL.orange, mat4(x + 0.09 + i * 0.15, 1.19 - k * 0.13, fz + Math.sin(i * 1.5) * 0.035)]);
    }
    return merge(parts);
  }

  function buildSet(o) {
    hold();
    dropSet();
    const g = new T.Group(), owned = [];
    const mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.receiveShadow = true; g.add(m); owned.push(geo, mat); if (mat.map && mat.map !== wood && mat.map !== soft) owned.push(mat.map); return m; };
    const mid = o.L / 2, far = Math.max(60, o.L * 2.4), deep = 70;
    const desk = wood.clone(); desk.repeat.set(far / 14, deep / 14); desk.needsUpdate = true; owned.push(desk);
    mesh(flat(far, deep), std({ map: desk, roughness: 0.46 }), mid, -0.07, 0);
    // the mat, and the thin shadow along its edge
    mesh(flat(o.w * 1.09, o.d * 1.13), new T.MeshBasicMaterial({ map: soft, transparent: true, opacity: 0.75, depthWrite: false }), o.x0 + o.w / 2 + 0.1, -0.06, o.z0 + o.d / 2 + 0.08);
    mesh(sheet(o.w, o.d, 0.35), std({ map: matTexture(o), roughness: 0.88, envMapIntensity: 0.5 }), o.x0 + o.w / 2, 0, o.z0 + o.d / 2);
    // the steel ruler
    const r = { x0: -o.ML + 0.3, len: o.L + o.ML + 0.55, dep: o.rz - 0.14, L: o.L };
    const zr = o.half + o.lip + 0.11 + r.dep / 2, rt = rulerTexture(r);
    mesh(slab(r.len / 2, r.dep / 2, 0.07, 0.05, 0.016), std({ color: '#b9bbb8', metalness: 0.85, roughness: 0.34 }), r.x0 + r.len / 2, 0, zr).castShadow = true;
    mesh(flat(r.len - 0.05, r.dep - 0.04), std({ map: rt, metalness: 0.42, roughness: 0.4 }), r.x0 + r.len / 2, 0.0715, zr);
    const pm = mesh(props(o), vc({ roughness: 0.55, metalness: 0.08, envMapIntensity: 0.6 }), 0, 0, 0); pm.castShadow = true;
    // sticky notes, lying flat
    const n1 = mesh(flat(0.95, 0.95), std({ color: '#b0a890', map: note('type|fast!', '#f4d35e', -0.06), roughness: 0.9 }), o.L * 0.68, 0.012, o.back - 0.45); n1.rotation.y = 0.12;
    const n2 = mesh(flat(0.95, 0.95), std({ color: '#b0a890', map: note('home|row', '#f2a27c', 0.05), roughness: 0.9 }), o.L * 0.39, 0.008, o.back - 1.55); n2.rotation.y = -0.2;
    scene.add(g);
    set = { group: g, owned };
  }
  function dropSet() {
    if (!set) return;
    scene.remove(set.group);
    for (const x of set.owned) x.dispose();
    set = null;
  }

  // ---------- cars ----------
  const cars = new Map();
  let order = [], demo = true;
  function carTexture(car) {
    const c = car.canvas || (car.canvas = paper(256, 156)), g = c.getContext('2d'), w = c.width, h = c.height;
    const base = car.gone ? PAL.gone : car.color;
    const n = parseInt(base.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
    const ink = lum > 0.55 ? PAL.charcoal : '#fbf6ea';
    seed = 5;
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 2200, '#ffffff', '#000000', 0.07, 2); // the grain of the plastic
    // the skirt a shade darker, the dished top a shade lighter with a bright worn edge: it reads as a keycap from above
    const tw = w * 0.755, th = h * 0.73, tx = (w - tw) / 2, ty = (h - th) / 2;
    const face = () => { g.beginPath(); g.moveTo(tx + 26, ty); g.arcTo(tx + tw, ty, tx + tw, ty + th, 26); g.arcTo(tx + tw, ty + th, tx, ty + th, 26); g.arcTo(tx, ty + th, tx, ty, 26); g.arcTo(tx, ty, tx + tw, ty, 26); g.closePath(); };
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, 0, w, h);
    face(); g.fillStyle = base; g.fill();
    const dish = g.createLinearGradient(tx, 0, tx + tw, 0);
    dish.addColorStop(0, 'rgba(255,255,255,.2)'); dish.addColorStop(0.5, 'rgba(0,0,0,.05)'); dish.addColorStop(1, 'rgba(255,255,255,.14)');
    g.fillStyle = dish; g.fill();
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.42)'; face(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = ink;
    const size = 132;
    g.font = '800 ' + size + 'px ' + FONT;
    const m = g.measureText(car.initial), asc = m.actualBoundingBoxAscent || size * 0.72;
    g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = ink;
    g.strokeText(car.initial, w / 2, h / 2 + asc / 2 - 1, w * 0.55);
    g.fillText(car.initial, w / 2, h / 2 + asc / 2 - 1, w * 0.55);
    if (!car.tex) car.tex = texture(c); else car.tex.needsUpdate = true;
    return car.tex;
  }
  function makeCar(d) {
    const car = { id: d.id, p: 0, target: 0, vel: 0, wantVel: 0, seen: 0, speed: 0, bob: 0, bobV: 0, lean: 0, wob: 9, turn: 0, gone: false, done: false, roll: 0, coast: 0 };
    car.mat = d.ghost ? new T.MeshStandardMaterial({ roughness: 0.3, transparent: true, opacity: 0.34, depthWrite: false })
      : new T.MeshPhysicalMaterial({ roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.35 });
    car.body = new T.Mesh(bodyGeo, car.mat);
    car.body.castShadow = !d.ghost; car.body.receiveShadow = true;
    car.group = new T.Group(); car.group.add(car.body);
    if (d.ghost) {
      car.restMat = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false });
      car.group.add(new T.Mesh(ghostRest, car.restMat));
      car.group.renderOrder = 2;
    }
    scene.add(car.group);
    return car;
  }
  function dressCar(car, d) {
    const color = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : COLORS[0];
    const initial = (Array.from(String(d.initial || d.name || '?').trim())[0] || '?').toUpperCase();
    const same = car.color === color && car.initial === initial && car.bot === !!d.bot && car.me === !!d.me && car.tex;
    Object.assign(car, { color, initial, me: !!d.me, ghost: !!d.ghost, bot: !!d.bot, name: d.name });
    if (same) return;
    car.mat.map = carTexture(car);
    // yours is the brightest on the track
    light(car);
    car.mat.needsUpdate = true;
  }
  function light(car) {
    if (car.ghost) return;
    car.mat.color.setScalar(car.me ? 1 : 0.9);
    car.mat.emissive.set(car.me ? car.color : '#000000'); car.mat.emissiveIntensity = car.gone || !car.me ? 0 : 0.09;
  }
  function revive(car) { if (car.gone) { car.gone = false; car.seen = 0; car.mat.map = carTexture(car); light(car); } }
  function dropCar(car) { scene.remove(car.group); car.mat.dispose(); if (car.restMat) car.restMat.dispose(); if (car.tex) car.tex.dispose(); }

  let want = [];
  function sync() {
    let list = want.filter((d) => d && d.id != null);
    demo = !list.length;
    // nobody yet (the menu): a few cars waiting on the track
    if (demo) list = [['K', 1, 0.16], ['E', 2, 0.47], ['Y', 3, 0.3], ['S', 0, 0.66]].map(([i, c, p]) => ({ id: 'demo' + i, initial: i, color: COLORS[c], demo: p }));
    const real = list.filter((d) => !d.ghost).sort((a, b) => !!b.me - !!a.me).slice(0, 8), ghost = list.find((d) => d.ghost);
    const keep = new Set();
    order = [];
    for (const d of ghost ? real.concat(ghost) : real) {
      const id = String(d.id);
      let car = cars.get(id);
      if (car && car.ghost !== !!d.ghost) { dropCar(car); car = null; }
      if (!car) { car = makeCar(Object.assign({}, d, { id })); cars.set(id, car); }
      dressCar(car, d);
      car.lane = d.ghost ? 0 : real.indexOf(d);
      if (d.demo != null) car.p = car.target = d.demo;
      keep.add(id); order.push(car);
    }
    for (const [id, car] of cars) if (!keep.has(id)) { dropCar(car); cars.delete(id); }
    const mine = real.some((d) => d.me);
    if (!layout || layout.n !== real.length || layout.mine !== mine) fit();
    dirty = true;
  }

  // ---------- the view: the whole track, from start to finish, in any shape of space ----------
  let cssW = 0, cssH = 0, dirty = true, shake = 0, zoom = 0;
  const eye = new T.Vector3(), aim = new T.Vector3();
  let dist = 40, tanHalf = 0.1;
  function fit() {
    const n = order.filter((c) => !c.ghost).length, mine = order.some((c) => c.me);
    const w = cssW || 1200, h = cssH || 360, aspect = w / h, short = h < 260;
    const tight = short ? (h < 200 ? 2 : 1) : 0;
    const grid = phase === 'lobby' && short;                     // a low strip in the lobby: a two-row starting grid, so the cars stay big
    const tall = !short && aspect >= 0.6 && aspect < 1.5;        // a phone held upright: a short track, big cars, the mat filling the height
    const lanes = grid ? 2 : Math.max(3, n);
    const big = tall ? 1.36 : grid ? 1.25 : BIG;
    let el = (short ? (h < 200 ? 66 : 62) : aspect < 1.4 ? 64 : 54) * PI / 180;
    let rz = short ? 0.72 : 0.95, bz = short ? (h < 200 ? 0.22 : 0.45) : 1.5;
    let ML = CAR.len * big + 0.2, MR = 1.05, gap = 1, spare = 0, L;
    if (tall) {
      el = 68 * PI / 180; rz = 1.35; bz = 0.3; ML = CAR.len * big + 0.25; MR = 0.95; L = 6.6;
      const deep = (ML + L + MR) / (aspect * Math.sin(el));      // how much depth fits above each other
      gap = clamp((deep * 0.96 - rz - bz) / lanes, 0.86, 2.2);
      spare = Math.max(0, deep - lanes * gap - rz - bz);
    } else {
      if (grid) { gap = 1.2; ML = Math.ceil(Math.max(1, n) / 2) * slot(big) + 0.5; }
      L = (lanes * gap + rz + bz) * Math.sin(el) * aspect * 0.985 - ML - MR;
      const LMIN = grid ? 3.5 : 8.6;
      if (L < LMIN) { L = LMIN; if (!grid) gap = clamp(((L + ML + MR) / (aspect * Math.sin(el)) - rz - bz) / lanes, 1, 1.9); }
      L = Math.min(L, 60);
    }
    // where lanes are closer than a car is wide, the ruler moves forward out of the nearest car's way
    const half = lanes * gap / 2, lip = tall ? Math.max(0, 0.5 * big - gap / 2) : 0;
    const back = -half - bz - spare / 2, front = half + lip + rz + spare / 2;
    const o = { n, lanes, mine, grid, tall, big, L, gap, half, lip, rz, ML, MR, back: -half - (short ? 0.9 : 0.85), short: tight };
    o.x0 = -ML - 0.22; o.w = L + ML + MR + 0.44;
    o.z0 = tall ? back - 1.2 : -half - (short ? 0.55 : 0.8);
    o.d = (tall ? front + 1.2 : front + 0.14) - o.z0;
    const changed = !layout || ['n', 'lanes', 'mine', 'grid', 'tall', 'big', 'short'].some((k) => layout[k] !== o[k]) || Math.abs(layout.L - L) > 0.25 || Math.abs(layout.gap - gap) > 0.04 || Math.abs(layout.d - o.d) > 0.3;
    if (changed) { layout = o; buildSet(o); }
    // put the camera just far enough back that the corners of the race are all in view
    tanHalf = Math.min(Math.tan(9 * PI / 180), Math.tan(17 * PI / 180) / aspect);
    camera.fov = 2 * Math.atan(tanHalf) * 180 / PI; camera.aspect = aspect;
    const dir = new T.Vector3(0, Math.sin(el), Math.cos(el));
    const pts = [];
    for (const x of [-layout.ML, layout.L + MR]) pts.push(new T.Vector3(x, 0, front), new T.Vector3(x, 0, back), (tall || grid ? new T.Vector3(x, 0.66 * big, -layout.half + layout.gap / 2 - 0.42 * big) : new T.Vector3(x, 0.55 * big, -layout.half + 0.5)), new T.Vector3(x, 0.5 * big, layout.half - 0.5));
    aim.set((layout.L + MR - layout.ML) / 2, 0, (back + front) / 2);
    let lo = 2, hi = 1500, box;
    const measure = (d) => {
      camera.position.copy(aim).addScaledVector(dir, d); camera.lookAt(aim);
      camera.near = Math.max(0.5, d - 60); camera.far = d + 120;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      const b = { x: 0, y0: 1e9, y1: -1e9 };
      for (const p of pts) { V.copy(p).project(camera); b.x = Math.max(b.x, Math.abs(V.x)); b.y0 = Math.min(b.y0, V.y); b.y1 = Math.max(b.y1, V.y); }
      return b;
    };
    for (let pass = 0; pass < 4; pass++) {
      lo = 2; hi = 1500;
      for (let i = 0; i < 28; i++) { const d = (lo + hi) / 2; box = measure(d); if (box.x > 0.992 || box.y1 - box.y0 > 1.97) lo = d; else hi = d; }
      box = measure(hi);
      aim.z -= (box.y0 + box.y1) / 2 * hi * tanHalf / Math.sin(el);
    }
    dist = hi; eye.copy(dir);
    measure(dist);
    lightUp();
    dirty = true;
  }
  function lightUp() {
    const o = layout, cx = (o.L - o.ML) / 2 + 0.7;
    const dir = new T.Vector3(-0.55, 0.72, -0.16).normalize();
    sun.target.position.set(cx, 0, 0); sun.position.copy(sun.target.position).addScaledVector(dir, 50);
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    const view = new T.Matrix4().lookAt(sun.position, sun.target.position, new T.Vector3(0, 1, 0)).setPosition(sun.position).invert();
    const b = new T.Box3();
    for (const x of [o.x0, o.x0 + o.w]) for (const y of [0, 1.3]) for (const z of [Math.min(o.z0, o.back - 1.5), o.z0 + o.d]) b.expandByPoint(V.set(x, y, z).applyMatrix4(view));
    const c = sun.shadow.camera;
    c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = Math.max(1, -b.max.z - 3); c.far = -b.min.z + 3;
    c.updateProjectionMatrix();
    const long = o.L > 16 ? 2048 : 1536;
    if (sun.shadow.mapSize.x !== long) { sun.shadow.mapSize.set(long, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    cssW = w; cssH = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    fit();
  }

  // ---------- each frame ----------
  // on the lobby's grid the cars pair up behind the line: lane 0 and 1 in front, then 2 and 3, and so on
  const slot = (big) => CAR.len * big + 0.22;
  const carX = (car) => -CAR.len * layout.big / 2 - 0.02 + car.p * layout.L + car.coast - (layout.grid ? (car.lane >> 1) * slot(layout.big) + (car.lane & 1) * 0.22 : 0);
  const laneZ = (car) => ((layout.lanes - 1) / 2 - (layout.grid ? car.lane & 1 : car.lane)) * layout.gap;
  let now = 0, phase = 'menu', drawnW = 0, drawnH = 0;

  function step(dt) {
    let moving = false;
    now += dt;
    for (const car of order) {
      const before = carX(car);
      const gap = car.target - car.p;
      if (gap > 0) { // glide at the speed the updates are coming in at, never past the last one known
        car.vel += (Math.max(car.wantVel, gap * 3) - car.vel) * Math.min(1, dt * 9);
        car.p = Math.min(car.target, car.p + car.vel * dt);
        moving = true;
      } else car.vel *= Math.max(0, 1 - dt * 8);
      if (car.done && car.p >= car.target - 1e-4 && car.coast < 0.5) { car.coast = Math.min(0.5, car.coast + (0.52 - car.coast) * dt * 5); if (car.coast < 0.49) moving = true; else car.coast = 0.5; }
      const moved = carX(car) - before;
      car.turn -= moved / (CAR.wheel * layout.big);
      const pace = clamp(moved / Math.max(dt, 0.001) / 3, 0, 1);
      const lean = car.gone ? 0 : clamp(car.speed * pace, 0, 1) * 0.07; // squat back on a burst
      car.lean += (lean - car.lean) * Math.min(1, dt * 7);
      car.bobV += (-car.bob * 260 - car.bobV * 13) * dt; car.bob += car.bobV * dt;
      if (Math.abs(car.bob) > 0.001 || Math.abs(car.bobV) > 0.02) moving = true; else car.bob = car.bobV = 0;
      if (Math.abs(lean - car.lean) > 0.001) moving = true;
      if (car.wob < 0.55) { car.wob += dt; moving = true; }
      if (moved > 0.01 && car.speed > 0.45 && !car.ghost && Math.random() < dt * 14) smoke(carX(car) - CAR.len / 2, 0.08, laneZ(car), '#d9ccae', 1, 0.24, 0.6);
    }
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.age += dt; if (m.age >= m.life) { motes.splice(i, 1); dirty = true; continue; }
      m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; m.vx *= 1 - dt * 2.5; moving = true;
    }
    for (let i = confetti.length - 1; i >= 0; i--) {
      const b = confetti[i];
      b.age += dt; if (b.age >= b.life) { confetti.splice(i, 1); dirty = true; continue; }
      if (b.y > 0.03) {
        b.vy -= 6.5 * dt; b.vx *= 1 - dt * 1.4; b.vz *= 1 - dt * 1.4; if (b.vy < -1.1) b.vy = -1.1;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.sx * dt; b.ry += b.sy * dt;
      } else { b.y = 0.03; b.rx = PI / 2; }
      moving = true;
    }
    if (shake > 0) { shake = Math.max(0, shake - dt); moving = true; }
    if (zoom > 0.0005) { zoom *= Math.max(0, 1 - dt * 1.6); moving = true; } else if (zoom) { zoom = 0; dirty = true; }
    return moving;
  }

  const ZAXIS = new T.Vector3(0, 0, 1), W = new T.Matrix4(), OFF = new T.Matrix4();
  function place() {
    let k = 0, w = 0;
    for (const car of order) {
      const wob = car.wob < 0.55 ? Math.sin(car.wob * 34) * (1 - car.wob / 0.55) : 0;
      const x = carX(car), z = laneZ(car);
      car.group.position.set(x, 0, z);
      car.group.scale.setScalar(layout.big);
      car.group.rotation.y = wob * 0.13;
      car.body.position.y = Math.max(-0.035, car.bob);
      car.body.rotation.z = car.lean;
      car.group.updateMatrixWorld();
      if (car.ghost) continue;
      M.copy(car.group.matrixWorld);
      chassis.setMatrixAt(k, W.multiplyMatrices(M, OFF.makeTranslation(0, Math.max(-0.01, car.bob * 0.35), 0)));
      blobs.setMatrixAt(k, W.multiplyMatrices(M, OFF.makeTranslation(0, 0.006, 0)));
      k++;
      Q.setFromAxisAngle(ZAXIS, car.turn);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        W.compose(V.set(sx * CAR.ax, CAR.wheel, sz * CAR.az), Q, SC.set(1, 1, 1)).premultiply(M);
        tyres.setMatrixAt(w, W); hubs.setMatrixAt(w, W); w++;
      }
    }
    chassis.count = blobs.count = k; tyres.count = hubs.count = w;
    chassis.instanceMatrix.needsUpdate = blobs.instanceMatrix.needsUpdate = tyres.instanceMatrix.needsUpdate = hubs.instanceMatrix.needsUpdate = true;
    motes.forEach((m, i) => {
      const f = m.age / m.life, s = m.size * (0.5 + f * 1.1) * (1 - f * f);
      dust.setMatrixAt(i, W.compose(V.set(m.x, m.y, m.z), camera.quaternion, SC.set(s, s, s)));
      dust.setColorAt(i, COL.set(m.color));
    });
    confetti.forEach((b, i) => {
      const s = Math.min(1, (b.life - b.age) * 2);
      bits.setMatrixAt(i, W.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.rx, b.ry, 0)), SC.set(s, s, s)));
      bits.setColorAt(i, COL.set(b.color));
    });
    for (const [m, n] of [[dust, motes.length], [bits, confetti.length]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  function frame(dt) {
    dt = +dt || 0; if (dt > 5) dt /= 1000;
    dt = clamp(dt, 0, 0.25);
    if (!cssW) { size(); if (!cssW) return; }
    let moving = false, left = dt; // (a slow computer draws less often: the same time in smaller steps)
    do { moving = step(Math.min(left, 0.05)) || moving; left -= 0.05; } while (left > 0.001);
    // autores.js changes the size of the drawing buffer between our frames, which empties it
    if (canvas.width !== drawnW || canvas.height !== drawnH) dirty = true;
    if (!moving && !dirty) return;
    dirty = false;
    camera.position.copy(aim).addScaledVector(eye, dist * (1 + zoom));
    if (shake > 0) { camera.position.x += Math.sin(now * 90) * shake * 0.25; camera.position.y += Math.cos(now * 77) * shake * 0.18; }
    camera.lookAt(aim); camera.updateMatrixWorld();
    place();
    renderer.render(scene, camera);
    drawnW = canvas.width; drawnH = canvas.height;
    if (held && (heldFor += dt) >= 1.5) release();
  }

  // ---------- what the game tells it ----------
  const find = (id) => cars.get(String(id));
  function reset() {
    for (const car of order) {
      Object.assign(car, { p: 0, target: 0, vel: 0, wantVel: 0, speed: 0, bob: 0, bobV: 0, lean: 0, wob: 9, done: false, coast: 0, seen: 0 });
      revive(car);
    }
    motes.length = confetti.length = 0;
  }

  if (window.ResizeObserver) new ResizeObserver(() => { if (canvas.clientWidth && canvas.clientHeight && (canvas.clientWidth !== cssW || canvas.clientHeight !== cssH)) { size(); frame(0); } }).observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { layout = null; fit(); });
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 100px Rubik'), document.fonts.load('700 30px Rubik')]).then((r) => {
    if (!r.some((x) => x.length)) return;
    for (const car of order) carTexture(car);
    layout = null; fit();
  }).catch(() => {});

  cssW = canvas.clientWidth; cssH = canvas.clientHeight;
  if (cssW && cssH) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(cssW, cssH, false); }
  sync();
  if (!layout) fit();

  return {
    colors: COLORS.slice(),
    renderer, // for measuring only: renderer.info
    layout: () => layout, // and how the view was laid out
    setRacers(list) { want = Array.isArray(list) ? list.slice() : []; sync(); },
    progress(id, p, speed) {
      const car = find(id);
      if (!car || car.gone) return;
      p = clamp(+p || 0, 0, 1);
      car.speed = clamp(+speed || 0, 0, 1);
      if (p < car.target - 1e-6) { car.p = car.target = p; car.vel = car.wantVel = 0; car.coast = 0; car.done = false; dirty = true; }
      else if (p > car.target) {
        const gap = car.seen ? clamp(now - car.seen, 0.05, 0.5) : 0.25;
        car.seen = now; car.target = p;
        car.wantVel = (p - car.p) / Math.max(gap, 0.12);
      }
    },
    event(id, what, pl) {
      const car = find(id);
      if (!car) return;
      const x = carX(car), z = laneZ(car);
      if (what === 'word') { car.bobV += 0.75; smoke(x - CAR.len / 2, 0.08, z, '#e6d9bc', car.ghost ? 0 : 2, 0.24, 0.6); }
      else if (what === 'err') {
        car.wob = 0;
        smoke(x - CAR.ax * layout.big, 0.1, z + 0.45, '#ffffff', 7, 0.6, 0.2); smoke(x - CAR.ax * layout.big, 0.1, z - 0.45, '#eeeae0', 4, 0.5, 0.2); // tyre squeal
        if (car.me && !calm) shake = 0.16;
      } else if (what === 'finish') {
        car.done = true; car.place = pl;
        if (!car.gone && car.target < 1) { car.target = 1; car.wantVel = (1 - car.p) / 0.25; }
        car.bobV += 1.1;
        if (!car.ghost) party(-CAR.len / 2 + layout.L + 0.4, z, car.color);
      } else if (what === 'back') revive(car);
      else if (what === 'gone') { car.gone = true; car.target = car.p; car.mat.map = carTexture(car); car.mat.emissiveIntensity = 0; }
      dirty = true;
    },
    phase(name) {
      if (name === phase) return;
      phase = name;
      if (name === 'count' || name === 'lobby') reset();
      if (name === 'lobby' || (layout && layout.grid)) fit();
      if (name === 'count' && !calm) zoom = 0.035;
      dirty = true;
    },
    count(n) {
      for (const car of order) {
        car.bobV += n > 0 ? 0.45 : 1;
        if (!car.ghost) smoke(carX(car) - CAR.len / 2 - 0.05, 0.1, laneZ(car) + 0.14, '#cfcac0', n > 0 ? 2 : 6, n > 0 ? 0.22 : 0.36, 0.2);
      }
      dirty = true;
    },
    size,
    frame,
    label(id) {
      const car = find(id);
      if (!car || !layout || !cssW) return { x: 0, y: 0, vis: false };
      V.set(carX(car), (CAR.low + CAR.high + 0.04) * layout.big, laneZ(car) - 0.22).project(camera);
      const x = (V.x + 1) / 2 * cssW, y = (1 - V.y) / 2 * cssH;
      return { x, y, vis: x >= 0 && x <= cssW && y >= 0 && y <= cssH };
    },
  };
}

window.KUScene = { create, colors: COLORS.slice() };
})();
