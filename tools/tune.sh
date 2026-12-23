#!/usr/bin/env bash
# 航路と道を全部、同時に探して、短い表にする。bash tools/tune.sh [探す回数] ["航路:道 航路:道"]
cd "$(dirname "$0")/.."; R=${1:-120}; L=${2:-calm:mass bell:mass crane:mass mill:mass yard:mass rift:mass rift:trio soot:mass soot:gears dusk:mass dusk:trio dusk:gears}; D=$(mktemp -d)
for p in $L; do
  node tools/search.mjs "${p%%:*}" --only "${p##*:}" --rounds "$R" --seeds 16 --short > "$D/$p.txt" & done
wait
for p in $L; do cat "$D/$p.txt"; done
