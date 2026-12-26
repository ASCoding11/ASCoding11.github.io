---
name: traffic-and-crowds
description: Change Grand Burglary's traffic, people on the street or City Patrol (js/traffic.js, js/peds.js, js/crowd.js, js/idlers.js, js/police.js in e63334287a3deaa3/slickwater/): density by hour and district, lanes and lights, reactions, witnesses, new behaviour. Use when streets look empty or jammed, things pop in or vanish in view, cars get stuck, or a new reaction or kind of person is wanted.
---

# Traffic and crowds

Read `open-world-game` first. The street only has to be alive near the player. A short fixed list of reactions beats a clever brain.

## Coming and going

- Nothing appears or vanishes in view. A thing comes in where nobody sees it (`RP.Traffic.sees(x, y, z)` says whether a spot is on the
  screen with nothing in front), or so far away that it is a few pixels. It goes when it has been out of sight for a while.
- How many depends on the hour and the district; missions may turn it down (`.density`, `.calm(id, x, z, r)`), and must give it back.
- Anything with `keep` or `mission` set is never taken away, by anybody.

## Cars (js/traffic.js)

- On rails: a lane of the real street network, its distance kept by the "intelligent driver" rule (1.2 s and 2 m), slower into bends,
  red lights, stop signs, into a junction only when let in and when there is room on the far side.
- What blocks a lane is passed: change lane, or edge round it. A standing car, a delivery, a person: all are things to stop for.
- After a hard knock real physics has the car for a second or two, then it eases back onto its lane.
- Most jams come from three things: a lane in the data that ends in nothing, two cars each waiting for the other, an obstacle nobody
  told the traffic about. `tests/traffic-check.js` counts knots at many places and prints where; look at the place before changing a rule.

## People (js/peds.js, js/crowd.js, js/idlers.js)

- They walk from corner to corner, wait for the walk signal, stop at windows, look at phones, talk, hail cabs; others sit, wait, sell,
  play chess. They notice what happens a moment late, and not all alike: run, duck, dive, film, shout. Everybody gets up again.
- Near you they are full actors; everybody else is one draw call (`RP.Crowd`), with the same body, clothes and step, so the change isn't
  seen. New movement goes through the character-animation skill, into both.
- What makes a district is who is there and what they do at that hour: bankers with lunch, skaters, tourists looking up, a queue.

## City Patrol (js/police.js)

Witness, call, clue, search: see `open-world-game`. A person who calls it in shows a phone over their head, because that is how the
player learns the rule. Officers use the same cars, roads and eyes as everybody.

## Never

Never leave a car stuck in view: after a while it backs up or takes another way. Never let people cross against the lights into a
standing queue. Never give an officer knowledge that nobody could have told them.

## Check before finishing

`node tests/traffic-check.js` (ten simulated minutes at five places: red lights run, overlaps, cars off their lane, cars that stand too
long), then with `tests/play.js`: `traffic-play.js`, `peds-play.js`, `crowd-stays.js`, `police-play.js` (six parts), `crowd-check.js` for the
cost. Then look at a busy corner at 8:30, 13:00 and 22:00.
