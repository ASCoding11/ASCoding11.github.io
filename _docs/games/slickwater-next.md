# Grand Burglary: next session starts here (28 December 2026)

**Work stopped on 28 December 2026: read [slickwater-stopped.md](slickwater-stopped.md) first.**

For a session that has only this repository. The longer notes are `_docs/games/slickwater-handoff.md` (what is left in the
city, versions to raise, traps) and `slickwater.md` (the game, its owners' rules). The game lies in
`e63334287a3deaa3/slickwater/`; paths below start there.

- Branch: `claude/ecstatic-allen-1pgd6h`, pull request 1191, which goes into `claude/peaceful-cori-5rai6h` (pull request 980), not into `main`.
- That session had a real browser (Chromium with software drawing, no graphics card). It played the missions, ran the checks below and
  mended what they showed. Pull request 1191 lists the changes.

- **On a phone, before it is on the site:** Cloudflare puts every push of the branch at `https://claude-ecstatic-allen-1pgd6h.ascoding11-github-io.pages.dev`. Open the admin page at that address (not on
  ascoding11.com: the preview flag and the save belong to one address), unlock it and press Grand Burglary (preview). Loaded from there on 25 December into the first mission without an error. Its scripts come as
  6.9 MB there (Cloudflare packs less tightly than `gzip -9`, 5.9), half of them the landmarks.

- `main` was last merged in on 28 December, 01:00 (UTC). Phones: an owner has put every phone test off until later (all games together), so only computer sizes are tested now. The phone code and its tests stay.

## New since the evening of 25 December

- **The Duchess reads from behind (28 December).** Her name runs across the black panel between the tail lamps (`tools/cars/kinds/hero.mjs`), and her rear plate stands 5 mm further out (`plates.off`), because the boot bulges 5.6 mm past the plate's middle and cut its top edge off. Changing a car file means bumping `C.version` in `js/cars.js`, or returning players keep the old one. `tests/cars.html` (the turntable) needs the loader's queue started with `RP.sys.rest()`.
- **Street name and next turn (28 December).** They share one spot above the map, so the one that goes has no fade (`game.css`, `#way`/`#here`); `tests/turn-box.js` checks it.
- **Knocked-off cyclists and falling bikes (28 December).** `V.topple(v, side)` in `js/vehicles.js` tips any riderless two-wheeler over (`v.fallen` 1 or -1, its lean kept in `v.lay`; the soft shade on the road is part of the bike's clear parts, so the vertex shader in `js/cars.js` lays it flat again once the bike leans more than about 20 degrees); a hard enough bump does it to parked ones too, and `V.enter` stands it up. A courier who is hit (`off(r, 'hit')` in `js/couriers.js`) flies to the side they were pushed to, with the bike's own speed. A robbed courier's bike stays upright. Check: `tests/knocked-off.js`. The collision box keeps its standing height while the bike lies down. The fall starts from the saddle: `P.down(m, vx, vz, lie, from)` calls `from(actor)` just before the body goes limp, and `RP.Saddle.sit(v, actor)` puts that actor on the bike in the riding pose with the helmet on. Until they are clear, the bike's own box doesn't push them (`rag.skip`), and `asIs: true` in `RP.Peds.add` leaves the clothes in the outfit's own colours, as they were on the saddle (without it the street picks a dye and the colour jumped at the hit). `RP.Crowd.ask(n)` asks for a rider's body in the crowd's drawing before it is needed: the street swaps in somebody else for a body that isn't drawn yet, and then the person on the ground was not the one who rode.
- **Parcel trailers give way (28 December).** A car that ran into one used to stop dead, as at a wall, and lost about 25 of its health while the rider pedalled on. Now `b.onCar` on the trailer's box (`knock` in `js/parcels.js`) shares the speed by weight (75 kg, 190 with the bike): the trailer rolls off, spins or falls over (`loose`), the rider comes off and the car keeps most of its speed. A push under 2.5 m/s only rolls it away. Once it lies down its box is flat and moved off its centre, so ask `RP.Parcels.spot(o, e)` where one is, never `o.x, o.z`. Drivers (`gather` in `js/traffic.js`) and delivery riders (`ahead` in `js/couriers.js`) see a loose one and stop short or go round. A trailer still on its bike is not in that list: the gap drivers keep behind the bike covers it. Check: `tests/parcels.js`, `PART=1` for the hits and `PART=3` for the lane (Low, about two minutes). In `PART=3` the camera has to be held at the trailer, because one out of view for 8 seconds is taken away.
- **Street people are built when they come near and thrown away when they leave (28 December).** There used to be a list of up to 16 spare bodies to use again, but it never matched one (`_k` on the actor is also the blend number in `js/chars.js`), so it only held memory. It is gone. Building them costs little: in a two-minute walk on Medium 8 people were built, 5.7 ms together, 1 ms the slowest.
- **Tree trunks thin out like posts (28 December).** The camera lets thin things pass instead of jumping forward, so whatever stands between it and you must turn see-through by itself: `inTheWay` in `js/city/pool.js`. Leaves, benches and lamp posts did, bark did not, and a thick trunk hid you whole. People have their own rule in `js/through.js`.
- **Wet streets at night (28 December).** What makes rain at night is the light lying on the road, not the drops. `js/night.js` draws a mirror streak under every street lamp, signal, car light and lit shop front (`shine(y, walk)`;
  shop fronts come from `S.mirror(t)` in `js/city/shopfront.js`, 16 numbers a shop: ground, ink, second colour, style), and `js/city/ground.js` mixes it in by how wet and how flat the ground is, at night only. Sidewalks get a
  weaker one, and none on Low. Rain drops are bright only near a lamp (`js/weather.js`), and the sky under thick cloud is a blue grey, never black. Cars throw mist from the back wheels above 12 mph (`mist` in `js/skids.js`,
  `RP.FX.mist`: soft round blobs, tile 0, lit by day and adding at night; the smoke puff, tile 2, looked like cotton balls) and their tyres hiss (`o.wet` in `js/motor.js`, which also turns the dry tyre sound down). All of it goes by `RP.Weather.wet`, so it stops as the road dries. Nobody has
  heard the hiss: the numbers are right, the sound is not judged. What it costs, drawn by software at Medium in the rain at night: at Times Square
  the shine takes 90 ms of 833 (37 of 731 before the shops were in it), on a street with few shops 29 of 838 (32 before); on a dry night nothing. In a test, set `RP.CityLight.now = true` around a drawn step, or the lamps are only filled in every 30th picture.
- **Rooms, looked at one by one (27 December).** Museum and cathedral did not build on High (a picture named 2048 was 1024). The light baked into every room had blotches on narrow faces and wide panels: `tools/rooms/even.py` took them
  out of all 53 packs, once; **never run it on a packed room again** (a room baked anew has it done by `bake.py`). Chrome, brass, paint and the shiny floors showed a mosaic, which was the relief pictures' own packing: they are kept
  without loss now (`relief` in `surfs.py`, `smooth.py`). The veil on a shop's front window goes while you are inside (`uVeil` in `js/rooms.js`). The plainest nine were built again with more
  in them (28 December): precinct, records, tower, the flat on the park, bookshop, laundry, the law firm's lobby, gallery and seaport; the pieces are in `tools/rooms/dress.py` (portraits, notice boards, flags,
  typewriters, papers, umbrellas, wall panels, rails). `node tests/rooms-check.js <ids>` (no ids: only the
  garage) now asks the right questions of every kind of room: rooms inside a landmark fold its front away, some have no street door, some stand up a stoop. It walks every
  street door, floods the floor from there, and says BAD (and ends with code 1) when a place cannot be reached or a player could walk out through a wall or fall through a gap in the floor. "did not come in" only
  means the machine was busy: run that room again alone. The Arch's walls give way only while the player is in it, so the check puts a stand-in there first. An everyday shop's id has a number (`tavern0`), its pack has none.
- **Walls you could walk through**: beside the towers of the church and the cathedral, at the museum's staff passage, and beside the four stairs and along the shop fronts upstairs in the
  Oculus. The picture had a wall there, the collision boxes did not. Fixed in the packs and in `tools/rooms/rooms/*.py`, so a new bake keeps them. `R.wall()` adds its own boxes; a
  recess or an arch made of loose pieces needs `R.solid()`.
- **A floor that was drawn but not solid**: the doorway at the foot of the station's exit stairs (a drop of 1.1 m onto the track bed). `R.poly()` only draws; a floor needs `R.solid()` too.
- **The Oculus upstairs**: the four stairs stopped under the gallery's slab and the gallery had no solid floor. The slab is open over the stairs now and you can walk the gallery on both sides.
- **A room with stairs must list them** (`flights` in `js/rooms/<id>.js`): the route finder knows only the ground floor otherwise. With the redrawn stairs of the Oculus nobody found a way between the balconies and the floor until the four flights were listed. The subway's and the jeweller's stairs are listed since then too.
- **Narrow ways indoors** (`narrow()` in `js/inside.js`): the route finder works in squares of 25 cm, so a gap a person just fits through (the jeweller's way behind the counters, 76 cm) could fall between two squares and counted as shut. Two parts of a floor that only such a gap joins are now joined by the shortest row of squares with 32.5 cm free on each side (a person is 32 cm to each side).
- **`rooms-check` proves the ways**: it asks the route finder for a way to every place in the room and to every floor (`nobody can follow you to: ...`), and it starts the pavement from every door and every shutter in any of the room's fronts.
- **It also stands where each prompt can be used**: every "Press E" in the room needs floor within its own reach (`r` of `RP.Use.add`), on its own height.
- **City Patrol comes in after you** (`indoors` and `walk` in `js/police.js`, the doors in `js/inside.js`): two in three officers go to where you were last seen in the room, then look at other places in it; the third stays on the pavement. They used to stop at the shut door for ever. `node tests/play.js tests/police-inside.js` (Low, 130 s) stands behind four counters and waits for one.
- **A thing to steal is only taken from within 1.2 m of its point** (`js/rooms/rob.js`), so the point has to be floor somebody can stand on. The brownstone's silver was not: its point is now at the free dining-room end of the sideboard. `tests/rooms-home.js` walks there from the hall and takes it. In `rooms-check`, people (and the bed somebody lies in) count as reached within 2.2 m, a figure of its own and not the game's; sloped steps are not counted as floors; the subway is checked with the turnstile paid.
- **The pavement in front of a room's door stays free** because `assets/rooms/spots.json` is fetched in the `load` of the `rooms` system. In `init` it sometimes came after the first tiles, and then the jeweller had a menu board standing in its doorway.
- **`rooms-check` had never really looked at the station, the pier and the subway**: the pier's piece of city lies further out than the test loaded (`reach` 220 there), the subway has no place of its own until the game puts it under a street (the test puts it under the deli's), and the station waits for its mission. The subway's walk starts at its place `front`, where the game puts you too; the seats in the train aren't walked to, because the train is only there while it runs. The station's `cam` is a camera's place and no one walks there either.
- **Shut shutters and lift doors are one drawing** (`joined()` in `js/rooms.js`): the auction's slats went from 45 draw calls to 39. They split into slats again as soon as one moves.
- **The Oculus' floor** is slabs of pale marble now, not a white speckle. **Signs whose words ran over their border** (about a dozen, in eight rooms) are drawn again: `sign()` in `stuff.py` keeps words inside the border, and
  `tools/rooms/repaint.py` swaps a sign in a packed room without lighting it again.
- **Baking a room in a cloud session works.** `python3 -m venv` somewhere outside the repo, then pip: numpy scipy shapely mapbox_earcut trimesh embreex meshoptimizer pillow fonttools brotli. The fonts for signs come from npm
  (`@fontsource/<name>`, turned into `.ttf` with fonttools; `tools/rooms/README.md` lists them) and go into `$ROOMS/fonts`. Then `ROOMS=<work folder> python bake.py <room> --quick`, about two minutes; without `--quick` for the
  one you keep. Rooms that use scanned props also need those props' `.npz`, which are not in the repo: only rooms without them (arch, bakery, buttons, church, clock, grocer, library, oculus, pharmacy, slice, subway, tavern, vinyl)
  can be built again as they are. Try it in a copy of the folder, never over the pack a test is reading.
- **The clock room's names** no longer run into each other, and **the museum's guards** are drawn first when the crowd is full.
- **The save test** (`_tests`, "nothing is saved") now fails when a save is lost; before, it could not.
- **Any scene can be skipped** with Space (Skip on a phone): a plain slide with two or three lines, Space again goes on (`js/story/skip.js`; the lines with a `!` in `js/story/lines/*.js`; Settings > Story scenes > Short version
  shows the slide by itself). `tests/skip-check.js` compares each scene watched and skipped, `SKIP=1 node tests/story-play.js <mission> 0` plays a mission with all of them skipped.
- **Moves:** joints that snapped are evened out when clips are unpacked (`js/anim.js`), people lean into a start (`st.want` in `js/chars.js`), Mara sprints. `tests/strip.js`, `moves.js` and `acts.js` make film strips. Nobody has seen them move on a real graphics card.
- **Out of breath:** a sprint until the ring is empty leaves the player hands on knees after half a second of standing still,
  with fists or a pistol (the pistol arm hangs), until the breath is back or they move (`breathless` in `js/player.js`, clips
  `breathe` and `breatheGun`, `tests/puff-check.js`). Not with a long gun, while sneaking or in a scene.
- **Young people's walk** is now the capture `walkGame`, springy with soft knees (`tools/people/roles.txt`, `character: young`).
  The captured `diveRoll` was filmed beside the player's roll and left out: it ends sideways in a crouch, ours ends standing.
- **Old people walk at 0.9 to 1.1 m/s** (`aged` in `js/peds.js`; 1.2 on a crossing), the pace their own walk was made for. At everyone
  else's pace its short steps looked like hurrying. Whoever walks with one of them goes at their pace.
- **Fists and feet hit people in the street.** `RP.Combat.melee` left out everybody of the team `civ`, so a punch went through every
  passer-by, although cars and bullets hit them. Now a blow without a blade (`opts.street`, set in `startMelee`) reaches them too: the first two
  make them flinch and run, the third puts them down (`hurt` in `js/peds.js`, which also reports the crime, so `stepMelee` doesn't). An enemy
  in reach always comes first, people a job or a shop put there (`keep`) and people already down are left alone, a knife never touches a
  passer-by, and beside a locked parked car the blow is for its window unless somebody is more straight ahead. Test: `tests/punch.js`.
- **Try again and Continue** give both thieves back what they had at the checkpoint (`cp.two`), and nobody is left standing there. `tests/pockets-check.js`.
- **Nobody talks behind a black screen** while a room is still loading (`K.black` in `js/story/kit.js`).
- **The far crowd** broke and was switched off for good when somebody pressed New game while it was still being prepared (`H.seen` in `js/through.js`).
- **Streets are full when you arrive.** When a game began, after Try again or a job from the list, people and cars were put round the place you came *from*: Times Square at night had 4 people in front of you, now 48 to 66. The new
  place is the centre before anything starts (`begin` in `js/main.js`), and `Peds.arrive` and `Traffic.arrive` fill it while the picture is dark. `tests/arrive-check.js`. They fill it once more after the job has put you
  in your place (`arrive` in `js/main.js`): a new game ends its journey 40 m from the car you then sit in.
- **Try again hung** when the job sent you on at once (Lost Property, the apartment): the first journey said it was done while the second had only begun, so nobody fetched the second place. Only the last journey ends the wait
  now (`trips` in `Game.go`). `tests/pockets-check.js`.
- **The cars in the pound, Bastion's yard and back yards are the city's own** (`Lot.car` in `js/sets/kit.js` hands them to `RP.Parked.stand`): the same shapes as at the kerb, and you can take, push and shoot them. The crude
  ones built in `js/sets/models.js` are gone but for the tow lorry, the boat and the cart. The first thing a new player sees is that pound. The city's trees are kept out of it (`clear` in `js/sets/pound.js`).
- **Hedges, bushes and trees that belong to a building have leaves.** 2,400 hedges, 650 bushes and 60 trees on about 600 buildings were plain green boxes and lumps. `k.box`, `k.shrub`, `V.slab` and a closed `k.lathe` in a look
  with `leaf: 1` now plant the streets' own hedge and bushes instead, `k.tree(kind, x, y, z, height)` a real tree, both with the building's close work and gone with it (`K.leaves` and `plant` in `js/city/landmarks.js`).
  The inside of a clipped hedge shone pale between its leaves, on Park Avenue too: it is bark to the shader now (`js/city/medians.js`). Still lumps: the terraces high up on the Spiral, the court of VIA 57, Liberty Island (all only seen from far off).
- **Brick, tar and planks on a wall that is only striped (`bay: 0`) no longer smear sideways.** 45 looks have no window rhythm, so nothing repeats across, and the wall's surface picture was stretched over the whole wall with it.
  It runs in metres now (`K.wall` in `js/city/landmarks.js`). Looked at: London Terrace, E 29th St, Union Square South.
- **The title of a job** goes under the goal's plate and not over the map in low windows (`under` in `js/hud.js`, `tests/title-check.js`). **Guards** have a heavier walk of their own.
- **Slow Tail:** parked right on the mark, the van could stop just out of earshot and the meter never began.
- **Hair and faces.** Dark hair takes light from the sun and the sky instead of going flat black, and the hairline ends in fine hairs (`OWNLIT`, `furOf`, `strandsOf`, `scalpOf` in `js/chars.js`). On all 77 people the head picture
  was smeared between cheek and ear on one side, often with pink, orange or green in it. `tools/people/cheeks.py` lays the clean side over it, in colour and relief, straight in the GLBs. It is the last step: run it after
  `build.py` and `pack.mjs`, or a rebuilt body has the smear back. A mended file is marked and skipped the next time. The same script clears the dark smudge past the brow ends (`temple`). `tools/people/tails.py` then seats the 9 ponytails and 2 buns, which hung 1 to 2 cm off the head (bobs and long hair are left as they are); run it last, after `cheeks.py`, on any body built anew. It measures the gap in the finished file and marks what it has done.
  `tools/people/jacket.py` evens Mara's leather jacket (it had tan worn patches that read as dirt) to one brown; it comes after `tails.py`, once, and marks the file too. Raise `VERSION` in `js/chars.js` after any of these.
- **The first hour, played by someone who had never seen the game** (28 December). What that found and what was done:
  the pound's gate also shuts when you drive off before the scene says so (`go` in `js/story/m01.js`); a mission can turn you to what it is about with `K.toward(at)`, and a mission's car clears the parked
  cars round it as well as the traffic (`room` in `js/story/kit.js`); after an arrest or a bad fall you are put on a pavement with nothing over or round you (`Game.putDown` in `js/main.js`; the 9th precinct lets you out on E 9th St);
  a hint with `here: true` goes away about a second after what it is about has gone, and comes back later if it was hardly seen (`js/hints.js`); the Change over hint never shows while you are wanted;
  the WANTED line is larger and dark-backed; the dark halo round people came from the contact shading reaching too far near the camera (`uT` and `near` in `js/render.js`).
- **The site's own play test** (`_tests/games/slickwater.mjs`, `node _tests/run.mjs slickwater`) is written for this version. The one on `main` is for the first version and breaks once this goes in, so both go in together.

## Rules to keep

- Pull request 980 has an owner's yes for `main` since 30 December. The question of the older outside art (77 people models,
  surface pictures, sounds, synthetic voices; see the handoff) is still open for an owner.
- The game stays in the admin-only preview, with noindex. Payments stay off. Firebase rules and config are not touched.
- Saved games lose nothing: keep the save format. Everything new is built in code, no outside models or pictures.
- Nothing from Google Maps, Street View or 3D buildings. Invented brand names. The 9/11 Memorial stays quiet. New text needs Spanish.
- Never skip the commit hook, never force-push. Other games in the repository belong to other sessions.

## Finished

- All 19 part branches that still held work are merged (action and shops had nothing new), and the city is baked again from their
  corrections. Twelve older `claude/gb-*` branches change files of the first version that no longer exist: left out for good
  (fairer, fill-gaps, fists, foot, hot-jobs, landmarks-2, low-models, lunch, medals, music, pay-hot, small).
- Houston Street goes over the FDR Drive: `js/city/overpass.js`, `tools/city/houston.py`, test `tests/overpass-check.js`.
  Cars drove every way up, round and down, and the drive both ways underneath; it passes on 77184f58.
- St Patrick's and the Oculus: their tests pass, looked at by day. A fenced lawn stood across the Oculus' Church Street door: gone.
- SONNET (43rd Street) and GALLINA (54th): looked at by day and by night, nothing to mend.
- Small: the Cellar's guests clap after a song; City Patrol can take a driver out of a long truck (`atDoor` in `js/police.js`;
  smoke passes with it, but nobody has seen an arrest).

