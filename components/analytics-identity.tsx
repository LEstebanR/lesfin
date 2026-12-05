'use client'

import { identifyUser, track } from '@/lib/analytics'
import { CHECKOUT_ID_PARAM, SIGNUP_PARAM } from '@/lib/posthog'
import { useEffect } from 'react'

// Reads the one-shot markers from the URL (set by better-auth for new users
// and by Polar's success redirect) and removes them, so a reload or a shared
// link doesn't count the same signup or upgrade twice.
function consumeUrlMarkers(): { isSignup: boolean; isUpgrade: boolean } {
  const url = new URL(window.location.href)
  const isSignup = url.searchParams.has(SIGNUP_PARAM)
  const isUpgrade =
    url.searchParams.get('plan') === 'success' &&
    url.searchParams.has(CHECKOUT_ID_PARAM)
  if (!isSignup && !isUpgrade) return { isSignup, isUpgrade }

  url.searchParams.delete(SIGNUP_PARAM)
  url.searchParams.delete(CHECKOUT_ID_PARAM)
  window.history.replaceState(window.history.state, '', url)
  return { isSignup, isUpgrade }
}

export function AnalyticsIdentity({
  userId,
  email,
}: {
  userId: string
  email: string
}) {
  useEffect(() => {
    identifyUser({ id: userId, email })
    const { isSignup, isUpgrade } = consumeUrlMarkers()
    if (isSignup) track('signup_completed')
    if (isUpgrade) track('plan_upgraded')
  }, [userId, email])

  return null
}
