# Deepword curator brief (written after the pilot: fruits, states, melts, animals, allanimals)

(Read CURATOR_GUIDE.md first: it has the method, the tools and where to run them. This brief adds what the pilot
learned. Where the two differ, the guide wins; the lead has edited this brief to match it.)

You rank one list at a time: what players really say, in order, plus the lures, the gems and the missing answers.
You write plain text files in `e63334287a3deaa3/deepword/tools/curated/`. Nothing else: not prompts.js, not bank/,
not index.html, not another curator's file. Everything is in your own words and from your own knowledge. Never look
up or copy another game's answer lists.

## Who is answering
A high-school student (about 14 to 18) or one of their friends or family, on a school laptop or a phone, with 30 seconds on the clock and no time to
look anything up. Ask "what does that player type first?", not "what is important?" or "what is in an encyclopedia?".
They say dog before wolf, pizza before risotto, California before Delaware. Mostly American, some British: both
spellings and both names (popsicle, ice lolly) must count.

## What the file does to the score
| place on [said] | points | | not on [said] | points |
|---|---|---|---|---|
| 1-3 | 10 | | a lure | 30 |
| 4-10 | 30 | | any other accepted answer | 90 |
| 11-30 | 50 | | the day's Seafloor find (one gem) | 100 |
| 31 and later | 70 | | | |

Hand-written answers of weight 3-5 (prompts.js) that you do not name are put on the said list after your lines.
So a said list shorter than 30 lets them slide into the 50s by weight alone: always write past 30.

## How deep the said list goes
Everything a class of thirty would come up with between them, in the order they would say it. Stop when you are
guessing. Pilot: fruits 71 of 271 answers, melts 90 of 157, animals 308 of 27,557, states all 50 (a closed list
under about 60 is ranked whole). Places 1-10 decide most games: argue with yourself about those. From 31 on the
order does not matter (all 70), only whether the answer is there. Put the lazy catch-all on it too ("bird",
"berry"): it counts, but it must not pay 90.

## Lures (at most 8, often 0)
A lure is the answer a player reaches for *because it feels rare*, and so do lots of others: axolotl, platypus,
narwhal, capybara for an animal; tomato, avocado, durian, dragon fruit for a fruit; "heart" and "the Wicked Witch"
for something that melts. It pays 30 and the reveal says "Feels like a deep cut, but lots of divers reach for it."
Not a lure: a plainly common answer (that is a said line), a truly obscure one (leave it at 90), a wrong or joke
answer. A small closed set usually has none. If `check` says a lure "is also said in every prompt
it applies to", it scores by its place: delete the lure line or the said line.

## Gems (2 to 8; aim for 6-8 so the find changes from day to day)
One gem per dive is the Seafloor find (100) and is shown to everyone who missed it, so it is the thing a player
learns. A good gem is real and checkable, fun to find out about, typable, and deep (not said, not a lure):
binturong, aye-aye, olm, saiga, numbat; cloudberry, medlar, buddha's hand; permafrost, solder, sealing wax.
Bad gems: a variety of a common answer (bing cherry), a Latin name, a regional name nobody can spell, anything
you could not defend to a teacher, anything you added and are not sure of (`check` warns "gem X comes from [add]").
A closed set (states, zodiac signs) gets its deep end from you: the few members people genuinely forget (at most
about a fifth of the set) go under [deep] (90), and two or three of those under [gem] instead, so the set has an
Abyss and a Seafloor find like every other question. Not the "clever" picks (Rhode Island, Delaware): those are
said a lot. Sets of fewer than about 12 answers: just order them, no gems.

## Growing a subjective list ("something that melts", "something you find in a kitchen")
These lists hold only what somebody wrote by hand, so right answers get refused. Add every valid answer you can
think of (the pilot added 68 to melts and 83 fruits), then test each one:
- Is it true without an argument? Left out of melts on purpose: dry ice (it sublimates), salt (dissolves),
  mercury (already liquid), tire. Write the exclusions as a `#` comment so the next person does not add them.
- A variety or a brand of an answer is a *spelling* of it, not a new answer: `cherry|bing cherry|rainier cherry`,
  `pear|bosc pear|conference pear`. Otherwise "bing cherry" pays 90 next to cherry at 50.
- Add the names people type for it: `popsicle|freeze pop|ice pole|paleta`, `dog|puppy|pup|doggy|hound|mutt`.
- One line per answer. `check` refuses "two lines landing on one answer" and warns "already counts".

