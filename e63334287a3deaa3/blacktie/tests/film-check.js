// The films before and after each story mission (js/cine.js, js/story.js): NODE_PATH=$(npm root -g) node e63334287a3deaa3/blacktie/tests/film-check.js [open|close|skip|menu|fit]
// open: every opening from start to end, the camera never inside anything, and the mission afterwards exactly as it is without a film.
// close: a won mission ends on its last shot and the results come up over it. skip: every way to skip, and the slide a skipped opening goes to. menu: once by itself, then
// only when asked for, and the saved game untouched. fit: no words over one another or off the screen, in both languages.
const { ok, page, run } = require('./lib');
const MISSIONS = ['villa', 'piazza', 'chase', 'tail', 'door'];

// in the page: what a mission looks like as it begins, how a film is run, and what is in the camera's way
function helpers() {
  window.FC = {
    snap() {
      const RP = window.RP || __RP__.RP, G = RP.G, p = G.player, n = v => Math.round(v * 100) / 100, at = e => [n(e.pos.x), n(e.pos.y), n(e.pos.z)], c = RP.R.camera, d = new THREE.Vector3(); c.getWorldDirection(d);
      return {
        player: [at(p), n(p.yaw), p.state, p.hp, p.armour, p.cur, Object.keys(p.inv).sort().join(), !!p.vehicle, !!p.cover, !!p.gaze, p.actor.root.visible],
        guards: G.guards.map(g => [g.type, at(g), Math.round(Math.cos(g.yaw) * 10) / 10, g.state, g.alive]), people: G.civilians.map(q => [at(q), q.state, !!q.away, !!q._put]),
        cars: RP.Vehicles.list.filter(v => !v.traffic).map(v => [v.type, n(v.pos.x), n(v.pos.z), n(v.yaw), n(v.v), Math.round(v.hp), !!v.film, !!v.driver]), items: RP.Items.list.map(i => [i.kind, i.g.visible]),
        camera: [n(c.position.x), n(c.position.y), n(c.position.z), n(d.x), n(d.y), n(d.z), n(c.fov)], ents: G.ents.length, time: n(G.time), step: G.mission.step, alert: RP.Alert.level,
        look: [RP.R.focus.y, RP.Cine.far, RP.Cine.mood, RP.Cam.fp, document.body.className.split(' ').filter(s => s !== 'padnav').sort().join(' ')]
      };
    },
    // a mission begins, always with the same dice; `plain`: and what it looks like without a film, the camera at rest, one step into play
    begin(id, step) { let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; __RP__.start(id, step || 0); },
    plain(id, step) { const RP = __RP__.RP; FC.begin(id, step); for (let i = 0; i < 90; i++) RP.Cam.update(1 / 30, RP.G.player); __RP__.step(1); return FC.snap(); },
    differs(a, b) { const o = {}; Object.keys(a).forEach(k => { const x = JSON.stringify(a[k]), y = JSON.stringify(b[k]); if (x === y) return; const A = a[k], B = b[k], d = o[k] = []; for (let i = 0; i < Math.max(A.length || 1, B.length || 1) && d.length < 4; i++) { const u = JSON.stringify(A.length ? A[i] : A), v = JSON.stringify(B.length ? B[i] : B); if (u !== v) d.push([i, u, v]); } }); return o; },
    // is the camera in a wall, under the ground or under water?
    inside() { const RP = __RP__.RP, W = RP.W, c = RP.R.camera.position; if (![c.x, c.y, c.z].every(isFinite)) return 'nowhere'; if (c.y < W.water + 0.25 && W.terrainH(c.x, c.z) < 0) return 'the sea'; const b = W.blocked(c.x, c.y - 0.1, c.z, 0.1, 0.2); return b === true ? 'the ground' : b ? b.kind || 'a box' : ''; },
    film(id, which, dt, each) {
      const RP = __RP__.RP, o = { ended: 0, words: [], bad: {}, shots: 0 }; let n = 0, was = -1;
      if (!RP.Cine[which === 'close' ? 'close' : 'play'](id, () => { o.ended++; })) { o.none = true; return o; }
      while (RP.Cine.on && n++ < 4000) {
        const s = RP.Cine.shot(); if (s.i !== was) { was = s.i; o.shots++; } if (s.time > s.len + 1) break; o.len = s.len;
        const b = FC.inside(); if (b) { const k = b + ' in shot ' + s.i; o.bad[k] = o.bad[k] || [+s.t.toFixed(2), RP.R.camera.position.toArray().map(v => +v.toFixed(2))]; }
        const t = document.querySelector('#fSay.on'); if (t && o.words[o.words.length - 1] !== t.textContent) o.words.push(t.textContent);
        if (each && each(s, o) === false) break; __RP__.step(1, dt);
      }
      o.n = n; return o;
    }
  };
}
const open = async (b, o = {}) => { const p = await page(b, Object.assign({ init: helpers }, o)); await p.waitForFunction('window.__late', null, { timeout: 90000 }); return p; };

