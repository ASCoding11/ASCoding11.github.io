/* WWII: Frontline: the HUD. DOM elements over the canvas, updated only when their value changes. The compass and the
   radar are small 2D canvases. Objective markers are DOM diamonds placed by projecting their world position. Since
   December 2026 nothing on it names what it is: no "Objective" over the objective, no "Health" over the bar, no mission
   name (the status panel heads with the objective); and the type is Oswald, Teko for the numbers and Barlow Condensed
   for small text (index.html), in place of the typewriter. */
(function () {
  'use strict';
  const MO = window.MO, H = MO.hud = {}, $ = (id) => document.getElementById(id);
  let el = {}, cctx, cw = 0, ch = 0, last = {}, marks = [], dmgI = 0, msgT = 0, radioQ = [], radioT = 0, pips = [], tags = [];
  const v = new THREE.Vector3();
  const set = (k, e, val) => { if (last[k] !== val) { last[k] = val; e.textContent = val; } };
  const UI = '"Oswald", "Arial Narrow", sans-serif', SMALL = '"Barlow Condensed", "Arial Narrow", sans-serif';      // (canvas text: the HUD's own faces)
  H.init = () => {
    ['hud', 'h-obj', 'h-objl', 'h-objt', 'h-objs', 'compass', 'h-alert', 'h-wave', 'h-fuse', 'cross', 'hitm', 'h-prompt', 'h-pt', 'h-pb', 'h-msg', 'h-hp', 'h-hpb', 'h-hpc', 'h-am', 'h-ar', 'h-pips', 'h-wn', 'marks', 'radio', 'r-who', 'r-txt', 'touch', 't-hit', 't-nade', 't-use', 'scope', 'sc-hint', 'sc-br', 't-steady', 'h-radar'].forEach((k) => { el[k] = $(k); });
    cctx = el.compass.getContext('2d'); radarInit(); if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { cHead = -99; });      // (a typeface that comes late: the compass is drawn again in it)
    for (let i = 0; i < 30; i++) { const p = document.createElement('i'); el['h-pips'].appendChild(p); pips.push(p); }
    el.dmg = [].slice.call(document.querySelectorAll('.h-dmg i')); el.ct = [].slice.call(document.querySelectorAll('#cross i'));
    MO.on('hit', (head, killed) => { const h = el.hitm; h.className = ''; void h.offsetWidth; h.className = 'on' + (killed ? ' kill' : '');
      MO.audio && MO.audio.play(killed ? 'killmark' : 'hitmark', { vol: 1, pitch: head ? 1.12 : 1 }); });      // (a tick you hear as well as see; higher for the head)
    /* where a hit came from, or (paler) a shot from somebody outside the view that went past you: an arc round the middle that keeps pointing at the place as you turn */
    const from = (cls, fx, fz) => { const d = el.dmg[dmgI++ % 3]; d.fx = fx; d.fz = fz; d.till = MO.time + 1.1; point(d); d.className = ''; void d.offsetWidth; d.className = cls; };
    MO.on('hurt', (n, fx, fz) => from('on', fx, fz)); MO.on('warn', (fx, fz) => from('on warn', fx, fz));
    MO.on('msg', (t) => H.msg(t)); el['h-wave'].addEventListener('animationend', () => { el['h-wave'].className = 'h-wave'; });      // (.on only while the red words are there)
    MO.on('capped', () => { const e = el['h-hp']; e.classList.remove('cap'); void e.offsetWidth; e.classList.add('cap'); });      // the cap just dropped (player.js, worn down): the lost end of the bar flashes
    if (window.ResizeObserver) new ResizeObserver(() => { const o = el['h-obj']; if (o.offsetHeight) document.body.style.setProperty('--ob', (o.offsetTop + o.offsetHeight) + 'px'); }).observe(el['h-obj']);      // (index.html, --ob: the radar and what goes with it stand below the objective, however many lines it takes)
    document.body.classList.toggle('touch', MO.touch);
    MO.on('touch', () => { document.body.classList.toggle('touch', MO.touch); MO.R.zoom(); rd.t = 0; if (hs.cur) hintReset(); if (mapOn) mapKey(); });      // (input.js: from fingers to the mouse and keys, or back)
  };
  H.show = (on) => { el.hud.classList.toggle('on', on); hintReset(); if (on) { rd.t = 0; rd.chk = 0; }      // (the radar: drawn on the first frame back)
    el.touch.classList.toggle('on', on); if (!on) { el.scope.style.opacity = 0; last.zk = 0; } if (!on) { mapOn = false; el.touch.classList.remove('map'); document.getElementById('h-map').classList.remove('on'); el.radio.classList.remove('under'); } if (!on) { el.radio.classList.remove('on'); radioQ.length = 0; radioT = 0; } };
  let msgAt = -9;
  H.msg = (t) => { msgAt = MO.time; lay.t = 0; const m = el['h-msg']; m.textContent = t; m.className = 'h-msg'; void m.offsetWidth; m.className = 'h-msg on'; };
  H.wave = (t) => { lay.t = 0; const m = el['h-wave']; m.textContent = t; m.className = 'h-wave'; void m.offsetWidth; m.className = 'h-wave on'; };
  H.objective = (label, title, done, total, word) => {      // (label, "Objective", is no longer shown: the objective speaks for itself)
    if (last.ot !== title) { last.ot = title; el['h-objt'].textContent = title; el['h-obj'].classList.remove('flash'); void el['h-obj'].offsetWidth; el['h-obj'].classList.add('flash'); }
    const key = done + '/' + total + word; if (last.os !== key) { last.os = key; const s = el['h-objs']; s.textContent = ''; if (total) { s.appendChild(document.createTextNode((word || '') + ' ')); for (let i = 0; i < total; i++) { const b = document.createElement('i'); if (i < done) b.className = 'on'; s.appendChild(b); } s.appendChild(document.createTextNode(' ' + done + '/' + total)); } }
  };
  const point = (d) => { const P = MO.player; d.style.transform = 'rotate(' + (-MO.angDiff(P.yaw + Math.PI, Math.atan2(d.fx - P.pos.x, d.fz - P.pos.z)) * 180 / Math.PI).toFixed(1) + 'deg)'; };
  /* radio subtitles, queued: who, text, seconds */
  H.quiet = () => { el.radio.classList.remove('on'); radioQ.length = 0; radioT = 0; };      // whatever was being said, and was waiting to be, is over
  H.say = (who, text, dur) => { radioQ.push({ who: who, text: text, dur: dur || Math.max(3, text.length * 0.06) }); };
  /* on a phone a long line is said in parts, a sentence or two at a time, each as long as its share of it: whole, it was four or five lines of text across the middle of the picture */
  function short(r) {
    const lim = !MO.touch ? 1e9 : innerWidth < 700 ? 100 : innerHeight <= 460 ? 150 : 1e9; if (r.text.length <= lim) return;
    const parts = []; for (const s of r.text.match(/[^.!?]+[.!?]+["\u201d\u00bb]?\s*|[^.!?]+$/g) || [r.text]) { const n = parts.length - 1; if (n >= 0 && (parts[n] + s).trim().length <= lim) parts[n] += s; else parts.push(s); }
    if (parts.length < 2) return; const all = r.dur, L = r.text.length, q = parts.map((s, i) => ({ who: r.who, text: s.trim(), dur: Math.max(2, all * s.length / L), more: i > 0 }));
    r.text = q[0].text; r.dur = q[0].dur; radioQ.unshift(...q.slice(1)); }
  H.setMarks = (list) => { el.marks.textContent = ''; tags = []; marks = list.map((m) => { const d = document.createElement('div'); d.className = 'h-mark' + (m.exit ? ' exit' : '') + (m.opt ? ' opt' : '') + (m.foe ? ' foe' : ''); d.innerHTML = '<b></b><i></i><span></span>'; d.firstChild.textContent = m.label; el.marks.appendChild(d); return { m: m, d: d, s: d.lastChild }; }); };
  H.prompt = (text, k) => { const p = el['h-prompt']; if (!text) { if (last.pr) { last.pr = ''; p.classList.remove('on'); el['t-use'].classList.remove('show'); } return; }
    if (last.pr !== text) { last.pr = text; el['h-pt'].textContent = text; p.classList.add('on'); el['t-use'].classList.add('show'); } el['h-pb'].style.width = (k * 100).toFixed(0) + '%'; };
  /* the health of someone you are keeping alive (mission 5's courier): a name and a bar like your own; '' hides it. k is 0..1. */
  H.escort = (name, k) => { const e = $('h-esc'), key = name ? name + '|' + Math.round(k * 100) : '';
    if (last.esc === key) return; const was = last.escK; last.esc = key; e.classList.toggle('on', !!name); if (!name) return;
    $('h-escl').textContent = name; $('h-escb').style.width = Math.round(k * 100) + '%'; e.classList.toggle('low', k < 0.35); last.escK = k;
    if (was !== undefined && k < was - 0.005) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); clearTimeout(H._escT); H._escT = setTimeout(() => e.classList.remove('hit'), 180); } };
  H.clock = (t) => { const c = document.getElementById('h-clock'); if (last.ck === t) return; last.ck = t; const q = t.lastIndexOf(': '), i = q < 0 ? 0 : q + 2; c.textContent = '';
    if (i) { const s = document.createElement('small'); s.textContent = t.slice(0, i); c.appendChild(s); } c.appendChild(document.createTextNode(t.slice(i))); c.classList.toggle('on', !!t); c.classList.toggle('w', !/\d/.test(t)); };      // ("Guns called: " by itself: on a phone it stands small above the time, side by side they ran into Under fire)
  let pingEl = null, pingD = '';
  H.ping = (p) => { pingEl = pingEl || document.getElementById('h-ping'); H.pingAt = p; if (!p) pingEl.style.display = 'none'; };
  /* the map (M, or the Map button on touch screens): a paper sketch of the mission, north at the top. Drawn once: the
     ground from the paint mask (lane, mud, grass, running water), a 20 m grid, the same boxes that stop you
     (buildings, walls, hedges, fences), and the mission's place names (mapNotes). Drawn every frame it is open: the
     targets, the way out once it is open, your ping and where you are. Nothing about the enemy: it is a map, not a radar. */
  let mapOn = false, mapStatic = null;
  /* the outline of a turned collider (phys.js, ob) on a plan; f turns metres into the plan's pixels */
  function obPath(s, b, f) { s.beginPath(); for (let k = 0; k < 4; k++) { const lx = (k === 1 || k === 2 ? 1 : -1) * b.hx, lz = (k < 2 ? -1 : 1) * b.hz;
    const x = f(b.ox + b.oc * lx + b.os * lz), z = f(b.oz - b.os * lx + b.oc * lz); if (k) s.lineTo(x, z); else s.moveTo(x, z); } s.closePath(); }
  const MAPR = 76, ms = (v, N) => (v + MAPR) / (2 * MAPR) * N, INK = '#3a3326';
  /* the map is drawn 640 wide and shown as small as 180 on a phone: its letters are as much bigger, so they never come out under about 11 px */
  let mapK = 1; const mapFit = () => { const w = document.getElementById('h-mapc').clientWidth || 640, k = MO.touch ? MO.clamp(11 / 15 * 640 / w, 1, 2.6) : 1; if (Math.abs(k - mapK) > 0.05) { mapK = k; mapStatic = null; } };
  function mapBase(N) {
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const s = cv.getContext('2d'), G = 304, im = s.createImageData(G, G), d = im.data;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const g = MO.ground.at((i + 0.5) / G * 2 * MAPR - MAPR, (j + 0.5) / G * 2 * MAPR - MAPR), o = (j * G + i) * 4;
      const c = g.water > 0.5 ? [146, 170, 182] : g.grass > 0.5 ? [201, 205, 160] : g.mud > 0.5 ? [198, 180, 142] : [226, 219, 202];
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    const small = document.createElement('canvas'); small.width = small.height = G; small.getContext('2d').putImageData(im, 0, 0);
    s.imageSmoothingEnabled = true; s.drawImage(small, 0, 0, N, N);
    s.strokeStyle = 'rgba(58,51,38,.13)'; s.lineWidth = 1; s.beginPath();
    for (let v = -60; v <= 60; v += 20) { const p = Math.round(ms(v, N)) + 0.5; s.moveTo(p, 0); s.lineTo(p, N); s.moveTo(0, p); s.lineTo(N, p); } s.stroke();
    const col = { leaf: '#6f8050', dirt: '#7d8857', wood: '#7a5b3b', metal: '#45474a', cloth: '#80785c' };
    for (const b of MO.phys.boxes) { if (b.dead || b.hide || b.maxX - b.minX > 60 || b.maxZ - b.minZ > 60) continue; const x0 = ms(b.minX, N), x1 = ms(b.maxX, N), z0 = ms(b.minZ, N), z1 = ms(b.maxZ, N);
      if (b.thin) { s.strokeStyle = '#4b4b4b'; s.setLineDash([3, 3]); if (b.ob) { obPath(s, b, (v) => ms(v, N)); s.stroke(); } else s.strokeRect(x0, z0, Math.max(1, x1 - x0), Math.max(1, z1 - z0)); s.setLineDash([]); continue; }
      s.fillStyle = col[b.tag] || (b.maxY > 2.2 ? '#5d574d' : b.maxY < 0.5 ? '#a39b8a' : '#857d6f'); s.globalAlpha = b.soft ? 0.5 : 0.92; if (b.ob) { obPath(s, b, (v) => ms(v, N)); s.fill(); } else s.fillRect(x0, z0, Math.max(1.5, x1 - x0), Math.max(1.5, z1 - z0)); s.globalAlpha = 1; }
    // place names, with a paper-coloured halo so they read over walls and hedges
    s.textAlign = 'center'; s.textBaseline = 'middle'; s.font = '600 ' + Math.round(15 * mapK) + 'px ' + SMALL; s.lineJoin = 'round'; const put = [], bar = 20 / (2 * MAPR) * N, scaleW = 22 + bar + 40 * mapK, scaleY = N - 16 - 24 * mapK;      // (the corner the scale bar takes)
    for (const n of MO.missions.current.mapNotes || []) { const t = MO.T(n[2]), hw = s.measureText(t).width / 2, x = MO.clamp(ms(n[0], N), hw + 6, N - hw - 6), y = x - hw < scaleW ? Math.min(ms(n[1], N), scaleY) : ms(n[1], N); if (mapK > 1.2 && put.some((q) => Math.abs(q.x - x) < q.hw + hw && Math.abs(q.y - y) < 15 * mapK)) continue; put.push({ x: x, y: y, hw: hw }); s.strokeStyle = 'rgba(226,219,202,.9)'; s.lineWidth = 4; s.strokeText(t, x, y); s.fillStyle = INK; s.fillText(t, x, y); }
    s.textBaseline = 'alphabetic';
    // frame, north, and a 20 m scale bar
    s.strokeStyle = INK; s.lineWidth = 2; s.strokeRect(1, 1, N - 2, N - 2);
    s.fillStyle = INK; s.font = Math.round(Math.max(22, 15 * mapK)) + 'px "Black Ops One", Impact, sans-serif'; s.fillText('N', N / 2, 26);
    s.beginPath(); s.moveTo(N / 2, 30); s.lineTo(N / 2 - 5, 40); s.lineTo(N / 2 + 5, 40); s.closePath(); s.fill();
    const bx = 16, by = N - 16; s.lineWidth = 2; s.beginPath(); s.moveTo(bx, by - 5); s.lineTo(bx, by); s.lineTo(bx + bar, by); s.lineTo(bx + bar, by - 5); s.stroke();
    s.font = '600 ' + Math.round(13 * mapK) + 'px ' + SMALL; s.textAlign = 'left'; s.fillText('20 m', bx + bar + 6, by + 1);
    return cv;
  }
  function drawMap() {
    const c = document.getElementById('h-mapc'), N = 640; if (c.width !== N) { c.width = N; c.height = N; }
    const g = c.getContext('2d'); mapFit(); if (!mapStatic) mapStatic = mapBase(N);
    g.drawImage(mapStatic, 0, 0);
    g.textAlign = 'center'; g.font = '600 ' + Math.round(15 * Math.min(2.2, mapK)) + 'px ' + UI; g.lineJoin = 'round';
    const label = (t, x, y, colr) => { const hw = g.measureText(t).width / 2; x = MO.clamp(x, hw + 6, N - hw - 6); if (y < 15 * mapK) y += 15 * mapK + 24; g.strokeStyle = 'rgba(226,219,202,.9)'; g.lineWidth = 4; g.strokeText(t, x, y); g.fillStyle = colr; g.fillText(t, x, y); };
    if (!MO.mp) for (const t of MO.level.targets) { if (t.hidden && t.hidden(MO.mission)) continue; const x = ms(t.x, N), y = ms(t.z, N), done = t.destroyed, opt = t.optional && !done;
      g.strokeStyle = done ? '#77726a' : opt ? '#8a5a2a' : '#b3261e'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x + 7, y + 7); g.moveTo(x + 7, y - 7); g.lineTo(x - 7, y + 7); g.stroke();
      label(MO.T(t.label), x, y - 11, done ? '#77726a' : '#7a1610'); }
    if (MO.mission.exitOpen && MO.mission.exitOpen()) { const x = ms(MO.level.exit.x, N), y = ms(MO.level.exit.z, N); g.strokeStyle = '#1f4f8a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.stroke(); label(MO.T(MO.missions.current.exitLabel || 'Exit'), x, y - 13, '#1f4f8a'); }
    /* Where an attack comes from (M.foeSide): a red arrow from that side towards you, like on a staff map, and only while the attack is on. */
    for (const q of marks) if (q.m.foe && !q.m.hide) { const x = MO.clamp(ms(q.m.x, N), 20, N - 20), y = MO.clamp(ms(q.m.z, N), 20, N - 20), P = MO.player.pos; g.save(); g.translate(x, y); g.rotate(Math.atan2(P.x - q.m.x, q.m.z - P.z));
      g.fillStyle = 'rgba(190,60,35,.75)'; g.strokeStyle = '#7a1610'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -18); g.lineTo(13, -2); g.lineTo(6, -2); g.lineTo(6, 16); g.lineTo(-6, 16); g.lineTo(-6, -2); g.lineTo(-13, -2); g.closePath(); g.fill(); g.stroke(); g.restore(); label(q.m.label, x, y - 24, '#7a1610'); }
    if (MO.mp) for (const q of marks) if (q.m.col) { const x = ms(q.m.x, N), y = ms(q.m.z, N); g.strokeStyle = '#3a3326'; g.lineWidth = 2; g.fillStyle = q.m.cls === 'f' ? 'rgba(46,120,199,.55)' : q.m.cls === 'e' ? 'rgba(190,60,35,.55)' : 'rgba(90,84,70,.35)'; g.beginPath(); g.arc(x, y, ms(MO.mp.hold.r, N) - ms(0, N), 0, 6.283); g.fill(); g.stroke(); label(q.m.label, x, y + 5, '#2a2619'); }      // (Warzone's strongpoints)
    if (H.pingAt) { g.fillStyle = '#2e78c7'; g.beginPath(); g.arc(ms(H.pingAt.x, N), ms(H.pingAt.z, N), 6, 0, 6.283); g.fill(); }
    const P = MO.player, px = ms(P.pos.x, N), pz = ms(P.pos.z, N); g.save(); g.translate(px, pz); g.rotate(-P.yaw); g.fillStyle = '#d9ad4e'; g.strokeStyle = '#2a2619'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  H.resetMap = () => { mapStatic = null; };
  function mapKey() {       // the line under the map: what the marks mean and how to close it
    const k = document.getElementById('h-mapk'), part = (cls, text) => { const s = document.createElement('span'), i = document.createElement('i'); i.className = cls; s.appendChild(i); s.appendChild(document.createTextNode(text)); return s; };
    k.textContent = ''; if (!MO.mp) { k.appendChild(part('mk-t', MO.T('Target'))); k.appendChild(part('mk-e', MO.T('Way out'))); } k.appendChild(part('mk-y', MO.T('You'))); if (!MO.touch) k.appendChild(part('mk-p', MO.T('Ping')));      // (nothing on a phone can ping)
    const cl = document.createElement('span'); cl.className = 'mk-c'; cl.textContent = MO.input.padOn() ? MO.T('{k} to close', { k: MO.input.padName('up') }) : MO.T(MO.touch ? 'Tap Map to close' : 'M to close'); k.appendChild(cl);
  }
  H.fuse = (t) => { const f = el['h-fuse']; if (t <= 0) { if (last.fu) { last.fu = ''; f.classList.remove('on'); } return; } const s = t.toFixed(1); if (last.fu !== s) { last.fu = s; f.textContent = s; f.classList.add('on'); } };

  /* Control hints, the way CoD teaches its controls: one small panel at a time, each at the moment it matters (low on
     ammunition, the first fight, a soldier within arm's reach, badly hurt) and only until the player has had it on screen
     for 2.5 s or already does what it teaches. MO.save.hintsSeen remembers both, so a hint never comes back once learnt.
     Computers: a panel on the left with the keys of the chosen layout. Touch screens: a line in the radio's band near the
     top, which gives way to the radio (it waits while a line is queued; one cut short before 2.5 s comes back later).
     Settings > Control hints turns them off; turning them back on shows them all again (H.resetHints). */
  const macKeys = () => MO.settings.keys === 'mac';
  const HINTS = [      // in order of urgency. on(c): when it may show; did: what the player does that retires it; keys: rows of [[key caps], label]
    { id: 'hurt', on: (c) => c.hp < Math.min(50, c.cap - 8), text: 'Badly hurt: get behind cover. A few seconds out of fire and most of your health comes back.' },
    { id: 'cap', on: (c) => c.cap < 96 && !c.fight, text: MO.mp || window.IV_MP ? 'You were hurt badly, so you cannot get all your health back this time. Next time you come in it is full again.' : 'You were hurt badly, so you cannot get all your health back for now. The next checkpoint makes it full again.' },
    { id: 'move', on: (c) => c.t > 1.5 && !c.fight, did: 'move', pad: [['Left stick', 'Move'], ['Right stick', 'Look around']], keys: () => [[['W', 'A', 'S', 'D'], 'Move'], [['Mouse'], 'Look around']], touch: 'Drag on the left of the screen to move, on the right to look around' },
    { id: 'aim', on: (c) => c.fight, did: 'aim', pad: [['lt', 'Hold to aim down the sights'], ['rt', 'Fire']], keys: () => [[[macKeys() ? 'Left Shift' : 'Right click'], MO.settings.aimTap ? 'Press to aim, press again to stop' : 'Hold to aim down the sights'], [['Left click'], 'Fire']], touch: 'Tap Aim to look down the sights, then hold Fire' },
    { id: 'reload', on: (c) => c.low, did: 'reload', pad: [['x', 'Reload']], keys: () => [[['R'], 'Reload']], touch: 'Tap Load to reload' },
    { id: 'melee', on: (c) => c.near, did: 'melee', pad: [['rs', 'Rifle butt: silent, and it kills at once from behind']], keys: () => [[['F'], MO.mp ? 'Rifle butt: kills at once from behind' : 'Rifle butt: silent, and it kills at once from behind']], touch: MO.mp || window.IV_MP ? 'Tap Hit for the rifle butt: kills at once from behind' : 'Tap Hit for the rifle butt: silent, and it kills at once from behind' },
    { id: 'stealth', on: (c) => c.seen && !c.fight, did: 'low', pad: [['b', 'Crouch'], ['down', 'Go prone']], keys: () => [[['C'], 'Crouch'], [['Z'], 'Go prone']], text: 'Stay low and out of the light: they take longer to see you.', touch: 'Tap Duck to crouch. Stay low and out of the light: they take longer to see you.' },
    { id: 'nade', on: (c) => c.fightT > 12 && c.nades > 0, did: 'nade', pad: [['rb', 'Throw a grenade at men behind cover']], keys: () => [[['G'], 'Throw a grenade at men behind cover']], touch: 'Tap Nade to throw a grenade at men behind cover' },
    { id: 'sprint', on: (c) => c.t > 6 && c.ground && !c.fight, did: 'sprint', pad: [['ls', 'Click to sprint']], keys: () => [[[macKeys() ? 'Left Control' : 'Shift'], 'Hold to sprint'], [['W', 'W'], 'Or double-tap W and keep it held']], touch: 'Push your left thumb far forward to sprint' },
    { id: 'slide', on: (c) => c.runT > 1.2 && !c.fight, did: 'slide', pad: [['b', 'While sprinting: slide']], keys: () => [[['C'], 'While sprinting: slide']], touch: 'Tap Duck while sprinting to slide' },
    { id: 'map', on: (c) => c.t > 45 && !c.fight, did: 'map', pad: [['up', 'Map: where to go next']], keys: () => [[['M'], 'Map: where to go next']], touch: 'Tap Map to see where to go next' },
    { id: 'swap', on: (c) => c.t > (MO.mp ? 30 : 80) && !c.fight && !!c.other, did: 'swap', pad: [['y', 'Switch weapon']], keys: () => [[['Q'], 'Switch weapon (or the mouse wheel)']], touch: 'Tap the ammunition count to switch weapons' }
  ];
  if (MO.mp || window.IV_MP) for (const id of ['stealth', 'map']) HINTS.splice(HINTS.findIndex((h) => h.id === id), 1);      // (Warzone has nobody to sneak past and nowhere to go next)
  const hs = { cur: null, vis: 0, dur: 0, gap: 0, chk: 0, counted: false, doneAt: -1, did: {}, c: { t: 0, fightT: 0, runT: 0 } };
  let hintEl = null;
  function hintReset() { hintEl = hintEl || $('h-hint'); hintEl.classList.remove('on'); hs.cur = null; hs.gap = 2; hs.c.t = 0; hs.c.fightT = 0; hs.c.runT = 0; }
  H.resetHints = () => { hs.did = {}; };
  const hasLine = (h) => !!(MO.touch ? h.touch || (!h.keys && h.text) : h.keys || h.text);
  function hintShow(h) {
    const e = hintEl; e.textContent = '';
    if (MO.touch) { const p = document.createElement('p'); p.textContent = MO.T(h.touch || h.text); e.appendChild(p); }
    else {
      const rows = MO.input.padOn() && h.pad ? h.pad.map((r) => [[MO.input.padName(r[0])], MO.mp && r[0] === 'rs' ? 'Rifle butt: kills at once from behind' : r[1]]) : h.keys ? h.keys() : [];      // (a controller: its own buttons)
      for (const r of rows) { const g = document.createElement('b');      // (a grid: the keys in one column, what they do lined up in the next)
        for (const k of r[0]) { const b = document.createElement('kbd'); b.textContent = MO.T(k); g.appendChild(b); }
        const s = document.createElement('span'); s.textContent = MO.T(r[1]); e.appendChild(g); e.appendChild(s); }
      if (h.text) { const p = document.createElement('p'); p.className = 'tx'; p.textContent = MO.T(h.text); e.appendChild(p); }
    }
    hs.cur = h; hs.vis = 0; hs.counted = false; hs.doneAt = -1; hs.dur = h.text ? 8 : 6.5;
  }
  function hints(dt, P, W, zk) {
    const I = MO.input, seen = MO.save.hintsSeen, d = hs.did, c = hs.c;
    // what the player already does: each retires its hint for good
    if (P.sprintK > 0.7) d.sprint = 1; if (P.slideT > 0) d.slide = 1; if (P.aimK > 0.7) d.aim = 1; if (W.reloading) d.reload = 1; if (P.crouchK > 0.5) d.low = 1;
    if (Math.abs(I.mx) + Math.abs(I.my) > 0.3 && (c.mvT = (c.mvT || 0) + dt) > 0.8) d.move = 1; if (I.meleeP) d.melee = 1; if (I.nadeP) d.nade = 1; if (I.mapP) d.map = 1; if (I.swapP || I.slotP) d.swap = 1;
    c.t += dt; const gone = Math.hypot(P.pos.x - (c.px || 0), P.pos.z - (c.pz || 0)); c.px = P.pos.x; c.pz = P.pos.z;
    c.runT = P.sprintK > 0.8 && gone > 2 * dt ? c.runT + dt : 0;      // (really running: pushed up against a hedge you were told you could slide)
    let tick = false;
    if ((hs.chk -= dt) <= 0) { hs.chk = 0.25; tick = true;      // the slower checks, four times a second
      let fight = false, aw = 0, near = false;
      for (const s of MO.enemies.list) { if (!s.alive) continue; if (s.state === 'combat' && (!MO.mp || MO.mp.fighting(s))) fight = true; else if (s.aware > aw) aw = s.aware;
        const dx = s.x - P.pos.x, dz = s.z - P.pos.z; if (dx * dx + dz * dz < 5.3 && Math.abs(s.y - P.pos.y) < 1.2 && Math.abs(MO.angDiff(P.yaw + Math.PI, Math.atan2(dx, dz))) < 0.9) near = true; }
      if (MO.touch) el['t-hit'].classList.toggle('show', near && P.alive !== false);      // (the Hit button is there only while there is a man to hit)
      c.fight = fight; c.seen = aw > 0.25; c.near = near; c.hp = P.hp; c.cap = P.cap || 100; c.ground = P.grounded; c.nades = W.nades; c.other = W.other;
      c.low = W.ammo <= Math.max(1, Math.floor(W.mag / 4)) && W.reserve > 0 && !W.reloading;
      let learnt = false; for (const h of HINTS) if (h.did && d[h.did] && (seen[h.id] || 0) < 9) { seen[h.id] = 9; learnt = true; }
      if (learnt) MO.store(); }
    if (c.fight) c.fightT += dt;
    const S = MO.settings, radio = MO.touch && (radioT > 0 || radioQ.length > 0), off = S.hints === false || !P.alive || !I.active;
    if (hs.cur) {
      const h = hs.cur, quiet = mapOn || zk > 0.5;
      if (!off && !radio && !quiet) hs.vis += dt;
      if (hs.vis >= 2.5 && !hs.counted) { hs.counted = true; seen[h.id] = Math.max(seen[h.id] || 0, 1); MO.store(); }
      if (h.did && d[h.did] && hs.doneAt < 0) hs.doneAt = hs.vis;
      const end = off || radio || (h.id === 'melee' && MO.touch && !c.near) || hs.vis >= hs.dur || (hs.doneAt >= 0 && hs.vis - hs.doneAt > 1);
      hintEl.classList.toggle('on', !end && !quiet);
      if (end) { hs.cur = null; hs.gap = 2.5; }
      return;
    }
    if ((hs.gap -= dt) > 0 || !tick || off || radio || mapOn || zk > 0.5) return;
    for (const h of HINTS) if (!(seen[h.id] > 0) && !(h.did && d[h.did]) && hasLine(h) && h.on(c)) { hintShow(h); break; }
  }

  /* Down to the last magazine for the gun in your hands, with a box of ammunition about (a mission's mark with `ammo`): the box's marker lights up, in the
     world, on the compass and on the radar, and a notice says once how far it is (`said`: the mission has a line of its own for it). Until 26 December 2026
     that marker was as faint as it is for a man with full pouches, and with nothing left the game sent you to the fallen, past the box. H.box: metres to the nearest one, 0 for none */
  let shortOn = false, shortT = 0, shortSaid = false;
  H.box = () => { const P = MO.player.pos; let b = 0; for (const k of marks) if (k.m.ammo && !k.m.hide) { const d = Math.max(1, Math.round(Math.hypot(k.m.x - P.x, k.m.z - P.z))); if (!b || d < b) b = d; } return b; };
  function runningOut(dt, P, W) {
    if ((shortT -= dt) > 0) return; shortT = 0.25; const left = W.ammo + W.reserve, few = Math.max(W.mag, 12); shortOn = P.alive && left <= few; if (left > few * 1.5) shortSaid = false;
    let own = false; for (const k of marks) if (k.m.ammo) { const w = shortOn && !k.m.hide; if (w && k.m.said) own = true; if (k.m.want !== w) { k.m.want = w; k.d.classList.toggle('want', w); } }
    if (!shortOn || shortSaid || own || MO.time - msgAt < 3) return; const n = H.box(); if (n > 3) { shortSaid = true; MO.hud.msg(MO.T('Low on ammunition. There is a box {n} m away.', { n: n })); }
  }

  /* The radar (December 2026): a small round map in a corner (bottom left on a computer, under the objective on a phone),
     turned so that up is the way you face, redrawn about 15 times a second. The layout is the same boxes that stop you
     (walls, buildings, hedges, fences: what is over head height or under half a metre is left out), baked once into a
     plan of the whole map and baked again only when one falls (a tank's moving hull is never in it); the water comes from
     the ground's paint. On it: the way you look (a pale wedge), the squad (blue chevrons that point where each man faces),
     the targets and the way out (brass diamonds, held on the rim when further off), your ping (a blue ring) and the north.
     The enemy shows only the way the big shooters do it: a red dot for a few seconds where a man fired (enemy.js jumps his
     flinch at each shot, a hit and a throw), and while he is fighting you with you in his sight, or one of the squad has
     him in his. A tank shows while it has you in view. Nothing is allocated per frame. */
  const RR = 34, PPM = 4, HALFW = 104, NB = 2 * HALFW * PPM;      // metres from the middle to the rim; the plan: pixels a metre, its half-width in metres (phys.js), its size
  const rd = { g: null, base: null, water: null, sig: '', t: 0, chk: 0, W: 0, bg: null }, PT = { x: 0, y: 0, d: 0 };
  function radarInit() { rd.g = el['h-radar'].getContext('2d'); rd.base = rd.water = null; rd.sig = ''; }
  const pm = (v) => (v + HALFW) * PPM;
  function radarBase() {
    if (!rd.water) { const cv = rd.water = document.createElement('canvas'); cv.width = cv.height = NB; const s = cv.getContext('2d'); s.fillStyle = '#4f6f80';      // (once a mission: rivers and ponds, 2 m at a time)
      for (let j = 0; j < HALFW; j++) for (let i = 0; i < HALFW; i++) if (MO.ground.at(i * 2 + 1 - HALFW, j * 2 + 1 - HALFW).water > 0.5) s.fillRect(i * 2 * PPM, j * 2 * PPM, 2 * PPM, 2 * PPM); }
    const cv = rd.base || (rd.base = document.createElement('canvas')); cv.width = cv.height = NB; const s = cv.getContext('2d'); s.drawImage(rd.water, 0, 0);
    const tb = []; for (const tk of (MO.tanks && MO.tanks.list) || []) for (const b of tk.box || []) tb.push(b);
    for (const b of MO.phys.boxes) { if (b.dead || b.hide || b.maxY < 0.5 || b.minY > 2.6 || b.maxX - b.minX > 60 || b.maxZ - b.minZ > 60 || tb.indexOf(b) >= 0) continue;
      s.fillStyle = b.thin ? '#8d877b' : b.tag === 'leaf' ? '#7d8c5f' : b.maxY > 2.2 ? '#e6e0d0' : '#a39d8f';
      if (b.ob) { obPath(s, b, pm); s.fill(); } else s.fillRect(pm(b.minX), pm(b.minZ), Math.max(1.5, (b.maxX - b.minX) * PPM), Math.max(1.5, (b.maxZ - b.minZ) * PPM)); }
  }
  function rpt(x, z, P, k, R, cs, sn) { const dx = x - P.pos.x, dz = z - P.pos.z; PT.x = R + (dx * cs - dz * sn) * k; PT.y = R + (dx * sn + dz * cs) * k; PT.d = Math.hypot(PT.x - R, PT.y - R); return PT; }      // (world to radar: turned by your yaw, so the way you face is up)
  function radarDraw() {
    const c = el['h-radar'], g = rd.g, P = MO.player, cam = MO.R.camera, sz = lay.rad; if (!sz || !g) return;
    const pr = Math.min(2.5, (devicePixelRatio || 1) * (MO.touch ? 1 : MO.uiK || 1)), W = Math.round(sz * pr); if (rd.W !== W) { rd.W = c.width = c.height = W; rd.bg = null; }
    const R = W / 2, k = (R - 3 * pr) / RR, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), now = MO.time;
    if (!rd.bg) { rd.bg = g.createRadialGradient(R, R, 0, R, R, R); rd.bg.addColorStop(0, 'rgba(16,19,21,.48)'); rd.bg.addColorStop(1, 'rgba(8,10,12,.8)'); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(R, R, R - pr, 0, 6.2832); g.clip(); g.fillStyle = rd.bg; g.fillRect(0, 0, W, W);
    const hf = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect); g.fillStyle = 'rgba(228,220,198,.08)'; g.beginPath(); g.moveTo(R, R); g.arc(R, R, R, -Math.PI / 2 - hf, -Math.PI / 2 + hf); g.closePath(); g.fill();      // the way you look
    if (rd.base) { g.globalAlpha = 0.55; g.translate(R, R); g.rotate(P.yaw); g.scale(k / PPM, k / PPM); g.translate(-pm(P.pos.x), -pm(P.pos.z)); g.drawImage(rd.base, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
    g.strokeStyle = 'rgba(228,220,198,.13)'; g.lineWidth = pr; g.beginPath(); g.arc(R, R, k * RR / 2, 0, 6.2832); g.stroke();      // a ring at half range (17 m)
    if (H.pingAt) { const p = rpt(H.pingAt.x, H.pingAt.z, P, k, R, cs, sn); if (p.d < R - 4 * pr) { g.strokeStyle = '#9fd3ff'; g.lineWidth = 1.6 * pr; g.beginPath(); g.arc(p.x, p.y, 4 * pr, 0, 6.2832); g.stroke(); } }
    for (const f of MO.squad.list) { if (!f.alive) continue; const p = rpt(f.x, f.z, P, k, R, cs, sn); if (p.d > R - 3 * pr) continue; const a = f.h - P.yaw, ux = Math.sin(a), uy = -Math.cos(a), s = 4.2 * pr;      // (a chevron along his facing)
      g.fillStyle = '#8fc8ff'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = pr; g.beginPath(); g.moveTo(p.x + ux * s, p.y - uy * s); g.lineTo(p.x - ux * s * 0.7 + uy * s * 0.75, p.y + uy * s * 0.7 + ux * s * 0.75); g.lineTo(p.x - ux * s * 0.25, p.y + uy * s * 0.25); g.lineTo(p.x - ux * s * 0.7 - uy * s * 0.75, p.y + uy * s * 0.7 - ux * s * 0.75); g.closePath(); g.fill(); g.stroke(); }
    for (const s of MO.enemies.list) { if (!s.alive || !(s.rdT > now)) continue; const p = rpt(s.x, s.z, P, k, R, cs, sn); if (p.d > R - 3 * pr) continue;
      g.globalAlpha = Math.min(1, (s.rdT - now) / 0.8); g.fillStyle = '#ff5a3f'; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = pr; g.beginPath(); g.arc(p.x, p.y, 3.3 * pr, 0, 6.2832); g.fill(); g.stroke(); } g.globalAlpha = 1;
    for (const tk of (MO.tanks && MO.tanks.list) || []) { if ((tk.state !== 'drive' && tk.state !== 'park') || !(now - (tk.seenT || -99) < 2)) continue; const p = rpt(tk.x, tk.z, P, k, R, cs, sn); if (p.d > R - 4 * pr) continue;
      g.save(); g.translate(p.x, p.y); g.rotate(P.yaw - tk.h); g.fillStyle = '#ff5a3f'; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = pr; g.fillRect(-3.5 * pr, -5.5 * pr, 7 * pr, 11 * pr); g.strokeRect(-3.5 * pr, -5.5 * pr, 7 * pr, 11 * pr); g.restore(); }
    g.restore();
    g.strokeStyle = 'rgba(228,220,198,.42)'; g.lineWidth = 1.2 * pr; g.beginPath(); g.arc(R, R, R - pr, 0, 6.2832); g.stroke();      // the rim and the north, then the targets over them, then you
    const nr = R - 8 * pr; g.font = '600 ' + Math.round(10 * pr) + 'px ' + UI; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(9,11,13,.85)'; g.beginPath(); g.arc(R + sn * nr, R - cs * nr, 6.5 * pr, 0, 6.2832); g.fill(); g.fillStyle = '#e4dcc6'; g.fillText('N', R + sn * nr, R - cs * nr + 0.5 * pr);
    for (const q of marks) { const m = q.m; if (m.hide) continue; const p = rpt(m.x, m.z, P, k, R, cs, sn), far = p.d > R - 7 * pr, s = (far ? 3.4 : 4.4) * pr;      // targets: on the rim when further off
      if (far) { PT.x = R + (PT.x - R) / p.d * (R - 7 * pr); PT.y = R + (PT.y - R) / p.d * (R - 7 * pr); }
      g.globalAlpha = far ? 0.75 : 1; g.beginPath(); g.moveTo(PT.x, PT.y - s); g.lineTo(PT.x + s, PT.y); g.lineTo(PT.x, PT.y + s); g.lineTo(PT.x - s, PT.y); g.closePath();
      g.fillStyle = m.col || (m.opt && !m.want ? 'rgba(217,173,78,.25)' : '#d9ad4e'); g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = pr; g.fill(); g.stroke(); if (m.col && !m.foe && !far) { g.font = '600 ' + Math.round(9 * pr) + 'px ' + UI; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(m.label, PT.x, PT.y - 8 * pr); } } g.globalAlpha = 1;
    g.fillStyle = '#f0c96a'; g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = pr; g.beginPath(); g.moveTo(R, R - 6 * pr); g.lineTo(R + 4.4 * pr, R + 5 * pr); g.lineTo(R, R + 2.6 * pr); g.lineTo(R - 4.4 * pr, R + 5 * pr); g.closePath(); g.fill(); g.stroke();
  }
  function radar(dt) {
    const now = MO.time; for (const s of MO.enemies.list) { const f = s.flinch || 0; if (f > (s.rdF || 0) + 0.01) s.rdT = now + 2.6; s.rdF = f; if (s.alive && s.state === 'combat' && s.los) s.rdT = Math.max(s.rdT || 0, now + 0.6); }      // who shows (above)
    for (const f of MO.squad.list) if (f.alive && f.target && f.target.alive) f.target.rdT = Math.max(f.target.rdT || 0, now + 0.6);
    if ((rd.chk -= dt) <= 0) { rd.chk = 1; let dead = 0; for (const b of MO.phys.boxes) if (b.dead) dead++; const sig = MO.phys.boxes.length + ':' + dead; if (sig !== rd.sig) { rd.sig = sig; radarBase(); } }      // (a wall came down: bake the plan again)
    if ((rd.t -= dt) <= 0) { rd.t = 1 / 15; radarDraw(); }
  }

  /* Where things are on the screen, measured now and then instead of every frame (asking makes the browser work the whole
     layout out on the spot): the compass, the radar's width, and the line on the radio that is up (bb; on a touch screen the hint too), in the HUD's own pixels. At once
     when another line comes up (H.update's radio sets lay.t to 0) or the screen changes size, and five times a second anyway. */
  const lay = { w: 0, h: 0, top: 0, left: 0, rad: 0, bb: null, box: null, t: 0, vw: 0, vh: 0, k: 0, says: [] };
  /* On a computer, the other words that are up (says): the message, the red words, the hint and the key to press. A name or a marker one of them is
     printed over fades out until it has gone. (A touch screen has its own rule for this, in index.html.) */
  const over = (q, l, t, r, b) => !!q && r > q.left && l < q.right && b > q.top && t < q.bottom;
  const covered = (l, t, r, b) => lay.says.some((q) => over(q, l - 6, t - 2, r + 6, b + 2));
  const fade = (vis, on, dt) => { vis = vis === undefined ? 1 : vis; const to = on ? 1 : 0; return Math.abs(to - vis) < 0.02 ? to : vis + (to - vis) * Math.min(1, dt * 14); };
  function layout(dt) {
    const box = MO.touch ? (el.radio.classList.contains('on') ? el.radio : hintEl && hintEl.classList.contains('on') ? hintEl : null) : !MO.mp && el.radio.classList.contains('on') ? el.radio : null, R = MO.R;
    if ((lay.t -= dt) > 0 && box === lay.box && lay.vw === R.vw && lay.vh === R.vh && lay.k === MO.uiK && lay.w) return;
    const c = el.compass; lay.t = 0.2; lay.box = box; lay.vw = R.vw; lay.vh = R.vh; lay.k = MO.uiK; lay.w = c.clientWidth; lay.rad = el['h-radar'].clientWidth; lay.h = c.clientHeight; lay.top = c.offsetTop; lay.left = c.offsetLeft;
    lay.bb = box && box.getBoundingClientRect(); if (MO.touch) return;
    // on a computer the box is wider and higher than its words: take the words. The HUD is scaled as a whole, and browsers don't agree whether a rectangle in it is: its own width tells
    const says = [MO.time - msgAt < 2.7 && el['h-msg'], el['h-wave'], hintEl, el['h-prompt']].filter((d) => d && d.classList.contains('on')); lay.says.length = 0; if (!box && !says.length) return;
    const f = R.vw / (MO.uiK || 1) / (el.hud.getBoundingClientRect().width || R.vw), at = (a, b) => ({ left: Math.min(a.left, b.left) * f, right: Math.max(a.right, b.right) * f, top: Math.min(a.top, b.top) * f, bottom: Math.max(a.bottom, b.bottom) * f });
    if (box) lay.bb = at(el['r-who'].getBoundingClientRect(), el['r-txt'].getBoundingClientRect()); for (const d of says) { const q = d.getBoundingClientRect(); lay.says.push(at(q, q)); }
  }
  const SPAN = 110, cm = []; let cHead = -99, cLast = -1, cpr = 0;      // the compass: degrees across; its markers, and the heading and how many of them it was last drawn with

  let gap = 12;
  H.update = (dt) => {
    const P = MO.player, W = MO.weapon, cam = MO.R.camera; layout(dt);
    // ammunition
    set('am', el['h-am'], String(W.ammo)); set('ar', el['h-ar'], '/ ' + W.reserve); el['h-am'].classList.toggle('low', W.ammo <= Math.min(6, Math.ceil(W.mag / 4)));
    const pk = W.ammo + '/' + W.mag; if (last.pp !== pk) { last.pp = pk; for (let i = 0; i < 30; i++) pips[i].className = i >= W.mag ? 'none' : i < W.ammo ? '' : 'off'; el['h-pips'].classList.toggle('big', W.mag <= 10); }
    set('wn', el['h-wn'], W.reloading ? MO.T('Reloading') : MO.T(W.name)); set('wo', el['h-wo'] || (el['h-wo'] = document.getElementById('h-wo')), 'Q  ' + MO.T(W.other || ''));
    // health: the bar while hurt; its far end, past the cap you can no longer heal beyond (player.js, worn down), hatched; dim while whole but worn
    const hp = Math.round(P.hp), cap = Math.round(P.cap || 100), hk = hp + '/' + cap;
    if (last.hp !== hk) { last.hp = hk; const e = el['h-hp']; e.classList.toggle('on', hp < cap); e.classList.toggle('worn', hp >= cap && cap < 100); e.classList.toggle('low', hp < 40); el['h-hpb'].style.width = hp + '%'; el['h-hpc'].style.left = cap + '%'; }
    runningOut(dt, P, W); radar(dt);
    /* the crosshair: the gap is as wide as the cone the next round can go in (W.spread, weapon.js), in this view on this screen; it opens fast, closes a little
       slower, and hides when aiming. Until 25 December 2026 it was 520 px to the unit everywhere: over twice too wide on a phone, and too small in the air */
    const gw = Math.max(4, (W.spread || 0.03) * MO.R.vh / 2 / Math.tan(MO.R.camera.fov * Math.PI / 360) / (MO.uiK || 1)); gap = MO.damp(gap, gw, gw > gap ? 40 : 16, dt); const g = gap; el.cross.style.opacity = P.aimK > 0.5 || P.sprintK > 0.6 || W.reloading || W.busy || !P.alive ? 0 : 0.85;
    const ad = P.aimK > 0.6 && !W.reloading && P.alive && !W.scope ? 1 : 0; if (last.ad !== ad) { last.ad = ad; const e = document.getElementById('ads'); e.style.opacity = ad; e.classList.toggle('line', !!W.line); }
    // the scope: the mask and reticle fade in as the eye reaches it; under it, how to steady it and how much breath is left
    const zk = Math.round(MO.smoother((W.scopeK - 0.25) / 0.6) * 50) / 50; if (last.zk !== zk) { last.zk = zk; el.scope.style.opacity = zk; el['t-steady'].classList.toggle('show', zk > 0.5); }
    if (zk > 0) { const hint = W.gasping ? MO.T('Catch your breath') : W.holding ? '' : MO.touch ? MO.T('Hold Steady to hold your breath') : MO.T('Hold {k} to hold your breath', { k: MO.input.padOn() ? MO.input.padName('ls') : MO.settings.keys === 'mac' ? 'Control' : 'Shift' });
      set('sh', el['sc-hint'], hint); const b = Math.round(W.breath * 100) / 100; if (last.sb !== b) { last.sb = b; el['sc-br'].firstChild.style.transform = 'scaleX(' + b + ')'; }
      if (last.sg !== W.gasping) { last.sg = W.gasping; el['sc-br'].classList.toggle('gasp', W.gasping); } }
    const gk = g | 0; if (last.g !== gk) { last.g = gk; el.ct[0].style.top = (-g - 9) + 'px'; el.ct[1].style.top = g + 'px'; el.ct[2].style.left = (-g - 9) + 'px'; el.ct[3].style.left = g + 'px'; }
    // being seen: a meter that fills while a soldier is working out what you are, red once the fight is on
    let aw = 0; for (const s of MO.enemies.list) if (s.alive && s.state !== 'combat' ? s.aware > aw : s.alive && s.los && aw < 1) aw = s.state === 'combat' ? 1 : s.aware;
    const a = el['h-alert'], fr = MO.enemies.firedT, hot = fr <= MO.time && MO.time - fr < 2.2, st = hot ? 'h' : aw > 0.08 ? 'w' : '';      // ('Under fire' only while shots are coming at you; it used to stay on as long as any one man was still looking for a fight)
    if (last.al !== st) { last.al = st; a.className = 'h-alert' + (st ? ' on' : '') + (hot ? ' hot' : ''); a.firstChild.textContent = hot ? MO.T('Under fire') : MO.T('Seen'); }
    if (st) a.lastChild.firstChild.style.width = (hot ? 100 : Math.min(100, aw * 100)).toFixed(0) + '%';
    if (!MO.mp) for (const d of el.dmg) if (d.till > MO.time) point(d);
    // compass, with the objective markers on it: drawn again only when you have turned or a marker has changed
    const w = lay.w, h = lay.h, pr = Math.min(2, devicePixelRatio || 1);
    const heading = (-P.yaw * 180 / Math.PI % 360 + 360) % 360, span = SPAN, px = w / span;
    const K = MO.uiK || 1, vw = MO.R.vw / K, vh = MO.R.vh / K;      // (the HUD is scaled as a whole: its own pixels are K screen pixels)
    let cn = 0, stale = cw !== w || ch !== h || cpr !== pr || Math.abs(heading - cHead) > 0.03;
    for (const k of marks) { const m = k.m; if (m.hide) continue; const dx = m.x - P.pos.x, dz = m.z - P.pos.z, brg = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360; let rel = brg - heading; if (rel > 180) rel -= 360; if (rel < -180) rel += 360;
      const q = cm[cn] || (cm[cn] = {}), x = w / 2 + MO.clamp(rel, -span / 2 + 4, span / 2 - 4) * px, dist = Math.round(Math.hypot(dx, dz)); cn++;
      const col = m.col || (m.want ? '#fff3cf' : undefined);
      if (q.m !== m || q.dist !== dist || q.col !== col || q.lb !== m.label) { q.m = m; q.dist = dist; q.col = col; q.lb = m.label; q.t = m.foe ? m.label : m.label + ' ' + dist + 'm'; stale = true; }
      if (!(Math.abs(q.x - x) < 0.1)) { q.x = x; stale = true; } }
    if (cn !== cLast) { cLast = cn; stale = true; }
    if (stale && w > 0) { const g = cctx; cHead = heading; if (cw !== w || ch !== h || cpr !== pr) { cw = w; ch = h; cpr = pr; el.compass.width = w * pr; el.compass.height = h * pr; }
      g.setTransform(pr, 0, 0, pr, 0, 0); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 3; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(8,10,12,.72)';      // (a dark edge round the words: by day they were pale on a pale sky)
      for (let d = Math.ceil((heading - span / 2) / 5) * 5; d < heading + span / 2; d += 5) { const x = w / 2 + (d - heading) * px, dd = (d % 360 + 360) % 360, edge = Math.min(1, (span / 2 - Math.abs(d - heading)) / 14);
        g.globalAlpha = edge * (dd % 45 === 0 ? 0.95 : 0.4); g.fillStyle = '#e4dcc6'; g.fillRect(x - 0.5, 0, 1, dd % 15 === 0 ? 7 : 4);
        if (dd % 45 === 0) { g.font = (dd % 90 === 0 ? '600 13px ' : '500 10px ') + UI; const t = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][dd / 45]; g.strokeText(t, x, 21); g.fillText(t, x, 21); } }
      g.globalAlpha = 1; g.fillStyle = '#d9ad4e'; g.fillRect(w / 2 - 0.75, 0, 1.5, 10);
      g.font = '600 11px ' + SMALL;
      const row = cm.slice(0, cn).sort((a, b) => a.x - b.x), ends = [-1e9, -1e9]; for (const c of row) {      // each label on the first of two rows it fits on, kept inside the strip; one that fits on neither keeps only its diamond
        const tw = g.measureText(c.t).width; c.tx = MO.clamp(c.x, tw / 2 + 1, w - tw / 2 - 1); const l = c.tx - tw / 2; c.r = ends[0] + 5 <= l ? 0 : ends[1] + 5 <= l ? 1 : -1; if (c.r >= 0) ends[c.r] = c.tx + tw / 2; }
      for (const ink of [0, 1]) for (const c of row) {      // (every dark edge first, then every word: one label's edge never covers its neighbour)
        g.fillStyle = c.col || '#d9ad4e'; g.save(); g.translate(c.x, 31); g.rotate(Math.PI / 4); g[ink ? 'fillRect' : 'strokeRect'](-3, -3, 6, 6); g.restore(); if (c.r >= 0) g[ink ? 'fillText' : 'strokeText'](c.t, c.tx, 43 + c.r * 12); } }
    // the objective markers as diamonds in the world
    /* touch screens: a line on the radio (or a hint) is in the band where far places stand; a marker it would lie over stands just under it while it is up, or just over it where under it is the crosshair.
       (On a computer, in the campaign, the line is at the foot of the picture, and a marker that would lie over it stands just above it.)
       Nor does one stand on the compass, whose own labels are at the same height on a phone held sideways: it comes down under it, or, with no room between it and the radio, waits (the compass has it) */
    const cb = MO.touch && !MO.mp ? lay.top + h : -1e9, cl = lay.left - w / 2, cr = cl + w, bb = lay.bb;
    const seen = [], flags = []; for (const k of marks) { const m = k.m; if (m.hide) { k.d.style.display = 'none'; continue; }
      const dx = m.x - P.pos.x, dz = m.z - P.pos.z, dist = Math.hypot(dx, dz);
      v.set(m.x, m.y || 1.6, m.z).project(cam); const behind = v.z > 1;
      if (behind || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 || dist < 3) { k.d.style.display = 'none'; continue; }
      if (m.cls !== undefined && k.cl !== m.cls) { k.cl = m.cls; k.d.classList.remove('f', 'e'); if (m.cls) k.d.classList.add(m.cls); }
      const mx = (v.x * 0.5 + 0.5) * vw, hw = 9 + Math.max(m.label.length * 9.5, 30) / 2; let my = (-v.y * 0.5 + 0.5) * vh; if (bb && my + 22 > bb.top && my - 36 < bb.bottom && mx + hw > bb.left && mx - hw < bb.right) my = !MO.touch || bb.bottom > vh / 2 - 60 && Math.abs(mx - vw / 2) < 110 && !MO.mp ? bb.top - 28 : bb.bottom + 38;
      if (my - 34 < cb && mx + hw > cl && mx - hw < cr) { my = cb + 34; if (bb && my + 22 > bb.top && my - 36 < bb.bottom && mx + hw > bb.left && mx - hw < bb.right) { k.d.style.display = 'none'; continue; } }
      k.d.style.display = ''; k.d.style.transform = 'translate(' + (mx - 20).toFixed(1) + 'px,' + (my - 34).toFixed(1) + 'px)'; k.d.style.opacity = (m.want ? 0.95 : MO.clamp(dist / 14, 0.25, 0.9)) * (1 - 0.7 * P.aimK) * MO.lerp(0.4, 1, MO.sat((Math.hypot(mx - vw / 2, my - vh / 2) - 30) / 50)) * (k.vis === undefined ? 1 : k.vis);      // (fainter where the crosshair is: what you look at to go there is what you shoot at)
      const ds = m.foe ? '' : Math.round(dist) + 'm'; if (k.ls !== ds) { k.ls = ds; k.s.textContent = ds; }
      if (!m.col || m.foe) seen.push({ k: k, x: mx, y: my, r: (m.opt && !m.want ? 1e4 : 0) + dist, w: 9 + Math.max(m.label.length * 9.5, 30) }); else if (MO.mp && !MO.touch) flags.push({ k: k, x: mx, y: my, at: my, r: dist }); }
    // the squad: a name over each of ours when he is near and in view, so you know who not to worry about
    const near = MO.touch ? null : [], sq = MO.squad.list; if (tags.length !== sq.length) { tags.forEach((d) => d.remove()); tags = sq.map((f) => { const d = document.createElement('div'); d.className = 'h-tag'; d.textContent = f.name; el.marks.appendChild(d); return d; }); }
    for (let i = 0; i < sq.length; i++) { const f = sq[i], d = tags[i], dist = Math.hypot(f.x - P.pos.x, f.z - P.pos.z); v.set(f.x, f.y + 2.02 - f.crouch * 0.45, f.z).project(cam);
      if (!f.alive || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 || dist > 30) { d.style.display = 'none'; continue; }
      const hurt = f.hp < MO.TUNE.squad.hp * MO.TUNE.squad.hurt; if (d.hurt !== hurt) { d.hurt = hurt; d.classList.toggle('hurt', hurt); }      // amber when he is badly hurt
      const x = (v.x * 0.5 + 0.5) * vw, y = (-v.y * 0.5 + 0.5) * vh - 12, o = MO.clamp(1.2 - dist / 28, 0.3, 0.85) * (1 - 0.6 * P.aimK);
      d.style.display = ''; d.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; if (near) near.push({ d: d, x: x, y: y, o: o, r: dist, half: f.name.length * 4.7 }); else d.style.opacity = o; }
    // Warzone's letters stay whole: of two in line, the nearer place keeps its height and the farther stands over it (under it where it would be up on the compass), and slides there. The same over the name of one of ours: nothing else tells you he is not to be shot at
    flags.sort((a, b) => a.r - b.r); flags.forEach((a, i) => { const move = (by) => { a.at = a.y; for (let n = 0; n < 3; n++) for (let j = 0; j < i; j++) { const b = flags[j]; if (Math.abs(a.x - b.x) < 44 && Math.abs(a.at - b.at) < 54) a.at = b.at + by; }
      for (const b of near) if (Math.abs(a.x - b.x) < 20 + b.half && a.at + 20 > b.y && a.at - 34 < b.y + 14) a.at = by < 0 ? b.y - 20 : b.y + 48; };
      move(-54); if (a.at < a.y && a.at - 34 < lay.top + h) move(54);
      const k = a.k, to = a.at - a.y; k.lift = k.lift === undefined ? to : k.lift + (to - k.lift) * Math.min(1, dt * 14); if (Math.abs(k.lift) > 0.2) k.d.style.transform = 'translate(' + (a.x - 20).toFixed(1) + 'px,' + (a.y - 34 + k.lift).toFixed(1) + 'px)'; });
    // two that would be printed over each other: the nearer keeps its name and distance (an optional one gives way first), the other only its diamond (not Warzone's letters, which have a colour)
    const rm = !MO.mp && MO.jobs && MO.jobs.mark; if (rm) for (const a of seen) { const near = Math.abs(a.x - rm.x) < (a.w + rm.w) / 2 + 12 && a.y - 38 < rm.y + 10 && a.y + 22 > rm.y - 10; a.under = near; if (near && Math.abs(a.x - rm.x) < rm.w / 2 + 12 && Math.abs(a.y - 8 - rm.y) < 20) a.k.d.style.display = 'none'; }      // (the man who runs for help comes first, for as long as he runs: a goal behind his mark keeps only its diamond too, or waits if that is under it. The compass has it)
    seen.sort((a, b) => a.r - b.r); for (let i = 0; i < seen.length; i++) { const a = seen[i]; let bare = !!a.under; for (let j = 0; j < i && !bare; j++) { const b = seen[j]; bare = !b.bare && Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < 50; } a.bare = bare; if (a.k.bare !== bare) { a.k.bare = bare; a.k.d.classList.toggle('bare', bare); } }
    // on a computer nothing is printed through anything else: a marker fades while other words are up where it stands (the compass still has it), and a campaign marker takes its place from a man's name (used)
    const used = []; if (near) { const put = (a, y, w) => { const t = a.bare ? y - 18 : y - 34, b = a.bare ? y + 2 : y + 20, half = a.bare ? 10 : w / 2, on = !covered(a.x - half, t, a.x + half, b); a.k.vis = fade(a.k.vis, on, dt); if (on && a.k.d.style.display !== 'none') used.push({ left: a.x - half, right: a.x + half, top: t, bottom: b }); };
      for (const a of seen) put(a, a.y, a.w); for (const a of flags) put(a, a.at, 39); if (MO.mp) used.length = 0; if (rm) used.push({ left: rm.x - rm.w / 2, right: rm.x + rm.w / 2, top: rm.y - 10, bottom: rm.y + 10 }); }
    // (and of two men in line the nearer keeps his name)
    if (near) { near.sort((a, b) => a.r - b.r); for (const a of near) { const l = a.x - a.half, r = a.x + a.half, t = a.y, b = a.y + 14, on = !covered(l, t, r, b) && !over(lay.bb, l, t, r, b) && !used.some((q) => over(q, l, t, r, b)); a.d.vis = fade(a.d.vis, on, dt); a.d.style.opacity = a.o * a.d.vis; if (on) used.push({ left: l, right: r, top: t, bottom: b }); } }
    // a live enemy grenade close by: which way, how far
    let ng = null, nd = 12, bomb = false; for (const n of MO.actions.nades || []) if (n.on && n.foe) { const q = Math.hypot(n.p.x - P.pos.x, n.p.z - P.pos.z); if (q < nd) { nd = q; ng = n.p; } }
    // and a mortar bomb about to land near you (a mission's `bombs`: those in the air), from when it can be heard coming down
    const air = !MO.mp && MO.missions.current.bombs; if (air) for (const b of air()) if (b.t < 1.5 && !b.kind && Math.abs((b.y || 0) - P.pos.y) < 4) { const q = Math.hypot(b.x - P.pos.x, b.z - P.pos.z); if (q < Math.min(nd, 9)) { nd = q; ng = b; bomb = true; } }
    const hn = el['h-nade'] || (el['h-nade'] = document.getElementById('h-nade'));
    if (last.wn !== !!ng) { last.wn = !!ng; hn.classList.toggle('on', !!ng); }
    if (ng) { const rel = MO.angDiff(P.yaw + Math.PI, Math.atan2(ng.x - P.pos.x, ng.z - P.pos.z)); hn.firstChild.style.transform = 'rotate(' + (-rel * 180 / Math.PI).toFixed(0) + 'deg)';
      const t = nd < 7 ? MO.T(bomb ? 'Incoming! Get away' : 'Grenade! Get away') : MO.T(bomb ? 'Incoming' : 'Grenade') + ' ' + Math.max(1, Math.round(nd)) + 'm'; if (last.wt !== t) { last.wt = t; hn.lastChild.textContent = t; } }
    // grenades, the ping, the map and the status panel
    const gn = Math.max(0, W.nades); if (last.gn !== gn) { last.gn = gn; el['t-nade'].dataset.n = gn; const e = el['h-nd'] || (el['h-nd'] = document.getElementById('h-nd')); e.textContent = ''; for (let i = 0; i < Math.min(gn, 6); i++) e.appendChild(document.createElement('i')); e.classList.toggle('none', !gn); }      // grenades: one small grenade each, no word
    if (H.pingAt) { const p = H.pingAt; v.set(p.x, p.y, p.z).project(cam); pingEl = pingEl || document.getElementById('h-ping');
      if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) pingEl.style.display = 'none'; else { pingEl.style.display = ''; pingEl.style.transform = 'translate(' + ((v.x * 0.5 + 0.5) * vw - 20).toFixed(1) + 'px,' + ((-v.y * 0.5 + 0.5) * vh - 34).toFixed(1) + 'px)';
        const d = Math.round(Math.hypot(p.x - P.pos.x, p.z - P.pos.z)) + 'm'; if (pingD !== d) { pingD = d; pingEl.lastChild.textContent = d; } } }
    if (MO.input.mapP) { mapOn = !mapOn; document.getElementById('h-map').classList.toggle('on', mapOn); el.touch.classList.toggle('map', mapOn); el.radio.classList.toggle('under', mapOn); if (mapOn) mapKey(); MO.audio && MO.audio.play('cloth', { vol: 0.4 }); }
    if (mapOn) drawMap();
    const so = MO.input.status; if (last.so !== so) { last.so = so; document.getElementById('h-status').classList.toggle('on', so); }
    if (so) { const M = MO.mission, tl = M.tally(), acc = tl.s ? Math.round(tl.h / tl.s * 100) + '%' : '-', tm = Math.floor(M.time / 60) + ':' + String(Math.floor(M.time % 60)).padStart(2, '0');
      const rows = [[MO.T('Time'), tm], [MO.T('Ammunition'), W.ammo + ' / ' + W.reserve], [MO.T('Grenades'), W.nades], [MO.T('Enemies down'), tl.k], [MO.T('Accuracy'), acc], [MO.T('Health'), Math.round(P.hp) + ' / ' + Math.round(P.cap || 100)]];
      const key = rows.map((r) => r[1]).join('|'); if (last.sk !== key) { last.sk = key; document.getElementById('hs-t').textContent = el['h-objt'].textContent;      // (headed with the objective, not the mission's name)
        const dl = document.getElementById('hs-l'); dl.textContent = '';
        for (const r of rows) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r[0]; dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd); } } }
    hints(dt, P, W, zk);
    // radio
    if (radioT > 0) { radioT -= dt; if (radioT <= 0) el.radio.classList.remove('on'); }
    else if (radioQ.length) { const r = radioQ.shift(); short(r); lay.t = 0; el['r-who'].textContent = r.who; el['r-txt'].textContent = r.text; el.radio.classList.add('on'); radioT = r.dur; if (!r.more && MO.audio) MO.audio.play('radio', { vol: 0.5 }); }
    void msgT;
  };
})();
