import { BlogIndex } from '@/components/blog/blog-index'
import { LanguageProvider } from '@/components/language-provider'
import { getAllPostsMeta } from '@/lib/blog'
import { blogIndexLanguageAlternates } from '@/lib/locale-routes'
import { socialImage } from '@/lib/site'
import type { Metadata } from 'next'

const description =
  'Practical, general-purpose guides on budgeting, debt, subscriptions, and everyday money habits.'

export const metadata: Metadata = {
  title: 'Blog',
  description,
  alternates: {
    canonical: '/blog',
    languages: { ...blogIndexLanguageAlternates },
  },
  openGraph: {
    title: 'Blog · LESFin',
    description,
    url: '/blog',
    type: 'website',
    locale: 'en_US',
    alternateLocale: ['es_CO'],
    images: [socialImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog · LESFin',
    description,
    images: [socialImage.url],
  },
}

export default function Page() {
  return (
    <LanguageProvider initialLanguage="en">
      <BlogIndex locale="en" posts={getAllPostsMeta('en')} />
    </LanguageProvider>
  )
}
