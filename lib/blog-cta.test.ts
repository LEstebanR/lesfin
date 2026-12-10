import { describe, expect, it } from 'bun:test'

import { getAllPostsMeta } from './blog'
import {
  BLOG_CTA_FEATURE_BY_POST_ID,
  blogCtaFeature,
  blogPostCtaHref,
  signupHrefWithUtm,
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
})
