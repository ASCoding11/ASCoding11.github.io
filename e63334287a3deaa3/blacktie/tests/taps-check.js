/*
 * Agent 00X on a phone, with real taps: `node e63334287a3deaa3/blacktie/tests/taps-check.js [part]`.
 * Everything that opens is opened by a tap on what a player would tap, and shut again by a tap on something they can see:
 * the finger lands in the middle of the button, and the button has to be the thing on top there. A button further down is
 * only counted when its screen can be scrolled by hand. The game is never told to open or shut anything.
 *   390x844, 844x390, 568x320   each in English and Spanish
 * SHOTS=<folder> keeps a picture of every screen.
 */
const { ok, page, run } = require('./lib');
const part = (w, h) => async b => {
  for (const lang of ['en', 'es']) {
    const name = w + 'x' + h + '-' + lang, p = await page(b, { w, h, touch: true, query: '&locker=1', init: l => localStorage.setItem('lang:v1', l), arg: lang });
    await p.evaluate(() => { RP._noDraw = true; }); await p.waitForFunction(() => document.getElementById('btnLocker'), null, { timeout: 60000 });
    const step = (n = 4) => p.evaluate(n => { __RP__.step(n); }, n);
    // where a finger would go for it, or why it can't
    const find = s => p.evaluate(s => {
      const e = [...document.querySelectorAll(s)].find(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed' && e.getClientRects().length); if (!e) return { no: 'not there' };
      const at = () => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, w: Math.round(r.width), h: Math.round(r.height), in: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 }; };
      let q = at(), rolled = false;
      if (!q.in) { let u = e.parentElement; while (u && !(/auto|scroll/.test(getComputedStyle(u).overflowY) && u.scrollHeight > u.clientHeight + 1)) u = u.parentElement; if (!u) return { no: 'off the screen, and nothing scrolls', q }; const r = e.getBoundingClientRect(), f = u.getBoundingClientRect(); u.scrollTop += r.top - f.top - (f.height - r.height) / 2; q = at(); rolled = true; if (!q.in) return { no: 'scrolled, and still off the screen', q }; }
      const top = document.elementFromPoint(q.x, q.y); if (!top || !e.contains(top)) return { no: 'covered by ' + (top ? top.tagName + '#' + top.id + '.' + top.className : 'nothing'), q };
      return { x: q.x, y: q.y, w: q.w, h: q.h, rolled };
    }, s);
    const now = () => p.evaluate(() => { const s = document.querySelector('.screen:not([hidden])'); return document.getElementById('wheel').classList.contains('on') ? 'wheel' : s ? s.id : ''; });
    const tap = async (s, want, what) => {
      const q = await find(s); if (q.no) { ok(false, name + ' ' + what + ': ' + s + ' can be tapped', q); return false; }
      await p.touchscreen.tap(q.x, q.y); await p.waitForTimeout(150); await step(); await p.waitForTimeout(50);
      const is = await now(); ok(is === want, name + ' ' + what, [s, 'wanted ' + want, 'got ' + is]); if (Math.min(q.w, q.h) < 30) ok(false, name + ' ' + what + ': ' + s + ' is big enough for a finger', q);
      if (process.env.SHOTS && want) await p.screenshot({ path: `${process.env.SHOTS}/${name}-${what.replace(/\W+/g, '_')}.png`, timeout: 120000 });
      return is === want;
    };
    const both = async (open, there, shut, back, what) => { if (await tap(open, there, what + ' opens')) await tap(shut, back, what + ' shuts'); };
    // the title's screens
    await both('#btnPlay', 'missions', '#missionsBack', 'title', 'missions'); await both('#btnSettings', 'settings', '#setBack', 'title', 'settings'); await both('#btnControls', 'controls', '#ctlBack', 'title', 'controls'); await both('#btnLocker', 'locker', '#lockerDone', 'title', 'locker');
    // the last card of the list, and a job
    await tap('#btnPlay', 'missions', 'missions again'); const jobs = await p.evaluate(() => { const j = [...document.querySelectorAll('#missionList .job')].pop(); j.id = 'lastJob'; document.querySelector('#missionList .mcard:not(.day)').id = 'firstCard'; return j.dataset.m; });
    await tap('#lastJob', '', 'the last job starts'); ok(await p.evaluate(() => RP.G.running && RP.G.mission.id) === jobs, name + ' the job tapped is the job played', jobs);
    await tap('#tPause', 'pause', 'pause in a job'); await tap('#pQuit', 'pause', 'quit asks'); await tap('#pNo', 'pause', 'no'); await tap('#pQuit', 'pause', 'quit asks again'); await tap('#pYes', 'title', 'quit');
    // in a mission
    await tap('#btnPlay', 'missions', 'missions once more'); await p.evaluate(() => { document.querySelector('#missionList .mcard:not(.day)').id = 'firstCard'; }); await tap('#firstCard', '', 'the first mission starts');
    await both('#tMap', 'map', '#mapBack', '', 'the map from play'); await both('#tPause', 'pause', '#pResume', '', 'pause');
    await tap('#tPause', 'pause', 'pause again'); await both('#pMap', 'map', '#mapBack', 'pause', 'the map from pause'); await both('#pSettings', 'settings', '#setBack', 'pause', 'settings from pause'); await both('#pControls', 'controls', '#ctlBack', 'pause', 'controls from pause'); await tap('#pResume', '', 'back to play');
    // the weapons, which open while the button is held or at a tap
    await both('#tWheel', 'wheel', '#wClose', '', 'weapons');
    // the end screens: lost, then won
    const end = async (won, extra) => { await p.evaluate(won => { RP.G.player.hp = 1e9; if (won) { const m = RP.G.mission; m.step = m.def.steps.length - 1; m.def = Object.assign({}, m.def, { steps: m.def.steps.map(s => Object.assign({}, s, { check: () => true })) }); } else RP.Run.lose('Mission failed', 'A reason'); }, won); for (let i = 0; i < 40 && await now() !== 'results'; i++) await step(20); ok(await now() === 'results', name + ' the end screen comes up', won); };
    await end(false); await tap('#resRetry', '', 'retry after a loss'); await end(false); await tap('#resMenu', 'title', 'the title after a loss');
    await tap('#btnPlay', 'missions', 'to play again'); await p.evaluate(() => { document.querySelector('#missionList .mcard:not(.day)').id = 'firstCard'; }); await tap('#firstCard', '', 'the first mission again');
    await end(true); await tap('#resNext', '', 'the next mission after a win'); await end(true); await tap('#resRetry', '', 'play again after a win'); await end(true); await tap('#resMenu', 'title', 'the title after a win');
    // free roam, and the first visit's note
    await tap('#btnFree', '', 'free roam starts'); await both('#tMap', 'map', '#mapBack', '', 'the map in free roam'); await both('#tPause', 'pause', '#pResume', '', 'pause in free roam');
    await p.evaluate(() => { document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== 'note'; }); document.getElementById('hud').hidden = document.getElementById('touch').hidden = true; }); await tap('#noteOk', 'title', 'the note shuts');
    console.log(name, 'done'); await p.context().close();
  }
};
run({ upright: part(390, 844), sideways: part(844, 390), small: part(568, 320) });
