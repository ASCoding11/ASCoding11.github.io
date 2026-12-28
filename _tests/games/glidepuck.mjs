// Glidepuck: air hockey
const start = async (t, how) => { await t.press(how); await t.needs(() => __gp.G.mode === 'play' && !(__gp.G.intro > 0) && __gp.G.S.phase === 'live', 8000, 'the puck was never dropped'); };
// the puck here, this fast; the other player's mallet out of the way. Player 1 defends y = 1
const puck = (t, x, y, vx = 0, vy = 0) => t.eval(([x, y, vx, vy]) => { const S = __gp.G.S, [a, b] = S.P; Object.assign(S.puck, { x, y, vx, vy }); a.x = 0; a.y = 0.8; b.x = 0.4; b.y = -0.8; a.vx = a.vy = b.vx = b.vy = 0; S.stallT = 0; S.warned = false; S.side = Math.sign(y); }, [x, y, vx, vy]);
const score = t => t.eval(() => [+document.querySelector('#scA').textContent, +document.querySelector('#scB').textContent]);
// one goal away from the end, and the puck on its way in
const last = async (t, won) => { await t.eval(won => { const S = __gp.G.S; S.score[won ? 0 : 1] = S.to - 1; S.score[won ? 1 : 0] = 2; }, won); await puck(t, 0, won ? -0.93 : 0.93, 0, won ? -3 : 3); if (!won) await t.eval(() => { __gp.G.S.P[0].x = 0.4; }); await t.needs(() => __gp.G.S.over, 1500, 'the last goal did not end the game'); await t.needs(() => !document.querySelector('#over').hidden, 12000, 'no results after the last goal'); };

