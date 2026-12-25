/*
 * Builds Deepword's on-demand answer files (../bank/) from the hand-written bank (../prompts.js), the data fetch.js
 * and pageviews.js downloaded into cache/, and the curated files (curated/). Run from anywhere after those two:
 *     node build.js                  writes ../bank/ and prints a summary
 *     node build.js --out <dir>      writes the bank into another folder instead (nothing in ../bank/ is touched,
 *                                    and curated/SNAPSHOT.txt is written into <dir> too)
 *     node build.js --report         also writes cache/report.txt: each list's top, middle and bottom answers
 *     node build.js --try rivers ~13 builds just those lists and prints their size, what was added and a sample;
 *                                    writes nothing (for trying a feed)
 *     --curated <dir>                another copy of curated/ (for tests)
 *     --allow-missing                only with --out somewhere other than ../bank/: build anyway from what the
 *                                    cache has, and write what was missing into <dir>/NOT-FOR-SHIPPING.txt
 *
 * IT REFUSES TO RUN (exit 1, nothing written anywhere) when the cache is incomplete: a job in sources.js (or a
 * sources-<group>.js) that has not been downloaded, a file one of them needs (the GeoNames towns, the Linguabase
 * and word-frequency tables, ENABLE), no pageviews, Wikidata rows the safety scan has not seen, or a feed that
 * fails. Nothing is deleted first: the whole bank is built in memory and in a scratch folder beside the output, the
 * curated part is applied there (curate.js apply), and only then are the files moved in.
 *
 * WHAT IT WRITES (the formats are read by loadExt/fullEntries in ../index.html)
 *   bank/index.js              DW_EXT.index = { list: [file, answers, chunks] }   (chunks left out when 1)
 *   bank/<file>.js   the head  DW_EXT.add(list, answers, fame)
 *                              then, when the list has curated files, its DW_EXT.rank line (written by curate.js),
 *                              which also carries the guard names (q, guard.js) and, for a prompt with a feed of its
 *                              own (PROMPT_FEEDS below), that feed's answers as the prompt's fa
 *     answers  ';' between answers, '|' between spellings: every answer already in prompts.js (its first
 *              spelling, then any new spellings found for it), then the head's share of the answers from the data:
 *              every answer a curated file names and the 400 best known, best known first.
 *     fame     two base-36 characters per answer in `answers`, in order: how well known the answer is, "zz" (1295,
 *              the best known) .. "00"; "--" means no data. It may be shorter than `answers`: an answer past its
 *              end has no fame.
 *   bank/<file>.<k>.js   the tail, k = 2 .. chunks: DW_EXT.more&&DW_EXT.more(list, k, answers): every other
 *              answer, names only, best known first, in files of about 600 KB. (A tail that would be under 40 KB
 *              stays in the head instead: one request fewer.)
 *   The word list ('@words'): the head is the bank's own words' fame and the familiar dictionary words (Linguabase)
 *   with theirs; the tail is every other ENABLE word that passes the school-safe filter, no fame.
 *
 * MERGING a list's source answers (the hand-written list first, then its feed, in feed order). A source answer is
 * an answer already in the list, and only adds its names to it as spellings, when
 *   a  one of its names is a spelling of a hand-written answer (prompts.js, or a hand-checked ab() answer). For
 *      taxa, whose other names are folk names, only the name it is shown under counts, or another name its shown
 *      name ends in ("Giant panda", also called panda). A person is also the hand-written answer that is just
 *      their family name;
 *   b  the name it is shown under is already an answer or a spelling;
 *   c  that name is one stray plural (s, es), only spaces or hyphens, or the game's canon() (doubled letters, ph/f,
 *      our/or, ise/ize, ae/e, oe/e; five letters or more) away from an answer: the hand-written one wins, and
 *      of two answers from the data the better known one gives the name that is shown;
 *   d  one of its other names is what an answer from the data is shown under (or the other way round), and the
 *      two are not different Wikidata items: "Frankfurt", also called Frankfurt am Main, is GeoNames' "Frankfurt
 *      am Main"; the Chu River is not the Pearl River just because "Chu River" is also an old name for the Pearl.
 * Otherwise it is a new answer, shown under its best-known name: the English Wikipedia title when a source has one
 * (fromRow puts it first), else the first source's first name. Other names are added afterwards, each only if no
 * answer has it, it is not a stray plural or a space away from a different answer's spelling (the game would
 * read it as that answer) and it is not a stray plural of one of the answer's own spellings (the game reads it as
 * the answer anyway). Every name goes through the school-safe filter (blocklist.js) again whatever the feed
 * did. So no list ends up with two answers one stray plural apart unless prompts.js itself has them
 * (check-scores.js, check 8).
 *
 * FAME of an answer, inside its list: a weighted mean of whichever of these it has, each turned into a
 * percentile within the list (1 = best known):
 *   English Wikipedia pageviews (median day of the last 60)  weight 3
 *   hand-written commonness weight in prompts.js or Abyssal   weight 2  (what people say first, which views miss)
 *   Linguabase familiarity of the name (plain words)          weight 2
 *   Wikidata sitelinks (how many Wikipedias have it)          weight 1
 *   population (places, from GeoNames)                        weight 2
 * The curated files, not fame, decide what people say (see said() in ../index.html); fame orders the hand-written
 * answers where a list is not curated yet, picks the head's 400, and is what `curate.js show` lists by.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const HERE = __dirname, CACHE = path.join(HERE, 'cache'), BANKDIR = path.join(HERE, '..', 'bank');
const { blocked: blockedRaw } = require('./blocklist.js');
const game = require('./game.js');
const MAIN = require.main === module, argv = MAIN ? process.argv.slice(2) : [];
const flag = n => argv.includes(n);
const optv = n => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const OUT = optv('--out') ? path.resolve(optv('--out')) : BANKDIR, CURATED = optv('--curated') ? path.resolve(optv('--curated')) : path.join(HERE, 'curated');
const REPORT = flag('--report'), ALLOW = flag('--allow-missing');
const TRY = (() => { const i = argv.indexOf('--try'); if (i < 0) return null; const ks = []; for (let j = i + 1; j < argv.length && !argv[j].startsWith('--'); j++) ks.push(argv[j]); return ks; })();
const HEAD_BEST = 400, CHUNK = 600 * 1024, SMALL_TAIL = 40 * 1024;
const fmt = n => Number(n).toLocaleString('en-US');

// ------------------------------------------------------------------ the game's own normalising and folding
// (game.js runs the answers-and-scoring region of ../index.html, so a spelling is the same thing here and there)
const G = game.load({ files: 'none' });
const norm = G.norm, canon = G.canon, BANK = G.BANK;
function parseList(str) {
  const out = [], seen = new Map();
  for (const tok of String(str || '').split(';')) {
    const t = tok.trim(); if (!t) continue;
    const i = t.lastIndexOf(':'); let w = 3, names = t, explicit = false;
    if (i > 0 && /^[1-5]$/.test(t.slice(i + 1))) { w = +t.slice(i + 1); names = t.slice(0, i); explicit = true; }
    const raws = names.split('|').map(x => x.trim()).filter(Boolean);
    const al = raws.map(norm).filter(Boolean); if (!al.length) continue;
    const had = seen.get(al[0]);
    if (had) { for (let k = 0; k < al.length; k++) if (had.al.indexOf(al[k]) < 0) { had.al.push(al[k]); had.raws.push(raws[k]); } continue; }
    const e = { n: al[0], al, raws, w: explicit ? w : null, raw: raws[0], core: true }; seen.set(al[0], e); out.push(e);
  }
  return out;
}
const BLK = new Map(); // the school-safe filter, remembered (the same town is offered to many lists)
// the innocent names the rules catch (Rio Negro, cockatiel, Emily Dickinson) are kept: check-safe.js's ALLOW
const { ALLOW: SAFE_NAMES } = require('./check-safe.js');
const blocked = (n, hand) => { if (SAFE_NAMES.has(n)) return false; const k = (hand ? '1' : '0') + n; let v = BLK.get(k); if (v === undefined) { v = blockedRaw(n, hand); BLK.set(k, v); } return v; };

// ------------------------------------------------------------------ inputs
// problems: the cache is incomplete, so there is no build. notes: worth a look, but not a reason to stop.
const problems = [], notes = [];
const miss = s => { if (problems.indexOf(s) < 0) problems.push(s); };
const note = s => { if (notes.indexOf(s) < 0) notes.push(s); };
const cacheFile = f => path.join(CACHE, f), inCache = f => fs.existsSync(cacheFile(f));
const JSONC = new Map();
const cache = id => { if (JSONC.has(id)) return JSONC.get(id); const d = inCache(id + '.json') ? JSON.parse(fs.readFileSync(cacheFile(id + '.json'), 'utf8')) : null; JSONC.set(id, d); return d; };
const SRC = require('./sources.js');
for (const j of SRC.jobs) {
  if (!inCache(j.id + '.json')) miss('not downloaded: ' + j.id + ' (node tools/fetch.js ' + j.id + ')');
  else if (j.file && !inCache(j.file)) miss('cache/' + j.file + ' is gone (node tools/fetch.js ' + j.id + ' --force)');
}
// pageviews*.json from pageviews.js (several runs can share the work); 0 means no data came back, not no readers
const PV = {};
for (const f of fs.existsSync(CACHE) ? fs.readdirSync(CACHE) : []) if (/^pageviews.*\.json$/.test(f)) { const d = JSON.parse(fs.readFileSync(cacheFile(f), 'utf8')); for (const k in d) if (d[k] > 0) PV[k] = d[k]; }
if (!Object.keys(PV).length) miss('no English Wikipedia pageviews (node tools/pageviews.js)');
const pvOf = t => t && PV[t] != null ? PV[t] : null;

// Linguabase familiarity (0-1) by normalised word or phrase, and Google Books ranks
const FAM = new Map(), LBW = [];
{
  const f = cacheFile('lb_vocab_core.tsv.gz');
  if (fs.existsSync(f)) {
    const lines = zlib.gunzipSync(fs.readFileSync(f)).toString('utf8').split('\n');
    for (let i = 1; i < lines.length; i++) {
      const c = lines[i].split('\t'); if (c.length < 3) continue;
      const n = norm(c[0]), s = c[1] === '' ? null : +c[1]; if (!n || s == null) continue;
      if (!FAM.has(n) || FAM.get(n) < s) FAM.set(n, s);
      if (/^[a-z]{3,15}$/.test(c[0])) LBW.push([c[0], s]);
    }
  } else miss('cache/lb_vocab_core.tsv.gz, the Linguabase vocabulary (node tools/fetch.js linguabase)');
}
const GW = new Map();
{
  const f = cacheFile('gw.txt');
  if (fs.existsSync(f)) for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = /^(\d+)\s+(\S+)/.exec(line); if (m && !GW.has(m[2])) GW.set(m[2], +m[1]);
  } else miss('cache/gw.txt, the word frequencies (node tools/fetch.js gwordlist)');
}
const famOf = names => { let b = null; for (const n of names) { const v = FAM.get(n); if (v != null && (b == null || v > b)) b = v; } return b; };

// ------------------------------------------------------------------ cleaning names from Wikidata
// A name whose bracket was cut away can end in a dash or an open bracket ("Moydite-(Y)"): that end goes too.
const clean = s => String(s || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[;:|]/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/^([^-].{3,}?)[-–,_[(]+$/, (m, n) => (/ -/.test(n) ? m : n));
const looksLikeId = s => /^Q\d+$/.test(s) || /^[A-Z]{2,5}\d/.test(s);
// [shown, spelling, ...] from a label and a '|'-separated string of other names. opts: maxAlts the most names kept,
// the shown one included (10); digits: keep spellings with three or more digits in a row; hand: hand-checked names
// (the SOFT blocklist words are allowed); labels: how many of the first names are full names, not aliases (1)
function namesOf(label, alts, opts) {
  opts = opts || {};
  const out = [], seen = new Set(), max = opts.maxAlts || 10;
  const push = (s, isLabel, first) => {
    s = clean(s); if (!s || s.length > 48 || looksLikeId(s)) return;
    const n = norm(s); if (!n || seen.has(n)) return;
    if (!isLabel && (n.replace(/ /g, '').length < 3 || /^\d+$/.test(n))) return; // no 2-letter codes as spellings
    if (!opts.digits && /\d{3,}/.test(n) && !isLabel) return;
    if (blocked(n, opts.hand)) { if (first) out.blocked = true; return; }
    seen.add(n); out.push(s);
  };
  push(label, true, true);
  let k = 1;
  for (const a of String(alts || '').split('|')) { if (out.length >= max) break; push(a, k < (opts.labels || 1), false); k++; }
  return out;
}
const enTitle = r => { if (!r.en) return null; try { return decodeURIComponent(String(r.en).replace('https://en.wikipedia.org/wiki/', '')).replace(/_/g, ' '); } catch (e) { return null; } };
// Safety scan (fetch.js safety): drop items Wikidata flags (adult occupation or genre, hate group, neo-Nazi,
// criminal conviction) or whose English description says they are mainly known for something a school game
// shouldn't ask about. DROPPED counts what this took out of each list, for the report. A row the scan has not
// seen (downloaded after it ran) makes the cache incomplete: run `node tools/fetch.js safety --force`.
const SAFETY = cache('safety') || {}, UNSCANNED = new Set();
const UNSAFE_DESC = /\b(porn\w*|adult (film|video|entertainment|model|actress|actor)|erotic\w*|sex (worker|offender|symbol|scandal)|murder(er|ers|ess)?|serial killer|criminal|convicted|fraudster|con artist|swindler|terroris[mt]\w*|nazi\w*|neo-nazi|white supremac\w*|ku klux|gangster|mobster|mafi\w*|drug (lord|trafficker|dealer)|cartel|assassin\w*|rapist|child (abuse|molest)\w*|p(a)?edophil\w*|cult leader|mass shooter|spree killer|kidnapp\w*|war criminal|hate group|stripper|onlyfans|camgirl|glamour model|playboy|penthouse pet|disgraced)\b/i;
let CUR = '', DROPPED = {};
// checked by hand and kept: a US president (the prompt asks for every one), an anti-Nazi physicist, and two holidays
// marking the end of the war in Europe
const KEEP = new Set(['Donald Trump', 'Max von Laue', 'Victory in Europe Day', 'Liberation Day']);
const unsafe = (q, label) => { const x = q && SAFETY[q]; return !!x && !KEEP.has(label) && (x.f.length > 0 || UNSAFE_DESC.test(x.d)); };
// One Wikidata row as a source answer {names: [shown, spellings...], sl, pv, pop, q, title}, or null. The English
// Wikipedia title goes first when the row has one (the name most people know the thing by: "Chimpanzee", not
// "common chimpanzee"), then the label, then the aliases. A title that only adds where a place is ("Paris, Texas")
// stays a spelling behind the label.
const NOT_A_NAME = /^(Lists? of|Outline of|Index of|Timeline of|History of|Glossary of) /;
function fromRow(r, opts) {
  if (!r || !r.label) return null;
  if (unsafe(r.item, r.label)) { DROPPED[CUR] = (DROPPED[CUR] || 0) + 1; return null; }
  if (r.item && /^Q\d+$/.test(r.item) && !(r.item in SAFETY)) UNSCANNED.add(r.item);
  const t = enTitle(r), ct = t && !NOT_A_NAME.test(t) ? clean(t) : '';
  let names, title = false;
  if (ct && norm(ct)) {
    const comma = ct.indexOf(', '), o = Object.assign({}, opts, { labels: 2 });
    if (comma > 0 && norm(ct.slice(0, comma)) === norm(clean(r.label))) names = namesOf(r.label, ct + '|' + (r.alts || ''), o);
    else names = namesOf(ct, r.label + '|' + (r.alts || ''), o);
    title = !names.blocked && names.length > 0;
  }
  if (!title) names = namesOf(r.label, r.alts, opts);
  if (!names.length || names.blocked) return null;
  const e = { names, sl: +r.sl || 0, pv: pvOf(t), pop: r.pop ? +r.pop : null, q: r.item };
  if (title) e.title = true;
  return e;
}
const rows = id => {
  const d = cache(id); if (Array.isArray(d)) return d;
  miss(SRC.jobs.some(j => j.id === id) ? 'not downloaded: ' + id + ' (node tools/fetch.js ' + id + ')' : 'a feed reads cache/' + id + '.json, which no job in sources.js or a sources-<group>.js downloads');
  return [];
};
const has = (field, q) => String(field || '').replace(/http:\/\/www\.wikidata\.org\/entity\//g, '').split('|').indexOf(q) >= 0;
// A source answer made by hand in a feed: entry('Yalu River', ['Yalu', 'Amnok'], { sl: 60 }); null when its shown
// name fails the school-safe filter.
function entry(shown, spellings, extra) {
  extra = extra || {};
  const names = namesOf(shown, (spellings || []).join('|'), { maxAlts: 16, digits: true, hand: !!extra.hand, labels: 1 });
  if (!names.length || names.blocked) return null;
  const e = { names };
  for (const k of ['sl', 'pv', 'pop', 'q', 'w', 'hand', 'last', 'title']) if (extra[k] != null) e[k] = extra[k];
  return e;
}

// ------------------------------------------------------------------ taxa (wild animals and plants) from the parent chains
// cache/taxa.json: parent (item -> parent taxon), names (item -> its common names, best first: the Wikipedia title
// when it is a common name, the label, then the rest), sl, label, rank, en (Wikipedia title), tn (scientific name),
// grp (1 for a name that is not one taxon: "whale", "monkey").
const TAXA = cache('taxa');
const ANC = new Map();
function ancestors(q) {
  if (ANC.has(q)) return ANC.get(q);
  const out = new Set(); let p = TAXA.parent[q], guard = 0;
  while (p && guard++ < 80) { if (ANC.has(p)) { for (const a of ANC.get(p)) out.add(a); out.add(p); break; } out.add(p); p = TAXA.parent[p]; }
  ANC.set(q, out); return out;
}
const RANK_LOW = new Set(['Q7432', 'Q34740', 'Q68947']); // species, genus, subspecies
const GENERIC = /\b(family|order|genus|subfamily|tribe|class|allies|group|complex|clade|species|superfamily|infraorder|and)\b|-like\b/;
// taxa(under, opts): every named taxon at or below one of the ids in `under`. opts: minSl least sitelinks (12);
// ranks 'low' (the default: species, genus, subspecies, and taxa whose rank the cache does not hold, which are the
// little-known ones; no groups), 'all' (any rank, and the groups: "ant", "shark", "tardigrade", "whale") or an array
// of rank ids; not: ids whose branches are left out; latin: the scientific label first (fossil genera); maxAlts.
function taxa(under, opts) {
  opts = opts || {};
  if (!TAXA) { miss('not downloaded: taxa (node tools/fetch.js taxa)'); return []; }
  const out = [], minSl = opts.minSl == null ? 12 : opts.minSl, ranks = opts.ranks || 'low', set = Array.isArray(ranks) ? new Set(ranks) : null;
  const grp = TAXA.grp || {};
  for (const q in TAXA.sl) {
    if ((TAXA.sl[q] || 0) < minSl) continue;
    const rank = TAXA.rank[q];
    if (set ? !set.has(rank) : ranks === 'all' ? false : grp[q] || (rank ? !RANK_LOW.has(rank) : false)) continue;
    const anc = ancestors(q); if (!under.some(c => anc.has(c) || q === c)) continue;
    if (opts.not && opts.not.some(c => anc.has(c) || q === c)) continue;
    let names = (TAXA.names[q] || []).map(clean).filter(n => n && !GENERIC.test(n.toLowerCase()));
    if (opts.latin && TAXA.label[q]) names.unshift(TAXA.label[q]); // fossil genera: the scientific name is the name
    names = names.filter(n => n.split(' ').length <= 4);
    if (!names.length) continue;
    const nm = namesOf(names[0], names.slice(1).join('|'), { maxAlts: opts.maxAlts }); if (!nm.length || nm.blocked) continue;
    const t = TAXA.en[q], e = { names: nm, sl: TAXA.sl[q], pv: pvOf(t), q, weak: true };
    if (t && norm(clean(t)) === norm(nm[0])) e.title = true;
    out.push(e);
  }
  return out;
}
// Animal classes and groups (QIDs from Wikidata, each checked against the parent chains in cache/taxa.json). A value
// may be several ids: Wikidata hangs some groups off more than one parent (the marsupial orders sit straight under
// Mammalia, not under Marsupialia), and some have no single taxon (rays, pinnipeds). tools/sources-nature.js has the
// fuller table its feeds use (and those feeds replace the ones below that read this one).
const T = {
  animals: 'Q729', mammals: 'Q7377', birds: 'Q5113', reptiles: 'Q10811', amphibians: 'Q10908', insects: 'Q1390',
  arachnids: 'Q1358', crustaceans: 'Q25364', molluscs: 'Q25326', rayfinned: 'Q127282', cartilaginous: 'Q25371',
  dinosaurs: 'Q430', pterosaurs: 'Q179204', lepidoptera: 'Q28319', beetles: 'Q22671', rodents: 'Q10850', primates: 'Q7380',
  marsupials: ['Q25336', 'Q26332', 'Q6584653', 'Q213333', 'Q244587', 'Q14196619', 'Q9763859', 'Q13411128'],
  felids: 'Q25265', canids: 'Q25324', bears: 'Q11788', cetaceans: 'Q160', sharks: 'Q7372',
  rays: ['Q6495741', 'Q25366201', 'Q6496983'],                     // Batomorphi, Rhinopristiformes, Rajiformes
  snakes: ['Q25537662', 'Q16986904', 'Q2102'],                     // Serpentes, Ophidia, the group "snake"
  turtles: 'Q223044', squamates: ['Q122422', 'Q15879'],            // Testudines; Squamata, and Lacertilia (lizards: squamates minus snakes)
  artiodactyls: 'Q25329', perissodactyls: 'Q25374', cnidaria: 'Q25441', echinoderms: 'Q44631', cephalopods: 'Q128257',
  pinnipeds: ['Q30263', 'Q25587', 'Q26700', 'Q2292156'],           // Pinnipedia, Phocidae, Otariidae, Odobenidae
  sirenia: 'Q25431', spiders: 'Q1357', scorpions: 'Q19125', plants: 'Q756', flowering: 'Q25314'
};
const tx = (...ks) => [].concat(...ks.map(k => { if (!T[k]) throw new Error('tx: no taxon called "' + k + '" in T'); return T[k]; }));

// ------------------------------------------------------------------ places (GeoNames, CC BY 4.0)
// towns of 1,000+ people (cities1000.txt, when a sources file has the geonames1000 job) or of 5,000+ (cities5000.txt)
const COUNTRY_CONT = {}; // Wikidata country QID -> continent QIDs (for the country lists)
for (const r of rows('countries')) COUNTRY_CONT[r.item] = String(r.conts || '');
const CONT = { africa: 'Q15', europe: 'Q46', asia: 'Q48', na: 'Q49', sa: 'Q18', oceania: 'Q55643', oceania2: 'Q538' };
const ISO_CONT = {}; // ISO country code -> GeoNames continent code (AF AS EU NA OC SA AN)
{
  const f = cacheFile('countryInfo.txt');
  if (fs.existsSync(f)) for (const line of fs.readFileSync(f, 'utf8').split('\n')) { if (line[0] === '#') continue; const c = line.split('\t'); if (c.length > 8) ISO_CONT[c[0]] = c[8]; }
  else miss('cache/countryInfo.txt (GeoNames: https://download.geonames.org/export/dump/countryInfo.txt)');
}
const CITIES = [];
{
  const want = SRC.jobs.some(j => j.id === 'geonames1000') ? 'cities1000.txt' : 'cities5000.txt';
  if (!inCache(want)) miss('cache/' + want + ' (unzip cache/' + want.replace('.txt', '.zip') + ' there)');
  const f = cacheFile(inCache(want) ? want : 'cities5000.txt');
  if (fs.existsSync(f)) for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const c = line.split('\t'); if (c.length < 15 || c[6] !== 'P' || /^PPL[XHQWZ]|^PPLCH/.test(c[7])) continue; // not parts of towns or lost places
    const name = c[1], pop = +c[14] || 0;
    // other names: only ones written in Latin letters that start with a capital (English and local spellings,
    // not every language's transliteration), at most four
    const alts = [];
    for (const a of String(c[3] || '').split(',')) {
      if (alts.length >= 4) break;
      if (!/^[A-Z][A-Za-zÀ-ɏ' .-]{3,29}$/.test(a) || norm(a) === norm(name)) continue;
      alts.push(a);
    }
    CITIES.push({ label: name, alts: [c[2]].concat(alts).join('|'), pop, cc: c[8], a1: c[10] });
  }
}
const cityEntry = r => { const names = namesOf(r.label, r.alts, { maxAlts: 4 }); if (!names.length || names.blocked) return null; return { names, pop: r.pop }; };
const placesWhere = fn => CITIES.filter(fn).map(cityEntry).filter(Boolean);
const inCont = (cc, ...ks) => ks.includes(ISO_CONT[cc]);
const SEASIA = ['TH', 'VN', 'ID', 'PH', 'MY', 'SG', 'KH', 'LA', 'MM', 'BN', 'TL'];
const MIDEAST = ['TR', 'IR', 'IQ', 'SA', 'AE', 'IL', 'JO', 'LB', 'SY', 'KW', 'QA', 'BH', 'OM', 'YE', 'EG', 'PS'];
const EASTEU = ['PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'UA', 'BY', 'RS', 'HR', 'SI', 'BA', 'LT', 'LV', 'EE', 'MD', 'MK', 'AL', 'ME', 'XK'];

// ------------------------------------------------------------------ people: last names as extra spellings
function people(id, fn) {
  const rs = rows(id), out = [], keep = typeof fn === 'function' ? fn : null;
  for (const r of rs) {
    if (keep && !keep(r)) continue;
    const e = fromRow(r); if (!e) continue;
    if (r.fam) { const f = clean(r.fam); if (f && norm(f).length >= 4 && !blocked(norm(f))) e.last = f; }
    out.push(e);
  }
  return out;
}
const things = (id, fn, opts) => { const keep = typeof fn === 'function' ? fn : null; return rows(id).filter(r => !keep || keep(r)).map(r => fromRow(r, opts)).filter(Boolean); };
const R = { esrbM: ['Q14864331', 'Q14864332'], pegi18: ['Q14915517'], mpaR: ['Q18665344', 'Q18665349'] }; // ESRB Mature 17+ and Adults Only, PEGI 18, MPA R and NC-17
const okGame = r => !R.esrbM.some(q => has(r.esrbs, q)) && !R.pegi18.some(q => has(r.pegis, q));
const okFilm = r => !R.mpaR.some(q => has(r.mpas, q));
const ANIMATED = ['Q202866', 'Q581714', 'Q29168811', 'Q17013749'];

// ------------------------------------------------------------------ Abyssal (archived): its hand-written prompts
const ABYSSAL = (() => {
  const f = path.join(HERE, '..', '..', 'abyssal', 'index.html');
  const html = fs.readFileSync(f, 'utf8');
  const a = html.indexOf('/* ---------- Tiers ---------- */'), b = html.indexOf('/* ---------- Dates, seeding, storage ---------- */');
  const c = { }; vm.createContext(c); vm.runInContext(html.slice(a, b) + ';globalThis.OUT={PROMPTS,PACKS};', c);
  const all = c.OUT.PROMPTS.slice(); for (const id in c.OUT.PACKS) for (const p of c.OUT.PACKS[id].prompts) all.push(p);
  const byQ = {};
  for (const p of all) {
    const out = [], W = [5, 4, 3, 2, 1];
    (p.t || []).forEach((g, gi) => String(g || '').split('|').forEach(e => {
      e = e.trim(); if (!e || e.endsWith('?')) return;
      const al = e.split('/').map(clean).filter(Boolean); if (!al.length) return;
      const extra = [];
      if (p.strip) for (const s of p.strip.slice(0, 2)) if (!/'| /.test(s)) extra.push(al[0] + ' ' + s);
      const names = namesOf(al[0], al.slice(1).concat(extra).join('|'), { maxAlts: 8, digits: true, hand: true }); if (!names.length || names.blocked) return;
      out.push({ names, w: W[gi] || 1, hand: true });
    }));
    byQ[p.q] = out;
  }
  return byQ;
})();
const ab = q => { if (!ABYSSAL[q]) { note('no Abyssal prompt "' + q + '"'); return []; } return ABYSSAL[q]; };

