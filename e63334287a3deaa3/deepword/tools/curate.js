/*
 * Deepword's curated answers: what people actually say, in our own words, kept as plain text in tools/curated/ and
 * written into the bank files as their DW_EXT.rank line. Run from anywhere; no dependencies; it runs the game's own
 * code (game.js cuts it out of ../index.html), so what it prints is what the page will score.
 *
 *     node curate.js init <list> [--prompts]   write the skeleton file for a list (and, with --prompts, one for each
 *                                              of its prompts that has a filter). Never overwrites a file.
 *     node curate.js show <list>               the questions, filters, every hand-written answer with its weight, the
 *     node curate.js show <list>@<index>       first 150 data answers by fame, counts, and what the curated files give
 *     node curate.js check [list ...]          check the curated files (all of them when no list is named); exit 1 on
 *                                              anything refused; prints each prompt's bands
 *     node curate.js apply                     write the curated part into ../bank/ (each list's DW_EXT.rank line and
 *                                              the counts in bank/index.js) and curated/SNAPSHOT.txt. Needs no cache,
 *                                              changes nothing else, and running it twice changes nothing. Each line
 *                                              also gets q, the names guess() leaves alone (see guard.js); --no-guard
 *                                              leaves q out (for tests).
 *     node curate.js daily [YYYYMMDD]          read curated/daily.txt and print the DAILY_POOLS era for index.html
 *   <list> is a list name in prompts.js (animals, ~13, @words) or its bank file name (l-animals, p13, words).
 *   --bank <dir>, --curated <dir> and --html <file> point at other copies of ../bank/, curated/ and ../index.html
 *   (for tests).
 *
 * THE FILES (tools/curated/)
 *   <bank file>.txt            one list: l-animals.txt, p13.txt. First line `list: animals`. An optional second line
 *                              `inherit: birds sea` (for a list prompts.js makes out of others): after this file's own
 *                              said lines the named lists' said lines are merged in by position (line 1 of each, then
 *                              line 2 ...), read again through this list's spellings (the ones it does not have are
 *                              skipped and counted); their lures, gems, adds, drops and shown names come too.
 *   <bank file>@<index>.txt    one prompt: first line `prompt: 92 | Name an animal that starts with H` (the prompt's
 *                              place in BANK.prompts and its question, checked). Sections [said], [lure], [gem],
 *                              [deep], and its own [add] and [drop] (below); no [show].
 *   daily.txt                  one line per prompt: index | yes or no | question | reason
 *   SNAPSHOT.txt               written by `apply`: each curated prompt's places 1-3, 4-10, 11-30, how many answers
 *                              score 70, its gems and lures. Review a curation change as a diff of this file.
 *   Sections, each at most once, in any order; one answer per line, in any spelling the list accepts; whole-line
 *   # comments only:
 *     [said]   most said first, with the marker lines `--- 3`, `--- 10`, `--- 30` right after the 3rd, 10th and 30th
 *              answer (as many as the section reaches)
 *     [lure]   at most 8: the "unusual" picks lots of people reach for (30 points unless they are on the said list)
 *     [gem]    2 to 8 real, deep, fun answers; one of them is the day's Seafloor find (100 points)
 *     [deep]   hand-written answers that really are deep (90 points). Without a line here a hand-written answer of
 *              weight 3, 4 or 5 that no said, lure or gem line names goes on the said list after the curated
 *              lines (by weight, then fame), so it scores 70 or less: an ordinary answer nobody ranked is not deep.
 *              Hand-written answers of weight 1 or 2, data answers, adds and gems are deep without a line.
 *     [add]    Shown Name|spelling|spelling    a real answer the list is missing
 *              existing answer|new spelling    another spelling for an answer it has
 *     [drop]   answer            a wrong answer that came from the data (never a hand-written one)
 *              answer|spelling   one wrong spelling of an answer
 *     [show]   answer|Shown Name   a better name to show
 *   In a prompt file a line must pass the prompt's filter as it is written: "puma" under "starts with P", even
 *   where the list calls the animal a cougar (it is then shown as Puma there).
 *   A prompt file's own [add] and [drop] are about that one prompt. Many filters are a hand-written list of names
 *   ("a tropical fruit", "a sport done on wheels"): it misses real answers and lets a few wrong ones through.
 *     [add]    rollerblading               an answer the list has, in any spelling of it: it counts for this prompt
 *                                          whatever the filter says, under its own name and with every spelling
 *              Roller derby|rollerderby    an answer the list does not have (Shown Name|spelling|spelling): it joins
 *                                          the list, just as if the line stood in the list file's [add], and counts
 *                                          for this prompt. The same answer added in the list file or in another
 *                                          prompt file is one answer. More spellings for an answer the list already
 *                                          has go in the list file, not here.
 *     [drop]   iced tea                    an answer the filter lets through that is wrong for this prompt. It
 *                                          still counts for the list's other prompts, and may be hand-written.
 *   An answer under a prompt's [add] may be named in that file's [said], [lure], [gem] and [deep], in any spelling;
 *   one that no said line names is deep there (90), like any answer. A name cannot be under both. For a prompt
 *   whose file has either section `show` and `check` print "N answers: F through the filter, A added, D dropped"
 *   and the names. A prompt with no filter may have them too; a word prompt may not.
 *
 * HOW A LIST IS SCORED from them is in ../index.html (said(), rankInfo()). The DW_EXT.rank line this writes:
 *     DW_EXT.rank&&DW_EXT.rank("<list>",{v:1,s:"…",l:"…",g:"…",x:"…",a:"…",d:"…",n:{…},p:{"92":{s:"…",l:"…",g:"…",x:"…",a:"…",d:"…"}}});
 *   s said, l lures, g gems, x deep (first spellings, ';' between them), a adds, d drops, n shown names, q the names
 *   guess() must leave alone (written by apply from guard.js, not from the curated files), p the same
 *   four for single prompts (a said entry there is `first spelling|spelling` when the answer only passes the filter
 *   under that spelling) and a prompt's own a and d: the first spellings its [add] lets in and its [drop] takes
 *   out (a new answer from a prompt's [add] is in the list's `a` like any add; the prompt's `a` names it). An
 *   answer a curated line names (a prompt's [add] line too) that is only in a list's tail files also rides in the
 *   list's `a`, so it is there as soon as the head file is (a full build moves it into the head).
 */
'use strict';
const fs = require('fs'), path = require('path');
const game = require('./game.js');
const { flagged } = require('./check-safe.js');
const HERE = __dirname;
const SECTIONS = ['said', 'lure', 'gem', 'deep', 'add', 'drop', 'show'], PROMPT_SECTIONS = ['said', 'lure', 'gem', 'deep'], MARKS = [3, 10, 30], MAX_LURES = 8, MIN_GEMS = 2, MAX_GEMS = 8;
const PROMPT_FILE = PROMPT_SECTIONS.concat(['add', 'drop']); // what a prompt file may hold; its [add] and [drop] are about that one prompt
const mask = s => s.replace(/[a-z]{3,}/g, w => w[0] + '*'.repeat(w.length - 2) + w[w.length - 1]);
const fmt = n => Number(n).toLocaleString('en-US');
const fileOf = game.fileOf;

