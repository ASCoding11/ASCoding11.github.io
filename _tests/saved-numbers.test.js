// Putterby, Starhop and the football puzzles: a saved number that isn't one is shown as 0, never as part of the page.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src, fn, line } = require('./lib.js');
const BAD = '<b id="x">9</b>';

test('Putterby: the course buttons show saved bests as numbers', () => {
  const show = v => {
    const el = { courseSeg: {}, courseSeg2: {}, solo: {} };
    new Function('$', 'store', 'COURSES', 'pickedCourse', 'coursePar', fn('putterby/index.html', 'function renderCourses()') + ';renderCourses()')(
      id => el[id], { get: () => v }, { front: { n: 'Front nine', len: 9, best: 'best' } }, () => 'front', () => 27);
    return el.courseSeg.innerHTML;
  };
  assert.match(show(24), /Par 27 · best 24</);
  assert.ok(!show(BAD).includes('id="x"'));
  assert.ok(!show(0).includes('best'));
});

test('Putterby: the daily card shows saved shots as numbers', () => {
  const l = src('putterby/index.html').split('\n').filter(x => x.includes("$('scTable').innerHTML=") && x.includes('Daily hole'));
  assert.equal(l.length, 2);
  for (const row of l) for (const v of [3, BAD]) {
    const t = {}, d = { first: v, best: v, n: 2 };
    new Function('$', 'esc', 'hole', 'o', 'd', 'today', 'G', row)(() => t, String, { n: 'Pond', par: 3 }, { d }, d, true, { strokes: 1 });
    assert.ok(!t.innerHTML.includes('id="x"'));
    if (v === 3) assert.ok(t.innerHTML.includes('>3</td>'));
  }
});

test('Starhop: the results show the saved best and shards as numbers', () => {
  const lines = ['const best = +(G.mode', "$('#oBest').innerHTML", "$('#oReviveCost').innerHTML"].map(w => line('starhop/index.html', w) + ';out.push(el.innerHTML);').join('\n');
  const show = v => {
    const el = { innerHTML: '' };
    return new Function('$', 'save', 'G', 'run', 'SHARD_SVG', 'REVIVE_COST', 'el', 'out', lines + 'return out.join(" ")')(
      () => el, { best: v, shards: v, daily: { best: v } }, { mode: 'classic' }, { score: 1, startBest: 5 }, '', 50, el, []);
  };
  assert.match(show(7), /Best 7.*you have 7/);
  assert.ok(!show(BAD).includes('id="x"'));
});

test('Football puzzles: the unlimited record goes out as numbers and is saved as before', () => {
  const run = (saved, win) => {
    const kept = {}, u = new Function('store', 'cfg', fn('football-data/kit.js', 'function unlimited(win)') + ';return unlimited')(
      { get: (k, d) => saved || d, set: (k, v) => { kept[k] = JSON.parse(JSON.stringify(v)); } }, { slug: 'stat-duel' })(win);
    return { u, kept };
  };
  assert.deepEqual(run(null).u, { played: 0, wins: 0, streak: 0, best: 0 });
  assert.equal(run({ played: 1, wins: 1, streak: 1, best: BAD }).u.best, 0);
  const r = run({ played: 4, wins: 3, streak: 2, best: 2 }, true);
  assert.deepEqual(r.u, { played: 5, wins: 4, streak: 3, best: 3 });
  assert.deepEqual(r.kept['stat-duel:unl'], r.u);
});
