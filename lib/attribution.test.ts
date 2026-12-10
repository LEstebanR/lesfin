import { describe, expect, it } from 'bun:test'

import {
  ATTRIBUTION_COOKIE,
  attributionCookieValue,
  attributionFromCookieHeader,
  parseAttributionCookie,
  pickAttributionParams,
  withAttribution,
} from './attribution'

describe('attribution params', () => {
  it('keeps only utm_* and ref params', () => {
    const picked = pickAttributionParams(
      '?utm_source=twitter&utm_medium=social&foo=bar&ref=luis&q=1'
    )
    expect(picked.toString()).toBe(
      'utm_source=twitter&utm_medium=social&ref=luis'
    )
  })

  it('drops empty values and truncates very long ones', () => {
    const long = 'a'.repeat(500)
    const picked = pickAttributionParams(
      `?utm_source=&utm_campaign=${long}&utm_term=%20%20`
    )
    expect(picked.has('utm_source')).toBe(false)
    expect(picked.has('utm_term')).toBe(false)
    expect(picked.get('utm_campaign')).toHaveLength(200)
  })

  it('returns the href untouched without attribution', () => {
    expect(withAttribution('/signup', '')).toBe('/signup')
    expect(withAttribution('/signup', '?foo=bar')).toBe('/signup')
  })

  it('appends attribution to a bare path', () => {
    expect(
      withAttribution('/signup', '?utm_source=google&utm_campaign=launch')
    ).toBe('/signup?utm_source=google&utm_campaign=launch')
  })

  it('keeps existing params and hash', () => {
    expect(
      withAttribution('/pricing?plan=pro#faq', '?utm_source=twitter')
    ).toBe('/pricing?plan=pro&utm_source=twitter#faq')
  })

  it('does not mix incoming params into an href with its own attribution', () => {
    const href = '/signup?utm_source=blog&utm_medium=post_cta'
    expect(
      withAttribution(href, '?utm_source=newsletter&utm_term=x&ref=luis')
    ).toBe(href)
  })

  it('encodes values safely', () => {
    expect(withAttribution('/signup', '?utm_campaign=a%26b%3Dc')).toBe(
      '/signup?utm_campaign=a%26b%3Dc'
    )
  })
})

describe('attribution cookie', () => {
  const now = new Date('2026-12-01T10:00:00.000Z')

  it('stores the first touch with its landing path', () => {
    const value = attributionCookieValue(
      '?utm_source=google&utm_medium=cpc&q=1',
      '/es',
      undefined,
      now
    )
    expect(parseAttributionCookie(value ?? undefined)).toEqual({
      utmSource: 'google',
      utmMedium: 'cpc',
      utmCampaign: null,
      utmTerm: null,
      utmContent: null,
      ref: null,
      landingPath: '/es',
      firstSeenAt: '2026-12-01T10:00:00.000Z',
    })
  })

  it('stores a touch that only carries utm_medium, without a source or ref', () => {
    const touch = parseAttributionCookie(
      attributionCookieValue('?utm_medium=email', '/', undefined, now) ??
        undefined
    )
    expect(touch).toMatchObject({
      utmSource: null,
      utmMedium: 'email',
      ref: null,
    })
  })

  it('stores nothing for a visit without attribution', () => {
    expect(attributionCookieValue('?q=1', '/', undefined, now)).toBeNull()
  })

  it('keeps the first touch instead of overwriting it', () => {
    const first = attributionCookieValue(
      '?utm_source=twitter',
      '/',
      undefined,
      now
    )
    expect(
      attributionCookieValue('?utm_source=google', '/', first ?? undefined, now)
    ).toBeNull()
  })

  it('replaces a cookie it cannot read', () => {
    expect(
      attributionCookieValue('?ref=luis', '/', 'not-json', now)
    ).not.toBeNull()
  })

  it('rejects tampered or empty cookies', () => {
    expect(parseAttributionCookie(undefined)).toBeNull()
    expect(parseAttributionCookie('%7B')).toBeNull()
    expect(
      parseAttributionCookie(
        encodeURIComponent('{"firstSeenAt":"nope","utmSource":"x"}')
      )
    ).toBeNull()
    expect(
      parseAttributionCookie(
        encodeURIComponent('{"firstSeenAt":"2026-12-01","landingPath":"/"}')
      )
    ).toBeNull()
  })

  it('truncates and drops non-string values from the cookie', () => {
    const tampered = JSON.stringify({
      firstSeenAt: '2026-12-01T10:00:00.000Z',
      utmSource: 'x'.repeat(500),
      utmMedium: 42,
    })
    const touch = parseAttributionCookie(tampered)
    expect(touch?.utmSource).toHaveLength(200)
    expect(touch?.utmMedium).toBeNull()
  })

  it('reads the cookie out of a Cookie header', () => {
    const value = attributionCookieValue('?ref=luis', '/', undefined, now)
    expect(
      attributionFromCookieHeader(`a=1; ${ATTRIBUTION_COOKIE}=${value}; b=2`)
        ?.ref
    ).toBe('luis')
    expect(attributionFromCookieHeader('a=1')).toBeNull()
    expect(attributionFromCookieHeader(null)).toBeNull()
  })
})
