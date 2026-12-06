# How to write a feed for tools/build.js (the contract for tools/sources-<group>.js)

A file `tools/sources-<group>.js` (group: lower-case letters and digits) exports

```js
module.exports = (helpers) => ({ jobs: [ ... ], feeds: { '<key>': <feed>, ... } });
```

- `helpers` here are the query helpers of sources.js (`things, people, V, HEAD, TAIL`) for writing **jobs** (what
  fetch.js downloads into `cache/<id>.json`). A job with the id of one in sources.js replaces it.
- `feeds` says which downloaded rows become answers of which list. build.js reads it through
  `require('./sources.js').extras` (`[{file, feeds, jobs}]`, files in alphabetical order).

## The key

`'<key>'` is a list name in prompts.js (`rivers`, `allanimals`, `ab_knots`), or `'~<index>'` for a prompt whose
answers are written inline (index in `BANK.prompts`, e.g. `'~13'`). A key no prompt uses is not an error: build.js
prints it under "feeds for lists no prompt uses" and skips it (the prompt can be added later).

## The feed

A feed is **either** of these two; both must return an array of *source answers* (below):

1. **A string: the body of a function.** build.js compiles it once with
   `new Function(...names, body)` and calls it with the helpers listed below as arguments, so the body uses them
   as plain names and ends in `return [...]`:
   ```js
   feeds.rivers = "return ab('a river').concat(things('rivers'), things('rivers10'));";
   ```
2. **A function of one argument,** the same helpers as one object:
   ```js
   feeds.rivers = h => h.ab('a river').concat(h.things('rivers'), h.things('rivers10'));
   ```

A feed **replaces** build.js's own `FEEDS` entry for that key. Call `base()` to keep it and add to it:
`"return base().concat(things('volcanoes_gvp'));"`. When two sources files give the same key, the later file
(alphabetical) wins and its `base()` is the earlier file's feed. The Linguabase category members in `LBFEEDS`
(build.js) are still added on top of whatever the feed returns.

A feed that throws, or returns something that is not an array of source answers, stops the build (exit 1, nothing
written) and says which key in which file. Try one without writing anything:
`node tools/build.js --try rivers allanimals` (prints each list's size, what was added and a sample).

## Helpers a feed can use (the names in scope of a string feed; the properties of `h`)

| helper | what it returns |
|---|---|
| `things(id, rowFilter, opts)` | the rows of `cache/<id>.json` for which `rowFilter(row)` is true (all when left out), each made into a source answer by `fromRow`. Rows the safety scan flags are dropped. |
| `people(id, rowFilter)` | the same for a people job; each answer also carries `last` (the family name), which becomes a spelling when only one person in the list has it |
| `taxa(under, opts)` | every named taxon in `cache/taxa.json` at or below one of the Wikidata ids in `under` (an array; `tx('birds','sharks')` gives the ids in `T`, and throws on a key `T` does not have). `opts`: `minSl` least sitelinks (default 12); `ranks` `'low'` (default: species, genus, subspecies, and taxa whose rank the cache does not hold, which are the little-known ones; no groups), `'all'` (any rank, and the groups: "ant", "shark", "tardigrade", "whale") or an array of rank ids; `not` an array of ids whose branches are left out; `latin: true` puts the scientific label first (fossil genera); `maxAlts`. Its answers carry `weak: true` (see below). |
| `placesWhere(fn)` | GeoNames towns of 5,000+ people for which `fn(r)` is true; `r = {label, alts, pop, cc, a1}` (`cc` ISO country code, `a1` state or region code). Answers carry `pop`. |
| `ab(question)` | the archived Abyssal game's hand-written answers to that question, as hand-checked answers with weights |
| `lb(...categories)` | the core-vocabulary members of those Linguabase categories |
| `rows(id)` | the raw rows of `cache/<id>.json` (`[]`, and the build is refused as incomplete, when the file is missing) |
| `has(field, qid)` | true when a `'|'`-separated field of Wikidata ids holds `qid` |
| `fromRow(row, opts)` | one Wikidata row `{item, label, alts, sl, en, pop, ...}` as a source answer, or `null` (flagged by the safety scan, or its name is blocked). The English Wikipedia title goes first when the row has one (and the answer gets `title: true`), then the label, then the aliases; a title that only adds where a place is ("Paris, Texas" for the label "Paris") stays a spelling behind the label. |
| `entry(shown, spellings, extra)` | a source answer made by hand: `shown` a string, `spellings` an array of strings (optional), `extra` any of `{sl, pv, pop, q, w, hand, last, title}`. Cleaned and school-safe-filtered like the rest; `null` when the shown name is blocked. |
| `namesOf(label, alts, opts)` | the cleaning step by itself: `[shown, spelling, ...]` from a label and a `'|'`-separated string of other names |
| `base()` | what the feed this one replaces returns (`[]` when there is none) |
| `norm(s)`, `clean(s)` | the game's normalising; build.js's tidy-up of a Wikidata name (drops "(…)", `;`, `:`, `|`) |
| `pvOf(title)` | median daily English Wikipedia pageviews of an article title, or `null` |
| `T`, `tx(...keys)` | taxon ids by name (`T.birds`), and a list of them |
| `CONT`, `COUNTRY_CONT`, `ISO_CONT`, `inCont(cc, ...codes)` | continent ids; Wikidata country id -> its continents ('|'-separated ids); ISO country code -> GeoNames continent code (AF AS EU NA OC SA AN); test for the latter |
| `SEASIA`, `MIDEAST`, `EASTEU` | arrays of ISO country codes |
| `okGame(row)`, `okFilm(row)`, `ANIMATED` | not rated ESRB M/AO or PEGI 18; not rated R/NC-17; genre ids of animated films |

`opts` of `things`, `fromRow`, `namesOf`: `maxAlts` the most names one answer keeps, the shown one included
(default 10); `digits: true` keeps spellings with three or more digits in a row; `hand: true` marks the names as
hand-checked (the SOFT blocklist words, such as weapons and alcohol, are then allowed; HARD ones never are).

## A source answer

```js
{ names: ['Shown Name', 'other spelling', ...],  // required; raw text, the first is the name shown
  sl: 87, pv: 1200, pop: 500000,                 // optional fame signals: sitelinks, pageviews a day, population
  q: 'Q123',                                     // optional Wikidata id
  title: true,                                   // names[0] is the English Wikipedia title (the best-known name)
  last: 'Lincoln',                               // optional family name (people)
  weak: true,                                    // its other names are folk names (taxa() sets this): see rule a
  hand: true, w: 4 }                             // hand-checked, with its 1-5 commonness weight (5 = said first)
```

Use the helpers to make them (they clean the names and apply the school-safe filter). If a feed changes `names`
itself (adding "Yalu" beside "Yalu River"), that is fine: build.js checks every name of every source answer
against the blocklist again, drops a blocked spelling, and drops the answer when its shown name is blocked.

## What build.js then does with a list's source answers (so a feed does not have to)

The hand-written list comes first, then the feed in feed order. A source answer **is an answer the list already
has**, and only adds its names to it as spellings, when

- **a.** one of its names is a spelling of a hand-written answer (prompts.js, or a hand-checked `ab()` answer):
  "United Kingdom", also called UK, is the hand-written "UK". For a `weak` source answer (taxa) only the name it is
  shown under counts, or another name its shown name ends in ("Giant panda", also called panda, is the hand-written
  "panda"; a pike that is called "wolf" somewhere is not the wolf). A person is also the hand-written answer that is
  just their family name ("Abraham Lincoln" is "Lincoln"), never one written with a different first name.
- **b.** the name it is shown under (`names[0]`) is already an answer or a spelling of one.
- **c.** that name is **one stray plural** (s, es), **only spaces or hyphens**, or the game's `canon()` (doubled
  letters, ph/f, our/or, ise/ize, ae/e, oe/e; five letters or more) away from an answer. The hand-written answer
  wins; of two answers from the data the better known one (pageviews, else sitelinks, else population) gives the
  name that is shown.
