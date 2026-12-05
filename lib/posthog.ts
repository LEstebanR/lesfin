import type { CaptureResult } from 'posthog-js'

export type PostHogConfig = { key: string; host: string }

type PostHogEnv = {
  key: string | undefined
  host: string | undefined
  vercelEnv: string | undefined
}

// Only production deploys report: previews, local dev and builds without the
// keys stay silent so the PostHog project only holds real usage.
export function resolvePostHogConfig({
  key,
  host,
  vercelEnv,
}: PostHogEnv): PostHogConfig | null {
  if (!key || !host || vercelEnv !== 'production') return null
  return { key, host }
}

// NEXT_PUBLIC_* values are inlined at build time only when read literally.
export function posthogConfig(): PostHogConfig | null {
  return resolvePostHogConfig({
    key: process.env.NEXT_PUBLIC_POSTHOG_KEY,
    host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    vercelEnv: process.env.NEXT_PUBLIC_VERCEL_ENV,
  })
}

const EXTENSION_URL =
  /(?:chrome|moz|safari|safari-web|ms-browser)-extension:\/\/|webkit-masked-url:\/\//

// Extensions inject scripts into the page; their errors aren't ours to fix.
export function isBrowserExtensionError(event: CaptureResult): boolean {
  if (event.event !== '$exception') return false
  const exceptions: unknown = event.properties?.$exception_list
  return EXTENSION_URL.test(JSON.stringify(exceptions ?? ''))
}

export function dropBrowserExtensionErrors(
  event: CaptureResult | null
): CaptureResult | null {
  if (!event || isBrowserExtensionError(event)) return null
  return event
}

export const SIGNUP_PARAM = 'signup'
export const CHECKOUT_ID_PARAM = 'checkout_id'

// Google's OAuth callback sends brand-new users here (better-auth's
// newUserCallbackURL), so signup is detected in the browser without a query.
export const NEW_USER_CALLBACK_URL = `/dashboard?overview&${SIGNUP_PARAM}=1`

export const lastSeenPlanKey = (userId: string) =>
  `lesfin:last-seen-plan:${userId}`

// Confirmed upgrade: this browser last saw the user on Free and the plan
// the dashboard already loads now says Pro. A first visit has no baseline,
// so it never counts.
export function isPlanUpgrade(
  previous: string | null,
  current: string | undefined
): boolean {
  return previous === 'FREE' && current === 'PRO'
}
