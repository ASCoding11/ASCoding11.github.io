# Say Squish!: team plan

`e63334287a3deaa3/say-squish/` · agent `say-squish` · notes `_docs/games/say-squish.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Say Squish! is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `album.js`, `core.js`, `game.js`, `index.html`, `move.js`, `qr.js`, `show.js`, `squish.css`. Taken by `say-squish`, the game's own agent, with anything no other part claims.
- **Words and Spanish:** `words.js`. Taken by a `checker` for the Spanish, the game's agent for new lines.
- **Sound and music:** `sound.js`. Taken by a `builder`. Skills: `audio-design`.
- **Controls, screens and phones:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Looks: drawing, layout and effects:** `draw.js`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.

## Size

- **Up to four**, with up to three Haiku checkers. It is neither 3D nor played live online, so it only counts as intensive when an owner says so.
- A small fix, a text change or a question gets no team: `say-squish` alone.

## The seats

| Seat | Agent | Model | Takes |
|---|---|---|---|
| Build lead | `build-lead` | Opus | the plan, who owns which file, whether a part is good enough to hand on |
| Quality lead | `quality-lead` | Fable | how it is tested, measuring before anything changes, whether it passes |
| The game | `say-squish` | Sonnet | rules and structure, and every part without a seat of its own |
| Reviewer | `reviewer` | Opus | reads the finished change fresh, last, and changes nothing |

The design lead takes the reviewer's seat when looks, levels or words are the main thing.

Checkers (`checker`, Haiku) carry out checks a lead designed: the tests below still pass; every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

## How to check it

- Its own tests: `tests/` (3 files). The notes say which run with `node` alone and which need the site served.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/say-squish/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: saved data (`saysquish:`, `saysquish:mute`, `saysquish:preview`). Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/say-squish.md` has what must stay true.
