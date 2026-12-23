/* Grand Burglary: how the people on the street are drawn. js/peds.js decides who they are and what they do; this file
   gives each of them a body, clothes and a way of moving.
   SW.crowd = { LOOKS, init(max), body(), dress(b, p), begin(dt), put(b, m), end(), stats }

   A person is people.js's person (the same joints, the same planted walk as the player), but nobody has a mesh of their own.
   Every frame each body's 17 joints go into one row of a small picture, uFolk, together with its colours, and a shape is
   drawn once for everybody who wears it: the vertex shader looks up the row (aRow) and bends the shape itself. So the
   street costs one draw call for everybody further off, one for each look that is close, and one for all their shadows.
     close up      a LOOKS entry: a people.js model made at detail 0 with a face, 2,900 to 3,900 triangles. High only, the
                   nearest T.nearMax people within T.nearIn m. Made one a frame after the game starts.
     further off, their shadows, and everybody on Low      one plain figure of about 1,100 triangles (800 for a shadow) that holds every kind of
                   hair, hat, sleeve and skirt; the bits of a person say which of them that person shows.

   Colours. A shape is not painted: each corner has a slot (SLOT) and a shade, and the row has the colour of every slot. In
   LOOKS the slots are written as the pure colours in TAG; any other colour is a fixed one and stays as it is. peds.js
   picks top, legs, skin and hair (its random numbers stay in step with older saves of a test); the rest is chosen here
   from the person's id. */
