#!/bin/sh
# Copies the lead's working files (specs, guides, blind-test data, test suites, helper scripts, agent reports) from
# the scratchpad into the repo, so they survive the container. Run before every checkpoint commit.
S=/tmp/claude-0/s/899252238317/scratchpad
W=/root/.claude/projects/-home-user-ASCoding11-github-io/8bf4734d-3efb-5df3-8cbb-28e213e5115b
D=/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools/dev
mkdir -p $D/notes $D/data $D/scripts $D/tests-core $D/tests-screens $D/pilot $D/workflows
cp $S/SPEC.md $S/SPEC-A4.md $S/CURATOR_GUIDE.md $S/CURATOR_BRIEF.md $S/STATE.md $S/FEEDS_FORMAT.md $S/pilot-report.txt $D/notes/ 2>/dev/null
node -e 'const r=require(process.argv[1]).filter(o=>!/^probe batch/.test(o.label||""));require("fs").writeFileSync(process.argv[2],JSON.stringify(r,null,1))' $S/agent-reports.json $D/notes/agent-reports.json 2>/dev/null
cp $S/probes.json $S/probe-misses.json $S/prompts-all.json $S/cur-lists.json $S/cur-batches.json $S/wave-*.json $S/waves-done.json $D/data/ 2>/dev/null
cp $S/tests-core/t11-guard-places.js $D/tests-core/ 2>/dev/null; cp $S/mkwave.js $S/mkcur.js $S/peek.js $S/harness-orig.js $S/verify-picks.js $S/baseline.js $S/save-dev.sh $D/scripts/ 2>/dev/null
cp $S/cur-env/tools/probe.js $D/scripts/probe.js
cp $S/tests-core/*.js $S/tests-core/*.sh $S/tests-core/picks-before.json $D/tests-core/ 2>/dev/null
cp $S/screens-work/*.sh $D/tests-screens/; for f in $S/screens-work/*.js; do case $f in */inline.js) ;; *) cp $f $D/tests-screens/;; esac; done
for f in play.js apply-only.js gen-block.js resolve.js accept.js misses.js gen-adds.js gen-adds2.js; do cp $S/pilot/$f $D/pilot/ 2>/dev/null; done
cp $W/workflows/scripts/*.js $D/workflows/ 2>/dev/null
du -sh $D
