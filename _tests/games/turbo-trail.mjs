// Turbo Trail
import { onlineTest } from '../lib/online.mjs';

const run = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
// stand right in front of the portal at the end of the level, with this much on its clock, and run in
const portal = async (t, sec) => {
  await run(t, 60); await t.eval(sec => { const { G, me } = __sr, p = G.W.portal, x = Math.sin(p.pyaw), z = Math.cos(p.pyaw); Object.assign(me, { x: p.x + x * 2.6, y: p.y - 2.2, z: p.z + z * 2.6, vx: 0, vy: 0, vz: 0, yaw: p.pyaw }); G.camYaw = p.pyaw; if (sec) { G.lvT0 = G.t - sec; } }, sec);
  await run(t, 450);
};
const prog = t => t.eval(() => JSON.parse(localStorage['turbotrail:prog']));

const ROOM = {
  join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __sr.G.mode === 'online' && __sr.Net.refs && __sr.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
  players: () => 1 + [...__sr.Net.others.keys()].filter(k => __sr.Net.live(k)).length,
};
// both windows are in the same race, and it has begun
const racing = (a, b, both, ms, words) => { const on = () => __sr.G.rs && __sr.G.rs.ph === 'race' && __sr.G.t > 1 && __sr.Net.now() > __sr.G.rs.t0 && __sr.G.rs.id; return both(ms, async () => { const [p, q] = [await a.eval(on), await b.eval(on)]; return !!p && p === q; }).then(ok => a.need(ok, words)); };
// the last portal of the race, as soon as a time like that counts (one in under half the gold times doesn't)
const finish = async (t, both) => {
  await t.eval(() => { const G = __sr.G; G.ci = G.rs.cs.length - 1; __sr.enterLevel(G.rs.cs[G.ci]); });
  const least = 1 + await t.eval(() => __sr.G.rs.cs.reduce((t, c) => t + __sr.MEDALS[c][0] / 2, 0)); await both(90000, () => t.eval(s => __sr.G.t > s, least));
  await t.eval(() => { const { G, me } = __sr, p = G.W.portal; Object.assign(me, { x: p.x, y: p.y - 2.2, z: p.z, vx: 0, vy: 0, vz: 0 }); }); await both(1500);
};
const PACE = 'the ghost takes as long as your best run did';
const OVER = 'online, the race is over half a minute after the first one home, and somebody else is the host when the host leaves';

