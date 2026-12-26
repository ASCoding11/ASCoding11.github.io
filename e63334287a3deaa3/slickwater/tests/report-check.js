// "How it runs here" (Settings, Screen; js/report.js): it counts while somebody plays and not in menus, tells a page the browser threw out from one that was left, and the page of it
// fits and can be read.   TOUCH=1 W=844 H=390 LANG=es OUT=/tmp/rep_ Q=low node tests/play.js tests/report-check.js
await ev(() => __RP__.start('new')); await ev(() => { __RP__.step(30); });
const a = await ev(() => RP.Report.now()); log(JSON.stringify([a.foot, a.car])); ok('it counts, the first scene as a drive', a.car[1] > 10 && a.car[0] > 0 && a.foot[1] <= 1);
const b = await ev(() => { RP.Game.pause(true); const m = RP.Report.now(), n = m.car[1]; __RP__.step(10); const r = [n, m.car[1], m.on]; RP.Game.pause(false); __RP__.step(3); return r; }); ok('not while the game stands still, and then nothing says it was cut off', b[0] === b[1] && b[2] === 0);
// a page thrown out: what is kept still says "being played"
await ev(() => { const m = RP.Report.now(); m.foot = [640, 29440]; m.car = [500, 18500]; m.slow = 14; m.where = 'Broadway & W 45 St'; m.size = '1434 × 663'; m.worst = [{ n: 'Broadway & W 45 St', f: 24, c: 0 }, { n: 'Canal St & Centre St', f: 27, c: 1 }, { n: 'Avenue of the Americas & W 34 St', f: 31, c: 1 }]; });
const kept = await ev(() => { __RP__.step(2); const m = RP.Report.now(); return JSON.stringify([Object.assign({}, m, { on: Date.now() }), null]); });
await p.addInitScript(k => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('slickwater:runs', k); } }, kept);
await p.reload({ waitUntil: 'commit' }); await p.waitForFunction(() => window.__ready, null, { timeout: 150000, polling: 300 }); await ev(() => { (RP.Sharp || AutoRes).off(); document.getElementById('fade').style.transition = 'none'; return __RP__.start('new'); });
await ev(m => { __RP__.step(20); const n = RP.Report.now(), o = JSON.parse(m)[0]; n.worst = o.worst; n.size = o.size; }, kept);
const r = await ev(() => RP.Report.rows()); log(r.map(q => q.join(': ')).join('\n')); ok('it tells that the browser threw the page out, and where', /45 St/.test(r[r.length - 1][1]) && /(Thrown out|cerró)/.test(r[r.length - 1][1]));
await ev(() => { RP.Game.pause(true); RP.Menu.show('settings'); document.querySelector('#setTabs [data-s=screen]').click(); document.getElementById('btnReport').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(400); await shot('row');
await ev(() => document.getElementById('btnReport').click()); await p.waitForTimeout(400); await shot('page');
const fit = await ev(() => { const B = document.getElementById('repBody'), s = innerWidth; return { wide: B.scrollWidth <= B.clientWidth + 1, all: [...B.querySelectorAll('dt,dd')].every(e => e.getBoundingClientRect().right <= s + 1), back: (q => q.bottom <= innerHeight && q.right <= s && q.height >= 34)(document.getElementById('repBack').getBoundingClientRect()), h: [B.scrollHeight, B.clientHeight] }; }); log(JSON.stringify(fit)); ok('nothing runs off the screen', fit.wide && fit.all && fit.back);
await ev(() => document.getElementById('repBack').click()); ok('Back goes back', await ev(() => !document.getElementById('settings').hidden));
