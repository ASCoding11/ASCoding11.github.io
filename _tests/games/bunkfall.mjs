// Bed Battles (bunkfall)
import { onlineTest } from '../lib/online.mjs';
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

// the mouse over the game; moving it there turns your view, so give that a frame before you aim
const center = async t => { await t.page.mouse.move(683, 384); await t.run(50); };
// the first sleeper of the other team, window.__one: it stands where you put it for as long as this lasts, and can be hurt
const other = t => t.eval(() => { window.__one = [...__bunk.ents.values()].find(e => e.team === 1); });
const stand = async (t, ms, [x, z], fresh) => {
  await t.eval(([x, z, fresh]) => { __one.kind = 'bot'; if (fresh) Object.assign(__one, { hp: 20, shield: 0, hurtUntil: 0, iframeT: 0 }); }, [x, z, fresh]);
  for (let i = 0; i < ms; i += 50) { await t.eval(([x, z]) => { for (const k in __one.inv) __one.inv[k] = 0; __one.atkCd = __one.ai.placeCd = 99; __one.pos.set(x, 18.01, z); __one.vel.set(0, 0, 0); }, [x, z]); await t.run(50); }
  return t.eval(() => { __one.kind = 'dummy'; return +(20 - __one.hp).toFixed(2); });
};
const drop = async (t, high) => { await t.eval(h => { const m = __bunk.me; m.shield = 0; m.hp = 20; m.regenT = 0; __bunk.tp(56.5, 18.01 + h, 51.5); }, high); await t.run(100); await t.needs(() => __bunk.me.onGround || !__bunk.me.alive, 4000, 'you never landed'); return +(20 - (await me(t)).hp).toFixed(1); };

const ROOM = {
  join: async (t, room) => { await t.page.fill('#iName', t.uid.slice(0, 8)); await t.press('#bOnline'); await t.page.fill('#iRoom', room); await t.press('#bJoin'); await t.needs(() => !document.querySelector('#sLobby').hidden, 15000, 'could not get into the room: ' + await t.text('#onMsg')); },
  players: () => 1 + [...__bunk.Net.others.keys()].filter(k => __bunk.Net.live(k)).length,
};
const onlinePlay = () => __bunk.G.mode === 'play' && !!__bunk.me && __bunk.matchSec() > 0.3;
const go = async (a, b, both, bots) => {
  if (!bots) { await a.press('#lFill [data-v="0"]'); a.need(await both(4000, () => b.eval(() => document.querySelector('#lFill .on').dataset.v === '0')), 'the other window never saw that the host turned the bots off'); }
  await a.press('#bStart'); a.need(await both(15000, async () => await a.eval(onlinePlay) && await b.eval(onlinePlay)), 'the match did not start in both windows'); await both(2000);
};
const online = then => ({ spec: { online: { ...ROOM, then } }, test: onlineTest });

