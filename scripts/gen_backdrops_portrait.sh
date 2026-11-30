#!/bin/bash
# Portrait (9:16) versions of the long-form's generated landscapes, for the bright ASCII shorts style.
# usage: scripts/gen_backdrops_portrait.sh [prompts.json] [name ...]  → public/backdrops/ascii/<name>.png + 1080x1920 .jpg
# OpenRouter (openai/gpt-image-2). Key: ~/.config/openrouter/api_key. Request/response JSON stays in work/backdrop-gen/.
set -uo pipefail
cd "$(dirname "$0")/.."
PROMPTS="${1:-templates/backdrop-prompts-portrait.json}"
[ $# -gt 0 ] && shift
OUT=public/backdrops/ascii
TMP=work/backdrop-gen
mkdir -p "$OUT" "$TMP"
KEY="$(tr -d '[:space:]' < "$HOME/.config/openrouter/api_key")"
COMMON="$(jq -r .common "$PROMPTS")"
NAMES=("$@")
[ ${#NAMES[@]} -eq 0 ] && NAMES=($(jq -r '.prompts | keys[]' "$PROMPTS"))
one() {
  local name="$1" body="$TMP/body_$1.json" resp="$TMP/resp_$1.json"
  jq -n --arg p "$(jq -r --arg n "$name" '.prompts[$n]' "$PROMPTS") $COMMON" \
    '{model:"openai/gpt-image-2", prompt:$p, aspect_ratio:"9:16", quality:"high"}' > "$body"
  curl -sS https://openrouter.ai/api/v1/images -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" --data @"$body" -o "$resp"
  if jq -e '.data[0].b64_json' "$resp" > /dev/null 2>&1; then
    jq -r '.data[0].b64_json' "$resp" | base64 --decode > "$OUT/$name.png"
    ffmpeg -v error -y -i "$OUT/$name.png" -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" -q:v 2 "$OUT/$name.jpg"
    echo "$name ok, cost \$$(jq -r '.usage.cost // "?"' "$resp")"
  else
    echo "$name FAILED: $(jq -r '.error.message // .' "$resp" | head -c 300)"
  fi
}
for n in "${NAMES[@]}"; do one "$n" & done
wait
