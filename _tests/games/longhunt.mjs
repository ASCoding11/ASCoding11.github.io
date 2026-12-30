// Long Hunt
const go = async (t, id) => { await t.eval(id => { __lh.S.set.cam = 0; __lh.acts.start(id); }, id); await t.needs(() => __lh.mode === 'play', 3000, 'the hunt did not begin'); await t.run(300); };
const scoped = async t => { if (!(await t.eval(() => __lh.aim.on))) await t.key('f', 50); await t.needs(() => __lh.aim.k >= 1 && __lh.gun.bolt >= 1 && !__lh.gun.load && !__lh.shots.length, 5000, 'the rifle is not ready'); };
// the sights on an animal of these kinds, held over it as far as the scope's own marks say; ask the game whether a tree is in the way
const aimAt = (t, kinds) => t.eval(kinds => {
  const g = __lh, v = g.kitv('v'); for (const c of g.wild.list) {
    if (c.dead || c.gone || c.v > 0.3 || !kinds.includes(c.k)) continue;   // (one on the run is only wounded)
    const y = c.y + c.rig.M.hit.vit[1] * c.rig.size - (c.pose.lie ? c.rig.lh * 0.6 : 0), dx = c.x - g.eye.x, dz = c.z - g.eye.z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, -dz), p = Math.atan2(y - g.eye.y, d) + g.holdAt(d, v);
    const q = p + 9.81 * 100 / (2 * v * v), vel = g.eye.clone().set(Math.sin(yaw) * Math.cos(q), Math.sin(q), -Math.cos(yaw) * Math.cos(q)).multiplyScalar(v), r = g.guess({ p: g.eye.clone(), v: vel, y: yaw }); if (!r || r.c !== c || (r.part !== 'vital' && !c.safe)) continue;
    g.aim.yaw = yaw - g.aim.sx; g.aim.p = p - g.aim.sy; g.aim.kick = g.aim.kv = 0; return d;
  } return 0;
}, kinds);
const shoot = async (t, kinds) => { await scoped(t); for (let i = 0; i < 120; i++) { if (await aimAt(t, kinds)) break; await t.run(500); if (i === 119) t.need(false, 'no clear shot at a ' + kinds.join(' or ') + ' in a minute'); } if (t.touch) await t.press('#t-fire'); else await t.page.mouse.down(); await t.run(50); if (!t.touch) await t.page.mouse.up(); await t.needs(() => !__lh.shots.length, 3000, 'the bullet is still flying'); };
// the one animal of this kind that is left stands still on open ground about 100 m out, in the sights: on its heart, or on a part of its body that only wounds it
const pin = async (t, k, part) => { await scoped(t); t.need(await t.eval(([k, part]) => {
  const g = __lh, v = g.kitv('v'), c = g.wild.list.find(c => c.k === k && !c.dead && !c.gone); if (!c) return 0; (c.think = () => { c.want = c.v = 0; })(); const all = g.W.spots.filter(s => s.r > 80 && s.r < 170).sort((a, b) => a.r - b.r);
  for (const s of c.pinned ? [c] : all) { c.x = s.x; c.z = s.z; c.h = Math.atan2(-s.x, -s.z) + Math.PI / 2; Object.assign(c.pose, { v: 0, lie: 0, graze: 0, charge: 0 }); c.place(0); c.rig.g.updateMatrixWorld(true);
    for (const side of part === 'vital' ? [0] : [-0.5, 0.5, -0.8, 0.8]) for (const up of [0, 0.1, -0.1]) {
      const y = c.y + (c.rig.M.hit.vit[1] + up) * c.rig.size, dx = c.x + Math.sin(c.h) * side * c.rig.size - g.eye.x, dz = c.z + Math.cos(c.h) * side * c.rig.size - g.eye.z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, -dz), p = Math.atan2(y - g.eye.y, d) + g.holdAt(d, v), q = p + 9.81 * 100 / (2 * v * v);
      const r = g.guess({ p: g.eye.clone(), v: g.eye.clone().set(Math.sin(yaw) * Math.cos(q), Math.sin(q), -Math.cos(yaw) * Math.cos(q)).multiplyScalar(v), y: yaw }); if (!r || r.c !== c || (part === 'vital' ? !['vital', 'head'].includes(r.part) : r.part !== part)) continue;
      g.aim.yaw = yaw - g.aim.sx; g.aim.p = p - g.aim.sy; g.aim.kick = g.aim.kv = 0; c.pinned = 1; return 1; } } return 0;
}, [k, part]), 'no open ground to hit the ' + k + ' on'); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.needs(() => !__lh.shots.length, 3000, 'the bullet is still flying'); };
const over = () => __lh.mode === 'menu' && !!document.querySelector('.res'), saved = t => t.eval(() => JSON.parse(localStorage['longhunt:v1'] || '{}'));
// a bullet into the sky
const wide = async t => { await scoped(t); await t.eval(() => { __lh.aim.p = 0.5; }); await t.key(' ', 50); await t.needs(() => !__lh.shots.length, 9000, 'the bullet is still flying'); };
const again = async t => { await t.press('[data-go="again"]'); await t.needs(() => __lh.mode === 'play' && __lh.H.t < 2, 3000, 'no second hunt'); };
const ONLY = 'when only the pale stag may be taken any other deer ends the hunt', ONE = 'one bullet is one bullet: a miss ends the hunt, a hit wins it, and a bigger magazine gives no more', KIT = 'what is fitted in the workshop works in the hunts after it', RUN = 'hits in a row are worth more and more until one misses, and a heart shot more than a body shot';

