// Runs the online-play tests: one for each fault that has been fixed, so it can't come back unnoticed.
//   node .claude/scripts/online/test.mjs              all of them
//   node .claude/scripts/online/test.mjs spire        the files in tests/ with "spire" in the name
//   node .claude/scripts/online/test.mjs shared late  ... and only the tests with "late" in the title
//   COMPUTER=1 node ...                               computers only: a test that locks a phone says "later" and isn't counted
// A test file: import { test } from '../test.mjs';
//   test('what must be true', { game: 'spire', players: 2 }, async ({ lab, ps: [a, b], code, room, ok }) => { ... });
// It starts a fresh lab (see lab.mjs) with that many players already in the same room. players: 0 gives an empty lab;
// skew: [0, 90000] sets player 2's own clock 90 seconds fast. roots: ['old', 'new'] serves player 1 an older copy of the site (OLD=folder, a git worktree of the version before).
// relay: true: the test needs the game relay, so RELAY=off leaves it out.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { startLab, sleep, until, turn, HERE, COMPUTER, LATER, RELAY_OFF } from './lab.mjs';
import { newPlayer, openGame, join, view, says, nodes, roomOf } from './play.mjs';
export { sleep, until, newPlayer, openGame, join, view, says, nodes, roomOf };

const list = globalThis.__onlineTests ||= [];
export const test = (title, o, fn) => list.push({ title, o, fn, file: globalThis.__onlineFile });
const NAMES = ['Ann', 'Ben', 'Cat', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal'];

const LOCKS = /phone locks|lock(s|ing|ed) (the |a )?phone/i;
async function run({ title, o, fn }) {
  if (COMPUTER && LOCKS.test(title)) { console.log(`later ${title}`); return null; }
  if (RELAY_OFF && o.relay) { console.log(`relay ${title}`); return undefined; }   // it tests the relay itself
  const lab = await startLab({ firestore: !!o.firestore, ...(o.lab || {}) }), code = 'tst' + Math.floor(Math.random() * 900 + 100), ps = [], bad = [];
  const ok = (is, what) => { if (!is) bad.push(what); return !!is; };
  try {
    for (let i = 0; i < (o.players ?? 2); i++) {
      const old = o.roots && o.roots[i] === 'old'; if (old && !process.env.OLD) { console.log(`skip  ${title}: set OLD to a folder with the older site`); return true; }
      const p = await newPlayer(lab, o.game, { name: NAMES[i], phone: !!(o.phones && o.phones[i]), skew: o.skew && o.skew[i] || 0, ...(old ? { root: path.resolve(process.env.OLD) } : {}) }); p.tag = p.shown = NAMES[i];
      await openGame(p, o.game); if (!await join(p, code)) throw new Error(`${p.tag} could not join: ${(await says(p)).join(' / ')}`); p.uid = (await view(p)).uid; ps.push(p);
    }
    await fn({ lab, ps, code, room: o.game && roomOf(o.game, code), ok, nodes: () => nodes(lab, o.game, code) });
    for (const p of ps) if (p.errors.length) bad.push(`${p.tag}'s page had an error: ${[...new Set(p.errors)][0]}`);
  } catch (e) { if (COMPUTER && e.message === LATER) { await lab.stop(); console.log(`later ${title}`); return null; } bad.push(String(e.stack || e).split('\n').slice(0, 2).join(' ')); }
  await lab.stop(); console.log(`${bad.length ? 'FAIL ' : 'ok   '} ${title}`); bad.forEach(b => console.log('        ' + b)); return !bad.length;
}

async function main() {
  const [inFile = '', inTitle = ''] = process.argv.slice(2), dir = path.join(HERE, 'tests');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mjs') && f.includes(inFile)).sort()) { globalThis.__onlineFile = f; await import(pathToFileURL(path.join(dir, f))); }
  const todo = list.filter(t => t.title.toLowerCase().includes(inTitle.toLowerCase())); let failed = 0, later = 0, relay = 0;
  if (!todo.length) { console.log('FAIL  no test has that file name and title'); process.exit(1); }
  for (const t of todo) { const free = await turn(); const r = await run(t).catch(e => { console.log(`FAIL  ${t.title}\n        ${String(e.stack || e).split('\n').slice(0, 2).join(' ')}`); return false; }); if (r === null) later++; else if (r === undefined) relay++; else if (!r) failed++; free(); await sleep(1500); }   // (the wait: another run's turn too)
  console.log(`${todo.length - failed - later - relay} of ${todo.length - later - relay} passed${later ? `, ${later} left for a phone` : ''}${relay ? `, ${relay} need the relay on` : ''}`); process.exit(failed ? 1 : 0);
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(HERE, 'test.mjs')) main();   // no await: the test files import this one

// Leaves the room with everything the page sends arriving in one go, and says what the other page heard: 'bye' (they left on
// purpose) has to come before 'gone', because 'gone' alone is what a lost connection looks like.
export async function goodbye(a, b, room, leave) {
  await a.eval(([r, u]) => {
    const ref = firebase.database().ref('rooms/' + r + '/players/' + u); window.__heard = []; window.__here = false; if (window.__heardOff) __heardOff();
    const f = s => { const v = s.val(), w = v ? v.bye ? 'bye' : '' : 'gone'; if (v && !v.bye) window.__here = true; if (w && __here && __heard[__heard.length - 1] !== w) __heard.push(w); };
    ref.on('value', f); window.__heardOff = () => ref.off('value', f);
  }, [room, b.uid]);
  await until(() => a.eval(() => __here), 8000, 100); b.line.stall(); await leave(b); await sleep(400); b.line.restore();
  await until(async () => (await a.eval(() => __heard)).includes('gone'), 15000, 100); return (await a.eval(() => __heard)).join(' ');
}
