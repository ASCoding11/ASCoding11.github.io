#!/bin/sh
# Thunderwake's people, four at a time:  sh all.sh <Rocketbox Avatars folder> <work folder> [kinds]
# The .glb files land in <work folder>/glb: copy them to ../../assets/people/ and raise TW.ASSET_V in js/core.js.
set -eu
A=$1; O=$2; shift 2; [ $# -gt 0 ] || set -- kit under morwenna vane lampman stoker hand foreman denzil jago tamsin
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$O/glb" "$O/raw"; export A O D
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c '${PY:-python3} -B "$D/people.py" {} "$A" "$O/raw" && node "$D/pack.mjs" "$O/raw/{}" "$O/glb/{}.glb"'
# Kit in the flight undersuit is Kit's head on the base body
[ -d "$O/raw/under" ] && [ -d "$O/raw/kit" ] && ${PY:-python3} -B "$D/suit.py" "$O/raw" && node "$D/pack.mjs" "$O/raw/kitsuit" "$O/glb/kitsuit.glb"
