import { describe, expect, it } from 'bun:test'
import { NextRequest } from 'next/server'

import {
  ATTRIBUTION_COOKIE,
  attributionCookieValue,
  attributionFromCookieHeader,
} from './lib/attribution'
import { middleware } from './middleware'

const SESSION_COOKIE = 'better-auth.session_token=token.signature'
const STORED_ATTRIBUTION = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(
  attributionCookieValue('?utm_source=tw', '/', undefined)!
)}`

function run(path: string, cookies: string[] = []) {
  const headers = new Headers()
  if (cookies.length > 0) headers.set('cookie', cookies.join('; '))
  return middleware(
    new NextRequest(`https://www.lesfin.app${path}`, { headers })
  )
}

function attributionSetCookie(response: Response) {
  return response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith(`${ATTRIBUTION_COOKIE}=`))
}

describe('middleware attribution cookie', () => {
  it('stores the first touch when a visitor without a session lands with UTMs', () => {
    const setCookie = attributionSetCookie(
      run('/?utm_source=tw&utm_campaign=x')
    )

    expect(setCookie).toBeDefined()
    const touch = attributionFromCookieHeader(setCookie!.split(';')[0])
    expect(touch?.utmSource).toBe('tw')
    expect(touch?.utmCampaign).toBe('x')
  })

  it('expires the cookie once the request carries a session', () => {
    const setCookie = attributionSetCookie(
      run('/dashboard', [SESSION_COOKIE, STORED_ATTRIBUTION])
    )

    expect(setCookie).toBeDefined()
    expect(setCookie).toMatch(/Expires=Thu, 01 Jan 1970|Max-Age=0/)
  })

  it('leaves the cookie alone on the OAuth callback, which still has no session', () => {
    const response = run('/api/auth/callback/google?code=abc&state=xyz', [
      STORED_ATTRIBUTION,
    ])

    expect(attributionSetCookie(response)).toBeUndefined()
  })
})
