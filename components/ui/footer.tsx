'use client'

import { useLanguage } from '@/components/language-provider'
import { blogIndexHref } from '@/lib/locale-routes'
import { Heart } from 'lucide-react'
import Link from 'next/link'

// lucide-react 1.x dropped brand icons, so the GitHub mark is inlined.
function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

export function Footer({ showBlog = false }: { showBlog?: boolean }) {
  const { language, t } = useLanguage()

  return (
    <footer className="my-8 w-full">
      <div className="z-10 flex flex-wrap items-center justify-center gap-x-1 gap-y-3 sm:gap-x-2">
        {showBlog && (
          <>
            <Link
              href={blogIndexHref(language)}
              className="text-sm font-medium"
            >
              {t('header.blog')}
            </Link>
            <div className="bg-primary mx-2 h-[30px] w-[0.5px] rotate-[20deg]" />
          </>
        )}
        <Link href="/privacy" className="text-sm font-medium">
          {t('footer.privacy')}
        </Link>
        <span className="text-muted-foreground px-1 text-sm">·</span>
        <Link href="/terms" className="text-sm font-medium">
          {t('footer.terms')}
        </Link>
        <div className="bg-primary mx-2 h-[30px] w-[0.5px] rotate-[20deg]" />
        <Link
          href="https://github.com/LEstebanR/lesteban"
          aria-label="Github project"
        >
          <GithubIcon className="h-6 w-6" />
        </Link>
        <div className="bg-primary mx-2 h-[30px] w-[0.5px] rotate-[20deg]"></div>
        <div className="flex items-center gap-x-1 text-xs sm:text-base">
          <span className="text-muted-foreground">{t('footer.madeWith')}</span>
          <Heart className="h-4 w-4 text-red-500" />
          <span className="text-muted-foreground">{t('footer.by')}</span>
          <Link
            href="https://lesteban.dev"
            target="_blank"
            rel="noopener noreferrer"
          >
            LEstebanR
          </Link>
        </div>
      </div>
    </footer>
  )
}
