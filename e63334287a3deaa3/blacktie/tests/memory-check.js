/*
 * Agent 00X: what a mission leaves on the graphics card. `node e63334287a3deaa3/blacktie/tests/memory-check.js [part]`.
 * Each mission and job is started six times over. The people in it bring textures and shapes of their own (every body has its
 * bones in small textures), and all of them must be gone again by the next start: the counts of the last start may not be above
 * the second's by more than a few (a passer-by not seen before keeps the pictures of a body that everybody of that kind shares).
 * low, high: the quality. Q=1 prints every count.
 */
const { ok, page, run } = require('./lib');
const starts = (q, ids) => async b => {
  const p = await page(b, { q }); await p.waitForFunction('window.__late', null, { timeout: 180000 });
  const r = await p.evaluate(ids => {
    const t = __RP__, R = RP.R, I = R.renderer.info.memory, out = {};
    // people who have left are let go of, and nobody who is still here is: every skinned mesh in the picture has its bones
    const live = () => { let n = 0; RP.R.scene.traverse(o => { if (o.isSkinnedMesh && o.skeleton.boneTexture) n++; }); return n; };
    for (const id of ids || RP.missions.order) { out[id] = []; for (let i = 0; i < 6; i++) { t.start(id); t.step(1); RP._noDraw = true; t.step(20); RP._noDraw = false; t.step(2); out[id].push([I.textures, I.geometries, live()]); } }
    return { q: R.qname, out };
  }, ids);
  ok(r.q === q, 'the quality asked for', r.q);
  for (const id in r.out) { const c = r.out[id]; if (process.env.Q) console.log(q, id, c.map(x => x.join('/')).join('  '));
    // (the bones in use differ from start to start, with who is near enough to be drawn: only what is not in use counts)
    const own = c.map(x => x[0] - x[2]), a = Math.max(own[1], own[2]), g = Math.max(c[1][1], c[2][1]);
    ok(own[5] - a <= 3 && c[5][1] - g <= 12, id + ' (' + q + '): starting it again leaves nothing behind', c); }
};
run({ low: starts('low'), high: starts('high', ['villa', 'chase', 'free', 'job-high', 'job-cases']) });
