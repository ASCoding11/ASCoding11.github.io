/*
 * Starving Trials: a very small behaviour tree (ai.js builds the bots' one out of it).
 *
 * A tree is built once, when the page loads, and shared by every bot. So a node keeps nothing about a bot in itself:
 * each tick is given a blackboard `b` (the facts, and `b.ai`, that bot's own memory), and which branch was running is
 * remembered in `b.ai.bt`. Nothing is made while ticking.
 *
 * Every tick of a node says one of three things: FAIL (not me: try the next), DONE (did it, all in one go) or RUN (I am
 * the plan until further notice). And the rules about tidying up after a node, the same everywhere:
 *   - whoever ticks a node resets it as soon as it says DONE or FAIL, and when it is dropped for another while RUNning;
 *   - a reset may come twice, or when there is nothing to tidy, and must do no harm then;
 *   - the branch that takes over has already been ticked by the time the dropped one is reset, so an act's `stop` only
 *     clears what is its own: never ai.state, ai.target or the goal, which belong to the new branch by then;
 *   - a reset never touches a "not again before" time. Those live in b.ai, or a bot could get round one by dithering.
 */
(function () {
  'use strict';
  const FAIL = 0, DONE = 1, RUN = 2;
  const B = window.HK.Brain = { FAIL, DONE, RUN };
  const nothing = () => {};
  let slots = 0;      // how many nodes remember a running branch: each has its own place in ai.bt
  // the memory a new bot starts with (0: nothing running; otherwise the branch's place in the list, from 1)
  B.memory = () => new Array(slots).fill(0);

  // Something to do: fn(b) says how it went, and its name goes in ai.branch if it took the tick. stop(b): see above.
  B.act = (name, fn, stop) => ({ name, tick(b) { const s = fn(b); if (s !== FAIL) b.ai.branch = name; return s; }, reset: stop || nothing });
  // A question: is this so? (It only looks, and changes nothing.)
  B.when = ask => ({ tick: b => ask(b) ? DONE : FAIL, reset: nothing });
  // A step on the way down the list that may change the facts for everything below it, and never takes the tick itself.
  B.note = fn => ({ tick(b) { fn(b); return FAIL; }, reset: nothing });
  // Not before the time in ai[key]. The child sets that time itself, since how long depends on how it went.
  B.cooldown = (key, kid) => ({ tick: b => b.ai[key] != null && b.t < b.ai[key] ? FAIL : kid.tick(b), reset: b => kid.reset(b) });

  // The list both of these are: every tick asks the children again from the top (so a guard keeps guarding, and something
  // more urgent always cuts in), until one says anything but `on`.
  function list(on, kids) {
    const slot = slots++, n = kids.length;
    return {
      tick(b) {
        const mem = b.ai.bt;
        for (let i = 0; i < n; i++) {
          const s = kids[i].tick(b);
          if (s !== RUN) kids[i].reset(b);
          if (s === on) continue;
          const was = mem[slot] - 1;
          if (was >= 0 && was !== i) kids[was].reset(b);      // dropped for this one
          mem[slot] = s === RUN ? i + 1 : 0;
          return s;
        }
        mem[slot] = 0;
        return on;
      },
      reset(b) { b.ai.bt[slot] = 0; for (let i = 0; i < n; i++) kids[i].reset(b); }
    };
  }
  // the first that will have it (a reactive selector)
  B.first = (...kids) => list(FAIL, kids);
  // all of them in turn, as long as each is DONE (a reactive sequence): questions first, then what they allow
  B.all = (...kids) => list(DONE, kids);

  // one tick of a whole tree
  B.run = function (root, b) { const s = root.tick(b); if (s !== RUN) root.reset(b); return s; };
})();
