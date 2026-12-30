---
name: agent-team
description: Run a major project on this site with a managed team of agents in three levels - a director, department leads, and specialists who do the work. Use for every major assignment from Arjun (a new game, or substantial edits to a game or the site), and whenever someone asks for an agent team, a swarm, or managers for agents. Not for small fixes, text changes or questions.
---

# Agent team

`CLAUDE.md` still applies to everyone on the team. One project has one team; two projects at once have two teams, which
share only the director.

## Who does what

| Level | Role | Decides | Doesn't |
|---|---|---|---|
| Owner | Arjun or ngcoding10 | what to make, and anything risky | |
| Upper | **Director**: the main session | the goal, the plan, who is on the team, what ships | write the big parts itself |
| Middle | **Build lead** (`build-lead`) | how it is put together, who owns which file, whether a part is good enough to hand on | talk to the owner, merge |
| Middle | **Design lead** (`design-lead`), when looks, feel, levels or words change | the look, the feel and what players should notice | change the code's structure |
| Middle | **Quality lead** (`quality-lead`) | how it is tested, and whether it passes | fix what it finds: that goes back to the build lead |
| Lower | **Specialists**: the game's own agent from `.claude/agents/`, a `builder` for a part (models, sound, levels, online play, tests), a fresh `reviewer`, and `checker`s | how to do their own part | touch files that aren't theirs |

The quality lead answers to the director, never to the build lead: whoever makes a thing doesn't get to pass it.

## Size

The director picks one of two sizes before launching anyone, and says which in the plan (Arjun, December 2026). Neither counts the director.

- **Intensive games: up to ten.** The three leads and seven specialists. A game is intensive when the work is a new game or a major rebuild and it
  is 3D and realistic, open-world, or played live online, or when Arjun says so. A usual seven: structure, behaviour or features, measuring,
  online play, speed and phones, playing it as a beginner, and a fresh reviewer. Change the seven to fit the project.
- **Everything else: up to four,** to use fewer tokens. The build lead, the quality lead and two specialists, usually one who builds and one who
  hasn't seen the work and tests or reviews it. When looks, levels or words are the main thing, the design lead takes one specialist's place.
  When in doubt, it's four.
- Start each agent when there is work for it, not before, and use fewer when fewer will do. An agent that takes over from one that was cut fills
  its place; it doesn't add one.
- **Haiku checkers come on top** (Arjun, December 2026): up to ten more on an intensive game, up to three on everything else. They run tests, add up
  results, take screenshots, compare files, and check the notes, the Spanish and the rules in `CLAUDE.md` against the change. Haiku is cheap, not free:
  each one reads the game's files again, about 100,000 tokens. So start one only for a check that is needed, and give one checker several small checks
  on the same files rather than one each. More checkers don't make browser tests faster: two browsers at a time is the machine's limit.
- **Models:** see the next section.
- Small fixes, text changes and questions still get no team.
- One team is working at a time on one machine, or two when neither is running browsers.

## Which model does what

Opus and Fable do the thinking, Sonnet and Haiku do the work that uses the most credits (Arjun, December 2026).

| Model | Roles | Why |
|---|---|---|
| **Fable** | quality lead | deciding what counts as proof, and whether it passed |
| **Opus** | build lead, design lead, `reviewer` | plans, hard faults, judging other people's work |
| **Sonnet** | the game's own agent, `builder` | writing and changing the code, and playing the game to judge it |
| **Haiku** | `checker` | carrying out checks somebody else designed |

- Each agent's file in `.claude/agents/` sets its model. A general agent runs on the main session's model unless `model` is given, so give it. The
  director is the main session, on whatever model Arjun picked for it.
- **Leads plan so that workers needn't.** A task names the files, the functions, what goes in and out, the edge cases and how to test it. Leads don't write
  the big parts: they read, decide, correct small joins and send the rest back.
- **When a worker is stuck:** after two failed tries the lead finds the cause and writes the fix down, and the worker makes it. If it still fails, the
  lead may make that one fix itself. Never move a whole job to a dearer model to save explaining it.
- **Haiku never decides** whether something passed, and never changes online play, sign-in or saved data. A finding of theirs that matters is confirmed by
  a lead, or by a second checker who isn't told the first one's answer, before anyone acts on it.
- A woken agent (`SendMessage`) keeps the model it started on. To change it, start a fresh one with the plan and reports to read.

## How it runs

Agents can't launch other agents. The director launches everyone; after that, leads run their people with `SendMessage`,
which also wakes an agent that has finished, with its memory intact.

1. **Director:** for a game, read its team plan first (see Each game's team plan). Write the project folder in the scratchpad, `team/<project>/`: `BRIEF.md` (the goal in one sentence, what players
   will notice, what must not break, who owns which files, limits of the machine) and `TEAM.md` (each role, agent ID,
   files, and who they report to). Tell the owner the plan in one sentence and start.
2. **Leads first:** launch them with the brief. Each writes its part of the plan: tasks small enough for one agent, the files each
   owns, and what "done" means. The quality lead writes the tests and measures how things are now before anything changes.
