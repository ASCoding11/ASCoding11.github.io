# Showdown

`e63334287a3deaa3/showdown/` · [All notes](../../README.md)

Showdown (Back Room), no-limit Texas Hold'em for up to 8 players (Firebase Realtime Database rooms under
`rooms/sd-…`, same project and rules as Rumble Karts; invite links go through the home page as `#sd-<code>`).
Everything travels through each player's own node: the dealer (the player with the newest dealer number, or with
none yet, whoever has been in the room longest) runs the table and publishes it as JSON in `tb`, and seals each
player's hole cards to that player's key in `hc` (ECDH P-256 + AES-GCM via Web Crypto), so the database never holds
readable hole cards; players write only their own action (`ac`), sit-out (`sit`), rebuy (`rb`) and chat (`ch`). The
dealer's browser does see every card, so it isn't cheat-proof against a dealer with developer tools. If the dealer
drops, the next player takes over from the last table it saw and refunds the hand in progress. A page deals only while
it is in touch with the database (`Net.inTouch`: something it sent was answered in the last 8 s); without that it can't
tell who is really there. Somebody whose phone locks, drops or reloads keeps their seat, cards and time to act for 15 s
(`gone`, `AWAY_MS`); **Leave** writes `bye: 1` just before the entry goes, which frees the seat at once. A player who
reloads has a new key, so the dealer seals their cards again (`sealHoles`). Between changes the dealer sends only the
time (`heartbeat`). A table from another page goes through `cleanTb` (known fields only, numbers clamped), so a new
field in `pub()` must be added there too. Bots (Easy, Normal,
Hard) fill empty seats and run in the dealer's browser. A party launch (party.js's room `p` + 6 characters,
`isPartyRoom`) is people only: the room starts with `bots: 0` in the table settings whatever this browser's Fill
seats says, a new dealer that finds bots in a party room turns them off and lets its bots go, and the menu shows
Fill seats locked to People only with "No bots in party games" while the room box holds a party code (a party of one
waits at the table for another player, as in any People only room). Play chips only; nothing is stored between
sessions except practice stats in the browser. The look is all page elements and CSS, with no pictures: the rail,
felt, cards (`.cd`), chips (`.chip`) and seat plates are drawn with gradients and shadows, and the felt's weave is
one small speckle tile made once in the script (`feltGrain`, which has its own random-number generator so it never
touches the one the cards and bots use). `layout()` sizes and places everything; on a short, wide screen (a phone
held sideways: wider than tall and at most 520 px high) it adds `.dock` to `#app`, which turns the action bar into a
column on the right, shows the table message in `#dockmsg` above the buttons instead of in the middle of the table,
and gives the table the space to the left. The moving parts are the deal, the card flip, winning cards lifting (the
`translate` property, so it can run with the flip, which uses `transform`), chips sliding to and from the pot, and a
slow halo on whoever's turn it is; all of them are switched off under `prefers-reduced-motion`. None of this is sent
to other players. It has Spanish: its words are in `showdown/es.js` (lang.js), with a Language switch on the menu;
the hand log and table messages still travel between players in English, and each page shows them in its own
language (`SD_TR()` in es.js). Every face-up card is `role="img"` with its name for screen readers ("Ace of spades");
es.js builds the 52 Spanish names from the ranks and suits.

**Wardrobe (hidden: captains only for now).** `SD_PUBLIC = false` and `wardOn()` (captains.js's
`may(false, 'wardrobe', 'sd-wardrobe')`; `?wardrobe=1` for tests on localhost or in an automated browser) decide
whether the menu shows a Wardrobe button; for everyone else `showdown/wardrobe.js` is never fetched and the table is
exactly as before, unless someone at the table wears something, in which case it is fetched to draw them. It has 35
items in four slots, numbered as in `../cosmetics.js` (`sd-…`): 18 seat looks (a small portrait drawn in the seat's
circle on the player's own colour, in place of the initial: sports kits, two robots, two pirates with eye patches,
suits, a wizard), 7 card backs (the player's face-down cards as everyone sees them; faces never change), 5 felts
(the table cloth on the captain's own screen only, kept about as dark as the green so cards, chips and numbers read
the same) and 5 win flourishes (a burst of about 1.6 s at the sides of the seat plate when that seat wins a pot,
drawn behind the cards and plate; off under `prefers-reduced-motion`). Everything is HTML, CSS and small SVG
pictures made in the script. Saved in this browser as `sd:wardrobe` (JSON `[seat, back, felt, win]`); online, a
player's own node carries `cz: 'seat.back.win'` only while something is worn (the felt is never sent). Older pages
ignore `cz`, the dealer's table JSON is unchanged, and a page draws the usual look for numbers it doesn't know.
Looks only: no rule, timer, card face or chip changes. The `?test` hook `window.__sd` adds `WD` (with
`wear(slot, n)`), `wardOn`, `wdLoad` and `wearOf`. Its words and item names are in `showdown/es.js`.

Other players' hole cards only ever go into `tb` (each seat's `sh`, hand name `h` and best five `c`, plus a "shows"
line in the log) at the showdown: an all-in run-out deals the rest of the board with every hand still face down, and
at the showdown hands are turned over in order (whoever bet or raised last on the final betting round first, else
the first player after the button), and a hand that can't win or tie any pot it's in is mucked face down instead
(its action `l` becomes `Muck`, the log says it mucks, and its cards are never published). Hands that end with
everyone else folding are never shown.

**Shown cards sideways (December 2026):** two players on one side sit close there, so at the showdown `renderSeats()` adds
`.shown` with `.sl` or `.sr`, and `#app.dock` puts those cards beside the name, towards the middle, instead of under it. Under
330 px tall all cards are smaller, so yours don't cover the table's. "Your turn" goes when the result shows (`dataset.turn`).

**Coach on phones (December 2026):** `layout()` adds `.cstrip` to `#app` on narrow upright screens (600 px and under) and
when docked: the coach becomes a short strip, in its own space under the table upright (`coachH`) and in place of the
room's name in the top bar sideways, so it never lies on your cards. The `.cs` dots only show there, where the line breaks
are gone. Cards of the seats along the top (`.seat.down`) start just below the name plate, so their ranks can be read
when hands are shown.

**Narrow name plates (December 2026):** when a plate is under 140 px (`pw` in `layout()`), `#app` gets `.slim`: the BOT tag
sits on the player's picture instead of after the chips, and the name is 12 px, so every name in `BOT_NAMES` and the whole
chip count fit. A new opponent name should be no longer than "Calloway". Long names people type still end in dots.

**The notch:** `#bar` and the menu's `.inner` keep at least the phone's own side margins (`safe-area-inset-left/right`).
The table another player deals is rebuilt from plain numbers and short text (`cleanTable`) before anything draws or uses
it: a new field in the public table has to be added there too, or it is dropped.
