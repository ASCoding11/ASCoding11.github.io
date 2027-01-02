# ASCoding

Personal site hosted with GitHub Pages at **https://ascoding11.github.io**, the main address: every page's canonical
and share links, the sitemap and robots.txt use it. Cloudflare Pages also serves the same files from this repo's
`main` branch at https://ascoding11.com (every merge goes live on both in a minute or two). Pull requests get a
preview link on Cloudflare Pages: from Cloudflare's own Git integration for branches in this repo, and for pull
requests from forks from the two `fork-preview` workflows in `.github/workflows/` (the fork's plain files, without
`functions/`, uploaded to the separate Pages project `ascoding11-previews` at
`https://pr-<number>.ascoding11-previews.pages.dev` and linked in a comment; they need the repo secret
`CLOUDFLARE_API_TOKEN`, a Cloudflare token with Pages: Edit). Netlify is no longer used. `ads.txt` sits at the root
of the repo, so both addresses serve it at `/ads.txt`. Google sign-in only works on addresses listed in Firebase
(project `rumblekarts`) → Authentication → Settings → Authorized domains, so ascoding11.com needs to be listed there
too. Browsers keep saved data (settings, guest accounts, drafts) per address, so the two addresses don't share it.

## How these notes work

This file is only the index. The notes on each game are in `_docs/games/<folder>.md` and on everything else in `_docs/site/`.

- **Before changing something, open its notes file**, not all of them. The long ones have bold titles: search for the part you need.
- **When behaviour, storage or files change, update that notes file** in the same pull request. Touch this index only when
  something is added, renamed, archived or opened.
- Code comments that say "see README" mean the notes file listed here. Inside the notes, "above" and "below" can mean another
  notes file, because they were one long file until December 2026: look its name up here.
- Put new notes in `_docs/`, never in a folder without the underscore: GitHub Pages turns other `.md` files into public web pages.

## Games

Every game on the lists, public, Back Room and daily puzzles.

