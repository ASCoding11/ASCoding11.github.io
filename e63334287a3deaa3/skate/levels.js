/*
 * Curb Club: the level builder and the four levels. No drawing library in here: a level is a CC.World (what you skate on)
 * plus plain lists for gfx.js to draw: mesh[material] = { p, n, u, c } triangles, props and signs. Every face made by
 * face() is both drawn and solid unless told otherwise, so what you see is what you hit.
 * Frames: h is a heading; local +z points along (sin h, cos h), local +x is to its right-hand side seen from above.
 */
(function (root) {
'use strict';
const CC = root.CC || require('./core.js'), PI = Math.PI;
class Builder {
  constructor() { this.w = new CC.World(); this.mesh = {}; this.props = []; this.signs = []; this.lines = []; this.lights = []; }
  at(F, x, y, z) { const c = Math.cos(F.h || 0), s = Math.sin(F.h || 0); return [F.x + x * c + z * s, (F.y || 0) + y, F.z - x * s + z * c]; }
  // a flat or smooth face of 3 or 4 corners. hint: roughly which way it faces. o: kind, rail, ns, uv, col, ghost (not drawn), air (not solid)
  face(mat, pts, hint, o) {
    o = o || {}; let P = pts.slice(), N = o.ns ? o.ns.slice() : null, U = o.uv ? o.uv.slice() : null;
    const [a, b, c] = P, d = P[3] || c, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], q = P[3] ? d : b, vx = q[0] - b[0], vy = q[1] - b[1], vz = q[2] - b[2];
    let g = P[3] ? [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] : (() => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return [y * uz - z * uy, z * ux - x * uz, x * uy - y * ux]; })();
    if (g[0] * hint[0] + g[1] * hint[1] + g[2] * hint[2] < 0) { P.reverse(); if (N) N.reverse(); if (U) U.reverse(); g = g.map((v) => -v); }
    const L = Math.hypot(...g) || 1; g = g.map((v) => v / L);
    const t0 = this.w.T.length; if (!o.air) { if (P.length === 4) this.w.quad(P[0], P[1], P[2], P[3], o.kind, o.rail, N); else this.w.tri(P[0], P[1], P[2], N && N[0], N && N[1], N && N[2], o.kind, o.rail); }
    for (let i = t0; i < this.w.T.length; i++) this.w.T[i].m = mat; // what it is made of: how it rolls and sounds
    if (o.ghost) return;
    const m = this.mesh[mat] || (this.mesh[mat] = { p: [], n: [], u: [], c: [] }), ax = Math.abs(g[0]), ay = Math.abs(g[1]), az = Math.abs(g[2]), col = o.col || [1, 1, 1];
    for (const i of P.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
      const v = P[i]; m.p.push(v[0], v[1], v[2]); const n = N ? N[i] : g; m.n.push(n[0], n[1], n[2]); m.c.push(col[0], col[1], col[2]);
      if (U) m.u.push(U[i][0], U[i][1]); else if (ay > 0.45) m.u.push(v[0], v[2]); else if (ax > az) m.u.push(v[2], v[1]); else m.u.push(v[0], v[1]);
    }
  }
  floor(x0, z0, x1, z1, y, mat, o) { const st = 12; for (let x = x0; x < x1 - 0.01; x += st) for (let z = z0; z < z1 - 0.01; z += st) { const X = Math.min(x1, x + st), Z = Math.min(z1, z + st); this.face(mat, [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], [0, 1, 0], o); } }
  // box centred on F, w across (local x), l along (local z), from y0 to y1. edge: grindable top edges ('nsew' of the local frame: n = +z, e = +x)
  box(x, z, h, w, l, y0, y1, mat, o) {
    o = o || {}; const F = { x, y: 0, z, h }, a = w / 2, b = l / 2, P = (i, j, y) => this.at(F, i * a, y, j * b), dir = (i, j) => { const p = this.at({ x: 0, y: 0, z: 0, h }, i, 0, j); return p; };
    this.face(o.top || mat, [P(-1, -1, y1), P(1, -1, y1), P(1, 1, y1), P(-1, 1, y1)], [0, 1, 0], o.topo || o);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = i ? [[i, -1], [i, 1]] : [[-1, j], [1, j]]; this.face(mat, [P(c[0][0], c[0][1], y0), P(c[1][0], c[1][1], y0), P(c[1][0], c[1][1], y1), P(c[0][0], c[0][1], y1)], dir(i, j), o); }
    if (o.edge) for (const e of o.edge) { const q = { n: [[-1, 1], [1, 1]], s: [[-1, -1], [1, -1]], e: [[1, -1], [1, 1]], w: [[-1, -1], [-1, 1]] }[e]; const id = this.ledge([P(q[0][0], q[0][1], y1), P(q[1][0], q[1][1], y1)], o.name, o.nocap); this.w.rails[id].m = o.top || mat; }
    return this;
  }
  ledge(pts, name, nocap) { const id = this.w.rail(pts, { kind: 'ledge', name: name || '' }); if (!nocap) this.strip(pts, 0.035, 'edge'); return id; }
  // a thin square bar along points (rail edges, coping, ledge corners)
  strip(pts, r, mat, closed, sides) {
    const n = pts.length, m = closed ? n : n - 1, k = sides || 4;
    for (let i = 0; i < m; i++) {
      const p = pts[i], q = pts[(i + 1) % n], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d) || 1, t = d.map((v) => v / L), sx = -t[2], sz = t[0], sl = Math.hypot(sx, sz) || 1, S = [sx / sl, 0, sz / sl], U = [S[1] * t[2] - S[2] * t[1], S[2] * t[0] - S[0] * t[2], S[0] * t[1] - S[1] * t[0]];
      for (let j = 0; j < k; j++) { const a0 = (j + 0.5) / k * 2 * PI, a1 = (j + 1.5) / k * 2 * PI, v = (b, a) => [0, 1, 2].map((x) => b[x] + (S[x] * Math.cos(a) + U[x] * Math.sin(a)) * r), am = (a0 + a1) / 2; this.face(mat, [v(p, a0), v(q, a0), v(q, a1), v(p, a1)], [0, 1, 2].map((x) => S[x] * Math.cos(am) + U[x] * Math.sin(am)), { air: 1 }); }
    }
  }
  // a round metal rail on posts. y0: the ground its posts stand on (number, or a function of the point)
  rail(pts, o) {
    o = o || {}; const id = this.w.rail(pts, { kind: 'metal', name: o.name || '', closed: !!o.closed }), r = this.w.rails[id]; this.strip(pts.map((p) => [p[0], p[1] - 0.045, p[2]]), 0.05, o.mat || 'rail', o.closed, 6);
    const n = Math.max(2, Math.round(r.len / 3.2) + 1); if (o.posts !== false) for (let i = 0; i < n; i++) { const a = this.w.at(r, 0.25 + (r.len - 0.5) * i / (n - 1)), u = typeof o.y0 === 'function' ? o.y0(a) : o.y0 || 0; if (a.y - u > 0.12) this.strip([[a.x, u, a.z], [a.x + 0.0001, a.y - 0.06, a.z]], 0.035, o.mat || 'rail', false, 5); }
    return id;
  }
  // a sloping ramp: low edge through F, rising l metres along local +z from y0 to y1
  bank(x, z, h, w, l, y0, y1, mat, o) {
    o = o || {}; const F = { x, y: 0, z, h }, a = w / 2, P = (i, y, k) => this.at(F, i * a, y, k), up = this.at({ x: 0, y: 0, z: 0, h }, 0, l, -(y1 - y0)); 
    this.face(mat, [P(-1, y0, 0), P(1, y0, 0), P(1, y1, l), P(-1, y1, l)], up, Object.assign({ uv: [[0, 0], [w, 0], [w, Math.hypot(l, y1 - y0)], [0, Math.hypot(l, y1 - y0)]] }, o));
    if (o.noside) return this;
    const sd = o.side || mat; for (const i of [-1, 1]) this.face(sd, [P(i, y0, 0), P(i, y0, l), P(i, y1, l)], this.at({ x: 0, y: 0, z: 0, h }, i, 0, 0), {});
    if (!o.noback) this.face(sd, [P(-1, y0, l), P(1, y0, l), P(1, y1, l), P(-1, y1, l)], this.at({ x: 0, y: 0, z: 0, h }, 0, 0, 1), {});
    return this;
  }
  // a launch ramp with a slight curve, so it throws you up a little steeper than it looks
  kicker(x, z, h, w, l, H, mat) {
    const F = { x, y: 0, z, h }, a = w / 2, n = 5, y = (k) => H * (0.55 * k + 0.45 * k * k), P = (i, k) => this.at(F, i * a, y(k), l * k), dn = (k) => { const s = H / l * (0.55 + 0.9 * k), L = Math.hypot(1, s), q = this.at({ x: 0, y: 0, z: 0, h }, 0, 1 / L, -s / L); return q; };
    for (let i = 0; i < n; i++) { const a0 = i / n, a1 = (i + 1) / n, n0 = dn(a0), n1 = dn(a1); this.face(mat, [P(-1, a0), P(1, a0), P(1, a1), P(-1, a1)], n0, { ns: [n0, n0, n1, n1], uv: [[0, a0 * l], [w, a0 * l], [w, a1 * l], [0, a1 * l]] }); for (const s of [-1, 1]) this.face('ply2', [this.at(F, s * a, 0, a0 * l), this.at(F, s * a, 0, a1 * l), P(s, a1), P(s, a0)], this.at({ x: 0, y: 0, z: 0, h }, s, 0, 0), {}); }
    this.face('ply2', [this.at(F, -a, 0, l), this.at(F, a, 0, l), P(1, 1), P(-1, 1)], this.at({ x: 0, y: 0, z: 0, h }, 0, 0, 1), {}); this.strip([P(-1, 1), P(1, 1)], 0.03, 'edge');
    return this;
  }
  // The heart of it: a transition swept along a lip line. lip: [[x, z]...], inn: which way is into the ramp at each point.
  // R radius, H height of the lip above y0. Gives the coping rail's id.
  sweep(lip, inn, R, H, y0, mat, o) {
    o = o || {}; const th = Math.acos(Math.max(-1, 1 - H / R)), n = o.seg || Math.max(6, Math.round(th * 7)), closed = !!o.closed, m = lip.length, top = y0 + H;
    const rid = this.w.rail(lip.map((p) => [p[0], top, p[1]]), { kind: 'coping', inn, closed, name: o.name || '' }), reach = R * Math.sin(th);
    const P = (i, k) => { const t = th * k / n; const d = reach - R * Math.sin(t); return [lip[i][0] + inn[i][0] * d, y0 + R * (1 - Math.cos(t)), lip[i][1] + inn[i][1] * d]; }, N = (i, k) => { const t = th * k / n; return [inn[i][0] * Math.sin(t), Math.cos(t), inn[i][1] * Math.sin(t)]; };
    let al = 0; for (let i = 0; i < (closed ? m : m - 1); i++) {
      const j = (i + 1) % m, seg = Math.hypot(lip[j][0] - lip[i][0], lip[j][1] - lip[i][1]);
      for (let k = 0; k < n; k++) { const u0 = R * th * k / n, u1 = R * th * (k + 1) / n, a = N(i, k), b = N(j, k + 1); this.face(mat, [P(i, k), P(j, k), P(j, k + 1), P(i, k + 1)], [a[0] + b[0], a[1] + b[1], a[2] + b[2]], { kind: 1, rail: rid, ns: [N(i, k), N(j, k), N(j, k + 1), N(i, k + 1)], uv: [[al, u0], [al + seg, u0], [al + seg, u1], [al, u1]], col: o.col }); }
      al += seg;
    }
    this.strip(lip.map((p, i) => [p[0] - inn[i][0] * 0.02, top - 0.02, p[1] - inn[i][1] * 0.02]), 0.06, 'coping', closed, 6);
    if (!closed && !o.noside) for (const i of [0, m - 1]) { const j = i ? m - 2 : 1, d = [lip[i][0] - lip[j][0], 0, lip[i][1] - lip[j][1]], b = [lip[i][0], y0, lip[i][1]]; for (let k = 0; k < n; k++) this.face(o.side || 'ply2', [b, P(i, k), P(i, k + 1)], d, {}); }
    return rid;
  }
  // a quarter pipe: lip centred on (x, z), ride towards heading h to go up it. deck: metres of platform behind it
  quarter(x, z, h, w, R, H, o) {
    o = o || {}; const y0 = o.y || 0, F = { x, y: 0, z, h }, a = this.at(F, -w / 2, 0, 0), b = this.at(F, w / 2, 0, 0), i = [-Math.sin(h), -Math.cos(h)], id = this.sweep([[a[0], a[2]], [b[0], b[2]]], [i, i], R, H, y0, o.mat || 'ply', o);
    if (o.deck) { const c = this.at(F, 0, 0, o.deck / 2); this.box(c[0], c[2], h, w, o.deck, y0, y0 + H, o.side || 'ply2', { top: o.dmat || 'ply' }); if (o.fence) this.fence(this.at(F, -w / 2, y0 + H, o.deck - 0.05), this.at(F, w / 2, y0 + H, o.deck - 0.05), o.fence); }
    else this.face(o.side || 'ply2', [this.at(F, -w / 2, y0, 0.02), this.at(F, w / 2, y0, 0.02), this.at(F, w / 2, y0 + H, 0.02), this.at(F, -w / 2, y0 + H, 0.02)], [-i[0], 0, -i[1]], { air: o.spine ? 1 : 0, ghost: o.spine });
    return id;
  }
  // rounded rectangle outline (inward normals), for bowls. rc: corner radius
  round(cx, cz, w, l, rc, n) { const P = [], N = []; n = n || 7; for (let q = 0; q < 4; q++) { const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1, x = cx + sx * (w / 2 - rc), z = cz + sz * (l / 2 - rc); for (let i = 0; i <= n; i++) { const a = (q + i / n) * PI / 2; P.push([x + Math.cos(a) * rc, z + Math.sin(a) * rc]); N.push([-Math.cos(a), -Math.sin(a)]); } } return [P, N]; }
  // a bowl sunk to y0 inside a rectangular piece of ground at y1 = y0 + H; the ground round it reaches out to hw x hl
  bowl(cx, cz, w, l, rc, R, H, y1, hw, hl, mat, deck, o) {
    const [P, N] = this.round(cx, cz, w, l, rc, (o && o.n) || 7), y0 = y1 - H, id = this.sweep(P, N, R, H, y0, mat, Object.assign({ closed: 1 }, o)), th = Math.acos(1 - H / R), d = R * Math.sin(th), m = P.length;
    for (let i = 0; i < m; i++) { const j = (i + 1) % m, a = [P[i][0] + N[i][0] * d, y0, P[i][1] + N[i][1] * d], b = [P[j][0] + N[j][0] * d, y0, P[j][1] + N[j][1] * d]; this.face(mat, [[cx, y0, cz], a, b], [0, 1, 0]);
      const out = (p) => { const x = p[0] - cx, z = p[1] - cz, k = Math.min(hw / 2 / Math.max(1e-6, Math.abs(x)), hl / 2 / Math.max(1e-6, Math.abs(z))); return [cx + x * k, y1, cz + z * k]; }, oa = out(P[i]), ob = out(P[j]), pa = [P[i][0], y1, P[i][1]], pb = [P[j][0], y1, P[j][1]];
      const ea = Math.abs(Math.abs(oa[0] - cx) - hw / 2) < 0.01, eb = Math.abs(Math.abs(ob[0] - cx) - hw / 2) < 0.01; this.face(deck, [pa, pb, ob, oa], [0, 1, 0]);
      if (ea !== eb) this.face(deck, [oa, ob, [cx + Math.sign(oa[0] - cx) * hw / 2, y1, cz + Math.sign(oa[2] - cz) * hl / 2]], [0, 1, 0]); }
    return id;
  }
  // steps going down along local +z from (x, z) at y1; ridden as a smooth slope, drawn as steps
  stairs(x, z, h, w, n, run, y0, y1, mat) {
    const F = { x, y: 0, z, h }, a = w / 2, L = n * run, rise = (y1 - y0) / n, f = this.at({ x: 0, y: 0, z: 0, h }, 0, L, y1 - y0);
    this.face(mat, [this.at(F, -a, y1, 0), this.at(F, a, y1, 0), this.at(F, a, y0, L), this.at(F, -a, y0, L)], f, { ghost: 1 });
    for (let i = 0; i < n; i++) { const y = y1 - rise * (i + 1), z0 = i * run, z1 = z0 + run, d = this.at({ x: 0, y: 0, z: 0, h }, 0, 0, 1); if (i < n - 1) this.face(mat, [this.at(F, -a, y, z0), this.at(F, a, y, z0), this.at(F, a, y, z1), this.at(F, -a, y, z1)], [0, 1, 0], { air: 1 }); this.face(mat, [this.at(F, -a, y, z0), this.at(F, a, y, z0), this.at(F, a, y + rise, z0), this.at(F, -a, y + rise, z0)], d, { air: 1, col: [0.8, 0.8, 0.82] }); }
    return this;
  }
  // a sloping ledge down the side of a stair set
  hubba(x, z, h, w, L, y0, y1, up, mat, name) {
    const F = { x, y: 0, z, h }, a = w / 2, t = 0.9, P = (i, y, k) => this.at(F, i * a, y, k), top0 = y1 + up, top1 = y0 + up;
    this.face(mat, [P(-1, top0, -t), P(1, top0, -t), P(1, top0, 0), P(-1, top0, 0)], [0, 1, 0]); this.face(mat, [P(-1, top0, 0), P(1, top0, 0), P(1, top1, L), P(-1, top1, L)], [0, 1, 0]);
    this.face(mat, [P(-1, top1, L), P(1, top1, L), P(1, top1, L + t), P(-1, top1, L + t)], [0, 1, 0]);
    for (const i of [-1, 1]) { const d = this.at({ x: 0, y: 0, z: 0, h }, i, 0, 0); this.face(mat, [P(i, y0, 0), P(i, y0, L), P(i, top1, L), P(i, top0, 0)], d); this.face(mat, [P(i, y0, -t), P(i, y0, 0), P(i, top0, 0), P(i, top0, -t)], d); this.face(mat, [P(i, y0, L), P(i, y0, L + t), P(i, top1, L + t), P(i, top1, L)], d); this.ledge([P(i, top0, -t), P(i, top0, 0), P(i, top1, L), P(i, top1, L + t)], name); }
    this.face(mat, [P(-1, y0, L + t), P(1, y0, L + t), P(1, top1, L + t), P(-1, top1, L + t)], this.at({ x: 0, y: 0, z: 0, h }, 0, 0, 1)); this.face(mat, [P(-1, y1, -t), P(1, y1, -t), P(1, top0, -t), P(-1, top0, -t)], this.at({ x: 0, y: 0, z: 0, h }, 0, 0, -1));
    return this;
  }
  // a flat-topped pyramid: top tw x tl at height H, slopes run metres long all round
  pyramid(x, z, h, tw, tl, run, H, mat, tmat, y0) {
    y0 = y0 || 0; const F = { x, y: y0, z, h }, a = tw / 2, b = tl / 2, A = a + run, B = b + run, T = (i, j) => this.at(F, i * a, H, j * b), G = (i, j) => this.at(F, i * A, 0, j * B); this.face(tmat || mat, [T(-1, -1), T(1, -1), T(1, 1), T(-1, 1)], [0, 1, 0]);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = i ? [[i, -1], [i, 1]] : [[-1, j], [1, j]], d = this.at({ x: 0, y: 0, z: 0, h }, i, 0.5, j); this.face(mat, [G(...c[0]), G(...c[1]), T(...c[1]), T(...c[0])], d); }
    this.strip([T(-1, -1), T(1, -1), T(1, 1), T(-1, 1)], 0.03, 'edge', true); return this;
  }
  wall(x0, z0, x1, z1, y0, y1, mat, t, o) { const L = Math.hypot(x1 - x0, z1 - z0), h = Math.atan2(x1 - x0, z1 - z0); return this.box((x0 + x1) / 2, (z0 + z1) / 2, h, t || 0.4, L, y0, y1, mat, o); }
  // see-through fence: a solid wall you cannot see, drawn as posts and mesh
  fence(a, b, H) { const y0 = Math.min(a[1], b[1]), d = [b[2] - a[2], 0, a[0] - b[0]]; for (const s of [1, -1]) this.face('mesh', [[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y0 + H, b[2]], [a[0], y0 + H, a[2]]], [d[0] * s, 0, d[2] * s], { ghost: s < 0 }); const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 4)); this.strip([[a[0], y0 + H, a[2]], [b[0], y0 + H, b[2]]], 0.04, 'rail', false, 5); for (let i = 0; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k; this.strip([[x, y0, z], [x + 0.0001, y0 + H, z]], 0.045, 'rail', false, 5); } }
  prop(t, x, y, z, h, o) { this.props.push(Object.assign({ t, x, y, z, h: h || 0 }, o)); return this; }
  // drawn by gfx.js, but skated here: a bench, a picnic table, a car
  bench(x, z, h, l, y) { y = y || 0; const F = { x, y: 0, z, h }; this.box(x, z, h, 0.55, l, y + 0.36, y + 0.46, 'wood', { edge: 'ew', nocap: 1 }); for (const k of [-0.38, 0.38]) { const p = this.at(F, 0, 0, l * k); this.box(p[0], p[2], h, 0.42, 0.12, y, y + 0.36, 'metal'); } }
  table(x, z, h, y) { y = y || 0; const F = { x, y: 0, z, h }; this.box(x, z, h, 0.95, 3.2, y + 0.7, y + 0.8, 'wood', { edge: 'ew', name: 'table', nocap: 1 }); for (const s of [-1, 1]) { const p = this.at(F, s * 0.95, 0, 0); this.box(p[0], p[2], h, 0.34, 3.2, y + 0.38, y + 0.45, 'wood', { edge: s > 0 ? 'e' : 'w', nocap: 1 }); } for (const k of [-1.1, 1.1]) { const p = this.at(F, 0, 0, k); this.box(p[0], p[2], h, 1.7, 0.1, y, y + 0.38, 'metal'); this.box(p[0], p[2], h, 0.5, 0.1, y + 0.38, y + 0.7, 'metal'); } }
  gap(id, n, p, from, to) { this.w.gaps.push({ id, n, p, from, to }); }
  railGap(id, n, p, rail, len) { this.w.gaps.push({ id, n, p, rail, len }); }
  pick(k, list, kindName) { list.forEach((q, i) => this.w.pick.push({ id: k + i, k, i, x: q[0], y: q[1], z: q[2], kind: kindName })); }
}
CC.Builder = Builder;

