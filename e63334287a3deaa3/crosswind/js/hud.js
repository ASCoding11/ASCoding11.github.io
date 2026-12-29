/* Crosswind HUD: paper plates over the world. The lesson or coach card (always the next thing to do and the key for it),
   warnings, the data strip, heading ribbon, map, wind, landing guide, checklist and the free flight landing sheet.
   Nothing in the page is touched unless what it shows has changed. */
(function () {
  'use strict';
  const H = CW.hud = {}, { KT, FT, FPM, DEG, clamp } = CW;
  const $ = CW.$, T = (s, v) => CW.t(s, v), lang = () => window.BackRoomLang ? BackRoomLang.get() : 'en';
  let root, el = {}, shown = true, W = 1280, Hh = 720, mapT = 0, sayT = 0, sheetT = 0, wide = false, lastAgl = 0, hidden = null, checklist = false, hintT = 0, big = false, markKey = '';
  const cache = new Map();

  function make(cls, parent, tag) { const e = document.createElement(tag || 'div'); e.className = cls; (parent || root).append(e); return e; }
  function text(e, v) { if (cache.get(e) !== v) { cache.set(e, v); e.textContent = v; } }
  function show(e, on) { if (e.hidden === on) e.hidden = !on; }

  // ---------------------------------------------------------------- what to press, for whatever is in the player's hands
  const TOUCH = { noseUp: 'Stick back', noseDown: 'Stick forward', rollL: 'Stick left', rollR: 'Stick right', yawL: 'Rudder slider', yawR: 'Rudder slider', thrUp: 'Throttle up', thrDown: 'Throttle down', brake: 'Brake button', parkBrake: 'Brake, tap twice', flapsDown: 'Flaps down button', flapsUp: 'Flaps up button', gear: 'Gear button', view: 'View button', map: 'Map button', trimUp: 'Trim up button', trimDown: 'Trim down button', checklist: null, pause: 'Pause button' };
  // the controller: sticks have words, buttons the names printed on the player's own (js/input.js lays them out)
  const PAD = { noseUp: 'Left stick back', noseDown: 'Left stick forward', rollL: 'Left stick left', rollR: 'Left stick right' };
  const PADBTN = { brake: 'a', gear: 'b', flapsDown: 'x', flapsUp: 'y', yawL: 'lb', yawR: 'rb', thrUp: 'rt', thrDown: 'lt', view: 'view', autopilot: 'right', trimDown: 'up', trimUp: 'down' };
  const ARROW = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Escape: 'Esc', Enter: 'Enter', Backspace: '⌫', BracketLeft: '[', BracketRight: ']', Slash: '/' };
  const action = id => CW.ACTIONS.find(a => a.id === id);
  H.key = id => {
    const b = CW.input.binds; if (b) { const s = b.short(id); if (s) return s; }
    const a = action(id), c = a && a.keys[0]; return c ? ARROW[c] || c.replace(/^(Key|Digit)/, '') : '';
  };
  // chips: [what to press, what it does]. On a small screen two that go together share one chip, so the card stays one row
  const PAIRS = [['noseUp', 'noseDown', 'Nose', 'Stick ↕'], ['rollL', 'rollR', 'Bank', 'Stick ↔'], ['thrUp', 'thrDown', 'Power', 'Throttle'], ['yawL', 'yawR', 'Rudder', 'Rudder slider'], ['flapsDown', 'flapsUp', 'Flaps', 'Flaps buttons'], ['trimUp', 'trimDown', 'Trim', 'Trim buttons']];
  function chips(e, ids) {
    const c = CW.sim.craft, touch = CW.isTouch, P = CW.input.pad, pad = !!(P && P.on), compact = phone();
    // on a phone with help on there is no rudder slider: the stick steers on the ground
    const steer = touch && c && c.assist === 'easy', key = (ids || []).join() + (touch ? 't' : pad ? 'p' : 'k') + (steer ? 's' : '') + (compact ? 'c' : '') + lang();
    if (cache.get(e) === key) return; cache.set(e, key); e.textContent = '';
    const list = (ids || []).map(id => steer && id === 'yawL' ? 'rollL' : steer && id === 'yawR' ? 'rollR' : id).filter((id, i, a) => a.indexOf(id) === i), used = new Set();
    const press = id => touch ? TOUCH[id] && T(TOUCH[id]) : pad ? PAD[id] ? T(PAD[id]) : PADBTN[id] && P.name(PADBTN[id]) : H.key(id);
    for (const id of list) {
      if (used.has(id)) continue;
      const pair = compact && PAIRS.find(q => (q[0] === id && list.includes(q[1])) || (q[1] === id && list.includes(q[0])));
      let keys, does = '';
      if (pair) {
        used.add(pair[0]).add(pair[1]);
        if (touch) keys = [T(pair[3])]; else { keys = [press(pair[0]), press(pair[1])].filter(Boolean); does = T(pair[2]); }
      } else { const k = press(id); keys = k ? [k] : []; if (!touch) does = T(action(id).label); }
      if (!keys.length) continue;
      const chip = make('chip', e, 'span'); for (const k of keys) make('', chip, 'kbd').textContent = (touch && id === 'parkBrake') ? T('Brake') + ' ×2' : k; if (does) make('', chip, 'span').textContent = does;
    }
    // one row on a small screen: if it does not fit, the keys stay and their words go
    e.classList.remove('tight'); if (compact && e.scrollWidth > e.clientWidth) e.classList.add('tight');
  }

  // ---------------------------------------------------------------- building
  H.init = () => {
    root = $('hud'); root.textContent = '';
    const card = el.card = make('plate card'); card.addEventListener('click', () => { big = !big; card.classList.toggle('big', big); });
    el.cardName = make('card-name', card); el.cardText = make('card-text', card); el.cardNow = make('card-now', card); el.chips = make('chips', card); el.bar = make('card-bar', card); el.fill = make('', el.bar, 'i');
    el.warn = make('warn'); el.warn.setAttribute('role', 'alert');
    el.say = make('plate say');
    el.ribbon = make('plate ribbon'); el.rib = make('', el.ribbon, 'canvas'); el.rib.width = 720; el.rib.height = 72;
    el.map = make('plate map', root, 'button'); el.map.type = 'button'; el.mapC = make('', el.map, 'canvas'); el.mapC.width = el.mapC.height = 400; el.map.addEventListener('click', openMap);
    el.wind = make('plate wind'); el.arrow = make('wind-arrow', el.wind); el.arrow.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M12 21l-6-7M12 21l6-7"/></svg>'; el.windT = make('', el.wind, 'span');
    el.view = make('plate viewname'); el.rate = make('plate rate');
    el.strip = make('plate strip');
    const cell = (id, name) => { const d = make('cell ' + id, el.strip); const l = make('lab', d); const v = make('val', d); const t = make('tgt', d); el[id] = { d, l, v, t, name }; };
    cell('ias', 'Speed'); cell('alt', 'Height'); cell('vs', 'Climb'); cell('hdg', 'Heading'); cell('pwr', 'Power'); cell('flaps', 'Flaps'); cell('gear', 'Gear'); cell('trim', 'Trim'); cell('brake', 'Brake');
    el.guide = make('plate guide'); el.guideT = make('guide-name', el.guide); el.guideC = make('', el.guide, 'canvas'); el.guideC.width = el.guideC.height = 208; el.guideD = make('guide-dist', el.guide);
    el.list = make('plate checklist'); el.list.hidden = true;
    el.sheet = make('plate sheet'); el.sheet.hidden = true;
    el.tMap = make('plate tbtn tmap', root, 'button'); el.tPause = make('plate tbtn tpause', root, 'button'); el.tMap.type = el.tPause.type = 'button';
    el.tMap.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/></svg>';
    el.tPause.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
    el.tMap.addEventListener('click', openMap); el.tPause.addEventListener('click', () => CW.app.pause());
    CW.on('action', a => {
      if (CW.state() !== 'play') return;
      if (a.id === 'map') openMap(); else if (a.id === 'hud') { hidden = !stripHidden(); } else if (a.id === 'checklist') { checklist = !checklist; drawList(); }
    });
    CW.on('view', e => { text(el.view, T(VIEW[e.view])); el.view.classList.add('on'); clearTimeout(el.viewT); el.viewT = setTimeout(() => el.view.classList.remove('on'), 2000); });
    CW.on('rate', () => { show(el.rate, CW.sim.rate > 1); text(el.rate, T('Time x{n}', { n: CW.sim.rate })); });
    CW.on('edge', e => { if (e.out) H.say(T('Turn back toward land.'), { kind: 'caution', hold: 8 }); });
    CW.on('autopilot', e => H.say(T(e.on ? 'Autopilot on' : e.why === 'low' ? 'Autopilot off. This landing is yours.' : 'Autopilot off'), { kind: e.on ? 'info' : 'caution', hold: e.why === 'low' ? 5 : 2.5 }));
    CW.on('flaps', () => { const c = CW.sim.craft; if (c) H.say(T('Flaps {f}', { f: c.spec.flapNames[c.controls.flaps] === 'UP' ? T('up') : c.spec.flapNames[c.controls.flaps] })); });
    CW.on('gear', e => H.say(T(e.down ? 'Gear down' : 'Gear up')));
    CW.on('tuned', e => H.say(T('Landing guide: {r}', { r: CW.FIELDS[e.field].code + ' ' + e.end })));
    CW.on('landed', landed);
    document.addEventListener('backroom:lang', () => { cache.clear(); markKey = ''; labels(); });
    labels();
  };
  const VIEW = { cockpit: 'Cockpit view', chase: 'Chase view', wing: 'Wing view', tower: 'Tower view', flyby: 'Fly-by view' };
  function labels() {
    for (const n of ['ias', 'alt', 'vs', 'hdg', 'pwr', 'flaps', 'gear', 'trim', 'brake']) text(el[n].l, T(el[n].name));
    el.map.setAttribute('aria-label', T('Map')); el.tMap.setAttribute('aria-label', T('Map')); el.tPause.setAttribute('aria-label', T('Pause'));
  }
  function openMap() { if (CW.state() !== 'play') return; CW.app.pause(); CW.menus.show('map', { fromPlay: true }); }

  H.show = on => { if (!root) return; shown = on; root.hidden = !on; };
  H.reset = () => {
    cache.clear(); labels(); sayT = 0; sheetT = 0; hintT = 0; hidden = null; checklist = false; big = false; markKey = ''; lastAgl = 0;
    el.card.classList.remove('big'); el.sheet.hidden = true; el.list.hidden = true; el.say.classList.remove('on'); el.view.classList.remove('on'); show(el.rate, false); el.fill.style.width = '0';
    if (CW.Gauges) for (const n of ['ias', 'alt', 'hdg', 'vs', 'power']) CW.Gauges.mark(n, null);
  };
  H.resize = (w, h) => { W = w; Hh = h; wide = w > h; if (!root) return; root.classList.toggle('phone', CW.isTouch || w < 900 || h < 500); root.style.setProperty('--k', String(clamp(Math.min(w / 1280, h / 720), 1, 1.25))); };
  H.say = (msg, o) => { if (!root) return; text(el.say, msg); el.say.dataset.kind = o && o.kind || 'info'; el.say.classList.add('on'); sayT = (o && o.hold) || 2.5; };

  const phone = () => root.classList.contains('phone');
  const stripHidden = () => hidden !== null ? hidden : CW.S.hud === 'off' || (CW.S.hud === 'auto' && !phone() && CW.inside());

  // ---------------------------------------------------------------- the checklist
  const LISTS = [
    ['Take off', [['Flaps set', 'flapsDown'], ['Parking brake off', 'parkBrake'], ['Full power', 'thrUp'], ['Ease the nose up at rotate speed', 'noseUp']]],
    ['Landing', [['Slow to approach speed', 'thrDown'], ['Gear down', 'gear'], ['Flaps down', 'flapsDown'], ['Power off over the runway', 'thrDown'], ['Ease the nose up, touch, brake', 'brake']]]
  ];
  function drawList() {
    const e = el.list; e.hidden = !checklist; if (!checklist) return; e.textContent = ''; const s = CW.sim.spec;
    for (const [name, rows] of LISTS) {
      make('list-h', e).textContent = T(name);
      for (const [t, id] of rows) { if (id === 'gear' && !s.retract) continue; const r = make('list-r', e); make('', r, 'span').textContent = T(t); if (!CW.isTouch) make('', r, 'kbd').textContent = H.key(id); }
    }
    make('list-r', e).textContent = T('Rotate {r} kt, approach {a} kt', { r: Math.round(s.v.r / KT), a: Math.round(s.v.app / KT) });
  }

  // ---------------------------------------------------------------- the landing sheet of a free flight (the flight goes on)
  function landed(r) {
    const s = CW.sim; if (!s.opts || s.opts.mode !== 'free' || !el.sheet) return;
    const e = el.sheet; e.textContent = ''; e.hidden = false; sheetT = 12;
    make('sheet-h', e).textContent = T('{word} landing', { word: T(r.word) }) + ' · ' + r.grade;
    for (const [n, v] of [['Sink rate', Math.round(r.vs / FPM) + ' fpm'], ['Off centre', Math.abs(r.centre).toFixed(1) + ' m'], ['From the aim point', (r.aimOff >= 0 ? '+' : '') + Math.round(r.aimOff) + ' m']]) { const row = make('sheet-r', e); make('', row, 'span').textContent = T(n); make('', row, 'b').textContent = v; }
    make('sheet-a', e).textContent = T(r.advice);
    const b = make('btn', e, 'button'); b.type = 'button'; b.textContent = T('Close'); b.onclick = () => { e.hidden = true; CW.$('view').focus({ preventScroll: true }); };
  }

  // ---------------------------------------------------------------- the strip
  function cell(c, v, target) { text(c.v, v); text(c.t, target || ''); show(c.t, !!target); }
  function strip(s, mark) {
    const o = s.craft.out, k = s.craft.controls;
    cell(el.ias, Math.round(o.ias / KT) + ' kt', mark && mark.ias != null && '› ' + mark.ias);
    cell(el.alt, Math.round(o.alt / FT / 10) * 10 + ' ft', mark && mark.alt != null && '› ' + mark.alt);
    const v = Math.round(o.vs / FPM / 50) * 50; cell(el.vs, (v > 0 ? '+' : '') + v, mark && mark.vs != null && '› ' + mark.vs);
    cell(el.hdg, CW.hdg3(o.hdg), mark && mark.hdg != null && '› ' + String(mark.hdg).padStart(3, '0'));
    cell(el.pwr, Math.round(k.throttle * 100) + '%');
    const f = s.spec.flapNames[k.flaps]; cell(el.flaps, f === 'UP' ? T('up') : f);
    show(el.gear.d, s.spec.retract); if (s.spec.retract) cell(el.gear, o.gearPos > 0.95 ? T('down') : o.gearPos < 0.05 ? T('up') : '...');
    cell(el.trim, (k.trim > 0.005 ? '+' : '') + Math.round(k.trim * 100));
    cell(el.brake, k.parkBrake ? T('parked') : k.brake > 0.1 ? T('on') : T('off'));
  }

  // ---------------------------------------------------------------- canvases
  function ribbon(hdg, goal) {
    const c = el.rib, x = c.getContext('2d'), deg = hdg / DEG, key = Math.round(deg) + ':' + (goal == null ? '' : Math.round(goal)) + lang();
    if (cache.get(c) === key) return; cache.set(c, key);
    x.clearRect(0, 0, 720, 72); x.strokeStyle = x.fillStyle = CW.COL.ink; x.lineWidth = 2; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '700 24px B612,Verdana,sans-serif';
    for (let d = Math.floor((deg - 62) / 10) * 10; d <= deg + 62; d += 10) {
      const px = 360 + (d - deg) * 6, n = ((d % 360) + 360) % 360; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, n % 30 ? 10 : 18); x.stroke();
      if (n % 30 === 0) x.fillText(n === 0 ? T('N') : n === 90 ? T('E') : n === 180 ? T('S') : n === 270 ? T('W') : String(n / 10), px, 44);
    }
    x.font = '700 22px B612,Verdana,sans-serif'; x.fillStyle = CW.COL.paper; x.fillRect(326, 48, 68, 24); x.fillStyle = CW.COL.ink; x.fillText(CW.hdg3(hdg), 360, 69); x.beginPath(); x.moveTo(350, 0); x.lineTo(370, 0); x.lineTo(360, 16); x.fill();
    if (goal != null) { const off = ((goal - deg + 540) % 360) - 180, px = 360 + clamp(off * 6, -350, 350); x.fillStyle = CW.COL.magenta; x.beginPath(); x.moveTo(px, 18); x.lineTo(px - 10, 4); x.lineTo(px + 10, 4); x.fill(); }
  }
  // the map round the aircraft: 12 km across, north up
  function drawMap(s, goal) {
    const x = el.mapC.getContext('2d'), P = s.craft.pos, size = CW.LAND.size, N = 400, span = 12000, k = N / span;
    const mapImg = CW.World.mapImage();
    const m = mapImg.width / size, sx = (P.x - span / 2 + size / 2) * m, sz = (P.z - span / 2 + size / 2) * m;
    x.fillStyle = CW.COL.water; x.fillRect(0, 0, N, N); x.drawImage(mapImg, sx, sz, span * m, span * m, 0, 0, N, N);
    const px = a => (a - P.x) * k + N / 2, pz = a => (a - P.z) * k + N / 2;
    x.strokeStyle = CW.COL.ink; x.lineCap = 'butt';
    for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id], a = f.ends[0], b = f.ends[1]; x.lineWidth = 6; x.beginPath(); x.moveTo(px(a.x), pz(a.z)); x.lineTo(px(b.x), pz(b.z)); x.stroke(); x.fillStyle = CW.COL.ink; x.font = '700 22px B612,Verdana,sans-serif'; x.textAlign = 'center'; x.fillText(f.code, px(f.x), pz(f.z) - 14); }
    const g = goal || s.tuned;
    if (g) { x.strokeStyle = CW.COL.magenta; x.lineWidth = 5; x.setLineDash([12, 8]); x.beginPath(); x.moveTo(N / 2, N / 2); x.lineTo(px(g.x), pz(g.z)); x.stroke(); x.setLineDash([]); }
    x.save(); x.translate(N / 2, N / 2); x.rotate(s.craft.out.hdg); x.fillStyle = CW.COL.magenta; x.strokeStyle = '#F3F6F7'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -18); x.lineTo(12, 14); x.lineTo(0, 6); x.lineTo(-12, 14); x.closePath(); x.stroke(); x.fill(); x.restore();
  }
  const ap = {};
  // the two magenta diamonds: across below, height at the side
  function guide(s) {
    const e = s.tuned; if (!e) return show(el.guide, false);
    CW.nav.approach(s.craft.pos, e, ap);
    const on = ap.toThr > -100 && ap.toThr < 16000 && Math.abs(ap.loc) < 30 * DEG && !s.craft.out.onGround; show(el.guide, on); if (!on) return;
    text(el.guideT, (e.ils ? 'ILS ' : '') + CW.FIELDS[e.field].code + ' ' + e.id); text(el.guideD, (ap.dist / CW.NM).toFixed(1) + ' NM');
    const lx = clamp(ap.loc / (2.5 * DEG), -1, 1), gy = clamp(ap.gs / (0.7 * DEG), -1, 1), c = el.guideC, key = Math.round(lx * 50) + ',' + Math.round(gy * 50);
    if (cache.get(c) === key) return; cache.set(c, key);
    const x = c.getContext('2d'); x.clearRect(0, 0, 208, 208); x.strokeStyle = CW.COL.ink; x.lineWidth = 2;
    for (const p of [-2, -1, 1, 2]) { x.beginPath(); x.arc(92 + p * 36, 184, 4, 0, CW.TAU); x.stroke(); x.beginPath(); x.arc(188, 92 + p * 36, 4, 0, CW.TAU); x.stroke(); }
    x.beginPath(); x.moveTo(92, 170); x.lineTo(92, 198); x.moveTo(174, 92); x.lineTo(202, 92); x.stroke();
    x.fillStyle = CW.COL.magenta; const dia = (px, py) => { x.beginPath(); x.moveTo(px, py - 14); x.lineTo(px + 11, py); x.lineTo(px, py + 14); x.lineTo(px - 11, py); x.fill(); };
    dia(92 + lx * 76, 184); dia(188, 92 - gy * 76);
    // a small runway and cross hairs in the middle, so the diamonds have something to be measured against
    x.strokeRect(84, 56, 16, 72); x.beginPath(); x.moveTo(60, 92); x.lineTo(124, 92); x.stroke();
  }

  // ---------------------------------------------------------------- warnings: one at a time, the worst first
  function warning(s) {
    const o = s.craft.out, sp = s.spec, k = s.craft.controls;
    if (o.onGround) return null;
    if (o.agl < 250 && o.vs < -8 && -o.vs * 9 > o.agl) return 'PULL UP';
    if (o.stalled || o.warn) return 'STALL';
    if (o.ias > sp.v.ne || (k.flaps && o.ias > sp.vfe[k.flaps] * 1.05)) return 'OVERSPEED';
    if (sp.retract && o.gearPos < 0.95 && o.agl < 200 && o.vs < -1 && k.flaps >= 3) return 'GEAR';
    return null;
  }

  // ---------------------------------------------------------------- each frame
  const to = { dist: 0, hdg: 0 };
  H.frame = (dt, s) => {
    if (!shown || !s.craft) return; const o = s.craft.out, p = phone(), inside = CW.inside(), ph = CW.flights.phase(), m = CW.flights.data ? CW.flights.data() : null;
    if (sayT > 0 && (sayT -= dt) <= 0) el.say.classList.remove('on');
    if (sheetT > 0 && (sheetT -= dt) <= 0) el.sheet.hidden = true;
    // the airliner calls out its height
    if (s.spec.jet && o.vs < -0.5) { const ft = o.agl / FT; for (const h of [100, 50, 40, 30, 20, 10]) if (lastAgl > h && ft <= h) { H.say(String(h), { hold: 1 }); CW.audio.play('call'); } }
    lastAgl = o.agl / FT;
    const warn = warning(s); show(el.warn, !!warn); if (warn) { text(el.warn, T(warn)); el.warn.dataset.kind = warn === 'PULL UP' || warn === 'STALL' ? 'warning' : 'caution'; }
    // the card: what to do now
    let goal = null, goalHdg = null, mark = null;
    show(el.card, !!ph && !(p && warn) && !(checklist && p));
    if (ph) {
      mark = ph.mark;
      text(el.cardName, ph.name ? T(ph.name) + ' · ' + (ph.index + 1) + '/' + ph.count : T('Next'));
      text(el.cardText, T(ph.text)); chips(el.chips, ph.keys);
      let now = '';
      if (ph.to) { goal = ph.to(s); CW.nav.to(s.craft.pos, goal, to); goalHdg = to.hdg / DEG; const turn = Math.round(CW.deg(CW.wrap(to.hdg - o.hdg)) / 5) * 5, d = to.dist > 1500 ? (to.dist / CW.NM).toFixed(1) + ' NM' : Math.round(to.dist / 10) * 10 + ' m';
        now = Math.abs(turn) < 8 ? T('{d}, straight ahead', { d }) : turn > 0 ? T('{d}, turn right {a}°', { d, a: turn }) : T('{d}, turn left {a}°', { d, a: -turn }); }
      else if (mark) {
        const parts = [];
        if (mark.ias != null) parts.push(T('Speed {v} of {t} kt', { v: Math.round(o.ias / KT), t: mark.ias }));
        if (mark.alt != null) parts.push(T('Height {v} of {t} ft', { v: Math.round(o.alt / FT / 10) * 10, t: mark.alt }));
        if (mark.hdg != null) parts.push(T('Heading {v} of {t}', { v: CW.hdg3(o.hdg), t: String(mark.hdg).padStart(3, '0') }));
        if (mark.vs != null) parts.push(T('Climb {v} of {t} fpm', { v: Math.round(o.vs / FPM / 50) * 50, t: mark.vs }));
        now = parts.slice(0, 2).join(' · ');
      }
      text(el.cardNow, now); show(el.cardNow, !!now);
      const w = Math.round(ph.progress * 100) + '%'; if (cache.get(el.fill) !== w) { cache.set(el.fill, w); el.fill.style.width = w; } show(el.bar, ph.progress > 0);
      const mk = ph.id + JSON_mark(mark); if (mk !== markKey) { markKey = mk; if (CW.Gauges) { CW.Gauges.mark('ias', mark && mark.ias != null ? mark.ias * KT : null); CW.Gauges.mark('alt', mark && mark.alt != null ? mark.alt * FT : null); CW.Gauges.mark('hdg', mark && mark.hdg != null ? mark.hdg * DEG : null); CW.Gauges.mark('vs', mark && mark.vs != null ? mark.vs * FPM : null); } }
    } else if (markKey) { markKey = ''; if (CW.Gauges) for (const n of ['ias', 'alt', 'hdg', 'vs']) CW.Gauges.mark(n, null); }
    // readouts
    const hide = stripHidden(); show(el.strip, !hide); if (!hide) strip(s, mark);
    const outside = !inside; show(el.ribbon, outside && !p && !warn); if (outside && !p) ribbon(o.hdg, goalHdg);
    show(el.map, !p); show(el.wind, !p); show(el.tMap, p); show(el.tPause, p);
    if (!p) { mapT -= dt; if (mapT <= 0) { mapT = 0.2; drawMap(s, goal); } }
    if (!p) {
      const w = CW.wx, rel = Math.round(CW.deg(CW.wrap(w.from - o.hdg)) / 5) * 5, key = rel + lang();
      if (cache.get(el.arrow) !== key) { cache.set(el.arrow, key); el.arrow.style.transform = 'rotate(' + rel + 'deg)'; }
      text(el.windT, T('Wind {d} at {s} kt', { d: CW.hdg3(w.from), s: Math.round(w.wind / KT) }) + (w.gust > 0.5 ? ' ' + T('gusts {g}', { g: Math.round((w.wind + w.gust) / KT) }) : ''));
    }
    if (p) { show(el.guide, false); } else guide(s);
  };
  const JSON_mark = m => m ? (m.ias || '') + ',' + (m.alt || '') + ',' + (m.hdg || '') + ',' + (m.vs || '') : '';
})();
