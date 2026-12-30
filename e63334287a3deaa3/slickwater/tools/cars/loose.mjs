/*
 * What can come off each kind in a crash (js/loose.js): the bumpers and the bonnet, as plain cuts in the car's own metres, taken from the lines that draw its gaps.
 * Writes `loose` into assets/cars/fleet.json: { f: [z, y] the front bumper is ahead of z and below y, r: [z, y] the rear one behind z and below y,
 * b: [z0, z1, x, y] the bonnet from its hinge z0 to its edge z1, as wide as x, above y,
 * t: [z, y, x] the boot lid behind its hinge z, above y, as wide as x (only cars with a lid) }. The front doors come off along K.door (tools/cars/doors.mjs).        node tools/cars/loose.mjs [--list]
 */
import fs from 'fs'; import path from 'path'; import { KINDS } from './fleet.mjs'; import { Body } from './body.mjs';
const file = path.join(import.meta.dirname, '../../assets/cars/fleet.json'), all = JSON.parse(fs.readFileSync(file)), r3 = x => +x.toFixed(3), NO = /bus|topdeck|garbage|fire|armoured|foodtruck|icecream|boxtruck|tagtruck|bastionTruck/;
for (const [k, sp] of Object.entries(KINDS)) {
  const K = all.kinds[k]; if (!K) continue; delete K.loose; if (sp.built || !sp.draw || sp.water || sp.air || NO.test(k) || K.wheelAt.length !== 4) continue;
  const b = new Body(sp), tops = [], seam = b.seam, rears = []; for (const f of ['side', 'top', 'rear']) { const was = b[f]; b[f] = function (o, ...a) { const v = was.call(this, o, ...a); v.raw = o.raw; v.view = f; return v; }; }
  const lines = []; b.seam = function (v, w) { if (v.raw) { if (v.view === 'top') tops.push(v.raw); else if (v.view === 'rear') rears.push(v.raw); else lines.push(v.raw); } return seam.call(b, v, w); }; sp.draw(b);
  const zf = Math.max(...K.wheelAt.map(w => w[2])), zr = Math.min(...K.wheelAt.map(w => w[2])), nose = K.oz + K.L / 2, tail = K.oz - K.L / 2, R = K.R, span = (P, i) => [Math.min(...P.map(p => p[i])), Math.max(...P.map(p => p[i]))];
  // the short lines from an arch to the end of the car are the bumpers' upper edges
  const fr = lines.find(P => span(P, 0)[0] > zf && span(P, 1)[1] < K.H * 0.75), re = lines.find(P => span(P, 0)[1] - span(P, 0)[0] > 0.25 && span(P, 0)[1] < zr && span(P, 1)[1] < K.H * 0.75 && span(P, 1)[1] - span(P, 1)[0] < 0.3), hood = tops.find(P => span(P, 0)[0] > 0.2);
  const L = { f: [r3(zf + R * 0.72), r3(fr ? span(fr, 1)[0] + 0.02 : Math.min(K.H * 0.42, R * 1.85))], r: [r3(zr - R * 0.72), r3(re ? span(re, 1)[0] : Math.min(K.H * 0.47, R * 2.05))] };
  if (hood) { const z = span(hood, 0); L.b = [r3(z[0]), r3(Math.min(z[1], nose - 0.04)), r3(span(hood, 1)[1]), r3(K.H * 0.40)]; }
  const lid = tops.find(P => span(P, 0)[1] < zr + 0.1 && span(P, 0)[1] > tail + 0.3 && span(P, 1)[1] > 0.5), lip = rears.find(P => span(P, 0)[1] > 0.5);
  if (hood && lid && lip) L.t = [r3(span(lid, 0)[1]), r3(span(lip, 1)[0]), r3(span(lid, 1)[1])];
  if (nose - L.f[0] > 0.12) K.loose = L; console.log(k, 'nose', r3(nose), 'tail', r3(tail), fr ? '' : '(front guessed)', re ? '' : '(rear guessed)', JSON.stringify(L));
}
if (!process.argv.includes('--list')) fs.writeFileSync(file, JSON.stringify(all));
