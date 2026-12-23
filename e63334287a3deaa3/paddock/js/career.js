/*
 * Full Paddock: who you race, and what there is to win. No drawing and no DOM.
 * FP.field() picks rivals whose cars are about as quick as yours, by rating.
 */
(function (root) {
  'use strict';
  const FP = root.FP || {}, { rand, hash, clamp } = FP;
  const PAINTS = ['#c70f1b', '#e8431f', '#e88a1a', '#f3c51d', '#8fc31f', '#1f5b43', '#157f86', '#1d56c4', '#1c2f5c', '#5a3a86', '#8d2f33', '#d9e2e8', '#f4f4f0', '#9aa3ab', '#5b6270', '#17191d'];
  // invented drivers; the same few turn up again and again, so you get to know who is quick
  const NAMES = ['A. Okafor', 'M. Lindqvist', 'T. Baptiste', 'R. Callahan', 'S. Moriyama', 'J. Petrescu', 'D. Vasquez', 'K. Haldane', 'L. Ferrante', 'N. Adeyemi', 'P. Novak', 'C. Ashdown', 'E. Marchetti', 'B. Tanaka', 'O. Reyes', 'H. Bergström', 'I. Kowalska', 'G. Dlamini', 'F. Laurent', 'V. Sato', 'W. Mercer', 'Y. Demir', 'Z. Costa', 'Q. Harlow'];
  const TRY = [{}, { tyre: 1 }, { power: 1 }, { tyre: 1, power: 1 }, { tyre: 1, power: 2, weight: 1 }, { tyre: 2, power: 2, weight: 2, aero: 1 }, { tyre: 3, power: 3, weight: 3, aero: 2, susp: 2 }];
  // the parts that bring a car nearest to a rating
  function tuneTo(id, want) { let best = null, bd = 1e9; for (const t of TRY) { const d = Math.abs(FP.rating(id, t) - want); if (d < bd) { bd = d; best = t; } if (FP.rating(id, t) > want + 40) break; } return { t: best, d: bd }; }
  /* o: { id, tune, n: how many, seed, how: 'same' | 'class' | 'mix', level 0..3, ids: only these cars } → [{ id, tune, paint, no, name, skill }] */
  function field(o) {
    const r = rand(hash(String(o.seed || 1))), me = FP.carOf(o.id), want = o.rate || FP.rating(o.id, o.tune), L = FP.LEVELS[clamp(o.level == null ? 1 : o.level, 0, 3)], out = [], nos = new Set([o.no || 28]);
    let pool = o.ids ? o.ids.slice() : o.how === 'same' ? [o.id] : FP.CARS.filter((c) => o.how === 'class' || me.race ? c.c === me.c : !c.race).map((c) => c.id); let list = pool.map((id) => Object.assign({ id }, tuneTo(id, want))).filter((q) => q.d < (o.how === 'mix' || o.ids ? 45 : 70)).sort((a, b) => a.d - b.d).slice(0, 7); if (!list.length) list = [Object.assign({ id: o.id }, { t: o.tune || {}, d: 0 })];
    const names = NAMES.slice(), bag = []; for (let i = 0; i < o.n; i++) { if (!bag.length) bag.push(...list.slice().sort(() => r() - 0.5)); const q = bag.pop(), c = FP.carOf(q.id), nm = names.splice(Math.floor(r() * names.length), 1)[0]; let no; do no = 2 + Math.floor(r() * 97); while (nos.has(no)); nos.add(no); out.push({ id: q.id, tune: q.t, name: nm, no, paint: out.some((x) => x.id === q.id) || q.id === o.id || r() < 0.4 ? PAINTS[Math.floor(r() * PAINTS.length)] : c.paint, skill: clamp(L.lo + (L.hi - L.lo) * (o.n > 1 ? i / (o.n - 1) : 0.6) + (r() - 0.5) * 0.06, 0, 1) }); }
    return out; // the slowest first; the game puts the quickest at the front of the grid
  }
  // time trial medals: how far off the perfect lap (FP.profile) each one is
  const MEDAL = [1.24, 1.13, 1.06];
  const medalTimes = (id, tune, track, grip) => { const p = FP.profile(FP.spec(id, tune), FP.track(track), grip || 1).time; return MEDAL.map((k) => Math.ceil(p * k * 10) / 10); };
  Object.assign(FP, { PAINTS, NAMES, field, tuneTo, medalTimes, MEDAL }); if (typeof module !== 'undefined') module.exports = FP;
})(typeof window !== 'undefined' ? window : globalThis);
