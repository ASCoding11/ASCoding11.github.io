# Patch Attack: team plan

`e63334287a3deaa3/turf/` · agent `patch-attack` · notes `_docs/games/turf.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Patch Attack is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `index.html`. Taken by `patch-attack`, the game's own agent, with anything no other part claims.
- **Words and Spanish:** `es.js`. Taken by a `checker` for the Spanish, the game's agent for new lines.
- **Shop, locker and looks players pick:** inside `index.html`. Taken by a `builder`. Skills: `game-ui-ux`.
- **Sound and music:** inside `index.html`. Taken by a `builder`. Skills: `audio-design`.
- **Computer-controlled characters:** inside `index.html`. Taken by a `builder`. On the smart bots plan, `_docs/site/smart-bots.md`. Skills: `game-ai`, `ai-behavior-trees-utility-ai`.
- **Controls, screens and phones:** inside `index.html`. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** inside `index.html`. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: drawing, layout and effects:** inside `index.html`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.

Nearly all of it is one file, so two agents can't edit at once: the build lead gives `index.html` to one builder at a time, or gives each a worktree of their own and joins the parts.

## Size

- **Up to four**, with up to three Haiku checkers. It is neither 3D nor played live online, so it only counts as intensive when an owner says so.
- A small fix, a text change or a question gets no team: `patch-attack` alone.

## The team

4 members, in three levels. The director is the main session; the members below are launched from the agents named, each with its entry here as its brief. Leave a seat empty when the job doesn't touch its part.

```
Director (the main session)
├─ Build lead: The game
└─ Quality lead: Reviewer, checkers
```

**Build lead** (`build-lead`, Opus; answers to the director)
- Plans the job, gives each file one owner, checks each part and hands the whole to the quality lead.
- Nearly everything is in `index.html`, so it sets the order builders take the file in, or gives each a worktree.

**Quality lead** (`quality-lead`, Fable; answers to the director, never the build lead)
- Decides what proves the job, measures the game before anything changes, and says whether it passes.
- Starts from the game's own tests.

**The game** (`patch-attack`, Sonnet; answers to the build lead)
- Files: `index.html`.
- Takes the rules and structure, and the parts without a seat of their own: shop, locker and looks players pick; sound and music; computer-controlled characters; controls, screens and phones; levels, places and content; looks.
- Done means: the job works, and every storage path, room prefix and saved-data format is as it was.

**Reviewer** (`reviewer`, Opus; answers to the quality lead)
- Has not seen the work. Reads the finished change last, against `CLAUDE.md` and this plan, and changes nothing.

**Checkers** (`checker`, Haiku; answer to the quality lead): up to three, started only for a check that is needed. They carry out checks a lead designed and never decide whether something passed: the game's tests still pass; every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

The design lead (`design-lead`, Opus) takes the reviewer's place when looks, levels or words are the main thing.

Each specialist is scored out of 100 by its own lead once its work is checked, and the lowest is cut at each review, as the `agent-team` skill says.

## How to check it

- Its own tests: `rules.test.js`. The notes say which run with `node` alone and which need the site served.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/turf/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: saved data (`turf:`, `turf:preview`); its stats and leaderboard rows. Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/patch-attack.md` has what must stay true.
