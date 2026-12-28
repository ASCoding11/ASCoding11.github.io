// Melon Merge: fruit dropped into a jar, two alike join
const at = (t, x) => t.eval(x => { const r = document.querySelector('#cv').getBoundingClientRect(), L = __mm.L; return [r.left + L.ox + x * L.s, r.top + r.height * 0.6]; }, x);
// a fruit let go above x (0 to 520 across the jar)
const drop = async (t, x, stage) => { if (stage) await t.eval(s => { __mm.G.cur = s; }, stage); const [px, py] = await at(t, x); if (t.touch) { const [q] = await at(t, 260); await t.drag(q, py, px, py, 120); } else { await t.page.mouse.move(px, py); await t.run(34); await t.tapAt(px, py); } };
// a jar with more fruit in it than fits under the red line (keep: on top of what is in it)
const heap = (t, keep) => t.eval(keep => { const S = __mm.G.sim; if (!keep) S.reset(); S.noMerge = true; for (let i = 0; i < 45; i++) S.add(5, 60 + (i % 5) * 97 + (i % 2) * 5, 660 - Math.floor(i / 5) * 95); }, keep);
const end = async t => { await t.needs(() => !document.querySelector('#ovOver').hidden, 8000, 'the fruit is over the red line, but the game goes on'); await t.eval(() => { __mm.G.sim.noMerge = false; }); };
const score = (t, n) => t.eval(n => { __mm.G.sim.score = n; }, n);

