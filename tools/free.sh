#!/usr/bin/env bash
# 自由な遊びの釣り合いを、20に分けて同時に測る。bash tools/free.sh [探す回数]
cd "$(dirname "$0")/.."; D=$(mktemp -d)
for b in line fork comb rows gate; do for c in 1,2 3,4 5,6 7,8; do node tools/free.mjs $b --code $c --rounds "${1:-40}" > "$D/$b-$c.txt" & done; done; wait
cat "$D"/*.txt | node tools/free.mjs --sum
