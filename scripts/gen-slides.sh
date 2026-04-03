#!/bin/bash
# Week별 발표 슬라이드 생성
# Usage: ./scripts/gen-slides.sh [weekNum]
# Example: ./scripts/gen-slides.sh 1

set -e

WEEK=${1:-""}
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
TMP_DIR="$PROJECT_ROOT/.tmp-slides"
OUT_DIR="$PROJECT_ROOT/public/slides"

# Step 1: MDX → Markdown
echo "Step 1: Converting MDX to Markdown..."
if [ -n "$WEEK" ]; then
  npx tsx scripts/mdx-to-md.ts "$WEEK"
else
  npx tsx scripts/mdx-to-md.ts
fi

# Step 2: Markdown → reveal.js HTML
echo "Step 2: Generating reveal.js slides..."
mkdir -p "$OUT_DIR"

for md_file in "$TMP_DIR"/week-*.md; do
  [ -f "$md_file" ] || continue
  basename=$(basename "$md_file" .md)
  echo "  Processing: $basename"
  npx reveal-md "$md_file" --static "$OUT_DIR/$basename" --theme white 2>/dev/null || {
    echo "  Warning: reveal-md failed for $basename, skipping"
    continue
  }
done

# Cleanup
rm -rf "$TMP_DIR"

echo "Done! Slides generated in $OUT_DIR/"
