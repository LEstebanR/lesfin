'use client'

import { CtaLink } from '@/components/marketing/cta-link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toolCtaHref } from '@/lib/blog-cta'
import type { ColombiaLaborConstants } from '@/lib/colombia-labor-constants'
import {
  DAYS_PER_SEMESTER,
  DAYS_PER_YEAR,
  calculatePrimaCesantias,
} from '@/lib/prima-cesantias'
import { useState } from 'react'

const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '').slice(0, 12)
}

function formatSalaryInput(digits: string): string {
  return digits ? Number(digits).toLocaleString('es-CO') : ''
}

export function PrimaCesantiasCalculator({
  constants,
}: {
  constants: ColombiaLaborConstants
}) {
  const [salary, setSalary] = useState(String(constants.smmlv))
  const [semesterDays, setSemesterDays] = useState(String(DAYS_PER_SEMESTER))
  const [yearDays, setYearDays] = useState(String(DAYS_PER_YEAR))

  const monthlySalary = Number(salary || 0)
  const result = calculatePrimaCesantias(
    {
      monthlySalary,
      semesterDays: Number(semesterDays || 0),
      yearDays: Number(yearDays || 0),
    },
    constants
  )
  const belowMinimum = monthlySalary > 0 && monthlySalary < constants.smmlv

  return (
    <div className="bg-card shadow-soft rounded-3xl p-6 sm:p-8">
      <form
        className="grid gap-5 sm:grid-cols-3"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="grid gap-2 sm:col-span-3">
          <Label htmlFor="salary">Salario mensual (COP)</Label>
          <div className="relative">
            <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm">
              $
            </span>
            <Input
              id="salary"
              inputMode="numeric"
              autoComplete="off"
              className="pl-7"
              value={formatSalaryInput(salary)}
              onChange={(event) => setSalary(digitsOnly(event.target.value))}
              aria-describedby="salary-hint"
            />
          </div>
          <p id="salary-hint" className="text-muted-foreground text-xs">
            Salario básico, sin el auxilio de transporte: si te corresponde, lo
            sumamos nosotros.
          </p>
        </div>

        <div className="grid gap-5 sm:col-span-3 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="semester-days">
              Días trabajados en el semestre
            </Label>
            <Input
              id="semester-days"
              type="number"
              inputMode="numeric"
              min={0}
              max={DAYS_PER_SEMESTER}
              value={semesterDays}
              onChange={(event) =>
                setSemesterDays(digitsOnly(event.target.value).slice(0, 3))
              }
              aria-describedby="semester-days-hint"
            />
            <p
              id="semester-days-hint"
              className="text-muted-foreground text-xs"
            >
              Para la prima. Semestre completo: {DAYS_PER_SEMESTER} días.
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="year-days">Días trabajados en el año</Label>
            <Input
              id="year-days"
              type="number"
              inputMode="numeric"
              min={0}
              max={DAYS_PER_YEAR}
              value={yearDays}
              onChange={(event) =>
                setYearDays(digitsOnly(event.target.value).slice(0, 3))
              }
              aria-describedby="year-days-hint"
            />
            <p id="year-days-hint" className="text-muted-foreground text-xs">
              Para las cesantías. Año completo: {DAYS_PER_YEAR} días.
            </p>
          </div>
        </div>
      </form>

      <dl className="divide-border mt-8 divide-y" aria-live="polite">
        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="font-semibold">Prima de servicios</dt>
          <dd className="text-xl font-black tabular-nums">
            {pesos.format(result.prima)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="font-semibold">Cesantías</dt>
          <dd className="text-xl font-black tabular-nums">
            {pesos.format(result.cesantias)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-3">
          <dt className="font-semibold">Intereses sobre cesantías</dt>
          <dd className="text-xl font-black tabular-nums">
            {pesos.format(result.cesantiasInterest)}
          </dd>
        </div>
      </dl>

      <p className="text-muted-foreground mt-4 text-sm">
        {result.includesTransportAllowance
          ? `Base de liquidación: ${pesos.format(result.baseSalary)}, que incluye el auxilio de transporte de ${constants.year} (${pesos.format(constants.transportAllowance)}) porque ganas hasta dos salarios mínimos.`
          : `Base de liquidación: ${pesos.format(result.baseSalary)}. Sin auxilio de transporte, porque solo aplica hasta dos salarios mínimos (${pesos.format(2 * constants.smmlv)} en ${constants.year}).`}
      </p>
      {belowMinimum && (
        <p className="text-muted-foreground mt-2 text-sm">
          Ese valor es menor que el salario mínimo de {constants.year} (
          {pesos.format(constants.smmlv)}). Si trabajas tiempo completo, revisa
          la cifra con tu empleador.
        </p>
      )}

      <div className="bg-muted/50 mt-8 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">
          ¿Ya sabes cuánto te llega? Decide a qué va antes de que caiga en la
          cuenta: regístralo en LESFin y repártelo entre gastos, ahorro y metas.
        </p>
        <Button asChild className="shrink-0">
          <CtaLink
            href={toolCtaHref('calculadora-prima-cesantias', 'result')}
            cta="tool-prima-result-signup"
          >
            Crear cuenta gratis
          </CtaLink>
        </Button>
      </div>
    </div>
  )
}
