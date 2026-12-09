/*
 * Downloads the raw data the bank builder needs into tools/cache/ (not committed). Run from anywhere:
 *     node fetch.js            (skips anything already in the cache)
 *     node fetch.js taxa cheese (only those jobs; add --force to fetch them again)
 * Sources (all free, see SOURCES.md): Wikidata SPARQL (CC0), English Wikipedia pageviews (CC0),
 * hackerb9/gwordlist (CC BY 3.0), Linguabase vocabulary (CC0).
 */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const CACHE = path.join(__dirname, 'cache'); fs.mkdirSync(CACHE, { recursive: true });
const UA = process.env.FETCH_UA || 'DeepwordBankBuilder/1.0 (offline list build for a school-safe word game; one request at a time)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const JOBS = require('./sources.js').jobs;

async function get(url, opts = {}, tries = +process.env.FETCH_TRIES || 6) {
  for (let i = 0; i < tries; i++) {
    let res;
    try { res = await fetch(url, Object.assign({ headers: { 'User-Agent': UA, Accept: opts.accept || '*/*' }, signal: AbortSignal.timeout(opts.buffer ? 600000 : 90000) }, opts.init || {})); }
    catch (e) { console.log('  network error', e.message); await sleep(5000 * (i + 1)); continue; }
    if (res.status === 429 || res.status >= 500) {
      const ra = +res.headers.get('retry-after') || 0; const wait = Math.max(ra * 1000, 8000 * (i + 1));
      console.log('  ' + res.status + ', waiting ' + Math.round(wait / 1000) + ' s'); await sleep(wait); continue;
    }
    if (!res.ok) throw new Error(res.status + ' ' + url.slice(0, 120));
    return opts.buffer ? Buffer.from(await res.arrayBuffer()) : res.text();
  }
  throw new Error('gave up on ' + url.slice(0, 120));
}
async function sparql(q) {
  const txt = await get('https://query.wikidata.org/sparql', { accept: 'application/sparql-results+json',
    init: { method: 'POST', body: new URLSearchParams({ query: q }), headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' } } });
  const j = JSON.parse(txt);
  return j.results.bindings.map(b => { const o = {}; for (const k in b) o[k] = b[k].value.replace('http://www.wikidata.org/entity/', ''); return o; });
}
const cachePath = id => path.join(CACHE, id + '.json');

// Taxa: wild animals and plants by their English names, with each one's parent chain so the builder can tell
// which class it belongs to without slow "all descendants of" queries. The names come from:
//   1. the taxon common names (P1843, English) of every taxon with at least one Wikipedia article, at any rank;
//   2. the English Wikipedia title and the English label when they are not the scientific name ("Ant" for
//      Formicidae, "Tardigrade", "Meerkat"), asked for one sitelink count at a time from 7 up (6 runs past the
//      endpoint's 60 s), and English aliases for the better-known ones;
//   3. "organisms known by a particular common name" (Q55983715: monkey, wasp, coral, trout), which are not taxa:
//      each is placed by the taxon it names (P171, else P13176) or is a kind of (P279);
//   4. fossil genera (dinosaurs go by their scientific names).
// Titles, labels and aliases are kept only when they read as a common name (see `ok`): other scientific names of
// the same taxon and "Artia (plant)" are dropped. The download is kept in cache/taxa-raw.json; TAXA_RAW=1 works
// the names out again from that file without asking Wikidata.
async function taxa() {
  const RAWF = path.join(CACHE, 'taxa-raw.json');
  const isQ = q => typeof q === 'string' && /^Q\d+$/.test(q);
  const titleOf = u => { try { return decodeURIComponent(String(u).replace('https://en.wikipedia.org/wiki/', '')).replace(/_/g, ' '); } catch (e) { return ''; } };

  async function download() {
    // one query, two tries at most; a reply cut off part-way is the 60 s limit, so it is not asked a third time
    const once = async q => {
      const txt = await get('https://query.wikidata.org/sparql', { accept: 'application/sparql-results+json',
        init: { method: 'POST', body: new URLSearchParams({ query: q }), headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' } } }, 2);
      return JSON.parse(txt).results.bindings.map(b => { const o = {}; for (const k in b) o[k] = b[k].value.replace('http://www.wikidata.org/entity/', ''); return o; });
    };
    const batches = async (ids, make, each, what) => {
      for (let i = 0; i < ids.length; i += 2500) {
        const part = ids.slice(i, i + 2500);
        each(await sparql(make(part.map(q => 'wd:' + q).join(' '))), part);
        if ((i / 2500) % 10 === 0) console.log('  taxa ' + what, i, '/', ids.length);
        await sleep(1000);
      }
    };
    const rows = await sparql(`SELECT ?item ?sl ?par ?cn WHERE { ?item wdt:P1843 ?cn . FILTER(lang(?cn)="en") ?item wikibase:sitelinks ?sl . FILTER(?sl >= 1) ?item wdt:P171 ?par . }`);
    console.log('  taxa: common-name rows', rows.length);
    const fossils = await sparql(`SELECT ?item ?sl ?par ?label WHERE { ?item wdt:P31 wd:Q23038290; wdt:P105 wd:Q34740; wikibase:sitelinks ?sl . FILTER(?sl >= 1) ?item wdt:P171 ?par . ?item rdfs:label ?label FILTER(lang(?label)="en") }`);
    console.log('  taxa: fossil genera', fossils.length);
    // taxa whose English Wikipedia article is not titled with the scientific name, best known first
    const titled = [], seen = new Set();
    const bands = [[60, 0], [40, 60], [30, 40], [25, 30], [20, 25]]; for (let n = 19; n >= 7; n--) bands.push([n, n]);
    for (const [lo, hi] of process.env.TAXA_BANDS ? JSON.parse(process.env.TAXA_BANDS) : bands) {
      const where = lo === hi ? `?item wikibase:sitelinks ${lo} . BIND(${lo} AS ?sl)` : `?item wikibase:sitelinks ?sl . hint:Prior hint:rangeSafe true . FILTER(?sl >= ${lo}${hi ? ' && ?sl < ' + hi : ''})`;
      let rs;
      try {
        rs = await once(`SELECT ?item ?sl ?tn ?en WHERE { ${where} ?item wdt:P225 ?tn . ?en schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
          FILTER(lcase(str(?en)) != lcase(concat("https://en.wikipedia.org/wiki/", replace(?tn, " ", "_")))) }`);
      } catch (e) { console.log('  taxa titles: stopped at ' + lo + ' sitelinks (' + String(e.message).slice(0, 60) + ')'); break; }
      for (const r of rs) if (!seen.has(r.item)) { seen.add(r.item); titled.push(r); }
      console.log('  taxa titles, sitelinks ' + lo + (lo === hi ? '' : hi ? '-' + (hi - 1) : '+') + ':', rs.length);
      await sleep(1500);
    }
    const groups = await sparql(`SELECT ?item ?sl ?label ?en (GROUP_CONCAT(DISTINCT ?par; separator="|") AS ?pars) (GROUP_CONCAT(DISTINCT ?t; separator="|") AS ?ts) (GROUP_CONCAT(DISTINCT ?sub; separator="|") AS ?subs) (GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts)
      WHERE { { ?item wdt:P31 wd:Q55983715 } UNION { ?item wdt:P13176 ?x } ?item wikibase:sitelinks ?sl . FILTER(?sl >= 1) ?item rdfs:label ?label FILTER(lang(?label)="en")
        OPTIONAL { ?item wdt:P171 ?par } OPTIONAL { ?item wdt:P13176 ?t } OPTIONAL { ?item wdt:P279 ?sub } OPTIONAL { ?item skos:altLabel ?alt FILTER(lang(?alt)="en") }
        OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> } } GROUP BY ?item ?sl ?label ?en`);
    console.log('  taxa: common-name groups', groups.length);
    // scientific name, rank, parent, label and title of: the titled ones, the named ones with 6+ sitelinks (the
    // rest keep just their common names) and the fossil genera a pageview count could matter for
    const slOf = {}; for (const r of rows) slOf[r.item] = +r.sl;
    const want = [...new Set(titled.map(r => r.item).concat(fossils.filter(r => +r.sl >= 8).map(r => r.item), Object.keys(slOf).filter(q => slOf[q] >= 6)))];
    if (process.env.TAXA_MAX) want.length = Math.min(want.length, +process.env.TAXA_MAX); // for a quick trial run
    const details = [], aliases = [];
    await batches(want, v => `SELECT ?item ?tn ?rank ?par ?label ?en WHERE { VALUES ?item { ${v} } OPTIONAL { ?item wdt:P225 ?tn } OPTIONAL { ?item wdt:P105 ?rank } OPTIONAL { ?item wdt:P171 ?par } OPTIONAL { ?item rdfs:label ?label FILTER(lang(?label)="en") } OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> } }`, rs => { for (const r of rs) details.push(r); }, 'details');
    const known = new Set(titled.filter(r => +r.sl >= 15).map(r => r.item).concat(Object.keys(slOf).filter(q => slOf[q] >= 15)));
    await batches(want.filter(q => known.has(q)), v => `SELECT ?item ?alt WHERE { VALUES ?item { ${v} } ?item skos:altLabel ?alt FILTER(lang(?alt)="en") }`, rs => { for (const r of rs) aliases.push(r); }, 'aliases');
    // parent chains: everything above what we have, level by level
    const parent = {};
    for (const r of rows) parent[r.item] = r.par;
    for (const r of fossils) if (!(r.item in parent)) parent[r.item] = r.par;
    for (const r of details) if (r.par && !(r.item in parent)) parent[r.item] = r.par;
    const crawl = async () => {
      let todo = [...new Set(Object.values(parent))].filter(q => isQ(q) && !(q in parent)), level = 0;
      while (todo.length && level < 60) {
        level++; console.log('  taxa level', level, todo.length);
        await batches(todo, v => `SELECT ?item ?par WHERE { VALUES ?item { ${v} } OPTIONAL { ?item wdt:P171 ?par } }`, (rs, part) => {
          for (const r of rs) if (!(r.item in parent)) parent[r.item] = r.par || null;
          for (const q of part) if (!(q in parent)) parent[q] = null; // deleted or merged items
        }, 'parents');
        todo = [...new Set(Object.values(parent))].filter(q => isQ(q) && !(q in parent));
      }
    };
    await crawl();
    // what the groups point at: which of those are taxa, and their chains
    const gids = new Set(groups.map(r => r.item));
    const targets = [...new Set(groups.flatMap(r => [r.pars, r.ts, r.subs].join('|').replace(/http:\/\/www\.wikidata\.org\/entity\//g, '').split('|')))].filter(q => isQ(q) && !(q in parent) && !gids.has(q));
    await batches(targets, v => `SELECT ?item ?par WHERE { VALUES ?item { ${v} } ?item wdt:P171 ?par }`, rs => { for (const r of rs) if (!(r.item in parent)) parent[r.item] = r.par; }, 'group targets');
    await crawl();
    return { rows, fossils, titled, groups, details, aliases, parent };
  }

  function digest(raw) {
    const parent = raw.parent, names = {}, sl = {}, label = {}, rank = {}, en = {}, tn = {}, grp = {}, cn = {}, alias = {};
    for (const r of raw.rows) { (cn[r.item] = cn[r.item] || []).includes(r.cn) || cn[r.item].push(r.cn); sl[r.item] = +r.sl; }
    for (const r of raw.titled) { tn[r.item] = r.tn; en[r.item] = titleOf(r.en); if (!(r.item in sl)) sl[r.item] = +r.sl; }
    for (const r of raw.details) {
      if (r.tn) tn[r.item] = r.tn; if (r.rank) rank[r.item] = r.rank; if (r.label) label[r.item] = r.label;
      if (r.en) en[r.item] = titleOf(r.en);
    }
    for (const r of raw.aliases) (alias[r.item] = alias[r.item] || []).push(r.alt);
    // The words common names end in ("eel", "gecko", "warbler", from two or more taxa): a title or alias ending in
    // one of them is a common name; one ending in anything else is most likely another scientific name.
    const sing = w => w.length > 4 && /ies$/.test(w) ? w.slice(0, -3) + 'y' : w.length > 3 && /[^s]s$/.test(w) && !/(us|is)$/.test(w) ? w.slice(0, -1) : w;
    const headOf = s => { const w = String(s).toLowerCase().replace(/[^a-z' -]/g, '').split(/[ -]+/).filter(Boolean); return w.length ? sing(w[w.length - 1].replace(/'s$|'/g, '')) : ''; };
    const heads = new Map();
    for (const q in cn) { const one = new Set(cn[q].map(headOf)); for (const h of one) if (h.length >= 3) heads.set(h, (heads.get(h) || 0) + 1); }
    const VOCAB = new Set([...heads].filter(([, n]) => n >= 2).map(([h]) => h));
    const LATIN = /(idae|inae|ini|ina|oidea|oidae|formes|ales|aceae|ineae|oidei|morpha|ida|acea|ata|ia|ae|a|i|us|um|is|es)$/;
    const tidy = s => String(s || '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
    // does `name` read as a common name of the taxon whose scientific name is `sci`?  how: 'title', 'label', 'alias'
    function ok(name, sci, how, links, higher) {
      name = tidy(name); sci = String(sci || '');
      if (/ \(.*\)$/.test(name)) { name = name.replace(/ \(.*\)$/, ''); how = 'alias'; } // "Grenadiers (fish)": only if it ends in a known word
      if (!name || name.length > 40 || /[^A-Za-zÀ-ɏ' -]/.test(name) || name.split(' ').length > 4) return false; // "× Cambria", emoji, other alphabets
      const a = name.toLowerCase(), b = sci.toLowerCase(); if (a === b || !/[a-z]{3}/.test(a)) return false;
      const aw = a.split(' '), bw = b.split(' '), last = aw[aw.length - 1], inVocab = VOCAB.has(headOf(name));
      if (b && aw.length === 1 && a === bw[0]) return false; // the genus alone, for a species
      const sameStem = !!b && last.slice(0, 5) === bw[bw.length - 1].slice(0, 5); // "Saxatilia labrina" for Crenicichla labrina
      if (aw.length > 1) return inVocab && !(sameStem && LATIN.test(last));
      if (inVocab) return !sameStem || !LATIN.test(last) || a.length < b.length; // "Cicada" for Cicadoidea
      if (how === 'alias' || !/^[A-Z][a-z]+$/.test(name) || /(idae|inae|oidea|formes|aceae|ales)$/.test(a)) return false;
      if (sameStem) return higher && links >= 12 && !LATIN.test(last); // Tardigrada -> "Tardigrade", not Bonelliidae -> "Bonelliinae"
      return links >= (higher ? 12 : 15); // "Meerkat", "Kenaf"
    }
    const LOW = new Set(['Q7432', 'Q68947', 'Q34740', 'Q767728', 'Q279749', 'Q3238261']); // species, subspecies, genus, variety, form, subgenus
    const add = (q, n) => { n = tidy(n).replace(/ \(.*\)$/, ''); const l = names[q] || (names[q] = []); if (n && !l.some(x => x.toLowerCase() === n.toLowerCase())) l.push(n); };
    // names, best first: the Wikipedia title, the label, the common names, then aliases
    for (const q of Object.keys(sl)) {
      const higher = rank[q] ? !LOW.has(rank[q]) : !!tn[q] && !/ /.test(tn[q]);
      if (en[q] && tn[q] && ok(en[q], tn[q], 'title', sl[q], higher)) add(q, en[q]);
      if (label[q] && tn[q] && ok(label[q], tn[q], 'label', sl[q], higher)) add(q, label[q]);
      for (const n of cn[q] || []) add(q, n);
      for (const n of alias[q] || []) if (tn[q] && ok(n, tn[q], 'alias', sl[q], higher)) add(q, n);
      if (!names[q] || !(q in parent)) { delete names[q]; delete sl[q]; } // no common name, or nothing to place it by
    }
    for (const r of raw.fossils) { if (!(r.item in sl)) sl[r.item] = +r.sl; label[r.item] = r.label; if (!rank[r.item]) rank[r.item] = 'Q34740'; }
    // the groups ("whale", "monkey", "wasp": names that are not one taxon). Named by their title and label when the
    // group is well known (5+ Wikipedias) or the name ends like a common name, and by aliases that end like one.
    // Placed under the taxon they are (P171), else under the lowest taxon that holds every taxon known by the name
    // (P13176: "whale" under Cetacea, not under the first whale listed), else under what they are a kind of (P279).
    const G = new Map(); for (const r of raw.groups) if (!cn[r.item] && !names[r.item]) G.set(r.item, r);
    const plain = s => /^[A-Za-zÀ-ɏ' -]{3,40}$/.test(s);
    const sciLike = s => /^[A-Z][a-z]+ [a-z]+$/.test(s) && !VOCAB.has(headOf(s));
    // not kinds of animal or plant: where it lives or what it does ("marine mammal", "venomous snake", "pathogenic fungus")
    const DESCRIBES = /^(list of|aquatic|marine|freshwater|fresh-water|saltwater|sea water|dangerous|cave|deep[- ]sea|oily|predatory|migratory|venomous|poisonous|grassland|gliding|feathered|non-avian|archaic|anatomically|early|european early|castrated|erroneous|pathogenic|parasitic|mycorrhizal|saprotrophic|biotrophic|bryophylous|mycophylic|pyrophilous|hyphal|hypogeous|entomopathogenic|nematophagous|carnivorous|dimorphic|bioluminscent|bioluminescent|soil|molluscan|coral reef|iron-oxidizing|gram-|coliform|last universal|domesticated|wild|feral|four|ornamental)\b|\b(concept|subgroup|group|relatives|human|humans|caveman|cro-magnon)\b| (animal|animals|creature|creatures|mammal|mammals|fungus|fungi|bacteria|plant|plants)$/i;
    const groupName = (n, links) => plain(n) && !sciLike(n) && !DESCRIBES.test(n) && (links >= 5 || VOCAB.has(headOf(n)));
    const chainOf = q => { const out = [q]; let p = parent[q], n = 0; while (p && n++ < 80) { out.push(p); p = parent[p]; } return out; };
    const lowestOver = (ts, q) => { // targets with no known parent, or that hang off the group itself, do not vote
      const chains = ts.map(chainOf).filter(c => c.length > 1 && !c.includes(q)); if (!chains.length) return null;
      let c = chains[0]; for (const o of chains.slice(1)) { const s = new Set(o), k = c.filter(x => s.has(x)); if (k.length) c = k; }
      return c[0];
    };
    const placed = new Set();
    for (const [q, r] of G) {
      const c = [r.pars, r.ts, r.subs].map(s => String(s || '').replace(/http:\/\/www\.wikidata\.org\/entity\//g, '').split('|').filter(isQ));
      const known = c[1].filter(x => x !== q && x in parent && !G.has(x));
      const p = c[0].find(x => x !== q) || (known.length ? lowestOver(known, q) : null) || (+r.sl >= 3 ? c[2].find(x => x !== q && (x in parent || G.has(x))) : null);
      if (!p || p === q) continue;
      const t = r.en ? tidy(titleOf(r.en)) : '', l = tidy(r.label);
      if (t && groupName(t, +r.sl)) add(q, t);
      if (groupName(l, +r.sl)) add(q, l);
      if (!names[q]) continue; // no usable name of its own: its aliases are not enough ("Kauz" with the alias "owl")
      // "bear" under the bear family, "turtle" under Testudines: the taxon already has the name, and as a second
      // entry below it the group would count as a kind of bear
      const key = n => sing(String(n).toLowerCase().replace(/[^a-z]/g, ''));
      if ((names[p] || []).some(n => names[q].some(m => key(m) === key(n)))) { delete names[q]; continue; }
      for (const a of String(r.alts || '').split('|').map(tidy)) if (a && /^[A-Za-z' -]{3,40}$/.test(a) && !DESCRIBES.test(a) && VOCAB.has(headOf(a))) add(q, a);
      parent[q] = p; placed.add(q); sl[q] = +r.sl; label[q] = r.label; if (t) en[q] = t; grp[q] = 1;
    }
    for (const q of placed) { // a group that only hangs off groups which were not placed goes too
      let p = q, n = 0, okay = false; while (p && n++ < 20) { p = parent[p]; if (p && !G.has(p)) { okay = true; break; } if (p && !placed.has(p)) break; }
      if (!okay) { delete parent[q]; delete names[q]; delete sl[q]; delete grp[q]; delete label[q]; delete en[q]; }
    }
    for (const m of [tn, en, label, rank]) for (const q in m) if (!(q in sl)) delete m[q];
    return { parent, names, sl, label, rank, en, tn, grp };
  }

  let raw;
  if (process.env.TAXA_RAW && fs.existsSync(RAWF)) raw = JSON.parse(fs.readFileSync(RAWF, 'utf8'));
  else { raw = await download(); fs.writeFileSync(RAWF, JSON.stringify(raw)); }
  return digest(raw);
}

// People by occupation in two steps (one query that does both runs past the 60 s limit): the people with the
// occupation and enough sitelinks, then their names in batches, leaving out anyone listed as convicted of a crime.
async function people(job) {
  const { occs, min } = job.people;
  const ids = await sparql(`SELECT DISTINCT ?item WHERE { VALUES ?occ { ${occs.map(q => 'wd:' + q).join(' ')} } ?item wdt:P106 ?occ . ?item wikibase:sitelinks ?sl . FILTER(?sl >= ${min}) }`);
  const out = [];
  for (let i = 0; i < ids.length; i += 400) {
    const v = ids.slice(i, i + 400).map(r => 'wd:' + r.item).join(' ');
    out.push(...await sparql(`SELECT ?item ?sl ?label ?en (GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts) (SAMPLE(?fl) AS ?fam) WHERE { VALUES ?item { ${v} }
      ?item wdt:P31 wd:Q5 . ?item wikibase:sitelinks ?sl . ?item rdfs:label ?label . FILTER(lang(?label)="en")
      FILTER NOT EXISTS { ?item wdt:P1399 ?crime }
      OPTIONAL { ?item skos:altLabel ?alt . FILTER(lang(?alt)="en") }
      OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> }
      OPTIONAL { ?item wdt:P734 ?f . ?f rdfs:label ?fl . FILTER(lang(?fl)="en") } } GROUP BY ?item ?sl ?label ?en`));
    await sleep(1000);
  }
  return out;
}

// Safety scan: for every Wikidata item the other jobs fetched (not species), its English description and any
// sign it doesn't belong in a school game: an adult-film or similar occupation, an adult or erotic genre, a hate
// group or neo-Nazi ideology, or a criminal conviction. build.js drops what this flags (see UNSAFE_DESC there).
// `node fetch.js safety --force --new` scans only the items the last scan has not seen and keeps its results.
async function safety() {
  const ids = new Set(), onlyNew = process.argv.includes('--new');
  const had = onlyNew && fs.existsSync(cachePath('safety')) ? JSON.parse(fs.readFileSync(cachePath('safety'), 'utf8')) : null;
  for (const f of fs.readdirSync(CACHE)) {
    if (!f.endsWith('.json') || /^(pageviews|safety|taxa)/.test(f)) continue;
    const d = JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8'));
    if (Array.isArray(d)) for (const r of d) if (r && /^Q\d+$/.test(r.item || '') && !(had && had[r.item])) ids.add(r.item);
  }
  const all = [...ids], out = had || {};
  if (had) console.log('  safety: ' + all.length + ' items not scanned yet (' + Object.keys(had).length + ' kept)');
  for (let i = 0; i < all.length; i += 300) {
    const v = all.slice(i, i + 300).map(q => 'wd:' + q).join(' ');
    const rs = await sparql(`SELECT ?item ?desc ?o ?g ?c ?x ?k WHERE { VALUES ?item { ${v} }
      OPTIONAL { ?item schema:description ?desc . FILTER(lang(?desc)="en") }
      OPTIONAL { ?item wdt:P106 ?o . VALUES ?o { wd:Q488111 wd:Q161850 wd:Q852857 wd:Q1141526 wd:Q151092 } }
      OPTIONAL { ?item wdt:P136 ?g . VALUES ?g { wd:Q185529 wd:Q599558 wd:Q1046788 wd:Q172067 wd:Q2292320 wd:Q3362070 wd:Q1361392 } }
      OPTIONAL { ?item wdt:P31 ?c . VALUES ?c { wd:Q3233801 } }
      OPTIONAL { ?item wdt:P1142 ?x . VALUES ?x { wd:Q151250 } }
      OPTIONAL { ?item wdt:P1399 ?k } }`);
    for (const r of rs) {
      const o = out[r.item] || (out[r.item] = { d: r.desc || '', f: [] });
      for (const [k, why] of [['o', 'adult occupation'], ['g', 'adult genre'], ['c', 'hate group'], ['x', 'neo-Nazi'], ['k', 'convicted']]) if (r[k] && o.f.indexOf(why) < 0) o.f.push(why);
    }
    if ((i / 300) % 20 === 0) console.log('  safety', i, '/', all.length);
    if (had && (i / 300) % 20 === 19) fs.writeFileSync(cachePath('safety'), JSON.stringify(out)); // a rerun carries on from here
    await sleep(800);
  }
  return out;
}

async function run(job) {
  if (job.id === 'taxa') return taxa();
  if (job.id === 'safety') return safety();
  if (job.people) return people(job);
  if (job.url) {
    const buf = await get(job.url, { buffer: true });
    fs.writeFileSync(path.join(CACHE, job.file), buf); return { file: job.file, bytes: buf.length };
  }
  return sparql(job.q);
}

(async () => {
  const args = process.argv.slice(2), force = args.includes('--force'), only = args.filter(a => !a.startsWith('--'));
  const list = only.length ? only.map(id => JOBS.find(j => j.id === id)).filter(Boolean) : JOBS; // in the order asked
  for (const job of list) {
    if (!force && fs.existsSync(cachePath(job.id))) continue;
    process.stdout.write(job.id + ' ... ');
    const t = Date.now();
    try {
      const out = await run(job);
      fs.writeFileSync(cachePath(job.id), JSON.stringify(out));
      console.log((Array.isArray(out) ? out.length + ' rows' : 'ok') + ' in ' + ((Date.now() - t) / 1000).toFixed(1) + ' s');
    } catch (e) { console.log('FAILED: ' + e.message); }
    await sleep(2000);
  }
})();
