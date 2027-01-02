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

## The team

4 members, in three levels. The director is the main session; the members below are launched from the agents named, each with its entry here as its brief. Leave a seat empty when the job doesn't touch its part.

```
Director (the main session)
├─ Build lead: The game
└─ Quality lead: Reviewer, checkers
```

**Build lead** (`build-lead`, Opus; answers to the director)
- Plans the job, gives each file one owner, checks each part and hands the whole to the quality lead.
- The parts have files of their own, so tasks on different parts can run at the same time.

**Quality lead** (`quality-lead`, Fable; answers to the director, never the build lead)
- Decides what proves the job, measures the game before anything changes, and says whether it passes.
- Starts from the game's own tests.

**The game** (`say-squish`, Sonnet; answers to the build lead)
- Files: `album.js`, `core.js`, `game.js`, `index.html`, `move.js`, `qr.js`, `show.js`, `squish.css`.
- Takes the rules and structure, and the parts without a seat of their own: sound and music; controls, screens and phones; looks.
- Done means: the job works, and every storage path, room prefix and saved-data format is as it was.

**Reviewer** (`reviewer`, Opus; answers to the quality lead)
- Has not seen the work. Reads the finished change last, against `CLAUDE.md` and this plan, and changes nothing.

**Checkers** (`checker`, Haiku; answer to the quality lead): up to three, started only for a check that is needed. They carry out checks a lead designed and never decide whether something passed: the game's tests still pass; every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

The design lead (`design-lead`, Opus) takes the reviewer's place when looks, levels or words are the main thing.

Each specialist is scored out of 100 by its own lead once its work is checked, and the lowest is cut at each review, as the `agent-team` skill says.

## How to check it

- Its own tests: `tests/` (3 files). The notes say which run with `node` alone and which need the site served.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/say-squish/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: saved data (`saysquish:`, `saysquish:mute`); opening rooms with friends (`SQ_ONLINE`). Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/say-squish.md` has what must stay true.