export default {
  ready: () => window.__gp,
  start: t => start(t, '#botPlay'),
  playing: () => __gp.G.mode === 'play' && !__gp.G.demo,
  now: () => { const S = __gp.G.S; return [S.t.toFixed(2), S.P[0].x.toFixed(3), S.P[0].y.toFixed(3)]; },
  play: async t => { if (t.touch) { const [x, y] = await t.eval(() => [__gp.SX(0, 0.8), __gp.SY(0, 0.8)]); await t.drag(x, y, x + 40, y - 90, 700); await t.drag(x + 40, y - 90, x - 60, y - 60, 700); } else { await t.key('d', 300); await t.key('w', 200); await t.key('a', 300); const [x, y] = await t.mid('#cv'); await t.page.mouse.move(x - 200, y); await t.run(400); } },
  pause: t => t.press('#pauseBtn'), paused: () => __gp.G.mode === 'pause', resume: t => t.press('#resumeBtn'),
  more: t => t.run(700),
  restart: async t => { await t.needs(() => __gp.G.S.phase === 'live', 4000, 'no puck on the table'); await last(t, true); await t.fits('the results'); await t.press('#againBtn'); },
  fresh: () => __gp.G.S.score.join() === '0,0' && __gp.G.S.t < 2,
  saves: ['glidepuck:save'], saved: () => JSON.parse(localStorage['glidepuck:save']),

  rules: {
    'a puck in the slot is a goal, and the other player gets it': async t => {
      await start(t, '#twoPlay'); await puck(t, 0, 0.5); await t.key('d', 250); await t.needs(() => __gp.G.S.phase === 'goal', 2500, 'a shot straight at an open slot was no goal'); await t.run(50);
      t.same(await score(t), [1, 0], 'the score'); await t.needs(() => __gp.G.S.phase === 'live', 3000, 'the puck never came back'); t.check(await t.eval(() => __gp.G.S.puck.y < -0.2 && Math.abs(__gp.G.S.puck.vy) < 0.1), 'the puck was not put down in front of the one who let it in');
    },
    'beside the slot it comes back off the rail': async t => { await start(t, '#twoPlay'); await puck(t, 0.3, -0.7, 0, -2); await t.eval(() => { __gp.G.S.P[1].x = -0.4; }); await t.run(400); const [y, vy] = await t.eval(() => [__gp.G.S.puck.y, __gp.G.S.puck.vy]); t.same(await score(t), [0, 0], 'the score'); t.check(vy > 0.8 && y > -0.96, `after the rail the puck is at ${y.toFixed(2)}, going ${vy.toFixed(2)}`); },
    'seven seconds on one side and the other player gets it': async t => { await start(t, '#twoPlay'); await puck(t, 0.3, 0.3); await t.run(6700); t.check(await t.eval(() => __gp.G.S.puck.y > 0), 'the puck was taken away too soon'); await t.run(600); t.check(await t.eval(() => __gp.G.S.puck.y < 0), 'nobody touched the puck for 7.3 seconds and it is still there'); t.same(await score(t), [0, 0], 'the score'); },
    'seven goals win, and the record is kept': async t => {
      await start(t, '#botPlay'); t.same(await t.eval(() => __gp.G.S.to), 7, 'goals to win'); await last(t, true); t.same([await t.text('#winT'), await t.text('.final')], ['You win!', '7–2'], 'the results after a win');
      await t.press('#againBtn'); await t.needs(() => !(__gp.G.intro > 0) && __gp.G.S.phase === 'live', 6000, 'the rematch did not start'); await last(t, false); t.same(await t.text('.final'), '2–7', 'the results after a loss'); await t.load(true);
      t.same(await t.eval(() => { const s = JSON.parse(localStorage['glidepuck:save']); return s.rec[s.lvl]; }), [1, 1], 'the record after a win and a loss, once the game is opened again'); t.check(/1\D+1/.test(await t.text('#botRec')), 'the menu shows the record as “' + await t.text('#botRec') + '”');
    },
    'beating a rival on the ladder opens the next': async t => { await start(t, '#ladPlay'); const a = await t.eval(() => __gp.G.cfg.rival); await last(t, true); await t.load(true); await start(t, '#ladPlay'); t.same(await t.eval(a => __gp.R.RIVALS.indexOf(__gp.G.cfg.rival) - __gp.R.RIVALS.indexOf(a), a), 1, 'steps up the ladder after one win, once the game is opened again'); },
    'a best of 3 takes two games and is one win, you change ends in between, and the menu remembers it': async t => {
      const picked = () => t.eval(() => ['lvl', 'to', 'games'].map(k => document.querySelector(`#${k}Seg .on`).dataset.v)); for (const b of ['#lvlSeg [data-v="hard"]', '#toSeg [data-v="5"]', '#gamesSeg [data-v="3"]']) await t.press(b); await start(t, '#botPlay'); t.same(await t.eval(() => __gp.G.S.to), 5, 'goals to win a game');
      const game = async won => { await t.eval(won => { const S = __gp.G.S; S.score[won ? 0 : 1] = S.to - 1; S.score[won ? 1 : 0] = 2; }, won); await puck(t, 0, won ? -0.93 : 0.93, 0, won ? -3 : 3); if (!won) await t.eval(() => { __gp.G.S.P[0].x = 0.4; }); await t.needs(() => __gp.G.S.phase === 'break', 1500, 'the match is over, or the last goal did not end the game'); const n = await t.eval(() => __gp.G.S.game); await t.needs(n => __gp.G.S.phase === 'live' && __gp.G.S.game > n, 6000, 'the next game never began', n); t.same([await score(t), await t.eval(() => document.querySelector('#over').hidden)], [[0, 0], true], 'the score, and no results yet, as the next game begins'); };
      const side = () => t.eval(() => { const m = __gp.G.S.P[0]; return __gp.SX(m.x, m.y); }), left = await side(); await game(true); await puck(t, 0.4, -0.5); const right = await side(); t.check(right > left + 200, `your mallet was at ${left.toFixed(0)} px across and is at ${right.toFixed(0)} in the second game`); await t.key('a', 150); const on = await side(); t.check(on < right - 20, `A, for left, took your mallet from ${right.toFixed(0)} to ${on.toFixed(0)} px across`);
      await game(false); await last(t, true); t.same([await t.text('#winT'), await t.text('.final'), await t.eval(() => [...document.querySelectorAll('#overGames span')].map(e => e.textContent.replace(/\s/g, '')))], ['You win!', '2–1', ['5–2', '2–5', '5–2']], 'the results: title, games, and the score of each'); await t.load(true); t.same([await picked(), await t.eval(() => JSON.parse(localStorage['glidepuck:save']).rec.hard)], [['hard', '5', '3'], [1, 0]], 'what the menu has picked, and the record against Hard, once the game is opened again');
    },
    'two players each have their own keys, and no mallet crosses the middle': async t => {
      await start(t, '#twoPlay'); const at = () => t.eval(() => __gp.G.S.P.map(m => m.y)), away = () => puck(t, 0.44, -0.9), K = t.page.keyboard; await away(); await t.eval(() => { __gp.G.S.P[0].x = -0.3; }); const a = await at(); await K.down('d'); await t.run(700); await K.up('d'); const b = await at(); t.check(b[0] > 0.05 && b[0] < 0.12 && Math.abs(b[1] - a[1]) < 0.001, `D held: the left mallet went from ${a[0].toFixed(2)} to ${b[0].toFixed(2)} (the middle is 0), the right one from ${a[1].toFixed(2)} to ${b[1].toFixed(2)}`);
      await puck(t, 0.44, 0.9); await t.eval(() => { __gp.G.S.P[1].x = 0.3; }); const c = await at(); await K.down('ArrowLeft'); await t.run(700); await K.up('ArrowLeft'); const d = await at(); t.check(d[1] < -0.05 && d[1] > -0.12 && Math.abs(d[0] - c[0]) < 0.001, `the left arrow held: the right mallet went from ${c[1].toFixed(2)} to ${d[1].toFixed(2)}, the left one from ${c[0].toFixed(2)} to ${d[0].toFixed(2)}`);
    },
    'in practice a goal off the rail counts double, and your best and its stars stay': async t => {
      // run into the puck, straight or so that it goes in off the side rail; the keeper is on the other side by the time it gets there
      const shoot = async bank => { await t.needs(() => __gp.G.S.phase === 'live', 4000, 'there is no puck to shoot'); await t.eval(bank => { const S = __gp.G.S, D = S.drill, m = S.P[0], w = 1.8 + 1.8 * (D.n - 1) / (D.of - 1); Object.assign(S.puck, { x: 0, y: 0.42, vx: 0, vy: 0 }); Object.assign(m, { x: bank ? -0.0589 : 0, y: 0.75, vx: 0, vy: 0 }); D.ph = (bank ? -1 : 1) * Math.PI / 2 - (S.t + (bank ? 0.6 : 0.4)) * w; }, bank); await t.key('d', 200); await t.needs(() => __gp.G.S.phase === 'done', 3500, 'the shot never counted'); await t.run(50); return +await t.text('#scA'); };
      const end = async () => { await t.needs(() => !document.querySelector('#over').hidden, 6000, 'no results after the last puck'); return [(await t.text('#winT')).split('★').length - 1, ...await t.eval(() => [...document.querySelectorAll('#boxT tr')].map(r => r.lastChild.textContent.match(/\d+/g).map(Number)))]; }, stars = async () => (await t.text('#shootSt')).split('★').length - 1;
      await t.press('#shootPlay'); t.same([await shoot(false), await shoot(true)], [1, 3], 'the points after a straight goal, and then one off the rail'); await t.eval(() => { const D = __gp.G.S.drill; D.n = D.of - 1; }); t.same(await shoot(false), 4, 'the points after the tenth puck'); t.same(await end(), [1, [4], [3, 10], [1]], 'the results: stars, points, goals of pucks, goals off a rail');
      await t.press('#againBtn'); await t.needs(() => __gp.G.S.phase === 'live', 4000, 'it does not begin again'); await t.eval(() => { const S = __gp.G.S; S.drill.n = S.drill.of; Object.assign(S.puck, { x: 0.3, y: -0.5, vx: 0, vy: -1 }); }); t.same(await end(), [0, [0], [0, 10], [0]], 'the results after missing the last one'); await t.press('#oMenu'); t.same(await stars(), 1, 'the stars on the menu after a worse go'); await t.load(true); t.same(await stars(), 1, 'the stars once the game is opened again');
    },
    'on the ladder a loss, or beating an old rival again, opens nothing new': { spec: { flags: { 'glidepuck:ladder': '{"v":1,"up":2,"rec":{"pebble":[1,0],"brick":[1,0]}}' } }, test: async t => {
      const open = async () => { await t.press('#ladAll'); return t.eval(() => [document.querySelectorAll('#ladList li button').length, document.querySelectorAll('#ladList li').length]); }, play = async n => { await t.press(`#ladList li:nth-child(${n}) button`); await t.needs(() => __gp.G.mode === 'play' && !(__gp.G.intro > 0) && __gp.G.S.phase === 'live', 8000, 'the puck was never dropped'); };
      t.same(await open(), [3, 8], 'rivals you may play, and how many there are, with two beaten'); await play(1); await last(t, true); await t.press('#oMenu'); t.same(await open(), [3, 8], 'the same after beating the first one again'); await play(3); await last(t, false); await t.load(true); t.same(await open(), [3, 8], 'the same after losing to the third, once the game is opened again');
      t.same(await t.eval(() => { const r = JSON.parse(localStorage['glidepuck:ladder']).rec; return __gp.R.RIVALS.slice(0, 3).map(k => r[k]); }), [[2, 0], [1, 0], [0, 1]], 'won and lost against the first three');
    } },
    'in practice each shot kept out is a point and one let in is none, and its stars are its own and stay': async t => {
      // the shot comes straight down the middle; your mallet is in its way, or beside it
      const shot = async kept => { await t.needs(() => __gp.G.S.phase === 'live', 4000, 'no shot came'); await t.eval(kept => { const S = __gp.G.S; Object.assign(S.puck, { x: 0, y: 0.2, vx: 0, vy: 2.5 }); Object.assign(S.P[0], { x: kept ? 0 : 0.4, y: 0.8, vx: 0, vy: 0 }); }, kept); await t.needs(() => __gp.G.S.phase === 'done', 3500, 'the shot never counted'); await t.run(50); return +await t.text('#scA'); };
      const stars = async () => { const n = async s => (await t.text(s)).split('★').length - 1; return [await n('#saveSt'), await n('#shootSt')]; }, end = async () => { await t.needs(() => !document.querySelector('#over').hidden, 6000, 'no results after the last shot'); return (await t.text('#winT')).split('★').length - 1; };
      await t.press('#savePlay'); t.same([await shot(true), await shot(false), await shot(true)], [1, 1, 2], 'the points after one kept out, one let in and one kept out'); const two = await t.eval(() => { const D = __gp.G.S.drill; D.n = D.of - 1; D.pts = D.stars[1] - 1; return D.stars[1]; });
      t.same([await shot(true), await end()], [two, 2], 'the points after the last shot, just enough for two stars, and the stars in the results'); await t.press('#againBtn'); await t.needs(() => __gp.G.S.phase === 'live', 4000, 'it does not begin again'); await t.eval(() => { const D = __gp.G.S.drill; D.n = D.of; });
      t.same([await shot(false), await end()], [0, 0], 'the points and stars of a worse go'); await t.press('#oMenu'); t.same(await stars(), [2, 0], 'the stars on the menu for saving, and for shooting, which was never tried'); await t.load(true); t.same(await stars(), [2, 0], 'the same once the game is opened again');
    },
    'the results count goals, shots, saves, goals off a rail and own goals for the right player': async t => {
      const set = (p, a, b) => t.eval(([p, a, b]) => { const S = __gp.G.S, at = (o, q) => Object.assign(o, { x: q[0], y: q[1], vx: 0, vy: 0 }); at(S.puck, p); at(S.P[0], a); at(S.P[1], b); S.stallT = 0; S.warned = false; S.side = Math.sign(p[1]); }, [p, a, b]);
      const goal = async (what, now) => { await t.needs(() => /goal|over/.test(__gp.G.S.phase), 3500, what + ' was no goal'); await t.run(50); t.same(await score(t), now, 'the score after ' + what); }, again = () => t.needs(() => __gp.G.S.phase === 'live', 4000, 'the puck never came back');
      await t.press('#toSeg [data-v="5"]'); await start(t, '#twoPlay'); await set([0, 0.5], [0, 0.8], [0.4, -0.8]); await t.key('d', 250); await goal('a straight shot', [1, 0]); await again();
      await set([0, 0.42], [-0.0589, 0.75], [-0.4, -0.5]); await t.key('d', 200); await goal('a shot off the side rail', [2, 0]); await again();
      await set([0, -0.5], [0.055, 0.8], [0, -0.8]); await t.key('ArrowLeft', 250); await t.run(1900); t.same([await score(t), await t.eval(() => __gp.G.S.last)], [[2, 0], 0], 'the score, and who touched the puck last, after a shot at a mallet in the slot');
      await set([0, 0.85], [0, 0.65], [0.4, -0.8]); await t.key('a', 250); await goal('the left player knocking it into their own slot', [2, 1]); await again();
      await t.eval(() => { __gp.G.S.score[0] = 4; }); await set([0, 0.5], [0, 0.8], [0.4, -0.8]); await t.key('d', 250); await goal('the last straight shot', [5, 1]); await t.needs(() => !document.querySelector('#over').hidden, 12000, 'no results after the last goal');
      t.same(await t.eval(() => [...document.querySelectorAll('#boxT tr')].slice(1, 6).map(r => [...r.children].slice(-2).map(e => +e.textContent))), [[3, 1], [3, 1], [1, 0], [1, 0], [1, 0]], 'goals, shots on goal, saves, goals off a rail and own goals, left and right');
    },
    'the bot is the one you picked, and each level beats the one below': async t => {
      for (const l of ['expert', 'easy']) { await t.press(`#lvlSeg [data-v="${l}"]`); await start(t, '#botPlay'); t.same(await t.eval(() => __gp.G.S.P.map(m => m.bot)), [null, l], 'who holds the two mallets'); await t.press('#pauseBtn'); await t.press('#pMenu'); }
      // forty matches between the two, half of them on each side
      const wins = await t.eval(() => { const R = __gp.R, L = ['easy', 'normal', 'hard', 'expert'], of = (up, low) => { let w = 0; for (let i = 1; i <= 40; i++) { const s = i % 2, S = R.newMatch({ to: 7, bots: s ? [low, up] : [up, low], seed: i * 7919, face: true }); for (let n = 0; !S.over && n < 120 * 900; n++) { R.step(S, null, null); S.ev.length = 0; } if (S.over && S.winner === s) w++; } return w; }; return [of(L[1], L[0]), of(L[2], L[1]), of(L[3], L[2])]; });
      t.check(wins.every(w => w > 20), `of 40 matches Normal won ${wins[0]} against Easy, Hard ${wins[1]} against Normal, Expert ${wins[2]} against Hard`);
    },
    'your very first puck is yours; after that nobody can touch it until it drops': async t => {
      const go = async how => { await t.press(how); await t.needs(() => __gp.G.mode === 'play' && !(__gp.G.intro > 0) && __gp.G.S.pt > 0, 8000, 'the match never began'); }, puck = () => t.eval(() => { const S = __gp.G.S; return [S.phase, S.puck.x, S.puck.y]; });
      await go('#botPlay'); let p = await puck(); t.check(p[0] === 'live' && p[2] > 0.1, `the first match ever begins with the puck ${p[2].toFixed(2)} from the middle (yours is above 0), ${p[0]}`); await t.press('#pauseBtn'); await t.press('#pMenu');
      await go('#twoPlay'); t.same(await puck(), ['face', 0, 0], 'the start of the next match'); await t.page.keyboard.down('d'); await t.run(900); const [phase, x, y, gap] = await t.eval(() => { const S = __gp.G.S, m = S.P[0]; return [S.phase, S.puck.x, S.puck.y, Math.hypot(m.x - S.puck.x, m.y - S.puck.y)]; }); const far = await t.eval(() => __gp.R.C.pr + __gp.R.C.mr);
      t.check(phase === 'face' && !x && !y && gap > far && gap < far + 0.05, `D held for 0.9 s before the drop: ${phase}, the puck is ${Math.hypot(x, y).toFixed(2)} from the middle and the mallet ${gap.toFixed(3)} from it (${far.toFixed(3)} is touching)`);
      await t.needs(() => __gp.G.S.phase !== 'face', 1500, 'the puck never dropped'); await t.run(400); await t.page.keyboard.up('d'); p = await puck(); t.check(p[2] < -0.1, `D still held as it dropped, and the puck is at ${p[2].toFixed(2)} (the other side is below 0)`);
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __gp.ON.on, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => __gp.Net.list().length,
    then: async (a, b, both) => {
      const on = () => __gp.G.cfg && __gp.G.cfg.mode === 'online' && __gp.G.mode === 'play' && !(__gp.G.intro > 0) && __gp.G.S.phase === 'live'; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'two in the room, but the match did not start');
      await b.page.keyboard.down('w'); await both(300); await b.page.keyboard.up('w'); await both(600); const [p, q] = [await a.eval(() => [__gp.G.S.P[1].x, __gp.G.S.P[1].y]), await b.eval(() => [__gp.G.S.P[1].x, __gp.G.S.P[1].y])];
      a.check(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.05, `the guest’s mallet is at ${q.map(v => v.toFixed(2))} and the host sees it at ${p.map(v => v.toFixed(2))}`); a.check(Math.abs(q[0]) > 0.1, 'the guest’s mallet did not move');
      await a.eval(() => { const S = __gp.G.S; S.P[1].x = 0.4; Object.assign(S.puck, { x: 0, y: 0.93, vx: 0, vy: 3 }); S.P[0].x = 0.4; }); await both(1500); const s = t => t.eval(() => __gp.G.S.score.join()); a.same([await s(a), await s(b)], ['0,1', '0,1'], 'the score in both windows after the guest scored');
    },
  },
  breaks: [
    { name: 'goals count for the one who let them in', find: 'goal(S, 1 - def); return;', put: 'goal(S, def); return;', test: 'a puck in the slot is a goal, and the other player gets it' },
    { name: 'the whole end is a goal', find: 'gw: 0.15,', put: 'gw: 0.45,', test: 'beside the slot it comes back off the rail' },
    { name: 'the puck may lie anywhere forever', find: 'if (S.stallT >= STALL_T) {\n        var to', put: 'if (false) {\n        var to', test: 'seven seconds on one side and the other player gets it' },
    { name: 'losses are not counted', find: '} else { r[1]++; save.run = 0; }', put: '}', test: 'seven goals win, and the record is kept' },
    { name: 'the first game takes the match', find: 'if (S.games[scorer] * 2 > S.best) {', put: 'if (true) {', test: 'a best of 3 takes two games and is one win, you change ends in between, and the menu remembers it' },
    { name: 'the keys are the wrong way round after changing ends', find: 'function dirTable(sx, sy) { var f = FL();', put: 'function dirTable(sx, sy) { var f = 1;', test: 'a best of 3 takes two games and is one win, you change ends in between, and the menu remembers it' },
    { name: 'mallets go anywhere on the table', find: 'if (ly < C.mr) {', put: 'if (false) {', test: 'two players each have their own keys, and no mallet crosses the middle' },
    { name: 'both sets of keys move both mallets', find: 'if (!two) { var d2 = keyDir(1 - seat);', put: '{ var d2 = keyDir(1 - seat);', test: 'two players each have their own keys, and no mallet crosses the middle' },
    { name: 'off the rail is a goal like any other', find: 'sh.r > 0 ? 2 : 1) : 0, g); return;', put: 'sh.r > 0 ? 1 : 1) : 0, g); return;', test: 'in practice a goal off the rail counts double, and your best and its stars stay' },
    { name: 'a worse go replaces your best', find: 'if (D.pts > was) { practice', put: 'if (true) { practice', test: 'in practice a goal off the rail counts double, and your best and its stars stay' },
    { name: 'any win on the ladder opens the next rival', find: 'if (at === ladder.up) { ladder.up++;', put: 'if (true) { ladder.up++;', test: 'on the ladder a loss, or beating an old rival again, opens nothing new' },
    { name: 'the ladder is not saved', find: 'storeAs(LAD_KEY, ladder);', put: '', test: 'beating a rival on the ladder opens the next' },
    { name: 'the pause does not stop the match', find: "(net && (G.mode === 'pause' || G.mode === 'help')));", put: "G.mode === 'pause');" },
    { name: 'the guest’s mallet is not sent', find: 'o.m = [r3(m.x), r3(m.y)];', put: 'o.m = [0, 0];', test: 'online' },
    { name: 'a goal let in counts in practice', find: 'result(S, save ? (g === 2 ? 1 : 0)', put: 'result(S, save ? 1', test: 'in practice each shot kept out is a point and one let in is none, and its stars are its own and stay' },
    { name: 'the two practices share one best', find: "starText(starsOf('save', practice.save))", put: "starText(starsOf('save', practice.shoot))", test: 'in practice each shot kept out is a point and one let in is none, and its stars are its own and stay' },
    { name: 'own goals go to the one who got the point', find: 'if (own) S.P[1 - scorer].own++;', put: 'if (own) S.P[scorer].own++;', test: 'the results count goals, shots, saves, goals off a rail and own goals for the right player' },
    { name: 'saves go to the shooter', find: 'if (sh.on) S.P[n.i].saves++;', put: 'if (sh.on) S.P[sh.i].saves++;', test: 'the results count goals, shots, saves, goals off a rail and own goals for the right player' },
    { name: 'the level you pick is not the one you get', find: '[null, cfg.rival || cfg.lvl]', put: "[null, cfg.rival || 'normal']", test: 'the bot is the one you picked, and each level beats the one below' },
    { name: 'Expert is slow', find: 'expert: { vmax: 4.3, react: 0.07,', put: 'expert: { vmax: 2.5, react: 0.3,', test: 'the bot is the one you picked, and each level beats the one below' },
    { name: 'every match begins with the puck on your side', find: 'face: !first, first: first ? 0 : null', put: 'face: false, first: 0', test: 'your very first puck is yours; after that nobody can touch it until it drops' },
    { name: 'mallets go through the waiting puck', find: 'if (d < min) { if (d < 1e-6)', put: 'if (false) { if (d < 1e-6)', test: 'your very first puck is yours; after that nobody can touch it until it drops' },
  ],
};
