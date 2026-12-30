// Boostball. You are blue (team 0) and score at the +z end; the pitch is 2 × AL long
const phase = () => __bb.R && __bb.phaseOf(__bb.nowMs());
const kickedOff = t => t.needs(() => __bb.R && __bb.phaseOf(__bb.nowMs()) === 'play', 14000, 'no kickoff');
// the ball right in front of the goal at that end with your car behind it, everybody else far away: then drive
const chance = (t, end) => t.eval(end => { const b = __bb; for (const c of b.cars) if (c !== b.me) { b.placeCar(c, 40, -end * 60, 0); c.boost = 0; } b.placeCar(b.me, 0, end * 72, end > 0 ? 0 : Math.PI); b.me.boost = 100; b.ball.pos.set(0, 1.8, end * 84); b.ball.vel.set(0, 0, 0); b.ball.ang.set(0, 0, 0); }, end);
const shoot = async (t, end) => { await chance(t, end); const g = await t.eval(() => __bb.R.g | 0); await t.page.keyboard.down('w'); const ok = await t.until(g => (__bb.R.g | 0) > g, 4000, g); await t.page.keyboard.up('w'); t.need(ok, 'the ball was driven into the goal and nothing happened'); await kickedOff(t); };
const timeUp = async t => { await t.eval(() => { const b = __bb; b.ball.pos.set(0, 1.8, 0); b.ball.vel.set(0, 0, 0); for (const c of b.cars) b.placeCar(c, 40, c.team ? 60 : -60, 0); b.R.rem = b.nowMs() - b.R.ko + 200; }); };
const ended = t => t.needs(() => !document.querySelector('#end').hidden, 11000, 'time is up and the match goes on');
// drive the ball in and stop as the replay starts
const replayed = async (t, end) => { await chance(t, end); await t.page.keyboard.down('w'); const ok = await t.until(() => __bb.RP.on, 9000); await t.page.keyboard.up('w'); t.need(ok, 'a goal against bots and no replay of it'); };
const tag = t => t.eval(() => document.querySelector('#rpTag').hidden ? '' : [...document.querySelector('#rpTag').children].map(e => e.textContent).join('|'));
const one = async t => { await t.press('#sizeSeg [data-s="1"]'); await t.press('#practice'); await kickedOff(t); };

