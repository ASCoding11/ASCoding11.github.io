# Curb Club: team plan

`e63334287a3deaa3/skate/` · agent `curb-club` · notes `_docs/games/skate.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Curb Club is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `core.js`, `index.html`, `main.js`. Taken by `curb-club`, the game's own agent, with anything no other part claims.
- **Words and Spanish:** `es.js`. Taken by a `checker` for the Spanish, the game's agent for new lines.
- **Shop, locker and looks players pick:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`.
- **Sound and music:** `audio.js`. Taken by a `builder`. Skills: `audio-design`.
- **Online play:** spread through the files above. Taken by a `builder`, and it waits for an owner. Rooms under `rooms/gr-<code>`; test with two windows in one private room.
- **Computer-controlled characters:** `bots.js`, `crew.js`. Taken by a `builder`. On the smart bots plan, `_docs/site/smart-bots.md`. Skills: `game-ai`, `ai-behavior-trees-utility-ai`.
- **Controls, screens and phones:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** `levels.js`. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: models, textures and effects:** `art.js`, `body.js`, `gfx.js`, `look.js`, `rider.js`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.
- **Speed:** frame rate and load time on a phone and on a slow laptop. Taken by a `builder`. Skills: `game-performance`. No more than two browsers at once across the team.

## Size

- **Up to ten** when the job is a new mode or a major rebuild: Curb Club is 3D and played live online, which the `agent-team` skill counts as intensive. Up to ten Haiku checkers on top.
- **Up to four** for everything else, with up to three checkers.
- A small fix, a text change or a question gets no team: `curb-club` alone.

## The team

10 members (three leads and 7 specialists), in three levels. The director is the main session; the members below are launched from the agents named, each with its entry here as its brief. Leave a seat empty when the job doesn't touch its part.

```
Director (the main session)
├─ Build lead: The game, Online play, Bots
├─ Quality lead: First-time player, Reviewer, checkers
└─ Design lead: Looks, Levels and places
```

**Build lead** (`build-lead`, Opus; answers to the director)
- Plans the job, gives each file one owner, checks each part and hands the whole to the quality lead.
- The parts have files of their own, so tasks on different parts can run at the same time.

**Quality lead** (`quality-lead`, Fable; answers to the director, never the build lead)
- Decides what proves the job, measures the game before anything changes, and says whether it passes.
- Starts from the game's own tests. At most two browsers at once.

**Design lead** (`design-lead`, Opus; answers to the director)
- Decides the look, the feel, the levels and the words when the job changes them, and what players should notice. Sits out a job that changes none of them.

**The game** (`curb-club`, Sonnet; answers to the build lead)
- Files: `core.js`, `index.html`, `main.js`.
- Takes the rules and structure, and the parts without a seat of their own: shop, locker and looks players pick; sound and music; controls, screens and phones.
- Done means: the job works, and every storage path, room prefix and saved-data format is as it was.

**Looks** (`builder`, Sonnet; answers to the design lead)
- Files: `art.js`, `body.js`, `gfx.js`, `look.js`, `rider.js`.
- Skills: `game-graphics`, `game-models`.
- Done means: it looks right at a laptop size and both phone sizes, it fits what the game is based on (blocky stays blocky, real stays real), and everything is still made in code.

**Levels and places** (`builder`, Sonnet; answers to the design lead)
- Files: `levels.js`.
- Skills: `level-design`.
- Done means: every level, place or question it touched can be reached and finished, and nothing that was saved for an old one is lost.

**Online play** (`builder`, Sonnet; answers to the build lead)
- Files: the part of the shared files the build lead gives it.
- Done means: two windows in one private room stay in step, a guest joining late sees the same match, and what is sent keeps the form older pages expect. It waits for an owner before merging.

**Bots** (`builder`, Sonnet; answers to the build lead)
- Files: `bots.js`, `crew.js`.
- Skills: `game-ai`, `ai-behavior-trees-utility-ai`.
- Done means: they know only what a player in their place could know, stay beatable, and Easy has not got harder.

**First-time player** (`builder`, Sonnet; answers to the quality lead)
- Has not seen the work. Plays the finished game as a beginner on a phone and on a laptop and says where it is confusing, unfair or broken. Changes no files.

**Reviewer** (`reviewer`, Opus; answers to the quality lead)
- Has not seen the work. Reads the finished change last, against `CLAUDE.md` and this plan, and changes nothing.

**Checkers** (`checker`, Haiku; answer to the quality lead): up to ten, started only for a check that is needed. They carry out checks a lead designed and never decide whether something passed: the game's tests still pass; every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

**For a job of four,** keep the build lead, the quality lead, `curb-club` and the reviewer; the design lead takes the reviewer's place when looks, levels or words are the main thing.

Each specialist is scored out of 100 by its own lead once its work is checked, and the lowest is cut at each review, as the `agent-team` skill says.

## How to check it

- Its own tests: `tests/` (2 files). The notes say which run with `node` alone and which need the site served.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/skate/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.
- Two windows in one private room: both see each other move smoothly, and a guest joining late sees the same match.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: what is sent between players, rooms and hosts (prefix `gr`); saved data (`party:name`, `skate:`, `skate:name`, `skate:preview`); its stats and leaderboard rows. Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/curb-club.md` has what must stay true.
