# Deepword

`e63334287a3deaa3/deepword/` · [All notes](../../README.md)

Deepword (Back Room), a daily "rarest answer" word game with a multiplayer mode, Blowfish Brawl (one canvas for the
ocean, no libraries; Firebase Realtime Database, same project and rules as Rumble Karts, prefix `dw`; invite links
go through the home page as `#dw-<code>`; Quick match uses `rooms/dw-pub-1` to `dw-pub-4`; in the Parties list as
`{ k: 'dw', … max: 12 }`, since `party.js` lists its own games).

**Prompt bank:** `prompts.js` sets `window.DW_BANK`: `lists` (named answer lists, one string each: answers separated
by `;`, spellings of one answer by `|`, and a commonness weight 1–5 after `:`, 5 being what most people say),
`prompts` (`[category, question, list name or an inline list, optional filter]`, 991 of them here and 2,052 more in
`prompts-2.js` (below), each with 20 or more hand-written answers; categories `geo`, `animals`, `food`, `words`,
`pop`, `science`, `sports`, `life`), `words` (about 39,800 plain English words in five commonness tiers, built from
the public-domain 12dicts and ENABLE word lists and ranked by how often each word appears in books and Wikipedia;
the credits are in the comment at the top of the file, the list behind `'@words'` letter prompts), `labels` (lists
the Brawl may turn into "<label> starting with X" rounds) and `rhymes`. `M('a','b')` merges lists (the game keeps
the first copy of a repeated answer). A filter is a small regular expression on the normalised answer, limited by
`safeRe` to letters, digits, spaces, `^ $ . ( ) | [ ] -` and `{n}`, and is checked against every spelling of an
answer. Answers are normalised by `norm` (lowercase, accents and punctuation stripped, `&` → "and", a leading "the"
dropped); **matching** (`check`, in three levels; `check.how` records which, and the reveal says "read as X" for
anything but an exact match): **A, the same answer written differently, counts for every answer however deep:** a
stray plural either way (-s, -es, -ies/-y, -ves/-f/-fe; never made from a spelling under three letters), a generic
word around the answer (`STRIP`, plus `STRIP2` for "isle of", "island of" and "desert"), spaces and hyphens ("blob
fish", "blobfish", "blob-fish"), the safe British/American pairs (our/or, ise/ize, yse/yze, re/er at the end, ae/e,
oe/e, grey/gray, a doubled l before a suffix) and, on geography prompts, a place followed by its state, province or
country ("Houston, TX", "Pompeii Italy"), each only when exactly one answer matches.

**B, a guess made for the player, only towards known answers** (`guess`; `known(p)` is the answers that score 70 or
less in that prompt, so never an Abyss answer or a Seafloor find): the same under `canon` (doubled letters, ph/f and
so on), or one edit away (a letter wrong, missing, extra, or two swapped) for five letters or more with the first
letter right, or two edits from nine letters typed, each only when exactly one known answer is that close; a list's
guard names (`q` in its rank data, written by `curate.js apply` from `tools/guard.js`: well-known names one or two
letters from an answer, like Iceland next to Ireland, and number words like "eighty nine" next to 81) are never
guessed (`BY_HAND` in `guard.js` holds the few pairs its rules can't find, like "horse racing" next to the equestrian
events). Two names are only treated as the same thing there when one answer has both as spellings, never through a
chain of answers: with this many answers a chain joins nearly everything, and Australia was read as Austria.

**A leading "a", "an" or "some"** (December 2026, `noArticle`): "a cat" is read as "cat" at every level, on word prompts
too. It isn't part of `norm`, because answers start with those words ("A Star Is Born"): what was typed is always
tried whole first, then without it, and only then by level A, so "a tv" is TV and not ATV. The tools that compare the lists' own answers load the
game with `articles: false`, which leaves this out: there "A flat" must not become a spelling of "ballet flats".

**C, "Did you mean …?" buttons** (`suggest`, at most two; the player has to press one): known answers one edit away
(two from seven letters), and one deep answer with the first letter right, one edit away from seven letters typed
(two from eleven), only when no other deep answer is that close, so a typo of a real deep answer isn't lost;
pressing it gives the full score. So a slip next to an obscure answer is never turned into a deep score by itself,
while every way of writing a real answer counts. Word prompts use `norm` only, less an "a" (a word one letter out is
a different word) and offer familiar words one letter away as buttons; the Brawl uses levels A and B (it has no buttons).

