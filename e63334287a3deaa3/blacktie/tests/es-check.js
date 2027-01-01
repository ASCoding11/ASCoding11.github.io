/*
 * Agent 00X in Spanish: `node e63334287a3deaa3/blacktie/tests/es-check.js [part]`.
 *   words    every string a player can see has Spanish (js/es.js, locker.js) with the same {parts}: read out of the code,
 *            out of the page, and out of the game's own tables (missions, weapons, cars, guards, looks)
 *   switch   EN | ES in Settings: menus, HUD and pause turn over at once and back exactly; nothing translated is saved
 *   desktop, side, upright, small   1366 x 768, 844 x 390, 390 x 844 and 568 x 320: every menu, every mission's HUD and its longest lines, a
 *            job, the wheel, pause, results and the Locker. All of it in Spanish, nothing cut off, nothing overlapping
 * SHOTS=<folder> keeps pictures.
 */
const { ok, page, run } = require('./lib'), fs = require('fs'), path = require('path'), JS = path.join(__dirname, '../js');
// shown as they are in both languages: names, keys, units
const SAME = ['Agent', 'Agent 00X', '00X', 'Back Room', 'EN', 'ES', 'Esc', 'Tab', 'Shift', 'Mouse', 'Start', 'W A S D', 'LT', 'RT', 'LB', 'RB', 'Normal', 'No', 'Nora', 'Radio', 'Rifles', 'km/h', 'Piazza Duomo, Amalfi', 'Spider', 'English', 'Español',
  'Corsa 9', 'Bastion .44', 'Cicada SMG', 'Tern Carbine', 'Gale AR', 'Breaker Pump', 'Twinbore', 'Longreach', 'Mauler LMG', 'Thumper GL', 'Hornet RL', 'Lucciola', 'Brezza Spider', 'Porta della Marina', 'Villa Calcara', 'Language / Idioma'];
