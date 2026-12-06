/*
 * What a blind test says about a list as it stands under the current curated files (nothing is written).
 *     node probe.js <list> [<list> ...]        every prompt of those lists
 *     node probe.js <list>@<index>             one prompt
 * The test answers (probes.json) were written from general knowledge by people who never saw the game's lists:
 * 3 obvious answers, 5 common, 5 lesser-known, 8 deep ones, a few "lures" and some other ways of writing answers.
 * SOME OF THEM ARE WRONG, so each refused one has to be judged, not copied. For each answer this prints the score
 * it gets now, or REFUSED. Marks:  !!  = looks wrong and needs a decision (an obvious answer refused or scoring
 * over 30, a common one over 50, anything refused, another way of writing that lands on a different answer).
 */
'use strict';
const path = require('path'), fs = require('fs');
const game = require('./game.js'), cur = require('./curate.js');
const PROBES = process.env.DW_PROBES || path.join(__dirname, '..', '..', 'probes.json');
const probes = new Map(JSON.parse(fs.readFileSync(PROBES, 'utf8')).map(x => [x.i, x]));
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (!args.length) { console.error('usage: node probe.js <list>[@<index>] ...'); process.exit(1); }
const g = game.load({ rank: false });
const C = cur.readCurated(g, path.join(__dirname, 'curated'));
const byFile = new Map(g.lists.map(k => [g.fileOf(k), k]));
let bad = 0, total = 0;
for (const a of args) {
  const [name, idx] = a.split('@');
  const key = g.index[name] ? name : byFile.get(name);
  if (!key) { console.log('"' + name + '" is not a list'); continue; }
  const keys = [key]; const own = C.lists.get(key); if (own) for (const k of own.inherit) keys.unshift(k);
  for (const k of keys) cur.compile(g, C, k);
  for (const p of g.promptsOf(key)) {
    if (idx != null && String(p.b) !== idx) continue;
    const pr = probes.get(p.b); if (!pr) continue;
    console.log('\nPROMPT ' + p.b + ' | ' + p.q + '   [' + g.entriesOf(p).length + ' answers]');
    const one = (t, maxR) => {
      total++;
      const e = g.check(p, t);
      if (!e) { bad++; const s = g.suggest(p, t); return '!! ' + t + ' REFUSED' + (s.length ? ' (button: ' + s.map(x => x.raw).join(' / ') + ')' : ''); }
      const r = g.rankInfo(p, e, ''); const how = g.check.how;
      const shown = g.norm(e.raw) === g.norm(t) ? t : t + ' (= ' + e.raw + ')';
      const flag = maxR && r.R > maxR; if (flag) bad++;
      return (flag ? '!! ' : '') + shown + ' ' + r.R + (r.lure ? ' lure' : '') + (r.pos ? ' #' + r.pos : '') + (how === 'fix' ? ' [guessed]' : '');
    };
    console.log('  obvious (should be 10-30):  ' + pr.obvious.map(t => one(t, 30)).join(' | '));
    console.log('  common (should be 50 or less):  ' + pr.common.map(t => one(t, 50)).join(' | '));
    console.log('  lesser-known (usually 50-90):  ' + pr.lesser.map(t => one(t, 0)).join(' | '));
    console.log('  deep (usually 70-100):  ' + pr.deep.map(t => one(t, 0)).join(' | '));
    if ((pr.lures || []).length) console.log('  called lures by the test writer:  ' + pr.lures.map(t => one(t, 0)).join(' | '));
    const vs = [];
    for (const [typed, meaning] of pr.variants || []) {
      total++;
      const e1 = g.check(p, typed), e2 = g.check(p, meaning);
      if (e1 && e2 && e1 === e2) vs.push('"' + typed + '" ok');
      else { bad++; vs.push('!! "' + typed + '" ' + (e1 ? 'is read as ' + e1.raw : 'REFUSED') + ', meant ' + meaning + (e2 ? ' (= ' + e2.raw + ')' : ' (REFUSED too)')); }
    }
    if (vs.length) console.log('  other ways of writing:  ' + vs.join(' | '));
  }
}
console.log('\n' + bad + ' of ' + total + ' test answers marked !!');
