# social.js

`e63334287a3deaa3/social.js` · [All notes](../../README.md)

Online (Back Room). An Online panel under the Party panel lists everyone who has the Back Room open, by name plus a
seat tag worked out from their uid (rows 1–40, seats A–F, like `Nico · 14C`), so two people with the same name can
be told apart (seats can still repeat now and then; there are 240). Each person shows as Idle, in a party (and its
size), or in a game.

**Open or closed:** the panel starts closed: one slim row (`.onl-peek`) with up to seven faces (you first) and the
first two names ("Dbomb, Esaf and 13 more"), which opens it when clicked. **Show everyone** / **Hide the list**
(`.onl-tog`, in the title row) opens and closes it, and the choice is kept in this browser (localStorage `ol:open` =
`'1'` while open). Closed, the line about the panel, the Find box, the list and the Privacy link are hidden and
unread private messages show as a count on Show everyone; open, the list shows everyone at full length (no scroll
box, on computers and phones). The phone-only cut to the first few people (`PHONE_FEW`) is no longer used.

**Redraws:** the panel's draw runs every time anyone online changes anything (each person's heartbeat, every 50 seconds,
included), so the list, your badge row, your name card and the open drawer are only rebuilt when what they'd show
actually changed (`swapIn` and `drawnSig` compare against what was built last time, ignoring avatar.js's clip-path
ids, not against the page, because aisles.js and lang.js add to the drawn copy); and while a mouse button or finger
is down in the panel or drawer nothing there is redrawn until it comes up (`pressing`), so a click is never lost to
a rebuild. The drawer's list is full height so the drawer itself scrolls and keeps its place; the people view opens
at the top. The name starts as the signed-in account's first name, else the saved party or game name, and can be
changed in the panel (saved as `ol:name`).

**One name everywhere:** `ol:name` is the player's name for the Online panel, the Party panel and the Leaderboards,
in one order (`ol:name`, then the Google account's first name, then `party:name`, then a game's saved name) in
`social.js`, `party.js` and `stats.js`. A rename in the Online box (or the Party panel's name box, which saves both
keys) is written to the Online node and, while in a party, to the party node within half a second, so other people
see it in about a second; `social.js` also sets just `n` on the player's leaderboard entry
(`rooms/lb-all/players/<uid>/n`, only if the entry exists, at most every 4 seconds; once after each page load too,
so an entry left with an old name catches up), and fires `backroom:name` (`{uid, n, mine}`) on `document`, as it
does when someone else's Online node changes name, so the Leaderboards rename that row at once without a new read.
Other tabs follow through the `storage` event. Measured with two windows: before, a rename reached the other
window's Online list in 0.8 s but never reached the Party panel (the party node kept `party:name`), and the
leaderboard entry only changed the next time a game published (up to 60 s with a game open, never without one; the
other window needed a Refresh after that); after, Online 0.9 s, Party 0.9 s, Leaderboards 1.2 s live and the entry
in about 2 s. Game name boxes (`ss:name`, `shellcr-name` …) stay each game's own and don't rename you; party
launches fill them with the one name. Hide me (`ol:hidden`) takes you off the list, and you can't chat while hidden.

