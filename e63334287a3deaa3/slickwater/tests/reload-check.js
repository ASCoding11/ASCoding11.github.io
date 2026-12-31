// The Reload button is there only while it has something to do: Q=low TOUCH=1 W=844 H=390 node tests/play.js tests/reload-check.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; await __RP__.go(20, 1290, 0); RP.Player.equip(RP.G.player, 'corsa', true); __RP__.step(5); });
const S = () => ev(() => { __RP__.step(2); const b = document.getElementById('tReload'), p = RP.G.player, i = p.inv[p.cur], r = b.getBoundingClientRect(); return { seen: r.width > 0, mag: i.mag, res: i.reserve, max: RP.Player.def(p).mag, busy: !!p.reload, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
let s = await S(); log(JSON.stringify(s)); ok('a full magazine: no button', s.mag === s.max && !s.seen); await shot('full');
await ev(() => { const p = RP.G.player; p.inv[p.cur].mag -= 4; }); s = await S(); ok('four shots later it is there', s.seen); await shot('used');
await p.touchscreen.tap(s.x, s.y); await ev(() => __RP__.step(3)); s = await S(); ok('one tap reloads', s.busy && s.seen);
await ev(() => __RP__.sim(260)); s = await S(); log(JSON.stringify(s)); ok('full again: gone', !s.busy && s.mag === s.max && !s.seen);
await ev(() => { const p = RP.G.player, i = p.inv[p.cur]; i.mag = 2; i.reserve = 0; }); s = await S(); ok('nothing left to load: no button', !s.seen);
ok('no errors', (await ev(() => RP.sys.errors.length)) === 0);
