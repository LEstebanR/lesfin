'use client'

import { CtaLink } from '@/components/marketing/cta-link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toolCtaHref } from '@/lib/blog-cta'
import type { ColombiaLaborConstants } from '@/lib/colombia-labor-constants'
import {
  DAYS_PER_SEMESTER,
  DAYS_PER_YEAR,
  calculatePrimaCesantias,
  isEligibleForTransportAllowance,
  parseDays,
  parsePesos,
} from '@/lib/prima-cesantias'
import { cn } from '@/lib/utils'
import { useState } from 'react'

const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

const thousands = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

// A field keeps whatever the visitor typed; `value` only changes when the text
// parses, so an invalid entry never feeds the calculation.
type Field = { text: string; value: number; error: string | null }

// A sign, a comma or a letter is wrong at once; a misplaced thousands
// separator may just be a half-edited number, so it waits for blur.
const INVALID_CHARACTER = /[^\d.\s]/

function parseSalaryField(text: string): Field | { error: string } {
  const value = parsePesos(text)
  if (value === null) {
    return {
      error:
        'Escribe solo números, sin signos ni decimales. Puedes usar puntos para los miles.',
    }
  }
  if (value === 0) return { error: 'Escribe un salario mayor que cero.' }
  return { text: thousands.format(value), value, error: null }
}

function parseDaysField(text: string, max: number): Field | { error: string } {
  const value = parseDays(text, max)
  if (value === null) {
    return { error: `Escribe un número entero entre 0 y ${max}.` }
  }
  return { text, value, error: null }
}

function useField(
  initial: number,
  initialText: string,
  parse: (text: string) => Field | { error: string }
) {
  const [field, setField] = useState<Field>({
    text: initialText,
    value: initial,
    error: null,
  })
  const [blurred, setBlurred] = useState(false)

  const onChange = (text: string) => {
    const parsed = parse(text)
    setField((current) =>
      'value' in parsed
        ? parsed
        : { text, value: current.value, error: parsed.error }
    )
  }

  const visibleError =
    field.error && (blurred || INVALID_CHARACTER.test(field.text))
      ? field.error
      : null

  return {
    text: field.text,
    value: field.value,
    error: visibleError,
    invalid: field.error !== null,
    onChange: (text: string) => {
      setBlurred(false)
      onChange(text)
    },
    onBlur: () => setBlurred(true),
  }
}

function FieldError({ id, error }: { id: string; error: string | null }) {
  if (!error) return null
  return (
    <p id={id} className="text-destructive text-xs" role="alert">
      {error}
    </p>
  )
}

