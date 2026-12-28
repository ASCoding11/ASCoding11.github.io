# Geometry Run

`e63334287a3deaa3/beatvault/` · [All notes](../../README.md)

Geometry Run (formerly Pulsebox; Back Room; first released as Beatvault, and the folder, the `beatvault:` storage
keys, `keybinds:beatvault`, the stats id `beatvault`, the `BV1-` level codes and the analytics name all keep that
name on purpose, so saved progress, levels made here, settings and Leaderboards rows carry over), a one-button
rhythm runner for one player (Canvas 2D and Web Audio, no Firebase except stats.js). Original game and art: a **neon
disco stage** (November 2026; it was a cut-paper stage before). Everything sits on black and the light is neon: a
thin bright line plus a wider, fainter copy drawn with `'lighter'`, or a soft sprite drawn once and reused (no
`shadowBlur` or canvas filters in the frame loop). The player is a **flat square of light** exactly the size of its
collision box, the same square in every form, with nothing drawn on it (no face or icon): a near-white panel with a
soft inner glow and an edge in the form's colour, squashing on take-off and landing, five fading afterimages behind
it, a little brighter on each kick, and the surface it lands on glows for a moment. Hazards are red-orange
**sparks** (spiky starbursts with a white-hot core and a soft red glow, two frames that swap on the beat; the only
red-orange in the game, drawn half-buried when they sit on a surface; never rows of plain triangles), the pickups
are three **gold discs** per level (a gold record turning; the only gold), and the finish is a tall frame of light
whose shutters lift when you arrive, with three disc slots on top. Blocks are dark with a bright light strip on the
edge you stand on, thinner lines round the rest and a dim equaliser meter inside that rises and falls with the music
(never past the block's edges); the floor is a dance floor of one-unit tiles that light in a pattern changing every
beat. Behind: a glowing horizon, equaliser bars standing on it, a dance-floor grid running to a vanishing point, a
lighting rig along the top whose lamps take turns on the beat, and each level's own two or three neon colours and
motif (`THEMES`: 1 cyan and blue with an equaliser city, 2 mint and sky with two laser fans, 3 violet and cyan with
a mirror ball and its glints, 4 teal and blue with a striped sunset over a sea of light, 5 lime and green with
speaker stacks whose cones pump on the kick, 6 orchid and ice with a wheel of lights that ticks round one bulb a
beat). Stage colours are never red-orange or gold. Pads are low speaker blocks (pink bounce, violet flip), rings are
eight-sided hoops, gates are curtains of light with a square sign, and practice checkpoints are short columns of
mint light. It was restyled to stay clearly its own game and not look like the well-known rhythm platformer with a
square icon: no face on the box, hazards are starbursts not triangle spikes, no portals, vehicles or green-diamond
practice markers. The title is drawn as an inline SVG of our own neon-tube letters (the O is a box); there are no
extra fonts. Headline text (level titles on the cards, a stage intro that shows the level's name for about two
seconds at the start of a run, the results card, difficulty tags, PRACTICE, the attempt count and the percent) is in
chunky 5 x 7 pixel letters drawn in the page (`PIX`: the same hex-row glyph data as Lokop's, plus two rows above for
Á É Í Ó Ú Ñ Ü and ¿ ¡), as small SVGs at whole-number scales, each word separately so long titles wrap on a phone,
glowing in the stage's colour and pulsing gently at the song's tempo (still under Reduced effects or reduced
motion). Body text stays in Nunito and Fredoka. It is one self-contained `index.html` plus `es.js`; the first script
is the **rules module `BV`** between `// ==CORE==` and `// ==/LEVELS==` (no DOM, so Node can run it: load that slice
into a `vm` context), the second is the page (sound, drawing, menus, practice, the editor).

**Rules**: a fixed 240 steps a second (`BV.HZ`); the page runs as many steps as the clock says, and every press is
time-stamped and applied at the exact step it falls in, so a run is identical at 30, 60 or 144 frames a second;
nothing in `step()` uses `Math.sin`/`Math.cos` (rotors use the polynomial `dsin`), so it's the same on every engine.
You move forward on your own at 4 units a beat (speed gates: 3, 4, 5 or 6), and all the forms' numbers are in units
and beats, scaled by the song's tempo (`consts`), so a level means the same at any BPM. Players see the forms as
Hop, Float, Flip, Zigzag and Pogo; the code and the rest of this paragraph use the older names (`hop`, `glide`,
`flip`, `dart`, `spring`; Lantern, Kite, Pinwheel, Swift, Frog), and burrs and vault keys in the code are the sparks
and gold discs. The **Lantern** hops 2.15 units high and lands exactly one beat later (hold to keep hopping; a press
up to 0.1 s before landing still jumps, and up to 0.07 s after running off an edge), the **Kite** rises while held
and sinks when let go, the **Pinwheel** flips between floor and ceiling on each press, the **Swift** climbs at 45°
while held and dives when let go, and the **Frog** jumps higher the longer you hold (1.3 to 3.6 units). Gates across
the whole height change the form, gravity, speed or size (small forms are about two thirds the size); bounce pads fire
on touch, rings take a press while you're inside them. Hitting the side of a block or touching a burr ends the run at
once (the hurt box is 72% of the drawing; a block corner clipped by under about 0.2 units is stepped onto, and a block
met from the side any deeper than half the square is a wall, never a lift to its top: a way in that a level leaves too
high to reach is a fault in the level; the floor behind a hole lets you step up 0.25, any deeper and it is a wall, or
a narrow hole could be rolled over), and the next attempt starts 0.32 s later with the music back at the top.

**Levels** (`BV.LEVELS`, built by `BV.Builder` from small text grids, one character a unit; the legend is above
`Builder`): 1 First Fold (119 BPM, 1:04, jumping), 2 Kite Weather (132 BPM, 1:09, Float and pads), 3 Turnstile (140
BPM, 1:15, Flip, gravity gates, rings), 4 Swallowtail (149 BPM, 1:23, Zigzag, speed and size gates), 5 Leapfrog (159
BPM, 1:12, Pogo and sparks that hop on the beat), 6 Clockwork Curtain (174 BPM, 1:22, rotors and every form).

**Gold discs**: all three in a level have to be takeable in one run that still finishes it. Changing how a form moves or
what counts as a wall can break that without touching a level: Kite Weather's second disc could no longer be taken
once the side of a block became a wall, so in December 2026 that disc and the wall after it went one block lower. The
rule "all three gold discs of every level can be taken in one run" checks every level. Discs are saved by their number
in the level, so one can move but never be added, removed or put in another order.

**Tempo** (November 2026): the owner asked for it a little faster, so every song's BPM went up about 6% (112, 124,
132, 140, 150 and 164 before) and nothing else changed: the level layouts are byte for byte the same, every form's
numbers scale with the tempo, so each jump still lands on the same beat and the bot clears every level; only the
clock runs faster, the speed in units a second goes up by the same 6%, and the notes keep their pitch (they're
synthesised from note numbers, not a recording sped up). The coyote and buffer windows stay 0.07 and 0.1 seconds, so
in beats they are slightly wider. Best percentages, clears and keys from before still mean the same thing; best
clear times set at the old tempo are about 6% slower than the same run now, so they're easy to beat. `b.sec('drop')`
throws if a level has drifted off its song's sections, so each part of a level starts where that part of the music
does, and the drops are the hardest parts.

