// What a New Yorker types first: each finds the real spot (our name where the real one is a brand), and Enter sets the way there.   node tests/play.js tests/screens/tourist.js
// tourist.txt: what they type, the house number or corner it is at, how many metres it may be off
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await RP.Atlas.load(); await RP.Atlas.near(); RP.Game.pause(true); RP.Menu.map(); });
const T = (await ev(() => fetch('tests/screens/tourist.txt').then(r => r.text()))).split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|').map(s => s.trim()));
let bad = 0; for (const [q, at, w, no] of T) {
  const r = await ev(async ([q, at]) => { const f = document.getElementById('mapFind'); RP.Map.pin(null); f.focus(); f.value = q; f.dispatchEvent(new Event('input')); const n = document.querySelectorAll('#mapFound .pl').length; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true })); await new Promise(o => setTimeout(o, 30));
    const o = RP.Map.picked(); if (!o || !n) return { n }; const b = document.getElementById('mapWay'); if (!b.hidden && !b.disabled) b.click(); await new Promise(o => setTimeout(o, 30)); RP.Gps.again(); for (let i = 0; i < 4; i++) __RP__.tick();
    const want = RP.Atlas.find(at, 0, 0)[0], g = RP.Gps.goal; return { n, name: RP.Atlas.words(o)[0], d: want ? Math.round(Math.hypot(o.x - want.x, o.z - want.z)) : -1, want: want && RP.Atlas.words(want)[0], goal: g && Math.round(Math.hypot(g.x - o.x, g.z - o.z)), way: !!RP.Gps.path }; }, [q, at]);
  const good = r.n && r.d >= 0 && r.d <= +w && (no ? !r.way : r.goal != null && r.goal < 160 && r.way); if (!good) bad++; log((good ? 'good ' : 'BAD  ') + q + ' -> ' + JSON.stringify(r));
}
ok((T.length) + ' searches, ' + bad + ' wrong', !bad); await shot('last');
await ev(() => { const f = document.getElementById('mapFind'); f.value = "macy's"; f.dispatchEvent(new Event('input')); }); await p.waitForTimeout(300); await shot('macys');
await ev(() => { const f = document.getElementById('mapFind'); f.value = 'apollo'; f.dispatchEvent(new Event('input')); }); await p.waitForTimeout(300); await shot('none');
