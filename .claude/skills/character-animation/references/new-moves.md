# Making a move that is not there

First search the list in [sliders.md](sliders.md): a near move with four sliders changed beats a new one. `jab` with `aimUp=20` is a poke to the face, `throwGame` with `aimUp=90` a lob.

## Pose it by hand (cartoon, monsters, jokes)
`moves.js` holds the hand-posed moves and explains the numbers at its top. Three to seven poses make a move.

```js
MotionKit.key('stomp', { label: 'Angry stomp', cat: 'emote', dur: 1.1, limb: 'footR', marks: { go: 0.42, hit: 0.56 }, keys: [
  [0, {}],
  [0.38, { hips: [0.05, 0.02, 0], footR: [0.02, 0.38, 0.12, 10], bend: -8, armL: [35, 70, 0, 80], armR: [20, 80, 0, 90], fists: 1 }],   // wind-up: the far extreme
  [0.56, { hips: [0, -0.10, 0.03], footR: [0.04, 0, 0.14, 0], bend: 24, head: [14, 0, 0], armL: [14, 85, 0, 24], armR: [18, 85, 0, 24] }],   // contact
  [0.72, { hips: [0, -0.07, 0.03], bend: 18 }],                                                          // held: everything left out stays as it was
  [1.1, {}, 'reset'] ] });                                                                               // back to standing
```

A pose keeps whatever the pose before it set. `'reset'` after a pose starts again from standing.

1. **Write the two extremes first**, wind-up and contact, as far apart as the body allows. Film only those two and fix them before adding anything.
2. Give each pose one clear line from foot to fist or head. Turn hips and chest different ways.
3. Set the times: a long way in, 2-4 frames across, a hold, a slow way home.
4. Add a small pose before the wind-up going the other way, and one after contact that goes too far.
5. Offset limbs: move one hand's key 0.04-0.08 s later than the body's.
6. Marks: `go` where the swing starts, `hit` at contact; for jumps `low`, `off`, `land`, `absorb`. Sliders and events hang on these.

A loop's last pose must equal its first. Never key a straight knee under weight.

## From motion capture (realistic)
`tools/clips/` in the engine's own repo cuts captures into moves: one line in `moves.py`, then `fetch.sh` and `moves.py`. Its README has the steps. Use only sources whose licence allows it and add
them to `motionkit/CREDITS.md`. Clips from Mixamo may be used in a game but not handed out as files, so never commit them to a public repo.

What captures need: cut late and end early, make the loop meet itself, put feet on the floor, take the drift out of the travel, and mark `go` and `hit` from the hand's or foot's reach, not by eye.

## Check it
1. `node motionkit/tools/sheet.js` from the side **and** the front, on `dummy`, on the widest body (`brute`) and on the smallest (`chibi`).
2. `node motionkit/tools/audit.js yourMove --all`
3. Sliders at 0 and 100: `snap`, `load`, `exaggerate`, `gravity`. A move that breaks at 100 has a pose too close to a joint's limit.
4. `node --test tests/motionkit.test.mjs` in the engine's own repo: every move goes through the same checks.
