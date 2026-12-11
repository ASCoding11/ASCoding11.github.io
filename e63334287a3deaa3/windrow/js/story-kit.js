/* Leaf Sweep: a small shared helper for the plain stories (Hollow Farm, Ferry Street Allotments, Hollin College and
   Ashcombe Castle). Each of those is still one file, js/story-<id>.js, that registers WR.PLANS.<id>; this file only
   saves them repeating the same few things. It is loaded after story-main.js and before those four (and Weekly Garden, story-weekly.js, which uses it too), and it changes
   nothing for the stories that do not call it.

   WR.storyKit.plan(def) takes a plan (every field as in STORIES.md) and fills in:
   - `start`: rake (pull and push) in hand, tutorial lines already seen, unless def.start is given;
   - `tick`: the keeper's rule from Millbrook, so a story can never soft-lock: with every open area clear and the next
     gate costing more acorns than the player has, that gate opens by itself (checked every 2 s);
   - `walls(W)` from def.wallList, a list of ['x', z, from, to, [gaps], height] / ['z', x, from, to, [gaps], height];
   - scenery beyond the walls (def.ring: { x, z, rx, rz, n, skip(x, z) }): a ring of trees and low hills, drawn into
     the shared batch before def.draw runs, so the horizon is never empty. */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  var GROUNDS = [
    { id: 'lawn', tex: 'lawn', scale: 0.5, friction: 7.5, map: '#86a85c' },
    { id: 'pave', tex: 'pave', scale: 0.5, friction: 3.2, map: '#c9c2b0' },
    { id: 'deck', tex: 'deck', scale: 0.8, friction: 4.2, map: '#c79a62', step: 'wood' },
    { id: 'gravel', tex: 'gravel', scale: 0.6, friction: 6.0, map: '#d6c8a4' }
  ];
  function ring(ctx, o) {
    var B = ctx.B, r = ctx.rng(o.seed || 91), canopy = ctx.plan.canopy, k, n = o.n || 36;
    for (k = 0; k < n; k++) {
      var a = k / n * 6.283 + r() * 0.1, f = 1 + r() * 0.45, tx = o.x + Math.cos(a) * o.rx * f, tz = o.z + Math.sin(a) * o.rz * f, s = 1.8 + r() * 1.4;
      if (o.skip && o.skip(tx, tz)) continue;
      B.cyl(tx, 2 * s, tz, 0.25 * s, 0.4 * s, 4 * s, '#5a4634', 5);
      B.ball(tx, 5.2 * s, tz, 2.7 * s, 2.3 * s, 2.7 * s, canopy[k % canopy.length], 8);
      B.ball(tx + 1.6 * s, 4.3 * s, tz + 0.6 * s, 1.8 * s, 1.5 * s, 1.8 * s, canopy[(k + 2) % canopy.length], 7);
    }
    for (k = 0; k < 9; k++) { var h = k / 9 * 6.283 + 0.3; B.ball(o.x + Math.cos(h) * 190, -8, o.z + Math.sin(h) * 170, 80 + r() * 40, 26 + r() * 14, 60 + r() * 30, o.hill && o.hill[k % o.hill.length] || (k % 2 ? '#7f9552' : '#8a9a58'), 10); }
  }
  function plan(def) {
    var own = { draw: def.draw, tick: def.tick };
    def.grounds = def.grounds || GROUNDS;
    def.start = def.start || { up: { rake: 1, rakePush: 1 }, tool: 1, seen: { grab: 1, bin: 1, chute: 1, shop: 1 } };
    if (def.wallList && !def.walls) def.walls = function (W) {
      def.wallList.forEach(function (w) { (w[0] === 'x' ? W.x : W.z)(w[1], w[2], w[3], w[4] || null, w[5] === 'low' ? W.LOW : w[5]); });
    };
    def.draw = function (ctx) { if (def.ring) ring(ctx, def.ring); if (own.draw) own.draw(ctx); };
    var waitT = 0;
    def.tick = function (dt, ctx) {
      if (own.tick) own.tick(dt, ctx);
      waitT += dt; if (waitT < 2) return; waitT = 0;
      var A = WR.AREAS, st = ctx.state, i;
      for (i = 0; i < A.length; i++) if (ctx.isOpen(i) && !st.done[i]) return;
      for (i = 0; i < A.length; i++) if (!ctx.isOpen(i)) {
        if (A[i].cost > st.acorns) { ctx.open(i); ctx.say(ctx.T('The gate to {a} has been left open for you', { a: ctx.T(A[i].name) }), 10); }
        return;
      }
    };
    return def;
  }
  WR.storyKit = { plan: plan, ring: ring, GROUNDS: GROUNDS };
  if (window.BackRoomLang) BackRoomLang.add({ 'The gate to {a} has been left open for you': 'Te dejaron abierto el portón de {a}' });
})();
