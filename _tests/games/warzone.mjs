// WWII Frontline: Warzone (preview): the page is ironveil's, opened as this game
const JS = '../ironveil/js/';
const room = async (t, code) => { if (await t.seen('#b-accept')) await t.press('#b-accept'); await t.page.fill('#mp-name', t.uid.slice(0, 8)); await t.page.fill('#mp-code', code); await t.press('#mp-go'); await t.needs(() => MO.mp.state === 'lobby', 12000, 'could not get into a room'); };
const inMatch = () => MO.mp.state === 'match' && MO.mission.state === 'play' && MO.player.alive;
// one against one computer soldier, who stands still in the open twelve metres off; `more` runs in the lobby
const duel = async (t, more) => {
  await room(t, 'rules'); await t.press('#mp-sz1'); await t.press('#mp-bt1'); if (more) await more(); await t.press('#mp-start'); await t.needs(inMatch, 5000, 'the match never began'); await t.needs(() => MO.enemies.list.some(s => s.net && s.net.bot && s.alive), 6000, 'the other side never came in'); await t.eval(() => { MO.mp.bots.hold = true; });
};
const stand = t => t.eval(() => { const F = MO.phys; for (let z = -40; z < 40; z += 3) for (let x = -40; x < 40; x += 3) if ([0, -4, -8, -12].every(d => F.walkable(x, z + d) && F.floor(x, 0, z + d, 0.2) === 0) && F.los(x, 1.66, z, x, 1.6, z - 12) && F.los(x, 1.66, z, x, 0.5, z - 12)) {
  window.__pin = setInterval(() => { const P = MO.player, b = MO.mp.bots.list[0]; if (P.alive) { P.pos.set(x, 0, z); P.vel.set(0, 0, 0); } MO.mp.bots.hold = !!b && b.up; if (b && b.up) { b.x = x; b.z = z - 12; b.y = 0; b.yaw = Math.PI; b.safeT = 0; } }, 16); return true; } return false; });
// aim at his head, and one round
const shot = async t => { await t.eval(() => { const P = MO.player, s = MO.enemies.list.find(q => q.net && q.alive); if (!s) return; const dx = s.x - P.pos.x, dz = s.z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(s.y + 1.66 - P.pos.y - P.eye, Math.hypot(dx, dz)); }); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(600); };
const score = t => t.eval(() => [document.querySelector('#mp-score .f').textContent, document.querySelector('#mp-score .e').textContent]);

