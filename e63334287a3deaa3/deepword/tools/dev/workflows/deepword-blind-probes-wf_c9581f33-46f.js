export const meta = {
  name: 'deepword-blind-probes',
  description: 'Blind test answers for every Deepword prompt: what people say first, what is deep, and other ways to write them',
  phases: [{ title: 'Probes', detail: '40 batches of 24 prompts, written from knowledge without looking at the game data' }],
}
const SP = '/tmp/claude-0/s/899252238317/scratchpad'
const N = 40
const SCHEMA = { type: 'object', properties: { prompts: { type: 'array', items: { type: 'object', properties: {
  i: { type: 'integer', description: 'the prompt index from the batch file' },
  obvious: { type: 'array', items: { type: 'string' }, description: 'the 3 answers most people give first' },
  common: { type: 'array', items: { type: 'string' }, description: '5 more answers many people give' },
  lesser: { type: 'array', items: { type: 'string' }, description: '5 answers some people give after a moment of thought' },
  deep: { type: 'array', items: { type: 'string' }, description: '8 real, correct answers hardly anyone would give' },
  lures: { type: 'array', items: { type: 'string' }, description: '0-3 answers famous for being obscure that many people reach for when trying to be clever' },
  variants: { type: 'array', items: { type: 'array', items: { type: 'string' } }, description: 'up to 6 pairs [as typed, the answer it means]: other names, spacings, abbreviations or plurals that should count as the same answer' },
}, required: ['i', 'obvious', 'common', 'lesser', 'deep', 'lures', 'variants'] } } }, required: ['prompts'] }
phase('Probes')
const out = await parallel(Array.from({ length: N }, (_, k) => () => agent(`You are writing blind test answers for a word game. In the game a player gets a prompt such as "Name a fruit" and 30 seconds to type one answer; answers fewer people give score more. Your answers will be used to test the game's data, so they must come from your own knowledge only: do NOT open, search or read any file of the game (no prompts.js, no bank/, no curated files, nothing under the repository) and do not look anything up about other games. The only file you read is your batch.

Read batch number ${k} (zero-based array index ${k}) from ${SP}/probe-batches.json with: node -e "const b=require('${SP}/probe-batches.json')[${k}];console.log(b.cat);for(const p of b.prompts)console.log(p.i+' | '+p.q)"

For EVERY prompt in the batch give, for English-speaking players from about age 11 to adult (mostly in the US, some in the UK):
- obvious: the 3 answers the most people would give first.
- common: 5 more that many people would give.
- lesser: 5 that some people would give after a moment of thought.
- deep: 8 real, correct answers that hardly anyone would give. These test whether the game accepts niche answers, so make them genuinely niche and varied (different sub-areas, regions and eras; not only the famous "obscure" ones), and be certain each one is right.
- lures: up to 3 answers that are famous for being obscure, the ones lots of people type when they are trying to be clever (leave empty if there are none).
- variants: up to 6 pairs [as typed, the answer it means] showing other legitimate ways a player would write one of your answers (another common name, different spacing or hyphen, an abbreviation, a plural), which should count as the same answer.
Rules: every answer must truly satisfy the question exactly as worded (check letters, lengths, "starts with", "ends in", rhymes and so on, character by character); no answer may appear in two of the lists for one prompt; write answers as a player would type them; keep everything suitable for a school; if a prompt has too few possible answers to fill a list, give fewer rather than inventing any. Use the prompt's index number from the batch as i. Return all ${24} prompts of the batch (the last batch of a category can be shorter).`, { label: 'probe batch ' + k, phase: 'Probes', schema: SCHEMA, effort: 'medium' })))
const all = out.filter(Boolean).flatMap(o => o.prompts || [])
log(all.length + ' prompts answered; ' + out.filter(o => !o).length + ' batches failed')
return { prompts: all, failedBatches: out.map((o, k) => o ? -1 : k).filter(k => k >= 0) }
