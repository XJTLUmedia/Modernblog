#!/bin/sh
set -eu

# Only run migrations when starting the app server
if [ "${1:-}" = "node" ] && [ "${2:-}" = "server.js" ]; then
  PRISMA="./node_modules/.bin/prisma"
  if [ -n "${DATABASE_URL:-}" ]; then
    node scripts/set-prisma-provider.mjs --prepare-sqlite --runtime
    # Detect database type for migration strategy
    case "${DATABASE_URL}" in
      postgres://*|postgresql://*)
        echo "PostgreSQL detected — running prisma db push..."
        "$PRISMA" db push --skip-generate
        ;;
      *)
        echo "SQLite detected — running prisma migrate deploy..."
        "$PRISMA" migrate deploy
        ;;
    esac
  else
    echo "DATABASE_URL not set; skipping database setup."
  fi
fi

exec "$@"