**Joinable games:** next to Hide me, **Let people join my games** (localStorage `ol:join`, `'0'` = off; on by
default; saved with the account by account-nudge.js; also a "Let people join: On / Off" button in the Online drawer,
for use over a game) lets anyone in the Back Room join the online game you're in, party or not. While it's on, you
aren't hidden and you aren't in a party set to Private, your Online node carries `jg` (game key from party.js's
`GAMES`), `jr` (room code after the game's prefix) and `jt` (when you got there, server time); they're removed when
you leave the room or switch it off, and go stale with the node's heartbeat like everything else there.
Single-player games and games not in party.js's `GAMES` are never advertised.

**Finding the room:** the game runs in its own window (the home page's game layer, the phone page's frame, or
party.js's layer on the Back Room page, where party games now open instead of replacing the page) and keeps its
connection to itself (every game's `Net` sits inside the game's own function, so the page can't read it). So
social.js lists the rooms the open game could be in: the room in the game's address (`#<prefix>-<code>`, which every
party game sets when it joins a room by code), the room party.js launched it into, the code in its room box, and its
Quick match rooms (`pub-1` to `pub-6`; Rumble Karts' `lobby` to `lobby-6`). It reads
`rooms/<prefix><code>/players/<uid>/ts` for each (one small read each) and takes the first that heard from you in
the last 20 s; the found room is checked again every 4 s while the game is open, the others every 6 s until one
matches. Not covered: Backrooms' Quick match (it pairs two players into a 1v1 room with no code), single-player
modes, and a game opened in its own tab. Everyone in a joinable game gets a **Join** button on their row ("In Shell
Crackers · Join", or **Queue** when the room is full and the game plays in rounds), from playingnow.js's checks
(`window.BackRoomPlaying`); it opens the game in that room the same way Playing now does, and closes the drawer if
it was open over a game. When someone's node starts advertising the room you're in after you got there, a small
toast says "Ben joined your game" for 5 s (not for your own party, who arrive together; not for blocked or muted
people).

**Queue notices:** when someone starts Playing now's **Queue for next game** for a full room, their node carries
`qg`, `qr`, `qt` (below) and everyone whose open game is in that room gets a toast "Ben · 14C is queued for your
game" with their avatar, for 5 s, over the game (the same toast box and size as "joined your game"). Once per queue
start and only within a minute of it (a queue seen later, after a reload say, shows in the lists but not as a
toast); at most one toast per person per room every 3 minutes (kept in the tab, so starting and leaving a queue over
and over can't flood a room); queues that start within about a second of each other, or while the last queue toast
is still up, become one toast ("Ben · 14C and 2 others are queued for your game"). Not from blocked or muted people.
Your own party members do get it: a join is skipped because the party arrives together, but a party member waiting
outside a full room is news. The room you're in is found the same way as for jg/jr (now also while "Let people join
my games" is off, hidden or in a Private party, so everyone in the room can be told; only the advertising still
depends on the setting). Everyone sees "Queued for Slither Snake" on a queued person's row ("Queued for your game"
for the people in that room), and the Find box matches it. A player with Hide me on can still queue but has no node,
so nobody is told, and the queue message says so. Tap someone to open their card: Request to chat, invite them to
your party (one is created first if you're not in one; they get a Join / No thanks card and Join puts them in your
party through party.js), or send them a room code (pick a game and a code; while you're in a game it fills in the
room you're in). Private messages need a chat request first: the other person gets a toast and a card with Accept /
Decline (and Block), and only once they accept can either side message the other; a message from someone who hasn't
been accepted (an older client, say) is dropped, and that person's thread just says to request a chat or to accept
theirs. A request runs out after 10 minutes if nobody answers, and then the requester can ask again (one open
request per pair; at most one request per person every 10 minutes and ten in 10 minutes in all); a declined request
shows "Declined" and can be repeated after the same 10 minutes. If both people request each other at once, that
counts as a yes. Accepted pairs are kept in this browser (`ol:chats`, uid to time, at most 60) so you don't have to
ask again every visit; End chat in the thread forgets the pair here and tells the other side, which forgets it too.
Party invites and room codes aren't chat, so they don't need a request; the cabin chat is unchanged.

**Parties:** people in the same party can message each other straight away, without the chat request (their card
says so and has no Request to chat button); "the same party" comes from party.js's own member list (the
`rooms/pt-<code>` nodes, through `Party.members`), minus anyone on the current leader's kick list (`Party.out`),
never from what someone writes in their Online node, so nobody can claim to be in your party. Outside a party, and
once someone leaves or is removed, the request is needed again. Block, session block and mute work exactly as before
(a blocked party member can't message you and is hidden).

**Party chat:** a group chat for the party, opened from the Party chat button in the Online panel (shown while in a
party), in the Party panel, in the people drawer, or in a game (see `gamechat.js`). Each message is sealed
separately to every member who is in the party at that moment and online here (not to anyone you blocked), with the
same ECDH + AES-GCM as private messages, and kept in your own node as `pc/<member uid>` (the last 6 to each member,
`{ i, t, b }`; inside: `{ f, to, k: 'g', c: party code, x: text }`); copies for people who leave the party are
dropped, and the oldest copies are trimmed if the node would grow past 50,000 characters. The node also carries
`av`, the player's edited avatar as a code (see `avatar.js`; absent if never edited), and `nt`, the colour of their
name tile (`'t1:<index>'` or `'t0'`, see `avatar.js`; absent if never chosen), which colours their card in the list
and in the drawer. A browser only shows a party message that names its current party code and comes from someone on
its current member list, so only the party can read the chat, and people who join later don't see earlier messages;
everyone online can see that something was sent to whom and when, as with private messages. Blocked and muted
people's party messages are hidden (like the cabin chat), the word filter and the shared rate limit (one message
every 1.5 s, five in 10 s) apply, a party message from someone else shows a toast when no game is showing it, and
party chat is never logged. Report in someone's private conversation also includes the last 20 party-chat messages
(everyone's, marked `[party]`) when that person wrote in the party chat, and the confirm box says so. The party chat
is kept for the tab in sessionStorage `ol:pchat` (`{ c: code, m: [...] }`, 80 messages) and starts empty in a new
party. `window.BackRoomChat` (`state`, `recent`, `send`, `listen`, `seen`, `open`) lets the in-game chat inside a
game's iframe read and send it through this page; it only hands out messages already checked, filtered and masked
here. While a game is open, a Chat button next to Online in the game's top bar (shown while in a party with someone)
opens the game's own chat box, or the Party chat drawer for a game without one. Deepword is in `GAMES` too (status
"In Deepword", room codes), so its top bar gets these buttons.

**Join party / Request to join:** when someone's party is Public (its leader's node carries `pp`, see party.js), the
leader's row in the list has a Join party button ("Party full" at 8; a game's Join button takes its place while the
party's game is joinable), the card of anyone in that party has Join party in place of Request to join, and their
status reads "Public party of 3"; it joins through `Party.join(code, true)`, which refuses if the party has gone
Private, is full, or its leader removed you in the last 10 minutes, and asks first if you'd be leaving a party of
your own. Otherwise the card of someone in a party has Request to join, next to Invite to party. It sends a sealed
`j` to that party's leader: to them if they lead it, otherwise to their leader when that person is online (the card
says so and shows how it's going, with a button to open the leader's chat); if a `j` reaches someone who isn't the
leader (their leader is offline, say), their browser answers `x` with `lead` and who the leader is, and the
requester sees "Only the leader can accept — ask <leader>" with an Ask button when that leader is online. A leader
with room gets a toast and a card with Let them in / Decline; Let them in sends `y` with the party code, and the
requester gets a Join party button (toast and card) that joins through party.js, so a person who was kicked is still
kept out by the party's own 10-minute rule; Decline sends `x`. A full party (8), someone who isn't the leader, or
someone no longer in a party answers `x` straight away with the reason. One open request per party (per leader) at a
time, 10 minutes to answer, a repeat only 10 minutes after a no, and the same ten-requests-in-10-minutes limit as
chat requests; a `y` or `x` only counts when it answers a request this tab sent. Join-request state lives in the
thread in sessionStorage (`jq`, `jx`, `jw`, `jc`, `jl`, `jln`, `jin`, `jnd`), like chat requests. Room invites only
ever become the site's own invite links (`/#<prefix>-<room>`, Rumble Karts `/#<room>`) built from a known game and a
checked code, never a link someone typed, and opening one goes straight into that game's room. The cabin chat is one
public chat for everyone online; it shows the last 30 minutes from people who are still here. Each cabin message is
also saved, sealed, to Firestore `chatlog` for the admin page (see below). A Privacy link to `/privacy.html` sits at
the bottom of the panel. Mute (`ol:mute`) hides someone's cabin-chat messages and silences their notifications;
Block (`ol:block`) also hides them from the list and hides their messages, requests and invites; both are saved only
in this browser. Block for this session does the same as Block but is kept in sessionStorage (`ol:sblock`), so it's
forgotten when the tab closes; the Blocked section of the people view lists both, with "(this session)" on the
latter, and Unblock clears either. While a game is open in the page's game layer (home page, phone page, or a party
launch), an Online button in the game's top bar opens the same list, chats and invites, and the status shows "In <game>";
a game opened by its card on the Back Room page opened directly leaves the page, so that person goes offline until
they come back. Loaded like party.js: a `<script>` tag on the Back Room page, by the home page's `reveal()` and by
`m/index.html`. It signs in through party.js (`window.Party`, a small hook at the end of party.js that also lets it
read the party code and size, create or join a party and open a game room). Storage: Firebase Realtime Database,
same project and rules as Rumble Karts, one shared room, `rooms/ol-lobby/players/<uid>` (prefix `ol`, not an invite
prefix). The rules only let a browser write its own node and need `n`, `c`, `x`, `z`, `h`, `ts` (`x`/`z`/`h` always
0), so everything is in that node: `v` (format 1), `pk` (the browser's ECDH P-256 public key), `p` (party size),
`pl` (the party leader's uid while in a party, so a join request can go to the leader; older clients leave it out
and ignore it), `g` (game key), `pp`, `pn` (a public party's code and size, leader only, written whenever the party
is Public so people can join it; older pages only wrote them during a game and ignore them without the next three),
`pg`, `pr`, `pt` (its game, room and launch time while the game it launched is open, for Playing now), `qg`, `qr`,
`qt` (the full room the player is queued for in Playing now: game key, room code as in `jr`, and when the queue
started, server time; set and cleared by playingnow.js through `window.BackRoomOnline.queue`, taken off when the
queue ends however it ends (joined, left, 30 minutes, the game ended, a game opened, the tab hidden), with the whole
node when the tab closes, and by the heartbeat as a backstop after 30 minutes; other browsers ignore them after 31
minutes, on a node without a heartbeat for 75 s, or for a game Playing now offers no queue for
(`BackRoomPlaying.canQueue`), and check the key against `GAMES` and the room against the same pattern as `jr`), `l`
(cabin chat: the last 20 messages, 200 characters each, dropped after 30 minutes), `d/<recipient uid>` (the last 6
private items to each of the last 6 people: messages, kind `m`, the chat-request handshake, kinds `q` request, `a`
accept, `n` decline and `e` end chat, and the join-request handshake, kinds `j` request, `y` yes with the party code
`c`, and `x` no with why in `w`: `no`, `full`, `lead` (only the leader can accept; `l` and `ln` are the leader's uid
and name) or `gone`, all in the same sealed `{ i, t, b }` shape) and `i/<recipient uid>` (the latest party or room
invite to each of the last 6 people, dropped after 10 minutes). Private messages, requests and invites are sealed
like Showdown's hole cards: AES-GCM with a key from ECDH between the sender's private key and the recipient's `pk`,
so only those two browsers can read them. A browser only acts on an `a`, `n` or `e` that answers something it did
itself (a request it sent within the last 10 minutes, a chat it has accepted), so a stray "yes" from someone you
never asked opens nothing; unknown kinds are ignored. Request state (asked, declined, asked by them) lives with the
conversation in sessionStorage, so a request you sent is forgotten when the tab closes (ask again), while accepted
pairs are in localStorage `ol:chats`. Everyone else can see that a message or invite exists, who it's to and when,
but not what it says. The cabin chat, names and statuses are public to everyone online.

**Safety log:** when a cabin message is sent, `social.js` also writes `chatlog/<random id>` =
`{kind: 'cabin', uid, ts (server time), box}`, with the name, seat, text and send time sealed inside `box` to the
admin key (`adminkey.js`), so only the admin page with both admin codes can read it. Private messages and chat
requests are never logged. Instead, a **Report** button in each private conversation saves that conversation as the
reporter's browser shows it (the last 20 messages, invites and request steps, decrypted on the reporter's side, at
most 4,000 characters), after a confirm box that says exactly what is sent:
`{kind: 'report', uid (the reporter), ts, box}` with the reporter's name and seat, the other person's uid, name and
seat, and the transcript inside `box`; one report a minute per person. Each browser also keeps a plain `who/<uid>`
document (`uid`, `vid` = the analytics visitor ID from localStorage `an_vid` if there is one, `name`, `seat`, `ts`),
written when it goes online and when the name changes (not while hidden), so the admin stats can put a name to a
visitor. All three go through the Firestore REST API with the account's ID token, like `feedback.js`; until the
rules from the admin page entry are added, Firestore refuses them, and that is silent and never holds up the chat
(the report says reports aren't switched on yet). The key pair is kept (non-exportable) in the browser's IndexedDB
(`backroom-online`), so it survives reloads; conversations are kept for the tab in sessionStorage (`ol:threads`) and
are gone when the tab closes. Closing the tab removes your node (onDisconnect), so your cabin-chat messages (apart
from the sealed copy in `chatlog`) and anything you sent that the other person hasn't opened go with it; nodes
without a heartbeat for 75 seconds are ignored. Everything other people write is checked before it's shown: text is
never parsed as HTML, numbers are clamped (times can't be more than a few seconds ahead), oversized or malformed
nodes are skipped, a short word filter blanks a few rude words (the list is in ROT13 in the file), and sending is
limited to one message every 1.5 seconds and five in ten seconds. These are client-side protections only; the shared
rules don't limit node size, so someone with developer tools could still write junk into their own node (which other
browsers then skip). Every browser downloads every node, so it's meant for tens of people at once, not thousands.
Two tabs signed in as the same person share one node and can overwrite each other's chat. Names come with an avatar
(`avatar.js`, drawn from the uid unless the player edited it; the "You" row has the **Edit avatar** button) and a
status tier badge (`miles.js`): in the list and cards (the badge on its own line under the name, so rows are a
little taller), the cabin chat, the thread headers, the Blocked list and toasts; your own "You" row and your card in
the drawer also say your miles and how far to the next tier ("2,500 miles · 7,500 to First Class").

**You, in the panel's corner:** the "You" row and the Name tile row are no longer rows of the panel. The panel's top
row ends with a small chip (your avatar with a pencil badge, your name and seat, or "Hidden"; `.onl-you` /
`.onl-yb`, kept last in the row after aisles.js's Aisle button) that opens a popover (`#onl-pop`, a
`role="dialog"`): your name box, seat and miles, Edit avatar, the Name tile choices below, and Hide me and Let
people join my games. It is closed by default and closes on Esc (focus goes back to the chip), a click or tap
outside, Tab out of it or its ×; Edit avatar closes it and opens avatar.js's editor with the chip as the opener, and
a guest who taps a locked avatar gets it opened on the sign-in line. On a phone it spans the panel just under the
chip. Nothing about what is saved changed.

**The Name tile row** sits in that popover: for a player signed in with Google it shows their own card exactly as
everyone else sees it and sixteen swatches (Default and the fifteen colours in `avatar.js`'s `TILES`; radio buttons,
so the arrow keys step through them); picking one saves it at once (`BackRoomAvatar.saveTile`), the card beside it
changes straight away, and it is published as `nt` in the Online node, the party node and the player's leaderboard
entry (only an entry that already exists, like `av`; one write about a third of a second after the last change).

**Google only:** a guest (the anonymous account the games sign every browser in with; `BackRoomAvatar.google(uid)`
is the test) sees the row locked: the colours as small dots, the line "Sign in with Google to choose your colour and
edit your avatar." and a **Sign in with Google** button, which calls the site's own `SiteAccount.signIn()`
(`account/account.js`, untouched; the home page's when this is its phone frame) straight from the tap; **Edit
avatar** and the guest's own avatar button carry a padlock, and tapping either opens nothing and moves to that
button (`avatar.js` fires `backroom:avatar-locked`). When the sign-in started from that button brings in the Google
account, the avatar editor opens by itself, on the look the guest had (`carryAvatar`). On the phone page opened on
its own there is no sign-in, so the line says "on the main site" and the button is a link to it. With nobody signed
in at all (no uid) the row, Edit avatar and the button are not shown. The tier of each person online comes from
their leaderboard node, read once per uid through `miles.js` and kept for 10 minutes; without the two scripts, a
coloured initial and no badge.

**Find:** a search box above the people list (shown whenever anyone else is online) filters the whole list, not just
the part in view, by name, seat or status line ("Slither Snake", "party", "seat 23b"); every word must match, Esc
clears it. The people view inside the chat window ignores it. The You popover also holds miles.js's badge picker
(**Badges by your name**, `mountPicker`), and `syncPick` writes the player's pick to their leaderboard entry as `bp`
(see miles.js).