## The 210 checks

Run in a real browser since (25 December), all pass unless it says otherwise:

- smoke (Low and Medium), list-check, cars-rows (a plain `node` script), story-check, flat-check, roads-check, doors, feel-check, carwash-check,
  cars-touch, guns-check, thumb-check (sideways and upright), thumb-fights, page-check, far-check, hitch-check, landmarks-solid, rooms-monarch,
  rooms-seen for diner, bank, jewel, gallery, museum, subway, cathedral, oculus, library and deli.
- `tests/screens/`: busy, choice, goals, say, sheets, walk, small, place, washing, gauge, work, patrol at 667 x 375 in Spanish; busy, choice, goals, say, sheets and walk also at 640 x 360 and 360 x 640.
- doors, feel-check and carwash-check failed before because of the tests, not the game (they pressed a button while the player was still falling, or too early). The tests are mended.
- `cabs-check` stays just under its limits (cabs in packs on Seventh and Eighth). `flinch-check` is all good.
  `scars-check`: only its time on a busy machine. Run it again on a quiet one.
- Hits and falls: `node tests/rag-check.js` (seconds, no browser: joints bend one way, bodies come to rest on flat ground, a roof, stairs and a hill) and `node tests/play.js tests/hurt-check.js` (a hit in every state, and which way head, body and leg give; `PICS=1` draws a fall in the street, on a stoop and off a roof edge).
- Faces: people who are hit wince (`AP.wince` in `js/faces.js`), people who run from a shot look afraid and people in a fight look angry (`AP.feel` in `js/motion.js`; it wears off by itself, and an actor handed to somebody else starts calm). `node tests/play.js tests/face-check.js` draws each face close up. Anybody within a metre of the camera is see-through, so a close-up needs `RP.Through.off()`.
- Later the same day also: cars-bridges, harbor-escape, harbor-police, helis, helis-phone, highline-people,
  hung-check, idlers-check, inside-check, jobs-check, jump-check, kinds-check, landings-check, landmarks-drive,
  landmarks-hudson, landmarks-local, landmarks-plaza, landmarks-un, landmarks-walks, lanes-check, ledge-check,
  lots-check, marina-check, move-check, packs-check, pad-check, parks-check, patrol-up-check, people-check,
  pier42-check, places-check, play-check, railcut-check, railing-check, ramps-check, reach-check, rhythm-check,
  riders, river-check, roof-check, roofdoor-check, roofs, roofs-check, rooms-auction, rooms-bank, rooms-cellar,
  rooms-chromediner, rooms-church, rooms-clear, rooms-clock, rooms-clockhotel, rooms-concourse, rooms-corner,
  rooms-cost, rooms-counter, rooms-daisys, rooms-flat, rooms-gallery, rooms-home, rooms-jewel, rooms-longshelf,
  rooms-map, rooms-monarch, rooms-nine, rooms-office, rooms-penthouse, rooms-pier, rooms-quiet, rooms-rob,
  rooms-seaport, rooms-shops, rooms-shut, rooms-sit, rooms-stacks, rooms-station, rooms-subway, rooms-tower, rooms-up,
  rooms-upstairs, saddle-check, schools-check, shore-check, sights-check, slab-check, slips-check, spots-check, stand,
  stops, story-cards, stranger-park, street-shot, stuck-check, swim-check, switch-check, terminal-check,
  terminal-drive, through-check, thumb-check, thumb-fights, tight-check, traffic-play, transit, trunks, trunks-check,
  units, villages-escape, villages-garden, villages-greens, wayout-check, wedding-check, weigh, window-check,
  yards-check.