**Songs** (`BV.SONGS`) are data: tempo, key, mode, a four-chord loop, a seed for the two-bar melody, and the
sections (intro, build, drop, break, finale, end); `BV.song(id)` turns that into note events (kick, snare, hats,
crash, toms, bass, pad, arpeggio, lead or bell, a riser before each drop) and the page plays them with a look-ahead
scheduler on the audio clock, pads, bass and arpeggios ducking under each kick in the drops. They are synthesised,
written for this game, and **nobody has listened to them yet**: they were only checked as rendered waveforms
(levels, no clipping, the sections audible as changes in loudness).

**To add a level**: add a song to `SONGS` (or reuse one), write a builder function like the six (one `b.g()` grid
per bar, `b.sec()` at each section), push it onto `BV.LEVELS`, then run the bot: in Node,
`BV.solve(BV.compile(level))` must return `ok: true` (it's a breadth-first search over hold and let go, every 6
steps); levels made in the editor are the same format (`BV.compile` takes either).

**Practice**: checkpoints save themselves every two bars while you're steady, Z (or Save point on a phone) adds one
and X removes the last; dying goes back to the last one with the music picked up from that point; a practice best
and a practice finish are kept apart from real ones.

**Editor** (Made here → New level): pieces on a grid with the song's beats, bars and sections drawn on it, any of
the six songs, play from the start or from the view, undo; a level can only be shared once its author has cleared it
from the start (Verify), and sharing is a text code (`BV.encode`/`BV.decode`: `BV1-` + base64 of the level + a
checksum) copied by hand: there's no server, nothing is uploaded, and names in pasted codes go through the name
filter. `decode` leaves out pieces with sizes no level uses (`MAX_AT`, `MAX_ARM`, `MAX_ARMS`: work grows with those
numbers); raise the limits there if the editor ever places bigger ones. Online sharing would need somewhere to store levels (for example a new Realtime Database path with its own
security rules for size, rate and who may delete), a moderation step for names, and a browse page; none of that
exists yet.

