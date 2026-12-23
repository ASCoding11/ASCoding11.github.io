// Checks Curb Club's rules without a browser: node e63334287a3deaa3/skate/tests/run.js
// Bots skate every level for a few minutes each; the script fails if anyone falls out of the world, gets a NaN, gets stuck,
// or if a rail, letter or gap is broken. Prints what the bots managed, for tuning the score goals.
'use strict';
const CC = require('../bots.js'); let bad = 0; const fail = (m) => { bad++; console.log('FAIL ' + m); };
const long = process.argv[2] === 'long';
for (const L of [...CC.LEVELS, CC.LESSON]) {
  const B = CC.buildLevel(L), w = B.w, tot = { ev: {}, best: 0, scores: [], bails: 0, why: {}, gaps: {}, picks: {}, fell: 0, steps: 0, still: 0 };
  for (const q of w.pick) { const u = w.under(q.x, q.y, q.z, 12); if (!u) fail(L.id + ' pick ' + q.id + ' has no ground under it'); }
  for (const g of L.goals) if (g.k === 'gap' && !w.gaps.some((q) => q.id === g.id)) fail(L.id + ' goal gap ' + g.id);
  for (const g of w.gaps) if (g.rail != null && (!w.rails[g.rail] || w.rails[g.rail].len < g.len)) fail(L.id + ' rail gap ' + g.id + ' ' + (w.rails[g.rail] && w.rails[g.rail].len));
  const u = w.under(B.spawn.x, B.spawn.y + 1, B.spawn.z, 3); if (!u) fail(L.id + ' spawn');
  const t0 = process.hrtime.bigint(); let steps = 0;
  for (const sk of long ? [0.2, 0.4, 0.6, 0.8, 0.95, 1] : [0.3, 0.7, 0.95]) for (let k = 0; k < (long ? 6 : 3); k++) {
    const s = new CC.Skater(w, { seed: 11 + k * 7, spawn: B.spawn, sig: CC.SIGS[k % 4] }), b = new CC.Bot(s, B, { skill: sk, seed: 100 + k * 31 }); let still = 0;
    for (let i = 0; i < 120 * 120; i++) { s.step(b.think()); steps++; for (const e of s.ev) { tot.ev[e.t] = (tot.ev[e.t] || 0) + 1; if (e.t === 'gap') tot.gaps[e.g.n] = (tot.gaps[e.g.n] || 0) + 1; if (e.t === 'pick') tot.picks[e.q.id] = 1; if (e.t === 'bail') tot.why[e.why] = (tot.why[e.why] || 0) + 1; if (e.t === 'fell') { tot.fell++; if (tot.fell < 4) console.log('   fell from', s.takeoff && s.takeoff.map((v) => v.toFixed(1)).join(' '), 'safe', s.safe.map((v) => v.toFixed(1)).join(' ')); } } s.ev.length = 0; if (!isFinite(s.p[0] + s.p[1] + s.p[2] + s.v[0])) { fail(L.id + ' NaN'); break; } if (s.st === 'ground' && s.speed() < 0.5) still++; }
    tot.scores.push(sk + ':' + s.score); tot.best = Math.max(tot.best, s.best); tot.still += still / 120;
  }
  const us = Number(process.hrtime.bigint() - t0) / 1000 / steps; if (tot.fell) fail(L.id + ' fell out of the world ' + tot.fell);
  console.log(`${L.id}: best combo ${tot.best}, ${us.toFixed(1)} us a step, stood still ${tot.still.toFixed(0)} s\n  scores ${tot.scores.join('  ')}\n  ${JSON.stringify(tot.ev)}\n  bails ${JSON.stringify(tot.why)}\n  gaps ${JSON.stringify(tot.gaps)} picks ${Object.keys(tot.picks).sort().join(' ')}`);
}
// mashing Grind never bounces a skater between rails that nearly touch
for (const L of CC.LEVELS) { let quick = 0; for (let sd = 1; sd <= 4; sd++) { const B = CC.buildLevel(L), s = new CC.Skater(B.w, { seed: sd, spawn: B.spawn }), b = new CC.Bot(s, B, { skill: 0.7, seed: sd }); let last = -99; for (let i = 0; i < 120 * 90; i++) { const J = b.think(); if (s.st !== 'ground') J.grind = i % 14 < 7; s.step(J); for (const e of s.ev) if (e.t === 'grind') { if (i - last < 20) quick++; last = i; } s.ev.length = 0; } } if (quick > 6) fail(L.id + ' rails trade the skater ' + quick + ' times'); }
// a wall never stops a run: most of a second after touching one you are rolling again, and coasting hands-off seldom hits one square
for (const L of CC.LEVELS) { let hits = 0, slow = 0; for (let sd = 1; sd <= 8; sd++) { const B = CC.buildLevel(L), s = new CC.Skater(B.w, { seed: sd, spawn: B.spawn }), r = CC.rng(sd * 5); let x = 0, at = -1; for (let i = 0; i < 120 * 60; i++) { if (i % 100 === 0) x = r() < 0.5 ? 0 : r() < 0.5 ? -1 : 1; s.step({ x, y: 0 }); if (s.ev.some((e) => e.t === 'wall')) { hits++; at = i; } if (at > 0 && i === at + 84 && s.st === 'ground' && s.n[1] > 0.95 && s.speed() < 4) slow++; s.ev.length = 0; } } if (slow > Math.max(2, hits * 0.12)) fail(L.id + ' still crawling after ' + slow + ' of ' + hits + ' walls'); console.log(`${L.id}: ${(hits / 8).toFixed(1)} walls a minute with no jumping, ${slow} of ${hits} left it crawling`); }
// holding Grind and never balancing: slipping off coping needs a fresh press, so it can't farm points
for (const L of CC.LEVELS) { let sum = 0; for (let sd = 1; sd <= 8; sd++) { const B = CC.buildLevel(L), s = new CC.Skater(B.w, { seed: sd, spawn: B.spawn }), r = CC.rng(sd * 9); let turn = 0, wait = false; for (let i = 0; i < 120 * 60; i++) { if (i % 90 === 0) turn = r() < 0.5 ? 0 : r() < 0.5 ? -1 : 1; s.step({ x: s.st === 'ground' ? turn : 0, y: 0, ollie: s.st === 'ground' && i % 130 < 60, grind: true }); for (const e of s.ev) { if (e.t === 'slip') wait = true; if (e.t === 'grind' && wait) { fail(L.id + ' caught a rail after a slip without a new press'); wait = false; } } s.ev.length = 0; } sum += s.score; } console.log(`${L.id}: holding Grind for a minute scores ${Math.round(sum / 8)}`); }
// the duel's rules
{ let now = 0; const d = new CC.Duel(['a', 'b', 'c'], now, () => 0); const K = (n) => ({ n, k: 'flip', full: 100 }); if (d.d.w !== 'a') fail('duel setter'); d.report('b', 1, [K('Kickflip')], now); if (d.d.ph !== 'set') fail('only the setter sets'); d.report('a', 1, [K('Kickflip'), K('Heelflip')], now); if (d.d.ph !== 'copy' || d.d.tr.length !== 2) fail('duel set'); d.report('b', 1, [K('Kickflip')], now); if (d.d.ok.b) fail('half a line is not a copy'); d.report('b', 1, [K('Heelflip'), K('Kickflip')], now); now = 27000; d.tick(now); if (d.d.L.c !== 1 || d.d.L.b !== 0 || d.d.ph !== 'show') fail('duel letters'); now += 4000; d.tick(now); if (d.d.w !== 'b') fail('next setter'); d.drop('b', now); if (d.d.w !== 'c') fail('setter left'); d.drop('a', now); if (d.d.ph !== 'over' || d.d.win !== 'c') fail('last one left wins'); }
console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
