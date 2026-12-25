# Smart bots

`e63334287a3deaa3/` · [All notes](../../README.md)

Arjun's plan (December 2026) to give every game with computer-controlled characters bots that decide well: a behavior
tree outside, utility scoring inside (the `ai-behavior-trees-utility-ai` skill), as Hunger Trials gets first. Each game
is its own project with its own team (the `agent-team` skill, which says how big) and its own pull request.

**What every game's bots should do:** pick sensible targets, know only what a player in their place could know, choose
between the few things that make sense in that game (press or hold back, attack or defend, risk or safety) and stay
beatable. Easy must not get harder. What bots look like, what is saved and what is sent between players stay as they
are. A sport or a racer needs different choices from a shooter: copy the method, not Hunger Trials' numbers.

**Order.** One game at a time, or two where the machine allows it, since each needs whole matches played before and
after. Hunger Trials goes first and must pass before the next one starts, because the others build on what it teaches.
Mark each line when it is merged.

1. **First:** Hunger Trials (under way).
2. **Shooters and fighters:** Shell Crackers, Blockstorm, Battle Royale, Bed Battles, Sky Duel, Backrooms 1v1–4v4,
   Smash Dudes, Lokop, WWII: Frontline, WWII: Ironwing, WWII Frontline: Warzone.
3. **Sports and duels:** Boostball, Rimshot, Sandspike, Glidepuck, Sumo Duel, Tank Duel, Blitzline, Fastbreak,
   Pitchside, Golf Tour.
4. **Racing:** Slipstream, Rumble Karts, Slide Squad, Full Paddock.
5. **Party, arena, cards and words:** Props vs Hunters, Tumble Trials, Chromaflage, Slither Snake, Patch Attack, Road
   Rascals, Curb Club, Showdown, Puffer Party, Deepword.
6. **Enemies, guards and monsters:** Agent 00X, Longspur, Wet Paint, Dark Splash, Backrooms Escape, Stringwatch, Long
   Hunt, Groundbreaker, Thunderwake, Threeline, Stormrig, Grand Burglary.

**Before starting a game,** look for open pull requests on it and let them merge first (Stormrig, Grand Burglary,
Warzone and Deepword had some on 24 December 2026).

**Merging:** a change only to how bots decide merges once tested. One that touches what is sent between players, rooms,
hosts, sign-in or saved data waits for an owner, as `CLAUDE.md` says.

**Not on the list:** the puzzles, daily games, runners and obbies, the tycoon games and the study tools have nobody to play against (in many
of them "bot" is a test that checks the levels can be finished), Tower Defense's enemies follow a road on purpose, and
archived games are off the lists.
