# Lead's running state (update as things finish)

## Background workflows (task id, run id)
- build-engine wi1latq1x wf_f9e7ed8d-4e0: core/screens/tools DONE; pilot (fruits, states, melts, animals, allanimals) RUNNING -> writes CURATOR_BRIEF.md
- expand-sources wufi22275 wf_edb756fb-c0e: geo DONE; nature RUNNING; culture RUNNING
- A4 (prompt-level [add]/[drop], es-plural fix, daily closed-set rule) w2fbz8iyi wf_33d9086b-e23: implement -> review. Spec: SPEC-A4.md
- sources:words (rhymes via CMUdict, pattern lists via ENABLE) w00776o78 wf_103bb19a-000 -> tools/sources-words.js + buildNotes
- curation wave 1a (188 plain lists of geo/life/sports, 51 batches; wave-1a.json groups 0..9):
  g0 wtqk1e4bt wf_7fc21147-b6a | g1 wa8sgbvdf wf_7d9bb501-472 | g2 ws7777je5 wf_06a62b48-448 | g3 wm1acrxn0 wf_3d65e8eb-3d5
  g4 waun1fdof wf_946d8c23-541 | g5 wex2n51y4 wf_c52429b2-6ce | g6 wt61w0fbq wf_29e65210-1e4 | g7 wjda8vwfj wf_6debabe3-bcb
  g8 wh97f9mht wf_68cf8860-41c | g9 wtff8cpzt wf_9e84f6ea-89a
  script: /root/.claude/projects/-home-user-ASCoding11-github-io/8bf4734d-3efb-5df3-8cbb-28e213e5115b/workflows/scripts/deepword-curate-wf_2a4f2645-d15.js
  args form: {"batches":[["cat","list","list"],...]}  (node mkwave.js <name> <cats|A4> <nWorkflows>; waves-done.json = lists not to re-batch)
- pageviews: two background node processes (PV_SLICE 0/2, 1/2), logs pv0.log pv1.log; re-run after new jobs are downloaded

