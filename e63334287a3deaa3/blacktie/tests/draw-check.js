// What Low has to draw (README, Draw-call budget: about 115 calls and 285k triangles). From the repo root:
// NODE_PATH=$(npm root -g) node e63334287a3deaa3/blacktie/tests/draw-check.js [part]
// One part a mission: stands at its start, its goals and beside its guards, looks round in twelve directions through the game's own camera and
// counts. Cars and people come and go, so the limits leave them some room. crowns: every tree crown is drawn exactly once wherever you stand.
const { ok, page, run } = require('./lib'), CALLS = 150, TRIS = 310000, OVER = 0.12;
const look = id => async b => {
  const p = await page(b), r = await p.evaluate(id => {
    const t = __RP__, G = RP.G, out = [], pts = [], S = RP.R.stats; t.start(id); RP._noDraw = true; t.step(40); RP.AI.step = () => {}; RP.Alert.step = () => {}; const P = G.player; P.hp = 1e9;
    pts.push([P.pos.x, P.pos.y, P.pos.z]); RP.missions.list[id].steps.forEach(s => { if (s.at) pts.push([s.at.x, s.at.y || RP.W.terrainH(s.at.x, s.at.z), s.at.z]); }); G.guards.forEach(g => pts.push([g.pos.x + 1.5, g.pos.y, g.pos.z]));
    for (const q of pts) for (let a = 0; a < 12; a++) { const put = () => { P.pos.set(q[0], q[1], q[2]); RP.Cam.yaw = a * Math.PI / 6; RP.Cam.pitch = 0; }; put(); RP._noDraw = true; t.step(3); put(); RP._noDraw = false; const t0 = performance.now(); t.step(1); RP.R.renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); out.push([S.calls, S.tris, performance.now() - t0, q.map(Math.round).join() + ' at ' + a * 30]); }
    const top = k => out.reduce((m, o) => o[k] > m[k] ? o : m), med = k => out.map(o => o[k]).sort((a, b) => a - b)[out.length >> 1]; return { n: out.length, calls: top(0), tris: top(1), over: out.filter(o => o[0] > 115 || o[1] > 285000).length, ms: med(2), mid: med(1) };
  }, id);
  console.log(id + ': ' + r.n + ' views, most calls ' + r.calls[0] + ', most triangles ' + r.tris[1] + ' (middle ' + r.mid + '), over the budget ' + r.over + ', middle frame ' + r.ms.toFixed(1) + ' ms here');
  ok(r.calls[0] <= CALLS, id + ': draw calls', r.calls); ok(r.tris[1] <= TRIS, id + ': triangles', r.tris); ok(r.over <= r.n * OVER, id + ': few views over the budget', r.over);
};
run({
  villa: look('villa'), piazza: look('piazza'), chase: look('chase'), free: look('free'),
  async crowns(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, P = RP.G.player, B = RP.B, bad = []; t.start('free'); RP._noDraw = true; RP.AI.step = () => {}; const L = B.chunkList.filter(c => c.leaf), key = (a, i) => a[i * 16 + 12].toFixed(2) + a[i * 16 + 13].toFixed(2) + a[i * 16 + 14].toFixed(2);
      const all = L.reduce((n, c) => n + c.leaf.userData.all.n, 0); let most = 0;
      for (const [x, z] of [[-146, -4], [0, 16], [640, -16], [644, -30], [630, -60], [1458, -56], [700, -10], [-133, 18], [880, 16]]) {
        RP.G.player.pos.set(x, RP.W.ground(x, z, 200).y, z); t.step(4); const near = B.close.count, sum = near + L.reduce((n, c) => n + c.leaf.count, 0); most = Math.max(most, near); if (sum !== all) bad.push([x, z, sum, all]);
        const seen = new Set(), A = L.filter(c => c.d < 200); A.forEach(c => { for (let i = 0; i < c.leaf.count; i++) seen.add(key(c.leaf.instanceMatrix.array, i)); }); for (let i = 0; i < near; i++) if (seen.has(key(B.close.instanceMatrix.array, i))) { bad.push([x, z, 'twice']); break; }
      }
      return { bad, all, most };
    }); ok(!r.bad.length, 'every crown is there once', r.bad); ok(r.most > 20 && r.most <= 700, 'the near ones have the fuller ball', r.most); console.log(r.all + ' crowns, at most ' + r.most + ' of them close');
  }
});
