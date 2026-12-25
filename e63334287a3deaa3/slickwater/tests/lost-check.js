// A bad connection (js/again.js): every file fails the first time it is asked for, before the title and after it; then there is no connection at all for a while; then one download hangs.
//   Q=low W=480 H=270 node tests/play.js tests/lost-check.js
['requestfailed', 'response', 'console'].forEach(k => p.removeAllListeners(k)); const seen = new Set(), said = [], hung = [];
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) said.push(m.text().slice(0, 200)); });
await p.route(/\/slickwater\/assets\//, r => { const u = r.request().url(); if (/hang=/.test(u)) { hung.push(r); if (hung.length > 1) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"a":1}' }); return; } if (seen.has(u)) return r.continue(); seen.add(u); return r.abort('connectionreset'); });
await p.reload({ waitUntil: 'commit' }); const up = await p.waitForFunction(() => window.__ready, null, { timeout: 170000, polling: 300 }).then(() => true, () => false);
const wait = async (f, a, s) => { for (let i = 0; i < s; i++) { if (await ev(f, a)) return true; await ev(() => { __RP__.step(6); }); await p.waitForTimeout(500); } return false; };
ok('the title comes though every file fails once (' + seen.size + ' of them)', up && seen.size > 100);
if (up) {
  await ev(() => { (RP.Sharp || AutoRes).off(); document.getElementById('fade').style.transition = 'none'; return __RP__.start('new'); });
  const id = await ev(async () => { const r = RP.Rooms.all.deli || RP.Rooms.list.find(r => r.set && !r.def.lazy); await __RP__.go(r.x, r.z + 6, 0); return r.id; });
  ok('a room comes: ' + id, await wait(id => RP.Rooms.all[id].st === 'in', id, 60));
  await p.context().setOffline(true); await p.unroute(/\/slickwater\/assets\//);
  const at = await ev(() => { const P = RP.G.player, z = P.pos.z - 1500, s = RP.Roads.snap(P.pos.x, z); P.pos.x = s.x; P.pos.z = s.z; P.pos.y = 1; __RP__.step(4); return [s.x, s.z]; }); await p.waitForTimeout(4000);
  const off = await ev(a => { __RP__.step(4); return { at: a, now: [RP.G.player.pos.x, RP.G.player.pos.z], tile: !!RP.City.at(a[0], a[1]), lost: Object.assign({}, RP.lost) }; }, at); await p.context().setOffline(false); log(JSON.stringify(off));
  ok('no connection: the city waits for it', !off.tile); ok('and comes when it is back', await wait(a => !!RP.City.at(a[0], a[1]), at, 60));
}
await p.route(/hang=/, r => { hung.push(r); if (hung.length > 1) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"a":1}' }); });
const h = await ev(async () => { const t = performance.now(), r = await fetch('assets/city/tiles.json?hang=1').then(r => r.json()); return { a: r.a, s: Math.round((performance.now() - t) / 1000), cut: RP.lost.cut }; }); log(JSON.stringify(h));
ok('a download that hangs is cut and asked for again', h.a === 1 && h.cut >= 1 && h.s < 60);
const none = await ev(() => { const t = performance.now(); return fetch('assets/city/tiles.json/none').then(r => [r.status, performance.now() - t]); }); ok('a file that isn’t there says so at once', none[0] === 404 && none[1] < 3000);
const e = await ev(() => ({ lost: RP.lost, err: RP.sys.errors.slice(0, 5) })); log(JSON.stringify(e), [...new Set(said)].slice(0, 6).join('\n')); ok('nothing was given up', !e.lost.gone && !e.err.length && !said.length);
