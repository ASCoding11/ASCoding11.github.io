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
    const names = NAMES.slice(), bag = []; for (let i = 0; i < o.n; i++) { if (!bag.length) bag.push(...list.slice().sort(() => r() - 0.5)); const q = bag.pop(), c = FP.carOf(q.id), nm = names.splice(Math.floor(r() * names.length), 1)[0]; let no; do no = 2 + Math.floor(r() * 97); while (nos.has(no)); nos.add(no); out.push({ id: q.id, tune: q.t, name: nm, no, paint: out.some((x) => x.id === q.id) || q.id === o.id || r() < 0.4 ? PAINTS[Math.floor(r() * PAINTS.length)] : c.paint, skill: clamp(L.lo + (L.hi - L.lo) * (o.n > 1 ? i / (o.n - 1) : 0.6) + (r() - 0.5) * 0.06 - (o.soft || 0), -0.8, 1) }); }
    return out; // the slowest first; the game puts the quickest at the front of the grid
  }
  // time trial medals: how far off the perfect lap (FP.profile) each one is
  const MEDAL = [1.24, 1.13, 1.06];
  const medalTimes = (id, tune, track, grip) => { const p = FP.profile(FP.spec(id, tune), FP.track(track), grip || 1).time; return MEDAL.map((k) => Math.ceil(p * k * 10) / 10); };

  /* ---------- money ----------
   * Credits come from driving and nothing else. Parts cost more on dearer cars. */
  const START = 4000, base = (id) => Math.pow(Math.max(9000, FP.carOf(id).price), 0.75), PARTK = { tyre: [0, 1.6, 3.6, 7.5], power: [0, 1.4, 3.2, 6.5], weight: [0, 1.2, 2.8, 5.5], susp: [0, 1.0, 2.4], brake: [0, 0.8, 1.9], aero: [0, 1.0, 2.6] }, r50 = (v) => Math.round(v / 50) * 50;
  const partCost = (id, k, lv) => r50(base(id) * PARTK[k][lv]), sellFor = (id) => r50(FP.carOf(id).price * 0.6);
  const PLACE = [1, 0.62, 0.42, 0.28, 0.20, 0.14, 0.11, 0.09], POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
  // a quick race pays by distance, how hard the rivals are and where you finish
  const racePay = (km, n, level, place) => r50(km * 160 * (0.75 + level * 0.35) * (0.35 + 0.65 * (n - place + 1) / n) * (0.5 + n / 14)), MEDPAY = [0, 400, 900, 2000];

  /* ---------- career events ----------
   * who: which cars may enter (c classes, dt driven wheels, old: built before, ids). cap: highest rating allowed.
   * rate: about how quick the rivals' cars are (fixed: they never adjust to yours). rounds: [circuit, laps, light, rain]. */
  const EVENTS = [
    { id: 'town', lic: 0, n: 'Town Cup', about: 'Everyday cars, close racing, very little to lose.', who: { c: ['town'] }, cap: 430, rate: 376, soft: 0.1, level: 0, prize: 3000, rounds: [['larkfield', 3]] },
    { id: 'front', lic: 0, n: 'Front Runners', about: 'Front-wheel drive only. Slow in, or the front tyres go straight on.', who: { dt: ['FF'] }, cap: 475, rate: 405, soft: 0.1, level: 0, prize: 4200, rounds: [['momiji', 3]] },
    { id: 'open', lic: 0, n: 'Open Sunday', about: 'Bring what you came in. A bit of everything on the grid.', who: { road: 1 }, cap: 480, rate: 432, level: 0, prize: 5200, rounds: [['tern', 3, 'evening']] },
    { id: 'week', lic: 0, n: 'Club Championship', about: 'Three rounds, points for every finisher. Being there every time beats winning once.', who: { road: 1 }, cap: 490, rate: 446, level: 1, prize: 14000, rounds: [['larkfield', 3], ['momiji', 2], ['tern', 2]] },
    { id: 'saloon', lic: 1, n: 'Saloon Trophy', about: 'Four doors each and no manners.', who: { c: ['saloon'] }, cap: 560, rate: 496, level: 1, prize: 9500, rounds: [['aldermoor', 3]] },
    { id: 'nine', lic: 1, n: 'Turbo Night', about: 'Nineties coupes under the city lights.', who: { c: ['nineties'] }, cap: 550, rate: 488, level: 1, prize: 9500, rounds: [['quay', 4, 'night']] },
    { id: 'pass', lic: 1, n: 'Mountain Run', about: 'Up and over Passo Corvo with walls for company.', who: { road: 1 }, cap: 540, rate: 482, level: 1, prize: 10500, rounds: [['corvo', 3]] },
    { id: 'rain', lic: 1, n: 'Rainmaster', about: 'It is raining at Momiji. It is always raining at Momiji.', who: { road: 1 }, cap: 560, rate: 494, level: 1, prize: 12000, rounds: [['momiji', 4, '', 1]] },
    { id: 'muscle', lic: 1, n: 'Big Bore Double', about: 'Two rounds for the loud ones: an oval, then somewhere with corners.', who: { c: ['muscle'] }, cap: 580, rate: 492, level: 1, prize: 21000, rounds: [['copperhead', 5], ['larkfield', 4]] },
    { id: 'old', lic: 2, n: 'Golden Age', about: 'Built before 1970, on tyres to match.', who: { old: 1970 }, cap: 640, rate: 470, level: 1, prize: 19000, rounds: [['aldermoor', 3, 'evening']] },
    { id: 'exotic', lic: 2, n: 'Riviera Grand Tour', about: 'Exotics in the streets of Porto Selvo, then flat out along the cape.', who: { c: ['exotic'] }, cap: 650, rate: 560, level: 1, prize: 48000, rounds: [['selvo', 4], ['tern', 3, 'evening']] },
    { id: 'tour', lic: 2, n: 'Touring Series', about: 'Identical racing saloons, three rounds, a lot of borrowed paint.', who: { ids: ['tour'] }, cap: 640, rate: 592, level: 1, prize: 62000, rounds: [['larkfield', 5], ['aldermoor', 3], ['momiji', 4]] },
    { id: 'jun', lic: 2, n: 'Junior Formula', about: 'The bottom rung of the single-seater ladder. Everybody here wants the top one.', who: { ids: ['junior'] }, cap: 700, rate: 638, level: 1, prize: 56000, rounds: [['tern', 3], ['selvo', 5], ['aldermoor', 3]] },
    { id: 'oval', lic: 2, n: 'Copperhead 25', about: 'Stock cars, twelve laps, inches apart. Use the tow.', who: { ids: ['stock'] }, cap: 660, rate: 609, level: 1, prize: 52000, rounds: [['copperhead', 12, 'evening']] },
    { id: 'gt', lic: 3, n: 'GT World Tour', about: 'Slicks, wings and four very different circuits.', who: { ids: ['gt'] }, cap: 720, rate: 650, level: 2, prize: 150000, rounds: [['aldermoor', 3], ['quay', 4, 'night'], ['momiji', 4, '', 1], ['tern', 4]] },
    { id: 'long', lic: 3, n: 'Dusk to Dark', about: 'Prototypes on the longest circuit, as long as we dare ask.', who: { ids: ['proto'] }, cap: 830, rate: 735, soft: 0.1, level: 2, prize: 140000, rounds: [['aldermoor', 8, 'night']] },
    { id: 'gp', lic: 3, n: 'Grand Prix Season', about: 'Four races in the fastest cars there are. This is the one.', who: { ids: ['gp'] }, cap: 980, rate: 910, soft: 0.15, level: 2, prize: 320000, rounds: [['tern', 5], ['selvo', 8], ['quay', 5, 'night'], ['aldermoor', 6]] }
  ];
  const EBY = {}; for (const e of EVENTS) EBY[e.id] = e;
  const mayEnter = (e, id) => { const c = FP.carOf(id), w = e.who; return !(w.c && !w.c.includes(c.c)) && !(w.dt && !w.dt.includes(c.dt)) && !(w.old && c.y >= w.old) && !(w.ids && !w.ids.includes(id)) && !(w.road && c.race); };
  const fits = (e, id, tune) => !mayEnter(e, id) ? 'car' : FP.rating(id, tune) > e.cap ? 'fast' : '';
  // the same seven rivals for every round of a championship
  const eventField = (e, seed) => field({ id: e.who.ids ? e.who.ids[0] : 'pim', ids: FP.CARS.filter((c) => mayEnter(e, c.id)).map((c) => c.id), rate: e.rate, level: e.level, soft: e.soft, n: 7, seed: e.id + '|' + seed });
  const prizeFor = (e, place, first) => r50(e.prize * (PLACE[place - 1] || 0.09) * (first && place === 1 ? 1.5 : 1));

  /* ---------- licence tests ----------
   * Each one teaches a single thing in a borrowed car. kind: stop (be still inside the box from s1, len metres long),
   * run (as quick as you can from s0 to s1), cones (pass each one on its side: + left). s0 may be behind the line (minus).
   * v0 rolling start in m/s. help: driving help fixed for the test. t: bronze, silver, gold seconds, from
   * tests/licence-check.js, which drives every test. */
  const LICS = [{ id: 1, n: 'Club licence', about: 'Brake, turn, go. The things every quick lap is made of.', gift: 'wren' }, { id: 2, n: 'National licence', about: 'More speed, less help, and rain.', cash: 40000 }, { id: 3, n: 'International licence', about: 'Racing cars, and the nerve they ask for.', cash: 120000 }];
  const TESTS = [
    { id: 'c1', lic: 1, kind: 'stop', n: 'Stop in the box', car: 'pim', track: 'larkfield', s0: -140, s1: 60, len: 10, say: 'Go flat out, then stop inside the red box. Tyres stop you, not wishes: brake once, hard, in a straight line.' },
    { id: 'c2', lic: 1, kind: 'run', n: 'Slow in, fast out', car: 'pim', track: 'larkfield', s0: 60, s1: 480, v0: 16, say: 'Two right-hand bends. Finish braking before you turn, touch the inside, and let the car run wide on the way out.' },
    { id: 'c3', lic: 1, kind: 'cones', n: 'Weave', car: 'wren', track: 'larkfield', s0: -135, s1: 185, v0: 8, cones: [[-88, 1], [-52, -1], [-16, 1], [20, -1], [56, 1], [92, -1], [128, 1]], say: 'Follow the arrows, one side then the other. Turn early and gently: the car always answers a moment late.' },
    { id: 'c4', lic: 1, kind: 'run', n: 'One bend sets up the next', car: 'ciel', track: 'larkfield', s0: 680, s1: 1290, v0: 18, say: 'Left and right with no rest between. Give up a little in the first bend so you are in the right place for the second.' },
    { id: 'c5', lic: 1, kind: 'run', n: 'The whole lap', car: 'pimr', track: 'larkfield', s0: -60, s1: 1953, v0: 20, say: 'Everything so far, in one lap of Larkfield. Be tidy first and quick second.' },
    { id: 'n1', lic: 2, kind: 'stop', n: 'From two hundred', car: 'k4', track: 'aldermoor', s0: -60, s1: 330, len: 14, v0: 44, say: 'Twice the speed takes four times the room. Find the braking point, then trust it.' },
    { id: 'n2', lic: 2, kind: 'stop', n: 'Without a net', car: 'marsh', track: 'larkfield', s0: -140, s1: 80, len: 12, help: { abs: 0, abrk: 0 }, say: 'Anti-lock is off. Stand on the pedal and the wheels lock and slide. Press, ease, press again.' },
    { id: 'n3', lic: 2, kind: 'run', n: 'Hairpins', car: 'raijin', track: 'corvo', s0: 680, s1: 1420, v0: 18, say: 'Four hairpins up the mountain. Wait, wait, then turn: a late corner is a fast exit.' },
    { id: 'n4', lic: 2, kind: 'run', n: 'In the wet', car: 'kitsune', track: 'momiji', s0: 640, s1: 1300, v0: 20, wet: 1, say: 'Rain takes a third of your grip. Brake sooner, and squeeze the gas instead of stamping on it.' },
    { id: 'n5', lic: 2, kind: 'run', n: 'Weight on the nose', car: 'heck', track: 'aldermoor', s0: 460, s1: 1340, v0: 45, say: 'The engine hangs behind the back wheels. A small lift before the bend puts weight on the front and helps it turn.' },
    { id: 'i1', lic: 3, kind: 'run', n: 'Flat, nearly', car: 'stock', track: 'copperhead', s0: -120, s1: 2057, v0: 70, say: 'One lap of the banking. The road holds you up, so keep it smooth: every wobble costs speed.' },
    { id: 'i2', lic: 3, kind: 'run', n: 'No safety catch', car: 'v8', track: 'quay', s0: 420, s1: 1240, v0: 40, tod: 'night', help: { tc: 0 }, say: 'Six hundred horsepower and no traction control. Straighten the wheel first, then feed in the gas.' },
    { id: 'i3', lic: 3, kind: 'run', n: 'Between the walls', car: 'junior', track: 'selvo', s0: -60, s1: 1856, v0: 30, say: 'A lap of the harbour. Leave a hand’s width to the wall and use all the rest.' },
    { id: 'i4', lic: 3, kind: 'run', n: 'Trust the wing', car: 'gt', track: 'aldermoor', s0: 1900, s1: 3120, v0: 45, say: 'The faster you go, the harder the air presses you down. Lift where a road car would brake.' },
    { id: 'i5', lic: 3, kind: 'run', n: 'The top step', car: 'gp', track: 'tern', s0: -80, s1: 3343, v0: 60, say: 'A full lap in the Grand Prix car. It is only frightening when you slow down.' }
  ];
  const TT = { c1: [15.8, 13.9, 12.9], c2: [21.2, 18.6, 17.3], c3: [16.3, 14.2, 13.3], c4: [26.8, 23.5, 21.9], c5: [80.5, 70.4, 65.7], n1: [15.5, 13.6, 12.7], n2: [16.6, 14.6, 13.6], n3: [35.9, 31.4, 29.3], n4: [33.4, 29.2, 27.3], n5: [22.8, 20, 18.6], i1: [33.4, 29.2, 27.3], i2: [32.3, 28.3, 26.4], i3: [76.5, 66.9, 62.4], i4: [32, 28, 26.1], i5: [71.1, 62.2, 58.1] };
  for (const t of TESTS) t.t = TT[t.id] || [99, 90, 80]; const XBY = {}; for (const t of TESTS) XBY[t.id] = t;
  // watches one attempt. step() after every step of the race: null while it runs, then { ok, t, why }
  class Test {
    constructor(d, t) { this.d = d; this.t = t; this.next = 0; this.pen = 0; this.hits = []; this.res = null; this.was = null; }
    place(c) { const d = this.d, t = this.t, i = ((Math.round(d.s0 / t.ds) % t.n) + t.n) % t.n; c.place(t, d.s0, d.kind === 'run' ? clamp(t.ln[i], -t.hw[i] + 1.5, t.hw[i] - 1.5) : 0); }
    go(c) { if (this.d.v0) c.launch(this.d.v0); }
    step(c, time) {
      if (this.res) return null; const d = this.d, end = (ok, why, tm) => (this.res = { ok, why, t: ok ? (tm == null ? time : tm) + this.pen : 0 }); if (c.off >= 4) return end(false, 'off'); if (c.hit > 3) return end(false, 'wall');
      const nose = c.dist + 0; for (; d.cones && this.next < d.cones.length && nose >= d.cones[this.next][0]; this.next++) { const side = d.cones[this.next][1], q = c.lat * side; if (q < 0.15) return end(false, 'side'); if (q < c.s.tk / 2 + 0.28) { this.pen += 1; this.hits.push(this.next); } }
      if (d.kind === 'stop') { if (c.dist > d.s1 + d.len) return end(false, 'over'); if (c.dist >= d.s1 && c.u < 0.25) return end(true); }
      else if (c.dist >= d.s1) return end(true, '', time - (c.dist - d.s1) / Math.max(4, c.u)); if (time > 60 + (d.s1 - d.s0) / 5) return end(false, 'slow'); return null;
    }
  }
  const testMedal = (d, t) => d.t.filter((q) => t <= q).length;
  // which licences a save holds: every test of it at bronze or better
  const licence = (lic) => { let n = 0; for (const L of LICS) { if (TESTS.filter((t) => t.lic === L.id).every((t) => (lic[t.id] || 0) > 0)) n = L.id; else break; } return n; };
  // The car a save would enter an event in: the one it drives if that fits, or the best of its others that does.
  const carFor = (save, e) => { const ok = Object.keys(save.own).filter((id) => !fits(e, id, save.own[id].tune)), r = (id) => FP.rating(id, save.own[id].tune); return ok.includes(save.car) ? save.car : ok.sort((a, b) => r(b) - r(a))[0] || null; };
  // What the Career page puts first: a championship under way, then the first open event not yet won that a car of yours
  // fits, then the next licence, then an event that needs a car you don't have. Nothing once all of them are won.
  const nextUp = (save) => { const L = licence(save.lic), R = save.run; if (R) return { kind: 'run', e: EBY[R.ev], car: R.car, r: R.r };
    const left = EVENTS.filter((e) => e.lic <= L && !(save.ev[e.id] && save.ev[e.id].p === 1)), e = left.find((q) => carFor(save, q)); if (e) return { kind: 'event', e, car: carFor(save, e), r: 0 };
    return L < LICS.length ? { kind: 'tests', l: LICS[L] } : left.length ? { kind: 'car', e: left[0], car: null, r: 0 } : null; };
  Object.assign(FP, { carFor, nextUp, PAINTS, NAMES, field, tuneTo, medalTimes, MEDAL, START, partCost, sellFor, PLACE, POINTS, racePay, MEDPAY, EVENTS, eventOf: (id) => EBY[id], mayEnter, fits, eventField, prizeFor, LICS, TESTS, testOf: (id) => XBY[id], Test, testMedal, licence }); if (typeof module !== 'undefined') module.exports = FP;
})(typeof window !== 'undefined' ? window : globalThis);