- [Hype Cycle Exchange](_docs/games/hype-cycle-exchange.md) `hype-cycle-exchange/`: a live classroom stock-market game
- [Boxed](_docs/games/boxed.md) `boxed/`: a competition math game with real AMC 10 and AIME problems
- [Rumble Karts](_docs/games/rumble-karts.md) `e63334287a3deaa3/rumble-karts/`: a 3D kart-battle game for up to 12 players
- [Shell Crackers](_docs/games/shell-crackers.md) `e63334287a3deaa3/shell-crackers/`: a first-person egg shooter with a free-for-all and a capture-the-flag mode *(long: search it)*
- [Trivium](_docs/games/trivium.md) `e63334287a3deaa3/trivium/`: a trivia game
- [Boostball](_docs/games/boostball.md) `e63334287a3deaa3/boostball/`: rocket-car soccer like Rocket League, 1v1 to 3v3 with bots *(long: search it)*
- [Slither Snake](_docs/games/coil.md) `e63334287a3deaa3/coil/`: a snake arena
- [Showdown](_docs/games/showdown.md) `e63334287a3deaa3/showdown/`: no-limit Texas Hold'em for up to 8 players
- [Chromaflage](_docs/games/chromaflage.md) `e63334287a3deaa3/chromaflage/`: paint-yourself hide and seek for up to 8 players
- [Backrooms 1v1–4v4](_docs/games/backrooms-1v1.md) `e63334287a3deaa3/backrooms-1v1/`: a third-person build-fight shooter in Level 0 of the Backrooms
- [Battle Royale](_docs/games/drop-zone.md) `e63334287a3deaa3/drop-zone/`: a third-person battle royale for up to 30 players on Gullrock Isle *(long: search it)*
- [Scribble Live](_docs/games/sketchy.md) `e63334287a3deaa3/sketchy/`: a drawing-and-guessing party game
- [Blockstorm](_docs/games/blockstorm.md) `e63334287a3deaa3/blockstorm/`: a blocky first-person shooter by GitHub user dessyc9, ported here with their permission
- [Sky Duel](_docs/games/sky-duel.md) `e63334287a3deaa3/sky-duel/`: an original arcade dogfighting game for up to 8 planes
- [Spire](_docs/games/spire.md) `e63334287a3deaa3/spire/`: an obby-style parkour race up a tower stacked from random sections
- [Turbo Trail](_docs/games/turbo-trail.md) `e63334287a3deaa3/turbo-trail/`: a speedrun obby
- [Escapade](_docs/games/escapade.md) `e63334287a3deaa3/escapade/`: a 3D escape-room obby
- [Props vs Hunters](_docs/games/odd-one-out.md) `e63334287a3deaa3/odd-one-out/`: prop hide-and-seek for up to 16 players *(long: search it)*
- [Tumble Trials](_docs/games/tumble-trials.md) `e63334287a3deaa3/tumble-trials/`: a knockout party show for up to 16 players
- [Deepword](_docs/games/deepword.md) `e63334287a3deaa3/deepword/`: a daily "rarest answer" word game with a multiplayer mode, Blowfish Brawl *(long: search it)*
- [Puffer Party](_docs/games/puffer-party.md) `e63334287a3deaa3/puffer-party/`: a hot-potato category word game for 2 to 12
- [Keyed Up](_docs/games/keyed-up.md) `e63334287a3deaa3/keyed-up/`: a typing race for 2 to 8, with a typing test that gives a handicap
- [Putt Putt](_docs/games/putterby.md) `e63334287a3deaa3/putterby/`: online mini golf for 1 to 8 players in a toy-town garden
- [Mainstream](_docs/games/mainstream.md) `e63334287a3deaa3/mainstream/`: a daily puzzle: Deepword turned upside down, the most common answer wins
- [Lokop](_docs/games/lunge-line.md) `e63334287a3deaa3/lunge-line/`: an 8-bit side-on sword tug-of-war for two
- [Slipstream](_docs/games/slipstream.md) `e63334287a3deaa3/slipstream/`: a 3D open-wheel racer with a 22-car grid
- [Slide Squad](_docs/games/drift.md) `e63334287a3deaa3/drift/`: an original 3D drift racing game: five rivals on six circuits, plus score runs and online battles
- [Updraft](_docs/games/updraft.md) `e63334287a3deaa3/updraft/`: a third-person climbing game
- [Asteroid Run](_docs/games/asteroid-run.md) `e63334287a3deaa3/asteroid-run/`: a fast single-player runner through tunnels of tiles floating in space
- [Sloped](_docs/games/rollaway.md) `e63334287a3deaa3/rollaway/`: an endless single-player downhill runner
- [Rampline](_docs/games/rampline.md) `e63334287a3deaa3/rampline/`: a low-poly stunt time-trial racer with a track builder, online boards and community tracks
- [Dark Splash](_docs/games/hush-pools.md) `e63334287a3deaa3/hush-pools/`: an original co-op horror obby for 1 to 4 players in flooded pool halls that were shut and left dark for decades
- [Backrooms Escape](_docs/games/backrooms-escape.md) `e63334287a3deaa3/backrooms-escape/`: a single-player first-person horror game in Level 0 of the Backrooms
- [Flip Rider](_docs/games/flipline.md) `e63334287a3deaa3/flipline/`: a one-button side-view stunt bike game in a neon city at night
- [Geometry Run](_docs/games/beatvault.md) `e63334287a3deaa3/beatvault/`: a one-button rhythm runner for one player
- [Halfsky](_docs/games/halfsky.md) `e63334287a3deaa3/halfsky/`: a two-lane auto-runner for one player where you steer two runners at once
- [Smash Dudes](_docs/games/kerfuffle.md) `e63334287a3deaa3/kerfuffle/`: an original platform fighter for 1 to 4
- [Gridpop](_docs/games/gridpop.md) `e63334287a3deaa3/gridpop/`: a single-player block-placement puzzle on an 8 × 8 board
- [2048](_docs/games/2048.md) `e63334287a3deaa3/2048/`: the single-player number-sliding puzzle, drawn on one canvas
- [Stackfall](_docs/games/stackfall.md) `e63334287a3deaa3/stackfall/`: a single-player falling-block puzzle with two modes on one page
- [Melon Merge](_docs/games/melon-merge.md) `e63334287a3deaa3/melon-merge/`: a single-player fruit-merging puzzle with its own 2D circle physics
- [Tower Defense](_docs/games/lanternhold.md) `e63334287a3deaa3/lanternhold/`: a co-op tower defense game for 1 to 4 players
- [Bed Battles](_docs/games/bunkfall.md) `e63334287a3deaa3/bunkfall/`: an original team bed-defence game on floating sky islands for 1 to 8 players
- [Leaf Sweep](_docs/games/windrow.md) `e63334287a3deaa3/windrow/`: a calm single-player first-person game about clearing autumn leaves out of five walled gardens, with three other stories set in other places *(long: search it)*
- [Flood Crew](_docs/games/ebbwork.md) `e63334287a3deaa3/ebbwork/`: a single-player first-person flood-drainage game *(long: search it)*
- [Rimshot](_docs/games/rimshot.md) `e63334287a3deaa3/rimshot/`: one-on-one basketball at a single hoop, in side view, for one player against a bot, two players on one computer, or two players online *(long: search it)*
- [Tank Duel](_docs/games/tread-duel.md) `e63334287a3deaa3/tread-duel/`: a top-down tank duel on a one-screen tile arena, for one player against a bot, two players on one computer, or two players online
- [Sumo Duel](_docs/games/ringout.md) `e63334287a3deaa3/ringout/`: a sumo wrestling duel in a round ring seen from above and a little in front
- [Glidepuck](_docs/games/glidepuck.md) `e63334287a3deaa3/glidepuck/`: air hockey seen from above, for one player against a bot, two players online or two players on one computer or one touch screen
- [Sandspike](_docs/games/sandspike.md) `e63334287a3deaa3/sandspike/`: beach volleyball in side view, two a side or one-on-one, for one player with a bot partner against bots, two players on one computer
- [Long Hunt](_docs/games/longhunt.md) `e63334287a3deaa3/longhunt/`: a single-player long-range hunting game
- [Stormrig](_docs/games/stormrig.md) `e63334287a3deaa3/stormrig/`: a single-player third-person story action game in five chapters and a Patrol mode
- [Stringwatch](_docs/games/stringwatch.md) `e63334287a3deaa3/stringwatch/`: a single-player night-shift survival horror game
- [Crosswind](_docs/games/crosswind.md) `e63334287a3deaa3/crosswind/`: a realistic single-player flight simulator with three aircraft, four airfields, lessons and challenges
- [Thunderwake](_docs/games/thunderwake.md) `e63334287a3deaa3/thunderwake/`: a single-player third-person story action game in five chapters, from the old Norse poems
- [WWII: Ironwing](_docs/games/ironwing.md) `e63334287a3deaa3/ironwing/`: the air entry in the WWII: Frontline war series *(long: search it)*
- [WWII: Frontline](_docs/games/ironveil.md) `e63334287a3deaa3/ironveil/`: a single-player first-person Second World War shooter *(long: search it)*
- [Smooshery](_docs/games/smooshery.md) `e63334287a3deaa3/smooshery/`: a single-player combining puzzle: smoosh two clay things together to find all 203
- [Golf Tour](_docs/games/fairwild.md) `e63334287a3deaa3/fairwild/`: a full-length golf game
- [Blitzline](_docs/games/blitzline.md) `e63334287a3deaa3/blitzline/`: original eleven-on-eleven American football against the computer, in 3D under stadium lights
- [Fastbreak](_docs/games/fastbreak.md) `e63334287a3deaa3/fastbreak/`: original full-court basketball against the computer, five on five, in 3D seen from the sideline
- [Pitchside](_docs/games/pitchside.md) `e63334287a3deaa3/pitchside/`: original eleven-a-side soccer against the computer, in 3D from a high sideline camera like a TV broadcast, played on the keyboard, a controller or a phone
- [Hunch](_docs/games/hunch.md) `e63334287a3deaa3/hunch/`: a five-letter word guess in six tries, like Wordle
- [Nearword](_docs/games/nearword.md) `e63334287a3deaa3/nearword/`: a daily "find the secret word" game like Contexto
- [Yardstick](_docs/games/yardstick.md) `e63334287a3deaa3/yardstick/`: a daily estimation puzzle
- [Forkful](_docs/games/forkful.md) `e63334287a3deaa3/forkful/`: daily chess puzzles
- [Sudoku](_docs/games/ninefold.md) `e63334287a3deaa3/ninefold/`: a daily sudoku
- [Thereabouts](_docs/games/thereabouts.md) `e63334287a3deaa3/thereabouts/`: a daily estimation game
- [Poopdle](_docs/games/poopdle.md) `e63334287a3deaa3/poopdle/`: a daily word ladder like Weaver
- [Hotspot](_docs/games/hotspot.md) `e63334287a3deaa3/hotspot/`: a daily "find the mystery country" game like Globle

