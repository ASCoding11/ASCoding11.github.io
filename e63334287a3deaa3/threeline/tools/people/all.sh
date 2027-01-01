#!/bin/sh
# Threeline's people, four at a time:  sh all.sh <Rocketbox Avatars folder> <work folder> [kinds]
# The .glb files land in <work folder>/glb: copy them to ../../assets/people/ and raise TL.ASSET_V in js/core.js.
set -eu
A=$1; O=$2; shift 2; [ $# -gt 0 ] || set -- marlow dez pip ada nell clipper clipper2 brute crake glow glow2 halogen hem hembig benny jo win mags mum teo pa pb pc pd pe pf
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$O/glb" "$O/raw"; export A O D
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c '${PY:-python3} -B "$D/people.py" {} "$A" "$O/raw" && node "$D/pack.mjs" "$O/raw/{}" "$O/glb/{}.glb"'
# The maker's tags, and the red cross and hospital's name on Dez's mother's card, painted out of the finished files.
"${PY:-python3}" -B "$D/marks.py" "$O"/glb/*.glb