// ------------------------------------------------------------------ Linguabase categories (CC0): plain things
// Only the members in Linguabase's core vocabulary (members_core), for lists Wikidata doesn't cover well.
const LBCAT = new Map();
{
  const f = cacheFile('lb_categories.tsv.gz');
  if (fs.existsSync(f)) {
    const lines = zlib.gunzipSync(fs.readFileSync(f)).toString('utf8').split('\n');
    for (let i = 1; i < lines.length; i++) { const c = lines[i].split('\t'); if (c.length > 4 && c[3]) LBCAT.set(c[0].toLowerCase(), c[3]); }
  } else miss('cache/lb_categories.tsv.gz, the Linguabase categories (see SOURCES.md)');
}
const lb = (...cats) => {
  const out = [];
  for (const cat of cats) {
    const m = LBCAT.get(String(cat).toLowerCase()); if (!m) { if (LBCAT.size) note('no Linguabase category "' + cat + '"'); continue; }
    for (const w of m.split(', ')) { const names = namesOf(w, ''); if (names.length && !names.blocked) out.push({ names }); }
  }
  return out;
};

// Abyssal's "-ology" list is fields of study of every kind; these are not sciences ("Name a branch of science",
// "Name a science that ends in -ology"): beliefs and pseudosciences, religion and philosophy, hobbies, and words that
// are not fields at all. Studies of a real subject stay, however small (vexillology, gelotology).
const NOT_SCIENCE = new RegExp('^(' + ('technology mythology astrology numerology phrenology graphology chirology parapsychology cryptozoology ' +
  'ufology scientology futurology symbology theology ideology terminology methodology eschatology soteriology christology hagiology ' +
  'demonology angelology mariology patrology ecclesiology pneumatology missiology hymnology liturgiology teleology deontology ' +
  'epistemology ontology phenomenology axiology noology pantology doxology tautology homology typology mixology deltiology ' +
  'campanology pogonology philematology kremlinology').split(' ').join('|') + ')$');