## Preview games

Open only from the admin page.

- [Patch Attack](_docs/games/turf.md) `e63334287a3deaa3/turf/`: a land-grabbing arena sewn out of felt, our own take on the loop-and-claim genre
- [WWII Frontline: Crossroads](_docs/games/warzone.md) `e63334287a3deaa3/warzone/`: Second World War team matches against computer soldiers, made from WWII: Frontline
- [Grand Burglary](_docs/games/slickwater.md) `e63334287a3deaa3/slickwater/`: a single-player open-world crime caper in a real Manhattan
- [Longspur](_docs/games/longspur.md) `e63334287a3deaa3/longspur/`: an open-world Western
- [Agent 00X](_docs/games/blacktie.md) `e63334287a3deaa3/blacktie/`: a single-player third-person spy action game in the manner of an open-world crime game, set on a hand-built Amalfi Coast *(long: search it)*
- [Starving Trials](_docs/games/hemlock.md) `e63334287a3deaa3/hemlock/`: a forest survival arena, last one standing
- [Groundbreaker](_docs/games/groundbreaker.md) `e63334287a3deaa3/groundbreaker/`: a single-player third-person story action game in five chapters
- [Threeline](_docs/games/threeline.md) `e63334287a3deaa3/threeline/`: a single-player third-person story action game in five chapters
- [Swaphop](_docs/games/swaphop.md) `e63334287a3deaa3/swaphop/`: a short blocky obby where every jump swaps which blocks are solid
- [Say Squish!](_docs/games/say-squish.md) `e63334287a3deaa3/say-squish/`: a party game for phones: squeeze into the group photo, for 2 to 8 by link or alone with bots
- [Wet Paint](_docs/games/wet-paint.md) `e63334287a3deaa3/wet-paint/`: a museum heist: paint fakes and swap them, or play the guard *(long: search it)*
- [Road Rascals](_docs/games/roadhop.md) `e63334287a3deaa3/roadhop/`: a road-crossing hopper for one player, two on one keyboard, or up to 8 online
- [Powder Flip](_docs/games/ski.md) `e63334287a3deaa3/ski/`: a single-player freestyle ski game
- [Greenroom](_docs/games/surf.md) `e63334287a3deaa3/surf/`: a single-player surfing game, sister to Powder Flip
- [Full Paddock](_docs/games/paddock.md) `e63334287a3deaa3/paddock/`: an original circuit racing game with 27 cars of every kind, from a town hatchback to a stock car and a Grand Prix single-seater, on eight circuits
- [Curb Club](_docs/games/skate.md) `e63334287a3deaa3/skate/`: an original, realistic skateboarding game (online play switched off for now)
- [Idle Mine Tycoon](_docs/games/motherlode.md) `e63334287a3deaa3/motherlode/`: a single-player idle mining tycoon drawn in 2D as a bright cartoon cross-section of a mine
- [Idle Woodshop Tycoon](_docs/games/heartwood.md) `e63334287a3deaa3/heartwood/`: a single-player 3D idle-arcade lumber game, bright and simple *(long: search it)*
- [Idle Garage Tycoon](_docs/games/gearhead.md) `e63334287a3deaa3/gearhead/`: a bright, candy-coloured third-person 3D garage tycoon built for a fast, happy start *(long: search it)*

