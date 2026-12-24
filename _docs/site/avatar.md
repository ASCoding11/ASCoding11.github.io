# avatar.js

`e63334287a3deaa3/avatar.js` · [All notes](../../README.md)

avatars (Back Room). A small cartoon face for every player, drawn as inline SVG from their uid, so one person looks
the same in the Online panel, the Party panel, the Leaderboards and the admin page, and distinct from the people
around them; players can edit theirs (below) and everyone else sees the edit. Loaded on the Back Room page and the
phone page (one `<script defer>` in each page's `<head>`), by the home page's `reveal()` and by the admin page.
`window.BackRoomAvatar = {seed(uid), gen(uid), svg(uid, size, opts), el(uid, size), edit(uid, opener),
editButton(uid, size), save(uid, choice), mine(uid), learn(uid, code), parse(code), close(), rev, FEATURES, PALETTE,
google(uid), tile(uid), paint(el, uid), saveTile(uid, i), tileMine(uid), learnTile(uid, code), parseTile(code),
TILES}`: `gen` gives the features a uid gets from its hash (a background from a 12-colour palette, 6 skin tones, 8
hair styles and 9 hair colours, 6 eyes, 5 brows, 6 mouths, glasses, freckles, blush and 5 hats, each an index) plus
some that are not drawn from the hash, so nobody's avatar changed when they were added: `eyec` (7 eye colours; 0 is
the dark ink every avatar had, and a coloured eye keeps an ink rim and pupil so it reads on every skin tone),
`shirt` (14 shirt colours: the palette, white and charcoal; it starts as the colour the background has always
picked), `face` (3 face shapes: 0 is the oval every avatar had, 1 narrows a little to the chin and adds lashes, 2
has a squarer jaw; the top half is the same on all three so hair, hats and glasses fit each), `hatc` (the hat's
colour, from the same 14; it starts as the colour the background has always picked) and hair styles 8 to 10 (none,
buzz cut, ponytail), which the hash never picks, so `FEATURES.hair` is 11 while `GEN.hair` stays 8. Under a cap,
beanie or party hat a bun or spikes are drawn as short hair (tucked in) rather than poking through; the hash never
made that pairing, and the ponytail hangs behind one shoulder so it shows under every hat. `seed` is `gen` with the
player's edit on top, `svg` the drawing as a string and `el` the same inside a `<span class="bra-av">`, at any size
from 20 to 96 px. Keep the order of `GEN` in the file and never add a hash-drawn feature to it: that would change
every face. The features come from the same hash as the seat tag in `social.js` (`hash('seat:' + uid)`) through a
small seeded generator, so an unedited avatar is stored nowhere and the markup is built only from numbers (never
from a name or anything else someone typed).

**The editor:** a player signed in with Google (see Google only, below; with no sign-in at all there is no button)
gets **Edit avatar** in the Online panel's You popover (the chip with their avatar and a pencil in the panel's top
corner opens it; see social.js), and their own avatar on their Party card is a button with a small pencil
(`editButton`); both open `edit(uid)`, a panel with a live preview and one row for **every** feature the drawing
has, the same rows and options for every player (`ROWS`; nothing can be worn only by luck of the uid): Skin, Gender
(Neutral, Feminine, Masculine: the `face` shapes; a line under it says it only changes how the face is drawn, and
nothing else on the site reads it), Hair style (11), Hair colour, Eyes (6), Eye colour, Eyebrows (5), Mouth (6),
Cheeks (plain, freckles, blush, both), Glasses (none, round, square), Hat (none, cap, beanie, headband, party hat),
Hat colour (shown only with a hat on), Shirt and Background, plus Reset (every row back to the choices drawn from
their id), Cancel and Save. It opens on the avatar the player has now. Colour rows are swatches; the others are
small pictures of the player's own avatar with that one option (`svg`'s `opts.box` shows a close-up; most are drawn
without the hat so a beanie doesn't hide the choice), and each row names its current choice. Every row is a group of
radio buttons (arrow keys move within a row, Tab between rows), Esc or a tap outside closes without saving. The
preview never scrolls: the rows scroll under it inside the panel, and on a phone held sideways the preview sits
beside them. Because the editor lives in this file, the Back Room page, its copy on the home page and the phone page
all have it.

