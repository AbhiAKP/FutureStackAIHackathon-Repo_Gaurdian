#!/bin/sh
set -e

# Expect the REPO_URL variable from backend
if [ -z "$REPO_URL" ]; then
  echo "Error: REPO_URL not set"
  exit 1
fi

# Use scan-specific file names if SCAN_ID is provided
if [ -n "$SCAN_ID" ]; then
  OUT_FILE="/out/${SCAN_ID}_scorecard.json"
else
  OUT_FILE="/out/scorecard.json"
fi

echo "🔍 Running OpenSSF Scorecard scan for $REPO_URL..."
scorecard --repo="$REPO_URL" --format=json > "$OUT_FILE"

echo "✅ Scan complete. Results saved to $OUT_FILE"
