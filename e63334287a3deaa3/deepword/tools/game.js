/*
 * The game's own answer and scoring code, for the tools in this folder (curate.js, check-scores.js, check-safe.js).
 * It cuts the region of ../index.html between the two marker comments
 *     answers and scoring: start (tools/game.js runs this)   ...   answers and scoring: end (tools/game.js runs this)
 * and runs it in a node vm whose global is also `window`, after ../prompts.js, ../prompts-2.js, ../plan.js and bank/index.js, then runs every
 * bank file (heads and tails), so a tool reads lists, matches answers and scores them exactly as the page does.
 * No dependencies. Nothing here is loaded by the browser.
 *
 *     const g = require('./game.js');          // the whole game, every bank file loaded (on first use)
 *     g.P[59].q; g.check(g.P[59], 'elefant'); g.rankInfo(g.P[59], e, '20261212'); g.said(p); g.entriesOf(p); ...
 *
 *     const h = require('./game.js').load({ bank: dir, files: 'none', rank: false });   // another copy
 *       bank    folder of the bank files (default ../bank)
 *       files   'all' (default), 'none', or an array of list names: which lists' files to run
 *       rank    false: leave out the curated part (the DW_EXT.rank lines), as curate.js needs before it writes them
 *       html    another index.html to cut the region from
 *       articles false: don't skip a leading a, an or some in what is checked, for comparing the lists' own answers
 *       plan    false: leave plan.js out, so picksFor() picks as it does on a day with no plan
 *
 * Besides the game's names (NAMES below) a loaded copy has:
 *     ctx                 the vm context (ctx.DW_EXT.index is bank/index.js)
 *     index               bank/index.js: { list: [file, count, chunks] }
 *     lists               every list name in the index
 *     promptsOf(list)     the prompts that use a list
 *     loadList(list)      run a list's head and tail files (done already for the lists in `files`)
 *     setRank(list, o)    give a list a curated part (what DW_EXT.rank does); null or {} for none
 *     all(list)           every answer of a list, after its drops and adds (fullEntries)
 *     fileOf(list)        the bank file name of a list: '@words' -> words, '~13' -> p13, 'animals' -> l-animals
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const DW = path.join(__dirname, '..');
const START = '/* ---------- answers and scoring: start (tools/game.js runs this) ---------- */';
const END = '/* ---------- answers and scoring: end (tools/game.js runs this) ---------- */';
const NAMES = ('P BANK CATS EXT RANK MORE DAILY_POOLS TIERS WORD_FAMILIAR PROMPTS_PER_DIVE norm parseList listEntries fullEntries filtered ' +
  'entriesOf coreCount byN mapOf check suggest known said rankInfo rarityOf score pointsFor tierOf depthOf SQ ranksOf gemPool seafloorFind ' +
  'setSeed makePrompt dailyPool picksFor randomPicks dayKey safeRe loadExt extFull tailPending absBand foldA dlev oneOff canon strHash ' +
  'mulberry32 shuffle PLAN planned dayNum').split(' ');
const fileOf = key => key === '@words' ? 'words' : key[0] === '~' ? 'p' + key.slice(1) : 'l-' + key;

function cut(html) {
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a < 0 || b < a) throw new Error('game.js: the two "answers and scoring" marker comments are not in index.html');
  return html.slice(a + START.length, b);
}
function load(opts) {
  opts = opts || {};
  const bank = opts.bank || path.join(DW, 'bank');
  const region = cut(fs.readFileSync(opts.html || path.join(DW, 'index.html'), 'utf8'));
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  const run = (code, name) => vm.runInContext(code, ctx, { filename: name });
  // the page's own data files, in the page's order: the questions, the year's questions and the year plan
  for (const f of ['prompts.js', 'prompts-2.js', 'plan.js']) if (fs.existsSync(path.join(DW, f)) && !(f === 'plan.js' && opts.plan === false)) run(fs.readFileSync(path.join(DW, f), 'utf8'), f);
  const ixf = path.join(bank, 'index.js');
  if (fs.existsSync(ixf)) run(fs.readFileSync(ixf, 'utf8'), 'bank/index.js');
  run("'use strict';" + region + '\n;globalThis.__g={' + NAMES.map(n => n + ':typeof ' + n + "!=='undefined'?" + n + ':undefined').join(',') + '};', 'index.html (answers and scoring)');
  const g = ctx.__g; delete ctx.__g;
  // articles: false reads answers as written: "a flat" isn't "flat" here. For the tools that compare the lists' own
  // answers with each other (curate.js); a player's "a cat" still counts as "cat"
  if (opts.articles === false) run("if(typeof noArticle!=='undefined')noArticle=()=>'';", 'game.js (articles: false)');
  for (const n of ['P', 'norm', 'check', 'rankInfo', 'said', 'entriesOf', 'mapOf', 'picksFor', 'fullEntries']) if (g[n] === undefined) throw new Error('game.js: the region in index.html no longer defines ' + n);
  g.ctx = ctx; g.bank = bank; g.fileOf = fileOf;
  g.index = (ctx.DW_EXT && ctx.DW_EXT.index) || {};
  g.lists = Object.keys(g.index);
  const realRank = ctx.DW_EXT.rank;
  g.bankRank = {}; // with rank: false, each bank file's curated part as written (not applied): curate.js keeps its fa and q
  g.loadList = name => {
    const ix = g.index[name]; if (!ix) return false;
    const files = [ix[0]]; for (let k = 2; k <= (ix[2] > 1 ? ix[2] : 1); k++) files.push(ix[0] + '.' + k);
    if (opts.rank === false) ctx.DW_EXT.rank = (n, o) => { g.bankRank[n] = o; };
    try {
      for (const f of files) { const p = path.join(bank, f + '.js'); if (!fs.existsSync(p)) throw new Error('game.js: ' + p + ' is in bank/index.js but not on disk'); run(fs.readFileSync(p, 'utf8'), 'bank/' + f + '.js'); }
    } finally { ctx.DW_EXT.rank = realRank; }
    return true;
  };
  g.setRank = (name, o) => realRank(name, o || {});
  g.all = name => g.fullEntries(name);
  const byList = new Map(); for (const p of g.P) { if (!byList.has(p.L)) byList.set(p.L, []); byList.get(p.L).push(p); }
  g.promptsOf = name => byList.get(name) || [];
  const files = opts.files === undefined ? 'all' : opts.files;
  for (const name of files === 'all' ? g.lists : files === 'none' ? [] : files) g.loadList(name);
  return g;
}

const api = { load, cut, fileOf, NAMES, START, END, DW };
let dflt = null;
for (const n of NAMES.concat(['ctx', 'bank', 'index', 'lists', 'loadList', 'setRank', 'all', 'promptsOf'])) {
  Object.defineProperty(api, n, { enumerable: true, get() { return (dflt || (dflt = load()))[n]; } });
}
module.exports = api;
