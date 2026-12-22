/*
 * Rumble Karts' props: crates, walls, towers, igloos, crystals, trees, rocks and the bigger weapons, made in code with
 * ../modelkit.js. Looks only: what you collide with is still OB_BOX and OB_CIR in index.html, and every piece here is
 * built to the sizes it is given. index.html calls window.RumbleProps() once and joins the standing pieces of a map into
 * a few meshes (one for each quarter of the arena), so they cost fewer draw calls than the loose boxes they replaced.
 * D (detail) is 0 on touch screens and 1 on computers. Colours are baked into the points; draw them with a Lambert
 * material that has vertexColors on.
 */
window.RumbleProps = function (THREE, D) {
  'use strict';
  const MK = window.MK, PI = Math.PI, TAU = PI * 2, { lerp, smooth, clamp } = MK;
  const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d).deleteAttribute('uv');
  const soft = (w, h, d, r) => D ? MK.box(w, h, d, r) : cube(w, h, d);
  // paint a piece, darker toward the floor (h is how high the dark reaches)
  const tint = (g, c, h) => {
    MK.paint(g, c); if (h === 0) return g;
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array;
    for (let i = 0; i < P.length; i += 3) { const k = lerp(.66, 1, smooth(-.1, h || 1.1, P[i + 1])) * (1 - .3 * Math.max(0, -N[i + 1])); C[i] *= k; C[i + 1] *= k; C[i + 2] *= k; }
    return g;
  };
  const facet = g => { const q = g.toNonIndexed(); g.dispose(); q.computeVertexNormals(); q.setIndex([...Array(q.attributes.position.count).keys()]); return q; };
  const jit = (seed) => { const r = MK.rand(seed); return (a, b) => a + (b - a) * r(); };
  const shadeOf = (c, k) => MK.rgb(c).map(v => clamp(v * k, 0, 1));

  const A = {};
  // ---------- blocks ----------
  // a wooden crate: planks with dark gaps, a frame round every edge and a brace across each side
  A.crate = (w, h, d, seed) => {
    const G = [], r = jit(seed), WOOD = '#d4924f', FR = '#a9682f', t = Math.min(.3, w * .13), put = (g, x, y, z, c) => G.push(tint(MK.at(g, x, y, z), c, 1.4));
    put(cube(w - .16, h - .12, d - .16), 0, h / 2, 0, '#5e3517');
    const n = 4, ph = (h - t * 1.2) / n; for (let i = 0; i < n; i++) put(cube(w - .1, ph - .05, d - .1), 0, t * .6 + ph * (i + .5), 0, shadeOf(WOOD, r(.86, 1.08)));
    const m = Math.max(3, Math.round(w)); for (let i = 0; i < m; i++) put(cube((w - .1) / m - .05, .05, d - .1), ((i + .5) / m - .5) * (w - .1), h - .03, 0, shadeOf(WOOD, r(.92, 1.12)));
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      put(cube(t, h, t), a * (w - t) / 2, h / 2, b * (d - t) / 2, FR);
      put(cube(w - t * 1.9, t, t), 0, b > 0 ? h - t / 2 : t / 2, a * (d - t) / 2, FR); put(cube(t, t, d - t * 1.9), a * (w - t) / 2, b > 0 ? h - t / 2 : t / 2, 0, FR);
    }
    const L = Math.hypot(w - t * 2, h - t * 2), an = Math.atan2(h - t * 2, w - t * 2), Lz = Math.hypot(d - t * 2, h - t * 2), az = Math.atan2(h - t * 2, d - t * 2);
    for (const s of [-1, 1]) { G.push(tint(MK.at(cube(L, t * .85, .1), 0, h / 2, s * (d / 2 - .06), 0, 0, s * an), '#b8743a', 1.4)); G.push(tint(MK.at(cube(.1, t * .85, Lz), s * (w / 2 - .06), h / 2, 0, s * az), '#b8743a', 1.4)); }
    return MK.join(G);
  };
  // a steel box: ribbed sides, bright corner posts and a yellow and black belt
  A.steel = (w, h, d) => {
    const G = [], put = (g, x, y, z, c) => G.push(tint(MK.at(g, x, y, z), c, 1.4)), t = .24;
    put(cube(w - .2, h - .1, d - .2), 0, h / 2, 0, '#5a5570');
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const u = (i - 2) / 5; put(cube(w * .1, h - .3, .1), u * w, h / 2, s * (d / 2 - .07), '#77728c'); put(cube(.1, h - .3, d * .1), s * (w / 2 - .07), h / 2, u * d, '#77728c'); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { put(cube(t, h, t), a * (w - t) / 2, h / 2, b * (d - t) / 2, '#9d98b2'); put(cube(w, t * .8, t), 0, b > 0 ? h - .1 : .1, a * (d - t) / 2, '#8a85a0'); put(cube(t, t * .8, d), a * (w - t) / 2, b > 0 ? h - .1 : .1, 0, '#8a85a0'); }
    put(cube(w - .02, .5, d - .02), 0, h * .52, 0, '#ffc93c');
    const n = Math.round(w / .62); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = ((i + .5) / n - .5) * (w - .5); G.push(tint(MK.at(cube(.24, .52, .02), u, h * .52, s * (d / 2 + .005), 0, 0, -.5), '#1b1733', 0)); G.push(tint(MK.at(cube(.02, .52, .24), s * (w / 2 + .005), h * .52, u, .5), '#1b1733', 0)); }
    put(soft(w * .5, .14, d * .5, .05), 0, h + .02, 0, '#77728c');
    return MK.join(G);
  };
  // a long low wall in blocks, on a plinth, with a rounded cap
  A.wall = (w, h, d, wall, cap) => {
    const G = [], long = Math.max(w, d), n = Math.max(1, Math.round(long / 3.2)), L = long / n, turn = d > w, th = Math.min(w, d), put = (g, u, y, c) => G.push(tint(turn ? MK.at(g, 0, y, u, 0, PI / 2) : MK.at(g, u, y, 0), c));
    if (wall) for (let i = 0; i < n; i++) put(soft(L - .07, h, th, .1), (i + .5) * L - long / 2, h / 2, shadeOf(wall, i % 2 ? .97 : 1.02));
    if (wall) put(cube(long + .24, .42, th + .24), 0, .21, shadeOf(wall, .74));
    if (cap) put(MK.box(long + .34, .42, th + .34, .15, D ? 2 : 1), 0, h + .17, cap);
    return G.length ? MK.join(G) : null;
  };
  // ---------- round things ----------
  const lathe = (prof, seg, colour, h) => tint(MK.turn(prof, seg, { crease: 24 }), colour, h);
  const S = D ? 36 : 22;
  // the flag tower in the middle of the yard
  A.tower = (r, h) => {
    const G = [], n = 12;
    G.push(lathe([[r + 1, 0], [r + 1, .35], [r + .62, .55], [r + .15, .7], [r - .1, h - 1.9], [r + .05, h - 1.8]], S, '#dcd9ea'));
    G.push(lathe([[r + .05, h - 1.8], [r + .22, h - 1.72], [r + .22, h - .95], [r + .05, h - .86], [r - .05, h - .5], [r + .3, h - .12], [r + .34, h + .22], [r + .1, h + .42]], S, (x, y) => y > h - 1.75 && y < h - .9 ? '#ff4d6d' : '#f1eefa'));
    G.push(lathe([[r + .1, h + .42], [r - 1.2, h + 1.05], [r - 1.6, h + 1.42], [1.1, h + 1.62], [.9, h + 1.9], [.3, h + 2]], S, '#ffc93c'));
    for (let i = 0; i < n; i++) { const a = i / n * TAU; G.push(tint(MK.at(soft(.62, h - 2.5, .3, .08), Math.sin(a) * (r + .02), .62 + (h - 2.5) / 2, Math.cos(a) * (r + .02), 0, a), '#c6c2da')); if (i % 2) G.push(tint(MK.at(MK.ball(.2, .2, .1, 8), Math.sin(a) * (r + .24), h - 1.33, Math.cos(a) * (r + .24), 0, a), '#fff6c8', 0)); }
    G.push(lathe([[.2, h + 1.9], [.16, h + 10], [.1, h + 10.05]], 10, '#39334f')); G.push(tint(MK.ball(.34, .34, .34, 12).translate(0, h + 10.3, 0), '#ffc93c', 0));
    return MK.join(G);
  };
  // a pillar's cap and foot (the striped part between them keeps its texture)
  A.pillarEnds = (r, h) => MK.join([lathe([[r + .42, 0], [r + .42, .22], [r + .2, .42], [r - .05, .46]], S, '#39334f'), lathe([[r - .1, h - .22], [r + .26, h - .1], [r + .34, h + .06], [r + .34, h + .26], [r + .1, h + .44], [r - .7, h + .5], [0, h + .5]], S, '#4a4366', 0)]);
  A.furnace = (r, h) => {
    const G = [], n = 8;
    G.push(lathe([[r + 1.1, 0], [r + 1.1, .4], [r + .8, .6], [r + .55, h * .4], [r + .1, h * .72], [r + .05, h - .35], [r + .3, h - .2], [r + .42, h + .1], [r + .2, h + .42], [r - .5, h + .4], [r - .7, h - .1]], S, (x, y) => Math.hypot(x, 0) >= 0 && y > h - .3 ? '#2b2632' : '#4a4458'));
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, c = Math.sin(a), s = Math.cos(a); G.push(tint(MK.tube([[c * (r + 1.05), .3, s * (r + 1.05)], [c * (r + .75), h * .42, s * (r + .75)], [c * (r + .34), h - .4, s * (r + .34)]], .19, D ? 7 : 5, { sub: 2 }), '#6b6480')); for (const y of [1.75, h - .75]) G.push(tint(MK.at(MK.ball(.13, .13, .13, 6), c * (r + lerp(.86, .4, y / h)), y, s * (r + lerp(.86, .4, y / h))), '#9d98b2', 0)); }
    return MK.join(G);
  };
  A.stack = (r, h) => {
    const G = [lathe([[r * 1.35, 0], [r * 1.35, .5], [r * 1.08, .75], [r * .98, 1.5], [r * .84, h - 2.2], [r * .84, h - .7], [r * 1.02, h - .35], [r * 1.02, h], [r * .72, h + .02], [r * .7, h - .4]], D ? 26 : 16, (x, y) => y > h - .6 ? '#2b2632' : '#4a4458')];
    for (const y of [3.6, 5, 6.4]) G.push(lathe([[r * .93, y - .1], [r * 1.0, y - .06], [r * 1.0, y + .06], [r * .93, y + .1]], D ? 26 : 16, '#5d566e', 0));
    if (D) { const x = r * 1.08; for (const s of [-.28, .28]) G.push(tint(MK.tube([[x, .4, s], [x * .93, h - .5, s]], .05, 5, { straight: true }), '#8d8aa0')); for (let y = .8; y < h - .6; y += .55) G.push(tint(MK.at(cube(.06, .06, .56), lerp(x, x * .93, y / h), y, 0), '#8d8aa0')); }
    return MK.join(G);
  };
  // an igloo of snow blocks with a tunnel facing the way `ang` points
  A.igloo = (r, h, ang) => {
    const G = [], rows = 5, sy = h / r; G.push(tint(MK.blob(D ? 28 : 18, 12, v => [v[0] * r * .985, Math.max(-.02, v[1]) * h * .985, v[2] * r * .985]), '#a9c4de', 0));
    for (let i = 0; i < rows; i++) {
      const e0 = i / (rows + .35) * PI / 2, e1 = (i + 1) / (rows + .35) * PI / 2, n = Math.max(5, Math.round(TAU * r * Math.cos((e0 + e1) / 2) / 2.1)), g0 = .035 / Math.max(.25, Math.cos(e1)), nu = D ? 3 : 2;
      for (let j = 0; j < n; j++) { const a0 = (j + (i % 2) * .5) / n * TAU + g0, a1 = (j + 1 + (i % 2) * .5) / n * TAU - g0, R = [e0 + .02, (e0 + e1) / 2, e1 - .02].map(e => { const q = []; for (let k = 0; k <= nu; k++) { const a = lerp(a0, a1, k / nu); q.push([Math.sin(a) * Math.cos(e) * r * 1.02, Math.sin(e) * h * 1.02, Math.cos(a) * Math.cos(e) * r * 1.02]); } return q; }); G.push(tint(MK.sheet(R, () => 'v', false).v, (j * 7 + i * 3) % 5 ? '#f4f9ff' : '#e2edf8', .8)); }
    }
    G.push(tint(MK.blob(12, 8, v => [v[0] * r * .3, h * .955 + Math.max(0, v[1]) * .34, v[2] * r * .3]), '#ffffff', 0));
    const arch = (R, y) => { const p = []; for (let i = 0; i <= (D ? 12 : 8); i++) { const a = i / (D ? 12 : 8) * PI; p.push([Math.cos(a) * R, Math.sin(a) * R * 1.05 + y]); } return p; };
    const D0 = arch(1.75, .1), ring = [[1.75, 0], ...D0, [-1.75, 0], [-1.15, 0], ...arch(1.15, .1).reverse(), [1.15, 0]], tun = MK.join([tint(MK.at(MK.slab(ring, 2.3, .08), 0, 0, r * .98), '#e6f0fa'), tint(MK.at(MK.slab([[1.2, 0], ...arch(1.2, .1), [-1.2, 0]], .1, 0), 0, 0, r * .9 + .3), '#33506f', 0)]);
    G.push(MK.at(tun, 0, 0, 0, 0, ang)); return MK.join(G);
  };
  // a clump of ice crystals: six-sided, flat faced, white at the tips
  A.spire = (r, h, seed) => {
    const G = [], q = jit(seed), one = (R, H, x, z, lean, dir) => { const g = facet(MK.at(MK.join([MK.loft([{ y: -.4, w: R * .82 }, { y: H * .12, w: R }, { y: H * .66, w: R * .74 }, { y: H, w: R * .02 }], { seg: 6, sub: 1, cap: 'none' })]), x, 0, z, Math.cos(dir) * lean, q(0, 1), -Math.sin(dir) * lean)); return MK.paint(g, (px, y, pz, nx, ny, nz) => MK.mix('#4fa8e0', '#f2fbff', clamp(y / H * .9 + .1 * nx + .12 * ny, 0, 1))); };
    G.push(one(r * .78, h, 0, 0, 0, 0)); const n = 5; for (let i = 0; i < n; i++) { const a = i / n * TAU + q(0, .6), k = q(.32, .6); G.push(one(r * q(.3, .42), h * k, Math.sin(a) * r * .66, Math.cos(a) * r * .66, q(.22, .42), a)); }
    return MK.join(G);
  };
  // ---------- scenery (drawn many times over, so kept small) ----------
  // a pine standing on y = 0, about 9.7 tall: three skirts of branches; snow lies on the tops of them
  A.pine = (snow) => {
    const G = [], n = D ? 9 : 7, top = snow ? '#2f7a5c' : '#43a653', low = snow ? '#1f5a48' : '#2c7a40', T = [[2.0, 3.3, 5.0], [3.9, 2.6, 7.0], [5.9, 1.85, 9.7]];
    T.forEach(([y, r, t], k) => { // each skirt: a zigzag hem, a drooping cone up to its tip, and the dark underneath
      const pos = [], idx = [], m = n * 2; pos.push(0, t, 0); for (let i = 0; i < m; i++) { const a = (i + k * .5) / m * TAU, R = i % 2 ? r : r * .74; pos.push(Math.sin(a) * R * .52, lerp(y, t, .46), Math.cos(a) * R * .52); } for (let i = 0; i < m; i++) { const a = (i + k * .5) / m * TAU, R = i % 2 ? r : r * .76; pos.push(Math.sin(a) * R, y - (i % 2 ? .3 : 0), Math.cos(a) * R); } pos.push(0, y + .5, 0);
      for (let i = 0; i < m; i++) { const j = (i + 1) % m; idx.push(0, 1 + i, 1 + j, 1 + i, 1 + m + i, 1 + m + j, 1 + i, 1 + m + j, 1 + j, 1 + 2 * m, 1 + m + j, 1 + m + i); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = facet(g);
      G.push(MK.paint(f, (x, Y, z, nx, ny) => ny < 0 ? low : snow && ny > .2 ? MK.mix(top, '#ffffff', clamp((Y - y) / (t - y) * 1.5 + .12, 0, 1)) : MK.mix(low, top, clamp((Y - y) / (t - y) * .9 + .45, 0, 1))));
    });
    G.push(tint(lathe([[.75, 0], [.5, .6], [.38, 2.6]], 7, '#8a5a3b')));
    return MK.join(G);
  };
  A.bush = (c) => { const G = []; for (const [x, z, r, k] of [[0, 0, 1, 1], [.85, .2, .72, .9], [-.75, .35, .66, 1.08], [.1, -.7, .7, .95]]) G.push(tint(MK.at(MK.ball(r, r * .85, r, D ? 7 : 5), x, r * .5, z), shadeOf(c, k), .9)); return MK.join(G); };
  A.drift = () => MK.paint(MK.blob(12, 8, v => [v[0] * (1 + .12 * Math.sin(v[2] * 5)), Math.max(-.1, v[1]) * (1 - .25 * v[0]), v[2]]), (x, y) => MK.mix('#c9dcf0', '#ffffff', clamp(y * 1.6 + .2, 0, 1)));
  A.rock = (c, glow) => { const q = jit(41), n = []; for (let i = 0; i < 6; i++) n.push([q(-1, 1), q(-1, 1), q(-1, 1), q(.55, .9)]); // a ball with six flats cut off it
    const g = facet(MK.blob(D ? 10 : 8, D ? 7 : 6, v => { let k = 1; for (const p of n) { const l = Math.hypot(p[0], p[1], p[2]), d = (v[0] * p[0] + v[1] * p[1] + v[2] * p[2]) / l; if (d > p[3] * .8) k = Math.min(k, p[3] * .8 / d); } return v.map(x => x * k); })); return MK.paint(g, (x, y, z, nx, ny) => MK.mix(glow || shadeOf(c, .6), c, clamp(.5 + y * .7 + ny * .25, 0, 1))); };
  A.volcano = () => { const m = D ? 84 : 40, R = [[78, 0], [60, 12], [42, 27], [29, 41], [20, 53], [15, 60], [11, 57]], pos = [], idx = []; // ridged sides with lava running down three of the gullies
    R.forEach(([r, y], i) => { for (let j = 0; j < m; j++) { const a = j / m * TAU, w = 1 + (.09 * Math.sin(a * 9 + i * .3) + .05 * Math.sin(a * 17)) * (i < 5 ? 1 : .5); pos.push(Math.sin(a) * r * w, y + (i > 3 ? 1.6 * Math.sin(a * 5) : 0), Math.cos(a) * r * w); } }); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const p = i * m + j, q = i * m + (j + 1) % m; idx.push(p, q, q + m, p, q + m, p + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return MK.paint(g, (x, y, z) => { const a = Math.atan2(x, z), l = Math.max(...[.25, -.55, 1.1].map((c, i) => 1 - Math.abs(a - c - .06 * Math.sin(y * .25 + i)) / .075)); return l > 0 && y > 14 ? MK.mix(MK.mix('#3a2230', '#ff5a1f', smooth(10, 34, y)), '#ffc04a', clamp(l, 0, 1) * smooth(26, 58, y)) : MK.mix('#2a2230', '#4a3440', clamp(y / 60, 0, 1)); }); };

  // ---------- boxes with a picture on every side ----------
  // a cube with rounded edges that keeps its picture square on each face
  A.roundCube = (s, r) => { const g = new THREE.BoxGeometry(s, s, s, 4, 4, 4), P = g.attributes.position, N = g.attributes.normal, h = s / 2, i0 = h - r, U = g.attributes.uv, v = new THREE.Vector3(), c = new THREE.Vector3(); // the grid's outer rows are pulled onto the rounding
    const snap = q => { const a = Math.abs(q) / h; return Math.sign(q) * (a > .999 ? h : a > .3 ? i0 : 0); };
    for (let i = 0; i < P.count; i++) { v.set(snap(P.getX(i)), snap(P.getY(i)), snap(P.getZ(i))); const n = Math.abs(N.getX(i)) > .5 ? 0 : Math.abs(N.getY(i)) > .5 ? 1 : 2, a = [v.x, v.y, v.z]; const uv = n === 0 ? [-Math.sign(a[0]) * a[2], a[1]] : n === 1 ? [a[0], -Math.sign(a[1]) * a[2]] : [Math.sign(a[2]) * a[0], a[1]]; U.setXY(i, uv[0] / s + .5, uv[1] / s + .5);
      c.set(clamp(v.x, -i0, i0), clamp(v.y, -i0, i0), clamp(v.z, -i0, i0)); v.sub(c).normalize(); N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r); }
    return g; };
  // the barrier round the arena: a row of moulded blocks, `len` long, striped by a texture that repeats every 3 units
  A.barrier = (len) => { const prof = [[-1.25, 0], [-1.25, .3], [-.82, .75], [-.62, 1.9], [-.45, 2.12], [.45, 2.12], [.62, 1.9], [.82, .75], [1.25, .3], [1.25, 0]], n = Math.round(len / 6), L = len / n, pos = [], nor = [], uv = [], idx = []; // each block's ends step in a little, so the joints show
    let run = 0; const V = prof.map((p, i) => { if (i) run += Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]); return run; });
    for (let b = 0; b < n; b++) { const x0 = b * L - len / 2, st = [[0, .1], [.12, 0], [L - .12, 0], [L, .1]]; for (let i = 0; i < prof.length - 1; i++) { const p = prof[i], q = prof[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nz = -(q[1] - p[1]) / l * -1, ny = (q[0] - p[0]) / l, base = pos.length / 3; for (const [u, s] of st) for (const [e, k] of [[p, i], [q, i + 1]]) { pos.push(x0 + u, Math.max(0, e[1] - (e[1] > 0 ? s * .6 : 0)), e[0] * (1 - s * .6)); nor.push(0, ny, (q[1] - p[1]) / l * -1); uv.push((x0 + u) / len + .5, e[1] / 2.2); } for (let k = 0; k < 3; k++) { const a = base + k * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
  // a striped drum with a slight waist, for the pillars (texture round it)
  A.drum = (r, h) => { const p = [[r, .3], [r * .96, h * .5], [r, h - .1]].map(q => new THREE.Vector2(q[0], q[1])); return new THREE.LatheGeometry(p, S); };

  // ---------- weapons ----------
  A.rocket = () => { const G = [], sg = D ? 14 : 9, Z = g => MK.at(g, 0, 0, 0, PI / 2); G.push(MK.paint(Z(MK.turn([[.16, -.86], [.24, -.78], [.29, -.5], [.31, .1], [.31, .101], [.305, .3], [.305, .301], [.29, .62], [.3, .621], [.3, .74]], sg)), (x, y, z) => z > .6205 ? '#ff4d6d' : z > .1005 && z < .3005 ? '#ffc93c' : '#f4f4f8')); G.push(MK.paint(Z(MK.turn([[.29, .72], [.26, 1.0], [.16, 1.28], [.05, 1.4], [0, 1.42]], sg)), '#ff4d6d')); G.push(MK.paint(Z(MK.turn([[.1, -.78], [.22, -.98], [.19, -.98], [.08, -.8]], sg)), '#39334f'));
    for (let i = 0; i < 4; i++) G.push(MK.paint(MK.at(MK.at(MK.slab([[.2, -.35], [.28, -.1], [.62, -.72], [.62, -1.0], [.4, -.92], [.2, -.8]], .08, D ? .02 : 0), 0, 0, 0, PI / 2), 0, 0, 0, 0, 0, i * PI / 2 + PI / 4), '#ff4d6d')); for (const s of [-1, 1]) G.push(MK.paint(MK.ball(.1, .1, .07, 8).translate(s * .27, .08, .42), '#1b1733')); return MK.join(G); };
  A.mine = () => { const G = [lathe([[1.06, 0], [1.1, .1], [.98, .26], [.72, .4], [.52, .46]], D ? 24 : 14, '#ff4d6d', .3), lathe([[.54, .42], [.52, .56], [.4, .64], [0, .66]], D ? 20 : 12, '#39334f', 0), lathe([[1.0, .22], [1.05, .25], [1.03, .3], [.95, .29]], D ? 24 : 14, '#ffc93c', 0)]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; G.push(tint(MK.at(MK.turn([[.13, 0], [.1, .1], [.02, .34], [0, .35]], 7), Math.sin(a) * .8, .33, Math.cos(a) * .8, Math.cos(a) * .75, 0, -Math.sin(a) * .75), '#e8e5f3', 0)); } return MK.join(G); };
  A.boomerang = () => { const G = []; for (const s of [-1, 1]) for (const [o, c] of [[[[0, .55], [.5, .42], [.78, .21], [.78, -.29], [.62, -.1], [0, .1]], s > 0 ? '#ff8a3d' : '#ffb03c'], [[[.78, .21], [.92, .1], [.92, -.46], [.78, -.29]], '#ff4d6d'], [[[.92, .1], [1.05, 0], [1.3, -.42], [1.22, -.6], [1.0, -.56], [.92, -.46]], '#fff6e6']]) G.push(MK.paint(MK.at(MK.slab(s > 0 ? o : o.map(p => [-p[0], p[1]]).reverse(), .24, .05), 0, 0, .1, PI / 2), c)); return MK.join(G); };
  A.popper = () => { const G = [MK.paint(MK.blob(D ? 18 : 12, D ? 12 : 8, v => [v[0] * .64, v[1] * .66, v[2] * .64]), (x, y) => Math.abs(y) < .1 ? '#7a3e18' : '#d8823f')]; G.push(lathe([[.63, -.13], [.72, -.1], [.72, .1], [.63, .13]], D ? 20 : 12, '#7a3e18', 0)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; G.push(MK.paint(MK.ball(.07, .07, .07, 6).translate(Math.sin(a) * .73, 0, Math.cos(a) * .73), '#ffd9a8')); } G.push(lathe([[.24, .58], [.24, .78], [.17, .84], [.15, .98], [0, 1.0]], 12, '#9d98b2', 0)); G.push(MK.paint(MK.tube([[.1, .9, 0], [.42, .86, 0], [.6, .5, 0], [.68, .18, 0]], .05, 5, { sub: 3 }), '#c9c5dc')); return MK.join(G); };
  // the buffalo, as pieces: a body, a head and one leg, each around its own joint
  A.buffalo = () => {
    const sg = D ? 18 : 11, fur = '#6b4423', dark = '#38210f', mane = '#4a2c16', sub = D ? 2 : 1, wool = (g, k, f) => { const P = g.attributes.position, q = jit(9), N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const v = k * (Math.sin(P.getX(i) * 7.3 + P.getY(i) * 5.1) + Math.sin(P.getZ(i) * 8.7 - P.getY(i) * 6.3)) * .5; P.setXYZ(i, P.getX(i) + N.getX(i) * v, P.getY(i) + N.getY(i) * v, P.getZ(i) + N.getZ(i) * v); } g.computeVertexNormals(); return MK.paint(g, f); };
    const R = [[-2.35, 2.2, .5, .5, .5], [-1.9, 2.15, 1.0, .85, .85], [-1.0, 2.15, 1.12, .95, 1.0], [0, 2.3, 1.2, 1.15, 1.15], [.9, 2.55, 1.35, 1.5, 1.35], [1.6, 2.5, 1.25, 1.35, 1.2], [2.2, 2.25, .9, .85, .85]].map(r => ({ z: r[0], y: r[1], w: r[2], f: r[3], b: r[4], n: 2.2 }));
    const body = [wool(MK.loft(R, { axis: 'z', seg: sg, sub: sub + 1, cap: 'round' }), .07, (x, y, z) => MK.mix(fur, mane, smooth(-.4, .7, z - (y - 2.2) * .2)))];
    body.push(MK.paint(MK.tube([[0, 2.55, -2.35], [0, 2.1, -2.75], [0, 1.6, -2.72]], [.1, .08, .06], 6, { sub: 2 }), dark), MK.paint(MK.at(MK.ball(.16, .28, .16, 7), 0, 1.4, -2.7), '#1d1008'));
    const head = [wool(MK.loft([[-.5, .1, .7, .7, .75], [.1, .05, .72, .68, .72], [.6, -.12, .56, .48, .52], [1.05, -.28, .44, .32, .36]].map(r => ({ z: r[0], y: r[1], w: r[2], f: r[3], b: r[4], n: 2.5 })), { axis: 'z', seg: sg, sub, cap: 'round' }), .03, (x, y, z) => z > .85 ? '#8a6a50' : MK.mix(dark, mane, smooth(-.2, .7, z)))];
    head.push(wool(MK.at(MK.ball(.62, .4, .55, D ? 12 : 8), 0, .66, .02), .08, dark), wool(MK.at(MK.loft([{ y: -1.35, z: .3, w: .12, f: .12 }, { y: -.95, z: .32, w: .34, f: .26 }, { y: -.45, z: .4, w: .42, f: .4 }], { seg: 9, sub: 1, cap: 'round' }), 0, 0, 0), .05, dark));
    for (const s of [-1, 1]) head.push(MK.paint(MK.tube([[s * .55, .42, .05], [s * 1.05, .5, .1], [s * 1.28, .86, .16], [s * 1.12, 1.25, .2]], [.2, .17, .11, .02], D ? 8 : 5, { sub: D ? 4 : 2 }), (x, y) => MK.mix('#c9b48c', '#fff6e2', smooth(.5, 1.1, y))), MK.paint(MK.at(MK.ball(.3, .12, .16, 7), s * .86, .2, -.12, 0, 0, -s * .35), mane), MK.paint(MK.ball(.13, .14, .12, 8).translate(s * .56, .14, .5), '#ffffff'), MK.paint(MK.ball(.075, .085, .075, 6).translate(s * .62, .13, .58), '#14100c'), MK.paint(MK.at(cube(.34, .08, .12), s * .56, .33, .56, 0, 0, s * .45), '#1d1008'), MK.paint(MK.ball(.07, .06, .05, 6).translate(s * .17, -.26, 1.22), '#2a1a10'));
    const leg = [MK.paint(MK.loft([{ y: .25, w: .42, f: .46 }, { y: -.35, w: .33, f: .34 }, { y: -.8, w: .2, f: .2 }, { y: -1.2, w: .2, f: .2 }], { seg: D ? 10 : 7, sub, cap: 'flat' }), (x, y) => MK.mix(dark, fur, smooth(-.9, .2, y))), MK.paint(MK.loft([{ y: -1.18, w: .24, f: .26 }, { y: -1.43, w: .28, f: .32 }], { seg: D ? 10 : 7, sub: 1, cap: 'flat' }), '#17100a')];
    return { body: MK.join(body), head: MK.join(head), leg: MK.join(leg) };
  };
  return A;
};
