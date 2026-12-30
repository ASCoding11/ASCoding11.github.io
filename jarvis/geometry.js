// Turns a part description (plain data) into a real solid. No drawing happens here, so
// it runs the same in the browser and in the tests. Units are millimetres and degrees; Z is up.

export const MATERIALS = {
  steel: { color: '#a9b1b8', metal: 1, rough: 0.34, density: 7.85 },
  stainless: { color: '#c9ced2', metal: 1, rough: 0.22, density: 8.0 },
  aluminum: { color: '#d3d7da', metal: 1, rough: 0.42, density: 2.7 },
  'cast iron': { color: '#565b60', metal: 0.85, rough: 0.68, density: 7.2 },
  titanium: { color: '#9a948c', metal: 1, rough: 0.4, density: 4.43 },
  brass: { color: '#d9b04a', metal: 1, rough: 0.28, density: 8.5 },
  copper: { color: '#cf7a4e', metal: 1, rough: 0.3, density: 8.96 },
  bronze: { color: '#b08147', metal: 1, rough: 0.36, density: 8.8 },
  gold: { color: '#f0c04a', metal: 1, rough: 0.2, density: 19.3 },
  plastic: { color: '#e4e0d5', metal: 0, rough: 0.5, density: 1.05 },
  nylon: { color: '#efece2', metal: 0, rough: 0.62, density: 1.14 },
  rubber: { color: '#2b2c2e', metal: 0, rough: 0.92, density: 1.2 },
  'carbon fiber': { color: '#33373b', metal: 0.3, rough: 0.38, density: 1.6 },
  wood: { color: '#b98a56', metal: 0, rough: 0.8, density: 0.7 },
  glass: { color: '#cfe6e6', metal: 0, rough: 0.05, density: 2.5, opacity: 0.35 },
  concrete: { color: '#a5a39c', metal: 0, rough: 0.95, density: 2.4 },
  ceramic: { color: '#f1efe9', metal: 0, rough: 0.25, density: 3.9 },
};
const ALIASES = { aluminium: 'aluminum', iron: 'cast iron', 'stainless steel': 'stainless', abs: 'plastic', pla: 'plastic', carbon: 'carbon fiber', metal: 'steel' };
export function material(name) {
  const key = String(name || 'steel').toLowerCase().replace(/[_-]/g, ' ').trim();
  return MATERIALS[key] || MATERIALS[ALIASES[key]] || MATERIALS.steel;
}

const LIMITS = { nodes: 600, copies: 400, tris: 250000, size: 1e6 };
const rad = (d) => (d * Math.PI) / 180;

function num(v, what, { min = -LIMITS.size, max = LIMITS.size, fallback } = {}) {
  if (v === undefined || v === null) {
    if (fallback !== undefined) return fallback;
    throw new Error(`missing "${what}"`);
  }
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`"${what}" is not a number`);
  if (n < min || n > max) throw new Error(`"${what}" is ${n}, but must be between ${min} and ${max}`);
  return n;
}
const pos = (v, what, fallback) => num(v, what, { min: 1e-4, fallback });
function vec(v, what, n = 3) {
  if (!Array.isArray(v) || v.length !== n) throw new Error(`"${what}" must be ${n} numbers`);
  return v.map((x, i) => num(x, `${what}[${i}]`));
}
// Accept a radius or a diameter for anything round.
function radius(s, r, d, what) {
  if (s[r] !== undefined) return pos(s[r], r);
  if (s[d] !== undefined) return pos(s[d], d) / 2;
  throw new Error(`${what} needs "${d}" (diameter)`);
}

function gearPolygon(teeth, module, { grow = 0, pressure = 20 } = {}) {
  const a = rad(pressure), rp = (module * teeth) / 2, rb = rp * Math.cos(a);
  const ra = rp + module + grow, rr = Math.max(rp - 1.25 * module, module * 0.5);
  const inv = (x) => Math.tan(x) - x;
  const half = (r) => Math.PI / (2 * teeth) + inv(a) - inv(Math.acos(Math.min(1, rb / r)));
  const start = Math.max(rb, rr), pts = [];
  for (let t = 0; t < teeth; t++) {
    const mid = (2 * Math.PI * t) / teeth, flank = [];
    for (let i = 0; i <= 6; i++) {
      const r = start + ((ra - start) * i) / 6;
      flank.push([r, Math.max(half(r), 0.004)]);
    }
    if (rr < start) flank.unshift([rr, flank[0][1]]);
    for (const [r, h] of flank) pts.push([r * Math.cos(mid - h), r * Math.sin(mid - h)]);
    for (const [r, h] of flank.reverse()) pts.push([r * Math.cos(mid + h), r * Math.sin(mid + h)]);
  }
  return pts;
}