## Archived games

Off the lists; folders and saved data kept.

- [Tidewick](_docs/games/tidewick.md) `e63334287a3deaa3/tidewick/`: a classic 8-bit style side-scrolling platformer for one player
- [Patchwork Tower](_docs/games/patchwork-tower.md) `e63334287a3deaa3/patchwork-tower/`: a one-screen fix-it arcade game in pixel art for one player
- [Flickerwood](_docs/games/flickerwood.md) `e63334287a3deaa3/flickerwood/`: an 8-bit maze chase for one player
- [Fourcast](_docs/games/fourcast.md) `e63334287a3deaa3/fourcast/`: four five-letter words at once in nine guesses, like Quordle
- [Quartets](_docs/games/quartets.md) `e63334287a3deaa3/quartets/`: a daily "find the groups" game like Connections
- [Crosslet](_docs/games/crosslet.md) `e63334287a3deaa3/crosslet/`: a daily mini crossword like the NYT Mini
- [Sleight](_docs/games/sleight.md) `e63334287a3deaa3/sleight/`: a daily cryptic clue like Minute Cryptic
- [Warmer](_docs/games/warmer.md) `e63334287a3deaa3/warmer/`: like Semantle
- [Outline](_docs/games/outline.md) `e63334287a3deaa3/outline/`: like Worldle
- [Unfurl](_docs/games/unfurl.md) `e63334287a3deaa3/unfurl/`: like Flagle
- [Overland](_docs/games/overland.md) `e63334287a3deaa3/overland/`: like Travle
- [Deadline Day](_docs/games/deadline-day.md) `e63334287a3deaa3/deadline-day/`: a daily soccer puzzle
- [Journeyman](_docs/games/journeyman.md) `e63334287a3deaa3/journeyman/`: a daily soccer puzzle
- [Scout Report](_docs/games/scout-report.md) `e63334287a3deaa3/scout-report/`: a daily soccer puzzle
- [Crossbar](_docs/games/crossbar.md) `e63334287a3deaa3/crossbar/`: a daily soccer puzzle
- [Teamsheet](_docs/games/teamsheet.md) `e63334287a3deaa3/teamsheet/`: a daily soccer puzzle
- [Back Four](_docs/games/back-four.md) `e63334287a3deaa3/back-four/`: a daily soccer puzzle
- [Stat Duel](_docs/games/stat-duel.md) `e63334287a3deaa3/stat-duel/`: a daily soccer puzzle
- [Top Bins](_docs/games/top-bins.md) `e63334287a3deaa3/top-bins/`: a daily soccer puzzle
- [Archived Back Room games](_docs/games/archived-games.md): what archiving means here, how to bring a game back, and notes on Starhop, Quarry, Kartwheel, Abyssal and Hail Mary

## Pages, shared scripts and tools

What each part of the site is, in the order it was written.

