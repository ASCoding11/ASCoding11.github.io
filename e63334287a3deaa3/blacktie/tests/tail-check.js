/*
 * Agent 00X, mission 4, Forty Paces (js/tail.js): `node e63334287a3deaa3/blacktie/tests/tail-check.js [part]`.
 *   case, door   somebody at the controls (tail-bot.js) plays it from the start to each of its two endings. TRIES=10 for more, FPS=30 for a slower machine
 *   careless     one who runs at him, one who stands still, one who walks away, and one who loses him and picks up the trail: each ends, with a reason
 *   beats        the seven things between the arch and the cathedral (tailbeats.js): each done wrong by itself, and it is still won; each costs what it
 *                should; their clocks agree at 60, 30 and 15 frames a second; a checkpoint keeps them
 *   missed       a choice left open by losing him still counts once he is found again (unseeded: far behind after that, the bot now and then loses him
 *                once more by itself further on, `all`, which is no fault)
 *   wary         mistakes add up: two and then right wins, three loses and says why in both languages, a retry comes back at one and can be won from every
 *                checkpoint, and somebody who is always wrong never finishes, however often they try; one slip is paid for once; four on Easy; by the clock
 *   rate         the meter, the time out of sight and the listening come to the same numbers at 60, 30 and 15 frames a second
 *   who          the courier is told from the others by shape alone; a wrong pick says why and costs only the goal
 *   keep         what a checkpoint, a retry and a reload remember; a damaged or older one still loads
 *   end          noticed, shot at, taken down: what each does; nothing of the mission is left behind in the next
 *   lines        every line has Spanish; every hint names the right button
 *   camera       on an upright phone a man 12, 20 or 30 m ahead in line with the view is clear of the agent's own back; sideways, on a computer and in every
 *                other mission the camera is where it was; the same at 60, 30 and 15 frames a second; not through walls; aiming and first person as before
 *   fit          the meter, the hint and the radio on four screens in both languages; the missions in the list
 * SHOTS=<folder> keeps pictures.
 */
