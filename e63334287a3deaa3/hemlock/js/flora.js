/*
 * Starving Trials: what the leaves of the forest are made of (world.js grows the trees and bushes with it, cover.js the
 * ferns, herbs and grass).
 *
 * A crown is a darker, lumpy middle (world.js: oakGeo and the others) covered in sprays: flat cards, each a picture of
 * a twig with its leaves, standing out of the crown at all angles, so its edge against the sky is leaves and the light
 * catches one spray and not the next. Every spray comes from one picture, painted here the first time it is asked for
 * (Flora.sheet), sixteen squares of it, some used in pairs one above the other:
 *
 *     oak, oak, birch, birch
 *     bush, bush, fern, grass
 *     bough, bough, a whole pine seen from far off, fallen leaves    (the first three go on down into the row below)
 *       "      "      "                             , a woodland herb
 *
 * The picture is not in the leaves' own colours: red is how light a spot is, green how far it is turned toward yellow
 * (all the way up: wood), and blue is where there is leaf at all. The colour comes from the corners of the card and
 * from each tree's own tint, so one oak spray does for every oak, and a burnt one goes black with its tree. It also
 * means nothing in the picture is see-through, so there is no pale rim round the leaves when it is drawn small.
 *
 *   Flora.sheet()                       the picture, as a texture
 *   Flora.CARD_GLSL                     float cardCut(...), vec3 cardTone(...): reading it in a shader
 *   new Flora.Cards()                   a list of cards; .put(...) adds one, .addTo(geometry) joins them to a shape
 *   Flora.crown(cards, blobs, o)        cards all over the outside of a few balls
 *   Flora.boughs(cards, o)              a pine's branches, tier on tier
 */
