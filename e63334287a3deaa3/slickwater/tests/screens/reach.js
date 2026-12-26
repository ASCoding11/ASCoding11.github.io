// While somebody plays with thumbs: every button that can be seen is what a finger meets there, and big enough for one (reach-in.js; the menus' are looked at in menus.js).   TOUCH=1 W=844 H=390 node tests/play.js tests/screens/reach.js
await p.addScriptTag({ url: 'tests/screens/reach-in.js' }); let bad = 0;
const see = async name => { await ev(() => __RP__.step(8)); await p.waitForTimeout(500); await p.waitForFunction(() => !document.getElementById('tel').getAnimations().length, null, { timeout: 9000 }).catch(() => {}); const r = await ev(() => { const n = [...document.querySelectorAll('button')].filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').length; return [n, REACH().concat(SMALL().map(s => 'small: ' + s))]; }); bad += r[1].length; log(name + ' (' + r[0] + ' buttons): ' + (r[1].length ? '' : 'fine')); r[1].forEach(s => log('   ' + s)); if (r[1].length) await shot('reach-' + name.replace(/\W+/g, '-')); };
await ev(async () => { await __RP__.start('new'); __RP__.sim(20); }); await see('the first scene');
await ev(() => { if (RP.Run.cur) RP.Run.quit(); __RP__.sim(30); }); await see('in the car');
const ask = on => ev(on => RP.emit('choice', on ? { opts: ['Yes', 'No', 'Say nothing'].map(s => RP.t(s)), time: 8, left: 5, def: 0 } : null), on);
await ask(true); await see('asked in the car'); await ask(false);
await ev(() => { RP.Phone.open(); }); await p.waitForTimeout(600); await see('the phone in the car'); await ev(() => RP.Phone.close());
await ev(async () => { await __RP__.go(1217, 4239, 0); __RP__.sim(30); }); await see('on foot'); await ask(true); await see('asked on foot'); await ask(false);
await ev(() => { RP.HUD.openWheel(RP.G.player); }); await see('what you carry'); await ev(() => RP.HUD.closeWheel(false));
await ev(() => { RP.Phone.open(); }); await p.waitForTimeout(600); await see('the phone on foot'); await ev(() => RP.Phone.close());
await ev(() => { const q = RP.G.player.pos; RP.Police.report({ level: 2, x: q.x, z: q.z, seen: true }); __RP__.sim(20); }); await see('the patrol after you');
await ev(async () => { const m = RP.Helis.AT[0]; await __RP__.go(m[0] + 2, m[1], m[2]); __RP__.sim(60); const v = RP.Vehicles.list.find(v => v.ty.air); RP.Vehicles.enter(RP.G.player, v); v.spool = 1; __RP__.sim(20); }); await see('in the helicopter');
await ev(() => { RP.Vehicles.exit(RP.G.player); __RP__.sim(30); RP.Game.pause(true); document.getElementById('pPhoto').click(); }); await see('taking a picture');
ok('every button can be reached and is big enough (' + bad + ' are not)', !bad);
