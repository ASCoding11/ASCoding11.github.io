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
const over = () => __lh.mode === 'menu' && !!document.querySelector('.res'), saved = t => t.eval(() => JSON.parse(localStorage['longhunt:v1'] || '{}'));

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
  },
  breaks: [
    { name: 'the bullet drops more than the marks say', file: 'js/game.js', find: 'b.v.y -= G9 * h;', put: 'b.v.y -= G9 * 1.6 * h;', test: 'three deer finish the first hunt, for a star and the money' },
    { name: 'stars are not kept', file: 'js/game.js', find: 'Math.max(v, st[i])', put: 'v', test: 'three deer finish the first hunt, for a star and the money' },
    { name: 'protected animals can be hit', file: 'js/game.js', find: "if (r === 'safe') {", put: "if (r === 'safe') { return; }\n  if (false) {", test: 'a protected animal ends the hunt' },
    { name: 'the time never runs out', file: 'js/game.js', find: 'if (H.t >= H.limit)', put: 'if (false)', test: 'the time runs out' },
    { name: 'nobody reloads', file: 'js/game.js', find: 'if (gun.bolt >= 1 && gun.n < 1 && H.left !== 0) reload();', put: '', test: 'four bullets, then a reload' },
    { name: 'parts are free', file: 'js/game.js', find: 'S.cash -= c; S.kit[id]++;', put: 'S.kit[id]++;', test: 'the workshop takes the price and keeps the part' },
    { name: 'the pause does not stop the hunt', file: 'js/game.js', find: "mode = 'pause'; for", put: 'for' },
    { name: 'nothing is saved', file: 'js/game.js', find: "try { localStorage.setItem('longhunt:v1', JSON.stringify(S)); }", put: 'try { }' },
  ],
};
