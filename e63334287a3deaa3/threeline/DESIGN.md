# Threeline: design

A story action game about three people who each keep a city safe with the same odd gift: they can throw a **line**, a cord of living fibre
as strong as cable, that trembles when danger pulls on it. Three cities, one street plan, five chapters, about an hour.

It is an original story. The request named films about a masked hero swinging through a city; what we took is the *feel* (fast free movement, three
very different people doing one job, jokes that cover fear, home lives that pay for it) and nothing else. No masks, no spiders, no webs, no red and
blue, no borrowed villains, scenes, mottos, faces or voices. A change that makes a player say "that's him" is a bug.

## What we learned first

| From | What it says | What we did |
|---|---|---|
| Talks and write-ups on swinging games ([1](https://gdcvault.com/play/1025725/Classic-Game-Design-Postmortem-Swinging), [2](https://gist.ly/youtube-summarizer/behind-the-scenes-spider-mans-realistic-swinging) second hand, [3](https://gdcvault.com/play/1026422/Concrete-Jungle-Gym-Building-Traversal) abstract only) | Lines must hold to buildings; score many places against where the stick points; turn the incoming speed onto the arc; move the pivot off the wall; split the picture into down, low, up, kick; open the view with speed | `lines.js` scores faces of real boxes left and right; `body.js` turns all speed along the arc; the pivot stands 62% further out than the line's end; `cam.js` |
| [Gibbon deep dive](https://www.gamedeveloper.com/programming/deep-dive-physics-based-animation-in-gibbon-beyond-the-trees) | Real pendulums bleed speed at each grab; give it back; keep speed inside a band | energy is worked out from height, never leaked; top speed per hero |
| Trapeze ([1](https://trixcircus.com/blog/the-love-affair-between-circus-and-the-pendulum/), [2](https://noambernstein.github.io/swing.html), [3](https://en.wikipedia.org/wiki/Flying_trapeze)) | Arch on the way down, hollow at the bottom, kick up and out just before the top | poses `down, low, up`; best let-go is 42° ± 22° past the bottom |
| [Rope access](https://en.wikipedia.org/wiki/Rope_access), [positioning lanyards](https://tcimag.tcia.org/training/work-positioning-lanyards-your-third-hand) | Two ropes, each with its own anchor; a badly placed anchor swings you into things | Marlow's way of throwing (two hands, one spare line) and his argument with Dez |
| [Free running](https://en.wikipedia.org/wiki/Parkour) | Roll over one shoulder; land precisely | a fast landing rolls and keeps the speed; a slow drop lands low |
| Companions ([1](https://gamedeveloper.com/design/why-friendly-ai-cheat-in-ghost-recon-wildlands), [2](https://ar5iv.labs.arxiv.org/html/1808.09079)) | Do not steal the scene; cheat when nobody looks; never let the player lose because of them | `mates.js`: they take the foes you are not hitting, do about a third of the damage, catch up out of sight, cannot be knocked out |
| Critics on stories where versions of one hero meet ([1](https://www.denofgeek.com/movies/everything-everywhere-doctor-strange-why-we-love-multiverses/), [2](https://escapistmagazine.com/why-the-multiverse-is-the-future-of-shared-universe-storytelling)) | People like the comparing, and seeing one wound in different bodies; cameos without a relationship feel hollow | all three failed one night and carry it differently; the meeting costs something |
| Neon mixed-use towers ([1](https://repository.tudelft.nl/record/uuid:780a287c-0f95-4d1f-9cf8-68369c05773e), [2](https://keithtam.net/category/signage/)) and planted towers ([1](https://www.ura.gov.sg/Corporate/Resources/Ideas-and-Trends/Skyrise-Greenery), [2](https://world-architects.com/en/architecture-news/reviews/interplay-of-lines)) | Low busy base with thin towers on it, signs hung out over the street; terraces, green walls and garden bridges | `city.js` styles `neon` and `glass`; `brick` from elevated-railway districts |

## The people

All three are made to be told apart as black cut-outs: wide, long, small.

- **Marlow Reddick**, 44, mends trams at night in the **brick** city. Twenty years at it, a bad knee, kind. Moss green work coat, cream cord. Two-handed heavy swings; lines thick enough to hold a wall up. Carries: twelve years ago a footbridge came down; he held a tram with 31 people on it and could not also hold the bridge.
- **Dez Okoro**, 23, courier in the **neon** city. Never stops moving or talking. Charcoal, magenta, a long scarf. Fast, long, showy; the faster, the harder the blow. Carries: the one night he sat down, the Arcade burned.
- **Pip Lindqvist**, 15, first winter at it, **glass** city. Clever, over-prepared, wants to be asked. Yellow coat, white cord. Traps, bouncers, a kite. Carries: nothing yet, and is afraid of that.
- **Ada Quill**, grey hair, ink-black coat, tape measure, pincushion. Planned one street plan that became three cities. In Brick her daughter Nell was on the footbridge. In Glass it was Ada who died, and **Nell** is head gardener there. Ada is not cruel; she is a mother with a needle.
- At home: Benny (tram dispatcher, Marlow's oldest friend), Jo (Marlow's wife); Mags (Dez's dispatcher), Win (Dez's father, whose memory is going); Pip's mum (a doctor) and brother Teo.
- Against them: the **Clippers** (steal lines and copper, aprons and cutters) and their boss **Tolly Crake** with a hook on a chain; the **Glowjacks** (sign thieves) and **Halogen**, who can put a street out or blind it; the **Pruners** (garden machines that have forgotten what a person is) and the great one, the **Arbour**; the **Hems** (Ada's cloth people: nobody inside) and the Fitting.

## The story, beat by beat

1. **Last Tram** (brick, copper evening, Marlow). Dead line nine: learn to swing on the way to it. A lodging house wall is coming down: three braces before it goes. Clippers on the roofs. Supper on the fire escape: Jo has heard the word "soon" before. The cable wagon runs; he follows it under the tracks. The yard: Tolly Crake, three rounds. Then rain falls *up*, and a street of coloured light opens in the sky with him under it.
2. **No Stopping** (neon, rain, Dez). A parcel race. Glowjacks. A sign gantry hanging by one bolt over a noodle queue. His father at a window, who thinks he is sixteen and late. Rooftop chase. Halogen on the Big Sign: when the lights go, only the tremble of the line shows where the blow is coming from. A street of snow and glass opens.
3. **Be Home By Six** (glass, bright winter, Pip). Voice notes to a mother on shift. First flight of the kite. Pruners. The Arboretum dome with children under it: braces and bouncers. Nell Quill, who hears a woman talking through the glass at night. The race up the storm. The Arbour climbs a tower with Pip on its back. Bricks in the sky: "Oh good. Grown-ups."
4. **Selvedge** (all three cities torn and pinned together). They meet in mid air and each takes the others for trouble. They argue about how a line should be thrown. Hems. Three places at once, one each. Ada shows them what she is making and whom it is for. Marlow tries to hold the seam alone and the knee goes. Dez stops moving, for the first time, and sits with him. Somebody finally asks Pip. It clicks. The Fitting.
5. **One City** (a skyline folded into itself, streets overhead). Three seams, one in each city, with everybody at home pulling too. Ada at the Bobbin. Nell talks to her: "I'm not her. I'm sorry. I'd have liked you." Undoing it saves three cities and means the three never meet again. They undo it. Epilogue: Marlow is on time for supper; Dez sits still beside his father; somebody asks Pip. Three tugs on the line.

## Moving

| | Marlow | Dez | Pip |
|---|---|---|---|
| Run / sprint m/s | 7.6 / 10.5 | 9.6 / 13.5 | 8.6 / 11.8 |
| Top speed on a line | 35 | 41 | 36 |
| Reach of a line m | 70 | 58 | 62 |
| Gravity | 23 | 21 | 18 |
| Zip m/s | 34 | 42 | 38 |
| Wall run | 11.5 for 1.9 s | 15.5 for 3 s | 13 for 2.4 s |
| Turning on a line | slow, heavy | sharp | light, floats; a kite (hold jump in the air) |

Hold the line button and it swings, and catches the next by itself; Space lets go with a kick. Run into a wall with it held to run up. Q pulls to an
edge; jump on arrival throws you off it. C dives. V turns tricks, which mend and fill the special.

## Fighting (`fight.js`, `foes.js`)

- Tap strike: a chain of four; from up to 9 m a line pulls you in. Hold: throws them up and you go too. In the air: three quick blows and a slam. While swinging: a kick at whoever is ahead.
- **Pull** (E): yanks a light foe off balance, takes what a thrower holds, pulls you to a heavy one. Hold: **wrap**, they stand bound a few seconds and take double. Strike with dive held: **trip**.
- **Tremble**: before every blow your own line shivers and a mark shows where it comes from. Dodge in that third of a second and time slows; the next blow counts double.
- **Threads** (up to 4) come from blows and tricks; Z spends one to mend 35.
- Own move (R, when full): Marlow *Hold Fast* drags everybody within 10 m to one knot; Dez *No Stopping* touches six people before the first has fallen; Pip *Surprise* lays traps that throw them about.
- Together (G, chapters 4 and 5): three lines, one knot, everybody up and down.
- At most one foe strikes at once on Easy, two on Normal, three on Hard. Nobody dies: they are out cold, or cloth.

| Foe | Health | Does |
|---|---|---|
| hand | 42 | walks round you, swings |
| thrower | 34 | keeps back, throws; the throw can be caught with Pull and sent back |
| heavy | 150 | light blows do not stop them; bind, launch or dodge first |
| pruner | 60 | a machine on a float: dives, spins; Pull brings it down |

## Look

Brick: low copper sun, long shadows, warm haze, washing. Neon: night, rain, wet streets, cyan and magenta over dark walls. Glass: hard blue winter light, white and green, snow.
Selvedge: all three in one view, lavender thread light at the seams. Finale: gold and violet, a city for a ceiling.
The screen is a **transit map**: cream paper, ink, three coloured lines with stations. Health is a line with stops on it. Lettering: Overpass, drawn from road signs.

## Sound
All made here: effects and music by `tools/audio/` (Python, no samples), voices with Kokoro. Three instruments for three people (cello-like, plucked, glass), and all of them at once from chapter 4.

## Controls
Keys: WASD, Shift line/run, Space jump/kick off, C dive, Q zip, left mouse strike, E or right mouse pull, X dodge, R own move, G together, V trick, Z mend, F use, 1 2 3 or Tab change person, Esc pause. Never Ctrl. Pad and touch: `input.js`, `touch.js`.

## Code
Plain scripts, one name (`TL`). `core` settings, words, events · `render` picture · `world` solid boxes · `input` · `anim chars poses rag` people · `fx` · `cam` · `geo city` buildings · `body` movement · `lines` · `hero` · `foes fight mates` fighting and friends · `street` traffic and passers-by · `kit` what chapters are written with · `story` lines said · `hud menu touch` · `levels/*` · `main` loop · `boot`.
Tests: `tests/sim.js` (movement without a picture), `tests/play.js` (the real page, a step at a time), `tests/bot.js` (somebody to play it).
Budget at Medium: about 200 draws, under 400,000 triangles, a city block at a time.

See `tests/README.md` for how to run them.

## Weak spots, said plainly
- Nobody has heard it: sound levels were set by number. The voices are computer-made.
- Difficulty is a guess; only bots have fought.
- People from the library have stiff faces: no lip movement to speak of.
- Buildings are boxes with good walls. From close up, on a roof, vents and stair heads look plain.
- Rounding a corner tight against a wall the camera can still lose the hero for a moment.
