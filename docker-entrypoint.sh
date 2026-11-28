#!/usr/bin/env sh
set -eu

if [ "${NODE_ENV:-}" = "production" ] && [ -z "${AUTH_SECRET:-}" ]; then
  echo "ERROR: AUTH_SECRET must be set in production." >&2
  exit 1
fi

# Prepare persistent storage directories if /data volume is mounted (Railway/Render/Docker)
if [ -d "/data" ] || mkdir -p /data 2>/dev/null; then
  mkdir -p /data/db /data/uploads /data/public-uploads
  rm -rf /app/public/uploads /app/.next/standalone/public/uploads
  ln -s /data/public-uploads /app/public/uploads
  ln -s /data/public-uploads /app/.next/standalone/public/uploads
else
  mkdir -p /app/db /app/uploads /app/public/uploads
fi

# Apply Prisma schema to the persistent SQLite database
bunx prisma db push --skip-generate

echo "Starting KAAMORA on ${HOSTNAME:-0.0.0.0}:${PORT:-3000}"
exec bun .next/standalone/server.js
