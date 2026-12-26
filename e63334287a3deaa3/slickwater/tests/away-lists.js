// What is out of sight is out of memory (node tests/play.js tests/away-lists.js): after a tour no famous building that was put away with its part of town still holds its lists.
// They kept them once, 47 MB after eight stops, and phones throw a page out that only grows
const go = (x, z) => ev(async ([x, z]) => { await __RP__.go(x, z, 0); for (let i = 0; i < 60; i++) { __RP__.step(2); await new Promise(r => setTimeout(r, 20)); } }, [x, z]);
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Events.off = true; });
for (const a of [[-300, 900], [1800, 4600], [700, 5600], [-900, -1500], [300, -4300]]) await go(...a);
const r = await ev(() => { const L = RP.Landmarks, o = { there: 0, away: 0, mb: 0, who: [] }, seen = new Set(), size = a => { if (!a || !a.buffer || seen.has(a.buffer)) return 0; seen.add(a.buffer); return a.buffer.byteLength; };
  L.list.forEach(l => { if (l.on) { o.there++; return; } if (l.off) return; o.away++; let n = size(l.low); if (l.tops) for (const k in l.tops) n += size(l.tops[k]); if (l.home) { n += size(l.home.all) + size(l.home.X); for (const k in l.home.near.attributes) n += size(l.home.near.attributes[k].array); } if (n) o.who.push(l.id); o.mb += n / 1048576; });
  o.n = o.who.length; o.who = o.who.slice(0, 5); return o; });
log(JSON.stringify(r)); ok('some were put away and some are there', r.away > 100 && r.there > 100); ok('those put away hold no lists', r.mb === 0 && !r.n);
await go(-300, 900); ok('they come again', await ev(() => { const l = RP.Landmarks.list.filter(l => l.local && Math.hypot(l.x + 300, l.z - 900) < 150); return l.length > 3 && l.every(l => l.on && l.home); }));