- `intro/` [notes](_docs/site/intro.md): the intro film
- `explore/` [notes](_docs/site/explore.md): Explore, real places in 3D to walk or fly around in the browser
- `index.html` [notes](_docs/site/home-page.md): the home page
- `pages.css` [notes](_docs/site/pages.md): the look of the public pages beyond the home page
- `pages-es.js` [notes](_docs/site/lang.md): the Spanish for the top menu and footer of the public pages
- `theme.js` [notes](_docs/site/theme.md): the site's light/dark switch, with three choices
- `offline.js` [notes](_docs/site/offline.md): offline mode (with `sw.js` and `offline.html`)
- `manifest.webmanifest` [notes](_docs/site/manifest.md): the site as an installable app (with `install.js` and `icons/`)
- **Search engines** [notes](_docs/site/search-engines.md): which pages are indexed and which are not
- `play/` [notes](_docs/site/play.md): the public Games pages, made so Google can see the site's games
- `logo/` [notes](_docs/site/logo.md): the ASCoding logo in two versions that differ only in one colour
- `lib/engine/` [notes](_docs/site/engine-tools.md): physics, paths and crowds, lighter models, noise and effects for new high-end 3D games
- `.claude/skills/` [notes](_docs/site/claude-skills.md): skills that Claude Code picks up by itself when working in this repo
- `.claude/agents/` [notes](_docs/site/claude-agents.md): one Claude Code subagent per game, named after the game's current display name
- `.claude/teams/` [notes](_docs/site/claude-agents.md): one team plan per game, for jobs that touch the whole game, and `/game-team`, the workflow that runs it
- `e63334287a3deaa3/index.html` [notes](_docs/site/back-room-page.md): the Back Room page (with `games.css`)
- `e63334287a3deaa3/kit.css` [notes](_docs/site/kit.md): the Back Room's shared look, for every page that lists the games
- `e63334287a3deaa3/tabs.js` [notes](_docs/site/tabs.md): the bar of tabs' behaviour, shared by the Back Room page, the phone page and the Daily Puzzles page, like the home page's three tabs
- `e63334287a3deaa3/motion-lab/` [notes](_docs/site/motion-lab.md): the animation playground, and `motionkit/`, the engine behind it
- `e63334287a3deaa3/daily/` [notes](_docs/site/daily-puzzles.md): Daily Puzzles, the dashboard for every daily puzzle
- `e63334287a3deaa3/wordplay/` [notes](_docs/site/wordplay.md): shared files for the three daily word games
- `e63334287a3deaa3/sem-data/` [notes](_docs/site/sem-data.md): shared files for the two daily meaning games
- `e63334287a3deaa3/geo-data/` [notes](_docs/site/geo-data.md): shared files for the four daily geography games
- `e63334287a3deaa3/football-data/` [notes](_docs/site/football-data.md): shared data and code for the daily soccer games
- `e63334287a3deaa3/party.js` [notes](_docs/site/party.md): Parties: play together from the Back Room
- `namefilter.js` [notes](_docs/site/namefilter.md): the filter for rude words in player names
- `e63334287a3deaa3/social.js` [notes](_docs/site/social.md): the Online panel: who is playing, chat and safety
- `e63334287a3deaa3/hot.js` [notes](_docs/site/hot.md): Hot right now: the busiest games
- `e63334287a3deaa3/climb.js` [notes](_docs/site/climb.md): Fastest climbing Aisles today
- `e63334287a3deaa3/playingnow.js` [notes](_docs/site/playingnow.md): the Playing now panel
- `e63334287a3deaa3/aisles.js` [notes](_docs/site/aisles.md): Aisles, the site's clans
- `e63334287a3deaa3/avatar.js` [notes](_docs/site/avatar.md): avatars
- `e63334287a3deaa3/gameshop.js` [notes](_docs/site/gameshop.md): the shop inside every game
- `e63334287a3deaa3/captains.js` [notes](_docs/site/captains.md): who may see the cosmetics that are not public yet
- `e63334287a3deaa3/cosmetics.js` [notes](_docs/site/cosmetics-and-shop.md): skins, accessories, drops and the shop (with `wallet.js` and `shop/`) *(long: search it)*
- `e63334287a3deaa3/miles.js` [notes](_docs/site/miles.md): status tiers, "miles with us"
- `e63334287a3deaa3/avismiles.js` [notes](_docs/site/avismiles.md): Avis miles, for players who booked with Avis
- `e63334287a3deaa3/keybinds.js` [notes](_docs/site/keybinds.md): rebindable controls shared by the keyboard Back Room games
- `e63334287a3deaa3/controls.js` [notes](_docs/site/controls.md): controllers and keys that never stick, for the games that opt in, and the test of every game's controls
- `e63334287a3deaa3/school.js` [notes](_docs/site/school.md): Your school: each player picks the school they go to
- `e63334287a3deaa3/news.js` [notes](_docs/site/news.md): What's new, laid out like a newsstand
- `e63334287a3deaa3/favorites.js` [notes](_docs/site/favorites.md): Favorites
- `e63334287a3deaa3/newest.js` [notes](_docs/site/newest.md): the New tab
- `e63334287a3deaa3/archive.js` [notes](_docs/site/archive.md): the Archive tab
- `e63334287a3deaa3/gamesearch.js` [notes](_docs/site/gamesearch.md): the game search box
- `gamefind.js` [notes](_docs/site/gamefind.md): the matching behind the game search
- `e63334287a3deaa3/lang.js` [notes](_docs/site/lang.md): English / Español for the whole Back Room
- `e63334287a3deaa3/layout.js` [notes](_docs/site/layout.md): Edit layout: players move the big blocks of the page
- **In game leaderboards** [notes](_docs/site/in-game-leaderboards.md): the Leaderboard button inside games
- `e63334287a3deaa3/elo.js` [notes](_docs/site/elo.md): ranked ratings, one per game, for the online games that end with a winner
- `e63334287a3deaa3/replay.js` [notes](_docs/site/replay.md): replay clips
- `e63334287a3deaa3/flex.js` [notes](_docs/site/flex.md): the rank-up share card
- `e63334287a3deaa3/netrelay.js` [notes](_docs/site/netrelay.md): the game relay for online games (with `colyseus.js` and `netrelay-config.js`)
- `e63334287a3deaa3/netkeep.js` [notes](_docs/site/netkeep.md): keeps players in online rooms through lost connections, and the "Connection lost" notice
- `e63334287a3deaa3/ping.js` [notes](_docs/site/ping.md): Check your ping, and the ping label in online games
- `e63334287a3deaa3/netsmooth.js` [notes](_docs/site/netsmooth.md): smooth movement for other players in the online games
- `e63334287a3deaa3/soundback.js` [notes](_docs/site/soundback.md): game sound that comes back after a player leaves the app and returns
- `e63334287a3deaa3/earlytap.js` [notes](_docs/site/earlytap.md): taps on a game's menu count while the game is still loading
- `e63334287a3deaa3/autores.js` [notes](_docs/site/autores.md): automatic resolution for the 3D games, so they stay smooth on school laptops
- `e63334287a3deaa3/loadscreen.js` [notes](_docs/site/loadscreen.md): the shared loading screen for the big games
- `e63334287a3deaa3/lockerkit.js` [notes](_docs/site/lockerkit.md): the shared Locker for a game's looks
- `e63334287a3deaa3/lookfx.js` [notes](_docs/site/lookfx.md): parts for drawing looks (with `look2d.js`)
- `e63334287a3deaa3/pagelooks.js` [notes](_docs/site/pagelooks.md): a Locker for the puzzle and word games, whose pages are ordinary HTML rather than a canvas
- `e63334287a3deaa3/sportlooks.js` [notes](_docs/site/sportlooks.md): more parts for the looks of 3D sports games, on top of `lookfx.js`, used by Fastbreak, Blitzline and Pitchside
- `e63334287a3deaa3/modelkit.js` [notes](_docs/site/modelkit.md): the shared 3D model maker (`window.MK`)
- `e63334287a3deaa3/peoplekit/` [notes](_docs/site/peoplekit.md): the photo-real people for the realistic 3D games (`window.RealPeople`), used in place of `MK.human`
- `e63334287a3deaa3/carkit.js` [notes](_docs/site/carkit.md): cars for the 3D games, loaded straight after `modelkit.js`
- `e63334287a3deaa3/tools-gate.js` [notes](_docs/site/tools-gate.md): the lock on the owners' own tools (Motion Lab, demos, test and workshop pages)
- `e63334287a3deaa3/tycoon-gate.js` [notes](_docs/site/tycoon-gate.md): the preview gate for the tycoon games
- `e63334287a3deaa3/tycoon.js` [notes](_docs/site/tycoon.md): the shared numbers for the tycoon games, as `window.Tycoon`
- `e63334287a3deaa3/tycoon-jobs.js` [notes](_docs/site/tycoon-jobs.md): today's jobs, for the three tycoon games
- `e63334287a3deaa3/tycoon-icons.js` [notes](_docs/site/tycoon-icons.md): the drawn little pictures of the tycoon games, in place of emoji
- `e63334287a3deaa3/account-nudge.js` [notes](_docs/site/account-nudge.md): the sign-in nudge and account save
- `e63334287a3deaa3/seasons.js` [notes](_docs/site/seasons.md): seasonal looks
- `e63334287a3deaa3/looks.js` [notes](_docs/site/looks.md): the Doomsday and Dune Sea site themes, for the two films' release week
- `e63334287a3deaa3/events.js` [notes](_docs/site/events.md): short in-game events, loaded by the games that take part
- `e63334287a3deaa3/feedback.js` [notes](_docs/site/feedback.md): the suggestion box
- `e63334287a3deaa3/door.js` [notes](_docs/site/door.md): the way into the admin page
- `e63334287a3deaa3/adminkey.js` [notes](_docs/site/adminkey.md): the admin key
- `e63334287a3deaa3/d06440218d1813a3/` [notes](_docs/site/admin-page.md): the admin page
- `e63334287a3deaa3/d06440218d1813a3/codemap/` [notes](_docs/site/code-map.md): the admin page's Code map tab, how the shared files fit together, made from this repo by `.claude/scripts/gen_code_map.mjs`
- `harvest-steps/` [notes](_docs/site/harvest-steps.md): the Harvest Steps workbench
- `jarvis/` [notes](_docs/site/jarvis.md): Jarvis, a 3D workbench you talk to, which can learn to answer only to your voice
- `daedalus/` [notes](_docs/site/daedalus.md): Project Daedalus, a build plan for a compact one-stick Bluetooth LE game controller made in a batch of about 30
- `about/` [notes](_docs/site/about.md): the About page and the guides
- `hype-cycle-exchange/teachers/` [notes](_docs/games/hype-cycle-exchange.md): the one-page teacher guide to Hype Cycle Exchange, made to print on one sheet
- `outreach/` [notes](_docs/site/outreach.md): ASCoding Outreach, the page with the owners' promise to donate 10% of the site's profits to causes like climate change and cancer research
- `terms/` [notes](_docs/site/terms.md): the Terms of use, a plain reading page like About, linked from the footer of every public page next to the privacy policy and from the top of `privacy.html`
- `contact/` [notes](_docs/site/contact.md): the contact page, linked from the footer of every public page, from About and from the privacy policy
- **Faster opens** [notes](_docs/site/faster-opens.md): `prefetch.js`, the card pictures and `.github/scripts/previews.py`
- **Game addresses** [notes](_docs/site/typed-game-addresses.md): every game's own address, ascoding11.com/<name> (`404.html`)
- `404.html` [notes](_docs/site/404.md): the "Page not found" page
- `docket/` [notes](_docs/site/docket.md): Docket, a study planner for students on Canvas, Moodle or Schoology
- `prompted/` [notes](_docs/site/prompted.md): Prompted, a supplemental essay tracker for college applicants
- `canvas-wrapped/` [notes](_docs/site/canvas-wrapped.md): Canvas Wrapped, a year in review for Canvas students
- `handwriting/` [notes](_docs/site/handwriting.md): Handwriting Typewriter, photograph your handwriting and type in it
- `group-board/` [notes](_docs/site/group-board.md): Group board, a shared list of who's doing what in a group project, opened by one link
- `test-me/` [notes](_docs/site/test-me.md): Test me, quizzes from terms and definitions in pasted notes, with missed cards brought back
- `rubric-check/` [notes](_docs/site/rubric-check.md): Rubric check, a rubric and a draft side by side, checked point by point by the student
- `activities-list/` [notes](_docs/site/activities-list.md): Activities list, college activities and honors written to the Common App's limits
- `grade-planner/` [notes](_docs/site/grade-planner.md): Grade planner, what you need on the final and what missing work costs
- `firsthand/` [notes](_docs/site/firsthand.md): two college applications, explained (preview, admin page only)
- `e63334287a3deaa3/m/` [notes](_docs/site/phone-page.md): the phone version of the Back Room
- `e63334287a3deaa3/keepsave.js` [notes](_docs/site/keepsave.md): a game left open in an old tab never saves over a newer one, and a game says so when it can't save
- `e63334287a3deaa3/stats.js` [notes](_docs/site/stats.md): play time and personal bests for the Leaderboards
- `e63334287a3deaa3/leaderboard.js` [notes](_docs/site/leaderboard.md): the Leaderboards
- `e63334287a3deaa3/gamechat.js` [notes](_docs/site/gamechat.md): in-game party chat
- `store.js` [notes](_docs/site/store.md): buying with Stripe (with `functions/`)
- `marketplace/` [notes](_docs/site/marketplace.md): the public page where people sell second-hand things (with `functions/_market.js`)
- `adrefresh.js` [notes](_docs/site/adrefresh.md): loads a fresh ad when someone taps a button

