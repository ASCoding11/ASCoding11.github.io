// Rule checks for Lokop's computer players. Run: node e63334287a3deaa3/lunge-line/tests/bots-check.js (under a minute)
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = html.indexOf('<script id="core">') + 18, root = {};
new Function('window', html.slice(a, html.indexOf('</script>', a)))(root);
const C = root.LLCore, ST = C.ST;
const block = html.slice(html.indexOf('\n', html.indexOf('// [BOT CHOICES')), html.indexOf('// BOT CHOICES]'));
const P = new Function(block + '\nreturn BOTC;')();
let done = 0, bad = 0;
const ok = (c, what) => { done++; if (!c) { bad++; console.log('FAIL: ' + what); } };

// ---- the choices on their own
const v = (s, t, more) => Object.assign({al: true, arm: 1, s, t, kd: 0}, more);
ok(P.opening(v(ST.STAG, 0), 5, ST, false) === 19, 'a stagger is an opening for what is left of it');
ok(P.opening(v(ST.STAG, 0), 26, ST, false) === 0, 'an opening already over by the time it is seen is none');
ok(P.opening(v(ST.LUNGE, 2), 4, ST, false) === 0 && P.opening(v(ST.LUNGE, 9), 4, ST, false) > 0, 'a lunge is open only once it has missed');
ok(P.opening(v(ST.IDLE, 50), 5, ST, false) === 0 && P.opening(v(ST.IDLE, 50), 5, ST, true) > 0, 'a turned back is open');
ok(P.opening(v(ST.STAG, 0, {al: false}), 0, ST, true) === 0, 'the dead are no opening');
ok(P.threat(v(ST.THRUST, 0), 4, ST) === 'thrust' && P.threat(v(ST.THRUST, 0), 26, ST) === '', 'a thrust seen too late is no threat');
ok(P.threat(v(ST.SWEEP, 0), 12, ST) === 'kick', 'a kick can be seen coming');
ok(P.road(true, 2, {over: 0, under: 0}) === 'under' && P.road(true, 0, {over: 0, under: 0}) === 'over', 'the way past follows their guard');
ok(P.road(false, 0, {over: 0, under: 0}) === 'fight', 'no headroom and a low guard: fight');
ok(P.road(true, 1, {over: 3, under: 0}) === 'under' && P.road(true, 1, {over: 0, under: 3}) === 'over', 'a way that keeps failing is dropped');
for (let g = 0; g < 3; g++) for (let mine = 0; mine < 3; mine++) {
  const f = P.feintAt(g, mine), s = 3 - f - g;
  ok(f !== g && s >= 0 && s <= 2 && s !== f && s !== g, 'feint ' + g + ' shows one height and strikes a third');
}
ok(P.favourite([2, 2, 0, 2]) === 2 && P.favourite([0, 1, 2, 0]) === -1 && P.favourite([]) === -1, 'a habit needs most of the list');
ok(P.guess({x: 100, vx: 3}, 2, 0, 500) > 100 && P.guess({x: 499, vx: 9}, 30, 0, 500) === 500, 'position carried forward, inside the stage');

