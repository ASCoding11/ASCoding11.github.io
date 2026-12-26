// counts what the page puts on the graphics card (init script): window.__gl.report()
(() => {
  const P = WebGL2RenderingContext.prototype, M = new Map(), st = { buf: 0, tex: 0, rb: 0, up: 0 }; let cur = {}, tex = {}, unit = 0;
  const B = { 6408: 4, 6407: 3, 33319: 2, 6403: 1, 32856: 4, 35907: 4, 32849: 3, 35905: 3, 33323: 2, 33321: 1, 34842: 8, 34836: 16, 33327: 4, 33328: 8, 33325: 2, 33326: 4, 35898: 4, 35901: 4, 32857: 4, 33189: 2, 33190: 4, 36012: 4, 35056: 4, 36013: 8, 6402: 4, 34041: 4, 36208: 16, 36214: 16, 33338: 8, 33334: 4, 33336: 8, 33330: 1, 36220: 4, 36214: 16, 34837: 12, 34843: 6, 37492: 0.5, 37496: 1, 36492: 1, 36493: 1, 36283: 0.5, 36285: 1, 33776: 0.5, 33777: 0.5, 33778: 1, 33779: 1, 35916: 0.5, 35917: 0.5, 35918: 1, 35919: 1, 37808: 1, 37840: 1 };
  const who = () => { const s = (new Error().stack || '').split('\n').slice(3).map(l => (/slickwater\/js\/([^?:]+)[^:]*:(\d+)/.exec(l) || /(blob|three)[^:]*:(\d+)/.exec(l) || [])).filter(m => m[1] && !/^(blob|three)/.test(m[1])).slice(0, 2).map(m => m[1] + ':' + m[2]); return s.join(' < ') || 'three'; };
  const put = (o, size, what) => { if (!o) return; const w = M.get(o); if (w) { st[w.k] -= w.n; } const r = w || { k: what, n: 0, who: who(), d: '' }; r.n = size; M.set(o, r); st[what] += size; return r; };
  const wrap = (n, f) => { const d = P[n]; if (d) P[n] = function () { const r = d.apply(this, arguments); try { f.apply(this, arguments); } catch (e) { } return r; }; };
  wrap('bindBuffer', (t, b) => { cur[t] = b; }); wrap('bufferData', (t, d) => { put(cur[t], typeof d === 'number' ? d : d ? d.byteLength : 0, 'buf'); st.up += typeof d === 'number' ? 0 : d ? d.byteLength : 0; });
  wrap('deleteBuffer', b => { const w = M.get(b); if (w) { st.buf -= w.n; M.delete(b); } }); wrap('activeTexture', u => { unit = u; }); wrap('bindTexture', (t, x) => { tex[unit + ':' + t] = x; });
  const at = t => tex[unit + ':' + (t >= 34069 && t <= 34074 ? 34067 : t)];
  wrap('texStorage2D', (t, l, f, w, h) => { let n = 0; for (let i = 0; i < l; i++) n += Math.max(1, w >> i) * Math.max(1, h >> i); const r = put(at(t), n * (B[f] || 4) * (t === 34067 ? 6 : 1), 'tex'); if (r) r.d = w + 'x' + h + ' f' + f + ' l' + l; });
  wrap('texStorage3D', (t, l, f, w, h, z) => { let n = 0; for (let i = 0; i < l; i++) n += Math.max(1, w >> i) * Math.max(1, h >> i) * z; const r = put(at(t), n * (B[f] || 4), 'tex'); if (r) r.d = w + 'x' + h + 'x' + z + ' f' + f + ' l' + l; });
  wrap('texImage2D', function (t, l, f, w, h) { if (l) return; let W = w, H = h; if (arguments.length === 6) { const s = arguments[5]; W = s.width; H = s.height; } const r = put(at(t), W * H * (B[f] || 4) * (t >= 34069 && t <= 34074 ? 6 : 1), 'tex'); if (r) r.d = W + 'x' + H + ' f' + f; });
  wrap('texImage3D', (t, l, f, w, h, z) => { if (l) return; const r = put(at(t), w * h * z * (B[f] || 4), 'tex'); if (r) r.d = w + 'x' + h + 'x' + z + ' f' + f; });
  wrap('generateMipmap', t => { const r = M.get(at(t)); if (r && !/ l[2-9]| l1\d/.test(r.d) && !r.m) { r.m = 1; st.tex += r.n / 3; r.n *= 4 / 3; } });
  wrap('deleteTexture', x => { const w = M.get(x); if (w) { st.tex -= w.n; M.delete(x); } });
  let rb = null; wrap('bindRenderbuffer', (t, r) => { rb = r; }); wrap('renderbufferStorage', (t, f, w, h) => { const r = put(rb, w * h * (B[f] || 4), 'rb'); if (r) r.d = w + 'x' + h; }); wrap('renderbufferStorageMultisample', (t, s, f, w, h) => { const r = put(rb, w * h * (B[f] || 4) * Math.max(1, s), 'rb'); if (r) r.d = w + 'x' + h + ' x' + s; }); wrap('deleteRenderbuffer', x => { const w = M.get(x); if (w) { st.rb -= w.n; M.delete(x); } });
  window.__gl = { st, report(k, n) { const G = {}; for (const r of M.values()) { if (r.k !== k) continue; const key = r.who + (k === 'buf' ? '' : ' ' + r.d); const g = G[key] || (G[key] = { n: 0, c: 0 }); g.n += r.n; g.c++; } return Object.entries(G).sort((a, b) => b[1].n - a[1].n).slice(0, n || 30).map(e => (e[1].n / 1048576).toFixed(1) + ' MB ' + e[1].c + 'x ' + e[0]); } };
})();
// canvases, pictures and bitmaps still alive
(() => {
  const L = [], add = (o, k, s) => { L.push({ r: new WeakRef(o), k, who: s, }); };
  const who = () => ((new Error().stack || '').split('\n').slice(3).map(l => (/slickwater\/js\/([^?:]+)[^:]*:(\d+)/.exec(l) || [])).filter(m => m[1]).slice(0, 2).map(m => m[1] + ':' + m[2]).join(' < ')) || 'three/page';
  const ce = Document.prototype.createElement, cn = Document.prototype.createElementNS; Document.prototype.createElement = function (n) { const e = ce.apply(this, arguments); if (/^(canvas|img)$/i.test(n)) add(e, n, who()); return e; }; Document.prototype.createElementNS = function (u, n) { const e = cn.apply(this, arguments); if (/^(canvas|img)$/i.test(n)) add(e, n, who()); return e; };
  const I = window.Image; window.Image = function (a, b) { const e = new I(a, b); add(e, 'img', who()); return e; }; window.Image.prototype = I.prototype;
  if (window.OffscreenCanvas) { const O = OffscreenCanvas; window.OffscreenCanvas = function (w, h) { const e = new O(w, h); add(e, 'canvas', who()); return e; }; window.OffscreenCanvas.prototype = O.prototype; }
  const cb = window.createImageBitmap; window.createImageBitmap = function () { const s = who(); return cb.apply(this, arguments).then(b => { add(b, 'bitmap', s); return b; }); };
  window.__pics = () => { const G = {}; let all = 0; for (const e of L) { const o = e.r.deref(); if (!o) continue; const w = o.naturalWidth || o.width, h = o.naturalHeight || o.height, n = w * h * 4; if (!n) continue; all += n; const k = e.k + ' ' + w + 'x' + h + ' ' + e.who; const g = G[k] || (G[k] = [0, 0]); g[0] += n; g[1]++; } return { all, l: Object.entries(G).sort((a, b) => b[1][0] - a[1][0]).slice(0, 45).map(e => (e[1][0] / 1048576).toFixed(1) + ' MB ' + e[1][1] + 'x ' + e[0]) }; };
})();
