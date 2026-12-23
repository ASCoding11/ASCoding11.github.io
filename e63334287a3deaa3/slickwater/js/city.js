/* Slickwater: the city as data. No meshes here: stream.js draws what this file describes, and every other system
   (collision, traffic, people, police, the minimap) reads the same data, so a visual change never moves a wall.

   Layout. The world is a square of (n + 1) x (n + 1) chunks, each T.chunk (96 m) a side, from (0, 0) to (W, W).
   Chunk (i, j) starts at (i * 96, j * 96) and holds, in its own coordinates:
     the crossroads           x 0..16, z 0..16      (road node i + j * (n + 1), centre at 8, 8)
     a north-south road       x 0..16, z 16..96
     an east-west road        x 16..96, z 0..16
     the lot                  x 16..96, z 16..96    (only when i < n and j < n; the last row and column are road only)
   A road is 16 m: a 3 m sidewalk, a 10 m carriageway with one lane each way, a 3 m sidewalk. Traffic drives on the
   right: the lane centre is 2.5 m to the right of the road's centre line. The ground is flat at y = 0. */
(function () {
  'use strict';
  const SW = window.SW, T = SW.TUNING.world, CH = T.chunk, RD = T.road, N = T.n, NN = N + 1, W = N * CH + RD;
  const C = SW.city = { W: W, N: N, CH: CH, chunks: [], nodes: [], edges: [], places: {} };

  /* Districts. pedMix and carMix are weights by type id (peds.js and vehicle.js own the type lists; unknown ids are
     skipped). h is the building height range in m, fill is how much of a lot is built on. */
  SW.DISTRICTS = {
    docks:    { name: 'The Docks',     h: [7, 13],  fill: 0.7,  walls: ['steel', 'brick', 'wallC'],          kinds: ['warehouse', 'warehouse', 'yard'], cars: 0.6, peds: 0.4, carMix: { van: 3, pickup: 3, sedan: 2, hatch: 1 }, pedMix: { docker: 4, local: 2 } },
    downtown: { name: 'Midtown',       h: [18, 58], fill: 0.9,  walls: ['wallC', 'wallE', 'wallF', 'steel'], kinds: ['tower', 'tower', 'shop', 'plaza'], cars: 1.0, peds: 1.0, carMix: { sedan: 4, coupe: 2, hatch: 2, van: 1 }, pedMix: { suit: 4, local: 2, tourist: 1 } },
    oldtown:  { name: 'Old Quarter',   h: [8, 16],  fill: 0.85, walls: ['wallA', 'wallB', 'wallD', 'brick'], kinds: ['shop', 'shop', 'house', 'parking'], cars: 0.8, peds: 0.9, carMix: { hatch: 4, sedan: 2, coupe: 1, pickup: 1 }, pedMix: { local: 4, tourist: 3, suit: 1 } },
    heights:  { name: 'Gull Heights',  h: [6, 10],  fill: 0.6,  walls: ['wallA', 'wallF', 'wallD', 'wallB'], kinds: ['house', 'house', 'house', 'parking'], cars: 0.5, peds: 0.5, carMix: { sedan: 3, hatch: 3, coupe: 2 }, pedMix: { local: 5, jogger: 2 } },
    park:     { name: 'Tern Park',     h: [0, 0],   fill: 0,    walls: [],                                    kinds: [], cars: 0.5, peds: 0.8, carMix: { sedan: 2, hatch: 2 }, pedMix: { jogger: 4, tourist: 2, local: 2 } }
  };
  const PARKS = { '4,6': 1, '5,6': 1, '7,2': 1, '1,7': 1 };
  C.district = (i, j) => {
    i = SW.clamp(i, 0, N - 1); j = SW.clamp(j, 0, N - 1);
    if (PARKS[i + ',' + j]) return 'park';
    if (j <= 1) return 'docks';                               // the south edge, by the water
    if (i >= 3 && i <= 6 && j >= 2 && j <= 5) return 'downtown';
    if (i <= 2) return 'oldtown';
    return 'heights';
  };

  // ---- chunks: lots, buildings, props, colliders
  function makeChunk(i, j) {
    const ox = i * CH, oz = j * CH, hasLot = i < N && j < N, id = hasLot ? C.district(i, j) : C.district(Math.min(i, N - 1), Math.min(j, N - 1));
    const D = SW.DISTRICTS[id], r = SW.rng(9173 + i * 131 + j * 7919);
    const ch = { i: i, j: j, x: ox, z: oz, district: id, hasLot: hasLot, buildings: [], props: [], parking: [], boxes: [], circles: [], plots: [] };
    // street furniture is solid: a post is a small circle, a bench a row of three. Posts stand far enough
    // back from the kerb (mid-block 7.2 m from the road's middle) that a car running wide out of a corner clears them
    const lamp = (x, z) => { ch.props.push({ type: 'lamp', x: x, z: z, yaw: 0 }); ch.circles.push({ x: x, z: z, r: 0.15, post: true }); };
    const bench = (x, z, yaw) => { ch.props.push({ type: 'bench', x: x, z: z, yaw: yaw }); for (let k = -1; k <= 1; k++) ch.circles.push({ x: x + Math.cos(yaw) * k * 0.62, z: z - Math.sin(yaw) * k * 0.62, r: 0.28 }); };
    lamp(ox + 14, oz + 14);
    if (j < N) { lamp(ox + 0.8, oz + 56); lamp(ox + 15.2, oz + 56); }
    if (i < N) { lamp(ox + 56, oz + 0.8); lamp(ox + 56, oz + 15.2); }
    /* Traffic lights: at a four-way crossroads each arriving lane has a pole on the far right corner with an arm over
       the lane. (dx, dz) is the way that lane's cars drive; the state is C.light. */
    if (i > 0 && j > 0 && i < N && j < N) for (let k = 0; k < 4; k++) {
      const dx = [1, 0, -1, 0][k], dz = [0, 1, 0, -1][k], x = ox + RD / 2 + dx * 7.3 - dz * 5.6, z = oz + RD / 2 + dz * 7.3 + dx * 5.6;
      ch.props.push({ type: 'signal', x: x, z: z, dx: dx, dz: dz }); ch.circles.push({ x: x, z: z, r: 0.15, post: true });
    }
    if (!hasLot) return ch;
    const lx = ox + RD, lz = oz + RD, L = CH - RD;            // the lot: 80 x 80 m
    if (id === 'park') {
      const pts = [];
      for (let k = 0; k < 60 && pts.length < 16; k++) {
        const x = lx + 5 + r() * (L - 10), z = lz + 5 + r() * (L - 10);
        if (pts.every((p) => SW.dist2(p.x, p.z, x, z) > 81) && Math.abs(x - (lx + L / 2)) > 4 && Math.abs(z - (lz + L / 2)) > 4) pts.push({ x: x, z: z });
      }
      pts.forEach((p) => { ch.props.push({ type: 'tree', x: p.x, z: p.z, yaw: r() * 6.28, s: 0.8 + r() * 0.6 }); ch.circles.push({ x: p.x, z: p.z, r: 0.45 }); });
      for (let k = 0; k < 4; k++) bench(lx + L / 2 + (k < 2 ? -3 : 3), lz + 14 + (k % 2) * 52, k < 2 ? Math.PI / 2 : -Math.PI / 2);
      return ch;
    }
    // split the lot into parcels with 4 m alleys between them
    const nx = id === 'docks' ? 2 : (r() < 0.5 ? 2 : 3), nz = id === 'docks' ? (r() < 0.5 ? 1 : 2) : (r() < 0.5 ? 2 : 3), AL = 4;
    const pw = (L - AL * (nx - 1)) / nx, pd = (L - AL * (nz - 1)) / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const px = lx + a * (pw + AL), pz = lz + b * (pd + AL);
      let kind = D.kinds[(r() * D.kinds.length) | 0];
      if (r() > D.fill) kind = 'plaza';
      if (kind === 'parking' || kind === 'yard') {
        const rows = Math.max(1, Math.floor((pd - 6) / 12)), cols = Math.max(1, Math.floor((pw - 4) / 3.2));
        for (let q = 0; q < rows; q++) for (let c = 0; c < cols; c++)
          ch.parking.push({ x: px + 3.6 + c * 3.2, z: pz + 5.5 + q * 12, yaw: (q % 2) ? Math.PI : 0, kind: kind });
        if (kind === 'yard') for (let k = 0; k < 2; k++) {       // a stack of containers at the back of a dock yard
          const cx = px + 4 + r() * (pw - 16), cz = pz + pd - 4 - k * 3.2, h = 2.6 * (1 + ((r() * 2) | 0));
          const bx = { x0: cx, z0: cz - 1.25, x1: cx + 6.1, z1: cz + 1.25, h: h, kind: 'container', wall: ['carA', 'carB', 'carE', 'carF'][(r() * 4) | 0], seed: (r() * 1e6) | 0 };
          ch.buildings.push(bx); ch.boxes.push(bx);
        }
        continue;
      }
      if (kind === 'plaza') {
        ch.plots.push({ x: px, z: pz, w: pw, d: pd });
        ch.props.push({ type: 'tree', x: px + pw / 2, z: pz + pd / 2, yaw: r() * 6.28, s: 1 }); ch.circles.push({ x: px + pw / 2, z: pz + pd / 2, r: 0.45 });
        bench(px + pw / 2 + 3, pz + pd / 2, -Math.PI / 2);
        continue;
      }
      const in0 = 1 + r() * 2.5, in1 = 1 + r() * 2.5, in2 = 1 + r() * 2.5, in3 = 1 + r() * 2.5;
      const h = D.h[0] + (D.h[1] - D.h[0]) * Math.pow(r(), id === 'downtown' ? 1.6 : 1);
      const bd = { x0: px + in0, z0: pz + in1, x1: px + pw - in2, z1: pz + pd - in3, h: Math.round(h * 2) / 2, kind: kind, wall: D.walls[(r() * D.walls.length) | 0], seed: (r() * 1e6) | 0 };
      ch.buildings.push(bd); ch.boxes.push(bd);
    }
    if (id === 'heights' || id === 'oldtown') for (let k = 0; k < 3; k++) {            // street trees on the sidewalk by the lot
      const t = { type: 'tree', x: lx + 14 + k * 26, z: lz - 1.3, yaw: r() * 6.28, s: 0.7 }; ch.props.push(t); ch.circles.push({ x: t.x, z: t.z, r: 0.3 });
    }
    return ch;
  }
  for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) C.chunks.push(makeChunk(i, j));
  /* Lots in Gull Heights that the generator left nearly bare, and that show it from the street: homes and shops on
     their leftover plots. Where there is more than one, the plot furthest from the street corners keeps its little square and gets
     more trees and a bench, so what is built is built where people drive past. A plot over 30 m wide gets a row of small buildings along the street, not
     one big one, and shops like corners. A second pass with its own random numbers, so nothing else in the city moves. The alleys
     stay open, a car wide with the setbacks. Not here on purpose: parks, Midtown's plazas, the docks' yards and quay, the lots
     sites.js builds on, and bare lots where parking or a building hides the new ones from the street people drive most. */
  const FILL = ['9,5', '9,9', '8,4', '9,3', '7,5', '8,8'];
  FILL.forEach((k) => {
    const ij = k.split(',').map(Number), ch = C.chunks[ij[0] + ij[1] * NN], D = SW.DISTRICTS[ch.district], r = SW.rng(40961 + ij[0] * 193 + ij[1] * 6151), P = ch.plots, X = ch.x + RD + 40, Z = ch.z + RD + 40;
    const out = (p) => Math.abs(p.x + p.w / 2 - X) + Math.abs(p.z + p.d / 2 - Z), square = P.length > 1 ? P.reduce((a, p) => (out(p) < out(a) - 0.1 ? p : a)) : null;
    const within = (o, p) => o.x > p.x && o.x < p.x + p.w && o.z > p.z && o.z < p.z + p.d, set = () => 1 + r() * 1.2;
    const tree = (x, z, s) => { ch.props.push({ type: 'tree', x: x, z: z, yaw: r() * 6.28, s: s }); ch.circles.push({ x: x, z: z, r: 0.45 }); };
    P.forEach((p) => {
      const cx = p.x + p.w / 2, cz = p.z + p.d / 2;
      if (p === square) {                                    // a tree in two corners; the other way across stays wide enough to drive
        [[-1, -1], [1, 1]].forEach((q) => tree(cx + q[0] * (p.w / 2 - 3), cz + q[1] * (p.d / 2 - 3), 0.8 + r() * 0.3));
        ch.props.push({ type: 'bench', x: cx - 3, z: cz, yaw: Math.PI / 2 }); for (let q = -1; q <= 1; q++) ch.circles.push({ x: cx - 3, z: cz - q * 0.62, r: 0.28 });
        return;
      }
      ch.props = ch.props.filter((o) => !within(o, p)); ch.circles = ch.circles.filter((o) => !within(o, p));
      const nx = p.w > 30 ? 2 : 1, nz = p.d > 30 ? 2 : 1, w = (p.w - (nx - 1) * 4) / nx, d = (p.d - (nz - 1) * 4) / nz;
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
        const x0 = p.x + a * (w + 4), z0 = p.z + b * (d + 4), ex = x0 < X - 39 || x0 + w > X + 39, ez = z0 < Z - 39 || z0 + d > Z + 39;
        if (!ex && !ez) { tree(x0 + w / 2, z0 + d / 2, 0.9 + r() * 0.3); continue; }                 // the back of the plot: a garden
        const corner = ex && ez, shop = r() < (ch.district === 'oldtown' ? (corner ? 1 : 0.6) : corner ? 0.4 : 0);
        const bd = { x0: x0 + set(), z0: z0 + set(), x1: x0 + w - set(), z1: z0 + d - set(), h: Math.round((D.h[0] + (D.h[1] - D.h[0]) * r()) * 2) / 2, kind: shop ? 'shop' : 'house', wall: D.walls[(r() * D.walls.length) | 0], seed: (r() * 1e6) | 0 };
        ch.buildings.push(bd); ch.boxes.push(bd);
      }
    });
  });
  C.FILL = FILL;
  C.chunk = (i, j) => (i < 0 || j < 0 || i > N || j > N ? null : C.chunks[i + j * NN]);
  C.chunkAt = (x, z) => C.chunk(Math.floor(x / CH), Math.floor(z / CH));
  C.inWorld = (x, z, m) => { m = m || 0; return x >= m && z >= m && x <= W - m && z <= W - m; };
  /* What is underfoot: 'road' (carriageway or crossroads), 'walk' (sidewalk), 'lot' or 'out'. */
  C.surface = (x, z) => {
    if (!C.inWorld(x, z)) return 'out';
    const lx = x - Math.floor(x / CH) * CH, lz = z - Math.floor(z / CH) * CH, w = T.walk;
    if (lx >= RD && lz >= RD) return 'lot';
    const inX = lx < RD, inZ = lz < RD;
    if (inX && inZ) return (lx < w || lx > RD - w) && (lz < w || lz > RD - w) ? 'walk' : 'road';
    if (inX) return lx < w || lx > RD - w ? 'walk' : 'road';
    return lz < w || lz > RD - w ? 'walk' : 'road';
  };

  // ---- collision. Solids are the building boxes and small circles (tree trunks, posts, benches). The world edge is a wall.
  const hit = { nx: 0, nz: 0, depth: 0 };
  /* Push the circle at p (an object with x and z, changed in place) of radius r out of every solid and back inside
     the world. Returns null when nothing was touched, else a shared { nx, nz, depth } for the deepest contact
     (the normal points from the solid to the circle). Copy it if you need it after the next call. noPosts: ignore
     lamp posts and traffic lights (the crowd on the sidewalks, who would only get in each other's way round them). */
  C.resolveCircle = (p, r, noPosts) => {
    let any = false; hit.depth = 0;
    const i0 = Math.floor((p.x - r) / CH), i1 = Math.floor((p.x + r) / CH), j0 = Math.floor((p.z - r) / CH), j1 = Math.floor((p.z + r) / CH);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const ch = C.chunk(i, j); if (!ch) continue;
      for (let k = 0; k < ch.boxes.length; k++) {
        const b = ch.boxes[k]; if (b.open) continue;                // a ramp somebody is driving up (finds.js)
        if (p.x + r <= b.x0 || p.x - r >= b.x1 || p.z + r <= b.z0 || p.z - r >= b.z1) continue;
        const cx = SW.clamp(p.x, b.x0, b.x1), cz = SW.clamp(p.z, b.z0, b.z1);
        let dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz, nx, nz, dep;
        if (d2 > 1e-8) { if (d2 >= r * r) continue; const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; dep = r - d; }
        else {                                                // the centre is inside the box: leave by the nearest face
          const l = p.x - b.x0, rr = b.x1 - p.x, n = p.z - b.z0, f = b.z1 - p.z, m = Math.min(l, rr, n, f);
          if (m === l) { nx = -1; nz = 0; } else if (m === rr) { nx = 1; nz = 0; } else if (m === n) { nx = 0; nz = -1; } else { nx = 0; nz = 1; }
          dep = m + r;
        }
        p.x += nx * dep; p.z += nz * dep; any = true; if (dep > hit.depth) { hit.depth = dep; hit.nx = nx; hit.nz = nz; }
      }
      for (let k = 0; k < ch.circles.length; k++) {
        const c = ch.circles[k]; if (noPosts && c.post) continue;
        const dx = p.x - c.x, dz = p.z - c.z, rr = r + c.r, d2 = dx * dx + dz * dz;
        if (d2 >= rr * rr || d2 < 1e-8) continue;
        const d = Math.sqrt(d2), dep = rr - d; p.x += dx / d * dep; p.z += dz / d * dep; any = true;
        if (dep > hit.depth) { hit.depth = dep; hit.nx = dx / d; hit.nz = dz / d; }
      }
    }
    const e = [[p.x - r, 1, 0], [W - p.x - r, -1, 0], [p.z - r, 0, 1], [W - p.z - r, 0, -1]];
    for (let k = 0; k < 4; k++) if (e[k][0] < 0) { p.x += e[k][1] * -e[k][0]; p.z += e[k][2] * -e[k][0]; any = true; if (-e[k][0] > hit.depth) { hit.depth = -e[k][0]; hit.nx = e[k][1]; hit.nz = e[k][2]; } }
    return any ? hit : null;
  };
  /* Line of sight on the ground plane against building boxes only. Returns the fraction 0..1 along the segment where
     it first meets a building, or 1 when it is clear. (C.sees is the same as a yes or no.) low: planters, tables and other things
     nobody has to look round (box.low, blocks.js) are in the way too: for something on wheels. */
  C.raycast = (x0, z0, x1, z1, low) => {
    let best = 1; const dx = x1 - x0, dz = z1 - z0;
    const i0 = Math.floor(Math.min(x0, x1) / CH), i1 = Math.floor(Math.max(x0, x1) / CH), j0 = Math.floor(Math.min(z0, z1) / CH), j1 = Math.floor(Math.max(z0, z1) / CH);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const ch = C.chunk(i, j); if (!ch) continue;
      for (let k = 0; k < ch.boxes.length; k++) {
        const b = ch.boxes[k]; if (b.open || (b.low && !low)) continue; let t0 = 0, t1 = best;
        if (Math.abs(dx) < 1e-9) { if (x0 < b.x0 || x0 > b.x1) continue; }
        else { let a = (b.x0 - x0) / dx, c = (b.x1 - x0) / dx; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (Math.abs(dz) < 1e-9) { if (z0 < b.z0 || z0 > b.z1) continue; }
        else { let a = (b.z0 - z0) / dz, c = (b.z1 - z0) / dz; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (t0 < best) best = t0;
      }
    }
    return best;
  };
  C.sees = (x0, z0, x1, z1) => C.raycast(x0, z0, x1, z1) >= 1;

  // ---- the road graph. Node id = i + j * (n + 1), at the crossroads centre. One directed edge per lane.
  for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) C.nodes.push({ id: i + j * NN, i: i, j: j, x: i * CH + RD / 2, z: j * CH + RD / 2, out: [], lights: false });
  const emap = {};
  function link(a, b) {
    const dx = Math.sign(b.x - a.x), dz = Math.sign(b.z - a.z);
    const e = { id: C.edges.length, a: a.id, b: b.id, ax: a.x, az: a.z, bx: b.x, bz: b.z, dx: dx, dz: dz, rx: -dz, rz: dx, len: CH, yaw: SW.yawTo(dx, dz), speed: SW.TUNING.traffic.cruise };
    C.edges.push(e); a.out.push(e.id); emap[a.id * 1000 + b.id] = e;
  }
  C.nodes.forEach((a) => { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((d) => { const i = a.i + d[0], j = a.j + d[1]; if (i >= 0 && j >= 0 && i <= N && j <= N) link(a, C.nodes[i + j * NN]); }); });
  C.nodes.forEach((n) => { n.lights = n.out.length === 4; n.phase = SW.hash2(n.i, n.j) * 24; });
  C.edge = (a, b) => emap[a * 1000 + b] || null;
  /* The lane centre s metres along an edge from its start node (0..len). Cars should keep to s in 8..len - 8 and
     turn across the crossroads between edges. Writes x and z into out and returns it. */
  C.lanePos = (e, s, out) => { out.x = e.ax + e.dx * s + e.rx * T.lane; out.z = e.az + e.dz * s + e.rz * T.lane; return out; };
  /* The edges a car arriving at the end of e may take next: every way out but the way back, unless that is all there is. */
  C.nextEdges = (e) => { const o = C.nodes[e.b].out, r = []; for (let k = 0; k < o.length; k++) if (C.edges[o[k]].b !== e.a) r.push(C.edges[o[k]]); if (!r.length) r.push(C.edge(e.b, e.a)); return r; };
  /* The lane nearest to a point: { edge, s }. Off the road it picks the nearer of the two roads of that chunk. */
  const ne = { edge: null, s: 0 };
  C.nearestEdge = (x, z) => {
    x = SW.clamp(x, 0, W - 0.01); z = SW.clamp(z, 0, W - 0.01);
    const i = Math.floor(x / CH), j = Math.floor(z / CH), lx = x - i * CH, lz = z - j * CH;
    let ns = lx < RD && (lz >= RD || true);                                    // on the north-south strip
    if (lx >= RD && lz >= RD) ns = (lx - RD) < (lz - RD); else if (lx >= RD) ns = false; else if (lz < RD) ns = Math.abs(lx - 8) > Math.abs(lz - 8) ? false : true;
    if (ns && j >= N) ns = false; if (!ns && i >= N) ns = true;
    let a, b;
    if (ns) { const up = lx < RD / 2; a = C.nodes[i + j * NN]; b = C.nodes[i + (j + 1) * NN]; ne.edge = up ? C.edge(a.id, b.id) : C.edge(b.id, a.id); ne.s = up ? z - a.z : b.z - z; }
    else { const up = lz >= RD / 2; a = C.nodes[i + j * NN]; b = C.nodes[i + 1 + j * NN]; ne.edge = up ? C.edge(a.id, b.id) : C.edge(b.id, a.id); ne.s = up ? x - a.x : b.x - x; }
    ne.s = SW.clamp(ne.s, 0, CH); return ne;
  };
  /* Traffic lights live on the nodes (so a light still rules after its pole is knocked over). A 24 s cycle:
     north-south green 0..9, amber 9..11, all red 11..12, east-west green 12..21, amber 21..23, all red 23..24.
     Returns 'green', 'amber' or 'red' for a car arriving at the end of edge e at time t (SW.time). Nodes that are
     not four-way crossroads have no lights and are always 'green'. */
  C.light = (e, t) => {
    const n = C.nodes[e.b]; if (!n.lights) return 'green';
    let p = (t + n.phase) % 24; if (e.dz === 0) p = (p + 12) % 24;
    return p < 9 ? 'green' : p < 11 ? 'amber' : 'red';
  };
  /* The line people walk round a lot: 1.5 m out from the lot edge, in the middle of the sidewalk. */
  C.sidewalk = (i, j, out) => { out = out || {}; out.x0 = i * CH + RD - 1.5; out.z0 = j * CH + RD - 1.5; out.x1 = (i + 1) * CH + 1.5; out.z1 = (j + 1) * CH + 1.5; return out; };

  // ---- named places, each a kerbside point on the carriageway: { name, x, z, yaw }
  const kerb = (name, i, j, t) => ({ name: name, x: i * CH + RD + t * (CH - RD), z: j * CH + RD - 5.5, yaw: Math.PI / 2, i: i, j: j });   // on the east-west road south of lot (i, j), in the eastbound lane
  C.places.pier = kerb('Pier 4', 4, 1, 0.5);
  C.places.garage = kerb("Odell's Garage", 1, 6, 0.4);
  C.places.diner = kerb('The Brine Diner', 5, 3, 0.6);
  C.places.depot = kerb('Harbor Patrol Depot', 8, 5, 0.5);
  C.places.lookout = kerb('Gull Lookout', 7, 8, 0.5);
  C.start = { x: C.places.pier.x - 6, z: C.places.pier.z + 4.2, yaw: Math.PI / 2 };      // on the sidewalk by the pier
})();
