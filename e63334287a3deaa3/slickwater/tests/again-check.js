// A script that gets lost on the way (index.html, top): the page starts again by itself, and only after three times the loading screen says so. In the page as players get it.
//   Q=low W=480 H=270 node tests/play.js tests/again-check.js
['requestfailed', 'response', 'console', 'pageerror'].forEach(k => p.removeAllListeners(k)); let left = 2, n = 0, starts = 0;
await p.route(/\/slickwater\/js\/city\/far\.js/, r => { n++; if (left-- > 0) return r.abort('connectionreset'); r.continue(); }); p.on('framenavigated', f => { if (f === p.mainFrame()) starts++; });
const at = p.url().split('?')[0], bad = () => ev(() => { const e = document.getElementById('ls'); return !!e && e.classList.contains('ls-bad'); }).catch(() => false);
const until = async (f, s) => { for (let i = 0; i < s * 4; i++) { if (await Promise.resolve(f()).catch(() => false)) return true; await p.waitForTimeout(250); } return false; };
let told = false; await p.goto(at, { waitUntil: 'commit' }); ok('it comes though a script was lost twice', await until(async () => { told = told || await bad(); return ev(() => !!window.__ready); }, 170)); log(starts + ' starts, asked for ' + n + ' times'); ok('and nobody was asked to do anything', !told && starts === 3, { told, starts });
ok('the count begins anew after that', await ev(() => sessionStorage.getItem('slickwater:again') === null));
left = 1e9; starts = 0; await p.goto(at, { waitUntil: 'commit' }); ok('one that never comes: it says so', await until(bad, 90)); await shot('says'); const s0 = starts; await p.waitForTimeout(9000); ok('and stops trying', starts === s0 && s0 === 4, { s0, starts }); log(await ev(() => document.querySelector('#ls .ls-act').textContent));
