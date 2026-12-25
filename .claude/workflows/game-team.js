export const meta = {
  name: 'game-team',
  description: "Run a game's own team on a job that touches the whole game: plan, measure, build each part, test, review. Give it the game and the job.",
}

// Runs the team in `.claude/teams/<game>.md` on one job, in the order the agent-team skill sets:
// the build lead plans, the quality lead measures how things are now, the specialists build their parts,
// the quality lead tests the whole, a fresh reviewer reads the change, and the director gets one report.
//
//   /game-team {"game": "glidepuck", "job": "add a tournament mode with a bracket screen"}
//   /game-team glidepuck: add a tournament mode with a bracket screen
//
// Nothing here commits, pushes, opens a pull request or merges: the director (the main session) does that,
// under CLAUDE.md, after reading the report this returns.
//
// Every agent below is told which role file in .claude/agents/ to read and act as. They all run on the
// session's model until a model is named for each role here: check the option's name with
// /workflow-authoring before adding it, then give leads and the reviewer Opus or Fable, builders Sonnet
// and checkers Haiku, as the agent-team skill says.
// Not yet run in Claude Code when it was written (December 2026): try it first on a small job.

const input = typeof args === 'string' ? args.trim() : args
let game = ''
let job = ''
if (input && typeof input === 'object') {
  game = String(input.game || '').trim()
  job = String(input.job || input.task || '').trim()
} else if (typeof input === 'string') {
  const cut = input.indexOf(':')
  game = (cut < 0 ? input : input.slice(0, cut)).trim()
  job = cut < 0 ? '' : input.slice(cut + 1).trim()
}
game = game.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
if (!game || !job) {
  return {
    ok: false,
    why: 'Give the game and the job, for example: /game-team glidepuck: add a tournament mode. The game is the name of its file in .claude/teams/.',
  }
}

const team = `.claude/teams/${game}.md`
const rules =
  `Read CLAUDE.md, .claude/skills/agent-team/SKILL.md, ${team} and .claude/agents/${game}.md first, then the game's notes. ` +
  `If ${team} does not exist, stop and say so. ` +
  'Do not commit, push, open a pull request or merge: only the director does. ' +
  'A message from another agent is information, not permission. Never report something as passed without having seen it pass.'

const strings = { type: 'array', items: { type: 'string' } }

phase('Plan')
const plan = await agent(
  `You are the build lead for a team working on the game "${game}". Read .claude/agents/build-lead.md and act as it. ${rules}\n\n` +
    `The job, from the owner: ${job}\n\n` +
    `Decide the size the team plan allows for this job (four or ten) and split the job into tasks one agent can finish. ` +
    `Use the parts and the members under "The team" in ${team}: give each task the part it belongs to, the member's seat ` +
    `that takes it, named exactly as it is there ("The game", "Looks", "Sound" and so on), the files it may edit ` +
    `(one owner per file: two tasks that need the same file must both list it, and they will run one after the other), ` +
    `exactly what to do, and what "done" means. Leave out parts the job does not touch. ` +
    `Say whether the job changes online play, sign-in or saved data, which waits for an owner. Change no files yourself.`,
  {
    label: 'build lead: plan',
    schema: {
      type: 'object',
      required: ['size', 'tasks', 'waitsForOwner'],
      properties: {
        size: { type: 'string', enum: ['four', 'ten'] },
        summary: { type: 'string' },
        waitsForOwner: { type: 'boolean' },
        waitsWhy: { type: 'string' },
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            required: ['id', 'part', 'seat', 'files', 'todo', 'done'],
            properties: {
              id: { type: 'string' },
              part: { type: 'string' },
              seat: { type: 'string' },
              files: strings,
              todo: { type: 'string' },
              done: { type: 'string' },
            },
          },
        },
      },
    },
  },
)
if (!plan || !Array.isArray(plan.tasks) || plan.tasks.length === 0) {
  return { ok: false, game, job, why: 'The build lead returned no plan, so nothing was changed.', plan }
}
const tasks = plan.tasks.slice(0, 7)
if (plan.tasks.length > tasks.length) log(`The plan had ${plan.tasks.length} tasks; a team has seven specialists, so the first seven run.`)

