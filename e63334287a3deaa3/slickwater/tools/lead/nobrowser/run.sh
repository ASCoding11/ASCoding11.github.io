#!/bin/bash
# The game's tests without a browser. First time: npm install jsdom@31 @napi-rs/canvas sharp gl@10.0.0-rc.3 node-web-audio-api in an empty folder NB outside the repo, and copy playwright/ from here into NB/node_modules/.
#   NB=/somewhere tools/lead/nobrowser/run.sh play smoke                      one test through tests/play.js, without drawing (about half a minute)
#   NB=/somewhere GL=1 W=960 HH=540 Q=medium OUT=/tmp/p_ .../run.sh play fly   really draws the 3D view into pictures (minutes, 4 GB; the panels over it are not drawn)
#   NB=/somewhere MAX=1500 REAL=2400 V=1 .../run.sh story golden-gull 0       one mission, played by tests/story-bot.js; it prints when it is over
#   ... run.sh all names.txt /tmp/results 2                                   many, so many at once; /tmp/results/sum.txt has a line for each. Each takes 1.7 GB
H=$(cd "$(dirname "$0")" && pwd); cd "$H/../../.."; export ROOT=${ROOT:-$(cd ../.. && pwd)} NODE_PATH=${NB:?folder with the packages}/node_modules W=${W:-480} H=${HH:-270} Q=${Q:-low} OUT=${OUT:-/tmp/p_}; K=$1; shift
N="node --max-old-space-size=${MEM:-5000}"
case $K in
  play) exec timeout ${TL:-900} $N tests/play.js tests/$1.js;;
  story) exec timeout ${TL:-2600} $N tests/story-play.js "$@";;
  all) mkdir -p $2; export S=$H O=$2; xargs -P ${3:-2} -I{} bash -c 'a=$SECONDS; OUT=$O/p_{}_ tools/lead/nobrowser/run.sh play {} > $O/{}.txt 2>&1; r=$?; echo "{} | exit $r | $((SECONDS-a)) s | $(grep -E "^(FAIL|SCRIPT|SYSTEMS)" $O/{}.txt | head -4 | tr "\n" ";" | cut -c1-400)" >> $O/sum.txt' < $1;;
esac
