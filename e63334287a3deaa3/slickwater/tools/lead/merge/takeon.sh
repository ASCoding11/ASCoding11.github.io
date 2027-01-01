#!/bin/bash
# takeon.sh part... : takeall.sh over and over: a conflict that is only the versions in city.js is settled by itself
T=/tmp/claude-0/s/401782281153/scratchpad/tools; cd /home/user/ASCoding11.github.io; C=e63334287a3deaa3/slickwater/js/city/city.js; P=("$@")
settle() { U=$(git diff --name-only --diff-filter=U); [ "$U" = "$C" ] || return 1; python3 -I $T/cityver.py && node --check $C && git add $C && (cd e63334287a3deaa3/slickwater && node tests/list-check.js) && git commit -q -m "Grand Burglary rebuild: take in the $1 part" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Cw2rM8RaDexdT3mMVuZpaA" && git log --oneline -1; }
if [ "$1" = "--go" ]; then shift; P=("$@"); settle "${P[0]}" || { echo "STOP ${P[0]}"; exit 1; }; P=("${P[@]:1}"); fi
for p in "${P[@]}"; do bash $T/takeall.sh $p || settle $p || { echo "STOPPED at $p"; exit 1; }; done; echo ALL DONE
