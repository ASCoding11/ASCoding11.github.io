/*
 * Full Paddock: every screen outside the car, laid out like a printed race programme. Built from data, one screen at a
 * time, into <main id="menu">. English here; the Spanish is in es.js.
 */
(function () {
  'use strict';
  const Game = window.Game; if (!Game) return; const FP = window.FP, Snd = window.Snd, { save, store, X, fmt, ord, KB } = Game, $ = (id) => document.getElementById(id), LG = window.BackRoomLang, M = $('menu');
  const h = (tag, a, ...kids) => { const e = document.createElement(tag); for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k === 'on') e.addEventListener('click', (ev) => { Snd.start(); Snd.ui(); v(ev); }); else if (k === 'html') e.innerHTML = v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } if (tag === 'button' && !e.hasAttribute('type')) e.type = 'button'; put(e, kids); return e; }, put = (e, ...kids) => { for (const q of kids.flat(4)) if (q != null && q !== false) e.append(q); }, fill = (e, ...kids) => { e.replaceChildren(); put(e, kids); };
  const num = (n) => LG && LG.num ? LG.num(Math.round(n)) : Math.round(n).toLocaleString('en-US'), cr = (n) => 'Cr ' + num(n), noT = (e) => { e.setAttribute('data-noi18n', ''); return e; }, tall = () => innerWidth < innerHeight;
  const plain = (s) => noT(h('span', {}, s));
  let cur = '', back = null, dlg = null; const FOC = { preventScroll: true, focusVisible: false };
  function show(name, el, o) { o = o || {}; closeDlg(); M.replaceChildren(el); el.id = el.id || name; el.classList.add('scr'); cur = name; back = o.back || null; document.body.classList.toggle('inmenu', true); const f = el.querySelector('[data-f]') || el.querySelector('.cta,button'); if (f && Game.dev !== 'touch') f.focus(FOC); el.scrollTop = 0; }
  const hideMenu = () => { closeDlg(); M.replaceChildren(); cur = ''; back = null; document.body.classList.remove('inmenu'); };
  function sheet(title, kids, onBack) { closeDlg(true); dlg = h('div', { class: 'scr over', role: 'dialog', 'aria-label': title }, h('div', { class: 'sheet' }, h('h2', {}, title), kids)); dlg.back = onBack || closeDlg; M.append(dlg); const f = dlg.querySelector('button'); if (f && Game.dev !== 'touch') f.focus(FOC); return dlg; }
  function closeDlg() { if (dlg) { dlg.remove(); dlg = null; } }
  const top = (title, onBack, extra) => h('div', { class: 'top' }, h('button', { class: 'back', on: onBack }, 'Back'), h('h2', {}, title), extra);
  const seg = (vals, get, set) => { const w = h('div', { class: 'seg' }); const draw = () => w.replaceChildren(...vals.map(([v, n, off]) => h('button', { 'aria-pressed': String(get() === v), disabled: !!off, on: () => { set(v); draw(); } }, n))); draw(); w.redraw = draw; return w; };
  const opt = (label, ...kids) => h('div', { class: 'opt' }, h('div', { class: 'l' }, label), h('div', {}, kids)), medal = (m) => h('i', { class: 'medal m' + (m || 0), title: ['No medal', 'Bronze', 'Silver', 'Gold'][m || 0] });

  /* ---------- little drawings of the circuits ---------- */
  const NS = 'http://www.w3.org/2000/svg', MAPS = {};
  function mapOf(id) { if (!MAPS[id]) { const t = FP.track(id); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < t.n; i++) { x0 = Math.min(x0, t.px[i]); x1 = Math.max(x1, t.px[i]); z0 = Math.min(z0, t.pz[i]); z1 = Math.max(z1, t.pz[i]); } const w = x1 - x0, d = z1 - z0, k = Math.min(280 / w, 150 / d), f = (x, z) => [(160 - (x - (x0 + x1) / 2) * k).toFixed(1), (85 - (z - (z0 + z1) / 2) * k).toFixed(1)]; let p = ''; for (let i = 0; i < t.n; i += 4) p += (i ? 'L' : 'M') + f(t.px[i], t.pz[i]).join(' '); const q = Math.min(t.n - 1, 5); MAPS[id] = [p + 'Z', `M${f(t.px[0], t.pz[0]).join(' ')}L${f(t.px[q], t.pz[q]).join(' ')}`]; }
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 320 170'); s.setAttribute('class', 'map'); s.setAttribute('aria-hidden', 'true'); MAPS[id].forEach((d, i) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (i) p.setAttribute('class', 'st'); s.append(p); }); return s; }
  const km = (id) => (FP.track(id).L / 1000).toFixed(1) + ' km', carName = (id) => FP.fullName(FP.carOf(id)), mine = () => Object.assign({ id: save.car }, save.own[save.car]);
  const specBox = (id, tune) => { const s = FP.spec(id, tune), c = FP.carOf(id); return h('div', { class: 'spec' }, [[FP.rating(id, tune), 'Rating'], [num(s.P / 745.7), 'hp'], [num(s.m), 'kg'], [{ FF: 'Front', FR: 'Rear', MR: 'Rear', RR: 'Rear', AW: 'All four' }[c.dt], 'Driven wheels'], [FP.TYRES[s.tyre].n, 'Tyres']].map(([a, b]) => h('div', {}, h('b', {}, String(a)), b))); };

  /* ---------- home ---------- */
  function home() {
    Game.unload(); hideMenu(); const c = mine(); Game.shift = tall() ? [0, 0.17] : [0.17, -0.02]; Game.studio(c.id, c.paint); const first = !save.learned, wins = save.st.wins;
    const item = (t, d, e, f, go) => h('li', {}, h('button', { on: f, class: go ? 'go' : null, 'data-f': go }, h('b', {}, t), e != null && h('em', {}, e), h('span', {}, d)));
    show('home', h('section', {}, h('h1', { html: 'Full<br>Paddock', 'data-noi18n': '' }), h('ul', { class: 'toc' },
      first && item('First drive', 'Two minutes that teach you the pedals, the line and the brakes', null, learn, true),
      item('Quick race', 'Any car, any circuit, up to seven rivals', wins ? X(wins === 1 ? '{n} win' : '{n} wins', { n: wins }) : null, () => setup('race'), !first),
      item('Time trial', 'You against the clock, then against your own ghost', null, () => setup('trial')),
      item('Cars', 'All of them, up close', String(FP.CARS.length), () => cars({ all: true, back: home, pick: null }))),
      h('div', { class: 'foot' }, h('button', { on: () => settings() }, 'Settings'), h('button', { on: () => controls() }, 'Controls'), !first && h('button', { on: learn }, 'First drive'), h('a', { href: '/e63334287a3deaa3/' }, 'Back Room'), h('span', { 'data-lang-toggle': '' })),
      h('div', { id: 'homeCar' }, h('h2', {}, noT(h('span', {}, carName(c.id)))), h('p', {}, FP.CLASSES.find((k) => k.id === FP.carOf(c.id).c).n))));
    if (LG && LG.apply) LG.apply(M);
  }

  /* ---------- choosing a race ---------- */
  const DEF = { track: 'larkfield', car: 'pimr', laps: 3, n: 7, how: 'mix', level: 1, tod: '', wet: 0 }; const ch = Object.assign({}, DEF, save.last); if (!FP.hasCar(ch.car)) ch.car = 'pimr'; if (!FP.TRACKS.some((t) => t.id === ch.track)) ch.track = 'larkfield';
  const paintOf = (id) => (ch.paints && ch.paints[id]) || (save.own[id] && save.own[id].paint) || FP.carOf(id).paint, tuneOf = () => ({}), keep = () => { save.last = Object.assign({}, ch); store(); };
  function setup(mode) {
    Game.unload(); hideMenu(); const race = mode === 'race', times = () => FP.medalTimes(ch.car, tuneOf(), ch.track, 1); let list, right;
    const key = (id) => id + '|' + ch.car, tr = () => list.replaceChildren(...FP.TRACKS.map((t) => { const b = save.best[key(t.id)]; return h('button', { class: 'trk', 'aria-pressed': String(ch.track === t.id), on: () => { ch.track = t.id; ch.tod = ''; keep(); tr(); side(); } }, mapOf(t.id), !race && medal(b && b.m), noT(h('b', {}, t.n)), h('span', {}, X(t.where) + ' · ' + km(t.id))); }));
    const side = () => { const t = FP.TRACKS.find((q) => q.id === ch.track), c = FP.carOf(ch.car), b = save.best[key(t.id)], md = times(), wetOK = !t.oval, set = (k) => (v) => { ch[k] = v; keep(); }, get = (k) => () => ch[k]; if (!wetOK) ch.wet = 0;
      fill(right, h('p', { class: 'note', style: 'margin-top:0' }, t.about), h('button', { class: 'pick', on: () => cars({ all: true, sel: ch.car, back: () => setup(mode), pick: (id, paint) => { ch.car = id; ch.paints = Object.assign({}, ch.paints, { [id]: paint }); keep(); setup(mode); } }) }, h('span', {}, noT(h('b', {}, carName(ch.car))), h('span', { class: 'dim' }, X('Rating {n}', { n: FP.rating(ch.car, tuneOf()) }))), h('u', {}, 'Change')),
        race && opt('Laps', seg([1, 2, 3, 5, 8, 12].map((n) => [n, String(n)]), get('laps'), set('laps'))), race && opt('Rivals', seg([1, 3, 5, 7].map((n) => [n, String(n)]), get('n'), set('n'))), race && opt('Their cars', seg([['mix', 'As quick as mine'], ['class', 'Same class'], ['same', 'Same car']], get('how'), set('how'))), race && opt('Their pace', seg(FP.LEVELS.map((l, i) => [i, l.n]), get('level'), set('level'))),
        opt('Light', seg([['', 'Usual'], ['morning', 'Morning'], ['day', 'Midday'], ['evening', 'Evening'], ['night', 'Night']], get('tod'), set('tod'))), opt('Weather', seg([[0, 'Dry'], [0.5, 'Damp', !wetOK], [1, 'Rain', !wetOK]], get('wet'), set('wet'))),
        !race && h('div', { class: 'opt', style: 'grid-template-columns:1fr' }, h('div', { class: 'row', style: 'gap:18px;font-weight:600' }, [3, 2, 1].map((m) => h('span', {}, medal(m), ' ', plain(fmt(md[m - 1]))))), h('div', {}, b ? X('Your best: {t}', { t: fmt(b.t) }) : X('No time set here in this car yet.'))),
        h('div', { class: 'acts' }, h('button', { class: 'cta', 'data-f': true, on: () => start(mode) }, race ? 'Race' : 'Drive'))); void c; };
    list = h('div', { class: 'tracks' }); right = h('div', {}); tr(); side(); show('setup', h('section', { class: 'page' }, top(race ? 'Quick race' : 'Time trial', home), h('div', { class: 'cols' }, list, right)), { back: home }); const f = right.querySelector('.cta'); if (Game.dev !== 'touch') f.focus(FOC);
  }
  function start(mode) { const car = { id: ch.car, tune: tuneOf(), paint: paintOf(ch.car), no: 28 }, t = FP.TRACKS.find((q) => q.id === ch.track), race = mode === 'race'; pre({ mode, track: ch.track, car, laps: ch.laps, tod: ch.tod || undefined, wet: ch.wet, rivals: race ? FP.field({ id: car.id, tune: car.tune, n: ch.n, how: ch.how, level: ch.level, seed: Date.now() }) : [], slot: race ? undefined : 0, title: t.n, goal: race ? X(ch.laps === 1 ? 'One lap against {n}. You start at the back.' : '{l} laps against {n}. You start at the back.', { l: ch.laps, n: ch.n === 1 ? X('one rival') : X('{n} rivals', { n: ch.n }) }) : X('The clock starts when you cross the line. Keep two wheels on the road, or the lap won’t count.'), from: () => setup(mode) }); }
  function learn() { pre({ mode: 'learn', track: 'larkfield', car: Object.assign({ no: 28 }, { id: 'pim', tune: {}, paint: save.own.pim ? save.own.pim.paint : '#d9e2e8' }), laps: 1, title: 'First drive', goal: X('One lap of a small circuit in a small car. Follow the arrows on the road: green means go, amber means lift, red means brake.'), from: home }); }

  /* ---------- the page before a race: where, what, and which buttons ---------- */
  const keyRows = (dev) => { const S = save.set; if (dev === 'touch') return [['Steer', 'Slide your left thumb'], S.agas ? ['Gas', 'By itself'] : ['Gas', 'Right thumb, GAS'], ['Brake', 'Right thumb, BRAKE'], !S.auto && ['Gears', '+ and −'], ['Back on the road', 'Round arrow'], ['Camera', 'Camera button']].filter(Boolean); if (dev === 'pad') return [['Steer', 'Left stick'], ['Gas', 'Right trigger'], ['Brake', 'Left trigger'], !S.auto && ['Gears', 'Shoulder buttons'], ['Camera', 'Top button'], ['Back on the road', 'Back or View']].filter(Boolean);
    const k = (id) => noT(h('kbd', {}, KB.short(id))); return [['Steer', [k('left'), ' ', k('right')]], ['Gas', k('gas')], ['Brake', k('brake')], !S.auto && ['Gears', [k('down'), ' ', k('up')]], ['Handbrake', k('hb')], ['Camera', k('cam')], ['Racing line', k('line')], ['Back on the road', k('reset')], ['Pause', 'Esc']].filter(Boolean); };
  const keyTable = (dev) => h('table', { class: 'keys' }, h('tbody', {}, keyRows(dev).map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b)))));
  let cfgNow = null, ready = false;
  async function pre(cfg) {
    cfgNow = cfg; ready = false; Game.shift = [0, 0]; const bar = h('i', {}), note = h('span', { class: 'dim' }, 'Getting the circuit ready'), btn = h('button', { class: 'cta', disabled: true, 'data-f': true, on: () => begin() }, cfg.mode === 'race' ? 'To the grid' : 'Start'), cancel = () => { Game.unload(); (cfg.from || home)(); }, c = FP.carOf(cfg.car.id);
    const info = [noT(h('b', {}, FP.fullName(c))), ' · ', { FF: 'Front-wheel drive', FR: 'Rear-wheel drive', MR: 'Engine behind you, rear-wheel drive', RR: 'Engine at the back, rear-wheel drive', AW: 'Four-wheel drive' }[c.dt]];
    show('pre', h('section', { class: 'page' }, top(cfg.title, cancel), h('div', { class: 'preB' }, h('div', {}, mapOf(cfg.track), h('p', { class: 'goal', style: 'margin-top:14px' }, cfg.goal), h('p', { class: 'dim', style: 'margin:0' }, info), cfg.extra), h('div', {}, keyTable(Game.dev))), h('div', { class: 'preF' }, h('div', {}, h('div', { class: 'ldBar' }, bar), note), btn)), { back: cancel });
    let ok = false; try { ok = await Game.load(cfg, (p) => { bar.style.transform = `scaleX(${p})`; }); } catch (e) { console.error(e); note.textContent = X('Something went wrong loading this circuit. Go back and try again.'); return; } if (!ok || cfgNow !== cfg || cur !== 'pre') return; ready = true; btn.disabled = false; note.textContent = X('Ready when you are.'); if (Game.dev !== 'touch') btn.focus(FOC);
  }
  function begin() { if (!ready) return; hideMenu(); if (cfgNow.mode === 'learn') coach(0); else $('coach').hidden = true; Game.go(); }
  const again = () => { const c = cfgNow; if (c.mode === 'race' && c.reseed) c.rivals = c.reseed(); quick(c); };
  async function quick(c) { ready = false; $('load').classList.remove('off'); $('loadT').textContent = X('Back to the start'); try { const ok = await Game.load(c, (p) => { document.querySelector('#load .ldBar i').style.transform = `scaleX(${p})`; }); ready = ok; } catch (e) { console.error(e); } $('load').classList.add('off'); if (ready) begin(); else home(); }

  /* ---------- first drive: three things, one at a time ---------- */
  const STEPS = [
    { t: { keys: 'Hold {gas} to go.', touch: 'Hold GAS to go.', pad: 'Hold the right trigger to go.' }, f: (G) => G.me.u / 14 },
    { t: { keys: 'Steer with {left} {right}. Follow the arrows on the road.', touch: 'Slide your left thumb to steer. Follow the arrows on the road.', pad: 'Steer with the left stick. Follow the arrows on the road.' }, f: (G) => (G.me.dist + 30) / 320 },
    { t: { keys: 'When the arrows turn amber, lift off. When they turn red, brake with {brake} before you turn.', touch: 'When the arrows turn amber, lift off. When they turn red, BRAKE before you turn.', pad: 'When the arrows turn amber, lift off. When they turn red, brake with the left trigger before you turn.' }, f: (G) => (G.me.dist - 260) / 620 },
    { t: { all: 'Slow in, fast out: brake in a straight line, touch the inside of the bend, then back on the gas.' }, f: (G) => (G.me.dist - 860) / 500 },
    { t: { all: 'Bring it home. Cross the line under the big sign.' }, f: (G) => (G.me.dist - 1300) / (G.t.L - 1300) }
  ];
  let stp = 0, stDev = '';
  function coach(i) { stp = i; stDev = ''; $('coach').hidden = false; }
  function coachText() { const s = STEPS[stp].t, d = Game.dev; stDev = d; const p = $('coT'); p.textContent = ''; $('coN').textContent = X('{a} of {b}', { a: stp + 1, b: STEPS.length }); X(s.all || s[d]).split(/(\{\w+\})/).forEach((q) => { const m = /^\{(\w+)\}$/.exec(q); p.append(m ? h('kbd', {}, KB.short(m[1])) : q); }); }
  Game.on.tick = (G) => { if (G.cfg.mode !== 'learn' || G.over) return; if (stDev !== Game.dev) coachText(); const v = Math.max(0, Math.min(1, STEPS[stp].f(G))); $('coB').style.width = (v * 100).toFixed(1) + '%'; if (v >= 1) { if (stp + 1 < STEPS.length) { stp++; stDev = ''; Snd.lap(false); } else if (!G.fin) { G.fin = 1; $('coach').hidden = true; save.learned = true; store(); Snd.medal(); Game.say(X('That’s a lap.'), 'big good', 2.4); G.over = 0.001; const i = G.r.cars.indexOf(G.me); G.r.ai[i] = new FP.Driver(G.me, G.t, 0.3, 5, 1); G.r.ai[i].react = 0; } } };

  /* ---------- after a race ---------- */
  let resT = 0;
  Game.on.done = (G) => { const mode = G.cfg.mode; clearInterval(resT); if (mode === 'learn') return doneLearn(G); if (mode === 'race') return doneRace(G); };
  function doneLearn(G) { hideMenu(); show('res', h('section', {}, h('div', { class: 'in' }, h('h2', {}, 'That’s a lap'), h('p', { class: 'goal' }, X('{t} from a standing start. You know the whole trick now: brake early, turn once, and get back on the gas.', { t: fmt(G.r.time) })), h('p', {}, 'The arrows, the automatic gears and the driving aids can all be switched off in Settings when you want more to do.'), h('div', { class: 'acts' }, h('button', { class: 'cta', 'data-f': true, on: () => setup('race') }, 'Try a race'), h('button', { class: 'gh', on: home }, 'Home'))))); }
  function table(G) { const r = G.r, L = G.r.laps * G.t.L, rows = r.cars.map((c) => ({ c, t: c.done || r.time + Math.max(0, L - c.dist) / Math.max(18, c.dist / Math.max(1, r.time)), out: !c.done })).sort((a, b) => (a.out - b.out) || a.t - b.t), w = rows[0].t; return h('table', { class: 'res' }, h('thead', {}, h('tr', {}, ['', 'Driver', 'Time', 'Best lap'].map((q) => h('th', {}, q)))), h('tbody', {}, rows.map((q, i) => noT(h('tr', { class: q.c.me ? 'me' : null }, h('td', {}, String(i + 1)), h('td', {}, q.c.name, h('div', { class: 'c' }, FP.fullName(q.c.s.c))), h('td', {}, i ? '+' + (q.t - w).toFixed(3) : fmt(q.t)), h('td', {}, q.c.best ? fmt(q.c.best) : '–')))))); }
  function doneRace(G) {
    const c = G.me, p = c.place, n = G.r.cars.length; if (!G.cfg.net) { save.st.races++; if (p === 1) save.st.wins++; store(); try { window.BackRoomStats && (BackRoomStats.add('races', 1), p === 1 && BackRoomStats.add('wins', 1)); } catch (e) { } }
    hideMenu(); let tb = table(G); const fast = G.r.cars.every((q) => !q.best || q.best >= c.best) && c.best, tip = p === 1 ? (ch.level < 3 && !G.cfg.ev ? X('Try the next pace up: {n}.', { n: X(FP.LEVELS[Math.min(3, ch.level + 1)].n) }) : null) : c.hits > 5 ? X('You touched other cars {n} times. A clean pass on the way out of a bend costs less.', { n: c.hits }) : X('Most of the time is in the braking. Turn in slower than feels right and get on the gas sooner.');
    show('res', h('section', {}, h('div', { class: 'in' }, h('h2', {}, p === 1 ? 'You win' : X('{n} of {m}', { n: ord(p), m: n })), h('p', { class: 'dim', style: 'margin:0 0 14px' }, X('{t}, best lap {b}', { t: fmt(c.done), b: fmt(c.best || NaN) }) + (fast ? ' · ' + X('fastest of the race') : '')), tb, tip && h('p', { class: 'note' }, tip), h('div', { class: 'acts' }, h('button', { class: 'cta', 'data-f': true, on: again }, 'Race again'), h('button', { class: 'gh', on: () => setup('race') }, 'Change race'), h('button', { class: 'gh', on: home }, 'Home')))));
    resT = setInterval(() => { if (!Game.g || cur !== 'res') return clearInterval(resT); const t2 = table(Game.g); tb.replaceWith(t2); tb = t2; if (Game.g.r.cars.every((q) => q.done)) clearInterval(resT); }, 700);
  }

  /* ---------- pause, settings, controls ---------- */
  Game.on.pause = () => pauseMenu();
  function resume() { closeDlg(); M.replaceChildren(); cur = ''; document.body.classList.remove('inmenu'); Game.resume(); }
  function pauseMenu() { const m = Game.g.cfg.mode, leave = () => { hideMenu(); Game.unload(); (cfgNow.from || home)(); }; sheet('Paused', h('div', { class: 'stack' }, h('button', { class: 'cta', on: resume }, 'Carry on'), !Game.g.cfg.net && h('button', { class: 'gh', on: again }, m === 'race' ? 'Restart race' : 'Start again'), h('button', { class: 'gh', on: () => settings(pauseMenu) }, 'Settings'), h('button', { class: 'gh', on: () => controls(pauseMenu) }, 'Controls'), h('button', { class: 'gh', on: leave }, 'Leave')), resume); }
  function settings(after) {
    const S = save.set, sv = () => { store(); }, tick = (k, t, d) => h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: !!S[k], onchange: (e) => { S[k] = e.target.checked; sv(); } }), h('span', {}, h('b', {}, t), d)), done = after || closeDlg; let q0 = S.q;
    sheet('Settings', [h('h3', { style: 'font-size:18px;margin:4px 0' }, 'Driving help'), tick('steer', 'Steering help', 'Holds the front tyres where they grip best, and catches small slides'), tick('abrk', 'Brake helper', 'Brakes for you when it is nearly too late'), tick('abs', 'Anti-lock brakes', 'Off: brake too hard and the wheels lock'), tick('tc', 'Traction control', 'Off: too much gas spins the driven wheels'), tick('esc', 'Stability control', 'Off: the car can spin'), tick('auto', 'Automatic gears', X('Off: change gear with {a} and {b}', { a: KB.short('down'), b: KB.short('up') })), tick('agas', 'Automatic gas on touch', 'The car goes by itself; you steer and brake'),
      opt('Racing line', seg([[1, 'On'], [2, 'Braking only'], [0, 'Off']], () => S.line, (v) => { S.line = v; sv(); })), opt('Speed in', seg([[false, 'km/h'], [true, 'mph']], () => S.mph, (v) => { S.mph = v; sv(); })), opt('Graphics', seg([[0, 'Low'], [1, 'Medium'], [2, 'High']], () => S.q, (v) => { S.q = v; sv(); if (!Game.g) { Game.setTier(v); if (cur === 'home') { const c = mine(); Game.studio(c.id, c.paint); } } }), Game.g && h('div', { class: 'dim', style: 'font-size:14px;margin-top:6px' }, 'Changes from the next race.')),
      opt('Sound', h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(S.mute ? 0 : S.vol), 'aria-label': 'Sound', oninput: (e) => { S.vol = +e.target.value; S.mute = S.vol === 0; Snd.set(S.vol, S.mute); sv(); } })), h('div', { class: 'acts' }, h('button', { class: 'cta', on: () => { void q0; done(); } }, 'Done'))], done);
  }
  function controls(after) { const done = after || closeDlg; sheet('Controls', [keyTable(Game.dev), h('p', { class: 'note' }, 'A gamepad works too: triggers for gas and brake, left stick to steer.'), h('div', { class: 'acts' }, h('button', { class: 'cta', on: done }, 'Done'), Game.dev !== 'touch' && h('button', { class: 'gh', on: () => KB.open() }, 'Change keys'))], done); }
  KB.onChange && KB.onChange(() => { if (dlg && dlg.getAttribute('aria-label') === 'Controls') controls(Game.g ? pauseMenu : null); });

  /* ---------- the cars, one at a time in the studio ---------- */
  function cars(o) {
    Game.unload(); let sel = o.sel || save.car, paint = paintOf(sel); const L = h('div', { id: 'carsL' }), Rr = h('div', { id: 'carsR' });
    const see = () => { Game.shift = tall() ? [0, 0.24] : [Math.min(430, innerWidth * 0.44) / innerWidth / 2, innerHeight < 480 ? 0.08 : -0.03]; Game.studio(sel, paint); };
    const side = () => { const c = FP.carOf(sel), k = FP.CLASSES.find((q) => q.id === c.c); fill(Rr, h('div', { class: 'hd' }, h('h2', {}, noT(h('span', {}, FP.fullName(c)))), h('p', {}, plain(c.y + ' · '), k.n), h('p', {}, c.about)), h('div', {}, specBox(sel, {}), h('div', { class: 'row' }, h('div', { class: 'sw' }, [...new Set([c.paint, ...FP.PAINTS])].slice(0, tall() ? 10 : 16).map((p) => h('button', { style: 'background:' + p, 'aria-label': p, 'aria-pressed': String(p === paint), on: () => { paint = p; ch.paints = Object.assign({}, ch.paints, { [sel]: p }); if (save.own[sel]) save.own[sel].paint = p; keep(); see(); side(); } })))), h('div', { class: 'row', style: 'margin-top:14px' }, h('button', { class: 'cta', 'data-f': true, on: () => { if (o.pick) o.pick(sel, paint); else { ch.car = sel; keep(); setup('race'); } } }, o.pick ? 'Take this one' : 'Race it'), h('button', { class: 'gh', on: () => Snd.blip(c.snd, c.red) }, 'Start the engine')))); };
    const list = () => { const y = L.scrollTop; fill(L, top('Cars', o.back), FP.CLASSES.map((k) => [h('div', { class: 'cls' }, k.n), FP.CARS.filter((c) => c.c === k.id).map((c) => h('button', { class: 'cr', 'aria-pressed': String(c.id === sel), on: () => { sel = c.id; paint = paintOf(sel); list(); side(); see(); } }, noT(h('b', {}, FP.fullName(c))), noT(h('em', {}, String(FP.rating(c.id)))), h('span', {}, plain(c.y + ' · ' + num(c.hp) + ' hp · '), { FF: 'Front', FR: 'Rear', MR: 'Rear, mid-engined', RR: 'Rear, engine at the back', AW: 'All four wheels' }[c.dt])))])); L.scrollTop = y; };
    list(); side(); show('cars', h('section', {}, L, Rr), { back: o.back }); see(); const s = L.querySelector('[aria-pressed=true]'); if (s) s.scrollIntoView({ block: 'center' });
  }

  Game.on.back = () => { if (dlg) { Snd.ui(); return dlg.back(); } if (back) { Snd.ui(); back(); } };
  window.Menus = { home, setup, start, cars, pre, begin, learn, h, show, sheet, closeDlg, top, seg, opt, medal, mapOf, specBox, cr, num, noT, plain, mine, hideMenu, again, table, get cur() { return cur; } };
  let was = tall(); addEventListener('resize', () => { if (was !== tall()) { was = tall(); if (cur === 'home') home(); } });
  document.querySelector('#load .ldBar').classList.add('run'); setTimeout(() => { home(); document.querySelector('#load .ldBar').classList.remove('run'); $('load').classList.add('off'); }, 60);
})();
