// Slide Squad
import { OWNERS } from '../../functions/_captains.js';
const go = () => DBG.G && DBG.G.phase === 'go' && document.querySelector('#pause').hidden && document.querySelector('#res').hidden;
const drive = async (t, mode = 'run', place = 'lot') => { await t.press('#mDrive'); await t.press(`#modeSeg [data-v=${mode}]`); await t.press(`[data-p=${place}]`); await t.needs(go, 9000, 'the drive never started'); };
const end = async (t, n) => { await t.eval(n => { DBG.G.S.total = n; DBG.finish(); }, n); await t.needs(() => !document.querySelector('#res').hidden, 5000, 'the time is up and there are no results'); await t.run(1100); };
const credits = async t => +(await t.text('#crN')).replace(/\D/g, '');
// gas, turn in, a tap of the handbrake, and hold the slide
const slide = async (t, on = 1600) => { const k = t.page.keyboard; await k.down('ArrowUp'); await t.run(2600); await k.down('ArrowLeft'); await k.down(' '); await t.run(350); await k.up(' '); await t.run(500); await k.up('ArrowLeft'); await t.run(on); };

const RACE = 'a race is all its laps, the place you take pays, the first win pays extra, and your best stays on the card';
const GARAGE = 'every step of a part costs its price and the car gets quicker, a look is tried on first, and both stay';
const STREAK = 'the Daily slide counts days in a row: each pays more, short of the target it is not done, and a missed day starts again';
const CHAIN = 'swapping sides raises the multiplier, a hard knock loses the chain, and in a free drift every slide you bank pays';
const LOOKS = 'until looks go on sale only an owner sees the ones with a price, and a look you own stays yours';
const PICK = 'all six places fit on a laptop screen, and a message never covers one';
const HUD = 'the race list agrees with the big place number at once, and the gaps and the speed can be read';
const CUP = 'a cup is three races against the same five people, the points add up, the winner is paid once, and a plain race is as it was after it';
const DONE = 'Done stays in view in Settings on a short window, and a message never covers it';
// the race goes on, without its pictures, until you have this many laps behind you or it is over
const laps = (t, n) => t.eval(n => { const r = DBG.G.race; for (let i = 0; i < 120 * 900 && r.phase !== 'end' && r.me.n0 < n; i++) { r.ev.length = 0; r.step({ steer: 0, thr: 0, brk: 0, hb: 0 }); } return [r.me.n0, r.phase]; }, n);
// to the results of a race; slides, clean passes and a clean race pay a little each, so they are left out. The credits it brought
const flag = async t => { await laps(t, 99); t.same(await t.eval(() => DBG.G.race.phase), 'end', 'a race of a quarter of an hour'); const a = await t.eval(() => { Object.assign(DBG.G.race.me, { slid: 0, passes: 0, knocks: 1 }); return DBG.save.cr; }); await t.needs(() => !document.querySelector('#res').hidden, 9000, 'the race is over and there are no results'); const n = await t.eval(() => DBG.save.cr) - a; t.same((await t.text('#resC')).replace(/\D/g, ''), '' + n, 'the credits on the results'); return n; };

// stands in for the signed-in account; captains.js only arrives once the game itself has loaded
const as = async (t, id) => { await t.needs(() => window.__captains, 9000, 'captains.js never loaded'); return t.eval(id => __captains.as(id), id); };

