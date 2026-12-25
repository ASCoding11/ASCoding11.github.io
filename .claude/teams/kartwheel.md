# Kartwheel: team plan

`e63334287a3deaa3/kartwheel/` · agent `kartwheel` · notes `_docs/games/kartwheel.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Kartwheel is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `index.html`, `racers.js`. Taken by `kartwheel`, the game's own agent, with anything no other part claims.
- **Sound and music:** inside `index.html`. Taken by a `builder`. Skills: `audio-design`.
- **Online play:** inside `index.html`. Taken by a `builder`, and it waits for an owner. Rooms under `rooms/kw-<code>`; test with two windows in one private room.
- **Controls, screens and phones:** inside `index.html`. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** `places.js`. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: models, textures and effects:** inside `index.html`. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.
- **Speed:** frame rate and load time on a phone and on a slow laptop. Taken by a `builder`. Skills: `game-performance`. No more than two browsers at once across the team.

Nearly all of it is one file, so two agents can't edit at once: the build lead gives `index.html` to one builder at a time, or gives each a worktree of their own and joins the parts.

## Size

- **Up to ten** when the job is a new mode or a major rebuild: Kartwheel is 3D and played live online, which the `agent-team` skill counts as intensive. Up to ten Haiku checkers on top.
- **Up to four** for everything else, with up to three checkers.
- A small fix, a text change or a question gets no team: `kartwheel` alone.

## The team

9 members (three leads and 6 specialists), in three levels. The director is the main session; the members below are launched from the agents named, each with its entry here as its brief. Leave a seat empty when the job doesn't touch its part.

```
Director (the main session)
├─ Build lead: The game, Online play
├─ Quality lead: First-time player, Reviewer, checkers
└─ Design lead: Looks, Levels and places
```

**Build lead** (`build-lead`, Opus; answers to the director)
- Plans the job, gives each file one owner, checks each part and hands the whole to the quality lead.
- Nearly everything is in `index.html`, so it sets the order builders take the file in, or gives each a worktree.

**Quality lead** (`quality-lead`, Fable; answers to the director, never the build lead)
- Decides what proves the job, measures the game before anything changes, and says whether it passes.
- The game has no tests yet, so the first thing it writes is one. At most two browsers at once.

**Design lead** (`design-lead`, Opus; answers to the director)
- Decides the look, the feel, the levels and the words when the job changes them, and what players should notice. Sits out a job that changes none of them.

**The game** (`kartwheel`, Sonnet; answers to the build lead)
- Files: `index.html`, `racers.js`.
- Takes the rules and structure, and the parts without a seat of their own: sound and music; controls, screens and phones.
- Done means: the job works, and every storage path, room prefix and saved-data format is as it was.

**Looks** (`builder`, Sonnet; answers to the design lead)
- Files: `index.html`, in turn with the others.
- Skills: `game-graphics`, `game-models`.
- Done means: it looks right at a laptop size and both phone sizes, it fits what the game is based on (blocky stays blocky, real stays real), and everything is still made in code.

**Levels and places** (`builder`, Sonnet; answers to the design lead)
- Files: `places.js`.
- Skills: `level-design`.
- Done means: every level, place or question it touched can be reached and finished, and nothing that was saved for an old one is lost.

**Online play** (`builder`, Sonnet; answers to the build lead)
- Files: `index.html`, in turn with the others.
- Done means: two windows in one private room stay in step, a guest joining late sees the same match, and what is sent keeps the form older pages expect. It waits for an owner before merging.

**First-time player** (`builder`, Sonnet; answers to the quality lead)
- Has not seen the work. Plays the finished game as a beginner on a phone and on a laptop and says where it is confusing, unfair or broken. Changes no files.

**Reviewer** (`reviewer`, Opus; answers to the quality lead)
- Has not seen the work. Reads the finished change last, against `CLAUDE.md` and this plan, and changes nothing.

**Checkers** (`checker`, Haiku; answer to the quality lead): up to ten, started only for a check that is needed. They carry out checks a lead designed and never decide whether something passed: the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

**For a job of four,** keep the build lead, the quality lead, `kartwheel` and the reviewer; the design lead takes the reviewer's place when looks, levels or words are the main thing.

Each specialist is scored out of 100 by its own lead once its work is checked, and the lowest is cut at each review, as the `agent-team` skill says.

## How to check it

- It has no tests of its own yet. The quality lead writes what proves the change before anyone builds.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/kartwheel/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.
- Two windows in one private room: both see each other move smoothly, and a guest joining late sees the same match.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: what is sent between players, rooms and hosts (prefix `kw`); saved data (`kw:`). Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/kartwheel.md` has what must stay true.
