/*
 * Word lists that a program can work out in full: the 22 rhyme lists (rhcat .. rhsock) and the letter-pattern lists
 * (palindromes, w_allvowels .. w_onevowel). sources.js loads this file for its one job (the CMU Pronouncing
 * Dictionary); build.js for the feeds. The synonym lists (sy*), ab_nato and ab_greekletters are left to the curators.
 * Nothing here is typed in from another game: every answer is computed from the files below.
 *
 * WHAT COUNTS AS A WORD (isWord): lower-case a-z, two letters or more, and
 *   - in ENABLE (cache/enable1.txt, public domain), or in the game's own word list (prompts.js `words`); or
 *   - in Linguabase's vocabulary as a lower-case single word (cache/lb_vocab_core.tsv.gz) of three letters or more,
 *     AND either familiar there (0.62 or more) and among Google Books' 150,000 most used words (cache/gw.txt: the
 *     rule build.js uses for the '@words' list, which brings "email", "website", "favourite"), or very familiar
 *     (0.9 or more) on Linguabase's word alone ("emoji", "racecar", "treehouse", "smartphone": words newer than
 *     the book counts, or written closed up). Linguabase is not a dictionary (it has "kindergarden" and "ummmm"),
 *     so its words are also dropped when they have no vowel letter ("mph", "kg"), a letter three times in a row
 *     ("awww"), a pronunciation that just spells the letters out ("abc"), or a capitalised twin that Linguabase
 *     knows at least as well ("tv"/"TV", "lego"/"Lego": abbreviations and names).
 *   build.js's helpers (entry) then drop anything the school-safe blocklist refuses.
 *
 * RHYMES. A word rhymes with the target when, in at least one of its CMU pronunciations,
 *   1. the sounds from its LAST vowel to the end are the target's (cat: AE T; cold: OW L D), and
 *   2. that last syllable is not a weak one: CMU marks the vowel as stressed (1: "begat", "combat") or secondary
 *      (2: "acrobat", "habitat", "thermostat"); or marks it 0 but the vowel is one English does not reduce
 *      ("window" OW0, "endgame" EY0, "termite" AY0, "sonar" AA0: CMU's choice between 0 and 2 on such a syllable
 *      is not consistent, and the hand lists count them). The vowels that ARE reduced when unstressed never count
 *      at 0: AH (the "-on" of "skeleton", the "-ot" of "carrot"), IH (every "-ing" form for RING), ER, and a final
 *      IY (the "-y" of "happy" for BEE) unless the word is spelled with a final "ee" ("refugee", "pedigree",
 *      "employee", which CMU marks 0, and "coffee", "toffee", which the hand list has).
 *   The cot/caught pair counts as one vowel except before R (AA = AO), as the hand lists do: "caught" and "yacht"
 *   for HOT, "doll" for BALL, "walk" and "hawk" for SOCK.
 *   The target itself is never added ("cat" for CAT); a word that sounds the same is ("bawl" for BALL).
 *   Words CMU does not have (two thirds of ENABLE) are worked out three ways, each only from CMU's own entries:
 *   a. compounds: "teardrop" = "tear" + "drop", "dragonfly", "toothache", "jellybean", "kiloton", "retold". The
 *      first part must be a word of three letters or more (or one of un, re, up, in, on, by, out), the last part a
 *      word of three letters or more that CMU has and that rhymes by rules 1 and 2;
 *   b. regular past tenses: "soled" = "sole" + d, "cajoled", "pigeonholed" (only COLD ends that way);
 *   c. word endings: a word with ONE vowel group whose spelling from that vowel on ("-ite" of "smite", "-awl" of
 *      "trawl", "-op" of "clop") is shared by at least four one-syllable CMU words, all but at most one in twenty
 *      of which rhyme; and a longer word whose last letters ("-oon" of "macaroon", "-mite", "-ight") are shared by
 *      at least six CMU words of two syllables or more, at least 97 in 100 of which rhyme.
 *   What does not fit the rule stays as the hand list has it (see NOT_BY_RULE at the end: phrases, and the loose
 *   rhymes "morning" for RING, "carrot" for HOT, "skeleton" for FUN, "hammock" for SOCK).
 *
 * PATTERNS. Exactly what each question says, on every word of isWord. Where a question leaves something open the
 * hand-written list decides it (Y is not a vowel in w_novowels and w_onlye; any Y rules a word out of w_onevowel;
 * "abbey" is in alphabetical order; two doubles may be the same letter twice, as in "possess"). The hand lists
 * were cut from the game's word list with length limits the questions do not state (w_alpha and w_toprow 5,
 * w_backwards 4, w_novowels 3, w_animal 5): a player who types "dog" for "spells a different word backwards" or
 * "tree" for the top row is right, so the feeds have no such limit (MIN below is the one place to put one back).
 * "An animal" and "a number" are more than the twenty animals and ten numbers the hand lists were cut with:
 * ANIMALS and NUMBERS below.
 *
 * FAME. A feed cannot carry familiarity and does not need to: build.js looks every answer up in Linguabase itself
 * (famOf) and no other signal applies to plain words. The feeds are ordered best known first all the same.
 */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
