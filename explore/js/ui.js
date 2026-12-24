/*
 * Explore: the page round the view (see explore/ in README.md).
 *
 * EX.open(P) opens a place: the start screen, then the walk itself with its map, time of day, tour, photos and settings,
 * and a card for each sight you come up to. P is the place's own file (princeton/place.js says what goes in it). What a
 * visitor has found and how they like things set stay in this browser (explore:<id> and explore:set).
 */
(function (G) {
  'use strict';
  const EX = G.EX = G.EX || {}, D = G.document, { clamp } = EX.util, $ = (s, e) => (e || D).querySelector(s), RAD = Math.PI / 180;
  const read = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const icon = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, I = {
    back: icon('<path d="M15 5l-7 7 7 7"/>'), map: icon('<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4zM9 4v14M15 6v14"/>'), time: icon('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>'),
    tour: icon('<path d="M8 5.5v13l10.5-6.5L8 5.5z"/>'), fly: icon('<path d="M3 13c4-1 6-4 9-8 3 4 5 7 9 8-4 0-6 1-9 5-3-4-5-5-9-5z"/>'), photo: icon('<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>'),
    on: icon('<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4zM15.5 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>'), off: icon('<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4zM16 9.5l5 5M21 9.5l-5 5"/>'), set: icon('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>'),
    x: icon('<path d="M6 6l12 12M18 6L6 18"/>'), up: icon('<path d="M6 14l6-6 6 6"/>'), dn: icon('<path d="M6 10l6 6 6-6"/>') };

  // how much this computer can draw: 2 with a real graphics card, 1 on built-in graphics, phones and tablets, 0 on small machines
  function pickQuality(gpu) {
    const touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches, mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4;
    if (/CrOS/.test(navigator.userAgent) || mem <= 2 || cores <= 2 || /swiftshader|llvmpipe|software|basic render/i.test(gpu) || /Mali-[4T]|Adreno \(TM\) [1-5]\d\d|PowerVR|Intel.*(HD Graphics [2-5]\d\d\d?\b|HD Graphics\)|GMA)/i.test(gpu)) return 0;
    if (touch || mem <= 4 || cores <= 4 || /Intel|Mali|Adreno|Apple GPU|AMD Radeon\(TM\) (R\d|Vega \d) Graphics|Radeon Graphics/i.test(gpu)) return 1;
    return 2;
  }
  function graphics() {
    try { const c = D.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return null; const e = g.getExtension('WEBGL_debug_renderer_info'), n = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); const ok = g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'); const l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return ok ? n : null; } catch (e) { return null; }
  }

  EX.open = function (P) {
    const q = new URLSearchParams(location.search), key = 'explore:' + P.id, set = read('explore:set', { q: -1, sens: 1, sway: !matchMedia('(prefers-reduced-motion: reduce)').matches, sound: true, fov: 62 }), got = read(key, { found: [], seen: false });
    const view = $('#view'), stage = $('#stage'), start = $('#start'), fade = $('#fade'), bar = $('#start .bar i'), go = $('#start .go'), body = D.body, coarse = matchMedia('(pointer: coarse)').matches; if (coarse) body.classList.add('touch');
    const gpu = graphics(), fail = (t, b) => { go.innerHTML = `<p class="say">${t}</p>`; if (b) go.append(b); };
    if (!gpu || typeof DecompressionStream === 'undefined' || !G.Worker) { fail('This browser can’t draw the 3D view. Try an up-to-date Chrome, Edge, Firefox or Safari.'); return; }
    const Q = q.has('q') ? +q.get('q') : set.q >= 0 ? set.q : pickQuality(gpu), still = q.has('still'), soft = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
    const season = P.seasons[0], ui = { season: season.id, hours: P.hours, panel: null };
    let W = null, A = null, snd = new EX.Sound(), started = false, scale = 1, raf = 0, last = 0, near = null, went = null, shut = null, toastT = 0, tour = null, map = null, dirty = false;

    /* ---------- loading ---------- */
    const sun = h => h - ((P.seasons.find(x => x.id === ui.season) || season).noon || P.noon);   // from the clock on the wall to the sun's own time
    const url = s => P.dir + s;
    (async () => {
      W = new EX.World({ canvas: view, quality: Q, dir: P.dir, three: EX.three, sets: (P.sets || []).map(url), lat: P.lat, hours: sun(ui.hours), decl: season.decl, season: season.id, paint: P.paint, prepare: P.prepare, place: P });
      await W.load(f => { bar.style.transform = `scaleX(${f.toFixed(3)})`; });
      A = new EX.Walk(W, stage, { stick: $('#stick'), knob: $('#knob'), onStep: (x, y, run) => snd.step(W.surface(x, y), run), onFly }); A.sens = set.sens; A.fov = set.fov; A.still = !set.sway;
      fit(); bar.style.transform = 'scaleX(.92)'; await new Promise(r => setTimeout(r, 30));
      A.put(...P.start.slice(0, 2), P.start[2] * RAD, P.start[3] * RAD); W.draw(0); open(); A.step(0); W.draw(0); if (!still) measure(); bar.style.transform = 'scaleX(1)';
      view.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); toast('The graphics card stopped drawing.', 'Reload', () => location.reload(), 1e9); });
      go.innerHTML = `<button class="big" id="walk">${got.seen ? 'Walk on' : 'Walk in'}</button><button class="quiet" id="tourit">Take the tour</button>` + (soft ? '<p class="say">This computer is drawing without a graphics card, so moving will be slow.</p>' : '');
      $('#walk').onclick = () => enter(false); $('#tourit').onclick = () => enter(true); start.classList.add('ready'); $('#walk').focus({ preventScroll: true });
      if (still) { G.__ex = { W, A, ui, P, enter, draw: () => W.draw(0), tick, openMap, startTour, go: jump }; return; }
      last = performance.now(); raf = requestAnimationFrame(loop);
    })().catch(e => { console.error(e); const b = D.createElement('button'); b.className = 'quiet'; b.textContent = 'Try again'; b.onclick = () => location.reload(); fail('The place didn’t load. Check the connection and try again.', b); });

    // the view behind the start screen: one slow flight after another
    let shot = 0; const open = () => { const o = P.opening[shot++ % P.opening.length]; A.glide(o.from, o.at, o.secs, () => { if (!started) { fade.classList.add('on'); setTimeout(() => { if (!started) open(); fade.classList.remove('on'); }, 320); } }); };

    function enter(withTour) {
      started = true; start.classList.add('gone'); setTimeout(() => { start.hidden = true; }, 700); $('#hud').hidden = false; got.seen = true; save(key, got); snd.on(set.sound); A.stopGlide(); A.on = true;
      if (withTour) return startTour(); const l = got.at; if (l && (l[3] !== undefined || W.free(l[0], l[1]))) A.put(l[0], l[1], l[2], 0, l[3]); else A.put(P.start[0], P.start[1], P.start[2] * RAD, P.start[3] * RAD);
      setTimeout(() => $('#keys').classList.add('off'), 14000);
    }

    /* ---------- each frame, and keeping it quick ---------- */
    const fit = () => { W.resize(G.innerWidth, G.innerHeight, scale); if (map) map.fit(); };
    let rz = 0; G.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (W && A) { fit(); if (still) W.draw(0); } }, 120); });
    function measure() { const gl = W.renderer.getContext(), px = new Uint8Array(4); for (let i = 0; i < 3; i++) { const t = performance.now(); W.draw(0); W.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ms = performance.now() - t; if (i === 2 && ms > 19) { scale = clamp(Math.sqrt(17 / ms), 0.5, 1); fit(); } } }
    let acc = 0, cnt = 0, calm = 0, slow = 0, offered = false, backs = 0;
    function pace(ms) {
      if (ms > 250) return; acc += ms; if (++cnt < 45) return; const a = acc / cnt; acc = cnt = 0; if (calm-- > 0) return;
      if (a > 23 && scale > 0.5) { scale = Math.max(0.5, scale * clamp(18 / a, 0.72, 0.92)); calm = 2; backs++; fit(); } else if (a < 17.4 && scale < 1 && backs < 4) { scale = Math.min(1, scale * 1.1); calm = 4; fit(); }
      slow = a > 45 ? slow + 1 : 0; if (slow > 3 && Q > 0 && !offered) { offered = true; toast('Running slowly here. Lighter detail will be smoother.', 'Switch', () => { keep(); set.q = Q - 1; save('explore:set', set); location.reload(); }, 14000); }
    }
    // how near the sea is, for its sound: 1 at the water's edge, 0 from 70 m inland or as high up
    const shoreNear = up => { const r = P.sea && W.place.shore; if (!r) return 0; let b = 1e9; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((A.x - p[0]) * dx + (A.y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); b = Math.min(b, Math.hypot(A.x - p[0] - dx * t, A.y - p[1] - dy * t)); } return clamp(1 - b / 70, 0, 1) * clamp(1 - up / 70, 0, 1); };
    let sTick = 0, pTick = 0;
    function tick(dt) {
      A.step(dt);
      if (started && (pTick -= dt) < 0) { pTick = 0.25; place(); rides(); }
      if ((sTick -= dt) < 0) { sTick = 0.4; const up = A.z - W.ground(A.x, A.y); snd.tick(W.light.el === undefined ? 30 : W.light.el, W.open(A.x, A.y), up, ui.season, shoreNear(up)); }
    }
    function loop(t) {
      raf = requestAnimationFrame(loop); const ms = t - last; last = t; if (D.hidden || map && map.on) return; pace(ms); const dt = Math.min(0.066, ms / 1000);
      if (dirty) { dirty = false; W.setTime(sun(ui.hours), W.decl); } tick(dt); W.draw(dt);
    }
    D.addEventListener('visibilitychange', () => { snd.rest(D.hidden); last = performance.now(); keep(); }); G.addEventListener('pagehide', keep);
    const high = (x, y, z) => !!P.lifts && z - W.ground(x, y) > 1;   // up inside something: the height has to be kept with the spot
    function keep() { if (started && A && !A.fly && !A.gliding()) { got.at = [Math.round(A.x * 10) / 10, Math.round(A.y * 10) / 10, Math.round(A.yaw * 100) / 100]; if (high(A.x, A.y, A.feet())) got.at.push(Math.round(A.feet() * 10) / 10); save(key, got); } }

    /* ---------- where you are, and the card for each sight ---------- */
    build(); const at = $('#at'), card = $('#card');
    P.sights.forEach(s => { s.pin = s.pin || [s.x, s.y]; s.r = Math.max(s.r, Math.hypot(s.x - s.go[0], s.y - s.go[1]) + 3); });   // the spot the map takes you to always counts as being there
    const level = s => !s.z || s.z.some((v, i) => i % 2 === 0 && A.z > v && A.z < s.z[i + 1]);
    function place() {
      const n = near || A.fly && A.z - W.ground(A.x, A.y) > 40 ? '' : W.nameAt(A.x, A.y) || ''; if (n !== at.dataset.n) { at.dataset.n = n; if (n) at.textContent = n; at.classList.toggle('on', !!n); }
      if (tour) return; if (went && (Math.hypot(A.x - went.x, A.y - went.y) > 9 || Math.abs(A.z - went.z) > 6)) went = null; let b = went && went.s, bd = 1e9; if (!went) P.sights.forEach(s => { const d = Math.hypot(s.x - A.x, s.y - A.y) / (s.r * (near === s ? 1.25 : 1)), o = s.small ? d - 1 : d; if (d < 1 && o < bd && level(s)) { bd = o; b = s; } }); if (b !== near) { if (near !== b) shut = shut === b ? shut : null; near = b; show(b); }
    }
    function show(s, still) {
      if (!s || shut === s) { card.classList.remove('on'); return; } const fresh = !got.found.includes(s.id); if (fresh) { got.found.push(s.id); save(key, got); if (map) map.list(); }
      const n = got.found.filter(id => P.sights.some(x => x.id === id)).length, all = n === P.sights.length;
      card.innerHTML = `<h2>${s.name}</h2><p class="by">${s.by}</p><p class="tx">${s.text}</p>` + (still ? '' : `<p class="n">${fresh ? '<b>New.</b> ' : ''}${all ? `You have found all ${n}.` : `${n} of ${P.sights.length} sights found`}</p>`) + `<button class="more">Read</button><button class="x" aria-label="Close">${I.x}</button>`;
      card.classList.toggle('open', !!still); $('.x', card).onclick = () => { shut = s; card.classList.remove('on'); }; $('.more', card).onclick = () => card.classList.add('open'); requestAnimationFrame(() => card.classList.add('on'));
    }
    function toast(t, b, f, ms) { const e = $('#toast'); e.innerHTML = `<span>${t}</span>`; if (b) { const x = D.createElement('button'); x.textContent = b; x.onclick = () => { e.classList.remove('on'); f(); }; e.append(x); } e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms || 3200); }
    function onFly(v) { const b = $('[data-a=fly]'); if (b) b.setAttribute('aria-pressed', v); body.classList.toggle('flying', v); if (v) toast(coarse ? 'Flying. Look where you want to go.' : 'Flying. Space goes up, C goes down, Shift is faster.', 0, 0, 3600); else if (A.z - W.ground(A.x, A.y) > 3) { const p = W.outside(A.x, A.y); A.x = p[0]; A.y = p[1]; } }
    // go somewhere else on the map, through black; to a sight, its card stays up until you walk away, however near the next one is
    const visit = s => jump(s.go[0], s.go[1], s.go[2] * RAD, (s.go[3] || 0) * RAD, s, s.go[4]);
    function jump(x, y, yaw, pitch, s, z) { if (tour) endTour(true); fade.classList.add('on'); setTimeout(() => { const p = z === undefined ? W.outside(x, y) : [x, y]; A.put(p[0], p[1], yaw === undefined ? A.yaw : yaw, pitch || 0, z); onFlyOff(); near = null; went = s ? { s, x: p[0], y: p[1], z: A.z } : null; place(); rides(); setTimeout(() => fade.classList.remove('on'), 90); }, still ? 0 : 300); }
    const onFlyOff = () => { const b = $('[data-a=fly]'); b.setAttribute('aria-pressed', false); body.classList.remove('flying'); };

    /* ---------- ways up: a door offers the places it leads to ---------- */
    let ride = null; const take = i => { const t = ride && ride.to[i]; if (t) jump(t[1], t[2], t[3] * RAD, (t[4] || 0) * RAD, null, t[5]); };
    function rides() {
      if (!P.lifts) return; const f = A.feet(), r = tour || A.fly || A.gliding() ? null : P.lifts.find(l => Math.abs(f - l.at[3]) < 2 && Math.hypot(l.at[0] - A.x, l.at[1] - A.y) < l.at[2] + (l === ride ? 0.6 : 0)) || null; if (r === ride) return; ride = r; const e = $('#ride'); e.classList.toggle('on', !!r); if (!r) return;
      e.innerHTML = '<span>Go to</span>' + r.to.map((t, i) => `<button data-i="${i}">${coarse ? '' : `<kbd>${i + 1}</kbd>`}${t[0]}</button>`).join(''); e.onclick = v => { const b = v.target.closest('button'); if (b) take(+b.dataset.i); };
    }

    /* ---------- the tour: from sight to sight by air ---------- */
    function startTour(from) {
      closePanel(); if (map) map.show(false); if (D.exitPointerLock) D.exitPointerLock(); const list = P.sights.filter(s => s.fly); let i = (from || 0) - 1; body.classList.add('touring'); A.on = false; onFlyOff(); if (ride) { ride = null; $('#ride').classList.remove('on'); }
      const next = d => { i += d; if (i >= list.length || i < 0) return endTour(); fade.classList.add('on'); setTimeout(() => { if (!tour) return; const s = list[i]; A.glide(s.fly.from, s.fly.at, s.fly.secs || 11, () => next(1)); show(s, true); fade.classList.remove('on'); }, still ? 0 : i === (from || 0) && d === 1 ? 60 : 300); };
      const b = $('#tourbar'); b.hidden = false; b.innerHTML = '<button data-t="back">Back</button><button data-t="walk">Walk here</button><button data-t="next">Next</button><button data-t="end">End tour</button>';
      b.onclick = e => { const a = e.target.dataset.t; if (a === 'back') next(i ? -1 : 0); else if (a === 'next') next(1); else if (a === 'end') endTour(); else if (a === 'walk') { const s = list[i]; endTour(true); visit(s); } };
      tour = { list, next, get i() { return i; } }; next(1);
    }
    function endTour(quiet) { const t = tour; tour = null; body.classList.remove('touring'); $('#tourbar').hidden = true; card.classList.remove('on'); near = null; A.stopGlide(); A.on = true; if (!quiet) { const s = t.list[clamp(t.i, 0, t.list.length - 1)]; visit(s); } }

    /* ---------- the controls ---------- */
    function build() {
      const hud = $('#hud'), T = (a, i, n, k, c) => `<button data-a="${a}" class="${c || ''}" aria-label="${n}" title="${n}${k ? ' (' + k + ')' : ''}">${i}<span>${n}</span></button>`;
      hud.innerHTML = `<div class="tl"><a class="pill back" href="/explore/" aria-label="All places">${I.back}<span>${P.short}</span></a><div id="at" aria-live="polite"></div></div>
        <div class="tools pill" role="toolbar" aria-label="Controls">${T('map', I.map, 'Map', 'M') + T('tour', I.tour, 'Tour', '', 'lg') + T('time', I.time, 'Light', 'T') + T('fly', I.fly, 'Fly', 'F') + T('photo', I.photo, 'Photo', 'P', 'lg') + T('sound', set.sound ? I.on : I.off, 'Sound', 'N', 'lg') + T('set', I.set, 'Settings')}</div>
        <div id="keys"><span><kbd>W A S D</kbd>walk</span><span><kbd>Shift</kbd>run</span><span><kbd>click</kbd>look with the mouse</span><span><kbd>F</kbd>fly</span><span><kbd>M</kbd>map</span></div>
        <div id="stick"><div id="knob"></div></div><div id="lift"><button class="pill" data-k="up" aria-label="Up">${I.up}</button><button class="pill" data-k="dn" aria-label="Down">${I.dn}</button></div>
        <div id="card" role="region" aria-label="About this sight"></div><div id="ride" class="pill" role="group" aria-label="Ways up and down"></div><div id="tourbar" class="pill" hidden></div>`;
      $('.tools', hud).onclick = e => { const b = e.target.closest('button'); if (b) act(b.dataset.a); };
      hud.querySelectorAll('[data-k]').forEach(b => { const k = b.dataset.k, f = v => e => { e.preventDefault(); A.press(k, v); }; b.addEventListener('pointerdown', f(true)); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, f(false))); });
      D.addEventListener('keydown', e => { if (!started || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; if (e.code === 'Escape') { if (map && map.on) map.show(false); else if (ui.panel) closePanel(); else if (tour) endTour(); return; } if (ride && /^Digit[1-9]$/.test(e.code) && !ui.panel && !(map && map.on)) { take(e.code[5] - 1); return; } const k = { KeyM: 'map', KeyT: 'time', KeyP: 'photo', KeyN: 'sound', KeyH: 'hide' }[e.code]; if (k && !(tour && k !== 'sound')) { if (map && map.on && k !== 'map') return; act(k); } });
    }
    function act(a) {
      if (a === 'map') { map && map.on ? map.show(false) : openMap(); } else if (a === 'tour') startTour(); else if (a === 'time') panel('time'); else if (a === 'set') panel('set'); else if (a === 'fly') A.toggleFly(); else if (a === 'photo') photo(); else if (a === 'hide') $('#hud').classList.toggle('off');
      else if (a === 'sound') { set.sound = !set.sound; save('explore:set', set); snd.on(set.sound); const b = $('[data-a=sound]'); b.firstElementChild.outerHTML = set.sound ? I.on : I.off; if (coarse || ui.panel) toast(set.sound ? 'Sound on' : 'Sound off', 0, 0, 1400); }
    }
    function photo() {
      W.draw(0); view.toBlob(b => { if (!b) return; const n = P.id + '-' + Date.now().toString(36) + '.jpg', a = D.createElement('a'), f = typeof File === 'function' ? new File([b], n, { type: 'image/jpeg' }) : null;
        if (coarse && f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(() => {}); return; } a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Photo saved to your downloads.', 0, 0, 2200); }, 'image/jpeg', 0.94); fade.style.transition = 'none'; fade.style.background = '#fff'; fade.style.opacity = 0.5; requestAnimationFrame(() => { fade.style.transition = ''; fade.style.opacity = ''; setTimeout(() => { fade.style.background = ''; }, 320); });
    }
    const clock = h => { const m = Math.round(h * 60 / 5) * 5, a = Math.floor(m / 60) % 24; return `${a % 12 || 12}:${String(m % 60).padStart(2, '0')} ${a < 12 ? 'am' : 'pm'}`; };
    function closePanel() { const p = $('.panel'); if (p) p.remove(); D.querySelectorAll('.tools [aria-expanded]').forEach(b => b.removeAttribute('aria-expanded')); ui.panel = null; }
    function panel(k) {
      const was = ui.panel; closePanel(); if (was === k) return; ui.panel = k; if (D.exitPointerLock) D.exitPointerLock(); $(`[data-a=${k}]`).setAttribute('aria-expanded', true); const p = D.createElement('div'); p.className = 'panel'; p.setAttribute('role', 'dialog');
      const seg = (n, o, v) => `<div class="seg" data-s="${n}">${o.map(x => `<button data-v="${x[0]}" aria-pressed="${String(x[0]) === String(v)}">${x[1]}</button>`).join('')}</div>`, wire = (n, f) => $(`[data-s=${n}]`, p).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $(`[data-s=${n}]`, p).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.v); });
      if (k === 'time') {
        p.setAttribute('aria-label', 'Light'); p.innerHTML = `<h2><span>Time of day</span><output>${clock(ui.hours)}</output></h2><input id="hour" type="range" min="5" max="21" step="0.0833" value="${ui.hours}" aria-label="Time of day"><h3>Season</h3>` + seg('season', P.seasons.map(s => [s.id, s.name]), ui.season) + '<p>The sun follows its real path here for that season.</p>';
        $('#hour', p).oninput = e => { const h0 = Math.floor(ui.hours); ui.hours = +e.target.value; $('output', p).textContent = clock(ui.hours); dirty = true; if (still) { dirty = false; W.setTime(sun(ui.hours), W.decl); } const h1 = Math.floor(ui.hours); if (h1 !== h0 && P.bell) { clearTimeout(ui.bt); ui.bt = setTimeout(() => ring(), 500); } };
        wire('season', v => { ui.season = v; const s = P.seasons.find(x => x.id === v); W.setSeason(v); W.setTime(sun(ui.hours), s.decl); });
      } else {
        p.setAttribute('aria-label', 'Settings'); p.innerHTML = `<h2>Settings</h2><h3>Detail</h3>${seg('q', [[0, 'Light'], [1, 'Medium'], [2, 'Full']], Q)}<h3>Turning speed</h3><input id="sens" type="range" min="0.4" max="2.2" step="0.1" value="${set.sens}" aria-label="Turning speed"><h3>Width of view</h3><input id="fov" type="range" min="45" max="78" step="1" value="${set.fov}" aria-label="Width of view"><h3>Sway as you walk</h3>${seg('sway', [[1, 'On'], [0, 'Off']], set.sway ? 1 : 0)}<div class="row"><button data-a="tour">Take the tour</button><button data-a="photo">Take a photo</button><button data-a="sound">Sound on or off</button><button data-a="full">Full screen</button></div>`;
        wire('q', v => { if (+v === Q) return; keep(); set.q = +v; save('explore:set', set); toast('Loading again with the new detail', 0, 0, 5000); setTimeout(() => location.reload(), 500); }); wire('sway', v => { set.sway = v === '1'; A.still = !set.sway; save('explore:set', set); });
        $('#sens', p).oninput = e => { A.sens = set.sens = +e.target.value; save('explore:set', set); }; $('#fov', p).oninput = e => { A.fov = set.fov = +e.target.value; save('explore:set', set); };
        $('.row', p).onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'full') { D.fullscreenElement ? D.exitFullscreen() : (D.documentElement.requestFullscreen && D.documentElement.requestFullscreen()); return; } if (b.dataset.a !== 'sound') closePanel(); act(b.dataset.a); };
      }
      $('#hud').append(p); const f = $('input,button', p); f && f.focus({ preventScroll: true });
    }
    stage.addEventListener('pointerdown', () => { if (ui.panel) closePanel(); });
    const ring = () => { const d = Math.hypot(P.bell[0] - A.x, P.bell[1] - A.y), h = Math.floor(ui.hours) % 12 || 12; snd.bell(Math.min(h, 12), clamp(1.1 - d / 900, 0.12, 1)); };

    /* ---------- the map ---------- */
    function openMap() { if (!map) map = new Chart(); closePanel(); if (D.exitPointerLock) D.exitPointerLock(); map.show(true); }
    function Chart() {
      const M = this, el = D.createElement('div'); el.id = 'map'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Map'); el.innerHTML = `<button class="pill back close">${I.back}<span>Back to the walk</span></button><div class="sheet"><canvas></canvas></div><div class="side"><h2>${P.name}</h2><p>Pick a sight, or press anywhere on the map to stand there.</p><ol></ol></div>`; body.append(el);
      const sheet = $('.sheet', el), cv = $('canvas', el), g = cv.getContext('2d'), ol = $('ol', el), w = W.place.world, base = D.createElement('canvas'), BS = 2.2; M.on = false; let k = 1, cx = P.map ? P.map[0] : 0, cy = P.map ? P.map[1] : 0, cw = 0, ch = 0, dpr = 1, kMin = 0.3;
      // the place itself is drawn once
      { base.width = (w[1] - w[0]) * BS; base.height = (w[3] - w[2]) * BS; const c = base.getContext('2d', { alpha: false }); c.fillStyle = '#1E2420'; c.fillRect(0, 0, base.width, base.height); c.setTransform(BS, 0, 0, -BS, -w[0] * BS, w[3] * BS); c.lineJoin = c.lineCap = 'round'; const pl = W.place, poly = (r, f) => { c.fillStyle = f; c.beginPath(); r.forEach(x => { x.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }); c.fill('evenodd'); }, col = { grass: '#26302A', turf: '#2C3A30', wood: '#1D2A22', water: '#1E3440', asphalt: '#2B2D30', paved: '#3A3A38', track: '#4A332B' };
        pl.areas.forEach(a => { if (col[a[0]]) poly(a[1], col[a[0]]); }); c.fillStyle = 'rgba(70,104,74,.42)'; for (let i = 0; i < pl.trees.length; i += 4) { c.beginPath(); c.arc(pl.trees[i], pl.trees[i + 1], pl.trees[i + 3] * 0.9, 0, 7); c.fill(); }
        pl.ways.forEach(q => { c.strokeStyle = q[0] === 'r' ? '#3B3E42' : '#77705F'; c.lineWidth = q[0] === 'r' ? q[2] : Math.max(1.2, q[2] * 0.7); c.beginPath(); q[4].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); });
        pl.buildings.forEach(b => { poly(b.p, b.n ? '#C9BFA9' : '#69655C'); }); (pl.tombs || []).forEach(q => poly([q.p], '#8A8069')); (pl.ruins || []).forEach(q => poly(q.p, '#8C7361')); 
        // what a place draws itself (plan), or else its pyramids (hulls): four faces, lit from the north-west as maps are
        if (P.plan) P.plan(poly); else (P.hulls || []).forEach(q => { const [x, y, a, b] = [q.x, q.y, q.a, q.b], v = [[x - a, y + b], [x + a, y + b], [x + a, y - b], [x - a, y - b]]; ['#D8CBAA', '#A89B7C', '#8C8064', '#C4B794'].forEach((f, i) => poly([[v[i], v[(i + 1) % 4], [x, y]]], f)); }); }
      const sx = x => (x - cx) * k + cw / 2, sy = y => ch / 2 - (y - cy) * k;
      M.fit = () => { if (!M.on) return; dpr = Math.min(2, G.devicePixelRatio || 1); cw = sheet.clientWidth; ch = sheet.clientHeight; cv.width = cw * dpr; cv.height = ch * dpr; kMin = Math.min(cw / (w[1] - w[0]), ch / (w[3] - w[2])) * 0.95; k = Math.max(k, kMin); M.draw(); };
      M.draw = () => {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#15171A'; g.fillRect(0, 0, cw, ch); g.imageSmoothingQuality = 'high'; g.drawImage(base, sx(w[0]), sy(w[3]), (w[1] - w[0]) * k, (w[3] - w[2]) * k); g.textAlign = 'center'; g.textBaseline = 'middle'; const ac = getComputedStyle(D.documentElement).getPropertyValue('--ac').trim() || '#FF9A3C', boxes = [];
        P.sights.forEach((s, i) => { const x = sx(s.pin[0]), y = sy(s.pin[1]), f = got.found.includes(s.id); g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = f ? ac : '#F4F2EC'; g.fill(); g.fillStyle = '#0B0C0E'; g.font = '600 12.5px "Inter Tight",sans-serif'; g.fillText(i + 1, x, y + 0.5); boxes.push([x - 12, y - 12, x + 12, y + 12]); });
        g.textAlign = 'left'; g.font = '600 13.5px "Inter Tight",sans-serif'; P.sights.forEach((s, i) => { const tw = g.measureText(s.short || s.name).width, y = sy(s.pin[1]); let x = sx(s.pin[0]) + 17; if (x < cw && x + tw > cw - 4) x -= 34 + tw; /* no room on the right: its name goes on the left */ const b = [x - 2, y - 9, x + tw + 2, y + 9]; if (boxes.some((q, j) => j !== i && q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) return; boxes.push(b); g.lineWidth = 4; g.strokeStyle = 'rgba(15,17,19,.85)'; g.lineJoin = 'round'; g.strokeText(s.short || s.name, x, y); g.fillStyle = '#F4F2EC'; g.fillText(s.short || s.name, x, y); });
        const x = sx(A.x), y = sy(A.y); g.save(); g.translate(x, y); g.rotate(A.yaw); const cone = g.createLinearGradient(0, 0, 0, -58); cone.addColorStop(0, 'rgba(120,190,255,.6)'); cone.addColorStop(1, 'rgba(120,190,255,0)'); g.fillStyle = cone; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -56); g.lineTo(30, -56); g.fill(); g.restore(); g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fillStyle = '#5AA9FF'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke();
        const m = [50, 100, 200, 500].find(v => v * k > 60) || 500; g.fillStyle = 'rgba(244,242,236,.85)'; g.fillRect(16, ch - 22, m * k, 2); g.font = '500 12.5px "IBM Plex Mono",monospace'; g.fillText(m + ' m', 16, ch - 34);
        if (P.up) { g.save(); g.translate(cw - 34, ch - 40); g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fillStyle = 'rgba(15,17,19,.8)'; g.fill(); g.rotate(-P.up * Math.PI / 180); g.beginPath(); g.moveTo(0, -17); g.lineTo(5.5, -3); g.lineTo(-5.5, -3); g.fillStyle = ac; g.fill(); g.translate(0, 6); g.rotate(P.up * Math.PI / 180); g.fillStyle = '#F4F2EC'; g.textAlign = 'center'; g.font = '600 13px "Inter Tight",sans-serif'; g.fillText('N', 0, 0.5); g.restore(); }      // a map that isn't laid out with north at the top says where north is
      };
      M.list = () => { ol.innerHTML = P.sights.map((s, i) => `<li><button data-i="${i}"><span class="no">${i + 1}</span><span>${s.name}</span><span class="ok">${got.found.includes(s.id) ? 'found' : ''}</span></button></li>`).join(''); }; M.list();
      ol.onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = P.sights[b.dataset.i]; M.show(false); visit(s); };
      M.show = v => { M.on = v; el.hidden = !v; if (v) { M.list(); if (k < 0.01 || !M.seen) { M.seen = 1; M.fit(); k = Math.max(kMin, Math.min(cw, ch) / (P.map ? P.map[2] : 600)); } M.fit(); $('.close', el).focus({ preventScroll: true }); } last = performance.now(); };
      $('.close', el).onclick = () => M.show(false);
      const pts = new Map(); let moved = 0, sp = 0;
      sheet.addEventListener('pointerdown', e => { sheet.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; if (pts.size === 2) { const a = [...pts.values()]; sp = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); moved = 99; } });
      const zoom = (f, x, y) => { const r = sheet.getBoundingClientRect(), mx = x - r.left - cw / 2, my = y - r.top - ch / 2, k2 = clamp(k * f, kMin, 6); cx += mx / k - mx / k2; cy -= my / k - my / k2; k = k2; M.draw(); };
      sheet.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (sp > 0) zoom(d / sp, (a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2); sp = d; return; } moved += Math.hypot(dx, dy); if (moved > 5) { cx = clamp(cx - dx / k, w[0], w[1]); cy = clamp(cy + dy / k, w[2], w[3]); M.draw(); } });
      const end = e => { const had = pts.delete(e.pointerId); if (!had || e.type === 'pointercancel' || moved > 5 || pts.size) return; const r = sheet.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = P.sights.map(s => [Math.hypot(sx(s.pin[0]) - x, sy(s.pin[1]) - y), s]).sort((a, b) => a[0] - b[0])[0]; M.show(false); if (s[0] < 17) visit(s[1]); else jump(clamp((x - cw / 2) / k + cx, w[0] + 14, w[1] - 14), clamp((ch / 2 - y) / k + cy, w[2] + 14, w[3] - 14)); };
      sheet.addEventListener('pointerup', end); sheet.addEventListener('pointercancel', end); sheet.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY); }, { passive: false });
    }
  };
})(window);
