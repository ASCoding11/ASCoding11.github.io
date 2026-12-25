# Slipstream

`e63334287a3deaa3/slipstream/` · [All notes](../../README.md)

Slipstream (Back Room), a 3D open-wheel racer with a 22-car grid (Three.js, Firebase Realtime Database rooms under
`rooms/ss-…`, same project and rules as Rumble Karts; invite links go through the home page as `#ss-<code>`). Bots
fill every free seat; in a party launch (party.js's room `p` + 6 characters, `isPartyRoom`/`partyRoom`) only the
people's cars race (`newRace` with `party`: they line up from the front of the grid, `race.seatCar` holds the car in
each seat and `race.cars` only the racing ones), nobody's car is handed to a bot when they leave (it leaves the race
with them), and the lobby line says "No bots in party games" in place of how many cars bots drive; the round in the
database is unchanged, so older pages in the room still read it; the host's browser drives them. Bot skill (`DIFF`:
Easy, Normal, Hard; online races use Hard) scales corner speed, and the bots' braking, boost and lines are tuned by
the `AI` constants: in clean air they brake later and keep the throttle in through corners, and in traffic, off line
or near the outside edge they drive more cautiously, which keeps crashes and cuts down. Bots get no extra engine
power; they have the same car as the player. Track limits: going off costs nothing but time (a small "Return to the
track" hint shows while off), and cutting a corner to gain time adds 2.5 s to the race time; each car's total
penalty seconds travel online in `pn`. Penalties are for the whole race only: lap times, Best, the fastest-lap award
and the leaderboard's fastest lap count every lap, cut or not, while the finishing order, the results table and the
course record use the race time with the penalties added (`raceTime`).

**Clean times:** next to those, the game keeps separate no-cutting bests: a lap is clean when no excursion in it
took a shortcut (in `judgeEx`, the car came back more than 1.5 m further round the lap than it drove while off, a
stricter test than the penalty's; brushes with the line, crawls after a spin and being pushed off don't count), and
it goes to the stat `clap:<track>`; a race in which every lap was clean also sets `crec:<track>:<laps>`. An
excursion still open at the line holds that lap's verdict until it is judged (`ex.hold`), and if the car is still
off as it crosses, the new lap starts dirty too. The lap toast says "clean" or "cut". leaderboard.js shows them as
the Clean lap and N-lap clean boards and only accepts a clean time that is no quicker than the same driver's
ordinary one.

**Slipstream ace:** whoever holds the fastest lap on the most tracks this season, 3 or more at once, wears a
"Slipstream ace" medal by their name across the Back Room, and the lap and record boards (in the game's Leaderboard
panel too) say who holds it; it moves as records fall and a new record season empties it (see miles.js, "earned",
and leaderboard.js `ace()`).

**Drive alone and ghost laps** (single player only): the menu's Single player section has **Practice vs bots** and
**Drive alone**, which is practice with nobody else on the track (`soloRun`: `newRace`'s party launch with just your
car, from pole; the tower and position read P1/1, and laps count for the leaderboards as in practice). In both, your
fastest lap on each track is kept on this device and drawn as a see-through car (`ghostMesh`: your team's car with
transparent copies of its materials, fading as you close in, a ring on the map) that drives that lap again from the
line on every lap; #ghud, under the lap box, shows its time, a live gap (your lap time minus when the ghost got as
far round the lap) and the track's fastest lap from the Leaderboards. A faster lap replaces it with a "NEW BEST LAP"
banner ("TRACK RECORD PACE" when it also beats the board's record). Laps with a reset (R) or a cut are never kept (a
lap whose cut is still being judged at the line waits for `judgeEx`). The ghost is never in `race.cars`, so
collisions, slipstream, DRS, timing, results, stats.js and elo.js never see it; online and quiz races have no ghost
and record nothing.

