// Where the memory goes (Q=low node tests/play.js <this>): the script's heap, its buffers by owner, sound, pictures on the graphics card
const c = await p.context().newCDPSession(p), MB = n => (n / 1048576).toFixed(0) + ' MB';
const gc = async () => { await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.collectGarbage'); await c.send('HeapProfiler.collectGarbage'); };
const heap = async what => { await gc(); const h = await c.send('Runtime.getHeapUsage'); log(what, 'objects', MB(h.usedSize), 'of', MB(h.totalSize), '· buffers', MB(h.backingStorageSize || 0), '· page', MB(h.embedderHeapUsedSize || 0)); };
await heap('title');
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); __RP__.sim(120); });
await heap('started');
await ev(async () => { for (let i = 0; i < 40; i++) { __RP__.sim(30); await new Promise(f => setTimeout(f, 250)); } });
await heap('after 20 s of play');
const r = await ev(() => {
  const seen = new Set(), bufs = new Map(), out = {}, T = THREE; let n = 0;
  const add = (path, b) => { if (!b || bufs.has(b)) return; bufs.set(b, 1); const k = path.split('.').slice(0, 3).join('.'); out[k] = (out[k] || 0) + b.byteLength; };
  // breadth first from RP: every array buffer once, under the first path that leads to it
  let q = [['RP', RP]]; const skip = o => o === window || o instanceof Node || typeof o === 'string';
  while (q.length && n < 6e6) { const nx = []; for (const [path, o] of q) { if (o == null || typeof o !== 'object' && typeof o !== 'function' || seen.has(o) || skip(o)) continue; seen.add(o); n++;
    if (ArrayBuffer.isView(o)) { add(path, o.buffer); continue; } if (o instanceof ArrayBuffer) { add(path, o); continue; } if (window.AudioBuffer && o instanceof AudioBuffer) { out['sound ' + path.split('.').slice(0, 3).join('.')] = (out['sound ' + path.split('.').slice(0, 3).join('.')] || 0) + o.length * o.numberOfChannels * 4; continue; }
    if (Array.isArray(o)) { if (o.length > 3e5) { out['long array ' + path] = o.length * 8; } const typ = typeof o[0]; if (typ === 'number' || typ === 'string') { const k = 'numbers ' + path.split('.').slice(0, 3).join('.'); out[k] = (out[k] || 0) + o.length * 8; continue; } for (let i = 0; i < o.length; i++) if (o[i] && typeof o[i] === 'object') nx.push([path, o[i]]); continue; }
    if (o instanceof Map) { for (const [k, v] of o) { nx.push([path, v]); if (typeof k === 'object') nx.push([path, k]); } continue; } if (o instanceof Set) { for (const v of o) nx.push([path, v]); continue; }
    let ks; try { ks = Object.keys(o); } catch (e) { continue; } for (const k of ks) { let v; try { v = o[k]; } catch (e) { continue; } if (v && (typeof v === 'object' || typeof v === 'function')) nx.push([path.split('.').length < 3 ? path + '.' + k : path, v]); } } q = nx; }
  const I = RP.R.renderer.info, tex = [], done = new Set(); let geo = 0; const gs = new Set(), per = {};
  RP.R.scene.traverse(o => { const g = o.geometry; if (g && !gs.has(g)) { gs.add(g); let b = 0; for (const k in g.attributes) { const a = g.attributes[k]; b += (a.array ? a.array.byteLength : (a.data && a.data.array ? a.data.array.byteLength : 0)); } if (g.index && g.index.array) b += g.index.array.byteLength; geo += b; let r = o; while (r.parent && r.parent !== RP.R.scene) r = r.parent; const k = r.name || r.type; per[k] = (per[k] || 0) + b; } });
  return { n, out: Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 60), geo, per: Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 12), mem: I.memory, progs: I.programs.length };
});
log('objects walked', r.n); for (const [k, v] of r.out) if (v > 1e6) log(MB(v).padStart(8), k); log('geometry in the scene', MB(r.geo), JSON.stringify(r.per.map(a => a[0] + ' ' + MB(a[1])))); log(JSON.stringify(r.mem), 'programs', r.progs);
