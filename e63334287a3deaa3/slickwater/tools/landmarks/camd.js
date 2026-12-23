/*
 * A camera on the landmarks that stays open, so a change to a file is seen in seconds and not in a minute.
 *   node tools/landmarks/camd.js [pages=3] [port=8973] &            needs the web server on the repo's root (port 8971)
 *   curl -s localhost:8973 -d '{"load":["chelsea"],"out":"/tmp/a.jpg","views":["name:x,y,z,yaw,pitch,fov,hour", ...]}'
 * load: files of js/city/landmarks/ to read again (new ones too). The pictures come back as one sheet, two across. W, H: size of each; Q: quality.
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process'), E = process.env, N = +(process.argv[2] || 3), PORT = +(process.argv[3] || 8973), W = +(E.W || 900), H = +(E.H || 560);
(async () => {
  const errs = [], pages = [];
  for (let i = 0; i < N; i++) { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 600)); }); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 600))); pages.push(p);
    await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let held = []; window.__hold = on => { window.__held = on; if (!on) { held.forEach(f => raf(f)); held = []; } }; window.requestAnimationFrame = f => window.__held ? (held.push(f), 0) : raf(f); }); }   // an idle page draws nothing
  await Promise.all(pages.map(p => p.goto(`http://127.0.0.1:8971/e63334287a3deaa3/slickwater/tests/landmarks.html?test=1&q=${E.Q || 'medium'}&reach=${E.REACH || 400}&x=640&y=1.7&z=1600&yaw=125`).then(() => p.waitForFunction('window.__ready', null, { timeout: 150000 }).catch(() => {})).then(() => p.evaluate(() => window.__hold(true)))));
  const reload = async (p, files) => p.evaluate(async files => {
    const L = RP.Landmarks; if (!L.add0) { L.add0 = L.add; L.add = (id, o) => { const q = L.by[id]; if (!q) return L.add0(id, o); (q.cut || []).forEach((c, j) => RP.City.uncut('lm-' + id + j)); if (q.mesh) { L.root.remove(q.mesh); q.mesh = null; } o.id = id; o.i = q.i; o.near = o.near || 260; L.list[q.i] = o; L.by[id] = o; return o; }; }
    for (const f of files) { const t = await (await fetch('js/city/landmarks/' + f + '.js?' + Date.now())).text(); (0, eval)(t + '\n//# sourceURL=' + f + '.js'); }
    RP.R.scene.remove(L.root); L.root.traverse(m => m.geometry && m.geometry.dispose()); L.list.forEach(o => { o.mesh = null; }); L.init(); for (let i = 0; i < L.list.length; i++) RP.Landmarks.list[i].tris0 = 0;
  }, files);
  http.createServer((q, r) => { let s = ''; q.on('data', d => s += d); q.on('end', async () => {
    const j = JSON.parse(s), t0 = Date.now(), files = [], V = j.views || []; errs.length = 0; let next = 0, info = '', note = [];
    try {
      await Promise.all(pages.map(async (p, pi) => {
        if (j.load) await reload(p, j.load); if (pi === 0 && j.info) info = await p.evaluate(ids => RP.Landmarks.list.filter(o => ids.some(i => o.id === i || i === '*')).map(o => o.id + ' ' + o.tris + (o.dtris ? '+' + o.dtris : '')).join(', '), j.info);
        while (next < V.length) {
          const i = next++, v = V[i], c = v.indexOf(':'), a = v.slice(c + 1).split(',').map(Number), h = a[6] || 15;
          await p.evaluate(([a, h]) => { window.__hold(false); if (window.__h !== h) { RP.Clock.set(h); window.__h = h; } const c = RP.R.camera; c.fov = a[5] || 62; c.updateProjectionMatrix(); window.__go({ x: a[0], y: a[1], z: a[2], yaw: a[3], pitch: a[4] || 0 }); }, [a, h]);
          await p.waitForFunction('window.__ready', null, { timeout: 60000, polling: 100 }).catch(() => note.push('not ready ' + v)); await p.evaluate(() => window.__hold(true)); files[i] = (j.out || '/tmp/cam.jpg').replace(/\.jpg$/, '') + '_' + i + '.jpg'; await p.screenshot({ path: files[i], type: 'jpeg', quality: 88 });
        }
      }));
      if (files.length) execFileSync('python3', ['-c', `import sys
from PIL import Image,ImageDraw
o=sys.argv[1]; n=(len(sys.argv)-2)//2; a=[Image.open(x) for x in sys.argv[2:2+n]]; w,h=a[0].size; c=min(2,n) if n<5 else 3 if n<10 else 4; S=Image.new('RGB',(w*c,h*((n+c-1)//c))); d=ImageDraw.Draw(S)
for i,x in enumerate(a): S.paste(x,(i%c*w,i//c*h)); d.rectangle((i%c*w,i//c*h+14,i%c*w+420,i//c*h+28),fill=(0,0,0)); d.text((i%c*w+4,i//c*h+16),sys.argv[2+n+i],fill=(255,255,255))
if S.width>1900: S=S.resize((1900,int(S.height*1900/S.width)),Image.LANCZOS)
S.save(o,quality=87)`, j.out || '/tmp/cam.jpg', ...files, ...V]);
    } catch (e) { note.push(String(e).slice(0, 500)); }
    r.end(((Date.now() - t0) / 1000).toFixed(1) + ' s ' + info + '\n' + note.concat([...new Set(errs)]).slice(0, 8).join('\n') + '\n');
  }); }).listen(PORT, '127.0.0.1', () => console.log('ready'));
})();