const { hash } = require('./blocklist.js');
const CACHE = path.join(__dirname, 'cache');
const cacheFile = f => path.join(CACHE, f);

// ------------------------------------------------------------------ the lists
// rhyme list -> [target word, the sounds from its last vowel on, without stress marks]
const RHYMES = {
  rhcat: ['cat', 'AE T'], rhday: ['day', 'EY'], rhlight: ['light', 'AY T'], rhbee: ['bee', 'IY'], rhgo: ['go', 'OW'],
  rhring: ['ring', 'IH NG'], rhcake: ['cake', 'EY K'], rhrain: ['rain', 'EY N'], rhbear: ['bear', 'EH R'],
  rhmoon: ['moon', 'UW N'], rhfun: ['fun', 'AH N'], rhstar: ['star', 'AA R'], rhbed: ['bed', 'EH D'],
  rhhot: ['hot', 'AA T'], rhsky: ['sky', 'AY'], rhball: ['ball', 'AO L'], rhcold: ['cold', 'OW L D'],
  rhnice: ['nice', 'AY S'], rhgame: ['game', 'EY M'], rhtop: ['top', 'AA P'], rhgreen: ['green', 'IY N'],
  rhsock: ['sock', 'AA K'],
};
// The least letters a pattern answer may have where the question names no number (2: the word list has no
// one-letter words). The lengths the questions do state are in PATTERNS itself.
const MIN = { palindromes: 2, w_novowels: 2, w_alpha: 2, w_toprow: 2, w_backwards: 2 };
// Animals a player would call an animal, by their everyday names (the hand list used the first twenty).
const ANIMALS = ('cat dog ant rat bat owl hen pig cow ape bee eel emu fox elk yak ram bug cub pup ' +
  'asp boa cod doe ewe fly gnu hog jay ' +
  'bear bird boar bull calf carp clam colt crab crow deer dove duck fawn fish flea foal frog gnat goat gull hare ' +
  'hawk ibex ibis kiwi lamb lark lion lynx mare mink mite mole moth mule newt orca oryx pony puma rook seal shad ' +
  'slug stag swan tern tick toad tuna wasp wolf worm wren ' +
  'bison camel crane eagle finch gecko goose hippo horse hyena koala lemur llama moose mouse otter panda quail ' +
  'raven rhino robin shark sheep shrew skunk sloth snail snake squid stork tiger trout whale zebra ' +
  'badger beaver beetle bobcat condor cougar coyote donkey falcon ferret gibbon gopher iguana jaguar lizard ' +
  'locust monkey oyster parrot pigeon rabbit salmon shrimp spider turkey turtle walrus weasel ' +
  'buffalo cheetah chicken dolphin gazelle giraffe gorilla hamster leopard lobster octopus ostrich panther ' +
  'peacock pelican penguin raccoon rooster sparrow vulture antelope elephant flamingo kangaroo mosquito ' +
  'scorpion squirrel tortoise alligator crocodile butterfly').split(' ');
