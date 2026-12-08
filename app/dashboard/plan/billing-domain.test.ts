import { describe, expect, it } from 'bun:test'

import { hasSubscriptionAccessForUser } from './billing-domain'

const NOW = new Date('2026-12-01T00:00:00.000Z')

function db(row: { status: string; endsAt: Date | null } | null) {
  return {
    billingSubscription: { findUnique: async () => row },
  } as unknown as Parameters<typeof hasSubscriptionAccessForUser>[1]
}

describe('hasSubscriptionAccessForUser', () => {
  it('blocks a new checkout while a subscription grants access', async () => {
    expect(
      await hasSubscriptionAccessForUser(
        'user_1',
        db({ status: 'active', endsAt: null }),
        NOW
      )
    ).toBe(true)
    expect(
      await hasSubscriptionAccessForUser(
        'user_1',
        db({ status: 'canceled', endsAt: new Date('2099-01-01') }),
        NOW
      )
    ).toBe(true)
  })

  it('allows a checkout without a subscription with access', async () => {
    expect(await hasSubscriptionAccessForUser('user_1', db(null), NOW)).toBe(
      false
    )
    expect(
      await hasSubscriptionAccessForUser(
        'user_1',
        db({ status: 'canceled', endsAt: new Date('2026-11-01') }),
        NOW
      )
    ).toBe(false)
    expect(
      await hasSubscriptionAccessForUser(
        'user_1',
        db({ status: 'refunded', endsAt: null }),
        NOW
      )
    ).toBe(false)
  })
})
