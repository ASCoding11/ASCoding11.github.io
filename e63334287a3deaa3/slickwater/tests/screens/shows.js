// The big map's own buttons: one kind of place alone, the nearest in the picture; the community gardens from close by; the closed bridges in the river.   OUT=/tmp/m_ node tests/play.js tests/screens/shows.js
const innerWide = await p.evaluate(() => innerWidth);
const wait = ms => p.waitForTimeout(ms);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await RP.Atlas.load(); await __RP__.go(1950, 3150, 0); RP.Game.pause(true); RP.Menu.map('pause'); await new Promise(r => setTimeout(r, 600)); });
const kinds = await ev(() => RP.Atlas.SHOW.map(q => [q[0], RP.Atlas.places.filter(o => q[2].test(o.key)).length])); log(JSON.stringify(kinds)); ok('every button has places', kinds.every(q => q[1] > 0)); ok('forty-two gardens', await ev(() => RP.Atlas.places.filter(q => /^green\d/.test(q.key)).length) === 42);
const n = await ev(() => document.querySelectorAll('#mapShow button').length); ok('six buttons', n === 6);
for (let i = 0; i < n; i++) {
  await p.evaluate(i => { const b = document.querySelectorAll('#mapShow button')[i]; b.scrollIntoView({ inline: 'center' }); }, i); await p.locator('#mapShow button').nth(i).click(); await wait(500); await ev(() => RP.Map.drawNow());
  const r = await ev(i => { const re = RP.Atlas.SHOW[i][2], S = RP.Atlas.signs.filter(s => re.test(s.o.key)), P = RP.Atlas.signs.filter(s => /^(shop\.|green)/.test(s.o.key) && !re.test(s.o.key)), b = document.querySelectorAll('#mapShow button')[i].getBoundingClientRect(); return { on: S.length, other: P.length, w: Math.round(b.width), h: Math.round(b.height), list: document.querySelectorAll('#mapList .own').length }; }, i);
  ok(kinds[i][0] + ' alone', r.on >= Math.min(2, kinds[i][1]) && !r.other && r.h >= 38, JSON.stringify(r)); log(JSON.stringify(r)); if (i !== 4) await shot('show' + i);
}
await p.locator('#mapShow button').nth(n - 1).click(); await wait(300); ok('a second press ends it', await ev(() => !RP.Atlas.only));
await ev(() => { RP.Map.go(2010, 3050, 1); RP.Map.drawNow(); }); ok('gardens stay away from afar', await ev(() => !RP.Atlas.signs.some(s => /^green/.test(s.o.key)))); await ev(() => { RP.Map.go(2010, 3050, 3); RP.Map.drawNow(); }); ok('and come from close by', await ev(() => RP.Atlas.signs.some(s => /^green/.test(s.o.key)))); await shot('gardens');
await ev(() => { RP.Map.go(2300, 4500, 0.34); RP.Map.drawNow(); }); ok('the bridges are marked in the river', await ev(() => RP.Atlas.signs.filter(s => /^shut.*Bridge/.test(s.o.key)).length) >= (innerWide > 1000 ? 3 : 1)); await shot('bridges');
const u = await ev(() => { const A = RP.Atlas, o = A.find('Bleecker St', 1950, 3150).find(q => q.sort === 'u'); if (!o) return null; RP.Map.choose(o, true); RP.Map.drawNow(); const f = A.foot(o), w = A.stairs(o); return [o.name, !!w, f, document.getElementById('mpLine').textContent]; }); ok('a subway stop says one can ride, and the way goes to its stairs', !!u && u[1] && /dollars|dólares/.test(u[3]), JSON.stringify(u)); log(JSON.stringify(u)); await shot('stop');
ok('the way to Daisy\'s goes to its door on 34th Street', await ev(() => RP.Atlas.foot(RP.Atlas.places.find(q => q.key === 'bigStore'))[1] > 860));
ok('two places for clothes', kinds[1][1] === 2);
ok('the search finds one', await ev(() => (RP.Atlas.find('6BC', 1950, 3150)[0] || {}).key || '').then(k => /^green/.test(k)));
