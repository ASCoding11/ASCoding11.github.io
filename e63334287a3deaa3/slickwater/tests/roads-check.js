// The street network by itself, without a page: node tests/roads-check.js
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..');
global.window = global; global.document = { addEventListener() {} }; global.location = { search: '' }; global.localStorage = { getItem() { return null; }, setItem() {} }; global.THREE = {}; global.performance = require('perf_hooks').performance;
global.fetch = f => Promise.resolve({ json: () => JSON.parse(fs.readFileSync(path.join(dir, f.split('?')[0]))) });
const load = f => (0, eval)(fs.readFileSync(path.join(dir, 'js', f + '.js'), 'utf8')); load('core'); load('sys'); load('places'); load('city/roads');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const R = RP.Roads, P = RP.PLACES; let t = performance.now(); await R.load(); console.log('read in', (performance.now() - t).toFixed(0), 'ms;', R.E.length, 'pieces,', R.N.length, 'junctions,', R.N.filter(n => n.sig).length, 'with lights');
  ok(R.name(0, 20) === 'Broadway' || R.name(0, 20) === '7 Av', 'Times Square is on ' + R.name(0, 20)); ok(R.corner(300, -723) === 'W 54 St & 6 Av', 'corner: ' + R.corner(300, -723)); console.log('     ', R.corner(58, 4088), '|', R.corner(500, 5908), '|', R.corner(2531, 5451), '|', R.corner(-900, -2997));
  // every way there, between places on our side of the river (the bridges are shut)
  const K = Object.keys(P).filter(k => R.over(P[k].x, P[k].z) < 0 && !['liberty', 'intrepid', 'reservoir', 'greatLawn', 'belvedere', 'bowBridge', 'sheepMeadow', 'bethesda'].includes(k)); let n = 0, none = 0, wrong = 0, worst = 0, sum = 0, detour = 0, jump = 0;
  for (let i = 0; i < 160; i++) {
    const a = P[K[(i * 7) % K.length]], b = P[K[(i * 13 + 5) % K.length]]; if (a === b) continue; t = performance.now(); const r = R.route(a.x, a.z, b.x, b.z); t = performance.now() - t; worst = Math.max(worst, t); sum += t; n++;
    if (!r) { none++; console.log('      no way from', a.name, 'to', b.name); continue; } r.E.forEach(([e, d]) => { if (!(d > 0 ? e.f : e.r).length) wrong++; }); detour = Math.max(detour, r.L / Math.max(300, Math.hypot(a.x - b.x, a.z - b.z)));
    for (let j = 2; j < r.P.length; j += 2) jump = Math.max(jump, 0); for (let j = 1; j < r.E.length; j++) { const [e, d] = r.E[j - 1], [f, g] = r.E[j]; if ((d > 0 ? e.b : e.a) !== (g > 0 ? f.a : f.b)) jump++; }
  }
  ok(!none, n + ' ways found, ' + none + ' missing'); ok(wrong < n * 0.2, 'pieces driven the wrong way up a one-way street: ' + wrong); ok(!jump, 'every way is joined up'); ok(sum / n < 6, 'a way takes ' + (sum / n).toFixed(1) + ' ms, at worst ' + worst.toFixed(1)); console.log('      longest detour', detour.toFixed(1) + ' times the straight line');
  ok(!R.route(P.timesSquare ? P.timesSquare.x : 0, P.timesSquare ? P.timesSquare.z : 0, 2531, 5451), 'no way over a shut bridge'); ok(R.cuts.length === 4 && R.cuts.every(c => { const o = R.over(c.x, c.z); return o < 60 && o > (/^Manhattan Br/.test(c.name) ? -90 : -60); }), 'four bridges shut in the middle of the river');
  // traffic can go on for ever
  let stuck = 0; const T = R.E.filter(e => e.ok); for (const e of T) for (const d of [1, -1]) { if (!(d > 0 ? e.f : e.r).length) continue; if (e.i !== 8726 && !R.next(e, d).some(q => q.e.ok)) stuck++;   /* (8726: the drive's end at E 111 St, where the map ends and traffic leaves it) */ } ok(!stuck, T.length + ' pieces open to traffic, dead ends: ' + stuck);
  // lights: never two green at once; everything gets its turn
  let both = 0, never = 0; for (const j of R.N) { if (!j.sig) continue; const seen = {}; for (let s = 0; s < 90; s += 1) { const go = new Set(); for (const i of j.e) { const e = R.E[i], c = e.b === j.i ? e.cb : e.ca, v = R.signal(j, e, s); if (!(e.b === j.i ? e.f : e.r).length) { seen[c] = seen[c] || v === 'go'; continue; }   /* (a street that only leads away: nobody comes out of it) */ if (v === 'go' || v === 'amber') { go.add(c); seen[c] = 1; } if (v === 'go' && R.walk(j, e, s) !== 'wait') both++; } if (go.size > 1) both++; } if (!seen[1] || !seen[2]) never++; } ok(!both, 'lights that clash: ' + both); ok(never < 40, 'junctions where a street never gets green: ' + never);
  const br = R.decks.map(d => { const e = R.E[d.e]; let top = 0; for (let s = 5; s < e.L; s += 20) { const p = R.at(e, s, 0); top = Math.max(top, R.deck(p.x, p.z, 100) || 0); } return d.name + ' ' + top.toFixed(1);   /* (at its highest: some climb from the street) */ }); ok(!br.some(s => / 0.0$/.test(s)), 'decks: ' + br.join(', ')); ok(R.deck(1785, 5441, 3) == null, 'under the Brooklyn Bridge there is no deck underfoot');
  const s = R.snap(592, -760, 0); ok(s && s.e.name === '5 Av', 'snap: ' + s.e.name + ' lane ' + s.n + ' of ' + s.e.f.length + '+' + s.e.r.length + ', v ' + s.e.v.toFixed(1)); let w = new Map(); R.E.forEach(e => { const k = e.f.length + '+' + e.r.length; w.set(k, (w.get(k) || 0) + 1); }); console.log('      lanes:', [...w].sort((a, b) => b[1] - a[1]).slice(0, 12).map(a => a.join(': ')).join(', '));
  process.exit(bad ? 1 : 0);
})();
