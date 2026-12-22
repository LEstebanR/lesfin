import { describe, expect, it } from 'bun:test'

import {
  type FieldState,
  SALARY_AMBIGUOUS_FORMAT_ERROR,
  SALARY_EMPTY_ERROR,
  SALARY_INVALID_CHARACTERS_ERROR,
  SALARY_TOO_LONG_ERROR,
  SALARY_ZERO_ERROR,
  daysFieldBlur,
  daysFieldChange,
  daysRangeError,
  groupThousands,
  initialFieldState,
  salaryFieldBlur,
  salaryFieldChange,
} from './calculator-fields'

function type(
  start: FieldState,
  keys: string,
  change: (prev: FieldState, text: string) => FieldState
): FieldState[] {
  const states: FieldState[] = []
  let state = start
  for (const key of keys) {
    state = change(state, state.text + key)
    states.push(state)
  }
  return states
}

const empty = initialFieldState(1_750_905, '')

describe('salary field', () => {
  it('stays valid at every keystroke when typed digit by digit', () => {
    const states = type(empty, '2500000', salaryFieldChange)
    expect(states.map((s) => s.text)).toEqual([
      '2',
      '25',
      '250',
      '2500',
      '25000',
      '250000',
      '2500000',
    ])
    expect(states.every((s) => s.error === null && !s.pending)).toBe(true)
    const last = states.at(-1)!
    expect(last.value).toBe(2_500_000)
    expect(salaryFieldBlur(last)).toEqual({
      text: '2.500.000',
      value: 2_500_000,
      error: null,
      pending: false,
    })
  })

  it('accepts thousands separators typed by hand', () => {
    const states = type(empty, '2.500.000', salaryFieldChange)
    expect(states.every((s) => s.error === null)).toBe(true)
    expect(states.at(-1)).toMatchObject({ value: 2_500_000, pending: false })
  })

  it('keeps the last value while an edit leaves separators out of place', () => {
    const start = initialFieldState(1_750_905, '1.750.905')
    const edited = salaryFieldChange(start, '1.750.95')
    expect(edited).toEqual({
      text: '1.750.95',
      value: 1_750_905,
      error: null,
      pending: true,
    })
    expect(salaryFieldBlur(edited)).toEqual({
      text: '1.750.95',
      value: 1_750_905,
      error: SALARY_AMBIGUOUS_FORMAT_ERROR,
      pending: false,
    })
  })

  it('settles plain digits and well-placed thousands separators on blur', () => {
    for (const text of ['2500000', '2.500.000', ' 2.500.000 ', '2 500 000']) {
      expect(salaryFieldBlur(salaryFieldChange(empty, text))).toEqual({
        text: '2.500.000',
        value: 2_500_000,
        error: null,
        pending: false,
      })
    }
    expect(salaryFieldBlur(salaryFieldChange(empty, '0002500000'))).toEqual({
      text: '2.500.000',
      value: 2_500_000,
      error: null,
      pending: false,
    })
  })

  it('flags a dot that could be a decimal point instead of dropping it', () => {
    const start = initialFieldState(1_750_905, '1.750.905')
    for (const text of [
      '2500000.50',
      '2.500.000.50',
      '1.50',
      '2500.5',
      '1750.905',
      '2.5000.000',
      '25.00.000',
      '.2500000',
      '2500000.',
      '2..500.000',
      '0001.500',
      '0002.500.000',
      '2 50.000',
      '25 0.000',
      '0.500',
      '00.250.000',
      '000.500.000',
    ]) {
      const changed = salaryFieldChange(start, text)
      expect(changed).toMatchObject({ value: 1_750_905, pending: true })
      expect(salaryFieldBlur(changed)).toEqual({
        text,
        value: 1_750_905,
        error: SALARY_AMBIGUOUS_FORMAT_ERROR,
        pending: false,
      })
    }
  })

  it('rejects a sign, a comma or a letter immediately and keeps the value', () => {
    for (const text of ['-2000000', '+2000000', '2.000.000,50', '2,5', 'abc']) {
      const state = salaryFieldChange(empty, text)
      expect(state).toEqual({
        text,
        value: empty.value,
        error: SALARY_INVALID_CHARACTERS_ERROR,
        pending: false,
      })
      expect(salaryFieldBlur(state)).toBe(state)
    }
  })

  it('asks for a salary when left empty or at zero', () => {
    const cleared = salaryFieldChange(empty, '')
    expect(cleared.pending).toBe(true)
    expect(salaryFieldBlur(cleared).error).toBe(SALARY_EMPTY_ERROR)
    expect(salaryFieldBlur(salaryFieldChange(empty, '0')).error).toBe(
      SALARY_ZERO_ERROR
    )
  })

  it('rejects an amount with too many digits', () => {
    const state = salaryFieldChange(empty, '1234567890123')
    expect(salaryFieldBlur(state)).toMatchObject({
      value: empty.value,
      error: SALARY_TOO_LONG_ERROR,
    })
  })

  it('groups thousands with dots, including four-digit amounts', () => {
    expect(groupThousands(2_500)).toBe('2.500')
    expect(groupThousands(1_750_905)).toBe('1.750.905')
    expect(groupThousands(999)).toBe('999')
  })
})

describe('days field', () => {
  const start = initialFieldState(180, '')

  it('stays valid while typed digit by digit', () => {
    const states = type(start, '120', (prev, text) =>
      daysFieldChange(prev, text, 180)
    )
    expect(states.map((s) => s.value)).toEqual([1, 12, 120])
    expect(states.every((s) => s.error === null && !s.pending)).toBe(true)
  })

  it('flags a number above the period on blur and keeps the value', () => {
    const over = daysFieldChange(initialFieldState(90, '90'), '200', 180)
    expect(over).toMatchObject({ value: 90, pending: true, error: null })
    expect(daysFieldBlur(over, 180)).toMatchObject({
      value: 90,
      error: daysRangeError(180),
    })
  })

  it('rejects a sign or decimals immediately', () => {
    for (const text of ['-5', '4.5', '4,5']) {
      expect(daysFieldChange(start, text, 180).error).toBe(daysRangeError(180))
    }
  })
})
