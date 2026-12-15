'use client'

import { useLanguage } from '@/components/language-provider'
import { track } from '@/lib/analytics'
import {
  type PlanLimitResource,
  planLimitNotice,
} from '@/lib/plan-limit-notice'
import { useCallback, useEffect, useState } from 'react'

import { Button } from '../ui/button'

export function usePlanLimitAlert(isOpen: boolean) {
  const { t } = useLanguage()
  const [resource, setResource] = useState<PlanLimitResource | null>(null)

  useEffect(() => {
    if (!isOpen) setResource(null)
  }, [isOpen])

  const report = useCallback(
    (reached: PlanLimitResource) => {
      const { event } = planLimitNotice(reached, t)
      track(event.name, event.properties)
      setResource(reached)
    },
    [t]
  )

  const clear = useCallback(() => setResource(null), [])

  return { resource, report, clear }
}

// Rendered inside DialogContent, right after the submit button, so a modal
// dialog's focus trap still lets keyboard users Tab to it.
export function PlanLimitAlert({
  resource,
  onSeePro,
}: {
  resource: PlanLimitResource
  onSeePro: (href: string) => void
}) {
  const { t } = useLanguage()
  const { message, action } = planLimitNotice(resource, t)

  return (
    <div
      role="alert"
      className="border-destructive/40 bg-destructive/10 flex flex-col gap-3 rounded-md border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <p>{message}</p>
      <Button
        type="button"
        size="sm"
        className="shrink-0"
        onClick={() => onSeePro(action.href)}
      >
        {action.label}
      </Button>
    </div>
  )
}
