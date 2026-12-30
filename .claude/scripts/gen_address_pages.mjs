// Builds go/<word>.html, the small pages behind the games' own addresses (ascoding11.com/slipstream), and their lines in
// _redirects. A chat app that is sent such an address reads the game's name, line and picture from it; a browser goes
// straight on to the game. Rerun after adding, renaming or archiving a game, or changing play/games.json:
//   node .claude/scripts/gen_address_pages.mjs
// address_check.mjs says when they are out of date. See _docs/site/typed-game-addresses.md.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = new URL('../../', import.meta.url), BR = 'e63334287a3deaa3/', SITE = 'https://ascoding11.com';
const read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8'), there = (f) => fs.existsSync(new URL(f, ROOT));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const part = (t, a, b) => { const i = t.indexOf(a); if (i < 0) throw new Error('not found: ' + a); return t.slice(i, t.indexOf(b, i)); };
const START = '# Game addresses, kept at the top (written by .claude/scripts/gen_address_pages.mjs; do not edit by hand)', END = '# End of the game addresses';

// every page to write, { word: html }, and the whole of _redirects
export function build() {
  const play = Object.fromEntries(JSON.parse(read('play/games.json')).map((g) => [g.folder, g]));
  const tiles = Object.fromEntries([...part(read(BR + 'm/index.html'), 'var GROUPS=', '\n  ];')
    .matchAll(/^\s+\['([a-z0-9-]+)','((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)'(?:,\d,'','((?:[^'\\]|\\.)*)')?/gm)]
    .map((m) => [m[1], m[4] ? m[4] + '. A free daily puzzle.' : m[3].replace(/\\(.)/g, '$1')]));   // a daily puzzle's own line is its last word
  const games = {};
  for (const [a] of read(BR + 'index.html').matchAll(/<article[\s\S]*?<\/article>/g)) {
    const f = new RegExp('href="/' + BR + '([a-z0-9-]+)/"').exec(a)?.[1], n = /<h3[^>]*>([\s\S]*?)<\/h3>/.exec(a)[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    if (f) games[f] ||= n;
  }
  for (const m of part(read(BR + 'feedback.js'), 'var ARCHIVED = [', '\n  ];').matchAll(/\['([a-z0-9-]+)', '([^']+)'/g)) games[m[1]] ||= m[2];
  games.daily = 'Daily Puzzles'; games.backroom = 'All the games';
  const old = Object.fromEntries([...part(read('404.html'), 'var OLD = {', '}').matchAll(/([a-z0-9-]+): '([a-z0-9-]+)'/g)].map((m) => [m[1], m[2]]));
  const words = {};
  for (const [f, n] of Object.entries(games)) for (const w of f === 'backroom' ? [f, 'backrooms'] : [f === 'daily' ? f : slug(n), f]) words[w] ||= f;
  for (const [w, f] of Object.entries(old)) if (games[f]) words[w] ||= f;
  const pages = {};
  for (const [w, f] of Object.entries(words)) {
    if (there(w + '/')) continue;                    // Rumble Karts and the secret games have a page of their own at the site root
    const p = play[f], name = games[f], title = f === 'backroom' ? 'ASCoding games – free to play in your browser' : f === 'daily' ? 'Daily Puzzles – new every day on ASCoding' : `${name} – play free on ASCoding`;
    const line = f === 'backroom' ? 'Racing, shooters, sports, obbies, puzzles and more, on a computer or a phone.' : f === 'daily' ? 'A fresh set of puzzles every day, free in your browser.' : p?.tag || tiles[f] || 'A free browser game by ASCoding. No download, no sign-up.';
    const img = p ? `play/img/${p.slug}.jpg` : there(`${BR}m/thumbs/${f}.jpg`) ? `${BR}m/thumbs/${f}.jpg` : '';
    if (img && !there(img)) throw new Error('no picture: ' + img);
    pages[w] = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(line)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ASCoding">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(line)}">
<meta property="og:url" content="${SITE}/${w}">
${img ? `<meta property="og:image" content="${SITE}/${img}">
<meta property="og:image:width" content="560">
<meta property="og:image:height" content="350">
<meta property="og:image:alt" content="${esc(name)}">` : `<meta property="og:image" content="${SITE}/${SHARE}">`}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#08090B">
<style>html{background:#08090B}a{color:#F0F1F4;font:600 18px/1.4 system-ui,sans-serif}</style>
<script>location.replace('/' + (/^#[a-z0-9-]{1,20}$/.test(location.hash) ? location.hash : '#play=${f}'));</script> <!-- as 404.html does; an invite code after the address is passed on -->
</head>
<body><noscript><p><a href="${p ? `/play/${p.slug}/` : '/play/'}">${esc(name)}</a></p></noscript></body>
</html>
`;
  }
  let red = read('_redirects'); const i = red.indexOf(START); if (i >= 0) red = red.slice(0, i) + red.slice(red.indexOf(END) + END.length);
  const list = Object.keys(pages).sort();
  // first in the file: Cloudflare counts every line after one with a * or a : towards a limit of 100, and drops the rest
  red = `${START}\n` + list.flatMap((w) => [`/${w}  /go/${w}  200`, `/${w}/  /go/${w}  200`]).join('\n') + `\n${END}\n\n` + red.trim() + '\n';
  return { pages, red };
}
const SHARE = new URL(/property="og:image" content="([^"]+)"/.exec(read('index.html'))[1]).pathname.slice(1);

// what differs from what is in the repo now
export function stale() {
  const { pages, red } = build(), out = [], dir = new URL('go/', ROOT);
  for (const [w, h] of Object.entries(pages)) if (!there(`go/${w}.html`) || read(`go/${w}.html`) !== h) out.push(`go/${w}.html`);
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (!pages[f.replace(/\.html$/, '')]) out.push(`go/${f} (no such game)`);
  if (read('_redirects') !== red) out.push('_redirects');
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { pages, red } = build(), dir = new URL('go/', ROOT);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/^[a-z0-9-]+\.html$/.test(f) && !pages[f.slice(0, -5)]) fs.unlinkSync(new URL(f, dir));
  for (const [w, h] of Object.entries(pages)) fs.writeFileSync(new URL(w + '.html', dir), h);
  fs.writeFileSync(new URL('_redirects', ROOT), red);
  console.log(`${Object.keys(pages).length} addresses in go/ and _redirects`);
}