const NUMBERS = ('one two three four five six seven eight nine ten zero eleven twelve twenty thirty forty fifty ' +
  'hundred thousand million billion trillion').split(' ');
const reverse = w => w.split('').reverse().join('');
const count = (w, re) => (w.match(re) || []).length;
// has(w, list): w holds one of the names without being just that name or its plural
const hides = (w, names, re) => re.test(w) && !names.some(n => w === n || w === n + 's' || w === n + 'es');
const ANIMAL_RE = new RegExp(ANIMALS.join('|')), NUMBER_RE = new RegExp(NUMBERS.join('|'));
// list -> does this word fit? (d is the word data: only w_backwards needs it)
const PATTERNS = {
  palindromes: w => w === reverse(w),
  w_allvowels: w => /a/.test(w) && /e/.test(w) && /i/.test(w) && /o/.test(w) && /u/.test(w),
  w_novowels: w => !/[aeiou]/.test(w),
  w_samefl: w => w.length >= 5 && w[0] === w[w.length - 1],
  w_twodoubles: w => count(w, /([a-z])\1/g) >= 2,
  w_alpha: w => { for (let i = 1; i < w.length; i++) if (w[i] < w[i - 1]) return false; return true; },
  w_toprow: w => /^[qwertyuiop]+$/.test(w),
  w_backwards: (w, d) => { const r = reverse(w); return r !== w && d.isWord(r); },
  w_onlye: w => count(w, /e/g) >= 3 && !/[aiou]/.test(w),
  w_animal: w => hides(w, ANIMALS, ANIMAL_RE),
  w_number: w => hides(w, NUMBERS, NUMBER_RE),
  w_isogram: w => w.length >= 9 && new Set(w).size === w.length,
  w_onevowel: w => w.length >= 7 && count(w, /[aeiou]/g) === 1 && !/y/.test(w),
};

// Words no list here adds, kept as FNV-1a hashes like blocklist.js (node -e "console.log(require('./blocklist.js')
// .hash('word'))"), so this file does not spell them out. Both were found by reading every word the lists below
// gained.
// UNSAFE: what the school-safe blocklist lets through but a school game should not offer: slurs, sexual and
// vulgar words, drugs and drug slang, alcoholic drinks and the places that sell them.
const UNSAFE = new Set(''.split(' ').filter(Boolean));
// SAID_OTHERWISE: words the spelling rules (a and c below) get wrong, because CMU has no example of how their
// language says them: French -ée ("passee" rhymes with DAY, not BEE), Greek -zoon (two syllables), Japanese -ake,
// one-syllable loanwords ("ghat").
const SAID_OTHERWISE = new Set(''.split(' ').filter(Boolean));

// ------------------------------------------------------------------ the word data, read once on first use
const LB_FAMILIAR = 0.62, GW_TOP = 150000, LB_VERY = 0.9;
// how familiar (Linguabase) both parts of a compound must be for it to count written as two words too
const SPACED_FAM = 0.85;
// two consonants an English word can start with ("bday", "hmu", "kbar" start otherwise: abbreviations)
const ONSET = /^(bl|br|ch|cl|cr|dj|dr|dw|fl|fr|gh|gl|gn|gr|gw|kh|kl|kn|kr|kv|ph|pl|pn|pr|ps|pt|qu|rh|sc|sh|sk|sl|sm|sn|sp|sq|st|sv|sw|th|tr|ts|tw|tz|vl|wh|wr|zw)/;
const LETTERS = { a: 'EY', b: 'B IY', c: 'S IY', d: 'D IY', e: 'IY', f: 'EH F', g: 'JH IY', h: 'EY CH', i: 'AY', j: 'JH EY', k: 'K EY', l: 'EH L',
  m: 'EH M', n: 'EH N', o: 'OW', p: 'P IY', q: 'K Y UW', r: 'AA R', s: 'EH S', t: 'T IY', u: 'Y UW', v: 'V IY', w: 'D AH B AH L Y UW', x: 'EH K S', y: 'W AY', z: 'Z IY' };
