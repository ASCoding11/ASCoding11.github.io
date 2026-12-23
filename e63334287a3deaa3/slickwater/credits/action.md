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

## The river (js/shore.js, `tests/shore-check.js`, `tools/action/shore.py`)
Own code. The shore points and pier landings are made from `assets/city/map.png`; run the tool again when that picture changes.

## What each gun still needs from an animator
No new clips are being made for now. Today every gun shares one set of motions: the left hand is steered by sums (`js/chars.js`, "reloading: to the magazine well"),
the gun's own parts by `GM.pose` and `GM.work` (`js/gunmodels.js`), and the timing comes from `reload` in `js/weapons.js`. A new clip must fit that time, or be stretched to it.

| Gun | Seconds | Used now | Still needed |
|---|---|---|---|
| Corsa 9, Hush 22 | 1.5, 1.6 | hand to the grip, belt and back; a small kick | magazine reload with one round left, and one from empty that lets the slide go; draw and holster |
| Marrow .44 | 2.7 | the same hand path as a pistol with a magazine | swing the cylinder out, tip the cases, load, close; a heavy kick with both arms; cocking |
| Wren | 1.6 | pistol pose and path | reload under the grip; bracing for long bursts |
| Vespa SMG | 2.0 | rifle pose and path | reload with a charging handle at the end when empty |
| Tern Carbine, Gale AR | 2.3, 2.5 | rifle pose and path | reload with one left and from empty (bolt catch, charging handle), one set may serve both |
| Breaker Pump | 0.5 a shell | `shellLoad` for each shell | a start and an end to loading; the pump stroke seen in both arms |
| Twinbore Short | 2.1 | hand path only | break it open, two shells out, two in, snap shut |
| Longreach | 3.0 | rifle path, `boltCycle` | reload with the bolt open; a slower bolt with the cheek leaving the stock |
| Volt Stun Gun | 1.3 | pistol path | change the cartridge at the front |
| Things to throw | - | one `throw` for all | underarm for the coin and the smoke, a push for the door charge |

For all of them: turning on the spot with the sights up, walking backwards and sideways while aiming, leaning out of cover to each side, and going from running to aiming.
