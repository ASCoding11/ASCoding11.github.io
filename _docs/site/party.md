# party.js

`e63334287a3deaa3/party.js` · [All notes](../../README.md)

Parties (Back Room). A Party panel above the games: create a party (5-character code) or join one, up to 8 people;
the person who has been in it longest is the leader, picks a multiplayer game and presses Play together, and every
member's browser opens that game in a new room (`#<prefix>-p<6 random characters>`) and joins it. That room code
(`p` + 6 characters from `rand`'s alphabet, no i, l, o, 0 or 1) is how a game knows a room is a party's: Showdown,
Boostball, Slither Snake, Slipstream, Sky Duel, Blockstorm, Tumble Trials, Battle Royale's modes, Deepword and
Puffer Party add no bots there (each game's `isPartyRoom`/`partyRoom`), so keep that pattern if you change
`playTogether` or `rand`. Back returns everyone to the party. Party invite links are `/#pt-<code>`: the home page
holds them until the Back Room code is entered, then joins the party instead of opening a game. Works on the phone
version too (`m/index.html` loads `party.js`, lends it its `openGame`, and sends `#pt-` invites to the party instead
of Rumble Karts), and both after the home-page reveal (the home page's `reveal()` loads `party.js` from the Back
Room folder and lends it `openGame` through `window.BackRoom`) and on the Back Room page opened directly (a
`<script>` tag; games then open in party.js's own layer). Storage: Firebase Realtime Database, same project and
rules as Rumble Karts, at `rooms/pt-<code>/players/<uid>`. The rules only let a browser write its own node and
require the same fields the games write (`n`, `c`, `x`, `z`, `h`, `ts`; `x`/`z`/`h` are always 0), so the party
keeps everything there: `j` (join time, which decides the leader), `pk` (game the leader picked), `go` (the leader's
latest launch: game, room, time) and `kick` (leader only: the people it removed, `[{ u: uid, t: time }]`, up to 8,
kept for 10 minutes), `pub` (1 while the leader's party is Public, which it is unless the leader switches it to
Private; the choice is kept in localStorage `party:pub`) and `pn` (party size, leader only, while public), `av` (the
member's edited avatar as a code, see `avatar.js`; absent if never edited) and `nt` (the colour of the member's name
tile as a code, `'t1:<index>'` or `'t0'`, see `avatar.js`; only a player signed in with Google writes one). Each
member's card takes that colour (`BackRoomAvatar.paint`; colours only, so a card keeps its size), and a guest's own
avatar there carries a padlock instead of the pencil.

**Public or Private:** a new party is Public unless its leader chose Private before in this browser (`party:pub` is
`'0'`); nothing is saved until the leader presses one. The leader's view has a "Who can join" control right under
the party code, Public | Private, with one line saying what each means; members see which it is but can't change it.

**Public** means anyone in the Back Room can see the party and join it: the leader's Online node (social.js) carries
the party code, so the leader's row in the Online panel and the conversation with any member show a Join party
button that needs no request, and Playing now lists the game the party is in. That join (`Party.join(code, true)`)
first reads the party and is refused with "That party is private now" unless the leader's node still says `pub: 1`,
so switching to Private locks the party at once even for someone looking at an old button.

**Private** means invite only: the invite link or code, Invite to party, or a Request to join the leader accepts.
The code doesn't change when a party goes Private, so someone who already has it can still type it in; removing them
(✕) keeps them out for 10 minutes, and a new party gets a new code. Only the leader's setting counts, so a new
leader's own choice takes over, with one exception: a party that was Private under its last leader stays Private
when the lead passes on, until the new leader chooses (kept for the tab in sessionStorage `party:keep`, not as that
browser's choice). Everyone in the party is told when someone joins, and after removing someone from a Public party
the leader is reminded that Private stops others joining. `Party.openParty` is `{ pp, pn }` while we lead a Public
party (in a game or not). On the Back Room page itself (no home-page layer), the Play links of the party games open
in party.js's own layer instead of replacing the page, so the Online and Playing now panels keep running and others
can join you; a click with Ctrl/Cmd/Shift still opens the link normally. `Party.launch` takes any room code a game's
own room box takes (letters, digits and hyphens, so Quick match rooms like `pub-2` and Rumble Karts' `lobby-2` too),
and `Party.priv` says whether you're in a party its leader set to Private. Nodes are removed on disconnect and
ignored after 2 minutes without a heartbeat. The leader sees a small ✕ on every other member; because it can't
delete their node, pressing it (after a confirm) lists them in its own `kick`. Every member watches the current
leader's list (a list in anyone else's node is ignored), and one that finds its own uid there with a time from the
last 10 minutes leaves by removing its own node and shows "You were removed from the party by <leader>"; the
leader's row shows "Removing…" until the node is gone. Joining checks the leader's list the same way, so a kicked
person can't come back for 10 minutes while that leader is still the leader (a new leader starts with an empty
list). Supported games (December 2026: every game on the Back Room page): the online ones join one room together
(Shell Crackers, Rumble Karts, Slipstream, Boostball (6 max), Slither Snake, Showdown, Backrooms 1v1–4v4,
Chromaflage, Spire, Turbo Trail, Escapade, Updraft, Props vs Hunters, Tumble Trials, Battle Royale, Blockstorm,
Tower Defense, Bed Battles, Dark Splash, Sky Duel, Lokop, Deepword, Puffer Party, Putt Putt, Smash Dudes, the
two-player duels, Scribble Live and Golf Tour; Golf Tour's join button is `#onGo`, given in `ids`). Quizstream and
Trivium get their room code from the host's screen, so they're `host: 1` rows: Play together opens the game for
everyone and one of them hosts and shares the code in Party chat. Every other game (the solo games and the daily
puzzles) is a `solo: 1` row: Play together just opens it for everyone, each playing their own, with no room, no name
filled in and no Online "join my game" advert (`Party.games`, which social.js and playingnow.js read for rooms,
leaves solo rows out). Solo rows' keys start with `s-` so they never look like a room prefix; their room size is the
party's (8). Random and the surprise mix in Vote on next game only pick online games.

**Finding a game:** a search box sits over Pick a game and over the games to vote on; every word typed has to be in
the game's name, its folder or "solo"/"online" (accents and case ignored), the picked game always stays in view, and
"No game matches" shows when nothing does. Nothing is saved. party.js joins the game for each member by filling in
the game's name and room boxes and pressing its own Play in room button (`#name` / `#room` / `#joinRoom`), so the
games themselves weren't changed: keep those ids if you rework a game's menu. Party launches always use the member's
party name, even over a name the game had saved or made up (Shell Crackers' Egg123, Rumble Karts' Driver123,
Backrooms' Wanderer123, Hail Mary's random team), so everyone shows up under the name the party knows them by.
Because the games save whatever is in their name box, party.js then puts the game's previously saved name back in
its localStorage key (right after joining, again 3 and 15 seconds later, and when the game closes), unless the
player has typed a different name since; a game that had no saved name keeps the party name. To add a game, add a
row to `GAMES` in party.js (prefix, folder, room size, `nk` for the localStorage key the game saves its name under,
and `ids` if its menu uses other ids). At the end of party.js, `window.Party` lets the Online panel (social.js)
share its sign-in, read the party code, size, leader (`leader`: uid and name), member uids and `max`, create or join
a party, and open a game room; it doesn't change how the Party panel works. `Party.roster` (members with their party
names) and `Party.out` (uids on the current leader's kick list, for the 10 minutes it lasts) are there for the party
chat. The Party panel has a Party chat button (once someone else is in the party) that opens the Online panel's
Party chat. Signing in waits up to 25 s here, in `feedback.js` and in the online games' `Net.init` (Rumble Karts and
Backrooms have no limit; the others' menus say "Still signing in…" after 8 s and put their message back once signed
in), because a slow phone on school Wi-Fi can take 10-20 s. Each member's card shows their avatar (`avatar.js`; your
own is a button that opens the avatar editor) and, on its own line, their status tier badge (`miles.js`) when those
scripts are loaded; without them, a coloured initial and no badge.
