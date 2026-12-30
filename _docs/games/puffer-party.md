# Puffer Party

`e63334287a3deaa3/puffer-party/` · [All notes](../../README.md)

Puffer Party (Back Room), a hot-potato category word game for 2 to 12 (one canvas for the sea and the pufferfish,
plain elements for the ring and the answer box, no libraries; Firebase Realtime Database, same project and rules as
Rumble Karts, prefix `pf`; invite links go through the home page as `#pf-<code>`; Quick match uses `rooms/pf-pub-1`
to `pf-pub-4`; in the Parties list as `{ k: 'pf', … max: 12 }`).

**Answers** come from Deepword's bank: the page loads `../deepword/prompts.js` (never edits it) and uses the same
`norm` (lowercase, accents and punctuation stripped, `&` → "and", a leading "the" dropped), the same list format and
the same "keep the first copy" merging as `M()`.

**Deepword sub-game (December 2026):** it plays as a Deepword mode (Deepword's menu has a Puffer Party button;
`?from=dw` is stored in `sessionStorage` as `pufferparty:fromdw` and turns the Back pill into "‹ Deepword"; the name
box falls back to Deepword's saved `deepword-name`, read only). `loadEngine` fetches `../deepword/index.html`, cuts
out the code between its `answers and scoring: start` and `end` markers and runs it with a stand-in `document`
(`ENG_DOC`) that only loads a prompt's head file `../deepword/bank/<list>.js` (tails refused) and `bank/index.js`;
it uses that code's `check` (Deepword's spellings, plurals and near misses) and `rankInfo` (how common an answer
is). If the fetch or the code fails the game keeps its own simpler checking (`check0`, the old rules), so it never
stops working. Besides `CAT_DEFS` and the letter rounds, every Deepword prompt with at least `MIN_ANSWERS` answers
after `BLOCK` becomes a category keyed `d<n>` (`n` is the prompt's number in `DW_BANK`; its name is Deepword's
question, its topic shows as a chip, word puzzles are kind `dwords`), skipping one that is the same list and filter
as a category already there; about 720 categories in all (about 560 from Deepword prompts). `pickCat` never picks
the same kind twice in a row, and Deepword prompts are weighted lower (`DW_WT`, `DW_WORDS_WT`) so the classic
categories still come up. While a prompt's head file is still loading, a "doesn't fit" waits up to about 6 s for it
(`headBusy`/`wantHead`, "Checking the deep answers…"), on the host too.

**How deep:** every accepted answer gets Deepword's tier from `rankInfo` (`rarity`: 10 Shallows, 30 Reef, 50
Drop-off, 70 Deep water, 90 Abyss, Seafloor shown for 100) as a tag in the hint, the flying answer and the
said-list; it doesn't change the rules. The round state adds `dp` (each player's rarest tier this match), `dn` (that
answer, text up to 40) and `last.r`, all cleaned in `cleanRS`; results show "Deepest:".