## Curators' environment
- frozen tools + expanded bank snapshot: cur-env/ (bank built 23:42 without curated; tools/curated and tools/cache are symlinks to the repo)
- guide: CURATOR_GUIDE.md (mine), CURATOR_BRIEF.md (pilot's, when it exists); helper cur-env/tools/probe.js
- REFRESH cur-env (cp index.html, tools/*.js; rebuild bank) when A4 lands and when nature/culture/words feeds are final

## Still to launch
- wave 1b: plain lists of animals, food, science, pop, words (260) after nature/culture/words feeds settle + cur-env refresh
- wave 2: the 46 "A4" lists + merged lists (allanimals, allcities, produce) after A4 lands; pilot lists get a verify pass
- build round 2 (one agent, after sources finish): promptFeeds -> p[idx].a (geo feeds rivers_us etc. for prompts 8,9,10,23,24,31,35,36,39,40),
  geo buildNotes (unzip cities1000 in fetch.js, blocklist exceptions Erta Ale/Negros/Rio Negro, norm dotless i, "Mount Fuji mount" generic-word expansion,
  SOURCES.md), download jobs for countryInfo.txt / lb_categories.tsv.gz, words buildNotes, 508 answers lost vs committed bank: adjudicate
- then: fetch remaining jobs, safety --force, pageviews top-up, REAL build to bank/, curate apply, check-safe, check-scores
- daily editor pass -> daily.txt -> DAILY_POOLS era (2026-12-12 or later, >= 7 days ahead of ship)
- tiers.txt from probes; re-measure probe acceptance (baseline: deep 82.3%, variants 61.9%)
- review workflow; browser tests desktop/phone; README bullet, SOURCES.md, news entry (kind feature, Spanish), commit + push (no PR)
- verified: tools/fixtures/picks.json equals original code (5f8fd2a) for 120 days

## 2026-12-06 00:30 UTC: a monthly spend limit stopped every running agent
Finished before the stop (reports in notes/agent-reports.json):
- engine (core, screens, tools) and the pilot (fruits, states, melts, animals, allanimals; CURATOR_BRIEF.md written)
- sources: geo DONE, nature DONE; culture FAILED part-way (tools/sources-culture.js partly edited)
- curation wave 1a, FIRST curator done for 12 batches (no second-curator check yet for any):
  ~13 ~14 ~15 ~19 | monarchies equator_tropics commonwealth arabic_countries | lakes landlocked spanish french |
  southern_hemisphere pop_50m flag_stars flag_green | cities_africa africa europe |
  cities_easteurope cities_ireland cities_southamerica cities_brazil | countries_7 countries_8 countries_1vowel hot_places |
  ~32 deserts currencies flags_red | med_coast mena central_caribbean ex_ussr_yugoslavia |
  eu bigcountries smallcountries mexstates | flag_two_colours flag_rwb countries_no_a countries_6 |
  euro_countries dollar_countries left_driving borders_russia_china
- the other 39 wave-1a batches FAILED part-way: their curated files may be half done (the guide tells the next curator to improve, not overwrite)
- A4 FAILED part-way: page side (rankData a/d, entriesOf adds/drops, ES plural rule) is in index.html and parses; curate.js has 196 changed lines, state unknown -> must be finished and reviewed
- sources:words FAILED part-way: tools/sources-words.js exists, unfinished
- resume any curate run: Workflow({scriptPath: <workflows/deepword-curate-...js>, resumeFromRunId: <run>, args: <same>}) replays finished agents from cache

## 2026-12-06 00:40-01:30 UTC: restarted
- RESUMED all 10 wave-1a curate runs (same run ids and args; new task ids wk9r6udeo wt0xlipww wxd3hno3o wye6uj761
  wyic49iv6 w1oqkmjx6 w2a8fhfy7 wnpz0ol0m wg1ul78es w80ult1wh): finished curators replay, the rest and every verify run
- sources continuation (culture + words, continue from the partial files) w71fq5pns wf_4a1b016a-a08
- A4: DONE and tested end to end (cur-a4 test files: tropical fruit takes sapodilla/ackee/quenepa, refuses kiwi;
  sport on wheels takes go-karting/soapbox derby, drops triathlon). Moving a spelling between answers works.
- cur-env tools refreshed (index.html, curate.js, check-safe.js, check-scores.js, guard.js; bank unchanged)
- engine fixes (index.html region), all with tests (tests-core/t11-guard-places.js; t0 t3 t4 t5 t7 t8 t11 pass on
  strip/ = repo with no curated part):
  * guard names: tools/guard.js; curate.js apply writes each list's q (names guess() leaves alone: a well-known
    name that is an answer of the same kind in some list, 1-2 edits from a known answer). cur-env bank: 6,126
    names in 421 lists, 53 KB. Iceland/Australia/South America/Marco/Money get a button; Franc/Germane still fixed.
  * "Houston Texas", "Paris, France", "Austin TX USA" on geography prompts (placeOnly, quals())
  * STRIP2: isle of / island of / desert (also on top of STRIP: "Mount Escalante Desert")
  * plurals only cut back to 3+ letters ("gas" is not GA)
  * t8-compat updated for the two intended plural changes
- blocklist: check-safe ALLOW gained Bras d'Or, Fagnano, Faguibine, Erta Ale, Negros, Negro River, cockatiel,
  Emily Dickinson, shitake, analgesic...; build.js now honours ALLOW (it did not before: cockatiel was dropped)
- CURATOR_BRIEF.md: "Problems the lead has fixed" section (curators told not to work around them)
- TODO from the nature report (nature-report.txt): T table wrong ids in build.js, safety/pageviews, sciences drops

## 2026-12-06 build round 2 (lead, while culture/words and wave 1a run)
- build.js T table: wrong taxon ids fixed (marsupials, rays, snakes, turtles, squamates, cephalopods, pinnipeds,
  sirenia, pterosaurs; ids may be arrays; tx() throws on an unknown key); lizards = squamates minus snakes; trees from
  ab('a tree'); sciences drop non-sciences (NOT_SCIENCE regex: technology, mythology, astrology, theology...)
- sources-geo.js words() case-blind (gw.txt capitalises Club/Rock/Golden), so bare everyday-word places are refused
- plurals: ies<->y and ves<->f/fe both ways in index.html levelA, build.js plurals()/pluralOf(), check-scores check 8
  (10 hand-written pairs allow-listed in fixtures/plurals.txt)
- PER-QUESTION FEEDS (SPEC A7): sources-geo.js promptFeeds {8,9,10,23,24,31,35,36,39,40}; build.js PROMPT_FEEDS,
  buildList track map, --try prints per-prompt feed stats; curate.js apply writes p[idx].fa (first spellings, after
  curated a, minus filter passes, minus [drop], deduped); index.html rankData merges fa; check-scores check 2 ignores
  q/fa; check-safe scans fa. Prompt 23 (US rivers): 28 -> ~643 answers. t11 has 45 asserts, all pass on strip/.
- check-scores check 2 guard test: flags a q name only if takenByAll (every non-word prompt of its list takes it)
- scratch build bt/out1 (no curated part, 57 s, 656,496 answers): check-safe OK; check-scores OK except check 6
  artifacts of the empty curated dir (pony/puppy/calf come from curated [add])
- LOST ANSWERS vs committed bank: bt/lost2.js (acceptance-based) -> bt/lost2.txt / lost2.json. Real regressions to fix
  after culture/words land: jobs pianist/chimney sweep (jobs.json lacks them), athletes Pau Gasol, J. R. Smith,
  Kagiso Rabada (ath_more not downloaded), ~138 caper, units (Dobson unit, arpent, geographical mile, colony-forming
  unit, international unit), islands Paracel Islands, astronauts Nichole Ayers/Sophie Adenot, mythgods Aesir;
  cartoons 885 / superheroes 329 / gamechars 97 lost: wait for culture feeds
- jobs still to download: bands15 filmcomposers taylorswift beatles moviegenres tvtypes filmseries soccerclubs10
  stadiums8 yoga sportkinds equipment leagueclubs ath_more unisexnames hobbies kitchenware; safety scan 89,931 unseen
- SPEC.md amendments A4-A7 written
- 01:20 culture continuation FAILED again (API content filter: the agent typed long lists of character names as
  test answers). Relaunched as wisecmq8f wf_c8bafb6f-a95 ("third go"): told to use tests2*.json and probes.json,
  never long name lists; given lost2.json verdict guidance for cartoons/superheroes/gamechars/athletes/jobs and
  promptFeeds candidates (297, 544, 554, 556, 562, 617). words continuation (wf_4a1b016a-a08) still running.
- lost-verdicts.json: lead's add/skip verdicts for every non-culture list's lost answers (CURATOR_BRIEF item 10);
  wave-1a lists (rivers, mountains, ranges, volcanoes, islands, languages, cities_benelux/alpine/nz) the lead applies
  after wave 1a ends, unless its curators did
- sources-nature.js: jobs units_length (210 rows) + units_eponym (126 rows) fetched; feeds units_length,
  units_eponym, metals_pt (static periodic table, 92 metals); promptFeeds {257, 461, 462}; elements feed drops
  element 119. --try: units 311 -> 709 answers; 461 +93 via fa, 462 +176, 257 +37
- 01:35 curate.js compile keeps each prompt's fa (and the list's q) from the bank's rank line (game.js g.bankRank,
  filled when loading with rank:false), minus what a prompt file drops, so check/probe show what players get;
  apply with feeds replaces fa; standalone apply keeps the bank's fa for uncurated lists (set before the guard):
  standalone apply on bt/out1 == the build's own apply, byte for byte. check-scores on bt/out1: same as before.
- cur-env REFRESHED 01:33: bank is now a symlink (bank -> bank-v2, built 01:33 from current sources, no curated
  part, with fa + q lines); bank-v1 = the old one. index.html, es.js, tools/*.js copied (probe.js kept).
- WAVE 1b LAUNCHED (animals, food, science: 149 lists, 40 batches; wave-1b.json, wave-1b-g0..5.json; waves-done.json
  now 342 lists): w1klda58e wf_79bda530-9ff | w6hgf076z wf_c7dd8ed3-1f4 | wwj3zj5o9 wf_9a810474-e93 |
  wt0rgdj3a wf_aefe4966-fef | wqcxl6fkz wf_0bc4be7f-69c | wxt5aut5l wf_1b9666cb-d5b
  (resume: Workflow({scriptPath: deepword-curate-wf_2a4f2645-d15.js, resumeFromRunId, args: wave-1b-gN.json}))
- still to launch: wave 1b pop + words (after culture/words sources report), wave 2 (A4 + merged lists)
