<!-- Working plan for Blockstorm's bots, not built yet. Delete when they are merged. -->
# Blockstorm bots: build plan (build lead)

One builder, A: `blockstorm/index.html`, new `blockstorm/tests/bots-check.js`, `_docs/games/blockstorm.md`. No commits. Code below is from reading, not run.
Search by function name; lines are today's. `DIFF` and everything sent stay as they are.

## 1. Branches (`updateBot` 2587, first that fits; name kept in `ai.mind`)
| # | mind | When | Does |
|---|---|---|---|
| 1 | hide | `BB.flee` said yes at a scan, not carrying a flag, `G.time>=hideAgain` | run the cover path; there, face `lastSeen` and reload. Ends: `HIDE` s, or shield >= 50 and gun loaded, or foe seen within 5 m, or foe seen once arrived |
| 2 | fight | target visible | today's block plus section 4. A carrier still runs home while it fights |
| 3 | core | no target, ready, `BB.core` yes (in CTF only within 12 m, never a carrier) | one path to `CORE`; dropped once it isn't ready |
| 4 | look | target not visible, remembered; in CTF never a carrier | one path to `lastSeen`, sweep yaw about +-1.2 rad for 1-1.6 s, then forget the target |
| 5 | flag | CTF and `ctfGoal` gives a place | as today, goal kept 1.2 s |
| 6 | roam | else | `goalNode`, unchanged |

When `mind` changes: `path=null; goal=null; repathT=0`. Only 1 and the target are scored; 3 is a yes/no checked every 2 s.

## 2. The choices: pure block above `botAlert`, between `// [BOT CHOICES` and `// BOT CHOICES]`
`lv` = 0 Medium, 1 Hard, 2 Extreme (`max(1,level)-1`, as `botDiff`). `eff` = hp + shield, which every player sees on the tag.
```js
const BB = (() => {
  const T = { CUR: 10, HUMAN: 2, SHOTME: 6, CROWD: 4, WEAK: [0, 4, 6],            // metres nearer / further
    HURT: [.5, .7, .8], REL: [0, .3, .4], STAY: .35, HIDE: [5, 6, 7], AGAIN: 12,  // backing off
    MEM: [4, 5, 6], CORE: [.5, .7, .8], EDGE: [2.5, 5, 8], SHOVE: [1.5, 1.5, 1.5] };   // SHOVE/EDGE: tries a second, floor / no floor behind them
  const foe = (lv, d, cur, human, eff, shotMe, crowd) => d - (cur ? T.CUR : 0) - (human ? T.HUMAN : 0) - (shotMe ? T.SHOTME : 0) - (eff <= 60 ? T.WEAK[lv] : 0) + crowd * T.CROWD;
  const flee = (lv, eff, reload, d, foeEff, nerve) => T.HURT[lv] * Math.max(0, Math.min(1, (70 - eff) / 50)) + (reload > .8 && d < 20 && eff < 120 ? T.REL[lv] : 0) > T.STAY + nerve + (foeEff <= 50 ? .2 : 0) + (d < 4 ? .2 : 0);
  const core = (lv, d, eff, takers, nerve) => T.CORE[lv] + (eff < 120 ? .2 : 0) - d / 100 - takers * .8 > .35 + nerve;
  return { T, foe, flee, core };
})();
```
These numbers mean: Medium backs off at 34 or less of 200 and never just to reload, Hard 44, Extreme 48; a healthy bot goes for the core from 14 / 34 / 45 m, a hurt one from 20 m further (corner towers are 44 m out).
`crowd` = other bots, not on `o`'s team, with `ai.target===o && ai.visible` (this alone eases Medium). `takers` = other bots with `mind==='core'`.
Add `BB` and `DIFF` to `window.__bs` (3822) for tests.

## 3. Memory, spawn, takeover, replacement
- `newBotAi()` (2836) adds: `mind:'roam', visible:false, lastSeen:new THREE.Vector3(), hurtBy:null, hurtT:-99, hideEnd:0, hideAgain:0, lookT:0, coreT:0, job:null, nerve:rand(-.1,.1), prefK:rand(.85,1.15)`. Use `lastSeen.copy`, never `clone`.
- `spawnChar`, the `if (ch.ai)` line: also `mind='roam', visible=false, hurtBy=null, hideAgain=0, lookT=0, job=null`. `nerve` and `prefK` stay for the bot's life in the match.
- **Host takeover** (`takeOverMatch` 1871) and **a leaver replaced** (`makeBot`) already call `newBotAi()`: the bot starts in roam with no memory and scans within .3 s. No edit there. `nerve` is rerolled; nothing is sent, so an old page can take over from a new one and back.
- **A joiner takes a bot's place** (`hostSyncRoster` 1898 removes it): others may still hold it. `hurtBy` counts for 2.5 s only and `target` ends after `MEM`; use `hurtBy` only by comparing with fighters in `G.chars`.

