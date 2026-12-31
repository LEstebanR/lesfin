// Colombian labor constants, one entry per year. Add the new year when the
// government decrees it (usually in late December): the current year is
// picked from the date in Bogotá at request time, so it switches at midnight
// on January 1 without a deploy.
export type ColombiaLaborConstants = {
  year: number
  // Salario mínimo mensual legal vigente.
  smmlv: number
  // Auxilio de transporte, paid to workers earning up to 2 SMMLV.
  transportAllowance: number
  sources: { smmlv: string; transportAllowance: string }
}

export const COLOMBIA_LABOR_CONSTANTS = {
  2026: {
    year: 2026,
    smmlv: 1_750_905,
    transportAllowance: 249_095,
    sources: {
      smmlv:
        'Decreto 1469 de 2025 del Ministerio del Trabajo (ratificado de forma transitoria por el Decreto 0159 de 2026)',
      transportAllowance: 'Decreto 1470 de 2025 del Ministerio del Trabajo',
    },
  },
  2027: {
    year: 2027,
    smmlv: 1_927_746,
    transportAllowance: 294_254,
    sources: {
      smmlv: 'Decreto 1985 del 23 de diciembre de 2026',
      transportAllowance: 'Decreto 1986 del 23 de diciembre de 2026',
    },
  },
} as const satisfies Record<number, ColombiaLaborConstants>

const BOGOTA_TIME_ZONE = 'America/Bogota'
// Colombia has no daylight saving time: Bogotá is always UTC−5.
const BOGOTA_UTC_OFFSET_HOURS = 5

export function bogotaYear(date: Date): number {
  return Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: BOGOTA_TIME_ZONE,
      year: 'numeric',
    }).format(date)
  )
}

export function startOfBogotaYear(year: number): Date {
  return new Date(Date.UTC(year, 0, 1, BOGOTA_UTC_OFFSET_HOURS))
}

const YEARS = Object.keys(COLOMBIA_LABOR_CONSTANTS)
  .map(Number)
  .sort((a, b) => a - b)

// The constants in force on `date` in Bogotá. A year that hasn't been decreed
// yet falls back to the latest one known, which the page shows by its year.
export function colombiaLaborConstantsAt(
  date: Date = new Date()
): ColombiaLaborConstants {
  const year = bogotaYear(date)
  const known = YEARS.filter((y) => y <= year)
  const pick = known.length > 0 ? known[known.length - 1] : YEARS[0]
  return COLOMBIA_LABOR_CONSTANTS[pick as keyof typeof COLOMBIA_LABOR_CONSTANTS]
}
