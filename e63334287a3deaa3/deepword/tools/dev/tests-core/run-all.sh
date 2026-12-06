#!/bin/sh
# Deepword core tests (answers, bank loading, matching, scoring, tiers, Daily picks). Run from anywhere:
#   sh /tmp/claude-0/s/899252238317/scratchpad/tests-core/run-all.sh          (add DW_VERBOSE=1 to see every assertion)
# Node tests cut the marked region out of index.html and run it in a vm (lib.js), the way tools/game.js does.
# Browser tests serve the repo with python3 -m http.server on a free port (serve.js) and stop it afterwards.
#   t0-load            the region loads in node (global = window, no DOM) with prompts.js, bank/index.js, bank files
#   t3-scoring         SPEC 1 and 3: R table, alias-through-filter, lures, gems and the seed, fallback caps, @words, a/d/n, more, short fame
#   t4-matching        SPEC 2: levels A, B, C on 80 cases; word prompts; the Brawl prompt; speed
#   t5-picks           SPEC 5: picksFor equals picks-before.json (recorded from git HEAD by record-picks.js) for 120 days; era decks
#   t7-scale           a list grown to 280,000 spellings by tail chunks: check stays fast
#   t8-compat          lists, prompts, tiers, norm, safeRe unchanged against orig-index.html (git HEAD copy)
#   t11-guard-places   SPEC 2 additions: guard names (q), "Houston, Texas", isle of / desert, no plural of a two-letter spelling
#   t2-browser         1366x768: a whole Practice dive, today's Daily, saved format, no console errors
#   t6-tail-browser    the wait while a list's tail is loading (dive and Brawl)
#   t9-phone           390x844 and 844x390 with touch
#   t10-browser-rank   curated data injected into the page: lure 30, Seafloor find 100, deep typo only as a button
cd "$(dirname "$0")" || exit 1
fail=0
for t in t0-load t3-scoring t4-matching t5-picks t7-scale t8-compat t11-guard-places t2-browser t6-tail-browser t9-phone t10-browser-rank; do
  node "$t.js" || fail=1
done
[ "$fail" = 0 ] && echo "ALL PASSED" || echo "SOME FAILED"
exit $fail
