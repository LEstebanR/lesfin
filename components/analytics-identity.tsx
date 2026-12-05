'use client'

import { getPlanUsage } from '@/app/dashboard/plan/actions'
import { identifyUser, track } from '@/lib/analytics'
import {
  CHECKOUT_ID_PARAM,
  SIGNUP_PARAM,
  isPlanUpgrade,
  lastSeenPlanKey,
} from '@/lib/posthog'
import { queryKeys } from '@/lib/queries'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'

function readLastSeenPlan(userId: string): string | null {
  try {
    return window.localStorage.getItem(lastSeenPlanKey(userId))
  } catch {
    return null
  }
}

function rememberPlan(userId: string, plan: string): void {
  try {
    window.localStorage.setItem(lastSeenPlanKey(userId), plan)
  } catch {}
}

// Reads the one-shot markers from the URL (set by better-auth for new users
// and by Polar's success redirect) and removes them, so a reload or a shared
// link doesn't count the same signup or checkout return twice.
function consumeUrlMarkers(): {
  isSignup: boolean
  isCheckoutReturn: boolean
} {
  const url = new URL(window.location.href)
  const isSignup = url.searchParams.has(SIGNUP_PARAM)
  const isCheckoutReturn =
    url.searchParams.get('plan') === 'success' &&
    url.searchParams.has(CHECKOUT_ID_PARAM)
  if (!isSignup && !isCheckoutReturn) return { isSignup, isCheckoutReturn }

  url.searchParams.delete(SIGNUP_PARAM)
  url.searchParams.delete(CHECKOUT_ID_PARAM)
  window.history.replaceState(window.history.state, '', url)
  return { isSignup, isCheckoutReturn }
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
    const { isSignup, isCheckoutReturn } = consumeUrlMarkers()
    if (isSignup) track('signup_completed')
    if (isCheckoutReturn) track('checkout_returned')
  }, [userId, email])

  // Reads the plan the layout already prefetched into the query cache and
  // follows later refetches by the app; enabled: false so analytics never
  // triggers a request of its own.
  const { data: plan } = useQuery({
    queryKey: queryKeys.planUsage,
    queryFn: getPlanUsage,
    enabled: false,
    select: (usage) => usage.plan,
  })

  useEffect(() => {
    if (!plan) return
    if (isPlanUpgrade(readLastSeenPlan(userId), plan)) track('plan_upgraded')
    rememberPlan(userId, plan)
  }, [userId, plan])

  return null
}