**The November 2026 expansion** (from 332 prompts and about 18,000 answers to 832 and about 52,000) wrote more
answers and spellings into the existing lists and put every new list and prompt in the `EXPANSION` section at the
end of the file. The **December 2026 questions** (125 prompts, about 15,000 answers, lists named `x2_*` in the
`DECEMBER 2026` section at the end of `prompts.js`) are written by hand with no data feed: most said first (weights
5, 4, 3), then the rarer answers (2) and each list's gems (1), with a curated file each in
`tools/curated/l-x2_*.txt`. A list like that has nothing for `tools/build.js` to fetch, so `node tools/handbank.js`
writes its head file in `bank/` and its line in `bank/index.js` (only for lists with no bank file yet), then
`node tools/curate.js apply` writes the curated line. `check-scores.js` check 5 compares the days in
`tools/fixtures/picks.json` with what the page asks; since the year plan those days are written down in
`tools/calendar.txt`, so adding prompts no longer moves them.

**New prompts always go at the end of `prompts-2.js`**: `plan.js` and saved dives name prompts by their position,
and `prompts.js` is frozen at exactly 991 (`prompts-2.js` does nothing if it holds any other number). That section
also builds the word-puzzle lists (`w_allvowels`, `w_backwards`, `w_toprow` and so on) from the word list with small
functions, so they grow when the word list does. The file is now about 1.4 MB (about 530 KB compressed). Puffer
Party and Mainstream load this file too; Mainstream's boards name answers in it, so after editing it run
`node check.js` in `mainstream/`. To add a prompt, add a list and a `p(...)` line at the end of `prompts-2.js` and
give it at least 20 answers; subjective prompts ("something that melts") want 60 or more.

**The Abyssal merge (November 2026):** Abyssal's hand-written questions that Deepword didn't have (US presidents,
mathematicians, famous paintings, bridges, ships, typefaces, knots, New York City, theme parks, Beatles and Taylor
Swift songs and so on, 34 of them) are the `FROM ABYSSAL` section at the end of the file, with a car-model question
after them; Abyssal's tiers became weights 5 to 1, its sitcom and cocktail questions were left out, and a few
answers failed the school-safe filter.

**The year's questions and the year plan (December 2026):** `prompts-2.js` adds 2,052 prompts (positions 991 to
3,042) so that every day of 2027 can ask eight that nobody has seen that year. Only Deepword loads it, after
`prompts.js`; Puffer Party and Mainstream read `prompts.js` alone. For each of its 1,897 new lists (named `y_*`) it
holds only the hand-written most-said answers with their weights; the rest of each list (hand-written answers first,
then names from Wikidata, GeoNames towns of 1,000+ people and Princeton WordNet, see `tools/SOURCES.md`) is in its
bank files, a small head and, for a big list, tail files, so the page fetches them only when the question comes up.
Those bank files are the only copy of that data: `build.js` carries them over as they are, and a right answer that
is missing goes in an `[add]` section of the list's curated file (`tools/curated/l-y_*.txt`). Questions that use an
older list have a `<list>@<position>.txt` file like any other. The new questions accept a median of 565 answers
each; 746 of them take 1,000 or more, and the ones with a short real answer (countries with a desert, leap years)
stay short. In all the bank now has 3,043 prompts.

**`plan.js`** (`window.DW_PLAN`, written by `node tools/plan.js` from `tools/calendar.txt`, never by hand) says
which eight questions each day asks, from 1 November 2026 to 31 December 2027: `picksFor(day)` returns the planned
eight, and only falls back to the seeded pick below on a day outside the plan. `tools/calendar.txt` is the calendar
to read and edit, a block a day with the questions written out; days up to 24 December 2026 are what the old seeded
pick asked, written down so that Past dives and saved dives stay the same now that the bank is bigger. From 25
December 2026 no question comes back before 2028. 108 dates have a light theme (`*` after the position: May the 4th
has a Star Wars character, something with a laser and something that glows), with **at most three of the eight**
questions about it, always ones anybody can answer; the page never names the theme. To change a day, swap its line
for another question and run `node tools/plan.js` (it refuses a day without one question from each category, a
fourth themed question or a wrong question text); never touch a day that has come, and leave a week before the day
you change.