- And: street-check, rooms-doors, rooms-fronts, boards-check, doubles-check, friends-check, corners-check, cover-check, cars-nudge, cans,
  blind-check, mission-fights, outings-check, plazas-check, police-play, rooftops-check, scars-check, shapes-check, switchyard-check,
  tables-check, under-check, thrown, resume-check, first-check, hitch-check, nan-check, long-play, peds-play, rooms-check, cars-check,
  streets-check, shops-check, rooms-sound, sound-check, sound-load, sound-memory, all since then. After the memory and voices work of the last
  evening: talk-heard (both languages), rooms-left, crowd-room (Low and Medium), villages-solid, through-check, landmarks-solid,
  inside-check, nan-check, crowd-check, peds-play, smoke, and Last Stop from beginning to end.

These still say FAILED. None stops a player, and those marked * fail in the same way on the code from before 25 December:

- walk-check * on Low: it looks at people up to 24 m away, and on Low feet are only held within 16 m. On Medium "feet hold" is just over.
- view-check *: Fifth Avenue has 9 people in view where it wants 10.
- crowd-stays *: Midtown keeps a few more people than asked for.
- street-check *: 14 things don't let you over (mostly a stoop's iron railing, from the side). From each of them you can walk off again.
- spots-play * on Low: people don't sit as long as the test wants. Passes on High.
- panes-check: names the three shops that gave way to a hand-made house (grocer12, grocer13, cafe7; a new place: `node tools/rooms/sites.js`).

