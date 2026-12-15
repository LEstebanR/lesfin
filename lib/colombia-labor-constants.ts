// Colombian labor constants, one entry per year. Add the new year when the
// government decrees it (usually in late December) and point CURRENT at it;
// the calculator page shows the year so a stale value is visible.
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
} as const satisfies Record<number, ColombiaLaborConstants>

export const CURRENT_COLOMBIA_LABOR_CONSTANTS: ColombiaLaborConstants =
  COLOMBIA_LABOR_CONSTANTS[2026]
