# Groundbreaker: design

A story action game in five chapters. Rafa Castellan, 19, gets his grandmother's strength in the worst week of the year, learns to fly by crashing, and finds out what his grandmother has been paying to keep the world as it is.

What was asked for: the *feel* of a bright superhero world where blows have weight, powers come late, flying is learned by falling and the strongest, best-loved hero turns out to be the problem. Nothing is taken from any show or comic: not a name, a costume, a look, a plot turn, a scene or a line. If something here reads as somebody else's, change it.

The owner asked for two things in December 2026: a lead who looks like the hero of a comic book, and less story between the fights. So the lead is Rafa (he was a 17-year-old girl in a windbreaker before), and a scene says what it must in a few short lines. Keep it that way: when a scene grows, cut. And nobody has to sit through one: a press of Space ends it and leaves two lines on a slide with what matters (`js/recaps.js`), so a scene can never hide the one thing a player must know.

Marked **(source)**: from the reading listed at the end. Everything else is our own decision.

## The idea in one paragraph

Twenty-five years ago something came to take a tenth of everything: the **Tally**. The city's hero, **Mainstay**, ended "the Long Night". That is what the statues say. The truth is that she lost, and made terms. The Tally takes its due a little at a time, as disasters, and Mainstay arrives just too late. She has kept the count. She has saved hundreds of millions of people by paying in hundreds, and **her sums are right**. She is also the grandmother who makes soup on Sundays. The game never answers her with a cleverer sum. It answers her with the people who were never asked.

## How it ends, and why it works

The Tally are accountants. They take a tenth because taking it costs them less than it is worth. Marisol fought them alone, so they only ever had to price one person. In chapter 5 everybody ever too weak to matter turns up: a cook who can't be moved, a driver with nine seconds of bubble, a man who takes away sound, firefighters, the people off the bus. Each one adds a little to the price of collecting, until the account is not worth keeping. It is **written off**. Nobody out-punches the arithmetic; they change it. In the last beat Marisol, who thought she was the only number that counted, holds up the sky with everyone else.

## Tone

Full daylight and clear colour; damage is a shock. Weight comes from distance, sound, silence, dust, what is broken and who is hurt. No gore, no swearing. People die in this story and it is said plainly, never shown. Funny in the way tired people at work are funny.

## Cast

| Who | What they do | How they look |
| --- | --- | --- |
| **Rafa Castellan**, 19 | Jumps, then flies, then hits. Stubborn, quick, late for everything | Long legs, wide shoulders, short dark hair, a nick in the left brow. A fitted suit, tomato red breaking off in splinters into plum at the arms and sides, cream cuffs, no mask, cape or letter. One thing marks it: a cream **crack** from the left shoulder to the right hip, which lights up with whatever he is putting into a blow, a lift or a leap. It tears through the story. Until Marisol gives it to him in chapter 1 he has a T-shirt, jeans and trainers on. Never yellow with blue or black, and no goggles |
| **Marisol Castellan, "Mainstay"**, 68 | The strongest person alive. Never hurries, never raises her voice | Bottle-green jacket over ivory, brass belt, silver braid |
| **Olu Adeyemi-Grant, "Stopgap"** | Drives the 14 bus. Can hold a bubble the size of a bus for nine seconds | Blue driver's overalls, yellow armband |
| **Dot, "Doorstop"** | School cook. Once she stands still, nothing can move her | Rust hooded top, yellow armband |
| **Wen, "Hush"** | Piano tuner. Takes the sound out of a place | Cardigan, yellow armband |
| **Captain Ruth Adeyemi** | Fire service. Olu's aunt. Runs the scene, not the heroes | Turnout coat |
| **The Tally** | Come to collect | Black, polite, faceless, the running total chalked on them |

Olu, Dot and Wen call themselves **the Second Shift**: they turn up after Mainstay has left and do the rest of the job.

