# Motion library build (Agent 00X)

Bakes `../../assets/anim.json` + `anim.bin`, the 80 clips every person in the game moves with (the format is described at
the top of `../../js/anim.js`). The game never runs these scripts.

- Needs Python 3 with `numpy` and `scipy`, plus `git`, `curl` and `unzip` for the download.
- Sources (not committed): `fetch.sh` downloads into `$ANIM_WORK` the clips named in `library.py`, from four places: the
  Microsoft Rocketbox library (`RB`; made for the very people in the game, so its clips play on them exactly as
  authored), the 100STYLE dataset (`ST`), the CMU motion-capture database (`C`, as glTF on each capture's own skeleton
  from the `codepawl/cmu-mocap-glb` dataset on Hugging Face) and Quaternius' Universal Animation Library 1 and 2 (`U1`,
  `U2`). Licences and credits: `../../CREDITS.md`.

```
export ANIM_WORK=~/animwork
sh fetch.sh cmu ual style motion       # about 250 MB unpacked (with `people` too: what tools/chars needs)
python3 -I -B library.py /tmp/anim     # -> /tmp/anim/anim.bin + anim.json, in about 10 seconds
cp /tmp/anim/anim.* ../../assets/      # then bump ANIM_VERSION in ../../js/chars.js
```

Run Python with `-I` (the downloads are outside data, so nothing is imported from the current folder or the
environment) and `-B` (no `__pycache__` in the repo). The same sources give the same bytes: a rebuild that changes
`anim.bin` means a source, a script or the rig (`../chars/rig.json`) changed.

## Files

- `library.py`: the clip list. One `dict` per clip: its name in the game, its source (`(C, take, slow)`; `slow` is how many
  times slower the take plays than it was performed, 1 for all of them now) and how it is cut:
  - `kind='gait'`: a locomotion loop. Finds the cleanest single stride that travels in direction `dir` (degrees:
    0 forward, 90 left) at about `speed` m/s, starting on the left foot's strike; joins its ends seamlessly, turns it to
    travel exactly along `dir` (if within `alignMax` degrees) and records its `speed`, `stride` and foot `contacts`
    (phase intervals), which the game uses to keep feet planted and loops in step.
  - `kind='whole'`: the take as it is (Rocketbox's idles already loop); `loop=False` for a one-off.
  - `kind='loop_time'`: an idle loop: the window inside `t` (seconds), `lmin` to `lmax` long, whose ends match best.
  - `kind='shot'`: a one-off between `t` (seconds), or `retime`: `[(game time, take time), ...]`, which can run a take
    backwards and change its pace (the falls forward and onto the side are people getting up, run backwards).
    - `inplace`: `xz` (travel kept, from the start; the default), `keep` (the same, for falls), `back` (ends where
      it began: strikes, dodges), `end` (the body ends over the root: get-ups), `xyz` (pinned, the game moves the
      body: vault, climb, jumps).
    - `face`: which way counts as forward: the start (default), a time in seconds or `'mean'`; `mirror` swaps left and
      right; `pose` keeps one frame, at that fraction of the window (aim and guard poses); `loop` marks a loop.
    - `ground`: `start` (default), `contact`, `body` (frame by frame, whatever part of the body is lowest: lying
      down) or `none` (sitting, swimming, in the air).
    - `hit`: when the blow lands, as a time or as `(end joint, root joint)`, the moment the limb is at full reach. The
      game warps the clip so that this moment meets the blow. `head`: records where the head of a fall ends up;
      `lie`: records how a get-up starts out lying.
  - `kind='pair'`: the takedown, two people at once (`pair.py`).
  - `edit`: posture corrections laid over a clip: `lean` (the chest's mean tip forward, degrees), `face` (the way the face
    points on average, degrees above level), `steady` (how much of the head's own nodding is taken out), `hips` (the hips
    alone tipped forward), `sink` (metres lower on bent knees, over feet that stay put), `fingers` (the hands of another
    clip, for captures without any).
- `build.py`: cuts, loops, grounds and writes the clips.
- `sources.py`: reads each kind of source onto the rig; `bvh.py`, `gltf.py` and `../chars/fbx.py` read the files.
- `retarget.py`: puts source motion on the game's skeleton: each joint takes its source joint's world rotation through
  matched rest poses, and the hips move scaled by leg length. Rocketbox's clips need no matching (`from_biped`).
- `pair.py`: the takedown from behind. No source has one for two people that may be used here, so the victim's fall and
  sit are cut from two Quaternius clips and the attacker is posed around him, his hands and arm held on him by IK.
- `loops.py`: stride finding, foot contacts, seamless loops, mirroring, resampling. `quat.py`: quaternion maths.

## Adding a clip

1. Find the motion: Rocketbox's clip names, the 100STYLE styles, the CMU trial list (https://mocap.cs.cmu.edu/) or the
   UAL animation viewer. Prefer one made for these people, then motion capture, for anything done with the whole body.
2. Add a line to `LIB` in `library.py`, and run `fetch.sh` again for a new take.
3. Build, copy, bump `ANIM_VERSION`, and watch it in the game, in a real mission, from the player's own camera
   (`?test` on localhost gives `window.__RP__`). A clip that looks fine on an empty stage can still look wrong there.
4. Credit the take in `../../CREDITS.md`.
