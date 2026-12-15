import { LanguageProvider } from '@/components/language-provider'
import {
  type FeaturedGuide,
  LandingPage,
  type SeasonalPost,
} from '@/components/marketing/landing-page'
import { PRIMA_CALCULATOR_PATH } from '@/lib/blog-cta'
import { homeLanguageAlternates } from '@/lib/locale-routes'
import { PILLAR_PAGE_PATH } from '@/lib/pillar-pages'
import { siteUrl, socialImage } from '@/lib/site'
import type { Metadata } from 'next'

const title =
  'LESFin — Finanzas personales: cuentas, deudas, suscripciones y presupuesto'
const description =
  'Registra tus cuentas, gastos, deudas, suscripciones y presupuesto en un solo lugar. Sin hojas de cálculo y sin conectar el banco. Es gratis y entras con Google.'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    'finanzas personales',
    'app de finanzas',
    'presupuesto personal',
    'control de gastos',
    'deudas',
    'suscripciones',
    'Colombia',
  ],
  alternates: {
    canonical: '/es',
    languages: { ...homeLanguageAlternates },
  },
  openGraph: {
    title,
    description,
    url: '/es',
    type: 'website',
    locale: 'es_CO',
    alternateLocale: ['en_US'],
    images: [{ ...socialImage, alt: 'LESFin — Finanzas personales' }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [socialImage.url],
  },
}

// Seasonal: remove after the December bonus season (January).
const seasonalPost: SeasonalPost = {
  eyebrow: 'Prima de diciembre',
  title: 'Cómo distribuir la prima entre gastos, ahorro y metas',
  description:
    'Reparte la prima antes de que llegue: ponle tope a diciembre, separa el ahorro y crea una meta con nombre y fecha.',
  href: '/blog/es/como-distribuir-la-prima',
  readLabel: 'Leer la guía',
  signupLabel: 'Crear cuenta gratis',
  cta: 'seasonal-prima-signup',
}

const featuredGuides: FeaturedGuide[] = [
  {
    eyebrow: 'Guía',
    title: 'Presupuesto personal en Colombia',
    description:
      'Cómo armarlo paso a paso teniendo en cuenta la prima, las cesantías, el 4x1000 y los cobros en dólares.',
    href: PILLAR_PAGE_PATH,
    label: 'Leer la guía',
  },
  {
    eyebrow: 'Herramienta gratuita',
    title: 'Calculadora de prima y cesantías',
    description:
      'Escribe tu salario y los días trabajados y mira cuánto te corresponde de prima, cesantías e intereses.',
    href: PRIMA_CALCULATOR_PATH,
    label: 'Calcular',
  },
]

export default function Page() {
  return (
    <LanguageProvider initialLanguage="es">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'LESFin',
            applicationCategory: 'FinanceApplication',
            operatingSystem: 'Web',
            inLanguage: 'es-CO',
            url: `${siteUrl}/es`,
            description,
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
          }),
        }}
      />
      <LandingPage
        seasonalPost={seasonalPost}
        featuredGuides={featuredGuides}
      />
    </LanguageProvider>
  )
}