// ------------------------------------------------------------------ which data feeds which list (FEEDS)
// HOW A FEED IS WRITTEN (the same text is in the scratch file FEEDS_FORMAT.md the data agents worked from)
//   FEEDS[key] is a function with no arguments that returns an array of SOURCE ANSWERS for one list.
//   key      a list name in prompts.js (rivers, allanimals, ab_knots), or '~<index>' for a prompt whose answers are
//            written inline (its place in BANK.prompts, e.g. '~13'). A key no prompt uses is skipped and listed
//            under "feeds for lists no prompt uses".
//   A source answer is
//     { names: ['Shown Name', 'other spelling', ...],   required; raw text, the first is the name shown
//       sl: 87, pv: 1200, pop: 500000,                  optional fame signals: sitelinks, pageviews a day, population
//       q: 'Q123',                                      optional Wikidata id
//       title: true,                                    names[0] is the English Wikipedia title (the best-known name)
//       last: 'Lincoln',                                optional family name (people)
//       weak: true,                                     its other names are folk names (taxa): see MERGING, a
//       hand: true, w: 4 }                              hand-checked, with its 1-5 commonness weight (5 = said first)
//   The helpers below make them: things(id, rowFilter, opts) and people(id, rowFilter) from a job's rows,
//   taxa(under, opts), placesWhere(fn), ab(question), lb(...categories), fromRow(row, opts),
//   entry(shown, spellings, extra); opts: maxAlts (10), digits, hand. Order a feed best source first (ab(...) before
//   things(...)); do not de-duplicate or sort: buildList does the merging (see the top of this file).
//   IN A tools/sources-<group>.js FILE, module.exports = (helpers) => ({ jobs: [...], feeds: { '<key>': <feed> } }),
//   a feed is either
//     a string, the body of a function: compiled once with new Function(...HNAMES, body) and called with the helpers
//       in HELP (below) as plain names, so it ends in `return [...]`:
//           feeds.rivers = "return ab('a river').concat(things('rivers'), things('rivers10'));"
//     or a function of one argument, the same helpers as one object:
//           feeds.rivers = h => h.ab('a river').concat(h.things('rivers'), h.things('rivers10'));
//   It REPLACES the entry of the same key in FEEDS here; base() inside it returns what the replaced feed returns
//   ([] when there was none), so "return base().concat(things('volcanoes_gvp'));" adds to it. Files are read in
//   alphabetical order: a later file wins, and its base() is the earlier file's feed. The Linguabase members in
//   LBFEEDS are added on top of whatever the feed returns. A feed that does not compile, throws, or returns
//   something that is not an array of source answers stops the build (exit 1, nothing written).
//   Try one without writing anything: node tools/build.js --try rivers allanimals
const FEEDS = {
  countries: () => things('countries'),
  africa: () => ab('a country in Africa').concat(things('countries', r => has(r.conts, CONT.africa))),
  europe: () => things('countries', r => has(r.conts, CONT.europe)),
  asia: () => things('countries', r => has(r.conts, CONT.asia)),
  americas: () => things('countries', r => has(r.conts, CONT.na) || has(r.conts, CONT.sa)),
  southamerica: () => things('countries', r => has(r.conts, CONT.sa)),
  oceania: () => things('countries', r => has(r.conts, CONT.oceania) || has(r.conts, CONT.oceania2)),
  landlocked: () => ab('a landlocked country'),
  capitals: () => ab('a European capital city').concat(ab('a capital city in Asia')),
  usstatecaps: () => ab('a U.S. state capital'),
  cities: () => placesWhere(r => r.pop >= 500000),
  uscities: () => placesWhere(r => r.cc === 'US' && r.pop >= 25000),
  '~13': () => placesWhere(r => r.cc === 'US' && r.a1 === 'TX'),
  '~14': () => placesWhere(r => r.cc === 'US' && r.a1 === 'CA'),
  '~15': () => placesWhere(r => r.cc === 'US' && r.a1 === 'FL'),
  ukcities: () => placesWhere(r => r.cc === 'GB' && r.pop >= 10000),
  eucities: () => placesWhere(r => inCont(r.cc, 'EU') && r.pop >= 50000),
  asiacities: () => placesWhere(r => inCont(r.cc, 'AS') && r.pop >= 200000),
  '~19': () => placesWhere(r => r.cc === 'IT' && r.pop >= 10000),
  aussie: () => placesWhere(r => r.cc === 'AU'),
  '~21': () => placesWhere(r => r.cc === 'CA'),
  cities_india: () => placesWhere(r => r.cc === 'IN' && r.pop >= 50000),
  cities_china: () => placesWhere(r => r.cc === 'CN' && r.pop >= 100000),
  cities_japan: () => placesWhere(r => r.cc === 'JP' && r.pop >= 20000),
  cities_seasia: () => placesWhere(r => SEASIA.includes(r.cc) && r.pop >= 50000),
  cities_mideast: () => placesWhere(r => MIDEAST.includes(r.cc) && r.pop >= 50000),
  cities_germany: () => placesWhere(r => r.cc === 'DE' && r.pop >= 10000),
  cities_france: () => placesWhere(r => r.cc === 'FR' && r.pop >= 10000),
  cities_spain: () => placesWhere(r => r.cc === 'ES' && r.pop >= 10000),
  cities_nordic: () => placesWhere(r => ['SE', 'FI', 'NO', 'DK', 'IS'].includes(r.cc)),
  cities_benelux: () => placesWhere(r => ['NL', 'BE', 'LU'].includes(r.cc)),
  cities_alpine: () => placesWhere(r => ['CH', 'AT'].includes(r.cc)),
  cities_easteurope: () => placesWhere(r => EASTEU.includes(r.cc) && r.pop >= 20000),
  cities_ireland: () => placesWhere(r => r.cc === 'IE' || (r.cc === 'GB' && r.a1 === 'NIR')),
  cities_africa: () => placesWhere(r => inCont(r.cc, 'AF') && r.pop >= 50000),
  cities_southamerica: () => placesWhere(r => inCont(r.cc, 'SA') && r.pop >= 50000),
  cities_brazil: () => placesWhere(r => r.cc === 'BR' && r.pop >= 30000),
  cities_mexico: () => placesWhere(r => r.cc === 'MX' && r.pop >= 20000),
  cities_russia: () => placesWhere(r => r.cc === 'RU' && r.pop >= 30000),
  cities_nz: () => placesWhere(r => r.cc === 'NZ'),
  rivers: () => ab('a river').concat(things('rivers')),
  mountains: () => ab('a mountain or volcano').concat(things('mountains'), things('volcanoes')),
  ranges: () => things('ranges'),
  volcanoes: () => things('volcanoes'),
  lakes: () => things('lakes'),
  islands: () => ab('an island').concat(things('islands')),
  deserts: () => things('deserts'),
  languages: () => ab('a language').concat(things('languages')),
  currencies: () => ab('a currency').concat(things('currencies')),
  oceans: () => things('seas'),
  nationalparks: () => things('nationalparks'),
  // animals
  animals: () => taxa(tx('animals')),
  allanimals: () => taxa(tx('animals')),
  birds: () => ab('a bird').concat(taxa(tx('birds'))),
  sea: () => ab('a sea creature').concat(taxa(tx('sharks', 'rays', 'cetaceans', 'cephalopods', 'cnidaria', 'echinoderms', 'pinnipeds', 'sirenia'))),
  fish: () => taxa(tx('rayfinned', 'cartilaginous')),
  reptiles: () => taxa(tx('reptiles'), { not: tx('birds', 'dinosaurs') }),
  amphibians: () => taxa(tx('amphibians')),
  insects: () => taxa(tx('insects')),
  dogs: () => ab('a dog breed').concat(things('dogs')),
  cats: () => ab('a cat breed').concat(things('cats')),
  bigcats: () => taxa(tx('felids')),
  dinos: () => ab('a dinosaur').concat(taxa(tx('dinosaurs', 'pterosaurs'), { not: tx('birds'), latin: true })),
  lizards: () => taxa(tx('squamates'), { not: tx('snakes') }),
  turtles: () => taxa(tx('turtles')),
  spiders: () => taxa(tx('arachnids')),
  butterflies_moths: () => taxa(tx('lepidoptera')),
  beetles: () => taxa(tx('beetles')),
  crustaceans: () => taxa(tx('crustaceans')),
  molluscs: () => taxa(tx('molluscs')),
  rodents: () => taxa(tx('rodents')),
  primates: () => taxa(tx('primates')),
  marsupials: () => taxa(tx('marsupials')),
  hoofed: () => taxa(tx('artiodactyls', 'perissodactyls'), { not: tx('cetaceans') }),
  wilddogs: () => taxa(tx('canids')),
  bears: () => taxa(tx('bears')),
  sharks_rays: () => taxa(tx('sharks', 'rays')),
  cetaceans: () => taxa(tx('cetaceans')),
  '~68': () => taxa(tx('sharks')),
  '~69': () => taxa(tx('cetaceans')),
  // food
  cheeses: () => ab('a cheese').concat(things('cheeses')),
  breads: () => ab('a type of bread').concat(things('breads')),
  pasta: () => ab('a pasta shape').concat(things('pasta')),
  desserts: () => things('desserts'),
  '~134': () => things('soups'),
  '~138': () => ab('a sauce').concat(things('sauces')),
  '~135': () => things('desserts', r => /cookie|biscuit/i.test(r.label + ' ' + r.alts)),
  biscuits: () => things('desserts', r => /cookie|biscuit/i.test(r.label + ' ' + r.alts)),
  sandwiches: () => ab('a sandwich').concat(things('sandwiches')),
  salads: () => things('salads'),
  italian: () => things('dishes', r => has(r.origins, 'Q38') || has(r.cuisines, 'Q192786')),
  mexican: () => things('dishes', r => has(r.origins, 'Q96') || has(r.cuisines, 'Q207965')),
  asianfood: () => things('dishes', r => ['Q148', 'Q17', 'Q884', 'Q869', 'Q881', 'Q668', 'Q252', 'Q928', 'Q833', 'Q865', 'Q843'].some(c => has(r.origins, c))),
  pizza: () => ab('a pizza topping'),
  cereal: () => ab('a breakfast cereal').concat(things('cereal')),
  candy: () => ab('a candy').concat(things('candy')),
  vegetables: () => ab('a vegetable'),
  fruits: () => ab('a fruit'),
  spices: () => ab('a spice or herb'),
  fastfood: () => things('fastfood'),
  drinks: () => things('softdrinks'),
  // pop
  videogames: () => things('videogames', okGame),
  movies: () => things('films', okFilm),
  animatedfilms: () => things('films', r => okFilm(r) && ANIMATED.some(g => has(r.genres, g))),
  disneyfilms: () => ab('a Disney animated movie'),
  pixar: () => ab('a Pixar movie'),
  superheroes: () => ab('a Marvel superhero').concat(things('superheroes')),
  gamechars: () => ab('a Nintendo character').concat(things('vgchars')),
  cartoons: () => things('animchars'),
  boardgames: () => ab('a board game').concat(things('boardgames')),
  cardgames: () => ab('a card game').concat(things('cardgames')),
  genres: () => things('genres'),
  painters: () => people('painters'),
  composers: () => [], // "composer" on Wikidata takes in every singer-songwriter; the prompt asks for classical or film composers
  mythgods: () => ab('a Greek god, goddess, or Titan').concat(things('deities')),
  mythcreatures: () => things('creatures'),
  musicals: () => ab('a Broadway musical').concat(things('musicals')),
  toys: () => things('toys'),
  dances: () => ab('a dance style').concat(things('dances')),
  bands: () => things('bands'),
  pokemon: () => ab('a Pokémon').concat(things('pokemon')),
  consoles: () => ab('a video game console').concat(things('consoles')),
  fairytales: () => things('fairytales'),
  starwarschars: () => ab('a Star Wars character'),
  hpchars: () => ab('a Harry Potter character'),
  simpsons: () => ab('a Simpsons character'),
  shakespeare: () => ab('a play by Shakespeare'),
  palindromes: () => ab('a palindrome'),
  rhlight: () => ab('a word that rhymes with "light"'),
  // science
  elements: () => ab('a chemical element'),
  constellations: () => ab('a constellation'),
  bones: () => ab('a bone in the human body').concat(things('bones')),
  muscles: () => things('muscles'),
  diseases: () => things('diseases'),
  units: () => ab('a unit of measurement').concat(things('units')),
  scientists: () => ab('a famous scientist').concat(...['sci_physicists', 'sci_chemists', 'sci_biologists', 'sci_astronomers', 'sci_inventors', 'mathematicians'].map(people)),
  rocks: () => ab('a gemstone or mineral').concat(things('minerals'), things('rocktypes')),
  gems: () => things('gems'),
  shapes: () => ab('a geometric shape'),
  sciences: () => ab('a field of study ending in -ology').filter(e => !NOT_SCIENCE.test(norm(e.names[0]))),
  clouds: () => ab('a type of cloud'),
  proglangs: () => ab('a programming language').concat(things('proglangs')),
  trees: () => ab('a tree'), // tree genera and families: tools/sources-nature.js ("tree" is not one taxon)
  moons: () => things('moons'),
  planets_moons: () => ab('a planet, dwarf planet, or moon in our solar system').concat(things('moons')),
  spacecraft: () => things('spacecraft'),
  astronauts: () => people('astronauts'),
  compounds: () => things('compounds'),
  // sports
  sports: () => [], // Wikidata's "kinds of sport" pulled in too much that isn't one; Linguabase's list is cleaner
  nfl: () => ab('an NFL team'), nba: () => ab('an NBA team'), mlb: () => ab('an MLB team'),
  soccerclubs: () => ab('a European soccer club').concat(things('soccerclubs')),
  athletes: () => ab('a famous athlete').concat(...['ath_football', 'ath_basketball', 'ath_baseball', 'ath_amfootball', 'ath_hockey', 'ath_tennis', 'ath_track', 'ath_swim', 'ath_boxing', 'ath_racing', 'ath_golf', 'ath_cricket', 'ath_gymnast'].map(people)),
  stadiums: () => things('stadiums'),
  martialarts: () => things('martialarts'),
  yoga: () => ab('a yoga pose'),
  olympichosts: () => ab('an Olympic host city'),
  // everyday
  jobs: () => things('jobs'),
  instruments: () => ab('a musical instrument').concat(things('instruments')),
  carbrands: () => ab('a car brand').concat(things('carbrands')),
  colors: () => things('colors'),
  clothing: () => things('clothing'),
  footwear: () => things('clothing', r => /shoe|boot|sandal|slipper|sneaker|trainer|clog|loafer|heel|moccasin|flip/i.test(r.label + ' ' + r.alts)),
  furniture: () => things('furniture'),
  tools: () => [], // the same: "kinds of tool" on Wikidata is too wide
  holidays: () => things('holidays'),
  boynames: () => things('boynames'),
  girlnames: () => things('girlnames'),
  emotions: () => things('emotions'),
  buildings: () => things('buildings'),
  vehicles: () => things('vehicles'),
};
// New prompts at the end of prompts.js whose lists come only from here (written there as a short hand list).
Object.assign(FEEDS, {
  ab_presidents: () => ab('a U.S. president').concat(people('presidents').filter(e => e.sl >= 40)), // the real ones have many Wikipedias; a few film characters hold the office on Wikidata
  ab_mathematicians: () => ab('a mathematician').concat(people('mathematicians')),
  ab_collective: () => ab('a collective noun for animals'),
  ab_chess: () => ab('a chess opening').concat(things('chessopenings')),
  ab_typefaces: () => ab('a typeface').concat(things('typefaces')),
  ab_knots: () => ab('a knot').concat(things('knots')),
  ab_paintings: () => ab('a famous painting').concat(things('paintings')),
  ab_emperors: () => ab('a Roman emperor'),
  ab_colleges: () => ab('a U.S. college or university').concat(things('colleges')),
  ab_monopoly: () => ab('a Monopoly space'),
  ab_hats: () => ab('a type of hat').concat(things('hats')),
  ab_ships: () => ab('a famous ship').concat(things('ships')),
  ab_bridges: () => ab('a famous bridge').concat(things('bridges')),
  ab_greekletters: () => ab('a Greek letter'),
  ab_nato: () => ab('a word from the NATO phonetic alphabet'),
  ab_themeparks: () => ab('a theme park or amusement park').concat(things('themeparks')),
  ab_coasters: () => ab('a roller coaster (by name)').concat(things('rollercoasters')),
  ab_rides: () => ab('a type of amusement park ride'),
  ab_parkfood: () => ab("a food you'd buy at a theme park"),
  ab_bestpicture: () => ab('a Best Picture Oscar winner'),
  ab_bond: () => ab('a James Bond film'),
  ab_sushi: () => ab('a type of sushi or sushi roll'),
  ab_coffeetea: () => ab('a coffee or tea drink'),
  ab_theorems: () => ab('a named theorem').concat(things('theorems')),
  ab_constants: () => ab('a mathematical constant'),
  ab_bodyparts: () => ab('an organ or bone or muscle in the human body'),
  ab_manhattan: () => ab('a Manhattan neighborhood'),
  ab_nycmuseums: () => ab('an NYC museum'),
  ab_nycparks: () => ab('an NYC park'),
  ab_nystreets: () => ab('a famous New York street or avenue'),
  ab_nyclandmarks: () => ab('a New York City landmark or building'),
  ab_taylorswift: () => ab('a Taylor Swift song'),
  ab_beatles: () => ab('a Beatles song'),
  ab_carmodels: () => things('carmodels'),
  ab_minerals: () => things('minerals'),
  ab_moons: () => things('moons'),
});
// Plain things from Linguabase categories, added to whatever the lists above already get.
const LBFEEDS = {
  fruits: ['fruits'], vegetables: ['vegetables'], berries: ['berries'], herbs: ['herbs'], spices: ['spices', 'herbs'], flowers: ['flowers'],
  trees: ['trees'], tools: ['tools'], clothing: ['clothing'], footwear: ['footwear'], ab_hats: ['hats'], furniture: ['furniture'],
  kitchen: ['kitchen tools', 'kitchen utensils', 'kitchenware', 'appliances'], jobs: ['professions', 'jobs'], colors: ['colors'],
  emotions: ['feelings'], hobbies: ['hobbies'], subjects: ['school subjects'], shapes: ['shapes'], dances: ['dances'],
  toys: ['toys'], desserts: ['desserts', 'cakes', 'cookies', 'pies'], candy: ['candy'], drinks: [], pasta: ['pasta'],
  nuts: ['nuts'], grains: ['grains'], bones: ['bones'], metals: ['metals'], gases: ['gases'], rocks: ['minerals'], stores: ['shops'],
  rooms: ['rooms'], sports: ['sports'], buildings: ['buildings'], floats: ['things that float'], girlnames: ["girls' names"], biscuits: ['cookies'],
  '~134': ['soups'], '~135': ['cookies'], '~136': ['pies'], '~138': ['sauces'], '~150': ['snacks'],
};