// a Mac shortcut, such as Cmd and a letter: the letter's own keyup never comes
const cmd = (t, code, key) => t.eval(([code, key]) => { const say = (type, code, key, metaKey) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(type, { code, key, metaKey, bubbles: true, cancelable: true })); say('keydown', 'MetaLeft', 'Meta', true); say('keydown', code, key, true); say('keyup', 'MetaLeft', 'Meta', false); }, [code, key]);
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
    'a car hit at top speed is out for three seconds and worth 25 points, a slower one is only shoved': async t => {
      await one(t); await t.eval(() => { const b = __bb, foe = window.__foe = b.cars.find(c => c !== b.me); setInterval(() => { b.ball.pos.set(30, 1.8, 0); b.ball.vel.set(0, 0, 0); if (!(foe.demo > 0) && b.me.pos.z < 14) { b.placeCar(foe, 0, 20, 0); foe.boost = 0; } }, 16); });
      const drive = async (keys, until) => { await t.eval(() => { __bb.placeCar(__bb.me, 0, -70, 0); __bb.me.boost = 100; }); for (const k of keys) await t.page.keyboard.down(k); const ok = await t.until(until, 6000); for (const k of keys) await t.page.keyboard.up(k); return ok; }, score = async () => { await t.page.keyboard.down('Tab'); await t.run(300); const n = +await t.text('#board .me td:nth-child(2)'); await t.page.keyboard.up('Tab'); await t.run(50); return n; };
      t.check(await drive(['w'], () => __foe.vel.z > 8 || __foe.demo > 0), 'driving into the other car does not move it'); t.same([await t.eval(() => __foe.demo > 0), await score()], [false, 0], 'whether it is out, and your points, after a hit without boost'); t.check(await drive(['w', 'Shift'], () => __foe.demo > 0), 'a hit at full boost does not take it out'); t.same(await score(), 25, 'your points after it');
      await t.run(2300); t.check(await t.eval(() => __foe.demo > 0), 'it is back within three seconds'); await t.run(500); t.same(await t.eval(() => [__foe.demo > 0, __foe.pos.z > 40]), [false, true], 'whether it is still out, and whether it is at its own end, after three seconds');
    },
    'a rival at top speed takes you out just as well': async t => {
      await one(t); await t.eval(() => { const b = __bb, foe = b.cars.find(c => c !== b.me); b.ball.pos.set(30, 1.8, 0); b.placeCar(b.me, 0, 30, 0); b.placeCar(foe, 0, 25, 0); foe.vel.set(0, 0, 46); foe.boost = 100; }); await t.run(150); t.check(await t.eval(() => __bb.me.demo > 0), 'a car that rams you at top speed does not take you out');
    },
    'head-on at top speed both cars are out': async t => {
      await one(t); await t.eval(() => { const b = __bb, foe = b.cars.find(c => c !== b.me); b.ball.pos.set(30, 1.8, 0); b.placeCar(b.me, 0, 20, 0); b.placeCar(foe, 0, 28, Math.PI); b.me.vel.set(0, 0, 46); foe.vel.set(0, 0, -46); }); await t.run(150);
      t.same(await t.eval(() => [__bb.me.demo > 0, __bb.cars.find(c => c !== __bb.me).demo > 0]), [true, true], 'whether you and the rival are out');
    },
    'boost: the big pads fill you up, the small ones give a little, and each takes its time to come back': async t => {
      await one(t); t.check(await t.eval(() => Math.abs(__bb.me.boost - 100 / 3) < 1), 'you do not start with a third of a tank'); await t.eval(() => { const b = __bb, foe = b.cars.find(c => c !== b.me); window.__pin = setInterval(() => { b.placeCar(foe, 40, 60, 0); foe.boost = 100; b.ball.pos.set(30, 1.8, 0); b.ball.vel.set(0, 0, 0); }, 16); });
      const on = (big, boost) => t.eval(([big, boost]) => { const b = __bb, p = b.PADS.find(p => p.big === big && p.z < -30 && p.x < -5); b.placeCar(b.me, p.x, p.z, 0); b.me.boost = boost; }, [big, boost]), tank = () => t.eval(() => Math.round(__bb.me.boost)), empty = () => t.eval(() => { __bb.me.boost = 0; });
      for (const [big, gives, s] of [[true, 100, 10], [false, 12, 4]]) {
        const w = big ? 'big' : 'small'; await on(big, 0); await t.run(50); t.same(await tank(), gives, `the tank on a ${w} pad`); await empty(); await t.run(s * 1000 - 300); t.same(await tank(), 0, `the tank on a used ${w} pad, ${s} seconds less a little later`); await t.run(500); t.same(await tank(), gives, `the tank when the ${w} pad is back`);
      }
      await t.eval(() => { __bb.placeCar(__bb.me, 0, -90, 0); }); await t.run(4200); await on(false, 95); await t.run(50); t.same(await tank(), 100, 'the tank after a small pad with 95 in it');
    },
    'at 0:00 play goes on until the ball lands, and a goal before that counts': async t => {
      const up = (z, vy, vz) => t.eval(([z, vy, vz]) => { const b = __bb; b.ball.pos.set(0, 9, z); b.ball.vel.set(0, vy, vz); b.ball.ang.set(0, 0, 0); for (const c of b.cars) b.placeCar(c, 40, c.team ? 60 : -60, 0); b.R.rem = b.nowMs() - b.R.ko + 200; }, [z, vy, vz]), at = () => t.eval(() => [__bb.state, document.querySelector('#clock').textContent, __bb.ball.pos.y > 3]);
      await one(t); await up(40, 8, 38); await t.run(500); t.same((await at()).slice(0, 2), ['playing', '0:00'], 'the match and its clock at 0:00 with the ball on its way to the goal'); await ended(t); t.same(await t.eval(() => [__bb.R.sb, __bb.R.so]), [1, 0], 'the score after the ball went in with no time left'); t.same(await t.text('#endTitle'), 'Victory!', 'the end'); t.check(!/overtime/.test(await t.text('#endSub')), 'the end says it was won in overtime: ' + await t.text('#endSub'));
      await t.press('#again'); await kickedOff(t); await shoot(t, 1); await up(0, 18, 0); await t.run(1000); t.same(await at(), ['playing', '0:00', true], 'the match, its clock and whether the ball is in the air, a second later with a goal more than they have'); await ended(t); t.same(await t.eval(() => [__bb.R.sb, __bb.ball.pos.y < 3]), [1, true], 'your goals, and whether the ball has come down, at the end');
    },
    'a goal against bots is shown again, and the clock, the score, the cars and the kickoff wait for it': async t => {
      const still = () => t.eval(() => { const b = __bb; return [b.R.sb, b.R.so, b.R.rem, document.querySelector('#clock').textContent, ...b.cars.concat(b.ball).flatMap(o => [o.pos.x, o.pos.y, o.pos.z].map(v => v.toFixed(3)))]; });
      await one(t); await replayed(t, 1); const was = await still(), eye = [], seen = []; t.check(/^REPLAY\|.+ · \d+ km\/h\|.+ to skip$/.test(await tag(t)), 'the words under the replay: ' + await tag(t));
      for (let i = 0; i < 90 && await t.eval(() => __bb.RP.on); i++) { eye.push(await t.eval(() => __bb.camera.position.z)); seen.push(await t.eval(() => __bb.RP.rate)); if (i === 20) t.same(await still(), was, 'the score, the time left, the cars and the ball in the middle of the replay'); await t.run(100); }
      t.check(eye.length > 20 && eye.length < 70, `the replay took ${eye.length / 10} seconds`); t.check(eye.at(-1) > eye[3] + 5, `the camera did not follow the ball to the goal: from ${eye[3]} to ${eye.at(-1)}`); t.check(seen.includes(1) && seen.some(r => r < .6), 'no slow motion at the goal'); t.check(Math.max(...eye.map(Math.abs)) < 92, 'the camera went through the wall');
      const left = await t.eval(() => [__bb.phaseOf(__bb.nowMs()), Math.ceil((__bb.R.ko - __bb.nowMs()) / 1000), document.querySelector('#hud').classList.contains('rp')]); t.same(left, ['countdown', 3, false], 'the kickoff, the seconds to it and the hidden dials, right after the replay'); t.same(await tag(t), '', 'the words after the replay'); t.same((await still()).slice(0, 4), was.slice(0, 4), 'the score and the time left after the replay');
      await kickedOff(t); await t.run(1000); t.same(await t.eval(() => [__bb.R.sb, __bb.R.so]), [1, 0], 'the score in the next kickoff');
    },
    'jump skips the replay, but not a press from before it or the one that closes the pause menu': async t => {
      const on = () => t.eval(() => __bb.RP.on); await one(t); await chance(t, 1); await t.page.keyboard.down('w'); await t.until(() => __bb.RP.want, 9000); await t.page.keyboard.up('w'); await t.page.keyboard.down('Space'); await t.needs(() => __bb.RP.on, 4000, 'no replay with jump held'); await t.run(400); t.same(await on(), true, 'the replay with jump held since the goal'); await t.page.keyboard.up('Space'); await t.run(100);
      await t.key('Escape'); const at = () => t.eval(() => [__bb.RP.on, __bb.RP.t]), a = await at(); await t.run(1500); t.same(await at(), a, 'the replay a second and a half into a pause'); await t.press('#resume'); await t.run(300); t.check((await at())[0] && (await at())[1] > a[1], 'the replay did not go on after the pause: ' + await at());
      await t.key('Space', 60); t.same(await t.eval(() => [__bb.RP.on, __bb.phaseOf(__bb.nowMs())]), [false, 'countdown'], 'the replay and the match after a press of jump');
    },
    'a goal that wins the match is shown before the end, an own goal is called one, and free play has no replays': async t => {
      await one(t); await t.eval(() => { const b = __bb; b.R.rem = b.nowMs() - b.R.ko + 1500; }); await replayed(t, 1); t.same(await t.eval(() => [document.querySelector('#end').hidden, document.querySelector('#clock').textContent]), [true, '0:00'], 'the end and the clock while the goal that won it is shown'); await ended(t); t.same([await t.text('#endTitle'), await tag(t)], ['Victory!', ''], 'the end after it');
      await t.press('#again'); await kickedOff(t); await replayed(t, -1); t.check(/\|Own goal · /.test(await tag(t)), 'an own goal in the replay: ' + await tag(t));
      await t.eval(() => __bb.toMenu()); await t.run(300); t.same([await t.eval(() => __bb.RP.on), await tag(t)], [false, ''], 'the replay after leaving the match in it');
      await t.eval(() => __bb.startLocal('free')); await t.run(1500); const g = await t.eval(() => __bb.RP.n); await chance(t, 1); await t.page.keyboard.down('w'); t.same(await t.until(() => __bb.RP.on || __bb.RP.want, 6000), false, 'a replay in free play'); await t.page.keyboard.up('w'); t.same(g, 0, 'what is written down in free play');
    },
    'a ball you knock out of the way of your own goal is a save, worth 50, and one that was not going in is not': async t => {
      await one(t); const go = (x, v) => t.eval(([x, v]) => { const b = __bb; for (const c of b.cars) if (c !== b.me) b.placeCar(c, 40, 60, 0); b.placeCar(b.me, x, -88, 0); b.me.vel.set(0, 0, 20); b.me.boost = 0; b.ball.pos.set(x, 1.8, -70); b.ball.vel.set(0, 0, v); b.ball.ang.set(0, 0, 0); }, [x, v]), mine = async () => { await t.page.keyboard.down('Tab'); await t.run(300); const n = await t.eval(() => [...document.querySelectorAll('#board .me td')].slice(1).map(e => +e.textContent)); await t.page.keyboard.up('Tab'); await t.run(50); return n; };
      await go(30, -20); await t.run(900); const a = await mine(); t.same([a[1], a[3], a[5]], [0, 0, 1], 'goals, saves and touches after stopping a ball that was going wide'); await go(0, -30); await t.run(900); const b = await mine(); t.same([b[1], b[3], b[5]], [0, 1, 2], 'the same after stopping one that was going in'); t.same(b[0] - a[0] - 2 - 10 * (b[4] - a[4]), 50, 'the points for the save (without the touch and the shot)'); t.same(await t.eval(() => __bb.R.so), 0, 'their goals');
    },
    'the four best go on, and winning the final wins the cup, once': async t => {
      await t.press('#season'); await t.press('[data-seg=sz] [data-v="1"]'); await t.press('[data-seg=len] [data-v="2"]'); await t.press('[data-a=begin]'); // the first rounds are put in the save, won or lost, the rest is played
      const season = async (n, mine) => { await t.eval(([n, mine]) => { const S = JSON.parse(localStorage['boostball-season']), P = __bb.SOLO._.pairs; S.cup = []; S.rounds = [1, 2, 3, 4, 5].slice(0, n).map(k => P(k).map(p => (p[0] === 0 ? [0, k, ...mine, 0] : [p[0], p[1], ...(p[0] < p[1] ? [2, 1] : [1, 2]), 0]))); localStorage['boostball-season'] = JSON.stringify(S); }, [n, mine]); await t.load(true); await t.press('#season'); };
      const now = () => t.eval(() => [__bb.SOLO._.S.won[0], !!document.querySelector('#soloCard [data-a=play]'), !!document.querySelector('#soloCard .next.gold')]), match = async end => { await t.press('[data-a=play]'); await kickedOff(t); await shoot(t, end); await timeUp(t); await ended(t); const s = await t.text('#endTitle'); await t.press('#again'); return s; };
      await season(4, [0, 9]); await match(-1); t.same(await now(), [0, false, false], 'cups, another match to play, and champions, after five lost matches'); await season(5, [4, 0]); t.same(await match(1), 'Victory!', 'the end of the semi-final'); t.same(await now(), [0, true, false], 'the same after it');
      t.same(await match(1), 'Champions!', 'the end of the final'); t.same(await now(), [1, false, true], 'the same after it'); await t.load(true); await t.press('#season'); t.same(await now(), [1, false, true], 'the same when the game is opened again'); await t.press('[data-a=setup]'); t.same(await t.eval(() => document.querySelector('[data-seg=league] [aria-pressed=true]').dataset.v), '1', 'the league a new season starts with');
    },
    'a Mac shortcut does not leave the car driving by itself': async t => {
      await one(t); await t.eval(() => { __bb.placeCar(__bb.me, 0, -70, 0); }); await t.run(300); await cmd(t, 'KeyW', 'w'); await t.run(700); t.check(await t.eval(() => Math.hypot(__bb.me.vel.x, __bb.me.vel.z)) < 2, 'the car drives on by itself after Cmd and W');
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
    { name: 'a Mac shortcut leaves a key down', find: "if(e.key==='Meta'||/^(Meta|OS)/.test(e.code))", put: 'if(0)', test: 'a Mac shortcut does not leave the car driving by itself' },
    { name: 'three buttons squeezed into one row', find: '.solo2 .btn{flex:1 1 auto;min-width:max-content;', put: '.split.solo2{flex-wrap:nowrap}.solo2 .btn{flex:1 1 auto;min-width:0;', test: 'the menu buttons hold their words, in English and Spanish', size: 'phone' },
    { name: 'half the free play hint left in English', file: 'es.js', find: "'Boost is unlimited in free play ·': 'En juego libre el turbo es ilimitado ·',", put: '', test: 'the free play hint for touch is all in Spanish' },
    { name: 'the scorer gets nothing', find: 'sc.stats.g++;', put: '', test: 'a goal is yours, and a lead when time is up wins' },
    { name: 'blue and orange swapped at the end', find: 'const win=R.sb>R.so?0:1,mine', put: 'const win=R.sb>R.so?1:0,mine', test: 'the ball in your own net loses' },
    { name: 'no overtime', find: 'else if(R.sb===R.so)overtimeKick(now);', put: 'else if(false){}', test: 'a draw goes to overtime, and the next goal wins' },
    { name: 'every try is worth 100', file: 'solo.js', find: 'TRY_PTS[Math.min(l.tries,TRY_PTS.length-1)]', put: 'TRY_PTS[0]', test: 'training gives 100 a shot, less for a second try, and keeps the best' },
    { name: 'training is not saved', file: 'solo.js', find: "store.set('training',", put: "(()=>{})('training',", test: 'training gives 100 a shot, less for a second try, and keeps the best' },
    { name: 'the season is not saved after a match', file: 'solo.js', find: "S.won[S.league]++;\n  saveSeason();", put: 'S.won[S.league]++;', test: 'a season match goes in the table and stays there' },
    { name: 'goals are not sent', find: 'if(online)Net.goal(nr);else applyRound(nr);', put: 'applyRound(nr);', test: 'online' },
    { name: 'the clock runs on behind the pause', find: 'paused&&pauseAt?pauseAt:', put: '', test: 'a pause costs no time' },
    { name: 'the pause does not stop the match', find: "paused=true;$('pause').hidden=false;", put: "$('pause').hidden=false;" },
    { name: 'any bump takes a car out', find: 'return xv.length()>=SUPER-1&&', put: 'return ', test: 'a car hit at top speed is out for three seconds and worth 25 points, a slower one is only shoved' },
    { name: 'a demolition is worth nothing', find: 'if(a&&!a.remote)a.stats.dm++;', put: '', test: 'a car hit at top speed is out for three seconds and worth 25 points, a slower one is only shoved' },
    { name: 'every pad fills you up', find: 'c.boost=p.big?100:Math.min(100,c.boost+12);', put: 'c.boost=100;', test: 'boost: the big pads fill you up, the small ones give a little, and each takes its time to come back' },
    { name: 'a used big pad is back as soon as a small one', find: 'p.t=now+(p.big?10000:4000);', put: 'p.t=now+4000;', test: 'boost: the big pads fill you up, the small ones give a little, and each takes its time to come back' },
    { name: 'the match stops dead at 0:00', find: 'function ballInPlay(now){return ', put: 'function ballInPlay(now){return false&&', test: 'at 0:00 play goes on until the ball lands, and a goal before that counts' },
    { name: 'a goal at the last moment is called overtime', find: 'bz:ballInPlay(now)?1:0', put: 'bz:0', test: 'at 0:00 play goes on until the ball lands, and a goal before that counts' },
    { name: 'saves are not counted', find: 'c.stats.sv++;sv=1;', put: 'sv=1;', test: 'a ball you knock out of the way of your own goal is a save, worth 50, and one that was not going in is not' },
    { name: 'every touch is a save', find: 'if(before===-d&&after!==-d){', put: 'if(after!==-d){', test: 'a ball you knock out of the way of your own goal is a save, worth 50, and one that was not going in is not' },
    { name: 'the cup is not counted', file: 'solo.js', find: "if(n.stage==='over'&&n.champ===0)S.won[S.league]++;", put: '', test: 'the four best go on, and winning the final wins the cup, once' },
    { name: 'the four worst go on', file: 'solo.js', find: 'b.w-a.w||', put: 'a.w-b.w||', test: 'the four best go on, and winning the final wins the cup, once' },
    { name: 'a rival is judged after the bump', find: 'const oOut=wrecks(a,av,o,ov,1,now),aOut=wrecks(o,ov,a,av,-1,now);', put: 'const oOut=wrecks(a,a.vel,o,o.vel,1,now),aOut=false;', test: 'a rival at top speed takes you out just as well' },
    { name: 'head-on only the rival goes', find: 'if(aOut){a.demoGuard', put: 'if(aOut&&!oOut){a.demoGuard', test: 'head-on at top speed both cars are out' },
    { name: 'no replay', find: 'if(RP.want&&!RP.on&&rpDue(now))rpStart(now);', put: '', test: 'a goal against bots is shown again, and the clock, the score, the cars and the kickoff wait for it' },
    { name: 'the kickoff does not wait for the replay', find: 'rpDrop();R.ko=now+COUNT_MS;', put: 'rpDrop();', test: 'a goal against bots is shown again, and the clock, the score, the cars and the kickoff wait for it' },
    { name: 'the replay leaves the cars where it drew them', find: 'if(RP.held)rpOut();', put: 'if(RP.held)RP.held=false;', test: 'a goal against bots is shown again, and the clock, the score, the cars and the kickoff wait for it' },
    { name: 'the replay cannot be skipped', find: 'if(d&&!RP.jw){rpEnd(now);return false}', put: '', test: 'jump skips the replay, but not a press from before it or the one that closes the pause menu' },
    { name: 'a held jump skips the replay', find: 'RP.jw=jumpWas||jumpPad;\n', put: 'RP.jw=false;\n', test: 'jump skips the replay, but not a press from before it or the one that closes the pause menu' },
    { name: 'a goal that wins the match is not shown', find: 'if(!rpOk()||RP.on||', put: 'if(!rpOk()||remainingAt(nowMs())<=0||RP.on||', test: 'a goal that wins the match is shown before the end, an own goal is called one, and free play has no replays' },
    { name: 'free play has replays', find: "const rpOk=()=>mode==='practice'&&", put: 'const rpOk=()=>', test: 'a goal that wins the match is shown before the end, an own goal is called one, and free play has no replays' },
  ],
};
