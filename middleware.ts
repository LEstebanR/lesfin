import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_COOKIE_MAX_AGE,
  attributionCookieValue,
} from '@/lib/attribution'
import { htmlLangForPath, isAuthenticatedEntry } from '@/lib/locale-routes'
import { getSessionCookie } from 'better-auth/cookies'
import { type NextRequest, NextResponse } from 'next/server'

function isDashboard(pathname: string) {
  return pathname === '/dashboard' || pathname.startsWith('/dashboard/')
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const sessionCookie = getSessionCookie(request)

  // Only the app is private. Unknown URLs must fall through so Next can
  // return a real 404, and metadata routes (robots, sitemap, manifest,
  // social images) must be served without a session.
  if (!sessionCookie && isDashboard(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (sessionCookie && isAuthenticatedEntry(pathname)) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-html-lang', htmlLangForPath(pathname))

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  })

  if (!sessionCookie) {
    rememberAttribution(request, response)
  } else if (request.cookies.has(ATTRIBUTION_COOKIE)) {
    // Saved with the account at signup (or not needed for an existing one).
    // Clearing it stops the next account created on this device from
    // inheriting it.
    response.cookies.delete(ATTRIBUTION_COOKIE)
  }

  return response
}

function rememberAttribution(request: NextRequest, response: NextResponse) {
  const value = attributionCookieValue(
    request.nextUrl.search,
    request.nextUrl.pathname,
    request.cookies.get(ATTRIBUTION_COOKIE)?.value
  )
  if (!value) return

  response.cookies.set(ATTRIBUTION_COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ATTRIBUTION_COOKIE_MAX_AGE,
  })
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|opengraph-image|twitter-image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|xml|txt)$).*)',
  ],
}
