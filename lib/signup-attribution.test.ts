import { Prisma } from '@prisma/client'
import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test'

import { ATTRIBUTION_COOKIE, attributionCookieValue } from './attribution'
import { recordSignupAttribution } from './signup-attribution'

const FIRST_SEEN = new Date('2026-12-01T10:00:00.000Z')

function headersWithAttribution(search: string): Headers {
  const value = attributionCookieValue(
    search,
    '/blog/budget',
    undefined,
    FIRST_SEEN
  )
  // Written the way cookies.set() sends it back: URL-encoded.
  return new Headers({
    cookie: `theme=dark; ${ATTRIBUTION_COOKIE}=${encodeURIComponent(value ?? '')}`,
  })
}

function fakeStore(create = mock(async (args: unknown) => args)) {
  return { create } as unknown as Parameters<
    typeof recordSignupAttribution
  >[2] & {
    create: typeof create
  }
}

const consoleError = spyOn(console, 'error').mockImplementation(() => {})

afterEach(() => consoleError.mockClear())

describe('recordSignupAttribution', () => {
  it('saves the first-touch attribution for a new user', async () => {
    const store = fakeStore()
    await recordSignupAttribution(
      'user-1',
      headersWithAttribution(
        '?utm_source=twitter&utm_campaign=launch&ref=luis'
      ),
      store
    )

    expect(store.create).toHaveBeenCalledTimes(1)
    expect(store.create.mock.calls[0][0]).toEqual({
      data: {
        userId: 'user-1',
        utmSource: 'twitter',
        utmMedium: null,
        utmCampaign: 'launch',
        utmTerm: null,
        utmContent: null,
        ref: 'luis',
        landingPath: '/blog/budget',
        firstSeenAt: FIRST_SEEN,
      },
    })
  })

  it('does nothing without an attribution cookie', async () => {
    const store = fakeStore()
    await recordSignupAttribution(
      'user-1',
      new Headers({ cookie: 'a=b' }),
      store
    )
    await recordSignupAttribution('user-1', new Headers(), store)
    await recordSignupAttribution('user-1', null, store)
    expect(store.create).not.toHaveBeenCalled()
  })

  it('never overwrites an attribution already saved for the user', async () => {
    const store = fakeStore(
      mock(async () => {
        throw new Prisma.PrismaClientKnownRequestError(
          'Unique constraint failed',
          {
            code: 'P2002',
            clientVersion: Prisma.prismaVersion.client,
          }
        )
      })
    )
    await expect(
      recordSignupAttribution(
        'user-1',
        headersWithAttribution('?utm_source=x'),
        store
      )
    ).resolves.toBeUndefined()
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('never fails the signup when saving fails', async () => {
    const store = fakeStore(
      mock(async () => {
        throw new Error('database unreachable')
      })
    )
    await expect(
      recordSignupAttribution(
        'user-1',
        headersWithAttribution('?utm_source=x'),
        store
      )
    ).resolves.toBeUndefined()
    expect(consoleError).toHaveBeenCalledTimes(1)
  })
})
