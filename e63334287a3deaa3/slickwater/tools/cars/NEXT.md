# Cars: what to do next

Everything on the first list is in: the fleet, handling, damage, parked cars, `v.ctl`, drivers, headlights and sirens, the story's cars,
boats (`js/boats.js`), a helicopter (`js/helis.js`), the edge of the water and the sky, roofs you can land on (`js/tops.js`), the player's own cars
(`js/garage.js`) and the street vehicles in `kinds/street.mjs`. `assets/cars` is **9.98 MB of the 10 it may have**: there is no room for another kind
until one is made lighter (`loose` in a kind's design: 2.5 to 4 halves a big plain truck and hardly shows; cars with curves lose their lettering).

## 1. Traffic that says New York at a glance

| What | State |
|---|---|
| Yellow cabs, white sanitation trucks, city buses | there; check that the bus reads as blue and white, with a line name of our own and a lit number |
| Apple-green cabs | not there. Only a colour: `cab` painted about `#7fb83a`, in upper Manhattan and Brooklyn. The colours and mixes are in `js/traffic.js` (Street life's file) |
| Box truck covered in paint tags (`tagtruck`), school bus (`schoolbus`), ice-cream truck (`icecream`), open-top sightseeing bus (`topdeck`), scooter (`scooter`) | there. Only the scooter is parked at the kerb; the others need lines in `js/traffic.js` (Street life's file). One set of tags for every tagged truck |
| Articulated bus on the avenues | not there. The hardest: two bodies and a joint; handling, collisions and traffic all think a vehicle is one box |
| Food cart on a hitch | left out: a trailer needs a joint, like the articulated bus. The carts on the sidewalk are the city's (`js/city/furniture.js`) |
| Horse carriages on Central Park South, pedicabs near Times Square | not there. The carriage needs a horse that moves, so ask the People chat first; standing ones come first |

## 2. Not tested yet

- Flying fast over Midtown while the city streams in. Only the Battery was flown over, at about 80 m.
- The boat with touch controls. Boats and the helicopter on Low and High.
- Frame rate on a real graphics card, for anything here.
- The Spanish lines, looked at in the game.

## 3. Known faults

- `js/stops.js` (buses at their stops): about two shelters in three can be served (45 of 68 measured in four places); the others stand on one-lane streets, right
  behind a corner or right before one. A bus goes back to the lane by the kerb only if `js/traffic.js` lends its `shift` (`X.shift = shift`); without it, many drive past
  their stop in the wrong lane. Every bus reads "23 CROSSTOWN", whatever street it is on.
- Cars stop 6.5 m short of somebody who stands still in the road and swing out round them; nearer, a car can't turn out any more and waited for good (the bus on W 72 St).
- A bus stops 0.5 to 1 m from the kerb, as near as the people at its edge allow: traffic stops for anybody within 2.2 m of a car's middle line. Held up for 7 s
  on its way in, it gives the stop up and drives on. Test it on Medium too: Low has too few people to show this.
- `js/couriers.js` (deliveries on electric bikes in the bike lanes): 2, 5 or 8 at once by quality, fewer outside mealtimes. They stop at every red light, which no
  real one does, and nobody gets off at a door. A test that knocks a rider off must stand near: people far from the player are taken away at once.
- Cars on Medium: level 1 has to last to 17 m (nearer than that the simpler lamps and grille show at 15 m); level 2 ends at 36 m, the shells begin at 65 and 130 m.
- A test's own camera must be set at order 3 as well as after the cars: set at 28 or later only, the shelters, trees and lamps are missing from the picture.
- `js/transit.js`: the subway hangs under the road on both bridges. In life it runs beside the Manhattan Bridge's middle lanes and between the
  Williamsburg Bridge's roads, but all lanes are on one level here and fill the deck. From the deck itself you hear a train and don't see it.
- The Manhattan Bridge's trains come out of its anchorage (the approach is solid stone arches), not out of a ramp at Canal Street.
- The trains, the tram's cabins and the ships can't be boarded. A ship is one box to bump into; whatever stands on it doesn't ride along.
- The tramway's shell in `js/city/landmarks/mideast-lex.js` is replaced by the one in `js/transit.js` (its cabins move, its tower no longer
  stands in the Queensboro Bridge's lane). A change there does nothing until the two are made one.
- The ships' wakes are one flat sheet each: straight behind a ship that turns, and they don't bend with the swell.
- The helicopter's rotor goes through trees, lamp posts and people.
- The flanks of the plainer cars are flat, and drivers' faces are weak close up.
- Riders (`C.riders` in `js/cars.js`): a busload is one ready-made group in the cars' own draw call, 5 for the city bus and 3 for the tour bus, by hour. They sit still and
  nobody is seen to get off. The room for them is reserved (`RIDE`): 59,274 of 62,000 places used, so another busload needs a bigger number there.
- Bus lines (`js/lines.js`): about a tenth of the wide streets has no line (FDR, E End Av, Pearl St, Broome St) and says NOT IN SERVICE.
- Traffic (`js/traffic.js`, `js/city/roads.js`): Fifth Avenue at 53rd and E 96 St at the FDR flow (two ramp pieces are shut, `SHUT`; two phases, `ONE`). Columbus Circle:
  a piece of it is a park road on the map, so the ring was open; `circle()` and `ring()` in `js/city/roads.js` close it and set its lanes (by place: `RINGS`). `n.circ` and `n.by`
  turn on two rules of its own in `js/traffic.js`: all lanes turn side by side where there is one way on, and nobody enters a short street without a certain place in it. Used in the
  whole city those two made it slightly worse. (`n.ring` is the lights' own field: don't write to it.) On its north side people still walk across the road. What brushes still happen are where the map lays lanes on
  each other: the FDR at Sutton Place (1942,-1134 to -1293: both directions on one line), 11th and 12th Avenue (-1106,1845), 10 Av and West St (-781,2845).
- `ONE` and `SHUT` in `js/city/roads.js` go by place (x, z): if the map is made anew, look whether they still find their corners. The lamps' shader (`SIG` in `js/city/pool.js`)
  knows the same rounds by heart: change both or cars and lamps disagree.
- Driving: only the player gets the loose numbers (`wild` in `H0`, `js/vehicles.js`); everybody else keeps more help, or the traffic spins. Damage: power fades from 70, misfires
  below 35, a hard knock on a front corner bends it until it is mended.
- The school bus is the short kind on a van's nose, not the long one. 
- Lettering near a door's edge is cut on the fire engine ("ENGINE 54", "CITY FIRE").

## 3b. What a driver of GTA V would miss

From `tests/cars-drive.js`: a script drives saloon, cab, van and sports car through the city's traffic on real key presses or a made-up pad and measures. Nobody has held a real
pad or sat at a real screen for this, so weight, grip and sound are judged by numbers (`tests/cars-feel.js`), not by feel.

Mended:
- Keys: W with A or D gave 71 % of the engine and 62 % of the wheel (the walking code shortens two keys at once). Now all of both.
- The camera trailed a corner by 25 degrees, so the street you turn into was off the screen. Now 7 to 12 (nine in ten moments of a corner). It no longer swings round for a short reverse.
- The horn only made a noise. Now who is in front moves over or gets going (13 to 17 of 20; `X.hoot` in `js/traffic.js`); one in four hoots back. People on foot don't mind it yet.
- The tail swung on after you let go of the wheel: a quarter of a second of A at 100 km/h put a saloon 8 degrees sideways for 1.35 s, 2 to 3.5 s at 140. `firm` in `drive`
  (`js/vehicles.js`) turns the car no more than the wheel asks: 0.6 s now. It lets go for the handbrake and beyond 9 to 18 degrees of slide, so drifts are as they were.
- Kerbs: a knock in the picture, the pad and the ear, and up to 3.5 % of the speed.

- Nothing hung or fell off. Now bumpers and bonnets do (`js/loose.js`, cut by `tools/cars/loose.mjs`; run it after `bake.mjs`): from about 45 km/h into a wall a bumper drags by one end with
  sparks and the bonnet stands up; harder, they fly off, lie in the road and are kicked along. A part is two more places in the cars' own draw (its outside and, mirrored, its inside), so no
  new draw call. A car that has lost one keeps six dents, not eight. Trucks, buses and two-wheelers lose nothing. The engine is painted on, flat; no part throws a shadow.

- Front doors and boot lids come off too (`tests/cars-loose2.js`): a knock in the side at about 80 km/h bursts a door open, which then swings in bends and under the brakes; one from behind at 50 throws
  the lid up. The cuts of every kind are a table of their own now (`tCut` in `js/cars.js`: bumpers, bonnet, lid, the door's outline). Through an empty doorway one sees a cabin of boxes worked out in the
  shader (`WAY`), no shapes. Lids only on saloons, `blackcar`, `muscle`, `duchess`; no tailgates, no back doors. A door that has come off has no window and no wheel arch behind it.
- A nudge below 12 km/h: nobody gets out, they drive on at once (`tests/cars-nudge.js`; the car used to be stopped dead by the touch and stood like a wall). Whoever stands behind a car that is
  stopped in its lane now turns the wheel to its stop, or backs up first, and goes round in 4 to 11 s (`c.lock`, `c.back` in `js/traffic.js`); they waited for good before.
- Views (`tests/cars-view.js`): V goes from behind the car to further back, close and the seat; C, held, looks back; on a phone one button does both (tap, hold). From the seat (`js/cockpit.js`): a
  wheel that turns under the hands, dials with needles, a cloth lining under the roof and a dashboard, all placed by measuring the bodywork of each kind (`RP.Cockpit.shape`). Not good yet: the lining has small
  notches near the windscreen, a sports car shows two dashboard edges, the cabin below the dashboard is black, the mirror shows no road.
- Houses in a lane: `node tests/cars-rows.js` (3 seconds, no browser) finds a hand-made house listed in `js/city/landmarks/` that stands on a road. Run it after every merge: such a house takes the City's own away, and
  the opening cut for the road with it (752 First Av stood across the FDR Drive's southbound lanes by the United Nations; a house by Waterside and one in W 15 St did the same).
- Tyre marks and smoke in a slide, dust off the road (`js/skids.js`, `tests/cars-skids.js`).

Still missing, worst first:
- Leaves close to the camera hide half the picture in narrow streets.

## 4. Wanted from other parts

- **The bridges**: `tests/cars-bridges.js` drives from the street onto each roadway, round at the closure and back (Queensboro's upper road has no ramp from the street, so it is left out). No traffic goes up: they are shut, and the story says so ("The bridge with nobody on it").
- **Double-parked trucks** put three cones out (`js/cones.js`; `idle()` in `js/traffic.js` says how often one stops).
- **Firms on vans and box trucks** (`js/livery.js`): 16 invented ones, drawn into one picture and shown in one draw call; the number plate decides which. A third of the vans and a fifth of the trucks stay as they are. The backs of the vans are blank.
- **The FDR is open** from the Battery to E 111 St and back (`LEG=fdrall EVERY=500` in `tests/cars-drive.js`; `tests/cars-lanes.js` looks for walls in the lanes at 43 places, `tests/cars-posts.js` for lamps, stones, rails and parked cars in them, `tests/cars-ground.js` for lanes that lie on no road; run all three after any change to houses, yards, lamps or lanes there). Done by GATE, RELAY and STRIP in
  `js/city/worker.js`, `HANG` in `js/city/landmarks/fdr.js`, and the lanes joined in `tools/city/middle.js`. The city's road map ends at E 111 St; there cars turn round or leave the map, and beyond 45 m one can see them vanish.
  Shut to traffic because their lanes can't be put on a road: W 29 St by the river, Washington St's last piece, Joseph P Ward St, Exchange Alley. The 97 St Transverse still runs over lawn for half a kilometre,
  many lanes brush a median by a hand's breadth, and the small map doesn't show the new roadway by Carl Schurz Park.
- HUD: height above the ground in the helicopter; no street turn card on the river or in the air.
- Map: icons for `RP.Boats.AT` and `RP.Helis.AT`.
- Police: something to do about a helicopter.
- Input: Ctrl sneaks, and Ctrl+W closes the browser's tab.

## Checks

`node tests/cars-check.js <kind>` (handling), and with `node tests/play.js`: `tests/smoke.js`, `tests/cars-take.js`, `tests/boats.js`,
`tests/helis.js` (5 minutes), `tests/helis-phone.js` (needs `TOUCH=1`), `tests/edge.js`, `tests/roofs.js` (10 minutes), `tests/garage.js`,
`tests/cans.js`, `tests/couriers.js` (`ROUNDS=6`: short), `tests/stops.js` (`PLACE=x,z`; `BARE=1` is the control in which buses break the shelters), `tests/lines.js` (bus boards and the bus lane; `SHORT=1`, `HOUR=22`), `tests/joints.js` (cars don't swing round where lanes shift, 7 minutes),
`tests/traffic-check.js x,z minutes seed` (plain node; `LOG=swing` says where cars swing), `tests/transit.js` (pictures with `LOOK=ferry,small,tram,train HOUR=21.5`), `tests/cars-load.js` (MB before the title, 5 minutes),
`tests/riders.js` (`HOUR=22`), `tests/trunks.js` (trees in parked cars or lanes), `tests/cars-feel.js` (plain node: weight, slides, damage, a line a car), `tests/cars-touch.js` (`TOUCH=1 W=844 H=390` and `W=390 H=844`),
`tests/cars-drive.js` (a drive as a player has it: `KIND=van PAD=1 LEG=blocks|village|fdr|down MIN=3`), `tests/cars-horn.js` (horn, two keys at once, kerbs), `tests/doors.js` (needs `js/board.js`), `tests/cars-loose.js` (`KIND=van`), `tests/cars-loose2.js` (doors, lids), `tests/cars-nudge.js`, `tests/cars-view.js` (also with `TOUCH=1`),
`tests/cars-cost.js` (triangles the cars cost, `Q=low`), `tests/stand.js` (every kind stands on the road in a real street: run it whenever `RP.W.ground` changes). New materials go at the end of the table in `materials.mjs` only.
