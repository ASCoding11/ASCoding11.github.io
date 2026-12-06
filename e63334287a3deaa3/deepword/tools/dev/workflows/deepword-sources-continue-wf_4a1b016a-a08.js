export const meta = {
  name: 'deepword-sources-continue',
  description: 'Deepword: finish the two data-source files that were stopped halfway (pop/sports/life feeds, and rhyme and letter-pattern word lists)',
  phases: [{ title: 'Sources' }],
}
const S = '/tmp/claude-0/s/899252238317/scratchpad'
const DW = '/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword'
const OUT = { type: 'object', properties: { file: { type: 'string' }, jobs: { type: 'string', description: 'each job id, what it fetches, old and new cut-off, rows fetched, seconds' }, feeds: { type: 'string', description: 'each list fed: from which jobs, with what filter, how many answers before and after' }, noSource: { type: 'string', description: 'lists in your group that have no usable data source and must be expanded by hand, with the reason' }, tested: { type: 'string', description: 'per list: your own real test answers accepted before -> after, wrong ones refused, samples of the least-known answers that now count' }, buildNotes: { type: 'string', description: 'exact changes build.js needs that you could not make (you do not edit build.js)' }, problems: { type: 'string' } }, required: ['file', 'jobs', 'feeds', 'noSource', 'tested', 'buildNotes', 'problems'] }
const COMMON = `
IMPORTANT, about where you start: a previous engineer was doing exactly this job and was stopped halfway (a spending limit, not a fault in the work). Their work is on disk and is good as far as it goes. CONTINUE it: read what is there first, keep what works, finish what is missing, test it. Do not start over and do not throw away fetched data.

Rules that still hold:
- Download only with a generic client name: FETCH_UA='BankBuilder/1.0 (offline word-list build; one request at a time)' node tools/fetch.js <job ids> --force (run from ${DW}). Never put a person's name, email or project name in a request. One fetch process at a time from you; another engineer may be downloading too, so on a 429 the script waits by itself: let it.
- Do not run the 'safety' job or pageviews.js (two pageviews.js processes are running right now: leave them alone).
- Do not touch ${S}/cur-env/ (twenty curators are working from it right now) or anything in tools/curated/.
- Edit only the file named below (and scratch files under the scratch folder named below). Do not edit build.js, sources.js, fetch.js, prompts.js, index.html, bank/ or anything else: if build.js must change for your feeds to work, describe the change exactly in buildNotes. Do not commit.
- Read ${S}/FEEDS_FORMAT.md (the contract for a tools/sources-<group>.js file) and follow it.
- Test with "node tools/build.js --try <lists>" (writes nothing) and by building to a scratch folder: TMPDIR=${S}/tmp node tools/build.js --out <your scratch>/bank --allow-missing --curated ${S}/empty-curated <lists if build.js takes them>, then check with tools/game.js (require('${DW}/tools/game.js').load({bank:'<your scratch>/bank'})) that, for every list you feed, all the old answers still count, real answers you think of yourself (not taken from the data) are accepted, and wrong or made-up ones are refused.
- This is a game for school pupils: no adult, violent-crime, drug or alcohol-brand material.
Report plainly: what you did, what you tested with real output, what build.js must change, and every problem. Do not claim a test you did not run.`
phase('Sources')
const culture = () => agent(`You are expanding the answer data of the word game Deepword (${DW}) so that real, correct, niche answers stop being refused: the owner's top complaint is that players type good answers and they don't count.

YOUR GROUP: pop, sports and life (films, shows, games, characters, music, books, athletes, teams, stadiums, brands, jobs, tools, clothing, instruments, names, vehicles and every other list in those three categories). Many franchise lists (Harry Potter, Star Wars, Minecraft, Pokemon, Mario, Disney, Simpsons and so on) are hand-written only: find out which can be fed from Wikidata (characters by fictional universe or present-in-work, and so on) and which cannot.

Background to read first: ${S}/SPEC.md sections 0, 3 and 8, then ${DW}/tools/SOURCES.md, sources.js, fetch.js and the FEEDS part of build.js (read build.js; do not edit it), so you know how a job (a download) and a feed (which job fills which list) work. The prompts and their lists are in ${DW}/prompts.js (p(category, question, list, filter) lines; lists as L.<name>="…"; 1.4 MB with very long lines, so grep and cut). ${DW}/bank/index.js has each list's current answer count.

WHERE THE PREVIOUS ENGINEER GOT TO: ${DW}/tools/sources-culture.js (311 lines, it parses) has a label helper (English label, else the language-neutral one), narrative-universe jobs (uni_books, uni_starwars, uni_minecraft, uni_games, uni_disney, uni_toons, uni_toons2), character jobs (disneychars, pixarchars, pokemon, superheroes, superheroes_type, villains, animchars, vgchars), films in three bands (films, films30, films20) plus animfilms and disneyfilms, games and toys (videogames, videogames10, boardgames, cardgames, toys, consoles, chessopenings, gamegenres, gamecompanies), and parts of music, stage, sport (league seasons, sports no job had) and everyday life, with feeds for many of them. Those jobs were fetched into ${DW}/tools/cache/ (see ${S}/culture/fetch1.log and fetch2.log). Their scratch scripts, test sets and the cache files from before their changes are in ${S}/culture/ (oldcache/ holds the old versions of the athlete files and others; tests1.json is a set of test answers). Before changing anything, read sources-culture.js top to bottom and compare it with the list of lists in your group, so you know which lists are done, which jobs are fetched but not fed, and which lists have nothing yet.

DO:
1. For every list in your group, note how many answers it accepts now (bank/index.js), whether a feed fills it, and real answers a knowledgeable player might type that are refused. Test at least 15 such answers per major list (athletes, teams, films, shows, games, characters, bands and singers, songs, books, authors, brands, cars, jobs, instruments) so the gaps you report are measured, not guessed.
2. Finish sources-culture.js: feeds for every list a job can fill, lower sitelink cut-offs as far as the public endpoint allows (a query must finish inside its 60 s limit: if a class is too big, split it by sitelink band as the films jobs do), new jobs for lists with no feed or a thin one. Every Wikidata class id and property you use must be checked with a small LIMIT query first: look at 30 sample rows and make sure they really are what the list asks for. Prefer precise classes over broad ones: a wrong answer that counts is also a bug.
3. Run the new or changed jobs for real so the data lands in tools/cache/.
4. Lists no data source can fill (things you find in a kitchen, things that bounce): say so in noSource; curators expand those by hand.
${COMMON}
Your file: ${DW}/tools/sources-culture.js. Your scratch folder: ${S}/culture/.`, { label: 'sources:culture (continued)', phase: 'Sources', schema: OUT, agentType: 'deepword' })
const words = () => agent(`Deepword (${DW}) is a word game where a correct answer being refused is the worst failure. Its "words" category has lists that a program can make COMPLETE from open data instead of the short hand-written lists they are now:

- 22 rhyme lists: rhcat ("Name a word that rhymes with CAT", only 35 answers today), rhday, rhlight, rhbee, rhgo, rhring, rhcake, rhrain, rhbear, rhmoon, rhfun, rhstar, rhbed, rhhot, rhsky, rhball, rhcold, rhnice, rhgame, rhtop, rhgreen, rhsock.
- Letter-pattern lists: palindromes, w_allvowels, w_novowels, w_samefl, w_twodoubles, w_alpha, w_toprow, w_backwards, w_onlye, w_animal, w_number, w_isogram, w_onevowel (read each question in prompts.js, or run "node tools/curate.js show <list>" from ${DW}, for the exact rule; work the rule out from the question AND from the hand-written answers).
- Leave the synonym lists (sy*), ab_nato and ab_greekletters alone: curators do those by hand.

Background to read first: ${S}/SPEC.md sections 0, 1 and 8; ${DW}/tools/SOURCES.md; in ${DW}/tools/build.js how word lists are built today (search for FEEDS, LBFEEDS, buildWords, enable, w_samefl) and how the other groups did theirs (${DW}/tools/sources-geo.js, sources-nature.js).

The job: ${DW}/tools/sources-words.js (jobs + feeds) so that a build gives these lists every real word that fits.
- Rhymes: the CMU Pronouncing Dictionary (public, BSD-style licence; e.g. https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict) as a download job like the "enable" job in tools/sources.js. A perfect rhyme shares everything from the last stressed vowel on. Accept the rhymes a player would expect, including longer words that end in the rhyme with the stress on it or a secondary stress (acrobat, habitat for CAT) if English speakers hear them as rhymes; state the rule and test it against each list's hand-written answers (every hand-written answer should fit your rule, or you say why not). Keep only real dictionary words: in ENABLE (cache/enable1.txt) or in Linguabase's vocabulary (see how build.js reads cache/lb_vocab_core.tsv.gz / gw.txt); drop names, abbreviations and anything the school-safe blocklist refuses. The word itself (cat for CAT) is not an answer unless the hand list has it.
- Patterns: compute each from ENABLE plus the Linguabase vocabulary, with exactly the rule the question states.
- Fame: give each word its Linguabase familiarity where it has one (look at how build.js gives @words their fame, and reuse the same signal through the feed's extra fields; if the feed contract cannot carry it, say exactly what build.js needs).

WHERE THE PREVIOUS ENGINEER GOT TO: ${DW}/tools/sources-words.js (312 lines, it parses) has a CMU rhyme rule and, for words CMU does not have, a spelling-based "tail" rule (TAIL_SURE = 0.85, TAIL_SHORT = 3, a PREFIX list). Their test scripts were in ${S}/words/ (only holdc.js is left there). Read the file top to bottom, run it, and judge what is finished: the rhyme lists, then every pattern list. Then finish, test and report.

Test per list: all old answers still count; 40 real fitting words you think of yourself per list (not taken from the data) are accepted; 15 non-fitting or made-up words are refused. Report per list: answers before -> after, your own test words accepted before -> after, and samples of the least familiar words that now count, so a reader can judge whether junk got in.
${COMMON}
Your file: ${DW}/tools/sources-words.js. Your scratch folder: ${S}/words/.`, { label: 'sources:words (continued)', phase: 'Sources', schema: OUT, agentType: 'deepword' })
const [c, w] = await parallel([culture, words])
return { culture: c, words: w }