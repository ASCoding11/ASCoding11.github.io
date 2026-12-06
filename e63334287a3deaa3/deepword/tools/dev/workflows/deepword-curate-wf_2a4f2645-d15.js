export const meta = {
  name: 'deepword-curate',
  description: 'Deepword: curate answer lists (what people say, lures, gems, missing answers), then a second curator checks each batch',
  phases: [{ title: 'Curate' }, { title: 'Verify' }],
}
const S = '/tmp/claude-0/s/899252238317/scratchpad'
const batches = ((args && args.batches) || []).map(b => Array.isArray(b) ? { cat: b[0], lists: b.slice(1) } : b)
for (const b of batches) if (!b.info) b.info = b.lists.join(', ') + '   (run "node tools/curate.js show <list>" in the tools folder for each list\'s questions)'
const CUR = { type: 'object', properties: {
  lists: { type: 'array', items: { type: 'object', properties: {
    list: { type: 'string' }, said: { type: 'integer' }, lures: { type: 'integer' }, gems: { type: 'integer' }, deep: { type: 'integer' },
    adds: { type: 'integer' }, drops: { type: 'integer' }, probeBefore: { type: 'integer' }, probeAfter: { type: 'integer' }, tried: { type: 'integer' },
    notes: { type: 'string' } }, required: ['list', 'said', 'adds', 'notes'] } },
  daily: { type: 'array', items: { type: 'object', properties: { i: { type: 'integer' }, verdict: { type: 'string', enum: ['yes', 'no'] }, reason: { type: 'string' } }, required: ['i', 'verdict', 'reason'] } },
  problems: { type: 'string' } }, required: ['lists', 'daily', 'problems'] }
const VER = { type: 'object', properties: {
  lists: { type: 'array', items: { type: 'object', properties: {
    list: { type: 'string' }, verdict: { type: 'string', enum: ['good', 'fixed', 'problems'] }, orderChanges: { type: 'integer' }, addsRemoved: { type: 'integer' },
    addsAdded: { type: 'integer' }, probeLeft: { type: 'integer' }, changed: { type: 'string' }, notes: { type: 'string' } }, required: ['list', 'verdict', 'changed', 'notes'] } },
  daily: { type: 'array', items: { type: 'object', properties: { i: { type: 'integer' }, verdict: { type: 'string', enum: ['yes', 'no'] }, reason: { type: 'string' } }, required: ['i', 'verdict', 'reason'] } },
  problems: { type: 'string' } }, required: ['lists', 'daily', 'problems'] }

const curatePrompt = b => `You are curating answer lists for the word game Deepword. Read ${S}/CURATOR_GUIDE.md in full before anything else and follow it exactly; if ${S}/CURATOR_BRIEF.md exists, read it too (lessons from the first lists that were curated). The guide tells you where to work (a frozen copy of the tools in ${S}/cur-env) and which commands to use.

Your lists (list name: question number and question), category "${b.cat}":
${b.info}

Do each list completely, one at a time: init, show, your own picture of what a crowd says, the said list, lures, gems, deep, then the long careful step of making right answers count (the blind test, then your own systematic tries, then other names people use), drops, the files for questions with a filter, check, the blind test again, and a Daily verdict for every question. Take the time each list needs; a thin job here is the difference between a game people trust and one that refuses their answers.

Only create and edit the curated files of these lists (in /home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools/curated/). Never run "curate.js apply" or "build.js", never edit anything else, never commit. Write everything in your own words; never look up or copy another game's prompts or answer lists.

Then report per list (counts, the blind test's !! count before and after, how many answers you tried yourself, what you could not fix and what you are unsure of), the Daily verdict for every question of your lists, and any problem with the tools or the guide. Be exact and plain; do not claim a check you did not run.`

const verifyPrompt = (b, r) => `You are the second curator on a batch of Deepword answer lists: another curator has just written the curated files, and you check and improve them before they ship. Read ${S}/CURATOR_GUIDE.md in full first (and ${S}/CURATOR_BRIEF.md if it exists); you use the same frozen tools in ${S}/cur-env.

The lists (list name: question number and question), category "${b.cat}":
${b.info}

The first curator's report (treat it as claims to test, not facts):
${JSON.stringify(r || { note: 'the first curator returned nothing: do the lists yourself from scratch, following the guide' }).slice(0, 5000)}

For each list, in this order:
1. BEFORE opening its curated file: read the questions ("node tools/curate.js show <list>" prints them at the top; do not read further yet) and write down, from your own picture of the crowd, your top 15 answers in order for each question, five "clever" picks people overuse, and five deep answers a few players would get.
2. Now read the file and run "node tools/curate.js check <list>". Compare the order with yours. Fix places where the file is clearly wrong about what people say (an everyday answer far too low or missing from the said list, an uncommon one far too high, the said list stopping short of the ordinary answers, a stretch sorted by alphabet or region). Do not reshuffle on taste.
3. Vet EVERY line under [add], in the list file and every question file: is it real, spelled right, a correct answer to every question that uses the list, fine for a school, and not a second line for an answer that is already there? Look up nothing from other games; use what you know, and where you are not sure an answer is right, remove it. Correct or remove what fails. A wrong answer that counts is a bug.
4. Vet the gems (real, deep, gettable by a few players in a hundred, fun) and the lures (really overused "clever" picks) and replace weak ones.
5. Run "node tools/probe.js <list>". Every line still marked !! must be fixed or be one you can explain (the test answer is wrong or is not an answer to the question).
6. Try at least 25 more answers of your own per list that the first curator probably did not think of (other regions, eras, kinds, short forms, what a child would say, what an expert would say), with the one-line node command in the guide, and add the right ones that are refused.
7. Finish with "check" clean (nothing REFUSED) for every list, then give the final Daily verdict for every question (yes or no, with a reason), using the guide's test.

Only edit the curated files of these lists. Never run "curate.js apply" or "build.js", never edit anything else, never commit. Report per list what you changed (order changes, adds removed and why, adds added), what is left marked !! and why, and anything still wrong. Be exact and plain; do not soften problems, and do not claim a check you did not run.`

const out = await pipeline(batches,
  (b) => agent(curatePrompt(b), { label: 'curate ' + b.lists.join('+'), phase: 'Curate', schema: CUR, agentType: 'deepword' }),
  (r, b) => agent(verifyPrompt(b, r), { label: 'verify ' + b.lists.join('+'), phase: 'Verify', schema: VER, agentType: 'deepword' }).then(v => ({ batch: b.lists, curate: r, verify: v }))
)
const ok = out.filter(Boolean)
log(ok.length + ' of ' + batches.length + ' batches finished')
return { done: ok, failed: batches.filter((b, i) => !out[i]).map(b => b.lists) }