**Rewording a question** keeps its position, so change its words in every place at once: the `p(...)` line, its lines in
`tools/calendar.txt`, and the first line of its curated file when that is a `prompt:` file (`l-<list>@<position>.txt` or
`p<position>.txt`), or `curate.js apply` refuses. Then run `node tools/plan.js` and `apply`. Leave alone the words of a
question that is a Mainstream board (`mainstream/boards.js` finds it by its words), was asked in the last 30 days (Past
dives) or is planned for the coming week. Check the new words both ways: what they let in and what they shut out.

**Taking a question out** means putting a new one in its place, because saved dives and the calendar name questions by
position. Change its `p(...)` line (new words, a new list) and its calendar lines, write the list's top 20 in
`prompts.js` or `prompts-2.js` and the rest in `tools/curated/l-<list>.txt`, and delete the curated files that end in
its old position. When no other question uses the old list, delete that list's line, curated file and bank files too.
Then run `node tools/handbank.js`, `plan.js` and `apply`. The same dates and Mainstream rules as for rewording hold.

**A letter-count filter** sees the spaces in a name, so "exactly nine letters" has to allow for one (positions 505 and 1405
to 1407): a plain `^.........$` takes "sea otter", which has eight, and refuses "polar bear", which has nine.

**Before the end of 2027** plan the next year with `node tools/plan.js fill 20280101 20281231 [dates file]`, which
asks the questions rested longest first (a `later | 1402 1403` line in the dates file names hard ones to leave for
last; 2027 left out the 67 most specialist ones, which Practice still asks).

**Other divers' answers:** `Daily.ofDay(v)` counts a diver's node in "other divers today" and in the standing only
if its `ts` is within two days of the day it is filed under, so a node written ahead of time (three from a test are
filed under 4 May 2027) is never counted.

**The big answer files (`bank/`):** on top of `prompts.js`, every list a prompt uses has a head file
`bank/l-<list>.js` (`p<n>.js` for a prompt with its answers inline, `words.js` for the word list) and, for a big
list, tail files `bank/l-<list>.<k>.js`, made by `tools/build.js` from free data: Wikidata (CC0) for names, English
aliases and how many Wikipedias have each thing, English Wikipedia pageviews (CC0), GeoNames towns (CC BY 4.0,
credited in the page footer), Linguabase word familiarity and word categories (CC0), the public-domain ENABLE word
list, plus Abyssal's answers; `tools/SOURCES.md` lists the sources, the licences and how to run it (`node fetch.js`,
`node pageviews.js`, `node build.js`; the downloads go in `tools/cache/`, which isn't committed; `build.js` refuses
to run, leaving `bank/` as it was, when the cache is incomplete; more data for a group of lists goes in
`tools/sources-<group>.js`). A head calls `DW_EXT.add(list, answers, fame)`: `answers` is the list in the same
format (the hand-written answers by their first spelling plus any new spellings, every answer a curated file names,
then the 400 best-known others) and `fame` is two base-36 characters per answer saying how well known it is (`--`
for no data; it may stop before the answers do). Then `DW_EXT.rank(list, {…})`, the curated part (below). A tail
(about 600 KB, names only) calls `DW_EXT.more(list, k, answers)`. All three calls are guarded with `&&`, so an old
cached page never throws on a new file. `bank/index.js` (loaded with the page) names each list's file, its answer
count and how many files it has. In November 2026 that took the lists from about 58,000 answers to about 212,000
(about 400,000 spellings) and the word list from 39,742 to 65,792 words; the median prompt went from 83 accepted
answers to 130, and "Name an animal" accepted 26,388.

**The December 2026 upgrade** took them to about 499,000 answers (about 947,000 spellings) and the word list to
175,808 words; the median prompt accepts 228 answers and "Name an animal" 54,372. `bank/` is about 92 MB in 2,883
files; heads are small (the word list's is the biggest, 387 KB) and a Daily Dive loads eight. The page loads a
prompt's head when it needs it (a Daily Dive asks for all eight at the start, and the clock for a prompt starts once
its head is in, or after 6 s without it), then its tails in parallel (`extFull`); if an answer isn't found while a
tail is still loading, the air clock stops and the hint says "Checking the deep answers…" until it is in, so a right
answer is never called wrong for loading late. The answers are merged after the hand-written list the way `M()`
does, so the hand-written answers keep their weights.

**After a change with many `[drop]` lines** run `node tools/prune.js`, then `apply`: it takes the dropped names out of the
bank files themselves, so a phone downloads neither the wrong name nor the line that removes it, and the list accepts
exactly what it did. Keep the `[drop]` lines (the next full build brings the names back); until then `curate.js check`
warns that there is nothing to drop, which is fine.

