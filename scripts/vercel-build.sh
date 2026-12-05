#!/bin/sh
# Production deploys migrate the production database; preview deploys migrate
# the shared `preview` Neon branch, so a PR with a new migration gets a preview
# whose schema matches its code. Local builds never migrate.
set -eu

# Neon endpoint of the production database (rama `main`). A preview build must
# never reach it, even if Preview's DIRECT_URL is misconfigured.
PRODUCTION_DB_ENDPOINT="ep-spring-sun-aj4gl52g"

# Without VERCEL_ENV a production deploy would silently skip its migration.
if [ -n "${VERCEL:-}" ] && [ -z "${VERCEL_ENV:-}" ]; then
  echo "VERCEL_ENV missing on Vercel: refusing to build" >&2
  exit 1
fi

# Host only (no user, password or query string), to show it in the build log.
db_host() {
  printf '%s' "${DIRECT_URL:-}" | sed -e 's|^[^@]*@||' -e 's|[:/?].*$||'
}

case "${VERCEL_ENV:-}" in
  production)
    echo "VERCEL_ENV=production: running prisma migrate deploy on $(db_host)"
    prisma migrate deploy
    ;;
  preview)
    case "$(db_host)" in
      "$PRODUCTION_DB_ENDPOINT"*)
        echo "VERCEL_ENV=preview points at the production database ($(db_host)): refusing to build" >&2
        exit 1
        ;;
    esac
    echo "VERCEL_ENV=preview: running prisma migrate deploy on $(db_host)"
    prisma migrate deploy
    ;;
  *)
    echo "VERCEL_ENV=${VERCEL_ENV:-unset}: skipping prisma migrate deploy"
    ;;
esac

exec next build
