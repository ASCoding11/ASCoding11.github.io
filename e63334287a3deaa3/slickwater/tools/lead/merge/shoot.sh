#!/bin/bash
# shoot.sh <log> <query> <prefix> view...   (detached; PORT W H from outside)
S=/tmp/claude-0/s/401782281153/scratchpad; cd /home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater
log=$1; q=$2; p=$3; shift 3
nohup env NODE_PATH=$(npm root -g) W=${W:-1120} H=${H:-700} PORT=${PORT:-8971} timeout 900 node tests/shot.js "$q" "$p" "$@" > $S/$log 2>&1 < /dev/null &
