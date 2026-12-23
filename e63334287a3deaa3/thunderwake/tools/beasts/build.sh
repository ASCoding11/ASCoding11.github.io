#!/bin/sh
# build.sh [name ...]: animals (gnash snarl ox hound sheep hen goose), chariot, clay, serpent. PY: a python with numpy, scipy, pillow, embreex, scikit-image, trimesh
# MESHOPT_DIR: a folder with meshoptimizer in node_modules · ROCKETBOX: its Assets/Animals · RAWDIR: scratch
cd "$(dirname "$0")" || exit 1; OUT=../../assets/beasts; RAW=${RAWDIR:-/tmp/raw}; mkdir -p "$RAW" $OUT
for n in ${@:-gnash snarl ox hound sheep hen goose chariot clay serpent}; do
  case $n in chariot|clay|serpent) ${PY:-python3} -B -I $n.py "$RAW" || exit 1 ;; *) ${PY:-python3} -B -I beasts.py "$ROCKETBOX" "$RAW" $n || exit 1 ;; esac
  node pack.mjs "$RAW/$n" $OUT/$n.glb || exit 1
done
