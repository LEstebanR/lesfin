import { parseDays, parsePesos } from './prima-cesantias'

// State of a numeric text field while the visitor types. `value` is the last
// amount the text unambiguously stood for; it never comes from a coerced
// entry. `pending` means the text doesn't map to an amount yet (empty, or
// thousands separators out of place mid-edit), so the result shouldn't be
// trusted until blur settles it.
export type FieldState = {
  text: string
  value: number
  error: string | null
  pending: boolean
}

export const SALARY_INVALID_CHARACTERS_ERROR =
  'Escribe solo números, sin signos ni decimales. Puedes usar puntos para los miles.'
export const SALARY_EMPTY_ERROR = 'Escribe tu salario.'
export const SALARY_ZERO_ERROR = 'Escribe un salario mayor que cero.'
export const SALARY_TOO_LONG_ERROR = 'Ese valor es demasiado grande.'
export const SALARY_AMBIGUOUS_FORMAT_ERROR =
  'Escribe el salario sin decimales. Si usas puntos, solo para los miles (por ejemplo, 2.500.000).'

const MAX_SALARY_DIGITS = 12

export function daysRangeError(max: number): string {
  return `Escribe un número entero entre 0 y ${max}.`
}

export function groupThousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function initialFieldState(value: number, text: string): FieldState {
  return { text, value, error: null, pending: false }
}

// Typing never reformats the text, so entering 2500000 digit by digit stays
// valid at every keystroke. A sign, comma or letter is rejected at once.
export function salaryFieldChange(prev: FieldState, text: string): FieldState {
  if (/[^\d.\s]/.test(text)) {
    return {
      text,
      value: prev.value,
      error: SALARY_INVALID_CHARACTERS_ERROR,
      pending: false,
    }
  }
  const value = parsePesos(text)
  if (value !== null && value > 0) {
    return { text, value, error: null, pending: false }
  }
  return { text, value: prev.value, error: null, pending: true }
}

// On blur the text must be an unambiguous amount: plain digits or dots
// grouping thousands. A dot anywhere else (2500000.50, 1.50, 1.750.95) could
// be a decimal point, so it's flagged instead of silently dropped, which
// would multiply the salary. Valid amounts are regrouped so the visitor sees
// the exact amount used.
export function salaryFieldBlur(prev: FieldState): FieldState {
  if (prev.error) return prev
  // Spaces are only dropped from plain digits: with dots they could hide a
  // misplaced separator (2 50.000 is not 250.000).
  const trimmed = prev.text.trim()
  const compact = trimmed.includes('.') ? trimmed : trimmed.replace(/\s/g, '')
  const digits = compact.replace(/[.\s]/g, '')
  const fail = (error: string): FieldState => ({
    ...prev,
    error,
    pending: false,
  })
  if (!digits) return fail(SALARY_EMPTY_ERROR)
  if (digits.replace(/^0+/, '').length > MAX_SALARY_DIGITS) {
    return fail(SALARY_TOO_LONG_ERROR)
  }
  // Leading zeros are only dropped from plain digits: with dots, the first
  // group must already be 1-3 digits (0001.500 is not 1.500).
  const value = parsePesos(
    compact.includes('.') ? compact : compact.replace(/^0+(?=\d)/, '')
  )
  if (value === null) return fail(SALARY_AMBIGUOUS_FORMAT_ERROR)
  if (value === 0) return fail(SALARY_ZERO_ERROR)
  return { text: groupThousands(value), value, error: null, pending: false }
}

export function daysFieldChange(
  prev: FieldState,
  text: string,
  max: number
): FieldState {
  if (/[^\d\s]/.test(text)) {
    return {
      text,
      value: prev.value,
      error: daysRangeError(max),
      pending: false,
    }
  }
  const value = parseDays(text, max)
  if (value !== null) return { text, value, error: null, pending: false }
  return { text, value: prev.value, error: null, pending: true }
}

export function daysFieldBlur(prev: FieldState, max: number): FieldState {
  if (prev.error) return prev
  const value = parseDays(prev.text, max)
  if (value === null) {
    return { ...prev, error: daysRangeError(max), pending: false }
  }
  return { text: String(value), value, error: null, pending: false }
}