let DATA = null;
function data() {
  if (DATA) return DATA;
  const d = DATA = { missing: [], enable: new Set(), own: new Set(), lb: new Map(), twin: new Map(), gw: new Map(), cmu: new Map(), spelt: new Set() };
  const read = (f, how) => { if (!fs.existsSync(cacheFile(f))) { d.missing.push(f); return ''; } const b = fs.readFileSync(cacheFile(f)); return (how === 'gz' ? zlib.gunzipSync(b) : b).toString('utf8'); };
  for (const w of read('enable1.txt').split(/\s+/)) if (/^[a-z]{2,}$/.test(w)) d.enable.add(w);
  try { // the game's own words (prompts.js `words`, tiers 5..1)
    const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'prompts.js'), 'utf8'), ctx);
    const W = (ctx.DW_BANK && ctx.DW_BANK.words) || {};
    for (const t in W) for (const w of String(W[t]).split(/\s+/)) if (/^[a-z]{2,}$/.test(w)) d.own.add(w);
  } catch (e) { d.missing.push('../prompts.js (' + e.message + ')'); }
  // Linguabase: familiarity of lower-case single words, and of the best-known other spelling of the same letters
  const lines = read('lb_vocab_core.tsv.gz', 'gz').split('\n');
  for (let i = 1; i < lines.length; i++) {
    const c = lines[i].split('\t'); if (c.length < 3 || c[1] === '' || !/^[A-Za-z]+$/.test(c[0])) continue;
    const s = +c[1], m = c[0] === c[0].toLowerCase() ? d.lb : d.twin, k = c[0].toLowerCase();
    if (!m.has(k) || m.get(k) < s) m.set(k, s);
  }
  for (const line of read('gw.txt').split('\n')) { const m = /^(\d+)\s+(\S+)/.exec(line); if (m && !d.gw.has(m[2])) d.gw.set(m[2], +m[1]); }
  // CMU: "word PH PH ..." or "word(2) PH ...", sometimes with a "# comment"; names and abbreviations are in it too
  for (const line of read('cmudict.dict').split('\n')) {
    const l = line.replace(/\s+#.*$/, '').trim(), sp = l.indexOf(' '); if (sp < 0) continue;
    const w = l.slice(0, sp).replace(/\(\d+\)$/, ''); if (!/^[a-z]+$/.test(w)) continue;
    const ph = l.slice(sp + 1).trim().split(/\s+/);
    // a pronunciation that just says the letters ("abc", "pcs", "ged" as G-E-D) marks an abbreviation and is not kept
    const got = ph.join(' ').replace(/[012]/g, ''), say = x => x.split('').map(c => LETTERS[c]).join(' ');
    if (w.length > 1 && (got === say(w) || (w.endsWith('s') && w.length > 2 && (got === say(w.slice(0, -1)) + ' Z' || got === say(w.slice(0, -1)) + ' S')))) { d.spelt.add(w); continue; }
    if (d.cmu.has(w)) d.cmu.get(w).push(ph); else d.cmu.set(w, [ph]);
  }
  const spelled = w => d.spelt.has(w);
  const base = w => d.enable.has(w) || d.own.has(w);
  const lbWord = w => {
    const f = d.lb.get(w); if (f == null || f < LB_FAMILIAR || w.length < 3) return false;
    const books = (d.gw.get(w) || Infinity) <= GW_TOP;
    if (!(books || (f >= LB_VERY && w.length >= 4))) return false; // "aww", "meh", "hmu" are not in the book counts
    if (!/[aeiouy]/.test(w) || /(.)\1\1/.test(w) || (d.twin.get(w) || 0) >= f) return false;
    if (!/[aeiouy]/.test(w[0]) && !/[aeiouy]/.test(w[1]) && !ONSET.test(w)) return false;
    if (/in$/.test(w) && base(w + 'g')) return false; // "prayin", "goin": the -ing word written as said
    return !spelled(w);
  };
  const memo = new Map();
  d.isWord = w => { let v = memo.get(w); if (v === undefined) { v = (base(w) || lbWord(w)) && !UNSAFE.has(hash(w)); memo.set(w, v); } return v; };
  // every word, best known first (Linguabase familiarity; a word it does not know last), then by the alphabet
  const all = new Set(d.enable); for (const w of d.own) all.add(w); for (const w of d.lb.keys()) if (lbWord(w)) all.add(w);
  d.fam = w => { const f = d.lb.get(w); return f == null ? -1 : f; };
  d.words = [...all].filter(d.isWord).sort((a, b) => d.fam(b) - d.fam(a) || (a < b ? -1 : a > b ? 1 : 0));
  return d;
}

