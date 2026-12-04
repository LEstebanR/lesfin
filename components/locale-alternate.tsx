'use client'

import { createContext, useContext } from 'react'

export interface LocaleAlternatePaths {
  en: string
  es: string
}

const LocaleAlternateContext = createContext<LocaleAlternatePaths | null>(null)

export function LocaleAlternate({
  en,
  es,
  children,
}: LocaleAlternatePaths & { children: React.ReactNode }) {
  return (
    <LocaleAlternateContext.Provider value={{ en, es }}>
      {children}
    </LocaleAlternateContext.Provider>
  )
}

export function useLocaleAlternate() {
  return useContext(LocaleAlternateContext)
}
