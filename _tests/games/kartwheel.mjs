// Kartwheel (archived). It has no hook for tests, but it hands its karts and its road to places.js: listening in on that is enough.
const listen = () => { let f; window.kw = { me: () => kw.cars().find(c => c.ctrl === 'me') }; Object.defineProperty(window, 'KartPlaces', { configurable: true, get: () => f && ((T, H) => (Object.assign(kw, { cars: H.cars, posAt: H.posAt }), f(T, H))), set: v => { f = v; } }); };
const on = () => ['#pause', '#results', '#menu', '#lobby'].every(i => document.querySelector(i).hidden) && document.querySelector('#time').textContent !== '0:00.00';
const go = async t => { await t.needs(() => kw.me() && kw.me().P < 0 && document.querySelector('#menu').hidden && document.querySelector('#results').hidden, 4000, 'no race on the screen'); await t.eval(() => { kw.L = kw.me().s - kw.me().P; }); await t.needs(on, 9000, 'the race never started'); };
const single = async t => { await t.press('#single'); await go(t); };
const pause = t => (t.touch ? t.press('#pauseBtn') : t.key('Escape'));
// put karts on the road: { seat or 'me': [metres driven, metres from the middle, speed] }; the others go far behind
const put = (t, who, rest) => t.eval(([who, rest]) => { let n = 0; for (const c of kw.cars()) { const [P, lat, v] = who[c.ctrl === 'me' ? 'me' : c.seat] || [rest - 25 * n++, 0, 0], p = kw.posAt(P, lat), L = kw.L; Object.assign(c, { x: p.x, z: p.z, h: p.h, idx: p.i, P, s: ((P % L) + L) % L, lat, k: Math.floor(P / L), y: 0, vy: 0, ground: true, v, vx: Math.cos(p.h) * v, vz: Math.sin(p.h) * v, safeP: P, hitCD: 0, spinT: 0, tumbleT: 0, stall: 0, respT: 0, fallT: 0, drift: 0, item: '', itemN: 0, roulT: 0, boostT: 0, shieldT: 0, starT: 0 }); } }, [who, rest]);
const rival = t => t.eval(() => kw.cars().find(c => c.ctrl !== 'me').seat);
// the last metres of the last lap: you `left` m from the line, one rival `his` m from it
const finish = async (t, left, his) => { const L = 3 * await t.eval(() => kw.L), s = await rival(t); await put(t, { me: [L - left, 3, 22], [s]: [L - his, -3, his > 100 ? 0 : 22] }, L - 900); if (!t.touch) await t.page.keyboard.down('ArrowUp'); await t.needs(() => kw.me().fin, 6000, 'crossing the line on the last lap does not finish the race'); if (!t.touch) await t.page.keyboard.up('ArrowUp'); await t.needs(() => !document.querySelector('#results').hidden, 9000, 'no results after the finish'); };
// gives you an item (and nobody else anything); and how often these karts were hit
const hold = (t, item) => t.eval(it => { kw.me().item = it; kw.me().itemN = 1; }, item), hits = (t, seats) => t.eval(l => l.map(s => (s === 'me' ? kw.me() : kw.cars()[s]).hits), seats), two = t => t.eval(() => kw.cars().filter(c => c.ctrl !== 'me').slice(0, 2).map(c => c.seat));
const ODDS = 'out in front the gems hold nothing strong, and at the back nothing weak', BEHIND = 'oil stays lying behind you for whoever comes over it, and a ball goes ahead, or back with the brake held', STRONG = 'a Comet goes over everybody to the leader, and a Supernova bowls over whom you touch and lets nothing stop you', WEIGHT = 'a light racer is away quicker, a heavy one has more speed and pushes harder';
const mine = t => t.eval(() => [...document.querySelectorAll('#resTable tr.me td')].map(c => c.textContent).filter(Boolean));

