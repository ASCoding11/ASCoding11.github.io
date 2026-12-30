/*
 * What can be seen from where in the mine, so the game need not draw what is behind the rock (Mt.see in js/mat.js).
 *
 *   python3 -m http.server 8000 (from the repo's root)   then   PORT=8000 node tools/world/see.js [holes]
 *
 * It opens the real chapter. Every piece of the mine becomes a cloud of points, one for each half metre of it that has something in it, so a lamp at the
 * far end of a tunnel counts as much as a wall. Then, from several heights over every spot of a grid, it draws how far away the rock is all six ways
 * round, and a piece can be seen if any of its points is nearer than the rock in that direction (give or take a pixel and half a metre). Only rock hides
 * things. A spot also gets what its neighbours see, so nothing pops up as you come round a corner. The answer goes into assets/world/mine.json as `see`.
 * mine.py writes that file without it, and without it everything is drawn: run this again after mine.py and pack.mjs (about ten minutes). With `holes`
 * it writes nothing, and lists the places from which the rock can be seen through.
 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), PORT = process.env.PORT || 8000, HOLES = process.argv[2] === 'holes', OUT = process.env.OUT || path.join(__dirname, '../../assets/world/mine.json');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } });
  p.on('pageerror', e => console.log('ERROR', e.message)); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto('http://127.0.0.1:' + PORT + '/e63334287a3deaa3/stormrig/?test&q=low&ch=2&cp=0', { waitUntil: 'load' }); await p.waitForFunction('window.SR && SR.G && SR.G.running', null, { timeout: 120000 });
  console.log('points', await p.evaluate(() => {
    const T = THREE, W = SR.W, lv = SR.G.level.lv, r = SR.R.renderer, c = W.cave, N = 96, CELL = 1.25, VOX = .5, sc = new T.Scene(), all = [].concat(lv.rock, lv.still, lv.fine).sort((a, b) => a.name < b.name ? -1 : 1), cam = new T.PerspectiveCamera(90, 1, .06, 200);
    const rt = new T.WebGLRenderTarget(N * 3, N * 2, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }), px = new Uint8Array(N * N * 6 * 4), dep = new Float32Array(N * N * 6), far = new Float32Array(N * N * 6), old = new T.Color(); r.shadowMap.autoUpdate = false;
    const mat = new T.ShaderMaterial({ side: lv.rockMat.side, vertexShader: 'varying vec3 p; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); p = q.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'varying vec3 p; void main(){ float d = min(length(p), 254.0); gl_FragColor = vec4((floor(d) + 1.0) / 255.0, fract(d), 0.0, 1.0); }' });
    lv.rock.forEach(m => { const q = new T.Mesh(m.geometry, mat); q.matrixAutoUpdate = false; q.matrix.copy(m.matrix); q.matrixWorld.copy(m.matrix); q.matrixWorldAutoUpdate = false; sc.add(q); });
    // the points: every triangle is dotted over so finely that none of the half metre cubes it runs through is missed; each cube keeps one
    const pts = all.map(m => { const g = m.geometry, at = g.attributes.position, ix = g.index, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), q = new T.Vector3(), seen = new Map(); for (let i = 0; i < ix.count; i += 3) { A.fromBufferAttribute(at, ix.getX(i)).applyMatrix4(m.matrix); B.fromBufferAttribute(at, ix.getX(i + 1)).applyMatrix4(m.matrix); C.fromBufferAttribute(at, ix.getX(i + 2)).applyMatrix4(m.matrix); const n = Math.min(60, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / (VOX * .6))); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { q.copy(A).multiplyScalar(1 - (u + v) / n).addScaledVector(B, u / n).addScaledVector(C, v / n); const k = Math.floor(q.x / VOX) + ',' + Math.floor(q.y / VOX) + ',' + Math.floor(q.z / VOX); if (!seen.has(k)) seen.set(k, [q.x, q.y, q.z]); } } return Float32Array.from([].concat(...seen.values())); });
    const x0 = c.x0, z0 = c.z0, nx = Math.ceil(c.nx * c.cell / CELL), nz = Math.ceil(c.nz * c.cell / CELL), words = Math.ceil(all.length / 32), bits = new Uint32Array(nx * nz * words), on = new Uint8Array(nx * nz), hole = [];
    const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((f, i) => { cam.up.set(0, f[1] ? 0 : 1, f[1] ? 1 : 0); cam.position.set(0, 0, 0); cam.lookAt(f[0], f[1], f[2]); cam.updateMatrixWorld(); return { m: cam.matrixWorld.clone(), r: new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u: new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1) }; });
    const S = window.__see = { names: all.map(m => m.name), nx, nz, x0, z0, cell: CELL, words, bits, on, hole, tris: all.map(m => m.geometry.index.count / 3), n: 0, away: 0 }; cam.matrixAutoUpdate = false;
    S.look = (x, y, z, k, holes) => {
      r.setRenderTarget(rt); r.getClearColor(old); const oa = r.getClearAlpha(); r.setClearColor(0, 1); r.clear(); r.autoClear = false;
      F.forEach((f, i) => { rt.viewport.set(i % 3 * N, (i / 3 | 0) * N, N, N); rt.scissor.copy(rt.viewport); r.setRenderTarget(rt); cam.matrix.copy(f.m).setPosition(x, y, z); cam.matrixWorldNeedsUpdate = true; cam.updateMatrixWorld(true); r.render(sc, cam); });
      rt.viewport.set(0, 0, N * 3, N * 2); rt.scissor.copy(rt.viewport); r.readRenderTargetPixels(rt, 0, 0, N * 3, N * 2, px); r.autoClear = true; r.setRenderTarget(null); r.setClearColor(old, oa); S.n++;
      let away = 0, i, j, f; for (f = 0; f < 6; f++) for (j = 0; j < N; j++) for (i = 0; i < N; i++) { const q = ((j + (f / 3 | 0) * N) * N * 3 + i + f % 3 * N) * 4, v = px[q]; dep[(f * N + j) * N + i] = v ? v - 1 + px[q + 1] / 255 : 1e9; if (!v && f !== 2) away++; }
      // an eye that sees out sideways or downwards stands behind the skin of the rock, where no camera goes: it does not count
      if (away > 250) { S.away++; return; } if (holes) { if (away > 2) hole.push([away, +x.toFixed(1), +y.toFixed(1), +z.toFixed(1)]); return; } on[k] = 1;
      for (f = 0; f < 6; f++) for (j = 0; j < N; j++) for (i = 0; i < N; i++) { let m = 0; for (let b = Math.max(0, j - 1); b <= Math.min(N - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(N - 1, i + 1); a++) { const d = dep[(f * N + b) * N + a]; if (d > m) m = d; } far[(f * N + j) * N + i] = m + .5; }
      for (let q = 0; q < pts.length; q++) { const w = k * words + (q >> 5), bit = 1 << (q & 31); if (bits[w] & bit) continue; const P = pts[q]; for (let n = 0; n < P.length; n += 3) { const dx = P[n] - x, dy = P[n + 1] - y, dz = P[n + 2] - z, ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz), m = Math.max(ax, ay, az); f = m === ax ? dx > 0 ? 0 : 1 : m === ay ? dy > 0 ? 2 : 3 : dz > 0 ? 4 : 5; const B = F[f], u = (dx * B.r.x + dy * B.r.y + dz * B.r.z) / m, v = (dx * B.u.x + dy * B.u.y + dz * B.u.z) / m; i = Math.min(N - 1, (u * .5 + .5) * N | 0); j = Math.min(N - 1, (v * .5 + .5) * N | 0); if (dx * dx + dy * dy + dz * dz < far[(f * N + j) * N + i] ** 2) { bits[w] |= bit; break; } } }
    };
    S.row = (j, holes) => { for (let i = 0; i < nx; i++) { const k = j * nx + i; [[.5, .5], [.15, .15], [.85, .15], [.15, .85], [.85, .85]].forEach((o, n) => { const x = x0 + (i + o[0]) * CELL, z = z0 + (j + o[1]) * CELL; if (W.caveD(x, z) < .2) return; const fl = W.terrainH(x, z), top = W.ceiling(x, z); for (const h of n ? [.9, 1.9] : [.35, 1.7, 3.2, 5.5, 8.5, 12, 16, 21, 27, 34, 42]) if (fl + h < top - .25) S.look(x, fl + h, z, k, holes); }); } return S.n; };
    return pts.reduce((a, q) => a + q.length / 3, 0);
  }));
  const nz = await p.evaluate('__see.nz'), t0 = Date.now(); for (let j = 0; j < nz; j++) { const n = await p.evaluate(([j, h]) => __see.row(j, h), [j, HOLES]); if (j % 10 === 0) console.log('row', j, 'of', nz, 'views', n, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
  if (HOLES) { const h = await p.evaluate(() => __see.hole.sort((a, b) => b[0] - a[0])); console.log(h.length + ' views with holes'); h.slice(0, 60).forEach(q => console.log(q.join(' '))); await b.close(); return; }
  const out = await p.evaluate(() => {
    const S = __see, { nx, nz, words: w, bits, on } = S, wide = new Uint32Array(bits.length), has = new Uint8Array(on.length), sets = new Map([['', 0]]), list = [''], of = new Uint16Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const I = i + a, J = j + b, q = J * nx + I; if (I < 0 || J < 0 || I >= nx || J >= nz || !on[q]) continue; has[k] = 1; for (let n = 0; n < w; n++) wide[k * w + n] |= bits[q * w + n]; } }
    let sum = 0, cnt = 0, worst = 0; const total = S.tris.reduce((a, b) => a + b, 0); for (let k = 0; k < has.length; k++) { if (!has[k]) continue; const key = Array.from(wide.subarray(k * w, k * w + w)).map(v => (v >>> 0).toString(36)).join('.'); if (!sets.has(key)) { sets.set(key, list.length); list.push(key); } of[k] = sets.get(key); if (on[k]) { let t = 0; S.tris.forEach((n, i) => { if (wide[k * w + (i >> 5)] >>> (i & 31) & 1) t += n; }); sum += t; cnt++; worst = Math.max(worst, t); } }
    const run = []; for (let k = 0; k < of.length;) { let n = 1; while (k + n < of.length && of[k + n] === of[k]) n++; run.push(of[k], n); k += n; }   // the grid as runs of the same number
    return { see: { x0: S.x0, z0: S.z0, cell: S.cell, nx, nz, names: S.names, sets: list.slice(1), run }, say: { spots: cnt, views: S.n, behind: S.away, sets: list.length - 1, total, mean: Math.round(sum / cnt), worst } };
  });
  const j = JSON.parse(fs.readFileSync(OUT)); j.see = out.see; fs.writeFileSync(OUT, JSON.stringify(j)); console.log(out.say, fs.statSync(OUT).size); await b.close();
})();
