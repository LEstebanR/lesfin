export type GettingStartedStep = 'account' | 'movement' | 'budget'

export const GETTING_STARTED_STEPS: readonly GettingStartedStep[] = [
  'account',
  'movement',
  'budget',
]

export type GettingStartedProgress = Record<GettingStartedStep, boolean>

export const GETTING_STARTED_DISMISSED_KEY = 'getting-started-dismissed'

export function getGettingStartedProgress({
  accountCount,
  transactionCount,
  transferCount,
  plannedExpenseCount,
  budgetedCategoryCount,
}: {
  accountCount: number
  transactionCount: number
  transferCount: number
  plannedExpenseCount: number
  budgetedCategoryCount: number
}): GettingStartedProgress {
  return {
    account: accountCount > 0,
    movement: transactionCount + transferCount > 0,
    budget: plannedExpenseCount + budgetedCategoryCount > 0,
  }
}

// The guide is for people who haven't logged anything yet: the first
// movement (or closing it) retires it for good.
export function shouldShowGettingStarted(
  progress: GettingStartedProgress,
  dismissed: boolean
): boolean {
  return !dismissed && !progress.movement
}

export function newlyCompletedSteps(
  previous: GettingStartedProgress | null,
  current: GettingStartedProgress
): GettingStartedStep[] {
  if (!previous) return []
  return GETTING_STARTED_STEPS.filter(
    (step) => current[step] && !previous[step]
  )
}

// Offered once the first account appears while nothing has been logged yet.
export function shouldOfferFirstMovement(
  previous: GettingStartedProgress | null,
  current: GettingStartedProgress
): boolean {
  return !!previous && !previous.account && current.account && !current.movement
}