**Storage:** `ss:ghost:<track id>` = `{at, f:1, fp, t, x, z, p, n, d}` (save time, format, the track's shape
fingerprint `trackFp`, lap time, first sample in cm, sample count, base64 of 10 samples a second as four
little-endian int16s: dx cm, dz cm, heading ×10000, distance round the lap cm), about 9 KB a track; all ghosts
together are kept under 400,000 characters, the oldest dropped first. A ghost whose `fp` no longer matches the track
as built (a changed layout) is ignored and replaced by the next lap. `ss:ghostOn` is the Ghost car switch (menu,
practice lobby and the 👻 button in the race; on unless set to false). The record comes from one read of
`rooms/lb-all/players`, made when the practice lobby opens and at most every 10 minutes, checked by `leaderboard.js`
loaded with `data-lib` (`parse`, `collapse`, `trackRows`), or the in-game Leaderboard panel's data if it was opened;
other players' ghost laps are not shared, because the database rules have no place for them. In automated browsers
`window.__ss` adds `ghost`, `ghostOn`, `setGhost`, `solo` and `practiceLobby`.

**Grand Prix weekend and Championship** (`weekend.js`, single player only): two buttons under Single player.
`openWeekend` fetches the file the first time either is pressed (bump `GP_V` in `index.html` when it changes) and
hands it the game's internals; it answers as `GP`, and every hook in `index.html` is behind `if(race.gp)`, so
practice, Drive alone, online and quiz races load, run and draw none of it. *Qualifying:* you alone, two timed laps
after a rolling start, DRS open in every zone, a lap with a cut in it deleted (`lapCut`). The other 21 times come
from a real lap: `simLap` drives one bot round the circuit unseen at three skill levels, each driver's time is read
off that curve at their own skill plus a little for the day (`botTimes`; first to last is about 1.3 to 2.2% of the
lap). Skipping it, or ending it early, gives you the time a bot would set in your car; if your only laps were
deleted you start last. *Race:* the usual race and bots from that grid. Laps 3, 5, 10 or 15, bot level, qualifying,
tyres and rules are chosen on the setup screen and kept as `ss:gp` (`{laps, q, ty, ru, n}`). *Tyres and the pit
stop* (a switch; only in races of `TY_LAPS`, 10, laps or more): soft, medium and hard (`TY`: grip when new, and the
share of the race they last) change the car's grip through `c.tg`, which nothing else sets, so the car in every
other mode is untouched. Two different kinds must be used: no stop is +30 s at the flag, and a player who hasn't
stopped is brought in on the second to last lap unless they press stay out. P (or the PIT button, D-pad up) calls
the stop at the end of the lap, N (NEXT, D-pad left or right) picks the tyres. The pit lane is a real one on the
infield side of the start straight (`pitOf`): it leaves the road 330 m before the line, goes through a gap cut in
the barrier (`world.rails`, put back by `clear`) and past the garages `scenery.js` builds; circuits with no garages
(Monaco, Zandvoort, Abu Dhabi) have their boxes along the barrier. Cars in it are driven along that path at 80 km/h
with no contact, and a stop costs about 15 s. Bots plan theirs from the tyres they start on. *Rules* (a switch): the
lights go out after a random wait, moving before is +5 s (never on touch screens, where the car pulls away by
itself), a blue flag shows when you are about to be lapped and bots being lapped move over, a yellow flag shows for
a car nearly stopped ahead; ignoring a flag costs nothing. *Championship:* 5, 10 or all circuits (`calendar`),
25-18-15-12-10-8-6-4-2-1, ties settled by wins, then second places and so on, driver and team tables after each
round and a champion screen. A car that covered less than nine tenths of the winner's laps isn't classified and
scores nothing. Saved after qualifying and after every race as `ss:season` = `{f:1, at, id: [track ids], laps, diff,
ty, ru, seat, res: [{o: finishing order as 22 seats, n: how many were classified, f: fastest lap's seat, g: pole's
seat}], grid, times}`; points are always worked out from `res`, and a save that doesn't check out is ignored.
Leaving a race goes back to the standings and the round is run again. None of these races sets a leaderboard time, a
ghost or a rating (`counts()`, `ghostStep`); play time and Garage challenges count as in practice, except in
qualifying. Not modelled: safety car, fuel, weather, a point for the fastest lap. In automated browsers
`__ss.GP.test` has the parts.

**Leaving the app on a phone (December 2026):** in solo play, going out of the app opens the pause menu, so a call never costs
a game. Online play never pauses.

