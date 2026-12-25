/*
 * Putterby's looks: a toy-town garden built round whichever hole is being played, and everything standing on the course.
 *
 *   const GARDEN = window.PutterGarden(THREE, S, E)     S: the shape tools, ../chromaflage/shapes.js
 *     E: { R, CUP_R, RAIL_H, GROUND_Y, pieceTop, surfAt, low, renderer, scene }   the sizes and heights the physics uses
 *   GARDEN.prepare(camera, more)   a job (below): the light, the shaders, the pictures and the far hills. Nothing may be drawn before it is done
 *   GARDEN.hole(H, number)   a job that makes a hole: { group, movers, bumps ... }. H: from prepHole; number: 1 to 18, or 0 for the daily hole
 *   GARDEN.first(hole, camera)   a job that sends a first hole to the graphics card a few things at a time, once the shaders are linked
 *   GARDEN.run(job, ms) -> done?   carries on with a job for so many ms (Infinity: to the end). Every job can be left and gone on with later
 *   GARDEN.show(hole)       puts a finished hole in the picture and takes away the one before; GARDEN.drop(hole) throws one away unseen
 *   GARDEN.ball(colour), GARDEN.paint(mesh, colour), GARDEN.roll(mesh, dx, dz)      a golf ball, its colour, and turning as it moves
 *   GARDEN.tick(dt, ball, playing)   the flag, the ducks, the windmill, wheels and the wooden people
 *   GARDEN.cheer(x, y, z, plain) and GARDEN.splash(x, y, z)   confetti (and the people hop; plain: only that), and drops of water
 *   GARDEN.flag()   the flag's cloth on the hole being played, for the Locker (locker.js) to put another in its place
 *   GARDEN.light()          plainer shapes for every hole started from now on, for a computer that is struggling
 *
 * STYLE  Mood: sunny, tidy, hand-made. Everything is a painted wooden toy: round ends, thick rims, one colour to a piece.
 *        Palette: warm lawn, cooler felt, cream trim, one main and one second colour for each hole (THEME), gold for knobs.
 *        Light: one warm sun with soft shadows and a blue sky that shows in the gloss. Nothing on the course is as bright as the ball.
 *
 * LOOKS ONLY. Where a ball bounces, sinks or splashes is worked out in index.html from the hole's numbers, so what stands on the
 * course fills the same space here: a rail is RAIL_H high and 10 cm thick, a bumper's rubber ring is q.r wide at the height
 * of the ball, a gate fills its w x l box, a spinner is a bar with round ends th thick, a pond or bunker is cut out of the
 * felt exactly where the ball gets wet or slows down, and the loop's track has its floor where the ball rolls.
 *
 * Every solid thing on the course is one mesh (vertex colours, and how shiny each part is in `rg`), everything solid round it a
 * second one (MAT.town: it goes see-through where it would hide your ball), the grass and flowers a third, and only what moves
 * is a mesh of its own. `low` (phones and slow computers) makes the same shapes with far fewer triangles.
 */
