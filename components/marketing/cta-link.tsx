'use client'

import { withAttribution } from '@/lib/attribution'
import Link from 'next/link'
import { type ComponentProps, useEffect, useState } from 'react'

type CtaLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  href: string
  // Stable identifier for each marketing CTA, exposed as `data-cta` so
  // analytics can tell the placements apart.
  cta: string
}

// Reads `location.search` after mount instead of `useSearchParams` so the
// statically rendered marketing pages don't bail out to client rendering.
export function CtaLink({ href, cta, ...props }: CtaLinkProps) {
  const [resolvedHref, setResolvedHref] = useState(href)

  useEffect(() => {
    setResolvedHref(withAttribution(href, window.location.search))
  }, [href])

  return <Link href={resolvedHref} data-cta={cta} {...props} />
}
