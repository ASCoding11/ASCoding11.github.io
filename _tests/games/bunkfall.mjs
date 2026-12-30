// Bed Battles (bunkfall)
const start = async t => { await t.press('#bSolo'); await t.needs(() => __bunk.G.mode === 'play' && __bunk.matchSec() > 0.5, 8000, 'the match did not start'); };
// everybody else stands still, far from you
const still = t => t.eval(() => { for (const e of __bunk.ents.values()) if (e.kind === 'bot') e.kind = 'dummy'; });
const me = t => t.eval(() => { const m = __bunk.me; return { alive: m.alive, out: m.out, hp: m.hp, cu: m.cur.cu, felt: m.inv.felt }; });
// a browser lets go of the mouse when Esc is pressed, and that is what pauses it
const esc = async t => { await t.eval(() => document.exitPointerLock()); await t.run(50); };
const over = t => t.needs(() => !document.querySelector('#sOver').hidden, 4000, 'no results after the last team went out');
const stats = t => t.eval(() => { const s = JSON.stringify(localStorage['lbs:v2'] || ''); return ['wins', 'beds', 'finals'].map(k => +(new RegExp(k + '\\\\?":(\\d+)').exec(s) || [])[1] || 0); });
// in front of something, looking at it
const lookAt = (t, x, y, z, from) => t.eval(([x, y, z, from]) => { const m = __bunk.me; __bunk.tp(...from); const dx = x - from[0], dz = z - from[2], dy = y - (from[1] + 1.55); __bunk.look(Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))); m.shield = 0; }, [x, y, z, from]);
// buying at the stall, with the purse filled first
const buy = async (t, purse, ids) => { await t.eval(p => { const s = __BF.TEAMS[0].stall; __bunk.tp(s[0] - 2, 18.01, s[1]); for (const k in p) __bunk.give(k, p[k]); }, purse); await t.key('e'); for (const id of ids) await t.press(`#sgrid [data-id=${id}]`); await t.press('#bShopX'); };
// the number keys, until you hold the thing you want
const hold = async (t, it) => { await t.page.mouse.move(683, 384); for (let i = 1; i < 10; i++) { if (await t.eval(() => __bunk.me.held) === it) return; await t.key(String(i)); } t.need(await t.eval(() => __bunk.me.held) === it, `no number key puts the ${it} in your hand`); };
const use = async (t, ms) => { await t.page.mouse.down({ button: 'right' }); await t.run(ms); await t.page.mouse.up({ button: 'right' }); await t.run(50); };
// someone from another team, standing still with full health (hits count on him like on you, and nothing moves him)
const foe = (t, x, z) => t.eval(([x, z]) => { const e = window.__one = [...__bunk.ents.values()].find(e => e.team === 1); Object.assign(e, { kind: 'me', hp: 20, shield: 0, hurtUntil: 0, iframeT: 0, onGround: true }); e.pos.set(x, 18.01, z); e.vel.set(0, 0, 0); }, [x, z]);

const STALL = 'the stall key does not get you stuck behind a pause';

