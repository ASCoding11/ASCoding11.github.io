export const meta = {
  name: 'deepword-understand-and-critique',
  description: 'Map the Deepword code the scoring upgrade touches, then attack the design draft from four angles',
  phases: [
    { title: 'Map', detail: 'parallel readers over the game, the tools and the neighbours' },
    { title: 'Critique', detail: 'four independent critics of the design draft' },
  ],
}
const ROOT = '/home/user/ASCoding11.github.io'
const DW = ROOT + '/e63334287a3deaa3/deepword'
const DESIGN = '/tmp/claude-0/s/899252238317/scratchpad/DESIGN.md'
const MAP_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'what you found, compact, with file:line references' },
    functions: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, line: { type: 'integer' }, does: { type: 'string' }, mustChange: { type: 'string', description: 'what the design draft would need to change here, or "no"' } }, required: ['name', 'line', 'does', 'mustChange'] } },
    risks: { type: 'array', items: { type: 'string' }, description: 'things the design draft gets wrong, misses or would break, with evidence' },
  },
  required: ['summary', 'functions', 'risks'],
}
const READERS = [
  { key: 'answers-scoring', prompt: `In ${DW}/index.html read the answer-checking and scoring code (roughly lines 600-860: norm, parseList, listEntries, DW_EXT.add, loadExt, fullEntries, filtered, entriesOf, coreCount, byN, mapOf, oneOff, nearMiss, canon, knownMap, check, dlev, suggest, makePrompt, dailyPool, ranksOf, rarityOf, score, TIERS, tierOf, depthOf, SQ, dayKey, picksFor, randomPicks) and the webdriver test hook near the end of the file (window.__dw). Report each function's line, what it does, and what would need to change. Say which of these are pure enough to be cut out between two marker comments and run in a node vm by a tool (what globals they need: P, BANK, EXT, document, clamp, TR and so on).` },
  { key: 'dive-ui', prompt: `In ${DW}/index.html read everything about a dive after the answer is checked (roughly lines 1390-1620): startDive, askPrompt, liveCheck, offerSuggestions, submitDive, showcase, reveal, finishDive (results, share text, best/streak/stats), showResultsOfToday, renderPast / Past dives, the All answers list (AL, openAnswers), the Daily object (connect, write, counts) and how saved dives (today, last, days) are read back. Also read ${DW}/es.js to learn how Spanish strings are keyed (TR, data-i18n) and which strings mention scoring, tiers, points or "best known". Report each function's line, what it does, and what the design draft would need to change, including every user-visible string that would change and so needs Spanish.` },
  { key: 'brawl-and-neighbours', prompt: `Find out what else depends on Deepword's scoring, fame data or prompt bank. (1) In ${DW}/index.html, the Blowfish Brawl (search brawlCandidates, judge, cleanRS, bots, makePrompt, LAB, labels): does anything in the Brawl use rarityOf, score, fm, ranksOf, knownMap or the bank/ files, and what would the design draft change for it? (2) ${ROOT}/e63334287a3deaa3/mainstream/ (index.html, check.js, boards.js) and ${ROOT}/e63334287a3deaa3/puffer-party/index.html: what exactly do they read from deepword/prompts.js or deepword/bank/, and would a new DW_EXT.rank call, a new DW_EXT.daily array in bank/index.js, or new files under deepword/tools/ affect them? (3) Anything else in the repo that reads Deepword's data or results: grep for deepword across e63334287a3deaa3/*.js, daily/, m/, stats.js, miles.js, leaderboards (the 'depth' and 'dives' stats, daily:<slug>). Report with file:line.` },
  { key: 'build-tools', prompt: `Read all of ${DW}/tools/ (build.js, fetch.js, pageviews.js, sources.js, blocklist.js, check-safe.js, SOURCES.md) and the head of a couple of files in ${DW}/bank/ (index.js, l-fruits.js, words.js; they are single long lines, so use head -c). Report: how a bank file is laid out byte for byte; how build.js would have to change to (a) read tools/curated/*.txt, (b) add a DW_EXT.rank line to each bank file and DW_EXT.daily plus new counts to bank/index.js, (c) do just that step with no tools/cache/ present (the cache is not committed: check what build.js does today when cache files are missing and whether it deletes bank/ first); how blocklist.js's blocked() and check-safe.js work and whether check-safe.js would see answers added through a DW_EXT.rank line; what module.exports there are. Run nothing that rewrites bank/.` },
]
const CRITICS = [
  { key: 'player', lens: `a game designer who cares only whether players will find the scoring fair, readable and fun. Work through at least twelve concrete prompts from ${DW}/prompts.js of different kinds (a 12-50 answer closed set such as US states or planets, a huge open list such as animals, a letter-filtered prompt such as "animal that starts with Q", a regex name-list prompt, a subjective "something that melts" prompt, a synonym prompt, an @words letter prompt) and say what a player typing an obvious, a middling and a deep answer would get under the draft, and where that feels wrong. Judge the thresholds 3/10/30/100, fixed points 10/30/50/70/90/100, gems, lures, and the Daily pool rule.` },
  { key: 'curation', lens: `the person who has to run the curation: about 445 non-word lists and 866 prompts, each needing a said-order, lures, gems, missing answers and Daily verdicts, written by LLM agents working in batches and then checked. Is the file format unambiguous and cheap to write and review? What will agents get wrong (names that don't resolve, ordering drift, gems nobody could get, lures that are really just common answers, [inherit] ordering, prompt-scoped sections for 35 prompts on one list)? How deep must a said list be for a filtered prompt to rank sensibly? What should the check tool print and refuse so that bad files can't land? Propose the exact instructions a curator agent should get.` },
  { key: 'compat', lens: `the maintainer who must not break anything: saved dives (deepword:today/last/days with pts, rs, picks), the Daily's same-prompts-for-everyone rule and past days, players mid-dive when the update lands, the 6-second fallback when a bank file doesn't load, the Brawl, Mainstream and Puffer Party reading prompts.js, the README rules for this game, file size and load time on a school laptop, and the repo rules in ${ROOT}/CLAUDE.md. Read the code to check each claim in the draft's "Not changing" section and the R/points back-compat claim. Find every place the draft is wrong or silent.` },
  { key: 'exploit', lens: `an adversary and a sceptic. (1) How would a player farm this scoring: memorised gems (they are shown after each prompt and prompts repeat), typing any obscure species for 90 every time, spelling help, the "did you mean" buttons, reading bank/ files in dev tools, the percentile line computed in the browser from other divers' nodes? Which of these matter for a school friends' game and what cheap rule blunts them? (2) Is rank-only scoring actually more uniform than the current formula? Find cases where it is worse. (3) Is anything here too close to copying the other game rather than using the same method (the draft must keep Deepword's own names, text and content)?` },
]
const CRIT_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', description: 'two or three sentences: is the draft sound from your angle' },
    problems: { type: 'array', items: { type: 'object', properties: { what: { type: 'string' }, evidence: { type: 'string' }, severity: { type: 'string', enum: ['blocker', 'major', 'minor'] }, fix: { type: 'string', description: 'the specific change to the design you recommend' } }, required: ['what', 'evidence', 'severity', 'fix'] } },
    keep: { type: 'array', items: { type: 'string' }, description: 'parts of the draft that are right and should not be changed' },
  },
  required: ['verdict', 'problems', 'keep'],
}
phase('Map')
const maps = await parallel(READERS.map(r => () => agent(
  `You are mapping code for a planned change to the game Deepword. First read the design draft at ${DESIGN} so you know what is planned. Then: ${r.prompt}\n\nRead only; change no files. Be exact about line numbers (use grep -n). The files are large with very long lines: use grep -n and sed -n 'A,Bp' piped through cut -c1-600 rather than reading whole files.`,
  { label: 'map:' + r.key, phase: 'Map', schema: MAP_SCHEMA })))
phase('Critique')
const crits = await parallel(CRITICS.map(c => () => agent(
  `Critique a design draft for a scoring and answer-data upgrade to the browser game Deepword (${DW}; its README entry is line 49 of ${ROOT}/README.md, a very long line: read it with awk 'NR==49' | fold -w 3000). The draft is at ${DESIGN}. You are ${c.lens}\n\nRead the real code and data to back every point (prompts.js is 1.4 MB with very long lines: use grep and cut; the page exposes a test hook window.__dw when run under Playwright, and you may serve the repo with python3 -m http.server on a free port to try things; stop the server after). Change no files in the repo. Give specific fixes, not general worries. Do not invent problems: if a part is right, say so in keep.`,
  { label: 'critic:' + c.key, phase: 'Critique', schema: CRIT_SCHEMA })))
return { maps: maps.map((m, i) => ({ key: READERS[i].key, ...(m || { failed: true }) })), crits: crits.map((c, i) => ({ key: CRITICS[i].key, ...(c || { failed: true }) })) }
