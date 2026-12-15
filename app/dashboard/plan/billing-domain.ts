import { hasProAccess } from '@/lib/billing-entitlements'
import { prisma } from '@/lib/prisma'
import type { PrismaClient } from '@prisma/client'

type BillingReader = Pick<PrismaClient, 'billingSubscription'>

// A second checkout would create a second Polar subscription that keeps
// charging while lesfin only tracks (and can only cancel) one of them.
export async function hasSubscriptionAccessForUser(
  userId: string,
  db: BillingReader = prisma,
  now = new Date()
) {
  const billing = await db.billingSubscription.findUnique({
    where: { userId },
    select: { status: true, endsAt: true },
  })
  return billing !== null && hasProAccess(billing, now)
}
