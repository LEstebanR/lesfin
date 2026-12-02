export type CashFlowPoint = {
  day: number
  planned: number
  // Real cumulative spending; only up to `today`, so the line stops there.
  actual?: number
  // From `today` on: the planned curve shifted by how far real spending is
  // from the plan so far — below it when under budget, above when over.
  projected?: number
}

/**
 * Builds the cumulative planned / actual / projected series for the overview
 * cash-flow chart.
 *
 * `today` is the current day of the month, or null when the month isn't the
 * current one (then there's no projection and `actual` covers every day).
 *
 * projected(day) = actual(today) + planned(day) − planned(today): the rest of
 * the month keeps the plan's exact shape, offset by the current deviation.
 * Planned spend for today that hasn't happened yet counts as under budget, so
 * this can differ from the month-end projection card until the day is over.
 */
export function buildCashFlowSeries(
  daysInMonth: number,
  plannedByDay: Map<number, number>,
  actualByDay: Map<number, number>,
  today: number | null
): CashFlowPoint[] {
  let cumulativePlanned = 0
  let cumulativeActual = 0
  let offset = 0
  const data: CashFlowPoint[] = []

  for (let day = 1; day <= daysInMonth; day++) {
    cumulativePlanned += plannedByDay.get(day) ?? 0
    const point: CashFlowPoint = { day, planned: cumulativePlanned }

    if (today === null || day <= today) {
      cumulativeActual += actualByDay.get(day) ?? 0
      point.actual = cumulativeActual
    }

    if (today !== null && day >= today) {
      if (day === today) offset = cumulativeActual - cumulativePlanned
      point.projected = cumulativePlanned + offset
    }

    data.push(point)
  }

  return data
}
