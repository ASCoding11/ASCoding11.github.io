---
name: vehicle-handling
description: Add a vehicle to Slickwater or change how one drives (js/vehicle.js): the arcade handling model, the per-vehicle handling table, collisions, the chase camera and getting in and out. Use when a car feels wrong, a new car, bike or boat is wanted, or handling numbers change.
---

# Vehicle handling

Read `open-world-game` first. Handling is tuned, not specified: change one number, run the routine, compare.

## The model

An arcade bicycle model on a world velocity split into forward and sideways parts, with no physics library.
Forward: engine force fading to top speed, drag, brakes, reverse. Sideways: grip removes sideways speed up to a
limit in m/s²; the handbrake or asking for more than the grip leaves a slide that recovers. Yaw rate follows
forward speed, so a sideways car cannot spin. Roll and pitch are on the mesh only. Steering lock shrinks with
speed: `tan(lock) = tan(steer) / sqrt(1 + (v / steerV)^4)`.

## Adding a vehicle

1. Add a row to `TYPES`: mass, topSpeed, accel, brake, grip, steer, steerV, drift, size, allowed colours, an
   invented name. Start from the nearest existing row.
2. Build its shape in code, facing +Z, as a row in `CARS` in `js/shapes.js` (made with `../carkit.js`): one paint mesh and
   one vertex-coloured detail mesh, each with a plainer shape for further off, pooled by type. Wheels and lamps are
   shared instanced meshes.
3. Add it to the district `carMix` rows in `city.js` if traffic should use it.
4. Run the routine below and add its numbers to the header of `tests/vehicle-check.js`.

## The tuning routine

`tests/vehicle-check.js` drives a bot round a fixed 864 m, 9-node Midtown loop and prints lap time, wall hits and
spin-outs for every type. Run it before and after each handling change and keep both rows. A change is good when
the lap is clean (0 wall hits, 0 spin-outs) and the car still slides under the handbrake and recovers within
about 2 s. Changing the bot at the same time as the car makes rows incomparable: note it when you do.

## Rules that are easy to break

- Sim levels: `full` cars are integrated from `ctrl`; `rail` cars are moved by their owner; `parked` cars are still.
  At most `TUNING.budget.fullSim` are `full`: `spawn` may downgrade, and `veh:sim` announces a later demotion.
- Collision is three circles a car against `SW.city.resolveCircle` and other cars. Check that no circle ends inside
  a box after a top-speed hit from several angles.
- Crimes (`hitcar`, `hitpatrol`, `hitped`) fire only when the player's own velocity is closing, at most once a
  second. Being rammed while still is not a crime.
- `exit()` refuses above 2 m/s and must leave the player beside a door, outside every wall and car.
- The camera uses `SW.damp` for everything, never enters a building, and keeps `SW.player.camYaw` and `camPitch`
  current so the on-foot camera takes over without a jump.

Known gaps: corners can clip about 0.3 m into a wall on a diagonal hit; `veh.health` is not used; every surface
drives like road; no frame time measured on real hardware.
