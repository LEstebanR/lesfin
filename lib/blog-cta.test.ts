import { describe, expect, it } from 'bun:test'

import { attributionCookieValue, parseAttributionCookie } from './attribution'
import { getAllPostsMeta } from './blog'
import {
  BLOG_CTA_FEATURE_BY_POST_ID,
  blogCtaFeature,
  blogPostCtaHref,
  signupHrefWithUtm,
  toolCtaHref,
} from './blog-cta'

describe('blog CTAs', () => {
  it('maps every published post to a feature', () => {
    const ids = new Set(
      [...getAllPostsMeta('en'), ...getAllPostsMeta('es')].map((p) => p.id)
    )
    expect(
      [...ids].filter((id) => !(id in BLOG_CTA_FEATURE_BY_POST_ID))
    ).toEqual([])
  })

  it('links to signup with UTM params naming the post and feature', () => {
    expect(blogPostCtaHref('subscription-creep', 'es')).toBe(
      '/signup?utm_source=blog&utm_medium=post_cta&utm_campaign=subscription-creep&utm_content=es_subscriptions'
    )
    expect(blogCtaFeature('debt-payoff-strategies')).toBe('debts')
    expect(blogCtaFeature('no-bank-link')).toBe('privacy')
  })

  it('falls back to budgets for a post without a mapping', () => {
    expect(blogCtaFeature('a-new-post')).toBe('budgets')
  })

  it('builds a signup link for other placements', () => {
    expect(
      signupHrefWithUtm({
        source: 'guide',
        medium: 'pillar',
        campaign: 'presupuesto-personal-colombia',
        content: 'closing',
      })
    ).toBe(
      '/signup?utm_source=guide&utm_medium=pillar&utm_campaign=presupuesto-personal-colombia&utm_content=closing'
    )
  })

  it('tags free tool signups with utm_source=tool', () => {
    expect(toolCtaHref('calculadora-prima-cesantias', 'result')).toBe(
      '/signup?utm_source=tool&utm_medium=calculator&utm_campaign=calculadora-prima-cesantias&utm_content=result'
    )
  })

  it('records the tool as the first-touch source at signup', () => {
    const href = toolCtaHref('calculadora-prima-cesantias', 'closing')
    const search = href.slice(href.indexOf('?'))
    const touch = parseAttributionCookie(
      attributionCookieValue(search, '/signup', undefined) ?? undefined
    )
    expect(touch).toMatchObject({
      utmSource: 'tool',
      utmMedium: 'calculator',
      utmCampaign: 'calculadora-prima-cesantias',
      utmContent: 'closing',
      landingPath: '/signup',
    })
  })
})
