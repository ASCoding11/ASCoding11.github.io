#!/bin/sh
# Download the three photographed skies (Poly Haven, CC0; about 55 MB): sh fetch.sh <folder>
set -e
mkdir -p "$1"
for n in kloofendal_48d_partly_cloudy_puresky kloppenheim_06_puresky belfast_sunset_puresky; do
  [ -s "$1/$n.4k.hdr" ] || curl -sS --fail -A 'asset-list/1.0' "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/${n}_4k.hdr" -o "$1/$n.4k.hdr"
done
