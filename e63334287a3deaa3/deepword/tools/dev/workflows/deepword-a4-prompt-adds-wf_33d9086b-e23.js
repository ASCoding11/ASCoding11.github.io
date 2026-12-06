export const meta = {
  name: 'deepword-a4-prompt-adds',
  description: 'Deepword: let a prompt take answers its filter misses (curated [add]/[drop] per prompt), then review it',
  phases: [{ title: 'Implement' }, { title: 'Review' }],
}
const S = '/tmp/claude-0/s/899252238317/scratchpad'
const DW = '/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword'
const SCHEMA = { type: 'object', properties: {
  changed: { type: 'string' }, tested: { type: 'string' }, deviations: { type: 'string' }, unfinished: { type: 'string' } },
  required: ['changed', 'tested', 'deviations', 'unfinished'] }

phase('Implement')
const impl = await agent(`You are extending Deepword (${DW}) with one amendment to its spec. Read these first, in full:
- ${S}/SPEC.md (the contract; sections 1-4 and the AMENDMENTS at the top)
- ${S}/SPEC-A4.md (THE CHANGE YOU ARE MAKING: amendment A4)
- the header comment of ${DW}/tools/curate.js and of ${DW}/tools/game.js

Your scope, exactly:
1. ${DW}/index.html, ONLY inside the region between the two marker comments "answers and scoring: start/end (tools/game.js runs this)": the page side of A4 (rank payload fields a and d per prompt, entriesOf). Also fix this small matching bug there: level A tries typed+"es", so a listed spelling "snakes" lets the clipped word "snak" count as snake. Rule: typed+"s" and typed minus a final "s" are tried as now; adding "es" is tried only when what was typed ends in s, x, z, ch, sh or o, and removing "es" only when what is left ends in one of those. Keep every other acceptance.
2. ${DW}/tools/curate.js: the two new sections in prompt files, as SPEC-A4 says, including init skeletons, show, check, compile, apply, rankLine, and the header comment. Also relax one Daily rule in dailyProblems: a closed set of 31+ answers qualifies when every answer of the prompt is named by a curated line (said, lure, gem or deep), not only when every answer is on the said list.
3. ${DW}/tools/check-safe.js: scan the per-prompt a and d fields.
4. ${DW}/tools/fixtures/typos.txt: add cases for the "es" rule (snak must not count; foxes, boxes, tomatoes, churches, snakes still count).
5. Append SPEC-A4.md's text to the AMENDMENTS in ${S}/SPEC.md as "A4" (a short version that points at the file is fine).
Do NOT touch tools/build.js, tools/sources*.js, tools/fetch.js, bank/, prompts.js, es.js, README, or anything outside the region in index.html. Do not commit or push. Do not run "curate.js apply" or "build.js" against the real ${DW}/bank (use copies under ${S}/a4/).

IMPORTANT, other people are working in this folder right now:
- A pilot curator is running "node tools/curate.js ..." commands in ${DW} and editing files in ${DW}/tools/curated/ (do not touch those files; make your own test curated folders under ${S}/a4/ and pass --curated). It applied amendment A1 to the region already.
- So keep curate.js and index.html working at every moment: make small targeted edits with the Edit tool (never write a whole file back from a copy you read earlier), and run "node --check tools/curate.js" (and the region through tools/game.js) right after each edit.
- Dozens of curators use a frozen copy of the tools in ${S}/cur-env/; do not touch that folder.

Tests: the existing suites must still pass after your change: "sh ${S}/tests-core/run-all.sh" (core, includes the 866-prompt compatibility test and browser tests) and "node tools/check-scores.js" style checks against a test bank (use --bank ${S}/cur-env/bank and an empty --curated folder, and your own curated test folder). Add your own tests under ${S}/a4/ for everything in SPEC-A4's "Tests to add", including a real example: prompt 595 "Name a sport done on wheels" (list sports) with rollerblading and a new answer added and one answer dropped, and prompt 129 "Name a tropical fruit". Show that with no rank data nothing changes for any of the 866 prompts.

Report exactly what you changed (functions, lines), what you ran with the results, every choice you made where the spec was silent, and anything unfinished. Be plain and exact; do not claim a test you did not run.`, { label: 'A4: prompt adds and drops', phase: 'Implement', schema: SCHEMA, agentType: 'deepword' })

phase('Review')
const review = await agent(`Review a change another engineer just made to Deepword (${DW}); you did not write it. Read ${S}/SPEC.md (AMENDMENTS and sections 1-4) and ${S}/SPEC-A4.md, then the change itself: "git -C /home/user/ASCoding11.github.io diff -- e63334287a3deaa3/deepword/index.html" is large (the whole upgrade is uncommitted), so focus on entriesOf, rankData/promptRank and the plural handling in check inside the region between the "answers and scoring" marker comments, and on the prompt-file [add]/[drop] handling in tools/curate.js and tools/check-safe.js.

The engineer's report:
${JSON.stringify(impl || {}).slice(0, 6000)}

Your job is to find what is wrong and fix it, not to approve it:
1. Re-run the suites yourself: "sh ${S}/tests-core/run-all.sh" and the engineer's tests under ${S}/a4/. Report real output.
2. Attack it. Write your own curated test folder under ${S}/a4-review/ (never touch ${DW}/tools/curated/ or ${S}/cur-env/) and try: an add that names an answer only present in a tail file (allanimals or rivers in --bank ${S}/cur-env/bank); an add that is a brand-new answer also added by the list file with different spellings; a drop of a hand-written answer; the same name in add and drop; a said/gem/lure line naming an added answer that fails the filter; a prompt with no filter; an @words prompt; thousands of names in a prompt's a (time entriesOf and check); apply twice (idempotent) on a copy of the bank; the page in a browser (Playwright is installed: serve the repo with python3 -m http.server on a free port, answer bank/ requests from your test bank) accepting a forced-in answer and refusing a dropped one, at 1366x768 and 390x844.
3. Check the plural fix: snak must be refused where "snakes" is a listed spelling; foxes, boxes, buses, tomatoes, churches, wishes, snakes, apples must still count; and nothing in tools/fixtures/typos.txt regressed (node tools/check-scores.js --bank ${S}/cur-env/bank --curated <an empty folder>).
4. With no rank data, entriesOf/mapOf/coreCount must be identical to before for all 866 prompts, and picksFor must still match tools/fixtures/picks.json.
Fix every real problem you find with small targeted Edit calls (other people are running these tools right now: keep them working at every moment, run node --check after each edit), within the same scope as the engineer: the marked region of index.html, tools/curate.js, tools/check-safe.js, tools/fixtures/typos.txt. Do not commit. Report what you found, what you fixed, what you ran, and what is still wrong. Be exact; do not soften problems.`, { label: 'A4: review and fix', phase: 'Review', schema: SCHEMA, agentType: 'deepword' })
return { impl, review }
