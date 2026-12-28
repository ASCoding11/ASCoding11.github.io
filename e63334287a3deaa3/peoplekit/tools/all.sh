#!/bin/sh
# Builds the kit's own bodies and heads (cast.py) into ../assets with Longspur's tools.   sh all.sh <Rocketbox Avatars folder> [kind ...]
# (what it needs, and MESHOPT_DIR: ../../longspur/tools/people/README.md)
set -e
here=$(cd "$(dirname "$0")" && pwd); src=$1; shift; py=${PYTHON:-python3}; export CAST_DIR="$here"
kinds=${*:-$($py -I -B -c "import sys; sys.path.insert(0, '$here'); from cast import CAST; print(' '.join(CAST))")}
OUT=${OUT:-$here/../assets} RAW=${RAW:-/tmp/peoplekit} sh "$here/../../longspur/tools/people/all.sh" "$src" $kinds
