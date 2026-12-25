/* WWII: Frontline: collision, ray casts and paths. The world is flat ground plus boxes written by hand next to each
   prop: axis-aligned, or turned with the prop (ob: an oriented box, see colR in geo.js, tested in its own frame). The
   same boxes stop the player and soldiers, stop bullets and sight lines, and mark the cells of the path grid as
   blocked. */
(function () {
  'use strict';
  const MO = window.MO, P = MO.phys = {};
  const CELL = 4, HALF = 104, GN = Math.ceil(HALF * 2 / CELL);
  let boxes = [], grid = [];
  P.reset = () => { boxes = P.boxes = []; grid = new Array(GN * GN); P.nav = null; P.via = null; };
  const ci = (v) => MO.clamp(Math.floor((v + HALF) / CELL), 0, GN - 1);
  /* (x, z) in a turned box's own frame (LP.x across it, LP.z along it); to turn back: x = ox + oc * lx + os * lz,
     z = oz - os * lx + oc * lz */
  const LP = { x: 0, z: 0 };
  const toL = (b, x, z) => { const dx = x - b.ox, dz = z - b.oz; LP.x = b.oc * dx - b.os * dz; LP.z = b.os * dx + b.oc * dz; return LP; };
  /* is (x, z) within r of the box's footprint (r 0: inside it) */
  const over = (b, x, z, r) => { if (!(x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r)) return false; if (!b.ob) return true;
    toL(b, x, z); return LP.x > -b.hx - r && LP.x < b.hx + r && LP.z > -b.hz - r && LP.z < b.hz + r; };
  P.over = over;
  P.add = (list) => { for (const b of list) { b.id = boxes.length; boxes.push(b);
    for (let j = ci(b.minZ); j <= ci(b.maxZ); j++) for (let i = ci(b.minX); i <= ci(b.maxX); i++) (grid[j * GN + i] = grid[j * GN + i] || []).push(b); } };
  P.remove = (b) => { b.dead = true; };
  /* a box that moves (a tank's hull): out of the grid cells it covered, new bounds, into the cells it covers now. It keeps
     its id, so a vehicle carries its colliders along without leaving a trail of dead boxes in the cells behind it */
  P.moveBox = (b, minX, maxX, minZ, maxZ) => {
    for (let j = ci(b.minZ); j <= ci(b.maxZ); j++) for (let i = ci(b.minX); i <= ci(b.maxX); i++) { const L = grid[j * GN + i]; if (!L) continue; const k = L.indexOf(b); if (k >= 0) L.splice(k, 1); }
    b.minX = minX; b.maxX = maxX; b.minZ = minZ; b.maxZ = maxZ;
    for (let j = ci(minZ); j <= ci(maxZ); j++) for (let i = ci(minX); i <= ci(maxX); i++) (grid[j * GN + i] = grid[j * GN + i] || []).push(b);
  };

  /* slide a standing cylinder (feet at y, radius r, height h) to x,z; returns the corrected position in out */
  P.move = (out, x, y, z, r, h) => {
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (let j = ci(z - r); j <= ci(z + r); j++) for (let i = ci(x - r); i <= ci(x + r); i++) {
        const L = grid[j * GN + i]; if (!L) continue;
        for (let k = 0; k < L.length; k++) { const b = L[k];
          if (b.dead || b.maxY <= y + 0.42 || b.minY >= y + h) continue;        // can step over 0.42 m; passes under high things
          if (b.ob) {      // a turned box: the same, in its own frame
            const l = toL(b, x, z), lx = l.x, lz = l.z, cx = MO.clamp(lx, -b.hx, b.hx), cz = MO.clamp(lz, -b.hz, b.hz), dx = lx - cx, dz = lz - cz, d2 = dx * dx + dz * dz;
            if (d2 >= r * r) continue; let nx = lx, nz = lz;
            if (d2 > 1e-8) { const d = Math.sqrt(d2), p = (r - d) / d; nx += dx * p; nz += dz * p; }
            else { const a = lx + b.hx, c = b.hx - lx, e = lz + b.hz, f = b.hz - lz, m = Math.min(a, c, e, f);
              if (m === a) nx = -b.hx - r; else if (m === c) nx = b.hx + r; else if (m === e) nz = -b.hz - r; else nz = b.hz + r; }
            x = b.ox + b.oc * nx + b.os * nz; z = b.oz - b.os * nx + b.oc * nz; hit = true; continue; }
          const cx = MO.clamp(x, b.minX, b.maxX), cz = MO.clamp(z, b.minZ, b.maxZ), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-8) { const d = Math.sqrt(d2), p = (r - d) / d; x += dx * p; z += dz * p; }
          else { const l = x - b.minX, rr = b.maxX - x, n = z - b.minZ, f = b.maxZ - z, m = Math.min(l, rr, n, f);   // centre inside: out the nearest side
            if (m === l) x = b.minX - r; else if (m === rr) x = b.maxX + r; else if (m === n) z = b.minZ - r; else z = b.maxZ + r; }
          hit = true; } }
      if (!hit) break;
    }
    out.x = MO.clamp(x, -HALF + 2, HALF - 2); out.z = MO.clamp(z, -HALF + 2, HALF - 2); return out;
  };
  /* the highest surface under a point that a body with feet at y could stand on */
  P.floor = (x, y, z, r) => {      // (every grid cell the circle touches: until December 2026 only the centre's, so a step that began on a cell line could not be stepped onto)
    let top = 0; r = r || 0.2;
    for (let j = ci(z - r); j <= ci(z + r); j++) for (let i = ci(x - r); i <= ci(x + r); i++) { const L = grid[j * GN + i]; if (!L) continue;
      for (let k = 0; k < L.length; k++) { const b = L[k]; if (b.dead) continue;
        if (b.maxY <= y + 0.45 && b.maxY > top && over(b, x, z, r)) top = b.maxY; } }
    return top;
  };
  /* is there headroom to stand (height h) at x, y, z */
  P.blocked = (x, y, z, r, h) => {
    for (let j = ci(z - r); j <= ci(z + r); j++) for (let i = ci(x - r); i <= ci(x + r); i++) { const L = grid[j * GN + i]; if (!L) continue;
      for (let k = 0; k < L.length; k++) { const b = L[k]; if (!b.dead && b.minY < y + h && b.maxY > y + 0.45 && over(b, x, z, r)) return true; } }
    return false;
  };

  /* ray cast: origin, unit direction, max distance. Fills hit {t, x, y, z, nx, ny, nz, box} (box null = the ground);
     returns true on a hit. skipLeaf: pass through hedges and foliage (sight uses false, bullets true at close range) */
  const stamp = new Int32Array(8192); let stampN = 0;
  P.ray = (ox, oy, oz, dx, dy, dz, max, hit, skipSoft) => {
    let best = max, bn = 0, bb = null; hit.box = null;
    if (dy < -1e-6) { const t = -oy / dy; if (t < best) { best = t; bn = 2; } }
    stampN++;
    // walk the cells the ray crosses (2D DDA)
    let i = ci(ox), j = ci(oz); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : 1e30, tdz = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : 1e30;
    let tx = Math.abs(dx) > 1e-9 ? (((dx > 0 ? i + 1 : i) * CELL - HALF) - ox) / dx : 1e30, tz = Math.abs(dz) > 1e-9 ? (((dz > 0 ? j + 1 : j) * CELL - HALF) - oz) / dz : 1e30, tc = 0;
    for (let guard = 0; guard < 200; guard++) {
      const L = grid[j * GN + i];
      if (L) for (let k = 0; k < L.length; k++) { const b = L[k];
        if (b.dead || stamp[b.id & 8191] === stampN && boxes.length < 8192) continue; stamp[b.id & 8191] = stampN;
        if (skipSoft && b.soft || b.thin) continue;
        let t0 = 0, t1 = best, n = 0, a, c;
        if (b.ob) {      // a turned box: x and z in its own frame (n: 1 its local x, 3 its local z; the normal is turned back below)
          const l = toL(b, ox, oz), lx = l.x, lz = l.z, ldx = b.oc * dx - b.os * dz, ldz = b.os * dx + b.oc * dz;
          if (Math.abs(ldx) < 1e-9) { if (lx < -b.hx || lx > b.hx) continue; } else { a = (-b.hx - lx) / ldx; c = (b.hx - lx) / ldx; let s = ldx > 0 ? -1 : 1; if (a > c) { const q = a; a = c; c = q; } if (a > t0) { t0 = a; n = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
          if (Math.abs(dy) < 1e-9) { if (oy < b.minY || oy > b.maxY) continue; } else { a = (b.minY - oy) / dy; c = (b.maxY - oy) / dy; let s = dy > 0 ? -2 : 2; if (a > c) { const q = a; a = c; c = q; } if (a > t0) { t0 = a; n = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
          if (Math.abs(ldz) < 1e-9) { if (lz < -b.hz || lz > b.hz) continue; } else { a = (-b.hz - lz) / ldz; c = (b.hz - lz) / ldz; let s = ldz > 0 ? -3 : 3; if (a > c) { const q = a; a = c; c = q; } if (a > t0) { t0 = a; n = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
          if (t0 < best && t0 >= 0) { best = t0; bn = n; bb = b; } continue; }
        if (Math.abs(dx) < 1e-9) { if (ox < b.minX || ox > b.maxX) continue; } else { a = (b.minX - ox) / dx; c = (b.maxX - ox) / dx; let s = dx > 0 ? -1 : 1; if (a > c) { const q = a; a = c; c = q; } if (a > t0) { t0 = a; n = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (Math.abs(dy) < 1e-9) { if (oy < b.minY || oy > b.maxY) continue; } else { a = (b.minY - oy) / dy; c = (b.maxY - oy) / dy; let s = dy > 0 ? -2 : 2; if (a > c) { const q = a; a = c; c = q; } if (a > t0) { t0 = a; n = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (Math.abs(dz) < 1e-9) { if (oz < b.minZ || oz > b.maxZ) continue; } else { a = (b.minZ - oz) / dz; c = (b.maxZ - oz) / dz; let s = dz > 0 ? -3 : 3; if (a > c) { const q = a; a = c; c = q; } if (a > t0) { t0 = a; n = s; } if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (t0 < best && t0 >= 0) { best = t0; bn = n; bb = b; } }
      if (best < Math.min(tx, tz)) break;
      if (tx < tz) { tc = tx; tx += tdx; i += si; } else { tc = tz; tz += tdz; j += sj; }
      if (tc > best || i < 0 || j < 0 || i >= GN || j >= GN) break;
    }
    if (best >= max) return false;
    hit.t = best; hit.x = ox + dx * best; hit.y = oy + dy * best; hit.z = oz + dz * best; hit.box = bb;
    const a = Math.abs(bn); hit.nx = a === 1 ? Math.sign(bn) : 0; hit.ny = a === 2 ? Math.sign(bn) : 0; hit.nz = a === 3 ? Math.sign(bn) : 0;
    if (bb && bb.ob && a !== 2) { const lx = hit.nx, lz = hit.nz; hit.nx = bb.oc * lx + bb.os * lz; hit.nz = -bb.os * lx + bb.oc * lz; }      // (a turned box's face, back to the world)
    return true;
  };
  const H = {};
  /* clear line between two points (hedges block sight) */
  P.los = (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l < 1e-4) return true; return !P.ray(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05, H, false); };

  // ---- path grid: 1 m cells, 8-way A*, then straight-line shortcuts
  const NS = 1, NH = 96, NN = NH * 2 / NS;
  P.buildNav = () => {
    const nav = P.nav = new Uint8Array(NN * NN); area = null;
    for (const b of boxes) { if (b.maxY < 0.45 || b.minY > 1.7 || b.dead) continue; const r = 0.42;
      const i0 = Math.max(0, Math.floor((b.minX - r + NH) / NS)), i1 = Math.min(NN - 1, Math.floor((b.maxX + r + NH) / NS)), j0 = Math.max(0, Math.floor((b.minZ - r + NH) / NS)), j1 = Math.min(NN - 1, Math.floor((b.maxZ + r + NH) / NS));
      if (b.ob) {      /* a turned box: the cells whose centres are within r of it in its own frame; a thin one counts at least
         1.04 m across, so no row of cell centres can slip past it (as the whole-metre rule below does for straight ones) */
        const ex = Math.max(r, 0.52 - b.hx), ez = Math.max(r, 0.52 - b.hz), gx = Math.max(0, ex - r), gz = Math.max(0, ez - r);
        const k0 = Math.max(0, Math.floor((b.minX - r - gx - gz + NH) / NS)), k1 = Math.min(NN - 1, Math.floor((b.maxX + r + gx + gz + NH) / NS)), m0 = Math.max(0, Math.floor((b.minZ - r - gx - gz + NH) / NS)), m1 = Math.min(NN - 1, Math.floor((b.maxZ + r + gx + gz + NH) / NS));
        for (let j = m0; j <= m1; j++) for (let i = k0; i <= k1; i++) { const l = toL(b, (i + 0.5) * NS - NH, (j + 0.5) * NS - NH); if (Math.abs(l.x) < b.hx + ex && Math.abs(l.z) < b.hz + ez) nav[j * NN + i] = 1; }
        continue; }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = (i + 0.5) * NS - NH, cz = (j + 0.5) * NS - NH;
        if (cx > b.minX - r && cx < b.maxX + r && cz > b.minZ - r && cz < b.maxZ + r) nav[j * NN + i] = 1; }
      /* A long wall no thicker than 0.16 m that runs along a whole-metre line sits between two rows of cell centres and
         reaches neither, so the grid did not know it was there: mission 2's whole wire fence was like that, and soldiers
         outside it ran at the wire to get in. Such a wall also blocks the row of cells under its own middle. */
      const wx = b.maxX - b.minX, wz = b.maxZ - b.minZ;
      if (wx + 2 * r < NS * 1.02 && wz >= NS) { const i = nc((b.minX + b.maxX) / 2); for (let j = j0; j <= j1; j++) { const cz = (j + 0.5) * NS - NH; if (cz > b.minZ - r && cz < b.maxZ + r) nav[j * NN + i] = 1; } }
      if (wz + 2 * r < NS * 1.02 && wx >= NS) { const j = nc((b.minZ + b.maxZ) / 2); for (let i = i0; i <= i1; i++) { const cx = (i + 0.5) * NS - NH; if (cx > b.minX - r && cx < b.maxX + r) nav[j * NN + i] = 1; } } }
  };
  const nc = (v) => MO.clamp(Math.floor((v + NH) / NS), 0, NN - 1);
  /* which cells hang together: every free cell gets the number of its own area, once for each grid (about a millisecond, at the first route asked for). The
     search only crosses a corner when both cells beside it are free, so what it can reach is what four-way steps reach, and two places with
     different numbers have no way between them. Until 25 December 2026 the search found that out by filling the map, 9000 cells at a time
     and again through every P.via: 5 to 28 ms, and with you in such a place somebody asked in every picture. */
  let area = null; const heap = new Int32Array(NN * NN);
  function areas() { const nav = P.nav; area = new Uint16Array(NN * NN); let k = 0;
    for (let q = 0; q < NN * NN; q++) { if (nav[q] || area[q]) continue; k++; let n = 0; heap[n++] = q; area[q] = k;
      while (n) { const c = heap[--n], i = c % NN; if (i > 0 && !nav[c - 1] && !area[c - 1]) { area[c - 1] = k; heap[n++] = c - 1; } if (i < NN - 1 && !nav[c + 1] && !area[c + 1]) { area[c + 1] = k; heap[n++] = c + 1; }
        if (c >= NN && !nav[c - NN] && !area[c - NN]) { area[c - NN] = k; heap[n++] = c - NN; } if (c < NN * (NN - 1) && !nav[c + NN] && !area[c + NN]) { area[c + NN] = k; heap[n++] = c + NN; } } } }
  P.walkable = (x, z) => P.nav && !P.nav[nc(z) * NN + nc(x)];
  /* the free cell to start or end a path from when (x, z) is in a blocked one (a man pressed against a wall): the one
     nearest the real position in the first ring that has any, so a path never starts on the far side of a thin wall */
  function nearestFree(i, j, x, z) { if (!P.nav[j * NN + i]) return j * NN + i;
    for (let r = 1; r < 8; r++) { let best = -1, bd = 1e9;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, b = j + dj;
        if (a >= 0 && b >= 0 && a < NN && b < NN && !P.nav[b * NN + a]) { const d = Math.hypot((a + 0.5) * NS - NH - x, (b + 0.5) * NS - NH - z); if (d < bd) { bd = d; best = b * NN + a; } } }
      if (best >= 0) return best; }
    return -1; }
  /* a straight walk over free cells only, for a man 0.6 m wide: his middle and both his shoulders. From one cell to the next across
     a corner, both cells beside that corner must be free too, as in the search below. (With his middle alone, as until December 2026, a
     route could shave the corner of a house and he caught on it.) */
  function lineClear(x0, z0, x1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25); let i = nc(x0), j = nc(z0);
    for (let k = 0; k <= n; k++) { const t = n ? k / n : 0, a = nc(x0 + (x1 - x0) * t), b = nc(z0 + (z1 - z0) * t);
      if (k && k < n && P.nav[b * NN + a]) return false; if (a !== i && b !== j && (P.nav[j * NN + a] || P.nav[b * NN + i])) return false; i = a; j = b; } return true; }
  function gridClear(x0, z0, x1, z1) { if (!lineClear(x0, z0, x1, z1)) return false; const d = Math.hypot(x1 - x0, z1 - z0); if (d < 0.01) return true;
    const ox = -(z1 - z0) / d * 0.32, oz = (x1 - x0) / d * 0.32; return lineClear(x0 + ox, z0 + oz, x1 + ox, z1 + oz) && lineClear(x0 - ox, z0 - oz, x1 - ox, z1 - oz); }
  const gs = new Float32Array(NN * NN), came = new Int32Array(NN * NN), state = new Uint8Array(NN * NN);
  /* the open list: a binary heap kept in two fixed arrays (cost, cell), so a search makes no garbage. A soldier asks for a
     path about once a second, and an array per entry used to add up to megabytes a second in a big fight. */
  const HCAP = NN * NN * 2, hF = new Float32Array(HCAP), hN = new Int32Array(HCAP); let hLen = 0;
  function push(n, f) { if (hLen >= HCAP) return; let c = hLen++; hF[c] = f; hN[c] = n;
    while (c > 0) { const p = (c - 1) >> 1; if (hF[p] <= f) break; hF[c] = hF[p]; hN[c] = hN[p]; c = p; } hF[c] = f; hN[c] = n; }
  function pop() { const top = hN[0]; hLen--; if (hLen > 0) { const f = hF[hLen], n = hN[hLen]; let c = 0;
      for (;;) { const l = c * 2 + 1, r = l + 1; if (l >= hLen) break; const m = r < hLen && hF[r] < hF[l] ? r : l; if (hF[m] >= f) break; hF[c] = hF[m]; hN[c] = hN[m]; c = m; } hF[c] = f; hN[c] = n; }
    return top; }
  /* path from a to b as [{x, z}, ...] (without the start), or null. The search gives up after 9000 cells; when a
     map has a long way round (a river with one bridge) the level names the crossing in P.via ([[x, z], ...]) and a
     failed search is tried again in two halves through the nearest of those points. */
  P.path = (ax, az, bx, bz) => {
    if (!P.nav) return null; if (!area) areas(); { const s = nearestFree(nc(ax), nc(az), ax, az), g = nearestFree(nc(bx), nc(bz), bx, bz); if (s < 0 || g < 0 || area[s] !== area[g]) return null; }      // no way there: said at once
    const p = search(ax, az, bx, bz); if (p || !P.via) return p;
    const vs = P.via.slice().sort((u, v) => (Math.hypot(u[0] - ax, u[1] - az) + Math.hypot(u[0] - bx, u[1] - bz)) - (Math.hypot(v[0] - ax, v[1] - az) + Math.hypot(v[0] - bx, v[1] - bz)));
    for (const v of vs) { const p1 = search(ax, az, v[0], v[1]); if (!p1) continue; const p2 = search(v[0], v[1], bx, bz); if (p2) return p1.concat(p2); }
    return null;
  };
  function search(ax, az, bx, bz) {
    const nav = P.nav; if (!nav) return null;
    const s = nearestFree(nc(ax), nc(az), ax, az), g = nearestFree(nc(bx), nc(bz), bx, bz); if (s < 0 || g < 0) return null;
    state.fill(0); hLen = 0; const gi = g % NN, gj = (g / NN) | 0;
    gs[s] = 0; came[s] = -1; state[s] = 1; push(s, 0); let found = false, steps = 0;
    while (hLen && steps++ < 9000) {
      const n = pop(); if (state[n] === 2) continue; state[n] = 2; if (n === g) { found = true; break; }
      const i = n % NN, j = (n / NN) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NN || b >= NN) continue; const m = b * NN + a;
        if (nav[m] || state[m] === 2) continue; if (di && dj && (nav[j * NN + a] || nav[b * NN + i])) continue;
        const c = gs[n] + (di && dj ? 1.414 : 1); if (state[m] === 1 && c >= gs[m]) continue; gs[m] = c; came[m] = n; state[m] = 1; push(m, c + Math.hypot(a - gi, b - gj)); }
    }
    if (!found) return null;
    const raw = []; for (let n = g; n !== -1 && n !== s; n = came[n]) raw.push({ x: (n % NN + 0.5) * NS - NH, z: (((n / NN) | 0) + 0.5) * NS - NH });
    raw.reverse(); if (raw.length) { raw[raw.length - 1].x = P.nav[nc(bz) * NN + nc(bx)] ? raw[raw.length - 1].x : bx; raw[raw.length - 1].z = P.nav[nc(bz) * NN + nc(bx)] ? raw[raw.length - 1].z : bz; }
    const out = []; let cx = ax, cz = az, k = 0;       // string pulling: jump to the farthest point with a clear straight line
    while (k < raw.length) { let far = k; for (let m = Math.min(raw.length - 1, k + 14); m > k; m--) if (gridClear(cx, cz, raw[m].x, raw[m].z)) { far = m; break; } out.push(raw[far]); cx = raw[far].x; cz = raw[far].z; k = far + 1; }
    return out;
  }
  P.reset();
})();
