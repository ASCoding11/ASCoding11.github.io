#!/bin/bash
# seq.sh <log> <port> "ENV … test.js" … : one test after the other, their last lines into the log
L=$1; P=$2; shift 2; cd /home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater
for t in "$@"; do set -- $t; f=${@: -1}; e="${t% *}"; [ "$e" = "$f" ] && e=""; o=/tmp/claude-0/s/401782281153/scratchpad/seq_$(echo "$t" | tr -c 'A-Za-z0-9=\n' '_').txt
 a=$(date +%s); env W=480 H=270 Q=low PORT=$P NODE_PATH=$(npm root -g) $e timeout ${TL:-1200} node tests/play.js tests/$f > $o 2>&1 < /dev/null; r=$?; echo "$t | exit $r | $(( $(date +%s) - a )) s | $(grep -c '^ok' $o) ok | $(grep '^FAIL' $o | head -5 | tr '\n' ';' | cut -c1-500)" >> $L; done; echo DONE >> $L
