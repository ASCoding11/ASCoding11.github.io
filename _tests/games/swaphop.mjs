// Swaphop
const run = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 50, ms); } else await t.key('w', ms); };
const jump = t => (t.touch ? t.press('#jump') : t.key(' ', 100));
// just above a pad or the finish, to come down on it
const over = (t, what) => t.eval(what => { const b = what === 'end' ? SH.END : SH.PADS[what]; Object.assign(SH.S, { x: b.x, y: b.y + 0.5, z: b.z, vx: 0, vy: 0, vz: 0, on: null }); }, what);
// somebody who knows the way runs it with the keys, a frame at a time, block after block along SH.ROUTE; window.__lost says where it went wrong
const runner = () => {
  const { S, ROUTE, BLOCKS } = SH, down = {}, key = (code, on) => { if (!!down[code] !== on) { down[code] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); } };
  // towards a spot, letting go in time to come to rest there (in the air that takes longer): true once there
  const go = (x, z) => { const brake = S.on ? 70 : 26, l = [x - S.x - S.vx * Math.abs(S.vx) / 2 / brake, z - S.z - S.vz * Math.abs(S.vz) / 2 / brake]; key('KeyA', l[0] > 0.15); key('KeyD', l[0] < -0.15); key('KeyW', l[1] > 0.15); key('KeyS', l[1] < -0.15); return Math.hypot(x - S.x, z - S.z) < 0.4; };
  const way = function* () {
    for (let i = 0; i + 1 < ROUTE.length; i++) {
      const a = ROUTE[i], b = ROUTE[i + 1], n = S.falls, want = b.kind === 'A' ? 0 : b.kind === 'B' ? 1 : -1, lane = () => a.x + (a.aim || 0), until = function* (f) { for (let k = 0; k < 700; k++) { if (f()) return true; if (S.falls > n) break; yield; } window.__lost = `block ${i + 1} of ${ROUTE.length - 1} (${b.kind}, ${S.falls} falls)`; };
      if (want >= 0 && S.side === want) { go(S.x, S.z); key('Space', true); yield; if (!(yield* until(() => { go(lane(), a.z); if (S.vy < 0) key('Space', false); return S.on; }))) return; }   // (one hop on the spot first)
      if (a.cross) { const k = BLOCKS.find(q => q.kind === 'kill' && q.mv); if (!(yield* until(() => go(a.x - 2.8, a.z - 2.6) && k.x > a.x + 1)) || !(yield* until(() => go(a.x - 2.8, a.z + 2.2)))) return; }
      if (!(yield* until(() => { const at = { ...b }; if (b.mv) SH.place(at, S.t + 0.75); return go(a.cross ? a.x - 2.8 : lane(), a.z + a.d / 2 - 1.3) && (!b.mv || Math.abs(at.x - S.x) < 1); }))) return;
      let up = false; if (!(yield* until(() => { if (!up && S.z > a.z + a.d / 2 - 0.25) { up = true; key('Space', true); } if (S.vy < 0) key('Space', false); go(up ? b.x + (b.aim || 0) : S.x, b.z - (b.cross ? 2.5 : 0)); return up && S.on === b; }))) return;
    }
  }(), next = () => { if (!way.next().done) requestAnimationFrame(next); else for (const c in down) key(c, false); }; requestAnimationFrame(next);
};
const finish = async (t, sec) => { if (sec) await t.eval(sec => { SH.S.going = true; SH.S.run = sec; }, sec); await over(t, 'end'); await t.needs(() => !document.querySelector('#won').hidden, 3000, 'no finish screen at the end of the course'); };

