#!/usr/bin/env node
// The site's tests. What they check and how to add one: _docs/site/tests.md
//   node _tests/run.mjs                      every game
//   node _tests/run.mjs spire coil           only these
//   node _tests/run.mjs --changed            only the games this branch touches (against origin/main; --changed=<commit> for another)
//   --times=10   each test ten times: they must all end the same way        --prove   break each game on purpose: its test has to notice
//                (--prove="part of its name": only that one)
//   --seeds=5    each test five times, each time with other random numbers: none may need the usual ones        --seed=3   only the third of those
//   --only=shared | rules | online           one kind        --size=phone | all (computer when not said)        --workers=3        --part=1/4
//   --list       every game and what tests it has            --out=file.json    SHOTS=folder saves the pictures it looked at
// Nothing here reaches the internet beyond the code libraries, so no test can touch the live database or a real player.
// Exit code: 0 all fine, 1 a test failed, 2 the tests themselves broke.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { GAMES, TESTS, launch, serve } from './lib/site.mjs';
import { Play, Stop } from './lib/play.mjs';
import { sharedTest } from './lib/shared.mjs';
import { onlineTest } from './lib/online.mjs';
import { changedFiles, gamesFor } from './lib/changed.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.length ? v.join('=') : true]; })), names = args.filter(a => !a.startsWith('--'));
const die = m => { console.error(m); process.exit(2); }, KNOWN = ['changed', 'times', 'prove', 'only', 'size', 'workers', 'part', 'list', 'out', 'rule', 'dry', 'seeds', 'seed'];
for (const k of Object.keys(opt)) if (!KNOWN.includes(k)) die('No such option: --' + k);
const unknown = names.filter(n => !GAMES.includes(n)); if (unknown.length) die('No such game folder: ' + unknown.join(', '));

const specs = {}; for (const g of GAMES) { const f = path.join(TESTS, 'games', g + '.mjs'); if (fs.existsSync(f)) specs[g] = (await import(f)).default; }
if (opt.list) {
  for (const g of GAMES) { const s = specs[g]; console.log(g.padEnd(20), !s ? 'no test yet' : [s.play ? 'shared' : '', s.online ? 'online' : '', ...Object.keys(s.rules || {})].filter(Boolean).join(' | ') + (s.breaks ? `  (${s.breaks.length} proofs)` : '')); }
  const have = GAMES.filter(g => specs[g]); console.log(`${have.length} of ${GAMES.length} games have a test, ${have.filter(g => specs[g].rules).length} have rules of their own.`); process.exit(0);
}
let list = names.length ? names : GAMES;
if (opt.changed) { const files = changedFiles(opt.changed === true ? undefined : opt.changed), why = gamesFor(files); list = GAMES.filter(g => why[g] && (!names.length || names.includes(g))); console.log(list.length ? `This change touches ${list.length === GAMES.length ? 'something every game shares: all ' + GAMES.length : list.length} game${list.length > 1 ? 's' : ''}${list.length < 12 ? ': ' + list.join(', ') : ''}.` : 'This change touches no game.'); }
const none = list.filter(g => !specs[g]); list = list.filter(g => specs[g]);
const [part, parts] = (opt.part || '1/1').split('/').map(Number); list = list.filter((_, i) => i % parts === part - 1);

// ---- the jobs: one game, one test, one size
// (owner decision, December 2026: only the computer size for now; the phone tests stay, and --size=phone or --size=all runs them)
const SIZE = opt.size || 'computer', jobs = [], left = [], wants = k => !opt.only || opt.only === k, sizeOk = z => { const ok = SIZE === 'all' || SIZE === z; if (!ok) left.push(z); return ok; };
for (const g of list) {
  const s = specs[g];
  if (opt.prove) { for (const b of s.breaks || []) if ((opt.prove === true || b.name.includes(opt.prove)) && sizeOk(b.size || 'computer')) jobs.push({ g, kind: 'prove', name: b.name, brk: b, size: b.size || 'computer' }); continue; }
  if (wants('shared') && s.play && !opt.rule) for (const z of s.sizes || ['computer', 'phone']) if (sizeOk(z)) jobs.push({ g, kind: 'shared', name: 'shared', size: z });
  if (wants('online') && s.online && !opt.rule) for (const z of s.online.sizes || ['computer']) if (sizeOk(z)) jobs.push({ g, kind: 'online', name: 'online', size: z });
  if (wants('rules')) for (const [n, r] of Object.entries(s.rules || {})) if (!opt.rule || n === opt.rule) for (const z of r.sizes || [r.size || 'computer']) if (sizeOk(z)) jobs.push({ g, kind: 'rules', name: n, size: z });
}
if (opt.dry) { jobs.forEach(j => console.log(j.g, j.name, j.size)); process.exit(0); }
if (!jobs.length) { console.log('Nothing to test.'); if (none.length) console.log('No test yet: ' + none.join(', ')); process.exit(0); }

const testOf = (s, name) => (name === 'shared' ? sharedTest : name === 'online' ? onlineTest : typeof s.rules[name] === 'function' ? s.rules[name] : s.rules[name].test);
async function once(browser, site, j, name) {
  const s = specs[j.g], t = new Play(j.g, j.size, s.rules && s.rules[name] ? { ...s, ...(s.rules[name].spec || {}), numbers: j.numbers } : { ...s, numbers: j.numbers }), limit = (s.limit || 120) * 1000 * Math.min(5, Math.max(1, os.loadavg()[0] / os.cpus().length)); let timer;   // (only against hanging: longer on a busy machine)
  try {
    await Promise.race([(async () => { await t.open(browser, site); await testOf(s, name)(t, browser, site); })(), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`took more than ${limit / 1000} s`)), limit); })]);
  } catch (e) { if (!(e instanceof Stop)) t.bad('stopped: ' + String(e.message || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); }
  clearTimeout(timer); await t.close(); return t;
}

