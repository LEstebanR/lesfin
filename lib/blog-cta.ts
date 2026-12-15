// Each post's closing CTA points at the LESFin feature it talks about. The
// UTM params tag the signup with the post it came from (see lib/attribution).
export type BlogCtaFeature =
  | 'budgets'
  | 'transactions'
  | 'subscriptions'
  | 'debts'
  | 'savings'
  | 'privacy'

export const BLOG_CTA_FEATURE_BY_POST_ID: Record<string, BlogCtaFeature> = {
  'budget-101': 'budgets',
  'zero-based-budget': 'budgets',
  'budgeting-with-irregular-income': 'budgets',
  'how-to-allocate-your-december-bonus': 'budgets',
  'how-to-track-expenses': 'transactions',
  'subscription-creep': 'subscriptions',
  'debt-payoff-strategies': 'debts',
  'emergency-fund-guide': 'savings',
  'no-bank-link': 'privacy',
}

export function blogCtaFeature(postId: string): BlogCtaFeature {
  return BLOG_CTA_FEATURE_BY_POST_ID[postId] ?? 'budgets'
}

export function signupHrefWithUtm({
  source,
  medium,
  campaign,
  content,
}: {
  source: string
  medium: string
  campaign: string
  content: string
}): string {
  const params = new URLSearchParams({
    utm_source: source,
    utm_medium: medium,
    utm_campaign: campaign,
    utm_content: content,
  })
  return `/signup?${params.toString()}`
}

export function blogPostCtaHref(postId: string, locale: 'en' | 'es'): string {
  return signupHrefWithUtm({
    source: 'blog',
    medium: 'post_cta',
    campaign: postId,
    content: `${locale}_${blogCtaFeature(postId)}`,
  })
}

export const PRIMA_CALCULATOR_PATH =
  '/es/herramientas/calculadora-prima-cesantias'

// Free tools tag their signups with utm_source=tool so the first-touch
// attribution tells them apart from blog and guide traffic.
export function toolCtaHref(tool: string, content: string): string {
  return signupHrefWithUtm({
    source: 'tool',
    medium: 'calculator',
    campaign: tool,
    content,
  })
}