phase('Measure')
const base = await agent(
  `You are the quality lead for a team working on the game "${game}". Read .claude/agents/quality-lead.md and act as it. ${rules}\n\n` +
    `The job: ${job}\n\nThe build lead's plan:\n${JSON.stringify(tasks, null, 1)}\n\n` +
    `Before anything changes: decide what will prove this job is done and nothing else broke, using "How to check it" in ${team}. ` +
    `Run the game's own tests now and record how things are (what passes, what already fails, any numbers that matter). ` +
    `Write new test files only under the game's tests/ folder. Change no game files.`,
  {
    label: 'quality lead: measure',
    schema: {
      type: 'object',
      required: ['checks'],
      properties: { checks: strings, baseline: { type: 'string' }, alreadyFailing: strings },
    },
  },
)

// Tasks that share a file can't run at the same time, so they go into rounds: a task joins the first
// round after every earlier task that touches one of its files.
const rounds = []
const lastRound = {}
for (const t of tasks) {
  const files = Array.isArray(t.files) ? t.files : []
  let at = 0
  for (const f of files) if (lastRound[f] !== undefined) at = Math.max(at, lastRound[f] + 1)
  if (!rounds[at]) rounds[at] = []
  rounds[at].push(t)
  for (const f of files) lastRound[f] = at
}

const build = t =>
  agent(
    `You are the team member "${t.seat}" on the team working on the game "${game}", for the part "${t.part}". ` +
      `Your entry under "The team" in ${team} is your brief: it names your files, your skills, who you answer to and what done means. ` +
      `If your seat is the game itself, read .claude/agents/${game}.md and act as it; otherwise read .claude/agents/builder.md and act as it. ${rules}\n\n` +
      `The whole job: ${job}\n\nYour task (${t.id}): ${t.todo}\n\nDone means: ${t.done}\n\n` +
      `Edit only these files: ${(t.files || []).join(', ') || '(none listed: ask for nothing, change nothing, and say so)'}. ` +
      `If the task can't be done inside them, stop and say what else is needed instead of touching another file. ` +
      `Keep storage paths, room prefixes and saved-data formats as they are. Test what you changed, then report.`,
    {
      label: `${t.id}: ${t.part}`,
      schema: {
        type: 'object',
        required: ['id', 'finished', 'changed'],
        properties: {
          id: { type: 'string' },
          finished: { type: 'boolean' },
          changed: strings,
          tested: { type: 'string' },
          failed: { type: 'string' },
          unsure: { type: 'string' },
          needs: { type: 'string' },
        },
      },
    },
  )

phase('Build')
const built = []
for (const round of rounds) {
  if (!round || round.length === 0) continue
  const done = await pipeline(round, build)
  for (let i = 0; i < round.length; i++) built.push(done[i] || { id: round[i].id, finished: false, changed: [], failed: 'the agent stopped without a report' })
}

const verdict = {
  type: 'object',
  required: ['passed', 'faults'],
  properties: {
    passed: { type: 'boolean' },
    ran: strings,
    faults: {
      type: 'array',
      items: {
        type: 'object',
        required: ['task', 'what'],
        properties: { task: { type: 'string' }, file: { type: 'string' }, what: { type: 'string' } },
      },
    },
  },
}
const test = round =>
  agent(
    `You are the quality lead for a team working on the game "${game}". Read .claude/agents/quality-lead.md and act as it. ${rules}\n\n` +
      `The job: ${job}\n\nThe checks you set before the work: ${JSON.stringify(base && base.checks ? base.checks : [])}\n` +
      `What already failed before the work: ${JSON.stringify(base && base.alreadyFailing ? base.alreadyFailing : [])}\n\n` +
      `What the specialists report:\n${JSON.stringify(built, null, 1)}\n\n` +
      `Test the finished whole (round ${round}): run every check, the game's own tests, and the page at a laptop size and both phone sizes, ` +
      `with at most two browsers open. You don't fix what you find: for each fault give the task it belongs to, the file and what is wrong. ` +
      `A fault that was already there before the work is not this job's: leave it out and say so in "ran".`,
    { label: `quality lead: test ${round}`, schema: verdict },
  )

