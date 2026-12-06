# Deepword upgrade: the spec (v2, after critique). This is the contract: game code, tools and curation all follow it.

Repo /home/user/ASCoding11.github.io, game folder `e63334287a3deaa3/deepword/` (below: DW). Branch
`claude/youthful-mayer-1rmas6`. Read CLAUDE.md, the game's README bullet (README.md line 49, one very long line: read
it with `awk 'NR==49' README.md | fold -w 3000`) and `.claude/agents/deepword.md` first. **Do not commit, push or
open a pull request; do not write the README or the What's new entry** (the lead does those at the end). Do not edit
files outside your stated scope. Krillion (the game Deepword is being measured against) is a source of *methods* only:
never look up, copy or paraphrase its prompts, answers, tier names or wording. Deepword keeps its own names and text.

## AMENDMENTS (added after the core was built; whoever reads this next implements what is not there yet)

- **A1. Hand-written answers a curator did not rank are not deep by default.** When a list has rank data, its said
  list is: the curated said lines, then every hand-written (core) answer of weight 3, 4 or 5 that the curated lines
  do not name, ordered by weight then fame then list order. So an unranked ordinary hand-written answer scores 70 (or
  less, by position), never 90. Hand-written answers of weight 1 or 2, data answers and [add] answers that no said
  line names score 90. A curated file may list hand-written answers that really are deep under a new section
  `[deep]` (rank payload field `x`, `;`-separated first spellings; per-prompt too): those are left off the said list
  and score 90. An answer in a gem pool is always treated as deep (it needs no [deep] line). `curate.js check` prints,
  per prompt, how many said positions come from curated lines and how many from this hand-written top-up, and for a
  prompt marked for the Daily still insists that positions 1-30 are curated lines.
- **A2. `tools/lb.js`** (already written, committed) searches Linguabase's 72,802 topics and prints members by
  familiarity: `node tools/lb.js melt`, `node tools/lb.js = "meltables"`. Curators use it to find missing answers,
  then check each one. It needs `tools/cache/lb_categories.tsv.gz` (present).
