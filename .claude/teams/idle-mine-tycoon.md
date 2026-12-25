# Idle Mine Tycoon: team plan

`e63334287a3deaa3/motherlode/` · agent `idle-mine-tycoon` · notes `_docs/games/motherlode.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Idle Mine Tycoon is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `index.html`, `js/bones.js`, `js/click.js`, `js/core.js`, `js/deep.js`, `js/dig.js`, `js/digjobs.js`, `js/digview.js` and 5 more. Taken by `idle-mine-tycoon`, the game's own agent, with anything no other part claims.
- **Words and Spanish:** `es.js`. Taken by a `checker` for the Spanish, the game's agent for new lines.
- **Shop, locker and looks players pick:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`.
- **Sound and music:** `js/audio.js`. Taken by a `builder`. Skills: `audio-design`.
- **Controls, screens and phones:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** `js/data.js`. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: drawing, layout and effects:** `js/art.js`, `js/looks.js`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.

## Size

- **Up to four**, with up to three Haiku checkers. It is neither 3D nor played live online, so it only counts as intensive when an owner says so.
- A small fix, a text change or a question gets no team: `idle-mine-tycoon` alone.

## The seats

| Seat | Agent | Model | Takes |
|---|---|---|---|
| Build lead | `build-lead` | Opus | the plan, who owns which file, whether a part is good enough to hand on |
| Quality lead | `quality-lead` | Fable | how it is tested, measuring before anything changes, whether it passes |
| The game | `idle-mine-tycoon` | Sonnet | rules and structure, and every part without a seat of its own |
| Reviewer | `reviewer` | Opus | reads the finished change fresh, last, and changes nothing |

The design lead takes the reviewer's seat when looks, levels or words are the main thing.

Checkers (`checker`, Haiku) carry out checks a lead designed: every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

## How to check it

- It has no tests of its own yet. The quality lead writes what proves the change before anyone builds.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/motherlode/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: its stats and leaderboard rows. Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/idle-mine-tycoon.md` has what must stay true.
