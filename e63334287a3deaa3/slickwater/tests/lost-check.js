// A bad connection (js/again.js): every file fails the first time it is asked for, before the title and after it; then there is no connection at all for a while; then one download hangs.
//   Q=low W=480 H=270 node tests/play.js tests/lost-check.js
['requestfailed', 'response', 'console'].forEach(k => p.removeAllListeners(k)); const ctl = { no: null }, seen = new Set(), said = [], hung = [];
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) said.push(m.text().slice(0, 200)); });
await p.route(/\/slickwater\/assets\//, r => { const u = r.request().url(); if (ctl.no && ctl.no.test(u)) return r.abort('connectionreset'); if (/hang=/.test(u)) { hung.push(r); if (hung.length > 1) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"a":1}' }); return; } if (seen.has(u)) return r.continue(); seen.add(u); return r.abort('connectionreset'); });
await p.reload({ waitUntil: 'commit' }); const up = await p.waitForFunction(() => window.__ready, null, { timeout: 170000, polling: 300 }).then(() => true, () => false);
const wait = async (f, a, s) => { for (let i = 0; i < s; i++) { if (await ev(f, a)) return true; await ev(() => { __RP__.step(6); }); await p.waitForTimeout(500); } return false; };
ok('the title comes though every file fails once (' + seen.size + ' of them)', up && seen.size > 100);
if (up) {
  await ev(() => { (RP.Sharp || AutoRes).off(); document.getElementById('fade').style.transition = 'none'; return __RP__.start('new'); });
  const id = await ev(async () => { const r = RP.Rooms.all.deli || RP.Rooms.list.find(r => r.set && !r.def.lazy); await __RP__.go(r.x, r.z + 6, 0); return r.id; });
  ok('a room comes: ' + id, await wait(id => RP.Rooms.all[id].st === 'in', id, 60));
  // a room whose pictures stay away until everybody has given them up: it says broken, and comes by itself once they can be had
  ctl.no = /rooms\/tex\//; const id2 = await ev(async id => { const a = RP.Rooms.all[id], r = RP.Rooms.list.filter(r => r.set && !r.def.lazy && r.st === 'far' && Math.hypot(r.x - a.x, r.z - a.z) > 500).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; await __RP__.go(r.x, r.z + 6, 0); return r.id; }, id);
  const broke = await wait(id => { (window.__st = window.__st || []).push(RP.Rooms.all[id].st + ' ' + Math.round(RP.Rooms.all[id].d)); return RP.Rooms.all[id].st === 'broken'; }, id2, 110); ctl.no = null; const gone = await ev(() => { const g = RP.lost.gone; RP.lost.gone = 0; RP.sys.errors.length = 0; return g; }); said.length = 0;
  log(id2 + ': ' + (broke ? 'given up, ' + gone + ' files' : await ev(() => [...new Set(window.__st)].slice(0, 12).join()))); if (broke) ok('a room that was given up comes by itself later', await wait(id => RP.Rooms.all[id].st === 'in', id2, 120));
  await p.context().setOffline(true); await p.unroute(/\/slickwater\/assets\//);
  const at = await ev(id => { const P = RP.G.player, a = RP.Rooms.all[id], s = RP.Roads.snap(a.x, a.z - 1500); P.pos.x = s.x; P.pos.z = s.z; P.pos.y = 1; RP.waits = true; __RP__.step(4); return [s.x, s.z]; }, id); await p.waitForTimeout(4000);
  const off = await ev(a => { __RP__.step(40); return { at: a, now: [RP.G.player.pos.x, RP.G.player.pos.z], tile: !!RP.City.at(a[0], a[1]), held: RP.G.loading, said: document.getElementById('fadeSay').textContent, lost: Object.assign({}, RP.lost) }; }, at); await p.context().setOffline(false); log(JSON.stringify(off));
  ok('no connection: the city waits for it', !off.tile); ok('and so does the game, and says why', off.held && /connection|conexi/.test(off.said) && Math.hypot(off.now[0] - at[0], off.now[1] - at[1]) < 1); ok('and comes when it is back', await wait(a => !!RP.City.at(a[0], a[1]), at, 60)); ok('and the game goes on', await wait(() => !RP.G.loading && !document.getElementById('fade').classList.contains('on'), 0, 60)); await ev(() => { RP.waits = false; });
}
await p.route(/hang=/, r => { hung.push(r); if (hung.length > 1) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"a":1}' }); });
const h = await ev(async () => { const t = performance.now(), r = await fetch('assets/city/tiles.json?hang=1').then(r => r.json()); return { a: r.a, s: Math.round((performance.now() - t) / 1000), cut: RP.lost.cut }; }); log(JSON.stringify(h));
ok('a download that hangs is cut and asked for again', h.a === 1 && h.cut >= 1 && h.s < 60);
const none = await ev(() => { const t = performance.now(); return fetch('assets/city/tiles.json/none').then(r => [r.status, performance.now() - t]); }); ok('a file that isn’t there says so at once', none[0] === 404 && none[1] < 3000);
const e = await ev(() => ({ lost: RP.lost, err: RP.sys.errors.slice(0, 5) })); log(JSON.stringify(e), [...new Set(said)].slice(0, 6).join('\n')); ok('nothing was given up', !e.lost.gone && !e.err.length && !said.length);
