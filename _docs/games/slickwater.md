# Grand Burglary

`e63334287a3deaa3/slickwater/` · [All notes](../../README.md)

**Where the rebuild stands, what is half done and what is left: [slickwater-handoff.md](slickwater-handoff.md).**

Grand Burglary (formerly Slickwater; Back Room, open to everyone since January 2027), a single-player open-world crime caper in a real Manhattan, rebuilt from scratch in December 2026.
You play Mara and Jonah, half-siblings who inherit a garage, a debt and one unfinished job, and switch between them.
Three.js r187 with the r128 compatibility layer, plain scripts under one namespace `RP` (the engine came from Agent
00X; our copies are ours to change), Web Audio; no Firebase, nothing online.

Its card is in the Back Room's Cars section, its own addresses are ascoding11.com/grand-burglary and
ascoding11.com/slickwater, and its public page is `play/grand-burglary/`. The preview gate is still at the top of
`index.html`, switched off: setting `window.SW_PREVIEW` to true closes the game again to anyone without the
`slickwater:preview` flag. The first version in `old/` stays closed and `noindex`, and no menu links to it any more.

**Before touching it read `DESIGN.md`** (what every part does, who calls whom, what is easy to get wrong, how to
check your work) **and `MANHATTAN.md`** (the plan for the map and how true each area has to be).

**The map:** Manhattan from the Battery to 110th Street in metres, with the East River waterfront across the water
to look at. `assets/city/` holds 1,100 tiles of 256 m made from the City's records: 58,872 buildings with their true
place, height, shape and roof and a material and colour from the records, sidewalks, curbs, lane paint, trees and
street things; `far.bin` draws every building beyond the tiles near you. South of 59th Street more than 20,000 buildings
are made one by one instead (`js/city/landmarks/`: some 1,200 landmarks by hand, the rest old houses, shops and
lofts as rows in a list), checked against street photos, landmark reports and the City's laser scan; the parks and
squares are laid out one by one (`js/city/parks/`, `assets/parks/`); shops get goods, names and awnings that suit
their street (`js/city/shops.js`, `assets/city/shops.bin`). Below 59th Street everything should be recognisable;
from there up to 110th it is the City's own shapes with general fronts, plainly less.