**What people say (`tools/curated/`):** one file per list (`l-<list>.txt`) and per filtered prompt that needs its
own (`l-<list>@<prompt number>.txt`), in our own words: written with model help and checked line by line against the
lists, nothing taken from any other game. Sections: `[said]` (what people actually say, most said first, with
`--- 3`, `--- 10` and `--- 30` after those positions), `[lure]` (answers that feel rare but that lots of people
give), `[gem]` (real, well-attested deep answers: the Seafloor pool), `[deep]` (hand-written answers that really are
rare), `[add]` and `[drop]` (answers and spellings added by hand, or wrong data answers taken out) and `[show]` (the
name an answer is shown under). A prompt file's own `[gem]` and `[deep]` lines win over the list's said list, so a
small closed set can still have deep answers, and its `[drop]` also takes out answers the question's data feed
(`fa`) adds. Since December 2026 all the prompts in `prompts.js` are curated: every one has a gem pool, and open
questions are filled out to hundreds of answers (about 985,000 accepted answers in all); closed sets (states, teams,
primes, Bond films) stay as big as they really are. `node tools/curate.js` (`init`, `show`, `check`, `apply`,
`daily`; see the top of the file) checks them against the lists and writes each list's `DW_EXT.rank` line, the
counts in `bank/index.js` and `tools/curated/SNAPSHOT.txt` (review a curation change as a diff of that file);
`apply` needs no cache, so a curation change needs no rebuild. A question whose filter is a short closed list of
names (capitals by continent, rivers in the US, metals and so on) gets a per-question feed (`promptFeeds` in a
`sources-<group>.js` file, `p[<number>].fa` in the rank data), so every right answer the data knows counts there
too. `tools/game.js` runs the game's own code (the part of `index.html` between the `answers and scoring: start` and
`end` comments, which must stay runnable in node) so the tools match and score exactly as the page does;
`node tools/check-scores.js` checks the scoring rules, the typo cases in `tools/fixtures/` and the Daily rules: run
it, and `check-safe.js` below, after any change to the scoring code, `curated/` or `bank/`. The school-safe filter
for added answers is `tools/blocklist.js` (hashed words, plus hashed starts of words for look-alikes);
`fetch.js safety` also reads every Wikidata item's English description and flags (adult occupation or genre, hate
group, neo-Nazi, criminal conviction), and `build.js` drops what it flags, apart from a short hand-checked `KEEP`
list; M/AO/PEGI 18 games and R/NC-17 films are left out too.

