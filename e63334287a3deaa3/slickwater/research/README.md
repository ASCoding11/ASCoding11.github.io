# What makes GTA V and GTA VI good, and what Grand Burglary takes from them

Researched on 23 December 2026. The same text is a shared document; the full notes with every source are in this folder: `gta5.md`, `gta6.md` and `craft.md` (New York, shooting, driving, police, missions and browser graphics).

## The short version

**GTA is good because many ordinary systems answer each other quickly.** No single part is the best of its kind. The driving, shooting and missions are each beaten by some other game. What nobody else matches is that a crash, a shot or a robbery gets an answer from people, police, traffic and radio within about a second.

**What GTA V got right**

- A shrunk city where buildings, people, cars, colour and sound all change together at each district border.
- Cars that forgive you, and a camera that makes modest speeds feel fast.
- Aim help you never notice, and enemies who shoot worse the more of them there are.
- Missions built from a drive with good talk, one big scene and an escape.
- A police chase you can read, hide from and win.

**What GTA VI changed**

- Police hunt a *description* of you: face, clothes, car, weapon, partner and camera footage. You escape by removing those clues one at a time.
- Everyday money comes from small robberies you scout first.
- You carry few guns, and your car boot is the locker.
- The world was raised to one standard, so no crude object breaks the picture.

**Where players are still unhappy with GTA VI, a browser game can win:** it runs at 30 frames a second, takes about 180 milliseconds to answer the stick, opens slowly, can't replay missions and leaves rich players with little to buy.

**What this means for Grand Burglary.** We can't match the ray-traced light, the cast of 33,000 or the 212 GB. The rules are cheap to copy, though, and a real New York is something neither game has. The plan is at the end of this page.

## The world

**Both cities win on density and contrast, not size.**

