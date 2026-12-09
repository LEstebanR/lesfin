import { describe, expect, it } from 'bun:test'

import { getPostMeta } from './blog'
import { PILLAR_LINKED_POST_SLUGS } from './pillar-pages'

describe('pillar page', () => {
  it('only links to Spanish posts that exist', () => {
    const missing = PILLAR_LINKED_POST_SLUGS.filter(
      (slug) => getPostMeta('es', slug) === null
    )
    expect(missing).toEqual([])
  })
})
