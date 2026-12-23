/*
 * The street network (RP.Roads): every piece of street between two junctions, from the City's own centre lines, with its name,
 * direction, lanes and lights. (The numbers come in the lead's next step; until then everything here answers null or nothing.)
 *
 *   RP.Roads.E[i]   a piece of street: { i, a, b: its junctions, P: [x, z, x, z ...] its middle from a to b, L: metres, name,
 *                   w: metres from curb to curb, f, r: lanes from a to b and from b to a (0: one-way), park: 1 cars parked on the
 *                   left of a to b, 2 on the right, 3 both, v: speed limit in m/s, y0, y1: height at a and b (bridges),
 *                   kind: 'street' | 'highway' | 'ramp' | 'bridge' }
 *   RP.Roads.N[i]   a junction: { i, x, z, y, e: [numbers of its pieces of street], sig: true when it has lights }
 *
 *   near(x, z, r)          the pieces of street within r metres, nearest first: [{ e, s: metres along it, d: metres from its middle }]
 *   at(e, s, off, out)     s metres along e and off metres to the right of its middle, facing from a to b: { x, y, z, yaw }
 *   lane(e, dir, n)        how far to the right of the middle lane n runs (0: the one nearest the middle), dir 1: a to b, -1: b to a
 *   snap(x, z, yaw)        the lane nearest a place that goes most nearly that way: { e, s, dir, n, x, y, z, yaw }
 *   route(x0, z0, x1, z1)  the way there by car, keeping to one-way streets: { P: [x, z ...], L: metres, E: [[e, dir] ...] } or null
 *   name(x, z)             the street you're in: 'Broadway'. corner(x, z): 'Broadway & W 45 St'
 *   signal(n, e, t)        what the lights of junction n show to traffic that comes along e at game time t: 'go' | 'amber' | 'stop',
 *                          or null without lights. walk(n, e, t): may people cross e at n: 'walk' | 'flash' | 'wait'
 */
(function () {
  'use strict';
  var N = RP.Roads = { E: [], N: [] };
  N.near = function () { return []; };
  N.at = N.snap = N.route = N.signal = function () { return null; };
  N.lane = function () { return 0; };
  N.name = N.corner = function () { return ''; };
  N.walk = function () { return 'walk'; };
})();
