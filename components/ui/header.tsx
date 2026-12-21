'use client'

import { useLanguage } from '@/components/language-provider'
import { CtaLink } from '@/components/marketing/cta-link'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LanguageToggle } from '@/components/ui/language-toggle'
import { Logo } from '@/components/ui/logo'
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import { resetUser } from '@/lib/analytics'
import { authClient } from '@/lib/auth-client'
import { homeHref, pricingHref } from '@/lib/locale-routes'
import { AvatarFallback } from '@radix-ui/react-avatar'
import { LogIn, LogOut, MenuIcon, UserPlus } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

import { Avatar, AvatarImage } from './avatar'

type HeaderUser = {
  name: string
  email: string
  image?: string | null
}

function DashboardHeaderContent({ user }: { user?: HeaderUser | null }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentView = Array.from(searchParams.entries())[0]?.[0]
  const { t } = useLanguage()
  const { state, isMobile } = useSidebar()

  const handleLogout = async () => {
    await authClient.signOut()
    resetUser()
    router.push('/')
  }

  const viewTitleKey = currentView?.replace(/-([a-z])/g, (_, c) =>
    c.toUpperCase()
  )
  const viewTitle = viewTitleKey
    ? (t(`nav.${viewTitleKey}`) ?? viewTitleKey)
    : t('nav.accounts')

  const sidebarOffset =
    !isMobile && state === 'expanded' ? 'var(--sidebar-width)' : '0px'

  return (
    <header
      className="bg-background/90 fixed top-0 right-0 z-50 flex h-16 items-center justify-between border-b px-5 backdrop-blur transition-[left] duration-200 ease-linear"
      style={{ left: sidebarOffset }}
    >
      <div className="flex items-center gap-4">
        <SidebarTrigger />
      </div>
      <h2 className="truncate text-xs font-black tracking-[0.18em] uppercase">
        {viewTitle}
      </h2>
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Avatar className="cursor-pointer">
              <AvatarImage src={user?.image ?? ''} alt={user?.name} />
              <AvatarFallback>
                {user?.name?.charAt(0).toUpperCase() ?? ''}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="mt-2 rounded-t-none">
            <DropdownMenuLabel className="text-bold py-0">
              {user?.name}
            </DropdownMenuLabel>
            <DropdownMenuLabel className="text-muted-foreground py-0">
              {user?.email}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="flex items-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              {t('header.logout')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

function isLandingPath(path?: string) {
  return path === '/' || path === '/es'
}

function LandingHeaderContent() {
  const { language, t } = useLanguage()

  return (
    <header className="bg-background sticky top-0 z-50 flex h-14 w-full items-center justify-between border-b px-4">
      <div className="gap-4w-full mx-auto flex w-full border-spacing-7 items-center justify-between md:w-8/12">
        <Link className="cursor-pointer" href={homeHref(language)}>
          <Logo />
        </Link>
        <div className="hidden items-center gap-4 md:flex">
          <CtaLink
            href={pricingHref(language)}
            cta="header-pricing"
            className="text-muted-foreground hover:text-foreground text-sm font-medium"
          >
            {t('header.pricing')}
          </CtaLink>
          <LanguageToggle />
          <Button asChild variant="outline">
            <CtaLink href="/login" cta="header-login">
              {t('header.login')}
            </CtaLink>
          </Button>
          <Button asChild>
            <CtaLink href="/signup" cta="header-signup">
              {t('header.signup')}
            </CtaLink>
          </Button>
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <LanguageToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <MenuIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="mt-3 w-[calc(100vw-2rem)] rounded-t-none"
            >
              <CtaLink
                href={pricingHref(language)}
                cta="header-menu-pricing"
                className="flex items-center gap-2"
              >
                <DropdownMenuItem>{t('header.pricing')}</DropdownMenuItem>
              </CtaLink>
              <CtaLink
                href="/login"
                cta="header-menu-login"
                className="flex items-center gap-2"
              >
                <DropdownMenuItem>
                  <LogIn className="h-4 w-4" />
                  {t('header.login')}
                </DropdownMenuItem>
              </CtaLink>
              <CtaLink
                href="/signup"
                cta="header-menu-signup"
                className="flex items-center gap-2"
              >
                <DropdownMenuItem>
                  <UserPlus className="h-4 w-4" />
                  {t('header.signup')}
                </DropdownMenuItem>
              </CtaLink>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

export function Header(props: { user?: HeaderUser | null; path?: string }) {
  return (
    <Suspense fallback={<div className="h-14 w-full border-b" />}>
      {isLandingPath(props.path) ? (
        <LandingHeaderContent />
      ) : (
        <DashboardHeaderContent user={props.user} />
      )}
    </Suspense>
  )
}