(function () {
  'use strict';
  const HK = window.HK, clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth;
  const F = HK.Flora = {};
  const TAU = Math.PI * 2;
  // the squares: [column, row, how many rows tall]
  const TILE = F.TILE = { oak: [[0, 0, 1], [1, 0, 1]], birch: [[2, 0, 1], [3, 0, 1]], bush: [[0, 1, 1], [1, 1, 1]], fern: [[2, 1, 1]], grass: [[3, 1, 1]], bough: [[0, 2, 2], [1, 2, 2]], pine: [[2, 2, 2]], litter: [[3, 2, 1]], herb: [[3, 3, 1]] };
  // a square's corner in the texture and its size: [u, v (its foot), width, height], kept a little inside its edges
  F.rect = function (name, i) {
    const t = TILE[name], q = t[(i || 0) % t.length], p = 0.004;
    return [q[0] / 4 + p, 1 - (q[1] + q[2]) / 4 + p, 0.25 - 2 * p, q[2] / 4 - 2 * p];
  };

  // ------------------------------------------------------------------ the picture
  const ink = (light, warm) => 'rgb(' + Math.round(clamp(light, 0, 1) * 255) + ',' + Math.round(clamp(warm, 0, 0.86) * 255) + ',255)';
  const WOOD = light => 'rgb(' + Math.round(light * 255) + ',255,255)';
  // half a leaf's width at t of the way along it (0 its stalk, 1 its tip), as a share of its widest
  const SHAPE = {
    oak: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.8) * (0.76 + 0.24 * Math.cos(t * TAU * 3.6 + 0.6)),
    birch: t => t < 0.24 ? Math.pow(t / 0.24, 0.6) : Math.pow(1 - (t - 0.24) / 0.76, 0.86),
    hazel: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.62) * (1 - 0.12 * t),
    herb: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.9)
  };
  // one leaf from its stalk at (x, y), len long toward `a`, folded along its middle: one half catches more light
  function leaf(c, kind, x, y, a, len, wide, light, warm) {
    const f = SHAPE[kind], N = 14, ca = Math.cos(a), sa = Math.sin(a), at = (t, s) => { const w = f(t) * wide * len * s; return [x + ca * t * len - sa * w, y + sa * t * len + ca * w]; };
    const half = (s, k) => {
      c.beginPath(); c.moveTo(x, y);
      for (let i = 1; i <= N; i++) { const p = at(i / N, s); c.lineTo(p[0], p[1]); }
      c.closePath(); c.fillStyle = ink(light * k, warm); c.fill();
    };
    // (the dark line round it keeps one leaf apart from the next once they are piled up)
    c.beginPath(); c.moveTo(x, y);
    for (let i = 1; i <= N; i++) { const p = at(i / N, 1); c.lineTo(p[0], p[1]); }
    for (let i = N - 1; i > 0; i--) { const p = at(i / N, -1); c.lineTo(p[0], p[1]); }
    c.closePath(); c.lineWidth = len * 0.075; c.strokeStyle = ink(light * 0.45, warm * 0.6); c.stroke();
    half(1, 1.1); half(-1, 0.86);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + ca * len * 0.93, y + sa * len * 0.93); c.lineWidth = len * 0.035; c.strokeStyle = ink(light * 1.35, warm + 0.12); c.stroke();
    if (len > 26) {
      c.lineWidth = len * 0.016; c.strokeStyle = ink(light * 1.22, warm + 0.08); c.beginPath();
      for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const t = i * 0.17, p = at(Math.min(t + 0.16, 0.95), s * 0.78); c.moveTo(x + ca * t * len, y + sa * t * len); c.lineTo(p[0], p[1]); }
      c.stroke();
    }
  }
  function twig(c, pts, w, light) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = WOOD(light); c.stroke();
  }
  // a spray of a broad-leaved tree: twigs forking out from the middle, leaves on them all pointing more or less outward,
  // the lowest and outermost first (and darkest), so the nearer ones lie over them
  function spray(c, S, r, o) {
    const M = S / 2, list = [];
    for (let i = 0; i < o.twigs; i++) {
      const a = i / o.twigs * TAU + r() * 0.8, l = S * (0.22 + 0.14 * r()), b = a + (r() - 0.5) * 0.9;
      twig(c, [M, M, M + Math.cos(a) * l * 0.55, M + Math.sin(a) * l * 0.55, M + Math.cos(b) * l, M + Math.sin(b) * l], S * 0.008, 0.32);
    }
    for (let i = 0; i < o.n; i++) {
      // (even over the square, thinning out toward a ragged edge)
      const a = i * 2.39996 + r() * 0.5, d = Math.sqrt((i + 0.5) / o.n) * S * (0.36 + 0.03 * Math.sin(a * 3 + o.k) + 0.025 * Math.sin(a * 5 + o.k * 2));
      list.push([d, a]);
    }
    list.reverse();
    for (const [d, a] of list) {
      const len = S * o.len * (0.75 + 0.5 * r()), dir = a + (r() - 0.5) * 1.7 + (o.hang || 0) * Math.sin(Math.PI / 2 - a) * 0.8, k = d / (S * 0.4);
      const x = M + Math.cos(a) * d - Math.cos(dir) * len * 0.35, y = M + Math.sin(a) * d - Math.sin(dir) * len * 0.35;
      leaf(c, o.kind, x, y, dir, len, o.wide * (0.85 + 0.3 * r()), (0.29 + 0.4 * r()) * lerp(1.15, 0.8, clamp(k, 0, 1)), 0.1 + 0.5 * r() * r());
    }
  }
  // needles along a line, combed forward toward its tip
  function needles(c, x0, y0, x1, y1, len, step, r, light) {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), n = Math.max(3, Math.round(L / step));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), l = len * (1 - 0.45 * t) * (0.8 + 0.4 * r());
      for (const s of [-1, 1]) {
        const b = a + s * (0.62 + 0.35 * r()) * (1 - 0.35 * t);
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l);
        c.strokeStyle = ink(light * (0.7 + 0.6 * r()), 0.05 + 0.35 * r()); c.stroke();
      }
    }
  }
  // a pine's bough from its foot at the bottom of the square to its tip at the top, w by h: side branches down both
  // sides, shorter toward the tip, all of them needled
  function bough(c, w, h, r) {
    const mid = w / 2, x = t => mid + Math.sin(t * 2.4) * w * 0.02;
    c.lineCap = 'round';
    const rows = 13;
    for (const pass of [0.5, 1]) {
      c.lineWidth = w * (pass < 1 ? 0.014 : 0.009);
      for (let i = 0; i < rows; i++) {
        const t = 0.03 + i / rows * 0.86, y = h * (1 - t), reach = w * 0.45 * Math.pow(1 - t, 0.62) * (0.45 + 0.55 * smooth(0, 0.2, t));
        for (const s of [-1, 1]) {
          const q = reach * (0.8 + 0.3 * r()), a = 0.72 + 0.2 * r(), ex = x(t) + s * q * Math.cos(a - 0.35), ey = y - q * Math.sin(a);
          if (pass === 1) twig(c, [x(t), y, ex, ey], w * 0.007, 0.26);
          c.lineWidth = w * (pass < 1 ? 0.014 : 0.009);
          needles(c, x(t), y, ex, ey, w * (pass < 1 ? 0.085 : 0.068), w * 0.017, r, pass < 1 ? 0.24 : 0.46);
        }
      }
      needles(c, mid, h * 0.98, x(1), h * 0.03, w * 0.07, w * 0.016, r, pass < 1 ? 0.24 : 0.5);
      if (pass < 1) twig(c, [mid, h, x(0.4), h * 0.6, x(0.85), h * 0.15], w * 0.018, 0.24);
    }
  }
  // a whole pine from far off: tiers of drooping branches with sky between their ends, darker underneath each
  function farPine(c, w, h, r) {
    const mid = w / 2;
    c.fillStyle = WOOD(0.22); c.fillRect(mid - w * 0.016, h * 0.4, w * 0.032, h * 0.6);
    const T = 15;
    for (let i = T - 1; i >= 0; i--) {
      const t = i / (T - 1), y = h * (0.05 + 0.80 * t), R = w * (0.05 + 0.43 * Math.pow(t, 0.85)) * (0.9 + 0.2 * r()), n = 7 + Math.round(t * 10);
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n * 2 - 1 + (r() - 0.5) * 0.12, l = Math.abs(u), ex = mid + u * R, ey = y + h * (0.075 * (1 - 0.35 * l) + 0.02 * r());
        const wd = w * 0.05 * (1.1 - 0.4 * l);
        // (each branch a drooping lick of green, pale along its top)
        c.beginPath(); c.moveTo(mid + u * R * 0.12, y - h * 0.03); c.quadraticCurveTo(mid + u * R * 0.75, y - h * 0.004 - wd, ex, ey); c.quadraticCurveTo(mid + u * R * 0.55, y + h * 0.05 + wd * 0.6, mid + u * R * 0.12, y + h * 0.04); c.closePath();
        const g = c.createLinearGradient(0, y - h * 0.03, 0, y + h * 0.07), li = 0.34 + 0.2 * r();
        g.addColorStop(0, ink(li * 1.35, 0.3)); g.addColorStop(0.5, ink(li * 0.85, 0.12)); g.addColorStop(1, ink(li * 0.4, 0.02));
        c.fillStyle = g; c.fill();
      }
    }
    c.lineWidth = w * 0.02; c.strokeStyle = ink(0.5, 0.2); c.beginPath(); c.moveTo(mid, h * 0.012); c.lineTo(mid, h * 0.09); c.stroke();
  }
  // a fern's frond from the bottom of the square to the top
  function frond(c, S, r) {
    const mid = S / 2; twig(c, [mid, S, mid, S * 0.04], S * 0.012, 0.42);
    for (let i = 0; i < 17; i++) {
      const t = 0.08 + i / 17 * 0.9, y = S * (1 - t), q = S * 0.46 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.8), h = S * 0.034;
      for (const s of [-1, 1]) {
        const light = 0.42 + 0.2 * r();
        for (let k = 0; k < 9; k++) {
          const u = k / 9, px = mid + s * q * u, py = y - q * u * 0.34, l = h * (1.5 - 1.1 * u) * 1.15;
          c.beginPath(); c.ellipse(px, py - l * 0.55, S * 0.011 * (1.5 - u), l, s * 0.45, 0, TAU); c.fillStyle = ink(light * (1.05 + 0.15 * r()), 0.24 + 0.2 * r()); c.fill();
          c.beginPath(); c.ellipse(px, py + l * 0.5, S * 0.011 * (1.5 - u), l * 0.85, -s * 0.45, 0, TAU); c.fillStyle = ink(light * 0.8, 0.14); c.fill();
        }
        c.beginPath(); c.moveTo(mid, y); c.lineTo(mid + s * q, y - q * 0.34); c.lineWidth = S * 0.005; c.strokeStyle = ink(light * 1.3, 0.4); c.stroke();
      }
    }
  }
  // a tuft of grass standing on the bottom of the square: dark at the root, light at the tips
  function tuft(c, S, r) {
    for (let i = 0; i < 52; i++) {
      const k = i / 52, x = S * (0.5 + (r() - 0.5) * 0.74), h = S * (0.4 + 0.55 * r()) * lerp(1, 0.75, k), lean = (x - S / 2) * (0.2 + 0.5 * r()) + (r() - 0.5) * S * 0.3, w = S * (0.009 + 0.008 * r());
      const g = c.createLinearGradient(0, S, 0, S - h), li = 0.4 + 0.22 * r(), wm = 0.15 + 0.5 * r() * r();
      g.addColorStop(0, ink(li * 0.55, wm * 0.4)); g.addColorStop(0.5, ink(li, wm)); g.addColorStop(1, ink(li * 1.28, wm + 0.2));
      const tx = clamp(x + lean, S * 0.03, S * 0.97);
      c.beginPath(); c.moveTo(x - w, S); c.quadraticCurveTo(x - w * 0.8, S - h * 0.6, tx, S - h); c.quadraticCurveTo(x + w * 1.3, S - h * 0.55, x + w, S); c.closePath(); c.fillStyle = g; c.fill();
    }
  }
  // what lies on the forest floor: fallen leaves of all sorts, twigs and needles, with ground showing between
  function litter(c, S, r) {
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * S * 0.4, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, b = r() * TAU, l = S * (0.03 + 0.09 * r()); twig(c, [x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, x + Math.cos(b + 0.3) * l * 1.6, y + Math.sin(b + 0.3) * l * 1.6], S * (0.004 + 0.006 * r()), 0.2 + 0.2 * r()); }
    for (let i = 0; i < 74; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * S * 0.42, len = S * (0.055 + 0.05 * r()), k = r();
      leaf(c, k < 0.55 ? 'oak' : k < 0.85 ? 'birch' : 'hazel', S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, r() * TAU, len, 0.3 + 0.1 * r(), 0.25 + 0.42 * r(), 0.15 + 0.7 * r());
    }
  }
  // a woodland herb seen from the side: stalks with pairs of broad leaves
  function herb(c, S, r) {
    for (let i = 0; i < 7; i++) {
      const x = S * (0.24 + 0.52 * (i + 0.5) / 7), h = S * (0.5 + 0.4 * r()), lean = (x - S / 2) * 0.55;
      twig(c, [S * 0.5 + (x - S * 0.5) * 0.35, S, x, S - h * 0.5, x + lean, S - h], S * 0.012, 0.42);
      for (let k = 1; k < 5; k++) {
        const t = k / 4.3, px = lerp(S * 0.5 + (x - S * 0.5) * 0.35, x + lean, t), py = S - h * t, l = S * 0.17 * (1.15 - 0.5 * t) * (0.8 + 0.4 * r());
        for (const s of [-1, 1]) leaf(c, 'herb', px, py, s > 0 ? -0.35 + 0.5 * r() : Math.PI + 0.35 - 0.5 * r(), l, 0.27, (0.36 + 0.24 * r()) * (0.75 + 0.4 * t), 0.1 + 0.4 * r());
      }
      leaf(c, 'herb', x + lean, S - h + S * 0.02, -Math.PI / 2 + (r() - 0.5) * 0.6, S * 0.11, 0.3, 0.6, 0.35);
    }
  }
  let tex = null;
  F.size = 2048;       // (halved on Fast, if that is the setting when the forest is first built: world.js)
  F.sheet = function () {
    if (tex) return tex;
    const N = F.size, S = N / 4, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const c = cv.getContext('2d', { alpha: false }), r = HK.rng(90210);
    c.fillStyle = 'rgb(96,40,0)'; c.fillRect(0, 0, N, N);
    const at = (name, i, fn) => {
      const [x, y, h] = TILE[name][i], p = S * 0.012;
      c.save(); c.beginPath(); c.rect(x * S + p, y * S + p, S - 2 * p, h * S - 2 * p); c.clip(); c.translate(x * S, y * S); fn(); c.restore();
    };
    for (let i = 0; i < 2; i++) {
      at('oak', i, () => spray(c, S, r, { n: 74, twigs: 6, len: 0.165, wide: 0.29, kind: 'oak', k: i * 2 + 1 }));
      at('birch', i, () => spray(c, S, r, { n: 104, twigs: 7, len: 0.105, wide: 0.36, kind: 'birch', hang: 1, k: i * 2 + 2 }));
      at('bush', i, () => spray(c, S, r, { n: 62, twigs: 5, len: 0.17, wide: 0.37, kind: 'hazel', k: i * 2 + 3 }));
      at('bough', i, () => bough(c, S, S * 2, r));
    }
    at('fern', 0, () => frond(c, S, r)); at('grass', 0, () => tuft(c, S, r)); at('pine', 0, () => farPine(c, S, S * 2, r)); at('litter', 0, () => litter(c, S, r)); at('herb', 0, () => herb(c, S, r));
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    F.sheetU.value = tex; F.sizeU.value = N;
    return tex;
  };
  // (how carefully the picture is read where it lies at a slant: 4, or 1 on Fast)
  F.sharp = function (n) { const t = F.sheetU.value; if (t && t.anisotropy !== n) { t.anisotropy = n; t.needsUpdate = true; } };
  F.sheetU = { value: null }; F.sizeU = { value: 2048 }; F.softU = { value: 0 };
  /* Reading it. t is the picture's value, uv where. cardCut: how much of the pixel the leaf covers. A leaf's edge is made
     sharp again however near it is seen, and small in the distance the picture's holes would close to nothing (each step
     down averages a leaf with the gap beside it), so it is held up a little more for each step. With several samples to a
     pixel (Balanced and Pretty) the edge is shared out between them (uCardSoft 1: the material's alphaToCoverage);
     otherwise it is there or not. cardTone: the colour, from the card's own. */
  F.CARD_GLSL = [
    'uniform sampler2D uCards; uniform float uCardPx; uniform float uCardSoft;',
    'float cardCut(vec3 t, vec2 uv) {',
    '  vec2 dx = dFdx(uv) * uCardPx, dy = dFdy(uv) * uCardPx;',
    '  float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))) - 0.5), a = t.b * (1.0 + 0.2 * lod);',
    '  return clamp((a - 0.5) / max(fwidth(a), 1e-3) + 0.5, 0.0, 1.0);',
    '}',
    'vec3 cardTone(vec3 c, vec3 t) {',
    '  vec3 g = c * (t.r * 2.05) * mix(vec3(0.9, 1.0, 1.02), vec3(1.42, 1.1, 0.5), t.g);',
    '  return mix(g, vec3(0.17, 0.115, 0.075) * (0.4 + 2.0 * t.r) * min(1.0, 4.0 * max(c.r, c.g)), smoothstep(0.9, 0.99, t.g));',
    '}',
    // (a still pattern of dots over the screen, for leaves that thin out close to the lens)
    'float cardDots(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }'].join('\n');

  // ------------------------------------------------------------------ cards
  // Corners shared by both faces: a bough is seen from either side, lit the same, so its triangles are listed both ways
  // round and its corners are only worked out once. The sprays on a round crown (put, below) have only their outer face:
  // the ones on the crown's far side would be hidden behind the near ones, and would cost as much to draw.
  const Cards = F.Cards = function () { this.p = []; this.n = []; this.c = []; this.b = []; this.uv = []; this.ix = []; this.marks = []; };
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  Cards.prototype.quad = function (a, b, c, d) { this.ix.push(a, b, c, a, c, d, a, c, b, a, d, c); };
  Cards.prototype.corner = function (x, y, z, nx, ny, nz, c, code, u, v) {
    const l = Math.hypot(nx, ny, nz) || 1;
    this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.c.push(c.r, c.g, c.b); this.b.push(code); this.uv.push(u, v);
    return this.b.length - 1;
  };
  // A square card, s across, centred at (x, y, z), its face toward `face` and turned by `roll` in its own plane; `lit` is
  // the way it is lit from (most of the way round the crown, not the card's own face: that is what makes the sprays read
  // as one round crown); shade: a colour, light at the top edge and k of it at the foot.
  Cards.prototype.put = function (x, y, z, face, roll, s, lit, color, code, tile, k) {
    Z.copy(face).normalize(); X.set(0, 1, 0); if (Math.abs(Z.y) > 0.95) X.set(1, 0, 0);
    X.cross(Z).normalize(); Y.crossVectors(Z, X);
    const [u, v, w, h] = tile, cr = Math.cos(roll) * s / 2, sr = Math.sin(roll) * s / 2, id = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = a * cr - b * sr, q = a * sr + b * cr, dx = X.x * p + Y.x * q, dy = X.y * p + Y.y * q, dz = X.z * p + Y.z * q, f = lerp(k == null ? 1 : k, 1, clamp(dy / s + 0.5, 0, 1));
      _c.copy(color).multiplyScalar(f);
      id.push(this.corner(x + dx, y + dy, z + dz, lit.x + dx / s * 0.7, lit.y + dy / s * 0.7, lit.z + dz / s * 0.7, _c, code, u + (a * 0.5 + 0.5) * w, v + (b * 0.5 + 0.5) * h));
    }
    this.ix.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  };
  // A strip: a card bent along its length. pts: the middle line's points; w: its width at each; side: the way across.
  Cards.prototype.strip = function (pts, w, side, lit, cols, code, tile) {
    const [u, v, tw, th] = tile, n = pts.length; let a0 = 0, b0 = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = w[i] / 2, t = i / (n - 1), c = cols[i] || cols[0], L = lit[i] || lit[0];
      const a = this.corner(p[0] - side[0] * q, p[1] - side[1] * q, p[2] - side[2] * q, L[0] - side[0] * 0.45, L[1], L[2] - side[2] * 0.45, c, code, u, v + t * th);
      const b = this.corner(p[0] + side[0] * q, p[1] + side[1] * q, p[2] + side[2] * q, L[0] + side[0] * 0.45, L[1], L[2] + side[2] * 0.45, c, code, u + tw, v + t * th);
      if (i) this.quad(a0, b0, b, a);
      a0 = a; b0 = b;
    }
  };
  const _c = new THREE.Color();
  // Join the cards onto a shape drawn with the tree material (or make a shape of them alone, with none given).
  Cards.prototype.addTo = function (g) {
    const n0 = g ? g.attributes.position.count : 0, n = this.b.length, N = n0 + n, i0 = g ? g.index.count : 0;
    const out = new THREE.BufferGeometry(), join = (name, k, mine) => {
      const a = new Float32Array(N * k);
      if (g && g.attributes[name]) a.set(g.attributes[name].array.subarray(0, n0 * k));
      a.set(mine, n0 * k); out.setAttribute(name, new THREE.BufferAttribute(a, k));
    };
    join('position', 3, this.p); join('normal', 3, this.n); join('color', 3, this.c); join('bark', 1, this.b); join('cuv', 2, this.uv);
    const ix = N < 65536 ? new Uint16Array(i0 + this.ix.length) : new Uint32Array(i0 + this.ix.length);
    if (g) ix.set(g.index.array);
    for (let i = 0; i < this.ix.length; i++) ix[i0 + i] = this.ix[i] + n0;
    out.setIndex(new THREE.BufferAttribute(ix, 1)); out.computeBoundingSphere();
    return out;
  };

  const V = new THREE.Vector3(), L = new THREE.Vector3(), FC = new THREE.Vector3();
  /* Sprays all over the outside of a crown made of balls: blobs [[x, y, z, radius, squash], ...].
     o: { n: cards for a ball 1 m in radius (it goes up with the surface), size, code, tile: its name, dark, light: colours,
          mid: [y0, y1] the crown's foot and top, sky: how much every spray
          is lit from above (0.26), core: how far out the cards sit (share of the radius), shade: how light they are (1), seed } */
  F.crown = function (cards, blobs, o) {
    const r = HK.rng(o.seed || 5), y0 = o.mid[0], y1 = o.mid[1], cy = lerp(y0, y1, 0.4), c = new THREE.Color();
    blobs.forEach((b, bi) => {
      const R = b[3], sq = b[4] || 0.85, n = Math.round(o.n * R * R), turn = r() * TAU;
      for (let i = 0; i < n; i++) {
        const h = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - h * h), a = i * 2.39996 + turn;
        V.set(Math.cos(a) * q, h, Math.sin(a) * q);
        const k = (o.core || 0.92) * (0.9 + 0.2 * r()), x = b[0] + V.x * R * k, y = b[1] + V.y * R * sq * k, z = b[2] + V.z * R * k;
        // (not where another ball already covers it: nothing of it would show)
        let deep = 0;
        blobs.forEach((e, ei) => { if (ei !== bi) { const d = Math.hypot(x - e[0], (y - e[1]) / (e[4] || 0.85), z - e[2]) / e[3]; deep = Math.max(deep, 1 - d); } });
        const j1 = r(), j2 = r(), j3 = r(), j4 = r(), j5 = r(), j6 = r();
        if (deep > 0.22) continue;
        // lit as part of the whole crown and of its own ball
        L.set(x * 0.16 + V.x * 0.75, (y - cy) * 0.12 + V.y * 0.62 + (o.sky || 0.26), z * 0.16 + V.z * 0.75).normalize();
        // facing out, but each leaning its own way, so none of the crown is a smooth skin
        FC.copy(V).multiplyScalar(0.75); FC.x += (j1 - 0.5) * 1.5; FC.y += (j2 - 0.5) * 1.1 + 0.18; FC.z += (j3 - 0.5) * 1.5;
        // darker low down and in the creases between the balls, lighter where it faces up
        const up = clamp(0.5 + V.y * 0.4 + (y - y0) / (y1 - y0) * 0.24, 0, 1), sh = (0.84 + 0.36 * smooth(y0, y1, y)) * (1 - 1.3 * Math.max(0, deep)) * (0.84 + 0.34 * j4) * (o.shade || 1);
        c.copy(o.dark).lerp(o.light, up).multiplyScalar(sh);
        cards.put(x, y, z, FC, j5 * TAU, o.size * (0.8 + 0.42 * j6), L, c, o.code, F.rect(o.tile, i + bi), 0.8);
      }
    });
  };
  /* A pine's branches: tiers from o.y0 up to o.y1, each a ring of boughs that leave the trunk, sag and lift again at the
     tip, longer lower down. o: { y0, y1, r0, r1: how far they reach at the foot and at the top, tiers, per: boughs in the
     lowest tier, seg: bends along each, wide, dark, light, code, seed } */
  F.boughs = function (cards, o) {
    const r = HK.rng(o.seed || 7), a0 = new THREE.Color(), a1 = new THREE.Color();
    for (let t = 0; t < o.tiers; t++) {
      const f = t / (o.tiers - 1), y = lerp(o.y0, o.y1, Math.pow(f, 0.94)), n = Math.max(4, Math.round(lerp(o.per, 5, f))), tw = r() * TAU;
      for (let i = 0; i < n; i++) {
        const a = tw + (i + (r() - 0.5) * 0.5) / n * TAU, R = lerp(o.r0, o.r1, Math.pow(f, 0.86)) * (0.84 + 0.3 * r()), yy = y + (r() - 0.5) * 0.35, ca = Math.cos(a), sa = Math.sin(a), sag = R * (0.36 - 0.42 * f) + 0.1 * r(), roll = (r() - 0.5) * 0.7;
        const pts = [], w = [], lit = [], cols = [], S = o.seg;
        for (let k = 0; k <= S; k++) {
          const u = k / S, d = 0.05 + R * u, dy = -sag * Math.sin(u * 1.9) + 0.12 * R * u * u * u;
          pts.push([ca * d, yy + dy, sa * d]); w.push(R * o.wide * (1 - 0.12 * u));
          lit.push([ca * (0.35 + 0.35 * u), 0.8 - 0.1 * u, sa * (0.35 + 0.35 * u)]);
          // (the dark is near the trunk, where the tier above shades it; the tips are the year's new green)
          const sh = (0.62 + 0.5 * f) * (0.5 + 0.62 * u) * (0.86 + 0.28 * r());
          cols.push(new THREE.Color().copy(o.dark).lerp(o.light, clamp(0.2 + 0.5 * u + 0.25 * f, 0, 1)).multiplyScalar(sh));
        }
        cards.strip(pts, w, [-sa * Math.cos(roll), Math.sin(roll), ca * Math.cos(roll)], lit, cols, o.code, F.rect('bough', i + t));
      }
    }
  };
})();
