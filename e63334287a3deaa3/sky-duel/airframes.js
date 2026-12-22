/*
 * Sky Duel's planes, missiles, rings and wreckage: every model in the air, made in code. Load after ../modelkit.js.
 *
 *   const A = window.SkyPlanes({ THREE, low, size });
 *   A.frames[0..3]   Puffin, Swift, Heron, Dart: { body, trim, top, prop, propR, tip, tail, info, nose }
 *                      body  what is painted in the plane's own colour (the instance colour)
 *                      trim  engine, spinner, struts, wheels, guns, lights: its colours are in the vertices
 *                      top   the canopy, its frame and the pilot; the cockpit view and shot-down planes leave it out
 *   A.bodyMat(o), A.trimMat(o), A.topMat()   their materials;  A.sky  the sky colours they reflect (set by setSky)
 *   A.missile, A.ring, A.icons[3], A.plate, A.propTex
 *
 * LOOKS ONLY. Nothing here is read by flight, shooting, hits or bots. Sizes: a plane is built with +z the nose, +x the
 * pilot's LEFT and y up, in the same units as before (index.html scales them all by PLANE_SIZE), and keeps its old
 * wingspan, so the hit sphere, the HUD boxes and the camera still fit it. The parts that hang lower than the 2.2 m of
 * ground clearance are only the Puffin's wheels.
 *
 * Moving parts cost nothing extra: each vertex of an aileron, elevator or rudder knows how far behind its hinge it is
 * (the `surf` attribute of a body), and each plane has one vec4 (aCtl: roll, pitch, yaw) that says how far they are
 * turned; the body's shader does the rest. In trim and top `surf` is [shine, glow, see-through].
 *
 * Panel lines, hinges, rivets and the cream markings are one drawn picture for all four planes (`livery`): red is how
 * dark a spot is, green where it is cream instead of the plane's colour, blue how shiny. hangar.js paints over the same
 * materials (see the skin notes in bodyMat).
 */
