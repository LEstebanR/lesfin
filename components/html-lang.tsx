'use client'

import { htmlLangForPath } from '@/lib/locale-routes'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

export function HtmlLang() {
  const pathname = usePathname()

  useEffect(() => {
    document.documentElement.lang =
      htmlLangForPath(pathname) === 'es' ? 'es-CO' : 'en'
  }, [pathname])

  return null
}
