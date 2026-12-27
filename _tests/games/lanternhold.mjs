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
    'the speed button makes it all go twice and three times as fast, and then as before': async t => {
      await solo(t); await wave(t); const d = () => S(t, () => [...__lh.S.en.values()][0].d), walk = async () => { await only(t, [['grub', 10, 9000]]); await t.run(300); const a = await d(); await t.run(1000); return [(await t.text('#bSpeedT')).replace(/\D/g, ''), await d() - a]; };
      const got = [await walk()]; await t.press('#bSpeed'); got.push(await walk()); await t.key('f'); got.push(await walk()); await t.press('#bSpeed'); got.push(await walk()); t.same(got.map(g => g[0]), ['1', '2', '3', '1'], 'what the button says after each press'); const one = got[0][1]; t.check(one > 1, `a Gloomling walked ${one.toFixed(2)} m in a second`);
      t.same(got.map(g => Math.round(g[1] / one * 5) / 5), [1, 2, 3, 1], `how far a Gloomling walks in a second at each speed, against ${one.toFixed(2)} m at first`);
    },
    'a Splitblob falls apart into three, and a Mender heals those beside it': async t => {
      const all = () => S(t, () => [...__lh.S.en.values()].map(e => [e.k, e.hp])); await solo(t); await wave(t);
      // three that are hurt: one beside the Mender, one far behind it, and the Mender itself (nobody shoots yet)
      await only(t, [['mend', 38, 100], ['grub', 38.5, 100], ['grub', 12, 100]]); await S(t, () => { for (const e of __lh.S.en.values()) e.hp = 40; }); await t.run(2600); const [m, near, far] = (await all()).map(e => e[1]); t.check(near > 45 && near < 80, `one beside a Mender went from 40 to ${near} of 100 in two and a half seconds`); t.same([m, far], [40, 40], 'health of the Mender, and of one far away');
      await build(t, 'bolt', 5, 5); await only(t, [['blob', 13, 5], ['grub', 40, 9000]]); await t.needs(() => ![...__lh.S.en.values()].some(e => e.k === 'blob'), 3000, 'the tower never got the Splitblob'); t.same((await all()).map(e => e[0]).sort(), ['grub', 'mini', 'mini', 'mini'], 'who is on the road once the Splitblob is gone'); const at = await S(t, () => [...__lh.S.en.values()].filter(e => e.k === 'mini').map(e => e.d)); t.check(at.every(d => d > 11 && d < 16), 'the three came out at ' + at.map(d => d.toFixed(1)).join(', ') + ' m, and it fell apart at about 13');
    },
    'the wave box tells what is coming, and every tenth wave a boss that calls others, costs most of your lives and pays the most': async t => {
      const box = () => S(t, () => { const n = {}; for (const c of document.querySelectorAll('#wPrev .chip')) { if (c.classList.contains('boss')) n.boss = 1; for (const k in __lh.EN) if ((c.title || '').startsWith(__lh.EN[k].n)) n[k] = +c.textContent.replace(/\D/g, ''); } return n; }), comes = () => S(t, () => { const n = {}; for (const q of __lh.S.queue) n[q.k] = (n[q.k] || 0) + 1; return n; }), sorted = o => Object.keys(o).sort().map(k => k + ' ' + o[k]).join(', ');
      await solo(t); for (const w of [8, 10]) { await t.eval(w => { const S = __lh.S; S.en.clear(); S.ph = 'build'; S.w = S.cw = w - 1; }, w); await t.run(300); const says = sorted(await box()); await t.press('#bSend'); t.same(says, sorted(await comes()), `what the wave box said before wave ${w}`); t.same(/boss/.test(says), w === 10, `whether wave ${w} has a boss`); }
      await t.needs(() => [...__lh.S.en.values()].some(e => e.k === 'boss'), 9000, 'the boss never came'); await S(t, () => { const S = __lh.S; S.si = S.queue.length; }); const kinds = () => S(t, () => [...__lh.S.en.values()].map(e => e.k).sort());
      await only(t, [['boss', 10, 9e5]]); await t.run(4000); await t.run(2200); t.same(await kinds(), ['boss', 'skit', 'skit'], 'who is on the road when the boss has walked for six seconds');
      await S(t, () => { __lh.S.money.set('me', 620); }); await build(t, 'bolt', 5, 5); const paid = async k => { await only(t, [[k, 13, 1], ['grub', 1, 9000]]); const a = await money(t); await t.needs(() => __lh.S.en.size === 1, 3000, 'the tower never got it'); return await money(t) - a; }, grub = await paid('grub'), boss = await paid('boss'); t.check(boss > grub * 10, `gold for a boss: ${boss}, for a Gloomling: ${grub}`);
      await only(t, [['boss', 0, 9e5], ['grub', 1, 9000]]); await S(t, () => { const e = [...__lh.S.en.values()][0]; e.d = __lh.G.W.paths[0].len - 0.4; }); await t.run(1500); const lives = await S(t, () => __lh.S.lives); t.check(lives > 0 && lives <= 10, `${lives} of 20 lives left after the boss got through`);
    },
    'armour takes most of a small shot and nothing of a Sun Lens, and a Bolt Spire at the top shoots two at once': async t => {
      // what the first shot takes off this one
      const first = async k => { await only(t, [[k, 13, 9000]]); await t.needs(() => [...__lh.S.en.values()][0].hp < 9000, 4000, 'nobody shot at it'); return S(t, () => 9000 - [...__lh.S.en.values()][0].hp); }, level = () => S(t, () => [...__lh.S.towers.values()].at(-1).lv), two = async () => { await only(t, [['grub', 13, 9000], ['grub', 14, 9000]]); return shots(t, 1200); };
      await solo(t); await S(t, () => { __lh.S.money.set('me', 5000); }); await build(t, 'bolt', 5, 5); await wave(t); const a = await first('grub'), b = await first('shell'); t.check(b > 0 && b < a / 2, `a Bolt Spire took ${a} off a Gloomling and ${b} off a Shellback`); t.same(await two(), ['bolt 1'], 'whom a new Bolt Spire shoots at, with two in reach');
      await tapTile(t, 5, 5); await t.press('#bUp'); await t.run(200); await t.press('#bUp'); await t.run(200); t.same(await level(), 3, 'its level after two upgrades'); t.same([await two(), await S(t, () => document.querySelector('#bUp').disabled)], [['bolt 0', 'bolt 1'], true], 'whom it shoots at at the top level, and whether there is nothing more to buy'); await t.press('#bSell');
      await build(t, 'lens', 5, 5); const c = await first('grub'), d = await first('shell'); t.check(c > a, `a Sun Lens takes ${c}, a Bolt Spire ${a}`); t.same(d, c, 'what a Sun Lens takes off a Shellback, against a Gloomling');
    },
    'the end counts your waves and kills, and a worse game leaves your best alone': async t => {
      const end = () => S(t, () => [...document.querySelectorAll('#endStats b')].map(b => +b.textContent)), gone = async w => { await S(t, () => __lh.S.en.clear()); await t.needs(w => __lh.S.cw === w, 3000, `wave ${w} was held and nothing happened`, w); };
      await solo(t); await S(t, () => { __lh.S.w = __lh.S.cw = 5; }); await wave(t); await gone(6); await lose(t); t.same(await end(), [6, 0, 6], 'waves held, Gloom beaten and best after losing in wave 7'); await t.press('#eMain'); await t.run(300);
      await build(t, 'bolt', 5, 5); await wave(t); for (let i = 1; i <= 3; i++) { await only(t, [['grub', 13, 1], ['grub', 1, 9000]]); await t.needs(() => __lh.S.en.size === 1, 3000, 'the tower never got it'); } await gone(1); await lose(t); t.same(await end(), [1, 3, 6], 'waves held, Gloom beaten and best after a worse game'); await t.press('#eQuit'); await t.load(true); t.same(+((await t.text('#bestLine')).match(/\d+/) || [0])[0], 6, 'the best on the menu once the game is opened again');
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
    { name: 'the speed is only on the button', find: 'G.acc+=dt*(S.sp||1);', put: 'G.acc+=dt;', test: 'the speed button makes it all go twice and three times as fast, and then as before' },
    { name: 'there is no third speed', find: 'S.sp=S.sp>=3?1:S.sp+1;', put: 'S.sp=S.sp>=2?1:S.sp+1;', test: 'the speed button makes it all go twice and three times as fast, and then as before' },
    { name: 'a Splitblob just dies', find: 'if(E.split){', put: 'if(false){', test: 'a Splitblob falls apart into three, and a Mender heals those beside it' },
    { name: 'a Mender heals nobody', find: 'o.hp=Math.min(o.mx,o.hp+o.mx*.05)', put: 'o.hp=o.hp', test: 'a Splitblob falls apart into three, and a Mender heals those beside it' },
    { name: 'a Mender heals everybody', find: '&&(o.x-e.x)**2+(o.z-e.z)**2<9)o.hp=', put: ')o.hp=', test: 'a Splitblob falls apart into three, and a Mender heals those beside it' },
    { name: 'the wave box is one wave ahead', find: 'prev=waveSummary(nw,S.m);', put: 'prev=waveSummary(nw+1,S.m);', test: 'the wave box tells what is coming, and every tenth wave a boss that calls others, costs most of your lives and pays the most' },
    { name: 'the boss calls nobody', find: 'if(E.boss){e.st+=dt;', put: 'if(false){e.st+=dt;', test: 'the wave box tells what is coming, and every tenth wave a boss that calls others, costs most of your lives and pays the most' },
    { name: 'a boss that gets through costs one life', find: 'lv:15,boss:1', put: 'lv:1,boss:1', test: 'the wave box tells what is coming, and every tenth wave a boss that calls others, costs most of your lives and pays the most' },
    { name: 'armour does nothing', find: 'const eff=pierce?dm:Math.max(dm*.25,dm-EN[e.k].arm);', put: 'const eff=dm;', test: 'armour takes most of a small shot and nothing of a Sun Lens, and a Bolt Spire at the top shoots two at once' },
    { name: 'armour stops a Sun Lens', find: 'hurt(S,tg,L.dm,true)', put: 'hurt(S,tg,L.dm,false)', test: 'armour takes most of a small shot and nothing of a Sun Lens, and a Bolt Spire at the top shoots two at once' },
    { name: 'the top level shoots at one', find: 't2=t.lv>=3?', put: 't2=t.lv>3?', test: 'armour takes most of a small shot and nothing of a Sun Lens, and a Bolt Spire at the top shoots two at once' },
    { name: 'a worse game is the best', find: 'if(S.cw>(+store.get(k,0)||0))store.set(k,S.cw);', put: 'store.set(k,S.cw);', test: 'the end counts your waves and kills, and a worse game leaves your best alone' },
    { name: 'the Gloom you beat are not counted', find: 'S.en.delete(e.id);S.kills++;', put: 'S.en.delete(e.id);', test: 'the end counts your waves and kills, and a worse game leaves your best alone' },
    { name: 'the best is not kept', find: 'store.set(k,S.cw)', put: '0' },
    { name: 'the pause does not stop the Gloom', find: 'if(!G.paused){G.acc', put: 'if(true){G.acc' },
    { name: 'the host never hears the others', find: 'function takeActs(uid,s){', put: 'function takeActs(uid,s){return;', test: 'online' },
  ],
};
const money2 = t => t.eval(() => Math.floor(__lh.S.money.get(__lh.Net.uid)));
