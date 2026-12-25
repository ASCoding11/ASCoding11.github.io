// Hunger Trials (preview)
const begin = async t => { await t.run(300); await t.press('#howGo'); };      // (the page with the controls ignores a click in its first quarter of a second)
const go = async t => { await t.press('#btnSolo'); await begin(t); await t.needs(() => HK.Match.phase === 'play', 10000, 'the match never began'); };
// the match without its dangers: bots and animals stand where they are, you are on flat open ground, and only `keep` bots are left
const calm = (t, keep = 11) => t.eval(keep => {
  const { Match: M, AI, World: W } = HK; AI.botStep = AI.animalStep = () => {}; const flat = (x, z) => W.h(x, z) > 1 && !W.nearestTree(x, z, 5) && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => Math.abs(W.h(x + a, z + b) - W.h(x, z)) < 0.25 && Math.abs(W.support(x + a, z + b, 99) - W.h(x + a, z + b)) < 0.05);
  let at = null; for (let r = 40; r < 200 && !at; r += 6) for (let k = 0; k < 24 && !at; k++) { const x = Math.cos(k * Math.PI / 12) * r, z = Math.sin(k * Math.PI / 12) * r; if (flat(x, z)) at = [x, z]; }
  M.animals.forEach(a => a.pos.set(-250, W.h(-250, 0), 0)); M.chars.filter(c => c.isBot).forEach((c, i) => { if (i >= keep) c.hurt(999, { kind: 'fall', w: 'the fall' }, true); }); window.__at = at; if (at) { M.me.pos.set(at[0], W.h(...at), at[1]); M.me.vel.set(0, 0, 0); } return !!at;
}, keep);
// one bot held a step and a half in front of you, its face to you (move the mouse first: that turns you)
const foe = t => t.eval(() => { const M = HK.Match, b = window.__b = M.chars.find(c => c.isBot && c.alive), d = HK.Game.camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), x = __at[0] + d.x * 1.5, z = __at[1] + d.z * 1.5; window.__pin = setInterval(() => { if (!b.alive) return; b.pos.set(x, HK.World.h(x, z), z); b.vel.set(0, 0, 0); b.inp.yaw = b.yaw = Math.atan2(-d.x, -d.z); }, 16); });
const me = (t, k) => t.eval(k => HK.Match.me[k], k);

