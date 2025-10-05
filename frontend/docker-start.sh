#!/usr/bin/env bash
set -euo pipefail

echo "Repo Guardian frontend starting in MODE=${MODE:-preview}"
if [ "${MODE:-preview}" = "dev" ]; then
  # Dev server (hot reload)
  exec node node_modules/vite/bin/vite.js --host 0.0.0.0 --port 5173
else
  # Production-like preview
  echo "Building production bundle..."
  node node_modules/vite/bin/vite.js build
  echo "Starting preview server..."
  exec node node_modules/vite/bin/vite.js preview --host 0.0.0.0 --port 5173
fi
