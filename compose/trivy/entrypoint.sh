#!/bin/sh
set -e

TEMP_DIR="/workdir/tmp_scan"

# Clean only the temporary directory, not /workdir itself
rm -rf "$TEMP_DIR"

# If REPO_URL is provided, clone it into a temp directory
if [ -n "$REPO_URL" ]; then
  echo "🔍 Cloning repository from $REPO_URL ..."
  git clone --depth=1 "$REPO_URL" "$TEMP_DIR"
  SCAN_TARGET="$TEMP_DIR"
else
  echo "📁 Using existing /workdir contents for scan..."
  SCAN_TARGET="/workdir"
fi

# Run Trivy filesystem scan
echo "🧪 Running filesystem vulnerability scan..."
fs_output=$(trivy fs --format json --quiet "$SCAN_TARGET" 2>&1)
fs_exit=$?

# Run Trivy config scan (IaC/misconfigurations)
echo "⚙️ Running configuration (IaC) scan..."
config_output=$(trivy config --format json --quiet "$SCAN_TARGET" 2>&1)
config_exit=$?

# Determine overall status
if [ $fs_exit -gt 1 ] || [ $config_exit -gt 1 ]; then
    status="error"
    [ $fs_exit -gt 1 ] && echo "❌ Filesystem scan failed: $fs_output" >&2
    [ $config_exit -gt 1 ] && echo "❌ Config scan failed: $config_output" >&2
    exit 1
elif [ $fs_exit -eq 1 ] || [ $config_exit -eq 1 ]; then
    status="partial"
else
    status="ok"
fi

# Save results in /out with scan-specific file names
mkdir -p /out
if [ -n "$SCAN_ID" ]; then
  OUTPUT_FILE="/out/${SCAN_ID}_trivy.json"
else
  OUTPUT_FILE="/out/trivy.json"
fi

echo "{\"status\": \"$status\", \"filesystem\": $fs_output, \"config\": $config_output}" > "$OUTPUT_FILE"

# Stream results for logs
echo "✅ Trivy scan complete. Results written to $OUTPUT_FILE"
cat "$OUTPUT_FILE"