- **d.** one of its other names is what an answer from the data is shown under, or the other way round, and the two
  are not different Wikidata items (`q`): Wikidata's "Frankfurt", also called Frankfurt am Main, is GeoNames'
  "Frankfurt am Main"; the Chu River is not the Pearl River just because "Chu River" is also an old name for it.

Otherwise it is a **new answer**, shown under its best-known name: the first `title: true` name a source gives it,
else the first source's first name. Then:

- Its other names are added afterwards, each only if no answer has that spelling yet and it is not a stray plural
  or a space away from a *different* answer's spelling (the game reads those as that other answer anyway). So the
  name one thing is shown under always beats another thing's alias. A name that is a stray plural of one of the
  answer's *own* spellings ("snakes" for "snake", "foxes" for "fox") is not listed either: the game reads it as the
  answer anyway, and a listed "snakes" would make the game take "snak" for "snake" as well.
- Fame is worked out inside the list from `pv`, `sl`, `pop`, the hand weight and Linguabase familiarity.
- The hand-written answers' new spellings, every answer a curated file names and the 400 best-known new answers go
  in the head file with fame; the rest go in tail files of about 600 KB, names only (a tail under 40 KB stays in
  the head).

So order a feed best source first (`ab(...)` before `things(...)`), and do not de-duplicate or sort.

## Trying a feed, and what stops a build

`node tools/build.js --try rivers ~13` builds just those lists and prints, for each: its size (and the size in the
committed bank), where the feed came from, how many source answers it gave and how many were folded or refused, the
head and tail sizes, the hand-written answers that gained spellings, and the best- and least-known answers from the
feed. It writes nothing and runs with an incomplete cache (it says what a real build would refuse).

A real build (`node tools/build.js`, or `--out <dir>`) refuses, exit 1 and nothing written, when: a job in
`sources.js` or a `sources-<group>.js` has no `cache/<id>.json` (or its `file` is gone); `rows(id)` is asked for a
file that is not there; there are no pageviews; **any Wikidata row a feed uses is not in the safety scan** (run
`node tools/fetch.js safety --force` after downloading new jobs); or a feed does not compile, throws or returns
something else than an array of source answers. `--out <dir> --allow-missing` builds anyway, for a look, and writes
`NOT-FOR-SHIPPING.txt` into the folder.
