/*
 * What most cars have, drawn on a body from a few points (see body.mjs for the views). All in metres; P lists are corners [across or z, y, roundness].
 *   flank(b, o)    the side windows, their black surround and the doors. o: { P: the outline of all the glass, from its front foot over the roof to
 *                  the back foot; at: [z, ...] pillars from front to back; dark: how many panes from the back are privacy glass; blank: the last
 *                  one is a panel; trim: the bright line round it; doors: [[front edge, back edge, how: 'front' | 'rear' | 'slide'], ...]; sill }
 *   glass(b, P, sg, m)  the windscreen (sg 1) or back window (-1): a black edge and the pane in it
 *   mouth(b, P, o)  an opening in the nose with bars. o: { frame, bars: [[y, height], ...], up: [[u, width], ...], m, deep, view: 'front' | 'rear' }
 *   lamp(b, P, o)   a hollow with a lens over it. o: { tail: true, push }
 *   patch(b, view, P, m, push, wall)     a part of the skin in another material or sunk in
 */
import { Outline, smax } from './kit.mjs';
export const O = (P, r, open) => new Outline(P, r, open);
const inset = (v, d) => ({ d: p => v.d(p) + d, near: v.near }), both = (v, f, r) => ({ d: p => smax(v.d(p), f(p), r || 0.02), near: v.near });
export function flank(b, o) {
  const v = b.side(O(o.P, 0.05)), at = o.at, n = at.length + 1; if (o.trim) b.region({ v: inset(v, -0.013), m: o.trim, push: 0.002 }); b.region({ v, m: 'gloss', push: o.trim ? -0.003 : 0.001 });
  for (let i = 0; i < n; i++) { const a = i ? at[i - 1] - 0.045 : 9, c = i < n - 1 ? at[i] + 0.045 : -9, last = i === n - 1; b.region({ v: both(inset(v, o.edge || 0.022), p => Math.max(p[2] - a, c - p[2])), m: last && o.blank ? 'gloss' : i >= n - (o.dark || 0) ? 'privacy' : 'glass', push: -0.006, w: last && o.blank ? 0 : 3 }); }
  const s = o.sill || 0.25, zr = b.zr, yb = o.belt || 0.95; for (const [f, r, how] of o.doors || []) {
    if (how === 'rear') { const k = (b.sp.arch || 0.36) / 0.372; b.seam(b.side(O([[f, 3], [f, yb - 0.05], [f + 0.02, s, 0.03], [zr + 0.62 * k, s, 0.10], [zr + 0.39 * k, s + 0.31 * k, 0.35], [zr + 0.12, s + 0.55 * k, 0.12], [r, yb + 0.03, 0.1], [r, 3]], 0.02))); }
    else if (how === 'front') b.seam(b.side(O([[f, yb, 0.05], [f - 0.005, yb - 0.38, 0.3], [f - 0.10, s, 0.06], [r + 0.02, s, 0.02], [r, yb - 0.05], [r, o.doorTop || 3], [o.doorTop ? r + 0.30 : f, o.doorTop || 3]], 0.02)));
    else b.seam(b.side(O([[f, s], [r, s], [r, o.doorTop || 3], [f, o.doorTop || 3]], 0.05)));
  }
}
export function glass(b, P, sg, m, e) { const v = b.screen(O(P, 0.05), sg); b.region({ v, m: 'gloss', push: -0.002 }); b.region({ v: inset(v, e || 0.030), m: m || 'glass', push: -0.003, w: sg > 0 ? 1 : 2 }); }
export function mouth(b, P, o = {}) {
  const view = o.view || 'front', v = b[view](O(P, o.r || 0.025)), z = view === 'front' ? 1 : -1, e = o.edge == null ? 0.014 : o.edge; if (o.frame) b.region({ v, m: o.frame, push: o.out == null ? 0.005 : o.out, wall: o.frame });
  const id = o.id || 'hole'; b.region({ v: o.frame ? inset(v, e) : v, m: id, push: -(o.deep || 0.05), dir: [0, 0, z], wall: o.wall || 'gloss' });
  for (const [y, h, d] of o.bars || []) b.region({ v: b[view](O([[-1, y], [2, y], [2, y + h], [-1, y + h]], 0.003)), m: o.m || 'gloss', push: -(d == null ? 0.012 : d), dir: [0, 0, z], wall: 'gloss', on: [id] });
  for (const [u, w, d] of o.up || []) b.region({ v: b[view](O([[u - w / 2, P[0][1] - 0.4], [u + w / 2, P[0][1] - 0.4], [u + w / 2, P[0][1] + 0.9], [u - w / 2, P[0][1] + 0.9]], 0.002)), m: o.m || 'gloss', push: -(d == null ? 0.012 : d), dir: [0, 0, z], wall: 'gloss', on: [id] });
}
export function lamp(b, P, o = {}) { b.region(o.tail ? { v: b.rear(O(P, o.r || 0.02)), m: 'bowl', push: -(o.push || 0.03), wall: 'gloss', gap: true, lamp: 'tail', w: 7 } : { v: b.front(O(P, o.r || 0.02)), m: 'bowl', push: -(o.push || 0.045), dir: o.dir || [0.25, 0, 0.97], wall: 'gloss', gap: true, lamp: 'head', w: 5 }); }
export function patch(b, view, P, m, push, wall, r) { b.region({ v: b[view](O(P, r || 0.02)), m, push: push || 0, wall: wall || m }); }
// where the number plate sits: a hollow in the tail (or a dark panel on the nose)
export const recess = (b, y0, y1, w, m) => patch(b, 'rear', [[-1, y0, 0.01], [w || 0.30, y0], [w || 0.30, y1], [-1, y1]], m || 'paint', -0.016);
// bonnet: from its back edge zb to its lip zf, x its half width; boot lid or tailgate: up from y0, half width x
export const bonnet = (b, zb, zf, x) => b.seam(b.top(O([[zb, -1], [zb, x * 0.95, 0.05], [(zb + zf) / 2, x, 0.4], [zf - 0.07, x * 0.88, 0.16], [zf - 0.015, x * 0.55, 0.3], [zf, -1]], 0.05), 0.3));
export const gate = (b, y0, x, y1) => b.seam(b.rear(O([[-1, y0], [x, y0, 0.04], [x + 0.05, y1 || 3, 0.04], [-1, y1 || 3]], 0.03)));
export const flap = (b, z, y, s = 0.16) => b.seam(b.side(O([[z, y], [z, y + s * 0.85], [z - s, y + s * 0.85], [z - s, y]], 0.03)));
// dark plastic round the foot of the body: the sills, the arches and the lowest part of nose and tail
export function skirt(b, y, o = {}) { const m = o.m || 'clad'; patch(b, 'side', [[-9, -1], [-9, y], [9, y], [9, -1]], m); if (o.nose) patch(b, 'front', [[-1, 0], [-1, o.nose], [3, o.nose], [3, 0]], m); if (o.tail) patch(b, 'rear', [[-1, 0], [-1, o.tail], [3, o.tail], [3, 0]], m); if (o.arch) b.region({ v: b.arch(o.arch), m, push: 0.004, wall: m }); }
