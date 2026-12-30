#!/bin/bash
# done.sh <part> [more message] : finish a merge whose conflicts I settled by hand (nothing unsettled, no marks left, lists good), then commit
cd /home/user/ASCoding11.github.io; U=$(git diff --name-only --diff-filter=U); for f in $U; do grep -q '^<<<<<<< \|^>>>>>>> ' $f && { echo "marks left in $f"; exit 1; }; done
[ -f .git/MERGE_HEAD ] || { echo "no merge open"; exit 1; }
git merge-base --is-ancestor $(cat .git/MERGE_HEAD | head -1) origin/claude/gb-$1 || { echo "the open merge is not $1"; exit 1; }
git add -A e63334287a3deaa3/slickwater && (cd e63334287a3deaa3/slickwater && node tests/list-check.js) || exit 1
git commit -q -m "Grand Burglary rebuild: take in the $1 part" ${2:+-m "$2"} -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Cw2rM8RaDexdT3mMVuZpaA" && git log --oneline -1
