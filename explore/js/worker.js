/*
 * Explore: does the slow building of shapes off the page's own thread (see explore/ in README.md), so the loading screen
 * keeps moving. world.js starts one of these for the buildings and one for the trees.
 */
self.window = self;   // three.min.js sets window.THREE
const need = list => list.filter(s => !need.had[s]).forEach(s => { importScripts(s); need.had[s] = 1; });
need.had = {};
self.onmessage = e => {
  const d = e.data;
  try {
    const at = f => d.base + f + d.v;
    need([d.three, at('kit.js')]); self.EX = self.EX || {}; self.EX.kit = self.ASKit;
    if (d.job === 'trees') { need([at('flora.js')]); if (d.kinds) self.EX.flora.use(d.kinds); const r = self.EX.flora.grow(self.ASKit, d.detail); self.postMessage({ trees: r.trees }, r.transfer); return; }
    need([at('surfaces.js')]); d.names.forEach((n, i) => { self.EX.surf.layer[n] = i; });
    need([at('build.js'), at('parts.js'), ...(d.place.vines ? [at('vines.js')] : []), ...d.sets]);
    if (d.statues) self.EX.meshes = self.EX.readMeshes(d.statues, d.detail); d.place.far = d.far; const r = self.EX.buildPlace(d.place, d.ground, d.detail, f => self.postMessage({ step: f })), t = r.transfer; delete r.transfer;
    self.postMessage({ built: r }, t);
  } catch (err) { self.postMessage({ error: String((err && err.stack) || err) }); }
};