// ------------------------------------------------------------------ rhymes
const WEAK = { AH: 1, IH: 1, ER: 1 };                 // vowels that are reduced when CMU marks them 0
// first parts a compound may have besides whole words of three letters or more
const PREFIX = { un: 1, re: 1, up: 1, in: 1, on: 1, by: 1, non: 1, pre: 1, mis: 1, sub: 1, out: 1, semi: 1, anti: 1 };
// and, for a word CMU does not have, these ("deplane", "belay", "entrain", "cochair"); not where CMU's own words are
// measured, where they would split words that are no compounds ("entree" is not en + tree, nor "despot" de + spot)
const PREFIX_TOO = { de: 1, be: 1, en: 1, em: 1, co: 1 };
// The end of one pronunciation: the last vowel, its stress and what follows, with AO read as AA except before R.
function ending(ph) {
  let i = ph.length - 1; while (i >= 0 && !/[012]$/.test(ph[i])) i--;
  if (i < 0) return null;
  let v = ph[i].slice(0, -1); const coda = ph.slice(i + 1);
  if (v === 'AO' && coda[0] !== 'R') v = 'AA';
  return { key: coda.length ? v + ' ' + coda.join(' ') : v, v, s: +ph[i].slice(-1), open: !coda.length };
}
const keyOfTarget = s => { const p = s.split(' '); if (p[0] === 'AO' && p[1] !== 'R') p[0] = 'AA'; return p.join(' '); };
// rule 2: is this last syllable strong enough to rhyme on? (a final IY: only with the main stress or spelled "ee")
const strong = (e, w) => e.v === 'IY' && e.open ? e.s === 1 || /ee$/.test(w) : e.s > 0 || !WEAK[e.v];
const TAIL_SURE = 0.8;  // a last part must keep its sound in 4 of 5 of the compounds CMU has (see `tails`)
const SPELL_SURE = 0.5; // and be said that way at the end of at least half the CMU words spelled with it (`endsIn`)
// The ending rule (c): [least words, share that must rhyme] for one-syllable words and for longer ones
const BY_ENDING = { mono: [4, 0.95], poly: [5, 0.95] };
// a last part this familiar (Linguabase) makes a compound a real one ("bobcat", "pancake"), whose ending says
// nothing about how other words with those letters sound
const COMMON = 0.9;
let RH = null;
// Every rhyme list at once: list -> { words: [...], how: Map(word -> 'cmu' | 'compound' | 'past' | 'ending') };
// RH.spaced: Map(compound -> "first last"), the compound written as two words
function rhymes() {
  if (RH) return RH;
  const d = data(), byKey = new Map(), lists = {};
  for (const L in RHYMES) { lists[L] = { words: [], how: new Map() }; byKey.set(keyOfTarget(RHYMES[L][1]), L); }
  const listsOf = (prons, w) => { // the lists these pronunciations rhyme with, by rules 1 and 2
    const out = [];
    for (const ph of prons) { const e = ending(ph); if (!e) continue; const L = byKey.get(e.key); if (L && strong(e, w) && out.indexOf(L) < 0) out.push(L); }
    return out;
  };
  const memo = new Map();
  const cmuLists = w => { let out = memo.get(w); if (!out) memo.set(w, out = listsOf(d.cmu.get(w) || [], w)); return out; };
  // does one of these pronunciations end in `key` on a syllable strong enough to rhyme on?
  const endsLike = (prons, key) => prons.some(ph => { const e = ending(ph); return e && e.key === key && (e.s > 0 || !WEAK[e.v]); });
  const keyOf = w => { const e = ending(d.cmu.get(w)[0]); return e && e.key; };

  // A form of a shorter word ("abated", "briefly", "frosty", "frothing"): never read as a compound, and never
  // guessed from its ending (an -ing, -ly or -y on the end is not stressed: "ripply" is not a rhyme for SKY)
  const inflected = w => {
    const cut = (n, add) => d.isWord(w.slice(0, -n) + (add || ''));
    const dbl = n => w.length > n + 3 && w[w.length - n - 1] === w[w.length - n - 2] && d.isWord(w.slice(0, -n - 1));
    if (/ed$/.test(w)) return cut(1) || cut(2) || dbl(2);
    if (/ing$/.test(w)) return cut(3) || cut(3, 'e') || dbl(3) || (/cking$/.test(w) && cut(4));   // "picnicking"
    if (/ly$/.test(w)) return cut(2) || cut(3, 'y') || cut(1, 'e') || cut(4);
    if (/ey$/.test(w)) return cut(2) || cut(2, 'y') || cut(2, 'ie');                               // "monkey", "pinkey"
    if (/y$/.test(w)) return cut(1) || cut(1, 'e') || dbl(1);
    return false;
  };
  // a. compounds. A word is read as first part + last part at the first place (the longest last part) where both
  // are words; a form of a shorter word is never read as one.
  const split = (w, more) => {
    for (let i = 2; i <= w.length - 3; i++) {
      const a = w.slice(0, i), b = w.slice(i);
      if (d.cmu.has(b) && d.isWord(b) && (PREFIX[a] || (more && PREFIX_TOO[a]) || (i >= 3 && d.isWord(a)))) return inflected(w) ? null : b;
    }
    return null;
  };
  // How far a last part can be trusted is measured on the compounds CMU does have: "ball" keeps its sound in all 25
  // ("baseball" .. "snowball"), "rot" in neither of 2 ("carrot", "parrot"), "try" in 1 of 13 ("pantry", "poetry"),
  // and "ling" and "ton" lose their stress ("duckling", "button": a weak vowel must keep a stress mark to count).
  const tails = new Map(); // last part -> { n, ok }
  for (const [w, prons] of d.cmu) {
    if (!d.isWord(w)) continue;
    const b = split(w); if (!b) continue;
    const kb = keyOf(b); if (!kb) continue;
    let t = tails.get(b); if (!t) tails.set(b, t = { n: 0, ok: 0 });
    t.n++; if (endsLike(prons, kb)) t.ok++;
  }
  // ...and on every CMU word that ends in the same letters, compound or not: "one" ends "anyone", but also
  // "alone", "phone", "ozone" and 120 more, so a word CMU does not have that merely looks like x + "one"
  // ("quinone", "debone") is not taken for one. Not measured for last parts that end like an inflection
  // (-ing, -ed, -s), where every participle would count against them.
  const endsIn = new Map(); // last part -> { n, ok }
  for (const [w, prons] of d.cmu) {
    if (!d.isWord(w)) continue;
    for (let k = 3; k < w.length; k++) {
      const b = w.slice(-k); if (!d.cmu.has(b) || /(?:ing|ed|s)$/.test(b)) continue;
      const kb = keyOf(b); if (!kb) continue;
      let t = endsIn.get(b); if (!t) endsIn.set(b, t = { n: 0, ok: 0 });
      t.n++; if (endsLike(prons, kb)) t.ok++;
    }
  }
  const sure = b => {
    const t = tails.get(b) || { n: 0, ok: 0 }, s = endsIn.get(b);
    if (s && s.n >= 3 && s.ok < s.n * SPELL_SURE) return false;
    return t.ok >= t.n * TAIL_SURE && (b.length > 3 || t.ok > 0); // a three-letter one needs a CMU compound behind it
  };
  const compound = (w, more) => { const b = split(w, more); return b && sure(b) ? listsOf([d.cmu.get(b)[0]], b) : []; };

  // b. a regular past tense of a word CMU has: the stem's sounds, then D (T after a voiceless sound). When CMU has
  // the stem this decides, rhyme or not: "gambolled" is "gambol" + d, however other words in -olled sound.
  const past = w => {
    if (!/ed$/.test(w)) return null;
    let known = false; const out = [];
    for (const stem of [w.slice(0, -1), w.slice(0, -2), w.length > 4 && w[w.length - 3] === w[w.length - 4] ? w.slice(0, -3) : '']) {
      if (!stem || !d.cmu.has(stem) || !d.isWord(stem)) continue;
      known = true;
      for (const ph of d.cmu.get(stem)) {
        const last = ph[ph.length - 1]; if (last === 'T' || last === 'D' || /[012]$/.test(last)) continue;
        const e = ending(ph.concat(/^(P|K|F|TH|S|SH|CH)$/.test(last) ? 'T' : 'D')), L = e && byKey.get(e.key);
        if (L && strong(e, w) && out.indexOf(L) < 0) out.push(L);
      }
      if (out.length) break;
    }
    return known ? out : null;
  };

  // c. word endings, learnt from the CMU words that are words here and are neither real compounds nor forms of
  // other words (those two kinds have rules of their own, and the endings of compounds say nothing about other
  // words: "pancake" and "cupcake" do not make "shiitake" rhyme with CAKE, nor "bobcat" "ducat" with CAT). A real
  // compound ends in a familiar word and sounds like it; "arcane" (arc + ane) and "carrot" (car + rot) are no
  // compounds and count. A one-syllable word goes by its spelling from its only vowel group on; a longer one by its
  // last 3 to 6 letters, the longest ending with enough words behind it.
  const groups = w => count(w.replace(/e$/, ''), /[aeiouy]+/g) || 1; // vowel groups, a final silent e aside
  const rime = w => { const m = /[aeiouy]+[^aeiouy]*e?$/.exec(w); return m && groups(w) === 1 ? m[0] : null; };
  const wOnset = w => (/^(w|wh|qu|squ|sw|tw|dw|thw)/.test(w) ? 'w' : '');   // "what", "swat", "war": w changes the vowel
  const realCompound = w => { const b = split(w); return !!b && d.fam(b) >= COMMON && endsLike(d.cmu.get(w), keyOf(b)); };
  const mono = new Map(), poly = new Map(); // ending -> { n, hit: { list: count } }
  const tally = (m, k, ls) => { let t = m.get(k); if (!t) m.set(k, t = { n: 0, hit: {} }); t.n++; for (const L of ls) t.hit[L] = (t.hit[L] || 0) + 1; };
  for (const [w, prons] of d.cmu) {
    if (!d.isWord(w) || inflected(w)) continue;
    const ls = cmuLists(w), syl = Math.min(...prons.map(ph => ph.filter(p => /[012]$/.test(p)).length));
    if (syl === 1) { const r = rime(w); if (r) tally(mono, wOnset(w) + r, ls); }
    else if (!realCompound(w)) for (let k = 3; k <= 6 && k < w.length; k++) tally(poly, w.slice(-k), ls);
  }
  const byEnding = w => {
    if (groups(w) === 1) {
      const r = rime(w), t = r && mono.get(wOnset(w) + r); if (!t || t.n < BY_ENDING.mono[0]) return [];
      return Object.keys(t.hit).filter(L => t.hit[L] >= t.n * BY_ENDING.mono[1]);
    }
    for (let k = Math.min(6, w.length - 1); k >= 3; k--) {
      const t = poly.get(w.slice(-k));
      if (t && t.n >= BY_ENDING.poly[0]) return Object.keys(t.hit).filter(L => t.hit[L] >= t.n * BY_ENDING.poly[1]);
    }
    return [];
  };

  const add = (L, w, how) => { if (w !== RHYMES[L][0] && !lists[L].how.has(w) && !SAID_OTHERWISE.has(hash(w))) { lists[L].how.set(w, how); lists[L].words.push(w); } };
  for (const w of d.words) {
    const prons = d.cmu.get(w);
    if (prons) {
      for (const L of cmuLists(w)) add(L, w, 'cmu');
      // CMU's marks on a final "ee" sound are a muddle ("latchkey" and "company" both 2): a compound says which
      if (prons.some(ph => { const e = ending(ph); return e && e.key === 'IY' && e.s === 2; })) for (const L of compound(w)) add(L, w, 'compound');
      continue;
    }
    // a word CMU does not have: a compound decides if it is one, else a past tense, else (not a form of another
    // word) its ending
    if (split(w, true)) { for (const L of compound(w, true)) add(L, w, 'compound'); continue; }
    const p = past(w);
    if (p) { for (const L of p) add(L, w, 'past'); continue; }
    if (inflected(w)) continue;
    for (const L of byEnding(w)) add(L, w, 'ending');
  }
  // compounds of two familiar words also count written as two words ("door mat" for "doormat"): word prompts
  // take only the exact spelling
  const spaced = new Map();
  for (const L in lists) for (const w of lists[L].words) {
    if (spaced.has(w)) continue;
    for (let i = 3; i <= w.length - 3; i++) {
      const a = w.slice(0, i), b = w.slice(i);
      if (d.isWord(a) && d.isWord(b) && d.fam(a) >= SPACED_FAM && d.fam(b) >= SPACED_FAM && !inflected(w)) { spaced.set(w, a + ' ' + b); break; }
    }
  }
  RH = lists; RH.spaced = spaced; RH._ = { tails, endsIn, sure, split, inflected, compound, past, byEnding, cmuLists, mono, poly };
  return RH;
}