**`node tools/check-safe.js`** (run by hand, like Mainstream's `check.js`) reads `prompts.js` and every `bank/` file
the way the game does and fails if any answer or spelling, hand-written ones included, matches a slur, sexual term,
drug or look-alike (it prints them masked; `ALLOW` in it lists the few innocent names the rules catch, like the
sperm whale); run it after editing `prompts.js` or rebuilding. In November 2026 it took Sex Pistols, Hooters,
Omegle, Tinder (the app), a few film and music genres, two musicals, two sweets, a drug in a rhyme list and old
spellings like "Squaw Valley" (now Palisades Tahoe) out of the hand-written lists.

**Mainstream reads only `prompts.js`**, so it doesn't see the big files; **Puffer Party** also reads only
`prompts.js` itself, but it runs this page's scoring code (below) and that code fetches a prompt's head file
`bank/<list>.js` and `bank/index.js` (never the tails) when a round uses that prompt. After changing `prompts.js`,
run `node build.js` again (a list that changed without a rebuild still works: its new hand-written answers just have
no fame and fall back to their weights).

**The catch (December 2026):** every tier has its own pixel creature, drawn in code from letter grids (`CATCH` in
`index.html`, in `TIERS` order: shell, reef fish, turtle, octopus, jellyfish, treasure chest; `catchURL` caches each
as a data URL). It shows on the reveal above a six-step tier ladder (`#rCatch`, `#rLad`), beside each answer on the
results, in the How to play legend (`paintLegends`), and at the tip of each column of the **dive log**, the chart on
the results (`paintSq` draws one line per prompt, down to the depth the dive had reached, with dashed lines at the
zones); the eight squares at the top of a dive are `paintProgress`. Each prompt also shows a small icon for its
category (`CAT_ICON`). The share text still uses the emoji squares. All of it is Deepword's own art.

**Daily Dive:** a day in the year plan asks its planned eight (above). On any other day `picksFor(day)` seeds a
generator with the local date and takes one prompt from each category with 15+ hand-written answers (`coreCount`, so
it doesn't depend on which big files have loaded), so everyone gets the same eight. Adding prompts changes which
prompts days outside the plan get. From the first era in `DAILY_POOLS` (`['YYYYMMDD', [prompt numbers]]`, printed by
`node tools/curate.js daily` from `tools/curated/daily.txt`, the prompts approved for the Daily: clear, curated, and
either a closed set or 60+ answers with a gem pool) each category deals from a seeded, shuffled deck of its approved
prompts, so none comes back until the deck is used up; a category with fewer than 30 approved prompts keeps the old
way. Never edit an era whose day has come; add a new one at least 7 days ahead. Each diver's answers go in their own
node `rooms/dw-daily-<YYYYMMDD>/players/<uid>` (`n, c, x, z, h, ts` as the shared rules require, `x/z/h` 0, plus `j`
and `a`, the answers so far as the answers' first spellings separated by `;`), which stays for the day (no
`onDisconnect`) so later divers can count it. After each answer the game reads the day's nodes once and counts how
many other divers gave the same answer (`Daily.counts`), only to show "N other divers said this today": **other
divers never change the score.** After the last prompt it reads the nodes once more, scores every diver who answered
all eight with the same rules and seed, and shows "Deeper than N% of divers so far today" (10 or more others) or
"2nd of 4 divers so far today" (fewer); nothing when alone, offline or when a list didn't load. It is only shown,
never saved.

**Scoring** (`rankInfo`, `rarityOf`): every answer scores one of six values, by one rule on every prompt. A prompt's
said list (`said(p)`) is what people actually say, most said first: the prompt's own curated said lines, then the
list's said lines that pass its filter, then the hand-written answers of weight 3 to 5 that the curated lines don't
name (a list nobody has curated uses its hand-written answers, by weight, then fame). Said positions 1–3 score 10
(Shallows), 4–10 score 30 (Reef), 11–30 score 50 (Drop-off) and the rest 70 (Deep water); any other right answer
scores 90 (Abyss); and one answer of the prompt's gem pool, picked by the day (`seafloorFind`; a random seed per
Practice dive), is the Seafloor find and scores 100. A lure that isn't said scores at most 30, and the reveal says
why. Where a list has no curated part, the hand-written weights cap the score (5 → 30, 4 → 50, 3 → 70) and there are
no gems or lures. `@words` prompts take the lower of the word's own band (hand tier 5 → 10 down to 1 → 90; a word
only in the bank file → 70 if it is familiar, else 90) and its position among the words that pass the filter. Points =
`pointsFor(R)` = R; the tiers are the names of the six values, each with its own share square. Fame (from
`tools/build.js`: a weighted mean of percentiles within the list of English Wikipedia pageviews, the hand-written
weight, Linguabase familiarity, population and Wikidata sitelinks) no longer sets points: it orders an uncurated
list's hand-written answers, picks which answers go in a head file, and orders the answer lists. Every point is 15
m, capped at the Challenger Deep (10,935 m). After each prompt the card talks only about the diver's own answer: the
tier and points, whether it is the #N most said or not on the most-said list (or, for a lure, why it scored less),
"As deep as this prompt goes." when it is, and on the Daily how many other divers said it. How many answers count
and the other answers wait for the results screen, and nothing while playing says how many answers a prompt has. On
the results screen each prompt is a row (question, your answer, tier, points: `resultRow`, `fillRow`) that opens
when pressed (`toggleRow`, `fillBest`) to show the prompt's best answers from `bestOf(p, seed)`: the Seafloor find
(100), up to four Abyss answers (90), Deep water answers (70) when there are fewer than three Abyss ones, Drop-off
answers (50) when there are still fewer than three, and the three most said (10), with yours marked; then how many
answers count and an **All answers** button that opens every accepted answer (the said list in order, then the rest
by fame), with yours marked, its tier and points, and a search box (100 at a time). The rows are built once per dive
(`RES.key`) and only refreshed when a prompt's big answer file arrives, so an open row stays open; works the same
for reopened results, Past dives and Practice. The share text is the date, one square per prompt, the depth, the
zone and the deepest tier, plus the link.