Run shapes-check and the chess part of friends-check (ONLY=chess) with Q=medium: on Low there is nothing for them to see.

Plain-node tests (run with `node`, not through `tests/play.js`): list-check, cars-rows, flat-check, roads-check, bump-check,
cabs-check, story-check, traffic-check. Also outside the 210 and not run: light-*, change-check, register, real, cuts.

## The 16 missions

- All 16 are finished at phone size (844 x 390, touch, Low). golden-gull and closing-time were finished before, the last without a real browser.
- All 16 are finished at computer size as well (1366 x 620, in Spanish). The pictures of both were looked at twice: nothing is cut off, and each shows what its scene is about.
- **Talks shown as in a film:** a step with `film: ['odell', 'mara']` in `js/story/m*.js` holds the player and cuts to whoever speaks (`js/story/kit.js`, filming). `tests/films.js` starts each one and says when the speaker is out of the picture or seen from behind. The closing scenes have it, the plans in the diner and in Bryant Park, the police station, the terrace, and the ends of the bounties and two strangers. With `still: true` a step is only shown so while the story holds you (you walk up to three friends, each has a talk). When the talk is over, or the step lets go of you, the picture goes back by itself; `tests/films.js` also checks that you can move again.
- **Long rides are cut short:** `K.hop(mm, vehicle, at, to, also)` in `js/story/kit.js`. When the talk is over and nobody is after you, the screen goes dark and the vehicle stands near the goal. It does nothing if you are near already. `mm.hop` is 0 waiting, 1 dark, 2 done; talk that belongs to the last part waits for 2, and a retry begins at the near spot. Used in mission 1 (`hall`) and mission 2 (`one`, `two`, `bend`). A step's timers count the metres left out (`cool()` in `js/story/m02.js`).
- **Things in the player's hands:** `K.holds(mm, 'bag' or 'cake' or 'case', colour, kilos)`, null when it is given away. Lunch Rush, Wedding Cake and Nell's deliveries use it (`tests/cake.js`).
- **The garbage truck in Dust to Dust** (`js/story/m10.js`) builds its bags, tins and press itself while the scene lasts (`tests/tins.js`).
- A few were played in two parts, because drawing without a graphics card takes three to six times as long as playing: `node tests/story-play.js <mission> <step>` begins at a step.
- The test player says "NO WAY" inside the auction house: that is its way finding among shut doors, not a wall.
- `node tests/story-play.js golden-gull 0` with a web server on the repository's root at port 8971; what it takes is at its top. `TOUCH=1 W=844 H=390 PROF=1 REAL=3600` for a phone.

