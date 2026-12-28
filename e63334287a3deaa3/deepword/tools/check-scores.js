/*
 * Deepword's scoring and matching checks. Run after any change to index.html's answers-and-scoring region,
 * prompts.js, tools/curated/ or bank/:
 *     node check-scores.js            (exit 1 on any failure; --bank <dir>, --curated <dir> and --html <file> check
 *                                      other copies of ../bank/, curated/ and ../index.html; --only 2,5 runs just
 *                                      those checks)
 * The checks run side by side in a few processes, because the bank is big (one after another: --only 1,2,3,4,5,6,7,8,9,10).
 * It runs the game's own code (game.js) on every prompt with every bank file loaded and checks that:
 *   1 six values      every accepted answer of every prompt scores 10, 30, 50, 70, 90 or 100, with and without a
 *                     Seafloor find
 *   2 curated         the curated files pass `curate.js check`, every curated name in the bank files resolves, and
 *                     the bank files hold exactly what `curate.js apply` would write now
 *   3 placed by hand  on a curated prompt nothing scores under 70 unless a person put it there: a curated said
 *                     line in the first 30 places, a lure, or a hand-written answer of weight 3-5 that follows the
 *                     curated lines (never one under [deep] or [gem], and never an answer that came from data)
 *   4 daily           every `yes` line of curated/daily.txt meets the Daily rules; DAILY_POOLS in index.html names
 *                     real prompts, and an era that has not started yet is exactly the `yes` lines
 *   5 past picks      picksFor(day) for the days in fixtures/picks.json (recorded from the page before the first era and
 *                     before the year plan: { "YYYYMMDD": [8 prompt indices] }) is still what was recorded
 *   6 typos           the cases in fixtures/typos.txt (its format is at the top of that file)
 *   7 tiers           the blind cases in fixtures/tiers.txt (index | answer | allowed R values)
 *   8 plurals         no list a non-word prompt uses has two different answers one stray plural apart ("shark" and
 *                     "sharks", or "leaf" and "leaves", as two answers), apart from the hand-written pairs in
 *                     fixtures/plurals.txt
 *   9 no bank file    every prompt scored with no bank file loaded still gives six-value R
 *  10 year plan       calendar.txt passes `plan.js check`, ../plan.js is what it gives, and the page asks exactly the
 *                     calendar's eight questions on every planned day
 */
