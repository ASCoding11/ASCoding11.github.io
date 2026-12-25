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
// aim at his head (or so many metres up him), and one round
const shot = async (t, up = 1.66) => { await t.eval(up => { const P = MO.player, s = MO.enemies.list.find(q => q.net && q.alive); if (!s) return; const dx = s.x - P.pos.x, dz = s.z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(s.y + up - P.pos.y - P.eye, Math.hypot(dx, dz)); }, up); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(600); };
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
      // (at the chest: rounds stray a little, by chance)
      const fell = async n => { for (let i = 0; i < 14 && await t.eval(n => MO.mp.me.k < n, n); i++) await shot(t, 1.3); }; await fell(1); t.same(await score(t), ['You 1', '0 Them'], 'the score after the first man down'); t.check(await t.eval(() => /^You got /.test(document.querySelector('#h-msg').textContent)), 'nothing says whom you got');
      await t.eval(() => { MO.mp._.sc()[MO.mp.me.tm] = MO.mp._.round().lim - 1; }); await t.needs(() => MO.enemies.list.some(s => s.net && s.alive), 6000, 'he never came back in'); await t.run(4000); await fell(2); await t.needs(() => MO.mp.state === 'over', 8000, 'the limit is reached and the match goes on'); await t.run(400);
      t.same([await t.text('#mp-oh'), await t.eval(() => { const r = JSON.parse(localStorage.getItem('ironveil:mprecord')); return [r.m, r.w, r.k, r.d]; })], ['Victory', [1, 1, 2, 0]], 'the last screen, and matches, wins, men down and falls in your record');
    },
    'when they bring you down it is their point, and you are back whole at your own end': async t => {
      await duel(t); await t.run(3000); const hit = d => t.eval(d => { const b = MO.mp.bots.list[0]; MO.mp._.botGotMe(b.uid, d, 'smg', b.x, b.z); return MO.player.hp; }, d); t.same(await hit(30), 70, 'your health after a hit of 30'); await hit(80); await t.run(300);
      t.same([await t.eval(() => MO.player.alive), await score(t), await t.seen('#mp-dead')], [false, ['You 0', '1 Them'], true], 'down, their point, and the wait on the screen'); await t.run(3000);
      t.same(await t.eval(() => { const P = MO.player, V = MO.mp._, own = V.SP[V.endOf(MO.mp.me.tm)].concat(V.NEAR[V.endOf(MO.mp.me.tm)]); return [P.alive, P.hp, own.some(q => Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 3)]; }), [true, 100, true], 'back in, health, at your own end'); t.same(await hit(50), 100, 'your health after a hit in the first moment back');
    },
    'the higher side wins when the time is up': async t => {
      await duel(t); await t.eval(() => { const V = MO.mp._; V.sc()[MO.mp.me.tm] = 2; V.sc()[1 - MO.mp.me.tm] = 5; V.round().t0 = Date.now() - (V.TV.time - 2.6) * 1000; }); await t.run(1000); t.same(await t.text('#h-clock'), '0:02', 'the clock with two seconds left'); await t.needs(() => MO.mp.state === 'over', 9000, 'the time is up and the match goes on'); await t.run(400); t.same(await t.text('#mp-oh'), 'Defeat', 'the last screen');
    },
    'in Strongpoints a place you stand in becomes yours and pays': async t => {
      await duel(t, () => t.press('#mp-mode')); t.same(await t.eval(() => MO.mp.hold.pts.map(p => p.o)), [-1, -1, -1], 'whose the three places are at the start');
      await t.eval(() => { const p = MO.mp.hold.pts[0], b = MO.mp.bots.list[0]; window.__pin = setInterval(() => { MO.player.pos.x = p.x; MO.player.pos.z = p.z; MO.player.vel.set(0, 0, 0); b.x = p.x + 40; }, 16); }); await t.run(8000);
      const [own, sc] = await t.eval(() => [MO.mp.hold.pts.map(p => p.o === MO.mp.me.tm), MO.mp._.sc()[MO.mp.me.tm]]); t.same(own, [true, false, false], 'the places that are yours after eight seconds in the first'); await t.run(8000); const now = await t.eval(() => MO.mp._.sc()[MO.mp.me.tm]); t.same(now - sc, 2, 'points for eight seconds of holding one place');
    },
    'in Strongpoints one of theirs in the ring stops you taking it, and a place they hold pays them until you take it back': async t => {
      await duel(t, () => t.press('#mp-mode')); await t.eval(() => { window.__in = [true, true]; window.__pin = setInterval(() => { const p = MO.mp.hold.pts[0], P = MO.player, b = MO.mp.bots.list[0], [me, he] = __in; P.pos.x = p.x + (me ? 0 : 40); P.pos.z = p.z; P.vel.set(0, 0, 0); b.x = p.x + (he ? 3 : -40); b.z = p.z; b.y = 0; }, 16); });
      const who = l => t.eval(l => { __in = l; }, l), now = () => t.eval(() => [MO.mp.hold.pts.map(p => (p.o < 0 ? '' : p.o === MO.mp.me.tm ? 'yours' : 'theirs')), [MO.mp._.sc()[MO.mp.me.tm], MO.mp._.sc()[1 - MO.mp.me.tm]]]); await t.run(9000); t.same(await now(), [['', '', ''], [0, 0]], 'whose the places are, and the points, after nine seconds with both of you in the first');
      await who([false, true]); await t.run(9000); const a = await now(); t.same(a[0], ['theirs', '', ''], 'whose they are after nine seconds of his alone'); await t.run(8000); const b = await now(); t.same([b[1][0], b[1][1] - a[1][1], await score(t)], [0, 2, ['You 0', b[1][1] + ' Them']], 'your points, theirs for eight more seconds, and the score on the screen');
      await who([true, false]); await t.run(16000); t.same((await now())[0], ['yours', '', ''], 'whose they are after sixteen seconds of yours alone');
    },
    'the size, the bots and the rifle you pick in the room are the match you get, and stay picked after the page is opened again': async t => {
      await room(t, 'rules'); for (const b of ['#mp-sz2', '#mp-bt3', '#mp-r2']) await t.press(b); await t.run(200); const says = await t.text('#mp-size-l'); await t.press('#mp-start'); await t.needs(inMatch, 5000, 'the match never began'); await t.needs(() => MO.mp.bots.list.length > 2, 6000, 'the bots never came in'); await t.key('2', 60); await t.run(1500);
      const m = await t.eval(() => ({ mates: MO.mp.bots.list.filter(b => b.tm === MO.mp.me.tm).length, foes: MO.mp.bots.list.filter(b => b.tm !== MO.mp.me.tm).length, scope: MO.weapon.scope > 0, lim: document.querySelector('#mp-score i').textContent })); t.same([m.mates, m.foes, m.scope], [1, 2, true], 'bots on your side and on theirs, and a scope on your second gun'); t.check(new RegExp('\\b' + m.lim + '\\b').test(says), `the room said “${says}”, and the match goes to ${m.lim}`);
      await t.load(true); await room(t, 'rules two'); await t.run(300); t.same(await t.eval(() => ['mp-sz1', 'mp-sz2', 'mp-sz3', 'mp-sz4', 'mp-bt0', 'mp-bt1', 'mp-bt2', 'mp-bt3', 'mp-r1', 'mp-r2'].filter(i => document.getElementById(i).classList.contains('sel'))), ['mp-sz2', 'mp-bt3', 'mp-r2'], 'what is picked in the next room');
    },
    'one round to the chest from the scoped rifle brings a man down, and one in the leg does not': async t => {
      await duel(t, () => t.press('#mp-r2')); t.need(await stand(t), 'no open ground to fight on'); await t.page.mouse.move(683, 384); await t.run(4000); await t.key('2', 60); await t.run(1500); await t.page.mouse.down({ button: 'right' }); await t.run(1200); const men = () => t.eval(() => [MO.mp.me.k, Math.round(MO.mp.bots.list[0].hp)]);
      t.same(await men(), [0, 100], 'men down and his health at the start'); await shot(t, 0.45); const leg = await men(); t.check(leg[0] === 0 && leg[1] > 0 && leg[1] < 40, 'men down and his health after a round in the leg: ' + leg); await t.eval(() => { MO.mp.bots.list[0].hp = 100; }); await t.run(2000); await shot(t, 1.25); t.same((await men())[0], 1, 'men down after a round to the chest of a whole man'); await t.page.mouse.up({ button: 'right' });
    },
    'a match that ends level is a draw: one more in your record, and none more won': async t => {
      await duel(t); await t.run(3000); await t.eval(() => { const b = MO.mp.bots.list[0]; MO.mp._.botGotMe(b.uid, 60, 'smg', b.x, b.z); MO.mp._.botGotMe(b.uid, 60, 'smg', b.x, b.z); }); await t.run(3000); t.same(await score(t), ['You 0', '1 Them'], 'the score after you went down'); await t.eval(() => { const V = MO.mp._; V.sc()[MO.mp.me.tm] = V.sc()[1 - MO.mp.me.tm]; V.round().t0 -= (V.TV.time - 30) * 1000; });
      await t.needs(() => MO.mp.state === 'over', 40000, 'the time is up and the match goes on'); await t.run(400); t.same([await t.text('#mp-oh'), await t.eval(() => { const r = JSON.parse(localStorage.getItem('ironveil:mprecord')); return [r.m, r.w, r.k, r.d]; })], ['Draw', [1, 0, 0, 1]], 'the last screen, and matches, wins, men down and falls in your record');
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
    { name: 'a ring with both sides in it is taken all the same', file: JS + 'hold.js', find: 'if (a && b) continue;', put: '', test: 'in Strongpoints one of theirs in the ring stops you taking it, and a place they hold pays them until you take it back' },
    { name: 'a place they hold stays theirs', file: JS + 'hold.js', find: 'if (p.o === 0 && p.c >= 0 || p.o === 1 && p.c <= 0) p.o = -1; if (p.c <= -0.999)', put: 'if (p.o >= 0) continue; if (p.c <= -0.999)', test: 'in Strongpoints one of theirs in the ring stops you taking it, and a place they hold pays them until you take it back' },
    { name: 'the size of the match is not kept', file: JS + 'mp.js', find: "store('size', String(i));", put: '', test: 'the size, the bots and the rifle you pick in the room are the match you get, and stay picked after the page is opened again' },
    { name: 'you always carry the plain rifle', file: JS + 'mp.js', find: 'MO.weapon.reset([0, scoped ? 2 : 1]);', put: 'MO.weapon.reset([0, 1]);', test: 'the size, the bots and the rifle you pick in the room are the match you get, and stay picked after the page is opened again' },
    { name: 'a leg is as good as the chest', file: JS + 'mp.js', find: "if (sc && !head && zone !== 'chest' && zone !== 'gut') dmg = Math.min(dmg, TV.limb);", put: '', test: 'one round to the chest from the scoped rifle brings a man down, and one in the leg does not' },
    { name: 'the scoped rifle hits no harder than the plain one', file: JS + 'mp.js', find: 'dmg = Math.min(dmg, TV.limb);', put: 'dmg = Math.min(dmg, TV.limb); if (sc) dmg = Math.min(dmg, 85);', test: 'one round to the chest from the scoped rifle brings a man down, and one in the leg does not' },
    { name: 'a draw is won', file: JS + 'mp.js', find: 'won: sc[me.tm] > sc[1 - me.tm],', put: 'won: sc[me.tm] >= sc[1 - me.tm],', test: 'a match that ends level is a draw: one more in your record, and none more won' },
    { name: 'a hit is not told to the one who is hit', file: JS + 'mp.js', find: "Net.ev({ k: 'h', r: round.id, to: this.net.uid,", put: "Net.ev({ k: 'x', r: round.id, to: this.net.uid,", test: 'online' },
  ],
};
