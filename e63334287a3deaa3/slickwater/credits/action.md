# Action: notes and credits

No outside models, pictures or sounds: every gun, tool and mark is made in code (`js/gunmodels.js`, `js/fx.js`); recordings come from the Sound part.

## WWII: Frontline or Agent 00X, which shoots better? (read from their code, December 2026)

**WWII: Frontline is better at the shot itself.** Every round kicks the gun on springs. The climb follows a side-to-side path you can learn, but each burst scales it at random and a slow wander is laid over it, so it is never the same twice. About 70% of the climb comes back 0.1 s after the last round and never undoes your own pull. Hot barrels smoke. Bolts are worked by hand.

**Agent 00X is better at hitting from over the shoulder.** The view snaps, slows and drifts onto a target; a near miss bends onto the body; the crosshair is the true cone of fire; rounds do not start behind a wall the muzzle pokes into; blind fire and shotguns are fair.

**Taken here:** 00X's aiming, whole. Frontline's recoil path, wander, give-back and barrel smoke. **Better than both:** the action moves (slide, pump, bolt, cylinder, tipping barrels), ammunition counts from the moment the magazine is in, empty guns lock open, the lock lets go after 2.25 s and flicks on after somebody falls.
**Still worse than Frontline:** hands. They reach for the magazine, but the fingers do not work the bolt or the shells.

## Fights (js/ai.js)
Own code, no outside material. How they think: one squad a side with a shared last-seen place; at most two or three may fire; a shout before the first
round and before any round from outside the picture; the first rounds miss, then the aim closes in while you stay in sight; cover and peeking spots come
from the city itself (`W.coverNear`), one goes round while another keeps you busy; nerve falls with friends down, wounds and no way out, and then they
give up (`g.out = 'yield'`) or run (`'run'`). Checked by `tests/fights-check.js` (`PART=front,back,nerve,quiet,fists,bot,look`).
What a plain bot with a rifle did there (three goes each): two guards 3/3, two guards and a Response 3/3, two Response and a Heavy 3/3, five at once 1/3 (one of the other two ran out of the minute, one was lost).

## Without shooting (js/player.js, `tests/hands-check.js`)
Own code; the bag and the coin are made in js/gunmodels.js. On the Use button: tie somebody who gave up, take a gun from somebody within arm's reach (a Heavy
won't let go), throw down somebody off balance or after a dodge. A gun held on somebody for half a second from behind, or when they are hurt or unarmed, and
they may give up (their own nerve decides). Melee button while keeping low with nobody near: a whistle. Coins are thrown like a brick. Either brings only the
nearest one. `player.load` from 4 kg shows a bag on the back.

## Two people (js/switch.js, `tests/switch-check.js`)
Own code; the bodies are the People part's. Until now you always had Mara's body, whoever the save said you were. Saved in `two` (the one you are not) beside
`you`. Free to change outside missions (N, or the action `switch` once input.js has one); inside them only while the story allows it.

## What stays behind (js/scars.js, `tests/scars-check.js`)
Own code; the sixteen pictures of holes, cracks and scorch marks are worked out when the game loads, nothing is downloaded. Which pane a round hit is found with
the same sums the city's wall shader uses (js/city/facade.js, shopfront.js): if the windows change there, `RP.Scars.pane` must change with them.
