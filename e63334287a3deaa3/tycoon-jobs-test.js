/* The checks of the tycoon games' daily jobs (tycoon-jobs.js) that are the same in every game. Not a test on its own: each
   game's test.js calls it with what is its own.
   g: { ok(cond, name),  make(saved): a core,  early(): a save 20 minutes into a new game,  late(): a save with most of the game
        open,  step(core, seconds): play with nobody touching anything,  away(core, seconds): away earnings,
        hands(core, id): a player doing job `id` until it is done or 15 minutes are up (steps the core itself), returns the seconds,
        coin(core): how much of the lasting currency, gain(core): what cashing in would give now,
        on(core): is the jobs' x2 boost on,  es: the game's Spanish words, extra: names that need no Spanish } */
'use strict';
const J = require('./tycoon-jobs.js');
const DAY = 864e5, NOON = new Date(2026, 11, 20, 12).getTime(), copy = o => JSON.parse(JSON.stringify(o));
module.exports = function (g) {
  const ok = (c, name) => g.ok(c, 'jobs: ' + name), LIST = g.make(null).jobs.list, ids = s => s.jobs.today().map(j => j.i).join(' ');
  const at = (saved, ms) => { const c = g.make(saved && copy(saved)); c.jobs.now = () => ms; c.jobs.look(); return c; };
  const def = id => LIST.filter(d => d.id === id)[0];
  const strip = s => { const o = copy(s); delete o.jobs; return JSON.stringify(o); };

  // the list
  ok(LIST.length >= 12 && new Set(LIST.map(d => d.id)).size === LIST.length && new Set(LIST.map(d => d.g)).size >= 3, 'at least 12, with their own names, of three kinds or more (' + LIST.length + ')');
  const need = s => (s.match(/\{\w+\}/g) || []).sort().join(), es = Object.assign({}, J.ES, g.es);
  const bad = []; LIST.forEach(d => [d.t, d.how].forEach(t => { if (!t || !es[t] || es[t] === t || need(t) !== need(es[t])) bad.push(d.id + ': ' + t); }));
  Object.keys(J.ES).forEach(t => { if (need(t) !== need(J.ES[t])) bad.push(t); });
  ok(!bad.length, 'every line in both languages, with the same numbers in it ' + bad.join(' | '));
  ok(LIST.every(d => ![d.t, d.how, es[d.t], es[d.how]].some(t => /\u2014|\u2013/.test(t))), 'no long dashes');

  // when they begin
  const c0 = g.make(null); c0.jobs.now = () => NOON; c0.jobs.look(); g.step(c0, 5);
  ok(!c0.jobs.ready() && c0.jobs.line() === null && c0.S.jobs.t > 4 && c0.S.jobs.t < 6, 'none in the first minutes of a new game');
  c0.S.jobs.t = J.WAIT - 3; g.step(c0, 1); const before = c0.jobs.ready(); g.step(c0, 5); ok(!before && c0.jobs.ready() && c0.jobs.today().length === 3, 'and three after 20 minutes of play');

  // the same date, the same three; the time of day and the state of the game's dice make no difference
  const late = g.late(), early = g.early(), days = []; for (let k = 0; k < 400; k++) days.push(NOON + k * DAY);
  ok(days.slice(0, 40).every(d => { const a = at(late, d); return a.jobs.today().length === 3 && ids(a) === ids(at(late, d + 9 * 36e5)) && ids(a) === ids(at(late, d - 11 * 36e5)); }), 'the same date gives the same three, morning or night');
  const seen = {}, per = days.map(d => ids(at(late, d))); let again = 0; per.forEach((x, k) => x.split(' ').forEach(i => { seen[i] = 1; if (k && per[k - 1].split(' ').includes(i)) again++; }));
  ok(new Set(per).size > 25 && again < days.length * 0.6, 'other days give other ones (' + new Set(per).size + ' sets in ' + days.length + ' days, ' + again + ' back the next day)');
  // never one that can't be done
  for (const [nm, sv] of [['20 minutes in', early], ['late on', late]]) {
    let wrong = [], skipped = 0, groups = 0; const probe = at(sv, NOON), not = LIST.filter(d => d.ok && !d.ok(probe)).map(d => d.id);
    days.forEach(d => { const a = at(sv, d); a.jobs.today().forEach(j => { if (not.includes(j.i)) wrong.push(j.i); }); if (J.order(J.day(d), LIST).slice(0, 3).some(x => not.includes(x.id))) skipped++; if (new Set(a.jobs.today().map(j => def(j.i).g)).size === 3) groups++; });
    ok(!wrong.length && at(sv, NOON).jobs.today().length === 3, nm + ': a job that can’t be done yet is never picked ' + wrong.slice(0, 3).join());
    ok(nm === 'late on' || (not.length && skipped > 5), nm + ': (' + not.length + ' can’t be done, and were passed over on ' + skipped + ' days)');
    ok(groups > days.length * 0.9, nm + ': three different kinds of job (' + groups + ' of ' + days.length + ' days)');
  }

  // only the player's own hands count
  const can = c => LIST.filter(d => !d.ok || d.ok(c)).map(d => d.id);
  for (const [nm, sv] of [['20 minutes in', early], ['late on', late]]) {
    const all = can(at(sv, NOON)), moved = [];
    for (let k = 0; k < all.length; k += 3) { const c = at(sv, NOON), js = c.jobs.only(all.slice(k, k + 3)); g.step(c, 240); g.away(c, 6 * 3600); g.step(c, 2); js.forEach(j => { if (j.n || j.d) moved.push(j.i + ' ' + j.n); }); }
    ok(!moved.length, nm + ': helpers and away pay do nothing for a job ' + moved.join());
  }
  const took = {}; [early, late].forEach(sv => can(at(sv, NOON)).forEach(id => { const c = at(sv, NOON); c.jobs.only([id]); const t = g.hands(c, id); if (!c.jobs.today().some(j => j.i === id && j.d)) took[id] = 'not done, ' + c.jobs.today().map(j => j.i + ' ' + j.n + '/' + j.g); else if (typeof took[id] !== 'string') took[id] = Math.max(took[id] || 0, t); }));
  const never = LIST.filter(d => !(took[d.id] >= 0)).map(d => d.id + ': ' + (took[d.id] || 'never possible here')); ok(!never.length, 'and hands can finish every one of them ' + never.join(' | '));

  // prizes
  const finish = c => c.jobs.today().slice().forEach(j => { if (!j.d) { j.n = j.g; } }), got = [];
  let c = at(late, NOON); const cur0 = g.coin(c), gain0 = g.gain(c), want = Math.max(1, Math.round(gain0 * c.jobs.share));
  c.jobs.today()[0].n = 1e9; c.jobs.look(); ok(c.jobs.kept() === 1 && g.coin(c) === cur0 && !g.on(c), 'one job is one boost kept, not started');
  finish(c); c.jobs.look(); ok(c.jobs.allDone() && c.jobs.kept() === 3 && g.coin(c) === cur0 + want, 'all three are three boosts and ' + want + ' of what lasts (' + Math.round(c.jobs.share * 100) + '% of ' + gain0 + ')');
  ok(Math.abs(g.gain(c) - gain0) <= 1, 'which takes nothing from the next cash-in (' + gain0 + ', ' + g.gain(c) + ')');
  finish(c); c.jobs.look(); g.step(c, 3); c = at(c.save(), NOON + 36e5); g.step(c, 3); ok(g.coin(c) === cur0 + want && c.jobs.kept() === 3 && c.jobs.allDone(), 'given once, also after a reload');
  ok(/3/.test(c.jobs.line().text) && c.jobs.line().boost, 'then the line says the boosts are ready');
  // the same day can't be done twice, whatever the clock does
  c = at(c.save(), NOON + DAY); ok(!c.jobs.allDone() && c.jobs.today().every(j => !j.n && !j.d), 'the next day has new ones');
  finish(c); c.jobs.look(); ok(c.jobs.kept() === 3 && g.on(c), 'a fourth boost is not kept: it starts at once');
  const cur1 = g.coin(c); [NOON, NOON + DAY, NOON - 0.3 * DAY, NOON + DAY].forEach(ms => { c = at(c.save(), ms); g.step(c, 2); }); ok(c.jobs.allDone() && g.coin(c) === cur1, 'turning the clock back does not bring a day back');
  c = at(c.save(), NOON + 40 * DAY); ok(c.jobs.today().every(j => !j.d), '(forward does give a new day)'); c = at(c.save(), NOON + DAY); ok(c.S.jobs.d === J.day(NOON + 40 * DAY), 'nor does going far forward and back again'); c = at(c.save(), NOON + 2 * DAY); ok(c.S.jobs.d === J.day(NOON + 2 * DAY), 'and putting it right again is not punished');
  // starting a boost
  c = at(late, NOON); finish(c); c.jobs.look(); ok(c.jobs.use() && c.jobs.kept() === 2 && g.on(c), 'a kept boost starts when the player says'); c.jobs.use(); c.jobs.use(); ok(!c.jobs.use() && c.jobs.kept() === 0, 'and none is left after the third');
  // a job that can no longer be done, and midnight in the middle of one
  c = at(late, NOON); const hard = LIST.filter(d => d.ok && !d.ok(at(early, NOON))).map(d => d.id)[0], e = g.make(copy(early)); e.jobs.now = () => NOON; e.jobs.look(); e.S.jobs.j[0] = { i: hard, n: 0, g: 5, a: 0 }; e.jobs.look();
  ok(e.jobs.today().length === 3 && !e.jobs.today().some(j => j.i === hard), 'a job that can no longer be done makes room for another (' + hard + ')');

  // starting over with a target that shrinks: what is done shrinks with it, so nothing is suddenly finished
  { const u = at(late, NOON), run0 = u.S.jobs.r, big = u.S.jobs.j.map(j => { const d = u.jobs.def(j.i); j.g = d.key ? j.g + 6 : j.g * 4; j.n = d.key ? j.g - 1 : Math.floor(j.g * 0.75); delete j.d; return [j.n, j.g]; }); u.S.jobs.r = run0 + 1; u.jobs.look();
    ok(u.jobs.today().every((j, i) => !j.d && j.n < j.g && j.g <= big[i][1]) && u.jobs.kept() === 0, 'starting over never finishes a job by itself (' + u.jobs.today().map((j, i) => big[i].join('/') + ' is ' + j.n + '/' + j.g).join(', ') + ')'); }

  // the saved field
  const base = strip(at(late, NOON).save()), id = LIST[0].id;
  const junk = [5, 'x', true, [], [1, 2], {}, { t: -5 }, { t: 'x', j: [] }, { t: 5000 }, { t: 5000, j: 'x' }, { t: 5000, d: 1, j: [null, 7, 'x', {}] }, { t: 5000, d: 3, p: 'x', j: [{ i: 'nothing', n: 1, g: 5 }], b: -4 }, { t: 1e300, d: 1e300, p: [1e300, 'x', null], b: 1e9, all: 'x', j: [{ i: id, n: 1e300, g: 1e300 }, { i: id, n: 'x', g: 4 }, { i: id, n: -3, g: 'x' }] }, { t: 5000, d: 20000, p: {}, j: [{ i: id, n: 2, g: 5, s: 'x', a: {} }, { i: id, n: 1, g: 5 }], b: 'x' }];
  const wrong = []; junk.forEach((x, k) => { try { const o = copy(late); o.jobs = x; const a = g.make(o); if (strip(a.save()) !== base) wrong.push(k + ' changed the save'); a.jobs.now = () => NOON; a.jobs.look(); a.jobs.did('x', {}); g.step(a, 2); const s = a.save().jobs; if (a.jobs.today().length !== 3 || !(s.b >= 0 && s.b <= 3) || !(s.t >= 0) || a.jobs.today().some(j => !(j.n <= j.g))) wrong.push(k + ' ' + JSON.stringify(s)); a.jobs.card(); a.jobs.line(); } catch (err) { wrong.push(k + ' ' + err.message); } });
  ok(!wrong.length, 'a broken field reads as new today and nothing else changes ' + wrong.join(' | '));
  const o = copy(late); delete o.jobs; const old = g.make(o); ok(strip(old.save()) === base && !old.jobs.ready() === !(old.S.jobs && old.S.jobs.d), 'a save without it loads as it was');
  return took;
};