**Marisol never throws a punch.** In chapter 4 she catches, holds, and sets Rafa down. It is Rafa's own missed blows that break the city. That is far worse than being hit.

## The Tally

They come in kinds: **strays** (beads that watch and count: there is one at every disaster in chapter 2, and that is the clue), **clerks** (thin, quick, throw chalk), **collectors** (tall, patient; lay a hand on you and you go through a building), the **assessor** (chapter 5's boss), and the **Abacus**, which hangs over the sea. They do not bleed. A beaten one is rubbed out: chalk dust.

They speak in full sentences, all with one voice, and always say please.

## Powers, with numbers (all in `TUNING`, js/core.js)

| Power | Feel | Numbers | From |
| --- | --- | --- | --- |
| Leap | Coil, crack the road, go | up to 58 m/s after .95 s | ch 1 |
| Flight | The way he goes lags behind where he points. Turning costs speed. Keeps his momentum **(source: Iron Man VR team)** | cruise 48 m/s, push to 138, sound barrier at 112 | ch 1, badly; well by ch 3 |
| Skim | Under 6.5 m and fast, the road comes up behind him | from 44 m/s | ch 1 |
| Going through | Over 34 m/s walls break, and each one costs speed | | ch 1 |
| Punch | Two jabs and a throw. The world stops for both of them for 2–7 frames, longer for harder blows. Look at somebody further off and he flies at them, fist first | 15, 15, 30; from 40 m | ch 2 |
| Fist to fist | Punch just as their palm or their reckoning comes: his beats it | ×1.6 | ch 3 |
| Haymaker | Hold. Sends them through buildings, up or into the street: where he looks | 52, 84 m/s | ch 2 |
| Go after them | Punch again while they are in the air: up to four, each somewhere else | 34 + 7 each | ch 2 |
| Clap | Knocks back a crowd, blows out fire | 24 m, every 5 s | ch 2 |
| Slam | Drop from high up | 58 over 12 m | ch 2 |
| Pick up | Cars, lorries, dazed collectors. Throw | | ch 2 |
| **Get up** | Down is not out. Hold on and rise: each time a little stronger, with less suit left | +8% each time | always |

**Getting up is the heart of it.** Each save point gives four (normal), two (hard) or no limit (easy). Holding on takes a little longer every time.

## The city

Verrano: a sunny port. Old town by the sea (shutters, two to five floors), brick to the west, glass downtown, a plaza with Mainstay's statue. One map for all five chapters, with different streets busy, broken or empty. Everything standing can be broken: buildings are cut into 4 × 4 × 3.6 m pieces ahead of time, as in *X-Morph: Defense*, which used equal blocks and covered the change with a blast about the size of one **(source)**; the change to broken pieces is hidden by dust and pieces go after a while **(source: Game Maker's Toolkit)**. A floor with too little left under it comes down.

From chapter 3 the streets have been cleared before a big fight, and the game says so. In chapters 1 and 2 the holes Rafa leaves are counted, in the papers.

## Look

Comic drawing, our own: one hard step from light to shade whose edge breaks into pen strokes; shade is violet, never grey; ink lines; a drawn star for a few frames where a big blow lands; umber only inside broken things. The display is torn newsprint and marker pen, because the story is told by a newspaper that gets it wrong.

## The five chapters

Each part ends at a save point.

### 1. Late
1. **The 14 bus.** Front page: MAINSTAY HOLDS UP FERRY ROOF. Rafa runs for the bus, Gran on the phone. *Learn: walk, run, use.*
2. **The flyover.** A lorry goes through the barrier; the bus hangs over the edge. Rafa grabs the bumper because nobody else is there. It holds. *Hold while they get out.* The last one is out; the edge goes; he falls four floors with the bus and gets up without a scratch.
3. **The roofs.** Gran arrives after it is over. She is kind, and frightened, and hides the second. "Learn to land before you learn to fly." *Leap from roof to roof after her.*
4. **Off the edge.** First flight: badly. *Fly through six marks; the last is behind a billboard.*
5. **The crane.** A real one: a man on a swinging hook over Calle Mayor. *Catch him: match his speed or it is no better than the pavement.*
6. **Soup.** The roof terrace. Papers: GROUNDBREAKER. It is not a compliment.

