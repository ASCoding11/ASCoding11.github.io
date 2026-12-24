/*
 * Pictures of the city from a list of places. Needs a web server on the repo's root:  python3 -m http.server 8971
 *
 *   W=1120 H=630 node tests/shot.js "q=medium&reach=300" /tmp/shots/a_ "vill:-549,1.7,3164,-129,4" "top:240,330,1290,0,-60"
 *
 * Each place is name:x,y,z,yaw,pitch[,fov] in metres and degrees (yaw 0 looks uptown (-z), 90 looks east (+x)), or in words, as in fly.html:
 * "garment:7 Av & W 38 St, up, right, 20, 10" (on 7 Av by W 38 St, looking uptown, right sidewalk, 20 m on, head 10 degrees up). The pictures
 * are a_vill.jpg, a_top.jpg. The query goes to tests/fly.html (see there): q low|medium|high, reach (m), atmos, wet, lit, fov.
 * WHO="x,z;x,z" also prints which landmarks stand where the City has the buildings that go by these places (tools/photos/byaddress.py).
 * PAGE=play.html takes them in another page of tests/ that has window.__go(o) and window.__ready. This container has no
 * graphics card, so a picture takes 5 to 40 seconds: run up to four of these side by side, and keep reach small for street views.
 */
const { chromium } = require('playwright'); const [q, out, ...views] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, deviceScaleFactor: 1 });
  const errs = []; p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errs.push(m.text().slice(0, 1500)); }); p.on('pageerror', e => errs.push('PAGE ' + String(e.stack || e).slice(0, 800)));
  const at = v => { const i = v.indexOf(':'), t = v.slice(i + 1); if (t.includes('&')) return [v.slice(0, i), { at: t }]; const a = t.split(',').map(Number); return [v.slice(0, i), { x: a[0], y: a[1], z: a[2], yaw: a[3], pitch: a[4], fov: a[5] || 0 }]; }, t0 = Date.now(), f = at(views[0])[1];
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + '/e63334287a3deaa3/slickwater/tests/' + (process.env.PAGE || 'fly.html') + '?test=1&' + q + (f.at ? '&at=' + encodeURIComponent(f.at) : `&x=${f.x}&y=${f.y}&z=${f.z}&yaw=${f.yaw}&pitch=${f.pitch}`));
  for (const v of views) {
    const [n, a] = at(v); await p.evaluate(o => window.__go && window.RP && RP.Roads && RP.Roads.N.length && window.__go(o), a);
    try { await p.waitForFunction(() => window.__ready, null, { timeout: +(process.env.T || 100000), polling: 200 }); } catch (e) { errs.push('timeout ' + n + ' missing ' + await p.evaluate(() => window.__miss)); }
    await p.screenshot({ path: out + n + '.jpg', quality: 88, type: 'jpeg', timeout: 90000 }); console.log(n, ((Date.now() - t0) / 1000).toFixed(1) + 's', await p.evaluate(() => (document.getElementById('i') || {}).textContent));
  }
  if (process.env.WHO) console.log('WHO ' + JSON.stringify(await p.evaluate(t => t.split(';').map(q => window.__who(...q.split(',').map(Number))), process.env.WHO)));
  if (errs.length) console.log('ERRORS\n' + [...new Set(errs)].slice(0, 8).join('\n---\n')); await b.close();
})();
