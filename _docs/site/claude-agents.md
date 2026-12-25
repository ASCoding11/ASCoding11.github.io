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

**Team plans (`.claude/teams/`, December 2026).** Arjun asked for the teams to be for editing the whole game, not only its
bots. So the same run of the script writes one team plan per game, under the same name as its agent: the parts the game is
made of (rules and structure, looks, levels and places, sound, online play, controls and phones, words and Spanish, shop and
locker, the characters the computer plays, and speed for 3D games), which files belong to each, who takes each, the seats for
a job of ten and of four, the game's own tests, and what waits for an owner (rooms, saved data, leaderboard rows). A file is
put in a part by the start of its name (`PARTS` at the top of the script: `net.js` is online play, `sfx.js` is sound); what
matches nothing stays with the game's own agent, and in a one-file game the parts are named as living inside `index.html`.
Each agent has a line pointing to its game's plan. A game is offered ten seats when it is 3D or played live online, as the
`agent-team` skill counts intensive, and four otherwise.

**The team in each plan (December 2026).** Arjun then asked for the teams themselves to be built out. Each plan now has the
team: every member by seat (build lead, quality lead, design lead, the game, then builders for looks, levels and places,
online play, bots, sound or controls, a first-time player and a reviewer), the agent and model that fill it, who it answers
to, its files, its skills and what done means for it, a chart of who manages whom, and the checkers. 67 games have seven to
ten members and 43 have four. **Members are entries in the plan, not agent files of their own**, on purpose: a file each would
be about 640 more files in `.claude/agents/`, and Claude Code reads every agent's description into every session. A member is
launched from one of the six role agents or the game's own agent, with its entry as the brief. Plans are always written again, so change the script, not a plan.

**The workflow (`.claude/workflows/game-team.js`).** `/game-team <game>: <job>` runs a game's team as a Claude Code dynamic
workflow: plan, measure, build each part, test, fix up to twice, review, one report. It never commits or merges. Its steps
are checked by `node .claude/scripts/game_team_check.mjs`, which runs the script with stand-ins for Claude Code's `agent()`
and `pipeline()`; **it had not been run inside Claude Code when it was written**, so try it on a small job first. Its agents
run on the session's model until each role's model is named in the script (see the comment at its top).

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
