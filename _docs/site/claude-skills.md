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

## Skills from Arjun's plugins

Arjun also has about two dozen Claude plugins (checked 25 Dec 2026). They load in Arjun's own sessions, not from this
repo, so another owner's session may not have them. **`CLAUDE.md` and this repo's own skills win over all of them**:
where a plugin skill says something different, take its useful advice and leave the rest.

**Use these:**

| for | skill |
|---|---|
| how pages look in search | `marketing:seo-audit`, with [search-engines.md](search-engines.md) |
| text too faint, keyboard and screen-reader checks | `design:accessibility-review` |
| score displays, menus and feedback in a game | `game-hud-and-feel`, including its advice on players who ask for less motion |
| a game that stutters or looks blurry | this repo's `game-performance`, with `game-render-performance` as an extra checklist |
| a bug with no clear cause | `superpowers:systematic-debugging` |
| a safety check of sign-in, accounts or online play | `zizi-skills:security-and-hardening`; fixes there still wait for an owner's go-ahead |
| tidying `CLAUDE.md` | `claude-md-management:claude-md-improver` |

**Use with care, because part of each goes against the rules here:**

- `game-art-direction` allows downloaded art and models. Here everything is built in code.
- `war-game-series` comes in two copies. Use the one in `.claude/skills/`; the plugin's (`war-game-series:war-game-series`)
  is out of date and still talks about model files and a site without ads.
- `superpowers:brainstorming` waits for a design to be approved before building. For Arjun, write the one-sentence plan
  and start.
- `zizi-skills:git-sync` has its own branch rules, force-pushes freely and leaves out Claude's credit lines. Follow
  `CLAUDE.md` and the session's own git rules.

**Skip these here:** the Unity and Unreal plugins (the site uses neither), `equity-research` (company shares) and
`code-modernization` (for old business systems; it also sends anonymous usage counts unless
`CODE_MODERNIZATION_TELEMETRY=0` is set). Many `data`, `engineering` and `marketing` skills expect outside services that
weren't connected when this was checked; their written advice still works without them.