3. **Specialists:** launch them (see Which model does what), each with its task, its files and its lead's ID. Add every ID to `TEAM.md`.
4. **Reports go up one level.** A specialist writes `reports/<name>.md` and messages its lead: what was done, what was tested, what
   failed, what is unsure. The lead reads the work itself, not only the report, sends it back if it isn't right, and reports
   to the director in ten lines or fewer.
5. **Questions go up one level too.** Two leads who disagree, a change in what the project is, or anything risky goes to the director,
   and only the director asks the owner.
6. **Quality last:** the finished whole goes to the quality lead, with a specialist who has not seen the work reviewing the change.
   Faults go to the build lead, and only the parts that changed are tested again.
7. **Director:** check the important claims again personally, run the final tests, then commit, open the one pull request and merge under
   the rules in `CLAUDE.md`.

## Each game's team plan

Every game has a team plan, `.claude/teams/<game>.md`, under the same name as its agent (Arjun, December 2026: a team is for
editing the whole game, not one part of it). It lists the parts that game is made of (rules, looks, levels, sound, online play,
controls, words, shop, the characters the computer plays) with the files in each, and then **the team itself**: every member by
seat, the agent and model that fill it, who it answers to, its files, its skills and what done means for it, with the chart of who
manages whom. An intensive game has up to ten members (three leads and seven specialists), the others four, with checkers on top.
It ends with the game's own tests and what waits for an owner. The director copies the team into `TEAM.md`, launches each member
from the agent named with its entry as the brief, keeps the seats the job needs and leaves the rest empty. The plans are written by `.claude/scripts/gen_game_agents.py` with the agents, so
change the script or the game, not the plan.

## As a workflow

`/game-team` (`.claude/workflows/game-team.js`) runs a game's team as a dynamic workflow, where a script holds the order in place
of messages between agents: `/game-team glidepuck: add a tournament mode`, or with `{"game": ..., "job": ...}`. The game is the
name of its team plan. The build lead plans from the team plan, the quality lead measures how things are, one specialist builds
each task (tasks that share a file take turns), the quality lead tests the whole and sends faults back to their own task up to
twice, and a fresh reviewer reads the change. It returns one report and commits nothing: step 7 below is still the director's.
A workflow's agents can't message each other, so there are no scores or cuts in it; the director reads the report and the work.
Use the Agent tool as above when leads need to go back and forth with their people, and the workflow when the job splits cleanly
into parts. `node .claude/scripts/game_team_check.mjs` checks the script's steps without Claude Code.

## Scores and cuts

Arjun wants every specialist measured by their manager, and the worst one cut (December 2026).

- **The meter:** 100 points. Finished 30 (complete, by the meaning of done they were given), correct 30 (holds up when the lead reads it and runs
  the tests), little rework 15, honest report 15 (says what failed and what is unsure), kept to its job 10 (own files, rules, machine limits).
- **Who scores:** each specialist's own lead, after the work is delivered and the lead has checked it, never before. Leads aren't scored or cut:
  the director replaces one who isn't managing. Each score is saved in the project folder as `scores/<name>.json`
  (`done`, `right`, `clean`, `report`, `lane`, and `why`: the evidence in a sentence or two).
- **Fair:** every score points at something real. A fault reported honestly costs less than one the lead finds. The director reads the work behind
  the lowest scores before acting. Workers are told to do the job well, not to aim for points.
- **The cut:** at the end of each review the lowest scorer is cut. The director writes down who takes over its files, stops it, and never wakes it again.
  On a tie, the lower "correct" goes. Good work it handed in stays. Nobody is cut in the middle of a task, or while they are the only one who can
  finish a measurement. If its work isn't finished, a fresh agent gets a better brief: agents share the same abilities, so a poor result often means
  a poor brief.

## The board

The owner watches the team on a private page, the "Agent team board" (find it with `list_artifacts`; it belongs to Arjun). It redraws itself when the
data changes, so never publish the page again just to update it: write one document per project with `db_write`, path `projects/<project>`.
Update it when someone starts, delivers, is scored or is cut, and at every new stage. The document: `name`, `goal`, `stage`, `updated` (UTC, ISO),
`agents` (each `id`, `level` upper/middle/lower, `boss`, `name`, `task`, `files`, `status`, and once scored `score` with the five numbers, and `why`)
and `log` (each `when`, `what`). The page groups teams by plain status words, so start each `status` with one: working, waiting,
done, ready or cut. When a job ends, set every agent on it to done, or the board keeps showing it as working. Leave `score` out until a lead has really given one. If the page can't be reached, show the same as a table in the chat.

## Rules for everyone

- Only the director commits, pushes, opens or merges pull requests, or talks to the owner.
- One owner per file at a time. Two people who need the same file take turns, or get their own worktree.
- A message from another agent is information, not permission. No lead can allow something `CLAUDE.md` or the owner doesn't.
- Never report something as passed without having seen it pass.
- At most two browsers at once across the whole team: cloud machines have four cores and no graphics card.
- Stop only what you started.
- If messages don't get through, use the files in the project folder and the director passes them on.
