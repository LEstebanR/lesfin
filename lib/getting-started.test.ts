import { describe, expect, it } from 'bun:test'

import {
  type GettingStartedProgress,
  getGettingStartedProgress,
  newlyCompletedSteps,
  shouldOfferFirstMovement,
  shouldShowGettingStarted,
} from './getting-started'

const counts = {
  accountCount: 0,
  transactionCount: 0,
  transferCount: 0,
  plannedExpenseCount: 0,
  budgetedCategoryCount: 0,
}

const progress = (
  overrides: Partial<GettingStartedProgress> = {}
): GettingStartedProgress => ({
  account: false,
  movement: false,
  budget: false,
  ...overrides,
})

describe('getGettingStartedProgress', () => {
  it('marks nothing done for a brand-new user', () => {
    expect(getGettingStartedProgress(counts)).toEqual(progress())
  })

  it('marks the account step once there is an account', () => {
    expect(
      getGettingStartedProgress({ ...counts, accountCount: 1 })
    ).toMatchObject({ account: true, movement: false })
  })

  it('counts either a transaction or a transfer as the first movement', () => {
    expect(
      getGettingStartedProgress({ ...counts, transactionCount: 1 }).movement
    ).toBe(true)
    expect(
      getGettingStartedProgress({ ...counts, transferCount: 1 }).movement
    ).toBe(true)
  })

  it('counts either a planned expense or a category budget as the budget step', () => {
    expect(
      getGettingStartedProgress({ ...counts, plannedExpenseCount: 1 }).budget
    ).toBe(true)
    expect(
      getGettingStartedProgress({ ...counts, budgetedCategoryCount: 2 }).budget
    ).toBe(true)
  })
})

describe('shouldShowGettingStarted', () => {
  it('shows to users without accounts or movements', () => {
    expect(shouldShowGettingStarted(progress(), false)).toBe(true)
  })

  it('keeps showing after the first account until the first movement', () => {
    expect(shouldShowGettingStarted(progress({ account: true }), false)).toBe(
      true
    )
    expect(
      shouldShowGettingStarted(progress({ account: true, budget: true }), false)
    ).toBe(true)
  })

  it('hides for anyone who already has movements', () => {
    expect(
      shouldShowGettingStarted(
        progress({ account: true, movement: true }),
        false
      )
    ).toBe(false)
  })

  it('hides once dismissed', () => {
    expect(shouldShowGettingStarted(progress(), true)).toBe(false)
  })
})

describe('newlyCompletedSteps', () => {
  it('reports nothing on the first observation, so existing progress is not re-sent', () => {
    expect(
      newlyCompletedSteps(null, progress({ account: true, budget: true }))
    ).toEqual([])
  })

  it('reports only the steps that just flipped to done', () => {
    expect(
      newlyCompletedSteps(
        progress({ account: true }),
        progress({ account: true, movement: true, budget: true })
      )
    ).toEqual(['movement', 'budget'])
  })

  it('ignores steps that were undone', () => {
    expect(
      newlyCompletedSteps(progress({ account: true }), progress())
    ).toEqual([])
  })
})

describe('shouldOfferFirstMovement', () => {
  it('offers when the first account appears and nothing was logged', () => {
    expect(
      shouldOfferFirstMovement(progress(), progress({ account: true }))
    ).toBe(true)
  })

  it('does not offer on the first observation', () => {
    expect(shouldOfferFirstMovement(null, progress({ account: true }))).toBe(
      false
    )
  })

  it('does not offer when the account already existed', () => {
    expect(
      shouldOfferFirstMovement(
        progress({ account: true }),
        progress({ account: true, budget: true })
      )
    ).toBe(false)
  })

  it('does not offer when a movement already exists', () => {
    expect(
      shouldOfferFirstMovement(
        progress(),
        progress({ account: true, movement: true })
      )
    ).toBe(false)
  })
})
