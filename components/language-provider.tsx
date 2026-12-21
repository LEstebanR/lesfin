'use client'

import { type Language, translations } from '@/lib/translations'
import { createContext, useContext, useEffect, useState } from 'react'

const STORAGE_KEY = 'language'

export function rememberLanguage(language: Language) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, language)
}

export function preferredLanguage(
  stored: string | null,
  browserLanguage: string
): Language {
  if (stored === 'en' || stored === 'es') return stored
  return browserLanguage.toLowerCase().startsWith('es') ? 'es' : 'en'
}

function detectLanguage(): Language {
  if (typeof window === 'undefined') return 'en'
  return preferredLanguage(
    window.localStorage.getItem(STORAGE_KEY),
    navigator.language
  )
}

// A route that pins its language (a translated URL) ignores the visitor's
// saved or browser preference, so the copy always matches the URL's hreflang.
export function languageOnMount(
  initialLanguage: Language | undefined,
  detect: () => Language
): Language {
  return initialLanguage ?? detect()
}

function resolve(dictionary: unknown, key: string): unknown {
  return key
    .split('.')
    .reduce(
      (value: unknown, segment) =>
        value && typeof value === 'object'
          ? (value as Record<string, unknown>)[segment]
          : undefined,
      dictionary
    )
}

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  t: (key: string, vars?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: (key) => key,
})

export function LanguageProvider({
  children,
  initialLanguage,
  onChange,
}: {
  children: React.ReactNode
  initialLanguage?: Language
  onChange?: (language: Language) => Promise<void> | void
}) {
  const [language, setLanguageState] = useState<Language>(
    initialLanguage ?? 'en'
  )

  useEffect(() => {
    if (initialLanguage === 'es') rememberLanguage('es')
    setLanguageState(languageOnMount(initialLanguage, detectLanguage))
  }, [initialLanguage])

  const setLanguage = async (next: Language) => {
    try {
      await onChange?.(next)
    } catch (error: unknown) {
      console.error('Error persisting language:', error)
      return
    }

    setLanguageState(next)
    rememberLanguage(next)
  }

  const t = (key: string, vars?: Record<string, string | number>) => {
    const value = resolve(translations[language], key)
    let text = typeof value === 'string' ? value : key

    if (vars) {
      for (const [varName, varValue] of Object.entries(vars)) {
        text = text.replace(`{${varName}}`, String(varValue))
      }
    }

    return text
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
