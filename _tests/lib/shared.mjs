// The test every game takes, at one size: it opens, starts, plays, pauses, comes back, starts over, and its saves are still there afterwards.
import { moved } from './play.mjs';

const shared = /^(BackRoom|br-|ol:|party:|lang:|stats:|news|theme|site|layout|seasons|looks:|__|miles|avatar|account|analytics|asc)/;
const number = v => (/^-?\d+(\.\d+)?$/.test(v) ? +v : null), json = v => { try { const o = JSON.parse(v); return o && typeof o === 'object' ? o : null; } catch { return null; } };

export async function sharedTest(t) {
  const S = t.spec, now = () => (S.now ? t.eval(S.now) : null);
  await t.fits('menu'); t.notBlank(await t.picture('menu'), 'on opening');
  // ---- start and play
  if (S.start) await S.start(t);
  if (S.playing) await t.needs(S.playing, 15000, 'it did not start');
  await t.fits('playing');
  const a = await t.picture('start'), f0 = await t.eval(() => __clk.frames), s0 = await now();
  await S.play(t);
  const b = await t.picture('played'), f1 = await t.eval(() => __clk.frames);
  t.notBlank(b, 'while playing'); const m = moved(a, b); t.log.push('moved ' + m.toFixed(4));
  t.check(m > (S.moved || 0.0008), 'the screen is frozen: nothing changed while playing'); if (!S.still) t.check(f1 > f0 + 5, 'the game stopped drawing');
  if (S.now) t.check(JSON.stringify(s0) !== JSON.stringify(await now()), 'playing changed nothing in the game');
  // ---- pause and come back
  if (S.pause && !(S.noPause || []).includes(t.size)) {
    await S.pause(t); if (S.paused) await t.needs(S.paused, 3000, 'it did not pause'); await t.fits('paused');
    if (S.now && !S.runsOn) { await t.run(300); const p0 = await now(); await t.run(1500); t.same(await now(), p0, 'it went on while paused'); }
    await S.resume(t); if (S.playing) await t.needs(S.playing, 5000, 'it did not come back from the pause');
  }
  // ---- the player leaves for another app for a while, and comes back
  // (three times: a game that starts one more loop at every return gets slower and slower)
  const loops = () => t.eval(() => __clk.waiting), n0 = await loops();
  for (const [gone, home] of [[3000, 500], [300, 100], [300, 100]]) { await t.eval(() => __clk.away(true)); await t.run(gone); await t.eval(() => __clk.away(false)); await t.run(home); }
  const n1 = await loops(); t.check(n1 < n0 + 3, `after leaving the app three times ${n1} game loops run side by side, before that ${n0}: it draws everything again and again`);
  if (S.back) await S.back(t); else if (S.paused && S.resume && await t.eval(S.paused)) await S.resume(t);
  if (S.playing) await t.needs(S.playing, 5000, 'it did not come back after the player left the app');
  if (S.more) { const c = await now(); await S.more(t); if (S.now) t.check(JSON.stringify(c) !== JSON.stringify(await now()), 'nothing happens any more after coming back'); }
  // ---- again from the start
  if (S.restart) { await S.restart(t); if (S.playing) await t.needs(S.playing, 15000, 'it did not start over'); if (S.fresh) t.check(await t.eval(S.fresh), 'starting over did not start from the beginning: ' + JSON.stringify(await now())); }
  // ---- everything the game saved is still there after the page is opened again
  if (S.toSave) await S.toSave(t);
  await t.run(1000); const was = await t.store(), seen = S.saved ? await t.eval(S.saved) : null; await t.load(true); const is = await t.store();
  for (const k of Object.keys(was)) {
    if (shared.test(k) || (S.passing || []).some(r => r.test(k))) continue;
    if (!(k in is)) { t.bad(`the save “${k}” was gone after opening the game again`); continue; }
    const n = number(was[k]), o = json(was[k]);
    if (n !== null) t.check(number(is[k]) !== null && number(is[k]) >= n, `the save “${k}” went from ${was[k]} to ${is[k].slice(0, 40)}`);
    else if (o && !Array.isArray(o)) { const q = json(is[k]); t.check(q, `the save “${k}” could not be read any more`); if (q) for (const f of Object.keys(o)) t.check(f in q, `the save “${k}” lost “${f}”`); }
  }
  for (const k of S.saves || []) t.check(k in was, `it never saved “${k}”`);
  if (S.saved) { if (S.savedAt) await S.savedAt(t); t.same(await t.eval(S.saved), seen, 'the save did not come back'); }
}
