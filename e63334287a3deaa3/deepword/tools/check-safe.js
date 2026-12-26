/*
 * School-safe check for Deepword's answers. Run it in this folder after editing prompts.js, tools/curated/ or
 * rebuilding bank/:
 *     node check-safe.js            (add --bank <dir> to check another copy of the bank)
 * It reads prompts.js and every bank file the way the game does (through game.js: the head files' DW_EXT.add, the
 * curated DW_EXT.rank lines with their hand-made adds `a`, shown names `n` and each prompt's own part `p`, which
 * may let answers in (`a`) and take answers out (`d`) for that prompt, and the tail files' DW_EXT.more)
 * and fails (exit 1) if any answer or spelling, in any list (prompts.js's own lists, answers written inline in a
 * prompt, the word list, the big files), contains a slur, a sexual term or a drug, or a word that starts like one
 * (the HARD and LOOK lists in blocklist.js, kept as hashes so this folder doesn't spell them out). ALLOW below
 * lists the few innocent names those rules catch. Problems are printed with the offending word masked, plus the
 * list and answer number, so they can be found. curate.js uses the same rule (`flagged`) for its [add] lines.
 */
'use strict';
const path = require('path');
const { on, look, HARD } = require('./blocklist.js');
// innocent names the rules catch (birds, places, foods): exact normalised spellings. build.js reads this set too,
// so a data row with one of these names is kept (its own rules are stricter: they also drop alcohol words)
const ALLOW = new Set([
  // animals
  'blue tit', 'great tit', 'coal tit', 'marsh tit', 'willow tit', 'crested tit', 'long tailed tit', 'penduline tit', 'tit', 'titmouse',
  'booby', 'blue footed booby', 'red footed booby', 'brown booby', 'masked booby', 'sperm whale', 'pygmy sperm whale', 'dwarf sperm whale', 'sperm',
  'horny toad', 'maine coon', 'maine coon cat', 'coon cat', 'naked mole rat', 'naked mole rats', 'moby dick', 'cockatoo', 'cock of the rock', 'andean cock of the rock', 'woodcock', 'cockatiel', 'cockatiels',
  // food
  'pasta fagioli', 'pasta e fagioli', 'fagioli', 'fagottini', 'fagottini pasta', 'cock a leekie', 'hoe cake', 'dicks drive in',
  'tonno e fagioli', 'fagioli e tonno', 'insalata di fagiolini', 'shitake', 'shitake mushroom', 'shitake mushrooms',
  // places
  'rio negro', 'fagradalsfjall', 'mount fagradalsfjall', 'fagradalsfjall a reykjanesi', 'wankhede', 'wankhede stadium', 'scunthorpe',
  'negro river', 'rio negro province', 'negros', 'negros island', 'bras d or lake', 'bras d or', 'bras dor lake', 'lake bras d or',
  'lake faguibine', 'faguibine', 'lake fagnano', 'fagnano', 'erta ale', 'penistone',
  // people
  'dick dastardly', 'dick whittington', 'dick cheney', 'fun with dick and jane', 'fage', 'fage yogurt', 'fage greek yogurt', 'fagner', 'vinny del negro', 'dicks sporting goods', 'emily dickinson', 'dickinson', 'angie dickinson', 'bruce dickinson',
  // everyday words and names
  'hoe', 'hoes', 'tinder', 'weed', 'butt', 'buttocks', 'butt kicks', 'rectum', 'bra', 'joint pain', 'wire stripper', 'trivia crack',
  'crack the whip', 'honky tonk', 'bing bong', 'isis', 'holocaust', 'analgesic', 'analgesics',
  // sound words
  'cock a doodle doo'
]);
// true when a normalised name breaks the rule (and isn't one of the innocent names above)
const flagged = n => !!n && !ALLOW.has(n) && (on(HARD, n) || look(n));
module.exports = { ALLOW, flagged };
if (require.main === module) {
  const arg = process.argv.indexOf('--bank');
  const g = require('./game.js').load(arg > 0 ? { bank: path.resolve(process.argv[arg + 1]) } : {});
  const BANK = g.BANK, norm = g.norm;
  const bad = [];
  const mask = s => s.replace(/[a-z]{3,}/g, w => w[0] + '*'.repeat(w.length - 2) + w[w.length - 1]);
  function scan(where, str, sep) {
    String(str || '').split(sep).forEach((tok, i) => {
      const names = tok.replace(/:[1-5]$/, '').split('|');
      for (const nm of names) { const n = norm(nm); if (flagged(n)) bad.push(where + ' #' + (i + 1) + ': ' + (process.env.DW_UNMASK ? n : mask(n))); }
    });
  }
  for (const k in BANK.lists) if (!/^~\d+$/.test(k)) scan('prompts.js lists.' + k, BANK.lists[k], ';');
  BANK.prompts.forEach((r, i) => { if (BANK.lists['~' + i] === r[2]) scan('prompts.js prompt ' + i, r[2], ';'); scan('prompts.js question ' + i, r[1].replace(/^Name /, ''), '\n'); });
  for (const t in BANK.words) scan('prompts.js words[' + t + ']', BANK.words[t], /\s+/);
  // the bank: every head file's answers, every tail file's, and the curated part of each list
  let files = 0;
  for (const k in g.EXT) { files++; scan('bank ' + k, g.EXT[k].a, ';'); }
  for (const k in g.MORE) for (const j in g.MORE[k]) { files++; scan('bank ' + k + ' tail ' + j, g.MORE[k][j], ';'); }
  for (const k in g.RANK) {
    const r = g.RANK[k] || {};
    for (const f of ['a', 's', 'l', 'g', 'x', 'd', 'q']) if (typeof r[f] === 'string') scan('bank ' + k + ' curated ' + f, r[f], ';');
    if (r.n && typeof r.n === 'object') scan('bank ' + k + ' curated shown names', Object.keys(r.n).map(x => x + '|' + r.n[x]).join(';'), ';');
    // a prompt's own part: its said, lure, gem and deep lines, and the answers it lets in (a) and takes out (d)
    if (r.p && typeof r.p === 'object') for (const i in r.p) for (const f of ['s', 'l', 'g', 'x', 'a', 'd', 'fa']) if (r.p[i] && typeof r.p[i][f] === 'string') scan('bank ' + k + ' curated prompt ' + i + ' ' + f, r.p[i][f], ';');
  }
  if (bad.length) { console.log(bad.length + ' answers fail the school-safe check:\n' + bad.join('\n')); process.exit(1); }
  console.log('OK: no answer or spelling in prompts.js or bank/ matches the school-safe lists (' + files + ' bank files checked, ' + Object.keys(g.RANK).length + ' with a curated part).');
}
