# Opening Curb Club and Patch Attack

Curb Club (`skate/`, rooms `gr-`) and Patch Attack (`turf/`, rooms `pa-`) are admin-only previews: an owner wants to
test them first (23 December 2026). Both were public for a short while that day, so everything they need was already
written once and is in the repo's history. Opening them is the owners' decision. Nothing in this file is live.

The release commits hold the ready-made card, phone row, typed addresses, search words, Leaderboards boards, miles,
Party, Online, Hot right now and suggestion box rows, Spanish, sitemap and Games page entry:

| Game | Release commit | What's new commit |
|---|---|---|
| Curb Club | `4361936` | `326f2f4` |
| Patch Attack | `1eca0df` (a merge; compare with its first parent) | `013f147` |

**For each game** (to open both, finish and commit one before starting the other, or step 2 fails):

1. In its `index.html` set `SKATE_PREVIEW` or `TURF_PREVIEW` to `false`, and change the robots line back to
   `<meta name="robots" content="index,follow">` with
   `<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/<folder>/">` under it.
2. Put its shared lines back. From the repo root, for Curb Club use `R=4361936` and for Patch Attack `R=1eca0df`:

   ```bash
   git diff $R^1 $R -- 404.html _routes.json sitemap.xml play/games.json e63334287a3deaa3/{es,feedback,gamesearch,hot,leaderboard,miles,party,playingnow,social}.js e63334287a3deaa3/index.html e63334287a3deaa3/m/index.html | git apply --3way
   ```

   Where a line has changed since, git marks the conflict: keep what is there now and add the game. The invite codes
   (`gr`, `pa`) in `index.html` and `m/index.html` were left in, so skip those. Recount the "N games" numbers.
3. Run `python3 .claude/scripts/gen_play_pages.py`.
4. Check that `preview.jpg` and `m/thumbs/<folder>.jpg` still look like the game, and that the card's words, the Games
   page and the Spanish still match it: it may have changed while it was a preview.
5. What's new: write a new file in `news/` (see its README). The old text is in the What's new commit.
6. `README.md` and `.claude/agents/`: take out "preview, admin page only" and the preview note, and take its button off
   the admin page. When every game here is open, delete this file.

# Opening Slide Squad

Slide Squad (`drift/`, rooms `df-`) has never been public, so there is no release commit to copy from. Its save sync, relay
entry, invite code on the phone page, `preview.jpg` and thumbnail are already in. The rest, ready to paste:

1. `drift/index.html`: `DRIFT_PREVIEW` to `false`; robots to `index,follow`; under it
   `<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/drift/">`. Add that address to `sitemap.xml`.
