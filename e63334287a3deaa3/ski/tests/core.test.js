// node tests/core.test.js [seeds] [metres]: rides thousands of mountains with a skier who only follows the safe line (nobody may
// ever be forced to fall), then with skiers who do tricks, and checks scoring rules. No browser needed.
// It also rides the three runs in runs.json again, which must come to the same score: the daily ranking depends on it. If that
// fails, the rules changed: add one to VER in core.js, then `node tests/core.test.js write` writes the three down again.
const PART = process.argv[4] || 'all'; // 'safe' or 'tricks' runs one half, so the two can run side by side
const PF = require('../js/core.js'), N = +process.argv[2] || 400, M = +process.argv[3] || 7000;
const fs = require('fs'), FILE = __dirname + '/runs.json', RUNS = JSON.parse(fs.readFileSync(FILE, 'utf8'));
if (process.argv[2] === 'write') { // the same three runs, ridden by the skier who does tricks
  for (const r of RUNS.runs) { const S = PF.newRun(new PF.Mountain(r.seed), { at: r.at }), T = new PF.Tape(), B = {}, H = {}; while (!S.over && S.d < (r.to || 6000)) { const I = PF.tidy(PF.bot(S, r.skill, B), H); T.add(I); PF.step(S, I); } Object.assign(r, { s: Math.round(S.score), m: Math.round(S.dist), d: S.d, tape: T.text() }); }
  RUNS.ver = PF.VER; fs.writeFileSync(FILE, JSON.stringify(RUNS, null, 1) + '\n'); console.log('written down for engine', PF.VER); process.exit(0);
}
let bad = 0, longest = 0, T = 0, minGap = 9, airs = [], speeds = []; const why = {}, t0 = Date.now(); let steps = 0;
if (PART !== 'tricks') for (let s = 1 + (+process.argv[5] || 0); s <= N + (+process.argv[5] || 0); s++) {
  const m = new PF.Mountain(s * 7717, { first: s % 5 === 0 }), S = PF.newRun(m); let mv = 99, over = 0;
  while (!S.over && S.d < M && S.t < 900) { const I = PF.bot(S, 0); if (s % 3 === 0 && !S.rail) I.j = S.g || S.ld.t > 0.35; else if (s % 3 === 1 && S.g) I.y = S.v > 15 ? -0.6 : 0; PF.step(S, I); steps++; if (S.d > 150 && S.g) mv = Math.min(mv, S.v); for (const e of S.ev) if (e.t === 'land') airs.push(e.air); else if (e.t === 'gapped') over++; if (!Number.isFinite(S.y + S.v)) { S.why = 'NaN'; S.over = true; } }
  T += S.t; speeds.push(S.dist / S.t);
  if (m.feats.filter((f) => f.done).length !== over) { bad++; why.paid = (why.paid || 0) + 1; } // a crevasse nobody has jumped yet must still pay
  if (S.over || S.t >= 900) { bad++; why[S.why || 'stuck'] = (why[S.why || 'stuck'] || 0) + 1; if (bad <= 12) { const mo = m.mods.filter((q) => q.d0 <= S.d).pop(); console.log('seed', s * 7717, 'fell', S.why, 'at', S.d.toFixed(0), PF.PLACES[S.place].id, mo.k, '+' + (S.d - mo.d0).toFixed(0), 'v', S.v.toFixed(1), 'off line', (S.x - m.at(m.L, S.d)).toFixed(1)); } }
}
if (PART !== 'tricks') airs.sort((a, b) => a - b); const pc = (a, p) => a[Math.floor((a.length - 1) * p)].toFixed(2);
if (PART !== 'tricks') console.log(`safe skier: ${N} mountains of ${M} m, ${bad} falls`, why, `| avg speed ${(speeds.reduce((a, b) => a + b) / N).toFixed(1)} m/s | airs per run ${(airs.length / N).toFixed(0)}, seconds in the air p10 ${pc(airs, 0.1)} p50 ${pc(airs, 0.5)} p90 ${pc(airs, 0.9)} max ${pc(airs, 1)} | ${(1e3 * (Date.now() - t0) / steps).toFixed(1)} us a step`);
if (PART !== 'safe') for (const skill of [0.6, 0.85, 1]) {
  const sc = [], ds = [], w = {}, names = {}; for (let s = 1; s <= 60; s++) { const S = PF.newRun(new PF.Mountain(s * 31)), B = {}; while (!S.over && S.d < M && S.t < 900) { PF.step(S, PF.bot(S, skill, B)); for (const e of S.ev) if (e.t === 'land' && e.n) names[e.n] = (names[e.n] || 0) + 1; } sc.push(S.score); ds.push(S.d); w[S.over ? S.why : 'finished'] = (w[S.over ? S.why : 'finished'] || 0) + 1; }
  sc.sort((a, b) => a - b); ds.sort((a, b) => a - b); console.log('trick skier', skill, 'median score', sc[30], 'top', sc[59], 'median metres', ds[30].toFixed(0), w, Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 9).map((q) => q.join(' x')).join(', '));
}
// the same mountain and the same presses are the same run
{ const go = () => { const S = PF.newRun(new PF.Mountain(99)), B = {}; for (let i = 0; i < 9000 && !S.over; i++) PF.step(S, PF.bot(S, 0.8, B)); return S.score + ':' + S.d; }; console.log(go() === go() ? 'same run twice: ok' : 'NOT REPEATABLE'); if (go() !== go()) bad++; }
// runs.json has runs written down with this version of the engine: ridden again they must come to exactly the same. If they don't, the engine changed,
// and every score in today's ranking would be thrown out as false: give PF.VER in core.js the next number and write the runs down again with
// `node tests/core.test.js write` (that day's older scores then leave the ranking, nobody's saved bests do)
if (PART !== 'tricks') {
  const ride = (r, tape) => { const q = new PF.Replay(r.seed, tape === undefined ? r.tape : tape, r.at); while (!q.work(1e6)); return q; }, same = (q, r) => !!q.r && q.r.s === r.s && q.r.m === r.m && q.S.d === r.d; let wrong = 0;
  if (RUNS.ver !== PF.VER) { wrong++; console.log('runs.json is for engine', RUNS.ver, 'and core.js says', PF.VER); }
  for (const r of RUNS.runs) {
    const q = ride(r), k = r.tape.length >> 2; if (!same(q, r)) { wrong++; console.log('run on', r.seed, 'should come to', r.s, r.m, r.d, 'and came to', q.r, q.S && q.S.d); }
    for (const t of [r.tape.slice(0, k) + r.tape.slice(k + 3), r.tape.slice(0, -40), '9' + r.tape, '', null, 7, r.tape + '%%%']) if (same(ride(r, t), r)) { wrong++; console.log('a changed run still counts', String(t).slice(0, 20)); }
    const far = ride(Object.assign({}, r, { at: -r.at })); if (same(far, r)) { wrong++; console.log('the same presses from another spot still count'); }
  }
  console.log('written-down runs:', wrong ? wrong + ' WRONG' : 'ok'); bad += wrong;
}
process.exit(bad ? 1 : 0);
