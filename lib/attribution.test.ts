import { describe, expect, it } from 'bun:test'

import { pickAttributionParams, withAttribution } from './attribution'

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

  it('keeps existing params and hash, without overriding them', () => {
    expect(
      withAttribution(
        '/pricing?plan=pro&utm_source=site#faq',
        '?utm_source=twitter&utm_medium=social'
      )
    ).toBe('/pricing?plan=pro&utm_source=site&utm_medium=social#faq')
  })

  it('encodes values safely', () => {
    expect(withAttribution('/signup', '?utm_campaign=a%26b%3Dc')).toBe(
      '/signup?utm_campaign=a%26b%3Dc'
    )
  })
})
