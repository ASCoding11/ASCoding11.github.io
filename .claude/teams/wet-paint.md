# Wet Paint: team plan

`e63334287a3deaa3/wet-paint/` · agent `wet-paint` · notes `_docs/games/wet-paint.md` · how teams run: `.claude/skills/agent-team/SKILL.md`

For the director (the main session), when a job on Wet Paint is big enough for a team. It covers the **whole game**: rules, looks, levels, sound, online play, controls, words, and the characters the computer plays. Pick the parts the job touches and leave the other seats empty. Written by `.claude/scripts/gen_game_agents.py` from the game's files, so edits here are replaced the next time it runs: change the script, or the game.

## The parts of this game

- **Rules and structure:** `index.html`, `js/clues.js`, `js/crowd.js`, `js/daily.js`, `js/doors.js`, `js/fake.js`, `js/guide.js`, `js/heist.js` and 12 more. Taken by `wet-paint`, the game's own agent, with anything no other part claims.
- **Words and Spanish:** spread through the files above. Taken by a `checker` for the Spanish, the game's agent for new lines.
- **Shop, locker and looks players pick:** `js/locker.js`, `locker.css`. Taken by a `builder`. Skills: `game-ui-ux`.
- **Sound and music:** `js/sound.js`. Taken by a `builder`. Skills: `audio-design`.
- **Computer-controlled characters:** spread through the files above. Taken by a `builder`. On the smart bots plan, `_docs/site/smart-bots.md`. Skills: `game-ai`, `ai-behavior-trees-utility-ai`.
- **Controls, screens and phones:** spread through the files above. Taken by a `builder`. Skills: `game-ui-ux`, `input-systems`.
- **Levels, places and content:** `js/map.js`, `js/stage.js`, `js/world.js`. Taken by a `builder`, under the design lead. Skills: `level-design`.
- **Looks: models, textures and effects:** `basebody.html`, `cast.html`, `js/art.js`, `js/basebody.js`, `js/cast.js`, `js/figure.js`, `js/gear.js`, `js/guardwear.js` and 3 more. Taken by a `builder`, under the design lead. Skills: `game-graphics`, `game-models`.
- **Speed:** frame rate and load time on a phone and on a slow laptop. Taken by a `builder`. Skills: `game-performance`. No more than two browsers at once across the team.

## Size

- **Up to ten** when the job is a new mode or a major rebuild: Wet Paint is 3D, which the `agent-team` skill counts as intensive. Up to ten Haiku checkers on top.
- **Up to four** for everything else, with up to three checkers.
- A small fix, a text change or a question gets no team: `wet-paint` alone.

## The seats

| Seat | Agent | Model | Takes |
|---|---|---|---|
| Build lead | `build-lead` | Opus | the plan, who owns which file, whether a part is good enough to hand on |
| Quality lead | `quality-lead` | Fable | how it is tested, measuring before anything changes, whether it passes |
| Design lead | `design-lead` | Opus | the look, the feel, the levels and the words, when the job changes them |
| The game | `wet-paint` | Sonnet | rules and structure, and every part without a seat of its own |
| Looks | `builder` | Sonnet | looks: models, textures and effects |
| Levels and places | `builder` | Sonnet | levels, places and content |
| Bots | `builder` | Sonnet | computer-controlled characters |
| Sound | `builder` | Sonnet | sound and music |
| First-time player | `builder` | Sonnet | plays it as a beginner on a phone and a laptop, without having seen the work |
| Reviewer | `reviewer` | Opus | reads the finished change fresh, last, and changes nothing |

For a job of four, keep the build lead, the quality lead, `wet-paint` and the reviewer; the design lead takes the reviewer's seat when looks, levels or words are the main thing.

Checkers (`checker`, Haiku) carry out checks a lead designed: the tests below still pass; every new line has its Spanish; the notes and `README.md` match the change; the rules in `CLAUDE.md` are kept.

## How to check it

- Its own tests: `tests/` (18 files). The notes say which run with `node` alone and which need the site served.
- Serve the repo (`python3 -m http.server` from the root) and open `/e63334287a3deaa3/wet-paint/` at a laptop size, a phone upright and a phone sideways with touch on; no errors in the console.

## What waits for an owner

A change to any of these is reviewed with `/code-review`, shown to an owner and merged only on their go-ahead, as `CLAUDE.md` says: saved data (`wetpaint:baseshape`, `wetpaint:best-guard`, `wetpaint:guard`, `wetpaint:name`, `wetpaint:preview` and more). Everything else merges once it is tested.

Only the director commits, opens the one pull request and merges. `.claude/agents/wet-paint.md` has what must stay true.
