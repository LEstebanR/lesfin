type Locale = 'en' | 'es'

export const homeLanguageAlternates = {
  en: '/',
  es: '/es',
  'x-default': '/',
} as const

export const blogIndexLanguageAlternates = {
  en: '/blog',
  es: '/blog/es',
  'x-default': '/blog',
} as const

export const pricingLanguageAlternates = {
  en: '/pricing',
  es: '/es/pricing',
  'x-default': '/pricing',
} as const

export function homeHref(locale: Locale): string {
  return locale === 'es' ? '/es' : '/'
}

export function blogIndexHref(locale: Locale): string {
  return locale === 'es' ? '/blog/es' : '/blog'
}

export function pricingHref(locale: Locale): string {
  return pricingLanguageAlternates[locale]
}

// Absolute alternate URLs keep the bare origin for `/`, matching the English
// home canonical (no trailing slash).
export function absoluteAlternate(origin: string, path: string): string {
  return path === '/' ? origin : `${origin}${path}`
}

export function absoluteLanguageAlternates(
  origin: string,
  alternates: Record<string, string>
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(alternates).map(([lang, path]) => [
      lang,
      absoluteAlternate(origin, path),
    ])
  )
}

export function htmlLangForPath(pathname: string): Locale {
  if (pathname === '/es' || pathname.startsWith('/es/')) return 'es'
  if (pathname === '/blog/es' || pathname.startsWith('/blog/es/')) return 'es'
  return 'en'
}

export function isAuthenticatedEntry(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '/es' ||
    pathname === '/login' ||
    pathname === '/signup'
  )
}

// On pages that have a translated URL, the language control moves between
// those URLs instead of swapping copy on a single address.
export function marketingLocaleHref(
  pathname: string,
  next: Locale
): string | null {
  if (pathname === '/' || pathname === '/es') return homeHref(next)
  if (pathname === '/blog' || pathname === '/blog/es')
    return blogIndexHref(next)
  if (pathname === '/pricing' || pathname === '/es/pricing')
    return pricingHref(next)
  return null
}

const INTERNAL_ORIGIN = /^https?:\/\/(?:www\.)?lesfin\.app(?=[/?#]|$)/i

function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug)
  } catch {
    return slug
  }
}

export function rewriteSpanishInternalHref(
  href: string,
  englishPostToSpanish: (slug: string) => string | null
): string {
  const trimmed = href.trim()
  const isRootRelative = trimmed.startsWith('/')
  const isAbsoluteInternal = INTERNAL_ORIGIN.test(trimmed)
  if (!isRootRelative && !isAbsoluteInternal) return href

  let url: URL
  try {
    url = new URL(trimmed, 'https://www.lesfin.app')
  } catch {
    return href
  }

  const normalized = url.pathname.replace(/\/+$/, '') || '/'
  let nextPath: string | null = null

  if (normalized === '/') nextPath = '/es'
  else if (normalized === '/pricing') nextPath = '/es/pricing'
  else if (normalized === '/blog' || normalized === '/blog/en') {
    nextPath = '/blog/es'
  } else if (normalized.startsWith('/blog/en/')) {
    const slug = decodeSlug(normalized.slice('/blog/en/'.length))
    nextPath = englishPostToSpanish(slug) ?? '/blog/es'
  }

  if (!nextPath) return href

  if (isRootRelative) return `${nextPath}${url.search}${url.hash}`

  url.protocol = 'https:'
  url.hostname = 'www.lesfin.app'
  url.pathname = nextPath
  return url.toString()
}

export function rewriteSpanishInternalHtml(
  html: string,
  englishPostToSpanish: (slug: string) => string | null
): string {
  return html.replace(/href=(["'])(.*?)\1/g, (match, quote, href) => {
    const next = rewriteSpanishInternalHref(href, englishPostToSpanish)
    if (next === href) return match
    return `href=${quote}${next}${quote}`
  })
}