**Where an edit lives:** `save` writes localStorage `avatar:v1` = `{v: 1, uid: '<the account it is for>', bg, skin,
face, hair, hairc, eyes, eyec, brows, mouth, glasses, freckles, blush, hat, hatc, shirt}` (after a reset just
`{v: 1, uid}`), and `seed()` uses every valid field when `uid` matches. An edit saved by the first editor holds only
`skin, hairc, eyec, shirt, hat`; it draws the same as before and is filled out to all fifteen from the uid when this
file loads (`fillOut`). Other browsers can't read that, so the edit also travels as a short code in a field called
`av` in nodes the player already writes (no rule or config change; the shared rules accept extra fields in a
player's own node): `'a2:'` and then fifteen numbers joined by dots, in `CODE_KEYS` order (`bg, skin, face, hair,
hairc, eyes, eyec, brows, mouth, glasses, freckles, blush, hat, hatc, shirt`), for example
`a2:3.2.0.6.4.1.2.2.0.1.0.1.2.7.12` (36 characters at most); the first editor's code,
`'a1:<skin>.<hairc>.<eyec>.<shirt>.<hat>'` (`a1:3.5.2.7.1`), is still read exactly as before (those five on top of
the uid's own face); `'a0'` means "I went back to my own"; no `av` means "nothing to say" (an older page, or a
device with no saved edit) and never erases anything. `mine(uid)` is what this browser should publish. `social.js`
puts it in the Online node (everyone online sees a change within a second or two) and on the player's leaderboard
entry `rooms/lb-all/players/<uid>` (only an entry that already exists, like the name; it is still there when the
player is offline), `party.js` in the party node, and `stats.js` keeps it in the leaderboard entry on every publish
(this browser's saved edit when it is for that account, else what the entry already says; a guest account merged
into a Google one brings its `av` if the Google entry has none).

**Reading it:** `social.js`, `party.js`, `leaderboard.js`, `miles.js` (the one-node tier read) and the admin page
hand every `av` they read to `learn(uid, code)`, which accepts only those two exact shapes with every number in
range (`parse`; an `a2` number has no leading zero) and otherwise leaves the uid's own avatar in place, so nothing
from a node is ever drawn except checked indexes. `social.js` and `party.js` drop an `av` longer than 47 characters
before that, and `stats.js` (`okAv`) keeps only `a0`, `a1` and `a2` shapes in the entry. A page from before `a2`
(one still open in a tab) ignores an `a2` code and draws that player's id-drawn avatar, or the last `a1` it had
learned; its own editor still saves and publishes `a1`, which new pages read. Learned codes are kept in localStorage
`avatar:seen:v1` (300 people, 30 days), so a game in a frame (Rampline's board) and the next visit draw them at
once; `seed` uses the saved edit for this browser's own account, else the learned code, else the hash. A browser
with no saved edit for its account (a second device) draws and republishes what it learned from the entry; two
devices with different saved edits each publish their own, and the last to publish wins. A guest who edits and then
signs in with Google on that page keeps their choices on the new account unless that account already has an `av`
(`carryAvatar` in `social.js`). To add a feature later: never add it to `GEN`, give it a default that draws exactly
what was drawn before, add a row for it to `ROWS` (every feature must be a choice), and put it at the end of the
code under a new prefix (`a3:`) while still reading `a1:` and `a2:`; older pages ignore a prefix they don't know,
and the length checks in `social.js` and `party.js` and `okAv`/`localAv` in `stats.js` need the new shape too. The
existing drawings must not change (the beanie's band has always sat low over the brows; moving it would change every
beanie wearer's avatar). The scripts that show names (`social.js`, `party.js`, `leaderboard.js`, the admin page)
call `BackRoomAvatar.el` when it is there and fall back to a coloured initial when it isn't; the file fires
`backroom:avatar` on `document` when it loads and whenever any avatar changes (`detail.mine` when it is this
browser's own; `rev` goes up each time), so panels drawn before it arrived redraw and the scripts above publish (the
home page loads it alongside the others, in no fixed order).

**Name tiles:** a player's name sits on a card (a tile) in the Online panel, the Party panel and the Leaderboards,
and a player signed in with Google can pick its colour: `TILES` is Default and fifteen colours (Red, Orange, Amber,
Lime, Green, Teal, Sky, Blue, Indigo, Violet, Pink, Rose, Brown, Slate, Charcoal; four are light, marked `d`, and
take dark text). `paint(el, uid)` gives a card the classes `bra-nt` and `bra-nt-<index>` (and `bra-nt-d` on a light
colour), or takes them off; the rules at the bottom of the file set the card's background, edge and text colour and
point the page's own `--ink`, `--ink-2`, `--accent`, `--accent-ink`, `--line` and `--panel` at the tile's colours on
the card's children, so the name, seat, status, Leader and You tags, the rank and the plain Economy badge follow
without each script knowing about tiles; the avatar gets a ring and the solid badges (Business, First, Private Jet,
the all-time #1/#2/#3 tags) an edge so they don't melt into a tile of their own colour. The tiles are the same
colours in light and dark mode and on the phone page, the name is at 5.7:1 or better and the small text at 4.9:1 or
better on every one, and only colours change, so a card or row keeps its size. To add a colour, add it to the end of
`TILES` (the index is what travels) and check its contrast. `social.js` (cards, the drawer, the picker), `party.js`
(member cards) and `leaderboard.js` (rows; your own row keeps a ring in the page's accent) call `paint`.

**Where a tile colour lives:** `saveTile(uid, i)` writes localStorage `nametile:v1` =
`{v: 1, uid, t: <index, 0 = Default>}`, which `account-nudge.js` saves with the Google account, so it is there on
another device after signing in. It travels like `av`, in a sibling field `nt` in the same three nodes:
`'t1:<index>'` (1 to 15, no leading zero) or `'t0'` ("I went back to Default"); no `nt` means "nothing to say".
`tileMine(uid)` is what this browser should publish, `learnTile(uid, code)` what every reader hands an `nt` to
(`social.js`, `party.js`, `leaderboard.js`, `miles.js`): only that exact shape with an index in range is kept
(`parseTile`), anything else leaves the default card; learned codes are kept in localStorage `nametile:seen:v1` (300
people, 30 days). A sibling field rather than a new avatar code (`a3:`) keeps pages from before name tiles safe:
they never read `nt`, so they draw those players' avatars and default cards exactly as before, where an avatar code
they don't know would have cost the player their edited avatar there. An old `stats.js` still open in a game tab
drops `nt` from the leaderboard entry when it publishes; `social.js` puts it back the next time a hub page loads.

**Google only:** editing an avatar and choosing a name tile are for players signed in with Google, to give people a
reason to sign in. `google(uid)` is true when the site's sign-in (`SiteAccount.user()`, which only ever reports
Google accounts; the home page's when this is its phone frame) or a Firebase app on the page says `uid` is signed in
and not anonymous (the phone page opened on its own has no `SiteAccount` but shares the site's sign-in). `edit()`,
`save()` and `saveTile()` refuse a guest, `tileMine()` says nothing for one, `editButton()` draws a padlock for one,
and `edit()` then fires `backroom:avatar-locked` on `document`, which the Online panel answers by moving to its Sign
in with Google button (see `social.js`). An avatar a guest edited before this rule is still drawn and still
published (`mine()` and `stats.js`'s `localAv` are unchanged), so it still shows to others; they can't change it
until they sign in, and then it carries over (`carryAvatar`).

**This is enforced in the page only.** A node doesn't say what kind of account wrote it (Firebase's anonymous and
Google uids look alike, and the `ga` mark on a leaderboard entry is written by the entry's own browser), and the
shared rules accept any extra field in a player's own node, so readers take a valid `av` or `nt` from any node: a
guest who writes one with developer tools, or who edits an avatar on a page still open from before this rule, will
be shown. To enforce it for real the database rules (which this repo doesn't hold) would need, on each
`players/$uid` node, something like `"nt": { ".validate": "auth.token.firebase.sign_in_provider === 'google.com' &&
newData.isString() && newData.val().matches(/^t(0|1:[1-9][0-9]?)$/)" }` (and the same provider test on `av` once
guests' old edits no longer need to be re-published). A test hook (`window.__avatarT`, only when
`navigator.webdriver` is set) lets the automated checks answer `google()`.
