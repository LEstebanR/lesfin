import {
  CURRENT_COLOMBIA_LABOR_CONSTANTS,
  type ColombiaLaborConstants,
} from './colombia-labor-constants'

// Colombian labor law uses a 360-day commercial year and 180-day semesters.
export const DAYS_PER_YEAR = 360
export const DAYS_PER_SEMESTER = 180
// Ley 52 de 1975: 12 % a year on the cesantías balance.
export const CESANTIAS_INTEREST_RATE = 0.12

export type PrimaCesantiasInput = {
  monthlySalary: number
  // Days worked in the semester the prima pays for (1–180).
  semesterDays: number
  // Days worked in the year the cesantías cover (1–360).
  yearDays: number
  // Whether the worker actually receives the auxilio de transporte. Earning up
  // to 2 SMMLV isn't enough: e.g. an employer that provides transport doesn't
  // pay it, so it's an explicit choice rather than inferred from the salary.
  receivesTransportAllowance: boolean
}

export type PrimaCesantiasResult = {
  includesTransportAllowance: boolean
  // Monthly salary plus the transport allowance when it applies.
  baseSalary: number
  prima: number
  cesantias: number
  cesantiasInterest: number
}

function clampDays(days: number, max: number): number {
  if (!Number.isFinite(days)) return 0
  return Math.min(Math.max(Math.floor(days), 0), max)
}

// The transport allowance only exists up to 2 SMMLV (inclusive). When it's
// paid, it's part of the base for prima and cesantías.
export function isEligibleForTransportAllowance(
  monthlySalary: number,
  constants: ColombiaLaborConstants = CURRENT_COLOMBIA_LABOR_CONSTANTS
): boolean {
  return monthlySalary > 0 && monthlySalary <= 2 * constants.smmlv
}

// Assumes a fixed monthly salary that isn't salario integral (which has no
// prima or cesantías). Amounts are rounded to the nearest peso; the interest
// is computed on the unrounded cesantías.
export function calculatePrimaCesantias(
  input: PrimaCesantiasInput,
  constants: ColombiaLaborConstants = CURRENT_COLOMBIA_LABOR_CONSTANTS
): PrimaCesantiasResult {
  const salary =
    Number.isFinite(input.monthlySalary) && input.monthlySalary > 0
      ? input.monthlySalary
      : 0
  const semesterDays = clampDays(input.semesterDays, DAYS_PER_SEMESTER)
  const yearDays = clampDays(input.yearDays, DAYS_PER_YEAR)

  const includesTransportAllowance =
    input.receivesTransportAllowance &&
    isEligibleForTransportAllowance(salary, constants)
  const baseSalary =
    salary + (includesTransportAllowance ? constants.transportAllowance : 0)

  const prima = (baseSalary * semesterDays) / DAYS_PER_YEAR
  const cesantias = (baseSalary * yearDays) / DAYS_PER_YEAR
  const cesantiasInterest =
    (cesantias * yearDays * CESANTIAS_INTEREST_RATE) / DAYS_PER_YEAR

  return {
    includesTransportAllowance,
    baseSalary,
    prima: Math.round(prima),
    cesantias: Math.round(cesantias),
    cesantiasInterest: Math.round(cesantiasInterest),
  }
}

const MAX_SALARY_DIGITS = 12

// Whole pesos, written plain (2500000) or with es-CO thousands separators
// (2.500.000). Anything else, including a sign or decimals, is rejected
// instead of being coerced into a different amount.
export function parsePesos(text: string): number | null {
  const trimmed = text.trim()
  // A dotted first group can't start with zero: 0.500 reads as a decimal.
  if (!/^(?:\d+|[1-9]\d{0,2}(?:\.\d{3})+)$/.test(trimmed)) return null
  const digits = trimmed.replaceAll('.', '')
  if (digits.length > MAX_SALARY_DIGITS) return null
  return Number(digits)
}

export function parseDays(text: string, max: number): number | null {
  const trimmed = text.trim()
  if (!/^\d{1,3}$/.test(trimmed)) return null
  const days = Number(trimmed)
  return days <= max ? days : null
}
