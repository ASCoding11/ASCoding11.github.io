/*
 * The names the game must never guess into a different answer: each list's `q` in its DW_EXT.rank line.
 *
 * check() in ../index.html forgives a slip of the finger (level B, guess()): "elefant" is the elephant. But a typed
 * name that is itself something else is not a slip: Iceland is not a misspelt Ireland, Australia is not Austria,
 * Syria is not the Syrian Desert, horse is not house. Without this those count as the other answer. With it, the
 * page leaves such a name to the "Did you mean" buttons (level C), where the player chooses.
 *
 * A name (a spelling, normalised as the page does) is a list's guard name when all of these hold:
 *   1. It is well known: a spelling of a hand-written answer in prompts.js, of a data answer whose fame is FAME_MIN
 *      or more, of an answer some prompt can know (a said line or a lure: known() in index.html), or one of EXTRA
 *      (continents and regions, which no list has as answers).
 *   2. A prompt of the list (or the list with no filter, as the Brawl may use it) has a known answer that guess()
 *      could turn the name into: the same under canon(), or the first letter right, both five letters or more, and
 *      one edit apart (two from nine letters typed), as guess() works.
 *   3. That answer is a different thing of the same kind: the two are separate answers in the question's own list, or no
 *      answer of any list has both names as spellings (one answer, not a chain of them: a chain joins everything), and
 *      some list has both as answers of their own (Iceland and Ireland are both countries; "franc" and France, or
 *      "germane" and Germany, never answer one question, so there the guess stays: that is a slip of the finger).
 *      The names of EXTRA count as the same kind as every answer of a geography list.
 *   4. That prompt does not take the name already, exactly or as the same answer written another way (level A).
 * BY_HAND adds the few pairs these rules can't see.
 * curate.js apply works them out after the curated parts (they decide what a prompt knows) and writes them into
 * each list's rank line as q (a list with nothing curated gets a line with q alone). The page reads q only inside
 * guess(). No dependencies; nothing here is loaded by the browser.
 *
 *     node guard.js [--bank <dir>] [--report <file>]     what apply would write, per list (writes nothing else)
 */
'use strict';
const fs = require('fs'), path = require('path');
const game = require('./game.js');

const FAME_MIN = 500;
const EXTRA = ('north america;south america;central america;latin america;middle east;near east;far east;southeast asia;' +
  'east asia;south asia;central asia;west asia;west africa;east africa;north africa;southern africa;central africa;' +
  'sub saharan africa;scandinavia;caribbean;oceania;australasia;polynesia;melanesia;micronesia;antarctica;arctic;' +
  'eurasia;balkans;baltics;iberia;benelux;siberia;patagonia;sahel;sahara;europe;asia;africa;america;americas;' +
  'western europe;eastern europe;northern europe;southern europe;central europe;new england;midwest;deep south;' +
  'pacific northwest;great plains;kurdistan;the south;mainland china;british isles;united kingdom;great britain').split(';');

// Pairs the rules above can't find, seen in tests: a typed name that is a real thing, wrongly read as an answer one or
// two letters away. By list; the name is left to the "Did you mean" buttons there unless the question takes it exactly.
const BY_HAND = {
  sports: ['cat racing', 'bus racing', 'water boarding'],           // car racing, BMX racing, wakeboarding
  olympicsummer: ['horse racing'],                                  // the equestrian events
  y_sp_grass: ['basketball'],                                       // baseball
  y_sp_oldteam: ['indiana'],                                        // the Cleveland Indians
  allanimals: ['king tiger'],                                       // the king eider
  animatedfilms: ['frozen 3', 'moana 3', 'zootopia 3', 'inside out 3'], // the film before it (these aren't out)
  y_hawaii: ['hawaiian pie'],                                       // poke, the Hawaiian fish dish
  y_dairybrand: ['dairy', 'daily']                                  // the brand Daisy
};