**Driving help** (`aid`, saved as `ss:aid`, all off to begin with, except the racing line on a first visit on a phone; switches in the menu and on the pause screen): *Racing line*, a coloured line ahead of the car, green, yellow where to lift, red where to
brake (`aidLine`, one mesh); *Brake help* slows the car to the speed the next corners allow and *Steering help*
pulls it toward the line (`aidInput`). The last two are for single player only and mark the car `aided`: its laps
and races set no leaderboard times and leave no ghost.

**Records and their season:** apart from the ghost laps above, the game saves no times of its own (Best in the HUD
and the lap toast's "personal best" are for the race being driven, and start again every race); its records live
only on the leaderboards, where stats.js keeps them under the current record season (`lap:<track>` in the game is
stored as `lap:s2:<track>`, and `clap:`, `rec:` and `crec:` the same way). Every lap and race record was reset for
everyone on 17 November 2026 (season 2), after the track fixes of 14 November and the gentler barrier touches made
older times unfair to compare; Elo and hours played were kept. Resetting them again is one number in stats.js and
one in leaderboard.js, with nothing to change in the game (see stats.js, "Record seasons"). A cut is judged about a
second after the car is back on the track; a car still off the track, or just back on, at the flag is judged there
and then (`judgeEx`), so a cut just before the line still costs 2.5 s. Each driver writes its own `players/<uid>`
node about 15 times a second while racing (the host's node also carries every bot in `bt`; other cars are carried
forward from their speed between updates) and every half second when nothing has changed. The host is whoever has been
in the room longest (`j`). A page that is itself cut off (no signal, or the phone locked) can tell: `Net.ok` is
the send time of its last write the server answered, and everyone else is judged as of then (`Net.asOf`), so it
doesn't take the others for gone, and
after more than 8 s away it comes back as the newest one (`lapse`, a new `j`), so the bots stay with whoever drives
them now. A host whose tab is hidden for 2 s hands the bots over the same way. Nothing else is saved:
settings (name, last room, seat, track, laps, difficulty, camera, mute, driving help, the Grand Prix setup) and the
championship under way stay in the browser under `ss:` keys. Offline, the finishing order puts whoever did more laps
first and only then compares race times (`order`, `finK`), and a lapped car's gap reads "+1 lap"; online it still
goes by time, as every page in the room must agree.

**Who is right about a result online.** The page that drives a car is right about its finish time, best lap and
penalty: `applySnap` takes them as they come, even over a time this page already had, and `recount` works out the
winner's time and the fastest lap again. This matters after a lost connection: a page that is cut off drives everyone
else's cars on by itself and makes up times for them, which the real ones then replace, in the table, the headline and
the podium too (`resultsAgain`). Once a driver has said they finished (`c.sure`), nobody takes that back: not the host,
not the bots' list, not the driver's own page opened again. Their node stops saying so when they reload or leave, so the
host passes finished results on in `fr` in its own node (`seat,fin,best,pen,uid,name`, joined by `|`, `Net.doneOf`), and
`alreadyHome` fills them in for whoever missed them. Pages from before `fr` ignore it. The rating and the cosmetics go
out once, by the final order (`settleResults`): at once when every driver's own time is in, otherwise after 3.5 s (a
lost signal only shows after 3), or when the signal is back; leaving the room, the lobby, the next race and closing or
reloading the page send them first, also in the second or two between the end of the race and the results screen
(`race.unsettled` is set in `endRace`; elo.js then rates the match on the next visit). A car that this page was driving
and that turns out to be somebody's carries on from where it stands (`snapHere`), as a ghost once it is quiet. While a page is cut off
from people who were still there it doesn't end the race by itself (`Net.away`, two minutes at most). Someone who has
already finished and then drops out keeps their car, name and time (`adoptOrphans` passes them over). A car taken over
part way round a lap gets no time for that lap (`c.part`), since nobody on the new page saw it start, and a car that
has been quiet for over 1.5 s can be driven through, by bots too.

**Joining or reloading during a race** goes straight to the race, to watch until the next one (`afterJoin`; a bot has the
car of someone who reloads). The round can come in while the page is still joining, so the lobby is only shown when no
race is on; it used to be put over the running race and stay there. A party race has no bots, so there it goes the other
way: a car leaves the track with its driver, and `onPlayerNode` puts it back (`race.gone`) when they come in again and
start over. The page that came in later was never told who left before it, so four seconds after the start
`dropMissing` takes away the cars whose drivers aren't in the room.

