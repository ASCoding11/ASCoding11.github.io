/*
 * Starving Trials: personal goals. Eight things to try that ask for a different match each (win without a bow, stay out of the middle, live through a
 * night...), listed on the menu with how far you are. Each gives a title to stand beside your own name on the menu and the end screen. Titles are earned
 * only: nothing here is sold, costs anything or makes anyone stronger. Online the others see your title in the room's list and on the end screen: only the
 * goal's id is sent, at the end of your look's line (HK.lookOf in core.js), and an id that is not in HK.TITLES there is ignored.
 *
 * Kept in this browser: localStorage 'hemlock:goals' = { v: 1, n: { <id>: how far }, t: '<id of the title worn, or empty>' }. Anything missing or odd
 * reads as nought. (Apart from 'hemlock:record', so a page from before this keeps the record and leaves the goals alone.)
 * A goal told at the end of a match counts once a match, in M.place (match.js), and like the record only with six or more contenders. Walking out
 * alive counts nothing. HK.Goals.fresh is what this match has given, for the end screen.
 */
(function () {
  'use strict';
  const HK = window.HK, M = HK.Match, KEY = 'hemlock:goals', MIDDLE = 20;      // (m: well inside the ring of stones everyone starts on, 24 m out)
  // id, how many it takes, what to do, the title. (levels: the number is a set of three, one bit a level)
  const LIST = [
    { id: 'parry', of: 10, say: 'Parry 10 swings', title: 'the Steady' },
    { id: 'crate', of: 3, say: 'Reach 3 supply crates after they land', title: 'the Quick' },
    { id: 'wild', of: 3, say: 'Eat 3 kinds of safe wild food in one match', title: 'the Forager' },
    { id: 'night', of: 1, say: 'Live from dusk to dawn in one match', title: 'the Nightwatcher' },
    { id: 'quiet', of: 1, say: 'Walk 300 m, find or use 3 things, and finish in the top five without felling anyone', title: 'the Unseen' },
    { id: 'edge', of: 1, say: 'Walk 300 m, find or use 3 things, and finish in the top five without stepping inside the starting ring', title: 'the Wayfarer' },
    { id: 'nobow', of: 1, say: 'Win without ever holding a bow', title: 'the Close Hand' },
    { id: 'levels', of: 3, say: 'Win a solo match on Easy, on Normal and on Hard', title: 'the Proven', bits: true }
  ];
  const BIT = { easy: 1, normal: 2, hard: 4 }, get = id => LIST.find(g => g.id === id);
  const num = (g, v) => { v = Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0; return g.bits ? v & 7 : Math.min(g.of, v); };
  const count = (g, v) => (g.bits ? (v & 1) + (v >> 1 & 1) + (v >> 2 & 1) : v);
  const G = HK.Goals = { LIST, fresh: [] };
  G.load = function () {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    j = j && typeof j === 'object' ? j : {}; const n = j.n && typeof j.n === 'object' ? j.n : {}, o = { v: 1, n: {}, t: '' };
    for (const g of LIST) o.n[g.id] = num(g, n[g.id]);
    const w = get(j.t); if (w && count(w, o.n[w.id]) >= w.of) o.t = w.id;
    return o;
  };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  G.state = () => { const o = G.load(); return LIST.map(g => { const c = count(g, o.n[g.id]); return { id: g.id, say: g.say, title: g.title, n: c, of: g.of, done: c >= g.of, worn: o.t === g.id }; }); };
  // the title you wear, in the language of the moment ('' for none)
  G.title = () => { const g = get(G.load().t); return g ? HK.t(g.title) : ''; };
  G.titleOf = id => { const g = get(HK.titleOf(id)); return g ? HK.t(g.title) : ''; };
  G.wear = id => { const o = G.load(), g = get(id); if (!g || count(g, o.n[id]) < g.of) return; o.t = o.t === id ? '' : id; save(o); };
  // k more towards a goal (for the levels: that level's bit; for the wild foods: the most in one match)
  function add(id, k) {
    const o = G.load(), g = get(id), was = o.n[id]; if (count(g, was) >= g.of) return;
    o.n[id] = num(g, g.bits ? was | k : id === 'wild' ? Math.max(was, k) : was + k); if (o.n[id] === was) return;
    const done = count(g, o.n[id]) >= g.of; if (done) { G.fresh.push(id); if (!o.t) o.t = id; }      // (the first title goes on by itself; after that it is yours to choose)
    save(o); if (done && M.phase === 'play' && M.me && M.me.alive) HK.emit('msg', HK.t('Goal reached: {goal}', { goal: HK.t(g.say) }), 'good');
  }

  // ---------- one match ----------
  let f = null;
  const counts = () => !!f && M.chars.length >= 6;
  G.start = () => { f = { level: M.mode === 'solo' ? BIT[HK.settings.bots] || 0 : 0, bow: false, middle: false, dusk: false, foods: {}, crates: [] }; G.fresh = []; };
  HK.on('combat', what => { if (what === 'parry' && M.phase === 'play' && counts()) add('parry', 1); });
  HK.on('ate', (type, tox, wild) => { if (!wild || tox || M.phase !== 'play' || !counts()) return; f.foods[type] = 1; add('wild', Object.keys(f.foods).length); });
  // each step of play while you stand (match.js)
  G.step = function (me, t) {
    if (!f) return;
    if (me.item === 'bow') f.bow = true;
    if (t > 1 && !f.middle && Math.hypot(me.pos.x, me.pos.z) < MIDDLE) f.middle = true;
    const T = HK.TUNING, cyc = T.DAY_LEN + T.NIGHT_LEN, s = (t - T.DAY_ONE) % cyc;      // (seconds since the last nightfall)
    if (t >= T.DAY_ONE) { if (s < T.NIGHT_LEN) { if (s < 5) f.dusk = true; } else if (f.dusk) { f.dusk = false; if (counts()) add('night', 1); } }
    const e = HK.Arena.gift(me.pos.x, me.pos.z, t); if (e && t >= e.ts && counts() && f.crates.indexOf(e.ts) < 0 && Math.hypot(e.x - me.pos.x, e.z - me.pos.z) < 3.5) { f.crates.push(e.ts); add('crate', 1); }
  };
  // you are out, in this place, or have won it (place 1)
  G.over = function (place) {
    if (!counts() || !M.me) return;
    // (the two for a high place are for people who were out there: a walk, and three things done, each kind of thing picked up
    // counting once so that dropping it and taking it again is nothing, and every meal, crate, and blow landed or stopped)
    const s = M.mine || {}, did = s.dist >= 300 && Object.keys(s.got || {}).length + (s.ate || 0) + f.crates.length + s.hits + s.blocks + s.parries >= 3;
    if (place <= 5 && did && !M.me.kills) add('quiet', 1);
    if (place <= 5 && did && !f.middle) add('edge', 1);
    if (place === 1) { if (!f.bow) add('nobow', 1); if (f.level) add('levels', f.level); }
    f = null;
  };
})();
