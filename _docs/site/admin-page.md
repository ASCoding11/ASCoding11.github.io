# Admin page

`e63334287a3deaa3/d06440218d1813a3/` · [All notes](../../README.md)

the admin page. The folder name is the digest of the admin number (see `door.js`); it isn't linked from anywhere,
isn't in the sitemap, and has the Back Room's `noindex,nofollow,noarchive` robots tag. Coming through the door, it
asks for the password; opened directly, it asks for the number and the password. The page unwraps the admin private
key in the browser with both (a wrong password shows "Wrong password"; a wrong number on a direct visit shows "Wrong
number") and keeps it only in memory; Lock or reloading forgets it. Above its tabs, each unreleased game's preview
button is a card with a screenshot and a one-line description, so the games can be told apart: the pictures are 480
× 300 copies in `d06440218d1813a3/thumbs/` (from each game's `preview.jpg`, or a shot of its menu for Grand
Burglary, WWII Frontline: Warzone and Longspur, which have none yet). When a game gets a better `preview.jpg`, or a
new preview game is added, make its thumb the same size and add its card there. It reads Firestore (chat, feedback)
and the Realtime Database (the Stats tab's leaderboard nodes) with the same anonymous Firebase account the games use
in that browser (no Google sign-in), so **the lock on the saved chat and feedback is the sealing, not the rules**:
anyone signed in can download the documents, and only the two codes open them. Once in, it says "Welcome, <name>"
(the saved Online name, else a party or game name, else it asks once and keeps the answer in localStorage
`bra:name`). The page is dark, with a slowly flickering field of light-blue binary digits on one canvas (about eight
small updates a second, paused while the tab is hidden, and still with reduced motion). Nine tabs:

- **Stats**, from the Leaderboards' data: one read of `rooms/lb-all/players` in the Realtime Database (the nodes
  `stats.js` publishes from inside every Back Room game; readable by anyone signed in, so **no rules to add**),
  checked with leaderboard.js's own `parse` (the page loads `leaderboard.js` with `data-lib`, which only exposes its
  checks, games table and formatters as `window.BackRoomBoards` and adds nothing to the page), so a node the boards
  would skip (stale, from the future, over the caps, malformed) is skipped here too and counted as such. On top of
  that it reads the fields the boards don't show: `ga` (the account signed in with Google; its display name comes from
  the sealed `ge`, see Players) and `d` (seconds per day per game for the last 30 days: real dates within the last 30 days only, games the
  boards know, whole seconds, no more in a day than 24 hours or than that game's total; a range's sum for a game is
  capped at the game's total). It shows totals (hours, players with time in the range, Google accounts among them,
  accounts on the boards and how many nodes were skipped), an **Engagement over time** chart (the last 30 days, one
  bar a day from each node's `d`, switchable between players a day, hours a day and minutes per player, with the
  last 7 days against the 7 before, the busiest day, a hover or tap readout per day with its top games, and a table
  view; it follows the Game and Google filters, the chosen date range only brightens its bars, removed accounts are
  left out and a merged account counts toward the account it was merged into; because it comes from in-game play
  time, page loads and bots never count; the chosen view is kept in localStorage `bra:eng`), hours by game as a bar
  list (tap one to filter), and a **People** table, one row per account: the Google name with a Google badge when
  `ga` is set, else the Online name (`n`), the seat tag worked out from the uid (never the node's `st`), their
  avatar (`avatar.js`) and status tier badge with the miles number (`miles.js`, from the same checked node), hours,
  miles, games, top game and last seen (the node's `ts`), sortable by each, searchable by name, seat or account; a
  row expands into that person's hours per game for the range (with the all-time total), their bests (as the boards
  would show them, Slipstream laps and course records included) and a 30-day activity strip (one bar a day, today
  outlined; the chosen game only when one is picked). Filters: today, 7 days or 30 days (from the per-day data) or
  all time (from the totals), game, and Google accounts only. Nothing here is a date-bounded query: it's one read,
  filtered in the browser, and Refresh reads it again. It doesn't read the analytics (`pv`) at all. Each
  person's details have a **Reset hours to 0** button (and **Undo hours reset** once reset) and a **Remove from the
  leaderboards** button for fake or junk accounts (and **Put back on the leaderboards**): it signs the change with
  the admin key unwrapped at the door and saves it with leaderboard.js's hours resets, so the boards everywhere
  count that account's hours from then on; days before the reset drop out of the day views. Above the People list, a
  **Removed accounts** card says how many accounts are removed from the leaderboards and how many have their hours
  reset, from every signed reset in force (so it counts accounts the page doesn't list, such as stale nodes), with a
  **Put everyone back (N)** button: after one confirm listing them, it puts every removed account back on the boards
  and undoes every hours reset (a reset keeps the seconds it subtracted, so undoing it gives every hour back), in
  one signed save. It never removes, resets or merges anything, and it leaves merges and Avis miles as they are
  (undo a merge from the merged account's details). Nothing on the site deletes a player's node:
  `rooms/lb-all/players` entries are never removed, so every account the boards don't show is either removed or
  reset here, merged, stale (not updated for 180 days, `STALE` in leaderboard.js; back as soon as it plays again) or
  malformed. A person with several devices or browsers that never signed in with Google has an account (row) for
  each; reset each one.

  **Same person?** lists pairs of accounts that look like one person, scored and best first (Likely / Possible),
  with the reasons under each. Only accounts that share a name key (the whole normalized name, the name without
  trailing numbers, its first three letters) or a custom avatar code (`av`) are compared, so it stays quick with
  thousands of accounts. Points come mostly from names (Online name `n`, the Google name and its first name,
  compared without accents, capitals, spaces or punctuation: the same name, the same but for numbers, a Google
  name's first name, one or two letters apart, one name starting the other; names of three letters or fewer count
  less, and default names like Player or Guest never count), then the same custom avatar, one account holding
  nothing the other doesn't, one stopping as the other started (within 3 days, from `d`), and playing mostly the
  same games; both playing on 3+ of the same days counts against, and two Google sign-ins with different Google
  names are never paired. The account kept is the Google one, else the one with more hours, else the one seen last;
  **⇄** swaps it.

  **Not the same** hides a pair in this browser only (localStorage `bra:notsame`, with a button to show them again).
  Each person's details also list up to four likely matches (**Might also be**, a looser cut) with Merge and **Tick
  both**. To merge by hand, tick accounts in the People table (a tick box on each row; a search finds every account,
  including ones with no time in the date range, and ticks stay while searching), pick which to keep in the bar that
  appears, and **Merge N into one**. Every merge signs `a` with the admin key (like a reset), so every board, the
  miles and the Online badges show the accounts as one row: each account's own play added up (hours from batches
  add; legacy time from before batches, which accounts in one browser may share, counts once; running counts like
  kills, wins and goals add when the two accounts never shared a device, else the larger; Elo, best scores, fastest
  times and other bests the better; K/D worked out again), so merged miles add back what each account earned (`fold`
  in leaderboard.js; miles.js reads the signed merges and the merged accounts' nodes for the Online and Party
  badges). A group merge is one signed write. The boards only fold an account into one that isn't itself merged, so
  a merge goes to the end of the kept account's chain, and accounts already merged into the one being merged move
  along with it (merging an account into one of its own merged accounts turns that merge around). Names aren't
  unique, so check first. Merged accounts stay in the People table marked Merged and left out of the totals, with
  **Undo merge** in their details (entries their owner merged at a Google sign-in say so and have no undo).
- **Players**, a read-only view of each account, with a line at the top saying so. One read of
  `rooms/lb-all/players` (like Stats; each node checked with leaderboard.js's `parse`, and nodes the boards skip are
  still listed, marked Skipped, with only their name and last seen). One row per person: accounts merged into one
  (on the Stats tab, or by their owner at a Google sign-in) are folded into the account kept with leaderboard.js's
  `collapse`, so its play time, this week, tier, miles, bests and 60-day chart include them (the same rules as the
  boards), it shows a "+N merged" badge, and its details list each merged account on its own with an Open button;
  the merged accounts are left out of the list and the summary counts people (and accounts) unless **Show merged
  accounts** is ticked or a search matches them, and their details say who they were merged into, with a button to
  open that person. A merge on the Stats tab reads this tab again. Each row: avatar, name (the Google name when `ga`
  is set, else the Online name), seat, uid, type (Google when the node carries stats.js's `ga` mark, else Anonymous;
  nodes from before the mark count as Anonymous), tier and miles (`miles.js`), last seen (`ts`), play time (all
  time, after any hours reset) and this week (leaderboard.js's `week`). Searchable by name, seat or uid and sortable
  by any column; on a phone the uid, type, tier and week columns fold under the name. Tapping a row shows: per-game
  time with this week's and the bests (as the boards show them); a day-by-day play-time chart for the last 60 days
  drawn on a canvas (one bar a day, today outlined, point or tap a day for its games; `d` from the node, checked
  like Stats, with the `_` other-games time included; stats.js only keeps 30 days, so the older half is shaded and
  always empty); **Online now** from four single-field reads of `rooms/ol-lobby/players/<uid>` (`ts`, `p`, `pl`,
  `g`: online if the heartbeat is under 75 s old, party size and leader, game), never the whole node, so its lounge
  and private messages are never downloaded; and the **account save mirror** size from one read of
  `rooms/sv-saves/players/<uid>` (bytes, number of saved keys, last saved; the contents aren't shown). No messages,
  nothing beyond those three nodes, except one thing: **Google account**. A Google player's email and display name
  travel in their leaderboard node as `ge`, sealed to the admin key by `stats.js` (like the chat log, so anyone can
  download the node but only the two admin codes open it); this tab and Stats open every `ge` when they load
  (`openIds`), with the key unwrapped at the door. A node that hasn't been written since the name was sealed still has it
  in the clear as `gn`, which is used until then. The tab shows the email under the player's name, in their details and in a person's merged-accounts list, and
  the search finds it. No Google sign-in needed. A sealed box that names a different uid (copied from someone else's
  node) is shown only in the details, with a warning. Accounts that haven't published since `ge` was added have none
  yet; their details offer **Look it up in the sign-in records**, an optional Google sign-in on a second Firebase
  app (`admin-google`, so the page's and the games' anonymous account never changes) that reads Firestore
  `members/{uid}` (email, Google name, first sign-in, last visit, signed-in page visits; the record
  `account/account.js` keeps). Who can read `members` is up to the existing Firestore rules (the site owner's Google
  account, the one the analytics dashboard uses), so **no rules change**; anyone else gets "permission denied". An
  account never signed in on a page with the top bar has no record, and says so. Nothing in the tab writes (no
  `set`/`update`/`remove`/`push`/`transaction`), so **no rules to add**. Refresh reads the list again; each
  account's extra reads happen once per load, when it's opened.
- **Chat**, the safety log in Firestore `chatlog` (written by `social.js`): cabin-chat messages and reports, newest
  first, opened with the admin key, filterable by kind, person (a report also matches the person it's about), words
  and dates (at most 2,000 per load, and it says when it hits that). Entries that won't open (written by something
  else, or sealed to a different key) are counted and shown as such. There's no delete: the rules don't allow it
  (old entries can be deleted in the Firebase console).
- **Feedback**, the `feedback` notes as a to-do list (the newest 500): open ones first, newest first; click a note
  or its checkbox to mark it done or open again (sets `done`); filter by game and kind (Kind also has "Bring back
  requests", the notes from the "Ask for a game back" form, which also wear a "Bring back" badge; see
  `feedback.js`); "Show done" shows the done ones after the open ones. "Hide this sender" hides every note from that
  uid in this browser only (localStorage `fbk-admin:hidden`, same as the old inbox). No delete.
- **Aisles**: Captains remove an Aisle with a bad name (see `aisles.js` above).
- **Pricing** (`d06440218d1813a3/pricing.js`): every price the shop and the tycoon games charge, to look through and
  change with no new version of the site. It works out the code's prices the way the server's catalogue is built (it
  runs `cosmetics.js`, `wallet.js`, every file listed in `shop/catalog/files.json` and `tycoon-shop.js` in a sandbox
  that can't touch the page or its storage) and reads the changes in force from `GET /api/prices?log=1`. Cards:
  **Scale** (`PRICE_SCALE`: every item and product price times this), **Currencies** (each real game's smallest
  pack, `BENCH`; change one when that game changes its prices), **Games** (one game or every game, a search, and a
  filter: every item, not the code's price, with a price of its own, price changes on save, on sale, not on sale
  yet): each price-book row's five amounts in that game's own currency with the dollars and emeralds they come to,
  and each item with a store-price menu whose first choice is "By its row", paged 100 at a time), **Products** (Golf
  Tour's XP packs), **Tycoon games** (each pass and product, in dollars), **Drops** (each drop's code, live and
  after-saving price; they follow the prices of what is in them), **Fixed prices** (chests, the duplicate refund and
  the emerald packs, which can't be changed here) and **History** (the last 30 saves, each with Load, and "Back to
  the code's prices"). A bar that stays at the top says how many items, drops, products and tycoon prices a save
  would change, with Save, Discard and Reload; boxes check what the server checks and say what's wrong, and leaving
  with unsaved changes asks first.

  **Save** signs the whole list of changes in force with the admin key unwrapped at the door (ECDSA P-256, like the
  hours resets) and sends it to `POST /api/prices` (`functions/api/prices.js`, `functions/_prices.js`), which checks
  the signature with the public half in `functions/_adminkey.js` (written by `server-data.js` from `adminkey.js`)
  and stores it in Firestore `prices/live` (the change in force) and `prices_log/{t}` (every save, never edited).
  Only the server reads and writes them, with the service account, so **no rules to add**. A save from a tab that
  loaded before someone else's save is refused ("Reload it to see them"), and a signed save is accepted only within
  10 minutes of being signed and only if newer than the one in force, so an old one from the history can't be sent
  again. The wallet charges the live prices (each Cloudflare instance reads them again at most every 15 seconds; if
  it can't read them, nothing is sold) and sends them with every state, so the shop, the locker and the tycoon games
  show the same prices (`setPrices` in `cosmetics.js`, `reprice` in `tycoon-shop.js`). A buy, gift, chest or tycoon
  purchase sends the price the page showed (`expect`), and the server never charges more than that: it answers "The
  price just changed" and the page redraws at the new price. Anything not changed keeps the code's price, and a
  change wins over the code until it's removed (Reset, or Back to the code's prices). Items and products stay store
  prices ($0.29 to $49.99, `LADDER`), so the 28-mango duplicate refund stays below every price. Nobody is charged
  until `PAYMENTS.enabled` is on. `node e63334287a3deaa3/shop/tests/pricing.test.mjs` tests the tab against the real
  server code (see the tests' headers).
- **Motion Lab** (`motion-lab/`, see [its notes](motion-lab.md)): the owners' animation playground, the page itself in
  a frame as wide as the window. It loads the first time the tab is opened, keeps the same saved settings as
  ascoding11.com/motion-lab, and has Full screen and Open on its own above it. Opening the tab sets the
  `tools:preview` flag, which lets this browser past the lock on the owners' tools ([tools-gate.js](tools-gate.md)).
- **Code map** (`d06440218d1813a3/codemap/`, see [its notes](code-map.md)): how the files the pages and games share fit
  together, in a frame, with a search and a tour. A script makes the map from this repo (`.claude/scripts/gen_code_map.mjs`)
  and the viewer is the site's own. The map is sealed, and this page opens it with the admin key and hands it to the frame.
- **College** (`d06440218d1813a3/college.js`): where Nico and Arjun fill in Firsthand (`firsthand/`, below) and read
  what people send from it. Five parts: each person's application (at a glance, activities with the Common App's
  limits, honors, essays, what it does well), the common questions, the requests, and a "Before it goes live"
  checklist. A note on an essay is made by selecting words in it; if those words change later, the tab says so.

  **The draft is private and must stay out of this public repo until they choose to publish it.** As you type it's
  kept, readable, in this browser (localStorage `firsthand:draft` and `firsthand:meta`; there's a button to remove
  it, for shared computers). "Save for both of us" stores it in the Realtime Database at
  `rooms/fh-draft/players/<uid>`, the same shape and rules as the signed nodes above, so **no rules to add**: `r`
  holds three parts (`nico`, `arjun`, `qa`), each with its time and sealed to the admin key, and `sig` signs
  `firsthand:` + `r`, so anyone signed in can download a node but only the two codes open it, and a node nobody
  signed is ignored. The newest copy of each part wins, so they can fill in their own parts at the same time; if
  both changed the same part, the tab asks which to keep. Requests are the `feedback` notes with `game: 'college'`;
  they show here, soonest deadline first, and not on the Feedback tab. "Download content.js" makes the file that
  replaces `firsthand/content.js`; nothing on the tab publishes by itself. "Load a backup" takes a file in the
  draft's shape that may hold only some of it (one person, or just the questions): it replaces the parts the file
  holds, says which before it does, and marks only those as changed. The other parts, and any field or answer the
  file leaves out, stay as they are. In tests,
  `__admin.stub({college: {uid: node}})` seeds the saved nodes and `__admin.college` reads them.

Everything is shown as plain text (never parsed as HTML). A test hook (`window.__admin`, which swaps Firestore for
documents held in the page; sealed ones still need both codes) exists only when `navigator.webdriver` is set. Its
`stub(data)` also holds the signed admin nodes in the page (`data.resets`, read and signature-checked like the real
ones), and a save while stubbed goes back into them and into `window.__admin.saves`, never to the live database.

**Who can see what:** the sealed parts of `chatlog` and `feedback` (message text, names, seats, reply details) need
both codes. The rest is readable by anyone using the site's anonymous sign-in once these rules are in: which
accounts wrote to the log and when, each feedback note's game, kind and done flag, and any old `who` documents (see
below). The Stats tab's data (`rooms/lb-all/players`) is already readable
by anyone signed in, as the Leaderboards need it to be: every player's hours per game and per day, bests and Online
name. (Google names are sealed; see `ge` above.) Anyone signed in can also tick feedback done or not done. If
someone should get the admin page, give them the door word, the number and the password; there's no per-person
access.

**To clean up in the Firebase console:** until December 25, 2026 `social.js` also kept a `who/<uid>` document per account
(Online name, seat and analytics visitor ID). Nothing read it, and nothing writes it any more. If the rules have a
`match /who/{docId}` block, an owner can delete that block and the `who` collection: until then anyone signed in can read
what is there.

**Firestore rules to add** inside `match /databases/{database}/documents { … }` (no emails to fill in). The
`feedback` block replaces the earlier `feedback` block: remove that one first. **Before pasting it, look at the
existing `feedback` documents in the Firebase console**: notes sent before sealing are plain text, including the
optional name and reply details, and this block lets anyone signed in read them, so delete (or copy and delete) any
you don't want readable.

```
// Back Room safety log (social.js), read on the admin page (e63334287a3deaa3/d06440218d1813a3/).
// box is sealed to the admin key in e63334287a3deaa3/adminkey.js: anyone signed in can read the documents,
// only the admin codes open the box. Entries can't be changed or deleted from the site.
match /chatlog/{id} {
  allow create: if request.auth != null
    && request.resource.data.keys().hasOnly(['kind', 'uid', 'ts', 'box'])
    && request.resource.data.keys().hasAll(['kind', 'uid', 'ts', 'box'])
    && request.resource.data.kind in ['cabin', 'report']
    && request.resource.data.uid == request.auth.uid
    && request.resource.data.ts == request.time
    && request.resource.data.box is string
    && request.resource.data.box.size() > 0 && request.resource.data.box.size() <= 12000
    && request.resource.data.box.matches('1[.][A-Za-z0-9+/=]+[.][A-Za-z0-9+/=]+[.][A-Za-z0-9+/=]+');
  allow read: if request.auth != null;
}

// Back Room feedback box (feedback.js). Replaces the earlier feedback block.
// New notes are sealed (box); the old plain shape is still accepted from browsers with an old copy of feedback.js.
match /feedback/{id} {
  allow create: if request.auth != null
    && request.resource.data.uid == request.auth.uid
    && request.resource.data.ts == request.time
    && request.resource.data.game is string && request.resource.data.game.matches('[a-z0-9-]{1,30}')
    && request.resource.data.kind in ['idea', 'bug', 'other']
    && (
      (request.resource.data.keys().hasOnly(['uid', 'ts', 'game', 'kind', 'box'])
        && request.resource.data.keys().hasAll(['uid', 'ts', 'game', 'kind', 'box'])
        && request.resource.data.box is string
        && request.resource.data.box.size() > 0 && request.resource.data.box.size() <= 12000
        && request.resource.data.box.matches('1[.][A-Za-z0-9+/=]+[.][A-Za-z0-9+/=]+[.][A-Za-z0-9+/=]+'))
      ||
      (request.resource.data.keys().hasOnly(['msg', 'game', 'kind', 'name', 'contact', 'page', 'uid', 'ts'])
        && request.resource.data.keys().hasAll(['msg', 'game', 'kind', 'name', 'contact', 'page', 'uid', 'ts'])
        && request.resource.data.msg is string
        && request.resource.data.msg.size() > 0 && request.resource.data.msg.size() <= 1000
        && request.resource.data.name is string && request.resource.data.name.size() <= 40
        && request.resource.data.contact is string && request.resource.data.contact.size() <= 80
        && request.resource.data.page is string && request.resource.data.page.size() <= 200)
    );
  allow read: if request.auth != null;
  // Marking a note done or open again changes nothing else. No deletes from the site.
  allow update: if request.auth != null
    && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['done'])
    && request.resource.data.done is bool;
}
```

Nothing needs adding to the analytics `pv` rules: the admin page doesn't read the page views.
