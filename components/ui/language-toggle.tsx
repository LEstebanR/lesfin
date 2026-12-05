'use client'

import { rememberLanguage, useLanguage } from '@/components/language-provider'
import { useLocaleAlternate } from '@/components/locale-alternate'
import { withAttribution } from '@/lib/attribution'
import { marketingLocaleHref } from '@/lib/locale-routes'
import type { Language } from '@/lib/translations'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { MouseEvent } from 'react'

import { Switch } from './switch'

function LocaleLabel({
  href,
  active,
  code,
  lang,
  onSelect,
}: {
  href: string | null
  active: boolean
  code: string
  lang: Language
  onSelect: () => void
}) {
  const className = active ? 'font-semibold' : 'text-muted-foreground'

  // Plain clicks go through onSelect so the navigation keeps the attribution
  // params; modified clicks (new tab, etc.) keep the native link behavior.
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    event.preventDefault()
    onSelect()
  }

  if (!href) {
    return (
      <span className={className} lang={lang}>
        {code}
      </span>
    )
  }

  return (
    <Link
      href={href}
      hrefLang={lang}
      lang={lang}
      className={className}
      aria-current={active ? 'page' : undefined}
      onClick={handleClick}
    >
      {code}
    </Link>
  )
}

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage()
  const pathname = usePathname()
  const router = useRouter()
  const alternates = useLocaleAlternate()

  const hrefFor = (next: Language) =>
    alternates?.[next] ?? marketingLocaleHref(pathname, next)

  const select = (next: Language) => {
    const href = hrefFor(next)
    if (href && href !== pathname) {
      rememberLanguage(next)
      router.push(withAttribution(href, window.location.search))
      return
    }
    void setLanguage(next)
  }

  const label = language === 'es' ? 'Cambiar idioma' : 'Change language'

  return (
    <div className="flex items-center gap-2 text-sm">
      <LocaleLabel
        href={hrefFor('en')}
        active={language === 'en'}
        code="EN"
        lang="en"
        onSelect={() => select('en')}
      />
      <Switch
        checked={language === 'es'}
        onCheckedChange={(checked) => select(checked ? 'es' : 'en')}
        aria-label={label}
      />
      <LocaleLabel
        href={hrefFor('es')}
        active={language === 'es'}
        code="ES"
        lang="es"
        onSelect={() => select('es')}
      />
    </div>
  )
}
