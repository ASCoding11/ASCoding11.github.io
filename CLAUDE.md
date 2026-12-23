# Working on this repo

This site (ascoding11.github.io, also served at ascoding11.com) is co-owned by Arjun and ngcoding10, who have equal say. Either owner can decide on changes and merge pull requests on their own; don't ask one owner for the other's approval. When an owner asks Claude to merge, or has said Claude may merge automatically, Claude merges once the change is tested. Standing instruction from an owner: for every change they ask for, Claude tests it, opens the pull request and merges it automatically, without asking whether to merge; ask first only when that owner says so for a specific change. Other contributors work in a fork and send pull requests for an owner to review. Read `README.md` first: it describes every page and game, and how each one stores its data.

## How the site is built

- Plain static HTML, CSS and JavaScript. There is no build step, package manager or framework; each page or game is a self-contained `index.html` in its own folder.
- `site.css` styles the home, Web Development Projects and Productivity pages. `account/account.js` adds the shared top bar and Google sign-in.
- Games and tools that sync between players use the existing Firebase project from the browser. Don't create a new Firebase project, and don't change the paths existing pages read and write (`games`, `members`, `rooms/...`), because the security rules are shared across games.

## Games

There are two places a game can live:

- **Public games** (Hype Cycle Exchange, Boxed) have their own folder at the site root, a full card in `projects/index.html`, and an entry in `sitemap.xml`.
- **Public Games pages** (`play/`): a public, indexed write-up page for each original Back Room game, generated from `play/games.json` (see `play/` in `README.md`). They link to each game's typed address, never the Back Room folder. Owner decision, December 2026, to get the site approved for ads.
- **Back Room games** live in `e63334287a3deaa3/<game>/` and get a card in `e63334287a3deaa3/index.html`. Since December 2026 (owner decision, to get the site approved for ads) the Back Room page, the phone page and every game with a Back Room card are indexed: each has `<meta name="robots" content="index,follow">`, a canonical link to its ascoding11.com address and an entry in `sitemap.xml`. A new released game gets the same three. Still `noindex,nofollow,noarchive` and out of the sitemap: the secret games (Rumble Karts, Starhop, Abyssal), admin-only previews, archived games with no card, the admin page and analytics. New games go in the Back Room unless an owner says otherwise.

When editing a game, read its section in `README.md` first and keep its existing storage paths, room prefixes and saved-data formats working, so players' saved progress and ratings carry over. Keep its touch controls working too, and keep the keyboard-and-mouse version unchanged on computers.

When adding a game:

- Give it its own folder with a self-contained `index.html` and a `preview.jpg` screenshot (1920 × 1200) for its card, plus its WebP copies from `python3 .github/scripts/previews.py e63334287a3deaa3/<game>` (run it again whenever a `preview.jpg` changes; see Faster opens in `README.md`). Copy the card markup and the page `<head>` (fonts, `site.css`, robots tag, canonical link) from an existing Back Room game; a preview stays `noindex` until it opens to everyone.
- Multiplayer games use the existing Firebase Realtime Database under `rooms/<prefix>-<code>`, with a new two-letter prefix not already used (see the list in the invite-link code in `index.html`). Add the prefix there and a matching `data-invite` on the game's Play button, so invite links like `ascoding11.github.io/#xx-1234` open the game.
- Draw other players with `../netsmooth.js` (see `README.md` and how Spire or Shell Crackers use it): stamp every position update with the time (`ts`), and show remote players from a short history of updates rather than moving them straight to the newest one, or they'll jump around over school Wi-Fi. Racing and ball games can project cars forward from their speed instead, like Kartwheel.
- A game that takes about two seconds or more to start on a school laptop opens with the shared loading screen, `../loadscreen.js`: two lines at the start of `<body>` with the game's own picture, colours, controls and tips, then `LoadScreen.step()` and `LoadScreen.done()` as it starts (how to at the top of the file). A quicker game doesn't need one.
- 3D games using three.js load `../autores.js` straight after `three.min.js`, so they drop resolution automatically on slow laptops (see `README.md`).
- The shared model maker, `../modelkit.js`, makes people, crowds and props for 3D games, and `../carkit.js` on top of it makes cars (see `.claude/skills/game-models/SKILL.md`); look there before building a character out of boxes and capsules.
- In a new 3D game, anyone who walks, runs, jumps, fights or dances moves with `../motionkit/` (see `.claude/skills/character-animation/SKILL.md`). Give each game its own character text, tuned in Motion Lab (ascoding11.com/motion-lab), so no two games jump or punch the same way.
- Don't change Firebase security rules or the Firebase config. If a game needs storage the current rules don't allow, say so in the pull request instead.
- If the game shows ads, follow the existing `AD_SLOT` pattern and leave `AD_SLOT` empty; Arjun fills it in, and load `/adrefresh.js` in the `<head>`. Mark in-game touch buttons that aren't inside `#touch` with `data-no-ad-refresh`, so tapping them during play never reloads an ad.
- Add its name (lower case, dashes) and its folder to the `GO` list at the top of `404.html`, so typing ascoding11.com/<name> opens it (see Typed game addresses in `README.md`).
- Load the shop inside the game: `<script src="/e63334287a3deaa3/gameshop.js" data-game="<folder>" defer></script>` (see `gameshop.js` in `README.md` for where its button goes). Looks are only ever won by chance, in drops, never picked and bought; a game that draws its own looks asks `GameShop` which ones the player has. `shop/tests/gameshop.test.mjs` fails for a game with a card and no tag.
- Add a section for the game to `README.md`, in the same style as the others: what it is, how it stores data, and anything a later editor needs to know.
- Add a `kind: 'game'` What's new entry for it as a new file in `e63334287a3deaa3/news/` (see the README there), with the game in `games`, its phone thumbnail as `img` and its Spanish in `es`, so it gets an "All new" cover with a Play button in What's new.
- Make it playable on a phone: on-screen touch controls shown only on touch screens (see how Shell Crackers or Kartwheel do it), with nothing overlapping in portrait or with the phone sideways. Then add it to the phone page: a row in `GROUPS` in `e63334287a3deaa3/m/index.html` and a 560 × 350 thumbnail in `e63334287a3deaa3/m/thumbs/`.