## 4. Where each change goes
- **`updateBot` scan:** work out `BB.foe` before `losClear` and skip anyone who can't beat the best so far. Same skips and view as today, so never more rays. After it, if visible and not hiding, test `BB.flee`.
- **`botAlert` 2572:** always set `hurtBy`, `hurtT`. If the bot sees its target, stop there (the next scan weighs `SHOTME`). Otherwise target = attacker, `reactT` as today, `seeT=now`, `visible=false`, `lastSeen` = attacker's place blurred by 15% of the distance. This ends aiming at someone it hasn't seen.
- **New `pathTo(b, node)`:** `ai.goal=node; ai.path=findPath(nearestNode(b.pos.x,b.pos.z),node); ai.pi=0; return !!ai.path`. Then walk with `followPath(b,null,dt)` only while `ai.path` is set; no path means arrived.
  Trap: setting `ai.goal` alone fails, because `followPath` with no goalPos and no path swaps it for a random `goalNode`.
- **`followPath` 2685:** with a goalPos, a bot that has arrived searches again every frame today. Return `[0,0]` until `repathT` runs out, except on the frame that has just repathed. This pays for the cover and core searches.
- **New `findCover(b, foe)`:** from a random start in `NODES`, take nodes 3-14 m from the bot and no nearer the foe than the bot is. At most 5 `losClear` rays (foe's eye to node at 1.5 m); first blocked one wins, then one `pathTo`. Found or not, `hideAgain=G.time+AGAIN`. None found: keep fighting.
- **Fight block:** `pref *= ai.prefK`. Shove rate `dt*(off?EDGE:SHOVE)[lv]`, where `off` = no `onFloor` 6 m and 8 m behind the target along the push (a shove carries about 8 m).
  Own back to an edge (`d<6`, not on a bridge, no floor 3.5 m behind): no backing up, add .8 of the direction to its tower's centre. `safeStep` still has the last word.
- **Hide, core, look:** walk and turn as today's roam code, and sprint only by `followPath`'s own rule (over 6 nodes left), so no new way to run off a corner.
- **`ctfGoal` 3448:** unchanged, but called only when `repathT` runs out and kept in `ai.job` (today it runs, and allocates, every frame).

## 5. Steps, each checked before the next (syntax check and `bots-check.js` every time)
1. `BB`, memory, `__bs`. Check: node test covers nearer wins, current target wins a near tie, crowd spreads, a healthy loaded bot never flees, Medium never flees just to reload, a second bot doesn't chase the core. Play unchanged.
2. **Riskiest first:** `pathTo`, `findCover`, hide. Check: a hurt bot breaks sight, reloads, comes back; none stands still past `HIDE`. **Pause: QL measures kills a minute and falls.**
3. Scan order, `botAlert`, `followPath` arrival fix. Check: rays and searches per bot-second at or below base; a bot shot from behind turns without an exact fix.
4. Look, then core. Check: the bot reaches the last place, sweeps, moves on; one bot goes for the core, and drops it when it is taken.
5. Shove and edge. Check: a target by an edge is shoved off, one mid-roof rarely. **Pause: QL measures falls and Medium.**
6. CTF: `ai.job`, carrier, core within 12 m. Check: captures still happen; carriers never hide or go looking.
7. Online, two windows: takeover, joiner, leaver, old page with new page. Then the notes paragraph. Hand to QL, then R.

## 6. What to measure (QL; same build of the test before and after, FFA and CTF, all three levels)
| Measure | Pass |
|---|---|
| Kills a minute | within 15% of base |
| Damage a minute to a scripted standard player; its deaths | Medium no higher than base beyond run-to-run noise; Hard, Extreme within 15% |
| Falls per bot-minute, own and shoved apart | own no higher; shoved no higher on Medium |
| `losClear` calls from bots, `findPath` calls, per bot-second | no higher than base |
| Core pickups by bots; captures a match | Medium pickups no higher than base; captures within 20% |
| Share of time per `mind`; target switches a minute | hide under 10%; switches no higher |
| Keys and row lengths written to the room | identical |

Tune in this order. Kills low: raise `AGAIN`, then cut `HIDE`. Medium harder: `CORE[0]`, then `EDGE[0]`, then `HUMAN` to 0. Too many rays: 5 cover rays to 3. Bots clump or flip: `CROWD`, `CUR`.
