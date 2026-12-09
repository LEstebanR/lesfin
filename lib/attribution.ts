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

// First-touch attribution survives from the landing to the Google OAuth
// callback in this cookie: the callback request is a top-level GET, so a
// SameSite=Lax cookie is sent with it.
export const ATTRIBUTION_COOKIE = 'lesfin_attribution'
export const ATTRIBUTION_COOKIE_MAX_AGE = 60 * 60 * 24 * 30

export type AttributionTouch = {
  utmSource: string | null
  utmMedium: string | null
  utmCampaign: string | null
  utmTerm: string | null
  utmContent: string | null
  ref: string | null
  landingPath: string | null
  firstSeenAt: string
}

const TOUCH_FIELDS: Record<
  (typeof ATTRIBUTION_PARAMS)[number],
  keyof AttributionTouch
> = {
  utm_source: 'utmSource',
  utm_medium: 'utmMedium',
  utm_campaign: 'utmCampaign',
  utm_term: 'utmTerm',
  utm_content: 'utmContent',
  ref: 'ref',
}

// Returns the cookie value to store for this request, or null when the visit
// carries no attribution or an earlier touch is already remembered.
export function attributionCookieValue(
  search: string,
  pathname: string,
  existingCookie: string | undefined,
  now: Date = new Date()
): string | null {
  if (existingCookie && parseAttributionCookie(existingCookie)) return null

  const picked = pickAttributionParams(search)
  if (picked.size === 0) return null

  const touch: AttributionTouch = {
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    utmTerm: null,
    utmContent: null,
    ref: null,
    landingPath: pathname.slice(0, MAX_VALUE_LENGTH),
    firstSeenAt: now.toISOString(),
  }
  for (const [param, field] of Object.entries(TOUCH_FIELDS)) {
    const value = picked.get(param)
    if (value) (touch as Record<string, string | null>)[field] = value
  }

  // Plain JSON: cookies.set() URL-encodes the value when writing the header.
  return JSON.stringify(touch)
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0
    ? value.slice(0, MAX_VALUE_LENGTH)
    : null
}

export function parseAttributionCookie(
  value: string | undefined
): AttributionTouch | null {
  if (!value) return null
  try {
    const raw: unknown = JSON.parse(value)
    if (!raw || typeof raw !== 'object') return null
    const data = raw as Record<string, unknown>

    const firstSeenAt = new Date(String(data.firstSeenAt))
    if (Number.isNaN(firstSeenAt.getTime())) return null

    const touch: AttributionTouch = {
      utmSource: stringOrNull(data.utmSource),
      utmMedium: stringOrNull(data.utmMedium),
      utmCampaign: stringOrNull(data.utmCampaign),
      utmTerm: stringOrNull(data.utmTerm),
      utmContent: stringOrNull(data.utmContent),
      ref: stringOrNull(data.ref),
      landingPath: stringOrNull(data.landingPath),
      firstSeenAt: firstSeenAt.toISOString(),
    }
    const hasSource = Object.values(TOUCH_FIELDS).some((field) => touch[field])
    return hasSource ? touch : null
  } catch {
    return null
  }
}

export function attributionFromCookieHeader(
  cookieHeader: string | null | undefined
): AttributionTouch | null {
  if (!cookieHeader) return null
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=')
    if (separator === -1) continue
    if (part.slice(0, separator).trim() !== ATTRIBUTION_COOKIE) continue
    try {
      return parseAttributionCookie(
        decodeURIComponent(part.slice(separator + 1).trim())
      )
    } catch {
      return null
    }
  }
  return null
}
