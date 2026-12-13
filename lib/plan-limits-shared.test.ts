import { describe, expect, it } from 'bun:test'

import { BusinessRuleError, PlanLimitError } from './errors'
import { PLAN_LIMIT_REACHED, refusingPlanLimits } from './plan-limits-shared'

describe('refusingPlanLimits', () => {
  it('wraps a successful result', async () => {
    expect(await refusingPlanLimits(async () => 42)).toEqual({
      ok: true,
      data: 42,
    })
  })

  it('turns a plan limit into a typed refusal without its message', async () => {
    const result = await refusingPlanLimits(async () => {
      throw new PlanLimitError('debts', 'Free plan is limited to 2 debts.')
    })
    expect(result).toEqual({
      ok: false,
      code: PLAN_LIMIT_REACHED,
      resource: 'debts',
    })
  })

  it('rethrows any other error', async () => {
    const other = new BusinessRuleError('Category is blocked')
    await expect(
      refusingPlanLimits(async () => {
        throw other
      })
    ).rejects.toBe(other)
  })

  it('keeps PlanLimitError a BusinessRuleError for the REST API', () => {
    expect(new PlanLimitError('accounts', 'x')).toBeInstanceOf(
      BusinessRuleError
    )
  })
})
