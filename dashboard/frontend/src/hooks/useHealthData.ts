import { useState, useEffect, useMemo, useCallback } from 'react'
import type { AllData, Test } from '../types'

interface HealthDataResult {
  data: AllData
  loading: boolean
  error: string | null
}

export function useHealthData(profile: string): HealthDataResult {
  const [data, setData] = useState<AllData>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(() => {
    setLoading(true)
    setError(null)
    fetch(`/api/data?t=${Date.now()}&profile=${encodeURIComponent(profile)}`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<AllData>
      })
      .then(d => {
        setData(d)
        setLoading(false)
      })
      .catch(e => {
        setError(String(e))
        setLoading(false)
      })
  }, [profile])

  useEffect(() => {
    let cancelled = false
    const url = `/api/data?t=${Date.now()}&profile=${encodeURIComponent(profile)}`
    queueMicrotask(() => {
      if (!cancelled) {
        setLoading(true)
        setError(null)
      }
    })
    fetch(url)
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
  }, [profile])

  useEffect(() => {
    const onRefresh = () => fetchData()
    window.addEventListener("health-data-refresh", onRefresh)
    return () => window.removeEventListener("health-data-refresh", onRefresh)
  }, [fetchData])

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

/** Map alternate lab names to the canonical name used in health scores and copy. Merges data so scores see all years. */
const CANONICAL_TEST_NAMES: Record<string, string> = {
  '25 Hydroxy, Vitamin D': 'Vitamin D, 25 Hydroxy',
  'Vitamin B12': 'Vitamin B12 Level',
  // HbA1c: labs use "HbA1c", "Glycosylated Haemoglobin", etc. — merge to one canonical for trends/scores
  'HbA1c': 'HbA1c (Glycated Haemoglobin)',
  'HbA1c (Glycated Haemoglobin) (HPLC Method)': 'HbA1c (Glycated Haemoglobin)',
  'Glycosylated Haemoglobin(Hb A1c)': 'HbA1c (Glycated Haemoglobin)',
  'Glycosylated Haemoglobin (Hb A1c)': 'HbA1c (Glycated Haemoglobin)',
  'Glycosylated Hemoglobin (Hb A1c)': 'HbA1c (Glycated Haemoglobin)',
  'Glycated Hemoglobin': 'HbA1c (Glycated Haemoglobin)',
}

function getCanonicalTestName(normalized: string): string {
  return CANONICAL_TEST_NAMES[normalized] ?? normalized
}

/** HbA1c: convert mmol/mol to % so all values use same scale. IFCC formula: % = (mmol/mol × 0.0915) + 2.15 */
function normalizeHbA1cPoint(point: { value: number; unit: string; ref: string }): { value: number; unit: string; ref: string } {
  const u = (point.unit || '').toLowerCase().replace(/\s/g, '')
  if (u === 'mmol/mol' || u.includes('mmol')) {
    const percent = point.value * 0.0915 + 2.15
    let ref = point.ref
    const refMatch = point.ref.match(/([\d.]+)\s*[-–]\s*([\d.]+)/)
    if (refMatch) {
      const lo = parseFloat(refMatch[1]) * 0.0915 + 2.15
      const hi = parseFloat(refMatch[2]) * 0.0915 + 2.15
      ref = `${lo.toFixed(1)} - ${hi.toFixed(1)}`
    }
    return { value: Math.round(percent * 10) / 10, unit: '%', ref }
  }
  return point
}

export function buildAllTestData(data: AllData): Record<string, TestDataPoint[]> {
  const map: Record<string, TestDataPoint[]> = {}
  const HB_A1C_CANONICAL = 'HbA1c (Glycated Haemoglobin)'
  Object.entries(data).forEach(([year, d]) => {
    d.pages.forEach(page => {
      page.tests.forEach(t => {
        // Strip commas (e.g. "7,070" -> 7070) so parseFloat doesn't stop at comma
        const raw = String(t.value ?? '').replace(/,/g, '')
        const val = parseFloat(raw)
        if (!t.name || isNaN(val)) return
        const normalized = normalizeTestName(t.name)
        const key = getCanonicalTestName(normalized)
        if (!map[key]) map[key] = []
        let point: TestDataPoint = {
          year,
          date: page.report_date || year,
          value: val,
          unit: t.unit || '',
          ref: t.reference_range || '',
        }
        if (key === HB_A1C_CANONICAL) {
          point = { ...point, ...normalizeHbA1cPoint(point) }
        }
        map[key].push(point)
      })
    })
  })
  return map
}

export function useAllTestData(data: AllData) {
  return useMemo(() => buildAllTestData(data), [data])
}