## Still open, most important to a player first

1. Nothing has ever been measured on a real phone. Settings > Screen > How it runs here (`js/report.js`) keeps the numbers while somebody plays: ask an owner to play half an hour, Times Square included, and send a picture of that page. It says as well whether the browser threw the page out.
2. The six checks above that still say FAILED.
3. Speed: every street that was over budget is inside it now, once `RP.Hidden` has settled (about a second after you arrive; `tests/weigh.js` waits for it). Low: at most 458,000
   triangles and 149 calls (Washington Square; the limit is 450,000 and 170). Medium: at most 951,000 and 266 (Union Square; the limit is 1,000,000 and 300).
   A tile of the city that comes in is dressed in parts, a frame each (`js/city/city.js`); `tests/stutter.js` shows which steps take long on a drive.
4. The sound has been heard by nobody. Sixteen places were looked at at night and in rain on Low at 844 x 390: all right.
5. The loop on Houston Street has no painted lines, and park paths by its ramps end at a wall.
6. Shops: `shops.bin` was not built again after the merges; it needs data that is not in the repository.
7. The download before the title is 9.5 MB (it was 13.6; people and cars come behind the title now, `RP.sys.soon`). 3.6 MB of it, zipped, are 262 landmark scripts, most of that lists of numbers written by tools.
   Two ways, neither begun: landmarks far from where you start come after the title (they register with `once()`, the styles table and `L.init`, so that has to be able to run twice), or the lists
   are packed as text (tried on paper: 1,275 KB become 1,019). Starting the big files together with the scripts was tried and is slower: they push the scripts back.
   After the download, `L.init` in `js/city/landmarks.js` puts up the walls of every landmark that is seen from afar, all at once: about a tenth of the time before the title.