**Look:** Deepword's pixel art: the sea is drawn at a third of the screen's resolution and scaled up pixelated
(`Sea`: banded, dithered water with Deepword's depth colours, rock walls, sand, coral, kelp, a shoal, marine snow,
bubbles and lights), the pufferfish is drawn pixel by pixel (`pxPuffer`, cached per size and swelling; hats still
use `drawPuffer`'s vector art, stamped into it), seats are Deepword's fish sprites in bubbles (`fishURL`) with life
pips and a ring for the fuse, the fuse also shows as a 20-cell air bar, and the panels, buttons and fonts (Jersey
15, Silkscreen, Press Start 2P) are Deepword's. `CAT_DEFS` lists the categories as
`[key, name, hint, Deepword list(s) joined by +, easy]` (`FOODS` is fourteen food lists merged); `LETTER_DEFS` adds
"Words / Animals / Foods starting with X", checking the letter against every spelling of an answer. A category is
only used if it has at least `MIN_ANSWERS` (60) answers, so a list that shrinks or disappears simply drops out; 164
make the cut today: 111 plain categories (45 of them added with the bank expansion, from Pokémon and Minecraft to "a
wizard's backpack") and 53 letter rounds. Category rounds forgive a stray plural and a near miss (the same
`nearMiss` rule as Deepword), word rounds don't, and a repeat is caught by the answer's first spelling, so "USA"
after "United States" is "already said".

**Rules:** players take turns round the ring; the one on the spot types answers until one fits and hasn't been said
in this category (wrong guesses only cost time). The fuse is 12 s, 0.45 s shorter after every answer down to 4.5 s,
and each new round starts 0.5 s shorter (not under 8 s); a category changes after 7–15 answers (a bit more than the
players left, plus a 1.5 s bonus on that turn) and after every pop. Time out and the puffer pops: lose one of three
lives, and the next player starts a new round with a new category; at zero lives you're out. Last one left wins; if
only bots are left the healthiest bot wins at once.

**Online:** each player writes only their own node `rooms/pf-<code>/players/<uid>` (`n, c, x, z, h, ts` as the
shared rules require, `x/z/h` 0, plus `j` join time, `a` their latest attempt
`<match>.<turn>.<k>|<text>|<server time>`, `ty` what they're typing `<match>.<turn>|<text>|<''|b|d>` (throttled to
one write per 150 ms, shown under the puffer for everyone), `rm` a rematch request), and the host also writes the
round state as JSON in `rs` with host number `he`, the same host election as Deepword's Blowfish Brawl (`Net.elect`:
the live player with the highest `he` carrying a valid state, else whoever joined first). The host runs the phases
(`lobby`, `count`, `turn`, `pop`, `over`), plans the bots' answers and timing into the state (`ba`, `bt`, so a new
host can carry on mid-turn), judges attempts (`judgeAttempt`; an answer stamped up to 0.4 s after the fuse still
counts, and the host waits 0.7 s before popping) and turns down a bad one with `nk`; players who leave are out
(`dropLeavers`). A page picks a host and runs the turns only while it is in touch with the database (`Net.inTouch`:
something it sent was answered in the last 8 s). Somebody whose phone locks, drops or reloads keeps their lives for 15 s
(`gone`, `AWAY_MS`; their turn still runs out and costs one); **Leave** writes `bye: 1` just before the entry goes, and
that counts at once. The rules are pure functions (`acceptAnswer`, `popTurn`, `afterPop`, `newMatchRS`). Guests rebuild
every round state with `cleanRS` (known fields only, ids checked, numbers clamped, the category key must exist), so
a new field must be added there too; names and answers are only ever set as text. A background tab keeps its node
fresh, and if it's the host keeps the turns moving, with a one-second timer. Bots fill the room to 4 when the box is
ticked; in a party launch (party.js's room `p` + 6 characters, `isPartyRoom`) the box is unticked and locked with
"No bots in party games", the host writes `set: {bots: 0}` and adds no bots whatever `set` says, so a party of one
waits in the lobby ("Waiting for your party to join.") until a second member arrives; **Solo** plays against 1–7
bots on this device with no database (it pauses while the tab is hidden or How to play is open: `holdAt` stops `Net.now()`, `unhold` moves the clocks on). Saved in the browser under `pufferparty:`
keys: `name` (plain text; party.js restores it), `mute`, `room`, `bots`, `seenHelp`, and `wins`, `answers`, `streak`
for the menu. Leaderboards hooks: `BackRoomStats.add('answers', 1)` and `max('streak', …)` per accepted answer,
`add('wins', 1)` for an online win with at least two humans. A test hook (`window.__pf`) exists only when
`navigator.webdriver` is set (it also has `DWE`, `engP`, `headBusy`, `wantHead`, `rarity`, `tierOf`, `check0`,
`pxPuffer` and `fishURL`). Puffer Party draws no other players' positions, so it doesn't use `netsmooth.js`.

**School-safe answers:** at load time it leaves out a short list of Deepword entries a school wouldn't want a bot to
say (`BLOCK`: the Sex Pistols, N.W.A, spotted dick, tit and booby, butt, bra, Hooters, dating apps and Omegle,
alcohol, bars, casinos and the like; `WORD_BLOCK`, for "Words starting with" rounds only: kill, gun, pistol, knife,
weed, blunt, hate), so bots never say them, they don't count toward a category's 60 and typing one just "doesn't
fit"; Deepword itself still has them. (That costs "Animals starting with P", which had exactly 60, which the bigger
bank has since brought back.) In-game chat: loads `gamechat.js` (T to chat while in a party; T still types in the
answer box). It has Spanish for its UI (`puffer-party/es.js`, lang.js, Language switch on the menu); the categories
and answers are Deepword's English lists, so they stay English and are tagged "En inglés" in Spanish.

**Wardrobe (hidden: captains only for now).** `PF_PUBLIC = false` and `wardOn()` (captains.js's
`may(false, 'wardrobe', 'pf-wardrobe')`; `?wardrobe=1` for tests on localhost or in an automated browser) decide
whether the menu shows a Wardrobe button; for everyone else `puffer-party/wardrobe.js` is never fetched and the game
is exactly as before, unless someone in the room wears something, in which case it is fetched to draw them. It has
32 items in four slots, numbered as in `../cosmetics.js` (`pp-…`): 18 hats the room's one pufferfish wears while
it's that player's turn (sports caps and helmets, two robot ones, two pirate ones with an eye patch, a fedora, a top
hat, shades, a wizard hat, a crown; drawn on the canvas inside `drawPuffer`'s new last argument; the puffer's size,
swelling, colour and spikes, which everyone reads as the timer, are unchanged, and nothing is drawn once it has
popped), 6 trails that fly to the next player in place of the bubbles when that player's answer counts
(`Fish.deflate(to, skip)`), 5 pops (extra pieces on top of the usual burst when the puffer pops on them) and 3
victory effects (kept to the sides of the screen, for everyone, when they win). The effects are the wardrobe's own
few dozen pieces, drawn on the `#fx` canvas only while they play, and skipped under `prefers-reduced-motion`. Saved
in this browser as `pufferparty:wardrobe` (JSON `[hat, trail, pop, victory]`); online, a player's own node carries
`cz: 'hat.trail.pop.victory'` (written with `Net.upd`) only while something is worn. Older pages ignore `cz`, the
round state `rs` is unchanged, and a page draws nothing extra for numbers it doesn't know. The test hook
`window.__pf` adds `WD` (with `wear(slot, n)`), `wardOn`, `wdLoad`, `wearOf` and `drawPuffer`. Its words and item
names are in `puffer-party/es.js`.

**Phones (December 2026):** with the phone's keyboard up sideways (230 px or less left) `fitViewport()` puts `tiny` on
`#app`, which keeps only the category, its air and the answer box. The result's buttons stick to the bottom of the card on
phones, and `setMsg()` scrolls its message into view on touch.
