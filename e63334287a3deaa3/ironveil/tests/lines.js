/* WWII: Frontline: the words at the foot of the picture on a computer never lie on top of each other: the longest radio lines in the game with the longest
   notices ("Stop the runner..."), the longest prompt ("Hold E..."), the hint at the side, the radar and the ammunition, in English and Spanish, in windows from 960x540
   to 2560x1440. Nor does a goal's marker lie on a radio line: it stands just over it.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/lines.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const HOME = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=bridge', js = path.join(__dirname, '../js');
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
// every line the missions say, every notice and every prompt, from the source
const src = ['', 'maps/'].map((d) => fs.readdirSync(path.join(js, d)).filter((f) => f.endsWith('.js') && f !== 'mp.js').map((f) => fs.readFileSync(path.join(js, d, f), 'utf8')).join('\n')).join('\n');
const all = (re) => [...new Set([...src.matchAll(re)].map((m) => m[1].replace(/\\'/g, "'")))], Q = "'((?:[^'\\\\]|\\\\.)*)'";
const lines = all(new RegExp('\\bsay\\([A-Za-z_.]+, ' + Q, 'g')), notes = all(new RegExp('hud\\.msg\\(T?\\(?(?:MO\\.T\\()?' + Q, 'g')).concat(all(new RegExp("\\bsay\\('[a-z]+', " + Q, 'g'))), verbs = all(new RegExp('verb: ' + Q, 'g')).concat(['Hold to plant the charge']);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  console.log('       ' + lines.length + ' radio lines, ' + notes.length + ' notices, ' + verbs.length + ' prompts'); check(lines.length > 60 && notes.length > 4 && verbs.length > 2, 'the words were found in the source');
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), errs = []; p.setDefaultTimeout(300000); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.goto(HOME); await p.waitForFunction(() => window.__ready && MO.mission.state === 'title', null, { polling: 200 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { polling: 100 }); await p.evaluate(() => { for (let i = 0; i < 120 && MO.mission.state !== 'play'; i++) __mo.step(5); MO.enemies.clear(); MO.player.god = true; });
  for (const lang of ['en', 'es']) { await p.evaluate((l) => { BackRoomLang.set(l); }, lang);
    for (const [w, h] of [[960, 540], [1024, 700], [1280, 620], [1366, 768], [1440, 900], [1728, 1000], [1920, 1080], [2560, 1440]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(120);
      const r = await p.evaluate(async ([lines, notes, verbs]) => { const T = MO.T, long = (L, n) => L.slice().sort((a, c) => T(c).length - T(a).length).slice(0, n), $ = (id) => document.getElementById(id), bad = new Set(); let most = 0; dispatchEvent(new Event('resize'));
        const box = (e) => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return q; }, hit = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1;
        for (const l of long(lines, 3).concat('Move up.')) for (const n of long(notes, 2)) for (const v of long(verbs, 1)) { MO.hud.quiet(); __mo.step(1); MO.hud.say(T('Cpl. Dunning'), T(l)); __mo.step(1); MO.hud.msg(T(n)); MO.hud.prompt(T(v), 0.4); await new Promise((q) => setTimeout(q, 260));
          const it = { radio: box($('radio')), notice: box($('h-msg')), prompt: box($('h-prompt')), radar: $('h-radar').getBoundingClientRect(), rounds: $('h-am').parentElement.getBoundingClientRect() }, k = Object.keys(it); most = Math.max(most, Math.round(it.radio.height / parseFloat(getComputedStyle($('r-txt')).lineHeight) / (MO.uiK || 1)));
          for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) if (it[k[i]].width && it[k[j]].width && hit(it[k[i]], it[k[j]])) bad.add(k[i] + ' on ' + k[j]);
          for (const q of k) if (it[q].width && (it[q].left < 0 || it[q].right > innerWidth + 1 || it[q].bottom > innerHeight + 1)) bad.add(q + ' runs off the picture'); }
        // a goal's marker that would stand on the line stands just over it, one beside or above it stays where it is, and with no line up it is where the place is
        MO.hud.prompt('', 0); MO.hud.quiet(); __mo.step(1); const cam = MO.R.camera, K = MO.uiK || 1, put = (x, y) => { const d = new THREE.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(cam).sub(cam.position).normalize(); MO.hud.setMarks([{ x: cam.position.x + d.x * 40, y: cam.position.y + d.y * 40, z: cam.position.z + d.z * 40, label: 'Marcel' }]); __mo.step(1); return document.querySelector('.h-mark').getBoundingClientRect(); };
        const l0 = long(lines, 1)[0], saying = () => { MO.hud.quiet(); __mo.step(1); MO.hud.say(T('Cpl. Dunning'), T(l0)); __mo.step(1); return box($('radio')); }, R0 = saying(); let moved = 0;
        for (const fx of [0.02, 0.3, 0.5, 0.75, 0.98]) for (const fy of [0, 0.5, 1]) { const x = R0.left + R0.width * fx, y = R0.top + R0.height * fy; MO.hud.quiet(); __mo.step(1); const free = put(x, y); if (!hit(free, R0)) continue; saying(); const q = put(x, y); moved++; if (hit(q, R0)) bad.add('a goal on the line'); if (R0.top - q.bottom > 24 * K) bad.add('a goal far over the line'); if (Math.abs(q.left - free.left) > 2) bad.add('a goal moved sideways'); }
        if (moved < 8) bad.add('only ' + moved + ' goals tried'); { const y = R0.top - 90 * K; MO.hud.quiet(); __mo.step(1); const a = put(innerWidth / 2, y); saying(); const c = put(innerWidth / 2, y); if (Math.abs(a.top - c.top) > 2) bad.add('a goal clear of the line moved'); } MO.hud.setMarks([]);
        MO.hud.prompt('', 0); return { most: most, bad: [...bad] }; }, [lines, notes, verbs]);
      check(!r.bad.length, lang + ' ' + w + 'x' + h + ': up to ' + r.most + ' lines, nothing on top of anything', r.bad); if (process.env.SHOT && w === +process.env.SHOT) { await p.evaluate(() => MO.R.render(MO.time, 0.033)); await p.screenshot({ path: 'lines-' + lang + '.png' }); } } }
  check(!errs.length, 'no errors', errs); await b.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
