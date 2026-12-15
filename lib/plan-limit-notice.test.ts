import { describe, expect, it } from 'bun:test'

import { type PlanLimitResource, planLimitNotice } from './plan-limit-notice'
import { FREE_LIMITS } from './plan-limits-shared'
import { type Language, translations } from './translations'

function translator(language: Language) {
  return (key: string, vars?: Record<string, string | number>) => {
    const value = key
      .split('.')
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown>)?.[part],
        translations[language]
      )
    if (typeof value !== 'string') throw new Error(`Missing key ${key}`)
    return Object.entries(vars ?? {}).reduce(
      (text, [name, v]) => text.replace(`{${name}}`, String(v)),
      value
    )
  }
}

const RESOURCES: [PlanLimitResource, number][] = [
  ['accounts', FREE_LIMITS.accounts],
  ['debts', FREE_LIMITS.debts],
  ['subscriptions', FREE_LIMITS.subscriptions],
  ['transactions', FREE_LIMITS.transactionsPerMonth],
]

describe('planLimitNotice', () => {
  it.each(RESOURCES)(
    'builds the %s message from FREE_LIMITS in both languages',
    (resource, limit) => {
      for (const language of ['en', 'es'] as const) {
        const { message } = planLimitNotice(resource, translator(language))
        expect(message).toContain(String(limit))
        expect(message).not.toContain('{limit}')
      }
    }
  )

  it('links the action to the plan view', () => {
    expect(planLimitNotice('debts', translator('es')).action).toEqual({
      label: 'Ver Pro',
      href: '/dashboard?plan',
    })
    expect(planLimitNotice('debts', translator('en')).action.label).toBe(
      'See Pro'
    )
  })

  it('reports only the resource kind', () => {
    for (const [resource] of RESOURCES) {
      expect(planLimitNotice(resource, translator('en')).event).toEqual({
        name: 'plan_limit_reached',
        properties: { resource },
      })
    }
  })

  it('reads the limit from FREE_LIMITS', () => {
    expect(planLimitNotice('transactions', translator('en')).message).toBe(
      `Free plan is limited to ${FREE_LIMITS.transactionsPerMonth} transactions per month. Upgrade to Pro for unlimited transactions.`
    )
  })
})
