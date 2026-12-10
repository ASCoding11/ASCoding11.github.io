# What's new entries waiting to go out

Every pull request that changes something players will notice adds **one new file here** for its What's new entry,
instead of editing the top of `NEWS` in `../news.js`. Because no two pull requests touch the same file, they no
longer conflict with each other there, however many are open at once.

When the pull request is merged into `main`, the "What's new: publish" workflow
(`.github/workflows/whats-new-publish.yml`, running `.github/scripts/news.js`) gives the entry:

- the **next version number** (a `game` or `feature` bumps the minor number, 1.51.4 → 1.52; a `fix` or `soon` bumps
  the patch, 1.52 → 1.52.1), worked out from what's in `news.js` at that moment, so it's never a guess or a repeat;
  from the winter update the numbers restart at 2.01 (see below);
- **today's date** (New York time), unless the file sets one;

then puts it at the top of `NEWS`, adds its Spanish to `../news-es.js`, and deletes the file. Merged together, the
entries go out in the order they reached `main`.

## Version numbers from the winter update

The first entry published on or after **27 November 2026** (the first day of winter on the site, the day after
`FALL_TO` in `../seasons.js`) gets **2.01**, whatever its kind. After that the same rule as before applies on the new
base, with the middle number always written with two digits:

- a `game` or `feature`: 2.01 → 2.02 → … → 2.09 → 2.10 (and 2.01.3 → 2.02);
- a `fix` or `soon`: 2.01 → 2.01.1 → 2.01.2.

It goes by the day the entry is published (New York time), not by a `date` the file sets. Entries published before
that day keep the old numbering (1.58 → 1.59), and nothing already in `news.js` is renumbered. The start date and the
"2" are `ERA_START` and `ERA_MAJOR` in `.github/scripts/news.js`. If you ever add an entry to `news.js` by hand, keep
the two digits: write `2.01`, never `2.1` (the script would read 2.1 and 2.01 as the same number).

To try a publish without waiting for the day, in a throwaway copy of the repo:
`NEWS_TODAY=2026-11-27 node .github/scripts/news.js publish` (never push the result).

## What gets a cover, and what goes In brief

What's new is for the big stuff. Only these get a full cover, a slide of their own:

- a **new game**: `kind: "game"`;
- a real **update to a game** (new levels, modes, characters, maps, a redesign): `kind: "feature"`, with the game's
  name in `tags` or at the start of the title;
- a **new theme or look** for the site (a seasonal look, a new colour theme): `kind: "feature"` with `"theme": true`;
- a teaser for one of those: `kind: "soon"`.

Everything else goes **In brief**, one line on the last slide: bug fixes and small tweaks to a game (`fix`), and
site changes such as badges, panels, layout or the phone page (`fix`, or a `feature` that names no game). When in
doubt, it's In brief.

Write it so it sounds exciting but stays true: lead with what players get, in punchy, specific words ("20 new
levels", "Race your own ghost"), and leave out hype words ("insane", "epic", "massive", "game-changing"), stacked
exclamation marks and anything bigger than the change really is. One `!` on a cover at most.

## How to add one

Copy `_example.json` to a new name that no one else will pick, like `<your-github-name>-<branch>.json`, and fill it in:

| field | | |
|---|---|---|
| `kind` | required | `game` (a new game), `feature` (a new feature or big update), `fix` (bug fixes and small tweaks, to a game or the site) or `soon` (a teaser: tease, never tell) |
| `title` | required | a few plain words saying what changed, usually "Game name: what changed": the line In brief, the card in All updates, and the subhead under the cover's headline in the story, unless the two share a word (with no `cover`, the headline itself) |
| `cover` | for updates and teasers | **the headline on the cover**: 2–4 simple words that say what's new at a glance, never a sentence and never a pun to puzzle out. "New levels added!", "Redesigned characters" (not "Driftfall characters get real builds"), "Harder than ever", "Smarter monster", "Instant replay". Leave the game's name out (the cover already says Update · Driftfall above it) and the full stop off (`!` is fine). 32 characters at most. A new game's cover shows the game's name, so a `game` entry needs none; a fix or a site-wide change goes In brief, where the title is used |
| `items` | required | the bullet points, one short sentence each, written for players; the start of the first is the line under the cover's headline |
| `games` | for `game` | the new games' names as on their cards (`'Name:folder'` when the folder is named differently) |
| `img` | optional | a snapshot path inside the Back Room folder, or a list of up to 3 (use `m/thumbs/<folder>.jpg`). Covers show the game's own `preview.jpg`, so an update can leave it out |
| `tags` | optional | up to 4 short keywords |
| `link` | optional | `{"text": "Open the Marketplace", "href": "/marketplace/"}`, a path on this site |
| `es` | expected | the Spanish for the title, the cover line, every item, tag and link text: `{"English line": "Spanish line"}`. A line with no Spanish shows in English (the check warns) |
| `date` | rarely | `YYYY-MM-DD`, only for something that switches itself on at a later date (an entry dated in the future is hidden until then) |
| `theme` | for a new look | `true` on a `feature` that brings a new theme or look for the site: it gets its own cover, with "New look" above the headline and its `img` (a 1920 × 1200 picture, not a phone thumbnail) or else a drawing |
| `noVersion` | rarely | `true` for an entry added afterwards for something that already went out |

Don't add `version`: it's filled in at the merge. The pull request check (`whats-new.yml`) checks the file and
fails if a change players can see has no entry here (label the pull request `no-news` if they really can't notice it).
Fixing a typo in an entry that's already in `news.js` is fine to do there directly.

Files starting with `_` are templates and never go out.
