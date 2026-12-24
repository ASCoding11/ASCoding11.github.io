#!/bin/bash
# take.sh <part> [look] : what a part changed outside its own files, outside addresses, caches, big files; then merge it (list.js and tour.json are joined by joinlists.py)
cd /home/user/ASCoding11.github.io; p=$1; b=origin/claude/gb-$p; G=e63334287a3deaa3/slickwater/; T=/tmp/claude-0/s/401782281153/scratchpad/tools
echo "== $p $(git log -1 --format='%h %s' $b | cut -c1-100)"
echo "outside the game: $(git diff --name-only HEAD...$b 2>/dev/null | grep -v "^$G" | tr '\n' ' ')"
if [ "$2" = look ]; then git diff --stat=140 HEAD...$b -- $G 2>/dev/null | sed "s#$G##" | grep -E 'js/|index|css|json|bin|tools|tests|\.md' | grep -v "assets/city/t/" | cut -c1-120 | head -40; fi
echo "addresses: $(git diff HEAD...$b -- $G 2>/dev/null | grep -E '^\+' | grep -oE 'https?://[^"'"'"' )>]+' | sort | uniq -c | sort -rn | head -12 | tr '\n' ' ')"
echo "caches/odd: $(git diff --name-only --diff-filter=A HEAD...$b 2>/dev/null | grep -E '__pycache__|\.pyc|\.log$|\.pkl$|node_modules|\.DS_Store' | tr '\n' ' ')"
echo "keys: $(git diff HEAD...$b -- $G 2>/dev/null | grep -E '^\+' | grep -iE 'api[_-]?key|secret|password|bearer |token=' | cut -c1-160 | head -4)"
[ "$2" = look ] && exit 0
git merge --no-commit --no-ff $b 2>&1 | grep -E "CONFLICT|fatal|error|Already" ; python3 -I $T/joinlists.py $p
U=$(git diff --name-only --diff-filter=U); [ -n "$U" ] && echo "unsettled: $U"; exit 0
