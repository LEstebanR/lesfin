const DAY_MS = 24 * 60 * 60 * 1000
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
export const MAX_RANGE_DAYS = 366

export type SignupDateRange = { gte: Date; lt: Date }

// `from` and `to` are inclusive calendar days (YYYY-MM-DD) read in UTC.
export function parseSignupDateRange(
  from: string,
  to: string
): SignupDateRange {
  if (!DATE_ONLY.test(from) || !DATE_ONLY.test(to)) {
    throw new Error('Invalid date range')
  }
  const gte = new Date(`${from}T00:00:00.000Z`)
  const lt = new Date(new Date(`${to}T00:00:00.000Z`).getTime() + DAY_MS)
  const days = (lt.getTime() - gte.getTime()) / DAY_MS
  if (Number.isNaN(days) || days < 1 || days > MAX_RANGE_DAYS) {
    throw new Error('Invalid date range')
  }
  return { gte, lt }
}

export function isValidSignupDateRange(from: string, to: string): boolean {
  try {
    parseSignupDateRange(from, to)
    return true
  } catch {
    return false
  }
}

export type SignupSourceRow = { source: string | null; signups: number }

// `source: null` groups attributed signups without utm_source (only `ref`,
// or only other utm_* params);
// unattributed signups (direct visits, or anyone before tracking started)
// are returned separately so they're never mixed into a source.
export function summarizeSignupsBySource(
  totalSignups: number,
  groups: { utmSource: string | null; _count: { _all: number } }[]
): { rows: SignupSourceRow[]; unattributed: number; total: number } {
  const rows = groups
    .map((group) => ({ source: group.utmSource, signups: group._count._all }))
    .sort(
      (a, b) =>
        b.signups - a.signups ||
        String(a.source).localeCompare(String(b.source))
    )
  const attributed = rows.reduce((sum, row) => sum + row.signups, 0)
  return {
    rows,
    unattributed: Math.max(0, totalSignups - attributed),
    total: totalSignups,
  }
}
