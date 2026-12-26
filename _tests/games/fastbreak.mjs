// Fastbreak: five-on-five basketball
const start = async t => { await t.press('#tPlay'); await t.press('#sGo'); await t.needs(() => __fb.G.mode === 'live' && !__fb.G.title, 6000, 'nobody won the tip-off'); };
// our ball in open play, our guard here with it and everybody else at the other end
const ball = (t, x, z = 0, more = {}) => t.eval(([x, z, more]) => { const { G } = __fb, u = __fb.mate(0, 0); Object.assign(G, { mode: 'live', inb: null, next: null, ft: null, fouls: false, deadT: 0 }); __fb.newPoss(0); G.pl.forEach(p => { p.shoot = p.dunk = p.mv = null; p.stun = p.y = p.vy = p.vx = p.vz = 0; p.x = -4 - (p.i % 5); p.z = p.team ? 4 : -4; }); u.x = x; u.z = z; u.face = Math.PI / 2; G.user = u.i; G.front = x > 0; Object.assign(G.ball, { st: 'held', h: u.i, pass: null, fl: null, miss: false, rattle: false }); Object.assign(G, more); }, [x, z, more]);
// hold the button to the top of the jump. Luck is ours to give: 0 and every chance comes off, 1 and none does
const shoot = async (t, luck) => { await t.eval(l => { window.dice = window.dice || Math.random; Math.random = () => l ? 0.97 : 0.02; }, luck); await t.page.keyboard.down(' '); await t.needs(() => { const h = __fb.holder(); return h && h.shoot && h.shoot.t >= h.shoot.peak - 0.02; }, 2500, 'nobody went up for the shot'); await t.page.keyboard.up(' '); await t.needs(() => __fb.G.ball.st === 'shot', 1000, 'the ball never left the hands'); };
// one of theirs right in front of our guard, on his feet: with this luck a shot is always fouled and never blocked, and goes in
const guarded = async t => { await t.eval(() => { __fb.G.fouls = true; const { G } = __fb, u = G.pl[G.user], q = __fb.mate(1, 0); clearInterval(window.__pin); window.__pin = setInterval(() => { if (G.mode !== 'live') return clearInterval(__pin); Object.assign(q, { x: u.x + 0.55, z: u.z, y: 0, vy: 0, jump: 0, vx: 0, vz: 0, lock: false, setT: 0 }); }, 8); }); };
const luck = t => t.eval(() => { Math.random = window.dice; });
const score = t => t.eval(() => [+document.querySelector('#ptA').textContent, +document.querySelector('#ptB').textContent]);
const time = async (t, a, b) => ball(t, 2, 0, { q: 4, clock: 0.3, score: [a, b] });
const over = t => t.needs(() => !document.querySelector('#over').hidden, 5000, 'no results after the last buzzer');