function smoothPath(points, closed) {
  if (points.length < 3) return points;
  const out = [], n = points.length, at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 10; k++) {
      const t = k / 10;
      out.push([0, 1, 2].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3)));
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(...a);
const unit = (a) => { const l = len(a); return l < 1e-9 ? [0, 0, 1] : mul(a, 1 / l); };

// A round bar following a path, closed at both ends.
function sweep(M, path, r, seg = 20) {
  const clean = path.filter((p, i) => !i || len(sub(p, path[i - 1])) > 1e-6);
  if (clean.length < 2) throw new Error('a pipe path needs at least 2 different points');
  const verts = [], tris = [], n = clean.length;
  let t = unit(sub(clean[1], clean[0])), u = unit(cross(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
  for (let i = 0; i < n; i++) {
    const before = i ? unit(sub(clean[i], clean[i - 1])) : null, after = i < n - 1 ? unit(sub(clean[i + 1], clean[i])) : null;
    t = before && after ? unit(add(before, after)) : before || after;
    u = unit(sub(u, mul(t, dot(u, t))));
    const v = cross(t, u);
    // Widen at corners so the bar keeps its thickness (mitre), within reason.
    const mitre = before ? Math.min(2, 1 / Math.max(0.5, dot(before, t))) : 1;
    for (let k = 0; k < seg; k++) {
      const a = (2 * Math.PI * k) / seg;
      verts.push(...add(clean[i], add(mul(u, r * mitre * Math.cos(a)), mul(v, r * Math.sin(a)))));
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) {
    const a = i * seg + k, b = i * seg + ((k + 1) % seg), c = a + seg, d = b + seg;
    tris.push(a, b, d, a, d, c);
  }
  const s = verts.length / 3, e = s + 1, end = (n - 1) * seg;
  verts.push(...clean[0], ...clean[n - 1]);
  for (let k = 0; k < seg; k++) { const q = (k + 1) % seg; tris.push(s, q, k, e, end + k, end + q); }
  return new M.Manifold(new M.Mesh({ numProp: 3, vertProperties: new Float32Array(verts), triVerts: new Uint32Array(tris) }));
}

export function buildSolid(M, spec) {
  const { Manifold, CrossSection } = M;
  const trash = [];
  const keep = (x) => { trash.push(x); return x; };
  let nodes = 0;
  const q = { minAngle: 5, minEdgeLength: 0.35 };

  const section = (points, what = 'points') => {
    if (!Array.isArray(points) || points.length < 3) throw new Error(`"${what}" needs at least 3 [x,y] points`);
    const pts = points.map((p) => vec(p, what, 2));
    const area = pts.reduce((a, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return a + x * v - u * y; }, 0);
    return keep(new CrossSection([area < 0 ? pts.reverse() : pts])); // outlines must run anticlockwise
  };
  const list = (v, what) => {
    const items = (Array.isArray(v) ? v : [v]).filter(Boolean);
    if (!items.length) throw new Error(`"${what}" is empty`);
    return items.map(make);
  };
  const cyl = (h, r1, r2 = r1) => keep(Manifold.cylinder(h, r1, r2, q, true));
  const plate = (cs, s) => {
    const h = pos(s.h, 'h'), twist = num(s.twist, 'twist', { fallback: 0, min: -36000, max: 36000 });
    return keep(Manifold.extrude(cs, h, twist ? Math.min(400, Math.ceil(Math.abs(twist) / 6)) : 0, twist, num(s.taper, 'taper', { fallback: 1, min: 0, max: 20 }), true));
  };
  const hexagon = (flats, h) => {
    const r = flats / Math.sqrt(3);
    return plate(section([...Array(6)].map((_, i) => [r * Math.cos((i * Math.PI) / 3), r * Math.sin((i * Math.PI) / 3)])), { h });
  };
  const bore = (solid, s, h) => (s.bore ? keep(solid.subtract(cyl(h * 2 + 1, pos(s.bore, 'bore') / 2))) : solid);

  const shapes = {
    box(s) {
      const [x, y, z] = vec(s.size, 'size').map((v, i) => pos(v, `size[${i}]`));
      if (s.soft) {
        const r = Math.min(pos(s.soft, 'soft'), Math.min(x, y, z) / 2 - 1e-3);
        const ball = keep(Manifold.sphere(r, 24)), corners = [];
        for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) corners.push(keep(ball.translate([i * (x / 2 - r), j * (y / 2 - r), k * (z / 2 - r)])));
        return keep(Manifold.hull(corners));
      }
      if (s.round) {
        const r = Math.min(pos(s.round, 'round'), Math.min(x, y) / 2 - 1e-3);
        const inner = keep(CrossSection.square([x - 2 * r, y - 2 * r], true));
        return plate(keep(inner.offset(r, 'Round', 2, 48)), { h: z });
      }
      return keep(Manifold.cube([x, y, z], true));
    },
    cylinder(s) { return bore(cyl(pos(s.h, 'h'), radius(s, 'r', 'd', 'a cylinder')), s, s.h); },
    cone(s) {
      const top = s.d2 !== undefined ? num(s.d2, 'd2', { min: 0 }) / 2 : num(s.r2, 'r2', { min: 0, fallback: 0 });
      return bore(cyl(pos(s.h, 'h'), radius(s, 'r', 'd', 'a cone'), top), s, s.h);
    },
    tube(s) {
      const h = pos(s.h, 'h'), o = radius(s, 'r', 'od', 'a tube'), i = radius(s, 'ri', 'id', 'a tube');
      if (i >= o) throw new Error('a tube needs "id" smaller than "od"');
      return keep(cyl(h, o).subtract(cyl(h + 1, i)));
    },
    sphere(s) { return keep(Manifold.sphere(radius(s, 'r', 'd', 'a sphere'), q)); },
    torus(s) {
      const R = radius(s, 'R', 'D', 'a torus'), r = radius(s, 'r', 'd', 'a torus');
      if (r >= R) throw new Error('a torus needs "d" (ring thickness) smaller than "D"');
      return keep(Manifold.revolve(keep(keep(CrossSection.circle(r, q)).translate([R, 0])), q));
    },
    extrude(s) {
      let cs = section(s.points);
      for (const hole of s.holes || []) {
        const c = Array.isArray(hole) ? section(hole, 'holes') : keep(keep(CrossSection.circle(radius(hole, 'r', 'd', 'a hole'), q)).translate(vec(hole.at || [0, 0], 'hole.at', 2)));
        cs = keep(cs.subtract(c));
      }
      return plate(cs, s);
    },
    revolve(s) { return keep(Manifold.revolve(section(s.points), q, num(s.angle, 'angle', { fallback: 360, min: 1, max: 360 }))); },
    gear(s) {
      const z = Math.round(num(s.teeth, 'teeth', { min: 5, max: 300 })), m = pos(s.module, 'module', 1), h = pos(s.h, 'h');
      const twist = s.helix ? (h * Math.tan(rad(num(s.helix, 'helix', { min: -60, max: 60 }))) / ((m * z) / 2)) * (180 / Math.PI) : 0;
      return bore(plate(section(gearPolygon(z, m)), { h, twist, taper: s.taper }), s, h);
    },
    ring_gear(s) {
      const z = Math.round(num(s.teeth, 'teeth', { min: 12, max: 300 })), m = pos(s.module, 'module', 1), h = pos(s.h, 'h');
      const od = pos(s.od, 'od', m * (z + 6));
      if (od <= m * (z + 2.5)) throw new Error(`a ring gear with ${z} teeth of module ${m} needs "od" above ${m * (z + 2.5)}`);
      return keep(cyl(h, od / 2).subtract(plate(section(gearPolygon(z, m, { grow: 0.25 * m })), { h: h + 1 })));
    },
    bolt(s) {
      const d = pos(s.d, 'd'), L = pos(s.length ?? s.h, 'length'), p = pos(s.pitch, 'pitch', Math.max(0.35, d * 0.16)), depth = p * 0.5;
      const turns = Math.min(L / p, s.pitch ? 60 : 24), cs = keep(keep(CrossSection.circle(d / 2 - depth / 2, 18)).translate([depth / 2, 0]));
      const shank = keep(Manifold.extrude(cs, L, Math.ceil(turns * 12), 360 * turns, 1, true));
      const hh = d * 0.65, head = s.head === 'socket' ? keep(cyl(d, d * 0.75).subtract(keep(hexagon(d * 0.8, d).translate([0, 0, d * 0.5])))) : hexagon(d * 1.6, hh);
      return keep(shank.add(keep(head.translate([0, 0, L / 2 + (s.head === 'socket' ? d : hh) / 2 - 0.01]))));
    },
    nut(s) { const d = pos(s.d, 'd'), h = pos(s.h, 'h', d * 0.8); return keep(hexagon(d * 1.6, h).subtract(cyl(h + 1, d / 2))); },
    spring(s) {
      const R = radius(s, 'R', 'D', 'a spring'), wire = pos(s.wire, 'wire'), turns = num(s.turns, 'turns', { min: 0.5, max: 60 }), h = pos(s.h, 'h');
      const n = Math.ceil(turns * 28), path = [...Array(n + 1)].map((_, i) => [R * Math.cos((i / 28) * 2 * Math.PI), R * Math.sin((i / 28) * 2 * Math.PI), (h - wire) * (i / n - 0.5)]);
      return keep(sweep(M, path, wire / 2, 14));
    },
    pipe(s) {
      if (!Array.isArray(s.path)) throw new Error('a pipe needs "path": [[x,y,z], ...]');
      const raw = s.path.map((p) => vec(p, 'path')), path = s.smooth === false ? raw : smoothPath(raw), r = radius(s, 'r', 'd', 'a pipe');
      const solid = keep(sweep(M, path, r));
      if (!s.id) return solid;
      const i = pos(s.id, 'id') / 2;
      if (i >= r) throw new Error('a pipe needs "id" smaller than "d"');
      const a = unit(sub(path[0], path[1])), b = unit(sub(path[path.length - 1], path[path.length - 2]));
      return keep(solid.subtract(keep(sweep(M, [add(path[0], a), ...path, add(path[path.length - 1], b)], i))));
    },
    union(s) { return keep(Manifold.union(list(s.of, 'of'))); },
    subtract(s) { return keep(Manifold.difference([...list(s.from, 'from'), ...list(s.cut, 'cut')])); },
    intersect(s) { return keep(Manifold.intersection(list(s.of, 'of'))); },
    hull(s) { return keep(Manifold.hull(list(s.of, 'of'))); },
  };

  function place(solid, s) {
    if (s.pattern) {
      const p = s.pattern, n = Math.round(num(p.count, 'pattern.count', { min: 1, max: LIMITS.copies })), copies = [];
      const start = s.at || s.rot ? pose(solid, s) : solid;
      for (let i = 0; i < n; i++) {
        if (p.step) copies.push(keep(start.translate(mul(vec(p.step, 'pattern.step'), i))));
        else {
          const a = (num(p.angle, 'pattern.angle', { fallback: 360 }) * i) / n;
          copies.push(keep(start.rotate({ x: [a, 0, 0], y: [0, a, 0] }[p.axis] || [0, 0, a])));
        }
      }
      return keep(Manifold.union(copies));
    }
    return pose(solid, s);
  }
  function pose(solid, s) {
    let out = solid;
    if (s.mirror) out = keep(out.mirror({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[s.mirror] || [1, 0, 0]));
    if (s.rot) out = keep(out.rotate(vec(s.rot, 'rot')));
    if (s.at) out = keep(out.translate(vec(s.at, 'at')));
    return out;
  }
  function make(s) {
    if (!s || typeof s !== 'object') throw new Error('a shape must be an object');
    if (++nodes > LIMITS.nodes) throw new Error('this part is too complicated; split it into several parts');
    const fn = Object.hasOwn(shapes, s.type) && shapes[s.type];
    if (!fn) throw new Error(`unknown shape "${s.type}". Use one of: ${Object.keys(shapes).join(', ')}`);
    return place(fn(s), s);
  }

  let result;
  try {
    result = place(make(spec.shape), { at: spec.at, rot: spec.rot });
    if (result.status() !== 'NoError') throw new Error(`the shape is not solid (${result.status()})`);
    if (result.isEmpty()) throw new Error('nothing is left of this shape after the cuts');
    if (result.numTri() > LIMITS.tris) throw new Error('this part is too detailed; simplify it');
    trash.splice(trash.indexOf(result), 1);
    return result;
  } finally {
    for (const t of new Set(trash)) if (t !== result) t.delete();
  }
}

export function measure(solid, materialName) {
  const { min, max } = solid.boundingBox(), volume = solid.volume();
  return { min: [...min], max: [...max], size: max.map((v, i) => v - min[i]), volume, grams: (volume / 1000) * material(materialName).density };
}

// Where each part goes in the exploded view. `parts` is [{id, min, max, explode?}].
export function explodeOffsets(parts) {
  const out = {};
  if (parts.length < 2) { for (const p of parts) out[p.id] = [0, 0, 0]; return out; }
  const lo = [0, 1, 2].map((i) => Math.min(...parts.map((p) => p.min[i]))), hi = [0, 1, 2].map((i) => Math.max(...parts.map((p) => p.max[i])));
  const centre = mul(add(lo, hi), 0.5), size = len(sub(hi, lo));
  const inside = (a, b) => a !== b && [0, 1, 2].every((i) => a.min[i] >= b.min[i] - 1e-3 * size && a.max[i] <= b.max[i] + 1e-3 * size);
  const told = (p) => Array.isArray(p.explode) && p.explode.length === 3 && p.explode.every(Number.isFinite), some = parts.some((p) => told(p) && len(p.explode) > 0);
  let flip = 1;
  for (const p of parts) {
    if (some && told(p)) { // [0, 0, 0] is the part that stays put, unless they all say that
      const l = len(p.explode) || 1; out[p.id] = mul(p.explode, Math.min(1, (1.5 * size) / l)); continue;
    }
    const c = mul(add(p.min, p.max), 0.5), dir = sub(c, centre), ext = sub(p.max, p.min), shell = parts.find((o) => inside(p, o));
    if (shell || len(dir) < 0.05 * size) {
      // Buried or dead-centre parts slide out along their long axis instead of staying hidden.
      if (!shell && !parts.some((o) => o !== p && len(sub(mul(add(o.min, o.max), 0.5), c)) < 0.05 * size)) { out[p.id] = [0, 0, 0]; continue; }
      if (!shell && parts.some((o) => inside(o, p))) { out[p.id] = [0, 0, 0]; continue; }
      const longest = Math.max(...ext), axis = ext[2] > longest * 0.8 ? 2 : ext.indexOf(longest);
      const host = shell || { min: lo, max: hi }, sign = Math.abs(dir[axis]) > 0.05 * size ? Math.sign(dir[axis]) : (flip = -flip);
      const o = [0, 0, 0]; o[axis] = sign * ((host.max[axis] - host.min[axis]) / 2 + ext[axis] / 2 + 0.12 * size); out[p.id] = o;
    } else out[p.id] = mul(dir, 1.15);
  }
  return out;
}

export function stl(solids) {
  const meshes = solids.map((s) => s.getMesh()), n = meshes.reduce((a, m) => a + m.triVerts.length / 3, 0);
  const buf = new ArrayBuffer(84 + 50 * n), v = new DataView(buf); v.setUint32(80, n, true);
  let o = 84;
  for (const m of meshes) for (let t = 0; t < m.triVerts.length; t += 3) {
    const p = [0, 1, 2].map((k) => { const i = m.triVerts[t + k] * m.numProp; return [m.vertProperties[i], m.vertProperties[i + 1], m.vertProperties[i + 2]]; });
    for (const row of [unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))), ...p]) for (const x of row) { v.setFloat32(o, x, true); o += 4; }
    o += 2;
  }
  return buf;
}