**Settings**: music and effects volume, an audio delay (−200 to +200 ms) with a tap-along delay finder, Reduced
effects (no screen shake, and every light holds still: no beat pulses, no moving lasers, spots or equaliser bars,
the floor tiles stop changing, sparks stop crackling, fewer afterimages and particles; nothing ever flashes the
whole screen, beat pulses are only small brightness changes on parts of the picture, and it starts on Reduced when
the system asks for reduced motion), and hit boxes in practice.

**Saved in the browser only**: `beatvault:save` (`{v: 1, lv: {<level id>: {b: best %, pb: practice best %, c:
clears, k: key bits, a: attempts, t: best clear seconds}}}`), `beatvault:set` (`{v: 1, mv, sv, lat, fx, hb}`),
`beatvault:edit` (`{v: 1, lv: [{id, name, track, start, o, vf, by, at}]}`, the levels made or pasted here; `vf` is a
hash of the level as it was verified, so any edit unverifies it) and keys under `keybinds:beatvault`. The best percent and the attempt are saved at a crash, at the finish and when a run
is left early from the pause card (`keepRun`: Back to levels, Restart or Practice; leaving at 0% counts no attempt). Hiding or closing the page saves the best
but counts no attempt, because the same run can carry on afterwards. Stats hooks
(built-in levels only, real clears only): `max('levels', levels cleared)`, `max('keys', vault keys held)` and
`add('clears', 1)`, shown on its Leaderboards entry. Controls: Space, Up or W (or a click, or a tap anywhere) to
act, P or Esc to pause, R to restart, Z and X for checkpoints, M for sound, all rebindable under Controls. Controllers go
through [controls.js](../site/controls.md) (`PAD`): A, B, X or a trigger acts, Y restarts, LB and RB place and remove a
checkpoint, A taps along in Find my delay. The browser gives a controller's press no time stamp, so it counts from
halfway through the last frame (`padT`). The level editor still needs a mouse or a finger. The test is
`_tests/controls/beatvault.mjs`.

**Touch** (`body.touch`): tap anywhere, a big pause button top right, and in practice two checkpoint buttons bottom
left; the stage is sized to show at least 13 units across (16 in landscape), so a phone held upright sees the same
distance ahead with more sky above and below.
On an upright phone the editor's zoom and scroll buttons (`#edSide`) and its messages sit above the pieces at the bottom,
because the buttons at the top take four or five rows; on a sideways phone the start screen has a small logo and no
tagline so the first Play buttons show.

**Spanish**: `beatvault/es.js` (lang.js); level and song names stay English, everything else is translated,
including the form names (Salto, Flotar, Girar, Zigzag, Pogo). A test hook (`window.__bv`: state, presses, a
fake-clock runner, frame freezing for screenshots) exists only when `navigator.webdriver` is set, and never reports
stats.

**Looks (December 2026):** 62 to win from its drops (20 icons, 10 ships, 10 trails, 10 crash effects, 12 colour
pairs), drawn by `beatvault/locker.js` on `../lockerkit.js` and `../look2d.js`; names and rarities in
`../shop/catalog/beatvault.js`. It hooks in through `GeoLooks.LOOK` in `index.html`. An icon fills the same square
as the box that hits, the glow round the player keeps its form's colour, and Reduced effects holds moving looks
still.
