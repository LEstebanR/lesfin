import { BlogIndex } from '@/components/blog/blog-index'
import { LanguageProvider } from '@/components/language-provider'
import { getAllPostsMeta } from '@/lib/blog'
import { blogIndexLanguageAlternates } from '@/lib/locale-routes'
import { socialImage } from '@/lib/site'
import type { Metadata } from 'next'

const title = 'Blog de finanzas personales'
const description =
  'Guías prácticas para armar un presupuesto, pagar deudas, controlar suscripciones y registrar los gastos del día a día.'

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/blog/es',
    languages: { ...blogIndexLanguageAlternates },
  },
  openGraph: {
    title: `${title} · LESFin`,
    description,
    url: '/blog/es',
    type: 'website',
    locale: 'es_CO',
    alternateLocale: ['en_US'],
    images: [{ ...socialImage, alt: 'LESFin — Finanzas personales' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} · LESFin`,
    description,
    images: [socialImage.url],
  },
}

export default function Page() {
  return (
    <LanguageProvider initialLanguage="es">
      <BlogIndex locale="es" posts={getAllPostsMeta('es')} />
    </LanguageProvider>
  )
}
