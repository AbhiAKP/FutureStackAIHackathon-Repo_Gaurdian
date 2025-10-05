#!/bin/sh
set -e

# -----------------------------
# Repo Guardian - Gitleaks Agent
# -----------------------------

# Ensure environment
if [ -z "$WORKDIR" ]; then
  echo "ERROR: WORKDIR environment variable not set"
  exit 1
fi

# Allow Git discovery outside repo root
export GIT_DISCOVERY_ACROSS_FILESYSTEM=1

# Prepare output directory
mkdir -p /out

# Use scan-specific file names if SCAN_ID is provided
if [ -n "$SCAN_ID" ]; then
  REPORT_PATH="/out/${SCAN_ID}_gitleaks_raw.json"
  OUTPUT_FILE="/out/${SCAN_ID}_gitleaks.json"
else
  REPORT_PATH="/out/gitleaks_raw.json"
  OUTPUT_FILE="/out/gitleaks.json"
fi

echo "🔍 Running Gitleaks secret scan on $WORKDIR..."

# Optional: use repo-specific config if present
if [ -f "$WORKDIR/.gitleaks.toml" ]; then
  echo "ℹ️ Using custom .gitleaks.toml config found in repo."
  CONFIG_OPT="--config-path $WORKDIR/.gitleaks.toml"
else
  CONFIG_OPT=""
fi

# Run Gitleaks and write directly to file
gitleaks detect $CONFIG_OPT \
  --source "$WORKDIR" \
  --report-path "$REPORT_PATH" \
  --report-format json \
  --no-banner || true

EXIT_CODE=$?

# Interpret exit codes:
# 0 = no leaks, 1 = leaks found, >1 = error
if [ $EXIT_CODE -eq 0 ]; then
  STATUS="ok"
elif [ $EXIT_CODE -eq 1 ]; then
  STATUS="partial"
else
  STATUS="error"
fi

# Validate JSON before final aggregation
if jq empty "$REPORT_PATH" >/dev/null 2>&1; then
  FINDINGS=$(cat "$REPORT_PATH")
else
  echo "⚠️ Warning: Gitleaks output invalid JSON; substituting empty array"
  FINDINGS="[]"
fi

# Write unified report
echo "{\"status\": \"$STATUS\", \"findings\": $FINDINGS}" > "$OUTPUT_FILE"

# Display summary
echo "✅ Gitleaks scan complete. Status: $STATUS"
echo "📄 Results saved to $OUTPUT_FILE"

# Stream JSON to stdout for backend / MCP use
cat "$OUTPUT_FILE"

exit 0