export default {
  ready: () => window.__fb && !document.querySelector('#title').hidden,
  start,
  playing: () => !__fb.G.title && ['live', 'dead', 'ft', 'tip'].includes(__fb.G.mode) && !document.querySelector('#hud').hidden,
  now: () => { const G = __fb.G; return [G.mode, G.clock.toFixed(2), G.pl.reduce((s, p) => s + p.x + p.z, 0).toFixed(1), G.ball.x.toFixed(1)]; },
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 45, y - 10, 900); await t.press('#tb button:last-child'); await t.drag(x, y, x - 30, y + 30, 500); } else { await t.key('d', 700); await t.key('w', 300); await t.key('k'); await t.run(300); await t.key(' ', 400); } await t.run(400); },
  pause: t => t.press('#pauseB'), paused: () => __fb.G.paused, resume: t => t.press('#pResume'),
  more: t => t.run(800),
  restart: async t => { await time(t, 21, 18); await over(t); await t.fits('the results'); await t.press('#oAgain'); await t.run(300); },
  fresh: () => { const G = __fb.G; return G.q === 1 && G.clock > G.len - 5 && G.score.join() === '0,0'; },
  saves: ['fastbreak:save'], saved: () => __fb.SAVE.rec,

  rules: {
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      const set = v => t.eval(v => localStorage.setItem('fastbreak:save', JSON.stringify(v)), v), is = () => t.eval(() => { const S = __fb.SAVE; return [S.mine, S.opp, S.diff, S.rec.rookie, S.rec.pro, S.rec.allstar]; });
      await set({ v: 1, mine: 'x', opp: 99, diff: 7, len: 'x', rec: { rookie: [4, 1], pro: null, allstar: 'x' } }); await t.load(true); t.same(await is(), [0, 1, 'pro', [4, 1], [0, 0], [0, 0]], 'the bad parts'); await start(t);
      await set({ v: 1, mine: 3, opp: 2, diff: 'rookie', len: 60, rec: { rookie: [12, 1], pro: [30, 14], allstar: [5, 9] } }); await t.load(true); t.same(await is(), [3, 2, 'rookie', [12, 1], [30, 14], [5, 9]], 'a good save'); await start(t);
      await set({ v: 1, rec: [] }); await t.load(true); t.same(await t.eval(() => JSON.parse(JSON.stringify(__fb.SAVE.rec)).rookie), [0, 0], 'a record that would be lost when it is saved');
    },
    'inside the arc is 2, behind it 3, and they get the ball': async t => {
      await start(t); await ball(t, 8, 0, { score: [0, 0] }); await shoot(t, 0); await t.needs(() => __fb.G.score[0], 3000, 'the shot went up and never in'); await t.run(50); t.same(await score(t), [2, 0], 'the score after a shot from 4.7 m'); t.same(await t.eval(() => [__fb.G.poss, __fb.G.inb && __fb.G.inb.team]), [1, 1], 'whose ball it is after that');
      await ball(t, 5, 0, { score: [0, 0] }); await shoot(t, 0); await t.needs(() => __fb.G.score[0], 3000, 'the shot from behind the arc never went in'); await t.run(50); t.same(await score(t), [3, 0], 'the score after a shot from 7.7 m');
    },
    'a free throw is one, if it goes in': async t => {
      const aim = () => t.needs(() => __fb.G.ft && __fb.G.ft.ph === 'aim', 6000, 'he never got to the line'); await start(t); await ball(t, 8); await t.eval(() => { __fb.G.score = [0, 0]; __fb.startFT({ by: __fb.G.user, n: 2 }); }); await aim(); await shoot(t, 0); await t.run(1500); t.same(await score(t), [1, 0], 'the score after one that went in'); await luck(t); await aim();
      await t.eval(() => { Math.random = () => 0.97; }); await t.key(' ', 50); await t.run(2000); t.same(await score(t), [1, 0], 'the score after one let go far too early');
    },
    'when the shot clock runs out it is their ball': async t => { await start(t); await ball(t, 4, 0, { shot: 1 }); await t.run(800); t.same(await t.eval(() => [__fb.G.mode, __fb.G.poss]), ['live', 0], 'with a fifth of a second left'); await t.run(400); t.same(await t.eval(() => [__fb.G.mode, __fb.G.next && __fb.G.next.team]), ['dead', 1], 'after it ran out'); t.same(await t.text('#bnT'), 'SHOT CLOCK', 'the banner'); },
    'a shot in the air at the buzzer counts, and the record is kept': async t => {
      await start(t); await ball(t, 8, 0, { q: 4, clock: 9, score: [20, 20] }); await shoot(t, 0); await t.eval(() => { __fb.G.clock = 0.05; }); await over(t); await luck(t); t.same([await t.text('#oT'), await t.eval(() => __fb.G.score)], ['YOU WIN', [22, 20]], 'the results'); await t.press('#oAgain'); await t.run(200); await time(t, 18, 21); await over(t); t.same(await t.text('#oT'), 'FINAL', 'the results after a loss');
      await t.load(true); t.same(await t.eval(() => __fb.SAVE.rec.pro), [1, 1], 'the record once the game is opened again'); t.check((await t.text('#tRec')).includes('1–1'), 'the title shows the record as “' + await t.text('#tRec') + '”');
    },
    'with the clock running out the computer lets it go from anywhere, unless it is ahead in the last quarter': async t => {
      await start(t); const last = async (q, score) => { await ball(t, -6, 0, { q, clock: 100, score }); await t.eval(() => { const { G } = __fb, h = __fb.mate(1, 0); __fb.newPoss(1); Object.assign(h, { x: 6, z: 0, face: -Math.PI / 2, dr: null, post: false, fake: 0, th: 9, held: 1 }); Object.assign(G, { clock: 0.6, shot: 24, front: false }); Object.assign(G.ball, { st: 'held', h: h.i }); window.__let = false; clearInterval(window.__w); window.__w = setInterval(() => { if (G.ball.st === 'shot' && G.pl[G.ball.shooter].team === 1) window.__let = true; }, 4); }); await t.needs(() => __fb.G.mode === 'break' || __fb.G.mode === 'over', 6000, 'the quarter never ended'); return t.eval(() => window.__let); };
      t.check(await last(2, [10, 10]), 'level in the second quarter, and the computer never let it go'); await t.press('#bGo'); await t.run(300); t.check(!await last(4, [10, 12]), 'ahead in the last quarter, and the computer threw it away');
    },
    'level after four quarters goes to overtime': async t => { await start(t); await time(t, 20, 20); await t.needs(() => !document.querySelector('#brk').hidden, 4000, 'level at the buzzer, and no break'); t.same(await t.text('#bT'), 'Tied: overtime', 'the break'); await t.press('#bGo'); await t.run(300); t.same(await t.eval(() => [__fb.G.q, __fb.G.mode, __fb.G.score]), [5, 'tip', [20, 20]], 'the period, what is on and the score'); },
    'fouls add up: past the team’s limit it is two free throws, and a man at his own limit is out for good': async t => {
      await start(t); await ball(t, -6, 0, { q: 4, clock: 100 }); const who = await t.eval(() => { window.__m = __fb.mate(0, 0).mem; window.__on = () => __fb.G.pl.some(p => p.mem === __m); return __m.name; }); let line = 0, out = 0, n = 0;
      for (let i = 1; i <= 12 && !(line && out); i++) {   // our man reaches for a ball he can't get: a foul every time
        await ball(t, -6, 0, { q: 4, clock: 100, fouls: true }); await t.eval(() => { const { G } = __fb, h = __fb.mate(1, 0), u = G.pl.find(p => p.mem === __m) || __fb.mate(0, 0); __fb.newPoss(1); Object.assign(h, { x: -6, z: 0, face: -Math.PI / 2 }); Object.assign(u, { x: -6.8, z: 0, stealCd: 0 }); G.user = u.i; G.ball.h = h.i; window.dice = window.dice || Math.random; Math.random = () => 0.1; });
        await t.key('k', 17); await luck(t); const [mode, kind, shots, on] = await t.eval(() => [__fb.G.mode, __fb.G.next && __fb.G.next.kind, __fb.G.next && __fb.G.next.n, __on()]); t.need(mode === 'dead', `reach ${i} was no foul (${mode})`); if (kind === 'ft' && !line) { line = i; n = shots; } if (!on && !out) out = i;
      }
      t.check(line > 1 && n === 2, line ? `foul ${line} was the first to give free throws: ${n}` : 'no foul ever gave free throws'); t.check(out > 1, out ? `${who} left after foul ${out}` : `${who} never had to leave`); t.same(await t.eval(() => [__m.pf, __fb.G.pl.filter(p => !p.team).length]), [out, 5], 'his fouls, and how many of us are on the floor');
      await t.run(3000); for (let i = 0; i < 2; i++) { await ball(t, 2, 0, { q: 4, clock: 100, to: [2, 2], fouls: true }); await t.eval(() => { for (const m of __fb.G.sq[0]) m.en = m === __m ? 1 : 0.1; }); await t.key('t'); t.same(await t.eval(() => __fb.G.to[0]), 1, 'the timeouts left after calling one'); await t.run(1800); } t.check(!await t.eval(() => __on()), who + ' came back in after fouling out');
    },
    'fouled on a shot: one free throw on top when it goes in, three when a three misses': async t => {
      await start(t); await ball(t, 8, 0, { score: [0, 0] }); await guarded(t); await shoot(t, 0); await t.needs(() => __fb.G.mode === 'dead', 3000, 'no whistle for a shot with a hand in the face'); t.same([await score(t), await t.eval(() => [__fb.G.next.kind, __fb.G.next.n])], [[2, 0], ['ft', 1]], 'the score and what comes next after a basket and the foul');
      await luck(t); await t.needs(() => __fb.G.ft && __fb.G.ft.ph === 'aim', 6000, 'he never got to the line'); await shoot(t, 0); await t.run(1500); await luck(t); t.same([await score(t), await t.eval(() => [__fb.G.mode, __fb.G.poss])], [[3, 0], ['live', 1]], 'the score after the free throw, and whose ball it is');
      await ball(t, 5, 0, { score: [0, 0] }); await guarded(t); await shoot(t, 0); await t.eval(() => { __fb.G.ball.vx *= 0.6; }); await t.needs(() => __fb.G.mode === 'dead', 3000, 'no whistle for the three that fell short'); await luck(t); t.same([await score(t), await t.eval(() => [__fb.G.next.kind, __fb.G.next.n, __fb.G.next.team === 1])], [[0, 0], ['ft', 3, false]], 'the score and what comes next after a fouled three that missed');
    },
    'the results say who scored what, and in which quarter': async t => {
      await start(t); await ball(t, 8, 0, { score: [0, 0], q: 1 }); await shoot(t, 0); await t.needs(() => __fb.G.score[0] === 2, 3000, 'the shot from inside the arc never went in'); await ball(t, 5, 0, { q: 4, clock: 60 }); await t.eval(() => { const { G } = __fb, a = __fb.mate(0, 1); a.x = 2; a.z = -1; G.ball.h = G.user = a.i; }); const [me, him] = await t.eval(() => [0, 1].map(k => __fb.mate(0, k).mem.name));
      await t.key('1'); await t.needs(() => __fb.holder() === __fb.mate(0, 0), 2000, 'the pass never got there'); await t.eval(() => { Object.assign(__fb.mate(0, 0), { x: 5, z: 0, vx: 0, vz: 0 }); }); await shoot(t, 0); await t.needs(() => __fb.G.score[0] === 5, 3000, 'the shot from behind the arc never went in'); await luck(t); await t.eval(() => { __fb.G.clock = 0.1; }); await over(t);
      const rows = await t.eval(() => [...document.querySelectorAll('#over table')].map(b => { const [head, ...l] = [...b.rows].map(r => [...r.cells].map(c => c.textContent.trim())); return l.map(r => Object.fromEntries(head.map((h, i) => [h || 'Player', r[i]]))); })), of = n => rows.flat().find(r => r.Player.startsWith(n + ' ') && r.Pts) || {}, line = rows[0][0];
      t.same(Object.values(line).slice(1), ['2', '0', '0', '3', '5'], 'our quarters and total'); t.same(['Pts', 'FG', '3P'].map(k => of(me)[k]), ['5', '2-2', '1-1'], `${me}’s points, shots and threes`); t.same(['Pts', 'Ast'].map(k => of(him)[k]), ['0', '1'], `the points and assists of ${him}, who passed him the ball`);
    },
    'three on three has three a side, and the setup you chose is there next time': async t => {
      const chosen = () => t.eval(() => ['sSize', 'sDiff', 'sLen'].map(i => [...document.querySelectorAll(`#${i} button`)].findIndex(b => b.getAttribute('aria-pressed') === 'true'))), game = () => t.eval(() => [__fb.G.pl.filter(p => !p.team).length, __fb.G.pl.filter(p => p.team).length, __fb.G.diff, Math.round(__fb.G.clock / 60)]), want = [3, 3, 'allstar', 3];
      await t.press('#tPlay'); await t.press('#sSize button:nth-child(2)'); await t.press('#sDiff button:nth-child(3)'); await t.press('#sLen button:nth-child(3)'); await t.press('#sGo'); await t.needs(() => __fb.G.mode === 'live' && !__fb.G.title, 6000, 'nobody won the tip-off'); t.same(await game(), want, 'us, them, the level and the minutes');
      await ball(t, 8, 0, { score: [0, 0] }); await shoot(t, 0); await t.needs(() => __fb.G.score[0] === 2, 3000, 'the shot never went in'); await luck(t); await t.load(true); await t.press('#tPlay'); t.same(await chosen(), [1, 2, 2], 'what the setup shows once the game is opened again'); await t.press('#sGo'); await t.run(300); t.same(await game(), want, 'us, them, the level and the minutes in the next game');
    },
    'in Spanish every word you meet in a game is Spanish, and EN brings the English back': async t => {
      const words = (...q) => t.eval(q => q.map(s => document.querySelector(s).textContent.trim()), q);
      await t.eval(() => localStorage.setItem('lang:v1', 'es')); await t.load(true); t.same(await words('#tPlay', '#tHelp'), ['Jugar', 'Cómo jugar'], 'the title');
      await start(t); t.same(await t.eval(() => document.querySelector('#pauseB').getAttribute('aria-label')), 'Pausa (Esc)', 'the pause button'); await time(t, 29, 21); await over(t); await t.run(50); t.same(await words('#oT', '#oAgain', '#oMenu'), ['GANASTE', 'Jugar otra vez', 'Menú'], 'the results');
      await t.eval(() => BackRoomLang.set('en')); await t.run(50); t.same(await words('#oT', '#oAgain', '#oMenu'), ['YOU WIN', 'Play again', 'Menu'], 'the results after choosing EN');
    },
  },
  breaks: [
    { name: 'a bad team in the save is kept', find: 'if (!team(SAVE.mine)) SAVE.mine = 0;', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a bad record in the save is kept', find: 'if (!won(SAVE.rec[d]))', put: 'if (false)', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a list for a record in the save is kept', find: ' || Array.isArray(SAVE.rec)', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a good record is wiped with the bad', find: 'if (!won(SAVE.rec[d]))', put: 'if (true)', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'every basket is two', find: "launchShot(p, make, three ? 3 : 2, kind);", put: 'launchShot(p, make, 2, kind);', test: 'inside the arc is 2, behind it 3, and they get the ball' },
    { name: 'a free throw is worth two', find: "launchShot(p, good, 1, 'ft');", put: "launchShot(p, good, 2, 'ft');", test: 'a free throw is one, if it goes in' },
    { name: 'the shot clock never ends', find: "if (G.shot <= 0 && b.st !== 'shot'", put: "if (false && b.st !== 'shot'", test: 'when the shot clock runs out it is their ball' },
    { name: 'the buzzer stops a ball in the air', find: "if (G.clock <= 0 && !(b.st === 'shot' ||", put: "if (G.clock <= 0 && !(", test: 'a shot in the air at the buzzer counts, and the record is kept' },
    { name: 'the computer holds the ball at the buzzer', find: 'if (G.clock < 0.65 && G.clock < G.shot', put: 'if (false', test: 'with the clock running out the computer lets it go from anywhere, unless it is ahead in the last quarter' },
    { name: 'the computer throws it up when it is ahead', find: '(G.q < 4 || G.score[team] <= G.score[1 - team])', put: 'true', test: 'with the clock running out the computer lets it go from anywhere, unless it is ahead in the last quarter' },
    { name: 'a level game just ends', find: 'if (G.q >= 4 && G.score[0] !== G.score[1]) return endGame();', put: 'if (G.q >= 4) return endGame();', test: 'level after four quarters goes to overtime' },
    { name: 'no foul is ever one too many for the team', find: 'const pen = G.tf[d.team] + 1 >= LEN().bonus;', put: 'const pen = false;', test: 'fouls add up: past the team’s limit it is two free throws, and a man at his own limit is out for good' },
    { name: 'a man who fouled out comes back in', find: 'if (onCourt(c) || c.pf >= lim && G.fouls) continue;', put: 'if (onCourt(c)) continue;', test: 'fouls add up: past the team’s limit it is two free throws, and a man at his own limit is out for good' },
    { name: 'a basket and the foul gives two', find: 'n: good ? 1 : fl.n, and1', put: 'n: fl.n, and1', test: 'fouled on a shot: one free throw on top when it goes in, three when a three misses' },
    { name: 'a fouled three gives two', find: 'n: three ? 3 : 2 } : null;', put: 'n: 2 } : null;', test: 'fouled on a shot: one free throw on top when it goes in, three when a three misses' },
    { name: 'passes are not in the results', find: 'G.pl[A.from].mem.st.ast++;', put: '', test: 'the results say who scored what, and in which quarter' },
    { name: 'the points of a quarter go to the first', find: 'G.byQ[team][G.q - 1] = (G.byQ[team][G.q - 1] || 0) + pts;', put: 'G.byQ[team][0] = (G.byQ[team][0] || 0) + pts;', test: 'the results say who scored what, and in which quarter' },
    { name: 'three on three has five', find: 'G.n = SAVE.size === 3 ? 3 : 5;', put: 'G.n = 5;', test: 'three on three has three a side, and the setup you chose is there next time' },
    { name: 'the setup is not kept', find: "store.set('save', SAVE);", put: '', test: 'three on three has three a side, and the setup you chose is there next time' },
    { name: 'the pause does not stop the game', find: 'if (!G.paused && !G.freeze) { holdKey(now);', put: 'if (!G.freeze) { holdKey(now);' },
    { name: 'the Spanish is not loaded', find: '<script src="es.js"></script>', put: '', test: 'in Spanish every word you meet in a game is Spanish, and EN brings the English back' },
  ],
};