## Prompt files (a prompt with a filter: "starts with H", "ends in A")
A filtered prompt takes the list's said lines that pass the filter, in list order. Read its bands in `check`.
Every question with a filter gets its own file `l-<list>@<index>.txt` (first line
`prompt: 92 | Name an animal that starts with H`; `init --prompts` writes the skeletons). It matters most when:
- its top 10 is not the list's order (H: horse, hippo, hamster; honey badger put at place 10 so it pays 30);
- `gem pool:` shows fewer than two names (B had only binturong: the same find every day);
- it is a closed set small enough to rank whole (states that end in A: all 21).
A line must pass the filter as written ("puma" under P even where the list says cougar). The file's own said
lines come first, then the list's. Sections allowed: [said], [lure], [gem], [deep], and (new) [add] and [drop]:
`[add]` makes an answer count for THIS question whatever its filter says (a list answer by any spelling, or a new
`Shown Name|spelling` which also joins the list); `[drop]` removes an answer the filter lets through that is wrong
for this question. Use them wherever a filter is a hand-written set of names ("tropical fruit", "sport on wheels",
"drink served hot"): that is where right answers are refused most. The tools now accept both sections in a prompt
file: `check` prints "N answers: F through the filter, A added, D dropped" for each prompt, and probe.js and the
one-line node test see them (the test reads the bank without your adds, so an [add] shows only in check and probe).

## The file and the commands (run from /tmp/claude-0/s/899252238317/scratchpad/cur-env, as the guide says)
```
node tools/curate.js init <list> [--prompts]   # skeleton(s); never overwrites
node tools/curate.js show <list>               # every accepted spelling, weights, fame
node tools/curate.js check <list> [<list> ...]   # until 0 REFUSED and no unexplained warning
node tools/probe.js <list>                     # the blind test (see the guide)
```
Do not use the copies of these tools inside the repo: they are being edited and read the old, smaller bank.
Do not run `apply` (it writes the whole folder into bank/ and refuses while anybody's file fails: the integrator
runs it once), and never `build.js`. Sections: `[said]` with the marker lines `--- 3`, `--- 10`, `--- 30` after
the 3rd, 10th and 30th answer; `[lure]`; `[gem]`; `[deep]` (a hand-written weight 3-5 answer that really is
deep); `[add]` `Shown Name|spelling|spelling` or `existing answer|new spelling`; `[drop]` `answer` or
`answer|spelling|spelling` (data answers only); `[show]` `answer|Shown Name`. Whole-line `#` comments only.
A merged list has `inherit: a b c` on line 2 (allanimals inherits animals, birds, sea ...): it takes their said
lines by position, and their lures, gems, adds, drops and shown names.

## Reading `check`
- `REFUSED file:line: "x" matches no answer; nearest: ...` A said, lure, gem or show line must be a spelling the
  list already takes (`show` prints them) or one of your [add] lines. Fix every one.
- `warning ... typing "apples" gives apples, a different answer from apple` The data has the plural as its own
  answer at 90. Do what it says: put the name it gives under [drop].