**Practice** can be limited to one category (the topic menu), and **Past dives** replays any of the last 30 days'
Daily prompts as practice (no streak, no database). 30 seconds of air per prompt. Saved in the browser under
`deepword:` keys: `days` (`{YYYYMMDD: depth}`, for the streak and the calendar), `best`, `dives`, `today` (the dive
in progress, so a reload resumes it), `last` (the finished dive, for reopening today's results; both carry `pts` and
`rs`, each prompt's points and rarity, older saves without `rs` show tiers worked out from the points; both carry
`picks`, the prompts that dive asked, so a bank update during the day can't change them; older saves without `picks`
fall back to `picksFor`; a dive finished after midnight in an old tab leaves the newer day's `today` and `last` alone),
`mute`, `room`, `rulesFrom` (below); the name is in `deepword-name` (party.js restores it
there). The best depth shown is the deepest Daily dated on or after `RULES_FROM` once there is one, else the stored
`best`, which still only ever goes up. `RULES_FROM` is the device's first day on the six-value scoring, saved in
`rulesFrom` the first time the new page runs: that day, or the next one when that day's Daily was already started or
finished on the old page, so no Daily scored the old way counts, whatever day the update reaches the player.
Practice serves random prompts and can be paused: the Pause button at the top (`#pauseBtn`, practice only), Esc, or
leaving the page while a prompt is open (`pauseAway`; not once the answer is up, when no air is used). The Daily never pauses.

**Puffer Party button:** the menu has a Puffer Party group (`#pfGo`) under Blowfish Brawl that saves the name and
opens `/e63334287a3deaa3/puffer-party/?from=dw`; Puffer Party then shows "‹ Deepword" as its Back pill. Puffer Party
also runs the code between the `answers and scoring: start` and `end` markers in this page (fetched as text, like
`tools/game.js` does), so renaming those markers or `P`, `check`, `rankInfo`, `makePrompt`, `loadExt`, `EXT` or
`byN` there needs the same change in Puffer Party's `loadEngine`; if it can't run it, Puffer Party falls back to its
own simpler checking.

**Blowfish Brawl:** each player writes only their own node `rooms/dw-<code>/players/<uid>` (`n, c, x, z, h, ts`, `j`
join time, `a` their answer as `<match>.<round>|<text>|<server time>`, `rm` the match id they want a rematch of) and
the host also writes the round state as JSON in `rs` with host number `he`. The host is the live player with the
highest `he` carrying a valid round state, else whoever joined first (`Net.elect`); it runs the phases (`lobby`,
`count`, `round`, `reveal`, `over`), picks prompts from `brawlCandidates` (plain categories in round 1, then
letters, word lengths, letter pairs and rhymes, each with enough answers for the room), fills the room to 4 with
bots when the box is ticked (bots only say hand-written answers, spelled the hand-written way: once a big answer list has loaded, `planBots` picks from `listEntries`, not from the merged entries, whose first spelling can be an obscure one from the list), except in a party launch (party.js's room `p` + 6
characters, `isPartyRoom`), where the box is unticked and locked with "No bots in party games", the host writes
`set: {bots: 0}` and adds no bots whatever `set` says, so a party of one waits in the lobby ("Waiting for your party
to join."), and judges (`judge`: answers matched with levels A and B, in timestamp order, so the first sender keeps
an answer and later ones are duplicates; blank, invalid or duplicate puffs you, three puffs pop you, and if everyone
left would pop at once nobody does). Rounds start at 10 s and lose 0.5 s a round down to 6 s. Guests rebuild every
round state with `cleanRS` (known fields only, ids checked, numbers clamped, the prompt's list must exist and its
filter must pass `safeRe`), so a new field must be added there too; names and answers are only ever set as text. A
background tab keeps its node fresh, and if it's the host keeps the rounds moving, with a one-second timer. A page picks
a host and runs the rounds only while it is in touch with the database (`Net.inTouch`: something it sent was answered
in the last 8 s). Somebody whose phone locks, drops or reloads is in the match for another 15 s (`gone`, `AWAY_MS`): a
round they miss is one puff, as for anyone. **Leave** writes `bye: 1` just before the entry goes, and that counts at
once. A new host plans the bots' answers again for a round it takes over (`planBots`). The time in `a` is the sender's own; the host takes it as at most 3 s before the answer reached it (`aAt`).
Leaderboards hooks: `BackRoomStats.max('depth', …)`, `add('dives', 1)` (finished Daily Dives) and
`add('brawlwins', 1)`.

**The sea** is one 2D canvas drawn in code, with no image files. `Sea.build(seed)` places the creatures from the
day's seed, so everyone sees the same reef; it draws the same numbers from the generator in the same order as
before, so don't add or reorder calls there. The scenery (the rock walls on both sides, the coral, kelp, sponges and
tube worms growing on them, the glowing specks and the sea floor) comes from a second generator on the same seed, so
adding scenery never moves a creature. A creature's kind, depth and position come from the seed; its colour and
shape variant are worked out from the values it already has (`col`, `ph`, and its depth for the silvery twilight
fish and the glowing deep jellyfish). Vents sit on the nearest rock wall instead of drifting. Each zone has its own
water colour (`KEYS`: turquoise, ocean blue, indigo, violet-black, then a warm black in the trench).

