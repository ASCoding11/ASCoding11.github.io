# Idle Woodshop Tycoon: team plan

`e63334287a3deaa3/heartwood/` · agent `idle-woodshop-tycoon` · notes `_docs/games/heartwood.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Idle Woodshop Tycoon is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `index.html`, `js/badges.js`, `js/boat.js`, `js/core.js`, `js/craft.js`, `js/folk.js`, `js/game.js`, `js/gifts.js` and 7 more. Taken by `idle-woodshop-tycoon`, the game's own agent, with anything no other part claims.
- **Words and Spanish:** `es.js`. Taken by a `checker` for the Spanish, the game's agent for new lines.
- **Shop, locker and looks players pick:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`.
- **Sound and music:** `js/audio.js`. Taken by a `builder`. Skills: `audio-design`.
- **Controls, screens and phones:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** `js/bank.js`, `js/data.js`, `js/world.js`. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: models, textures and effects:** `js/looks.js`, `js/models.js`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.
- **Speed:** frame rate and load time on a phone and on a slow laptop. Taken by a `builder`. Skills: `game-performance`. No more than two browsers at once across the team.

## Size

- **Up to ten** when the job is a new mode or a major rebuild: Idle Woodshop Tycoon is 3D, which the `agent-team` skill counts as intensive. Up to ten Haiku checkers on top.
- **Up to four** for everything else, with up to three checkers.
- A small fix, a text change or a question gets no team: `idle-woodshop-tycoon` alone.

## The seats

| Seat | Agent | Model | Takes |
|---|---|---|---|
| Build lead | `build-lead` | Opus | the plan, who owns which file, whether a part is good enough to hand on |
| Quality lead | `quality-lead` | Fable | how it is tested, measuring before anything changes, whether it passes |
| Design lead | `design-lead` | Opus | the look, the feel, the levels and the words, when the job changes them |
| The game | `idle-woodshop-tycoon` | Sonnet | rules and structure, and every part without a seat of its own |
| Looks | `builder` | Sonnet | looks: models, textures and effects |
| Levels and places | `builder` | Sonnet | levels, places and content |
| Sound | `builder` | Sonnet | sound and music |
| First-time player | `builder` | Sonnet | plays it as a beginner on a phone and a laptop, without having seen the work |
| Reviewer | `reviewer` | Opus | reads the finished change fresh, last, and changes nothing |

For a job of four, keep the build lead, the quality lead, `idle-woodshop-tycoon` and the reviewer; the design lead takes the reviewer's seat when looks, levels or words are the main thing.

Checkers (`checker`, Haiku) carry out checks a lead designed: every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

## How to check it

- It has no tests of its own yet. The quality lead writes what proves the change before anyone builds.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/heartwood/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: its stats and leaderboard rows. Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/idle-woodshop-tycoon.md` has what must stay true.