run({
  // ------------------------------------------------------------------ the openings, all the way through
  async open(b) {
    for (const id of MISSIONS) {
      const p = await open(b);
      const r = await p.evaluate(id => {
        const RP = __RP__.RP, save = localStorage.getItem('blacktie:save'); RP._noDraw = true; const plain = FC.plain(id); FC.begin(id);
        const f = FC.film(id, 'open', 1 / 60), now = FC.snap(), said = document.querySelectorAll('#film.on').length; __RP__.step(150);
        return { f, diff: FC.differs(plain, now), said, save: save === localStorage.getItem('blacktie:save'), note: JSON.parse(localStorage.getItem('blacktie:films') || '{}'), runs: RP.G.running && !RP.G.paused && RP.G.time > 2, state: RP.G.player.state };
      }, id);
      ok(r.f.ended === 1 && r.f.shots >= 3 && r.f.len > 12 && r.f.len < 32, id + ': the opening runs to its end', r.f); ok(!Object.keys(r.f.bad).length, id + ': the camera is never inside anything', r.f.bad);
      ok(r.f.words.length >= 3 && r.f.words.every(w => /^Radio/.test(w)), id + ': something is said', r.f.words);
      ok(!Object.keys(r.diff).length, id + ': the mission begins as it does without a film', r.diff); ok(!r.said && r.runs && r.state === 'move', id + ': and play goes on', r);
      ok(r.save, id + ': the saved game is not touched'); ok(r.note[id] === 1, id + ': it is noted as watched', r.note); await p.context().close();
    }
  },

  // ------------------------------------------------------------------ the last shots
  async close(b) {
    for (const [id, end] of [['villa'], ['villa', 'seen'], ['piazza'], ['chase'], ['tail', 'case'], ['tail', 'door'], ['door']]) {
      const p = await open(b), name = id + (end ? ', ' + end : '');
      const r = await p.evaluate(([id, end]) => {
        const RP = __RP__.RP, G = RP.G, def = RP.missions.list[id], o = {}, up = () => !document.getElementById('results').hidden; RP._noDraw = true; __RP__.start(id, def.steps.length - 1); __RP__.step(40);
        if (end === 'seen') G.mission.unseen = false; else if (end) G.mission.end = end; const at = G.player.pos.clone();
        const last = def.steps[def.steps.length - 1], check = last.check, win = () => { last.check = () => true; __RP__.step(1); last.check = check; };
        RP.test = false; win(); let n = 0; while (!RP.Cine.on && !up() && n++ < 200) __RP__.step(1); o.began = RP.Cine.on; o.after = n; o.early = up(); o.film = document.body.classList.contains('film');
        const words = [], bad = {}; let t = 0, res = 0;
        for (n = 0; n < 700 && RP.Cine.on; n++) { __RP__.step(1, 1 / 30); t += 1 / 30; const s = document.querySelector('#fSay.on'); if (s && !words.includes(s.textContent)) words.push(s.textContent); if (up() && !res) res = t; const b = FC.inside(); if (b) bad[b] = bad[b] || [+t.toFixed(1), RP.R.camera.position.toArray().map(v => +v.toFixed(1))]; }
        o.res = res; o.words = words; o.bad = bad; o.on = RP.Cine.on; o.up = up(); o.hud = document.body.classList.contains('film'); o.best = !!(RP.save.done[id] && RP.save.done[id].done); o.seen = 'seen' in RP.save || /"seen"/.test(localStorage.getItem('blacktie:save') || '');
        RP.test = true; document.getElementById('resRetry').click(); o.again = { on: RP.Cine.on, up: up(), run: G.running && !G.paused, step: G.mission.step }; __RP__.step(60); o.again.state = G.player.state; o.far = at.distanceTo(G.player.pos);
        // and once more, skipped: the results at once
        __RP__.start(id, def.steps.length - 1); __RP__.step(20); RP.test = false; win(); for (n = 0; n < 200 && !RP.Cine.on; n++) __RP__.step(1); __RP__.step(10); RP.Cine.press(); __RP__.step(2); o.not = up(); __RP__.step(30); RP.Cine.press(); __RP__.step(3); o.now = up(); RP.test = true;
        return o;
      }, [id, end]);
      ok(r.began && !r.early && r.after > 20 && r.after < 120 && r.film, name + ': the last shot follows the win', r); ok(!Object.keys(r.bad).length, name + ': the camera is never inside anything', r.bad);
      ok(r.res > 4 && r.res < 16 && r.on && r.up && !r.hud, name + ': the results come up while it runs on', { res: r.res, on: r.on, up: r.up }); ok(r.best && !r.seen, name + ': the win is saved, and nothing else', r);
      ok(!r.again.on && !r.again.up && r.again.run && r.again.step === 0, name + ': Play again leaves it', r.again); ok(!r.not && r.now, name + ': one press brings the results at once, but not in the first half second', [r.not, r.now]); await p.context().close();
    }
  },

  // ------------------------------------------------------------------ skipping
  async skip(b) {
    const pad = () => { window.__pad = null; navigator.getGamepads = () => [window.__pad]; };
    for (const [how, touch] of [['Enter', 0], ['Space', 0], ['Escape', 0], ['pad', 0], ['click', 0], ['tap', 1]]) {
      const p = await open(b, { touch: !!touch, w: 844, h: 390 }); await p.evaluate(pad);
      await p.evaluate(() => { RP = __RP__.RP; RP._noDraw = true; window.PLAIN = FC.plain('piazza'); FC.begin('piazza'); window.ENDED = 0; RP.Cine.play('piazza', () => { ENDED++; }); __RP__.step(20); });
      const once = async last => {   // last: play begins with this press, so not a step more than it takes
        if (how === 'click') await p.click('#fSkip'); else if (how === 'tap') await p.tap('#fSkip'); else if (how === 'pad') await p.evaluate(last => { const B = i => ({ pressed: i === 0, value: +(i === 0) }), P = on => ({ connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (q, i) => on ? B(i) : { pressed: false, value: 0 }) }); window.__pad = P(false); __RP__.step(2); window.__pad = P(true); __RP__.step(last ? 1 : 2); window.__pad = P(false); }, last);
        else await p.keyboard.press(how); if (last) return; return p.evaluate(() => { __RP__.step(2); return { on: RP.Cine.on, text: document.getElementById('fSkip').innerText.trim().replace(/\s+/g, ' ') }; });
      };
      if (how !== 'click' && how !== 'tap') {
        const one = await once(), t = await p.evaluate(() => { const a = RP.Cine.shot().time; __RP__.step(30); return RP.Cine.shot().time - a; }); ok(one.on && t > 0.4 && (how === 'pad' ? /^Skip A$/ : /^Skip Space$/).test(one.text), how + ': a press in the first half second does nothing', [one, t]);
      } else { const s = await p.evaluate(() => { const r = document.getElementById('fSkip').getBoundingClientRect(); return [document.getElementById('fSkip').innerText.trim(), Math.round(r.height), Math.round(innerHeight - r.bottom), Math.round(innerWidth - r.right)]; }); ok(/^Skip/.test(s[0]) && s[1] >= (touch ? 44 : 32) && s[2] >= 0 && s[3] >= 0, how + ': a button to hit', s); }
      await once(); const sl = await p.evaluate(() => { __RP__.step(30); const e = document.getElementById('fSlide'); return { on: RP.Cine.on, up: e.classList.contains('on'), words: [...e.children].map(c => c.textContent), text: document.getElementById('fSkip').innerText.trim(), dark: document.getElementById('fDark').style.opacity }; });
      ok(sl.on && sl.up && sl.words[1] === "Saint's Square" && sl.words[2].length > 20 && sl.words[3].length > 20 && /^Go on/.test(sl.text) && sl.dark === '1', how + ': one press, and the slide says what matters', sl);
      await once(true); const r = await p.evaluate(() => { let n = 0; while (RP.Cine.on && n++ < 60) __RP__.step(1); while (RP.G.time < 0.01) __RP__.step(1); const s = FC.snap(); return { n, ended: ENDED, diff: FC.differs(PLAIN, s), run: RP.G.running && !RP.G.paused, note: localStorage.getItem('blacktie:films') }; });
      ok(r.ended === 1 && r.n < 5 && r.run, how + ': the next press begins play', r); ok(!Object.keys(r.diff).length, how + ': the mission begins as it does without a film', r.diff); ok(/"piazza":1/.test(r.note), how + ': skipped counts as watched', r.note);
      const j = await p.evaluate(() => { const y = RP.G.player.pos.y; let up = 0; for (let i = 0; i < 40; i++) { __RP__.step(1); up = Math.max(up, RP.G.player.pos.y - y); } return { up, state: RP.G.player.state }; }); ok(j.up < 0.2 && j.state === 'move', how + ': the press does nothing in the game', j); await p.context().close();
    }
    // nobody presses anything: the slide goes by itself, after long enough to read it, and the world waits
    for (const id of MISSIONS) {
      const p = await open(b), r = await p.evaluate(id => { const RP = __RP__.RP; RP._noDraw = true; const plain = FC.plain(id), o = { ended: 0, n: 0 }; FC.begin(id); RP.Cine.play(id, () => { o.ended++; }); __RP__.step(400); RP.Cine.press(); __RP__.step(30); o.up = document.querySelectorAll('#fSlide.on').length; while (RP.Cine.on && o.n++ < 1500) __RP__.step(1); while (RP.G.time < 0.01) __RP__.step(1); o.gone = !document.querySelectorAll('#fSlide.on').length; o.diff = FC.differs(plain, FC.snap()); return o; }, id);
      ok(r.up === 1 && r.ended === 1 && r.gone && r.n > 360 && r.n < 800, id + ': the slide goes by itself', r); ok(!Object.keys(r.diff).length, id + ': skipped in the middle, the mission begins as it does without a film', r.diff); await p.context().close();
    }
    // the mission is left, or started again, in the middle of a film: nothing of it stays
    const p = await open(b), r = await p.evaluate(() => { const RP = __RP__.RP; RP._noDraw = true; const plain = FC.plain('villa'), o = {}; for (const at of [1, 7, 12, 18]) { FC.begin('villa'); RP.Cine.play('villa', () => { o.called = at; }); __RP__.step(at * 60); const on = RP.Cine.on; const s = FC.plain('villa'), d = FC.differs(plain, s); if (!on || Object.keys(d).length || RP.Cine.on) o['at ' + at] = [on, d]; } return o; });
    ok(!Object.keys(r).length, 'started again in the middle of a film', r);
  },

  // ------------------------------------------------------------------ from the menu, as it is played
  async menu(b) {
    for (const touch of [false, true]) {
      const p = await open(b, { touch, w: 844, h: 390 }), who = touch ? 'phone' : 'computer';
      await p.evaluate(() => { RP = __RP__.RP; RP._noDraw = true; document.getElementById('view').requestPointerLock = null; RP.test = false; });   // (from here on the game runs by itself)
      const list = async () => { await p.evaluate(() => document.getElementById('btnPlay').click()); return p.evaluate(() => [...document.querySelectorAll('.mfilm')].map(e => e.dataset.f)); }, card = '#missionList .mcard[data-m=piazza]', T = { timeout: 90000 };
      const quit = async () => { await p.evaluate(() => { RP.emit('wantPause'); document.getElementById('pQuit').click(); document.getElementById('pYes').click(); }); await p.waitForFunction(() => !RP.G.running, null, T); };
      const save = await p.evaluate(() => localStorage.getItem('blacktie:save')); let l = await list(); ok(!l.length, who + ': no button before a film has been seen', l);
      await p.click(card); await p.waitForFunction(() => RP.Cine.on, null, T); ok(await p.evaluate(() => document.body.classList.contains('film') && getComputedStyle(document.getElementById('hud')).opacity === '0' && document.getElementById('missions').hidden), who + ': the first start plays the film');
      await p.waitForFunction(() => RP.Cine.shot() && RP.Cine.shot().time > 0.5, null, T); if (touch) await p.tap('#fSkip'); else { await p.keyboard.press('Space', { delay: 60 }); } await p.waitForFunction(() => document.querySelector('#fSlide.on'), null, T); if (touch) await p.tap('#fSkip'); else await p.keyboard.press('Space', { delay: 60 });
      await p.waitForFunction(() => !RP.Cine.on && RP.G.running && RP.G.time > 0.3, null, T); ok(await p.evaluate(() => !RP.G.paused && RP.G.mission.id === 'piazza' && !document.body.classList.contains('film')), who + ': and then the mission runs'); await quit();
      l = await list(); ok(l.join() === 'piazza', who + ': now its card has the button', l); await p.click(card); await p.waitForFunction(() => RP.G.running && RP.G.time > 0.2, null, T); ok(await p.evaluate(() => !RP.Cine.on), who + ': the second start goes without'); await quit();
      await list(); if (touch) await p.tap('.mfilm[data-f=piazza]'); else await p.click('.mfilm[data-f=piazza]'); await p.waitForFunction(() => RP.Cine.on && RP.Cine.shot().time > 0.3, null, T); ok(true, who + ': asked for, it plays again');
      // left in the middle of it: Esc lets the mouse go, which is a press; the menu's way out works too
      await p.evaluate(() => RP.Cine.skip()); await p.waitForFunction(() => !RP.Cine.on && RP.G.running, null, T); await quit(); ok(await p.evaluate(s => localStorage.getItem('blacktie:save') === s, save), who + ': the saved game is as it was'); await p.context().close();
    }
  },

  // ------------------------------------------------------------------ the words have room
  async fit(b) {
    for (const [w, h, touch] of [[1366, 768, 0], [844, 390, 1], [568, 320, 1], [390, 844, 1], [320, 568, 1]]) for (const lang of ['en', 'es']) {
      const p = await open(b, { w, h, touch: !!touch }); await p.addStyleTag({ content: '#film, #film * { transition: none !important }' }); await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(([list, lang]) => {
        const RP = __RP__.RP, out = {}; let n = 0, words = 0, slides = 0; RP._noDraw = true; if (lang === 'es') BackRoomLang.set('es');
        const box = e => { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; }, cut = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
        const look = (id, s) => { const L = []; const say = document.querySelector('#fSay.on > div'), title = document.querySelector('#fTitle.on'), skip = document.getElementById('fSkip'); if (say) { L.push(['said', box(say)]); words++; } if (title) L.push(['title', box(title)]); const slide = [...document.querySelectorAll('#fSlide.on > *')].slice(0, 4); slide.forEach((e, i) => L.push(['slide ' + i, box(e)])); if (getComputedStyle(skip).visibility === 'visible') L.push(['skip', box(skip)]); n++;
          L.forEach(a => { if (a[1].l < 0 || a[1].t < 0 || a[1].r > innerWidth + 0.5 || a[1].b > innerHeight + 0.5) out[id + ' ' + a[0] + ' off the screen'] = [s.i, a[1]]; L.forEach(q => { if (a[0] < q[0] && cut(a[1], q[1])) out[id + ' ' + a[0] + ' over ' + q[0]] = [s.i, say && say.textContent]; }); }); };
        for (const id of list) { __RP__.start(id, 0); FC.film(id, 'open', 0.25, s => look(id, s)); __RP__.start(id, 0); FC.film(id, 'open', 0.25, s => { if (s.time > 1) RP.Cine.skip(); if (document.querySelector('#fSlide.on')) { look(id + ' (skipped)', s); slides++; return false; } }); RP.Cine.stop(); __RP__.start(id, RP.missions.list[id].steps.length - 1); __RP__.step(5); FC.film(id, 'close', 0.25, s => look(id + ' (end)', s)); RP.Cine.stop(); }
        return { out, n, words, slides };
      }, [MISSIONS, lang]);
      ok(r.n > 300 && r.words > 100 && r.slides === 5 && !Object.keys(r.out).length, `${w} x ${h}, ${lang}: every line has room`, r); await p.context().close();
    }
  }
});
