// Tower Defense (the first map, Meadow Bend: the road runs down column 4 from row 2 to row 8)
const tile = (t, gx, gz) => t.eval(([x, z]) => { const v = new THREE.Vector3(__lh.wx(x), 0, __lh.wz(z)).project(__lh.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, [gx, gz]);
const tapTile = async (t, gx, gz) => { const [x, y] = await tile(t, gx, gz); await t.tapAt(x, y); await t.run(120); };
const build = async (t, k, gx, gz) => { await t.press(`#buildRow [data-k=${k}]`); await t.run(100); await tapTile(t, gx, gz); if (t.touch) await tapTile(t, gx, gz); };
const solo = async t => { await t.press('#soloBtn'); await t.run(400); }, S = (t, f) => t.eval(f), money = t => t.eval(() => Math.floor(__lh.S.money.get('me')));
// only this one of the Gloom is left in the wave, this far (in metres) from the lantern
const last = (t, k, left) => t.eval(([k, left]) => { const S = __lh.S, e = [...S.en.values()][0]; S.si = S.queue.length; S.en.clear(); e.k = k; e.d = __lh.G.W.paths[0].len - left; S.en.set(e.id, e); }, [k, left]);
const lose = async t => { if (await S(t, () => __lh.S.ph === 'build')) await t.press('#bSend'); await t.needs(() => __lh.S.en.size > 0, 4000, 'no Gloom came'); await S(t, () => { __lh.S.lives = 1; }); await last(t, 'grub', 1); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'the last life was lost and the game went on'); };

export default {
  ready: () => window.__lh,
  start: solo,
  playing: () => __lh.G.mode === 'solo' && !__lh.G.paused && /build|wave/.test(__lh.S.ph), now: () => { const S = __lh.S, e = [...S.en.values()][0]; return [S.w, S.wt.toFixed(2), S.bl.toFixed(2), e ? e.d.toFixed(2) : 0, S.towers.size]; },
  play: async t => { await build(t, 'bolt', 5, 5); await t.press('#bSend'); await t.run(3500); },
  pause: t => (t.touch ? t.press('#bMenu') : t.key('Escape')), paused: () => __lh.G.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#pResume'),
  more: t => t.run(900),
  restart: async t => { await lose(t); await t.fits('the end'); await t.press('#eMain'); },
  fresh: () => __lh.S.w === 0 && __lh.S.towers.size === 0 && __lh.S.lives === 20 && Math.floor(__lh.S.money.get('me')) === 620,
  // the first wave held (all but the start of it taken away: it is a long one)
  toSave: async t => { await build(t, 'bolt', 5, 5); await t.press('#bSend'); await t.needs(() => __lh.S.en.size > 0, 4000, 'no Gloom came'); await S(t, () => { const S = __lh.S; S.si = S.queue.length; S.en.clear(); }); await t.needs(() => __lh.S.cw === 1, 3000, 'the first wave never ended'); },
  saves: ['lanternhold:best:meadow:1'], saved: () => localStorage['lanternhold:best:meadow:1'],

  rules: {
    'towers cost gold, stand on grass, and earn it back': async t => {
      await solo(t); t.same(await money(t), 620, 'gold at the start on Normal'); await build(t, 'bolt', 4, 5); t.same(await S(t, () => __lh.S.towers.size), 0, 'towers on the road'); await t.key('Escape'); await build(t, 'bolt', 5, 5); t.same([await S(t, () => __lh.S.towers.size), await money(t)], [1, 530], 'towers, and gold after a Bolt Spire for 90');
      await t.press('#bSend'); await t.needs(() => __lh.S.kills >= 2, 30000, 'the tower never got two of the first wave'); const [k, m, lives] = await S(t, () => [__lh.S.kills, __lh.S.money.get('me'), __lh.S.lives]); t.same([m, lives], [530 + 5 * k, 20], `gold and lives after ${k} Gloomlings at 5 each`);
    },
    'an upgrade costs its price and selling gives back 70%': { sizes: ['computer', 'phone'], test: async t => {
      await solo(t); await build(t, 'bolt', 5, 5); await tapTile(t, 5, 5); await t.press('#bUp'); t.same([await money(t), await S(t, () => [...__lh.S.towers.values()][0].lv)], [450, 2], 'gold and level after upgrading for 80'); await t.run(300); const back = +(await t.text('#bSellC')).replace(/\D/g, ''); t.same(back, 119, 'the price on the sell button, 70% of 170'); await t.press('#bSell'); t.same([await money(t), await S(t, () => __lh.S.towers.size)], [450 + back, 0], 'gold and towers after selling');
    } },
    'Gloom at the lantern cost lives, and the last one ends it': async t => {
      await solo(t); await t.press('#bSend'); await t.needs(() => __lh.S.en.size > 0, 4000, 'no Gloom came'); await S(t, () => { __lh.S.queue.push(...Array(3).fill({ k: 'grub', t: 99, p: 0 })); }); await S(t, () => { const e = [...__lh.S.en.values()][0]; e.d = __lh.G.W.paths[0].len - 1; }); await t.run(800); t.same([await S(t, () => __lh.S.lives), await t.text('#hLives')], [19, '19'], 'lives after one Gloomling got through');
      await t.needs(() => __lh.S.en.size > 0, 4000, 'no more Gloom came'); await S(t, () => { const e = [...__lh.S.en.values()][0]; e.k = 'shell'; e.d = __lh.G.W.paths[0].len - 1; }); await t.run(1200); t.same(await S(t, () => __lh.S.lives), 17, 'lives after a Shellback (2) got through');
      await lose(t); t.same(await t.text('#endH'), 'The lantern went out', 'the end'); await t.press('#eMain'); await t.run(300); t.same([await S(t, () => __lh.S.lives), await money(t)], [20, 620], 'lives and gold in the next game');
    },
    'the thirtieth wave wins, and you can go on': async t => {
      await solo(t); await build(t, 'bolt', 17, 8); await S(t, () => { __lh.S.w = __lh.S.cw = 29; }); await t.press('#bSend'); await t.needs(() => __lh.S.en.size > 0, 4000, 'no Gloom came'); await last(t, 'grub', 4); await S(t, () => { [...__lh.S.en.values()][0].hp = 5; }); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'wave 30 was held and nothing happened');
      t.same([await t.text('#endH'), await S(t, () => localStorage['lanternhold:best:meadow:1'])], ['The lantern held!', '30'], 'the end, and the best saved'); await t.press('#eMain'); await t.run(300); t.same(await S(t, () => [__lh.S.ph, __lh.S.endless, __lh.S.towers.size]), ['build', 1, 1], 'after Keep going'); await t.load(true); t.check(/30/.test(await t.text('#bestLine')), `the best on the menu says “${await t.text('#bestLine')}”`);
    },
  },
  online: {
    join: async (t, room, seat, both) => { await t.page.fill('#name', 'tester' + seat); await t.press('#friendsBtn'); await t.page.fill('#room', room); await t.press('#joinBtn'); await t.needs(() => __lh.Net.room && !document.querySelector('#lobby').hidden, 12000, 'could not get into the room'); },
    players: () => 1 + [...__lh.Net.others.keys()].filter(k => __lh.Net.live(k)).length,
    then: async (a, b, both) => {
      await a.press('#lobStart'); a.need(await both(4000, () => b.eval(() => __lh.S && __lh.S.ph === 'build')), 'the second player did not get into the game the first one started'); await both(600); a.same(await money2(b), 310, 'the second player’s share of the gold'); await build(b, 'bolt', 5, 5);
      a.need(await both(4000, () => a.eval(() => [...__lh.S.towers.values()].some(t => t.gx === 5 && t.gz === 5))), 'a tower one player built never showed up for the other'); await both(600); a.same(await money2(b), 220, 'the second player’s gold after building');
    },
  },
  breaks: [
    { name: 'towers are free', find: 'S.money.set(uid,money-D.c);', put: '', test: 'towers cost gold, stand on grass, and earn it back' },
    { name: 'kills give nothing', find: 'income(S,E.b*DIFFS[S.df].bnt);', put: '', test: 'towers cost gold, stand on grass, and earn it back' },
    { name: 'towers can stand on the road', find: '||!G.W||G.W.grid[gz*GW+gx])', put: '||!G.W)', test: 'towers cost gold, stand on grass, and earn it back' },
    { name: 'selling gives everything back', find: 'const SELL=7;', put: 'const SELL=10;', test: 'an upgrade costs its price and selling gives back 70%' },
    { name: 'a sold tower pays one gold too little', find: 't.spent*SELL/10', put: 't.spent*(SELL/10)', test: 'an upgrade costs its price and selling gives back 70%' },
    { name: 'every one of the Gloom costs one life', find: 'S.lives=Math.max(0,S.lives-E.lv);', put: 'S.lives=Math.max(0,S.lives-1);', test: 'Gloom at the lantern cost lives, and the last one ends it' },
    { name: 'nobody ever wins', find: "else if(S.w===CAMPAIGN&&!S.endless){S.ph='won';sfx('win')}", put: '', test: 'the thirtieth wave wins, and you can go on' },
    { name: 'the best is not kept', find: 'store.set(k,S.cw)', put: '0' },
    { name: 'the pause does not stop the Gloom', find: 'if(!G.paused){G.acc', put: 'if(true){G.acc' },
    { name: 'the host never hears the others', find: 'function takeActs(uid,s){', put: 'function takeActs(uid,s){return;', test: 'online' },
  ],
};
const money2 = t => t.eval(() => Math.floor(__lh.S.money.get(__lh.Net.uid)));
