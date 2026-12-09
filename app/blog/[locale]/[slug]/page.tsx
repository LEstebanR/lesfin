import { LanguageProvider } from '@/components/language-provider'
import { LocaleAlternate } from '@/components/locale-alternate'
import { CtaLink } from '@/components/marketing/cta-link'
import { Button } from '@/components/ui/button'
import { Footer } from '@/components/ui/footer'
import { Header } from '@/components/ui/header'
import {
  type BlogLocale,
  blogAlternates,
  getPost,
  getPostSlugs,
  getTranslationSlug,
} from '@/lib/blog'
import { blogCtaFeature, blogPostCtaHref } from '@/lib/blog-cta'
import { formatPostDate } from '@/lib/blog-date'
import { blogIndexHref } from '@/lib/locale-routes'
import { socialImage } from '@/lib/site'
import { translations } from '@/lib/translations'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

const LOCALES: BlogLocale[] = ['en', 'es']

function isBlogLocale(value: string): value is BlogLocale {
  return LOCALES.includes(value as BlogLocale)
}

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    getPostSlugs(locale).map((slug) => ({ locale, slug }))
  )
}

// Unknown locale/slug pairs are not generated, so they 404 at the router
// instead of rendering an indexable empty page.
export const dynamicParams = false

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isBlogLocale(locale)) return {}

  const post = await getPost(locale, slug)
  if (!post) return {}

  return {
    title: post.title,
    description: post.description,
    alternates: {
      canonical: `/blog/${locale}/${slug}`,
      languages: blogAlternates(post),
    },
    openGraph: {
      title: post.title,
      description: post.description,
      url: `/blog/${locale}/${slug}`,
      type: 'article',
      locale: locale === 'es' ? 'es_CO' : 'en_US',
      ...(getTranslationSlug(locale, post.id) && {
        alternateLocale: [locale === 'es' ? 'en_US' : 'es_CO'],
      }),
      publishedTime: post.date,
      images: [socialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
      images: [socialImage.url],
    },
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  if (!isBlogLocale(locale)) notFound()

  const post = await getPost(locale, slug)
  if (!post) notFound()

  const translationSlug = getTranslationSlug(locale, post.id)
  const otherLocale: BlogLocale = locale === 'en' ? 'es' : 'en'
  const copy = translations[locale].blog
  const minReadLabel = copy.minRead.replace(
    '{minutes}',
    String(post.readingMinutes)
  )
  const cta = {
    ...copy.ctaByFeature[blogCtaFeature(post.id)],
    href: blogPostCtaHref(post.id, locale),
  }
  const translationLabel =
    otherLocale === 'es' ? copy.readInSpanish : copy.readInEnglish
  const formattedDate = formatPostDate(post.date, locale)
  const enSlug = locale === 'en' ? slug : translationSlug
  const esSlug = locale === 'es' ? slug : translationSlug

  return (
    <LanguageProvider initialLanguage={locale}>
      <LocaleAlternate
        en={enSlug ? `/blog/en/${enSlug}` : blogIndexHref('en')}
        es={esSlug ? `/blog/es/${esSlug}` : blogIndexHref('es')}
      >
        <BlogPost
          locale={locale}
          post={post}
          formattedDate={formattedDate}
          minReadLabel={minReadLabel}
          translationSlug={translationSlug}
          otherLocale={otherLocale}
          translationLabel={translationLabel}
          copy={copy}
          cta={cta}
        />
      </LocaleAlternate>
    </LanguageProvider>
  )
}

function BlogPost({
  locale,
  post,
  formattedDate,
  minReadLabel,
  translationSlug,
  otherLocale,
  translationLabel,
  copy,
  cta,
}: {
  locale: BlogLocale
  post: NonNullable<Awaited<ReturnType<typeof getPost>>>
  formattedDate: string
  minReadLabel: string
  translationSlug: string | undefined
  otherLocale: BlogLocale
  translationLabel: string
  copy: (typeof translations)[BlogLocale]['blog']
  cta: { title: string; subtitle: string; button: string; href: string }
}) {
  return (
    <div className="bg-background text-foreground flex flex-col items-center">
      <Header path="/" />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.description,
            datePublished: post.date,
            inLanguage: locale === 'es' ? 'es-CO' : 'en',
          }),
        }}
      />

      <article className="w-full px-4 py-24">
        <div className="mx-auto max-w-2xl">
          <Link
            href={blogIndexHref(locale)}
            className="text-muted-foreground hover:text-foreground mb-8 inline-flex items-center gap-2 text-sm font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            {copy.backToBlog}
          </Link>

          <p className="text-muted-foreground mb-3 text-sm">
            {formattedDate} · {minReadLabel}
          </p>
          <h1 className="mb-8 text-4xl leading-tight font-black tracking-tighter sm:text-5xl">
            {post.title}
          </h1>

          <div
            className="prose prose-neutral dark:prose-invert prose-headings:font-black prose-headings:tracking-tight max-w-none"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />

          {translationSlug && (
            <Link
              href={`/blog/${otherLocale}/${translationSlug}`}
              hrefLang={otherLocale}
              className="text-primary mt-10 inline-flex items-center gap-2 text-sm font-semibold hover:underline"
            >
              {translationLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}

          <div className="bg-card shadow-soft mt-16 rounded-3xl p-8 text-center">
            <h2 className="text-2xl font-black tracking-tight">{cta.title}</h2>
            <p className="text-muted-foreground mt-2">{cta.subtitle}</p>
            <Button size="lg" className="mt-6" asChild>
              <CtaLink href={cta.href} cta="blog-post-signup">
                {cta.button}
              </CtaLink>
            </Button>
          </div>
        </div>
      </article>

      <Footer />
    </div>
  )
}
