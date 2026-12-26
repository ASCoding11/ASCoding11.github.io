// Black specks, black shards and white-hot spots that belong to nothing: pixels whose light is no number (0 divided by 0, the root of something below 0)
// or less than nothing (a value read far outside its triangle). One of them is hardly seen; blurred by the bloom it is a hole in the picture.
// A script for whole.js to load into the page:   HOOK=tests/specks.js PORT=8080 node tests/whole.js 1 5 medium
// Medium or High only (Low has no picture of the raw light). Every .4 s of play it draws one more picture and looks at every pixel of it, and says
//   SPECK none|below  <how many> at <x,y> of <size>, <seconds> save point <n>: <whose they are>
// To find that out it draws the picture again without one thing after the other, so a chapter takes about ten minutes; the first ten finds are followed up.
// Good is: no line at all.  Usual reasons: a varying used without a clamp (R.keep in render.js), normalize() of something without a length, a square root or
// a power of a difference that can be a hair below 0, the width of a ribbon's end behind the eye (old() and the clamps in fx.js).
(() => {
  const R = SR.R, draw = R.draw, EVERY = window.__every || .4, seen = {}, buf = {}; let t = 0, busy = false, found = 0, looked = 0;
  function count() {
    const rt = R.post.hdr, w = rt.width, h = rt.height, a = buf[w + 'x' + h] || (buf[w + 'x' + h] = new Uint16Array(w * h * 4)), r = { none: 0, below: 0, x: 0, y: 0, w, h }; R.renderer.readRenderTargetPixels(rt, 0, 0, w, h, a);
    for (let i = 0; i < a.length; i += 4) {   // half floats: five bits of exponent, all of them set is no number (some cards write 0xf7ff for one)
      let none = false, below = false; for (let k = 0; k < 3; k++) { const v = a[i + k]; if ((v >> 10 & 31) === 31 || v === 0xf7ff) none = true; else if (v >> 15 && (v & 0x7fff) > 0x3400) below = true; }
      if (none) r.none++; else if (below) r.below++; else continue; r.x = i / 4 % w; r.y = h - 1 - (i / 4 / w | 0);
    }
    return r;
  }
  const name = o => { const p = []; for (let q = o; q && q !== R.scene && p.length < 4; q = q.parent) p.push(q.name || q.type); const m = o.material, key = m.customProgramCacheKey && String(m.customProgramCacheKey()); return p.join('<') + ' (' + (m.name || m.type) + (key && key.length < 40 ? ' ' + key : '') + ')'; };
  SR.on('drawn', () => {
    if (busy || SR.Menu.at || !SR.G.running || !R.post || !R.post.hdr || (t += 1 / 60) < EVERY) return; t = 0; busy = true;
    try {
      draw(1e-4); looked++; const r = count(), kind = r.none ? 'none' : r.below > 1 ? 'below' : ''; if (!kind) return;
      const who = []; if (found++ < 10) { const all = []; R.scene.traverseVisible(o => { if (o.isMesh || o.isPoints || o.isLine) all.push(o); }); for (const o of all) { const was = o.layers.mask; o.layers.mask = 0; draw(1e-4); o.layers.mask = was; if (count()[kind] < r[kind] * .5) who.push(name(o)); } draw(1e-4); }
      const id = kind + who.join(); if ((seen[id] = (seen[id] || 0) + 1) < 4) console.warn('SPECK ' + kind + ' ' + r[kind] + ' at ' + r.x + ',' + r.y + ' of ' + r.w + 'x' + r.h + ', ' + SR.G.time.toFixed(1) + ' s save point ' + SR.Menu.cp + ': ' + (who.join(' + ') || (found > 10 ? 'not followed up' : 'no single thing')));
    } finally { busy = false; }
  });
  SR.on('levelClear', () => { if (looked) console.warn('specks: looked at ' + looked + ' pictures, ' + found + ' with specks'); looked = found = 0; });
})();