'use strict';
const fs = require('fs'), path = require('path');
const game = require('./game.js'), curate = require('./curate.js');
const argv = process.argv.slice(2), opt = n => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? path.resolve(argv[i + 1]) : null; };
const BANKDIR = opt('--bank') || path.join(__dirname, '..', 'bank'), CUR = opt('--curated') || path.join(__dirname, 'curated'), FIX = path.join(__dirname, 'fixtures');
const HTML = opt('--html') || undefined;
const SIX = new Set([10, 30, 50, 70, 90, 100]), DAY = '20261212';
const JSONOUT = argv.includes('--json');
let failed = 0;
function report(name, checked, fails, note) {
  if (JSONOUT) { console.log(JSON.stringify({ name, checked, fails, note })); if (fails.length) failed++; return; }
  if (fails.length) { failed++; console.log('FAIL ' + name + ': ' + fails.length + ' problem' + (fails.length > 1 ? 's' : '') + (checked != null ? ' in ' + checked.toLocaleString('en-US') + ' checked' : '')); for (const f of fails.slice(0, 25)) console.log('     ' + f); if (fails.length > 25) console.log('     … and ' + (fails.length - 25) + ' more'); }
  else console.log('ok   ' + name + (checked != null ? ': ' + checked.toLocaleString('en-US') + ' checked' : '') + (note ? ' (' + note + ')' : ''));
}
const rows = file => { // 'a | b | c' lines of a fixture, comments and blank lines left out
  const f = path.join(FIX, file); if (!fs.existsSync(f)) return null;
  return fs.readFileSync(f, 'utf8').split('\n').map((l, i) => ({ c: l.replace(/\r$/, '').split('|').map(s => s.trim()), ln: i + 1, raw: l.trim() })).filter(r => r.raw && r.raw[0] !== '#');
};
// ---- side by side: with no --only, start one process per group, then add their results up in order
const pick = n => { const i = argv.indexOf(n); return i >= 0 ? String(argv[i + 1] || '') : ''; };
const ONLY = pick('--only'), only = new Set(ONLY.split(',')), on = n => only.has(String(n));
const [PART, PARTS] = (pick('--part') || '0/1').split('/').map(Number), mine = (p, i) => i % PARTS === PART;
if (!ONLY) {
  // (each process holds the whole bank, about 3 GB: as many at a time as the free memory has room for)
  const groups = [['2,4', '0/1'], ['5,6,7,8,9,10', '0/1'], ['1', '0/2'], ['1', '1/2'], ['3', '0/1']], cp = require('child_process'), rs = [];
  const run = ([o, part]) => new Promise(done => {
    const c = cp.spawn(process.execPath, ['--max-old-space-size=8000', '--max-semi-space-size=64', __filename, ...argv, '--only', o, '--part', part, '--json'], { stdio: ['ignore', 'pipe', 'inherit'] }); let out = '';
    c.stdout.on('data', d => { out += d; }); c.on('close', code => { rs.push({ out, code }); done(); });
  });
  const lane = async () => { while (groups.length) await run(groups.shift()); };
  Promise.all(Array.from({ length: Math.max(1, Math.min(4, Math.floor(require('os').freemem() / 3.5e9))) }, lane)).then(() => {
    const by = new Map(); let bad = false;
    for (const r of rs) {
      let end = false;
      for (const l of r.out.split('\n').filter(Boolean)) { const o = JSON.parse(l); if (o.end) { end = true; continue; } const b = by.get(o.name); if (b) { b.checked += o.checked; b.fails.push(...o.fails); } else by.set(o.name, o); }
      if (!end) bad = true;
    }
    for (const o of [...by.values()].sort((a, b) => parseInt(a.name) - parseInt(b.name))) report(o.name, o.checked, o.fails, o.note);
    if (bad) console.log('FAIL a group of checks stopped before its end (its error is above)');
    console.log(failed || bad ? 'FAILED: ' + failed + ' of 10 checks' : 'ALL OK');
    process.exit(failed || bad ? 1 : 0);
  });
  return;
}
const g = game.load({ bank: BANKDIR, html: HTML });           // the bank as it is on disk
const byB = new Map(g.P.map(p => [p.b, p]));