const INIT = () => {
  // everything given to lang.js, and everything asked of it
  let L; window.__dict = {}; window.__asked = {};
  Object.defineProperty(window, 'BackRoomLang', { configurable: true, get: () => L, set: v => { const add = v.add, t = v.t; v.add = d => { Object.assign(__dict, d); add(d); }; v.t = (en, a) => { __asked[en] = 1; return t(en, a); }; L = v; } });
};
const HELP = SAME => {
  const t = window.__RP__, $ = id => document.getElementById(id), rx = s => new RegExp('^' + s.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+?') + '$'), norm = s => s.replace(/\s+/g, ' ').trim();
  const vague = k => k.replace(/\{\w+\}/g, '').replace(/[^A-Za-z]/g, '').length < 3, LS = LoadScreen.es, D = Object.assign({}, LS, __dict), keys = Object.keys(D);   // (LS: the loading screen keeps its Spanish to itself)
         // ('{a} of {b}' would pass for anything)
  const pat = l => l.filter(k => /\{/.test(k) && !vague(k)).map(rx), EN = pat(keys), ES = pat(Object.values(D)), es = new Set(Object.values(D).concat(Object.values(LS)).map(norm));
  const plain = s => !/[A-Za-zÁ-ú]{2}/.test(s) || SAME.includes(s) || /^(\d+|x\d+)?\s?(m|km\/h)$/.test(s) || /^\d+ de \d+$/.test(s);
  const spanish = s => { s = norm(s); return plain(s) || es.has(s) || ES.some(r => r.test(s)) || (/ · |: /.test(s) && s.split(/ · |: /).every(q => plain(q) || es.has(q) || ES.some(r => r.test(q)))) || /^(Oro|Plata|Bronce) [\d:.]+$/.test(s); };
  const seen = e => { if (e.closest('#fps')) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } return true; };
  const texts = root => { const w = document.createTreeWalker(root, 4), out = []; for (let n; (n = w.nextNode());) if (/\S/.test(n.data) && !n.parentElement.closest('script,style')) out.push(n); return out; };
  window.E = {
    known: s => { s = norm(s); return plain(s) || s in D || EN.some(r => r.test(s)); }, texts, norm,
    left: () => [...new Set(texts(document.body).filter(n => seen(n.parentElement) && !spanish(n.data)).map(n => norm(n.data)))].concat([...document.querySelectorAll('[aria-label],[title],[placeholder],[alt]')].flatMap(e => ['aria-label', 'title', 'placeholder', 'alt'].map(a => e.getAttribute(a))).filter(s => s && !spanish(s))),
    // words wider than their box or off the screen, and HUD pieces on top of each other
    fit: name => {
      const out = [], S = document.querySelector('.screen:not([hidden])'), H = $('hud'), W = innerWidth, V = innerHeight;
      const off = (e, q) => q.left < -1 || q.right > W + 1 || q.top < -1 || q.bottom > V + 1;
      if (S) {
        if (document.documentElement.scrollWidth > W) out.push(name + ': the page is wider than the screen');
        S.querySelectorAll('button, a, h1, h1 *, h2, h3, p, b, em, small, label, select, kbd, span, .note, #pObj, #pHint, #resTitle, #resName').forEach(e => {
          const q = e.getBoundingClientRect(), c = getComputedStyle(e); if (!q.width || !q.height || !/\S/.test(e.textContent) || !seen(e)) return; const say = e.textContent.trim().slice(0, 44);
          if (c.display !== 'inline' && e.scrollWidth > e.clientWidth + 2) out.push(name + ' cut: ' + say); if (q.left < -1 || q.right > W + 1) out.push(name + ' off the side: ' + say);
          const box = e.closest('.body, .card, #missionList, .lk-info, .lk-grid'); if (!box && off(e, q)) out.push(name + ' off the screen: ' + say);
        });
        if (S.id !== 'locker') { const B = [...S.querySelectorAll('.btn, h2, .title h1, .title p')].filter(seen).map(e => [e, e.getBoundingClientRect()]).filter(b => b[1].width); B.forEach((a, i) => B.slice(i + 1).forEach(b => { if (!a[0].closest('.body') && !b[0].closest('.body') && hit(a[1], b[1])) out.push(name + ': ' + a[0].textContent.slice(0, 20) + ' over ' + b[0].textContent.slice(0, 20)); })); }
        S.querySelectorAll('select').forEach(e => { const c = document.createElement('canvas').getContext('2d'), k = getComputedStyle(e); c.font = k.font; const w = c.measureText(e.options[e.selectedIndex].text).width; if (w > e.clientWidth - 34) out.push(name + ' cut in its menu: ' + e.options[e.selectedIndex].text); });
      } else {
        const ink = e => { const r = document.createRange(); r.selectNodeContents(e); const q = r.getBoundingClientRect(); return q.width ? q : e.getBoundingClientRect(); };
        const ids = ['objective', 'clock', 'tail', 'alert', 'card', 'minimap', 'stealthTag', 'speed', 'feed', 'callout', 'prompt', 'subs', 'wName', 'wIcon', 'wAmmo', 'tWheel', 'tUse', 'tPause', 'tFire', 'tAim', 'tJump', 'tCover', 'tReload', 'tMelee', 'tThrow', 'tStealth', 'tGo', 'tStop', 'tHand'];
        const B = ids.map($).filter(e => e && seen(e)).map(e => [e, /^(objective|clock|tail|alert|card|feed|callout|subs|wName|stealthTag|prompt)$/.test(e.id) ? ink(e) : e.getBoundingClientRect()]).filter(b => b[1].width > 1 && b[1].height > 1);
        B.forEach((a, i) => { if (off(a[0], a[1])) out.push(name + ' off the screen: ' + a[0].id); B.slice(i + 1).forEach(b => { if (!a[0].contains(b[0]) && !b[0].contains(a[0]) && hit(a[1], b[1], /^t[A-Z]/.test(a[0].id) && /^t[A-Z]/.test(b[0].id) ? 6 : 1)) out.push(name + ': ' + a[0].id + ' over ' + b[0].id); }); });
        document.querySelectorAll('#touch .tb i').forEach(e => { if (seen(e) && e.getBoundingClientRect().width > e.parentElement.getBoundingClientRect().width - 3) out.push(name + ' too wide for its button: ' + e.textContent); });
      }
      return out;
    }
  };
  function hit(a, b, by) { by = by || 1; return Math.min(a.right, b.right) - Math.max(a.left, b.left) > by && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > by; }
};
const open = async (b, o) => { const p = await page(b, Object.assign({ init: `localStorage.getItem('lang:v1') || localStorage.setItem('lang:v1', '${o.lang || 'es'}'); (${INIT})()` }, o)); await p.evaluate(HELP, SAME); await p.evaluate(() => { RP._noDraw = true; }); return p; };
const shot = async (p, name) => { if (!process.env.SHOTS) return; await p.evaluate(() => { RP._noDraw = false; try { if (RP.G.paused || !RP.G.running) RP.R.draw(0.016); else window.__RP__.step(1); } finally { RP._noDraw = true; } }); await p.screenshot({ path: process.env.SHOTS + '/' + name + '.png', timeout: 120000 }); };

// every menu, mission and message at one size
async function tour(b, size, name) {
  const p = await open(b, Object.assign({ query: '&locker=1' }, size)), bad = [], left = {};
  const look = async (at, pic) => { const r = await p.evaluate(n => [E.left(), E.fit(n)], at); r[0].forEach(s => { left[s] = left[s] || at; }); bad.push(...r[1]); if (pic) await shot(p, name + '-' + at.replace(/\W+/g, '-')); };
  await p.waitForFunction(() => document.getElementById('btnLocker'), null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { RP.save.done = { villa: { done: true, best: 125, ghost: true }, piazza: { done: true, best: 300 }, 'job-sprint': { done: true, best: 39 }, 'job-hold': { done: true, best: 9 }, 'job-cases': { done: true, best: 900 } }; });
  await look('title', true); await p.evaluate(() => RP.showScreen('note')); await look('note', true);
  await p.evaluate(() => { RP.showScreen('title'); document.getElementById('btnPlay').click(); }); await look('missions', true); await p.evaluate(() => document.querySelector('.mhead').scrollIntoView()); await look('jobs', true);
  await p.evaluate(() => { document.getElementById('missionsBack').click(); document.getElementById('btnSettings').click(); document.getElementById('qNote').hidden = false; }); await look('settings', true);
  await p.evaluate(() => { document.querySelectorAll('#setForm select').forEach(s => { s.selectedIndex = 1; }); document.querySelector('#settings .body').scrollTop = 9999; }); await look('settings end', true);
  await p.evaluate(() => { document.getElementById('setBack').click(); document.getElementById('btnControls').click(); });
  for (const c of ['keys', 'pad', 'touch']) { await p.evaluate(c => document.querySelector('#ctlTabs [data-c=' + c + ']').click(), c); await look('controls ' + c, true); }
  await p.evaluate(() => document.getElementById('ctlBack').click());
  for (const id of ['villa', 'piazza', 'chase', 'tail', 'door', 'free', 'job-high', 'job-hold']) {
    await p.evaluate(id => { const t = window.__RP__; t.start(id); RP.settings.vibrate = false; t.step(70); }, id); await look(id, true);
    // each of its objectives with its hint, for the device in hand, then what the radio says loudest and longest over it
    const n = await p.evaluate(id => RP.missions.list[id].steps.length, id);
    for (let i = 0; i < n; i++) { await p.evaluate(([id, i]) => { const s = RP.missions.list[id].steps[i]; RP.HUD.reset(); RP.HUD.objective(s.text, s.sub); RP.HUD.update(0.05, RP.G.player); }, [id, i]); await look(id + ' step ' + (i + 1)); }
  }
  // at the wheel, with the clock running, and at the helm
  await p.evaluate(() => { const t = window.__RP__; t.start('job-high'); t.step(30); const P = RP.G.player; RP.Vehicles.enter(P, RP.Vehicles.near(P)); t.move(0, 1); t.step(200); t.move(0, 0); }); ok(await p.evaluate(() => !!RP.G.player.vehicle && RP.G.mission.step === 1), name + ': driving, the clock running'); await look('driving', true);
  await p.evaluate(() => { const t = window.__RP__; t.start('job-launch'); t.step(30); const P = RP.G.player, v = RP.Vehicles.list.find(v => v.ty.water); P.pos.copy(v.pos); RP.Vehicles.enter(P, v); t.step(200); }); await look('boat', true); ok(await p.evaluate(() => { const v = RP.G.player.vehicle; return !!(v && v.ty.water) && RP.G.mission.step === 1; }), name + ': aboard, the clock running');
  // the busiest the HUD gets: a long prompt, two long radio lines, a callout, the alert, things picked up
  await p.evaluate(() => {
    const t = window.__RP__, P = RP.G.player; t.start('villa'); t.step(400); RP.Alert.set(3); RP.HUD.subs = []; const w = (k, v) => RP.t(k, v), W = RP.Weapons.DEFS;
    RP.emit('sub', 'Radio: There is a suppressor on the ground near you. With it on the pistol, only the closest guards hear a shot.', 9); RP.emit('sub', 'Radio: ' + w('All units, the {p}. Converge.', { p: w('cathedral steps') }), 9);
    RP.emit('toast', w('{m} fitted to {w}', { m: w('Extended magazine'), w: 'Tern Carbine' })); RP.emit('toast', w('+ {w} ammo', { w: 'Tern Carbine' })); if (!RP.touch) RP.emit('callout', 'Hold a gun it fits first');
    P.stealth = true; RP.HUD.interact = w('Swap {a} for {b}', { a: w(W.crowbar.name), b: w(W.club.name) }); RP.HUD.update(0.016, P); RP.HUD.update(0.016, P);
  }); await look('busy', true);
  await p.evaluate(() => { RP.HUD.interact = RP.t('Pick up {w}', { w: RP.t('Sticky Charge') }); RP.HUD.update(0.016, RP.G.player); }); await look('pick up');
  // the wheel, with everything in it
  await p.evaluate(() => { const t = window.__RP__; t.start('free'); t.step(30); RP.HUD.openWheel(RP.G.player); }); await look('wheel', true);
  const wheel = await p.evaluate(() => { const out = [], P = RP.G.player; if (RP.touch) { document.querySelectorAll('#wheel .wcard, #wheel .btn').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) out.push(e.textContent); }); return out; }
    RP.Weapons.CATS.forEach(c => { RP.HUD.wheelSel = c; RP.HUD.renderWheel(P); }); P.inv = { fists: P.inv.fists }; P.cur = 'fists'; RP.Weapons.CATS.forEach(c => { RP.HUD.wheelSel = c; RP.HUD.renderWheel(P); document.querySelectorAll('.ws span, .wmid *').forEach(e => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(e.textContent); }); }); return out; });
  ok(!wheel.length, name + ': the weapon wheel fits', wheel); await look('wheel empty');
  // pause, both ends of a mission, a job's end
  await p.evaluate(() => { const t = window.__RP__; RP.HUD.closeWheel(false); t.start('chase'); t.step(20); t.press('pause', true); t.step(1); t.press('pause', false); }); await look('pause', true);
  await p.evaluate(() => { document.getElementById('pMap').click(); }); await look('map', true); await p.evaluate(() => document.getElementById('mapBack').click());
  await p.evaluate(() => { const t = window.__RP__; document.getElementById('pQuit').click(); document.getElementById('pYes').click(); t.start('villa'); const m = RP.G.mission; m.step = 2; RP.G.player.pos.set(-178, 3, 84); t.step(80); }); await look('results', true);
  await p.evaluate(() => { const t = window.__RP__; t.start('piazza'); RP.emit('playerDead'); t.step(180); }); await look('failed', true);
  await p.evaluate(() => { const t = window.__RP__; t.start('job-hold'); RP.G.mission.held = 6; RP.emit('playerDead'); t.step(180); }); await look('job over', true);
  // the Locker: each look of each kind
  await p.evaluate(() => { document.getElementById('resMenu').click(); document.getElementById('btnLocker').click(); });
  for (const s of ['suit', 'finish', 'shades', 'car']) { await p.evaluate(s => RP.Locker.kit.pick(s, 0), s); if (process.env.SHOTS) await p.waitForFunction(() => !RP.Locker.kit.busyThumbs(), null, { timeout: 60000 }).catch(() => {}); await look('locker ' + s); const nos = await p.evaluate(s => RP.Locker.kit.items[s].map(i => i.no), s); for (const n of nos) { await p.evaluate(([s, n]) => RP.Locker.kit.pick(s, n), [s, n]); await look('locker ' + s + ' ' + n); } if (process.env.SHOTS) { await p.waitForTimeout(1500); await p.screenshot({ path: process.env.SHOTS + '/' + name + '-locker-' + s + '.png', timeout: 120000 }); } }
  const asked = await p.evaluate(() => [Object.keys(__asked).length, Object.keys(__asked).filter(s => !E.known(s) && !new Set(Object.values(__dict)).has(s))]);
  ok(!Object.keys(left).length, name + ': everything on screen is in Spanish', left); ok(asked[0] > 90 && !asked[1].length, name + ': ' + asked[0] + ' things asked for, none without Spanish', asked[1]); ok(!bad.length, name + ': nothing cut off or overlapping', [...new Set(bad)]);
  console.log(name, asked[0], 'asked'); await p.context().close();
}