- **A3. Blind probe answers exist for all 866 prompts** in `/tmp/claude-0/s/899252238317/scratchpad/probes.json`
  (array of `{i, obvious[3], common[5], lesser[5], deep[8], lures[0-3], variants[[typed, meaning]]}`, written from
  knowledge by agents that never saw the game's data, so some are wrong). Against the original game only 82% of the
  `deep` answers and 62% of the `variants` were accepted; `/tmp/claude-0/s/899252238317/scratchpad/probe-misses.json`
  maps each list to the probe answers it refused (`{i, a, k}`). Curators must go through their lists' misses: add
  each one that is genuinely right (as an answer or as another spelling), and leave out the wrong ones.
  `tools/fixtures/tiers.txt` is generated from the probes at the end, not written by curators.
- **A4. Prompt-level `[add]` / `[drop]`** (rank payload `p[idx].a` / `p[idx].d`), the Spanish plural fix and the
  daily closed-set rule: see SPEC-A4.md. DONE and tested.
- **A5. Guard names** (rank payload field `q`, `;`-separated norms): names `guess()` never turns into another answer
  (Iceland is not guessed as Ireland); they still get the answer as a button. Written by `curate.js apply` from
  tools/guard.js (a well-known name that is an answer of the same kind in some list and 1-2 edits from a known
  answer). DONE, tests-core/t11.
- **A6. Level A additions.** On geography prompts a place followed by a state, province or country ("Houston, TX,
  USA", "Paris France") is the place; "isle of", "island of" and a trailing "desert" are stripped (STRIP2); no plural
  is made from a spelling of fewer than 3 letters ("gas" is not GA); plurals fold both ways for -s, -es, -ies/-y and
  -ves/-f/-fe (gummy finds gummies, leaf finds leaves). DONE, t11; t8 updated for the intended changes.
- **A7. Per-question data feeds** (rank payload `p[idx].fa`). A group sources file may export `promptFeeds:
  {idx: feedKey}`; build.js runs that feed for that one prompt, and `curate.js apply` writes into `p[idx].fa` the
  first spelling of each feed answer the prompt's filter does not already take and its `[drop]` does not remove.
  The page merges `fa` after the curated `a`. Used for prompts 8, 9, 10, 23, 24, 31, 35, 36, 39, 40 (sources-geo.js),
  whose filters are short closed lists. `check-scores` check 2 ignores `q` and `fa` when it compares curated
  content. DONE, t11.

## 0. What the owner asked for (in priority order)

1. **Good answers must count.** A real, correct answer being refused is "a huge issue". Expand every list, accept
   niche answers, accept other names and spacings of the same thing.
2. **Scoring must be uniform**: the same kind of answer gets the same score on every prompt.
3. **Autocorrect more helpful than today, but never the kind that turns a made-up word into a top answer.**
4. Same methods as the other game: aggregated data, a familiarity database, and an LLM-assisted, hand-checked pass on
   what people actually say; fixed tiers; one hand-picked top answer; a low score for the fake-rare pick; a
   "deeper than N% of divers" line.

## 1. Scoring: one rule, six values

`rarityOf(p,e)` returns exactly one of **10, 30, 50, 70, 90, 100**. `pointsFor(R)=max(10,R)`, `TIERS`/`tierOf`
(0/25/50/70/90/100: Shallows, Reef, Drop-off, Deep water, Abyss, Seafloor), `depthOf`, `SQ`, `M_PER_PT`, `FLOOR` and
every saved format stay exactly as they are.

**The said list of a prompt**, `said(p)`: an ordered list of answers people actually say, most-said first.
- If the list has rank data (`DW_EXT.rank`): the prompt's own said lines (section `p[index].s`), then the list's said
  lines (`s`) that are not already there **and whose first spelling passes the prompt's filter**, in order.
- If it has none (not curated, or the bank file did not load): the hand-written (core) answers that pass the filter,
  ordered by weight 5→1, then fame high→low, then list order.

**R of an answer** in prompt p (for lists; `@words` is below):

| where the answer is | R |
|---|---|
| position 1–3 in said(p) | 10 |
| position 4–10 | 30 |
| position 11–30 | 50 |
| position 31+ in said(p) | 70 |
| on the list's said list but passing p's filter only through another spelling (and not in p's own said lines) | 70 |
| accepted, not on any said list | 90 |
| today's Seafloor find for p (see gems) | 100 |

- **Uncurated fallback cap:** when said(p) came from hand-written answers (no rank data), R is also capped by weight:
  weight 5 → at most 30, weight 4 → at most 50, weight 3 → at most 70 (weights 2 and 1 uncapped). No gems, no lures.
- **Lures** (`l`, list- or prompt-level): an answer marked as a lure and not in said(p) scores min(R,30), and the
  reveal says so. A lure never occupies a said position. (If it is in said(p) it just scores by position.)
- **Gems** (`g`): the gem pool of p is the prompt's own gem lines if it has any, else the list's gem lines whose first
  spelling passes the filter; in both cases only answers that would otherwise score 90 in p. One of the pool is
  **the Seafloor find** for a dive: `pool[strHash(seed+':'+promptIndex) % pool.length]`, where seed is the day
  (`YYYYMMDD`) for the Daily and for a Past dive, and a random string made once per Practice dive. Only that one
  scores 100; the rest of the pool score 90. No pool → nothing scores 100 on that prompt.
- **`@words` prompts** (list `@words`, with a filter): R = min(absBand, posBand).
  absBand from the word itself: hand tier 5 → 10, 4 → 30, 3 → 50, 2 → 70, 1 → 90; a word only in the bank file
  → 70 if its fame is ≥ `WORD_FAMILIAR` (start with 1035, i.e. Linguabase familiarity 0.8; tune with the fixtures),
  else 90; a word with no fame → 90. posBand from its position among the words that pass the filter, ordered by tier
  then fame, **equal (tier, fame) sharing the best position**: 1–3 → 10, 4–10 → 30, 11–30 → 50, later → 90.
  No lures; gems only if a prompt file gives them.
- Ties: said lines are a strict order. Wherever fame orders anything, equal fame shares the best position.
- The game exposes one function that returns everything about an answer in a prompt:
  `rankInfo(p,e,seed)` → `{R, pos (1-based position in said(p) or 0), lure (true only if the cap lowered R), gem (true
  if it is the Seafloor find), via (the spelling it passed the filter through, if not its first)}`; `rarityOf` and
  `score` call it. Cache per prompt; clear the caches wherever `p.ent/p.map/...` are cleared today.

## 2. Matching ("autocorrect"): three levels

`check(p,text)` keeps returning the entry or null, and records how it matched (`check.how`: 'exact', 'same', 'fix'),
plus what was typed, so the reveal can keep saying "(read as X, from "Y")" for anything but 'exact'.

**Level A, the same answer written differently: counts for every answer on every non-word prompt, however deep.**
Case, accents, punctuation, "&"/"and", a leading "the" (all in `norm` already); a stray plural either way (s, es);
a generic word around the answer (`STRIP`, as today); **spaces and hyphens** ("blob fish" = "blobfish" =
"blob-fish": compare with the spaces taken out; only when exactly one answer matches); and the safe British/American
pairs only: our/or, ise/ize (ising/izing, ised/ized, isation/ization), yse/yze, re/er at the end (centre/center),
ae/e, oe/e, grey/gray, and a doubled l before a suffix (travelling/traveling) — again only when exactly one answer
matches. Word prompts (`p.words`): `norm` only, as today.

**Level B, a guess, made automatically: only for known answers** — known(p) = answers with R ≤ 70 in p (said
answers and lures). Never an Abyss answer or a Seafloor find.
- today's `canon` (doubled letters, ph/f and so on) for 5+ letters, exactly one known answer matching;
- one edit (a letter wrong, missing, extra, or two neighbours swapped) for answers of **5+ letters** (6+ today) with
  the first letter right, exactly one known answer that close;
- **two edits for typed answers of 9+ letters** with the first letter right, when exactly one known answer is within
  two edits and none other within two.
- Not for word prompts.

**Level C, a "Did you mean …?" button (the player must press it): at most two buttons.**
- known answers within two edits (typed 7+ letters) or one edit (4–6 letters), as today;
- **deep answers too** (R 90 or 100), so a typo of a real deep answer isn't lost: typed 7+ letters, first letter
  right, one edit (two edits for 11+ letters), and only when exactly one deep answer is that close. At most one deep
  button. Pressing it gives the answer its full score.
- word prompts: up to two familiar words (absBand ≤ 50) that pass the filter, one edit away, first letter right.

The Brawl uses levels A and B (it has no buttons). The Brawl's judging otherwise stays as it is.
`tools/fixtures/typos.txt` holds the cases both ways (must count / must not count / must only be offered as a
button); `check-scores.js` runs them.

## 3. Data files

`bank/index.js`: `DW_EXT.index = { "<list>": ["<file>", <count>, <chunks>] }` (chunks omitted when 1).
`bank/<file>.js` (the head, small, loads first):
```
DW_EXT.add("<list>","<answers>","<fame>");
DW_EXT.rank&&DW_EXT.rank("<list>",{v:1,s:"…",l:"…",g:"…",a:"…",d:"…",n:{…},p:{"92":{s:"…",l:"…",g:"…"}}});
```
`bank/<file>.<k>.js`, k = 2…chunks (the tail, names only): `DW_EXT.more&&DW_EXT.more("<list>",<k>,"<answers>");`

- `answers`/`fame` as today (hand-written answers by first spelling plus new spellings, then data answers; two
  base-36 characters of fame each, `--` for none). Fame may now be **shorter than the answers**: an answer past the
  end of the fame string has no fame.
- `more` answers are in the same `name|spelling;…` format with no weights and no fame. They are appended after the
  head's answers; an answer whose first spelling is already there only adds spellings.
- rank payload (every field optional; all names normalised with the game's `norm`):
  `s` said lines, `;`-separated first spellings, most-said first. `l` lures. `g` gems.
  `a` answers added by hand (`shown name|spelling|…;…`, appended after everything, no fame; if the first field is
  already an answer it only adds spellings). `d` drops: `first spelling` removes a data-only answer, `first
  spelling|spelling` removes that one spelling. `n` shown names: `{ "first spelling": "Shown Name" }`.
  `p` per-prompt sections keyed by the prompt's index in `BANK.prompts`: `s` (each token `first spelling`, or
  `first spelling|spelling` when the answer should be shown and filtered under that spelling), `l`, `g`.
- The page: `loadExt(list)` resolves when the head is in (6 s limit as today), then asks for the tail chunks in
  parallel; `extFull(list)` resolves when they are all in (or 8 s after the head). The clock for a prompt starts as
  today, when the head is in. **If an answer isn't found and the list's tail is still loading, the game waits for it
  (the air clock paused, the hint saying it is checking the deep answers) and checks again** before saying it isn't
  on the list; the live hint under the box never says "not on the list" while the tail is still loading.
- `DW_EXT.add`, `rank` and `more` each clear the list's caches. A cached old page loading a new file must not throw
  (hence the `&&` guards). `rank` data is kept apart from `EXT[name]` so a later `add` can't wipe it.
- `tools/check-safe.js` must read all three calls, including `a` and `more` answers and `n` shown names.

## 4. Curated files (`tools/curated/`), our own words, committed

- `<file>.txt` for a list (`l-animals.txt`, `p13.txt`): first line `list: animals`; optional second line
  `inherit: birds sea` (merged lists: after this file's own said lines, the named lists' said lines are merged in by
  position — line k of each, then line k+1 — re-resolved through this list's spellings, unresolved ones skipped and
  counted; lures, gems, adds, drops, shows are inherited as sets).
- `<file>@<index>.txt` for one prompt: first line `prompt: 92 | Name an animal that starts with H` (checked against
  the bank). Sections allowed: [said], [lure], [gem].
- Sections, each at most once, in any order; one answer per line; whole-line `#` comments only:
  `[said]` most-said first, with the marker lines `--- 3`, `--- 10`, `--- 30` exactly after the 3rd, 10th and 30th
  answer (as many as the length reaches); `[lure]` (at most 8); `[gem]` (2 to 8 where the prompt has an Abyss);
  `[add]` (`Shown Name|spelling|spelling`; or `existing answer|new spelling` to add a spelling);
  `[drop]` (`answer`, data-only answers only; or `answer|spelling`); `[show]` (`answer|Shown Name`).
- `daily.txt`: one line per prompt, `index | yes or no | question | reason`.
- `SNAPSHOT.txt`: written by the tool: per prompt its positions 1–3, 4–10, 11–30, how many at 70, the gems and
  lures. Review is a diff of this file.

`node tools/curate.js <command>` (no dependencies; runs the game's own code cut from `index.html`, see §7):
- `init <list>` writes the skeleton files (headers filled in) for a list and, with `--prompts`, for each of its
  filtered prompts. Never overwrites.
- `show <list>` / `show <list>@<index>`: the question(s), filter(s), every hand-written answer with its weight, the
  first 150 data answers by fame, counts, what the current curated files give (bands per prompt), and for a prompt
  file the list-level said lines that pass its filter.
- `check [list…]` (all when none): refuses (exit 1) on: bad header / unknown section / stray text; a line with no
  exact normalised match in the list's spelling map (prints the three nearest and "put it under [add] if it is
  real"); two lines landing on one answer; an answer in more than one of said/lure/gem; misplaced markers; 8+
  consecutive said lines in alphabetical order; a prompt-file line that fails the filter; a gem that is not an Abyss
  answer in that prompt; a gem introduced by [add] in the same file that is not a real, well-attested thing (warn);
  an [add] that fails the school-safe rule (HARD words and look-alikes from `blocklist.js`, with check-safe's ALLOW);
  an [add] already accepted (warn: "already counts as X"); a [drop] of a hand-written answer; more than 8 lures; a
  lure that is also said in every prompt it applies to (warn). Prints, per prompt: positions 1–3 / 4–10 / 11–30, a
  sample of 31+, lures with what they were capped from, the gem pool, answers passing only through another
  spelling, and "adds that will score 90" (adds not in said/lure/gem).
- `apply`: cache-free. Rewrites the `DW_EXT.rank` line of every bank file from the curated files, the counts in
  `bank/index.js`, and `SNAPSHOT.txt`. Idempotent. `build.js` calls the same code at the end of a full build.
- `daily`: reads `daily.txt` and prints the `DAILY_POOLS` era array for `index.html` plus the pool size per
  category; refuses a `yes` prompt that breaks the Daily rules (§5).

## 5. Daily

- `DAILY_POOLS=[['20261212',[prompt indices…]]]` in `index.html` beside `picksFor` (dated eras; never edit an era
  whose date has come, append a new one at least 7 days ahead). `picksFor(day)`: before the first era, today's code
  untouched (same generator calls, same result as now). From an era on: still one prompt per category, eight a day,
  but dealt from a **seeded shuffled deck per category** (shuffle the era's pool for that category with a seed per
  cycle; day N of the era takes card N mod pool size), so no prompt returns until its pool is used up. A category
  with fewer than 30 approved prompts keeps drawing from its old pool (15+ hand-written answers).
- A prompt may be `yes` when: the question is clear and fun (not a worksheet question, not a letter puzzle on
  `@words`); its list is curated; positions 1–30 of said(p) are all curated lines (all of them when it has fewer);
  and either it is a **closed set** of 31+ answers (every answer on the said list, e.g. US states) or it has 60+
  accepted answers and a gem pool of 2+.
- 30 seconds a prompt, eight prompts, as now.

## 6. What the player sees (index.html, es.js)

- Reveal: tier, points; "N answers counted"; for a said answer "yours is the #r most said", for others "outside the
  most-said answers"; the lure line in `#rPct` in place of the tier's sentence when the cap lowered the score; today's
  Seafloor find if the player missed it (one name); "Most said:" by said order; a few deeper finds (said positions
  31+ and Abyss answers that have fame, as today's picker does, seeded by the question). When the answer is in the
  deepest tier that prompt can reach, add "As deep as this prompt goes." The reveal's auto-advance gets 1.5 s longer
  when it has a lure line or a missed Seafloor find. Check what `max-height:460px` hides.
- All answers list: said order first (with position), then the rest by fame then alphabetically; tier and points
  from `rankInfo` with the dive's seed.
- Results: after the last prompt, read the day's nodes once (before `Daily.disconnect`), count only divers with
  all eight answers, score each with the same rule and seed (resolve their answers with `byN`, no 40-character
  cut), and show "Deeper than N% of divers so far today" when 10 or more others have finished, or "2nd of 4 divers so
  far today" when fewer; nothing when alone, offline, or when any of the eight lists gave up loading. Display only.
- Best depth: stored `best` stays. Shown best = the deepest entry in `days` dated on or after `RULES_FROM`
  ('20261212') when there is one, else the stored best.
- Help text and the footer credit rewritten to match; **every new or changed string gets its Spanish in `es.js`**
  (keys are the full English strings; help paragraphs are matched on their whole innerHTML).
- Keep the keyboard version unchanged on computers, the touch layout working in portrait and sideways, and the Brawl
  untouched apart from §2.

## 7. Tools share the game's code

Mark the region in `index.html` from `const PREFIX='dw'` to just before the Sound banner with
`/* ---------- answers and scoring: start (tools/game.js runs this) ---------- */` and `… end …`. It must stay
runnable in a node `vm` whose global is also `window` (no DOM at load; only `loadExt` touches `document` and timers).
`tools/game.js` loads `prompts.js`, `bank/index.js`, the region, then every bank file (head and tails), and exports
the game's functions (`P`, `norm`, `check`, `rankInfo`, `said`, `entriesOf`, `mapOf`, `picksFor`, …). `curate.js`,
`check-scores.js` and `check-safe.js` use it. Keep `window.__dw` (webdriver hook) and add the new functions to it.

`node tools/check-scores.js` (exit 1 on any failure): R is always one of the six values; every curated line
resolves; on curated prompts no answer placed by data scores under 70; every `yes` Daily prompt meets §5; `picksFor`
for recorded days before the era equals the recorded picks; the `typos.txt` cases; the blind fixtures in
`tools/fixtures/tiers.txt` (`index | answer | allowed R values`); no prompt has two different answers one stray
plural apart (short allowlist); each Daily prompt scored once with no bank file still returns six-value R.

## 8. Building the bank (tools/build.js) and expanding it

- `node build.js` must **refuse to run when the cache is incomplete** instead of wiping `bank/` (today it deletes
  `bank/*.js` first and would rebuild from hand-written answers only).
- New in the merge: a data answer one stray plural, spacing or `canon` away from an existing answer becomes a spelling
  of it (the hand-written answer wins); a data-only answer is shown under its best-known spelling (English Wikipedia
  title, else label), not whichever alias came first.
- Head and tail: the head file holds the hand-written answers' new spellings, every answer a curated file names, and
  the 400 best-known data answers, with fame; everything else goes to tail chunks of about 600 KB, names only.
- Expansion (the owner's first priority): sitelink cut-offs lowered as far as each query allows; higher-rank taxa
  with common names ("ant", "shark", "tardigrade") included; more alternate names per item; Wikidata feeds for lists
  that have none; the full public-domain ENABLE word list for `@words` (school-safe filter applied); and hand adds
  from the curation pass for subjective lists. Pageviews are only needed for items that can reach the head.
- `SOURCES.md` gets a row for the curated lists (our own, written with model help and checked; nothing from any other
  game) and for anything new.
