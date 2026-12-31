import { blogAlternates, getAllPostsMeta } from '@/lib/blog'
import { PRIMA_CALCULATOR_PATH } from '@/lib/blog-cta'
import {
  colombiaLaborConstantsAt,
  startOfBogotaYear,
} from '@/lib/colombia-labor-constants'
import {
  absoluteLanguageAlternates,
  blogIndexLanguageAlternates,
  homeLanguageAlternates,
  pricingLanguageAlternates,
} from '@/lib/locale-routes'
import { PILLAR_PAGE_PATH } from '@/lib/pillar-pages'
import { siteUrl } from '@/lib/site'
import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()

  const posts = [...getAllPostsMeta('en'), ...getAllPostsMeta('es')]
  const postEntries: MetadataRoute.Sitemap = posts.map((post) => {
    const languages = Object.fromEntries(
      Object.entries(blogAlternates(post)).map(([lang, path]) => [
        lang,
        new URL(path, siteUrl).toString(),
      ])
    )

    return {
      url: `${siteUrl}/blog/${post.locale}/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: 'yearly',
      priority: 0.6,
      alternates: { languages },
    }
  })

  const homeLanguages = absoluteLanguageAlternates(siteUrl, {
    ...homeLanguageAlternates,
  })
  const pricingLanguages = absoluteLanguageAlternates(siteUrl, {
    ...pricingLanguageAlternates,
  })
  const blogLanguages = absoluteLanguageAlternates(siteUrl, {
    ...blogIndexLanguageAlternates,
  })

  return [
    {
      url: siteUrl,
      lastModified,
      changeFrequency: 'monthly',
      priority: 1,
      alternates: { languages: homeLanguages },
    },
    {
      url: `${siteUrl}/es`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: { languages: homeLanguages },
    },
    ...['/privacy', '/terms'].map((path) => ({
      url: `${siteUrl}${path}`,
      lastModified,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    })),
    {
      url: `${siteUrl}/pricing`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: pricingLanguages },
    },
    {
      url: `${siteUrl}/es/pricing`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: { languages: pricingLanguages },
    },
    {
      url: `${siteUrl}${PILLAR_PAGE_PATH}`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}${PRIMA_CALCULATOR_PATH}`,
      // Its content changes when a new year's labor constants take effect.
      lastModified: startOfBogotaYear(colombiaLaborConstantsAt().year),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/blog`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.8,
      alternates: { languages: blogLanguages },
    },
    {
      url: `${siteUrl}/blog/es`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.7,
      alternates: { languages: blogLanguages },
    },
    ...postEntries,
  ]
}
