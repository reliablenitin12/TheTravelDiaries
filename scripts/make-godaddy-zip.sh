#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="$ROOT/tmp/godaddy-preview"
ZIP="$ROOT/tmp/the-travel-diaries-godaddy.zip"

cd "$ROOT"
npm run build

rm -rf "$STAGE" "$ZIP"
mkdir -p "$STAGE"

rsync -a \
  --exclude node_modules \
  --exclude coverage \
  --exclude .git \
  --exclude .env \
  --exclude 'backend/.env' \
  --exclude 'frontend/.env' \
  --exclude tmp \
  --exclude '*.db' \
  --exclude '*.tsbuildinfo' \
  "$ROOT/" "$STAGE/"

python3 - <<'PY' "$STAGE/backend/prisma/schema.prisma" "$STAGE/package.json"
from pathlib import Path
import json
import sys
schema = Path(sys.argv[1])
schema.write_text(schema.read_text().replace('provider = "postgresql"', 'provider = "sqlite"', 1))
pkg_path = Path(sys.argv[2])
pkg = json.loads(pkg_path.read_text())
pkg["scripts"]["dev"] = "node scripts/start-production.mjs"
pkg["scripts"]["start"] = "node scripts/start-production.mjs"
pkg_path.write_text(json.dumps(pkg, indent=2) + "\n")
PY

test -f "$STAGE/backend/dist/server.js"
test -f "$STAGE/frontend/dist/index.html"
test -f "$STAGE/frontend/dist/places/meghalaya.jpg"

(
  cd "$STAGE"
  zip -qr "$ZIP" . -x '*.DS_Store'
)

echo "$ZIP"
ls -lh "$ZIP"