export default {
  ready: () => window.DBG && !document.querySelector('#home').hidden && document.querySelector('#load').hidden,
  start: async t => { await t.press('#mDrive'); await t.press('#modeSeg [data-v=run]'); await t.fits('the list of places'); await t.press('[data-p=lot]'); await t.needs(go, 9000, 'the drive never started'); },
  playing: go, now: () => [DBG.G.c.x.toFixed(2), DBG.G.c.z.toFixed(2), DBG.G.t],
  play: async t => { if (t.touch) { await t.run(1500); const [x, y] = await t.mid('#tSteer'); await t.drag(x, y, x + 50, y, 600); } else { await t.page.keyboard.down('ArrowUp'); await t.run(1500); await t.key('ArrowRight', 500); await t.page.keyboard.up('ArrowUp'); } t.check(await t.eval(() => DBG.G.c.v) > 5, 'the gas does not move the car'); },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#pGo'),
  back: async t => { if (await t.seen('#pause')) await t.press('#pGo'); },
  more: async t => { if (t.touch) return t.run(700); await t.key('ArrowUp', 900); },
  restart: async t => { await (t.touch ? t.press('#pauseBtn') : t.key('Escape')); await t.press('#pAgain'); await t.needs(go, 9000, 'the drive never started again'); }, fresh: () => DBG.G.t < 1 && DBG.G.S.total === 0,
  toSave: async t => { await end(t, 7000); await t.fits('the results'); },
  saves: ['drift:save'], saved: () => [DBG.save.cr, DBG.save.best.lot, DBG.save.st],

  rules: {
    'a slide only counts once you straighten up, and going back to the road loses it': async t => {
      const chain = async () => { await slide(t); const c = await t.eval(() => [Math.round(DBG.G.S.chain), DBG.G.S.total]); t.need(c[0] > 50, 'a slide with the handbrake earned a chain of ' + c[0]); t.same(c[1], 0, 'points in the bank during the slide'); return c[0]; };
      await drive(t, 'free'); await chain(); await t.key('r', 60); await t.page.keyboard.up('ArrowUp'); await t.run(4000); t.same(await t.eval(() => [DBG.G.S.chain, DBG.G.S.total]), [0, 0], 'chain and points after going back to the road in a slide');
      await t.key('Escape'); await t.press('#pAgain'); await t.needs(go, 9000, 'the drive never started again'); const c = await chain(); await t.page.keyboard.up('ArrowUp'); await t.needs(() => DBG.G.S.total > 0, 9000, 'straightening up banked nothing'); const n = await t.eval(() => DBG.G.S.total); t.check(n >= c, `a chain of ${c} became ${n}`); await t.run(1500); t.same((await t.text('#totN')).replace(/\D/g, ''), '' + n, 'the points on screen');
    },
    'two minutes end a run, a medal pays once, and the best is kept': async t => {
      await drive(t); t.same(await t.eval(() => DBG.G.dur), 120, 'seconds in a run'); await end(t, 6000); t.same([await t.text('#resT'), await t.text('#resN'), await credits(t)], ['New best!', '6,000', 1400], 'a run of 6,000: title, points, and credits (a point in fifteen, and 1,000 for bronze)'); await t.press('#rAgain'); await t.needs(go, 9000, 'no second run'); await end(t, 6000); t.same(await credits(t), 1800, 'credits after the same run again');
      await t.press('#rAgain'); await t.needs(go, 9000, 'no third run'); await end(t, 300); t.check(await t.text('#resT') !== 'New best!', 'a run of 300 is a new best'); await t.load(true); t.same(await credits(t), 1820, 'credits after opening the game again'); await t.press('#mDrive'); await t.press('#modeSeg [data-v=run]'); t.same(await t.text('[data-p=lot] span.b'), '6,000', 'the best on the place card');
    },
    'the most points beat the bots': async t => { await drive(t, 'battle'); t.same(await t.eval(() => [DBG.G.dur, DBG.G.cars.size]), [180, 5], 'seconds and bots in a battle'); await end(t, 900000); t.same([await t.text('#resT'), await credits(t)], ['You win!', 62000], 'a win: title and credits'); await t.press('#rAgain'); await t.needs(go, 9000, 'no second battle'); await end(t, 0); t.same([await t.text('#resT'), await credits(t)], ['You came 6 of 6', 62000], 'last place: title and credits'); },
    'a car costs its price, and stays yours': async t => {
      const [id, price] = await t.eval(() => { const c = DR.CARS.filter(c => c.price).sort((a, b) => a.price - b.price)[0]; DBG.save.cr = c.price - 1; DBG.store(); return [c.id, c.price]; });
      await t.load(true); await t.press('#mGar'); await t.eval(id => { [...document.querySelectorAll('#garB .car')].find(b => b.textContent.startsWith(DR.carOf(id).n)).id = 'want'; }, id); await t.press('#want'); await t.press('#garB .buy'); t.same(await t.eval(id => [!!DBG.save.own[id], DBG.save.cr], id), [false, price - 1], 'the car, one credit short of it');
      await t.eval(p => { DBG.save.cr = p + 5; }, price); await t.press('#garB .buy'); t.same([await t.eval(() => DBG.save.car), await credits(t)], [id, 5], 'the car you drive and the credits left'); await t.load(true); t.same([await t.eval(() => DBG.save.car), await credits(t)], [id, 5], 'the same after opening the game again');
    },
    'the Daily slide pays once a day': async t => { await t.press('#mDaily'); await t.needs(go, 9000, 'the Daily slide never started'); const [goal, place, car] = await t.eval(() => [DBG.G.o.goal, DBG.G.place, DBG.G.id]); await end(t, goal); const a = await credits(t); t.same(a, Math.floor(goal / 15) + 2500, 'credits for beating the target'); await t.press('#rMenu'); t.same(await t.text('#dailyT'), 'Done', 'the menu'); await t.press('#mDaily'); await t.needs(go, 9000, 'the Daily slide does not start twice'); t.same(await t.eval(() => [DBG.G.place, DBG.G.id]), [place, car], 'the place and car of the second go'); await end(t, goal); t.same(await credits(t) - a, Math.floor(goal / 15), 'credits for beating it again'); },
    'a race road is clear, and the camera stays out of the buildings beside it': async t => {
      await drive(t, 'race', 'lot'); t.same(await t.eval(() => { const E = DBG.G.race.env, ray = new THREE.Raycaster(), ms = [], O = {}, hit = new Set(); DBG.W.scene.updateMatrixWorld(true); DBG.W.scene.traverse(o => { if (o.isMesh && o.visible && !o.material.transparent && o.geometry.attributes.position) ms.push(o); });
        for (let s = 45; s < E.len - 45; s += 3) for (const f of [-0.95, -0.6, -0.3, 0, 0.3, 0.6, 0.95]) { E.at(E.s0 + s, f * E.W[Math.floor(s / E.ds) % E.n], O); ray.set(new THREE.Vector3(O.x, O.y + 2.6, O.z), new THREE.Vector3(0, -1, 0)); ray.far = 2.2; if (ray.intersectObjects(ms, false).length) hit.add(Math.round(O.x) + ',' + Math.round(O.z)); } return [...hit]; }), [], 'places on the Overflow Lot race road with something standing on them');
      await t.key('Escape'); await t.press('#pQuit'); await drive(t, 'race', 'city'); const far = await t.eval(() => { const c = DBG.G.c; Object.assign(c, { x: -85.3, z: -75.3, h: 3.57, vx: 0, vz: 0, v: 0, w: 0 }); c.px = c.x; c.pz = c.z; c.ph = c.h; DBG.G.snap = true; DBG.tick(1 / 60); const p = DBG.cam.position; return [p.x, p.z]; });
      t.check(!(Math.abs(far[0] + 63) < 20 && Math.abs(far[1] + 63) < 20), 'the camera is inside the tower at ' + far.map(Math.round));
    },
    [DONE]: async t => {
      if (!t.touch) await t.page.setViewportSize({ width: 1280, height: 660 });
      await t.press('#setBtn'); await t.eval(() => { document.querySelector('#sUnlR').hidden = false; document.querySelector('#set .box').scrollTop = 0; const m = document.querySelector('#toast'); m.textContent = 'Low graphics are on, to keep it smooth. Change it in Settings.'; m.hidden = false; });
      const at = () => t.eval(() => { const b = document.querySelector('#setX'), r = b.getBoundingClientRect(), m = document.querySelector('#toast'), q = m.getBoundingClientRect(); return [r.top >= 0 && r.bottom <= innerHeight && !m.hidden, document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b, q.bottom > r.top && q.top < r.bottom]; });
      t.same(await at(), [true, true, false], 'Done is on the screen, takes the click, and has a message over it'); await t.press('#setX'); t.check(!await t.seen('#set'), 'Done does not close Settings');
    },
    [PICK]: async t => {
      await t.press('#mDrive');
      for (const [width, height] of t.touch ? [] : [[1366, 768], [1280, 660], [1920, 1000]]) {
        await t.page.setViewportSize({ width, height }); await t.eval(() => { document.querySelector('#pick').scrollTop = 0; const m = document.querySelector('#toast'); m.textContent = 'Low graphics are on, to keep it smooth. Change it in Settings.'; m.hidden = false; });
        t.same(await t.eval(() => { const q = document.querySelector('#toast').getBoundingClientRect(), L = [...document.querySelectorAll('#places [data-p]')].map(b => [b.dataset.p, b.getBoundingClientRect()]); return [L.length, L.filter(([, r]) => r.top < 0 || r.bottom > innerHeight).map(e => e[0]), L.filter(([, r]) => q.bottom > r.top && q.top < r.bottom).map(e => e[0])]; }), [6, [], []], `places, those off the edge and those under the message, at ${width} by ${height}`);
      }
    },
    [HUD]: async t => {
      await drive(t, 'race', 'lot'); await t.needs(() => DBG.G.race.phase === 'go', 15000, 'the lights never went out');
      // you are put first, third and last, a moment ahead of the next car, and one picture is drawn after each
      const out = await t.eval(() => { const r = DBG.G.race, me = r.me, $ = q => document.querySelector(q), seen = [];
        DBG.tick(1 / 60); for (const want of [1, 6, 3, 1, 5]) { const L = r.order.filter(e => !e.me); L.splice(want - 1, 0, me); L.forEach((e, i) => { e.pos = i + 1; }); r.order = L; me.ahead = want > 1 ? 0.02 : null; me.behind = want < 6 ? 0.04 : null; const step = r.step; r.step = () => {}; DBG.tick(1 / 60); r.step = step;
          seen.push([want, parseInt($('#rPos').textContent), [...$('#rOrder').children].findIndex(li => li.className === 'me') + 1, [$('#rAhead'), $('#rBehind')].map(e => e.textContent ? +/[\d.]+$/.exec(e.textContent)[0] >= 0.1 : e.offsetHeight === 0)]); }
        return seen; });
      for (const [want, big, list, gaps] of out) t.same([big, list, gaps], [want, want, [true, true]], `the big number, your line in the list and the two gaps (never 0.0, and no empty plate) when you are number ${want}`);
      if (!t.touch) t.check(await t.eval(() => { const $ = q => document.querySelector(q); $('#spd').textContent = '208'; $('#angN').textContent = '48°'; return $('#angN').getBoundingClientRect().left - $('#spdU').getBoundingClientRect().right; }) >= 4, 'km/h runs into the angle at a three-digit speed');
    },
    [CUP]: async t => {
      const btns = () => t.eval(() => [...document.querySelectorAll('#res button')].filter(b => b.offsetParent).map(b => b.id).join(' ')), people = () => t.eval(() => DBG.G.race.cars.filter(e => !e.me).map(e => [e.n, e.paint, e.c.sp.id].join('/')).sort().join());
      // to the results, with the others two laps behind (back) or you standing still. What it brought
      const race = async back => { await t.eval(back => { const r = DBG.G.race; if (back) r.cars.forEach(e => { if (!e.me) e.run -= 2 * r.env.len; }); }, back); await laps(t, 99); const a = await credits2(); await t.needs(() => !document.querySelector('#res').hidden, 9000, 'the race is over and there are no results'); return await credits2() - a; }, credits2 = () => t.eval(() => DBG.save.cr);
      const table = () => t.eval(() => [...document.querySelectorAll('#resB li')].map(li => [li.className, +li.lastChild.textContent.replace(/\D/g, ''), li.children[1].textContent]));
      await t.press('#mDrive'); await t.press('#modeSeg [data-v=cup]'); t.same(await t.eval(() => [...document.querySelectorAll('#places [data-c]')].map(b => b.dataset.c).join(' ')), 'street mountain squad', 'the cups to pick from');
      await t.press('[data-c=street]'); await t.needs(go, 9000, 'the cup never started'); await t.key('Escape'); t.same([await t.seen('#pAgain'), await t.text('#pQuit')], [false, 'Leave the cup'], 'whether a cup race can be started over, and the way out'); await t.eval(() => { DBG.G.o.auto = 'ace'; DBG.drive('race', 'lot', DBG.G.o); });
      const at = [], who = []; let prize = 0;
      for (let i = 1; i <= 3; i++) {
        await t.needs(go, 9000, `race ${i} never started`); at.push(await t.eval(() => DBG.G.place)); who.push(await people()); const got = await race(true), show = +(await t.text('#resC')).replace(/\D/g, ''), rows = await table(); prize += got - show;
        t.same([rows.length, rows.reduce((n, q) => n + q[1], 0) <= 28 * i, rows[0].slice(0, 2)], [6, true, ['me', 10 * i]], `the standings after race ${i} of 3, won`); t.check((await t.text('#resT')).includes(`Race ${i} of 3`), `the results of race ${i} say ${await t.text('#resT')}`); t.same(await btns(), 'rCup rMenu', `the buttons after race ${i}`); if (i < 3) await t.press('#rCup');
      }
      t.same(at, ['lot', 'dock', 'city'], 'the places of the Street Cup'); t.same([who[1], who[2]], [who[0], who[0]], 'the five people and their cars in races 2 and 3'); t.same(prize, await t.eval(() => DR.cupPay('street', 'rookie', 1)), 'what winning the cup paid on top of the races');
      const cr = await credits2(); await t.press('#rCup'); t.same([await t.text('#resM'), await btns(), await credits2() - cr], ['You win the cup!', 'rCup rPick rGar rMenu', 0], 'the last screen, its buttons, and credits paid again'); t.check(await t.eval(() => !/"cup/.test(JSON.stringify(DBG.save))), 'the cup is in the save');
      // stand still in the next one: no points, last. Then a plain race has its own buttons and list
      await t.eval(() => { DBG.G.o.auto = null; }); await t.press('#rCup'); await t.needs(go, 9000, 'the cup never started again'); await race(false); const last = (await table())[5]; t.same(last.slice(0, 2), ['me', 0], 'the last row after standing still');
      await t.press('#rMenu'); await t.press('#mDrive'); await t.press('#modeSeg [data-v=race]'); await t.press('[data-p=lot]'); await t.needs(go, 9000, 'no plain race after a cup'); await race(true); t.same([await btns(), await t.seen('#resH'), await t.eval(() => DBG.G.cup)], ['rAgain rNext rPick rGar rMenu', false, null], 'the buttons of a plain race after a cup, the standings heading, and the cup');
      await t.press('#rMenu'); await drive(t); await end(t, 500); t.same(await btns(), 'rAgain rPick rGar rMenu', 'the buttons of a score run after a cup');
    },
    [RACE]: async t => {
      await t.press('#mDrive'); await t.press('#modeSeg [data-v=race]'); const n = +(await t.text('[data-p=lot] .lp')).match(/\d+/)[0]; t.check(n > 1 && !await t.seen('[data-p=lot] .pos'), 'the card shows a place before the first race'); await t.press('[data-p=lot]'); await t.needs(go, 9000, 'the race never started'); const front = m => t.eval(m => { const r = DBG.G.race; r.cars.forEach(e => { e.run -= (e.me ? m : m + 2) * r.env.len; }); }, m);
      // the computer drives you, and the others are put two laps behind
      await t.eval(() => { DBG.G.o.auto = 'ace'; }); await t.key('Escape'); await t.press('#pAgain'); await t.needs(go, 9000, 'the race never started again'); await front(0); t.same(await laps(t, n - 1), [n - 1, 'go'], `laps driven and the race, one lap before the end of ${n}`); const a = await flag(t); t.same(await t.eval(() => [DBG.G.race.me.n0, DBG.G.race.me.pos, document.querySelector('#resB li').className]), [n, 1, 'me'], 'laps driven, your place and the first row of the results'); const time = await t.eval(() => document.querySelector('#resB li.me').lastChild.textContent);
      await t.press('#rAgain'); await t.needs(go, 9000, 'no second race'); await front(1); const b = await flag(t); t.same(await t.eval(() => [DBG.G.race.me.pos, DBG.G.race.me.time > DBG.save.race.by.lot.time]), [1, true], 'your place in a race a lap longer, and slower than the best'); t.same(a - b, await t.eval(() => DR.RACE.first), 'what the first win paid on top of the second');
      await t.eval(() => { DBG.G.o.auto = null; }); await t.press('#rAgain'); await t.needs(go, 9000, 'no third race'); const c = await flag(t); t.same(await t.eval(() => DBG.G.race.me.done), false, 'a race you stood still in is finished'); t.check(c > 0 && c < b / 2, `${c} credits for standing still, ${b} for a win`);
      await t.load(true); await t.press('#mDrive'); await t.press('#modeSeg [data-v=race]'); t.same([await t.text('[data-p=lot] .pos'), await t.text('[data-p=lot] span.b')], ['1st', time], 'the best place and time on the card after opening the game again');
    },
    [LOOKS]: async t => {
      const shown = () => t.eval(() => [document.querySelectorAll('#garB .pr').length, document.querySelectorAll('#garB .opt button').length, [...document.querySelectorAll('#garB .sec')].map(e => e.textContent)]), tab = async () => { await t.press('#mGar'); await t.press('#garT [data-t=look]'); };
      const none = [0, 0, ['Paint', 'Wheel colour']]; await as(t, null); await tab(); t.same(await shown(), none, 'prices, looks to pick and headings, signed out'); await as(t, 'somebody'); t.same(await shown(), none, 'the same for a signed-in player');
      t.need(await as(t, OWNERS[0]), 'the owner is not taken for one'); const o = await shown(); t.check(o[0] > 9 && o[2].length === 6, 'an owner sees ' + JSON.stringify(o)); await as(t, null); t.same(await shown(), none, 'the same after the owner signs out');
      await t.eval(() => { DBG.save.bits['style:2'] = 1; DBG.store(); }); await t.load(true); await as(t, null); await tab(); t.same(await shown(), [0, 2, ['Paint', 'Stripes', 'Wheel colour']], 'the same with one set of stripes bought before'); await t.press('#garB .opt button:nth-child(2)'); await t.load(true); t.same(await t.eval(() => DBG.save.own[DBG.save.car].look.style), 2, 'the stripes on the car after opening the game again');
      await t.press('#mGar'); await t.press('#garT [data-t=cars]'); t.check((await shown())[0] > 0, 'the cars lost their prices'); await t.press('#garT [data-t=parts]'); t.check((await shown())[0] > 0, 'the parts lost their prices');
    },
    [GARAGE]: async t => {
      const cash = n => t.eval(n => { DBG.save.cr = n; DBG.store(); }, n), tab = async k => { await t.press('#mGar'); await t.press(`#garT [data-t=${k}]`); }, menu = () => t.press('#homeBtn'); await as(t, OWNERS[0]); // an owner, so the looks with a price are there
      const fast = async () => { await drive(t, 'free'); await t.key('ArrowUp', 4000); const v = await t.eval(() => DBG.G.c.v); await t.key('Escape'); await t.press('#pQuit'); return v; }, v = await fast();
      await tab('parts'); const part = () => t.eval(() => { const p = document.querySelector('#garB .part'), b = p.querySelector('.buy'); return [p.querySelectorAll('.pips .y').length, b ? +b.textContent.replace(/\D/g, '') : 0]; }); let last = 0;
      for (let i = 0; i < 4; i++) { const [n, p] = await part(); t.check(n === i && p > last, `step ${n + 1} of the engine costs ${p}, the one before it ${last}`); last = p; await cash(p - 1); await t.press('#garB .part .buy'); t.same([(await part())[0], await t.eval(() => DBG.save.cr)], [i, p - 1], 'steps and credits, one credit short of the next'); await cash(p); await t.press('#garB .part .buy'); t.same([(await part())[0], await credits(t)], [i + 1, 0], 'steps and credits after paying for one'); }
      t.same(await part(), [4, 0], 'steps of the engine and the price of another'); await menu();
      const looks = '#garB .opt button', i = (await tab('look'), await t.eval(q => [...document.querySelectorAll(q)].findIndex(b => b.querySelector('.pr')), looks)), look = () => t.eval(([q, i]) => { const b = document.querySelectorAll(q)[i], p = b.querySelector('.pr'); return [b.getAttribute('aria-pressed'), p ? +p.textContent.replace(/\D/g, '') : 0]; }, [looks, i]), pick = async i => { await t.eval(([q, i]) => { document.querySelectorAll(q)[i].id = 'want'; }, [looks, i]); await t.press('#want'); };
      const [, p] = await look(); await cash(p); await pick(i); t.same([...await look(), await credits(t)], ['true', p, p], 'a look tried on: worn, its price and the credits'); await t.press('#garT [data-t=parts]'); await t.press('#garT [data-t=look]'); t.same(await look(), ['false', p], 'a look only tried on, after leaving the page'); await pick(i); await pick(i); t.same([...await look(), await credits(t)], ['true', 0, 0], 'a look bought: worn, its price and the credits');
      await pick(i - 1); await t.load(true); await as(t, OWNERS[0]); await tab('look'); t.same(await look(), ['false', 0], 'the look you took off, after opening the game again'); await pick(i); t.same((await look())[0], 'true', 'a look of yours after one press'); await t.press('#garT [data-t=parts]'); t.same((await part())[0], 4, 'steps of the engine after opening the game again'); await menu(); const w = await fast(); t.check(w > v + 0.4, `after four seconds of gas ${w.toFixed(1)} m/s with the engine, ${v.toFixed(1)} without`);
    },
    [STREAK]: async t => {
      // the last one done was on that day, two in a row
      const since = async d => { await t.eval(d => { DBG.save.daily = { d, last: d, streak: 2, done: true, best: 9 }; DBG.store(); }, d); await t.load(true); }, row = () => t.eval(() => [DBG.save.daily.done, DBG.save.daily.streak]);
      const go2 = async less => { await t.press('#mDaily'); await t.needs(go, 9000, 'the Daily slide never started'); const goal = await t.eval(() => DBG.G.o.goal), a = await t.eval(() => DBG.save.cr); await end(t, goal - less); const n = await t.eval(() => DBG.save.cr) - a - Math.floor((goal - less) / 15); await t.press('#rMenu'); return n; };
      await since('20261219'); t.same((await t.text('#dailyT')).replace(/\D/g, ''), '2', 'days in a row on the menu'); t.same([await go2(1), ...await row()], [0, false, 2], 'credits, done and days in a row, a point short of the target'); const a = await go2(0); t.same(await row(), [true, 3], 'done and days in a row after beating it'); await t.load(true); t.same(await row(), [true, 3], 'the same after opening the game again');
      await since('20261218'); t.check(!await t.seen('#dailyT'), 'the menu shows days in a row after a missed day'); const b = await go2(0); t.same(await row(), [true, 1], 'done and days in a row after a missed day'); t.check(a > b && b > 0, `the third day in a row pays ${a}, the first ${b}`);
    },
    [CHAIN]: async t => {
      const k = t.page.keyboard, S = () => t.eval(() => [DBG.G.S.chain, DBG.G.S.mult, DBG.G.S.links, DBG.G.S.total]); await drive(t, 'free'); t.check(!await t.seen('#clock'), 'a free drift has a clock'); await t.eval(() => { DBG.G.t += 3600; }); const a = await t.eval(() => DBG.save.cr);
      await slide(t, 600); let m, n = await S(); const l = n[2]; await k.down('ArrowRight'); for (let i = 0; i < 90 && n[2] === l; i++) { m = n[1]; await t.run(34); n = await S(); } t.need(n[2] > l, 'the wheel the other way does not swap sides'); t.check(n[1] > m + 0.4, `the multiplier is ${n[1].toFixed(2)} at the moment you swap sides, ${m.toFixed(2)} just before`); await k.up('ArrowRight');
      await k.up('ArrowUp'); await k.down('ArrowDown'); await t.needs(() => DBG.G.S.total > 0, 4000, 'straightening up banked nothing'); await k.up('ArrowDown'); const b = await t.eval(() => DBG.save.cr); t.check(b > a, 'a slide in the bank pays nothing in a free drift'); t.check(await t.eval(go), 'a free drift ends after an hour');
      await t.key('r', 60); await t.run(600); await slide(t); const [c, , , p] = await S(); t.need(c > 50, 'a second slide earned a chain of ' + c); await t.eval(() => { const c = DBG.G.c; Object.assign(c, { x: 38, z: 0, h: Math.PI / 2, vx: 20, vz: 0, v: 20 }); c.px = c.x; c.pz = c.z; c.ph = c.h; }); await t.needs(() => DBG.G.S.chain === 0, 1500, 'into the tyres at 70 km/h, and the chain is still there'); await k.up('ArrowUp'); await t.run(3000); t.same(await t.eval(() => [DBG.G.S.total, DBG.save.cr]), [p, b], 'points and credits after losing the chain');
    },
  },
  online: {
    join: async (t, room) => { await t.press('#mNet'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#nRoomF'); await t.needs(() => DBG.G && DBG.G.net && document.querySelector('#load').hidden, 20000, 'could not get into the room'); },
    players: () => (Net.refs ? Net.people().length : 0),
    then: async (a, b, both) => {
      const p0 = await a.eval(() => [DBG.G.c.x, DBG.G.c.z]); if (a.touch) await both(2500); else { await a.page.keyboard.down('ArrowUp'); await both(2500); await a.page.keyboard.up('ArrowUp'); } await a.eval(() => { DBG.G.S.total = 5000; }); await both(400);
      const p = await a.eval(() => [DBG.G.c.x, DBG.G.c.z]), q = await b.eval(() => [...DBG.G.cars.values()].map(o => [o.s.x, o.s.z, o.n])); a.check(Math.hypot(p[0] - p0[0], p[1] - p0[1]) > 8, 'the gas did not move the car'); a.same(q.map(v => v[2]), ['tester01'], 'the other cars in the second window'); a.check(q[0] && Math.hypot(q[0][0] - p[0], q[0][1] - p[1]) < 8, `your car is at ${p.map(Math.round)} and the other window has it at ${q[0] && q[0].slice(0, 2).map(Math.round)}`);
      a.need(await both(3000, () => b.eval(() => /tester015,000/.test(document.querySelector('#board').textContent))), 'your points never reached the other window');
    },
  },
  breaks: [
    { name: 'Done is below the edge of a short window', file: 'index.html', find: '.box>.acts{position:sticky;', put: '.box>.acts{', test: DONE },
    { name: 'a message covers Done', file: 'index.html', find: '.dlg:not([hidden])~#toast,', put: '', test: DONE },
    { name: 'a message covers the places', file: 'index.html', find: ',#pick:not([hidden])~#toast{', put: '{', test: PICK },
    { name: 'the last places are off the screen', file: 'index.html', find: 'height:clamp(84px,calc((100vh - 484px)/2),190px)', put: 'height:190px', test: PICK },
    { name: 'the race list lags behind the place number', file: 'js/game.js', find: 'if (hudT <= 0 || moved)', put: 'if (hudT <= 0)', test: HUD },
    { name: 'a gap of 0.0 seconds', file: 'js/game.js', find: 'sec = (v) => Math.max(0.1, v)', put: 'sec = (v) => v', test: HUD },
    { name: 'an empty plate where the gap was', file: 'index.html', find: '#rAhead:empty,#rBehind:empty{display:none}', put: '', test: HUD },
    { name: 'the angle runs into km/h', file: 'index.html', find: '#angN{position:absolute;right:-10px', put: '#angN{position:absolute;right:26px', test: HUD },
    { name: 'banking adds nothing', file: 'js/core.js', find: 'S.total += p;', put: '', test: 'a slide only counts once you straighten up, and going back to the road loses it' },
    { name: 'going back to the road banks the chain', file: 'js/game.js', find: "if (G.S.chain) DR.lose(G.S, 'reset');", put: 'if (G.S.chain) DR.bank(G.S);', test: 'a slide only counts once you straighten up, and going back to the road loses it' },
    { name: 'a medal pays every time', file: 'js/game.js', find: 'if (h && !b.g[i])', put: 'if (h)', test: 'two minutes end a run, a medal pays once, and the best is kept' },
    { name: 'the fewest points win', file: 'js/game.js', find: 'list.sort((a, b) => b.p - a.p); const r =', put: 'list.sort((a, b) => a.p - b.p); const r =', test: 'the most points beat the bots' },
    { name: 'cars are free', file: 'js/game.js', find: 'save.cr -= n; store();', put: 'store();', test: 'a car costs its price, and stays yours' },
    { name: 'the Daily pays every time', file: 'js/game.js', find: 'if (won && !D.done)', put: 'if (won)', test: 'the Daily slide pays once a day' },
    { name: 'new rivals in every race of a cup', file: 'js/game.js', find: 'crew: o.cup ? o.cup.crew : null', put: 'crew: null', test: CUP },
    { name: 'the points do not add up', file: 'js/race.js', find: 'pts: was.pts + add', put: 'pts: add', test: CUP },
    { name: 'winning the cup pays nothing', file: 'js/game.js', find: 'if (cup && cup.prize) earn(cup.prize);', put: '', test: CUP },
    { name: 'the last screen pays the cup again', file: 'js/game.js', find: 'if (cup.prize) Snd.medal();', put: 'if (cup.prize) { earn(cup.prize); Snd.medal(); }', test: CUP },
    { name: 'a cup race can be started over', file: 'js/game.js', find: "G.mode === 'learn' || !!cup;", put: "G.mode === 'learn';", test: CUP },
    { name: 'standing still scores in a cup', file: 'js/race.js', find: 'add = q.time == null ? 0 : ', put: 'add = ', test: CUP },
    { name: 'the cup heading stays on a plain race', file: 'js/game.js', find: "if (k === 'race' || k === 'drift' || k === 'net') $('resH').hidden = true;", put: '', test: CUP },
    { name: 'a race is over after one lap', file: 'js/race.js', find: 'if (e.n0 >= r.laps)', put: 'if (e.n0 >= 1)', test: RACE },
    { name: 'the first win pays every time', file: 'js/race.js', find: '&& !(w && w[lv.id])', put: '', test: RACE },
    { name: 'the last race is the best', file: 'js/race.js', find: 'if (!b.time || res.time < b.time)', put: 'if (res.time)', test: RACE },
    { name: 'a race waits for you for ever', file: 'js/race.js', find: 'if (firstHome != null && r.t', put: 'if (0 && r.t', test: RACE },
    { name: 'a part is paid for and never fitted', file: 'js/game.js', find: 'own.up[p.id]++;', put: '', test: GARAGE },
    { name: 'an engine changes nothing', file: 'js/core.js', find: "(1 + 0.11 * lv('eng'))", put: '1', test: GARAGE },
    { name: 'looks with a price show to everyone', file: 'js/game.js', find: 'if (!see(i)) return;', put: '', test: LOOKS },
    { name: 'an owner misses the looks too', file: 'js/game.js', find: 'LOOKS_OPEN || !!(', put: 'LOOKS_OPEN && !!(', test: LOOKS },
    { name: 'a look you own is hidden', file: 'js/game.js', find: 'has(k, i) || looksShown()', put: 'looksShown()', test: LOOKS },
    { name: 'a look tried on is yours', file: 'js/game.js', find: 'if (has(k, i)) return set(k, i);', put: 'return set(k, i);', test: GARAGE },
    { name: 'a look has to be bought again', file: 'js/game.js', find: 'save.bits[bit(k, i)] = 1;', put: '', test: GARAGE },
    { name: 'a missed day keeps the days in a row', file: 'js/game.js', find: 'if (save.daily.last !== dayKey(y)) save.daily.streak = 0;', put: '', test: STREAK },
    { name: 'days in a row pay no more', file: 'js/game.js', find: '500 * Math.min(5, D.streak - 1)', put: '0', test: STREAK },
    { name: 'the Daily is done without the target', file: 'js/game.js', find: 'won = p >= G.o.goal', put: 'won = p > 0', test: STREAK },
    { name: 'swapping sides gives nothing', file: 'js/core.js', find: "S.mult = Math.min(SC.max, S.mult + 0.5); ev('link'", put: "ev('link'", test: CHAIN },
    { name: 'a hard knock keeps the chain', file: 'js/core.js', find: "if (c.hitV > SC.crash) { lose(S, 'crash'); S.on = false; return; }", put: '', test: CHAIN },
    { name: 'a free drift pays nothing', file: 'js/game.js', find: 'if (n) earn(n);', put: '', test: CHAIN },
    { name: 'the pause does not stop the car', file: 'js/game.js', find: 'const held = scr && !G.net;', put: 'const held = false;' },
    { name: 'nothing is saved', file: 'js/game.js', find: 'localStorage.setItem(KEY, JSON.stringify(save));', put: '' },
    { name: 'parked cars stand on the race road', file: 'js/world.js', find: 'if (!onRoad(p[0], p[1])) ', put: '', test: 'a race road is clear, and the camera stays out of the buildings beside it' },
    { name: 'the race camera goes through buildings', file: 'js/game.js', find: 'if (W.env.open)', put: 'if (ENV().open)', test: 'a race road is clear, and the camera stays out of the buildings beside it' },
    { name: 'points stay in one window', file: 'js/net.js', find: 'o.p = Math.round(num(v.p, 0, 1e8));', put: 'o.p = 0;', test: 'online' },
  ],
};
