#!/usr/bin/env bash
# Runs the Maestro flows on a booted Android emulator (used by .github/workflows/mobile.yml).
set -euo pipefail

# Skip Chrome's first-run screens on the emulator.
adb shell 'echo "_ --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'
adb shell am set-debug-app --persistent com.android.chrome || true

# Start each run from the seeded demo data.
curl -fsS -X POST http://localhost:3000/api/test/reset

mkdir -p reports/maestro
maestro test mobile/maestro \
  --format junit --output reports/maestro-junit.xml \
  --debug-output reports/maestro-debug