// a Mac shortcut, such as Cmd and a letter: the letter's own keyup never comes
const cmd = (t, code, key) => t.eval(([code, key]) => { const say = (type, code, key, metaKey) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(type, { code, key, metaKey, bubbles: true, cancelable: true })); say('keydown', 'MetaLeft', 'Meta', true); say('keydown', code, key, true); say('keyup', 'MetaLeft', 'Meta', false); }, [code, key]);
export default {
  ready: () => window.__mm && !document.querySelector('#ovStart').hidden,
  start: t => t.press('#play'),
  playing: () => __mm.state === 'active',
  now: () => [__mm.G.sim.score, __mm.G.sim.bodies.map(b => [Math.round(b.x), Math.round(b.y), b.stage])],
  // it ends with a fruit in the air, so that a pause has something to stop
  play: async t => { for (const x of [100, 260, 420, 180, 340]) { await drop(t, x); await t.run(600); } t.same(await t.eval(() => __mm.G.sim.stepN > 0 && __mm.G.sim.units > 4), true, 'fruit in the jar after five drops'); await drop(t, 60); },
  pause: t => (t.touch ? t.press('#bPause') : t.key('Escape')), paused: () => __mm.state === 'paused' && !document.querySelector('#ovPause').hidden, resume: t => t.press('#resume'),
  more: async t => { await t.run(600); await drop(t, 460); await t.run(300); },
  restart: async t => { await heap(t); await end(t); await t.fits('the end card'); await t.press('#again'); }, fresh: () => __mm.G.sim.score === 0 && __mm.G.sim.count() === 0,
  toSave: async t => { await heap(t); await score(t, 7000); await end(t); }, saves: ['melon-merge:best'], saved: () => localStorage['melon-merge:best'],

  rules: {
    'the line that says how to drop shows whole, in English and Spanish': async t => {
      for (const lang of ['en', 'es']) {
        await t.eval(l => localStorage.setItem('lang:v1', l), lang); await t.load(true); await t.press('#play'); await t.run(300);
        const h = await t.eval(() => { const e = document.querySelector('#hint'), b = e.getBoundingClientRect(); return { text: e.textContent, cut: e.scrollWidth - e.clientWidth, off: Math.round(Math.max(-b.left, b.right - innerWidth)) }; });
        t.check(/soltar$/.test(h.text) === (lang === 'es') && /drop$/.test(h.text) === (lang === 'en'), `the hint in “${lang}”: ${h.text}`); t.check(h.cut <= 0 && h.off <= 0, `“${h.text}” is cut off by ${h.cut} px, ${h.off} px past the screen`);
      }
    },
    'two alike join into the next one, and score': async t => {
      await t.press('#play'); await drop(t, 200, 1); await t.run(1500); await drop(t, 200, 2); await t.run(1500); t.same(await t.eval(() => [__mm.G.sim.score, __mm.G.sim.count()]), [0, 2], 'score and fruit after two that differ');
      await drop(t, 60, 1); await t.run(1200); await t.eval(() => { const S = __mm.G.sim, [a, b] = S.bodies; a.x = 100; b.x = 420; a.vx = b.vx = S.bodies[2].vx = 0; S.bodies[2].x = 134.5; }); await t.run(1000);
      t.same(await t.eval(() => [__mm.G.sim.score, __mm.G.sim.bodies.map(b => b.stage)]), [3, [2, 2]], 'two cherries: the score, and the fruit in the jar');
      await t.eval(() => { __mm.G.sim.bodies.forEach((b, i) => { b.x = 240 + i * 45; b.vx = 0; }); }); await t.run(1000); await t.key('Escape'); t.same([await t.eval(() => __mm.G.sim.bodies.map(b => b.stage)), await t.text('#pauseScore')], [[3], 'Score 9'], 'then two strawberries');
    },
    'two watermelons burst for 200': async t => {
      await t.press('#play'); await t.eval(() => { const S = __mm.G.sim; S.add(11, 260, 560); S.add(10, 190, 300); S.add(10, 330, 300); }); await t.run(3000);
      t.same(await t.eval(() => [__mm.G.sim.score, __mm.G.sim.count()]), [66 + 200, 0], 'a watermelon made on top of another: the score, and the fruit left');
    },
    'a heap over the red line ends it, and only a better score is kept': async t => {
      await t.eval(() => localStorage.setItem('melon-merge:best', '90')); await t.load(true); t.same(await t.text('#bestStart'), '90', 'the best on the start card'); await t.press('#play'); await heap(t); await score(t, 300); await t.run(1200); t.check(await t.eval(() => __mm.state === 'active'), 'it ended before the fruit had been over the line for a second and a half');
      await end(t); t.same([await t.text('#eScore'), await t.text('#eBest'), await t.seen('#newBest')], ['300', '300', true], 'score, best and “new best” on the end card');
      await t.press('#again'); await heap(t); await score(t, 40); await end(t); t.same([await t.text('#eScore'), await t.text('#eBest'), await t.seen('#newBest')], ['40', '300', false], 'the end card of a worse game'); await t.load(true); t.same(await t.text('#bestStart'), '300', 'the best after opening the game again');
    },
    'the best is still there after Start over': async t => {
      await t.press('#play'); await drop(t, 200); await score(t, 500); await t.eval(() => __clk.away(true)); await t.run(500); await t.eval(() => __clk.away(false)); await t.run(200); t.same(await t.eval(() => localStorage['melon-merge:best']), '500', 'the best saved when the player leaves the app at 500');
      await t.press('#resume'); await t.press('#bRestart'); await t.press('#confirmYes'); await heap(t); await score(t, 20); await end(t); await t.load(true); t.same(await t.text('#bestStart'), '500', 'the best after a game of 500 and one of 20');
      await t.press('#play'); await drop(t, 200); await score(t, 900); await t.eval(() => { const S = window.BackRoomStats || (window.BackRoomStats = {}); window.__sent = []; S.max = (k, v) => __sent.push([k, v]); }); await t.press('#bRestart'); await t.press('#confirmYes'); t.same(await t.eval(() => __sent), [['score', 900]], 'what the leaderboard gets from starting over at 900');
      await heap(t); await score(t, 70); await end(t); await t.eval(() => __clk.away(true)); await t.run(300); await t.eval(() => __clk.away(false)); await t.run(100); await t.press('#again'); t.same(await t.eval(() => __sent.slice(1)), [['score', 70]], 'what it gets from a game that ended, then a look away and a new one'); await t.load(true); t.same(await t.text('#bestStart'), '900', 'the best after starting over at 900 without leaving the app');
    },
    'the fruit shown next is the one you get, after a moment, and only the five smallest ever come': async t => {
      await t.press('#play'); const hand = () => t.eval(() => [__mm.G.cur, __mm.G.nxt, __mm.G.sim.units && __mm.G.sim.nextId]);
      for (const x of [60, 460, 260, 160]) { const [, next, n] = await hand(); await drop(t, x); await drop(t, 520 - x); t.same((await t.eval(() => __mm.G.sim.bodies.filter(b => b.entering).length)), 1, 'fruit in the air after two clicks in a row'); await t.run(500); t.same((await hand())[0], next, 'the fruit you hold, next to the one that was shown as the next'); await t.run(500); }
      t.same(await t.eval(() => [...new Set(Array.from({ length: 300 }, () => __mm.pick()))].sort((a, b) => a - b)), [1, 2, 3, 4, 5], 'the sizes that come in three hundred');
    },
    'the arrow keys aim as far as the glass, and Space drops': async t => {
      await t.key('Enter'); await t.needs(() => __mm.state === 'active', 1000, 'Enter did not start the game'); await t.eval(() => { __mm.G.cur = 5; __mm.G.nxt = 1; }); const last = () => t.eval(() => { const b = __mm.G.sim.bodies.slice(-1)[0]; return b ? Math.round(b.x) : null; });
      await t.key('ArrowLeft', 900); await t.key(' '); const a = await last(); t.check(a >= 46 && a <= 50, `a persimmon (47 across the middle) let go at the left wall is at ${a}`); await t.run(600); await t.key('ArrowRight', 500); await t.run(300); await t.key(' '); const b = await last(); t.check(b > 330 && b < 400, `half a second to the right of the left wall the next one is let go at ${b}`);
    },
    'the end card names the biggest fruit and counts the merges, of that jar only': async t => {
      const card = async () => [await t.text('#eScore'), await t.text('#eMerges'), await t.text('#eBig')], name = k => t.eval(k => document.querySelectorAll('#ptsList b')[k - 2].textContent, k);
      await t.press('#play'); await t.eval(() => { const S = __mm.G.sim; S.add(7, 80, 654); S.add(7, 212, 654); S.add(1, 420, 703); S.add(1, 454, 703); }); await t.run(700); await heap(t, true); await end(t); t.same(await card(), ['39', '2', await name(8)], 'score, merges and biggest after two pears and two cherries joined');
      await t.press('#again'); await heap(t, true); await end(t); t.same(await card(), ['0', '0', await name(5)], 'the same after a second jar with nothing joined');
    },
    'a pile that sinks under the red line in time goes on, and the time starts again': async t => {
      await t.press('#play'); await heap(t); await t.run(1000); t.same(await t.eval(() => [__mm.state, __mm.G.sim.crowd < 0]), ['active', true], 'the game, and whether fruit is over the line, after a second'); await t.eval(() => { const l = __mm.G.sim.bodies.slice().sort((a, b) => b.y - a.y); for (const b of l.slice(0, 10)) b.alive = false; }); await t.run(900); t.same(await t.eval(() => [__mm.state, __mm.G.sim.crowd > 0]), ['active', true], 'the game, and whether all fruit is under the line, with ten gone from the bottom');
      await t.eval(() => { const S = __mm.G.sim; for (const b of S.bodies) b.y -= 190; for (let i = 0; i < 10; i++) S.add(5, 60 + (i % 5) * 97, 660 - Math.floor(i / 5) * 95); }); await t.run(1000); t.same(await t.eval(() => [__mm.state, __mm.G.sim.crowd < 0]), ['active', true], 'the game, and whether fruit is over the line, a second after it is up again'); await end(t);
    },
    'a merge pays what the help says for the fruit it makes, all the way up': async t => {
      const pays = await t.eval(() => [...[...document.querySelectorAll('#ptsList span')].map(e => e.textContent), document.querySelector('#bonusTxt').textContent].map(s => +s.match(/\+(\d+)/)[1])); t.check(pays.length === 11 && pays.every((n, i) => !i || n > pays[i - 1]), 'the points in the help, smallest fruit first: ' + pays);
      await t.press('#play'); const got = []; for (let k = 1; k <= 11; k++) { await t.eval(k => { const S = __mm.G.sim, r = __mm.C.RADII[k]; S.reset(); S.add(k, 260 - r, 720 - r); S.add(k, 260 + r, 720 - r); }, k); await t.run(300); got.push(await t.eval(() => [__mm.G.sim.score, __mm.G.sim.bodies.map(b => b.stage)])); }
      t.same(got.map(g => g[0]), pays, 'what two of each fruit paid, smallest first'); t.same(got.map(g => g[1]), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => [k]).concat([[]]), 'what two of each fruit became');
      await t.eval(() => { const S = __mm.G.sim, R = __mm.C.RADII; S.reset(); let y = 720; for (const k of [4, 3, 2, 1, 1]) { y -= R[k]; S.add(k, 260, y); y -= R[k]; } }); await t.run(2500); t.same(await t.eval(() => [__mm.G.sim.score, __mm.G.sim.bodies.map(b => b.stage)]), [pays[0] + pays[1] + pays[2] + pays[3], [5]], 'two cherries on top of one of each of the next three: the score, and what is left');
    },
    'Restart asks before it empties a jar with something in it, and Keep playing goes on with the same one': async t => {
      const jar = () => t.eval(() => [__mm.state, __mm.G.sim.score, __mm.G.sim.count()]); await t.press('#play'); await t.press('#bRestart'); t.same([await jar(), await t.seen('#ovConfirm')], [['active', 0, 0], false], 'the game after Restart with an empty jar, and whether it asked');
      await drop(t, 150, 1); await t.run(600); await drop(t, 350, 3); await t.run(300); await score(t, 40); await t.key('r'); t.same([await jar(), await t.seen('#ovConfirm'), await t.text('#confirmScore')], [['paused', 40, 2], true, '40'], 'the game after R with two fruit in it, whether it asked, and the score it names'); const lie = () => t.eval(() => __mm.G.sim.bodies.map(b => [b.x, b.y])), a = await lie(); await t.run(500); t.same(await lie(), a, 'where the fruit are while it asks');
      await t.press('#confirmNo'); t.same(await jar(), ['active', 40, 2], 'the game after Keep playing'); await t.run(1000); await drop(t, 260, 2); await t.run(300); t.same((await jar())[2], 3, 'fruit in it after one more'); await t.press('#bRestart'); await t.press('#confirmYes'); t.same(await jar(), ['active', 0, 0], 'the game after Start over');
    },
    'a fruit falls where the mouse is, and however full the jar no fruit leaves it or sinks into another': async t => {
      await t.press('#play'); await t.eval(() => { __mm.G.sim.noMerge = true; }); await drop(t, 140, 3); let x = await t.eval(() => __mm.G.sim.bodies[0].x); t.check(Math.abs(x - 140) < 2, `let go at 140 across the jar it falls at ${x}`); await t.run(600); await drop(t, 9, 5); x = await t.eval(() => __mm.G.sim.bodies[1].x); t.check(x > 40 && x < 50, `a big one let go against the glass falls at ${x}`); await t.run(500);
      for (let i = 0; i < 28; i++) { await drop(t, 40 + (i * 173) % 440, 1 + (i * 3) % 5); await t.run(450); } await t.run(1500); const s = await t.eval(() => [__mm.state, __mm.G.sim.count(), __mm.G.sim.check()]); t.same(s.slice(0, 2), ['active', 30], 'the game, and fruit in the jar after thirty'); t.same([s[2].esc, s[2].nan], [0, 0], 'fruit outside the jar, and nowhere at all'); t.check(s[2].maxRel < 0.05, `one fruit is ${Math.round(s[2].maxRel * 100)}% inside another`); t.check(s[2].maxV < 40, 'the pile never comes to rest: ' + s[2].maxV);
    },
    'a better best from another tab is never written over': async t => {
      await t.press('#play'); await heap(t); await score(t, 300); await t.eval(() => localStorage.setItem('melon-merge:best', '900')); await end(t); t.same([await t.text('#eScore'), await t.text('#eBest'), await t.seen('#newBest')], ['300', '900', false], 'score, best and “new best” on the end card, with 900 reached in another tab meanwhile'); await t.press('#again'); await heap(t); await score(t, 950); await end(t); t.same([await t.text('#eBest'), await t.seen('#newBest')], ['950', true], 'best and “new best” after 950'); await t.load(true); t.same(await t.text('#bestStart'), '950', 'the best after opening the game again');
    },
    'the help holds the game and brings you back to where you were': async t => {
      const now = () => t.eval(() => [__mm.state, ...['ovStart', 'ovPause', 'ovHelp'].map(id => !document.getElementById(id).hidden)]), y = () => t.eval(() => __mm.G.sim.bodies[0].y); await t.press('#helpStart'); t.same(await now(), ['ready', false, false, true], 'the game, its start card, the pause and the help, opened from the start card'); await t.press('#helpClose'); t.same(await now(), ['ready', true, false, false], 'the same after closing it');
      await t.press('#play'); await drop(t, 200, 2); await t.press('#bHelp'); t.same(await now(), ['paused', false, false, true], 'the same, opened with a fruit in the air'); const a = await y(); await t.run(800); t.same(await y(), a, 'how high that fruit is while you read'); await t.press('#helpClose'); await t.run(200); t.same([await now(), await y() > a], [['active', false, false, false], true], 'the same after closing it, and whether the fruit falls on');
      await t.key('Escape'); await t.press('#helpP'); t.same(await now(), ['paused', false, false, true], 'the same, opened from the pause'); await t.press('#helpClose'); t.same(await now(), ['paused', false, true, false], 'the same after closing it: back in the pause');
    },
    'a Mac shortcut does not leave the fruit sliding by itself': async t => {
      await t.press('#play'); await t.run(300); const x = () => t.eval(() => __mm.G.aimX); await t.eval(() => { __mm.G.aimX = 100; }); await cmd(t, 'KeyD', 'd'); const a = await x(); await t.run(400); t.same(await x(), a, 'where the fruit hangs 0.4 seconds after Cmd and D');
    },
  },
  breaks: [
    { name: 'a Mac shortcut leaves a key down', find: "if(e.key==='Meta'||/^(Meta|OS)/.test(e.code))", put: 'if(0)', test: 'a Mac shortcut does not leave the fruit sliding by itself' },
    { name: 'the hint is held to one line', find: 'text-align:center;text-wrap:balance;pointer-events:none;', put: 'white-space:nowrap;overflow:hidden;pointer-events:none;', test: 'the line that says how to drop shows whole, in English and Spanish', size: 'phone' },
    { name: 'joining gives nothing', find: 'S.score+=SCORES[k+1];', put: '', test: 'two alike join into the next one, and score' },
    { name: 'any two fruit join', find: 'if(S.noMerge||A.stage!==B.stage)continue;', put: '', test: 'two alike join into the next one, and score' },
    { name: 'watermelons do not burst', find: 'if(k>=11){', put: 'if(k>=11)return null;if(k>=12){', test: 'two watermelons burst for 200' },
    { name: 'the red line does nothing', find: 'if(mo>=OVER_LIMIT-1e-9&&!S.over)', put: 'if(false)', test: 'a heap over the red line ends it, and only a better score is kept' },
    { name: 'over the line for a moment ends it', find: 'OVER_LIMIT=1.5', put: 'OVER_LIMIT=.3', test: 'a heap over the red line ends it, and only a better score is kept' },
    { name: 'a worse score is written as the best', find: 'if(G.sim.score>G.best){G.best=G.sim.score;G.newBest=true}if(G.best>kept)store', put: '{G.best=G.sim.score;G.newBest=true}store', test: 'a heap over the red line ends it, and only a better score is kept' },
    { name: 'the leaderboard never hears of it', find: "BackRoomStats.max('score',G.sim.score)", put: '0', test: 'the best is still there after Start over' },
    { name: 'a finished score is sent again', find: 'if(G.sim.score>G.sent)', put: 'if(G.sim.score>0)', test: 'the best is still there after Start over' },
    { name: 'Start over forgets the best', find: 'saveBest();   // Start over ends a jar too', put: '', test: 'the best is still there after Start over' },
    { name: 'the pause does not stop the fruit', find: "if(G.state==='active')setState('paused');\n", put: "if(G.state==='active'){setState('paused');const go=setInterval(()=>G.state==='paused'?G.sim.step():clearInterval(go),8)}\n" },
    { name: 'letting go drops nothing', find: "if(G.state!=='active')return;\n  G.aimX=clampAim(toWorldX(e.clientX),G.cur||1);\n  tryDrop();", put: '', size: 'phone' },
    { name: 'another fruit comes than the one shown', find: 'G.cur=G.nxt;G.nxt=pick()', put: 'G.cur=pick();G.nxt=pick()', test: 'the fruit shown next is the one you get, after a moment, and only the five smallest ever come' },
    { name: 'fruit as fast as you can click', find: 'COOLDOWN=0.4', put: 'COOLDOWN=0.01', test: 'the fruit shown next is the one you get, after a moment, and only the five smallest ever come' },
    { name: 'apples come too', find: 'Math.min(4,Math.floor(rng()*5))', put: 'Math.min(5,Math.floor(rng()*6))', test: 'the fruit shown next is the one you get, after a moment, and only the five smallest ever come' },
    { name: 'the aim goes on past the glass', find: 'return Math.max(r,Math.min(CW-r,x))}', put: 'return x}', test: 'the arrow keys aim as far as the glass, and Space drops' },
    { name: 'the aim goes on after the key is let go', find: "if(KB.is('right',c))held.delete('r');", put: '', test: 'the arrow keys aim as far as the glass, and Space drops' },
    { name: 'merges are not counted', find: 'S.score+=SCORES[k+1];S.merges++;', put: 'S.score+=SCORES[k+1];', test: 'the end card names the biggest fruit and counts the merges, of that jar only' },
    { name: 'the biggest of the jar before stays', find: 'S.firstMelon=false;S.maxStage=0;', put: 'S.firstMelon=false;', test: 'the end card names the biggest fruit and counts the merges, of that jar only' },
    { name: 'time over the line adds up', find: 'else b.overT=0;', put: '', test: 'a pile that sinks under the red line in time goes on, and the time starts again' },
    { name: 'a merge pays for the fruit it took', find: 'S.score+=SCORES[k+1];', put: 'S.score+=SCORES[k];', test: 'a merge pays what the help says for the fruit it makes, all the way up' },
    { name: 'only the first merge of a chain pays', find: 'S.score+=SCORES[k+1];', put: 'if(chain<2)S.score+=SCORES[k+1];', test: 'a merge pays what the help says for the fruit it makes, all the way up' },
    { name: 'Restart does not ask', find: "$('confirmScore').textContent=G.sim.score;\n  pauseWith('confirm');", put: 'newGame();', test: 'Restart asks before it empties a jar with something in it, and Keep playing goes on with the same one' },
    { name: 'Keep playing starts over', find: "btn('confirmNo',()=>{if(G.state==='paused')resume()});", put: "btn('confirmNo',()=>{if(G.state==='paused')newGame()});", test: 'Restart asks before it empties a jar with something in it, and Keep playing goes on with the same one' },
    { name: 'fruit fall beside the mouse', find: 'return(cx-r.left-L.ox)/L.s', put: 'return(cx-r.left)/L.s', test: 'a fruit falls where the mouse is, and however full the jar no fruit leaves it or sinks into another' },
    { name: 'fruit sink into each other', find: 'doMerges();\n    solve();', put: 'doMerges();', test: 'a fruit falls where the mouse is, and however full the jar no fruit leaves it or sinks into another' },
    { name: 'the best of another tab is not looked at', find: 'if(kept>G.best)G.best=kept;', put: '', test: 'a better best from another tab is never written over' },
    { name: 'closing the help ends the pause', find: "if(G.prevOverlay==='pause')$('ovPause').hidden=false;else resume()", put: 'resume()', test: 'the help holds the game and brings you back to where you were' },
    { name: 'the game stays shut after the help', find: "if(G.prevOverlay==='pause')$('ovPause').hidden=false;else resume()", put: "$('ovPause').hidden=false", test: 'the help holds the game and brings you back to where you were' },
  ],
};
