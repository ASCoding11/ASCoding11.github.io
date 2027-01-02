// Props vs Hunters
import { onlineTest } from '../lib/online.mjs';
const walk = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
// turn to the nearest thing you could become that isn't what you are, and become it
// (the game's own check for room, tfCheck, changes you already when there is room: that is undone, so the click has to do it)
const spot = t => t.eval(() => { const g = __ph, m = g.me, l = g.MAP.props.filter(p => p.t.elig && p.t !== m.form && p.y < 0.1).map(p => [Math.hypot(p.x - m.pos.x, p.z - m.pos.z), p]).sort((a, b) => a[0] - b[0]).slice(0, 40); for (const [d, p] of l) { if (d < 1) continue; g.aimAt(p.x, p.y + p.t.h / 2, p.z); const T = g.G.target; if (!T || T.t === m.form) continue; const was = [m.form, m.yaw, m.pos.clone()], ok = g.tfCheck(m, T.t, T.yaw); [m.form, m.yaw] = was; m.pos.copy(was[2]); if (ok) return T.t.id; } return null; });
const become = async t => { const want = await spot(t); t.need(want, 'nothing near the start to turn into'); await t.run(34); if (t.touch) await t.press('#tMain'); else { await t.page.mouse.down(); await t.run(34); await t.page.mouse.up(); await t.run(50); } return want;
};
const hunt = async t => { await t.press('#pracHunt'); await t.run(400); await t.key('Enter'); await t.needs(() => __ph.G.rs.ph === 'hunt' && __ph.G.role === 'hunter', 2000, 'the hunt did not begin'); await t.run(300); };
// this bot in the open, on a side where nothing is in the way, with the sights on it
const front = async (t, id) => t.need(await t.eval(id => {
  const g = __ph, m = g.me, e = g.ents.get(id); e.bot.state = 'hide'; e.bot.path = null; e.vel.set(0, 0, 0);
  for (let k = 0; k < 32; k++) { const a = k * 0.785, d = k < 8 ? 3 : k < 16 ? 4.5 : k < 24 ? 6 : 8; e.pos.set(m.pos.x + Math.sin(a) * d, m.pos.y, m.pos.z + Math.cos(a) * d); e.root.position.copy(e.pos); g.scene.updateMatrixWorld(); g.aimAt(e.pos.x, e.pos.y + e.form.h / 2, e.pos.z); const r = g.camRay(0), h = g.rayWorld(r.o, r.d, 140, { skip: m }); if (h && h.ent === e) return true; }
  return false;
}, id), 'no free line from the hunter to ' + id);
const fire = async (t, ms) => { await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); await t.run(50); };
const PICKED = 'the map and the bots you pick are the ones you play, and they stay picked', LOOK = 'the next disguise waits three seconds, yours stays as it stands while you look round, and lines up with the real ones', BROKE = 'a hunter who runs out of health on wrong shots is out, and the props win', PINGS = 'a hidden prop pings every fifteen seconds and every ten in the last minute, and a pause puts that off', MATCH = 'in an online match everyone hunts in turn, the points add up and the most points win';
const late = (t, s) => t.eval(s => { __ph.G.rs.t0 -= s * 1000; }, s), ended = () => !document.querySelector('#end').hidden;

const ROOM = {
  join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __ph.G.mode === 'online' && __ph.Net.refs && __ph.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
  players: () => 1 + [...__ph.Net.others.keys()].filter(k => __ph.Net.live(k)).length,
};

const FILL = 'alone in Quick match you play bots while the lobby stays open, and a real player brings the lobby back';
const node = a => ({ ...(a.db.at('rooms') && Object.values(a.db.at('rooms')).map(r => r.players && r.players[a.uid]).find(Boolean)) }), bots = t => t.eval(() => [...__ph.ents.values()].filter(e => e.bot).length);