export default {
  ready: () => window.__bunk,
  start,
  playing: () => __bunk.G.mode === 'play' && !__bunk.G.paused && __bunk.me.alive,
  now: () => { const p = __bunk.me.pos; return [p.x.toFixed(2), p.y.toFixed(2), p.z.toFixed(2), ...[...__bunk.ents.values()].map(e => e.pos.x.toFixed(1))]; },
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 40, 900); await t.press('#tJump'); await t.press('#tHit'); await t.drag(200, 250, 260, 240, 200); } else { await t.key('w', 700); await t.key(' '); await t.page.mouse.move(700, 380); await t.page.mouse.down(); await t.run(200); await t.page.mouse.up(); await t.key('a', 300); }
    await t.run(500);
  },
  pause: t => (t.touch ? t.press('#bPause') : esc(t)), paused: () => __bunk.G.paused && !document.querySelector('#sPause').hidden, resume: t => t.press('#bResume'),
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 30, y, 500); } else await t.key('d', 500); },
  restart: async t => { await t.eval(() => { __bunk.G.beds[0] = 0; __bunk.tp(56, -30, 30); }); await over(t); await t.fits('the results'); await t.press('#bAgain'); await t.run(300); },
  fresh: () => __bunk.matchSec() < 1 && __bunk.G.beds.every(b => b === 1) && __bunk.me.kills === 0,
  saves: ['bunkfall:name'], saved: () => document.querySelector('#iName').value,

  rules: {
    'you wake up again only while your bed stands': async t => {
      await start(t); await still(t); await t.eval(() => __bunk.tp(56, -30, 30)); await t.needs(() => !__bunk.me.alive, 1000, 'falling into the clouds did nothing'); t.same((await me(t)).out, false, 'out for good, with the bed still there');
      await t.run(3500); t.same((await me(t)).alive, false, 'back already after 3.5 seconds'); await t.run(2200); const m = await me(t); t.same([m.alive, m.hp], [true, 20], 'awake, and health, 5.7 seconds after the fall');
      await t.eval(() => { __bunk.G.beds[0] = 0; __bunk.tp(56, -30, 30); }); await over(t); t.same(await t.text('#oTitle'), 'Knocked out', 'the results after a fall without a bed');
    },
    'break a bed, knock out the last one, and you win': async t => {
      await start(t); await still(t); const [bx, bz] = await t.eval(() => __BF.TEAMS[1].bed); await lookAt(t, bx + 0.5, 18.3, bz + 0.5, [bx - 1.2, 18.01, bz + 0.5]);
      await t.page.mouse.move(683, 384); await t.page.mouse.down(); await t.run(1000); t.same(await t.eval(() => __bunk.G.beds[1]), 1, 'the bed after a second of hitting it'); await t.run(900); await t.page.mouse.up(); t.same(await t.eval(() => [__bunk.G.beds.join(), __bunk.me.bedsBroken]), ['1,0,1,1', 1], 'beds standing and beds broken');
      await t.eval(() => { let one = null; for (const e of __bunk.ents.values()) if (e.team === 1 && !one) one = e; else if (e.kind !== 'me') { e.alive = false; e.out = true; } one.kind = 'bot'; one.ai = null; one.hp = 2; one.shield = 0; window.__one = one; __bunk.G.beds[2] = __bunk.G.beds[3] = 0; });
      await t.eval(() => { __one.pos.set(56.5, 18.01, 50); __one.vel.set(0, 0, 0); }); await lookAt(t, 56.5, 19, 50, [56.5, 18.01, 52]); await t.page.mouse.down(); await t.run(120); await t.page.mouse.up(); await over(t);
      t.same(await t.text('#oTitle'), 'Your team wins!', 'the results'); await t.run(500); await t.load(true); t.same(await stats(t), [1, 1, 1], 'wins, beds and final knockouts kept after opening the game again');
    },
    'the stall sells for copper, and only if you have it': async t => {
      await start(t); await still(t); await t.eval(() => { const s = __BF.TEAMS[0].stall; __bunk.tp(s[0] - 2, 18.01, s[1]); __bunk.me.cur.cu = 0; __bunk.give('cu', 5); }); const f = (await me(t)).felt; await t.key('e'); await t.press('#sgrid [data-id=felt]');
      const a = await me(t); t.same([a.cu, a.felt], [1, f + 16], 'copper and felt after buying 16 felt for 4 copper with 5'); await t.press('#sgrid [data-id=felt]'); const b = await me(t); t.same([b.cu, b.felt], [1, f + 16], 'copper and felt after trying again with 1');
    },
    'the morning bell at 9:00 breaks every bed': async t => { await start(t); await still(t); await t.eval(() => __bunk.skip(530)); await t.run(1000); t.same(await t.eval(() => __bunk.G.beds.join()), '1,1,1,1', 'beds just before 9:00'); await t.eval(() => __bunk.skip(9)); await t.run(1500); t.same(await t.eval(() => __bunk.G.beds.join()), '0,0,0,0', 'beds after 9:00'); },
    'a pause stops the match clock and the bots': async t => {
      const bots = () => t.eval(() => [...__bunk.ents.values()].map(e => [e.pos.x.toFixed(1), e.pos.z.toFixed(1)].join()).join(' '));
      await start(t); const b0 = await bots(); await t.run(8000); t.check(await bots() !== b0, 'the bots never moved in the first 8 s'); const s = await t.eval(() => __bunk.matchSec()); await esc(t); await t.needs(() => __bunk.G.paused, 1000, 'it did not pause'); await t.run(300); const b1 = await bots(); await t.run(4000); t.same(await bots(), b1, 'where the bots are after 4 s behind the pause screen'); await t.press('#bResume'); t.check(await t.eval(() => __bunk.matchSec()) < s + 1, 'the match clock went on while the game was paused');
    },
    'at sunrise the team with the most knockouts wins, and a tie is a draw': async t => {
      const late = async kills => { await still(t); await t.eval(k => { __bunk.me.kills = k; __bunk.skip(717 - __bunk.matchSec()); }, kills); await t.run(1500); t.need(await t.eval(() => __bunk.G.mode === 'play'), 'the match was over before 12:00'); await t.eval(() => { __bunk.skip(2); }); await over(t); return t.text('#oTitle'); };
      await start(t); t.same(await late(1), 'Your team wins!', 'the results at 12:00, everybody still in and one knockout for you'); await t.press('#bAgain'); await t.needs(() => __bunk.G.mode === 'play' && __bunk.matchSec() > 0.5, 8000, 'the next match did not start'); t.same(await late(0), 'Draw at sunrise', 'the results at 12:00 when nobody did anything');
    },
    'a knockout costs what you carry but not your gear, and the other one gets the copper': async t => {
      await start(t); await still(t); await t.eval(() => { const e = [...__bunk.ents.values()].find(e => e.team === 1); Object.assign(e, { kind: 'bot', ai: null, hp: 2, shield: 0 }); e.cur.cu = 7; e.pos.set(56.5, 18.01, 50); e.vel.set(0, 0, 0); __bunk.me.cur.cu = 0; window.__one = e; }); await lookAt(t, 56.5, 19, 50, [56.5, 18.01, 52]); await t.page.mouse.move(683, 384); await t.page.mouse.down(); await t.run(120); await t.page.mouse.up();
      t.same(await t.eval(() => [__one.alive, __one.out, __one.cur.cu]), [false, false, 0], 'the one you hit: alive, out for good, and its copper'); t.same((await me(t)).cu, 7, 'your copper after knocking out someone who had 7');
      await t.eval(() => { const s = __BF.TEAMS[0].stall; __one.kind = 'dummy'; __bunk.tp(s[0] - 2, 18.01, s[1]); __bunk.give('cu', 60); }); await t.key('e'); for (const id of ['armor', 'blade', 'felt']) await t.press(`#sgrid [data-id=${id}]`); await t.key('e'); const had = await t.eval(() => { const m = __bunk.me; return [m.armor, m.blade, m.inv.felt > 0, m.cur.cu > 0]; }); t.same(had, [1, 1, true, true], 'armour, blade, felt and copper after shopping');
      await t.eval(() => __bunk.tp(56, -30, 30)); await t.needs(() => !__bunk.me.alive, 1000, 'falling into the clouds did nothing'); await t.needs(() => __bunk.me.alive, 6000, 'you never woke up'); t.same(await t.eval(() => { const m = __bunk.me; return [m.armor, m.blade, m.inv.felt, m.cur.cu]; }), [1, 1, 0, 0], 'armour, blade, felt and copper after waking up');
    },
    'Duos goes on while your team-mate is still in, and the choice stays': async t => {
      await t.press('#segSize [data-v="2"]'); await t.press('#segDiff [data-v="2"]'); await start(t); await still(t); t.same(await t.eval(() => [__bunk.ents.size, [...__bunk.ents.values()].filter(e => e.team === 0).length, __bunk.G.R.diff]), [8, 2, 2], 'sleepers, sleepers in your team, and how good the bots are (2: Hard)');
      await t.eval(() => { __bunk.skip(5); __bunk.G.beds[0] = 0; __bunk.tp(56, -30, 30); }); await t.needs(() => __bunk.me.out, 1000, 'a fall without a bed was not final'); await t.run(1500); t.need(await t.eval(() => __bunk.G.mode === 'play'), 'the match ended while your team-mate was still in');
      await t.eval(() => { const e = [...__bunk.ents.values()].find(e => e.team === 0 && e !== __bunk.me); e.alive = false; e.out = true; }); await over(t); t.same(await t.text('#oTitle'), 'Knocked out', 'the results after both went out'); await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('#segSize .on, #segDiff .on')].map(b => b.dataset.v)), ['2', '2'], 'the choices after opening the game again');
    },
    [STALL]: async t => {
      await start(t); await still(t); await t.eval(() => { const s = __BF.TEAMS[0].stall; __bunk.tp(s[0] - 2, 18.01, s[1]); }); await t.run(300); await esc(t); await t.needs(() => __bunk.G.paused, 1000, 'it did not pause'); await t.key('e'); if (await t.seen('#bShopX')) await t.press('#bShopX');
      t.check(await t.eval(() => !__bunk.G.paused || !document.querySelector('#sPause').hidden), 'the game stands still with nothing on screen to go on');
    },
    'you can bridge over the clouds a block at a time, and take blocks out again, but not the island': async t => {
      await start(t); await still(t); const look = (x, pitch) => t.eval(([x, pitch]) => { __bunk.tp(x, 18.01, 17.5); __bunk.look(Math.PI / 2, pitch); }, [x, pitch]), row = () => t.eval(() => { let n = 0; for (let x = 30; x < 56; x++) if (__bunk.get(x, 17, 17) === __BF.TEAMS[0].id + 5) n++; return n; });
      await t.eval(() => { __bunk.me.inv.felt = 12; }); await t.page.mouse.move(683, 384); await t.key('2'); await look(51.5, -1.1); const edge = await t.eval(() => { let x = 51; while (__bunk.get(x, 17, 17)) x--; return x; }); await t.page.mouse.down({ button: 'right' }); await t.page.keyboard.down('w'); await t.run(1700); await t.page.keyboard.up('w'); await t.page.mouse.up({ button: 'right' }); await t.run(200);
      const [x, y, felt] = await t.eval(() => [__bunk.me.pos.x, __bunk.me.pos.y, __bunk.me.inv.felt]), n = await row(); t.check(x < edge - 3 && y > 17.9, `walking off the edge at ${edge + 1} with Place held got you to ${x.toFixed(1)}, ${y.toFixed(1)} high (the ground is 18)`); t.check(n > 3 && felt === 12 - n, `${n} blocks in the bridge, and ${felt} left of 12`);
      const dig = async (x, ms) => { await lookAt(t, x + 0.5, 18, 17.5, [edge + 2.5, 18.01, 17.5]); await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); await t.run(50); return t.eval(x => __bunk.get(x, 17, 17) > 0, x); }; t.same(await dig(edge, 1500), false, 'the first block of the bridge after a second and a half of hitting it'); t.same(await dig(edge + 1, 4000), true, 'the edge of the island after four seconds of hitting it');
    },
    'the forge gives copper while you stand on it, saves some up while you are away, and gives double with the upgrade': async t => {
      await start(t); await still(t); const forge = () => t.eval(() => { const g = __BF.TEAMS[0].gen; __bunk.tp(g[0] + 0.5, 18.01, g[1] + 0.5); }), cu = () => t.eval(() => __bunk.me.cur.cu), away = async sec => { const a = await cu(); await t.eval(() => { const s = __BF.TEAMS[0].stall; __bunk.tp(s[0] - 2, 18.01, s[1]); }); await t.eval(s => { __bunk.skip(s); }, sec); await t.run(100); const b = await cu(); await forge(); await t.run(50); return [b - a, await cu() - b]; }, stand = async () => { await forge(); await t.run(100); const a = await cu(); await t.run(8000); return await cu() - a; };
      const one = await stand(); t.check(one > 3, `eight seconds on the forge gave ${one} copper`); const [none, some] = await away(20), [, much] = await away(150), [, most] = await away(200); t.same(none, 0, 'copper from the forge while away from it'); t.check(some > one && much > some && most === much, `waiting on the forge after 20, 150 and 200 seconds away: ${some}, ${much} and ${most} copper (it should fill up and stop)`);
      await t.eval(() => { const s = __BF.TEAMS[0].stall; __bunk.tp(s[0] - 2, 18.01, s[1]); __bunk.give('mo', 20); }); await t.key('e'); await t.press('#sgrid [data-id=up_f]'); await t.press('#bShopX'); const two = await stand(); t.check(Math.abs(two - 2 * one) < 3, `eight seconds gave ${one} copper before the faster forge, and ${two} with it`);
    },
    'a better blade hits harder, armour takes part of a blow, and hits right after each other count once': async t => {
      await start(t); await still(t); await t.eval(() => { window.__one = [...__bunk.ents.values()].find(e => e.team === 1); }); await t.page.mouse.move(683, 384);
      const place = fresh => t.eval(fresh => { Object.assign(__one, { kind: 'bot', shield: 0, onGround: true }); if (fresh) Object.assign(__one, { hp: 20, hurtUntil: 0, iframeT: 0 }); __one.pos.set(56.5, 18.01, 50); __one.vel.set(0, 0, 0); }, fresh).then(() => lookAt(t, 56.5, 19, 50, [56.5, 18.01, 52])), click = async () => { await t.page.mouse.down(); await t.page.mouse.up(); const lost = await t.eval(() => { __one.kind = 'dummy'; return +(20 - __one.hp).toFixed(2); }); await t.run(50); return lost; };
      const hurt = () => t.eval(() => { const m = __bunk.me; Object.assign(m, { hp: 20, hurtUntil: 0, iframeT: 0, shield: 0 }); __one.atkCd = 0; __one.pos.set(56.5, 18.01, 50); __bunk.tryAttack(__one, m); return +(20 - m.hp).toFixed(2); }), buy = async id => { await t.eval(() => { const s = __BF.TEAMS[0].stall; __bunk.tp(s[0] - 2, 18.01, s[1]); __bunk.give('cu', 60); }); await t.key('e'); await t.press(`#sgrid [data-id=${id}]`); await t.press('#bShopX'); };
      await place(true); const stick = await click(); await buy('blade'); await place(true); const blade = await click(); t.check(stick > 0 && blade > stick, `a hit takes ${stick} with the stick and ${blade} with the first blade from the stall`);
      await place(); t.same(await click(), blade, 'what it lost in all after another hit straight away'); await t.run(500); await place(); t.same(await click(), 2 * blade, 'the same after one more, half a second later'); await lookAt(t, 56.5, 19, 50, [56.5, 18.01, 52]); const bare = await hurt(); await buy('armor'); await lookAt(t, 56.5, 19, 50, [56.5, 18.01, 52]); const vest = await hurt(); t.check(bare > 0 && vest > 0 && vest < bare, `a blow takes ${bare} from you, and ${vest} with the first armour from the stall`);
    },
    'if you just stand there, a bot crosses over, breaks your bed and knocks you out': async t => {
      await start(t); await t.eval(() => { while (__bunk.G.mode === 'play' && __bunk.matchSec() < 450) __bunk.run(1); }); const [bed, by, end] = await t.eval(() => [__bunk.G.beds[0], [...__bunk.ents.values()].reduce((n, e) => n + (e.kind === 'bot' ? e.bedsBroken : 0), 0), Math.round(__bunk.matchSec())]); t.same(bed, 0, 'your bed after seven and a half minutes'); t.check(by > 0, 'none of the bots has broken a bed'); t.check(end < 450, 'nobody knocked you out in seven and a half minutes'); await over(t); t.same(await t.text('#oTitle'), 'Knocked out', 'the results');
    },
    'a honey bun gives health back up to full, and is not eaten when nothing is wrong with you': async t => {
      await start(t); await still(t); await buy(t, { ag: 20 }, ['bun', 'bun', 'bun']); await lookAt(t, 56.5, 24, 46, [56.5, 18.01, 52]); await hold(t, 'bun');
      const eat = async hp => { await t.eval(hp => { __bunk.me.hp = hp; }, hp); await use(t, 60); const r = await t.eval(() => [__bunk.me.hp, __bunk.me.inv.bun]); await t.run(600); return r; };
      const [full, kept] = await eat(20); t.same([full, kept], [20, 3], 'health and buns after trying to eat one at full health'); const [hp, left] = await eat(4); t.check(hp > 9 && hp < 16, `a bun took you from 4 health to ${hp.toFixed(1)}`); t.same(left, 2, 'buns left of 3 after eating one'); t.same(await eat(17), [20, 1], 'health and buns after eating one with 17 health');
    },
    'the bow hits from afar, harder the longer you draw, an arrow a shot, and a wall stops it': async t => {
      await start(t); await still(t); await buy(t, { ag: 20 }, ['bow']); await hold(t, 'bow');
      const shot = async ms => { await foe(t, 56.5, 44); await lookAt(t, 56.5, 19.3, 44, [56.5, 18.01, 52]); await use(t, ms); await t.run(700); return t.eval(() => [20 - __one.hp, __bunk.me.inv.arrow]); }, had = await t.eval(() => __bunk.me.inv.arrow);
      const [long, l1] = await shot(1200), [short, l2] = await shot(350); t.check(short > 0 && long > short * 1.3, `from eight blocks away a short draw takes ${short.toFixed(1)} and a full one ${long.toFixed(1)}`); t.same([had - l1, l1 - l2], [1, 1], 'arrows used by each shot');
      await t.eval(() => { for (let y = 18; y < 22; y++) for (let x = 55; x < 58; x++) __bunk.setBlock(x, y, 47, 10); }); const [wall, l3] = await shot(1200); t.same([wall, l2 - l3], [0, 1], 'what a full draw takes through a brick wall, and the arrows used');
    },
    'a pick is for bricks, an axe for planks and shears for felt': async t => {
      await start(t); await still(t); await buy(t, { cu: 60 }, ['pick', 'axe', 'shears']);
      const secs = async (it, b) => { await hold(t, it); await t.eval(b => { __bunk.setBlock(56, 19, 50, b); }, b); await lookAt(t, 56.5, 19.5, 50.5, [56.5, 18.01, 53]); await t.page.mouse.down(); let n = 0; while (n < 60 && await t.eval(() => __bunk.get(56, 19, 50) > 0)) { await t.run(100); n++; } await t.page.mouse.up(); await t.run(100); return n / 10; };
      const brick = [await secs('pick', 10), await secs('axe', 10)], plank = [await secs('axe', 9), await secs('pick', 9)], felt = [await secs('shears', 5), await secs('pick', 5)];
      for (const [what, tool, other, [a, b]] of [['bricks', 'pick', 'axe', brick], ['planks', 'axe', 'pick', plank], ['felt', 'shears', 'pick', felt]]) t.check(b < 6 && a < b * 0.75, `${what} took ${a} s with the ${tool} and ${b} s with the ${other}`);
    },
    'a bridge seed grows a bridge you can walk on, and an ember blows felt apart and throws people back': async t => {
      await start(t); await still(t); await buy(t, { ag: 4, cu: 80 }, ['seed', 'ember', 'ember']); await hold(t, 'seed'); await t.eval(() => { __bunk.tp(51.5, 18.01, 17.5); __bunk.look(Math.PI / 2, 0); }); const edge = await t.eval(() => { let x = 51; while (__bunk.get(x, 17, 17)) x--; return x; });
      await use(t, 60); await t.run(2700); t.same(await t.eval(() => __bunk.me.inv.seed), 0, 'seeds left of one after throwing it'); await t.key('w', 2200); const [x, y] = await t.eval(() => [__bunk.me.pos.x, __bunk.me.pos.y]); t.check(x < edge - 4 && y > 17.9, `walking on after the seed got you to ${x.toFixed(1)}, ${y.toFixed(1)} high (the edge is at ${edge + 1}, the ground 18 high)`);
      await foe(t, 56.5, 45.5); await t.eval(() => { __bunk.setBlock(56, 18, 47, 6); __bunk.setBlock(56, 19, 47, 6); __bunk.setBlock(57, 18, 47, 10); }); await hold(t, 'ember'); await lookAt(t, 56.5, 19.3, 47.5, [56.5, 18.01, 53]); await t.eval(() => { __bunk.me.hp = 20; }); await use(t, 60); await t.run(700);
      const r = await t.eval(() => [__bunk.get(56, 18, 47), __bunk.get(56, 19, 47), __bunk.get(57, 18, 47), 20 - __one.hp, __one.vel.z, __bunk.me.hp]); t.same(r.slice(0, 3), [0, 0, 10], 'two blocks of felt and a brick after an ember hit them (0: gone)'); t.check(r[3] > 1 && r[4] < -1, `the one behind the felt lost ${r[3].toFixed(1)} health and is thrown back at ${(-r[4]).toFixed(1)}`); t.same(r[5], 20, 'your health, five blocks away');
      await lookAt(t, 56.5, 18, 52, [56.5, 18.01, 53]); await t.run(500); await use(t, 60); await t.run(300); const own = await t.eval(() => 20 - __bunk.me.hp); t.check(own > 0 && own < 1.5, `an ember at your own feet took ${own.toFixed(1)} health`);
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#iName', t.uid.slice(0, 8)); await t.press('#bOnline'); await t.page.fill('#iRoom', room); await t.press('#bJoin'); await t.needs(() => !document.querySelector('#sLobby').hidden, 15000, 'could not get into the room: ' + await t.text('#onMsg')); },
    players: () => 1 + [...__bunk.Net.others.keys()].filter(k => __bunk.Net.live(k)).length,
    then: async (a, b, both) => {
      await a.press('#bStart'); const on = () => __bunk.G.mode === 'play' && __bunk.me && __bunk.matchSec() > 0.3; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'the match did not start in both windows');
      await both(500); const at = (t, id) => t.eval(id => { const e = [...__bunk.ents.values()].find(e => (id ? e.kind === 'remote' : e.kind === 'me')); return [e.pos.x, e.pos.z]; }, id); await a.page.keyboard.down('w'); await both(700); await a.page.keyboard.up('w'); await both(1000);
      const [p, q] = [await at(a, 0), await at(b, 1)]; a.check(Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5, `the other window sees you ${Math.hypot(p[0] - q[0], p[1] - q[1]).toFixed(1)} blocks from where you are`);
      await a.eval(() => { __bunk.setBlock(56, 18, 40, 5); }); await both(800); a.same(await b.eval(() => __bunk.get(56, 18, 40)), 5, 'a block placed in one window, in the other');
    },
  },
  breaks: [
    { name: 'the pause does not stop the clock', find: 'if (G.paused) stopped = stopped || t; else', put: '', test: 'a pause stops the match clock and the bots' },
    { name: 'nobody wakes up', find: 'if (fin) e.out = true; else', put: 'e.out = true;', test: 'you wake up again only while your bed stands' },
    { name: 'a lost bed does not matter', find: 'const fin = !G.beds[e.team];', put: 'const fin = false;', test: 'you wake up again only while your bed stands' },
    { name: 'beds take forever', find: 'if (mine.p >= need) {', put: 'if (mine.p >= need * 9) {', test: 'break a bed, knock out the last one, and you win' },
    { name: 'wins are not counted', find: "if (won) { stat('add', 'wins');", put: 'if (won) {', test: 'break a bed, knock out the last one, and you win' },
    { name: 'the stall gives credit', find: "if (e.cur[p[0]] < p[1]) return 'poor';", put: '', test: 'the stall sells for copper, and only if you have it' },
    { name: 'the bell breaks nothing', find: "if (G.beds[t]) breakBed(t, 'bell');", put: '', test: 'the morning bell at 9:00 breaks every bed' },
    { name: 'the pause does not stop the match', find: 'if (!(G.solo && G.paused)) {', put: 'if (true) {', test: 'a pause stops the match clock and the bots' },
    { name: 'sunrise never comes', find: 'if (ms >= SUN_S) {', put: 'if (false) {', test: 'at sunrise the team with the most knockouts wins, and a tie is a draw' },
    { name: 'knockouts do not count at sunrise', find: 'b.up - a.up || b.ko - a.ko', put: 'b.up - a.up || a.ko - b.ko', test: 'at sunrise the team with the most knockouts wins, and a tie is a draw' },
    { name: 'the copper of a knockout is lost', find: 'if (simLocal(k)) { k.cur.cu += ev.cu || 0;', put: 'if (simLocal(k)) {', test: 'a knockout costs what you carry but not your gear, and the other one gets the copper' },
    { name: 'a knockout takes your gear too', find: 'e.alive = false; e.hp = 0;\n', put: 'e.alive = false; e.hp = 0; e.blade = e.armor = 0;\n', test: 'a knockout costs what you carry but not your gear, and the other one gets the copper' },
    { name: 'a team is out when one of it is', find: 'return mem.some(e => !e.out);', put: 'return mem.every(e => !e.out);', test: 'Duos goes on while your team-mate is still in, and the choice stays' },
    { name: 'Solos or Duos is not remembered', find: "store.set('size', S.size);", put: '', test: 'Duos goes on while your team-mate is still in, and the choice stays' },
    { name: 'blocks are not sent', find: 'if (!fromNet) Net.writeBlock(x, y, z, t);', put: '', test: 'online' },
    { name: 'blocks cost nothing', find: 'me.inv[it]--; swing(me); placeCd = PLACE_CD;', put: 'swing(me); placeCd = PLACE_CD;', test: 'you can bridge over the clouds a block at a time, and take blocks out again, but not the island' },
    { name: 'nothing is put under your feet', find: 'return me.pitch < -0.4 ? assistCell() : null;', put: 'return null;', test: 'you can bridge over the clouds a block at a time, and take blocks out again, but not the island' },
    { name: 'the forge never fills up', find: 'n = Math.min(gn.cap, ticks - (e.genLast[gn.id] || 0));', put: 'n = ticks - (e.genLast[gn.id] || 0);', test: 'the forge gives copper while you stand on it, saves some up while you are away, and gives double with the upgrade' },
    { name: 'the faster forge is no faster', find: 'const mult = gn.team >= 0 && G.up[gn.team].f ? 2 : 1;', put: 'const mult = 1;', test: 'the forge gives copper while you stand on it, saves some up while you are away, and gives double with the upgrade' },
    { name: 'every blade is a stick', find: '(BLADE_D[e.blade] +', put: '(BLADE_D[0] +', test: 'a better blade hits harder, armour takes part of a blow, and hits right after each other count once' },
    { name: 'armour does nothing', find: 'e.hp -= d * (1 - ARMOR_R[e.armor]);', put: 'e.hp -= d;', test: 'a better blade hits harder, armour takes part of a blow, and hits right after each other count once' },
    { name: 'every hit counts, however fast', find: 'HURT_S = 0.42', put: 'HURT_S = 0', test: 'a better blade hits harder, armour takes part of a blow, and hits right after each other count once' },
    { name: 'bots place no blocks', find: 'function botPlace(e, x, y, z) {', put: 'function botPlace(e, x, y, z) { return false;', test: 'if you just stand there, a bot crosses over, breaks your bed and knocks you out' },
    { name: 'a bun does nothing', find: "me.inv.bun--; me.hp = Math.min(HP_MAX, me.hp + 8); sfx('eat');", put: "me.inv.bun--; sfx('eat');", test: 'a honey bun gives health back up to full, and is not eaten when nothing is wrong with you' },
    { name: 'a bun is eaten at full health', find: 'if (me.hp < HP_MAX) { me.inv.bun--;', put: 'if (true) { me.inv.bun--;', test: 'a honey bun gives health back up to full, and is not eaten when nothing is wrong with you' },
    { name: 'a bun is never used up', find: "me.inv.bun--; me.hp = Math.min(HP_MAX, me.hp + 8); sfx('eat');", put: "me.hp = Math.min(HP_MAX, me.hp + 8); sfx('eat');", test: 'a honey bun gives health back up to full, and is not eaten when nothing is wrong with you' },
    { name: 'every shot is as hard', find: '(ARROW_D[0] + (ARROW_D[1] - ARROW_D[0]) * pr.k)', put: 'ARROW_D[1]', test: 'the bow hits from afar, harder the longer you draw, an arrow a shot, and a wall stops it' },
    { name: 'arrows never run out', find: 'e.inv.arrow--; swing(e);', put: 'swing(e);', test: 'the bow hits from afar, harder the longer you draw, an arrow a shot, and a wall stops it' },
    { name: 'arrows go through walls', find: 'if (!done && get(Math.floor(pr.p.x), Math.floor(pr.p.y), Math.floor(pr.p.z)) !== 0) { done = true; stickArrow(pr, dt); }', put: '', test: 'the bow hits from afar, harder the longer you draw, an arrow a shot, and a wall stops it' },
    { name: 'a pick is no help', find: "(held === 'pick' ? PICK_MULT[e.pickT] : 1)", put: '1', test: 'a pick is for bricks, an axe for planks and shears for felt' },
    { name: 'an axe is no help', find: "(held === 'axe' ? AXE_MULT[e.axeT] : 1)", put: '1', test: 'a pick is for bricks, an axe for planks and shears for felt' },
    { name: 'shears are no help', find: "held === 'shears' && e.shears ? 5 :", put: '', test: 'a pick is for bricks, an axe for planks and shears for felt' },
    { name: 'a seed grows nothing', find: 'setBlock(cx, pr.fy, cz, B.FELT + pr.team); pr.placed++;', put: 'pr.placed++;', test: 'a bridge seed grows a bridge you can walk on, and an ember blows felt apart and throws people back' },
    { name: 'an ember leaves felt alone', find: 'if ((isFelt(t) || t === B.PLANK) && breakable(bx, byy, bz))', put: 'if (false)', test: 'a bridge seed grows a bridge you can walk on, and an ember blows felt apart and throws people back' },
    { name: 'an ember hurts nobody', find: 'routeHit(e, self ? 0.5 : 1 + 6 * f,', put: 'if (self) routeHit(e, self ? 0.5 : 1 + 6 * f,', test: 'a bridge seed grows a bridge you can walk on, and an ember blows felt apart and throws people back' },
    { name: 'your own ember hits you as hard', find: 'routeHit(e, self ? 0.5 : 1 + 6 * f,', put: 'routeHit(e, 1 + 6 * f,', test: 'a bridge seed grows a bridge you can walk on, and an ember blows felt apart and throws people back' },
  ],
};