const RICH = { cu: 99, ag: 99, mo: 99 };
const SNEAK = 'sneaking keeps you on the edge, walking takes you over it', FALL = 'a long fall hurts and a short one does not', HEAL = 'left alone you get better by yourself, and faster at home with the upgrade', TOOLS = 'your tools are still yours after a knockout, the bow and the pillow are not';
const HITS = 'the pillow pushes more than it hurts, and a hit while falling hurts more', SHARP = 'Sharp blades hit harder and are sold once', KEPT = 'the settings and your name stay', LEAVE = 'leaving a match and starting another gives a new one';
const WIN = 'online, a broken bed and the last knockout end the match for both', HOST = 'online, the match and its bots go on when the host leaves', BACK = 'online, opening the page again puts you back with your things';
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
    [SNEAK]: async t => {
      await start(t); await still(t); const x0 = await t.eval(() => { let x = 51; while (__bunk.get(x, 17, 17)) x--; __bunk.tp(x + 2.5, 18.01, 17.5); __bunk.look(Math.PI / 2, -0.3); return x + 1; }); await t.page.keyboard.down('Shift'); await t.page.keyboard.down('w'); await t.run(3000);
      const [x, y] = await t.eval(() => [__bunk.me.pos.x, __bunk.me.pos.y]); t.check(x < x0 + 0.5 && y > 17.9, `three seconds of sneaking to the edge at ${x0} got you to ${x.toFixed(2)}, ${y.toFixed(1)} high (the ground is 18)`); await t.page.keyboard.up('Shift'); await t.run(1200); await t.page.keyboard.up('w'); t.check(await t.eval(() => __bunk.me.pos.y < 17 || !__bunk.me.alive), 'walking on without sneaking did not take you over the edge');
    },
    [FALL]: async t => {
      await start(t); await still(t); const [low, high, higher] = [await drop(t, 3), await drop(t, 8), await drop(t, 14)]; t.same(low, 0, 'health lost in a fall of 3 blocks'); t.check(high > 0 && higher > high, `a fall of 8 blocks took ${high}, and one of 14 took ${higher}`); await drop(t, 40); t.same((await me(t)).alive, false, 'alive after a fall of 40 blocks');
    },
    [HEAL]: async t => {
      await start(t); await still(t);
      const lost = await drop(t, 10), hurt = 20 - lost; t.check(lost > 0, 'the fall did not hurt'); await t.run(3000); t.same((await me(t)).hp, hurt, 'health three seconds after the fall'); await t.run(5000); const later = (await me(t)).hp; t.check(later > hurt + 0.5 && later < 20, `health went from ${hurt} to ${later.toFixed(1)} in eight seconds`);
      await buy(t, RICH, ['up_h']); await t.eval(() => { Object.assign(__bunk.me, { hp: 5, regenT: 0 }); }); await t.run(3000); const home = (await me(t)).hp; t.check(home > 6.5, `with the healing upgrade, three seconds on your island took you from 5 health to ${home.toFixed(1)}`);
    },
    [HITS]: async t => {
      await start(t); await still(t); await other(t); await buy(t, RICH, ['pillow']); await center(t); const hit = async jump => { await stand(t, 50, [56.5, 50], true); await lookAt(t, 56.5, 19, 50, [56.5, 18.01, 52]); if (jump) { await t.key(' '); await t.needs(() => !__bunk.me.onGround && __bunk.me.vel.y < -1.5, 2000, 'you never came down from a jump'); await t.eval(() => { __one.pos.set(56.5, 18.01, 50); __bunk.look(0, Math.atan2(19 - __bunk.me.pos.y - 1.55, 2)); }); } await t.eval(() => { __one.kind = 'bot'; __one.vel.set(0, 0, 0); }); await t.page.mouse.down(); await t.page.mouse.up(); const r = await t.eval(() => { __one.kind = 'dummy'; return [+(20 - __one.hp).toFixed(2), Math.hypot(__one.vel.x, __one.vel.z)]; }); await t.run(600); return r; };
      await hold(t, 'blade'); const [d, push] = await hit(), [fall] = await hit(true); await hold(t, 'pillow'); const [soft, far] = await hit(); t.check(d > 0 && fall > 1.2 * d, `a hit takes ${d}, and one while falling ${fall}`); t.check(soft > 0 && soft < d && far > 1.2 * push, `the pillow takes ${soft} and pushes at ${far.toFixed(1)}; the blade takes ${d} and pushes at ${push.toFixed(1)}`);
    },
    [TOOLS]: async t => {
      await start(t); await still(t); await buy(t, RICH, ['shears', 'axe', 'pick', 'bow', 'pillow']); const has = () => t.eval(() => { const m = __bunk.me; return [m.shears, m.axeT, m.pickT, m.inv.bow, m.inv.pillow].map(Number); }); t.same(await has(), [1, 1, 1, 1, 1], 'shears, axe, pick, bow and pillow after buying them');
      await t.eval(() => __bunk.tp(56, -30, 30)); await t.needs(() => !__bunk.me.alive, 1000, 'falling into the clouds did nothing'); await t.needs(() => __bunk.me.alive, 6000, 'you never woke up'); t.same(await has(), [1, 1, 1, 0, 0], 'the same five after waking up');
    },
    [SHARP]: async t => {
      await start(t); await still(t); await other(t); await center(t); const hit = async () => { await stand(t, 50, [56.5, 50], true); await lookAt(t, 56.5, 19, 50, [56.5, 18.01, 52]); await t.eval(() => { __one.kind = 'bot'; }); await t.page.mouse.down(); await t.page.mouse.up(); const d = await t.eval(() => { __one.kind = 'dummy'; return +(20 - __one.hp).toFixed(2); }); await t.run(600); return d; };
      const plain = await hit(); await buy(t, RICH, ['up_s']); const sharp = await hit(); t.check(plain > 0 && sharp > plain, `a hit takes ${plain}, and ${sharp} with Sharp blades`); await buy(t, RICH, []); const mo = () => t.eval(() => __bunk.me.cur.mo), a = await mo(); await buy(t, RICH, ['up_s']); t.same(await mo(), a + 99, 'moonstone after trying to buy it again (99 more was given)'); t.same(await hit(), sharp, 'what a hit takes after trying to buy it again');
    },
    [KEPT]: async t => {
      const want = { segGfx: '0', segSens: '1.5', segSnd: '0', segShake: '0' }, on = () => t.eval(ids => ids.map(id => document.querySelector(`#${id} .on`).dataset.v), Object.keys(want)); await t.page.fill('#iName', 'Dreamer'); await t.press('#bSet'); t.check((await on()).every((v, i) => v !== Object.values(want)[i]), 'one of the settings already was what this test changes it to'); for (const [id, v] of Object.entries(want)) await t.press(`#${id} [data-v="${v}"]`); await t.press('#bSetBack');
      await t.load(true); await t.press('#bSet'); t.same(await on(), Object.values(want), 'graphics, mouse speed, sound and shake after opening the game again'); await t.press('#bSetBack'); t.same(await t.eval(() => document.querySelector('#iName').value), 'Dreamer', 'your name after opening the game again');
    },
    [LEAVE]: async t => {
      await start(t); await still(t); await buy(t, RICH, ['armor', 'up_f']); await t.eval(() => { __bunk.setBlock(56, 18, 40, 5); __bunk.breakBed(1, 'me'); __bunk.me.kills = 3; __bunk.skip(60); }); await t.run(200); await esc(t); await t.press('#bQuit'); t.need(await t.seen('#bSolo'), 'leaving did not go back to the menu'); await t.run(500); await start(t);
      t.same(await t.eval(() => { const m = __bunk.me; return [__bunk.get(56, 18, 40), __bunk.G.beds.join(), m.kills, m.armor, m.cur.mo, __bunk.G.up[0].f || 0, __bunk.matchSec() < 5, __bunk.ents.size]; }), [0, '1,1,1,1', 0, 0, 0, 0, true, 4], 'the block you placed, beds, knockouts, armour, moonstone, upgrade, a new clock and sleepers in the next match');
    },
    [WIN]: online(async (a, b, both) => {
      await go(a, b, both, false); a.same(await a.eval(() => [__bunk.me.team, __bunk.ents.size]), [0, 2], 'the team of the host, and sleepers in a match of two without bots'); await b.eval(() => __bunk.tp(56.5, 18.01, 50)); await both(500);
      const [x, z] = await a.eval(() => __BF.TEAMS[1].bed); await a.page.mouse.move(683, 384); await both(100); if (!await a.eval(() => !!document.pointerLockElement)) { await a.page.mouse.click(683, 384); await both(100); } await lookAt(a, x + 0.5, 18.3, z + 0.5, [x - 1.2, 18.01, z + 0.5]); await a.page.mouse.down(); await both(2100); await a.page.mouse.up(); await both(800); a.same([await a.eval(() => __bunk.G.beds.slice(0, 2).join()), await b.eval(() => __bunk.G.beds.slice(0, 2).join())], ['1,0', '1,0'], 'beds of the two teams, in the window that broke one and in the other');
      await b.eval(() => { __bunk.tp(56.5, 18.01, 50); __bunk.me.hp = 2; }); await lookAt(a, 56.5, 19, 50, [56.5, 18.01, 52]); await both(700); await a.page.mouse.down(); await both(100); await a.page.mouse.up(); const over = () => !document.querySelector('#sOver').hidden; a.need(await both(15000, async () => await a.eval(over) && await b.eval(over)), 'the results did not come in both windows after the last knockout');
      a.same(await a.text('#oTitle'), 'Your team wins!', 'the results of the winner'); a.check(!/^Your team/.test(await b.text('#oTitle')), 'the one who lost is told the same'); await both(500); a.same([await stats(a), await stats(b)], [[1, 1, 1], [0, 0, 0]], 'wins, beds and final knockouts counted for the winner and for the other');
      await a.press('#bAgain'); a.need(await both(6000, async () => await a.eval(() => !document.querySelector('#sLobby').hidden) && await b.eval(() => !document.querySelector('#sLobby').hidden)), 'they did not both get back to the lobby'); await a.press('#bStart'); a.need(await both(15000, async () => await a.eval(onlinePlay) && await b.eval(onlinePlay)), 'the second match did not start in both windows'); a.same(await b.eval(() => __bunk.G.beds.slice(0, 2).join()), '1,1', 'beds in the second match');
    }),
    [HOST]: online(async (a, b, both) => {
      await go(a, b, both, true); const bots = () => b.eval(() => [...__bunk.ents.values()].filter(e => /bot$/.test(e.kind)).map(e => [e.pos.x, e.pos.z])), moved = async (ms, words) => { const p = await bots(); a.same(p.length, 2, 'bots in the other window'); let far = 0; await both(ms, async () => { const q = await bots(); q.forEach((v, i) => { if (p[i]) far = Math.max(far, Math.hypot(v[0] - p[i][0], v[1] - p[i][1])); }); return far > 1; }); a.check(far > 1, words); };
      await moved(9000, 'the bots stand still in the other window'); await esc(a); await a.press('#bQuit'); a.need(await both(15000, () => b.eval(() => __bunk.G.host)), 'nobody took over from the host who left'); await both(500); a.same(await b.eval(() => [__bunk.G.mode, [...__bunk.ents.values()].filter(e => e.kind === 'remote').length]), ['play', 0], 'the match in the other window, and sleepers of players who left'); await moved(12000, 'the bots stopped when the host left');
    }),
    [BACK]: online(async (a, b, both) => {
      await go(a, b, both, false); const things = () => b.eval(() => { const m = __bunk.me; return [m.team, m.armor, m.blade, m.cur.cu, m.inv.felt, m.kills, Math.round(m.pos.x), Math.round(m.pos.z)]; }); await b.eval(() => { const m = __bunk.me; Object.assign(m, { armor: 1, blade: 2, kills: 2 }); m.cur.cu = 9; m.inv.felt = 7; __bunk.tp(56.1, 18.01, 50.1); __bunk.setBlock(56, 18, 40, 6); }); await both(1600); const had = await things();
      await b.page.goto('about:blank'); await a.db.write([...a.db.pages.get(b.page)], null); await a.run(5000); a.same(await a.eval(() => __bunk.G.mode), 'play', 'the match, five seconds after the other one went away'); await b.load(); await b.run(Math.max(0, await a.eval(() => __clk.now) - await b.eval(() => __clk.now))); await b.press('#bOnline'); await b.page.fill('#iRoom', 'testroom'); await b.press('#bJoin'); a.need(await both(9000, () => b.eval(onlinePlay)), 'opening the page again did not lead back into the match'); a.same(await things(), had, 'team, armour, blade, copper, felt, knockouts and place after opening the page again'); a.same(await b.eval(() => __bunk.get(56, 18, 40)), 6, 'the block that was placed before'); await both(1500); a.same(await a.eval(() => [__bunk.G.mode, [...__bunk.ents.values()].filter(e => e.kind === 'remote' && e.alive).length]), ['play', 1], 'the match of the one who stayed, and the other sleeper in it');
    }),
  },
  online: {
    ...ROOM,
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
    { name: 'sneaking does not hold you', find: 'if (e.sneak && ground && e.vel.y <= 0 && supported(', put: 'if (false && supported(', test: SNEAK },
    { name: 'sneaking cannot be let go', find: "me.sneak = live && (held('sneak') || sneakToggle);", put: 'me.sneak = live;', test: SNEAK },
    { name: 'no fall hurts', find: 'if (d > FALL_SAFE) fallHurt(', put: 'if (false) fallHurt(', test: FALL },
    { name: 'every fall hurts', find: 'if (d > FALL_SAFE) fallHurt(e, Math.floor(d - 2.5));', put: 'if (d > 1) fallHurt(e, Math.ceil(d));', test: FALL },
    { name: 'nobody gets better', find: 'if (e.regenT > 4 || home)', put: 'if (home)', test: HEAL },
    { name: 'you get better straight away', find: 'if (e.regenT > 4 || home)', put: 'if (true)', test: HEAL },
    { name: 'the healing upgrade does nothing', find: 'home = G.up[e.team].h &&', put: 'home = false &&', test: HEAL },
    { name: 'the pillow hits like a blade', find: 'pillow ? PILLOW_D :', put: '', test: HITS },
    { name: 'the pillow does not push', find: 'if (pillow) kb *= PILLOW_KB;', put: '', test: HITS },
    { name: 'a falling hit is an ordinary one', find: '(crit ? CRIT : 1)', put: '1', test: HITS },
    { name: 'the bow survives a knockout', find: 'for (const k in e.inv) e.inv[k] = 0; e.held', put: 'e.held', test: TOOLS },
    { name: 'a knockout takes your tools', find: 'e.alive = false; e.hp = 0;\n', put: 'e.alive = false; e.hp = 0; e.axeT = e.pickT = e.shears = 0;\n', test: TOOLS },
    { name: 'Sharp blades does nothing', find: '(G.up[e.team].s ? 1 : 0)', put: '0', test: SHARP },
    { name: 'an upgrade can be bought twice', find: 'if (it.up) return G.up[e.team][it.up] ? null : it.cost;', put: 'if (it.up) return it.cost;', test: SHARP },
    { name: 'the mouse speed is forgotten', find: "store.set('sens', S.sens);", put: '', test: KEPT },
    { name: 'the sound comes back on', find: "store.set('snd', S.snd);", put: '', test: KEPT },
    { name: 'your name is forgotten', find: "store.set('name', S.name);", put: '', test: KEPT },
    { name: 'upgrades stay for the next match', find: 'G.up = [{}, {}, {}, {}]; G.bellRung', put: 'G.up = G.up || [{}, {}, {}, {}]; G.bellRung', test: LEAVE },
    { name: 'Quit does not leave', find: "$('bQuit').onclick = () => quitToMenu();", put: "$('bQuit').onclick = () => {};", test: LEAVE },
    { name: 'the other window keeps a broken bed', find: "breakBed(t, v.by || '', true);", put: '', test: WIN },
    { name: 'hits on other players are not sent', find: "else Net.ev(Object.assign({ k: 'h'", put: "else if (false) Net.ev(Object.assign({ k: 'h'", test: WIN },
    { name: 'the other window never hears the match is over', find: "if (G.R && G.R.id === v.id && G.mode === 'play') endRound(", put: "if (G.host && G.mode === 'play') endRound(", test: WIN },
    { name: 'the one who lost gets the win too', find: 'const won = me && w === me.team;', put: 'const won = !!me;', test: WIN },
    { name: 'nobody runs the bots after the host', find: "for (const e of ents.values()) if (e.kind === 'rbot') {", put: 'for (const e of []) {', test: HOST },
    { name: 'the bots of the host are not sent', find: 'o.bt = JSON.stringify(arr);', put: '', test: HOST },
    { name: 'a reload costs you everything', find: 'function carryOn() {', put: 'function carryOn() { return;', test: BACK },
    { name: 'a reload loses you the match', find: 'if (performance.now() - G.backT[t] < 10000) return true;', put: '', test: BACK },
    { name: 'embers break brick', find: '(isFelt(t) || t === B.PLANK) && breakable(bx, byy, bz)', put: 'breakable(bx, byy, bz)', test: 'a bridge seed grows a bridge you can walk on, and an ember blows felt apart and throws people back' },
    { name: 'the stall opens over the pause', find: 'if (G.paused) return;   // the stall', put: '// the stall', test: STALL },
  ],
};