// ------------------------------------------------------------------ reading tools/curated/
function parseFile(dir, fname) {
  const base = fname.slice(0, -4), at = base.indexOf('@');
  const f = { name: fname, kind: at < 0 ? 'list' : 'prompt', bankFile: at < 0 ? base : base.slice(0, at), index: at < 0 ? null : base.slice(at + 1),
    list: null, inherit: [], question: null, sec: {}, errors: [] };
  const err = (ln, msg) => f.errors.push(fname + ':' + ln + ': ' + msg);
  let cur = null, head = 0; // head: 0 nothing read yet, 1 the first line is in, 2 past the header
  fs.readFileSync(path.join(dir, fname), 'utf8').split('\n').forEach((raw, i) => {
    const ln = i + 1, line = raw.replace(/\r$/, '').trim();
    if (!line || line[0] === '#') return;
    if (head === 0) {
      head = 1;
      if (f.kind === 'list') { const m = /^list:\s*(\S+)$/.exec(line); if (m) f.list = m[1]; else err(ln, 'the first line must be "list: <list name>"'); }
      else {
        const m = /^prompt:\s*(\d+)\s*\|\s*(.+)$/.exec(line);
        if (!m) err(ln, 'the first line must be "prompt: <index> | <question>"');
        else { f.pindex = +m[1]; f.question = m[2].trim(); if (String(f.pindex) !== f.index) err(ln, 'the file name says prompt ' + f.index + ' but its first line says ' + f.pindex); }
      }
      return;
    }
    if (head === 1 && /^inherit:/.test(line)) {
      head = 2; f.inherit = line.slice(8).trim().split(/\s+/).filter(Boolean);
      if (f.kind !== 'list') err(ln, 'only a list file can have an "inherit:" line'); else if (!f.inherit.length) err(ln, '"inherit:" names no list');
      return;
    }
    head = 2;
    const sm = /^\[(.*)\]$/.exec(line);
    if (sm) {
      const s = sm[1].trim(); cur = '?';
      if (SECTIONS.indexOf(s) < 0) err(ln, 'unknown section [' + s + '] (the sections are ' + SECTIONS.map(x => '[' + x + ']').join(' ') + ')');
      else if (f.sec[s]) err(ln, 'section [' + s + '] is there twice');
      else if (f.kind === 'prompt' && PROMPT_FILE.indexOf(s) < 0) err(ln, '[' + s + '] belongs in the list file, not in a prompt file');
      else { f.sec[s] = []; cur = s; }
      return;
    }
    if (cur === null) { err(ln, 'stray text before the first section: ' + line); return; }
    if (cur === '?') return;
    if (/\s#/.test(line)) { err(ln, 'a comment has to be a whole line (the # goes first): ' + line); return; }
    if (/^-{2,}/.test(line)) {
      const m = /^---\s*(\d+)$/.exec(line);
      if (cur !== 'said' || !m) err(ln, 'stray text: ' + line); else f.sec.said.push({ mark: +m[1], ln });
      return;
    }
    if (line.indexOf(';') >= 0) { err(ln, 'an answer cannot hold a ";": ' + line); return; }
    f.sec[cur].push({ text: line, ln });
  });
  if (head === 0) f.errors.push(fname + ': the file is empty (it needs its first line)');
  return f;
}
// Every file in the folder: { dir, lists: Map(list -> file), prompts: Map(list -> Map(index -> file)), errors }
function readCurated(g, dir) {
  const C = { dir, lists: new Map(), prompts: new Map(), errors: [], files: 0 };
  if (!fs.existsSync(dir)) return C;
  const byFile = new Map(); for (const k of g.lists) byFile.set(fileOf(k), k);
  for (const fname of fs.readdirSync(dir).sort()) {
    if (!fname.endsWith('.txt') || fname === 'daily.txt' || fname === 'SNAPSHOT.txt') continue;
    const f = parseFile(dir, fname); C.files++;
    C.errors.push(...f.errors);
    const key = byFile.get(f.bankFile);
    if (!key) { C.errors.push(fname + ': no list has the bank file ' + f.bankFile + '.js (name the file after the list\'s bank file, such as l-animals.txt or p13.txt)'); continue; }
    f.key = key;
    if (f.kind === 'list') {
      if (f.list != null && f.list !== key) C.errors.push(fname + ':1: the file is named for the list "' + key + '" but its first line says "' + f.list + '"');
      for (const k of f.inherit) if (!g.index[k]) C.errors.push(fname + ': inherit names "' + k + '", which is not a list'); else if (k === key) C.errors.push(fname + ': a list cannot inherit from itself');
      C.lists.set(key, f);
    } else {
      if (f.pindex == null) continue;
      const p = g.P.find(x => x.b === f.pindex);
      if (!p) { C.errors.push(fname + ':1: there is no prompt ' + f.pindex); continue; }
      if (p.L !== key) { C.errors.push(fname + ':1: prompt ' + f.pindex + ' ("' + p.q + '") is on the list "' + p.L + '" (file ' + fileOf(p.L) + '@' + f.pindex + '.txt), not "' + key + '"'); continue; }
      if (p.q !== f.question) { C.errors.push(fname + ':1: prompt ' + f.pindex + ' asks "' + p.q + '", not "' + f.question + '"'); continue; }
      f.p = p;
      if (!C.prompts.has(key)) C.prompts.set(key, new Map());
      C.prompts.get(key).set(f.pindex, f);
    }
  }
  return C;
}
const curatedKeys = C => [...new Set([...C.lists.keys(), ...C.prompts.keys()])];

// ------------------------------------------------------------------ working a list out
const spellMap = ents => { const m = new Map(); for (const e of ents) for (const a of e.al) if (!m.has(a)) m.set(a, e); return m; };
const answers = sec => (sec || []).filter(x => x.text != null);
// the three accepted answers closest to a line that matched nothing
function nearest(g, map, n) {
  const t = n.replace(/ /g, ''), found = [];
  for (const [a, e] of map) { const b = a.indexOf(' ') < 0 ? a : a.replace(/ /g, ''); if (Math.abs(b.length - t.length) > 3) continue; const d = g.dlev(t, b, 3); if (d <= 3) found.push([d, a, e]); }
  found.sort((x, y) => x[0] - y[0] || (y[2].fm | 0) - (x[2].fm | 0) || (x[1] < y[1] ? -1 : 1));
  const out = [], seen = new Set(), put = (a, e) => { if (seen.has(e) || out.length >= 3) return; seen.add(e); out.push(a === e.n ? e.raw : e.raw + ' (as "' + a + '")'); };
  for (const [, a, e] of found) put(a, e);
  if (out.length < 3 && t.length >= 4) for (const [a, e] of map) { if (out.length >= 3) break; if (a.indexOf(n) >= 0) put(a, e); }
  return out;
}
/*
 * compile(g, C, key): everything about one list's curated files.
 *   -> { key, errors, warnings, notes, payload (what goes in DW_EXT.rank; null when there is nothing), stats }
 * It leaves the list's curated part set in g (g.setRank), so the game's own functions then score with it.
 */
function compile(g, C, key) {
  const own = C.lists.get(key) || null, pfiles = C.prompts.get(key) || new Map();
  const R = { key, errors: [], warnings: [], notes: [], payload: null, added: new Set(), said: [], lure: [], gem: [], deep: [], psaid: new Map(), pnamed: new Map(), force: new Map(), addedIn: new Map(), inheritSkipped: 0, own, pfiles };
  const E = (f, ln, msg) => R.errors.push(f.name + (ln ? ':' + ln : '') + ': ' + msg), W = (f, ln, msg) => R.warnings.push(f.name + (ln ? ':' + ln : '') + ': ' + msg);
  const words = key === '@words';
  g.setRank(key, null);
  if (!g.EXT[key]) { R.errors.push((own || [...pfiles.values()][0]).name + ': the list "' + key + '" has no bank file (run a full build)'); return R; }
  const base = g.all(key), map0 = spellMap(base);
  let mapA = map0; // what an [add] line is looked up in: the list after the drops (the game drops first, then adds)
  const hand = new Map(); for (const e of g.listEntries(key)) hand.set(e.n, new Set(e.al)); // what prompts.js itself has
  const pall = g.makePrompt({ q: '\u0001curate', L: key, f: '' });
  // only 'exact' and 'same' matches are asked of it, so its guesses (level B, the slow part) are switched off
  Object.defineProperty(pall, 'kx', { configurable: true, get: () => ({ cn: new Map(), by: {} }), set() {} });
  if (words && own) for (const s of ['said', 'lure', 'gem', 'deep', 'show']) if (own.sec[s] && own.sec[s].length) E(own, own.sec[s][0].ln, 'the word list takes only [add] and [drop] (a word is scored by its own tier and familiarity; gems go in a prompt file)');
  // ---- adds, drops and shown names: this file's, then the inherited lists' (quietly: their own check reports them)
  const addTok = [], addOwner = new Map(), dropTok = [], shown = {};
  const newAt = new Map(); // the place in addTok of each [add] that made a new answer -> that answer's first spelling
  const inherited = own ? own.inherit.map(k => C.lists.get(k)).filter(Boolean) : [];
  if (own) for (const k of own.inherit) if (g.index[k] && !C.lists.get(k)) R.notes.push(own.name + ': inherit: "' + k + '" has no curated file yet');
  function addLine(f, x, quiet) {
    const fields = x.text.split('|').map(s => s.replace(/\s+/g, ' ').trim()), ns = fields.map(g.norm);
    const e_ = msg => { if (!quiet) E(f, x.ln, msg); }, w_ = msg => { if (!quiet) W(f, x.ln, msg); };
    if (ns.some(n => !n)) return e_('[add] has an empty name: ' + x.text);
    for (const n of ns) if (flagged(n)) return e_('[add] fails the school-safe rule: ' + mask(n) + ' (see ALLOW in check-safe.js if it is an innocent name)');
    if (fields.some(s => /:[1-5]$/.test(s))) return e_('[add] cannot end in ":" and a digit (the bank reads that as a weight): ' + x.text);
    if (words && (fields.length > 1 || !/^[a-z]+$/.test(fields[0]))) return e_('a word is added as one plain lower-case word: ' + x.text);
    let X = mapA.get(ns[0]) || null, same = false;
    if (!X && !words) { const c = g.check(pall, fields[0]); if (c && g.check.how === 'same') { X = mapA.get(c.n) || c; same = true; } }
    const mine = addOwner.get(ns[0]);
    if (!X && mine != null) return e_('[add] two lines landing on one answer: ' + fields[0]);
    const extra = [];
    for (let i = X && !same ? 1 : X ? 0 : 1; i < ns.length; i++) {
      let o = mapA.get(ns[i]); const o2 = addOwner.get(ns[i]);
      if (X && o === X) continue;
      // a spelling the game already reads as another answer (a stray plural, a space, colour/color) keeps meaning that
      if (!o && o2 == null && !words) { const c = g.check(pall, fields[i]); if (c && g.check.how === 'same') { const y = mapA.get(c.n) || c; if (!X || y.n !== X.n) o = y; } }
      if (o || o2 != null) { w_('[add] "' + fields[i] + '" already counts as ' + (o ? o.raw : addTok[o2].split('|')[0]) + ' and keeps meaning that'); continue; }
      if (extra.indexOf(fields[i]) < 0) extra.push(fields[i]);
    }
    if (X) {
      if (!extra.length) return w_('[add] ' + fields[0] + ' already counts as ' + X.raw + (same ? ' (the same answer written differently)' : '') + ': nothing to add');
      if (same) w_('[add] ' + fields[0] + ' already counts as ' + X.raw + ' (the same answer written differently): kept as a spelling of it');
      for (const s of extra) addOwner.set(g.norm(s), addTok.length);
      addTok.push([X.n].concat(extra).join('|'));
    } else {
      addOwner.set(ns[0], addTok.length); for (const s of extra) addOwner.set(g.norm(s), addTok.length);
      newAt.set(addTok.length, ns[0]);
      addTok.push([fields[0]].concat(extra).join('|'));
      if (!quiet) { R.added.add(ns[0]); R.addedIn.set(ns[0], f.name); }
    }
  }
  function dropLine(f, x, quiet) {
    const ns = x.text.split('|').map(g.norm), e = map0.get(ns[0]);
    const e_ = msg => { if (!quiet) E(f, x.ln, msg); };
    // a drop of something that is not there (any more) only warns: the data under these files changes with every
    // rebuild of the bank, and a line that has nothing left to do must not stop `apply` or a build
    if (!e) { if (!quiet) W(f, x.ln, '[drop] "' + x.text.split('|')[0].trim() + '" is not an answer of this list, so there is nothing to drop (delete the line unless it is a typing mistake)' + near(map0, ns[0], false)); return; }
    if (ns.length < 2) {
      if (e.core) return e_('[drop] ' + e.raw + ' is a hand-written answer in prompts.js: only answers that came from the data can be dropped');
      if (ns[0] !== e.n && !quiet) W(f, x.ln, '[drop] "' + x.text.trim() + '" is another spelling of ' + e.raw + ': this drops the whole answer; to drop just that spelling write ' + e.raw + '|' + x.text.trim());
      if (dropTok.indexOf(e.n) < 0) dropTok.push(e.n);
      return;
    }
    const sp = [];
    for (const s of ns.slice(1)) {
      const i = e.al.indexOf(s);
      if (i < 0) { if (!quiet) W(f, x.ln, '[drop] "' + s + '" is not a spelling of ' + e.raw + ', so there is nothing to drop (delete it unless it is a typing mistake)'); continue; }
      if (i === 0) return e_('[drop] "' + s + '" is the first spelling of ' + e.raw + ': drop the answer, or give it a better name under [show]');
      if (!quiet && hand.has(e.n) && hand.get(e.n).has(s)) W(f, x.ln, '[drop] "' + s + '" is written in prompts.js: the Brawl before the bank file is in, Mainstream and Puffer Party still take it');
      sp.push(s);
    }
    if (sp.length) dropTok.push([e.n].concat(sp).join('|'));
  }
  const near = (map, n, addHint) => { const c = nearest(g, map, n); return (c.length ? '; nearest: ' + c.join(', ') : '; nothing close') + (addHint ? '; put it under [add] if it is real' : ''); };
  // the drops first, as the game does (fullEntries): a wrong data answer can be dropped and its real names added
  // back in the same file, and a spelling a drop takes off one answer can be added to another
  if (own) for (const x of answers(own.sec.drop)) dropLine(own, x, false);
  for (const f of inherited) for (const x of answers(f.sec.drop)) dropLine(f, x, true);
  if (dropTok.length) { g.setRank(key, { d: dropTok.join(';') }); mapA = spellMap(g.all(key)); pall.ent = null; } // pall's answers were worked out before the drops
  if (own) for (const x of answers(own.sec.add)) addLine(own, x, false);
  for (const f of inherited) for (const x of answers(f.sec.add)) addLine(f, x, true);
  g.setRank(key, { a: addTok.join(';'), d: dropTok.join(';') });
  let map1 = spellMap(g.all(key));
  // ---- the prompt files' [add] lines. An answer the list has (after the list file's own adds and drops) counts
  // for that prompt whatever its filter says. A line that names no answer of the list is a new answer: it joins
  // the LIST, just as if it stood in the list file's [add] (every answer to "a sport on wheels" is an answer to
  // "a sport"), and counts for that prompt. The same new answer in the list file's [add] or in another prompt
  // file is one answer, its spellings merged. forceIn: prompt index -> Map(first spelling -> { x: the line, made:
  // the line made the answer }). With no `into` (an inherited list's prompt file, read quietly) only a new answer
  // is taken.
  const psorted = [...pfiles].sort((a, b) => a[0] - b[0]), forceIn = new Map();
  function promptAdd(f, x, into) {
    const quiet = !into, fields = x.text.split('|').map(s => s.replace(/\s+/g, ' ').trim()), ns = fields.map(g.norm);
    const e_ = msg => { if (!quiet) E(f, x.ln, msg); }, w_ = msg => { if (!quiet) W(f, x.ln, msg); };
    if (ns.some(n => !n)) return e_('[add] has an empty name: ' + x.text);
    for (const n of ns) if (flagged(n)) return e_('[add] fails the school-safe rule: ' + mask(n) + ' (see ALLOW in check-safe.js if it is an innocent name)');
    if (fields.some(s => /:[1-5]$/.test(s))) return e_('[add] cannot end in ":" and a digit (the bank reads that as a weight): ' + x.text);
    let X = map1.get(ns[0]) || null;
    if (!X) { const c = g.check(pall, fields[0]); if (c && g.check.how === 'same') { X = map1.get(c.n) || c; w_('[add] "' + fields[0] + '" is read as ' + X.raw + ' (the same answer written differently): that is the answer let in'); } }
    let at = addOwner.get(X ? X.n : ns[0]); if (at != null && !newAt.has(at)) at = null; // the [add] that made this answer, if one did
    if (!X && at == null && map0.has(ns[0])) return e_('[add] "' + fields[0] + '" is dropped from the list by a [drop] line in ' + fileOf(key) + '.txt: take that line out before letting it in here');
    let name, made = false;
    if (X && at == null) { // an answer the list has
      if (fields.length > 1) return e_('[add] ' + fields[0] + ' is ' + (g.norm(X.raw) === ns[0] ? 'an answer the list has' : X.raw + ', an answer the list has') + ': write it alone here; another spelling of it goes in ' + fileOf(key) + '.txt under [add] as "' + X.raw + '|new spelling"');
      name = X.n;
    } else { // a new answer: made by this line, or by an [add] line read before it
      if (at == null) { at = addTok.length; addTok.push(fields[0]); addOwner.set(ns[0], at); newAt.set(at, ns[0]); made = true; if (!quiet) { R.added.add(ns[0]); R.addedIn.set(ns[0], f.name); } }
      name = newAt.get(at);
      for (let i = 1; i < ns.length; i++) { // the other fields are more spellings of it, unless they mean another answer already
        const o2 = addOwner.get(ns[i]); let o = map1.get(ns[i]) || null;
        if (o2 === at || (o && o.n === name)) continue;
        if (!o && o2 == null) { const c = g.check(pall, fields[i]); if (c && g.check.how === 'same' && c.n !== name) o = map1.get(c.n) || c; }
        if (o || o2 != null) { w_('[add] "' + fields[i] + '" already counts as ' + (o ? o.raw : addTok[o2].split('|')[0]) + ' and keeps meaning that'); continue; }
        addTok[at] += '|' + fields[i]; addOwner.set(ns[i], at);
      }
    }
    if (!into) return;
    if (into.has(name)) return e_('[add] two lines landing on one answer: "' + x.text + '" and "' + into.get(name).x.text + '"');
    into.set(name, { x, made });
  }
  if (!words) {
    const before = addTok.join(';');
    for (const [idx, f] of psorted) { const into = new Map(); forceIn.set(idx, into); for (const x of answers(f.sec.add)) promptAdd(f, x, into); }
    // the new answers the inherited lists' prompt files gave those lists come too (a line that names an answer
    // that list's bank file has adds nothing there, so it adds nothing here)
    for (const k of own ? own.inherit : []) {
      const lines = []; for (const [, pf] of [...(C.prompts.get(k) || new Map())].sort((a, b) => a[0] - b[0])) for (const x of answers(pf.sec.add)) lines.push([pf, x]);
      if (!lines.length || !g.EXT[k]) continue;
      const has = new Set(); for (const e of g.listEntries(k)) for (const a of e.al) has.add(a);
      for (const str of [g.EXT[k].a].concat(Object.keys(g.MORE[k] || {}).map(j => g.MORE[k][j]))) for (const tok of str.split(';')) for (const s of tok.replace(/:[1-5]$/, '').split('|')) has.add(g.norm(s));
      for (const [pf, x] of lines) if (!has.has(g.norm(x.text.split('|')[0]))) promptAdd(pf, x, null);
    }
    if (addTok.join(';') !== before) { g.setRank(key, { a: addTok.join(';'), d: dropTok.join(';') }); map1 = spellMap(g.all(key)); }
  }
  function showLine(f, x, quiet) {
    const fields = x.text.split('|').map(s => s.replace(/\s+/g, ' ').trim()), e = map1.get(g.norm(fields[0]));
    const e_ = msg => { if (!quiet) E(f, x.ln, msg); };
    if (fields.length !== 2 || !g.norm(fields[1])) return e_('[show] is written answer|Shown Name: ' + x.text);
    if (!e) return e_('[show] "' + fields[0] + '" is not an answer of this list' + near(map1, g.norm(fields[0]), true));
    const n = g.norm(fields[1]);
    if (flagged(n)) return e_('[show] fails the school-safe rule: ' + mask(n));
    if (shown[e.n] != null) { if (!quiet) e_('[show] two lines landing on one answer: ' + e.raw); return; }
    const o = map1.get(n); if (o && o !== e && !quiet) W(f, x.ln, '[show] "' + fields[1] + '" is also a spelling of ' + o.raw + ': typed, it still means that');
    shown[e.n] = fields[1];
  }
  if (own) for (const x of answers(own.sec.show)) showLine(own, x, false);
  for (const f of inherited) for (const x of answers(f.sec.show)) showLine(f, x, true);
  const phase1 = { a: addTok.join(';'), d: dropTok.join(';'), n: shown };
  g.setRank(key, phase1); map1 = spellMap(g.all(key));
  // ---- what each prompt file's [add] and [drop] do to its prompt, against what the filter lets through. Then the
  // prompts' a and d are set in the game, so the said, lure, gem and deep lines below are read against each
  // prompt's own answers. R.force: prompt index -> { through, a, d, added, spell, dropped } (see printPrompt).
  if (!words && psorted.some(([idx, f]) => forceIn.get(idx).size || answers(f.sec.drop).length)) {
    const byFirst = new Map(), P0 = {}; for (const e of g.all(key)) byFirst.set(e.n, e);
    const fed = (g.bankRank && g.bankRank[key] && g.bankRank[key].p) || {}, feedHas = (idx, n) => !!(fed[idx] && fed[idx].fa && String(fed[idx].fa).split(';').indexOf(n) >= 0);
    for (const [idx, f] of psorted) {
      const into = forceIn.get(idx), drops = answers(f.sec.drop);
      if (!into.size && !drops.length) continue;
      const mine = g.byN(f.p), fo = { through: mine.size, a: [], d: [], added: [], spell: [], dropped: [] };
      for (const [name, { x, made }] of into) {
        const full = byFirst.get(name), cur = mine.get(name);
        if (!full) { E(f, x.ln, '[add] "' + x.text + '" did not become an answer of the list'); continue; }
        if (cur && !made && cur.al.length === full.al.length) { W(f, x.ln, '[add] ' + full.raw + ' already counts in this prompt, under every spelling: the line does nothing'); continue; }
        fo.a.push(name);
        if (cur && !made) fo.spell.push(full.raw + ' (+ ' + full.al.filter(a => cur.al.indexOf(a) < 0).join(', ') + ')');
        else { fo.added.push(full.raw); if (cur) fo.through--; }
      }
      for (const x of drops) {
        if (x.text.indexOf('|') >= 0) { E(f, x.ln, '[drop] in a prompt file is one answer a line (the answer leaves this prompt only); a wrong spelling is dropped in ' + fileOf(key) + '.txt: ' + x.text); continue; }
        const w = g.norm(x.text), e = w ? map1.get(w) : null;
        if (!e) { W(f, x.ln, '[drop] "' + x.text + '" is not an answer of this list, so there is nothing to drop (delete the line unless it is a typing mistake)' + near(map1, w || x.text, false)); continue; }
        if (into.has(e.n)) { E(f, x.ln, e.raw + ' is under [add] and [drop]: it cannot be both'); continue; }
        if (fo.d.indexOf(e.n) >= 0) { E(f, x.ln, '[drop] two lines landing on one answer: ' + e.raw); continue; }
        // an answer a data feed adds to this prompt (the last build's fa) can be dropped here too: the fa written
        // below, and a full build's, leave out what this prompt's [drop] names
        if (!mine.has(e.n) && !feedHas(idx, e.n)) { W(f, x.ln, '[drop] ' + e.raw + (f.p.f ? ' does not pass this prompt\'s filter' : ' is not an answer of this prompt') + ': the line does nothing'); continue; }
        fo.d.push(e.n); fo.dropped.push(e.raw);
      }
      if (fo.a.length || fo.d.length) { P0[idx] = {}; if (fo.a.length) P0[idx].a = fo.a.join(';'); if (fo.d.length) P0[idx].d = fo.d.join(';'); }
      R.force.set(idx, fo);
    }
    if (Object.keys(P0).length) { g.setRank(key, Object.assign({}, phase1, { p: P0 })); map1 = spellMap(g.all(key)); }
  }

  // ---- said, lure, gem lines of one file -> entries. `map` is what a line is looked up in; `re` the prompt's filter.
  // In a prompt file: `inn` the first spellings its [add] lets in (the filter is not asked about those), `outs`
  // the ones its [drop] takes out.
  function section(f, name, map, re, inn, outs) {
    const out = [], seen = new Map(); let count = 0; const marks = {};
    for (const x of f.sec[name] || []) {
      if (x.mark != null) {
        if (MARKS.indexOf(x.mark) < 0) E(f, x.ln, 'the markers are "--- 3", "--- 10" and "--- 30", not "--- ' + x.mark + '"');
        else if (marks[x.mark]) E(f, x.ln, '"--- ' + x.mark + '" is there twice');
        else { marks[x.mark] = true; if (count !== x.mark) E(f, x.ln, 'misplaced marker: "--- ' + x.mark + '" comes after answer ' + count + ', not after the ' + x.mark + (x.mark === 3 ? 'rd' : 'th')); }
        continue;
      }
      count++;
      if (x.text.indexOf('|') >= 0) { E(f, x.ln, 'one answer on a line, in one spelling (other spellings go under [add]): ' + x.text); continue; }
      const w = g.norm(x.text), e = w ? map.get(w) : null;
      if (!e) {
        const o = map !== map1 && w ? map1.get(w) : null;
        if (o && outs && outs.has(o.n)) E(f, x.ln, '"' + x.text + '" is under [drop] in this file, so it is not an answer of this prompt');
        else if (o && re) E(f, x.ln, '"' + x.text + '" fails this prompt\'s filter ' + re + ' (write the spelling that passes it; an answer the filter misses goes under [add] in this file first)');
        else E(f, x.ln, '"' + x.text + '" matches no answer' + near(map, w || x.text, true));
        continue;
      }
      if (re && !re.test(w) && !(inn && inn.has(e.n))) { E(f, x.ln, '"' + x.text + '" fails this prompt\'s filter ' + re + ' (it is ' + e.raw + '; write the spelling that passes it)'); continue; }
      if (seen.has(e.n)) { E(f, x.ln, 'two lines landing on one answer: "' + x.text + '" and "' + seen.get(e.n) + '" are both ' + e.raw); continue; }
      seen.set(e.n, x.text); out.push({ e, w, ln: x.ln, text: x.text });
    }
    if (name === 'said') {
      for (const m of MARKS) if (count >= m && !marks[m]) E(f, 0, '[said] has ' + count + ' answers and no "--- ' + m + '" line after the ' + m + (m === 3 ? 'rd' : 'th'));
      const ws = answers(f.sec.said).map(x => g.norm(x.text)); let run = 1;
      for (let i = 1; i <= ws.length; i++) {
        if (i < ws.length && ws[i] >= ws[i - 1]) { run++; continue; }
        if (run >= 8) E(f, answers(f.sec.said)[i - run].ln, run + ' said lines in a row are in alphabetical order ("' + ws[i - run] + '" to "' + ws[i - 1] + '"): [said] is most said first');
        run = 1;
      }
    }
    return out;
  }
  function three(f, map, re, inn, outs) {
    const s = section(f, 'said', map, re, inn, outs), l = section(f, 'lure', map, re, inn, outs), gm = section(f, 'gem', map, re, inn, outs), dp = section(f, 'deep', map, re, inn, outs);
    const where = new Map();
    for (const [nm, arr] of [['said', s], ['lure', l], ['gem', gm], ['deep', dp]]) for (const x of arr) {
      if (where.has(x.e.n)) E(f, x.ln, x.e.raw + ' is under [' + where.get(x.e.n) + '] and [' + nm + ']: an answer goes in one of said, lure, gem, deep'); else where.set(x.e.n, nm);
    }
    // in a prompt file a [deep] line also keeps an answer the list file's [said] names off this prompt's said list
    const listSaid = f.p && R.said ? new Set(R.said.map(e => e.n)) : null;
    for (const x of dp) if (!(x.e.core && x.e.w >= 3) && !(listSaid && listSaid.has(x.e.n))) W(f, x.ln, '[deep] ' + x.e.raw + ' is not a hand-written answer of weight 3 to 5: it is deep already when no said line names it, so the line does nothing');
    if (l.length > MAX_LURES) E(f, f.sec.lure[0].ln, '[lure] has ' + l.length + ' answers: at most ' + MAX_LURES);
    if (gm.length && (gm.length < MIN_GEMS || gm.length > MAX_GEMS)) E(f, f.sec.gem[0].ln, '[gem] has ' + gm.length + ' answer' + (gm.length > 1 ? 's' : '') + ': ' + MIN_GEMS + ' to ' + MAX_GEMS);
    return { s, l, g: gm, x: dp };
  }
  const o = own && !words ? three(own, map1, null) : { s: [], l: [], g: [], x: [] };
  // inherited lines, read again through this list's spellings. Order of who wins: this file's said, lures and gems;
  // then inherited lures; then inherited said lines; then inherited gems; then inherited deep lines.
  const ownSet = new Set([...o.s, ...o.l, ...o.g, ...o.x].map(x => x.e.n));
  const lure = o.l.map(x => x.e), said = o.s.map(x => x.e), gem = o.g.map(x => x.e), deep = o.x.map(x => x.e);
  const lureSet = new Set(lure.map(e => e.n)), saidSet = new Set(said.map(e => e.n));
  const inh = (f, name) => answers(f.sec[name]).map(x => map1.get(g.norm(x.text)) || null);
  for (const f of inherited) for (const e of inh(f, 'lure')) { if (!e) { R.inheritSkipped++; continue; } if (!ownSet.has(e.n) && !lureSet.has(e.n)) { lureSet.add(e.n); lure.push(e); } }
  const cols = inherited.map(f => inh(f, 'said'));
  for (let k = 0, more = true; more; k++) {
    more = false;
    for (const col of cols) { if (k >= col.length) continue; more = true; const e = col[k]; if (!e) { R.inheritSkipped++; continue; } if (!ownSet.has(e.n) && !lureSet.has(e.n) && !saidSet.has(e.n)) { saidSet.add(e.n); said.push(e); } }
  }
  const gemSet = new Set(gem.map(e => e.n));
  for (const f of inherited) for (const e of inh(f, 'gem')) { if (!e) { R.inheritSkipped++; continue; } if (!ownSet.has(e.n) && !lureSet.has(e.n) && !saidSet.has(e.n) && !gemSet.has(e.n)) { gemSet.add(e.n); gem.push(e); } }
  const deepSet = new Set(deep.map(e => e.n));
  for (const f of inherited) for (const e of inh(f, 'deep')) { if (!e) { R.inheritSkipped++; continue; } if (!ownSet.has(e.n) && !lureSet.has(e.n) && !saidSet.has(e.n) && !gemSet.has(e.n) && !deepSet.has(e.n)) { deepSet.add(e.n); deep.push(e); } }
  if (own && own.inherit.length && R.inheritSkipped) R.notes.push(own.name + ': inherit: ' + R.inheritSkipped + ' inherited line' + (R.inheritSkipped > 1 ? 's are' : ' is') + ' not an answer of this list and left out');
  R.said = said; R.lure = lure; R.gem = gem; R.deep = deep;
  // ---- the prompt files
  const P = {}, pres = new Map();
  for (const [idx, f] of psorted) {
    const p = f.p, re = p.f ? g.safeRe(p.f) : null;
    if (words) for (const s of ['said', 'lure', 'deep', 'add', 'drop']) if (f.sec[s] && f.sec[s].length) E(f, f.sec[s][0].ln, 'a word prompt takes only [gem] (a word is scored by its own tier and familiarity)');
    const fo = R.force.get(idx), inn = new Set(fo ? fo.a : []), outs = new Set(fo ? fo.d : []);
    const t = three(f, g.mapOf(p), re, inn, outs), first = e => !re || re.test(e.n) || inn.has(e.n); // an answer [add] lets in passes by its first spelling
    const sec = {};
    if (t.s.length && !words) sec.s = t.s.map(x => first(x.e) || x.w === x.e.n ? x.e.n : x.e.n + '|' + x.w).join(';');
    if (t.l.length && !words) sec.l = t.l.map(x => x.e.n).join(';');
    if (t.g.length) sec.g = t.g.map(x => x.e.n).join(';');
    if (t.x.length && !words) sec.x = t.x.map(x => x.e.n).join(';');
    if (fo && fo.a.length) sec.a = fo.a.join(';');
    if (fo && fo.d.length) sec.d = fo.d.join(';');
    if (Object.keys(sec).length) P[idx] = sec;
    pres.set(idx, t); R.psaid.set(idx, new Set(t.s.map(x => x.e.n)));
    R.pnamed.set(idx, new Set([...t.s, ...t.l, ...t.g, ...t.x].map(x => x.e.n)));
  }
  // ---- what the last build gave this list besides the curated files: each prompt's fa (a data feed's answers) and
  // the guard names q. They are kept as they are (minus what a prompt file now drops), so check and probe show what
  // players get; a full build works them out again (apply with opts.feeds, and guard.js)
  const was = (g.bankRank && g.bankRank[key]) || {};
  for (const idx in was.p || {}) {
    if (!was.p[idx] || !was.p[idx].fa || !g.P.some(x => x.L === key && x.b === +idx)) continue;
    // also minus what is no longer an answer of the list (a [drop] in the list file took it out)
    if (!R.alive) R.alive = new Set(g.all(key).map(e => e.n));
    const drop = new Set(String((P[idx] && P[idx].d) || '').split(';')), fa = String(was.p[idx].fa).split(';').filter(n => n && !drop.has(n) && R.alive.has(n));
    if (fa.length) (P[idx] || (P[idx] = {})).fa = fa.join(';');
  }
  // ---- the payload
  const pay = { a: phase1.a, d: phase1.d, n: shown, s: said.map(e => e.n).join(';'), l: lure.map(e => e.n).join(';'), g: gem.map(e => e.n).join(';'), x: deep.map(e => e.n).join(';'), p: P };
  if (was.q) pay.q = was.q;
  // an answer a line names that is only in the tail files rides in `a`, so it is there with the head
  if (g.index[key] && g.index[key][2] > 1) {
    const inHead = new Set(g.listEntries(key).map(e => e.n)); for (const e of g.parseList(words ? '' : g.EXT[key].a)) inHead.add(e.n);
    if (words) for (const w of g.EXT[key].a.split(';')) inHead.add(w);
    const tail = new Map(); for (const k in g.MORE[key] || {}) for (const tok of g.MORE[key][k].split(';')) { const n = g.norm(tok.split('|')[0]); if (n && !tail.has(n)) tail.set(n, tok); }
    const named = new Set([...said, ...lure, ...gem, ...deep].map(e => e.n)); for (const t of pres.values()) for (const x of [...t.s, ...t.l, ...t.g, ...t.x]) named.add(x.e.n);
    for (const fo of R.force.values()) for (const n of fo.a) named.add(n); // an answer only a prompt's [add] names is named too
    const ride = []; for (const n of named) if (!inHead.has(n) && tail.has(n) && !addOwner.has(n)) ride.push(tail.get(n));
    if (ride.length) { pay.a = (pay.a ? pay.a + ';' : '') + ride.join(';'); R.notes.push((own || [...pfiles.values()][0]).name + ': ' + ride.length + ' named answer' + (ride.length > 1 ? 's are' : ' is') + ' only in the tail files and ride in the rank line until the next full build'); }
  }
  R.payload = pay; R.line = rankLine(key, pay);
  g.setRank(key, R.line ? pay : null);
  // ---- what only the game can tell: gems that are not deep, lures that do nothing
  const prompts = g.promptsOf(key);
  if (R.line) {
    for (const [idx, t] of pres) for (const x of t.g) {
      const fp = pfiles.get(idx), r = g.rankInfo(fp.p, g.byN(fp.p).get(x.e.n) || x.e, '');
      if (r.R !== 90) E(fp, x.ln, 'gem ' + x.e.raw + ' is not an Abyss answer in this prompt (it scores ' + r.R + (r.pos ? ', said #' + r.pos : r.lure ? ', a lure' : '') + ')');
    }
    for (const x of o.g) {
      const where = prompts.filter(p => g.byN(p).has(x.e.n));
      if (where.length && !where.some(p => g.rankInfo(p, g.byN(p).get(x.e.n), '').R === 90)) E(own, x.ln, 'gem ' + x.e.raw + ' is not an Abyss answer in any prompt of this list');
    }
    const lureCheck = (f, x, ps) => { const where = ps.filter(p => g.byN(p).has(x.e.n)); if (where.length && where.every(p => g.rankInfo(p, g.byN(p).get(x.e.n), '').pos > 0)) W(f, x.ln, 'lure ' + x.e.raw + ' is also said in every prompt it applies to, so it scores by its place there'); };
    for (const x of o.l) lureCheck(own, x, prompts);
    for (const [idx, t] of pres) for (const x of t.l) lureCheck(pfiles.get(idx), x, [pfiles.get(idx).p]);
    // the plural of an answer a line names must not be a different answer: typed "apples" would score as that one
    // (usually a stray data answer at 90) instead of as the apple
    const mapZ = spellMap(g.all(key)), toldPl = new Set();
    const plurals = a => [a + 's', a + 'es'].concat(/[^aeiou]y$/.test(a) ? [a.slice(0, -1) + 'ies'] : [], /fe?$/.test(a) ? [a.replace(/fe?$/, 'ves')] : []);
    const plural = (f, x) => { for (const a of x.e.al) for (const v of plurals(a)) { const y = mapZ.get(v); if (!y || y.n === x.e.n || toldPl.has(f.name + '|' + v)) continue; toldPl.add(f.name + '|' + v);
      W(f, x.ln, 'typing "' + v + '" gives ' + y.raw + ', a different answer from ' + x.e.raw + (y.core ? ' (both are hand-written in prompts.js)' : ': under [drop] in the list file write ' + (y.al.length > 1 && y.n !== v ? y.n + '|' + v : y.n) + (y.al.length > 1 && y.n === v ? ' (that drops the whole answer and its ' + (y.al.length - 1) + ' other spelling' + (y.al.length > 2 ? 's' : '') + ')' : ''))); } };
    if (own) for (const x of [...o.s, ...o.l, ...o.g]) plural(own, x);
    for (const [idx, t] of pres) for (const x of [...t.s, ...t.l, ...t.g]) plural(pfiles.get(idx), x);
    for (const x of [...o.g.map(x => [own, x])].concat(...[...pres].map(([idx, t]) => t.g.map(x => [pfiles.get(idx), x])))) if (R.added.has(x[1].e.n)) W(x[0], x[1].ln, 'gem ' + x[1].e.raw + ' comes from [add] in ' + (R.addedIn.get(x[1].e.n) || 'a curated file') + ': make sure it is a real, well-attested thing before it becomes a Seafloor find');
  }
  return R;
}
// The line for the bank file, or '' when a list has nothing curated.
function rankLine(key, o) {
  const q = JSON.stringify, parts = [];
  for (const f of ['s', 'l', 'g', 'x', 'a', 'd']) if (o[f]) parts.push(f + ':' + q(o[f]));
  if (o.n && Object.keys(o.n).length) parts.push('n:' + q(o.n));
  const ks = Object.keys(o.p || {}).sort((a, b) => a - b);
  // (fa: what a data feed adds to one prompt, after its curated a; build.js writes it through apply's opts.feeds)
  if (ks.length) parts.push('p:{' + ks.map(k => q(String(k)) + ':{' + ['s', 'l', 'g', 'x', 'a', 'd', 'fa'].filter(f => o.p[k][f]).map(f => f + ':' + q(o.p[k][f])).join(',') + '}').join(',') + '}');
  if (o.q) parts.push('q:' + q(o.q)); // the names guess() leaves alone (guard.js); apply adds them, a list with nothing curated too
  return parts.length ? 'DW_EXT.rank&&DW_EXT.rank(' + q(key) + ',{v:1,' + parts.join(',') + '});' : '';
}
// Every curated list (or the ones named): Map(list -> compile result). Leaves each list's curated part set in g.
function compileAll(g, C, only) {
  const out = new Map();
  for (const key of only || curatedKeys(C)) out.set(key, compile(g, C, key));
  return out;
}

// ------------------------------------------------------------------ what a prompt looks like under the current files
function bands(g, p, R) {
  const said = g.said(p), b = { p, total: 0, b1: [], b2: [], b3: [], later: [], n70: 0, via: [], lures: [], gems: g.gemPool(p).map(e => e.raw), adds90: [], curated: false };
  const onList = new Set(R ? R.said.map(e => e.n) : []);
  b.lines = saidLines(g, p, R); b.lead = b.lines.lead; b.topup = said.length - b.lines.n;
  b.force = (R && R.force.get(p.b)) || null; // what the prompt file's [add] and [drop] did, when it has any
  for (const e of said) { const q = g.rankInfo(p, e, '').pos; (q <= 3 ? b.b1 : q <= 10 ? b.b2 : q <= 30 ? b.b3 : b.later).push(e.raw); }
  for (const e of g.entriesOf(p)) {
    b.total++;
    const r = g.rankInfo(p, e, '');
    if (r.R === 70) { b.n70++; if (!r.pos && r.via) b.via.push(r.via + ' <- ' + e.n); }
    if (r.lure) b.lures.push(e.raw + ' (from ' + (onList.has(e.n) ? 70 : 90) + ')');
    if (R && r.R === 90 && R.added.has(e.n)) b.adds90.push(e.raw);
  }
  return b;
}
// Of a prompt's said list, how many places come from curated said lines (the prompt file's, then the list's) and how
// many of those lead it without a gap (`lead`); the rest are the hand-written answers of weight 3-5 nobody ranked.
function saidLines(g, p, R) {
  const named = new Set(R ? R.said.map(e => e.n) : []); if (R && R.psaid.get(p.b)) for (const n of R.psaid.get(p.b)) named.add(n);
  const said = g.said(p); let n = 0, lead = 0;
  said.forEach((e, i) => { if (named.has(e.n)) { n++; if (lead === i) lead++; } });
  return { n, lead };
}
const sample = (a, n) => a.length <= n ? a.join(', ') : a.slice(0, n).join(', ') + ', … (' + fmt(a.length) + ')';
function printPrompt(g, p, R, out) {
  const b = bands(g, p, R);
  out('  #' + p.b + ' ' + p.q + '  [' + (p.f ? 'filter ' + p.f : 'no filter') + '; ' + fmt(b.total) + ' answers; ' + fmt(b.b1.length + b.b2.length + b.b3.length + b.later.length) + ' said: ' + fmt(b.lines.n) + ' curated line' + (b.lines.n === 1 ? '' : 's') + ' + ' + fmt(b.topup) + ' hand-written top-up]');
  if (b.force) { // the prompt file has [add] or [drop] lines
    const fo = b.force;
    out('    ' + fmt(b.total) + ' answers: ' + fmt(fo.through) + (p.f ? ' through the filter, ' : ' on the list, ') + fo.added.length + ' added, ' + fo.dropped.length + ' dropped');
    if (fo.added.length) out('    added: ' + fo.added.join(', '));
    if (fo.spell.length) out('    let in under every spelling: ' + fo.spell.join(', '));
    if (fo.dropped.length) out('    dropped: ' + fo.dropped.join(', '));
  }
  out('    1-3:   ' + (b.b1.join(', ') || '-'));
  out('    4-10:  ' + (b.b2.join(', ') || '-'));
  out('    11-30: ' + (b.b3.join(', ') || '-'));
  out('    31+:   ' + (b.later.length ? sample(b.later, 12) : '-') + '   (' + fmt(b.n70) + ' answers score 70)');
  if (b.via.length) out('    only through another spelling (70): ' + sample(b.via, 10));
  out('    lures: ' + (b.lures.join(', ') || '-'));
  out('    gem pool: ' + (b.gems.join(', ') || '-'));
  if (b.adds90.length) out('    adds that will score 90: ' + sample(b.adds90, 20));
  return b;
}

// ------------------------------------------------------------------ the Daily (SPEC 5)
// Why a prompt cannot be a `yes` in daily.txt ([] when it can). RES: Map(list -> compile result), already set in g.
function dailyProblems(g, p, RES) {
  const why = [];
  if (p.L === '@words') { why.push('it is a letter puzzle on the word list'); return why; }
  const R = RES.get(p.L), pay = R && R.payload;
  if (!pay || !(pay.s || (pay.p[p.b] && pay.p[p.b].s))) { why.push('its list "' + p.L + '" is not curated (no [said] lines)'); return why; }
  const ents = g.entriesOf(p), said = g.said(p), need = Math.min(30, ents.length), lead = saidLines(g, p, R).lead;
  if (lead < need) why.push('only its first ' + lead + ' said places are curated lines (it needs the first ' + need + '; the hand-written top-up does not count)');
  // a closed set: every answer is on the said list, or every answer is named by a curated line (said, lure, gem or
  // deep; the list file's or the prompt file's), so a set whose few rarely said members are under [deep] and [gem] counts
  const named = new Set([...R.said, ...R.lure, ...R.gem, ...R.deep].map(e => e.n)); for (const n of R.pnamed.get(p.b) || []) named.add(n);
  const loose = ents.filter(e => !named.has(e.n)).length;
  const closed = ents.length >= 31 && (said.length === ents.length || !loose), pool = g.gemPool(p).length;
  if (!closed && !(ents.length >= 60 && pool >= 2)) why.push('it is neither a closed set of 31+ answers that are all named by a curated line (said, lure, gem or deep), nor 60+ answers with a gem pool of 2+ (it has ' + fmt(ents.length) + ' answers, ' + said.length + ' said, ' + fmt(loose) + ' that no curated line names, a gem pool of ' + pool + ')');
  return why;
}
function readDaily(g, dir) {
  const f = path.join(dir, 'daily.txt'), D = { rows: [], errors: [], file: f, exists: fs.existsSync(f) };
  if (!D.exists) return D;
  const seen = new Set();
  fs.readFileSync(f, 'utf8').split('\n').forEach((raw, i) => {
    const line = raw.replace(/\r$/, '').trim(), ln = i + 1; if (!line || line[0] === '#') return;
    const c = line.split('|').map(s => s.trim());
    if (c.length < 4 || !/^\d+$/.test(c[0]) || !/^(yes|no)$/.test(c[1])) { D.errors.push('daily.txt:' + ln + ': a line is index | yes or no | question | reason'); return; }
    const idx = +c[0], p = g.P.find(x => x.b === idx);
    if (!p) { D.errors.push('daily.txt:' + ln + ': there is no prompt ' + idx); return; }
    if (seen.has(idx)) { D.errors.push('daily.txt:' + ln + ': prompt ' + idx + ' is there twice'); return; }
    seen.add(idx);
    const reason = c.slice(3).join(' | '), q = c[2];
    if (q !== p.q) { D.errors.push('daily.txt:' + ln + ': prompt ' + idx + ' asks "' + p.q + '", not "' + q + '"'); return; }
    if (!reason) { D.errors.push('daily.txt:' + ln + ': give a reason'); return; }
    D.rows.push({ p, yes: c[1] === 'yes', reason, ln });
  });
  return D;
}
// -> { errors, yes: [prompts], pools: {cat: n} }
function dailyCheck(g, C, RES) {
  const D = readDaily(g, C.dir), out = { errors: D.errors.slice(), yes: [], pools: {}, exists: D.exists, rows: D.rows };
  for (const r of D.rows) if (r.yes) {
    const why = dailyProblems(g, r.p, RES);
    if (why.length) out.errors.push('daily.txt:' + r.ln + ': prompt ' + r.p.b + ' ("' + r.p.q + '") cannot be yes: ' + why.join('; '));
    else out.yes.push(r.p);
  }
  for (const c in g.CATS) out.pools[c] = out.yes.filter(p => p.cat === c).length;
  return out;
}

// ------------------------------------------------------------------ SNAPSHOT.txt
function snapshot(g, RES) {
  const lines = ['# Deepword: what the curated files give each prompt. Written by `node tools/curate.js apply`; do not edit.',
    '# Review a change to tools/curated/ as a diff of this file. Per prompt: places 1-3, 4-10, 11-30 of its said list,',
    '# how many answers score 70, the gem pool (one is the day\'s Seafloor find) and the lures that are capped at 30.', ''];
  const ps = g.P.filter(p => RES.has(p.L) && RES.get(p.L).line).sort((a, b) => a.b - b.b);
  for (const p of ps) {
    const b = bands(g, p, RES.get(p.L));
    lines.push('== ' + p.b + ' | ' + p.L + ' | ' + p.q, '1-3: ' + b.b1.join(', '), '4-10: ' + b.b2.join(', '), '11-30: ' + b.b3.join(', '), 'at 70: ' + b.n70,
      'gems: ' + b.gems.join(', '), 'lures: ' + b.lures.map(s => s.replace(/ \(from \d+\)$/, '')).join(', '));
    if (b.force && (b.force.added.length || b.force.spell.length)) lines.push('added: ' + b.force.added.concat(b.force.spell).join(', '));
    if (b.force && b.force.dropped.length) lines.push('dropped: ' + b.force.dropped.join(', '));
    lines.push('');
  }
  return { text: lines.join('\n'), prompts: ps.length };
}

// ------------------------------------------------------------------ apply: the curated part into the bank files
const isRank = l => /^DW_EXT\.rank(&&DW_EXT\.rank)?\(/.test(l);
/*
 * apply({ bank, curated, snapshot, log }) -> { ok, changed: [files], counts: n changed, errors }
 * Rewrites only the DW_EXT.rank line of each list's head file (adds, replaces or removes it), the counts in
 * bank/index.js and SNAPSHOT.txt. A file with nothing to change is not written at all, so with no curated files a
 * bank that has no rank lines stays byte for byte as it is. Refuses (ok false, nothing written) when the curated
 * files do not pass `check`. build.js calls this at the end of a full build.
 */
function apply(opts) {
  opts = opts || {};
  const bank = opts.bank || path.join(HERE, '..', 'bank'), dir = opts.curated || path.join(HERE, 'curated'), log = opts.log || (s => console.log(s));
  const g = game.load({ bank, rank: false, articles: false, html: opts.html }), C = readCurated(g, dir), RES = compileAll(g, C);
  const errors = C.errors.slice(); for (const R of RES.values()) errors.push(...R.errors);
  if (errors.length) { for (const e of errors) log('REFUSED ' + e); log('apply: the curated files do not pass `node curate.js check`; nothing was written.'); return { ok: false, errors, changed: [] }; }
  const changed = []; let recount = 0;
  const index = JSON.parse(JSON.stringify(g.index));
  // what a data feed adds to one prompt (opts.feeds, from build.js: { list: { prompt index: [[spelling, ...], ...] } },
  // one array of spellings an answer): the prompt's fa, after its curated a. An answer counts there if the list has
  // it (by the first of its spellings the list knows), the filter does not already let it through, and the prompt's
  // own [drop] does not take it out. FEED: list -> the payload to write (the curated one with fa, or fa alone).
  const FEED = new Map(), feedLog = [], ferr = m => { errors.push(m); log('REFUSED ' + m); };
  for (const key of Object.keys(opts.feeds || {})) {
    if (!g.index[key]) { ferr('feeds: "' + key + '" is not a list in the bank'); continue; }
    const R = RES.get(key), pay = R && R.line ? JSON.parse(JSON.stringify(R.payload)) : { p: {} }, map = spellMap(g.all(key));
    pay.p = pay.p || {};
    let any = false;
    for (const idx of Object.keys(opts.feeds[key])) {
      const p = g.P.find(x => x.L === key && x.b === +idx);
      if (!p) { ferr('feeds: prompt ' + idx + ' is not on the list "' + key + '"'); continue; }
      const passes = g.byN(p), sec = pay.p[idx] || {}, drop = new Set(String(sec.d || '').split(';').filter(Boolean)), out = [], seen = new Set();
      delete sec.fa; // the last build's, which compile() kept: this feed replaces it
      let missing = 0;
      for (const al of opts.feeds[key][idx]) {
        let e = null; for (const sp of al) { e = map.get(g.norm(sp)); if (e) break; }
        if (!e) { missing++; continue; }
        if (passes.has(e.n) || drop.has(e.n) || seen.has(e.n)) continue;
        seen.add(e.n); out.push(e.n);
      }
      if (out.length) { sec.fa = out.join(';'); pay.p[idx] = sec; any = true; } else if (pay.p[idx] && !Object.keys(pay.p[idx]).length) delete pay.p[idx];
      feedLog.push(key + ' #' + idx + ': ' + out.length + ' added by its feed' + (missing ? ', ' + missing + ' not in the list' : ''));
    }
    if (any) { FEED.set(key, pay); g.setRank(key, pay); }
  }
  // apply run by itself (no feeds): a list with nothing curated keeps the fa its bank file has, set before the guard
  // below is worked out, as a full build sets it
  if (!opts.feeds) for (const key of g.lists) {
    if (RES.has(key)) continue;
    const was = g.bankRank[key] && g.bankRank[key].p, p = {};
    for (const idx in was || {}) if (was[idx] && was[idx].fa) p[idx] = { fa: was[idx].fa };
    if (Object.keys(p).length) { FEED.set(key, { p }); g.setRank(key, { p }); }
  }
  // the names guess() must leave alone in each list (guard.js): worked out now, when every curated part is set,
  // since the said lines and lures decide what a prompt knows. A list with nothing curated gets a line with q alone.
  const GUARD = opts.guard === false ? new Map() : require('./guard.js').compute(g), qOf = require('./guard.js').qOf;
  for (const key of g.lists) {
    const f = path.join(bank, index[key][0] + '.js'), text = fs.readFileSync(f, 'utf8'), R = RES.get(key), qq = qOf(GUARD.get(key));
    const pay = FEED.get(key) || (R && R.line ? R.payload : null);
    const line = pay ? rankLine(key, Object.assign({}, pay, { q: qq })) : qq ? rankLine(key, { q: qq }) : '';
    if (line || text.split('\n').some(isRank)) {
      const body = text.split('\n').filter(l => l !== '' && !isRank(l)), at = body.findIndex(l => l.startsWith('DW_EXT.add('));
      if (at < 0) { errors.push(f + ': no DW_EXT.add line'); continue; }
      if (line) body.splice(at + 1, 0, line);
      const next = body.join('\n') + '\n';
      if (next !== text) { fs.writeFileSync(f, next); changed.push(index[key][0] + '.js'); }
    }
    if (!R && !FEED.has(key)) g.setRank(key, null);
    const n = g.all(key).length; if (n !== index[key][1]) { index[key][1] = n; recount++; }
  }
  const ixf = path.join(bank, 'index.js'), ixt = fs.readFileSync(ixf, 'utf8'), at = ixt.indexOf('window.DW_EXT=');
  const next = (at > 0 ? ixt.slice(0, at) : '') + 'window.DW_EXT=window.DW_EXT||{};DW_EXT.index=' + JSON.stringify(index) + ';\n';
  if (next !== ixt) { fs.writeFileSync(ixf, next); changed.push('index.js'); }
  // SNAPSHOT.txt: only when something is curated (an old one goes when nothing is)
  const snapFile = opts.snapshot || path.join(dir, 'SNAPSHOT.txt'), snap = snapshot(g, RES);
  let snapChanged = false;
  if (snap.prompts) { if (!fs.existsSync(snapFile) || fs.readFileSync(snapFile, 'utf8') !== snap.text) { fs.mkdirSync(path.dirname(snapFile), { recursive: true }); fs.writeFileSync(snapFile, snap.text); snapChanged = true; } }
  else if (fs.existsSync(snapFile)) { fs.unlinkSync(snapFile); snapChanged = true; }
  const lists = [...RES.values()].filter(R => R.line).length, warnings = [].concat(...[...RES.values()].map(R => R.warnings));
  log('apply: ' + C.files + ' curated file' + (C.files === 1 ? '' : 's') + ', ' + lists + ' list' + (lists === 1 ? '' : 's') + ' with a curated part, ' + snap.prompts + ' prompt' + (snap.prompts === 1 ? '' : 's') + ' in SNAPSHOT.txt; ' +
    (changed.length ? changed.length + ' bank file' + (changed.length === 1 ? '' : 's') + ' written (' + sample(changed, 8) + ')' : 'no bank file changed') + ', ' + recount + ' count' + (recount === 1 ? '' : 's') + ' changed in index.js' +
    (snapChanged ? ', SNAPSHOT.txt ' + (snap.prompts ? 'written' : 'removed') : '') + (warnings.length ? '; ' + warnings.length + ' warning' + (warnings.length === 1 ? '' : 's') + ' (see check)' : '') + '.');
  for (const l of feedLog) log('apply: ' + l);
  return { ok: !errors.length, errors, changed, recount, lists, RES, g, C, feeds: feedLog };
}
// What a full build needs before it splits a list into head and tail: the names the curated files give that list
// (its own files' said, lure, gem and deep lines, its prompt files', and the inherited lists'), as written.
function namedBy(key, dir) {
  dir = dir || path.join(HERE, 'curated');
  const out = [], f0 = fileOf(key);
  if (!fs.existsSync(dir)) return out;
  const take = fname => {
    const f = parseFile(dir, fname); for (const s of PROMPT_SECTIONS) for (const x of answers(f.sec[s])) out.push(x.text);
    if (f.kind === 'prompt') for (const x of answers(f.sec.add)) out.push(x.text.split('|')[0].trim()); // an answer a prompt's [add] lets in is named too
    return f;
  };
  const files = fs.readdirSync(dir).filter(n => n.endsWith('.txt'));
  for (const fname of files) if (fname === f0 + '.txt' || fname.startsWith(f0 + '@')) {
    const f = take(fname);
    if (f.kind === 'list') for (const k of f.inherit) if (files.indexOf(fileOf(k) + '.txt') >= 0) take(fileOf(k) + '.txt');
  }
  return out;
}

// ------------------------------------------------------------------ the commands
function resolveList(g, name) {
  if (g.index[name]) return name;
  for (const k of g.lists) if (fileOf(k) === name) return k;
  return null;
}
function cmdInit(g, dir, args) {
  const withPrompts = args.includes('--prompts'), name = args.find(a => !a.startsWith('--'));
  const key = name && resolveList(g, name);
  if (!key) { console.error('init: ' + (name ? '"' + name + '" is not a list' : 'name a list') + ' (a list name in prompts.js such as animals, ~13, @words, or its bank file name)'); return 1; }
  fs.mkdirSync(dir, { recursive: true });
  const prompts = g.promptsOf(key), words = key === '@words', made = [], kept = [];
  const write = (fname, text) => { const f = path.join(dir, fname); if (fs.existsSync(f)) { kept.push(fname); return; } fs.writeFileSync(f, text); made.push(fname); };
  // which lists prompts.js makes this one out of (L.x=M('a','b',...)), for the inherit line
  const src = fs.readFileSync(path.join(game.DW, 'prompts.js'), 'utf8'), m = new RegExp('L\\.' + key.replace(/[^\w]/g, '\\$&') + "=M\\(([^)]*)\\)").exec(src);
  const parts = m ? m[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(k => g.index[k]) : [];
  const L = [];
  L.push('list: ' + key);
  if (parts.length) L.push('inherit: ' + parts.join(' '));
  L.push('# Curated answers for the list "' + key + '" (bank file ' + fileOf(key) + '.js), in our own words. How this file works is at the', '# top of tools/curate.js. Prompts that use the list:');
  for (const p of prompts) L.push('#   ' + p.b + ' | ' + p.q + (p.f ? '   (filter ' + p.f + ')' : ''));
  if (parts.length) L.push('# prompts.js makes this list out of the lists on the "inherit:" line (those with a bank file): their said lines are', '# merged in after this file\'s own, and their lures, gems, adds, drops and shown names come too.');
  L.push('# One answer per line, in any spelling the list accepts (node tools/curate.js show ' + key + ' prints them).', '# Then: node tools/curate.js check ' + key, '');
  if (!words) {
    L.push('[said]', '# What people actually say, most said first. Put the lines "--- 3", "--- 10" and "--- 30" right after the 3rd,', '# 10th and 30th answer.', '',
      '[lure]', '# At most ' + MAX_LURES + ': the "unusual" picks lots of people reach for. A lure scores 30 unless it is on the said list.', '',
      '[gem]', '# ' + MIN_GEMS + ' to ' + MAX_GEMS + ' real, deep, fun answers that a few players would actually get. One is the day\'s Seafloor find (100).', '',
      '[deep]', '# Hand-written answers that really are deep (90). Any other hand-written answer of weight 3, 4 or 5 that no line', '# above names goes on the said list after your lines, by weight, and scores 70 or less.', '');
  }
  L.push('[add]', words ? '# Real words the list is missing, one plain lower-case word a line.' : '# Real answers the list is missing:   Shown Name|other spelling|other spelling', words ? '' : '# or one more spelling for an answer: existing answer|new spelling', '',
    '[drop]', '# Wrong answers that came from the data: answer      (or answer|spelling to drop one wrong spelling)', '');
  if (!words) L.push('[show]', '# A better name to show for an answer: answer|Shown Name', '');
  write(fileOf(key) + '.txt', L.filter((s, i) => !(s === '' && L[i - 1] === '')).join('\n'));
  if (withPrompts) for (const p of prompts.filter(p => p.f)) {
    const T = ['prompt: ' + p.b + ' | ' + p.q,
      '# List "' + key + '", filter ' + p.f + '. A line must pass the filter as it is written ("puma" under "starts with P", even', '# where the list calls the animal a cougar). This prompt\'s own lines come before the list\'s.', ''];
    if (!words) T.push('[said]', '# Most said first, with "--- 3", "--- 10", "--- 30" after the 3rd, 10th and 30th answer.', '', '[lure]', '', '[deep]', '# Hand-written answers that are deep in this prompt (see the list file).', '');
    T.push('[gem]', '# ' + MIN_GEMS + ' to ' + MAX_GEMS + ' answers that are deep in this prompt. When this section has any, the list\'s own gems are not used here.', '');
    if (!words) T.push('[add]', '# Answers that count for THIS prompt whatever its filter says.', '# One a line: an answer the list has, in any spelling of it; or one it does not have, as Shown Name|spelling|spelling', '# (that one joins the list as well). An answer here may be named under [said], [lure], [gem] and [deep] above.', '',
      '[drop]', '# Answers the filter lets through that are wrong for THIS prompt (they still count for the list\'s other prompts).', '');
    write(fileOf(key) + '@' + p.b + '.txt', T.join('\n'));
  }
  console.log('init ' + key + ': wrote ' + (made.length ? made.join(', ') : 'nothing') + (kept.length ? '; left alone (already there): ' + kept.join(', ') : '') + '  in ' + dir);
  return 0;
}
function cmdShow(g, dir, args) {
  const arg = args.find(a => !a.startsWith('--')) || '', at = arg.lastIndexOf('@'), key = resolveList(g, at > 0 ? arg.slice(0, at) : arg);
  if (!key) { console.error('show: "' + arg + '" is not a list (use a list name such as animals, or animals@92 for one prompt)'); return 1; }
  const C = readCurated(g, dir), R = compile(g, C, key), prompts = g.promptsOf(key), out = s => console.log(s);
  const one = at > 0 ? prompts.find(p => String(p.b) === arg.slice(at + 1)) : null;
  if (at > 0 && !one) { console.error('show: prompt ' + arg.slice(at + 1) + ' is not on the list "' + key + '" (its prompts: ' + prompts.map(p => p.b).join(', ') + ')'); return 1; }
  const ix = g.index[key], all = g.all(key), core = all.filter(e => e.core);
  out('list ' + key + '   bank file ' + ix[0] + '.js' + (ix[2] > 1 ? ' (+' + (ix[2] - 1) + ' tail file' + (ix[2] > 2 ? 's' : '') + ')' : '') + '   ' + fmt(all.length) + ' answers: ' + fmt(core.length) + ' hand-written, ' + fmt(all.length - core.length) + ' from data and adds');
  out('curated files: ' + ([R.own ? R.own.name : null].concat([...R.pfiles.values()].map(f => f.name)).filter(Boolean).join(', ') || 'none yet (node tools/curate.js init ' + key + ')'));
  // the answers of the list, or of one prompt: the hand-written ones by weight (with their other spellings), then
  // the first 150 that came from the data, best known first
  const listing = (ents, pad) => {
    const hw = ents.filter(e => e.core), data = ents.filter(e => !e.core).sort((a, b) => b.fm - a.fm);
    out(pad + 'hand-written answers (' + fmt(hw.length) + '), by weight 5 (said first) to 1, other spellings in [ ]:');
    for (const w of [5, 4, 3, 2, 1]) { const xs = hw.filter(e => e.w === w); if (xs.length) out(pad + '  ' + w + ': ' + xs.map(e => e.raw + (e.al.length > 1 ? ' [' + e.al.filter(a => a !== g.norm(e.raw)).join(', ') + ']' : '')).join('; ')); }
    out(pad + 'first ' + Math.min(150, data.length) + ' of ' + fmt(data.length) + ' data answers by fame:');
    for (let i = 0; i < Math.min(150, data.length); i += 10) out(pad + '  ' + data.slice(i, i + 10).map(e => e.raw).join('; '));
  };
  if (!one) { out(''); listing(all, ''); }
  for (const p of one ? [one] : prompts) {
    const ents = g.entriesOf(p), re = p.f ? g.safeRe(p.f) : null;
    out(''); out('PROMPT ' + p.b + ' | ' + p.q + '   [category ' + p.cat + '; ' + (p.f ? 'filter ' + p.f : 'no filter') + '; ' + fmt(ents.length) + ' answers, ' + fmt(ents.filter(e => e.core).length) + ' hand-written]');
    if (one) listing(ents, '  ');
    out('  under the current curated files:');
    printPrompt(g, p, R, s => out('  ' + s));
    if (one) {
      // (an answer this prompt's [add] lets in passes; one its [drop] takes out does not)
      const fo = R.force.get(p.b), pass = R.said.map((e, i) => [e, i + 1]).filter(([e]) => (!re || re.test(e.n) || (fo && fo.a.indexOf(e.n) >= 0)) && !(fo && fo.d.indexOf(e.n) >= 0));
      out('  the list\'s said lines that pass this prompt\'s filter (' + pass.length + ' of ' + R.said.length + '), with their place in the list:');
      out('    ' + (pass.map(([e, i]) => e.raw + ' #' + i).join(', ') || '-'));
    }
  }
  for (const e of R.errors) out('REFUSED ' + e);
  for (const w of R.warnings) out('warning ' + w);
  for (const n of R.notes) out('note ' + n);
  return 0;
}
function cmdCheck(g, dir, args) {
  const C = readCurated(g, dir), names = args.filter(a => !a.startsWith('--')), out = s => console.log(s);
  let only = null;
  if (names.length) { only = []; for (const n of names) { const k = resolveList(g, n); if (!k) { console.error('check: "' + n + '" is not a list'); return 1; } only.push(k); } }
  const RES = compileAll(g, C, only);
  let errs = 0, warns = 0;
  const fileErrs = only ? C.errors.filter(e => only.some(k => e.startsWith(fileOf(k) + '.txt') || e.startsWith(fileOf(k) + '@'))) : C.errors;
  for (const [key, R] of RES) {
    const files = [R.own ? R.own.name : null].concat([...R.pfiles.values()].map(f => f.name)).filter(Boolean);
    out('== ' + key + '   (' + (files.join(', ') || 'no curated file') + ')');
    if (!files.length) continue;
    out('   said ' + R.said.length + (R.own && R.own.inherit.length ? ' (with what it inherits from ' + R.own.inherit.join(', ') + ')' : '') + ', lures ' + R.lure.length + ', gems ' + R.gem.length + ', deep ' + R.deep.length + ', adds ' + (R.payload && R.payload.a ? R.payload.a.split(';').length : 0) +
      ', drops ' + (R.payload && R.payload.d ? R.payload.d.split(';').length : 0) + ', shown names ' + (R.payload ? Object.keys(R.payload.n).length : 0) + ', prompt files ' + R.pfiles.size);
    if (R.payload) for (const p of g.promptsOf(key)) printPrompt(g, p, R, out);
    for (const e of R.errors) { out('REFUSED ' + e); errs++; }
    for (const w of R.warnings) { out('warning ' + w); warns++; }
    for (const n of R.notes) out('note ' + n);
  }
  for (const e of fileErrs) { out('REFUSED ' + e); errs++; }
  const D = !only && dailyCheck(g, C, RES);
  if (D && D.exists) { for (const e of D.errors) { out('REFUSED ' + e); errs++; } out('daily.txt: ' + D.yes.length + ' yes prompts pass the Daily rules'); }
  out((errs ? 'REFUSED: ' + errs + ' problem' + (errs > 1 ? 's' : '') : 'OK') + ', ' + warns + ' warning' + (warns === 1 ? '' : 's') + ' in ' + RES.size + ' list' + (RES.size === 1 ? '' : 's') + ' (' + C.files + ' curated file' + (C.files === 1 ? '' : 's') + ' in ' + dir + ').');
  return errs ? 1 : 0;
}
function cmdDaily(g, dir, args) {
  const C = readCurated(g, dir), RES = compileAll(g, C), D = dailyCheck(g, C, RES);
  if (!D.exists) { console.error('daily: there is no ' + path.join(dir, 'daily.txt') + ' (one line per prompt: index | yes or no | question | reason)'); return 1; }
  const errors = C.errors.concat(...[...RES.values()].map(R => R.errors), D.errors);
  if (errors.length) { for (const e of errors) console.log('REFUSED ' + e); console.log('daily: ' + errors.length + ' problem' + (errors.length > 1 ? 's' : '') + '; no era printed.'); return 1; }
  const ymd = d => String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate());
  const soonest = new Date(); soonest.setDate(soonest.getDate() + 7);
  const from = args.find(a => /^\d{8}$/.test(a)) || ymd(soonest);
  if (from < ymd(soonest)) console.log('warning: ' + from + ' is less than 7 days ahead; a new era should start at least 7 days from the day it ships (' + ymd(soonest) + ' or later), and an era whose date has come is never edited.');
  console.log("['" + from + "',[" + D.yes.map(p => p.i).sort((a, b) => a - b).join(',') + ']]');
  console.log('');
  console.log('Append that to DAILY_POOLS in index.html (beside picksFor). ' + D.yes.length + ' approved prompts of ' + D.rows.length + ' judged; per category (a category under 30 keeps drawing from its old pool):');
  for (const c in g.CATS) console.log('  ' + (c + '          ').slice(0, 9) + String(D.pools[c]).padStart(4) + (D.pools[c] < 30 ? '   under 30: old pool' : '   dealt from its own deck'));
  return 0;
}

module.exports = { apply, namedBy, readCurated, compile, compileAll, bands, saidLines, dailyCheck, dailyProblems, readDaily, rankLine, snapshot, parseFile, fileOf };
if (require.main === module) {
  const argv = process.argv.slice(2), opt = name => { const i = argv.indexOf(name); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v ? path.resolve(v) : null; };
  const bank = opt('--bank') || path.join(HERE, '..', 'bank'), dir = opt('--curated') || path.join(HERE, 'curated'), html = opt('--html') || undefined;
  const cmd = argv.shift();
  if (['init', 'show', 'check', 'apply', 'daily'].indexOf(cmd) < 0) {
    console.error('usage: node curate.js init <list> [--prompts] | show <list>[@<index>] | check [list ...] | apply [--no-guard] | daily [YYYYMMDD]   (see the top of this file)');
    process.exit(1);
  }
  if (cmd === 'apply') process.exit(apply({ bank, curated: dir, html, guard: argv.indexOf('--no-guard') < 0 }).ok ? 0 : 1);
  const g = game.load({ bank, rank: false, articles: false, html });
  process.exit(cmd === 'init' ? cmdInit(g, dir, argv) : cmd === 'show' ? cmdShow(g, dir, argv) : cmd === 'check' ? cmdCheck(g, dir, argv) : cmdDaily(g, dir, argv));
}