run({
  async words(b) {
    // ---- the code: what is given to RP.t, to the HUD and to the page, and every other string that reads like a sentence
    const found = new Map(), lit = "'(?:[^'\\\\\\n]|\\\\.)*'", say = s => (0, eval)(s);
    const NOT = /^(Escape|Space|Enter|Tab|Barlow|Arrow|Key[A-Z]|Digit|Shift(Left|Right)|Control|Alt|Bracket|Minus|Equal|Mouse\d|Spine|Head$|Hair$|Upper|Lower|Not|Bad|BUTTON|SELECT|A$|M\d|THREE|Chest$|(Door|Nose|Car) gun$|Libro mastro$|Vol\. VI$)/;   // (keys, bones, three guns nobody is told the name of, and the backs of two books)
    ['main', 'hud', 'map', 'jobs', 'goals', 'missions', 'tail', 'tailbeats', 'door', 'ai', 'guards', 'items', 'vehicles', 'pursuit', 'roadblock', 'heli', 'searchlight', 'player', 'combat', 'weapons', 'cine', 'story'].forEach(f => {
      const t = fs.readFileSync(path.join(JS, f + '.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}])\/\/.*$/gm, '$1'); let m;
      const put = s => { const who = /^(Courier|Auditor|Townsperson|Nora|Sentry):/.exec(s); if (who) found.set(who[1], f); s = s.replace(/^(Radio|Courier|Auditor|Townsperson|Nora|Sentry):\s*/, '').trim(); if (/[A-Za-z]{2}/.test(s)) found.set(s, f); };
      for (const re of [new RegExp('\\b(?:RP\\.)?t\\((?:[\\w.!= ()|]+\\? )?(' + lit + ')(?: : (' + lit + '))?', 'g'), new RegExp("emit\\('(?:sub|toast|callout)', (" + lit + ')', 'g'), new RegExp('textContent = (' + lit + ')', 'g'), new RegExp('interactable\\((' + lit + ')', 'g')]) while ((m = re.exec(t))) [m[1], m[2]].forEach(s => { if (s) put(say(s)); });
      const any = new RegExp(lit, 'g'); while ((m = any.exec(t))) { const s = say(m[0]).trim(); if (/^[A-Z0-9][a-z']+( |$|[.!?,:])/.test(s) && !/[<>;=]|px|rgba/.test(s) && !NOT.test(s)) put(s); }
    });
    const p = await open(b, { lang: 'en', query: '&locker=1' });
    const r = await p.evaluate(code => {
      const miss = {}, n = [0], put = (s, from) => { if (!s) return; n[0]++; if (!E.known(s)) miss[s] = from; }, M = RP.missions.list, W = RP.Weapons;
      code.forEach(c => put(c[0], c[1] + '.js'));
      E.texts(document.body).forEach(x => put(x.data, 'the page')); document.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach(e => ['aria-label', 'title', 'placeholder', 'alt'].forEach(a => put(e.getAttribute(a), a)));
      Object.values(M).forEach(d => { [d.title, d.where, d.blurb, d.kind, d.lost].forEach(s => put(s, d.id)); d.steps.forEach(s => { put(s.text, d.id); (typeof s.sub === 'string' ? [s.sub] : Object.values(s.sub || {})).forEach(q => put(q, d.id)); }); });
      Object.values(RP.Goals.list).forEach(l => l.forEach(g => put(g.text, 'goals')));
      Object.values(W.DEFS).forEach(d => { put(d.name, 'weapons'); if (d.cat === 'throw') put('No ' + d.name.toLowerCase() + 's left', 'throwables'); }); Object.values(W.MODS).forEach(d => put(d.name, 'mods')); Object.values(W.CAT_NAMES).forEach(s => put(s, 'kinds'));
      Object.values(RP.Vehicles.TYPES).forEach(d => put(d.name, 'cars')); Object.values(RP.AI.TYPES).forEach(d => put(d.name, 'guards'));
      const K = RP.Locker.kit; Object.values(K.items).forEach(l => l.forEach(i => [i.name, i.desc, i.how].forEach(s => put(s, 'locker')))); K.cfg.slots.forEach(s => [s.label, s.plain, s.plainDesc].forEach(q => put(q, 'locker')));
      const parts = s => (s.match(/\{\w+\}/g) || []).sort().join(); return { miss, n: n[0], keys: Object.keys(__dict).length, parts: Object.keys(__dict).filter(k => parts(k) !== parts(__dict[k])), same: Object.keys(__dict).filter(k => k === __dict[k]) };
    }, [...found]);
    ok(found.size > 230 && r.n > 600, 'read ' + found.size + ' strings in the code and ' + r.n + ' in all'); ok(!Object.keys(r.miss).length, 'every one has Spanish', r.miss); ok(!r.parts.length, 'the {parts} match', r.parts);
    const same = r.same.filter(s => !SAME.includes(s) && s.replace(/\{\w+\}/g, '').match(/[A-Za-z]{2}/) && !['Bots', '{n} mango', '{n} mangos'].includes(s)); ok(!same.length, 'only names are the same in both', same); console.log('words', found.size, 'in the code,', r.n, 'checked,', r.keys, 'entries');
    // the places guards name follow "hacia": each with its own article
    const places = await p.evaluate(() => { const o = []; for (const k of Object.keys(__dict)) if (/^(town|piazza|cathedral steps|waterfront|harbour|villa|villa terrace|villa gate|lemon terraces|lemon farm|main street|watchtower|first tunnel|second tunnel|belvedere|viaduct|cove|bus stop|top road|piazzetta|church square|beach)$/.test(k)) o.push(__dict[k]); return o; });
    const ai = fs.readFileSync(path.join(JS, 'ai.js'), 'utf8').match(/var names = \{([\s\S]*?)\};/)[1].match(/: '([^']+)'/g).map(s => s.slice(3, -1)); const gone = await p.evaluate(l => l.filter(s => !__dict[s]), ai); ok(!gone.length && places.every(s => /^(el|la|los|las) /.test(s)), 'every place the guards name', [gone, places]);
  },
  async switch(b) {
    const p = await open(b, { lang: 'en', w: 1366, h: 768 }), press = l => p.evaluate(l => document.querySelector('#settings [data-lang-toggle] [data-l=' + l + ']').click(), l);
    const snap = () => p.evaluate(() => { const f = r => E.texts(document.querySelector(r)).map(n => E.norm(n.data)); return { hud: f('#hud'), pause: f('#pause'), title: f('#title'), list: f('#missionList'), set: f('#setForm'), aria: [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')) }; });
    await p.evaluate(() => {
      const t = window.__RP__, w = RP.t; RP.save.done.villa = { done: true, best: 125, ghost: true }; t.start('villa'); t.step(20);
      RP.emit('sub', 'Radio: ' + w('All units, the {p}. Converge.', { p: w('harbour') }), 9); RP.emit('sub', 'Sentry: Man down!', 9); RP.emit('toast', w('Picked up {w}', { w: w('Frag Grenade') })); RP.emit('callout', 'No cover nearby'); RP.HUD.interact = w('Drive the {v}', { v: w('Marea launch') }); RP.HUD.update(0.016, RP.G.player);
      t.press('pause', true); t.step(1); t.press('pause', false); document.getElementById('pSettings').click(); document.dispatchEvent(new CustomEvent('backroom:lang'));   // (the list and Continue as they are now)
    });
    const a = await snap(); await press('es'); await p.waitForTimeout(50); const s = await snap(), left = await p.evaluate(() => { document.querySelectorAll('.screen').forEach(e => { e.hidden = false; }); document.getElementById('hud').hidden = false; const l = E.left(); RP.showScreen('settings'); return l; });
    ok(!left.length, 'after ES everything on screen is Spanish', left); ok(/ahora|Radio/.test(s.hud.join()) && s.hud.includes('A todas las unidades: vayan hacia el puerto.') && s.hud.includes('Recogiste: Granada') && s.hud.includes('Conducir: Lancha Marea') && s.hud.includes('Luz de limón') && s.hud.includes('Misión 1'), 'the HUD turns over in place', s.hud); ok(s.pause.includes('Entra en Villa Calcara') && s.title.some(x => /^Continuar: Luz/.test(x)), 'so do pause and Continue', [s.pause, s.title]);
    if (process.env.SHOTS) await shot(p, 'switch-settings'); await press('en'); await p.waitForTimeout(50); const c = await snap(); ok(JSON.stringify(a) === JSON.stringify(c), 'and back to the same English', Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(c[k])).map(k => [a[k].filter((x, i) => x !== c[k][i]), c[k].filter((x, i) => x !== a[k][i])]));
    // the arrows on the switch stay on the switch
    const keys = await p.evaluate(() => { const B = l => document.querySelector('#settings [data-l=' + l + ']'), go = k => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true })); B('en').focus(); go('ArrowRight'); const o = [document.activeElement === B('es'), document.documentElement.lang]; go('ArrowDown'); return o.concat(document.activeElement.name || document.activeElement.className); });
    ok(keys[0] && keys[1] === 'es' && keys[2] === 'quality', 'arrows change the language, down goes on to the next setting', keys);
    // played in Spanish: the save has ids and numbers in it, no words
    const saved = await p.evaluate(() => { const t = window.__RP__; document.getElementById('setBack').click(); document.getElementById('pQuit').click(); document.getElementById('pYes').click(); t.start('job-hold'); RP.G.mission.held = 6; RP.Run.record(RP.G.mission.def, 6); RP.emit('playerDead'); t.step(180); const md = RP.Jobs.medal(RP.G.mission.def, 6); t.start('villa'); RP.G.player.pos.set(-171, 20.4, 8); t.step(4); RP.saveSettings(); const o = []; [localStorage, sessionStorage].forEach(S => { for (let i = 0; i < S.length; i++) o.push(S.key(i) + '=' + S.getItem(S.key(i))); }); return [md, o.filter(x => /^blacktie/.test(x))]; });
    ok(saved[0] === 'Silver' && saved[1].length >= 3 && !saved[1].some(x => /[áéíóúñ¡¿]|Oro|Plata|Bronce|Luz|Fantasma/i.test(x)), 'nothing translated is saved', saved);
    await p.context().close();
  },
  desktop: b => tour(b, { w: 1366, h: 768 }, 'desktop'),
  side: b => tour(b, { w: 844, h: 390, touch: true }, 'side'),
  upright: b => tour(b, { w: 390, h: 844, touch: true }, 'upright'),
  small: b => tour(b, { w: 568, h: 320, touch: true }, 'small')
});
