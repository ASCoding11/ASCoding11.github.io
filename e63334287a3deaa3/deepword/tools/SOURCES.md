# Where Deepword's answer data comes from

`bank/*.js` is built offline by the scripts in this folder; nothing here runs in the browser.

```
node fetch.js         # Wikidata queries, GeoNames and word lists into cache/ (not committed; skips what it has)
node pageviews.js     # English Wikipedia pageviews for every article the Wikidata rows name (into cache/)
node build.js         # writes ../bank/ (heads, tails, index.js) and puts the curated part in; --report also writes
                      # cache/report.txt; --out <dir> builds into another folder; --try <list ...> only prints
node curate.js check  # the curated files (curated/): init, show, check, apply, daily (see the top of curate.js)
node curate.js apply  # only the curated part again (each list's DW_EXT.rank line, the counts, curated/SNAPSHOT.txt);
                      # needs no cache, so a curation change does not need a rebuild
node plan.js          # the year plan: calendar.txt -> ../plan.js (check, fill: see the top of plan.js)
node check-safe.js    # nothing in prompts.js, prompts-2.js or bank/ (answers, spellings, adds, shown names) matches the blocklist
node check-scores.js  # the scoring and matching checks (six values, curated lines, Daily rules, past picks, typos,
                      # tiers, plural pairs); run it after any change to the scoring code, curated/ or bank/
```

`build.js` refuses to run (exit 1, nothing written) when the cache is incomplete: a job that has not been downloaded,
a file a job needs, no pageviews, Wikidata rows the safety scan has not seen (`node fetch.js safety --force` after
adding jobs), or a feed that fails. It builds in a scratch folder, applies the curated files there, and only then
moves the files into `../bank/`, so a refused build leaves `bank/` as it was. More data for a group of lists goes in a
`sources-<group>.js` file (jobs and feeds; how a feed is written is at the top of the FEEDS section of `build.js`):
`sources-geo.js` (places), `sources-nature.js` (animals, food, science), `sources-culture.js` (pop culture, sport,
everyday life) and `sources-words.js` (rhymes and letter patterns). A group file's feed with the key of a list replaces
`build.js`'s own feed for it (`base()` keeps the old one and adds to it).

