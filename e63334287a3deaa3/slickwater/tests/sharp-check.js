/* node tests/sharp-check.js: js/sharp.js on made-up phones, without a browser. A phone is: what the game's own sums take, what drawing a million dots takes (ms),
 * and how often its screen changes. A picture is shown at the next change of the screen after both are done. */
global.window = global; global.document = { hidden: false }; eval(require('fs').readFileSync(__dirname + '/../js/sharp.js', 'utf8'));
let bad = 0; const ok = (what, yes) => { console.log((yes ? 'ok   ' : 'FAIL ') + what); if (!yes) bad++; };
function play(phone, o) {
  const P = Object.assign({ cpu: 7, dots: 6, hz: 60, w: 844, h: 390, most: 1.7, from: 1, least: 0.6 }, phone), R = { pr: 0, sets: 0, kept: 0, at: [] };
  const X = RP.Sharp.make({ from: P.from, least: P.least, most: P.most, set: v => { R.pr = v; R.sets++; }, keep: v => { R.kept = v; } }); R.pr = X.first; R.X = X; let now = 0, seed = 7;
  R.run = (s, more) => { Object.assign(P, more || {}); const end = now + s * 1000, l = []; const n0 = R.sets; while (now < end) { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647, tick = 1000 / P.hz, long = P.stutter && r < P.stutter ? 60 + r * 900 : 0, work = Math.max(P.cpu + long, P.dots * P.w * P.h * R.pr * R.pr / 1e6 + 1) * (0.94 + 0.1 * r), dt = Math.max(1, Math.ceil(work / tick - 0.02)) * tick; now += dt; l.push(dt); X.frame(now, dt); } l.sort((a, b) => a - b); return { pr: R.pr, ms: l[l.length >> 1], sets: R.sets - n0 }; };
  return R;
}
const say = r => `sharpness ${r.pr.toFixed(2)}, a picture every ${r.ms.toFixed(1)} ms, ${r.sets} changes`; let r, p;
p = play({ dots: 6 }); r = p.run(60); ok('a good phone goes to the top within a minute: ' + say(r), r.pr > 1.69 && r.ms < 17); r = p.run(600); ok('and stays there: ' + say(r), r.pr > 1.69 && !r.sets);
p = play({ dots: 24 }); p.run(90); r = p.run(600); ok('a middling one finds what it can do: ' + say(r), r.pr > 1.1 && r.pr < 1.5 && r.ms < 17 && r.sets <= 12);
p = play({ dots: 70 }); p.run(60); r = p.run(600); ok('a weak one goes down until it is smooth: ' + say(r), r.pr < 0.86 && r.ms < 17 && r.sets <= 12);
p = play({ dots: 6, hz: 30 }); p.run(60); r = p.run(600); ok('one that shows 30 a second to save power keeps its sharpness: ' + say(r), r.pr >= 1);
p = play({ dots: 6 }); p.run(60); p.run(300, { hz: 30 }); r = p.run(300); ok('the same when that begins on the way: ' + say(r), r.pr > 1.4 && r.sets <= 8); r = p.run(60, { hz: 60 }); ok('and when it is over: ' + say(r), r.pr > 1.69);
p = play({ dots: 6, cpu: 29 }); p.run(60); r = p.run(600); ok('where the sums are what is slow, a coarser picture would not help, so it stays: ' + say(r), r.pr >= 1); ok('  and the game may say that Low is smoother', p.X.low());
p = play({ dots: 6, stutter: 0.03 }); r = p.run(300); ok('stutters while the streets are built don’t count: ' + say(r), r.pr > 1.69 && r.sets <= 6);
p = play({ dots: 6 }); p.run(60); r = p.run(30, { dots: 40 }); ok('Times Square is too much: down at once: ' + say(r), r.pr < 1.2 && r.ms < 20); r = p.run(90, { dots: 6 }); ok('and up again in a side street: ' + say(r), r.pr > 1.69);
p = play({ dots: 40, cpu: 29 }); p.run(90); r = p.run(600); ok('both slow: ' + say(r), r.ms < 34 && r.sets <= 12);
p = play({ dots: 6, hz: 120 }); r = p.run(120); ok('a 120 Hz screen: ' + say(r), r.pr > 1.4);
p = play({ dots: 90, most: 0.85, from: 0.85, least: 0.5, w: 1366, h: 768 }); p.run(60); r = p.run(300); ok('a weak laptop: ' + say(r), r.pr < 0.6); ok('  and the game may say that Low is smoother', p.X.low());
console.log(bad ? 'FAILED: ' + bad : 'all good'); process.exit(bad ? 1 : 0);
