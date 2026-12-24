# Grand Burglary: next session starts here (24 December 2026, evening)

For a session that has only this repository. The longer notes are `_docs/games/slickwater-handoff.md` (what is left in the
city, versions to raise, traps) and `slickwater.md` (the game, its owners' rules). The game lies in
`e63334287a3deaa3/slickwater/`; paths below start there.

- Branch: `claude/peaceful-cori-5rai6h`, pull request 980. Last commit that changes the game: **77184f58**; the commit that adds this file only adds notes and test tools.
- Work was stopped on the owner's word to go on in Claude Code. Nothing is half written. What is half done is testing: 83 of 210
  checks and 2 of 16 missions.

## Rules to keep

- Pull request 980 does not go into `main` without an owner's yes. The question of the older outside art (77 people models,
  surface pictures, sounds, synthetic voices; see the handoff) is still open for an owner.
- The game stays in the admin-only preview, with noindex. Payments stay off. Firebase rules and config are not touched.
- Saved games lose nothing: keep the save format. Everything new is built in code, no outside models or pictures.
- Nothing from Google Maps, Street View or 3D buildings. Invented brand names. The 9/11 Memorial stays quiet. New text needs Spanish.
- Never skip the commit hook, never force-push. Other games in the repository belong to other sessions.

## Finished

- All 19 part branches that still held work are merged (action and shops had nothing new), and the city is baked again from their
  corrections. Twelve older `claude/gb-*` branches change files of the first version that no longer exist: left out for good
  (fairer, fill-gaps, fists, foot, hot-jobs, landmarks-2, low-models, lunch, medals, music, pay-hot, small).
- Houston Street goes over the FDR Drive: `js/city/overpass.js`, `tools/city/houston.py`, test `tests/overpass-check.js`.
  Cars drove every way up, round and down, and the drive both ways underneath; it passes on 77184f58.
- St Patrick's and the Oculus: their tests pass, looked at by day. A fenced lawn stood across the Oculus' Church Street door: gone.
- SONNET (43rd Street) and GALLINA (54th): looked at by day and by night, nothing to mend.
- Small: the Cellar's guests clap after a song; City Patrol can take a driver out of a long truck (`atDoor` in `js/police.js`;
  smoke passes with it, but nobody has seen an arrest).

## The 210 checks: 83 ran, 127 did not

Most ran on a396a6af or a5419d84, before the last small commits. "Old version" is 169386ab6, the lead before the merges.

