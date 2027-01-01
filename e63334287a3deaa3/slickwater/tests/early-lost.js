// As early-check.js, but the people, the ways of moving and one car fail until they have been given up (js/again.js: 31 s), with the browser saying it is online: a weak signal just after the title.
// New game says why it waits, asks again by itself and begins. (Before, it stayed dark until the page was loaded anew.)   Q=low W=480 H=270 node tests/play.js tests/early-lost.js
['requestfailed', 'response', 'console'].forEach(k => p.removeAllListeners(k)); const bad = []; let no = true, asked = 0;
p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|fonts\.g|\[soon: /.test(m.text())) bad.push(m.text().slice(0, 300)); }); p.on('pageerror', e => bad.push(String(e.message).slice(0, 300)));
await p.route(/\/slickwater\/assets\/(people\/.*\.(glb|pack)|cars\/cab.*\.bin)/, r => { if (!no) return r.continue(); asked++; r.abort('connectionreset'); });
await p.addInitScript(q => { try { localStorage.setItem('slickwater:note', '2'); localStorage.setItem('slickwater:settings', JSON.stringify({ quality: q })); } catch (e) {} }, process.env.Q || 'low');
await p.goto(p.url().split('?')[0], { waitUntil: 'commit' });
const wait = async (f, s) => { for (let i = 0; i < s * 2; i++) { if (await p.evaluate(f).catch(() => false)) return true; await p.waitForTimeout(500); } return false; };
ok('the title comes without them', await wait(() => window.__ready && !!document.getElementById('btnPlay').offsetParent, 170)); ok('they were given up', await wait(() => RP.lost.gone > 0, 90));
await ev(() => document.getElementById('btnPlay').click()); await p.waitForTimeout(3000); const say = await ev(() => [document.getElementById('fadeSay').textContent, document.getElementById('fade').classList.contains('on'), !!RP.G.player, RP.lost.gone]); log(JSON.stringify(say)); await shot('waits');
ok('the dark says why', /connection|conexi/.test(say[0]) && say[1] && !say[2], say);
no = false; const t = Date.now(); ok('then the game begins', await wait(() => RP.G.player && !RP.G.loading && !document.getElementById('fade').classList.contains('on'), 170)); log('after ' + Math.round((Date.now() - t) / 1000) + ' s, ' + asked + ' failures');
const r = await ev(() => ({ who: RP.G.player && RP.G.player.actor && RP.G.player.actor.body, here: RP.sys.here(), late: Object.keys(RP.sys.late).length, cars: ['cab', 'saloon', 'crossover', 'duchess'].filter(RP.Cars.has).length, errors: RP.sys.errors.length, mission: RP.Run.cur && RP.Run.cur.id })); log(JSON.stringify(r));
ok('with the right body, the cars and the first mission', r.who === 'jonah' && r.cars === 4 && !!r.mission, r); await shot('street'); ok('nothing went wrong', !bad.length && !r.errors, bad);
