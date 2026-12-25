// Turns the folders measure.mjs --out writes into the tables of _docs/site/phone-speed.md, and keeps the numbers in _docs/site/phone-speed.json.
//   node .claude/scripts/phone-speed/report.mjs before <folder>              the first numbers of every game, ranked
//   node .claude/scripts/phone-speed/report.mjs after <folder> <game>...     the numbers of these games after their fix
//   node .claude/scripts/phone-speed/report.mjs was <folder> <game>...       the old version, timed again in turns with the new one
import fs from 'node:fs'; import path from 'node:path'; import { GAMES } from './games.mjs';
const DOC = path.resolve(import.meta.dirname, '../../../_docs/site/phone-speed.md'), DATA = DOC.replace(/\.md$/, '.json');
const KEEP = ['menuMs', 'playMs', 'kb', 'requests', 'frameMs', 'frameP95', 'scriptMs', 'pageMs', 'freezeMs', 'calls', 'tris', 'c2d', 'drawMs'];
const [when, dir, ...only] = process.argv.slice(2), data = fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, 'utf8')) : { games: {} };
const read = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
for (const n of only.length ? only : Object.keys(GAMES)) {
  const s = dir && read(path.join(dir, n + '.json')), m = dir && read(path.join(dir, n + '.memory.json')), g = data.games[n] ||= {}, o = g[when] ||= {};
  if (s) { for (const k of KEEP) if (s[k] !== undefined && s[k] !== null) o[k] = s[k]; if (s.loadOnly) o.loadOnly = true; o.paused = s.paused && s.paused.drawnPerSec; }
  if (m && m.start) { o.memStart = m.start.total; if (m.after10) o.mem10 = m.after10.total; if (m.restarts) o.mem5 = m.after5.total; else delete o.mem5; o.restarts = m.restarts; }
}
// How bad it is for a player: a point is about one thing a player would notice once. Waiting counts most, then a jerky picture, then freezes, then memory a cheap phone may not have.
export const score = o => {
  const cap = (x, m) => Math.max(0, Math.min(m, x));
  const wait = cap((o.playMs - 3000) / 700, 20), frame = cap((Math.max(o.frameMs || 0, o.pageMs || 0) - 17) / 3, 20), draw = cap(((o.drawMs || 0) - 25) / 8, 12), freeze = cap((o.freezeMs || 0) / 60, 8);
  const mem = cap(((Math.max(o.mem10 || 0, o.mem5 || 0)) - 120) / 25, 8), grow = cap((Math.max(o.mem10 || 0, o.mem5 || 0) - (o.memStart || 0) - 10) / 10, 10);
  return Math.round((wait + frame + draw + freeze + mem + grow) * 10) / 10;
};
const title = n => (/^# (.+)$/m.exec(fs.existsSync(DOC.replace('site/phone-speed.md', `games/${n}.md`)) ? fs.readFileSync(DOC.replace('site/phone-speed.md', `games/${n}.md`), 'utf8') : '') || [, n])[1];
const s1 = ms => ms === undefined ? '' : (ms / 1000).toFixed(1), v = x => x === undefined || x === null ? '' : String(Math.round(x * 10) / 10);
const list = Object.keys(data.games).filter(n => data.games[n].before && data.games[n].before.playMs).map(n => ({ n, b: data.games[n].before, a: data.games[n].after, p: score(data.games[n].before) })).sort((x, y) => y.p - x.p);
const row = (o, h) => [s1(o.playMs), v(o.kb), o.loadOnly ? '' : v(o.frameMs), o.loadOnly ? '' : v(o.pageMs), v(o.drawMs), o.loadOnly ? '' : v(o.freezeMs), o.calls ? `${o.calls} / ${Math.round(o.tris / 1000)}k` : '', v(o.memStart), v(o.mem10), v(o.mem5)].join(' | ');
let first = '| # | Game | Points | Playing after (s) | Download (KB) | Frame, busiest (ms) | Work a frame (ms) | Drawing (ms) | Worst freeze (ms) | Draw calls / triangles | Memory at start (MB) | after 10 min | after 5 restarts |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n' + list.map((x, i) => `| ${i + 1} | ${title(x.n)} | ${x.p} | ${row(x.b)} |`).join('\n');
const done = list.filter(x => x.a && x.a.playMs).map(x => ({ ...x, b: { ...x.b, ...data.games[x.n].was } }));   // timed side by side where it can be: the computer isn't equally fast every hour
const pair = (b, a, f) => b === undefined && a === undefined ? '' : `${f(b)} → ${f(a)}`;
let fixed = done.length ? '| Game | Menu after (s) | Playing after (s) | Download (KB) | Frame, busiest (ms) | Work a frame (ms) | Drawing (ms) | Worst freeze (ms) | Memory after 10 min (MB) | after 5 restarts |\n|---|---|---|---|---|---|---|---|---|---|\n' + done.map(x => `| ${title(x.n)} | ${[pair(x.b.menuMs, x.a.menuMs, s1), pair(x.b.playMs, x.a.playMs, s1), ...['kb', 'frameMs', 'pageMs', 'drawMs', 'freezeMs', 'mem10', 'mem5'].map(k => pair(x.b[k], x.a[k], v))].join(' | ')} |`).join('\n') : 'None yet.';
if (fs.existsSync(DOC)) { let t = fs.readFileSync(DOC, 'utf8'); for (const [k, x] of [['first', first], ['fixed', fixed]]) t = t.replace(new RegExp(`(<!-- ${k} -->\\n)[\\s\\S]*?(\\n<!-- /${k} -->)`), (_, a, b) => a + x + b); fs.writeFileSync(DOC, t); }
fs.writeFileSync(DATA, JSON.stringify(data, null, 1).replace(/\n {3,}/g, ' ').replace(/\n  \}/g, ' }') + '\n');
for (const x of list) console.log(String(x.p).padStart(6), x.n);