const N = 0, E = PI / 2, S = PI, W = -PI / 2; // ride this way
const LEVELS = CC.LEVELS = [];
/*
 * Goals: { k: kind, n: what the player reads, v: number }. Kinds: score, combo, letters, items, hidden, gap, trick (list of
 * names), spin, man (seconds of manual), grind (seconds), tricks (different tricks in one combo), special.
 */

// ---------- 1. After Hours: a school yard at sunset ----------
LEVELS.push({
  id: 'school', name: 'After Hours', sub: 'The school yard, once the last bell has gone', need: 0, song: 0, item: 'Lost homework',
  goals: [
    { k: 'score', v: 12000, n: 'Score 12,000' }, { k: 'score', v: 40000, n: 'Score 40,000' }, { k: 'score', v: 120000, n: 'Score 120,000' }, { k: 'combo', v: 15000, n: 'Land a 15,000 combo' },
    { k: 'letters', n: 'Collect B-O-A-R-D' }, { k: 'items', v: 5, n: 'Find 5 lost homework pages' }, { k: 'gap', id: 'bus', n: 'Jump the bus (Late Bus)' }, { k: 'trick', list: ['Kickflip', 'Heelflip', 'Pop Shove-It'], v: 3, n: 'Kickflip, Heelflip and Shove-It in one run' },
    { k: 'man', v: 3, n: 'Hold a manual for 3 seconds' }, { k: 'hidden', n: 'Find the golden wheel' }],
  build(B) {
    B.w.lim = [-45.8, 45.8, -31.8, 31.8]; B.spawn = { x: -30, y: 0, z: -4, h: E };
    B.floor(-46, -32, 46, 32, 0, 'asphalt');
    // the terrace in front of the school, with steps, two hubbas and two ramps up
    B.box(0, 25, 0, 60, 14, 0, 1.5, 'conc', { top: 'tile', edge: '' });
    B.stairs(0, 18, S, 9, 7, 0.42, 0, 1.5, 'conc'); B.hubba(-5.1, 18, S, 0.7, 2.94, 0, 1.5, 0.42, 'marble', 'west hubba'); B.hubba(5.1, 18, S, 0.7, 2.94, 0, 1.5, 0.42, 'marble', 'east hubba');
    B.rail([[0, 2.35, 19.2], [0, 2.35, 18], [0, 0.85, 15.06], [0, 0.85, 13.9]], { name: 'Hall Pass Rail', y0: (a) => a.z > 18 ? 1.5 : Math.max(0, 1.5 - (18 - a.z) * 0.51) });
    for (const s of [-1, 1]) { B.bank(s * 19, 12.6, N, 7, 5.4, 0, 1.5, 'conc'); B.box(s * 27.2, 18.35, 0, 5.4, 0.7, 1.5, 1.95, 'marble', { edge: 'sn', name: 'terrace ledge' }); B.box(s * 10.8, 18.35, 0, 8.6, 0.7, 1.5, 1.95, 'marble', { edge: 'sn', name: 'terrace ledge' }); }
    B.box(0, 38, 0, 92, 12, 0, 10, 'brick', { top: 'roof' }); B.prop('school', 0, 1.5, 32, S); B.box(-38, 28.5, 0, 16, 7, 0, 10, 'brick', { top: 'roof' });
    B.bench(-14, 29, E, 4, 1.5); B.bench(14, 29, E, 4, 1.5);
    // the bike shed in the corner: its roof hides the golden wheel
    B.box(38, 26, 0, 15.6, 11.8, 0, 3.2, 'corr', { top: 'roof', edge: 's' }); B.quarter(33, 20.1, N, 6, 3.4, 3.2, { mat: 'ply' });
    // ends
    B.quarter(-42.6, -4, W, 38, 3.1, 2.8, { deck: 3.4, fence: 2.4, mat: 'ply', name: 'west lip' }); B.quarter(42.6, -4, E, 38, 3.1, 2.8, { deck: 3.4, fence: 2.4, mat: 'ply', name: 'east lip' });
    // a bank along the street side, with a ledge on top
    B.bank(4, -26.6, S, 56, 3.6, 0, 1.6, 'conc'); B.box(4, -31.1, 0, 56, 1.8, 0, 1.6, 'conc', { edge: 'n', name: 'street ledge' }); B.fence([-46, 0, -32], [46, 0, -32], 3.6); B.box(-24.6, -31.1, 0, 1.2, 1.8, 0, 1.6, 'conc');
    B.fence([-46, 0, -23], [-46, 0, -32], 3.6); B.fence([46, 0, -32], [46, 0, -23], 3.6); B.fence([-46, 0, 15], [-46, 0, 25], 3.6); B.fence([46, 0, 20], [46, 0, 15], 3.6);
    // the middle: a fun box with a rail and a ledge
    B.pyramid(0, -5, 0, 11, 4.4, 3, 1.05, 'ply', 'ply'); B.rail([[-5.2, 1.55, -5.9], [5.2, 1.55, -5.9]], { name: 'fun box rail', y0: 1.05 }); B.box(0, -3.7, 0, 8, 0.8, 1.05, 1.45, 'marble', { edge: 'ns' });
    // planters, tables, a manual pad and kickers, all pointing along the long way
    B.box(-19, 7, 0, 13, 1.7, 0, 0.55, 'brick', { top: 'soil', edge: 'ns', name: 'planter' }); B.box(19, 7, 0, 13, 1.7, 0, 0.55, 'brick', { top: 'soil', edge: 'ns', name: 'planter' });
    for (const x of [-23, -19, -15, 15, 19, 23]) B.prop('bush', x, 0.5, 7, x);
    B.table(-20, -14, E); B.table(-15.6, -14, E); B.kicker(-26.6, -14, E, 3, 2.6, 0.85, 'ply'); B.box(17, -14.4, 0, 11, 3.4, 0, 0.28, 'conc', { top: 'ply', edge: 'ns', name: 'manual pad' });
    B.rail([[-30, 0.55, 1.4], [-14, 0.55, 1.4]], { name: 'long flat bar' }); B.rail([[14, 0.55, 1.4], [30, 0.55, 1.4]], { name: 'long flat bar' });
    // the late bus: over it from the kicker
    B.kicker(8.4, -21, W, 5, 3.4, 1.55, 'ply'); B.box(-1, -21, 0, 8.4, 2.5, 0.3, 2.35, 'buspaint', { edge: 'ns', name: 'bus roof', nocap: 1 }); B.prop('bus', -1, 0, -21, E); B.bank(-13.2, -21, E, 5, 3.6, 0, 1.2, 'ply'); 
    B.prop('hoop', -8.5, 0, 11.2, S); B.prop('hoop', 8.5, 0, 11.2, S); B.prop('flag', -8, 1.5, 21.5, 0); for (const x of [-33, 33]) B.prop('lamp', x, 0, 9.6, x < 0 ? E : W); for (const x of [-26, 26]) B.prop('lamp', x, 0, -24.8, 0);
    for (const [x, z] of [[-34, -37], [-18, -39], [2, -37], [20, -40], [36, -37], [54, -10], [55, 8], [-55, -12], [-54, 6], [54, 24]]) B.prop('tree', x, 0, z, x, { s: 1.2 });
    B.prop('houses', 0, 0, -54, 0);
    B.w.court = [[-8.5, 5], [8.5, 5]];
    B.pick('L', [[-42.8, 5.4, 4], [0, 3.2, 16], [19, 1.6, 7], [42.8, 5.4, -12], [-17.8, 2.1, -14]], 'letter');
    B.pick('I', [[-27.2, 3.0, 18.2], [0, 2.6, -5.9], [36.4, 4.6, -21], [22, 1.6, 1.4], [-40.4, 1.1, 18]], 'page');
    B.w.pick.find((p) => p.id === 'I2').x = 24; B.w.pick.find((p) => p.id === 'I2').y = 3.0; B.w.pick.find((p) => p.id === 'I2').z = -30.6;
    B.pick('H', [[41, 4.3, 28]], 'wheel');
    B.gap('bus', 'Late Bus', 800, [3.6, 8.6, -24, -18, 0.8, 3.5], [-19, -5.0, -24.5, -17.5, -0.2, 1.8]);
    B.gap('steps', 'Skipped Class', 300, [-4.6, 4.6, 17.4, 22, 1.4, 2.2], [-9, 9, 5, 15.3, -0.1, 0.5]); B.gap('stepsup', 'Back to Class', 600, [-9, 9, 9, 15.2, -0.1, 0.5], [-4.6, 4.6, 17.6, 26, 1.4, 2.8]);
    B.gap('tables', 'Lunch Break', 250, [-25, -23, -16, -12, 0.5, 2], [-14.2, -4, -17, -11, -0.1, 1]); B.gap('shed', 'Roof Access', 500, [29, 37, 18, 21, 2.6, 4], [30, 46, 20, 32, 3, 3.6]);
    B.railGap('hall', 'Hall Monitor', 400, B.w.rails.findIndex((r) => r.name === 'Hall Pass Rail'), 5);
    B.gap('ledges', 'Desk to Desk', 350, [-13, -4, 17.5, 19.4, 1.5, 2.6], [4, 15.2, 17.4, 19.3, 1.5, 2.6]);
    B.bots = [[-40, -4], [-22, 1.4], [0, -5], [22, 1.4], [40, -8], [17, -14.4], [-1, -26], [-18, -14], [-40, -12], [-19, 7], [0, 24], [19, 7], [40, 4]];
    B.duel = [{ x: -30, z: -10, h: W }];
    B.view = { p: [-34, 9, -22], t: [2, 1, 4] };
  }
});

