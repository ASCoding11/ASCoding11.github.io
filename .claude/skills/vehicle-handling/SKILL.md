---
name: vehicle-handling
description: Add a vehicle to Grand Burglary (e63334287a3deaa3/slickwater/) or change how one drives, sounds, looks or breaks (js/vehicles.js, js/cars.js, js/boats.js, js/helis.js, js/motor.js). Use when a car feels wrong, a new car, bike, boat or helicopter is wanted, or handling numbers change.
---

# Vehicle handling

Read `open-world-game` first. Handling is tuned, not specified: change one number, run the skid pad, compare.

## The model (js/vehicles.js)

A body on the ground plane pushed by two axles, stepped at 60 Hz, no physics library. An axle's side grip grows with its slip
angle, is greatest at 22 degrees and then falls by a fifth, so a car that lets go still answers. Grip is shared between pulling
and turning; the handbrake locks the rear wheels only. The weight sits on four springs: braking loads the front, a kerb kicks a
corner up, a wheel in the air grips nothing. To forgive: the lock shrinks with speed, the front wheels turn some way into a
slide by themselves, very large slides are damped.

`v.ctl = { throttle, brake, steer, hand }` drives any car, whoever sets it. `v.rail` cars are moved by their owner along a line
and become real for a second or two after a hard knock (`js/traffic.js`).

## Adding a vehicle

1. A row in `V.HANDLING`: mass, power, pull, top speed, grip, balance, driven wheels, height of the weight, springs, brakes, gears.
   Start from the nearest one and change only what differs. Look up the real figures of that kind of car first.
2. Its body in `assets/cars/<kind>.bin`, listed in `fleet.json` (tools and format: `tools/cars/`): several levels of detail, paint
   apart from the rest, glass, lights, plates, an inside you can see from the seat. An invented make: no badge, no grille that is
   somebody's face.
3. Its engine's sound in `js/motor.js`, its price and where it may stand in `js/mycars.js` and `js/parked.js`, its share of the
   traffic by district in `js/traffic.js`.
4. A mission's own car is a line in `V.ALIAS`, not a new kind.

## The tuning routine

`node tests/cars-check.js [kind]` drives it on the skid pad: 0 to 100, 100 to 0, steady circle, slalom, handbrake turn, how a slide
ends. Keep the rows from before and after. Then drive it in the street (`tests/stand.js` puts every kind on a real road). A car is
good when it does what its real cousin does, a little kinder, and a slide can be held and ended by somebody on a keyboard.

## Rules that are easy to break

- A ramming is a crime only when the player's own speed closes the gap. Being hit while standing still is not.
- `V.exit` must leave you beside a door, outside every wall and car.
- Damage is shown (dents, glass, smoke), a car burns before it blows, and there is time to get out.
- The camera never enters a building and hands over to the walking camera without a jump.
- Everything works with keys, a pad and touch; the phone's buttons may not cover each other sideways or upright.
- No picture may be loaded before the title for a car nobody sees there: the first five come early, the rest later.
