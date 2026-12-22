/* Filled lots check: BASE=... node tests/fill-check.js   (exit 1 on any failure). A few seconds.
   Six bare lots of Gull Heights have homes and shops on their leftover plots (SW.city.FILL, js/city.js). Here:
   which lots, how much of each is built, that nothing new stands on a road, a pavement, a parking bay, another building or a place a job uses, and that
   every open bit of those lots can still be walked to, and every one of them still driven through. */
const { open } = require('./bot.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; return c; };
(async () => {
  const o = await open({ q: 'only=stream' }), r = await o.p.evaluate(() => {
    const C = SW.city, S = SW.sites, L = C.FILL.map((k) => { const a = k.split(','); return C.chunk(+a[0], +a[1]); }), out = {};
    const share = (c) => { let n = 0; for (let x = c.x + 17; x < c.x + 96; x += 2) for (let z = c.z + 17; z < c.z + 96; z += 2) if (c.buildings.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) n++; return n / 1600; };
    const own = Object.keys(C.places).map((k) => C.places[k].i + ',' + C.places[k].j); out.n = C.FILL.length; out.where = L.map((c) => c.district).filter((d) => d !== 'heights'); out.sites = C.FILL.filter((k) => own.includes(k));
    out.shares = L.map(share).map((x) => Math.round(x * 100)); out.bare = C.chunks.filter((c) => c.hasLot && share(c) < 0.15).map((c) => c.i + ',' + c.j + ' ' + c.district);
    const bad = out.bad = []; const say = (c, t) => bad.push(c.i + ',' + c.j + ' ' + t);
    L.forEach((c) => {
      const B = c.boxes, x0 = c.x + 16, z0 = c.z + 16, x1 = c.x + 96, z1 = c.z + 96;
      c.buildings.forEach((b, i) => { if (!['house', 'shop'].includes(b.kind)) say(c, 'kind ' + b.kind); if (b.x0 < x0 + 1 || b.z0 < z0 + 1 || b.x1 > x1 - 1 || b.z1 > z1 - 1) say(c, 'over the kerb'); if (b.x1 - b.x0 < 12 || b.z1 - b.z0 < 12) say(c, 'thin house'); if (!B.includes(b)) say(c, 'not solid');
        c.buildings.forEach((q, k) => { if (k > i && b.x0 < q.x1 + 5.5 && q.x0 < b.x1 + 5.5 && b.z0 < q.z1 + 5.5 && q.z0 < b.z1 + 5.5) say(c, 'alley narrower than 5.5 m'); });
        c.circles.forEach((q) => { if (q.x > b.x0 - q.r - 0.8 && q.x < b.x1 + q.r + 0.8 && q.z > b.z0 - q.r - 0.8 && q.z < b.z1 + q.r + 0.8) say(c, 'a tree or bench against a wall'); });
        c.parking.forEach((q) => { if (b.x0 < q.x + 1.7 && b.x1 > q.x - 1.7 && b.z0 < q.z + 3 && b.z1 > q.z - 3) say(c, 'a parking bay'); }); });
      c.circles.forEach((q) => { c.parking.forEach((p) => { if (Math.abs(q.x - p.x) < 1.6 + q.r && Math.abs(q.z - p.z) < 2.8 + q.r) say(c, 'a tree in a parking bay'); }); if (!q.post && q.r > 0.31 && (q.x < x0 || q.z < z0 || q.x > x1 || q.z > z1)) say(c, 'a tree in the street'); });
      // a 0.5 m map of the lot and the pavement round it: a walker (r) comes in from the street
      const G = 0.5, W = 176, flood = (rad, from) => { const free = new Uint8Array(W * W), p = { x: 0, z: 0 }; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { p.x = x0 - 4 + (i + 0.5) * G; p.z = z0 - 4 + (j + 0.5) * G; free[j * W + i] = C.resolveCircle(p, rad, true) ? 0 : 1; }
        const q = []; for (let i = 0; i < W * W; i++) if (free[i] && from(i % W, (i / W) | 0)) { free[i] = 2; q.push(i); } while (q.length) { const i = q.pop(), x = i % W; [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W].forEach((k) => { if (k >= 0 && k < W * W && free[k] === 1) { free[k] = 2; q.push(k); } }); } return free; };
      const f = flood(0.35, (x, z) => x < 4 || z < 4 || x > W - 5 || z > W - 5); let shut = 0; for (let i = 0; i < W * W; i++) if (f[i] === 1) shut++; if (shut) say(c, shut / 4 + ' m2 nobody can walk to');
      const cut = (ew) => { const free = new Uint8Array(W * W), p = { x: 0, z: 0 }; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { p.x = x0 - 4 + (i + 0.5) * G; p.z = z0 - 4 + (j + 0.5) * G; free[j * W + i] = (ew ? j > 8 && j < W - 9 : i > 8 && i < W - 9) && !C.resolveCircle(p, 1.15, true) ? 1 : 0; }
        const q = []; for (let k = 0; k < W; k++) { const i = ew ? k * W + 6 : 6 * W + k; if (free[i]) { free[i] = 2; q.push(i); } } while (q.length) { const i = q.pop(), x = i % W; if ((ew ? x : (i / W) | 0) >= W - 7) return true; [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W].forEach((k) => { if (k >= 0 && k < W * W && free[k] === 1) { free[k] = 2; q.push(k); } }); } return false; };
      if (!cut(true) && !cut(false)) say(c, 'no way through for a car');
    });
    // the whole city: roads and pavements free of buildings, every place a job uses clear
    const p = { x: 0, z: 0 }, hitB = (x, z, m) => { const c = C.chunkAt(x, z); return !!c && c.boxes.some((b) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m); };
    out.road = 0; C.edges.forEach((e) => { for (let s = 0; s <= e.len; s += 2) { C.lanePos(e, s, p); if (C.resolveCircle({ x: p.x, z: p.z }, 1.3, true)) out.road++; } });
    out.walk = 0; C.chunks.forEach((c) => { if (!c.hasLot) return; const w = C.sidewalk(c.i, c.j); for (let t = 0; t <= 1; t += 0.02) [[w.x0 + t * (w.x1 - w.x0), w.z0], [w.x0 + t * (w.x1 - w.x0), w.z1], [w.x0, w.z0 + t * (w.z1 - w.z0)], [w.x1, w.z0 + t * (w.z1 - w.z0)]].forEach((a) => { if (hitB(a[0], a[1], 0.5)) out.walk++; }); });
    const pts = []; const add = (v, n) => { if (!v || typeof v !== 'object') return; if (typeof v.x === 'number' && typeof v.z === 'number') { pts.push([n, v.x, v.z]); return; } for (const k in v) add(v[k], n + '.' + k); }; add(S, 'sites'); add(C.places, 'places'); add(C.start, 'start'); out.pts = pts.length;
    out.stuck = pts.filter((q) => { const c = C.chunkAt(q[1], q[2]), k = c && C.FILL.includes(c.i + ',' + c.j) && C.surface(q[1], q[2]) === 'lot'; return k; }).map((q) => q[0]);
    out.bays = 0; C.chunks.forEach((c) => c.parking.forEach((q) => { if (C.FILL.includes(c.i + ',' + c.j) && C.resolveCircle({ x: q.x, z: q.z }, 1, true)) out.bays++; })); out.errors = SW.errors; return out; });
  ok(r.n === 6 && !r.where.length && !r.sites.length, r.n + ' lots, all in Gull Heights, none with a named place on it ' + r.where + r.sites);
  ok(r.shares.every((x) => x >= 25), 'each is at least a quarter built: ' + r.shares.join(' ') + ' %'); console.log('     lots still under 15 % built: ' + r.bare.join(', '));
  ok(!r.bad.length, 'houses and shops inside their plots, alleys a car wide, no bay, tree or bench built over, all of it on foot and a way through by car ' + r.bad.slice(0, 12).join('; '));
  ok(r.road === 0 && r.walk === 0, 'every lane and pavement in the city is clear of buildings ' + r.road + ' ' + r.walk); ok(r.pts > 20 && !r.stuck.length && r.bays === 0, r.pts + ' places jobs use: none on these lots; every parking bay is free ' + r.stuck + (r.bays || ''));
  const g = await o.p.evaluate(() => {      // from the gap between a gable wall and the boards of its roof, straight up: the underside of the roof, not the sky
    let n = 0, sky = 0; const ray = new THREE.Raycaster(); SW.R.scene.updateMatrixWorld(true);
    SW.city.FILL.forEach((k) => { const a = k.split(','), c = SW.city.chunk(+a[0], +a[1]); SW.stream.prime(c.x + 48, c.z + 48); SW.R.scene.updateMatrixWorld(true);
      c.buildings.filter((b) => b.kind === 'house' && b.seed % 3).forEach((b) => { const w = b.x1 - b.x0, d = b.z1 - b.z0, X = w >= d, y = b.h - Math.min(3.6, b.h * 0.36, Math.min(w, d) * 0.35) + 0.15;
        for (const e of [-1, 1]) for (const v of [0.25, 0.75]) { const along = e < 0 ? (X ? b.x0 : b.z0) - 0.2 : (X ? b.x1 : b.z1) + 0.2, over = (X ? b.z0 : b.x0) + (X ? d : w) * v; ray.set(new THREE.Vector3(X ? along : over, y, X ? over : along), new THREE.Vector3(0, 1, 0)); ray.far = 4; n++; if (!ray.intersectObjects(SW.R.scene.children, true).length) sky++; } }); });
    return { n, sky }; });
  ok(g.n >= 8 && g.sky === 0, 'no sky between a gable and its roof: ' + g.sky + ' of ' + g.n + ' places');
  ok(!r.errors.length && !o.p.errs.length, 'no errors ' + r.errors.concat(o.p.errs)); await o.b.close(); console.log(fails ? 'FAILED: ' + fails : 'all filled lot checks passed'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
