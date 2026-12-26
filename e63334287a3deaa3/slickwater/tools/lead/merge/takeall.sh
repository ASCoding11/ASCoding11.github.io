#!/bin/bash
# takeall.sh part... : take.sh for each, with the usual conflicts settled; stops at any other (settle it, git commit -m "...", go on with the rest)
T=/tmp/claude-0/s/401782281153/scratchpad/tools; cd /home/user/ASCoding11.github.io; G=e63334287a3deaa3/slickwater
for p in "$@"; do
  $T/take.sh $p
  U=$(git diff --name-only --diff-filter=U)
  if [ -n "$U" ]; then
    for f in $(echo "$U" | grep -E "README.md$|credits/.*\.md$"); do python3 -I $T/both.py $f && git add $f; done
    U=$(git diff --name-only --diff-filter=U); if [ -n "$U" ]; then echo "STOP $p: $U"; exit 1; fi
  fi
  (cd $G && node tests/list-check.js) || { echo "STOP $p: list-check"; exit 1; }
  git commit -q -m "Grand Burglary rebuild: take in the $p part" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Cw2rM8RaDexdT3mMVuZpaA"; git log --oneline -1
done