export default {
  ready: () => window.__ph && __ph.MAP,
  start: t => t.press('#pracHide'),
  playing: () => __ph.G.mode === 'practice' && !__ph.G.paused && __ph.G.rs.ph !== 'end',
  now: () => [__ph.me.pos.x.toFixed(2), __ph.me.pos.z.toFixed(2), __ph.me.form && __ph.me.form.id, __ph.G.paused || document.querySelector('#clock').textContent],
  play: async t => { await walk(t, 900); const id = await become(t); t.same(await t.eval(() => __ph.me.form.id), id, 'what you turned into'); await t.run(300); },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => __ph.G.paused, resume: t => t.press('#resume'),
  more: t => walk(t, 500),
  // hidden until the time is up, then Play again
  restart: async t => { await t.eval(() => { __ph.practiceReady(); }); await t.run(200); await late(t, 179.7); await t.needs(ended, 3000, 'no results when the time was up'); await t.fits('the results'); await t.press('#again'); },
  fresh: () => __ph.G.rs.ph === 'hide' && !Object.keys(__ph.G.rs.el).length && __ph.G.rs.dur === 30000,
  saves: ['oddone-name'], saved: () => localStorage['oddone-name'],

  rules: {
    'the clock stands still behind the pause card': async t => {
      await t.press('#pracHide'); await t.run(1500); await t.key('Escape'); await t.run(100); const a = await t.text('#clock'); await t.run(8000); await t.eval(() => dispatchEvent(new Event('resize'))); await t.run(100); /* a paused practice game draws nothing until it is asked to */ const b = await t.text('#clock'); t.check(a === b, `the clock said ${a}, and ${b} eight seconds into the pause`);
    },
    'a pause costs no time': async t => {
      const left = () => t.eval(() => { const [m, s] = document.querySelector('#clock').textContent.split(':'); return m * 60 + +s; }); await t.press('#pracHide'); await t.run(1500); const a = await left(); await t.key('Escape'); await t.run(8000); await t.press('#resume'); await t.run(100); const b = await left(); t.check(a > 5 && a - b >= 0 && a - b <= 1, `${a} s left before a pause of 8 s, ${b} s after it`);
    },
    'shots find a prop by its health, and finding all of them wins': async t => {
      await hunt(t); const ids = await t.eval(() => __ph.G.rs.pr.slice()); await front(t, ids[0]); await fire(t, 34); const hp = await t.eval(id => [__ph.hpOf(id), __ph.maxHpOf(id)], ids[0]); t.same(hp[0], hp[1] - 12, 'health of the prop after one hit');
      for (const id of ids) { for (let i = 0; i < 14 && !(await t.eval(id => id in __ph.G.rs.el, id)); i++) { await front(t, id); await fire(t, 600); if (await t.eval(() => __ph.G.reloadT > 0)) await t.run(1800); } t.need(await t.eval(id => id in __ph.G.rs.el, id), `${id} stood in front of the rifle and was never found`); }
      await t.needs(ended, 1500, 'every prop was found but the round went on'); t.same(await t.text('#endTitle'), 'HUNTERS WIN!', 'the title'); t.same(await t.eval(() => __ph.G.rs.res.pts.me), 50 + 100 * ids.length, 'your points');
    },
    // a hidden prop is hit from 3 to 7 m off by a hunter in plain view, 150 times it runs, each from a new hiding place: how often does its way lead within 2 m of that hunter?
    'a prop that is hit runs away from the hunter, not past': async t => {
      await t.press('#pracDiff [data-v="2"]'); await hunt(t);
      const [ran, past] = await t.eval(() => {
        const g = __ph, m = g.me, V = m.pos.constructor, all = [...g.ents.values()].filter(e => e.bot && e.alive); let ran = 0, past = 0; g.G.noRender = true;
        for (const e of all) { e.bot.state = 'hide'; e.bot.path = null; e.vel.set(0, 0, 0); }
        for (let i = 0; i < 3000 && ran < 150; i++) {
          const e = all[i % all.length], b = e.bot, was = [e.pos.clone(), e.form, e.yaw, b.goal], a = i * 2.4, d = 3 + i * 0.618 % 1 * 4, x = e.pos.x + Math.sin(a) * d, z = e.pos.z + Math.cos(a) * d, c = g.navCell(x, z);
          if (c < 0 || !g.MAP.nav.g[c] || !g.lineClear(new V(x, 1.55, z), new V(e.pos.x, e.pos.y + e.form.h / 2, e.pos.z), m)) continue;
          m.pos.set(x, 0, z); m.vel.set(0, 0, 0); b.hfSeen = -1; g.step(1 / 60);
          if (b.state === 'go') { ran++; let q = [was[0].x, was[0].z], near = 9; for (const w of b.path || []) { for (let k = 0; k <= 20; k++) near = Math.min(near, Math.hypot(q[0] + (w[0] - q[0]) * k / 20 - x, q[1] + (w[1] - q[1]) * k / 20 - z)); q = w; } if (near < 2) past++; }
          const n = b.path && g.planHide(e); if (n) { g.setForm(e, n.t); e.pos.set(n.x, n.y, n.z); e.yaw = n.yaw; } else { if (e.form !== was[1]) g.setForm(e, was[1]); e.pos.copy(was[0]); e.yaw = was[2]; } b.goal = n || was[3]; b.state = 'hide'; b.path = null; e.vel.set(0, 0, 0);
        }
        g.G.noRender = false; return [ran, past];
      });
      t.same(ran, 150, 'times a prop ran'); t.check(past <= 25, `${past} of 150 runs led right past the hunter who shot`);
    },
    'a wrong shot is free, unless the penalty is on': async t => {
      await hunt(t); const wrong = async () => { await t.eval(() => { const g = __ph, m = g.me, p = g.MAP.props.filter(p => p.t.vol > 0.2 && p.y < 0.1).map(p => [Math.hypot(p.x - m.pos.x, p.z - m.pos.z), p]).sort((a, b) => a[0] - b[0])[0][1]; m.pos.set(p.x + Math.sin(p.yaw) * 2.4, p.y, p.z + Math.cos(p.yaw) * 2.4); g.aimAt(p.x, p.y + p.t.h / 2, p.z); }); await fire(t, 34); return t.eval(() => [__ph.G.wrong, __ph.hpOf('me')]); };
      t.same(await wrong(), [1, 100], 'wrong shots and your health'); await t.eval(() => { __ph.G.rs.set.pen = 5; }); t.same(await wrong(), [2, 95], 'after another, with a penalty of 5');
    },
    'twenty-five shots, then a reload': async t => { await hunt(t); await t.eval(() => { __ph.camPitch = 0.9; }); await fire(t, 3000); const a = await t.eval(() => [__ph.G.ammo, __ph.G.shotSeq, __ph.G.reloadT > 0]); t.same(a, [0, 25, true], 'bullets left, shots fired and reloading'); await fire(t, 300); t.same(await t.eval(() => __ph.G.shotSeq), 25, 'shots fired during the reload'); await t.run(1700); t.same(await t.eval(() => __ph.G.ammo), 25, 'bullets after the reload'); },
    'props that last the time win': async t => {
      await t.press('#pracHide'); const id = await become(t); await t.run(300); await t.key('Enter'); await t.needs(() => __ph.G.rs.ph === 'hunt', 1000, 'the hunt did not begin'); await late(t, 179.7); await t.needs(ended, 3000, 'the time was up but the round went on');
      t.same(await t.text('#endTitle'), 'PROPS WIN!', 'the title'); t.same(await t.eval(() => [__ph.G.rs.res.pts.me, __ph.G.rs.res.forms.me]), [10 * 12 + 150 + 50, id], 'your points, and what you hid as');
    },
    'a hunter shoots a prop that runs about in front of it': async t => {
      await t.press('#pracHide'); await t.run(300); await t.key('Enter'); await t.run(300); for (let i = 0; i < 12 && !(await t.eval(ended)); i++) { await t.eval(() => { const h = __ph.ents.get('h0'), m = __ph.me; if (m.pos.distanceTo(h.pos) > 6) m.pos.set(h.pos.x + Math.sin(h.yaw) * 4, h.pos.y, h.pos.z + Math.cos(h.yaw) * 4); }); await t.key('a', 600); await t.key('d', 600); }
      t.check(await t.eval(ended), 'fifteen seconds of running about in front of the hunters and nobody found you'); t.same(await t.text('#endTitle'), 'HUNTERS WIN!', 'the title');
    },
    [PICKED]: async t => {
      const pick = async (map, bots) => { await t.press(`#pracMap [data-v="${map}"]`); await t.press(`#pracDiff [data-v="${bots}"]`); }, on = () => t.eval(() => ['pracMap', 'pracDiff'].map(id => document.querySelector(`#${id} [aria-pressed=true]`).dataset.v));
      const play = async button => { await t.press(button); await t.needs(() => __ph.G.mode === 'practice', 9000, 'the round never began'); await t.run(300); const r = await t.eval(() => [__ph.mapIdx, __ph.G.rs.pr.length, __ph.G.rs.hu.length, document.querySelector('#propsN').textContent]); await t.key('Escape'); await t.press('#leave'); return r; };
      await pick(0, 1); const easy = await play('#pracHunt'), few = await play('#pracHide'); await pick(2, 3); const hard = await play('#pracHunt'), many = await play('#pracHide'); t.same([easy[0], few[0], hard[0], many[0]], [0, 0, 2, 2], 'the maps that were played');
      t.check(hard[1] > easy[1] && many[2] > few[2], `props to find with easy bots ${easy[1]} and with hard ones ${hard[1]}, hunters after you ${few[2]} and ${many[2]}`); t.same([easy[3], hard[3]], [easy, hard].map(r => `${r[1]}/${r[1]}`), 'the props left on the screen, and how many there were'); await t.load(true); t.same(await on(), ['2', '3'], 'the map and the bots picked after opening the game again'); t.same(await play('#pracHunt'), hard, 'the map played then, and how many there are');
    },
    [LOOK]: async t => {
      const is = () => t.eval(() => __ph.me.form.id), yaw = () => t.eval(() => __ph.me.yaw), look = a => t.eval(a => { __ph.camYaw += a; }, a), off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), press = async () => { await t.run(34); await t.key('e'); };
      await t.press('#pracHide'); const one = await become(t); t.same(await is(), one, 'the first disguise'); await t.run(1000); const two = await spot(t); t.need(two && two !== one, 'nothing else near to turn into'); await press(); t.same(await is(), one, `after trying ${two} a second later`); await t.run(2000); await spot(t); await press(); t.same(await is(), two, 'after trying it again, three seconds after the first');
      // beside a real one of its kind, with room to turn
      t.need(await t.eval(() => { const g = __ph, m = g.me; for (let i = 0; i < 60; i++) { const h = g.planHide(m); if (!h || h.t.w > 1 || h.t.d > 1) continue; g.setForm(m, h.t); m.pos.set(h.x, h.y, h.z); let free = true; for (let a = 0.8; a >= 0; a -= 0.1) { m.yaw = h.yaw - a; if (g.overlapping(m)) free = false; } if (free) { g.G.lock = true; return true; } } return false; }), 'no place beside a real one with room to turn');
      const a = await yaw(); await look(1.2); await t.run(500); t.check(off(await yaw(), a) < 0.01, 'looking round turned the disguise'); await t.key('c', 300); const b = await yaw(); t.check(off(a, b) > 0.3, `the turn key turned it by ${off(a, b).toFixed(2)}`); await t.key('x'); await t.run(100); const c = await yaw(); t.check(Math.min(off(a, c), off(a + Math.PI, c)) < 0.01, `lined up it is ${off(a, c).toFixed(2)} off the real one`);
      await t.key('f'); await look(-0.3); await t.run(500); t.check(Math.abs(off(await yaw(), c) - 0.3) < 0.03, `with the lock off, looking round by 0.3 turned it by ${off(await yaw(), c).toFixed(2)}`);
    },
    [BROKE]: async t => {
      await hunt(t); await t.eval(() => { const g = __ph, m = g.me; g.G.rs.set.pen = 5; const p = window.__p = g.MAP.props.filter(p => p.t.vol > 0.2 && p.y < 0.1).map(p => [Math.hypot(p.x - m.pos.x, p.z - m.pos.z), p]).sort((a, b) => a[0] - b[0])[0][1]; m.pos.set(p.x + Math.sin(p.yaw) * 2.4, p.y, p.z + Math.cos(p.yaw) * 2.4); }); const hp = [];
      for (let i = 0; i < 40 && !(await t.eval(ended)); i++) { await t.eval(() => { __ph.aimAt(__p.x, __p.y + __p.t.h / 2, __p.z); }); await fire(t, 34); await t.run(100); hp.push(await t.eval(() => __ph.hpOf('me'))); } t.same(hp.slice(0, 3), [95, 90, 85], 'your health after one, two and three wrong shots'); t.same(await t.eval(() => [__ph.G.wrong, __ph.G.rs.pr.filter(u => u in __ph.G.rs.el).length]), [20, 0], 'wrong shots when the round ended, and props found');
      t.need(await t.eval(ended), 'forty wrong shots and the round goes on'); t.same(await t.text('#endTitle'), 'PROPS WIN!', 'the title'); t.same(await t.eval(() => { const r = __ph.G.rs; return [r.res.win, r.res.pts.me, r.pr.map(u => r.res.pts[u])]; }), ['props', 0, await t.eval(() => __ph.G.rs.pr.map(() => 200))], 'who won, your points and those of the props'); t.check(await t.eval(() => !!document.querySelector('#endTable tr.me .bad')), 'the results do not say that you are out');
    },
    [PINGS]: async t => {
      await t.press('#pracHide'); await t.run(300); await t.key('Enter'); await t.needs(() => __ph.G.rs.ph === 'hunt', 1000, 'the hunt did not begin'); await t.run(300); await t.eval(() => { for (const e of __ph.ents.values()) if (e.bot) e.bot.kind = 'asleep'; });   // (nobody comes to look for you)
      const ping = async () => { await t.eval(() => { window.__was = __ph.G.lastPingClock; window.__t = __ph.clock; }); t.need(await t.until(() => __ph.G.lastPingClock !== __was, 20000), 'twenty seconds without a ping'); return t.eval(() => __ph.clock - __t); }, near = (a, b, words) => t.check(Math.abs(a - b) < 0.15, `${words}: ${a.toFixed(2)} s`), next = async () => +(await t.text('#pingTxt')).match(/\d+/)[0];
      const first = await next(); t.check(first === 15 || first === 14, `the first ping comes in ${first}, says the screen`); await ping(); near(await ping(), 15, 'from the first ping to the second'); await t.eval(() => { const g = __ph.G; g.rs.t0 -= 88000; g.pingTimes = g.pingTimes.map(x => x - 88000); }); await ping(); near(await ping(), 10, 'between two pings in the last minute');
      await t.run(4000); const a = await next(); await t.key('Escape'); await t.run(8000); await t.press('#resume'); await t.run(50); t.check(Math.abs(await next() - a) <= 1, `the next ping was ${a} s away before a pause and ${await next()} s after it`); near(await ping() + 4, 10, 'between two pings with a pause of eight seconds, without the pause');
    },
    [FILL]: { spec: { online: {
      join: async (t, room, seat, both) => {
        await t.press('#quick'); await both(15000, () => t.eval(() => __ph.G.mode !== 'menu' && !document.querySelector('#hud').hidden)); if (seat) return;
        t.need(await both(8000, async () => await bots(t) > 0), 'alone in the lobby, no bots came'); t.same(await t.eval(() => [__ph.G.rs.ph, __ph.G.role]), ['hide', 'prop'], 'the round and your side'); t.check(/bots/.test(await t.text('#phaseName')), 'the screen does not say that these are bots');
        const n0 = node(t); t.same(JSON.parse(n0.rs).ph, 'lobby', 'what the others see of the room'); await both(5000); const n1 = node(t); t.check(n1.ts > n0.ts, 'the room looks empty while you play bots'); t.same({ ...n1, ts: 0 }, { ...n0, ts: 0 }, 'something of the bot round was written to the room');
        await t.page.keyboard.press('Escape'); await both(300); t.check(await t.eval(() => __ph.G.paused), 'Escape did not pause the bot round'); const p0 = node(t).ts; await both(4500); t.check(node(t).ts > p0 + 1500, 'the room looks empty while the bot round is paused'); await t.press('#resume');
        // the round ends, and the other side comes next
        await t.eval(() => { __ph.setRS({ ...__ph.G.rs, ph: 'hunt', t0: Date.now() - 1e6, dur: 1 }); }); t.need(await both(4000, () => t.eval(() => !document.querySelector('#end').hidden)), 'the bot round has no end'); await t.press('#again'); t.need(await both(4000, () => t.eval(() => __ph.G.role === 'hunter' && __ph.G.rs.ph === 'hide')), 'Play again did not put you on the other side');
      }, players: () => __ph.G.mode === 'online' ? __ph.ents.size : 1, then: async (a, b, both) => {
        const see = t => t.eval(() => [__ph.G.mode, __ph.G.rs && __ph.G.rs.ph, [...__ph.ents.values()].filter(e => e.bot).length, __ph.me.id === __ph.Net.uid, document.querySelector('#lobby').hidden]);
        await both(1500); for (const t of [a, b]) t.same(await see(t), ['online', 'lobby', 0, true, false], 'the lobby once two are in');
        await a.press('#lobbyReady'); await b.press('#lobbyReady'); a.need(await both(9000, async () => await a.eval(() => __ph.G.rs.ph) === 'hide' && await b.eval(() => __ph.G.rs.ph) === 'hide'), 'both were ready but no match started'); a.same([await a.eval(() => __ph.G.role), await b.eval(() => __ph.G.role)].sort(), ['hunter', 'prop'], 'the two roles');
        await b.eval(() => __ph.toMenu()); a.need(await both(25000, async () => await bots(a) > 0), 'left alone again, no bots came'); a.same(JSON.parse(node(a).rs).ph, 'lobby', 'the room once alone again');
      } } }, test: onlineTest },
    [MATCH]: { spec: { online: { ...ROOM, then: async (a, b, both) => {
      const ph = p => async () => (await a.eval(() => __ph.G.rs.ph)) === p && (await b.eval(() => __ph.G.rs.ph)) === p, soon = () => a.eval(() => { __ph.setRS({ ...__ph.G.rs, dur: 100 }); }), title = t => t.text('#endTitle'), sum = {}, turns = [];
      await a.press('#setRounds [data-v="3"]'); a.need(await both(3000, () => b.eval(() => document.querySelector('#setRounds [data-v="3"]').getAttribute('aria-pressed') === 'true')), 'the second player does not see the rounds the host picked'); await a.press('#lobbyReady'); await b.press('#lobbyReady');
      for (let i = 1; i < 4; i++) {
        a.need(await both(9000, ph('hide')), `round ${i} never began`); a.same(await a.eval(() => __ph.G.rs.rn), i, 'the round'); const ra = await a.eval(() => __ph.G.role); a.same(await b.eval(() => __ph.G.role), ra === 'hunter' ? 'prop' : 'hunter', 'the other’s role'); turns.push(ra); await soon(); a.need(await both(3000, ph('hunt')), 'the hunt did not begin'); await soon(); a.need(await both(3000, ph('end')), 'the time was up but the round went on'); await both(200);
        const pts = await a.eval(() => __ph.G.rs.res.pts), w = ra === 'hunter' ? b.uid : a.uid; a.same(pts[w], 200, 'points for the prop that was not found'); for (const u in pts) sum[u] = (sum[u] || 0) + pts[u]; for (const t of [a, b]) a.same(await t.eval(([x, y]) => [__ph.G.rs.sc[x], __ph.G.rs.sc[y]], [a.uid, b.uid]), [sum[a.uid], sum[b.uid]], `the points of both after round ${i}`); await soon();
      }
      a.check(turns[0] !== turns[1], 'the same player hunted in the first two rounds'); a.need(await both(9000, ph('over')), 'three rounds and the match goes on'); await both(200); const [x, y] = sum[a.uid] > sum[b.uid] ? [a, b] : [b, a]; a.same([sum[x.uid], sum[y.uid]], [400, 200], 'the points at the end'); a.check(await title(x) !== await title(y), 'both are told the same at the end: ' + await title(x)); a.same(await x.eval(() => document.querySelector('#endTable tr.me').textContent.match(/^\d/)[0]), '1', 'the place of the one with the most points');
      await soon(); a.need(await both(3000, ph('lobby')), 'after the match nobody is back in the lobby');
    } } }, test: onlineTest },
  },
  online: {
    ...ROOM,
    // both ready: one hides and the hunter's window sees what it became; the hunter's shots end the round in both
    then: async (a, b, both) => {
      await a.press('#lobbyReady'); await b.press('#lobbyReady'); const ph = p => async () => (await a.eval(() => __ph.G.rs.ph)) === p && (await b.eval(() => __ph.G.rs.ph)) === p; a.need(await both(9000, ph('hide')), 'both were ready but no match started');
      const ra = await a.eval(() => __ph.G.role); a.same([ra, await b.eval(() => __ph.G.role)].sort(), ['hunter', 'prop'], 'the two roles'); const [h, p] = ra === 'hunter' ? [a, b] : [b, a]; await both(300); const id = await become(p); await both(600); a.same(await h.eval(u => __ph.ents.get(u).form.id, p.uid), id, 'what the prop is in the hunter’s window');
      await a.eval(() => { __ph.setRS({ ...__ph.G.rs, dur: 100 }); }); a.need(await both(3000, ph('hunt')), 'the hunt did not begin in both windows'); await both(300);
      const at = await h.eval(() => { const m = __ph.me; return [m.pos.x + Math.sin(m.yaw) * 3, m.pos.y, m.pos.z + Math.cos(m.yaw) * 3]; }); await p.eval(at => { __ph.me.pos.set(...at); __ph.me.vel.set(0, 0, 0); }, at); await both(900);
      for (let i = 0; i < 25 && await a.eval(() => __ph.G.rs.ph) === 'hunt'; i++) { await h.eval(u => { const e = __ph.ents.get(u); __ph.aimAt(e.pos.x, e.pos.y + e.form.h / 2, e.pos.z); __ph.fire(); }, p.uid); await both(200); }
      a.need(await both(3000, ph('end')), 'the prop was shot but the round did not end in both windows'); for (const t of [a, b]) a.same(await t.eval(([h, p]) => [__ph.G.rs.res.win, __ph.G.rs.sc[h], Object.keys(__ph.G.rs.el)], [h.uid, p.uid]), ['hunters', 150, [p.uid]], 'who won, the hunter’s points and who was found');
    },
  },
  breaks: [
    { name: 'no bots come when you are alone', find: 'const FILL_WAIT=2;', put: 'const FILL_WAIT=1e9;', test: FILL },
    { name: 'the bots stay when a real player comes', find: 'if(G.fill&&Net.now()-o.ts<=LIVE_MS)fillEnd();', put: '', test: FILL },
    { name: 'a paused bot round leaves the lobby looking empty', find: 'if(!Net.refs||!document.hidden&&!(G.fill&&G.paused))return;', put: 'if(!document.hidden||!Net.refs)return;', test: FILL },
    { name: 'time goes by during a pause', find: 'const d=now()-pausedAt;G.rs.t0+=d;G.pingTimes', put: 'const d=0;G.rs.t0+=d;G.pingTimes', test: 'a pause costs no time' },
    { name: 'hits do no damage', find: 'hf[u]=Math.min(1,(hf[u]||0)+d*DMG/maxHpOf(u,rs));', put: '', test: 'shots find a prop by its health, and finding all of them wins' },
    { name: 'props run any way at all', find: 'const g=fleeSpot(e);', put: 'const g=planHide(e,e.pos,22);', test: 'a prop that is hit runs away from the hunter, not past' },
    { name: 'the penalty is always on', find: 'if(rs.set.pen>0){hf[by]=Math.min(1,(hf[by]||0)+dw*rs.set.pen/100)', put: 'if(true){hf[by]=Math.min(1,(hf[by]||0)+dw*3/100)', test: 'a wrong shot is free, unless the penalty is on' },
    { name: 'the rifle never runs dry', find: 'G.ammo--;', put: '', test: 'twenty-five shots, then a reload' },
    { name: 'the hunt never ends', find: "else if(t>=rs.t0+rs.dur)endRound(rs,'props');", put: '', test: 'props that last the time win' },
    { name: 'the hunters miss everything', find: 'function botShot(', put: 'function botShot(){}function botShotOld(', test: 'a hunter shoots a prop that runs about in front of it' },
    { name: 'the bots are always the same', find: 'const D=DIFF[G.diff],set={map:M', put: 'const D=DIFF[2],set={map:M', test: PICKED },
    { name: 'the map picked is forgotten', find: "store.set('pmap',G.pracMap);", put: '', test: PICKED },
    { name: 'a disguise can be changed at once', find: 'setForm(me,T.t);G.tfCd=TF_CD;', put: 'setForm(me,T.t);', test: LOOK },
    { name: 'a disguise turns with the view', find: 'else if(!G.lock){const want', put: 'else{const want', test: LOOK },
    { name: 'lining up turns the wrong way', find: 'if(best){const a=best.yaw,', put: 'if(best){const a=best.yaw+.5,', test: LOOK },
    { name: 'a hunter cannot run out of health', find: "if(hf[by]>=1&&!el[by])el[by]=['',Math.round(elapsed)]", put: '', test: BROKE },
    { name: 'the hunt goes on without a hunter', find: "else if(!h.length)endRound(rs,'props');", put: '', test: BROKE },
    { name: 'the last minute is like the rest', find: 's<dur-1;s+=10)out.push(s)', put: 's<dur-1;s+=p)out.push(s)', test: PINGS },
    { name: 'the pings run on during a pause', find: 'G.pingTimes=G.pingTimes.map(t=>t+d)', put: '', test: PINGS },
    { name: 'the same player hunts every time', find: '((hn[a]||0)-(hn[b]||0))||', put: '((hn[b]||0)-(hn[a]||0))||', test: MATCH },
    { name: 'only the last round counts', find: 'sc[u]=(sc[u]||0)+pts[u]', put: 'sc[u]=pts[u]', test: MATCH },
    { name: 'the match never ends', find: 'if(rs.rn<rs.set.rounds)setRS(newRound(rs,false));else', put: 'if(true)setRS(newRound(rs,false));else', test: MATCH },
    { name: 'the pause does not stop the clock', find: 'pausedAt=now();G.paused=true;', put: 'pausedAt=now();' },
    { name: 'the clock runs on behind the pause card', find: 'G.paused&&pausedAt?pausedAt:', put: '', test: 'the clock stands still behind the pause card' },
    { name: 'you never turn into anything', find: 'if(!tfCheck(me,T.t,T.yaw)){', put: 'if(true){', test: 'props that last the time win' },
    { name: 'the others are not told what you became', find: "if(G.mode==='online')Net.upd({d:T.t.id,h:r3(me.yaw)});", put: '', test: 'online' },
  ],
};