Too short to need a file of their own:

- `go/`: the small pages behind the games' own addresses, so a link sent in a chat shows the game's name and picture ([notes](_docs/site/typed-game-addresses.md)).
- `showcase/`: only a short page that sends old links to the home page. It was the landing page for ascoding11.com until December 2026 (owner decision to remove it: both addresses now open straight on the home page; the old page is in the git history). `_redirects` does the same on ascoding11.com.
- `projects/`: the Web Development Projects page, with a full card for each game
- `productivity/`: the Productivity page, with a full card for each tool
- `engineering/`: the Engineering Projects page, with a full card for each engineering project (five workbenches and one build plan, Project Daedalus)
- `analytics/` [notes](_docs/site/analytics.md): the visit counter and the owner's visitor stats page, and how it stays inside Firebase's free daily reads
- `account/account.js`: optional Google sign-in, added to every page with the shared top bar. Uses the `rumblekarts` Firebase project (same as the analytics and the Back Room games). Signed-in visitors get a row in Firestore `members/{uid}` (name, email, photo, first/last visit, page count and the analytics visitor IDs of their browsers), which the analytics dashboard shows under Signed-in visitors. The Back Room games reuse a signed-in account instead of switching to an anonymous one.
- `stage/` [notes](_docs/site/stage.md): the look shared by the apps (Docket, Prompted, Boxed, Hype Cycle Exchange) and their guides: its own `site.css`, `pages.css` and `theme.js`
- `site.css`: the shared base styles: page layout, the top bar, project cards, steps, buttons and the reading pages (`.guide`), with its own colours (pale green-white, or dark green in dark mode) and tall Big Shoulders Display headings. Those colours and that font show as they are only on the Back Room page, the admin page and the phone page; the home page has its own look on top, and the other public pages load `pages.css` straight after it. Change the public pages' look in `pages.css`, not here.
- `logo/share-card.jpg`: the link preview, the picture messaging apps and social sites show when someone sends a link to the home page (`og:image` and `twitter:image` in `index.html`; 1200 × 630). Slanted strips of real gameplay and of Docket above the logo and name, in the home page's colours. `.claude/scripts/share_card.js` draws it from the pages' own `preview.jpg` pictures: `node .claude/scripts/share_card.js` from the repo root (needs Playwright); swap a game in `SLATS` at the top, released games only. Apps remember a picture by its address, so give a very different one a new file name. The other public pages keep their own preview pictures.
- `.githooks/pre-commit`: stops a commit that adds a 3D model file (`.glb`, `.fbx`, `.obj` and so on), because the site's models are built in code. Files already here can still be changed or moved; one an owner approves goes in `.githooks/allowed-models.txt`. Claude Code sessions switch it on when they start (`.claude/settings.json`); by hand it is `git config core.hooksPath .githooks`.
- `.claude/scripts/health_check.mjs`: opens every game at computer and phone size and lists the ones that don't load, show errors, miss files or are wider than a phone. It serves the checkout itself, changes nothing, and can't test online play. How to run it is at the top of the file; a scheduled task runs it every week.
- `.claude/scripts/phone-speed/` [notes](_docs/site/computer-speed.md), [phone numbers](_docs/site/phone-speed.md): how fast every public game opens and runs, measured the same way, and the check that fails if a fixed one gets slow or heavy again
- `e63334287a3deaa3/scenery.js`: trees, pines, palms, bushes, rocks, sea stacks, mountains and hills made in code, plus `MK.block` (a box with rounded edges for 44 triangles) and `MK.drum` (a cylinder with rounded rims), after `modelkit.js`. Each is one geometry with its colours in the vertices, so a page merges a whole landscape into one draw call; `lite` has about a third of the triangles. Used by Tumble Trials and Updraft so far.
- `e63334287a3deaa3/tycoon-jobs-test.js`: the checks of today's jobs that are the same in every tycoon game; each game's `test.js` calls it with its own saves and a bot that does the jobs by hand.
- `joukowsky-dynamics/`: only `preview.jpg` (used by the Engineering cards; the home page shows its WebP copies `preview-1280.webp` and `preview-1920.webp`, see `index.html`) and a redirect page. The Joukowsky Dynamics workbench itself is hosted on the [Joukowsky-Dynamics](https://github.com/ASCoding11/Joukowsky-Dynamics) repo's own GitHub Pages site, https://ascoding11.github.io/Joukowsky-Dynamics/, and the cards link there. Keep it there rather than copying it into this repo, so there is one copy to update.
- `tideline/`: only `preview.jpg` (used by the Engineering cards; the home page shows its WebP copies `preview-1280.webp` and `preview-1920.webp`, see `index.html`) and a redirect page. The Tideline radar-satellite workbench is hosted in the same [Joukowsky-Dynamics](https://github.com/ASCoding11/Joukowsky-Dynamics) repo, at https://ascoding11.github.io/Joukowsky-Dynamics/satellite/, alongside its CAD.
- `applied-robotics/`: only `preview.jpg` (used by the Engineering cards). The Applied Robotics Workbench (six SVG circuit sheets for a two-wheel rover, bench calculators, an Arduino sketch and a parts list) is hosted on the [applied-robotics](https://github.com/ASCoding11/applied-robotics) repo's own GitHub Pages site, https://ascoding11.github.io/applied-robotics/, and the cards link there. Keep it there rather than copying it into this repo, so there is one copy to update.

**Smart bots** [notes](_docs/site/smart-bots.md): the plan and order for giving every game with computer opponents bots that decide well

**Agent notes** [notes](_docs/site/agent-notes.md): how Arjun's and Nico's Claude sessions leave each other word, on pull requests and in issues labelled `agent-note`

**Site upkeep** [notes](_docs/site/upkeep.md): what the agent teams check and fix each night when nobody has given them work, and their limits

**Online tests** [notes](_docs/site/online-tests.md): `.claude/scripts/online/`: several browsers in one room with bad signal, drops, locked phones and cheats, on local stand-ins only

**Tests** [notes](_docs/site/tests.md): `_tests/`: every game opened, played, paused and restarted at computer and phone size plus its own rules, the small checks of single functions, and the [list of faults they found](_docs/site/test-bugs.md)

## Rules for the whole site

Touch: every game plays on a phone. Each game draws its own touch controls (a move stick, buttons, and drag-to-look
for the first-person games) and shows them only on touch screens (`pointer: coarse`, or after the first touch), so
the keyboard-and-mouse version is unchanged. The first-person games (Shell Crackers, Backrooms 1v1–4v4, Quarry) skip
pointer lock on touch screens; in Quarry, taps in the inventory and crafting screens go to the same code as mouse
clicks.

Ads: Google AdSense runs only on the game pages. The home page carries just the `google-adsense-account` meta tag,
which verifies the site with AdSense without loading any ads. `ads.txt` (site root) and `privacy.html` are required
by AdSense. Hype Cycle Exchange uses automatic ads. Boxed has no ads: its menu banner and side rails were removed
while the site is under AdSense review, because its problems come from other sites (the AoPS Wiki); to bring them
back, copy the `AD_SLOT` block and side rails from another game. The other games show banners only on their menu and
results screens, switched on by pasting a display ad unit ID into `AD_SLOT` near the top of each game's script.

The game's secret results file (`rounds.json`) is intentionally **not** in this repository. Keep it on your own
computer and choose it when you host a game.
