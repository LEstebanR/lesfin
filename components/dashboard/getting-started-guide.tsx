'use client'

import { useLanguage } from '@/components/language-provider'
import { track } from '@/lib/analytics'
import {
  GETTING_STARTED_DISMISSED_KEY,
  GETTING_STARTED_STEPS,
  type GettingStartedProgress,
  type GettingStartedStep,
  newlyCompletedSteps,
  shouldOfferFirstMovement,
  shouldShowGettingStarted,
} from '@/lib/getting-started'
import { useDebts } from '@/lib/queries'
import { cn } from '@/lib/utils'
import { CheckCircle2, Circle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '../ui/button'
import { Card, CardContent, CardHeader } from '../ui/card'
import { AddAccountDialog } from './add-account-dialog'
import { AddBudgetItemDialog } from './add-budget-item-dialog'
import { AddTransactionDialog } from './add-transaction-dialog'
import { useDashboardRefresh } from './refresh-provider'

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(GETTING_STARTED_DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

function rememberDismissed() {
  try {
    window.localStorage.setItem(GETTING_STARTED_DISMISSED_KEY, '1')
  } catch {}
}

export function GettingStartedGuide({
  progress,
}: {
  progress: GettingStartedProgress
}) {
  const { t } = useLanguage()
  const { triggerRefresh } = useDashboardRefresh()
  const { data: debts = [] } = useDebts()
  // AddTransactionDialog also accepts an unlocked credit card as the source.
  const hasMovementSource =
    progress.account ||
    debts.some((debt) => debt.type === 'credit_card' && !debt.lockedByPlan)
  // null until localStorage is read, so the guide never flashes for someone
  // who already closed it.
  const [dismissed, setDismissed] = useState<boolean | null>(null)
  const [openDialog, setOpenDialog] = useState<GettingStartedStep | null>(null)
  const previousProgress = useRef<GettingStartedProgress | null>(null)

  useEffect(() => {
    setDismissed(readDismissed())
  }, [])

  const { account, movement, budget } = progress
  useEffect(() => {
    if (dismissed === null) return
    const current = { account, movement, budget }
    const previous = previousProgress.current
    previousProgress.current = current
    if (!previous || !shouldShowGettingStarted(previous, dismissed)) return

    for (const step of newlyCompletedSteps(previous, current)) {
      track('getting_started_step_completed', { step })
    }
    if (shouldOfferFirstMovement(previous, current)) setOpenDialog('movement')
  }, [account, movement, budget, dismissed])

  if (dismissed === null || !shouldShowGettingStarted(progress, dismissed)) {
    return null
  }

  const doneCount = GETTING_STARTED_STEPS.filter(
    (step) => progress[step]
  ).length

  const dismiss = () => {
    rememberDismissed()
    setDismissed(true)
    track('getting_started_dismissed')
  }

  const dialogProps = (step: GettingStartedStep) => ({
    open: openDialog === step,
    onOpenChange: (open: boolean) => setOpenDialog(open ? step : null),
  })

  const steps: {
    step: GettingStartedStep
    title: string
    description: string
    cta: string
    optional?: boolean
    blockedHint?: string
  }[] = [
    {
      step: 'account',
      title: t('overview.gettingStarted.accountTitle'),
      description: t('overview.gettingStarted.accountDesc'),
      cta: t('overview.gettingStarted.accountCta'),
    },
    {
      step: 'movement',
      title: t('overview.gettingStarted.movementTitle'),
      description: t('overview.gettingStarted.movementDesc'),
      cta: t('overview.gettingStarted.movementCta'),
      blockedHint: hasMovementSource
        ? undefined
        : t('overview.gettingStarted.movementNeedsAccount'),
    },
    {
      step: 'budget',
      title: t('overview.gettingStarted.budgetTitle'),
      description: t('overview.gettingStarted.budgetDesc'),
      cta: t('overview.gettingStarted.budgetCta'),
      optional: true,
    },
  ]

  return (
    <Card className="border-primary/30" data-testid="getting-started-guide">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <p className="text-muted-foreground text-[10px] font-black tracking-[0.24em] uppercase">
            {t('overview.gettingStarted.eyebrow')} ·{' '}
            {t('overview.gettingStarted.progress', {
              done: doneCount,
              total: GETTING_STARTED_STEPS.length,
            })}
          </p>
          <h2 className="mt-2 text-lg font-black tracking-tight">
            {t('overview.gettingStarted.title')}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {t('overview.gettingStarted.description')}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          onClick={dismiss}
          aria-label={t('overview.gettingStarted.dismiss')}
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map(
            (
              { step, title, description, cta, optional, blockedHint },
              index
            ) => {
              const done = progress[step]
              const StatusIcon = done ? CheckCircle2 : Circle
              return (
                <li
                  key={step}
                  className={cn(
                    'flex flex-col gap-3 rounded-lg border p-4',
                    done && 'bg-muted/50'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <StatusIcon
                      className={cn(
                        'mt-0.5 h-5 w-5 shrink-0',
                        done ? 'text-green-600' : 'text-muted-foreground'
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold">
                        {index + 1}. {title}
                        {optional && (
                          <span className="text-muted-foreground ml-1 font-normal">
                            ({t('overview.gettingStarted.optional')})
                          </span>
                        )}
                      </p>
                      <p className="text-muted-foreground mt-1 text-sm">
                        {description}
                      </p>
                    </div>
                  </div>
                  <div className="mt-auto">
                    {done ? (
                      <p className="text-sm font-medium text-green-600">
                        {t('overview.gettingStarted.done')}
                      </p>
                    ) : blockedHint ? (
                      <p className="text-muted-foreground text-sm">
                        {blockedHint}
                      </p>
                    ) : (
                      <Button
                        size="sm"
                        className="w-full sm:w-auto"
                        onClick={() => setOpenDialog(step)}
                      >
                        {cta}
                      </Button>
                    )}
                  </div>
                </li>
              )
            }
          )}
        </ol>
      </CardContent>
      <AddAccountDialog {...dialogProps('account')} />
      <AddTransactionDialog {...dialogProps('movement')} />
      <AddBudgetItemDialog
        {...dialogProps('budget')}
        defaultDate={new Date()}
        onSaved={triggerRefresh}
      />
    </Card>
  )
}