**Track building (`buildTrack`, `buildWorld`):** every circuit is flat and built from its points: `roundCorners`
eases any bend tighter than `MIN_R` (14 m) and runs until none is left (Monaco's hairpin needs about 2,000 passes;
with the old 400-pass limit it kept a 2.5 m cusp where the inside kerb folded onto the road and bots stuck, so
Monaco laps are now several seconds quicker than times set before); barriers sit `WALL` from the centre line, pulled
in where another stretch of road runs close and, on the inside of a tight corner, to at most 0.72 of the corner's
radius, so they never double back on themselves; everything beyond the barriers is only placed where its whole
footprint clears them (see Scenery below), and floodlight masts never stand beside another stretch of road. In
automated browsers only (`navigator.webdriver`), `window.__ss` exposes the race code so a test can run bots-only
races and time laps (`auto` lets a bot drive the player's car), plus `world` and `snap()` for checking scenery from
above.

**Graphics:** colours written as `#rrggbb` go through `lin()` before they reach a material or a vertex colour
(three.js r128 lights in linear light, and without it red paint came out salmon). The sky is one 1024 × 512 picture
per circuit drawn in code (`skyTex`: gradient, sun or moon with its glow, clouds, stars at night) on a dome that
follows the camera; the fog and background use the circuit's `fog` colour so far hills fade into the horizon. The
ground plane is cut into squares and drawn with a small polygon offset, because as two huge triangles it could hide
the road lying 5 cm above it on graphics cards with coarse depth. r128 mixes fog in after the tone mapping, so the
fog is given the `fog` colour as it ends up on screen (`onScreen`). Shadows fall away from the sun
(`world.shadowDir`); each car's shadow has the car's shape and is moved the same way in `syncCarMeshes`.

**Scenery** (December 2026; `scenery.js` is the toolkit, `places.js` the places, both loaded after `../carkit.js`):
every circuit has its own surroundings: sky and light (`look`), hills or mountains
(`land`), sea, river or lake (`water`), a city, landmarks and trees. `buildWorld` makes the road, barriers, fence
and masts, then calls `SlipstreamScenery.build`. In `places.js`, `mark(...)` is a landmark drawn in code (shapes in
the spirit of a place, with no real names or logos) and `P[<track id>]` is a circuit; `K.ahead` puts things in view
of the grid, and `views`, `vista` and `fill` put a landmark with a small district at the end of every long straight
and in the empty spots inside the lap. A new track with no entry gets `P.other`. Everything random comes from the
track's id, so everyone in a room sees the same place, and nothing in either file is read by the physics, the bots,
the timing or anything sent online. *Cost:* buildings, landmarks and stands are a few merged meshes cut into squares
of the map, and trees are instanced in the same squares, so what is behind the camera is skipped; trees away from
the road use simple shapes; shadows (or, at night, the pools of light) are one picture over the ground. A lap
averages about 135 to 175 draw calls with the cars. Touch screens, and computers where `../autores.js` has had to
lower the resolution to .7 or less, get fewer trees and fans and no window reflections, and half the trees are
dropped during a race if it falls to .6. Materials are kept from one track to the next (`shared`, which
`disposeWorld` leaves alone) so the shaders are only built once. The TV cameras ask `world.scn.solid` and
`world.scn.sees` for a spot with a clear view of the car.

**Loading in slices (December 2026):** the menu used to wait for the first circuit, one long freeze on a phone. Now the menu
shows first and everything of a circuit is made behind it, a few milliseconds a picture: `newCircuit` is a generator (the
parts every circuit shares, `makeParts`; the track; the world; then `warm`) that `moreCircuit(ms)` runs from `frame()`.
`buildTrack`, `buildWorld` and everything in `scenery.js` and `places.js` that takes long are generators too: when you add
something slow there, `yield` after it, and paint canvases with `ink` before the `yield` (a canvas only notes what is drawn
and paints it when it is read, so without it all of it lands in one later picture). Start or Go to qualifying pressed early
says "Getting the circuit ready…" and the race starts by itself (`whenReady`, `onCircuit`); weekend.js waits with
`G.onTrack` (the numbers) or `G.onCircuit` (the picture too). `setTrack` still does all of it at once, for whatever can't wait
(online, joining a race that is running). While a circuit is being made the race code has no `T` to drive on: nothing may
read the track before `whenReady` has run.
*Warming up:* the first time a shape or a paint is drawn the browser sends it to the graphics chip and prepares its shader,
which for a whole circuit was a freeze of seconds. `warm` draws each one once into the corner of the picture behind the menu, a
few at a time, and asks between pictures (`fenceSync`, `behind`) whether the chip is done instead of waiting for it. The
cars are warmed up beside the building (`warmCars`). In a hurry (`hurry`) it is left out.

**Same speed on a slow screen (December 2026):** `frame()` used to count at most 0.05 s a picture, so a phone drawing fewer
than 20 a second raced in slow motion, online too. Now it counts up to 0.25 s, still driven in steps of 1/120 s (`stepAll`);
only after a gap of more than 0.6 s (a phone call, another tab) does it count one short step. Anything that eases a bit
each step goes through `share(part,dt)`, which is exact at 1/120 s, so races are the same to the last digit as before. A
paused race on your own is drawn once and then stands still, and a hidden page makes no sound.

**Cars** (redesigned December 2026) come from `MK.racer` in `../carkit.js` (the page loads `../modelkit.js` and
`../carkit.js` after `../autores.js`) and are built for few draw calls: the body is one mesh (`CAR_GEO.body`, about
7,000 triangles, 2,850 on touch screens), painted through vertex colours by `paintGeo`, which makes one geometry per
team and car number that all share the same points and gives each part its own shine (`SHINE`: lacquer, bare carbon,
matt); each wheel is one mesh; every body uses the one `MAT.paint` material and every wheel `MAT.wheel`. On
computers both are `MK.mat` standard materials with soft reflections of the circuit's sky (`carEnv`, floodlights at
night); on touch screens they stay the plain Phong and Lambert ones with no reflections. `lodCar` swaps a car more
than about 45 m away (on touch screens every car but yours) to the simple body and wheels, except
for cars dressed by the Garage. The car's size on the road, its hitbox and its handling are unchanged. A car is
about 10 draw calls (it was 21), so a full grid in view went from about 650 to about 420. The helmet, rear light,
boost flame, DRS flap and steering wheel stay separate meshes because the game moves or recolours them.
*On a phone* the other 21 cars are drawn together (December 2026; `packOn`, `makePack`, `packCars`): one instanced mesh for
all the bodies, one for each corner's wheels, and so on, with each car's place and colours as numbers beside the shape. A
grid is about 90 draw calls instead of 310 and looks the same. Such a car still has its own `c.mesh`, but only as places to
read (`blank`: no shapes or paints of its own), so a new part of a car has to go into `packCars` as well as `makeCarMesh`.
Your own car, a car dressed by the Garage (`single`) and every car on a computer still use a mesh for each car.