- `warning ... already counts as X` Your add is there already: delete the line, or keep only the new spellings.
- `warning [drop] ... nothing to drop` The data changed under you: delete the line unless it is a typo.
- `note` lines are information (for example an inherited list that has no file yet).
- Then read every prompt's bands as if you were playing: `1-3`, `4-10`, `11-30`, `31+`, `only through another
  spelling (70)` (a data spelling that passes the filter: junk here means a [drop]), `lures`, `gem pool`.
  "N said: X curated lines + Y hand-written top-up": the top-up answers are the ones you did not rank.

## Two worked examples from the pilot
**States (closed list, three filtered prompts).** All 50 on [said]: california, texas, new york | florida, hawaii,
alaska, washington, ohio, colorado, arizona | 20 well-known ones | the 20 people forget. The "clever" small states
(rhode island, delaware) sit in 11-30, not at the bottom: players hunting a rare state say exactly those. No
lures, no gems. Postal codes added as spellings (`texas|tx`), except MA and WA: a filter is tried against every
spelling, so "wa" would have let Washington into "ends in A". Each filtered prompt got its own complete order.
(Since the pilot, the closed-set rule above applies: the states file is getting a [deep] end and gems.)

**Animals (27,000 answers, mostly data).** Said: dog, cat, lion | elephant, tiger, horse, giraffe, monkey, bear,
cow | 20 more | about 280 at 70 (ant, wasp, python, poodle, t rex). The first `check` then showed what the data
had done: "herring" and "mackerel" were spellings of a junk answer called Protestant, "wolves" and "dogs" belonged
to the coyote, a typed "mullet" scored as barracuda and "avocet" as eel, and "raccoons" was an answer of its own
at 90. Fix: `[drop] protestant`, `coyote|dogs|wolves`, `barracuda|mullet|...`, `raccoons`, then `[add] Herring`,
`Mackerel`, `Mullet|grey mullet`, `wolf|wolves`. A drop is applied before the adds, so one file can do both. A
dropped spelling is refused from then on unless you add it back as its own answer.

## Mistakes the pilot made or nearly made
1. Ranking by importance instead of by what is said (shark is #17, not #3; ant is 70, not 90).
2. A said line in a spelling the list does not have ("bumblebee" when it only had "bumble bees"): add the spelling.
3. A `[show]` in an inherited list renaming a different answer upstream: `honey bee|Honeybee` in animals renamed
   the plain "bee" of allanimals. Check the lists that inherit yours.
4. Own [said] lines in a merged list: they go before every inherited line. Leave [said] empty there; use [deep].
5. A `[deep]` or said line that resolves to a different answer than you meant (sulcata resolved to tortoise).
   The bands print the shown name: read them.
6. Dropping a wrong spelling and forgetting to add the real animal back (avocet was refused for a while).
7. Short spellings: two letters pass filters and take a plural ("gas" reads as GA). Add them only when standard.
8. Trusting that a typo of a missing answer is refused: the game "corrects" crowberry to cranberry and winter
   melon to watermelon when only the common one is listed. Add the real answer and it stops.
9. A closed-set filter like `^(mango|papaya|...)$` only takes the names written in it. Do not just rank what is
   there: `[add]` the missing members in the prompt file (sapodilla, ackee for a tropical fruit) and give the
   other names as spellings in the list file (`dragon fruit|pitaya`, `starfruit|carambola`).
10. Hundreds of adds typed in one go without `check` in between. Add fifty, check, read the bands, go on.

## Problems the lead has fixed or is fixing in the game itself (do not work around them in your files)
Earlier curators reported these. Rank and add as if they were fixed, and do not report them again (report only new
kinds of problem). Items marked FIXED already work in the tools you run from cur-env.
1. The automatic guess turning one real thing into another (Iceland read as Ireland, Australia as Austria, South
   America as South Africa, money as monkey). FIXED in the game: a well-known name that is an answer of the same kind
   elsewhere is no longer guessed into a different answer; the player gets a "Did you mean" button. It is worked out
   when the curated files are applied, so probe.js and check do not show it yet. Do NOT leave a real answer off the
   said list, add odd drops or remove helpful spellings to stop such a guess.
2. FIXED: place answers with the state or country after them ("Houston Texas", "Pompeii, Italy", "Paris France",
   "Austin TX USA") count on geography questions. Do not add those as spellings.
3. FIXED: "Isle of Man", "Island of Crete" and "Sahara Desert" are read with "isle of", "island of" and "desert"
   taken off, as mount, lake, river and island already were. Add the bare name where it is missing (Gobi for Gobi
   Desert), not the long forms.
4. FIXED: no plural is made from a two-letter spelling ("gas" is no longer GA, Georgia). Postal codes are safe.
5. FIXED: the school-safe check no longer refuses Bras d'Or Lake, Lake Fagnano, Lake Faguibine, Erta Ale, Negros, Rio
   Negro, Negro River, cockatiel or Emily Dickinson: add them where they belong. Name any other innocent name it
   refuses in your report.
6. FIXED: moving a spelling from one answer to another: `[drop] wrong answer|spelling`, then `[add] right
   answer|spelling` (or `[add] Right Name|spelling` for a new answer), in the same file. If a file has a comment
   saying a spelling "cannot be moved" (Salt Lake under Moses Lake, Orange under Jefferson, Indio under Indian
   Wells, US dollar under United States dollar), move it now and delete the comment.
7. FIXED in the build (cur-env gets it at its next refresh): bare data names that are ordinary words ("heaven",
   "wild", "club" counting as lakes) are no longer made. Drop the ones you still see as spellings
   (`Heaven Lake|heaven`); that is harmless.
8. FIXED: plurals fold both ways for -ies/-y and -ves/-f/-fe as well as -s and -es: "gummy" finds gummies, "leaf"
   finds leaves, "puppies" finds puppy. Do not add singulars or plurals as spellings.
9. Ten geography questions whose filter is a short closed list now take a data feed of their own, written by the
   build into the rank line (`fa`), so you do not need to add hundreds of names by hand: 8 capitals in Europe, 9
   capitals in Asia, 10 capitals in Africa, 23 rivers in the US, 24 rivers in Europe, 31 Caribbean islands, 35
   languages of Europe, 36 languages of Asia, 39 landmarks in Europe, 40 landmarks in the US; and in science 257
   metals (all 92), 461 units named after a person (+93), 462 units of length (+176). Rank these prompts and
   add only what the feed misses; `[drop]` in their prompt file removes a feed answer that is wrong.
10. Some answers the game accepted before this upgrade are refused by the new build. The lead sorted them in
   `/tmp/claude-0/s/899252238317/scratchpad/lost-verdicts.json`: for each of your lists, add the `add` names (as
   an `[add]` line, or as another spelling of an answer the list already has) unless they already count, and do not
   add the `skip` names.

## What to report when you finish a list
The last line of `check` for your lists (0 REFUSED) and each warning you left, with the reason; how many said
lines, lures, gems, adds and drops; which prompts got a prompt file and which still need one (name them: thin
gem pool, wrong top 10); right answers you could not make count and why (closed-set filter, a filter that fails
on the answer's spelling); data junk you saw but did not drop; anything you were unsure is true or school-safe.
