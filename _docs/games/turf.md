# Patch Attack

`e63334287a3deaa3/turf/` · [All notes](../../README.md)

Patch Attack (Back Room; open to everyone: `window.TURF_PREVIEW` at the top of its `index.html` is `false`, and setting
it to `true` closes the game again to anyone without the `turf:preview` flag, except on localhost), a land-grabbing arena sewn out of
felt, our own take on the loop-and-claim genre (one file plus `es.js`, one canvas, Web Audio, no libraries; the
name, creatures, arenas, art and sounds are ours). Steer off your patch and a ribbon follows; bring it home and
everything inside the loop is yours. Anyone who touches a ribbon that is out snips its owner.

**Modes:** Endless, a 3-minute match (2 s out when snipped) and 4 v 4 teams. **Arenas:** Hoop (round), Quilt (square
with round corners) and Button (a ring). Steering is one angle, `aim.a`, set by whichever was used last of mouse,
keys (keybinds.js, id `turf`), gamepad or a floating touch stick that starts under the finger.

**Creatures** are whole felt animals seen from above, wearing a coat in their land's colour and turned the way they
are going, so nose, coat and tail show their heading. `CRS` describes the sixteen (saved looks use their place in
the list, so only add at the end) `creature()` draws any of them from above, and `portrait()` draws them sitting up
and facing you wherever they stand still (picker, menu, end card); a new creature needs both checked. In the arena
`critter()` draws them from ready-made pictures of each pose, because drawing a dozen afresh every frame was too
much for a slow computer. They lean into turns, blink, hop with happy eyes on a claim, look wary when their ribbon
is in danger, and tumble away when snipped.

