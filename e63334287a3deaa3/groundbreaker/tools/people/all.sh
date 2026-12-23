#!/bin/sh
# The people, four at a time:  sh all.sh <Rocketbox Avatars folder> <work folder> [kinds]     (PY, MESHOPT_DIR as in ../README.md)
set -eu
A=$1; O=$2; shift 2; [ $# -gt 0 ] || set -- inesb inesh marisol olu dot hush ruth fire townA townB townC townD
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$O/glb" "$O/raw"; export A O D
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c '${PY:-python3} -B "$D/people.py" {} "$A" "$O/raw" && node "$D/pack.mjs" "$O/raw/{}" "$O/glb/{}.glb"'
[ -d "$O/raw/inesb" ] && [ -d "$O/raw/inesh" ] && ${PY:-python3} -B "$D/merge.py" "$O/raw" inesb inesh ines && node "$D/pack.mjs" "$O/raw/ines" "$O/glb/ines.glb"