export default {
  ready: () => !document.querySelector('#menu').hidden && document.querySelectorAll('#chars button').length === 8,
  opened: async t => { if (!await t.eval(() => window.kw)) { await t.page.addInitScript(listen); await t.load(true); } },
  start: single, playing: on,
  now: () => [kw.me().x.toFixed(2), kw.me().z.toFixed(2), document.querySelector('#time').textContent],
  play: async t => { const h = () => t.eval(() => [kw.me().v, kw.me().h]); if (!t.touch) await t.page.keyboard.down('ArrowUp'); t.check(!/Stalled/.test(await t.text('#toasts')), 'the race starts with a stall: the gas is always on'); await t.run(1200); if (t.touch) await t.run(800); const a = await h(); t.check(a[0] > 6, `the kart does ${a[0].toFixed(1)} m/s after a second of gas`); if (t.touch) { const [x, y] = await t.mid('#tr'); await t.drag(x, y, x + 1, y, 350); } else await t.key('ArrowRight', 350); const b = await h(); t.check(b[1] > a[1] + .1, `steering right turned the kart by ${(b[1] - a[1]).toFixed(2)}`); if (!t.touch) await t.page.keyboard.up('ArrowUp'); },
  pause, paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  back: async t => { if (await t.seen('#pause')) await t.press('#resume'); },
  more: async t => { if (t.touch) return t.run(700); await t.key('ArrowUp', 700); },
  restart: async t => { await pause(t); await t.press('#restart'); await t.run(100); t.same([await t.text('#time'), await t.eval(() => kw.me().P < 0)], ['0:00.00', true], 'the clock, and behind the line, after starting over'); await go(t); },
  toSave: async t => { await finish(t, 25, 400); await t.fits('the results'); await t.press('#toMenu'); await t.page.fill('#name', 'Ada'); await t.press('#chars [data-s="3"]'); await t.press('#ccSeg [data-v="150"]'); await t.press('#trackSeg [data-v="1"]'); await t.press('#single'); await t.run(300); },
  saves: ['kw:name', 'kw:char', 'kw:cc', 'kw:track'], saved: () => [...['#chars', '#ccSeg', '#trackSeg'].map(s => document.querySelector(s + ' [aria-checked=true]').textContent), document.querySelector('#name').value],

  known: [{ size: 'phone', test: 'shared', has: 'starts with a stall', bug: 'on a phone every race starts with a stall, as the gas is on during the countdown' }],

  rules: {
    'three laps, and the first over the line wins': async t => {
      await single(t); const L = await t.eval(() => kw.L); await put(t, { me: [L - 15, 3, 22] }, L - 600); await t.key('ArrowUp', 1500); t.same([await t.text('#lapN'), await t.eval(() => kw.me().fin)], ['2', 0], 'the lap on screen, and the finish, after one lap');
      await finish(t, 25, 400); t.same([await t.text('#resTitle'), (await mine(t))[0]], ['You won!', '1'], 'the results'); await t.press('#again'); await go(t); await finish(t, 60, 12); t.same([await t.text('#resTitle'), (await mine(t))[0]], ['You finished 2nd', '2'], 'the results behind a rival');
    },
    'the Grand Prix adds up the points of four tracks, and the most take the cup': async t => {
      await t.press('#gp'); let sum = 0; for (let i = 0; i < 4; i++) { await go(t); const won = i !== 1; await finish(t, won ? 25 : 60, won ? 400 : 12); sum += won ? 15 : 12; if (i < 3) { t.same((await mine(t)).slice(-2), [won ? '+15' : '+12', '' + sum], `the points after race ${i + 1}`); await t.press('#next'); } } t.same([await t.text('#resTitle'), (await mine(t)).pop()], ['Grand Prix champion!', '57'], 'the final standings');
    },
    'a gem gives an item, and a pepper is a boost that is used up': async t => {
      await single(t); const L = await t.eval(() => kw.L); await put(t, { me: [L + .045 * L - 14, 0, 20] }, L - 500); await t.page.keyboard.down('ArrowUp'); await t.needs(() => kw.me().roulT > 0, 2500, 'driving through the gems gives nothing'); await t.needs(() => kw.me().item, 4000, 'the item never came'); t.check(await t.eval(() => !!document.querySelector('#slot.ready')), 'the item is not in the slot on screen'); await t.eval(() => { kw.me().item = 'pepper'; kw.me().itemN = 1; }); await t.run(700); const v = await t.eval(() => kw.me().v); await t.key('e', 60); await t.run(500); const w = await t.eval(() => kw.me().v);
      t.check(w > v + 4, `a pepper went from ${v.toFixed(1)} to ${w.toFixed(1)} m/s`); t.same(await t.eval(() => kw.me().item), '', 'the item after using it'); await t.page.keyboard.up('ArrowUp');
    },
    'a hornet spins out the kart in front, but not through a bubble': async t => {
      await single(t); const s = await rival(t); for (const bubble of [0, 10]) { await put(t, { me: [150, 2, 10], [s]: [175, 2, 10] }, -20); const h = await t.eval(([s, b]) => { kw.me().item = 'hornet'; kw.me().itemN = 1; const c = kw.cars()[s]; c.shieldT = b; return c.hits; }, [s, bubble]); await t.key('e', 60); await t.run(2500); t.same(await t.eval(([s, h]) => [kw.cars()[s].hits - h, kw.cars()[s].shieldT], [s, h]), [bubble ? 0 : 1, 0], `hits, and bubble left, ${bubble ? 'with' : 'without'} a bubble`); }
    },
    'gas from the 1 of the countdown is a rocket start, gas before the 3 a stall': async t => {
      // (the others are taken off the grid at GO, so nobody is in the way)
      const race = async when => { await t.needs(() => kw.me() && kw.me().P < 0 && document.querySelector('#menu').hidden, 4000, 'no race on the screen'); await t.needs(w => (w === '' ? document.querySelector('#count').textContent !== '3' : document.querySelector('#count').textContent === w), 6000, `the countdown never showed “${when}”`, when); await t.page.keyboard.down('ArrowUp'); await t.needs(on, 7000, 'the race never started'); await t.eval(() => { kw.cars().filter(c => c.ctrl !== 'me').forEach((c, n) => { const P = 600 - 25 * n, p = kw.posAt(P, 0); Object.assign(c, { x: p.x, z: p.z, h: p.h, idx: p.i, P, s: P, lat: 0, v: 0, vx: 0, vz: 0, safeP: P }); }); }); await t.run(700); const v = await t.eval(() => kw.me().v); await t.page.keyboard.up('ArrowUp'); await pause(t); await t.press('#restart'); await t.run(50); return v; };
      await t.press('#single'); const go = await race('GO!'), rocket = await race('1'), stall = await race(''); t.check(rocket > go + 4 && stall < go - 4, `after 0.7 s: ${go.toFixed(1)} m/s with the gas on GO, ${rocket.toFixed(1)} from the 1, ${stall.toFixed(1)} from before the 3`);
    },
    'a slide steered both ways until the smoke is red gives a boost, let go early it gives none': async t => {
      await single(t); const L = await t.eval(() => kw.L), slide = async wiggles => { await put(t, { me: [L + 20, 0, 24] }, L - 500); const K = t.page.keyboard; await K.down('ArrowUp'); await K.down('ArrowRight'); await t.run(120); await K.down(' '); await t.needs(() => kw.me().drift, 1500, 'the kart never slid'); for (let i = 0; i < wiggles; i++) { await K.up('ArrowRight'); await t.key('ArrowLeft', 100); await K.down('ArrowRight'); await t.run(100); } const red = await t.eval(() => document.querySelector('#drift').classList.contains('red')); await K.up(' '); await t.run(50); const b = await t.eval(() => [kw.me().drift, kw.me().boostT > 0]); await K.up('ArrowRight'); await K.up('ArrowUp'); return [red, ...b]; };
      t.same(await slide(1), [false, 0, false], 'red, still sliding, and a boost, after one wiggle'); t.same(await slide(2), [true, 0, true], 'the same after two');
    },
    'on Nebula Run you fall off the edge and are put back on the road, on Meadow Loop the barrier stops you': async t => {
      const out = async () => { const L = await t.eval(() => kw.L); await put(t, { me: [L + 20, 8, 20] }, L - 500); await t.eval(() => { const c = kw.me(); c.h += .9; c.vx = Math.cos(c.h) * 20; c.vz = Math.sin(c.h) * 20; }); await t.page.keyboard.down('ArrowUp'); let far = 0, fell = false; for (let i = 0; i < 20; i++) { await t.run(50); const [lat, y] = await t.eval(() => [Math.abs(kw.me().lat), kw.me().y]); if (y > -.5) far = Math.max(far, lat); fell ||= y < -1; } await t.page.keyboard.up('ArrowUp'); return [far, fell]; };
      await t.press('#trackSeg [data-v="0"]'); await single(t); const [far, a] = await out(); t.check(!a && far > 11 && far < 15, `on Meadow Loop you got ${far.toFixed(1)} m from the middle (the barrier is at 15)${a ? ' and fell' : ''}`); await pause(t); await t.press('#leave'); await t.press('#trackSeg [data-v="3"]'); await single(t); const P = await t.eval(() => kw.L + 20), [, b] = await out(); t.check(b, 'on Nebula Run you did not fall');
      await t.run(1800); const c = await t.eval(() => { const c = kw.me(); return [c.lat, c.y, c.P, c.k, c.ground]; }); t.check(Math.abs(c[0]) < 6 && c[1] === 0 && c[4] && c[2] > P - 12 && c[2] < P + 12, `after the fall you are ${c[0].toFixed(1)} m from the middle, ${c[1].toFixed(1)} m up and ${(c[2] - P).toFixed(0)} m on from where you went off`); await t.key('ArrowUp', 900); t.check(await t.eval(() => kw.me().v) > 6, 'and the kart does not drive any more');
    },
    'a bigger engine is faster, for you and for the bots, and the results show your best lap': async t => {
      const top = async cc => { await t.press(`#ccSeg [data-v="${cc}"]`); await single(t); const L = await t.eval(() => kw.L), s = await rival(t); await put(t, { me: [L + 10, 3, 27], [s]: [L + 10, -3, 27] }, L - 500); await t.page.keyboard.down('ArrowUp'); await t.run(1500); await t.page.keyboard.up('ArrowUp'); return t.eval(s => [kw.me().v, kw.cars()[s].v], s); };
      const a = await top(50); await pause(t); await t.press('#leave'); const b = await top(150); t.check(b[0] > a[0] + 2 && b[1] > a[1] + 2, `after a second and a half: ${a.map(v => v.toFixed(1))} m/s with 50cc (you, a bot), ${b.map(v => v.toFixed(1))} with 150cc`);
      const L = await t.eval(() => kw.L); await t.eval(() => { kw.me().best = 0; }); await put(t, { me: [2 * L - 15, 3, 22] }, L - 500); await t.key('ArrowUp', 900); const one = await t.eval(() => [kw.me().k, kw.me().best]); await finish(t, 25, 400); const two = await t.eval(() => [kw.me().best, kw.me().fin]); t.check(one[0] === 2 && two[0] < one[1], `a shorter last lap is not the best one: ${one[1]} then ${two[0]}`); const row = await mine(t), sec = s => { const [m, r] = s.split(':'); return m * 60 + +r; }; t.check(Math.abs(sec(row[2]) - two[1]) < .02 && Math.abs(sec(row[3]) - two[0]) < .02, `the results show ${row.slice(2)}, and it was ${two[1].toFixed(2)} with a best lap of ${two[0].toFixed(2)}`);
    },
    [ODDS]: async t => {
      await single(t); const L = await t.eval(() => kw.L), got = { first: [], last: [] };
      // through one gem after another (four side by side, at three places on the lap; one that was taken needs a moment); the item key stops the wheel early
      for (let i = 0; i < 80; i++) {
        const who = i % 2 ? 'last' : 'first', P = L + [.045, .36, .82][i % 3] * L - 9; await put(t, { me: [P, [-5.4, -1.8, 1.8, 5.4][i % 4], 20] }, who === 'first' ? P - 150 : P + 380); await t.until(() => kw.me().roulT > 0, 900); if (await t.eval(() => kw.me().roulT <= 0)) continue;
        const place = await t.text('#placeN'); if (place !== (who === 'first' ? '1' : '8')) continue; await t.key('e', 60); await t.run(200); got[who].push(await t.eval(() => kw.me().item)); if (got.first.length >= 18 && got.last.length >= 18) break;
      }
      const of = l => [...new Set(l)].sort().join(', '); t.need(got.first.length >= 18 && got.last.length >= 18 && got.first.concat(got.last).every(Boolean), `only ${got.first.filter(Boolean).length} items in front and ${got.last.filter(Boolean).length} at the back`);
      t.same(got.first.filter(i => /pepper3|nova|comet/.test(i)), [], `the strong items for the leader, who got ${of(got.first)}`); t.same(got.last.filter(i => /slick|shield/.test(i)), [], `the weak items for the last one, who got ${of(got.last)}`);
    },
    [BEHIND]: async t => {
      await single(t); const [a, b] = await two(t);
      // (rolling slowly: oil that came out in front would have been run over)
      await put(t, { me: [50, 2, 5] }, -60); await hold(t, 'slick'); await t.key('e', 60); await t.run(900); t.same(await hits(t, ['me']), [0], 'slips on the oil you have just dropped'); await put(t, { me: [36, 2, 15] }, -60); await t.needs(() => kw.me().hits, 1500, 'over the oil and nothing happens'); const P = await t.eval(() => kw.me().P); t.check(Math.abs(P - 47) < 3, `you slipped at ${P.toFixed(1)} m, and dropped the oil at 50`); await put(t, { me: [36, 2, 15] }, -60); await t.run(1200); t.same(await hits(t, ['me']), [1], 'slips, after going over the same place again');
      for (const back of [false, true]) { await put(t, { me: [40, 2, 6], [a]: [58, 2, 0], [b]: [22, 2, 0] }, -60); const was = await hits(t, [a, b]); await hold(t, 'bumper'); if (back) await t.page.keyboard.down('ArrowDown'); await t.key('e', 60); await t.run(500); if (back) await t.page.keyboard.up('ArrowDown'); t.same((await hits(t, [a, b])).map((n, i) => n - was[i]), back ? [0, 1] : [1, 0], `hits on the one ahead and the one behind, with the ball thrown ${back ? 'back' : 'ahead'}`); }
    },
    [STRONG]: async t => {
      await single(t); const [a, b] = await two(t), ago = async (seats, was) => (await hits(t, seats)).map((n, i) => n - was[i]), all = ['me', a, b];
      await put(t, { me: [20, 2, 10], [a]: [90, 2, 15], [b]: [50, -2, 15] }, -60); let was = await hits(t, all); await hold(t, 'comet'); await t.key('e', 60); await t.run(4000); t.same(await ago(all, was), [0, 1, 0], 'hits on you, on the leader and on the one between, after a Comet');
      // the same with a Supernova and without: into the kart ahead, then over oil
      for (const nova of [false, true]) {
        await put(t, { me: [20, 2, 8] }, -60); await hold(t, 'slick'); await t.key('e', 60); await put(t, { me: [2, 2, 20], [a]: [8, 2, 4] }, -60); was = await hits(t, all); if (nova) { await hold(t, 'nova'); await t.key('e', 40); } await t.page.keyboard.down('ArrowUp'); await t.run(400); t.same(await ago([a], [was[1]]), [nova ? 1 : 0], `hits on the kart you drive into ${nova ? 'with' : 'without'} a Supernova`);
        await t.eval(([a, P]) => { const c = kw.cars()[a], p = kw.posAt(P, -5); Object.assign(c, { x: p.x, z: p.z }); const m = kw.me(), q = kw.posAt(8, 2); Object.assign(m, { x: q.x, z: q.z, h: q.h, vx: Math.cos(q.h) * 18, vz: Math.sin(q.h) * 18, v: 18 }); }, [a, 0]); await t.run(900); await t.page.keyboard.up('ArrowUp'); t.same(await ago(['me'], [was[0]]), [nova ? 0 : 1], `slips on the oil ${nova ? 'with' : 'without'} a Supernova`);
      }
      const left = await t.eval(() => kw.me().starT); t.check(left > 2, `a Supernova is over after ${(7.5 - left).toFixed(1)} s`); await t.needs(() => kw.me().starT === 0, 9000, 'a Supernova never ends');
    },
    [WEIGHT]: async t => {
      const drive = async gas => { await put(t, gas, -200); await t.page.keyboard.down('ArrowUp'); await t.run(700); return t.eval(() => kw.me().v); }, out = {};
      for (const [what, seat] of [['light', 1], ['heavy', 2]]) {
        await t.press(`#chars [data-s="${seat}"]`); await single(t); t.same(await t.eval(() => kw.me().seat), seat, 'the kart you are in'); const away = await drive({ me: [0, 0, 0] }); await t.page.keyboard.up('ArrowUp'); await drive({ me: [2, 0, 29] }); await t.run(1500); const top = await t.eval(() => kw.me().v); await t.page.keyboard.up('ArrowUp');
        // from behind into one of middle weight who stands still
        await put(t, { me: [20, 2, 20], 5: [26, 2, 0] }, -200); let push = 0; for (let i = 0; i < 20; i++) { await t.run(17); push = Math.max(push, await t.eval(() => kw.cars()[5].v)); } out[what] = [away, top, push]; await pause(t); await t.press('#leave');
      }
      const [l, h] = [out.light, out.heavy], say = i => `${l[i].toFixed(1)} m/s for the light one and ${h[i].toFixed(1)} for the heavy one`; t.check(l[0] > h[0] + 1.5, `after 0.7 s of gas: ${say(0)}`); t.check(h[1] > l[1] + .5, `flat out: ${say(1)}`); t.check(h[2] > l[2] + 2, `the push they give: ${say(2)}`);
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 20000, 'could not get into the room'); },
    players: () => (document.querySelector('#lobby').hidden ? document.querySelectorAll('#board .hu').length : +(/^(\d+) racers? here/.exec(document.querySelector('#lbSub').textContent) || [0, 0])[1]),
    then: async (a, b, both) => {
      await a.press('#ready'); await b.press('#ready'); a.need(await both(25000, async () => await a.eval(on) && await b.eval(on)), 'both are ready and the race never starts'); if (!a.touch) await a.page.keyboard.down('ArrowUp'); await both(3000); const p = await a.eval(() => { const c = kw.me(); return [c.x, c.z, c.seat, c.v]; }), q = await b.eval(s => { const c = kw.cars()[s]; return [c.x, c.z, c.name, kw.me().seat]; }, p[2]); if (!a.touch) await a.page.keyboard.up('ArrowUp');
      a.check(p[3] > 8, 'the gas does not move the kart'); a.same(q[2], 'tester01', 'the name on your kart in the other window'); a.check(q[3] !== p[2], 'both have the same kart'); const d = Math.hypot(p[0] - q[0], p[1] - q[1]); a.check(d < 6, `the other window sees your kart ${d.toFixed(1)} m from where it is`);
    },
  },
  breaks: [
    { name: 'the race is one lap', file: 'index.html', find: 'if(!c.fin&&k>=race.laps)', put: 'if(!c.fin&&k>=1)', test: 'three laps, and the first over the line wins' },
    { name: 'the last over the line wins', file: 'index.html', find: '(a.fin&&b.fin)?a.fin-b.fin', put: '(a.fin&&b.fin)?b.fin-a.fin', test: 'three laps, and the first over the line wins' },
    { name: 'points are not added up', file: 'index.html', find: 'gp.pts[c.seat]+=POINTS[i]', put: 'gp.pts[c.seat]=POINTS[i]', test: 'the Grand Prix adds up the points of four tracks, and the most take the cup' },
    { name: 'a pepper is no boost', file: 'index.html', find: "if(it==='pepper'||it==='pepper3')giveBoost(c,1.25,1);", put: "if(it==='pepper'||it==='pepper3');", test: 'a gem gives an item, and a pepper is a boost that is used up' },
    { name: 'a bubble stops nothing', file: 'index.html', find: 'if(k.shieldT>0){k.shieldT=0;', put: 'if(false){k.shieldT=0;', test: 'a hornet spins out the kart in front, but not through a bubble' },
    { name: 'no rocket start', file: 'index.html', find: 'r>=-1.6&&r<=-.7){giveBoost(c,1.15,1);', put: 'r>=-1.6&&r<=-.7){', test: 'gas from the 1 of the countdown is a rocket start, gas before the 3 a stall' },
    { name: 'too early costs nothing', file: 'index.html', find: 'r<-2.5){c.stall=1;', put: 'r<-2.5){', test: 'gas from the 1 of the countdown is a rocket start, gas before the 3 a stall' },
    { name: 'any slide gives a boost', file: 'index.html', find: 'if(red&&c.spinT<=0', put: 'if(c.spinT<=0', test: 'a slide steered both ways until the smoke is red gives a boost, let go early it gives none' },
    { name: 'a red slide gives nothing', file: 'index.html', find: 'if(red&&c.spinT<=0', put: 'if(false&&c.spinT<=0', test: 'a slide steered both ways until the smoke is red gives a boost, let go early it gives none' },
    { name: 'nobody lifts you back onto the road', file: 'index.html', find: 'if(c.fallT<=0)respawn(c);continue}', put: 'continue}', test: 'on Nebula Run you fall off the edge and are put back on the road, on Meadow Loop the barrier stops you' },
    { name: 'the barrier stops nobody', file: 'index.html', find: 'const lim=WALL-1.1;', put: 'const lim=99;', test: 'on Nebula Run you fall off the edge and are put back on the road, on Meadow Loop the barrier stops you' },
    { name: 'every engine is the same', file: 'index.html', find: '50:{v:.84,skill:.9}', put: '50:{v:1,skill:.99}', test: 'a bigger engine is faster, for you and for the bots, and the results show your best lap' },
    { name: 'the best lap is the last one', file: 'index.html', find: 'if(!c.best||lt<c.best)c.best=lt;', put: 'c.best=c.best?Math.max(c.best,lt):lt;', test: 'a bigger engine is faster, for you and for the bots, and the results show your best lap' },
    { name: 'the leader gets what the last one should', file: 'index.html', find: 'ODDS[clamp(Math.round((place-1)*7/(SEATS-1)),0,7)]', put: 'ODDS[7-clamp(Math.round((place-1)*7/(SEATS-1)),0,7)]', test: ODDS },
    { name: 'the place makes no difference to the items', file: 'index.html', find: 'const place=race.place.get(c)||SEATS;', put: 'const place=4;', test: ODDS },
    { name: 'oil comes out in front', file: 'index.html', find: "bk=it==='slick'||back;", put: 'bk=back;', test: BEHIND },
    { name: 'oil never goes away', file: 'index.html', find: "h.dead=true;\n        if(isLocal(c)){hitKart(c,'slip',-1);", put: "h.dead=false;\n        if(isLocal(c)){hitKart(c,'slip',-1);", test: BEHIND },
    { name: 'nothing can be thrown back', file: 'index.html', find: "h:bk&&it!=='slick'?c.h+Math.PI:c.h", put: 'h:c.h', test: BEHIND },
    { name: 'the Comet takes the one just in front', file: 'index.html', find: 'const lead=race.order.find(o=>!o.fin);', put: 'const lead=race.order[race.place.get(c)-2];', test: STRONG },
    { name: 'a Supernova bowls over nobody', file: 'index.html', find: "if(a.starT>0&&b.starT<=0&&lb)hitKart(b,'spin',a.seat);", put: '', test: STRONG },
    { name: 'a Supernova slips on oil', file: 'index.html', find: 'if(k.starT>0||k.respT>0||k.fallT>0)return false;', put: 'if(k.respT>0||k.fallT>0)return false;', test: STRONG },
    { name: 'every racer is of middle weight', file: 'index.html', find: 'const statsOf=c=>WEIGHT[c.ch.w];', put: 'const statsOf=c=>WEIGHT[1];', test: WEIGHT },
    { name: 'a heavy racer is no faster', file: 'index.html', find: 'v:1,   m:1.3', put: 'v:.965,m:1.3', test: WEIGHT },
    { name: 'weight pushes nobody', file: 'index.html', find: 'const ma=statsOf(a).m*(a.starT>0?6:1),mb=statsOf(b).m*(b.starT>0?6:1);', put: 'const ma=1,mb=1;', test: WEIGHT },
    { name: 'the pause does not stop the race', file: 'index.html', find: "paused=mode==='solo';", put: 'paused=false;' },
    { name: 'choices are not saved', file: 'index.html', find: "set(k,v){try{localStorage.setItem('kw:'+k,JSON.stringify(v))}catch(e){}}", put: 'set(k,v){}' },
    { name: 'karts do not move in the other window', file: 'index.html', find: 'function applySnap(c,s){', put: 'function applySnap(c,s){return;', test: 'online' },
  ],
};
