/**
 * Sort by parsed date so "31-Aug-2022" comes before "22 Nov 2023".
 * String sort would put "22 Nov 2023" first (2 < 3), reversing the trend.
 */
export function sortPointsByDate<T extends { date: string }>(points: T[]): T[] {
  return [...points].sort((a, b) => {
    const tA = new Date(a.date).getTime()
    const tB = new Date(b.date).getTime()
    if (!Number.isNaN(tA) && !Number.isNaN(tB)) return tA - tB
    return a.date.localeCompare(b.date)
  })
}

/**
 * One point per year (latest reading in each year) so the trend chart shows each year as a distinct point.
 */
export function onePointPerYear<T extends { year: string; date: string }>(points: T[]): T[] {
  const byYear: Record<string, T> = {}
  const sorted = sortPointsByDate(points)
  sorted.forEach((p) => {
    const existing = byYear[p.year]
    if (!existing || new Date(p.date).getTime() > new Date(existing.date).getTime()) {
      byYear[p.year] = p
    }
  })
  return Object.keys(byYear)
    .sort((a, b) => Number(a) - Number(b))
    .map((y) => byYear[y])
}
