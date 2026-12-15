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

// The transport allowance is part of the base for prima and cesantías for
// anyone who is entitled to it (up to 2 SMMLV, inclusive).
export function receivesTransportAllowance(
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

  const includesTransportAllowance = receivesTransportAllowance(
    salary,
    constants
  )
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
