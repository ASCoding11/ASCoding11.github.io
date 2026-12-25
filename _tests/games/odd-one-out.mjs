// Props vs Hunters
const walk = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
// turn to the nearest thing you could become that isn't what you are, and become it
// (the game's own check for room, tfCheck, changes you already when there is room: that is undone, so the click has to do it)
const become = async t => {
  const want = await t.eval(() => { const g = __ph, m = g.me, l = g.MAP.props.filter(p => p.t.elig && p.t !== m.form && p.y < 0.1).map(p => [Math.hypot(p.x - m.pos.x, p.z - m.pos.z), p]).sort((a, b) => a[0] - b[0]).slice(0, 40); for (const [d, p] of l) { if (d < 1) continue; g.aimAt(p.x, p.y + p.t.h / 2, p.z); const T = g.G.target; if (!T || T.t === m.form) continue; const was = [m.form, m.yaw, m.pos.clone()], ok = g.tfCheck(m, T.t, T.yaw); [m.form, m.yaw] = was; m.pos.copy(was[2]); if (ok) return T.t.id; } return null; });
  t.need(want, 'nothing near the start to turn into'); await t.run(34); if (t.touch) await t.press('#tMain'); else { await t.page.mouse.down(); await t.run(34); await t.page.mouse.up(); await t.run(50); } return want;
};
const hunt = async t => { await t.press('#pracHunt'); await t.run(400); await t.key('Enter'); await t.needs(() => __ph.G.rs.ph === 'hunt' && __ph.G.role === 'hunter', 2000, 'the hunt did not begin'); await t.run(300); };
// this bot in the open, on a side where nothing is in the way, with the sights on it
const front = async (t, id) => t.need(await t.eval(id => {
  const g = __ph, m = g.me, e = g.ents.get(id); e.bot.state = 'hide'; e.bot.path = null; e.vel.set(0, 0, 0);
  for (let k = 0; k < 32; k++) { const a = k * 0.785, d = k < 8 ? 3 : k < 16 ? 4.5 : k < 24 ? 6 : 8; e.pos.set(m.pos.x + Math.sin(a) * d, m.pos.y, m.pos.z + Math.cos(a) * d); e.root.position.copy(e.pos); g.scene.updateMatrixWorld(); g.aimAt(e.pos.x, e.pos.y + e.form.h / 2, e.pos.z); const r = g.camRay(0), h = g.rayWorld(r.o, r.d, 140, { skip: m }); if (h && h.ent === e) return true; }
  return false;
}, id), 'no free line from the hunter to ' + id);
const fire = async (t, ms) => { await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); await t.run(50); };
const late = (t, s) => t.eval(s => { __ph.G.rs.t0 -= s * 1000; }, s), ended = () => !document.querySelector('#end').hidden;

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
  },
  online: {
    join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __ph.G.mode === 'online' && __ph.Net.refs && __ph.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + [...__ph.Net.others.keys()].filter(k => __ph.Net.live(k)).length,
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
    { name: 'time goes by during a pause', find: 'const d=now()-pausedAt;G.rs.t0+=d;G.pingTimes', put: 'const d=0;G.rs.t0+=d;G.pingTimes', test: 'a pause costs no time' },
    { name: 'hits do no damage', find: 'hf[u]=Math.min(1,(hf[u]||0)+d*DMG/maxHpOf(u,rs));', put: '', test: 'shots find a prop by its health, and finding all of them wins' },
    { name: 'the penalty is always on', find: 'if(rs.set.pen>0){hf[by]=Math.min(1,(hf[by]||0)+dw*rs.set.pen/100)', put: 'if(true){hf[by]=Math.min(1,(hf[by]||0)+dw*3/100)', test: 'a wrong shot is free, unless the penalty is on' },
    { name: 'the rifle never runs dry', find: 'G.ammo--;', put: '', test: 'twenty-five shots, then a reload' },
    { name: 'the hunt never ends', find: "else if(t>=rs.t0+rs.dur)endRound(rs,'props');", put: '', test: 'props that last the time win' },
    { name: 'the hunters miss everything', find: 'function botShot(', put: 'function botShot(){}function botShotOld(', test: 'a hunter shoots a prop that runs about in front of it' },
    { name: 'the pause does not stop the clock', find: 'pausedAt=now();G.paused=true;', put: 'pausedAt=now();' },
    { name: 'the clock runs on behind the pause card', find: 'G.paused&&pausedAt?pausedAt:', put: '', test: 'the clock stands still behind the pause card' },
    { name: 'you never turn into anything', find: 'if(!tfCheck(me,T.t,T.yaw)){', put: 'if(true){', test: 'props that last the time win' },
    { name: 'the others are not told what you became', find: "if(G.mode==='online')Net.upd({d:T.t.id,h:r3(me.yaw)});", put: '', test: 'online' },
  ],
};