**Dust, smoke and sparks** (`fxCar`, `fxStep`) are one pool of points in one draw call (520 on computers, 260 on
touch screens): dust on grass and gravel, wheelspin smoke when pulling away, a wisp under heavy braking, sparks at
the start of a boost or over a kerb at speed, only for cars within 150 m of the camera. They only read the car's
state, use their own random numbers (so the bots' are untouched), and nothing about them is sent online; none of
this changes the driving, the tracks or the timing.

**Turkey Week** (`../events.js`, November 15 to 26, 2026): every car carries a pilgrim hat on its roll hoop: one
shared hat geometry and material from `events.js` (`tkHat`), one extra draw call each. The game reads the one Turkey
Week switch on the Back Room page (see `events.js` below) once, when it loads (off means no hats are made); it has
no button of its own.

**Cosmetics (not public yet, `garage.js`):** the page loads `../captains.js` and `../wallet.js`, then `../cosmetics.js`
once the page is up (`cosFetch`, so it doesn't hold up the menu), and fetches `garage.js` (handing it the game's internals: `COS`; every hook in `index.html` is `if(COS)`) only when
something needs it: this player may see the Garage (`garageOn`: the cosmetics switch, see `cosmetics.js` below, or
`?cosmetics=1` on localhost; or the account signed in is one of the site's captains, see `captains.js` below), or
another driver in the room wears something, in which case the file only dresses that car (no Garage button, nothing
of this player's own read, worn or sent, plain bots). For everyone else nothing is fetched, sent or drawn and the
game is as before.

**For a captain, while the shop is off** (`FREE` in `garage.js`), every item is free to wear, what is worn is saved
by the game itself as `ss:kit` (`{slot: item id}`, not the shop's locker), nothing is bought or earned, and the
sponsor challenges are neither counted nor shown; a captain's answer arrives a moment after the page loads and goes
away on sign-out (`cosSync`, `access()`), and a look saved by anyone who may not see the Garage is left alone and
not worn.

**To open it to everyone, flip the one cosmetics switch (`ENABLED` in `cosmetics.js`).** With the Garage on, the
menu gets a **Garage** button in the corner of the menu card beside the logo (so nothing else moves when it
appears): a screen with a turning car (drawn by the game's own renderer in place of the demo race) and six tabs,
Sponsor, Sticker, Livery, Helmet, Effects and Extras. *Sticker:* the player's own sponsor text (up to 16 letters,
digits, spaces and `' & ! . -`; it must pass `NameFilter.isBad`, and a refused text leaves the old sticker on), four
letterings, five shapes, two of twelve colours, and which of the five slots it goes on (nose, sidepods, rear wing,
engine cover, helmet); saved as `ss:sticker`. *Sponsor:* nineteen made-up sponsors (`SPONSORS`: a colour pair, a
mark drawn in code, a wordmark, two or three challenges; the last four, Polly's Crackers, Fancy Pants Dry Cleaning,
Dust Bunny Robot Vacuums and Foam Finger Sports Drinks, came with the second wave in November 2026). Signing is free
and puts the sponsor's sticker on every slot the custom sticker doesn't use; challenge progress (`ss:spons`) counts
only in races the player drives (practice or online) and only for the sponsor signed at the time, and finishing them
all grants that sponsor's livery (`BackRoomCosmetics.grant`). Sponsors, liveries, helmets, boost and slipstream
effects, tyre smoke colours and two podium celebrations are catalogue items (`GAME_ITEMS` in `cosmetics.js`: sold in
packs, free, or earned) worn through `BackRoomCosmetics.equip`; the Garage tries an item on the turning car before
it is bought, and buys the pack it comes in. `garage.js` knows each by a short key (`lv-flames`) tied to the
catalogue's slot and number in `NAMES`, so add new ones at the end of their slot in both places. *How it is drawn:*
nothing is added to a car, only geometry and materials are swapped, so a car is the same number of draw calls. One
shared atlas (2048 × 1024; half that on touch screens) holds every sticker (256 × 64) and livery (256 × 128: the
side view over the top view) in the race; sticker panels are thin skins cut from the body's own curves (`MK.patch`
on `CAR_GEO.rings`), so they bend with the paint instead of floating over it, merged into the body mesh (seven) and
the DRS flap (one, flat), about 330 triangles at most; a helmet design is its own 256 × 128 picture; effects go into
the existing pool of points. *Team colours:* a livery repaints only the panels `CAR_GEO` marks with colour slot 4
(nose, tub, sidepods, engine cover; slot 4 is painted the team colour exactly as slot 0 when nothing is worn); the
airbox, fin, mirrors, both wings and the endplates always stay in the team's two colours, and the name tags, tower
and map are untouched. Bots carry one sponsor's sticker per team (picked from the track and the round number among
the first fifteen sponsors only, so every browser agrees, pages from before the second wave included) and never a
livery. The second wave also added twelve design liveries (livery numbers 24 to 35: Home Jersey, Varsity, Courtside,
Pitch, Ice Rink, Centre Court, Black Sails, Ship's Hull, Pinstripe Suit, Tuxedo, Circuit Board, Robot Plating; the
new sponsors' liveries are 36 to 39, and `cosmetics.js` marks a livery as earned only when it is a sponsor's), seven
helmets (Eye Patch, Bandana, Gridiron, Baseball, Football, Pinstripe, Robot), three effects (Coin Shower, Sea Spray,
Data Stream) and two podiums (Ticker Tape, Balloons). *Online:* the look travels in the player's own node as `cs`,
one string of at most 64 characters (`1~sponsor~livery~helmet~effect~smoke~font.badge.colour.colour.slots~text`,
each item's number within its slot in the catalogue), always in the lobby and about every two seconds while racing
(readers keep the last one); pages from before ignore it. `readWire` checks the whole string against one pattern,
each number against the catalogue and its slot, and the text for length, characters and the name filter before
anything is drawn; nothing checks that the sender owns what it wears (like every other stat). Podium celebrations
are only seen by the player. Not built: number fonts. Looks only: nothing in `garage.js` is read by the physics, the
bots, the collisions or the timing. It has Spanish (`slipstream/es.js`, through `../lang.js`; the timing tower, lap
box and dash are marked `data-noi18n` and translated with `T()` in the page, and the menu and pause screen have the
EN | ES switch).

**Quiz mode is gone.** Quizstream, the class quiz version, was this game opened with `?quiz=1`; it was deleted in December 2026
(see [Archived games](archived-games.md)). Its hooks (`if(QUIZ)`, `QUIZ_ON`, both constants that are never true) are still in
`index.html` and do nothing; its track, its cars and its files are gone.

**Controllers** (`PAD`, through [controls.js](../site/controls.md)): the left stick steers, RT and LT are throttle and brake as far as
they are pressed (`PAD.value`), A boost, X or RB DRS, Y camera, View back onto the track, D-pad up the pit stop, D-pad sideways the next
tyres (or, once you have finished, the next car to watch). `kn(id)` gives what to press on whatever the player is using, and the race
hints use it (weekend.js too, as `G.kn`).

**Phones (December 2026):** `#hud` is inset by the notch and the home bar, so everything in it is placed from the safe area; `--low` lets the
touch buttons sit close above the home bar. The road has `touch-action: none`, so two fingers never zoom the page. Nothing sits in the middle of the screen in a race but the start lights and the notes. Upright, the
speed panel is small and sits above the steering pad (it used to cover your own car) and the lights are beside the map.
Sideways, the tower shows the first four and you, the ghost's time is under it, the map ends above BRAKE and the first hint is at the bottom edge. The controls lists have a
touch copy (`.keys.tk`), and Start race (`#readyRow`) stays at the bottom of the practice lobby.

**Upright phones and the brake light (December 2026):** an upright phone used to lose the road at every corner, and your own
car took more than half the width. On touch screens taller than they are wide (`tallView`, 0 to 1) the driving cameras are
wider and a little further back, and look round toward where the road goes (`bendAhead`). BRAKE on a touch screen has a yellow
ring as a corner comes near and turns red when it is time (`cueBrake`, the same speeds as the racing line); a player who sees
everything a quarter of a second late and only brakes on red gets round clean. Somebody's very first visit on a phone starts with
the racing line switched on (no `ss:` key saved yet); everybody else keeps what they had. Notes sit in the sky (upright) or above the
steering pad (sideways), never on your car, and the sideways speed panel is smaller. All of that CSS hangs on `body.own`, which
is always on. Computers keep their camera and layout.

**On every screen:** the car's body leans on its wheels (`carLean`, `mesh.sprung`: worked out from how speed and heading change, for
every car, only the picture), an arrow by your position shows a place won or lost (`posNews`), and the results open at your own row.

**Tests:** `node _tests/run.mjs slipstream` (`_tests/games/slipstream.mjs`), which also puts two players in a room.
How fast it loads and runs on a slow phone, and the limits it has to stay under: [phone-speed.md](../site/phone-speed.md).

**Reduced motion (December 2026):** when the device asks for less movement (`prefers-reduced-motion`), the camera doesn't shake, its distance doesn't change with a slipstream boost, the view stays one width at any speed (72 degrees, before the cockpit and tall-screen extras) and the Grand Prix flag icon doesn't wave (`CALM` in `index.html`; drawing only, read once when the page opens). Everyone else sees the game exactly as before.
