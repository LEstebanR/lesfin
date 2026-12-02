import { toErrorResponse } from '@/lib/api/http'
import { BusinessRuleError } from '@/lib/errors'
import { describe, expect, it } from 'bun:test'

import { ARCHIVED_ACCOUNT_MESSAGE, throwIfRefused } from './domain'

describe('throwIfRefused', () => {
  it('does nothing when the lifecycle action succeeded', () => {
    expect(() => throwIfRefused({ ok: true })).not.toThrow()
  })

  it('turns a refusal into a 422 with a user-facing message', async () => {
    let error: unknown
    try {
      throwIfRefused({ ok: false, error: 'has_history' })
    } catch (e) {
      error = e
    }
    expect(error).toBeInstanceOf(BusinessRuleError)

    const response = toErrorResponse(error)
    expect(response.status).toBe(422)
    const body = await response.json()
    expect(body.error.code).toBe('BUSINESS_RULE')
    expect(body.error.message).toContain('Archive it instead')
  })
})

describe('archived account refusal', () => {
  it('is exposed as a business rule, not an internal error', () => {
    const response = toErrorResponse(
      new BusinessRuleError(ARCHIVED_ACCOUNT_MESSAGE)
    )
    expect(response.status).toBe(422)
  })
})
