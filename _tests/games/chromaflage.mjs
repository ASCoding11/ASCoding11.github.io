// Chromaflage
import { onlineTest } from '../lib/online.mjs';
const walk = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
const paint = async t => {   // a stroke across your own body in the paint studio, in teal
  if (t.touch) await t.press('#tPaint'); else await t.key('p'); await t.needs(() => __cf.G.studio, 500, 'the paint studio did not open'); await t.run(700); await t.press('#recent button');
  const [x, y] = await t.eval(() => { const v = __cf.me.pos.clone(); v.y += __cf.heightOf(__cf.me) * 0.45; v.project(__cf.camera); const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }); await t.drag(x - 6, y - 30, x + 6, y + 30, 300);
};
const painted = () => { const d = __cf.me.av.paint.d; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] + 25 && d[i + 2] > d[i] + 20) n++; return n; };
const seek = async t => { await t.press('#pracSeek'); await t.run(1200); await t.eval(() => __cf.practiceReady()); await t.needs(() => __cf.G.rs.ph === 'seek' && !__cf.G.blind, 2000, 'the search did not begin'); };
// a hider bot in the open, on a side where nothing is in the way, with the sights on it (or over its head)
const aim = async (t, id, off = 0) => {
  const side = await t.eval(() => { const g = __cf, p = g.me.pos; for (let a = 0; a < 6.2; a += 0.52) { const x = Math.sin(a), z = Math.cos(a), free = (k, far) => [0.3, 1.2].every(y => !g.rayMap(p.x, p.y + y, p.z, x * k, 0, z * k, far, 'hard')); if (free(1, 4) && free(-1, 3.5)) return a; } return null; }); t.need(side !== null, 'no free side round the seeker');
  for (let i = 0; i < 4; i++) { await t.eval(([id, off, a]) => { const g = __cf, e = g.ents.get(id), m = g.me, c = g.camera.position; e.pos.set(m.pos.x + Math.sin(a) * 2.6, m.pos.y, m.pos.z + Math.cos(a) * 2.6); e.pose = 0; e.flat = 0; e.wall = 0; const dx = e.pos.x - c.x, dy = e.pos.y + g.heightOf(e) * 0.5 + off - c.y, dz = e.pos.z - c.z; g.camYaw = Math.atan2(-dx, -dz); g.camPitch = Math.atan2(dy, Math.hypot(dx, dz)); }, [id, off, side]); await t.run(50); }
};
const shoot = async (t, ms = 34) => { await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); await t.run(120); };
const FILL = 'alone in Quick match you play bots while the lobby stays open, and a real player brings the lobby back';
const node = a => ({ ...(a.db.at('rooms') && Object.values(a.db.at('rooms')).map(r => r.players && r.players[a.uid]).find(Boolean)) }), bots = t => t.eval(() => [...__cf.ents.values()].filter(e => e.bot).length);
const late = (t, s) => t.eval(s => { __cf.G.rs.t0 -= s * 1000; }, s);

// you, as far from where the seeker starts as the map goes
const away = () => { const s = __cf.MAP.seek, far = p => Math.hypot(p[0] - s[0], p[1] - s[1]), p = [...__cf.MAP.spawns].sort((a, b) => far(b) - far(a))[0]; __cf.me.pos.set(p[0], 0, p[1]); };

