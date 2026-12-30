// Which games a change can break. A game's own files: that game, and any game that loads files from its folder. A script games share, or the
// tests' own machinery: all of them (one that only a handful of games load: those). Notes, other pages and the like: none.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
import { ROOT, BR, GAMES, dirOf } from './site.mjs';

const git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean);
export function changedFiles(base = 'origin/main') {
  return [...new Set([...git('diff', '--name-only', '--no-renames', base + '...HEAD'), ...git('diff', '--name-only', '--no-renames', 'HEAD'), ...git('ls-files', '--others', '--exclude-standard')])];
}
const texts = {};
const textOf = g => texts[g] ||= (() => {                // the game's own page and scripts (word banks and other big data left out)
  let s = ''; const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/^(tests?|tools|bank|data|flags|assets)$/.test(e.name)) walk(p); } else if (/\.(html|m?js|css)$/.test(e.name) && fs.statSync(p).size < 2e6) s += fs.readFileSync(p, 'utf8') + '\n'; } };
  walk(path.join(ROOT, dirOf(g))); return s;
})();
const mentions = word => { const r = new RegExp('(^|[/"\'`])' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])', 'm'); return GAMES.filter(g => r.test(textOf(g))); };

// Shared scripts load each other too (stats.js brings in keepsave.js), so a game can run one it never names. A load is the name in quotes, with
// or without a folder or a ?v= in it; a name in a comment doesn't count.
const SHARED = ['', BR, 'lib', 'account'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => /\.m?js$/.test(f) && !/(^|-)test\.js$/.test(f)).map(f => path.posix.join(d, f)));
const sharedText = {};
const loadersOf = name => {                             // the shared scripts that load this one, and those that load them, all the way up
  const seen = new Set([name]), todo = [name];
  while (todo.length) {
    const r = new RegExp('["\'`]([^"\'`\\s]*/)?' + todo.pop().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\?[^"\'`\\s]*)?["\'`]');
    for (const f of SHARED) { const b = path.basename(f); if (!seen.has(b) && r.test(sharedText[f] ??= fs.statSync(path.join(ROOT, f)).size < 2e6 ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '')) { seen.add(b); todo.push(b); } }
  }
  return [...seen];
};

export function gamesFor(files) {
  const why = {}, add = (g, f) => { (why[g] ||= []).push(f); }, all = f => GAMES.forEach(g => add(g, f));
  for (const f of files) {
    if (/^(_docs|\.github|\.claude|\.githooks)\//.test(f) || /\.md$/.test(f)) continue;
    let m = /^_tests\/games\/([^/]+)\.mjs$/.exec(f); if (m) { if (GAMES.includes(m[1])) add(m[1], f); else for (const g of GAMES) { const t = path.join(ROOT, '_tests/games', g + '.mjs'); if (fs.existsSync(t) && fs.readFileSync(t, 'utf8').includes(m[1] + '.mjs')) add(g, f); } continue; }
    if (/^_tests\//.test(f)) { if (/^_tests\/(lib\/(?!controls\.mjs|pad\.js)|run\.mjs$)/.test(f)) all(f); continue; }   // (the controller tests and the small checks are run on their own)
    if (/(^|\/)(tests?|tools)\//.test(f) || /\/(test|check)\.js$/.test(f)) continue;       // a game's own older checks: not part of the game
    const own = GAMES.find(g => f.startsWith(dirOf(g) + '/'));
    if (own) { add(own, f); for (const g of mentions(own)) if (g !== own && new RegExp(`(\\.\\./|${BR}/)${own}/`).test(textOf(g))) add(g, f); continue; }
    const folder = new RegExp(`^${BR}/([^/]+)/`).exec(f);
    if (folder) { for (const g of GAMES) if (new RegExp(`(\\.\\./|${BR}/)${folder[1]}/`).test(textOf(g))) add(g, f); continue; }   // data some games share
    if (/\.(m?js|css)$/.test(f)) { const l = [...new Set(loadersOf(path.basename(f)).flatMap(mentions))]; if (l.length > 8) all(f); else l.forEach(g => add(g, f)); continue; }
    if (/^lib\//.test(f)) all(f);
  }
  return why;
}
