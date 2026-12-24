# Grand Burglary

`e63334287a3deaa3/slickwater/` · [All notes](../../README.md)

Grand Burglary (formerly Slickwater; **preview, admin page only**: `window.SW_PREVIEW` at the top of its
`index.html` gates it on the `slickwater:preview` flag that the admin page's "Grand Burglary (preview)" button sets,
like WWII: Frontline; while it is a preview it has no Back Room card, phone row, typed address or What's new entry.
The display name lives in ONE constant, `SW.GAME_NAME` in `js/core.js`), a single-player open-world driving and
getaway game in an invented port city (three.js r187 with the r128 compatibility layer from `/lib/three/`, plus
`../autores.js`, `../modelkit.js`, `../carkit.js` and `../scenery.js`; Web Audio; no Firebase, nothing online;
everything is made in code, no model, texture or sound files: cars, trees, street furniture, ships and cranes are in
`js/shapes.js`, the people on the street in `js/crowd.js`, both explained in `DESIGN.md`). Music is played by code
(`js/music.js`): three radio stations (Radio Brine, The Bilge, Night Ferry; R, or Settings on a phone), a tune for
jobs and one for chases that grows with the heat. Its settings are `music` (0 to 1) and `radio` in
`slickwater:save`; `tests/music-check.js` reads the notes and measures the sound. Everything is invented: the city
and its districts, the Harbor Patrol, the people, the six vehicles (no real makers or badges), the HUD and its
signal-flag HEAT meter. The tone is light: nobody dies, people who are hit tumble and run, the player is "caught" or
"knocked out". A 976 m city of 100 blocks in five districts streamed in 96 m chunks, with five named places built by
hand (`js/sites.js`) and six bare lots in Gull Heights filled with houses and shops by a second pass at the end of
`js/city.js` (`FILL`; `tests/fill-check.js`), walking and driving with an arcade handling model, ambient traffic and
people with view-based spawning, witnesses who call crimes in, heat levels 1 and 2 with two or three patrol cars
that chase, flank and block (one, at level 1, until *Borrowed Time* has been done once; traffic pulls over for their
sirens, and a car they hem in gets a warning and room to drive out: `SW.TUNING.heat` and `.patrol`, measured with
`tests/esc.js`), and eight jobs (*Borrowed Time*, *Lunch Rush* (a clock per lunch; a late one pays half, it never
fails the job), *Wedding Cake*, *Slow Tail*, *The Golden Gull*, *Shopping List*, *Keep It Running*, *Evidence*; two
of them are burglaries on foot past guards with drawn cones of light, `js/actors.js`) that can all be played again
from the Jobs list for half pay (the two burglaries for a set $200 and $175, `again` in `js/missions/burglary.js`,
plus their unseen bonus; Borrowed Time, Shopping List and Keep It Running also *hot*: the Patrol looking for you
from the start, full pay, and a best time of their own in `missions[id].hot`; why the others can't is in
`DESIGN.md`), plus car orders that never run out (`js/orders.js`; $300 for the first, up to $600). Being caught or
knocked out in the middle of a job offers it again at once, and a job cut short by closing the page is offered on
the title (`left: { id, hot }` in the save, there only while a job is going on; `tests/again-check.js`). Seven of
the jobs have bronze, silver and gold times on ordinary runs (`medals` in each job's def, shown on the Jobs list and
the result card; Slow Tail has none, because Fenn sets its pace): the medal is read from the best time already
saved, and the first gold on a job pays a quarter of its first pay once (`gold: { id: 1 }` in the save;
`tests/medals-check.js`).

**Things to find** (`js/finds.js`, one district so far): the Old Quarter has a landmark, the Bent Light, four lost
suitcases to pick up on foot ($250, once, for all four) and two jumps, each with an arrow sign on the street and a
best distance (jumps pay nothing); the map page lists them all. What has been found is in the save under
`hints.finds`: never rename an id there or renumber a suitcase. Another district is a row of `DISTRICTS` (see Things
to find in `DESIGN.md`; `tests/finds-check.js`). Cash is spent in Odell's garage (`js/garage.js`): resprays, wheels,
horns and cars, worn **by slot and number** on the player's own car. Numbers 1 to 99 are the cash items, never to be
reused; 101 and up are the Locker's, put in by `locker.js` through the same `SW.garage.add` / `grant` / `wear`.

**The Locker (`locker.js`, on the shared `lockerkit.js`; captains only until the shop opens: everyone downloads its
code, but nobody else sees anything of it)** has 37 looks (`shop/catalog/slickwater.js`: outfits, hats and masks for
the figure on foot; paint, liveries and horns for the player's **own** car), drawn and played in code. The 9
numbered from 61 were earned by playing until 24 December 2026; now all of them are in the drops, and `e` in the
save keeps what somebody had already earned. It saves to `localStorage` `slickwater:locker`
(`{ v, w: worn, e: earned back then, c, n, q }`). Car looks have one place, the garage: the Locker puts what the
player has on the garage's lists as number 100 + its own (livery is a hidden slot there), so `slickwater:save` says
what the car wears. On screen the two stay apart: cash items in Odell's garage, won looks in the Locker, and the
paint or horn picked last in either wins (`locker-check.js garage` tests it). Don't add a shop look that repeats a
cash item. Looks change nothing else: a stolen or mission car is never repainted, a patrol car never changes, and
`heat.js`, `peds.js` and the missions never read the Locker. The hooks: `index.html` loads `captains.js`, the
catalogue file, `lockerkit.js` and `locker.js` before `main.js`; `player.js` hands over the figure (`P.rig`:
`js/people.js` makes the player and the people in jobs from `../modelkit.js`, one mesh each, and an outfit or hat is
one swap of `P.rig.mesh`'s geometry); `garage.js` ends `G.apply` with `SW.Locker.dress(veh)` and has `G.drop`;
`audio.js` lets a horn be a function that plays itself (so the H key and the phone's horn button both work), and
lets a horn be tried while paused; `hud.js` ignores keys while the Locker is open, lists only items 1 to 99 in the
garage, and says there when a Locker look is on. To open the shop: `live: true` in `shop/catalog/slickwater.js`,
then run `shop/tools/server-data.js`. To check it: serve the repo on port 8971 (or set `PORT`) and run `node
e63334287a3deaa3/slickwater/tests/locker-check.js [looks|horns|rules|garage|kept|shop|screen]`; add `?locker=1` on
localhost to see it by hand.

**`DESIGN.md` in the folder is the code contract** (namespace `SW`, one system per file, events, budgets, who owns
which state) and the style brief is at the top of `js/core.js`: read both before changing anything. Saves to
`localStorage` `slickwater:save` = `{ v: 1, settings, missions: {id: {done, best}}, cash, hints, orders: {n, best},
garage: {owned: {slot: [n]}, worn: {slot: n}} }` (the last three are optional, so older saves load). Spanish is
`js/es.js`, loaded after `../lang.js`; the language is a row in Settings and applies on reload. Test hooks: `?test`
exposes `window.__sw` (`step`, `start`, `tp`, `press`, `snapshot`), `?only=a,b` loads only those systems, and
`tests/*-check.js` are the Playwright checks that stand in for a person playing (see the end of `DESIGN.md`;
`jobs-check.js` drives every new job to a failure, a retry and a finish, `garage-check.js` loads an older save,
replays and shops, `es-check.js` fails when a string has no Spanish). Not yet built: heat levels 3 to 5, weapons,
and a listen to the sound mix, which has only been measured.