// ---------- 2. Block Party: a downtown plaza at dusk ----------
LEVELS.push({
  id: 'plaza', name: 'Block Party', sub: 'Downtown marble, a drained fountain and nobody watching', need: 3, song: 1, item: 'Street posters',
  goals: [
    { k: 'score', v: 25000, n: 'Score 25,000' }, { k: 'score', v: 80000, n: 'Score 80,000' }, { k: 'score', v: 220000, n: 'Score 220,000' }, { k: 'combo', v: 35000, n: 'Land a 35,000 combo' },
    { k: 'letters', n: 'Collect B-O-A-R-D' }, { k: 'items', v: 5, n: 'Collect 5 street posters' }, { k: 'gap', id: 'ten', n: 'Clear the big stairs (City Limits)' }, { k: 'gap', id: 'kink', n: 'Grind the whole kinked rail (Last Train)' },
    { k: 'spin', v: 540, n: 'Land a 540' }, { k: 'hidden', n: 'Find the golden wheel' }],
  build(B) {
    B.w.lim = [-47.8, 51.4, -33.8, 33.8]; B.spawn = { x: -34, y: 2.4, z: 4, h: E };
    // three levels: the high plaza (west, 2.4), the square (0) with the sunk fountain, the street (east)
    B.box(-37, 0, 0, 22, 68, -1, 2.4, 'conc', { top: 'tile' }); B.floor(-26, -34, -13, 34, 0, 'tile'); B.floor(-13, -34, 13, -13, 0, 'tile'); B.floor(-13, 13, 13, 34, 0, 'tile'); B.floor(13, -34, 30, 34, 0, 'tile'); B.floor(30, -34, 52, 34, 0, 'asphalt');
    B.bowl(0, 0, 18, 18, 8.9, 2.7, 2.4, 0, 26, 26, 'pool', 'tile', { name: 'fountain lip', n: 8 }); B.w.fountain = 1;
    // the big stairs off the high plaza, the hubba and the kinked rail
    B.stairs(-26, 4, E, 10, 10, 0.44, 0, 2.4, 'marble2'); B.hubba(-26, 9.5, E, 0.8, 4.4, 0, 2.4, 0.42, 'marble', 'big hubba'); B.hubba(-26, -1.5, E, 0.8, 4.4, 0, 2.4, 0.42, 'marble', 'big hubba');
    const kink = B.rail([[-29, 3.2, 4], [-26, 3.2, 4], [-23.8, 2.0, 4], [-22.6, 2.0, 4], [-20.6, 0.72, 4], [-18.4, 0.72, 4]], { name: 'Last Train', y0: (a) => a.x < -26 ? 2.4 : Math.max(0, 2.4 - (a.x + 26) * 0.545) });
    B.bank(-20.4, -16, W, 9, 5.6, 0, 2.4, 'marble2'); B.bank(-20.4, 24, W, 9, 5.6, 0, 2.4, 'marble2');
    B.box(-26.4, -6.8, 0, 0.8, 8.6, 2.4, 2.85, 'marble', { edge: 'ew', name: 'balcony ledge' }); B.box(-26.4, 14.6, 0, 0.8, 8.4, 2.4, 2.85, 'marble', { edge: 'ew', name: 'balcony ledge' });
    B.quarter(-45.4, 0, W, 40, 3.2, 2.9, { y: 2.4, deck: 2.4, mat: 'steel', side: 'conc', dmat: 'conc', name: 'gallery lip' }); 
    // towers round the edges
    B.box(-54, 0, 0, 12, 80, 0, 26, 'glass', { top: 'roof' }); B.box(-20, 41, 0, 58, 14, 0, 22, 'bricktower', { top: 'roof' }); B.box(-20, -41, 0, 58, 14, 0, 18, 'glass2', { top: 'roof' }); B.box(29, 42, 0, 36, 16, 0, 30, 'glass', { top: 'roof' }); B.box(29, -42, 0, 36, 16, 0, 24, 'bricktower', { top: 'roof' });
    // marble benches and pads round the fountain
    for (const s of [-1, 1]) { B.box(-2, s * 18, 0, 20, 1.3, 0, 0.55, 'marble', { edge: 'ns', name: 'long ledge' }); B.box(20.5, s * 9, 0, 1.3, 11, 0, 0.5, 'marble', { edge: 'ew', name: 'street ledge' }); B.prop('palm', -14.6, 0, s * 21, s); B.prop('palm', 15.5, 0, s * 21, s); }
    B.box(-8, 26, 0, 15, 4, 0, 0.32, 'marble2', { edge: 'ns', name: 'stage' }); B.box(7, 26, 0, 9, 4, 0, 0.62, 'marble2', { edge: 'nsew', name: 'stage' });
    B.kicker(-9, -25, E, 4, 3, 1.0, 'steel'); B.box(3.2, -25, 0, 9, 3.4, 0, 1.0, 'marble', { edge: 'ns', name: 'gallery block' }); B.bank(12, -25, W, 3.4, 4.3, 0, 1.0, 'marble2');
    B.quarter(12, 33.6, N, 28, 3, 2.6, { mat: 'steel', side: 'conc', name: 'north lip' }); B.quarter(4, -33.6, S, 40, 3, 2.6, { mat: 'steel', side: 'conc', name: 'south lip' }); 
    // the street: taxis to grind, and an underpass wall to bounce off at the far side
    B.quarter(49, 0, E, 52, 3.4, 3.1, { deck: 2.6, fence: 2.6, mat: 'conc', side: 'conc', dmat: 'conc', name: 'overpass lip' }); B.fence([51.6, 0, 26], [51.6, 0, 34], 4); B.fence([51.6, 0, -34], [51.6, 0, -26], 4);
    B.box(34, 14, 0, 1.9, 4.6, 0.25, 1.25, 'taxi', { edge: 'ew', name: 'taxi', nocap: 1 }); B.prop('taxi', 34, 0, 14, 0); B.box(34, -12, 0, 1.9, 4.6, 0.25, 1.25, 'taxi', { edge: 'ew', name: 'taxi', nocap: 1 }); B.prop('taxi', 34, 0, -12, S);
    B.kicker(34, 5.6, N, 3, 2.6, 0.95, 'ply'); B.kicker(34, -3.6, S, 3, 2.6, 0.95, 'ply');
    B.rail([[26, 0.6, -20], [26, 0.6, -6]], { name: 'kerb rail' }); B.rail([[26, 0.6, 6], [26, 0.6, 20]], { name: 'kerb rail' }); 
    // the food stall awning: a high rail you reach from the south lip
    B.box(23, -26, 0, 7, 4, 0, 2.6, 'stall', { top: 'awning', edge: 'ns', name: 'stall roof' }); B.quarter(18.9, -26, E, 4, 2.9, 2.6, { mat: 'steel', side: 'conc' });
    B.prop('sculpture', 0, -2.4, 0, 0); B.box(0, 0, 0, 1.2, 1.2, -2.4, 0.4, 'marble', { ghost: 0 });
    for (const [x, z] of [[-30, 22], [-30, -22], [16, 12.6], [16, -12.6], [29.4, 27], [29.4, -27]]) B.prop('lamp', x, x < -26 ? 2.4 : 0, z, 0, { neon: 1 });
    B.prop('skyline', 60, 0, 0, W);
    B.pick('L', [[-22, 3.7, 4], [0, 1.7, 18], [0, 2.6, -8.4], [48.6, 5.6, 10], [23, 4.2, -26]], 'letter');
    B.pick('I', [[-45.6, 7.2, -10], [-26.4, 4.1, 14.6], [7, 1.9, 26], [34, 2.6, -12], [3.2, 2.4, -25]], 'poster');
    B.pick('H', [[-36, 4.0, -31]], 'wheel');
    B.gap('ten', 'City Limits', 700, [-31, -25.4, -1.2, 9.2, 2.3, 4], [-21.8, -10, -4, 12, -0.1, 0.9]); B.railGap('kink', 'Last Train', 900, kink, 9.4);
    B.gap('fountain', 'Dry Spell', 700, [-14, -7, -9, 9, -0.6, 1.2], [7, 16, -9, 9, -0.9, 1]); B.gap('taxi', 'No Fare', 450, [32, 36, 7.4, 9.6, 0.6, 2], [32, 36, 16, 26, -0.1, 0.5]); B.gap('taxi2', 'Off Duty', 450, [32, 36, -8, -5.4, 0.6, 2], [32, 36, -26, -13.6, -0.1, 0.5]);
    B.gap('stage', 'Encore', 250, [-15.6, 0.6, 23.8, 28.2, 0.2, 0.9], [2.4, 11.6, 23.8, 28.2, 0.5, 1.4]); B.gap('stall', 'Street Food', 500, [17, 19.6, -28.4, -23.6, 1.8, 3.4], [19, 27, -28.4, -23.6, 2.5, 3]);
    B.bots = [[-40, 4], [-24, 4], [-2, 18], [20.5, 9], [34, 6], [46, 12], [46, -8], [26, -14], [3, -25], [-2, -18], [-20, -16], [-38, -14], [-26.4, -7], [0, 0], [12, 30], [-8, 26], [-22, 24]];
    B.view = { p: [22, 11, -24], t: [-8, 1, 4] };
  }
});

