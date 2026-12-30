# Greenroom: team plan

`e63334287a3deaa3/surf/` · agent `greenroom` · notes `_docs/games/surf.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Greenroom is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `index.html`, `js/core.js`, `js/game.js`, `js/land.js`, `js/ocean.js`, `js/surfer.js`. Taken by `greenroom`, the game's own agent, with anything no other part claims.
- **Words and Spanish:** `es.js`. Taken by a `checker` for the Spanish, the game's agent for new lines.
- **Sound and music:** `js/audio.js`. Taken by a `builder`. Skills: `audio-design`.
- **Computer-controlled characters:** `js/goals.js`. Taken by a `builder`. Skills: `game-ai`, `ai-behavior-trees-utility-ai`.
- **Controls, screens and phones:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** spread through the files above. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: models, textures and effects:** `js/look.js`, `js/view.js`, `style.css`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.
- **Speed:** frame rate and load time on a phone and on a slow laptop. Taken by a `builder`. Skills: `game-performance`. No more than two browsers at once across the team.

## Size

- **Up to ten** when the job is a new mode or a major rebuild: Greenroom is 3D, which the `agent-team` skill counts as intensive. Up to ten Haiku checkers on top.
- **Up to four** for everything else, with up to three checkers.
- A small fix, a text change or a question gets no team: `greenroom` alone.

## The team

9 members (three leads and 6 specialists), in three levels. The director is the main session; the members below are launched from the agents named, each with its entry here as its brief. Leave a seat empty when the job doesn't touch its part.

```
Director (the main session)
├─ Build lead: The game, Bots, Sound
├─ Quality lead: First-time player, Reviewer, checkers
└─ Design lead: Looks
```

**Build lead** (`build-lead`, Opus; answers to the director)
- Plans the job, gives each file one owner, checks each part and hands the whole to the quality lead.
- The parts have files of their own, so tasks on different parts can run at the same time.

**Quality lead** (`quality-lead`, Fable; answers to the director, never the build lead)
- Decides what proves the job, measures the game before anything changes, and says whether it passes.
- Starts from the game's own tests. At most two browsers at once.

**Design lead** (`design-lead`, Opus; answers to the director)
- Decides the look, the feel, the levels and the words when the job changes them, and what players should notice. Sits out a job that changes none of them.

**The game** (`greenroom`, Sonnet; answers to the build lead)
- Files: `index.html`, `js/core.js`, `js/game.js`, `js/land.js`, `js/ocean.js`, `js/surfer.js`.
- Takes the rules and structure, and the parts without a seat of their own: controls, screens and phones; levels, places and content.
- Done means: the job works, and every storage path, room prefix and saved-data format is as it was.

**Looks** (`builder`, Sonnet; answers to the design lead)
- Files: `js/look.js`, `js/view.js`, `style.css`.
- Skills: `game-graphics`, `game-models`.
- Done means: it looks right at a laptop size and both phone sizes, it fits what the game is based on (blocky stays blocky, real stays real), and everything is still made in code.

**Bots** (`builder`, Sonnet; answers to the build lead)
- Files: `js/goals.js`.
- Skills: `game-ai`, `ai-behavior-trees-utility-ai`.
- Done means: they know only what a player in their place could know, stay beatable, and Easy has not got harder.

**Sound** (`builder`, Sonnet; answers to the build lead)
- Files: `js/audio.js`.
- Skills: `audio-design`.
- Done means: it is made in code with Web Audio, nothing is downloaded, and mute and volume still work.

**First-time player** (`builder`, Sonnet; answers to the quality lead)
- Has not seen the work. Plays the finished game as a beginner on a phone and on a laptop and says where it is confusing, unfair or broken. Changes no files.

**Reviewer** (`reviewer`, Opus; answers to the quality lead)
- Has not seen the work. Reads the finished change last, against `CLAUDE.md` and this plan, and changes nothing.

**Checkers** (`checker`, Haiku; answer to the quality lead): up to ten, started only for a check that is needed. They carry out checks a lead designed and never decide whether something passed: the game's tests still pass; every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

**For a job of four,** keep the build lead, the quality lead, `greenroom` and the reviewer; the design lead takes the reviewer's place when looks, levels or words are the main thing.

Each specialist is scored out of 100 by its own lead once its work is checked, and the lowest is cut at each review, as the `agent-team` skill says.

## How to check it

- Its own tests: `tests/` (2 files). The notes say which run with `node` alone and which need the site served.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/surf/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: saved data (`surf:preview`). Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/greenroom.md` has what must stay true.