export default {
  ready: () => window.SHready,
  start: t => t.press('#play'),
  playing: () => document.body.classList.contains('playing') && document.querySelector('#menu').hidden,
  now: () => [SH.S.run.toFixed(1), SH.S.x.toFixed(1), SH.S.y.toFixed(1), SH.S.z.toFixed(1)],
  play: async t => { await run(t, 400); await jump(t); await t.run(900); if (t.touch) await t.drag(250, 300, 330, 310, 300); },
  pause: t => (t.touch ? t.press('#menuBtn') : t.key('Escape')), paused: () => !document.querySelector('#menu').hidden, resume: t => t.press('#play'),
  more: t => run(t, 300),
  restart: async t => { await finish(t); await t.fits('the finish screen'); await t.press('#replay'); },
  fresh: () => SH.S.run < 0.5 && SH.S.falls === 0 && SH.S.pad === 0,
  saves: ['swaphop:best'], saved: () => localStorage['swaphop:best'],

  rules: {
    'a jump makes the blue blocks solid, the next one takes them away': async t => {
      await t.press('#play'); await t.eval(() => { SH.spawn(1); SH.S.z = SH.PADS[1].z + 1.6; }); await t.page.keyboard.down('w'); await t.run(120); await t.key(' ', 300); await t.needs(() => SH.S.on && SH.S.on.kind === 'B', 1500, 'the runner did not land on the first blue block'); await t.page.keyboard.up('w'); await t.run(200);
      t.same(await t.eval(() => [SH.S.side, SH.S.falls, document.querySelector('#side .on').textContent]), [1, 0, '● BLUE'], 'the side, the falls and the sign after one jump');
      await t.key(' ', 100); await t.needs(() => SH.S.falls, 2500, 'it did not fall through the blue block after jumping on it'); await t.run(50); t.same(await t.eval(() => [SH.S.pad, SH.S.side, SH.S.on === SH.PADS[1]]), [1, 0, true], 'the pad it came back to, and orange first again');
    },
    'red bricks send you back, and the clock goes on': async t => {
      await t.press('#play'); await t.eval(() => { SH.spawn(2); const k = SH.BLOCKS.find(b => b.kind === 'kill'); Object.assign(SH.S, { x: k.x, y: k.y - k.h, z: k.z - 1.2, going: true, run: 30 }); }); await t.key('w', 300);
      t.same(await t.eval(() => [SH.S.falls, SH.S.pad, Math.hypot(SH.S.x - SH.PADS[2].x, SH.S.z - SH.PADS[2].z) < 4, SH.S.run > 30]), [1, 2, true, true], 'falls, the pad, back on it, and the clock'); t.same(await t.text('#falls'), '1', 'falls on the screen');
    },
    'a green pad is where you come back to': async t => {
      await t.press('#play'); await over(t, 3); await t.run(500); t.check((await t.text('#sName')).startsWith('4/6'), `the stage on the screen is ${await t.text('#sName')}`); await t.eval(() => { SH.S.x += 20; }); await t.needs(() => SH.S.falls === 1, 4000, 'falling off did nothing'); await t.run(50);
      t.check(await t.eval(() => SH.S.pad === 3 && Math.hypot(SH.S.x - SH.PADS[3].x, SH.S.z - SH.PADS[3].z) < 3), 'it did not come back on the last green pad');
    },
    'the finish keeps the best time only': async t => {
      const best = () => t.eval(() => +localStorage['swaphop:best']); await t.press('#play'); await finish(t, 60); const a = await best(); t.check(a >= 60 && a < 61, `a run of 60 s saved as ${a}`); t.check((await t.text('#result')).includes('0 falls. That is the time to beat.'), `the words after the first run: ${await t.text('#result')}`);
      await t.press('#replay'); await finish(t, 80); t.same([await best(), (await t.text('#result')).split('. ')[1]], [a, `Your best is ${a.toFixed(1)}.`], 'after a slower run'); await t.press('#replay'); await finish(t, 50); const c = await best(); t.check(c >= 50 && c < 51, `a faster run saved as ${c}`);
      await t.load(true); t.same(await t.text('#best'), `Your best time: ${c.toFixed(1)} seconds.`, 'the best on the menu after opening the game again');
    },
    'a moving block takes you along with it': async t => {
      await t.press('#play'); await t.eval(() => { const b = window.__b = SH.BLOCKS.find(b => b.mv && b.kind === 'solid'); Object.assign(SH.S, { x: b.x, y: b.y + 0.2, z: b.z, vx: 0, vy: 0, vz: 0, on: null }); }); await t.needs(() => SH.S.on === __b, 1500, 'the runner did not land on the moving block'); const { amp, per } = await t.eval(() => __b.mv);
      const xs = [], ds = []; for (let i = 0; i <= 20; i++) { const [x, d] = await t.eval(() => [SH.S.x, SH.S.x - __b.x]); xs.push(x); ds.push(d); await t.run(per * 50); }
      const span = l => Math.max(...l) - Math.min(...l), went = span(xs), off = span(ds); t.check(went > 1.8 * amp, `the block goes ${(2 * amp).toFixed(1)} m from side to side, the runner went ${went.toFixed(1)} m`); t.check(off < 0.1, `the runner stood still and is ${off.toFixed(1)} m from where it landed on the block`); t.same(await t.eval(() => [SH.S.falls, SH.S.on === __b]), [0, true], 'falls, and still on the block');
    },
    'a tap is a small hop, a held jump goes higher, and holding on does not jump again': async t => {
      await t.press('#play'); await t.run(200);
      const jump = async ms => { await t.eval(() => { window.__top = SH.S.y; window.__sides = 0; window.__was = SH.S.side; }); const y = await t.eval(() => SH.S.y), look = () => { __top = Math.max(__top, SH.S.y); if (SH.S.side !== __was) { __sides++; __was = SH.S.side; } return false; }; await t.page.keyboard.down(' '); await t.until(look, ms); await t.page.keyboard.up(' '); await t.until(look, 2600 - ms); t.check(await t.eval(() => !!SH.S.on && SH.S.falls === 0), 'the runner is not back on the pad'); return [await t.eval(() => __top) - y, await t.eval(() => __sides)]; };
      const [low, a] = await jump(50), [high, b] = await jump(1700); t.check(low > 0.2 && high > low + 0.5, `a tap jumps ${low.toFixed(2)} m, a held jump ${high.toFixed(2)} m`); t.same([a, b], [1, 1], 'how often the blocks swapped: one tap, one long press');
    },
    'R brings you back to the furthest green pad: no fall, and the clock goes on': async t => {
      await t.press('#play'); await over(t, 4); await t.run(400); await over(t, 1); await t.run(400); t.same(await t.eval(() => [SH.S.on === SH.PADS[1], SH.S.pad]), [true, 4], 'standing on the second pad, and the pad that counts'); t.check((await t.text('#sName')).startsWith('5/6'), `the stage on the screen is ${await t.text('#sName')}`);
      const was = await t.eval(() => { SH.S.run = 40; SH.S.going = true; return SH.S.run; }); await t.key('w', 200); await t.key('r'); await t.run(100); const r = await t.eval(() => ({ on: SH.PADS.indexOf(SH.S.on), falls: SH.S.falls, run: SH.S.run })); t.same([r.on, r.falls], [4, 0], 'the pad after R, and the falls'); t.check(r.run > was && r.run < was + 2, `the clock went from ${was} to ${r.run.toFixed(1)}`);
    },
    'falls are counted up to the finish, and a new run starts at none': async t => {
      const fall = async n => { await t.eval(() => { SH.S.x += 20; }); await t.needs(n => SH.S.falls === n, 4000, 'falling off was not counted as fall ' + n, n); await t.run(100); }; await t.press('#play'); await fall(1); await fall(2); await t.key('Escape'); await t.press('#play'); await t.run(100); t.same(await t.text('#falls'), '2', 'falls on the screen after Keep going');
      await finish(t, 70); t.check(/^7\d\.\d seconds, 2 falls\./.test(await t.text('#result')), `the finish screen says: ${await t.text('#result')}`); await t.press('#replay'); await t.run(100); t.same([await t.text('#falls'), await t.eval(() => SH.S.pad)], ['0', 0], 'falls and pad after Run it again');
      await over(t, 2); await t.run(400); await fall(1); await t.key('Escape'); await t.press('#again'); await t.run(100); const s = await t.eval(() => [SH.S.falls, SH.S.pad, SH.PADS.indexOf(SH.S.on), SH.S.run < 1]); t.same(s, [0, 0, 0, true], 'falls, pad, the pad you stand on and a clock at nought after Start over'); t.check((await t.text('#sName')).startsWith('1/6'), `the stage after Start over is ${await t.text('#sName')}`);
    },
    'the whole course can be run with the keys, from the first pad to the finish': async t => {
      await t.press('#play'); await t.eval(runner); const seen = []; for (let i = 0; i < 150 && !await t.eval(() => SH.S.won || window.__lost); i++) { const n = await t.text('#sName'); if (n && !seen.includes(n[0])) seen.push(n[0]); await t.run(1000); }
      t.same([await t.eval(() => window.__lost || ''), seen], ['', ['1', '2', '3', '4', '5', '6']], 'where the run ended before the finish, and the stages named on the way'); await t.needs(() => !document.querySelector('#won').hidden, 3000, 'no finish screen after running the whole course'); const s = +await t.eval(() => localStorage['swaphop:best']); t.check(s > 30 && s < 140, `a clean run took ${s} seconds`); t.check((await t.text('#result')).includes('0 falls'), `the finish screen says: ${await t.text('#result')}`);
    },
    'a jump just after the edge or just before landing still counts, a good bit later or earlier it does not': async t => {
      await t.press('#play'); const space = async () => { await t.page.keyboard.down(' '); await t.run(17); await t.page.keyboard.up(' '); }, did = () => t.eval(() => [SH.S.side, SH.S.vy > 0]), from = async () => { await t.eval(() => { SH.spawn(0); SH.S.z = SH.PADS[0].z + 2; }); await t.run(200); };
      const off = async ms => { await from(); await t.page.keyboard.down('w'); await t.needs(() => !SH.S.on && SH.S.vy < 0, 1500, 'the runner never left the pad'); await t.run(ms); await space(); const r = await did(); await t.page.keyboard.up('w'); return r; };
      t.same(await off(34), [1, true], 'the side and going up after a jump a moment past the edge'); t.same(await off(200), [0, false], 'the same a fifth of a second past the edge');
      const again = async high => { await from(); await t.key(' ', 100); await t.needs(h => SH.S.vy < 0 && SH.S.y - SH.PADS[0].y < h, 2000, 'the runner never came down', high); t.same(await t.eval(() => !!SH.S.on), false, 'on the ground already'); await space(); await t.run(134); return (await did())[0]; };
      t.same(await again(0.45), 0, 'the side after pressing jump a moment before landing (0: a second jump)'); t.same(await again(9), 1, 'the side after pressing it at the top of the jump (1: no second one)');
    },
    'the clock starts with your first step, stands in the menu and stops at the finish': async t => {
      const run = () => t.eval(() => SH.S.run); await t.press('#play'); await t.run(3000); t.same([await run(), await t.text('#time')], [0, '0.0'], 'the clock after standing still for three seconds'); await t.key('w', 300); await t.run(1000); const a = await run(); t.check(a > 1.2 && a < 1.6, `the clock says ${a.toFixed(2)} after a step and a second of standing`);
      await t.key('Escape'); const b = await run(); await t.run(8000); t.same(await run(), b, 'the clock after eight seconds in the menu'); await t.press('#play'); t.same(await t.eval(() => [SH.S.falls, SH.S.going]), [0, true], 'the falls, and the clock going on after Keep going'); await over(t, 'end'); await t.needs(() => SH.S.won, 2000, 'the runner did not land on the finish');
      const c = await run(); await t.needs(() => !document.querySelector('#won').hidden, 3000, 'no finish screen'); await t.run(1000); t.same([await run(), await t.eval(() => +localStorage['swaphop:best']), (await t.text('#result')).split(' ')[0]], [c, +c.toFixed(2), c.toFixed(1)], 'the clock a while after the finish, the time saved, and the time on the screen');
    },
    'the keys go the way you look': async t => {
      const step = async k => { await t.eval(() => { SH.spawn(0); SH.S.z = SH.PADS[0].z; }); await t.run(50); await t.key(k, 250); return t.eval(() => { const x = SH.S.x - SH.PADS[0].x, z = SH.S.z - SH.PADS[0].z, y = SHready.yaw; return [x * Math.sin(y) + z * Math.cos(y), z * Math.sin(y) - x * Math.cos(y)].map(v => (v > 0.8 ? 1 : v < -0.8 ? -1 : Math.abs(v) < 0.2 ? 0 : v)); }); };   // (how far ahead, how far to the right)
      await t.press('#play'); const all = async when => { for (const [k, want] of [['w', [1, 0]], ['s', [-1, 0]], ['a', [0, -1]], ['d', [0, 1]], ['ArrowUp', [1, 0]], ['ArrowRight', [0, 1]]]) t.same(await step(k), want, `ahead and to the right after ${k}, ${when}`); }; await all('looking down the course');
      await t.page.mouse.move(400, 400); await t.run(34); const was = await t.eval(() => SHready.yaw); await t.page.mouse.move(900, 400, { steps: 5 }); await t.run(34); const now = await t.eval(() => SHready.yaw); t.check(was - now > 0.8 && was - now < 1.6, `moving the mouse 500 to the right turned the view by ${(was - now).toFixed(2)}`); await all('looking to the right');
    },
    'with the sound off nothing plays, also after opening the game again': async t => {
      const hops = async () => { await t.eval(() => { window.__beeps = 0; if (window.__ears) return; window.__ears = true; const make = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { __beeps++; return make.call(this); }; }); await t.key(' ', 100); await t.run(900); return (await t.eval(() => __beeps)) > 0; };
      await t.press('#play'); t.same(await hops(), true, 'a sound when jumping'); await t.key('m'); t.same(await hops(), false, 'a sound when jumping after M'); await t.key('Escape'); const off = await t.text('#mute'); await t.load(true); t.same(await t.text('#mute'), off, 'the sound button after opening the game again'); await t.press('#play'); t.same(await hops(), false, 'a sound when jumping after opening the game again');
      await t.key('Escape'); await t.press('#mute'); t.check(await t.text('#mute') !== off, 'the sound button did not change'); await t.press('#play'); t.same(await hops(), true, 'a sound when jumping after switching it on again');
    },
    'in the moment after the finish Esc, R and Menu do nothing, and the true time is kept': async t => {
      await t.press('#play'); await t.eval(() => { SH.S.going = true; SH.S.run = 50; }); await over(t, 'end'); await t.needs(() => SH.S.won, 1500, 'the finish was not reached'); const at = await t.eval(() => [SH.S.z, +SH.S.run.toFixed(2)]);
      await t.page.keyboard.press('Escape'); await t.page.keyboard.press('r'); await t.press('#menuBtn'); t.same(await t.eval(() => [document.querySelector('#menu').hidden, SH.S.won, SH.S.z]), [true, true, at[0]], 'the menu hidden, the finish counted and the runner where they were');
      await t.needs(() => !document.querySelector('#won').hidden, 3000, 'no finish screen'); t.same(await t.eval(() => [document.querySelector('#menu').hidden, +localStorage['swaphop:best']]), [true, at[1]], 'the menu hidden and the best time kept');
    },
    'Space held through the finish does not press the button on the finish screen': async t => {
      await t.press('#play'); await t.page.keyboard.down(' '); await finish(t); await t.page.keyboard.down(' '); await t.run(300); await t.page.keyboard.up(' '); await t.run(300);
      t.same(await t.eval(() => [document.querySelector('#won').hidden, SH.S.won]), [false, true], 'the finish screen still up after letting go of Space'); await t.key(' ', 50); await t.needs(() => document.querySelector('#won').hidden, 1000, 'a new press of Space did not start the next run');
    },
    'going to another tab opens the menu and stops the clock': async t => {
      await t.press('#play'); await t.key('w', 300); await t.eval(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); const was = await t.eval(() => SH.S.run);
      await t.run(5000); t.same([await t.eval(() => [document.querySelector('#menu').hidden, SH.S.run]), await t.text('#play')], [[false, was], 'Keep going'], 'the menu, the clock and the button after five seconds away');
    },
    'in Spanish the menu, the stage and the result are Spanish, and change with the switch': async t => {
      await t.eval(() => BackRoomLang.set('es')); await t.run(50); t.same([await t.text('h1'), await t.text('#play'), await t.text('#mute'), await t.text('#again')], ['Swaphop', 'Jugar', 'Sonido: sí', 'Empezar de cero'], 'the name and the menu');
      await t.press('#play'); await t.run(50); t.same([await t.text('#sName'), await t.text('#sTip'), await t.text('#nums div:nth-child(2)')], ['1/6 Calentamiento', 'Llega a la meta. Cuidado con los huecos.', 'Caídas: 0'], 'the words while running');
      await finish(t, 80); t.same(await t.text('#result'), await t.eval(() => `${SH.S.run.toFixed(1)} segundos, 0 caídas. Ese es el tiempo a vencer.`), 'the result');
      await t.eval(() => BackRoomLang.set('en')); await t.run(50); t.same([await t.text('#replay'), await t.text('#result'), await t.text('#sName')], ['Run it again', await t.eval(() => `${SH.S.run.toFixed(1)} seconds, 0 falls. That is the time to beat.`), '1/6 Warm up'], 'the same after choosing EN');
    },
    'the stick and JUMP work together': { size: 'phone', test: async t => {
      await t.press('#play'); const [x, y] = await t.mid('#stick'), j = await t.mid('#jump'), z = await t.eval(() => SH.S.z); await t.finger('touchStart', [[x, y]]); await t.finger('touchMove', [[x, y - 50]]); await t.run(150); await t.finger('touchStart', [[x, y - 50], j]); await t.run(250);
      t.check(await t.eval(z => SH.S.side === 1 && !SH.S.on && SH.S.vz > 5 && SH.S.z > z + 1.5, z), 'it did not run and jump at once: ' + JSON.stringify(await t.eval(() => [SH.S.side, SH.S.vz, SH.S.z]))); await t.finger('touchEnd');
    } },
    'the Menu button works on a phone': { size: 'phone', test: async t => { await t.press('#play'); await t.run(300); await t.press('#menuBtn'); await t.needs(() => !document.querySelector('#menu').hidden, 500, 'the menu did not open'); } },
  },
  breaks: [
    { name: 'the layer for looking round lies over the Menu button', find: 'inset:0;z-index:1;pointer-events:none;', put: 'inset:0;pointer-events:none;', test: 'the Menu button works on a phone', size: 'phone' },
    { name: 'a jump does not swap the blocks', file: 'core.js', find: 'S.side = 1 - S.side;', put: '', test: 'a jump makes the blue blocks solid, the next one takes them away' },
    { name: 'red does nothing', file: 'core.js', find: "if (q.kind === 'kill' && hit(q, S.x, S.y, S.z)) return die();", put: '', test: 'red bricks send you back, and the clock goes on' },
    { name: 'pads are not remembered', file: 'core.js', find: 'S.pad = S.on.stage; S.side = 0;', put: 'S.side = 0;', test: 'a green pad is where you come back to' },
    { name: 'any time is the best', file: 'game.js', find: 'rec = !old || t < old;', put: 'rec = true;', test: 'the finish keeps the best time only' },
    { name: 'a moving block slides away under you', file: 'core.js', find: 'if (S.on === b) { S.x += b.x - ox; S.z += b.z - oz; }', put: '', test: 'a moving block takes you along with it' },
    { name: 'every jump is a full one', file: 'core.js', find: 'if (!inp.jump && S.held && S.vy > 4) S.vy = 4;', put: '', test: 'a tap is a small hop, a held jump goes higher, and holding on does not jump again' },
    { name: 'a held jump jumps again and again', file: 'core.js', find: 'if (inp.jump && !S.held) S.buf', put: 'if (inp.jump) S.buf', test: 'a tap is a small hop, a held jump goes higher, and holding on does not jump again' },
    { name: 'R does nothing', file: 'game.js', find: "if (e.code === 'KeyR' && !e.repeat) G.spawn(S.pad);", put: '', test: 'R brings you back to the furthest green pad: no fall, and the clock goes on' },
    { name: 'an earlier pad takes your progress away', file: 'core.js', find: 'S.on.stage > S.pad', put: 'S.on.stage !== S.pad', test: 'R brings you back to the furthest green pad: no fall, and the clock goes on' },
    { name: 'a new run keeps the old falls', file: 'core.js', find: 'run: 0, going: false, falls: 0, won: false });', put: 'run: 0, going: false, won: false });', test: 'falls are counted up to the finish, and a new run starts at none' },
    { name: 'Start over only goes on', file: 'game.js', find: "$('again').onclick = $('replay').onclick = () => start(true);", put: "$('replay').onclick = () => start(true); $('again').onclick = () => start(false);", test: 'falls are counted up to the finish, and a new run starts at none' },
    { name: 'the second finger is ignored', file: 'game.js', find: "finger($('jump'), () => { tJump = true; }", put: "finger($('jump'), e => { tJump = e.isPrimary; }", test: 'the stick and JUMP work together', size: 'phone' },
    { name: 'one gap is too wide to jump', file: 'core.js', find: "next('B', 2.8, { dy: 0.6 });", put: "next('B', 7, { dy: 0.6 });", test: 'the whole course can be run with the keys, from the first pad to the finish' },
    { name: 'jumps are a little too low', file: 'core.js', find: 'JUMP: 9.7', put: 'JUMP: 6.5', test: 'the whole course can be run with the keys, from the first pad to the finish' },
    { name: 'too late over the edge is too late', file: 'core.js', find: 'S.coy = S.on ? P.COYOTE : S.coy - dt;', put: 'S.coy = S.on ? P.COYOTE : 0;', test: 'a jump just after the edge or just before landing still counts, a good bit later or earlier it does not' },
    { name: 'a press before landing is lost', file: 'core.js', find: 'else S.buf -= dt;', put: 'else S.buf = 0;', test: 'a jump just after the edge or just before landing still counts, a good bit later or earlier it does not' },
    { name: 'you can jump in the air', file: 'core.js', find: 'S.buf > 0 && S.coy > 0', put: 'S.buf > 0', test: 'a jump just after the edge or just before landing still counts, a good bit later or earlier it does not' },
    { name: 'the clock runs before you move', file: 'core.js', find: 'if (!S.going && (inp.x || inp.z || inp.jump)) S.going = true;', put: 'S.going = true;', test: 'the clock starts with your first step, stands in the menu and stops at the finish' },
    { name: 'the clock goes on after the finish', file: 'core.js', find: 'if (S.won) return;', put: 'if (S.won) { S.run += dt; return; }', test: 'the clock starts with your first step, stands in the menu and stops at the finish' },
    { name: 'the keys do not turn with the view', file: 'game.js', find: 'inp.x = (f * s - r * c) / l; inp.z = (f * c + r * s) / l;', put: 'inp.x = -r / l; inp.z = f / l;', test: 'the keys go the way you look' },
    { name: 'left and right are the wrong way round', file: 'game.js', find: 'let r = (key.KeyD || key.ArrowRight || 0) - (key.KeyA || key.ArrowLeft || 0)', put: 'let r = (key.KeyA || key.ArrowLeft || 0) - (key.KeyD || key.ArrowRight || 0)', test: 'the keys go the way you look' },
    { name: 'the sound button silences nothing', file: 'game.js', find: 'if (!ac || mute) return;', put: 'if (!ac) return;', test: 'with the sound off nothing plays, also after opening the game again' },
    { name: 'sound off is forgotten', file: 'game.js', find: "try { localStorage.setItem('swaphop:mute', v ? '1' : '0'); } catch (e) {}", put: '', test: 'with the sound off nothing plays, also after opening the game again' },
    { name: 'the menu does not stop the game', file: 'game.js', find: 'function pause() { if (!playing || S.won) return; playing = false;', put: 'function pause() { if (!playing || S.won) return;' },
    { name: 'the menu opens over the finish', file: 'game.js', find: 'function pause() { if (!playing || S.won) return;', put: 'function pause() { if (!playing) return;', test: 'in the moment after the finish Esc, R and Menu do nothing, and the true time is kept' },
    { name: 'the keys still work after the finish', file: 'game.js', find: 'if (!playing || S.won) return; key[e.code] = 1;', put: 'if (!playing) return; key[e.code] = 1;', test: 'in the moment after the finish Esc, R and Menu do nothing, and the true time is kept' },
    { name: 'a held Space skips the finish screen', file: 'game.js', find: 'if (!e.repeat) held = playing; if (held) e.preventDefault();', put: '', test: 'Space held through the finish does not press the button on the finish screen' },
    { name: 'the game runs on in another tab', file: 'game.js', find: 'if (document.hidden) pause();', put: '', test: 'going to another tab opens the menu and stops the clock' },
    { name: 'the result stays in the old language', file: 'game.js', find: 'if (said) said();', put: '', test: 'in Spanish the menu, the stage and the result are Spanish, and change with the switch' },
    { name: 'the best time is not saved', file: 'game.js', find: 'if (rec) save.best = +t.toFixed(2);', put: '' },
  ],
};
