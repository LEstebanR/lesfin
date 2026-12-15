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

function stripSeparators(text: string): string {
  return text.replace(/[.\s]/g, '')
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

// On blur, separators are dropped and put back where they belong, so the
// visitor sees the exact amount used (e.g. a half-edited 1.750.95 becomes
// 175.095).
export function salaryFieldBlur(prev: FieldState): FieldState {
  if (prev.error) return prev
  const digits = stripSeparators(prev.text)
  const fail = (error: string): FieldState => ({
    ...prev,
    error,
    pending: false,
  })
  if (!digits) return fail(SALARY_EMPTY_ERROR)
  if (digits.replace(/^0+/, '').length > MAX_SALARY_DIGITS) {
    return fail(SALARY_TOO_LONG_ERROR)
  }
  const value = Number(digits)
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
