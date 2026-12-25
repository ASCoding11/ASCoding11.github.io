#!/usr/bin/env node
// Do the controls of a game work and feel right? What this checks and how to add a game: _docs/site/controls.md
//   node _tests/controls.mjs                    every game in _tests/controls/
//   node _tests/controls.mjs shell-crackers     only these        --only=pad|keys|touch|own    --size=computer|phone|sideways    --prove   break it on purpose
// It uses the same page clock as run.mjs, so "how many frames from the press to the action" is exact, however slow this machine is.
import fs from 'node:fs'; import path from 'node:path';
import { TESTS, GAMES, launch, serve } from './lib/site.mjs';
import { Play, Stop } from './lib/play.mjs';
import { CHECKS } from './lib/controls.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.length ? v.join('=') : true]; })), names = args.filter(a => !a.startsWith('--'));
const DIR = path.join(TESTS, 'controls'), all = fs.readdirSync(DIR).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)), list = names.length ? names : all;
for (const g of list) if (!all.includes(g) || !GAMES.includes(g)) { console.error('No control test for ' + g); process.exit(2); }
// the same faults put into every game that names none of its own
const BREAKS = [
  { name: 'the stick only listens right on it', find: "::before{content:'';position:absolute;inset:-26px", put: '::before{position:absolute;inset:-26px', test: 'thumbs' },
  { name: 'Cmd leaves a key down', find: 'Controls.letGo(', put: "addEventListener('blur',", test: 'keys' },
  { name: 'a press waits for the next frame', find: 'PAD.poll();', put: '', test: 'controller: plug in and play' }
];
const PAD = fs.readFileSync(path.join(TESTS, 'lib', 'pad.js'), 'utf8'), jobs = [];
for (const g of list) {
  const s = (await import(path.join(DIR, g + '.mjs'))).default;
  const own = Object.entries(s.also || {}).map(([name, o]) => ({ kind: 'own', name, sizes: o.sizes || ['computer'], run: o.run || o }));   // a fault only this game had
  for (const c of [...CHECKS, ...own]) if ((!opt.only || opt.only === c.kind) && !(s.skip || {})[c.name]) for (const size of c.sizes) if ((!opt.size || opt.size === size) && (!s.sizes || s.sizes.includes(size)) && (!c.needs || c.needs(s))) {
    if (opt.prove) { for (const b of s.breaks || BREAKS) if (b.test === c.name && (b.size || c.sizes[0]) === size) jobs.push({ g, s, c, size, brk: b }); } else jobs.push({ g, s, c, size });
  }
}
let bad = 0; const plain = await serve(), queue = jobs.slice(), out = [];
async function one(b, j) {
  let site = plain;
  if (j.brk) { const f = 'e63334287a3deaa3/' + (j.brk.shared || j.g + '/' + (j.brk.file || 'index.html')); let hit = false; site = await serve({ [f]: s => { hit = s.includes(j.brk.find); return s.replace(j.brk.find, () => j.brk.put); } }); site.hit = () => hit; }
  const t = new Play(j.g, j.size, { ...j.s, start: null }); let timer; t.S = j.s; t.notes = [];
  try {
    await Promise.race([(async () => {
      const open = b.newContext.bind(b), ctxs = { newContext: async o => { const c = await open(o); await c.addInitScript({ content: PAD }); return c; } };
      await t.open(ctxs, site); await j.c.run(t, j.s);
    })(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('took more than 150 s')), 150000); })]);
  } catch (e) { if (!(e instanceof Stop)) t.bad('stopped: ' + String(e.message || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); }
  clearTimeout(timer); if (process.env.SHOTS && t.page) { try { await t.picture(j.c.name.replace(/\W+/g, '-')); } catch (e) {} } await t.close(); if (site !== plain) { if (!site.hit()) t.miss = true; site.close(); }
  return t;
}
async function worker() {
  const b = await launch();
  for (let j; (j = queue.shift());) {
    const t = await one(b, j), id = `${j.g} · ${j.size} · ${j.c.name}`;
    if (j.brk) { const ok = !t.miss && t.why.length; if (!ok) bad++; out.push(`${ok ? 'noticed ' : 'MISSED  '} ${id} · ${j.brk.name}${t.miss ? ' (the code it breaks is not there)' : ''}`); }
    else { if (t.why.length) bad++; out.push(`${t.why.length ? 'FAIL' : 'ok  '} ${id}${t.notes.length ? ' (' + t.notes.join(', ') + ')' : ''}${t.why.map(w => '\n       ' + w).join('')}`); }
    console.log(out[out.length - 1]);
  }
  await b.close();
}
await Promise.all(Array.from({ length: Math.min(+opt.workers || 3, queue.length) }, worker)); plain.close();
console.log(`${jobs.length - bad} of ${jobs.length} fine`); process.exit(bad ? 1 : 0);