const { ok, page, run } = require('./lib'), fs = require('fs'), path = require('path');
const BOT = fs.readFileSync(path.join(__dirname, 'tail-bot.js'), 'utf8'), SRC = fs.readFileSync(path.join(__dirname, '../js/tail.js'), 'utf8');
const TRIES = +process.env.TRIES || 1, FPS = +process.env.FPS || 60, SHOTS = process.env.SHOTS;
const open = async (b, o) => { const p = await page(b, o); await p.evaluate(BOT); await p.evaluate(() => { RP._noDraw = true; const t = __RP__; t.start('tail'); t.step(2); const a = RP.Cam.yaw; t.look(50, 0); t.step(1); BOT.k = (a - RP.Cam.yaw) / 50; }); return p; };
const play = (p, o) => p.evaluate(o => BOT.run(o), o), short = r => JSON.stringify({ won: r.won, end: r.end, time: r.time, noticed: r.n, lost: r.lost, mistakes: [r.w, r.most], steps: r.step.map(s => s[0] + '@' + s[1]).join(' '), notes: r.notes, beats: Object.entries(r.beats || {}).map(([k, w]) => k + ' ' + w.from + '-' + w.to + ':' + w.v).join(', '), result: r.result.slice(0, 160) });
// (a try can go wrong, as a person's can: the mission forgives, so it is won from its last checkpoint)
const ending = end => async b => {
  const p = await open(b); let won = 0, first = 0;
  for (let n = 0; n < TRIES; n++) {
    let r = await play(p, { end, fps: FPS, cut: n % 2 === 1 }), more = 0; console.log(end, n + 1, short(r)); if (r.won) first++;
    while (!r.won && more < 3) { more++; await p.evaluate(() => document.getElementById('resRetry').click()); r = await play(p, { end, fps: FPS, cut: n % 2 === 1, cont: true }); console.log('  again', short(r)); }
    if (r.won && r.end === end) won++; ok(r.over, end + ': it ends', r);
  }
  console.log(end + ': ' + first + ' of ' + TRIES + ' at the first go, ' + won + ' with a retry from a checkpoint'); ok(won === TRIES, end + ': won every time, with a checkpoint or two', won);
};
run({
  case: ending('case'), door: ending('door'),
  async careless(b) {
    const p = await open(b), o = {};
    for (const mode of ['rush', 'still', 'away']) { const r = o[mode] = await play(p, { mode, fps: 30, max: 600 }); console.log(mode, short(r)); ok(r.over && !r.won, mode + ': over, and lost', r.result); }
    ok(/Cover blown/i.test(o.rush.result) && o.rush.n === 3, 'running at him: noticed twice, blown the third time', o.rush.result); ok(/You lost him/i.test(o.still.result) && /marker/.test(o.still.result), 'standing still: told what to do about it', o.still.result);
    const r = await play(p, { mode: 'loses', fps: 30 }); console.log('loses', short(r)); ok(r.lost >= 1 && r.back && r.back < 120, 'lost him, asked, and had him again in about a minute', r.back); ok(r.over && r.at > 1, 'and went on with the mission', r.at);
  },
  async beats(b) {
    const p = await open(b), ids = await p.evaluate(() => RP.TailBeats.IDS);
    for (const id of ids) {   // any one of them wrong, and the rest right: one mistake, and it is won
      const r = await play(p, { end: 'case', wrong: [id], fps: 30 }); console.log('wrong at', id, short(r)); ok(r.beats[id] && r.beats[id].v === -1 && r.beats[id].up === 1, id + ' can go wrong, and counts', [r.beats, r.most]); ok(r.won, 'and it is still won', r.result);
      if (id === 'hail') ok(r.beats.walk && r.beats.walk.v === 1, 'a caller ignored still leaves time for the walkers', r.beats);
    }
    const r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, M = RP.M, TB = RP.TailBeats, AT = RP.Tail.AT, out = {};
      const at = (e, x, z) => { e.pos.set(x, RP.W.ground(x, z, RP.W.terrainH(x, z) + 1.4).y, z); };
      // one beat by itself: he stands at (x, z) on his way to i, you stand at me; seconds until f says so
      const go = (fps, id, i, him, me, f, o) => {
        o = o || {}; RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = null; Math.random = M.rng(5); t.move(0, 0); t.start('tail', o.step || 3); const m = G.mission, tl = m.tl, P = G.player; tl.safe = 1e9; TB.IDS.forEach(k => { tl.bt[k] = k === id ? null : 1; }); tl.sheet = null;
        tl.him.i = i; tl.him.mode = o.mode || 'walk'; tl.him.brain = () => { at(tl.him, him[0], him[1]); }; at(tl.him, him[0], him[1]); at(P, me[0], me[1]); if (o.pre) o.pre(tl, P); let n = 0; while (n < fps * 60 && !f(tl, m)) { tl.out = 0; tl.cold = null; if (o.each) o.each(tl, P); t.step(1, 1 / fps); n++; }
        return [+(n / fps).toFixed(3), tl.bt[id], +tl.meter.toFixed(3)];
      };
      const over = id => tl => tl.bt[id] !== null && tl.bt[id] !== 0;
      for (const fps of [60, 30, 15]) out[fps] = {
        paper: go(fps, 'paper', AT.fountain + 1, [0, -25], [-10, 2], over('paper'), { step: 2 }), shade: go(fps, 'shade', AT.stair, [-8, -76], [-4, -50], over('shade')),
        passed: go(fps, 'shade', AT.stair, [-8, -76], [-8.4, -53.6], over('shade'), { pre: (tl, P) => { at(tl.shade, -8.4, -46); } }), taken: go(fps, 'door', AT.stair + 1, [5, -90], [TB.TAKEN.x, TB.TAKEN.z], tl => tl.cross, {}),
        beside: go(fps, 'walk', AT.crest, [44, -44.5], [44, -39.6], over('walk'), { pre: (tl, P) => { P.stealth = false; }, each: (tl, P) => { if (tl.strolling) at(P, (tl.pair[0].pos.x + tl.pair[1].pos.x) / 2 - 0.9, (tl.pair[0].pos.z + tl.pair[1].pos.z) / 2); } }),
        other: go(fps, 'walk', AT.crest, [44, -44.5], [30, -48.8], over('walk')),
        hail: go(fps, 'hail', AT.crest, [44, -43], [31, -53], over('hail')), door: go(fps, 'walk', AT.crest, [30, -60], [31, 16], tl => { if (tl.enter == null) tl.enter = 0; tl.enter += 1 / fps; return TB.door(G.mission, tl.aud, tl.enter, 1 / fps) === 'in'; }, { pre: tl => { tl.aud.brain = () => {}; at(tl.aud, 36.3, 10.7); } }) };
      go(30, 'paper', AT.fountain + 1, [0, -25], [-5.1, -13.6], over('paper'), { step: 2, each: () => { if (RP.Run.interact) RP.Run.interact.fn(); } }); t.step(5); out.mark = !RP.G.objPos && !G.mission.tl.sheet.parent && G.mission.tl.list;
      go(30, 'twin', AT.stall, [1.2, -34.6], [3, -20], tl => tl.bt.twin === 0, { step: 1, mode: 'stop' }); { const m = G.mission, o = () => document.querySelector('#objective b').textContent; const a = o(); m.tl.gap = 0; m.tl.him.i = AT.street; for (let i = 0; i < 90 && m.step === 1; i++) t.step(1, 1 / 30); t.step(40, 1 / 30); out.goal = [a, m.step, m.tl.bt.twin, o()]; m.tl.bump = 2.5; m.tl.why2 = 'Everybody turned to look'; for (let i = 0; i < 90; i++) RP.Tail.feel(m, 1 / 30); out.bump = m.tl.bump; }
      // what a wrong one leaves behind: a man who told the others, and a list that knows the way
      const m0 = (bt, step) => { RP.Run.cp = step; RP.Run.cpPos = null; RP.Run.cpS = Object.assign({}, { time: 9, takedowns: 0, kills: 0, shots: 0, hits: 0, unseen: true, down: [], groups: 0, eased: true, goals: null }, { own: { i: step === 3 ? AT.stair : AT.street, x: -9, y: 11, z: step === 3 ? -85 : -44, n: 0, wrong: 0, lost: 0, b: bt } }); t.start('tail', step); return G.mission; };
      let m = m0({ paper: 1, twin: -1, shade: -1 }, 3), tl = m.tl; out.kept = [tl.bt.paper, tl.bt.twin, tl.bt.shade, tl.bt.door, tl.list, tl.hot, JSON.stringify(TB.keep(m))];
      RP.Tail.chill(m); out.list = [!!tl.cold && tl.cold.asked, tl.lost];
      m = m0({ paper: -1 }, 3); out.none = [m.tl.bt.twin, m.tl.list, m.tl.hot]; RP.Tail.chill(m); out.ask = [!!m.tl.cold, m.tl.cold.asked];
      out.odd = [7, 'x', null, { paper: 'no', shade: 9 }, []].map(b => { const m = m0(b, 3); t.step(20); return m.step === 3 && m.tl.bt.paper === 2 && !m.tl.hot; }); return out;
    });
    for (const f of [60, 30, 15]) console.log(f + ' frames a second', JSON.stringify(r[f])); console.log(JSON.stringify([r.kept, r.list, r.none, r.ask, r.odd]));
    for (const k of Object.keys(r[60])) for (const f of [30, 15]) ok(Math.abs(r[f][k][0] - r[60][k][0]) <= 0.17 + r[60][k][0] * 0.02 && r[f][k][1] === r[60][k][1] && Math.abs(r[f][k][2] - r[60][k][2]) < 0.02, k + ' at ' + f + ' as at 60', [r[60][k], r[f][k]]);
    const q = r[60]; ok(q.paper[1] === -1 && q.shade[1] === -1 && q.passed[1] === 1 && q.hail[1] === -1, 'left alone they go wrong, and people hide you', q); ok(r.goal[1] === 2 && r.goal[2] === 0 && r.goal[3] === 'Which one is ours?', 'a new step leaves the goal in hand on the screen', r.goal); ok(r.bump === 0, 'what it cost is said for a moment only', r.bump); ok(r.mark, 'no marker is left once it is over'); ok(q.beside[1] === 1 && q.other[1] === -1, 'on the terrace only the two who are walking will do', [q.beside, q.other]); ok(q.hail[2] > 0.2 && q.hail[2] <= 0.9 && q.shade[2] > 0.1 && q.taken[2] > 0.2 && q.taken[2] <= 0.9, 'a wrong one costs suspicion, never all of it', q);
    ok(r.kept.slice(0, 6).join() === '1,-1,-1,,true,true', 'a checkpoint keeps how they went', r.kept); ok(r.list[0] === true && r.ask[0] && r.ask[1] === false, 'with his list nobody has to be asked', [r.list, r.ask]); ok(r.odd.every(Boolean), 'a damaged one is passed over', r.odd);
  },
  // losing him in the middle of a choice does not get you out of it
  async missed(b) {
    const p = await open(b);
    for (const id of ['paper', 'twin', 'shade', 'door', 'cut', 'hail', 'walk']) {
      const r = await p.evaluate(id => { let hit = 0, end = null, lost = 0; RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = null; __RP__.start('tail');
        const r = BOT.run({ fps: 30, wrong: [id], max: 420, at: (S, tl) => { if (!hit && tl.bt[id] === 0 && S < 4 && !tl.cold) { hit = 1; RP.Tail.chill(RP.G.mission); lost = tl.lost; } if (S === 4 && !end) end = tl.bt[id]; } }); return { hit, end, most: r.most, lost, all: r.lost, won: r.won }; }, id);
      console.log('missed', id, JSON.stringify(r)); ok(r.hit && r.end === -1 && r.most >= 1 && r.lost === 1, id + ': he is lost while it is asked, found again, and it still counts as a mistake', r);
    }
  },
  async wary(b) {
    const p = await open(b), retry = () => p.evaluate(() => document.getElementById('resRetry').click()), said = [/He knows he is followed/i, /third mistake/];
    let r = await play(p, { end: 'door', wrong: ['paper', 'twin'], fps: FPS }); console.log('two wrong', short(r)); ok(r.won && r.most === 2 && r.w === 0, 'two wrong in a row, then right: won, and paid back', [r.won, r.most, r.w]);
    // three wrong at the first go; the retry has one in hand, and is given time
    r = await play(p, { mode: 'clumsy', fps: FPS }); console.log('three wrong', short(r)); ok(r.over && !r.won && r.w === 3 && said.every(q => q.test(r.result)), 'three wrong: over, and it says why', r.result);
    await retry(); const back = await p.evaluate(() => { const m = RP.G.mission, w = m.tl.w; __RP__.step(600); return [m.step, RP.Run.cp, w, !!m.losing, !!RP.G.over]; }); ok(back[0] >= 1 && back[1] >= 1 && back[2] === 1 && !back[3] && !back[4], 'a retry: from the last checkpoint, one mistake in hand, and no loss waiting', back);
    // every checkpoint as it is really reached, but with two mistakes in hand
    r = await p.evaluate(() => { const C = window.CPS = []; let last = -1; RP.Run.cp = 0; const r = BOT.run({ fps: 30, end: 'case', at: S => { if (S !== last) { last = S; if (S > 0) C.push(JSON.parse(JSON.stringify({ cp: RP.Run.cp, pos: RP.Run.cpPos, yaw: RP.Run.cpYaw, s: RP.Run.cpS }))); } } }); return [r.won, C.map(c => [c.cp, c.s.own.w])]; }); ok(r[0] && r[1].length === 5, 'five checkpoints', r);
    const from = (k, w) => p.evaluate(([k, w]) => { const c = JSON.parse(JSON.stringify(window.CPS[k])); c.s.own.w = w; RP.Run.cp = c.cp; RP.Run.cpPos = new THREE.Vector3(c.pos.x, c.pos.y, c.pos.z); RP.Run.cpYaw = c.yaw; RP.Run.cpS = c.s; __RP__.start('tail', c.cp); return RP.G.mission.tl.w; }, [k, w]);
    for (let k = 0; k < 5; k++) {
      const w = await from(k, 2); r = await play(p, { end: k % 2 ? 'door' : 'case', fps: 30, cont: true }); console.log('checkpoint', k + 1, 'right', short(r)); ok(w === 1 && r.won, 'checkpoint ' + (k + 1) + ' reached with two: back with one, and won', [w, r.won, r.result]);
      if (k > 2) continue;   // (no choices left after that)
      await from(k, 0); r = await play(p, { fps: 30, cont: true, mode: 'clumsy' }); console.log('checkpoint', k + 1, 'wrong', short(r)); ok(!r.won && r.w === 3 && said.every(q => q.test(r.result)), 'checkpoint ' + (k + 1) + ': three wrong loses', r.result);
      await retry(); const q = await p.evaluate(() => { const m = RP.G.mission, w = m.tl.w; __RP__.step(600); return [w, !!m.losing]; }); ok(q[0] === 1 && !q[1], 'checkpoint ' + (k + 1) + ': and back with one', q);
    }
    // always wrong, as often as they like
    for (const [diff, end] of [['normal', 'case'], ['normal', 'door'], ['easy', 'door']]) {
      await p.evaluate(d => { RP.settings.difficulty = d; RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = null; }, diff); r = await play(p, { end, fps: 30, mode: 'clumsy' }); const log = [[r.at, r.w, r.n, r.time]]; let far = r.at;
      if (diff === 'easy') ok(r.w === 4 && /fourth mistake/.test(r.result), 'on Easy it is the fourth', [r.w, r.result]);
      for (let n = 0; n < 8 && !r.won; n++) { await retry(); r = await play(p, { end, fps: 30, mode: 'clumsy', cont: true }); log.push([r.at, r.w, r.n, r.time]); far = Math.max(far, r.at); }
      console.log('always wrong', diff, end, JSON.stringify(log)); ok(!r.won && far < 4, diff + ': always wrong never gets to the meeting', log);
    }
    await p.evaluate(() => { RP.settings.difficulty = 'normal'; RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = null; });
    // one slip is paid for once; and all of it by the clock
    r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, M = RP.M, TB = RP.TailBeats, AT = RP.Tail.AT, out = {}, at = (e, x, z) => { e.pos.set(x, RP.W.ground(x, z, RP.W.terrainH(x, z) + 1.4).y, z); };
      const set = (id, i, him, me, w) => { RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = null; Math.random = M.rng(5); t.move(0, 0); t.start('tail', 3); const m = G.mission, tl = m.tl; TB.IDS.forEach(k => { tl.bt[k] = k === id ? 0 : 1; }); tl.w = w; tl.bN = 0; tl.bT = 0; tl.saw = 0; tl.told0 = false; tl.safe = 0; G.player.graceT = 0; tl.him.i = i; tl.him.mode = 'walk'; tl.him.brain = () => at(tl.him, him[0], him[1]); at(tl.him, him[0], him[1]); at(G.player, me[0], me[1]); m.looks.forEach(g => { g.brain = () => { g.spy = 0; }; g.spy = 0; }); return m; };
      let m = set('cut', AT.lane + 1, [26, -53], [12, -52], 0); m.looks[3].brain = () => { m.looks[3].spy = 1; }; for (let i = 0; i < 900 && m.tl.bt.cut === 0; i++) t.step(1); t.step(120); out.garden = [m.tl.bt.cut, m.tl.w, m.tl.n, m.unseen, m.tl.him.mode];
      out.back = [[-5, -58], [20, -62]].map(h => { const m = set('twin', AT.stall + 1, h, [-2, -31], 1); at(m.tl.twin, -23, -40); m.tl.twin.off = true; m.tl.twin.brain = () => {}; for (let i = 0; i < 42 * 60 && m.tl.bt.twin === 0; i++) { m.tl.out = 0; m.tl.him.mode = 'wait'; t.step(1); } return [m.tl.bt.twin, m.tl.w]; });
      m = set('twin', AT.stall + 1, [4, -37], [2, -20], 0); { const c = m.tl.twin, a = [c.pos.x, c.pos.z]; for (let i = 0; i < 20 * 60; i++) { m.tl.out = 0; m.tl.him.mode = 'walk'; m.tl.bT = 1; t.step(1); } out.goes = [Math.round(a[0]), Math.round(c.pos.x), Math.round(c.pos.z)]; at(G.player, -13, -39.6); t.step(5); out.after = [m.tl.bt.twin, m.tl.w]; }
      // the two walkers stand near him: going up to them costs nothing, the same steps with nobody to join do
      out.join = [0, 1].map(v => { const m = set('walk', AT.terrace, [46, -43], [38, -39], 2), h = m.tl.him, q = G.civilians.filter(e => e.talk && Math.hypot(e.pos.x - 44, e.pos.z + 39.6) < 2); m.tl.pair = q; m.tl.bt.walk = v; m.tl.strolling = true; h.yaw = Math.PI / 2; let top = 0; for (let i = 0; i < 90; i++) { h.mode = 'wait'; m.tl.bT = 1; m.tl.out = 0; G.player.pos.x = 38 + i / 40; G.player.speed = 1.5; t.step(1); G.player.speed = 1.5; if (m.tl.line === 'Too close behind him') top++; } return top; });
      m = set('door', AT.stair + 2, [-6, -82], [-6.5, -74], 0); m.tl.him.brain = () => { at(m.tl.him, -6, -82); m.tl.him.yaw = 0; }; for (let i = 0; i < 900 && m.tl.bt.door === 0; i++) t.step(1); t.step(120); out.stair = [m.tl.bt.door, m.tl.w, m.tl.n];
      m = set('door', AT.stair + 2, [5, -90], [-4, -50], 0); RP.emit('shot', G.player, 'corsa'); const n = m.tl.n; m.tl.saw = 1; m.tl.him.i = AT.back + 1; m.tl.him.mode = 'walk'; m.tl.safe = 1e9; t.step(5); out.shot = [m.tl.bt.door, m.tl.w, n, m.tl.n];
      // a mistake that fills the meter, in full view: no notice on top of it for five seconds
      const fair = fps => { const m = set('hail', AT.crest, [31, -47], [31, -53], 0); m.tl.crier = G.civilians.find(c => c.talk); m.tl.him.brain = () => { at(m.tl.him, 31, -47); m.tl.him.yaw = Math.PI; }; m.tl.safe = 1e9; for (let i = 0; i < 30 * fps && m.tl.bt.hail === 0; i++) t.step(1, 1 / fps); m.tl.safe = 0; m.tl.meter = 0.9; const a = m.tl.w; t.step(Math.round(4.5 * fps), 1 / fps); return [a, m.tl.n]; };
      // how near you may walk behind him: eight metres is all right, until he is wary
      const near = (fps, w) => { const m = set(null, AT.lane, [18, -62.6], [10, -62.6], w); m.tl.gap = -99; m.tl.him.brain = () => { at(m.tl.him, G.player.pos.x + 8, -62.6); m.tl.him.yaw = Math.PI / 2; }; RP.Cam.yaw = Math.PI / 2; G.player.yaw = Math.PI / 2; t.move(0, 0.8); let near = 0, said = ''; for (let i = 0; i < 2 * fps; i++) { t.step(1, 1 / fps); if (/Too close/.test(m.tl.line)) said = m.tl.line; } t.move(0, 0); return [+m.tl.meter.toFixed(3), said]; };
      const words = fps => { const m = set('hail', AT.crest, [44, -43], [31, -53], 1); m.tl.crier = G.civilians.find(c => c.talk); m.tl.safe = 1e9; let s = 0, first = 0; const seen = []; for (let i = 0; i < 24 * fps; i++) { t.step(1, 1 / fps); m.tl.out = 0; m.tl.gap = 0; if (m.tl.him.mode === 'stop' && i % (4 * fps) === 0) m.tl.him.mode = 'walk'; const l = m.tl.line; if (seen[seen.length - 1] !== l) seen.push(l); if (/^Mistake/.test(l)) s += 1 / fps; } const e = document.querySelectorAll('#tail em b'); return [seen.slice(-3), +s.toFixed(2), [...e].map(b => b.className).join(), getComputedStyle(document.querySelector('#tail em')).display]; };
      for (const f of [60, 30, 15]) out[f] = { fair: fair(f), calm: near(f, 0), wary: near(f, 2), words: words(f) }; return out;
    });
    console.log('wary', JSON.stringify(r)); ok(r.garden[0] === -1 && r.garden[1] === 1 && r.garden[2] === 0 && !r.garden[3], 'seen in the garden: a mistake, and not a notice too', r.garden); ok(r.back[0][0] === 1 && r.back[0][1] === 0 && r.back[1][0] === 2 && r.back[1][1] === 1, 'hanging back at the stall is no mistake: right with him in sight, nothing without', r.back); ok(r.join[0] === 0 && r.join[1] > 0, 'going up to the walkers he stands beside is not walking up behind him', r.join); ok(r.goes[1] < -15 && r.after.join() === '-1,1', 'the stand-in walks off to the west, and going after him is the mistake', [r.goes, r.after]); ok(r.stair.join() === '-1,1,0', 'seen on the stair: the same', r.stair); ok(r.shot[1] === 0 && r.shot[2] === 2 && r.shot[3] === 2, 'a shot is two notices, and no mistake', r.shot);
    for (const f of [60, 30, 15]) { const q = r[f]; ok(q.fair.join() === '1,0', f + ': no notice straight after a mistake', q.fair); ok(q.calm[0] === 0 && q.wary[0] > 0.02 && /Too close/.test(q.wary[1]) && Math.abs(q.wary[0] - r[60].wary[0]) < 0.03, f + ': eight metres is too near once he is wary', [q.calm, q.wary]); ok(/Everybody/.test(q.words[0][0]) && /^Mistake 2 of 3/.test(q.words[0][1]) && /He is wary/.test(q.words[0][2]) && Math.abs(q.words[1] - r[60].words[1]) < 0.15 && q.words[2] === 'x,x,,no' && q.words[3] === 'flex', f + ': said, and shown as crosses', q.words); }
    const s = await open(b, { init: `localStorage.setItem('lang:v1','es')` }); r = await play(s, { mode: 'clumsy', fps: 30 }); await s.waitForTimeout(800); r.result = await s.evaluate(() => document.getElementById('results').innerText); ok(!r.won && /Sabe que lo siguen/i.test(r.result) && /tercer error/.test(r.result), 'and in Spanish', r.result);
  },
  async rate(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, out = {}, M = RP.M;
      // everybody stands where they are put; `sec` seconds at so many frames a second
      const hold = (fps, step, him, yaw, me, sec, f, o) => {
        RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = null; Math.random = M.rng(5); t.press('sprint', false); t.move(0, 0); t.start('tail', step); const m = G.mission, tl = m.tl, P = G.player, put = (e, a, y) => { e.pos.set(a[0], RP.W.ground(a[0], a[1], a[2]).y, a[1]); if (y != null) e.yaw = y; };
        G.civilians.slice().forEach(c => { if (c !== tl.him && c !== tl.aud) { c.pos.y = -50; c.brain = () => {}; } }); m.looks.forEach(g => { g.brain = () => { g.spy = 0; }; g.spy = 0; });
        tl.him.brain = () => { put(tl.him, him, yaw); }; put(tl.him, him, yaw); put(P, me); P.yaw = 0; RP.Cam.yaw = Math.atan2(him[0] - me[0], him[1] - me[1]) + (o && o.away || 0); tl.safe = 0; P.graceT = 0; if (step === 4) tl.him.mode = tl.aud.mode = 'wait'; t.step(1); tl.meter = o && o.meter || 0; tl.out = 0; tl.said = 0; tl.talk = false;
        if (o && o.go) { t.press('sprint', !!o.run); t.move(0, 1); } t.step(Math.round(sec * fps), 1 / fps); t.move(0, 0); t.press('sprint', false); return +(f(tl, P, m) || 0).toFixed(4);
      };
      const meter = tl => tl.meter; for (const fps of [60, 30, 15]) out[fps] = {
        stared: hold(fps, 1, [0, -20, 6], Math.PI, [0, -34, 6], 3, meter), seen: hold(fps, 1, [0, -20, 6], Math.PI, [0, -34, 6], 3, meter, { away: 1.5 }), near: hold(fps, 1, [0, -20, 6], Math.PI, [0, -28, 6], 1, meter),
        fades: hold(fps, 1, [0, -20, 6], 0, [0, -34, 6], 4, meter, { meter: 0.9 }), behind: hold(fps, 1, [0, -16, 6], 0, [0, -24, 6], 1.6, meter, { go: true }), run: hold(fps, 1, [0, -12, 6], 0, [0, -30, 6], 2, meter, { go: true, run: true }),
        out: hold(fps, 1, [-9, -85, 11], 0, [0, -20, 6], 15, tl => tl.out), walked: hold(fps, 1, [0, 14, 3], 0, [0, -34, 6], 6, (tl, P) => P.pos.z + 34, { go: true }),
        heard: hold(fps, 4, [64.4, -21.5, 14], 0, [61.4, -32.2, 14], 20, tl => { return tl.said; }), waited: hold(fps, 4, [64.4, -21.5, 14], 0, [40, -43, 14], 20, tl => tl.wait) };
      return out;
    });
    for (const f of [60, 30, 15]) console.log(f + ' frames a second', JSON.stringify(r[f]));
    for (const k of Object.keys(r[60])) for (const f of [30, 15]) ok(Math.abs(r[f][k] - r[60][k]) <= Math.max(0.012, Math.abs(r[60][k]) * 0.03), k + ' at ' + f + ' as at 60', [r[60][k], r[f][k]]);
    const q = r[60]; ok(q.stared > q.seen * 1.4 && q.seen > 0.02 && q.near > q.stared / 3 && q.fades < 0.75 && q.run > 0.1, 'staring is worse than being seen, nearer worse than further, and it fades', q); ok(q.heard >= 3 && q.waited > 18 && q.out > 13, 'they talk while you listen, and the clock runs while you do not', q);
  },
  async who(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, m = G.mission, tl = m.tl, P = G.player, o = { looks: [], said: [] }; RP.on('sub', s => o.said.push(s));
      // bare shins? Read from the body itself, not from its name: skin has much more red than green in it, khaki hardly any more (its lightness is no help)
      const legs = {}, bare = c => {
        if (c.body in legs) return legs[c.body]; let B; c.actor.root.traverse(x => { if (x.name === 'Body') B = x; }); const g = B.geometry.attributes, map = [].concat(B.material)[0].map, w = map.image.width, h = map.image.height, k = new OffscreenCanvas(w, h).getContext('2d'); k.drawImage(map.image, 0, 0); map.updateMatrix();
        const px = k.getImageData(0, 0, w, h).data, v = new THREE.Vector2(), L = { calf: [], hand: [] };
        for (let i = 0; i < g.uv.count; i++) for (let j = 0; j < 4; j++) if (g.skinWeight.getComponent(i, j) > 0.9) { const n = L[B.skeleton.bones[g.skinIndex.getComponent(i, j)].name.split('_')[0]]; if (!n) continue; v.set(g.uv.getX(i), g.uv.getY(i)).applyMatrix3(map.matrix); const o = (Math.floor(v.y * h) * w + Math.floor(v.x * w)) * 4; n.push(px[o] / Math.max(1, px[o + 1])); }
        const mid = A => A.sort((a, b) => a - b)[A.length >> 1]; return legs[c.body] = Math.abs(mid(L.calf) - mid(L.hand)) < 0.15;
      };
      const shape = c => { let hat = false, bag = false; c.actor.root.traverse(x => { if (x.isMesh && x.userData.is === 'hat') hat = true; if (x.isMesh && x.userData.is === 'case') bag = true; }); return { hat, bag, long: !/^civf/.test(c.body) && !bare(c) }; };
      G.civilians.forEach(c => { if (c !== tl.aud) { const s = shape(c); o.looks.push([c === tl.him ? 'him' : c.no ? 'like' : 'crowd', s.hat && s.bag && s.long, s.hat + s.bag + s.long]); } });
      const stand = (c, tl) => { const P = G.player; for (let k = 0; k < 12; k++) { P.pos.set(c.pos.x + Math.cos(k * 0.52) * 4, c.pos.y, c.pos.z + Math.sin(k * 0.52) * 4); P.pos.y = RP.W.ground(P.pos.x, P.pos.z, 3).y; tl.safe = 0; for (let i = 0; i < 4; i++) { RP.Cam.yaw = Math.atan2(c.pos.x - P.pos.x, c.pos.z - P.pos.z); t.step(4); } if (tl.eyed === c) return; } };   // (from a side with nobody and nothing between)
      const at = c => { stand(c, tl); const mine = tl.eyed === c, pr = RP.HUD.interact; t.press('interact', true); t.step(1); t.press('interact', false); t.step(3); return [mine, pr, m.step, tl.found]; };
      G.civilians.filter(c => !c.brain).forEach(c => { c.brain = () => {}; }); o.wrong = G.civilians.filter(c => c.no).map(c => at(c).concat(o.said[o.said.length - 1] === c.no)); o.goal = RP.Goals.has('tail', 'eye'); o.right = at(tl.him); o.step = m.step; o.after = RP.Goals.has('tail', 'eye'); o.legs = legs;
      RP.save.goals = undefined; t.start('tail'); const m2 = G.mission; m2.tl.aud.pos.y = 13; const him = m2.tl.him; P2(); function P2() { stand(him, m2.tl); t.press('interact', true); t.step(1); t.press('interact', false); t.step(3); } o.first = [G.mission.step, RP.Goals.has('tail', 'eye')];
      t.start('tail'); G.player.godT = 1e9; t.step(60 * 145, 1 / 60); o.waits = [G.mission.step, !!G.over]; return o;
    });
    console.log('who', JSON.stringify(r)); ok(r.looks.filter(l => l[1]).length === 1 && r.looks.find(l => l[1])[0] === 'him', 'hat, long trousers and case together: only he has all three', r.looks.filter(l => l[1])); ok(r.looks.filter(l => l[0] === 'like').every(l => l[2] === 2), 'the ones like him lack just one', r.looks.filter(l => l[0] === 'like')); ok(r.legs.civm1 && !r.legs.civm2 && !r.legs.civm3, 'who wears shorts, read from their legs', r.legs);
    ok(r.wrong.length === 4 && r.wrong.every(w => w[0] && w[1] && w[2] === 0 && !w[3] && w[4]), 'a wrong pick says what is wrong, and you may look again', r.wrong); ok(!r.goal && r.step === 1 && !r.after, 'then the right one: on, without the goal', r.right); ok(r.first[0] === 1 && r.first[1], 'right at the first try: the goal', r.first); ok(r.waits[0] === 1 && !r.waits[1], 'nobody picked: he sets off and is pointed out', r.waits);
  },
  async keep(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, o = {}, down = g => g.takeDamage(9999, { from: G.player, takedown: true, melee: true, dir: new THREE.Vector3(0, 0, 1), point: g.pos.clone() }), at = (x, z, y) => { G.player.pos.set(x, RP.W.ground(x, z, y).y, z); };
      t.start('tail'); let m = G.mission; m.tl.found = true; t.step(3); o.one = m.step; m.looks.forEach(g => { g.brain = () => { g.spy = 0; }; }); at(-3, -30, 6); const H = m.tl.him; H.pos.set(-4.8, RP.W.ground(-4.8, -43, 7).y, -43); H.i = RP.Tail.AT.street - 1; H.mode = 'walk'; H.path = null; m.tl.n = 1; m.tl.lost = 1; m.unseen = false; down(m.looks[0]);
      for (let i = 0; i < 400 && m.step < 2; i++) t.step(3); o.two = [m.step, m.tl.n, RP.Run.cp, RP.Run.cpS.own, RP.Run.cpS.down]; const was = { x: H.pos.x, z: H.pos.z, i: H.i }; t.step(200);
      t.start('tail', RP.Run.cp); m = G.mission; o.again = { step: m.step, far: Math.hypot(m.tl.him.pos.x - RP.Run.cpS.own.x, m.tl.him.pos.z - RP.Run.cpS.own.z), i: m.tl.him.i, was, n: m.tl.n, down: m.looks.map(g => g.alive), unseen: m.unseen }; t.step(5);
      const keep = RP.Run.cpS, bad = [null, 7, {}, { i: 'x' }, { i: 99, x: 0, y: 0, z: 0, n: 0, wrong: 0, lost: 0 }, { i: 12, x: NaN, y: 0, z: 0, n: 0, wrong: 0, lost: 0 }]; o.bad = bad.map(k => { RP.Run.cpS = Object.assign({}, keep, { own: k }); t.start('tail', 2); t.step(20); const h = G.mission.tl.him; return G.mission.step === 2 && isFinite(h.pos.x) && h.i >= RP.Tail.AT.street - 1; }); RP.Run.cpS = keep; t.start('tail', 2); t.step(3); o.stored = JSON.parse(sessionStorage.getItem('blacktie:run')); return o;
    });
    console.log('keep', JSON.stringify(r)); ok(r.one === 1 && r.two[0] === 2 && r.two[2] === 2, 'checkpoints on the way', r.two); ok(r.again.step === 2 && r.again.far < 1 && Math.abs(r.again.i - r.again.was.i) < 2, 'a retry finds him where he was', r.again); ok(r.again.n === 1 && !r.again.unseen && r.again.down.join() === 'false,true,true,true', 'and remembers who is down and that you were noticed', r.again); ok(r.bad.every(Boolean), 'a damaged or older one starts him at the step', r.bad);
    await p.reload({ timeout: 120000 }); await p.waitForFunction('window.__ready', null, { timeout: 120000 }); const q = await p.evaluate(() => { document.getElementById('btnGoOn').click(); __RP__.step(3); const m = RP.G.mission; return [m.id, m.step, m.tl.him.i, m.looks.filter(g => !g.alive).length, m.tl.n]; }); ok(q[0] === 'tail' && q[1] === 2 && q[3] === 1 && q[4] === 1, 'and so does a reload', q);
  },
  async end(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, o = {}, tune = JSON.stringify(RP.TUNING), meshes = () => { let n = 0; RP.R.scene.traverse(x => { if (x.userData && x.userData.is) n++; }); return n; }, go = n => { RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = null; t.start('tail', n); G.player.graceT = 0; G.mission.tl.safe = 0; return G.mission; };
      t.start('villa'); const plain = JSON.stringify(RP.TUNING); o.tuned = plain !== tune; let m = go(1); t.step(5); o.now = meshes(); t.start('villa'); t.step(3); o.left = [meshes(), JSON.stringify(RP.TUNING) === plain, RP.W.boxes.filter(b => b.kind === 'market' && !b.off).length, !document.getElementById('tail').classList.contains('on')];
      // a shot: he knows at once, and it counts double; a second is the end
      m = go(1); t.step(20); RP.emit('shot', G.player, 'corsa'); o.shot = [m.tl.n, m.tl.him.mode, m.unseen]; m.tl.safe = 0; RP.emit('shot', G.player, 'corsa'); t.step(200); o.blown = [G.over, document.getElementById('resTitle').textContent, /shot/.test(document.getElementById('resRows').textContent)];
      // the people of the town, and he, can't be hurt
      m = go(1); t.step(5); G.civilians.forEach(c => c.takeDamage(999, { from: G.player, point: c.pos.clone(), dir: new THREE.Vector3(1, 0, 0) })); t.step(30); o.fine = G.civilians.every(c => c.alive); o.hit = m.tl.n;
      // a lookout taken down: with nobody looking, and in front of him
      const fell = seen => { m = go(1); t.step(5); const g = m.looks[1], h = m.tl.him; h.brain = () => {}; h.pos.set(g.pos.x + 6, g.pos.y, g.pos.z + 5); h.yaw = Math.atan2(g.pos.x - h.pos.x, g.pos.z - h.pos.z) + (seen ? 0 : Math.PI); g.alive = true; RP.AI.kill(g, { from: G.player, takedown: true }); t.step(2); return [m.tl.n, m.downs || 0]; }; o.quiet = fell(false); o.watched = fell(true);
      RP.save.goals = undefined; m = go(1); t.step(3); m.tl.him.brain = () => {}; m.tl.him.pos.y = 60; m.looks.slice(0, 3).forEach(g => { m.looks.forEach(x => { x.yaw = Math.PI; }); RP.AI.kill(g, { from: G.player, takedown: true }); }); t.step(2); o.sweep = [RP.Goals.has('tail', 'sweep'), m.tl.n]; return o;
    });
    console.log('end', JSON.stringify(r)); ok(r.now > 5 && r.left[0] === 0 && r.left[1] && r.left[2] === 0 && r.left[3], 'nothing of it is left in the next mission', [r.now, r.left]); ok(r.shot[0] === 2 && !r.shot[2] && r.blown[0] && /Cover blown/i.test(r.blown[1]) && r.blown[2], 'shots blow your cover', [r.shot, r.blown]); ok(r.fine && r.hit >= 1, 'nobody is hurt, but it is noticed', r); ok(r.quiet.join() === '0,1' && r.watched[0] === 1, 'a lookout taken down unseen, and in front of him', [r.quiet, r.watched]); ok(r.sweep[0] && r.sweep[1] === 0, 'three of them: the goal', r.sweep);
  },
  async quiet(b) {
    // subtitles off: the radio goes, but the talk behind the cathedral and the way somebody points are still written
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, q = { heard: [], radio: 0 }; RP._noDraw = true; RP.settings.subtitles = false; t.start('tail', 4); const P = RP.G.player; P.pos.set(61.4, 13, -32.2); P.fallStart = 13;
      for (let i = 0; i < 60 && RP.G.mission.step === 4; i++) { t.step(60); RP.G.mission.tl.meter = 0; RP.HUD.subs.forEach(s => { if (/^Radio/.test(s.text)) q.radio++; else if (!q.heard.includes(s.text)) q.heard.push(s.text); }); }
      RP.settings.subtitles = true; return q; });
    ok(r.heard.length === 7 && !r.radio, 'the talk is written with subtitles off', r);
  },
  async lines(b) {
    const p = await page(b, { init: `localStorage.setItem('lang:v1','es')` }), said = [...SRC.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'")).filter(s => /^[A-Z][^;{}=]* [^;=]*$/.test(s) && !/^M\d/.test(s)).map(s => s.replace(/^(Radio|Courier|Auditor|Townsperson): /, ''));
    const r = await p.evaluate(l => ({ none: l.filter(s => RP.t(s) === s), subs: RP.missions.list.tail.steps.map(s => s.sub).filter(s => typeof s === 'object') }), said); console.log('lines', said.length); ok(said.length > 90 && !r.none.length, 'every line has Spanish', r.none);
    ok(r.subs.length >= 4 && r.subs.every(s => s.keys && s.pad && s.touch && !/\btap\b/.test(s.keys) && !/\((C|c)\)|press E|Tap W/.test(s.pad + s.touch)), 'each hint has the keys, the pad and the touch of it', r.subs.length);
  },
  async camera(b) {
    const lib = `window.SET = (id, step, x, z, yaw, pitch, n, fps, off) => { const t = __RP__, G = RP.G; t.start(id, step); if (off) G.mission.def = Object.assign({}, G.mission.def, { clearView: null }); if (G.mission.tl) { G.mission.tl.safe = 1e9; G.mission.tl.him.brain = () => {}; }
        window.PIN = () => { const P = G.player; P.pos.set(x, RP.W.ground(x, z, RP.W.terrainH(x, z) + 1.4).y, z); RP.Cam.yaw = yaw; RP.Cam.pitch = pitch; }; for (let i = 0; i < n; i++) { PIN(); t.step(1, 1 / (fps || 60)); } };
      window.AT = () => { const c = RP.R.camera; return [c.position.x, c.position.y, c.position.z, c.fov].map(v => +v.toFixed(3)); };`;
    for (const [w, h] of [[390, 844], [360, 740]]) {
      const p = await page(b, { w, h, touch: 1 }), r = await p.evaluate(lib => {
        eval(lib); RP._noDraw = true; const V = THREE.Vector3, G = RP.G, out = { gap: [], was: [], edge: 1e9 };
        const outline = () => { const c = RP.R.camera, o = [], v = new V(); c.updateMatrixWorld(); G.player.actor.root.updateMatrixWorld(true); G.player.actor.root.traverse(m => { if (!m.isSkinnedMesh || !m.visible) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i += Math.max(1, a.count / 1500 | 0)) { v.fromBufferAttribute(a, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).project(c); o.push([v.x * innerWidth / 2, v.y * innerHeight / 2]); } }); return o; };
        for (const off of [false, true]) for (const pitch of [0.05, -0.05, -0.12]) {
          SET('tail', 1, 0, 3, Math.PI, pitch, 150, 60, off); const s = outline(), c = RP.R.camera, P = G.player; if (!off) { out.n = s.length; s.forEach(q => { out.edge = Math.min(out.edge, innerWidth / 2 - Math.abs(q[0])); }); }
          for (const d of [12, 20, 30]) for (const up of [-3, -1.5, 0, 1.5, 3]) { const y = k => new V(0, P.pos.y + up + k, P.pos.z - d).project(c), top = y(1.8).y * innerHeight / 2, low = y(0.8).y * innerHeight / 2, x = y(1.3).x * innerWidth / 2, half = (top - low) * 0.25; let g = 999; s.forEach(q => { if (q[1] < top + 2 && q[1] > low - 2) g = Math.min(g, Math.abs(q[0] - x) - half); }); (off ? out.was : out.gap).push([Math.round(g), d, up, pitch]); }
        }
        // the same by the clock at any frame rate, on its way
        out.rate = [60, 30, 15].map(f => { SET('tail', 1, 0, 3, Math.PI, -0.05, 150, 60, true); G.mission.def = RP.missions.list.tail; for (let i = 0; i < f * 0.6; i++) { PIN(); __RP__.step(1, 1 / f); } return +RP.Cam.shoulder.toFixed(3); });
        // aiming, first person, and another mission: where it was
        const both = f => [false, true].map(off => f(off)); const P = () => G.player;
        out.fp = both(off => { RP.Cam.fp = true; SET('tail', 1, 0, 3, Math.PI, -0.05, 90, 60, off); const q = AT(); RP.Cam.fp = false; return q; });
        out.aim = both(off => { SET('tail', 1, 0, 3, Math.PI, -0.05, 90, 60, off); __RP__.press('aim', true); for (let i = 0; i < 90; i++) { PIN(); __RP__.step(1); } const q = AT().concat(P().aimW); __RP__.press('aim', false); return q; });
        SET('villa', 0, G.player.pos.x, G.player.pos.z, 1, -0.1, 90); out.villa = [RP.Cam.clearW, +RP.Cam.shoulder.toFixed(3), +(RP.TUNING.camShoulder * Math.max(0.35, innerWidth / innerHeight / 1.3)).toFixed(3)];
        // walls: from the player's own axis to the camera nothing is in between, at narrow places, all round
        out.wall = [false, true].map(off => { let bad = 0, n = 0; for (const [x, z] of [[-5.6, -75.7], [-10.8, -78], [-8, -72], [-9, -85], [0.5, 8], [-1.4, -60], [30, -47], [34, 10.6], [-9.6, -62], [18, -63]]) for (let k = 0; k < 12; k++) { SETP(x, z, k * Math.PI / 6, off); const c = RP.R.camera.position, q = P().pos, a = new V(q.x, c.y, q.z), v = c.clone().sub(a), l = v.length(); n++; if (l > 0.05) { v.divideScalar(l); if (RP.W.ray(a.x, a.y, a.z, v.x, v.y, v.z, l, { noWater: true, skip: b => b.see || b.y1 - b.y0 < 0.6 || Math.min(b.hx, b.hz) < 0.2 })) bad++; } } return [bad, n]; }); return out;
      }, lib + `window.SETP = (x, z, yaw, off) => { const G = RP.G; if (!G.mission || G.mission.id !== 'tail' || window.OFF !== off) { SET('tail', 1, x, z, yaw, -0.1, 2, 60, off); window.OFF = off; } const P = G.player; for (let i = 0; i < 40; i++) { P.pos.set(x, RP.W.ground(x, z, RP.W.terrainH(x, z) + 1.4).y, z); RP.Cam.yaw = yaw; RP.Cam.pitch = -0.1; __RP__.step(1); } };`);
      const at = `${w}x${h}: `, low = r.gap.reduce((m, q) => q[0] < m[0] ? q : m), old = r.was.reduce((m, q) => q[0] < m[0] ? q : m); console.log(at + 'nearest to the agent, px', low, 'without it', old, 'agent to the edge', Math.round(r.edge), JSON.stringify([r.rate, r.fp, r.aim, r.villa, r.wall]));
      ok(r.n > 1000 && low[0] >= 12, at + 'a man ahead is clear of the agent', r.gap.filter(q => q[0] < 12)); ok(r.edge > 8, at + 'and the agent is all in the picture', r.edge); ok(Math.max(...r.rate) - Math.min(...r.rate) < 0.03, at + 'eased by the clock', r.rate);
      ok(r.fp[0].every((v, i) => Math.abs(v - r.fp[1][i]) < 0.04), at + 'first person as it was (the eye moves with his breathing, a centimetre or two)', r.fp); ok(r.aim[0].every((v, i) => Math.abs(v - r.aim[1][i]) < 0.012) && r.aim[0][4] > 0.99, at + 'aiming as it was', r.aim); ok(r.villa[0] === 0 && Math.abs(r.villa[1] - r.villa[2]) < 0.005, at + 'another mission as it was', r.villa); ok(r.wall[0][0] <= r.wall[1][0], at + 'no further through walls', r.wall); await p.close();
    }
    for (const [w, h, touch] of [[844, 390, 1], [1366, 768, 0]]) { const p = await page(b, { w, h, touch }), r = await p.evaluate(lib => { eval(lib); RP._noDraw = true; return [false, true].map(off => { SET('tail', 1, 0, 3, Math.PI, -0.05, 120, 60, off); return AT(); }); }, lib); ok(String(r[0]) === String(r[1]), `${w}x${h}: sideways or on a computer it is where it was`, r); await p.close(); }
  },
  async fit(b) {
    for (const lang of ['en', 'es']) for (const [w, h, touch] of [[1366, 768, 0], [844, 390, 1], [667, 375, 1], [390, 844, 1]]) {
      const p = await page(b, { w, h, touch, init: `localStorage.setItem('lang:v1','${lang}')` }), at = `${w}x${h} ${lang}: `, shot = async n => { if (!SHOTS) return; await p.evaluate(() => { RP._noDraw = false; if (RP.G.running && !RP.G.paused) __RP__.step(1); RP._noDraw = true; }); await p.screenshot({ path: `${SHOTS}/tail-${n}-${w}-${lang}.png`, timeout: 120000 }); };
      await p.addStyleTag({ content: '*{transition:none!important}' }); await p.waitForTimeout(1500);   // (the loading screen has gone)
      let r = await p.evaluate(() => { RP._noDraw = true; document.getElementById('btnPlay').click(); const L = document.getElementById('missionList'), c = [...L.querySelectorAll('.mcard:not(.day)')], k = c.map(e => e.dataset.m), out = []; c.forEach(e => { e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); if (q.left < -1 || q.right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 1) out.push(e.dataset.m); }); L.scrollTop = 0; return { k, out }; });
      ok(!r.out.length && r.k.slice(0, 6).join() === 'villa,piazza,chase,tail,door,free', at + 'five missions in the list', r); await shot('list');
      for (const [n, step] of [['who', 0], ['follow', 1], ['cold', 2], ['meet', 4], ['choice', 5]]) {
        r = await p.evaluate(([n, step]) => {
          const t = __RP__; RP.Run.cp = 0; RP.Run.cpPos = null; RP.Run.cpS = null; t.start('tail', step); t.step(step ? 60 : 420); const m = RP.G.mission, tl = m.tl, bad = []; if (n === 'cold') { RP.Tail.chill(m); t.step(70); }
          const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
          const back = l => { const e = document.querySelector('#objective span'); if (!e.textContent || getComputedStyle(e).display === 'none') return; const q = e.getBoundingClientRect(); ['tail', 'minimap', 'subs', 'card', 'tMap', 'tWheel', 'tPause'].forEach(i => { const x = document.getElementById(i), c = x && getComputedStyle(x); if (x && x.offsetWidth && c.visibility !== 'hidden' && +c.opacity > 0.05 && (i !== 'subs' || x.textContent) && over(q, x.getBoundingClientRect())) bad.push('the hint\'s backing on ' + i + ' (' + l + ')'); }); if (q.right > innerWidth) bad.push('the hint off the screen'); };
          const rows = n === 'who' ? [''] : ['All calm · noticed {n} of 3 times', 'The trail is cold: ask the person at the marker', 'Too close behind him', 'Go to the marker: she is near it', 'He has to come back this way: wait with people', 'A man is following you: stand with people', 'He has told the others about you', 'Mistake {n} of {m}: he is wary, stay ten metres back', 'Mistake {n} of {m}: he has sensed something', 'He is wary: stay ten metres back', 'Well done: mistakes {n} of {m}'];
          for (const l of rows) { const f = RP.t(l, { n: 2, m: 3 }); if (l) { tl.w = 2; tl.line = f; tl.meter = 0.8; tl.rise = true; RP.G.paused = false; const s = RP.HUD.update; s(0.001, RP.G.player); }
            const seen = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } return true; }, ink = e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return q.width ? q : e.getBoundingClientRect(); };
            const L = ['objective', 'tail', 'minimap', 'subs', 'prompt', 'callout', 'card', 'wName', 'tWheel', 'tUse', 'tPause', 'tFire', 'tAim', 'tJump', 'tStealth', 'tMelee'].map(i => document.getElementById(i)).filter(e => e && seen(e)).map(e => [e.id, /^(objective|subs|card|callout|wName|prompt)$/.test(e.id) ? ink(e) : e.getBoundingClientRect()]).filter(q => q[1].width > 2 && q[1].height > 2);
            L.forEach((a, i) => { if (a[1].left < -1 || a[1].right > innerWidth + 1 || a[1].top < -1 || a[1].bottom > innerHeight + 1) bad.push(a[0] + ' off the screen'); L.slice(i + 1).forEach(b => { if (/^t[A-Z]/.test(a[0]) && /^t[A-Z]/.test(b[0])) return; const x = Math.min(a[1].right, b[1].right) - Math.max(a[1].left, b[1].left), y = Math.min(a[1].bottom, b[1].bottom) - Math.max(a[1].top, b[1].top); if (x > 1 && y > 1) bad.push(a[0] + ' on ' + b[0] + ' (' + f.slice(0, 20) + ')'); }); });
            if (l && !seen(document.getElementById('tail'))) bad.push('no meter');
            back(l);
            if (l) { const T = document.getElementById('tail').getBoundingClientRect(), I = ink(document.querySelector('#tail span')); if (I.left < T.left || I.right > T.right || I.bottom > T.bottom) bad.push('out of its box (' + f + ')'); const X = document.querySelector('#tail em').getBoundingClientRect(), Y = document.querySelector('#tail>i').getBoundingClientRect(); if (!X.width || X.right > T.right || X.left < Y.right || Y.width < 40) bad.push('the crosses'); } }
          return [...new Set(bad)];
        }, [n, step]); ok(!r.length, at + n, r); await shot(n);
      }
      if (w === 390) { const lines = await p.evaluate(() => { __RP__.start('tail', 1); __RP__.step(5); const e = document.querySelector('#objective span'), g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].map(q => Math.round(q.top))).size; }); ok(lines <= (lang === 'es' ? 4 : 5), at + 'the hint for the follow is short', lines); }
      // every one of the seven beats: its goal, its hint and what is said with it, all at once, clear of everything else
      const said = [...fs.readFileSync(path.join(__dirname, '../js/tailbeats.js'), 'utf8').matchAll(/begin\(m, '(\w+)', '([^']+)', '([^']+)', '([^']+)'/g)].map(q => q.slice(1));
      r = await p.evaluate(async said => { const t = __RP__, bad = []; for (const [id, a, c, say] of said) { t.start('tail', 2); const m = RP.G.mission; RP.TailBeats.IDS.forEach(k => { m.tl.bt[k] = 2; }); m.tl.him.brain = () => {}; t.step(120); document.getElementById('subs').innerHTML = ''; RP.HUD.objective(a, c); t.step(130); RP.emit('sub', say, 5, true); t.step(20);
        const e = document.querySelector('#objective span'), E = [e, document.querySelector('#objective b')], shown = x => x && x.offsetWidth && getComputedStyle(x).visibility !== 'hidden' && +getComputedStyle(x).opacity > 0.05; if (document.querySelector('#objective b').textContent !== RP.t(a)) bad.push(id + ' not shown');
        for (const x of E) { if (!shown(x)) continue; const q = x.getBoundingClientRect(); if (q.right > innerWidth || q.left < 0) bad.push(id + ' off the screen'); for (const k of ['tail', 'minimap', 'subs', 'tMap', 'tWheel', 'tPause', 'tStealth']) { const y = document.getElementById(k); if (!shown(y) || k === 'subs' && !y.textContent) continue; const z = y.getBoundingClientRect(); if (Math.min(q.right, z.right) - Math.max(q.left, z.left) > 1 && Math.min(q.bottom, z.bottom) - Math.max(q.top, z.top) > 1) bad.push(id + ' ' + x.tagName + ' on ' + k); } } } return bad; }, said);
      ok(said.length === 7 && !r.length, at + 'the seven beats', [said.length, r]);
      await p.evaluate(() => { const m = RP.G.mission; m.end = 'case'; m.step = 5; m.tl.bye = 0; __RP__.step(90); }); r = await p.evaluate(() => { const c = document.querySelector('#results .card').getBoundingClientRect(); return [RP.G.over, c.left >= 0, c.right <= innerWidth + 1, document.querySelectorAll('#resGoals .goal').length]; }); ok(r[0] && r[1] && r[2] && r[3] === 3, at + 'the results', r); await shot('won');
      await p.context().close();
    }
  }
});