| | GTA V | GTA VI |
|---|---|---|
| Size | About 48 km² of land by [a fan's measurement](https://sportskeeda.com/gta/gta-5-vs-gta-4-map-size-which-game-bigger-map); the press figure is 49 square miles | About twice GTA V, by [Edge's account](https://gamingroute.com/gta-6-map-size-edge-npcs/) |
| Places you can enter | [70 to 80 at launch](https://www.player.one/gta-vi-has-more-places-players-can-enter-not-larger-open-world-compared-gta-v-says-rockstar-164328) | [Over 1,000 buildings](https://openleonida.com/news/rob-nelson-washington-post-gta-vi-33000-npcs-1000-buildings/); counts conflict |
| A full day | [48 minutes](https://gta.wiki/w/Time) | [2 hours 24 minutes](https://allgtaworld.com/guides/gta-6-weather-day-night) |
| Streets | Wide roads | [Narrower roads, more traffic](https://www.igrandtheftauto.com/gta6/news/gta-6-famitsus-full-rob-nelson-interview-translated-into-english) |

### How Los Angeles was shrunk

- The map is about [1/80 of the real county](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_V). The team cut repetition, kept the one building that defines each place, and [framed the view down each street](https://mcvuk.com/development-news/inside-rockstar-north-part-4-the-art/).
- Every block had a written brief with Street View coordinates, and scouts photographed the real spot.
- Places were built first. Missions were fitted to them afterwards.

### Why a district reads at a glance

Several things change at once at a border: buildings, pedestrians, graffiti and adverts, [the mix of cars by hour](https://red-ita.gitbook.io/traffic-plus+/learn-more/popcycle.dat), and the background sound, which is split into [949 zones](https://gta.com.ua/img/news/sound-of-gta5-gdc2014.pdf). The district's name also appears on screen as you enter.

### Weather and time

GTA V switched between presets. In GTA VI [clouds form and move](https://www.notebookcheck.net/GTA-6-s-dynamic-weather-and-water-system-to-feature-individually-moving-clouds-storms-and-waves-that-can-damage-aircraft-boats-and-the-environment.1443333.0.html), you can stand in the sun and [watch rain fall elsewhere](https://gameinformer.com/exclusive/2026/09/28/exclusive-grand-theft-auto-vi-features-tropical-storms-and-hurricanes), and streets dry slowly afterwards.

### Lessons from other New Yorks

- **True Crime: New York City** shipped a full-size, GPS-accurate Manhattan and [scored 54 to 60](https://en.wikipedia.org/wiki/True_Crime:_New_York_City), because the streets were drab and buggy. An accurate map is not enough.
- **Marvel's Spider-Man** split Manhattan into [about 800 square tiles of 128 m](https://blog.playstation.com/2018/09/06/insomniac-interview-the-tech-behind-marvels-spider-man) and kept one rough model of the whole island in memory.
- **GTA IV** worked because its team filmed real traffic and [gave each area its own look](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_IV).

**Take from this:** use the real street plan and real buildings, but spend the effort on what you see at eye level: shop fronts, signs, trees, parked cars, people and light.

## People and movement

**The player starts faster than everyone else, and passers-by never react as one crowd.**

### The leads

- GTA V built each lead on [one trait](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_V): greed, ambition or insanity. Switching between them removes long drives and [skips the flat spots](https://gameinformer.com/b/features/archive/2012/11/16/grand-theft-auto-v-reader-q-amp-a).
- GTA VI cut four planned leads to [a couple, Jason and Lucia](https://www.igrandtheftauto.com/gta6/news/gta-6-famitsus-full-rob-nelson-interview-translated-into-english), so players spend longer with each. The one you aren't playing can drive, split up or [draw the police away](https://allthings.how/gta-6-partner-menu/).

### Moving on foot

These are [starting values in GTA V's code](https://alexguirre.github.io/rage-parser-dumps/dump.html?build=3095&game=gta5); its settings files may change some of them.

| What | Value |
|---|---|
| Standing to a run | 0.5 seconds |
| Standing to a sprint | 0.75 seconds |
| Turning | 180° a second walking, 135° running, 90° sprinting |
| Player against crowd | The player speeds up twice as fast |
| Field of view | 50°, narrowing to 45° to aim |

After you shoot, the normal walk turns into [a combat jog](https://gameinformer.com/games/grand_theft_auto_v/b/xbox360/archive/2013/07/09/grand-theft-auto-v-gun-combat) without a break in stride, then relaxes.

**Response time matters more than animation.** One comparison counted the frames before a character reacts: [Red Dead Redemption 2 takes 11, Spider-Man takes 3](https://mein-mmo.de/en/red-dead-redemption-2-experte-steuerung-traege,288771). GTA VI takes [about 180 milliseconds](https://www.club386.com/gta-vi-frame-rate-drops-22fps-lower-xbox-series-s/) on Xbox Series X.

### The street crowd

- Each person waits a random 0.1 to 0.6 seconds before reacting. They watch for a second or two, then hurry off, and half of the watchers film it.
- A car at 10 m/s can make people dive clear. From 20 to 30 m/s they always try.
- GTA VI gives each pedestrian [traits for temper, aggression and what they have seen](https://gamingroute.com/gta-6-map-size-edge-npcs/).
- Its rule for quality was "lifting the floor": make showpieces simpler and [ordinary people better until they match](https://gamingbolt.com/gta-6-team-had-to-ensure-npc-encounters-wouldnt-be-as-jarring-as-in-red-dead-redemption-2).
- For cost, Assassin's Creed Unity drew [40 full people, puppets to 40 metres, then simple bodies](https://game.watch.impress.co.jp/docs/news/20150307_691715.html).

**Take from this:** react to a button within two or three frames, delay every bystander by a random fraction of a second, and hold everyone on the street to one standard.

## Driving

**GTA's cars grip long after a real tyre would let go, and the camera does the rest.**

| | A real street tyre | One stock GTA V muscle car |
|---|---|---|
| Slide angle where grip peaks | [About 3°](https://rsms.me/etc/car-physics/) | [22.5°](https://github-wiki-see.page/m/5mods/tutorials/wiki/Handling-%E2%80%90-Understanding-and-editing-GTAV's-Handling) |
| Grip at its best | About 1.0 g | 2.15 |
| Grip once sliding | Falls away | 1.75, only 19% less |

That small drop is why a slide feels safe: the car keeps turning while it is sideways, and you can catch it.

**The other tricks**

- Acceleration in m/s² is about [ten times the car's "drive force"](https://gtacars.net/gta5/glossary), and most cars sit between 1 and 4.
- Steering angle shrinks as speed rises. The handbrake locks only the rear wheels.
- Mass matters only in crashes.

**The camera sells the speed.** These are [code starting values](https://alexguirre.github.io/rage-parser-dumps/dump.html?build=3095&game=gta5):

- The view widens by up to 25% between 72 and 126 km/h.
- Shake fades in from 90 to 160 km/h.
- In a handbrake slide the camera swings round at up to 175° a second.

**GTA VI** rewrote the model per type of vehicle. Cars now [differ sharply](https://www.thedrive.com/news/gta-vi-handles-better-because-actual-racing-drivers-made-it): one spins on the spot, while a minivan ploughs wide. Reviewers place it [between GTA IV's weight and GTA V's ease](https://wccftech.com/review/grand-theft-auto-vi-review-ps5pro/).

### Traffic

- Cars appear 120 to 215 metres away and are removed beyond about 311, by [one copy of the settings](https://raw.githubusercontent.com/citizenfx/fivem/master/data/client/citizen/common/data/gameconfig.xml). Older games used full physics [only within 20 metres](https://mein-mmo.de/en/there-are-so-many-cars-in-gta-that-rockstar-needs-a-trick-to-manage-the-traffic,1191346).
- The standard way to follow the car ahead keeps [a gap of 1.5 seconds plus 2 metres](https://traffic-simulation.de/info/info_IDM.html), and treats a red light as a stopped car.

**Take from this:** peak grip at a large slide angle, a small loss past it, less steering at speed, and a camera that widens, shakes and swings.

## Shooting

**Good gun feel is mostly how the target reacts.** The weapon designer on The Last of Us Part II put it plainly: ["It is almost entirely hit reactions."](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf)

### Helping the player aim

GTA V hides a lot of help ([code starting values](https://alexguirre.github.io/rage-parser-dumps/dump.html?build=3095&game=gta5)):

- The lock finds targets within 20° of the aim, opening to 60° for anyone within 5 to 10 metres.
- The lock lets go after 2.25 seconds, so you can't just hold the trigger.
- After a kill you get 0.75 seconds to flick to the next target.
- The reticle slows near targets, and bullets bend slightly towards them.
- The reticle [turns red over an enemy and becomes an X on a kill](https://gameinformer.com/games/grand_theft_auto_v/b/xbox360/archive/2013/05/02/running-and-gunning-in-grand-theft-auto-v).

Naughty Dog also counted [shots that had just missed](https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Mattson_Derek_ASecondShot_Notes.pdf), because a player reacts to a picture that is already up to a tenth of a second old. That helps slow laptops most.

### Enemies that seem to think

| Trick | How it works |
|---|---|
| Fair crowds | From three attackers up, GTA V cuts each one's accuracy by 0.075, down to a floor of 0.05 |
| Suppression | A near miss adds 25 points, a friend's death 50 and a hit 100. At 40 the enemy ducks for at least 2 seconds |
| One may hit | Everyone fires, but [only the one holding the token can hit](http://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter33_Using_Your_Combat_AI_Accuracy_to_Balance_Difficulty.pdf) |
| Flanking | F.E.A.R. never coded it. It came from [moving to nearer cover](https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf) while a friend kept firing |
| Talking | Two-line exchanges make the group [sound organised](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter02_Combat_Dialogue_in_FEAR_The_Illusion_of_Communication.pdf), even when nothing behind them changes |

### What GTA VI added

- **Carry limits.** Long guns can't be hidden. Spares live in the car boot or [a gun-shop locker](https://www.igrandtheftauto.com/gta6/news/gta-6-famitsus-full-rob-nelson-interview-translated-into-english), and a visible shotgun can clear a street.
- **Restraint.** *Focus* slows time and marks [lethal spots red and non-lethal ones yellow](https://wccftech.com/review/grand-theft-auto-vi-review-ps5pro/). A leg shot can end a fight.
- **What critics disliked:** late enemies [soak up too many bullets](https://pushsquare.com/reviews/ps5/grand-theft-auto-6), and aiming is ["tough"](https://www.engadget.com/2323542/change-these-settings-if-you-want-gta-6-to-feel-like-old-gta/).

**Take from this:** build hit reactions before recoil and sparks, hide the aim help, and make a big group shoot worse than a small one.

## Missions and heists

**The frame hardly changes; the verb in the middle always does.** We sorted 411 on-screen orders from [61 GTA V missions on the fan wiki](https://gta.wiki/w/Missions_in_GTA_V):

| Kind of order | Share |
|---|---|
| Travel to a point | 37% |
| Fight or destroy | 14% |
| Get in, get out or park | 13% |
| Lose, leave or escape | 11% |
| Steal, fetch or use | 10% |
| Follow, chase or race | 8% |
| Look, search or wait | 5% |

So the usual shape is a drive with talk, one big scene, an escape and an arrival. Gold-medal times run from 3:00 to 21:30, with a median of 9 minutes 38 seconds.

### What makes a heist land

- **A choice that shows.** In the jewel job a hacker on 15% buys 90 seconds inside, and one on 4% buys [50](https://gta.wiki/w/Casing_the_Jewel_Store).
- **Preparation you can see later:** the van, the masks, the way in.
- **A plan that breaks.** GTA IV's bank job [escalates](https://gta.wiki/w/Three_Leaf_Clover) from vault to street fight to subway tunnel to stolen car.
- **A checkpoint after the drive.** That same mission is [hated for repeating its opening drive](https://www.thegamer.com/gta4-three-leaf-clover-bank-heist-mission/) every time you fail.

### What GTA VI changed

- 93 story missions in [five chapters](https://www.pushsquare.com/guides/gta-6-chapters-and-story-missions).
- [Fewer ways to fail](https://www.videogameschronicle.com/features/the-gta-6-spoiler-interview/). A scripted getaway became an ordinary police chase that you win however you like.
- Only the last mission [can be replayed](https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI), which players dislike.
- Critics still call some missions ["on rails"](https://gameinformer.com/review/grand-theft-auto-vi/outrageous-fortune).

### Rules worth following

1. State the goal, not the steps. One designer hunts for [the word "then"](https://www.gamedeveloper.com/design/embracing-the-chaos-freedom-as-the-cornerstone-for-open-world-mission-design) in a mission plan.
2. Never make "raised the alarm" mean game over.
3. Rest between peaks, and never use the same obstacle twice running.
4. Keep eyes on the world. Players complain of being [glued to the minimap](https://www.gamedeveloper.com/design/opinion-the-tragedy-of-i-grand-theft-auto-v-i-).
5. Save after every drive, after each step and at the twist.

**Take from this:** missions of 8 to 12 minutes, a new verb each time, a choice before each big job, and every mission replayable.

## The wanted system

**GTA V made the chase readable. GTA VI made it a puzzle.**

### GTA V: hide from what they can see

| Stars | Hidden time to escape | Response |
|---|---|---|
| 1 | 30 s | One or two cars that try to arrest you |
| 2 | 37.5 s | Three or more cars; they shoot, ram and wait in ambush |
| 3 | 45 s | Helicopter, roadblocks, spike strips |
| 4 | 56.25 s | Tactical teams, two helicopters |
| 5 | 82.5 s | No limit on units |

Times come from the [game's settings file](https://gtamods.com/wiki/Dispatch.meta) and responses from the [fan wiki](https://gta.wiki/w/Wanted_Level_in_GTA_V).

The chases stay close because [the police cheat](https://alexguirre.github.io/rage-parser-dumps/dump.html?build=3095&game=gta5):

- Their engines gain up to 15 times normal power as you pull away.
- They aim to sit 15 metres behind you, and try one aggressive move every 3 to 5 seconds.
- A reported crime takes 10 seconds to land, which leaves a moment to slip off.

### GTA VI: remove the clues

Stars only set the size of the response. Icons under them show [what police can recognise you by](https://www.pushsquare.com/guides/gta-6-wanted-level-and-heat-explained):

| What they know | How you clear it |
|---|---|
| Face | Hat, glasses, mask or a haircut |
| Clothes | Change outfit; keep a spare in the boot |
| Car | Respray it or swap it |
| Weapon | Holster it, or lock it in the boot |
| Seen as a pair | Split up |
| Camera footage | Destroy the recorder on the spot |

- A crime needs evidence: a witness, an alarm or a camera. If you leave before officers arrive, [they investigate the scene, not you](https://beebom.com/gta-6-wanted-system-explained/).
- The crime scene stays "hot". Go back while you still match the description, and the chase restarts.
- [Chases are built to be escaped](https://www.techradar.com/gaming/gta-6-dev-says-removing-cops-from-the-players-radar-created-some-really-memorable-and-epic-chases-and-escapes-the-player-needs-to-now-use-the-awareness-threat-indicators-to-help-them-evade-or-change-their-appearance-outrig). Police are off the radar, so you read warning markers on screen. Their cars miss corners, unfit officers give up, and dogs arrive if you get too comfortable.

Cyberpunk 2077's rebuilt police borrowed from [Pac-Man's ghosts](https://ixbt.games/en/news/2025/12/04/policiia-cyberpunk-2077-poxorosela-blagodaria-pac-man-cdpr-obieiasnila-kak-nastraivala-strazei-poriadka.html): one car chases, another cuts you off, and they always try to leave one way out.

**Take from this:** this is the best idea in either game and one of the cheapest to build. It needs a few on/off clues, a hot circle on the map, and pursuers who make mistakes on purpose.

## Graphics and technology

**Light, materials and haze carry the picture. Detail comes after them.** One comparison found GTA V's PC upgrade has ray-traced light similar to GTA VI's, yet VI looks more convincing because its [models, materials and people are better](https://www.notebookcheck.net/GTA-6-How-does-PS5-compare-to-GTA-5-Enhanced-on-PC.1385330.0.html).

### How GTA V draws a frame

- One daytime frame on PC used [4,155 draw calls](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/): about 1,900 for the scene, 1,000 for sun shadows and 650 for water reflections.
- A whole hill district far away is [one draw call of 2,500 triangles](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/).
- Every distant street lamp is a flat glowing square. Far cars are only their headlights.
- Detail levels fade through a checkerboard, so nothing pops.

### Why GTA VI looks new

This is our reading of its trailers and the technical write-ups:

1. Nothing floats: every object has a soft dark contact with the ground.
2. Colour travels between neighbouring surfaces.
3. You can see the air around lamps and over distance.
4. Surfaces have a history: wet, drying, dusty.
5. Everything is at the same level, so nothing breaks the picture.

The price is frame rate. PS5 runs [mostly at 30](https://www.gtaboom.com/digital-foundry-finds-that-gta-6-indeed-runs-best-on-ps5-pro-b72f), and Rockstar says even the PS5 Pro's processor [can't run the simulation faster](https://wccftech.com/rockstar-ps5-pro-cpu-not-powerful-grand-theft-auto-vi-complex-simulation-60-fps-hopes/).

### What a browser can do

| GTA technique | Browser version |
|---|---|
| Ray-traced bounce light | Shade worked out from the real height of every building, with sky and ground colour in the ambient light |
| Ray-traced window reflections | Windows that reflect the actual skyline, found from the same height map |
| 1,000 interiors | Rooms painted behind each window by the shader, plus a few real interiors for jobs |
| Four shadow ranges | One sharp range near you, and the height map for everything beyond |
| 4,155 draw calls | About 100 to 400, by drawing thousands of walls and props in one go |

The newer WebGPU renderer isn't the answer yet. In [one test](https://discourse.threejs.org/t/webgpu-performance-issue/87939) it drew 5,000 objects at 140 frames a second against 350 for the older renderer.

**Take from this:** spend on sunlight, tower shadows, contact shade and haze first.

## Sound, radio, phone and screen

**Sound does more to place you than any building does, and the best interface is one that hides.**

### Sound

- **Radio.** GTA V launched with [15 music and two talk stations](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_V) and 241 licensed songs. Music plays in the car, and the score takes over when you step out.
- **A score in layers.** Each piece is split into [eight parts](https://gta.com.ua/img/news/sound-of-gta5-gdc2014.pdf), and the game's mood decides which ones play. Police music has special layers for when you are hidden.
- **Traffic at three distances**, plus a general city noise. Only your own engine gets the detailed treatment.
- **The police scanner** reads out [your car's colour and model](https://gta.wiki/w/Police_Scanner), so players learn what the police know by listening.
- **Gunshots** are a stack: [close body, click, punch, low end and tail](https://splice.com/blog/design-weapon-sound-video-games/), a few milliseconds apart.

### The screen

- Stars, health and ammunition appear only when they matter.
- The [district and street name](https://gta.wiki/w/HUD) show as you enter, and a car's name shows as you get in.
- GTA VI puts [clue icons under the stars](https://mapheist.com/en/analysis/gta-6-interface-breakdown/), a route line on the map, and an eight-slot weapon wheel.

### The phone

In GTA V it is a menu. In GTA VI [its apps replace menus](https://www.gtaboom.com/gta-6-phone-apps-fb38): scan a car for its lock, alarm and value, call a taxi, get your own car delivered, or check the bank. It doesn't pause the game.

### Mistakes to avoid

- Teaching a control in [a small box that vanishes](https://www.escapistmagazine.com/how-gta-v-fumbles-on-the-easy-stuff/) while the player is driving flat out.
- Showing prompts [over dialogue](https://www.theguardian.com/technology/2013/sep/16/gta-5-review-grand-theft-auto-v).
- [No full button remapping](https://www.engadget.com/2323542/change-these-settings-if-you-want-gta-6-to-feel-like-old-gta/) in GTA VI.

**Take from this:** layered music that follows the chase, a scanner voice that tells you what the police know, and readouts that disappear.

## Money and things to do

**GTA VI made the small robbery the everyday job, and it is the part a small game should copy.** The usual sequence, from [three](https://www.thegamer.com/grand-theft-auto-6-complete-robbery-guide/) [separate](https://www.pushsquare.com/guides/gta-6-money-guide) [guides](https://rarethief.com/how-to-rob-stores-in-gta-vi/):

1. Scout the staff, cameras, alarm and back door.
2. Park your own car a few blocks away.
3. Go in the front with a gun on the clerk, or slip in at the back.
4. Keep everyone covered. People act when your attention drifts.
5. Empty the register, then get the safe code from the clerk or find it written down.
6. Destroy the camera footage and leave.
7. Change clothes, then sell to a fence.

Targets climb from corner shops to pawnshops, jewellers and banks. Takings run from about $2,500 for a liquor store to over $100,000 for a big bank. Every robbery asks the same good question: grab more, or go?

### Everything else

| | GTA V | GTA VI |
|---|---|---|
| Side jobs | [20 side characters and 57 random events](https://gta.wiki/w/Random_Events_in_GTA_V) | Dates, fishing, 30 races, 42 drone trials and [300 stunts](https://www.pushsquare.com/guides/gta-6-100percent-completion-checklist) |
| Buying things | Property that takes [22 game weeks](https://gta.wiki/w/Properties_in_GTA_V) to pay back | [Eight garages](https://gamerant.com/gta-6-buy-businesses/), and little else |
| Losing money | Death costs 5%, up to $5,000 | Carried cash is at risk; banked cash is safe |
| Collections | Asks for [part of a set](https://gta.wiki/w/100%25_Completion_in_GTA_V), such as 25 of 50 | A long checklist |

### Online

GTA Online was ["slowly failing"](https://gameinformer.com/b/features/archive/2017/10/23/exclusive-interview-rockstar-discusses-past-present-and-future-of-grand-theft-auto-online) until heists gave each player a distinct job. GTA VI launched with no online mode. Grand Burglary should be a strong single-player game first.

**Take from this:** a robbery loop with real choices, cash you can lose until you bank it, and a steady list of things worth buying.

## What players complain about

**Most complaints are about control and freedom, which a small team can fix.**

| Complaint | Game | Our answer |
|---|---|---|
| [No 60 frames a second](https://pushsquare.com/reviews/ps5/grand-theft-auto-6) | VI | Aim for 60, and drop detail before frame rate |
| [Slow start, long cutscenes](https://www.gamespress.com/en-US/GTA-VI-SURVEY-REVEALS-KEY-HIGHLIGHTS-FRUSTRATIONS) (28% of 303 players surveyed) | VI | In a car and in trouble within two minutes |
| [No mission replay](https://www.thenationalnews.com/arts-culture/pop-culture/2026/11/18/gta-6-reviews-metacritic/) | VI | Replay any mission from the start |
| [Nothing to buy](https://gamerant.com/gta-6-buy-businesses/) | VI | Cars, clothes, safehouses and gear at every price |
| [Missions on rails](https://bit-tech.net/reviews/gaming/xbox/grand-theft-auto-v-review/2/) | V, VI | State the goal and let the player choose the way |
| Rivals that always catch up | [VI](https://wccftech.com/review/grand-theft-auto-vi-review-ps5pro/) | Pursuers that crash and give up |
| Eyes [glued to the minimap](https://www.gamedeveloper.com/design/opinion-the-tragedy-of-i-grand-theft-auto-v-i-) | V | Route marks in the street itself |
| [Weak roles for women](https://www.theguardian.com/technology/2013/sep/16/gta-5-review-grand-theft-auto-v) | V | Women leading the crew, in full roles |
| [A torture scene](https://www.theguardian.com/technology/2013/sep/18/grand-theft-auto-5-under-fire-for-graphic-torture-scene) | V | None. This is a caper, not a gore game |

GTA VI still sits at [98 on Metacritic](https://www.metacritic.com/game/grand-theft-auto-vi/critic-reviews/), so these are cracks in a very good game, not reasons to think it is a bad one.

## Grand Burglary today, scored honestly

**The old version is a tidy prototype, not a crime game.** It works, but nothing in it would make someone tell a friend. These scores are our own judgement, where 10 is GTA V.

| Area | Score | Why |
|---|---|---|
| City | 2 | An invented harbour of plain blocks. Wide empty pavements, cartoon trees, and one look repeated |
| People | 1 | Plastic figures with no real faces and a handful of moves |
| Shooting | 0 | There are no weapons at all |
| Driving | 4 | The best part. Cars have weight, but the streets give you little to do in them |
| Police | 3 | Two levels, sight cones and a hiding clock. A fair start |
| Missions | 3 | Eight short jobs that are mostly drive there, stop, drive back |
| Light and materials | 2 | Flat colours, no dirt, no reflections, no contact shade |
| Sound | 4 | Three invented radio stations are a good base |

### Compared with the site's other two action games

- **Agent 00X** is far ahead on people, movement, cover, guns, lighting and materials. Its town is a small, hand-made place, though, and it isn't built to stream a city.
- **WWII: Frontline** (once called Midnight Ops) has the best first-person gun handling and the best battle sound. Its maps are closed levels.

So the right move is a rebuild on Agent 00X's engine, not a repaint of the old game.

## The plan for Grand Burglary

**Rebuild it on Agent 00X's engine, in the real New York, around one idea: rob a place, get clean, spend the money.**

### What we copy, in order of value for effort

1. **Clue police.** Face, clothes, car, weapon and footage, each with its own cure, plus a hot zone on the map.
2. **The robbery loop.** Scout, choose front or back door, control the room, safe, footage, getaway, fence.
3. **Escapable chases.** Pursuers who cut you off, miss corners, tire and leave one way out.
4. **Forgiving cars** and a camera that widens, shakes and swings.
5. **Hit reactions and hidden aim help**, with groups that shoot worse than one man.
6. **Eight-to-twelve-minute missions** with a new verb each time, checkpoints and replay.
7. **Carry limits**, with the car boot as locker and wardrobe.

### The map

Manhattan from the Battery to 110th Street, plus the Brooklyn and Queens waterfront, at full scale. It is built from the City's own records: 58,872 real buildings with their real shapes, heights, ages and uses, and the real streets, sidewalks, parks, trees and subway entrances. About 25 MB covers all of it, loaded in 256-metre tiles as you move.

### What we won't pretend to match

Ray-traced light, strand hair, a thousand hand-made interiors, a cast of thousands, or 60 hours of performed story. A browser game on a school laptop can't do those. We go for fewer things, all to one standard.

### Tone

A caper: tense, funny and stylish. Invented police, invented shops, no gore, and bystanders who dive clear and never die.

### The skills this needs

| Job | Skills we already have |
|---|---|
| City and light | web-3d-building-map, photoreal-materials-and-pipeline, cinematic-lighting-and-grading, weather-sky-and-atmosphere, rain-and-night-missions, realistic-trees-and-foliage |
| People | realistic-game-characters, threejs-skinned-characters, realistic-faces-skin-and-hair, realistic-locomotion-animation, ragdolls-and-hit-reactions |
| Action | gunplay-and-ballistics, shooter-enemy-ai, ground-vehicles, tactical-fps-movement |
| Story and screen | missions-and-scripted-moments, interiors-props-and-clutter, shooter-hud-and-menus, battlefield-audio |
| Keeping it fast and sound | game-render-performance, game-playtest-qa |

Two were missing, so we are writing them for the repo as we build: turning city records into a game map, and clue-based police.

## How far to trust this

**Every number links to a page we opened, but the pages differ in quality.**

- **Best:** the City's own data files, company statements, developer talks and technical studies.
- **Good for counts, weaker for timings:** the fan wikis.
- **Treat as starting points:** the "code starting values" for GTA V. They come from a public dump of one version of the game (build 3095), and its settings files can override them.
- **Second-hand:** Digital Foundry, IGN and Eurogamer could not be opened for GTA VI, so their findings come through outlets that summarised them. Kotaku's pages were read through a question-answering tool.

**What we could not confirm**

- Walking and running speeds in either game, in metres per second.
- The exact area of either map, or a settled count of GTA VI's interiors.
- How many people GTA VI shows at once, and its loading times.
- Any measured frame rate for a WebGL city on a school laptop. We will have to measure our own.

The three full notes behind this page, about 19,000 words with every source listed, are kept with the game's code in `e63334287a3deaa3/slickwater/research/`.
