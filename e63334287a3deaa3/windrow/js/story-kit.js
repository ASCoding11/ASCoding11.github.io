/* Leaf Sweep: a small shared helper for the plain stories (Hollow Farm, Ferry Street Allotments, Hollin College and
   Ashcombe Castle). Each of those is still one file, js/story-<id>.js, that registers WR.PLANS.<id>; this file only
   saves them repeating the same few things. It is loaded after story-main.js and before those four (and Weekly Garden, story-weekly.js, which uses it too), and it changes
   nothing for the stories that do not call it.

   WR.storyKit.plan(def) takes a plan (every field as in STORIES.md) and fills in:
   - `start`: rake (pull and push) in hand, tutorial lines already seen, unless def.start is given;
   - `walls(W)` from def.wallList, a list of ['x', z, from, to, [gaps], height] / ['z', x, from, to, [gaps], height];
   - scenery beyond the walls (def.ring: { x, z, rx, rz, n, skip(x, z) }): trees, fields and low hills
     (plants.js, country), made before def.draw runs, so the horizon is never empty. */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};
  WR.PLANS = WR.PLANS || {};
  var GROUNDS = [
    { id: 'lawn', friction: 7.5, map: '#86a85c' },
    { id: 'pave', friction: 3.2, map: '#c9c2b0' },
    { id: 'deck', friction: 4.2, map: '#c79a62', step: 'wood' },
    { id: 'gravel', friction: 6.0, map: '#d6c8a4' }
  ];
  function ring(ctx, o) { ctx.country(ctx, o); }
  function plan(def) {
    var own = { draw: def.draw };
    def.grounds = def.grounds || GROUNDS;
    def.start = def.start || { up: { rake: 1, rakePush: 1 }, tool: 1, seen: { grab: 1, bin: 1, chute: 1, shop: 1 } };
    if (def.wallList && !def.walls) def.walls = function (W) {
      def.wallList.forEach(function (w) { (w[0] === 'x' ? W.x : W.z)(w[1], w[2], w[3], w[4] || null, w[5] === 'low' ? W.LOW : w[5]); });
    };
    def.draw = function (ctx) { if (def.ring) ring(ctx, def.ring); if (own.draw) own.draw(ctx); };
    return def;
  }
  WR.storyKit = { plan: plan, ring: ring, GROUNDS: GROUNDS };
})();
