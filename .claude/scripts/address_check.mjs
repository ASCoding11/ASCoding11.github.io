// Checks that every game's own address (ascoding11.com/<name>) opens it. Only reads files, takes a second:
//   node .claude/scripts/address_check.mjs
// The address bar shows a game's name in lower case with dashes (see _docs/site/typed-game-addresses.md), so that word and
// the game's folder must be in GO in 404.html, no two games may share a word, no real folder may be in the way, and the pages
// that give a sent link its name and picture (go/, gen_address_pages.mjs) must be up to date.
import fs from 'node:fs';
import { stale } from './gen_address_pages.mjs';
const ROOT = new URL('../../', import.meta.url), BR = 'e63334287a3deaa3/', read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8');
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const part = (t, a, b) => { const i = t.indexOf(a); if (i < 0) throw new Error('not found: ' + a); return t.slice(i, t.indexOf(b, i)); };

const go = new Set(/var GO = \(([\s\S]*?)\)\.split/.exec(read('404.html'))[1].split(/[' +\n]+/).filter(Boolean));
const cards = [...read(BR + 'index.html').matchAll(/<article[\s\S]*?<\/article>/g)].map(([a]) =>
  [new RegExp('href="/' + BR + '([a-z0-9-]+)/"').exec(a)?.[1], /<h3[^>]*>([\s\S]*?)<\/h3>/.exec(a)[1].replace(/<[^>]+>/g, '').trim()]);
const phone = [...part(read(BR + 'm/index.html'), 'var GROUPS=', '\n  ];').matchAll(/^\s+\['([a-z0-9-]+)','([^']*)'(.*)$/gm)]
  .filter((m) => m[1] !== 'daily' && !m[3].includes(",'/")).map((m) => [m[1], m[2]]);
const party = [...part(read(BR + 'party.js'), 'var GAMES = [', '\n  ];').matchAll(/\bn: '([^']+)', d: '([a-z0-9-]+)'/g)].map((m) => [m[2], m[1]]);
const archived = [...part(read(BR + 'feedback.js'), 'var ARCHIVED = [', '\n  ];').matchAll(/\['([a-z0-9-]+)', '/g)].map((m) => [m[1], m[1]]);

const bad = [], byWord = {}, name = Object.fromEntries(cards);
for (const [folder, n] of [...cards, ...archived, ['daily', 'daily']]) {
  const w = slug(n);
  if (byWord[w]) bad.push(`/${w} is the address of both ${byWord[w]} and ${folder}`);
  byWord[w] = folder;
  for (const x of new Set([w, folder])) if (!go.has(x)) bad.push(`${folder}: "${x}" isn't in GO in 404.html`);
  if (fs.existsSync(new URL(w + '/', ROOT)) && !read(w + '/index.html').includes('#play=' + w)) bad.push(`/${w} is a real folder, so it doesn't open ${folder}`);
}
for (const [where, list] of [['the phone page', phone], ['party.js', party]]) for (const [folder, n] of list)
  if (name[folder] && name[folder] !== n) bad.push(`${folder}: "${n}" in ${where}, "${name[folder]}" on its card, so its address would differ`);
const old = stale();
if (old.length) bad.push(`out of date, run node .claude/scripts/gen_address_pages.mjs: ${old.slice(0, 5).join(', ')}${old.length > 5 ? ` and ${old.length - 5} more` : ''}`);

console.log(bad.length ? bad.join('\n') : `${Object.keys(byWord).length} games, each with its own address (${cards.length} cards, ${phone.length} phone tiles and ${party.length} party games agree, ${archived.length} archived)`);
process.exit(bad.length ? 1 : 0);