// ------------------------------------------------------------------ feeds from tools/sources-<group>.js
// (sources.js reads the files; `extras` is [{ file, feeds, jobs }] in alphabetical order)
const HELP = { things, people, taxa, placesWhere, ab, lb, rows, has, fromRow, entry, namesOf, base: null, norm, clean, pvOf, T, tx,
  CONT, COUNTRY_CONT, ISO_CONT, inCont, SEASIA, MIDEAST, EASTEU, okGame, okFilm, ANIMATED };
const HNAMES = Object.keys(HELP);
class FeedError extends Error {}
const FEED_FILE = {}, feedErrors = []; // which sources file a list's feed came from; feeds that could not be used
function useFeed(file, key, feed) {
  const prev = FEEDS[key], base = () => prev ? prev() : [];
  let run;
  if (typeof feed === 'string') {
    let f; try { f = new Function(...HNAMES, feed); } catch (e) { throw new FeedError(file + ': the feed "' + key + '" does not compile: ' + e.message); }
    run = () => f(...HNAMES.map(n => n === 'base' ? base : HELP[n]));
  } else if (typeof feed === 'function') run = () => feed(Object.assign({}, HELP, { base }));
  else throw new FeedError(file + ': the feed "' + key + '" is neither a string (a function body) nor a function');
  FEEDS[key] = () => {
    let out;
    try { out = run(); } catch (e) { if (e instanceof FeedError) throw e; throw new FeedError(file + ': the feed "' + key + '" failed: ' + (e && e.message || e)); }
    if (!Array.isArray(out)) throw new FeedError(file + ': the feed "' + key + '" returned ' + (out === undefined ? 'nothing (it needs a `return`)' : typeof out) + ', not an array of source answers');
    return out;
  };
  FEED_FILE[key] = file;
}
for (const x of SRC.extras) for (const key in x.feeds) { try { useFeed(x.file, key, x.feeds[key]); } catch (e) { feedErrors.push(e.message); } }
// Feeds for one prompt (a sources file's promptFeeds: { "<prompt index>": "<feed key>" }), for the prompts that cut a
// big list down with a hand-written pattern of names, so nothing new could count there ("Name a river in the United
// States" took 28 rivers). The feed's answers are merged into the prompt's list like the list's own feed's, and count
// for that prompt whatever its filter says: curate.js apply writes their first spellings into the prompt's fa, after
// the curated ones (an answer the filter already lets through, or the prompt's [drop] takes out, is left out of fa).
// They are not put in the head file for that alone. prompts.js stays as it is.
const PROMPT_FEEDS = {};
for (const x of SRC.extras) for (const i in x.promptFeeds) {
  const k = x.promptFeeds[i];
  if (!FEEDS[k]) feedErrors.push(x.file + ': promptFeeds gives prompt ' + i + ' the feed "' + k + '", and there is no feed of that name');
  else PROMPT_FEEDS[i] = k;
}
// Plain things from Linguabase categories, added to whatever the lists above already get.
for (const k in LBFEEDS) { const prev = FEEDS[k]; FEEDS[k] = () => (prev ? prev() : []).concat(lb(...LBFEEDS[k])); }

