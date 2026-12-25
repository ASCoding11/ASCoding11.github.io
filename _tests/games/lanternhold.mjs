// Tower Defense (the first map, Meadow Bend: the road runs down column 4 from row 2 to row 8)
const tile = (t, gx, gz) => t.eval(([x, z]) => { const v = new THREE.Vector3(__lh.wx(x), 0, __lh.wz(z)).project(__lh.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, [gx, gz]);
const tapTile = async (t, gx, gz) => { const [x, y] = await tile(t, gx, gz); await t.tapAt(x, y); await t.run(120); };
const build = async (t, k, gx, gz) => { await t.press(`#buildRow [data-k=${k}]`); await t.run(100); await tapTile(t, gx, gz); if (t.touch) await tapTile(t, gx, gz); };
const solo = async t => { await t.press('#soloBtn'); await t.run(400); }, S = (t, f) => t.eval(f), money = t => t.eval(() => Math.floor(__lh.S.money.get('me')));
// only this one of the Gloom is left in the wave, this far (in metres) from the lantern
const last = (t, k, left) => t.eval(([k, left]) => { const S = __lh.S, e = [...S.en.values()][0]; S.si = S.queue.length; S.en.clear(); e.k = k; e.d = __lh.G.W.paths[0].len - left; S.en.set(e.id, e); }, [k, left]);
// a wave on its way with nothing more to come; only these in it, [what, how far along (metres), health]; and who shot at whom while `ms` go by: ['bolt 0', …], by their place in that list
const wave = async t => { await t.press('#bSend'); await t.needs(() => __lh.S.en.size > 0, 4000, 'no Gloom came'); await S(t, () => { const S = __lh.S; S.si = S.queue.length; }); };
const only = (t, list) => t.eval(list => { const S = __lh.S, e0 = [...S.en.values()][0]; S.en.clear(); S.shots.length = 0; S.pend.length = 0; list.forEach(([k, d, hp], i) => { const e = { ...e0, id: ++S.nid, k, d, hp, mx: hp, p: __lh.EN[k].fly ? __lh.G.W.np : 0, slowF: 0, slowT: 0, no: i }; S.en.set(e.id, e); }); }, list);
const shots = async (t, ms) => { await t.run(ms); return t.eval(() => { const S = __lh.S, l = S.shots.flatMap(s => s.slice(2).map(id => (S.towers.get(s[1]) || {}).k + ' ' + (S.en.get(id) || {}).no)); return [...new Set(l)].sort(); }); };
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
    'a wave you hold pays gold, and so does sending the next one before its time': async t => {
      await solo(t); await wave(t); const a = await money(t); await S(t, () => __lh.S.en.clear()); await t.needs(() => __lh.S.cw === 1, 3000, 'the wave was held and nothing happened'); const b = await money(t); t.check(b > a, `gold before and after a wave held: ${a}, ${b}`); await t.run(2000); const left = await S(t, () => __lh.S.bl); t.check(left > 3, 'seconds until the next wave: ' + left);
      await t.press('#bSend'); await t.run(100); const c = await money(t); t.same([await S(t, () => __lh.S.w), Math.abs(c - b - 2 * left) <= 2], [2, true], `the wave now, and whether ${c - b} gold is two for each of the ${left.toFixed(1)} seconds left`);
      await t.needs(() => __lh.S.en.size > 0, 4000, 'no Gloom came'); await S(t, () => { const S = __lh.S; S.si = S.queue.length; S.en.clear(); }); await t.needs(() => __lh.S.cw === 2, 3000, 'the second wave was held and nothing happened'); const d = await money(t); await t.needs(() => __lh.S.w === 3, 25000, 'the third wave never came by itself'); t.same(await money(t), d, 'gold after waiting for the next wave');
    },
    'Hard on another road gives you less, and has a best of its own, and the menu remembers what you picked': async t => {
      const pick = async (map, diff) => { await t.press(`#maps button:nth-child(${map})`); await t.press(`#diffSeg button:nth-child(${diff})`); await t.run(200); }, best = () => S(t, () => +(document.querySelector('#bestLine').textContent.match(/\d+/) || [0])[0]), game = async () => { await solo(t); await wave(t); return S(t, () => [__lh.S.lives, __lh.S.money.get('me'), [...__lh.S.en.values()][0].mx, __lh.G.W.paths.length]); }, quit = async () => { await t.key('Escape'); await t.press('#pQuit'); await t.run(300); };
      const a = await game(); await quit(); await pick(2, 3); const b = await game(); t.check(b[0] < a[0] && b[1] < a[1] && b[2] > a[2] && b[3] > a[3], `lives, gold, a Gloomling's health and roads: ${a} on Normal, ${b} on Hard with two roads`); await S(t, () => __lh.S.en.clear()); await t.needs(() => __lh.S.cw === 1, 3000, 'the wave was held and nothing happened'); await t.run(300); await quit();
      t.same(await best(), 1, 'your best on Hard'); await pick(2, 2); t.same(await best(), 0, 'your best on the same map on Normal'); await pick(1, 3); t.same(await best(), 0, 'your best on Hard on the first map'); await pick(2, 3); await t.load(true); t.same([await best(), await S(t, () => ['#maps', '#diffSeg'].map(q => [...document.querySelector(q).children].findIndex(b => b.classList.contains('on')) + 1))], [1, [2, 3]], 'the best, and the map and difficulty picked, when the game is opened again');
    },
    'a Thumper hits only what walks, a Sky Lance only what flies, and a Frost Bell slows them down': async t => {
      await solo(t); await build(t, 'cannon', 5, 5); await build(t, 'lance', 3, 5); await S(t, () => { __lh.S.money.set('me', 500); }); await wave(t); const tough = 9000, hp = () => S(t, () => [...__lh.S.en.values()].map(e => e.hp));
      await only(t, [['grub', 13, tough]]); t.same(await shots(t, 2500), ['cannon 0'], 'who shot at a Gloomling'); t.check((await hp())[0] < tough, 'the Thumper did it no harm'); await only(t, [['moth', 6, tough]]); t.same(await shots(t, 2500), ['lance 0'], 'who shot at a Duskmoth'); t.check((await hp())[0] < tough, 'the Sky Lance did it no harm');
      const far = async () => { await only(t, [['grub', 13, tough]]); const d = () => S(t, () => [...__lh.S.en.values()][0].d); await t.run(1200); const a = await d(); await t.run(1500); return await d() - a; }, free = await far(); await build(t, 'frost', 5, 4); await t.run(500); const slow = await far(); t.check(slow < free * 0.8, `a Gloomling walked ${free.toFixed(2)} m, and ${slow.toFixed(2)} m past a Frost Bell`);
    },
    'Target says which of the Gloom a tower shoots at': async t => {
      await solo(t); await build(t, 'bolt', 5, 5); await wave(t); await tapTile(t, 5, 5); const who = async () => { await only(t, [['grub', 19, 3000], ['grub', 12.5, 3000], ['grub', 14, 9000], ['grub', 16, 3000]]); const l = await shots(t, 700); return [await t.text('#bModeT'), l]; }, got = [await who()]; for (let i = 0; i < 3; i++) { await t.press('#bMode'); got.push(await who()); }
      t.same(got, [['First', ['bolt 0']], ['Last', ['bolt 1']], ['Strong', ['bolt 2']], ['Close', ['bolt 3']]], 'whom it shot at: 0 is the furthest along, 1 the last, 2 the toughest, 3 the nearest');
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
    { name: 'a wave held pays nothing', find: 'S.cw=S.w;income(S,25+5*S.w);', put: 'S.cw=S.w;', test: 'a wave you hold pays gold, and so does sending the next one before its time' },
    { name: 'sending a wave early pays nothing', find: 'if(bonus)income(S,bonus);', put: '', test: 'a wave you hold pays gold, and so does sending the next one before its time' },
    { name: 'every difficulty has the lives of Normal', find: 'lives:attract?999:D.lives', put: 'lives:attract?999:20', test: 'Hard on another road gives you less, and has a best of its own, and the menu remembers what you picked' },
    { name: 'one best for all difficulties', find: "return 'best:'+MAPS[m].id+':'+d}", put: "return 'best:'+MAPS[m].id}", test: 'Hard on another road gives you less, and has a best of its own, and the menu remembers what you picked' },
    { name: 'the map you picked is not kept', find: "store.set('map',i);", put: '', test: 'Hard on another road gives you less, and has a best of its own, and the menu remembers what you picked' },
    { name: 'a Thumper hits what flies', find: '(D.air===0&&!f)', put: '(D.air===0)', test: 'a Thumper hits only what walks, a Sky Lance only what flies, and a Frost Bell slows them down' },
    { name: 'a Frost Bell slows nothing', find: 'e.d+=E.spd*(1-e.slowF)*dt;', put: 'e.d+=E.spd*dt;', test: 'a Thumper hits only what walks, a Sky Lance only what flies, and a Frost Bell slows them down' },
    { name: 'Strong shoots at the first', find: 't.mode===2?e.hp:', put: 't.mode===2?-rem:', test: 'Target says which of the Gloom a tower shoots at' },
    { name: 'the best is not kept', find: 'store.set(k,S.cw)', put: '0' },
    { name: 'the pause does not stop the Gloom', find: 'if(!G.paused){G.acc', put: 'if(true){G.acc' },
    { name: 'the host never hears the others', find: 'function takeActs(uid,s){', put: 'function takeActs(uid,s){return;', test: 'online' },
  ],
};
const money2 = t => t.eval(() => Math.floor(__lh.S.money.get(__lh.Net.uid)));
