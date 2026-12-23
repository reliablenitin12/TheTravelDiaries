#!/bin/sh
set -eu

npx prisma migrate deploy --schema backend/prisma/schema.prisma

if [ "${SEED_ON_BOOT:-false}" = "true" ]; then
  npx tsx backend/prisma/seed.ts
fi

exec node backend/dist/server.js