// ---- 1 six values
if (on(1)) {
  const fails = []; let n = 0;
  for (const p of g.P.filter(mine)) for (const e of g.entriesOf(p)) for (const seed of ['', DAY]) {
    n++; const R = g.rarityOf(p, e, seed);
    if (!SIX.has(R) || g.pointsFor(R) !== R) fails.push('#' + p.b + ' ' + p.q + ': ' + e.raw + ' scores ' + R);
  }
  report('1 six values', n, fails);
}
// ---- 2 curated files and the bank agree; 3 nothing under 70 unless a curated line put it there
const needs = on(2) || on(4), h = needs && game.load({ bank: BANKDIR, rank: false, articles: false, html: HTML }), C = needs && curate.readCurated(h, CUR), RES = needs && curate.compileAll(h, C);
if (on(2)) {
  const fails = C.errors.slice(); for (const R of RES.values()) fails.push(...R.errors);
  let n = C.files;
  for (const key of g.lists) {
    // (q, the names guess() leaves alone, comes from guard.js at apply time, and a prompt's fa from a data feed at
    // build time, not from the curated files: both are left out of the comparison)
    const built = r => { const o = Object.assign({}, r, { q: '' }), p = {}; for (const i in r.p || {}) { const x = Object.assign({}, r.p[i]); delete x.fa; if (Object.keys(x).length) p[i] = x; } o.p = p; return o; };
    // (curate.js compile carries both over from the bank's own rank line, so they are left out on both sides)
    const want = RES.has(key) ? curate.rankLine(key, built(RES.get(key).payload)) : '', have = g.RANK[key] ? curate.rankLine(key, built(g.RANK[key])) : '';
    if (want !== have) fails.push('bank/' + g.index[key][0] + '.js: its curated part is not what tools/curated/ gives now (run node tools/curate.js apply)');
    const r = g.RANK[key]; if (!r) continue;
    const map = new Map(); for (const e of g.all(key)) for (const a of e.al) if (!map.has(a)) map.set(a, e);
    const names = (s, where) => { for (const t of String(s || '').split(';')) { const a = g.norm(t.split('|')[0]); if (!a) continue; n++; if (!map.has(a)) fails.push('bank/' + g.index[key][0] + '.js ' + where + ': "' + a + '" is not an answer of the list'); } };
    names(r.s, 's'); names(r.l, 'l'); names(r.g, 'g'); names(r.x, 'x');
    // a guard name does something on a prompt that does not take it already (a list's answer can still be one a
    // prompt's filter keeps out, where a guess could turn it into another answer); one every prompt takes is stale
    const qps = g.promptsOf(key).filter(p => !p.words).concat(g.makePrompt({ q: '\u0001q', L: key, f: '' }));
    const takenByAll = a => qps.every(p => { const e = g.check(p, a); return !!e && (g.check.how === 'exact' || g.check.how === 'same'); });
    for (const t of String(r.q || '').split(';')) { const a = g.norm(t); if (!a) continue; n++; if (map.has(a) && takenByAll(a)) fails.push('bank/' + g.index[key][0] + '.js q: "' + a + '" is taken by every prompt of the list, so leaving it to the buttons does nothing (run node tools/curate.js apply)'); }
    for (const i in r.p || {}) { if (!byB.has(+i) || byB.get(+i).L !== key) fails.push('bank/' + g.index[key][0] + '.js: prompt ' + i + ' is not on this list'); for (const f of ['s', 'l', 'g', 'x', 'fa']) names(r.p[i][f], 'p[' + i + '].' + f); }
    const count = g.all(key).length; if (count !== g.index[key][1]) fails.push('bank/index.js: ' + key + ' says ' + g.index[key][1] + ' answers, the files give ' + count + ' (run node tools/curate.js apply)');
  }
  report('2 curated', n, fails, RES.size + ' curated lists');
}
if (on(3)) {
  const fails = []; let n = 0, prompts = 0;
  for (const p of g.P) {
    const r = g.RANK[p.L]; if (!r || p.L === '@words') continue;
    const names = s => String(s || '').split(';').map(t => g.norm(t.split('|')[0])).filter(Boolean);
    const own = r.p && r.p[p.b], named = new Set(names(r.s).concat(own ? names(own.s) : []));
    if (!named.size) continue;
    prompts++;
    const map = g.mapOf(p), find = a => g.byN(p).get(a) || map.get(a), by = new Set(), deep = new Set();
    for (const a of named) { const e = find(a); if (e) by.add(e.n); }
    for (const a of names(r.x).concat(names(r.g), own ? names(own.x) : [], own ? names(own.g) : [])) { const e = find(a); if (e) deep.add(e.n); }
    for (const e of g.entriesOf(p)) {
      const i = g.rankInfo(p, e, ''); if (i.R >= 70) continue; n++;
      if (i.lure) continue;
      if (deep.has(e.n) && !by.has(e.n)) { fails.push('#' + p.b + ' ' + p.q + ': ' + e.raw + ' is under [deep] or [gem] and scores ' + i.R); continue; }
      const line = by.has(e.n), topup = e.core && e.w >= 3;
      if (!(i.pos >= 1 && i.pos <= 30 && (line || topup))) fails.push('#' + p.b + ' ' + p.q + ': ' + e.raw + ' scores ' + i.R + ' (place ' + i.pos + ') and no person put it there');
    }
  }
  report('3 placed by hand', n, fails, prompts + ' curated prompts');
}
// ---- 4 daily
if (on(4)) {
  const D = curate.dailyCheck(h, C, RES), fails = D.errors.slice(), today = g.dayKey(new Date());
  const yes = new Set(D.yes.map(p => p.i)); let n = D.rows.length;
  const eras = (g.DAILY_POOLS || []).slice().sort((a, b) => a[0] < b[0] ? -1 : 1);
  eras.forEach((era, k) => {
    if (!Array.isArray(era) || !/^\d{8}$/.test(era[0]) || !Array.isArray(era[1])) { fails.push('DAILY_POOLS: era ' + k + ' is not [\'YYYYMMDD\',[indices]]'); return; }
    for (const i of era[1]) { n++; if (!Number.isInteger(i) || !g.P[i]) fails.push('DAILY_POOLS ' + era[0] + ': ' + i + ' is not a prompt'); }
    if (era[0] > today && k === eras.length - 1) {
      const set = new Set(era[1]);
      for (const i of set) if (!yes.has(i)) fails.push('DAILY_POOLS ' + era[0] + ' (not started yet): prompt ' + i + ' is not a passing `yes` in curated/daily.txt');
      for (const i of yes) if (!set.has(i)) fails.push('DAILY_POOLS ' + era[0] + ' (not started yet): `yes` prompt ' + i + ' is missing (node tools/curate.js daily prints the era)');
    }
  });
  report('4 daily', n, fails, D.exists ? D.yes.length + ' yes prompts, ' + eras.length + ' era' + (eras.length === 1 ? '' : 's') : 'no daily.txt yet, ' + eras.length + ' eras');
}
// ---- 5 past picks
if (on(5)) {
  const f = path.join(FIX, 'picks.json'), fails = []; let n = 0;
  if (!fs.existsSync(f)) fails.push('fixtures/picks.json is missing');
  else {
    const rec = JSON.parse(fs.readFileSync(f, 'utf8')), first = (g.DAILY_POOLS || []).map(e => e[0]).sort()[0] || '99999999';
    for (const day in rec) { if (day >= first) continue; n++; const got = g.picksFor(day); if (JSON.stringify(got) !== JSON.stringify(rec[day])) fails.push(day + ': picksFor gives ' + JSON.stringify(got) + ', recorded ' + JSON.stringify(rec[day])); }
    if (!n) fails.push('no recorded day falls before the first era');
  }
  report('5 past picks', n, fails);
}
// ---- 6 typos
if (on(6)) {
  const rs = rows('typos.txt'), fails = []; let n = 0;
  const KINDS = ['exact', 'same', 'fix', 'count', 'button', 'deep', 'no', 'nothing'];
  if (!rs) fails.push('fixtures/typos.txt is missing');
  else for (const r of rs) {
    const [idx, typed, expect, ans] = r.c, p = byB.get(+idx), at = 'typos.txt:' + r.ln + ': #' + idx + ' "' + typed + '" ';
    if (r.c.length < 4 || !p || KINDS.indexOf(expect) < 0) { fails.push('typos.txt:' + r.ln + ': a line is index | typed | ' + KINDS.join('/') + ' | answer | note'); continue; }
    n++;
    const want = ans === '-' ? null : g.mapOf(p).get(g.norm(ans));
    if (ans !== '-' && !want) { fails.push(at + 'the answer "' + ans + '" is not accepted by this prompt'); continue; }
    if (ans === '-' && expect !== 'no' && expect !== 'nothing') { fails.push(at + 'needs an answer'); continue; }
    const got = g.check(p, typed), how = g.check.how, sug = g.suggest(p, typed), offered = want ? sug.some(e => e.n === want.n) : false;
    const said = got ? 'counted as ' + got.raw + ' (' + how + ')' : 'not counted' + (sug.length ? ', buttons: ' + sug.map(e => e.raw + (sug.deep === e ? ' [deep]' : '')).join(', ') : ', no button');
    let ok;
    if (expect === 'count') ok = !!got && got.n === want.n;
    else if (expect === 'exact' || expect === 'same' || expect === 'fix') ok = !!got && got.n === want.n && how === expect;
    else if (expect === 'button') ok = !got && offered;
    else if (expect === 'deep') ok = !got && offered && !!sug.deep && sug.deep.n === want.n;
    else if (expect === 'no') ok = want ? (!got || got.n !== want.n) : !got;
    else ok = !got && !sug.length;
    if (!ok) fails.push(at + 'should be ' + expect + (want ? ' ' + want.raw : '') + ', but it was ' + said);
  }
  report('6 typos', n, fails);
}
// ---- 7 tiers
if (on(7)) {
  const rs = rows('tiers.txt'), fails = []; let n = 0;
  if (!rs) fails.push('fixtures/tiers.txt is missing');
  else for (const r of rs) {
    const [idx, ans, allowed] = r.c, p = byB.get(+idx), ok = String(allowed || '').split(/[\s,]+/).filter(Boolean).map(Number);
    if (r.c.length < 3 || !p || !ok.length || ok.some(v => !SIX.has(v))) { fails.push('tiers.txt:' + r.ln + ': a line is index | answer | allowed R values (of 10 30 50 70 90 100)'); continue; }
    n++;
    const e = g.check(p, ans);
    if (!e) { fails.push('tiers.txt:' + r.ln + ': #' + idx + ' "' + ans + '" is not accepted (allowed ' + ok.join(' ') + ')'); continue; }
    for (const seed of ['', DAY]) { const R = g.rarityOf(p, e, seed); if (ok.indexOf(R) < 0) { fails.push('tiers.txt:' + r.ln + ': #' + idx + ' ' + p.q + ': "' + ans + '" scores ' + R + (seed ? ' as the Seafloor find of ' + seed : '') + ', allowed ' + ok.join(' ')); break; } }
  }
  report('7 tiers', n, fails);
}
// ---- 8 plurals
if (on(8)) {
  const allow = new Set((rows('plurals.txt') || []).map(r => r.c.slice(0, 3).join('|'))), fails = []; let n = 0;
  const wordLists = new Set(g.P.filter(p => p.words).map(p => p.L)), lists = [...new Set(g.P.map(p => p.L))].filter(L => !wordLists.has(L));
  for (const L of lists) {
    const map = new Map(); for (const e of g.all(L)) for (const a of e.al) if (!map.has(a)) map.set(a, e);
    const more = a => /[^aeiou]y$/.test(a) && a.length > 3 ? [a.slice(0, -1) + 'ies'] : a.endsWith('fe') && a.length > 3 ? [a.slice(0, -2) + 'ves'] : a.endsWith('f') && a.length > 2 ? [a.slice(0, -1) + 'ves'] : [];
    for (const [a, e] of map) for (const v of [a + 's', a + 'es'].concat(more(a))) {
      n++; const o = map.get(v);
      if (o && o !== e && !allow.has(L + '|' + a + '|' + v)) fails.push(L + ': "' + a + '" is ' + e.raw + ' but "' + v + '" is ' + o.raw);
    }
  }
  report('8 plurals', n, fails, allow.size + ' pairs allowed');
}
// ---- 9 no bank file
if (on(9)) {
  const z = game.load({ bank: BANKDIR, files: 'none', html: HTML }), fails = []; let n = 0;
  for (const p of z.P) for (const e of z.entriesOf(p)) { n++; const R = z.rarityOf(p, e, DAY); if (!SIX.has(R)) fails.push('#' + p.b + ' ' + p.q + ': ' + e.raw + ' scores ' + R + ' with no bank file'); }
  report('9 no bank file', n, fails, z.P.length + ' prompts');
}
// ---- 10 year plan
if (on(10)) {
  const plan = require('./plan.js'), { days, errors: fails } = plan.read(); plan.check(days, fails, g.index);
  if (!days.length) fails.push('calendar.txt has no days');
  for (const d of days) { const got = g.picksFor(d.day), want = d.q.map(x => x.i); if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(d.day + ': the page asks ' + JSON.stringify(got) + ', the calendar says ' + JSON.stringify(want) + ' (run node plan.js)'); }
  report('10 year plan', days.length, fails, days.length ? days[0].day + ' to ' + days[days.length - 1].day : '');
}
if (JSONOUT) console.log('{"end":1}');
else console.log(failed ? 'FAILED: ' + failed + ' of the ' + only.size + ' checks run' : 'ALL OK (checks ' + ONLY + ')');
process.exitCode = failed ? 1 : 0;
