import { FREE_LIMITS } from './plan-limits-shared'

export type PlanLimitResource =
  | 'accounts'
  | 'debts'
  | 'subscriptions'
  | 'transactions'

export const PLAN_VIEW_HREF = '/dashboard?plan'

const NOTICES: Record<PlanLimitResource, { key: string; limit: number }> = {
  accounts: {
    key: 'accounts.accountLimitReached',
    limit: FREE_LIMITS.accounts,
  },
  debts: { key: 'debts.debtLimitReached', limit: FREE_LIMITS.debts },
  subscriptions: {
    key: 'subscriptions.subscriptionLimitReached',
    limit: FREE_LIMITS.subscriptions,
  },
  transactions: {
    key: 'transactions.transactionLimitReached',
    limit: FREE_LIMITS.transactionsPerMonth,
  },
}

type Translate = (key: string, vars?: Record<string, string | number>) => string

// Everything the limit toast shows and reports, kept free of sonner/PostHog so
// it can be unit-tested. The event carries only the resource kind.
export function planLimitNotice(resource: PlanLimitResource, t: Translate) {
  const { key, limit } = NOTICES[resource]
  return {
    message: t(key, { limit }),
    action: { label: t('plan.seePro'), href: PLAN_VIEW_HREF },
    event: { name: 'plan_limit_reached' as const, properties: { resource } },
  }
}
