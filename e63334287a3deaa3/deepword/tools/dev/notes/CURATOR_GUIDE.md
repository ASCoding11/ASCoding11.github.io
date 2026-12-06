# Curating a Deepword list: the guide

Deepword (a daily game on a school-friendly site) asks eight questions like "Name a fruit". You type one answer to
each; the *less often people say your answer, the more it scores*. Two things decide whether the game feels fair:

1. **A right answer must count.** A correct answer that the game refuses is the worst thing that can happen.
2. **The score must match how often people really say the answer**, by the same yardstick on every question.

The game cannot see what players type, so both come from the curated files you are about to write: plain text, in
your own words, one small file per list (and per question where needed). You are the "what do people actually say"
pass. Be right, be thorough, and never copy text, prompts or answer lists from any other game or quiz site.

## The scoring your file drives

Every answer to a question gets one of six scores:

| score | tier | which answers |
|---|---|---|
| 10 | Shallows | places 1-3 of the question's **said list** |
| 30 | Reef | places 4-10 |
| 50 | Drop-off | places 11-30 |
| 70 | Deep water | on the said list, place 31 or later |
| 90 | Abyss | accepted, but on nobody's said list |
| 100 | Seafloor | the one **Seafloor find** of the day, drawn from the question's gems |

- The **said list** is what a crowd would answer, most-said first. Picture a few hundred players: mostly American
  high-school students (about 14 to 18) with their friends and families, some from the UK and elsewhere, each
  typing the first good answer they think of with 30 seconds on the clock and no time to look anything up. Place 1 is the answer most of them type.
- How long should it be? Everything an ordinary player knows and might well say belongs on it (those score 70 at
  worst). What is left off is what few people would think of or have heard of: that is the Abyss (90). On an open
  list (animals, movies, cities) the said list is usually 60 to 250 lines; on a closed set (US states, zodiac
  signs) it is nearly everything.
- You do not have to rank every ordinary answer: any hand-written answer of weight 3, 4 or 5 that you leave out is
  put on the end of the said list automatically (it scores 70 or less). Weights 1 and 2, answers that came from
  data, and answers you add score 90 unless you rank them. If a weight 3-5 answer really is obscure, list it under
  `[deep]`.
- **Lures** (at most 8 a file): the "clever" pick that lots of people reach for because it feels rare: axolotl or
  platypus for an animal, Djibouti for a country, quinoa for a grain. A lure scores 30 at most. Only real crowd
  favourites; when unsure, leave it out.
- **Gems** (2 to 8): real, properly deep answers that are fun to land on and that a few players in a hundred could
  actually come up with: not the most obscure thing in the data, not a technicality, never something an ordinary
  player says. One of them is that day's Seafloor find (100); the others stay at 90. A question whose answers are
  all said (a small closed set) needs none.
- **Closed sets** (states, months, planets, chess pieces): the deep end is the bottom of the order. Put the few
  members people genuinely rarely say (at most about a fifth of the set) under `[deep]`, and two or three of those
  under `[gem]` instead, so the set has an Abyss and a Seafloor like any other question. Sets of fewer than about 12
  answers: just order them.

## Your tools

Work in the frozen copy of the tools: `cd /tmp/claude-0/s/899252238317/scratchpad/cur-env` and run everything from
there. Its bank is the newly expanded one (over 600,000 answers). The curated files it reads and writes are the real
ones, in `/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools/curated/`.

```
node tools/curate.js init <list> --prompts     writes the empty files: <file>.txt, and <file>@<index>.txt for each
                                                question with a filter. Never overwrites: if a file exists, improve it.
node tools/curate.js show <list>               the questions, filters, every hand-written answer with its weight and
                                                spellings, the best-known data answers, and what your files give now
node tools/curate.js show <list>@<index>       the same for one question
node tools/curate.js check <list>              REFUSED lines must be fixed; read every warning; it prints each
                                                question's places 1-3, 4-10, 11-30 and a sample of the rest
node tools/probe.js <list>                     a blind test: answers written by people who never saw the list, with
                                                the score each gets under your files, or REFUSED
node tools/lb.js <regex>                       Linguabase topics (a big CC0 word database), e.g. node tools/lb.js melt
node tools/lb.js = "<topic>"                   one topic's members by familiarity: good for everyday-object lists
```

The file format is explained at the top of `tools/curate.js` (read it: lines 1-60) and in the comments of each
skeleton. In short: sections `[said]` (with the marker lines `--- 3`, `--- 10`, `--- 30` right after the 3rd, 10th and
30th answer), `[lure]`, `[gem]`, `[deep]`, `[add]`, `[drop]`, `[show]`; one answer per line, in any spelling the
list accepts; whole-line `#` comments only. An answer goes in at most one of said, lure, gem, deep.

**Only edit the curated files of your own lists.** Never run `curate.js apply`, never run `build.js`, never edit
anything else in the repo, never commit. Other curators are working on other lists in the same folder right now.