// ---------- 3. Loading Bay: a warehouse full of wooden ramps ----------
LEVELS.push({
  id: 'bay', name: 'Loading Bay', sub: 'Plywood, forklifts and a very tall roll-in', need: 8, song: 2, item: 'Toolboxes',
  goals: [
    { k: 'score', v: 40000, n: 'Score 40,000' }, { k: 'score', v: 130000, n: 'Score 130,000' }, { k: 'score', v: 350000, n: 'Score 350,000' }, { k: 'combo', v: 60000, n: 'Land a 60,000 combo' },
    { k: 'letters', n: 'Collect B-O-A-R-D' }, { k: 'items', v: 5, n: 'Collect 5 toolboxes' }, { k: 'gap', id: 'spine', n: 'Cross the spine (Shift Change)' }, { k: 'grind', v: 4, n: 'Grind for 4 seconds in one go' },
    { k: 'trick', list: ['Handplant', 'Blunt Stall', 'Nose Stall'], v: 2, n: 'Two different lip tricks: Handplant, Blunt, Nose Stall' }, { k: 'hidden', n: 'Find the golden wheel' }],
  build(B) {
    B.w.lim = [-39.8, 39.8, -25.8, 25.8]; B.spawn = { x: -33.5, y: 5, z: 0, h: E }; B.indoor = 1;
    B.floor(-40, -26, 40, 26, 0, 'slab');
    // the hall
    for (const s of [-1, 1]) { B.wall(-40, s * 26.2, 40, s * 26.2, 0, 13, 'corr', 0.4); B.wall(s * 40.2, -26, s * 40.2, 26, 0, 13, 'corr', 0.4); }
    // the roll-in: a tall start with a long slope down the middle
    B.box(-36, 0, 0, 7.6, 12, 0, 5, 'ply2', { top: 'ply' }); { const n = 7, L = 9, w = 12, y = (k) => 5 * (1 - k) * (1 - k) * (1 + 2 * k), dn = (k) => { const s = -5 * 6 * k * (1 - k) / L, l = Math.hypot(1, s); return [-s / l, 1 / l, 0]; }; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, A = -32.2 + a * L, C = -32.2 + b * L, na = dn(a), nb = dn(b); B.face('ply', [[A, y(a), -w / 2], [A, y(a), w / 2], [C, y(b), w / 2], [C, y(b), -w / 2]], [0, 1, 0], { ns: [na, na, nb, nb], uv: [[0, A], [w, A], [w, C], [0, C]] }); for (const s of [-1, 1]) B.face('ply2', [[A, 0, s * w / 2], [C, 0, s * w / 2], [C, y(b), s * w / 2], [A, y(a), s * w / 2]], [0, 0, s]); } }
    B.bank(-36, -13.2, N, 6, 7.2, 0, 5, 'ply'); 
    // big wooden box at the bottom, with a rail straight over
    B.kicker(-15.6, 0, E, 8, 3.2, 1.35, 'ply'); B.box(-8.7, 0, 0, 6, 8, 0, 1.35, 'ply2', { top: 'ply', edge: 'ns' }); B.bank(-1.6, 0, W, 8, 4.1, 0, 1.35, 'ply'); const conv = B.rail([[-13.4, 2.0, -2.2], [-5.7, 2.0, -2.2], [-0.8, 0.6, -2.2]], { name: 'conveyor rail', y0: (a) => a.x < -12.4 ? 1.1 : a.x < -5.7 ? 1.35 : Math.max(0, 1.35 - (a.x + 5.7) * 0.33) });
    // the spine: two quarters back to back, and a quarter to face each
    B.quarter(16, -4, E, 26, 2.9, 2.5, { spine: 1, name: 'spine' }); B.quarter(16.04, -4, W, 26, 2.9, 2.5, { spine: 1, name: 'spine' });
    B.quarter(36.4, 0, E, 52, 3.3, 3.1, { deck: 3.4, mat: 'ply', name: 'east lip' });
    // a mini halfpipe across the south wall, and a tall wall quarter on the north
    B.quarter(-4, -24.2, S, 34, 3.4, 3.2, { deck: 1.6, mat: 'ply', name: 'south lip' }); B.quarter(-14, 23.6, N, 30, 3.6, 3.5, { deck: 2.2, mat: 'ply', name: 'north lip' });
    // crates, pallets, a loading dock with a ledge, shelves with a high beam
    B.box(12, 21, 0, 16, 9.6, 0, 1.3, 'conc', { edge: 'sew', name: 'dock edge', top: 'slab' }); B.bank(12, 11.2, N, 7, 5, 0, 1.3, 'ply'); B.bank(-0.6, 20.4, E, 5, 4.6, 0, 1.3, 'ply'); B.rail([[8, 1.95, 22.4], [18, 1.95, 22.4]], { name: 'dock rail', y0: 1.3 });
    B.box(-20, 13, 0, 9, 1.3, 0, 0.6, 'crate', { edge: 'ns', name: 'pallets' }); B.box(-8, 13, 0, 9, 1.3, 0, 0.6, 'crate', { edge: 'ns', name: 'pallets' }); B.box(-22, -13.6, 0, 11, 1.3, 0, 0.55, 'crate', { edge: 'ns', name: 'pallets' }); B.rail([[-12, 0.6, -13.6], [4, 0.6, -13.6]], { name: 'pipe rack' });
    B.rail([[-31, 4.3, 16], [-20, 4.3, 13], [-4, 4.3, 13], [6, 3.4, 13]], { name: 'High Voltage', posts: false }); B.prop('cables', -12, 0, 13, 0);
    B.kicker(28.4, 19, W, 4, 3, 1.1, 'ply'); 
    B.prop('forklift', 29.5, 0, 12.5, -0.6); B.box(29.5, 12.5, -0.6, 1.5, 2.6, 0, 1.3, 'dark', { ghost: 1 }); B.prop('shelves', 0, 0, 0, 0); 
    B.prop('crates', -36.5, 0, 19, 0); B.box(-36.5, 19.5, 0, 6, 9, 0, 2.6, 'crate', { edge: 'es' }); B.box(-37.5, 21.5, 0, 4, 5, 2.6, 4.6, 'crate'); B.box(-34.5, -22, 0, 9, 6, 0, 2.2, 'crate', { edge: 'en' });
    for (const x of [-24, -8, 8, 24]) B.lights.push([x, 11.4, 0]);
    B.prop('trusses', 0, 0, 0, 0); B.prop('banner', 40, 8, 0, W);
    B.pick('L', [[-21, 2.9, 0], [16, 5.4, 2], [-4, 6.0, -24.2], [13, 3.3, 22.4], [-12, 5.6, 13]], 'letter');
    B.pick('I', [[-9, 2.6, 2.4], [36.6, 6, -14], [-4, 1.9, -13.6], [-36.4, 6.0, 4.5], [-14, 6.6, 23.4]], 'tool');
    B.pick('H', [[-37.4, 5.8, 21.8]], 'wheel');
    B.gap('spine', 'Shift Change', 500, [15, 17, -18, 10, 2, 3.4], [15, 19, -18, 10, 0, 2.6]); B.w.gaps[B.w.gaps.length - 1].cross = 16.02;
    B.gap('kick', 'Express Delivery', 400, [-13, -12, -5, 5, 0.9, 2.4], [-5.8, 6, -5, 5, -0.1, 1.45]); B.gap('dock', 'Return to Sender', 450, [19.4, 26, 16, 24, 0.5, 2], [4, 20.2, 16.2, 26, 1.2, 2.2]); B.gap('wire', 'High Voltage', 900, [-29.4, 2, 21, 25, 3.2, 6], [-31, 7, 12, 17, 3.2, 4.6]);
    B.railGap('conv', 'Conveyor Belt', 500, conv, 10);
    B.bots = [[-34, 0], [-20, 0], [-8, 0], [6, 0], [14, -4], [20, -6], [34, -6], [34, 10], [20, 14], [12, 20], [-8, 13], [-20, 13], [-14, 21], [-22, -13.6], [-4, -13.6], [-4, -22], [8, -18], [-12, 6]];
    B.view = { p: [26, 9, 17], t: [-12, 1.5, -3] };
  }
});