export default {
  flags: { 'hemlock:preview': '1' }, limit: 300,
  ready: () => window.HK && HK.Match && HK.Match.phase === 'menu' && !document.querySelector('#menu').hidden && !LoadScreen.up,
  start: go,
  playing: () => HK.Match.phase === 'play' && HK.Match.me.alive && !HK.Game.paused && ['pause', 'end', 'howto'].every(id => document.getElementById(id).hidden),
  now: () => { const M = HK.Match; return [M.time(), M.me.pos.x, M.me.pos.z, M.chars.find(c => c.isBot).pos.x].map(v => +v.toFixed(2)); },
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 10, y - 45, 900); await t.drag(...await t.mid('#tAtk'), ...await t.mid('#tAtk'), 120); await t.drag(260, 300, 330, 300, 400); }
    else { await t.key('w', 900); await t.page.mouse.move(700, 384); await t.run(200); await t.page.mouse.move(850, 384); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.key(' ', 100); await t.key('d', 500); }
  },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => HK.Game.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#btnResume'),
  more: t => t.run(700),
  restart: async t => { await t.eval(() => HK.Match.me.hurt(999, { kind: 'fall', w: 'the fall' }, true)); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the end screen never came'); await t.fits('the end screen'); await t.run(300); await t.press('#btnAgain'); await begin(t); },
  fresh: () => HK.Match.aliveCount() === 12 && HK.Match.me.hp === 100 && HK.Match.time() < 1,
  toSave: async t => { await (t.touch ? t.press('#tMenu') : t.key('Escape')); await t.press('#btnQuit'); await t.page.fill('#name', 'Wren'); await t.eval(() => { document.querySelector('#name').blur(); const s = document.querySelector('#sDiff'); s.value = 'hard'; s.dispatchEvent(new Event('change', { bubbles: true })); }); },
  saves: ['hemlock:settings', 'hemlock:record'], saved: () => [document.querySelector('#name').value, document.querySelector('#sDiff').value, document.querySelector('#rec').textContent],

  rules: {
    'a sword wounds whoever it passes through, and the last one standing wins': async t => {
      await go(t); t.need(await calm(t, 1), 'no open ground to fight on'); await t.eval(() => HK.Match.me.give('sword')); await t.page.mouse.move(683, 384); await t.run(200); await foe(t); await t.run(200); t.same(await t.eval(() => [HK.Match.aliveCount(), HK.Match.phase, __b.hp]), [2, 'play', 100], 'two left, one of them unhurt');
      const swing = async () => { await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(900); }; await swing(); const hp = await t.eval(() => __b.hp); t.check(hp < 100 && hp > 0, 'one swing at a step and a half took the other from 100 to ' + hp);
      for (let i = 0; i < 9 && await t.eval(() => __b.alive); i++) await swing(); t.same(await t.eval(() => [__b.alive, HK.Match.phase, HK.Match.winner, HK.Match.me.kills]), [false, 'end', 'me', 1], 'the other one, the match, its winner and your count');
      await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the end screen never came'); t.same(await t.text('#endTitle'), 'Last one standing', 'the title'); await t.run(200); await t.press('#btnMenu'); t.same((await t.text('#rec')).replace(/^.*(?=Matches)/, ''), 'Matches: 1 · Wins: 1 · Best place: 1', 'your record on the menu');
    },
    'a raised guard stops a blow and costs breath, without one it hurts': async t => {
      await go(t); t.need(await calm(t, 2), 'no open ground to fight on'); await t.eval(() => { const m = HK.Match.me; m.give('sword'); HK.settings.assist = true; }); await t.page.mouse.move(683, 384); await t.run(200); await foe(t); await t.eval(() => { __b.give('sword'); __b.skill = 1; });
      const blow = async () => { await t.eval(() => { __b.stamina = 100; HK.Combat.idle(__b); HK.Combat.tryAttack(__b); }); await t.run(900); return t.eval(() => [HK.Match.me.hp, HK.Match.me.stamina]); };
      await t.page.keyboard.down('Shift'); await t.run(600); const [hp, st] = await blow(); t.same(hp, 100, 'your health after a blow on your guard'); t.check(st < 100, 'stopping a blow cost no breath'); await t.page.keyboard.up('Shift'); await t.run(1700); const [open] = await blow(); t.check(open < 100, 'the same blow without a guard did not hurt');
    },
    'the fog hurts outside its wall, not inside, and can put you out': async t => {
      await go(t); await calm(t); const to = r => t.eval(r => { const W = HK.World, M = HK.Match, z = M.zone; for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, x = z.x + Math.cos(a) * r, y = z.z + Math.sin(a) * r; if (W.h(x, y) > 1 && !W.nearestTree(x, y, 2)) { M.me.pos.set(x, W.h(x, y) + 0.05, y); M.me.vel.set(0, 0, 0); return true; } } return false; }, r);
      t.need(await to(285), 'no dry land inside the wall'); await t.run(3000); t.same(await me(t, 'hp'), 100, 'your health after three seconds fifteen metres inside'); t.need(await to(306), 'no dry land outside the wall'); await t.run(3000); const hp = await me(t, 'hp'); t.check(Math.abs(hp - 94) < 0.3, 'three seconds in the fog, at two a second, left ' + hp);
      await t.eval(() => { HK.Match.me.hp = 1; }); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the fog never put you out'); t.same([await t.text('#endTitle'), await t.text('#endLine')], ['You fell', 'You were lost to the fog. You placed 12 of 12.'], 'the end screen');
    },
    'the Eat key takes the ration, asks before wild food, and charcoal root cures the poison': async t => {
      await go(t); await calm(t); await t.eval(() => { const m = HK.Match.me, bad = window.__bad = Object.keys(HK.Match.toxic).find(k => HK.Match.toxic[k] === 2); m.give(bad); m.give('ration'); m.give('cure'); m.hunger = 30; });
      await t.key('r'); await t.run(1300); t.check(Math.abs(await me(t, 'hunger') - 75) < 1, 'a ration (45) on 30 left hunger at ' + await me(t, 'hunger')); await t.key('r'); await t.run(1300); t.same(await t.eval(() => [HK.Match.me.slots().some(s => s && s.type === __bad), HK.Match.me.poison]), [true, null], 'the wild food after one press, and poison'); t.check(/check the logbook/i.test(await t.text('#msgs')), 'nothing on screen says to check the logbook');
      await t.key('r'); await t.run(2500); const hp = await me(t, 'hp'); t.check(await t.eval(() => !!HK.Match.me.poison) && hp < 100, 'deadly food did no harm'); await t.eval(() => { const m = HK.Match.me; m.select(m.belt.findIndex(s => s && s.type === 'cure')); }); await t.page.mouse.move(683, 384); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(1400);
      t.same(await me(t, 'poison'), null, 'the poison after charcoal root'); const after = await me(t, 'hp'); await t.run(1500); t.check(await me(t, 'hp') >= after, 'you go on losing health after the cure');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#btnJoin'); await t.needs(() => !document.querySelector('#lobby').hidden, 12000, 'could not get into the room'); },
    players: () => (document.querySelector('#lobby').hidden ? HK.Match.chars.filter(c => !c.isBot && c.present).length : document.querySelectorAll('#plist li').length),
    then: async (a, b, both) => {
      await a.press('#sBots'); await a.press('#btnStart'); a.need(await both(20000, async () => await a.eval(() => HK.Match.phase === 'play') && await b.eval(() => HK.Match.phase === 'play')), 'the match never began in both windows'); a.same(await a.eval(() => HK.Match.seed), await b.eval(() => HK.Match.seed), 'the forest in the two windows'); await both(1000);
      await b.eval(() => HK.Match.me.hurt(999, { kind: 'fall', w: 'the fall' }, true)); a.need(await both(12000, async () => await a.seen('#end') && await b.seen('#end')), 'the match did not end in both windows when one of two fell'); a.same([await a.text('#endTitle'), await b.text('#endTitle')], ['Last one standing', 'You fell'], 'how it ended in the two windows');
    },
  },
  breaks: [
    { name: 'blades hurt nobody', file: 'js/entity.js', find: 'this.hp -= dmg;', put: 'if (!cl || cl.kind !== \'melee\') this.hp -= dmg;', test: 'a sword wounds whoever it passes through, and the last one standing wins' },
    { name: 'a guard stops nothing', file: 'js/combat.js', find: "if (a.type === 'guard') {", put: 'if (false) {', test: 'a raised guard stops a blow and costs breath, without one it hurts' },
    { name: 'the fog is harmless', file: 'js/match.js', find: "if (out && M.phase === 'play') c.hurt(", put: "if (false) c.hurt(", test: 'the fog hurts outside its wall, not inside, and can put you out' },
    { name: 'charcoal root cures nothing', file: 'js/entity.js', find: 'this.poison = null; this.sickT = 0; if (this.isLocal) HK.emit(', put: 'if (this.isLocal) HK.emit(', test: 'the Eat key takes the ration, asks before wild food, and charcoal root cures the poison' },
    { name: 'your record is not kept', file: 'js/core.js', find: 'try { localStorage.setItem(RKEY, JSON.stringify(o)); } catch (e) {}', put: '' },
    { name: 'the pause screen does not stop the match', file: 'js/main.js', find: 'G.paused = on; G.hush();', put: 'G.paused = false; G.hush();' },
  ],
};
