/* node tests/race-check.js [track id]: a full race of computer drivers on each circuit: do they get round, pass each other, and keep off each other? */
const FP = require('../js/cars.js'); require('../js/tracks.js'); require('../js/core.js'); const only = process.argv[2]; let bad = 0;
const fields = [['pim', 'marlo', 'pim', 'ciel', 'wren', 'marlo', 'ciel', 'pim'], ['v8', 'heck', 'toro', 'v8', 'heck', 'toro', 'v8', 'heck'], ['stock', 'stock', 'stock', 'stock', 'stock', 'stock', 'stock', 'stock'], ['gp', 'gp', 'gp', 'gp', 'gp', 'gp', 'gp', 'gp']];
for (const td of FP.TRACKS) { if (only && td.id !== only) continue; console.log(td.n);
  for (const f of fields) { // the quicker drivers start at the back
    const r = new FP.Race({ track: td.id, laps: 2, count: 0.5, seed: td.id, grid: f.map((id, i) => ({ id, name: 'D' + i, skill: 0.25 + i * 0.1 })) }); let hits = 0, big = 0, walls = 0, stuck = 0, swaps = 0, off = 0, prev = r.order.slice(); const w0 = process.hrtime.bigint(); let n = 0;
    while (r.cars.some((c) => !c.done) && r.time < 700) { r.step(); n++; for (const c of r.cars) { if (c.hit > 1.5) { if (c.scr > 0.05) walls++; else hits++; if (c.hit > 5) big++; } c.hit = 0; if (c.stuck > 2) stuck++; if (c.off >= 3) off++; } if (n % 60 === 0) { r.order.forEach((c, i) => { if (prev.indexOf(c) !== i) swaps++; }); prev = r.order.slice(); } }
    const ms = Number(process.hrtime.bigint() - w0) / 1e6 / n * 2, out = r.cars.filter((c) => !c.done).length, fin = r.order.filter((c) => c.done); if (out || big > 12) bad++;
    console.log('  ' + f[0].padEnd(6), out ? out + ' NOT HOME' : 'all home', ' touches', hits, 'hard', big, 'walls', walls, 'stuck', (stuck / 120).toFixed(1) + 's', 'off', (off / 120).toFixed(1) + 's', 'place changes', swaps >> 1, ' spread', fin.length ? (fin[fin.length - 1].done - fin[0].done).toFixed(1) + 's' : '-', ' ' + ms.toFixed(2) + ' ms a frame', ' order', r.order.map((c) => c.slot).join(''));
  } }
process.exitCode = bad ? 1 : 0;
