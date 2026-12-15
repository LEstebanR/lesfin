import { hasProAccess } from '@/lib/billing-entitlements'
import { billingLog } from '@/lib/billing-observability'
import type { Prisma } from '@prisma/client'

export type BillingTx = Pick<
  Prisma.TransactionClient,
  'user' | 'billingSubscription' | '$queryRaw'
>

export type PolarSubscriptionData = {
  id: string
  customerId: string
  productId: string
  status: string
  currentPeriodStart?: Date | null
  currentPeriodEnd?: Date | null
  endsAt?: Date | null
  endedAt?: Date | null
  cancelAtPeriodEnd?: boolean
  createdAt?: Date | null
  modifiedAt?: Date | null
  customer?: { externalId?: string | null }
  metadata?: { userId?: string | null }
}

export type PolarCustomerStateData = {
  id: string
  externalId?: string | null
  activeSubscriptions?: Array<
    Omit<PolarSubscriptionData, 'customerId' | 'customer'>
  >
}

export type PolarOrderData = {
  id: string
  status: string
  productId?: string | null
  subscriptionId?: string | null
  createdAt?: Date | null
  modifiedAt?: Date | null
  customer?: { externalId?: string | null }
  metadata?: { userId?: string | null }
}

export type BillingEventResult =
  | 'applied'
  | 'ignored_product'
  | 'ignored_unknown_user'
  | 'ignored_unknown_subscription'
  | 'ignored_stale'
  | 'ignored_refunded'
  | 'ignored_partial_refund'
  | 'ignored_past_period_refund'
  | 'ignored_superseded'
  | 'ignored_other_subscription'

// Outcomes that skip something a person may need to look at.
export const WARN_OUTCOMES: ReadonlySet<BillingEventResult> = new Set([
  'ignored_unknown_user',
  'ignored_refunded',
  'ignored_superseded',
  'ignored_other_subscription',
])

// Thrown to roll back the transaction and answer 500, so Polar retries the
// delivery later (e.g. a refund that arrives before its subscription).
export class BillingRetryError extends Error {
  name = 'BillingRetryError'
}

// Local status for a subscription whose current period was fully refunded.
// Later events of the same Polar subscription only restore access when they
// start a new paid period (a renewal after the refund).
export const REFUNDED_STATUS = 'refunded'

// An empty customer state is ignored for this long after the last applied
// subscription event, because it may have been computed before that event.
export const CUSTOMER_STATE_GRACE_MS = 10 * 60 * 1000

// Renewal orders are created around the start of their period.
const PERIOD_START_TOLERANCE_MS = 24 * 60 * 60 * 1000

// lesfin always sends metadata.userId when it creates a checkout. The customer
// externalId may belong to another app that shared the Polar organization, so
// it is only a fallback.
export function resolveBillingUserId(
  data: Pick<PolarSubscriptionData, 'metadata' | 'customer'>
) {
  return data.metadata?.userId ?? data.customer?.externalId ?? null
}

function providerTimestamp(data: {
  createdAt?: Date | null
  modifiedAt?: Date | null
}) {
  return data.modifiedAt ?? data.createdAt ?? null
}

// An event is stale when Polar already reported a newer state for the same
// subscription. Events without a timestamp cannot be compared and are applied.
export function isStaleEvent(
  incoming: Date | null,
  stored: Date | null | undefined
) {
  return incoming !== null && stored != null && incoming < stored
}

