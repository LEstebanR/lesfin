export type CashFlowPoint = {
  day: number
  planned: number
  // Real cumulative spending; only up to `today`, so the line stops there.
  actual?: number
  // From `today` on: what's been spent so far plus the planned expenses still
  // unpaid, day by day — the same shape as the plan, shifted to reality.
  projected?: number
}

/**
 * Builds the cumulative planned / actual / projected series for the overview
 * cash-flow chart.
 *
 * `today` is the current day of the month, or null when the month isn't the
 * current one (then there's no projection and `actual` covers every day).
 *
 * Only the unpaid part of each day's plan is projected (`planned - actual`,
 * floored at 0), matching the month-end projection card. Today's unpaid plan
 * is added on the first future day so the projection starts exactly where the
 * real line ends.
 */
export function buildCashFlowSeries(
  daysInMonth: number,
  plannedByDay: Map<number, number>,
  actualByDay: Map<number, number>,
  today: number | null
): CashFlowPoint[] {
  const unpaid = (day: number) =>
    Math.max(0, (plannedByDay.get(day) ?? 0) - (actualByDay.get(day) ?? 0))

  let cumulativePlanned = 0
  let cumulativeActual = 0
  let projected = 0
  const data: CashFlowPoint[] = []

  for (let day = 1; day <= daysInMonth; day++) {
    cumulativePlanned += plannedByDay.get(day) ?? 0
    const point: CashFlowPoint = { day, planned: cumulativePlanned }

    if (today === null || day <= today) {
      cumulativeActual += actualByDay.get(day) ?? 0
      point.actual = cumulativeActual
    }

    if (today !== null) {
      if (day === today) {
        projected = cumulativeActual
        point.projected = projected
      } else if (day > today) {
        projected += unpaid(day) + (day === today + 1 ? unpaid(today) : 0)
        point.projected = projected
      }
    }

    data.push(point)
  }

  return data
}
