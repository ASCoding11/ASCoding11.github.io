/* Crosswind menus: printed paper sheets over the live world. Title, free flight (with the chart), flight school, challenges,
   briefing, settings, controls, logbook, pause, the chart in flight and the landing report. Keys, pad and touch all work;
   Esc goes back one step and never traps. */
(function () {
  'use strict';
  const M = CW.menus = { cur: null }, T = (s, v) => CW.t(s, v), $ = CW.$, { KT, DEG } = CW;
  let data = null, stack = [], pick = null, tab = 'aircraft', confirmReset = false, chart = null, previewT = 0;
  const side = {}, SPAN = 50000;

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'on') e.addEventListener('click', v); else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const c of kids) if (c != null && c !== false) e.append(c);
    return e;
  }
  const btn = (label, on, cls, attrs) => h('button', Object.assign({ type: 'button', class: 'btn ' + (cls || ''), text: label, on }, attrs));
  const svg = p => { const s = h('span', { class: 'sym', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 32 32">' + p + '</svg>'; return s; };
  // chart symbols: a runway in a circle, a route with stops, an obstacle, a folded chart
  const SYM = {
    fly: '<circle cx="16" cy="16" r="12"/><path d="M9 23L23 9" stroke-width="4"/>',
    school: '<path d="M5 25L13 11L21 21L27 7" stroke-dasharray="3 3"/><circle cx="5" cy="25" r="3"/><circle cx="27" cy="7" r="3"/>',
    challenges: '<path d="M16 4L28 26H4Z"/><circle cx="16" cy="19" r="2"/>',
    free: '<path d="M4 8l8-3 8 3 8-3v19l-8 3-8-3-8 3zM12 5v19M20 8v19"/>'
  };

  function sheet(id, title, opts) {
    const s = h('section', { id, class: 'screen ' + (opts && opts.cls || ''), role: 'dialog', 'aria-label': title || CW.NAME });
    if (title) s.append(h('header', { class: 'head' }, opts && opts.noBack ? null : btn(T('Back'), () => M.back(), 'back', { 'data-k': 'back' }), h('h2', { text: title })));
    $('screens').append(s); return s;
  }
  const body = s => { const b = h('div', { class: 'body' }); s.append(b); return b; };

  // ---------------------------------------------------------------- moving about
  M.show = (name, d) => {
    if (name === 'title' || name === 'pause' || name === 'report') stack = [];
    else if (M.cur && M.cur !== name) stack.push([M.cur, data]);
    if (name !== 'settings') confirmReset = false;
    open(name, d); CW.audio.play('paper');
  };
  function open(name, d) {
    $('screens').classList.toggle('still', M.cur === name);   // a redraw of the same sheet doesn't slide in again
    $('screens').textContent = ''; M.cur = name; data = d; document.body.dataset.screen = name;
    (SCREENS[name] || SCREENS.title)(d);
    const first = $('screens').querySelector('[data-first]') || $('screens').querySelector('button:not(.back)') || $('screens').querySelector('button');
    if (first && !CW.isTouch) first.focus({ preventScroll: true });
  }
  M.hide = () => { $('screens').textContent = ''; M.cur = null; data = null; stack = []; chart = null; delete document.body.dataset.screen; };
  M.back = () => {
    if (M.cur === 'pause') return CW.app.resume();
    if (M.cur === 'map' && data && data.fromPlay) return CW.app.resume();
    const p = stack.pop();
    if (p) return open(p[0], p[1]);
    if (M.cur === 'title') return;
    if (CW.state() === 'paused') return open('pause');
    if (CW.state() === 'report') return CW.app.menu();
    open('title');
  };
  function redraw() {
    if (!M.cur) return;
    const sc = $('screens').querySelector('.body'), form = $('screens').querySelector('.form'), y = sc ? sc.scrollTop : 0, fy = form ? form.scrollTop : 0, a = document.activeElement, key = a && a.dataset ? a.dataset.k : null;
    open(M.cur, data);
    const n = $('screens').querySelector('.body'), f = $('screens').querySelector('.form'); if (n) n.scrollTop = y; if (f) f.scrollTop = fy;
    if (key) { const e = $('screens').querySelector('[data-k="' + key + '"]'); if (e) e.focus({ preventScroll: true }); }
  }

  M.init = () => {
    // capture, so Esc on a deeper screen is not also taken as "resume" by the game
    addEventListener('keydown', e => {
      if (!M.cur || (CW.input.binds && CW.input.binds.busy && CW.input.binds.busy())) return;
      const lb = document.querySelector('.lbd-modal'); if (lb && !lb.hidden) return;   // the Leaderboards are open over the title: the keys are theirs
      const esc = e.code === 'Escape' || e.code === 'KeyP' || (e.code === 'KeyM' && M.cur === 'map');
      if (esc) { if (M.cur === 'pause' || e.repeat) return; e.preventDefault(); e.stopImmediatePropagation(); M.back(); return; }
      const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
      if (!dir) return;
      const a = document.activeElement; if (a && a.tagName === 'INPUT' && dir[0]) return;
      e.preventDefault(); step(dir[0], dir[1]);
    }, true);
    document.addEventListener('backroom:lang', redraw);
    CW.on('resize', () => { if (M.cur === 'free' || M.cur === 'map') redraw(); });
  };
  // arrow keys go to the nearest thing that way
  function step(dx, dy) {
    const all = [...$('screens').querySelectorAll('button,input')].filter(e => e.offsetParent !== null && !e.disabled), a = document.activeElement;
    if (!all.length) return; if (all.indexOf(a) < 0) return all[0].focus();
    const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let best = null, bd = 1e12;
    for (const e of all) { if (e === a) continue; const q = e.getBoundingClientRect(), u = q.left + q.width / 2 - x, v = q.top + q.height / 2 - y, along = u * dx + v * dy; if (along < 6) continue; const d = along + Math.abs(dx ? v : u) * 3; if (d < bd) { bd = d; best = e; } }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
  }

  // ---------------------------------------------------------------- starting things
  const fly = o => { stack = []; CW.app.start(o).catch(() => 0); };
  const leave = screen => { CW.app.menu(screen); if (screen !== 'title') stack = [['title', null]]; };
  const langRow = () => { const cur = window.BackRoomLang ? BackRoomLang.get() : 'en'; return h('div', { class: 'seg lang', role: 'group', 'aria-label': 'English / Español' }, ...[['en', 'English'], ['es', 'Español']].map(([id, n]) => btn(n, () => window.BackRoomLang && BackRoomLang.set(id), 'chipb' + (cur === id ? ' sel' : ''), { 'aria-pressed': String(cur === id), 'data-k': 'lang-' + id }))); };
  const done = () => CW.LESSONS.filter(l => CW.save.school[l.id] && CW.save.school[l.id].done).length;
  const stars = n => h('span', { class: 'stars', 'aria-label': T('{n} of 3 stars', { n: n || 0 }), text: '★★★'.slice(0, n || 0) + '☆☆☆'.slice(n || 0) });
  const fact = (n, v) => h('div', { class: 'fact' }, h('span', { text: n }), h('b', { text: v }));
  const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);

  // ---------------------------------------------------------------- choices for free flight
  const START = [['runway', 'Runway'], ['park', 'Parked'], ['final', 'On final'], ['air', 'In the air']];
  const TIMES = [['dawn', 'Dawn'], ['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']];
  const WX = [['clear', 'Clear'], ['scattered', 'Scattered cloud'], ['low', 'Low cloud'], ['storm', 'Storm']];
  const WIND = [['wx', 'As the weather'], ['calm', 'Calm'], ['head', 'Down the runway'], ['left', 'From the left'], ['right', 'From the right']];
  const ASSIST = [['easy', 'Easy'], ['realistic', 'Realistic']];
  const FACTS = { primer: ['High wing, one engine', 'Gentle and forgiving', 'Rotate 55 kt'], tussock: ['Big tyres, tailwheel', 'Very short strips', 'Rotate 40 kt'], isobar: ['Two jets, 64 tonnes', 'Merrin only', 'Rotate 140 kt'] };
  function options(p) {
    const o = { mode: 'free', craft: p.craft, field: p.field, start: p.start, time: p.time, weather: p.weather, assist: p.assist };
    if (p.runway) o.runway = p.runway;
    if (p.wind !== 'wx') {
      const e = p.runway ? CW.end(p.field, p.runway) : CW.FIELDS[p.field].ends[0], d = Math.round(CW.deg(e.hdg));
      o.wind = p.wind === 'calm' ? { dir: d, kt: 0 } : { dir: (d + (p.wind === 'left' ? -70 : p.wind === 'right' ? 70 : 0) + 360) % 360, kt: 10 };
    }
    return o;
  }
  function fresh() {
    const l = CW.save.last || {}, has = (list, v, d) => list.some(q => q[0] === v) ? v : d;
    return { craft: CW.SPEC[l.craft] ? l.craft : 'primer', field: CW.FIELDS[l.field] ? l.field : 'alder', runway: typeof l.runway === 'string' ? l.runway : '', start: has(START, l.start, 'runway'), time: has(TIMES, l.time, 'day'), weather: has(WX, l.weather, 'scattered'), wind: has(WIND, l.wind, 'wx'), assist: CW.S.assist };
  }
  function preview() { clearTimeout(previewT); previewT = setTimeout(() => { if (M.cur === 'free') CW.app.preview({ craft: pick.craft, field: pick.field, weather: pick.weather, time: pick.time }).catch(() => 0); }, 250); }
  function choose(k, v) {
    pick[k] = v;
    if (k === 'field') pick.runway = '';
    if (k === 'craft' && v === 'isobar') { pick.field = 'merrin'; pick.runway = ''; }
    if (k === 'field' && v !== 'merrin' && pick.craft === 'isobar') pick.craft = 'primer';
    if (k === 'assist') CW.set('assist', v);
    if (k === 'craft' || k === 'field' || k === 'weather' || k === 'time') preview();
    redraw();
  }
  const chip = (label, sel, on, key) => btn(label, on, 'chipb' + (sel ? ' sel' : ''), { 'aria-pressed': String(sel), 'data-k': key });
  const row = (label, ...kids) => h('div', { class: 'row' }, h('span', { class: 'lab', text: T(label) }), h('div', { class: 'seg', role: 'group', 'aria-label': T(label) }, ...kids));
  const seg = (label, key, list) => row(label, ...list.map(([v, n]) => chip(T(n), pick[key] === v, () => choose(key, v), key + '-' + v)));
  function craftRow(id) {
    const s = CW.SPEC[id];
    // each side view fills its box (at true relative size the small two were specks); the span is written under it
    let c = side[id];
    if (!c) {
      c = side[id] = document.createElement('canvas'); c.width = 300; c.height = 90; c.className = 'side';
      const w = Math.round(40 * 292 / (s.tailZ - s.noseZ)); c.getContext('2d').drawImage(CW.Planes.side(id, w, 90), (300 - w) / 2, 0);
    }
    return h('button', { type: 'button', class: 'craft' + (pick.craft === id ? ' sel' : ''), 'aria-pressed': String(pick.craft === id), 'data-k': 'craft-' + id, on: () => choose('craft', id) },
      h('span', { class: 'pic' }, c, h('small', { text: T('{n} m span', { n: CW.num(s.span, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) }) })), h('span', { class: 'what' }, h('b', { text: s.name }), h('small', { text: FACTS[id].map(f => T(f)).join(' · ') })));
  }

  // ---------------------------------------------------------------- the charts: the coast and the four fields
  const font = (x, px) => { x.font = '700 ' + px + 'px B612,Verdana,sans-serif'; };
  function sizeChart(c) {
    const box = c.parentElement.getBoundingClientRect(), n = Math.max(180, Math.floor(Math.min(box.width, box.height))), r = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = n * r; c.style.width = c.style.height = n + 'px';
    const x = c.getContext('2d'), N = n * r, chartImg = CW.World.mapImage();
    const m = chartImg.width / CW.LAND.size, at = (CW.LAND.size - SPAN) / 2 * m;
    x.fillStyle = CW.COL.water; x.fillRect(0, 0, N, N); x.drawImage(chartImg, at, at, SPAN * m, SPAN * m, 0, 0, N, N);
    return { x, N, r, px: v => (v + SPAN / 2) * N / SPAN };
  }
  function fieldSymbol(g, id, sel, label) {
    const { x, N, r, px } = g, f = CW.FIELDS[id], cx = px(f.x), cz = px(f.z), R = 12 * r;
    x.lineWidth = (sel ? 4 : 2) * r; x.strokeStyle = sel ? CW.COL.magenta : CW.COL.ink; x.fillStyle = CW.COL.paper; x.beginPath(); x.arc(cx, cz, R, 0, CW.TAU); x.fill(); x.stroke();
    x.lineWidth = 4 * r; x.beginPath(); x.moveTo(cx - f.dir.x * R * 0.7, cz - f.dir.z * R * 0.7); x.lineTo(cx + f.dir.x * R * 0.7, cz + f.dir.z * R * 0.7); x.stroke();
    font(x, 13 * r); x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = x.measureText(label).width + 8 * r, tx = CW.clamp(cx, w / 2, N - w / 2), tz = cz + (id === 'gannet' ? -R - 11 * r : R + 11 * r);
    x.fillStyle = CW.COL.paper; x.fillRect(tx - w / 2, tz - 9 * r, w, 18 * r); x.fillStyle = sel ? CW.COL.magenta : CW.COL.ink; x.fillText(label, tx, tz + r);
  }
  function drawChart() {
    if (!chart || !chart.isConnected || !chart.parentElement.offsetWidth) return;
    const g = sizeChart(chart), { x, r } = g;
    for (const id of CW.FIELD_IDS) fieldSymbol(g, id, pick.field === id, CW.FIELDS[id].short + (pick.field === id && pick.runway ? ' ' + pick.runway : ''));
    // the wind: an arrow the way it blows
    const o = options(pick), from = o.wind ? o.wind.dir * DEG : CW.wx.from, kt = o.wind ? o.wind.kt : Math.round(CW.WEATHER[pick.weather].wind / KT);
    x.fillStyle = CW.COL.paper; x.fillRect(6 * r, 6 * r, 60 * r, 76 * r);
    x.save(); x.translate(36 * r, 34 * r); x.rotate(from); x.strokeStyle = CW.COL.ink; x.lineWidth = 3 * r; x.beginPath(); x.moveTo(0, -20 * r); x.lineTo(0, 20 * r); x.moveTo(-8 * r, 10 * r); x.lineTo(0, 20 * r); x.lineTo(8 * r, 10 * r); x.stroke(); x.restore();
    x.fillStyle = CW.COL.ink; font(x, 13 * r); x.fillText(kt + ' kt', 36 * r, 69 * r);
  }
  function chartClick(e) {
    const b = chart.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width - 0.5) * SPAN, z = ((e.clientY - b.top) / b.height - 0.5) * SPAN;
    let best = null, bd = SPAN * 0.09; for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id], d = Math.hypot(x - f.x, z - f.z); if (d < bd) { bd = d; best = id; } }
    if (best) choose('field', best);
  }

  // ---------------------------------------------------------------- the screens
  const SCREENS = {
    title() {
      const s = sheet('title'), b = body(s), n = done();
      b.append(h('h1', { text: CW.NAME }), h('p', { class: 'tag', text: T('Learn to fly. Then learn to land.') }));
      const item = (go, name, note, on, first) => h('button', { type: 'button', class: 'menurow' + (first ? ' main' : ''), 'data-go': go, 'data-k': go, 'data-first': first, on }, svg(SYM[go]), h('span', null, h('b', { text: name }), h('small', { text: note })));
      b.append(h('nav', { class: 'menu' },
        item('fly', T('Fly now'), T('Take off from Alder Green. We coach you.'), () => fly({ mode: 'free', craft: 'primer', field: 'alder', start: 'runway', time: 'day', weather: 'scattered', assist: 'easy' }), true),
        item('school', T('Flight school'), T('{n} of {m} lessons passed', { n, m: CW.LESSONS.length }), () => M.show('school')),
        item('challenges', T('Challenges'), T('Six scored flights'), () => M.show('challenges')),
        item('free', T('Free flight'), T('Any aircraft, field and weather'), () => { pick = fresh(); M.show('free'); preview(); })));
      b.append(h('footer', { class: 'foot' }, btn(T('Settings'), () => M.show('settings'), '', { 'data-go': 'settings', 'data-k': 'settings' }), btn(T('Logbook'), () => M.show('logbook'), '', { 'data-go': 'logbook', 'data-k': 'logbook' }), langRow()));
    },
    free() {
      if (!pick) pick = fresh();
      const s = sheet('free', T('Free flight'), { cls: 'wide' }), b = body(s);
      chart = h('canvas', { class: 'chart', role: 'img', 'aria-label': T('Chart of the coast') }); chart.addEventListener('click', chartClick);
      const f = CW.FIELDS[pick.field];
      const tabs = h('div', { class: 'tabs', role: 'tablist' }, ...[['aircraft', 'Aircraft'], ['place', 'Place'], ['weather', 'Weather']].map(([v, n]) => btn(T(n), () => { tab = v; redraw(); }, 'chipb' + (tab === v ? ' sel' : ''), { role: 'tab', 'aria-selected': String(tab === v), 'data-k': 'tab-' + v })));
      const form = h('div', { class: 'form', 'data-tab': tab },
        h('div', { class: 'grp aircraft' }, ...CW.CRAFT_IDS.map(craftRow), seg('Help', 'assist', ASSIST)),
        h('div', { class: 'grp place' },
          row('Field', ...CW.FIELD_IDS.map(id => chip(CW.FIELDS[id].short, pick.field === id, () => choose('field', id), 'field-' + id))),
          row('Runway', chip(T('Into the wind'), !pick.runway, () => choose('runway', ''), 'runway-'), ...f.ends.filter(e => !e.oneWay).map(e => chip(e.id, pick.runway === e.id, () => choose('runway', e.id), 'runway-' + e.id))),
          seg('Start', 'start', START)),
        h('div', { class: 'grp weather' }, seg('Time', 'time', TIMES), seg('Weather', 'weather', WX), seg('Wind', 'wind', WIND)));
      b.append(h('div', { class: 'chartbox' }, chart), h('div', { class: 'formbox' }, tabs, form));
      s.append(h('div', { class: 'flybar' }, h('span', { class: 'flysum', text: CW.SPEC[pick.craft].name + ' · ' + f.name }), btn(T('Fly'), () => { CW.save.last = Object.assign({}, pick); CW.persist(); fly(options(pick)); }, 'primary', { 'data-first': true, 'data-k': 'fly' })));
      drawChart();
    },
    school() {
      const s = sheet('school', T('Flight school'), { cls: 'narrow' }), b = body(s), next = CW.LESSONS.find(l => !(CW.save.school[l.id] || {}).done) || CW.LESSONS[0];
      b.append(h('p', { class: 'note', text: T('Eight short lessons. Each one tells you what to do, step by step.') }));
      b.append(h('ol', { class: 'route' }, ...CW.LESSONS.map((l, i) => { const r = CW.save.school[l.id] || {}; return h('li', { class: (r.done ? 'passed' : '') + (l === next ? ' next' : '') }, h('button', { type: 'button', 'data-first': l === next, 'data-k': l.id, on: () => M.show('brief', { mode: 'lesson', id: l.id }) },
        h('i', { text: r.done ? '✓' : String(i + 1) }), h('span', null, h('b', { text: T(l.name) }), h('small', { text: T(l.blurb) })), r.done ? stars(r.stars) : l === next ? h('em', { text: T('Next') }) : null)); })));
    },
    challenges() {
      const s = sheet('challenges', T('Challenges'), { cls: 'narrow' }), b = body(s);
      b.append(h('ul', { class: 'list' }, ...CW.CHALLENGES.map(c => { const r = CW.save.chal[c.id] || {}, o = c.options; return h('li', null, h('button', { type: 'button', 'data-k': c.id, on: () => M.show('brief', { mode: 'challenge', id: c.id }) },
        h('span', null, h('b', { text: T(c.name) }), h('small', { text: CW.SPEC[c.craft].short + ' · ' + T(cap(o.time)) + ' · ' + T(CW.WEATHER[o.weather].name) })),
        h('span', { class: 'best' }, stars(r.stars), h('small', { text: r.best ? T('Best {n}', { n: r.best }) : T('Not flown') })))); })));
    },
    brief(d) {
      const def = CW.flights.find(d.mode, d.id), o = def.options, r = (d.mode === 'lesson' ? CW.save.school : CW.save.chal)[d.id] || {};
      const s = sheet('brief', T(def.name), { cls: 'narrow' }), b = body(s), w = o.wind || { dir: 0, kt: 0 };
      b.append(h('p', { class: 'lead', text: T(def.blurb) }));
      b.append(fact(T('Aircraft'), CW.SPEC[def.craft].name), fact(T('Field'), CW.FIELDS[o.field].name + (o.runway ? ' · ' + o.runway : '')), fact(T('Sky'), T(cap(o.time)) + ' · ' + T(CW.WEATHER[o.weather].name)), fact(T('Wind'), T('from {d} at {s} kt', { d: String(w.dir).padStart(3, '0'), s: w.kt }) + (w.gust ? ' ' + T('gusts {g}', { g: w.kt + w.gust }) : '')), fact(T('Help'), T(CW.S.assist === 'easy' ? 'Easy' : 'Realistic')));
      if (r.best) b.append(fact(T('Your best'), r.best + ' · ' + (r.grade || '')));
      b.append(h('p', { class: 'note', text: T('The card at the top left always shows your next step and its keys.') }));
      s.append(h('div', { class: 'flybar' }, h('span'), btn(T('Fly'), () => fly({ mode: d.mode, id: d.id }), 'primary', { 'data-first': true, 'data-k': 'fly' })));
    },
    settings() {
      const s = sheet('settings', T('Settings'), { cls: 'narrow' }), b = body(s), S = CW.S;
      const pickRow = (label, key, list) => row(label, ...list.map(([v, n]) => chip(T(n), S[key] === v, () => { CW.set(key, v); redraw(); }, key + '-' + v)));
      const slide = (label, key, min, max, stp) => { const i = h('input', { type: 'range', min, max, step: stp, 'aria-label': T(label), 'data-k': key }), v = h('b'); i.value = S[key]; const say = () => { v.textContent = key === 'fov' ? Math.round(S[key]) + '°' : Math.round(S[key] * 100) + '%'; }; say(); i.addEventListener('input', () => { CW.set(key, +i.value); say(); }); return h('label', { class: 'row slide' }, h('span', { class: 'lab', text: T(label) }), i, v); };
      const onoff = (label, key) => pickRow(label, key, [[false, 'Off'], [true, 'On']]);
      b.append(h('h3', { text: T('Flying') }), pickRow('Help', 'assist', ASSIST), pickRow('First view', 'view', [['cockpit', 'Cockpit'], ['chase', 'Chase']]), pickRow('Readouts', 'hud', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']]), onoff('Mouse flies', 'mouseFly'), onoff('Invert up and down', 'invert'), slide('Stick feel', 'sens', 0.3, 2.5, 0.1), slide('Look speed', 'lookSens', 0.3, 2.5, 0.1),
        h('h3', { text: T('Picture') }), pickRow('Graphics', 'quality', [[0, 'Low'], [1, 'Medium'], [2, 'High']]), h('p', { class: 'note', text: T('Sharpness changes now. Shadows and clouds change the next time you open the game.') }), slide('Brightness', 'bright', 0.7, 1.4, 0.05), slide('Field of view', 'fov', 45, 80, 1), onoff('No camera shake', 'calm'),
        h('h3', { text: T('Sound') }), onoff('Mute', 'mute'), slide('Volume', 'vol', 0, 1, 0.05), slide('Engine volume', 'engineVol', 0, 1, 0.05),
        h('h3', { text: T('Language') }), langRow(),
        h('h3', { text: T('More') }), btn(T('Controls'), () => M.show('controls'), '', { 'data-k': 'controls' }),
        btn(T(confirmReset ? 'Press again to erase progress' : 'Erase progress'), () => { if (confirmReset) { CW.resetSave(false); confirmReset = false; } else confirmReset = true; redraw(); }, 'danger', { 'data-k': 'erase' }));
    },
    controls() {
      const s = sheet('controls', T('Controls'), { cls: 'narrow' }), b = body(s), binds = CW.input.binds;
      b.append(h('div', { 'data-pad-list': true, hidden: true }));
      if (CW.input.pad && CW.input.pad.list) setTimeout(() => CW.input.pad.list(), 0);
      if (binds) b.append(btn(T('Change keys'), () => binds.open({ onClose: redraw }), 'primary', { 'data-first': true, 'data-k': 'change' }));
      b.append(h('p', { class: 'note', text: T(CW.isTouch ? 'Left thumb: stick. Right slider: power. Drag anywhere else to look.' : 'Drag with the mouse to look round. A controller works too.') }));
      if (!CW.isTouch) b.append(h('dl', { class: 'keys' }, ...CW.ACTIONS.flatMap(a => [h('dt', { text: T(a.label) }), h('dd', null, h('kbd', { text: CW.hud.key(a.id) }))])));
    },
    logbook() {
      const s = sheet('logbook', T('Logbook'), { cls: 'narrow' }), b = body(s), l = CW.save.log;
      b.append(fact(T('Flights'), String(l.flights)), fact(T('Landings'), String(l.landings)), fact(T('Hours flown'), l.hours.toFixed(1)), fact(T('Best landing'), l.best ? l.best + ' / 100' : '—'), fact(T('Lessons passed'), done() + ' / ' + CW.LESSONS.length), fact(T('Challenge stars'), CW.CHALLENGES.reduce((n, c) => n + ((CW.save.chal[c.id] || {}).stars || 0), 0) + ' / ' + CW.CHALLENGES.length * 3));
    },
    pause() {
      const s = sheet('pause', T('Paused'), { cls: 'side', noBack: true }), b = body(s), sim = CW.sim, ph = CW.flights.phase();
      if (ph) b.append(h('p', { class: 'note', text: T(ph.text) }));
      b.append(btn(T('Resume'), () => CW.app.resume(), 'primary', { 'data-first': true, 'data-k': 'resume' }),
        btn(T('Restart'), () => CW.app.restart(), '', { 'data-k': 'restart' }),
        btn(T('Change view'), () => { const i = (CW.VIEWS.indexOf(sim.view) + 1) % CW.VIEWS.length; CW.app.resume(); CW.emit('action', { id: 'view' + (i + 1) }); }, '', { 'data-k': 'view' }),
        btn(T('Map'), () => M.show('map'), '', { 'data-k': 'map' }),
        btn(T('Controls'), () => M.show('controls'), '', { 'data-k': 'controls' }),
        btn(T('Settings'), () => M.show('settings'), '', { 'data-go': 'settings', 'data-k': 'settings' }),
        btn(T('Leave'), () => leave('title'), '', { 'data-k': 'leave' }));
    },
    map() {
      const s = sheet('map', T('Chart'), { cls: 'wide map' }), b = body(s), c = h('canvas', { class: 'chart', role: 'img', 'aria-label': T('Chart of the coast') }), sim = CW.sim;
      b.append(h('div', { class: 'chartbox' }, c));
      const info = h('p', { class: 'note mapinfo' }); s.append(info);
      const g = sizeChart(c), { x, r, px } = g;
      for (const id of CW.FIELD_IDS) fieldSymbol(g, id, !!sim.tuned && sim.tuned.field === id, CW.FIELDS[id].short);
      if (sim.craft) {
        const P = sim.craft.pos, e = sim.tuned;
        if (e) { x.strokeStyle = CW.COL.magenta; x.lineWidth = 3 * r; x.setLineDash([10 * r, 6 * r]); x.beginPath(); x.moveTo(px(P.x), px(P.z)); x.lineTo(px(e.x), px(e.z)); x.stroke(); x.setLineDash([]); info.textContent = T('Landing guide: {r}', { r: CW.FIELDS[e.field].name + ' ' + e.id }) + ' · ' + (Math.hypot(P.x - e.x, P.z - e.z) / CW.NM).toFixed(1) + ' NM'; }
        x.save(); x.translate(px(P.x), px(P.z)); x.rotate(sim.craft.out.hdg); x.fillStyle = CW.COL.magenta; x.strokeStyle = CW.COL.paper; x.lineWidth = 2 * r; x.beginPath(); x.moveTo(0, -12 * r); x.lineTo(8 * r, 9 * r); x.lineTo(0, 4 * r); x.lineTo(-8 * r, 9 * r); x.closePath(); x.stroke(); x.fill(); x.restore();
      }
    },
    report(r) {
      const s = sheet('report', null, { cls: 'report' }), b = body(s), l = r.landing, def = r.id ? CW.flights.find(r.mode, r.id) : null;
      const result = r.passed ? T('Passed') : T('Not yet'), head = r.crashed ? T('What happened') : l ? T(l.word) : def ? result : T('Flight over');
      const over = def ? T(def.name) + (l && !r.crashed ? ' · ' + result : '') : null;
      b.append(h('div', { class: 'verdict ' + (r.passed ? 'ok' : 'no') }, h('div', null, over ? h('small', { text: over }) : null, h('h2', { text: head })), h('div', { class: 'grade' }, h('b', { text: r.crashed ? '✕' : r.grade }), def && r.passed ? stars(r.stars) : null)));
      if (r.advice) b.append(h('p', { class: 'advice', text: T(r.advice) }));
      if (l && !r.crashed) { const c = h('canvas', { class: 'strip-pic', role: 'img', 'aria-label': T('Where you touched down') }); b.append(c); drawStrip(c, l); }
      if (r.lines.length) b.append(h('table', null, h('tbody', null, ...r.lines.map(q => h('tr', { class: q.ok ? 'ok' : 'no' }, h('th', { text: T(q.label) }), h('td', { class: 'v', text: q.value }), h('td', { class: 'lim', text: q.limit ? limit(q.limit) : '' }), h('td', { class: 'mk', text: !q.limit ? '' : q.ok ? '✓' : '✕', 'aria-label': q.limit ? T(q.ok ? 'within limits' : 'outside limits') : null }))))));
      const i = r.mode === 'lesson' ? CW.LESSONS.findIndex(q => q.id === r.id) : -1, nxt = i >= 0 ? CW.LESSONS[i + 1] : null;
      s.append(h('div', { class: 'flybar' }, btn(T('Fly again'), () => CW.app.restart(), r.passed ? '' : 'primary', { 'data-first': !r.passed, 'data-k': 'again' }),
        btn(T(r.passed && nxt ? 'Next lesson' : 'Continue'), () => { if (r.mode === 'lesson') { leave('school'); if (r.passed && nxt) M.show('brief', { mode: 'lesson', id: nxt.id }); } else leave(r.mode === 'challenge' ? 'challenges' : 'title'); }, r.passed ? 'primary' : '', { 'data-first': r.passed, 'data-k': 'continue' })));
    }
  };
  // "under 300 fpm" and friends: the words are translated, the figure and unit are not
  function limit(t) {
    let m;
    if ((m = /^under (.+)$/.exec(t))) return T('under {v}', { v: m[1] });
    if ((m = /^within (.+)$/.exec(t))) return T('within {v}', { v: m[1] });
    if ((m = /^about (.+) or less$/.exec(t))) return T('about {v} or less', { v: m[1] });
    return T(t);
  }
  // the runway from above: the aim mark, where the wheels met it and how far the roll went
  function drawStrip(c, l) {
    const W = 720, H = 140, x = c.getContext('2d'), L = l.len, pad = 30; c.width = W; c.height = H;
    const px = a => pad + CW.clamp(a / L * (W - 2 * pad), -pad / 2, W - 2 * pad + pad / 2), py = v => 56 + CW.clamp(v / (l.wid / 2) * 36, -52, 52);
    x.fillStyle = CW.COL.paper2; x.fillRect(0, 0, W, H); x.fillStyle = CW.COL.ink; x.fillRect(pad, 20, W - 2 * pad, 72);
    x.fillStyle = CW.COL.paper; for (let a = pad + 40; a < W - pad - 30; a += 44) x.fillRect(a, 55, 24, 2);
    for (let i = 0; i < 3; i++) { x.fillRect(pad + 6, 30 + i * 8, 22, 4); x.fillRect(pad + 6, 62 + i * 8, 22, 4); }
    // the target: 60 m either side of the aim point
    x.globalAlpha = 0.5; x.fillStyle = CW.COL.good; x.fillRect(px(l.aim - 60), 22, px(l.aim + 60) - px(l.aim - 60), 68); x.globalAlpha = 1;
    x.fillStyle = CW.COL.paper; x.fillRect(px(l.aim) - 12, 34, 24, 11); x.fillRect(px(l.aim) - 12, 67, 24, 11);
    const tx = px(l.along), ty = py(l.centre);
    x.strokeStyle = CW.COL.magenta; x.lineWidth = 6; x.beginPath(); x.moveTo(tx, ty); x.lineTo(px(l.along + l.roll), ty); x.stroke();
    x.fillStyle = CW.COL.magenta; x.strokeStyle = CW.COL.paper; x.lineWidth = 4; x.beginPath(); x.arc(tx, ty, 11, 0, CW.TAU); x.fill(); x.stroke();
    x.fillStyle = CW.COL.ink; font(x, 24); x.textAlign = 'left'; x.fillText(l.end, pad, 126); x.textAlign = 'center'; x.fillText(T('aim'), px(l.aim), 126); x.textAlign = 'right'; x.fillText(Math.round(L) + ' m', W - pad, 126);
  }
})();
