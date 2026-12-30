// Taken somewhere else in the middle of something (a ride by phone, the other lead, a jump in the story): you are there and stay there, whatever you were doing.   Q=low node tests/play.js tests/jump-check.js
await ev(async () => {
  const R = __RP__; await R.start('new'); if (RP.Run.cur) RP.Run.quit();
  window.J = { async go(x, y, z) { let done = false; RP.Game.go({ x, y, z, yaw: 0 }).then(() => { done = true; }); for (let i = 0, n = 0; i < 900 && n < 40; i++) { R.step(1); if (done) n++; else await new Promise(r => setTimeout(r, 40)); } } };
  await J.go(-20, 0.1, -128); for (let i = 0; i < 60; i++) { R.step(1); await new Promise(r => setTimeout(r, 40)); }
});
const all = [['walking', () => true], ['in cover', () => { const p = RP.G.player; for (let k = 0; k < 6 && p.state !== 'cover'; k++) { const c = RP.W.coverNear(p.pos.x, p.pos.z, 22, []).filter(c => c.low).sort((a, b) => Math.hypot(a.x - p.pos.x, a.z - p.pos.z) - Math.hypot(b.x - p.pos.x, b.z - p.pos.z))[k]; p.pos.set(c.x, p.pos.y, c.z); __RP__.step(3); __RP__.press('cover', true); __RP__.step(2); __RP__.press('cover', false); __RP__.step(40); } return p.state === 'cover'; }],
];
all.push(['aiming from cover', all[1][1], true]);
const ONLY = process.env.ONLY;   // ONLY=aiming: just the ones with that in their name
for (const [name, f, aim] of all.filter(a => !ONLY || a[0].includes(ONLY))) {
  const r = await ev(async ([src, aim]) => { const p0 = RP.G.player; RP.Player.equip(p0, 'corsa', true); __RP__.step(20); let set = eval('(' + src + ')')(); if (aim) { __RP__.press('aim', true); __RP__.step(30); set = set && p0.aiming && p0.state === 'cover'; } const was = p0.state + (p0.aiming ? '+aim' : ''); await J.go(584, 0.1, 3084); __RP__.press('aim', false); const p = RP.G.player, o = { set, was, now: p.state, off: +Math.hypot(p.pos.x - 584, p.pos.z - 3084).toFixed(1), y: +p.pos.y.toFixed(1) }; const x = p.pos.x, z = p.pos.z; __RP__.move(0, 1); __RP__.step(60); __RP__.move(0, 0); o.walks = +Math.hypot(p.pos.x - x, p.pos.z - z).toFixed(1); __RP__.step(20); await J.go(-20, 0.1, -128); for (let i = 0; i < 40; i++) { __RP__.step(1); await new Promise(r => setTimeout(r, 40)); } return o; }, [f.toString(), aim]);
  log(JSON.stringify(r));
  ok(name + ': taken there, and staying there', r.set && r.off < 2 && r.walks > 1, JSON.stringify(r));
}
const er = await ev(() => RP.sys.errors.slice(0, 3)); ok('no errors', !er.length, er.join(' | '));
