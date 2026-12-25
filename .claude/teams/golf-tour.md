# Golf Tour: team plan

`e63334287a3deaa3/fairwild/` · agent `golf-tour` · notes `_docs/games/fairwild.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Golf Tour is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `index.html`. Taken by `golf-tour`, the game's own agent, with anything no other part claims.
- **Shop, locker and looks players pick:** `locker.js`. Taken by a `builder`. Skills: `game-ui-ux`.
- **Sound and music:** inside `index.html`. Taken by a `builder`. Skills: `audio-design`.
- **Online play:** inside `index.html`. Taken by a `builder`, and it waits for an owner. Rooms under `rooms/gt-<code>`; test with two windows in one private room.
- **Computer-controlled characters:** inside `index.html`. Taken by a `builder`. On the smart bots plan, `_docs/site/smart-bots.md`. Skills: `game-ai`, `ai-behavior-trees-utility-ai`.
- **Controls, screens and phones:** inside `index.html`. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** inside `index.html`. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: models, textures and effects:** inside `index.html`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.
- **Speed:** frame rate and load time on a phone and on a slow laptop. Taken by a `builder`. Skills: `game-performance`. No more than two browsers at once across the team.

Nearly all of it is one file, so two agents can't edit at once: the build lead gives `index.html` to one builder at a time, or gives each a worktree of their own and joins the parts.

## Size

- **Up to ten** when the job is a new mode or a major rebuild: Golf Tour is 3D and played live online, which the `agent-team` skill counts as intensive. Up to ten Haiku checkers on top.
- **Up to four** for everything else, with up to three checkers.
- A small fix, a text change or a question gets no team: `golf-tour` alone.

## The seats

| Seat | Agent | Model | Takes |
|---|---|---|---|
| Build lead | `build-lead` | Opus | the plan, who owns which file, whether a part is good enough to hand on |
| Quality lead | `quality-lead` | Fable | how it is tested, measuring before anything changes, whether it passes |
| Design lead | `design-lead` | Opus | the look, the feel, the levels and the words, when the job changes them |
| The game | `golf-tour` | Sonnet | rules and structure, and every part without a seat of its own |
| Looks | `builder` | Sonnet | looks: models, textures and effects |
| Online play | `builder` | Sonnet | online play |
| Bots | `builder` | Sonnet | computer-controlled characters |
| First-time player | `builder` | Sonnet | plays it as a beginner on a phone and a laptop, without having seen the work |
| Reviewer | `reviewer` | Opus | reads the finished change fresh, last, and changes nothing |

For a job of four, keep the build lead, the quality lead, `golf-tour` and the reviewer; the design lead takes the reviewer's seat when looks, levels or words are the main thing.

Checkers (`checker`, Haiku) carry out checks a lead designed: the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

## How to check it

- It has no tests of its own yet. The quality lead writes what proves the change before anyone builds.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/fairwild/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.
- Two windows in one private room: both see each other move smoothly, and a guest joining late sees the same match.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: what is sent between players, rooms and hosts (prefix `gt`); saved data (`fairwild:`); its stats and leaderboard rows. Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/golf-tour.md` has what must stay true.
