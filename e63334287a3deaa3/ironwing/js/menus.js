/* WWII: Ironwing menus: content note, title (the mission you are on, Deploy), flight plan (the ten missions: done, ready or
   locked, with medals and your best score, Scramble and the daily sortie), briefing (the daily sortie's with its row of days), the story so far (with Reset the story), pause, settings, controls, results (with the
   score and the story's next paragraph) and failure screens (what brought you down and a piece of advice; for Scramble the score). Screens are plain DOM panels over the live 3D scene. The campaign's
   order, locks and story follow WWII: Frontline. */
(function () {
  'use strict';
  const S = IW.S, $ = IW.$, UI = IW.menus = { cur: null, back: 'title' };
  const SCREENS = ['gate', 'loading', 'title', 'campaign', 'briefing', 'story', 'pause', 'settings', 'controls', 'results', 'failed'];
  const rec = d => IW.save.missions[d.id] || {}, allDone = () => IW.missions.list.every(d => rec(d).done);
  const T = (s, v) => IW.t(s, v), label = d => (d.num ? T('Mission {n}', { n: d.num }) : T('Training')) + ' · ' + T(d.title);      // (a sentence shown whole needs no T: lang.js sees to it)
  UI.hideAll = function () { SCREENS.forEach(s => { $(s).hidden = true; }); UI.cur = null; document.body.classList.toggle('playing', IW.playing && IW.playing()); };
  UI.screens = SCREENS;      // (js/locker.js adds its own)
  UI.show = function (s) {
    if (s === 'settings' || s === 'controls') { if (UI.cur !== 'settings' && UI.cur !== 'controls') UI.back = UI.cur || 'title'; }
    SCREENS.forEach(x => { $(x).hidden = x !== s; }); UI.cur = s;
    document.body.classList.remove('playing');
    if (s === 'title') title(); if (s === 'campaign') campaign(); if (s === 'story') story(); if (s === 'settings') settingsFill();
    IW.emit('screen', s);
  };
  UI.needsGate = () => { try { return localStorage.getItem('ironwing:terms') !== '1'; } catch (e) { return true; } };
  $('gateOk').onclick = () => { try { localStorage.setItem('ironwing:terms', '1'); } catch (e) {} UI.show('title'); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    const go = b.getAttribute('data-go'); IW.audio.click();
    if (go === 'back') { UI.show(UI.back || 'title'); return; }
    UI.show(go);
  });
  /* the one total of the campaign: each mission's best medal is worth the goals it was won with (bronze 1, silver 2, gold 3), and the name you go by rises with them.
     Words only: nothing is unlocked by it and nothing sold. Counted from the medals already saved, so nothing new is stored. */
  const RANKS = UI.RANKS = [[0, 'Cadet'], [3, 'Pilot'], [8, 'Wingman'], [14, 'Section leader'], [20, 'Squadron leader'], [26, 'Wing leader'], [30, 'Ace of the Kalder Sea']];
  UI.goals = () => IW.missions.list.reduce((n, d) => n + ({ bronze: 1, silver: 2, gold: 3 }[rec(d).medal] || 0), 0);
  UI.rank = n => RANKS.filter(r => r[0] <= n).pop()[1];
  const total = n => T('{n} of {m} medal goals', { n, m: IW.missions.list.length * 3 }); let had = 0;
  // the title: the mission you are on (the one with a checkpoint, else the next one to fly), a pip for each of the
  // ten, and one loud button that takes you to it
  function title() {
    const L = IW.missions.list, cp = IW.missions.cp(), cpd = cp && IW.missions.byId[cp.mission], all = allDone(), d = cpd || IW.missions.pick();
    $('tNowK').textContent = all && !cpd ? 'Campaign complete' : (d.num ? T('Mission {n} of {m}', { n: d.num, m: L.length - 1 }) + ' · ' : '') + T(d.kind);
    $('tNowT').textContent = all && !cpd ? 'The Kalder Sea is open' : d.title;
    $('tNowL').textContent = all && !cpd ? 'Fly any mission again for a better medal.' : cpd ? T('Checkpoint {n} is saved.', { n: Math.ceil(cp.idx) }) : d.line;
    $('mContinueLb').textContent = cpd ? 'Continue' : all ? 'Flight plan' : 'Deploy';
    $('mContinueTx').textContent = cpd ? T('from checkpoint {n}', { n: Math.ceil(cp.idx) }) : '';
    const P = $('tPips'); P.innerHTML = ''; had = UI.goals(); const nx = RANKS.find(r => r[0] > had); $('tRank').innerHTML = '<b></b> <span></span>'; $('tRank').firstChild.textContent = T(UI.rank(had)); $('tRank').lastChild.textContent = total(had) + (nx ? ' · ' + T('{rank} at {n}', { rank: T(nx[1]), n: nx[0] }) : '');
    const open = IW.unlocked('scramble'), w = far(SC()); $('mScramble').hidden = !open; $('tMenu').classList.toggle('six', open); $('mScrambleTx').textContent = w ? T('best wave {n}', { n: w }) : '';
    const dl = IW.unlocked('daily'), dr = IW.daily.rec(IW.daily.today()); $('mDaily').hidden = !dl; $('tMenu').classList.toggle('more', dl); $('mDailyTx').textContent = dl && dr && dr.won ? 'flown today' : '';
    for (const m of L) { const i = document.createElement('i'), r = rec(m); i.className = (r.done ? 'done ' + (r.medal || '') : '') + (m === d && !(all && !cpd) ? ' cur' : ''); P.appendChild(i); }
  }
  $('mContinue').onclick = () => IW.app.continueGame();
  // Scramble (missions/scramble.js) stands beside the story: on the title once it is open, and at the foot of the flight plan
  const SC = () => IW.missions.byId.scramble, far = d => IW.bestWave(d.id, IW.save.diff | 0);
  $('mScramble').onclick = () => { IW.audio.click(); UI.briefing(SC()); };
  $('mDaily').onclick = () => { IW.audio.click(); UI.briefing(IW.daily.pick(IW.daily.today())); };
  UI.title = () => UI.show('title');
  function campaign() {
    const L = $('missionList'); L.innerHTML = '';
    const cur = allDone() ? null : IW.missions.pick();
    for (const d of IW.missions.list.concat(SC(), IW.daily.pick(IW.daily.today()))) {
      const r = rec(d), ok = IW.unlocked(d.id), isCur = d === cur;
      const b = document.createElement('button'); b.className = 'ms' + (isCur ? ' cur' : ''); b.disabled = !ok;
      const day = d.daily && IW.daily.rec(d.day) || {}, top = d.daily ? IW.daily.best(d.day, IW.save.diff | 0) : IW.best(d.id, IW.save.diff | 0), medal = d.daily ? day.medal : r.medal, right = ok ? `${top ? '<span class="top"></span>' : ''}<span class="st-tx"></span>${d.endless ? '' : `<span class="medal ${medal || ''}" title="${medal || 'no medal yet'}"></span>`}` : '<span class="st-tx"></span><svg class="lock" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="1.5"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/></svg>';
      b.innerHTML = `<span class="n">${d.num || '·'}</span><span><span class="t"></span><span class="kind"></span><br><span class="l"></span></span><span class="st">${right}</span>`;
      b.querySelector('.t').textContent = d.daily ? 'Daily sortie' : d.title; b.querySelector('.kind').textContent = d.daily ? d.title : d.kind; b.querySelector('.l').textContent = ok ? d.daily ? 'One short fight a day, the same for everybody.' : d.line : d.locked || 'Finish the mission before this one to unlock it.';
      b.querySelector('.st-tx').textContent = !ok ? 'Locked' : d.endless ? (far(d) ? T('Wave {n}', { n: far(d) }) : 'Ready') : (d.daily ? day.won : r.done) ? 'Flown' : isCur ? 'Next' : 'Ready';
      if (ok && top) b.querySelector('.top').textContent = T('Best {n}', { n: IW.num(top) });
      b.onclick = () => { IW.audio.click(); UI.briefing(d); };
      L.appendChild(b);
    }
    document.querySelectorAll('[data-diff]').forEach(b => b.classList.toggle('sel', +b.dataset.diff === (IW.save.diff | 0)));
    const c = L.querySelector('.cur'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' });      // the list scrolls inside its panel: bring the mission you are on into view
  }
  document.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { IW.save.diff = +b.dataset.diff; IW.persist(); campaign(); });
  UI.campaign = () => UI.show('campaign');
  let from = 'title'; $('bBack').onclick = () => { IW.audio.click(); UI.show(from); };      // (Back goes to where you came from: the title, the flight plan)
  UI.briefing = function (d) {
    if (UI.cur !== 'briefing') from = UI.cur === 'title' ? 'title' : 'campaign'; had = UI.goals(); UI.show('briefing'); UI.brief = d;
    $('bTitle').textContent = d.title; $('bLine').textContent = (d.num ? T('Mission {n}', { n: d.num }) + ' · ' : '') + T(d.kind) + ' · ' + (d.daily ? IW.daily.say(d.day) + ' · ' : '') + T(IW.DIFF_NAMES[IW.save.diff | 0]); $('bDays').hidden = !d.daily; if (d.daily) days(d);
    $('bText').innerHTML = '<span class="stamp">Orders</span>' + d.briefing.map(p => '<p></p>').join('');
    [...$('bText').querySelectorAll('p')].forEach((p, i) => p.textContent = IW.words(d.briefing[i]));
    if (d.daily) { const f = document.createElement('p'), w = document.createElement('p'); f.className = 'facts'; f.textContent = d.facts.map(x => T(x)).join(' · '); $('bText').querySelector('p').before(f); w.className = 'twist'; w.innerHTML = '<b></b> <span></span>'; w.firstChild.textContent = T('Today: {twist}.', { twist: T(d.twist[0]) }); w.lastChild.textContent = d.twist[1]; $('bText').appendChild(w); }
    $('bCrit').innerHTML = ''; d.medals.concat(d.plus || []).forEach(m => { const li = document.createElement('li'); li.innerHTML = '<i></i><span></span>'; li.lastChild.textContent = m.text; $('bCrit').appendChild(li); });
    if (d.endless) { const li = document.createElement('li'), D = IW.save.diff | 0, w = far(d); li.innerHTML = '<i></i><span></span>'; li.lastChild.textContent = w ? T('Your best on {d}: wave {w}, {n} points', { d: T(IW.DIFF_NAMES[D]), w, n: IW.num(IW.best(d.id, D)) }) : T('Not flown on {d} yet', { d: T(IW.DIFF_NAMES[D]) }); $('bCrit').appendChild(li); }
    if (d.daily) { const li = document.createElement('li'), D = IW.save.diff | 0, n = IW.daily.best(d.day, D); li.innerHTML = '<i></i><span></span>'; li.lastChild.textContent = n ? T('Your best that day on {d}: {n} points', { d: T(IW.DIFF_NAMES[D]), n: IW.num(n) }) : T('Not flown on {d} yet', { d: T(IW.DIFF_NAMES[D]) }); $('bCrit').appendChild(li); }
    const cp = IW.save.cp; $('bCp').hidden = !(cp && cp.mission === d.id);
    $('bFilm').hidden = !(IW.films && IW.films[d.id] && IW.save.seen && IW.save.seen[d.id]);      // (a film not yet seen plays by itself on Launch)
  };
  /* the row of days over the daily sortie's orders: two weeks, each with what came of it (a medal, flown, flown and lost, not flown yet). Tap one and
     its sortie is on the page; the arrows go two weeks further back or forward. Nothing here counts days in a row, and no day ever closes. */
  let last = null;
  function days(d) {
    const Y = IW.daily, box = $('dRow'), now = Y.today(); if (!last || d.day > last || d.day <= Y.shift(last, -14)) last = now;
    while (d.day <= Y.shift(last, -14)) last = Y.shift(last, -14);
    box.innerHTML = ''; for (let i = 13; i >= 0; i--) {
      const day = Y.shift(last, -i), r = Y.rec(day), b = document.createElement('button'), st = !r ? 'not flown yet' : r.won ? r.medal ? { gold: 'Gold medal', silver: 'Silver medal', bronze: 'Bronze medal' }[r.medal] : 'flown' : 'flown and lost';
      b.className = 'day' + (day === d.day ? ' sel' : '') + (r ? r.won ? ' done ' + (r.medal || '') : ' lost' : ''); b.disabled = day < Y.first; b.innerHTML = '<span></span><b></b><i></i>'; b.children[0].textContent = Y.say(day, { weekday: 'short' }).slice(0, 2); b.children[1].textContent = +day.slice(8);
      b.setAttribute('aria-label', Y.say(day) + ': ' + T(st)); b.title = b.getAttribute('aria-label'); if (day === d.day) b.setAttribute('aria-current', 'true'); b.onclick = () => { IW.audio.click(); UI.briefing(Y.pick(day)); }; box.appendChild(b);
    }
    $('dBack').disabled = Y.shift(last, -14) < Y.first; $('dOn').disabled = last >= now; const n = Y.count();
    $('dSay').textContent = (n ? T(n === 1 ? 'One brought home so far.' : '{n} brought home so far.', { n }) + ' ' : '') + T('A day you missed waits here: fly it whenever you like.');
  }
  const leaf = k => { IW.audio.click(); const Y = IW.daily, now = Y.today(); last = Y.shift(last, 14 * k); if (last > now) last = now; UI.briefing(Y.pick(last)); };
  $('dBack').onclick = () => leaf(-1); $('dOn').onclick = () => leaf(1);
  $('bFilm').onclick = () => IW.app.start(UI.brief.id, 0, false, { film: true });
  $('bGo').onclick = () => IW.app.start(UI.brief.id, 0);
  $('bCp').onclick = () => IW.app.start(UI.brief.id, IW.save.cp.idx, true);
  $('pResume').onclick = () => IW.app.resume();
  $('pCp').onclick = () => IW.app.retry(true);
  $('pRestart').onclick = () => IW.app.retry(false);
  $('pQuit').onclick = () => IW.app.quit();
  $('fCp').onclick = () => IW.app.retry(true);
  $('fAir').onclick = () => IW.app.retry(false);
  $('rRetry').onclick = () => IW.app.retry(false);
  $('rNext').onclick = () => { if (IW.mission.def.daily) { UI.briefing(IW.mission.def); return; } const L = IW.missions.list, i = L.indexOf(IW.mission.def); const n = L[i + 1]; if (n) UI.briefing(n); else UI.show('story'); };
  UI.results = function (r) {
    UI.show('results'); const opened = !!r.opened; $('rOpen').hidden = !opened; $('rOpen').textContent = opened ? 'Scramble is open: waves that never end. You will find it on the title screen.' : '';
    const v = r.verdict; $('rTitle').textContent = v && v.held ? v.held : T('{mission}: complete', { mission: T(IW.mission.def.title) }); $('rSay').hidden = !v; $('rSay').textContent = v ? T(v.say, v.vars) : '';
    $('rMedal').className = 'm ' + r.medal; $('rMedalTx').textContent = r.medal ? { gold: 'Gold medal', silver: 'Silver medal', bronze: 'Bronze medal' }[r.medal] : 'No medal'; $('rDiff').textContent = IW.DIFF_NAMES[IW.mission.diff];
    const all = UI.goals(), up = UI.rank(all) !== UI.rank(had); $('rRank').hidden = !!IW.mission.def.daily; $('rRank').textContent = (up ? T('You are now: {rank}', { rank: T(UI.rank(all)) }) : T(UI.rank(all))) + ' · ' + total(all); $('rRank').classList.toggle('new', up); had = all;
    // what happened next: the story's paragraph for this mission
    const ch = IW.story && IW.story.chapters[IW.mission.def.id], rs = $('rStory'); rs.hidden = !ch;
    if (ch) { rs.innerHTML = '<span class="stamp">After action</span><p></p>'; rs.lastChild.textContent = IW.story.told(); }
    $('rCrit').innerHTML = ''; r.crit.forEach(c => { const li = document.createElement('li'); li.className = c.ok ? 'ok' : 'no'; li.innerHTML = '<i></i><span></span>'; li.lastChild.textContent = c.text; $('rCrit').appendChild(li); });
    const s = r.stats; tally('r', r.score || IW.debrief.score(IW.mission.def, s, r.crit.filter(c => c.ok).length), r.was);
    const rows = [...(IW.mission.def.par ? [] : [['Time', IW.debrief.clock(s.time)]]), ['Gun accuracy', s.shots ? Math.round(s.hits / s.shots * 100) + '%' : '–'], ['Landings by hand', s.landedByHand]];
    $('rStats').innerHTML = ''; rows.forEach(([a, b]) => { const d = document.createElement('div'); d.innerHTML = '<b></b><span></span>'; d.firstChild.textContent = b; d.lastChild.textContent = a; $('rStats').appendChild(d); });
    $('rNext').textContent = IW.mission.def.daily ? 'The other days' : IW.missions.list.indexOf(IW.mission.def) < IW.missions.list.length - 1 ? 'Next mission' : 'The story';
  };
  // the score, how it was added up, and whether it beats your best at this difficulty. was: the best before it (0: the first one)
  function tally(id, score, was) {
    const best = $(id + 'Best'), d = T(IW.DIFF_NAMES[IW.mission.diff]), first = !was, beat = score.total > (was || 0);
    $(id + 'Score').textContent = IW.num(score.total); best.className = 'best' + (beat && !first ? ' new' : '');
    best.textContent = !beat ? T('Best on {d}: {n}', { d, n: IW.num(was) }) : first ? T('Your first on {d}: beat it', { d }) : T('New best! It was {n}', { n: IW.num(was) });
    if (beat && !first) IW.audio.bell();
    const box = $(`${id}Tally`); box.innerHTML = ''; for (const [a, how, n] of score.rows) { const e = document.createElement('div'); e.innerHTML = '<span></span><i></i><b></b>'; e.children[0].textContent = a; e.children[1].textContent = how; e.children[2].textContent = IW.num(n); box.appendChild(e); }
  }
  // ---------------------------------------------------------------- the story so far
  // the prologue, then each mission you have flown (what led to it, and what came of it), then what leads to the next
  function story() {
    const L = IW.missions.list, St = IW.story, box = $('stText'), all = allDone(), cur = all ? null : IW.missions.pick(); box.innerHTML = '';
    const h = t => { const e = document.createElement('h3'); e.textContent = t; box.appendChild(e); }, p = (t, c) => { const e = document.createElement('p'); if (c) e.className = c; e.textContent = t; box.appendChild(e); };
    h(St.prologue.title); St.prologue.text.forEach(t => p(t));
    let n = 0;
    for (const d of L) {
      const ch = St.chapters[d.id], done = !!rec(d).done; if (done) n++; if (!ch) continue;
      if (done) { h(label(d)); p(ch.before); p(ch.after, 'then'); }
      else if (d === cur) { h(label(d)); p(ch.before); }
    }
    const e = document.createElement('div'); e.className = 'here'; e.textContent = all ? 'The end. Every mission is open in the flight plan.' : T('Next: {mission}', { mission: label(cur) }); box.appendChild(e);
    $('stSub').textContent = T('{n} of {m} missions flown.', { n, m: L.length });
    disarm(); $('stReset').disabled = !n && !IW.save.cp && !Object.keys(IW.save.seen || {}).length;
  }
  /* Reset the story: two presses. The first lights the button for four seconds ("Press again to erase all progress");
     a press while it says so erases progress, films seen and the checkpoint. Settings stay. */
  let resetTimer = 0;
  function disarm() { clearTimeout(resetTimer); resetTimer = 0; const b = $('stReset'); b.classList.remove('arm'); b.textContent = 'Reset the story'; }
  $('stReset').onclick = () => {
    const b = $('stReset'); IW.audio.click();
    if (resetTimer) { IW.resetStory(); story(); $('stSub').textContent = 'Progress erased. Your settings are kept.'; return; }
    b.classList.add('arm'); b.textContent = 'Press again to erase all progress'; resetTimer = setTimeout(disarm, 4000);
  };
  // what brought you down, and one thing to do differently (js/debrief.js)
  UI.failed = function (why) {
    UI.show('failed'); const f = IW.debrief.lost(why), M = IW.mission, sc = M.def && M.def.endless && M.score; $('fOver').hidden = !sc;
    $('fTitle').textContent = sc ? T(sc.wave > 1 ? 'Scramble: {n} waves beaten' : sc.wave ? 'Scramble: one wave beaten' : 'Scramble: no wave beaten', { n: sc.wave }) : 'Mission failed'; if (sc) tally('f', sc, M.was);
    $('fWhy').textContent = f.vars ? T(f.say, f.vars) : f.say; $('fTip').hidden = !f.tip; $('fTipTx').textContent = IW.words(f.tip); $('fCp').hidden = !IW.mission.cp;
    // lost without ever having left the deck: the deck again comes first, for the launch is what is still to be learnt. In the air is offered beside it, in so many words
    const deck = !!(M.def && M.def.again && !M.flew); $('fRestart').textContent = deck ? 'Restart from take-off' : M.def && M.def.again ? 'Restart in the air' : 'Restart'; $('fRestart').classList.toggle('cta', deck); $('fAir').hidden = !deck; $('fRestart').onclick = () => IW.app.retry(false, deck);
  };

  // ---------------------------------------------------------------- more below
  /* a panel whose middle goes on below its edge says so: a small button over the last line in sight, there until the end has been reached. Pressing it
     turns the page. (The orders used to stop in the middle of a sentence in a low window, with nothing to say that they scroll.) */
  const rolls = [...document.querySelectorAll('.panel.fx>.scroll')].map(s => { const b = document.createElement('button'); b.className = 'below'; b.hidden = true; b.textContent = 'More below'; s.after(b); b.onclick = () => s.scrollBy({ top: s.clientHeight * 0.8, behavior: S.motion ? 'auto' : 'smooth' }); s.addEventListener('scroll', () => see(), { passive: true }); return [s, b]; });
  const see = () => { for (const [s, b] of rolls) if (s.offsetParent) b.hidden = s.scrollHeight - s.scrollTop - s.clientHeight < 6; }, seen = () => { requestAnimationFrame(see); setTimeout(see, 250); };
  IW.on('screen', seen); addEventListener('resize', seen); document.addEventListener('backroom:lang', seen); UI.see = see;

  // ---------------------------------------------------------------- settings
  function settingsFill() { $('sQ').value = S.quality; $('sCtl').value = S.control; $('sSens').value = S.sens; $('sInv').checked = S.invert; $('sFull').checked = S.fullStick; $('sAssist').value = S.assist; $('sBright').value = S.bright; $('sVol').value = S.vol; $('sMusic').value = S.music; $('sMotion').checked = S.motion; $('sMute').checked = S.mute; later(); }
  // the sharpness of the picture changes at once; shadows, clouds and models are set up when the page loads, and the line under Graphics says so
  const later = () => { $('sQNote').hidden = IW.world.QUALITY[S.quality] === IW.world.Q; };
  $('sQ').onchange = e => { IW.world.setQuality(+e.target.value); later(); };
  $('sCtl').onchange = e => { S.control = e.target.value; IW.persist(); };
  $('sSens').oninput = e => { S.sens = +e.target.value; IW.persist(); };
  $('sInv').onchange = e => { S.invert = e.target.checked; IW.persist(); };
  $('sFull').onchange = e => { S.fullStick = e.target.checked; IW.persist(); };
  $('sAssist').oninput = e => { S.assist = +e.target.value; IW.persist(); };
  $('sBright').oninput = e => { S.bright = +e.target.value; IW.world.setBrightness(S.bright); IW.persist(); };
  $('sVol').oninput = e => { S.vol = +e.target.value; IW.audio.setVolume(S.vol); IW.persist(); };
  $('sMusic').oninput = e => { S.music = +e.target.value; IW.persist(); };
  $('sMotion').onchange = e => { S.motion = e.target.checked; IW.persist(); };
  $('sMute').onchange = e => { S.mute = e.target.checked; IW.audio.setMute(S.mute); IW.persist(); };
  // EN | ES in Settings: whole sentences are turned over by lang.js; what is put together here is filled in again
  document.addEventListener('backroom:lang', () => { IW.applyName(); if (UI.cur === 'title') title(); if (IW.mission.def) { IW.hud.objectives(); IW.hud.retell(); } });
  UI.applySettings = function () { IW.audio.setMute(S.mute); };
})();
