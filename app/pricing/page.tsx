import { LanguageProvider } from '@/components/language-provider'
import { PricingPage } from '@/components/marketing/pricing-page'
import { pricingLanguageAlternates } from '@/lib/locale-routes'
import { socialImage } from '@/lib/site'
import type { Metadata } from 'next'

const title = 'Pricing — Free and Pro plans'
const description =
  'LESFin is free to use with generous limits on accounts, transactions, debts, and subscriptions. Upgrade to Pro to remove every limit.'

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: '/pricing',
    languages: { ...pricingLanguageAlternates },
  },
  openGraph: {
    title: `${title} · LESFin`,
    description,
    url: '/pricing',
    type: 'website',
    images: [socialImage],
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
    <LanguageProvider initialLanguage="en">
      <PricingPage />
    </LanguageProvider>
  )
}
