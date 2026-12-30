/*
 * Explore: a place put together and drawn (see explore/ in README.md).
 *
 * EX.World loads a place's survey, has the buildings and trees made in Web Workers, lays the ground, paints the walks and
 * roads on it, stands the trees, and draws it all: two shadow maps (one sharp and near the visitor, one of the whole
 * place), then the scene, then the lens (screen.js). It knows nothing about who is looking: walk.js moves the camera.
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {}, D = G.document;
  const BASE = ((D.currentScript && D.currentScript.src) || '').replace(/[^/]*$/, ''), VER = '11';   // raise with the ?v= numbers on the places' pages
  const ALL = ['lime', 'trim', 'sand', 'schist', 'slate', 'tile', 'lead', 'wood', 'paint', 'iron', 'bronze', 'gold', 'brick', 'brown', 'concrete', 'marble', 'stucco', 'clap', 'shingle', 'gravel', 'granite', 'panel', 'glass', 'pane', 'bark', 'lawn', 'pathB', 'pathC', 'asphalt', 'mulch', 'turf', 'pave', 'leaves'];

  const ringArea = r => { let a = 0; for (let i = 0; i < r.length; i++) { const q = r[(i + 1) % r.length]; a += r[i][0] * q[1] - q[0] * r[i][1]; } return a / 2; };

  EX.World = function (opts) {
    const T = G.THREE, W = this, S = EX.surf, U = S.U, Q = W.quality = opts.quality;
    W.opts = opts; W.lat = opts.lat || 40; W.season = opts.season || 'autumn'; W.msaa = opts.msaa;
    const R = W.renderer = new T.WebGLRenderer({ canvas: opts.canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    const PL = opts.place || {}, SURFACES = ALL.filter(n => !(PL.without || []).includes(n)).concat(PL.surfaces || []), V = W.vista = EX.Vista ? new EX.Vista(W, PL) : null;   // place.js, and the long views it may ask for (vista.js)
    R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = false; R.info.autoReset = false; R.setPixelRatio(1);
    W.scene = new T.Scene(); W.scene.matrixAutoUpdate = false;
    const NEAR = PL.far > 8000 ? 0.32 : PL.far ? 0.2 : 0.12, cam = W.camera = new T.PerspectiveCamera(62, 1, NEAR, PL.far || 2600), shScene = new T.Scene(); cam.rotation.order = 'YXZ';
    const drop = function () { this.array = null; }; if (PL.kinds) EX.flora.use(PL.kinds);
    let place = null, ground = null, X0, X1, Y0, Y1, gx, gy, gs;

    const kindAt = (x, y, h, r) => { const k = PL.kind && PL.kind(x, y, h, r); return k === undefined ? EX.flora.kindOf(x, y, h, r) : k; };
    W.ground = (x, y) => {
      let i = (x - X0) / gs, j = (Y1 - y) / gs; i = Math.max(0, Math.min(gx - 1.001, i)); j = Math.max(0, Math.min(gy - 1.001, j)); const a = i | 0, b = j | 0, u = i - a, v = j - b, o = b * gx + a;
      return (ground[o] * (1 - u) + ground[o + 1] * u) * (1 - v) + (ground[o + gx] * (1 - u) + ground[o + gx + 1] * u) * v;
    };

    // what you stand on: the ground, or steps and porches built above it. With z, how high your feet are now, a floor more than a
    // big step above them doesn't count, so that you can walk under one
    W.floor = (x, y, z) => { let g = W.ground(x, y); const up = (z === undefined ? 1e5 : z) + 1.1; for (const d of (W.built && W.built.decks) || []) { if (d.p) { if (d.h > g && d.h < up && within(d.p, x, y)) g = d.h; continue; } const dx = x - d[0], dy = y - d[1]; if (d.length === 4) { if (dx * dx + dy * dy < d[2] * d[2] && d[3] < up) g = Math.max(g, d[3]); continue; } const far = d[10] || 40; if (Math.abs(dx) > far || Math.abs(dy) > far) continue; const u = d[2] * dy - d[3] * dx, v = d[2] * dx + d[3] * dy; if (u >= d[4] && u <= d[5] && v >= d[6] && v <= d[7]) { const h = d[8] + (d[9] - d[8]) * (v - d[6]) / (d[7] - d[6]); if (h < up) g = Math.max(g, h); } } return g; };
    // the sheet of water a point is too deep in to wade, if any: those the map gives a level to, away from their bridges
    const within = (rings, x, y) => { let c = false; rings.forEach(r => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; }); return c; };
    let deeps = null; W.deep = (x, y, z) => { if (!deeps) deeps = place.areas.filter(a => a[0] === 'water' && a[2] !== undefined && Math.abs(ringArea(a[1][0])) > 5000).map(a => { const r = a[1][0], xs = r.map(p => p[0]), ys = r.map(p => p[1]); return { r: a[1], z: a[2], b: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] }; }); for (const q of deeps) if (x > q.b[0] && x < q.b[1] && y > q.b[2] && y < q.b[3] && within(q.r, x, y) && W.floor(x, y, z) < q.z - 0.3) return q; return null; };

    /* ---------- loading ---------- */
    const unzip = async (url, heard) => {
      const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
      const all = +r.headers.get('content-length'); let body = r.body, n = 0;
      if (heard && all) body = body.pipeThrough(new TransformStream({ transform(c, k) { n += c.byteLength; heard(Math.min(1, n / all)); k.enqueue(c); } }));   // how much has arrived, for the bar
      return new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    };
    const work = (msg, onStep) => new Promise((ok, bad) => { const w = new Worker(BASE + 'worker.js?v=' + VER); w.onmessage = e => { if (e.data.step !== undefined) { onStep && onStep(e.data.step); return; } w.terminate(); e.data.error ? bad(new Error(e.data.error)) : ok(e.data); }; w.onerror = e => { w.terminate(); bad(new Error(e.message || 'worker')); }; w.postMessage(msg); });
    W.load = async step => {
      const dir = opts.dir, times = W.times = {}, t0 = performance.now(), mark = n => { times[n] = Math.round(performance.now() - t0); };
      step(0.03);
      // The figures are the biggest file and only the place worker needs them, so nothing else waits. Light detail has its own, plainer file.
      let got = 0, tell = null;
      const figures = PL.statues ? unzip(dir + (Q < 1 ? 'statues-lo.bin' : 'statues.bin') + '?v=' + VER, g => { got = g; if (tell) tell(); }) : Promise.resolve(null);
      figures.catch(() => {});   // a failure is reported below, when the worker asks for them
      const [pj, gb, sb, far] = await Promise.all([fetch(dir + 'place.json?v=' + VER).then(r => r.json()), unzip(dir + 'ground.bin?v=' + VER), unzip(dir + 'sky.bin?v=' + VER), V && V.load(dir, '?v=' + VER)]); mark('files');
      place = W.place = pj; [X0, X1, Y0, Y1] = pj.world; [gx, gy, gs] = pj.grid;
      const dl = new Int16Array(gb); ground = W.heights = new Float32Array(gx * gy); let left = 0;
      for (let j = 0, k = 0; j < gy; j++) { let v = left += dl[k]; ground[k++] = v / 100; for (let i = 1; i < gx; i++) { v += dl[k]; ground[k++] = v / 100; } }
      if (opts.prepare) opts.prepare(pj);
      step(0.1);
      const three = new URL(opts.three, location.href).href, sets = (opts.sets || []).map(s => new URL(s, location.href).href + '?v=' + VER);
      let fa = 0, fb = 0; const both = () => step(0.1 + 0.55 * (fa * 0.75 + fb * 0.25));
      const head = PL.statues ? 0.3 : 0;   // the figures' share of the place's part of the bar
      tell = () => { fa = head * got; both(); }; tell();
      const jobs = Promise.all([figures.then(stat => { tell = null; mark('figures'); return work({ job: 'place', three, base: BASE, v: '?v=' + VER, names: SURFACES, sets, place: pj, ground, detail: Q, far: far && { b: far.b, br: far.br }, statues: stat }, f => { fa = head + (0.9 - head) * f; both(); }); }).then(r => { fa = 1; both(); return r; }), work({ job: 'trees', three, base: BASE, v: '?v=' + VER, detail: Q, kinds: PL.kinds }).then(r => { fb = 1; both(); return r; })]);
      S.rooms(T, PL.rooms); S.walk = PL.walk || 'pave'; S.flags = PL.flags; S.paths = PL.paths; S.turf = PL.turf; S.bed = PL.bed; S.earth = PL.earth; S.bounce = PL.bounce; S.lamplit = PL.lamplit; S.init(T, R, Q, SURFACES); if (PL.paving) S.gu.uPaveT.value.set(...PL.paving); mark('surfaces');
      U.uWorld.value = new T.Vector4(X0, -Y1, 1 / (X1 - X0), 1 / (Y1 - Y0));
      const sky = new T.DataTexture(new Uint8Array(sb), pj.sky[0], pj.sky[1], T.RedFormat, T.UnsignedByteType); sky.minFilter = sky.magFilter = T.LinearFilter; sky.unpackAlignment = 1; sky.needsUpdate = true; const sk = new Uint8Array(sb), smx = pj.sky[0], smy = pj.sky[1]; W.open = (x, y) => { const i = Math.round((x - X0) / 4), j = Math.round((Y1 - y) / 4); return i < 0 || j < 0 || i >= smx || j >= smy ? 1 : sk[j * smx + i] / 255; }; U.uSkyMap.value = sky;
      const hf = new Uint16Array(gx * gy); for (let i = 0; i < hf.length; i++) hf[i] = T.DataUtils.toHalfFloat(ground[i]); const ht = new T.DataTexture(hf, gx, gy, T.RedFormat, T.HalfFloatType); ht.minFilter = ht.magFilter = T.LinearFilter; ht.unpackAlignment = 2; ht.needsUpdate = true; U.uHgt.value = ht;
      W.light = new EX.Light(W); W.screen = new EX.Screen(W); makeShadows();
      paintGround(); mark('map');
      const [b, t] = await jobs; mark('built'); step(0.68);
      W.built = b.built; addBuildings(b.built); addNotes(); addTerrain(); mark('uploaded'); step(0.74);
      W.trees = new Forest(t.trees); if (b.built.vines.length) W.vines = new EX.Vines(W, T, b.built.vines); if (Q > 0 && !PL.earth) W.grass = new Grass(); addWater(); if (V) { V.labels(b.built.labels); V.flags(b.built.flags); V.jets(b.built.jets); } mark('forest'); step(0.8);
      W.setTime(opts.hours || 15.6, opts.decl === undefined ? -10 : opts.decl); if (PL.live) W.live = PL.live(W, T);
      return W;
    };

    /* ---------- buildings ---------- */
    const shMat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3 });
    let shLace = null;
    function addBuildings(built) {
      W.tris = 0; W.movers = {};   // what T.mover() made: drawn where place.js's live() puts it
      built.cells.forEach(c => {
        [['walls', 'facade'], ['solid', 'solid']].forEach(q => {
          const o = c[q[0]]; if (!o) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(o.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(o.nrm, q[0] === 'walls' ? 4 : 4, true)); g.setAttribute('color', new T.BufferAttribute(o.col, 4, true));
          if (q[0] === 'walls') { g.setAttribute('aF', new T.BufferAttribute(o.f, 4)); g.setAttribute('aS', new T.BufferAttribute(o.s, 2)); } else { g.setAttribute('uv', new T.BufferAttribute(o.uv, 2)); g.setAttribute('aL', new T.BufferAttribute(o.layer, 1)); }
          g.setIndex(new T.BufferAttribute(o.idx, 1)); g.computeBoundingSphere(); W.tris += o.idx.length / 3; for (const k in g.attributes) g.attributes[k].onUpload(drop); g.index.onUpload(drop);
          const lace = c.id.startsWith('lace:'), m = new T.Mesh(g, S.material(c.id === 'clear' ? 'clear' : lace ? 'lace' : q[0] === 'solid' && c.id.startsWith('front:') ? 'front' : q[1])); m.matrixAutoUpdate = false; if (c.id === 'clear') m.renderOrder = 6; m.name = c.id + q[1]; W.scene.add(m); if (c.id.startsWith('move:')) { (W.movers[c.id.slice(5)] = W.movers[c.id.slice(5)] || []).push(m); return; } if (c.far) return; const s = new T.Mesh(g, lace ? shLace || (shLace = S.laceShade(T)) : shMat); s.matrixAutoUpdate = false; shScene.add(s);
        });
      });
    }

    /* ---------- what is where: the building you are by, what is underfoot, and the nearest open ground ---------- */
    function addNotes() {
      const H = 12, segs = new Map(), key = (i, j) => i * 100003 + j, box = place.buildings.map(B => { const r = B.p[0]; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; r.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); }); return [a, b, c, d]; });
      const off = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y), p[0] + dx * t, p[1] + dy * t]; };
      place.ways.forEach(w => { if (w[3]) return; for (let n = 1; n < w[4].length; n++) { const p = w[4][n - 1], q = w[4][n], r = w[2] / 2, i1 = Math.floor((Math.max(p[0], q[0]) + r) / H), j1 = Math.floor((Math.max(p[1], q[1]) + r) / H); for (let i = Math.floor((Math.min(p[0], q[0]) - r) / H); i <= i1; i++) for (let j = Math.floor((Math.min(p[1], q[1]) - r) / H); j <= j1; j++) { const k = key(i, j), a = segs.get(k); a ? a.push([p, q, r, w[1]]) : segs.set(k, [[p, q, r, w[1]]]); } } });
      const arch = (x, y) => W.built.passages.some(p => off(x, y, [p[0], p[1]], [p[2], p[3]])[0] < 3);
      const inside = (x, y) => { for (let n = 0; n < box.length; n++) { const b = box[n]; if (place.buildings[n].open) continue; if (x > b[0] && x < b[1] && y > b[2] && y < b[3] && within(place.buildings[n].p, x, y)) return arch(x, y) ? null : place.buildings[n]; } return null; };
      W.surface = (x, y) => { const a = segs.get(key(Math.floor(x / H), Math.floor(y / H))) || []; for (const s of a) if (off(x, y, s[0], s[1])[0] < s[2]) return s[3] === 3 ? 'leaves' : 'stone'; return W.season === 'autumn' && W.open(x, y) < 0.55 ? 'leaves' : 'grass'; };
      W.free = (x, y) => x > X0 + 12 && x < X1 - 12 && y > Y0 + 12 && y < Y1 - 12 && !inside(x, y) && !W.deep(x, y);
      W.outside = (x, y) => { if (PL.outside) { const p = PL.outside(x, y); if (p) return p; } for (let k = 0; k < 4; k++) { const B = inside(x, y); if (!B) break; let b = [1e9, x, y]; B.p.forEach(r => r.forEach((p, i) => { const o = off(x, y, p, r[(i + 1) % r.length]); if (o[0] < b[0]) b = o; })); const l = b[0] || 1; x = b[1] + (b[1] - x) / l * 1.6; y = b[2] + (b[2] - y) / l * 1.6; } const w = W.deep(x, y); if (w) { let b = [1e9, x, y]; w.r.forEach(r => r.forEach((p, i) => { const o = off(x, y, p, r[(i + 1) % r.length]); if (o[0] < b[0]) b = o; })); const l = b[0] || 1; x = b[1] + (b[1] - x) / l * 1.4; y = b[2] + (b[2] - y) / l * 1.4; } return [x, y]; };
      W.nameAt = (x, y) => { let best = null, bd = 26; box.forEach((b, n) => { const B = place.buildings[n]; if (!B.n || x < b[0] - bd || x > b[1] + bd || y < b[2] - bd || y > b[3] + bd) return; if (within(B.p, x, y)) { best = B; bd = 0; return; } B.p[0].forEach((p, i) => { const d = off(x, y, p, B.p[0][(i + 1) % B.p[0].length])[0]; if (d < bd) { bd = d; best = B; } }); }); return best && best.n; };
    }

    /* ---------- ground ---------- */
    function addTerrain() {
      const N = 64, mat = S.material('ground'), idx = {};   // tiles of 64 squares, each drawn at one of three grains with a skirt to hide the joins
      const index = st => {
        if (idx[st]) return idx[st]; const w = N + 1, a = [], v = (i, j) => j * w + i; for (let j = 0; j < N; j += st) for (let i = 0; i < N; i += st) { const p = v(i, j), q = v(i + st, j), r = v(i, j + st), s = v(i + st, j + st); a.push(p, r, q, q, r, s); }
        const base = w * w, side = (n, f) => { for (let k = 0; k < N; k += st) { const p = f(k), q = f(k + st), r = base + n * w + k, s = base + n * w + k + st; a.push(p, q, r, q, s, r, p, r, q, q, r, s); } }; side(0, k => v(k, 0)); side(1, k => v(k, N)); side(2, k => v(0, k)); side(3, k => v(N, k));
        return (idx[st] = new T.BufferAttribute(new Uint16Array(a), 1));
      };
      W.tiles = []; const hAt = (i, j) => ground[Math.max(0, Math.min(gy - 1, j)) * gx + Math.max(0, Math.min(gx - 1, i))];
      for (let tj = 0; tj < gy - 1; tj += N) for (let ti = 0; ti < gx - 1; ti += N) {
        const w = N + 1, pos = new Float32Array((w * w + 4 * w) * 3), nr = new Int8Array((w * w + 4 * w) * 4); let k = 0;
        const put = (i, j, d) => { const x = Math.min(gx - 1, ti + i), y = Math.min(gy - 1, tj + j), nx = (hAt(x - 1, y) - hAt(x + 1, y)) / (2 * gs), nz = (hAt(x, y - 1) - hAt(x, y + 1)) / (2 * gs), l = Math.hypot(nx, 1, nz); pos[k * 3] = X0 + x * gs; pos[k * 3 + 1] = hAt(x, y) - d; pos[k * 3 + 2] = -(Y1 - y * gs); nr[k * 4] = nx / l * 127; nr[k * 4 + 1] = 127 / l; nr[k * 4 + 2] = nz / l * 127; k++; };
        for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) put(i, j, 0); for (let i = 0; i < w; i++) put(i, 0, 3); for (let i = 0; i < w; i++) put(i, N, 3); for (let i = 0; i < w; i++) put(0, i, 3); for (let i = 0; i < w; i++) put(N, i, 3);
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 4, true)); g.setIndex(index(1)); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.userData = { lods: [index(1), index(2), index(4), index(8)], c: g.boundingSphere.center, r: N * gs / 2, lod: 0 }; W.scene.add(m); W.tiles.push(m);
      }
      mat.side = T.DoubleSide; if (V && V.far) { V.land(mat, [X0, X1, Y0, Y1]); return; }
      // and on past the edge of the survey, out to where the haze closes in
      const n = 40, far = 1700, pos = [], nr = [], ix = [], ring = [0, 30, 90, 200, 420, 800, far], per = []; for (let i = 0; i < n; i++) per.push([X0 + (X1 - X0) * i / n, Y1]); for (let i = 0; i < n; i++) per.push([X1, Y1 - (Y1 - Y0) * i / n]); for (let i = 0; i < n; i++) per.push([X1 - (X1 - X0) * i / n, Y0]); for (let i = 0; i < n; i++) per.push([X0, Y0 + (Y1 - Y0) * i / n]);
      const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, mean = per.reduce((s, p) => s + W.ground(p[0], p[1]), 0) / per.length; ring.forEach((d, r) => per.forEach(p => { const dx = p[0] - cx, dy = p[1] - cy, f = 1 + d / Math.max(Math.abs(dx), Math.abs(dy)), h = W.ground(p[0], p[1]), t = Math.min(1, d / 420); pos.push(cx + dx * f, h + (mean - h) * t - (r ? 0 : 0.02), -(cy + dy * f)); nr.push(0, 1, 0); }));
      const m = per.length; for (let r = 0; r < ring.length - 1; r++) for (let i = 0; i < m; i++) { const a = r * m + i, b = r * m + (i + 1) % m, c = a + m, d = b + m; ix.push(a, b, c, b, d, c); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setIndex(ix); const e = new T.Mesh(g, mat); e.matrixAutoUpdate = false; e.frustumCulled = false; W.scene.add(e);
    }
    // Two pictures of the place from above. The first says where bluestone (red), concrete (green) and asphalt (blue)
    // lie, the second where playing fields (red), beds (green) and brick (blue) do; a third, coarser, where leaves fall.
    function paintGround() {
      const px = Q > 1 ? 4096 : Q > 0 ? 3072 : 2048, w = X1 - X0, h = Y1 - Y0, cv = (n, m) => { const c = D.createElement('canvas'); c.width = n; c.height = m; const g = c.getContext('2d', { alpha: false }); g.fillStyle = '#000'; g.fillRect(0, 0, n, m); g.globalCompositeOperation = 'lighter'; g.setTransform(n / w, 0, 0, -m / h, -X0 * n / w, Y1 * m / h); g.lineJoin = 'round'; g.lineCap = 'round'; return [c, g]; };
      const [ca, a] = cv(px, px), [cb, b] = cv(px, px), [cl, l] = cv(1024, 1024), COL = ['#f00', '#0f0', '#00f', '#0f0', '#00f'];
      const poly = (g, rings, c) => { g.fillStyle = c; g.beginPath(); rings.forEach(r => { r.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }); g.fill('evenodd'); }, line = (g, p, wd, c) => { g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
      place.areas.forEach(q => { const k = q[0]; if (k === 'turf') poly(b, q[1], '#f00'); else if (k === 'asphalt') poly(a, q[1], '#00f'); else if (k === 'paved') poly(a, q[1], '#f00'); else if (k === 'bed' || k === 'bark' || k === 'dirt') poly(b, q[1], '#0f0'); else if (k === 'track' || k === 'brick') poly(b, q[1], '#00f'); else if (k === 'wood') poly(l, q[1], '#700'); });
      // a planted bed along the foot of the older buildings
      place.buildings.forEach(B => { if (B.s === 'shop' || B.s === 'garage' || B.nobed) return; const old = EX.surf.FA[B.s].wall !== 'panel' && B.s !== 'concrete'; if (old) B.p.forEach(r => line(b, r.concat([r[0]]), B.s === 'house' ? 2.2 : 2.8, '#0f0')); });
      place.ways.forEach(q => { if (q[3]) return; const m = q[1], onB = m === 4; line(onB ? b : a, q[4], q[2] * (q[0] === 'f' ? 1.05 : 1), COL[m]); });
      if (opts.paint) opts.paint({ a, b, l, poly, line });
      const t = place.trees, rad = l.createRadialGradient(0, 0, 0, 0, 0, 1); rad.addColorStop(0, '#c00'); rad.addColorStop(0.6, '#800'); rad.addColorStop(1, '#000'); l.fillStyle = rad;
      for (let i = 0; i < t.length; i += 4) { if (EX.flora.lone(kindAt(t[i], t[i + 1], t[i + 2], t[i + 3]))) continue; const r = t[i + 3] * 1.7 + 1; l.save(); l.translate(t[i], t[i + 1]); l.scale(r, r); l.globalAlpha = 0.7; l.beginPath(); l.arc(0, 0, 1, 0, 7); l.fill(); l.restore(); }
      const tex = c => { const x = new T.CanvasTexture(c); x.flipY = false; x.wrapS = x.wrapT = T.ClampToEdgeWrapping; x.minFilter = T.LinearMipmapLinearFilter; x.magFilter = T.LinearFilter; x.generateMipmaps = true; x.anisotropy = Math.min(Q > 1 ? 8 : 4, R.capabilities.getMaxAnisotropy()); R.initTexture(x); c.width = c.height = 1; return x; };
      S.gu.uMapA.value = tex(ca); S.gu.uMapB.value = tex(cb); S.gu.uMapL.value = tex(cl);
    }
    // Ponds and pools lie at the lowest ground round them; water the survey gives a level to lies at that. A place with a
    // mirror (vista.js) also gets the calm of each sheet: 0 for a fountain, which only hints at what is round it.
    function addWater() {
      const v = [], ix = [], cm = []; const sheet = (r, y, calm) => { const V2 = T.Vector2, tr = T.ShapeUtils.triangulateShape(r[0].map(p => new V2(p[0], p[1])), r.slice(1).map(h => h.map(p => new V2(p[0], p[1])))), o = v.length / 3; [].concat(...r).forEach(p => { v.push(p[0], y, -p[1]); cm.push(calm); }); tr.forEach(f => ix.push(o + f[0], o + f[1], o + f[2])); if (calm && V) V.pool(r[0], y); };
      place.areas.forEach(q => { if (q[0] !== 'water') return; const r = q[1]; if (q[2] !== undefined) { const a = Math.abs(ringArea(r[0])); sheet(r, q[2], a < 60000 ? 1 : 0.45); return; } let y = 1e9; r[0].forEach(p => { y = Math.min(y, W.ground(p[0], p[1])); }); sheet(r, y + (Math.abs(ringArea(r[0])) < 900 ? 0.32 : 0.12), 0); });
      if (V && V.far) V.far.water.forEach(r => sheet(r, V.far.level, 0.4));
      if (!ix.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aCalm', new T.Float32BufferAttribute(cm, 1)); g.setIndex(ix); const mir = V && V.pools.length ? V.mirror : null;
      const m = PL.sea ? S.patch(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 1, side: T.DoubleSide }), { key: 'sea', sea: 1, mirror: V.mirror }) : S.patch(new T.MeshStandardMaterial({ color: new T.Color(0.014, 0.022, 0.020), roughness: 0.06, metalness: 0.35, side: T.DoubleSide }), { key: 'water', wet: 1, mirror: mir, normal: 'vec4 r1 = texture2D(uNoise, vWPos.xz * 0.21 + uTime * vec2(0.03, 0.02)), r2 = texture2D(uNoise, vWPos.xz * 0.57 - uTime * vec2(0.04, 0.05)); normal = normalize(normal + (viewMatrix * vec4(((r1.x + r2.y) - 1.0) * 0.09, 0.0, ((r1.y + r2.x) - 1.0) * 0.09, 0.0)).xyz);' }); W.water = new T.Mesh(g, m); W.scene.add(W.water);
    }

    /* ---------- trees ---------- */
    function Forest(kinds) {
      const L = this, F = EX.flora, geo = {}, near = Q > 1 ? 40 : Q > 0 ? 24 : 0, mid = Q > 1 ? 135 : Q > 0 ? 85 : 48, band = 5, sheets = {}, list = [];
      const mkGeo = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(o.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(o.nrm, 3)); g.setAttribute('uv', new T.BufferAttribute(o.uv, 2)); g.setAttribute('color', new T.BufferAttribute(o.col, 4, true)); g.setIndex(new T.BufferAttribute(o.idx, 1)); return g; };
      kinds.forEach(k => { geo[k.name + k.lod] = Object.assign({}, k, { bark: k.bark && mkGeo(k.bark), leaf: mkGeo(k.leaf) }); });
      // where every tree stands: the surveyed ones, then woods beyond the edge of the survey
      const add = (x, y, h, r, z) => {   // place.js can say what grows where (kind) and give a patch its own colours (tone)
        const k = kindAt(x, y, h, r), rnd = EX.kit.RNG(Math.round(x * 131 + y * 7919) + 5), v = rnd() < 0.5 ? 0 : 1, g = geo[F.KINDS[k].id + v + 0], sy = h / g.h * 1.02, sw = Math.max(F.KINDS[k].palm ? sy * 0.8 : sy * 0.62, Math.min(sy * 1.3, (r * 1.18 + 0.4) / g.w, F.KINDS[k].palm ? sy * 1.02 : F.KINDS[k].fir ? h * (F.KINDS[k].fir.slim ? 0.125 : 0.23) / g.w : 1e3)), yaw = rnd() * 6.283;
        list.push({ t: PL.tone && PL.tone(x, y, k), x, y: (z === undefined ? W.ground(x, y) : z) - 0.12, z: -y, k, v, sy, sw, c: Math.cos(yaw), s: Math.sin(yaw), yaw, u: rnd(), b: rnd() });
      };
      const t = place.trees; for (let i = 0; i < t.length; i += 4) add(t[i], t[i + 1], t[i + 2], t[i + 3]); L.surveyed = list.length;
      const rn = EX.kit.RNG(99), mean = W.ground((X0 + X1) / 2, (Y0 + Y1) / 2), cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2; let h0 = 0; for (let i = 0; i < 40; i++) h0 += W.ground(X0 + (X1 - X0) * i / 40, i % 2 ? Y0 : Y1) / 40;
      const want = Q > 1 ? 9000 : Q > 0 ? 5200 : 2400; if (V && V.far) { const q = V.far.t, st = Q > 0 ? 3 : 6; for (let i = 0; i < q.length; i += st) { const x = q[i], y = q[i + 1], d = Math.max(X0 - x, x - X1, Y0 - y, y - Y1); add(x, y, q[i + 2], Math.max(q[i + 2] * 0.27, d < 450 ? 4.2 : d < 1000 ? 6 : d < 1900 ? 9 : 15), V.height(x, y)); } } else if (opts.woods !== false) for (let i = 0; i < want; i++) { const d = 6 + Math.pow(rn(), 1.6) * 750, s = rn() * 4, f = rn() * 1.5 - 0.25, x = s < 1 ? X0 - d : s < 2 ? X1 + d : X0 + (X1 - X0) * f, y = s >= 3 ? Y0 - d : s >= 2 ? Y1 + d : Y0 + (Y1 - Y0) * f; if (EX.kit.vnoise(x * 0.009, y * 0.009) < 0.3) continue; const g = W.ground(Math.max(X0, Math.min(X1, x)), Math.max(Y0, Math.min(Y1, y))), h = 13 + rn() * 13; add(x, y, h, h * 0.26, g + (h0 - g) * Math.min(1, d / 420)); }
      L.list = list;
      L.season = name => { const s = F.SEASONS[name] || F.SEASONS.autumn; W.season = name; list.forEach(e => { const p = e.t && s[e.t] || s[F.KINDS[e.k].id]; let n = 0; p.forEach(q => { n += q[1]; }); let u = e.u * n, c = p[0][0]; for (const q of p) { if (u < q[1]) { c = q[0]; break; } u -= q[1]; } const v = 0.82 + 0.36 * e.b; e.col = [c[0] * v * 1.45, c[1] * v * 1.45, c[2] * v * 1.45]; }); S.gu.uGrassT.value.set(...(PL.earth ? PL.earth.tint || [1, 1, 1] : PL.grass ? PL.grass[name] : s.grass)); S.gu.uLeafy.value = s.leafy; if (W.grass) W.grass.tint(PL.grass ? PL.grass[name] : s.grass); L.at = null; petal.value = name === 'spring' ? 1 : 0; [['l50', 0], ['l51', 1], ['s5', 1]].forEach(q => { if (mats[q[0]]) mats[q[0]].map = leafOf(5, q[1]); }); };
      // materials: leaves and bark for each of the two grains near by, faded in and out by distance
      // (the plainer one is there in full before the finer one goes, so nothing thins out in between)
      const fades = [[-2, -1, near, near + band], [near ? near - band : -2, near ? near : -1, mid, mid + band], [mid - band, mid, 1e5, 1e6]].map(a => new T.Vector4(...a)), mats = {};
      const petal = { value: W.season === 'spring' ? 1 : 0 };
      const leafOf = (sheet, lod) => S.crown(sheet === 5 && W.season !== 'spring' ? 0 : sheet, lod), leafMat = (sheet, lod) => { const id = 'l' + sheet + lod; if (mats[id]) return mats[id]; const m = new T.MeshStandardMaterial({ map: leafOf(sheet, lod), roughness: 0.62, metalness: 0, vertexColors: true, side: T.DoubleSide, alphaTest: 0.42 }); return (mats[id] = S.patch(m, { crown: (sheet === 4 ? 0.18 : sheet === 6 ? 0.4 : sheet === 5 ? 0.7 : 0.62) * (PL.glow || 1), edge: sheet === 4 || sheet === 6 ? 0 : 0.45, cut: Q > 0 ? 1024 : 512, sway: lod ? 1 : 2, fade: 1, spec: PL.glow ? 0.2 : 0.5, petal: sheet === 5 ? petal : null, uniforms: { uFade: { value: fades[lod] } } })); };
      const barkMat = lod => mats['b' + lod] || (mats['b' + lod] = S.patch(new T.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }), { mode: 'bark', sway: 1, fade: 1, uniforms: { uFade: { value: fades[lod] }, uBarkL: { value: S.layer.bark } } }));
      const cap = Q > 1 ? [90, 900] : [50, 420], sets = [];
      const inst = (g, m, n, col) => { const x = new T.InstancedMesh(g, m, n); x.instanceMatrix.setUsage(T.DynamicDrawUsage); if (col) { x.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); x.instanceColor.setUsage(T.DynamicDrawUsage); } x.frustumCulled = false; x.count = 0; x.matrixAutoUpdate = false; return x; };
      F.KINDS.forEach((kd, k) => { for (let v = 0; v < 2; v++) for (let lod = near ? 0 : 1; lod < 2; lod++) { const g = geo[kd.id + v + lod], s = { k, v, lod, leaf: inst(g.leaf, leafMat(kd.sheet, lod), cap[lod], true), bark: g.bark ? inst(g.bark, barkMat(lod), cap[lod]) : null }; W.scene.add(s.leaf); if (s.bark) W.scene.add(s.bark); sets.push(s); } });
      // what casts the shadows: the plainest grain of each kind
      const shLeaf = sheet => mats['s' + sheet] || (mats['s' + sheet] = new T.MeshBasicMaterial({ map: leafOf(sheet, 1), alphaTest: 0.4, side: T.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 }));
      const shSets = F.KINDS.map((kd, k) => { const n = Math.max(1, (V && V.far ? list.slice(0, L.surveyed) : list).filter(e => e.k === k).length), g = geo[kd.id + '02'], s = { k, leaf: inst(g.leaf, shLeaf(kd.sheet), n), bark: g.bark ? inst(g.bark, shMat, n) : null }; shScene.add(s.leaf); if (s.bark) shScene.add(s.bark); return s; });
      const mtx = new Float32Array(16), M = (e, a, o) => { a[o] = e.c * e.sw; a[o + 1] = 0; a[o + 2] = -e.s * e.sw; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = e.sy; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = e.s * e.sw; a[o + 9] = 0; a[o + 10] = e.c * e.sw; a[o + 11] = 0; a[o + 12] = e.x; a[o + 13] = e.y; a[o + 14] = e.z; a[o + 15] = 1; };
      const reach = 170, casts = V && V.far ? list.slice(0, L.surveyed) : list; L.shadow = (x, z, whole) => { shSets.forEach(s => { let n = 0; casts.forEach(e => { if (e.k !== s.k || !whole && (Math.abs(e.x - x) > reach || Math.abs(e.z - z) > reach)) return; M(e, s.leaf.instanceMatrix.array, n * 16); if (s.bark) M(e, s.bark.instanceMatrix.array, n * 16); n++; }); [s.leaf, s.bark].forEach(m => { if (m) { m.count = n; m.instanceMatrix.needsUpdate = true; } }); }); };

      /* pictures of the trees from eight sides, for those far off */
      const AZ = 8, cell = Q > 1 ? 256 : 192, rows = F.KINDS.length, mkRT = () => { const t = new T.WebGLRenderTarget(cell * AZ, cell * rows, { depthBuffer: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }); t.texture.anisotropy = 2; return t; }, rtC = mkRT(), rtN = mkRT();
      const bake = (lm, nm) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: lm }, uN: { value: nm } }, vertexShader: 'attribute vec4 color; varying vec2 vU; varying vec3 vN; varying vec3 vC; void main(){ vU = uv; vC = color.rgb; vN = normalize((viewMatrix * vec4(normal, 0.0)).xyz); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vC; uniform sampler2D map; uniform float uN; void main(){ vec4 t = vec4(1.0); ' + (lm ? 't = texture2D(map, vU); if (t.a < 0.42) discard; ' : '') + 'vec3 c = ' + (lm ? 't.rgb * t.rgb * vC' : 'vec3(0.085, 0.065, 0.05)') + '; gl_FragColor = uN > 0.5 ? vec4(vN * 0.5 + 0.5, ' + (lm ? '1.0' : '0.0') + ') : vec4(sqrt(c), 1.0); }' });
      { const sc = new T.Scene(), cm = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100); R.setClearColor(0x000000, 0); [rtC, rtN].forEach((rt, p) => { rt.scissorTest = true; R.setRenderTarget(rt); R.setClearColor(p ? 0x8080ff : 0x59594d, 0); rt.viewport.set(0, 0, cell * AZ, cell * rows); rt.scissor.copy(rt.viewport); R.setRenderTarget(rt); R.clear();
        F.KINDS.forEach((kd, k) => { const g = geo[kd.id + '00'], a = [new T.Mesh(g.leaf, bake(leafOf(kd.sheet), p))]; if (g.bark) a.push(new T.Mesh(g.bark, bake(null, p))); a.forEach(m => { m.frustumCulled = false; sc.add(m); }); cm.left = -g.w * 1.04; cm.right = g.w * 1.04; cm.bottom = 0; cm.top = g.h * 1.04; cm.updateProjectionMatrix();
          for (let i = 0; i < AZ; i++) { const th = i / AZ * 6.28319; cm.position.set(Math.sin(th) * 50, 0, Math.cos(th) * 50); cm.lookAt(0, 0, 0); cm.updateMatrixWorld(); rt.texture.generateMipmaps = k === rows - 1 && i === AZ - 1; rt.viewport.set(i * cell, k * cell, cell, cell); rt.scissor.copy(rt.viewport); R.setRenderTarget(rt); R.autoClear = false; R.render(sc, cm); R.autoClear = true; }
          a.forEach(m => { sc.remove(m); m.material.dispose(); }); }); }); R.setRenderTarget(null); R.setClearColor(0x000000, 1); L.atlas = [rtC, rtN]; }
      // one flat card per tree, turned to the eye, lit by the way the leaves in its picture face (cov: the empty part of the picture is black, so a leaf's edge is divided by how much of it is leaf)
      const cg = new T.PlaneGeometry(1, 1); cg.translate(0, 0.5, 0); const N = list.length, card = new T.InstancedBufferGeometry(); card.index = cg.index; card.setAttribute('position', cg.attributes.position); card.setAttribute('normal', cg.attributes.normal); card.setAttribute('uv', cg.attributes.uv);
      const iA = new Float32Array(N * 4), iB = new Float32Array(N * 4), iC = new Float32Array(N * 3); list.forEach((e, i) => { const g = geo[F.KINDS[e.k].id + '00']; iA.set([e.x, e.y, e.z, e.yaw], i * 4); iB.set([g.w * 1.04 * e.sw * 2, g.h * 1.04 * e.sy, e.k, e.u], i * 4); }); card.setAttribute('iA', new T.InstancedBufferAttribute(iA, 4)); card.setAttribute('iB', new T.InstancedBufferAttribute(iB, 4)); card.setAttribute('iC', new T.InstancedBufferAttribute(iC, 3)); card.instanceCount = N;
      const cm = S.patch(new T.MeshStandardMaterial({ map: rtC.texture, roughness: 0.75, metalness: 0, alphaTest: 0.4, side: T.DoubleSide }), {
        key: 'card', crown: 0.5 * (PL.glow || 1), cut: cell * AZ, spec: PL.glow ? 0.1 : 0.3, uniforms: { uFade: { value: fades[2] }, uImpN: { value: rtN.texture }, uRows: { value: rows } },
        vert: ['attribute vec4 iA; attribute vec4 iB; attribute vec3 iC; uniform vec4 uFade; uniform float uRows; varying vec3 vRt; varying vec3 vFw; varying vec3 vIC; varying float vFd;\n',
          `vec3 tc = cameraPosition - iA.xyz; float hd = max(length(tc.xz), 0.001); vec3 fw = vec3(tc.x / hd, 0.0, tc.z / hd), rt = vec3(fw.z, 0.0, -fw.x); vFd = smoothstep(uFade.x, uFade.y, hd); float up = clamp(tc.y / hd * 0.5, -0.25, 0.85); vec3 uv3 = normalize(vec3(-fw.x * up, 1.0, -fw.z * up)); transformed = iA.xyz + rt * position.x * iB.x + uv3 * position.y * iB.y; if (vFd <= 0.0) transformed = vec3(0.0, -1e5, 0.0); vRt = rt; vFw = fw; vIC = iC; float az = (atan(fw.x, fw.z) - iA.w) / 6.28319 * 8.0; az = floor(az + 0.5 + (iB.w - 0.5) * 0.3); az = mod(az, 8.0); vMapUv = vec2((az + clamp(uv.x, 0.004, 0.996)) / 8.0, (iB.z + clamp(uv.y, 0.004, 0.996)) / uRows);\n`],
        frag: ['uniform sampler2D uImpN; varying vec3 vRt; varying vec3 vFw; varying vec3 vIC; varying float vFd;', 'if (diffuseColor.a < 0.4) discard; float cov = max(texture2D(map, vMapUv).a, 0.05); diffuseColor.rgb /= cov * cov; if (vFd < 1.0 && fract(sin(dot(floor(vMapUv * vec2(200.0, 125.0)), vec2(12.9898, 78.233))) * 43758.5453) > vFd) discard; vec4 nt = texture2D(uImpN, vMapUv) / cov; vec3 nl = nt.xyz * 2.0 - 1.0; gWN = normalize(vRt * nl.x + vec3(0.0, 1.0, 0.0) * nl.y + vFw * nl.z); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vIC, min(nt.a, 1.0));'],
        normal: 'normal = normalize((viewMatrix * vec4(gWN, 0.0)).xyz);', worldN: 'vec3(0.0, 1.0, 0.0)' });
      const cards = new T.Mesh(card, cm); cards.frustumCulled = false; cards.matrixAutoUpdate = false; W.scene.add(cards); L.cards = cards;
      const recolour = () => { list.forEach((e, i) => { iC[i * 3] = e.col[0]; iC[i * 3 + 1] = e.col[1]; iC[i * 3 + 2] = e.col[2]; }); card.attributes.iC.needsUpdate = true; };

      /* shrubs along the walls */
      const sh = []; place.buildings.forEach((B, no) => {
        const modern = !EX.surf.FA[B.s] || B.s === 'shop' || B.s === 'garage' || B.s === 'glass' || B.nobed; if (modern) return; const r = B.p[0], rnd = EX.kit.RNG(no * 17 + 3), a = ringArea(r) > 0 ? 1 : -1;
        for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 3) continue; const nx = (q[1] - p[1]) / l * a, ny = -(q[0] - p[0]) / l * a, dense = rnd() < 0.55 ? 1.25 : 3.2; for (let d = 1; d < l - 1; d += dense * (0.8 + 0.5 * rnd())) { const off = 0.75 + rnd() * 0.35, x = p[0] + (q[0] - p[0]) * d / l + nx * off, y = p[1] + (q[1] - p[1]) * d / l + ny * off; if (rnd() < 0.25) continue; sh.push([x, y, 0.7 + rnd() * 0.7, 0.55 + rnd() * 0.75, rnd()]); } }
      });
      const clear = W.clearings = (W.built.doors || []).concat(...W.built.passages.map(p => { const o = []; for (let i = 0; i <= 6; i++) o.push([p[0] + (p[2] - p[0]) * (i / 6 * 1.4 - 0.2), p[1] + (p[3] - p[1]) * (i / 6 * 1.4 - 0.2)]); return o; })), hash = {}; clear.forEach(c => { const k = Math.floor(c[0] / 6) + '_' + Math.floor(c[1] / 6); (hash[k] = hash[k] || []).push(c); });
      const blocked = (x, y) => { const i = Math.floor(x / 6), j = Math.floor(y / 6); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((hash[(i + a) + '_' + (j + b)] || []).some(c => Math.hypot(c[0] - x, c[1] - y) < 2.7)) return true; return false; };
      const shr = sh.filter(e => !blocked(e[0], e[1])).concat((() => { const o = [], a = place.shrubs || []; for (let i = 0; i < a.length; i += 4) o.push([a[i], a[i + 1], a[i + 3] * 2, a[i + 2], 0.5]); return o; })()).map(e => ({ x: e[0], z: -e[1], y: W.ground(e[0], e[1]) - 0.05, sw: e[2] * 1.5, sy: e[3], c: Math.cos(e[4] * 40), s: Math.sin(e[4] * 40), col: e[4] < 0.75 ? [0.07 + e[4] * 0.05, 0.12 + e[4] * 0.05, 0.035] : [0.30, 0.10 + (e[4] - 0.75) * 0.5, 0.04] }));
      const sFar = Q > 1 ? 120 : 60, sm = S.patch(new T.MeshStandardMaterial({ map: S.crown(0), roughness: 0.6, metalness: 0, vertexColors: true, side: T.DoubleSide, alphaTest: 0.42 }), { crown: 0.35, edge: 0.45, cut: 1024, spec: 0.5, fade: 1, uniforms: { uFade: { value: new T.Vector4(-2, -1, sFar - 10, sFar) } } }), shI = inst(geo.shrub0.leaf || geo.shrub0.leaf, sm, Q > 1 ? 1400 : 500, true); if (Q > 0) W.scene.add(shI);

      L.update = (x, z) => {
        if (L.at && Math.hypot(L.at[0] - x, L.at[1] - z) < 2.5) return; if (!L.at) recolour(); L.at = [x, z]; sets.forEach(s => { s.n = 0; });
        const R2 = (mid + band + 4) * (mid + band + 4), r0 = near + band + 3; for (let i = 0; i < L.surveyed; i++) { const e = list[i], dx = e.x - x, dz = e.z - z, d2 = dx * dx + dz * dz; if (d2 > R2) continue; const d = Math.sqrt(d2);
          for (const s of sets) { if (s.k !== e.k || s.v !== e.v || (s.lod === 0 ? d > r0 : d < near - band - 3) || s.n >= cap[s.lod]) continue; M(e, s.leaf.instanceMatrix.array, s.n * 16); s.leaf.instanceColor.array.set(e.col, s.n * 3); if (s.bark) M(e, s.bark.instanceMatrix.array, s.n * 16); s.n++; } }
        sets.forEach(s => { s.leaf.count = s.n; s.leaf.instanceMatrix.needsUpdate = s.leaf.instanceColor.needsUpdate = true; if (s.bark) { s.bark.count = s.n; s.bark.instanceMatrix.needsUpdate = true; } });
        let n = 0; const m = shI.instanceMatrix.count; for (const e of shr) { if (n >= m) break; if (Math.abs(e.x - x) > sFar || Math.abs(e.z - z) > sFar) continue; M(e, shI.instanceMatrix.array, n * 16); shI.instanceColor.array.set(e.col, n * 3); n++; } shI.count = n; shI.instanceMatrix.needsUpdate = shI.instanceColor.needsUpdate = true;
      };
      L.season(W.season);
    }

    /* ---------- grass: blades that stay round the visitor's feet ---------- */
    function Grass() {
      const rad = Q > 1 ? 24 : 13, gap = Q > 1 ? 0.27 : 0.3, n = Math.floor(rad * 2 / gap), per = n * gap, rnd = EX.kit.RNG(5), pos = [], nr = [], ix = [], bl = Q > 1 ? 9 : 6;
      for (let i = 0; i < bl; i++) { const a = rnd() * 6.283, x = (rnd() - 0.5) * gap * 1.3, z = (rnd() - 0.5) * gap * 1.3, h = 0.045 + rnd() * 0.05, w = 0.0045 + rnd() * 0.003, l = (rnd() - 0.3) * 0.06, c = Math.cos(a), s = Math.sin(a), o = pos.length / 3; pos.push(x - c * w, 0, z - s * w, x + c * w, 0, z + s * w, x + c * w * 0.7 - s * l * 0.4, h * 0.6, z + s * w * 0.7 + c * l * 0.4, x - c * w * 0.7 - s * l * 0.4, h * 0.6, z - s * w * 0.7 + c * l * 0.4, x - s * l, h, z + c * l); for (let k = 0; k < 5; k++) nr.push(-s * 0.3, 1, c * 0.3); ix.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4); }
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nr, 3)); g.setIndex(ix); const p = new Float32Array(n * n * 4); let k = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { p[k++] = (i + rnd()) * gap; p[k++] = (j + rnd()) * gap; p[k++] = rnd() * 6.283; p[k++] = rnd(); } g.setAttribute('iP', new T.InstancedBufferAttribute(p, 4)); g.instanceCount = n * n;
      const col = new T.Vector3(1, 1, 1), m = S.patch(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, side: T.DoubleSide }), { key: 'grass', crown: 0.5, spec: 0.25, uniforms: { uPer: { value: per }, uRad: { value: rad }, uMapA: S.gu.uMapA, uMapB: S.gu.uMapB, uCol2: { value: col } },
        vert: ['attribute vec4 iP; uniform float uPer; uniform float uRad; uniform sampler2D uMapA; uniform sampler2D uMapB; uniform sampler2D uHgt; uniform vec4 uWorld; varying vec3 vGC;\n',
          'vec2 gc = cameraPosition.xz, gp = iP.xy + uPer * floor((gc - iP.xy) / uPer + 0.5), gq = (gp - uWorld.xy) * uWorld.zw; vec4 ma = texture2D(uMapA, gq), mb = texture2D(uMapB, gq); float bare = max(max(max(ma.r, ma.g), max(ma.b, mb.g)), max(mb.b, mb.r)); float gd = distance(gp, gc); float lush = texture2D(uNoise, gp * 0.05).r; float gk = (1.0 - smoothstep(0.22, 0.42, bare)) * (1.0 - smoothstep(uRad * 0.62, uRad, gd)) * mix(0.55, 1.25, lush) * (0.75 + 0.5 * iP.w); float cz = cos(iP.z), sz = sin(iP.z); vec3 b0 = position; b0.xz = mat2(cz, -sz, sz, cz) * b0.xz; b0.xz *= 1.0 + gd * 0.05; vec4 wn = texture2D(uNoise, gp * 0.03 + uTime * vec2(0.05, 0.03)), wn2 = texture2D(uNoise, gp * 0.4 + uTime * vec2(0.2, 0.15)); b0.xz += ((wn.xy - 0.5) * 0.05 + (wn2.xy - 0.5) * 0.02) * uWind * (b0.y / 0.08); transformed = vec3(gp.x + b0.x, texture2D(uHgt, gq).r + b0.y * gk - 0.004, gp.y + b0.z); if (gk < 0.12 || gq.x < 0.0 || gq.y < 0.0 || gq.x > 1.0 || gq.y > 1.0) transformed = vec3(0.0, -1e5, 0.0); float dry = step(0.93, fract(iP.w * 7.3)); vGC = mix(vec3(0.070, 0.098, 0.026), vec3(0.112, 0.140, 0.038), clamp(b0.y / 0.09, 0.0, 1.0)) * (0.82 + 0.36 * fract(iP.w * 13.7)) * mix(vec3(1.0), vec3(1.25, 1.06, 0.85), dry);\n'],
        frag: ['varying vec3 vGC; uniform vec3 uCol2;', 'diffuseColor.rgb = vGC * uCol2; gAO = 0.85;'], worldN: 'vec3(0.0, 1.0, 0.0)' });
      m.onBeforeCompile = (f => sh => { f(sh); sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(vec3(normal.x * 0.4, 1.0, normal.z * 0.4));'); })(m.onBeforeCompile);
      const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; W.scene.add(mesh); this.mesh = mesh; this.tint = c => col.set(c[0], c[1], c[2]);
    }

    /* ---------- shadows ---------- */
    let near = null, far = null, nearAt = null, farDue = true;
    function makeShadows() {
      const mk = n => { const t = new T.WebGLRenderTarget(n, n, { format: T.RedFormat, type: T.UnsignedByteType, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); const d = t.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; return { t, n, cam: new T.OrthographicCamera(-1, 1, 1, -1, 1, 2000), m: new T.Matrix4() }; };
      near = mk(Q > 1 ? 4096 : Q > 0 ? 2048 : 1536); far = mk(Q > 1 ? 4096 : Q > 0 ? 3072 : 2048); near.half = Q > 1 ? 80 : 62; U.uShN.value = near.t.depthTexture; U.uShF.value = far.t.depthTexture; U.uShNM.value = near.m; U.uShFM.value = far.m;
      far.half = Math.hypot(X1 - X0, Y1 - Y0) / 2 * 1.02; const nt = near.half * 2 / near.n, ft = far.half * 2 / far.n; U.uShP.value.set(2.2 / near.n, 1.9 / far.n, nt * 1.4 + 0.015, ft * 1.6);
    }
    const bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), rgt = new T.Vector3(), upv = new T.Vector3();
    function shoot(s, x, y, z, half) {
      const d = U.uSunDir.value, c = s.cam; c.up.copy(Math.abs(d.y) > 0.98 ? new T.Vector3(1, 0, 0) : up); c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = 2400; c.updateProjectionMatrix();
      c.position.set(d.x, d.y, d.z); c.lookAt(0, 0, 0); c.updateMatrixWorld(); // keep the picture's grain still as it follows the visitor
      const tx = half * 2 / s.n; rgt.setFromMatrixColumn(c.matrixWorld, 0); upv.setFromMatrixColumn(c.matrixWorld, 1); v.set(x, y, z); const a = v.dot(rgt), b = v.dot(upv); v.addScaledVector(rgt, Math.round(a / tx) * tx - a).addScaledVector(upv, Math.round(b / tx) * tx - b);
      c.position.set(v.x + d.x * 1100, v.y + d.y * 1100, v.z + d.z * 1100); c.updateMatrixWorld(); s.m.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse.copy(c.matrixWorld).invert());
      R.setRenderTarget(s.t); R.clear(); R.render(shScene, c); R.setRenderTarget(null);
    }
    function shadows(cp) {
      if (farDue) { farDue = false; W.trees.shadow(0, 0, true); shoot(far, (X0 + X1) / 2, W.ground((X0 + X1) / 2, (Y0 + Y1) / 2), -(Y0 + Y1) / 2, far.half); nearAt = null; }
      const h = near.half, fx = cp.x + v.set(0, 0, -1).transformDirection(cam.matrixWorld).x * h * 0.45, fz = cp.z + v.z * h * 0.45;
      if (!nearAt || Math.hypot(nearAt[0] - fx, nearAt[1] - fz) > h * 0.16) { nearAt = [fx, fz]; W.trees.shadow(fx, fz, false); shoot(near, fx, W.ground(fx, -fz), fz, h); }
    }

    /* ---------- each frame ---------- */
    W.setTime = (hours, decl) => { if (decl !== undefined) W.decl = decl; W.hours = hours; W.light.set(hours, W.decl); W.light.relight(); farDue = true; };
    W.setSeason = s => { W.trees.season(s); if (W.vines) W.vines.season(s); };
    W.resize = (cw, ch, scale) => { const dpr = Math.min(G.devicePixelRatio || 1, Q > 1 ? 2 : Q > 0 ? 1.5 : 1.25), budget = Q > 1 ? 3.4e6 : Q > 0 ? 1.7e6 : 0.9e6, k = Math.min(1, Math.sqrt(budget / (cw * dpr * ch * dpr))) * (scale || 1), w = Math.max(64, Math.round(cw * dpr * k)), h = Math.max(64, Math.round(ch * dpr * k)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); W.screen.resize(w, h); if (V) V.size(w, h); };
    W.draw = dt => {
      R.info.reset(); U.uTime.value += dt || 0; W.light.uni.uTime.value = U.uTime.value; const p = cam.position; cam.updateMatrixWorld();
      W.trees.update(p.x, p.z); W.tiles.forEach(m => { const u = m.userData, d = Math.max(0, Math.hypot(u.c.x - p.x, u.c.z - p.z) - u.r * 1.2) + Math.max(0, p.y - u.c.y - 10), l = d < 60 ? 0 : d < 190 ? 1 : d < 480 ? 2 : 3; if (l !== u.lod) { u.lod = l; m.geometry.setIndex(u.lods[l]); } });
      if (PL.close) { const n = PL.close.some(c => Math.hypot(p.x - c[0], -p.z - c[1]) < c[2] && p.y > c[3] && p.y < c[4]) ? 0.08 : NEAR; if (n !== cam.near) { cam.near = n; cam.updateProjectionMatrix(); } }   // tight places: the view may start closer to the eye
      W.light.follow(cam); if (W.live) W.live(U.uTime.value);
      { const o = Math.min(S.indoors(p.x, p.y, p.z), Math.max(W.open(p.x, -p.z), Math.min(1, (p.y - W.ground(p.x, -p.z)) / 16))), e = 1 + 0.75 * Math.pow(1 - Math.min(1, o / 0.85), 1.3); W.expo = W.expo === undefined || !dt || dt < 0 ? e : W.expo + (e - W.expo) * Math.min(1, dt * 1.6); }   // the eye opens up under trees and archways
      shadows(p); if (V) V.reflect(cam, [W.water, W.grass && W.grass.mesh, V.spray].filter(Boolean)); W.screen.draw(cam);
    };
    W.dispose = () => { try { W.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); W.screen.dispose(); if (V) V.dispose(); [near, far].forEach(s => { s.t.depthTexture.dispose(); s.t.dispose(); }); R.dispose(); R.forceContextLoss(); } catch (e) {} };
  };
})(window);