**Never export all tiles again** (40 MB in the repo's history each time): single buildings are put right with
`tools/city/fixes/*.json` and `fixes.py`, and `tools/photos/byaddress.py` puts 1,866 of them beside a street photograph
(looked at only, never in the repo). **Where it ends:** Manhattan is all there is. The four East River bridges
can be driven up to the middle, where City Patrol has shut them (`js/sets/bridges.js`; the street in
front of their roadways is `js/city/bridgemouth.js`; `js/here.js` says so on the
way up, at the fence and on the water), the four road tunnels are shut at their mouths (`js/sets/tunnels.js`),
streets that leave the map are closed off (`js/city/edges.js`), and a current brings swimmers and boats back.

**No real brands:** shops, hotels, theatres, police and companies have made-up names; streets, parks and public
buildings keep theirs; sculptures still in copyright are our own designs. **The game:** 16 story missions (four of
them big heists) and 19 side jobs (races, bounties, Marlow's favours, strangers, papers), all as data (`js/story/`,
`js/missions.js`), plus work that never runs out: cars for Odell, deliveries for Nell, cab fares, Walter's boxes and
postcards. 198 rooms to walk into (`js/rooms/`), 160 of them corner shops of eleven kinds you can shop in or rob
(`js/rooms/corners.js`), and one of them the subway, which waits under every way down in town and takes you to any
stop of its lines (`js/rooms/subway.js`), three of them the big public halls below 59th Street
(`library.js`: plans from the desk open a safe's first click; `cathedral.js`: a tenth of the loot clears your name;
`oculus.js`: watches, trains and a crowd to vanish in), driving, boats, helicopters, trains, traffic and crowds by
district and hour, delivery riders in the bike lanes (`js/couriers.js`), some with a parcel trailer (`js/parcels.js`),
dog walkers (`js/dogs.js`), City Patrol that works on clues (`js/police.js`), guns and cover, day, night, weather, radio, map, phone. The
big map (`js/map.js`, `js/atlas.js`) finds any address, corner, stop or place and has buttons that show one kind of
place alone: food, clothes, barbers, pharmacies, shops, gardens (`A.SHOW`; a room or shop added to the city goes on
it with `RP.Atlas.add`). A computer that runs below 25 pictures a second for a minute is offered Low graphics once,
ever (`js/hints.js`). Nobody bleeds unless the Blood setting is on, bystanders are never killed, and the World Trade
Center memorial stays quiet (no weapons, no jobs). `js/list.js` names every script, one a line, by part;
`node tests/list-check.js` after a merge.

**People** are avatars from the Microsoft Rocketbox library (MIT) reworked by `tools/people/`, moved by
`../motionkit/` and motion capture from CMU. **Everything not ours is in `credits/*.md`** with its licence, and
players find it under Credits in Settings.

**Storage:** `localStorage` `slickwater:save` = `{ v: 1, done: {}, cash, story: { done: { id: { n, best, medals } },
cur: { id, step, cp }, flags }, you (where you are, health, guns), two (the other one of the pair), cars, garage, rooms,
wear, phone, radio, hints }`, every part's own corner through `RP.part(name, defaults)`; the first version's fields
(`missions`, `orders`, `gold`, `left`, `settings`, its `garage`) stay in it untouched, so its saves load. The first version (`old/`) writes
the same key and keeps every field it doesn't know (`SW.store` in `old/js/core.js`), so opening it costs the new game nothing;
`slickwater:settings` has the settings and changed keys, `slickwater:note` whether the first note was read. `slickwater:runs` is how well it ran here, this time and the time before (Settings, Screen, How it runs here); it is never sent anywhere. Spanish
is in `js/es/<part>.js`, one entry for every string.
`story.cur.cp` (since 25 December 2026; older saves have none and still load) is the last checkpoint of the job you are in: where, health,
what you carried, the time taken. A phone's browser may load the page anew in the middle of a job; Continue goes on from there, as Try again
does. Quit to title keeps it too (`Game.title`); only Leave the job drops it. `tests/resume-check.js` loads the page anew in all 16, `tests/keeps-check.js` quits to the title and opens the first version. `cp.two` is what the other of the two had on them and where they were left, because a step
may change you over (`K.be`): Try again put the one you play back without a bullet. The save is written after the step's `enter`, so what that puts in the
job's own corner of the save is there too (`tests/pockets-check.js`).

**Story scenes can be skipped** (an owner, December 2026: "press space to skip and get the important parts"). In a scene that holds
you E goes to the next line and Space skips all of it: the world stands still, a plain slide says the important part in one to four
lines, and Space or E goes on. Everything the scene does still happens, and a question in it is still asked. Settings, Sound,
"Story scenes: Short version" shows the slide by itself (`slickwater:settings` `scenes`: `full` or `short`). It is
`js/story/skip.js`; the slide's lines stand in the scenes themselves, with a `!` in front (`js/talk.js`, top). A new scene that holds
the player needs them, in English and Spanish. `tests/skip-check.js` skips each such scene and compares the game with one that watched it;
`SKIP=1 node tests/story-play.js <mission> 0` plays a whole mission that way.
The `!` lines can also be shown first when a scene is watched: a step with `who: T.card` does so with `[do who]` in its lines (mission 1's first step,
so a new player knows who Jonah, Walter and the Duchess are). The card closes by itself or with a key, and the scene then plays.

**The first version** (an invented port city, eight jobs) is still playable from the title (`old/`, with its own
`DESIGN.md` and tests) until the new one replaces it; its Locker (`locker.js`, `../shop/catalog/slickwater.js`,
`slickwater:locker`) is for captains only and not yet used by the new game.

**To check it:** serve the repo on port 8971 (or set `PORT`), then `node tests/play.js tests/smoke.js` in the folder
starts it, walks, shoots, drives and saves; `node tests/shot.js` takes pictures of any corner and
`node tests/tour.js` of the 250 places in `tests/tour.json`.