- **Rules** (`window.PACore`, the first script; no drawing, no clock, seeded, so it runs in node with `require`).
  Movement is free-angle at a fixed 60 steps a second; land is a grid of 8-unit cells, one byte each (0 bare, 1 to
  63 a land's number, 255 outside the arena). A claim draws the ribbon into the grid and flood-fills from outside:
  whatever the flood can't reach is claimed. Land stays in one piece: what a claim cuts off from its owner's largest
  piece goes to the cutter. In teams only crumbs under 60 cells do, because giving away big pieces made one team
  snowball to 90%. Another player's whole patch inside your loop is only swallowed if the loop really went round it,
  and an owner with no land left is knocked out ("covered"). A team's base can't be taken.

  **Order inside a step, which decides every close call:** everyone moves; ribbons grow; all touches are judged
  together before anyone is removed (a head-on takes both, and getting home in the same step as the touch counts as
  home); then claims; then covered players; then the knocked-out players' land goes bare; then respawns.
- **Safe start** (`S.calm`, December 2026): for the first 5 seconds after every start, for people and bots, a ribbon
  can't be cut by a rival or by its owner; a white ring round the creature runs out with it. In someone's first
  three rounds against bots it lasts 9. Simulated careless beginners mostly died by crossing their own ribbon, not
  from bots, which is why it covers that too.
  Bots know about their own ring (December 2026): they don't run home from a rival while it will outlast the way back
  (`calm` in `think`). Before, they did that about 45 times in a 3-minute round, now about 15, and their first patch
  is bigger. It makes them look smarter, not play stronger: mixed with the old ones they win their even share.
- **Pace** (`PACES`, `S.pace`, December 2026): speed (184 units a second, was 152), turning (same circle, and the
  end of a turn eases out), bot reactions and boldness, waits and how near a rival people start are one set, so
  change them together. 11 bots offline instead of 9. Pace 0 is the old set and stays: every page says the fastest
  pace it knows (`g` in its node) and the runner plays the room at the fastest one everybody knows (`g` in `s`), so
  one older cached page puts the whole room on the old pace rather than being the slow one in it. `S.mild` (1 on
  Easy and in someone's first three rounds, .55 on Normal and online, 0 on Hard) is how often a bot lets people's
  ribbons be and steers round them, so the quicker game isn't harder for someone new. In simulated 3-minute rounds:
  snips 7 → 12 a minute, a rival within view after 1 s instead of 3; a careless beginner is out 1.3 times a minute
  on Easy (1.4 before) and 2.0 on Normal (1.8 before). After a snip, Space or Enter puts you straight back in.
- **Late starts** (`S.lift`): someone who starts again gets a patch up to half as wide again, the more land the
  leader holds (full at a quarter of the arena), except in Teams.
- **Good moments** (`cheer`, `moments`): your biggest loop yet, taking the lead, 10, 25, 50 and 75% of the arena and
  passing your best are each said once a round (the lead at most every 25 seconds), one at a time and after the +%
  has cleared. The results card always shows the unlock you're closest to (`nextGoal`).
- Your own creature always has a small arrow in its land's colour over it, and bots never use the look of anyone
  playing.
- **Bots** (`think`, `plan`) are greedy, careful, hunter or steady. Each draws half-oval loops from its own border,
  looks round a few times a second, and fails to notice things more often the lower its skill; skill is the chosen
  level, a bit of its own, and up to .55 more as the best person's land nears 40% (`S.press`).
- **Drawing:** land is traced from the grid into smooth outlines per 25 × 25-cell tile and kept as pictures; only
  tiles whose cells changed are redrawn, within a few milliseconds a frame. The zoom moves in steps and settles
  where a tile is a whole number of screen pixels (`cam.px`, `cam.exact`), so tiles are copied to the screen without
  rescaling, which is most of a frame's cost on a computer without a graphics chip. Repainting is spread out
  (`drawTiles`): changed ground first, a few milliseconds a frame, then, in frames with nothing else to paint, one
  tile that is the wrong size since a zoom or quality step or lies just off screen. Every land colour has its own
  print (dots, waves, checks…), so colours aren't the only way to tell them apart.
- **Smooth movement** (December 2026): only the ground is lined up with whole pixels; creatures, ribbons and names
  are drawn exactly where they are (rounding the whole picture made your creature shake by up to a pixel every
  frame). The camera is a spring on the *offset* from the creature (`camTo`, `LEAD`), so on a straight line the
  creature stays on one spot of the screen at any frame rate. Online, your own creature is blended between steps as
  offline, moving things follow a clock that ticks with the screen (`Net.fc`; `Date.now()` only counts whole
  milliseconds), and others are drawn along a curve through their updates using the headings (`Net.curve`).
- **Online** (`Net`; rooms `rooms/pa-<code>`, prefix `pa`, public arenas `pa-pub-1…6` in Endless, 8 people, bots
  fill to 10, or to 4 against 4 in Teams; through the game relay; invite links `#pa-<code>`; an arena's own code, `pub-3`, from a friend's Join link or typed, joins that arena just like Quick match, `arenaOf`). **Who decides:** everyone steers their own
  creature in their own browser, and the person who has been in the room longest runs the match for everyone: the
  same core as offline, with the final say on loops, land and snips. It judges slightly in the past (`D`, 60 to 380
  ms, following how late people's updates arrive), and every point of a path carries the time it was made, so whose
  loop closed first goes by when it happened and not by whose Wi-Fi is faster. The runner's own path waits in the
  same queue, so it gets no head start. We chose this over each browser judging its own snips (as Slither Snake
  does) because two browsers would disagree about land, and over a server because the site has none. The cost: a
  snip reaches you up to about half a second late on bad Wi-Fi.
  - **Every page checks what it is told** (January 2027). Other players' moves are checked as they arrive (`fair`), and
    what the runner says happened is checked before it is drawn: loops, land, snips, spawns, positions, new rounds and
    the end of a match (`whole`, `judge`, `rows`, `astray`, `fromHost`). Something that doesn't add up is a `strike`; enough of them
    and the page stops following that runner and picks the next person (`elect`). `Net.log` counts the reasons.
    Honest matches on slow Wi-Fi must never reach that point, so after any change here play long two-window matches
    at 0, 150 and 300 ms, in all three modes, and look for an empty `Net.log` and one runner at the end.
  - Each browser writes only its own node: `n c x z h ts` (the shared rules), `j` joined at, `lk` look, `g` the
    fastest pace it knows, `sp` which of its spawns it is steering, `rq` asks to come back in, `p` its last 0.4 s of
    path. Only what changed is sent, and everything again every 3 s. The runner adds `s` (round and who is in it),
    `b` (everyone's position, 12 a second), `e/<n>` (numbered events, each marked with its round `r` so one left
    from the last round is never drawn on the new map; land as runs of cells in 5-bit characters), `m` (the whole
    map, every 5 s, with the number of the last event in it; a long one goes ahead in parts, `mp/<i>`) and `t`
    (every ribbon that is out, every 1.5 s).
  - **Never send more than 4 KB at once:** the relay closes the connection (code 1009) on a bigger message, and
    netrelay.js then reconnects and sends it again, for ever. The whole map passes 4 KB about 15 seconds into a
    round, so until December 2026 the person running the match was cut off three times a second from then on and
    everybody else froze and lurched. `send` splits an update into several under `MAXMSG`, in the order the reader
    needs them.
  - Your own claim shows at once and is confirmed or taken back by the runner (`guess`, `unguess`). Someone who
    joins late, comes back or misses an event loads `m` and carries on from its number; a spawn they missed is
    picked up from `b`. When the runner leaves (or goes quiet for 4.5 s) the next longest-there person carries on
    from their own copy of the map, mid-round. Someone cut off for longer than that comes back as the newest person
    and follows whoever runs it now (`send`), with `NetRelay.keepUp` telling their own lost signal from everyone else's. A hidden tab keeps running the match from a timer.
  - **Party chat is off until the player turns it on** (`partyChat`, saved as `turf:pchat`): a button on the title
    screen and one in Pause, shown only inside the Back Room. While it is off, `gamechat.js` isn't loaded at all.
- **Saved in this browser:** `turf:name`, `turf:look` (creature, ribbon, colour), `turf:stats` (rounds, snips, wins,
  best and biggest loop, total cells; the unlocks in `NEED` are worked out from these, so there is no separate list
  of what is owned), `turf:mode`, `turf:shape`, `turf:level`, `turf:muted`, `turf:shake`, `turf:tips`, `turf:room`.
  A number in `turf:stats` that can't be read counts as 0 as the game opens, and the rest stays.
  Leaderboards: `best` (most land at once in Endless, %), `kos` (snips), `wins`. Nothing is sold in it. While
  `TURF_PREVIEW` is true, Change look has an Unlock everything switch for testers (`turf:testall`; it never touches
  `turf:stats`, and it goes when the game opens).
- **Tests:** `node e63334287a3deaa3/turf/rules.test.js` checks every rule above and plays bot matches checking the
  map as it goes; run it after any change to `PACore`. Automated browsers (`navigator.webdriver`) get `window.__pa`
  and send no stats. Use plain localhost.
