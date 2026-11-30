#!/bin/bash
# Fast stills: bundle once, then render frames from the bundle. usage: scripts/stills.sh <CompositionId> <frame> [frame …]
# → out/review/<id>-<frame>.jpg + out/review/<id>-sheet.jpg (all frames side by side)
set -euo pipefail
cd "$(dirname "$0")/.."
ID="$1"; shift
mkdir -p out/review
npx remotion bundle src/index.ts --out-dir work/bundle --log=error > /dev/null
files=()
for f in "$@"; do
  npx remotion still work/bundle "$ID" "out/review/$ID-$f.jpg" --frame="$f" --log=error > /dev/null &
  files+=("out/review/$ID-$f.jpg")
  [ $(( ${#files[@]} % 4 )) -eq 0 ] && wait
done
wait
args=(); for p in "${files[@]}"; do args+=(-i "$p"); done
ffmpeg -v error -y "${args[@]}" -filter_complex "$(for i in $(seq 0 $((${#files[@]}-1))); do printf "[%d]" $i; done)hstack=${#files[@]},scale=$((360*${#files[@]})):-1" "out/review/$ID-sheet.jpg"
echo "out/review/$ID-sheet.jpg"
