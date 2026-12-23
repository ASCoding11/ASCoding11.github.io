/* node tests/keys-check.js [car:track ...] [off]: a slow-reacting person on a keyboard with every driving help on. They hold the
 * gas down, never brake, and tap left or right towards the racing line: a decision every 8 frames, acted on 9 frames late.
 * Counts how long and how often two or more wheels leave the road, over two flying laps and the one before. "off" turns the
 * brake helper off, to see what it is worth (and that it changes nothing for people who don't use it). */
const FP = require('../js/cars.js'); require('../js/tracks.js'); require('../js/core.js'); const arg = process.argv.slice(2), off = arg.includes('off'), want = arg.filter((a) => a.includes(':'));
const ALL = ['pim:larkfield', 'k4:aldermoor', 'v8:aldermoor', 'gp:aldermoor', 'marsh2:aldermoor', 'heck:momiji', 'gp:larkfield', 'gt:tern', 'kitsune:selvo', 'nuage:corvo', 'cigar:aldermoor', 'toro:quay'];
let bad = 0;
for (const w of want.length ? want : ALL) {
  const [id, track] = w.split(':'), r = new FP.Race({ track, laps: 9, grid: [{ id, tune: {}, me: true, name: 'me' }], count: 0.1 }), c = r.me, t = r.t, lim = FP.profile(c.s, t, 1); Object.assign(c.help, { hum: 1, steer: 1, abs: 1, tc: 1, esc: 1, auto: 1 });
  let kb = 0, now = 0, n = 0, out = 0, trips = 0, was = 0, side = 0, clean = 0, run = 0, slow = 0, hits = 0; const q = [], laps = [];
  while (c.lap < 3 && n < 60 * 400) {
    if (n % 8 === 0) { const d = 8 + 0.55 * c.u, i = (c.idx + Math.round(d / t.ds)) % t.n, ax = t.px[i] + t.tz[i] * t.ln[i] - c.x, az = t.pz[i] - t.tx[i] * t.ln[i] - c.z, a = FP.wrap(Math.atan2(ax, az) - c.h); q.push([n + 9, process.env.HANDSOFF ? 0 : a > 0.02 ? 1 : a < -0.02 ? -1 : 0]); }
    while (q.length && q[0][0] <= n) now = q.shift()[1];
    const K = FP.keyTurn(c, t, kb, now, 1 / 60, true); kb = K.kb; const a = off || !r.go ? { st: K.st, gas: 1, brk: 0 } : FP.helper(c, t, lim, K.st, K.wide, 1, 0); c.ctl.steer = FP.clamp(a.st, -1, 1); c.ctl.gas = a.gas; c.ctl.brake = a.brk; r.step(); r.step(); n++;
    let o = 0; for (let k = 0; k < 4; k++) if (c.sf[k] > 2) o++; if (o >= 2) { out++; run = 0; if (!was) trips++; was = 1; } else if (++run > 30) was = 0; if (c.u > 6 && Math.abs(c.v) > c.u * 0.35) side++; if (c.hit > 2) hits++; c.hit = 0;
    for (const e of r.events.splice(0)) if (e.k === 'lap') { laps.push(e.t.toFixed(1) + (e.ok ? '' : '*')); if (e.ok) clean++; }
  }
  const ok = trips <= 5 && out / 60 < 5 && side < 60 && c.lap >= 3 && clean > 0 && !hits; if (!ok) bad++; void slow;
  console.log((id + ' ' + track).padEnd(20), (out / 60).toFixed(1).padStart(5) + 's off', String(trips).padStart(3) + ' trips', (side / 60).toFixed(1).padStart(5) + 's sideways', 'walls ' + hits, ' laps ' + laps.join(' '), ' perfect ' + lim.time.toFixed(1), ok ? '' : '  <-- too hard');
}
console.log(bad ? bad + ' too hard for a slow keyboard player' : 'All clean.'); process.exitCode = bad && !off ? 1 : 0;
