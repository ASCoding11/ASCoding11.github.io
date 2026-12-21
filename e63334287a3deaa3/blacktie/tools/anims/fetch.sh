#!/bin/sh
# Downloads the motion that library.py bakes from (about 125 MB unpacked; none of it is committed):
#   ANIM_WORK=~/animwork sh fetch.sh
# Files already there are kept, so it can be run again after adding a clip to library.py.
set -eu
W="${ANIM_WORK:-$HOME/animwork}"
HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$W/cmu" "$W/ual1" "$W/ual2"

# CMU Graphics Lab Motion Capture Database trials named in library.py, as glTF on the capture's own skeleton
# (the joint rotations unchanged), from the codepawl/cmu-mocap-glb dataset on Hugging Face
for id in $(grep -oE "\(C, '[^']+'" "$HERE/library.py" | cut -d"'" -f2 | sort -u); do
  [ -s "$W/cmu/$id.glb" ] || curl -fsSL -o "$W/cmu/$id.glb" \
    "https://huggingface.co/datasets/codepawl/cmu-mocap-glb/resolve/main/skeleton/$id/${id}_skeleton.glb"
done

# Quaternius' Universal Animation Library 1 and 2, Standard editions (CC0), from OpenGameArt
[ -s "$W/ual1/ual1.zip" ] || curl -fsSL -o "$W/ual1/ual1.zip" https://opengameart.org/sites/default/files/universal_animation_librarystandard.zip
[ -s "$W/ual2/ual2.zip" ] || curl -fsSL -o "$W/ual2/ual2.zip" https://opengameart.org/sites/default/files/universal_animation_library_2standard.zip
(cd "$W/ual1" && unzip -q -o ual1.zip)
(cd "$W/ual2" && unzip -q -o ual2.zip)
echo "sources in $W"
