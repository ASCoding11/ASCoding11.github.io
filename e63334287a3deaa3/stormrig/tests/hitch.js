/*
 * What makes the picture stop for a moment, over a whole chapter: HOOK=tests/hitch.js PORT=8080 node tests/whole.js 1 5 medium
 * It draws a real (small) picture every tenth step, watches the graphics card in all of them, and prints, with the place in the story:
 *   PROGRAM    a shader built while playing (10 to 300 ms each on a real card): which one, how it differs from the nearest one that was
 *              there, and what wears it. The numbers in "a:x>y" are places in three.js's program key. None should be left: whatever a scene
 *              brings in later belongs in R.later, or in R.makes and the level's list (see R.warm in js/render.js)
 *   UPLOAD     more than 250 KB sent to the card for one picture
 *   SLOW STEP  a step without drawing that took over 20 ms of script. Run it alone: on a busy machine these say little
 */
(function () {
  const R = SR.R, r = R.renderer, gl = r.getContext(), real = R.draw, T = THREE; let on = false, n = 0, fr = null, seen = new Set(), lastId = 0, warm = 0;
  const EVERY = window.__every || 10, at = () => SR.Menu.id + ' ' + (SR.G.time || 0).toFixed(1) + 's [' + (SR.Hud.goalText || '').slice(0, 40) + ']' + (SR.G.cine ? ' scene' : '');
  r.setPixelRatio(.22);
  const wrap = (name, f) => { const o = gl[name]; if (!o) return; gl[name] = function () { if (on) f(arguments); return o.apply(gl, arguments); }; };
  const bytes = a => { for (let i = a.length - 1; i >= 0; i--) { const v = a[i]; if (v && v.byteLength !== undefined) return v.byteLength; if (v && v.width && v.height && typeof v === 'object') return v.width * v.height * 4; } return 0; };
  wrap('linkProgram', () => fr.prog++); ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexSubImage2D', 'compressedTexImage2D', 'compressedTexSubImage3D'].forEach(k => wrap(k, a => { const b = bytes(a); if (b) { fr.tex += b; fr.texN++; if (b > 5e4) fr.big.push(k + ' ' + (b / 1024 | 0) + 'K'); } }));
  wrap('generateMipmap', () => fr.mip++); wrap('bufferData', a => { const b = typeof a[1] === 'number' ? a[1] : a[1] && a[1].byteLength || 0; fr.buf += b; fr.bufN++; if (b > 5e4) fr.big.push('buffer ' + (b / 1024 | 0) + 'K'); }); wrap('bufferSubData', a => { const v = a[2]; fr.sub += v && v.byteLength ? (a[4] ? a[4] * v.BYTES_PER_ELEMENT : v.byteLength) : 0; });
  const keys = () => new Map((r.info.programs || []).map(p => [p.id, p]));
  function diff(p, all) { let best = null, bd = 1e9; const a = String(p.cacheKey).split(','); all.forEach(q => { if (q === p) return; const b = String(q.cacheKey).split(','); if (q.name !== p.name || b.length !== a.length) return; let d = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i + ':' + b[i].slice(0, 24) + '>' + a[i].slice(0, 24)); if (d.length < bd) { bd = d.length; best = d; } }); return best ? best.slice(0, 6).join(' ') : 'nothing like it'; }
  // whose shader is it: the thing in the scene that wears it
  function whose(p) { let hit = ''; const path = o => { const l = []; for (; o && o !== R.scene && l.length < 7; o = o.parent) l.push((o.name || o.type) + (o.userData && o.userData.what ? '=' + o.userData.what : '')); return l.join('<'); };
    R.scene.traverse(o => { if (hit || !o.material) return; for (const m of [].concat(o.material, o.customDepthMaterial || [])) { const q = r.properties.get(m), has = q.programs && [...q.programs.values()].includes(p) || q.currentProgram === p; if (has) { hit = path(o) + ' {' + m.type + ' ' + (m.customProgramCacheKey ? String(m.customProgramCacheKey()).slice(0, 30) : '') + (m.transparent ? ' see-through' : '') + (m.side ? ' side' + m.side : '') + (o.isSkinnedMesh ? ' skinned' : '') + (o.isInstancedMesh ? ' instanced' : '') + (o.receiveShadow ? ' rs' : '') + ' ' + Object.keys(o.geometry.attributes).join('+') + '}'; break; } } }); return hit || 'nobody in the scene'; }
  const H = window.__hitch = { frames: 0, prog: 0, list: [], sim: [], up: {} }, tick = SR.Main.tick; let before = keys(), lvl = null, started = 0;
  SR.Main.tick = function (dt) {
    n++; const G = SR.G, fresh = lvl !== G.level; if (fresh) { lvl = G.level; before = keys(); started = G.time; H.sim.length = 0; }
    const draw = n % EVERY === 0 || fresh, quiet = R.draw; if (draw) R.draw = real; fr = { prog: 0, tex: 0, texN: 0, buf: 0, bufN: 0, sub: 0, mip: 0, big: [] }; on = true;
    const t0 = performance.now(); try { return tick.call(SR.Main, dt); } finally {
      const ms = performance.now() - t0, now = keys(), up = fr.tex + fr.buf; on = false; if (draw) R.draw = quiet;
      if (fr.prog) { let k = 0; now.forEach((p, id) => { if (!before.has(id)) { k++; console.warn('PROGRAM ' + at() + ' ' + p.name + ' | ' + diff(p, before) + ' | ' + whose(p)); } }); if (k < fr.prog) console.warn('PROGRAM ' + at() + ' ' + (fr.prog - k) + ' built and thrown away again in the same step'); H.prog += fr.prog; }
      before = now; if (fr.big.length && up > 2.5e5) console.warn('UPLOAD ' + at() + ' textures ' + (fr.tex / 1024 | 0) + 'K in ' + fr.texN + ', buffers ' + (fr.buf / 1024 | 0) + 'K in ' + fr.bufN + ', mips ' + fr.mip + ' ' + fr.big.slice(0, 6).join(' '));
      if (draw) {
        H.frames++; const k = SR.Menu.id, u = H.up[k] = H.up[k] || { n: 0, sub: 0, buf: 0, tex: 0, bufN: 0, subMax: 0 }; u.n++; u.sub += fr.sub; u.buf += fr.buf; u.tex += fr.tex; u.bufN += fr.bufN; u.subMax = Math.max(u.subMax, fr.sub);
      } else if (ms > 7) { H.sim.push(ms); if (ms > 14 && H.list.length < 400) { H.list.push([+ms.toFixed(1), at()]); if (ms > 20) console.warn('SLOW STEP ' + ms.toFixed(1) + ' ms ' + at()); } }
    }
  };
  setInterval(() => { if (SR.Menu.at && H.frames && !H.told) { H.told = 1; console.warn('PER DRAWN FRAME ' + JSON.stringify(Object.fromEntries(Object.entries(H.up).map(([k, u]) => [k, { frames: u.n, subKB: Math.round(u.sub / u.n / 1024), subMaxKB: Math.round(u.subMax / 1024), bufKB: Math.round(u.buf / u.n / 1024), bufs: +(u.bufN / u.n).toFixed(1), texKB: Math.round(u.tex / u.n / 1024) }])))); } else if (!SR.Menu.at) H.told = 0; }, 60);
})();
