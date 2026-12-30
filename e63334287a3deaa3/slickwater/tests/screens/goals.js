// Every goal of every job, in the language asked for: at most two lines and its hint at most three (a line more each on an upright phone under 380 wide), all on the screen, off the buttons.   LANG=es TOUCH=1 W=390 H=844 OUT=/tmp/g_ node tests/play.js tests/screens/goals.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(30); });
const r = await ev(() => {
  const all = [], bad = [], more = innerWidth < 380 ? 1 : 0, o = document.getElementById('objective'), W = innerWidth, H = innerHeight, lines = e => { if (!e || !e.innerText.trim()) return 0; const g = document.createRange(); g.selectNodeContents(e); const y = []; [...g.getClientRects()].forEach(q => { if (q.width > 1 && !y.some(v => Math.abs(v - q.top) < 6)) y.push(q.top); }); return y.length; };
  for (const id in RP.missions.list) (RP.missions.list[id].steps || []).forEach(s => { if (typeof s.text === 'string') all.push([id, s.text, typeof s.sub === 'function' ? '' : s.sub || '']); });
  let long = 0; for (const [id, t, s] of all) {
    const j = RP.HUD.obj; j.text = ''; j.next = null; RP.HUD.objective(t, s); __RP__.sim(2); const L = [lines(o.children[1]), lines(o.children[2])], b = o.getBoundingClientRect(), n = L[1]; long = Math.max(long, b.height);
    const hit = [...document.querySelectorAll('#touch button, #minimap')].filter(e => { const q = e.getBoundingClientRect(); return q.width && getComputedStyle(e).visibility !== 'hidden' && q.left < b.right - 1 && q.right > b.left + 1 && q.top < b.bottom - 1 && q.bottom > b.top + 1; }).map(e => e.id || e.className);
    if (L[0] > 2 + more || n > 3 + more || L[0] + n > 5 + 2 * more || b.right > W || b.bottom > H * 0.42 || hit.length) bad.push([id, L.join('/'), Math.round(b.height), hit.join(), o.innerText.replace(/\n+/g, ' | ')]);
  } return { n: all.length, long, bad };
});
log(JSON.stringify([r.n, r.long])); r.bad.forEach(b => log(b.join('  '))); ok('every goal fits', !r.bad.length && r.n > 60, r.bad.length);
