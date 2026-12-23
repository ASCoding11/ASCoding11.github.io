---
name: traffic-and-crowds
description: Change Slickwater's ambient traffic or people (js/traffic.js, js/peds.js): spawning and removal, density, lanes and lights, reactions, witnesses, new pedestrian or driver behaviour. Use when streets look empty or jammed, things pop in or vanish in view, cars get stuck, or a new reaction or person type is wanted.
---

# Traffic and crowds

Read `open-world-game` first. The street only has to look alive near the player. Design before intelligence: a
short fixed list of reactions beats a clever brain.

## Spawning and removal

- Spawn far when the spot is on screen and near when it is not: `spawnSeen` and `spawnUnseen` in `TUNING.traffic`
  and `TUNING.peds`. Cars appear on lane points of the road graph, people on sidewalk lines.
- Remove at `despawnSeen`, or at `despawnUnseen` once the thing has been off screen for `grace` seconds. Nothing
  is removed the moment the player looks away, and nothing appears or vanishes in view.
- Prefer spots ahead of the player's travel so the road ahead is full at speed.
- Hard caps from `TUNING.budget`, scaled by the district's `cars` and `peds` weights. When full, the farthest
  unseen one makes way. Types come from the district's `carMix` and `pedMix`.

## Cheap simulation

- Ambient cars run on rails: lane following, a gap to the car ahead, stop lines at red and amber, a smooth arc
  through the crossroads, one approach at a time unless two facing approaches can share it. A waiting approach
  claims the next go so nobody starves.
- Only a hard hit (6 m/s or more) hands a car to full physics, for about a second, and only when
  `SW.vehicles.fullCount` allows. Going back to rails re-acquires the nearest lane with `nearestEdge` and eases on,
  with no jump.
- `veh.bumped` is a closing speed in m/s set by vehicle.js: read it, then clear it.
- People are drawn by `js/crowd.js`: 13 looks on shared shapes bent in the vertex shader, about 8 draw calls for everyone.
  peds.js only hands over where each one is and what they are doing.

## The reaction lists

Cars: brake for the player or a person ahead; honk, wait, then pull round a blocker when the oncoming lane is
clear; stop after a bump then drive on; flee fast after a hard hit; pull right for a siren. People: step aside and
look; flee from cars on the sidewalk, crashes and sirens; tumble when hit, get up and run (nobody stays down);
witness. Add a reaction as one more entry with a clear trigger and an end; do not add general planning.

## Witnesses

On a `crime` event the nearest one or two people within `witnessR` with a clear line stop, raise a phone under a
coral marker for `reportTime` seconds, then emit `ped:report`. Being hit, or the player's car passing within 4 m at
speed, cancels it. The marker is how the player learns the rule, so keep it visible.

## Never

Never leave a car stuck: off screen and still for 20 s it is removed; on screen it reverses or takes another edge.
Never let people cross against the lights into a standing queue: that deadlocked the first build.

## Check before finishing

`tests/traffic-check.js` and `tests/peds-check.js`: caps held for 3 minutes at 0, 12 and 35 m/s; every spawn and
removal logged with distance and in-view flag and asserted; no overlap; no red light run; no car still for 30 s;
people on sidewalks or crossings and outside every box; one report per witnessed crime and none without line of
sight. Then look at a screenshot of a busy street. Mean step cost in the first build: about 0.03 ms each, with
rare spikes of several ms at the first street fill that have not been traced.
