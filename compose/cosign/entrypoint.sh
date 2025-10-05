#!/bin/sh
set -e

IMAGE=${IMAGE:-nginx:latest}

# Use scan-specific file names if SCAN_ID is provided
if [ -n "$SCAN_ID" ]; then
  OUT_FILE="/out/${SCAN_ID}_cosign.json"
else
  OUT_FILE="/out/cosign.json"
fi

echo "🔍 Verifying image: $IMAGE"

# Run Cosign verification in a safe, version-agnostic way
# Run Cosign verification and capture exit code
if cosign verify --allow-insecure-registry --certificate-identity="$CERTIFICATE_IDENTITY" --certificate-oidc-issuer="$CERTIFICATE_OIDC_ISSUER" "$IMAGE" 2>&1 | tee /tmp/cosign_output; then
    verified=true
    status="ok"
else
    verified=false
    status="failed"
fi
raw_output=$(cat /tmp/cosign_output)

# Escape output for valid JSON
escaped_output=$(printf '%s' "$raw_output" | jq -Rs .)

# Build final JSON
printf '{
  "status": "%s",
  "image": "%s",
  "verified": %s,
  "raw_output": %s
}\n' "$status" "$IMAGE" "$verified" "$escaped_output" > "$OUT_FILE"

echo "✅ Cosign verification complete. Results saved to $OUT_FILE"
cat "$OUT_FILE"