// ------------------------------------------------------------------ merging and fame
function pctl(entries, key) { // percentile (0..1, 1 = largest) among entries that have `key`
  const xs = entries.filter(e => e[key] != null).sort((a, b) => a[key] - b[key]);
  const n = xs.length; if (!n) return;
  let i = 0;
  while (i < n) { let j = i; while (j + 1 < n && xs[j + 1][key] === xs[i][key]) j++; const p = n === 1 ? 1 : ((i + j) / 2) / (n - 1); for (let k = i; k <= j; k++) xs[k]['p_' + key] = p; i = j + 1; }
}
const WT = { pv: 3, w: 2, fam: 2, sl: 1, pop: 2 };
const enc = v => { const x = Math.max(0, Math.min(1294, Math.round(v * 1294))); return x.toString(36).padStart(2, '0'); };
const sqz = n => n.indexOf(' ') < 0 ? n : n.replace(/ /g, '');
// the spellings one stray plural away from n, either way (what check-scores.js calls a plural pair): s and es, and
// the ies / ves plurals the game also reads both ways ("gummy" and "gummies", "leaf" and "leaves", "knife" and "knives")
const plurals = n => {
  const out = [n + 's', n + 'es']; if (n.length > 1 && n.endsWith('s')) out.push(n.slice(0, -1)); if (n.length > 2 && n.endsWith('es')) out.push(n.slice(0, -2));
  if (n.length > 4 && n.endsWith('ies')) out.push(n.slice(0, -3) + 'y'); if (n.length > 3 && /[^aeiou]y$/.test(n)) out.push(n.slice(0, -1) + 'ies');
  if (n.length > 4 && n.endsWith('ves')) out.push(n.slice(0, -3) + 'f', n.slice(0, -3) + 'fe');
  if (n.length > 2 && n.endsWith('f')) out.push(n.slice(0, -1) + 'ves'); if (n.length > 3 && n.endsWith('fe')) out.push(n.slice(0, -2) + 'ves');
  return out;
};
// is source answer s better known than the answer e has become so far? (the first signal both have decides)
const stronger = (s, e) => { for (const k of ['pv', 'sl', 'pop']) if (s[k] != null && e[k] != null && s[k] !== e[k]) return s[k] > e[k]; return false; };