window.SkyPlanes = function (X) {
  'use strict';
  const T = X.THREE, MK = window.MK, low = !!X.low, S = X.size, PI = Math.PI, TAU = PI * 2, { lerp, clamp } = MK;
  const linear0 = MK.linear; MK.linear = false; // this game writes its colours straight to the screen
  const q = (hi, lo) => low ? lo : hi;

  // ---------------- palette ----------------
  const C = { navy: '#263a5c', navyLite: '#3b5580', steel: '#9aa5b2', dark: '#2a2f37', rubber: '#1b1d21', leather: '#7b4a2a', cream: '#f4ecd8', brass: '#d9a441', burnt: '#6d5a50',
    glass: '#bfe3f7', red: '#ff3b30', green: '#3dff7a', white: '#ffffff', skin: '#e2a77d', glow: '#ff9a3c' };

  // ---------------- helpers ----------------
  const v3 = (n, a, b, c) => { const s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { s[i * 3] = a; s[i * 3 + 1] = b; s[i * 3 + 2] = c; } return new T.BufferAttribute(s, 3); };
  // colour a piece of trim or top: k = { s: shine, g: glow, a: see-through }
  const tint = (g, col, k) => { MK.paint(g, col); k = k || {}; g.setAttribute('surf', v3(g.attributes.position.count, k.s == null ? 0.35 : k.s, k.g || 0, k.a == null ? 1 : k.a)); return g; };
  const rod = (a, b, r, col, k, seg) => tint(MK.tube([a, b], r, seg || q(6, 4)), col, k);
  const both = (f) => [f(1), f(-1)];
  const flat = (g) => { g.setAttribute('surf', v3(g.attributes.position.count, 0, 0, 0)); return g; };
  // where each kind of part lives in the livery picture: every plane has a 512 x 512 quarter of it (pixels from the top left)
  const BOX = { fus: [0, 0, 512, 168], top: [0, 176, 512, 288], bot: [0, 296, 512, 376], tail: [0, 384, 250, 448], fin: [262, 384, 512, 512], plain: [20, 470, 200, 500] };
  const uvAt = (f, box, s, t) => { const b = BOX[box], x = (f % 2) * 512 + lerp(b[0], b[2], clamp(s, 0.004, 0.996)), y = (f >> 1) * 512 + lerp(b[1], b[3], clamp(t, 0.008, 0.992)); return [x / 1024, 1 - y / 1024]; };
  // a body piece with no picture of its own
  const plain = (g, f, s) => { const n = g.attributes.position.count, u = uvAt(f, 'plain', s == null ? 0.5 : s, 0.5), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = u[0]; a[i * 2 + 1] = u[1]; } g.setAttribute('uv', new T.BufferAttribute(a, 2)); return flat(g); };

  // The fuselage: a loft along z. Its picture runs from the tail (left) to the nose, and from the spine down to the belly.
  function fuselage(f, rings, o) {
    const g = MK.loft(rings, Object.assign({ axis: 'z', seg: q(22, 12), sub: q(3, 1), cap: ['round', 'none'] }, o)), P = g.attributes.position.array, n = P.length / 3, a = new Float32Array(n * 2);
    const z0 = rings[0].z, z1 = rings[rings.length - 1].z, cy = (z) => { for (let i = 0; i < rings.length - 1; i++) if (z <= rings[i + 1].z) return lerp(rings[i].y || 0, rings[i + 1].y || 0, clamp((z - rings[i].z) / (rings[i + 1].z - rings[i].z), 0, 1)); return rings[rings.length - 1].y || 0; };
    for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2], u = uvAt(f, 'fus', (z - z0) / (z1 - z0), 0.5 - Math.atan2(y - cy(z), x) / PI); a[i * 2] = u[0]; a[i * 2 + 1] = u[1]; }
    g.setAttribute('uv', new T.BufferAttribute(a, 2)); return flat(g);
  }

  // A wing with a real section: st = [[x, y, z of the front edge, chord], ...] from the middle out; thick is its height as a
  // share of the chord; tip: how much of the end is rounded off; move: { a, b, at, roll, pitch, yaw } is the part behind the
  // hinge line `at` (a share of the chord) between x = a and x = b, and which controls turn it. One side, +x.
  const CH = low ? [0, 0.06, 0.3, 0.74, 1] : [0, 0.015, 0.06, 0.16, 0.32, 0.54, 0.74, 1];
  const sect = (c) => 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c * c * c - 0.1036 * c * c * c * c);
  function wing(f, st, o) {
    const half = st[st.length - 1][0], tip = o.tip == null ? 0.8 : o.tip, mv = o.move, pos = [], nor = [], uv = [], sf = [], idx = [], xs = new Set();
    for (const s of st) xs.add(s[0]); if (tip > 0) { xs.delete(half); for (const k of q([0, 0.35, 0.62, 0.82, 0.94, 0.992], [0, 0.6, 0.97])) xs.add(half - tip + tip * k); }
    if (mv) { xs.add(mv.a); xs.add(mv.b); }
    const list = [...xs].filter((x) => x <= half).sort((a, b) => a - b), rows = [];
    for (const x of list) { if (mv && x === mv.a) rows.push([x, 0], [x, 1]); else if (mv && x === mv.b) rows.push([x, 1], [x, 0]); else rows.push([x, mv && x > mv.a && x < mv.b ? 1 : 0]); }
    const at = (x) => { let i = 0; while (i < st.length - 2 && x > st[i + 1][0]) i++; const a = st[i], b = st[i + 1], t = clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
    const N = CH.length * 2 - 1;
    for (const [x, m] of rows) {
      let [y, z, c] = at(x), th = (o.thick || 0.11) * (o.thin ? lerp(1, o.thin, x / half) : 1);
      if (tip > 0 && x > half - tip) { const u = (x - half + tip) / tip, k = Math.sqrt(Math.max(0, 1 - u * u)), c2 = c * lerp(o.square || 0.12, 1, k); z -= (c - c2) * 0.42; c = c2; }
      for (let i = 0; i < N; i++) { // from the back edge over the top to the front, and back underneath
        const up = i < CH.length, k = CH[up ? CH.length - 1 - i : i - CH.length + 1], t = sect(k) * th * c, cam = (o.camber || 0) * c * 4 * k * (1 - k), zz = z - k * c;
        pos.push(x, y + cam + (up ? t : -t * (o.sym ? 1 : 0.62)), zz);
        const w = uvAt(f, up ? o.box || 'top' : o.under || 'bot', x / half, k); uv.push(w[0], w[1]);
        const d = m && mv && k > mv.at - 1e-6 ? (k - mv.at) * c : m && mv && mv.all ? (k - mv.at) * c : 0; sf.push(-(mv && mv.roll || 0) * d, (mv && mv.pitch || 0) * d, (mv && mv.yaw || 0) * d);
      }
    }
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < N - 1; i++) { const a = r * N + i, b = a + 1, c = a + N, d = c + 1; if (rows[r][0] !== rows[r + 1][0]) idx.push(a, b, c, b, d, c); }
    // the way each point faces, from its neighbours; the front edge comes out round and the back edge sharp
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal.array; for (let r = 0; r < rows.length - 1; r++) if (rows[r][0] === rows[r + 1][0]) for (let i = 0; i < N; i++) { const a = (r * N + i) * 3, b = a + N * 3; let l = 0; const s = [0, 1, 2].map((k) => n[a + k] + n[b + k]); l = Math.hypot(...s) || 1; for (let k = 0; k < 3; k++) n[a + k] = n[b + k] = s[k] / l; }
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('surf', new T.BufferAttribute(new Float32Array(sf), 3));
    return g;
  }
  // the other side: mirrored, with its roll part turning the other way
  function mirror(g) { const m = MK.mirror(g), s = m.attributes.surf.array; for (let i = 0; i < s.length; i += 3) s[i] = -s[i]; return m; }
  const pair = (f, st, o) => { const g = wing(f, st, o); return [g, mirror(g)]; };
  // an upright fin: a wing turned on its end
  function fin(f, x, y, st, o) { const g = wing(f, st, Object.assign({ sym: true, box: 'fin', under: 'fin', tip: 0.5 }, o)); g.applyMatrix4(new T.Matrix4().set(0, -1, 0, x, 1, 0, 0, y, 0, 0, 1, 0, 0, 0, 0, 1)); return g; }

  // ---------------- small parts ----------------
  const spinner = (z0, z1, r, p) => { const n = q(9, 5), prof = []; for (let i = 0; i <= n; i++) { const t = i / n; prof.push([Math.max(0.001, r * Math.pow(1 - Math.pow(t, p || 1.9), 0.62)), lerp(z0, z1, t)]); } return tint(MK.at(MK.turn(prof, q(18, 10)), 0, 0, 0, PI / 2), C.navy, { s: 0.9 }); };
  const wheel = (x, y, z, r, w) => { const L = [tint(MK.at(MK.wheelTurn([[r * 0.62, -w / 2], [r * 0.92, -w / 2], [r, -w * 0.25], [r, w * 0.25], [r * 0.92, w / 2], [r * 0.62, w / 2]], q(16, 9)), x, y, z), C.rubber, { s: 0.06 }),
    tint(MK.at(MK.wheelTurn([[0.001, -w * 0.46], [r * 0.3, -w * 0.5], [r * 0.64, -w * 0.4], [r * 0.64, w * 0.4], [r * 0.3, w * 0.5], [0.001, w * 0.46]], q(14, 8)), x, y, z), C.cream, { s: 0.4 })]; return L; };
  function radial(z, r, n) { // a round engine seen from the front: a crank case and its cylinders
    const L = [tint(MK.at(MK.turn([[r * 0.42, -0.1], [r * 0.38, 0.16], [r * 0.22, 0.32], [0.001, 0.34]], q(14, 8)), 0, 0, z, PI / 2), C.steel, { s: 0.6 }), tint(MK.at(MK.turn([[r, 0], [0.001, 0.01]], q(18, 10)), 0, 0, z - 0.3, PI / 2), '#14161a', { s: 0 })];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + PI / 2, c = Math.cos(a), s = Math.sin(a); L.push(rod([c * r * 0.36, s * r * 0.36, z - 0.08], [c * r * 0.93, s * r * 0.93, z - 0.08], [r * 0.17, r * 0.15], '#5b626d', { s: 0.4 }, q(7, 5)));
      if (!low) for (const k of [0.5, 0.62, 0.74, 0.86]) L.push(rod([c * r * k, s * r * k, z - 0.08], [c * r * (k + 0.05), s * r * (k + 0.05), z - 0.08], r * 0.2, '#838d99', { s: 0.5 }, 7)); }
    return L;
  }
  const light = (x, y, z, col, r) => tint(MK.at(MK.ball(r || 0.09, (r || 0.09) * 0.8, (r || 0.09) * 1.5, 6), x, y, z), col, { s: 1, g: 1 });
  const gun = (x, y, z, len, r) => [rod([x, y, z], [x, y, z + len], r || 0.055, C.dark, { s: 0.6 }), rod([x, y, z + len - 0.16], [x, y, z + len], (r || 0.055) * 1.5, C.dark, { s: 0.6 })];

  // the pilot: shoulders, a head and what they wear, facing +z, their eyes at (x, y, z)
  function pilot(x, y, z, k) {
    const L = [], a = { s: 0.15 }, P = (g, c, o) => L.push(tint(MK.at(g, x, y, z), c, o || a)), n = q(12, 7), hat = k.hat, jacket = k.jacket;
    P(MK.loft([{ y: -0.95, z: -0.12, w: 0.42, f: 0.26 }, { y: -0.52, z: -0.12, w: 0.46, f: 0.25 }, { y: -0.36, z: -0.12, w: 0.34, f: 0.19 }, { y: -0.27, z: -0.1, w: 0.15, f: 0.13 }], { seg: n, sub: 1 }), jacket);
    P(MK.at(MK.ball(0.215, 0.255, 0.225, n), 0, -0.02, -0.06), C.skin);
    if (k.kind === 'helmet') { // a hard helmet, dark visor and mask: the jet
      P(MK.at(MK.ball(0.275, 0.285, 0.3, n), 0, 0.05, -0.09), hat, { s: 0.9 });
      P(MK.at(MK.ball(0.235, 0.13, 0.2, n), 0, 0.03, 0.05), '#1c2633', { s: 1.4 });
      P(MK.at(MK.ball(0.1, 0.11, 0.11, 7), 0, -0.13, 0.12), '#3a4048');
    } else { // a leather cap with goggles, or a peaked cap and a headset
      P(MK.at(MK.ball(0.245, 0.27, 0.255, n), 0, 0.035, -0.09), hat, { s: 0.3 });
      if (k.kind === 'cap') { P(MK.at(MK.ball(0.2, 0.03, 0.17, 9), 0, 0.12, 0.1), C.navy, { s: 0.6 }); L.push(...both((s) => tint(MK.at(MK.ball(0.07, 0.1, 0.1, 7), x + s * 0.235, y - 0.01, z - 0.07), '#30353d', a))); }
      else L.push(...both((s) => tint(MK.at(MK.ball(0.09, 0.075, 0.06, 8), x + s * 0.09, y + 0.03, z + 0.135), '#26313d', { s: 1.4 })), ...both((s) => tint(MK.at(MK.ball(0.105, 0.09, 0.05, 8), x + s * 0.09, y + 0.03, z + 0.12), C.brass, { s: 0.7 })));
      P(MK.at(MK.ball(0.19, 0.085, 0.17, 9), 0, -0.25, -0.05), k.scarf, a);
      if (k.tails) for (const s of [0, 1]) L.push(tint(MK.tube([[x + 0.12, y - 0.24, z - 0.16], [x + 0.17 + s * 0.05, y - 0.14, z - 0.55], [x + 0.1 + s * 0.16, y - 0.2 + s * 0.06, z - 0.95], [x + 0.2 + s * 0.08, y - 0.12, z - 1.3 - s * 0.12]], [0.06, 0.075, 0.07, 0.03], 5), k.scarf, a));
    }
    return L;
  }
  // a canopy: a loft of glass with hoops at some of its rings and rails along its sides
  function canopy(rings, hoops, o) {
    o = o || {}; const L = [], arcs = (r, t0, t1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = lerp(t0, t1, i / n), e = 2 / (r.n || 2), c = Math.cos(a), s = Math.sin(a), pw = (v) => v < 0 ? -Math.pow(-v, e) : Math.pow(v, e); p.push([(r.w + 0.012) * pw(c), (r.y || 0) + (r.f + 0.012) * pw(s), r.z]); } return p; };
    for (const i of hoops) L.push(tint(MK.tube(arcs(rings[i], 0.02, PI - 0.02, q(9, 5)), o.r || 0.035, q(5, 3), { straight: true }), C.navy, { s: 0.7 }));
    for (const s of [1, -1]) L.push(tint(MK.tube(rings.filter((r) => r.w > 0.2).map((r) => [s * (r.w + 0.01), (r.y || 0) + 0.02, r.z]), 0.035, q(5, 3)), C.navy, { s: 0.7 }));
    if (o.top) L.push(tint(MK.tube(rings.slice(1, -1).map((r) => [0, (r.y || 0) + r.f + 0.01, r.z]), 0.025, q(5, 3)), C.navy, { s: 0.7 }));
    const g = MK.loft(rings.map((r) => Object.assign({ b: 0.06 }, r)), { axis: 'z', seg: q(20, 12), sub: q(3, 1), cap: 'round' });
    return [L, tint(g, C.glass, { s: 1.5, a: 0.2 })];
  }

  // ---------------- the four planes ----------------
  const frames = [];
  function add(f, body, trim, crew, glass, o) {
    const b = MK.join(body), t = MK.join(trim), c = MK.join(crew.concat(glass)); b.deleteAttribute('color'); t.deleteAttribute('uv'); c.deleteAttribute('uv');
    // `surf` holds distances behind a hinge in a body: they grow with the plane
    const s = b.attributes.surf.array; for (let i = 0; i < s.length; i++) s[i] *= S;
    for (const g of [b, t, c]) { g.scale(S, S, S); g.computeBoundingSphere(); }
    frames[f] = Object.assign({ body: b, trim: t, top: c }, o, { prop: o.prop * S, propR: o.propR * S, tip: o.tip * S, tail: o.tail * S });
  }

  (function puffin() { // a stubby open biplane with a round engine, wires and wheels
    const f = 0, B = [], K = [], R = [{ z: -4.7, y: 0.16, w: 0.1, f: 0.2, b: 0.14 }, { z: -3.7, y: 0.12, w: 0.32, f: 0.42, b: 0.38 }, { z: -2.2, y: 0.05, w: 0.62, f: 0.7, b: 0.68, n: 2.2 }, { z: -0.7, y: 0, w: 0.88, f: 0.9, b: 0.92, n: 2.3 }, { z: 1.0, y: 0, w: 1.0, f: 0.98, b: 1.02, n: 2.2 }, { z: 2.6, y: 0, w: 1.04, f: 1.02, b: 1.03 }];
    B.push(fuselage(f, R));
    // the cowling: a deep ring round the engine
    const cowl = MK.at(MK.turn([[1.0, 2.45], [1.12, 2.55], [1.2, 2.95], [1.2, 3.6], [1.13, 4.15], [1.0, 4.36], [0.9, 4.3], [0.86, 4.0], [0.86, 3.6]], q(24, 13), { crease: 50 }), 0, 0, 0, PI / 2); B.push(plain(cowl, f));
    const wL = [[0, -0.62, 2.35, 2.3], [1, -0.6, 2.35, 2.3], [6.5, -0.3, 2.15, 2.2]], wU = [[0, 1.72, 2.85, 2.3], [6.8, 1.9, 2.65, 2.2]], ail = { a: 3.6, b: 6.1, at: 0.74, roll: 1 };
    B.push(...pair(f, wL, { tip: 1.15, thick: 0.1, camber: 0.02, move: ail }), ...pair(f, wU, { tip: 1.2, thick: 0.1, camber: 0.02, move: ail }));
    B.push(...pair(f, [[0, 0.22, -3.1, 1.75], [2.6, 0.24, -3.45, 1.25]], { tip: 0.9, thick: 0.08, sym: true, box: 'tail', under: 'tail', move: { a: 0.3, b: 2.3, at: 0.54, pitch: 1 } }));
    B.push(fin(f, 0, 0.2, [[0, 0, -2.75, 1.95], [2.05, 0, -3.5, 1.3]], { tip: 0.85, thick: 0.08, move: { a: 0.02, b: 1.8, at: 0.54, yaw: 1 } }));
    K.push(...radial(3.75, 0.86, 7), spinner(4.42, 5.55, 0.42, 1.7), rod([0, 0, 3.8], [0, 0, 4.45], 0.16, C.steel, { s: 0.7 }));
    for (const s of [1, -1]) {
      // interplane struts, cabane struts, wires
      K.push(rod([s * 4.3, -0.36, 1.95], [s * 4.3, 1.84, 2.4], 0.07, C.navy, { s: 0.6 }), rod([s * 4.3, -0.36, 0.75], [s * 4.3, 1.84, 1.2], 0.07, C.navy, { s: 0.6 }), rod([s * 0.7, 0.72, 2.2], [s * 1.0, 1.76, 2.4], 0.06, C.navy, { s: 0.6 }), rod([s * 0.7, 0.72, 0.9], [s * 1.0, 1.76, 1.25], 0.06, C.navy, { s: 0.6 }));
      if (!low) for (const z of [[1.75, 2.2], [0.95, 1.4]]) K.push(rod([s * 1.0, -0.5, z[0]], [s * 4.25, 1.8, z[1]], 0.018, C.steel, { s: 0.8 }, 3), rod([s * 4.25, -0.36, z[0]], [s * 1.05, 1.74, z[1]], 0.018, C.steel, { s: 0.8 }, 3));
      // wheels on their V legs, and an exhaust pipe
      K.push(rod([s * 0.55, -0.82, 2.35], [s * 1.2, -1.85, 1.85], 0.07, C.navy, { s: 0.6 }), rod([s * 0.55, -0.86, 1.15], [s * 1.2, -1.85, 1.8], 0.06, C.navy, { s: 0.6 }), ...wheel(s * 1.3, -1.86, 1.82, 0.52, 0.26));
      K.push(tint(MK.tube([[s * 0.62, -0.78, 3.55], [s * 0.72, -1.12, 3.0], [s * 0.62, -1.2, 1.9], [s * 0.6, -1.18, 1.4]], 0.1, q(7, 4)), C.burnt, { s: 0.5 }));
      K.push(...gun(s * 0.3, 0.93, 0.55, 2.3), tint(MK.at(MK.cube(0.15, 0.16, 0.75, 0.03), s * 0.3, 0.93, 0.6), C.dark, { s: 0.5 }), light(s * 6.75, 1.9, 1.75, s > 0 ? C.red : C.green));
    }
    K.push(rod([-1.3, -1.86, 1.82], [1.3, -1.86, 1.82], 0.05, C.steel, { s: 0.6 }), rod([0, -0.2, -3.9], [0, -0.55, -4.35], 0.05, C.navy), light(0, 0.35, -4.95, C.white, 0.07));
    // the open cockpit: a padded rim, a headrest, a small screen and its pilot
    const rim = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, c = Math.cos(a), s = Math.sin(a); rim.push([c * 0.47, 0.86 + 0.05 * s - 0.17 * c * c, -1.12 + s * 0.68]); }
    const crew = [tint(MK.tube(rim, 0.07, 5, { sub: 1 }), C.leather, { s: 0.25 }), tint(MK.at(MK.ball(0.42, 0.05, 0.62, 10), 0, 0.84, -1.12), '#181411', { s: 0 }), ...pilot(0, 1.24, -1.16, { kind: 'goggles', hat: C.leather, jacket: '#5a3a24', scarf: '#f6efe0', tails: !low })];
    B.push(plain(MK.loft([{ z: -3.0, y: 0.6, w: 0.06, f: 0.06 }, { z: -2.3, y: 0.66, w: 0.24, f: 0.32 }, { z: -1.82, y: 0.68, w: 0.3, f: 0.42 }], { axis: 'z', seg: q(12, 7), sub: 2, cap: ['round', 'flat'] }), f));
    const sc = []; for (let i = 0; i <= 6; i++) { const a = lerp(0.12, PI - 0.12, i / 6); sc.push([Math.cos(a) * 0.4, 0.86 + Math.sin(a) * 0.42, -0.42 + Math.sin(a) * 0.1]); }
    crew.push(tint(MK.tube(sc, 0.022, 4, { sub: 1 }), C.navy, { s: 0.6 }));
    const gp = [], gi = []; sc.forEach((p, i) => { gp.push(p[0], p[1], p[2], p[0], 0.84, -0.42); if (i) gi.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1); });
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(new Float32Array(gp), 3)); gg.setAttribute('normal', v3(gp.length / 3, 0, 0.25, 0.97)); gg.setIndex(gi);
    add(f, B, K, crew, [tint(gg, C.glass, { s: 1.4, a: 0.26 })], { prop: 4.95, propR: 1.95, tip: 6.6, tail: -4.6, info: [6.8, 0, -3.9, 0.45, 1.45], nose: [4.4, 5.55] });
  })();

  (function swift() { // a sleek single-seat fighter: long nose, cranked wings, a framed hood
    const f = 1, B = [], K = [], R = [{ z: -5.75, y: 0.2, w: 0.08, f: 0.16, b: 0.12 }, { z: -4.7, y: 0.14, w: 0.26, f: 0.38, b: 0.32 }, { z: -2.8, y: 0.06, w: 0.5, f: 0.6, b: 0.56 }, { z: -0.9, y: 0, w: 0.76, f: 0.8, b: 0.84, n: 2.2 }, { z: 1.2, y: -0.02, w: 0.88, f: 0.82, b: 0.96, n: 2.3 }, { z: 3.0, y: 0, w: 0.86, f: 0.8, b: 0.9, n: 2.3 }, { z: 4.6, y: 0.02, w: 0.74, f: 0.7, b: 0.74, n: 2.1 }, { z: 5.55, y: 0.03, w: 0.6, f: 0.58, b: 0.6 }];
    B.push(fuselage(f, R));
    B.push(...pair(f, [[0, -0.42, 2.05, 3.1], [0.8, -0.5, 1.95, 3.0], [2.3, -0.72, 1.35, 2.6], [7.25, 0.2, -1.0, 1.35]], { tip: 0.95, thick: 0.12, thin: 0.75, camber: 0.02, move: { a: 4.0, b: 6.5, at: 0.74, roll: 1 } }));
    B.push(...pair(f, [[0, 0.3, -3.85, 1.75], [2.8, 0.42, -4.75, 0.95]], { tip: 0.6, thick: 0.09, sym: true, box: 'tail', under: 'tail', move: { a: 0.3, b: 2.4, at: 0.54, pitch: 1 } }));
    B.push(fin(f, 0, 0.3, [[0, 0, -2.6, 3.0], [0.55, 0, -3.65, 2.0], [2.2, 0, -4.75, 1.1]], { tip: 0.5, thick: 0.08, move: { a: 0.02, b: 1.8, at: 0.54, yaw: 1 } }));
    // the radiator under the belly and the chin intake
    B.push(plain(MK.loft([{ z: -2.2, y: -0.72, w: 0.24, f: 0.12, b: 0.1, n: 3 }, { z: -1.0, y: -0.86, w: 0.4, f: 0.2, b: 0.3, n: 3 }, { z: 0.6, y: -0.92, w: 0.44, f: 0.2, b: 0.33, n: 3.4 }, { z: 1.0, y: -0.9, w: 0.42, f: 0.2, b: 0.3, n: 3.4 }], { axis: 'z', seg: q(16, 8), sub: 2, cap: ['flat', 'none'] }), f), plain(MK.loft([{ z: 2.9, y: -0.66, w: 0.2, f: 0.1, b: 0.1, n: 3 }, { z: 4.0, y: -0.72, w: 0.32, f: 0.14, b: 0.2, n: 3 }, { z: 4.7, y: -0.7, w: 0.32, f: 0.14, b: 0.2, n: 3 }], { axis: 'z', seg: q(14, 8), sub: 2, cap: ['round', 'none'] }), f));
    K.push(tint(MK.at(MK.cube(0.8, 0.46, 0.04, 0), 0, -0.98, 0.9), '#0f1114', { s: 0 }), tint(MK.at(MK.cube(0.58, 0.28, 0.04, 0), 0, -0.73, 4.6), '#0f1114', { s: 0 }));
    K.push(spinner(5.5, 7.35, 0.6, 1.8), tint(MK.at(MK.turn([[0.6, 5.46], [0.625, 5.5], [0.625, 5.6], [0.59, 5.63]], q(18, 10)), 0, 0.02, 0, PI / 2), C.steel, { s: 0.8 }));
    for (const s of [1, -1]) {
      for (let i = 0; i < q(6, 3); i++) { const z = 2.75 + i * q(0.36, 0.7), w = lerp(0.88, 0.76, (z - 2.75) / 1.8); K.push(rod([s * (w - 0.1), 0.3, z + 0.12], [s * (w + 0.1), 0.27, z - 0.1], q([0.075, 0.09], 0.1), C.burnt, { s: 0.4 }, q(6, 4))); }
      K.push(...gun(s * 2.65, -0.66, 1.0, 1.15, 0.07), ...gun(s * 3.1, -0.58, 0.8, 1.0, 0.07));
      K.push(light(s * 7.2, 0.2, -1.55, s > 0 ? C.red : C.green));
    }
    K.push(rod([0, 1.3, -0.95], [0, 1.95, -1.12], [0.045, 0.02], C.navy, { s: 0.6 }), light(0, 0.3, -5.95, C.white, 0.07), ...wheel(0, -0.3, -4.75, 0.2, 0.13), rod([0, 0, -4.6], [0, -0.3, -4.75], 0.05, C.steel));
    if (!low) K.push(rod([0, 1.92, -1.1], [0, 2.4, -5.0], 0.014, C.steel, { s: 0.5 }, 3));
    // the turtle deck behind the hood
    B.push(plain(MK.loft([{ z: -3.6, y: 0.42, w: 0.1, f: 0.18 }, { z: -2.0, y: 0.5, w: 0.34, f: 0.52 }, { z: -0.75, y: 0.54, w: 0.5, f: 0.82 }], { axis: 'z', seg: q(16, 9), sub: 2, cap: ['round', 'flat'] }), f));
    const [fr, gl] = canopy([{ z: -0.72, y: 0.56, w: 0.5, f: 0.8 }, { z: 0.1, y: 0.58, w: 0.55, f: 0.88 }, { z: 0.95, y: 0.6, w: 0.55, f: 0.86 }, { z: 1.62, y: 0.62, w: 0.5, f: 0.66 }, { z: 2.35, y: 0.66, w: 0.34, f: 0.14 }], [0, 1, 2, 3], { top: true });
    add(f, B, K, [...fr, tint(MK.at(MK.ball(0.46, 0.05, 1.3, 10), 0, 0.79, 0.78), '#14171b', { s: 0 }), tint(MK.at(MK.box(0.5, 0.75, 0.14, 0.06), 0, 0.85, 0.42, -0.12), '#3a3f46', { s: 0.2 }), ...pilot(0, 1.12, 0.86, { kind: 'goggles', hat: '#4a3020', jacket: '#54604a', scarf: '#f2d9a0' })], [gl], { prop: 6.1, propR: 2.05, tip: 7.1, tail: -5.6, info: [7.25, 0, -4.5, 0.4, 0.3], nose: [5.45, 7.35] });
  })();

  (function heron() { // a flying boat: a boat's hull, long high wings, floats under their ends and a twin tail
    const f = 2, B = [], K = [], R = [{ z: -5.55, y: 0.5, w: 0.12, f: 0.16, b: 0.14 }, { z: -4.3, y: 0.42, w: 0.34, f: 0.36, b: 0.36 }, { z: -2.4, y: 0.26, w: 0.58, f: 0.54, b: 0.68, nb: 1.7 }, { z: -0.6, y: 0.1, w: 0.84, f: 0.74, b: 0.98, n: 2.4, nb: 1.35 }, { z: 0.7, y: 0.02, w: 0.96, f: 0.84, b: 1.26, n: 2.5, nb: 1.25 }, { z: 2.4, y: 0.0, w: 1.0, f: 0.84, b: 1.3, n: 2.5, nb: 1.25 }, { z: 4.0, y: 0.04, w: 0.94, f: 0.78, b: 1.08, n: 2.3, nb: 1.4 }, { z: 5.0, y: 0.1, w: 0.8, f: 0.7, b: 0.8, nb: 1.8 }];
    B.push(fuselage(f, R));
    B.push(...pair(f, [[0, 1.02, 1.72, 2.15], [2.6, 1.06, 1.72, 2.15], [8.5, 1.36, 1.25, 1.2]], { tip: 1.0, thick: 0.12, camber: 0.03, move: { a: 5.0, b: 7.9, at: 0.74, roll: 1 } }));
    B.push(...pair(f, [[0, 0.62, -3.95, 1.45], [3.1, 0.62, -4.0, 1.25]], { tip: 0.25, square: 0.7, thick: 0.09, sym: true, box: 'tail', under: 'tail', move: { a: 0.35, b: 2.7, at: 0.54, pitch: 1 } }));
    for (const s of [1, -1]) B.push(fin(f, s * 2.9, 0.62, [[0, 0, -3.7, 1.75], [1.45, 0, -4.1, 1.2]], { tip: 0.75, thick: 0.09, move: { a: 0.02, b: 1.2, at: 0.54, yaw: 1 } }), MK.at(fin(f, 0, 0, [[0, 0, -3.7, 1.75], [0.62, 0, -4.0, 1.2]], { tip: 0.5, thick: 0.09, move: { a: 0.02, b: 0.5, at: 0.54, yaw: 1 } }), s * 2.9, 0.62, 0, 0, 0, 0, 1, -1, 1));
    // the round engine in a short cowl
    B.push(plain(MK.at(MK.turn([[0.7, 4.85], [0.86, 4.95], [0.92, 5.2], [0.92, 5.6], [0.86, 5.95], [0.77, 6.08], [0.69, 6.02], [0.66, 5.7]], q(22, 12), { crease: 50 }), 0, 0.1, 0, PI / 2), f));
    K.push(...radial(5.62, 0.66, 7).map((g) => MK.at(g, 0, 0.1, 0)), MK.at(spinner(6.05, 7.0, 0.3, 1.7), 0, 0.1, 0), rod([0, 0.1, 5.7], [0, 0.1, 6.1], 0.12, C.steel, { s: 0.7 }));
    // the cabin roof and the pylon the wing sits on
    B.push(plain(MK.loft([{ z: -1.6, y: 0.7, w: 0.2, f: 0.2, b: 0.2 }, { z: -0.3, y: 0.76, w: 0.56, f: 0.4, b: 0.2, n: 2.6 }, { z: 0.9, y: 0.8, w: 0.68, f: 0.62, b: 0.2, n: 2.8 }, { z: 1.55, y: 0.8, w: 0.7, f: 0.74, b: 0.2, n: 2.8 }], { axis: 'z', seg: q(18, 10), sub: 2, cap: ['round', 'flat'] }), f));
    const strip = [[0.98, -0.2, 3.6], [1.04, -0.24, 2.2], [1.0, -0.24, 0.8], [0.86, -0.2, -0.6]]; // the spray rail along the hull
    for (const s of [1, -1]) {
      K.push(tint(MK.tube(strip.map((p) => [s * p[0], p[1], p[2]]), 0.045, q(5, 3)), C.navy, { s: 0.6 }));
      K.push(rod([s * 0.9, -0.12, 1.25], [s * 3.3, 1.0, 1.25], 0.075, C.navy, { s: 0.6 }), rod([s * 0.9, -0.12, 0.35], [s * 3.3, 1.0, 0.35], 0.065, C.navy, { s: 0.6 }));
      // a float: a little hull of its own on two legs
      B.push(plain(MK.at(MK.loft([{ z: -1.5, y: 0.12, w: 0.08, f: 0.08, b: 0.08 }, { z: -0.5, y: 0.04, w: 0.26, f: 0.22, b: 0.3, nb: 1.4 }, { z: 0.6, y: 0, w: 0.32, f: 0.26, b: 0.38, nb: 1.3 }, { z: 1.4, y: 0.08, w: 0.2, f: 0.18, b: 0.2, nb: 1.6 }], { axis: 'z', seg: q(14, 8), sub: 2 }), s * 5.7, -0.5, 0.75), f, 0.95));
      K.push(rod([s * 5.7, -0.34, 1.25], [s * 5.62, 1.16, 1.05], 0.055, C.navy, { s: 0.6 }), rod([s * 5.7, -0.34, 0.3], [s * 5.62, 1.16, 0.35], 0.055, C.navy, { s: 0.6 }), light(s * 8.42, 1.36, 0.8, s > 0 ? C.red : C.green));
      K.push(...gun(s * 1.7, 1.02, 1.6, 0.8, 0.065));
      if (!low) K.push(rod([s * 0.35, 1.9, 0.6], [s * 2.9, 2.1, -4.3], 0.014, C.steel, { s: 0.5 }, 3), rod([s * 0.35, 1.5, 0.6], [s * 0.35, 1.92, 0.6], 0.03, C.navy));
    }
    K.push(light(0, 0.55, -5.75, C.white, 0.07));
    const [fr, gl] = canopy([{ z: 1.56, y: 0.76, w: 0.7, f: 0.78, n: 2.8 }, { z: 2.2, y: 0.76, w: 0.7, f: 0.8, n: 2.8 }, { z: 2.75, y: 0.76, w: 0.66, f: 0.68, n: 2.7 }, { z: 3.5, y: 0.74, w: 0.48, f: 0.12, n: 2.4 }], [0, 1, 2], { top: false, r: 0.045 });
    add(f, B, K, [...fr, tint(MK.at(MK.ball(0.6, 0.05, 0.95, 10), 0, 0.84, 2.35), '#14171b', { s: 0 }), ...pilot(0.28, 1.2, 2.02, { kind: 'cap', hat: '#f2efe6', jacket: '#2f4f74', scarf: '#2f4f74' }), ...(low ? [] : pilot(-0.28, 1.17, 1.98, { kind: 'goggles', hat: '#8a5a34', jacket: '#7a5b3c', scarf: '#c8463c' }))], [gl], { prop: 6.55, propR: 1.95, tip: 8.4, tail: -5.3, info: [8.5, 2.9, -4.6, 0.5, 0.9], nose: [6.0, 7.0] });
  })();

  (function dart() { // a delta jet: foreplanes, side intakes, a bubble canopy and a glowing tailpipe
    const f = 3, B = [], K = [], R = [{ z: -5.7, y: 0.02, w: 0.62, f: 0.6, b: 0.58 }, { z: -4.2, y: 0.02, w: 0.8, f: 0.72, b: 0.66, n: 2.2 }, { z: -2.2, y: 0.02, w: 0.96, f: 0.78, b: 0.72, n: 2.4 }, { z: -0.2, y: 0.02, w: 0.98, f: 0.8, b: 0.76, n: 2.4 }, { z: 1.6, y: 0.02, w: 0.82, f: 0.78, b: 0.74, n: 2.2 }, { z: 3.0, y: 0, w: 0.68, f: 0.68, b: 0.64 }, { z: 4.4, y: -0.02, w: 0.55, f: 0.54, b: 0.52 }, { z: 5.5, y: -0.04, w: 0.44, f: 0.43, b: 0.42 }];
    B.push(fuselage(f, R, { cap: 'none' }));
    B.push(...pair(f, [[0, -0.2, 2.6, 6.5], [0.9, -0.2, 2.1, 6.0], [2.3, -0.18, -0.35, 3.65], [6.2, -0.06, -4.15, 0.85]], { tip: 0, thick: 0.045, thin: 1.3, move: { a: 1.5, b: 5.6, at: 0.74, roll: 0.8, pitch: 0.8 } }));
    B.push(...pair(f, [[0, 0.22, 4.1, 1.5], [0.5, 0.22, 3.95, 1.4], [2.2, 0.3, 2.95, 0.65]], { tip: 0.2, square: 0.6, thick: 0.05, sym: true, box: 'tail', under: 'tail', move: { a: 0.52, b: 2.2, at: 0.5, pitch: -0.9, all: true } }));
    B.push(fin(f, 0, 0.5, [[0, 0, -1.9, 3.7], [0.5, 0, -2.6, 2.9], [2.25, 0, -4.35, 1.35]], { tip: 0.18, square: 0.7, thick: 0.045, move: { a: 0.3, b: 1.95, at: 0.74, yaw: 1 } }));
    for (const s of [1, -1]) { // intakes: a lip standing off the side, dark inside
      B.push(plain(MK.loft([{ z: -2.6, x: s * 0.72, y: -0.04, w: 0.22, f: 0.4, n: 3 }, { z: -0.6, x: s * 0.86, y: -0.05, w: 0.36, f: 0.52, n: 3.2 }, { z: 1.5, x: s * 0.94, y: -0.04, w: 0.36, f: 0.52, n: 3.6 }, { z: 2.1, x: s * 0.94, y: -0.02, w: 0.33, f: 0.48, n: 3.6 }], { axis: 'z', seg: q(16, 8), sub: 2, cap: ['round', 'none'] }), f));
      K.push(tint(MK.at(MK.loft([{ z: 0, w: 0.3, f: 0.45, n: 3.6 }, { z: 0.03, w: 0.3, f: 0.45, n: 3.6 }], { axis: 'z', seg: q(14, 8), sub: 1, cap: 'flat' }), s * 0.94, -0.02, 1.95), '#0f1114', { s: 0 }));
      // rails at the wing tips, and little fences on the wings
      K.push(tint(MK.loft([{ z: -5.2, x: s * 6.24, y: -0.06, w: 0.05, f: 0.05 }, { z: -4.9, x: s * 6.24, y: -0.06, w: 0.12, f: 0.12 }, { z: -3.7, x: s * 6.24, y: -0.06, w: 0.12, f: 0.12 }, { z: -2.9, x: s * 6.24, y: -0.06, w: 0.02, f: 0.02 }], { axis: 'z', seg: q(10, 6), sub: 1 }), C.navy, { s: 0.8 }), light(s * 6.24, 0.06, -4.3, s > 0 ? C.red : C.green));
      if (!low) K.push(tint(MK.at(MK.cube(0.03, 0.17, 1.3, 0), s * 3.4, -0.03, -2.1), C.navy, { s: 0.5 }), tint(MK.at(MK.cube(0.07, 0.3, 0.7, 0.03), s * 2.9, -0.38, -2.4), C.navy), tint(MK.at(MK.loft([{ z: -1.3, w: 0.05 }, { z: -0.9, w: 0.17 }, { z: 0.9, w: 0.17 }, { z: 1.5, w: 0.03 }], { axis: 'z', seg: 10, sub: 1 }), s * 2.9, -0.62, -2.2), C.cream, { s: 0.6 }));
    }
    // the nose, its probe, the gun ports and the tailpipe
    const nz = [], nn = q(8, 5); for (let i = 0; i <= nn; i++) { const t = i / nn; nz.push([Math.max(0.012, 0.435 * Math.pow(1 - t, 0.72)), lerp(5.46, 8.5, t)]); }
    K.push(tint(MK.at(MK.turn(nz, q(18, 10)), 0, -0.04, 0, PI / 2), C.navy, { s: 0.9 }), rod([0, -0.04, 8.4], [0, -0.04, 9.25], [0.03, 0.012], C.steel, { s: 0.8 }));
    K.push(tint(MK.at(MK.turn([[0.44, -5.8], [0.47, -6.1], [0.5, -6.55], [0.56, -6.55], [0.67, -6.0], [0.66, -5.7], [0.6, -5.66]], q(20, 10), { crease: 40 }), 0, 0.02, 0, PI / 2), C.dark, { s: 0.6 }), tint(MK.at(MK.turn([[0.001, -5.9], [0.2, -5.91], [0.46, -5.95]], q(14, 8)), 0, 0.02, 0, PI / 2), (x, y) => { const k = Math.hypot(x, y - 0.02); return k < 0.1 ? '#ffd98a' : '#f0561c'; }, { s: 0, g: 0.9 }));
    if (!low) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a); K.push(rod([c * 0.675, 0.02 + s * 0.675, -5.98], [c * 0.57, 0.02 + s * 0.57, -6.54], 0.03, C.steel, { s: 0.7 }, 4)); }
    for (const s of [1, -1]) K.push(rod([s * 0.5, -0.32, 3.7], [s * 0.42, -0.34, 5.0], 0.07, C.dark, { s: 0.5 }));
    K.push(light(0, 2.72, -5.3, C.white, 0.06));
    B.push(plain(MK.loft([{ z: -2.8, y: 0.62, w: 0.12, f: 0.12 }, { z: -1.2, y: 0.62, w: 0.36, f: 0.42 }, { z: -0.1, y: 0.62, w: 0.46, f: 0.68 }], { axis: 'z', seg: q(16, 9), sub: 2, cap: ['round', 'flat'] }), f));
    const [fr, gl] = canopy([{ z: -0.1, y: 0.62, w: 0.46, f: 0.7 }, { z: 0.6, y: 0.62, w: 0.52, f: 0.88 }, { z: 1.45, y: 0.6, w: 0.53, f: 0.92 }, { z: 2.35, y: 0.58, w: 0.46, f: 0.64 }, { z: 3.4, y: 0.56, w: 0.22, f: 0.12 }], [0, 3]);
    add(f, B, K, [...fr, tint(MK.at(MK.ball(0.44, 0.05, 1.3, 10), 0, 0.78, 1.25), '#14171b', { s: 0 }), tint(MK.at(MK.box(0.44, 0.95, 0.16, 0.06), 0, 0.88, 0.72, -0.2), '#3a3f46', { s: 0.2 }), ...pilot(0, 1.13, 1.26, { kind: 'helmet', hat: C.cream, jacket: '#4d5a3f' })], [gl], { prop: 0, propR: 0, tip: 6.1, tail: -6.4, info: [6.25, 0, -4.2, 0.7, -1.1], nose: [5.45, 8.6] });
  })();

  // ---------------- the livery picture: lines, hinges, rivets and cream markings ----------------
  const livery = (function () {
    const k = q(1, 0.5), cv = document.createElement('canvas'); cv.width = cv.height = 1024 * k; const x = cv.getContext('2d'); x.scale(k, k);
    x.fillStyle = 'rgb(255,0,200)'; x.fillRect(0, 0, 1024, 1024);
    const mark = 'rgb(255,255,200)', belly = (a) => 'rgba(255,' + Math.round(255 * a) + ',190,1)';
    for (let f = 0; f < 4; f++) {
      x.save(); x.translate((f % 2) * 512, (f >> 1) * 512); x.beginPath(); x.rect(0, 0, 512, 512); x.clip();
      const F = BOX.fus, W = BOX.top, U = BOX.bot, H = BOX.tail, N = BOX.fin, fh = F[3] - F[1];
      // cream: the belly, a thin line down each side, bands near the wing tips, a tail band
      x.fillStyle = belly(0.42); x.fillRect(F[0], F[1] + fh * 0.72, 512, fh * 0.28 + 4); x.fillStyle = belly(0.3); x.fillRect(U[0], U[1] - 4, 512, U[3] - U[1] + 8);
      x.fillStyle = mark;
      if (f === 0) { x.fillRect(70, 0, 26, fh * 0.72); x.fillRect(106, 0, 8, fh * 0.72); x.fillRect(430, W[1], 22, 112); x.fillRect(430, U[1] - 4, 22, 88); }
      if (f === 1) { x.beginPath(); x.moveTo(60, fh * 0.44); x.lineTo(470, fh * 0.38); x.lineTo(512, fh * 0.42); x.lineTo(512, fh * 0.52); x.lineTo(470, fh * 0.47); x.lineTo(60, fh * 0.47); x.fill(); x.fillRect(452, W[1], 14, 112); x.fillRect(474, W[1], 6, 112); }
      if (f === 2) { x.fillRect(0, fh * 0.56, 512, 10); x.fillRect(0, fh * 0.66, 512, 4); x.fillRect(404, W[1], 40, 112); }
      if (f === 3) { x.beginPath(); x.moveTo(40, fh * 0.5); x.lineTo(500, fh * 0.34); x.lineTo(500, fh * 0.4); x.lineTo(40, fh * 0.6); x.fill(); x.beginPath(); for (const o of [0, 34]) { x.moveTo(330 + o, W[1]); x.lineTo(346 + o, W[1]); x.lineTo(420 + o, W[3]); x.lineTo(404 + o, W[3]); } x.fill(); }
      // two chevrons on the wing, pointing forward, and stripes on the fin
      x.lineWidth = 9; x.strokeStyle = mark; x.lineJoin = 'miter';
      if (f !== 3) for (const o of [0, 21]) { x.beginPath(); x.moveTo(268, W[1] + 62 + o); x.lineTo(306, W[1] + 28 + o); x.lineTo(344, W[1] + 62 + o); x.stroke(); }
      x.fillStyle = mark; x.fillRect(N[0] + 150, N[1], 16, 128); x.fillRect(N[0] + 174, N[1], 6, 128);
      // soft shading: under the tail, where the wings meet the body, along the edges
      x.globalCompositeOperation = 'multiply'; const ao = (gx, x0, y0, w, h) => { x.fillStyle = gx; x.fillRect(x0, y0, w, h); };
      const gm = x.createLinearGradient(0, 0, 96, 0); gm.addColorStop(0, 'rgb(185,255,215)'); gm.addColorStop(1, 'rgb(255,255,255)'); if (f) { ao(gm, 0, W[1] - 4, 96, 120); ao(gm, 0, U[1] - 4, 96, 88); }
      const gh = x.createLinearGradient(0, F[1], 0, F[3]); gh.addColorStop(0, '#fff'); gh.addColorStop(0.62, '#fff'); gh.addColorStop(1, 'rgb(205,255,255)'); ao(gh, 0, F[1], 512, fh);
      // lines: dark, and a hair of light beside each so it reads as an edge
      const line = (a, b, c, d, w, s) => { x.strokeStyle = 'rgba(' + (s || 118) + ',255,120,1)'; x.lineWidth = w || 1.6; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
      const pane = (a, b, c, d) => { line(a, b, c, b); line(c, b, c, d); line(c, d, a, d); line(a, d, a, b); };
      const riv = (a, b, c, d, s) => { const n = Math.hypot(c - a, d - b) / (s || 6); x.fillStyle = 'rgba(160,255,190,1)'; for (let i = 0; i <= n; i++) x.fillRect(lerp(a, c, i / n) - 0.7, lerp(b, d, i / n) - 0.7, 1.5, 1.5); };
      if (f === 0) { // cloth over ribs: soft bands of light and dark across the wings, stitched tapes
        for (let i = 1; i < 19; i++) { const u = i * 27; for (const [t, b] of [[W[1], W[3]], [U[1], U[3]]]) { x.fillStyle = 'rgb(226,255,255)'; x.fillRect(u - 7, t, 14, b - t); line(u, t, u, b, 1.4, 190); } }
        for (let i = 1; i < 9; i++) { line(H[0] + i * 28, H[1], H[0] + i * 28, H[3], 1.2, 195); line(N[0] + i * 28, N[1], N[0] + i * 28, N[3], 1.2, 195); }
        for (let i = 0; i < 4; i++) { x.fillStyle = 'rgb(232,255,255)'; x.fillRect(20, fh * (0.3 + i * 0.13), 250, 5); }
        for (const u of [300, 372, 452]) { line(u, 0, u, fh); riv(u + 5, 0, u + 5, fh); } pane(318, fh * 0.34, 360, fh * 0.56); pane(386, fh * 0.3, 440, fh * 0.6);
      } else { // metal skin: panels and rows of rivets
        for (const u of f === 3 ? [60, 130, 214, 300, 372, 440] : [54, 116, 180, 246, 318, 392, 452]) { line(u, 0, u, fh); if (!low) riv(u + 5, 0, u + 5, fh); }
        for (const v of [0.24, 0.52, 0.78]) line(0, fh * v, 512, fh * v, 1.2, 150);
        pane(262, fh * 0.3, 304, fh * 0.48); pane(334, fh * 0.56, 380, fh * 0.74); pane(130, fh * 0.56, 168, fh * 0.72);
        for (const [t, b] of [[W[1], W[3]], [U[1], U[3]]]) { for (const u of [84, 158, 232, 330, 402, 470]) { line(u, t, u, b); if (!low) riv(u + 5, t, u + 5, b); } line(60, lerp(t, b, 0.3), 500, lerp(t, b, 0.3), 1.2, 150); if (!low) riv(60, lerp(t, b, 0.34), 500, lerp(t, b, 0.34)); pane(180, lerp(t, b, 0.38), 216, lerp(t, b, 0.62)); }
        for (const u of [70, 140, 200]) { line(H[0] + u, H[1], H[0] + u, H[3]); line(N[0] + u, N[1], N[0] + u, N[3]); }
        if (f === 1) { x.fillStyle = 'rgb(150,255,60)'; x.fillRect(70, W[1] + 22, 20, 74); } // the walkway beside the cockpit
      }
      // hinge lines: ailerons and flaps on the wings, elevators, the rudder
      const hinge = f === 0 ? [3.6 / 6.8, 6.1 / 6.8] : f === 1 ? [4 / 7.25, 6.5 / 7.25] : f === 2 ? [5 / 8.5, 7.9 / 8.5] : [1.5 / 6.2, 5.6 / 6.2];
      for (const [t, b] of [[W[1], W[3]], [U[1], U[3]]]) { const y = lerp(t, b, 0.735); line(hinge[0] * 512, y, hinge[1] * 512, y, 3.4, 70); line(hinge[0] * 512, y, hinge[0] * 512, b, 2.6, 80); line(hinge[1] * 512, y, hinge[1] * 512, b, 2.6, 80); if (f && f < 3) line(60, y, hinge[0] * 512 - 6, y, 2, 110); }
      if (f < 3) { line(H[0] + 20, lerp(H[1], H[3], 0.535), H[2], lerp(H[1], H[3], 0.535), 3, 70); line(N[0], lerp(N[1], N[3], 0.535), N[2], lerp(N[1], N[3], 0.535), 3, 70); } else line(N[0] + 34, lerp(N[1], N[3], 0.735), N[0] + 220, lerp(N[1], N[3], 0.735), 3, 70);
      // wear: faint streaks behind the engine and along the chord
      const r = MK.rand(51 + f); for (let i = 0; i < q(260, 90); i++) { const a = r(), s = 215 + r() * 40 | 0; x.fillStyle = 'rgb(' + s + ',255,255)'; if (a < 0.4) x.fillRect(r() * 512, r() * fh, 12 + r() * 50, 1 + r() * 2); else x.fillRect(r() * 512, (a < 0.75 ? W[1] : U[1]) + r() * 70, 1 + r() * 2, 10 + r() * 34); }
      x.globalCompositeOperation = 'source-over'; x.restore();
    }
    const t = new T.CanvasTexture(cv); t.anisotropy = q(8, 2); return t;
  })();

  // ---------------- materials ----------------
  // what shiny things reflect: the sky above, the haze at the horizon and the ground, as setSky leaves them
  const sky = { top: { value: new T.Color(0x2f7fd6) }, hor: { value: new T.Color(0xc4e6ff) }, gnd: { value: new T.Color(0x7a8a6a) }, still: { value: new T.Vector4() } };
  const ENV = '\nuniform vec3 skTop,skHor,skGnd;\nvec3 skEnv(vec3 v,vec3 n){vec3 r=inverseTransformDirection(reflect(-v,n),viewMatrix);vec3 c=mix(skGnd*.75,skHor,smoothstep(-.32,.06,r.y));return mix(c,skTop,smoothstep(.05,.75,r.y));}\n';
  const wire = (sh) => { sh.uniforms.skTop = sky.top; sh.uniforms.skHor = sky.hor; sh.uniforms.skGnd = sky.gnd; };
  // The body: its colour (per plane), the livery's shade and cream marks over it, and the moving parts. hangar.js finds the
  // line marked skin and replaces the plane's colour there with a paint, so a paint gets the same panel lines and shine.
  const still = new T.Vector4();
  function bodyMat(o) {
    const m = new T.MeshPhongMaterial(Object.assign({ color: 0xffffff, map: livery, shininess: 46, specular: 0x5a5a5a }, o));
    m.onBeforeCompile = (sh) => {
      wire(sh); sh.uniforms.uCtl = m.userData.ctl || { value: still }; const tub = m.userData.tub;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf;\n#ifdef USE_INSTANCING\nattribute vec4 aCtl;\n#define SKCTL aCtl\n#else\nuniform vec4 uCtl;\n#define SKCTL uCtl\n#endif')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat skV=surf.x*SKCTL.x+surf.y*SKCTL.y,skH=surf.z*SKCTL.z;objectNormal.z+=objectNormal.y*(sign(surf.x)*SKCTL.x+sign(surf.y)*SKCTL.y)+objectNormal.x*sign(surf.z)*SKCTL.z;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=skV;transformed.x+=skH;transformed.z+=(abs(skV)+abs(skH))*.18;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + ENV)
        .replace('#include <map_fragment>', 'vec4 lv=texture2D(map,vUv);')
        .replace('#include <color_fragment>', 'vec3 pc=diffuseColor.rgb;float mk=lv.g;\n#if defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\npc*=vColor;\n#endif\n/*skin*/\ndiffuseColor.rgb=mix(pc,vec3(.97,.93,.84),mk)*(lv.r*.92+.08);')
        .replace('#include <specularmap_fragment>', 'float specularStrength=lv.b*lv.r;')
        .replace('#include <envmap_fragment>', '{vec3 vv=normalize(vViewPosition);float fr=pow(1.-clamp(dot(normal,vv),0.,1.),4.);outgoingLight=mix(outgoingLight,skEnv(vv,normal),(.05+.5*fr)*lv.b);}');
      if (tub) { // the cockpit view: nothing of the body inside the tub the pilot sits in (tub: { value: the eye }, metres)
        sh.uniforms.uTub = tub; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uTub;varying vec3 vTub;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvTub=transformed-uTub;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTub;').replace('vec4 lv=texture2D(map,vUv);', 'if(abs(vTub.x)<.4&&vTub.y<-.16&&vTub.z<.645&&vTub.z>-1.)discard;vec4 lv=texture2D(map,vUv);');
      }
    };
    m.customProgramCacheKey = () => m.userData.tub ? 'sd-body-tub' : 'sd-body'; return m;
  }
  function trimMat(o) {
    const m = new T.MeshPhongMaterial(Object.assign({ color: 0xffffff, vertexColors: true, shininess: 70, specular: 0x808080 }, o)), glass = !!(o && o.transparent);
    m.onBeforeCompile = (sh) => {
      wire(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf;varying vec3 vSf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSf=surf;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSf;' + ENV)
        .replace('#include <specularmap_fragment>', 'float specularStrength=vSf.x;')
        .replace('#include <envmap_fragment>', '{vec3 vv=normalize(vViewPosition);float fr=pow(1.-clamp(dot(normal,vv),0.,1.),3.);float k=(.1+.6*fr)*vSf.x;outgoingLight=mix(outgoingLight,skEnv(vv,normal),min(k,.92));outgoingLight+=diffuseColor.rgb*vSf.y;' + (glass ? 'diffuseColor.a=mix(vSf.z,1.,min(1.,fr*.75*step(vSf.z,.9)+dot(reflectedLight.directSpecular,vec3(.4))));' : '') + '}');
    };
    m.customProgramCacheKey = () => glass ? 'sd-top' : 'sd-trim'; return m;
  }
  const topMat = () => trimMat({ transparent: true });

  // ---------------- missiles, rings and wreckage ----------------
  // built at the old size (about 8 long, drawn at 1.6): a white dart with a dark seeker, a red band and two sets of fins
  const missile = (function () {
    const L = [], seg = q(12, 6), fn = (z, h, c, sw) => { const g = MK.slab([[0.36, z], [0.36, z - c], [h, z - c - sw * 0.2], [h, z - c * 0.55 - sw * 0.1]], 0.07, 0); return g; };
    L.push(tint(MK.at(MK.turn([[0.3, -3.1], [0.42, -2.9], [0.42, 2.9], [0.4, 3.2]], seg), 0, 0, 0, PI / 2), C.white, { s: 0.6 }));
    L.push(tint(MK.at(MK.turn([[0.4, 3.2], [0.36, 3.7], [0.24, 4.2], [0.001, 4.5]], seg), 0, 0, 0, PI / 2), C.navy, { s: 1.2 }));
    L.push(tint(MK.at(MK.turn([[0.435, 1.9], [0.435, 2.4]], seg), 0, 0, 0, PI / 2), '#ff5a4a', { s: 0.6 }), tint(MK.at(MK.turn([[0.435, -1.4], [0.435, -1.1]], seg), 0, 0, 0, PI / 2), C.brass, { s: 0.6 }));
    L.push(tint(MK.at(MK.turn([[0.001, -3.05], [0.3, -3.12]], seg), 0, 0, 0, PI / 2), C.glow, { s: 0, g: 1.4 }));
    for (let i = 0; i < 4; i++) for (const [z, h, c, sw] of [[-1.7, 1.35, 1.3, 1.6], [2.0, 0.95, 0.8, 1]]) L.push(tint(MK.at(MK.at(fn(z, h, c, sw), 0, 0, 0, PI / 2), 0, 0, 0, 0, 0, i * PI / 2 + PI / 4), z < 0 ? '#ff5a4a' : C.steel, { s: 0.5 }));
    const g = MK.join(L); g.deleteAttribute('uv'); return g;
  })();
  // A ring is unlit so its colour (repairs, missiles, flares) reads from any side; its own light and shade are baked in.
  const lit = (g, fn) => { const N = g.attributes.normal.array, P = g.attributes.position.array, n = P.length / 3, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = i * 3, q3 = fn(P[k], P[k + 1], P[k + 2], N[k], N[k + 1], N[k + 2]); c[k] = q3[0]; c[k + 1] = q3[1]; c[k + 2] = q3[2]; } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.deleteAttribute('surf'); return g; };
  const ring = (function () {
    const a = new T.TorusGeometry(17, 1.25, q(10, 6), q(48, 26)), b = [], n = 8; a.deleteAttribute('uv');
    const inner = new T.TorusGeometry(15.3, 0.32, 5, q(48, 26)); inner.deleteAttribute('uv');
    for (let i = 0; i < n; i++) { const t = i / n * TAU + PI / 8; b.push(MK.at(MK.cube(3.6, 4.4, 3.6, 0.7), Math.cos(t) * 17, Math.sin(t) * 17, 0, 0, 0, t)); }
    const sh = (k) => (x, y, z, nx, ny) => { const v = k * (0.74 + 0.3 * ny + 0.1 * nx); return [v, v, v]; };
    const g = MK.join([lit(a, sh(0.98)), ...b.map((g2) => lit(g2, sh(1.12))), lit(inner, () => [1.5, 1.5, 1.5])]); g.deleteAttribute('surf'); return g;
  })();
  const icons = (function () {
    const sh = (x, y, z, nx, ny, nz) => { const v = 0.72 + 0.3 * ny + 0.12 * Math.abs(nz); return [v, v, v]; }, w = [1.4, 1.4, 1.4];
    // repairs: a spanner; missiles: a missile; flares: a burning star
    const jaw = (s) => { const o = [], a0 = 0.62; for (let i = 0; i <= 10; i++) { const a = lerp(a0, TAU - a0, i / 10); o.push([Math.cos(a) * 2.5, Math.sin(a) * 2.5]); } o.push([0.3, -0.95], [-0.45, -0.95], [-0.45, 0.95], [0.3, 0.95]); return MK.at(MK.slab(o, 1.3, 0.2), 0, s * 4.1, 0, 0, 0, s * PI / 2); };
    const sp = [jaw(1), jaw(-1), MK.at(MK.cube(1.7, 5.4, 1.1, 0.25), 0, 0, 0)].map((g) => MK.at(g, 0, 0, 0, 0, 0, -0.6)), A = MK.join(sp.map((g) => lit(g, sh)));
    const B = MK.at(missile.clone(), 0, 0, 0, 0, 0, 0, 1.55); B.applyMatrix4(new T.Matrix4().makeRotationX(-PI / 2)); B.applyMatrix4(new T.Matrix4().makeRotationZ(-0.6)); lit(B, (x, y, z, nx, ny, nz) => sh(x, y, z, nx, ny, nz));
    const st = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 1.9 : i % 4 ? 3.5 : 5.4; st.push([Math.sin(a) * r, Math.cos(a) * r]); }
    const D = MK.join([lit(MK.slab(st, 1.4, 0.35), sh), lit(MK.ball(1.5, 1.5, 1.5, 9), () => w)]);
    for (const g of [A, B, D]) g.deleteAttribute('surf'); return [A, B, D];
  })();
  // a torn piece of skin with a rib along it
  const plate = (function () { const g = MK.join([MK.slab([[-0.9, -0.5], [-0.2, -0.62], [0.75, -0.4], [0.95, 0.1], [0.4, 0.55], [-0.5, 0.42]], 0.12, 0.03), MK.at(MK.cube(1.5, 0.1, 0.22, 0), 0, -0.05, 0.1)]); g.applyMatrix4(new T.Matrix4().makeRotationX(PI / 2)); g.deleteAttribute('surf'); return g; })();

  // The propeller's blur, the same for every plane: three soft blades and a pale ring where their painted tips pass.
  const propTex = (function () {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128);
    const g = x.createRadialGradient(0, 0, 8, 0, 0, 127); g.addColorStop(0, 'rgba(200,208,218,.75)'); g.addColorStop(0.16, 'rgba(180,190,202,.34)'); g.addColorStop(0.84, 'rgba(196,206,218,.22)'); g.addColorStop(0.875, 'rgba(255,236,160,.62)'); g.addColorStop(0.955, 'rgba(255,236,160,.55)'); g.addColorStop(0.985, 'rgba(255,240,190,0)'); g.addColorStop(1, 'rgba(255,240,190,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 127, 0, 7); x.fill();
    for (let b = 0; b < 3; b++) for (let i = 0; i < 26; i++) { const a = b * TAU / 3 + i * 0.026, k = Math.sin((i + 0.5) / 26 * PI); x.strokeStyle = 'rgba(236,242,250,' + (0.17 * k).toFixed(3) + ')'; x.lineWidth = 7; x.beginPath(); x.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); x.lineTo(Math.cos(a) * 112, Math.sin(a) * 112); x.stroke(); }
    const t = new T.CanvasTexture(c); return t;
  })();

  MK.linear = linear0;
  return { frames, livery, sky, still, bodyMat, trimMat, topMat, missile, ring, icons, plate, propTex, palette: C };
};