8. Memory on a long tour of the city at phone size (`tests/memory-check.js`, forty jumps): at most 808 MB, about 245 less than before 25 December. The goal of 700 is not met. What grew for as long as you played is
   gone: a part of town you leave, a room you leave (2 MB each, `go` in `js/rooms.js`; `tests/rooms-left.js`), the walls of landmarks you passed (`leave` in `js/city/landmarks.js`), cells nothing stands in any more
   (`js/world.js`) and the voices of all but the last three missions (`T.ready`) give theirs back. Kept small: a room's unpacked file goes once it stands (`letGo`, `spare`), a house's look keeps only what differs from
   the standard (`L.style`), a shop's colours are one list each (`hex`), pictures drawn once go after they are on the card (`RP.picOnce`), places without a tree are a bit each (`F.NOT`), and the far crowd keeps room for
   the bodies this device fetches (`C.coming`; `tests/crowd-room.js`). What is left is many small lists: the landmarks' boxes to walk against (25 MB), the scripts themselves (20 MB), the props' picture (28 MB), the
   people's shapes (32 MB; hats, bags and the far crowd are measured on them), the far skyline's lists (15 MB; `runs` in `js/city/facade.js` reads them again whenever the camera moves). If the browser throws the page
   out all the same, the title says so and Continue goes on from the job's last checkpoint (`RP.Report.out`, `R.resume`; `tests/resume-check.js`, `tests/screens/thrown.js`).
