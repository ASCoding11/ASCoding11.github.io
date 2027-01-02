/* WWII Frontline: Crossroads: your own RECORD: matches, wins, best run, a rank that rises with play, and three small challenges a day (Warzone only;
   mp.js loads before this and calls it: down, fell, start, finish, draw, results).
   FOR LOOKING AT ONLY. Nothing here makes a soldier stronger, opens anything or is sold. The others in the room are sent the number of your rank (`rk`), and nothing else of it. Nothing is lost by staying away:
   no streak of days, no countdown, and a challenge not done is just replaced.
   SAVED on this browser: localStorage 'ironveil:mprecord' = {v: 1, m matches, w wins, k men down, d falls, r best run (men down in one life), p points, h places taken in Strongpoints,
   day: 'YYYY-M-D' (the player's own date), c: [how far each of today's three is]}. Anything missing or odd reads as nought. (The Locker's own count,
   'ironveil:mptally', is separate: it counts only matches against people.)
   WHAT COUNTS: a match that ends while you are in it and in which you got someone or fell. Walking out early, or practice alone, adds no match; what
   you had done for the day's challenges stays. */
'use strict';
(() => {
  const MO = window.MO, T = (s, v) => MO.T(s, v);
  /* What Warzone's record and the campaign's (js/service.js) share: a save, a ladder of ranks, three challenges a day, and how they are drawn.
     o: {key, ranks: [[points, name], ...], pool: three rows of [words, how many, does this count?], task: points for one, fields: the numbers saved,
     line(rec): the words under the bar, top: the words at the last rank, up: the words for a new one ({r})}. The caller adds what happened and what it is worth. */
  MO.record = (O) => {
    const KEY = O.key, REC = {}, RANKS = REC.RANKS = O.ranks, POOL = REC.POOL = O.pool;
    const num = (v) => (Number.isFinite(+v) ? Math.min(1e7, Math.max(0, Math.floor(+v))) : 0), day = REC.day = () => { const d = REC.now ? new Date(REC.now) : new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
    const tasks = REC.tasks = (dy) => { const p = dy.split('-'), n = Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5); return POOL.map((l, i) => l[(n + (i ? Math.floor(n / (i * 4)) : 0)) % l.length]); };
    function read() { let j = null; try { j = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!j || typeof j !== 'object' || Array.isArray(j)) j = {}; const o = { v: 1 }; for (const k of O.fields) o[k] = num(j[k]);
      o.day = day(); o.c = [0, 1, 2].map((i) => (j.day === o.day && Array.isArray(j.c) ? num(j.c[i]) : 0)); return o; }
    const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
    const rank = REC.rank = (p) => { let i = 0; while (i + 1 < RANKS.length && p >= RANKS[i + 1][0]) i++; return i; };
    REC.read = read; REC.write = write; REC.mine = () => rank(read().p);
    /* the badge of a rank (its number), drawn in lines: chevrons, then chevrons with bars under them, then upright bars, then stars. Our own, not any army's */
    REC.badge = (i, cls) => { i = Math.max(0, Math.min(RANKS.length - 1, i | 0)); const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), up = (y) => 'M4 ' + (y + 6) + 'L12 ' + y + 'L20 ' + (y + 6), star = (x, y, r) => { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.42 : r; d += (k ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return d + 'Z'; };
      const D = [['M5 12H19'], [up(9)], [up(6), 'M5 18H19'], [up(6), up(12)], [up(3), up(9), up(15)], [up(3), up(7.5), up(12), 'M5 22H19'], [up(2.6), up(6.6), up(10.6), 'M5 19H19', 'M5 22.6H19'], ['M12 4V20'], ['M8 4V20', 'M16 4V20'], ['M6 4V20', 'M12 4V20', 'M18 4V20'], [star(12, 12.5, 10)], [star(6.5, 12, 6), star(17.5, 12, 6)]][i] || ['M5 12H19'];
      s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'rk' + (cls ? ' ' + cls : '')); s.setAttribute('role', 'img'); s.setAttribute('aria-label', T(RANKS[i][1])); const t = document.createElementNS(NS, 'title'); t.textContent = T(RANKS[i][1]); s.appendChild(t);
      for (const d of D) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (i > 9) p.setAttribute('class', 'fill'); s.appendChild(p); } return s; };
    let got = [], last = null;
    /* something happened: does it move one of today's three? */
    const mark = REC.mark = (o, e) => { tasks(o.day).forEach((t, i) => { if (o.c[i] >= t[1] || !t[2](e)) return; o.c[i]++; if (o.c[i] === t[1]) { o.p += O.task; got.push(t[0]); if (e.t !== 'match') MO.hud.msg(T('Challenge done: {c}', { c: T(t[0]) })); } }); };
    REC.clear = () => { got = []; last = null; };
    /* what it came to, for results(): the points before and after, and the challenges done since clear() */
    REC.done = (from, to) => { last = to > from ? { from: from, to: to, got: got.slice() } : null; };
    /* ---- drawing it: the start screen and the last screen */
    const el = (cls, text) => { const e = document.createElement('div'); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, n = (v) => v.toLocaleString(document.documentElement.lang || 'en');
    function bar(p) { const i = rank(p), a = RANKS[i][0], z = RANKS[i + 1], b = el('rc-bar'), f = el(); f.style.width = (z ? Math.round((p - a) / (z[0] - a) * 100) : 100) + '%'; b.appendChild(f); return b; }
    const next = (p) => { const z = RANKS[rank(p) + 1]; return z ? T('{n} points to {r}', { n: n(z[0] - p), r: T(z[1]) }) : T(O.top); };
    function head(p, text) { const h = el('rc-h'), r = el('rc-r', T(RANKS[rank(p)][1])); if (O.badges) r.insertBefore(REC.badge(rank(p)), r.firstChild); h.appendChild(r); h.appendChild(el('rc-n', text)); return h; }
    function today(o) { const l = el('rc-l'); tasks(o.day).forEach((t, i) => { const c = Math.min(o.c[i], t[1]), d = c >= t[1], r = el('rc-t' + (d ? ' on' : '')); r.appendChild(el('', T(t[0]))); r.appendChild(el('rc-c', d ? T('Completed') : c + ' / ' + t[1])); l.appendChild(r); }); return l; }
    REC.draw = (box) => { const o = read(); box.textContent = ''; box.appendChild(head(o.p, O.badges ? '' : next(o.p))); box.appendChild(bar(o.p));
      if (O.badges) box.appendChild(gives(o.p)); box.appendChild(el('rc-s', O.line(o, n)));
      box.appendChild(el('rc-k', T("Today's challenges"))); box.appendChild(today(o)); };
    /* what the next rank gives: its badge, as it will stand beside your name */
    const gives = (p) => { const i = rank(p); if (!O.badges || i + 1 >= RANKS.length) return el('rc-s', next(p)); const r = el('rc-s rc-g', next(p)); r.appendChild(REC.badge(i + 1)); r.appendChild(document.createTextNode(T('the badge you get beside your name'))); return r; };
    REC.results = (box, why) => { box.textContent = ''; box.hidden = !last && !why; if (!last && why) { box.appendChild(el('rc-s', T(why))); return; } if (!last) return; const up = rank(last.to) > rank(last.from); box.appendChild(head(last.to, T('+{n} points', { n: n(last.to - last.from) }))); box.appendChild(bar(last.to));
      if (up) box.appendChild(el('rc-s up', T(O.up, { r: T(RANKS[rank(last.to)][1]) }))); box.appendChild(gives(last.to)); last.got.forEach((c) => box.appendChild(el('rc-s up', T('Challenge done: {c}', { c: T(c) })))); };
    return REC;
  };

  const MP = MO.mp; if (!MP) return;      // (the campaign loads this for what is above, with a record of its own)
  const PTS = { match: 100, win: 100, down: 10, most: 30, task: 150, take: 25, held: 10, places: 200 };      // points: a finished match, a win, each man down (30 a match at most), a challenge; in Strongpoints a place you took part in taking, one you stood in while it was attacked and kept (200 a match at most for both)
  const RANKS = [[0, 'Recruit'], [300, 'Private'], [900, 'Private First Class'], [1800, 'Corporal'], [3000, 'Sergeant'], [4800, 'Staff Sergeant'], [7200, 'Master Sergeant'], [10500, 'Second Lieutenant'],
    [15000, 'First Lieutenant'], [21000, 'Captain'], [29000, 'Major'], [40000, 'Colonel']];
  /* one from each row a day, by the date, so everyone has the same three. [words, how many, does this count?] e: what happened: {t: 'down', head, gun, run} or {t: 'match', won, map} */
  const down = (f) => (e) => e.t === 'down' && f(e), POOL = [
    [['Finish 2 matches', 2, (e) => e.t === 'match'], ['Finish a match at the crossroads', 1, (e) => e.t === 'match' && e.map === 'crossroads'], ['Finish a match in the hamlet', 1, (e) => e.t === 'match' && e.map === 'hamlet'], ['Win a match', 1, (e) => e.t === 'match' && e.won]],
    [['Bring down 15 soldiers', 15, down(() => true)], ['Bring down 8 with the rifle', 8, down((e) => e.gun === 'rifle')], ['Bring down 8 with the submachine gun', 8, down((e) => e.gun === 'smg')]],
    [['Bring down 3 in one life', 1, down((e) => e.run === 3)], ['Bring down 3 with a shot to the head', 3, down((e) => e.head)], ['Bring one down with a grenade', 1, down((e) => e.gun === 'grenade')]]];
  const REC = MP.record = MO.record({ key: 'ironveil:mprecord', ranks: RANKS, pool: POOL, task: PTS.task, fields: ['m', 'w', 'k', 'd', 'r', 'p', 'h'], top: 'The highest rank', up: 'Promoted to {r}.', badges: true,
    line: (o, n) => (o.m ? T('Matches: {m}. Won: {w}. Most brought down in one life: {r}.', { m: n(o.m), w: n(o.w), r: o.r }) : T('Finish a match to start your record.')) });
  REC.PTS = PTS;
  let run = 0, was = null;
  REC.start = () => { run = 0; REC.clear(); was = REC.read().p; };
  REC.fell = () => { run = 0; };
  REC.down = (how) => { run++; const o = REC.read(); o.k++; o.r = Math.max(o.r, run); REC.mark(o, { t: 'down', head: how === 'head', gun: how === 'grenade' || how === 'melee' ? how : MO.weapon.name.indexOf('THOMPSON') >= 0 ? 'smg' : 'rifle', run: run }); REC.write(o); };
  /* the match is over (mp.js over()): q = {k, d, won, map, real: it was a match and not practice} */
  REC.finish = (q) => { REC.done(0, 0); if (was === null) return; const from = was; was = null; const o = REC.read(); if (q.real && q.k + q.d > 0) { o.m++; o.d += q.d; if (q.won) o.w++; o.p += PTS.match + (q.won ? PTS.win : 0) + Math.min(PTS.most, q.k) * PTS.down + Math.min(PTS.places, (q.took || 0) * PTS.take + (q.held || 0) * PTS.held); o.h += q.took || 0; REC.mark(o, { t: 'match', won: q.won, map: q.map }); REC.write(o); }
    REC.done(from, o.p); };
})();
