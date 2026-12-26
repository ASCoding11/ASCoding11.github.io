// The answers in a conversation: long ones, four of them, with a line, a goal and the patrol on the screen; on nothing else, all on the screen, big enough.   W=740 H=360 TOUCH=1 LANG=es OUT=/tmp/c_ node tests/play.js tests/screens/choice.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(20); });
let bad = 0;
const see = async name => {
  await ev(() => { RP.HUD.objective && RP.HUD.objective('Bring the car to Odell before the clock runs out', 'Stay out of sight of the patrol'); RP.emit('line', { name: 'Odell', text: 'Your father wrote down the way he wants to go. Drive it once. Warm her up, and do not stop for anybody.', who: 'odell', via: 'phone' });
    RP.emit('choice', { opts: ['I would rather talk about it when we get there', 'Tell her I said so, and that I was right about the clock', 'He never told me any of that, did he?', 'Say nothing'].map(s => RP.t(s)), time: 8, left: 5, def: 0 }); __RP__.step(8); });
  await p.waitForTimeout(700); await shot(name);
  const L = await ev(() => { const box = s => [...document.querySelectorAll(s)].map(e => { let o = 1; for (let k = e; k && k.nodeType === 1; k = k.parentElement) { const c = getComputedStyle(k); if (c.display === 'none' || c.visibility === 'hidden') return null; o *= +c.opacity; } const r = e.getBoundingClientRect(); return o > 0.2 && r.width > 2 && r.height > 2 ? [s, r.left, r.top, r.right, r.bottom] : null; }).filter(Boolean);
    const C = box('#choice button'), out = [], H = document.body.classList.contains('touch'); if (C.length !== 4) out.push('only ' + C.length + ' answers');
    C.forEach((c, i) => { if (c[1] < 0 || c[2] < 0 || c[3] > innerWidth || c[4] > innerHeight) out.push('answer ' + (i + 1) + ' off the screen'); if (H && c[4] - c[2] < 40) out.push('answer ' + (i + 1) + ' only ' + Math.round(c[4] - c[2]) + ' high'); });
    ['#minimap', '#speed', '#objective', '#way', '#here', '#subs > div', '#br', '#tr', '#hint.on', '#prompt.on', '#tMap', '#tWheel', '#tUse', '#tPause', '#tTel', '#tSwitch', '#radioBtn', '#meters', '#patrol'].forEach(s => box(s).forEach(b => { const n = C.filter(c => Math.min(c[3], b[3]) - Math.max(c[1], b[1]) > 2 && Math.min(c[4], b[4]) - Math.max(c[2], b[2]) > 2).length; if (n) out.push(n + ' answers on ' + s + ' ' + b.slice(1).map(Math.round)); })); return out; });
  bad += L.length; log('## ' + name + ': ' + (L.length ? '' : 'fine')); L.forEach(s => log('   ' + s)); await ev(() => { RP.emit('choice', null); __RP__.step(2); });
};
await see('car'); await ev(() => { RP.HUD.map === undefined; const P = RP.G.player; if (P.vehicle) { RP.Vehicles.leave ? RP.Vehicles.leave(P) : RP.Vehicles.exit(P); } __RP__.sim(90); }); await see('foot');
await ev(() => { if (RP.Police && RP.Police.set) RP.Police.set(2); __RP__.sim(20); }); await see('patrol');
ok(bad + ' things to look at', !bad);
