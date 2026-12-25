# Claude agents

`.claude/agents/` · [All notes](../../README.md)

One Claude Code subagent per game: 110 since 25 December 2026, when every game got one (the two public games, the Back
Room games, the daily puzzles, and the archived and preview games). Each is named after the game's current display name
(for example `battle-royale` for `drop-zone/`, `wwii-frontline` for `ironveil/`, `game-2048` for `2048/`), so asking for
a game by the name players see finds its agent. Each one tells Claude where that game's
files, notes, card and phone row are, what it uses (three.js and which copy, Firebase rooms and prefix, relay, netsmooth,
stats, keybinds, ads, daily storage), the rules from `CLAUDE.md` that apply to it, how to test it and which skills
fit. A game on the smart bots plan (`smart-bots.md`) also gets a line pointing there and the `ai-behavior-trees-utility-ai`
skill. Nothing on the website loads them. Six more belong to the teams, not to a game:
`build-lead`, `design-lead` and `quality-lead`, who manage, and `builder`, `checker` and `reviewer`, written by hand for the `agent-team` skill.
Every file sets a `model`: Fable or Opus for those who plan and judge, Sonnet for the game agents and `builder`, Haiku for `checker`
(Arjun, December 2026; the reasons are in the skill).

**The generator.** The game agents come from `.claude/scripts/gen_game_agents.py`, which reads the notes in `_docs/games/`,
the Back Room cards, the phone page, the Daily Puzzles list, `netrelay-config.js`, the smart bots plan and each game's
code (not its tests). Run `python3 .claude/scripts/gen_game_agents.py` after adding, renaming or archiving a game:
- a game with no agent gets one;
- a renamed game gets an agent under its new name and the one under its old name is removed;
- the others are written again from today's notes and code;
- it prints what it wrote, what it renamed, and any game on the smart bots plan that it could not find.

**Agents rewritten by hand** are never written over: Slide Squad, Full Paddock, Curb Club, Greenroom, Powder Flip, Patch
Attack, Road Rascals, WWII: Frontline and Quarry have points the code can't show (which tests to run, what waits for
opening day). After editing an agent by hand, add its folder to `BY_HAND` at the top of the script; one whose "What it
uses" heading no longer says "(detected from the code)" is also left alone. When such a game is renamed, rename its file
and its `name` by hand. The other hand-set lists at the top of the script cover folders that aren't games, archived
games, genre skills and games that share data folders. A folder in the Back Room with no `index.html` is not a game.

**Why the script was mended (December 2026).** After the notes were split into one file per game it took a bold point at
the top of a game's notes for the game's name, made agents for folders that aren't games (`news`, `schools`, `replays`),
left an agent under the old name beside the new one for 13 renamed games, wrote over the hand-written agents, and said
every 3D game used three.js r128. Until then about 27 games, among them Hunger Trials, Smash Dudes, Glidepuck, Sumo Duel,
Tank Duel, Sandspike, Blitzline, Fastbreak, Pitchside, Golf Tour and Agent 00X, had no agent, so a team working on one
had no specialist who knew it.