**It is pixel art, fine and dark (24 December 2026).** The canvas is drawn small, one sea pixel for about 1.3 CSS px
(2 on a screen at least 900 px wide; `resize()` rounds it to a whole number of the screen's own pixels), and shown
with `image-rendering: pixelated`. `DPR` is sea pixels per CSS px, so the drawing code still places everything in
CSS px; `raw()` switches the pen to sea pixels and `home()` switches back. Anything with shading is drawn once to a
small off-screen canvas (`Art.get`, emptied by `Art.reset()` when the size of a sea pixel changes), sharpened by
`crisp()` and stamped each frame with `at()` and `put()`, which land on whole sea pixels. The water and the sky are
smooth dark blends down the zone colours, with no dither. Creatures and plants are silhouettes: they are drawn on
their own layer (`lay`/`lx`), tinted to the depth with `inkAt`, and their lights are queued in `GQ` and stamped over
them (`stampGlow`), so only what glows is lit; the diver is the one thing in full colour. Tall kelp (`weeds`,
`strand`) grows up both sides. The camera (`Sea.top`) keeps the surface level with the top of the question panel at
the start of a dive. Also in the water: far-off shoals that wheel together in the lit zones (`drawShoals`), marine
snow in three layers that streaks when the diver sinks fast, living lights that blink from about 650 m, plankton
lighting up in the diver's wake (`drawWake`), and dark corners (`Px.vig`, made once per size) that close in with
depth. Reduced motion (the device's setting, `REDUCED`) slows the water's shimmer and drift right down and turns off
the confetti and the wake. Keep `shadowBlur` out of `Sea.frame`. In a test browser it holds about 60 frames a second
at phone, sideways and laptop sizes; nobody has measured it on a real phone yet. `Sea.place()` puts the diver beside
the prompt card on a wide screen and under it on a narrow one, so the card never hides it; the diver tips head-down
and kicks faster while the depth is catching up with the score, and its lamp comes on below about 420 m. The zone
banner sits low on the screen.

**The depth ruler** (`Ruler`, canvas `#rul`) runs down the right side in place of the old gauge: a mark every few
metres, spaced to the zone, and a pink pointer at the diver's depth. The zone the diver is in sets the CSS variable
`--zone` on `#app` (the same five colours as the calendar), which tints the depth pill, the top edge of the prompt
card, the zone banner and the results. In the Brawl each player is a pixel pufferfish (`fishHTML`: a two-frame
sprite sheet drawn in code by `fishGrid`, rounder and spikier with each puff, flat with crossed-out eyes once
popped) in a pixel bubble seat (`seatGrid`; the four seat pictures are the CSS variables `--bub`, `--bub-me`,
`--bub-ok` and `--bub-pop`, set once on the page) with three pips for its puffs; the answer checking, scoring, saved
data and room state don't depend on any of this.

**The look:** all text is VT323 (Google Fonts, Open Font License), small labels in spaced capitals. Panels are flat,
near-black navy with two small steps cut from each corner (`--cut`), aqua marks depth and the main buttons, pink the
current prompt, the points and the send button, and faint scan lines (`#scan`) lie over everything. The menu and the
results are open pages over the water, with no card. The answer box sits right under the question, so a phone's
keyboard never covers it. With the keyboard up on a phone (`pointer:coarse` only), an upright dive puts
Quit, the depth, the points and the round buttons in one row, and a sliver (220 px or less, or 300 on an upright
phone) shows only the prompt, the box and the line under it, so "isn't on the list" and "Did you mean" are always in
view: `low()` sets the class `.low` on `#app` from `visualViewport`, because an iPhone's keyboard covers the page
without making it shorter.

**Sending an answer:** nothing on screen says whether an answer counts until it is sent (Dive and Brawl;
`clearCheck` only clears the last message while typing); a wrong one can be tried again while there is air. The
reveal has no panel and stays until Next (or Enter) is pressed; `pressNext` ignores a press in the first 0.45 s, so
a double tap doesn't skip it. The results squares are pixel tiles in the tiers' colours (`paintSq`); the share text
keeps the emoji. A test hook (`window.__dw`, with `setToday('YYYYMMDD')` to play a made-up day) exists only when
`navigator.webdriver` is set.

**Spanish:** `es.js` has its words (lang.js): menus, help, tiers and what they say, zones and depth landmarks,
results, the every-answer list, share text, Practice by topic and the Blowfish Brawl screens; text built in code
goes through `TR()`, dates and numbers follow the language. Prompts, answers and player names are English by design,
kept out of translation (`data-noi18n`) and tagged "En inglés"; the Brawl still sends only English prompts and
answers, so Spanish and English pages share a room.

**Looks:** `locker.js` (see `pagelooks.js`) draws blowfish, letter tiles, dive trails, pop effects and emotes, all
in the page's own pixels. Until it has loaded, `LK` in `index.html` is null and every place that asks for a look
draws the plain one, so nothing changes for someone without the Locker; `window.DWHost` is what the page lends to
`locker.js`. Blowfish replace the colour that goes with a player's name in the Brawl (the name stays under it) and
puff up and pop like the plain one; in a dive, a won blowfish or emote swims beside the diver. Letter tiles spell
the answer on the reveal, and an answer too long for them stays in plain letters. Pops play in the Brawl over the
fish of whoever is out (a bot's shows the player's own). In a Brawl a player's own node carries `lk` (what they
wear, checked by `kit.parse`) and `em` (the time of their last emote); neither is read by the rules, and only
someone with the Locker sees them. The code between the `answers and scoring` markers doesn't know about any of
this. `kitlooks.test.mjs` checks that a dive scores the same whatever is worn.

**Deepword Unlimited (December 2026, owner request; built, NOT ON YET).** When it is on, everyone gets the Daily
Dive free, once a day, and Practice and Past dives need Deepword Unlimited: $3.99, paid once, kept on the player's
Google account. Puffer Party, the mode for playing with friends, stays free, and so does Blowfish Brawl
(`BRAWL_FREE` in `index.html`). `deepword/pass.js` knows who has it and holds the page's switch (`OPEN`, false
today: nobody is limited and nothing is asked of the server); its top comment says how it works. `startDive` is the
one gate, and `#unlock` (`Unlock` in `index.html`) is the screen: sign in with Google, then Stripe's own page, then
back here, where it waits for the webhook. The server side is `functions/_passes.js` (price and the server's
switch), sold by `/api/checkout` and given by the webhook as an ordinary item
(`entitlements/{uid}.items.deepword_unlimited`, a full refund or chargeback takes it back). The price goes to Stripe
with each Checkout, so nothing is made in the Stripe dashboard.