### 2. Small Print
1. **The depot.** The Second Shift. Olu: "She does the headline. We do the small print." *Fists, on a condemned building they have permission for.*
2. **Calle Mayor is on fire.** *Clap out fires, carry three people to the ambulances.*
3. **The quiet.** A block has come down. Search is done the real way: surface first, then listen: total silence, call, hear a tap, take a second bearing, and one person stays with whoever is found **(source: Firehouse; Popular Science; US&R)**. *Hush takes the sound away; find the tapping; lift only what must be lifted.* There are two. One of them is Mr. Salas, and the slab over him is holding up the other. They can only bring out one. Rafa stays with him.
4. **Beads.** Strays over the ruin. They have been counting. *First fight.* A clerk comes for them.
5. **Late.** Marisol lands when it is over. She knows the number before anyone tells her.

### 3. Too Late Again
1. **The map.** Nineteen disasters, a bead at each. Nineteen times Mainstay was a minute late. The next is the Alta bridge.
2. **Early.** *Race across the city before the beads close.* He gets there first, for once. The bridge is cleared by the Second Shift.
3. **Please stand aside.** A collector, then its clerks. It explains itself. It is polite. *Win.*
4. **The account.** Two more, then four. *Rise, rise again.* He is taken apart. This one is not meant to be won.
5. **The account is in order.** Mainstay arrives. They bow to her.

### 4. Terms
1. **The terrace.** The soup, the ledger, the sums. Marisol explains gently, and Rafa looks for the hole in it and there isn't one. "Then who did you ask?" He gets up to leave. He is not allowed to.
2. **Through the city.** *Hit her. You can't.* She steps aside, catches, holds; every missed blow is a building.
3. **Up.** She carries Rafa to where the sky goes black, to show him how small it is. *Hold on.*
4. **Out to sea.** Down through the clouds and into the water. *Get up. Get up again.* Each time Marisol says stay down, and each time it is more like asking. The last time, she doesn't.
5. **The beach.** The Second Shift find him. Gran has gone. The sky has a line across it.

### 5. No Deal
1. **What is owed.** The terms are broken: they come for the tenth, all of it. The Abacus over the sea. Everyone turns up.
2. **The seafront.** *Hold it with Dot, Olu and Hush.*
3. **The bridge.** Six hundred people on it. *Hold it up.* First alone; then with Dot; then with everybody off the 14 bus.
4. **The assessor.** *The big one, across the whole city.*
5. **The Abacus.** *Up, through it.* It is too heavy. Then a hand beside his.
6. **Written off.** Morning. The names read out. The 14 bus. "You're late."

## Controls

Mouse and keyboard, pad, touch. Never Ctrl. Space jump/leap, Shift fly, W push, S brake, C drop/slam, click punch/hold haymaker, right click pick up/throw, Q clap, V dodge, E use/get up.

## What was read

- How games do destruction, Game Maker's Toolkit: https://gmtk.substack.com/p/how-games-do-destruction
- Fully destructible cities at 60 fps (X-Morph: Defense): https://gamedeveloper.com/design/creating-fully-destructible-cities-while-maintaining-60fps
- How Iron Man VR nails flying, PlayStation Blog: https://blog.playstation.com/2019/07/18/how-marvels-iron-man-vr-nails-flying/ (keep forward momentum; quietly keep people off walls; less thrust in tight places)
- Collapse rescue: https://www.firehouse.com/rescue/article/10544569/building-collapse-rescue-operational-considerations and https://www.popsci.com/technology/miami-collapse-search-and-rescue-techniques/ , Wikipedia's urban search and rescue page
- Not found, so our own invention: how untrained helpers and families behave at a collapse; camera and lens figures for fast flight.