export default {
  ready: () => window.__cf && __cf.MAP,
  start: t => t.press('#pracHide'),
  playing: () => __cf.G.mode === 'practice' && !__cf.G.paused && !__cf.G.studio && __cf.G.rs.ph !== 'end',
  now: () => [__cf.me.pos.x.toFixed(2), __cf.me.pos.z.toFixed(2), __cf.me.pose, __cf.G.paused || document.querySelector('#clock').textContent],
  play: async t => { await walk(t, 1000); await paint(t); t.check(await t.eval(painted) > 40, 'a stroke of the brush left no paint'); await t.fits('the paint studio'); await t.press('#studioDone'); if (t.touch) await t.press('#tPose1'); else await t.key('c'); t.check(await t.eval(() => __cf.me.pose) === 1, 'Crouch did nothing'); },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => __cf.G.paused, resume: t => t.press('#resume'),
  more: async t => { if (t.touch) await t.press('#tPose1'); else await t.key('c'); await walk(t, 600); },
  // nobody finds you before the time is up, then Play again
  restart: async t => { await t.press('#readyBtn'); await t.run(300); await late(t, 149.5); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'no results when the time was up'); await t.fits('the results'); await t.press('#again'); },
  fresh: () => __cf.G.rs.ph === 'hide' && !Object.keys(__cf.G.rs.fd).length,
  saves: ['chroma-paint', 'chroma-recent'], saved: () => [localStorage['chroma-paint'].length, localStorage['chroma-recent']],

  rules: {
    'the clock stands still behind the pause card': async t => {
      await t.press('#pracHide'); await t.run(1500); await t.key('Escape'); await t.run(100); const a = await t.text('#clock'); await t.run(8000); const b = await t.text('#clock'); t.check(a === b, `the clock said ${a}, and ${b} eight seconds into the pause`);
    },
    'a pause costs no time': async t => {
      const left = () => t.eval(() => { const [m, s] = document.querySelector('#clock').textContent.split(':'); return m * 60 + +s; }); await t.press('#pracHide'); await t.run(1500); const a = await left(); await t.key('Escape'); await t.run(8000); await t.press('#resume'); await t.run(100); const b = await left(); t.check(a > 5 && a - b >= 0 && a - b <= 1, `${a} s left before a pause of 8 s, ${b} s after it`);
    },
    'finding every hider wins the search': async t => {
      await seek(t); for (const id of ['b0', 'b1', 'b2', 'b3']) { await aim(t, id); await shoot(t); t.need(await t.eval(id => id in __cf.G.rs.fd, id), `a shot straight at ${id} did not find it`); }
      await t.needs(() => !document.querySelector('#end').hidden, 1500, 'everybody was found but the round went on'); t.same(await t.text('#endTitle'), 'Found them all!', 'the title'); t.check((await t.text('#endTable tr.me')).includes('Found 4+8'), `your line in the results: ${await t.text('#endTable tr.me')}`);
    },
    'a miss costs ink, a hit does not, and it comes back': async t => {
      await seek(t); await aim(t, 'b0'); await shoot(t); t.same(await t.eval(() => Math.round(__cf.G.ink * 10) / 10), 10, 'ink after a hit'); await aim(t, 'b1', 1.6); await shoot(t); t.check(await t.eval(() => __cf.G.ink > 8.9 && __cf.G.ink < 9.3), 'a miss should leave about 9 ink');
      await shoot(t, 2600); const dry = await t.eval(() => [__cf.G.ink, __cf.G.shotSeq]); t.check(dry[0] < 1, `ink left after holding the trigger: ${dry[0]}`); await shoot(t); t.same(await t.eval(() => __cf.G.shotSeq), dry[1], 'shots fired with no ink'); await t.run(2500); await shoot(t); t.same(await t.eval(() => __cf.G.shotSeq), dry[1] + 1, 'shots after waiting for ink');
    },
    'hiders win when the time is up': async t => {
      await seek(t); await aim(t, 'b0'); await shoot(t); await late(t, 179.5); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'the time was up but the round went on'); t.same(await t.text('#endTitle'), "Time's up", 'the title'); t.same(await t.eval(() => [__cf.G.rs.res.win, __cf.G.rs.res.pts.me, __cf.G.rs.res.pts.b0, __cf.G.rs.res.pts.b1]), ['hiders', 2, 0, 3], 'who won, and the points of you, the one you found and one you missed');
    },
    'your paint job is still on you next time': async t => {
      await t.press('#pracHide'); await paint(t); const n = await t.eval(painted); await t.press('#studioDone'); await t.load(true); await t.press('#pracHide'); await t.run(600); const m = await t.eval(painted); t.check(n > 40 && Math.abs(m - n) < n * 0.35, `${n} spots of paint before, ${m} after opening the game again`);
    },
    'the seeker bot sees a white hider in the open': async t => {
      // the bot looks at small pictures of you: those are drawn, the screen still isn't
      await t.eval(() => { const R = __cf.renderer, f = R.render; R.render = function (...a) { const d = __clk.draw; __clk.draw = !!R.getRenderTarget(); f.apply(this, a); __clk.draw = d; }; }); await t.press('#pracHide'); await t.run(300); await t.eval(() => __cf.practiceReady()); await t.run(300); await t.eval(() => { const s = __cf.ents.get('ai'), m = __cf.me; m.pos.set(s.pos.x - Math.sin(s.yaw) * 3.5, 0, s.pos.z - Math.cos(s.yaw) * 3.5); }); await t.needs(() => !document.querySelector('#end').hidden, 20000, 'the seeker bot walked past an unpainted hider'); t.same(await t.text('#endTitle'), 'Spotted!', 'the title');
    },
    'one look at a plain white hider is enough for the seeker bot to come and check': async t => {
      // the bot looks at small pictures of you: those are drawn, the screen still isn't
      await t.eval(() => { const R = __cf.renderer, f = R.render; R.render = function (...a) { const d = __clk.draw; __clk.draw = !!R.getRenderTarget(); f.apply(this, a); __clk.draw = d; }; }); await t.press('#pracHide'); await t.run(300); await t.eval(() => __cf.practiceReady()); await t.run(300); await t.eval(() => { const s = __cf.ents.get('ai'), m = __cf.me; m.pos.set(s.pos.x - Math.sin(s.yaw) * 3.5, 0, s.pos.z - Math.cos(s.yaw) * 3.5); }); await t.eval(() => { const s = __cf.ents.get('ai'), b = s.bot; b.state = 'look'; b.lookBase = b.headYaw = s.yaw; b.lookT = 0.12; b.perT = 0.08; b.sus = 0; }); await t.run(150); t.same(await t.eval(() => /^(investigate|peer)$/.test(__cf.ents.get('ai').bot.state)), true, 'the seeker bot goes to check (or stops to stare) after its one look');
    },
    'undo takes back a stroke, fill covers all of you, and the eyedropper takes the colour you click': async t => {
      const share = () => t.eval(() => { const d = __cf.me.av.paint.d, c = __cf.PC.rgb; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]) < 4) n++; return Math.round(n * 400 / d.length); }), colour = () => t.eval(() => [...__cf.PC.rgb, document.querySelector('#hex').value]), tool = a => t.press(`#tools [data-a=${a}]`);
      await t.press('#pracHide'); await paint(t); t.check(await t.eval(painted) > 40, 'a stroke of the brush left no paint'); await tool('undo'); t.same(await t.eval(painted), 0, 'spots of paint after Undo'); await tool('fill'); const teal = await colour(); t.same(await share(), 100, 'how much of you has the colour of the brush after Fill, in %'); await tool('undo'); t.check(await share() < 5, `Undo after Fill left ${await share()}% of it`); await tool('fill');
      const [x, y] = await t.eval(() => { const v = __cf.me.pos.clone(); v.y += __cf.heightOf(__cf.me) * 0.45; v.project(__cf.camera); const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; });
      await t.press('#recent button:nth-of-type(3)'); t.check((await colour())[3] !== teal[3], 'another of the last colours is the same teal'); await t.key('i'); await t.tapAt(x, y); t.same(await colour(), teal, 'the colour after a click with the eyedropper on your own body'); await t.key('i'); await t.tapAt(x - 230, y - 60); const room = await colour(); t.check(room[3] !== teal[3], 'the eyedropper on the room behind you took no other colour');
      await tool('fill'); t.same(await share(), 100, 'how much of you has the colour of the room after Fill, in %'); await t.press('#studioDone'); await t.load(true); await t.press('#pracHide'); await t.run(600); t.check(await t.eval(c => { const d = __cf.me.av.paint.d; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]) < 24) n++; return n * 4 / d.length; }, room) > 0.8, 'that colour is not on you after opening the game again');
    },
    'crouched and lying you are lower and slower, and stuck to a wall you hang there until you jump': async t => {
      await t.press('#pracHide'); await t.run(300);
      // six metres of open floor, the same for every pose; then a bare wall
      const open = await t.eval(() => { const g = __cf; for (const [x, z] of g.MAP.spawns) for (let a = 0; a < 6.2; a += 0.26) if ([-0.4, 0, 0.4].every(o => [0.15, 0.6, 1.2].every(y => !g.rayMap(x + Math.cos(a) * o, y, z - Math.sin(a) * o, -Math.sin(a), 0, -Math.cos(a), 6, false)))) return [x, z, a]; return null; }); t.need(open, 'no open floor to walk on');
      const go = async key => { if (key) await t.key(key); await t.eval(([x, z, a]) => { __cf.me.pos.set(x, 0, z); __cf.me.yaw = __cf.camYaw = a; }, open); await t.run(100); const p = await t.eval(() => [__cf.me.pos.x, __cf.me.pos.z, __cf.heightOf(__cf.me)]); await t.key('w', 1200); const q = await t.eval(() => [__cf.me.pos.x, __cf.me.pos.z]); await t.run(300); return { tall: +p[2].toFixed(2), far: +Math.hypot(q[0] - p[0], q[1] - p[1]).toFixed(2) }; };
      const up = await go(), low = await go('c'), flat = await go('z'); t.check(up.tall > low.tall && low.tall > flat.tall, `how tall you are standing, crouched and lying: ${up.tall}, ${low.tall} and ${flat.tall} m`); t.check(up.far > low.far * 1.3 && low.far > flat.far * 1.3 && flat.far > 0.3, `how far you get standing, crouched and lying: ${up.far}, ${low.far} and ${flat.far} m`);
      await t.key('z'); t.same(await t.eval(() => __cf.me.pose), 0, 'the pose after Lie a second time'); const wall = await t.eval(() => { const g = __cf; for (const [x, z] of g.MAP.spawns) for (const [a, dx, dz] of [[0, 0, -1], [Math.PI / 2, -1, 0], [Math.PI, 0, 1], [-Math.PI / 2, 1, 0]]) { const hit = [-0.5, 0, 0.5].flatMap(o => [0.1, 0.8, 1.6, 2.4].map(y => g.rayMap(x + dz * o, y, z + dx * o, dx, 0, dz, 14, true))); if (hit.every(h => h && Math.abs(h.t - hit[0].t) < 0.01 && h.t > 0.5)) return [x + dx * (hit[0].t - 0.6), z + dz * (hit[0].t - 0.6), a]; } return null; }); t.need(wall, 'no bare wall to stick to');
      const at = () => t.eval(() => [__cf.me.wall, +__cf.me.pos.y.toFixed(2)]); await t.eval(([x, z, a]) => { __cf.me.pos.set(x, 0, z); __cf.me.yaw = __cf.camYaw = a; }, wall); await t.key('w', 500); await t.run(200); await t.key('g'); await t.run(50); t.check((await at())[0] > 0, 'G beside a wall did not stick you to it'); await t.key('w', 1200); const high = await at(); t.check(high[0] > 0 && high[1] > 0.7, `a second of sliding up the wall: ${high[1]} m high`); await t.run(2500); t.same(await at(), high, 'the wall you hang on, and how high, a moment later');
      await t.key(' '); await t.run(1500); const down = await at(); t.check(down[0] === 0 && down[1] < 0.3, `after a jump: ${down[0] ? 'still on the wall' : 'off the wall'}, ${down[1]} m high`);
    },
    'the map and the level you choose are what you play, and stay chosen': async t => {
      const name = await t.eval(() => document.querySelector('#pracMap option:nth-child(4)').textContent), chosen = () => t.eval(() => [document.querySelector('#pracMap').value, [...document.querySelectorAll('#pracDiff [aria-pressed=true]')].map(b => b.dataset.v).join()]);
      // how fast the seeker bot walks through the room, with nobody near it
      const walk = async level => { if (level) await t.press(`#pracDiff [data-v="${level}"]`); await t.press('#pracHide'); await t.needs(() => __cf.G.mode === 'practice', 20000, 'the round did not begin'); await t.run(300); const map = await t.eval(() => __cf.MAPIDX); await t.eval(away); await t.eval(() => __cf.practiceReady()); await t.eval(() => { const e = __cf.ents.get('ai'); let x = e.pos.x, z = e.pos.z, c = __cf.clock; window.__top = 0; const id = window.__id = (window.__id || 0) + 1, f = () => { const dt = __cf.clock - c; if (dt > 0.005) { __top = Math.max(__top, Math.hypot(e.pos.x - x, e.pos.z - z) / dt); x = e.pos.x; z = e.pos.z; c = __cf.clock; } if (__id === id) requestAnimationFrame(f); }; f(); }); await t.run(5000); const far = await t.eval(() => { __id++; return +__top.toFixed(1); }); await t.key('Escape'); const says = await t.text('#pauseSub'); await t.press('#leave'); return { map, far, says }; };
      await t.page.selectOption('#pracMap', '3'); const easy = await walk(1), hard = await walk(3); t.same([easy.map, hard.map], [3, 3], 'the map that was played'); t.check(easy.says.includes(name), `the pause card does not name ${name}: “${easy.says}”`); t.check(easy.far > 1.5 && hard.far > easy.far * 1.15, `the seeker bot walks ${easy.far} m a second on Easy and ${hard.far} on Hard`);
      await t.load(true); t.same(await chosen(), ['3', '3'], 'the map and the level chosen after opening the game again'); const kept = await walk(); t.check(kept.map === 3 && Math.abs(kept.far - hard.far) < 0.4, `then map ${kept.map} was played, and the seeker bot walked ${kept.far} m a second`);
    },
    'a squeak calls the seeker bot; hidden till the end you win, and if it walks into you it does': async t => {
      const over = async (ms, words) => { await t.needs(() => !document.querySelector('#end').hidden, ms, words); return { title: await t.text('#endTitle'), pts: await t.eval(() => ['tr.me', 'tr:not(.me):not(:first-child)'].map(q => document.querySelector('#endTable ' + q).children[3].textContent)), mine: await t.text('#endTable tr.me') }; };
      await t.press('#pracHide'); await t.run(300); await t.eval(away); await t.eval(() => __cf.practiceReady()); await t.run(200);
      // out of its sight, about ten metres from it
      const spot = () => t.eval(() => { const g = __cf, s = g.ents.get('ai').pos, d = p => Math.hypot(p[0] - s.x, p[1] - s.z), l = g.MAP.spawns.concat(g.patrolPoints(40, 5)).filter(p => d(p) > 8 && d(p) < 13 && g.findPath(s.x, s.z, p[0], p[1])).sort((a, b) => Math.abs(d(a) - 10) - Math.abs(d(b) - 10)); g.me.pos.set(l[0][0], 0, l[0][1]); }), near = () => t.eval(() => +__cf.ents.get('ai').pos.distanceTo(__cf.me.pos).toFixed(1));
      await spot(); await t.run(200); const a = await near(); await t.key('t'); await t.until(() => __cf.ents.get('ai').pos.distanceTo(__cf.me.pos) < 5, 7000); const b = await near(); t.check(a > 7 && b < 5.1, `the seeker bot was ${a} m away, and ${b} m seven seconds after a squeak`);
      await t.eval(away); await late(t, await t.eval(() => (__cf.G.rs.t0 + __cf.G.rs.dur - Date.now()) / 1000 - 0.5)); const won = await over(3000, 'the time was up but the round went on'); t.same([won.title, won.pts], ['You stayed hidden!', ['+3', '+0']], 'the title, and the points of you and the bot'); t.check(/Stayed hidden/.test(won.mine), 'your line in the results: ' + won.mine);
      await t.press('#again'); await t.run(300); await t.eval(() => __cf.practiceReady()); await t.run(200); await t.eval(() => { const s = __cf.ents.get('ai').pos; __cf.me.pos.set(s.x + 0.5, 0, s.z); }); const lost = await over(4000, 'the seeker bot stood against you and did not find you'); t.same([lost.title, lost.pts], ['Spotted!', ['+0', '+2']], 'the title, and the points of you and the bot, once it found you');
    },
    'the seeker bot leaves an empty spot after a few seconds, and stays while it still glimpses you': async t => {
      await t.press('#pracHide'); await t.run(300); await t.eval(away); await t.eval(() => __cf.practiceReady()); await t.run(300);
      // it arrives, very suspicious, at a spot beside it with nobody there: you are at the far end of the map
      const arrive = () => t.eval(() => { const s = __cf.ents.get('ai'), b = s.bot, v = s.pos.clone(); v.x += 1; v.y += 0.8; b.invPos = v; b.path = []; b.pi = 0; b.sus = 1.2; b.seenT = 0; b.state = 'investigate'; }), staring = () => t.eval(() => __cf.ents.get('ai').bot.state === 'peer');
      await arrive(); await t.run(1500); t.check(await staring(), 'it did not stop to look at the spot at all'); await t.run(6000); t.check(!await staring(), 'it still stared at an empty spot after 7.5 seconds');
      await arrive(); for (let i = 0; i < 9; i++) { await t.eval(() => { const b = __cf.ents.get('ai').bot; b.seenT = __cf.clock; b.sus = 1.2; }); await t.run(1000); } t.check(await staring(), 'it walked off while it could still glimpse you');
    },
    [FILL]: { spec: { online: {
      join: async (t, room, seat, both) => {
        await t.press('#quick'); await both(15000, () => t.eval(() => __cf.G.mode !== 'menu' && !document.querySelector('#hud').hidden)); if (seat) return;
        t.need(await both(8000, async () => await bots(t) > 0), 'alone in the lobby, no bots came'); t.same(await t.eval(() => [__cf.G.rs.ph, __cf.roleOf('me')]), ['hide', 'hider'], 'the round and your side'); t.check(/bots/i.test(await t.text('#phaseName')), 'the screen does not say that these are bots');
        const n0 = node(t); t.same(JSON.parse(n0.rs).ph, 'lobby', 'what the others see of the room'); await t.eval(() => { __cf.setMyShape(1); __cf.setMySize(2); }); await both(5000); const n1 = node(t); t.check(n1.ts > n0.ts, 'the room looks empty while you play bots'); t.same({ ...n1, ts: 0 }, { ...n0, ts: 0 }, 'something of the bot round was written to the room');
        // the round ends, and the other side comes next
        await t.eval(() => { __cf.setRS({ ...__cf.G.rs, ph: 'seek', t0: Date.now() - 1e6, dur: 1 }); }); t.need(await both(4000, () => t.eval(() => !document.querySelector('#end').hidden)), 'the bot round has no end'); await t.press('#again'); t.need(await both(4000, () => t.eval(() => __cf.roleOf('me') === 'seeker' && __cf.G.rs.ph === 'hide')), 'Play again did not put you on the other side');
      }, players: () => __cf.G.mode === 'online' ? __cf.ents.size : 1, then: async (a, b, both) => {
        const see = t => t.eval(() => [__cf.G.mode, __cf.G.rs && __cf.G.rs.ph, [...__cf.ents.values()].filter(e => e.bot).length, __cf.me.id === __cf.Net.uid, document.querySelector('#lobby').hidden]);
        await both(1500); for (const t of [a, b]) t.same(await see(t), ['online', 'lobby', 0, true, false], 'the lobby once two are in');
        b.same(await b.eval(id => { const e = __cf.ents.get(id); return [e.shape, e.size]; }, a.uid), await a.eval(() => [__cf.me.shape, __cf.me.size]), 'the shape and size chosen during the bot round, in the other window'); a.same(await a.eval(() => __cf.me.shape), 1, 'the shape chosen during the bot round');
        await a.press('#lobbyReady'); await b.press('#lobbyReady'); a.need(await both(9000, async () => await a.eval(() => __cf.G.rs.ph) === 'hide' && await b.eval(() => __cf.G.rs.ph) === 'hide'), 'both were ready but no round started'); a.same([await a.eval(() => __cf.roleOf(__cf.Net.uid)), await b.eval(() => __cf.roleOf(__cf.Net.uid))].sort(), ['hider', 'seeker'], 'the two roles');
        await b.eval(() => __cf.toMenu()); a.need(await both(25000, async () => await bots(a) > 0), 'left alone again, no bots came'); a.same(JSON.parse(node(a).rs).ph, 'lobby', 'the room once alone again');
      } } }, test: onlineTest },
  },
  online: {
    join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __cf.G.mode === 'online' && __cf.Net.refs && __cf.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + [...__cf.Net.others.keys()].filter(k => __cf.Net.live(k)).length,
    // both ready: a round with one seeker, whose tag counts in both windows
    then: async (a, b, both) => {
      await a.press('#lobbyReady'); await b.press('#lobbyReady'); const ph = p => async () => (await a.eval(() => __cf.G.rs.ph)) === p && (await b.eval(() => __cf.G.rs.ph)) === p; a.need(await both(8000, ph('hide')), 'both were ready but no round started');
      const ra = await a.eval(() => __cf.roleOf(__cf.Net.uid)), rb = await b.eval(() => __cf.roleOf(__cf.Net.uid)); a.same([ra, rb].sort(), ['hider', 'seeker'], 'the two roles'); await a.eval(() => { __cf.setRS({ ...__cf.G.rs, dur: 100 }); }); a.need(await both(3000, ph('seek')), 'the search did not begin in both windows');
      const [s, h] = ra === 'seeker' ? [a, b] : [b, a], p = await s.eval(() => { const m = __cf.me; return [m.pos.x - Math.sin(m.yaw) * 2.6, m.pos.y, m.pos.z - Math.cos(m.yaw) * 2.6]; }); await h.eval(p => { __cf.me.pos.set(...p); }, p); await both(800);
      for (let i = 0; i < 4; i++) { await s.eval(id => { const g = __cf, e = g.ents.get(id), c = g.camera.position, dx = e.pos.x - c.x, dy = e.pos.y + g.heightOf(e) * 0.5 - c.y, dz = e.pos.z - c.z; g.camYaw = Math.atan2(-dx, -dz); g.camPitch = Math.atan2(dy, Math.hypot(dx, dz)); }, h.uid); await both(50); }
      await s.eval(() => __cf.shoot()); a.need(await both(3000, ph('end')), 'the hider was tagged but the round did not end in both windows'); for (const t of [a, b]) a.same(await t.eval(([s, h]) => [__cf.G.rs.res.win, __cf.G.rs.sc[s], __cf.G.rs.sc[h]], [s.uid, h.uid]), ['seekers', 2, 0], 'who won, and the points of the seeker and the hider');
    },
  },
  breaks: [
    { name: 'no bots come when you are alone', find: 'const FILL_WAIT=2;', put: 'const FILL_WAIT=1e9;', test: FILL },
    { name: 'the bots stay when a real player comes', find: 'if(G.fill&&Net.now()-o.ts<=LIVE_MS)fillEnd();', put: '', test: FILL },
    { name: 'the clock runs on behind the pause card', find: 'G.paused&&pausedAt?pausedAt:', put: '', test: 'the clock stands still behind the pause card' },
    { name: 'time goes by during a pause', find: 'const d=now()-pausedAt;G.rs.t0+=d;G.nextTaunt', put: 'const d=0;G.rs.t0+=d;G.nextTaunt', test: 'a pause costs no time' },
    { name: 'finds are not counted', find: 'fd[target]=[by,Math.round((now()-rs.t0)/1000)];', put: '', test: 'finding every hider wins the search' },
    { name: 'a miss costs nothing', find: 'G.ink=Math.max(0,G.ink-1);', put: '', test: 'a miss costs ink, a hit does not, and it comes back' },
    { name: 'the search never ends', find: "else if(t>=rs.t0+rs.dur)endRound(rs,'hiders');", put: '', test: 'hiders win when the time is up' },
    { name: 'the paint is not put back on', find: "me.av.paint.load(sp.u,()=>{G.paintDirty=true});", put: '0;', test: 'your paint job is still on you next time' },
    { name: 'the bot sees nothing', find: 'function perceptionStep(e,t,dt,dist){', put: 'function perceptionStep(e,t,dt,dist){return;', test: 'the seeker bot sees a white hider in the open' },
    { name: 'undo brings nothing back', find: 'if(!s)return false;this.d.set(s);', put: 'if(!s)return false;', test: 'undo takes back a stroke, fill covers all of you, and the eyedropper takes the colour you click' },
    { name: 'fill does nothing', find: 'me.av.paint.snapshot();me.av.paint.fill(PC.rgb);', put: 'me.av.paint.snapshot();', test: 'undo takes back a stroke, fill covers all of you, and the eyedropper takes the colour you click' },
    { name: 'the eyedropper keeps the old colour', find: "setColor(got);addRecent();sfx('pick');", put: "sfx('pick');", test: 'undo takes back a stroke, fill covers all of you, and the eyedropper takes the colour you click' },
    { name: 'every pose is as quick', find: '[3.4,1.6,.9][e.pose]', put: '3.4', test: 'crouched and lying you are lower and slower, and stuck to a wall you hang there until you jump' },
    { name: 'a wall lets you slide down', find: 'if(up){e.pos.y+=up*WALL_SPEED*dt;', put: 'up=up||-.3;if(up){e.pos.y+=up*WALL_SPEED*dt;', test: 'crouched and lying you are lower and slower, and stuck to a wall you hang there until you jump' },
    { name: 'a jump does not let go of the wall', find: "unstick(me,true);sfx('ui');", put: "sfx('ui');", test: 'crouched and lying you are lower and slower, and stuck to a wall you hang there until you jump' },
    { name: 'the map is not kept', find: "store.set('pmap',G.pracMap);", put: '', test: 'the map and the level you choose are what you play, and stay chosen' },
    { name: 'every map button opens the same map', find: "v=>{G.pracMap=+v;", put: 'v=>{', test: 'the map and the level you choose are what you play, and stay chosen' },
    { name: 'the seeker bot is as quick on every level', find: 'const sp=D.speed*', put: 'const sp=3*', test: 'the map and the level you choose are what you play, and stay chosen' },
    { name: 'one look is never enough', find: 'if((b.sus>.35||plain)&&', put: 'if(b.sus>.35&&', test: 'one look at a plain white hider is enough for the seeker bot to come and check' },
    { name: 'the seeker bot is deaf', find: 'else heardTaunt(me);', put: '', test: 'a squeak calls the seeker bot; hidden till the end you win, and if it walks into you it does' },
    { name: 'the seeker bot stares at an empty spot', find: 'b.sus>=.3&&clock-Math.max(b.peerT||0,b.seenT||0)>5', put: 'false', test: 'the seeker bot leaves an empty spot after a few seconds, and stays while it still glimpses you' },
    { name: 'the seeker bot forgets that it glimpses you', find: 'Math.max(b.peerT||0,b.seenT||0)>5', put: '(b.peerT||0)>5', test: 'the seeker bot leaves an empty spot after a few seconds, and stays while it still glimpses you' },
    { name: 'staying hidden is worth nothing', find: 'pts[u]+=3;', put: '', test: 'a squeak calls the seeker bot; hidden till the end you win, and if it walks into you it does' },
    { name: 'the seeker bot walks through you', find: 'if(dist<.9){aiFound(e,tgt);return}', put: '', test: 'a squeak calls the seeker bot; hidden till the end you win, and if it walks into you it does' },
    { name: 'the pause does not stop the round', find: 'pausedAt=now();G.paused=true;', put: 'pausedAt=now();' },
    { name: 'the brush paints nothing', find: 'function strokeTo(h){', put: 'function strokeTo(h){return;' },
    { name: 'a tag in a room does not count', find: 'function hostTag(by,target){', put: "function hostTag(by,target){if(G.mode==='online')return;", test: 'online' },
  ],
};