**To try it before it is on:** a captain, signed in on the site first, opens
`/e63334287a3deaa3/deepword/?unlimited=preview`, which shows the limit in that tab and can buy (with a Stripe test
key in Cloudflare: a test card); `?unlimited=off` ends the preview. For anyone else, signed out included, that
address does nothing: no price, no screen, Practice stays open (`on()` in `pass.js`).

**To turn it on,** after a real payment has worked with the live key: in one commit set `OPEN = true` in
`deepword/pass.js` and `open: true` in `functions/_passes.js`, raise the `?v=` on pass.js's tag, add a What's new
entry, and name unlimited play in the "Buying items" part of `terms/`. Tests: `node --test
e63334287a3deaa3/shop/tests/pass.test.mjs` (it fails while the two switches or prices disagree), and
`shop/tests/unlock.test.mjs` for the unlock screen bought start to finish in a browser. Browser storage:
`deepword:pass` (the last yes and whose it is), `deepword:pass-paid` (when a payment was just made, so the pass
isn't offered again while the webhook is on its way) and, for the tab, `deepword:pass-preview`.

**The notch and messages on phones:** `#top`, `.screen` and the sideways `.hud` keep at least the phone's own side margins
(`safe-area-inset-left/right`). `#toast` wraps on phones and, during a dive, sits at the bottom instead of over the question.
