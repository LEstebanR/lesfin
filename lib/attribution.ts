// Query params that carry acquisition attribution. Marketing CTAs forward them
// to /signup and /login so the signup flow can read the first-touch source.
export const ATTRIBUTION_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'ref',
] as const

const MAX_VALUE_LENGTH = 200

export function pickAttributionParams(search: string): URLSearchParams {
  const incoming = new URLSearchParams(search)
  const picked = new URLSearchParams()

  for (const key of ATTRIBUTION_PARAMS) {
    const value = incoming.get(key)?.trim()
    if (value) picked.set(key, value.slice(0, MAX_VALUE_LENGTH))
  }

  return picked
}

// Appends the attribution params from `search` to an internal `href`. An href
// that already carries attribution keeps it as a whole: mixing its UTMs with
// a visitor's (e.g. a blog CTA plus an incoming `utm_term`) would describe a
// source that never existed.
export function withAttribution(href: string, search: string): string {
  const attribution = pickAttributionParams(search)
  if (attribution.size === 0) return href

  const hashIndex = href.indexOf('#')
  const hash = hashIndex === -1 ? '' : href.slice(hashIndex)
  const withoutHash = hashIndex === -1 ? href : href.slice(0, hashIndex)
  const queryIndex = withoutHash.indexOf('?')
  const path =
    queryIndex === -1 ? withoutHash : withoutHash.slice(0, queryIndex)
  const params = new URLSearchParams(
    queryIndex === -1 ? '' : withoutHash.slice(queryIndex + 1)
  )

  if (ATTRIBUTION_PARAMS.some((key) => params.has(key))) return href

  for (const [key, value] of attribution) params.set(key, value)

  return `${path}?${params.toString()}${hash}`
}