// ---------- 4. Overlook Park: bowls and a snake run above the bay ----------
LEVELS.push({
  id: 'park', name: 'Overlook Park', sub: 'Two bowls, a snake run and a vert ramp above the bay', need: 15, song: 3, item: 'Runaway kites',
  goals: [
    { k: 'score', v: 60000, n: 'Score 60,000' }, { k: 'score', v: 200000, n: 'Score 200,000' }, { k: 'score', v: 500000, n: 'Score 500,000' }, { k: 'combo', v: 100000, n: 'Land a 100,000 combo' },
    { k: 'letters', n: 'Collect B-O-A-R-D' }, { k: 'items', v: 5, n: 'Catch 5 runaway kites' }, { k: 'gap', id: 'bowls', n: 'Jump from bowl to bowl (Island Hop)' }, { k: 'spin', v: 720, n: 'Land a 720' },
    { k: 'special', v: 2, n: 'Land two signature tricks in one run' }, { k: 'hidden', n: 'Find the golden wheel' }],
  build(B) {
    B.w.lim = [-51.8, 51.8, -35.8, 35.8]; B.spawn = { x: -44, y: 0, z: 0, h: E };
    // ground: the park slab with three holes in it (big bowl, small bowl, snake run)
    B.floor(-52, -36, -38, 36, 0, 'conc'); B.floor(-38, 22, 52, 36, 0, 'conc'); B.floor(-38, -36, 52, -22, 0, 'conc'); B.floor(20, -22, 52, 22, 0, 'conc'); B.floor(-10, -22, -8, 22, 0, 'conc'); B.floor(-38, 14, -10, 22, 0, 'conc'); B.floor(-38, -22, -10, -14, 0, 'conc');
    B.bowl(-24, 0, 24, 22, 7.5, 3.2, 3.0, 0, 28, 28, 'poolb', 'conc', { name: 'big bowl' });
    B.bowl(6, 7, 18, 18, 8.9, 2.6, 2.2, 0, 28, 30, 'poolc', 'conc', { name: 'round bowl', n: 8 });
    B.floor(-8, -22, 20, -8, 0, 'conc'); 
    // the vert ramp at the east end
    B.quarter(34, 0, W, 22, 4, 4, { y: 0, deck: 0.01, mat: 'ply', name: 'vert lip' }); B.box(32.6, 0, 0, 2.8, 22, 0, 4, 'ply2', { top: 'ply' }); B.quarter(50, 0, E, 22, 4, 4, { deck: 2.6, fence: 2, mat: 'ply', name: 'vert lip' });
    B.bank(26.6, 0, E, 5, 4.6, 0, 4, 'conc');
    // the snake run along the south: a low wave of transitions either side
    { const P = [], M = [], n = 40; for (let i = 0; i <= n; i++) { const x = -36 + i * 1.75, z = -33 + Math.sin(i * 0.36) * 1.6, d = Math.cos(i * 0.36) * 1.6 * 0.36 / 1.75, l = Math.hypot(1, d); P.push([x, z]); M.push([-d / l, 1 / l]); } B.sweep(P, M, 2.6, 2.0, 0, 'poolb', { name: 'snake lip', side: 'conc' }); }
    B.fence([-52, 0, -36], [52, 0, -36], 3.2);
    // the street corner in the north
    B.quarter(-20, 34.6, N, 40, 3.2, 2.9, { mat: 'conc', side: 'conc', name: 'north lip' }); B.fence([-52, 0, 36], [52, 0, 36], 3.2); B.fence([-52, 0, 36], [-52, 0, 18], 3.2); B.fence([-52, 0, -18], [-52, 0, -36], 3.2); B.quarter(-50.4, 0, W, 34, 3.2, 2.9, { mat: 'conc', side: 'conc', deck: 1.6, dmat: 'conc', name: 'west lip' });
    B.fence([52, 0, 36], [52, 0, 11], 3.2); B.fence([52, 0, -36], [52, 0, -11], 3.2);
    B.pyramid(34, 24, 0, 9, 4, 3, 1.2, 'conc', 'conc'); B.rail([[29.8, 1.75, 24], [38.2, 1.75, 24]], { name: 'summit rail', y0: 1.2 }); B.box(8, 27, 0, 16, 1.4, 0, 0.55, 'marble', { edge: 'ns', name: 'park ledge' }); B.box(17, 32, 0, 12, 3.2, 0, 0.3, 'conc', { edge: 'ns', name: 'park pad' }); B.rail([[-14, 0.6, 18], [-2, 0.6, 23.4], [2, 0.6, 24]], { name: 'S rail' }); B.rail([[-34, 0.6, 19], [-19, 0.6, 19]], { name: 'garden rail' });
    B.kicker(30, -16, W, 5, 3.4, 1.3, 'ply'); B.bank(14.4, -16, E, 5, 4, 0, 1.2, 'ply'); B.box(20.0, -16, 0, 3.2, 5, 0, 1.2, 'ply2', { top: 'ply', edge: 'ns' }); B.rail([[6, 0.6, -16], [-10, 0.6, -16]], { name: 'overlook rail' }); B.box(-22, -18, 0, 14, 1.3, 0, 0.5, 'marble', { edge: 'ns', name: 'overlook ledge' });
    B.rail([[-38.6, 0.7, 13.4], [-41, 0.7, 6], [-41, 0.7, -6], [-38.6, 0.7, -13.4]], { name: 'horseshoe rail' });
    for (const [x, z, s] of [[-58, -30, 1.5], [-60, -8, 1.3], [-58, 14, 1.6], [-56, 34, 1.4], [-40, 43, 1.5], [-22, 44, 1.2], [-4, 43, 1.6], [14, 44, 1.3], [32, 43, 1.5], [48, 44, 1.3], [60, 30, 1.4]]) B.prop('tree', x, 0, z, x, { s });
    for (const [x, z] of [[-9, 20.6], [-9, -20.4], [23, 18]]) { B.box(x, z, 0, 1.8, 1.8, 0, 0.45, 'brick', { top: 'soil', edge: 'nsew' }); B.prop('palm', x, 0.4, z, x); }
    for (const [x, z] of [[-39.5, 21], [21.5, -21], [22, 34], [42, 14.6]]) B.prop('lamp', x, 0, z, 0); B.prop('bay', 0, 0, -36, 0); B.bench(28, 33.6, E, 4); B.bench(40, 33.6, E, 4); B.prop('kiosk', 46, 0, 30, W); B.box(46, 31, 0, 5, 4, 0, 2.8, 'stall', { ghost: 1, edge: 'sw' });
    B.pick('L', [[-24, 2.0, 11.4], [6, 1.9, -2], [34, 3.2, 24], [49.8, 7.4, 4], [0, 4.1, -32.6]], 'letter');
    B.pick('I', [[-9.2, 2.6, 4], [-36, 2.0, 0], [-49.9, 5.6, -8], [-20, 5.8, 34.3], [34.2, 7.0, -6]], 'kite');
    B.pick('H', [[46, 4.4, 30.6]], 'wheel');
    B.gap('bowls', 'Island Hop', 900, [-14, -10.5, -10, 12, -0.4, 1.2], [-4.5, 4, -4, 17, -2.4, 0.4]); B.gap('bowls2', 'Island Hop Back', 900, [-5, -2, -4, 17, -0.4, 1.2], [-20, -11.4, -11, 11, -3.1, 0.4]);
    B.gap('kick', 'Sea Breeze', 400, [26, 27.4, -19, -13, 0.9, 2.2], [12, 21.8, -19, -13, 0, 1.4]); B.railGap('shoe', 'Lucky Horseshoe', 700, B.w.rails.findIndex((r) => r.name === 'horseshoe rail'), 18); B.railGap('snake', 'Snake Charmer', 1200, B.w.rails.findIndex((r) => r.name === 'snake lip'), 24); B.gap('vert', 'Top Deck', 500, [33, 35, -11, 11, 3.6, 5], [31, 33.9, -11, 11, 3.8, 4.4]);
    B.bots = [[-46, 0], [-40, -10], [-24, -8], [-24, 8], [-12, 2], [6, -1], [6, 15], [8, 27], [17, 32], [34, 24], [42, 4], [42, -6], [36, -20], [18, -16], [0, -16], [6, -30], [-14, -30], [-22, -18], [-26, 19], [-20, 32]];
    B.view = { p: [-46, 10, -22], t: [0, 0, 6] };
  }
});
// a tiny flat yard with one of everything, for the lesson
CC.LESSON = { id: 'lesson', name: 'First Lesson', sub: 'Learn the basics', need: 0, song: 0, goals: [], item: '', build(B) {
  B.w.lim = [-35.7, 35.7, -15.7, 15.7]; B.spawn = { x: -20, y: 0, z: 0, h: E }; B.floor(-36, -16, 36, 16, 0, 'conc'); B.quarter(-33, 0, W, 30, 3.1, 2.8, { deck: 3, fence: 2.2, name: 'lip' }); B.quarter(33, 0, E, 30, 3.1, 2.8, { deck: 3, fence: 2.2, name: 'lip' });
  B.fence([-36, 0, 16], [36, 0, 16], 3); B.fence([-36, 0, -16], [36, 0, -16], 3); for (const z of [-7, 0, 7]) B.rail([[-7, 0.5, z], [9, 0.5, z]], { name: 'practice rail' });
  for (const s of [-1, 1]) { for (const x of [-28, -10, 8, 26]) B.prop('tree', x, 0, s * 23, x, { s: 1.3 }); B.prop('lamp', s * 22, 0, 14.6, 0); } B.bots = [[-30, 0], [0, 0], [30, 0]]; B.view = { p: [-20, 6, -9], t: [0, 1, 0] };
} };
const cache = {};
CC.buildLevel = (L, fresh) => { if (!fresh && cache[L.id]) return cache[L.id]; const B = new Builder(); L.build(B); B.w.spawn = B.spawn; B.w.done(); B.id = L.id; if (!fresh) cache[L.id] = B; return B; };
if (typeof module !== 'undefined' && module.exports) module.exports = CC;
})(typeof window !== 'undefined' ? window : globalThis);
