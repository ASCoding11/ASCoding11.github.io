# Hunger Trials: team plan

`e63334287a3deaa3/hemlock/` · agent `hunger-trials` · notes `_docs/games/hemlock.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Hunger Trials is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `index.html`, `js/combat.js`, `js/core.js`, `js/entity.js`, `js/items.js`, `js/main.js`, `js/match.js`, `js/rig.js`. Taken by `hunger-trials`, the game's own agent, with anything no other part claims.
- **Words and Spanish:** `js/es.js`. Taken by a `checker` for the Spanish, the game's agent for new lines.
- **Shop, locker and looks players pick:** `locker.js`. Taken by a `builder`. Skills: `game-ui-ux`.
- **Sound and music:** `js/sfx.js`. Taken by a `builder`. Skills: `audio-design`.
- **Computer-controlled characters:** `js/ai.js`, `js/brain.js`, `js/choose.js`, `js/goals.js`. Taken by a `builder`. On the smart bots plan, `_docs/site/smart-bots.md`. Skills: `game-ai`, `ai-behavior-trees-utility-ai`.
- **Controls, screens and phones:** `js/howto.js`, `js/ui.js`. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** `js/arena.js`, `js/cover.js`, `js/world.js`. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: models, textures and effects:** `js/body.js`, `js/fauna.js`, `js/flora.js`, `js/fur.js`, `js/fx.js`, `js/geo.js`, `js/post.js`, `js/sky.js` and 1 more. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.
- **Speed:** frame rate and load time on a phone and on a slow laptop. Taken by a `builder`. Skills: `game-performance`. No more than two browsers at once across the team.

## Size

- **Up to ten** when the job is a new mode or a major rebuild: Hunger Trials is 3D, which the `agent-team` skill counts as intensive. Up to ten Haiku checkers on top.
- **Up to four** for everything else, with up to three checkers.
- A small fix, a text change or a question gets no team: `hunger-trials` alone.

## The seats

| Seat | Agent | Model | Takes |
|---|---|---|---|
| Build lead | `build-lead` | Opus | the plan, who owns which file, whether a part is good enough to hand on |
| Quality lead | `quality-lead` | Fable | how it is tested, measuring before anything changes, whether it passes |
| Design lead | `design-lead` | Opus | the look, the feel, the levels and the words, when the job changes them |
| The game | `hunger-trials` | Sonnet | rules and structure, and every part without a seat of its own |
| Looks | `builder` | Sonnet | looks: models, textures and effects |
| Levels and places | `builder` | Sonnet | levels, places and content |
| Bots | `builder` | Sonnet | computer-controlled characters |
| Sound | `builder` | Sonnet | sound and music |
| First-time player | `builder` | Sonnet | plays it as a beginner on a phone and a laptop, without having seen the work |
| Reviewer | `reviewer` | Opus | reads the finished change fresh, last, and changes nothing |

For a job of four, keep the build lead, the quality lead, `hunger-trials` and the reviewer; the design lead takes the reviewer's seat when looks, levels or words are the main thing.

Checkers (`checker`, Haiku) carry out checks a lead designed: the tests below still pass; every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

## How to check it

- Its own tests: `tests/` (6 files). The notes say which run with `node` alone and which need the site served.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/hemlock/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: saved data (`hemlock:preview`). Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/hunger-trials.md` has what must stay true.