// extra: more source answers, merged after the list's feed (a prompt feed's); track: a Map the answer each source
// answer became is put in (source answer -> answer), for those that were not refused
function buildList(key, coreStr, extra, track) {
  const core = parseList(coreStr);
  for (const e of core) e.coreAl = e.al.length; // spellings prompts.js already has; only new ones are written again
  // byAlias: spelling -> answer. bySq: the same with the spaces out. byCanon: under the game's canon(), five letters
  // or more. A key two answers share in bySq or byCanon holds AMB and folds nothing.
  const byAlias = new Map(), bySq = new Map(), byCanon = new Map(), AMB = 0;
  const put = (m, k, e) => { const h = m.get(k); if (h === undefined) m.set(k, e); else if (h !== e) m.set(k, AMB); };
  const index = (e, n) => { byAlias.set(n, e); const s = sqz(n); put(bySq, s, e); if (s.length >= 5) put(byCanon, canon(n), e); };
  const take = (e, n, raw) => { e.al.push(n); e.raws.push(raw); index(e, n); };
  for (const e of core) for (const a of e.al) if (!byAlias.has(a)) index(e, a);
  // does the game read n as the spelling a already, by a stray plural? (level A of check() in index.html, with its
  // length limits: typed minus "es" from four letters, minus "s" from three, plus "s", plus "es", and the ies / ves
  // plurals both ways)
  const pluralOf = (n, a) => a === n + 's' || a === n + 'es' || (n.length > 2 && n.endsWith('s') && a === n.slice(0, -1)) || (n.length > 3 && n.endsWith('es') && a === n.slice(0, -2)) ||
    (n.length > 4 && n.endsWith('ies') && a === n.slice(0, -3) + 'y') || (n.length > 3 && /[^aeiou]y$/.test(n) && a === n.slice(0, -1) + 'ies') ||
    (n.length > 4 && n.endsWith('ves') && (a === n.slice(0, -3) + 'f' || a === n.slice(0, -3) + 'fe')) ||
    (n.length > 2 && n.endsWith('f') && a === n.slice(0, -1) + 'ves') || (n.length > 3 && n.endsWith('fe') && a === n.slice(0, -2) + 'ves');
  const ownPlural = (e, n) => { for (const v of plurals(n)) if (byAlias.get(v) === e && pluralOf(n, v)) return true; return false; };
  // may n become a spelling of e? Not when it is a spelling already, or is a stray plural or a space away from a
  // different answer's spelling (the game reads those as that other answer), or is a stray plural of one of e's
  // own spellings (the game reads it as e anyway, and a listed "snakes" would make it take "snak" for "snake" too).
  // own: list it all the same (the name the answer is going to be shown under).
  const free = (e, n, own) => {
    if (byAlias.has(n)) return false;
    for (const v of plurals(n)) { const o = byAlias.get(v); if (o && o !== e) return false; }
    if (!own && ownPlural(e, n)) return false;
    const q = bySq.get(sqz(n)); return q === undefined || q === e;
  };
  const add = (e, n, raw, own) => { if (!free(e, n, own)) return false; take(e, n, raw); return true; };
  const handed = e => e.core || e.hand; // written or checked by a person
  const merged = core.slice(), stats = { sources: 0, folded: 0, blocked: 0 };
  // FIRST PASS, which answer each source answer is. Only the names things are shown under (and every spelling of a
  // hand-written answer) are in byAlias yet; a data answer's other names wait in `pend` for the second pass, so the
  // name one thing is shown under always beats another thing's alias (the Chu River is not the Pearl River because
  // "Chu River" is also an old name for the Pearl).
  const pend = new Map(), todo = [];
  CUR = key;
  const feed = (FEEDS[key] ? FEEDS[key]() : []).concat(extra || []);
  const bad = (i, why) => new FeedError((FEED_FILE[key] || 'build.js') + ': the feed "' + key + '" returned something that is not a source answer at place ' + i + ' (' + why + ')');
  for (let i = 0; i < feed.length; i++) {
    const s = feed[i];
    if (s == null) continue; // a helper's "left out"
    if (typeof s !== 'object' || !Array.isArray(s.names) || !s.names.length) throw bad(i, 'it needs names: [shown, spelling, ...]');
    // every name through the school-safe filter again, whatever the feed did with them
    const names = [], ns = []; let dropped = false;
    for (let k = 0; k < s.names.length; k++) {
      if (typeof s.names[k] !== 'string') throw bad(i, 'a name that is not a string');
      const raw = clean(s.names[k]), n = norm(raw);
      if (!n || blocked(n, !!s.hand)) { if (k === 0) { dropped = true; break; } continue; }
      if (ns.indexOf(n) < 0) { names.push(raw); ns.push(n); }
    }
    if (dropped) { stats.blocked++; continue; }
    stats.sources++;
    let e = null, fold = false;
    // a  one of its names is a spelling of a hand-written answer: the name it is shown under, or another of its
    //    names ("United Kingdom", also called UK, is the hand-written "UK"). A `weak` source answer (taxa: the other
    //    names are folk names, and a pike is called "wolf" somewhere) needs its shown name to end in that spelling
    //    as well: "Giant panda", also called panda, is the hand-written "panda"; a pike is not the wolf.
    //    A person is the hand-written answer that is just their family name ("Abraham Lincoln" is "Lincoln"),
    //    never one written with another first name (Mileva Maric-Einstein is not "Albert Einstein|Einstein").
    for (let k = 0; k < ns.length && !e; k++) {
      const o = byAlias.get(ns[k]);
      if (o && handed(o) && (k === 0 || !s.weak || ns[0].endsWith(' ' + ns[k]))) e = o;
    }
    if (!e && s.last) { const l = norm(s.last), o = byAlias.get(l); if (o && handed(o) && o.n === l) e = o; }
    // b  it is shown under a name that is an answer already
    if (!e) e = byAlias.get(ns[0]) || null;
    // c  its shown name is a stray plural, a space or a canon() away from an answer: the hand-written one first
    if (!e) {
      const n = ns[0], q = sqz(n), hits = [];
      for (const v of plurals(n)) { const o = byAlias.get(v); if (o) hits.push(o); }
      const a = bySq.get(q); if (a) hits.push(a);
      if (q.length >= 5) { const c = byCanon.get(canon(n)); if (c) hits.push(c); }
      if (hits.length) { e = hits.find(handed) || hits[0]; fold = true; stats.folded++; }
    }
    // d  one of its other names is what an answer from the data is shown under, or its shown name is another name
    //    of one ("Frankfurt", also called Frankfurt am Main), unless the two are different Wikidata items
    if (!e) {
      const differs = o => !!s.q && !!o.qs && o.qs.size > 0 && !o.qs.has(s.q);
      for (let k = 1; k < ns.length && !e; k++) { const o = byAlias.get(ns[k]); if (o && !differs(o)) e = o; }
      if (!e) { const o = pend.get(ns[0]); if (o && !differs(o)) e = o; }
    }
    let lead = false; // does this source give the name the answer is shown under?
    if (!e) { // a new answer
      e = { n: ns[0], al: [], raws: [], w: s.hand ? s.w : null, raw: names[0], core: false, hand: !!s.hand, titled: !!s.title, qs: new Set() };
      merged.push(e); take(e, ns[0], names[0]);
    } else {
      if (s.hand && e.w == null) e.w = s.w;
      // an answer only the data knows is shown under its best-known name: the first Wikipedia title a source gives
      // it, or, of two answers folded together, the better known one's; a hand-checked name beats both
      if (s.hand && !handed(e)) { e.hand = true; lead = true; }
      else if (!handed(e)) lead = fold ? stronger(s, e) : !!s.title && !e.titled;
      add(e, ns[0], names[0], lead); // registered now: a name something is shown under beats another answer's alias
      const j = e.al.indexOf(ns[0]);
      if (lead && j > 0) {
        e.al.unshift(e.al.splice(j, 1)[0]); e.raws.unshift(e.raws.splice(j, 1)[0]); e.n = e.al[0]; e.raw = e.raws[0];
        // the name it was shown under until now, when that is just a stray plural of the new one, is not listed twice
        for (let i = e.al.length - 1; i > 0; i--) if (pluralOf(e.al[i], e.n)) { byAlias.delete(e.al[i]); e.al.splice(i, 1); e.raws.splice(i, 1); }
      }
      if (j >= 0 && e.al[0] === ns[0] && s.title) e.titled = true;
    }
    if (s.q) (e.qs || (e.qs = new Set())).add(s.q);
    if (track) track.set(s, e);
    if (s.hand) { for (let k = 1; k < ns.length; k++) add(e, ns[k], names[k]); } // hand-checked names count at once
    else { for (let k = 1; k < ns.length; k++) if (!pend.has(ns[k])) pend.set(ns[k], e); todo.push([e, names, ns]); }
    if (s.last) { const n = norm(s.last); e.lastCand = n; e.lastRaw = s.last; }
    for (const k of ['sl', 'pv', 'pop']) if (s[k] != null && (e[k] == null || s[k] > e[k])) e[k] = s[k];
  }
  // SECOND PASS, the other names: each goes to its answer if it is still free
  for (const [e, names, ns] of todo) for (let k = 1; k < ns.length; k++) add(e, ns[k], names[k]);
  // last names count when only one person in the list has that last name
  const lastCount = new Map(); for (const e of merged) if (e.lastCand) lastCount.set(e.lastCand, (lastCount.get(e.lastCand) || 0) + 1);
  for (const e of merged) if (e.lastCand && lastCount.get(e.lastCand) === 1) add(e, e.lastCand, e.lastRaw);
  for (const e of merged) { e.fam = famOf(e.al); if (e.pv != null) e.pv = Math.log1p(e.pv); }
  for (const k in WT) if (k !== 'w') pctl(merged, k);
  // The hand-written answers were chosen as the ones people say, so being on that list is itself a sign of fame:
  // weight 5..1 -> 1.0..0.6, and an answer only the data knows about -> 0.25 (when the list has hand answers).
  const anyHand = merged.some(e => e.w != null);
  for (const e of merged) e.p_w = e.w != null ? 0.5 + e.w * 0.1 : anyHand ? 0.25 : null;
  // the same for familiarity: an added answer that isn't even in Linguabase's 400,000 familiar words and phrases
  // is probably not one people know (otherwise a missing signal would count in its favour)
  const anyFam = merged.some(e => e.p_fam != null);
  for (const e of merged) if (e.p_fam == null && anyFam && !e.core && !e.hand) e.p_fam = 0.1;
  for (const e of merged) {
    let s = 0, wsum = 0;
    for (const k in WT) if (e['p_' + k] != null) { s += WT[k] * e['p_' + k]; wsum += WT[k]; }
    e.fame = wsum ? s / wsum : null;
  }
  return { key, merged, core: core.length, added: merged.length - core.length, byAlias, stats };
}

