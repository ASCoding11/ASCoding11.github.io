/*
 * Longspur: everything drawn over the picture. The HUD while you play, the screens (title, pause, map, shops, settings,
 * how to play, going down), the words people say, and the touch controls on phones. All of it is DOM over the canvas,
 * built once, and a HUD element is touched only when its value changes.
 *
 *   LS.hud.title()        show the title (main.js calls it when everything is loaded)
 *   LS.hud.open           the name of the screen that is up, or null
 *
 * It listens for: 'toast' (text, key), 'talk' (who, line), 'goal', 'jobStart' / 'jobDone' / 'jobFail', 'cash', 'shop' (id),
 * 'map', 'pause', 'fade' (fn), 'down' (lost, fn), 'hurt'. It writes LS.input for touch, and LS.save.set from Settings.
 * The look follows the style brief in core.js: ink plates with paper type over the picture, paper plates with ink type
 * for menus, brass for the one thing to press, Rye for poster heads. The three meters are plain ledger bars.
 */
(function () {
'use strict';
const LS = window.LS, { clamp, lerp, smooth, wrap, land, gfx } = LS, TU = LS.TUNING, PI = Math.PI, t = LS.t, I = LS.input, pl = LS.player;
const hud = LS.hud = { parts, open: null, way: null }, S = () => LS.save, story = () => LS.story || {};
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svg = (d, vb) => '<svg viewBox="0 0 ' + (vb || '24 24') + '" aria-hidden="true">' + d + '</svg>';
const IC = {
  hp: svg('<path d="M12 20.5 4.6 13a4.7 4.7 0 0 1 6.6-6.7l.8.8.8-.8A4.7 4.7 0 0 1 19.4 13z" fill="currentColor"/>'),
  stam: svg('<path d="M13.5 2 5 13.5h5.5L9.5 22 19 10h-6z" fill="currentColor"/>'),
  steady: svg('<path d="M6 3h12v3.5L13.6 12 18 17.5V21H6v-3.5L10.4 12 6 6.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 18.5h6L12 15z" fill="currentColor"/>'),
  horse: svg('<path d="M6 21v-9a6 6 0 0 1 12 0v9h-3.4v-9a2.6 2.6 0 0 0-5.2 0v9z" fill="currentColor"/>'),
  fire: svg('<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'),
  aim: svg('<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>'),
  reload: svg('<path d="M19 12a7 7 0 1 1-2.2-5.1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M19.5 3.5v5h-5z" fill="currentColor"/>'),
  use: svg('<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10l5.2 1.2A2.4 2.4 0 0 1 19 13.6V16a5 5 0 0 1-5 5h-1.6a5 5 0 0 1-4-2L5 14.5a1.6 1.6 0 0 1 2.5-2z" fill="currentColor"/>'),
  run: svg('<path d="M4 20l5-5-2-4 5-4 3 3 4 1M9 15l4 2v4" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15.5" cy="4.5" r="2" fill="currentColor"/>'),
  crouch: svg('<path d="M5 20h5l2-4 4 1 2 3M12 16l-2-5 5-1" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="7" r="2" fill="currentColor"/>'),
  whistle: svg('<path d="M3 9h9a5 5 0 1 1-4.6 7H3z" fill="currentColor"/><path d="M16 4l1.5-2M19.5 6l2-1.2M20.5 10H23" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  tonic: svg('<path d="M9.5 2h5v4l2.5 3.5V20a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9.500L9.500 6z" fill="currentColor"/>'),
  swap: svg('<path d="M4 8h13l-3-3M20 16H7l3 3" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'),
  map: svg('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  pause: svg('<path d="M7 5h3.5v14H7zM13.500 5H17v14h-3.500z" fill="currentColor"/>'),
  mark: svg('<path d="M12 2l8 10-8 10L4 12z" fill="currentColor"/>'),
  flag: svg('<path d="M6 22V3M6 4h12l-3 4 3 4H6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>')
};
const GUN = { revolver: 'Revolver', rifle: 'Repeater', shot: 'Shotgun' };
let root, scr, tch, H = {}, last = {}, toasts = [], talkQ = [], talkT = 0, cardT = 0, hurtK = 0, lowT = 0, slowT = 0, ribW = 360, prevState = 'load', titleA = 0, veilBusy = false;

// ---------- the HUD ----------
function build() {
  root = document.getElementById('hud'); scr = document.getElementById('screens'); tch = document.getElementById('touch');
  root.innerHTML =
    '<div class="job" id="hJob"><b></b><span></span><i></i></div>' +
    '<div class="rib" id="hRib"><div class="ribt"></div><div class="ribl"></div><div class="ribm"></div><em></em></div>' +
    '<div class="purse"><b id="hCash"></b><span id="hClock"></span></div>' +
    '<div class="vit" id="hVit">' + ['hp', 'stam', 'steady'].map((k) => '<div class="bar ' + k + '">' + IC[k] + '<u><i></i></u></div>').join('') + '</div>' +
    '<div class="gun" id="hGun"><div class="pips"></div><div class="gl"><b></b><span></span></div><u><i></i></u></div>' +
    '<div class="xh" id="hX"><i></i><i></i><i></i><i></i><u></u><s></s></div>' +
    '<div class="talk" id="hTalk"><b></b><span></span></div>' +
    '<div class="prompt" id="hUse"><kbd></kbd><span></span></div>' +
    '<div class="toasts" id="hToast"></div><div class="card" id="hCard"></div>';
  for (const k of ['Job', 'Rib', 'Cash', 'Clock', 'Vit', 'Gun', 'X', 'Use', 'Talk', 'Toast', 'Card']) H[k] = document.getElementById('h' + k);
  H.jobB = H.Job.children[0]; H.jobS = H.Job.children[1]; H.jobI = H.Job.children[2]; H.bars = {}; for (const k of ['hp', 'stam', 'steady']) { const b = H.Vit.querySelector('.' + k); H.bars[k] = { box: b, fill: b.querySelector('i'), ic: b.querySelector('svg') }; }
  H.pips = H.Gun.querySelector('.pips'); H.gunB = H.Gun.querySelector('b'); H.gunS = H.Gun.querySelector('span'); H.gunR = H.Gun.querySelector('u i');
  H.ribT = H.Rib.querySelector('.ribt'); H.ribL = H.Rib.querySelector('.ribl'); H.ribM = H.Rib.querySelector('.ribm'); H.useK = H.Use.querySelector('kbd'); H.useS = H.Use.querySelector('span'); H.talkB = H.Talk.children[0]; H.talkS = H.Talk.children[1];
  H.letters = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((n, i) => { const s = el('span', i % 2 ? 'sm' : '', t(n)); H.ribL.appendChild(s); return s; });
  H.mGoal = el('i', 'mk goal', IC.mark); H.mWay = el('i', 'mk way', IC.flag); H.mHorse = el('i', 'mk hs', IC.horse); H.foes = []; for (let i = 0; i < 8; i++) H.foes.push(el('i', 'mk foe'));
  for (const m of [H.mHorse, H.mWay, H.mGoal].concat(H.foes)) { m.style.display = 'none'; H.ribM.appendChild(m); }
  H.useK.textContent = 'E'; ribW = H.Rib.clientWidth || 360; H.Rib.style.setProperty('--tick', (ribW / 2.5 * PI / 12) + 'px');
  H.veil = el('div', 'veil'); document.getElementById('app').appendChild(H.veil);
  root.hidden = true; if (LS.COARSE) { document.getElementById('app').classList.add('touch'); buildTouch(); }
}
const set = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } };
const show = (k, e, on) => set(k, !!on, (v) => { e.classList.toggle('on', v); });
function clock(h) { const m = Math.floor((h % 1) * 60), hh = Math.floor(h); if (window.BackRoomLang && BackRoomLang.lang === 'es') return hh + ':' + (m < 10 ? '0' : '') + m; return ((hh + 11) % 12 + 1) + ':' + (m < 10 ? '0' : '') + m + (hh < 12 ? ' AM' : ' PM'); }
const far = (d) => (d < 995 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km');
function ribbon(yaw) {
  const k = ribW / 2.5, half = ribW / 2, a = pl.a, put = (e, key, bearing, on) => { const dx = wrap(bearing + yaw) * k, vis = on && Math.abs(dx) < half - 6; set(key + 'v', vis, (v) => { e.style.display = v ? '' : 'none'; }); if (vis) set(key + 'x', Math.round(dx * 2) / 2, (x) => { e.style.transform = 'translateX(' + x + 'px)'; }); return dx; };
  set('ribbg', Math.round(wrap(yaw) * k * 2) / 2, (x) => { H.ribT.style.backgroundPositionX = (half + x) + 'px'; });
  for (let i = 0; i < 8; i++) put(H.letters[i], 'L' + i, i * PI / 4, true);
  const j = story().job, mk = j && j.mark, bear = (x, z) => Math.atan2(x - a.x, -(z - a.z)), edge = (e, key, x, z, on) => { if (!on) { put(e, key, 0, false); return; } const b = bear(x, z), dx = wrap(b + yaw) * k; if (Math.abs(dx) >= half - 6) { set(key + 'v', true, () => { e.style.display = ''; }); set(key + 'x', dx > 0 ? half - 8 : -half + 8, (v) => { e.style.transform = 'translateX(' + v + 'px)'; }); } else put(e, key, b, true); };
  edge(H.mGoal, 'mg', mk ? mk.x : 0, mk ? mk.z : 0, !!mk); edge(H.mWay, 'mw', hud.way ? hud.way.x : 0, hud.way ? hud.way.z : 0, !!hud.way);
  const h = pl.horse, hs = h && !h.dead && !h.gone && !a.mount && Math.hypot(h.x - a.x, h.z - a.z) > 18; put(H.mHorse, 'mh', hs ? bear(h.x, h.z) : 0, hs);
  let n = 0; const G = LS.life ? LS.life.gangs : []; for (let g = 0; g < G.length && n < 8; g++) for (let i = 0; i < G[g].length && n < 8; i++) { const o = G[g][i]; if (o.dead || o.gone || o.data.state !== 'fight' || Math.hypot(o.x - a.x, o.z - a.z) > 95) continue; put(H.foes[n], 'f' + n, bear(o.x, o.z), true); n++; }
  for (; n < 8; n++) put(H.foes[n], 'f' + n, 0, false);
}
function frame(dt) {
  const st = LS.state; if (st !== prevState) { prevState = st; root.hidden = st !== 'play'; if (tch) tch.hidden = st !== 'play'; }
  hurtK = Math.max(0, hurtK - dt * 1.4); const a = pl.a;
  if (st === 'title') { titleA += dt; const an = 0.36 + 0.2 * Math.sin(titleA * 0.045), R = 200, c = gfx.cam, x = Math.sin(an) * R - 10, z = Math.cos(an) * R * 0.72; c.position.set(x, land.h(x, z) + 10.5 + 1.5 * Math.sin(titleA * 0.07), z); c.rotation.set(-0.02, Math.atan2(x + 10, z), 0); if (Math.abs(c.fov - 50) > 0.01) { c.fov = 50; c.updateProjectionMatrix(); } LS.focus.copy(c.position); gfx.fx.hurt = 0; gfx.fx.steady = 0; }
  if (talkQ.length || talkT > 0) talk(dt); if (cardT > 0) { cardT -= dt; if (cardT <= 0) H.Card.classList.remove('on'); }
  for (let i = toasts.length - 1; i >= 0; i--) { const o = toasts[i]; o.t -= dt; if (o.t <= 0) { o.e.classList.remove('on'); if (o.t < -0.4) { o.e.remove(); toasts.splice(i, 1); } } }
  if (st !== 'play' || !a) return;
  const s = S(), m = a.mount, hp = a.hp / a.hpMax; lowT += dt;
  gfx.fx.hurt = a.dead ? 0.9 : Math.max(hurtK, hp < 0.35 ? (0.35 - hp) * 1.6 * (0.7 + 0.3 * Math.sin(lowT * 5)) : 0);
  set('hp', Math.round(hp * 100), (v) => { H.bars.hp.fill.style.transform = 'scaleX(' + v / 100 + ')'; H.bars.hp.box.classList.toggle('low', v < 35); });
  set('st', Math.round((m ? m.stam / TU.horse.stamina : pl.stam / TU.player.stamina) * 100), (v) => { H.bars.stam.fill.style.transform = 'scaleX(' + v / 100 + ')'; H.bars.stam.box.classList.toggle('low', v < 20); });
  set('stI', !!m, (v) => { H.bars.stam.box.querySelector('svg').outerHTML = v ? IC.horse : IC.stam; });
  set('sd', Math.round(pl.steady / TU.steady.max * 100), (v) => { H.bars.steady.fill.style.transform = 'scaleX(' + v / 100 + ')'; }); set('sdOn', pl.steadyOn, (v) => H.bars.steady.box.classList.toggle('live', v));
  // the gun plate: a pip for every round in the magazine
  const k = pl.slot, G = LS.guns.G[k], drawn = !!a.gun;
  set('gk', k + (s.guns.rifle || 0) + (s.guns.shot || 0), () => { H.gunB.textContent = t(GUN[k]); let h = ''; for (let i = 0; i < G.mag; i++) h += '<i></i>'; H.pips.innerHTML = h; H.pips.className = 'pips p' + G.mag; last.gm = -1; });
  set('gm', pl.mag[k], (v) => { const c = H.pips.children; for (let i = 0; i < c.length; i++) c[i].className = i < v ? 'on' : ''; }); set('ga', s.ammo[G.ammo], (v) => { H.gunS.textContent = v; H.Gun.classList.toggle('dry', v === 0 && pl.mag[k] === 0); });
  const rl = pl.reload > 0 ? 1 - pl.reload / (pl.reloadMax || 1) : 0; set('gr', Math.round(rl * 40), (v) => { H.gunR.style.transform = 'scaleX(' + v / 40 + ')'; H.Gun.classList.toggle('rl', v > 0); });
  set('cash', s.cash, (v) => { H.Cash.textContent = LS.money(v); });
  slowT -= dt; if (slowT <= 0) { slowT = 0.25; set('clk', clock(LS.sky ? LS.sky.hour : 12), (v) => { H.Clock.textContent = v; });
    const j = story().job; set('jn', j ? j.name : '', (v) => { H.jobB.textContent = v; H.Job.classList.toggle('on', !!v); }); if (j) { const d = j.mark ? Math.hypot(j.mark.x - a.x, j.mark.z - a.z) : -1; set('jg', j.goal, (v) => { H.jobS.textContent = v; }); set('jc', (j.n != null ? j.n + ' / ' + j.of : '') + (d > 25 ? (j.n != null ? '  ·  ' : '') + far(d) : ''), (v) => { H.jobI.textContent = v; }); }
    if (hud.way && Math.hypot(hud.way.x - a.x, hud.way.z - a.z) < 14) { hud.way = null; toast(t('You reached your marker.'), 'way'); } }
  // crosshair, hit marker, the Use line
  const aim = a.aimK > 0.35 && drawn && !a.dead; show('xh', H.X, aim);
  if (aim) set('xg', Math.round(clamp(pl.spread * (gfx.h || innerHeight) * 0.5 / Math.tan(gfx.cam.fov * PI / 360), 3, 60)), (v) => { H.X.style.setProperty('--g', v + 'px'); });
  const now = LS.time.real; set('xhit', now - pl.hitT < 0.16 ? (now - pl.killT < 0.3 ? 2 : 1) : now - pl.killT < 0.3 ? 2 : 0, (v) => { H.X.classList.toggle('hit', v > 0); H.X.classList.toggle('kill', v === 2); });
  const u = a.dead ? null : pl.use, lb = u ? (typeof u.label === 'function' ? u.label() : u.label) : ''; set('use', lb || '', (v) => { H.useS.textContent = v; H.Use.classList.toggle('on', !!v); if (H.tUse) H.tUse.classList.toggle('on', !!v); });
  if (H.tSteady) { show('tsd', H.tSteady, a.aimK > 0.5); show('taim', H.tAim, I.aim); show('trun', H.tRun, I.sprint); show('tcr', H.tCrouch, I.crouch); }
  ribbon(pl.yaw);
}

// ---------- toasts, talk, cards ----------
const ONCE = { how: 1, sneak: 1, steadyhow: 1, ridehow: 1, maphow: 1 }, seen = {};
function toast(text, key) {
  if (!text) return; const now = LS.time.real; if (key) { if (ONCE[key]) { if (S().told[key]) return; S().told[key] = 1; } else if (seen[key] && now - seen[key] < 9) return; seen[key] = now; }
  while (toasts.length > 1) { const o = toasts.shift(); o.e.remove(); }
  const e = el('div', 'toast'); e.textContent = text; H.Toast.appendChild(e); toasts.push({ e, t: clamp(2.6 + text.length * 0.05, 3.5, 8) }); requestAnimationFrame(() => e.classList.add('on'));
}
// A long line is said in parts, split where a sentence ends (or at a comma if one sentence runs on), so the box never grows past three lines on a phone.
function parts(line) {
  line = String(line == null ? '' : line); if (line.length <= 92) return [line]; const out = []; let cur = '';
  const push = (x) => { x = x.trim(); if (!x) return; if (cur && (cur + ' ' + x).length > 92) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; };
  for (const sen of line.split(/(?<=[.!?:;…])\s+/)) { if (sen.length <= 92) { push(sen); continue; } let run = ''; for (const bit of sen.split(/(?<=,)\s+/)) { if (run && (run + ' ' + bit).length > 92) { push(run); run = bit; } else run = run ? run + ' ' + bit : bit; } push(run); }
  if (cur) out.push(cur); return out;
}
function talk(dt) {
  if (talkT > 0) { talkT -= dt; if (talkT <= 0) { H.Talk.classList.remove('on'); talkT = talkQ.length ? -0.001 : 0; } return; }
  const q = talkQ.shift(); if (!q) return; H.talkB.textContent = q[0]; H.talkS.textContent = q[1]; H.Talk.classList.add('on'); talkT = clamp(1.6 + q[1].length * 0.052, 3, 9); LS.emit('sfx', 'talk');
}
function card(kind, head, line, sub) { H.Card.className = 'card on ' + kind; H.Card.innerHTML = '<small>' + esc(kind === 'start' ? t('New job') : kind === 'done' ? t('Job done') : t('Job lost')) + '</small><b>' + esc(head) + '</b>' + (line ? '<em>' + esc(line) + '</em>' : '') + (sub ? '<span>' + esc(sub) + '</span>' : ''); cardT = kind === 'start' ? 4.2 : 7; }
function fade(fn) {
  if (veilBusy) { fn(); return; } veilBusy = true; const was = LS.state; if (hud.open) shut(true); LS.state = 'pause'; H.veil.classList.add('on');
  setTimeout(() => { try { fn(); } catch (e) { console.error(e); } LS.draw(0); setTimeout(() => { H.veil.classList.remove('on'); LS.state = was === 'title' ? 'title' : 'play'; veilBusy = false; if (LS.state === 'play') pl.lock(); }, 260); }, 420);
}

// ---------- screens ----------
const btn = (label, cls, fn) => { const b = el('button', 'btn ' + (cls || '')); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { LS.emit('sfx', 'ui'); fn(b); }); return b; };
function plate(name, cls) { scr.querySelectorAll('.scr').forEach((e) => e.remove()); const w = el('div', 'scr ' + (cls || '')), p = el('div', 'plate'); w.appendChild(p); scr.appendChild(w); hud.open = name; if (LS.state === 'play') { LS.state = 'pause'; pl.unlock(); if (pl.stopSteady) pl.stopSteady(); LS.time.scale = 1; } requestAnimationFrame(() => { const f = p.querySelector('.btn.go') || p.querySelector('.btn'); if (f && !LS.COARSE) f.focus(); }); return p; }
function shut(quiet) { scr.querySelectorAll('.scr').forEach((e) => e.remove()); const was = hud.open; hud.open = null; if (LS.state === 'pause' && !quiet) { LS.state = 'play'; pl.lock(); } return was; }
const back = (to) => (to === 'title' ? hud.title() : to === 'pause' ? pause() : shut());
function head(p, text, sub) { p.appendChild(el('h2', '', esc(text))); if (sub) p.appendChild(el('p', 'sub', esc(sub))); }

hud.title = function () {
  LS.state = 'title'; if (LS.sky) LS.sky.set(7.15); const w = plate('title', 'title'), has = LS.hasSave();
  w.appendChild(el('div', 'ttl', '<h1>Longspur</h1><p>' + esc(t('A horse, a six-gun and a whole basin to ride. The Kell gang has the town of Longspur by the throat, and the Sheriff is one deputy short.')) + '</p>'));
  const col = el('div', 'menu'); w.appendChild(col);
  if (has) col.appendChild(btn(t('Continue'), 'go', () => begin(false)));
  col.appendChild(btn(t('New game'), has ? '' : 'go', (b) => { if (has && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('Start over? This replaces your saved game'); b.classList.add('warn'); return; } begin(true); }));
  col.appendChild(btn(t('How to play'), '', () => how('title'))); const sb = btn(t('Settings'), '', () => settings('title')); sb.dataset.act = 'settings'; col.appendChild(sb);      // (the Back Room's Shop button goes after this one: gameshop.js)
  const a = el('a', 'btn link', esc(t('Back Room'))); a.href = '/e63334287a3deaa3/'; col.appendChild(a);
  w.appendChild(el('p', 'fine', esc(t('Preview. Saves in this browser.'))));
};
function begin(fresh) { shut(true); H.veil.classList.add('on'); setTimeout(() => { LS.story.begin(fresh); last = {}; LS.draw(0); H.veil.classList.remove('on'); pl.lock(); LS.stat('count', fresh ? 'new_game' : 'continue'); }, 380); if (LS.audio) LS.audio.wake(); }
function pause() {
  if (LS.state !== 'play' && hud.open !== 'pause' && LS.state !== 'pause') return; const p = plate('pause', 'narrow'); head(p, t('Paused'));
  const j = story().job; if (j) p.appendChild(el('p', 'sub', '<b>' + esc(j.name) + '</b> ' + esc(j.goal)));
  const col = el('div', 'menu'); p.appendChild(col); col.appendChild(btn(t('Back to the saddle'), 'go', () => shut())); col.appendChild(btn(t('Map'), '', () => map('pause'))); col.appendChild(btn(t('How to play'), '', () => how('pause'))); col.appendChild(btn(t('Settings'), '', () => settings('pause')));
  col.appendChild(btn(t('Save and leave'), '', () => { LS.story.saveNow(); shut(true); H.veil.classList.add('on'); setTimeout(() => { hud.title(); H.veil.classList.remove('on'); }, 300); }));
}
const KEYS = [['W A S D', 'Walk, or steer your horse'], ['Mouse', 'Look around'], ['Shift', 'Run, or gallop'], ['Space', 'Crouch'], ['C', 'Slow to a walk'], ['E', 'Mount up, get down, talk, open, skin'], ['H', 'Whistle for your horse'],
  ['Right mouse', 'Aim'], ['Left mouse', 'Fire'], ['R', 'Reload'], ['Q', 'Steady your hand: time slows while you aim'], ['1 2 3', 'Revolver, repeater, shotgun'], ['F', 'Drink a tonic'], ['M', 'Map'], ['Esc', 'Pause']];
const TAPS = [['stick', 'Drag the left side of the screen to walk or ride'], ['look', 'Drag the right side to look around'], ['aim', 'Aim. Tap again to lower the gun'], ['fire', 'Fire. Drag it to keep aiming'], ['reload', 'Reload'], ['steady', 'Steady your hand: time slows while you aim'],
  ['run', 'Run, or gallop'], ['crouch', 'Crouch'], ['use', 'Mount up, get down, talk, open, skin'], ['whistle', 'Whistle for your horse'], ['tonic', 'Drink a tonic'], ['swap', 'Tap the gun plate to change guns'], ['map', 'Map'], ['pause', 'Pause']];
function how(to) {
  const p = plate('how', 'wide'); head(p, t('How to play'), t('Take jobs from the Sheriff, buy what you need along Main Street, and ride anywhere you can see.'));
  const g = el('div', 'keys'); p.appendChild(g);
  if (LS.COARSE) for (const [k, d] of TAPS) g.appendChild(el('div', 'kr', '<span class="tk">' + (IC[k] || (k === 'stick' ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M2 12h20M16 6l6 6-6 6M8 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>')) + '</span><span>' + esc(t(d)) + '</span>'));
  else for (const [k, d] of KEYS) g.appendChild(el('div', 'kr', '<span class="kc">' + k.split(' ').map((x) => (/mouse|Mouse/.test(k) ? '' : '<kbd>' + esc(x === 'Shift' || x === 'Space' || x === 'Esc' ? t(x) : x) + '</kbd>')).join('') + (/ouse/.test(k) ? '<kbd class="ms">' + esc(t(k)) + '</kbd>' : '') + '</span><span>' + esc(t(d)) + '</span>'));
  p.appendChild(el('p', 'sub tip', esc(t('Folk in town are not targets. Outlaws show as red marks on the compass once they have seen you; the brass diamond is your job.'))));
  p.appendChild(btn(t('Back'), 'go', () => back(to)));
}
function settings(to) {
  const p = plate('settings', 'narrow'), s = S().set, apply = () => { LS.store(); if (LS.audio) LS.audio.apply(); }; head(p, t('Settings'));
  const row = (label, node) => { const r = el('label', 'row'); r.appendChild(el('span', '', esc(label))); r.appendChild(node); p.appendChild(r); };
  const range = (k, lo, hi, step) => { const i = el('input'); i.type = 'range'; i.min = lo; i.max = hi; i.step = step; i.value = s[k]; i.addEventListener('input', () => { s[k] = +i.value; apply(); }); return i; };
  const check = (k) => { const i = el('input'); i.type = 'checkbox'; i.checked = !!s[k]; i.addEventListener('change', () => { s[k] = i.checked ? 1 : 0; apply(); }); return i; };
  row(t('Look speed'), range('sens', 0.3, 2.5, 0.05)); row(t('Sound'), range('vol', 0, 1, 0.05)); row(t('Music'), range('music', 0, 1, 0.05));
  const q = el('select'); for (const [v, n] of [['auto', 'Automatic'], ['low', 'Low'], ['med', 'Medium'], ['high', 'High']]) { const o = el('option'); o.value = v; o.textContent = t(n); q.appendChild(o); } q.value = s.gfx; q.addEventListener('change', () => { s.gfx = q.value; gfx.setQuality(s.gfx); apply(); }); row(t('Graphics'), q);
  row(t('Look up and down the other way'), check('inv')); if (!LS.COARSE) row(t('Hold the button to aim'), check('hold')); row(t('Camera shake'), check('shake'));
  const lg = el('span', 'lang'); lg.setAttribute('data-lang-toggle', ''); row(t('Language'), lg); if (window.BackRoomLang && BackRoomLang.apply) try { BackRoomLang.apply(lg.parentNode); } catch (e) {}
  p.appendChild(btn(t('Back'), 'go', () => back(to)));
  p.appendChild(el('p', 'fine credit', esc(t('People are made from the Microsoft Rocketbox avatar library (MIT). They move with motion capture from the 100STYLE dataset by Ian Mason (CC BY 4.0), the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), Rocketbox and Quaternius.')) + ' ' + esc(t('The horse is based on "HORSE [DRAFT HORSE]" by BlueMesh (sketchfab.com/VapTor), CC BY 4.0, reshaped and re-rigged for this game.'))));      // the motion capture's licences ask for this where a player can find it (../motionkit/CREDITS.md); the people's own sources are in CREDITS.md
}

// ---------- the map: the land drawn once on paper, marks on top ----------
let mapPic = null; const MW = 2000;   // metres from the middle to the map's edge
function drawMap() {
  const N = 640, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data, st = MW * 2 / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -MW + i * st, z = -MW + j * st, h = land.h(x, z), sx = (land.h(x + 6, z) - h) / 6, sz = (land.h(x, z + 6) - h) / 6, sh = clamp(0.5 - (sx * 0.7 + sz * 0.5) * 0.9, 0, 1), v = land.veg(x, z), wet = land.depth(x, z) > 0.1, hi = smooth(30, 120, h);
    let r = lerp(226, 206, hi) - v * 34, gg = lerp(212, 176, hi) - v * 14, b = lerp(180, 140, hi) - v * 52; const k = 0.62 + 0.5 * sh; r *= k; gg *= k; b *= k; if (wet) { r = 128; gg = 158; b = 164; } const n = (LS.hash2(i, j) - 0.5) * 7, o = (j * N + i) * 4; d[o] = r + n; d[o + 1] = gg + n; d[o + 2] = b + n; d[o + 3] = 255; }
  g.putImageData(im, 0, 0); const X = (x) => (x + MW) / st, Z = (z) => (z + MW) / st; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const tr of land.trails) { g.beginPath(); tr.pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); if (tr.rail) { g.setLineDash([]); g.strokeStyle = '#2a211a'; g.lineWidth = 2.2; g.stroke(); g.setLineDash([1.2, 5]); g.lineWidth = 5; g.stroke(); } else { g.setLineDash([5, 4]); g.strokeStyle = 'rgba(88,58,34,.85)'; g.lineWidth = 1.6; g.stroke(); } }
  g.setLineDash([]); g.textAlign = 'center';
  for (const k in land.P) { const p = land.P[k], x = X(p.x), y = Z(p.z); if (p.pt) { g.font = 'italic 10px "Zilla Slab", Georgia, serif'; g.fillStyle = '#3a2e23'; g.fillText(p.name, x, y - 7); continue; }
    g.fillStyle = '#1d1712'; if (p.camp) { g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 5, y + 4); g.lineTo(x - 5, y + 4); g.closePath(); g.fill(); } else { g.fillRect(x - 3.5, y - 3.5, 7, 7); g.strokeStyle = '#efe6d2'; g.lineWidth = 1; g.strokeRect(x - 3.5, y - 3.5, 7, 7); }
    g.font = (k === 'town' ? '17px' : p.camp ? '11px' : '13px') + ' Rye, "Zilla Slab", Georgia, serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(239,230,210,.85)'; g.strokeText(p.name, x, y - 9); g.fillStyle = '#1d1712'; g.fillText(p.name, x, y - 9); }
  g.font = 'italic 13px "Zilla Slab", Georgia, serif'; g.fillStyle = 'rgba(40,70,80,.9)'; g.save(); g.translate(X(560), Z(land.P.bridge.z + 60)); g.rotate(-0.1); g.fillText(t('Cinder River'), 0, 0); g.restore();
  // a rose and a scale
  g.strokeStyle = g.fillStyle = '#1d1712'; g.lineWidth = 1.5; const rx = N - 46, ry = 50; g.beginPath(); g.moveTo(rx, ry - 26); g.lineTo(rx + 6, ry); g.lineTo(rx, ry + 26); g.lineTo(rx - 6, ry); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(rx, ry - 26); g.lineTo(rx + 6, ry); g.lineTo(rx - 6, ry); g.closePath(); g.fill(); g.font = '13px Rye, Georgia, serif'; g.fillText(t('N'), rx, ry - 31);
  const sw = 500 / st; g.fillRect(24, N - 30, sw, 3); g.fillRect(24, N - 34, 1.5, 11); g.fillRect(24 + sw - 1.5, N - 34, 1.5, 11); g.font = '11px "Zilla Slab", Georgia, serif'; g.fillText('500 m', 24 + sw / 2, N - 36);
  return c;
}
function map(to) {
  const p = plate('map', 'mapw'); head(p, t('The Cinder Basin')); if (!mapPic) mapPic = drawMap();
  const box = el('div', 'mapbox'), cv = el('canvas'); cv.width = cv.height = 640; cv.getContext('2d').drawImage(mapPic, 0, 0); box.appendChild(cv); p.appendChild(box);
  const a = pl.a, pin = (cls, x, z, html, rot) => { const e = el('i', 'pin ' + cls, html); e.style.left = clamp((x + MW) / (MW * 2) * 100, 1, 99) + '%'; e.style.top = clamp((z + MW) / (MW * 2) * 100, 1, 99) + '%'; if (rot != null) e.style.setProperty('--r', rot + 'rad'); box.appendChild(e); return e; };
  const j = story().job; let wayPin = null; const way = () => { if (wayPin) wayPin.remove(); wayPin = hud.way ? pin('way', hud.way.x, hud.way.z, IC.flag) : null; };
  if (j && j.mark) pin('goal', j.mark.x, j.mark.z, IC.mark); const h = pl.horse; if (h && !h.dead && !h.gone && a && !a.mount) pin('hs', h.x, h.z, IC.horse); way();
  if (a) pin('me', a.x, a.z, '<svg viewBox="0 0 24 24"><path d="M12 2l7 19-7-4.500L5 21z" fill="currentColor" stroke="#1d1712" stroke-width="1.5" stroke-linejoin="round"/></svg>', -pl.yaw);
  box.addEventListener('click', (e) => { const r = box.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width * 2 - 1) * MW, z = ((e.clientY - r.top) / r.height * 2 - 1) * MW; hud.way = hud.way && Math.hypot(hud.way.x - x, hud.way.z - z) < 90 ? null : { x, z }; way(); LS.emit('sfx', 'ui'); });
  const lg = el('p', 'legend', '<span class="lg me">' + esc(t('You')) + '</span><span class="lg goal">' + esc(t('Your job')) + '</span><span class="lg hs">' + esc(t('Your horse')) + '</span><span class="lg way">' + esc(t(LS.COARSE ? 'Tap the map to set a marker' : 'Click the map to set a marker')) + '</span>'); p.appendChild(lg);
  p.appendChild(btn(t('Close'), 'go', () => back(to)));
}

// ---------- shops, and going down ----------
function shop(id) {
  if (LS.state !== 'play' && hud.open !== 'shop') return; const p = plate('shop', 'narrow shop'), draw = () => { const o = LS.story.shop(id); p.innerHTML = ''; head(p, t(o.title), t(o.blurb)); p.appendChild(el('p', 'cash', esc(t('You have {m}', { m: LS.money(S().cash) }))));
    const list = el('div', 'items'); p.appendChild(list); for (const it of o.items) { const r = el('div', 'item' + (it.ok ? '' : ' no')); r.appendChild(el('div', 'it', '<b>' + esc(it.name) + '</b>' + (it.note ? '<span>' + esc(it.note) + '</span>' : '')));
      const b = btn(it.gain ? t('Sell for {m}', { m: LS.money(it.gain) }) : it.price ? LS.money(it.price) : t('Yes'), it.ok ? 'buy' : 'buy off', () => { if (it.buy()) { if (hud.open === 'shop') draw(); } }); if (!it.ok) b.disabled = true; r.appendChild(b); list.appendChild(r); }
    p.appendChild(btn(t('Leave'), 'go', () => shut())); if (!LS.COARSE) p.querySelector('.btn.go').focus(); };
  draw();
}
function down(lost, fn) {
  const p = plate('down', 'narrow down'); LS.state = 'pause'; head(p, t('Down, but not out'), lost ? t('Someone hauled you to Doc Pruitt. His bill came to {m}.', { m: LS.money(lost) }) : t('Someone hauled you to Doc Pruitt. He waved away the bill.'));
  p.appendChild(btn(t('Get up'), 'go', () => { shut(true); LS.state = 'play'; fade(fn); }));
}

// ---------- touch: a stick on the left, look on the right, buttons in the corner ----------
function buildTouch() {
  const B = (k, cls, ic, label) => { const b = el('button', 'tb ' + cls, ic); b.type = 'button'; b.setAttribute('aria-label', t(label)); tch.appendChild(b); H['t' + k] = b; return b; };
  const stick = el('div', 'stick', '<i></i>'); tch.appendChild(stick); const knob = stick.firstChild; let sid = null, sx = 0, sy = 0, lid = null, lx = 0, ly = 0; const R = 56, TS = 2.5;
  const cv = document.getElementById('view'), rel = () => { sid = null; I.tx = I.tz = 0; stick.classList.remove('on'); if (I.sprint) { I.sprint = false; } };
  cv.addEventListener('pointerdown', (e) => { if (LS.state !== 'play' || e.pointerType === 'mouse') return; e.preventDefault(); if (LS.audio) LS.audio.wake();
    if (sid == null && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.3) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; knob.style.transform = ''; stick.classList.add('on'); }
    else if (lid == null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  addEventListener('pointermove', (e) => { if (e.pointerId === sid) { let dx = e.clientX - sx, dy = e.clientY - sy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; I.tx = dx / R; I.tz = -dy / R; }
    else if (e.pointerId === lid) { I.lx += (e.clientX - lx) * TS; I.ly += (e.clientY - ly) * TS; lx = e.clientX; ly = e.clientY; } });
  const up = (e) => { if (e.pointerId === sid) rel(); else if (e.pointerId === lid) lid = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const tap = (b, fn) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (LS.state === 'play') fn(e); });
  // Fire is held, and dragging it keeps turning the view so you can track a target with the same thumb
  const fire = B('Fire', 'fire', IC.fire, 'Fire'); let fid = null, fx = 0, fy = 0;
  fire.addEventListener('pointerdown', (e) => { e.preventDefault(); if (LS.state !== 'play') return; fid = e.pointerId; fx = e.clientX; fy = e.clientY; I.fire = true; fire.classList.add('on'); try { fire.setPointerCapture(fid); } catch (er) {} });
  fire.addEventListener('pointermove', (e) => { if (e.pointerId !== fid) return; I.lx += (e.clientX - fx) * TS; I.ly += (e.clientY - fy) * TS; fx = e.clientX; fy = e.clientY; });
  const fup = (e) => { if (e.pointerId === fid) { fid = null; I.fire = false; fire.classList.remove('on'); } }; fire.addEventListener('pointerup', fup); fire.addEventListener('pointercancel', fup);
  tap(B('Aim', 'aim', IC.aim, 'Aim'), () => { I.aim = !I.aim; }); tap(B('Reload', 'reload', IC.reload, 'Reload'), () => I.tap('reload')); tap(B('Steady', 'steady', IC.steady, 'Steady your hand'), () => I.tap('steady'));
  tap(B('Run', 'run', IC.run, 'Run'), () => { I.sprint = !I.sprint; }); tap(B('Crouch', 'crouch', IC.crouch, 'Crouch'), () => { I.crouch = !I.crouch; }); tap(B('Use', 'use', IC.use, 'Use'), () => I.tap('use'));
  tap(B('Whistle', 'whistle', IC.whistle, 'Whistle for your horse'), () => I.tap('whistle')); tap(B('Tonic', 'tonic', IC.tonic, 'Drink a tonic'), () => I.tap('tonic'));
  tap(B('Map', 'map', IC.map, 'Map'), () => LS.emit('map')); tap(B('Pause', 'pause', IC.pause, 'Pause'), () => LS.emit('pause'));
  H.Gun.addEventListener('pointerdown', (e) => { if (LS.state === 'play') { e.preventDefault(); I.tap('cycle', 1); } }); H.Gun.classList.add('tapme');
  tch.hidden = true;
}

// ---------- wiring ----------
addEventListener('keydown', (e) => {
  if (!hud.open || e.repeat) return; const c = e.code;
  if (c === 'Escape' || c === 'KeyP' || ((c === 'KeyM' || c === 'Tab') && hud.open === 'map') || (c === 'KeyE' && hud.open === 'shop')) { e.preventDefault(); if (hud.open === 'title' || hud.open === 'down') return; if (hud.open === 'pause' || hud.open === 'shop' || LS.state === 'pause' && (hud.open === 'map' && c !== 'Escape')) shut(); else { const b = scr.querySelector('.scr .btn.go'); if (b) b.click(); } }
});
LS.system({ name: 'hud', order: 60, always: true,
  init() {
    build(); ribW = H.Rib.clientWidth || 360;
    LS.on('toast', toast); LS.on('talk', (who, line) => { for (const part of parts(line)) talkQ.push([who, part]); }); LS.on('resize', () => { ribW = H.Rib.clientWidth || ribW; H.Rib.style.setProperty('--tick', (ribW / 2.5 * PI / 12) + 'px'); last = {}; });
    LS.on('jobStart', (name) => card('start', name)); LS.on('jobDone', (name, reward, after) => { card('done', name, reward ? t('Paid {m}', { m: LS.money(reward) }) : '', after); LS.emit('sfx', 'done'); }); LS.on('jobFail', (name, why) => card('fail', name, '', why));
    LS.on('goal', () => { H.Job.classList.remove('new'); void H.Job.offsetWidth; H.Job.classList.add('new'); slowT = 0; });
    LS.on('cash', (n) => { if (!n) return; const e = el('i', 'gain', (n > 0 ? '+' : '') + LS.money(n)); H.Cash.parentNode.appendChild(e); setTimeout(() => e.remove(), 1600); });
    LS.on('hurt', (a, by, part) => { if (a === pl.a) hurtK = Math.min(1, hurtK + 0.45); });
    LS.on('shop', shop); LS.on('map', () => { if (LS.state === 'play') map(); }); LS.on('pause', () => { if (LS.state === 'play') pause(); }); LS.on('fade', fade); LS.on('down', down);
    LS.on('mounted', () => toast(LS.COARSE ? t('Push the stick to ride. Run makes your horse gallop.') : t('W rides forward, Shift gallops, C slows to a walk. H whistles your horse to you.'), 'ridehow'));
    LS.on('roused', () => toast(LS.COARSE ? t('Aim, then tap the hourglass to steady your hand: time slows.') : t('Hold aim and press Q to steady your hand: time slows.'), 'steadyhow'));
    document.addEventListener('backroom:lang', () => { last = {}; const gs = document.getElementById('gameShopBtn'); if (gs && gs.lastChild) gs.lastChild.textContent = t('Shop');      // (the Back Room's Shop button sits in our menu, which translates itself)
      H.letters.forEach((s, i) => { s.textContent = t(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i]); }); mapPic = null; if (hud.open === 'title') hud.title(); else if (hud.open === 'pause') pause(); else if (hud.open === 'settings') settings(LS.state === 'title' ? 'title' : 'pause'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && LS.state === 'play' && !LS.TEST) pause(); });
  },
  frame
});
})();
