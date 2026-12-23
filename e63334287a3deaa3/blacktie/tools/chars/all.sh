#!/bin/sh
# All the people, four at a time, and the rig they share:  sh all.sh <Rocketbox Avatars folder> <work folder> [kinds]
# The .glb files land in <work folder>/glb: copy them to ../../assets/ and bump VERSION in js/chars.js.
set -eu
A=$1; O=$2; shift 2; [ $# -gt 0 ] || set -- agent sentry sentry2 enforcer elite marksman civm1 civm2 civm3 civf1 civf2 civf3 partym1 partym2 waiter partyf1 partyf2
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$O/glb" "$O/raw"; export A O D
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c 'python3 -I -B "$D/people.py" {} "$A" "$O/raw" && node "$D/pack.mjs" "$O/raw/{}" "$O/glb/{}.glb"'
if [ -f "$O/raw/agent/raw.json" ] && [ -f "$O/raw/civf1/raw.json" ]; then python3 -I -B "$D/rig.py" "$O/raw"; fi