// Locks the user row until the transaction ends, so two deliveries for the
// same user are applied one after the other and the stale check holds.
// Returns false when the user does not exist.
async function lockUser(tx: BillingTx, id: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "user" WHERE id = ${id} FOR UPDATE
  `
  return rows.length > 0
}

async function applyRefund(
  tx: BillingTx,
  order: PolarOrderData,
  productId: string | undefined,
  logContext: { correlationId?: string; eventId?: string },
  now: Date
): Promise<BillingEventResult> {
  if (order.productId && order.productId !== productId) return 'ignored_product'
  // Policy: only a full refund removes access. A partial refund is a goodwill
  // adjustment and the subscription keeps its current entitlement.
  if (order.status !== 'refunded') return 'ignored_partial_refund'
  // One-time orders do not grant Pro.
  if (!order.subscriptionId) return 'ignored_unknown_subscription'

  const found = await tx.billingSubscription.findUnique({
    where: { polarSubscriptionId: order.subscriptionId },
    select: { userId: true },
  })
  if (!found) {
    // Refunding the second subscription of a double purchase: it is never
    // stored while the user's row grants access, so retrying would never
    // succeed. A row without access will be replaced by this subscription's
    // own event, so the refund must keep retrying until then.
    const userId = resolveBillingUserId(order)
    const stored =
      userId && (await lockUser(tx, userId))
        ? await tx.billingSubscription.findUnique({
            where: { userId },
            select: { polarSubscriptionId: true, status: true, endsAt: true },
          })
        : null
    if (stored && hasProAccess(stored, now)) {
      billingLog('warn', 'webhook.subscription_conflict', {
        ...logContext,
        provider: 'polar',
        eventType: 'order.refunded',
        outcome: 'ignored_other_subscription',
        userId,
        storedSubscriptionId: stored.polarSubscriptionId,
        incomingSubscriptionId: order.subscriptionId,
      })
      return 'ignored_other_subscription'
    }
    // The subscription event may not have been applied yet. Retry instead of
    // acknowledging, or the refund would be lost.
    throw new BillingRetryError('Refunded subscription is not stored yet')
  }
  await lockUser(tx, found.userId)
  const existing = await tx.billingSubscription.findUnique({
    where: { polarSubscriptionId: order.subscriptionId },
    select: {
      userId: true,
      productId: true,
      currentPeriodStart: true,
      providerModifiedAt: true,
    },
  })
  if (!existing) {
    throw new BillingRetryError('Refunded subscription was replaced')
  }
  if (existing.productId !== productId) return 'ignored_product'

  // Refunding the order of a past period does not remove access to the
  // current one, which is already paid.
  const orderedAt = order.createdAt ?? null
  if (
    orderedAt &&
    existing.currentPeriodStart &&
    orderedAt.getTime() <
      existing.currentPeriodStart.getTime() - PERIOD_START_TOLERANCE_MS
  ) {
    return 'ignored_past_period_refund'
  }

  const refundedAt = providerTimestamp(order)
  const stored = existing.providerModifiedAt
  await tx.billingSubscription.update({
    where: { polarSubscriptionId: order.subscriptionId },
    data: {
      status: REFUNDED_STATUS,
      providerModifiedAt:
        refundedAt && (!stored || refundedAt > stored) ? refundedAt : stored,
    },
  })
  await tx.user.update({
    where: { id: existing.userId },
    data: { plan: 'FREE' },
  })
  return 'applied'
}

async function applyEmptyCustomerState(
  tx: BillingTx,
  userId: string,
  now: Date
): Promise<BillingEventResult> {
  const local = await tx.billingSubscription.findUnique({
    where: { userId },
    select: { status: true, endsAt: true, providerModifiedAt: true },
  })
  if (local && hasProAccess(local, now)) {
    // Customer state has no timestamp to compare. Right after a subscription
    // event it may describe the state before that event, so it is ignored for
    // a short while. After that, Polar is the source of truth: this is the
    // safety net when a terminal subscription.* delivery was lost.
    const lastApplied = local.providerModifiedAt?.getTime()
    if (
      lastApplied !== undefined &&
      now.getTime() - lastApplied < CUSTOMER_STATE_GRACE_MS
    ) {
      return 'ignored_stale'
    }
    await tx.billingSubscription.update({
      where: { userId },
      data: { status: 'canceled', endsAt: now, cancelAtPeriodEnd: false },
    })
  }
  await tx.user.update({ where: { id: userId }, data: { plan: 'FREE' } })
  return 'applied'
}

export async function applyBillingEvent(
  tx: BillingTx,
  {
    eventType,
    data,
    productId,
    now = new Date(),
    logContext = {},
  }: {
    eventType: string
    data: PolarSubscriptionData | PolarCustomerStateData | PolarOrderData
    productId: string | undefined
    now?: Date
    logContext?: { correlationId?: string; eventId?: string }
  }
): Promise<BillingEventResult> {
  if (eventType === 'order.refunded') {
    return applyRefund(tx, data as PolarOrderData, productId, logContext, now)
  }

  let subscription: PolarSubscriptionData

  if (eventType === 'customer.state_changed') {
    const state = data as PolarCustomerStateData
    const active = state.activeSubscriptions?.find(
      (item) => item.productId === productId
    )
    if (!active) {
      if (!state.externalId || !(await lockUser(tx, state.externalId))) {
        return 'ignored_unknown_user'
      }
      return applyEmptyCustomerState(tx, state.externalId, now)
    }
    subscription = {
      ...active,
      customerId: state.id,
      customer: { externalId: state.externalId },
    }
  } else {
    subscription = data as PolarSubscriptionData
  }

  if (subscription.productId !== productId) return 'ignored_product'

  const userId = resolveBillingUserId(subscription)
  if (!userId || !(await lockUser(tx, userId))) return 'ignored_unknown_user'

  // A user has a single BillingSubscription row: the subscription that
  // currently defines their access. A different Polar subscription (e.g. a
  // purchase after a refund) replaces it only when it is not older and the
  // current one no longer grants access. Otherwise two paid subscriptions
  // (a double purchase) would keep swapping the row, and canceling from the
  // app would only cancel whichever one is stored.
  const existing = await tx.billingSubscription.findUnique({
    where: { userId },
    select: {
      polarSubscriptionId: true,
      status: true,
      currentPeriodEnd: true,
      endsAt: true,
      providerModifiedAt: true,
    },
  })
  const sameSubscription = existing?.polarSubscriptionId === subscription.id
  const modifiedAt = providerTimestamp(subscription)
  const revoked = eventType === 'subscription.revoked'
  const currentPeriodEnd = subscription.currentPeriodEnd ?? null
  // A revoked subscription (e.g. a lost dispute) ends now, even when Polar
  // still reports the end of a period that was canceled at period end.
  // Storing that future endsAt would keep granting Pro until then. Any other
  // event carrying a past endedAt (such as the subscription.updated Polar
  // sends alongside the revoke) describes the same ended subscription.
  const endedAt = subscription.endedAt ?? null
  const terminatedAt = revoked
    ? endedAt && endedAt < now
      ? endedAt
      : now
    : endedAt && endedAt <= now
      ? endedAt
      : null
  const endsAt =
    terminatedAt && (!subscription.endsAt || subscription.endsAt > terminatedAt)
      ? terminatedAt
      : (subscription.endsAt ?? null)
  const status =
    terminatedAt && hasProAccess({ status: subscription.status, endsAt }, now)
      ? 'canceled'
      : subscription.status
  const pro = !revoked && hasProAccess({ status, endsAt }, now)

  const conflictsWithStored =
    !!existing && !sameSubscription && hasProAccess(existing, now)

  // Customer state is a snapshot of now, not an old state of that
  // subscription: when it lists another paid subscription and the stored one
  // no longer grants access, that subscription takes over even if it has not
  // changed since before the stored one ended.
  const takesOverFromSnapshot =
    eventType === 'customer.state_changed' &&
    !!existing &&
    !sameSubscription &&
    pro &&
    !hasProAccess(existing, now)

  // A late first event of another paid subscription is still a double
  // purchase: it falls through to the conflict below, which never writes.
  if (
    isStaleEvent(modifiedAt, existing?.providerModifiedAt) &&
    !(conflictsWithStored && pro) &&
    !takesOverFromSnapshot
  ) {
    return 'ignored_stale'
  }

  // Polar does not order deliveries, and the twin of a revoke carries the same
  // modifiedAt and status: a canceled event no newer than the stored one must
  // not give back access that the stored row no longer grants. An active
  // payload with the same modifiedAt still applies, so a manual resend can
  // recover from a late empty customer.state_changed.
  if (
    sameSubscription &&
    pro &&
    subscription.status === 'canceled' &&
    modifiedAt !== null &&
    existing.providerModifiedAt?.getTime() === modifiedAt.getTime() &&
    !hasProAccess(existing, now)
  ) {
    return 'ignored_stale'
  }

  if (sameSubscription && existing.status === REFUNDED_STATUS) {
    // Only a new paid period (a renewal after the refund) restores access.
    const renewed =
      pro &&
      currentPeriodEnd !== null &&
      (existing.currentPeriodEnd === null ||
        currentPeriodEnd > existing.currentPeriodEnd)
    if (!renewed && !revoked) {
      return 'ignored_refunded'
    }
  }
  if (conflictsWithStored) {
    const outcome = pro ? 'ignored_other_subscription' : 'ignored_superseded'
    billingLog('warn', 'webhook.subscription_conflict', {
      ...logContext,
      provider: 'polar',
      eventType,
      outcome,
      userId,
      storedSubscriptionId: existing.polarSubscriptionId,
      incomingSubscriptionId: subscription.id,
    })
    return outcome
  }
  const fields = {
    polarSubscriptionId: subscription.id,
    polarCustomerId: subscription.customerId,
    productId: subscription.productId,
    status,
    currentPeriodStart: subscription.currentPeriodStart ?? null,
    currentPeriodEnd,
    endsAt,
    cancelAtPeriodEnd: terminatedAt
      ? false
      : (subscription.cancelAtPeriodEnd ?? false),
    // Replacing the row must not keep the previous subscription's timestamp.
    providerModifiedAt: modifiedAt ?? (sameSubscription ? undefined : null),
  }

  await tx.billingSubscription.upsert({
    where: { userId },
    create: { userId, ...fields },
    update: fields,
  })
  await tx.user.update({
    where: { id: userId },
    data: { plan: pro ? 'PRO' : 'FREE' },
  })
  return 'applied'
}
