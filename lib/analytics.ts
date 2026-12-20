import type { PostHog } from 'posthog-js'

import type { PlanLimitResource } from './errors'
import type { GettingStartedStep } from './getting-started'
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
  plan_limit_reached: { resource: PlanLimitResource }
  getting_started_step_completed: { step: GettingStartedStep }
  getting_started_dismissed: Record<string, never>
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
        // Local storage only, no cookie (the privacy policy says so).
        persistence: 'localStorage',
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

// By id only: PostHog never gets the email. If this browser was identified as
// a different user (e.g. a session expired without signing out), start from a
// fresh anonymous id first so two accounts never merge into one person.
export function identifyUser(userId: string): void {
  withPostHog((posthog) => {
    if (posthog.get_distinct_id() === userId) return
    if (posthog._isIdentified()) posthog.reset()
    posthog.identify(userId)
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