// ------------------------------------------------------------------ patterns
const PAT = {};
function pattern(L) {
  if (PAT[L]) return PAT[L];
  const d = data(), test = PATTERNS[L], min = MIN[L] || 0;
  return PAT[L] = d.words.filter(w => w.length >= min && test(w, d));
}

// ------------------------------------------------------------------ jobs and feeds
const jobs = [
  // The CMU Pronouncing Dictionary (Carnegie Mellon University, BSD-style licence: keep the copyright notice with
  // any copy of the file; we keep none, only the words it lets us work out): about 135,000 entries, one
  // pronunciation a line ("acrobat AE1 K R AH0 B AE2 T"; the digit after a vowel is its stress).
  { id: 'cmudict', url: 'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict', file: 'cmudict.dict' },
];
const feeds = {};
// Each feed keeps what build.js had for the list (Abyssal's hand-checked answers for palindromes and rhlight) and
// adds the computed words; entry() cleans each one and applies the school-safe filter. With a file missing the
// feed adds nothing (build.js itself refuses a real build then: every file here belongs to a job).
const feed = words => h => h.base().concat(words().map(w => h.entry(w)).filter(Boolean));
for (const L in RHYMES) feeds[L] = feed(() => rhymes()[L].words);
for (const L in PATTERNS) feeds[L] = feed(() => pattern(L));

