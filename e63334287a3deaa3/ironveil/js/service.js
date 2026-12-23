/* WWII: Frontline: your service record for the campaign: missions finished, points and a name that goes with them, and three small
   challenges a day. The same code and look as Warzone's record (js/record.js), with a save of its own (campaign only).
   FOR LOOKING AT ONLY. Nothing here makes a soldier stronger, opens anything or is sold, and nothing is lost by staying away.
   SAVED on this browser: localStorage 'ironveil:service' = {v: 1, m missions finished, w of those without a retry, k men you brought down,
   q of those silently, p points, day, c} (day and c as in js/record.js). Resetting the story leaves it.
   WHAT COUNTS: a mission finished, from the start or carried on from a checkpoint. A challenge about the whole mission (without the Thompson,
   without a grenade) counts only if it was played from its start without the page being opened again in between: what you used before that is not known. */
'use strict';
(() => {
  const MO = window.MO; if (MO.mp || !MO.record) return; const M = MO.mission, T = (s, v) => MO.T(s, v);
  const PTS = { mission: 100, grade: 20, task: 150 };      // points: a mission finished, each step of its grade above the lowest, a challenge
  const RANKS = [[0, 'New Arrival'], [300, 'Steady Hand'], [900, 'Night Walker'], [1800, 'Pathfinder'], [3000, 'Wire Cutter'], [4800, 'Bridge Holder'], [7200, 'Gun Breaker'], [10500, 'Old Hand'], [15000, 'One of the Twelve']];
  /* one from each row a day (js/record.js). All of them can be done in any mission, so also by someone who has only the first.
     e: {t: 'down', head, gun, quiet} or {t: 'match', clean, grade, acc, smg, nade} (a mission finished) */
  const down = (f) => (e) => e.t === 'down' && f(e), fin = (f) => (e) => e.t === 'match' && f(e), POOL = [
    [['Finish a mission', 1, fin(() => true)], ['Finish a mission without a retry', 1, fin((e) => e.clean)], ['Finish 2 missions', 2, fin(() => true)], ['Finish a mission with the grade Clean or better', 1, fin((e) => e.grade >= 3)]],
    [['Bring down 15 soldiers', 15, down(() => true)], ['Finish a mission without firing the Thompson', 1, fin((e) => e.whole && !e.smg)], ['Bring down 5 with a shot to the head', 5, down((e) => e.head)], ['Bring down 8 with the rifle', 8, down((e) => e.gun === 'rifle')]],
    [['Take 2 soldiers silently', 2, down((e) => e.quiet)], ['Finish a mission without throwing a grenade', 1, fin((e) => e.whole && !e.nade)], ['Finish a mission with 40% accuracy or better', 1, fin((e) => e.acc >= 0.4)]]];
  const REC = MO.service = MO.record({ key: 'ironveil:service', ranks: RANKS, pool: POOL, task: PTS.task, fields: ['m', 'w', 'k', 'q', 'p'], top: 'The highest there is', up: 'Now known as {r}.',
    line: (o, n) => (o.m ? T('Missions finished: {m}. Without a retry: {w}. Taken silently: {q}.', { m: n(o.m), w: n(o.w), q: n(o.q) }) : T('Finish a mission to start your record.')) });
  REC.PTS = PTS;
  let was = null, used = { whole: false, smg: 0, nade: 0 }, fell = null;
  /* a mission starts (mission.js begin()): from: 'top', 'cp' (a retry) or 'save' (carried on after the page was opened again) */
  REC.start = (from) => { if (from !== 'cp') { REC.clear(); was = REC.read().p; used = { whole: from === 'top', smg: 0, nade: 0 }; } };
  MO.on('shot', (x, z) => { const p = MO.player.pos; if (x === p.x && z === p.z && MO.weapon.name.indexOf('THOMPSON') >= 0) used.smg++; });      // (a blast says 'shot' too, but not from where you stand)
  MO.on('nade', () => { used.nade++; });
  MO.on('kill', (s) => { fell = s; });
  MO.on('hit', (head, killed, quiet) => { if (!killed || was === null) return; const o = REC.read(); o.k++; if (quiet) o.q++; REC.mark(o, { t: 'down', head: !!head, gun: fell && fell.kill ? fell.kill.gun : '', quiet: !!quiet }); REC.write(o); });      // (only your own hits say so: the squad's men down are not yours)
  /* the mission is done (mission.js complete()): grade 0 to 5, acc 0 to 1 */
  REC.finish = (grade, acc) => { REC.done(0, 0); if (was === null) return; const from = was, o = REC.read(), clean = M.retries === 0; was = null; o.m++; if (clean) o.w++; o.p += PTS.mission + PTS.grade * grade;
    REC.mark(o, { t: 'match', clean: clean, grade: grade, acc: acc, whole: used.whole, smg: used.smg, nade: used.nade }); REC.write(o); REC.done(from, o.p); };
})();