window.PutterGarden = function (THREE, S, E) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, floor } = Math, { rbox, turn, curve, tube, beam, slab } = S;
  const { R, CUP_R, RAIL_H, GROUND_Y, pieceTop, surfAt, renderer, scene } = E, GY = GROUND_Y; let low = E.low;
  const hypot = (a, b, c) => Math.sqrt(a * a + b * b + (c === undefined ? 0 : c * c));   // (Math.hypot is many times slower, and this file asks a lot)
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const seeded = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  S.hi = !low;

  // ---------- colours (as they look on screen; turned into light once, in lin) ----------
  const C = {
    cream: '#fdeac4', white: '#fbf4e6', gold: '#f7b733', dark: '#3b3440', iron: '#5b5763', wood: '#b57b48', bark: '#8a5c3c', stone: '#c4b79d', stone2: '#ab9f8a', stone3: '#d1c4a8',
    red: '#ea5548', blue: '#3f86dd', sky: '#7cc4ee', yellow: '#ffcb45', green: '#5cb562', pink: '#f58fb0', purple: '#8b6be0', teal: '#2fb0a6', orange: '#f7914a', glass: '#a9dcf2', soil: '#7b5238', sand: '#f0d49a',
    leaf: '#5fa23e', leaf2: '#4b9145', leaf3: '#7fb84a', leaf4: '#3f7f4a', stem: '#5f9a3c'
  };
  // main colour of the rails, the second colour (post knobs, gates), and what stands round the hole: [what, x, z, turned to, size, extra]
  const THEME = {
    'Welcome Mat': { a: C.red, b: C.gold, set: [['cottage', 3.7, 5.4, -PI / 2 - .25, 1.05, [C.cream, C.red]], ['cottage', -4.4, 9.4, PI / 2 + .35, .95, ['#ffe0c2', C.blue]], ['fence', 2.05, .1, 2.05, 3.3], ['bunting', -2.1, 13.2, 2.1, 13.2]] },
    'Bumper Garden': { a: C.green, b: C.red, set: [['toadhouse', 4.7, 7.6, -PI / 2 - .2, 1.15], ['ring', -4.4, 6.2], ['toadhouse', -4.9, 11.4, PI / 2 + .4, .75]] },
    Gatekeepers: { a: C.blue, b: C.yellow, set: [['station', 5.9, 2.2, -2.2, 1], ['train', 4.9, 5.5, 0, 1], ['signal', 1.75, 5.6, PI, 1], ['signal', 7.9, 5.7, PI, 1], ['cottage', -5.3, 5.4, PI / 2 + .2, .95, ['#ffe9c9', C.teal]]] },
    'Sandbar Bend': { a: C.teal, b: C.orange, set: [['beach', 3.9, 5.4], ['hut', 4.5, 3.5, -PI / 2, 1, [C.sky, C.white]], ['hut', 4.6, 5.2, -PI / 2, 1, [C.yellow, C.white]], ['hut', 4.5, 6.9, -PI / 2, 1, [C.pink, C.white]], ['shade', 2.9, 8.2], ['palm', -3.1, 8.8, .4, 1], ['palm', 3.6, 11.3, 2, 1.15], ['bucket', 2.7, 4.5, 0, 1]] },
    'Loop-de-Loop': { a: C.purple, b: C.yellow, set: [['tent', 4.9, 9.4, -PI / 2, 1.1], ['balloons', -2.5, 7.4], ['balloons', 2.35, 4.4], ['bunting', 2.3, 5.4, 2.3, 8.2], ['tent', -5.2, 11.5, PI / 2, .7]] },
    'Top Shelf': { a: C.orange, b: C.blue, set: [['blocks', 3.9, 5.6], ['books', -4.1, 8.4, .5, 1], ['crayons', 3.6, 10.4], ['blocks', -3.4, 3.9]] },
    'Island Hop': { a: C.sky, b: C.red, set: [['lighthouse', 3.9, 7.9, -PI / 2, 1], ['boat', 2.5, 4.6, .7, 1], ['boat', -4.6, 9.9, 2.2, .85], ['cottage', -5.4, 5.6, PI / 2, .9, [C.white, C.sky]]] },
    'Spin Cycle': { a: C.pink, b: C.teal, set: [['windmill', 4.9, 8.2, -PI / 2 - .3, 1.1], ['pinwheel', 1.9, 1.6, PI, 1], ['pinwheel', 1.9, 3.2, PI, 1.2], ['pinwheel', -3.3, 4.4, PI, 1.1], ['fence', 2.0, 11, 2.0, 13.6]] },
    'Grand Tour': { a: C.red, b: C.gold, set: [['castle', 7.3, 6.6, -2.3, 1.15], ['bunting', 2.9, 14.6, 8.6, 14.6], ['cottage', -5, 6.6, PI / 2 + .2, .95, [C.cream, C.purple]], ['windmill', -5.6, 13.6, PI / 2, .85]] },
    // the back nine
    'Corner Pocket': { a: C.teal, b: C.yellow, set: [['blocks', 3.5, 3.3], ['crayons', -2.9, 5.4], ['cottage', -4.8, 2.4, PI / 2 + .2, .95, [C.white, C.teal]], ['pinwheel', 6.8, 5.6, PI, 1.1]] },
    'Camel Humps': { a: C.orange, b: C.blue, set: [['beach', 4.1, 6.2], ['palm', 2.3, 3.4, .4, 1], ['palm', 5.6, 8.8, 2.4, 1.1], ['palm', -3.1, 9.6, 1.2, 1], ['tent', -4.7, 5.2, PI / 2, .85], ['shade', 3.6, 6.9]] },
    'Three Pipes': { a: C.green, b: C.pink, set: [['toadhouse', 4.4, 5.6, -PI / 2 - .2, 1], ['toadhouse', -4.7, 10.6, PI / 2 + .3, .8], ['ring', 4.6, 11.4]] },
    'Windmill Lane': { a: C.sky, b: C.red, set: [['cottage', 4.6, 8.8, -PI / 2 - .2, 1, [C.cream, C.blue]], ['pinwheel', 1.9, 1.2, PI, 1], ['pinwheel', 1.9, 2.8, PI, 1.2], ['fence', -3.1, 7.4, -3.1, 11.2], ['toadhouse', -5.3, 4.2, PI / 2 + .2, .8]] },
    'Toll Bridge': { a: C.purple, b: C.gold, set: [['castle', 6.6, 9.4, -PI / 2 - .3, 1.05], ['boat', -3, 4.6, .5, 1], ['boat', -3.7, 7.1, 2.4, .85], ['bunting', -1.6, 14.2, 3.2, 14.2]] },
    Molehill: { a: C.pink, b: C.green, set: [['ring', 5, 4.4], ['toadhouse', -5.4, 9.2, PI / 2 + .3, 1], ['cottage', 5.6, 9.8, -PI / 2 - .3, .95, ['#ffe9c9', C.green]]] },
    'Double Bank': { a: C.yellow, b: C.blue, set: [['station', -4, 5.4, PI / 2 + .1, .95], ['train', 4.1, 2, .1, 1], ['signal', 1.7, 7, PI, 1], ['cottage', 1, 10.6, 2.6, .85, [C.cream, C.red]]] },
    Cascade: { a: C.blue, b: C.orange, set: [['lighthouse', 4.4, 8.4, -PI / 2, 1], ['boat', -3.4, 9.6, 1.8, 1], ['hut', 4.6, 4.4, -PI / 2, 1, [C.sky, C.white]], ['hut', 4.5, 2.7, -PI / 2, 1, [C.pink, C.white]]] },
    'Homeward Bound': { a: C.red, b: C.gold, set: [['castle', 4.1, 2.9, -2.5, 1], ['cottage', -4.6, 5.8, PI / 2 + .2, .95, [C.cream, C.purple]], ['windmill', -4.9, 10.8, PI / 2, .8], ['bunting', -1.2, 14.2, 4.8, 14.2]] },
    daily: { a: C.yellow, b: C.purple, set: [] }
  };

  // ---------- making shapes: each is one colour, kept in a list, then the list is one mesh ----------
  const lin = (() => { const m = {}; return (h) => m[h] || (m[h] = (() => { const c = new THREE.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; })()); })();
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  // Everything here is made in jobs: generators that stop often, so that the page never freezes. `parts` is the list the shapes go into and
  // `B` the hole being made; each job has its own, put in place while it runs, so one can be left half done while another goes on.
  let parts = [], B = null;
  const job = (gen, B) => ({ gen, B: B || null, parts: [], done: false, out: null });
  function run(j, ms) {
    if (j.done) return true; const P0 = parts, B0 = B, end = performance.now() + ms; parts = j.parts; B = j.B; hurry = ms === Infinity;
    try { do { const q = j.gen.next(); if (q.done) { j.done = true; j.out = q.value; } else if (q.value === 'wait' && !hurry) break; } while (!j.done && performance.now() < end); } finally { j.parts = parts; parts = P0; B = B0; }
    return j.done;
  }
  const all = (gen) => { let q; do q = gen.next(); while (!q.done); return q.value; };
  // o: r how rough (.42 painted wood), leaf: shaded and mottled like leaves, y0: where it stands (it is darker there), k: how dark, soft: goes with the leaves and flowers (both sides drawn, moves in the wind)
  const add = (hex, fn, o) => { const g = S.G(); fn(g); parts.push({ g, c: lin(hex), o: o || {} }); return g; };
  const DULL = { r: .9 }, LEAF = { r: .95, leaf: 1 }, SHINY = { r: .2 };
  // what fn makes, stood at (x, y, z), turned by ry and s times as big
  const stand = (x, y, z, ry, s, fn) => { const was = parts; parts = []; fn(); for (const p of parts) p.g.move(0, { x, y, z, ry: ry || 0, sx: s, sy: s, sz: s }); was.push(...parts); parts = was; };
  function* meshing(list, mat, y0) {
    let n = 0, m = 0, since = 0; for (const p of list) { n += p.g.n; m += p.g.I.length; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), G = new Float32Array(n), I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let v = 0, i = 0;
    for (const { g, c, o } of list) {
      P.set(g.P, v * 3); N.set(g.N, v * 3); const base = o.y0 == null ? y0 : o.y0, dark = o.k == null ? .42 : o.k, W = o.sway;
      for (let q = 0; q < g.n; q++) {
        const y = g.P[q * 3 + 1], ny = g.N[q * 3 + 1]; let k = 1 - dark * (1 - smooth(0, .22, y - base)); if (o.leaf) k *= .8 + .26 * ny; else if (ny < -.5) k *= .86; if (g.S) k *= g.S[q];
        K[(v + q) * 3] = c[0] * k * (o.leaf ? .96 + .07 * ny : 1); K[(v + q) * 3 + 1] = c[1] * k; K[(v + q) * 3 + 2] = c[2] * k * (o.leaf ? 1.04 - .1 * ny : 1); G[v + q] = W != null ? max(0, y - W) : (o.leaf ? 2 : 0) + (o.r == null ? .42 : o.r);
      }
      for (let q = 0; q < g.I.length; q++) I[i + q] = g.I[q] + v; v += g.n; i += g.I.length; if ((since += g.n) > 3000) { since = 0; yield; }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(K, 3)); geo.setAttribute('rg', new THREE.BufferAttribute(G, 1)); geo.setIndex(new THREE.BufferAttribute(I, 1));
    const me = new THREE.Mesh(geo, mat); me.castShadow = me.receiveShadow = true; return me;
  }
  const mesh = (list, mat, y0) => all(meshing(list, mat, y0));
  // what fn makes, as a mesh of its own
  const alone = (fn, y0, mat) => { const was = parts; parts = []; fn(); const m = mesh(parts, mat || MAT.solid, y0 == null ? -9 : y0); parts = was; return m; };

  // the usual pieces
  const box = (hex, x0, y0, z0, x1, y1, z1, r, o) => add(hex, (g) => rbox(g, x0, y0, z0, x1, y1, z1, r == null ? .02 : r, (o && o.s) || 1, o && o.shape), o);
  const lathe = (hex, prof, seg, x, y, z, o) => add(hex, (g) => turn(g, prof, seg, { x: x || 0, y: y || 0, z: z || 0 }), o);
  const ball = (hex, r, x, y, z, seg, o, sy) => { const n = low ? 4 : max(5, (seg || 14) >> 1), p = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * PI; p.push([max(0, cos(a) * r), sin(a) * r * (sy || 1)]); } return lathe(hex, p, seg || 14, x, y, z, o); };
  const rod = (hex, a, b, r, seg, o) => add(hex, (g) => tube(g, [a, b], r, seg || 8), o);
  const pipe = (hex, pts, r, seg, n, o) => add(hex, (g) => tube(g, curve(pts, n || 4), r, seg || 8), o);
  // a round lump of leaves, r across, a little uneven
  // (`balls`: the points of a ball cut from triangles, each once, and which three make each triangle)
  const balls = {}, ballOf = (n) => balls[n] || (balls[n] = (() => {
    const geo = new THREE.IcosahedronGeometry(1, n), q = geo.attributes.position, map = new Map(), P = [], I = [];
    for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), key = Math.round(X * 4e3) + ',' + Math.round(Y * 4e3) + ',' + Math.round(Z * 4e3); let id = map.get(key); if (id === undefined) { id = P.length / 3; P.push(X, Y, Z); map.set(key, id); } I.push(id); }
    geo.dispose(); return { P, I };
  })());
  const puff = (hex, r, x, y, z, rnd, sy, o) => add(hex, (g) => {
    const { P: Q, I } = ballOf(low ? 1 : r > .32 ? 3 : 2), a = rnd() * 9, b = rnd() * 9, f = 1.7, P = g.P, N = g.N = new Array(Q.length).fill(0);
    for (let i = 0; i < Q.length; i += 3) { const X = Q[i], Y = Q[i + 1], Z = Q[i + 2], d = 1 + .045 * sin(X * f * 3 + a) * sin(Y * f * 3.4 + b) + .05 * sin(Z * f * 2.6 - a + Y * 2) + .02 * sin((X + Z) * 9 + b); P.push(x + X * d * r, y + Y * d * r * (sy || 1), z + Z * d * r); }
    for (let t = 0; t < I.length; t += 3) { // smooth shading: every point faces the way the triangles round it do on average
      const A = I[t] * 3, B = I[t + 1] * 3, C = I[t + 2] * 3, x0 = P[A], y0 = P[A + 1], z0 = P[A + 2], ax = P[B] - x0, ay = P[B + 1] - y0, az = P[B + 2] - z0, bx = P[C] - x0, by = P[C + 1] - y0, bz = P[C + 2] - z0, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      N[A] += nx; N[A + 1] += ny; N[A + 2] += nz; N[B] += nx; N[B + 1] += ny; N[B + 2] += nz; N[C] += nx; N[C + 1] += ny; N[C + 2] += nz;
    }
    for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } g.I = I;
  }, o || LEAF);
  // a flat shape standing up and facing +z, d thick, its back at z
  const plate = (hex, out, d, x, y, z, b, o) => add(hex, (g) => slab(g, out, { o: [x, y, z], u: [1, 0, 0], v: [0, 1, 0] }, d, b == null ? min(.012, d * .4) : b, 0), o);
  const arch = (w, h) => { const o = [[-w / 2, 0], [w / 2, 0]], n = low ? 4 : 8, r = w / 2; for (let i = 0; i <= n; i++) { const a = i / n * PI; o.push([cos(a) * r, h - r + sin(a) * r]); } return o; };
  const disc = (r, n) => { const o = []; n = low ? max(6, n >> 1) : n; for (let i = 0; i < n; i++) o.push([cos(i / n * TAU) * r, sin(i / n * TAU) * r]); return o; };
  const starOut = (r, k, n) => { const o = []; for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i / (n * 2) * TAU, q = i % 2 ? r * k : r; o.push([cos(a) * q, sin(a) * q]); } return o; };

  // ---------- pictures: felt, lawn, sand, stone, ripples, the ball's dimples ----------
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = (c, o) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 2 : 8; if (!o || !o.data) t.encoding = THREE.sRGBEncoding; return t; };
  // They are painted in prepare(), one after the other and a little at a time, because they share one list of random numbers (rt)
  const paints = [], later = (w, h, o, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = tex(c, o); paints.push([t, () => draw(c.getContext('2d'), w, h)]); return t; };
  // a bumpy surface from how high it is at each point (0 to 1), as three.js wants it; wraps round at the edges
  function* normals(c, w, h, H, k) {
    const im = c.createImageData(w, h), D = im.data; for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { const l = H[y * w + (x + w - 1) % w], r = H[y * w + (x + 1) % w], u = H[((y + h - 1) % h) * w + x], d = H[((y + 1) % h) * w + x]; let nx = (l - r) * k, ny = (d - u) * k; const q = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * w + x) * 4; D[i] = (nx * q * .5 + .5) * 255; D[i + 1] = (ny * q * .5 + .5) * 255; D[i + 2] = (q * .5 + .5) * 255; D[i + 3] = 255; } if (y % 24 === 23) yield; } c.putImageData(im, 0, 0);
  }
  const T = {}, rt = seeded(77);
  // felt: short fibres. White, because the green is in the points (darker beside a rail)
  T.felt = later(256, 256, 0, function* (c, w) { c.fillStyle = '#ececec'; c.fillRect(0, 0, w, w); for (let i = 0; i < 11000; i++) { const v = rt(); c.strokeStyle = v > .5 ? 'rgba(255,255,255,' + (v - .5) * .5 + ')' : 'rgba(80,110,95,' + (.5 - v) * .3 + ')'; const x = rt() * w, y = rt() * w, a = rt() * TAU, l = 1.5 + rt() * 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * l, y + sin(a) * l); c.stroke(); if (i % 800 === 799) yield; } });
  // lawn: blades in three greens over soft patches
  T.lawn = later(512, 512, 0, function* (c, w) {
    c.fillStyle = '#d9e2c4'; c.fillRect(0, 0, w, w); const wrap = (x, y, r, col) => { for (const a of [-w, 0, w]) for (const b of [-w, 0, w]) { if (x + a < -r || x + a > w + r || y + b < -r || y + b > w + r) continue; const g = c.createRadialGradient(x + a, y + b, 0, x + a, y + b, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x + a - r, y + b - r, r * 2, r * 2); } };
    for (let i = 0; i < 26; i++) wrap(rt() * w, rt() * w, 40 + rt() * 70, i % 2 ? 'rgba(255,255,226,.22)' : 'rgba(118,146,92,.2)');
    c.lineWidth = 1.6; const cols = ['rgba(255,255,236,', 'rgba(150,176,110,', 'rgba(96,124,72,']; for (let i = 0; i < 15000; i++) { const x = rt() * w, y = rt() * w, a = -PI / 2 + (rt() - .5) * 1.5, l = 4 + rt() * 7; c.strokeStyle = cols[i % 3] + (.18 + rt() * .3).toFixed(2) + ')'; for (const X of x < 12 ? [x, x + w] : x > w - 12 ? [x, x - w] : [x]) for (const Y of y < 12 ? [y, y + w] : [y]) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + cos(a) * l, Y + sin(a) * l); c.stroke(); } if (i % 800 === 799) yield; }
  });
  T.sand = later(256, 256, 0, function* (c, w) { c.fillStyle = '#eecf92'; c.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const v = rt(); c.fillStyle = v > .5 ? 'rgba(255,248,226,' + (v - .5) * .9 + ')' : 'rgba(150,108,56,' + (.5 - v) * .6 + ')'; c.fillRect(rt() * w, rt() * w, 1.5, 1.5); if (i % 1500 === 1499) yield; } });
  T.rake = later(128, 128, { data: 1 }, function* (c, w) { const H = new Float32Array(w * w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const q = y / w * 8 + .28 * sin(x / w * TAU) + .1 * sin(x / w * TAU * 3 + 1); H[y * w + x] = .5 + .5 * cos(q * TAU) + (rt() - .5) * .12; } yield* normals(c, w, w, H, 1.5); });
  T.water = later(128, 128, { data: 1 }, function* (c, w) { const H = new Float32Array(w * w), W = []; for (let i = 0; i < 14; i++) W.push([Math.round((rt() - .5) * 9), Math.round((rt() - .5) * 9) || 1, rt() * TAU, .4 + rt()]); for (let y = 0; y < w; y++) { for (let x = 0; x < w; x++) { let h = 0; for (const [a, b, p, k] of W) h += k * sin((x * a + y * b) / w * TAU + p); H[y * w + x] = h; } if (y % 32 === 31) yield; } yield* normals(c, w, w, H, .34); });
  // the walls under the course: rounded stones in courses. The picture and its bumps are drawn from the same stones; 1.6 m by .8 m
  { const w = 512, h = 256, H = new Float32Array(w * h);
    T.stone = later(w, h, 0, function* (c) {
      const im = c.createImageData(w, h), D = im.data, rows = [], RH = [52, 44, 58, 48, 54]; let y0 = 0; for (const rh of RH) { let x = 0; const list = [], off = rt() * 60; while (x < w - 20) { let l = 48 + rt() * 56; if (x + l > w - 34) l = w - x; list.push([x, l, rt(), rt()]); x += l; } rows.push([y0, rh, list, off]); y0 += rh; }
      for (let y = 0; y < h; y++) { const row = rows.find((r) => y < r[0] + r[1]) || rows[rows.length - 1]; for (let x = 0; x < w; x++) { const X = (x + row[3]) % w, s = row[2].find((q) => X < q[0] + q[1]) || row[2][row[2].length - 1], ex = min(X - s[0], s[0] + s[1] - X), ey = min(y - row[0], row[0] + row[1] - y), r = 13, dx = max(0, r - ex + 1.5), dy = max(0, r - ey + 1.5), d = r - hypot(dx, dy), k = smooth(0, 8, d), i = (y * w + x) * 4, t = .9 + s[2] * .16, n = (rt() - .5) * .07;
        H[y * w + x] = k + n * .8; const base = s[3] < .33 ? [226, 206, 172] : s[3] < .66 ? [205, 190, 166] : [236, 222, 196], g = lerp(.6, 1, k) * t + n; D[i] = clamp(base[0] * g, 0, 255); D[i + 1] = clamp(base[1] * g, 0, 255); D[i + 2] = clamp(base[2] * g, 0, 255); D[i + 3] = 255; } if (y % 16 === 15) yield; } c.putImageData(im, 0, 0); });
    T.stoneN = later(w, h, { data: 1 }, (c) => normals(c, w, h, H, 2.2)); }
  // the ball: dimples all over, and a cream band and two cream spots, so that you can see it roll
  { const w = 512, h = 256;
    T.ballN = later(w, h, { data: 1 }, function* (g) {
      const n = 190, D = []; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * PI * (3 - Math.sqrt(5)); D.push([cos(a) * r, y, sin(a) * r]); }
      const rows = new Float32Array(w * h).fill(1), rr = .098, cut = cos(rr), S = [], K = []; for (let x = 0; x < w; x++) { const t = (x + .5) / w * TAU; S.push(sin(t)); K.push(cos(t)); }
      let k = 0; for (const [X, Y, Z] of D) { const la = Math.acos(Y), y0 = max(0, floor((la - rr) / PI * h)), y1 = min(h - 1, Math.ceil((la + rr) / PI * h));
        for (let y = y0; y <= y1; y++) { const p = (y + .5) / h * PI, sy = sin(p), cy = cos(p), far = (cut - cy * Y) / (sy * Math.sqrt(X * X + Z * Z)); if (far >= 1) continue; // only the part of the row this dimple can reach
          const mid = Math.atan2(Z, -X) / TAU * w - .5, half = far <= -1 ? w / 2 : Math.acos(far) / TAU * w + 2, a = Math.ceil(mid - half), b = min(a + w - 1, floor(mid + half)); for (let q = a; q <= b; q++) { const x = ((q % w) + w) % w, d = -K[x] * sy * X + cy * Y + S[x] * sy * Z; if (d > cut) { const q = Math.acos(min(1, d)) / rr; rows[y * w + x] = min(rows[y * w + x], q * q * (2 - q * q)); } } } if (++k % 30 === 0) yield; }
      yield* normals(g, w, h, rows, 1.5); });
    T.ball = later(w, h, { data: 1 }, function* (c) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(0, h * .455, w, h * .09); for (const x of [0, w / 2, w]) { c.save(); c.translate(x, h * .245); c.beginPath(); c.ellipse(0, 0, 13, 9, 0, 0, TAU); c.fill(); c.restore(); } for (const x of [w / 4, w * 3 / 4]) { c.beginPath(); c.ellipse(x, h * .755, 13, 9, 0, 0, TAU); c.fill(); } }); }
  T.blob = new THREE.CanvasTexture(canvas(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));

  // ---------- materials ----------
  const time = { value: 0 }, NOISE = 'float gh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}';
  const std = (o) => new THREE.MeshStandardMaterial(o), MAT_SKY = new THREE.Vector3(.95, 1.12, 1.3);
  // lawn, felt and leaves cover most of the picture and never shine: the cheaper material, with the light of the sky added by hand
  const plain = (o) => { const m = new THREE.MeshLambertMaterial(o); m.onBeforeCompile = (s) => { s.uniforms.gS = { value: MAT_SKY }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 gS;').replace('#include <lights_lambert_vertex>', '#include <lights_lambert_vertex>\nvIndirectFront+=gS;'); }; return m; };
  const MAT = {
    solid: std({ vertexColors: true, roughness: .5 }), soft: std({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }),
    felt: plain({ map: T.felt, vertexColors: true }), sand: std({ map: T.sand, normalMap: T.rake, roughness: 1, vertexColors: true }),
    water: std({ color: new THREE.Color('#4fc3e0').convertSRGBToLinear(), normalMap: T.water, roughness: .1, transparent: true, opacity: .62 }),
    wall: std({ map: T.stone, normalMap: T.stoneN, roughness: .92, vertexColors: true }), lawn: plain({ map: T.lawn, vertexColors: true }),
    cup: new THREE.MeshBasicMaterial({ color: '#0d120f' }), paint: std({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    sky: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }), cloud: std({ vertexColors: true, roughness: 1, fog: false, emissive: '#b9cfe2', emissiveIntensity: .5 })
  };
  MAT.sky.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z=gl_Position.w;'); };
  MAT.wall.normalScale.set(1.1, 1.1); MAT.sand.normalScale.set(.8, .8); MAT.water.normalScale.set(.55, .55); MAT.sand.envMapIntensity = MAT.wall.envMapIntensity = .6; MAT.soft.envMapIntensity = .7; MAT.water.envMapIntensity = 1.3;
  MAT.solid.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rg;varying float vRg;varying vec3 vGp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRg=rg;vGp=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRg;varying vec3 vGp;' + (low ? '' : NOISE)).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRg>1.5?vRg-2.:vRg;' + (low ? '' : 'if(vRg>1.5)diffuseColor.rgb*=.66+.38*gn(vGp*17.)+.3*gn(vGp*43.);'));
  };
  // the same for everything off the course, and see-through where it stands between you and your ball
  const eye = { value: new THREE.Vector4(0, 0, 0, 0) }; MAT.town = MAT.solid.clone();
  MAT.town.onBeforeCompile = (s) => {
    MAT.solid.onBeforeCompile(s); s.uniforms.gE = eye; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 gE;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(gE.w>0.){vec3 b=(viewMatrix*vec4(gE.xyz,1.)).xyz,v=-vViewPosition;float t=dot(v,b)/dot(b,b);if(t<.97){float d=length(v-b*max(t,0.)),n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(n>smoothstep(.3,.75,d))discard;}}');
  };
  MAT.town.customProgramCacheKey = () => 'town';
  MAT.soft.onBeforeCompile = (s) => {
    s.uniforms.gT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rg;uniform float gT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float w=rg*rg*.9;transformed.x+=w*(sin(gT*1.7+position.x*1.3+position.z*.9)+.5*sin(gT*3.1+position.z*3.));transformed.z+=w*.7*sin(gT*1.3+position.x*1.1);}');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');   // lit from above whichever side is seen
  };

  // ---------- the course ----------
  const near = (a, b) => abs(a - b) < 1e-3, surfIn = (H, x, z) => H.P.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
  const wallDist = (H, x, z) => { let d = 9; for (const w of H.W) { const ex = w.bx - w.ax, ez = w.bz - w.az, u = clamp(((x - w.ax) * ex + (z - w.az) * ez) / (ex * ex + ez * ez || 1), 0, 1), q = hypot(x - w.ax - ex * u, z - w.az - ez * u) - .05; if (q < d) d = q; } for (const b of H.B) { const q = hypot(x - b.x, z - b.z) - b.r * .8; if (q < d) d = q; } return d; };
  // a flat patch over a grid of lines, colours from shade(x, z), leaving out the squares skip(x, z) says are not felt. s: metres to one picture
  function sheet(xs, zs, y, col, shade, skip, mat, s) {
    const P = [], N = [], K = [], U = [], I = [], c = lin(col), nx = xs.length, nz = zs.length, e = .001;
    for (const z of zs) for (const x of xs) { const h = y(x, z), k = shade(x, z), gx = (y(x + e, z) - y(x - e, z)) / (2 * e), gz = (y(x, z + e) - y(x, z - e)) / (2 * e), l = hypot(gx, 1, gz); P.push(x, h, z); N.push(-gx / l, 1 / l, -gz / l); K.push(c[0] * k, c[1] * k, c[2] * k); U.push(x / s, -z / s); }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { if (skip && skip((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; const a = j * nx + i, b = a + 1, d = a + nx, f = d + 1; I.push(a, d, f, a, f, b); }
    return { P, N, K, U, I };
  }
  function flat(list, mat) { // several such patches as one mesh
    const g = new THREE.BufferGeometry(), P = [], N = [], K = [], U = [], I = []; for (const q of list) { const v = P.length / 3; for (const a of q.P) P.push(a); for (const a of q.N) N.push(a); for (const a of q.K) K.push(a); for (const a of q.U) U.push(a); for (const a of q.I) I.push(a + v); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  const lines = (a, b, step, extra) => { let L = [a, b]; const n = max(1, Math.round((b - a) / step)); for (const e of extra) if (e > a + 1e-3 && e < b - 1e-3 && !L.some((q) => near(q, e))) L.push(e); const fixed = L.slice(); for (let i = 1; i < n; i++) { const v = a + (b - a) * i / n; if (!fixed.some((q) => abs(q - v) < step * .4)) L.push(v); } return L.sort((p, q) => p - q); };
  const FELT = '#35b06e', inside = (p, x, z) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1;

  function* course(H, th, G) {
    const felt = [], sand = [], pond = [], water = [], paint = [], wallQ = [], ovs = H.P.filter((p) => p.ov), step = low ? .22 : .12, CX = H.cup[0], CZ = H.cup[1], CS = .23;
    const green = (x, z, h) => { const stripe = (floor((z + 40) / .5) & 1) ? 1.045 : .955, d = wallDist(H, x, z); return stripe * lerp(.52, 1, smooth(-.02, .17, d)) * (1 + .05 * h); };
    const chevron = (x, y, z, dx, dz, w, col) => { const l = lin(col), q = { P: [], N: [], K: [], U: [], I: [] }, t = .075, sx = -dz, sz = dx; for (const s of [-1, 1]) { const v = q.P.length / 3; for (const [a, b] of [[0, 0], [s * w, -w * .62], [s * w, -w * .62 - t * 1.25], [0, -t * 1.25]]) { const X = x + sx * a + dx * b, Z = z + sz * a + dz * b; q.P.push(X, y(X, Z) + .0025, Z); q.N.push(0, 1, 0); q.K.push(...l); q.U.push(0, 0); } if (s < 0) q.I.push(v, v + 1, v + 2, v, v + 2, v + 3); else q.I.push(v, v + 2, v + 1, v, v + 3, v + 2); } paint.push(q); };
    const quad = (list, p, k, n, uv) => { const q = { P: [], N: [], K: [], U: [], I: [0, 1, 2, 0, 2, 3] }; p.forEach((a, i) => { q.P.push(...a); q.N.push(...n); q.K.push(k[i], k[i], k[i]); q.U.push(...uv[i]); }); list.push(q); };
    for (const p of H.P) {
      if (p.ov) continue; yield; const y = (x, z) => pieceTop(p, x, z);
      // the walls down to the ground, darker where they meet it. A side joined to another piece just as high is left out
      const side = (ax, az, bx, bz, nx, nz) => {
        const other = [0, .5, 1].every((t) => { const X = lerp(ax, bx, clamp(t, .01, .99)) + nx * .02, Z = lerp(az, bz, clamp(t, .01, .99)) + nz * .02; return H.P.some((q) => q !== p && !q.ov && inside(q, X, Z) && pieceTop(q, X, Z) >= y(clamp(X, p.x0, p.x1), clamp(Z, p.z0, p.z1)) - .005); }); if (other) return;
        const ha = y(ax, az) + (p.t === 'w' ? -.01 : -.012), hb = y(bx, bz) + (p.t === 'w' ? -.01 : -.012), L = hypot(bx - ax, bz - az), n = max(1, Math.ceil(L / 1.5)), u0 = (ax + az) / 1.6;
        for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, X0 = lerp(ax, bx, t0), Z0 = lerp(az, bz, t0), X1 = lerp(ax, bx, t1), Z1 = lerp(az, bz, t1), h0 = lerp(ha, hb, t0), h1 = lerp(ha, hb, t1), U0 = u0 + L * t0 / 1.6, U1 = u0 + L * t1 / 1.6, v = (h) => (h - GY) / .8, m0 = min(GY + .16, h0), m1 = min(GY + .16, h1);
          const N = [nx, 0, nz]; quad(wallQ, [[X0, GY, Z0], [X1, GY, Z1], [X1, m1, Z1], [X0, m0, Z0]], [.5, .5, .95, .95], N, [[U0, 0], [U1, 0], [U1, v(m1)], [U0, v(m0)]]); quad(wallQ, [[X0, m0, Z0], [X1, m1, Z1], [X1, h1, Z1], [X0, h0, Z0]], [.95, .95, 1, 1], N, [[U0, v(m0)], [U1, v(m1)], [U1, v(h1)], [U0, v(h0)]]); }
        // an open edge the ball can roll off: a striped lip just below the felt (or stones, beside water)
        const open = (X, Z) => !H.W.some((w) => { const ex = w.bx - w.ax, ez = w.bz - w.az, u = clamp(((X - w.ax) * ex + (Z - w.az) * ez) / (ex * ex + ez * ez || 1), 0, 1); return hypot(X - w.ax - ex * u, Z - w.az - ez * u) < .03; }) && !H.P.some((q) => q !== p && !q.ov && inside(q, X + nx * .02, Z + nz * .02) && (p.t === 'w' || pieceTop(q, X, Z) >= y(X, Z) - .005));
        const K = max(2, Math.round(L / .23)); for (let i = 0; i < K; i++) {
          const t0 = i / K, t1 = (i + 1) / K, X = lerp(ax, bx, (t0 + t1) / 2), Z = lerp(az, bz, (t0 + t1) / 2); if (!open(X, Z)) continue; const q = (t) => [lerp(ax, bx, t) + nx * .012, lerp(ha, hb, t) - .02, lerp(az, bz, t) + nz * .012], l = L / K / 2 - .006;
          if (p.t !== 'w') add(i % 2 ? C.white : th.b, (g) => tube(g, [q(t0), q(t1)], .03, 8), { k: 0 });
          else box([C.stone, C.stone2, C.stone3][i % 3], X - (nz ? l : .07), GY + .1, Z - (nz ? .07 : l), X + (nz ? l : .07), ha + .045, Z + (nz ? .07 : l), .022, { r: .9, s: 2 });
        }
      };
      side(p.x1, p.z0, p.x0, p.z0, 0, -1); side(p.x0, p.z1, p.x1, p.z1, 0, 1); side(p.x0, p.z0, p.x0, p.z1, -1, 0); side(p.x1, p.z1, p.x1, p.z0, 1, 0); yield;
      if (p.t === 'w') { basin(p.x0, p.z0, p.x1, p.z1, p.h0 - .03, .12, 1); continue; }
      const cup = inside(p, CX, CZ), ex = [p.x0 + .1, p.x0 + .2, p.x1 - .1, p.x1 - .2], ez = [p.z0 + .1, p.z1 - .1], here = ovs.filter((o) => o.x0 < p.x1 && o.x1 > p.x0 && o.z0 < p.z1 && o.z1 > p.z0); for (const o of here) { ex.unshift(o.x0, o.x1); ez.unshift(o.z0, o.z1); } if (cup) { ex.unshift(CX - CS, CX + CS); ez.unshift(CZ - CS, CZ + CS); }
      for (const b of H.B) if (inside(p, b.x, b.z)) { ex.push(b.x - b.r - .05, b.x, b.x + b.r + .05); ez.push(b.z - b.r - .05, b.z, b.z + b.r + .05); } for (const w of H.W) if (near(w.ax, w.bx)) { ex.push(w.ax - .06, w.ax + .06, w.ax + .2, w.ax - .2); }
      for (let z = Math.ceil((p.z0 + 40) / .5) * .5 - 40; z < p.z1; z += .5) ez.push(z - .012, z + .012);
      felt.push(sheet(lines(p.x0, p.x1, step, ex), lines(p.z0, p.z1, step * 1.6, ez), y, FELT, (x, z) => green(x, z, y(x, z)), (x, z) => here.some((o) => inside(o, x, z)) || (cup && abs(x - CX) < CS && abs(z - CZ) < CS), null, .7));
      if (cup) { // the felt round the cup, from a circle out to the square left open for it
        const q = { P: [], N: [], K: [], U: [], I: [] }, n = low ? 24 : 40, c = lin(FELT); for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = sin(a), k = cos(a), m = CS / max(abs(s), abs(k)); for (const [r, d] of [[CUP_R, .7], [m, 1]]) { const X = CX + s * r, Z = CZ + k * r, g = green(X, Z, H.cupY) * d; q.P.push(X, H.cupY, Z); q.N.push(0, 1, 0); q.K.push(c[0] * g, c[1] * g, c[2] * g); q.U.push(X / .7, -Z / .7); } if (i < n) { const v = i * 2; q.I.push(v, v + 1, v + 3, v, v + 3, v + 2); } } felt.push(q);
      }
      // painted arrows up a slope
      if (p.h1 !== p.h0) { const up = p.h1 > p.h0 ? 1 : -1, dz = p.dir === '+z' ? up : p.dir === '-z' ? -up : 0, dx = p.dir === '+x' ? up : p.dir === '-x' ? -up : 0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2; for (let i = -1; i <= 1; i++) chevron(cx + dx * i * .55, y, cz + dz * i * .55, dx, dz, .24, '#8fd6a0'); }
    }
    // bunkers and ponds cut into the felt
    for (const o of ovs) {
      yield; const h = pieceTop(o, o.x0, o.z0), host = H.P.find((p) => !p.ov && inside(p, (o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2)) || o, open = { w: !near(o.x0, host.x0), e: !near(o.x1, host.x1), s: !near(o.z0, host.z0), n: !near(o.z1, host.z1) };
      if (o.t === 'w') { basin(o.x0, o.z0, o.x1, o.z1, h - .03, .15, 0, open, h); continue; }
      const ed = (x, z) => min(open.w ? x - o.x0 : 9, open.e ? o.x1 - x : 9, open.s ? z - o.z0 : 9, open.n ? o.z1 - z : 9), y = (x, z) => h - .017 * (1 - smooth(0, .09, ed(x, z))) - .004 + .004 * sin(x * 7 + z * 3) * sin(z * 5);
      sand.push(sheet(lines(o.x0, o.x1, step, [o.x0 + .04, o.x0 + .09, o.x1 - .04, o.x1 - .09]), lines(o.z0, o.z1, step, [o.z0 + .04, o.z0 + .09, o.z1 - .04, o.z1 - .09]), y, '#ffffff', (x, z) => lerp(.72, 1, smooth(0, .07, ed(x, z))) * lerp(.72, 1, smooth(-.02, .12, wallDist(H, x, z))), null, null, .55));
      const cut = (ax, az, bx, bz, nx, nz) => add('#2b7a4c', (g) => { const v = g.v(ax, h, az, nx, 0, nz); g.v(bx, h, bz, nx, 0, nz); g.v(bx, h - .03, bz, nx, 0, nz); g.v(ax, h - .03, az, nx, 0, nz); g.q(v, v + 1, v + 2, v + 3); g.q(v, v + 3, v + 2, v + 1); }, { r: 1, k: 0 });
      if (open.w) cut(o.x0, o.z0, o.x0, o.z1, 1, 0); if (open.e) cut(o.x1, o.z0, o.x1, o.z1, -1, 0); if (open.s) cut(o.x0, o.z0, o.x1, o.z0, 0, 1); if (open.n) cut(o.x0, o.z1, o.x1, o.z1, 0, -1);
    }
    // a pond: its floor, the water, and stones along the open sides, level with the felt
    function basin(x0, z0, x1, z1, wy, deep, plain, open, h) {
      const fl = max(GY + .015, wy - deep), c0 = '#2d8ea6'; const ed = (x, z) => min(x - x0, x1 - x, z - z0, z1 - z);
      pond.push({ s: sheet(lines(x0, x1, .2, [x0 + .1, x1 - .1]), lines(z0, z1, .2, [z0 + .1, z1 - .1]), (x, z) => fl + (wy - .02 - fl) * (1 - smooth(0, .22, ed(x, z))) * (plain ? .3 : 1), c0, (x, z) => 1.25 - .55 * smooth(0, .45, ed(x, z)), null, null, 1) });
      water.push(sheet([x0, x1], [z0, z1], () => wy, '#ffffff', () => 1, null, null, 1.1));
      const rs = seeded(floor(x0 * 91 + z0 * 37 + 5)), stones = (ax, az, bx, bz, nx, nz) => { const L = hypot(bx - ax, bz - az), n = max(3, Math.round(L / .17)); let t = 0; const w = []; for (let i = 0; i < n; i++) w.push(.7 + rs() * .6); const tot = w.reduce((a, b) => a + b, 0); w.forEach((q, i) => { const a = t / tot * L, b = (t + q) / tot * L; t += q; const d = .06 + rs() * .03, ux = (bx - ax) / L, uz = (bz - az) / L, X0 = ax + ux * (a + .004), Z0 = az + uz * (a + .004), X1 = ax + ux * (b - .004) + nx * d, Z1 = az + uz * (b - .004) + nz * d; box([C.stone, C.stone2, C.stone3][floor(rs() * 3)], X0, h - .1, Z0, X1, h - .001, Z1, .018, { r: .85, s: 2, k: 0 }); }); };
      if (open) { if (open.w) stones(x0, z0, x0, z1, 1, 0); if (open.e) stones(x1, z0, x1, z1, -1, 0); if (open.s) stones(x0, z0, x1, z0, 0, 1); if (open.n) stones(x0, z1, x1, z1, 0, -1); }
      lilies(x0, z0, x1, z1, wy, rs, G);
    }
    // ---- rails: coloured boards under a rounded cream cap, with a turned post wherever two meet
    const cap = (() => { const w = .05, h = .034, r = .024, n = low ? 1 : 3, o = []; for (const [sx, sy, a] of [[1, -1, -PI / 2], [1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI]]) for (let i = 0; i <= n; i++) { const t = a + i / n * PI / 2; o.push([sx * (w - r) + cos(t) * r, sy * (h - r) + sin(t) * r, cos(t), sin(t)]); } return o; })();
    const board = S.barSec(.078, .2, .008), posts = new Map();
    for (const w of H.W) {
      yield; const L = hypot(w.bx - w.ax, w.bz - w.az); if (L < .01 || w.hid) continue; const n = max(1, Math.round(L / .6)), sd = [-(w.bz - w.az) / L, 0, (w.bx - w.ax) / L], at = (t, d) => [lerp(w.ax, w.bx, t), lerp(w.ya, w.yb, t) + d, lerp(w.az, w.bz, t)], fy = min(w.ya, w.yb) - RAIL_H;
      for (let i = 0; i < n; i++) { const g0 = .003 / L; add(mix(th.a, i % 2 ? '#ffffff' : '#000000', i % 2 ? .1 : .03), (g) => S.sweep(g, [at(i / n + g0, -.155), at((i + 1) / n - g0, -.155)], board, { side: sd }), { y0: fy - .07, k: .3 }); }
      add(mix(th.a, '#2a2030', .45), (g) => S.sweep(g, [at(0, -.155), at(1, -.155)], S.barSec(.066, .19, .004), { side: sd }), { y0: fy - .07, k: .3 });   // behind the gaps between the boards
      add(C.cream, (g) => S.sweep(g, [at(0, -.034), at(1, -.034)], cap, { side: sd }), { k: 0, r: .36 });
      for (const [x, z, y] of [[w.ax, w.az, w.ya], [w.bx, w.bz, w.yb]]) { const k = Math.round(x * 50) + ',' + Math.round(z * 50); posts.set(k, [x, z, max(y, (posts.get(k) || [0, 0, -9])[2])]); }
    }
    for (const [x, z, y] of posts.values()) { lathe(C.cream, [[.056, GY - .02 - y], [.058, -.23], [.052, -.2], [.052, -.02], [.06, 0], [.056, .016], [.024, .024]], 14, x, y, z, { r: .36 }); ball(th.b, .05, x, y + .058, z, 14, { k: 0, r: .3 }); }
    // ---- loops
    yield; for (const L of H.L) { loop(L); for (let i = 0; i < 3; i++) chevron(L.x - L.dx * (.42 + i * .42), (x, z) => surfAt(H, x, z), L.z - L.dz * (.42 + i * .42), L.dx, L.dz, .17, '#ffe08a'); }
    // ---- a slanted rail cuts off a corner: a flower bed in the part no ball can reach
    for (const w of H.W) if (!near(w.ax, w.bx) && !near(w.az, w.bz)) {
      const q = [[w.ax, w.bz], [w.bx, w.az]].find(([x, z]) => H.P.some((p) => (near(x, p.x0) || near(x, p.x1)) && (near(z, p.z0) || near(z, p.z1))) && !surfIn(H, x + (x - (w.ax + w.bx) / 2) * .2, z + (z - (w.az + w.bz) / 2) * .2)); if (!q) continue;
      const h = w.ya - RAIL_H, at = (a, b) => [q[0] + (w.ax - q[0]) * a + (w.bx - q[0]) * b, q[1] + (w.az - q[1]) * a + (w.bz - q[1]) * b], out = [q, [w.ax, w.az], [w.bx, w.bz]], turnW = (out[1][0] - out[0][0]) * (out[2][1] - out[0][1]) - (out[1][1] - out[0][1]) * (out[2][0] - out[0][0]) > 0;
      add(C.soil, (g) => { const v = (turnW ? [out[0], out[2], out[1]] : out).map((p) => g.v(p[0], h + .03, p[1], 0, 1, 0)); g.t(v[0], v[1], v[2]); }, { k: 0, r: 1 }); const r = seeded(9);
      [[.28, .28, 1.3, C.red], [.14, .52, .95, C.orange], [.55, .13, 1.05, C.pink]].forEach(([a, b, s, c]) => { const [x, z] = at(a, b); stand(x, h + .02, z, r() * 6, s, () => mushroom(c)); });
      for (const [a, b] of [[.12, .2], [.3, .1], [.12, .36], [.42, .26], [.24, .46], [.1, .1]]) { const [x, z] = at(a, b); puff([C.leaf, C.leaf3][floor(r() * 2)], .075 + r() * .03, x, h + .07, z, r); }
    }
    // ---- pipes: a bright tube from a dark mouth, over the rail, to the far end
    H.T.forEach((t, i) => pipeRun(t, [C.green, C.orange, C.blue][(i + (H.T.length === 1 ? 1 : 0)) % 3]));
    // ---- the tracks the gates run on
    for (const m of H.M) if (m.k === 'mill') continue; else if (m.k === 'slide') { const half = m.amp + (m.ax ? m.w : m.l) / 2, wd = (m.ax ? m.l : m.w) / 2 - .06; for (const s of [-1, 1]) { const a = m.ax ? [m.x - half, m.z + s * wd] : [m.x + s * wd, m.z - half], b = m.ax ? [m.x + half, m.z + s * wd] : [m.x + s * wd, m.z + half]; box(C.iron, min(a[0], b[0]) - (m.ax ? 0 : .009), m.y0 - .01, min(a[1], b[1]) - (m.ax ? .009 : 0), max(a[0], b[0]) + (m.ax ? 0 : .009), m.y0 + .004, max(a[1], b[1]) + (m.ax ? .009 : 0), .002, { k: 0, r: .35 }); }
        for (let t = -half + .05; t < half; t += .13) { const X = m.x + (m.ax ? t : 0), Z = m.z + (m.ax ? 0 : t), hw = .022, hl = wd + .045; box(C.bark, X - (m.ax ? hw : hl), m.y0 - .01, Z - (m.ax ? hl : hw), X + (m.ax ? hw : hl), m.y0 + .002, Z + (m.ax ? hl : hw), .001, { k: 0, r: .9 }); } }
      else lathe(C.cream, [[.21, -.004, 1], [.21, .003, 1], [.2, .006], [.1, .008]], 28, m.x, m.y0, m.z, { k: 0 });
    // ---- tee: a rubber mat with a cream line round it and two spots
    const tx = H.tee[0], tz = H.tee[1], ty = H.teeY, rr = (w, d, r, y, hex, o) => add(hex, (g) => slab(g, S.roundRect(-w / 2, -d / 2, w / 2, d / 2, r, 4), S.lying(y, tx, tz), .0015, 0, 0), o || { r: .9, k: 0 });
    rr(.56, .56, .07, ty, C.cream); rr(.52, .52, .055, ty + .0015, mix(th.a, '#20303a', .35)); for (const s of [-1, 1]) lathe(C.cream, [[.03, 0, 1], [.03, .0015, 1], [0, .0015]], 14, tx + s * .17, ty + .003, tz, { k: 0, r: .9 });
    // ---- the cup: a white cup sunk in the felt, dark at the bottom
    lathe(C.white, [[CUP_R + .016, .0008, 1], [CUP_R + .016, .003], [CUP_R + .004, .0045], [CUP_R - .004, 0], [CUP_R - .006, -.03]], 36, CX, H.cupY, CZ, { k: 0, r: .4 });
    { add('#ffffff', (q) => { const n = low ? 18 : 32, dep = [-.02, -.09, -.18, -.285]; q.S = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; dep.forEach((d, j) => { q.v(CX + sin(a) * (CUP_R - .006), H.cupY + d, CZ + cos(a) * (CUP_R - .006), -sin(a), .25, -cos(a)); q.S.push([.95, .6, .32, .16][j]); }); } for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const v = i * 4 + j; q.q(v, v + 4, v + 5, v + 1); } const c = q.v(CX, H.cupY - .285, CZ, 0, 1, 0), o = q.n; q.S.push(.14); for (let i = 0; i <= n; i++) { q.v(CX + sin(i / n * TAU) * CUP_R, H.cupY - .285, CZ + cos(i / n * TAU) * CUP_R, 0, 1, 0); q.S.push(.1); } for (let i = 0; i < n; i++) q.t(c, o + i, o + i + 1); }, { k: 0, r: .6 }); }
    // ---- meshes
    yield; G.add(flat(felt, MAT.felt)); if (sand.length) G.add(flat(sand, MAT.sand)); if (paint.length) G.add(flat(paint, MAT.paint)); if (wallQ.length) { const m = flat(wallQ, MAT.wall); m.castShadow = true; G.add(m); }
    if (pond.length) { G.add(flat(pond.map((p) => p.s), MAT.paint)); const m = flat(water, MAT.water); m.geometry.deleteAttribute('color'); G.add(m); }
  }

  // a pipe: PR is its inside, so the ball fits. The mouth and the far end stand on the felt with their backs to a rail
  const PR = .17;
  function pipeRun(t, col) {
    const o = { k: 0, r: .28 }, yM = t.y + PR, yE = t.oy + PR, end = (x, y, z, dx, dz) => stand(x + dx * .09, y, z + dz * .09, Math.atan2(-dx, -dz), 1, () => {
      add(col, (g) => { const p = [[-PR - .02, 0, 0]], n = low ? 8 : 16; for (let i = 0; i <= n; i++) { const a = PI - i / n * PI; p.push([cos(a) * (PR + .02), PR + sin(a) * (PR + .02), 0]); } p.push([PR + .02, 0, 0]); tube(g, p, .036, low ? 6 : 10); }, o);
      plate('#1b1826', arch(PR * 2 + .02, PR * 2 + .02), .02, 0, 0, -.03, .002, { k: 0, r: 1 }); for (const s of [-1, 1]) ball(C.gold, .03, s * (PR + .02), .012, .03, 10, { k: 0, r: .3 }); });
    end(t.x, t.y, t.z, t.dx, t.dz); end(t.ox, t.oy, t.oz, -t.odx, -t.odz);
    const A = [t.x + t.dx * .42, yM + .1, t.z + t.dz * .42], B = [t.ox - t.odx * .42, yE + .12, t.oz - t.odz * .42], far = hypot(A[0] - B[0], A[2] - B[2]) > 1;
    const run = far ? [[t.x + t.dx * .12, yM, t.z + t.dz * .12], A, [lerp(A[0], B[0], .5), (A[1] + B[1]) / 2, lerp(A[2], B[2], .5)], B, [t.ox - t.odx * .12, yE, t.oz - t.odz * .12]] : [[t.x + t.dx * .12, yM, t.z + t.dz * .12], [t.x + t.dx * .28, yM + .1, t.z + t.dz * .28], [lerp(t.x, t.ox, .9) + t.dx * .04, yM - .16, lerp(t.z, t.oz, .9) + t.dz * .04], [t.ox - t.odx * .12, yE, t.oz - t.odz * .12]];
    add(col, (g) => tube(g, curve(run, low ? 4 : 8), PR + .02, low ? 8 : 16), o);
    if (far) for (const k of [.12, .5, .88]) { const x = lerp(A[0], B[0], k), z = lerp(A[2], B[2], k), y = lerp(A[1], B[1], k); rod(C.white, [x, GY, z], [x, y - PR, z], .035, 8, { r: .4 }); add(C.gold, (g) => { const a = Math.atan2(B[0] - A[0], B[2] - A[2]), p = []; for (let i = 0; i < 16; i++) { const q = i / 16 * TAU, r = PR + .03; p.push([x + cos(a) * cos(q) * r, y + sin(q) * r, z - sin(a) * cos(q) * r]); } tube(g, p, .022, 6, { closed: true }); }, o); }
  }
  // the windmill across the lane: a house with a doorway (its walls are millWalls in index.html) and a tower. DOOR half is .31, the sails turn at z = 0
  function millHouse(th) {
    const w = .31, W = .87, z0 = .12, z1 = .86, h = .92, o = { r: .6 }; for (const s of [-1, 1]) { box(C.cream, min(s * w, s * W), -.02, z0, max(s * w, s * W), h, z1, .02, o); box(C.stone, min(s * (w + .02), s * (W + .02)), -.02, z0 - .02, max(s * (w + .02), s * (W + .02)), .1, z1 + .02, .02, DULL); }
    box(C.cream, -w - .01, .5, z0, w + .01, h, z1, .01, o); box('#4a3b3a', -w, .46, z0 + .02, w, .5, z1 - .02, .004, DULL);
    for (const z of [z0 - .02, z1 - .01]) { for (const s of [-1, 1]) box(th.b, min(s * w, s * (w + .07)), 0, z, max(s * w, s * (w + .07)), .54, z + .03, .008, { r: .4 }); box(th.b, -w - .1, .5, z, w + .1, .58, z + .035, .01, { r: .4 }); }
    box(mix(th.a, '#203040', .1), -W - .06, h - .01, z0 - .06, W + .06, h + .07, z1 + .06, .03, { r: .5 });
    lathe(C.white, [[.42, h + .05], [.38, 1.15], [.3, 1.72], [.32, 1.76], [.2, 1.78]], low ? 12 : 20, 0, 0, .56, o); lathe(th.b, [[.36, 1.72], [.38, 1.78], [.34, 1.92], [.22, 2.06], [.07, 2.14], [0, 2.15]], low ? 12 : 20, 0, 0, .56, { r: .4 }); ball(C.gold, .04, 0, 2.18, .56, 10, SHINY);
    for (const s of [-1, 1]) stand(s * .6, .7, z0 - .002, PI, 1, () => { plate(C.white, disc(.1, 18), .02, 0, 0, 0, .004, o); plate(C.glass, disc(.074, 18), .024, 0, 0, 0, .003, { r: .1 }); });
    rod(C.wood, [0, 1.15, .3], [0, 1.15, -.03], .04, 10); ball(C.gold, .07, 0, 1.15, -.03, 14, SHINY, .9);
  }
  // its four sails, hanging down and across; the bottom one is as wide as the piece that blocks the door (.11 each side)
  function millSails(th) { for (let i = 0; i < 4; i++) stand(0, 0, 0, 0, 1, () => { const st = parts.length; box(C.wood, -.02, -1.09, -.012, .02, -.03, .016, .004); for (let j = 0; j < 5; j++) box(C.white, -.11, -.46 - j * .15, -.008, .11, -.34 - j * .15, .004, .003, { k: 0 }); box(th.b, -.11, -1.1, -.012, .11, -1.04, .012, .004, { k: 0, r: .4 }); for (const s of [-1, 1]) box(th.b, s * .11 - .008, -1.08, -.01, s * .11 + .008, -.32, .006, .003, { k: 0, r: .4 }); for (const p of parts.slice(st)) p.g.move(0, { rz: i * PI / 2 }); }); }

  // the loop: a channel with a red lip each side, held up by a painted frame that stands on the grass
  function loop(L) {
    const N = low ? 44 : 88, half = .335, lip = .032, up = .036, thk = .026, cy = L.y + L.R + R, rr = L.R + R;
    const at = (i, la, h) => { const f = i / N, t = f * TAU, k = L.w * f * f * (3 - 2 * f) + la, r = rr - h, al = r * sin(t); return [L.x + L.dx * al + L.lx * k, cy - r * cos(t), L.z + L.dz * al + L.lz * k]; };
    const strip = (hex, a, b, o, every) => add(hex, (g) => { for (let i = 0; i < N; i++) { if (every && !every(i)) continue; const p = [at(i, ...a), at(i + 1, ...a), at(i + 1, ...b), at(i, ...b)], e1 = p[1].map((v, q) => v - p[0][q]), e2 = p[3].map((v, q) => v - p[0][q]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = hypot(...n) || 1, v = p.map((q) => g.v(...q, n[0] / l, n[1] / l, n[2] / l)); g.q(...v); } g.soft(0, .6); }, o);
    const o = { k: 0, r: .34 }, w = half + lip; let A = [-half, 0], B = [half, 0];
    // which way round the strips face depends on the loop's direction
    const right = L.dx * L.lz - L.dz * L.lx < 0, S1 = (hex, a, b, q, ev) => (right ? strip(hex, a, b, q, ev) : strip(hex, b, a, q, ev)), band = (i) => floor(i / (N / 22)) % 2;
    S1(C.yellow, A, B, o, (i) => band(i) === 0); S1('#ffd86e', A, B, o, (i) => band(i) === 1); S1(C.red, [-w, up], [-half, up], o); S1(C.red, [half, up], [w, up], o); S1(C.red, [-half, up], [-half, 0], o); S1(C.red, [half, 0], [half, up], o);
    S1(C.red, [-w, -thk], [-w, up], o); S1(C.red, [w, up], [w, -thk], o); S1(C.orange, [w, -thk], [-w, -thk], o, (i) => band(i) === 0); S1(C.cream, [w, -thk], [-w, -thk], o, (i) => band(i) === 1);
    // the frame: two striped posts, a beam over the top and a leaning strut each way
    const P = (la, al, y) => [L.x + L.lx * la + L.dx * al, y, L.z + L.lz * la + L.dz * al], ty = cy + rr + .075, ends = [-.545, L.w + .545], f = { r: .36 };
    for (const la of ends) {
      const n = 9; for (let i = 0; i < n; i++) rod(i % 2 ? C.white : C.blue, P(la, 0, lerp(GY, ty + .02, i / n)), P(la, 0, lerp(GY, ty + .02, (i + 1) / n)), .034, 10, f);
      ball(C.gold, .06, ...P(la, 0, ty + .07), 12, f); for (const s of [-1, 1]) { rod(C.blue, P(la, s * .52, GY), P(la, 0, L.y + .95), .022, 8, f); lathe(C.stone, [[.075, -.02], [.075, .03], [.06, .045], [0, .045]], 10, ...P(la, s * .52, GY), DULL); } lathe(C.stone, [[.09, -.02], [.09, .035], [.07, .05], [0, .05]], 12, ...P(la, 0, GY), DULL);
    }
    rod(C.blue, P(ends[0], 0, ty), P(ends[1], 0, ty), .034, 10, f); const mid = (ends[0] + ends[1]) / 2;
    const st = P(mid, 0, ty + .16), ry = Math.atan2(-L.dx, -L.dz); stand(st[0], st[1], st[2], ry, 1, () => { plate(C.gold, starOut(.17, .45, 5), .05, 0, 0, -.025, .012, { k: 0, r: .3 }); });
    for (const s of [-.28, .28]) rod(C.blue, P(mid + s, 0, ty), P(mid + s, 0, cy + rr + .02), .016, 6, f);
  }
  // lily pads with a flower or two, and a duck if there is room
  function lilies(x0, z0, x1, z1, wy, rs, G) {
    const n = max(2, Math.round((x1 - x0) * (z1 - z0) * 2.2)), used = []; const w = x1 - x0, l = z1 - z0;
    if (min(w, l) > .55) { const X = lerp(x0, x1, .5), Z = lerp(z0, z1, .62), m = alone(() => duck(), -9); m.position.set(X, wy, Z); G.add(m); B.ducks.push({ m, x: X, z: Z, y: wy, rx: max(0, w / 2 - .3), rz: max(0, l * .3 - .25), p: rs() * 6 }); used.push([X, Z, .3]); }
    for (let i = 0; i < n * 4 && used.length < n + 1; i++) { const r = .055 + rs() * .05, X = lerp(x0 + .1 + r, x1 - .1 - r, rs()), Z = lerp(z0 + .1 + r, z1 - .1 - r, rs()); if (used.some((q) => hypot(X - q[0], Z - q[1]) < q[2] * .7 + r + .02)) continue; used.push([X, Z, r]); const a = rs() * TAU, m = low ? 7 : 14;
      add([C.leaf2, C.green, C.leaf3][i % 3], (g) => { const c = g.v(X, wy + .004, Z, 0, 1, 0), s = g.n; for (let j = 0; j <= m; j++) { const t = a + .28 + j / m * (TAU - .5); g.v(X + cos(t) * r, wy + .006, Z - sin(t) * r, cos(t) * .2, 1, -sin(t) * .2); } for (let j = 0; j < m; j++) g.t(c, s + j, s + j + 1); }, { k: 0, r: .5 });
      if (i % 3 === 0) { for (let j = 0; j < 6; j++) { const t = j / 6 * TAU; ball(j % 2 ? '#ffd3e0' : C.white, .017, X + cos(t) * .02, wy + .022, Z + sin(t) * .02, 6, { k: 0 }, 1.3); } ball(C.gold, .012, X, wy + .035, Z, 6, { k: 0 }); } }
  }
  function duck() {
    const Y = '#ffd23f'; add(Y, (g) => { turn(g, [[0, -.04], [.045, -.035], [.075, 0], [.07, .035], [.045, .06], [0, .068]], 16, {}); g.bend(0, (p) => { p[2] *= 1.25; if (p[2] < 0) p[1] += p[2] * p[2] * 5; }); }, { k: 0, r: .35 });
    ball(Y, .043, 0, .105, .055, 14, { k: 0, r: .35 }); ball(C.orange, .02, 0, .098, .1, 10, { k: 0, r: .4 }, .45); for (const s of [-1, 1]) { ball(C.dark, .0075, s * .026, .117, .087, 8, { k: 0, r: .2 }); add('#f7b92e', (g) => { turn(g, [[0, -.012], [.03, -.008], [.034, 0], [.03, .008], [0, .012]], 12, {}); g.move(0, { rz: PI / 2, sz: 1.35, x: s * .068, y: .02, z: -.005 }); }, { k: 0, r: .35 }); }
  }

  // ---------- what moves on the course ----------
  // a toadstool bumper: the rubber ring is what the ball hits
  const toads = {};
  function toadstool(r) {
    return toads[r] || (toads[r] = alone(() => {
      lathe(C.cream, [[r * .9, 0], [r * .86, .02], [r * .8, .06], [r * .78, .14], [r * .72, .2], [r * .5, .24]], 24, 0, 0, 0, { y0: -.05, k: .5, r: .6 });
      add(C.gold, (g) => { const n = low ? 20 : 36, p = []; for (let i = 0; i < n; i++) p.push([sin(i / n * TAU) * (r - .036), .1, cos(i / n * TAU) * (r - .036)]); S.sweep(g, p, S.ringSec(.036, low ? 6 : 10), { closed: true, side: [0, 1, 0] }); }, { k: 0, r: .3 });
      const cap = [[r * .55, .222], [r * .95, .206], [r * 1.06, .218], [r * 1.08, .238], [r * 1.0, .29], [r * .8, .345], [r * .48, .388], [0, .405]], at = (q) => { let i = 0; while (i < cap.length - 2 && cap[i + 1][0] > q || i < 3) i++; const a = cap[i], b = cap[i + 1], t = clamp((a[0] - q) / (a[0] - b[0] || 1), 0, 1); return [lerp(a[1], b[1], t), Math.atan2(b[1] - a[1], a[0] - b[0])]; };
      lathe(C.red, cap, 32, 0, 0, 0, { k: 0, r: .3 }); const spot = (a, q, s) => { const [y, sl] = at(q * r); add(C.white, (g) => { turn(g, [[s, -.012], [s * .9, .004], [s * .55, .0095], [0, .012]], 14, {}); g.move(0, { rx: sl }); g.move(0, { z: q * r, y: y - .001 }); g.move(0, { ry: a }); }, { k: 0, r: .4 }); };
      spot(0, 0, r * .24); for (let i = 0; i < 5; i++) spot(i / 5 * TAU + .3, .58, r * .16); for (let i = 0; i < 7; i++) spot(i / 7 * TAU, .93, r * .11);
    }, -9).geometry);
  }
  // a gate: a little shunting engine, len long (the way it runs) and wd wide, filling its box
  function engine(len, wd, a, b) {
    const h = len / 2, w = wd / 2, o = { k: .3, y0: 0, r: .32 }, z = { k: 0, r: .3 };
    box(C.dark, -h + .02, .028, -w + .035, h - .02, .09, w - .035, .012, o); for (const s of [-1, 1]) { box(b, s * h, .045, -w, s * (h - .035), .15, w, .016, o); for (const q of [-1, 1]) lathe(C.iron, [[.022, 0], [.022, .008], [.012, .012]], 10, 0, 0, 0, z).move(0, { rz: -s * PI / 2, x: s * (h - .008), y: .105, z: q * w * .58 }); }
    box(a, -h + .034, .085, -w + .006, h - .034, .185, w - .006, .02, { ...o, s: 2 }); for (const s of [-1, 1]) box(C.cream, -h + .05, .124, s * (w - .002), h - .05, .14, s * (w - .012), .002, z);
    // boiler, dome, chimney, lamp, and the cab at the back
    add(a, (g) => { turn(g, [[0, 0], [w * .56, 0, 1], [w * .6, .012], [w * .6, h * .92, 1], [w * .6, h * .92]], 20, {}); g.move(0, { rz: -PI / 2, x: -h * .06, y: .205 }); }, z); lathe(C.dark, [[w * .6, 0], [w * .64, .01], [w * .64, .03], [w * .5, .042], [0, .046]], 20, 0, 0, 0, z).move(0, { rz: -PI / 2, x: h * .8, y: .205 });
    for (const q of [.12, .46]) add(C.gold, (g) => { turn(g, [[w * .6, -.007], [w * .625, -.005], [w * .625, .005], [w * .6, .007]], 20, {}); g.move(0, { rz: -PI / 2, x: h * q, y: .205 }); }, { k: 0, r: .22 });
    lathe(C.dark, [[.03, .27], [.026, .3], [.03, .36], [.046, .385], [.046, .4], [.034, .402]], 16, h * .62, 0, 0, z); lathe(C.gold, [[.036, .27], [.036, .295], [.026, .318], [0, .326]], 14, h * .28, 0, 0, { k: 0, r: .22 }); ball(C.yellow, .024, h * .97, .205, 0, 12, { k: 0, r: .2 });
    box(a, -h + .03, .18, -w + .012, -h * .12, .34, w - .012, .016, z); for (const s of [-1, 1]) box(C.glass, -h + .075, .235, s * (w - .006), -h * .12 - .04, .312, s * (w - .03), .008, { k: 0, r: .12 }); box(C.glass, -h * .12 - .01, .285, -w + .045, -h * .12 + .006, .326, w - .045, .006, { k: 0, r: .12 });
    add(C.cream, (g) => { rbox(g, -h + .008, .335, -w - .002, -h * .12 + .026, .355, w + .002, .009, 2, { crown: [0, .016, 0] }); }, z);
  }
  function wheels(wd, b) { const w = wd / 2; for (const s of [-1, 1]) { add(b, (g) => { turn(g, [[.052, 0], [.066, .002], [.068, .008], [.068, .022], [.06, .026], [.05, .02], [.02, .02], [.018, .028], [0, .03]], 20, {}); g.move(0, { rx: s * PI / 2, z: s * (w - .026) }); }, { k: 0, r: .32 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(C.cream, (g) => { rbox(g, .016, -.005, -.003, .052, .005, .003, .002, 1); g.move(0, { rz: a, z: s * (w - .002) }); }, { k: 0 }); } } }
  // a spinner: a candy bar with round ends turning on a post, under a striped top
  function spinner(m, th) {
    const r = m.th / 2, y0 = m.hgt * .2, y1 = m.hgt * .9, len = m.len, n = max(8, Math.round(len * 2 / .11)), k = low ? 4 : 10, xs = []; for (let i = 0; i <= n; i++) xs.push(lerp(-len, len, i / n));
    // its outline seen from above, cut into slanting stripes
    const sec = (() => { const o = [], b = .02, q = low ? 1 : 3; for (const [sx, sy, a] of [[1, -1, -PI / 2], [1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI]]) for (let i = 0; i <= q; i++) { const t = a + i / q * PI / 2; o.push([sx * (r - b) + cos(t) * b, sy * ((y1 - y0) / 2 - b) + sin(t) * b, cos(t), sin(t)]); } return o; })(), slant = .55;
    for (let i = 0; i < n; i++) add(i % 2 ? C.white : C.red, (g) => { const st = g.n; S.sweep(g, [[xs[i], (y0 + y1) / 2, 0], [xs[i + 1], (y0 + y1) / 2, 0]], sec, { side: [0, 0, 1], caps: 0 }); if (i && i < n) g.bend(st, (p) => { if (p[0] > -len + .01 && p[0] < len - .01) p[0] += p[2] * slant; }).soft(st, .7); else g.bend(st, (p) => { if (p[0] > -len + .01 && p[0] < len - .01) p[0] += p[2] * slant; }).soft(st, .7); }, { k: 0, r: .28 });
    for (const s of [-1, 1]) add(s > 0 === !!(n % 2) ? C.red : (s > 0 ? C.white : C.red), (g) => { const b = .02, p = [[0, y0], [r - b, y0], [r - b * .3, y0 + b * .3], [r, y0 + b], [r, y1 - b], [r - b * .3, y1 - b * .3], [r - b, y1], [0, y1]]; const st = g.n, seg = k; for (let i = 0; i <= seg; i++) { const a = -PI / 2 + i / seg * PI, c = cos(a), d = sin(a); p.forEach((q, j) => { const A = p[max(0, j - 1)], B = p[min(p.length - 1, j + 1)], dx = B[0] - A[0], dy = B[1] - A[1], l = hypot(dx, dy) || 1; g.v(s * (len + q[0] * c), q[1], q[0] * d * s, s * dy / l * c, j === 0 ? -1 : j === 7 ? 1 : -dx / l, dy / l * d * s); }); } const m2 = p.length; for (let i = 0; i < seg; i++) for (let j = 0; j < m2 - 1; j++) { const a = st + i * m2 + j, c = a + m2; g.q(a, a + 1, c + 1, c); } }, { k: 0, r: .28 });
    const gold = { k: 0, r: .25 }; lathe(C.cream, [[.075, 0], [.075, .04], [.062, .05], [.062, m.hgt + .02]], 16, 0, 0, 0, gold); lathe(C.gold, [[.095, y1 - .004], [.095, y1 + .012], [.07, y1 + .022], [.05, y1 + .03]], 20, 0, 0, 0, gold);
    // the top: a little merry-go-round roof
    const R0 = .23, Y = m.hgt + .03, g8 = 12; for (let i = 0; i < g8; i++) add(i % 2 ? C.white : th.b, (g) => { const a = i / g8 * TAU, b = (i + 1) / g8 * TAU, q = low ? 1 : 3, st = g.n; for (let j = 0; j <= q; j++) { const t = lerp(a, b, j / q), s = sin(t), c = cos(t), dip = .03 * sin(j / q * PI); g.v(s * R0, Y - .035 - dip, c * R0, s, .1, c); g.v(s * R0, Y, c * R0, s, .3, c); g.v(s * R0, Y, c * R0, s * .5, .85, c * .5); g.v(s * R0 * .5, Y + .075, c * R0 * .5, s * .5, .85, c * .5); g.v(s * .012, Y + .16, c * .012, s * .6, .8, c * .6); g.v(s * R0 * .97, Y - .03 - dip, c * R0 * .97, -s, 0, -c); g.v(s * R0 * .97, Y, c * R0 * .97, -s, 0, -c); }
      for (let j = 0; j < q; j++) { const v = st + j * 7, w = v + 7; g.q(v, w, w + 1, v + 1); g.q(v + 2, w + 2, w + 3, v + 3); g.q(v + 3, w + 3, w + 4, v + 4); g.q(v + 6, w + 6, w + 5, v + 5); } }, { k: 0, r: .45 }); ball(C.gold, .032, 0, Y + .175, 0, 12, gold);
  }

  // ---------- the toy town ----------
  const TOWN = {
    cottage([wall, roof] = [C.cream, C.red]) {
      const w = .78, d = .6, h = .86, rh = .62, o = { r: .6 }; box(C.stone, -w - .05, 0, -d - .05, w + .05, .1, d + .05, .025, DULL); box(wall, -w, .08, -d, w, h, d, .02, o);
      plate(wall, [[-d, 0], [d, 0], [0, rh]], .06, 0, 0, 0, .006, o).move(0, { ry: PI / 2, x: w - .06, y: h - .01 }); plate(wall, [[-d, 0], [d, 0], [0, rh]], .06, 0, 0, 0, .006, o).move(0, { ry: -PI / 2, x: -w + .06, y: h - .01 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(C.wood, x * (w - .05), .1, z * (d - .05), x * (w + .018), h - .07, z * (d + .018), .012, o);
      // roof: rows of rounded tiles, each lying over the one below
      const L = hypot(d + .16, rh * (d + .16) / d), a = Math.atan2(rh, d), rows = 5; for (const s of [-1, 1]) for (let i = 0; i < rows; i++) { const n = low ? 3 : 8; for (let j = 0; j < n; j++) { const x0 = lerp(-w - .13, w + .13, (j + (i % 2 && !low ? (j ? -.5 : 0) : 0)) / n), x1 = lerp(-w - .13, w + .13, (j + 1 + (i % 2 && !low && j < n - 1 ? -.5 : 0)) / n); add(mix(roof, i % 2 ? '#ffffff' : '#30202a', .05 + .1 * ((i * 7 + j * 5) % 4) / 4), (g) => { rbox(g, x0 + .004, -.02, i / rows * L - .02, x1 - .004, .03, (i + 1) / rows * L + .035, .016, 1); g.move(0, { rx: .05 }); g.move(0, { rx: a }); g.move(0, { y: h + rh + .015 }); if (s < 0) g.move(0, { ry: PI }); }, { r: .5 }); } }
      rod(mix(roof, '#30202a', .2), [-w - .14, h + rh + .05, 0], [w + .14, h + rh + .05, 0], .04, 10, { r: .5 });
      box('#d98b6a', .32, h + .2, -.32, .54, h + rh + .26, -.1, .015, DULL); box(C.stone, .29, h + rh + .24, -.35, .57, h + rh + .3, -.07, .015, DULL); lathe('#c56a4c', [[.06, 0], [.05, .1], [.055, .12], [.035, .12]], 10, .43, h + rh + .29, -.21, DULL);
      // front: door, windows with shutters and flower boxes
      const F = d; plate(C.white, arch(.36, .64), .03, 0, .1, F - .005, .008, o); plate(roof, arch(.29, .59), .03, 0, .1, F + .01, .008, { r: .4 }); ball(C.gold, .018, .09, .36, F + .045, 8, SHINY); box(C.stone, -.24, 0, F, .24, .08, F + .22, .02, DULL); for (const q of [-.07, .07]) box(mix(roof, '#000000', .16), q - .012, .16, F + .036, q + .012, .54, F + .042, .001, o);
      const win = (x, y, z, ry) => stand(x, y, z, ry, 1, () => { box(C.white, -.15, -.16, -.01, .15, .16, .025, .01, o); box(C.glass, -.12, -.13, .0, .12, .13, .03, .004, { r: .1 }); box(C.white, -.008, -.13, .02, .008, .13, .036, .002, o); box(C.white, -.12, -.008, .02, .12, .008, .036, .002, o); for (const s of [-1, 1]) box(roof, s * .16, -.16, .002, s * .24, .16, .024, .008, { r: .45 }); box(C.wood, -.17, -.235, .01, .17, -.165, .1, .012, o); for (let i = 0; i < 5; i++) ball([C.pink, C.yellow, C.red, C.white, C.purple][i], .036, -.13 + i * .065, -.142, .058, 8, { r: .7 }); });
      win(-.47, .52, F + .004, 0); win(.47, .52, F + .004, 0); win(w + .004, .52, 0, PI / 2); win(-w - .004, .52, 0, -PI / 2);
      for (const q of [-1, 1]) stand(q * (w - .004), h + .22, 0, q * PI / 2, 1, () => { plate(C.white, disc(.12, 20), .022, 0, 0, 0, .004, o); plate(C.glass, disc(.09, 20), .026, 0, 0, 0, .003, { r: .1 }); });   // a round light in each gable
          },
    toadhouse() {
      lathe(C.cream, [[.62, 0], [.6, .1], [.52, .45], [.5, .75], [.56, .95], [.3, 1.0]], 28, 0, 0, 0, { r: .7 }); const cap = [[.4, .93], [.95, .84], [1.14, .88], [1.2, .98], [1.12, 1.2], [.92, 1.45], [.58, 1.66], [0, 1.75]]; lathe(C.red, cap, 34, 0, 0, 0, { r: .34 });
      const spot = (a, r, y, sl, s) => add(C.white, (g) => { turn(g, [[s, -.03], [s * .92, .01], [s * .6, .03], [0, .038]], 16, {}); g.move(0, { rx: sl }); g.move(0, { z: r, y }); g.move(0, { ry: a }); }, { r: .5 }); spot(0, 0, 1.745, 0, .2); for (let i = 0; i < 5; i++) spot(i / 5 * TAU + .5, .74, 1.56, .55, .15); for (let i = 0; i < 7; i++) spot(i / 7 * TAU + .1, 1.11, 1.22, 1.15, .11);
      for (let i = 0; i < (low ? 14 : 26); i++) add('#f2dfc0', (g) => { rbox(g, -.006, .86, .5, .006, .91, .98, .003, 1); g.move(0, { ry: i / (low ? 14 : 26) * TAU }); }, DULL);
      plate(C.white, arch(.4, .66), .06, 0, .02, .53, .01); plate(C.blue, arch(.32, .6), .06, 0, .02, .55, .01, { r: .36 }); ball(C.gold, .022, .1, .3, .62, 8, SHINY); box(C.stone, -.26, 0, .55, .26, .06, .82, .02, DULL);
      for (const a of [-.95, .95]) stand(sin(a) * .52, .56, cos(a) * .52, a, 1, () => { plate(C.white, disc(.13, 20), .05, 0, 0, -.01, .01); plate(C.glass, disc(.098, 20), .05, 0, 0, 0, .004, { r: .1 }); box(C.white, -.1, -.008, .04, .1, .008, .056, .002); box(C.white, -.008, -.1, .04, .008, .1, .056, .002); });
      pipe(C.stone2, [[.62, 1.45, -.35], [.62, 1.75, -.35]], .07, 10, 1, DULL); lathe(C.stone, [[.1, 0], [.1, .05], [.06, .06]], 10, .62, 1.74, -.35, DULL);
    },
    // toadstools in a ring on the grass
    ring() { const r = seeded(5); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = 1.05 + r() * .2, s = .6 + r() * .9; stand(cos(a) * q, 0, sin(a) * q, a, s, () => mushroom([C.red, C.orange, C.pink][i % 3])); } stand(0, 0, 0, 0, 2.3, () => mushroom(C.red)); },
    windmill() {
      lathe(C.stone, [[.78, 0], [.76, .16], [.7, .2]], 16, 0, 0, 0, DULL); lathe(C.cream, [[.66, .16], [.42, 1.75], [.44, 1.8], [.3, 1.84]], 16, 0, 0, 0, { r: .6 }); lathe(C.wood, [[.62, .84], [.9, .86], [.92, .9], [.9, .93], [.55, .93]], 20, 0, 0, 0, { r: .6 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rod(C.white, [sin(a) * .87, .92, cos(a) * .87], [sin(a) * .87, 1.1, cos(a) * .87], .013, 5); } add(C.white, (g) => { const p = []; for (let i = 0; i < 24; i++) p.push([sin(i / 24 * TAU) * .87, 1.11, cos(i / 24 * TAU) * .87]); tube(g, p, .018, 6, { closed: true }); });
      lathe(C.teal, [[.5, 1.74], [.52, 1.8], [.48, 1.95], [.34, 2.12], [.12, 2.22], [0, 2.24]], 20, 0, 0, 0, { r: .4 }); ball(C.gold, .05, 0, 2.27, 0, 10, SHINY); plate(C.teal, arch(.3, .52), .06, 0, .18, .6, .01); for (const [y, q] of [[1.2, .47], [1.5, .43]]) { plate(C.white, arch(.2, .26), .05, 0, y, q + .01, .008); plate(C.glass, arch(.15, .22), .05, 0, y + .015, q + .02, .004, { r: .1 }); }
      rod(C.wood, [0, 1.93, .3], [0, 1.93, .66], .05, 10);
      return { sails: [0, 1.93, .64], make: () => { ball(C.gold, .085, 0, 0, .04, 14, SHINY, .8); for (let i = 0; i < 4; i++) stand(0, 0, 0, 0, 1, () => { const st = parts.length; box(C.wood, -.022, 0, -.02, .022, 1.3, .02, .006); for (let j = 0; j < 6; j++) box(C.white, -.03, .3 + j * .19, -.012, .3, .322 + j * .19, .004, .003); box(C.white, .28, .3, -.012, .302, 1.27, .004, .003); add(i % 2 ? '#ffd8dc' : '#fff4dc', (g) => { rbox(g, .02, .31, -.006, .29, 1.26, -.001, .001, 0); }, { r: .85 }); for (const p of parts.slice(st)) p.g.move(0, { rz: i * PI / 2 }); }); } };
    },
    lighthouse() {
      const rk = seeded(12); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; puff([C.stone, C.stone2, C.stone3][i % 3], .26 + rk() * .16, sin(a) * .74, .06, cos(a) * .74, rk, .7, DULL); }
      const at = (y) => lerp(.52, .33, y / 2.1); for (let i = 0; i < 6; i++) { const y0 = .1 + i * .34, y1 = y0 + .34; lathe(i % 2 ? C.white : C.red, [[at(y0), y0, 1], [at(y0), y0, 1], [at(y1), y1, 1], [at(y1) - .01, y1]], 26, 0, 0, 0, { r: .36 }); }
      lathe(C.dark, [[.3, 2.12], [.46, 2.15], [.48, 2.18], [.46, 2.21], [.2, 2.21]], 24, 0, 0, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rod(C.white, [sin(a) * .44, 2.2, cos(a) * .44], [sin(a) * .44, 2.36, cos(a) * .44], .011, 5); } add(C.white, (g) => { const p = []; for (let i = 0; i < 24; i++) p.push([sin(i / 24 * TAU) * .44, 2.37, cos(i / 24 * TAU) * .44]); tube(g, p, .015, 6, { closed: true }); });
      lathe('#ffe9a8', [[.2, 2.21], [.2, 2.54]], 12, 0, 0, 0, { r: .1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rod(C.dark, [sin(a) * .21, 2.21, cos(a) * .21], [sin(a) * .21, 2.56, cos(a) * .21], .014, 5); } lathe(C.red, [[.2, 2.53], [.3, 2.55], [.29, 2.59], [.2, 2.72], [.07, 2.82], [0, 2.84]], 22, 0, 0, 0, { r: .32 }); ball(C.gold, .045, 0, 2.87, 0, 10, SHINY);
      plate(C.white, arch(.34, .6), .1, 0, .12, .46, .01); plate(C.blue, arch(.26, .54), .1, 0, .12, .475, .01, { r: .36 }); ball(C.gold, .02, .08, .36, .585, 8, SHINY); for (const [y, q] of [[1.05, .405], [1.62, .355]]) { plate(C.white, disc(.1, 18), .06, 0, y, q - .02, .008); plate(C.glass, disc(.07, 18), .06, 0, y, q - .01, .004, { r: .1 }); }
    },
    castle() {
      const st = '#e9d9bd', o = { r: .7 }, W = 1.05, D = .8, tower = (x, z, r, h, rf) => { lathe(st, [[r * 1.12, 0], [r * 1.06, .14], [r, .18], [r, h], [r * 1.18, h + .08], [r * 1.18, h + .16, 1], [r * .9, h + .16]], 20, x, 0, z, o); const n = 8; for (let i = 0; i < n; i++) stand(x, h + .15, z, i / n * TAU, 1, () => box(st, -r * .2, 0, r * .92, r * .2, .11, r * 1.16, .012, o)); lathe(rf, [[r * .98, h + .15], [r * 1.0, h + .18], [r * .52, h + .55], [0, h + .98]], 20, x, 0, z, { r: .36 }); rod(C.wood, [x, h + .95, z], [x, h + 1.32, z], .012, 5); plate(rf === C.blue ? C.red : C.blue, [[0, -.09], [.26, 0], [0, .09]], .012, x + .01, h + 1.22, z, .002); for (const y of [h * .5, h * .8]) stand(x, y, z, 0, 1, () => plate(C.dark, arch(.07, .2), .03, 0, 0, r - .012, .004)); };
      const wall = (x0, z0, x1, z1, h) => { const L = hypot(x1 - x0, z1 - z0); stand((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), 1, () => { box(st, -L / 2, 0, -.09, L / 2, h, .09, .012, o); box(C.stone, -L / 2, 0, -.12, L / 2, .13, .12, .02, DULL); const n = max(2, Math.round(L / .22)); for (let i = 0; i < n; i++) { const x = lerp(-L / 2, L / 2, (i + .5) / n); box(st, x - .06, h - .01, -.1, x + .06, h + .12, .1, .012, o); } }); };
      wall(-W, -D, W, -D, .85); wall(-W, -D, -W, D, .85); wall(W, -D, W, D, .85); wall(-W, D, -.3, D, .85); wall(.3, D, W, D, .85); box(st, -.46, 0, D - .2, .46, 1.2, D + .16, .02, o); for (let i = 0; i < 4; i++) box(st, -.44 + i * .25, 1.19, D + .02, -.31 + i * .25, 1.32, D + .17, .012, o); plate(C.stone, arch(.56, .84), .03, 0, 0, D + .15, .01, DULL); plate(C.bark, arch(.44, .76), .03, 0, 0, D + .165, .006, o); for (const x of [-.11, .11]) box(C.dark, x - .006, .02, D + .19, x + .006, .66, D + .2, .001); for (const y of [.2, .45]) box(C.iron, -.2, y, D + .19, .2, y + .035, D + .203, .003, { r: .4 });
      for (const x of [-W, W]) { tower(x, D, .27, 1.15, C.blue); tower(x, -D, .27, 1.15, C.blue); } tower(0, -.1, .4, 1.55, C.red);
    },
    tent() {
      const n = 16, r = 1.15, h = .85, top = 1.75, q = low ? 1 : 3; for (let i = 0; i < n; i++) add(i % 2 ? C.white : C.red, (g) => {
        const P = [[r, 0], [r, h]], Q = []; for (let j = 0; j <= 6; j++) { const t = j / 6; Q.push([lerp(r * 1.09, .05, t), lerp(h - .02, top, t) - .16 * sin(t * PI) * (1 - t * .3)]); } for (let j = 0; j <= q; j++) { const a = (i + j / q) / n * TAU, s = sin(a), c = cos(a), sc = .07 * sin(j / q * PI), row = []; for (const [R0, y] of P) row.push([s * R0, y, c * R0, s, 0, c]); row.push([s * r * 1.09, h - .1 - sc, c * r * 1.09, s, 0, c], [s * r * 1.09, h - .02, c * r * 1.09, s, .1, c]); Q.forEach(([R0, y], k) => { const B = Q[min(6, k + 1)], A = Q[max(0, k - 1)], dr = A[0] - B[0], dy = B[1] - A[1], l = hypot(dr, dy); row.push([s * R0, y, c * R0, s * dy / l, dr / l, c * dy / l]); }); for (const v of row) g.v(...v); }
        const m = 11; for (let j = 0; j < q; j++) for (const k of [0, 2, 4, 5, 6, 7, 8, 9]) { const a = j * m + k, b = a + m; g.q(a, b, b + 1, a + 1); } }, { r: .7 });
      rod(C.wood, [0, top - .05, 0], [0, top + .5, 0], .022, 8); ball(C.gold, .05, 0, top + .52, 0, 10, SHINY); plate(C.blue, [[0, -.12], [.38, 0], [0, .12]], .014, .015, top + .35, 0, .002); add(C.gold, (g) => { const p = []; for (let i = 0; i < 40; i++) p.push([sin(i / 40 * TAU) * r * 1.095, h - .02, cos(i / 40 * TAU) * r * 1.095]); tube(g, p, .022, 6, { closed: true }); });
      add('#5a3550', (g) => { slab(g, [[-.24, 0], [.24, 0], [0, .72]], { o: [0, 0, r + .003], u: [1, 0, 0], v: [0, 1, 0] }, .02, 0, 0); }, { r: 1 }); for (const s of [-1, 1]) add(C.yellow, (g) => { slab(g, s > 0 ? [[.1, .02], [.42, 0], [.02, .76]] : [[-.42, 0], [-.1, .02], [-.02, .76]], { o: [0, 0, r - .01], u: [1, 0, 0], v: [0, 1, 0] }, .06, .01, 0); }, { r: .7 });
      for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; rod(C.cream, [sin(a) * r * 1.09, h - .04, cos(a) * r * 1.09], [sin(a) * r * 1.5, .01, cos(a) * r * 1.5], .007, 4); rod(C.wood, [sin(a) * r * 1.5, -.02, cos(a) * r * 1.5], [sin(a) * r * 1.53, .09, cos(a) * r * 1.53], .02, 6); }
    },
    station() {
      const o = { r: .6 }; box(C.stone, -1.7, 0, -.35, 1.7, .16, .75, .02, DULL); box(C.white, -1.7, .15, .68, 1.7, .168, .75, .006, o); box('#ffe6bd', -1, .16, -.3, 1, .95, .22, .02, o); box(C.blue, -1.01, .16, -.31, 1.01, .34, .23, .012, o);
      for (const s of [-1, 1]) add(mix(C.red, '#000000', s > 0 ? 0 : .06), (g) => { rbox(g, -1.14, -.02, -.03, 1.14, .035, .5, .015, 1); g.move(0, { rx: .62 }); g.move(0, { y: 1.27 }); if (s < 0) g.move(0, { ry: PI }); g.move(0, { z: -.04 }); }, { r: .5 }); for (const s of [-1, 1]) plate('#ffe6bd', [[-.26, 0], [.26, 0], [0, .33]], .05, 0, 0, 0, .004, o).move(0, { ry: s * PI / 2, x: s * .95, y: .94, z: -.04 }); rod(C.dark, [-1.15, 1.29, -.04], [1.15, 1.29, -.04], .03, 8);
      // canopy with a scalloped edge
      box(C.white, -1.3, .9, .2, 1.3, .935, .72, .01, o); for (let i = 0; i < 18; i++) add(i % 2 ? C.white : C.red, (g) => slab(g, [[-.07, 0], [-.07, -.05], [-.035, -.09], [.035, -.09], [.07, -.05], [.07, 0]].reverse(), { o: [lerp(-1.23, 1.23, i / 17), .93, .71], u: [1, 0, 0], v: [0, 1, 0] }, .014, 0, 0), o); for (const x of [-1.2, -.4, .4, 1.2]) { rod(C.blue, [x, .16, .62], [x, .9, .62], .02, 8); lathe(C.blue, [[.04, 0], [.03, .05], [.02, .07]], 8, x, .16, .62); }
      plate(C.white, arch(.34, .6), .02, 0, .17, .22, .006, o); plate(C.green, arch(.28, .56), .02, 0, .17, .23, .005); for (const x of [-.6, .6]) { box(C.white, x - .2, .42, .21, x + .2, .76, .238, .008, o); box(C.glass, x - .17, .45, .22, x + .17, .73, .244, .004, { r: .1 }); box(C.white, x - .008, .44, .23, x + .008, .74, .25, .002, o); }
      stand(0, 1.1, .4, 0, 1, () => { rod(C.dark, [0, -.2, -.03], [0, 0, -.03], .02, 8); lathe(C.dark, [[.12, 0], [.12, .16]], 20, 0, 0, 0).move(0, { rx: -PI / 2 }); plate(C.dark, disc(.13, 22), .03, 0, 0, 0, .008); plate(C.white, disc(.108, 22), .034, 0, 0, 0, .003); box(C.dark, -.006, 0, .034, .006, .08, .038, .001); box(C.dark, 0, -.006, .034, .055, .006, .038, .001); }); stand(1.42, .16, .3, 0, 1, () => { box(C.wood, -.17, .16, -.08, .17, .185, .08, .008, o); box(C.wood, -.17, .22, -.1, .17, .34, -.08, .008, o); for (const s of [-1, 1]) box(C.dark, s * .14 - .012, 0, -.09, s * .14 + .012, .24, .07, .005); }); for (const [x, c] of [[-1.42, C.purple], [-1.28, C.orange]]) { box(c, x - .06, .16, .1, x + .06, .28, .26, .012, o); box(C.gold, x - .062, .2, .13, x + .062, .215, .23, .003, o); }
    },
    train() { // an engine and two trucks on a short length of track, running along x
      for (const z of [-.13, .13]) box(C.iron, -1.9, .02, z - .012, 1.9, .045, z + .012, .003, { r: .35 }); for (let i = 0; i < 17; i++) { const x = -1.82 + i * .2275; box(C.bark, x - .035, -.02, -.22, x + .035, .022, .22, .008, DULL); } const T2 = 1.35; stand(1.0, .04, 0, 0, T2, () => { engine(.6, .3, C.green, C.red); for (const x of [-.17, .17]) stand(x, .068, 0, 0, 1, () => wheels(.3, C.red)); });
      [[.12, C.yellow], [-.68, C.blue]].forEach(([x, c], i) => stand(x, .04, 0, 0, T2, () => { box(C.dark, -.25, .05, -.1, .25, .09, .1, .01); box(c, -.24, .09, -.14, .24, .2, .14, .018, { r: .36 }); if (i) for (let j = 0; j < 9; j++) ball([C.red, C.orange, C.pink, C.white][j % 4], .05, -.17 + (j % 5) * .085, .21 + (j > 4 ? .03 : 0), j > 4 ? -.05 + (j % 2) * .1 : (j % 2 ? .05 : -.05), 10, { r: .3, k: 0 }); else for (let j = 0; j < 3; j++) rod(C.wood, [-.2, .215 + (j === 2 ? .062 : 0), (j - .5) * .09 * (j === 2 ? 0 : 1)], [.2, .215 + (j === 2 ? .062 : 0), (j - .5) * .09 * (j === 2 ? 0 : 1)], .042, 10, { r: .8, k: 0 }); for (const q of [-.15, .15]) stand(q, .06, 0, 0, .85, () => wheels(.32, C.red)); }));
    },
    signal() { lathe(C.stone, [[.12, 0], [.12, .06], [.08, .09], [0, .09]], 12, 0, 0, 0, DULL); for (let i = 0; i < 6; i++) rod(i % 2 ? C.red : C.white, [0, .06 + i * .2, 0], [0, .26 + i * .2, 0], .028, 10); ball(C.gold, .045, 0, 1.31, 0, 10, SHINY); for (const a of [.7, -.7]) add(C.white, (g) => { rbox(g, -.26, -.034, .034, .26, .034, .05, .006, 1); g.move(0, { rz: a, y: 1.12 }); }); for (const x of [-1, 1]) for (const a of [.7, -.7]) add(C.red, (g) => { rbox(g, x * .12 - .035, -.035, .049, x * .12 + .035, .035, .053, .002, 0); g.move(0, { rz: a, y: 1.12 }); }); box(C.dark, -.15, .7, -.02, .15, .8, .045, .03); for (const x of [-1, 1]) ball(C.red, .036, x * .085, .75, .045, 12, { r: .15 }, 1); },
    hut([a, b] = [C.sky, C.white]) { const w = .5, d = .42, h = .8, n = 7; box(C.wood, -w - .06, 0, -d - .04, w + .06, .09, d + .28, .015, DULL); for (let i = 0; i < n; i++) { const x0 = lerp(-w, w, i / n), x1 = lerp(-w, w, (i + 1) / n), hx = (x) => h + (1 - abs(x) / w) * .42; add(i % 2 ? b : a, (g) => slab(g, i === (n - 1) / 2 ? [[x0, .09], [x1, .09], [x1, hx(x1)], [0, hx(0)], [x0, hx(x0)]] : [[x0, .09], [x1, .09], [x1, hx(x1)], [x0, hx(x0)]], { o: [0, 0, -d], u: [1, 0, 0], v: [0, 1, 0] }, d * 2, .004, .004), { r: .55 }); }
      const L = hypot(w + .12, .42 * (w + .12) / w), t = Math.atan2(.42, w); for (const s of [-1, 1]) add(s > 0 ? mix(a, '#203040', .1) : mix(a, '#203040', .02), (g) => { rbox(g, 0, 0, -d - .1, L, .04, d + .1, .012, 1); g.move(0, { rz: -t }); g.move(0, { y: h + .42 }); if (s < 0) g.move(0, { ry: PI }); }, { r: .5 }); rod(C.white, [0, h + .45, -d - .11], [0, h + .45, d + .11], .028, 8);
      plate(C.white, arch(.4, .64), .02, 0, .09, d, .006); plate(mix(a, '#203040', .25), arch(.33, .59), .02, 0, .09, d + .008, .005); ball(C.gold, .018, .11, .35, d + .04, 8, SHINY); plate(C.white, starOut(.07, .45, 5), .015, 0, .98, d + .004, .003); },
    beach() { add(C.sand, (g) => { const n = low ? 18 : 36, r0 = seeded(4); const c = g.v(0, .035, 0, 0, 1, 0), o = g.n; const R1 = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + .12 * sin(a * 3 + 1) + .07 * sin(a * 5) + r0() * .02; R1.push([cos(a) * 1.55 * k, -sin(a) * 2.7 * k]); } for (const [s, y] of [[.9, .034], [1, .001]]) for (const p of R1) g.v(p[0] * s, y, p[1] * s, 0, 1, 0); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.t(c, o + i, o + j); g.q(o + i, o + n + i, o + n + j, o + j); } }, { r: 1, k: 0 }); },
    shade() { stand(0, .02, 0, 0, 1, () => { rod(C.white, [0, 0, 0], [.18, 1.3, 0], .018, 8); const n = 12; for (let i = 0; i < n; i++) add(i % 2 ? C.white : C.orange, (g) => { const q = low ? 1 : 3; for (let j = 0; j <= q; j++) { const a = (i + j / q) / n * TAU, s = sin(a), c = cos(a), dip = .035 * sin(j / q * PI); [[.62, -.03 - dip], [.62, .0], [.42, .13], [.2, .2], [0, .225]].forEach(([r, y], k) => g.v(s * r, y, c * r, k === 0 ? s : s * .45 * min(1, r * 2.2), k === 0 ? .2 : .9, k === 0 ? c : c * .45 * min(1, r * 2.2))); } for (let j = 0; j < q; j++) for (let k = 0; k < 4; k++) { const a = j * 5 + k, b = a + 5; g.q(a, b, b + 1, a + 1); g.q(a, a + 1, b + 1, b); } g.move(0, { rz: -.14, x: .165, y: 1.1 }); }, { r: .7 }); ball(C.gold, .03, .197, 1.335, 0, 8, SHINY); });
      stand(.1, .0, .62, .3, 1, () => { for (let i = 0; i < 6; i++) box(i % 2 ? C.white : C.blue, -.52 + i * .175, .002, -.24, -.352 + i * .175, .02, .24, .004, { r: .95 }); }); stand(-.55, 0, .3, 0, 1, () => { ball(C.white, .15, 0, .15, 0, 18, { r: .3 }); for (let i = 0; i < 3; i++) add([C.red, C.yellow, C.blue][i], (g) => { const n = 5, m = 8, a0 = i / 3 * TAU; for (let u = 0; u <= n; u++) for (let v = 0; v <= m; v++) { const a = a0 + u / n * TAU / 6, b = .16 + v / m * (PI - .32), x = sin(b) * cos(a), y = cos(b), z = sin(b) * sin(a); g.v(x * .1525, .15 + y * .1525, z * .1525, x, y, z); } for (let u = 0; u < n; u++) for (let v = 0; v < m; v++) { const a = u * (m + 1) + v; g.q(a, a + m + 1, a + m + 2, a + 1); g.q(a, a + 1, a + m + 2, a + m + 1); } }, { r: .3 }); }); },
    bucket() { lathe(C.red, [[.09, 0, 1], [.09, .0], [.125, .19], [.135, .2], [.13, .21], [.115, .2], [.09, .06], [0, .06]], 18, 0, 0, 0, { r: .32 }); pipe(C.white, [[-.125, .19, 0], [-.1, .3, .05], [0, .34, .07], [.1, .3, .05], [.125, .19, 0]], .01, 6, 3); add(C.yellow, (g) => { tube(g, [[0, .05, 0], [0, .3, 0]], .014, 8); rbox(g, -.055, .28, -.014, .055, .31, .014, .01, 1); rbox(g, -.05, -.08, -.01, .05, .07, .01, .008, 1); g.move(0, { rz: .5, x: .26, y: .05, z: .08 }); }); lathe(C.sand, [[.12, 0], [.09, .15, 1], [.09, .15], [0, .155]], 16, -.3, 0, .1, { r: 1 }); lathe(C.sand, [[.12, 0], [.09, .15, 1], [.09, .15], [0, .155]], 16, -.24, 0, -.2, { r: 1 }); },
    palm() { const p = curve([[0, 0, 0], [.08, .7, 0], [.24, 1.4, .02], [.5, 2.0, .04]], 5); for (let i = 0; i < p.length - 1; i++) add(i % 2 ? '#b98a5a' : '#a67748', (g) => tube(g, [p[i], p[i + 1].map((v, k) => v + (k === 1 ? .01 : 0))], lerp(.1, .062, i / p.length), 9), { r: .85 }); const T0 = p[p.length - 1]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, L = 1 + .15 * (i % 3), n = low ? 4 : 7; add([C.leaf, C.leaf3, C.leaf2][i % 3], (g) => { for (let j = 0; j <= n; j++) { const t = j / n, x = T0[0] + cos(a) * L * t * (1 - .12 * t), z = T0[2] + sin(a) * L * t * (1 - .12 * t), y = T0[1] + .32 * t - .85 * t * t, w = .15 * sin(PI * clamp(t * .9 + .1, 0, 1)) + .008, sx = -sin(a), sz = cos(a); g.v(x + sx * w, y - .05, z + sz * w, sx * .5, .85, sz * .5); g.v(x, y, z, 0, 1, 0); g.v(x - sx * w, y - .05, z - sz * w, -sx * .5, .85, -sz * .5); } for (let j = 0; j < n; j++) { const v = j * 3; g.q(v, v + 3, v + 4, v + 1); g.q(v + 1, v + 4, v + 5, v + 2); g.q(v, v + 1, v + 4, v + 3); g.q(v + 1, v + 2, v + 5, v + 4); } }, { r: .7 }); } for (let i = 0; i < 3; i++) ball(C.bark, .075, T0[0] + cos(i * 2.1) * .09, T0[1] - .06, T0[2] + sin(i * 2.1) * .09, 10, { r: .6 }); },
    blocks() { const face = [(c) => plate(c, starOut(.13, .45, 5), .02, 0, 0, 0, .004), (c) => plate(c, disc(.12, 20), .02, 0, 0, 0, .004), (c) => plate(c, [[-.12, -.1], [.12, -.1], [0, .13]], .02, 0, 0, 0, .004), (c) => { const o = []; for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; o.push([.0082 * 16 * Math.pow(sin(t), 3), .0082 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) + .015]); } plate(c, o.reverse(), .02, 0, 0, 0, .004); }];
      const block = (x, y, z, ry, c, c2, s, k) => stand(x, y, z, ry, s, () => { box(c, -.24, 0, -.24, .24, .48, .24, .04, { r: .4, s: 2 }); for (let i = 0; i < 4; i++) stand(0, 0, 0, i * PI / 2, 1, () => { for (const [a, b, d, e] of [[-.19, .05, .19, .072], [-.19, .408, .19, .43], [-.19, .05, -.168, .43], [.168, .05, .19, .43]]) box(C.white, a, b, .236, d, e, .25, .004); stand(0, .24, .238, 0, 1, () => face[(i + k) % 4](c2)); }); });
      block(0, 0, 0, .25, C.blue, C.yellow, 1.5, 0); block(.86, 0, .16, -.2, C.red, C.white, 1.5, 1); block(.4, .72, .06, .5, C.yellow, C.red, 1.5, 2); block(-.86, 0, .3, .7, C.green, C.white, 1.3, 3); block(.2, 0, .98, -.5, C.purple, C.yellow, 1.1, 1); },
    books() { let y = 0; [[C.red, 1.5, 1.05, .22, .1], [C.teal, 1.35, 1, .17, -.14], [C.yellow, 1.2, .9, .24, .2]].forEach(([c, w, d, h, a]) => { stand(0, y, 0, a, 1, () => { box(c, -w / 2, 0, -d / 2, w / 2, .03, d / 2, .012); box(c, -w / 2, h - .03, -d / 2, w / 2, h, d / 2, .012); box(c, -w / 2 - .02, 0, -d / 2, -w / 2 + .03, h, d / 2, .02, { s: 2 }); box('#fff6e2', -w / 2 + .02, .028, -d / 2 + .03, w / 2 - .035, h - .028, d / 2 - .03, .004, { r: .95 }); for (let i = 1; i < 4; i++) box('#e6d8ba', -w / 2 + .03, h * i / 4 - .002, d / 2 - .032, w / 2 - .04, h * i / 4 + .002, d / 2 - .028, .0005, DULL); for (const q of [-.3, .3]) box(C.gold, -w / 2 - .024, h * .2, q * d - .02, -w / 2 - .015, h * .8, q * d + .02, .002, SHINY); }); y += h; }); stand(.3, y, .05, .5, 1, () => { lathe(C.white, [[.12, 0], [.15, .02], [.16, .1], [.15, .26], [.155, .28], [.13, .28], [.12, .24], [0, .24]], 20, 0, 0, 0, { r: .3 }); pipe(C.white, [[.15, .22, 0], [.24, .21, 0], [.25, .12, 0], [.15, .07, 0]], .02, 8, 4, { r: .3 }); }); stand(1.02, .0, .35, .3, 1, () => add(C.blue, (g) => { rbox(g, -.045, 0, -.45, .045, 1.25, .45, .012, 1); g.move(0, { rz: .2, x: 0 }); })); },
    crayons() { [[C.red, 0, 0, .1, 1.25], [C.yellow, .3, .1, -.12, 1.5], [C.green, .58, -.06, .06, 1.1], [C.blue, .1, .34, -.08, .95], [C.purple, .42, .4, .14, 1.32]].forEach(([c, x, z, t, h]) => stand(x - .3, 0, z - .15, 0, 1, () => { const st = parts.length; lathe(c, [[.105, 0, 1], [.105, h - .3, 1], [.075, h - .28], [.022, h - .02], [0, h - .012]], 18, 0, 0, 0, { r: .5 }); lathe(mix(c, '#ffffff', .55), [[.109, .16], [.109, h - .42]], 18, 0, 0, 0, { r: .9 }); for (const y of [.18, h - .46]) lathe(C.dark, [[.111, y], [.111, y + .025]], 18, 0, 0, 0, { r: .9 }); for (const p of parts.slice(st)) p.g.move(0, { rz: t }); })); },
    boat() { stand(0, .0, 0, 0, 1, () => { add(C.red, (g) => { const n = low ? 6 : 12, m = 6; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = .3 * Math.pow(max(0, 1 - Math.pow(abs(t), 2.4)), .6), k = .06 * t * t; for (let j = 0; j <= m; j++) { const a = -PI / 2 + (j / m) * PI; g.v(sin(a) * w, .36 + k - cos(a) * .3 * (1 - .3 * t * t), t * .75, 0, 1, 0); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; g.q(a, a + 1, a + m + 2, a + m + 1); } g.soft(0); const v = g.n; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = .28 * Math.pow(max(0, 1 - Math.pow(abs(t), 2.4)), .6), k = .06 * t * t; g.v(-w, .35 + k, t * .74, 0, 1, 0); g.v(w, .35 + k, t * .74, 0, 1, 0); } for (let i = 0; i < n; i++) { const a = v + i * 2; g.q(a, a + 2, a + 3, a + 1); } }, { r: .35 }); add(C.white, (g) => { const p = []; for (let i = 0; i <= 24; i++) { const s = i < 13 ? 1 : -1, t = i < 13 ? i / 12 * 2 - 1 : 1 - (i - 12) / 12 * 2; p.push([s * .3 * Math.pow(max(0, 1 - Math.pow(abs(t), 2.4)), .6), .37 + .06 * t * t, t * .76]); } tube(g, p.slice(0, 24), .022, 6, { closed: true }); }); rod(C.wood, [0, .3, .08], [0, 1.75, .08], .024, 8); add('#fff6e4', (g) => { slab(g, [[-.62, 0], [-.03, 0], [-.03, 1.1]], { o: [.006, .55, .08], u: [0, 0, 1], v: [0, 1, 0] }, .014, .002, .002); }, { r: .85 }); add(C.sky, (g) => { slab(g, [[.04, 0], [.5, 0], [.04, .85]], { o: [.006, .55, .08], u: [0, 0, 1], v: [0, 1, 0] }, .014, .002, .002); }, { r: .85 }); rod(C.wood, [0, .52, .1], [0, .52, -.58], .017, 6); plate(C.red, [[0, -.06], [.22, 0], [0, .06]], .01, .02, 1.68, .08, .001); box(C.wood, -.34, 0, -.32, .34, .07, -.24, .012); box(C.wood, -.34, 0, .24, .34, .07, .32, .012); }); },
    balloons() { const r = seeded(8), cols = [C.red, C.yellow, C.blue, C.green, C.pink, C.purple]; box(C.stone, -.09, 0, -.09, .09, .12, .09, .02, DULL); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(), q = .2 + r() * .14, y = 1.35 + r() * .55, x = cos(a) * q, z = sin(a) * q; pipe(C.cream, [[0, .1, 0], [x * .2, y * .5, z * .2], [x, y - .2, z]], .004, 4, 3, { k: 0 }); lathe(cols[i], [[.018, -.2], [.024, -.21], [.012, -.185], [.06, -.13], [.13, -.02], [.14, .06], [.11, .14], [.06, .175], [0, .185]], 18, x, y, z, { r: .18, k: 0 }); } },
    pinwheel(x, s) { rod(C.white, [0, 0, 0], [0, .78, 0], .018, 8); return { sails: [0, .78, .035], make: () => { for (let i = 0; i < 6; i++) add([C.red, C.yellow, C.green, C.blue, C.purple, C.orange][i], (g) => { const P = [[0, 0, 0], [.26, .02, 0], [.25, .17, .0], [.1, .12, .06]]; const v = P.map((p) => g.v(p[0], p[1], p[2], 0, .2, 1)); g.q(v[0], v[1], v[2], v[3]); g.q(v[0], v[3], v[2], v[1]); g.move(0, { rz: i / 6 * TAU }); }, { k: 0, r: .4 }); ball(C.gold, .03, 0, 0, .03, 10, SHINY); } }; }
  };
  function mushroom(c) { lathe(C.cream, [[.06, 0], [.045, .05], [.04, .13], [.05, .17]], 10, 0, 0, 0, { r: .7 }); lathe(c, [[.05, .155], [.13, .145], [.15, .165], [.13, .22], [.08, .265], [0, .285]], 16, 0, 0, 0, { r: .36 }); if (!low) for (let i = 0; i < 5; i++) ball(C.white, .02, sin(i / 5 * TAU) * .095, .245, cos(i / 5 * TAU) * .095, 7, { r: .5 }, .5); }
  function fence(x0, z0, x1, z1) { const L = hypot(x1 - x0, z1 - z0), n = Math.round(L / .17); stand((x0 + x1) / 2, GY, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), 1, () => { for (const y of [.13, .33]) box(C.white, -L / 2, y, -.012, L / 2, y + .045, .012, .005); for (let i = 0; i <= n; i++) { const x = lerp(-L / 2, L / 2, i / n), h = .46; plate(C.white, [[-.045, 0], [.045, 0], [.045, h - .06], [0, h], [-.045, h - .06]], .022, x, 0, .01, .004); } }); }
  function bunting(x0, z0, x1, z1) { const L = hypot(x1 - x0, z1 - z0), h = 1.5, n = max(1, Math.round(L / 3)); for (const [x, z] of Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), lerp(z0, z1, i / n)])) { stand(x, GY, z, 0, 1, () => { lathe(C.stone, [[.1, 0], [.1, .05], [.07, .07], [0, .07]], 12, 0, 0, 0, DULL); for (let i = 0; i < 6; i++) rod(i % 2 ? C.white : C.red, [0, .05 + i * .25, 0], [0, .3 + i * .25, 0], .026, 10); ball(C.gold, .05, 0, h + .09, 0, 12, SHINY); }); }
    const ux = (x1 - x0) / L, uz = (z1 - z0) / L, cols = [C.red, C.yellow, C.blue, C.green, C.pink]; for (let k = 0; k < n; k++) { const l = L / n, P = (t) => [x0 + ux * (k + t) * l, GY + h - .05 - .34 * 4 * t * (1 - t), z0 + uz * (k + t) * l], m = Math.round(l / .24); pipe(C.white, [0, .2, .4, .6, .8, 1].map(P), .008, 5, 3, { k: 0 }); for (let i = 1; i < m; i++) { const a = P((i - .36) / m), b = P((i + .36) / m), c = P(i / m); add(cols[(i + k) % 5], (g) => { const v = g.v(...a, uz, 0, -ux); g.v(...b, uz, 0, -ux); g.v(c[0], c[1] - .21, c[2], uz, 0, -ux); g.t(v, v + 1, v + 2); g.t(v, v + 2, v + 1); }, { k: 0, r: .8 }); } } }

  // ---------- greenery ----------
  function tree(kind, r) {
    const pot = () => lathe('#cf7c55', [[.17, 0], [.2, .22], [.225, .23], [.225, .28], [.2, .28], [.18, .24], [0, .24]], 14, 0, 0, 0, { r: .7 });
    const g = [C.leaf, C.leaf2, C.leaf3][floor(r() * 3)];
    if (kind === 0) { rod(C.bark, [0, 0, 0], [0, .8, 0], .055, 8, DULL); puff(g, .5, 0, 1.15, 0, r); if (r() < .5) for (let i = 0; i < 9; i++) { const a = r() * TAU, b = -.2 + r() * 1.1; ball(C.red, .045, cos(a) * cos(b) * .5, 1.15 + sin(b) * .5, sin(a) * cos(b) * .5, 8, { r: .3, k: 0 }); } }
    else if (kind === 1) { pot(); rod(C.bark, [0, .2, 0], [0, 1.2, 0], .035, 7, DULL); puff(g, .3, 0, .62, 0, r); puff(g, .23, 0, 1.06, 0, r); puff(g, .15, 0, 1.38, 0, r); }
    else if (kind === 2) { rod(C.bark, [0, 0, 0], [0, .3, 0], .07, 8, DULL); add(C.leaf4, (q) => { const n = low ? 9 : 18; for (const [y, a, h] of [[.22, .5, .62], [.6, .4, .56], [.96, .29, .5]]) turn(q, [[a * .4, y + .04], [a * .94, y], [a, y + .04], [a * .62, y + h * .42], [a * .1, y + h], [0, y + h + .01]], n, {}); }, LEAF); ball(C.gold, .035, 0, 1.49, 0, 8, { r: .3, k: 0 }); }
    else if (kind === 3) { rod(C.bark, [0, 0, 0], [0, .6, 0], .06, 8, DULL); rod(C.bark, [0, .5, 0], [.22, .86, .05], .035, 6, DULL); rod(C.bark, [0, .5, 0], [-.2, .9, -.06], .035, 6, DULL); const c = r() < .45 ? '#f3a9bf' : g; puff(c, .36, .24, 1.05, .06, r); puff(c, .4, -.2, 1.1, -.08, r); puff(c, .36, .02, 1.42, .02, r); }
    else { puff(g, .34, 0, .22, 0, r, .82); if (r() < .6) { const c = [C.pink, C.white, C.yellow][floor(r() * 3)]; for (let i = 0; i < 12; i++) { const a = r() * TAU, b = .1 + r() * 1.2; ball(c, .034, cos(a) * cos(b) * .34, .22 + sin(b) * .29, sin(a) * cos(b) * .34, 7, { r: .6, k: 0 }); } } }
  }
  function flowers(x, z, r, n, rnd) { // a clump: blades of grass and flower heads
    for (let i = 0; i < n * (low ? 1 : 2); i++) blade(x + (rnd() - .5) * r * 2, z + (rnd() - .5) * r * 2, .08 + rnd() * .1, rnd);
    const cols = [C.pink, C.white, C.yellow, C.red, C.purple, C.orange], c = cols[floor(rnd() * cols.length)], c2 = cols[floor(rnd() * cols.length)];
    for (let i = 0; i < n; i++) { const X = x + (rnd() - .5) * r * 1.7, Z = z + (rnd() - .5) * r * 1.7, h = .1 + rnd() * .12, s = .028 + rnd() * .014, tip = (rnd() - .5) * .5, o = { sway: GY, y0: GY, k: .3 };
      add(C.stem, (g) => { const v = g.v(X - .004, GY, Z, 0, 1, 0); g.v(X + .004, GY, Z, 0, 1, 0); g.v(X + tip * .04, GY + h, Z, 0, 1, 0); g.t(v, v + 1, v + 2); }, { ...o, soft: 1 });
      add(rnd() < .7 ? c : c2, (g) => { const m = low ? 5 : 10, q = g.v(0, .002, 0, 0, 1, 0); for (let j = 0; j < m; j++) { const a = j / m * TAU, k = low || j % 2 ? s : s * .62; g.v(sin(a) * k, .008, cos(a) * k, sin(a) * .3, 1, cos(a) * .3); } for (let j = 0; j < m; j++) g.t(q, q + 1 + j, q + 1 + (j + 1) % m); g.move(0, { rx: tip, rz: (rnd() - .5) * .5, ry: rnd() * 6, x: X + tip * .04, y: GY + h, z: Z }); }, { ...o, soft: 1 });
      add(C.gold, (g) => { const q = g.v(0, .014, 0, 0, 1, 0), m = 5; for (let j = 0; j < m; j++) g.v(sin(j / m * TAU) * s * .34, .009, cos(j / m * TAU) * s * .34, 0, 1, 0); for (let j = 0; j < m; j++) g.t(q, q + 1 + j, q + 1 + (j + 1) % m); g.move(0, { rx: tip, x: X + tip * .04, y: GY + h, z: Z }); }, { ...o, soft: 1 }); }
  }
  function blade(x, z, h, rnd) { const a = rnd() * TAU, l = (rnd() - .3) * .5 * h, w = .007 + rnd() * .006; add([C.leaf, C.leaf3, C.leaf2, '#8fc256'][floor(rnd() * 4)], (g) => { const c = cos(a), s = sin(a), v = g.v(x - s * w, GY, z + c * w, 0, 1, 0); g.v(x + s * w, GY, z - c * w, 0, 1, 0); g.v(x + c * l * .4 + s * w * .7, GY + h * .6, z + s * l * .4 - c * w * .7, 0, 1, 0); g.v(x + c * l * .4 - s * w * .7, GY + h * .6, z + s * l * .4 + c * w * .7, 0, 1, 0); g.v(x + c * l, GY + h, z + s * l, 0, 1, 0); g.q(v, v + 1, v + 2, v + 3); g.t(v + 3, v + 2, v + 4); }, { soft: 1, sway: GY, y0: GY, k: .35 }); }

  // ---------- the people: turned wooden pegs. They watch the ball, and hop when one goes in ----------
  const DOLLS = [[C.blue, '#7a4a2c', 0], [C.red, '#2f2622', 1], [C.yellow, '#c9743a', 2], [C.purple, '#efd27a', 1], [C.teal, '#5a3524', 2]], SKIN = ['#f3cfa4', '#b87a4e', '#e4b184', '#8a5636', '#f6d9b6'];
  const dollG = []; let cheer = 0;
  function doll(i) {
    return dollG[i] || (dollG[i] = alone(() => {
      const [a, hair, kind] = DOLLS[i], sk = SKIN[i], o = { r: .34 }; lathe(a, [[.12, 0], [.135, .015], [.13, .05], [.112, .2], [.085, .3], [.05, .345]], 20, 0, 0, 0, o); lathe(C.cream, [[.137, .03], [.138, .045], [.134, .06]], 20, 0, 0, 0, o); lathe(C.cream, [[.093, .275], [.09, .296], [.078, .318]], 20, 0, 0, 0, o); ball(sk, .1, 0, .43, 0, 20, { k: 0, r: .4 });
      for (const y of [.12, .18]) ball(C.gold, .012, 0, y, lerp(.124, .114, (y - .12) / .06), 8, { k: 0, r: .25 }); for (const s of [-1, 1]) { ball(C.dark, .0125, s * .036, .442, .09, 8, { k: 0, r: .15 }); ball('#ef8f7c', .015, s * .058, .41, .076, 8, { k: 0, r: .7 }, .8); pipe(a, [[s * .1, .26, 0], [s * .135, .2, .03], [s * .12, .15, .07]], .024, 8, 3, o); ball(sk, .024, s * .118, .145, .075, 8, { k: 0, r: .4 }); } pipe('#a8483c', [[-.026, .399, .0905], [0, .389, .091], [.026, .399, .0905]], .0045, 5, 3, { k: 0 });
      add(hair, (g) => { turn(g, [[.104, -.012], [.108, .02], [.098, .062], [.06, .096], [0, .109]], 20, {}); g.bend(0, (p) => { if (p[2] > 0) p[1] += p[2] * .42; }); g.move(0, { y: .43, z: -.006 }); }, { k: 0, r: .55 }); if (kind === 1) for (const s of [-1, 1]) ball(hair, .045, s * .105, .45, -.03, 12, { k: 0, r: .55 }); if (kind === 2) { lathe(a, [[.16, .505], [.165, .512], [.16, .52], [.09, .526], [.082, .57], [.06, .588], [0, .592]], 20, 0, 0, -.004, o); lathe(C.cream, [[.0915, .528], [.089, .546]], 20, 0, 0, -.004, o); }
    }, 0).geometry);
  }

  // ---------- the flag, with the hole's number on it ----------
  function flag(H, n, th) {
    // the picture has the flag twice: as it is, and for the back with the number the other way round, so that it reads right from both sides
    const c = canvas(256, 320, (x, w) => { for (const k of [0, 1]) { const y = 80 + k * 160; x.fillStyle = th.a; x.fillRect(0, k * 160, w, 160); x.fillStyle = C.cream; x.beginPath(); x.arc(82, y, 56, 0, TAU); x.fill(); x.fillStyle = mix(th.a, '#301820', .35); x.save(); x.translate(82, y); if (k) x.scale(-1, 1); if (n) { x.font = '800 88px Fredoka, "Baloo 2", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 0, 6); } else { x.beginPath(); starOut(44, .45, 5).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], -p[1])); x.fill(); } x.restore(); } }), t = tex(c);
    const N = low ? 6 : 12, P = [], K = [], U = [], I = []; for (const k of [0, 1]) for (let i = 0; i <= N; i++) for (const e of [1, -1]) { const v = i / N; P.push(v * .46, e * .15 * (1 - v * .72), 0); K.push(0, 0, k ? -1 : 1); U.push(v, 1 - k * .5 - .25 + e * .25 * (1 - v * .72)); }
    for (const k of [0, 1]) for (let i = 0; i < N; i++) { const a = k * (N + 1) * 2 + i * 2; if (k) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, std({ map: t, roughness: .8 })); m.userData.base = P; m.userData.tex = t; m.castShadow = true; return m;
  }
  // the board by the tee: the hole's number and its par
  function board(H, n, th, x, z) {
    const c = canvas(256, 256, (q, w) => { q.fillStyle = C.cream; q.fillRect(0, 0, w, w); q.fillStyle = th.a; q.beginPath(); q.arc(w / 2, 104, 78, 0, TAU); q.fill(); q.fillStyle = C.white; q.textAlign = 'center'; q.textBaseline = 'middle'; if (n) { q.font = '800 122px Fredoka, "Baloo 2", system-ui, sans-serif'; q.fillText(n, w / 2, 112); } else { q.beginPath(); starOut(62, .45, 5).forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](w / 2 + p[0], 104 - p[1])); q.fill(); } q.fillStyle = '#4a3a3a'; q.font = '700 46px Fredoka, "Baloo 2", system-ui, sans-serif'; q.fillText('PAR ' + H.par, w / 2, 222); }), t = tex(c);
    stand(x, GY, z, PI, 1, () => { for (const s of [-1, 1]) { rod(C.wood, [s * .2, -.02, 0], [s * .2, .86, 0], .024, 8, DULL); ball(th.b, .035, s * .2, .88, 0, 10, SHINY); } box(th.a, -.27, .34, -.022, .27, .84, .022, .03, { s: 2 }); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.44, .42), std({ map: t, roughness: .7 })); m.position.set(x, GY + .59, z - .0235); m.rotation.y = PI; m.receiveShadow = true; m.userData.tex = t; return m;
  }

  // ---------- the world round every hole: sky, hills, clouds and far trees ----------
  // Things are drawn from the front to the back, so that nothing is painted and then covered: the hole and what stands round it, the far hills,
  // the lawn, and the sky last of all, as far away as anything can be
  const HORIZON = '#d6ecf2', world = new THREE.Group(), LAWN = '#93c866', LATER = { far: 2, lawn: 5, sky: 10 };
  function* worldRound() {
    const g = new THREE.SphereGeometry(400, 24, 16), q = g.attributes.position, K = [], a = lin(HORIZON), b = lin('#86c6f0'), c = lin('#4a9ee2'); for (let i = 0; i < q.count; i++) { const y = q.getY(i) / 400, t = smooth(0, .3, y), u = smooth(.2, .95, y); for (let j = 0; j < 3; j++) K.push(lerp(lerp(a[j], b[j], t), c[j], u)); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    const sky = new THREE.Mesh(g, MAT.sky); sky.renderOrder = LATER.sky; world.add(sky); yield;
    // the light the shiny things show: this sky, a pale lawn and a bright patch where the sun is
    const es = new THREE.Scene(), sg = g.clone(), fl = new THREE.Mesh(new THREE.CircleGeometry(300, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#aab38c').convertSRGBToLinear() })), sn = new THREE.Mesh(new THREE.SphereGeometry(26, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8, 6) })); sn.position.set(120, 210, -90); fl.rotation.x = -PI / 2; fl.position.y = -6; es.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })), fl, sn);
    const pm = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; scene.environment = pm.fromScene(es, .03, .1, 900).texture; renderer.toneMapping = tm; pm.dispose(); sg.dispose(); yield;
    yield* shadersFirst(); yield* pictures();
    const r = seeded(31); parts = [];
    for (let i = 0; i < 11; i++) { const t = i / 11 * TAU + r() * .3, d = 78 + r() * 46, s = 20 + r() * 20; add(mix([C.leaf3, '#8fbf5e', C.leaf][i % 3], '#cfe6c0', .25), (g2) => { turn(g2, [[1, -.05], [.93, .05], [.74, .16], [.45, .25], [.18, .29], [0, .3]], low ? 20 : 36, {}); g2.move(0, { x: sin(t) * d, y: GY, z: cos(t) * d, sx: s * 1.5, sy: s * (.7 + r() * .5), sz: s }); }, { r: 1, k: 0 }); }
    yield;
    for (let i = 0; i < (low ? 40 : 96); i++) { const t = r() * TAU, d = 24 + r() * r() * 48, s = 1.1 + r() * 1.3; stand(sin(t) * d, GY, cos(t) * d, r() * 6, s, () => { const k = r(), n = r() < .5 ? C.leaf2 : C.leaf; if (k < .55) { rod(C.bark, [0, 0, 0], [0, .8, 0], .06, 5, DULL); farPuff(n, .52, 1.15, r); } else if (k < .8) add(C.leaf4, (q2) => { turn(q2, [[.42, .2], [.45, .24], [.2, .9], [0, 1.6]], 8, {}); }, LEAF); else farPuff(k < .92 ? '#f3a9bf' : n, .5, .35, r); }); if (i % 6 === 5) yield; }
    function farPuff(hex, rr, y, r2) { add(hex, (g3) => { const ge = new THREE.IcosahedronGeometry(rr, 1), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { g3.v(p.getX(i), y + p.getY(i) * .95, p.getZ(i), p.getX(i), p.getY(i), p.getZ(i)); if (i % 3 === 2) g3.t(i - 2, i - 1, i); } ge.dispose(); g3.soft(0); r2(); }, LEAF); }
    const far = yield* meshing(parts, MAT.solid, GY); far.castShadow = far.receiveShadow = false; far.renderOrder = LATER.far; world.add(far); parts = [];
    for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + r() * .4, d = 120 + r() * 60, y = 34 + r() * 26, s = 5 + r() * 4; for (let j = 0; j < 4; j++) { const st = parts.length; farPuff('#ffffff', s * (.62 + r() * .5), 0, r); parts[st].o = { r: 1, k: 0 }; parts[st].g.move(0, { x: sin(t) * d + cos(t) * (j - 1.5) * s * 1.05, y: y + (j === 1 || j === 2 ? s * .25 : 0), z: cos(t) * d - sin(t) * (j - 1.5) * s * 1.05, sy: .72 }); } yield; }
    const clouds = yield* meshing(parts, MAT.cloud, -99); clouds.castShadow = clouds.receiveShadow = false; clouds.renderOrder = LATER.far; world.add(clouds); parts = []; yield;
    // the lawn: close squares near the course for soft patches of colour, one wide ring out to the hills
    const xs = [-420, -160, -60], N = low ? 24 : 44; for (let i = 0; i <= N; i++) xs.push(lerp(-30, 30, i / N)); xs.push(60, 160, 420); const lawn = flat([sheet(xs, xs, () => GY, LAWN, (x, z) => 1 + .07 * sin(x * .31 + 1) * sin(z * .27) + .05 * sin(x * .83 + z * .6) + .03 * sin(x * 1.9 - z * 1.3), null, null, 2.4)], MAT.lawn); lawn.renderOrder = LATER.lawn; world.add(lawn);
  }

  function* pictures() { for (const [t, draw] of paints) { yield* draw(); t.needsUpdate = true; yield; } }

  // ---------- shaders ----------
  // The graphics chip takes a while over each of the couple of dozen shaders, so all of them are asked for before anything else is made, and it
  // works through them meanwhile. three.js itself waits for each one as it asks, so here it is told that there is nothing to wait for yet (0
  // uniforms) and looks properly the first time one is used. A shader that isn't on the list is only made later. The copies of the materials are
  // kept, because three.js throws a shader away with the last material that used it: the flag's used to be made again on every hole.
  let camera = null, more = [], hurry = false; const programs = [], kept = [];
  function* shadersFirst() {
    const gl = renderer.getContext(), ask = gl.getProgramParameter, pic = std({ map: T.blob }); let asking = false; pic.map = T.felt; const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide }), some = { isLight: true, castShadow: true, layers: { test: () => true }, color: new THREE.Color(), intensity: 0, distance: 0 };
    const list = [...Object.values(MAT), pic, drops.material, ...more, depth].map((m) => (m.isMaterial ? [m] : m)); // [material, many copies in one mesh]
    for (const [m0, many] of list) {
      const m = m0.clone(), o = { material: m, isInstancedMesh: !!many || m0 === drops.material, instanceColor: m0 === drops.material ? drops.instanceColor : null, geometry: { attributes: { color: { itemSize: 3 } } }, receiveShadow: true }, was = new Set(renderer.info.programs), check = renderer.debug.checkShaderErrors, real = m0 !== depth, dot = real ? null : new THREE.WebGLRenderTarget(1, 1); if (dot) renderer.setRenderTarget(dot);   // (shadows go into a picture of their own, when three.js knows that some light makes them but not yet what kind)
      if (m0.hasOwnProperty('onBeforeCompile')) m.onBeforeCompile = m0.onBeforeCompile; if (m0.hasOwnProperty('customProgramCacheKey')) m.customProgramCacheKey = m0.customProgramCacheKey; kept.push(m); asking = true;
      gl.getProgramParameter = (p, n) => (n === gl.ACTIVE_UNIFORMS ? 0 : ask.call(gl, p, n)); renderer.debug.checkShaderErrors = false;
      try { renderer.compile({ isScene: real, environment: scene.environment, fog: scene.fog, traverseVisible: (fn) => (real ? scene.traverseVisible(fn) : fn(some)), traverse: (fn) => fn(o) }, camera); } finally { asking = false; delete gl.getProgramParameter; renderer.debug.checkShaderErrors = check; if (dot) { renderer.setRenderTarget(null); dot.dispose(); } }
      for (const p of renderer.info.programs) if (!was.has(p)) {
        const none = p.getUniforms(), U = none.constructor; let u = null; programs.push(p);
        p.getUniforms = () => { if (asking) return none; if (!u) { if (!gl.getProgramParameter(p.program, gl.LINK_STATUS) && !gl.isContextLost()) console.error('Shader:', gl.getProgramInfoLog(p.program)); u = new U(gl, p.program); } return u; };
      }
      yield;
    }
  }
  const linked = () => { const gl = renderer.getContext(), par = gl.getExtension('KHR_parallel_shader_compile'); return !par || gl.isContextLost() || programs.every((p) => !p.program || gl.getProgramParameter(p.program, par.COMPLETION_STATUS_KHR)); };
  // The very first hole: everything in the picture is drawn once into a single dot, a few things at a time, so that the graphics card has it all
  // before there is anything to see. Then the first whole picture is as quick as any other
  function* first(h) {
    const gl = renderer.getContext(), till = performance.now() + 6000, sm = renderer.shadowMap, marks = [], G = h.group; while (!hurry && !linked() && performance.now() < till) yield 'wait';
    if (hurry) return; const behind = (n) => { while (marks.length && (gl.isContextLost() || gl.getSyncParameter(marks[0], gl.SYNC_STATUS) === gl.SIGNALED)) gl.deleteSync(marks.shift()); return !hurry && marks.length > n; };
    for (const [t] of paints) { renderer.initTexture(t); yield; }
    let list = []; scene.add(G); world.position.copy(h.at); scene.traverse((o) => { if (o.isMesh && o.parent.visible) list.push([o, o.visible, o.frustumCulled, o.count]); }); const all = list; list = list.map((q) => q[0]).sort((a, b) => a.material.id - b.material.id); G.visible = world.visible = false;
    try {
      for (let i = 0; i < list.length && !hurry;) {
        while (behind(1)) yield 'wait'; const some = [], seen = new Set(); let v = 0;
        while (i < list.length && some.length < 12 && v < 4e4 && (seen.has(list[i].material) || seen.size < 3)) { const o = list[i++]; seen.add(o.material); some.push(o); v += o.geometry.attributes.position.count; }
        for (const [o] of all) o.visible = false; for (const o of some) { o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; }
        G.visible = world.visible = true; sm.autoUpdate = !marks.any; marks.any = 1; renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);
        try { renderer.render(scene, camera); if (gl.fenceSync) marks.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush(); }
        finally { renderer.setScissorTest(false); sm.autoUpdate = true; for (const [o, on, cull, n] of all) { o.visible = on; o.frustumCulled = cull; if (o.isInstancedMesh) o.count = n; } }
        yield;
      }
      while (behind(0)) yield 'wait';
    } finally { G.visible = world.visible = true; scene.remove(G); for (const q of marks) gl.deleteSync(q); }
  }

  // ---------- soft shadows the quick way ----------
  // three.js looks up sixteen dots of the shadow picture for each dot on the screen and blends them. A graphics card can look up four at once and
  // blend them itself, if it is given how far things are as a depth picture: the same blend from four looks. (Only where the browser has WebGL 2.)
  if (renderer.capabilities.isWebGL2 && renderer.shadowMap.type === THREE.PCFSoftShadowMap && renderer.properties) {
    const X = THREE.ShaderChunk, was = X.shadowmap_pars_fragment, one = 'uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];', end = 'float getShadow( sampler2D shadowMap,';
    if (was.includes(one) && was.includes(end)) {
      X.shadowmap_pars_fragment = was.replace(one, 'uniform highp sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];').replace(end, `float getShadow( highp sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
        shadowCoord.xyz /= shadowCoord.w; shadowCoord.z += shadowBias; if ( any( lessThan( shadowCoord.xyz, vec3( 0. ) ) ) || any( greaterThan( shadowCoord.xyz, vec3( 1. ) ) ) ) return 1.;
        vec2 px = 1. / shadowMapSize, f = fract( shadowCoord.xy * shadowMapSize + .5 ), uv = shadowCoord.xy - f * px, wa = 2. - f, wb = 1. + f, a = uv + px * ( 1. / wa - 1. ), b = uv + px * ( 1. + f / wb );
        return ( wa.x * wa.y * texture( shadowMap, vec3( a, shadowCoord.z ) ) + wb.x * wa.y * texture( shadowMap, vec3( b.x, a.y, shadowCoord.z ) ) + wa.x * wb.y * texture( shadowMap, vec3( a.x, b.y, shadowCoord.z ) ) + wb.x * wb.y * texture( shadowMap, vec3( b, shadowCoord.z ) ) ) / 9.;
      }
      ` + end);
      const gl = renderer.getContext(); let set = null;
      // (the picture in colour that three.js makes with it is never looked at: taking it off gives 16 MB back)
      const noColour = (map) => { const to = renderer.getRenderTarget(), had = map.texture; map.texture = map.colour; renderer.setRenderTarget(map); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); renderer.setRenderTarget(to); gl.deleteTexture(renderer.properties.get(map.colour).__webglTexture); map.texture = had; };
      const depthToo = () => { const sm = renderer.shadowMap, draw = sm.render; sm.render = (lights, sc, cam) => {
        const S = lights.length === 1 && lights[0].isDirectionalLight ? lights[0].shadow : null; if (!S) return draw.call(sm, lights, sc, cam);
        if (!S.map) { const { x, y } = S.mapSize; S.map = new THREE.WebGLRenderTarget(x, y, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat }); S.camera.updateProjectionMatrix(); S.map.depthTexture = new THREE.DepthTexture(x, y, THREE.UnsignedIntType, undefined, undefined, undefined, THREE.LinearFilter, THREE.LinearFilter); S.map.colour = S.map.texture; }
        S.map.texture = S.map.colour; draw.call(sm, lights, sc, cam); S.map.texture = S.map.depthTexture;
        const t = renderer.properties.get(S.map.depthTexture).__webglTexture; if (t && t !== set) { set = t; renderer.state.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); renderer.state.unbindTexture(); noColour(S.map); }
      }; };
      depthToo(); renderer.domElement.addEventListener('webglcontextrestored', depthToo);   // (three.js starts again with a new shadowMap when the browser gives the graphics card back)
    }
  }

  // ---------- one hole ----------
  // cur: the one on show. A hole keeps everything of its own that moves or has to be thrown away with it
  let cur = null; const NONE = { ducks: [], spin: [], dolls: [], wheels: [], flag: null };
  const fresh = () => ({ group: null, movers: [], bumps: [], ducks: [], spin: [], dolls: [], wheels: [], tidy: [], flag: null, at: null });
  function* making(H, number) {
    const name = H.daily ? 'daily' : H.n, th = Object.assign({}, THEME[name] || THEME.daily), G = B.group = new THREE.Group(), { movers, bumps, spin, dolls, wheels: wheelsets, tidy } = B, rnd = seeded([...H.n].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) + (H.daily | 0)); B.at = new THREE.Vector3(H.cx, 0, H.cz); parts = [];
    if (H.daily) { const K = [C.red, C.blue, C.teal, C.purple, C.orange, C.green, C.pink], L = ['cottage', 'toadhouse', 'windmill', 'lighthouse', 'castle', 'tent', 'blocks'], z = H.bz1; th.a = K[floor(rnd() * K.length)]; th.b = rnd() < .5 ? C.yellow : C.gold; const i = floor(rnd() * L.length), j = (i + 1 + floor(rnd() * (L.length - 1))) % L.length; th.set = [[L[i], 4.6, z * .45, -PI / 2 - .2, 1], [L[j], -5, z * .72, PI / 2 + .2, .9], ['bunting', -2.2, z + 1.3, 2.2, z + 1.3]]; }
    yield* course(H, th, G); const onCourse = parts; parts = []; yield;
    // ---- what stands round it. `busy` holds circles nothing else may stand in
    const busy = [], clear = (x, z, r) => H.P.every((p) => hypot(max(p.x0 - x, 0, x - p.x1), max(p.z0 - z, 0, z - p.z1)) > r) && busy.every((b) => hypot(b[0] - x, b[1] - z) > b[2] + r), SIZE = { cottage: 1.25, toadhouse: 1.35, windmill: 1.2, lighthouse: 1.15, castle: 1.9, tent: 1.8, station: 1.9, train: 1.7, beach: 2, hut: .7, blocks: 1.3, books: 1.1, crayons: .7, ring: 1.5, boat: .85, shade: .9, palm: .5, signal: .3, balloons: .4, pinwheel: .3, bucket: .5 };
    for (const [k, x, z, ry, s, ex] of th.set) {
      yield; if (k === 'fence') { fence(x, z, ry, s); for (let t = 0; t <= 1; t += .25) busy.push([lerp(x, ry, t), lerp(z, s, t), .3]); continue; } if (k === 'bunting') { bunting(x, z, ry, s); busy.push([x, z, .3], [ry, s, .3]); continue; }
      let mv = null; stand(x, GY, z, ry || 0, s || 1, () => { mv = TOWN[k](ex); }); busy.push([x, z, (SIZE[k] || 1) * (s || 1)]);
      if (mv && mv.sails) { const m = alone(mv.make), q = mv.sails, c = cos(ry || 0), n = sin(ry || 0); const g = new THREE.Group(); g.position.set(x + (q[0] * c + q[2] * n) * s, GY + q[1] * s, z + (q[2] * c - q[0] * n) * s); g.rotation.y = ry; g.scale.setScalar(s); g.add(m); G.add(g); spin.push([m, k === 'pinwheel' ? 2.2 : .55]); }
    }
    for (const m of H.M) if (m.k === 'mill') stand(m.x, m.y0, m.z, 0, 1, () => millHouse(th));
    for (const t of H.T) for (let k = 0; k <= 1; k += .125) busy.push([lerp(t.x + t.dx * .4, t.ox - t.odx * .4, k), lerp(t.z + t.dz * .4, t.oz - t.odz * .4, k), .3]);
    // the board by the tee, and the stepping stones from behind it, up the left side, to past the flag
    const bz = H.tee[1] - .55; let west = 9; for (const p of H.P) if (bz >= p.z0 - .5 && bz <= p.z1 + .5) west = min(west, p.x0); const sx = west - .6; G.add(board(H, number, th, sx, bz + .1)); busy.push([sx, bz + .1, .45]);
    const edge = (z) => { let e = 9; for (const p of H.P) if (z > p.z0 - .9 && z < p.z1 + .9) e = min(e, p.x0); return e; }, pathX = (z) => { let s = 0, n = 0; for (let q = -1.6; q <= 1.6; q += .4) { const e = edge(clamp(z + q, H.bz0, H.bz1)); if (e < 9) { s += e; n++; } } return (n ? s / n : 0) - 1.45; };
    { let k = 0; for (let z = H.bz0 - 4; z < H.bz1 + 3; z += .43) { const x = pathX(z) + (k++ % 2 ? .1 : -.1) + (rnd() - .5) * .06, r = .165 + rnd() * .045; if (!clear(x, z, .24)) continue; const n = low ? 7 : 13, a = rnd() * 6, w = [1 + rnd() * .16, .9 + rnd() * .1]; add([C.stone, C.stone3, C.stone2][floor(rnd() * 3)], (g) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, q = r * (1 + .07 * sin(t * 3 + a) + .05 * sin(t * 2 - a)); o.push([cos(t) * q * w[0], sin(t) * q * w[1]]); } slab(g, o, S.lying(GY - .01, x, z), .034, .01, 0); }, { r: .95, k: 0 }); busy.push([x, z, .16]); if (k % 2) for (let i = 0; i < 3; i++) { const t = rnd() * TAU; blade(x + cos(t) * (r + .02), z + sin(t) * (r + .02), .05 + rnd() * .05, rnd); } } }
    yield;
    // people along the path
    { const n = 4, off = floor(rnd() * 5); for (let i = 0; i < n; i++) { const z = lerp(H.tee[1] + 2.4, H.bz1 - .3, (i + rnd() * .5) / n), x = pathX(z) + .62; if (!clear(x, z, .22)) continue; const m = new THREE.Mesh(doll((i + off) % 5), MAT.solid); m.position.set(x, GY, z); m.scale.setScalar(1.15 + rnd() * .3); m.castShadow = m.receiveShadow = true; G.add(m); dolls.push({ m, p: rnd() * 6, a: PI / 2 }); busy.push([x, z, .2]); } }
    // flowers along the foot of the walls
    const outer = (x, z) => H.P.every((p) => !(x > p.x0 - .02 && x < p.x1 + .02 && z > p.z0 - .02 && z < p.z1 + .02));
    for (const w of H.W) { yield; const L = hypot(w.bx - w.ax, w.bz - w.az), nx = -(w.bz - w.az) / L, nz = (w.bx - w.ax) / L; for (let d = .15; d < L; d += low ? .5 : .3) for (const s of [-1, 1]) { const q = d + (rnd() - .5) * .2, x = lerp(w.ax, w.bx, q / L), z = lerp(w.az, w.bz, q / L), o = .13 + rnd() * .1, X = x + nx * s * o, Z = z + nz * s * o; if (!outer(X, Z) || !outer(x + nx * s * .08, z + nz * s * .08) || rnd() < .22) continue; if (rnd() < .4) flowers(X, Z, .1, low ? 2 : 4, rnd); else for (let i = 0; i < (low ? 3 : 8); i++) blade(X + (rnd() - .5) * .2, Z + (rnd() - .5) * .2, .07 + rnd() * .1, rnd); } }
    // trees, bushes, toadstools and flower patches. Nothing tall right behind the tee, where the camera is
    const dir = Math.atan2(H.cup[0] - H.tee[0], H.cup[1] - H.tee[1]), back = (x, z) => { const X = x - H.tee[0], Z = z - H.tee[1], al = X * sin(dir) + Z * cos(dir), la = X * cos(dir) - Z * sin(dir); return al < 1 && abs(la) < 2.6 - al * .4; };
    const W = H.bx1 - H.bx0, D = H.bz1 - H.bz0, spot = (r, g0, g1) => { for (let i = 0; i < 30; i++) { const a = rnd() * TAU, d = g0 + rnd() * (g1 - g0), x = clamp(H.cx + cos(a) * 99, H.bx0 - d, H.bx1 + d), z = clamp(H.cz + sin(a) * 99, H.bz0 - d, H.bz1 + d), side = rnd() < W / (W + D) * .8, X = side ? H.bx0 - d + rnd() * (W + 2 * d) : x, Z = side ? z : H.bz0 - d + rnd() * (D + 2 * d); if (clear(X, Z, r + g0 * .5)) return [X, Z]; } return null; };
    for (let i = 0; i < (low ? 16 : 26); i++) { const k = [0, 0, 1, 2, 3, 3, 2][floor(rnd() * 7)], s = .85 + rnd() * .55, p = spot(.75 * s, 2.0, 9); if (!p || back(...p)) continue; stand(p[0], GY, p[1], rnd() * 6, s, () => tree(k, rnd)); busy.push([...p, .55 * s]); yield; }
    for (let i = 0; i < (low ? 10 : 20); i++) { const s = .7 + rnd() * .5, p = spot(.36 * s, .9, 6); if (!p) continue; stand(p[0], GY, p[1], rnd() * 6, s, () => tree(4, rnd)); busy.push([...p, .34 * s]); if (i % 4 === 3) yield; }
    for (let i = 0; i < (low ? 8 : 16); i++) { const s = .5 + rnd() * .6, p = spot(.12, .5, 5); if (!p) continue; stand(p[0], GY, p[1], rnd() * 6, s, () => mushroom([C.red, C.orange, C.pink][floor(rnd() * 3)])); busy.push([...p, .12]); }
    for (let i = 0; i < (low ? 22 : 54); i++) { const p = spot(.1, .35, 6); if (!p) continue; flowers(p[0], p[1], .16 + rnd() * .12, low ? 3 : 7, rnd); if (i % 8 === 7) yield; } for (let i = 0; i < (low ? 60 : 240); i++) { const p = spot(.02, .2, 6); if (!p) continue; for (let j = 0; j < 4; j++) blade(p[0] + (rnd() - .5) * .08, p[1] + (rnd() - .5) * .08, .05 + rnd() * .07, rnd); if (i % 40 === 39) yield; }
    const round = parts; parts = onCourse;
    // ---- flag
    const pole = [[.012, 0], [.012, 1.26], [.012, 1.26]]; const cx = H.cup[0], cz = H.cup[1]; lathe(C.white, pole, 10, cx, H.cupY - .28, cz, { k: 0, r: .3 }); for (let i = 0; i < 3; i++) lathe(th.a, [[.0128, .3 + i * .2], [.0128, .4 + i * .2]], 10, cx, H.cupY - .12, cz, { k: 0, r: .3 }); ball(C.gold, .024, cx, H.cupY + 1.0, cz, 10, { k: 0, r: .25 });
    yield; const flagM = B.flag = flag(H, number, th); flagM.position.set(cx, H.cupY + .84, cz); G.add(flagM); yield;
    // ---- meshes
    G.add(yield* meshing(parts, MAT.solid, GY)); yield; G.add(yield* meshing(round.filter((p) => !p.o.soft), MAT.town, GY)); yield; const sf = yield* meshing(round.filter((p) => p.o.soft), MAT.soft, GY); sf.castShadow = false; G.add(sf); parts = []; yield;
    for (const q of H.B) { const g = new THREE.Group(); g.position.set(q.x, q.y, q.z); const post = new THREE.Mesh(toadstool(q.r), bumpMat()); post.castShadow = post.receiveShadow = true; g.add(post); G.add(g); bumps.push({ q, g, post }); tidy.push(post.material); }
    for (const m of H.M) {
      yield; const g = new THREE.Group(); if (m.k === 'slide') { const len = m.ax ? m.w : m.l, wd = m.ax ? m.l : m.w, e = alone(() => engine(len, wd, th.b === C.gold ? C.blue : th.b, C.red), 0), t = new THREE.Group(); t.rotation.y = m.ax ? 0 : -PI / 2; t.add(e); const wg = alone(() => wheels(wd, C.red)).geometry; for (const x of [-len * .27, len * .27]) { const w = new THREE.Mesh(wg, MAT.solid); w.position.set(x, .07, 0); w.castShadow = true; t.add(w); wheelsets.push({ w, g, ax: m.ax }); } g.add(t); g.position.y = m.y0; }
      else if (m.k === 'mill') { g.add(alone(() => millSails(th), -9, MAT.town)); g.position.set(m.x, m.y0 + 1.15, m.z); }
      else { const s = alone(() => spinner(m, th)); g.add(s); g.position.set(m.x, m.y0, m.z); } G.add(g); movers.push({ m, mesh: g });
    }
    G.traverse((o) => { if (o.userData.tex) tidy.push(o.userData.tex, o.material); });
    return B;
  }
  const bumpMat = () => { const m = MAT.solid.clone(); m.onBeforeCompile = MAT.solid.onBeforeCompile; m.emissive.set('#ff5a30'); m.emissiveIntensity = 0; return m; };
  const hole = (H, number) => { const B = fresh(); return job(making(H, number), B); };
  // puts a hole up in place of the one before. H: the one being played, which may be another copy than the shapes were made from
  function show(h, H) {
    if (cur) { scene.remove(cur.group); drop(cur); } cur = h; cheer = 0; h.movers.forEach((v, i) => { v.m = H.M[i]; }); h.bumps.forEach((v, i) => { v.q = H.B[i]; }); world.position.copy(h.at); scene.add(h.group);
  }
  // a hole that is no longer played: everything but the shapes kept for next time
  function drop(h) { const keep = new Set([...Object.values(toads), ...dollG]); if (h.group) h.group.traverse((o) => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); }); for (const t of h.tidy) t.dispose(); }
  // stop a job for good; a hole that was in it goes too
  function stop(j) { if (!j.done) j.gen.return(); if (j.B) drop(j.B); }

  // ---------- balls ----------
  const ballG = new THREE.SphereGeometry(R, low ? 24 : 40, low ? 16 : 28), blobG = new THREE.PlaneGeometry(R * 3, R * 3), ax = new THREE.Vector3(), dq = new THREE.Quaternion();
  function makeBall(color) {
    const m = new THREE.Mesh(ballG, std({ map: T.ball, normalMap: T.ballN, roughness: .24 })); m.material.normalScale.set(.75, .75); m.material.envMapIntensity = 1.15; m.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.88,.76),smoothstep(.35,.65,texture2D(map,vUv).r));'); };
    m.userData.mat = m.material; paintBall(m, color); m.castShadow = true; m.rotation.set(.5, .3, .9); const b = new THREE.Mesh(blobG, new THREE.MeshBasicMaterial({ map: T.blob, color: '#000', transparent: true, opacity: .5, depthWrite: false, toneMapped: false })); b.rotation.x = -PI / 2; m.userData.blob = b; return m;
  }
  function paintBall(m, color) { m.userData.mat.color.set(color).convertSRGBToLinear(); }
  function roll(m, dx, dz) { const d = hypot(dx, dz); if (d < 1e-5 || d > .6) return; ax.set(dz / d, 0, -dx / d); dq.setFromAxisAngle(ax, d / R); m.quaternion.premultiply(dq); }

  // ---------- splashes and confetti ----------
  const DN = 46, drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std({ roughness: .3 }), DN), dv = [], dm = new THREE.Matrix4(), dp = new THREE.Vector3(), ds = new THREE.Vector3(), dr = new THREE.Quaternion(), dc = new THREE.Color(); drops.frustumCulled = false; drops.visible = false; for (let i = 0; i < DN; i++) { dv.push({ t: 0, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, s: 0 }); drops.setColorAt(i, dc.set('#fff')); }
  function burst(x, y, z, n, cols, up, out, size, flat2) { drops.visible = true; for (let i = 0; i < n; i++) { const d = dv[i], a = Math.random() * TAU, q = out * (.35 + Math.random() * .65); d.t = .7 + Math.random() * .5; d.x = x + cos(a) * .06; d.y = y + .03; d.z = z + sin(a) * .06; d.a = cos(a) * q; d.b = up * (.6 + Math.random() * .55); d.c = sin(a) * q; d.s = size * (.6 + Math.random() * .7); d.f = flat2; d.r = Math.random() * 9; drops.setColorAt(i, dc.set(cols[i % cols.length]).convertSRGBToLinear()); } for (let i = n; i < DN; i++) dv[i].t = 0; drops.instanceColor.needsUpdate = true; }
  const splash = (x, y, z) => burst(x, y, z, 26, ['#bfeaf7', '#ffffff', '#7fd0e8'], 2.1, .9, .017, 0), hooray = (x, y, z, plain) => { cheer = 1; if (!plain) burst(x, y, z, DN, [C.red, C.yellow, C.blue, C.green, C.pink, C.white], 2.9, .95, .02, 1); };

  let clock = 0; const lastW = new WeakMap();
  function tick(dt, b, playing) {
    eye.value.set(b.x, b.y, b.z, playing ? 1 : 0); clock += dt; time.value = clock; cheer = max(0, cheer - dt * .42);
    const { flag: flagM, ducks, spin, dolls, wheels: wheelsets } = cur || NONE;
    if (flagM) { const q = flagM.geometry.attributes.position, B = flagM.userData.base; for (let i = 0; i < q.count; i++) { const x = B[i * 3], k = x / .46; q.array[i * 3 + 2] = k * .055 * sin(clock * 5.2 - x * 13); q.array[i * 3 + 1] = B[i * 3 + 1] - k * k * .02 + k * .008 * sin(clock * 4 - x * 9); } q.needsUpdate = true; flagM.rotation.y = -.35 + .22 * sin(clock * .7); }
    for (const d of ducks) { const t = clock * .28 + d.p; d.m.position.set(d.x + sin(t) * d.rx, d.y + .004 * sin(clock * 2.1 + d.p), d.z + cos(t * .7) * d.rz); d.m.rotation.y = Math.atan2(cos(t) * d.rx, -sin(t * .7) * .7 * d.rz) + .1 * sin(clock); d.m.rotation.z = .05 * sin(clock * 1.7 + d.p); }
    for (const [m, s] of spin) m.rotation.z -= dt * s;
    for (const d of dolls) { const want = Math.atan2(b.x - d.m.position.x, b.z - d.m.position.z); let q = want - d.a; q = Math.atan2(sin(q), cos(q)); d.a += q * min(1, dt * 3); d.m.rotation.y = d.a; const h = cheer > 0 ? abs(sin(clock * 9 + d.p)) * .22 * min(1, cheer * 2) : 0; d.m.position.y = GY + h; d.m.rotation.z = cheer > 0 ? .12 * sin(clock * 9 + d.p) * min(1, cheer * 2) : .02 * sin(clock * 1.3 + d.p); }
    for (const w of wheelsets) { const p = w.ax ? w.g.position.x : w.g.position.z, l = lastW.get(w); if (l != null) w.w.rotation.z -= (p - l) / .068; lastW.set(w, p); }
    if (drops.visible) { let any = 0; for (let i = 0; i < DN; i++) { const d = dv[i]; if (d.t > 0) { any = 1; d.t -= dt; d.b -= dt * (d.f ? 4.2 : 9); if (d.f) { d.a *= 1 - dt * .9; d.c *= 1 - dt * .9; d.b = max(d.b, -.9); } d.x += d.a * dt; d.y += d.b * dt; d.z += d.c * dt; } const s = d.t > 0 ? d.s * min(1, d.t * 4) : 0; dp.set(d.x, d.y, d.z); ds.set(s, d.f ? s * .25 : s, d.f ? s * .8 : s); dr.setFromAxisAngle(ax.set(.6, .5, .62), d.r + clock * 7); dm.compose(dp, dr, ds); drops.setMatrixAt(i, dm); } drops.instanceMatrix.needsUpdate = true; if (!any) drops.visible = false; }
  }
  scene.add(world, drops);
  return {
    prepare(cam, mats) { camera = cam; more = mats || []; return job(worldRound()); }, hole, first: (h) => job(first(h)), run, stop, show, drop,
    light() { low = true; S.hi = false; }, get low() { return low; }, get clock() { return clock; }, ball: makeBall, paint: paintBall, roll, tick, cheer: hooray, splash, flag: () => (cur ? cur.flag : null), HORIZON, water: T.water, world, MAT, C
  };
};