9. The photo check of 1,866 fronts, the raised drive, the drive's footbridges, the Beekman (handoff, "Left").
10. Lost Property (`js/story/lost.js`) has no voices, in neither language: 70 lines that can only be read. `tools/story/voice.py` makes them with an outside voice model; whether the game keeps such voices is the
   owner's question under "Rules to keep". `tests/talk-heard.js` checks every other line and that each is really fetched.

## Testing

With a real browser: `tests/play.js` and `tests/story-play.js` use Playwright, as their first lines say. That is the better way. When a start is NEVER READY, `play.js` prints what was still loading
(`RP.sys.waiting()`).

Sizes to look at for a phone held sideways: 844 x 390, and with the browser's bars on 844 x 340, 667 x 325 and 640 x 300 (the lowest there is). `tests/screens/busy.js`, `choice.js`, `menus.js` and
`goals.js` with `TOUCH=1 LANG=es` find what lies on something else or leaves the screen. Under 322 px high Sneak and the swap in a car have places of their own (`game.css`), and under 345 px the
buttons nobody needs in a talk step aside for the answers.

A phone with a notch: `NOTCH=50,50,21,0` (left, right, bottom, top) with W=812 H=325 (the tightest), `NOTCH=59,59,21,0` with W=852 H=343, upright `NOTCH=0,0,34,59` with W=393 H=852. The size rules in
`game.css` count the whole screen, so `spared()` in `js/main.js` moves every one of them by what the notch and the home bar take, and keeps those four numbers in `RP.notch` (the arrow to the goal keeps
off them, `js/hud.js`). Write a rule as if there were no notch, and put `env(safe-area-inset-...)` into places and heights as before. `tests/screens/notch.js` checks both.

Fingers: nearly every test presses with `click()`, which goes through whatever lies on top. That hid two dead things on every touch screen until 25 December 2026: the phone in the game (it opened and nothing on it
answered) and the radio's button, both under `#touch`, the full-screen layer for the thumbs. So anything new that has to be tapped in play must lie above `#touch` (z-index 12) or be looked for in `js/input.js` (as the radio is:
a drag from it steers, a tap changes the station). `tests/screens/reach.js` and `menus.js` look for any visible button that something lies over (`REACH()` in `reach-in.js`) or that is under 36 px for a finger (`SMALL()`); `screens/tel.js` and `screens/radio.js` use real fingers.

Without one, as it was done here: `tools/lead/nobrowser/run.sh` (read its top). `playwright/` there is a stand-in that loads the
page in Node with jsdom, a canvas package and headless `gl`, so tests run the real game code without drawing; `GL=1` draws the 3D
view into pictures, without the panels over it. Two or three at once are enough: more ran out of memory at 15 GB, and a test killed
that way looks like a failure (exit 137). Touch and layout tests are the least to be trusted there. `mapbox_earcut.py` beside it
stands in for the package of that name in the city tools (put the folder on `PYTHONPATH`).
