// Starhop: one tap flings the ship from planet to planet. Its own script has no hook, but G (the game), W (the planets), P (the ship) and run can be read
const tap = async t => { if (t.touch) await t.page.touchscreen.tap(195, 400); else await t.page.keyboard.press('Space'); await t.run(17); };
// waits for the moment to launch: 'perfect' straight at the next planet (or at the one this many further on), 'plain' past its middle, 'away' into space
const hop = async (t, how = 'perfect', over = 0) => {
  await t.needs(([how, over]) => { const n = W.nodes[W.cur + 1 + over]; if (P.state !== 'orbit' || Math.abs(P.R - W.nodes[W.cur].orbitR) > 3) return false; const tx = -Math.sin(P.a) * P.dir, ty = Math.cos(P.a) * P.dir, dx = n.x - P.x, dy = n.y - P.y, f = (tx * dx + ty * dy) / Math.hypot(dx, dy), b = Math.abs(tx * dy - ty * dx); return how === 'away' ? ty > 0.9 : f > 0 && (how === 'perfect' ? b < n.r * 0.6 : b > n.r + 5 && b < n.capR - 6); }, 9000, `no moment came to launch (${how})`, [how, over]);
  const n = await t.eval(() => W.cur); await tap(t); await t.needs(([n, how]) => (how === 'away' ? G.state === 'over' : W.cur > n || G.state !== 'play'), 4000, how === 'away' ? 'drifting off into space did not end the run' : 'the ship never landed', [n, how]);
};
const saved = o => ({ flags: { 'starhop.save.v1': JSON.stringify({ hintRuns: 2, ...o }) } }), away = t => hop(t, 'away');
// missions that are nowhere near done, so that they pay nothing in between
const FAR = [{ id: 'runs', tier: 5, target: 60, reward: 70, from: 0 }, { id: 'perf', tier: 5, target: 450, reward: 70, from: 0 }, { id: 'zone', tier: 5, target: 6, reward: 70, from: 0 }];
// one shard on the way round this planet, and no others
const shard = t => t.eval(() => { const n = W.nodes[W.cur]; W.shards.length = 0; W.shards.push({ x: n.x + n.orbitR, y: n.y, got: false, t: 0 }); });

