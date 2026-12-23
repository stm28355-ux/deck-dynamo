#!/usr/bin/env bash
# 札ごとの値打ちを、分けて同時に測る（約1分）。bash tools/worth.sh
cd "$(dirname "$0")/.."; D=$(mktemp -d); N=${1:-18}
for ((i = 0; i < N; i++)); do node tools/worth.mjs --part $i/$N --stages "${2:-8}" --rounds 10 > "$D/$i.txt" & done; wait
cat "$D"/*.txt | sort -k1,1 -r
