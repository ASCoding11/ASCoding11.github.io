/*
 * Agent 00X: what a mission leaves on the graphics card. `node e63334287a3deaa3/blacktie/tests/memory-check.js [part]`.
 * Each mission and job is started six times over. The people in it bring textures and shapes of their own (every body has its
 * bones in small textures), and all of them must be gone again by the next start: the counts of the last start may not be above
 * the second's by more than a few (a passer-by not seen before keeps the pictures of a body that everybody of that kind shares).
 * low, high: the quality; worn, worn2: the same with the Locker's earned looks on. Q=1 prints every count.
 */
const { ok, page, run } = require('./lib');
const starts = (q, ids, worn) => async b => {
  const p = await page(b, { q, query: worn ? '&locker=1' : '' }); await p.waitForFunction('window.__late', null, { timeout: 180000 });
  const r = await p.evaluate(([ids, worn]) => {
    const t = __RP__, R = RP.R, I = R.renderer.info.memory, out = {};
    // people who have left are let go of, and nobody who is still here is: every skinned mesh in the picture has its bones
    const live = () => { let n = 0; RP.R.scene.traverse(o => { if (o.isSkinnedMesh && o.skeleton.boneTexture) n++; }); return n; };
    const K = worn && RP.Locker.kit, w = K && K.parse(worn), mats = {}; if (K) Object.keys(w).forEach(s => K.wear(s, w[s]));
    for (const id of ids || RP.missions.order) { out[id] = []; for (let i = 0; i < 6; i++) { t.start(id); t.step(1); RP._noDraw = true; t.step(20); RP._noDraw = false; t.step(2); if (K) RP.G.player.actor.meshes.forEach(o => { mats[o.material.uuid] = 1; }); out[id].push([I.textures, I.geometries, live()]); } }
    return { q: R.qname, out, wire: K && K.wire(), mats: Object.keys(mats).length, one: K && new Set(RP.G.player.actor.meshes.map(o => o.material.uuid)).size };
  }, [ids, worn]);
  if (worn) ok(r.wire === worn && r.mats === r.one, worn + ' worn, and every start uses the same materials for it', [r.wire, r.mats, r.one]);
  ok(r.q === q, 'the quality asked for', r.q);
  for (const id in r.out) { const c = r.out[id]; if (process.env.Q) console.log(q, worn || '', id, c.map(x => x.join('/')).join('  '));
    // (the bones in use differ from start to start, with who is near enough to be drawn: only what is not in use counts)
    const own = c.map(x => x[0] - x[2]), a = Math.max(own[1], own[2]), g = Math.max(c[1][1], c[2][1]);
    ok(own[5] - a <= 3 && c[5][1] - g <= 12, id + ' (' + q + (worn ? ', ' + worn : '') + '): starting it again leaves nothing behind', c); }
};
run({ low: starts('low'), high: starts('high', ['villa', 'chase', 'tail', 'free', 'job-high', 'job-cases']),
  worn: starts('high', ['villa', 'chase'], 's63f63g63c63'), worn2: starts('low', ['villa', 'chase'], 's64f63g63c64') });
