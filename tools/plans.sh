#!/usr/bin/env bash
# 航路ごとの設計図の値打ちを、分けて同時に測る。bash tools/plans.sh [分ける数]
cd "$(dirname "$0")/.."; D=$(mktemp -d); N=${1:-18}
for ((i = 0; i < N; i++)); do node tools/plans.mjs --part $i/$N "${@:2}" > "$D/$i.txt" & done; wait
cat "$D"/*.txt | sort
