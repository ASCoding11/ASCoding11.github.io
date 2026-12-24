/*
 * Goals (RP.Goals): two or three things to try in a mission, and one in some jobs, each asking for another way to play it
 * (another way in, another tool, something left alone, something daring). Optional; shown on the mission's card before you
 * start and on the results; once earned, kept for good in the save as one optional field: goals: { missionId: [goalId] }.
 *
 * A goal is { id, text } and, by kind:
 *   end: true     something you must NOT do: G.lose(id) marks it broken, and it is earned at the finish if it is not. What is
 *                 broken goes into the checkpoint (Run.cpS.goals), so a retry or a reload can't mend it.
 *   otherwise     earned the moment it is done, with G.earn(id), and kept even if the mission then goes wrong.
 * `st` is what this run has done so far; keep() is what a checkpoint remembers of it. A checkpoint that remembers nothing
 * (an old or damaged one) counts every `end` goal as broken. Reach for the game's own events rather than new ones.
 * The pause screen shows how each one stands: done, still possible, or lost for this run (state).
 * During play only one quiet line when a goal not yet kept is earned or lost.
 */
(function () {
  'use strict';
  var LIST = {
    villa: [
      { id: 'guests', text: 'Stand among the party guests unseen, before you take the ledger.', say: 'Stand among the party guests unseen.' },
      { id: 'hands', text: 'Leave with the ledger without taking down a guard.', end: true },
      { id: 'lose', text: 'Raise the alarm, then lose them before you leave.' }],
    piazza: [
      { id: 'pistol', text: 'Fire no gun but a pistol.', end: true },
      { id: 'nade', text: 'Knock down two guards with one grenade.' },
      { id: 'close', text: 'Take down three guards by hand, up close.' }],
    chase: [
      { id: 'hush', text: 'Reach the sea without firing a shot.', end: true },
      { id: 'heli', text: 'Shoot down the helicopter.' },
      { id: 'saloon', text: 'Drive into the next town in a Halcyon saloon.' }],
    tail: [
      { id: 'eye', text: 'Pick out the courier at the first try.' },
      { id: 'stroll', text: 'Follow him to the meeting without breaking into a run.', end: true },
      { id: 'sweep', text: 'Take down three lookouts before the meeting, with nobody the wiser.', say: 'Take down three lookouts, with nobody the wiser.' }],
    door: [
      { id: 'safe', text: 'Bring Nora out without letting anybody catch her.', end: true },
      { id: 'hush', text: 'Get away without anybody raising the alarm.', end: true },
      { id: 'book', text: 'Let Nora fetch her account book on the way.' }],
    free: [
      { id: 'kinds', text: 'Take down guards with six kinds of weapon.' },
      { id: 'villa', text: 'Clear the villa of guards without an alarm.' }],
    'job-high': [{ id: 'dent', text: 'Finish without a dent in the car.', end: true }],
    'job-hold': [{ id: 'bare', text: 'Hold three waves without first aid or armour.' }],
    'job-cases': [{ id: 'quiet', text: 'Get all three cases without an alarm.' }]
  };
  var st = null, fresh = [], G = RP.Goals = { list: LIST };
  function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function here(id) { return st && st.m === RP.G.mission && !RP.G.over && (LIST[st.m.id] || []).filter(function (g) { return g.id === id; })[0]; }
  function lost(id) { return st.lost.indexOf(id) >= 0; }
  function own(m, id) { var o = RP.save.goals; return obj(o) && Object.prototype.hasOwnProperty.call(o, m) && Array.isArray(o[m]) ? o[m].indexOf(id) >= 0 : false; }
  G.has = own;
  G.count = function (m) { return LIST[m].filter(function (g) { return own(m, g.id); }).length; };
  // everything there is to earn: each extra goal, and each job's bronze, silver and gold. Only read from the save, never kept in it
  G.total = function () {
    var a = 0, b = 0; for (var m in LIST) { a += G.count(m); b += LIST[m].length; }
    RP.missions.order.forEach(function (id) { var d = RP.missions.list[id], r = RP.save.done[id], v = r && r.best; if (!d.job) return; b += 3; if (v > 0 && v < 1e9) a += { Bronze: 1, Silver: 2, Gold: 3 }[RP.Jobs.medal(d, v)] || 0; }); return [a, b];
  };
  G.tally = function () { var n = G.total(); return RP.t('Goals and medals: {a} of {b}', { a: n[0], b: n[1] }); };
  function put(m, id) {
    if (own(m, id)) return false;
    if (!obj(RP.save.goals)) RP.save.goals = {};
    if (!Array.isArray(RP.save.goals[m])) RP.save.goals[m] = [];
    RP.save.goals[m].push(id); fresh.push(id); RP.writeSave(); return true;
  }
  function say(line, g) { RP.emit('toast', RP.t(line, { g: RP.t(g.say || g.text) })); }   // (say: a shorter one for the line in play)
  function earn(id) { var g = here(id); if (!g || lost(id)) return; var now = st.did.indexOf(id) < 0; if (now) st.did.push(id); if (put(st.m.id, id) || now && RP.Day.wants(st.m, id)) say('Goal earned: {g}', g); }
  function lose(id) { var g = here(id); if (!g || lost(id)) return; st.lost.push(id); if (!own(st.m.id, id) || RP.Day.wants(st.m, id)) say('Goal lost: {g}', g); }

  // ------------------------------------------------------------------ the run (main.js): start, checkpoint, every step, the end
  G.start = function (m, was) {
    var k = was && obj(was.goals) ? was.goals : null, L = LIST[m.id] || [], from = !!was || m.from > 0, n = function (v) { return typeof v === 'number' && v > 0 && isFinite(v) ? v : 0; };
    st = { m: m, lost: [], did: [], alarm: false, close: 0, kinds: [], among: 0, blast: null };
    if (!from) { fresh = []; return; }
    if (!k || !Array.isArray(k.lost)) st.lost = L.filter(function (g) { return g.end; }).map(function (g) { return g.id; });
    else { st.lost = k.lost.filter(function (id) { return L.some(function (g) { return g.id === id; }); }); if (Array.isArray(k.did)) st.did = k.did.filter(function (id) { return L.some(function (g) { return g.id === id; }); }); st.alarm = k.alarm === true; st.close = n(k.close); if (Array.isArray(k.kinds)) st.kinds = k.kinds.filter(function (s) { return typeof s === 'string'; }); }
  };
  // (an alarm still going at a checkpoint is not remembered: the retry starts in the quiet, and that would be losing them for nothing)
  G.keep = function () { return st ? { lost: st.lost.slice(), did: st.did.slice(), alarm: st.alarm && RP.Alert.level === 0, close: st.close, kinds: st.kinds.slice() } : null; };
  G.step = function (dt) {
    var m = RP.G.mission, p = RP.G.player; if (!st || st.m !== m || RP.G.over || !p.alive) return;
    var x = p.pos.x, z = p.pos.z;
    // two seconds within arm's reach of a guest out on the terrace
    if (m.id === 'villa' && m.step === 1 && !m.hasLedger) { st.among = m.unseen && x < -146 && z > 42 && z < 64 && p.pos.y > 23 && RP.G.civilians.some(function (c) { return c.state === 'idle' && c.pos.distanceTo(p.pos) < 2.5; }) ? st.among + dt : 0; if (st.among >= 2) earn('guests'); }
    if (m.id === 'chase' && p.vehicle && p.vehicle.type === 'berlina' && Math.hypot(x - 1458, z + 56) < 16) earn('saloon');
    var car = p.vehicle || m.ride; if (m.id === 'job-high' && car && car.hp < 100) lose('dent');   // (m.ride: the car the run is driven in, jobs.js; a wreck counts, from inside or out)
    if (m.id === 'tail' && m.step > 0 && m.step < 4 && (p.speed > 2.7 || p.vehicle)) lose('stroll');   // (tail.js earns the other two)
    if (m.id === 'job-hold' && m.held >= 3) earn('bare');
    if (m.id === 'job-cases' && m.got === 3) earn('quiet');
  };
  G.earn = earn; G.lose = lose;   // (door.js: Nora was caught)
  // out of reach for the rest of this run without having been broken: seen before the party, past the town, too few men left
  function gone(id) {
    var m = st.m, step = m.step;
    if (id === 'guests') return !m.unseen || !!m.hasLedger || step > 1;
    if (id === 'saloon') return step > 3;
    if (id === 'eye') return step > 0 || !!m.tl && m.tl.wrong > 0;
    if (id === 'book') return step > 5 && !(m.own && m.own.book);
    if (id === 'sweep') return !m.unseen || step > 4;
    if (id !== 'nade' && id !== 'close') return false;
    var left = RP.G.guards.filter(function (g) { return g.alive; }).length + (m.late ? m.late.men.length : 0); (m.waves || []).slice((m.waveGuards || []).length).forEach(function (w) { left += w.length; });
    return left < (id === 'nade' ? 2 : 3 - st.close);
  }
  // (the one the assignment of the day asks for stands as it does in this run, however often it was earned before)
  function state(m, id, now) { if (now && st && st.m.id === m && RP.Day.wants(st.m, id)) return lost(id) ? 'off' : st.did.indexOf(id) >= 0 ? 'on' : gone(id) ? 'off' : ''; return own(m, id) ? 'on' : st && st.m.id === m && (lost(id) || gone(id)) ? 'off' : ''; }
  // where: '' the card (kept or not), 'pause' how each stands now, 'end' the results. A tick, a cross or an empty ring, and
  // on the last two a word as well
  function rows(id, where) {
    return LIST[id].map(function (g) {
      var s = where ? state(id, g.id, where === 'pause') : own(id, g.id) ? 'on' : '', w = where === 'end' ? (fresh.indexOf(g.id) >= 0 ? 'New' : s === 'off' ? 'Lost' : '') : where ? (s === 'on' ? 'Achieved' : s ? 'Lost' : 'Possible') : '';
      return '<span class="goal ' + s + '"><i>' + (s === 'on' ? '✓' : s ? '✕' : '') + '</i><span>' + g.text + '</span>' + (w ? '<b>' + w + '</b>' : '') + '</span>';
    }).join('');
  }
  function head(id) { return LIST[id].length > 1 ? 'Extra goals' : 'Extra goal'; }
  function fill(el, id, where) { el.hidden = !LIST[id]; el.innerHTML = LIST[id] ? '<div class="ghead">' + head(id) + '</div>' + rows(id, where) : ''; }
  // was it done in this very run, however often before (the assignment of the day, day.js)
  G.did = function (id, won) {
    var g = st && st.m === RP.G.mission && (LIST[st.m.id] || []).filter(function (g) { return g.id === id; })[0]; if (!g) return false;
    return g.end ? won && !lost(id) : id === 'lose' ? won && st.alarm && RP.Alert.level === 0 : st.did.indexOf(id) >= 0;
  };
  G.card = function (id) { return LIST[id] ? '<span class="goals"><span class="ghead">' + head(id) + '</span>' + rows(id) + '</span>' : ''; };
  G.paused = function () { fill(document.getElementById('pGoals'), RP.G.mission.id, 'pause'); };
  G.finished = function (won) {
    var m = RP.G.mission, box = document.getElementById('resGoals');
    if (won && st && st.m === m) {
      if (st.alarm && RP.Alert.level === 0 && LIST[m.id].some(function (g) { return g.id === 'lose'; })) put(m.id, 'lose');
      (LIST[m.id] || []).forEach(function (g) { if (g.end && !lost(g.id)) put(m.id, g.id); });
    }
    fill(box, m.id, 'end');
  };

  // ------------------------------------------------------------------ what happens in play
  function mine(info) { return info && (info.takedown || info.from && info.from.team === 'player'); }
  function atVilla(g) { return g.post && g.post.x < -125; }
  // off his feet or down for good: everybody one blast reaches falls in the same step of the game
  function floored(g, info) {
    if (!st || st.m.id !== 'piazza' || !mine(info) || !info.explosion) return;
    if (st.blast && st.blast.t === RP.G.time) { if (st.blast.g !== g) earn('nade'); } else st.blast = { t: RP.G.time, g: g };
  }
  RP.on('guardFloored', floored);
  RP.on('guardDown', function (g, info) {
    if (!st) return; var hand = !!info && !!(info.takedown || info.melee), id = st.m.id;
    if (id === 'villa') lose('hands');
    if (id === 'piazza' && mine(info)) {
      if (hand && ++st.close >= 3) earn('close'); floored(g, info);
    }
    if (id === 'free' && mine(info)) {
      var k = hand ? 'melee' : info.explosion ? 'blast' : info.bullet && info.weapon ? info.weapon.cat : null;
      if (k && st.kinds.indexOf(k) < 0) { st.kinds.push(k); if (st.kinds.length >= 6) earn('kinds'); }
    }
    if (id === 'free' && atVilla(g)) {
      if (RP.Alert.level > 0) lose('villa');
      else if (!(st.m.bounty || []).some(function (o) { return o.alive && atVilla(o); })) earn('villa');
    }
  });
  RP.on('alert', function (l) {
    if (!st || !(l > 0) || st.m !== RP.G.mission) return; st.alarm = true;
    if (st.m.id === 'job-cases') lose('quiet'); if (st.m.id === 'door') lose('hush');
    if (st.m.id === 'free' && (st.m.bounty || []).some(function (g) { return !g.alive && atVilla(g); }) && !own('free', 'villa')) lose('villa');
  });
  RP.on('shot', function (p) {
    if (!st) return; if (st.m.id === 'chase') lose('hush');
    if (st.m.id === 'piazza' && RP.Weapons.DEFS[p.cur].cat !== 'pistol') lose('pistol');
  });
  RP.on('heliDown', function () { if (st && st.m.id === 'chase') earn('heli'); });
  RP.on('toast', function (t) { if (st && st.m.id === 'job-hold' && (t === '+ Health' || t === '+ Armour')) lose('bare'); });
})();