2. **Card** in `index.html` (copy Slipstream's markup, `data-invite="df"`), genre "Drifting", chips "Online · up to 8",
   "Bots", "Solo". Blurb: "Get sideways, link the corners, bank the points." Its Spanish: "Ponte de lado, enlaza las curvas
   y guarda los puntos." Recount the section's games.
3. **Phone row** in `m/index.html` `GROUPS`: `['drift','Slide Squad','3D drifting: ten cars, six places, medals and battles for up to 8.',1],`
4. **Typed address** in `404.html`: `drift` and `slide-squad` in `GO`. Add `df-` to the invite notes in the root `index.html`.
5. **Lists:** `hot.js` `df: ['drift', 'Slide Squad']`; `social.js` `{ k: 'df', n: 'Slide Squad', d: 'drift', room: ROOM }`;
   `party.js` `{ k: 'df', n: 'Slide Squad', d: 'drift', max: 8, nk: 'drift:name', ids: { name: 'name', room: 'room', join: 'nRoomB' } }`;
   `playingnow.js` `df: { m: 8, l: 8000, q: 1 }`; `feedback.js` `['drift', 'Slide Squad']`; `gamesearch.js`
   `'drift': 'drifting racing cars slide sideways tuning garage driving'` and `'drift': 'os'`; `miles.js` needs a badge.
6. **Leaderboards** in `leaderboard.js` (a run is two minutes, a battle three):

   ```js
   { d: 'drift', n: 'Slide Squad', st: [
     { k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
     { k: 'chain', l: 'Best chain', chip: 'Best chain', f: 'n', hi: 2000000 },
     { k: 'golds', l: 'Places with gold (of 6)', chip: 'Golds', f: 'n', hi: 6 },
     { k: 'wins', l: 'Online battles won (all time)', chip: 'Battles won', f: 'n', u: 'win', rate: 1 / 150 },
     { k: 'runs', l: 'Runs finished (all time)', chip: 'Runs', f: 'n', u: 'run', rate: 1 / 100 }] },
   ```
7. `play/games.json` (then `python3 .claude/scripts/gen_play_pages.py`), the What's new entry below as `news/slide-squad.json`, and
   take the preview notes out of `README.md` and `.claude/agents/slide-squad.md`, and its button off the admin page.

   ```json
   {
     "kind": "game",
     "title": "Slide Squad: throw it sideways and hold it",
     "games": [
       "Slide Squad:drift"
     ],
     "img": "m/thumbs/drift.jpg",
     "tags": [
       "Slide Squad"
     ],
     "items": [
       "Drift ten different cars, link the corners and bank your points before you spin.",
       "Six places to slide, from a neon city after the rain to a frozen lake.",
       "Medals on every track, a new daily slide, and a lesson that gets you sideways in minutes.",
       "Three-minute battles or relaxed rooms for up to 8 online, or take on bots.",
       "Earn credits by driving, then buy cars, parts, paint and coloured smoke."
     ],
     "es": {
       "Slide Squad: throw it sideways and hold it": "Slide Squad: ponlo de lado y aguanta",
       "Slide Squad": "Slide Squad",
       "Drift ten different cars, link the corners and bank your points before you spin.": "Derrapa con diez coches distintos, enlaza las curvas y guarda tus puntos antes de hacer un trompo.",
       "Six places to slide, from a neon city after the rain to a frozen lake.": "Seis lugares para derrapar, desde una ciudad de neón después de la lluvia hasta un lago helado.",
       "Medals on every track, a new daily slide, and a lesson that gets you sideways in minutes.": "Medallas en cada pista, un derrape nuevo cada día y una lección que te pone de lado en minutos.",
       "Three-minute battles or relaxed rooms for up to 8 online, or take on bots.": "Batallas de tres minutos o salas tranquilas para hasta 8 en línea, o contra bots.",
       "Earn credits by driving, then buy cars, parts, paint and coloured smoke.": "Gana créditos conduciendo y compra coches, piezas, pintura y humo de colores."
     }
   }
   ```

# Opening Full Paddock

Full Paddock (`paddock/`) has never been public. Its save sync, `preview.jpg` and thumbnails are already in. When an owner
says to open it:

1. `paddock/index.html`: `PADDOCK_PREVIEW` to `false`; robots to `index,follow`; under it
   `<link rel="canonical" href="https://ascoding11.com/e63334287a3deaa3/paddock/">`. Add that address to `sitemap.xml`.
2. **Card** in `index.html` (copy Slipstream's markup), genre "Racing". Blurb: "Every kind of car, eight circuits, one of
   you." Recount the section's games.
3. **Phone row** in `m/index.html` `GROUPS`: `['paddock','Full Paddock','Circuit racing with 27 cars of every kind.',1],`
4. **Typed address** in `404.html`: `paddock` and `full-paddock` in `GO`. **Invites**: `fp: 'paddock'` in the prefix lists of
   the root `index.html` and `m/index.html`, and `data-invite="fp"` on the Play button (the relay already knows `fp`).
5. `feedback.js` `['paddock', 'Full Paddock']`; `gamesearch.js`
   `'paddock': 'racing cars circuit track driving simulator time trial ghost'`; `miles.js` needs a badge.
6. `play/games.json` (then `python3 .claude/scripts/gen_play_pages.py`), a `kind: "game"` What's new entry in `news/`, and
   take the preview notes out of `README.md` and `.claude/agents/full-paddock.md`, and its button off the admin page.
