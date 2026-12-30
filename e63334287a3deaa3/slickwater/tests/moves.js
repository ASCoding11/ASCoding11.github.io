/* What happens between the clips: starts, stops and turns as js/player.js drives them, as film strips.
 *   node tests/moves.js out.jpg '{"rows":[["start","mara",[[0,3.4,0]],0,0.7],["stop","mara",[[0,3.4,0],[1.5,0,0]],1.45,2.4]],"cols":10}'
 * A row: name, body, steps ([second, speed wanted, way wanted in degrees, 1: sprinting, or 'startle', 'dive' (as js/peds.js does it), 'move:jab' or any other of C.MOVES, 'full:stagger' or any clip over the whole body, or what setIdle knows, as 'handsUp']), from, to, stairs (1 up, -1 down, or nothing).   Else as strip.js:
 *   node tests/strip.js out.jpg '{"rows":[["walk","civm1"],["t0","civm1",0,1.1,"MotionKit run"]],"cols":9,"lib":"/tmp/x","turn":70}'
 * A row: clip, body, from, to (seconds), label. lib: one more library (tools/people/kit.js try). turn: 0 from the front, 90 from their left. w, h: one picture. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../../..');
const T = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
(async () => {
  const o = Object.assign({ cols: 9, turn: 70, w: 150, h: 230, y: 0.93, d: 13, q: 'medium' }, JSON.parse(process.argv[3]));
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); const f = u.startsWith('/_lib') ? o.lib + u.slice(5) : path.join(root, u.replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), gap = 1.15, W = o.w * o.cols, p = await b.newPage({ viewport: { width: W, height: o.h } }); p.setDefaultTimeout(400000);
  p.on('pageerror', e => console.log('ERR', e.message)); const bodies = [...new Set(o.rows.map(r => r[1] || 'civm1'))], imgs = [];
  for (const body of bodies) {
    await p.goto(`http://localhost:${srv.address().port}/e63334287a3deaa3/slickwater/tests/people.html?test=1&q=${o.q}&fov=${2 * Math.atan(o.h / W * o.cols * gap / 2 / o.d) * 57.2958}&gap=${gap}&x=${o.d}&y=${o.y}&z=${(o.cols - 1) / 2}&yaw=${o.turn}&who=${Array(o.cols).fill(body)}${o.lib ? "&lib=/_lib" + (fs.existsSync(o.lib + ".pack") ? ".pack" : "") : ""}&light=${o.light || 'day'}`);
    await p.waitForFunction(() => window.__ready && window.__live); await p.addStyleTag({ content: '#i{display:none}' });
    for (const [i, r] of o.rows.entries()) if ((r[1] || 'civm1') === body) {
      const l = r[0] + ': ' + await p.evaluate(a => window.__live(...a), [r[2], r[3], r[4], r[5]]); await p.waitForTimeout(100); await p.waitForFunction(() => window.__ready); imgs[i] = [(await p.screenshot({ type: 'png' })).toString('base64'), l + ' · ' + body];
    }
  }
  const s = await b.newPage({ viewport: { width: W, height: o.rows.length * (o.h + 18) } }); await s.setContent('<body style="margin:0;background:#111;color:#fff;font:13px/18px monospace">' + imgs.map(x => `<div style="height:18px;padding-left:6px">${x[1]}</div><img style="display:block" src="data:image/png;base64,${x[0]}">`).join(''));
  await s.screenshot({ path: process.argv[2], quality: 88, type: 'jpeg' }); await b.close(); srv.close();
})();
