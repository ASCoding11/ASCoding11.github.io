# Wet Paint

`e63334287a3deaa3/wet-paint/` · [All notes](../../README.md)

Wet Paint (a museum heist): thieves hide in a crowd of visitors and guards try to tell who is who. It is a
public Back Room game: a card and a phone row, the address ascoding11.com/wet-paint, a page in `play/` and two lines in
`sitemap.xml`. Its three **workshop pages** (`cast.html`, `basebody.html` and `museummodels.html`) are not for players:
`window.WP_PREVIEW = true` at the top of each sends anyone without the `wetpaint:preview` flag back to the Back Room
before anything loads, and they stay `noindex` and out of the sitemap. Localhost always opens them, and so does
`localStorage.setItem('wetpaint:preview', '1')` in the browser's console on the site. On `index.html` `WP_PREVIEW` is
`false`; the flag (or localhost) only puts the class `backstage` on the page, which shows the "Change character" and
"Change uniform" links to `cast.html` (`wp.css` hides them from everybody else, so players are Milo and the guards wear
the first uniform).

**Built so far: the museum, its cast of three visitors and two guards, a crowd made of them, a game for one player
on either side (a thief against computer guards, or a guard against two computer thieves; see `js/heist.js` below),
and the same game with friends, two to eight in a room with a code (see `js/online.js` below).** An invite link,
`index.html#wp-k7mq2xd`, opens the card for friends with the code filled in; a party from the friends panel comes in the
same way with its own code, `#wp-p` and six letters or digits (`code()` in `js/online.js`). Play time is counted by
`../stats.js` with `data-board="off"`, because there is no leaderboard. The cover (`preview.jpg`, 1920 × 1200, its two
`.webp` sizes and `../m/thumbs/wet-paint.jpg`) is a real round: the thief sliding a fake in, in the Portrait Gallery.
`index.html` is the museum and the game. `cast.html` is the line-up of the three visitors and the
guards' six outfits (see below); "Walk the museum" on a visitor's card stores them in `wetpaint:who` and the museum
plays as them (Milo until someone is picked, or if a retired visitor was saved), and "Dress the guards in this" on
an outfit's card stores it in `wetpaint:guard` and every guard in the museum wears it. `basebody.html` (it was
`index.html` until the museum took that address) is the base-body page: one unpainted, clay-grey body shown from up
to four sides at once (front, three-quarter, side, back; as many as fit the screen, one on a narrow phone with
buttons to pick the side), ten sliders for its shape (height, hip, shoulder and head width, neck, squareness, depth,
legs, arms, limb width), buttons that play seven animations on it, **Reset shape** and **Copy numbers** (the shape
as JSON on the clipboard, to paste back to whoever is building the characters), and English and Spanish through
`../lang.js`. The shape being tried is kept in this browser only, in localStorage `wetpaint:baseshape` (the museum
reads it, so the body you tune is the body you walk as, and never writes it), with the `WP.BASE.VERSION` it was
saved against (out-of-range or damaged values fall back to the defaults, and a shape saved against an older version
is dropped, so raise `VERSION` whenever the default numbers change).

**The body is our own, from plain parts** (one soft shell and four tubes); the idea of hiding in a museum crowd is a
genre, but the names, faces, outfits, rooms and interface must stay our own, not another game's. The paintings are
real ones in the public domain (`CREDITS.md`).

- **Look (the six-line brief is at the top of `index.html`):** soft, sly, playful, like vinyl toys: smooth soft
  shading with a little shine and **no ink lines or cel shading** (owner decision, December 2026: the first look was
  "too cartoony, like drawn with a pencil"); warm plaster and paper; yellow (`--sun`) marks the one thing to do next
  (the Play button, the floor arrows, the marker over a painting), brass is small trim, oxblood is kept for the
  guards; round chunky shapes; Baloo 2 for titles and Nunito for the rest. `museummodels.html` keeps the old look
  (`WP.Figure.toon = true`), as that is what those models were made in. All four pages share `wp.css` (the page's
  colours are its CSS variables); the three character pages share `js/stage.js` (`WP.stage(canvas)`: the
  height-chart wall, floor, light and shadows, returning `{ renderer, scene, camera, bench }`).
