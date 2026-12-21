import { LanguageProvider } from '@/components/language-provider'
import { PricingPage } from '@/components/marketing/pricing-page'
import { pricingLanguageAlternates } from '@/lib/locale-routes'
import { socialImage } from '@/lib/site'
import type { Metadata } from 'next'

const title = 'Precios — Planes Free y Pro'
const description =
  'LESFin es gratis, con límites generosos en cuentas, transacciones, deudas y suscripciones. Pasa a Pro para quitar todos los límites.'

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/es/pricing',
    languages: { ...pricingLanguageAlternates },
  },
  openGraph: {
    title: `${title} · LESFin`,
    description,
    url: '/es/pricing',
    type: 'website',
    locale: 'es_CO',
    alternateLocale: ['en_US'],
    images: [{ ...socialImage, alt: 'LESFin — Precios' }],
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
      <PricingPage />
    </LanguageProvider>
  )
}
