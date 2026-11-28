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

# Support external PostgreSQL (e.g., Neon/Supabase on Render Free tier)
case "${DATABASE_URL:-}" in
  postgres://*|postgresql://*)
    case "${DATABASE_URL}" in
      *connection_limit=*) ;;
      *\?*) export DATABASE_URL="${DATABASE_URL}&connection_limit=5&pool_timeout=20" ;;
      *) export DATABASE_URL="${DATABASE_URL}?connection_limit=5&pool_timeout=20" ;;
    esac
    echo "PostgreSQL DATABASE_URL detected — generating PostgreSQL Prisma client..."
    sed -i 's/provider = "sqlite"/provider = "postgresql"/' /app/prisma/schema.prisma
    bunx prisma generate
    if [ -d "/app/.next/standalone/node_modules" ]; then
      rm -rf /app/.next/standalone/node_modules/.prisma
      cp -r /app/node_modules/.prisma /app/.next/standalone/node_modules/.prisma
    fi
    ;;
esac

# Apply Prisma schema to the database
bunx prisma db push --skip-generate

# Optional automatic seed on empty DB (useful on Render Free tier where Shell is unavailable)
if [ "${AUTO_SEED:-}" = "true" ]; then
  CITY_COUNT="$(bun -e 'import { PrismaClient } from "@prisma/client"; const db = new PrismaClient(); db.city.count().then(async c => { await db.$disconnect(); console.log(c); process.exit(0); }).catch(async () => { await db.$disconnect(); console.log(0); process.exit(0); });')"
  if [ "${CITY_COUNT:-0}" = "0" ]; then
    echo "Database is empty and AUTO_SEED=true — running seed..."
    bun scripts/seed.ts
  fi
fi

echo "Starting KAAMORA on ${HOSTNAME:-0.0.0.0}:${PORT:-3000}"
exec bun .next/standalone/server.js