(function () {
  'use strict';
  const SW = window.SW, MK = window.MK, A = SW.people;
  const T = SW.TUNING.crowd = {
    nearIn: 15, nearOut: 18, nearMax: 8,         // m from the camera: into the close shape, out of it; how many at once
    shadow: 46,                                  // m: further than this from the middle of the shadow map nobody casts one
    poseK: 14, fallK: 20,                        // 1/s: how fast a pose is reached, walking and falling
    tall: 0.05                                   // everybody is up to this much taller or shorter than people.js's person
  };
  const H = A.H, N = 17, COLS = 60, C0 = N * 3;            // a row: three texels a joint, then the bits, then the colours
  const SLOT = { fixed: 0, skin: 1, hair: 2, top: 3, legs: 4, accent: 5, shoe: 6, second: 7 };
  const TAG = { skin: '#ff00ff', hair: '#00ffff', top: '#ff0000', legs: '#00ff00', accent: '#0000ff', shoe: '#ffff00', second: '#00ff80' };
  const SK = TAG.skin, HR = TAG.hair, TP = TAG.top, LG = TAG.legs, AC = TAG.accent, SH = TAG.shoe, SC = TAG.second;
  // what the plain figure can show
  const BIT = { long: 1, bare: 2, pants: 4, shins: 8, short: 16, mane: 32, bun: 64, brim: 128, cap: 256, hard: 512, skirt: 1024, vest: 2048, front: 4096, pack: 8192, phone: 16384, bag: 32768 };

  // ---- clothes. All in metres on somebody standing still, 1.76 tall (people.js has the list of what S can do)
  const on = (S, bone, x, y, dir, fn) => { const z = S.z(x, y, dir); S.add(bone, (g) => g.at(x, y, z, 0, dir < 0 ? Math.PI : 0, 0, () => fn(g))); };
  const face = (S) => S.add('head', (g) => {
    const y = S.HY, n = [[-0.017, y - 0.03, 0.111], [0.017, y - 0.03, 0.111], [0, y - 0.026, 0.139], [0, y + 0.014, 0.109]];
    g.tri(n[0], n[2], n[3], SK).tri(n[2], n[1], n[3], SK).tri(n[0], n[1], n[2], SK);
    g.flat([[-0.026, y - 0.069], [0.026, y - 0.069], [0.014, y - 0.079], [-0.014, y - 0.079]], 0.1165, '#8f4a42', 1);
    for (let s = -1; s <= 1; s += 2) g.at(s * 0.039, y + 0.044, 0.1035, -0.12, s * 0.3, s * -0.08, () => g.box(0, 0, 0, 0.036, 0.008, 0.008, 0.002, HR));
  });
  const skirt = (S, y0, y1, w0, d0, w1, d1, col, n) => S.add('skirt', (g) => {
    const at = (i, t, k) => { const a = i / n * Math.PI * 2; return [Math.sin(a) * (w0 + (w1 - w0) * t - k), y0 + (y1 - y0) * t, Math.cos(a) * (d0 + (d1 - d0) * t - k)]; };
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = at(i, j / 3, 0), b = at(i + 1, j / 3, 0), c = at(i + 1, (j + 1) / 3, 0), d = at(i, (j + 1) / 3, 0); g.tri(a, d, c, col).tri(a, c, b, col); if (j === 2) g.tri(a, c, d, col).tri(a, b, c, col); }
  });
  const jacket = (S, y0) => { S.shape('top collar', 1, [[-0.075, 1.5], [0.075, 1.5], [0.012, y0], [-0.012, y0]], SC); for (let s = -1; s <= 1; s += 2) S.shape('top collar', 1, [[s * 0.06, 1.5], [s * 0.125, 1.46], [s * 0.115, 1.36], [s * 0.012, y0 - 0.02], [s * 0.012, y0 + 0.02]], SHADE); };
  const SHADE = '#1c2329', LEATHER = '#6b452c', SILVER = '#d6dde0', INK = '#14202a';
  const glasses = (S) => S.add('head', (g) => { const y = S.HY; for (let s = -1; s <= 1; s += 2) g.at(s * 0.036, y + 0.012, 0.114, 0, s * 0.24, 0, () => g.box(0, -0.018, 0, 0.056, 0.01, 0.017, 0.004, [INK, 'pane'])); g.box(0, y + 0.012, 0.122, 0.03, 0.008, y + 0.02, 0.002, INK); });
  const pack = (S) => { for (let s = -1; s <= 1; s += 2) S.shape('top collar', 1, [[s * 0.075, 1.6], [s * 0.115, 1.6], [s * 0.125, 1.1], [s * 0.085, 1.1]], SHADE); const z = S.z(0, 1.2, -1); S.add('chest', (g) => g.box(0, 1.0, z - 0.065, 0.3, 0.15, 1.38, 0.05, SC, 0.26, 0.12).box(0, 1.03, z - 0.15, 0.21, 0.04, 1.2, 0.02, AC).box(0, 1.36, z - 0.05, 0.05, 0.04, 1.42, 0.01, SHADE)); };
  const dome = (S, col, brim) => S.add('head', (g) => g.at(0, S.HY, 0, -0.05, 0, 0, () => {
    const Y = [0.028, 0.075, 0.12, 0.155]; for (let i = 0; i < 3; i++) g.rings(S.head(Math.min(0.128, Y[i]), 0.022 + i * 0.004, 0, 10), Y[i], S.head(Math.min(0.128, Y[i + 1]), 0.026 + i * 0.004, 0, 10).map((q) => (i === 2 ? [q[0] * 0.72, q[1] * 0.72] : q)), Y[i + 1], col, i < 2);
    g.rings(S.head(0.028, 0.034, brim, 10), 0.02, S.head(0.028, 0.03, brim * 0.9, 10), 0.034, col); g.box(0, 0.05, 0, 0.03, 0.26, 0.168, 0.008, col, 0.03, 0.12); }));
  const straw = (S) => S.add('head', (g) => g.at(0, S.HY, 0, -0.08, 0, 0, () => {
    const n = 12, e = (o, k) => S.head(0.05, o, 0, n).map((q) => [q[0] * k, q[1] * k]);
    g.rings(e(0.115, 1), 0.02, e(0.016, 1), 0.058, '#e8d3a0', true); g.rings(e(0.016, 1), 0.054, e(0.115, 1), 0.016, '#cdb27c', true);        // the brim, from above and from below
    g.rings(e(0.017, 1), 0.056, e(0.014, 1), 0.092, AC, true); g.rings(e(0.013, 1), 0.09, e(0.0, 0.86), 0.16, '#e8d3a0'); }));
  const band = (S, y, w, col) => S.band('top', y, y + w, col);
  const MAN = { shoulder: 1.12, chest: 1.1, waist: 1.1, arm: 1.08 };
  const WOMAN = { shoulder: 0.99, chest: 1.05, waist: 0.98, hip: 1.17, arm: 1.02, leg: 1.04, hand: 1.04, foot: 1.0, neck: 0.9 };

  /* bits: what the plain figure shows for this look. accent and second: palettes for those two slots; shoe: for the shoes.
     both: the legs take the colour of the top (a suit). sleeves: who among 'local' wears it: true long, false bare arms. */
  const LOOKS = {
    tee:     { sleeves: false, bits: ['bare', 'pants', 'short'], accent: ['clothE', 'clothF', 'clothA'], shoe: ['clothE', 'clothF', 'roof'],
      top: 'tee', slen: 0.19, style: 'flat', draw(S) { band(S, 1.2, 0.028, AC); band(S, 1.26, 0.028, AC); } },
    dress:   { sleeves: false, woman: true, bits: ['bare', 'shins', 'bun', 'skirt'], accent: ['clothE', 'clothC'], shoe: ['clothE', LEATHER, 'ink'], dressed: true,
      top: 'tee', slen: 0.09, bottom: 'shorts', style: 'bun', tuck: true, draw(S) { S.band('top', 1.03, 1.075, AC); skirt(S, 1.05, 0.56, 0.165, 0.125, 0.235, 0.215, TP, 14); } },
    cap:     { sleeves: false, bits: ['bare', 'shins', 'cap', 'short'], accent: ['clothB', 'clothA', 'clothF', 'clothE'], shoe: ['clothE', 'clothF'],
      top: 'tee', slen: 0.21, bottom: 'shorts', beard: 0.95, socks: { c: '#f1ece0', h: 0.3 }, hat: { top: true, draw: (S) => S.cap(AC) }, draw(S) { S.shape('top', 1, [[-0.07, 1.2], [0.07, 1.2], [0.07, 1.31], [-0.07, 1.31]], AC); } },
    shirt:   { sleeves: true, bits: ['long', 'pants', 'short', 'front'], accent: ['clothF', 'brick'], second: ['clothE', 'wallC'], shoe: [LEATHER, 'clothF', 'roof'], style: 'side', tuck: true,
      draw(S) { S.band('top legs', 0.985, 1.025, LEATHER); on(S, 'hips', 0, 1.005, 1, (g) => g.box(0, -0.018, 0.004, 0.045, 0.012, 0.018, 0.004, [SILVER, 'metal'])); S.shape('top collar', 1, [[-0.04, 1.5], [0.04, 1.5], [0, 1.39]], SC); S.shape('top', 1, [[-0.008, 1.4], [0.008, 1.4], [0.008, 1.02], [-0.008, 1.02]], SC); S.shape('top', 1, [[0.06, 1.23], [0.13, 1.23], [0.13, 1.31], [0.06, 1.31]], AC); } },
    hood:    { sleeves: true, bits: ['long', 'pants', 'short'], accent: ['clothE', 'clothC'], second: ['clothE'], shoe: ['clothE', 'clothA'],
      draw(S) { S.shape('top', 1, [[-0.115, 0.96], [0.115, 0.96], [0.08, 1.1], [-0.08, 1.1]], SHADE); S.shape('top', 1, [[-0.108, 0.967], [0.108, 0.967], [0.075, 1.093], [-0.075, 1.093]], TP); for (let s = -1; s <= 1; s += 2) S.shape('top collar', 1, [[s * 0.022, 1.45], [s * 0.032, 1.45], [s * 0.03, 1.3], [s * 0.022, 1.3]], AC);
        S.add('chest', (g) => g.at(0, 1.47, -0.1, -0.35, 0, 0, () => g.box(0, -0.13, -0.03, 0.15, 0.05, -0.04, 0.02, TP, 0.25, 0.12).box(0, -0.04, -0.03, 0.25, 0.12, 0.03, 0.045, TP, 0.27, 0.15).box(0, 0.03, -0.03, 0.23, 0.11, 0.036, 0.04, SHADE))); } },
    cardi:   { sleeves: true, woman: true, bits: ['long', 'pants', 'mane', 'front', 'bag'], accent: ['brick', 'clothF', 'clothA'], second: ['clothE', 'clothC', 'wallD'], shoe: [LEATHER, 'clothF', 'clothE'], style: 'long',
      draw(S) { S.shape('top collar', 1, [[-0.055, 1.6], [0.055, 1.6], [0.075, 0.8], [-0.075, 0.8]], SC); S.shape('top collar', 1, [[-0.012, 1.46], [0.012, 1.46], [0.17, 1.02], [0.15, 1.0]], AC); S.shape('top collar', -1, [[-0.012, 1.46], [0.012, 1.46], [0.17, 1.02], [0.15, 1.0]], AC); S.add('hips', (g) => g.at(0.215, 0.8, -0.01, 0, 0, 0.06, () => g.box(0, 0, 0, 0.075, 0.25, 0.2, 0.02, AC, 0.06, 0.23))); } },
    suit:    { type: 'suit', both: 0.75, bits: ['long', 'pants', 'short', 'front', 'bag'], accent: ['clothA', 'clothB', 'clothC', 'brick'], second: ['clothE', 'wallF', 'wallC'], shoe: ['ink', LEATHER], style: 'side', c: { cuff: SC },
      draw(S) { jacket(S, 1.13); S.shape('top collar', 1, [[-0.015, 1.45], [0.015, 1.45], [0.022, 1.2], [0, 1.16], [-0.022, 1.2]], AC); S.shape('top', 1, [[0.075, 1.3], [0.125, 1.3], [0.12, 1.325], [0.08, 1.32]], SC); on(S, 'body', 0.004, 1.09, 1, (g) => g.box(0, -0.01, 0.002, 0.02, 0.01, 0.01, 0.003, SHADE));
        S.add('haL', (g) => g.box(0.215, 0.5, 0.01, 0.09, 0.4, 0.73, 0.02, LEATHER).box(0.215, 0.73, 0.01, 0.02, 0.1, 0.775, 0.006, SHADE).box(0.262, 0.66, 0.01, 0.006, 0.05, 0.69, 0.002, [SILVER, 'metal'])); } },
    blazer:  { type: 'suit', woman: true, both: 0.5, bits: ['long', 'pants', 'bun', 'front'], accent: ['clothC', 'clothA'], second: ['clothE', 'wallD', 'wallC'], shoe: ['ink', LEATHER], style: 'bun',
      draw(S) { jacket(S, 1.1); S.scale(S.band('legs', -1, 0.55, LG), 0.86); on(S, 'chest', 0.085, 1.37, 1, (g) => g.box(0, -0.012, 0.002, 0.024, 0.01, 0.012, 0.004, [AC, 'metal'])); } },
    holiday: { type: 'tourist', bits: ['bare', 'shins', 'brim', 'short', 'bag'], accent: ['clothA', 'clothB', 'accent'], second: ['clothE'], shoe: [LEATHER, 'clothE'], top: 'tee', slen: 0.24, bottom: 'shorts', hat: { top: true, draw: straw },
      draw(S) { [[-0.1, 1.3], [0.07, 1.33], [-0.03, 1.14], [0.12, 1.14], [-0.13, 1.06], [0.03, 0.99]].forEach((q, i) => { for (let d = -1; d <= 1; d += 2) { const x = q[0] * d, r = 0.034; S.shape('top', d, [0, 1, 2, 3, 4].map((k) => { const a = k * 1.2566 + i; return [x + Math.cos(a) * r, q[1] + Math.sin(a) * r]; }), i & 1 ? SC : AC); } });
        glasses(S); S.shape('top collar', 1, [[-0.075, 1.5], [-0.06, 1.5], [0.006, 1.16], [-0.006, 1.16]], INK); S.shape('top collar', 1, [[0.06, 1.5], [0.075, 1.5], [0.006, 1.16], [-0.006, 1.16]], INK);
        on(S, 'chest', 0, 1.13, 1, (g) => { g.box(0, -0.035, 0.028, 0.12, 0.05, 0.04, 0.008, INK); g.box(-0.02, 0.04, 0.028, 0.04, 0.03, 0.054, 0.004, SHADE); g.at(0, 0, 0.05, Math.PI / 2, 0, 0, () => g.turn(0, 0, [[0.03, 0], [0.03, 0.035], [0.024, 0.036]], 8, SHADE).turn(0, 0, [[0.022, 0.03], [0.02, 0.0365]], 8, [INK, 'pane'])); }); } },
    hiker:   { type: 'tourist', woman: true, bits: ['bare', 'shins', 'cap', 'mane', 'pack'], accent: ['clothA', 'clothC', 'clothB'], second: ['clothB', 'clothD', 'clothA'], shoe: [LEATHER, 'roof'], top: 'tee', slen: 0.13, bottom: 'shorts', style: 'pony', socks: { c: '#d9d2c0', h: 0.35 }, hat: { draw: (S) => S.cap(AC) }, draw(S) { pack(S); } },
    docker:  { type: 'docker', bits: ['long', 'pants', 'hard', 'vest'], accent: ['clothC', 'wallF', 'pntCoral'], second: ['amber', 'pntQuay', 'accent'], shoe: [LEATHER, 'ink'], beard: 0.9, c: { top: SC, glove: '#c9a45c' }, hat: { top: true, draw: (S) => dome(S, AC, 0.03) },
      draw(S) { S.shape('top collar', 1, [[-0.05, 1.6], [0.05, 1.6], [0.006, 1.2], [0.006, 0.8], [-0.006, 0.8], [-0.006, 1.2]], TP); const R = [SILVER, 'satin']; S.band('top', 1.03, 1.075, R); for (let s = -1; s <= 1; s += 2) for (let d = -1; d <= 1; d += 2) S.shape('top', d, [[s * 0.09, 1.6], [s * 0.125, 1.6], [s * 0.125, 1.075], [s * 0.09, 1.075]], R); S.band('sleeve', 1.13, 1.16, R); S.scale(S.band('legs', -1, 0.19, SH), 0.92);
        for (let s = -1; s <= 1; s += 2) S.shape('legs', 1, [[s * 0.05, 0.44], [s * 0.14, 0.44], [s * 0.14, 0.58], [s * 0.05, 0.58]], SHADE); } },
    runner:  { type: 'jogger', bits: ['bare', 'shins', 'short'], accent: ['clothE', 'clothC', 'accent'], shoe: ['accent', 'clothC', 'clothE'], top: 'tee', slen: 0.12, bottom: 'shorts', socks: { c: '#f1ece0', h: 0.22 },
      draw(S) { for (let s = -1; s <= 1; s += 2) S.paint('top', [[s, 0, 0, 0.165], [0, 0, 1, -0.05], [0, 0, -1, -0.05]], AC); S.seam('legs', AC, 0.02); S.add('head', (g) => g.at(0, S.HY, 0, -0.06, 0, 0, () => g.rings(S.head(0.05, 0.017, 0, 12), 0.05, S.head(0.078, 0.017, 0, 12), 0.078, AC, true))); S.add('elL', (g) => g.box(0.207, 0.88, 0, 0.066, 0.072, 0.915, 0.014, INK)); } },
    sprint:  { type: 'jogger', woman: true, bits: ['bare', 'pants', 'bun'], accent: ['clothC', 'accent', 'clothE'], shoe: ['clothE', 'accent'], top: 'tee', slen: 0.08, bottom: 'tights', style: 'pony', tuck: true, draw(S) { S.seam('legs', AC, 0.022); S.band('top', 1.0, 1.03, AC); } }
  };
  const FOR = { local: [], suit: [], tourist: [], docker: [], jogger: [] };
  for (const k in LOOKS) { const L = LOOKS[k]; L.id = k; FOR[L.type || 'local'].push(L); L.mask = L.bits.reduce((m, b) => m | BIT[b], 0); L.geo = null; }

  // ---- shapes
  const tags = []; for (const k in TAG) { const c = SW.lin(TAG[k]), m = Math.max(c.r, c.g, c.b); tags.push([SLOT[k], c.r / m, c.g / m, c.b / m, k === 'skin' || k === 'hair' ? 0.42 : 0.06]); }
  // the slot of a baked colour, and its shade (modelkit mixes a little of other colours into skin and hair)
  const slotOf = (r, g, b, out) => {
    const m = Math.max(r, g, b); out[0] = 0; if (m < 1e-5) return; let best = 9;
    for (let i = 0; i < tags.length; i++) { const t = tags[i], d = Math.hypot(r / m - t[1], g / m - t[2], b / m - t[3]); if (d < t[4] && d < best) { best = d; out[0] = t[0]; out[1] = m; } }
  };
  /* One geometry from people.js's triangles or modelkit's: corners that are the same are kept once, colours become slots. */
  function pack2(g, bits) {
    const P = g.attributes.position, Q = g.attributes.normal, K = g.attributes.color, F = g.attributes.surf, I = g.attributes.skinIndex, W = g.attributes.skinWeight, n = P.count, src = g.index ? g.index.array : null, m = src ? src.length : n;
    const seen = new Map(), ix = [], p = [], q = [], c = [], s = [], bi = [], bw = [], part = [], o = [0, 1], w = [0, 0, 0, 0];
    for (let j = 0; j < m; j++) {
      const i = src ? src[j] : j; slotOf(K.getX(i), K.getY(i), K.getZ(i), o); const f = o[0] === 0, r = f ? K.getX(i) : o[1], gg = f ? K.getY(i) : o[1], b = f ? K.getZ(i) : o[1], kind = F && F.itemSize === 1 ? F.getX(i) : 0, bit = bits ? bits[i] : 0;
      const key = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 4000)).join() + '|' + [Q.getX(i), Q.getY(i), Q.getZ(i)].map((v) => Math.round(v * 40)).join() + '|' + [r, gg, b].map((v) => Math.round(v * 60)).join() + '|' + o[0] + '|' + kind + '|' + bit;
      let k = seen.get(key);
      if (k === undefined) {
        k = seen.size; seen.set(key, k); p.push(P.getX(i), P.getY(i), P.getZ(i)); q.push(Q.getX(i), Q.getY(i), Q.getZ(i)); c.push(r, gg, b); s.push(kind); part.push(o[0], bit);
        w[0] = W.getX(i); w[1] = W.getY(i); w[2] = W.getZ(i); w[3] = W.getW(i); bi.push(I.getX(i), I.getY(i), I.getZ(i), I.getW(i)); bw.push(w[0], w[1], w[2], w[3]);
      }
      ix.push(k);
    }
    const a = (v, z) => new THREE.BufferAttribute(v, z), out = new THREE.InstancedBufferGeometry();
    out.setAttribute('position', a(new Float32Array(p), 3)); out.setAttribute('normal', a(new Float32Array(q), 3)); out.setAttribute('color', a(new Float32Array(c), 3)); out.setAttribute('surf', a(new Uint8Array(s), 1));
    out.setAttribute('fBone', a(new Uint8Array(bi), 4)); out.setAttribute('fWeight', a(new Float32Array(bw), 4)); out.setAttribute('fPart', a(new Uint16Array(part), 2)); out.setIndex(ix); out.tris = ix.length / 3; g.dispose(); return out;
  }
  const HY = 0.934 + 0.045 * 0.34, HK = 1.34;
  // the phone, in the right hand (shown only while somebody calls something in)
  const phone = (bone) => MK.bind(MK.paint(MK.at(new THREE.BoxGeometry(0.016 / H, 0.15 / H, 0.075 / H), -0.186 / H, 0.765 / H, 0.012 / H), INK), bone);

  /* The plain figure, in heights (as modelkit has it) and then in metres. Every part is [geometry, slot colour, joints, bit]. */
  function plain() {
    const B = {}; MK.bones.forEach((n, i) => { B[n] = i; }); const L = [], bits = [], sm = MK.smooth;
    const add = (g, col, bind, bit) => { MK.paint(g, col); MK.bind(g, typeof bind === 'string' ? B[bind] : bind); L.push(g); bits.push([g.attributes.position.count, bit || 0, col === INK]); return g; };
    const loft = (rings, seg, cap, axis) => MK.loft(rings, { seg: seg, sub: 1, cap: cap || 'none', axis: axis });
    const body = (x, y) => { if (y < 0.56) return [B.hips, 1]; if (y < 0.625) { const t = sm(0.56, 0.625, y); return [B.hips, 1 - t, B.spine, t]; } const t = sm(0.625, 0.72, y); return [B.spine, 1 - t, B.chest, t]; };
    const BD = [{ y: 0.487, w: 0.108, f: 0.071, b: 0.082, n: 2.4 }, { y: 0.60, w: 0.099, f: 0.071, b: 0.063, n: 2.4 }, { y: 0.715, w: 0.115, f: 0.083, b: 0.07, n: 2.6 }, { y: 0.79, w: 0.109, f: 0.066, b: 0.068, n: 2.4 }, { y: 0.832, w: 0.07, f: 0.043, b: 0.052 }, { y: 0.852, w: 0.044, f: 0.035, b: 0.041 }];
    add(loft(BD, 8, ['flat', 'flat']), TP, body);
    const skin = (rings, out) => rings.map((r) => Object.assign({}, r, { w: r.w + out, f: r.f + out, b: (r.b || r.f) + out }));
    add(loft(skin([{ y: 0.6, w: 0.099, f: 0.071, b: 0.063, n: 2.4 }, { y: 0.715, w: 0.115, f: 0.083, b: 0.07, n: 2.6 }, { y: 0.79, w: 0.109, f: 0.066, b: 0.068, n: 2.4 }, { y: 0.832, w: 0.074, f: 0.045, b: 0.054 }], 0.004), 8, 'none'), SC, body, BIT.vest);
    add(loft(skin([{ y: 0.6, w: 0.0995, f: 0.0715, b: 0.0635, n: 2.4 }, { y: 0.622, w: 0.1025, f: 0.074, b: 0.065, n: 2.4 }], 0.007), 8, 'none'), SILVER, body, BIT.vest);
    const tri = (pts, nz) => { const g = new THREE.BufferGeometry(), v = []; pts.forEach((q) => v.push(q[0], q[1], q[2])); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.map(() => [0, 0, nz || 1]).flat(), 3)); const ix = []; for (let i = 1; i < pts.length - 1; i++) ix.push(0, i, i + 1); g.setIndex(ix); return g; };
    add(tri([[0, 0.655, 0.081], [0.034, 0.84, 0.05], [0, 0.846, 0.049], [-0.034, 0.84, 0.05]]), SC, body, BIT.front);
    add(tri([[0, 0.665, 0.0845], [0.0095, 0.69, 0.0865], [0.0075, 0.83, 0.0555], [-0.0075, 0.83, 0.0555], [-0.0095, 0.69, 0.0865]]), AC, body, BIT.front);
    add(loft([{ y: 0.842, w: 0.034, f: 0.03, b: 0.034 }, { y: 0.905, z: 0.003, w: 0.031, f: 0.03, b: 0.033 }], 6), SK, (x, y) => (y < 0.87 ? [B.neck, 1] : [B.head, 1]));
    // --- head, eyes, hair and hats
    const k = HK, head = (d, o) => { const dn = Math.max(0, -d[1]), m = 1 + (o || 0); return [d[0] * 0.0415 * k * (1 - 0.34 * dn * dn) * m, (HY + d[1] * (d[1] > 0 ? 0.0605 : 0.066) * k * (d[1] > 0 ? m : 1)), d[2] * 0.051 * k * (1 - (d[2] > 0 ? 0.1 : 0.4) * dn * dn) * m]; };
    add(MK.blob(8, 5, (d) => head(d)), SK, 'head');
    const hair = (style) => MK.blob(8, 6, (d) => { const line = d[2] > 0.1 ? 0.12 + 0.42 * sm(0.1, 0.72, d[2]) : 0.12 - (style === 1 ? 1.3 : 0.55) * sm(0.05, -0.5, d[2]), q = head(d, d[1] > line ? 0.13 : -0.12); if (style === 1 && d[1] < 0 && d[2] < 0.1) q[1] -= 0.045 * sm(0, -0.7, d[1]); return q; });
    add(hair(0), HR, 'head', BIT.short | BIT.bun | BIT.cap | BIT.brim); add(hair(1), HR, 'head', BIT.mane); add(MK.at(MK.ball(0.027, 0.025, 0.027, 6), 0, HY + 0.05, -0.066), HR, 'head', BIT.bun);
    for (let s = -1; s <= 1; s += 2) add(tri([[s * 0.0215 - 0.007, HY + 0.001, 0.0668], [s * 0.0215 + 0.007, HY + 0.001, 0.0668], [s * 0.0215 + 0.006, HY + 0.012, 0.067], [s * 0.0215 - 0.006, HY + 0.012, 0.067]]), INK, 'head');
    const hat = (rows, n) => loft(rows.map((r) => ({ y: HY + r[0], w: r[1], f: r[2], b: r[3] === undefined ? r[2] : r[3] })), n || 8, ['none', 'flat']);
    add(hat([[0.018, 0.061, 0.072], [0.05, 0.061, 0.072], [0.083, 0.036, 0.042]]), AC, 'head', BIT.cap); add(MK.at(new THREE.BoxGeometry(0.085, 0.006, 0.06), 0, HY + 0.024, 0.095, 0.16), AC, 'head', BIT.cap);
    add(hat([[0.014, 0.076, 0.088], [0.022, 0.064, 0.074], [0.06, 0.063, 0.074], [0.09, 0.04, 0.048]]), AC, 'head', BIT.hard);
    add(MK.at(hat([[0.012, 0.118, 0.13], [0.032, 0.063, 0.074], [0.088, 0.05, 0.06]]), 0, 0, 0), '#e8d3a0', 'head', BIT.brim);
    // --- arms, hands, legs, shoes
    for (let s = -1; s <= 1; s += 2) {
      const X = s * 0.1005 * 1.08, sh = s > 0 ? 'shL' : 'shR', el = B[s > 0 ? 'elL' : 'elR'], ha = s > 0 ? 'haL' : 'haR', arm = (x, y) => { const t = sm(0.657, 0.617, y); return [B[sh], 1 - t, el, t]; };
      add(loft([{ y: 0.815, x: X - s * 0.02, w: 0.016, f: 0.026 }, { y: 0.79, x: X - s * 0.002, w: 0.0345, f: 0.041 }, { y: 0.705, x: X, w: 0.034, f: 0.038 }], 5, ['flat', 'none']), TP, sh);
      add(loft([{ y: 0.712, x: X, w: 0.0335, f: 0.037 }, { y: 0.637, x: X, w: 0.029, f: 0.031 }, { y: 0.49, x: X, w: 0.0225, f: 0.0265 }], 5, 'none'), TP, arm, BIT.long);
      add(loft([{ y: 0.72, x: X, w: 0.0305, f: 0.033 }, { y: 0.637, x: X, w: 0.027, f: 0.028 }, { y: 0.485, x: X, w: 0.0165, f: 0.021 }], 5, 'none'), SK, arm, BIT.bare);
      add(loft([{ y: 0.492, x: X, w: 0.0135, f: 0.02 }, { y: 0.45, x: X - s * 0.004, w: 0.0135, f: 0.027 }, { y: 0.40, x: X - s * 0.014, w: 0.0095, f: 0.018 }], 4, ['none', 'flat']), SK, ha);
      const lx = s * 0.053, th = B[s > 0 ? 'thL' : 'thR'], kn = B[s > 0 ? 'knL' : 'knR'], ft = s > 0 ? 'ftL' : 'ftR', leg = (x, y) => { if (y > 0.46) { const t = sm(0.555, 0.47, y); return [B.hips, 1 - t, th, t]; } const t = sm(0.31, 0.257, y); return [th, 1 - t, kn, t]; };
      add(loft([{ y: 0.545, x: lx, w: 0.049, f: 0.056, b: 0.062 }, { y: 0.44, x: lx + s * 0.003, w: 0.058, f: 0.062, b: 0.062 }, { y: 0.283, x: lx, w: 0.043, f: 0.047, b: 0.042 }], 6, ['flat', 'none']), LG, leg);
      add(loft([{ y: 0.287, x: lx, w: 0.043, f: 0.047, b: 0.042 }, { y: 0.19, x: lx, w: 0.04, f: 0.036, b: 0.049 }, { y: 0.045, x: lx, w: 0.033, f: 0.035, b: 0.039 }], 6, ['none', 'flat']), LG, leg, BIT.pants);
      add(loft([{ y: 0.32, x: lx, w: 0.036, f: 0.041, b: 0.036 }, { y: 0.2, x: lx, w: 0.036, f: 0.031, b: 0.045 }, { y: 0.05, x: lx, w: 0.021, f: 0.023, b: 0.025 }], 5, 'none'), SK, leg, BIT.shins);
      add(loft([{ z: -0.042, x: lx, y: 0.024, w: 0.017, f: 0.022, b: 0.022, n: 3 }, { z: 0.012, x: lx, y: 0.026, w: 0.024, f: 0.03, b: 0.026, n: 3 }, { z: 0.085, x: lx + s * 0.004, y: 0.015, w: 0.028, f: 0.016, b: 0.015, n: 3 }, { z: 0.122, x: lx, y: 0.011, w: 0.015, f: 0.007, b: 0.011, n: 3 }], 5, ['none', 'flat'], 'z'), SH, ft);
    }
    add(loft([{ y: 0.6, w: 0.095, f: 0.073, b: 0.07 }, { y: 0.45, w: 0.118, f: 0.102, b: 0.108 }, { y: 0.32, w: 0.135, f: 0.124, b: 0.124 }], 10, 'none'), TP, (x, y) => { const t = 0.85 * sm(0.557, 0.42, y), l = sm(-0.057, 0.057, x); return [B.hips, 1 - t, B.thL, t * l, B.thR, t * (1 - l)]; }, BIT.skirt);
    add(MK.at(MK.cube(0.165, 0.215, 0.085, 0.018), 0, 0.68, -0.115), SC, 'chest', BIT.pack); add(MK.at(new THREE.BoxGeometry(0.045, 0.115, 0.15), 0.123, 0.36, 0), LEATHER, 'haL', BIT.bag);
    const ph = phone(B.haR); L.push(ph); bits.push([ph.attributes.position.count, BIT.phone, false]);
    const balls = [[0, 0.7, 0, 0.055], [0, 0.545, 0, 0.055], [0, HY - 0.05, 0.01, 0.036], [0.117, 0.746, 0, 0.026], [-0.117, 0.746, 0, 0.026], [0.053, 0.42, 0, 0.036], [-0.053, 0.42, 0, 0.036]]; L.forEach((g) => MK.shade(g, balls, 0.75));
    // what shows in a shadow goes first, so the shadows can stop there
    const small = BIT.vest | BIT.front | BIT.short | BIT.bun | BIT.cap | BIT.hard | BIT.phone, late = L.map((q, i) => i).filter((i) => (bits[i][1] & small) || bits[i][2]), early = L.map((q, i) => i).filter((i) => late.indexOf(i) < 0), all = [];
    early.concat(late).forEach((i) => { for (let j = 0; j < bits[i][0]; j++) all.push(bits[i][1]); });
    const cut = early.reduce((n, i) => n + L[i].index.count, 0), g = MK.join(early.concat(late).map((i) => L[i])); g.scale(H, H, H); g.deleteAttribute('surf'); const out = pack2(g, all); out.cut = cut; return out;
  }
  function close(L) {
    const m = A.model(Object.assign({ detail: 0, skin: SK, hair: HR }, L, { build: Object.assign({}, L.woman ? WOMAN : MAN, L.build), c: Object.assign({ top: TP, sleeve: L.type === 'docker' ? TP : null, collar: L.type === 'docker' ? TP : null, legs: L.dressed ? TP : LG, shoe: SH, sole: '#e6e0d2' }, L.c), draw: (S) => { face(S); if (L.draw) L.draw(S); } }));
    const g = m.geo.clone(); m.dispose(); const ph = phone(MK.bones.indexOf('haR')); ph.scale(H, H, H); ph.deleteAttribute('surf'); const p = ph.toNonIndexed(), n = g.attributes.position.count;
    // the phone goes on the end
    const cat = (k, z, F) => { const a = g.attributes[k], b = p.attributes[k], o = new F((n + p.attributes.position.count) * z); o.set(a.array); if (b) o.set(b.array, n * z); g.setAttribute(k, new THREE.BufferAttribute(o, z)); };
    cat('position', 3, Float32Array); cat('normal', 3, Float32Array); cat('color', 3, Float32Array); cat('surf', 1, Uint8Array); cat('skinIndex', 4, Uint16Array); cat('skinWeight', 4, Float32Array);
    const bits = []; for (let i = 0; i < g.attributes.position.count; i++) bits.push(i < n ? 0 : BIT.phone); p.dispose(); ph.dispose(); return pack2(g, bits);
  }

  // ---- the material: the city's own, bent by a row of uFolk
  let tex = null, data = null, mat = null, dep = null, far = null, shade = null, maxN = 0, rows = 0, base = null, dt = 0, builds = [];
  const bodies = [], order = [], mFr = new THREE.Matrix4(), fru = new THREE.Frustum(), sph = new THREE.Sphere(new THREE.Vector3(), 2.4), v = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const K = SW.crowd = { LOOKS: LOOKS, TUNING: T, bodies: bodies, stats: { near: 0, far: 0, shadow: 0, tris: 0 } };
  const HEADER = `
    uniform highp sampler2D uFolk; attribute float aRow; attribute vec4 fBone; attribute vec4 fWeight; attribute vec2 fPart; vec4 fR0, fR1, fR2;
    void folk() {
      int r = int(aRow + 0.5); fR0 = fR1 = fR2 = vec4(0.0);
      for (int k = 0; k < 4; k++) { float w = fWeight[k]; if (w > 0.0) { int c = int(fBone[k] + 0.5) * 3; fR0 += w * texelFetch(uFolk, ivec2(c, r), 0); fR1 += w * texelFetch(uFolk, ivec2(c + 1, r), 0); fR2 += w * texelFetch(uFolk, ivec2(c + 2, r), 0); } }
      int b = int(fPart.y + 0.5); if (b != 0 && (b & int(texelFetch(uFolk, ivec2(${C0}, r), 0).x + 0.5)) == 0) fR0 = fR1 = fR2 = vec4(0.0);      // not theirs: shrunk to nothing
    }`;
  const PLACE = '\n transformed = vec3(dot(fR0, vec4(position, 1.0)), dot(fR1, vec4(position, 1.0)), dot(fR2, vec4(position, 1.0)));';
  function material() {
    const vc = SW.R.vc, m = SW.low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: vc.roughness, metalness: vc.metalness, envMapIntensity: vc.envMapIntensity }), own = Object.prototype.hasOwnProperty.call(vc, 'onBeforeCompile') ? vc.onBeforeCompile : null;
    m.onBeforeCompile = (sh, r) => {
      if (own) own.call(vc, sh, r); sh.uniforms.uFolk = { value: tex };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEADER)
        .replace('#include <color_vertex>', `#include <color_vertex>\n if (fPart.x > 0.5) vColor.rgb *= texelFetch(uFolk, ivec2(${C0} + int(fPart.x + 0.5), int(aRow + 0.5)), 0).rgb;`)
        .replace('#include <beginnormal_vertex>', 'folk(); vec3 objectNormal = vec3(dot(fR0.xyz, normal), dot(fR1.xyz, normal), dot(fR2.xyz, normal));')
        .replace('#include <begin_vertex>', '#include <begin_vertex>' + PLACE);
      if (sh.vertexShader.indexOf('folk();') < 0 || sh.vertexShader.indexOf(PLACE) < 0) SW.errors.push('crowd: the shader patch did not apply');
    };
    m.customProgramCacheKey = () => 'sw-crowd-1' + (own ? vc.customProgramCacheKey() : ''); return m;
  }
  function depth() {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = (sh) => { sh.uniforms.uFolk = { value: tex }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEADER).replace('#include <begin_vertex>', '#include <begin_vertex>\n folk();' + PLACE); };
    m.customProgramCacheKey = () => 'sw-crowd-depth-1'; return m;
  }
  // a shape with a list of rows to draw it for
  function wearers(geo, name) {
    const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(maxN), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', a); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = new THREE.Mesh(g, mat); m.name = 'crowd-' + name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.receiveShadow = false; m.userData.tris = geo.index.count / 3; m.userData.n = 0; SW.R.scene.add(m); return m;
  }

  K.init = (n) => {
    maxN = n; rows = 0; if (!SW.R || !SW.R.scene || !MK || far) return;
    K.data = data = new Float32Array(COLS * maxN * 4); K.COLS = COLS; tex = new THREE.DataTexture(data, COLS, maxN, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    mat = material(); const g = plain(); K.plain = g; far = wearers(g, 'far');
    if (!SW.low) { dep = depth(); shade = wearers(g, 'shadow'); shade.geometry.setDrawRange(0, g.cut); shade.userData.tris = g.cut / 3; shade.castShadow = true; shade.customDepthMaterial = dep; shade.onBeforeRender = () => { shade.geometry.instanceCount = 0; }; shade.onBeforeShadow = () => { shade.geometry.instanceCount = shade.userData.n; }; builds = Object.keys(LOOKS); }
    base = A.model({ detail: 0, skin: SK, hair: HR });
  };
  /* A body, for as long as the game runs: its joints and its row. */
  K.body = () => {
    if (!far) return null; const r = A.rig(base), b = { row: rows++, r: r, bones: MK.bones.map((n) => r.B[n]), rest: new Float32Array(N * 3), look: null, k: 1, t: 0, P: {}, snap: true, near: false, d: 0, x: 0, y: 0, z: 0, phone: false, seen: true };
    r.g.remove(r.mesh); r.g.rotation.order = 'YXZ'; bodies.push(b); return b;
  };
  const hash = (id, n) => { let h = Math.imul(id + 1, 0x9E3779B1) ^ Math.imul(n + 7, 0x85EBCA6B); h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  const cols = {}, colour = (k) => cols[k] || (cols[k] = SW.lin(SW.PAL[k] || k));
  const put3 = (row, slot, c, k) => { const o = (row * COLS + C0 + slot) * 4; data[o] = c.r * (k || 1); data[o + 1] = c.g * (k || 1); data[o + 2] = c.b * (k || 1); data[o + 3] = 1; };
  /* Clothes for whoever takes this body now. p is peds.js's person: id, type, cTop, cLegs, cSkin, cHair, cArm. */
  K.dress = (b, p) => {
    if (!b) return; const id = p.id, long = p.cArm === p.cTop, L0 = FOR[p.type] || FOR.local, list = p.type === 'local' || !FOR[p.type] ? L0.filter((q) => q.sleeves === long) : L0, L = list[(hash(id, 1) * list.length) | 0], pick = (a, n) => colour(a[(hash(id, n) * a.length) | 0]);
    b.look = L; b.k = 1 + (hash(id, 2) * 2 - 1) * T.tall - (L.woman ? 0.035 : 0); b.t = hash(id, 3) * 40; b.snap = true; b.near = false; b.phone = false;
    const w = L.woman ? WOMAN : { shoulder: MAN.shoulder, hip: 1.06 }, sx = 0.1005 * w.shoulder * H, hx = 0.05 * w.hip * H, B = b.r.B; B.shL.position.x = sx; B.shR.position.x = -sx; B.thL.position.x = hx; B.thR.position.x = -hx;
    b.r.root.updateMatrixWorld(true); const R = b.r; R.B.hips.position.y = R.hipY; for (let i = 0; i < N; i++) { let x = 0, y = 0, z = 0, q = b.bones[i]; while (q && q.isBone) { x += q.position.x; y += q.position.y; z += q.position.z; q = q.parent; } b.rest[i * 3] = x; b.rest[i * 3 + 1] = y; b.rest[i * 3 + 2] = z; }
    const tone = 0.86 + hash(id, 4) * 0.18, same = L.both && hash(id, 5) < L.both; let top = p.cTop, acc = pick(L.accent || ['clothE'], 6), sec = pick(L.second || ['clothE'], 7); if (acc === top) acc = colour('clothE') === top ? colour('clothF') : colour('clothE'); if (sec === top) sec = colour('wallC');
    put3(b.row, SLOT.skin, p.cSkin, tone); put3(b.row, SLOT.hair, p.cHair); put3(b.row, SLOT.top, top); put3(b.row, SLOT.legs, L.dressed || same ? top : p.cLegs); put3(b.row, SLOT.accent, acc); put3(b.row, SLOT.shoe, pick(L.shoe, 8)); put3(b.row, SLOT.second, sec);
    // sleeves of the plain figure: shown by its bits, as is everything else
    data[(b.row * COLS + C0) * 4] = L.mask;
  };

  // ---- a frame
  K.begin = (step) => {
    dt = step; order.length = 0; if (!far) return;
    if (builds.length) { const L = LOOKS[builds.shift()]; L.geo = close(L); L.mesh = wearers(L.geo, L.id); L.n = 0; }
    const cam = SW.R.camera; mFr.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fru.setFromProjectionMatrix(mFr);
  };
  const smooth = (t) => t * t * (3 - 2 * t), LOW = { ftL: 0.05, ftR: 0.05, haL: 0.05, haR: 0.05, elL: 0.05, elR: 0.05, head: 0.06, hips: 0.15 };      // m, how much there is of somebody below a joint that lies on the ground
  /* Where somebody is and what they are doing: m is { x, y, z, yaw, pitch, ph (peds.js's step phase), speed, cycle (m walked
     in one whole turn of ph), arm 0..1 (the phone arm), state, fall 0..1 (getting up), spin (a number that keeps changing) }. */
  K.put = (b, m) => {
    if (!b || !b.look) return; const r = b.r, P = b.P, g = r.g; b.t += dt; b.x = m.x; b.z = m.z; b.y = m.y; let k = b.snap ? 1 : 1 - Math.exp(-T.poseK * dt);
    const cam = SW.R.camera.position; b.d = Math.hypot(m.x - cam.x, m.z - cam.z, 1 - cam.y); sph.center.set(m.x, m.y + 0.9, m.z); b.seen = fru.intersectsSphere(sph);
    if (m.state === 'tumble' || m.state === 'down' || m.state === 'getup') {
      for (const q in P) P[q] = 0; P.float = 1; if (!b.snap) k = 1 - Math.exp(-T.fallK * dt);
      if (m.state === 'tumble') { const f = Math.sin(m.spin); P.ll = -f * 0.8; P.rl = f * 0.6; P.lk = 0.5 + f * 0.4; P.rk = 0.5 - f * 0.4; P.la = 2 - f * 0.5; P.ra = 2.2 + f * 0.5; P.lo = P.ro = 0.5; P.le = 0.5; P.re = 0.4; P.sx = 0.2; }
      else if (m.state === 'down') { P.ll = 0.03; P.lk = 0.08; P.lz = 0.14; P.rl = 0.75; P.rk = 1.4; P.rz = 0.12; P.la = 2.85; P.lo = 0.4; P.le = 0.35; P.ra = 0.05; P.ro = 0.75; P.re = 0.6; P.nx = 0.12; P.ny = 0.5; }          // flat on their back, one knee up
      else { const f = smooth(m.fall); P.ll = 0.45 * f; P.lk = 1.9 * f; P.rl = 0.8 * f; P.rk = 1.7 * f; P.la = P.ra = -0.75 * f; P.lo = P.ro = 0.3; P.le = P.re = 0.25; P.sx = P.cx = 0.3 * Math.sin(Math.PI * f); P.nx = 0.3 * f; }
      const c = Math.cos(m.pitch), s = Math.sin(m.pitch), hip = m.y + r.hipY - (r.hipY - 0.18) * s * s; g.rotation.set(m.pitch, m.yaw, 0); g.position.set(m.x - Math.sin(m.yaw) * s * r.hipY, hip - c * r.hipY, m.z - Math.cos(m.yaw) * s * r.hipY);
      A.show(r, P, k); g.updateMatrixWorld(true); let up = 0; for (const n in LOW) up = Math.max(up, m.y + LOW[n] - r.B[n].matrixWorld.elements[13]); g.position.y += up;       // no hand or foot in the ground
    } else if (m.sit) {                                      // on a bench or a stool, 46 cm up, hands on their knees
      for (const q in P) P[q] = 0; P.float = 1; P.ll = P.rl = 1.45; P.lk = P.rk = 1.42; P.lz = P.rz = 0.1; P.la = P.ra = 0.62; P.le = P.re = 0.5; P.cx = 0.06 + Math.sin(b.t * 0.9) * 0.015; P.ny = Math.sin(b.t * 0.31) * 0.35;
      g.position.set(m.x, m.y + 0.52 - r.hipY, m.z); g.rotation.set(0, m.yaw, 0); A.show(r, P, k);
    } else {
      g.position.set(m.x, m.y, m.z); g.rotation.set(0, m.yaw, 0); A.walk(P, m.ph, m.speed, b.t);
      if (m.arm > 0.01) { const a = smooth(Math.min(1, m.arm)), l = SW.lerp; P.ra = l(P.ra || 0, 1.02, a); P.re = l(P.re || 0, 2.42, a); P.ro = l(P.ro || 0, 0.34, a); P.rt = l(P.rt || 0, -0.5, a); P.la = l(P.la || 0, 0.15, a); P.nz = -0.12 * a; }
      A.stride(r, P, m.ph, m.speed, m.cycle, k, dt);
    }
    b.snap = false; g.updateMatrixWorld(true);
    // the joints into the row: each one's place now, from where it was on the figure standing still, all sized about the feet
    const s = b.k, px = m.x * (1 - s), py = 0.04 * (1 - s), pz = m.z * (1 - s), R = b.rest; let o = b.row * COLS * 4;
    for (let i = 0; i < N; i++) {
      const E = b.bones[i].matrixWorld.elements, x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2];
      data[o] = E[0] * s; data[o + 1] = E[4] * s; data[o + 2] = E[8] * s; data[o + 3] = (E[12] - E[0] * x - E[4] * y - E[8] * z) * s + px;
      data[o + 4] = E[1] * s; data[o + 5] = E[5] * s; data[o + 6] = E[9] * s; data[o + 7] = (E[13] - E[1] * x - E[5] * y - E[9] * z) * s + py;
      data[o + 8] = E[2] * s; data[o + 9] = E[6] * s; data[o + 10] = E[10] * s; data[o + 11] = (E[14] - E[2] * x - E[6] * y - E[10] * z) * s + pz; o += 12;
    }
    const call = m.arm > 0.3 && m.state === 'report'; if (call !== b.phone) { b.phone = call; data[(b.row * COLS + C0) * 4] = b.look.mask | (call ? BIT.phone : 0); }
    order.push(b);
  };
  K.again = (b) => { if (b.look) { fru.setFromProjectionMatrix(mFr); const c = SW.R.camera.position; b.d = Math.hypot(b.x - c.x, b.z - c.z, 1 - c.y); order.push(b); } };       // tests: where it was
  K.end = () => {
    if (!far) return; const S = K.stats; tex.needsUpdate = order.length > 0; S.near = S.far = S.shadow = S.tris = 0;
    for (const k in LOOKS) LOOKS[k].n = 0;
    // the nearest few get the close shape
    order.sort((a, b) => a.d - b.d); let n = 0, nf = 0, ns = 0; const f = far.geometry.attributes.aRow, sh = shade && shade.geometry.attributes.aRow, c = SW.R.sun ? SW.R.sun.target.position : null;
    for (let i = 0; i < order.length; i++) {
      const b = order[i], L = b.look; b.near = !!L.mesh && n < T.nearMax && b.d < (b.near ? T.nearOut : T.nearIn); if (b.near) n++;
      if (sh && c && Math.hypot(b.x - c.x, b.z - c.z) < T.shadow) sh.array[ns++] = b.row;
      if (!b.seen) continue;
      if (b.near) { L.mesh.geometry.attributes.aRow.array[L.n++] = b.row; S.near++; S.tris += L.mesh.userData.tris; } else { f.array[nf++] = b.row; S.tris += far.userData.tris; }
    }
    const set = (m, q) => { m.geometry.instanceCount = q; m.visible = q > 0; m.userData.n = q; if (q) m.geometry.attributes.aRow.needsUpdate = true; };
    set(far, nf); if (shade) set(shade, ns); for (const k in LOOKS) if (LOOKS[k].mesh) set(LOOKS[k].mesh, LOOKS[k].n); S.far = nf; S.shadow = ns; if (SW.R.renderer && SW.R.renderer.shadowMap.enabled) S.tris += ns * shade.userData.tris;
  };
})();
