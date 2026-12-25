// Boostball. You are blue (team 0) and score at the +z end; the pitch is 2 × AL long
const phase = () => __bb.R && __bb.phaseOf(__bb.nowMs());
const kickedOff = t => t.needs(() => __bb.R && __bb.phaseOf(__bb.nowMs()) === 'play', 9000, 'no kickoff');
// the ball right in front of the goal at that end with your car behind it, everybody else far away: then drive
const chance = (t, end) => t.eval(end => { const b = __bb; for (const c of b.cars) if (c !== b.me) { b.placeCar(c, 40, -end * 60, 0); c.boost = 0; } b.placeCar(b.me, 0, end * 72, end > 0 ? 0 : Math.PI); b.me.boost = 100; b.ball.pos.set(0, 1.8, end * 84); b.ball.vel.set(0, 0, 0); b.ball.ang.set(0, 0, 0); }, end);
const shoot = async (t, end) => { await chance(t, end); const g = await t.eval(() => __bb.R.g | 0); await t.page.keyboard.down('w'); const ok = await t.until(g => (__bb.R.g | 0) > g, 4000, g); await t.page.keyboard.up('w'); t.need(ok, 'the ball was driven into the goal and nothing happened'); await kickedOff(t); };
const timeUp = async t => { await t.eval(() => { const b = __bb; b.ball.pos.set(0, 1.8, 0); b.ball.vel.set(0, 0, 0); for (const c of b.cars) b.placeCar(c, 40, c.team ? 60 : -60, 0); b.R.rem = b.nowMs() - b.R.ko + 200; }); };
const ended = t => t.needs(() => !document.querySelector('#end').hidden, 6000, 'time is up and the match goes on');
const one = async t => { await t.press('#sizeSeg [data-s="1"]'); await t.press('#practice'); await kickedOff(t); };

