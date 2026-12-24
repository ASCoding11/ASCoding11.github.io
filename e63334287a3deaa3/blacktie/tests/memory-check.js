/*
 * Agent 00X: what a mission leaves on the graphics card. `node e63334287a3deaa3/blacktie/tests/memory-check.js [part]`.
 * Each mission and job is started over and over. The people in it bring textures and shapes of their own (every body has its
 * bones in small textures), and all of them must be gone again by the next start. A passer-by or a car's colour not seen before
 * does bring something that everybody of that kind shares from then on, and who turns up is left to luck: so the counts may grow
 * at first, but they have to come to rest, five starts in a row without a new high. (With anything left behind they never do.)
 * low, high: the quality; worn, worn2: the same with looks from the Locker on. Q=1 prints every count.
 */
const { ok, page, run } = require('./lib');
const starts = (q, ids, worn) => async b => {
  const p = await page(b, { q, query: worn ? '&locker=1' : '' }); await p.waitForFunction('window.__late', null, { timeout: 180000 });
  const r = await p.evaluate(([ids, worn]) => {
    const t = __RP__, R = RP.R, I = R.renderer.info.memory, out = {};
    // people who have left are let go of, and nobody who is still here is: every skinned mesh in the picture has its bones
    const live = () => { let n = 0; RP.R.scene.traverse(o => { if (o.isSkinnedMesh && o.skeleton.boneTexture) n++; }); return n; };
    const K = worn && RP.Locker.kit, w = K && K.parse(worn), mats = {}; if (K) Object.keys(w).forEach(s => K.wear(s, w[s]));
    for (const id of ids || RP.missions.order) {
      const c = out[id] = []; let top = [0, 0], still = 0;
      while (still < 5 && c.length < 40) {
        t.start(id); t.step(1); RP._noDraw = true; t.step(20); RP._noDraw = false; t.step(2); if (K) RP.G.player.actor.meshes.forEach(o => { mats[o.material.uuid] = 1; });
        // (the bones in use differ from start to start, with who is near enough to be drawn: only what is not in use counts)
        const n = [I.textures - live(), I.geometries]; c.push(n); still = n[0] <= top[0] && n[1] <= top[1] ? still + 1 : 0; top = top.map((x, i) => Math.max(x, n[i]));
      }
    }
    return { q: R.qname, out, wire: K && K.wire(), mats: Object.keys(mats).length, one: K && new Set(RP.G.player.actor.meshes.map(o => o.material.uuid)).size };
  }, [ids, worn]);
  if (worn) ok(r.wire === worn && r.mats === r.one, worn + ' worn, and every start uses the same materials for it', [r.wire, r.mats, r.one]);
  ok(r.q === q, 'the quality asked for', r.q);
  for (const id in r.out) { const c = r.out[id]; if (process.env.Q) console.log(q, worn || '', id, c.map(x => x.join('/')).join('  '));
    ok(c.length < 40, id + ' (' + q + (worn ? ', ' + worn : '') + '): starting it again leaves nothing behind', c.map(x => x.join('/')).join(' ')); }
};
run({ low: starts('low'), high: starts('high', ['villa', 'chase', 'tail', 'door', 'free', 'job-high', 'job-cases']),
  worn: starts('high', ['villa', 'chase'], 's63f63g63c63'), worn2: starts('low', ['villa', 'chase'], 's64f63g63c64') });
