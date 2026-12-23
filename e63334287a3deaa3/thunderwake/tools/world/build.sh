#!/bin/sh
# build.sh <map> [-q]: makes one map. PY: a python with numpy, scipy, pillow, embreex · MESHOPT_DIR: a folder with meshoptimizer in node_modules · RAWDIR: scratch
cd "$(dirname "$0")" && ${PY:-python3} -B $1.py ${RAWDIR:-/tmp/raw} ../../assets/world $2 && node pack.mjs ${RAWDIR:-/tmp/raw}/$1 ../../assets/world/$1.glb && ls -la ../../assets/world | grep " $1\." | awk '{print $5,$9}'
