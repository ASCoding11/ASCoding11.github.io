#!/bin/sh
# Reveal / results / menu / Spanish tests for SPEC section 6 (index.html outside the marked region, es.js).
#   sh /tmp/claude-0/s/899252238317/scratchpad/screens-work/run-screens.sh      (DW_VERBOSE=1 to see every assertion)
# Each test serves the repo with python3 -m http.server on a free port and stops it afterwards; screenshots go to
# /tmp/claude-0/s/899252238317/scratchpad/shots-screens/.
#   s1-daily <size> <others>  a whole Daily with curated data injected and a stand-in database (12, 3 and 0 other divers)
#   s2-practice <size>        a whole Practice dive through the real buttons, nothing injected
#   s3-spanish <size>         the same Daily in English and Spanish, text compared element by element
#   s4-saves <size>           hand-made localStorage saves in the old formats; the shown Best depth
#   s5-stress <size>          the fullest reveal on the longest questions
#   s6-standing               the results line case by case (long answers, ties, alone, a list that didn't load, offline)
cd "$(dirname "$0")" || exit 1
fail=0
node s1-daily.js desk 12 || fail=1
node s1-daily.js port 3 || fail=1
node s1-daily.js side 12 || fail=1
node s6-standing.js || fail=1
for z in desk port side; do
  node s2-practice.js $z || fail=1
  node s3-spanish.js $z || fail=1
  node s4-saves.js $z || fail=1
  node s5-stress.js $z || fail=1
done
[ "$fail" = 0 ] && echo "ALL SCREEN TESTS PASSED" || echo "SOME SCREEN TESTS FAILED"
exit $fail