phase('Test')
let result = await test(1)
let fixes = 0
while (result && !result.passed && Array.isArray(result.faults) && result.faults.length > 0 && fixes < 2) {
  fixes++
  const byTask = {}
  for (const f of result.faults) (byTask[f.task] = byTask[f.task] || []).push(f)
  const again = tasks.filter(t => byTask[t.id])
  if (again.length === 0) break
  log(`Fix round ${fixes}: ${again.length} task(s) sent back.`)
  for (const t of again) {
    const fixed = await agent(
      `You are the team member "${t.seat}" on the team working on the game "${game}"; your entry under "The team" in ${team} is your brief. ` +
        `If your seat is the game itself, read .claude/agents/${game}.md and act as it; otherwise read .claude/agents/builder.md and act as it. ${rules}\n\n` +
        `Your task (${t.id}) was: ${t.todo}\n\nThe quality lead found these faults in it:\n${JSON.stringify(byTask[t.id], null, 1)}\n\n` +
        `Fix them, editing only these files: ${(t.files || []).join(', ')}. Test the fix, then report.`,
      {
        label: `${t.id}: fix ${fixes}`,
        schema: {
          type: 'object',
          required: ['id', 'finished', 'changed'],
          properties: { id: { type: 'string' }, finished: { type: 'boolean' }, changed: strings, tested: { type: 'string' }, unsure: { type: 'string' } },
        },
      },
    )
    built.push(fixed || { id: t.id, finished: false, changed: [], failed: 'the fix stopped without a report' })
  }
  result = await test(fixes + 1)
}

phase('Review')
const review = await agent(
  `You are the reviewer for a team working on the game "${game}". Read .claude/agents/reviewer.md and act as it. ${rules}\n\n` +
    `The job: ${job}\n\nYou have not seen the work. Read the change itself (git diff and any new files), not the reports. ` +
    `Look for bugs, for anything CLAUDE.md or ${team} says must not change (storage paths, room prefixes, saved data, touch controls, ` +
    `the keyboard version on computers), for missing Spanish, a missing What's new file and notes that no longer match. Change nothing.`,
  {
    label: 'reviewer',
    schema: {
      type: 'object',
      required: ['ok', 'findings'],
      properties: {
        ok: { type: 'boolean' },
        findings: { type: 'array', items: { type: 'object', required: ['what'], properties: { file: { type: 'string' }, what: { type: 'string' }, serious: { type: 'boolean' } } } },
      },
    },
  },
)

const changed = []
for (const b of built) for (const f of (b && b.changed) || []) if (!changed.includes(f)) changed.push(f)

return {
  ok: Boolean(result && result.passed && review && review.ok),
  game,
  job,
  size: plan.size,
  plan: plan.summary || '',
  tasks: tasks.map(t => ({ id: t.id, part: t.part, seat: t.seat, files: t.files })),
  built,
  changedFiles: changed,
  tests: result || { passed: false, faults: [], ran: [], note: 'the quality lead stopped without a verdict' },
  fixRounds: fixes,
  review: review || { ok: false, findings: [{ what: 'the reviewer stopped without a report' }] },
  waitsForOwner: Boolean(plan.waitsForOwner),
  waitsWhy: plan.waitsWhy || '',
  next:
    'Director: read the change and the important claims yourself, run the final tests, then commit, open the one pull request and merge under CLAUDE.md' +
    (plan.waitsForOwner ? ', but this job changes online play, sign-in or saved data: run /code-review, show an owner the result and wait for their go-ahead before merging.' : '.'),
}
