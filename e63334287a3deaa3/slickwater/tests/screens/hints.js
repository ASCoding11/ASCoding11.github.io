// A hint that wasn't followed comes back once, minutes later, also when the car stops and starts in between.   node tests/play.js tests/screens/hints.js
// (the clock of the hints runs six times as fast here: Hints.rate)
await ev(async () => { await __RP__.start('new'); for (let i = 0; i < 14; i++) __RP__.sim(15); window._h = { seen: {}, was: null }; RP._noDraw = true; RP.Hints.rate = 6; });
for (let k = 0; k < 12; k++) await ev(k => { const H = window._h; for (let i = 0; i < 20; i++) { const v = RP.G.player.vehicle, n = k * 20 + i; if (!v) break; v.v = n % 10 < 7 ? 12 : 0; __RP__.sim(15); const c = RP.Hints.cur; if (c && c !== H.was) (H.seen[c] = H.seen[c] || []).push(n * 0.25 * 6); H.was = c; } }, k);
const r = await ev(() => { RP._noDraw = false; return window._h.seen; }); log(JSON.stringify(r));
ok('no hint more than twice', Object.values(r).every(a => a.length < 3)); ok('the second time at least two minutes later', Object.values(r).filter(a => a.length > 1).every(a => a[1] - a[0] >= 120));
ok('a hint did come back, so that was tested', Object.values(r).some(a => a.length > 1));
