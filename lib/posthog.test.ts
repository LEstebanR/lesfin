import { describe, expect, it } from 'bun:test'
import type { CaptureResult } from 'posthog-js'

import {
  NEW_USER_CALLBACK_URL,
  dropBrowserExtensionErrors,
  isPlanUpgrade,
  resolvePostHogConfig,
} from './posthog'

const env = {
  key: 'phc_test',
  host: 'https://us.i.posthog.com',
  vercelEnv: 'production',
}

function exception(filename: string): CaptureResult {
  return {
    uuid: 'id',
    event: '$exception',
    properties: {
      $exception_list: [
        {
          type: 'TypeError',
          value: 'boom',
          stacktrace: { frames: [{ filename, lineno: 1 }] },
        },
      ],
    },
  } as CaptureResult
}

describe('resolvePostHogConfig', () => {
  it('enables PostHog on production with both vars', () => {
    expect(resolvePostHogConfig(env)).toEqual({
      key: 'phc_test',
      host: 'https://us.i.posthog.com',
    })
  })

  it('stays off on previews and local dev', () => {
    expect(resolvePostHogConfig({ ...env, vercelEnv: 'preview' })).toBeNull()
    expect(resolvePostHogConfig({ ...env, vercelEnv: '' })).toBeNull()
    expect(resolvePostHogConfig({ ...env, vercelEnv: undefined })).toBeNull()
  })

  it('stays off when a var is missing or empty', () => {
    expect(resolvePostHogConfig({ ...env, key: '' })).toBeNull()
    expect(resolvePostHogConfig({ ...env, host: undefined })).toBeNull()
  })
})

describe('dropBrowserExtensionErrors', () => {
  it('drops exceptions thrown from extension scripts', () => {
    for (const url of [
      'chrome-extension://abc/content.js',
      'moz-extension://abc/content.js',
      'safari-web-extension://abc/content.js',
      'webkit-masked-url://hidden/',
    ]) {
      expect(dropBrowserExtensionErrors(exception(url))).toBeNull()
    }
  })

  it('keeps exceptions from our own code', () => {
    const event = exception('https://www.lesfin.app/_next/static/chunks/a.js')
    expect(dropBrowserExtensionErrors(event)).toBe(event)
  })

  it('keeps non-exception events', () => {
    const event = {
      uuid: 'id',
      event: '$pageview',
      properties: { $current_url: 'chrome-extension://abc' },
    } as CaptureResult
    expect(dropBrowserExtensionErrors(event)).toBe(event)
  })
})

describe('NEW_USER_CALLBACK_URL', () => {
  // better-auth rejects relative callback URLs outside this pattern.
  it('passes better-auth relative callback validation', () => {
    expect(NEW_USER_CALLBACK_URL).toMatch(
      /^\/(?!\/|\\|%2f|%5c)[\w\-.+/@]*(?:\?[\w\-.+/=&%@]*)?$/
    )
  })

  it('keeps overview as the first param so the dashboard picks its view', () => {
    const params = new URL(NEW_USER_CALLBACK_URL, 'https://x').searchParams
    expect(Array.from(params.keys())[0]).toBe('overview')
  })
})

describe('isPlanUpgrade', () => {
  it('counts a confirmed move from Free to Pro', () => {
    expect(isPlanUpgrade('FREE', 'PRO')).toBe(true)
  })

  it('needs a remembered Free plan as baseline', () => {
    expect(isPlanUpgrade(null, 'PRO')).toBe(false)
    expect(isPlanUpgrade('PRO', 'PRO')).toBe(false)
  })

  it('ignores staying on Free or downgrading', () => {
    expect(isPlanUpgrade('FREE', 'FREE')).toBe(false)
    expect(isPlanUpgrade('PRO', 'FREE')).toBe(false)
    expect(isPlanUpgrade('FREE', undefined)).toBe(false)
  })
})
