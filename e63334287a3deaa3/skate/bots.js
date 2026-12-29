/*
 * Curb Club: computer skaters and the trick duel. No drawing here; node can run it (tests/run.js uses the bots to check
 * that every level can be skated). A bot only presses the same buttons a player has.
 *   const b = new CC.Bot(skater, builder, { skill: 0..1, seed });  each step: skater.step(b.think());
 * b.task = [trick names] asks it to put those in its next combo (the duel).
 */
(function (root) {
'use strict';
const CC = root.CC || require('./levels.js'), PH = CC.PH, PI = Math.PI, { clamp, wrap } = CC;
const DIR = { n: [0, 0], u: [0, 1], d: [0, -1], l: [-1, 0], r: [1, 0], ul: [-1, 1], ur: [1, 1], dl: [-1, -1], dr: [1, -1] };
const find = (tab, n) => { for (const k in tab) if (tab[k].n === n) return k; return null; };
CC.trickInfo = (n) => { let k; if ((k = find(CC.FLIPS, n))) return { b: 'flip', k, t: CC.FLIPS[k].t }; for (const q in CC.DOUBLE) if (CC.DOUBLE[q].n === n) { const o = CC.DOUBLE[q].t, a = find(CC.FLIPS, q) || find(CC.FLIPS, Object.keys(CC.DOUBLE).find((z) => CC.DOUBLE[z].n === q)); return { b: 'flip', k: a, t: o, twice: find(CC.FLIPS, q) ? 1 : 2 }; } if ((k = find(CC.GRABS, n))) return { b: 'grab', k, t: 0.5 }; if ((k = find(CC.GRINDS, n))) return { b: 'grind', k }; if ((k = find(CC.LIPS, n))) return { b: 'lip', k }; if (n === 'Manual') return { b: 'manual', k: 'n' }; if (n === 'Nose Manual') return { b: 'manual', k: 'u' }; if (n === 'Revert') return { b: 'revert' }; return null; };
class Bot {
  constructor(s, B, o) { o = o || {}; this.s = s; this.B = B; this.w = B.w; this.skill = o.skill == null ? 0.6 : o.skill; this.r = CC.rng(o.seed || 5); this.i = Math.floor(this.r() * B.bots.length); this.I = { x: 0, y: 0, ollie: false, flip: false, grab: false, grind: false, manual: false, special: false }; this.plan = null; this.t = 0; this.stuck = 0; this.mt = 0; this.task = null; this.nearest(); }
  nearest() { let b = 1e9; this.B.bots.forEach((q, i) => { const d = (q[0] - this.s.p[0]) ** 2 + (q[1] - this.s.p[2]) ** 2; if (d < b) { b = d; this.i = i; } }); this.i = (this.i + 1) % this.B.bots.length; }
  pick(tab) { const k = Object.keys(tab); return k[Math.floor(this.r() * k.length)]; }
  think() {
    const s = this.s, I = this.I, w = this.w, r = this.r; this.t += CC.DT; const tk = this.task ? this.task.join() : ''; if (tk !== this.tk) { this.tk = tk; this.sharp = !!tk && r() < this.skill * 1.4; } I.flip = I.special = false; I.x = I.y = 0; if (s.st !== 'air') { I.grab = false; this.plan = null; }
    if (s.st === 'bail') { I.ollie = I.grind = I.manual = false; this.pop = null; return I; }
    if (s.st === 'grind' || s.st === 'lip') return this.hold(I);
    if (s.st === 'air') return this.air(I);
    // ---- rolling ----
    I.grind = false; const sp = s.speed(), p = s.p, steep = s.T && s.T.kind === 1 && s.n[1] < 0.85;
    if (s.man) { const lean = s.bal + s.bv * 0.35; I.manual = true; I.y = clamp(-lean * 4, -1, 1); if (r() < 0.004 * (1 - this.skill)) I.y = -I.y; this.mt -= CC.DT; if (Math.abs(s.bal) > 0.72 || this.mt <= 0 || sp < 2.5) { I.manual = false; I.ollie = false; } }
    else if (s.landT > 0.3 && !s.link) I.manual = false; else if (s.link > 0 && this.wantMan) { I.manual = true; if (this.sharp && this.task && this.task.includes('Nose Manual')) I.y = 1; } else I.manual = false;
    if (sp < 1.2) { this.stuck += CC.DT; if (this.stuck > 3) { this.stuck = 0; const q = this.B.bots[this.i], a = Math.atan2(q[0] - p[0], q[1] - p[2]); s.f = [Math.sin(a), 0, Math.cos(a)]; s.orth(); } } else this.stuck = Math.max(0, this.stuck - CC.DT);
    let q = this.B.bots[this.i]; if ((q[0] - p[0]) ** 2 + (q[1] - p[2]) ** 2 < 14 || this.t > 9) { this.i = r() < 0.75 ? (this.i + 1) % this.B.bots.length : Math.floor(r() * this.B.bots.length); this.t = 0; q = this.B.bots[this.i]; }
    const h = s.heading(); let e = wrap(Math.atan2(q[0] - p[0], q[1] - p[2]) - h); if (this.line) { const L = this.line; e = wrap(Math.atan2(L[0] - p[0], L[1] - p[2]) - h); }
    if (!steep) I.x = clamp(-e * 2.6, -1, 1); if (Math.abs(I.x) < 0.12) I.x = 0;
    // a rail in front? line up, and hop on
    if (!steep && !s.man && sp > 5) this.rails(I, h, sp); else this.line = null;
    if (this.pop && this.pop.t > 0) { this.pop.t -= CC.DT; I.ollie = true; if (this.pop.t <= 0) { I.ollie = false; this.pop = null; } return I; }
    if (steep) { // up a ramp: charge on the way up, let go at the lip
      if (s.v[1] > 2.5) { I.ollie = true; const R = w.rails[s.T.rail], n = w.near(R, p[0], p[1], p[2], true), left = (n.y - p[1]) / s.v[1]; const tl = this.task && CC.trickInfo(this.task[0]); if ((tl ? tl.b === 'lip' : r() < 0.002) && left < 0.11) { I.grind = true; const d = DIR[tl ? tl.k : this.pick(CC.LIPS)]; I.x = d[0]; I.y = d[1]; I.ollie = false; this.lipT = 0.5 + r(); return I; } if (left < 0.02 + (1 - this.skill) * 0.04 * r()) I.ollie = false; }
      else I.ollie = s.v[1] < -1; return I;
    }
    I.ollie = false; if (!s.man && !this.line && sp > 6 && s.n[1] > 0.9 && r() < 0.0012 + this.skill * 0.0065 && this.clear(h, sp * 1.1)) this.pop = { t: 0.2 + r() * 0.3 };
    if (s.man && this.mt < 0.35 && this.mt > 0.3 && r() < this.skill) this.pop = { t: 0.25 };
    if (s.man && this.pop) I.manual = true;
    return I;
  }
  clear(h, d) { const p = this.s.p, u = this.w.ray(p[0], p[1] + 0.5, p[2], Math.sin(h) * d, 0, Math.cos(h) * d); return !u; }
  rails(I, h, sp) {
    const p = this.s.p, fx = Math.sin(h), fz = Math.cos(h); let best = null, bs = 1e9; this.line = null; const tl = this.task && CC.trickInfo(this.task[0]); if (tl && (tl.b === 'grab' || tl.b === 'lip')) return; if (!tl && (this.lazyR = this.lazyR > 0 ? this.lazyR - CC.DT : this.r() < 0.02 * (1 - this.skill) ? 2.5 : 0) > 0) return;
    for (const R of this.w.rails) { if (R.kind === 'coping') continue; const lo = p[1] - 0.3, hi = p[1] + 1.55; if (R.box[5] < lo || R.box[4] > hi || R.len < 2.5) continue; if (R.id === this.s.lastRail && this.s.lastRailT < 3) continue;
      for (const end of [0, 1]) { const a = this.w.at(R, end ? R.len : 0), y = a.y - p[1]; if (y < 0.15 || y > 1.5) continue; const dx = a.x - p[0], dz = a.z - p[2], f = dx * fx + dz * fz, l = dx * fz - dz * fx, t = end ? -1 : 1, al = (a.tx * fx + a.tz * fz) * t; if (f < 0.5 || f > 13 || al < 0.86 || Math.abs(l) > f * 0.5 + 0.3) continue; const q = f + Math.abs(l) * 3; if (q < bs) { bs = q; best = [a, t, f, l, y]; } } }
    if (!best) return; const [a, t, f, l, y] = best; this.line = [a.x + a.tx * t * 1.5, a.z + a.tz * t * 1.5]; if (f > 5) this.line = [a.x - a.tx * t * 2.5, a.z - a.tz * t * 2.5];
    const chg = 0.3, v = PH.pop0 + (PH.pop1 - PH.pop0) * chg / PH.charge, up = (v - Math.sqrt(Math.max(0, v * v - 2 * PH.g * (y + 0.12)))) / PH.g, need = sp * (up + 0.1); if (Math.abs(l) < 1.1 && f < need + sp * chg && f > need * 0.6 && !this.pop) { this.pop = { t: Math.max(0.02, Math.min(chg, (f - need) / sp)) }; this.toRail = true; }
  }
  air(I) {
    const s = this.s, r = this.r, sk = this.skill; I.manual = false; this.lipT = 0.4;
    if (this.toRail && s.air < 1.1) { I.grind = true; if (!this.gk || s.air < 0.02) { const tl = this.task && CC.trickInfo(this.task[0]); this.gk = DIR[tl && tl.b === 'grind' ? tl.k : r() < 0.35 ? 'n' : this.pick(CC.GRINDS)]; this.early = tl && tl.b === 'grind' && this.sharp; } if (s.v[1] < 2 || this.early) { I.y = this.gk[1]; } this.grindX = this.gk[0]; if (s.v[1] < 0.5 || this.early) I.x = this.gk[0] * 0.5; I.ollie = false; return I; }
    if (!this.plan) { // how long have I got? choose what fits
      const tt = s.vert >= 0 ? 2 * Math.max(0, s.v[1]) / PH.g : 2 * Math.max(0.4, s.v[1]) / PH.g, P = this.plan = { l: [], T: tt, spin: 0, sd: r() < 0.5 ? -1 : 1 }; let left = tt - 0.16;
      if (this.task) { for (const n of this.task) { const q = CC.trickInfo(n); if (q && (q.b === 'flip' || q.b === 'grab') && left > q.t) { P.l.push(q); left -= q.t + 0.06; } } if (this.taskSpin && s.vert >= 0) P.spin = this.taskSpin; }
      else if (r() > 0.15 + sk * 1.2) left = 0; else { while (left > 0.44 && P.l.length < 3 && r() < 0.62 + sk * 0.36) { const g = left > 0.6 && r() < 0.4, k = this.pick(g ? CC.GRABS : CC.FLIPS), q = g ? { b: 'grab', k, t: 0.4 + r() * 0.5 } : { b: 'flip', k, t: CC.FLIPS[k].t }; if (s.hot && r() < 0.4 && left > 1.05) { P.l.push({ b: 'special', k: 'n', t: 0.98 }); left -= 1.05; continue; } if (q.t > left) continue; P.l.push(q); left -= q.t + 0.06; } if (tt > 0.95 && r() < 0.35 + sk * 0.5) P.spin = Math.min(4, Math.floor(tt * (0.3 + sk * 1.6))); }
      P.at = 0.05; P.n = 0; P.slip = r() > sk + 0.22 ? r() * 0.3 : 0; P.y0 = s.p[1]; this.wantMan = this.task ? this.task.some((n) => /Manual/.test(n)) : r() < sk * 0.92 && (!s.combo || s.combo.mult < 1 + sk * 11); this.mt = 0.7 + r() * (0.8 + sk * 1.2);
    }
    const P = this.plan, q = P.l[P.n]; I.grab = false;
    if (q && s.air > P.at) { const d = DIR[q.k] || [0, 0]; if (s.air < P.at + 0.05) { I.x = d[0]; I.y = d[1]; if (q.b === 'flip') I.flip = s.air < P.at + 0.03; if (q.b === 'special') I.special = s.air < P.at + 0.03; } if (q.twice && s.air > P.at + 0.1 && s.air < P.at + 0.13 || q.twice > 1 && s.air > P.at + 0.17 && s.air < P.at + 0.2) I.flip = true; if (q.b === 'grab') { I.grab = true; } if (s.air > P.at + q.t + (P.n === P.l.length - 1 ? P.slip : 0)) { I.grab = false; P.n++; P.at = s.air + 0.05; } }
    const need = P.spin * PI; if (P.spin && Math.abs(s.spin) < need - 0.7 && s.air > 0.1 && (!q || s.air > P.at + 0.06 || q.b === 'grab')) I.x = P.sd;
    if (this.wantMan && s.v[1] < -2) { const u = this.w.under(s.p[0], s.p[1], s.p[2], 2.2); if (u || s.vert >= 0) I.manual = !!s.combo; if (this.sharp && this.task && this.task.includes('Nose Manual')) I.y = 1; } I.ollie = false; return I;
  }
  hold(I) { // on a rail or stalled on a lip: keep level, then hop off
    const s = this.s, r = this.r; I.manual = false; const lean = s.bal + s.bv * (0.2 + this.skill * 0.2); I.x = clamp(-lean * 4, -1, 1); if (Math.abs(I.x) < 0.15) I.x = 0; if (r() < 0.01 * (1 - this.skill)) I.x = -I.x; this.toRail = false; this.gk = null; this.plan = null;
    if (s.st === 'lip') { I.grind = s.t < this.lipT; I.ollie = false; return I; } I.grind = false; const R = s.rail, left = R.closed ? 9 : (s.dir > 0 ? R.len - s.rs : s.rs) / s.rv; I.ollie = left < 0.32 || Math.abs(s.bal) > 0.8; if (left < 0.07 || (Math.abs(s.bal) > 0.88 && s.chg > 0.05)) I.ollie = false; return I;
  }
}
CC.Bot = Bot;

// ---------- the trick duel: S-L-A-M ----------
/*
 * One skater sets a trick line, everyone else has to land it. Miss it and you get a letter; spell SLAM and you are out.
 * The engine only knows ids. The page (or, online, the host) calls tick(now) and report(id, round, tricks). Its whole state
 * is plain data (d) so the host can send it as JSON.
 * phases: set (who has until end to land a line), copy (the others have until end), show (a breather), over.
 */
CC.SLAM = 'SLAM'; const SET_T = 26000, COPY_T = 26000, SHOW_T = 3800;
class Duel {
  constructor(ids, now, rnd) { this.d = { r: 1, ph: 'set', w: ids[Math.floor((rnd || Math.random)() * ids.length)], end: now + SET_T, tr: [], L: {}, ok: {}, win: '' }; for (const i of ids) this.d.L[i] = 0; }
  static from(d) { const q = Object.create(Duel.prototype); q.d = d; return q; }
  alive() { return Object.keys(this.d.L).filter((i) => this.d.L[i] < 4); }
  join(id) { if (!(id in this.d.L)) this.d.L[id] = 4; } // too late to play this one: watch
  drop(id, now) { if (!(id in this.d.L)) return; delete this.d.L[id]; delete this.d.ok[id]; if (this.d.w === id && this.d.ph === 'set') this.next(now, id); this.check(now); }
  // what of a landed combo others will have to copy: up to three different named tricks, hardest first, kept in order
  static line(list) { const seen = {}, out = []; for (const e of list) { if (!/^(flip|grab|grind|lip|man)$/.test(e.k) || seen[e.n]) continue; seen[e.n] = 1; out.push(e); } const top = out.slice().sort((a, b) => b.full - a.full).slice(0, 3); return out.filter((e) => top.includes(e)).map((e) => e.n); }
  static has(list, tr) { const got = {}; for (const e of list) got[e.n] = 1; return tr.every((n) => got[n]); }
  report(id, r, list, now) { // somebody landed a combo
    const d = this.d; if (r !== d.r || !(id in d.L) || d.L[id] >= 4) return false;
    if (d.ph === 'set' && id === d.w) { const l = Duel.line(list); if (!l.length) return false; d.tr = l; d.ph = 'copy'; d.end = now + COPY_T; d.ok = { [id]: 1 }; this.check(now); return true; }
    if (d.ph === 'copy' && !d.ok[id] && Duel.has(list, d.tr)) { d.ok[id] = 1; this.check(now); return true; } return false;
  }
  check(now) { const d = this.d; if (d.ph === 'over') return; const a = this.alive(); if (a.length <= 1) { d.ph = 'over'; d.win = a[0] || ''; d.end = now; return; } if (d.ph === 'copy' && a.every((i) => d.ok[i])) this.judge(now); }
  judge(now) { const d = this.d; d.miss = []; for (const i of this.alive()) if (!d.ok[i]) { d.L[i]++; d.miss.push(i); } const a = this.alive(); if (a.length <= 1) { d.ph = 'over'; d.win = a[0] || d.w; d.end = now; return; } d.ph = 'show'; d.end = now + SHOW_T; }
  next(now, gone) { const d = this.d, all = Object.keys(d.L).concat(gone ? [gone] : []).sort(); let i = all.indexOf(d.w), n = d.w; for (let k = 0; k < all.length; k++) { i = (i + 1) % all.length; if (all[i] !== gone && d.L[all[i]] < 4) { n = all[i]; break; } } d.w = n; d.r++; d.ph = 'set'; d.tr = []; d.ok = {}; d.miss = []; d.end = now + SET_T; }
  tick(now) { const d = this.d; if (d.ph === 'over' || now < d.end) return false; if (d.ph === 'set') { this.next(now); return true; } if (d.ph === 'copy') { this.judge(now); return true; } if (d.ph === 'show') { this.next(now); return true; } return false; }
}
CC.Duel = Duel;
if (typeof module !== 'undefined' && module.exports) module.exports = CC;
})(typeof window !== 'undefined' ? window : globalThis);
