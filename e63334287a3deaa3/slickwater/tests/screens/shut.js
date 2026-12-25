// Where the road ends: what is said on the way up a closed bridge, at the fence and by the officer, at a tunnel, and never by the river road below; and the one hint for a slow computer.   OUT=/tmp/x_ node tests/play.js tests/screens/shut.js   (ONE=0..3: one bridge; on foot at 0 and 2, by car at 1 and 3, CAR=1: the other way round)
const wait = ms => p.waitForTimeout(ms), place = () => ev(() => RP.Here.on ? document.getElementById('place').innerText.replace(/\n+/g, ' | ') : '');
const hits = () => ev(() => { const r = document.getElementById('place').getBoundingClientRect(); return [...document.querySelectorAll('#touch button, #objective, #minimap, #subs, #hint.on, #way.on, #feed, #alert.on, #speed')].filter(o => { const q = o.getBoundingClientRect(), c = getComputedStyle(o); return q.width && q.height && c.visibility !== 'hidden' && c.opacity > 0.05 && o.innerText + o.innerHTML && q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1; }).map(o => o.id || o.className); });
await ev(o => { window.other = o; }, process.env.CAR ? 1 : 0);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Yards.fast = true; for (const k of ['sprint', 'move', 'wheel', 'map', 'switch', 'radio', 'go', 'steer', 'hand', 'back']) RP.part('hints', { n: {}, done: {} }).done[k] = 1;
  window.calm = () => { RP.HUD.subs.length = 0; RP.HUD.lineNow = null; RP.HUD.cardT = 0.01; };
  window.put = async (o, a, car) => { const q = RP.Sets.place(o, a), P = RP.G.player, y = o.y; if (P.vehicle) RP.Vehicles.exit(P, true); await RP.Game.go({ x: q.x, y: y + 0.3 + (a[3] || 0), z: q.z, yaw: q.yaw }); RP.Cam.yaw = q.yaw; __RP__.sim(20); if (car) { const v = RP.Vehicles.spawn('muscle', q.x, q.z, q.yaw, null, y + 0.3); v.keep = true; RP.Vehicles.enter(P, v); __RP__.sim(5); } calm(); }; });
