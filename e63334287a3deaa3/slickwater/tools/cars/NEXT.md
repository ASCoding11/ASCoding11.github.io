# Cars: what to do next

Everything on the first list is in: the fleet, handling, damage, parked cars, `v.ctl`, drivers, headlights and sirens, the story's cars,
boats (`js/boats.js`) and a helicopter (`js/helis.js`). `assets/cars` is 8.8 MB of the 10 it may have, so new kinds should share parts.

## 1. Traffic that says New York at a glance

| What | State |
|---|---|
| Yellow cabs, white sanitation trucks, city buses | there; check that the bus reads as blue and white, with a line name of our own and a lit number |
| Apple-green cabs | not there. Only a colour: `cab` painted about `#7fb83a`, in upper Manhattan and Brooklyn. The colours and mixes are in `js/traffic.js` (Street life's file) |
| Box trucks covered in paint tags | not there. Our own tags, a different set for each truck, not one picture repeated |
| Yellow school bus | not there. New body in `kinds/heavy.mjs`; the bus's chassis and wheels can be used again |
| Articulated bus on the avenues | not there. The hardest: two bodies and a joint; handling, collisions and traffic all think a vehicle is one box |
| Horse carriages on Central Park South, pedicabs near Times Square | not there. The carriage needs a horse that moves, so ask the People chat first; standing ones come first |

## 2. Not tested yet

- Flying fast over Midtown while the city streams in. Only the Battery was flown over, at about 80 m.
- The boat with touch controls. Boats and the helicopter on Low and High.
- Frame rate on a real graphics card, for anything here.
- The Spanish lines, looked at in the game.

## 3. Known faults

- The helicopter's rotor goes through trees, lamp posts and people.
- The wedding car's cans are fixed to it: they neither swing nor drop as mission 3 counts them down.
- The flanks of the plainer cars are flat, and drivers' faces are weak close up.
- Right after getting into a boat the camera can look at the quay instead of the boat.

## 4. Wanted from other parts

- HUD: height above the ground in the helicopter; no street turn card on the river or in the air.
- Map: icons for `RP.Boats.AT` and `RP.Helis.AT`.
- Police: something to do about a helicopter.
- Input: Ctrl sneaks, and Ctrl+W closes the browser's tab.

## Checks

`node tests/cars-check.js <kind>` (handling), and with `node tests/play.js`: `tests/smoke.js`, `tests/cars-take.js`, `tests/boats.js`,
`tests/helis.js` (5 minutes), `tests/helis-phone.js` (needs `TOUCH=1`). New materials go at the end of the table in `materials.mjs` only.