export default {
  flags: { 'boostball-tour': 'no' },
  ready: () => window.__bb && __bb.SOLO,
  start: async t => { await t.press('#lenSeg [data-n="3"]'); await t.press('#practice'); await kickedOff(t); },
  playing: () => __bb.state === 'playing' && document.querySelector('#pause').hidden && __bb.phaseOf(__bb.nowMs()) !== 'over',
  now: () => [__bb.me.pos.x, __bb.me.pos.z, __bb.ball.pos.x, __bb.ball.pos.z].map(v => v.toFixed(2)).concat(document.querySelector('#clock').textContent),
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 12, y - 45, 1500); await t.press('#tJump'); await t.run(800); } else { await t.page.keyboard.down('w'); await t.key('d', 500); await t.run(1000); await t.key(' ', 200); await t.page.keyboard.up('w'); await t.run(600); } },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(700),
  restart: async t => { await t.eval(() => { __bb.scoreGoal(0); }); await kickedOff(t); await timeUp(t); await ended(t); await t.fits('the end'); await t.press('#again'); await kickedOff(t); },
  fresh: () => __bb.R.sb + __bb.R.so === 0 && __bb.remainingAt(__bb.nowMs()) > 178000,
  saves: ['boostball-len', 'boostball-name'], saved: () => [__bb.matchMin, document.querySelector('#lenSeg [aria-pressed=true]').textContent],

  rules: {
    'the menu buttons hold their words, in English and Spanish': async t => {
      for (const lang of ['en', 'es']) {
        await t.eval(l => localStorage.setItem('lang:v1', l), lang); await t.load(true);
        const words = await t.eval(() => ['practice', 'season', 'training', 'freeplay', 'learn'].map(i => document.getElementById(i)).map(e => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), b = e.getBoundingClientRect(); return [e.innerText, Math.round(Math.min(a.left - b.left, b.right - a.right))]; }));
        t.check(words.length === 5 && (words[2][0].toUpperCase() === 'ENTRENAMIENTO') === (lang === 'es'), `the menu is not in “${lang}”: ${words[2][0]}`); t.same(words.filter(w => w[1] < 3), [], 'buttons whose words run past their edge, and by how much');
      }
    },
    'the free play hint for touch is all in Spanish': async t => {
      await t.eval(() => localStorage.setItem('lang:v1', 'es')); await t.load(true);
      await t.eval(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })));
      await t.press('#freeplay'); await t.needs(() => /CÁM/.test(document.querySelector('#hint').textContent), 9000, 'no free play hint');
      t.same(await t.text('#hint'), 'En juego libre el turbo es ilimitado · CÁM cambia la cámara de pelota', 'the hint');
    },
    'a goal is yours, and a lead when time is up wins': async t => {
      await one(t); await shoot(t, 1); t.same(await t.eval(() => [__bb.R.sb, __bb.R.so, __bb.me.stats.g, document.querySelector('#sBlue').textContent, document.querySelector('#sOrange').textContent]), [1, 0, 1, '1', '0'], 'the score, your goals and the scoreboard after your goal');
      await timeUp(t); await ended(t); t.same(await t.text('#endTitle'), 'Victory!', 'the end'); t.check(/ 1 – 0 /.test(await t.text('#endSub')), 'the score at the end: ' + await t.text('#endSub'));
      const [pts, s] = await t.eval(() => [[...document.querySelectorAll('#endTeams .me td, #endTeams .me b, #endTeams .me span')].map(x => x.textContent), __bb.me.stats]); t.same([s.g, s.t > 0], [1, true], 'goals and touches counted'); t.log.push(pts.join('|'));
    },
    'a pause costs no time': async t => {
      await one(t); await t.run(600); const left = () => t.eval(() => [document.querySelector('#clock').textContent, __bb.remainingAt(__bb.nowMs())]), a = await left(), sec = x => x.split(':').reduce((m, v) => m * 60 + +v, 0); await t.key('Escape'); await t.run(3100); const p = await t.text('#clock');
      t.check(sec(a[0]) - sec(p) <= 1, `the clock on screen runs on behind the pause: from ${a[0]} to ${p}`); await t.press('#resume'); await t.run(300); const z = await left(); t.check(a[1] - z[1] < 1500, `three seconds of pause cost ${Math.round(a[1] - z[1])} ms of the match`);
    },
    'the ball in your own net loses': async t => { await one(t); await shoot(t, -1); t.same(await t.eval(() => [__bb.R.sb, __bb.R.so, __bb.me.stats.g]), [0, 1, 0], 'the score and your goals after an own goal'); await timeUp(t); await ended(t); t.same(await t.text('#endTitle'), 'Defeat', 'the end'); },
    'a draw goes to overtime, and the next goal wins': async t => {
      await one(t); await timeUp(t); await t.run(1200); t.same(await t.text('#banner b') || await t.text('#banner'), 'OVERTIME', 'the call when time is up at 0–0'); t.same(await t.eval(() => [__bb.state, __bb.phaseOf(__bb.nowMs())]), ['playing', 'countdown'], 'the match at 0–0 (a new kickoff)'); await t.run(300); await kickedOff(t);
      await chance(t, 1); await t.page.keyboard.down('w'); await t.until(() => !document.querySelector('#end').hidden, 12000); await t.page.keyboard.up('w'); t.same(await t.text('#endTitle'), 'Victory!', 'after a goal in overtime'); t.check(/overtime/.test(await t.text('#endSub')), 'the end does not say it was won in overtime');
    },
    'training gives 100 a shot, less for a second try, and keeps the best': async t => {
      const go = '[data-a=drill][data-id=striker][data-l="1"]', shot = async good => { await t.run(600); await t.key('w', 100); await t.eval(g => { __bb.ball.pos.set(0, 3, g ? 95 : 0); __bb.ball.vel.set(0, 0, g ? 30 : 0); }, good); await t.run(good ? 2300 : 11500); };
      await t.press('#training'); await t.fits('training'); await t.press(go); await shot(false); for (let i = 0; i < 5; i++) await shot(true);
      await t.needs(() => __bb.SOLO.view === 'result', 3000, 'five shots made and no result'); t.check(/^460/.test(await t.text('.bigpts')), 'four shots at the first try and one at the second are 460 points, not ' + await t.text('.bigpts'));
      await t.load(true); await t.press('#training'); t.check(/460 \/ 500/.test(await t.text(go)), 'the best of the drill after opening the game again: ' + await t.text(go));
    },
    'a season match goes in the table and stays there': async t => {
      await t.press('#season'); await t.press('[data-seg=sz] [data-v="1"]'); await t.press('[data-a=begin]'); await t.press('[data-a=play]'); await kickedOff(t); await shoot(t, 1); await timeUp(t); await ended(t); await t.press('#again');
      const me = () => t.eval(() => [...document.querySelector('#soloCard tr.me').children].slice(1).map(x => x.textContent)), want = ['1', '1', '0', '1–0', '+1']; t.same(await me(), want, 'your line in the table: played, won, lost, goals, difference');
      await t.load(true); await t.press('#season'); t.same(await me(), want, 'your line after opening the game again'); t.same(await t.text('.next small'), 'Round 2 of 5', 'the next match');
    },
  },
  online: {
    join: async (t, room) => { await t.press('#sizeSeg [data-s="1"]'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __bb.mode === 'online' && __bb.state === 'playing' && __bb.me, 12000, 'could not get into the room'); },
    players: () => __bb.cars.filter(c => !c.isBot && c.active !== false).length,
    then: async (a, b, both) => {
      const other = () => { const c = __bb.cars.find(c => c.remote && !c.isBot); return [c.pos.x, c.pos.z, c.team, c.name]; }, me = () => [__bb.me.pos.x, __bb.me.pos.z, __bb.me.team];
      a.need(await both(12000, () => b.eval(phase).then(p => p === 'play')), 'no kickoff in the room'); await both(1500); const p = await a.eval(me), q = await b.eval(other); a.check(Math.hypot(p[0] - q[0], p[1] - q[1]) < 3, `the other window sees your car ${Math.hypot(p[0] - q[0], p[1] - q[1]).toFixed(1)} away from where it is`); a.same(q[3], 'tester01', 'the name the other window sees'); a.check(p[2] !== (await b.eval(me))[2], 'two players in a 1v1 are on the same team');
      const team = p[2], end = team ? -1 : 1; await a.eval(end => { const m = __bb; m.placeCar(m.me, 0, end * 72, end > 0 ? 0 : Math.PI); }, end); await b.eval(end => __bb.placeCar(__bb.me, 40, -end * 60, 0), end); await both(300);
      for (const t of [a, b]) await t.eval(end => { __bb.ball.pos.set(0, 1.8, end * 84); __bb.ball.vel.set(0, 0, 0); }, end); await a.page.keyboard.down('w'); const ok = await both(5000, () => b.eval(() => (__bb.R.g | 0) > 0)); await a.page.keyboard.up('w'); a.need(ok, 'a goal in one window never arrived in the other');
      a.same(await b.eval(() => [__bb.R.sb, __bb.R.so]), team ? [0, 1] : [1, 0], 'the score in the other window');
    },
  },
  breaks: [
    { name: 'three buttons squeezed into one row', find: '.solo2 .btn{flex:1 1 auto;min-width:max-content;', put: '.split.solo2{flex-wrap:nowrap}.solo2 .btn{flex:1 1 auto;min-width:0;', test: 'the menu buttons hold their words, in English and Spanish', size: 'phone' },
    { name: 'half the free play hint left in English', file: 'es.js', find: "'Boost is unlimited in free play ·': 'En juego libre el turbo es ilimitado ·',", put: '', test: 'the free play hint for touch is all in Spanish' },
    { name: 'the scorer gets nothing', find: 'sc.stats.g++;', put: '', test: 'a goal is yours, and a lead when time is up wins' },
    { name: 'blue and orange swapped at the end', find: 'const win=R.sb>R.so?0:1', put: 'const win=R.sb>R.so?1:0', test: 'the ball in your own net loses' },
    { name: 'no overtime', find: 'else if(R.sb===R.so)overtimeKick(now);', put: 'else if(false){}', test: 'a draw goes to overtime, and the next goal wins' },
    { name: 'every try is worth 100', file: 'solo.js', find: 'TRY_PTS[Math.min(l.tries,TRY_PTS.length-1)]', put: 'TRY_PTS[0]', test: 'training gives 100 a shot, less for a second try, and keeps the best' },
    { name: 'training is not saved', file: 'solo.js', find: "store.set('training',", put: "(()=>{})('training',", test: 'training gives 100 a shot, less for a second try, and keeps the best' },
    { name: 'the season is not saved after a match', file: 'solo.js', find: "S.won[S.league]++;\n  saveSeason();", put: 'S.won[S.league]++;', test: 'a season match goes in the table and stays there' },
    { name: 'goals are not sent', find: 'if(online)Net.goal(nr);else applyRound(nr);', put: 'applyRound(nr);', test: 'online' },
    { name: 'the clock runs on behind the pause', find: 'paused&&pauseAt?pauseAt:', put: '', test: 'a pause costs no time' },
    { name: 'the pause does not stop the match', find: "paused=true;$('pause').hidden=false;", put: "$('pause').hidden=false;" },
  ],
};