for (const i of process.env.ONE ? [+process.env.ONE] : [0, 1, 2, 3]) {
  await ev(async i => { const o = RP.Sets.get('shut' + i + 'up'); RP.HUD.cardT = 0; await put(o, [RP.Roads.cuts[i].hw * 0.5, 14, 0], i % 2 ^ window.other); __RP__.sim(40); calm(); __RP__.sim(20); }, i); await wait(900);
  let s = await place(); ok(i + ': said on the way up', /closed|cerrado/i.test(s), s); if (i === (+process.env.ONE || 0) || i === 1) { ok(i + ': clear of everything', !(await hits()).length, await hits()); await shot('up' + i); }
  await ev(async i => { const o = RP.Sets.get('shut' + i); await put(o, [o.main.x + 1.5, -17, 0]); for (let k = 0; k < 6; k++) { __RP__.sim(6); await new Promise(r => setTimeout(r, 30)); } calm(); __RP__.sim(20); }, i); await wait(1200);
  s = await place(); ok(i + ': said at the fence', /Turn around|Da la vuelta/.test(s), s); ok(i + ': clear of everything there', !(await hits()).length, await hits()); await shot('fence' + i);
  s = await ev(() => { for (let k = 0; k < 60; k++) { __RP__.sim(20); const q = document.getElementById('subs').innerText; if (/Officer|Agente/.test(q)) return q; } return ''; }); ok(i + ': the officer says so too', !!s, s); await wait(500); await shot('officer' + i);
  const more = await ev(() => { __RP__.sim(600); for (let k = 0; k < 20; k++) { __RP__.sim(20); const w = RP.Here.on + ' ' + document.getElementById('subs').innerText; if (/closed|cerrado|Officer:|Agente:/i.test(w)) return w; } return ''; }); ok(i + ': and then all is quiet', !more, more);
}
if (!process.env.ONE) {
  await ev(async () => { const o = RP.Sets.get('midtown'); await RP.Game.go(Object.assign({ y: 0.3 }, RP.Sets.spot('midtown', 'front'))); __RP__.sim(20); calm(); __RP__.sim(40); }); await wait(900); const s = await place(); ok('a tunnel says so', /Tunnel|Túnel/.test(s), s); await shot('tunnel');
  ok('nothing under a bridge', await ev(async () => { RP.Here.said = {}; const o = RP.Sets.get('shut0'), q = RP.Sets.place(o, [0, -300, 0]); await RP.Game.go({ x: q.x, y: 0.3, z: q.z, yaw: 0 }); let bad = 0; for (let k = 0; k < 20; k++) { calm(); __RP__.sim(20); if (/closed|cerrado/i.test(RP.Here.on)) bad++; } return !bad; }));
}
if (!process.env.ONE) {   // by boat, up to the line under each bridge
  for (const i of [0, 1, 2, 3]) { await ev(async i => { const c = RP.Roads.cuts[i], P = RP.G.player; if (P.vehicle) { RP.Vehicles.exit(P, true); __RP__.sim(40); } const n = Math.sin(c.yaw), m = Math.cos(c.yaw), x = c.x - n * 200, z = c.z - m * 200; await RP.Game.go({ x, y: 0.3, z, yaw: c.yaw }); const v = RP.Vehicles.spawn('speedboat', x, z, c.yaw); v.keep = true; RP.Player.setState(P, 'move'); P.st = 1; RP.Vehicles.enter(P, v); __RP__.sim(30); RP.Here.on = ''; calm(); v.pos.x = c.x - n * 25; v.pos.z = c.z - m * 25; __RP__.sim(30); calm(); __RP__.sim(20); }, i);
    await wait(700); const s = await place(); ok('by boat at ' + i, /river|río/.test(s), s); if (!i) await shot('boat'); }
  await ev(() => RP.Vehicles.exit(RP.G.player, true));
  ok('swimming too', await ev(async () => { const c = RP.Roads.cuts[1], P = RP.G.player, n = Math.sin(c.yaw), m = Math.cos(c.yaw); await RP.Game.go({ x: c.x - n * 200, y: 0.3, z: c.z - m * 200, yaw: c.yaw }); __RP__.sim(90); await RP.Game.go({ x: c.x - n * 20, y: -0.5, z: c.z - m * 20, yaw: c.yaw }); RP.Here.on = ''; for (let k = 0; k < 20; k++) { calm(); __RP__.sim(15); if (/river|río/.test(RP.Here.on)) return true; } return false; }), await ev(() => [RP.G.player.state, RP.G.player.pos.y, RP.Here.on]));
}
// ---- a slow computer: a minute of it, then once and never again; the button in the pause menu
await ev(async () => { await __RP__.go(662, 1660, 3.6); calm(); localStorage.removeItem('slickwater:slow'); RP.Here.said = {}; RP.settings.names = false; window.run = (sec, ms) => { let t = window._t || 1e6; for (let k = 0; k < sec * 1000 / ms; k++) RP.Hints.pace(t += ms); window._t = t; }; RP.Hints.trial = true; });
const q = await ev(() => RP.R.qname), low = q === 'low';
ok('a quick one is left alone', await ev(() => { run(120, 17); return !RP.Hints.slow; })); ok('a short hiccup too', await ev(() => { run(8, 60); run(20, 17); return !RP.Hints.slow; }));
ok(low ? 'on Low there is nothing to offer' : 'a slow one is noticed', await ev(low => { RP.Sharp.off(); run(40, 60); if (RP.Hints.slow) return false; run(70, 80); return RP.Hints.slow === !low; }, low));
if (!low) {
  ok('and told', await ev(() => { for (let k = 0; k < 60; k++) { calm(); RP.Hints.rate = 3; __RP__.sim(20); if (RP.Hints.cur === 'slow') return true; } return false; })); await wait(500); log(await ev(() => document.getElementById('hint').innerText)); await shot('slow');
  ok('once', await ev(() => { let n = 0, on = true; for (let k = 0; k < 120; k++) { calm(); run(1, 80); __RP__.sim(20); const c = RP.Hints.cur === 'slow'; if (c && !on) n++; on = c; } return !n && !on; }));
  await ev(() => RP.Game.pause(true)); await wait(500); ok('the pause menu offers it', await ev(() => { const b = document.getElementById('pSmooth').getBoundingClientRect(), s = document.querySelector('#pause .sheet').getBoundingClientRect(); return b.height > 30 && b.right <= innerWidth; })); await shot('pause');
  await ev(() => { window._q = ''; RP.R.setQuality = n => { window._q = n; }; document.getElementById('pSmooth').click(); }); ok('and takes Low', await ev(() => window._q) === 'low');
}