export default {
  ready: () => window.__sr && __sr.G.W,
  start: t => t.press('#playBtn'),
  playing: () => __sr.G.mode !== 'menu' && !__sr.G.paused && !__sr.G.overlay,
  now: () => [__sr.G.t.toFixed(1), __sr.me.x.toFixed(1), __sr.me.y.toFixed(1), __sr.me.z.toFixed(1)],
  play: async t => { await run(t, 700); if (t.touch) await t.press('#tJump'); else await t.key(' ', 100); await run(t, 500); },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => __sr.G.paused, resume: t => t.press('#resume'),
  more: t => run(t, 400),
  // a full run from its last level: the results, then Run again
  restart: async t => { await t.eval(() => { __sr.startRun(); __sr.enterLevel(24); __sr.G.runSplits = Array.from({ length: 24 }, (_, i) => (i + 1) * 9); }); await portal(t); await t.needs(() => !document.querySelector('#results').hidden, 1500, 'no results after the last portal'); await t.fits('results'); await t.press('#resAgain'); },
  fresh: () => __sr.G.mode === 'run' && __sr.G.li === 0 && __sr.G.runT0 === null,
  saves: ['turbotrail:prog'], saved: () => [__sr.prog.run, __sr.prog.best, __sr.prog.runs],

  rules: {
    'a level can be run, and its time, medal and next level are kept': async t => {
      await t.press('#playBtn'); await t.eval(() => __sr.autopilot(true)); await t.needs(() => __sr.G.li === 1, 25000, 'the running bot never got through level 1-1'); const p = await prog(t), m = await t.eval(() => __sr.MEDALS[0]);
      t.check(p.best[0] > 3 && p.best[0] <= m[1], `the bot took ${p.best[0]} s, gold is ${m[0]} and silver ${m[1]}`); t.same([p.reached, p.clears], [1, 1], 'levels opened and cleared'); const stars = p.best[0] <= m[0] ? 3 : 2;
      await t.load(true); t.same(await t.text('#pStars'), String(stars), 'stars on the menu after opening the game again'); t.check((await t.text('#playSub')).startsWith('Level 1-2'), 'Play goes on at level 1-2'); await t.press('#playBtn'); t.same(await t.eval(() => __sr.G.li), 1, 'the level Play opens');
    },
    'only a faster time is a new best': async t => {
      const again = async sec => { await t.eval(() => __sr.startLevels(0)); await portal(t, sec); await t.needs(() => __sr.G.li === 1, 800, 'the portal did nothing'); return (await prog(t)).best[0]; };
      const a = await again(9); t.check(a > 9 && a < 9.6, `nine seconds saved as ${a}`); t.same(await again(12), a, 'the best after a slower run'); t.check((await t.text('#split')).startsWith('+'), `the split after a slower run says ${await t.text('#split')}`); const c = await again(7); t.check(c > 7 && c < 7.6, `the best after a faster run is ${c}`);
    },
    'a fall starts the level again with its clock at zero': async t => {
      await t.press('#playBtn'); await run(t, 800); await t.eval(() => { __sr.me.x += 60; }); await t.needs(() => __sr.G.respawnAt, 4000, 'falling into the sea did nothing'); await t.needs(() => !__sr.G.respawnAt, 1500, 'it never came back'); await t.run(100);
      const [far, clock, falls] = await t.eval(() => [Math.hypot(__sr.me.x - __sr.G.W.spawn.x, __sr.me.z - __sr.G.W.spawn.z), document.querySelector('#timer').textContent, __sr.prog.falls]); t.check(far < 1, `came back ${far.toFixed(1)} from the start`); t.check(+clock.replace(':', '') === 0, `the clock says ${clock}`); t.same(falls, 1, 'falls');
    },
    'a full run keeps its clock through a fall, and its best time': async t => {
      const full = async sec => { await t.press('#runBtn'); await run(t, 300); await t.eval(sec => { __sr.G.runT0 = __sr.G.t - sec; __sr.me.x += 60; }, sec); await t.needs(() => __sr.G.respawnAt, 4000, 'falling did nothing'); await t.run(500); t.check(await t.eval(() => __sr.G.t - __sr.G.runT0) > sec, 'the fall set the clock of the full run back');
        await t.eval(() => { __sr.enterLevel(24); __sr.G.runSplits = Array.from({ length: 24 }, (_, i) => (i + 1) * 8); }); await portal(t); await t.needs(() => !document.querySelector('#results').hidden, 1500, 'no results after the last portal'); const title = await t.text('#resTitle'); await t.press('#resMenu'); return [title, (await prog(t)).run.t]; };
      const [a, best] = await full(300); t.same(a, 'Run complete!', 'the title after the first run'); t.check(best > 300 && best < 306, `a run of a little over 300 s saved as ${best}`); t.same(await full(330), ['Run complete', best], 'after a slower run'); await t.load(true); t.check(/^5:0\d\.\d+$/.test(await t.text('#pRun')), `the best run on the menu says ${await t.text('#pRun')}`);
    },
    'every level can be run to its portal, in time for a medal': async t => {
      const all = await t.eval(() => __sr.LEVELS.map((L, i) => { const r = __sr.runBot(__sr.buildLevel(i), 0, 60); return [L[0], r.ok ? +r.t.toFixed(2) : r.why, __sr.MEDALS[i][2]]; })); t.check(all.length > 1, `only ${all.length} levels`);
      for (const [name, got, bronze] of all) t.check(typeof got === 'number' && got <= bronze, `${name}: the running bot ${typeof got === 'number' ? `took ${got} s, and bronze is ${bronze}` : got}`);
    },
    'gold, silver and bronze give three, two and one star, and the list shows them': async t => {
      const M = await t.eval(() => __sr.MEDALS), times = [M[0][0] - 1.5, M[1][0] + 0.5, M[2][1] + 0.5, M[3][2] + 0.5]; await t.press('#playBtn');
      for (const [i, sec] of times.entries()) { await portal(t, sec); await t.needs(i => __sr.G.li === i + 1, 1500, `the portal of level ${i + 1} did nothing`, i); } await t.key('Escape'); await t.press('#leave');
      t.same([await t.text('#pStars'), await t.text('#pGolds')], ['6', '1'], 'stars and gold medals on the menu after a gold, a silver, a bronze and nothing'); await t.press('#lvlBtn');
      t.same(await t.eval(() => [...document.querySelectorAll('#worlds .lvls button')].map(b => (b.disabled ? 'shut' : b.className || 'open')).slice(0, 7)), ['gold', 'silver', 'bronze', 'open', 'open', 'shut', 'shut'], 'the first seven levels in the list'); await t.press('#worlds .world:first-child .lvls button:nth-child(3)'); t.same(await t.eval(() => [__sr.G.mode, __sr.G.li]), ['levels', 2], 'pressing the third');
    },
    'stars open speed and trails in the Garage, and your pick is kept': async t => {
      const speed = '#speedSeg button:nth-child(2)', trail = '#trails button:nth-child(2)', shut = s => t.eval(s => document.querySelector(s).disabled, s), needs = async s => +/\d+/.exec(await t.text(s + ' small'))[0];
      const stars = n => t.eval(n => { __sr.prog.best = __sr.MEDALS.map(m => { const k = Math.min(3, n); n -= k; return k ? m[3 - k] : 0; }); __sr.toMenu(); }, n), fast = async () => { await t.press('#playBtn'); await run(t, 700); return t.eval(() => +document.querySelector('#spd').textContent && Math.hypot(__sr.me.vx, __sr.me.vz)); };
      const plain = await fast(); await t.key('Escape'); await t.press('#leave');
      for (const s of [trail, speed]) { t.same(await shut(s), true, `“${await t.text(s)}” with no stars is shut`); const n = await needs(s); await stars(n - 1); t.same(await shut(s), true, `“${await t.text(s)}” with ${n - 1} stars is shut`); await stars(n); t.same(await shut(s), false, `“${await t.text(s)}” with ${n} stars is shut`); await t.press(s); }
      await t.load(true); t.same(await t.eval(l => l.map(s => document.querySelector(s).getAttribute('aria-pressed')), [speed, trail]), ['true', 'true'], 'the speed and the trail picked, once the game is opened again'); const now = await fast(); t.check(now > plain * 1.02, `the runner reaches ${now.toFixed(2)} with the faster shoes, ${plain.toFixed(2)} without`);
    },
    'jump pads, speed pads and striped walls do their work': async t => {
      // the highest and the fastest in the next moments; and a runner put somewhere in the air
      const most = ms => t.eval(async ms => { let y = -1e9, v = 0; await __clk.run(ms, () => { const m = __sr.me; y = Math.max(y, m.y); v = Math.max(v, Math.hypot(m.vx, m.vz)); return false; }); return [y, v]; }, ms), go = i => t.eval(i => { __sr.prog.reached = __sr.LEVELS.length - 1; __sr.startLevels(i); }, i);
      await go(0); await t.page.keyboard.down('w'); const [, runs] = await most(700); await t.page.keyboard.up('w'); await t.key('r'); const y0 = await t.eval(() => __sr.me.y); await t.page.keyboard.press(' '); const jump = (await most(700))[0] - y0; t.check(jump > 1, `a jump goes ${jump.toFixed(1)} up`);
      await go(2); const pad = await t.eval(() => { const p = __sr.G.W.parts.find(p => p.bounce), y = p.y + p.hy; Object.assign(__sr.me, { x: p.x, y: y + 0.3, z: p.z, vx: 0, vy: 0, vz: 0 }); return y; }), up = (await most(900))[0] - pad; t.check(up > jump * 1.5, `the jump pad throws ${up.toFixed(1)} up, a jump goes ${jump.toFixed(1)}`);
      await go(3); await t.eval(() => { const p = __sr.G.W.parts.find(p => p.zone === 'speed'); Object.assign(__sr.me, { x: p.x, z: p.z, vx: 0, vz: 0 }); }); const [, v] = await most(300); t.check(v > runs * 1.5, `the speed pad gives ${v.toFixed(1)}, running gives ${runs.toFixed(1)}`);
      await go(8); const wall = async off => { await t.eval(off => { const [p, q] = __sr.G.W.parts.filter(p => p.wj), d = Math.hypot(q.x - p.x, q.z - p.z), nx = (q.x - p.x) / d, nz = (q.z - p.z) / d; Object.assign(__sr.me, { x: p.x + nx * (0.5 + off), y: p.y + 2, z: p.z + nz * (0.5 + off), vx: -nx, vz: -nz, vy: -1, gr: false, gp: null, coy: 0, buf: 0 }); }, off); await t.run(50); await t.key(' '); return t.eval(() => __sr.me.vy); };
      const [free, off] = [await wall(2.2), await wall(0.45)]; t.check(free < 0, `Jump in the middle of the air pushes up (${free.toFixed(1)})`); t.check(off > 5, `Jump at a striped wall gives ${off.toFixed(1)} up`);
    },
    'R starts the level over, T the whole run': async t => {
      const at = () => t.eval(() => { const { G, me } = __sr, s = G.W.spawn; return { li: G.li, far: Math.hypot(me.x - s.x, me.z - s.z), clock: G.runT0 == null ? 0 : G.t - G.runT0 }; });
      await t.press('#runBtn'); await portal(t); await t.needs(() => __sr.G.li === 1, 1500, 'the portal did nothing'); await run(t, 400); const a = await at(); t.check(a.far > 2, `running got ${a.far.toFixed(1)} far`); await t.key('r'); const b = await at(); t.same([b.li, b.far < 1], [1, true], `the level, and back at its start after R (${b.far.toFixed(1)} away)`); t.check(b.clock > a.clock, `R set the clock of the full run from ${a.clock.toFixed(2)} to ${b.clock.toFixed(2)}`);
      await run(t, 400); await t.key('t'); const c = await at(); t.same([c.li, c.far < 1, c.clock, await t.text('#timer'), await t.eval(() => __sr.G.runSplits.length)], [0, true, 0, '0.00', 0], 'the level, back at the start, both clocks and the splits after T');
    },
    'a full run shows how far ahead of your best run you are, at every portal and at the end': async t => {
      // the best run so far: ten seconds a level
      const n = await t.eval(() => { const sp = __sr.LEVELS.map((_, i) => (i + 1) * 10); __sr.prog.run = { t: sp[sp.length - 1], sp }; return sp.length; }), num = s => +s.replace('−', '-'), near = (a, b) => Math.abs(a - b) < 0.02;
      const at = async (i, sec, level) => { await run(t, 60); await t.eval(s => { __sr.G.runT0 = __sr.G.t - s; }, sec); await portal(t, level); await t.needs(i => __sr.G.li === i + 1, 1500, `the portal of level ${i + 1} did nothing`, i); const [text, how, sp] = await t.eval(i => { const e = document.querySelector('#split'); return [e.style.opacity === '1' ? e.textContent : '', e.className, __sr.G.runSplits[i]]; }, i); return { text, how, d: sp - (i + 1) * 10 }; };
      await t.press('#runBtn'); const a = await at(0, 6, 6); t.check(a.d < -2 && near(num(a.text), a.d) && a.how === 'ahead', `${a.d.toFixed(2)} s against the best run after the first level, and it shows “${a.text}”, ${a.how}`); const b = await at(1, 23, 17); t.check(b.d > 2 && near(num(b.text), b.d) && b.how === 'behind', `${b.d.toFixed(2)} s against the best run after the second level, and it shows “${b.text}”, ${b.how}`);
      const p = await prog(t); t.check(p.reached === 2 && p.best[0] > 6 && p.best[0] < 7 && p.best[1] > 17 && p.best[1] < 18, `after levels of a little over 6 and 17 s in a full run, level ${p.reached + 1} is open and the bests are ${p.best.slice(0, 2)}`);
      // the last level: a second behind up to level 10, two seconds ahead after it, and home a little under five seconds ahead
      await t.eval(n => { __sr.enterLevel(n - 1); __sr.G.runSplits = Array.from({ length: n - 1 }, (_, i) => (i + 1) * 10 + (i < 10 ? 1 : -2)); }, n); await run(t, 60); await t.eval(s => { __sr.G.runT0 = __sr.G.t - s; }, n * 10 - 5); await portal(t); await t.needs(() => !document.querySelector('#results').hidden, 1500, 'no results after the last portal');
      const r = await t.eval(() => ({ big: document.querySelector('#resTime').textContent, sub: document.querySelector('#resSub').textContent, tm: [...document.querySelectorAll('#resList .tm')].map(e => e.textContent), dt: [...document.querySelectorAll('#resList .dt')].map(e => e.textContent + (e.classList.contains('a') ? ' ahead' : ' behind')) })), secs = s => s.split(':').reduce((m, v) => m * 60 + +v, 0), total = secs(r.big);
      t.check(total > n * 10 - 5 && total < n * 10 - 4, `a run of a little over ${n * 10 - 5} s shows ${r.big}`); t.same(r.dt.slice(0, n - 1), Array.from({ length: n - 1 }, (_, i) => (i < 10 ? '+1.00 behind' : '−2.00 ahead')), 'against the old best run, level by level'); t.check(near(num(r.dt[n - 1].split(' ')[0]), total - n * 10), `at the last portal: ${r.dt[n - 1]}`);
      t.check(r.tm.length === n && Math.abs(r.tm.reduce((m, s) => m + secs(s), 0) - total) < 0.2, `the times of the ${r.tm.length} levels make ${r.tm.reduce((m, s) => m + secs(s), 0).toFixed(2)} s, the run took ${r.big}`); t.check(near(+/[\d.]+/.exec(r.sub)[0], n * 10 - total), `faster than the old best by: ${r.sub}`); const kept = (await prog(t)).run; t.check(near(kept.t, total) && kept.sp.length === n && kept.sp[0] === 11, `kept as the best run: ${kept.t} s, ${kept.sp.length} portals, the first at ${kept.sp[0]}`);
    },
    'the ghost of your best run on a level runs along, unless you switch it off': async t => {
      const data = () => t.eval(() => localStorage['turbotrail:ghost:0'] || ''), open = async () => { await t.press('#lvlBtn'); await t.press('#worlds .world:first-child .lvls button:first-child'); }, menu = async () => { await t.key('Escape'); await t.press('#leave'); };
      // where the runner and the ghost are in the next moments, by the clock of the level
      const track = ms => t.eval(async ms => { const l = []; await __clk.run(ms, () => { const { G, me } = __sr, g = G.ghostAv; if (G.lvT0 != null) l.push([G.t - G.lvT0, me.x, me.z, g && g.root.visible ? [g.root.position.x, g.root.position.z] : null]); return false; }); return l; }, ms), level = () => t.eval(() => __sr.startLevels(0)), next = () => t.needs(() => __sr.G.li === 1, 1500, 'the portal did nothing');
      await level(); await t.page.keyboard.down('w'); const mine = await track(1000); await t.page.keyboard.up('w'); t.same(mine.some(p => p[3]), false, 'a ghost on a level never run before'); await portal(t, 9); await next(); const first = await data();
      const seen = async () => { await t.key(' '); return (await track(800)).filter(p => p[3] && p[0] > 0.1); }; await level(); const g = await seen(); t.check(g.length > 20, `the ghost was there in ${g.length} of 48 frames`);
      const off = Math.max(...g.map(([s, , , [x, z]]) => { const m = mine.reduce((a, b) => (Math.abs(b[0] - s) < Math.abs(a[0] - s) ? b : a)); return Math.hypot(m[1] - x, m[2] - z); })), far = g.length ? Math.hypot(g[g.length - 1][3][0] - mine[0][1], g[g.length - 1][3][1] - mine[0][2]) : 0; t.check(off < 0.7 && far > 4, `the ghost is up to ${off.toFixed(1)} away from where the best run was, and gets ${far.toFixed(1)} far`);
      await portal(t, 12); await next(); t.check(await data() === first, 'a slower run is the ghost now'); await level(); await portal(t, 5); await next(); const fast = await data(); t.check(fast && fast !== first, 'a faster run did not become the ghost');
      await menu(); await t.press('#ghostSeg [data-v="0"]'); await t.load(true); await open(); t.same((await seen()).length, 0, 'frames with a ghost once it is switched off and the game opened again'); await menu(); await t.press('#ghostSeg [data-v="1"]'); await open(); await t.key(' '); t.check((await track(400)).some(p => p[3]), 'no ghost once it is switched on again');
    },
    [PACE]: async t => {
      await t.eval(() => { __sr.startLevels(0); }); await t.run(11000); await t.eval(() => { __sr.autopilot(true); }); await t.needs(() => __sr.G.li === 1, 25000, 'the running bot never got through level 1-1'); await t.eval(() => { __sr.startLevels(0); }); await t.key(' ');
      const ends = await t.eval(async () => { let last = 0; await __clk.run(20000, () => { const { G } = __sr, on = G.ghostAv && G.ghostAv.root.visible; if (on) last = G.t - G.lvT0; return last > 1 && !on; }); return last; }), best = (await prog(t)).best[0]; t.check(Math.abs(ends - best) < 0.2, `the best run took ${best.toFixed(2)} s, and its ghost is home after ${ends.toFixed(2)}`);
    },
    'lasers, crumbling and blinking blocks, ice and low gravity do their work': async t => {
      const go = i => t.eval(i => { __sr.prog.reached = __sr.LEVELS.length - 1; __sr.startLevels(i); }, i);
      // a runner standing on a part (or at a place on it), and whether it is still up there after a moment
      const put = (kind, o = {}) => t.eval(([kind, o]) => { const p = kind === 'start' ? null : __sr.G.W.parts.find(p => p[kind]), s = __sr.G.W.spawn, y = p ? p.y + p.hy : s.y; Object.assign(__sr.me, { x: p ? p.x : s.x, y, z: p ? p.z : s.z, vx: 0, vy: 0, vz: 0, gr: true, gp: p, coy: 0, buf: 0 }, o); return y; }, [kind, o]), up = async y => await t.eval(() => __sr.me.y) > y - 0.1 && !await t.eval(() => __sr.G.respawnAt);
      // waits for the moment a timed part goes on or off
      const turns = (kind, on) => t.needs(([kind, on]) => { const { G } = __sr, p = G.W.parts.find(p => p.timed && !!p.kill === (kind === 'laser')), f = (G.t / p.timed.per + p.timed.ph) % 1, k = on ? f : f - p.timed.on; return k >= 0 && k * p.timed.per < 0.04; }, 5000, `no ${kind} that turns ${on ? 'on' : 'off'}`, [kind, on]);
      await go(6); await turns('laser', false); const floor = await t.eval(() => { const { G, me } = __sr, p = G.W.parts.find(p => p.kill && p.timed); Object.assign(me, { x: p.x, y: p.y - p.hy, z: p.z, vx: 0, vy: 0, vz: 0 }); return [me.y, p.timed.per * (1 - p.timed.on) * 1000]; }); await t.run(floor[1] - 150); t.same(await up(floor[0]), true, 'standing in a laser that is off'); await t.run(300); t.same(await t.eval(() => !!__sr.G.respawnAt), true, 'dead once it is on');
      await go(13); let y = await put('crumble'); await t.run(300); const c = [await up(y)]; await t.run(400); c.push(await up(y)); await put('start'); await t.run(1000); await put('crumble'); await t.run(250); c.push(await up(y)); await put('start'); await t.run(2000); await put('crumble'); await t.run(250); c.push(await up(y)); t.same(c, [true, false, false, true], 'a crumbling block holds: after 0.3 s, 0.7 s, two seconds and four seconds');
      await go(18); await turns('block', true); y = await put('timed'); await t.run(1000); const b = [await up(y)]; await turns('block', false); await t.run(300); b.push(await up(y)); t.same(b, [true, false], 'a blinking block holds: while it is there, and once it is gone');
      await go(15); const slide = async kind => { await t.run(50); await put(kind, { vz: -10 }); const z = await t.eval(() => __sr.me.z); await t.run(400); return z - await t.eval(() => __sr.me.z); }, [ice, dry] = [await slide('ice'), await slide('start')]; t.check(ice > 2.5 && ice > dry * 3, `a runner that lets go slides ${ice.toFixed(1)} on ice, ${dry.toFixed(1)} on dry ground`);
      await go(20); const jump = async () => { await t.run(100); const y0 = await t.eval(() => __sr.me.y); await t.page.keyboard.press(' '); return await t.eval(async () => { let y = -1e9; await __clk.run(1500, () => { y = Math.max(y, __sr.me.y); return false; }); return y; }) - y0; }, low = await jump(); await t.eval(() => { const { G, me } = __sr, p = G.W.parts.find(p => p.zone === 'lowg'); Object.assign(me, { x: p.x, y: 0, z: p.z + p.hz - 1.5, vx: 0, vy: 0, vz: 0 }); }); const high = await jump(); t.check(low > 2 && high > low * 1.8, `a jump goes ${high.toFixed(1)} up in low gravity, ${low.toFixed(1)} without`);
    },
    [OVER]: { spec: { online: { ...ROOM, then: async (a, b, both) => {
      const race = t => t.eval(() => { const { G } = __sr; return [G.rs.id, G.rs.cs, G.rs.ph]; }), shown = t => t.eval(() => (document.querySelector('#results').hidden ? null : [...document.querySelectorAll('#resList .nm')].map(e => e.textContent.split(' ')[0])));
      await racing(a, b, both, 14000, 'the race did not start in both windows'); const n = (await race(a))[0]; await a.key('Escape'); await a.press('#setCourse [data-v="mix"]'); await a.press('#newRace'); await both(300); a.same([(await race(a))[0], (await race(b)).slice(0, 2)], [n + 1, (await race(a)).slice(0, 2)], 'the new race, in both windows');
      const worlds = await a.eval(() => __sr.G.rs.cs.map(i => __sr.LEVELS[i][1])); a.same([worlds.length, new Set(worlds).size], [5, 5], `levels in a mixed race, and how many worlds they are from (${worlds})`); await racing(a, b, both, 9000, 'the mixed race did not start in both windows');
      // the guest is home first, and the host never gets there
      await finish(b, both); for (const t of [a, b]) a.same(await t.eval(() => __sr.G.rs.fin.map(f => f[2])), ['Tester1'], `who has finished, in the ${t === a ? 'first' : 'second'} window`); await both(25000); a.same([(await race(a))[2], await shown(b)], ['race', null], 'the race and the results 27 seconds after the first one home'); await both(5000, async () => await shown(a) && await shown(b));
      a.same([await shown(a), await shown(b)], [['Tester1'], ['Tester1']], 'the results in both windows, half a minute after the first one home'); await a.press('#resMenu'); a.need(await both(20000, () => b.eval(n => __sr.G.host && __sr.G.rs.id === n && __sr.G.rs.ph === 'race' && __sr.G.t > 0.5 && __sr.Net.now() > __sr.G.rs.t0, n + 2)), 'the host left, and there was no next race for the one who stayed'); a.same([await b.eval(() => __sr.G.mode), await b.seen('#results')], ['online', false], 'the one who stayed is in the race, and the old results are gone');
    } } }, test: onlineTest },
  },
  online: {
    ...ROOM,
    // the same race for both, and the first to the last portal wins it in both windows
    then: async (a, b, both) => {
      a.need(await both(14000, async () => await a.eval(() => __sr.G.rs && __sr.G.t > 2.5 && __sr.G.t < 60) && await b.eval(() => __sr.G.rs && __sr.G.t > 2.5)), 'the race did not start in both windows'); const r = t => t.eval(() => [__sr.G.rs.id, __sr.G.rs.cs, __sr.G.li]); a.same(await r(b), await r(a), 'the race in the second window');
      await a.eval(() => { const G = __sr.G; G.ci = G.rs.cs.length - 1; __sr.enterLevel(G.rs.cs[G.ci]); });
      const least = 1 + await a.eval(() => __sr.G.rs.cs.reduce((t, c) => t + __sr.MEDALS[c][0] / 2, 0)); await both(least * 1000, () => a.eval(s => __sr.G.t > s, least));   // (a finish in under half the gold times doesn't count)
      await a.eval(() => { const { G, me } = __sr, p = G.W.portal; Object.assign(me, { x: p.x, y: p.y - 2.2, z: p.z, vx: 0, vy: 0, vz: 0 }); });
      await both(1500); for (const t of [a, b]) a.same(await t.eval(() => __sr.G.rs.fin.map(f => f[2])), ['Tester0'], `who has finished, in the ${t === a ? 'first' : 'second'} window`);
      // the second one home ends the race: the order for both, and a new race by itself
      await b.eval(() => { const { G, me } = __sr; G.ci = G.rs.cs.length - 1; __sr.enterLevel(G.rs.cs[G.ci]); const p = G.W.portal; Object.assign(me, { x: p.x, y: p.y - 2.2, z: p.z, vx: 0, vy: 0, vz: 0 }); }); const n = (await r(a))[0], shown = t => t.eval(() => (document.querySelector('#results').hidden ? null : [...document.querySelectorAll('#resList .nm')].map(e => e.textContent.split(' ')[0])));
      await both(3000, async () => await shown(a) && await shown(b)); for (const t of [a, b]) a.same(await shown(t), ['Tester0', 'Tester1'], `the results in the ${t === a ? 'first' : 'second'} window`);
      a.need(await both(12000, async () => (await r(a))[0] === n + 1 && (await r(b))[0] === n + 1), 'the next race did not start in both windows'); await both(300); a.same([await r(b), await shown(a), await shown(b)], [await r(a), null, null], 'the next race in the second window, and the old results in both');
    },
  },
  breaks: [
    { name: 'the next level does not open', find: 'if(i+1<NL)prog.reached=Math.max(prog.reached,i+1);', put: '', test: 'a level can be run, and its time, medal and next level are kept' },
    { name: 'any time is a new best', find: 'if(lt>0&&(!prev||lt<prev)){', put: 'if(lt>0){', test: 'only a faster time is a new best' },
    { name: 'a fall does nothing', find: "G.respawnAt=performance.now()+(G.mode==='menu'?600:280);", put: "if(G.mode==='menu')G.respawnAt=performance.now()+600;else me.dead=false,me.y=9;", test: 'a fall starts the level again with its clock at zero' },
    { name: 'a fall does not stop the level clock', find: "G.lvT0=G.mode==='levels'?null:", put: "G.lvT0=G.mode==='levels'?G.lvT0:", test: 'a fall starts the level again with its clock at zero' },
    { name: 'a slower full run replaces the best', find: 'const prev=prog.run,pb=!prev||total<prev.t;', put: 'const prev=prog.run,pb=true;', test: 'a full run keeps its clock through a fall, and its best time' },
    { name: 'the pause does not stop the runner', find: "G.paused=G.mode!=='online';", put: 'G.paused=false;' },
    { name: 'progress is not saved', find: "function saveProg(){store.set('prog',prog)}", put: 'function saveProg(){}' },
    { name: 'one level has a gap nobody can cross', find: 'B.lowg(18,6);B.lowg(18,4,4,3)', put: 'B.lowg(44,6);B.lowg(18,4,4,3)', test: 'every level can be run to its portal, in time for a medal' },
    { name: 'silver counts as gold', find: 'return t<=m[0]+1e-9?3:t<=m[1]+1e-9?2:', put: 'return t<=m[1]+1e-9?3:t<=m[1]+1e-9?2:', test: 'gold, silver and bronze give three, two and one star, and the list shows them' },
    { name: 'locked levels can be opened', find: 'b.disabled=!open;', put: '', test: 'gold, silver and bronze give three, two and one star, and the list shows them' },
    { name: 'the speeds need no stars', find: 'const ok=s.need<=st;', put: 'const ok=true;', test: 'stars open speed and trails in the Garage, and your pick is kept' },
    { name: 'a faster speed changes nothing', find: 'k--;return SPEEDS[k].m', put: 'k--;return 1', test: 'stars open speed and trails in the Garage, and your pick is kept' },
    { name: 'the picked speed is forgotten', find: 'prog.speed=clamp(prog.speed|0,0,SPEEDS.length-1);', put: 'prog.speed=0;', test: 'stars open speed and trails in the Garage, and your pick is kept' },
    { name: 'jump pads are weak', find: 'BOUNCE:28,', put: 'BOUNCE:16,', test: 'jump pads, speed pads and striped walls do their work' },
    { name: 'speed pads are slow', find: 'BOOST:27,', put: 'BOOST:13,', test: 'jump pads, speed pads and striped walls do their work' },
    { name: 'nobody can jump off a wall', find: 'else if(pl.wallT>0){', put: 'else if(false){', test: 'jump pads, speed pads and striped walls do their work' },
    { name: 'R does nothing', find: 'respawnMe();flash(.25);', put: 'flash(.25);', test: 'R starts the level over, T the whole run' },
    { name: 'T only starts the level over', find: "if(G.mode==='run'){startRun();flash(.3)}", put: "if(G.mode==='run'){respawnMe();flash(.3)}", test: 'R starts the level over, T the whole run' },
    { name: 'ahead and behind are the wrong way round', find: 'if(best)showSplit(split-best);', put: 'if(best)showSplit(best-split);', test: 'a full run shows how far ahead of your best run you are, at every portal and at the end' },
    { name: 'the results compare the run with itself', find: 'const d=prev?s-prev.sp[i]:null;', put: 'const d=prev?s-prog.run.sp[i]:null;', test: 'a full run shows how far ahead of your best run you are, at every portal and at the end' },
    { name: 'levels in a full run do not count', find: 'if(lt>0&&(!prev||lt<prev)){', put: "if(lt>0&&G.mode==='levels'&&(!prev||lt<prev)){", test: 'a full run shows how far ahead of your best run you are, at every portal and at the end' },
    { name: 'every run becomes the ghost', find: "if(G.mode==='levels'||!loadGhostData(i))saveGhost(i)}", put: '}saveGhost(i);', test: 'the ghost of your best run on a level runs along, unless you switch it off' },
    { name: 'the ghost cannot be switched off', find: 'G.ghost=ghostOn&&', put: 'G.ghost=', test: 'the ghost of your best run on a level runs along, unless you switch it off' },
    { name: 'the ghost is home before your best time', find: 'G.recT+=1/GHOST_HZ;', put: 'G.recT=G.t-G.lvT0+1/GHOST_HZ;', test: PACE },
    { name: 'the ghost is too slow', find: 'const t=(G.t-G.lvT0)*GHOST_HZ,', put: 'const t=(G.t-G.lvT0)*GHOST_HZ*.4,', test: 'the ghost of your best run on a level runs along, unless you switch it off' },
    { name: 'lasers never go off', find: 'return p.kill&&(!p.timed||phaseOn(p.timed,t))', put: 'return p.kill', test: 'lasers, crumbling and blinking blocks, ice and low gravity do their work' },
    { name: 'crumbling blocks stay away', find: 'if(e>=PHYS.CRUMBLE&&e<PHYS.CRUMBLE+PHYS.CRUMBLE_BACK)return false;', put: 'if(e>=PHYS.CRUMBLE)return false;', test: 'lasers, crumbling and blinking blocks, ice and low gravity do their work' },
    { name: 'blinking blocks are always there', find: 'if(p.timed&&!phaseOn(p.timed,t))return false;', put: '', test: 'lasers, crumbling and blinking blocks, ice and low gravity do their work' },
    { name: 'ice stops you like dry ground', find: '(ice?P.ICE_DEC:P.DEC)', put: 'P.DEC', test: 'lasers, crumbling and blinking blocks, ice and low gravity do their work' },
    { name: 'low gravity pulls like everywhere', find: 'pl.vy-=P.G*(pl.lowg?P.LOWG:1)*dt;', put: 'pl.vy-=P.G*dt;', test: 'lasers, crumbling and blinking blocks, ice and low gravity do their work' },
    { name: 'the race waits for everybody', find: '(rs.ff&&now-rs.ff>30000)||', put: '', test: OVER },
    { name: 'the course the host picks is not used', find: 'const c=newCourse(G.hostSet.c);', put: "const c=newCourse('r');", test: OVER },
    { name: 'nobody takes over from the host', find: 'if(h===Net.uid)becomeHost();', put: 'if(h===Net.uid&&!G.lastRS)becomeHost();', test: OVER },
    { name: 'no race after the first', find: 'setRS(newRace(rs));', put: '0;', test: 'online' },
    { name: 'finish claims are not read', find: 'claims.push([Net.uid,G.myFinMs])', put: '0', test: 'online' },
  ],
};
