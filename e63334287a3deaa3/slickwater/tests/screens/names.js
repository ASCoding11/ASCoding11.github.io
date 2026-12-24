// The names on the big map: at every step in and out none lies on another, each picture has some, and streets, places and quarters all come up.   node tests/play.js tests/screens/names.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await RP.Atlas.load(); await RP.Atlas.near(); RP.Game.pause(true); RP.Menu.map(); });
const innerWide = await ev(() => innerWidth > 900); await p.waitForTimeout(600); const SEE = { midtown: [300, 300], village: [300, 3100], downtown: [850, 5800], park: [150, -2200], east: [2000, 3500] }; let bad = 0;
for (const n in SEE) for (const s of [0.09, 0.15, 0.25, 0.4, 0.7, 1.1, 1.6, 2.6]) {
  const r = await ev(([x, z, s]) => { const v = RP.Map.view, C = CanvasRenderingContext2D.prototype, was = C.fillText, B = [];   // (every word that is painted, with the four corners it covers)
    v.x = x; v.z = z; v.s = s; C.fillText = function (t, a, b) { if (this.canvas.id === 'mapView' && t.length > 1) { const m = this.measureText(t), T = this.getTransform(), l = this.textAlign === 'center' ? -m.width / 2 : this.textAlign === 'right' ? -m.width : 0, h = parseFloat(/([\d.]+)px/.exec(this.font)[1]) * 0.36, P = [[a + l, b - h], [a + l + m.width, b - h], [a + l + m.width, b + h], [a + l, b + h]].map(q => [T.a * q[0] + T.c * q[1] + T.e, T.b * q[0] + T.d * q[1] + T.f]); B.push([t, P]); } return was.apply(this, arguments); };
    try { RP.Map.drawNow(); } finally { C.fillText = was; }
    const over = (A, D) => { for (const Q of [A, D]) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, nx = Q[j][1] - Q[i][1], ny = Q[i][0] - Q[j][0], f = R => { const d = R.map(q => q[0] * nx + q[1] * ny); return [Math.min(...d), Math.max(...d)]; }, a = f(A), b = f(D); if (a[1] <= b[0] || b[1] <= a[0]) return false; } return true; }, L = [];
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (over(B[i][1], B[j][1])) L.push(B[i][0] + ' / ' + B[j][0]); return { n: B.length, L }; }, [...SEE[n], s]);
  if (r.L.length || r.n < (innerWide ? 4 : 1)) bad++; log(n + ' ' + s + ': ' + r.n + ' names' + (r.L.length ? ', ON EACH OTHER ' + r.L.join('; ') : '')); if (process.env.SEE || n === 'midtown' && s === 1.6) { await p.waitForTimeout(80); await ev(() => RP.Map.drawNow()); await shot('names_' + n + '_' + s); }
}
ok('no name on another, at 8 steps in 5 places', !bad);
