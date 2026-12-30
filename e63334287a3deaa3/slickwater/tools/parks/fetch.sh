#!/bin/sh
# Asks an Overpass server for the parks' map data, one question at a time:  sh tools/parks/fetch.sh <new empty folder>
set -e; mkdir -p "$1"; cd "$1"; U=${OVERPASS:-https://overpass-api.de/api/interpreter}
q() {
  for i in 1 2 3; do c=$(curl -s -m 110 -A "map-tool/1.0" -o "$1.json" -w "%{http_code}" --data-urlencode "data=[out:json][timeout:100][bbox:40.698,-74.022,40.778,-73.965];$2" "$U") || c=0; [ "$c" = 200 ] && break; sleep 20; done
  echo "$1 $c"; [ "$c" = 200 ]; sleep 5
}
q nodes '(node[amenity~"bench|fountain|drinking_water|bicycle_parking|clock|toilets|waste_basket"];node[historic];node[tourism~"artwork|information"];node[barrier];node[highway~"street_lamp|steps|elevator"];node[leisure];node[man_made];node[natural=tree];node[entrance=main];);out;'
q ways '(way[leisure];way[historic];way[tourism~"artwork|attraction|zoo|carousel"];way[barrier];way[natural];way[amenity~"bench|fountain|toilets|theatre"];way[landuse~"grass|flowerbed|recreation_ground|meadow"];way[man_made];);out geom;'
q paths '(way[highway~"footway|path|steps|pedestrian|cycleway"];);out geom;'
q rels '(rel[leisure];rel[natural];rel[highway=pedestrian];rel[landuse~"grass|flowerbed"];);out geom;'
