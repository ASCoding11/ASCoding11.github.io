// Somebody who presses New game the moment the title is there: people and cars are still on their way then (RP.sys.soon). The dark says so, waits for them, and the game begins with the right
// body. In the page as players get it, not the one for tests.   Q=low W=480 H=270 node tests/play.js tests/early-check.js
['requestfailed', 'response', 'console'].forEach(k => p.removeAllListeners(k)); const bad = [], held = []; let hold = true, asked = 0;
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|fonts\.g/.test(m.text())) bad.push(m.text().slice(0, 300)); }); p.on('pageerror', e => bad.push(String(e.message).slice(0, 300)));
await p.route(/\/slickwater\/assets\/(people|cars)\/.*\.(glb|bin|pack)/, r => { asked++; if (hold) held.push(r); else r.continue(); });
await p.addInitScript(q => { try { localStorage.setItem('slickwater:note', '2'); localStorage.setItem('slickwater:settings', JSON.stringify({ quality: q })); } catch (e) {} }, process.env.Q || 'low');
await p.goto(p.url().split('?')[0], { waitUntil: 'commit' });
const wait = async (f, s) => { for (let i = 0; i < s * 2; i++) { if (await p.evaluate(f).catch(() => false)) return true; await p.waitForTimeout(500); } return false; };
ok('the title comes without people and cars', await wait(() => window.__ready && !!document.getElementById('btnPlay').offsetParent, 170)); log(held.length + ' files held back, cars there: ' + await ev(() => ['cab', 'saloon', 'crossover', 'duchess'].filter(RP.Cars.has).length));
ok('they were asked for by then', held.length >= 8, held.length); await shot('title'); await p.waitForTimeout(3000);
await ev(() => document.getElementById('btnPlay').click()); await p.waitForTimeout(3000);
const say = await ev(() => [document.getElementById('fadeSay').textContent, document.getElementById('fade').classList.contains('on'), !!RP.G.player, RP.sys.here()]); log(JSON.stringify(say));
ok('the dark says what it waits for', /People and cars|Gente y coches/.test(say[0]) && say[1] && !say[2], say); await shot('waits');
hold = false; held.splice(0).forEach(r => r.continue()); const t = Date.now();
ok('then the game begins', await wait(() => RP.G.player && !RP.G.loading && !document.getElementById('fade').classList.contains('on'), 150)); log('after ' + Math.round((Date.now() - t) / 1000) + ' s');
const r = await ev(() => ({ who: RP.G.player && RP.G.player.actor && RP.G.player.actor.body, here: RP.sys.here(), cars: ['cab', 'saloon', 'crossover', 'duchess'].filter(RP.Cars.has).length, errors: RP.sys.errors.length, mission: RP.Run.cur && RP.Run.cur.id })); log(JSON.stringify(r));
ok('you are who you should be', r.who === 'jonah', r); ok('the first cars are there', r.cars === 4, r); ok('the first mission runs', !!r.mission, r); await p.waitForTimeout(4000); await shot('street');
ok('nothing went wrong', !bad.length && !r.errors, bad); log(asked + ' files of people and cars');