module.exports = () => ({ jobs, feeds });
// for the tests and for anyone who wants to ask "why does this word count?"
module.exports.lab = { RHYMES, PATTERNS, MIN, ANIMALS, NUMBERS, data, rhymes, pattern, ending, strong };

// NOT_BY_RULE: hand-written rhymes the rule does not give, and why (they stay answers: the hand list is kept).
//   phrases (CMU is single words): "family tree", "teddy bear", "hot cross bun", "tick tock" and the like
//   a weak last syllable: RING "morning", "evening", "building", "wedding", "pudding", "ceiling", "clothing",
//     "bowling", "icing", "darling", "starling", "sibling", "sapling", "seedling", "duckling", "dumpling", "viking",
//     "earring", "something", "nothing" (IH0 NG); FUN "skeleton", "cinnamon", "comparison", "unison", "galleon"
//     (AH0 N); HOT "carrot", "parrot" (AH0 T); SOCK "hammock", "havoc" (AH0 K); SKY "passerby" (CMU has IY0, an
//     error); MOON "fortune" by its first pronunciation
//   another sound in CMU: FUN "mastodon" (AA N); NICE "merchandise" (AY Z); TOP "cyclops" (ends P S);
//     CAKE "sheikh" (CMU has only the "sheek" pronunciation); STAR "boudoir" (CMU's OY R is an error)
//   not in CMU and not a compound, a past tense or a safe ending: see the test notes with this change