When renaming a game, keep its folder and saved data as they are, and add its previous name to `OLD_NAMES` in `e63334287a3deaa3/gamesearch.js` (so searching the old name still finds it) and the old address to `GO` or `OLD` in `404.html` (so ascoding11.com/<old-name> still opens it).

## Skills

`.claude/skills/` has this repo's own skills (character-animation, game-graphics, game-models, game-performance, war-game-series, and for Slickwater open-world-game, city-streaming, vehicle-handling and traffic-and-crowds) and all the game-dev skills from awesome-gamedev-agent-skills (see `.claude/gamedev-skills/README.md`), including engines and workflows the site doesn't use yet, for later projects. Use them, but the general ones often show Godot or Unity code: translate the idea to this site's plain JavaScript and three.js, and where they disagree with this file or the repo's own skills, this file and the repo's own skills win. The three.js skills target r187 with ES modules; follow them only for pages that have moved to r187.

## Rules

- Keep each pull request to one feature or fix, and leave unrelated code alone.
- What's new is for the big stuff. Only three things get a full cover (a slide of their own): a **new game** (`game`), a real **update to a game** (`feature` naming the game: new levels, modes, characters, a redesign), and a **new theme or look** for the site (`feature` with `"theme": true`). Everything else, bug fixes, small game tweaks and site changes (badges, panels, layout, the phone page), is a `fix`, or a `feature` that names no game, so it shows as one line In brief on the last slide instead. When in doubt, it's In brief.
- Write every entry so it sounds exciting but stays true: lead with what players get, use punchy, specific words ("20 new levels", "Race your own ghost"), and skip hype words ("insane", "epic", "massive", "game-changing"), stacked exclamation marks and anything bigger than the change really is. One `!` on a cover at most.
- Every pull request that changes something players will notice adds its What's new entry as **one new file** in `e63334287a3deaa3/news/` (copy `_example.json`; the README there lists the fields): `kind` (`game`, `feature`, `fix` or `soon`), a short title, bullet points written for players, a new game's name in `games` so it leads What's new with an "All new" cover for a week, and the Spanish for every line in `es`. An update to a game, or a teaser, also gets a `cover`: the headline on its cover, 2–4 simple words that say what's new at a glance ("New levels added!", "Redesigned characters", "Harder than ever"), never a sentence like "Driftfall characters get real builds" or a pun players have to work out, and without the game's name, which the cover already shows. Don't edit the top of `NEWS` in `news.js` and don't pick a version or date: when the pull request is merged, a workflow gives the entry the next version and the merge date, adds it to `news.js` and `news-es.js`, and deletes the file, so open pull requests never conflict there. The only exception is a change players can't notice at all (a README or comment edit); say so in the pull request and label it `no-news`. (Commits pushed straight to `main` can do the same, or edit `news.js` directly as before, since nothing else is editing it at that moment.)
- Don't change these without saying so clearly in the pull request: `.github/workflows/`, `_redirects`, `_routes.json`, `functions/`, `ads.txt`, `privacy.html`, `robots.txt`, `sitemap.xml`, `account/`, `analytics/`, AdSense code, or Firebase config.
- Never commit secrets, API keys, passwords or private files. `rounds.json` for Hype Cycle Exchange is deliberately kept out of the repo.
- Don't add outside scripts, trackers or ads unless the pull request is specifically about that.
- Write all game text, trivia questions and college prompt summaries in your own words; don't paste copyrighted text.
- When you add, rename or remove a page or game, update `README.md` and the cards on the home, `projects/` or `productivity/` pages to match.
- Test by serving the repo folder locally (for example `python3 -m http.server`) and opening the changed pages; check that they work at desktop and phone widths, and for multiplayer games, with two browser windows in the same room, before opening the pull request.

## Pull request description

Start the description with a few plain-English bullet points saying what changed and which pages it affects. Mention anything risky, such as deleted content, data storage changes, or edits to the files listed above.
