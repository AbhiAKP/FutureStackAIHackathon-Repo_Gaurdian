#!/bin/sh

# Semgrep entrypoint script for Repo Guardian MCP agent
set -e

# Check if WORKDIR is provided
if [ -z "$WORKDIR" ]; then
    echo "ERROR: WORKDIR environment variable not set"
    exit 1
fi

# Create output directory if it doesn't exist
mkdir -p /out

# Use scan-specific file names if SCAN_ID is provided
if [ -n "$SCAN_ID" ]; then
  OUTPUT_FILE="/out/${SCAN_ID}_semgrep.json"
else
  OUTPUT_FILE="/out/semgrep.json"
fi

# Run semgrep SAST scan with OWASP Top Ten rules
echo "Running Semgrep SAST scan on $WORKDIR"
semgrep \
    --config p/owasp-top-ten \
    --json \
    --quiet \
    --output "$OUTPUT_FILE" \
    "$WORKDIR"

# Output results to stdout for MCP communication
cat "$OUTPUT_FILE"

# Exit with success status
exit 0
