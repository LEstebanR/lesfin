#!/bin/sh
# Migrations only run on production deploys. Preview builds must never touch
# the database: until Preview has its own Neon branch it shares production's,
# and a PR's migration would land there before the PR is reviewed or merged.
set -eu

if [ "${VERCEL_ENV:-}" = "production" ]; then
  echo "VERCEL_ENV=production: running prisma migrate deploy"
  prisma migrate deploy
else
  echo "VERCEL_ENV=${VERCEL_ENV:-unset}: skipping prisma migrate deploy"
fi

exec next build
