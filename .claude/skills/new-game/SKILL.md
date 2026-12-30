---
name: new-game
description: Start, build, restyle or release a game on this site. Sets the graphics style from what the game is based on (blocky for Roblox-style, as real as possible for realistic subjects), requires every model, texture and sound to be built from scratch in code, and has the full checklist for adding a game. Use whenever the user asks for a new game, a game "like" or "based on" something, a remake or restyle of an existing game, or to open a preview game to everyone.
---

# New game

`CLAUDE.md` still applies; this file adds to it. Paths in the checklist are from the repo's root, and `../` paths are
from the game's own folder.

## 1. Graphics match what the game is based on

Decide this before drawing anything. Look up pictures of the real thing, then write one or two sentences naming the
style, its shapes, surfaces and light, and check every model against them.

| Based on | Style | How to build it |
|---|---|---|
| Roblox and obby games | Blocky | Plain boxes and box people, flat bright colours, simple studs or tiles. No `MK.human`, no rounded edges, no film effects |
| Minecraft-style block games | Voxel | One cube grid, small pixel textures made in code with nearest filtering |
| A cartoon or party game | Cartoon | Rounded, chunky shapes, big heads and hands, saturated colours, soft shadows |
| A retro or arcade game | Pixel or flat 2D | A fixed low resolution and a small palette, scaled up sharply |
| Real life: war, real sports, driving, flying, real places | As real as possible | Real measurements and proportions, worn and varied surfaces, physically based materials, sun and sky light, real shadows, fog and distance |

- Something not in the table: name what makes the original recognisable at a glance and build that.
- If the subject could go two ways ("a racing game"), use the style of whatever the owner named. If they named nothing,
  pick one and say which.
- **Ask for polish.** Claude keeps visuals simple unless told otherwise (Arjun has seen this), so end the task of every agent that
  makes something players see with: "Make visuals look better." Without a team, hold your own work to the same line. It means better
  work inside the chosen style: a blocky game stays blocky.
- Don't mix styles. A realistic car on a blocky street makes both look wrong.
- "As real as possible" is the High setting. Phones and school laptops get a lighter version of the same look, so use
  `game-performance` and quality tiers.
- Match the *style*, not the property: no copied characters, maps, logos, names or brands. A Roblox-style game is blocky,
  but it isn't called Roblox and doesn't use its characters.

## 2. Everything is built from scratch in code

- Models are shapes made in JavaScript; textures are drawn on a canvas or in a shader; sounds are made with Web Audio.
- **Online models, photos and drawings are reference only.** Look at them for proportions, part layout, colour and wear,
  note the real measurements, then build your own. Don't download one into the repo, load it in the game, convert it,
  or copy its points, textures or animation.
- No asset packs, model generators or `.glb` / `.gltf` / `.fbx` / `.obj` files, even free or CC0 ones. This overrides
  the general skills that suggest them (`create-game-assets`, `threejs-gltf-loading`).
- What is fine to use: three.js, the engine tools in `lib/engine/` (physics, paths, noise; see the `engine-tools` skill,
  and use it for every new high-end 3D game), and this repo's own shared code (`modelkit.js`, `carkit.js`, `scenery.js`,
  `motionkit/`, `netsmooth.js`). MotionKit's recorded moves are already in the repo and credited.
- **People in a realistic 3D game are the exception** (Arjun, 26 December 2026): start from the photo-real people in
  `peoplekit/` (`_docs/site/peoplekit.md`), not from `MK.human` or a new body in code. Dress them, and make what they hold
  and wear on top, in code. Stylised and blocky games still make their own people in code.
- Older games with downloaded art keep it until an owner asks for a replacement. Don't add more to them.
- If something truly can't be made in code (a famous painting, say), ask the owner before using a file.

**Building from a reference:** find three or more views (front, side, top), write down length, width, height and where
the main parts sit, block it out at that scale, compare its outline with the reference from the same angles, and only
then add detail and surface wear. Compare screenshots side by side, not from memory.

Which skill next: `game-graphics` for the look, `game-models` for people, cars and props, `character-animation` for
movement, `game-performance` for speed, `war-game-series` for war games.

## 3. Checklist

Copy this into your task list. A preview game (admin page only) can leave "Hooking it into the site" and "Telling
people" until it opens, except its notes file and README line.

### Files and pictures

- [ ] Give it its own folder with a self-contained `index.html` and a `preview.jpg` screenshot (1920 × 1200) for its card, plus its WebP copies from `python3 .github/scripts/previews.py e63334287a3deaa3/<game>` (run it again whenever a `preview.jpg` changes; see `_docs/site/faster-opens.md`). Copy the card markup and the page `<head>` (fonts, `site.css`, robots tag, canonical link) from an existing Back Room game; a preview stays `noindex` until it opens to everyone.

### Online play

- [ ] Multiplayer games use the existing Firebase Realtime Database under `rooms/<prefix>-<code>`, with a new two-letter prefix not already used (see the list in the invite-link code in `index.html`). Add the prefix there and a matching `data-invite` on the game's Play button, so invite links like `ascoding11.github.io/#xx-1234` open the game.
- [ ] Draw other players with `../netsmooth.js` (see `_docs/site/netsmooth.md` and how Spire or Shell Crackers use it): stamp every position update with the time (`ts`), and show remote players from a short history of updates rather than moving them straight to the newest one, or they'll jump around over school Wi-Fi. Racing and ball games can project cars forward from their speed instead, like Kartwheel.

