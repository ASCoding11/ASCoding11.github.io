# Motion library build (Agent 00X)

Bakes `../../assets/anim.json` + `anim.bin`, the 60 clips every person in the game moves with (the format is
described at the top of `../../js/anim.js`). The game never runs these scripts.

- Needs Python 3 with `numpy`, plus `curl` and `unzip` for the download.
- Sources (not committed): `fetch.sh` downloads into `$ANIM_WORK` the 28 CMU motion-capture trials named in
  `library.py` (as glTF on each capture's own skeleton, joint rotations unchanged, from the `codepawl/cmu-mocap-glb`
  dataset on Hugging Face) and Quaternius' Universal Animation Library 1 and 2 (Standard editions, CC0, from
  OpenGameArt). Licences and credits: `../../CREDITS.md`.

```
export ANIM_WORK=~/animwork
sh fetch.sh
python3 -I -B library.py /tmp/anim     # -> /tmp/anim/anim.bin + anim.json
cp /tmp/anim/anim.* ../../assets/      # then bump ANIM_VERSION in ../../js/chars.js
```

Run Python with `-I` (the downloads are outside data, so nothing is imported from the current folder or the
environment) and `-B` (no `__pycache__` in the repo). The same sources give the same bytes: a rebuild that changes
`anim.bin` means a source or a script changed.

## Files

- `library.py`: the clip list. One `dict` per clip: its name in the game, its source (`(C, trial)` for CMU,
  `(U1, clip)` / `(U2, clip)` for the two UAL files; a third number stretches the source in time, 2.0 = half speed)
  and how it is cut. `KEEP` is the takedown pair: no source has a two-person takedown, so `build.read` carries those
  two over unchanged from the library already in `../../assets`.
- `build.py`: cuts, loops, grounds and writes the clips.
  - `kind='gait'`: a locomotion loop. Finds the cleanest single stride that travels in direction `dir` (degrees:
    0 forward, 90 left) at about `speed` m/s (inside `window`, seconds), starting on the left foot's strike; joins its
    ends seamlessly, turns it to travel exactly along `dir` (if within `alignMax` degrees) and records its `speed`,
    `stride` and foot `contacts` (phase intervals), which the game uses to keep feet planted and loops in step.
  - `kind='loop_time'`: an idle loop: the window inside `t` (seconds), `lmin` to `lmax` long, whose ends match best.
  - `kind='shot'`: a one-off between `t` (seconds).
    - `inplace`: `xz` (travel kept, from the start; the default), `keep` (the same, for falls), `back` (ends where
      it began: strikes, dodges), `end` (the body ends over the root: get-ups), `xyz` (pinned, the game moves the
      body: vault, climb).
    - `face`: which way counts as forward: the start (default), a time in seconds (the baseball swing faces
      forward at contact) or `'mean'`.
    - `mirror` swaps left and right; `twist` turns a fall by that many degrees as it goes (the sideways deaths);
      `pose` keeps one frame, at that fraction of the window (aim and guard poses); `loop` marks a loop.
    - `ground`: `start` (default), `contact`, `body` (frame by frame, whatever part of the body is lowest: lying
      down) or `none` (sitting, swimming, in the air).
    - `hit=(end joint, root joint)` records `hit`, the time the limb is at full reach, a guide for the contact frame
      (`at` in `MOVES`, `../../js/chars.js`); `head` records where the head ends up (`FALLS`: fitting falls between
      walls).
  - `kind='splice'`: a shot that then falls into another clip's held pose (the face-down deaths: no capture here
    ends cleanly face down).
  - `edit={'spine': v}` keeps `v` of the clip's spine bend (the crouch walks hunch less than the capture).
- `retarget.py`: puts source motion on the agent's skeleton (`../../assets/agent.glb`, which everyone shares): each
  joint takes its source joint's world rotation through matched rest poses, and the hips move scaled by leg length.
  Joint maps: `CMU`, `UAL1`, `UAL2`.
- `loops.py`: stride finding, foot contacts, seamless loops, mirroring, resampling.
- `gltf.py`, `quat.py`: a small GLB reader and quaternion maths.

## Adding a clip

1. Find the motion: the CMU trial list (https://mocap.cs.cmu.edu/, or the dataset's `metadata.jsonl`) or the UAL
   animation viewer. Prefer motion capture for anything a person does with their whole body.
2. Add a line to `LIB` in `library.py`, and run `sh fetch.sh` again for a new CMU trial.
3. Build, copy, bump `ANIM_VERSION`, and watch it in the game (`?test` on localhost gives `window.__RP__`).
4. Add the trial or clip to `../../CREDITS.md`.
