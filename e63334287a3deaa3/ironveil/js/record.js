/* WWII Frontline: Warzone: your own RECORD: matches, wins, best run, a rank that rises with play, and three small challenges a day (Warzone only;
   mp.js loads before this and calls it: down, fell, start, finish, draw, results).
   FOR LOOKING AT ONLY. Nothing here makes a soldier stronger, opens anything or is sold, and nobody else is sent it. Nothing is lost by staying away:
   no streak of days, no countdown, and a challenge not done is just replaced.
   SAVED on this browser: localStorage 'ironveil:mprecord' = {v: 1, m matches, w wins, k men down, d falls, r best run (men down in one life), p points, h places taken in Strongpoints,
   day: 'YYYY-M-D' (the player's own date), c: [how far each of today's three is]}. Anything missing or odd reads as nought. (The Locker's own count,
   'ironveil:mptally', is separate: it counts only matches against people.)
   WHAT COUNTS: a match that ends while you are in it and in which you got someone or fell. Walking out early, or practice alone, adds no match; what
   you had done for the day's challenges stays. */
'use strict';
(() => {
  const MO = window.MO, MP = MO.mp, KEY = 'ironveil:mprecord', T = (s, v) => MO.T(s, v), REC = MP.record = {};
  const PTS = REC.PTS = { match: 100, win: 100, down: 10, most: 30, task: 150 };      // points: a finished match, a win, each man down (30 a match at most), a challenge
  const RANKS = REC.RANKS = [[0, 'Recruit'], [300, 'Private'], [900, 'Private First Class'], [1800, 'Corporal'], [3000, 'Sergeant'], [4800, 'Staff Sergeant'], [7200, 'Master Sergeant'], [10500, 'Second Lieutenant'],
    [15000, 'First Lieutenant'], [21000, 'Captain'], [29000, 'Major'], [40000, 'Colonel']];
  /* one from each row a day, by the date, so everyone has the same three. [words, how many, does this count?] e: what happened: {t: 'down', head, gun, run} or {t: 'match', won, map} */
  const down = (f) => (e) => e.t === 'down' && f(e), POOL = REC.POOL = [
    [['Finish 2 matches', 2, (e) => e.t === 'match'], ['Finish a match at the crossroads', 1, (e) => e.t === 'match' && e.map === 'crossroads'], ['Finish a match in the hamlet', 1, (e) => e.t === 'match' && e.map === 'hamlet'], ['Win a match', 1, (e) => e.t === 'match' && e.won]],
    [['Bring down 15 soldiers', 15, down(() => true)], ['Bring down 8 with the rifle', 8, down((e) => e.gun === 'rifle')], ['Bring down 8 with the submachine gun', 8, down((e) => e.gun === 'smg')]],
    [['Bring down 3 in one life', 1, down((e) => e.run === 3)], ['Bring down 3 with a shot to the head', 3, down((e) => e.head)], ['Bring one down with a grenade', 1, down((e) => e.gun === 'grenade')]]];
  const num = (v) => (Number.isFinite(+v) ? Math.min(1e7, Math.max(0, Math.floor(+v))) : 0), day = REC.day = () => { const d = REC.now ? new Date(REC.now) : new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const tasks = REC.tasks = (dy) => { const p = dy.split('-'), n = Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5); return POOL.map((l, i) => l[(n + (i ? Math.floor(n / (i * 4)) : 0)) % l.length]); };
  function read() { let j = null; try { j = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!j || typeof j !== 'object' || Array.isArray(j)) j = {}; const o = { v: 1 }; for (const k of ['m', 'w', 'k', 'd', 'r', 'p', 'h']) o[k] = num(j[k]);
    o.day = day(); o.c = [0, 1, 2].map((i) => (j.day === o.day && Array.isArray(j.c) ? num(j.c[i]) : 0)); return o; }
  const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const rank = REC.rank = (p) => { let i = 0; while (i + 1 < RANKS.length && p >= RANKS[i + 1][0]) i++; return i; };
  REC.read = read; let run = 0, was = null, got = [], last = null;
  /* something happened: does it move one of today's three? */
  function mark(o, e) { tasks(o.day).forEach((t, i) => { if (o.c[i] >= t[1] || !t[2](e)) return; o.c[i]++; if (o.c[i] === t[1]) { o.p += PTS.task; got.push(t[0]); if (e.t === 'down') MO.hud.msg(T('Challenge done: {c}', { c: T(t[0]) })); } }); }
  REC.start = () => { run = 0; got = []; last = null; was = read().p; };
  REC.fell = () => { run = 0; };
  REC.down = (how) => { run++; const o = read(); o.k++; o.r = Math.max(o.r, run); mark(o, { t: 'down', head: how === 'head', gun: how === 'grenade' || how === 'melee' ? how : MO.weapon.name.indexOf('THOMPSON') >= 0 ? 'smg' : 'rifle', run: run }); write(o); };
  /* the match is over (mp.js over()): q = {k, d, won, map, real: it was a match and not practice} */
  REC.finish = (q) => { last = null; if (was === null) return; const from = was; was = null; const o = read(); if (q.real && q.k + q.d > 0) { o.m++; o.d += q.d; if (q.won) o.w++; o.p += PTS.match + (q.won ? PTS.win : 0) + Math.min(PTS.most, q.k + (q.took || 0)) * PTS.down; o.h += q.took || 0; mark(o, { t: 'match', won: q.won, map: q.map }); write(o); }
    if (o.p > from) last = { from: from, to: o.p, got: got.slice() }; };

  /* ---- drawing it: the start screen and the last screen */
  const el = (cls, text) => { const e = document.createElement('div'); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, n = (v) => v.toLocaleString(document.documentElement.lang || 'en');
  function bar(p) { const i = rank(p), a = RANKS[i][0], z = RANKS[i + 1], b = el('rc-bar'), f = el(); f.style.width = (z ? Math.round((p - a) / (z[0] - a) * 100) : 100) + '%'; b.appendChild(f); return b; }
  const next = (p) => { const z = RANKS[rank(p) + 1]; return z ? T('{n} points to {r}', { n: n(z[0] - p), r: T(z[1]) }) : T('The highest rank'); };
  function head(p, text) { const h = el('rc-h'); h.appendChild(el('rc-r', T(RANKS[rank(p)][1]))); h.appendChild(el('rc-n', text)); return h; }
  function today(o) { const l = el('rc-l'); tasks(o.day).forEach((t, i) => { const c = Math.min(o.c[i], t[1]), d = c >= t[1], r = el('rc-t' + (d ? ' on' : '')); r.appendChild(el('', T(t[0]))); r.appendChild(el('rc-c', d ? T('Completed') : c + ' / ' + t[1])); l.appendChild(r); }); return l; }
  REC.draw = (box) => { const o = read(); box.textContent = ''; box.appendChild(head(o.p, next(o.p))); box.appendChild(bar(o.p));
    box.appendChild(el('rc-s', o.m ? T('Matches: {m}. Won: {w}. Most brought down in one life: {r}.', { m: n(o.m), w: n(o.w), r: o.r }) : T('Finish a match to start your record.')));
    box.appendChild(el('rc-k', T("Today's challenges"))); box.appendChild(today(o)); };
  REC.results = (box) => { box.textContent = ''; box.hidden = !last; if (!last) return; const up = rank(last.to) > rank(last.from); box.appendChild(head(last.to, T('+{n} points', { n: n(last.to - last.from) }))); box.appendChild(bar(last.to));
    box.appendChild(el('rc-s' + (up ? ' up' : ''), up ? T('Promoted to {r}.', { r: T(RANKS[rank(last.to)][1]) }) : next(last.to))); last.got.forEach((c) => box.appendChild(el('rc-s up', T('Challenge done: {c}', { c: T(c) })))); };
})();
