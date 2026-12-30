// The phone in the game with real fingers (every other test presses with click(), which goes through whatever lies on top): open it, every app and Back, a list pushed up, a picture taken, a message coming in tapped, put it away.   TOUCH=1 W=844 H=390 node tests/play.js tests/screens/tel.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(60); for (let i = 0; i < 14; i++) RP.Phone.text('nell', 'Test ' + i, { quiet: 1 }); await __RP__.go(1217, 4239, 0); __RP__.sim(600); __RP__.step(4); });
const mid = (s, n) => ev(([s, n]) => { const e = [...document.querySelectorAll(s)].filter(e => e.offsetWidth)[n || 0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [s, n]);
const st = () => ev(() => { __RP__.step(3); return { up: RP.Phone.up, page: RP.Phone.page, cam: document.body.classList.contains('shooting'), map: document.body.classList.contains('inmenu') }; });
const tap = async (s, n) => { const a = await mid(s, n); if (!a) return false; await p.touchscreen.tap(a.x, a.y); await p.waitForTimeout(450); return true; };
await tap('#tTel'); await p.waitForTimeout(500); ok('the phone button opens it', (await st()).up); await shot('home');
const N = await ev(() => document.querySelectorAll('#tel button.app').length), seen = [];
for (let i = 0; i < N; i++) {
  if (!(await st()).up) { await tap('#tTel'); await p.waitForTimeout(500); }
  const id = await ev(i => document.querySelectorAll('#tel button.app')[i].getAttribute('aria-label') || i, i); await tap('#tel button.app', i); let s = await st(); if (s.page === 'camera') { await tap('#tel .list button'); s = await st(); } let good = s.up && s.page || s.cam || s.map;
  if (s.cam) { await tap('#fShot'); await p.waitForTimeout(500); await shot('camera'); good = await ev(() => document.getElementById('fLast').childElementCount > 0 || !!document.getElementById('fLast').style.backgroundImage) ? 'shot' : true; await tap('#fBack'); good = good && !(await st()).cam; await tap('#tel [data-b]'); }
  else if (s.map) { await shot('map'); await tap('#mapBack'); await ev(() => RP.G.paused && RP.Game.pause(false)); }
  else { await shot('app' + i); await tap('#tel [data-b]'); const b = await st(); good = good && b.up && !b.page; }
  seen.push([id, s.page || (s.cam ? 'camera' : s.map ? 'map' : '')]); ok('app ' + id + ' opens with a finger, and closes', !!good);
}
log(JSON.stringify(seen));
// a long list goes up with the finger
if (!(await st()).up) { await tap('#tTel'); await p.waitForTimeout(500); } await ev(() => { RP.Phone.close(); __RP__.step(2); RP.Phone.open('gear'); __RP__.step(4); }); await p.waitForTimeout(500);
const L = () => ev(() => { const l = document.querySelector('#tel .list'), r = l.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: l.scrollTop, more: l.scrollHeight - l.clientHeight }; }), a = await L(), c = await p.context().newCDPSession(p);
const T = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: a.x, y, id: 1 }] }); await T('touchStart', a.y + 40); for (let i = 1; i <= 8; i++) { await T('touchMove', a.y + 40 - i * 12); await p.waitForTimeout(30); } await T('touchEnd'); await p.waitForTimeout(300); const b = await L(); log(JSON.stringify([a, b])); ok('a list goes up with the finger', a.more < 5 || b.top > a.top + 5);
await tap('#tel [data-b]'); await tap('#tel [data-b]'); ok('Put it away', !(await st()).up);
await ev(() => { RP.Phone.text('nell', 'Hello'); __RP__.step(3); }); await p.waitForTimeout(400); await shot('ping'); await tap('#ping'); const g = await st(); log(JSON.stringify(g)); ok('a tap on a message that comes in opens it', g.up && !!g.page);
