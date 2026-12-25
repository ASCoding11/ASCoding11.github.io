/*
 * Blockstorm: what the fighters, their guns, the flags and the storm core look like. Load after three.js and
 * ../modelkit.js (its shapes and paint are used throughout); index.html and locker.js both use it.
 *
 *   const F = BSFighters({ THREE, MK, hi, glow, arena })
 *        hi: finer edges (off on phones)    glow: the round glow picture    arena(material): adds the arena's light
 *        (skyline.js) to a material, so a fighter takes on the neon it stands next to
 *   F.fighter(look, wear)      a jointed block figure: { root, legs, arms, head, torso, gunHolder, hold(type), bend(l, r), redo(look, wear), free() }
 *        F.fighter(look, wear, false, true): everything but the shapes and the clothes, which come a part at a time from step(), or all at once from build() (a match
 *        starts with ten of them, so index.html makes a part or two a frame); until then it stands there unseen
 *   F.gun(def, rarity, { skin, show })   a gun: a group with userData.muzzle (and userData.spinner on a minigun)
 *   F.hands(look, type, wear)  the player's own two arms, as they hold a gun of this type on screen
 *   F.flag(colour), F.core()   the capture-the-flag flag and the storm core
 *   F.face(look, size, patch)  a fighter's face as a picture
 *
 * They are block people on purpose (that is the game): the same proportions as ever, two 0.3 m legs, a 0.64 m body, a 0.62 m
 * head, made like vinyl toys, with rounded edges, real clothes and proper hands. Looks only: hits come from a fighter's
 * position, never from this. The front of a figure and the muzzle of a gun point down -z. Every gun keeps the length and the
 * muzzle point it always had. A figure is six meshes (body, head, two arms, two legs) and a gun one or two.
 */
