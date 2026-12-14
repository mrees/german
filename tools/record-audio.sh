#!/bin/bash
# Records every phrase in site/audio/phrases.tsv with the Mac's German voice "Anna".
# Makes site/audio/N.m4a (normal speed) and site/audio/N-s.m4a (slow). Mac only.
# Run from the duogerman folder after `node tools/make-phrases.js`:  bash tools/record-audio.sh
# Existing files are kept; pass --all to record everything again.
set -euo pipefail
cd "$(dirname "$0")/../site/audio"
VOICE="${VOICE:-Anna}"
say -v '?' | grep -q "^$VOICE " || { echo "Voice $VOICE is not installed"; exit 1; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
count=0
while IFS=$'\t' read -r n text; do
  [ -z "$n" ] && continue
  for speed in normal slow; do
    if [ "$speed" = normal ]; then out="$n.m4a"; rate=165; else out="$n-s.m4a"; rate=105; fi
    [ -f "$out" ] && [ "${1:-}" != "--all" ] && continue
    say -v "$VOICE" -r "$rate" -o "$tmp/c.aiff" -- "$text"
    afconvert -f m4af -d aac -c 1 -b 40000 "$tmp/c.aiff" "$out"
    count=$((count + 1))
  done
done < phrases.tsv
echo "Recorded $count files. Folder size: $(du -sh . | cut -f1)"
