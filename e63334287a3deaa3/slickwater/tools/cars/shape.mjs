/*
 * shape(o): the curves of a usual car from its few main measures, so that a new kind is a page and not a book. Every height, width and
 * distance in metres; z = 0 is halfway between the axles.
 *   w       half its width                       plan  [[z, half width], ...] seen from above (or left out)
 *   side    [[height, how far in from the plan, softness], ...] from the sill up; height and inset may be curves over z
 *   nose    [[height, z, softness], ...] the line of the nose in the middle; noseK: how round its corners are (1 a saloon, 0.4 a van)
 *   tail    the same for the tail, as distances (positive)               tailK
 *   top     [[z, height], ...] bonnet, foot of the cabin, boot; crown: how much lower it is at its edges; crest: a raised line along the wings
 *   bottom  [[z, height], ...]
 *   cabin   { side: [[height, half width, softness], ...], z: [tail end, nose end] it narrows toward, front: [[height, z, softness], ...] the
 *           windscreen's line, rear: the same as distances, roof: [[z, height], ...], frontK, rearK: how round they are, crown }
 */
const X = [0, 0.32, 0.6, 0.78, 0.91, 1.0], D = [0, 0.010, 0.062, 0.152, 0.302, 0.51], num = (v, z) => typeof v === 'number' ? v : v;
const round = (L, w, k) => L.map(([y, z, s]) => ({ at: y, v: X.map((x, i) => [x * w, z - D[i] * k]), s: s || 0.03 }));
export function shape(o) {
  const w = o.w, zn = Math.max(...o.nose.map(p => p[1])), zt = Math.max(...o.tail.map(p => p[1])), plan = o.plan || [[-zt, w * 0.94], [-zt * 0.75, w * 0.985], [-zt * 0.45, w], [zn * 0.5, w], [zn * 0.8, w * 0.975], [zn, w * 0.92]], cr = o.crown == null ? 0.05 : o.crown, ce = o.crest == null ? 0.010 : o.crest, up = (L, d) => L.map(p => [p[0], p[1] + d]);
  const tub = { plan, planSoft: o.planSoft, side: o.side.map(([y, v, s]) => ({ at: y, v, s: s || 0.03 })), front: round(o.nose, w, o.noseK == null ? 1 : o.noseK), rear: round(o.tail, w, o.tailK == null ? 1 : o.tailK),
    top: [{ at: 0, v: o.top }, { at: w * 0.58, v: up(o.top, -cr * 0.25), s: 0.05 }, { at: w * 0.73, v: up(o.top, ce - cr * 0.4), s: 0.035 }, { at: w * 0.95, v: up(o.top, -cr - 0.02), s: 0.06 }], bottom: o.bottom };
  if (!o.cabin) return { tub }; const c = o.cabin, [za, zb] = c.z, cc = c.crown == null ? 0.03 : c.crown, wt = c.side[c.side.length - 1][1], n = c.narrow == null ? 0.05 : c.narrow;
  return { tub, cabin: Object.assign({}, c, { side: c.side.map(([y, x, s]) => ({ at: y, v: [[za, x - n], [za + 0.8, x], [zb - 0.7, x], [zb, x - n]], s: s || 0.05 })), front: c.front.map(([y, z, s]) => ({ at: y, v: [[0, z], [0.35, z - 0.025 * (c.frontK || 1)], [0.6, z - 0.09 * (c.frontK || 1)], [0.78, z - 0.22 * (c.frontK || 1)], [0.92, z - 0.42 * (c.frontK || 1)]], s: s || 0.03 })), rear: c.rear.map(([y, z, s]) => ({ at: y, v: [[0, z], [0.35, z - 0.02 * (c.rearK || 1)], [0.6, z - 0.075 * (c.rearK || 1)], [0.78, z - 0.19 * (c.rearK || 1)], [0.92, z - 0.36 * (c.rearK || 1)]], s: s || 0.04 })),
    top: [{ at: 0, v: c.roof }, { at: wt * 0.75, v: up(c.roof, -cc * 0.6), s: 0.15 }, { at: wt * 1.2, v: up(c.roof, -cc * 2.6) }] }) };
}
