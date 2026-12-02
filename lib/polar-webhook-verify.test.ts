import { describe, expect, it } from 'bun:test'
import { Webhook } from 'standardwebhooks'

import {
  PolarSignatureError,
  isHandledPolarEvent,
  verifyPolarWebhook,
} from './polar-webhook-verify'

const BODY = JSON.stringify({ type: 'order.paid', data: { id: 'ord_1' } })
// A Standard Webhooks secret: `whsec_` + base64 of the key bytes.
const SECRET = `whsec_${Buffer.from('k'.repeat(32)).toString('base64')}`

function sign(key: string, body = BODY) {
  const id = 'msg_1'
  const timestamp = new Date()
  return {
    'webhook-id': id,
    'webhook-timestamp': Math.floor(timestamp.getTime() / 1000).toString(),
    'webhook-signature': new Webhook(key).sign(id, timestamp, body),
  }
}

describe('verifyPolarWebhook', () => {
  it("accepts Polar's original scheme (UTF-8 bytes of the full secret)", () => {
    const original = Buffer.from(SECRET, 'utf-8').toString('base64')
    expect(verifyPolarWebhook(BODY, sign(original), SECRET).type).toBe(
      'order.paid'
    )
  })

  it('accepts Standard Webhooks signatures', () => {
    expect(verifyPolarWebhook(BODY, sign(SECRET), SECRET).type).toBe(
      'order.paid'
    )
  })

  it('accepts the original scheme with a secret without the whsec_ prefix', () => {
    const secret = 'legacy-secret'
    const key = Buffer.from(secret, 'utf-8').toString('base64')
    expect(verifyPolarWebhook(BODY, sign(key), secret).type).toBe('order.paid')
  })

  it('rejects a signature made with another secret', () => {
    const other = `whsec_${Buffer.from('x'.repeat(32)).toString('base64')}`
    expect(() => verifyPolarWebhook(BODY, sign(other), SECRET)).toThrow(
      PolarSignatureError
    )
  })

  it('rejects a tampered body', () => {
    const headers = sign(SECRET)
    expect(() =>
      verifyPolarWebhook(BODY.replace('ord_1', 'ord_2'), headers, SECRET)
    ).toThrow(PolarSignatureError)
  })
})

describe('isHandledPolarEvent', () => {
  it('only handles the billing events', () => {
    expect(isHandledPolarEvent('subscription.revoked')).toBe(true)
    expect(isHandledPolarEvent('order.refunded')).toBe(true)
    expect(isHandledPolarEvent('customer.state_changed')).toBe(true)
    expect(isHandledPolarEvent('order.paid')).toBe(false)
    expect(isHandledPolarEvent('subscription.cycled')).toBe(false)
    expect(isHandledPolarEvent('toString')).toBe(false)
  })
})