- **63 pass**, with their own faults mended where the merging caused them (Times Square's signs, the cathedral's visitors, the Oculus' door).
- **13 fail, and fail the same way on the old version**, so the merging did not cause them. Some may be the test set-up without a
  browser: run them in a real one first. roads-check (bridges shut mid-river, 21 lights that clash, a deck at 0.0), cabs-check
  (too many cabs in packs on Seventh and Eighth), street-check, rooms-doors, rooms-fronts (city walls in the auction house's
  front), boards-check, cars-touch, carwash-check, doors, doubles-check, feel-check, friends-check, guns-check.
- **flinch-check fails but passes on the old version** ("there are people near"): may be chance, run it again first.
- **No verdict**: corners-check (ran out of memory), cover-check and crowd-stays (over five minutes), cars-nudge (fails, not
  compared with the old version). cans and blind-check: the tests were corrected and not run again.
- Outside the 210: smoke, list-check, cars-rows, flat-check, story-check pass; traffic-check passes, also at Houston Street
  (`node tests/traffic-check.js 2880,3360`).

Not run yet:

cars-bridges harbor-escape harbor-police helis-phone helis highline-people hung-check idlers-check inside-check jobs-
check jump-check kinds-check landings-check landmarks-drive landmarks-hudson landmarks-local landmarks-plaza
landmarks-un landmarks-walks lanes-check ledge-check lots-check marina-check mission-fights move-check outings-check
packs-check pad-check panes-check parks-check patrol-up-check people-check pier42-check places-check play-check
plazas-check police-play railcut-check railing-check ramps-check reach-check rhythm-check riders river-check roof-
check roofdoor-check roofs-check roofs rooftops-check rooms-auction rooms-bank rooms-cellar rooms-chromediner rooms-
church rooms-clear rooms-clock rooms-clockhotel rooms-concourse rooms-corner rooms-cost rooms-counter rooms-daisys
rooms-flat rooms-gallery rooms-home rooms-jewel rooms-longshelf rooms-map rooms-monarch rooms-nine rooms-office rooms-
penthouse rooms-pier rooms-quiet rooms-rob rooms-seaport rooms-shops rooms-shut rooms-sit rooms-stacks rooms-station
rooms-subway rooms-tower rooms-up rooms-upstairs saddle-check scars-check schools-check shapes-check shore-check
sights-check slab-check slips-check spots-check spots-play stand stops story-cards stranger-park street-shot stuck-
check swim-check switch-check switchyard-check tables-check terminal-check terminal-drive through-check thumb-check
thumb-fights tight-check traffic-play transit trunks-check trunks under-check units view-check villages-escape
villages-garden villages-greens walk-check wayout-check wedding-check weigh window-check yards-check

Plain-node tests (run with `node`, not through `tests/play.js`): list-check, cars-rows, flat-check, roads-check, bump-check,
cabs-check, story-check, traffic-check. Also outside the 210 and not run: cars-check, streets-check, shops-check, rooms-check,
rooms-sound, sound-check, sound-load, sound-memory, light-*, change-check, first-check, hitch-check, nan-check, long-play,
peds-play, register, real, cuts.

## The 16 missions: 2 replayed

- Golden Gull (`golden-gull`): finished, 610 s of the game, no loss. Closing Time (`closing-time`): finished, 209 s.
- Safe Deposit, The Quiet Room, Shopping List: started, stopped without a result.
- Not started on this version: the-viewing, lunch-rush, forty-seven, wedding-cake, borrowed-time, slow-tail, keep-it-running,
  evidence, dust-to-dust, last-stop, three-stories. What earlier versions showed is in `tools/story/STATE.md`; Shopping List ran out
  of time there in `hide-truck`. Safe Deposit, The Quiet Room and Borrowed Time drive at Houston Street: play them first.
- The test player says "NO WAY" inside the auction house: that is its way finding among shut doors, not a wall.
- `node tests/story-play.js golden-gull 0` with a web server on the repository's root at port 8971; what it takes is at its top.

## Still open, most important to a player first

1. The 14 missions above: one that cannot be finished matters more than anything else here.
2. The 127 checks, then the 13 old failures: guns, doors, the car wash and touch driving are felt by every player.
3. Speed: Times Square, Mulberry and Orchard Street at night, Union Square, Washington Square and others are over budget (handoff,
   "Left", 4). Never measured on a real graphics card or a phone.
4. The sound has been heard by nobody, and most new things have not been seen at night, in rain or on Low.
5. The loop on Houston Street has no painted lines, and park paths by its ramps end at a wall.
6. Shops: `shops.bin` was not built again after the merges; it needs data that is not in the repository.
7. The photo check of 1,866 fronts, the raised drive, the drive's footbridges, the Beekman (handoff, "Left").
8. The Monarch's backstage passage shows blue sky above its wall.

## Testing

With a real browser: `tests/play.js` and `tests/story-play.js` use Playwright, as their first lines say. That is the better way.

Without one, as it was done here: `tools/lead/nobrowser/run.sh` (read its top). `playwright/` there is a stand-in that loads the
page in Node with jsdom, a canvas package and headless `gl`, so tests run the real game code without drawing; `GL=1` draws the 3D
view into pictures, without the panels over it. Two or three at once are enough: more ran out of memory at 15 GB, and a test killed
that way looks like a failure (exit 137). Touch and layout tests are the least to be trusted there. `mapbox_earcut.py` beside it
stands in for the package of that name in the city tools (put the folder on `PYTHONPATH`).