// ---- in real matches
const LEVELS = ['easy', 'normal', 'hard', 'expert'];
function match(k, l0, l1, each) {
  const {S, w} = C.newMatch({arena: k % 4, N: [3, 5, 7][((k / 4) | 0) % 3], thr: 1});
  const m = [C.botMem(k * 131 + 5, l0), C.botMem(k * 911 + 17, l1)];
  for (let t = 0; t < 30000 && S.win < 0; t++) {
    const i0 = C.botInput(S, w, 0, m[0]), i1 = C.botInput(S, w, 1, m[1]);
    C.step(S, w, i0, i1);
    if (each) each(S, w, m, t, [i0, i1]);
  }
  return {S, w, m};
}
// Normal and Hard don't look at the other fencer as they are now: change them, and the buttons stay the same.
// (Easy and Expert make no plans and keep their older rules, late only on sword height and kicks, so they aren't held to this.)
const PLANS = LEVELS.filter(lv => C.BOT[lv].plans);
ok(PLANS.join() === 'normal,hard', 'only Normal and Hard make plans');
const copy = m => JSON.parse(JSON.stringify(m));
for (const lv of PLANS) {
  let tried = 0, differ = 0;
  for (let k = 1; k <= 3; k++) match(k, lv, lv, (S, w, m, t) => {
    if (t % 13 || S.win >= 0) return;
    for (let i = 0; i < 2; i++) {
      if (m[i].hist.length <= C.BOT[lv].react + 1 || S.room !== m[i].room) continue;
      const a = C.clone(S), b = C.clone(S), o = b.p[1 - i];
      Object.assign(o, {h: (o.h + 1) % 3, ah: (o.ah + 1) % 3, s: o.s === ST.STAG ? ST.THRUST : ST.STAG, t: 0, arm: o.arm ? 0 : 1, x: o.x + 37, y: o.y - 41, vx: -o.vx + 2, f: -o.f, gnd: !o.gnd, cr: o.cr ? 0 : 1});
      const ma = copy(m[i]), mb = copy(m[i]);
      tried++;
      if (C.botInput(a, w, i, ma) !== C.botInput(b, w, i, mb)) differ++;
    }
  });
  ok(tried > 100 && differ === 0, lv + ': buttons ignore what the other fencer is doing this instant (' + differ + ' of ' + tried + ' differ)');
}
// every new habit happens where it should and nowhere else, and the presses really make the moves
for (const lv of LEVELS) {
  const n = {punish: 0, defend: 0, feint: 0, habit: 0}, mv = {thrust: 0, roll: 0, sweep: 0, jump: 0};
  let feintOk = 0, stale = 0;
  for (let k = 1; k <= 12; k++) {
    const was = [0, 0], fe = [0, 0], due = [0, 0];
    const r = match(k, lv, lv, (S, w, m) => {
      for (let i = 0; i < 2; i++) {
        const s = S.p[i].s;
        if (s !== was[i]) { if (s === ST.THRUST || s === ST.LUNGE) mv.thrust++; else if (s === ST.ROLL) mv.roll++; else if (s === ST.SWEEP) mv.sweep++; }
        was[i] = s;
        // (Normal stops for a moment before it strikes, so give the strike a few ticks)
        if (m[i].n.feint > fe[i]) { fe[i] = m[i].n.feint; due[i] = 20; }
        if (due[i] > 0) { due[i]--; if (s === ST.THRUST || s === ST.LUNGE) { feintOk++; due[i] = 0; } }
      }
      for (const e of S.ev) if (e.k === 'room') for (let i = 0; i < 2; i++) if (m[i].room === S.room && (m[i].job || m[i].road || m[i].kickT)) stale++;
    });
    for (const m of r.m) for (const key in n) n[key] += m.n[key];
  }
  if (!C.BOT[lv].plans) ok(!n.punish && !n.defend && !n.feint && !n.habit, lv + ' makes none of the new plans ' + JSON.stringify(n));
  else ok(n.punish > 0 && n.defend > 0, lv + ' punishes and defends ' + JSON.stringify(n));
  if (lv === 'normal') ok(n.habit === 0, 'normal keeps no tally of habits');
  if (lv === 'hard') ok(n.feint > 0 && n.habit > 0, lv + ' feints and reads habits ' + JSON.stringify(n));
  if (n.feint) ok(feintOk >= n.feint * 0.4, lv + ': the strike after a feint really comes out (' + feintOk + ' of ' + n.feint + ')');
  ok(mv.thrust > 0, lv + ' thrusts');
  if (lv !== 'easy') ok(mv.roll > 0 && mv.sweep > 0, lv + ' rolls and kicks ' + JSON.stringify(mv));
  ok(stale === 0, lv + ': no plan is carried into the next stage');
}
// the same seeds play the same match
const h = () => { const r = match(5, 'expert', 'hard'); return C.hashState(r.S); };
ok(h() === h(), 'matches replay the same');

console.log(bad ? bad + ' of ' + done + ' checks failed' : 'all ' + done + ' checks passed');
process.exit(bad ? 1 : 0);
