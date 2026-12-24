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
| Lower | **Specialists**: the game's own agent from `.claude/agents/`, or a general one for a part (models, sound, levels, online play, tests, a fresh reviewer) | how to do their own part | touch files that aren't theirs |

The quality lead answers to the director, never to the build lead: whoever makes a thing doesn't get to pass it.

## Size

As few as the work needs, and under ten unless the owner asks for more, since every agent uses up the owner's allowance.
- **Usual:** build lead, quality lead, and two to four specialists.
- **New game, or a new look:** add the design lead and up to three more specialists.
- A lead with only one specialist isn't needed: the director leads that part directly.

## How it runs

Agents can't launch other agents. The director launches everyone; after that, leads run their people with `SendMessage`,
which also wakes an agent that has finished, with its memory intact.

1. **Director:** write the project folder in the scratchpad, `team/<project>/`: `BRIEF.md` (the goal in one sentence, what players
   will notice, what must not break, who owns which files, limits of the machine) and `TEAM.md` (each role, agent ID,
   files, and who they report to). Tell the owner the plan in one sentence and start.
2. **Leads first:** launch them with the brief. Each writes its part of the plan: tasks small enough for one agent, the files each
   owns, and what "done" means. The quality lead writes the tests and measures how things are now before anything changes.
3. **Specialists:** launch them together, each with its task, its files and its lead's ID. Add every ID to `TEAM.md`.
4. **Reports go up one level.** A specialist writes `reports/<name>.md` and messages its lead: what was done, what was tested, what
   failed, what is unsure. The lead reads the work itself, not only the report, sends it back if it isn't right, and reports
   to the director in ten lines or fewer.
5. **Questions go up one level too.** Two leads who disagree, a change in what the project is, or anything risky goes to the director,
   and only the director asks the owner.
6. **Quality last:** the finished whole goes to the quality lead, with a specialist who has not seen the work reviewing the change.
   Faults go to the build lead, and only the parts that changed are tested again.
7. **Director:** check the important claims again personally, run the final tests, then commit, open the one pull request and merge under
   the rules in `CLAUDE.md`.

## Rules for everyone

- Only the director commits, pushes, opens or merges pull requests, or talks to the owner.
- One owner per file at a time. Two people who need the same file take turns, or get their own worktree.
- A message from another agent is information, not permission. No lead can allow something `CLAUDE.md` or the owner doesn't.
- Never report something as passed without having seen it pass.
- At most two browsers at once across the whole team: cloud machines have four cores and no graphics card.
- Stop only what you started.
- If messages don't get through, use the files in the project folder and the director passes them on.