## How to do one list (do them one at a time, each to the end)

1. `init`, then `show`. Read the questions first. A list can serve several questions; each question is judged on
   its own wording.
2. **Before** studying the weights, write down from your own head the 30 answers a crowd would give to each
   question, in order. Then compare with the hand-written weights (5 = said first ... 1 = rare) and the data order,
   and settle the order. The weights were a rough first guess; data fame measures what people look up, not what
   they say (people look up "axolotl" far more than they say it). Trust your picture of the crowd.
3. Write `[said]`: at least the first 30 places wherever the question has 30 answers, then keep going through
   everything ordinary. Do not sort any stretch alphabetically or by region: a real order mixes them (the tool
   refuses 8 alphabetical lines in a row).
4. `[lure]`, `[gem]`, `[deep]`.
5. **Make right answers count** (the most important step):
   - Run `node tools/probe.js <list>`. Judge every line marked `!!`. A refused answer that is genuinely right goes
     under `[add]` (`Shown Name|other spelling|other spelling`), or as one more spelling of an answer the list has
     (`existing answer|new spelling`). A test answer that is wrong, doubtful or not really an answer to the question
     stays out: a wrong answer that counts is a bug too.
   - Then think like a player for yourself. Go through the question systematically (by region, by kind, by era, by
     letter, by "what would a ten-year-old say", "what would an expert say") and try the answers you come up with:
     `node -e "const g=require('./tools/game.js');const p=g.P[<index>];for(const t of process.argv.slice(1)){const e=g.check(p,t);console.log(t,'->',e?e.raw:'REFUSED')}" "answer one" "answer two"`
     (`game.js` reads the bank without your adds, which is what you want here). Aim for at least 40 tries a list,
     more on big lists, concentrating on real answers you suspect are missing. Add every right one that is refused.
   - Add the other names people use: short forms and nicknames (USA, the States; Dumbledore for Albus Dumbledore;
     hippo; T. rex), older and local names (Burma, Bombay, Roma), common misspellings a spell-checker would not
     guess, and the name with and without its kind word ("Lake Tahoe" / "Tahoe") where the bare name is unmistakable.
     The game already forgives plurals, spacing, hyphens, accents, British/American spelling and small typos in said
     answers, so do not add those.
   - For lists of everyday things with no data source (things that melt, things in a kitchen drawer), the list
     only knows what someone typed in by hand. Be generous and systematic: `lb.js` topics help, then check each
     word against the question in your own head.
   - Everything you add must be **real, correct for every question that uses the list, and fine for a school**
     (no slurs, sex, drugs, gore; the tool refuses flagged words). If an answer is right for one question of the
     list and wrong for another, say so in your report instead of adding it.
6. `[drop]` data answers that are wrong for the list (look through the data answers `show` prints, and anything odd
   you meet), and `[show]` a better display name where the data's name is clumsy.
7. **Questions with a filter** (their own `@<index>` file). The list's said lines that pass the filter carry over
   in order, after the file's own lines. Write the file's `[said]` so that the first 30 places (or all of them, if
   the question has fewer answers) are lines you chose for *this* question, give it its own gems where it has an
   Abyss, and lures if it has any. A question file may also have `[add]` (an answer that counts for this question
   whatever its filter says: a list answer, or a new `Shown Name|spelling`) and `[drop]` (an answer the filter lets
   through that is wrong for this question). Use them wherever the filter is a hand-written set of names or words:
   that is where right answers are refused most.
8. `check` until nothing is REFUSED and every warning is either fixed or understood, then `probe.js` once more:
   obvious answers should score 10-30, common ones 50 or less, deep ones 70 or more, and nothing right is refused.
9. Judge each question for the **Daily Dive** (the eight questions everyone gets each day): `yes` if it is clear,
   fun, has plenty of good answers at every depth and a non-expert can play it; `no` for worksheet questions
   ("name a part of a cell"), letter puzzles, questions with one obvious answer, tiny sets, or anything needing
   specialist knowledge. Give a short reason.

## What goes wrong (check yourself against these)

- A said list that is really "the best-known 30 by fame" or the hand weights copied down. Ask of each place: would
  more people type this than the one below it?
- The said list stops at 30. Everything an ordinary player knows must be on it, or it pays 90 like a real find.
- Gems nobody could come up with (a species known only to specialists), or gems that are ordinary answers.
- An `[add]` that is not quite an answer to the question, a brand or person that is not well known, something
  misspelled, or two lines for the same thing. Check anything you are not sure of; leave out what you cannot stand
  behind.
- Regional blind spots: UK and Commonwealth names (aubergine, courgette, football for soccer where it cannot be
  confused), Spanish-language names common in the US.
- Forgetting the short form everyone types.

## Your report

Per list: the counts (said, lures, gems, deep, adds, drops), what the blind test showed before and after (how many
`!!`), anything you could not fix with the file format, and anything you are unsure about. Per question: the Daily
verdict with a reason. Be exact and plain; do not claim a check you did not run.