process.on('SIGTERM', () => process.exit(143));   // (stopped from outside: say nothing more. Playwright would only close the browser, and every test left would "fail")
const sound = {};   // --prove: the unbroken game has to pass the same test first
const times = +opt.seeds || +opt.times || 1, queue = [], results = [], plain = await serve(), T0 = Date.now();
for (let i = 0; i < times; i++) for (const j of jobs) queue.push({ ...j, run: i, numbers: opt.seeds ? i + 1 : +opt.seed || 0 });
const total = queue.length; let done = 0;
async function worker() {
  let b = await launch(), used = 0;
  for (let j; (j = queue.shift());) {
    if (!b.isConnected() || ++used > (list.length * times > 8 ? 8 : 25)) { await b.close().catch(() => {}); b = await launch(); used = 1; }
    const t0 = Date.now(); let why, note = '';
    if (j.kind === 'prove') {                       // a copy of the game with one thing broken: the test it names has to fail
      const B = j.brk; let hit = 0; const patch = {}; const file = (specs[j.g].dir ? specs[j.g].dir + '/' : '') + (B.file || 'index.html'), rel = path.posix.normalize((await import('./lib/site.mjs')).dirOf(j.g) + '/' + file);
      patch[rel] = s => { const n = s.split(B.find).length - 1; hit = Math.max(hit, n); return s.split(B.find).join(B.put); };
      const test = B.test || 'shared', first = await (sound[[j.g, test, j.size, j.numbers]] ||= once(b, plain, j, test)), site = await serve(patch), t = await once(b, site, j, test); site.close();
      why = first.why.length ? ['the test fails without breaking anything: ' + first.why[0]] : !hit ? [`the line to break is no longer in ${file}: update this proof`] : t.why.length ? (/has been closed|Target closed|^took more than/.test(t.why[0].replace('stopped: ', '')) ? ['the run was cut off, so this proves nothing: ' + t.why[0]] : []) : ['the game was broken on purpose and the test did not notice']; note = t.why[0] || '';
    } else { let t = await once(b, plain, j, j.name); why = t.why; note = t.log.join(', '); }
    // faults that are on the bug list already (`known` in the game's file) are named but don't fail the run: only something new does
    let known = []; if (j.kind !== 'prove') { const K = (specs[j.g].known || []).filter(k => (!k.size || k.size === j.size) && (!k.test || k.test === j.name)); known = K.filter(k => why.some(w => w.includes(k.has))); why = why.filter(w => !K.some(k => w.includes(k.has))); }
    known.forEach(k => { k.seen = true; }); if (!why.length) (specs[j.g].known || []).forEach(k => { if ((!k.size || k.size === j.size) && (!k.test || k.test === j.name)) k.tried = true; });
    results.push({ game: j.g, test: j.name, kind: j.kind, size: j.size, run: j.run, ms: Date.now() - t0, why, note }); done++;
    if (why.length) console.log(`FAIL ${j.g} · ${j.name} (${j.size})${opt.seeds ? ' --seed=' + j.numbers : times > 1 ? ' run ' + (j.run + 1) : ''}\n     ${why.slice(0, 8).join('\n     ')}`);
    else if (process.env.LOUD || opt.prove) console.log(`ok   ${j.g} · ${j.name} (${j.size}) ${((Date.now() - t0) / 1000).toFixed(1)} s${note ? '  [' + note + ']' : ''}`);
  }
  await b.close().catch(() => {});
}
try { await Promise.all(Array.from({ length: Math.min(jobs.length * times, +opt.workers || Math.max(1, Math.min(4, os.cpus().length - 1))) }, worker)); } catch (e) { console.error(e); process.exit(2); }
plain.close();

// ---- what came out
const key = r => `${r.game} · ${r.test} (${r.size})`, by = {}; results.forEach(r => (by[key(r)] ||= []).push(r));
const bad = Object.values(by).filter(l => l.some(r => r.why.length)), luck = bad.filter(l => l.some(r => !r.why.length));
if (luck.length) { console.log(opt.seeds ? '\nOnly with some random numbers:' : '\nNot the same every time:'); luck.forEach(l => console.log(`  ${key(l[0])}: failed ${l.filter(r => r.why.length).length} of ${l.length}`)); }
const old = list.flatMap(g => (specs[g].known || []).map(k => ({ g, k })));
for (const { g, k } of old) if (k.seen) console.log(`known ${g}: ${k.bug || k.has}`); else if (k.tried && !opt.only && (SIZE === 'all' || k.size === SIZE) && !opt.rule && !opt.prove) console.log(`FIXED? ${g}: “${k.has}” did not happen any more. Take its line out of _tests/games/${g}.mjs and _docs/site/test-bugs.md.`);
const games = new Set(results.map(r => r.game)), badGames = new Set(bad.map(l => l[0].game));
if (none.length && (names.length || opt.changed)) console.log('No test yet: ' + none.join(', '));
console.log(`\n${games.size} games, ${Object.keys(by).length} ${opt.prove ? 'proofs' : 'tests'}${times > 1 ? ` × ${times}` : ''}: ${bad.length ? `${bad.length} failed (${[...badGames].join(', ')})` : 'all fine'}. ${Math.round((Date.now() - T0) / 1000)} s.`);
if (left.length) console.log(`(${left.length} ${left.every(z => z === left[0]) ? left[0] : 'other'} ${opt.prove ? 'proofs' : 'tests'} not run: --size=all runs every size)`);
if (opt.out) fs.writeFileSync(opt.out, JSON.stringify(results, null, 1));
process.exit(bad.length ? 1 : 0);