// ------------------------------------------------------------------ head and tail
const curate = require('./curate.js');
// One list as the text of its files: the head (every hand-written answer by its first spelling plus the spellings
// it gained, then every answer a curated file names and the HEAD_BEST best-known others, best known first, with
// fame) and the tail (the rest, names only, in files of about CHUNK bytes).
function layout(out, curatedDir) {
  const coreE = out.merged.filter(e => e.core), fameOf = e => e.fame == null ? -1 : e.fame;
  const data = out.merged.filter(e => !e.core).sort((a, b) => fameOf(b) - fameOf(a));
  const named = new Set();
  for (const text of curate.namedBy(out.key, curatedDir)) {
    const n = norm(text); let e = out.byAlias.get(n);
    if (!e) for (const v of plurals(n)) { e = out.byAlias.get(v); if (e) break; }
    if (e && !e.core) named.add(e);
  }
  const tok = e => e.raws.join('|');
  let head = [], tail = [];
  data.forEach((e, i) => (i < HEAD_BEST || named.has(e) ? head : tail).push(e));
  if (tail.reduce((n, e) => n + Buffer.byteLength(tok(e)) + 1, 0) < SMALL_TAIL) { head = data; tail = []; }
  const answers = coreE.map(e => [e.raw].concat(e.raws.slice(e.coreAl)).join('|')).concat(head.map(e => tok(e) + (e.w ? ':' + e.w : ''))).join(';');
  const fame = coreE.concat(head).map(e => e.fame == null ? '--' : enc(e.fame)).join('').replace(/(--)+$/, '');
  const chunks = []; let cur = [], size = 0;
  for (const e of tail) { const t = tok(e), b = Buffer.byteLength(t) + 1; if (cur.length && size + b > CHUNK) { chunks.push(cur.join(';')); cur = []; size = 0; } cur.push(t); size += b; }
  if (cur.length) chunks.push(cur.join(';'));
  return { answers, fame, chunks, count: out.merged.length, head: coreE.length + head.length, named: named.size };
}
// The word list: the bank's own words with their familiarity, the familiar dictionary words Linguabase and the
// Google Books counts agree on (the head, with fame), and every other ENABLE word that passes the school-safe
// filter (the tail, no fame: the game scores such a word as a deep one).
function buildWords() {
  const coreW = [], seen = new Set();
  for (const w of [5, 4, 3, 2, 1]) for (const x of String(BANK.words[w] || '').split(/\s+/)) { const n = norm(x); if (n && !seen.has(n)) { seen.add(n); coreW.push({ n, w }); } }
  const extra = [];
  for (const [word, s] of LBW) {
    if (seen.has(word) || s < 0.62 || !GW.has(word) || GW.get(word) > 150000 || blocked(word)) continue;
    seen.add(word); extra.push({ n: word, s });
  }
  const famW = n => { const f = FAM.get(n); if (f != null) return f; const r = GW.get(n); return r ? Math.max(0, 0.9 - Math.log10(r) / 6.5) : null; };
  const all = coreW.map(e => ({ n: e.n, f: famW(e.n) })).concat(extra.map(e => ({ n: e.n, f: e.s })));
  // fame for words is absolute (familiarity 0..1), not a percentile: word prompts slice the list many ways
  const fame = all.map(e => e.f == null ? '--' : enc(Math.max(0, Math.min(1, e.f)))).join('');
  const more = []; let refused = 0;
  if (inCache('enable1.txt')) for (const line of fs.readFileSync(cacheFile('enable1.txt'), 'utf8').split('\n')) {
    const w = line.trim(); if (!/^[a-z]{2,}$/.test(w) || seen.has(w)) continue;
    if (blocked(w)) { refused++; continue; }
    seen.add(w); more.push(w);
  }
  const chunks = []; let cur = [], size = 0;
  for (const w of more) { if (cur.length && size + w.length + 1 > CHUNK) { chunks.push(cur.join(';')); cur = []; size = 0; } cur.push(w); size += w.length + 1; }
  if (cur.length) chunks.push(cur.join(';'));
  return { answers: extra.map(e => e.n).join(';'), fame, core: coreW.length, extra: extra.length, more: more.length, refused, chunks, count: all.length + more.length };
}

module.exports = { ABYSSAL, norm, parseList, buildList, layout, buildWords, FEEDS, HELP, FeedError, problems, notes };

