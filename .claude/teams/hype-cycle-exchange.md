# Hype Cycle Exchange: team plan

`hype-cycle-exchange/` · agent `hype-cycle-exchange` · notes `_docs/games/hype-cycle-exchange.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Hype Cycle Exchange is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `daily.js`, `guide/`, `index.html`, `teachers/`. Taken by `hype-cycle-exchange`, the game's own agent, with anything no other part claims.
- **Shop, locker and looks players pick:** inside `index.html`. Taken by a `builder`. Skills: `game-ui-ux`.
- **Sound and music:** inside `index.html`. Taken by a `builder`. Skills: `audio-design`.
- **Controls, screens and phones:** inside `index.html`. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Looks: drawing, layout and effects:** inside `index.html`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.

Nearly all of it is one file, so two agents can't edit at once: the build lead gives `index.html` to one builder at a time, or gives each a worktree of their own and joins the parts.

## Size

- **Up to four**, with up to three Haiku checkers. It is neither 3D nor played live online, so it only counts as intensive when an owner says so.
- A small fix, a text change or a question gets no team: `hype-cycle-exchange` alone.

## The seats

| Seat | Agent | Model | Takes |
|---|---|---|---|
| Build lead | `build-lead` | Opus | the plan, who owns which file, whether a part is good enough to hand on |
| Quality lead | `quality-lead` | Fable | how it is tested, measuring before anything changes, whether it passes |
| The game | `hype-cycle-exchange` | Sonnet | rules and structure, and every part without a seat of its own |
| Reviewer | `reviewer` | Opus | reads the finished change fresh, last, and changes nothing |

The design lead takes the reviewer's seat when looks, levels or words are the main thing.

Checkers (`checker`, Haiku) carry out checks a lead designed: the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

## How to check it

- It has no tests of its own yet. The quality lead writes what proves the change before anyone builds.
- Serve the repo (`python3 -m http.server` from the root) and open `/hype-cycle-exchange/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

Nothing in this game is shared between players or saved in a way the script could see, so a tested change merges. If the job adds online play, sign-in or saved progress, that part waits for an owner.

Only the director commits, opens the one pull request and merges. `.claude/agents/hype-cycle-exchange.md` has what must stay true.
