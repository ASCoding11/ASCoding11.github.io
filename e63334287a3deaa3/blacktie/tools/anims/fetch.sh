#!/bin/sh
# Downloads the motion that library.py bakes from, and the people tools/chars builds (about 1.6 GB unpacked, most of it
# the people's textures; none of it is committed):
#   ANIM_WORK=~/animwork sh fetch.sh [cmu] [ual] [style] [motion] [people]      (nothing named: all five)
# Files already there are kept, so it can be run again after adding a clip to library.py or a person to cast.py.
set -eu
W="${ANIM_WORK:-$HOME/animwork}"
HERE="$(cd "$(dirname "$0")" && pwd)"
[ $# -gt 0 ] || set -- cmu ual style motion people
get() { [ -s "$2" ] || { mkdir -p "$(dirname "$2")"; curl -fsSL --retry 3 -o "$2.part" "$1" && mv "$2.part" "$2"; }; }

# CMU Graphics Lab Motion Capture Database trials named in library.py, as glTF on the capture's own skeleton (the joint
# rotations unchanged), from the codepawl/cmu-mocap-glb dataset on Hugging Face
cmu() {
  for id in $(grep -oE "\(C, '[^']+'" "$HERE/library.py" | cut -d"'" -f2 | sort -u); do
    get "https://huggingface.co/datasets/codepawl/cmu-mocap-glb/resolve/main/skeleton/$id/${id}_skeleton.glb" "$W/cmu/$id.glb"
  done
}

# Quaternius' Universal Animation Library 1 and 2, Standard editions (CC0), from OpenGameArt
ual() {
  get https://opengameart.org/sites/default/files/universal_animation_librarystandard.zip "$W/ual1/ual1.zip"
  get https://opengameart.org/sites/default/files/universal_animation_library_2standard.zip "$W/ual2/ual2.zip"
  (cd "$W/ual1" && unzip -q -o ual1.zip)
  (cd "$W/ual2" && unzip -q -o ual2.zip)
}

# The 100STYLE dataset (Mason, Starke and Komura; CC BY 4.0): the five takes named in library.py, by the per-file links
# of https://ianxmason.github.io/100style/
style() {
  for f in Swat_ID:1ykUTh4HDYPPE1i_qZsTsVzvHeszAxTd8 Swat_FW:1fm5uB5_ILPxsAhj6vnkrS-xnKuptfMaI Swat_BW:1GLTQKL9P1oXj1yGErIoV9hZTzXH51phr \
           Swat_SW:1wz0f4O7Onz1YuzazbAp9b6Bh1pgxgHry Neutral_SR:1emz3b6EVwKskWyG4Fv8eDHPWRGv3Trbn; do
    get "https://drive.google.com/uc?export=download&id=${f#*:}" "$W/style/${f%%:*}.bvh"
  done
}

# The Microsoft Rocketbox avatar library (MIT), cut down to the files used: git fetches each one as it is checked out
rocketbox() {
  [ -d "$W/rocketbox/.git" ] || git clone -q --filter=blob:none --no-checkout https://github.com/microsoft/microsoft-rocketbox "$W/rocketbox"
  git -C "$W/rocketbox" config gc.auto 0
}
motion() {
  rocketbox
  for n in $(grep -ohE "(RB|'rb'), '[mf]_[^']+'" "$HERE"/*.py | cut -d, -f2 | tr -d " '" | sort -u); do
    for d in static xy xyz; do
      f="Assets/Animations/all_animations_max_motextr_$d/$n.max.fbx"
      [ -s "$W/rocketbox/$f" ] || git -C "$W/rocketbox" checkout -q HEAD -- "$f" 2>/dev/null || continue
      break
    done
    [ -s "$W/rocketbox/$f" ] || { echo "not found: $n" >&2; exit 1; }
  done
}
people() {
  rocketbox
  for p in $(grep -oE "'src': '[^']+'" "$HERE/../chars/cast.py" | cut -d"'" -f4 | sort -u); do
    git -C "$W/rocketbox" checkout -q HEAD -- "Assets/Avatars/$p/Export/${p##*/}.fbx" "Assets/Avatars/$p/Textures"   # (a file cut off part way is written again)
  done
}

for part in "$@"; do "$part"; done
echo "sources in $W"
