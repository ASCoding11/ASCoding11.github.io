# Scribble Live

`e63334287a3deaa3/sketchy/` · [All notes](../../README.md)

Scribble Live (formerly Sketchy; Back Room, Party games; released in December 2026 after a preview.
`window.SK_PREVIEW` at the top of its `index.html` is now false; setting it back to true makes it a private preview
again, opening only for the `sketchy:preview` flag, localhost and, while `SK_PREVIEW_INVITES` is true, in-game
invite links. It has a Back Room card with `data-invite="sk"`, so `/#sk-<room>` invite links open it from the home
page (prefix `sk` in the home page's invite list; the game's Invite buttons copy that home-page link, like the other
Back Room games, so a shared link doesn't show the Back Room's folder), a phone row (`m/thumbs/sketchy.jpg`), the
typed address ascoding11.com/sketchy, `stats.js` for play time with `data-board="off"` (no Leaderboards entry yet:
adding one means a `leaderboard.js` entry and a `miles.js` badge), the analytics tracker as `sketchy`, and the Back
Room card's Spanish and the game page's own in `es.js`; the words to draw and guess stay in English in both languages, so one room can mix them). An original draw-and-guess party game for 2
to 12 players: each turn one player (the artist) picks one of a few words and draws it, and everyone else types
guesses into the chat; guessing sooner scores more, and the artist scores for every player who gets it.

**Menu:** a name (the `#name` box, so `/namefilter.js` cleans it) and a face (12 colours, 10 eyes, 10 mouths, kept
as one number in localStorage `sketchy:av`), then **Play!** (the busiest of four public rooms, `rooms/sk-pub-1` to
`-4`, which use the default settings and start by themselves 12 seconds after a second player arrives), **Create
private room** (a random code such as `doodle-123`) or a room code to join.

**Private rooms** have a lobby where the host (the player there longest, marked with a crown) picks the rounds (2 to
10), draw time (30 to 240 s), how many words the artist chooses from (1 to 5), hints (0 to 5 letters shown as time
runs out, never more than half the word), the **topics** (All topics, or any mix of the 16 in `words.js`) and the
room's own words (comma-separated, up to 1,200 characters, rude ones dropped), optionally using only those (needs at
least 3); the lobby shows how many words that makes, and Start needs two players.

**A turn:** the artist has 15 s to pick (else one is picked for them); guessers see the word as blanks with each
word's length, the drawing appears live, and the timer runs; a guess is compared without case, spaces, dashes or
apostrophes, and "is it a dog?" counts as "dog"; a guess one letter off (two for long words) says privately that
it's close; a correct guess is never shown to others, the player's row turns green and "X guessed the word!"
appears; after that their chat, and the artist's, is only shown to players who already know the word, and a message
containing the word isn't sent at all. The turn ends when everyone has guessed, time runs out or the artist leaves,
then "The word was…" with each player's points for 6 s (every page remembers the turn's word as it reads it, so it
is still shown when the artist has left, and the host sets the state's `msg` to 2 so the panel says they left;
`nextTurn` sets it back to 0); a player who reloads mid-turn after guessing still knows the word (their entry in the
state's `gd`); a round is everyone drawing once in join order, and after the last round a podium (ties share a
place) for 14 s, then back to the lobby; the picture is wiped for the podium and the lobby.

**Scoring:** a guesser gets 60 + 440 × the share of the time left (rounded to 5); the artist gets the guessers'
points divided by the number of players who could have guessed. **Drawing tools:** 26 colours, 5 brush sizes (on a
phone held sideways, one button that cycles them), fill, eraser (white paint), undo and clear; keys B, F, E, 1 to 5
and Ctrl+Z, and Enter jumps to the chat. Guessers can give the drawing a thumbs up or down, which is said in the
chat. Clicking a player offers **Mute** (only for you) and **Vote to kick** (out once at least half of the others,
and at least 2, vote; the host of a private room can kick straight away); a kicked player is sent to the menu and
can't rejoin that room from the same tab for 15 minutes.

**Chat filter:** every line is cleaned before it is sent and again when it arrives (`Censor` in the page), and an
artist's word that doesn't pass it is not used (`pickOf`; one is picked for them when the 15 s are up): rude
words are starred out using the name filter's list plus chat words (ROT13, like `namefilter.js`; WORST words found
anywhere in a word or spelled out a letter at a time, WORDS at the start of a word, EXACT only as a whole word, with
a SAFE list for ordinary words such as grape, peacock and spicy), and links, emails and phone numbers are replaced;
at most 4 lines every 4 s and not the same line twice within 5 s (a line turned away stays in the box to send
again); an email address is replaced before links are, so it reads `[email]`. Names are cleaned with
`NameFilter.clean` too.

