#!/bin/bash
# Copy SF Mono (Apple's font, used by the bright ASCII style for numbers, labels and the type glyphs) from this Mac
# into public/fonts. It is never committed. Without it the glyphs fall back to Menlo.
set -uo pipefail
cd "$(dirname "$0")/.."
mkdir -p public/fonts
for w in Regular Medium Semibold; do
  for d in /Library/Fonts "$HOME/Library/Fonts" /System/Applications/Utilities/Terminal.app/Contents/Resources/Fonts; do
    if [[ -f "$d/SF-Mono-$w.otf" ]]; then cp "$d/SF-Mono-$w.otf" public/fonts/; break; fi
  done
done
ls public/fonts/SF-Mono-*.otf >/dev/null 2>&1 && echo "SF Mono ok" || echo "SF Mono not found (falls back to Menlo): install it from developer.apple.com/fonts"
