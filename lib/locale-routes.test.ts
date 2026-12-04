import { describe, expect, it } from 'bun:test'

import sitemap from '../app/sitemap'
import { getAllPostsMeta, getPost } from './blog'
import {
  absoluteLanguageAlternates,
  blogIndexHref,
  blogIndexLanguageAlternates,
  homeHref,
  homeLanguageAlternates,
  htmlLangForPath,
  isAuthenticatedEntry,
  marketingLocaleHref,
  rewriteSpanishInternalHref,
  rewriteSpanishInternalHtml,
} from './locale-routes'
import { siteUrl } from './site'

describe('locale routes', () => {
  it('keeps the English home as the canonical and x-default URL', () => {
    expect(homeLanguageAlternates.en).toBe('/')
    expect(homeLanguageAlternates['x-default']).toBe('/')
    expect(homeLanguageAlternates.es).toBe('/es')
    expect(homeHref('en')).toBe('/')
    expect(homeHref('es')).toBe('/es')
  })

  it('pairs the blog indexes', () => {
    expect(blogIndexLanguageAlternates).toEqual({
      en: '/blog',
      es: '/blog/es',
      'x-default': '/blog',
    })
    expect(blogIndexHref('es')).toBe('/blog/es')
    expect(marketingLocaleHref('/blog', 'es')).toBe('/blog/es')
    expect(marketingLocaleHref('/blog/es', 'en')).toBe('/blog')
    expect(marketingLocaleHref('/', 'es')).toBe('/es')
    expect(marketingLocaleHref('/es', 'en')).toBe('/')
    expect(marketingLocaleHref('/pricing', 'es')).toBeNull()
  })

  it('builds absolute alternates without a trailing slash on the home', () => {
    expect(
      absoluteLanguageAlternates(siteUrl, { ...homeLanguageAlternates })
    ).toEqual({
      en: 'https://www.lesfin.app',
      es: 'https://www.lesfin.app/es',
      'x-default': 'https://www.lesfin.app',
    })
  })

  it('marks the Spanish home and blog as Spanish, including for logged-in entry', () => {
    expect(htmlLangForPath('/es')).toBe('es')
    expect(htmlLangForPath('/blog/es')).toBe('es')
    expect(htmlLangForPath('/blog/es/fondo-de-emergencia')).toBe('es')
    expect(htmlLangForPath('/')).toBe('en')
    expect(htmlLangForPath('/blog')).toBe('en')
    expect(htmlLangForPath('/blog/en/emergency-fund-guide')).toBe('en')
    expect(isAuthenticatedEntry('/es')).toBe(true)
    expect(isAuthenticatedEntry('/blog/es')).toBe(false)
  })

  it('sends Spanish internal links to the Spanish page', () => {
    const resolve = (slug: string) =>
      slug === 'how-to-track-expenses' ? '/blog/es/como-registrar-gastos' : null

    expect(rewriteSpanishInternalHref('/', resolve)).toBe('/es')
    expect(rewriteSpanishInternalHref('/blog', resolve)).toBe('/blog/es')
    expect(rewriteSpanishInternalHref('/blog/', resolve)).toBe('/blog/es')
    expect(
      rewriteSpanishInternalHref('/blog/en/how-to-track-expenses', resolve)
    ).toBe('/blog/es/como-registrar-gastos')
    expect(rewriteSpanishInternalHref('/blog/en/missing-post', resolve)).toBe(
      '/blog/es'
    )
    expect(rewriteSpanishInternalHref('/signup', resolve)).toBe('/signup')
    expect(rewriteSpanishInternalHref('https://lesfin.app/', resolve)).toBe(
      'https://www.lesfin.app/es'
    )
    expect(
      rewriteSpanishInternalHref('https://www.lesfin.app/blog?utm=1', resolve)
    ).toBe('https://www.lesfin.app/blog/es?utm=1')
    expect(
      rewriteSpanishInternalHref('https://example.com/blog', resolve)
    ).toBe('https://example.com/blog')

    const html = rewriteSpanishInternalHtml(
      '<p><a href="/blog/en/how-to-track-expenses">gastos</a> <a href="/">inicio</a></p>',
      resolve
    )
    expect(html).toContain('href="/blog/es/como-registrar-gastos"')
    expect(html).toContain('href="/es"')
    expect(html).not.toContain('href="/"')
    expect(html).not.toContain('/blog/en/')
  })
})

describe('sitemap', () => {
  it('lists the Spanish home and blog index with reciprocal alternates', () => {
    const entries = sitemap()
    const byUrl = new Map(entries.map((entry) => [entry.url, entry]))

    expect(byUrl.get('https://www.lesfin.app')?.url).toBe(
      'https://www.lesfin.app'
    )
    expect(byUrl.get('https://www.lesfin.app')?.alternates?.languages).toEqual({
      en: 'https://www.lesfin.app',
      es: 'https://www.lesfin.app/es',
      'x-default': 'https://www.lesfin.app',
    })
    expect(
      byUrl.get('https://www.lesfin.app/es')?.alternates?.languages
    ).toEqual(byUrl.get('https://www.lesfin.app')?.alternates?.languages)
    expect(
      byUrl.get('https://www.lesfin.app/blog')?.alternates?.languages
    ).toEqual({
      en: 'https://www.lesfin.app/blog',
      es: 'https://www.lesfin.app/blog/es',
      'x-default': 'https://www.lesfin.app/blog',
    })
    expect(
      byUrl.get('https://www.lesfin.app/blog/es')?.alternates?.languages
    ).toEqual(byUrl.get('https://www.lesfin.app/blog')?.alternates?.languages)
  })
})

describe('Spanish post links', () => {
  it('does not point published Spanish posts at the English home or blog', async () => {
    const posts = getAllPostsMeta('es')
    expect(posts.length).toBeGreaterThan(0)

    for (const meta of posts) {
      const post = await getPost('es', meta.slug)
      expect(post).not.toBeNull()
      const hrefs = [...post!.html.matchAll(/href=["']([^"']*)["']/g)].map(
        (match) => match[1]
      )

      for (const href of hrefs) {
        const path =
          new URL(href, 'https://www.lesfin.app').pathname.replace(
            /\/+$/,
            ''
          ) || '/'
        expect(path).not.toBe('/')
        expect(path).not.toBe('/blog')
        expect(path === '/blog/en' || path.startsWith('/blog/en/')).toBe(false)
      }
    }
  })
})