- **The museum (`index.html` with `js/map.js`, `js/world.js`, `js/props.js`, `js/art.js`, `js/kit.js`,
  `js/crowd.js`, `js/museum.js`)** is the Brindle Museum, a made-up place: twelve public rooms on a grid (Entrance
  Hall, Cloakroom, Café, Gift Shop, Reading Room, Grand Gallery, Portrait Gallery, Landscape Room, Sculpture Court,
  Antiquities, Modern Wing, Jewel Room), six staff rooms along the north side (Loading Dock, Stores, Security
  Office, Conservation Studio, Staff Room and the corridor that joins them, with three staff doors into the
  galleries), the Forecourt and the Loading Yard, about 45 m by 33 m.

  **The camera is behind the player at about head height** (third person; the first version looked down from above,
  which was wrong for this game). On a computer: click to capture the mouse and look with it (dragging works where a
  browser won't capture it; Esc or M frees it), WASD or the arrow keys walk relative to the camera, Shift runs, Q
  and E turn, the wheel moves the camera in and out, M opens the map, which is also the pause (Esc only frees the
  mouse; the guards keep walking). On a touch screen: the left half of the screen is a thumb-stick that appears
  where the finger lands (pushed right out, it runs) and the right half looks round. Left alone, the camera drifts
  round behind the way you walk. The screen shows the room's name and number, a small plan in the corner that opens
  the full map (numbered, with a list of rooms, and the language switch), and the label
  of a picture when you stand in front of one. The page stores nothing of its own (only `../autores.js`'s usual
  resolution key).
  - `js/map.js` (`WP.MAP`) **is the plan and the only place rooms are defined:** `ROOMS` (id, name, rectangle in
    metres, floor, wall colour, map number), `DOORS` (which two rooms, and the span along their shared wall),
    `SCREENS` (free-standing walls) and `PAL` (every building colour). From those it fills a grid of 25 cm cells
    that everything else reads: `at(x, z)` (which room), `move(p, dx, dz, r)` (slide a circle, stopping at walls and
    furniture), `block`/`blockDisc` (furniture marks its own footprint as it is placed) and `check(r)`, which
    flood-fills from the hall and lists rooms that can't be reached, dead ends, narrow or blocked doors.

    **Run `WP.MAP.check().problems` in the console after moving a wall, door or piece of furniture: it should be an
    empty list.** It needs lanes of about 1.25 m, more than the body strictly needs, so a crowd will fit later.
  - `js/world.js` (`WP.world(scene)`) **builds the building from the grid:** floors, full-height walls with both
    sides, arched doorways, ceilings (each room its own height), skirting, cornices, wallpaper and panelling
    (`STYLE`, one line per room), windows, the outside walls, a painted-shade overlay and the light: soft warm
    patches on walls and floors, laid over like a screen so they can near white but never burn out, and turned down
    per room in `FLOORGLOW`/`WALLGLOW` where the floor or walls are pale. Wall and floor colours are in `MAP.PAL`;
    plain walls, ceilings and frames take theirs through one white corner of the room's sheet (`whiteAt()` in
    `js/art.js`), so anything that tints that corner tints the whole building (`tests/round.js` checks it). Each
    room is a group of about six meshes, and **`see(camera)` draws only the rooms in view**: it starts in the
    camera's room and looks through each doorway in turn, narrowing the view to the opening.
    `hang(room, id, along, y, side)` hangs a work on any of the four walls and adds it to `pictures` (what the
    on-screen label reads); `warm(room)` paints the pictures of rooms not visited yet, one at a time, so a new room
    is ready before you reach it.
  - `js/props.js` (`WP.dress`) **furnishes every room** with `js/kit.js` (`WP.kit()`: boxes, cylinders, balls,
    lathes and bars gathered into one softly shaded mesh per room, so a room's furniture is one draw call, plus one
    glass mesh). Each piece is placed in metres and blocks its own cells; add furniture here, then run the check
    above. The header lists the helpers (`at`, `foot`, `H` for pictures, `wallAt` to draw on a wall, lamps, beams,
    cameras, vents). How tall the furniture stands is recorded in `MAP.high`, which keeps the camera out of it.

    **Nothing may hide the player:** whatever is drawn as furniture (after `from` in `Kit.mesh`, so not skirting,
    cornices or door frames) is cut away in a soft-edged patch round them, and close to the lens, in the shader
    (`clear` in `js/figure.js`, fed by `js/museum.js`), and people in the way turn see-through (`veil()` in
    `js/crowd.js`; guards less so). `tests/round.js` checks both.
  - `js/works.js` (`WP.PAINTINGS`) **is the list of paintings:** 81 real masterpieces, all in the public domain, as
    `art/<id>.webp` (3.2 MB in all, cropped to the painting, fetched as rooms need them). Each line has the title in
    English and Spanish, the artist, the year, the size on the wall, the frame, and a 1 for the 42 with big clear
    shapes that a thief can be asked to copy.

    **To add one:** it must be in the public domain or CC0; save the picture, add a line here and a row in
    `CREDITS.md` (source and licence), and hang it in `js/props.js`. No nudes, please: the players are young.
  - `js/art.js` (`WP.ART`) **hangs them and draws everything else on a wall** (posters, signs, menus, wallpaper, the
    label under each painting) onto one canvas sheet per room. A painting is a plain canvas until its file arrives,
    then its sheet is drawn again (`when(id, fn)`, `loaded(id)`); one that fails to load shows three calm bands and
    can't be on a thief's list. Words follow the language switch (`repaint()`). `ART.density` is pixels per metre:
    300, or 180 on a phone.
  - `js/heist.js` (`WP.heist`) **is the round, for both sides.** The page opens on a card with three pictures from
    three different rooms (picked anew each time from the 37 that can be reached and are about the right size), the
    steps in a line each, a **Thief / Guard** switch and one big **Play** button. What people do with a picture goes
    in steps (`w.step`: 0 sketch, 1 paint, 2 swap, 3 carrying, 4 out), and the button is **F** or **Space**, or the
    round button on a phone.

    **As the thief:** hold it in front of a picture to sketch it (1.6 s), open the easel anywhere and paint your
    copy (`js/paint.js`), hold it at the picture again to swap (2.5 s; a visitor looking at it makes you wait, but
    moves on after 4 s beside you, and not to another spot at the same painting: `MANNERS`, `move()`), then carry
    the original, rolled in a tube on your back, to the front steps or the loading yard; you can leave early with
    what you have by holding the button there. The better the likeness, the longer the fake stays dry (60 to 170 s);
    after that it runs for 45 s, and a guard or visitor who looks at a running one for a moment raises the alarm.

    **The guards have three arrests.** Caught, you lose what you were carrying and are locked in the Security
    Office, where holding the button at the bars for 4 s picks the lock. No guard minds you after that until you
    have been out of the staff rooms for 5 s (`SLIP`), unless they see your hands on a picture, drawing or painting;
    on the first two levels they also stop at the way out (`doors`), and on the pad outside whatever you carry
    counts at once, chased or not. While you paint, a guard in the room or on the way in from the next is announced
    with a knock, a line and a red edge on their side of the screen (`walkingUp()`; `#near`); the third arrest ends
    the round, and the card at the end says what started that last chase (`job.gave`). A guard who has lost you in a
    crowd may arrest your double instead (`nab()`): that uses one up and everybody near runs (`crowd.panic`), but
    never the last one: a round used to end there, lost, through the guards' own mistake.

    **Running is heard** (`noisy()`; `hear` in `LEVELS`: 6.5 to 7 m, from the thief's second level on): the nearest
    guard who hears or sees it comes to look, every time, the second time in a round they know your face, and after
    that they make up their mind sooner. On the first level (`mild`) running alone never starts a chase.

    **A guard walks over to each new copy once** (`check()`, 14 s after it was hung, same levels) and notices one
    that is unfinished and under 80% (`POOR`, `WP.easel.rough()`); the easel says so beforehand. Guards see about
    8.5 m in front of them, not through walls; they mind hands on a picture, sketching, painting, running, staff
    rooms and, once they are searching, your face, unless you are in the crowd (close to two or more visitors and
    not running).

    **Guards who search spread out** (`hunt()`): a guard who has lost you checks your doubles and corners that no
    other searching guard has on their list first, and shares one only when nothing else is near.

    **The crowd works during a chase, too:** a guard more than 1.4 m off (`MELT`) can't tell which one you are once
    you stand or walk among visitors, and slows down to look at the faces (`FACES`). **Doors** (`js/doors.js`,
    `WP.doors`; only alone, as the thief): chased through a public doorway, the button shuts it behind you for 7, 6,
    5 or 4 s by level (`hold`). No guard gets through and nobody sees through, a visitor who wants to pass opens it
    sooner, and that doorway then rests for 25 s; the staff's doorways can't be shut. A guard who starts a chase
    needs a moment first (`start`, and `BESIDE` seconds more for every metre nearer than 4.5, so that one right
    beside you takes about 3 s even if you stand still), and the first grab in each chase only tears a sleeve if you
    are moving (`tear()`); the second one holds. So being seen is not yet being caught. `tests/chases.js` plays
    single chases with four kinds of player, 60 a level, everything seen 0.7 s late: one who makes for visitors is
    caught in 2, 4, 8 and 16 of 60 (50, 41, 41 and 49 before December 23, 2026), and a chase lasts 13 to 15 s in the
    middle case; one who stands still is caught in about 3 s. `tests/thief.js` checks the doors, the sleeve, the
    crowd, the shades, the collector and the first round's theft.

    **As the guard** (Officer Vale, in whichever outfit is picked) two of the visitors are thieves (one on the first
    level, which is the lesson): watch for a sketchbook, an easel in a corner or hands on a picture, get close and
    hold the button to arrest (`suspect()` in `js/heist.js`: somebody with a ! first, then somebody running, then
    the nearest in front, never through a wall; nobody else is offered while anybody has a !, and a hold that would
    slide over to another person stops until the button is let go, or until the first one is in reach again). All of
    them caught wins; three wrong arrests, or all three pictures out, loses.

    **The game always says what to do next:** a card in the corner names the step (sketch, paint, swap, get out)
    with a picture of the painting it is about (all three together, until the player starts doing them one by one:
    `stage()` in `js/heist.js`, `next()` in `js/online.js`), and `js/guide.js` (`WP.guide`) shows the way: yellow
    arrows on the floor and a marker over the painting with the distance, which moves to the edge of the screen when
    it is behind you and keeps off the panels in the corners (`WP.keep`) (`lead()` picks the nearest one that still
    needs that step). A guard is shown to the room a thief ran to, or the one the radio has just named.

    **What the guard can see:** when a plant or a case stands between the camera and the player, the camera comes in
    front of it, and the player's own body goes see-through when somebody is in reach or the camera is close
    (`lone()`, `thin` in `js/museum.js`; only alone, as the guard). The easel can't be opened, or a sketch or swap
    begun, by accident: the button says what it will do, and says "a guard can see you" when painting would be
    noticed at once.

    **Just explore** keeps the museum as a walk with no round. The numbers that set the balance are at the top of
    the file. **Four levels a side** (`LEVELS` in the same file), each opened by winning the one before (all three
    pictures out, or every thief caught): the thief's go from 3 guards on duty, to 4, to 6 with pictures far apart
    and an eight-minute closing time, to all 7, who see further (10 m), and seven minutes (`short`), and fakes last
    1, 0.8, 0.6 and 0.5 times as long (`dry`); the guard's start with one slow thief (`thieves`, `fumble`), a ! over
    anybody seen at it and a line about each giveaway the first time (`show`, `lesson()`), then have two thieves and
    the ! still, then take the ! and the radio away, make the thieves quicker and the witnesses forget sooner, and
    on the last one a thief who has carried a picture out comes back looking like another of the visitors
    (`disguise`: `change()` in `js/rogues.js`, only while the player cannot see it; the card forgets the old look
    and a message says so). The start card has a button a level with your best time on it, and the closing time
    counts down beside the room's name (under the map on a phone). Every player sees this, not only captains. Four
    scripted thieves (`tests/painters.js`, 40 rounds each, no twist, `LAG=0.6`, December 24, 2026) got all three out
    in this share of rounds on the four: quick (careful) 100, 100, 93 and 93%; careless (glances at the colours)
    100, 98, 88 and 75%; hasty (runs when no guard is near) 100, 85, 58 and 23%; runner (runs everywhere) 100, 73,
    13 and 5%. The careful one knows what every guard can see, which no person does. `tests/stakes.js` checks what
    carelessness costs, and what is never held against a player. The levels live in `wetpaint:levels` (`{ thief: [4
    best times, 0 for not won], guard: [4], thiefAt, guardAt, guardRounds, favours }`); whoever had a best time from
    before starts with two levels open.

    **After the last level** of either side each round of it comes with a wish: a collector's for the thief (`WISHES`
    in `js/heist.js`: every copy 90% or better, no fake noticed, never run, nobody chases you, out in 4 minutes), the
    director's for the guard (`ORDERS`: nobody arrested by mistake, both caught within 3 minutes, no picture gets
    out). There is nothing to win but the count. A guard's level also counts as won, without a time (`kept`), when the
    museum shuts with nothing stolen and one of the two thieves in the cell; the director's wish is judged then too.

    **The round of the day** (`js/daily.js`, `WP.daily`, the button beside the levels, open once level 1 of
    that side is won) is one of levels 2 to 4, one twist, three paintings and a wish, the same for everybody on that day
    and for both sides, by the player's own clock. It never touches the levels' best times. Changing `LEVELS`,
    `WISHES`, `ORDERS`, the twists or the paintings changes what each day holds. `tests/daily.js` checks it.

    **The count under the name** (“12 of 28”) is the levels and the twists won with on both sides, and the wishes
    granted.

    **Running on the thief's first level** is not minded in the first two rounds (`CALM`, `thiefRounds`); after that a
    guard in the same room comes to look.

    It stores in localStorage `wetpaint:best` (seconds, all three pictures as the thief), `wetpaint:best-guard`
    (seconds, quickest case), `wetpaint:side` (`thief` or `guard`), `wetpaint:levels` (also optional there: `favours`,
    wishes granted; `kept`; `thiefRounds`; `did`, `{ t, g, w }`: ids of the twists won with as thief and as guard, and
    of the wishes granted) and `wetpaint:daily` (`{ 'yyyy-mm-dd': { thief: seconds, guard: seconds } }`, the last 400
    days, 0 for a win without a time), and nothing else. An older save without the optional fields loads as it was,
    with those at nothing. `keep()` adds to what is stored and never takes away (best time of each level, every id and
    count), so a round begun in one tab can't wipe what was won in another.
  - `js/twists.js` (`WP.twist`) **is the twist of the round:** one of six, picked at random and never the same twice
    running, told to both sides in one line on the start card and again as the round starts. A tour group fills a
    room that holds one of the three paintings (never the Jewel Room or the Reading Room, which have too few places
    for it to show); the Jewel Room or the Reading Room is closed (no visitors, and a guard minds anyone in it;
    never a room with a wanted painting); the lights are out in a wanted room (guards see 78% as far there, `DIM`);
    thick varnish (a fake lasts 1.3 times as long, hanging takes 1.4 times as long); a guard dog asleep in a wanted
    room, woken by anyone who runs within 4 m; free entry (a quarter more visitors). A player's first two rounds
    have none (localStorage `wetpaint:rounds`, which stops at 2); online there is none while anybody in the room is
    that new (`nw` beside their name), and otherwise whoever starts the round picks it (`tw` in the round), so every
    browser makes the same museum. The twist is worked out from its name, the round's paintings and its seed alone;
    keep `Math.random` out of `make()`. `WP.twist.only = 'dog'` (or `'none'`) in the console sets it for testing.

    **Fairness:** `tests/painters.js` and `tests/guards.js` play whole rounds with scripted thieves and guards
    (`TWIST=dark node tests/guards.js 300 0 7`; `DEAF=1` for a guard who never asks a witness, `NEW=1` or `2` for a
    newcomer who only does what the screen says; on the guard's first two levels, `show` puts a ! over any thief
    they see at it, which took that newcomer from about 1 win in 17 to about 3 in 4 before there was only one thief
    there); measure again, 300 rounds or more, after changing a number. `tests/twists.js` checks what each one does
    and that nothing of it is left afterwards.
  - **Nothing in the player's way** (December 2026, `tests/player.js`): walking on into a plinth, a pot or a stand
    leads round it, and so does the gap between two that is too narrow for a body. `rounded()` in `js/museum.js`
    looks over the floor around them for the shortest way on, at most `ROUND` (4 m) long and `BACK` steps (0.6 m)
    back; `heading()` then follows it to its end, or drops it after half a second if somebody stands in it. Never
    along a wall, nor away from the rope of a picture they walk up to (`ROPE`: closer than 1.95 m. Further off, what
    stops them is a bench or table in front of the picture, and they go round that). The view does not swing while
    they go round. The
    guard's arrest prompt only names somebody they face (`FACED` in `js/heist.js`), except for whoever has a !, runs
    or is already held. On the levels without a radio another guard shouts instead. The test also compares the boxes
    of the message, the prompt, the label, the warning, the card, the pictures, the map and the clock at ten sizes
    in both languages: run it after changing any of them. With pictures still to fetch, the thief's card and arrows
    go on to the next one (`onTo`) unless a fake is running or they are being looked for. A witness more than 4 m
    off says how far, and is a dot on the map. `tests/bugs.js` holds faults found by playing: a second arrest lets
    go of (or locks up) whoever is still held (`dealt()` in `js/heist.js`), on an exit leaving comes before
    painting, Undo is only named while it can still help, and any click of the mouse ends touch mode on a laptop
    with a touch screen; whoever stands where the player wants to walk steps aside (`aside()` in `js/crowd.js`), and
    just out of the cell a guard in the way walks on while the top line says “They let you go”, and the camera
    beside a doorway stays under the wall over it (`low()` in `js/museum.js`).
    At closing time with nothing stolen the guard's card says that the three are safe (and that the thief got away,
    or that one of the two is in the cell). An older call to a room ends as soon as a clue names another
    (`heard()`); at an arrest the two stand apart and the camera goes round to the side (`apart()`): one of them takes
    a quick step (`glides`), whoever is caught turns round to the guard (`ctl.face` in `js/crowd.js`), and the guard
    puts a hand out to their collar (`ANIM.arrest` in `js/figure.js`). For the game, and online, a guard's arrest is
    still called `reach`; only what is drawn is `arrest`. Held sideways,
    a phone shows the whole plan on the map page (`drawMap()`). `tests/taps.js` opens and shuts
    everything on a phone (friends, locker, map, paintings page, Change character) with real taps only. It also taps
    through every button of those pages (the Locker's own buttons excepted) and insists that each can be reached.

    **The way out on a phone:** the map button carries a pause sign, and “The game” (New game or Leave the room,
    Sound) stands above the map on that page, in sight without scrolling; the clock and the guards wait while it is
    open, except with friends. When the rules on the start card would run in under Play, the pictures get flatter
    first (upright phones), and then only the headings of the rules stay (`fits()` in `js/heist.js`, `.snug` and
    `.tight` in `wp.css`).
  - `js/rogues.js` (`WP.rogues`) is the computer's thieves in a guard's round, two of them, or one on the first
    level. They are ordinary people of the crowd taken off its timetable, they go through the same steps as a player
    in 4 to 5 minutes if nobody stops them, wait when you are close, and run if you catch them at it.

    **A chase** (December 2026): alone, a guard runs at 3.85 m/s (`AFTER` in `js/museum.js`), a thief at 3.41 to 3.74
    (`run` in `LEVELS`) but quicker for a moment round a corner (`BEND`), for 16 to 24 s (`wind`); out of sight for
    1.6 s they walk on like anybody else; with a picture on their back they make for a way out if they can be there
    first. Once two clues are in, a thief you run straight at bolts too.

    **The other guards help** (`help()`, `helping()` in `js/heist.js`): one within 9 m who sees somebody run gets in
    the way, which slows the thief for 1.3 s, and calls the room. At most every 35 s on level 1 and 80 s on level 2
    (`tip` in `LEVELS`), and never on 3 and 4, the radio says which room somebody is drawing or painting in, and the
    map rings it for 20 s. When another guard catches one with hands on a picture, the thief runs, and the radio,
    the card and the map say where to and what they wore (`tellAll` in `js/heist.js`, 12 s).

    **Wet footprints** (`js/prints.js`, `WP.prints`): whoever has just taken a picture leaves them for 34 m (22, 40
    and 10 on levels 2, 3 and 4: `wet`), each fading over 15 s, all in one draw and none at all while nobody has wet
    shoes; a dark rim and a light middle, so they show without telling colours apart.

    **Clues** (`js/clues.js`, `WP.casebook`; only alone as the guard): one file for each thief, on the screen under
    the card. *Look*: which of the three they are, about nineteen people. *Where*: the room they are in or going to.
    *What they do*: looks over their shoulder, back at the same painting, carries a tube where nobody like them
    does, leaves wet footprints. With two clues at most three people fit, and with all three only a thief, so an
    arrest on three clues is never wrong. Nobody's looks are changed or added to for this (the owner's rule in
    `js/cast.js`): the doubles are kept apart by where they choose to go next (`crowd.rule`), never by moving
    anybody, and a clue that stops being true is crossed out and dropped after 7 s. Thieves look over their shoulder
    every few seconds (`peek()`, `nerves`); so do some visitors from level 2 on, about a quarter of them at any
    time, for 12 to 26 s each (`shy` in `LEVELS`, `shy()` in `js/clues.js`), so it proves nothing by itself: before
    that clue is given everybody who looks like the thief has kept still for 6 s, and nobody of that look does it
    while it stands. On level 1 no visitor does. No visitor runs except in a panic. A clue comes from a visitor who
    had the thief in sight in the last 40 s (a “…” over their head; walk up to them), from the radio, or on levels 3
    and 4 from a camera if nobody has anything to say. After 8 s with nothing to act on (`gap`) somebody has
    something.

    **No theft without a sign:** a picture's alarm rings 2 to 6 s before a swap (`notice`) and again when a stolen
    one nears the doors. A new guard sees a “?” over whoever still fits, after the second clue, on level 1 in their
    first two rounds (`guardRounds` in `wetpaint:levels`, optional).

    **The very first round as the guard shows a theft** that nobody could have stopped (`early()` in `js/heist.js`):
    after 7 s one of the three is gone, and the card leads to the wet fake in its place. Two are left to guard.

    **The museum shuts after 8 minutes** (`shuts`), and then the thieves have won. With friends, witnesses are as
    before: they say what the thief was wearing and which room, and remember for 70 s. **If a visitor in
    `js/cast.js` gets other clothes or another id, change `LOOKS` in `js/heist.js` too,** or the witnesses lie or
    say nothing (`tests/round.js` checks both, and that a few real clues are about a thief who was there;
    `tests/clues.js` checks everything about the clues, the alarms, the helping guards and closing time). Measured
    with `tests/guards.js`, 60 rounds a level, no twist, everything seen a full second late (`LAG=1`): a scripted
    newcomer (`NEW=1`) wins 100%, 72%, 48% and 20% on the four levels, one who has played before 98%, 75%, 68% and
    37%, and one who ignores the clues and only arrests people who look over their shoulder (`SHOULDERS=1`) 87%,
    28%, 23% and 30%. (A second set of 60 gave 78%, 53% and 43% for the second player on levels 2 to 4 and 27%, 22%
    and 35% for the third: a rate from 60 rounds is good to about 13 points.) Every theft had a sign in the 15 s
    before it, and no arrest on three clues was wrong. Rates from before December 23, 2026 can't be compared: until
    then the script knew where a thief was even when it couldn't see them, and with that put right the old rules
    gave 77%, 17%, 8% and 3%. Always give the delay and `NEW` with a number. People aren't scripts; check it with
    real players before opening. It uses `Math.random`, so it can't be shared between browsers: a round with friends
    has no computer thieves.
  - `js/paint.js` (`WP.easel`) is the easel: it turns any picture in the museum into a pencil drawing in up to six
    colours (worked out from the picture itself, so a new picture needs nothing extra), and the likeness is how much
    of the paper has the right colour on it, or nearly; 70% is enough to hang it.

    **Pick a colour and tap a shape to fill it** (until December 2026 a tap always found the right colour by
    itself), or drag to paint by hand; the picked colour's places are striped, and a right tap also fills the little
    shapes (`SMALL`) that want the same. The pots are the picture's own colours, each with its name on it.

    **A clearly wrong colour costs likeness** and is named, to the painter and to a guard who looks closely
    (`colours()` in `js/heist.js`; a computer guard needs 1.8 s within about 5 m, visitors never notice): “The sky
    is the wrong colour.” `js/parts.js` says what is where in each picture. Colours are compared by lightness more
    than hue (`apart()`, `NEAR`, `FAR`), and a near one counts as right. On the guard's first level about a third of
    the thieves' copies try to have a mistake like that (`slips` in `LEVELS`).

    **The brush helps a hand that means well** (December 2026; the numbers are `HELP` at the top of the file, a row
    for each of the thief's levels, and online rounds always use the third, so everybody in a room has the same):
    inside the right shape or a little past its edge the paint keeps to the lines, and further out it is a mistake
    like any other (`lines()`, `brushed()`); a shape that is 70 to 85% done fills in its last bits, unless other
    colours are smeared over it, and the specks follow once the bigger shapes of that colour are done (`settle()`);
    a tap that just misses a shape still counts (`aim()`, wider for a finger than for a mouse). Each pot shows how
    much of its colour is on and gets a tick, and the one with most left to do is pointed out. There is an Undo
    button (also U or Ctrl+Z, twelve steps), and a ring shows the size of the brush.

    **The thief's first level has at most four colours and the second five** (`copy(id, most)`, `pots()` in
    `js/heist.js`); everything else has up to six. **Slips cost** (`c.slip`, `SLIPS`): colour a hand puts clearly on
    the wrong shape, by brush or tap, takes some of the likeness above the pass mark for good, even once it is
    painted over, unless Undo takes it back; a finished copy always passes, and never counts as rough.
    `tests/hands.js` measures it with six painters who drag (on the third level one who colours in like a child and
    finishes ends at about 87%, a fast scribble over the shaded shapes at 68%): on 12 pictures with six pots a
    careless one went from 5 passes to 12, an average one from 8 (28 s) to 12 (15 s), a careful one passes in 24 s
    instead of 40 and ends at 99% instead of 85%, which hangs more than twice as long as the careless one's;
    scribbling every pot over everything still fails on 11 of 12. `tests/colour.js` checks all of it;
    `tests/painters.js` plays whole rounds with scripted painters (careful ones win as often as before, somebody who
    taps without looking at colours never does).

    **Every colour has to be there:** a colour counts in full once 30% of its shapes are filled (`THERE`), and the
    likeness is multiplied by the share that is there, so one colour swept over everything never passes and the
    easel says "Some colours are still missing." **Care pays:** a copy that only just passes hangs for 60 s, 85% for
    about 110 s and a perfect one for 170 s.

    **Mixing:** alone, from the thief's second level on, the biggest colour (the biggest two on levels 3 and 4)
    isn't ready: its pot shows a “?”, and the easel shows a piece of the original above three shades of it, 14, 12
    or 10 steps of lightness apart (`mix` in `LEVELS`; never apart in hue only). One pick, no second try. A wrong
    shade counts for 80% or 60% (`TONE`), so the copy holds less long, but a finished one always passes.

    **Done** says how long the copy will fool them as it is. Rounds with friends have no mixing.
    `WP.easel.auto(copy, share, slop)` paints one for tests. The round goes on behind the easel. `js/fake.js`
    (`WP.Fake`) hangs what you painted and lets it run; `js/gear.js` (`WP.gear`) is the sketchbook, easel and tube
    people hold or wear.

    **About one visitor in six carries a tube too** (a poster from the shop), so a tube alone proves nothing. The
    last card of a round shows the fakes that were hung, with the real picture small in the corner and how alike
    they were (`shown()` in `js/heist.js`, used by the online card too, where it also says who painted each one).
  - `js/sound.js` (`WP.sound`) makes every sound in code with Web Audio (steps of the swap, the guards' whistle, the
    chase, the drips, the result; footsteps that change with the floor, yours and those of any guard within 9 m,
    heard from the side they are on; and a quiet tune, `WP.sound.music`, that makes way for the chase and stops with
    the map); the **Sound on** button is remembered in localStorage `wetpaint:mute`.
  - `js/museum.js` **is the page:** the player (collision radius from the body's width, `WP.PACE` walking (1.43 m/s,
    the same as the crowd, so a player who walks looks like a visitor), 3.63 running, feet kept in step with the
    ground), the camera (52° from top to bottom, wider on an upright phone; 3.4 m behind, 1.7 to 5.2 with the wheel;
    `boom()` brings it closer when a wall, a ceiling or tall furniture is in the way, and when squeezed it rises to
    look over the player's head; a free-standing screen, `MAP.SCREENS`, doesn't stop it but fades out while it is
    between the camera and the player, down to its skirting: `behind()` here, `lift()` in `js/world.js`), a dark
    outline of the body drawn through anything that hides it, input, the plan and the map screen. One
    `requestAnimationFrame` loop, stopped while the tab is hidden or the map is open (with friends the round goes on
    behind the map). `WP.museum` is exposed for tests (`pos`, `put(x, z, facing)`, `turn(yaw, tilt)`, `frame(dt)`,
    `look({ from, to })` or `look({ x, z, span, pitch })` for a free camera, `info()`).
  - `js/crowd.js` (`WP.crowd(scene, world, { visitors, guards, seed, time, phone, blob, wear })`) **is everyone
    else:** 58 visitors (32 on a phone) and 7 guards, of whom the level says how many are on duty. `DRAW` in
    `choose()` says how much more a quiet room (the café, the hall, the shop, the reading room, the cloakroom) draws
    people than its few places would, so no room stands empty: about 6 people in the café and 8 in the Grand Gallery
    at any time. It is part of the timetable, so it has to be the same in every browser.

    **The visitors are copies of the three in the cast, the same three in every museum**, so there are always about
    nineteen people exactly like you (ten or eleven on a phone) and only what you do can give you away (owner
    decision, December 2026: a very few set visitors, because the point is to blend in with them; online, every
    thief is one of the three too). `crowd.looks` lists them.

    **Where people go is a timetable worked out from the seed and the clock alone**, so two browsers with the same
    seed and clock show the same crowd without sending it; keep the frame rate, the player and `Math.random` out of
    it (they only reach the last step, where people are drawn a little aside to pass each other and you). People
    stop in front of labelled pictures, at `look()` things, on seats and at `stand()`s; `js/props.js` notes these
    down as it furnishes a room (`MAP.looks`, `MAP.seats`, `MAP.stands`), and guards walk between the `posts` listed
    in `js/crowd.js`, staff rooms included. `take(p)` and `back(p)` move somebody off the timetable and back onto
    it; `panic(x, z, far, but)` sends the people near a spot running for a few seconds and uses `Math.random`, so a
    round with friends uses `rush()` instead, which works the running out from a seed. Routes come from one distance
    map per place over the plan's grid, made a little per frame. Only people in the rooms `world.see()` shows are in
    the scene; past 7 m (4.2 on a phone) they switch to a lighter body (`Figure.far()`, about a quarter of the
    triangles) and move their limbs on every second or third frame. On a phone everyone's texture but your own
    kind's is 512 px.
  - `js/online.js` (`WP.online`) **is a round with friends: thieves against guards, all of them people.** "With
    friends" on the start card opens a second card (`#netCard`): make a room or type a seven-character code, pick a side
    (whoever comes in goes to the smaller one), and whoever has been in the room longest starts.

    **The rules:** all the thieves work on the same three paintings, in the same steps as in a round for one, and
    any of them can do the next step; whoever hangs a fake carries that original out. Every thief is dressed as one
    of the three visitors, picked for them, and sees the other thieves' names over their heads and on the map; so do
    the guards with each other. Nobody is ever told anything about the other side.

    **Thieves win** when all three are out, or when the guards have arrested three visitors. **Guards win** with one
    catch more than there are thieves. **At closing time** (8 minutes against one thief, 7 against two, down to 5
    against six or more: `SHUTS`) the thieves win if two are out, so guarding one painting all round isn't enough. A
    side whose players have all left loses. Somebody nothing has been heard of for about 26 s counts as gone (the last thief or
    guard there is: a minute longer than that short wait, about 74 s, because the round is over for everybody without them;
    `tests/online.js last` checks it without a network); only a
    player whose own messages the server still answers may say so (`N.steady()` in `js/net.js`), or one lost line
    would end the round for everybody, and whoever comes back (another app, a dead spot) says so and goes on
    (`look()`). A caught thief loses what they carry (that painting has to be painted again), picks the cell's lock
    in 8 s (`LOCK`), and is then somewhere else in the museum in other clothes, so nobody sits out and nobody can
    wait at the cell door. There are 40 visitors, on every screen, and no computer guards or thieves; guards run at
    4.07 m/s, thieves at 3.63; at most every 45 s a thief who draws or paints for a while is heard of on the guards'
    radio, and visitors who saw them draw, paint or put their hands on a painting become witnesses. The guard's card
    drops a theft call after 25 s and the room a witness named after 50 s (`FRESH` in `js/heist.js`); the clothes
    stay. A hand over the head and a ring at the feet mark the person who would be arrested. Visitors never stand in
    the way of a swap here (every browser has to have the same visitors, so none can be sent away). After a round
    everybody goes back to the room on the other side.
    - **How it is kept the same everywhere:** nobody's browser is in charge. What counts (sketched, painted,
      swapped, out, arrested, free again, noticed, gone) is an entry in the round's log, and `tally(round, log)`
      works out the whole state from the round and its log alone, in time order, ignoring what can't have happened,
      so a page that was reloaded or was late catches up by reading the log. `sync()` then makes the museum on
      screen agree. The visitors come from the round's seed and clock (`crowd.open`), and an arrest or the running
      after it is replayed from its entry (`crowd.seize`, `crowd.rush`). What a thief paints is sent as text
      (`WP.easel.pack`, up to about 6 kB, in pieces of 1,500 letters, because one message of 8,000 makes the relay
      hang up), so the guards see the copy that was really painted.

      **Every screen keeps its own account of the round:** `js/fair.js` (`WP.fair`) holds, for each player, where
      they have been heard to be and when (speed, walls and the cell are checked as it comes in), and `judge()`
      says of every entry in the log: yes, no, or not known (that player's line was down, so nobody can tell). An
      entry counts on a screen when its own account says yes. Where it isn't known, what most of the other screens
      say decides; each puts its answers in its own player entry (`ok`, `no`), and the names of its own log entries
      in `ks`. A round is the one most of the room is in (`may()` in `js/online.js`), not whatever was written last.
      The limits are set a little wide of what a real player on a bad line does, so change them only together with
      `tests/online.js signal`, `leave` and `steal`. A page whose own line is down arrests nobody (`N.steady()`),
      and what it missed meanwhile is for the others to say (`N.deaf()`).
      Walking about during the countdown is followed too, but time spent at a painting counts from the start. A round
      is over on a screen once everybody else who is in it has it so too, or 1.5 s later (`ends()`); somebody who has
      just come in waits for the whole log first. A page that was closed and opened again names its own earlier
      entries once more (`N.adopt()`).

      **Everybody has the players in the same order** (`agree()` in `js/net.js`, each page's order is in `or`), also
      after somebody has dropped out and come back, so every screen has the same host: the first in that order.
    - `js/net.js` (`WP.net`) carries it: the site's shared Firebase project only signs people in without a name
      (`firebase-app/auth/database-compat` 10.12.2), and the room is on the game relay (`../netrelay.js`; `wp` is in
      `../netrelay-config.js`) under `rooms/wp-<code>`: `players/<uid>`, `round` and `log/<round id>` (the fields
      are listed at the top of the file; anything written at once stays under about 3.5 kB, because the relay
      hangs up on more than 4). None of these scripts is fetched until somebody opens a room. Other
      players are drawn with `../netsmooth.js`. Names go through `/namefilter.js` on the way out and again on the
      way in.
    - It stores the name last used in localStorage `wetpaint:name` and which tab this is in sessionStorage
      `wetpaint:tab`. Online rounds count for nothing else: no levels, best times or locker looks.
    - **Somebody just come in** has the round before they have the pictures. A copy can only be made from a picture
      that has arrived, so `picture()` waits for `ART.when`, `copyOf()` doesn't keep one made too early, and
      `unpack()` matches the painter's colours to the nearest ones here (browsers can mix them differently). `leave`
      holds every picture back 2.5 s to check it.
    - **Tests:** `tests/online.js rules`, `cards`, `last`, `steal`, `arrests`, `leave` and `signal` (see its header; the last four
      open two to four real windows in a room on the real relay). Give `WHO=<folder outside the repo>` to use the
      same few players every time: many new sign-ins in a short while are turned away for some minutes. If the round's rules change, change `rules` with
      them. `heist.js` knows about a round with friends through `net` (`job.join`, `job.part`, `job.grabbed`), which
      is null in a round for one. `wp` is in the invite links of the home page's
      `index.html`, and `data-invite="wp"` is on its Play button, like the other online games.
- **`js/basebody.js` (`WP.BASE`) is the base body:** `SHAPE` (the default numbers: 146 cm tall, 43 cm at the hips,
  38 at the shoulders, a 36 cm head, 60 cm legs), `VERSION`, `RANGE` (each slider's least, most and step), `CLAY`
  (its three greys) and `base(shape)`, which turns the numbers into a full description for `WP.Figure.create()`. The
  body is one soft shell, **widest at the hips and slightly squared, with the head rising out of it and only a small
  dip for a neck** (owner decision, December 2026: not an egg with a ball on top, and heavier at the bottom). The
  arms are smooth, thick and slightly bent, with mitten hands; the legs are long enough to show knees (December
  2026: the first body, 124 cm with 32 cm legs, looked stubby and could only shuffle), with small shoes.

  **`CUT` is that first body, and clothes, hats and poses are still drawn on it**, in its metres: `carry()` in
  `js/figure.js` moves every point to the same place on the body in use, so a change to `SHAPE` needs no clothes
  redrawn. Raise `VERSION` when `SHAPE` changes, or shapes saved on `basebody.html` hide it. The characters are this
  body plus each one's colours, face, hair, hat and clothes (next).
- **`js/cast.js` (`WP.CAST`) is the cast:** three visitors in plain everyday clothes (Milo in a blue T-shirt and
  jeans, Dev in a red hoodie and joggers, Sam in a white T-shirt and shorts) and two guards (Chief Hobbs, Officer
  Vale), every name, face, outfit and line our own.

  **Never more than three visitors, in basic clothes, all boys** (owner decision, December 2026): the crowd uses
  every visitor in the list, and `tests/round.js` fails on a fourth. A new one also needs its line in `LOOKS` in
  `js/heist.js`, which is what witnesses say. Keep the three tops easy to tell apart for colour-blind players (no
  green beside the red). The six left out earlier (Magnolia, Professor Quill, Kofi, Skipper Dunn, Lotte, Wren) are
  kept, working, in `js/sparecast.js`, which only `museummodels.html` loads; the four these boys replaced, and Theo
  in his green jumper, are in the git history. An entry holds the words for the card (English and Spanish) and
  `make()`, the changes to the base body: small size differences (`shape`, added to the base numbers), colours,
  `face` (the visitors' brows slope down and out with a high arch, `arch`, and they smile, `grin`, so they look
  kind; the guards keep straighter brows), `paint` (stripes, checks and pockets drawn on the body's own texture),
  `extras` (hair, hats, coats and props, modelled) and `gait`. `WP.castMember(id, wear)` puts one together on the
  shape saved on `basebody.html`, so a change to the base body reaches everyone (faces, hair, hats and skirts were
  measured on the first, wider body; `DRAWN` holds its size and `castMember()` and `onHead()` scale them to the one
  in use). Clothes are made with the round-body half of the kit in `js/figure.js`: `X.layer()` (cloth over the ball,
  open or closed, hanging or tucked in), `X.on(height, angle, pad)` (a place on the body) and `X.cling(part)` (makes
  a part bend with the body); hats use `hat()`, turned shapes that fit the head's own outline. Every colour is named
  in `C` at the top. About 13,000 to 16,000 triangles each (3,000 from a few metres away), one draw call.
- **`js/guardwear.js` (`WP.GUARDWEAR`) is what the guards wear:** six outfits (Uniform, Front desk, Tactical team,
  Field kit, Bodyguard and Captain Frame, a superhero of our own in green `#1F8A6A` and gold `#F2B632`, with a
  framed picture on the chest), any of them on either guard.

  **They are looks only** (owner decision, December 2026): size, speed, walk and eyesight come from the guard and
  the game, never from the outfit. `WP.dressGuard()` puts the oxblood armband, the brass badge and the torch on
  every one of them, so a thief always knows a guard on sight; a new outfit gets them by itself. `later: true` marks
  the five meant to be unlocked or bought in the future; nothing is sold or locked yet; the five and their prices
  are in the locker (next). To add one, call `outfit()` with its names and lines (English and Spanish), colours,
  `paint` and `wear(X, me)`; `under: true` if a helmet covers the hair. Clothing helpers come from `WP.TAILOR` in
  `js/cast.js`.
- **The locker (captains only, not on sale).** Looks for the game, in four kinds: **guard outfits** (all the guards
  in this browser's museum, and you when you play as one), **paint runs** (the colour your own fakes run in; the
  computer thieves' fakes always run plain, because there the player is the one looking for a run), **getaways**
  (about a second and a half of confetti, golden frames and so on as you get away) and **job cards** (the paper of
  the card with the list and the result). All 29 are in `../shop/catalog/wet-paint.js`; the 7 numbered from 61 were
  earned by playing until 24 December 2026, and now nothing is.

  **There is no outfit for the thief, on purpose:** thieves hide among visitors who look exactly like them, so a
  thief's look would either give them away or help them. Looks never change a time, a speed, what a guard notices or
  how plainly a run shows, and `tests/locker.js` checks it.
  - **Files:** `js/looks.js` decides who may see it and fetches `locker.css`, `../cosmetics.js` and `js/locker.js`
    for them only (the locker's screen, the drawing, the way to the shop). The game's own files only call out when
    it is there: `WP.locker.paint` (handed to `WP.Fake` in `js/heist.js`), `.away`, `.step` and `.done`;
    `crowd.dress(outfit)` changes every guard's clothes at once. Until it opens, only the site's captains
    (`../captains.js`) see it, or a test with `?locker=1`; everyone else gets no button, no fetch and nothing saved.
    It was written before the shared `../lockerkit.js` and doesn't use it. The guards on the outfits page and the
    player's own thief on the Getaways page are photographs of the real figures, taken with the museum's renderer
    the first time the page opens and kept (`shoot`, `shootMe`); `DUSK` keeps the thief darker than the getaway
    round them.
  - **Saved in this browser:** `wetpaint:looks` (the look worn in each slot, by id), `wetpaint:career` (what a
    player had done towards the earned looks; frozen: `HAD` in `js/locker.js` reads it so that whoever had earned
    one keeps it, and only `out: 1`, a first good round, is still written) and the older `wetpaint:guard` (the
    guards' outfit). A look won in a drop is worn through the shop's own locker instead. Broken or hand-edited
    values are ignored.
  - **Opening the locker's shop (the owners' decision, not done):** add `live: true` to
    `../shop/catalog/wet-paint.js`, run `node e63334287a3deaa3/shop/tools/server-data.js` and commit both. That one
    line puts all 29 in the drops, shows the locker to every player who has got away or closed a case once (never
    before), and leaves only the uniform in the guards' row on `cast.html`. It does nothing visible until payments
    are on (`PAYMENTS.enabled` in `wallet.js`). The game being open to everyone does not open it. From then on never rename,
    reorder or remove an item.
  - **Tests:** `python3 -m http.server 8123` from the repo root, then
    `NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/locker.js` (or one part: `gate`, `data`, `fair`,
    `kept`, `museum`, `shop`, `layout`). `tests/walls.js` in the same folder walks jerkily from every part of the
    floor and checks that nobody ends inside a wall, outside the museum or stuck; run it after changing `move()` or
    the floor plan in `js/map.js`. `tests/round.js` beside it steps through a round by hand: every painting on offer
    can be sketched, guards chase and arrest, the lock can be picked and a full job carried out. Run it after any
    change to `js/heist.js`.
- `js/lineup.js` (`WP.lineup({ cast, words, pick, pickText, alt, fit })`) is the line-up both `cast.html` and
  `museummodels.html` use: everyone against the height chart, a card with the ten animations, drag to turn.
- **Poses on the round body** are in `js/figure.js`: `kneel`, `sit`, `reach`, `caught`, `sneak` and each character's
  `admire` (what they do in front of a painting) place the hands with `at(p, f, side, x, y, z)`, which bends the arm
  to reach a point given in metres on the drawn body (`CUT`, 124 cm; see above), because a belly is in the way of
  poses written for tall people.
- **Feet on the round body** are placed, not swung: a pose says where each foot is (`foot()`) and `update()` bends
  the legs to reach it, the knee included. `stride()` is the walk and the run: the length of a step follows from the
  speed, a foot on the floor moves back exactly as fast as the body goes forward, and it rolls from heel to toe.
  The run (December 2026) has a real run's shape: how the arms swing, the elbows fold and a foot trails, whips
  through and tips are small tables (`RUN`, read by `curve()`) measured from MotionKit's captured `runGame`, so the
  page doesn't load that engine. They change how a run looks, never how fast anybody goes or where a foot is planted.
  Standing, the feet stay where they are on the floor (`steps()`) while the body turns, and step round one at a time
  when it has turned too far; everybody shifts their weight and now and then does something small (`FIDGET`), the
  player too, so it gives nobody away. The body leans into starts, stops and turns from how its `root` is really
  moved (`feel()`), so nothing has to be passed in. A guard's or visitor's `gait` (`step`, `bounce`, `sway`,
  `twist`, `lean` and so on) is what makes one walk unlike another. The tall museum models keep the older swung legs
  (`locomote()`).
- **`js/figure.js` (`WP.Figure`) builds and animates a character from a description.**
  `Fig.create(def, { seed, anim })` returns
  `{ root, bones, height, walkSpeed, runSpeed, play(name, fade), update(dt), dispose() }`. One character is one
  `SkinnedMesh` (27 bones; the base body is about 5,300 triangles, a museum model about 7,000) plus the same
  geometry drawn again as an inverted-hull ink outline: 2 draw calls, one 1024 px canvas texture (`def.atlas` asks
  for a smaller one). Its bones are not in the scene: they are worked out in the figure's own space inside
  `update()`, so a figure you don't update costs only its place. The geometry is made in code from a small kit
  (`loft`, `ball`, `lathe`, `tube`, `shell`, `mirror`), so there are no model files. Metres, feet at the origin,
  facing +Z, +X is the character's left. Two kinds of body: `build.round` (the game's: `Fig.roundShape(round, t)`
  gives the outline of the two smoothed balls at any height, `Fig.roundDims` where the belly, head and join sit) and
  the tall kind with a torso profile, a neck and a separate head (the museum models). `build.arm.tilt` and `.hang`
  set how an arm rests (`Fig.armCurve`): the poses are written for arms that hang straight down, so `update()` takes
  that lean back out as an arm lifts, and on a round body keeps a raised arm leaning away from the head
  (`round.armClear`), halves how far the waist bends (`round.stiff`, so the ball doesn't crease) and bends the
  short, thick limbs over more of their length. Animations are pose functions, not clips: `Fig.ANIMS` is
  `idle, admire, walk, run, sneak, reach, kneel, sit, caught, cheer`; a character's `gait` (cadence, stride, sway,
  how the arms are carried) shapes them, and `walkSpeed`/`runSpeed` say what a `rate` of 1 means in metres a second:
  set `rate` to the real speed over that and feet don't slide. `Fig.forget(id)` frees a built character's geometry
  and texture (the base-body page calls it every time a slider moves; dispose its figures first).
- **`museummodels.html` with `js/museummodels.js` (`WP.MUSEUM_MODELS`, `WP.PAL`) is a saved set, not part of this
  game:** the first cast made for it, ten tall, tapered characters (visitors Odile, Barnaby, Mrs. Pell, Dex, Ingrid,
  Mr. Abara, Florian, Bram; guards Marlow and Pip), kept whole and working for another game; the six visitors in
  `js/sparecast.js` stand at the end of the row. The page is a line-up against the height chart; pick one for a
  museum-label card and buttons for its ten animations; drag to turn, arrow keys, digits and Esc on a keyboard. Each
  entry has a name, role, the card's words (`es` holds the Spanish), `build`, `face`, `paint` (functions that draw
  the clothes on the texture) and `extras` (hair, hats, glasses and props modelled with the kit). The base-body page
  links to it, and it links back; the museum's map screen links to all three character pages.
- **Not done yet, on purpose or not:** `kneel` on the round body is a squat (the legs are too short to go down on
  one knee); walkers still brush through each other for a moment now and then in a tight spot; nobody talks to
  anybody; there are no doors that open or close (every doorway is an open gap, the loading shutter included); frame
  rate has only been measured as script time in a software renderer, not on a real phone or school laptop; and the
  balance, solo and with friends, has been tried with scripted players only, never with real people. `WP.viewer` is
  exposed on the three character pages for tests (base body: `figs()`, `shape`, `set(key, value)`, `anim(name)`,
  `shown()`, renderer).

## Phones and interruptions (24 December 2026)

- **Small screens.** The rules for a low screen (520 px and less) need `orientation:landscape` too: the smallest phones
  held upright are as low, and got the sideways layout in 320 px. Keep that when you add one.
- **The stick** walks at any push inside its ring and runs only past 70 px (`RUNS_AT` in `js/museum.js`; the knob turns
  yellow): before, a full push was a run, and running is what guards hear. A thumb that lands near the edge of the glass
  has less room that way, so its push counts for more there, up to twice as much.
- **Alone on a phone** the crowd hides you from 2.65 m instead of 2.1 m (`inCrowd()` in `js/heist.js`), because a phone
  shows 32 visitors and not 58; online everybody has the same rule. On the first, mild level running twice brings a guard
  to look but does not make them all wary.
- **Leaving the page:** a round alone waits behind the map (`away()`), sound stops, and every key and thumb is let go. An
  online round goes on. If the phone took the graphics and has not given them back after six seconds of somebody looking,
  a card offers Reload (`#glost`).
- The notch: `--il` and `--ir` are read by `js/museum.js` (`view.in`), so marks at the edge stay clear of it.
- `tests/phone.js [upright|stick|notch|away|mild]` checks all of this; `PHONE=1 node tests/painters.js` plays rounds with a
  phone's crowd.
