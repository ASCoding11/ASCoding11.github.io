# Claude skills

`.claude/skills/` · [All notes](../../README.md)

skills that Claude Code picks up by itself when working in this repo (nothing on the website loads them). `new-game`
has the owners' two rules for making games (graphics match what the game is based on; everything is built from
scratch in code) and the checklist for adding one. `agent-team` says how a major project is run by a managed team of
agents: a director (the main session), department leads and specialists. `joint-team` says how Arjun's and Nico's teams
join for one project and part again. `engine-tools` says which of the shared engine tools in `lib/engine/` a new
high-end 3D game should use, and how (see [engine-tools.md](engine-tools.md)). `game-graphics` is a method for making a game look better (look
at screenshots, choose a direction, fix colour and light before adding effects, keep a cheaper version for slow
machines), with `scripts/shots.js` for before-and-after screenshots at laptop and phone sizes. `game-performance` is
a method for making a game faster without changing how it looks or plays (measure, fix the biggest cost, measure
again), with `scripts/perf_probe.js`, which reports frame times, script time, draw calls, triangles, canvas calls,
memory churn and page weight for any game here and compares two runs. Both scripts need Node and Playwright and are
only for development. The games' own rules in `CLAUDE.md` and this file come first.