### Building it

- [ ] A game that takes about two seconds or more to start on a school laptop opens with the shared loading screen, `../loadscreen.js`: two lines at the start of `<body>` with the game's own picture, colours, controls and tips, then `LoadScreen.step()` and `LoadScreen.done()` as it starts (how to at the top of the file). A quicker game doesn't need one.
- [ ] 3D games using three.js load `../autores.js` straight after `three.min.js`, so they drop resolution automatically on slow laptops (see `_docs/site/autores.md`).
- [ ] The shared model maker, `../modelkit.js`, makes people, crowds and props for 3D games, and `../carkit.js` on top of it makes cars (see `.claude/skills/game-models/SKILL.md`); look there before building a character out of boxes and capsules. Not for blocky games: those get plain box people (section 1).
- [ ] In a new 3D game, anyone who walks, runs, jumps, fights or dances moves with `../motionkit/` (see `.claude/skills/character-animation/SKILL.md`). Give each game its own character text, tuned in Motion Lab (ascoding11.com/motion-lab), so no two games jump or punch the same way.
- [ ] Leaving the app: in solo play the pause menu opens when a phone hides the page (`visibilitychange`), and every clock leaves out the time away. Test it with a 10-minute absence. Online play never pauses.
- [ ] Make it playable on a phone: on-screen touch controls shown only on touch screens (see how Shell Crackers or Kartwheel do it), with nothing overlapping in portrait or with the phone sideways. Then add it to the phone page: a row in `GROUPS` in `e63334287a3deaa3/m/index.html` and a 560 × 350 thumbnail in `e63334287a3deaa3/m/thumbs/`.
- [ ] Two iPhone things the test browser won't show: a text box or picker under 16 px makes Safari zoom in when it is tapped and stay zoomed, so give it 16 px inside `@media (pointer:coarse)`; and sideways, nothing sits under the notch, so use `env(safe-area-inset-left)` and `env(safe-area-inset-right)` for anything near the sides.

### Hooking it into the site

- [ ] When it opens to everyone: a card in `e63334287a3deaa3/index.html`, `<meta name="robots" content="index,follow">`, a canonical link to its ascoding11.com address and an entry in `sitemap.xml` (secret, preview and archived games stay `noindex` and out of the sitemap; see Games in `CLAUDE.md`).
- [ ] Add its name (lower case, dashes) and its folder to the `GO` list at the top of `404.html`, so its own address, ascoding11.com/<name>, opens it: the address bar shows it while the game is open (see `_docs/site/typed-game-addresses.md`). Then run `node .claude/scripts/gen_address_pages.mjs` (the page that gives a sent link its name and picture) and check with `node .claude/scripts/address_check.mjs`.
- [ ] Load the shop inside the game: `<script src="/e63334287a3deaa3/gameshop.js" data-game="<folder>" defer></script>` (see `_docs/site/gameshop.md` for where its button goes). Looks are only ever won by chance, in drops, never picked and bought; a game that draws its own looks asks `GameShop` which ones the player has. `shop/tests/gameshop.test.mjs` fails for a game with a card and no tag.
- [ ] Run `node .claude/scripts/offline_tag.mjs <folder>`: it puts `/offline.js` on the page, so the game works offline and never meets an old copy of its own scripts after an update (see `_docs/site/offline.md`). No `?v=` numbers on its files.
- [ ] Add its folder to `OWN` in `e63334287a3deaa3/keepsave.js`, with how its storage keys start, so an old tab never saves over a newer one (see `_docs/site/keepsave.md`).
- [ ] If the game shows ads, follow the existing `AD_SLOT` pattern and leave `AD_SLOT` empty; Arjun fills it in, and load `/adrefresh.js` in the `<head>`. Mark in-game touch buttons that aren't inside `#touch` with `data-no-ad-refresh`, so tapping them during play never reloads an ad.

### Telling people

- [ ] Write its notes in `_docs/games/<folder>.md`, in the same style as the others (title, folder, then what it is, how it stores data, and anything a later editor needs to know), and add its one line to `README.md`.
- [ ] Add a `kind: 'game'` What's new entry for it as a new file in `e63334287a3deaa3/news/` (see the README there), with the game in `games`, its phone thumbnail as `img` and its Spanish in `es`, so it gets an "All new" cover with a Play button in What's new.

### Before the pull request

- [ ] Put a real screenshot next to pictures of what the game is based on. Would a player name the style straight away?
- [ ] No downloaded art: `git diff --name-only origin/main...HEAD | grep -iE '\.(glb|gltf|fbx|obj|bin|hdr|mp3|ogg|wav)$'` prints nothing but `peoplekit/` files. Any other new picture is a screenshot of the game itself.
- [ ] Played at desktop and phone widths, upright and sideways, and with two browser windows if it is multiplayer.
- [ ] The tests for anything touched pass, including `node e63334287a3deaa3/shop/tests/gameshop.test.mjs` once the game has a card (serve the repo first: `python3 -m http.server 8962`).