window.BSFighters = function (X) {
  'use strict';
  const { THREE, MK } = X, V3 = THREE.Vector3, PI = Math.PI;
  let hi = X.hi;   // shapes made now: fine, or plain for phones and for anyone some way off (plain() below)
  const plain = (fn) => { const was = hi; hi = false; const g = fn(); hi = was; return g; };
  const clamp = MK.clamp, lerp = MK.lerp, smooth = MK.smooth, mix = MK.mix;

  // ---------- small tools ----------
  const paint = (g, col, o) => MK.paint(g, col, o);
  // a rounded box: size, place, colour, finish, edge radius, turn
  function B(w, h, d, x, y, z, col, o, r, rx, ry, rz) { const m = Math.min(w, h, d); r = r == null ? Math.min(0.045, m * 0.28) : r; return paint(MK.at(hi && m > 0.15 ? MK.box(w, h, d, r, 2) : MK.cube(w, h, d, hi || m > 0.05 ? r * 0.8 : 0), x, y, z, rx, ry, rz), col, o); }
  const _a = new V3(), _b = new V3(), _u = new V3(), _w = new V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
  // a rounded box from one point to another, w across and d deep, `over` longer at each end
  function bar(a, b, w, d, col, o, r, over) {
    _a.set(...a); _b.set(...b); const len = _a.distanceTo(_b) + (over || 0) * 2; _u.copy(_b).sub(_a).normalize(); _q.setFromUnitVectors(_w.set(0, 1, 0), _u);
    r = r == null ? 0.05 : r; const g = hi && Math.min(w, len, d) > 0.15 ? MK.box(w, len, d, r, 2) : MK.cube(w, len, d, Math.min(r, len / 2) * 0.8); _m.compose(_a.add(_b).multiplyScalar(0.5), _q, _w.set(1, 1, 1)); g.applyMatrix4(_m); return paint(g, col, o);
  }
  // darker where fn says so
  function dim(g, fn) { const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array; for (let i = 0; i < P.length; i += 3) { const k = fn(P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2]); C[i] *= k; C[i + 1] *= k; C[i + 2] *= k; } return g; }
  const dark = (c, k) => mix(c, '#05060c', k), light = (c, k) => mix(c, '#ffffff', k);
  const CLOTH = { r: 0.82 }, RUBBER = { r: 0.7 }, SKIN = { r: 0.58 }, STEEL = { r: 0.34, m: 0.75 }, PLAST = { r: 0.42, m: 0.05 };
  // a picture laid on part of a surface: a grid of points from fn(u, v) -> [x, y, z, nx, ny, nz]; uv: the part of the picture
  function decal(nu, nv, fn, U) {
    const pos = [], nor = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = fn(u, v); pos.push(p[0], p[1], p[2]); nor.push(p[3], p[4], p[5]); uv.push(lerp(U[0], U[2], u), lerp(U[1], U[3], v)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  // a point on the front (-z) or back (+z) of a rounded box, seen square on
  function onBox(w, h, d, r, cx, cy, cz, x, y, sg, off) {
    const dx = Math.max(0, Math.abs(x) - (w / 2 - r)) * Math.sign(x), dy = Math.max(0, Math.abs(y) - (h / 2 - r)) * Math.sign(y), q = Math.sqrt(Math.max(1e-6, r * r - dx * dx - dy * dy)), z = d / 2 - r + q;
    const l = Math.hypot(dx, dy, q) || 1, nx = dx / l, ny = dy / l, nz = q / l; return [cx + x + nx * off, cy + y + ny * off, cz + sg * (z + nz * off), nx, ny, sg * nz];
  }

  // =====================================================================
  //  Materials
  // =====================================================================
  const glowPic = X.glow, arena = X.arena || ((m) => m);
  // game: lit by the arena. show: for the shop's and the Locker's little pictures, and the guns in the player's own hands
  const make = (o, lit) => { const m = MK.mat(Object.assign({ low: !hi && !o.keep }, o)); return lit ? arena(m) : m; };
  const gunGame = make({ env: 0.9, rim: 0.25, rimColor: '#9fb4ff' }, true), gunShow = make({ env: 1.1, keep: true }, false);

  // =====================================================================
  //  Faces, and the prints on the clothes: one picture for each fighter
  // =====================================================================
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const css = (c) => { const k = MK.rgb(c), f = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); return `rgb(${f(k[0])},${f(k[1])},${f(k[2])})`; };
  // a number from someone's own colours, for the details picked at random (hair, badge, shirt number). own: their look under an outfit
  const lookBits = (l) => { const L = l.own || l; let h = 2166136261; const s = L.skin + L.hair + L.shirt + L.shirt2 + L.pants + L.eyes; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function drawFace(g, S, L, patch) {   // the front of the head, 1 = 0.52 m across: eyes at a third, mouth low
    const k = S / 256, bit = lookBits(L), mouth = bit % 5, brow = (bit >>> 4) % 4, lash = (bit >>> 7) % 3 === 0, skinD = css(dark(L.skin, 0.28)), hair = css(dark(L.hair, 0.15));
    g.save(); g.scale(k, k); g.fillStyle = L.skin; g.fillRect(0, 0, 256, 256);
    let q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(0,0,0,.16)'); q.addColorStop(0.3, 'rgba(0,0,0,0)'); q.addColorStop(0.75, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
    for (const x of [40, 216]) { q = g.createRadialGradient(x, 162, 2, x, 162, 34); q.addColorStop(0, 'rgba(235,70,80,.3)'); q.addColorStop(1, 'rgba(235,70,80,0)'); g.fillStyle = q; g.fillRect(x - 36, 126, 72, 72); }
    for (const s of [-1, 1]) {
      const x = 128 + s * 58, y = 118;
      q = g.createRadialGradient(x, y, 14, x, y, 44); q.addColorStop(0, 'rgba(30,10,20,.28)'); q.addColorStop(1, 'rgba(30,10,20,0)'); g.fillStyle = q; g.fillRect(x - 46, y - 46, 92, 92);
      rr(g, x - 27, y - 29, 54, 58, 19); g.fillStyle = '#fbfcff'; g.fill(); g.save(); g.clip();
      g.fillStyle = 'rgba(40,50,90,.22)'; g.fillRect(x - 30, y - 30, 60, 13);
      const ix = x - s * 5; g.fillStyle = css(dark(L.eyes, 0.35)); g.beginPath(); g.arc(ix, y + 3, 19, 0, 7); g.fill(); g.fillStyle = L.eyes; g.beginPath(); g.arc(ix, y + 5, 15, 0, 7); g.fill();
      g.fillStyle = css(light(L.eyes, 0.35)); g.beginPath(); g.arc(ix, y + 11, 8, 0, 7); g.fill(); g.fillStyle = '#07080d'; g.beginPath(); g.arc(ix, y + 3, 9.5, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - 6, y - 5, 5.5, 0, 7); g.fill(); g.beginPath(); g.arc(ix + 6, y + 9, 2.6, 0, 7); g.fill(); g.restore();
      g.strokeStyle = 'rgba(20,12,20,.85)'; g.lineWidth = lash ? 8 : 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 26, y - 17); g.quadraticCurveTo(x, y - 37, x + 26, y - 17); g.stroke();
      if (lash) { g.lineWidth = 5; g.beginPath(); g.moveTo(x + s * 25, y - 18); g.lineTo(x + s * 36, y - 27); g.stroke(); }
      g.strokeStyle = hair; g.lineWidth = 11; g.beginPath(); const t = [0, 7, -6, 3][brow] * s; g.moveTo(x - 24, y - 46 - t * -s * 0 + (s > 0 ? -t : t) * 0.9); g.quadraticCurveTo(x, y - 56, x + 24, y - 46 + (s > 0 ? t : -t) * 0.9); g.stroke();
    }
    g.fillStyle = skinD; g.globalAlpha = 0.5; rr(g, 114, 152, 28, 7, 3); g.fill(); g.globalAlpha = 1;   // under the nose
    g.strokeStyle = '#4a1a22'; g.lineWidth = 7; g.lineCap = 'round'; g.fillStyle = '#5a1822';
    if (mouth === 0) { g.beginPath(); g.moveTo(98, 194); g.quadraticCurveTo(128, 212, 158, 194); g.stroke(); }
    else if (mouth === 1) { g.beginPath(); g.moveTo(94, 188); g.lineTo(162, 188); g.quadraticCurveTo(158, 220, 128, 220); g.quadraticCurveTo(98, 220, 94, 188); g.fill(); g.fillStyle = '#fff'; rr(g, 102, 189, 52, 9, 4); g.fill(); g.fillStyle = '#e8606e'; g.beginPath(); g.ellipse(128, 215, 17, 7, 0, 0, 7); g.fill(); }
    else if (mouth === 2) { g.beginPath(); g.moveTo(104, 198); g.lineTo(150, 194); g.quadraticCurveTo(160, 192, 163, 184); g.stroke(); }
    else if (mouth === 3) { g.beginPath(); g.moveTo(106, 198); g.lineTo(150, 198); g.stroke(); }
    else { rr(g, 98, 186, 60, 20, 8); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5; g.stroke(); g.lineWidth = 2.5; for (const x of [113, 128, 143]) { g.beginPath(); g.moveTo(x, 187); g.lineTo(x, 205); g.stroke(); } }
    if (patch) { g.fillStyle = '#121216'; g.save(); g.translate(0, 84); g.rotate(-0.12); g.fillRect(-10, -6, 280, 13); g.restore(); rr(g, 154, 84, 66, 62, 24); g.fill(); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 3; rr(g, 159, 89, 56, 52, 20); g.stroke(); }
    g.restore();
  }
  function cloth(g, x, y, S, seed) {   // folds, a seam and a soft shadow over a print, so it reads as fabric
    const R = MK.rand(seed); g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, S, S); g.clip();
    let q = g.createLinearGradient(0, 0, 0, S); q.addColorStop(0, 'rgba(255,255,255,.1)'); q.addColorStop(0.5, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,10,.26)'); g.fillStyle = q; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) { const a = R() * S, b = S * (0.55 + R() * 0.5), w = S * (0.12 + R() * 0.2), s = R() < 0.5 ? -1 : 1; g.strokeStyle = i % 2 ? 'rgba(0,0,10,.07)' : 'rgba(255,255,255,.06)'; g.lineWidth = S * (0.012 + R() * 0.03); g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + s * w, b - S * 0.05, a + s * w * 1.8, b - S * (0.1 + R() * 0.2)); g.stroke(); }
    for (let i = 0; i < 500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; g.fillRect(R() * S, R() * S, 1.5, 1.5); }
    g.restore();
  }
  const EMBLEM = [
    (g) => { g.beginPath(); g.moveTo(8, -46); g.lineTo(-26, 8); g.lineTo(-3, 8); g.lineTo(-10, 46); g.lineTo(26, -10); g.lineTo(3, -10); g.closePath(); g.fill(); },   // a bolt
    (g) => { for (const [x, y, s] of [[-20, -20, 34], [20, -20, 34], [0, 18, 34]]) { rr(g, x - s / 2, y - s / 2, s, s, 7); g.fill(); } },   // three blocks
    (g) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 19 : 44; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); },
    (g) => { g.beginPath(); g.moveTo(0, -44); g.bezierCurveTo(10, -18, 32, -4, 32, 18); g.arc(0, 18, 32, 0, PI); g.bezierCurveTo(-32, -4, -10, -18, 0, -44); g.fill(); }];   // a raindrop
  function drawShirt(g, L, back) {   // 256 x 256: the chest or the back
    const bit = lookBits(L), s = L.shirtStyle, A = L.shirt, C = L.shirt2, em = EMBLEM[(bit >>> 9) % 4];
    g.fillStyle = A; g.fillRect(0, 0, 256, 256); g.fillStyle = C;
    if (s === 0) { g.fillRect(0, 96, 256, 46); g.fillStyle = css(light(C, 0.5)); g.fillRect(0, 88, 256, 5); g.fillRect(0, 145, 256, 5); }
    else if (s === 1) { if (back) { g.save(); g.translate(128, 120); g.scale(1.5, 1.5); em(g); g.restore(); } else { rr(g, 66, 150, 124, 74, 16); g.fillStyle = css(dark(A, 0.18)); g.fill(); g.strokeStyle = css(dark(A, 0.4)); g.lineWidth = 3; g.stroke(); g.fillStyle = C; g.save(); g.translate(128, 86); g.scale(0.8, 0.8); em(g); g.restore(); } }
    else if (s === 2) { g.fillRect(0, 0, 256, 62); g.fillStyle = css(light(C, 0.55)); g.fillRect(0, 60, 256, 5); if (back) { g.fillStyle = '#fff'; g.save(); g.translate(128, 146); g.scale(1.3, 1.3); em(g); g.restore(); } else { g.fillStyle = '#fff'; g.save(); g.translate(186, 100); g.scale(0.42, 0.42); em(g); g.restore(); g.strokeStyle = css(dark(A, 0.45)); g.lineWidth = 4; for (const x of [44, 212]) { g.beginPath(); g.moveTo(x, 158); g.lineTo(x + (x < 128 ? 26 : -26), 214); g.stroke(); } } }
    else { for (const x of [0, 200]) g.fillRect(x, 0, 56, 256); g.fillStyle = css(light(C, 0.5)); g.fillRect(56, 0, 5, 256); g.fillRect(195, 0, 5, 256); g.fillStyle = '#fff'; const n = 1 + (bit >>> 12) % 98; g.font = '900 ' + (back ? 120 : 62) + 'px "Pixelify Sans", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 128, back ? 120 : 96); }
  }
  // the whole picture: chest and back on top, the face below them, a white strip along the bottom for everything plain
  const AT = { chest: [0, 0.5, 0.5, 1], back: [0.5, 0.5, 1, 1], face: [0, 0.03, 0.47, 0.5] };
  function atlas(L, wear) {
    const S = hi ? 512 : 256, c = cv(S, S), g = c.getContext('2d'), k = S / 512; g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
    const O = wear && wear.outfit;
    [0, 1].forEach((b) => { g.save(); g.translate(b * 256, 0); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); if (O) { g.save(); g.scale(16, 16); (b ? O.back : O.front)(g); g.restore(); } else drawShirt(g, L, b); g.restore(); cloth(g, b * 256, 0, 256, lookBits(L) + b); });
    g.save(); g.translate(0, 256); g.beginPath(); g.rect(0, 0, 241, 241); g.clip(); drawFace(g, 241, L, O && O.patch); g.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  // =====================================================================
  //  The body
  // =====================================================================
  const TOR = [[0, 0.13, 0, 0.31, 0.165, 0.165, 5], [0, 0.3, 0, 0.312, 0.168, 0.168, 5], [0, 0.56, 0, 0.322, 0.176, 0.18, 5], [0, 0.72, 0, 0.318, 0.172, 0.172, 5], [0, 0.79, 0, 0.285, 0.15, 0.15, 4.5]];
  const rings = (a) => a.map(([x, y, z, w, f, b, n]) => ({ x, y, z, w, f, b, n }));   // [middle x, y, z, half width, to the back, to the front, squareness]
  const halfZ = (y, back) => { let i = 0; while (i < TOR.length - 2 && TOR[i + 1][1] < y) i++; const a = TOR[i], b = TOR[i + 1], t = clamp((y - a[1]) / (b[1] - a[1]), 0, 1); return lerp(a[back ? 4 : 5], b[back ? 4 : 5], t); };
  const sq = (x, w) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / w), 5)), 1 / 5);
  function print(back) {   // the picture on the chest or back, lying on the jacket
    const sg = back ? 1 : -1; return paint(decal(10, 8, (u, v) => { const x = sg * lerp(-0.295, 0.295, u), y = lerp(0.16, 0.735, v), z = halfZ(y, back) * sq(x, 0.33) + 0.008; const e = 0.01, dx = (halfZ(y, back) * sq(x + e, 0.33) - halfZ(y, back) * sq(x - e, 0.33)) / (2 * e), l = Math.hypot(dx, 1); return [x, y, sg * z, -dx / l, 0, sg / l]; }, back ? AT.back : AT.chest), '#ffffff', CLOTH);
  }
  function fixWinding(g) {   // make every triangle face the way its normals do (a mirrored decal comes out inside out)
    const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array;
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2] < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
    return g;
  }
  function torsoParts(L, O) {
    const A = L.shirt, C = L.shirt2, sty = O ? (O.cut || 0) : L.shirtStyle, G = [], ao = (g) => dim(g, (x, y, z, nx) => (1 - 0.3 * smooth(0.7, 1, Math.abs(nx)) * smooth(0.2, 0.6, y)) * (1 - 0.18 * smooth(0.3, 0.14, y)));
    G.push(ao(paint(MK.loft(rings(TOR), { seg: hi ? 24 : 14, cap: ['flat', 'round'], round: 0.25 }), A, CLOTH)), fixWinding(print(false)), fixWinding(print(true)));
    G.push(dim(B(0.6, 0.17, 0.33, 0, 0.085, 0, L.pants, CLOTH, 0.05), (x, y) => 0.8 + y));
    // belt and buckle
    const belt = O && O.belt || dark(L.pants, 0.55); G.push(B(0.65, 0.062, 0.358, 0, 0.155, 0, belt, { r: 0.55 }, 0.018), B(0.11, 0.076, 0.02, 0, 0.155, -0.183, O && O.buckle || '#d8dde8', STEEL, 0.008), B(0.055, 0.03, 0.012, 0, 0.155, -0.194, dark(belt, 0.2), RUBBER, 0.004));
    for (const x of [-0.2, 0.2]) G.push(B(0.035, 0.085, 0.012, x, 0.155, -0.183, L.pants, CLOTH, 0.004), B(0.035, 0.085, 0.012, x, 0.155, 0.183, L.pants, CLOTH, 0.004));
    if (sty === 1) {   // hoodie: the hood lying on the shoulders, cords, a ribbed hem
      G.push(dim(B(0.5, 0.2, 0.17, 0, 0.74, 0.17, A, CLOTH, 0.07, 0.35), (x, y) => 0.75 + (y - 0.62) * 1.2), B(0.36, 0.09, 0.12, 0, 0.8, 0.12, dark(A, 0.35), CLOTH, 0.04, 0.35), B(0.42, 0.075, 0.09, 0, 0.785, -0.13, A, CLOTH, 0.035, -0.25));
      for (const s of [-1, 1]) G.push(B(0.1, 0.09, 0.28, s * 0.2, 0.785, 0, A, CLOTH, 0.04, 0, 0, s * -0.3), B(0.016, 0.15, 0.014, s * 0.075, 0.68, -0.19, '#f2f4f8', CLOTH, 0.005), B(0.024, 0.03, 0.02, s * 0.075, 0.6, -0.192, '#cfd6e2', STEEL, 0.006));
      G.push(B(0.655, 0.055, 0.365, 0, 0.215, 0, dark(A, 0.22), CLOTH, 0.02));
    } else if (sty === 2) {   // a bomber jacket: collar flaps, a zip, a ribbed hem
      for (const s of [-1, 1]) G.push(B(0.17, 0.055, 0.1, s * 0.115, 0.785, -0.13, C, CLOTH, 0.02, 0.5, s * -0.25, s * 0.18), B(0.075, 0.06, 0.26, s * 0.2, 0.8, 0.01, C, CLOTH, 0.025, 0, 0, s * -0.35));
      G.push(B(0.36, 0.075, 0.07, 0, 0.805, 0.13, C, CLOTH, 0.03, 0.2), B(0.02, 0.56, 0.012, 0, 0.47, -0.186, '#c8d0de', STEEL, 0.004), B(0.032, 0.05, 0.018, 0, 0.7, -0.193, '#eef2f8', STEEL, 0.006), B(0.66, 0.06, 0.37, 0, 0.215, 0, dark(C, 0.1), CLOTH, 0.022));
    } else {   // a T-shirt or a vest: a neck band; the vest has a chest strap with a glowing tag
      G.push(B(0.34, 0.055, 0.075, 0, 0.785, -0.105, sty === 3 ? C : dark(A, 0.18), CLOTH, 0.022, -0.3), B(0.34, 0.055, 0.075, 0, 0.79, 0.105, sty === 3 ? C : dark(A, 0.18), CLOTH, 0.022, 0.3)); for (const s of [-1, 1]) G.push(B(0.07, 0.055, 0.2, s * 0.165, 0.79, 0, sty === 3 ? C : dark(A, 0.18), CLOTH, 0.022));
      if (sty === 3) { for (const s of [-1, 1]) G.push(B(0.075, 0.5, 0.024, s * 0.235, 0.53, -0.176, '#20242f', CLOTH, 0.008), B(0.075, 0.5, 0.024, s * 0.235, 0.53, 0.178, '#20242f', CLOTH, 0.008), B(0.075, 0.03, 0.34, s * 0.235, 0.785, 0, '#20242f', CLOTH, 0.01), B(0.085, 0.05, 0.034, s * 0.235, 0.42, -0.182, '#3a4152', PLAST, 0.01)); G.push(B(0.05, 0.022, 0.02, 0.235, 0.6, -0.194, L.gearColor, { r: 0.4, e: 1.6 }, 0.005)); }
      else if (!O) G.push(B(0.655, 0.04, 0.362, 0, 0.2, 0, dark(A, 0.12), CLOTH, 0.016));
    }
    G.push(B(0.25, 0.09, 0.24, 0, 0.8, 0.005, dark(L.skin, 0.2), SKIN, 0.05));   // neck
    if (O && O.extra) O.extra({ G, B, bar, paint, MK, cyl, dark, light, STEEL, CLOTH, PLAST, RUBBER });
    return G;
  }
  function legParts(L, s, O) {
    const c = L.pants, G = [], shoe = L.shoes, white = L.shoes === '#ffffff', sole = white ? '#d5dae6' : '#f2f4f8';
    G.push(dim(paint(MK.loft(rings([[0, -0.6, 0, 0.143, 0.148, 0.148, 5], [0, -0.52, 0, 0.138, 0.142, 0.142, 5], [0, -0.38, 0.004, 0.142, 0.15, 0.15, 5], [0, -0.3, 0, 0.141, 0.148, 0.15, 5], [0, -0.12, 0, 0.15, 0.158, 0.156, 5], [0, 0.03, 0, 0.148, 0.155, 0.155, 5]]), { seg: hi ? 20 : 12, sub: 2, cap: ['flat', 'round'], round: 0.2 }), c, CLOTH), (x, y, z, nx) => (1 - 0.3 * smooth(0.5, 1, -s * nx)) * (1 - 0.16 * smooth(-0.5, -0.62, y)) * (0.93 + 0.07 * Math.sin(y * 60 + z * 14) * smooth(0.12, 0, Math.abs(y + 0.36)) + 0.07)));
    G.push(B(0.302, 0.055, 0.31, 0, -0.6, 0, dark(c, 0.2), CLOTH, 0.022));   // the turn-up
    G.push(B(0.022, 0.17, 0.15, s * 0.149, -0.2, 0, dark(c, 0.1), CLOTH, 0.01), B(0.026, 0.045, 0.16, s * 0.151, -0.13, 0, dark(c, 0.28), CLOTH, 0.009), B(0.012, 0.02, 0.02, s * 0.166, -0.135, 0, '#cfd6e2', STEEL, 0.004));
    G.push(B(0.2, 0.13, 0.016, 0, -0.37, -0.15, dark(c, 0.16), CLOTH, 0.007));   // knee
    // a chunky trainer
    G.push(B(0.285, 0.13, 0.33, 0, -0.69, -0.02, shoe, { r: 0.55 }, 0.05), B(0.28, 0.085, 0.16, 0, -0.722, -0.135, light(shoe, white ? 0 : 0.18), { r: 0.45 }, 0.04), B(0.31, 0.055, 0.405, 0, -0.773, -0.03, sole, RUBBER, 0.024), B(0.314, 0.018, 0.41, 0, -0.762, -0.03, white ? '#3a6bff' : dark(shoe, 0.2), RUBBER, 0.006), B(0.13, 0.12, 0.03, 0, -0.655, 0.146, dark(shoe, 0.35), RUBBER, 0.012), B(0.15, 0.05, 0.05, 0, -0.625, -0.14, light(shoe, 0.1), CLOTH, 0.02, 0.4));
    for (let i = 0; i < 3; i++) G.push(B(0.15, 0.015, 0.018, 0, -0.645 - i * 0.021, -0.155 - i * 0.03, white ? '#5a6478' : '#ffffff', CLOTH, 0.005, 0.5));
    for (const x of [-1, 1]) G.push(B(0.012, 0.05, 0.14, x * 0.145, -0.7, -0.02, white ? '#3a6bff' : light(shoe, 0.55), PLAST, 0.004, 0, 0, 0));
    if (O && O.boot) G.push(B(0.3, 0.17, 0.31, 0, -0.56, 0, shoe, { r: 0.5 }, 0.05), B(0.31, 0.03, 0.32, 0, -0.48, 0, light(shoe, 0.25), { r: 0.5 }, 0.01));
    return G;
  }
  // knees: the part of a leg below the knee swung back, as a morph target
  function kneeMorph(g) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, mp = new Float32Array(P.length), mn = new Float32Array(P.length), K = -0.37;
    for (let i = 0; i < P.length; i += 3) { const a = 1.15 * smooth(-0.3, -0.45, P[i + 1]), c = Math.cos(-a), s = Math.sin(-a), y = P[i + 1] - K, z = P[i + 2] - 0.02; mp[i] = 0; mp[i + 1] = (y * c - z * s) - y; mp[i + 2] = (y * s + z * c) - z; const ny = N[i + 1], nz = N[i + 2]; mn[i + 1] = ny * c - nz * s - ny; mn[i + 2] = ny * s + nz * c - nz; }
    g.morphAttributes.position = [new THREE.BufferAttribute(mp, 3)]; g.morphAttributes.normal = [new THREE.BufferAttribute(mn, 3)]; g.morphTargetsRelative = true; return g;
  }

  // ---------- arms: a hand on the gun and an elbow that hangs a little ----------
  // Where the left hand goes on each kind of gun, in the gun's own space: [x, y, z]
  const HOLD = { pistol: [-0.05, -0.07, 0.005], blaster: [-0.05, -0.07, 0.01], ar: [0, 0.02, -0.46], smg: [0, 0.02, -0.33], shotgun: [0, -0.03, -0.46], sniper: [0, 0.01, -0.42], rail: [0, 0.01, -0.42], heavy: [0.0, -0.09, -0.24], launcher: [0, -0.02, -0.4], laser: [0, -0.02, -0.36], plasma: [0, -0.03, -0.42] };
  const HAND = [-0.27, -0.6, -0.08], GS = 0.85;   // where the gun's own origin sits in the right arm's space, and how big it is drawn there
  function sleeves(L, O) { const sty = O ? (O.cut || 0) : L.shirtStyle; return { long: O ? O.sleeve !== 0 : sty === 1 || sty === 2, up: sty === 3 && !O ? L.shirt2 : O && O.arm === 'skin' ? L.skin : O && O.arm || L.shirt, low: O && O.fore || (sty === 2 ? L.shirt2 : L.shirt), glove: O && O.glove || (sty === 3 && !O ? '#262b38' : null) }; }
  // a fist round something: palm along `dir`, four fingers over the far side, a thumb
  function fist(G, p, k, col, o, side, up) {
    G.push(B(0.17 * k, 0.17 * k, 0.17 * k, p[0], p[1], p[2], col, o, 0.05 * k));
    for (let i = 0; i < 4; i++) { const t = (i - 1.5) * 0.045 * k; if (up) G.push(B(0.05 * k, 0.05 * k, 0.047 * k, p[0] - side * 0.088 * k, p[1] + 0.075 * k, p[2] + t, light(col, 0.05), o, 0.018 * k)); else G.push(B(0.185 * k, 0.043 * k, 0.052 * k, p[0], p[1] + t, p[2] - 0.086 * k, light(col, 0.05), o, 0.017 * k)); }
    G.push(B(0.05 * k, 0.055 * k, 0.12 * k, p[0] + side * 0.075 * k, p[1] + 0.075 * k, p[2] - 0.01 * k, light(col, 0.05), o, 0.02 * k));
  }
  function arm(L, s, to, O) {   // s: -1 left, 1 right; to: the hand, in the arm's own space (it hangs along -y and swings up to aim)
    const G = [], W = sleeves(L, O), len = Math.hypot(...to), hand = W.glove || L.skin, ho = W.glove ? { r: 0.7 } : SKIN;
    const el = [to[0] * 0.42 + s * 0.05, to[1] * 0.46, 0.11 * clamp(1.25 - len, 0.25, 1) + to[2] * 0.4], at = (t) => [lerp(el[0], to[0], t), lerp(el[1], to[1], t), lerp(el[2], to[2], t)];
    G.push(B(0.262, 0.25, 0.27, s * -0.005, -0.05, 0, W.up, CLOTH, 0.075), dim(bar([0, -0.06, 0.005], el, 0.235, 0.24, W.up, CLOTH, 0.06, 0.05), (x, y, z, nx) => 1 - 0.22 * smooth(0.4, 1, -s * nx)));
    if (W.long) G.push(bar(el, at(0.72), 0.21, 0.215, W.low, CLOTH, 0.06, 0.06), bar(at(0.7), at(0.84), 0.225, 0.23, dark(W.low, 0.25), CLOTH, 0.03), ...(W.low === W.up ? [] : [bar([0, -0.06, 0.005].map((v, i) => lerp(v, el[i], 0.8)), [0, -0.06, 0.005].map((v, i) => lerp(v, el[i], 1.1)), 0.25, 0.255, dark(W.low, 0.12), CLOTH, 0.03)]));
    else G.push(bar([0, -0.06, 0.005].map((v, i) => lerp(v, el[i], 0.72)), [0, -0.06, 0.005].map((v, i) => lerp(v, el[i], 0.9)), W.up === L.skin ? 0.23 : 0.25, 0.255, dark(W.up, W.up === L.skin ? 0 : 0.2), CLOTH, 0.02), bar(el, at(0.86), 0.19, 0.195, L.skin, SKIN, 0.06, 0.06), bar(at(0.6), at(0.78), 0.215, 0.22, W.glove ? '#262b38' : L.gearColor, RUBBER, 0.02));
    // the fist, turned the way the arm's own space needs it: its fingers point down the barrel, which is -y here
    const F = []; fist(F, [0, 0, 0], 1.12, hand, ho, s, false); for (const g of F) G.push(MK.at(g, to[0], to[1], to[2], PI / 2, 0, 0, 1, 1, 1));
    return G;
  }

  // ---------- the head ----------
  const HEAD = [0.6, 0.6, 0.58, 0.13];
  function hairParts(L, gear) {
    const c = L.hair, c2 = light(c, 0.12), H = { r: 0.6 }, G = [], bit = lookBits(L), st = (bit >>> 14) % 6, hat = gear === 1 || gear === 2 || gear === 7 || gear === 9, up = gear === 9 ? 0.045 : 0;   // up: a hat that sits higher shows more hair
    G.push(dim(hat ? B(0.645, 0.34 + up, 0.42, 0, 0.35 + up / 2, 0.115, c, H, 0.1) : B(0.645, 0.44, 0.42, 0, 0.4, 0.125, c, H, 0.12), (x, y) => 0.72 + 0.28 * smooth(0.18, 0.42, y)));   // the back and sides
    for (const s of [-1, 1]) G.push(B(0.07, 0.2, 0.13, s * 0.292, 0.4, -0.14, c2, H, 0.03));
    if (st === 3) { G.push(dim(hat ? B(0.66, 0.53 + up, 0.29, 0, 0.215 + up / 2, 0.19, c, H, 0.1) : B(0.66, 0.62, 0.3, 0, 0.25, 0.2, c, H, 0.1), (x, y) => 0.7 + 0.3 * smooth(0, 0.35, y))); for (const s of [-1, 1]) G.push(B(0.12, 0.5, 0.3, s * 0.29, 0.27, 0.02, c2, H, 0.05)); }   // long
    if (hat) return G;
    G.push(B(0.63, 0.17, 0.6, 0, 0.585, 0.0, c, H, 0.08));
    if (st === 0) { for (let i = 0; i < 4; i++) G.push(B(0.17, 0.11, 0.14, -0.225 + i * 0.15, 0.565 - (i % 2) * 0.02, -0.265, i % 2 ? c2 : c, H, 0.04, 0.3)); }   // a short fringe
    else if (st === 1) { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) G.push(B(0.15, 0.2, 0.15, -0.23 + i * 0.153 + (r % 2) * 0.03, 0.68 + (i % 2) * 0.03, -0.2 + r * 0.19, (i + r) % 2 ? c2 : c, H, 0.045, -0.35 + r * 0.3, 0, (i - 1.5) * -0.18)); }   // spikes
    else if (st === 2) { G.push(B(0.5, 0.17, 0.2, -0.06, 0.6, -0.25, c2, H, 0.07, 0.2, 0, 0.22), B(0.3, 0.13, 0.16, 0.2, 0.62, -0.24, c, H, 0.05, 0.2, 0, -0.25), B(0.5, 0.12, 0.46, -0.04, 0.68, 0, c, H, 0.05, 0, 0, 0.08)); }   // swept over
    else if (st === 3) { G.push(B(0.3, 0.12, 0.12, -0.15, 0.56, -0.27, c2, H, 0.05, 0.1, 0, 0.35), B(0.3, 0.12, 0.12, 0.15, 0.56, -0.27, c2, H, 0.05, 0.1, 0, -0.35)); }   // parted
    else if (st === 4) { for (let i = 0; i < 5; i++) G.push(B(0.15, 0.24 - Math.abs(i - 1.5) * 0.02, 0.17, 0, 0.72, -0.27 + i * 0.14, i % 2 ? c2 : c, H, 0.05, -0.25 + i * 0.14)); }   // a mohawk
    else { for (const [x, y, z, r] of [[-0.18, 0.62, -0.2, 0.15], [0.02, 0.66, -0.23, 0.16], [0.21, 0.62, -0.18, 0.15], [-0.23, 0.63, 0.05, 0.16], [0.24, 0.63, 0.06, 0.16], [0, 0.71, 0, 0.18], [-0.12, 0.67, 0.22, 0.16], [0.15, 0.66, 0.22, 0.16]]) G.push(paint(MK.at(MK.ball(r, r * 0.85, r, hi ? 9 : 6), x, y, z), (r * 100 | 0) % 2 ? c2 : c, H)); }   // curls
    return G;
  }
  const cyl = (r, h, seg, b) => MK.turn([[0, -h / 2], [r - (b || 0), -h / 2], [r, -h / 2 + (b || 0)], [r, h / 2 - (b || 0)], [r - (b || 0), h / 2], [0, h / 2]], seg || (hi ? 18 : 10));
  function gearParts(L, gear) {
    const c = L.gearColor, G = [];
    if (gear === 1) {   // a beanie
      G.push(B(0.67, 0.27, 0.65, 0, 0.6, 0.01, c, CLOTH, 0.13), B(0.7, 0.125, 0.68, 0, 0.5, 0.005, light(c, 0.14), CLOTH, 0.05)); for (let i = 0; i < 9; i++) G.push(B(0.03, 0.11, 0.02, -0.28 + i * 0.07, 0.5, -0.338, dark(c, 0.15), CLOTH, 0.008), B(0.03, 0.11, 0.02, -0.28 + i * 0.07, 0.5, 0.348, dark(c, 0.15), CLOTH, 0.008));
      G.push(paint(MK.at(MK.ball(0.095, 0.085, 0.095, hi ? 10 : 7), 0, 0.77, 0.01), light(c, 0.5), CLOTH));
    } else if (gear === 2) {   // a cap
      G.push(B(0.66, 0.24, 0.64, 0, 0.61, 0.01, c, CLOTH, 0.13), B(0.665, 0.05, 0.645, 0, 0.51, 0.01, dark(c, 0.25), CLOTH, 0.02), B(0.05, 0.03, 0.05, 0, 0.735, 0.01, light(c, 0.3), CLOTH, 0.014), B(0.2, 0.12, 0.02, 0, 0.605, -0.312, '#ffffff', CLOTH, 0.02), B(0.1, 0.05, 0.02, 0, 0.605, -0.32, dark(c, 0.1), CLOTH, 0.01));
      const o = []; for (let i = 0; i <= 10; i++) { const a = PI * i / 10; o.push([Math.cos(a) * 0.3, -Math.sin(a) * 0.28]); } G.push(paint(MK.at(MK.slab(o, 0.042, 0.014), 0, 0.51, -0.28, PI / 2 + 0.16), dark(c, 0.12), CLOTH));
    } else if (gear === 3) {   // a bandana over the mouth
      G.push(dim(B(0.632, 0.25, 0.615, 0, 0.155, 0, c, CLOTH, 0.11), (x, y, z) => 0.86 + 0.14 * Math.sin(y * 55 + Math.abs(x) * 12)), B(0.64, 0.035, 0.625, 0, 0.27, 0, light(c, 0.2), CLOTH, 0.012), B(0.12, 0.1, 0.08, 0, 0.23, 0.33, dark(c, 0.1), CLOTH, 0.03), B(0.09, 0.22, 0.03, -0.07, 0.1, 0.335, c, CLOTH, 0.012, 0.15, 0, 0.25), B(0.09, 0.18, 0.03, 0.07, 0.11, 0.335, c, CLOTH, 0.012, 0.15, 0, -0.3));
      for (let i = 0; i < 5; i++) G.push(B(0.03, 0.03, 0.01, -0.2 + i * 0.1, 0.17 - (i % 2) * 0.05, -0.309, '#ffffff', CLOTH, 0.004, 0, 0, PI / 4));
    } else if (gear === 4) {   // a glowing visor
      G.push(B(0.6, 0.18, 0.11, 0, 0.345, -0.275, '#1a1d28', PLAST, 0.045), B(0.53, 0.105, 0.05, 0, 0.35, -0.318, c, { r: 0.12, m: 0.2, e: 1.15 }, 0.024), B(0.3, 0.018, 0.012, -0.08, 0.378, -0.342, '#ffffff', { r: 0.2, e: 1 }, 0.004), B(0.655, 0.07, 0.4, 0, 0.35, 0.09, '#262b38', RUBBER, 0.03)); for (const s of [-1, 1]) G.push(B(0.05, 0.14, 0.13, s * 0.315, 0.345, -0.18, '#3a4152', PLAST, 0.02));
    } else if (gear === 5) {   // headphones
      const P = []; for (let i = 0; i <= 8; i++) { const a = PI * i / 8; P.push([Math.cos(a) * 0.345, 0.38 + Math.sin(a) * 0.36, 0.02]); }
      G.push(paint(MK.tube(P, 0.035, hi ? 8 : 6), '#20242f', RUBBER)); const P2 = P.slice(2, 7).map((p) => [p[0], p[1] + 0.02, p[2]]); G.push(paint(MK.tube(P2, 0.045, hi ? 8 : 6), c, RUBBER));
      for (const s of [-1, 1]) { G.push(paint(MK.at(cyl(0.135, 0.11, 0, 0.03), s * 0.345, 0.3, 0.02, 0, 0, PI / 2), c, PLAST), paint(MK.at(cyl(0.12, 0.05, 0, 0.02), s * 0.3, 0.3, 0.02, 0, 0, PI / 2), '#20242f', RUBBER), paint(MK.at(cyl(0.075, 0.02, 0, 0.006), s * 0.405, 0.3, 0.02, 0, 0, PI / 2), light(c, 0.35), { r: 0.3, e: 1.3 }), B(0.03, 0.12, 0.06, s * 0.36, 0.44, 0.02, '#3a4152', STEEL, 0.01)); }
      G.push(paint(MK.tube([[-0.36, 0.22, -0.05], [-0.34, 0.12, -0.2], [-0.2, 0.09, -0.33]], 0.013, 5), '#20242f', RUBBER), paint(MK.at(MK.ball(0.028, 0.028, 0.028, 6), -0.19, 0.09, -0.335), '#3a4152', RUBBER));
    }
    return G;
  }
  function headParts(L, wear) {
    const G = [], [w, h, d, r] = HEAD, hat = wear && wear.hat, gear = hat ? hat.hair || 9 : L.gear;   // hair 7: pushed down under a deep hat, 9: under a shallow one, 8: all showing
    G.push(dim(B(w, h, d, 0, 0.31, 0, L.skin, SKIN, r), (x, y, z, nx, ny) => (1 - 0.35 * smooth(-0.3, -1, ny)) * (0.88 + 0.12 * smooth(0.02, 0.25, y))));
    G.push(fixWinding(paint(decal(10, 10, (u, v) => onBox(w, h, d, r, 0, 0.31, 0, lerp(-0.27, 0.27, u), lerp(-0.27, 0.22, v), -1, 0.003), [AT.face[2], AT.face[1], AT.face[0], AT.face[3]]), '#ffffff', SKIN)));
    if (gear !== 3) G.push(B(0.075, 0.07, 0.05, 0, 0.255, -0.3, light(L.skin, 0.06), SKIN, 0.024));
    if (gear !== 5) for (const s of [-1, 1]) G.push(B(0.055, 0.13, 0.11, s * 0.312, 0.29, 0.0, L.skin, SKIN, 0.022), B(0.02, 0.07, 0.055, s * 0.337, 0.29, -0.005, dark(L.skin, 0.25), SKIN, 0.008));
    G.push(...hairParts(L, gear)); if (hat) G.push(...hat({ B, bar, paint, MK, cyl, dark, light, hi, CLOTH, STEEL, PLAST, RUBBER })); else G.push(...gearParts(L, gear));
    return G;
  }

  // =====================================================================
  //  A fighter
  // =====================================================================
  function fighter(look, wear, show, later) {
    const root = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(), legs = [], arms = [], gunHolder = new THREE.Group();
    torso.position.y = 0.8; root.add(torso); head.position.y = 0.8; torso.add(head);
    for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(0.16 * s, 0.8, 0); root.add(p); legs.push(p); const a = new THREE.Group(); a.position.set(0.43 * s, 0.7, 0); torso.add(a); arms.push(a); }
    gunHolder.position.set(...HAND); gunHolder.rotation.x = -PI / 2; arms[1].add(gunHolder);
    const skin = () => show ? make({ rim: 0.3, keep: true, map: null, more: {} }, false) : make({ rim: 0.5, rimColor: '#a8b8ff', env: 0.55 }, true);
    // the legs have a material of their own: they bend (a morph) and nothing else does, and one material that goes back and forth between
    // the two makes three.js work out its shader again for every mesh of every frame
    const mat = skin(), matL = skin();
    const M = { body: new THREE.Mesh(undefined, mat), head: new THREE.Mesh(undefined, mat), l: new THREE.Mesh(undefined, matL), r: new THREE.Mesh(undefined, matL), a: new THREE.Mesh(undefined, mat), b: new THREE.Mesh(undefined, mat) };
    torso.add(M.body); head.add(M.head); legs[0].add(M.l); legs[1].add(M.r); arms[0].add(M.a); arms[1].add(M.b); for (const k in M) { M[k].userData.char = true; M[k].visible = false; }
    let L = look, W = wear, kind = '', type = 'ar', built = false; const held = new Map();   // held: the left arm for each kind of gun carried lately, so changing guns makes nothing new
    // each part keeps the way to make it: fine for near by, and plain, made the first time this fighter is seen from far off
    const made = {}, O = () => W && W.outfit; let far = false;
    const pick = (k) => { const e = made[k]; M[k].geometry = far && hi ? e.plain || (e.plain = plain(e.fn)) : e.fine || (e.fine = e.fn()); }, scrap = (e) => { if (e.fine) e.fine.dispose(); if (e.plain) e.plain.dispose(); }, drop = (k) => { if (made[k]) scrap(made[k]); }, put = (k, fn) => { drop(k); made[k] = { fn }; pick(k); };
    const letGo = () => { if (made.a && ![...held.values()].includes(made.a)) scrap(made.a); for (const e of held.values()) scrap(e); held.clear(); made.a = null; };
    const leftTo = (t) => { const h = HOLD[t] || HOLD.ar; return [0.86 + HAND[0] + h[0] * GS - 0.02, HAND[1] + h[2] * GS, HAND[2] - h[1] * GS]; };   // from the right arm's space to the left one's
    const leg = (k, i) => { put(k, () => kneeMorph(MK.join(legParts(L, i, O())))); M[k].updateMorphTargets(); }; let at = 0;
    const parts = [
      () => { if (mat.map) mat.map.dispose(); mat.map = matL.map = atlas(L, W); mat.needsUpdate = matL.needsUpdate = true; },
      () => put('body', () => MK.join(torsoParts(L, O()))), () => put('head', () => MK.join(headParts(L, W))), () => leg('l', -1), () => leg('r', 1),
      () => put('b', () => MK.join(arm(L, 1, [HAND[0], HAND[1] + 0.03 * GS, HAND[2] + 0.065 * GS], O())))
    ];
    const api = {
      root, legs, arms, head, torso, gunHolder, mat,
      // the left hand moves to where this kind of gun is held
      hold(t) {
        const k = t === 'pistol' || t === 'blaster' ? 'two' : String((HOLD[t] || HOLD.ar)); if (k === kind) return; type = t; if (!built) return; kind = k;
        let e = held.get(k); held.delete(k); if (!e) e = { fn: () => MK.join(arm(L, -1, leftTo(t), O())) }; if (made.a && !held.size) scrap(made.a); held.set(k, e); made.a = e; pick('a');
        if (held.size > 4) { const [old, x] = held.entries().next().value; held.delete(old); scrap(x); }
      },
      rest() { kind = 'rest'; letGo(); put('a', () => MK.join(arm(L, -1, [-0.05, -0.64, -0.1], O()))); put('b', () => MK.join(arm(L, 1, [0.05, -0.64, -0.1], O()))); },   // hands by the sides, for pictures
      distant(v) { if (v === far) return; far = v; if (built) for (const k in M) pick(k); },   // seen from a long way off: fewer triangles
      bend(l, r) { const a = M.l.morphTargetInfluences, b = M.r.morphTargetInfluences; if (a) a[0] = l; if (b) b[0] = r; },
      get built() { return built; },
      // one more part of a fighter that was asked for `later`; true once it is whole, and only then is it drawn
      step() {
        if (built) return true; if (at < parts.length) { parts[at++](); return false; }
        built = true; for (const k in M) { M[k].visible = true; if (made[k]) pick(k); } kind = ''; api.hold(type); return true;
      },
      build() { while (!api.step()); },
      redo(l, w) { L = l; W = w; at = 0; if (!built) return; letGo(); for (const f of parts) f(); kind = ''; api.hold(type); },
      free() { letGo(); for (const k in M) drop(k); if (mat.map) mat.map.dispose(); mat.dispose(); matL.dispose(); }
    };
    if (!later) api.build(); return api;
  }

  // =====================================================================
  //  Guns. Roles: 0 body, 1 dark metal, 2 trim, 3 rarity stripe, 4 glow. u is how far forward of the grip (u = -z)
  // =====================================================================
  const GLOWING = ['laser', 'plasma', 'rail', 'blaster'];
  function gunParts(type, r) {
    const P = [[], [], [], [], [], []], S = [], seg = hi ? 16 : 9;   // P: the parts of each role; S: a minigun's turning barrels, as [role, geometry]
    const slim = (w, h, d, r) => hi && Math.min(w, h, d) > 0.05 ? MK.box(w, h, d, r, 2) : MK.cube(w, h, d, hi || Math.min(w, h, d) > 0.03 ? r : 0);
    const box = (k, w, h, d, x, y, z, rx, rd, rz) => P[k].push(MK.at(slim(w, h, d, rd == null ? Math.min(0.016, Math.min(w, h, d) * 0.3) : rd), x, y, z, rx || 0, 0, rz || 0));
    // a side view [[u, y], ...] given a thickness across the gun
    const side = (k, pts, w, x, b) => P[k].push(MK.at(MK.slab(pts, w, b == null ? Math.min(0.012, w * 0.3) : b, { steps: hi ? 2 : 1 }), x || 0, 0, 0, 0, PI / 2, 0));
    // a turned shape lying along the barrel: [[radius, u], ...]
    const rod = (k, prof, x, y, to, sg) => { const g = MK.at(MK.turn(prof, sg || seg), x || 0, y, 0, -PI / 2); if (to) to.push([k, g]); else P[k].push(g); };
    const pipe = (k, rad, u0, u1, x, y, to, sg) => rod(k, [[0, u0], [rad * 0.86, u0], [rad, u0 + rad * 0.14], [rad, u1 - rad * 0.14], [rad * 0.86, u1], [0, u1]], x, y, to, sg);
    const bore = (k, rad, u0, u1, x, y, to) => rod(k, [[0, u0], [rad, u0], [rad, u1 - 0.006], [rad * 0.9, u1], [rad * 0.6, u1], [rad * 0.55, u1 - 0.05], [0, u1 - 0.05]], x, y, to);
    const ribs = (k, n, u0, du, w, h, y, d) => { for (let i = 0; i < n; i++) box(k, w, h, d || 0.012, 0, y, -(u0 + i * du), 0, 0.003); };
    const screws = (pts, x) => { for (const [u, y] of pts) for (const s of [-1, 1]) P[1].push(MK.at(MK.turn([[0, -0.004], [0.011, -0.004], [0.011, 0.003], [0.007, 0.005], [0, 0.005]], 6), s * x, y, -u, 0, 0, -s * PI / 2)); };
    const grip = (z) => { z = z || 0; side(1, [[-0.075 - z, 0.03], [0.035 - z, 0.03], [0.03 - z, -0.03], [-0.012 - z, -0.185], [-0.105 - z, -0.18], [-0.1 - z, -0.12], [-0.07 - z, -0.04]], 0.078); for (let i = 0; i < 4; i++) box(1, 0.084, 0.012, 0.07, 0, -0.05 - i * 0.032, 0.045 + z + i * 0.012, 0.3, 0.004); };
    const guard = (u0, u1) => { P[1].push(MK.tube([[0, 0.02, -u0], [0, -0.055, -u0 - 0.004], [0, -0.065, -(u0 + u1) / 2], [0, -0.05, -u1 + 0.004], [0, 0.02, -u1]], 0.009, 5)); box(2, 0.018, 0.055, 0.014, 0, -0.015, -(u0 + u1) / 2 + 0.01, 0.35, 0.005); };
    const rail = (u0, u1, y) => { box(1, 0.05, 0.014, u1 - u0, 0, y, -(u0 + u1) / 2, 0, 0.004); const n = Math.round((u1 - u0) / 0.032); for (let i = 0; i < n; i++) box(1, 0.06, 0.012, 0.015, 0, y + 0.01, -(u0 + (i + 0.5) * (u1 - u0) / n), 0, 0.003); };
    const scope = (u0, u1, y, R) => { rod(1, [[R * 0.5, u0], [R * 1.1, u0 - 0.004], [R * 1.15, u0 + 0.05], [R * 0.78, u0 + 0.08], [R * 0.78, u1 - 0.12], [R * 1.25, u1 - 0.06], [R * 1.3, u1 - 0.004], [R * 1.15, u1], [R * 1.12, u1 - 0.02], [0, u1 - 0.02]], 0, y); for (const u of [u0 + 0.12, u1 - 0.16]) { rod(1, [[R * 0.7, u - 0.018], [R * 1.05, u - 0.018], [R * 1.05, u + 0.018], [R * 0.7, u + 0.018]], 0, y); box(1, 0.03, y - R * 0.6 - 0.18, 0.03, 0, (y - R * 0.6 + 0.18) / 2, -u, 0, 0.004); } P[1].push(MK.at(cyl(R * 0.45, 0.06, 10, 0.006), 0, y + R * 0.95, -(u0 + u1) / 2), MK.at(cyl(R * 0.45, 0.06, 10, 0.006), R * 0.95, y, -(u0 + u1) / 2, 0, 0, PI / 2)); };
    const sight = (u, y0) => { for (const s of [-1, 1]) box(1, 0.012, 0.075, 0.05, s * 0.036, y0 + 0.05, -u, 0, 0.004); box(1, 0.084, 0.012, 0.05, 0, y0 + 0.092, -u, 0, 0.004); box(1, 0.084, 0.02, 0.07, 0, y0 + 0.01, -u, 0, 0.005); box(4, 0.012, 0.012, 0.006, 0, y0 + 0.052, -u, 0, 0.004); };   // a red dot in an open frame, at eye height
    let mz;
    switch (type) {
      case 'pistol':
        side(0, [[-0.1, 0.105], [0.35, 0.105], [0.355, 0.165], [0.33, 0.178], [-0.085, 0.178], [-0.105, 0.15]], 0.112); side(1, [[-0.06, 0.04], [0.1, 0.03], [0.32, 0.052], [0.335, 0.108], [-0.085, 0.108]], 0.1);
        side(1, [[-0.115, 0.075], [0.03, 0.075], [0.022, 0.0], [-0.02, -0.15], [-0.115, -0.145], [-0.098, -0.02]], 0.094); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(2, 0.006, 0.016, 0.06, s * 0.049, -0.105 + i * 0.032, 0.062 - i * 0.008, 0.25, 0.002);
        for (let i = 0; i < 6; i++) box(1, 0.116, 0.055, 0.008, 0, 0.14, 0.075 - i * 0.017, 0, 0.002); bore(1, 0.026, 0.3, 0.4, 0, 0.142); box(1, 0.075, 0.035, 0.09, 0, 0.142, -0.13, 0, 0.004); guard(0.03, 0.14); box(1, 0.1, 0.022, 0.12, 0, -0.158, 0.068, 0.05, 0.006);
        box(3, 0.118, 0.018, 0.13, 0, 0.122, 0.02, 0, 0.004); box(2, 0.022, 0.024, 0.02, 0, 0.19, -0.31, 0, 0.004); for (const s of [-1, 1]) box(2, 0.018, 0.024, 0.02, s * 0.03, 0.19, 0.07, 0, 0.004); box(1, 0.05, 0.03, 0.12, 0, 0.034, -0.24, 0, 0.005);
        mz = [0, 0.142, -0.42]; break;
      case 'blaster':
        side(0, [[-0.13, 0.06], [-0.1, 0.17], [0.0, 0.2], [0.2, 0.19], [0.24, 0.15], [0.24, 0.06], [0.1, 0.03], [-0.08, 0.03]], 0.13); side(1, [[-0.12, 0.05], [0.028, 0.05], [0.02, -0.02], [-0.025, -0.16], [-0.12, -0.15], [-0.1, -0.03]], 0.09); guard(0.03, 0.14);
        rod(2, [[0, 0.2], [0.07, 0.2], [0.075, 0.23], [0.05, 0.24], [0.05, 0.4], [0.062, 0.41], [0.062, 0.44], [0.03, 0.45], [0.028, 0.42], [0, 0.42]], 0, 0.11); for (let i = 0; i < 3; i++) rod(4, [[0.05, 0.255 + i * 0.05], [0.083, 0.258 + i * 0.05], [0.083, 0.278 + i * 0.05], [0.05, 0.281 + i * 0.05]], 0, 0.11); rod(4, [[0, 0.41], [0.026, 0.41], [0.03, 0.47], [0.018, 0.49], [0, 0.49]], 0, 0.11);
        for (const s of [-1, 1]) { side(2, [[-0.08, 0.15], [0.1, 0.17], [0.03, 0.235], [-0.12, 0.225]], 0.016, s * 0.072); box(4, 0.01, 0.03, 0.14, s * 0.067, 0.1, -0.03, 0, 0.003); } box(3, 0.1, 0.02, 0.2, 0, 0.198, -0.06, 0, 0.006); P[1].push(MK.at(cyl(0.045, 0.1, 12, 0.012), 0, 0.12, 0.13, PI / 2)); box(4, 0.03, 0.05, 0.03, 0, 0.02, -0.17, 0, 0.008);
        mz = [0, 0.11, -0.5]; break;
      case 'ar':
        side(0, [[-0.1, 0.03], [-0.1, 0.165], [0.02, 0.185], [0.32, 0.185], [0.33, 0.06], [0.27, 0.03], [0.12, 0.02]], 0.104); side(2, [[0.31, 0.055], [0.31, 0.18], [0.6, 0.168], [0.62, 0.09], [0.58, 0.065]], 0.112); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(1, 0.01, 0.034, 0.045, s * 0.056, 0.115, -0.37 - i * 0.062, 0, 0.006);
        pipe(1, 0.02, 0.6, 0.8, 0, 0.122); rod(1, [[0.018, 0.76], [0.032, 0.765], [0.032, 0.79], [0.026, 0.8], [0.033, 0.81], [0.033, 0.87], [0.018, 0.88], [0.016, 0.84], [0, 0.84]], 0, 0.122); box(1, 0.022, 0.08, 0.03, 0, 0.17, -0.64, 0, 0.006); pipe(1, 0.009, 0.4, 0.64, 0, 0.158);
        side(0, [[-0.42, 0.155], [-0.4, 0.165], [-0.24, 0.155], [-0.1, 0.135], [-0.1, 0.075], [-0.22, 0.06], [-0.34, -0.02], [-0.43, -0.03]], 0.074); side(1, [[-0.445, 0.165], [-0.415, 0.165], [-0.42, -0.035], [-0.45, -0.035]], 0.08); box(1, 0.05, 0.05, 0.18, 0, 0.115, 0.18, 0, 0.012);
        side(1, [[0.12, 0.04], [0.245, 0.04], [0.262, -0.06], [0.3, -0.18], [0.2, -0.215], [0.15, -0.09]], 0.062); for (let i = 0; i < 3; i++) box(2, 0.067, 0.012, 0.09, 0, -0.06 - i * 0.045, -0.205 - i * 0.012, 0.22 + i * 0.03, 0.003);
        grip(0.0); guard(0.03, 0.12); rail(-0.06, 0.32, 0.19); sight(0.06, 0.196); box(3, 0.108, 0.02, 0.36, 0, 0.168, -0.12, 0, 0.004); box(1, 0.02, 0.04, 0.09, 0.054, 0.13, -0.13, 0, 0.004); screws([[-0.06, 0.06], [0.29, 0.075]], 0.054); box(4, 0.114, 0.012, 0.1, 0, 0.075, -0.45, 0, 0.003);
        mz = [0, 0.122, -0.88]; break;
      case 'smg':
        side(0, [[-0.09, 0.05], [-0.09, 0.16], [0.0, 0.185], [0.3, 0.175], [0.33, 0.13], [0.33, 0.07], [0.22, 0.03]], 0.106); bore(1, 0.034, 0.32, 0.5, 0, 0.115); for (let i = 0; i < 4; i++) rod(2, [[0.03, 0.345 + i * 0.032], [0.042, 0.347 + i * 0.032], [0.042, 0.36 + i * 0.032], [0.03, 0.362 + i * 0.032]], 0, 0.115);
        side(1, [[0.11, 0.04], [0.2, 0.04], [0.215, -0.29], [0.13, -0.29]], 0.058); for (let i = 0; i < 4; i++) box(2, 0.062, 0.01, 0.07, 0, -0.06 - i * 0.055, -0.162, 0.03, 0.003); box(1, 0.066, 0.022, 0.1, 0, -0.285, -0.172, 0.03, 0.006);
        grip(0.0); guard(0.03, 0.1); for (const s of [-1, 1]) P[1].push(MK.tube([[s * 0.036, 0.13, 0.08], [s * 0.036, 0.13, 0.3], [s * 0.03, 0.09, 0.325]], 0.01, 5)); side(1, [[-0.345, 0.155], [-0.315, 0.155], [-0.32, 0.0], [-0.35, 0.0]], 0.074);
        rail(-0.03, 0.26, 0.186); box(1, 0.016, 0.03, 0.03, 0, 0.21, -0.24, 0, 0.004); for (const s of [-1, 1]) box(1, 0.012, 0.034, 0.02, s * 0.022, 0.212, 0.02, 0, 0.003); box(3, 0.11, 0.02, 0.3, 0, 0.068, -0.1, 0, 0.004); box(4, 0.012, 0.012, 0.01, 0, 0.226, -0.24, 0, 0.003); box(2, 0.108, 0.05, 0.12, 0, 0.13, -0.22, 0, 0.008); screws([[-0.05, 0.09], [0.27, 0.09]], 0.055);
        mz = [0, 0.115, -0.5]; break;
      case 'shotgun':
        side(0, [[-0.12, 0.03], [-0.13, 0.12], [-0.02, 0.175], [0.28, 0.175], [0.3, 0.04], [0.1, 0.0]], 0.12); for (const s of [-1, 1]) bore(1, 0.036, 0.26, 0.86, s * 0.037, 0.132); box(1, 0.02, 0.016, 0.54, 0, 0.17, -0.56, 0, 0.004); P[4].push(MK.at(MK.ball(0.012, 0.012, 0.012, 6), 0, 0.186, -0.83));
        side(2, [[0.34, 0.09], [0.6, 0.088], [0.61, 0.02], [0.57, -0.02], [0.36, -0.025], [0.33, 0.02]], 0.135, 0, 0.02); for (let i = 0; i < 5; i++) box(1, 0.139, 0.075, 0.01, 0, 0.03, -0.375 - i * 0.045, 0, 0.003); box(1, 0.1, 0.05, 0.04, 0, 0.132, -0.64, 0, 0.008);
        side(0, [[-0.12, 0.115], [-0.12, 0.045], [-0.2, 0.02], [-0.44, -0.07], [-0.47, 0.11], [-0.3, 0.125]], 0.08, 0, 0.02); side(1, [[-0.49, 0.115], [-0.462, 0.113], [-0.435, -0.072], [-0.462, -0.077]], 0.086); grip(0.0); guard(0.03, 0.14); box(3, 0.124, 0.022, 0.28, 0, 0.155, -0.12, 0, 0.004); box(1, 0.012, 0.045, 0.13, 0.061, 0.105, -0.1, 0, 0.004);
        for (let i = 0; i < 4; i++) { P[3].push(MK.at(cyl(0.017, 0.075, 8, 0.003), -0.068, 0.09, -0.01 - i * 0.042)); P[2].push(MK.at(cyl(0.018, 0.02, 8, 0.003), -0.068, 0.045, -0.01 - i * 0.042)); } screws([[0.25, 0.06]], 0.061);
        mz = [0, 0.132, -0.88]; break;
      case 'sniper':
        side(0, [[-0.1, 0.02], [-0.12, 0.14], [-0.02, 0.17], [0.38, 0.165], [0.42, 0.11], [0.4, 0.05], [0.15, 0.03]], 0.096); pipe(1, 0.026, 0.38, 0.98, 0, 0.12); rod(1, [[0.02, 0.96], [0.045, 0.965], [0.045, 1.0], [0.036, 1.01], [0.046, 1.02], [0.046, 1.055], [0.036, 1.065], [0.046, 1.075], [0.046, 1.11], [0.02, 1.12], [0.018, 1.06], [0, 1.06]], 0, 0.12); for (let i = 0; i < 6; i++) rod(1, [[0.024, 0.46 + i * 0.05], [0.031, 0.463 + i * 0.05], [0.031, 0.485 + i * 0.05], [0.024, 0.488 + i * 0.05]], 0, 0.12);
        scope(-0.1, 0.34, 0.285, 0.05); rod(3, [[0, 0.325], [0.054, 0.325], [0.054, 0.336], [0, 0.336]], 0, 0.285); side(0, [[-0.1, 0.13], [-0.1, 0.05], [-0.22, 0.03], [-0.32, -0.06], [-0.53, -0.07], [-0.54, 0.12], [-0.4, 0.135], [-0.36, 0.16], [-0.24, 0.165]], 0.078, 0, 0.018); side(1, [[-0.565, 0.125], [-0.535, 0.125], [-0.53, -0.075], [-0.56, -0.075]], 0.084);
        side(1, [[0.08, 0.035], [0.2, 0.035], [0.19, -0.1], [0.09, -0.1]], 0.058); grip(0.0); guard(0.03, 0.09); box(2, 0.1, 0.02, 0.46, 0, 0.158, -0.15, 0, 0.005); P[1].push(MK.tube([[0.045, 0.13, -0.02], [0.095, 0.115, 0.0], [0.11, 0.08, 0.02]], 0.01, 5), MK.at(MK.ball(0.02, 0.02, 0.02, 7), 0.112, 0.07, 0.025));
        for (const s of [-1, 1]) P[1].push(MK.tube([[s * 0.02, 0.085, -0.6], [s * 0.05, 0.06, -0.42], [s * 0.055, 0.055, -0.3]], 0.009, 5)); screws([[0.36, 0.08], [-0.05, 0.06]], 0.05);
        mz = [0, 0.12, -1.12]; break;
      case 'rail':
        side(0, [[-0.12, 0.03], [-0.14, 0.13], [-0.04, 0.18], [0.36, 0.18], [0.42, 0.13], [0.42, 0.06], [0.2, 0.02]], 0.112); for (const s of [-1, 1]) side(2, [[0.36, 0.09], [0.36, 0.17], [1.1, 0.155], [1.19, 0.13], [1.19, 0.105], [1.1, 0.09]], 0.034, s * 0.055); box(4, 0.02, 0.028, 0.76, 0, 0.125, -0.8, 0, 0.008);
        for (let i = 0; i < 5; i++) { const u = 0.46 + i * 0.14; box(1, 0.16, 0.036, 0.05, 0, 0.185, -u, 0, 0.012); box(1, 0.16, 0.036, 0.05, 0, 0.065, -u, 0, 0.012); for (const s of [-1, 1]) { box(1, 0.024, 0.13, 0.05, s * 0.08, 0.125, -u, 0, 0.008); box(4, 0.01, 0.05, 0.02, s * 0.093, 0.125, -u, 0, 0.004); } }
        scope(-0.08, 0.32, 0.3, 0.05); rod(4, [[0, 0.3], [0.053, 0.3], [0.053, 0.312], [0, 0.312]], 0, 0.3); side(0, [[-0.12, 0.14], [-0.12, 0.05], [-0.26, 0.02], [-0.5, -0.05], [-0.52, 0.12], [-0.4, 0.15]], 0.084, 0, 0.018); side(1, [[-0.545, 0.125], [-0.515, 0.125], [-0.495, -0.055], [-0.525, -0.055]], 0.09); grip(0.0); guard(0.03, 0.12);
        P[1].push(MK.at(cyl(0.055, 0.2, 14, 0.014), 0, 0.005, -0.24, PI / 2)); P[4].push(MK.at(cyl(0.058, 0.03, 14, 0.008), 0, 0.005, -0.2, PI / 2), MK.at(cyl(0.058, 0.03, 14, 0.008), 0, 0.005, -0.28, PI / 2)); box(3, 0.116, 0.022, 0.4, 0, 0.165, -0.12, 0, 0.005); for (const s of [-1, 1]) P[1].push(MK.tube([[s * 0.05, 0.02, -0.3], [s * 0.075, 0.04, -0.38], [s * 0.07, 0.07, -0.44]], 0.011, 5));
        mz = [0, 0.12, -1.2]; break;
      case 'heavy': {
        side(0, [[-0.26, 0.0], [-0.25, 0.17], [-0.16, 0.215], [0.2, 0.215], [0.25, 0.17], [0.25, -0.02], [0.16, -0.06], [-0.2, -0.06]], 0.23, 0, 0.03); for (const s of [-1, 1]) { side(1, [[-0.2, 0.0], [-0.18, 0.13], [0.16, 0.13], [0.18, 0.0]], 0.012, s * 0.118); for (let i = 0; i < 5; i++) box(1, 0.02, 0.08, 0.018, s * 0.122, 0.065, 0.1 - i * 0.05, 0.3, 0.004); }
        box(3, 0.236, 0.026, 0.36, 0, 0.175, 0.0, 0, 0.006); P[1].push(MK.tube([[0, 0.2, 0.13], [0, 0.31, 0.11], [0, 0.325, 0], [0, 0.31, -0.11], [0, 0.2, -0.13]], 0.02, 7)); box(1, 0.05, 0.05, 0.14, 0, 0.322, 0, 0, 0.014);
        P[2].push(MK.at(cyl(0.12, 0.17, seg, 0.02), 0.2, -0.02, 0.05, 0, 0, PI / 2)); P[1].push(MK.at(cyl(0.124, 0.03, seg, 0.008), 0.24, -0.02, 0.05, 0, 0, PI / 2), MK.at(cyl(0.05, 0.02, 10, 0.006), 0.292, -0.02, 0.05, 0, 0, PI / 2)); P[3].push(MK.tube([[0.18, 0.09, 0.02], [0.17, 0.16, -0.02], [0.12, 0.17, -0.06]], 0.022, 6)); rod(1, [[0, 0.24], [0.13, 0.24], [0.13, 0.27], [0.1, 0.285], [0, 0.285]], 0, 0.08); grip(0.02); guard(0.02, 0.13);
        const c6 = (i) => [Math.cos(i / 6 * PI * 2) * 0.072, Math.sin(i / 6 * PI * 2) * 0.072]; for (let i = 0; i < 6; i++) { const [x, y] = c6(i); bore(1, 0.026, 0.0, 0.56, x, y, S); } for (const [u, t, k] of [[0.08, 0.05, 1], [0.3, 0.035, 2], [0.48, 0.04, 2]]) rod(k, [[0.02, u], [0.112, u], [0.118, u + 0.008], [0.118, u + t - 0.008], [0.112, u + t], [0.02, u + t]], 0, 0, S); pipe(1, 0.02, 0, 0.5, 0, 0, S); rod(4, [[0.11, 0.34], [0.121, 0.342], [0.121, 0.352], [0.11, 0.354]], 0, 0, S);
        mz = [0, 0.08, -0.82]; break;
      }
      case 'launcher':
        rod(0, [[0.06, -0.34], [0.1, -0.34], [0.108, -0.3], [0.108, 0.54], [0.09, 0.56], [0.09, 0.3]], 0, 0.14); rod(2, [[0.085, 0.52], [0.135, 0.54], [0.142, 0.58], [0.142, 0.68], [0.13, 0.7], [0.1, 0.7], [0.095, 0.62], [0, 0.6]], 0, 0.14); rod(1, [[0.05, -0.3], [0.115, -0.31], [0.13, -0.35], [0.14, -0.4], [0.12, -0.4], [0.06, -0.33], [0, -0.33]], 0, 0.14);
        rod(3, [[0, 0.6], [0.04, 0.6], [0.075, 0.625], [0.055, 0.665], [0.02, 0.69], [0, 0.692]], 0, 0.14); for (const u of [-0.2, 0.05, 0.4]) rod(1, [[0.1, u], [0.118, u + 0.004], [0.118, u + 0.04], [0.1, u + 0.044]], 0, 0.14); grip(0.0); guard(0.02, 0.12); side(1, [[0.35, 0.05], [0.43, 0.05], [0.42, -0.12], [0.36, -0.12]], 0.06); for (let i = 0; i < 3; i++) box(2, 0.066, 0.012, 0.062, 0, -0.03 - i * 0.032, -0.39, 0, 0.003);
        box(1, 0.05, 0.05, 0.14, 0, 0.03, -0.02, 0, 0.01); box(1, 0.03, 0.05, 0.1, 0.1, 0.24, -0.2, 0, 0.006); box(1, 0.055, 0.09, 0.13, 0.115, 0.3, -0.2, 0, 0.012); box(4, 0.04, 0.05, 0.006, 0.115, 0.305, -0.132, 0, 0.004); for (const s of [-1, 1]) box(4, 0.012, 0.026, 0.34, s * 0.105, 0.14, -0.23, 0, 0.005); side(1, [[-0.32, 0.05], [-0.18, 0.05], [-0.2, -0.04], [-0.32, -0.05]], 0.07);
        mz = [0, 0.14, -0.72]; break;
      case 'laser':
        side(0, [[-0.14, 0.02], [-0.16, 0.12], [-0.06, 0.19], [0.24, 0.19], [0.36, 0.15], [0.36, 0.05], [0.24, 0.0], [0.0, 0.0]], 0.15, 0, 0.022); P[4].push(MK.at(cyl(0.03, 0.42, 12, 0.012), 0, 0.225, -0.1, PI / 2)); for (const u of [-0.12, 0.1, 0.3]) rod(1, [[0.025, u - 0.02], [0.044, u - 0.018], [0.044, u + 0.018], [0.025, u + 0.02]], 0, 0.225);
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) side(2, [[0.12 + i * 0.05, 0.04], [0.14 + i * 0.05, 0.17], [0.155 + i * 0.05, 0.17], [0.135 + i * 0.05, 0.04]], 0.02, s * 0.085); rod(2, [[0, 0.34], [0.09, 0.35], [0.13, 0.4], [0.135, 0.44], [0.1, 0.46], [0.06, 0.42], [0, 0.41]], 0, 0.1); rod(4, [[0, 0.41], [0.05, 0.42], [0.042, 0.5], [0.024, 0.57], [0, 0.58]], 0, 0.1);
        for (let i = 0; i < 3; i++) { const a = PI / 2 + i * PI * 2 / 3; P[1].push(MK.tube([[Math.cos(a) * 0.11, 0.1 + Math.sin(a) * 0.11, -0.42], [Math.cos(a) * 0.1, 0.1 + Math.sin(a) * 0.1, -0.52], [Math.cos(a) * 0.055, 0.1 + Math.sin(a) * 0.055, -0.59]], 0.013, 5)); } side(0, [[-0.14, 0.13], [-0.13, 0.04], [-0.3, 0.0], [-0.44, -0.03], [-0.46, 0.14], [-0.3, 0.16]], 0.09, 0, 0.02); side(1, [[-0.48, 0.145], [-0.452, 0.145], [-0.435, -0.035], [-0.465, -0.035]], 0.096); grip(0.0); guard(0.03, 0.13); box(3, 0.156, 0.024, 0.34, 0, 0.03, -0.1, 0, 0.006); P[1].push(MK.at(cyl(0.05, 0.13, 12, 0.012), 0, -0.03, -0.22, PI / 2)); P[4].push(MK.at(cyl(0.053, 0.024, 12, 0.006), 0, -0.03, -0.22, PI / 2));
        mz = [0, 0.1, -0.6]; break;
      case 'plasma':
        side(0, [[-0.13, 0.03], [-0.15, 0.13], [-0.05, 0.195], [0.26, 0.195], [0.34, 0.15], [0.34, 0.05], [0.22, 0.0], [0.02, 0.0]], 0.13, 0, 0.02); P[4].push(MK.at(MK.ball(0.075, 0.062, 0.075, hi ? 14 : 9), 0, 0.055, 0.0)); for (const s of [-1, 1]) { rod(1, [[0.05, -0.012], [0.074, -0.01], [0.074, 0.01], [0.05, 0.012]], 0, 0); P[1].pop(); P[1].push(MK.at(MK.turn([[0.055, -0.012], [0.084, -0.01], [0.084, 0.01], [0.055, 0.012]], seg), s * 0.064, 0.055, 0, 0, 0, PI / 2)); }
        rod(2, [[0, 0.32], [0.075, 0.33], [0.105, 0.37], [0.105, 0.52], [0.085, 0.55], [0.05, 0.555], [0, 0.55]], 0, 0.1); for (let i = 0; i < 3; i++) rod(4, [[0.095, 0.385 + i * 0.05], [0.111, 0.388 + i * 0.05], [0.111, 0.402 + i * 0.05], [0.095, 0.405 + i * 0.05]], 0, 0.1); bore(1, 0.048, 0.52, 0.66, 0, 0.1); rod(4, [[0, 0.6], [0.026, 0.6], [0.02, 0.645], [0, 0.65]], 0, 0.1);
        side(0, [[-0.13, 0.13], [-0.13, 0.04], [-0.28, 0.0], [-0.41, -0.03], [-0.43, 0.13], [-0.3, 0.15]], 0.084, 0, 0.018); side(1, [[-0.455, 0.135], [-0.425, 0.135], [-0.405, -0.035], [-0.435, -0.035]], 0.09); grip(0.0); guard(0.03, 0.12); box(3, 0.1, 0.022, 0.26, 0, 0.198, -0.1, 0, 0.006); for (const s of [-1, 1]) P[1].push(MK.tube([[s * 0.066, 0.1, 0.04], [s * 0.085, 0.13, -0.1], [s * 0.08, 0.12, -0.32]], 0.012, 5)); box(1, 0.06, 0.04, 0.05, 0, 0.215, -0.24, 0, 0.008); box(4, 0.02, 0.02, 0.01, 0, 0.225, -0.212, 0, 0.004); screws([[0.3, 0.09]], 0.066);
        mz = [0, 0.1, -0.67]; break;
    }
    if (r >= 3) for (const s of [-1, 1]) side(3, [[-0.04, 0.05], [0.0, 0.075], [0.1, 0.075], [0.06, 0.05]], 0.012, s * (type === 'heavy' ? 0.128 : type === 'laser' ? 0.082 : 0.068), 0.003);   // a badge on Legendary and up
    if (r >= 4) for (const s of [-1, 1]) side(5, [[-0.12, 0.035], [0.16, 0.05], [0.24, 0.02], [0.02, 0.0]], 0.014, s * (type === 'heavy' ? 0.13 : 0.082), 0.004);   // Mythic: glowing fins
    return { P, S, muzzle: mz };
  }
  const gunCache = new Map();
  const FIN = [{ r: 0.42, m: 0.35 }, { r: 0.5, m: 0.55 }, { r: 0.32, m: 0.5 }];
  // a picture for the Locker's gun skins needs somewhere to go: seen from the side, 0.3 m of gun to one repeat
  function sideUV(g) { const P = g.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getZ(i) / 0.3; uv[i * 2 + 1] = (P.getY(i) + P.getX(i) * 0.6) / 0.3; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
  function gun(def, rarity, o) {
    o = o || {}; const skin = o.skin || null, key = def.id + ':' + def.r + ':' + def.c.join() + (skin ? ':s' : '') + (o.show ? '' : ':p'); let c = gunCache.get(key);
    if (!c) {   // (in other people's hands a gun is never close enough for the fine one)
      const was = hi; hi = was && !!o.show;
      const { P, S, muzzle } = gunParts(def.type, def.r), glowing = def.r >= 2 || GLOWING.includes(def.type), gcol = glowing ? (def.r >= 3 ? def.c[2] : rarity) : def.c[2], G = [], sk = [null, null, null], sp = [];
      const fin = (k, g) => { if (k < 3) return dim(paint(g, def.c[k], FIN[k]), (x, y, z, nx, ny) => 0.9 + 0.1 * ny); if (k === 3) return paint(g, rarity, def.r >= 2 ? { r: 0.35, e: 1.1 } : { r: 0.3, m: 0.2, e: 0.15 }); if (k === 5) return paint(g, rarity, { r: 0.4, e: 1.8 }); return paint(g, glowing ? light(gcol, 0.2) : gcol, glowing ? { r: 0.3, e: 1.7 } : { r: 0.3, m: 0.2, e: 0.25 }); };
      P.forEach((list, k) => { if (!list.length) return; if (skin && k < 3) sk[k] = sideUV(MK.join(list.map((g) => paint(g, '#ffffff', FIN[k])))); else for (const g of list) G.push(fin(k, g)); }); for (const [k, g] of S) sp.push(fin(k, g));
      c = { geo: MK.join(G), sk, spin: sp.length ? MK.join(sp) : null, muzzle }; gunCache.set(key, c); hi = was;
    }
    const grp = new THREE.Group(), mat = o.show ? gunShow : gunGame; grp.add(new THREE.Mesh(c.geo, mat)); if (skin) c.sk.forEach((g, k) => { if (g) grp.add(new THREE.Mesh(g, [skin.body, skin.dark, skin.trim][k])); });
    if (c.spin) { const s = new THREE.Group(); s.position.set(0, 0.08, -0.25); s.add(new THREE.Mesh(c.spin, mat)); grp.add(s); grp.userData.spinner = s; }
    grp.userData.muzzle = new V3(...c.muzzle); return grp;
  }

  // =====================================================================
  //  The player's own hands on the gun (drawn at half the gun's size, like the gun)
  // =====================================================================
  function hands(look, type, wear) {
    const O = wear && wear.outfit, W = sleeves(look, O), G = [], h = HOLD[type] || HOLD.ar, two = type === 'pistol' || type === 'blaster', skin = W.glove || look.skin, so = W.glove ? { r: 0.7 } : SKIN;
    const one = (p, el, s, up) => { const at = (t) => p.map((v, i) => lerp(v, el[i], t)), F = []; fist(F, [0, 0, 0], 0.92, skin, so, s, up); for (const g of F) G.push(MK.at(g, p[0], p[1], p[2], 0, 0, 0));
      if (W.long) G.push(bar(at(0.17), at(0.27), 0.185, 0.185, dark(W.low, 0.25), CLOTH, 0.03), dim(bar(at(0.24), at(1), 0.195, 0.2, W.low, CLOTH, 0.05), (x, y, z, nx, ny) => 0.8 + 0.2 * ny)); else G.push(dim(bar(at(0.08), at(1), 0.15, 0.155, look.skin, SKIN, 0.05), (x, y, z, nx, ny) => 0.86 + 0.14 * ny), bar(at(0.22), at(0.31), 0.172, 0.177, W.glove ? '#262b38' : look.gearColor, RUBBER, 0.02)); };
    one([0, -0.075, 0.045], [0.2, -0.42, 0.95], 1, false);
    if (two) one([-0.06, -0.1, 0.03], [-0.62, -0.5, 0.75], -1, false); else one([h[0] - 0.01, h[1] - 0.07, h[2]], [-0.72, -0.62, h[2] + 0.85], -1, true);
    const g = MK.join(G); g.scale(0.5, 0.5, 0.5); const m = new THREE.Mesh(g, gunShow); return m;
  }

  // =====================================================================
  //  The flag and the storm core
  // =====================================================================
  const flagT = { value: 0 };
  function flag(colour) {
    const g = new THREE.Group(), G = [paint(MK.at(MK.turn([[0, 0], [0.06, 0], [0.06, 0.06], [0.036, 0.09], [0.034, 2.5], [0.046, 2.52], [0.046, 2.56], [0, 2.57]], hi ? 12 : 8), 0, 0, 0), '#cfd6e6', STEEL), paint(MK.at(MK.turn([[0, 0.2], [0.05, 0.16], [0.085, 0.08], [0.05, 0.02], [0, 0]], 4, { crease: 10 }), 0, 2.57, 0), light(colour, 0.35), { r: 0.25, e: 1.3 }), paint(MK.at(cyl(0.022, 1.16, 8, 0.006), 0.55, 2.5, 0, 0, 0, PI / 2), '#cfd6e6', STEEL)];
    for (const y of [0.55, 0.72]) G.push(paint(MK.at(cyl(0.05, 0.1, 10, 0.012), 0, y, 0), '#20242f', RUBBER));
    const mat = make({ env: 0.8, keep: true }, false); g.add(new THREE.Mesh(MK.join(G), mat));
    // the cloth: hung from the bar, notched at the foot, rippling in the wind
    const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = colour; x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(0, 6, 128, 7); x.save(); x.translate(64, 62); x.scale(0.85, 0.85); EMBLEM[0](x); x.restore(); const q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(0,0,30,.35)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const pg = new THREE.PlaneGeometry(1.05, 1.2, 12, 10), P = pg.attributes.position; for (let i = 0; i < P.count; i++) { const v = (0.6 - P.getY(i)) / 1.2; P.setY(i, P.getY(i) + (v > 0.95 ? (0.5 - Math.abs(P.getX(i)) / 1.05) * 0.4 : 0)); } pg.translate(0.55, 1.89, 0);
    const cm = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, fog: false }); cm.onBeforeCompile = (s) => { s.uniforms.uT = flagT; s.vertexShader = 'uniform float uT; varying float vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float fh = (2.49 - position.y) / 1.2; float fw = sin(position.x * 5.5 - uT * 5.0 + fh * 2.4) * 0.1 * fh + sin(position.x * 2.0 + uT * 3.1) * 0.05 * fh; transformed.z += fw; vS = 0.86 + cos(position.x * 5.5 - uT * 5.0 + fh * 2.4) * 0.22 * fh;'); s.fragmentShader = 'varying float vS;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= vS * 1.05;'); };
    const cloth = new THREE.Mesh(pg, cm); g.add(cloth); g.userData.cloth = cloth;
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPic, color: colour, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.55 })); gl.scale.set(3.4, 3.4, 1); gl.position.set(0.3, 1.9, 0); g.add(gl); return g;
  }
  function core() {
    const g = new THREE.Group(), mat = make({ env: 1, keep: true }, false), Y = '#ffd84a';
    const cube = new THREE.Group(), C = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const [x, y, z, w, h, d] of [[0, a, b, 0.7, 0.09, 0.09], [a, 0, b, 0.09, 0.7, 0.09], [a, b, 0, 0.09, 0.09, 0.7]]) C.push(B(w, h, d, x * 0.32, y * 0.32, z * 0.32, '#3a3f55', { r: 0.3, m: 0.8 }, 0.02)); for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) C.push(B(0.15, 0.15, 0.15, a * 0.32, b * 0.32, c * 0.32, Y, { r: 0.25, m: 0.5, e: 0.5 }, 0.035)); C.push(B(0.5, 0.5, 0.5, 0, 0, 0, light(Y, 0.35), { r: 0.15, e: 1.9 }, 0.07)); cube.add(new THREE.Mesh(MK.join(C), mat)); g.add(cube);
    const ring = (r, rx) => { const G = [paint(MK.at(MK.turn([[r - 0.02, -0.03], [r + 0.02, -0.03], [r + 0.02, 0.03], [r - 0.02, 0.03], [r - 0.02, -0.03]], hi ? 36 : 20), 0, 0, 0), '#cfd6e6', STEEL)]; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; G.push(B(0.12, 0.09, 0.07, Math.cos(a) * r, 0, Math.sin(a) * r, Y, { r: 0.3, e: 1.5 }, 0.02, 0, -a)); } const m = new THREE.Mesh(MK.join(G), mat); m.rotation.x = rx; return m; };
    const r1 = ring(0.68, 0.5), r2 = ring(0.82, -0.7); g.add(r1, r2);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPic, color: 0xffd21f, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); halo.scale.set(4.2, 4.2, 1); g.add(halo);
    // the beam: an open tube of light, brighter at its edges and fading as it climbs
    const bg = new THREE.CylinderGeometry(0.42, 0.42, 60, hi ? 20 : 12, 1, true), beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: flagT }, vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); vY = position.y + 30.0; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec3 vN, vV; varying float vY; uniform float uT; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = (0.1 + 0.5 * f * f) * exp(-vY * 0.045) * (0.8 + 0.2 * sin(vY * 1.6 - uT * 9.0)); gl_FragColor = vec4(vec3(1.0, 0.76, 0.2) * a, 1.0); }' })); beam.position.y = 30; g.add(beam);
    return { group: g, cube, rings: [r1, r2] };
  }
  // one small piece in each material a match uses, so index.html can have the shaders made ready while the menu is up
  function warm() {
    const g = new THREE.Group(), f = fighter({ skin: '#ffffff', hair: '#000000', shirt: '#ffffff', shirt2: '#ffffff', pants: '#ffffff', shoes: '#ffffff', eyes: '#000000', gear: 0, gearColor: '#ffffff', shirtStyle: 0 }, null, false, true), dot = document.createElement('canvas'); dot.width = dot.height = 1;
    const bit = () => { const b = paint(MK.cube(0.01, 0.01, 0.01, 0), '#ffffff', CLOTH); b.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(48), 2)); return MK.join([b]); }, map = new THREE.CanvasTexture(dot); map.colorSpace = THREE.SRGBColorSpace;
    f.legs.concat(f.torso).forEach((o, i) => { const m = o.children.find((x) => x.isMesh); m.material.map = map; m.geometry = i < 2 ? kneeMorph(bit()) : bit(); m.updateMorphTargets(); g.add(m); });
    const b = paint(MK.cube(0.01, 0.01, 0.01, 0), '#ffffff', CLOTH); g.add(new THREE.Mesh(b, gunGame)); const own = new THREE.Mesh(b, gunShow); return { group: g, own };
  }
  function face(look, size, patch) { const c = cv(size, size); drawFace(c.getContext('2d'), size, look, patch); return c; }
  return { fighter, gun, hands, flag, core, face, warm, GS, time: flagT, gunShow, HOLD };
};
