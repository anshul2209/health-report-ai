import { useState, useEffect, useMemo } from 'react'
import type { AllData, Test } from '../types'

interface HealthDataResult {
  data: AllData
  loading: boolean
  error: string | null
}

export function useHealthData(): HealthDataResult {
  const [data, setData] = useState<AllData>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/data?t=${Date.now()}`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<AllData>
      })
      .then(d => {
        if (!cancelled) {
          setData(d)
          setLoading(false)
        }
      })
      .catch(e => {
        if (!cancelled) {
          setError(String(e))
          setLoading(false)
        }
      })
    return () => { cancelled = true }
  }, [])

  return { data, loading, error }
}

export function getYearTests(data: AllData, year: string): Test[] {
  const d = data[year]
  if (!d) return []
  return d.pages.flatMap(p =>
    p.tests.map(t => ({ ...t, report_date: p.report_date, source_file: p.source_file }))
  )
}

export interface TestDataPoint {
  year: string
  date: string
  value: number
  unit: string
  ref: string
}

/** Normalize test name so "RBC  Count " and "RBC Count" merge across years/labs */
function normalizeTestName(name: string): string {
  return name.replace(/\s+/g, ' ').trim()
}

export function buildAllTestData(data: AllData): Record<string, TestDataPoint[]> {
  const map: Record<string, TestDataPoint[]> = {}
  Object.entries(data).forEach(([year, d]) => {
    d.pages.forEach(page => {
      page.tests.forEach(t => {
        // Strip commas (e.g. "7,070" -> 7070) so parseFloat doesn't stop at comma
        const raw = String(t.value ?? '').replace(/,/g, '')
        const val = parseFloat(raw)
        if (!t.name || isNaN(val)) return
        const key = normalizeTestName(t.name)
        if (!map[key]) map[key] = []
        map[key].push({
          year,
          date: page.report_date || year,
          value: val,
          unit: t.unit || '',
          ref: t.reference_range || '',
        })
      })
    })
  })
  return map
}

export function useAllTestData(data: AllData) {
  return useMemo(() => buildAllTestData(data), [data])
}