Per-question feeds: a question whose filter is a short closed list of names ("Name a river in the United States"
accepted 28 rivers; "Name a unit for measuring length or distance" 22 units) would refuse every right answer the
filter does not name. A group file can export `promptFeeds: { <question number>: '<feed key>' }`: the build runs that
feed for that one question, adds its answers to the question's list, and `curate.js apply` writes into the question's
rank data (`p[<number>].fa`) the first spelling of each feed answer the filter does not already take and the
question's own `[drop]` does not remove; the page counts those as answers to that question only. `node build.js --try
<list>` prints, per question, how many answers the feed gives and how many of them the filter already took. Used for
capitals by continent, rivers in the US and in Europe, Caribbean islands, languages of Europe and of Asia, landmarks in
Europe and in the US (`sources-geo.js`), and metals, units of length and units named after a person
(`sources-nature.js`).

Then run `node check.js` in `../../mainstream/` (it reads `prompts.js`, not `bank/`, but run it anyway after any bank change).

| Source | What we take | Licence |
|---|---|---|
| [Wikidata](https://query.wikidata.org) (SPARQL) | names, English aliases, sitelink counts and English Wikipedia titles of countries, rivers, mountains, breeds, foods, films, games, people by occupation, species (by parent taxon) and the rest listed in `sources.js` and the `sources-<group>.js` files (for "a cartoon character" and "a video game character": the animated, anime and video game characters that have an article in some Wikipedia, less one adult cartoon universe and the legendary figures such as Santa Claus) | CC0 |
| [Wikimedia pageviews](https://www.mediawiki.org/wiki/Extension:PageViewInfo) (Wikipedia API, `prop=pageviews`) | daily human views of each English Wikipedia article over the last 60 days; we keep the median day | CC0 |
| [GeoNames](https://www.geonames.org/export/) `cities5000` (`cities1000`, towns of 1,000+, when a sources file has the `geonames1000` job), `countryInfo` | towns and cities of 5,000+ people, their population, country, state and other spellings | **CC BY 4.0**: "Contains data from GeoNames (geonames.org)" |
| [Linguabase](https://huggingface.co/datasets/linguabase/linguabase) `vocabulary.core` and `categories` | familiarity score of words and names; extra plain words for the word prompts; the core-vocabulary members of a few categories (fruits, tools, jobs, colours, toys, desserts and so on, see `LBFEEDS` in `build.js`) | CC0 |
| [hackerb9/gwordlist](https://github.com/hackerb9/gwordlist) | Google Books word ranks (fallback familiarity; extra words must appear in it) | CC BY 3.0 |
| Abyssal (archived, this repo) | its hand-written prompts and answers, tiers turned into weights 5 to 1 | ours |
| [ENABLE](https://github.com/dolph/dictionary) word list (`enable1.txt`, the Enhanced North American Benchmark Lexicon) | every plain word the word prompts did not already have, after the school-safe filter; names only, no familiarity (such a word scores as a deep one) | public domain |
| [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict) (`cmudict.dict`, the `cmudict` job in `sources-words.js`) | how words are said, only to work out which words rhyme (the rhyme lists); no pronunciations are shipped | BSD-style (Carnegie Mellon University) |
| [Princeton WordNet 3.1](https://wordnet.princeton.edu/) (some of the `bank/l-y_*.js` lists) | names of kinds of things (plants, tools, vehicles, foods, sports and so on), by category; no definitions | WordNet licence (free for any use with its notice, below) |
| [Datamuse API](https://www.datamuse.com/api/) | suggestions of words with a similar meaning, for the "a word that means …" lists, checked by hand | free to use, credit asked for |
| Unicode emoji names (`unicode-emoji-json`) | the names of emoji, for "something that has its own emoji" | Unicode licence / MIT |
| The curated lists (`curated/*.txt`) | what people actually say for each list, most said first; the lures, gems and deep answers; answers and spellings added by hand; wrong data answers dropped; which prompts suit the Daily | ours: written for this game with model help and checked line by line against the lists (`curate.js check`); nothing taken from any other game |

The year's questions (`../prompts-2.js`, December 2026): their lists were not built by `build.js`. A one-off script read Wikidata (CC0; names, English aliases, sitelinks), GeoNames `cities1000` (CC BY 4.0, credited in the page footer) and WordNet, left out what the safety rules below leave out (the same blocklist, criminal convictions, adult occupations and genres, R/NC-17 films, M/AO/PEGI 18 games), and wrote the names into `bank/l-y_*.js` under the hand-written ones, best known first. For some surname, brand and word-origin lists it also looked at which Wikipedia or Wiktionary category a name is in, only to decide what belongs; no text was copied from either. Those files are the only copy: `build.js` carries them over as they are, and corrections go in `curated/l-y_*.txt` (`[add]`, `[drop]`), then `node curate.js apply`.

WordNet's licence notice:

```
This software and database is being provided to you, the LICENSEE, by
Princeton University under the following license.  By obtaining, using
and/or copying this software and database, you agree that you have
read, understood, and will comply with these terms and conditions.:

Permission to use, copy, modify and distribute this software and
database and its documentation for any purpose and without fee or
royalty is hereby granted, provided that you agree to comply with
the following copyright notice and statements, including the disclaimer,
and that the same appear on ALL copies of the software, database and
documentation, including modifications that you make for internal
use or for distribution.

WordNet 3.1 Copyright 2011 by Princeton University.  All rights reserved.

THIS SOFTWARE AND DATABASE IS PROVIDED "AS IS" AND PRINCETON
UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES, EXPRESS OR
IMPLIED.  BY WAY OF EXAMPLE, BUT NOT LIMITATION, PRINCETON
UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES OF MERCHANT-
ABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE
OF THE LICENSED SOFTWARE, DATABASE OR DOCUMENTATION WILL NOT
INFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR
OTHER RIGHTS.

The name of Princeton University or Princeton may not be used in
advertising or publicity pertaining to distribution of the software
and/or database.  Title to copyright in this software, database and
any associated documentation shall at all times remain with
Princeton University and LICENSEE agrees to preserve same.
```

Not used: IMDb (non-commercial only), wordfreq data (CC BY-SA), any other game's prompt, answer or ranking lists, Wikipedia article text.

Network notes (18 Nov 2026): the US Social Security baby-names file (ssa.gov) was blocked by the network, so first names barely grew (Wikidata given names, Linguabase's girls' names). Wikidata's endpoint timed out on a world-wide "every settlement with a population" query, so towns and cities come from GeoNames instead, and on people-by-occupation queries done in one step, so `fetch.js` does those in two (the people, then their names in batches). The per-article pageviews REST API allowed only about 2 requests a second, so `pageviews.js` uses the Wikipedia API's 60-day views, 50 articles a request (the API fills in only a few per reply and says where to carry on; run it in slices with `PV_SLICE=k/n` to share the work). Some Wikidata classes gave nothing useful (Pokémon species, chemical compounds, stage musicals) or too much ("kinds of sport", "kinds of tool", every singer listed as a composer); those lists use prompts.js, Abyssal and Linguabase instead.

School-safe filter: `blocklist.js` (hashed words, and hashed starts of words for look-alikes), the `safety` job in `fetch.js` (descriptions and flags of every Wikidata item; `build.js` drops adult, hate-group, neo-Nazi and convicted ones and those whose description says they are known for crimes, with a short `KEEP` list) and `check-safe.js`, which fails if anything in `prompts.js` or `bank/` still matches. HARD words (sexual, slurs, swearing, hate groups, drugs) drop any added answer; SOFT words (alcohol, gambling, tobacco, weapons, violence) drop answers from Wikidata but not Abyssal's hand-checked ones. People Wikidata lists as convicted of a crime are left out, and so are video games rated ESRB M/AO or PEGI 18 and films rated R or NC-17. The hand-written lists in `prompts.js` are not filtered here.

Fame (how well known an answer is, inside its list) is a weighted mean of percentiles: pageviews 3, the hand weight 2 (an answer that is only in the data counts as 0.25), Linguabase familiarity 2 (an added answer that isn't among Linguabase's familiar words counts as 0.1), population 2, sitelinks 1. Plain words use Linguabase familiarity directly. Points no longer come from fame: the curated files say what people say (`said()` and `rankInfo()` in `index.html`), and an answer only the data knows scores as a deep one. Fame orders the hand-written answers where a list is not curated yet and decides whether a word that is only in the bank file counts as familiar.

Merging (see the top of `build.js`): a source answer is an answer the list already has when one of its names is a spelling of a hand-written answer, when the name it is shown under is already an answer, or when that name is one stray plural, a space or the game's `canon()` away from one (its names become spellings of that answer; the hand-written answer wins). An answer only the data knows is shown under its English Wikipedia title when it has one. A name that one thing is shown under beats another thing's alias, and a spelling a stray plural or a space away from a different answer is not added, nor is a stray plural of one of the answer's own spellings (the game reads "foxes" as "fox" anyway), so no list gets two answers a stray plural apart from the data (`check-scores.js` checks; the hand-written pairs that are meant are in `fixtures/plurals.txt`).

Files: each list's head file (`bank/<file>.js`) holds every hand-written answer (with the spellings the data added), every answer a curated file names and the 400 best-known others, with fame; the rest is in tail files (`bank/<file>.<k>.js`, about 600 KB each, names only) that the page loads after the head. A tail under 40 KB stays in the head. Since the curated files decide what people say, fame now only orders the hand-written answers of a list nobody has curated yet, picks the head's 400, and is what `curate.js show` sorts by.

The bank in `bank/` was built on 9 Dec 2026 with every job downloaded and the safety scan complete (`node fetch.js safety --force --new` scans only the rows it has not seen). Pageviews were fetched on 6 Dec 2026; about 136,000 article titles from the jobs downloaded after that (mostly species, films, games, mountains and characters that the older jobs did not have) have none yet, so their fame comes from the other signals. Running `node pageviews.js` (best-known first; it can be stopped and run again) and then `node build.js` changes only the order of answers and which ones go in a head file, never which answers count. `cache/countryInfo.txt`, `cache/lb_categories.tsv.gz` and the unzipped `cities5000.txt` / `cities1000.txt` have no job in `sources.js`: download and unzip them by hand (the build names what is missing).
