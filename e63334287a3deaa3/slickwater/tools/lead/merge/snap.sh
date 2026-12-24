#!/bin/bash
# snap.sh <name> <port> : a frozen copy of the last commit (only what the game needs), served on its own port, so tests don't see what is being worked on
S=/tmp/claude-0/s/401782281153/scratchpad/snap/$1; rm -rf $S; mkdir -p $S; cd /home/user/ASCoding11.github.io
git archive HEAD e63334287a3deaa3/slickwater e63334287a3deaa3/blacktie/assets lib account site.css adrefresh.js $(git ls-files e63334287a3deaa3 | grep -E '^e63334287a3deaa3/[^/]+\.(js|css|html)$') 2>/dev/null | tar -x -C $S
cd $S && (nohup python3 -m http.server $2 > /dev/null 2>&1 & echo $! > $S/.pid); sleep 1; du -sh $S | cut -f1; curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:$2/e63334287a3deaa3/slickwater/js/list.js