export default {
  ready: () => window.__lh && document.querySelector('.home'),
  start: async t => { await t.press('[data-go="hunts"]'); await t.press('[data-go="start:a1"], [data-go="brief:a1"]'); if (await t.seen('[data-go="start:a1"]')) await t.press('[data-go="start:a1"]'); },
  playing: () => __lh.mode === 'play' && !document.querySelector('#hud').hidden,
  now: () => [__lh.H.t.toFixed(1), __lh.aim.yaw.toFixed(3), __lh.aim.on, __lh.gun.n],
  play: async t => { if (t.touch) { await t.drag(180, 300, 260, 320, 300); await t.press('#t-scope'); await t.run(400); await t.press('#t-fire'); } else { await t.key('ArrowRight', 300); await t.key('f', 50); await t.run(400); await t.key(' ', 50); } await t.run(500); t.same(await t.eval(() => [__lh.aim.on, __lh.gun.n]), [true, 3], 'the scope, and bullets left after a shot'); },
  pause: t => (t.touch ? t.press('#pauseb') : t.key('Escape')), paused: () => __lh.mode === 'pause', resume: t => t.press('[data-go="resume"]'),
  more: async t => { if (t.touch) await t.drag(180, 300, 120, 300, 300); else await t.key('ArrowLeft', 300); },
  // out of time, and once more
  restart: async t => { await t.eval(() => { __lh.H.t = 239.9; }); await t.needs(over, 4000, 'the time ran out but the hunt did not end'); await t.fits('the results'); await t.press('[data-go="again"]'); },
  fresh: () => __lh.H.t < 2 && __lh.H.shots === 0 && __lh.gun.n === 4,
  saves: ['longhunt:v1'], saved: () => __lh.S,

  rules: {
    'three deer finish the first hunt, for a star and the money': async t => {
      await go(t, 'a1'); for (let i = 1; i <= 3; i++) { await shoot(t, ['stag', 'brocket', 'hind']); t.same(await t.eval(() => [__lh.H.n, __lh.H.miss]), [i, 0], `deer taken and misses after shot ${i}`); }
      await t.needs(over, 4000, 'three deer and the hunt goes on'); const s = await saved(t); t.same(s.stars.a1, [1, 1, 1], 'stars for finishing, two misses at most and three heart shots'); t.check(s.cash > 120, `it pays 120 and more for the hits, but only ${s.cash} came in`); t.same(await t.text('.sum .tot td:last-child'), '$' + s.cash, 'the money on the results'); t.same(Object.values(s.took).reduce((a, b) => a + b, 0), 3, 'animals in the field guide');
      await t.load(true); t.check((await t.text('[data-go="hunts"]')).includes('3/60'), `the menu says ${await t.text('[data-go="hunts"]')}`);
    },
    'a protected animal ends the hunt': async t => { await go(t, 'p1'); await shoot(t, ['zebra', 'giraffe', 'elephant']); await t.needs(over, 4000, 'a protected animal was hit and the hunt goes on'); t.check(/(Zebra|Giraffe|Elephant) is protected\./.test(await t.text('.res')), 'the results do not say what was protected'); const s = await saved(t); t.same([s.stars, s.cash], [{}, 0], 'stars and money'); },
    'the time runs out': async t => { await go(t, 'a1'); await t.eval(() => { __lh.H.t = 239; }); await t.run(500); t.same(await t.eval(() => __lh.H.done), null, 'the hunt half a second before the end'); await t.needs(over, 4000, 'the time ran out but the hunt did not end'); t.check((await t.text('.res')).includes('Time ran out.'), 'the results do not say that the time ran out'); t.same((await saved(t)).stars, {}, 'stars'); },
    'four bullets, then a reload': async t => { await go(t, 'a1'); await t.eval(() => { __lh.aim.p = 0.5; }); for (let i = 3; i >= 0; i--) { await scoped(t); await t.eval(() => { __lh.aim.p = 0.5; }); await t.key(' ', 50); t.same(await t.eval(() => __lh.gun.n), i, 'bullets left'); } await t.run(1400); t.check(await t.eval(() => __lh.gun.load > 0), 'the rifle is empty and nobody reloads it'); await t.key(' ', 50); t.same(await t.eval(() => __lh.H.shots), 4, 'shots fired during the reload'); await t.run(2700); t.same(await t.eval(() => __lh.gun.n), 4, 'bullets after the reload'); },
    'the workshop takes the price and keeps the part': async t => {
      await t.eval(() => { localStorage['longhunt:v1'] = JSON.stringify({ v: 1, cash: 300, stars: {}, kit: {}, set: {} }); }); await t.load(true); await t.press('[data-go="shop"]'); await t.press('[data-go="buy:barrel"]'); let s = await saved(t); t.same([s.cash, s.kit.barrel], [50, 1], 'money and barrel after fitting the first one'); t.check(await t.eval(() => document.querySelector('[data-go="buy:barrel"]').disabled && document.querySelector('[data-go="buy:mag"]').disabled), 'fifty dollars still buy parts for 250 and 600');
      await t.load(true); t.same(await t.eval(() => [__lh.S.cash, __lh.S.kit.barrel, __lh.kitv('v')]), [50, 1, 500], 'money, barrel and bullet speed after opening the game again');
    },
    'Open Season pays by the score, and only a better one becomes the best': async t => {
      await t.eval(() => { __lh.S.set.cam = 0; }); await t.press('[data-go="open"]'); await t.press('[data-go="season:alder"]'); await t.needs(() => __lh.mode === 'play', 3000, 'the season did not begin'); await t.run(300); await t.eval(() => { const l = __lh.wild.list; l.slice(1).forEach(c => c.leave()); __lh.H.next = __lh.H.birdsNext = 999; }); await pin(t, await t.eval(() => __lh.wild.list[0].k), 'vital');
      const n = await t.eval(() => __lh.H.score); t.check(n > 0, 'an animal taken scored nothing'); t.same((await t.text('#prog')).replace(/\D/g, ''), String(n), 'the score on screen'); await t.eval(() => { __lh.H.t = 179; }); await t.run(500); t.same(await t.eval(() => __lh.H.done), null, 'the season half a second before its end'); await t.needs(over, 5000, 'three minutes are over and the season goes on');
      const s = await saved(t); t.same([s.open.alder, (await t.text('.bigp')).replace(/\D/g, '')], [n, String(n)], 'the best kept, and the score on the results'); t.check(s.cash > 0 && await t.text('.sum .tot td:last-child') === '$' + s.cash, `it paid ${s.cash} and says ${await t.text('.sum .tot td:last-child')}`);
      await t.press('[data-go="again"]'); await t.needs(() => __lh.mode === 'play', 3000, 'no second season'); await t.eval(() => { __lh.H.score = 5; __lh.H.t = 179.9; }); await t.needs(over, 5000, 'the second season did not end'); t.same((await saved(t)).open.alder, n, 'the best after a worse season'); await t.load(true); await t.press('[data-go="open"]'); t.same((await t.text('[data-go="season:alder"] small')).replace(/\D/g, ''), String(n), 'the best on its page after opening the game again');
    },
    'three sheep lost to the wolves end the hunt, the last wolf down wins it': async t => {
      await go(t, 'a4'); const bite = n => t.eval(n => { __lh.H.next = 999; for (let i = 0; i < n; i++) { const w = __lh.wild, s = w.list.filter(c => c.guard && !c.taken && !c.gone)[i], c = w.attack('wolf', 1, 1); __lh.H.sent++; c.stalk = 0; c.x = s.x + 1; c.z = s.z + 1; } }, n);
      await bite(1); await t.needs(() => __lh.H.lost === 1, 6000, 'a wolf among the sheep took none'); t.check((await t.text('#prog')).includes('1/3'), 'the count on screen: ' + await t.text('#prog')); await bite(1); await t.needs(() => __lh.H.lost === 2, 6000, 'the second wolf took none'); await t.run(500); t.same(await t.eval(() => __lh.H.done), null, 'the hunt with two sheep lost'); await bite(1); await t.needs(() => __lh.H.done, 6000, 'three sheep are lost and the hunt goes on'); await t.needs(over, 4000, 'no results'); t.same([await t.eval(() => __lh.H.done), (await saved(t)).stars], ['lose', {}], 'how it ended, and the stars');
      await t.press('[data-go="again"]'); await t.needs(() => __lh.mode === 'play' && __lh.H.t < 2, 3000, 'no second hunt'); await t.eval(() => { __lh.H.sent = __lh.H.goal.n - 1; __lh.H.next = 0; }); await t.needs(() => __lh.wild.list.some(c => c.k === 'wolf'), 1000, 'the last wolf never came'); await t.run(600); t.same(await t.eval(() => __lh.H.done), null, 'the hunt while the last wolf is about'); await pin(t, 'wolf', 'vital'); await t.needs(over, 5000, 'the last wolf is down and the hunt goes on'); t.same((await saved(t)).stars.a4, [1, 1, 1], 'stars for finishing, no sheep lost and no miss');
    },
    'a bear hit in the body comes for the hide unless a second bullet stops it': async t => {
      const only = () => t.eval(() => { __lh.wild.list.filter(c => c.k !== 'bear').forEach(c => c.leave()); }), last = () => t.eval(() => [__lh.H.n, __lh.H.done]);
      await go(t, 'a5'); await only(); await pin(t, 'bear', 'body'); t.same([await t.eval(() => __lh.H.hits), await last()], [1, [0, null]], 'hits, bears taken and the end after one bullet in the body'); await pin(t, 'bear', 'body'); t.same(await last(), [1, 'win'], 'bears taken and the end after the second'); await t.needs(over, 4000, 'no results'); t.same((await saved(t)).stars.a5.slice(0, 2), [1, 0], 'stars for finishing, and for doing it with one bullet');
      const cash = (await saved(t)).cash; await t.press('[data-go="again"]'); await t.needs(() => __lh.mode === 'play' && __lh.H.t < 2, 3000, 'no second hunt'); await only(); await pin(t, 'bear', 'body'); await t.eval(() => { const c = __lh.wild.list.find(c => c.k === 'bear'); delete c.think; }); await t.needs(() => __lh.H.done, 25000, 'the wounded bear never came'); t.same(await t.eval(() => [__lh.H.done, __lh.H.why]), ['lose', 'reach'], 'how it ended'); await t.needs(over, 4000, 'no results'); const s = await saved(t); t.same([s.stars.a5.slice(0, 2), s.cash], [[1, 0], cash], 'stars and money after losing');
    },
    'a locked place says how many stars it still needs': async t => {
      for (const [n, says] of [[3, 'Earn 3 more stars to open this place.'], [5, 'Earn 1 more star to open this place.']]) {
        await t.eval(n => { localStorage['longhunt:v1'] = JSON.stringify({ v: 1, cash: 0, stars: { a2: [1, 1, 1], a1: [1, 1, 1].map((x, i) => i < n - 3 ? 1 : 0) }, kit: {}, set: { cam: 0 } }); }, n); await t.load(true); await t.press('[data-go="hunts"]'); await t.press('[data-go="hunts:plains"]'); t.same((await t.text('.locked p')).trim(), says, `the plains with ${n} of 6 stars`);
      }
    },
    'the sixth star opens the plains, and a worse hunt takes no star away': async t => {
      await t.eval(() => { localStorage['longhunt:v1'] = JSON.stringify({ v: 1, cash: 0, stars: { a2: [1, 1, 1] }, kit: {}, set: { cam: 0 } }); }); await t.load(true); await t.press('[data-go="hunts"]'); await t.press('[data-go="hunts:plains"]'); t.check(!await t.seen('[data-go="brief:p1"]'), 'the plains are open with three stars');
      const third = async miss => { await go(t, 'a1'); await t.eval(miss => { __lh.H.taken = { hind: 2 }; __lh.H.clean = miss ? 0 : 2; __lh.H.miss = miss; }, miss); await pin(t, 'hind', 'vital'); await t.needs(over, 4000, 'three deer and the hunt goes on'); return (await saved(t)); }; const a = await third(0); t.same(a.stars.a1, [1, 1, 1], 'stars of a clean hunt');
      const b = await third(9); t.same(b.stars.a1, [1, 1, 1], 'stars after a worse one'); t.check(b.cash > a.cash && b.cash - a.cash < a.cash, `the first time paid ${a.cash}, the second ${b.cash - a.cash}`); await t.load(true); await t.press('[data-go="hunts"]'); await t.press('[data-go="hunts:plains"]'); await t.press('[data-go="brief:p1"]'); t.check(await t.seen('[data-go="start:p1"]'), 'the first hunt on the plains can not be started'); await t.press('[data-go="hunts"]'); await t.press('[data-go="hunts:frost"]'); t.check(!await t.seen('[data-go="brief:f1"]'), 'the mountains are open with six stars');
    },
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      const open = async o => { await t.eval(o => { localStorage['longhunt:v1'] = JSON.stringify(Object.assign({ v: 1, cash: 300 }, o)); }, o); await t.load(true); await t.needs(() => window.__lh && document.querySelector('.home'), 5000, 'the menu did not open'); return t.eval(() => { const s = __lh.S; return [s.cash, s.stars, s.kit.barrel, s.kit.scope, s.set.vol, s.set.sens, s.took]; }); };
      t.same(await open({ stars: null, kit: { barrel: 2, scope: 'x' }, set: { vol: null, sens: 2 }, took: { deer: 4, boar: {} } }), [300, {}, 2, 0, 0.8, 2, { deer: 4 }], 'money, stars, barrel, scope, volume, look speed and animals taken');
      t.same(await open({ stars: { a1: [1, 0, 1], a2: 5, a3: [1] }, kit: [3], set: 'x', took: [1] }), [300, { a1: [1, 0, 1], a3: [1, 0, 0] }, 0, 0, 0.8, 1, {}], 'the same with one bad hunt among the good ones, and lists where there should be parts');
      await t.press('[data-go="hunts"]'); await t.needs(() => document.querySelector('[data-go$=":a1"]'), 3000, 'the list of hunts did not open'); await go(t, 'a1');
    },
    [ONLY]: async t => {
      await go(t, 'a3'); await pin(t, 'stag', 'vital'); t.same(await t.eval(() => [__lh.H.done, __lh.H.why]), ['lose', 'wrong'], 'how it ended after another stag was taken'); await t.needs(over, 4000, 'no results'); t.check((await t.text('.res')).includes('That was the wrong animal.'), 'the results do not say that it was the wrong one'); t.same((await saved(t)).stars, {}, 'stars');
      await again(t); await pin(t, 'pale', 'vital'); await t.needs(over, 4000, 'the pale stag is down and the hunt goes on'); t.same((await saved(t)).stars.a3, [1, 1, 0], 'stars for the pale stag, for one shot, and for one from far away (it was near)');
    },
    [ONE]: async t => {
      await t.eval(() => { localStorage['longhunt:v1'] = JSON.stringify({ v: 1, cash: 0, stars: {}, kit: { mag: 3 }, set: { cam: 0 } }); }); await t.load(true); const left = () => t.eval(() => [__lh.gun.n, document.querySelectorAll('#ammo i:not(.no)').length, __lh.H.done, __lh.H.why || '']); await go(t, 'a1'); t.check((await left())[0] > 4, 'the best magazine holds no more than the first');
      await go(t, 'f5'); t.same(await left(), [1, 1, null, ''], 'bullets, bullets on screen, and the end, before the shot'); await wide(t); await t.run(1500); t.same(await left(), [0, 0, 'lose', 'bullets'], 'the same after a miss'); await t.needs(over, 4000, 'no results'); t.same((await saved(t)).stars, {}, 'stars after a miss');
      await again(t); await pin(t, 'caribou', 'vital'); await t.needs(over, 4000, 'the caribou is down and the hunt goes on'); t.same((await saved(t)).stars.f5, [1, 1, 1], 'stars for the caribou, for a heart shot, and for being quick');
    },
    [KIT]: async t => {
      // bullets; how far the wheel zooms in; how far the sights wander, free and with the breath held; how long that lasts
      const wander = ms => t.eval(ms => { let m = 0; const run = n => (n > 0 ? __clk.run(50).then(() => { m = Math.max(m, Math.abs(__lh.aim.sx)); return run(n - 50); }) : m * 1e5); return run(ms); }, ms);
      const test = async () => {
        await go(t, 'a1'); await scoped(t); const bullets = await t.eval(() => __lh.gun.n), icons = await t.eval(() => document.querySelectorAll('#ammo i').length); t.same(icons, bullets, 'bullets on screen'); await t.page.mouse.move(700, 400); for (let i = 0; i < 14; i++) { await t.page.mouse.wheel(0, -100); await t.run(34); }
        const free = await wander(12000), t0 = await t.eval(() => __lh.H.t); await t.page.keyboard.down('Shift'); await t.run(1500); const held = await wander(1500); await t.needs(() => __lh.aim.tired > 0, 15000, 'the breath lasts for ever'); await t.page.keyboard.up('Shift');
        return { bullets, zoom: await t.eval(() => __lh.aim.zoom), free, held, breath: await t.eval(t0 => __lh.H.t - t0, t0) };
      };
      const a = await test(); t.check(a.held < a.free / 4, `with the breath held the sights wander ${a.held.toFixed(0)}, without ${a.free.toFixed(0)}`); await t.eval(() => { localStorage['longhunt:v1'] = JSON.stringify({ v: 1, cash: 99999, stars: {}, kit: {}, set: { cam: 0 } }); }); await t.load(true);
      await t.press('[data-go="shop"]'); for (const id of ['mag', 'scope', 'stock', 'stock', 'stock']) await t.press(`[data-go="buy:${id}"]`); await t.load(true); const b = await test();
      t.check(b.bullets > a.bullets, `bullets with a new magazine: ${b.bullets}, before ${a.bullets}`); t.check(b.zoom > a.zoom + 1, `the new scope zooms to ${b.zoom.toFixed(1)}, the old one to ${a.zoom.toFixed(1)}`); t.check(b.breath > a.breath + 1, `the breath lasts ${b.breath.toFixed(1)} s with the best stock, before ${a.breath.toFixed(1)}`); t.check(b.free < a.free * 0.75, `the sights wander ${b.free.toFixed(0)} with the best stock, before ${a.free.toFixed(0)}`);
    },
    [RUN]: async t => {
      await t.eval(() => { __lh.S.set.cam = 0; }); await t.press('[data-go="open"]'); await t.press('[data-go="season:alder"]'); await t.needs(() => __lh.mode === 'play', 3000, 'the season did not begin'); await t.run(300);
      // a wolf at a time, always in the same place, and what it scores (it stands there for a moment first: until then it lies as the last one fell)
      const wolf = async part => { await t.eval(() => { const g = __lh, l = g.wild.list, was = window.__at; g.H.next = g.H.birdsNext = 999; l.forEach(c => { if (!c.dead) c.leave(); }); const c = g.wild.herd({ k: 'wolf', n: 1, r: [100, 160], a: [-0.3, 0.3] })[0]; if (was) { c.x = was[0]; c.z = was[1]; c.pinned = 1; } c.think = () => { c.want = c.v = 0; }; c.think(); g.aim.yaw = Math.atan2(c.x, -c.z); window.__wolf = c; }); await t.run(400); const n = await t.eval(() => __lh.H.score); await pin(t, 'wolf', part); return t.eval(n => { window.__at = window.__at || [__wolf.x, __wolf.z]; return __lh.H.score - n; }, n); };
      const none = await wolf('vital'), l = []; await wide(t); for (let i = 0; i < 3; i++) l.push(await wolf('vital')); await wide(t); t.same(await t.eval(() => __lh.H.miss), 2, 'misses'); l.push(await wolf('vital')); l.push(await wolf('body')); const [one, two, three, after, body] = l;
      t.check(one > 0 && two > one && three > two, `three heart shots in a row scored ${l.slice(0, 3).join(', ')}`); t.same(after, one, 'the score of the first after a miss'); t.check(body < one, `a body shot scored ${body}, a heart shot ${one}`); const sum = l.reduce((a, b) => a + b, none); t.same((await t.text('#prog')).replace(/\D/g, ''), String(sum), 'the score on screen');
      const far = await t.eval(() => Math.max(...__lh.H.spots.map(s => s.d))); await t.eval(() => { __lh.H.t = 179.9; }); await t.needs(over, 5000, 'three minutes are over and the season goes on'); t.same([(await t.text('.bigp')).replace(/\D/g, ''), await t.eval(() => [...document.querySelectorAll('.sum tr:not(.tot) td:last-child')].map(e => parseInt(e.textContent)))], [String(sum), [6, 5, far, 3]], 'the results: score, animals, heart shots, farthest hit and best run');
      await t.load(true); await t.press('[data-go="guide"]'); t.same(await t.eval(() => document.querySelector('canvas[data-sp="wolf"]').parentNode.querySelector('small').textContent.match(/\d+/g).map(Number)), [6, far], 'wolves taken and the farthest, in the field guide after opening the game again');
    },
  },
  breaks: [
    { name: 'lost stars in the save stop the game', file: 'js/game.js', find: 'S.stars = {}; for (const [id, s] of map(o.stars))', put: 'for (const [id, s] of map(o.stars))', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a bad setting in the save is kept', file: 'js/game.js', find: ": num(v)) S[k][j] = v;", put: ": true) S[k][j] = v;", test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'one bad hunt in the save wipes the other stars', file: 'js/game.js', find: 'for (const [id, s] of map(o.stars)) if (Array.isArray(s))', put: 'if (map(o.stars).every((q) => Array.isArray(q[1]))) for (const [id, s] of map(o.stars))', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'the bullet drops more than the marks say', file: 'js/game.js', find: 'b.v.y -= G9 * h;', put: 'b.v.y -= G9 * 1.6 * h;', test: 'three deer finish the first hunt, for a star and the money' },
    { name: 'stars are not kept', file: 'js/game.js', find: 'Math.max(v, st[i])', put: 'v', test: 'three deer finish the first hunt, for a star and the money' },
    { name: 'protected animals can be hit', file: 'js/game.js', find: "if (r === 'safe') {", put: "if (r === 'safe') { return; }\n  if (false) {", test: 'a protected animal ends the hunt' },
    { name: 'the time never runs out', file: 'js/game.js', find: 'if (H.t >= H.limit)', put: 'if (false)', test: 'the time runs out' },
    { name: 'nobody reloads', file: 'js/game.js', find: 'if (gun.bolt >= 1 && gun.n < 1 && H.left !== 0) reload();', put: '', test: 'four bullets, then a reload' },
    { name: 'parts are free', file: 'js/game.js', find: 'S.cash -= c; S.kit[id]++;', put: 'S.kit[id]++;', test: 'the workshop takes the price and keeps the part' },
    { name: 'any season becomes the best', file: 'js/game.js', find: 'if (first) S.open[d.place] = h.score;', put: 'S.open[d.place] = h.score;', test: 'Open Season pays by the score, and only a better one becomes the best' },
    { name: 'a season pays nothing', file: 'js/game.js', find: 'pay = Math.round(h.score / 20);', put: '', test: 'Open Season pays by the score, and only a better one becomes the best' },
    { name: 'the wolves can take every sheep', file: 'js/game.js', find: "say(t('A wolf got one'), 'bad', 2600); sfx.growl(.2); drawGoal(); if (H.lost >= H.goal.lose)", put: "say(t('A wolf got one'), 'bad', 2600); sfx.growl(.2); drawGoal(); if (false)", test: 'three sheep lost to the wolves end the hunt, the last wolf down wins it' },
    { name: 'the last wolf down wins nothing', file: 'js/game.js', find: 'ok = H.sent >= g.n && !wild', put: 'ok = false && !wild', test: 'three sheep lost to the wolves end the hunt, the last wolf down wins it' },
    { name: 'a body shot kills a bear', file: 'js/wild.js', find: 'const kill = c.bird || !c.sp.big ||', put: 'const kill = true ||', test: 'a bear hit in the body comes for the hide unless a second bullet stops it' },
    { name: 'a wounded bear does not come', file: 'js/wild.js', find: "charge() { this.st = 'attack';", put: "charge() { return; this.st = 'attack';", test: 'a bear hit in the body comes for the hide unless a second bullet stops it' },
    { name: 'one star is called stars', file: 'js/game.js', find: 'LH.NEED[place] - allStars() === 1', put: 'false', test: 'a locked place says how many stars it still needs' },
    { name: 'every place is open', file: 'js/game.js', find: 'allStars() >= LH.NEED[p]', put: 'true', test: 'the sixth star opens the plains, and a worse hunt takes no star away' },
    { name: 'a worse hunt takes stars away', file: 'js/game.js', find: 'Math.max(v, st[i])', put: 'st[i]', test: 'the sixth star opens the plains, and a worse hunt takes no star away' },
    { name: 'any deer will do for the pale stag', file: 'js/game.js', find: "if (H.goal.type === 'only' && !(H.goal.best ? c.best : c.k === H.goal.k)) {", put: 'if (false) {', test: ONLY },
    { name: 'the last bullet missed ends nothing', file: 'js/game.js', find: "if (!H.done && H.left === 0 && !shots.length) finish(false, 'bullets');", put: '', test: ONE },
    { name: 'a bigger magazine gives a one-bullet hunt more', file: 'js/game.js', find: 'if (H.left != null) gun.n = Math.min(gun.n, H.left);', put: '', test: ONE },
    { name: 'a new magazine holds no more', file: 'js/game.js', find: "gun.n = kitv('mag'); if (H.left", put: 'gun.n = 4; if (H.left', test: KIT },
    { name: 'a new scope zooms no further', file: 'js/game.js', find: 'aim.zoom = clamp(aim.zoom * k, 3, KIT.zoom[S.kit.scope]);', put: 'aim.zoom = clamp(aim.zoom * k, 3, KIT.zoom[0]);', test: KIT },
    { name: 'a new stock changes nothing', file: 'js/game.js', find: "breath: 'stock', sway: 'stock'", put: "breath: 'barrel', sway: 'barrel'", test: KIT },
    { name: 'holding your breath steadies nothing', file: 'js/game.js', find: 'hold ? .1 : aim.tired', put: 'hold ? 1 : aim.tired', test: KIT },
    { name: 'a miss keeps the run of hits', file: 'js/game.js', find: 'H.miss++; H.streak = 0;', put: 'H.miss++;', test: RUN },
    { name: 'a body shot scores as much as a heart shot', file: 'js/game.js', find: '(vit && !c.bird ? 1.5 : 1)', put: '1.5', test: RUN },
    { name: 'the farthest hit is forgotten', file: 'js/game.js', find: 'S.far[c.k] = Math.max(S.far[c.k] || 0, d);', put: '', test: RUN },
    { name: 'the pause does not stop the hunt', file: 'js/game.js', find: "mode = 'pause'; for", put: 'for' },
    { name: 'nothing is saved', file: 'js/game.js', find: "try { localStorage.setItem('longhunt:v1', JSON.stringify(S)); }", put: 'try { }' },
  ],
};
