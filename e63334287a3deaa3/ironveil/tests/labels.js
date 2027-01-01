/* WWII: Frontline: on a computer nothing in the picture is printed through anything else. A goal's marker, and the name over a man of the squad, fade out while a notice, the red words
   ("CHECKPOINT"), a hint, a prompt or a line on the radio is up where they stand, and come back when it has gone. A goal's marker takes its place from a man's name, and of two men in line
   the nearer keeps his. Clear of all that they are drawn as before.
   Warzone's letters fade under words too, but never under a man of yours or he under them: his name is all that tells you he is a friend, so the letter moves over it.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/labels.js */
const { chromium } = require('playwright');
const HOME = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=bridge';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
const DB = require('./fakedb.js')(), ONLINE = HOME.replace(/ironveil.*/, 'warzone/?map=hamlet');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.setDefaultTimeout(300000); p.on('pageerror', (e) => errs.push(e.message)); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.goto(HOME); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { polling: 200 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; MO.save.settings.hints = false; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { polling: 100 });
  await p.evaluate(() => { for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); for (let i = 0; i < 40; i++) __mo.step(5); });
  for (const [w, h] of [[960, 540], [1440, 900], [1728, 1000], [2560, 1440]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const r = await p.evaluate(() => { const $ = (id) => document.getElementById(id), H = MO.hud, cam = MO.R.camera, bad = [], men = MO.squad.list.filter((f) => f.alive), size = () => { dispatchEvent(new Event('resize')); __mo.step(1); };
      size(); const hintWas = $('h-hint').textContent, frames = (n) => { for (let i = 0; i < n; i++) { for (const [f, q] of at) { f.x = q.x; f.y = q.y; f.z = q.z; } H.update(1 / 60); } }, at = new Map();
      // where in the world a thing stands to be drawn at this place in the picture, so far off
      const world = (x, y, d) => { const v = new THREE.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(cam).sub(cam.position).normalize(); return { x: cam.position.x + v.x * d, y: cam.position.y + v.y * d, z: cam.position.z + v.z * d }; };
      const words = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, hit = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1;
      const seen = (e) => !!e && e.style.display !== 'none' && +getComputedStyle(e).opacity > 0.05, tag = (f) => document.querySelectorAll('.h-tag')[MO.squad.list.indexOf(f)], mark = () => document.querySelector('.h-mark');
      const away = () => { for (const f of MO.squad.list) at.set(f, { x: cam.position.x + 500, y: 0, z: cam.position.z }); }, goal = (x, y) => { const q = world(x, y, 45); q.label = 'Marcel'; H.setMarks([q]); }, man = (f, x, y, d) => { const q = world(x, y, d); q.y -= 2.02 - f.crouch * 0.45; at.set(f, q); };
      const clear = () => { MO.time += 9; $('h-wave').className = 'h-wave'; $('h-hint').classList.remove('on'); H.prompt('', 0); H.quiet(); H.setMarks([]); away(); frames(40); }, still = () => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 1000; } };
      const up = { notice: ['h-msg', () => H.msg('Stop the runner before he reaches the guns')], 'red words': ['h-wave', () => H.wave('Checkpoint')], hint: ['h-hint', () => { $('h-hint').textContent = 'Press V to hit a man who is close with the butt of your gun'; $('h-hint').classList.add('on'); }],
        prompt: ['h-prompt', () => H.prompt('Hold E to plant the charge', 0.4)], radio: ['r-txt', () => H.say('Cpl. Dunning', 'Two of them behind the wall by the gate, and one more up at the window.')] };
      const name = men[0]; let tried = 0;
      for (const k in up) { const e = $(up[k][0]);
        // the middle of the words, and both ends of them
        clear(); up[k][1](); frames(3); still(); const box = words(e); if (!box.width) { bad.push(k + ' was not up'); continue; }
        for (const fx of [0.03, 0.5, 0.97]) { const x = box.left + box.width * fx, y = (box.top + box.bottom) / 2;
          clear(); goal(x, y); frames(30); if (!seen(mark())) bad.push(k + ': no marker with no words up'); const free = words(mark()); up[k][1](); frames(1); still(); frames(40); const said = words(e);
          if (hit(free, said)) { tried++; if (seen(mark()) && hit(words(mark()), said)) bad.push('a marker through the ' + k); } clear(); goal(x, y); frames(40); if (!seen(mark())) bad.push(k + ': the marker did not come back');
          clear(); man(name, x, y + 4, 12); frames(30); if (!seen(tag(name))) bad.push(k + ': no name with no words up'); const was = words(tag(name)); up[k][1](); frames(1); still(); frames(40);
          if (hit(was, words(e))) { tried++; if (seen(tag(name)) && hit(words(tag(name)), words(e))) bad.push('a name through the ' + k); } const keep = at.get(name); clear(); at.set(name, keep); frames(40); if (!seen(tag(name))) bad.push(k + ': the name did not come back'); } }
      if (tried < 20) bad.push('only ' + tried + ' tried');
      // a marker on a man's name, and one man behind another
      const x = innerWidth * 0.4, y = innerHeight * 0.42; clear(); goal(x, y); man(name, x, y, 12); frames(40); if (!seen(mark())) bad.push('the marker gave way to a name'); if (seen(tag(name)) && hit(words(tag(name)), words(mark()))) bad.push('a marker through a name');
      clear(); man(name, x, y, 9); man(men[1], x + 6, y + 3, 16); frames(40); if (!seen(tag(name))) bad.push('the nearer man lost his name'); if (seen(tag(men[1])) && hit(words(tag(name)), words(tag(men[1])))) bad.push('a name through a name');
      // clear of each other all of them stand
      clear(); up.notice[1](); up.radio[1](); goal(innerWidth * 0.7, innerHeight * 0.4); man(name, innerWidth * 0.3, innerHeight * 0.45, 9); man(men[1], innerWidth * 0.45, innerHeight * 0.45, 12); frames(40); if (!seen(mark()) || !seen(tag(name)) || !seen(tag(men[1]))) bad.push('one was hidden with nothing near it');
      // and none blinks while the words stay
      clear(); { const q = words($('h-msg')); let turns = 0, on = true; goal(q.left + q.width / 2, q.top + 8); frames(20); H.msg('Stop the runner before he reaches the guns'); for (let i = 0; i < 120; i++) { frames(1); if (i % 12 === 0) still(); const s = seen(mark()); if (s !== on) { turns++; on = s; } } if (turns > 1) bad.push('the marker blinked ' + turns + ' times'); }
      clear(); $('h-hint').textContent = hintWas; return { men: men.length, tried: tried, bad: [...new Set(bad)] }; });
    check(!r.bad.length, w + 'x' + h + ': nothing printed through anything else (' + r.tried + ' tried, ' + r.men + ' men)', r.bad); }
  // Warzone: a letter over the name of a man of yours
  { const q = await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } })).newPage(); q.setDefaultTimeout(300000); q.on('pageerror', (e) => errs.push(e.message)); await DB.attach(q); await q.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await q.addInitScript(require('./online.js'));
    await q.addInitScript((db) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0, hints: false }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {}
      const auth = { currentUser: { uid: 'ua' }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, DB.script);
    await q.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await q.goto(ONLINE); await q.waitForFunction(() => window.__ready); await q.evaluate(() => { MO.R.render = () => {}; MO.mp._.TV.afk = 1e9; });
    await q.fill('#mp-name', 'Alder'); await q.click('#mp-go'); await q.waitForFunction(() => MO.mp.state === 'lobby'); await q.click('#mp-start'); await q.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play' && MO.squad.list.some((f) => f.alive && f.name));
    const r = await q.evaluate(() => { window.requestAnimationFrame = () => 0; const H = MO.hud, cam = MO.R.camera, f = MO.squad.list.find((f) => f.alive && f.name), bad = [], i = MO.squad.list.indexOf(f); cam.updateMatrixWorld(); MO.player.aimK = 0;
      const world = (x, y, d) => { const v = new THREE.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(cam).sub(cam.position).normalize(); return { x: cam.position.x + v.x * d, y: cam.position.y + v.y * d, z: cam.position.z + v.z * d }; };
      const words = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, hit = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1, seen = (e) => !!e && e.style.display !== 'none' && +getComputedStyle(e).opacity > 0.05;
      const at = world(720, 470, 12); at.y -= 2.02 - f.crouch * 0.45; const frames = (n) => { for (let j = 0; j < n; j++) { for (const o of MO.squad.list) if (o !== f) { o.x = cam.position.x + 500; } f.x = at.x; f.y = at.y; f.z = at.z; H.update(1 / 60); } }; let tried = 0;
      for (const [dx, dy] of [[0, -6], [0, 6], [14, 0], [-20, 10], [0, 24]]) { const g = world(720 + dx, 458 + dy, 40); g.label = 'A'; g.col = '#5aa0e0'; g.cls = 'us'; H.setMarks([g]); H.quiet(); MO.time += 9; frames(40); const m = document.querySelector('.h-mark'), t = document.querySelectorAll('.h-tag')[i]; tried++;
        if (!seen(m)) bad.push('the letter went'); if (!seen(t)) bad.push('his name went'); for (const e of m.children) if (e.textContent && hit(e.getBoundingClientRect(), words(t))) bad.push('the letter is on his name at ' + [dx, dy]); }
      const w = document.getElementById('h-msg'); MO.hud.msg('Your team has taken the strongpoint'); frames(1); const b = words(w), g = world((b.left + b.right) / 2, (b.top + b.bottom) / 2, 40); g.label = 'A'; g.col = '#5aa0e0'; g.cls = 'us'; H.setMarks([g]); frames(60); if (seen(document.querySelector('.h-mark'))) bad.push('the letter through a notice'); MO.time += 9; frames(60); if (!seen(document.querySelector('.h-mark'))) bad.push('the letter did not come back');
      return { bad: bad, tried: tried }; });
    check(!r.bad.length, 'Warzone: a letter is not on the name of a man of yours, and both stay (' + r.tried + ' tried)', r.bad); }
  // the grenade warning and the "hold E" words, both up at once: neither may cover the other, the crosshair or the arrow
  const over = []; for (const [w, h] of [[1280, 640], [1440, 789], [1728, 990], [1920, 1080]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400);   // (the HUD is scaled again a moment after the window changes)
    over.push(...await p.evaluate(([w, h]) => { const $ = (i) => document.getElementById(i), n = $('h-nade'), box = (e) => e.getBoundingClientRect(), hit = (a, c) => a.width && c.width && a.top < c.bottom && c.top < a.bottom && a.left < c.right && c.left < a.right;
      MO.hud.prompt('Hold to plant the charge', 0.4); n.classList.add('on'); n.lastElementChild.textContent = 'Grenade! Get away'; n.firstElementChild.style.transform = '';
      const words = box(n.lastElementChild), mid = { top: innerHeight / 2 - 20, bottom: innerHeight / 2 + 20, left: innerWidth / 2 - 20, right: innerWidth / 2 + 20, width: 40 }, with_ = { prompt: box($('h-prompt')), crosshair: mid, arrow: box(n.firstElementChild) };
      const bad = words.width ? Object.keys(with_).filter((k) => hit(words, with_[k])).map((k) => w + 'x' + h + ' ' + k) : [w + 'x' + h + ' no warning']; MO.hud.prompt('', 0); n.classList.remove('on'); return bad; }, [w, h])); }
  check(!over.length, 'the grenade warning covers neither the prompt, the crosshair nor its own arrow', over);
  check(!errs.length, 'no errors on the page', errs); await b.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
