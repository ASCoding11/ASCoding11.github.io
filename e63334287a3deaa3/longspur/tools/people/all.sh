#!/bin/sh
# Builds every body and head in cast.py into ../../assets/people (or $OUT).   sh all.sh <Rocketbox Avatars folder> [kind ...]
# Needs python with numpy, scipy and pillow, and node with the meshoptimizer package (MESHOPT_DIR: where it is installed).
set -e
here=$(cd "$(dirname "$0")" && pwd); src=$1; shift; raw=${RAW:-/tmp/longspur-people}; mkdir -p "$raw"
py=${PYTHON:-python3}; kinds=${*:-$($py -I -c "import sys; sys.path.insert(0, '$here'); from cast import CAST; print(' '.join(CAST))")}
for k in $kinds; do $py -I -B "$here/people.py" "$k" "$src" "$raw"; node "$here/pack.mjs" "$raw/$k" "${OUT:-$here/../../assets/people}"; done