// ------------------------------------------------------------------ run
function main() {
  const fileOf = game.fileOf, q = JSON.stringify;
  const header = '/* Deepword answer data, built by tools/build.js from prompts.js and free data (see tools/SOURCES.md). Do not edit by hand. */\n';
  const used = new Map(); // list key -> its hand-written answers, as prompts.js writes them
  BANK.prompts.forEach((r, i) => {
    const src = r[2];
    if (src === '@words') { used.set('@words', null); return; }
    if (/[:;]/.test(src) && !BANK.lists[src]) used.set('~' + i, src); else if (BANK.lists[src] != null) used.set(src, BANK.lists[src]);
  });
  const stop = lines => { for (const l of lines) console.log(l); process.exit(1); };
  if (ALLOW && OUT === BANKDIR) stop(['REFUSED: --allow-missing only goes with --out <a folder other than ../bank/>; a build from an incomplete cache must never replace the real bank.']);
  if (feedErrors.length) stop(feedErrors.map(e => 'REFUSED ' + e).concat('build.js: nothing was written.'));
  // the prompt feeds of each list: list -> [[prompt index, feed key]]
  const pfOf = new Map();
  for (const i in PROMPT_FEEDS) {
    const r = BANK.prompts[+i], src = r && r[2], key = !r ? null : src === '@words' ? '@words' : used.has('~' + i) ? '~' + i : src;
    if (!key || !used.has(key) || key === '@words') stop(['REFUSED: promptFeeds gives prompt ' + i + ' the feed "' + PROMPT_FEEDS[i] + '", and prompt ' + i + (r ? ' is a word prompt or has no list' : ' does not exist') + '. Nothing was written.']);
    if (!pfOf.has(key)) pfOf.set(key, []); pfOf.get(key).push([+i, PROMPT_FEEDS[i]]);
  }
  const promptFed = new Set(Object.values(PROMPT_FEEDS));
  const unusedFeeds = Object.keys(FEEDS).filter(k => !used.has(k) && !promptFed.has(k));
  if (unusedFeeds.length) note('feeds for lists no prompt uses (skipped): ' + unusedFeeds.join(', '));
  const before = G.index || {}; // ../bank/index.js as it was when this started, to compare sizes with
  // PF: what goes to curate.js apply as opts.feeds: list -> { prompt index: [[spellings of an answer], ...] }
  const PF = {}, pfStats = new Map(); // pfStats: prompt index -> [feed key, source answers, answers]
  const build = key => {
    try {
      const pfs = pfOf.get(key) || [], track = pfs.length ? new Map() : null, srcs = pfs.map(([, k]) => { CUR = key; return FEEDS[k]().filter(s => s != null); });
      const out = buildList(key, used.get(key), [].concat(...srcs), track);
      pfs.forEach(([i, k], j) => {
        const got = new Set(); for (const s of srcs[j]) { const e = track.get(s); if (e) got.add(e); }
        (PF[key] || (PF[key] = {}))[i] = [...got].map(e => e.raws.slice(0, 4)); pfStats.set(i, [k, srcs[j].length, got.size]);
      });
      return out;
    } catch (e) { if (e instanceof FeedError) stop(['REFUSED ' + e.message, 'build.js: nothing was written.']); throw e; }
  };

  // ---- --try: a look at a few lists, nothing written
  if (TRY) {
    if (!TRY.length) stop(['--try needs list names: node build.js --try rivers ~13']);
    for (const name of TRY) {
      const key = used.has(name) ? name : [...used.keys()].find(k => fileOf(k) === name);
      if (!key || key === '@words') { console.log(name + ': ' + (FEEDS[name] ? 'has a feed, but no prompt uses a list of that name' : name === '@words' ? 'the word list has no feed' : 'not a list a prompt uses')); continue; }
      const out = build(key), L = layout(out, CURATED), data = out.merged.filter(e => !e.core).sort((a, b) => (b.fame || 0) - (a.fame || 0));
      const gained = out.merged.filter(e => e.core && e.al.length > e.coreAl);
      console.log('== ' + key + ': ' + fmt(out.merged.length) + ' answers (' + fmt(out.core) + ' hand-written + ' + fmt(data.length) + ' from the feed' + (before[key] ? '; ../bank/ has ' + fmt(before[key][1]) : '') + ')');
      console.log('   feed: ' + (FEED_FILE[key] || (FEEDS[key] ? 'build.js' : 'none')) + (LBFEEDS[key] ? ' + Linguabase ' + LBFEEDS[key].join(', ') : '') + '; ' + fmt(out.stats.sources) + ' source answers, ' + fmt(out.stats.folded) +
        ' folded into an answer a plural, space or canon() away, ' + fmt(out.stats.blocked) + ' refused by the school-safe filter, ' + fmt(DROPPED[key] || 0) + ' by the safety scan');
      console.log('   files: head ' + fmt(L.head) + ' answers (' + fmt(Buffer.byteLength(L.answers)) + ' bytes), ' + L.chunks.length + ' tail file' + (L.chunks.length === 1 ? '' : 's') + (L.chunks.length ? ' (' + fmt(L.chunks.reduce((n, c) => n + Buffer.byteLength(c), 0)) + ' bytes)' : ''));
      console.log('   hand-written answers that gained spellings (' + gained.length + '): ' + gained.slice(0, 12).map(e => e.raw + ' [+' + e.raws.slice(e.coreAl).join(', ') + ']').join('; '));
      console.log('   best known from the feed:  ' + data.slice(0, 20).map(e => e.raws.join('|')).join('; '));
      console.log('   least known from the feed: ' + data.slice(-12).map(e => e.raws.join('|')).join('; '));
      for (const [i, k] of pfOf.get(key) || []) {
        const p = BANK.prompts[i], re = p[3] ? new RegExp(p[3]) : null, st = pfStats.get(i), ans = PF[key][i].map(al => al.map(norm));
        const pass = ans.filter(al => re && al.some(a => re.test(a))).length;
        console.log('   prompt ' + i + ' (' + p[1] + '): the feed ' + k + ' gave ' + fmt(st[1]) + ' source answers, ' + fmt(st[2]) + ' answers; ' + fmt(pass) + ' pass its filter already, the other ' + fmt(ans.length - pass) +
          ' count through fa, such as ' + PF[key][i].filter(al => !(re && al.map(norm).some(a => re.test(a)))).slice(0, 10).map(al => al[0]).join('; '));
      }
    }
    if (UNSCANNED.size) miss(fmt(UNSCANNED.size) + ' Wikidata rows in these lists that the safety scan has not seen (node tools/fetch.js safety --force)');
    for (const n of notes) console.log('note: ' + n);
    for (const p of problems) console.log('the cache is incomplete (a real build refuses): ' + p);
    return;
  }

  // ---- everything in memory first
  const files = new Map(), index = {}, report = [], shrank = [];
  let totalBefore = 0, totalAfter = 0, grew = 0, same = 0, tails = 0;
  for (const key of used.keys()) {
    if (key === '@words') continue;
    // the year's lists (y_*, prompts-2.js) were not built here: their bank files are the source, so they go over as they are
    if (/^y_/.test(key) && !FEEDS[key] && before[key]) {
      const f = before[key][0], n = before[key][2] || 1;
      for (let k = 1; k <= n; k++) { const name = f + (k > 1 ? '.' + k : '') + '.js'; files.set(name, fs.readFileSync(path.join(BANKDIR, name), 'utf8')); }
      index[key] = before[key]; same++; totalBefore += before[key][1]; totalAfter += before[key][1]; tails += n - 1; continue;
    }
    const out = build(key), L = layout(out, CURATED), f = fileOf(key);
    files.set(f + '.js', header + 'DW_EXT.add(' + q(key) + ',' + q(L.answers) + ',' + q(L.fame) + ');\n');
    L.chunks.forEach((c, i) => files.set(f + '.' + (i + 2) + '.js', header + 'DW_EXT.more&&DW_EXT.more(' + q(key) + ',' + (i + 2) + ',' + q(c) + ');\n'));
    index[key] = L.chunks.length ? [f, L.count, L.chunks.length + 1] : [f, L.count];
    tails += L.chunks.length; totalBefore += out.core; totalAfter += L.count;
    const was = before[key] ? before[key][1] : null;
    if (was == null || L.count > was) grew++; else if (L.count === was) same++; else shrank.push(key + ' ' + was + ' -> ' + L.count);
    if (REPORT) {
      const s = out.merged.filter(e => e.fame != null).sort((a, b) => b.fame - a.fame);
      report.push(key + ' (' + out.merged.length + ', +' + out.added + '): TOP ' + s.slice(0, 12).map(e => e.raw).join(', ') + ' | MID ' + s.slice(s.length >> 1, (s.length >> 1) + 6).map(e => e.raw).join(', ') + ' | LOW ' + s.slice(-8).map(e => e.raw).join(', '));
    }
  }
  const W = buildWords();
  files.set('words.js', header + 'DW_EXT.add("@words",' + q(W.answers) + ',' + q(W.fame) + ',' + W.core + ');\n');
  W.chunks.forEach((c, i) => files.set('words.' + (i + 2) + '.js', header + 'DW_EXT.more&&DW_EXT.more("@words",' + (i + 2) + ',' + q(c) + ');\n'));
  index['@words'] = W.chunks.length ? ['words', W.count, W.chunks.length + 1] : ['words', W.count];
  files.set('index.js', header + 'window.DW_EXT=window.DW_EXT||{};DW_EXT.index=' + q(index) + ';\n');

  // ---- is the cache whole?
  if (UNSCANNED.size) miss(fmt(UNSCANNED.size) + ' Wikidata rows the safety scan has not seen, such as ' + [...UNSCANNED].slice(0, 3).join(', ') + ' (node tools/fetch.js safety --force)');
  if (problems.length && !ALLOW) {
    stop(['REFUSED: the cache is incomplete, so nothing was written (' + path.relative(process.cwd(), OUT) + ' is as it was).'].concat(problems.map(p => '  - ' + p),
      ['Download what is missing and run this again. (To look at a build from what there is: --out <another folder> --allow-missing.)']));
  }

  // ---- write it in a scratch folder, put the curated part in there, and only then move the files in
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dw-bank-'));
  const tidy = () => fs.rmSync(tmp, { recursive: true, force: true });
  let res;
  try {
    for (const [name, text] of files) fs.writeFileSync(path.join(tmp, name), text);
    res = curate.apply({ bank: tmp, curated: CURATED, snapshot: path.join(tmp, 'SNAPSHOT.txt'), log: s => console.log(s), feeds: PF });
  } catch (e) { tidy(); throw e; }
  if (!res.ok) { tidy(); stop(['REFUSED: the curated files do not fit the new lists (see above; `node tools/curate.js check` after fixing them). Nothing was written.']); }
  fs.mkdirSync(OUT, { recursive: true });
  const fresh = fs.readdirSync(tmp).filter(f => f.endsWith('.js')); let bytes = 0, wrote = 0, removed = 0;
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.js') && fresh.indexOf(f) < 0) { fs.unlinkSync(path.join(OUT, f)); removed++; } // lists that are gone, tails that got shorter
  for (const f of fresh) {
    const text = fs.readFileSync(path.join(tmp, f)), to = path.join(OUT, f); bytes += text.length;
    if (!fs.existsSync(to) || !fs.readFileSync(to).equals(text)) { fs.writeFileSync(to, text); wrote++; }
  }
  const snapTo = OUT === BANKDIR ? path.join(CURATED, 'SNAPSHOT.txt') : path.join(OUT, 'SNAPSHOT.txt');
  if (fs.existsSync(path.join(tmp, 'SNAPSHOT.txt'))) { fs.mkdirSync(path.dirname(snapTo), { recursive: true }); fs.copyFileSync(path.join(tmp, 'SNAPSHOT.txt'), snapTo); }
  else if (fs.existsSync(snapTo)) fs.unlinkSync(snapTo);
  const warnFile = path.join(OUT, 'NOT-FOR-SHIPPING.txt');
  if (problems.length) fs.writeFileSync(warnFile, 'This bank was built with --allow-missing from an incomplete cache. Do not copy it into the game.\n' + problems.map(p => '- ' + p).join('\n') + '\n');
  else if (fs.existsSync(warnFile)) fs.unlinkSync(warnFile);
  tidy();
  if (REPORT) fs.writeFileSync(cacheFile('report.txt'), report.join('\n') + '\n');

  // ---- what happened
  const dropped = Object.entries(DROPPED).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  console.log('words: ' + fmt(W.core) + ' in prompts.js + ' + fmt(W.extra) + ' familiar words with fame + ' + fmt(W.more) + ' more from ENABLE in ' + W.chunks.length + ' tail file' + (W.chunks.length === 1 ? '' : 's') + ' (' + fmt(W.refused) + ' ENABLE words refused by the school-safe filter)');
  console.log('safety scan dropped: ' + (dropped.length ? dropped.map(([k, n]) => k + ' ' + n).join(', ') : 'nothing'));
  console.log('lists: ' + used.size + ', answers in those lists ' + fmt(totalBefore) + ' hand-written -> ' + fmt(totalAfter + W.count) + ' in all; ' + fresh.length + ' files (' + tails + ' list tail files), ' + (bytes / 1024 / 1024).toFixed(2) + ' MB in ' + OUT +
    ' (' + wrote + ' written, ' + removed + ' old files removed)');
  console.log('against ../bank/index.js as it was: ' + grew + ' lists larger or new, ' + same + ' the same size, ' + shrank.length + ' smaller' + (shrank.length ? ': ' + shrank.join('; ') : ''));
  for (const n of notes) console.log('note: ' + n);
  if (problems.length) { console.log('BUILT FROM AN INCOMPLETE CACHE (--allow-missing): not for the game. Missing:'); for (const p of problems) console.log('  - ' + p); }
}
if (MAIN) main();
