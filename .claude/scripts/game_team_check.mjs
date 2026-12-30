// Checks the steps of .claude/workflows/game-team.js without Claude Code: the script is run here with stand-ins for
// agent(), pipeline(), phase() and log(), so this proves the order of the work, not that Claude Code accepts the file.
//   node .claude/scripts/game_team_check.mjs
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(join(here, '..', 'workflows', 'game-team.js'), 'utf8')
const first = source.trimStart()
let failed = 0
const ok = (what, pass, more = '') => {
  if (!pass) failed++
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${pass ? '' : ' ' + more}`)
}

ok('meta is the first statement', first.startsWith('export const meta = {'))
ok('no import(), Date.now(), Math.random() or new Date()', !/\bimport\s*\(|Date\.now\(|Math\.random\(|new Date\(\s*\)/.test(source))
const metaText = source.slice(source.indexOf('{'), source.indexOf('\n}\n') + 2)
const meta = new Function(`return (${metaText})`)()
ok('meta has a name and a description of plain text', meta.name === 'game-team' && typeof meta.description === 'string')

const body = source.slice(source.indexOf('\n}\n') + 3)
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
const run = new AsyncFunction('args', 'agent', 'pipeline', 'phase', 'log', body)

// One run of the script with scripted answers. `answers(label, prompt)` returns what that agent says.
async function play(args, answers) {
  const calls = []
  const phases = []
  let live = 0
  let most = 0
  const agent = async (prompt, opts = {}) => {
    calls.push({ label: opts.label, prompt, phase: phases[phases.length - 1] })
    live++
    most = Math.max(most, live)
    await new Promise(r => setTimeout(r, 1))
    live--
    return answers(opts.label, prompt)
  }
  const pipeline = (items, fn) => Promise.all(items.map(fn))
  const out = await run(args, agent, pipeline, t => phases.push(t), () => {})
  return { out, calls, phases, most }
}

const tasks = [
  { id: 'T1', part: 'Rules and structure', seat: 'The game', files: ['index.html'], todo: 'add the mode', done: 'it starts' },
  { id: 'T2', part: 'Sound and music', seat: 'Sound', files: ['audio.js'], todo: 'add a whistle', done: 'it plays' },
  { id: 'T3', part: 'Controls, screens and phones', seat: 'Controls and phones', files: ['index.html', 'es.js'], todo: 'add the screen', done: 'it shows' },
]
const good = (label, extra = {}) => {
  if (label === 'build lead: plan') return { size: 'four', tasks, waitsForOwner: false, summary: 'three tasks', ...extra.plan }
  if (label === 'quality lead: measure') return { checks: ['the mode starts'], alreadyFailing: [] }
  if (label.startsWith('quality lead: test')) return { passed: true, faults: [], ran: ['all'] }
  if (label === 'reviewer') return { ok: true, findings: [] }
  return { id: label.split(':')[0], finished: true, changed: ['index.html'] }
}

// 1. nothing given
let r = await play(undefined, good)
ok('no game or job: stops before any agent', r.out.ok === false && r.calls.length === 0)
r = await play('glidepuck', good)
ok('a game with no job: stops before any agent', r.out.ok === false && r.calls.length === 0)

// 2. the two ways to give the game and the job
r = await play('Glidepuck: add a tournament mode', good)
ok('text input is read as game: job', r.out.game === 'glidepuck' && r.out.job === 'add a tournament mode')
r = await play({ game: 'Battle Royale', job: 'new map' }, good)
ok('an object is read, and the name becomes the file name', r.out.game === 'battle-royale' && r.calls[0].prompt.includes('.claude/teams/battle-royale.md'))

// 3. the order, and that tasks sharing a file never run together
ok('phases run plan, measure, build, test, review', r.phases.join(',') === 'Plan,Measure,Build,Test,Review')
const labels = r.calls.map(c => c.label)
ok('seven agents on a clean run of three tasks', labels.length === 7, labels.join(' | '))
const at = l => labels.findIndex(x => x.startsWith(l))
ok('T3 waits for T1 (both edit index.html); T2 runs beside T1', at('T3') > at('T1') && at('T2') < at('T3'))
ok('the quality lead tests after every build, the reviewer comes last', at('quality lead: test') > at('T3') && labels[labels.length - 1] === 'reviewer')
ok('a clean run reports ok, with no fix rounds', r.out.ok === true && r.out.fixRounds === 0 && r.out.changedFiles.includes('index.html'))
ok('every agent is told not to commit or merge', r.calls.every(c => c.prompt.includes('Do not commit, push, open a pull request or merge')))
ok('builders are held to their own files', r.calls.filter(c => c.phase === 'Build').every(c => c.prompt.includes('Edit only these files:')))

// 4. a fault goes back to its own task once, then passes
let tests = 0
r = await play('glidepuck: x', label => {
  if (label.startsWith('quality lead: test')) return ++tests === 1 ? { passed: false, faults: [{ task: 'T2', file: 'audio.js', what: 'silent' }] } : { passed: true, faults: [] }
  return good(label)
})
const l4 = r.calls.map(c => c.label)
ok('one fault: only its task is sent back, then a second test', r.out.fixRounds === 1 && l4.filter(x => x.includes(': fix')).join() === 'T2: fix 1' && r.out.ok === true, l4.join(' | '))

// 5. faults that never clear stop after two fix rounds and report not ok
r = await play('glidepuck: x', label => (label.startsWith('quality lead: test') ? { passed: false, faults: [{ task: 'T1', what: 'broken' }] } : good(label)))
ok('a fault that stays: two fix rounds, three tests, not ok', r.out.fixRounds === 2 && r.calls.filter(c => c.label.startsWith('quality lead: test')).length === 3 && r.out.ok === false)

// 6. agents that stop without an answer
r = await play('glidepuck: x', label => (label === 'build lead: plan' ? null : good(label)))
ok('no plan: nothing else runs', r.out.ok === false && r.calls.length === 1)
r = await play('glidepuck: x', label => (label.startsWith('T2') ? null : good(label)))
ok('a builder that stops is reported, and the run goes on', r.out.built.some(b => b.id === 'T2' && b.finished === false) && r.phases.includes('Review'))
r = await play('glidepuck: x', label => (label === 'reviewer' ? null : good(label)))
ok('no review: not ok', r.out.ok === false)

// 7. online play, sign-in or saved data
r = await play('glidepuck: x', label => good(label, { plan: { waitsForOwner: true, waitsWhy: 'rooms' } }))
ok('a job that waits for an owner says so in what comes next', r.out.waitsForOwner === true && r.out.next.includes('wait for their go-ahead'))

// 8. more tasks than a team has specialists
r = await play('glidepuck: x', label => good(label, { plan: { tasks: Array.from({ length: 9 }, (_, i) => ({ ...tasks[1], id: 'T' + (i + 1), files: ['f' + i + '.js'] })) } }))
ok('nine tasks: seven run', r.out.tasks.length === 7 && r.most <= 7)

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed')
process.exit(failed ? 1 : 0)
