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

# Host only (no scheme, user, password, path or query string), lowercased, to
# compare it and show it in the build log.
db_host() {
  printf '%s' "$1" |
    sed -e 's|^[A-Za-z][A-Za-z0-9+.-]*://||' -e 's|^[^/?]*@||' -e 's|[:/?].*$||' |
    tr '[:upper:]' '[:lower:]'
}

# A preview must never reach production through either URL: DIRECT_URL is what
# migrations use, DATABASE_URL what the app reads and writes at runtime.
assert_preview_db() {
  name="$1"
  host="$(db_host "$2")"
  case "$host" in
    *.*) ;;
    *)
      echo "VERCEL_ENV=preview: cannot read the host of $name ('$host'): refusing to build" >&2
      exit 1
      ;;
  esac
  case "$host" in
    "$PRODUCTION_DB_ENDPOINT"*)
      echo "VERCEL_ENV=preview: $name points at the production database ($host): refusing to build" >&2
      exit 1
      ;;
  esac
}

case "${VERCEL_ENV:-}" in
  production)
    echo "VERCEL_ENV=production: running prisma migrate deploy on $(db_host "${DIRECT_URL:-}")"
    prisma migrate deploy
    ;;
  preview)
    assert_preview_db DIRECT_URL "${DIRECT_URL:-}"
    assert_preview_db DATABASE_URL "${DATABASE_URL:-}"
    echo "VERCEL_ENV=preview: running prisma migrate deploy on $(db_host "${DIRECT_URL:-}")"
    prisma migrate deploy
    ;;
  *)
    echo "VERCEL_ENV=${VERCEL_ENV:-unset}: skipping prisma migrate deploy"
    ;;
esac

exec next build
