// Puts offline.js on every game's page that doesn't have it yet, so that no player gets a new page with an old script (_docs/site/offline.md).
//   node .claude/scripts/offline_tag.mjs                every game
//   node .claude/scripts/offline_tag.mjs coil spire     only these
// Running it again changes nothing. _tests/old-scripts.test.js fails when a game is missing it.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), BR = 'e63334287a3deaa3';
export const TAG = '<script src="/offline.js" data-game async></script> <!-- never a new page with an old script, and offline play (offline.js) -->';
// Folders of the Back Room that aren't games, and warzone, whose page is WWII: Frontline's.
const NOT = new Set(['hivefix', 'm', 'shop', 'news', 'replays', 'motionkit', 'motion-lab', 'd06440218d1813a3', 'daily', 'warzone']);
export const games = () => fs.readdirSync(path.join(ROOT, BR)).filter(d => !NOT.has(d) && fs.existsSync(path.join(ROOT, BR, d, 'index.html'))).map(d => BR + '/' + d).concat(['boxed', 'hype-cycle-exchange']);
export const page = dir => path.join(ROOT, dir, 'index.html');
export const has = html => /<script src="\/offline\.js" data-game async><\/script>/.test(html.replace(/<!--[\s\S]*?-->/g, ''));

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const only = process.argv.slice(2), all = games().filter(d => !only.length || only.includes(path.basename(d)));
  for (const d of all) {
    const html = fs.readFileSync(page(d), 'utf8'); if (has(html)) continue;
    const out = html.replace(/<meta charset="utf-8"\s*\/?>[^\S\n]*(\r?\n|(?=.))/i, (m, nl) => m.trimEnd() + (nl || '\n') + TAG + (nl || '\n'));
    if (out === html) { console.error(d + ': no <meta charset="utf-8"> to put it after'); process.exitCode = 1; continue; }
    fs.writeFileSync(page(d), out); console.log(d);
  }
}
