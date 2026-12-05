import type { PostHog } from 'posthog-js'

import { dropBrowserExtensionErrors, posthogConfig } from './posthog'

// Never add amounts, balances, descriptions or account/debt names here: only
// ids and coarse types reach PostHog.
type ProductEvents = {
  signup_completed: Record<string, never>
  account_created: { account_type: string }
  transaction_created: { type: 'income' | 'expense' }
  transfer_created: Record<string, never>
  budget_item_created: { recurring: boolean }
  debt_created: { debt_type: string }
  debt_payment_created: Record<string, never>
  user_subscription_created: Record<string, never>
  checkout_started: { source: 'plan' | 'pricing' }
  checkout_returned: Record<string, never>
  plan_upgraded: Record<string, never>
  feedback_submitted: Record<string, never>
}

export type ProductEvent = keyof ProductEvents

// Fired right before a full-page redirect (Polar's checkout), which would
// otherwise drop the batched request.
const LEAVES_THE_PAGE = new Set<ProductEvent>(['checkout_started'])

type PropertiesArg<E extends ProductEvent> =
  ProductEvents[E] extends Record<string, never>
    ? []
    : [properties: ProductEvents[E]]

let loading: Promise<PostHog | null> = Promise.resolve(null)

// The SDK is only downloaded where it reports (production with the keys set),
// so previews, local dev and its bundle size elsewhere stay untouched.
export function initPostHog(): void {
  const config = posthogConfig()
  if (!config || typeof window === 'undefined') return
  loading = import('posthog-js')
    .then(({ default: posthog }) => {
      posthog.init(config.key, {
        api_host: config.host,
        capture_pageview: 'history_change',
        capture_pageleave: true,
        capture_exceptions: true,
        person_profiles: 'identified_only',
        // Clicked elements' text and session replays would carry balances and
        // amounts shown on screen.
        autocapture: false,
        disable_session_recording: true,
        before_send: dropBrowserExtensionErrors,
      })
      return posthog
    })
    .catch(() => null)
}

// Analytics must never break the flow it is measuring.
function withPostHog(run: (posthog: PostHog) => void): void {
  void loading.then((posthog) => {
    if (!posthog) return
    try {
      run(posthog)
    } catch {}
  })
}

export function identifyUser(user: { id: string; email: string }): void {
  withPostHog((posthog) => {
    if (posthog.get_distinct_id() === user.id) return
    posthog.identify(user.id, { email: user.email })
  })
}

export function resetUser(): void {
  withPostHog((posthog) => posthog.reset())
}

export function track<E extends ProductEvent>(
  event: E,
  ...[properties]: PropertiesArg<E>
): void {
  withPostHog((posthog) =>
    posthog.capture(
      event,
      properties,
      LEAVES_THE_PAGE.has(event)
        ? { send_instantly: true, transport: 'sendBeacon' }
        : undefined
    )
  )
}