export function PrimaCesantiasCalculator({
  constants,
}: {
  constants: ColombiaLaborConstants
}) {
  const salary = useField(
    constants.smmlv,
    thousands.format(constants.smmlv),
    parseSalaryField
  )
  const semesterDays = useField(
    DAYS_PER_SEMESTER,
    String(DAYS_PER_SEMESTER),
    (text) => parseDaysField(text, DAYS_PER_SEMESTER)
  )
  const yearDays = useField(DAYS_PER_YEAR, String(DAYS_PER_YEAR), (text) =>
    parseDaysField(text, DAYS_PER_YEAR)
  )
  const [wantsTransportAllowance, setWantsTransportAllowance] = useState(true)

  const eligibleForAllowance = isEligibleForTransportAllowance(
    salary.value,
    constants
  )
  const result = calculatePrimaCesantias(
    {
      monthlySalary: salary.value,
      semesterDays: semesterDays.value,
      yearDays: yearDays.value,
      receivesTransportAllowance: wantsTransportAllowance,
    },
    constants
  )
  const hasErrors = Boolean(
    salary.error || semesterDays.error || yearDays.error
  )
  const stale = salary.invalid || semesterDays.invalid || yearDays.invalid
  const belowMinimum = salary.value < constants.smmlv

  return (
    <div className="bg-card shadow-soft rounded-3xl p-6 sm:p-8">
      <form
        className="grid gap-5"
        noValidate
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="grid gap-2">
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
              value={salary.text}
              onChange={(event) => salary.onChange(event.target.value)}
              onBlur={salary.onBlur}
              aria-invalid={Boolean(salary.error)}
              aria-describedby={
                salary.error ? 'salary-error salary-hint' : 'salary-hint'
              }
            />
          </div>
          <FieldError id="salary-error" error={salary.error} />
          <p id="salary-hint" className="text-muted-foreground text-xs">
            Salario básico, sin el auxilio de transporte.
          </p>
        </div>

        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-1">
            <Label htmlFor="transport-allowance">
              ¿Recibes auxilio de transporte?
            </Label>
            <p
              id="transport-allowance-hint"
              className="text-muted-foreground text-xs"
            >
              {eligibleForAllowance
                ? `Se paga a quien gana hasta dos salarios mínimos, salvo excepciones como que el empleador te dé el transporte. Si lo recibes, se suma a la base (${pesos.format(constants.transportAllowance)} en ${constants.year}).`
                : `No aplica: solo se paga a quien gana hasta dos salarios mínimos (${pesos.format(2 * constants.smmlv)} en ${constants.year}).`}
            </p>
          </div>
          <Switch
            id="transport-allowance"
            className="mt-0.5"
            checked={eligibleForAllowance && wantsTransportAllowance}
            disabled={!eligibleForAllowance}
            onCheckedChange={setWantsTransportAllowance}
            aria-describedby="transport-allowance-hint"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="semester-days">
              Días trabajados en el semestre
            </Label>
            <Input
              id="semester-days"
              inputMode="numeric"
              autoComplete="off"
              value={semesterDays.text}
              onChange={(event) => semesterDays.onChange(event.target.value)}
              onBlur={semesterDays.onBlur}
              aria-invalid={Boolean(semesterDays.error)}
              aria-describedby={
                semesterDays.error
                  ? 'semester-days-error semester-days-hint'
                  : 'semester-days-hint'
              }
            />
            <FieldError id="semester-days-error" error={semesterDays.error} />
            <p
              id="semester-days-hint"
              className="text-muted-foreground text-xs"
            >
              Para la prima. Semestre completo: {DAYS_PER_SEMESTER} días.
            </p>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="year-days">Días trabajados en el año</Label>
            <Input
              id="year-days"
              inputMode="numeric"
              autoComplete="off"
              value={yearDays.text}
              onChange={(event) => yearDays.onChange(event.target.value)}
              onBlur={yearDays.onBlur}
              aria-invalid={Boolean(yearDays.error)}
              aria-describedby={
                yearDays.error
                  ? 'year-days-error year-days-hint'
                  : 'year-days-hint'
              }
            />
            <FieldError id="year-days-error" error={yearDays.error} />
            <p id="year-days-hint" className="text-muted-foreground text-xs">
              Para las cesantías. Año completo: {DAYS_PER_YEAR} días.
            </p>
          </div>
        </div>
      </form>

      <div aria-live="polite">
        {hasErrors && (
          <p className="text-muted-foreground mt-8 text-sm">
            Corrige los campos marcados para actualizar el resultado. Mientras
            tanto, ves el cálculo con los últimos valores válidos.
          </p>
        )}
        <dl
          className={cn(
            'divide-border divide-y',
            hasErrors ? 'mt-4' : 'mt-8',
            stale && 'opacity-50'
          )}
        >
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
            ? `Base de liquidación: ${pesos.format(result.baseSalary)}, que incluye el auxilio de transporte de ${constants.year} (${pesos.format(constants.transportAllowance)}).`
            : `Base de liquidación: ${pesos.format(result.baseSalary)}, sin auxilio de transporte.`}
        </p>
        {belowMinimum && (
          <p className="text-muted-foreground mt-2 text-sm">
            Ese valor es menor que el salario mínimo de {constants.year} (
            {pesos.format(constants.smmlv)}). Si trabajas tiempo completo,
            revisa la cifra con tu empleador.
          </p>
        )}
      </div>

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
