import { track } from '@/lib/analytics'
import {
  type PlanLimitResource,
  planLimitNotice,
} from '@/lib/plan-limit-notice'
import { toast } from 'sonner'

export function showPlanLimitToast(
  resource: PlanLimitResource,
  t: Parameters<typeof planLimitNotice>[1],
  navigate: (href: string) => void
): void {
  const { message, action, event } = planLimitNotice(resource, t)
  track(event.name, event.properties)
  toast.error(message, {
    action: { label: action.label, onClick: () => navigate(action.href) },
  })
}
