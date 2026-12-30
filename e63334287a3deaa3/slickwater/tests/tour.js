/*
 * A walk past the places everybody knows, as one picture: does it look like New York?
 *   node tests/tour.js <out.jpg> [part of a name or area ...]     W= H= size of each (480 x 270) · COLS=4 · H24=<hour> · Q=high|medium|low · N=3 browsers at once
 * Views are in tests/tour.json: { area, name, at: [x, y, z, yaw, pitch, fov] } (yaw and pitch as in fly.html: degrees, 0 looks uptown, 90 east; node tests/spot.js turns a street corner into them).
 * Needs a server on the repo's root: PORT=8971 (python3 -m http.server 8971). Also saves each view beside <out.jpg> as <out>_<n>.jpg.
 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), E = process.env;
const out = process.argv[2] || '/tmp/tour.jpg', want = process.argv.slice(3).map(s => s.toLowerCase()), W = +(E.W || 480), H = +(E.H || 270), COLS = +(E.COLS || 4), N = +(E.N || 3);
const all = JSON.parse(fs.readFileSync(path.join(__dirname, 'tour.json'), 'utf8')).filter(v => v.at), list = want.length ? all.filter(v => want.some(w => (v.area + ' ' + v.name).toLowerCase().includes(w))) : all;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), files = [], base = out.replace(/\.jpg$/, ''); let next = 0, bad = 0;
  await Promise.all(Array.from({ length: Math.min(N, list.length) }, async () => {
    const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => { bad++; console.log('ERROR', String(e).slice(0, 300)); }); p.on('console', m => { if (m.type() === 'error') { bad++; console.log('error', m.text().slice(0, 300)); } });
    let first = true;
    while (next < list.length) {
      const i = next++, v = list[i], a = v.at, t = Date.now();
      if (first) await p.goto(`http://localhost:${E.PORT || 8971}/e63334287a3deaa3/slickwater/tests/fly.html?q=${E.Q || 'high'}&x=${a[0]}&y=${a[1]}&z=${a[2]}&yaw=${a[3] || 0}&pitch=${a[4] || 0}${E.H24 ? '&h=' + E.H24 : ''}`);
      else await p.evaluate(o => window.__go(o), { x: a[0], y: a[1], z: a[2], yaw: a[3] || 0, pitch: a[4] || 0 });
      first = false; await p.evaluate(f => { const c = window.RP && RP.R && RP.R.camera; if (c) { c.fov = f; c.updateProjectionMatrix(); } }, a[5] || 62);
      await p.waitForFunction('window.__ready', null, { timeout: 90000 }).catch(() => { bad++; console.log('never ready: ' + v.name); });
      // (ready counts the buildings only: wait for what one sees from close by as well, doors, railings, statues; now: a whole one a frame)
      await p.waitForFunction(() => { const L = window.RP && RP.Landmarks; if (!L || !L.list) return true; L.now = true; return !L.list.some(o => o.on && o.detail && !o.mesh && o.d < o.near); }, null, { timeout: 60000 }).catch(() => { bad++; console.log('details never in: ' + v.name); });
      await p.evaluate(f => { const c = RP.R.camera; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } }, a[5] || 62); await p.waitForTimeout(250);
      if (a[1] < 4 && await p.evaluate(q => RP.City.kind(q[0], q[2]) === 254, a)) { bad++; console.log('stands inside a building: ' + v.name + '   (node tests/spot.js finds a good place)'); }
      files[i] = `${base}_${i}.jpg`; await p.screenshot({ path: files[i], quality: 88, type: 'jpeg' }); console.log(i, v.name, ((Date.now() - t) / 1000).toFixed(1) + ' s');
    }
  }));
  await b.close();
  execFileSync('python3', ['-c', `import sys
from PIL import Image, ImageDraw
o,c,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); a=sys.argv[5:]; n=len(a)//2; s=Image.new('RGB',(c*w,((n+c-1)//c)*h)); d=ImageDraw.Draw(s)
for i in range(n):
  x,y=i%c*w,i//c*h; s.paste(Image.open(a[i]).convert('RGB').resize((w,h)),(x,y)); t=a[n+i]; d.rectangle((x,y,x+7*len(t)+6,y+13),fill=(0,0,0)); d.text((x+3,y+1),t,fill=(255,255,255))
s.save(o,quality=88)`, out, COLS, W, H, ...files, ...list.map((v, i) => i + ' ' + v.name)].map(String));
  console.log(bad ? bad + ' problems' : 'all taken', out); process.exit(bad ? 1 : 0);
})();