export default {
  flags: { 'ironveil:preview': '1' }, limit: 300,
  ready: () => window.__ready === true && ['note', 'title'].includes(MO.screen),
  start: async t => { await room(t, 'shared'); await t.fits('the room'); await t.press('#mp-start'); await t.needs(inMatch, 5000, 'the match never began'); await t.eval(() => { MO.player.damage = () => {}; }); },
  playing: () => MO.mp.state === 'match' && MO.mission.state === 'play' && !MO.mp.menu && !document.querySelector('#mp-over').classList.contains('on'),
  now: () => { const b = MO.mp.bots.list.map(q => +(q.x + q.z).toFixed(2)); return [+MO.mission.time.toFixed(2), +MO.time.toFixed(2), +MO.player.pos.x.toFixed(2), +MO.player.pos.z.toFixed(2), ...b]; },
  play: async t => {
    if (t.touch) { await t.drag(90, 480, 90, 420, 900); await t.drag(290, 380, 330, 380, 300); await t.press('#t-fire'); await t.press('#t-reload'); }
    else { await t.key('w', 900); await t.page.mouse.move(700, 384); await t.run(100); await t.page.mouse.move(760, 384); await t.page.mouse.down(); await t.run(80); await t.page.mouse.up(); await t.key('r', 60); await t.key('d', 400); }
  },
  // (nobody can stop a match for the others: the menu lies over it)
  pause: t => (t.touch ? t.press('#t-pause') : t.key('Escape')), paused: () => MO.screen === 'pause' && MO.mp.menu, runsOn: true, resume: t => t.press('#b-resume'),
  more: t => (t.touch ? t.drag(90, 480, 90, 420, 600) : t.key('w', 600)),
  restart: async t => { await t.eval(() => { MO.mp._.sc()[MO.mp.me.tm] = MO.mp._.round().lim; }); await t.needs(() => MO.mp.state === 'over', 8000, 'your side is at the limit and the match goes on'); await t.fits('the last screen'); await t.run(400); await t.press('#mp-again'); await t.run(900); },
  fresh: () => MO.mp._.sc().join() === '0,0' && MO.mp.me.k === 0 && MO.mp.me.d === 0,
  toSave: async t => { await (t.touch ? t.press('#t-pause') : t.key('Escape')); await t.press('#b-quit'); await t.needs(() => MO.mp.state === 'lobby', 3000, 'Quit does not lead back to the room'); await t.press('#mp-r2'); await t.press('#mp-leave'); await t.page.fill('#mp-name', 'Wren'); await t.page.fill('#mp-code', 'other'); await t.press('#mp-go'); await t.needs(() => MO.mp.state === 'lobby', 12000, 'could not get into another room'); await t.press('#mp-leave'); },
  saves: ['ironveil:mpname', 'ironveil:mprifle'], saved: () => [document.querySelector('#mp-name').value, localStorage.getItem('ironveil:mprifle')],

  rules: {
    'a man you bring down is a point for your side, and the last one wins the match and goes in your record': async t => {
      await duel(t); t.need(await stand(t), 'no open ground to fight on'); await t.page.mouse.move(683, 384); await t.run(4000); await t.key('2', 60); await t.run(1200); t.same(await score(t), ['You 0', '0 Them'], 'the score at the start');
      const fell = async n => { for (let i = 0; i < 6 && await t.eval(n => MO.mp.me.k < n, n); i++) await shot(t); }; await fell(1); t.same(await score(t), ['You 1', '0 Them'], 'the score after the first man down'); t.check(await t.eval(() => /^You got /.test(document.querySelector('#h-msg').textContent)), 'nothing says whom you got');
      await t.eval(() => { MO.mp._.sc()[MO.mp.me.tm] = MO.mp._.round().lim - 1; }); await t.needs(() => MO.enemies.list.some(s => s.net && s.alive), 6000, 'he never came back in'); await t.run(4000); await fell(2); await t.needs(() => MO.mp.state === 'over', 8000, 'the limit is reached and the match goes on'); await t.run(400);
      t.same([await t.text('#mp-oh'), await t.eval(() => { const r = JSON.parse(localStorage.getItem('ironveil:mprecord')); return [r.m, r.w, r.k, r.d]; })], ['Victory', [1, 1, 2, 0]], 'the last screen, and matches, wins, men down and falls in your record');
    },
    'when they bring you down it is their point, and you are back whole at your own end': async t => {
      await duel(t); await t.run(3000); const hit = d => t.eval(d => { const b = MO.mp.bots.list[0]; MO.mp._.botGotMe(b.uid, d, 'smg', b.x, b.z); return MO.player.hp; }, d); t.same(await hit(30), 70, 'your health after a hit of 30'); await hit(80); await t.run(300);
      t.same([await t.eval(() => MO.player.alive), await score(t), await t.seen('#mp-dead')], [false, ['You 0', '1 Them'], true], 'down, their point, and the wait on the screen'); await t.run(3000);
      t.same(await t.eval(() => { const P = MO.player, V = MO.mp._, own = V.SP[V.endOf(MO.mp.me.tm)].concat(V.NEAR[V.endOf(MO.mp.me.tm)]); return [P.alive, P.hp, own.some(q => Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 3)]; }), [true, 100, true], 'back in, health, at your own end'); t.same(await hit(50), 100, 'your health after a hit in the first moment back');
    },
    'the higher side wins when the time is up': async t => {
      await duel(t); await t.eval(() => { const V = MO.mp._; V.sc()[MO.mp.me.tm] = 2; V.sc()[1 - MO.mp.me.tm] = 5; V.round().t0 -= (V.TV.time - 3) * 1000; }); await t.run(1000); t.same(await t.text('#h-clock'), '0:02', 'the clock with two seconds left'); await t.needs(() => MO.mp.state === 'over', 9000, 'the time is up and the match goes on'); await t.run(400); t.same(await t.text('#mp-oh'), 'Defeat', 'the last screen');
    },
    'in Strongpoints a place you stand in becomes yours and pays': async t => {
      await duel(t, () => t.press('#mp-mode')); t.same(await t.eval(() => MO.mp.hold.pts.map(p => p.o)), [-1, -1, -1], 'whose the three places are at the start');
      await t.eval(() => { const p = MO.mp.hold.pts[0], b = MO.mp.bots.list[0]; window.__pin = setInterval(() => { MO.player.pos.x = p.x; MO.player.pos.z = p.z; MO.player.vel.set(0, 0, 0); b.x = p.x + 40; }, 16); }); await t.run(8000);
      const [own, sc] = await t.eval(() => [MO.mp.hold.pts.map(p => p.o === MO.mp.me.tm), MO.mp._.sc()[MO.mp.me.tm]]); t.same(own, [true, false, false], 'the places that are yours after eight seconds in the first'); await t.run(8000); const now = await t.eval(() => MO.mp._.sc()[MO.mp.me.tm]); t.same(now - sc, 2, 'points for eight seconds of holding one place');
    },
  },
  online: {
    join: (t, code) => room(t, code),
    players: () => 1 + [...MO.mp._.others.values()].filter(o => MO.mp.net.here(o)).length,
    then: async (a, b, both) => {
      await a.press('#mp-bt0'); await b.press('#mp-swap'); await both(1200);      // (a friend starts beside you, against the computer)
      a.same([await a.eval(() => MO.mp.me.tm), await b.eval(() => MO.mp.me.tm), await b.seen('#mp-start')], [0, 1, false], 'the sides of the two, and Start for the second'); await a.press('#mp-start');
      a.need(await both(9000, async () => await a.eval(() => MO.enemies.list.some(s => s.net && s.alive)) && await b.eval(() => MO.enemies.list.some(s => s.net && s.alive))), 'the match did not begin with each seeing the other');
      const put = (t, z, yaw) => t.eval(([z, yaw]) => { window.__pin = setInterval(() => { const P = MO.player; if (P.alive) { P.pos.set(__at[0], 0, __at[1] + z); P.vel.set(0, 0, 0); P.yaw = yaw; } }, 16); }, [z, yaw]);
      const at = await a.eval(() => { const F = MO.phys; for (let z = -40; z < 40; z += 3) for (let x = -40; x < 40; x += 3) if ([0, -3, -6, -9].every(d => F.walkable(x, z + d) && F.floor(x, 0, z + d, 0.2) === 0) && F.los(x, 1.66, z, x, 0.5, z - 9)) return [x, z]; return null; }); a.need(at, 'no open ground');
      for (const t of [a, b]) await t.eval(at => { window.__at = at; }, at); await a.page.mouse.move(683, 384); await put(a, 0, 0); await put(b, -9, Math.PI); await both(4000); await a.eval(() => clearInterval(__pin));
      // at the chest: at the top of the head the kick carried most of each burst over it, and whether six bursts were enough was luck
      await b.eval(() => clearInterval(__pin)); for (let i = 0; i < 6 && await b.eval(() => MO.mp.me.d === 0); i++) { await a.eval(() => { const P = MO.player, s = MO.enemies.list.find(q => q.net && q.alive); if (!s) return; const dx = s.x - P.pos.x, dz = s.z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(s.y + 1.2 - P.pos.y - P.eye, Math.hypot(dx, dz)); }); await a.page.mouse.down(); await both(300); await a.page.mouse.up(); await both(500); }
      a.same([await a.eval(() => [MO.mp.me.k, MO.mp._.sc()]), await b.eval(() => [MO.mp.me.d, MO.mp._.sc()])], [[1, [1, 0]], [1, [1, 0]]], 'one brings the other down: kills, falls and the score in both windows');
    },
  },
  breaks: [
    { name: 'Start does nothing', file: JS + 'mp.js', find: "on('mp-start', start);", put: '' },
    { name: 'your name is not kept', file: JS + 'mp.js', find: "me.name = nm; store('name', nm);", put: 'me.name = nm;' },
    { name: 'a man down is no point', file: JS + 'mp.js', find: 'if (!round.md && (t === 0 || t === 1)) sc[t]++;', put: '', test: 'a man you bring down is a point for your side, and the last one wins the match and goes in your record' },
    { name: 'you never come back', file: JS + 'mp.js', find: 'if (respawnT <= 0) comeIn();', put: '', test: 'when they bring you down it is their point, and you are back whole at your own end' },
    { name: 'the clock ends nothing', file: JS + 'mp.js', find: 'if (lasts() - (Net.now() - round.t0) / 1000 > 0 && sc[0]', put: 'if (sc[0]', test: 'the higher side wins when the time is up' },
    { name: 'a place left alone by them is not taken', file: JS + 'mp.js', find: 'take: 7, more: 0.4,', put: 'take: 700, more: 0.4,', test: 'in Strongpoints a place you stand in becomes yours and pays' },
    { name: 'a hit is not told to the one who is hit', file: JS + 'mp.js', find: "Net.ev({ k: 'h', r: round.id, to: this.net.uid,", put: "Net.ev({ k: 'x', r: round.id, to: this.net.uid,", test: 'online' },
  ],
};