**Storage** (Firebase Realtime Database, the shared project and rules, nothing changed in them): each player writes
only their own node `rooms/sk-<code>/players/<uid>`: `n, c, x, z, h, ts` as the rules require (`c` the face colour,
`x z h` always 0), plus `av` face, `lk` the looks worn (only when there are any), `j` join time, `m` their last 6
chat lines as JSON (`[seq, text, kind, turn]`, kind 1 = only for players who know the word), `gk` `<turn>.<ms>` when
they guessed it, `vk` who they vote to kick, `vt` `<turn>:<1|-1>` thumbs, and for the artist `wp` `<turn>|<word>`
(the word XOR-scrambled with the turn and room so it isn't plain text in the database; not security) and the drawing
as `gt` (its turn) and `g0`…`g7`, pieces of up to 3,800 characters. The host also writes `rs`, the room state as
JSON (phase, settings, deck seed, round, turn, artist, turn order, end time, scores, who guessed when, last turn's
points, kicked players), and `he`, its term; when the host leaves, the player there longest carries on from the last
state with a higher term. A page picks a host and runs the game only while it is in touch with the database
(`Net.inTouch`: something it sent was answered in the last 8 s). When the artist, or the only other player, locks their
phone or drops, the game waits 15 s for them (`gone`, `AWAY_MS`); **Leave** writes `bye: 1` just before the entry goes,
and that counts at once. An artist who reloads while drawing no longer has the word or the picture, so their turn
ends (`artistGone`); one who reloads while still choosing a word carries on. A page the browser puts aside and shows
again (Back, Forward) reloads, with its room filled in on the menu. The time in `gk` is the guesser's own; the host takes it as at most 4 s before the guess reached it. Guests rebuild every state with `cleanRS` and every node with `cleanNode` (known fields
only, ids checked, numbers clamped), so a new field must be added there. Nothing is kept after a room empties (each
node goes on disconnect); it keeps only the name, face, last room code and sound setting in this browser (`sketchy:`
keys).

**The drawing** is one text string of operations (`S` stroke: colour, size, first point, then steps of −31…31 one
character each; `F` fill: colour and point; each ended with `;`, the stroke being drawn left open), on an 800 × 600
picture whatever the screen, sent at most every 90 ms. It only grows while the artist draws, so watchers draw the
new part over a few frames, and `Paint` keeps the parsed operations up to the last `;` (`fix`, `cut`) and parses
only the new tail on each update, while the artist's page adds all of a pointer event's points before redrawing once
(December 2026: before that every update parsed the whole picture, so drawing slowed down as it filled); undo and
clear shorten it, which redraws from the start. Every segment is drawn as its own stroke and the fill is a scanline
fill with a colour tolerance, so every player's picture comes out pixel for pixel the same (checked in testing),
which fills depend on. At most 30,400 characters, after which the artist is asked to undo or clear.

**Words:** `words.js` (`window.SKETCHY_TOPICS`), 16 topics and 1,000 words; a topic's key is stored in room
settings, so never rename one. Each game shuffles the chosen words with a seed, and turn n offers the next cards of
that deck, worked out the same way by everyone.

**Phones:** held upright, the picture is full width with the tools under it and the players and chat side by side
below; held sideways, players, picture and chat sit in a row with the picture sized from the height; while you draw,
the colours sit under the picture and the tool buttons (size, brush, fill, eraser, undo, clear) in a column beside
it (`body.land.drw`, and `layout()` makes the picture's column room for both), so nothing reaches under the chat;
the lobby's settings go two across; in the lobby an upright phone gives the settings more room. There are no
separate touch buttons: drawing is with a finger on the picture and the tools are ordinary buttons, with
`touch-action:manipulation` on every button so quick taps (undo twice, a colour straight after a stroke) aren't
taken as a double-tap zoom on an iPhone.

**Looks** (`sketchy/locker.js`, the shared Locker, fetched only for someone who may see it): 57 avatars, brushes,
palettes, reactions and frames, drawn with `look2d.js` through the `LOOK` hooks in `index.html` (all null for
everyone else). Looks only, so nobody can draw or guess better for having one: an avatar wears the eyes, mouth and
colour its player picked; a brush is the tool seen in the artist's hand (its sparkle is drawn on a canvas of its own
over the picture and is gone within a second, and what is drawn and sent is the same plain line as everyone's); a
palette changes the tray and the shape of the paints, always the same 26 `PAL` colours in the same places; a
reaction pops out at the end of a player's row when they guess the word or like the drawing, away from the name and
never over the picture; a frame sits outside the picture (on a computer the picture gives up 9 pixels a side for it,
on that screen only). A palette is your own view; the rest travel as `lk` on the player's node (left out when none
is worn; read in `cleanNode`), and the picture wears the frame and brush of whoever is drawing. A test handle
`window.__sk` exists only in automated browsers. Not on the game relay and doesn't use `netsmooth.js`: nothing moves
except the drawing, which is replayed exactly. It doesn't load `gamechat.js`, because the game has its own chat and
the party feed would sit over the player list.

**The phone's keyboard:** `seenBox()` says how tall the part you can see is. Android makes the page shorter while you type
and an iPhone only covers it; either way `layout()` keeps the upright layout and sizes `#game` to what is left.

**Sideways with the keyboard open (December 2026):** while guessing, `layout()` lets the picture shrink to 100 px wide, so all
of it shows above the keyboard. Under 190 px (`#stage.tiny`) the thumbs are hidden until the keyboard closes.
