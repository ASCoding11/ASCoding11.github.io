export const meta = {
  name: 'deepword-sources-words',
  description: 'Deepword: complete the rhyme and letter-pattern word lists from open data (CMUdict, ENABLE, Linguabase)',
  phases: [{ title: 'Sources' }],
}
const S = '/tmp/claude-0/s/899252238317/scratchpad'
const DW = '/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword'
const SCHEMA = { type: 'object', properties: {
  file: { type: 'string' }, lists: { type: 'string' }, tested: { type: 'string' }, buildNotes: { type: 'string' }, problems: { type: 'string' } },
  required: ['file', 'lists', 'tested', 'buildNotes', 'problems'] }
phase('Sources')
const r = await agent(`Deepword (${DW}) is a word game where a correct answer being refused is the worst failure. Its "words" category has lists that a program can make COMPLETE from open data instead of the short hand-written lists they are now:

- 22 rhyme lists: rhcat ("Name a word that rhymes with CAT", only 35 answers today), rhday, rhlight, rhbee, rhgo, rhring, rhcake, rhrain, rhbear, rhmoon, rhfun, rhstar, rhbed, rhhot, rhsky, rhball, rhcold, rhnice, rhgame, rhtop, rhgreen, rhsock.
- Letter-pattern lists: palindromes, w_allvowels, w_novowels, w_samefl, w_twodoubles, w_alpha, w_toprow, w_backwards, w_onlye, w_animal, w_number, w_isogram, w_onevowel (read each question in prompts.js / "node tools/curate.js show <list>" for the exact rule; work the rule out from the question AND from the hand-written answers).
- Leave the synonym lists (sy*), ab_nato and ab_greekletters alone: curators do those by hand.

Read first: ${S}/SPEC.md sections 0, 1 and 8; ${S}/FEEDS_FORMAT.md (the contract for a tools/sources-<group>.js file); ${DW}/tools/SOURCES.md; in ${DW}/tools/build.js how word lists are built today (search for FEEDS, LBFEEDS, buildWords, enable, w_samefl) and how the other groups did theirs (${DW}/tools/sources-geo.js, sources-nature.js).

Your job: write ${DW}/tools/sources-words.js (jobs + feeds) so that a build gives these lists every real word that fits.
- Rhymes: use the CMU Pronouncing Dictionary (public, BSD-style licence; e.g. https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict) as a download job like the "enable" job in tools/sources.js. A perfect rhyme shares everything from the last stressed vowel on. Accept the rhymes a player would expect, including longer words that end in the rhyme with the stress on it or a secondary stress (acrobat, habitat for CAT) if English speakers hear them as rhymes; decide the rule, state it, and test it against each list's hand-written answers (every hand-written answer should fit your rule, or you say why not). Keep only real dictionary words: a word must be in ENABLE (cache/enable1.txt) or in Linguabase's vocabulary (see how build.js reads cache/lb_vocab_core.tsv.gz / gw.txt); drop names, abbreviations and anything the school-safe blocklist refuses (the helpers do that). The word itself (cat for CAT) is not an answer unless the hand list has it.
- Patterns: compute each from ENABLE plus the Linguabase vocabulary, with exactly the rule the question states.
- Fame: give each word its Linguabase familiarity where it has one (look at how build.js gives @words their fame, and reuse the same signal through the feed's extra fields; if the feed contract cannot carry it, say exactly what build.js needs).
- Download with a generic client name: FETCH_UA='BankBuilder/1.0 (offline word-list build; one request at a time)' node tools/fetch.js <job>. Never put a person's name, email or project name in a request.

Rules: you may create and edit ONLY ${DW}/tools/sources-words.js (and files under ${S}/words/ for your tests). Do not edit build.js, sources.js, fetch.js, prompts.js, bank/, curated files or anything else; other engineers are editing those right now. If build.js needs a change for your feeds to work (word-only lists, fame, a helper), do not make it: describe it exactly in buildNotes. Do not commit. Test with "node tools/build.js --try <lists>" (writes nothing) and by building to a scratch folder: "TMPDIR=${S}/tmp node tools/build.js --out ${S}/words/bank --allow-missing --curated ${S}/empty-curated", then check with tools/game.js (load({bank:'${S}/words/bank'})) that for every list: all old answers still count, and a set of 40 real fitting words you think of yourself per list (not taken from the data) are accepted, and 15 non-fitting or made-up words are refused. Report per list: answers before -> after, your own test words accepted before -> after, and samples of the least familiar words that now count (so a reader can judge whether junk got in).

Report plainly what you did, what you tested with real output, what build.js must change, and every problem. Do not claim a test you did not run.`, { label: 'sources:words', phase: 'Sources', schema: SCHEMA, agentType: 'deepword' })
return r
