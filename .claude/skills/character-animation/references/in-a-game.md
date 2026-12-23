# Putting a character in a game

`motionkit/starter.html` is a whole working page in about 60 lines. Start from it.

## Contents
Files to load · Moving · Hits · Ground · Things in hands · Online play · Many characters · Phones · Replacing a game's old animation · No three.js

## Files to load, in this order
```html
<script src="/lib/three/r187/three.min.js"></script><script src="/lib/three/r187/three-addons.min.js"></script>
<script src="../motionkit/meshopt_decoder.js"></script>   <!-- this and three-addons only for the realistic people -->
<script src="../motionkit/motionkit.js"></script><script src="../motionkit/moves.js"></script><script src="../motionkit/presets.js"></script>
<script src="../motionkit/actor.js"></script><script src="../motionkit/figure.js"></script>
```
Everything hangs on `MotionKit` and `MotionFigure`. The first file of moves is 0.4 MB, the rest 1.3 MB, and a realistic person 0.15-0.3 MB.
A drawn body is built in the browser and downloads nothing. Keep `motionkit/CREDITS.md` with the files and name the sources on a credits page.

## Moving
- `actor.go(vx, vz)` takes the wanted velocity in metres a second, world axes (x to the left of a body facing +z, z forward). It speeds up, slows down, turns, leans and picks the gait.
- `actor.speeds` has the walk, run and sprint speeds of **this** character. Use those three, so feet and ground agree. To go faster, change the kit (`stride`, `legPush`), not just the number.
- Read `actor.pos` and `actor.yaw`; do not write to the figure's group yourself. To collide, change `actor.pos[0]` and `[2]` after `update` and set `actor.vel` to the speed that is left.
- `actor.aim = angle` makes the body face somewhere else than it walks (strafing). `null` faces the way it goes. `accel`, `brake` and `turnTime` are the handling.

## Hits
```js
actor.act('light');                                         // 'light' runs through the punches in turn; a press that is a little early waits
actor.on = function (e) {
  if (e.type === 'hit') {                                   // e.limb, e.speed (metres a second)
    var p = actor.at(e.limb), foe = nearest(p, 0.6); if (!foe) return;
    var stop = Math.min(30, Math.floor(damage * 0.65 + 6)) / 60; actor.freeze(stop); foe.actor.freeze(stop);   // both stop, the game does not
    foe.actor.vel[0] += Math.sin(actor.yaw) * push; foe.actor.vel[1] += Math.cos(actor.yaw) * push;
    foe.actor.act('hurt', { now: true });
  }
  if (e.type === 'release') throwBall(actor.at(e.limb));     // the ball leaves here
  if (e.type === 'land') dust(e.force);  if (e.type === 'step') footstep(e.side, e.force);
};
```
Use the `hold` slider **or** `freeze()`, not both: `hold` freezes even when the punch hits air. For games with real targets set `hold=0` and freeze on contact.
`actor.reach('light')` gives `{ dist, side, up, time }`. Slide the attacker so the target sits at `dist` when `time` is up; under half a metre of help is not noticed.

## Ground
`actor.ground = function (x, z) { return height; }` and the feet find slopes and steps, the hips follow, and jumps go up on ledges and off them. Return the height of the floor, not of walls: stop the body at walls in the game.

## Things in hands
`fig.attach(object, 'handR')` holds a sword or ball. `fig.place('handR')` gives where it is now. In a hand x runs along the fingers (the other way in the right hand), y out of the back of it, z to the thumb.

## Online play
Send the position, the yaw, the speed and the name of each act with its start time, never the joints. Every screen runs its own Actor from those, and the same recipe
gives the same move everywhere. On this site draw others through `../netsmooth.js`. The attacker's screen decides hits.

## Many characters
A running Actor costs about 0.035 ms a frame in plain JavaScript on a server CPU; drawing costs far more. A drawn body is about 54,000 triangles as it comes (the inked one twice that), 23,000 at
detail 2 and 15,000 at 2.5, and takes a tenth to half a second to build, so build bodies behind the loading screen. For crowds: `MotionFigure.character(text, 2.5)`, update far ones every second or third frame (passing the longer `dt`), and give each a `seed` or a late start so they never march in step.

## Phones
Same code. Use detail 2 (the second number given to `MotionFigure.character`), one shadow, and pixel ratio 2 at most. On this site load `../autores.js` straight after three.js.

## Replacing a game's old animation
1. Film the old moves first, so there is something to compare with.
2. Keep the game's own movement, collisions and timers. Write the game's position into `actor.pos` and its velocity into `actor.vel` and `go()`, and use only the pose.
3. A model of its own works when its bones have Unreal, Mixamo or Rocketbox names: `MotionFigure.fromModel(gltf.scene)`. It says which bone it could not find.
4. Where the old code dealt damage on a timer, move that to the `hit` event and check the timing did not change for players: `actor.reach(role).time` is the new delay.
5. Test with two players if it is an online game, on the oldest version you support.

## No three.js
`MotionKit.Player` and `Actor` are plain numbers. After `update`, `pose.q` holds 52 local quaternions (x, y, z, w), `pose.p` the hips, and `MotionKit.fk(pose, body)` the joints' places. For a 2D game draw lines between
those places from the side: it gives a stick or paper figure with real motion.
