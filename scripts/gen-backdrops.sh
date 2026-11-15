#!/bin/bash
# Vertical backdrops for the bright ASCII style, generated through OpenRouter (openai/gpt-image-2), in parallel.
# usage: scripts/gen-backdrops.sh [name ...]   (default: every prompt in scripts/backdrop-prompts.json)
# Writes public/backdrops/ascii/<name>.jpg (1080x1920). About $0.13 each. Key: ~/.config/openrouter/api_key (never in git).
set -uo pipefail
cd "$(dirname "$0")/.."
PROMPTS=scripts/backdrop-prompts.json
OUT=public/backdrops/ascii
TMP=work/backdrops
mkdir -p "$OUT" "$TMP"
KEY="$(tr -d '[:space:]' < "$HOME/.config/openrouter/api_key")"
COMMON="$(jq -r .common "$PROMPTS")"
NAMES=("$@")
[ ${#NAMES[@]} -eq 0 ] && NAMES=($(jq -r '.prompts | keys[]' "$PROMPTS"))

one() {
  local name="$1" body="$TMP/$1.body.json" resp="$TMP/$1.resp.json"
  jq -n --arg p "$(jq -r --arg n "$name" '.prompts[$n]' "$PROMPTS") $COMMON" \
    '{model:"openai/gpt-image-2", prompt:$p, aspect_ratio:"9:16", quality:"high"}' > "$body"
  curl -sS https://openrouter.ai/api/v1/images -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
    --data @"$body" -o "$resp"
  if jq -e '.data[0].b64_json' "$resp" > /dev/null 2>&1; then
    jq -r '.data[0].b64_json' "$resp" | base64 --decode > "$TMP/$name.png"
    ffmpeg -v error -y -i "$TMP/$name.png" -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" -q:v 2 "$OUT/$name.jpg"
    echo "$name ok ($(ffprobe -v error -show_entries stream=width,height -of csv=p=0 "$TMP/$name.png")), cost \$$(jq -r '.usage.cost // "?"' "$resp")"
  else
    echo "$name FAILED: $(jq -r '.error.message // .' "$resp" | head -c 300)"
  fi
}
for n in "${NAMES[@]}"; do one "$n" & done
wait
