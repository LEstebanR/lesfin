// Pure plan-limit logic with no Prisma import, so it can be pulled into
// client components (e.g. to disable "previous month" navigation for Free
// users) as well as server actions in lib/plan-limits.ts.
import { PlanLimitError, type PlanLimitResource } from './errors'

export const FREE_LIMITS = {
  accounts: 2,
  debts: 2,
  subscriptions: 2,
  transactionsPerMonth: 100,
  // Budget view: current month + this many months back.
  budgetMonthsBack: 1,
  // Spending trends: this many months of history, including the current one.
  trendsMonths: 3,
} as const

// UTC calendar-month bounds for "this month", used to count transactions
// against the Free plan's monthly limit.
export function currentMonthRange() {
  const now = new Date()
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()
  return {
    gte: new Date(Date.UTC(year, month, 1)),
    lt: new Date(Date.UTC(year, month + 1, 1)),
  }
}

// How many calendar months back from now a given (month, year) falls,
// clamped at 0 for the current month. Negative values mean the future.
export function monthsBack(month: number, year: number): number {
  const now = new Date()
  return (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month)
}

export const PLAN_LIMIT_REACHED = 'PLAN_LIMIT_REACHED'

export type PlanLimitRefusal = {
  ok: false
  code: typeof PLAN_LIMIT_REACHED
  resource: PlanLimitResource
}

// What a create action that can hit a Free limit returns to the web forms.
export type PlanLimitedResult<T> = { ok: true; data: T } | PlanLimitRefusal

export async function refusingPlanLimits<T>(
  run: () => Promise<T>
): Promise<PlanLimitedResult<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (error) {
    if (error instanceof PlanLimitError) {
      return { ok: false, code: PLAN_LIMIT_REACHED, resource: error.resource }
    }
    throw error
  }
}