function compute(g, opts) {
  opts = opts || {};
  const fameMin = opts.fameMin == null ? FAME_MIN : opts.fameMin;
  const sq = s => s.indexOf(' ') < 0 ? s : s.replace(/ /g, '');
  // ---- "the same thing": union of the spellings of every answer of every list
  const parent = new Map();
  const find = x => { let r = x; while (parent.has(r) && parent.get(r) !== r) r = parent.get(r); let y = x; while (y !== r) { const n = parent.get(y); parent.set(y, r); y = n; } return r; };
  const union = (a, b) => { if (!parent.has(a)) parent.set(a, a); if (!parent.has(b)) parent.set(b, b); const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
  // ---- the well-known names
  const known = new Set(EXTRA.map(g.norm).filter(Boolean));
  for (const L of g.lists) {
    let ents; try { ents = g.all(L); } catch (e) { continue; }
    for (const e of ents) {
      for (let i = 1; i < e.al.length; i++) union(e.al[0], e.al[i]);
      if (e.core || e.fm >= fameMin) for (const a of e.al) known.add(a);
    }
  }
  // ---- the answers each prompt may guess into (known(p)), as targets of the guess: every prompt of a list, and the
  // list with no filter (a Brawl prompt may use it so)
  const targets = new Map(); // squeezed spelling -> [[prompt, entry, spelling]]
  const canonT = new Map();  // canon(spelling) -> [[prompt, entry, spelling]]
  const byL = new Map(); for (const p of g.P) { if (!byL.has(p.L)) byL.set(p.L, []); byL.get(p.L).push(p); }
  for (const [L, ps] of byL) {
    if (L === '@words' || ps.every(p => p.words)) continue;
    const all = ps.filter(p => !p.words).concat(g.makePrompt({ q: '\u0001guard', L, f: '' }));
    for (const p of all) {
      let km; try { km = g.known(p); } catch (e) { continue; }
      for (const [a, e] of km) {
        for (const x of e.al) known.add(x);
        const b = sq(a); if (b.length < 5) continue;
        if (!targets.has(b)) targets.set(b, []); targets.get(b).push([p, e, a]);
        const c = g.canon(a); if (!canonT.has(c)) canonT.set(c, []); canonT.get(c).push([p, e, a]);
      }
    }
  }
  // ---- which lists have each name that matters (a well-known name or a target's spelling) as an answer
  const need = new Set(known); for (const hs of targets.values()) for (const [, e] of hs) for (const x of e.al) need.add(x);
  const inLists = new Map(); // name -> [list numbers]; word lists (rhymes, letter patterns, @words) say nothing of kind
  const wordList = new Set(); for (const L of g.lists) { const ps = g.promptsOf(L); if (L === '@words' || (ps.length && ps.every(p => p.words || p.cat === 'words'))) wordList.add(L); }
  g.lists.forEach((L, li) => {
    if (wordList.has(L)) return;
    let ents; try { ents = g.all(L); } catch (e) { return; }
    for (const e of ents) for (const a of e.al) if (need.has(a)) { const v = inLists.get(a); if (!v) inLists.set(a, [li]); else if (v[v.length - 1] !== li) v.push(li); }
  });
  const extra = new Set(EXTRA.map(g.norm)), geo = new Set(g.P.filter(p => p.cat === 'geo').map(p => p.L));
  // (the answer by its first spelling or by the spelling the name is near, not by every spelling it has: those
  // reach too far, Holland the Dutch name and Holland the town in Michigan)
  const sameKind = (n, e, a, L) => {
    if (extra.has(n)) return geo.has(L);
    const x = inLists.get(n); if (!x) return false;
    const y = new Set((inLists.get(e.n) || []).concat(inLists.get(a) || []));
    return x.some(li => y.has(li));
  };
  // ---- the same thing: one answer of one list has both names as spellings (never through a chain of lists: with a
  // million answers the chains join almost everything, Iceland - Icelandic - Icelandic horse - ... - Irish - Ireland)
  const ids = new Map(); let id = 0;
  for (const L of g.lists) { if (wordList.has(L)) continue; let ents; try { ents = g.all(L); } catch (e) { continue; }
    for (const e of ents) { id++; if (e.al.length > 1) for (const a of e.al) if (need.has(a)) { const v = ids.get(a); if (!v) ids.set(a, [id]); else v.push(id); } } }
  // but two answers of their own in the question's own list are never the same thing there, whatever another list says
  // (Frozen is no slip for Frozen 2 where the title needs a number, nor basketball for baseball)
  const whole = new Map(), own = (L, x) => { let m = whole.get(L); if (!m) whole.set(L, m = new Map(g.all(L).flatMap(e => e.al.map(a => [a, e.n])))); return m.get(x); };
  const apart = (L, n, e) => { const x = own(L, n), y = own(L, e.n); return x !== undefined && y !== undefined && x !== y; };
  const same = (x, y) => { if (x === y) return true; const v = ids.get(x), w = ids.get(y); if (!v || !w) return false; const s = new Set(v); return w.some(k => s.has(k)); };
  // ---- symmetric deletes over the targets: up to one letter out, two for targets of seven letters or more
  const del = new Map();
  const put = (k, b) => { let s = del.get(k); if (!s) del.set(k, s = new Set()); s.add(b); };
  const dels1 = s => { const o = new Set(); for (let i = 0; i < s.length; i++) o.add(s.slice(0, i) + s.slice(i + 1)); return o; };
  for (const b of targets.keys()) {
    put(b, b); const d1 = dels1(b);
    for (const x of d1) { put(x, b); if (b.length >= 7) for (const y of dels1(x)) put(y, b); }
  }
  // ---- each well-known name against them
  const out = new Map(); // list -> Map(name -> what it would have been read as)
  const tested = new Map(); // prompt + name -> the prompt takes the name itself (level A)
  const takes = (p, n) => {
    const k = p.q + '|' + p.L + '|' + p.f + '|' + n; if (tested.has(k)) return tested.get(k);
    const e = g.check(p, n), ok = !!e && (g.check.how === 'exact' || g.check.how === 'same');
    tested.set(k, ok); return ok;
  };
  const consider = (n, hits) => {
    for (const [p, e, a] of hits) {
      const m = out.get(p.L); if (m && m.has(n)) continue;
      if (!apart(p.L, n, e) && (same(n, e.n) || same(n, a))) continue;
      if (!sameKind(n, e, a, p.L)) continue;
      if (takes(p, n)) continue;
      if (!out.has(p.L)) out.set(p.L, new Map());
      out.get(p.L).set(n, e.raw + (p.b != null ? ' (#' + p.b + ' ' + p.q + ')' : ' (the list with no filter)'));
    }
  };
  // the answers guess() could turn a name into, handed to fn a group at a time
  const near = (n, fn) => {
    const s = sq(n); if (s.length < 5) return;
    const c = canonT.get(g.canon(n)); if (c) fn(c);
    const two = s.length >= 9 ? 2 : 1;
    const keys = new Set([s]); for (const x of dels1(s)) { keys.add(x); if (two === 2) for (const y of dels1(x)) keys.add(y); }
    const cand = new Set(); for (const k of keys) { const h = del.get(k); if (h) for (const b of h) cand.add(b); }
    for (const b of cand) {
      if (b === s || b[0] !== s[0] || b.length < 5 || Math.abs(b.length - s.length) > two) continue;
      if (g.dlev(s, b, two) > two) continue;
      fn(targets.get(b));
    }
  };
  for (const n of known) near(n, hits => consider(n, hits));
  // ---- lists of numbers (square numbers, primes, powers of two): one number in words is never a slip for another
  // ("eighty nine" is not 81), and most numbers are in no list, so rule 3 cannot see them
  const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  const inWords = (n, and) => n < 20 ? ONES[n] : n < 100 ? TENS[n / 10 | 0] + (n % 10 ? ' ' + ONES[n % 10] : '')
    : ONES[n / 100 | 0] + ' hundred' + (n % 100 ? (and ? ' and ' : ' ') + inWords(n % 100, and) : '');
  const numL = new Set(); for (const L of byL.keys()) { const ents = g.all(L); if (ents.length && ents.filter(e => /^[0-9 ]+$/.test(e.n)).length >= ents.length * 0.8) numL.add(L); }
  if (numL.size) for (let n = 0; n < 1000; n++) for (const w of new Set([inWords(n, false), inWords(n, true)])) near(w, hits => {
    for (const [p, e] of hits) {
      if (!numL.has(p.L) || takes(p, w)) continue;
      if (!out.has(p.L)) out.set(p.L, new Map());
      out.get(p.L).set(w, e.raw + ' (number words)');
    }
  });
  // ---- the pairs written in by hand
  for (const L in BY_HAND) {
    if (!byL.has(L)) continue;
    if (!out.has(L)) out.set(L, new Map());
    for (const x of BY_HAND[L]) if (!out.get(L).has(g.norm(x))) out.get(L).set(g.norm(x), '(by hand)');
  }
  for (const n of [...out.values()].flatMap(m => [...m.keys()])) if (/[;"\\|]/.test(n)) throw new Error('guard.js: a name with ; " \\ or | in it: ' + n);
  return out;
}
// The q of each list's rank line: its guard names, sorted, ';' between them.
const qOf = m => m && m.size ? [...m.keys()].sort().join(';') : '';

if (require.main === module) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const bank = opt('--bank') || path.join(__dirname, '..', 'bank');
  const g = game.load({ bank, articles: false }), t0 = Date.now(), out = compute(g);
  let n = 0, bytes = 0; for (const m of out.values()) { n += m.size; bytes += qOf(m).length; }
  console.log('guard: ' + n + ' names in ' + out.size + ' lists, ' + bytes + ' bytes of rank lines (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  const rep = opt('--report');
  if (rep) fs.writeFileSync(rep, [...out].sort((x, y) => x[0] < y[0] ? -1 : 1).map(([L, m]) => '== ' + L + ' (' + m.size + ')\n' + [...m].sort().map(([k, v]) => '  ' + k + '  ->  ' + v).join('\n')).join('\n') + '\n');
}
module.exports = { compute, qOf, FAME_MIN, EXTRA };
