import { WebhookCustomerStateChangedPayload$inboundSchema } from '@polar-sh/sdk/models/components/webhookcustomerstatechangedpayload.js'
import { WebhookOrderRefundedPayload$inboundSchema } from '@polar-sh/sdk/models/components/webhookorderrefundedpayload.js'
import { WebhookSubscriptionActivePayload$inboundSchema } from '@polar-sh/sdk/models/components/webhooksubscriptionactivepayload.js'
import { WebhookSubscriptionCanceledPayload$inboundSchema } from '@polar-sh/sdk/models/components/webhooksubscriptioncanceledpayload.js'
import { WebhookSubscriptionCreatedPayload$inboundSchema } from '@polar-sh/sdk/models/components/webhooksubscriptioncreatedpayload.js'
import { WebhookSubscriptionPastDuePayload$inboundSchema } from '@polar-sh/sdk/models/components/webhooksubscriptionpastduepayload.js'
import { WebhookSubscriptionRevokedPayload$inboundSchema } from '@polar-sh/sdk/models/components/webhooksubscriptionrevokedpayload.js'
import { WebhookSubscriptionUncanceledPayload$inboundSchema } from '@polar-sh/sdk/models/components/webhooksubscriptionuncanceledpayload.js'
import { WebhookSubscriptionUpdatedPayload$inboundSchema } from '@polar-sh/sdk/models/components/webhooksubscriptionupdatedpayload.js'
import { Webhook } from 'standardwebhooks'

export class PolarSignatureError extends Error {
  name = 'PolarSignatureError'
}

export type PolarWebhookPayload = { type: string; data?: unknown }

// Polar signs endpoints whose secret was generated before 2026-09-08 with
// the UTF-8 bytes of the full secret, and newer ones with Standard Webhooks
// (the `whsec_` secret as-is). @polar-sh/sdk 0.x only knows the first scheme,
// so both keys are tried, as the 1.x SDK does. The production endpoint uses
// the original scheme; a "Reset Secret" in Polar switches it to the new one.
export function verifyPolarWebhook(
  body: string,
  headers: Record<string, string>,
  secret: string
): PolarWebhookPayload {
  const keys = [Buffer.from(secret, 'utf-8').toString('base64')]
  if (secret.startsWith('whsec_')) keys.push(secret)
  for (const key of keys) {
    try {
      return new Webhook(key).verify(body, headers) as PolarWebhookPayload
    } catch {
      // Try the next scheme.
    }
  }
  throw new PolarSignatureError('Invalid signature')
}

// Only the events the billing webhook applies are parsed. The SDK schemas
// turn Polar's snake_case JSON into the camelCase objects with Date fields
// that lib/polar-webhook.ts expects.
const HANDLED_EVENT_SCHEMAS = {
  'customer.state_changed': WebhookCustomerStateChangedPayload$inboundSchema,
  'order.refunded': WebhookOrderRefundedPayload$inboundSchema,
  'subscription.active': WebhookSubscriptionActivePayload$inboundSchema,
  'subscription.canceled': WebhookSubscriptionCanceledPayload$inboundSchema,
  'subscription.created': WebhookSubscriptionCreatedPayload$inboundSchema,
  'subscription.past_due': WebhookSubscriptionPastDuePayload$inboundSchema,
  'subscription.revoked': WebhookSubscriptionRevokedPayload$inboundSchema,
  'subscription.uncanceled': WebhookSubscriptionUncanceledPayload$inboundSchema,
  'subscription.updated': WebhookSubscriptionUpdatedPayload$inboundSchema,
} as const

export type HandledPolarEventType = keyof typeof HANDLED_EVENT_SCHEMAS

export function isHandledPolarEvent(
  type: string
): type is HandledPolarEventType {
  return Object.hasOwn(HANDLED_EVENT_SCHEMAS, type)
}

export function parseHandledPolarEvent(
  payload: PolarWebhookPayload & { type: HandledPolarEventType }
): { type: HandledPolarEventType; data: unknown } {
  return HANDLED_EVENT_SCHEMAS[payload.type].parse(payload)
}