export default {
  ready: () => typeof G === 'object' && !document.querySelector('#menu').hidden,
  start: t => t.press('#btnPlay'), playing: () => G.state === 'play', now: () => [run && run.score, P.x.toFixed(1), P.y.toFixed(1)],
  play: async t => { await hop(t); await hop(t); t.check(+await t.text('#score') === 5, 'two perfect landings should be 2 and 3 points, it says ' + await t.text('#score')); },
  pause: t => (t.touch ? t.press('#btnPause') : t.key('Escape')), paused: () => G.state === 'paused' && !document.querySelector('#paused').hidden, resume: t => t.press('#btnResume'),
  more: async t => { await hop(t); await hop(t); },
  restart: async t => { await away(t); await t.fits('the end'); await t.run(500); if (t.touch) await t.press('#btnRetry'); else await t.key(' '); }, fresh: () => G.state === 'play' && run.score === 0 && document.querySelector('#score').textContent === '0',
  toSave: async t => { await hop(t); await t.press('#btnPause'); await t.press('#btnQuit'); },
  saves: ['starhop.save.v1'], saved: () => ['#mBest', '#mDaily', '#mShards', '#mMissions'].map(s => document.querySelector(s).textContent),

  rules: {
    'a landing is a point, and perfect ones in a row are worth more and more': async t => {
      await t.press('#btnPlay'); const seen = []; for (const how of ['plain', 'perfect', 'perfect', 'plain']) { await hop(t, how); seen.push([await t.text('#score'), await t.text('#combo')]); } t.same(seen, [['1', ''], ['3', ''], ['6', 'Perfect streak ×2'], ['7', '']], 'points and streak after a plain landing, two perfect ones and a plain one');
    },
    'drifting off ends the run, and once 30 shards buy it back': { spec: saved({ shards: 40, best: 2, missions: [{ id: 'runs', tier: 5, target: 60, reward: 70, from: 0 }, { id: 'perf', tier: 5, target: 450, reward: 70, from: 0 }, { id: 'zone', tier: 5, target: 6, reward: 70, from: 0 }] }), test: async t => {
      await t.eval(() => { genNode = (g => i => { const n = g(i); W.shards.length = 0; return n; })(genNode); }); await t.press('#btnPlay'); for (let i = 0; i < 3; i++) await hop(t); await away(t); t.same(['Lost in space', '9', 'New best'], [await t.text('#oCause'), await t.text('#oScore'), await t.text('#oBest')], 'the end after three perfect landings');
      await t.press('#btnRevive'); t.same([await t.eval(() => G.state), await t.text('#score'), await t.text('#hudShards')], ['play', '9', '10'], 'going on for 30 of 40 shards'); await t.run(300); await hop(t, 'plain'); await away(t); t.same([await t.text('#oScore'), await t.seen('#btnRevive')], ['10', false], 'the second end: points, and no second time'); await t.press('#btnMenu'); await t.load(true); t.same([await t.text('#mBest'), await t.text('#mShards')], ['10', '10'], 'best and shards after opening the game again');
    } },
    'flying into a mine ends the run': async t => {
      await t.press('#btnPlay'); await hop(t); await t.eval(() => { const n = W.nodes[2]; n.mineR = n.capR + 14; n.mineSpeed = 0.5; n.mines = Array.from({ length: 30 }, (_, i) => ({ a: i * Math.PI / 15 })); }); await hop(t); await t.needs(() => G.state === 'over', 3000, 'it goes on after a mine'); t.same([await t.text('#oCause'), await t.text('#oScore')], ['Hit a mine', '2'], 'the end');
    },
    'the daily run is the same planets every time, with its own best': async t => {
      const map = () => t.eval(() => W.nodes.slice(0, 8).map(n => [Math.round(n.bx), Math.round(n.y), n.type])); await t.press('#btnDaily'); const a = await map(); for (let i = 0; i < 3; i++) await hop(t); await away(t); t.same([await t.text('#oBest'), await t.seen('#btnRevive')], ['New best', false], 'the end of a daily run');
      await t.press('#btnMenu'); t.same([await t.text('#mDaily'), await t.text('#mBest')], ['9', '0'], 'the daily best and the best of normal runs'); await t.load(true); await t.press('#btnPlay'); t.check(JSON.stringify(await map()) !== JSON.stringify(a), 'a normal run has the planets of the daily run'); await t.press('#btnPause'); await t.press('#btnQuit'); await t.press('#btnDaily'); t.same(await map(), a, 'the planets of the second daily run');
    },
    'a mission pays once, and a harder one takes its place': { spec: saved({ shards: 5, missions: [{ id: 'streak', tier: 0, target: 2, reward: 20, from: 0 }, { id: 'runs', tier: 5, target: 60, reward: 70, from: 0 }, { id: 'zone', tier: 5, target: 6, reward: 70, from: 0 }] }), test: async t => {
      await t.eval(() => { genNode = (g => i => { const n = g(i); W.shards.length = 0; return n; })(genNode); }); await t.press('#btnPlay'); for (let i = 0; i < 3; i++) await hop(t); t.same(await t.text('#hudShards'), '25', 'shards after a streak of three with “Land 2 perfects in a row” on'); await t.press('#btnPause'); await t.press('#btnQuit');
      const m = await t.eval(() => save.missions.find(m => m.id === 'streak')); t.check(!m || (m.target === 3 && m.reward === 30), 'the next one of its kind should be 3 in a row for 30: ' + JSON.stringify(m)); t.same([await t.eval(() => document.querySelectorAll('#mMissions li:not(.done)').length), await t.eval(() => save.tiers.streak)], [3, 1], 'missions still to do, and how far this kind has come');
    } },
    'flying past a planet to the one behind it is worth three more': async t => {
      await t.press('#btnPlay'); await t.eval(() => { const [, a, b] = W.nodes; a.x = a.bx = b.x > 200 ? 40 : 360; }); await hop(t, 'perfect', 1); t.same([await t.eval(() => W.cur), await t.text('#score')], [2, '5'], 'the planet and the points after a perfect landing on the second planet'); await hop(t, 'plain'); t.same([await t.eval(() => W.cur), await t.text('#score')], [3, '6'], 'the planet and the points after a plain landing on the next one');
    },
    'shards on your way are yours, and the end counts them with the hops, the perfects and the best streak': { spec: saved({ shards: 5, best: 50, missions: FAR }), test: async t => {
      await t.eval(() => { genNode = (g => i => { const n = g(i); W.shards.length = 0; return n; })(genNode); }); await t.press('#btnPlay'); const get = async n => { await shard(t); await t.needs(n => +document.querySelector('#hudShards').textContent === n, 5000, `the ship went round through a shard, and there are not ${n} of them`, n); };
      await get(6); await hop(t); await hop(t); await get(7); await hop(t, 'plain'); await hop(t); await away(t); t.same(await t.eval(() => [document.querySelector('#oScore'), ...document.querySelectorAll('#oMini b')].map(b => +b.textContent)), [8, 4, 3, 2, 2], 'points, hops, perfects, best streak and shards at the end');
      t.same([await t.eval(() => /\d+/.exec(document.querySelector('#oBest').textContent)?.[0]), await t.eval(() => document.querySelector('#btnRevive').disabled)], ['50', true], 'the best after a worse run, and whether going on is out of reach with 7 shards'); await t.load(true); t.same([await t.text('#mShards'), await t.text('#mBest')], ['7', '50'], 'shards and best after opening the game again');
    } },
    'the hangar sells every ship, takes the price once, and a ship that is yours stays on': { spec: saved({ shards: 0, owned: ['comet', 'mint'], missions: FAR }), test: async t => {
      const on = () => t.eval(() => [save.skin, [...document.querySelectorAll('#skins .eq')].map(b => b.dataset.id)]), dear = await t.eval(() => SKINS.reduce((a, b) => (b.cost > a.cost ? b : a)).id); await t.press('#btnHangar'); t.same(await on(), ['comet', ['comet']], 'the ship you start with'); await t.press('#skins [data-id=mint]'); t.same(await on(), ['mint', ['mint']], 'the ship after choosing one of yours'); t.same(await t.eval(() => document.querySelectorAll('#skins .skin').length), await t.eval(() => SKINS.length), 'the ships shown'); await t.press(`#skins [data-id=${dear}]`); t.same(await on(), ['mint', ['mint']], 'the ship after trying for the dearest one, which is not yours'); const cost = await t.eval(id => SKINS.find(k => k.id === id).cost, dear); await t.eval(n => { save.shards = n; }, cost); await t.press(`#skins [data-id=${dear}]`); t.same([await t.eval(() => save.shards), ...await on()], [0, dear, [dear]], 'shards left and the ship after buying the dearest one'); await t.press('#skins [data-id=mint]');
      await t.load(true); await t.press('#btnHangar'); t.same(await on(), ['mint', ['mint']], 'the ship after opening the game again'); await t.press('#btnHangarBack'); await t.press('#btnPlay'); await hop(t); t.same(await t.eval(() => save.skin), 'mint', 'the ship you fly');
    } },
    'a new best is kept when you close the page in the middle of a run': { spec: saved({ best: 2, missions: FAR }), test: async t => {
      await t.press('#btnPlay'); for (let i = 0; i < 3; i++) await hop(t); const n = await t.text('#score'); t.same([n, await t.eval(() => run.newBest)], ['9', true], 'the points after three perfect landings, and whether it said that is a new best'); await t.press('#btnPause'); await t.load(true); t.check(await t.text('#mBest') === n, `the page was closed in the pause at ${n} points, and the best on the menu is ${await t.text('#mBest')}`);
    } },
    'a paused run in an old tab leaves alone what another tab has done since': { spec: saved({ best: 2, shards: 5, missions: FAR }), test: async t => {
      await t.press('#btnPlay'); for (let i = 0; i < 3; i++) await hop(t); const up = await t.eval(() => (save.shards += 4) - 5); await t.press('#btnPause'); await t.eval(() => { const s = JSON.parse(localStorage['starhop.save.v1']); s.best = 80; s.shards = 35; s.owned.push('ember'); localStorage['starhop.save.v1'] = JSON.stringify(s); }); await t.load(true); t.same(await t.eval(() => [save.best, save.shards, save.owned.length]), [80, 35 + up, 2], `best, shards (35, and the ${up} picked up here) and ships after the old tab was closed`);
    } },
  },
  breaks: [
    { name: 'the hangar shop is shut', find: 'const SHOP_OPEN = true;', put: 'const SHOP_OPEN = false;', test: 'the hangar sells every ship, takes the price once, and a ship that is yours stays on' },
    { name: 'a ship costs nothing', find: 'save.shards -= k.cost; ', put: '', test: 'the hangar sells every ship, takes the price once, and a ship that is yours stays on' },
    { name: 'an old tab writes its whole save over a newer one', find: 'if (JSON.stringify(o) !== was) localStorage.setItem(SAVE_KEY, JSON.stringify(o));', put: 'persist();', test: 'a paused run in an old tab leaves alone what another tab has done since' },
    { name: 'what a left run picked up is lost', find: '+ save[k] - kept[k];', put: ';', test: 'a paused run in an old tab leaves alone what another tab has done since' },
    { name: 'closing the page loses the best', find: "addEventListener('pagehide', keepRun);", put: '', test: 'a new best is kept when you close the page in the middle of a run' },
    { name: 'every landing is a plain one', find: 'const perfect = b <= n.r + 1.5;', put: 'const perfect = false;', test: 'a landing is a point, and perfect ones in a row are worth more and more' },
    { name: 'it can be bought back again and again', find: 'run.revived = true;', put: '', test: 'drifting off ends the run, and once 30 shards buy it back' },
    { name: 'the best is not saved', find: "save.best = Math.max(save.best, run.score); save.bestNode", put: 'save.bestNode', test: 'drifting off ends the run, and once 30 shards buy it back' },
    { name: 'mines do nothing', find: "die('mine'); return;", put: '', test: 'flying into a mine ends the run' },
    { name: 'the daily run is different every time', find: "mode === 'daily' ? hashStr('starhop:' + save.daily.date) :", put: '', test: 'the daily run is the same planets every time, with its own best' },
    { name: 'missions pay nothing', find: 'm.done = true; save.shards += m.reward;', put: 'm.done = true;', test: 'a mission pays once, and a harder one takes its place' },
    { name: 'a planet left out gives nothing', find: ' + skipped * 3;', put: ';', test: 'flying past a planet to the one behind it is worth three more' },
    { name: 'only the next planet catches the ship', find: 'const n = W.nodes[k], dx = P.x - n.x, dy = P.y - n.y;', put: 'if (k > W.cur + 1) break; const n = W.nodes[k], dx = P.x - n.x, dy = P.y - n.y;', test: 'flying past a planet to the one behind it is worth three more' },
    { name: 'shards only count for the run', find: 'run.shards++; save.shards++;', put: 'run.shards++;', test: 'shards on your way are yours, and the end counts them with the hops, the perfects and the best streak' },
    { name: 'the best streak is only the last one', find: 'run.maxCombo = Math.max(run.maxCombo, run.combo);', put: 'run.maxCombo = run.combo;', test: 'shards on your way are yours, and the end counts them with the hops, the perfects and the best streak' },
    { name: 'every ship can be had', find: 'if (save.owned.includes(k.id)) { save.skin = k.id;', put: 'if (true) { save.skin = k.id;', test: 'the hangar sells every ship, takes the price once, and a ship that is yours stays on' },
    { name: 'the ship is not kept', find: 'persist(); renderHangar();', put: 'renderHangar();', test: 'the hangar sells every ship, takes the price once, and a ship that is yours stays on' },
    { name: 'taps on the screen do nothing', find: "cv.addEventListener('pointerdown', e => { e.preventDefault(); onTap(); });", put: '', size: 'phone' },
    { name: 'the pause does not stop it', find: "if (G.state !== 'paused' && G.state !== 'hangar') update(dt);", put: "if (G.state === 'paused') { G.state = 'play'; update(dt); G.state = 'paused'; } else update(dt);" },
  ],
};
